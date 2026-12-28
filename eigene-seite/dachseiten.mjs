// Which parts of the map's roofs get a color. A side of a roof gets one color as a whole wherever that is nearly true, and otherwise it is cut along and across its eaves. So every border is straight, and most of them lie on an edge of the roof.
import { area, boxOf } from "../packages/opencities/src/builder/geo.mjs";

/** Every side of a roof is looked at in cells this wide, in meters, and a hall in wider ones. */
const CELL = 0.5, HALL = 1600;
/** No part is narrower than this many meters or smaller than this many square meters. */
const NARROW = 1.5, LEAST = 3;
/** A cut has to put this many square meters right, and at least this share of the side of the roof. */
const WORTH = 4, SHARE = 0.08;
/** How much it counts when a color covers a spot that has none in the register, beside a spot with the wrong color. Many of these are only the rim of a roof, a window or a chimney. */
const BARE = 0.7;
/** The same for a spot under a higher roof, where a color could shine through from far away, and for one that has to stay without a color. */
const UNDER = 0.5, KEPT = 10;

// `area` counts in half meters.
export const size = (ring) => area(ring) * 4;

const total = (list) => list.reduce((a, b) => a + b, 0);
/** How mixed the colors of a part are, from how much of each is in it: 0 for a single one. */
const mixed = (list) => { const n = total(list); return n && n - list.reduce((sum, v) => sum + v * v, 0) / n; };

/** Marks the cells of a grid that have their middle inside the outlines, row by row. */
function fill(on, mark, rings, x0, y0, cell, wide, high) {
  const cuts = Array.from({ length: high }, () => []);
  // Every line crosses some rows, and the cells between each pair of crossings in a row are inside.
  for (const r of rings) r.forEach(([ax, ay], i) => {
    const [bx, by] = r[(i + 1) % r.length], [low, top] = ay < by ? [ay, by] : [by, ay];
    for (let j = Math.max(0, Math.ceil((low - y0) / cell - 0.5)); j < high && y0 + (j + 0.5) * cell < top; j++) cuts[j].push(ax + ((bx - ax) * (y0 + (j + 0.5) * cell - ay)) / (by - ay));
  });
  cuts.forEach((row, j) => { row.sort((a, b) => a - b); for (let k = 0; k + 1 < row.length; k += 2) for (let i = Math.max(0, Math.ceil((row[k] - x0) / cell - 0.5)); i < wide && x0 + (i + 0.5) * cell < row[k + 1]; i++) on[j * wide + i] = mark; });
  return on;
}

/** An outline cut along the line through `at` that runs `way`: the pieces to the left of it, and those to the right. */
export function cut(ring, [ax, ay], [wx, wy]) {
  // A corner on the line counts as just left of it.
  const off = ring.map(([x, y]) => { const d = wx * (y - ay) - wy * (x - ax); return Math.abs(d) < 1e-6 ? 1e-6 : d; }), n = ring.length, first = off.findIndex((d, i) => d > 0 !== off[(i + n - 1) % n] > 0);
  if (first < 0) return off[0] > 0 ? [[ring], []] : [[], [ring]];
  /** The stretches of the outline on either side, each from where it crosses the line to where it comes back. */
  const runs = [], crossed = (i) => { const j = (i + n - 1) % n, t = off[j] / (off[j] - off[i]); return ring[j].map((v, k) => v + (ring[i][k] - v) * t); };
  for (let k = 0; k < n; k++) {
    const i = (first + k) % n;
    if (off[i] > 0 !== off[(i + n - 1) % n] > 0) { const c = crossed(i); runs.at(-1)?.points.push(c); runs.push({ left: off[i] > 0, points: [c] }); }
    runs.at(-1).points.push(ring[i]);
  }
  runs.at(-1).points.push(runs[0].points[0]);
  // The line is inside between its first and second crossing, its third and fourth, and so on. That is where the stretches close.
  const order = runs.map((_, i) => i).sort((a, b) => { const [p, q] = [runs[a].points[0], runs[b].points[0]]; return wx * (p[0] - q[0]) + wy * (p[1] - q[1]); }), other = [];
  order.forEach((c, i) => { other[c] = order[i ^ 1]; });
  const out = [[], []], used = new Set();
  runs.forEach((run, start) => {
    const points = [];
    for (let i = start; !used.has(i) && runs[i].left === run.left;) { used.add(i); points.push(...runs[i].points); i = other[(i + 1) % runs.length]; }
    const slim = points.filter((p, i) => { const q = points[(i + 1) % points.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01; });
    if (slim.length > 2 && Math.abs(size(slim)) > 0.1) out[run.left ? 0 : 1].push(slim);
  });
  return out;
}
const halves = (rings, at, way) => rings.map((r) => cut(r, at, way)).reduce(([a, b], [c, d]) => [[...a, ...c], [...b, ...d]], [[], []]);

/** The parts of one side of a roof that get a color. `roofs` are those of the register over it, each with its `kind`, which stands for what gets a color together, or null for one that has to stay without a color, and its `rings`, and `seen` says whether this side is what one sees from above at a spot. Each part has its `rings`, the `kind` of its color, and how many square meters of each roof with that kind are in it. */
export function partsOf({ ring, side, east, north }, roofs, seen) {
  const points = ring.map(({ x, y }) => [x, y]);
  let whole = [points];
  if (side) {
    const s = side.map(({ x, y }) => [x, y]), round = size(s) < 0 ? s.reverse() : s;
    round.forEach((a, i) => { const b = round[(i + 1) % round.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]); if (long > 0.01) [whole] = halves(whole, a, [(b[0] - a[0]) / long, (b[1] - a[1]) / long]); });
  }
  if (!whole.length) return [];
  // From here on, x runs along the eaves, or along the longest wall below a flat roof.
  let way = [-north, east];
  if (Math.hypot(...way) < 0.02) points.forEach((a, i) => { const b = points[(i + 1) % points.length], d = [b[0] - a[0], b[1] - a[1]]; if (i === 0 || Math.hypot(...d) > Math.hypot(...way)) way = d; });
  const long = Math.hypot(...way), [c, s] = way.map((v) => v / long), turned = (rings) => rings.map((r) => r.map(([x, y]) => [x * c + y * s, y * c - x * s])), back = (rings) => rings.map((r) => r.map(([x, y]) => [x * c - y * s, x * s + y * c]));
  whole = turned(whole);
  const [x0, y0, x1, y1] = boxOf(whole.flat()), big = whole.reduce((sum, r) => sum + Math.abs(size(r)), 0), cell = big > HALL ? CELL * 2 : CELL, one = cell * cell, wide = Math.ceil((x1 - x0) / cell), high = Math.ceil((y1 - y0) / cell);
  /** Which roof is over each cell: -1 for none, -2 outside this side of the roof, and -3 where a higher one covers it. */
  const over = new Int32Array(wide * high).fill(-1), here = fill(new Uint8Array(wide * high), 1, whole, x0, y0, cell, wide, high);
  roofs.forEach(({ rings }, k) => fill(over, k, turned(rings), x0, y0, cell, wide, high));
  if (!over.some((k, at) => k >= 0 && here[at] && roofs[k].kind)) return [];
  here.forEach((on, at) => { const x = x0 + ((at % wide) + 0.5) * cell, y = y0 + (Math.floor(at / wide) + 0.5) * cell; if (!on) over[at] = -2; else if (!seen(x * c - y * s, x * s + y * c)) over[at] = -3; });
  const kinds = [...new Set(roofs.flatMap((r) => r.kind ?? []))], last = kinds.length, kindOf = roofs.map((r) => (r.kind ? kinds.indexOf(r.kind) : last)), worth = Math.max(WORTH, big * SHARE);

  /** The best way to color a rectangle of cells: as one, or cut in two. */
  const plan = (i0, j0, i1, j1) => {
    const columns = Array.from({ length: i1 - i0 }, () => new Float64Array(last + 1)), rows = Array.from({ length: j1 - j0 }, () => new Float64Array(last + 1)), all = new Float64Array(last + 1);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const k = over[j * wide + i]; if (k === -2) continue; const kind = k < 0 ? last : kindOf[k], much = one * (k === -1 ? BARE : k === -3 ? UNDER : kind === last ? KEPT : 1); columns[i - i0][kind] += much; rows[j - j0][kind] += much; all[kind] += much; }
    const sum = total(all), most = sum ? all.indexOf(Math.max(...all)) : last, leaf = { kind: most, wrong: sum - all[most], cuts: 0, box: [i0, j0, i1, j1] };
    if (leaf.wrong < worth) return leaf;
    let best = null, least = Infinity;
    for (const [lines, across] of [[columns, true], [rows, false]]) {
      const before = new Float64Array(last + 1), after = all.slice();
      lines.forEach((line, k) => {
        if (k * cell >= NARROW && (lines.length - k) * cell >= NARROW && total(before) >= LEAST && total(after) >= LEAST) { const m = mixed(before) + mixed(after); if (m < least - 1e-9) [least, best] = [m, { across, k }]; }
        line.forEach((v, kind) => { before[kind] += v; after[kind] -= v; });
      });
    }
    if (!best) return leaf;
    const { across, k } = best, parts = across ? [plan(i0, j0, i0 + k, j1), plan(i0 + k, j0, i1, j1)] : [plan(i0, j0, i1, j0 + k), plan(i0, j0 + k, i1, j1)], cuts = parts[0].cuts + parts[1].cuts + 1, wrong = parts[0].wrong + parts[1].wrong;
    return wrong + cuts * worth < leaf.wrong ? { across, at: across ? x0 + (i0 + k) * cell : y0 + (j0 + k) * cell, parts, cuts, wrong } : leaf;
  };
  const colored = ({ parts, across, at, kind, box }, rings) => {
    if (parts) { const [a, b] = across ? halves(rings, [at, 0], [0, 1]) : halves(rings, [0, at], [-1, 0]); return [...colored(parts[0], a), ...colored(parts[1], b)]; }
    if (kind === last || !rings.length) return [];
    const own = new Map();
    for (let j = box[1]; j < box[3]; j++) for (let i = box[0]; i < box[2]; i++) { const k = over[j * wide + i]; if (k >= 0 && kindOf[k] === kind) own.set(roofs[k], (own.get(roofs[k]) ?? 0) + one); }
    return [{ kind: kinds[kind], rings: back(rings), roofs: own }];
  };
  return colored(plan(0, 0, wide, high), whole);
}
