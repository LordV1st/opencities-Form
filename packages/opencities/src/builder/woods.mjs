// Which kinds of trees grow in the woods of a place, from a map that the state of North Rhine-Westphalia made from two years of satellite pictures.
// It knows nine groups in squares of 10 m, in woods and in most hedges and rows of trees. Gardens and streets are not in it, and those trees stay as they were.
// The state's servers refuse connections from many data centers, so run this from a computer at home. What the place needs of the map is kept in .cache/woods.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { gunzipSync, gzipSync, inflateRawSync } from "node:zlib";
import sharp from "sharp";
import { BEECH, HARDWOOD, LARCH, OAK, PINE, POPLAR, shapeIn, SHAPES, SOFTWOOD, SPRUCE, tallOf, USUAL, withShape } from "../engine/tree-shapes.mjs";
import { project } from "./geo.mjs";
import { cacheDir, getBytes } from "./net.mjs";
import { toGrid } from "./nrw.mjs";
import { MIDDLE_PIECE } from "./sharp-ground.mjs";

const FILE = "https://www.opengeodata.nrw.de/produkte/umwelt_klima/wald_forst/fernerkundung/baumartenklassifikation_nrw_EPSG25832_TIFF.zip";
export const WOOD_SOURCE = { name: "Landesbetrieb Wald und Holz NRW, Baumartenklassifikation NRW", license: "Datenlizenz Deutschland Namensnennung 2.0", url: "https://www.opengeodata.nrw.de/produkte/umwelt_klima/wald_forst/fernerkundung/", used: "Kinds of trees in woods, from satellite pictures of 2022 and 2023" };

/** The numbers on the state's map. 1 is a wood without trees, 4 is ash, maple, hornbeam and other hardwoods, and 5 is birch, alder, willow and other softwoods. The few Douglas firs are drawn as spruces. */
const GROUPS = { 2: OAK, 3: BEECH, 4: HARDWOOD, 5: SOFTWOOD, 6: POPLAR, 7: PINE, 8: LARCH, 9: SPRUCE, 10: SPRUCE };
const EVERGREEN = new Set([PINE, SPRUCE]);
/** Meters covered by one square in which green pixels of the photo are counted. */
const CELL = 1.6;
/**
 * When a tree in a square of pines or spruces has needles. The satellite pictures are from 2022 and 2023, and many spruces have been felled since. At the edge of a field, a square of 10 m also mixes trees with grass, and is often taken for spruces.
 * So the state's map must say needles for a share of the 25 squares around the tree (`around`), and a share of the photo must be green in winter (`green`) within some meters of it (`within`). Where the map is surer, less green is enough, because the crowns of pines are thin and a photo taken from the air shifts them a little. Seen on 130 trees picked by chance on Oelde's photo of March 2026.
 */
const NEEDLES = [{ around: 0.3, within: 2.4, green: 0.2 }, { around: 0.5, within: 2.4, green: 0.05 }, { around: 0.7, within: 5.6, green: 0.08 }];
/** Larches are bare in winter, so no photo can tell. Single squares of them are left out. */
const LARCHES = 0.2;

/** The part of the state's map around a box on its grid: `west` and `north` are its corner in meters, and `kinds` holds a number for each square, row by row. The map is a plain TIFF in a ZIP file. */
export function cutWoods(zip, [w, s, e, n]) {
  let at = zip.length - 22;
  while (at >= 0 && zip.readUInt32LE(at) !== 0x06054b50) at--;
  if (at < 0) throw new Error("This isn't a ZIP file.");
  let tif = null;
  for (let i = 0, p = zip.readUInt32LE(at + 16); i < zip.readUInt16LE(at + 10); i++) {
    const long = zip.readUInt16LE(p + 28), from = zip.readUInt32LE(p + 42), start = from + 30 + zip.readUInt16LE(from + 26) + zip.readUInt16LE(from + 28), packed = zip.subarray(start, start + zip.readUInt32LE(p + 20));
    if (/\.tif$/.test(zip.toString("latin1", p + 46, p + 46 + long))) tif = zip.readUInt16LE(p + 10) ? inflateRawSync(packed) : packed;
    p += 46 + long + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32);
  }
  if (tif?.toString("latin1", 0, 2) !== "II") throw new Error("The map in this file has a form that this command can't read.");
  const tags = {}, head = tif.readUInt32LE(4), SIZE = { 3: 2, 4: 4, 12: 8 }, READ = { 3: "readUInt16LE", 4: "readUInt32LE", 12: "readDoubleLE" };
  for (let i = 0; i < tif.readUInt16LE(head); i++) {
    const p = head + 2 + i * 12, kind = tif.readUInt16LE(p + 2), count = tif.readUInt32LE(p + 4), size = SIZE[kind];
    if (size) { const first = count * size > 4 ? tif.readUInt32LE(p + 8) : p + 8; tags[tif.readUInt16LE(p)] = Array.from({ length: count }, (_, k) => tif[READ[kind]](first + k * size)); }
  }
  const [[across], [down], [bits], [packing], strips, [rows], [step], [, , , x0, y0]] = [256, 257, 258, 259, 273, 278, 33550, 33922].map((t) => tags[t] ?? []);
  if (bits !== 8 || packing !== 1) throw new Error("The map in this file has a form that this command can't read.");
  const c0 = Math.max(0, Math.floor((w - x0) / step)), c1 = Math.min(across, Math.ceil((e - x0) / step)), r0 = Math.max(0, Math.floor((y0 - n) / step)), r1 = Math.min(down, Math.ceil((y0 - s) / step));
  if (c1 <= c0 || r1 <= r0) throw new Error("This place isn't on the state's map of its woods.");
  const kinds = Buffer.alloc((c1 - c0) * (r1 - r0));
  for (let r = r0; r < r1; r++) { const from = strips[Math.floor(r / rows)] + (r % rows) * across; tif.copy(kinds, (r - r0) * (c1 - c0), from + c0, from + c1); }
  return { west: Math.round(x0) + c0 * step, north: Math.round(y0) - r0 * step, step, across: c1 - c0, down: r1 - r0, kinds };
}

/** Where the state's photos show something dark green, in squares of `CELL` meters: how many of the 16 pixels of each, as a list of the square's number and that count. `near` says which spots matter, in meters east and south of the center. In March, only needles, ivy and shaded grass look like that. The folder holds the same `b_<x>_<y>.jpg` as for `npm run ground -- --from`, just as the state gives them: the tiles of the sharp ground have their shade lightened, and needles are as dark as shade. */
export async function greenIn(folder, near = () => true) {
  const files = readdirSync(folder).flatMap((f) => { const m = f.match(/^b_(-?\d+)_(-?\d+)\.jpg$/); return m ? [{ f, x: Number(m[1]), z: -1 - Number(m[2]) }] : []; });
  if (!files.length) throw new Error(`There are no photos called b_<x>_<y>.jpg in ${folder}.`);
  const wide = MIDDLE_PIECE / CELL, west = Math.min(...files.map((f) => f.x)), north = Math.min(...files.map((f) => f.z)), width = (Math.max(...files.map((f) => f.x)) - west + 1) * wide, height = (Math.max(...files.map((f) => f.z)) - north + 1) * wide, green = Buffer.alloc(width * height);
  const read = async ({ f, x, z }) => {
    const { data, info } = await sharp(join(folder, f)).removeAlpha().raw().toBuffer({ resolveWithObject: true }), per = info.width / wide, left = (x - west) * wide, top = (z - north) * wide;
    for (let r = 0, k = 0; r < info.height; r++) for (let c = 0; c < info.width; c++, k += 3) if (needles(data[k], data[k + 1], data[k + 2])) green[(top + Math.floor(r / per)) * width + left + Math.floor(c / per)]++;
  };
  const next = files.values();
  await Promise.all(Array.from({ length: 4 }, async () => { for (const f of next) await read(f); }));
  const at = { width, west: west * MIDDLE_PIECE, north: north * MIDDLE_PIECE }, list = [];
  green.forEach((n, i) => { if (n && near(at.west + ((i % width) + 0.5) * CELL, at.north + (Math.floor(i / width) + 0.5) * CELL)) list.push(i, n); });
  return { ...at, list };
}
/** The color of needles from above: dark, much greener than red, and hardly greener than blue. Meadows are brighter and yellower. */
export const needles = (r, g, b) => { const all = r + g + b; return all < 290 && (g - r) * 100 > 7 * all && (g - b) * 100 < 4 * all; };

/** How green the photo is within some meters of a spot, from 0 to 1. The spot is in meters east and south of the center. */
export function greenAt({ width, west, north, list }) {
  const green = new Map(Array.from({ length: list.length / 2 }, (_, i) => [list[i * 2], list[i * 2 + 1]]));
  return (x, z, within) => {
    const c = Math.floor((x - west) / CELL), r = Math.floor((z - north) / CELL), half = Math.round(within / CELL - 0.5);
    let sum = 0;
    for (let j = -half; j <= half; j++) for (let i = -half; i <= half; i++) sum += green.get((r + j) * width + c + i) ?? 0;
    return sum / (16 * (2 * half + 1) ** 2);
  };
}

/** The shape for a spot on the state's grid, or null where its map says nothing we can trust. `green` says how green the photo is within some meters of it. */
export function woodAt({ west, north, step, across, down, kinds }) {
  const shape = (c, r) => (c < 0 || r < 0 || c >= across || r >= down ? undefined : GROUPS[kinds[r * across + c]]);
  const around = (c, r, test) => { let n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) n += +test(shape(c + i, r + j)); return n / 25; };
  const at = (east, up) => [Math.floor((east - west) / step), Math.floor((north - up) / step)];
  return {
    needles: (east, up) => around(...at(east, up), (s) => EVERGREEN.has(s)),
    kind(east, up, green) {
      const [c, r] = at(east, up), own = shape(c, r);
      if (!own) return null;
      if (own === LARCH) return around(c, r, (s) => s === LARCH) >= LARCHES ? own : null;
      if (!EVERGREEN.has(own)) return own;
      const share = around(c, r, (s) => EVERGREEN.has(s));
      return NEEDLES.some((n) => share >= n.around && green(n.within) >= n.green) ? own : null;
    },
  };
}

/** Gives every tree of `trees.bin` in a wood the shape of its kind, and changes nothing else. `from` is a folder with the state's photos, needed only the first time. */
export async function addWoods(folder, say, { from } = {}) {
  const file = join(folder, "place.json"), place = JSON.parse(readFileSync(file, "utf8")), { id, center: [lat, lon] } = place, p = project(place.center);
  if (place.region !== "North Rhine-Westphalia") throw new Error("Only North Rhine-Westphalia publishes the kinds of its trees in a form that this command reads.");
  const bytes = readFileSync(join(folder, "trees.bin")), rows = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), kept = join(cacheDir, "woods", `${id}.json.gz`);
  const known = existsSync(kept) ? JSON.parse(gunzipSync(readFileSync(kept))) : {};
  // The box around all trees, with some room, because the grid of the state's map is turned a little against the place's.
  const box = [Infinity, Infinity, -Infinity, -Infinity], [east, north] = toGrid([lon, lat]), room = 300, { map } = known;
  for (let i = 0; i < rows.length; i += 3) { box[0] = Math.min(box[0], east + rows[i] / 2); box[1] = Math.min(box[1], north + rows[i + 1] / 2); box[2] = Math.max(box[2], east + rows[i] / 2); box[3] = Math.max(box[3], north + rows[i + 1] / 2); }
  // A place that has grown since needs more of the map.
  const fits = map && map.west <= box[0] && map.north >= box[3] && map.west + map.across * map.step >= box[2] && map.north - map.down * map.step <= box[1];
  if (!fits) {
    const { kinds, ...cut } = cutWoods(await getBytes(FILE), [box[0] - room, box[1] - room, box[2] + room, box[3] + room]);
    known.map = { ...cut, kinds: kinds.toString("base64") };
  } else say(`Reading the map of the woods that was downloaded before. For a new one, delete ${kept} first.`);
  const wood = woodAt({ ...known.map, kinds: Buffer.from(known.map.kinds, "base64") }), gridOf = (x, z) => { const q = p.from([x * 2, -z * 2]); return toGrid([q.lon, q.lat]); };
  if (from) known.green = await greenIn(from, (x, z) => wood.needles(...gridOf(x, z)) > 0);
  if (from || !fits) { mkdirSync(dirname(kept), { recursive: true }); writeFileSync(kept, gzipSync(JSON.stringify(known), { level: 9 })); }
  if (!known.green) say("Without the state's photos nobody knows which pines and spruces still stand, so none are drawn. Add --from and the folder that npm run ground read.");
  const green = known.green ? greenAt(known.green) : () => 0, counts = {};
  let gone = 0;
  for (let i = 0; i < rows.length; i += 3) {
    const own = shapeIn(rows[i + 2]);
    // A shape from OpenStreetMap or a landmark's own script says more than a square of 10 m.
    if (own && own < OAK) continue;
    const x = rows[i] / 2, z = -rows[i + 1] / 2, spot = gridOf(x, z), shape = wood.kind(...spot, (within) => green(x, z, within)) ?? USUAL;
    rows[i + 2] = withShape(tallOf(rows[i + 2]), shape);
    counts[SHAPES[shape]] = (counts[SHAPES[shape]] ?? 0) + 1;
    if (!shape && wood.needles(...spot) >= NEEDLES[0].around) gone++;
  }
  writeFileSync(join(folder, "trees.bin"), Buffer.from(rows.buffer));
  if (!place.sources.some((s) => s.name === WOOD_SOURCE.name)) { place.sources.push(WOOD_SOURCE); writeFileSync(file, `${JSON.stringify(place, null, 2)}\n`); }
  const { usual = 0, ...named } = counts;
  say(`Woods: ${Object.entries(named).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${k}`).join(", ")}. ${usual} trees stay without a kind, ${gone} of them where the map says needles and the photo shows none.`);
  return counts;
}
