// Finer ground: heights between the corners of a map's own squares, from a public laser scan with 1 meter detail. Banks, ramps and
// castle hills get their real shape, while flat fields stay as they are. The viewer reads relief.json before anything is built, so
// every house, tree and street stands on it. See "Finer ground from a laser scan" in BUILDING.md.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { written } from "../engine/heights.ts";
import { DEEPEST, grow, handmade, heightsIn, PARTS, reliefNow, stampOf } from "../engine/relief.ts";
import { groundOf } from "../engine/hills.ts";
import { holds, mended, readWater } from "../engine/water-shapes.ts";
import { groundFrom } from "./bridges.mjs";
import { drawnIn } from "./drawn.mjs";
import { METERS } from "./geo.mjs";
import { placedAgain } from "./models.mjs";
import { SCAN, scanTile } from "./water.mjs";

/** How much the scan is smoothed, in meters, so that furrows and single stones don't make the ground restless. */
const SMOOTH = 0.9;
/** What a number of 1 stands for, in centimeters, and how much of it a height has to be off before it is written. */
const UNIT = 10, WORTH = 0.8;
/** How far the ground may be off, in meters, and how many squares around a street or a house that holds for. Farther out only larger shapes show, and the file has to stay small, because the map waits for it. */
const ROOM = [[0.18, 1], [0.35, 6], [0.7, Infinity]];
/** Past the `core` of a place that draws everything up to its border, the ground may be off by this many times more. Fewer people look there, and the map has to open as fast. */
const OUTER = 1.4;
/** How far past the top of a bank the scan still shows the bank, in meters. */
const PAST = 1;

const read = (folder, name) => JSON.parse(readFileSync(join(folder, name), "utf8"));
/** The ground as the viewer draws it, but without what extras change: without the holes of streams, and with its finer heights. Scripts that put something on it take `groundIn` from apart.mjs, which knows the extras too. `made` is the ground that relief.json was made for, where extras changed it since. */
export function hillsIn(folder, { hills } = read(folder, "scene.json"), made = hills) {
  if (!hills) return hills;
  const water = existsSync(join(folder, "water.json")) ? read(folder, "water.json") : null, whole = (h) => (water ? mended(h, water) : h), own = whole(hills);
  if (!existsSync(join(folder, "relief.json"))) return own;
  const file = read(folder, "relief.json");
  if (file.stamp !== stampOf(made === hills ? own : whole(made))) throw new Error('relief.json was made for other ground heights. Run "npm run relief" first.');
  return { ...own, relief: reliefNow(own, file) };
}

/** The scan at every corner of the finest squares, in meters above the map's zero, or NaN where it has nothing. */
async function scanned([lat0, lon0], { half, across, low = 0 }, say) {
  const { zoom, size } = SCAN, wide = (across - 1) * PARTS + 1, step = (2 * half) / (wide - 1), n = 2 ** zoom * size, kx = METERS * Math.cos((lat0 * Math.PI) / 180);
  /** Which pixels a height is made of, and how much each counts. */
  const parts = (at) => { const sigma = SMOOTH / ((360 * kx) / n), r = Math.ceil(2.5 * sigma), from = Math.round(at) - r, w = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-(((from + i - at) / sigma) ** 2) / 2)), sum = w.reduce((a, b) => a + b); return { from, w: w.map((v) => v / sum) }; };
  const xs = Array.from({ length: wide }, (_, p) => parts(((lon0 + (p * step - half) / kx + 180) / 360) * n - 0.5));
  const ys = Array.from({ length: wide }, (_, q) => parts(((1 - Math.asinh(Math.tan(((lat0 + (half - q * step) / METERS) * Math.PI) / 180)) / Math.PI) / 2) * n - 0.5));
  const out = new Float32Array(wide * wide), taps = xs[0].w.length, x0 = Math.floor(xs[0].from / size), x1 = Math.floor((xs.at(-1).from + taps) / size), y0 = Math.floor(ys[0].from / size), y1 = Math.floor((ys.at(-1).from + taps) / size);
  const from = Int32Array.from(xs, (p) => p.from - x0 * size), weight = Float32Array.from(xs.flatMap((p) => p.w)), raw = new Float32Array((x1 - x0 + 1) * size), line = new Float32Array(wide);
  let missing = 0, first = 0;
  for (let y = y0; y <= y1; y++) {
    const tiles = await Promise.all(Array.from({ length: x1 - x0 + 1 }, (_, i) => scanTile(x0 + i, y)));
    missing += tiles.filter((t) => !t).length;
    for (let r = 0; r < size; r++) {
      const row = y * size + r;
      while (first < wide && ys[first].from + taps <= row) first++;
      if (first === wide || ys[first].from > row) continue;
      tiles.forEach((t, i) => { for (let c = 0, a = i * size, b = r * size * 3; c < size; c++, a++, b += 3) raw[a] = t ? t[b] * 256 + t[b + 1] + t[b + 2] / 256 - 32768 - low : NaN; });
      for (let p = 0; p < wide; p++) { let s = 0; for (let k = 0, a = from[p], b = p * taps; k < taps; k++) s += raw[a + k] * weight[b + k]; line[p] = s; }
      for (let q = first; q < wide && ys[q].from <= row; q++) { const w = ys[q].w[row - ys[q].from], at = q * wide; for (let p = 0; p < wide; p++) out[at + p] += w * line[p]; }
    }
  }
  if (missing) say(`${missing} squares of the scan are missing. The ground stays as it is there.`);
  return out;
}

/** Marks the beds of streams and lakes. The viewer digs those itself, so the ground goes on over them from bank to bank. */
export function bedsOf({ streams, lakes }, { half, across }) {
  const wide = (across - 1) * PARTS + 1, step = (2 * half) / (wide - 1), beds = new Uint8Array(wide * wide);
  const each = (x0, z0, x1, z1, is) => { for (let q = Math.max(0, Math.ceil((z0 + half) / step)); q <= Math.min(wide - 1, (z1 + half) / step); q++) for (let p = Math.max(0, Math.ceil((x0 + half) / step)); p <= Math.min(wide - 1, (x1 + half) / step); p++) if (!beds[q * wide + p] && is(p * step - half, q * step - half)) beds[q * wide + p] = 1; };
  for (const { cuts } of streams) for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1], dx = b.x - a.x, dz = b.z - a.z, long = dx * dx + dz * dz || 1, r = Math.max(a.tl, a.tr, b.tl, b.tr) + PAST;
    each(Math.min(a.x, b.x) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.z, b.z) + r, (x, z) => {
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / long)), mix = (u, v) => u + (v - u) * t, ex = x - a.x - dx * t, ez = z - a.z - dz * t, left = ex * mix(a.nx, b.nx) + ez * mix(a.nz, b.nz) >= 0;
      return Math.hypot(ex, ez) < (left ? mix(a.tl, b.tl) : mix(a.tr, b.tr)) + PAST;
    });
  }
  for (const { top, box: [x0, z0, x1, z1] } of lakes) {
    each(x0, z0, x1, z1, (x, z) => holds(top, x, z));
    top.forEach(([x, z], i) => { const [u, v] = top[(i + 1) % top.length], n = Math.ceil(Math.hypot(u - x, v - z)) || 1; for (let k = 0; k < n; k++) { const a = x + ((u - x) * k) / n, b = z + ((v - z) * k) / n; each(a - PAST, b - PAST, a + PAST, b + PAST, (c, d) => Math.hypot(c - a, d - b) < PAST); } });
  }
  return beds;
}

/** Stretches a smooth sheet over the marked spots, from what lies around them. */
export function bridged(up, marked, wide) {
  // First roughly, from ever wider averages, and then evened out.
  const levels = [{ up, wide }];
  let own = Float32Array.from(marked, (m) => (m ? 0 : 1));
  const weights = [own];
  while (levels.at(-1).wide > 8 && levels.length < 9) {
    const { up: big, wide: w } = levels.at(-1), W = (w + 1) >> 1, small = new Float32Array(W * W), sum = new Float32Array(W * W);
    for (let q = 0; q < w; q++) for (let p = 0; p < w; p++) { const o = own[q * w + p]; if (o && big[q * w + p] === big[q * w + p]) { const k = (q >> 1) * W + (p >> 1); small[k] += o * big[q * w + p]; sum[k] += o; } }
    for (let k = 0; k < small.length; k++) if (sum[k]) { small[k] /= sum[k]; sum[k] = 1; }
    levels.push({ up: small, wide: W });
    weights.push((own = sum));
  }
  for (let l = levels.length - 2; l >= 0; l--) {
    const { up: big, wide: w } = levels[l], { up: small, wide: W } = levels[l + 1], has = weights[l];
    for (let q = 0; q < w; q++) for (let p = 0; p < w; p++) if (!has[q * w + p]) {
      const x = Math.max(0, (p - 0.5) / 2), y = Math.max(0, (q - 0.5) / 2), i = Math.min(W - 2, Math.floor(x)), j = Math.min(W - 2, Math.floor(y)), u = x - i, v = y - j, k = j * W + i;
      big[q * w + p] = (small[k] * (1 - u) + small[k + 1] * u) * (1 - v) + (small[k + W] * (1 - u) + small[k + W + 1] * u) * v;
    }
  }
  const spots = [];
  for (let k = 0; k < marked.length; k++) if (marked[k]) spots.push(k);
  for (let round = 0; round < 60; round++) for (const k of spots) {
    const p = k % wide, sides = [p ? k - 1 : k, p < wide - 1 ? k + 1 : k, k >= wide ? k - wide : k, k + wide < up.length ? k + wide : k];
    up[k] += 1.5 * ((up[sides[0]] + up[sides[1]] + up[sides[2]] + up[sides[3]]) / 4 - up[k]);
  }
  return up;
}

/** How far each square is from the nearest one with a street, a raised road or a building, in squares. */
export function lived({ roads, buildings = [], parts = [], decks = [] }, { half, across }) {
  const cell = (2 * half) / (across - 1), has = new Uint8Array(across * across), at = (v) => Math.floor((v / 2 + half) / cell), put = (x, y) => { const i = at(x), j = at(-y); if (i >= 0 && j >= 0 && i < across && j < across) has[j * across + i] = 1; };
  const line = (l, k) => { for (let i = 0; i + k < l.length; i += k) { const n = Math.ceil(Math.hypot(l[i + k] - l[i], l[i + k + 1] - l[i + 1]) / cell) || 1; for (let t = 0; t <= n; t++) put(l[i] + ((l[i + k] - l[i]) * t) / n, l[i + 1] + ((l[i + k + 1] - l[i + 1]) * t) / n); } };
  for (const [, ...l] of roads) line(l, 2);
  for (const [, ...l] of decks) line(l, 3);
  for (const [, , ...l] of buildings) line(l, 2);
  for (const p of parts) line(p.slice(10), 2);
  const out = Float32Array.from(has, (h) => (h ? 0 : Infinity)), last = across - 1;
  const near = (k, i, j, way) => { if (i !== (way > 0 ? 0 : last)) out[k] = Math.min(out[k], out[k - way] + 1); if (j !== (way > 0 ? 0 : last)) out[k] = Math.min(out[k], out[k - way * across] + 1); };
  for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) near(j * across + i, i, j, 1);
  for (let j = last; j >= 0; j--) for (let i = last; i >= 0; i--) near(j * across + i, i, j, -1);
  return out;
}

/** How often each square has to be cut until it is close enough to the scan. */
export function cutsOf(scan, across, room) {
  const wide = (across - 1) * PARTS + 1, cuts = new Uint8Array(across * across);
  for (let j = 0; j < across - 1; j++) for (let i = 0; i < across - 1; i++) {
    const k = j * across + i, from = j * PARTS * wide + i * PARTS, most = room[k];
    let cut = 0, known = true;
    for (let b = 0; b <= PARTS && known; b++) for (let a = 0; a <= PARTS; a++) if (Number.isNaN(scan[from + b * wide + a])) { known = false; break; }
    if (!known) continue;
    for (; cut < DEEPEST; cut++) {
      const s = PARTS >> cut;
      let off = 0;
      for (let b = 0; b <= PARTS && off <= most; b++) for (let a = 0; a <= PARTS; a++) {
        if (a % s === 0 && b % s === 0) continue;
        const p = Math.min(PARTS - s, a - (a % s)), q = Math.min(PARTS - s, b - (b % s)), u = (a - p) / s, v = (b - q) / s, at = from + q * wide + p, B = scan[at + s], D = scan[at + s * wide], A = scan[at], E = scan[at + s * wide + s];
        off = Math.max(off, Math.abs((u + v <= 1 ? A + (B - A) * u + (D - A) * v : E + (D - E) * (1 - u) + (B - E) * (1 - v)) - scan[from + b * wide + a]));
        if (off > most) break;
      }
      if (off <= most) break;
    }
    cuts[k] = cut;
  }
  return cuts;
}

/** Turns the scan into the file. `hills` is the ground without the holes of streams, and `room` how far each square may be off. Where that is as far as it likes, nothing changes. */
export function reliefFrom(scan, hills, room) {
  const { across } = hills, wide = (across - 1) * PARTS + 1, up = heightsIn(hills), cuts = cutsOf(scan, across, room), corners = new Int16Array(up.length), middles = Array.from({ length: DEEPEST }, () => []), unit = UNIT / 100;
  const offBy = (gap) => (Math.abs(gap) < WORTH * unit || Number.isNaN(gap) ? 0 : Math.round(gap / unit));
  // Ground that was made by hand keeps its corners, and inside of it nothing has to be known.
  const own = handmade(hills), kept = new Set();
  for (const k of own.keys()) { for (const c of [k, k + 1, k + across, k + across + 1]) kept.add(c); if ([k - 1, k + 1, k - across, k + across].every((n) => own.has(n))) cuts[k] = 0; }
  for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) if ([[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => i < a || j < b || room[(j - b) * across + i - a] === Infinity)) kept.add(j * across + i);
  for (let k = 0; k < up.length; k++) if (!kept.has(k)) up[k] += (corners[k] = offBy(scan[Math.floor(k / across) * PARTS * wide + (k % across) * PARTS] - up[k])) * unit;
  const rows = grow(hills, up, cuts, unit, middles, (guess, k, a, b) => offBy(scan[(Math.floor(k / across) * PARTS + b) * wide + (k % across) * PARTS + a] - guess));
  let made;
  do made = rows.next(); while (!made.done);
  return { file: { across, stamp: stampOf(hills), unit: UNIT, cuts: written(cuts), corners: written(corners), middles: middles.map(written) }, relief: made.value };
}

/** Reads the scan of a place and writes `relief.json`. */
export async function addRelief(folder, say) {
  const place = read(folder, "place.json"), { center } = place, scene = read(folder, "scene.json");
  if (!scene.hills) throw new Error("This place has no ground heights yet, and finer ones need them.");
  if (scene.hills.fine && scene.hills.fine.across !== PARTS) throw new Error(`The ground that was made by hand has ${scene.hills.fine.across} parts along a square, and the finer ground needs ${PARTS}.`);
  const file = existsSync(join(folder, "water.json")) ? read(folder, "water.json") : null, hills = file ? mended(scene.hills, file) : scene.hills, { across } = hills, wide = (across - 1) * PARTS + 1;
  say("Reading the laser scan...");
  const scan = await scanned(center, hills, say);
  say("Working out the ground...");
  if (file) bridged(scan, bedsOf(readWater(file, groundOf(hills)), hills), wide);
  const on = drawnIn(folder, place)?.on, cell = (2 * hills.half) / (across - 1), drawn = on && Uint8Array.from({ length: across * across }, (_, k) => Number(on([(k % across) * cell - hills.half, hills.half - Math.floor(k / across) * cell])));
  /** Whether nothing but the ground and its photo is drawn on a square. Its own heights are simpler too. */
  const bare = (k) => drawn && !(drawn[k] || drawn[k + 1] || drawn[k + across] || drawn[k + across + 1]);
  const outer = (k) => drawn && Math.max(Math.abs((k % across) * cell - hills.half), Math.abs(Math.floor(k / across) * cell - hills.half)) > place.draws.core;
  const { file: made, relief } = reliefFrom(scan, hills, lived(scene, hills).map((d, k) => (bare(k) ? Infinity : ROOM.find(([, most]) => d <= most)[0] * (outer(k) ? OUTER : 1))));
  const text = JSON.stringify(made), counts = [0, 0, 0, 0], off = { old: [], now: [] }, old = groundOf(hills), step = (2 * hills.half) / (wide - 1), own = handmade(hills);
  for (let j = 0; j < across - 1; j++) for (let i = 0; i < across - 1; i++) counts[relief.cuts[j * across + i]]++;
  // Ground that was made by hand is meant to differ from the scan, as in an underpass.
  for (let q = 1; q < wide; q += 7) for (let p = 1; p < wide; p += 7) { const v = scan[q * wide + p], k = Math.floor(q / PARTS) * across + Math.floor(p / PARTS); if (!Number.isNaN(v) && !own.has(k) && !bare(k)) { off.old.push(Math.abs(old(p * step - hills.half, q * step - hills.half) - v)); off.now.push(Math.abs(relief.at(p, q) - v)); } }
  const say2 = (l) => { l.sort((a, b) => a - b); return `${(100 * l[l.length >> 1]).toFixed(0)} cm in the middle, ${(100 * l[Math.floor(l.length * 0.99)]).toFixed(0)} cm at 99 percent, ${l.at(-1).toFixed(1)} m at most`; };
  writeFileSync(join(folder, "relief.json"), `${text}\n`);
  // Models stand on this ground too.
  if (scene.models) { const models = placedAgain(folder, scene.models, center, groundFrom(hillsIn(folder, scene))); if (JSON.stringify(models) !== JSON.stringify(scene.models)) writeFileSync(join(folder, "scene.json"), JSON.stringify({ ...scene, models })); }
  say(`The ground was off by ${say2(off.old)}. Now it is off by ${say2(off.now)}.`);
  say(`Wrote ${join(folder, "relief.json")}: ${(gzipSync(text).length / 1e6).toFixed(2)} MB compressed. Squares by how often they are cut: ${counts.join(", ")}`);
}
