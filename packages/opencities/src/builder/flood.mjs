// Reads the federal maps of heavy rain: how deep water would stand after an hour of it. The viewer shows them as water that rises on the ground.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { CLASS_STEP, FLOOD_COLORS, FLOOD_LIFT, FLOOD_SIZE, FLOOD_TILE, FLOOD_WHOLE, LIFT_STEP, TYPICAL } from "../engine/flood-format.mjs";
import { groundOf } from "../engine/hills.ts";
import { stampOf } from "../engine/relief.ts";
import { dug, readWater } from "../engine/water-shapes.ts";
import { groundIn } from "./apart.mjs";
import { boxFrom } from "./geo.mjs";
import { getBytes } from "./net.mjs";
import { inTurn } from "./sharp-ground.mjs";

/** The two rains, the lighter one first, as the service of the Bundesamt für Kartographie und Geodäsie calls them. Other states have the same names behind their own two letters. */
const LAYERS = ["nw_tiefe_agw", "nw_tiefe_extrem"];
/** Pixels along one side of a downloaded picture. Each is a meter wide, as fine as the model. */
const SHEET = 2048;
/** The colors of the classes as numbers. */
const COLORS = FLOOD_COLORS.map((c) => parseInt(c.slice(1), 16));
/** What a pixel is where the model has no water because a house stands there. */
export const HOUSE = 255;

/** The four pixels beside one, below 0 where the square ends. */
const besideOf = (i, side) => { const x = i % side; return [x ? i - 1 : -1, x + 1 < side ? i + 1 : -1, i - side, i + side < side * side ? i + side : -1]; };

/** The class of each pixel of one of the service's pictures, or HOUSE. */
export function classesIn(data) {
  const out = new Uint8Array(data.length / 4);
  for (let i = 0, k = 0; k < out.length; i += 4, k++) {
    if (!data[i + 3]) { out[k] = data[i] ? 0 : HOUSE; continue; }
    const c = COLORS.indexOf((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]) + 1;
    if (!c) throw new Error(`The service has a color that its legend doesn't name: ${[...data.subarray(i, i + 3)].join(", ")}`);
    out[k] = c;
  }
  return out;
}
/** A square of classes with fewer pixels: `many` in a row become one. A house counts only where nothing else is. With `share`, a street that fills only that much of a pixel still shows. */
export function fewer(from, side, many, share = 0.5) {
  const wide = side / many, out = new Uint8Array(wide * wide);
  for (let z = 0; z < wide; z++) for (let x = 0; x < wide; x++) {
    let sum = 0, wet = 0, open = 0;
    for (let b = 0; b < many; b++) for (let a = 0, i = (z * many + b) * side + x * many; a < many; a++, i++) if (from[i] !== HOUSE) { open++; if (from[i]) { wet++; sum += from[i]; } }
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
/** How often every spot of the surface is drawn toward its neighbors, and how far each time. */
const ROUNDS = 260, PULL = 1.85;
/**
 * How high the water stands over the ground that the viewer draws, in meters. The maps only say between which two depths it is, and their ground isn't exactly ours.
 * So this looks for a surface that is as even as water, and close to what the maps say. `land` is the ground at each spot, `bed` says where a stream or a lake lies below it, and `classes` is the heavier rain.
 */
export function liftOf(classes, side, land, bed) {
  const at = [], own = new Int32Array(side * side).fill(-1);
  for (let i = 0; i < classes.length; i++) if (classes[i]) { own[i] = at.length; at.push(i); }
  const level = new Float32Array(at.length), wish = new Float32Array(at.length), trust = new Float32Array(at.length), beside = new Int32Array(at.length * 4);
  at.forEach((i, k) => {
    trust[k] = bed[i] ? BED : TRUST[classes[i]];
    level[k] = wish[k] = land[i] + (bed[i] ? 0 : TYPICAL[classes[i]]);
    besideOf(i, side).forEach((n, j) => { beside[k * 4 + j] = n < 0 ? -1 : own[n]; });
  });
  for (let round = 0; round < ROUNDS; round++) for (let k = 0; k < level.length; k++) {
    let sum = trust[k] * wish[k], many = trust[k];
    for (let j = k * 4; j < k * 4 + 4; j++) if (beside[j] >= 0) { sum += level[beside[j]]; many++; }
    level[k] += (sum / many - level[k]) * PULL;
  }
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

/** One text for everything that the height of the water counts from: the ground of `scene.json` and the files that change it. `npm run check` compares it. */
export function stampFor(folder, hills) {
  const hash = createHash("sha256").update(`${stampOf(hills)}`);
  for (const name of ["relief.json", "water.json"]) if (existsSync(join(folder, name))) hash.update(readFileSync(join(folder, name)));
  return hash.digest("hex").slice(0, 12);
}

/** Writes `flood.json` and the pictures in `flood/`. `from` is a folder with pictures that you have already, as `agw_<x>_<z>.png` and `extrem_<x>_<z>.png`. The others are downloaded. */
export async function addFlood(folder, say, { from } = {}) {
  const read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8")), { center, reach, region } = read("place.json"), scene = read("scene.json"), { hills, drawn } = groundIn(folder, scene);
  // Outside of the state the service sends empty pictures, which would look like dry ground.
  if (region !== "North Rhine-Westphalia") throw new Error("This command only reads the maps of North Rhine-Westphalia so far.");
  if (!hills) throw new Error("Water can only rise on ground that isn't flat.");
  const land = groundOf(drawn), water = existsSync(join(folder, "water.json")) ? dug(land, readWater(read("water.json"), land)) : land;
  const half = Math.ceil(reach / SHEET), wide = 2 * half * SHEET, sheets = Array.from({ length: (2 * half) ** 2 }, (_, i) => [(i % (2 * half)) - half, Math.floor(i / (2 * half)) - half]);
  const rough = wide / FLOOD_WHOLE, step = FLOOD_TILE * FLOOD_SIZE, /** Past the edge of the map nobody comes close. */ last = Math.ceil(reach / step), all = LAYERS.map(() => new Uint8Array(rough * rough)), files = new Map(), per = (SHEET / FLOOD_SIZE / FLOOD_TILE);
  /** Both rains in one picture. It keeps every shade, because a wrong one would be a wrong depth. */
  const paired = (light, heavy, side) => { const rgb = Buffer.alloc(side * side * 3); for (let i = 0; i < light.length; i++) { rgb[i * 3] = light[i] * CLASS_STEP; rgb[i * 3 + 1] = heavy[i] * CLASS_STEP; } return sharp(rgb, { raw: { width: side, height: side, channels: 3 } }); };
  const packed = (picture) => picture.webp({ lossless: true, effort: 6 }).toBuffer();
  await inTurn(sheets, 4, async ([x, z]) => {
    const [light, heavy] = await Promise.all(LAYERS.map(async (layer) => {
      const file = from && join(from, `${layer.split("_").at(-1)}_${x}_${z}.png`);
      return classesIn(await sharp(file && existsSync(file) ? readFileSync(file) : await getBytes(addressOf(center, layer, x, z), { whole })).ensureAlpha().raw().toBuffer());
    }));
    // Only the heavier map says where houses are.
    heavy.forEach((c, i) => { if (c === HOUSE) light[i] = HOUSE; });
    const side = SHEET / FLOOD_SIZE, near = [light, heavy].map((c) => toWalls(fewer(c, SHEET, FLOOD_SIZE), side, 2)), small = SHEET / FLOOD_WHOLE;
    [light, heavy].map((c) => toWalls(fewer(c, SHEET, FLOOD_WHOLE, 0.3), small, 1)).forEach((c, k) => { for (let row = 0; row < small; row++) all[k].set(c.subarray(row * small, (row + 1) * small), ((z + half) * small + row) * rough + (x + half) * small); });
    const sheet = paired(...near, side);
    for (let b = 0; b < per; b++) for (let a = 0; a < per; a++) {
      const tile = [x * per + a, z * per + b];
      if (tile.some((n) => n < -last || n >= last)) continue;
      files.set(tile.join("_"), await packed(sheet.clone().extract({ left: a * FLOOD_TILE, top: b * FLOOD_TILE, width: FLOOD_TILE, height: FLOOD_TILE })));
    }
  });
  if (!all[1].some(Boolean)) throw new Error("The maps show no water anywhere. Look at the pictures of the service before you use them.");
  const tiles = [...files.keys()], heights = new Float32Array(rough * rough), bed = new Uint8Array(rough * rough);
  for (let i = 0; i < heights.length; i++) if (all[1][i]) {
    const x = ((i % rough) + 0.5) * FLOOD_WHOLE - wide / 2, z = (Math.floor(i / rough) + 0.5) * FLOOD_WHOLE - wide / 2;
    heights[i] = land(x, z);
    if (heights[i] - water(x, z) > 0.15) bed[i] = 1;
  }
  const lift = halved(liftOf(all[1], rough, heights, bed), rough), shades = Buffer.from(lift.map((h) => Math.min(255, Math.round(h / LIFT_STEP)))), side = wide / FLOOD_LIFT;
  files.set("lift", await sharp(shades, { raw: { width: side, height: side, channels: 1 } }).webp({ quality: 82, effort: 6 }).toBuffer());
  files.set("whole", await packed(paired(...all, rough)));
  const less = all.map((c) => fewer(c, rough, 2, 0.4));
  files.set("whole-small", await packed(paired(...less, rough / 2)));
  const into = join(folder, "flood");
  rmSync(into, { recursive: true, force: true });
  mkdirSync(into);
  for (const [name, bytes] of files) writeFileSync(join(into, `${name}.webp`), bytes);
  writeFileSync(join(folder, "flood.json"), `${JSON.stringify({ reach: wide / 2, tiles: last, read: new Date().toISOString().slice(0, 10), ground: stampFor(folder, scene.hills) })}\n`);
  const kb = (names) => Math.round(names.reduce((n, name) => n + files.get(name).length, 0) / 1024);
  say(`${tiles.length} tiles with ${kb(tiles)} KB, and for the whole map ${["whole", "whole-small", "lift"].map((n) => `${n} ${kb([n])} KB`).join(", ")}`);
}
