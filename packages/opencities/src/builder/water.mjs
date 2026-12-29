// Streams, ditches, ponds and lakes with their real beds. Where the water is comes from OpenStreetMap. How deep a stream
// has cut into the ground, how wide it is and how high the water stands is read from a laser scan with 1 meter detail.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { turnDownhill } from "./downhill.mjs";
import { drawnIn } from "./drawn.mjs";
import { readExtract } from "./extract.mjs";
import { METERS, metersFrom } from "./geo.mjs";
import { cacheDir, getBytes } from "./net.mjs";
import { groundOf } from "./portugal.mjs";
import { SHARP_LEVELS, SHARP_TILE, unpackTiles } from "../engine/sharp-format.mjs";
import { UNITS } from "../engine/water-shapes.ts";

const TILES = "https://tiles.mapterhorn.com", ZOOM = 16, SIZE = 512;
/** Meters between two cross sections, and how far apart the heights in one are read. */
const STEP = 4, FINE = 0.5;
/** How far the map's line may be beside the real bed, and how far out a bank is looked for, in meters. */
const ASIDE = 6, BANK = 10;
/** A bank ends where the ground rises less than this. */
const GENTLE = 0.18;
/** A bed less deep than this, in meters, is a pipe or a dip that nobody would see. */
const SHALLOW = 0.28;
/** Kinds of running water, the smallest first, and the narrowest each is drawn, in meters. */
const KIND = { ditch: 0, drain: 0, stream: 1, canal: 2, river: 2 }, LEAST = [0.5, 0.9, 2];
/** Half the width of roads and paths, where the map doesn't say. */
const HALF = { motorway: 7, trunk: 5.5, primary: 4, secondary: 3.6, tertiary: 3.2, residential: 2.8, unclassified: 2.4, living_street: 2.6, service: 1.9, track: 1.5, path: 0.9, footway: 0.95, cycleway: 1.2, bridleway: 0.9, steps: 1 };
/** Streets with a sidewalk on both sides, and how wide it is on a bridge. */
const WALKS = /^(primary|secondary|tertiary|residential|living_street)$/, WALK = 1.6;
const PATHS = /^(path|footway|cycleway|bridleway|steps|track)$/;

const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Every number becomes the middle one of those around it, so a single wrong one is lost. */
const calm = (l, r = 2, loop = false) => l.map((_, i) => middle(Array.from({ length: 2 * r + 1 }, (_, k) => l[loop ? (i + k - r + l.length * 9) % l.length : clamp(i + k - r, 0, l.length - 1)])));
const even = (l, times = 1, loop = false) => { for (let t = 0; t < times; t++) l = l.map((v, i) => (l[loop ? (i || l.length) - 1 : Math.max(0, i - 1)] + 2 * v + l[loop ? (i + 1) % l.length : Math.min(l.length - 1, i + 1)]) / 4); return l; };

/** A line cut into pieces of the same length. */
export function paced(line, step, loop = false) {
  const all = loop ? [...line, line[0]] : line, out = [];
  let long = 0;
  for (let i = 1; i < all.length; i++) long += Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]);
  const n = Math.max(loop ? 8 : 2, Math.round(long / step)), each = long / n;
  let i = 1, done = 0, piece = Math.hypot(all[1][0] - all[0][0], all[1][1] - all[0][1]);
  for (let k = 0; k <= n - (loop ? 1 : 0); k++) {
    const at = k * each;
    while (i < all.length - 1 && done + piece < at) { done += piece; i++; piece = Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]); }
    const t = piece ? clamp((at - done) / piece, 0, 1) : 0;
    out.push([all[i - 1][0] + (all[i][0] - all[i - 1][0]) * t, all[i - 1][1] + (all[i][1] - all[i - 1][1]) * t]);
  }
  return out;
}

/** To the left of each point of a line, one meter long. */
const lefts = (line, loop = false) => line.map((_, i) => {
  const a = line[loop ? (i || line.length) - 1 : Math.max(0, i - 1)], b = line[loop ? (i + 1) % line.length : Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
});

/** The heights on both sides of each point of a line, from the right to the left, up to `wide` times `FINE` meters away. Past the edge of the scan they are null, which counts as 0. */
const across = (ground, line, wide) => { const n = lefts(line); return line.map(([x, y], i) => Array.from({ length: 2 * wide + 1 }, (_, k) => { const s = (k - wide) * FINE; return ground.at(x + n[i][0] * s, y + n[i][1] * s) ?? null; })); };

/** The closest list that never rises, for water that flows downhill. */
export function falling(l) {
  const blocks = [];
  for (const v of l) {
    blocks.push([v, 1]);
    while (blocks.length > 1 && blocks.at(-2)[0] < blocks.at(-1)[0]) { const [b, m] = blocks.pop(), a = blocks.at(-1); a[0] = (a[0] * a[1] + b * m) / (a[1] + m); a[1] += m; }
  }
  return blocks.flatMap(([v, n]) => Array(n).fill(v));
}

/** The lowest way along a stream: for each cross section the place of its bed, never jumping from one to the next. `cuts` holds the heights of each, from one side to the other. */
export function bedOf(cuts) {
  const wide = cuts[0].length, mid = wide >> 1, back = [];
  let cost = cuts[0].map((h, k) => h + 0.02 * Math.abs(k - mid));
  for (let i = 1; i < cuts.length; i++) {
    const from = [], next = cuts[i].map((h, k) => {
      let best = Infinity, at = k;
      for (let j = Math.max(0, k - 3); j <= Math.min(wide - 1, k + 3); j++) { const c = cost[j] + 0.05 * (j - k) ** 2; if (c < best) [best, at] = [c, j]; }
      from[k] = at;
      return best + h + 0.02 * Math.abs(k - mid);
    });
    back.push(from); cost = next;
  }
  let k = cost.indexOf(Math.min(...cost));
  const out = [k];
  for (let i = back.length - 1; i >= 0; i--) out.unshift((k = back[i][k]));
  return out;
}

/** How far out a bank reaches on one side: where the ground stops rising. `up` holds the heights from the bed outward. */
export function bankOf(up, step = FINE, gentle = GENTLE) {
  let best = 0, at = 1;
  for (let k = 1; k < up.length; k++) { const v = up[k] - up[0] - gentle * k * step; if (v > best) [best, at] = [v, k]; }
  return at * step;
}

/** A line moved into the lowest path beside it, with the heights across it there. */
async function traced(ground, line) {
  await ground.along(line, ASIDE + BANK + 4);
  const span = ASIDE / FINE, bed = even(calm(bedOf(across(ground, line, span).map((h) => even(h))).map((k) => (k - span) * FINE), 2), 2), n = lefts(line), moved = line.map(([x, y], i) => [x + n[i][0] * bed[i], y + n[i][1] * bed[i]]);
  return { line: moved, cuts: across(ground, moved, BANK / FINE) };
}

/** How `low` the bed lies in the heights across a stream, how far out its left and right bank reach, and how `deep` it lies below the lower one. `stops` says where a bank ends early, by meters to the left. */
function banksOf(h, stops = () => false) {
  const mid = h.length >> 1, low = Math.min(h[mid - 1], h[mid], h[mid + 1]);
  const [left, right] = [1, -1].map((side) => {
    const up = [low];
    for (let k = 1; k <= mid && !(k > 2 && stops(k * FINE * side)); k++) up.push(h[mid + k * side]);
    const wide = bankOf(up);
    return { wide, deep: up[Math.round(wide / FINE)] - low };
  });
  return { low, tops: [left.wide, right.wide], deep: Math.min(left.deep, right.deep) };
}

/** Where things are, such as road segments, for finding the ones that cross or come close. `add` puts in one more. */
export function gridOf(items, spanOf, cell = 40) {
  const cells = new Map(), each = ([a, b, c, d], on) => { for (let x = Math.floor(a / cell); x <= Math.floor(c / cell); x++) for (let y = Math.floor(b / cell); y <= Math.floor(d / cell); y++) on(`${x},${y}`); };
  const add = (s) => each(spanOf(s), (k) => { const l = cells.get(k); if (l) l.push(s); else cells.set(k, [s]); });
  items.forEach(add);
  return Object.assign((box) => { const found = new Set(); each(box, (k) => { for (const s of cells.get(k) ?? []) found.add(s); }); return found; }, { add });
}
const away = ([x, y], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(ax + dx * t - x, ay + dy * t - y); };
const holds = (ring, x, y) => { let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[i], [bx, by] = ring[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) is = !is; } return is; };
/** Whether an outline runs across itself. */
export function crosses(ring) {
  const n = ring.length, side = ([ax, ay], [bx, by], [x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  const near = gridOf(ring.map((a, i) => ({ i, a, b: ring[(i + 1) % n] })), ({ a, b }) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])], 12);
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    for (const { i: j, a: c, b: d } of near([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])])) if (j > i + 1 && (j + 1) % n !== i && side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
  }
  return false;
}
const areaOf = (r) => r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0) / 2;

/** Joins ways that carry on from each other, so a stream is one line from its source to its mouth. */
export function chained(ways) {
  const starts = new Map(), ends = new Map(), put = (m, k, w) => { const l = m.get(k); if (l) l.push(w); else m.set(k, [w]); };
  for (const w of ways) { put(starts, w.nodes[0], w); put(ends, w.nodes.at(-1), w); }
  const after = (w) => { const l = (starts.get(w.nodes.at(-1)) ?? []).filter((n) => n !== w), same = l.find((n) => n.name && n.name === w.name); return same ?? (l.length === 1 && !(l[0].name && w.name) && (ends.get(w.nodes.at(-1)) ?? []).length === 1 ? l[0] : null); };
  const used = new Set(), next = new Map(), before = new Map();
  for (const w of ways) { const n = after(w); if (n && !before.has(n)) { next.set(w, n); before.set(n, w); } }
  const out = [];
  for (const w of [...ways.filter((w) => !before.has(w)), ...ways]) {
    if (used.has(w)) continue;
    const c = { name: w.name, kind: w.kind, nodes: [w.nodes[0]], line: [w.line[0]] };
    for (let p = w; p && !used.has(p); p = next.get(p)) { used.add(p); c.name ??= p.name; c.kind = Math.max(c.kind, p.kind); c.nodes.push(...p.nodes.slice(1)); c.line.push(...p.line.slice(1)); }
    out.push(c);
  }
  return out;
}

/** Leaves out the cross sections that lie on the straight way between their neighbors. */
function thinned(l) {
  const off = [0.12, 0.12, 0.03, 0.15, 0.15, 0.25, 0.25], keep = [l[0]];
  let from = 0;
  for (let to = 2; to < l.length; to++) {
    const [a, b] = [l[from], l[to]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let fits = long < 24 && a[7] === b[7];
    for (let k = from + 1; k < to && fits; k++) { const t = (k - from) / (to - from); fits = off.every((o, j) => Math.abs(a[j] + (b[j] - a[j]) * t - l[k][j]) < o); }
    if (!fits) { keep.push(l[to - 1]); from = to - 1; }
  }
  keep.push(l.at(-1));
  return keep;
}

/**
 * Reads the beds of streams and the shores of lakes. Everything is in meters east and north of the center, and heights count from the map's zero.
 * `streams` are chains of { name, kind, nodes, line }, `lakes` are { id, name, basin, ring, inner }, `roads` are { line, half, bridge, path, wood, rail, deck }, `plates` are the outlines of bridges, and `tracked` says that a place has its tracks in rails.json. `on` answers which spots are drawn, for a place that doesn't draw its whole square.
 * `ground.ready(box)` loads the scan around a box and `ground.at(x, y)` answers its height.
 */
export async function waterOf({ streams, lakes, roads, plates = [], pipes = new Set(), tracked = false, ground, reach, on = ([x, y]) => Math.max(Math.abs(x), Math.abs(y)) < reach, say = () => {} }) {
  const out = { streams: [], lakes: [], bridges: [], fill: [] };
  const segments = roads.flatMap((r) => r.line.slice(1).map((b, i) => ({ a: r.line[i], b, r })));
  const roadsNear = gridOf(segments, ({ a, b, r }) => [Math.min(a[0], b[0]) - r.half, Math.min(a[1], b[1]) - r.half, Math.max(a[0], b[0]) + r.half, Math.max(a[1], b[1]) + r.half]);
  // The map often draws the plate of a railway bridge as an outline, and says nothing about a bridge at its tracks.
  const carried = (x, y) => plates.some((p) => holds(p, x, y) || p.some((a, i) => away([x, y], a, p[(i + 1) % p.length]) < 3));
  /** The road over a spot, if any. */
  const roadAt = (x, y, room = 0, test = () => true, walks = 0) => { const r = room + walks; for (const s of roadsNear([x - r, y - r, x + r, y + r])) if (test(s.r) && away([x, y], s.a, s.b) < s.r.half + room + (s.r.walk ? walks : 0) && !(s.r.rail && carried(x, y))) return s; return null; };

  // Lakes first, because streams end in them.
  for (const lake of lakes) {
    const ring = areaOf(lake.ring) < 0 ? [...lake.ring].reverse() : lake.ring, size = Math.abs(areaOf(ring)), box = ring.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]);
    if (size < 12 || !ring.every(on)) continue;
    await ground.ready([box[0] - 20, box[1] - 20, box[2] + 20, box[3] + 20]);
    const inside = [], pace = Math.max(1, Math.sqrt(size) / 14);
    for (let x = box[0]; x <= box[2]; x += pace) for (let y = box[1]; y <= box[3]; y += pace) if (holds(ring, x, y)) { const h = ground.at(x, y); if (h !== null) inside.push(h); }
    if (inside.length < 4) continue;
    inside.sort((a, b) => a - b);
    const level = inside[Math.floor(inside.length * 0.3)] + 0.02;
    // The ground of a small pond in a garden is no finer than the pond itself, so its shore stays where the map has it.
    const small = size < 120, shore = paced(ring, small ? 2 : size > 9000 ? 5 : 3.5, true), out1 = lefts(shore, true).map(([x, y]) => [-x, -y]);
    const toes = [], tops = [];
    shore.forEach(([x, y], i) => {
      const [nx, ny] = out1[i], at = (k) => ground.at(x + nx * k, y + ny * k) ?? level, far = small ? 1.5 : 5;
      // From the water outward, the first spot above it.
      let toe = -far;
      if (at(-far) > level + 0.3) toe = 0; else while (toe < far && at(toe) < level + 0.14) toe += 0.25;
      toes.push(clamp(toe, -far, far));
    });
    const toe = even(calm(toes, 2, true), 2, true);
    shore.forEach(([x, y], i) => {
      const [nx, ny] = out1[i], up = [];
      for (let k = 0; k <= (small ? 2.5 : 14); k += FINE) { const px = x + nx * (toe[i] + k), py = y + ny * (toe[i] + k); if (k > 0.5 && roadAt(px, py, 0.2)) break; up.push(Math.max(level, ground.at(px, py) ?? level)); }
      tops.push(up.length > 1 ? Math.max(0.5, bankOf(up)) : 0.5);
    });
    const top = even(calm(tops, 2, true), 2, true);
    const moved = (by) => shore.map(([x, y], i) => [x + out1[i][0] * by(i), y + out1[i][1] * by(i)]);
    // Around a narrow arm the shores would run into each other. There the map's own outline stays, with a narrow bank.
    const fits = !crosses(moved((i) => toe[i])), water = fits ? moved((i) => toe[i]) : shore;
    const banks = [(i) => (fits ? toe[i] : 0) + top[i], (i) => (fits ? toe[i] : 0) + Math.min(top[i], 1.2), (i) => (fits ? toe[i] : 0) + 0.4].map(moved), edge = banks.find((b) => !crosses(b)) ?? banks[2];
    out.lakes.push({ id: lake.id, name: lake.name, basin: lake.basin, size, level, high: edge.map(([x, y]) => ground.at(x, y) ?? level + 0.3), ring: water, top: edge, inner: lake.inner.map((r) => paced(r, 3.5, true)) });
  }
  const lakesNear = gridOf(out.lakes, (l) => l.top.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]), 100);
  const lakeAt = (x, y) => { for (const l of lakesNear([x, y, x, y])) if (holds(l.ring, x, y)) return l; return null; };
  say(`${out.lakes.length} ponds and lakes have a level and a shore`);

  const open = new Map();
  for (const c of streams) for (const n of c.nodes) open.set(n, (open.get(n) ?? 0) + 1);
  const runs = [];
  for (const c of streams) {
    let line = paced(c.line, STEP);
    if (line.length < 4) continue;
    for (let k = 0; k < 2; k++) line = line.map((p, i) => (i && i + 1 < line.length ? [0, 1].map((j) => (line[i - 1][j] + 2 * p[j] + line[i + 1][j]) / 4) : p));
    const box = line.reduce(([a, b, c2, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c2, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]);
    if (box[0] > reach || box[1] > reach || box[2] < -reach || box[3] < -reach || !line.some(on)) continue;
    const bed = await traced(ground, line), { cuts } = bed;
    line = bed.line;
    const n = lefts(line), wide = BANK / FINE, banks = cuts.map((h, i) => banksOf(h, (s) => roadAt(line[i][0] + n[i][0] * s, line[i][1] + n[i][1] * s, 0.3)));
    const [topL, topR] = [0, 1].map((k) => even(calm(banks.map((b) => b.tops[k]), 2), 2)), depth = calm(banks.map((b) => b.deep), 2), lows = banks.map((b) => b.low);
    // Closed where nothing is dug, inside a lake, off the map, or under a road without a bridge.
    const wet = line.map(([x, y], i) => depth[i] >= SHALLOW && on([x, y]) && !lakeAt(x, y) && !roadAt(x, y, 0.4, (r) => !r.bridge, WALK));
    for (let i = 0; i < line.length; ) {
      if (!wet[i]) { i++; continue; }
      let j = i;
      while (j + 1 < line.length && wet[j + 1]) j++;
      const from = i, to = j;
      i = j + 1;
      if (to - from < 3) continue;
      // The mouth reaches into the lake it runs to.
      const a = from > 0 && lakeAt(...line[from - 1]) ? from - 1 : from, b = to + 1 < line.length && lakeAt(...line[to + 1]) ? to + 1 : to;
      const level = falling(even(calm(lows.slice(from, to + 1), 3), 2));
      if (a < from) level.unshift(level[0]);
      if (b > to) level.push(level.at(-1));
      const seen = (k, s) => { const h = cuts[k], up = level[k - a] + [0.12, 0.16, 0.2][c.kind]; let w = 1; while (w < wide && h[wide + w * s] < up) w++; return clamp((w - 0.5) * FINE, LEAST[c.kind] / 2, 6); };
      const [wl, wr] = [1, -1].map((s) => { const all = []; for (let k = a; k <= b; k++) all.push(seen(k, s)); return even(calm(all, 3), 2); });
      const cut = [];
      for (let k = a; k <= b; k++) {
        const m = k - a, [x, y] = line[k], tl = Math.max(topL[k], wl[m] + 0.4), tr = Math.max(topR[k], wr[m] + 0.4), highOf = (s) => ground.at(x + n[k][0] * s, y + n[k][1] * s) ?? level[m] + 1;
        cut.push({ at: [x, y], n: n[k], level: level[m] + 0.05, wl: wl[m], wr: wr[m], tl, tr, hl: highOf(tl), hr: highOf(-tr) });
      }
      const ends = [[from, a < from, 0], [to, b > to, line.length - 1]].map(([k, lake, last]) => (lake ? 2 : k !== last ? 1 : pipes.has(c.nodes[last ? c.nodes.length - 1 : 0]) ? 1 : (open.get(c.nodes[last ? c.nodes.length - 1 : 0]) ?? 0) > 1 ? 2 : 0));
      runs.push({ name: c.name, kind: c.kind, cut, ends });
    }
  }
  // Water never stands higher in a stream than where another flows into it, so the smaller one is lifted to the larger at its mouth.
  const all = runs.flatMap((r) => r.cut.map((s) => ({ r, s }))), near = gridOf(all, ({ s }) => [s.at[0] - 3, s.at[1] - 3, s.at[0] + 3, s.at[1] + 3], 20);
  for (const r of runs) {
    const end = r.cut.at(-1), lake = r.ends[1] === 2 ? lakeAt(...end.at) : null;
    let level = lake?.level ?? -Infinity;
    if (!lake && r.ends[1] === 2) for (const o of near([end.at[0], end.at[1], end.at[0], end.at[1]])) if (o.r !== r && Math.hypot(o.s.at[0] - end.at[0], o.s.at[1] - end.at[1]) < 6) level = Math.max(level, o.s.level);
    for (const s of r.cut) s.level = Math.max(s.level, level);
    if (level > -Infinity) r.cut.slice(-4).forEach((s, i, l) => { s.level += (level - s.level) * ((i + 1) / l.length); });
    out.streams.push(r);
  }
  say(`${out.streams.length} open stretches of streams and ditches, ${Math.round(((all.length - runs.length) * STEP) / 1000)} km in all`);

  // Paths over a lake: a footbridge stands over the water, and anything else is a dam.
  for (const l of out.lakes) {
    const over = [], box = l.top.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]), wet = (x, y) => holds(l.top, x, y) && !l.inner.some((r) => holds(r, x, y));
    for (const { a, b, r: road } of roadsNear(box)) {
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(long / 0.5)), at = (k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      for (let k = 0; k <= n; k++) {
        if (!wet(...at(k))) continue;
        const from = k;
        while (k < n && wet(...at(k + 1))) k++;
        // A path that only grazes the bank stays on the ground beside it.
        if (((k - from) * long) / n < 2 && from > 0 && k < n) continue;
        const [p, q] = [at(from), at(k)], half = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 + (road.half * 0.6 + 0.3);
        over.push({ at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], turn: Math.atan2(b[1] - a[1], b[0] - a[0]), half: road.half, long: [half, half], path: road.path, wood: road.wood, dam: !road.bridge });
      }
    }
    // Paths around a small pond are drawn loosely, and one that touches a shore is no dam.
    const dams = over.filter((b) => b.dam && b.path), loose = l.size < 400 || dams.reduce((s, b) => s + b.long[0] * 2, 0) < 8;
    out.bridges.push(...over.filter((b) => !loose || !dams.includes(b)));
  }
  // Bridges keep the ground they carry, and the water runs on below.
  const done = new Set();
  for (const r of out.streams) r.cut.forEach((s, i) => {
    const next = r.cut[i + 1];
    if (!next) return;
    for (const { a, b, r: road } of roadsNear([Math.min(s.at[0], next.at[0]) - 1, Math.min(s.at[1], next.at[1]) - 1, Math.max(s.at[0], next.at[0]) + 1, Math.max(s.at[1], next.at[1]) + 1])) {
      // A place with its own tracks draws their bridges too.
      if (!road.bridge || (road.rail && tracked)) continue;
      const ux = next.at[0] - s.at[0], uy = next.at[1] - s.at[1], vx = b[0] - a[0], vy = b[1] - a[1], det = ux * vy - uy * vx;
      if (Math.abs(det) < 1e-6) continue;
      const t = ((a[0] - s.at[0]) * vy - (a[1] - s.at[1]) * vx) / det, u = ((a[0] - s.at[0]) * uy - (a[1] - s.at[1]) * ux) / det, key = `${road.id} ${r.name ?? ""}`;
      if (t < 0 || t >= 1 || u < -0.05 || u > 1.05 || done.has(key)) continue;
      done.add(key);
      // A landmark that draws this bridge says where its deck lies, and brings its own railings.
      if (road.deck) { out.bridges.push(underDeck(road.deck, s)); continue; }
      const l = Math.hypot(vx, vy), slant = Math.max(0.35, Math.abs(det) / (l * Math.hypot(ux, uy)));
      out.bridges.push({ at: [s.at[0] + ux * t, s.at[1] + uy * t], turn: Math.atan2(vy, vx), half: road.half + (road.walk ? WALK : 0), long: [(s.tl + 0.8) / slant, (s.tr + 0.8) / slant], path: road.path, wood: road.wood, side: vx * s.n[0] + vy * s.n[1] > 0 });
    }
  });
  return out;
}

/** The ground that a landmark's own bridge keeps over a stream: from one end of its deck to the other, but never less than the water needs. */
function underDeck({ ends: [a, b], width }, s) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), long = l / 2;
  return { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], turn: Math.atan2(dy, dx), half: width / 2, long: [Math.max(long, s.tl + 0.8), Math.max(long, s.tr + 0.8)], own: true, side: dx * s.n[0] + dy * s.n[1] > 0 };
}

/** Heights that the map's coarse ground should have next to the water. Some of its corners lie in a bed or a lake, and would pull the banks down with them. Squares that are cut finer already follow the banks, so their corners stay. Pairs of a corner's number and its height in decimeters. */
export function filled({ streams, lakes }, { half, across, fine }) {
  const cell = (2 * half) / (across - 1), up = new Map(), own = new Set();
  let square = 0;
  for (const s of fine?.squares ?? []) { square += s; for (const k of [square, square + 1, square + across, square + across + 1]) own.add(k); }
  const nodes = (ring, on) => {
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
    for (let i = Math.ceil((Math.min(...xs) + half) / cell); i <= (Math.max(...xs) + half) / cell; i++) for (let j = Math.ceil((half - Math.max(...ys)) / cell); j <= (half - Math.min(...ys)) / cell; j++) {
      const x = i * cell - half, y = half - j * cell;
      if (i < 0 || j < 0 || i >= across || j >= across || own.has(j * across + i) || !holds(ring, x, y)) continue;
      const k = j * across + i, high = on(x, y);
      if (high !== null) up.set(k, Math.max(up.get(k) ?? -Infinity, high));
    }
  };
  for (const { cut } of streams) for (let i = 0; i + 1 < cut.length; i++) {
    const [a, b] = [cut[i], cut[i + 1]], at = (s, d) => [s.at[0] + s.n[0] * d, s.at[1] + s.n[1] * d], high = (a.hl + a.hr + b.hl + b.hr) / 4;
    nodes([at(a, a.tl + 0.5), at(b, b.tl + 0.5), at(b, -b.tr - 0.5), at(a, -a.tr - 0.5)], () => high);
  }
  // An island keeps the height it has.
  for (const l of lakes) nodes(l.top, (x, y) => { if (l.inner.some((r) => holds(r, x, y))) return null; let best = Infinity, k = 0; l.top.forEach(([a, b], i) => { const d = Math.hypot(a - x, b - y); if (d < best) [best, k] = [d, i]; }); return l.high[k]; });
  return [...up].sort(([a], [b]) => a - b).map(([k, v]) => [k, Math.round(v * 10)]);
}

/** How the scan is cut into tiles, and one of them as red, green and blue, or null where there is none. */
export const SCAN = { zoom: ZOOM, size: SIZE };
export const scanTile = async (x, y) => pixelsOf(await tileFile(`${x}/${y}`));
const tileFile = (key) => getBytes(`${TILES}/${ZOOM}/${key}.webp`, { timeout: 40_000 }).catch((e) => { if (/answered 404/.test(e.message)) return null; throw e; });
const pixelsOf = (b) => b && sharp(b).removeAlpha().raw().toBuffer();

/** Reads the scan around a spot, and forgets what was read longest ago. */
export function scanOf([lat0, lon0], zero, say = () => {}) {
  const kx = METERS * Math.cos((lat0 * Math.PI) / 180), n = 2 ** ZOOM, tiles = new Map(), kept = new Map();
  const px = (x) => Math.floor(((lon0 + x / kx + 180) / 360) * n), py = (y) => Math.floor(((1 - Math.asinh(Math.tan(((lat0 + y / METERS) * Math.PI) / 180)) / Math.PI) / 2) * n);
  const read = groundOf((x, y) => tiles.get(`${x}/${y}`), ZOOM, SIZE);
  let missing = 0;
  const load = async (want) => {
    for (const k of want) if (tiles.has(k)) { const t = tiles.get(k); tiles.delete(k); tiles.set(k, t); }
    const queue = [...want].filter((k) => !tiles.has(k));
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let k; (k = queue.pop()); ) {
        const b = kept.get(k) ?? (await tileFile(k));
        if (!b) missing++;
        kept.set(k, b);
        tiles.set(k, await pixelsOf(b));
      }
    }));
    for (const k of tiles.keys()) if (tiles.size > Math.max(200, want.size)) { if (!want.has(k)) tiles.delete(k); } else break;
  };
  const ready = async ([a, b, c, d]) => { const want = new Set(); for (let x = px(a); x <= px(c); x++) for (let y = py(d); y <= py(b); y++) want.add(`${x}/${y}`); await load(want); };
  return {
    ready,
    async along(line, room) { const want = new Set(); line.forEach(([x, y]) => { for (const dx of [-room, room]) for (const dy of [-room, room]) want.add(`${px(x + dx)}/${py(y + dy)}`); }); await load(want); },
    at: (x, y) => { const h = read(lat0 + y / METERS, lon0 + x / kx); return h === null ? null : h - zero; },
    done: () => missing && say(`${missing} squares of the scan are missing`),
  };
}

/** The color of a lake from above, from the middle of its photo, or null where there is none. */
export async function colorOf(folder, { ring, size }) {
  const level = size > 2500 ? 1 : 0, { size: px, across } = SHARP_LEVELS[level], box = ring.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]);
  const found = [], tiles = new Map(), pace = Math.max(px, Math.sqrt(size) / 30), room = Math.min(3, Math.sqrt(size) / 8);
  const at = async (x, y) => {
    const a = Math.floor(x / px), b = Math.floor(-y / px), tx = Math.floor(a / SHARP_TILE), tz = Math.floor(b / SHARP_TILE), k = `${tx},${tz}`, own = (n) => ((n % across) + across) % across;
    if (!tiles.has(k)) {
      const f = join(folder, `${level}_${Math.floor(tx / across)}_${Math.floor(tz / across)}.bin`), raw = existsSync(f) ? readFileSync(f) : null, blob = raw && unpackTiles(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))[own(tz) * across + own(tx)];
      tiles.set(k, blob?.size ? await sharp(Buffer.from(await blob.arrayBuffer())).ensureAlpha().raw().toBuffer() : null);
    }
    const t = tiles.get(k), i = ((b - tz * SHARP_TILE) * SHARP_TILE + a - tx * SHARP_TILE) * 4;
    return t && t[i + 3] > 250 ? [t[i], t[i + 1], t[i + 2]] : null;
  };
  for (let x = box[0]; x <= box[2]; x += pace) for (let y = box[1]; y <= box[3]; y += pace) {
    if (!holds(ring, x, y) || ring.some((p, i) => away([x, y], p, ring[(i + 1) % ring.length]) < room)) continue;
    const c = await at(x, y);
    if (c) found.push(c);
  }
  return found.length < 12 ? null : [0, 1, 2].map((k) => middle(found.map((c) => c[k])));
}

/** Writes each list of numbers as the change from the row before it, which keeps the file small. */
export const steps = (rows, units) => { const before = units.map(() => 0); return rows.flatMap((r) => r.map((v, k) => { const d = Math.round(v * units[k]), s = d - before[k]; before[k] = d; return s; })); };

/** What `npm run water` writes. Meters become decimeters, and heights centimeters above the map's zero. */
export function packed(water, hills) {
  const dm = 10, cm = 100, back = [];
  const fill = filled(water, hills);
  let last = 0;
  for (const [k, v] of fill) { back.push(k - last, v); last = k; }
  return {
    across: hills.across, fill: back,
    streams: water.streams.map(({ name, kind, cut, ends }) => ({ ...(name && { name }), kind, ends, cuts: steps(thinned(cut.map((s) => [...s.at, s.level, s.wl, s.wr, s.tl, s.tr])), UNITS) })),
    lakes: water.lakes.map((l) => ({ id: l.id, ...(l.name && { name: l.name }), ...(l.basin && { basin: true }), level: Math.round(l.level * cm), ...(l.color && { color: l.color }), shore: steps(l.ring.map((p, i) => [...p, l.top[i][0] - p[0], l.top[i][1] - p[1]]), [dm, dm, dm, dm]), ...(l.inner.length && { islands: l.inner.map((r) => steps(r, [dm, dm])) }) })),
    bridges: water.bridges.map((b) => [Math.round(b.at[0] * dm), Math.round(b.at[1] * dm), Math.round((b.turn * 180) / Math.PI), Math.round(b.half * dm), Math.round((b.side ? b.long[1] : b.long[0]) * dm), Math.round((b.side ? b.long[0] : b.long[1]) * dm), b.own ? 4 : b.dam ? 3 : b.path ? (b.wood ? 2 : 1) : 0]),
  };
}

const LINES = ['way["waterway"~"^(river|stream|canal|ditch|drain)$"]'];
const AREAS = ['way["natural"="water"]', 'relation["natural"="water"]', 'way["landuse"~"^(basin|reservoir)$"]'];
const ROADS = ['way["highway"]', 'way["railway"~"^(rail|light_rail|tram|narrow_gauge)$"]'];
const PLATES = ['way["man_made"="bridge"]'];

/** Pipes, and streams with a cover. */
const under = (t) => (t.tunnel && t.tunnel !== "no") || t.covered === "yes";
/** Lines whose spots the map gives in full. */
const whole = (ways) => ways.filter((w) => w.geometry.length > 1 && w.geometry.every(Boolean));
/** From the map's latitude and longitude to meters east and north of the center. */
const flatter = (center) => { const to = metersFrom(center); return (g) => g.filter(Boolean).map(({ lat, lon }) => to([lat, lon])); };

/** How high the open bed lies along each of the map's streams, for `turnDownhill`: by the way's id, spots as [how far along from 0 to 1, height]. Where nothing is dug the scan only shows a field or a road, so such spots are left out. */
export async function bedsOf(ways, center, ground) {
  const beds = new Map(), flat = flatter(center);
  for (const w of ways) {
    const line = under(w.tags) ? [] : paced(flat(w.geometry), STEP);
    if (line.length < 4) continue;
    const dug = (await traced(ground, line)).cuts.flatMap((h, i) => {
      if (h.includes(null)) return [];
      const { low, deep } = banksOf(h);
      return deep >= SHALLOW ? [[i / (line.length - 1), low]] : [];
    });
    // Fewer are never drawn, and a single wrong one would count too much.
    if (dug.length > 3) { const high = calm(dug.map(([, h]) => h)); beds.set(w.id, dug.map(([at], i) => [at, high[i]])); }
  }
  return beds;
}

/** What the map says about the water of a place, ready for `waterOf`. Its lines have to run downhill already. */
export function sortOut([lines, areas, roads, plates = []], center) {
  const flat = flatter(center);
  const ways = whole(lines), closed = ways.filter((w) => under(w.tags));
  const streams = chained(ways.filter((w) => !under(w.tags)).map((w) => ({ name: w.tags.name, kind: KIND[w.tags.waterway], nodes: w.nodes, line: flat(w.geometry) })));
  const lakes = [], seen = new Set();
  const isWater = (t) => t.water !== "wastewater" && t.intermittent !== "yes" && t.basin !== "infiltration" && !/^(river|stream|canal|ditch)$/.test(t.water ?? "") && !under(t);
  const add = (id, t, rings, inner = []) => { for (const r of rings) if (r.length > 3 && !seen.has(id)) { const ring = r.slice(0, -1); lakes.push({ id, name: t.name, basin: t.landuse === "basin" || /^(basin|reservoir)$/.test(t.water ?? ""), ring, inner: inner.map((r) => r.slice(0, -1)).filter((q) => q.length > 2 && holds(ring, ...q[0])) }); seen.add(id); } };
  for (const e of areas) if (e.type === "relation" && isWater(e.tags)) add(`r${e.id}`, e.tags, joined(e.members.filter((m) => m.role !== "inner").map((m) => flat(m.geometry ?? []))), joined(e.members.filter((m) => m.role === "inner").map((m) => flat(m.geometry ?? []))));
  // A basin that only fills after heavy rain says so on the map, and stays dry here. One without its own water is a hollow too.
  for (const e of areas) if (e.type === "way" && isWater(e.tags) && e.tags.natural === "water") add(`w${e.id}`, e.tags, [flat(e.geometry)]);
  const number = (v) => { const n = Number.parseFloat(String(v ?? "").replace(",", ".")); return n > 0.4 && n < 40 ? n : null; };
  const kept = roads.filter((w) => w.geometry.length > 1 && w.tags.area !== "yes" && !under(w.tags) && !/^(proposed|construction|razed|platform)$/.test(w.tags.highway ?? "")).map(({ id, tags: t, geometry }) => {
    const kind = (t.highway ?? "").replace(/_link$/, "");
    return { id, line: flat(geometry), half: t.railway ? 2.4 : number(t.width) ? number(t.width) / 2 : (HALF[kind] ?? 1.5), bridge: Boolean(t.bridge && t.bridge !== "no"), path: PATHS.test(kind), walk: WALKS.test(kind), wood: t.surface === "wood" || t["bridge:material"] === "wood", rail: Boolean(t.railway) };
  });
  return { streams, lakes, roads: kept, plates: plates.filter((w) => w.geometry.length > 3 && w.geometry.every(Boolean)).map((w) => flat(w.geometry).slice(0, -1)), pipes: new Set(closed.flatMap((w) => [w.nodes[0], w.nodes.at(-1)])) };
}

/** Joins the pieces of outlines into rings. */
function joined(pieces) {
  const left = pieces.filter((p) => p.length > 1), rings = [], same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05;
  while (left.length) {
    let r = left.shift();
    for (let more = true; more && !same(r[0], r.at(-1)); ) {
      more = false;
      for (let i = 0; i < left.length; i++) { const p = left[i], q = same(p[0], r.at(-1)) ? p : same(p.at(-1), r.at(-1)) ? [...p].reverse() : null; if (q) { r = [...r, ...q.slice(1)]; left.splice(i, 1); more = true; break; } }
    }
    if (same(r[0], r.at(-1))) rings.push(r);
  }
  return rings;
}

/** The decks of small bridges that landmarks draw over streams, in meters from the map's center. */
function decksIn(folder, [lat0, lon0]) {
  const models = join(folder, "models"), kx = METERS * Math.cos((lat0 * Math.PI) / 180);
  return !existsSync(models) ? [] : readdirSync(models).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(models, f), "utf8"))).filter((m) => m.deck).map(({ building, deck }) => ({ building, deck: { width: deck.width, ends: deck.ends.map(([lat, lon]) => [(lon - lon0) * kx, (lat - lat0) * METERS]) } }));
}

/** Reads the streams and lakes of a place and writes `water.json`. A lake gets its own color where `npm run ground` has made sharp photos. */
export async function addWater(folder, say, { extract } = {}) {
  if (!extract) throw new Error("Add --extract with a downloaded map file (.osm.pbf), for example from https://download.openstreetmap.fr/extracts/");
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), { hills } = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
  if (!hills) throw new Error("This place has no ground heights yet, and water needs them.");
  const drawn = drawnIn(folder, place);
  const { center, reach } = place, room = (reach + 400) / METERS, wide = room / Math.cos((center[0] * Math.PI) / 180);
  say("Reading the map...");
  const ground = scanOf(center, hills.low ?? 0, say), [lines, ...rest] = readExtract(extract, [LINES, AREAS, ROADS, PLATES], [center[0] - room, center[1] - wide, center[0] + room, center[1] + wide]);
  const streams = whole(lines), { ways, turned, parted, stuck } = turnDownhill(streams, await bedsOf(streams, center, ground), place.currents);
  say(`${turned} of the map's ${streams.length} lines run against the water and were turned around, and ${parted} were cut where it runs apart or together`);
  const lost = (place.currents ?? []).filter(({ id }) => !streams.some((w) => `w${w.id}` === id));
  if (lost.length) say(`"currents" in place.json names ${lost.map(({ id }) => id).join(", ")}, which isn't a stream on this map. Look up its new id`);
  if (stuck.length) say(`At ${stuck.length} spots the water runs in from all sides, or away to all. That is right in a dip, or where the map lacks a pipe. Where it isn't, say with "currents" in place.json which way it runs:\n${stuck.map((s) => `  ${s.at.map((v) => v.toFixed(5)).join(", ")}: ${s.ways.join(", ")}`).join("\n")}`);
  const found = sortOut([ways, ...rest], center);
  for (const { building, deck } of decksIn(folder, center)) for (const r of found.roads) if (`w${r.id}` === building) r.deck = deck;
  const water = await waterOf({ ...found, tracked: existsSync(join(folder, "rails.json")), ground, reach: Math.min(reach + 200, hills.half - 20), ...(drawn && { on: drawn.on }), say });
  ground.done();
  const sharpest = join(cacheDir, "ground", ...place.id.split("/")), made = existsSync(sharpest) ? readdirSync(sharpest).find((n) => existsSync(join(sharpest, n, "index.json"))) : undefined;
  if (made) for (const l of water.lakes) l.color = await colorOf(join(sharpest, made), l);
  else say("There are no sharp photos in .cache/ground, so every lake gets the same color.");
  const text = JSON.stringify(packed(water, hills));
  writeFileSync(join(folder, "water.json"), `${text}\n`);
  say(`Wrote ${join(folder, "water.json")}: ${water.streams.length} stretches, ${water.lakes.length} lakes and ponds, ${water.bridges.length} bridges, ${(text.length / 1024).toFixed(0)} KB`);
}
