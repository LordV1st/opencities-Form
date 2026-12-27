// Reads the lines on a road from a sharp photo of the ground: the middle line, the edges, lanes and strips for bicycles.
// A road is unrolled into a straight strip first, because its paint runs along it and stays in one place across it.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { SHARP_LEVELS, SHARP_TILE, unpackTiles } from "../engine/sharp-format.mjs";
import { simplify } from "./geo.mjs";

/** Meters between two samples, along the road and across it. */
const STEP = 0.1;
/** How much brighter than the asphalt on both sides paint has to be, and how unlike those two sides can be. Next to a car or a curb they differ. */
const BRIGHT = 0.075, UNLIKE = 0.13;
/** From which share on a pattern is a zebra crossing without a word from the map. The shade of a tree stays below it. */
export const ZEBRA = 0.4;
/** How `sharp` and `clear` a line has to be to count as paint, see `looks`: first where a line is usual, and then anywhere else on the road. There, one that is less clear needs a clear one in the same row, or 8 m of its own. */
const USUAL = [0.4, 3], ELSEWHERE = [0.55, 3], CLEAR = 6, LONG = 8;
/** The shortest line that counts, and the longest gap within one, in samples. */
const SHORT = 8, GAP = 4;

/** Answers how bright the photo is at a spot in meters east and north, from 0 to 255, or NaN where this level doesn't reach. `folder` holds the tiles that `npm run ground` made. */
export function photoOf(folder, level = 0) {
  const { size, across } = SHARP_LEVELS[level], tiles = new Map(), files = new Map(), wide = size * SHARP_TILE;
  const tileAt = (x, y) => [Math.floor(x / wide), Math.floor(-y / wide)];
  return {
    /** Loads what lies around a line, and forgets the rest. */
    async around(line, room) {
      const need = new Set();
      line.forEach(([x, y], i) => { const [a, b] = line[Math.max(0, i - 1)], n = Math.ceil(Math.hypot(x - a, y - b) / 20) || 1; for (let k = 0; k <= n; k++) for (const dx of [-room, room]) for (const dy of [-room, room]) need.add(tileAt(a + ((x - a) * k) / n + dx, b + ((y - b) * k) / n + dy).join()); });
      if (tiles.size > 300) for (const k of tiles.keys()) if (!need.has(k)) tiles.delete(k);
      for (const k of need) {
        if (tiles.has(k)) continue;
        const [tx, tz] = k.split(",").map(Number), name = `${level}_${Math.floor(tx / across)}_${Math.floor(tz / across)}.bin`, at = (n) => ((n % across) + across) % across;
        if (!files.has(name)) { if (files.size > 40) files.delete(files.keys().next().value); const f = join(folder, name), b = existsSync(f) && readFileSync(f); files.set(name, b ? unpackTiles(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) : null); }
        const blob = files.get(name)?.[at(tz) * across + at(tx)];
        tiles.set(k, blob?.size ? await sharp(Buffer.from(await blob.arrayBuffer())).grayscale().raw().toBuffer() : null);
      }
    },
    bright(x, y) {
      const px = x / size - 0.5, py = -y / size - 0.5, i = Math.floor(px), j = Math.floor(py), u = px - i, v = py - j;
      const at = (a, b) => { const tx = Math.floor(a / SHARP_TILE), tz = Math.floor(b / SHARP_TILE), t = tiles.get(`${tx},${tz}`); return t ? t[(b - tz * SHARP_TILE) * SHARP_TILE + a - tx * SHARP_TILE] : Number.NaN; };
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    },
  };
}

/** The lines painted along a road. `half` is how far to look on both sides of its middle `line`, `inside` how far its asphalt reaches, and `bright` answers how bright a spot is. `usual` says whether a line belongs at so many meters to the right of the middle, and anywhere else it has to be clearer. Also says where `zebras` may be and how sure that is, and which share of the road the photo shows. */
export function paintAlong(line, half, bright, inside = half - 0.8, usual = () => true) {
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const long = far[far.length - 1], rows = Math.floor(long / STEP) + 1, cols = 2 * Math.round(half / STEP) + 1;
  let at = 1;
  const spot = (s) => { while (at < line.length - 1 && far[at] < s) at++; while (at > 1 && far[at - 1] > s) at--; const t = (s - far[at - 1]) / (far[at] - far[at - 1] || 1); return [line[at - 1][0] + (line[at][0] - line[at - 1][0]) * t, line[at - 1][1] + (line[at][1] - line[at - 1][1]) * t]; };
  // The way across turns slowly in a bend, so the strip has no folds.
  const frames = Array.from({ length: rows }, (_, r) => { const s = r * STEP, a = spot(Math.max(0, s - 2)), b = spot(Math.min(long, s + 2)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [spot(s), [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]]; });
  const strip = new Float32Array(rows * cols), world = (r, c) => { const [[x, y], [nx, ny]] = frames[Math.max(0, Math.min(rows - 1, r))], o = (c - (cols - 1) / 2) * STEP; return [x + nx * o, y + ny * o]; };
  let seen = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const v = bright(...world(r, c)); strip[r * cols + c] = v; if (c === (cols - 1) / 2 && v === v) seen++; }
  // Smooth along the road, so that specks and twigs fade and paint stays.
  const calm = new Float32Array(rows * cols), R = 3;
  for (let c = 0; c < cols; c++) { let sum = 0, n = 0; for (let r = -R; r < rows; r++) { if (r + R < rows) { sum += strip[(r + R) * cols + c]; n++; } if (r - R - 1 >= 0) { sum -= strip[(r - R - 1) * cols + c]; n--; } if (sum !== sum) { sum = 0; n = 0; for (let k = Math.max(0, r - R); k <= Math.min(rows - 1, r + R); k++) { const v = strip[k * cols + c]; if (v === v) { sum += v; n++; } } } if (r >= 0) calm[r * cols + c] = n ? sum / n : Number.NaN; } }
  const mask = new Uint8Array(rows * cols);
  for (let r = 0; r < rows; r++) for (let c = 6; c < cols - 6; c++) {
    const g = (k) => calm[r * cols + c + k], l = (g(-5) + g(-4) + g(-3)) / 3, m = (g(3) + g(4) + g(5)) / 3, mid = (g(-1) + 2 * g(0) + g(1)) / 4;
    if ((mid - Math.max(l, m)) / (Math.max(l, m) + 15) > BRIGHT && Math.abs(l - m) / (l + m + 15) < UNLIKE) mask[r * cols + c] = 1;
  }
  // What hangs together is one line, also over a short gap.
  const lines = [], stack = [];
  for (let first = 0; first < mask.length; first++) {
    if (mask[first] !== 1) continue;
    const by = new Map();
    stack.push(first); mask[first] = 2;
    while (stack.length) {
      const i = stack.pop(), r = (i / cols) | 0, c = i % cols, e = by.get(r);
      if (e) { e[0] += c; e[1]++; } else by.set(r, [c, 1]);
      for (let dr = -GAP; dr <= GAP; dr++) for (let dc = -1; dc <= 1; dc++) { const y = r + dr, x = c + dc; if (y >= 0 && y < rows && x >= 0 && x < cols && mask[y * cols + x] === 1) { mask[y * cols + x] = 2; stack.push(y * cols + x); } }
    }
    const all = [...by].sort((a, b) => a[0] - b[0]).map(([r, [sum, n]]) => [r, sum / n, n]), from = all[0][0], to = all[all.length - 1][0], tall = to - from + 1;
    if (tall < SHORT || all.length < tall * 0.7 || all.reduce((n, a) => n + a[2], 0) / all.length > 5) continue;
    const path = [];
    for (let r = from; ; r = Math.min(to, r + 10)) { const near = all.filter((a) => Math.abs(a[0] - r) <= 6); if (near.length) path.push([r, near.reduce((n, a) => n + a[1], 0) / near.length]); if (r === to) break; }
    // Paint runs along the road. A twig or a gutter that wanders doesn't.
    const drift = path.slice(1).reduce((n, p, i) => n + Math.abs(p[1] - path[i][1]), 0) / tall;
    if (drift > 0.25) continue;
    const off = (path.reduce((n, p) => n + p[1], 0) / path.length - (cols - 1) / 2) * STEP, { sharp, clear } = looks(calm, cols, path, rows), least = usual(off) ? USUAL : ELSEWHERE;
    if (sharp < least[0] || clear < least[1]) continue;
    lines.push({ sure: least === USUAL || clear >= CLEAR || tall * STEP >= LONG, from: from * STEP, to: to * STEP, off, line: simplify(path.map(([r, c]) => { const [a, b] = [world(r, Math.floor(c)), world(r, Math.floor(c) + 1)], t = c - Math.floor(c); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }), 0.06) });
  }
  for (let more = true; more; ) { more = false; for (const a of lines) if (!a.sure && lines.some((b) => b.sure && Math.abs(b.off - a.off) < 0.2 && Math.max(b.from - a.to, a.from - b.to) < 10)) more = a.sure = true; }
  const zebras = zebrasIn(calm, rows, cols, Math.round(Math.max(0, half - inside) / STEP)), paint = lines.filter((a) => a.sure);
  return { lines: paint.filter((a) => proven(a, paint) && !zebras.some(([z, sure]) => sure > ZEBRA && Math.abs((a.from + a.to) / 2 - z) < 4 && a.to - a.from < 8)), zebras, seen: seen / rows };
}

/** How a line looks across the road. `sharp` says which share of its light is gone 20 cm beside its middle: most of it for paint, and little for the pale strip between the tracks of the wheels. `clear` says how much the line stands out from what changes beside it, which is little in the shade of a tree. */
function looks(calm, cols, path, rows) {
  const across = Array.from({ length: 13 }, () => []), beside = [];
  for (let i = 1; i < path.length; i++) for (let [r, c] = path[i - 1], n = Math.max(1, path[i][0] - r), k = 0; k < n; k++) {
    const x = Math.round(c + ((path[i][1] - c) * k) / n), g = (d) => calm[Math.min(rows - 1, r + k) * cols + Math.max(0, Math.min(cols - 1, x + d))];
    across.forEach((l, d) => l.push(g(d - 6)));
    beside.push([(g(-5) + g(-4)) / 2, (g(4) + g(5)) / 2]);
  }
  const middle = (l) => l.sort((a, b) => a - b)[l.length >> 1] ?? 0, typical = across.map(middle), top = typical.indexOf(Math.max(...typical.slice(5, 8)), 5), at = (d) => typical[Math.max(0, Math.min(12, top + d))];
  const more = Math.max(1, at(0) - Math.max(at(-4) + at(-5), at(4) + at(5)) / 2), change = middle(beside.slice(7).flatMap((b, i) => [Math.abs(b[0] - beside[i][0]), Math.abs(b[1] - beside[i][1])]));
  return { sharp: (at(0) - (at(-2) + at(2)) / 2) / more, clear: more / (change + 2) };
}

/** How far along the road there may be zebra crossings, each with how much of the light and dark across the road its stripes explain, from 0 to 1. Across one, light and dark take turns every half meter, for about 4 m along the road. `calm` holds the road in `rows` along it and `cols` across. */
function zebrasIn(calm, rows, cols, edge) {
  const first = Math.max(0, edge), last = cols - 1 - first, found = stripesIn(calm, rows, cols, first, last, [0.036, 0.12, 2]);
  // An island in the middle breaks the row of stripes, and the map's line may lie beside it. So 3 m of the road are enough, where they are clearer.
  for (let c = 0; c + 30 < cols; c += 5) found.push(...stripesIn(calm, rows, cols, c, c + 30, [0.045, 0.72, 2.4]));
  const out = [];
  for (const a of found.sort((a, b) => b[1] - a[1])) if (!out.some((b) => Math.abs(b[0] - a[0]) < 4)) out.push(a);
  return out;
}

/** The stripes between two columns. `least` says how strong they have to be, which share of all light and dark, and how much stronger than the road around them. */
function stripesIn(calm, rows, cols, first, last, least) {
  const out = [], wide = last - first + 1;
  const waves = [9, 10, 11, 12].map((p) => Array.from({ length: cols }, (_, c) => [Math.cos((2 * Math.PI * c) / p), Math.sin((2 * Math.PI * c) / p)]));
  const beat = [], pure = [];
  for (let r = 0; r < rows; r += 2) {
    let sum = 0, best = 0, all = 0;
    for (let c = first; c <= last; c++) sum += calm[r * cols + c];
    const mean = sum / wide;
    for (let c = first; c <= last; c++) all += (calm[r * cols + c] - mean) ** 2;
    for (const wave of waves) { let x = 0, y = 0; for (let c = first; c <= last; c++) { const v = calm[r * cols + c] - mean; x += v * wave[c][0]; y += v * wave[c][1]; } best = Math.max(best, Math.hypot(x, y) / wide / (mean + 15)); }
    // Where the photo ends, there is no number.
    beat.push(best || 0);
    // Which share of all light and dark is this one wave. In the shade of a tree it is small.
    pure.push((2 * (best * (mean + 15)) ** 2 * wide) / (all || 1) || 0);
  }
  const middle = (l) => l.reduce((n, v) => n + v, 0) / (l.length || 1);
  /** How bright a share of the road is on average, from row `a` to row `b`. */
  const light = (a, b, share) => { const l = []; for (let r = Math.max(0, a); r <= Math.min(rows - 1, b); r += 2) { const row = [...calm.subarray(r * cols + first, r * cols + last + 1)].filter((v) => v === v).sort((x, y) => x - y); if (row.length) l.push(row[Math.floor(row.length * share)]); } return middle(l); };
  for (let i = 0; i < beat.length; i++) {
    if (!(beat[i] > 0.03)) continue;
    let to = i;
    while (beat[to + 1] > 0.03 || beat[to + 2] > 0.03) to++;
    const long = (to - i) * 2 * STEP, around = [...beat.slice(Math.max(0, i - 25), Math.max(0, i - 3)), ...beat.slice(to + 4, to + 26)], strong = middle(beat.slice(i, to + 1)), sure = middle(pure.slice(i, to + 1));
    // The pattern is there for the length of a crossing, and the road around it is plain. Paint is at least as bright as that road, and the gaps between the twigs of a shade aren't where a part of the road lies in the sun.
    if (long > 2.5 && long < 7 && strong > Math.max(least[0], least[2] * middle(around)) && sure > least[1] && light(2 * i, 2 * to, 0.85) > 0.95 * Math.max(light(2 * i - 60, 2 * i - 25, 0.5), light(2 * to + 25, 2 * to + 60, 0.5))) out.push([(i + to) * STEP, Math.min(1, sure)]);
    i = to + 1;
  }
  return out;
}

/** Whether a line is paint: long ones are, and shorter ones only in a row with others, because dashes come in rows and twigs, cars and curbs don't. */
function proven(a, all) {
  const long = a.to - a.from, row = (reach, off) => all.filter((b) => b !== a && Math.abs(b.off - a.off) < off && Math.max(b.from - a.to, a.from - b.to) < reach).length;
  return long >= 6 || (long >= 1.7 ? row(14, 0.35) >= 1 : row(6, 0.2) >= 3);
}

/** How far to the left and to the right of a country road its edge lines are, from a photo that is too coarse to show a single line. All along the road they still add up to a brighter strip. Null when neither side has one. */
export function edgeLines(line, half, bright) {
  const O = 0.2, n = Math.ceil((half + 2.2) / O), rows = Array.from({ length: 2 * n + 1 }, () => []);
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 0; s < l; s += 1) { const x = a[0] + ((b[0] - a[0]) * s) / l, y = a[1] + ((b[1] - a[1]) * s) / l; for (let k = -n; k <= n; k++) { const v = bright(x + ((b[1] - a[1]) / l) * k * O, y - ((b[0] - a[0]) / l) * k * O); if (v === v) rows[k + n].push(v); } }
  }
  if (rows.some((r) => r.length < 40)) return null;
  const typical = rows.map((r) => r.sort((a, b) => a - b)[r.length >> 1]), at = (o) => typical[Math.round(o / O) + n];
  const side = (way) => { let best = null; for (let o = half - 1.2; o <= half + 0.6; o += O) { const more = at(way * o) - Math.max(at(way * (o - 0.8)), at(way * (o - 1.2)), at(way * (o + 1))); if (more >= 3 && (!best || more > best[1])) best = [o, more]; } return best?.[0]; };
  const left = side(-1), right = side(1);
  return left || right ? [left ?? right, right ?? left] : null;
}
