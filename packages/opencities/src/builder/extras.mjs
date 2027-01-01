// Small things that someone adds to a spot by hand, in extras/<name>.json: signs, benches, fences, trees, a mound of earth.
// Each file holds everything about one spot, in latitude and longitude, and no command writes over it. `apart.mjs` puts them on the map
// when the site is built, so nothing that a command made has to be changed for them. See "Add a sign, a bench or a fence" in AGENTS.md.
import { groundOf } from "../engine/hills.ts";
import { handmade, PARTS } from "../engine/relief.ts";
import { FENCES } from "../engine/fences.ts";
import { HEDGES } from "../engine/hedge-kinds.ts";
import { lampBy, LAMPS } from "../engine/lamp-kinds.ts";
import { undo, UNITS } from "../engine/water-shapes.ts";
import { LOOKS, SHAPES, shapeIn, tallOf, withShape } from "../engine/tree-shapes.mjs";
import { away, boxOf, inside, metersFrom } from "./geo.mjs";
import { steps } from "./water.mjs";

const numberOf = (kinds, kind) => Object.keys(kinds).indexOf(kind), modulo = (n, by) => ((n % by) + by) % by, tenths = (p) => p.map((v) => Math.round(v * 10)), turned = (facing = 0) => modulo(Math.round(facing), 360);

/** How each kind of thing is written in `street-things.json`, from its spot in tenths of a meter and its entry. */
const ROWS = {
  lamps: (at, { facing, tall = 4, kind, drawn }) => [...at, turned(facing), tall, ...(kind || drawn ? [kind ? numberOf(LAMPS, kind) : lampBy(tall)] : []), ...(drawn ? [1] : [])],
  bushes: (at, { kind = "box", tall = 1, wide = 1, foot = 0 }) => [...at, numberOf(HEDGES, kind), ...tenths([tall, wide, foot])],
  benches: (at, { facing, back = true }) => [...at, turned(facing), back ? 1 : 0],
  tables: (at, { facing }) => [...at, turned(facing)],
  bins: (at) => at,
  letters: (at, { facing }) => [...at, turned(facing)],
  bollards: (at, { striped }) => [...at, striped ? 1 : 0],
  boards: (at, { facing, name = "" }) => [...at, turned(facing), name],
  signs: (at, { facing, plates }) => [...at, turned(facing), ...plates],
};
export const THINGS = Object.keys(ROWS);
/** The same for what stands along a line, without the line. */
const LONG = {
  fences: ({ kind = "wires", tall = 1.2 }) => [numberOf(FENCES, kind), Math.round(tall * 10)],
  hedges: ({ kind = "beech", tall = 1.5, wide = 0.8 }) => [numberOf(HEDGES, kind), ...tenths([tall, wide])],
  // A list of their own for what nobody clips, so that a page that is still open from before finds its hedges where they were.
  shrubs: ({ kind = "cotoneaster", tall = 0.8, wide = 1.5 }) => [numberOf(HEDGES, kind), ...tenths([tall, wide])],
  barriers: ({ tall = 1 }) => tenths([tall]),
  steps: ({ wide = 2 }) => tenths([wide]),
};
/** How many numbers each of them has before its line. */
export const HEADS = Object.fromEntries(Object.entries(LONG).map(([k, row]) => [k, row({}).length]));
export const LINES = Object.keys(LONG);
/** The ones that stop people and animals. */
export const WALLS = LINES.filter((k) => k !== "steps");
/** The lists that `street-things.json` has besides, and an empty file for a place without one. */
const OTHERS = ["usual", "guides", "signals"];
export const NOTHING = Object.fromEntries([...THINGS, ...OTHERS].map((k) => [k, []]));
/** The file `street-things.json` with the things of all extras. Its own things stay, except inside the outlines of `clear.things`. */
export function thingsWith(file, extras, center) {
  const to = metersFrom(center), tenthsOf = (ring) => ring.map((p) => to(p).map((v) => v * 10)), out = { ...file }, holes = extras.flatMap((x) => x.clear?.things ?? []).map(tenthsOf);
  if (holes.length) for (const k of [...THINGS, "usual", "guides"]) out[k] = file[k]?.filter((t) => !holes.some((r) => inside(t, r)));
  // An entry with an outline says how the lamps look that the map has inside it. Any other one is a lamp, and takes the place of one that the map has there.
  const said = extras.flatMap((x) => x.lamps ?? []).filter((l) => l.in);
  for (const { in: ring, kind, tall } of said) { const r = tenthsOf(ring); for (const k of ["lamps", "usual"]) out[k] = out[k].map((t) => (inside(t, r) ? [...t.slice(0, 3), tall ?? t[3], numberOf(LAMPS, kind)] : t)); }
  const lamps = extras.flatMap((x) => x.lamps ?? []).filter((l) => l.at).map(({ at, near = 2 }) => [...to(at).map((v) => v * 10), near * 10]);
  if (lamps.length) for (const k of ["lamps", "usual"]) out[k] = out[k].filter(([e, n]) => !lamps.some(([x, y, near]) => Math.hypot(e - x, n - y) <= near));
  for (const k of THINGS) { const mine = extras.flatMap((x) => x[k] ?? []).filter((t) => t.at); if (mine.length) out[k] = [...(out[k] ?? []), ...mine.map((t) => ROWS[k](tenths(to(t.at)), t))]; }
  for (const k of LINES) { const mine = extras.flatMap((x) => x[k] ?? []); if (mine.length) out[k] = mine.map((t) => [...LONG[k](t), ...t.line.flatMap((p) => tenths(to(p)))]); }
  return out;
}

/**
 * The trees of `trees.bin` without those inside `clear.trees`, and with those of `trees`. One that stands there already, within `near` meters, only gets the shape.
 * A tree looks the way it does because of its number in the list. So one that goes leaves a gap, and a new one takes the next free number that has the
 * look of its spot. This way no tree anywhere in the city changes because of another one.
 */
export function treesWith(trees, extras, center) {
  const to = metersFrom(center), holes = extras.flatMap((x) => x.clear?.trees ?? []).map((r) => r.map((p) => to(p))), out = [...trees], first = trees.length / 3;
  for (let i = 0; i < out.length; i += 3) if (holes.some((r) => inside([out[i] / 2, out[i + 1] / 2], r))) out.fill(0, i, i + 3);
  for (const { at, tall, shape = "usual", near = 1 } of extras.flatMap((x) => x.trees ?? [])) {
    const [e, n] = to(at).map((v) => Math.round(v * 2)), kind = SHAPES.indexOf(shape);
    let i = 0;
    while (i < out.length && (!out[i + 2] || Math.hypot(out[i] - e, out[i + 1] - n) > near * 2)) i += 3;
    if (i < out.length) { if (shapeIn(out[i + 2]) !== kind) out[i + 2] = withShape(tallOf(out[i + 2]), kind); continue; }
    let k = first + modulo(modulo(e * 31 + n, LOOKS) - first, LOOKS);
    while (out[k * 3 + 2]) k += LOOKS;
    while (out.length < k * 3) out.push(0);
    out.splice(k * 3, 3, e, n, withShape(Math.round(tall * 10), kind));
  }
  return Int16Array.from(out);
}

/** Where the sides of a ring and of an outline cross, in order along the ring: how far along the ring, how far along the outline, both in sides, and the spot. */
const crossings = (ring, hole) => ring.flatMap((a, i) => hole.flatMap((p, j) => {
  const b = ring[(i + 1) % ring.length], q = hole[(j + 1) % hole.length], [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], q[0] - p[0], q[1] - p[1]], flat = ux * vy - uy * vx;
  const t = ((p[0] - a[0]) * vy - (p[1] - a[1]) * vx) / flat, k = ((p[0] - a[0]) * uy - (p[1] - a[1]) * ux) / flat;
  return t >= 0 && t < 1 && k >= 0 && k < 1 ? [{ along: i + t, on: j + k, at: [a[0] + t * ux, a[1] + t * uy] }] : [];
})).sort((a, b) => a.along - b.along);
/** The corners of a ring after one spot and before another one, both given as how far along the ring they are, in sides. */
const between = (ring, from, to) => Array.from({ length: Math.floor(to < from ? to + ring.length : to) - Math.floor(from) }, (_, i) => ring[(Math.floor(from) + 1 + i) % ring.length]);
/** The file `fields.json` whose crops leave the outlines of `clear.crops` free. An outline may lie in a field or cut a notch into its edge. No field may fall into two parts. */
export function fieldsWith(file, extras, center) {
  const to = metersFrom(center), steps = (p) => to(p).map((v) => v / file.step), fields = [...file.fields];
  for (const { id, clear } of extras) for (const hole of (clear?.crops ?? []).map((r) => r.map(steps))) fields.forEach(([crop, much, [outer, ...rest], ...way], n) => {
    let at = [0, 0];
    const ring = Array.from({ length: outer.length / 2 }, (_, i) => (at = [at[0] + outer[i * 2], at[1] + outer[i * 2 + 1]])), met = crossings(ring, hole);
    if (!met.length && !inside(hole[0], ring)) return;
    if (met.length !== 0 && met.length !== 2) throw new Error(`An outline in clear.crops of extras/${id}.json crosses the edge of a field ${met.length} times. It can only cross it twice.`);
    // Written as steps from one corner to the next, like all rings of the file.
    const write = (r) => { const round = r.map((p) => p.map(Math.round)).filter(([x, y], i, all) => x !== all.at(i - 1)[0] || y !== all.at(i - 1)[1]); return round.flatMap(([x, y], i) => [x - (round[i - 1]?.[0] ?? 0), y - (round[i - 1]?.[1] ?? 0)]); };
    if (!met.length) { fields[n] = [crop, much, [outer, ...rest, write(hole)], ...way]; return; }
    // From where the edge of the field leaves the outline to where it comes back, and then along the outline through the field.
    const [out, back] = inside(between(ring, met[0].along, met[1].along)[0] ?? met[0].at.map((v, i) => (v + met[1].at[i]) / 2), hole) ? [met[1], met[0]] : met;
    const ways = [between(hole, back.on, out.on), between(hole, out.on, back.on).reverse()], mine = ways.find((w) => w.length && w.every((p) => inside(p, ring))) ?? [];
    fields[n] = [crop, much, [write([out.at, ...between(ring, out.along, back.along), back.at, ...mine]), ...rest], ...way];
  });
  return { ...file, fields };
}

/** The kind of a bridge in `water.json` that a 3D model draws. */
const OWN = 4;
/** How far the end of a stream may be from the `mouth` that takes its place, in meters. */
const CLOSE = 15;
/**
 * The file `water.json` with the streams that run into a pipe between walls which a 3D model draws. Each of `mouths` holds the last cuts of one, from the
 * open bed to the pipe. They take the place of what the map has there, and the viewer draws nothing of its own at the end, neither a plain wall around the pipe nor a slope of earth.
 * `drawn` are the models with a `deck`, which draw a small bridge themselves. It loses its own rails and posts, and the ground on it stays, so people can walk there.
 */
export function waterWith(file, extras, center, drawn = []) {
  const to = metersFrom(center), streams = [...file.streams], lines = streams.map((s) => undo(s.cuts, UNITS));
  for (const { id, mouths = [] } of extras) for (const { cuts } of mouths) {
    const rows = cuts.map(({ at, level, water, banks }) => [...to(at), level, ...water, ...banks]), [first, last] = [rows[0], rows.at(-1)];
    const off = lines.map((l) => Math.min(...l.slice(-2).map(([x, y]) => Math.hypot(x - first[0], y - first[1])))), k = off.indexOf(Math.min(...off));
    if (!(off[k] < CLOSE)) throw new Error(`No stream of water.json ends at the mouth in extras/${id}.json.`);
    // The other way around, or with one spot twice, the whole stream above would count as what the mouth replaces.
    const [[x0, y0], [x1, y1]] = lines[k].slice(-2);
    if (!((last[0] - first[0]) * (x1 - x0) + (last[1] - first[1]) * (y1 - y0) > 0)) throw new Error(`The cuts of the mouth in extras/${id}.json must go down the stream, with the one at the pipe last.`);
    const kept = lines[k].slice(0, lines[k].findLastIndex(([x, y]) => (x - first[0]) * (last[0] - first[0]) + (y - first[1]) * (last[1] - first[1]) < 0) + 1);
    // Water never flows uphill, and `npm run check` wants the file to say so.
    rows.forEach((r, i) => { r[2] = Math.min(r[2], (rows[i - 1] ?? kept.at(-1) ?? r)[2]); });
    streams[k] = { ...streams[k], ends: [streams[k].ends[0], 2], cuts: steps([...kept, ...rows], UNITS), feet: cuts.map(({ feet }) => feet.map((h) => Math.round(h * 100))) };
  }
  let { bridges } = file;
  for (const { id, deck: { width, ends } } of drawn) {
    const [a, b] = ends.map((p) => to(p)), long = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / long, uy = (b[1] - a[1]) / long;
    const on = ([x, y]) => { const e = x / 10 - a[0], n = y / 10 - a[1], t = e * ux + n * uy; return t > 0 && t < long && Math.abs(e * uy - n * ux) < width / 2; };
    if (!bridges.some(on)) throw new Error(`No small bridge of water.json lies under the deck in models/${id}.json.`);
    bridges = bridges.map((q) => (on(q) ? [...q.slice(0, 6), OWN] : q));
  }
  return { ...file, streams, bridges };
}

/**
 * The ground of `scene.json` with what the extras raise, lower or level. `drawn` is the same ground with its finer heights, from `hillsIn`.
 * Only the squares that change get heights of their own, one every 2 meters, which the viewer already knows from embankments.
 */
export function groundWith(hills, extras, center, drawn = hills) {
  const patches = extras.flatMap((x) => x.ground ?? []);
  if (!patches.length) return hills;
  const { half, across, fine } = hills, step = (2 * half) / (across - 1) / PARTS, to = metersFrom(center), own = handmade(hills), touched = new Set();
  if (fine && fine.across !== PARTS) throw new Error(`Extras can't change the ground here, because its fine squares have ${fine.across} heights along a side and not ${PARTS}.`);
  let up = groundOf(drawn);
  for (const { outline, by = 0, level, over = 2 } of patches) {
    const ring = outline.map(to), was = up, flat = level === true ? ring.reduce((s, [x, y]) => s + was(x, -y), 0) / ring.length : level, [x0, y0, x1, y1] = boxOf(ring);
    up = (x, z) => { const h = was(x, z), off = Math.min(1, away([x, -z], ring) / over), much = 1 - off * off * (3 - 2 * off); return off < 1 ? h + ((Number.isFinite(flat) ? flat - h : 0) + by) * much : h; };
    // A square takes its east and south side from its neighbors, so the ones to the west and north of a change get their own heights too.
    const [p0, p1] = [x0 - over, x1 + over].map((x) => (x + half) / step), [q0, q1] = [-y1 - over, -y0 + over].map((z) => (z + half) / step);
    for (let j = Math.floor(q0 / PARTS) - 1; j <= Math.floor(q1 / PARTS); j++) for (let i = Math.floor(p0 / PARTS) - 1; i <= Math.floor(p1 / PARTS); i++) if (i >= 0 && j >= 0 && i < across - 1 && j < across - 1) touched.add(j * across + i);
  }
  // The corners of the large squares stay in the list for the whole map. They only move by as much as the extras say, because relief.json counts from them.
  const seen = groundOf(drawn), corners = [];
  hills.steps.reduce((sum, v, k) => (corners[k] = sum + v), 0);
  for (const k of touched) {
    const [x, z] = [k % across, Math.floor(k / across)].map((v) => v * PARTS * step - half);
    corners[k] += Math.round((up(x, z) - seen(x, z)) * 10);
    own.set(k, Float32Array.from({ length: PARTS * PARTS }, (_, n) => (n ? up(x + (n % PARTS) * step, z + Math.floor(n / PARTS) * step) : corners[k] / 10)));
  }
  const squares = [], heights = [], changes = (list) => list.map((v, i) => v - (list[i - 1] ?? 0));
  for (const [k, list] of [...own].sort((a, b) => a[0] - b[0])) { squares.push(k); heights.push(...Array.from(list, (h) => Math.round(h * 10))); }
  return { ...hills, steps: changes(corners), fine: { across: PARTS, squares: changes(squares), steps: changes(heights) } };
}
