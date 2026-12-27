// The way each field is worked, read from the sharp photos of the ground: tractor lanes, rows of plants and swaths all run the same way.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { SHARP_TILE, unpackTiles } from "../engine/sharp-format.mjs";

/** The photos have this many meters for each pixel. The finest ones only cover the town, so the next ones do. */
const LEVEL = 1;
/** Spots this close to a field's edge don't count, in meters. Along the edge the tractor turns, and a hedge throws its shadow. */
const MARGIN = 9;
/** A field is looked at through a few square windows of this many meters, so that a line crosses one of them within its own width. */
const WINDOW = 48, MOST = 6;
/** How far the best direction must stand out from an ordinary one to count. */
const CLEAR = 1.7;

/** The brightness of the ground photos as one picture. `at` is the pixel for a spot in meters east and south of the center, and -1 where there is no photo. */
export async function groundPicture(folder) {
  const { levels } = JSON.parse(readFileSync(join(folder, "index.json"), "utf8")), { size, across } = levels[LEVEL], wide = SHARP_TILE * across;
  const files = readdirSync(folder).flatMap((f) => { const m = f.match(new RegExp(`^${LEVEL}_(-?\\d+)_(-?\\d+)\\.bin$`)); return m ? [{ f, x: Number(m[1]), z: Number(m[2]) }] : []; });
  const west = Math.min(...files.map((f) => f.x)), north = Math.min(...files.map((f) => f.z)), cols = Math.max(...files.map((f) => f.x)) - west + 1, rows = Math.max(...files.map((f) => f.z)) - north + 1, width = cols * wide;
  const light = new Uint8Array(width * rows * wide);
  const draw = async ({ f, x, z }) => {
    const b = readFileSync(join(folder, f)), tiles = unpackTiles(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    for (const [i, blob] of tiles.entries()) {
      if (!blob.size) continue;
      const one = await sharp(Buffer.from(await blob.arrayBuffer())).greyscale().raw().toBuffer(), left = ((x - west) * across + (i % across)) * SHARP_TILE, top = ((z - north) * across + Math.floor(i / across)) * SHARP_TILE;
      for (let r = 0; r < SHARP_TILE; r++) light.set(one.subarray(r * SHARP_TILE, (r + 1) * SHARP_TILE), (top + r) * width + left);
    }
  };
  const next = files.values();
  await Promise.all(Array.from({ length: 8 }, async () => { for (const f of next) await draw(f); }));
  return { light, width, height: rows * wide, size, west: west * wide * size, north: north * wide * size };
}

const within = (rings, x, z) => { let c = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const inside = (rings, x, z) => within(rings, x, z) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => within(rings, x + a * MARGIN, z + b * MARGIN));

/** The spots of a window that lie in the field, as [east, south, brightness against the few meters around it]. */
function spotsIn(rings, { light, width, height, size, west, north }, x0, z0) {
  const out = [], steps = Math.round(WINDOW / size), soft = 6;
  let on = false;
  for (let j = 0; j < steps; j++) for (let i = j % 2; i < steps; i += 2) {
    const x = x0 + i * size, z = z0 + j * size, c = Math.round((x - west) / size), r = Math.round((z - north) / size);
    if (c < soft || r < soft || c >= width - soft || r >= height - soft || !light[r * width + c]) continue;
    // Asking for every spot whether it is inside would take minutes, so neighbors share an answer.
    if (i % 8 === j % 2) on = inside(rings, x, z);
    if (!on) continue;
    let sum = 0;
    for (const [a, b] of [[-soft, 0], [soft, 0], [0, -soft], [0, soft], [-4, -4], [4, 4], [-4, 4], [4, -4]]) sum += light[(r + b) * width + c + a];
    out.push(i * size - WINDOW / 2, j * size - WINDOW / 2, Math.max(-30, Math.min(30, light[r * width + c] - sum / 8)));
  }
  return out;
}

/** How much of the light and dark in a window is lines that run this way: its spots are gathered across that way, and lines leave some strips brighter than others. */
function lined(spots, degrees) {
  const c = Math.cos((degrees * Math.PI) / 180), s = Math.sin((degrees * Math.PI) / 180), strips = Math.ceil(WINDOW * 1.5 * 1.6), sum = new Float64Array(strips), n = new Uint16Array(strips);
  let all = 0;
  for (let i = 0; i < spots.length; i += 3) { const at = Math.floor((spots[i + 1] * c - spots[i] * s) * 1.6 + strips / 2), v = spots[i + 2]; sum[at] += v; n[at]++; all += v * v; }
  let told = 0, used = 0;
  for (let i = 0; i < strips; i++) if (n[i] > 7) { told += (sum[i] * sum[i]) / n[i]; used++; }
  // Noise alone leaves one share for each strip.
  return all ? Math.max(0, told / all - (used / spots.length) * 3) : 0;
}

/** The way a field is worked, in whole degrees: 0 is east to west, and it goes on clockwise as seen from above. It is null when no way stands out. The field is its rings in meters east and south of the center. */
export function rowsIn(rings, picture) {
  const xs = rings[0].map((p) => p[0]), zs = rings[0].map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), wide = Math.max(...xs) - x0, deep = Math.max(...zs) - z0, windows = [];
  const cols = Math.max(1, Math.round(wide / WINDOW)), rows = Math.max(1, Math.round(deep / WINDOW));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = x0 + ((i + 0.5) * wide) / cols, z = z0 + ((j + 0.5) * deep) / rows; if (inside(rings, x, z)) windows.push([x - WINDOW / 2, z - WINDOW / 2]); }
  const seen = windows.filter((_, i) => windows.length <= MOST || Math.floor((i * MOST) / windows.length) !== Math.floor(((i - 1) * MOST) / windows.length)).map(([x, z]) => spotsIn(rings, picture, x, z)).filter((s) => s.length > 3 * 700);
  if (!seen.length) return null;
  const score = (d) => seen.reduce((sum, s) => sum + lined(s, d), 0) / seen.length, ways = Array.from({ length: 90 }, (_, i) => score(i * 2)), usual = [...ways].sort((a, b) => a - b)[45];
  let way = ways.indexOf(Math.max(...ways)) * 2;
  for (const d of [way - 1, way + 1]) if (score(d) > score(way)) way = d;
  const clear = score(way) / (usual + 0.004);
  return clear > CLEAR ? { way: (way + 180) % 180, clear } : null;
}

/** The way each of these fields is worked, or null for a place without sharp photos. They lie in a folder that is named after what is in them. */
export async function rowsFrom(folder, fields) {
  const made = existsSync(folder) && readdirSync(folder).find((n) => existsSync(join(folder, n, "index.json")));
  if (!made) return null;
  const picture = await groundPicture(join(folder, made));
  return fields.map((rings) => rowsIn(rings, picture));
}
