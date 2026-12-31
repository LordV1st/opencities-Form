// Reads the federal maps of heavy rain: how deep water would stand after an hour of it, and how fast it would flow. The viewer shows them as water that rises on the ground.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { CLASS_STEP, FLOOD_COLORS, FLOOD_FLOW, FLOOD_LIFT, FLOOD_SIZE, FLOOD_TILE, FLOOD_WHOLE, LIFT_STEP, SPEED_COLORS, TYPICAL, TYPICAL_SPEED, flowShade } from "../engine/flood-format.mjs";
import { groundOf } from "../engine/hills.ts";
import { stampOf } from "../engine/relief.ts";
import { dug, readWater } from "../engine/water-shapes.ts";
import { groundIn } from "./apart.mjs";
import { besideOf, evened, flowOf } from "./flood-flow.mjs";
import { boxFrom } from "./geo.mjs";
import { getBytes } from "./net.mjs";
import { inTurn } from "./sharp-ground.mjs";

/** The depths and the speeds of the two rains, the lighter one first, as the service of the Bundesamt für Kartographie und Geodäsie calls them. Other states have the same names behind their own two letters. */
const LAYERS = ["nw_tiefe_agw", "nw_tiefe_extrem", "nw_geschw_agw", "nw_geschw_extrem"];
/** Pixels along one side of a downloaded picture. Each is a meter wide, as fine as the model. */
const SHEET = 2048;
/** The colors of the classes as numbers, for the depths and for the speeds. */
export const [COLORS, FAST] = [FLOOD_COLORS, SPEED_COLORS].map((colors) => colors.map((c) => parseInt(c.slice(1), 16)));
/** What a pixel is where the model has no water because a house stands there. */
export const HOUSE = 255;

/** The class of each pixel of one of the service's pictures, or what `house` says where a house stands. */
export function classesIn(data, colors = COLORS, house = HOUSE) {
  const out = new Uint8Array(data.length / 4);
  for (let i = 0, k = 0; k < out.length; i += 4, k++) {
    if (!data[i + 3]) { out[k] = data[i] ? 0 : house; continue; }
    const c = colors.indexOf((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]) + 1;
    if (!c) throw new Error(`The service has a color that its legend doesn't name: ${[...data.subarray(i, i + 3)].join(", ")}`);
    out[k] = c;
  }
  return out;
}
/** A square of classes with fewer pixels: `many` in a row become one. A house counts only where nothing else is. With `share`, a street that fills only that much of a pixel still shows. */
export function fewer(from, side, many, share = 0.5) {
  const wide = side / many, out = new Uint8Array(wide * wide);
  for (let z = 0; z < wide; z++) for (let x = 0; x < wide; x++) {
    let sum = 0, wet = 0, open = many * many;
    for (let b = 0; b < many; b++) for (let a = 0, i = (z * many + b) * side + x * many; a < many; a++, i++) { const c = from[i]; if (!c) continue; if (c === HOUSE) open--; else { wet++; sum += c; } }
    out[z * wide + x] = !open ? HOUSE : wet >= open * share ? Math.max(1, Math.round(sum / wet)) : 0;
  }
  return out;
}
/** Lets the water reach the walls: houses get the class that is beside them, `far` pixels deep. The rest of a house stays dry. */
export function toWalls(from, side, far) {
  let now = from;
  for (let n = 0; n < far; n++) {
    const next = now.slice();
    for (let i = 0; i < now.length; i++) {
      if (now[i] !== HOUSE) continue;
      let most = -1;
      for (const k of besideOf(i, side)) if (k >= 0 && now[k] !== HOUSE) most = Math.max(most, now[k]);
      if (most >= 0) next[i] = most;
    }
    now = next;
  }
  return now.map((c) => (c === HOUSE ? 0 : c));
}

/** How far a class of the maps can be trusted to say where the surface is. A deep one covers a wide range, so there the shore says more. */
const TRUST = [0, 1, 0.5, 0.15, 0.05, 0.02, 0.02], /** In the bed of a stream the maps count from its bottom, and the viewer closes it. */ BED = 0.001;
/** How often the surface is evened out. */
const ROUNDS = 260;
/**
 * How high the water stands over the ground that the viewer draws, in meters. The maps only say between which two depths it is, and their ground isn't exactly ours.
 * So this looks for a surface that is as even as water, and close to what the maps say. `land` is the ground at each spot, `bed` says where a stream or a lake lies below it, and `classes` is the heavier rain.
 */
export function liftOf(classes, side, land, bed) {
  const at = [];
  for (let i = 0; i < classes.length; i++) if (classes[i]) at.push(i);
  const { level } = evened(at, side, Float64Array.from(at, (i) => land[i] + (bed[i] ? 0 : TYPICAL[classes[i]])), Float64Array.from(at, (i) => (bed[i] ? BED : TRUST[classes[i]])), () => 1, ROUNDS);
  const lift = new Float32Array(side * side);
  at.forEach((i, k) => { lift[i] = Math.min(TYPICAL[classes[i]] * 1.3, Math.max(0.05, level[k] - land[i])); });
  return lift;
}
/** A picture of heights with half as many pixels each way. Each keeps the height of its wet part, and dry spots beside water take its height too, so that nothing sinks at the shore. */
export function halved(lift, side) {
  const wide = side / 2, small = new Float32Array(wide * wide), all = new Float32Array(wide * wide);
  for (let z = 0; z < wide; z++) for (let x = 0; x < wide; x++) {
    let sum = 0, many = 0;
    for (const i of [z * 2 * side + x * 2, z * 2 * side + x * 2 + 1, (z * 2 + 1) * side + x * 2, (z * 2 + 1) * side + x * 2 + 1]) if (lift[i]) { sum += lift[i]; many++; }
    small[z * wide + x] = many ? sum / many : 0;
  }
  for (let z = 0; z < wide; z++) for (let x = 0; x < wide; x++) {
    const i = z * wide + x;
    if ((all[i] = small[i])) continue;
    let sum = 0, many = 0;
    for (let b = Math.max(0, z - 1); b <= Math.min(wide - 1, z + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(wide - 1, x + 1); a++) if (small[b * wide + a]) { sum += small[b * wide + a]; many++; }
    if (many) all[i] = sum / many;
  }
  return all;
}

/** `x` and `z` count pictures from the center, east and south. */
const addressOf = (center, layer, x, z) => `https://sgx.geodatenzentrum.de/wms_starkregen?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${layer}&STYLES=&CRS=EPSG:4326&BBOX=${boxFrom(center, x * SHEET, z * SHEET, SHEET)}&WIDTH=${SHEET}&HEIGHT=${SHEET}&FORMAT=image/png&TRANSPARENT=TRUE`;
const whole = (b) => b[0] === 0x89 && b.subarray(-8, -4).toString("latin1") === "IEND";

/** One text for everything that the pictures depend on: how they are cut and packed, the ground of `scene.json` and the files that change it. `npm run check` compares it. */
export function stampFor(folder, hills) {
  const hash = createHash("sha256").update(`${stampOf(hills)}${JSON.stringify([FLOOD_TILE, FLOOD_SIZE, FLOOD_WHOLE, FLOOD_LIFT, CLASS_STEP, LIFT_STEP, TYPICAL, TYPICAL_SPEED, FLOOD_FLOW])}`);
  for (const name of ["relief.json", "water.json"]) if (existsSync(join(folder, name))) hash.update(readFileSync(join(folder, name)));
  return hash.digest("hex").slice(0, 12);
}

/** Writes `flood.json` and the pictures in `flood/`. `from` is a folder with pictures that you have already, as `agw_<x>_<z>.png` and `extrem_<x>_<z>.png` for the depths, and with `geschw_` in front for the speeds. The others are downloaded. */
export async function addFlood(folder, say, { from } = {}) {
  const read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8")), { center, reach, region } = read("place.json"), scene = read("scene.json"), { hills, drawn } = groundIn(folder, scene);
  // Outside of the state the service sends empty pictures, which would look like dry ground.
  if (region !== "North Rhine-Westphalia") throw new Error("This command only reads the maps of North Rhine-Westphalia so far.");
  if (!hills) throw new Error("Water can only rise on ground that isn't flat.");
  const land = groundOf(drawn), water = existsSync(join(folder, "water.json")) ? dug(land, readWater(read("water.json"), land)) : land;
  const half = Math.ceil(reach / SHEET), wide = 2 * half * SHEET, sheets = Array.from({ length: (2 * half) ** 2 }, (_, i) => [(i % (2 * half)) - half, Math.floor(i / (2 * half)) - half]);
  const rough = wide / FLOOD_WHOLE, step = FLOOD_TILE * FLOOD_SIZE, /** Past the edge of the map nobody comes close. */ last = Math.ceil(reach / step), files = new Map(), per = SHEET / step;
  /** Both rains over the whole map, coarser than the tiles: the depths, and the speeds. `wet` says where there is any water. */
  const cells = wide / FLOOD_FLOW.size, [all, fast] = [rough, cells].map((side) => [0, 1].map(() => new Uint8Array(side * side))), wet = new Uint8Array(cells * cells);
  /** Puts what one picture of the service says into its place on the whole map. */
  const place = (into, from, x, z) => { const many = Math.sqrt(from.length), side = Math.sqrt(into.length); for (let row = 0; row < many; row++) into.set(from.subarray(row * many, (row + 1) * many), ((z + half) * many + row) * side + (x + half) * many); };
  const paired = (light, heavy, side) => { const rgb = Buffer.alloc(side * side * 3); for (let i = 0; i < light.length; i++) { rgb[i * 3] = light[i] * CLASS_STEP; rgb[i * 3 + 1] = heavy[i] * CLASS_STEP; } return rgb; };
  /** A picture that keeps every shade, because a wrong one would be a wrong depth. */
  const packed = (rgb, width) => sharp(rgb, { raw: { width, height: rgb.length / width / 3, channels: 3 } }).webp({ lossless: true, effort: 6 }).toBuffer();
  /** The pixels of each tile: the depths, and below them the way of the water. */
  const tiles = new Map();
  await inTurn(sheets, 4, async ([x, z]) => {
    const [light, heavy, ...speeds] = await Promise.all(LAYERS.map(async (layer) => {
      const file = from && join(from, `${layer.replace(/^nw_(tiefe_)?/, "")}_${x}_${z}.png`);
      return classesIn(await sharp(file && existsSync(file) ? readFileSync(file) : await getBytes(addressOf(center, layer, x, z), { whole })).ensureAlpha().raw().toBuffer(), ...(layer.includes("geschw") ? [FAST, 0] : []));
    }));
    // Only the map of the heavier depths says where houses are.
    for (let i = 0; i < heavy.length; i++) if (heavy[i] === HOUSE) light[i] = HOUSE;
    const side = SHEET / FLOOD_SIZE, near = [light, heavy].map((c) => toWalls(fewer(c, SHEET, FLOOD_SIZE), side, 2));
    [light, heavy].forEach((c, k) => place(all[k], toWalls(fewer(c, SHEET, FLOOD_WHOLE, 0.3), SHEET / FLOOD_WHOLE, 1), x, z));
    speeds.forEach((c, k) => place(fast[k], fewer(c, SHEET, FLOOD_FLOW.size, 0.12), x, z));
    place(wet, fewer(heavy, SHEET, FLOOD_FLOW.size, 0.12).map((c) => (c === HOUSE ? 0 : c)), x, z);
    const sheet = paired(...near, side);
    for (let b = 0; b < per; b++) for (let a = 0; a < per; a++) {
      const tile = [x * per + a, z * per + b];
      if (tile.some((n) => n < -last || n >= last)) continue;
      const rgb = Buffer.alloc((FLOOD_TILE + FLOOD_FLOW.tile) * FLOOD_TILE * 3);
      for (let row = 0; row < FLOOD_TILE; row++) { const at = ((b * FLOOD_TILE + row) * side + a * FLOOD_TILE) * 3; sheet.copy(rgb, row * FLOOD_TILE * 3, at, at + FLOOD_TILE * 3); }
      tiles.set(tile.join("_"), rgb);
    }
  });
  if (!all[1].some(Boolean)) throw new Error("The maps show no water anywhere. Look at the pictures of the service before you use them.");
  // The middle of a pixel of the whole map, in meters from the center.
  const middle = (i, side) => [((i % side) + 0.5) * (wide / side) - wide / 2, (Math.floor(i / side) + 0.5) * (wide / side) - wide / 2];
  const { east, south } = flowOf(Float32Array.from(fast[1], (c) => TYPICAL_SPEED[c]), wet, cells, (i) => land(...middle(i, cells)));
  await inTurn(tiles, 8, async ([name, rgb]) => {
    const { tile: many } = FLOOD_FLOW, [left, top] = name.split("_").map((n) => n * many + cells / 2);
    for (let z = 0; z < many; z++) for (let x = 0; x < many; x++) {
      const i = (top + z) * cells + left + x, at = ((FLOOD_TILE + z) * FLOOD_TILE + x) * 3, [light, heavy] = fast.map((c) => TYPICAL_SPEED[c[i]]);
      rgb[at] = flowShade(east[i]);
      rgb[at + 1] = flowShade(south[i]);
      if (heavy) rgb[at + 2] = Math.round(255 * Math.min(1, light / heavy));
    }
    files.set(name, await packed(rgb, FLOOD_TILE));
  });
  const heights = new Float32Array(rough * rough), bed = new Uint8Array(rough * rough);
  for (let i = 0; i < heights.length; i++) if (all[1][i]) {
    const [x, z] = middle(i, rough);
    heights[i] = land(x, z);
    if (heights[i] - water(x, z) > 0.15) bed[i] = 1;
  }
  const lift = halved(liftOf(all[1], rough, heights, bed), rough), shades = Buffer.from(lift.map((h) => Math.min(255, Math.round(h / LIFT_STEP)))), side = wide / FLOOD_LIFT;
  files.set("lift", await sharp(shades, { raw: { width: side, height: side, channels: 1 } }).webp({ quality: 82, effort: 6 }).toBuffer());
  files.set("whole", await packed(paired(...all, rough), rough));
  const less = all.map((c) => fewer(c, rough, 2, 0.4));
  files.set("whole-small", await packed(paired(...less, rough / 2), rough / 2));
  const into = join(folder, "flood");
  rmSync(into, { recursive: true, force: true });
  mkdirSync(into);
  for (const [name, bytes] of files) writeFileSync(join(into, `${name}.webp`), bytes);
  writeFileSync(join(folder, "flood.json"), `${JSON.stringify({ reach: wide / 2, tiles: last, read: new Date().toISOString().slice(0, 10), ground: stampFor(folder, scene.hills) })}\n`);
  const kb = (names) => Math.round(names.reduce((n, name) => n + files.get(name).length, 0) / 1024);
  say(`${tiles.size} tiles with ${kb([...tiles.keys()])} KB, and for the whole map ${["whole", "whole-small", "lift"].map((n) => `${n} ${kb([n])} KB`).join(", ")}`);
}
