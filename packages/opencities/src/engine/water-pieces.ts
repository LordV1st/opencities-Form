import * as THREE from "three";
import type { Deck, Ground } from "./hills.ts";
import { tallOf } from "./tree-shapes.mjs";
import { beside, type Bridge, type Cut, DEEP, holds, ISLE, type Lake, LAKE, profile, squared, type Spot, type Stream, type Water } from "./water-shapes.ts";

/** Meters along the squares it is drawn in: the water itself, and the banks, ditches and plants, which are small and only drawn close by. */
export const WIDE = 2000;
const CLOSE = 600;
/** How far away the banks, the ditches and the plants are still drawn, in meters: on a computer and on a phone. */
export const FAR = { bank: [1900, 1100], ditch: [1400, 800], plants: [420, 240] };
const TINT = [74, 87, 74], BROOK = [58, 63, 45], CONCRETE = [0.60, 0.58, 0.54], WOOD = [0.52, 0.40, 0.28], STEEL = [0.36, 0.39, 0.41], DARK = [0.05, 0.05, 0.055];

/** What a shape is painted with. See `materials` in water.ts. */
export type Coat = "mark" | "keep" | "far" | "solid" | "rail" | "surface" | "bank";
/** A shape, and each time it is drawn: with what, and when, counted from the ground. */
export type Sheet = { shape: THREE.BufferGeometry; coats: [coat: Coat, order: number][] };
/** Plants and stones of one kind: where each stands and how large it is, what it is like, and its color. */
export type Growth = "reed" | "tuft" | "pad" | "flower" | "stone";
export type Sown = { what: Growth; spots: Float32Array; kinds: Float32Array; colors: Float32Array };

/** A list of corners and triangles that grows. */
export function shape(names: Record<string, number>) {
  const lists: Record<string, number[]> = Object.fromEntries(Object.keys(names).map((n) => [n, []])), index: number[] = [];
  return {
    lists, index,
    get count() { return lists.position.length / 3; },
    add(values: Record<string, readonly number[]>) { const at = lists.position.length / 3; for (const n of Object.keys(names)) for (let k = 0; k < names[n]; k++) lists[n].push(values[n][k]); return at; },
    done(smooth = false) {
      if (!index.length) return null;
      const g = new THREE.BufferGeometry();
      for (const n of Object.keys(names)) g.setAttribute(n, n === "aTint" ? new THREE.BufferAttribute(new Uint8Array(lists[n]), names[n], true) : new THREE.BufferAttribute(new Float32Array(lists[n]), names[n]));
      g.setIndex(lists.position.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(index), 1) : new THREE.BufferAttribute(new Uint16Array(index), 1));
      if (smooth) {
        g.computeVertexNormals();
        // Light comes from above, whichever way around a piece was drawn. Where the bank meets the field it is lit like the field, so no line shows between them.
        const n = g.attributes.normal, wet = lists.aWet;
        for (let i = 0; i < n.count; i++) { if (wet && wet[i * names.aWet] === 0) n.setXYZ(i, 0, 1, 0); else if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
      }
      g.computeBoundingSphere();
      return g;
    },
  };
}
export type Shape = ReturnType<typeof shape>;

/** A number between 0 and 1 that is always the same for a spot. */
export const luck = (x: number, z: number, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const inward = (ring: Spot[], i: number): Spot => { const [a, b] = ring[(i || ring.length) - 1], [c, d] = ring[(i + 1) % ring.length], l = Math.hypot(c - a, d - b) || 1; return [-(d - b) / l, (c - a) / l]; };
const turning = (ring: Spot[]) => Math.sign(ring.reduce((s, [x, z], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * z; }, 0)) || 1;
const fan = (ring: Spot[]) => (ring.length === 4 ? [[0, 1, 2], [0, 2, 3]] : THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []));

/**
 * The opening in the ground over some pieces of a stream, from bank to bank. Before a wall the ground also rises between the banks, so there it has points on the way across. A flat one would leave the
 * ground's tips standing. Along the stream it stays as straight as the banks, or a gap would show beside them.
 */
function openStream(out: Shape, land: Ground, cuts: Cut[], from: number, to: number) {
  const n = cuts.at(-1)!.hl === undefined ? 1 : 12;
  for (let i = from; i <= to; i++) {
    const c = cuts[i], k = out.count;
    for (let s = 0; s <= n; s++) { const d = c.tl - ((c.tl + c.tr) * s) / n, x = c.x + c.nx * d, z = c.z + c.nz * d; out.add({ position: [x, land(x, z), z] }); }
    if (i > from) for (let s = 0; s < n; s++) out.index.push(k - n - 1 + s, k + s, k - n + s, k - n + s, k + s, k + s + 1);
  }
}

/** The bed and both banks. */
function digStream(out: Shape, land: Ground, ground: Ground, { kind, cuts, ends }: Stream, from: number, to: number) {
  const plain = kind === 0, across: ((c: Cut) => [number, number])[] = [(c) => [c.tl, 0], ...(plain ? [] : [(c: Cut): [number, number] => [c.wl + (c.tl - c.wl) * 0.5, 0.3]]), (c) => [c.wl, 0.9], ...(plain ? [] : [(c: Cut): [number, number] => [c.wl * 0.5, 1]]), () => [0, 1], ...(plain ? [] : [(c: Cut): [number, number] => [-c.wr * 0.5, 1]]), (c) => [-c.wr, 0.9], ...(plain ? [] : [(c: Cut): [number, number] => [-c.wr - (c.tr - c.wr) * 0.5, 0.3]]), (c) => [-c.tr, 0]];
  const n = across.length, spot = (c: Cut, d: number, wet: number) => {
    const x = c.x + c.nx * d, z = c.z + c.nz * d, left = d >= 0, high = (left ? c.hl : c.hr) ?? land(x, z), own = wet === 0 ? high : profile(kind, c.level, left ? c.wl : c.wr, left ? c.tl : c.tr, high, Math.abs(d));
    // Where two streams meet, the lower bed counts.
    const y = Math.min(own, ground(x, z)) - (wet === 0.9 ? 0.02 : 0);
    return { position: [x, y, z], aWet: [wet, y - c.level] };
  };
  for (let i = from; i <= to; i++) {
    const c = cuts[i], row = across.map((at) => at(c)), k = out.count;
    for (const [d, wet] of row) out.add(spot(c, d, wet));
    if (i > from) for (let s = 0; s + 1 < n; s++) out.index.push(k - n + s, k + s, k - n + s + 1, k - n + s + 1, k + s, k + s + 1);
    // Where a stream comes out of a pipe or runs out, its bed ends at a slope of earth.
    for (const end of [0, 1]) if (i === (end ? cuts.length - 1 : 0) && ends[end] !== 2) {
      const side = end ? 1 : -1, back = out.count, tx = c.nz * -side, tz = c.nx * side;
      for (const [d, wet] of row) { const p = spot(c, d, wet).position, x = p[0] + tx * 0.05, z = p[2] + tz * 0.05, y = land(x, z); out.add({ position: [x, y, z], aWet: [0.1, y - c.level] }); }
      for (let s = 0; s + 1 < n; s++) out.index.push(...(end ? [k + s, back + s, k + s + 1, k + s + 1, back + s, back + s + 1] : [back + s, k + s, back + s + 1, back + s + 1, k + s, k + s + 1]));
    }
  }
}

const SURFACE = { position: 3, aFlow: 4, aWay: 4, aTint: 4 };
/** How the water runs along a stream: how fast at each cut, how far along the waves each lies, and the one `pace` at which all of them pass. */
export type Current = { speed: number[]; waves: number[]; pace: number };
/**
 * Where water is faster its waves are longer, so along the whole stream they can pass at one pace. If the shader moved them by each spot's own speed,
 * they would be pushed together more and more where a stream gets faster, and after a minute they would run uphill there.
 */
export function currentOf({ kind, cuts }: Pick<Stream, "kind" | "cuts">): Current {
  // Steeper streams run faster. These speeds are typical, nobody measured them.
  const speed = cuts.map((_, i) => { const a = cuts[Math.max(0, i - 3)], b = cuts[Math.min(cuts.length - 1, i + 3)], drop = Math.max(0, (a.level - b.level) / Math.max(4, b.s - a.s)); return Math.min(2.6, 0.22 + 0.13 * kind + 9 * Math.sqrt(drop) * (kind ? 1 : 0.6)); });
  const steps = cuts.slice(1).map((c, i) => ({ long: c.s - cuts[i].s, fast: (speed[i] + speed[i + 1]) / 2 })), pace = steps.reduce((s, { long }) => s + long, 0) / steps.reduce((s, { long, fast }) => s + long / fast, 0) || speed[0], waves = [0];
  // Waves of very different lengths would look like different water.
  for (const { long, fast } of steps) waves.push(waves.at(-1)! + long * Math.min(2, Math.max(0.5, pace / fast)));
  return { speed, waves, pace };
}
/** The water of a stream. */
function fillStream(out: Shape, land: Ground, { kind, cuts }: Stream, { speed, waves, pace }: Current, from: number, to: number) {
  for (let i = from; i <= to; i++) {
    const c = cuts[i], up = (land(c.x + c.nx * c.tl, c.z + c.nz * c.tl) + land(c.x - c.nx * c.tr, c.z - c.nz * c.tr)) / 2 - c.level;
    const tint = [...BROOK, Math.min(255, (up + 0.35) * 25.5)], way = [-c.nz, c.nx, pace, DEEP[kind]], half = (c.wl + c.wr) / 2, k = out.count;
    for (const [d, side] of [[c.wl + 0.06, half], [-c.wr - 0.06, -half]]) out.add({ position: [c.x + c.nx * d, c.level, c.z + c.nz * d], aFlow: [waves[i], side, speed[i], half], aWay: way, aTint: tint });
    if (i > from) out.index.push(k - 2, k, k - 1, k - 1, k, k + 1);
  }
}

/** Squares that touch share their corners. */
const shared = (add: (x: number, z: number) => number) => { const known = new Map<string, number>(); return ([x, z]: Spot) => { const k = `${Math.round(x * 100)},${Math.round(z * 100)}`; let at = known.get(k); if (at === undefined) known.set(k, (at = add(x, z))); return at; }; };
/** Where the ground's own squares start, how wide they are in meters, and how often each is cut into finer ones. */
export type Grid = { from: number; size: number; cuts?: (i: number, j: number) => number };
/** The opening lies exactly on the ground's triangles. */
function openLake(out: Shape, land: Ground, { top }: Lake, { from, size, cuts }: Grid) {
  const corner = shared((x, z) => out.add({ position: [x, land(x, z), z] }));
  for (const cell of squared(top, size, from, true, cuts)) { const at = cell.map(corner); for (const t of fan(cell)) out.index.push(...t.map((i) => at[i])); }
}
/** The islands of a lake keep their ground. */
function closeIslands(out: Shape, land: Ground, lake: Lake) {
  for (const isle of lake.islands) {
    const w = turning(isle), ring = isle.map(([x, z], i): Spot => { const [a, b] = inward(isle, i); return [x + a * w * ISLE, z + b * w * ISLE]; }), at = out.count;
    for (const [x, z] of ring) out.add({ position: [x, Math.max(land(x, z), lake.level + 0.15), z] });
    for (const t of fan(ring)) out.index.push(...t.map((i) => at + i));
  }
}
/** Shores: from the top of the bank to the water, and on below it. */
function digLake(out: Shape, land: Ground, ground: Ground, { shore, top, level, islands }: Lake) {
  const band = (rows: { p: Spot; y: number; wet: number }[][]) => {
    const n = rows[0].length, at = out.count;
    for (const row of rows) for (const { p, y, wet } of row) out.add({ position: [p[0], y, p[1]], aWet: [wet, y - level] });
    rows.forEach((_, i) => { const a = at + i * n, b = at + ((i + 1) % rows.length) * n; for (let s = 0; s + 1 < n; s++) out.index.push(a + s, a + s + 1, b + s, b + s, a + s + 1, b + s + 1); });
  };
  const around = turning(shore);
  band(shore.map((p, i) => {
    const t = top[i], mid: Spot = [(p[0] + t[0]) / 2, (p[1] + t[1]) / 2], high = Math.max(level + 0.05, land(t[0], t[1])), [a, b] = inward(shore, i), under: Spot = [p[0] + a * around * 1.6, p[1] + b * around * 1.6];
    return [{ p: t, y: Math.min(land(t[0], t[1]), ground(t[0], t[1])), wet: 0 }, { p: mid, y: Math.min(level + (high - level) * 0.61, ground(mid[0], mid[1])), wet: 0.3 }, { p, y: level - 0.02, wet: 0.92 }, { p: under, y: level - 0.6, wet: 1 }];
  }));
  for (const isle of islands) {
    const w = turning(isle);
    band(isle.map((p, i) => { const [a, b] = inward(isle, i), t: Spot = [p[0] + a * w * ISLE, p[1] + b * w * ISLE]; return [{ p: t, y: Math.max(land(t[0], t[1]), level + 0.15), wet: 0 }, { p, y: level - 0.02, wet: 0.92 }, { p: [p[0] - a * w * 1.2, p[1] - b * w * 1.2] as Spot, y: level - 0.6, wet: 1 }]; }));
  }
}
/** A corner of the water: where it is, and its number in the shape. */
type Corner = { spot: Spot; at: number };
function fillLake(out: Shape, land: Ground, lake: Lake) {
  const { shore, islands, level, size, basin } = lake, tint = lake.color ?? TINT, high = lake.top.reduce((s, [x, z]) => s + land(x, z), 0) / lake.top.length - level;
  // A clear blue or green from the photo stays, and murky water gets a little of the sky, which the photo from straight above doesn't show.
  const calm = [tint[0] * 0.86 + 6, tint[1] * 0.92 + 10, tint[2] * 0.86 + 22], tall = Math.min(255, (Math.max(0.2, high) + (basin ? 0.4 : 1.6)) * 25.5);
  /** How far each corner is from the shore, from the first one of this lake on. */
  const away: number[] = [], start = out.count;
  const corner = shared((x, z) => {
    let far = beside(shore, x, z);
    // On an island it counts below zero, so between two corners it is 0 right at the island's shore.
    for (const r of islands) far = holds(r, x, z) ? -beside(r, x, z) : Math.min(far, beside(r, x, z));
    away.push(far);
    return out.add({ position: [x, level, z], aFlow: [0, 0, 0, far], aWay: [1, 0, 0, LAKE.deep], aTint: [...calm, tall] });
  });
  // Where the lake is narrower than a square, a side can go from shore to shore. It gets a corner on the way, or the middle of the water would count as its shore and nobody would see it.
  const fill = (a: Corner, b: Corner, c: Corner) => {
    for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]) {
      if (away[p.at - start] > 0.02 || away[q.at - start] > 0.02) continue;
      const spot: Spot = [(p.spot[0] + q.spot[0]) / 2, (p.spot[1] + q.spot[1]) / 2], at = corner(spot);
      if (away[at - start] > 0.1) { fill(p, { spot, at }, r); fill({ spot, at }, q, r); return; }
    }
    out.index.push(a.at, b.at, c.at);
  };
  for (const cell of squared(shore, Math.max(4, Math.min(16, Math.sqrt(size) / 11)))) { const all = cell.map((spot): Corner => ({ spot, at: corner(spot) })); for (const [a, b, c] of fan(cell)) fill(all[a], all[b], all[c]); }
}

const SOLID = { position: 3, normal: 3, aColor: 3 };
/** A box between two spots: `half` its thickness to the sides, from `low` to `high` meters over the line between them. */
function beam(out: Shape, a: THREE.Vector3, b: THREE.Vector3, half: number, low: number, high: number, color: number[]) {
  const along = b.clone().sub(a), l = Math.hypot(along.x, along.z) || 1, side = l > 0.02 ? new THREE.Vector3(-along.z / l, 0, along.x / l) : new THREE.Vector3(1, 0, 0), p = (q: THREE.Vector3, s: number, y: number) => [q.x + side.x * s * half, q.y + y, q.z + side.z * s * half];
  const face = (n: number[], ...c: number[][]) => { const at = c.map((position) => out.add({ position, normal: n, aColor: color })); out.index.push(at[0], at[1], at[2], at[0], at[2], at[3]); }, s = [side.x, 0, side.z], e = [along.x / l, 0, along.z / l];
  face(s, p(a, 1, low), p(b, 1, low), p(b, 1, high), p(a, 1, high));
  face(s.map((v) => -v), p(b, -1, low), p(a, -1, low), p(a, -1, high), p(b, -1, high));
  face([0, 1, 0], p(a, 1, high), p(b, 1, high), p(b, -1, high), p(a, -1, high));
  face([0, -1, 0], p(a, -1, low), p(b, -1, low), p(b, 1, low), p(a, 1, low));
  face(e, p(b, 1, low), p(b, -1, low), p(b, -1, high), p(b, 1, high));
  face(e.map((v) => -v), p(a, -1, low), p(a, 1, low), p(a, 1, high), p(a, -1, high));
}
const lineOf = (b: Bridge, land: Ground, side: number, step: number) => { const n = Math.max(1, Math.round((b.back + b.ahead) / step)); return Array.from({ length: n + 1 }, (_, i) => { const d = -b.back + ((b.back + b.ahead) * i) / n, x = b.x + b.ux * d - b.uz * side, z = b.z + b.uz * d + b.ux * side; return new THREE.Vector3(x, land(x, z), z); }); };
function closeBridge(out: Shape, land: Ground, b: Bridge) {
  const [l, m, r] = [-b.half, 0, b.half].map((s) => lineOf(b, land, s, 3));
  l.forEach((p, i) => { const k = out.add({ position: p.toArray() }); out.add({ position: m[i].toArray() }); out.add({ position: r[i].toArray() }); if (i) for (const s of [0, 1]) out.index.push(k - 3 + s, k + s, k - 2 + s, k - 2 + s, k + s, k + 1 + s); });
}
/** What stands under a bridge goes into `under`, which shows only in the opening, and its rails into `over`. */
function build(under: Shape, over: Shape, land: Ground, b: Bridge, low: number) {
  const wood = b.kind === 2, own = wood ? WOOD : CONCRETE, landmark = b.kind === 4, thick = b.kind && !landmark ? 0.28 : 0.6, long = b.back + b.ahead;
  if (b.kind === 3) {
    // A dam goes down to the bed.
    for (const side of [-b.half, b.half]) { const l = lineOf(b, land, side, 3); for (let i = 1; i < l.length; i++) beam(under, l[i - 1], l[i], 0.02, Math.min(-0.2, low - l[i].y - 1), -0.01, [0.38, 0.34, 0.26]); }
    return;
  }
  for (const side of [-b.half, b.half]) {
    const l = lineOf(b, land, side, 2);
    for (let i = 1; i < l.length; i++) beam(under, l[i - 1], l[i], 0.06, -thick, -0.01, own);
    // A landmark brings its own rails and posts.
    if (landmark) continue;
    for (let i = 1; i < l.length; i++) {
      beam(over, l[i - 1], l[i], 0.09, -0.02, 0.07, own);
      for (const y of b.kind ? [0.5, 1] : [0.55, 1]) beam(over, l[i - 1], l[i], wood ? 0.05 : 0.025, y - (wood ? 0.09 : 0.05), y, wood ? WOOD : STEEL);
    }
    for (const p of l) beam(over, p.clone().add(new THREE.Vector3(-b.ux * 0.04, 0, -b.uz * 0.04)), p.clone().add(new THREE.Vector3(b.ux * 0.04, 0, b.uz * 0.04)), 0.04, 0, 1.02, wood ? WOOD : STEEL);
    // Posts in the water carry a long footbridge.
    if (long > 9) lineOf(b, land, side * 0.8, 4.5).slice(1, -1).forEach((p) => beam(under, p.clone().add(new THREE.Vector3(-b.ux * 0.1, 0, -b.uz * 0.1)), p.clone().add(new THREE.Vector3(b.ux * 0.1, 0, b.uz * 0.1)), 0.1, low - p.y - 1, -0.1, own));
  }
  for (const side of [-0.45, 0.45]) { const l = lineOf(b, land, side * b.half, 4); for (let i = 1; i < l.length; i++) beam(under, l[i - 1], l[i], b.half * 0.46, -thick, -thick + 0.05, own.map((v) => v * 0.7)); }
}
/** The wall and the opening where a stream comes out of a pipe, or goes into one. */
function mouth(out: Shape, land: Ground, { kind, cuts, ends }: Stream, end: 0 | 1) {
  if (ends[end] !== 1 || !kind) return;
  const c = cuts[end ? cuts.length - 1 : 0], side = end ? -1 : 1, tx = -c.nz * side, tz = c.nx * side, high = Math.min(land(c.x, c.z) + 0.05, c.level + 2.4), wide = Math.min(c.tl, c.tr, (c.wl + c.wr) / 2 + 0.9), r = Math.min(0.75, wide * 0.7, (high - c.level) * 0.62);
  if (r < 0.2) return;
  const p = (s: number, y: number, fore: number) => [c.x + c.nx * s + tx * fore, y, c.z + c.nz * s + tz * fore], n = [tx, 0, tz];
  const a = [[-wide, c.level - 0.4], [wide, c.level - 0.4], [wide, high], [-wide, high]].map(([s, y]) => out.add({ position: p(s, y, 0.06), normal: n, aColor: CONCRETE }));
  out.index.push(a[0], a[1], a[2], a[0], a[2], a[3]);
  for (const [far, color, fore] of [[r + 0.09, CONCRETE.map((v) => v * 1.12), 0.09], [r, DARK, 0.11]] as [number, number[], number][]) {
    const mid = out.add({ position: p(0, c.level + r * 0.45, fore), normal: n, aColor: color });
    for (let i = 0; i <= 18; i++) { const t = (i / 18) * Math.PI * 2; out.add({ position: p(Math.cos(t) * far, c.level + r * 0.45 + Math.sin(t) * far, fore), normal: n, aColor: color }); if (i) out.index.push(mid, mid + i, mid + i + 1); }
  }
}

/** Where plants and stones stand. They are typical for such water, and always in the same place, but nobody counted them. */
function sow(ground: Ground, lakes: { lake: Lake; from: number; to: number }[], runs: { stream: Stream; from: number; to: number }[], dry: (x: number, z: number) => boolean, /** A phone gets half as many. */ thin: boolean): Sown[] {
  const out = Object.fromEntries((["reed", "tuft", "pad", "flower", "stone"] as const).map((k) => [k, { spots: [], kinds: [], colors: [] }])) as unknown as Record<Growth, { spots: number[]; kinds: number[]; colors: number[] }>;
  const put = (what: Growth, x: number, y: number, z: number, size: number, high: number, bend: number, color: number[]) => { const o = out[what]; o.spots.push(x, y, z, size); o.kinds.push(bend, luck(x, z, 1), high, luck(x, z, 2)); o.colors.push(...color); };
  const GREEN = [0.33, 0.41, 0.19], STRAW = [0.52, 0.47, 0.29], GRASS = [0.32, 0.40, 0.17];
  for (const { lake, from, to } of lakes) {
    const { shore, level, size, basin } = lake, w = turning(shore), n = shore.length, wild = size > 260 && !basin;
    for (let i = from; i < to; i++) {
      const a = shore[i], b = shore[(i + 1) % n], long = Math.hypot(b[0] - a[0], b[1] - a[1]), [nx, nz] = inward(shore, i), belt = luck(Math.floor((a[0] + a[1]) / 17), Math.floor((a[0] - a[1]) / 23), 5);
      for (let d = 0; d < long; d += thin ? 0.9 : 0.5) {
        const t = d / long, r = luck(a[0] + d, a[1], 7), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        if (wild && belt > 0.62) for (let k = 0; k < 2; k++) { const f = -0.5 + (r + k) * Math.min(1.5, 0.5 + Math.sqrt(size) / 90), px = x + nx * w * f, pz = z + nz * w * f; if (!dry(px, pz)) put("reed", px, Math.min(level, ground(px, pz)) - 0.05, pz, 1.25 + 0.75 * luck(x, z, k), 1, 0.8, luck(x, z, 9) > 0.35 ? GREEN : STRAW); }
        else if (r > 0.55) { const f = -0.25 - 0.9 * luck(x, z, 4), px = x + nx * w * f, pz = z + nz * w * f; if (!dry(px, pz)) put("tuft", px, ground(px, pz) - 0.04, pz, 0.45 + 0.4 * r, 1, 0.5, GRASS); }
      }
      // Lily pads lie in quiet corners of ponds.
      if (wild && size < 14_000 && belt < 0.2 && luck(a[0], a[1], 12) > 0.45) {
        const far = 1.6 + 2.6 * luck(a[0], a[1], 13), cx = a[0] + nx * w * far, cz = a[1] + nz * w * far;
        for (let k = 0; k < 26; k++) {
          const t = luck(cx, k, 1) * 6.283, r = Math.sqrt(luck(cz, k, 2)) * 1.9, px = cx + Math.cos(t) * r * 1.4, pz = cz + Math.sin(t) * r;
          if (!holds(shore, px, pz) || beside(shore, px, pz) < 0.5 || lake.islands.some((q) => holds(q, px, pz)) || dry(px, pz)) continue;
          put("pad", px, level + 0.005, pz, 0.15 + 0.13 * luck(px, pz, 3), 1, 0, [0.25, 0.38, 0.15]);
          if (k % 7 === 0) put("flower", px + 0.12, level + 0.03, pz, 0.10, 1, 0, luck(cx, cz, 5) > 0.4 ? [0.95, 0.94, 0.90] : [0.90, 0.62, 0.70]);
        }
      }
    }
  }
  for (const { stream: { cuts, kind }, from, to } of runs) if (kind) for (let i = from; i < to; i++) {
    // Nothing grows between walls.
    if (cuts[i].hl !== undefined) break;
    const a = cuts[i], b = cuts[i + 1], long = b.s - a.s, steep = (a.level - b.level) / Math.max(1, long);
    for (let d = 0; d < long; d += thin ? 1.6 : 0.8) for (const side of [1, -1]) {
      const t = d / long, r = luck(a.x + d, a.z, side), wide = side > 0 ? a.wl + (b.wl - a.wl) * t : a.wr + (b.wr - a.wr) * t, cx = a.x + (b.x - a.x) * t, cz = a.z + (b.z - a.z) * t, at = (f: number): Spot => [cx + a.nx * side * f, cz + a.nz * side * f];
      if (r > 0.45) { const [x, z] = at(wide + 0.1 + 0.8 * luck(cx, cz, 3)); if (!dry(x, z)) put("tuft", x, ground(x, z) - 0.05, z, 0.5 + 0.55 * r, 1, 0.5, r > 0.86 ? STRAW : GRASS); }
      if (r < 0.05 + 6 * steep) { const [x, z] = at(wide * (0.55 + 0.55 * luck(cx, cz, 4))), size = 0.12 + 0.2 * luck(cz, cx, 6); if (!dry(x, z)) put("stone", x, ground(x, z) + size * 0.2, z, size, 1, 0, [0.40, 0.385, 0.35]); }
    }
  }
  return (Object.keys(out) as Growth[]).flatMap((what) => { const { spots, kinds, colors } = out[what]; return spots.length ? [{ what, spots: new Float32Array(spots), kinds: new Float32Array(kinds), colors: new Float32Array(colors) }] : []; });
}

/** The trees on the shores of larger ponds and lakes, which the water mirrors, by squares of the map: where each stands on the water and how high it reaches, and what it looks like. `trees` holds them east and north in half meters, with their height in decimeters. */
export function mirroredTrees(all: Lake[], ground: Ground, trees: Int16Array) {
  const cells = new Map<string, number[]>(), ROOM = 13;
  const lakes = all.filter((l) => l.size > 150), at = new Map<string, Lake[]>();
  for (const l of lakes) for (let i = Math.floor((l.box[0] - ROOM) / 200); i <= (l.box[2] + ROOM) / 200; i++) for (let j = Math.floor((l.box[1] - ROOM) / 200); j <= (l.box[3] + ROOM) / 200; j++) { const k = `${i},${j}`; at.set(k, [...(at.get(k) ?? []), l]); }
  for (let i = 0; i < trees.length; i += 3) {
    if (!trees[i + 2]) continue;
    const x = trees[i] / 2, z = -trees[i + 1] / 2, high = tallOf(trees[i + 2]) / 10;
    for (const l of at.get(`${Math.floor(x / 200)},${Math.floor(z / 200)}`) ?? []) {
      if (x < l.box[0] - ROOM || z < l.box[1] - ROOM || x > l.box[2] + ROOM || z > l.box[3] + ROOM || beside(l.shore, x, z) > ROOM) continue;
      const k = `${Math.floor(x / WIDE)},${Math.floor(z / WIDE)}`, list = cells.get(k) ?? [];
      if (!cells.has(k)) cells.set(k, list);
      list.push(x, z, l.level, Math.max(1, ground(x, z) - l.level + high), Math.min(high * 0.36, 7), luck(x, z));
    }
  }
  return Array.from(cells, ([k, list]) => {
    const [i, j] = k.split(",").map(Number), n = list.length / 6, tree = new Float32Array(n * 4), look = new Float32Array(n * 2);
    for (let t = 0; t < n; t++) { tree.set(list.slice(t * 6, t * 6 + 4), t * 4); look.set(list.slice(t * 6 + 4, t * 6 + 6), t * 2); }
    return { /** The middle of the square. */ x: (i + 0.5) * WIDE, z: (j + 0.5) * WIDE, tree, look };
  });
}

/** A square of the map with some of the water: its middle, how wide it is, and from how far away it is seen, in meters. */
export type WaterSquare = { x: number; z: number; size: number; reach: number };
type WaterPiece = WaterSquare & { make: () => (Sheet | Sown)[] };
/** What each square of the map shows of the water, how its shapes are made, and from how far away they are seen. The page and its helper both come here, and they call each piece by its place in the list. See helper.ts. */
export function waterPieces({ water: { streams, lakes, bridges: every }, land, ground, grid: own, decks, small }: { water: Water; land: Ground; ground: Ground; grid: Grid; decks: Deck[]; small: boolean }) {
  const phone = small ? 1 : 0;
  // Where the map already has a raised road, that is the bridge.
  const raised = decks.filter(([w]) => w >= 2).flatMap(([, ...l]) => { const p: number[][] = []; for (let i = 0; i + 5 < l.length; i += 3) p.push([l[i] / 2, -l[i + 1] / 2, l[i + 3] / 2, -l[i + 4] / 2]); return p; });
  const bridges = every.filter((b) => !raised.some(([x0, z0, x1, z1]) => beside([[x0, z0], [x1, z1]], b.x, b.z) < 4));
  const over = (x: number, z: number) => bridges.some((b) => Math.abs(b.x - x) < 60 && Math.abs(b.z - z) < 60 && Math.abs((x - b.x) * b.ux + (z - b.z) * b.uz) < Math.max(b.back, b.ahead) + 0.4 && Math.abs((z - b.z) * b.ux - (x - b.x) * b.uz) < b.half + 0.5);

  type Run = { stream: Stream; from: number; to: number };
  type Cell = { x: number; z: number; runs: Run[]; ditches: Run[]; lakes: Lake[]; bridges: Bridge[]; shores: { lake: Lake; from: number; to: number }[] };
  const grid = (size: number) => { const all = new Map<string, Cell>(); return { all, at: (x: number, z: number) => { const i = Math.floor(x / size), j = Math.floor(z / size), k = `${i},${j}`; let c = all.get(k); if (!c) all.set(k, (c = { x: (i + 0.5) * size, z: (j + 0.5) * size, runs: [], ditches: [], lakes: [], bridges: [], shores: [] })); return c; } }; };
  const wide = grid(WIDE), close = grid(CLOSE);
  const cutUp = (stream: Stream, cells: ReturnType<typeof grid>, list: "runs" | "ditches") => { const { cuts } = stream; for (let i = 0; i + 1 < cuts.length; ) { const at = (k: number) => cells.at((cuts[k].x + cuts[k + 1].x) / 2, (cuts[k].z + cuts[k + 1].z) / 2), c = at(i); let to = i + 1; while (to + 1 < cuts.length && at(to) === c) to++; c[list].push({ stream, from: i, to }); i = to; } };
  for (const s of streams) { if (s.kind) cutUp(s, wide, "runs"); cutUp(s, close, s.kind ? "runs" : "ditches"); }
  for (const l of lakes) {
    for (const cells of [wide, close]) cells.at((l.box[0] + l.box[2]) / 2, (l.box[1] + l.box[3]) / 2).lakes.push(l);
    for (let i = 0; i < l.shore.length; ) { const c = close.at(...l.shore[i]); let to = i + 1; while (to < l.shore.length && close.at(...l.shore[to]) === c) to++; c.shores.push({ lake: l, from: i, to }); i = to; }
  }
  for (const b of bridges) for (const cells of [wide, close]) cells.at(b.x, b.z).bridges.push(b);

  const opened = () => shape({ position: 3 }), bare = () => shape({ position: 3, aWet: 2 });
  const sheet = (shape: THREE.BufferGeometry | null, ...coats: Sheet["coats"]): Sheet[] => (shape ? [{ shape, coats }] : []);
  const lay = (runs: Run[], lakes: Lake[], bridges: Bridge[]) => {
    const mark = opened(), keep = opened(), surface = shape(SURFACE);
    for (const { stream, from, to } of runs) { openStream(mark, land, stream.cuts, from, to); fillStream(surface, land, stream, currentOf(stream), from, to); }
    for (const l of lakes) { openLake(mark, land, l, own); closeIslands(keep, land, l); fillLake(surface, land, l); }
    for (const b of bridges) closeBridge(keep, land, b);
    return [...sheet(mark.done(), ["mark", 0.1], ["far", 0.3]), ...sheet(keep.done(), ["keep", 0.2]), ...sheet(surface.done(), ["surface", 0.6])];
  };
  const line = (runs: Run[], lakes: Lake[], bridges: Bridge[]) => {
    const bed = bare(), solid = shape(SOLID), rail = shape(SOLID);
    for (const { stream, from, to } of runs) { digStream(bed, land, ground, stream, from, to); if (!from) mouth(solid, land, stream, 0); if (to === stream.cuts.length - 1) mouth(solid, land, stream, 1); }
    for (const l of lakes) digLake(bed, land, ground, l);
    for (const b of bridges) build(solid, rail, land, b, levelAt(b));
    return [...sheet(bed.done(true), ["bank", 0.4]), ...sheet(solid.done(), ["solid", 0.5]), ...sheet(rail.done(), ["rail", 5])];
  };
  /** The height of the water under a bridge. */
  const levelAt = (b: Bridge) => {
    const lake = lakes.find((l) => b.x > l.box[0] && b.x < l.box[2] && b.z > l.box[1] && b.z < l.box[3] && holds(l.top, b.x, b.z));
    if (lake) return lake.level;
    let best = Infinity, level = land(b.x, b.z) - 1;
    for (const { stream } of close.at(b.x, b.z).runs) for (const c of stream.cuts) { const d = Math.hypot(c.x - b.x, c.z - b.z); if (d < best) [best, level] = [d, c.level]; }
    return level;
  };
  const pieces = Array.from(wide.all.values(), (c): WaterPiece => ({ x: c.x, z: c.z, size: WIDE, reach: Infinity, make: () => lay(c.runs, c.lakes, c.bridges) }));
  for (const c of close.all.values()) {
    const square = { x: c.x, z: c.z, size: CLOSE };
    if (c.runs.length || c.lakes.length || c.bridges.length) pieces.push({ ...square, reach: FAR.bank[phone], make: () => line(c.runs, c.lakes, c.bridges) });
    if (c.ditches.length) pieces.push({ ...square, reach: FAR.ditch[phone], make: () => [...lay(c.ditches, [], []), ...line(c.ditches, [], [])] });
    if (c.shores.length || c.runs.length) pieces.push({ ...square, reach: FAR.plants[phone], make: () => sow(ground, c.shores, c.runs, over, small) });
  }
  return pieces;
}
