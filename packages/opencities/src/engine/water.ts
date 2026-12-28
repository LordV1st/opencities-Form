import * as THREE from "three";
import type { Deck, Ground } from "./hills.ts";
import { terrainFragment, terrainVertex } from "./shaders.ts";
import { tallOf } from "./tree-shapes.mjs";
import { holeFragment, holeVertex, mirrorFragment, mirrorVertex, plantFragment, plantVertex, solidFragment, solidVertex, surfaceFragment, surfaceVertex } from "./water-shaders.ts";
import { beside, type Bridge, type Cut, dug, holds, ISLE, type Lake, profile, readWater, squared, type Spot, type Stream, type WaterFile } from "./water-shapes.ts";
export { mended, type WaterFile } from "./water-shapes.ts";

type Uniforms = Record<string, THREE.IUniform>;
/** Meters along the squares it is drawn in: the water itself, and the banks, ditches and plants, which are small and only drawn close by. */
const WIDE = 2000, CLOSE = 600;
/** How far away the banks, the ditches and the plants are still drawn, in meters: on a computer and on a phone. */
const FAR = { bank: [1900, 1100], ditch: [1400, 800], plants: [420, 240] };
/** How long new pieces may hold up one picture, in milliseconds, and the first one. */
const PAUSE = 4, START = 70;
/** The order in which it is drawn, right after the ground. */
const ORDER = 5;
const TINT = [74, 87, 74], CONCRETE = [0.60, 0.58, 0.54], WOOD = [0.52, 0.40, 0.28], STEEL = [0.36, 0.39, 0.41], DARK = [0.05, 0.05, 0.055];

/** A list of corners and triangles that grows. */
function shape(names: Record<string, number>) {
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
        for (let i = 0; i < n.count; i++) { if (wet && wet[i] === 0) n.setXYZ(i, 0, 1, 0); else if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
      }
      g.computeBoundingSphere();
      return g;
    },
  };
}
type Shape = ReturnType<typeof shape>;

/** A number between 0 and 1 that is always the same for a spot. */
const luck = (x: number, z: number, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const inward = (ring: Spot[], i: number): Spot => { const [a, b] = ring[(i || ring.length) - 1], [c, d] = ring[(i + 1) % ring.length], l = Math.hypot(c - a, d - b) || 1; return [-(d - b) / l, (c - a) / l]; };
const turning = (ring: Spot[]) => Math.sign(ring.reduce((s, [x, z], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * z; }, 0)) || 1;
const fan = (ring: Spot[]) => (ring.length === 4 ? [[0, 1, 2], [0, 2, 3]] : THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []));

/** The opening in the ground over some pieces of a stream, from bank to bank. */
function openStream(out: Shape, land: Ground, cuts: Cut[], from: number, to: number) {
  for (let i = from; i <= to; i++) {
    const c = cuts[i], k = out.count;
    for (const d of [c.tl, -c.tr]) { const x = c.x + c.nx * d, z = c.z + c.nz * d; out.add({ position: [x, land(x, z), z] }); }
    if (i > from) out.index.push(k - 2, k, k - 1, k - 1, k, k + 1);
  }
}

/** The bed and both banks. */
function digStream(out: Shape, land: Ground, ground: Ground, { kind, cuts, ends }: Stream, from: number, to: number) {
  const plain = kind === 0, across: ((c: Cut) => [number, number])[] = [(c) => [c.tl, 0], ...(plain ? [] : [(c: Cut): [number, number] => [c.wl + (c.tl - c.wl) * 0.5, 0.3]]), (c) => [c.wl, 0.9], ...(plain ? [] : [(c: Cut): [number, number] => [c.wl * 0.5, 1]]), () => [0, 1], ...(plain ? [] : [(c: Cut): [number, number] => [-c.wr * 0.5, 1]]), (c) => [-c.wr, 0.9], ...(plain ? [] : [(c: Cut): [number, number] => [-c.wr - (c.tr - c.wr) * 0.5, 0.3]]), (c) => [-c.tr, 0]];
  const n = across.length, spot = (c: Cut, d: number, wet: number) => {
    const x = c.x + c.nx * d, z = c.z + c.nz * d, left = d >= 0, high = land(x, z), own = wet === 0 ? high : profile(kind, c.level, left ? c.wl : c.wr, left ? c.tl : c.tr, high, Math.abs(d));
    // Where two streams meet, the lower bed counts.
    return { position: [x, Math.min(own, ground(x, z)) - (wet === 0.9 ? 0.02 : 0), z], aWet: [wet] };
  };
  for (let i = from; i <= to; i++) {
    const c = cuts[i], row = across.map((at) => at(c)), k = out.count;
    for (const [d, wet] of row) out.add(spot(c, d, wet));
    if (i > from) for (let s = 0; s + 1 < n; s++) out.index.push(k - n + s, k + s, k - n + s + 1, k - n + s + 1, k + s, k + s + 1);
    // Where a stream comes out of a pipe or runs out, its bed ends at a slope of earth.
    for (const end of [0, 1]) if (i === (end ? cuts.length - 1 : 0) && ends[end] !== 2) {
      const side = end ? 1 : -1, back = out.count, tx = c.nz * -side, tz = c.nx * side;
      for (const [d, wet] of row) { const p = spot(c, d, wet).position, x = p[0] + tx * 0.05, z = p[2] + tz * 0.05; out.add({ position: [x, land(x, z), z], aWet: [0.1] }); }
      for (let s = 0; s + 1 < n; s++) out.index.push(...(end ? [k + s, back + s, k + s + 1, k + s + 1, back + s, back + s + 1] : [back + s, k + s, back + s + 1, back + s + 1, k + s, k + s + 1]));
    }
  }
}

const SURFACE = { position: 3, aFlow: 4, aWay: 2, aTint: 4 };
/** The water of a stream. */
function fillStream(out: Shape, land: Ground, { kind, cuts }: Stream, from: number, to: number) {
  for (let i = from; i <= to; i++) {
    const c = cuts[i], a = cuts[Math.max(0, i - 3)], b = cuts[Math.min(cuts.length - 1, i + 3)], drop = Math.max(0, (a.level - b.level) / Math.max(4, b.s - a.s));
    // Steeper streams run faster. These speeds are typical, nobody measured them.
    const speed = Math.min(2.6, 0.22 + 0.13 * kind + 9 * Math.sqrt(drop) * (kind ? 1 : 0.6)), up = (land(c.x + c.nx * c.tl, c.z + c.nz * c.tl) + land(c.x - c.nx * c.tr, c.z - c.nz * c.tr)) / 2 - c.level;
    const tint = [...TINT, Math.min(255, (up + 0.35) * 25.5)], way = [-c.nz, c.nx], half = (c.wl + c.wr) / 2, k = out.count;
    for (const [d, side] of [[c.wl + 0.06, half], [-c.wr - 0.06, -half]]) out.add({ position: [c.x + c.nx * d, c.level, c.z + c.nz * d], aFlow: [c.s, side, speed, half], aWay: way, aTint: tint });
    if (i > from) out.index.push(k - 2, k, k - 1, k - 1, k, k + 1);
  }
}

/** Squares that touch share their corners. */
const shared = (add: (x: number, z: number) => number) => { const known = new Map<string, number>(); return ([x, z]: Spot) => { const k = `${Math.round(x * 100)},${Math.round(z * 100)}`; let at = known.get(k); if (at === undefined) known.set(k, (at = add(x, z))); return at; }; };
/** Where the ground's own squares start, how wide they are in meters, and how often each is cut into finer ones. */
type Grid = { from: number; size: number; cuts?: (i: number, j: number) => number };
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
    for (const row of rows) for (const { p, y, wet } of row) out.add({ position: [p[0], y, p[1]], aWet: [wet] });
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
function fillLake(out: Shape, land: Ground, lake: Lake) {
  const { shore, islands, level, size, basin } = lake, tint = lake.color ?? TINT, high = lake.top.reduce((s, [x, z]) => s + land(x, z), 0) / lake.top.length - level;
  // A clear blue or green from the photo stays, and murky water gets a little of the sky, which the photo from straight above doesn't show.
  const calm = [tint[0] * 0.86 + 6, tint[1] * 0.92 + 10, tint[2] * 0.86 + 22], tall = Math.min(255, (Math.max(0.2, high) + (basin ? 0.4 : 1.6)) * 25.5);
  const corner = shared((x, z) => {
    let far = beside(shore, x, z);
    for (const r of islands) far = holds(r, x, z) ? 0 : Math.min(far, beside(r, x, z));
    return out.add({ position: [x, level, z], aFlow: [0, 0, 0, far], aWay: [1, 0], aTint: [...calm, tall] });
  });
  for (const cell of squared(shore, Math.max(4, Math.min(16, Math.sqrt(size) / 11)))) { const at = cell.map(corner); for (const t of fan(cell)) out.index.push(...t.map((i) => at[i])); }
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
    for (let i = 1; i < l.length; i++) {
      beam(under, l[i - 1], l[i], 0.06, -thick, -0.01, own);
      if (landmark) continue;
      beam(over, l[i - 1], l[i], 0.09, -0.02, 0.07, own);
      for (const y of b.kind ? [0.5, 1] : [0.55, 1]) beam(over, l[i - 1], l[i], wood ? 0.05 : 0.025, y - (wood ? 0.09 : 0.05), y, wood ? WOOD : STEEL);
    }
    if (!landmark) for (const p of l) beam(over, p.clone().add(new THREE.Vector3(-b.ux * 0.04, 0, -b.uz * 0.04)), p.clone().add(new THREE.Vector3(b.ux * 0.04, 0, b.uz * 0.04)), 0.04, 0, 1.02, wood ? WOOD : STEEL);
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

/** One plant or stone of each kind, a meter high or wide. */
function growth() {
  const reed = shape({ position: 3, normal: 3 }), pad = shape({ position: 3, normal: 3 }), stone = new THREE.IcosahedronGeometry(1, 1), tuft = shape({ position: 3, normal: 3 });
  const blade = (out: Shape, x: number, z: number, high: number, wide: number, turn: number, lean: number) => {
    const c = Math.cos(turn), s = Math.sin(turn), n = [s, 0.35, -c], at = (u: number, y: number) => [x + c * u + s * lean * y * y, y * high, z + s * u - c * lean * y * y];
    const k = out.add({ position: at(-wide, 0), normal: n });
    for (const q of [at(wide, 0), at(-wide * 0.8, 0.55), at(wide * 0.8, 0.55), at(0, 1)]) out.add({ position: q, normal: n });
    out.index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4);
  };
  for (let i = 0; i < 11; i++) { const t = i * 2.4, r = 0.05 + 0.030 * i; blade(reed, Math.cos(t) * r, Math.sin(t) * r, 0.62 + 0.38 * luck(i, 3), 0.014 + 0.006 * luck(i, 5), t * 1.7, 0.16 * (luck(i, 7) - 0.3)); }
  for (let i = 0; i < 9; i++) { const t = i * 2.4; blade(tuft, Math.cos(t) * 0.08 * (i % 3), Math.sin(t) * 0.08 * (i % 3), 0.6 + 0.4 * luck(i, 9), 0.03, t, 0.55 + 0.3 * luck(i, 11)); }
  const mid = pad.add({ position: [0, 0.02, 0], normal: [0, 1, 0] });
  for (let i = 0; i <= 11; i++) { const t = 0.28 + (i / 11) * (Math.PI * 2 - 0.56); pad.add({ position: [Math.cos(t), 0.02 + 0.02 * (i % 2), Math.sin(t)], normal: [0, 1, 0] }); if (i) pad.index.push(mid, mid + i + 1, mid + i); }
  const flower = shape({ position: 3, normal: 3 });
  for (const [count, far, up, off] of [[8, 1, 0.45, 0], [7, 0.66, 0.8, 0.4]]) for (let i = 0; i < count; i++) { const t = off + (i / count) * Math.PI * 2, at = (u: number, r: number, y: number) => [Math.cos(t + u) * r, y, Math.sin(t + u) * r], n = [Math.cos(t) * 0.3, 0.95, Math.sin(t) * 0.3], k = flower.add({ position: at(0, 0.08, 0.1), normal: n }); for (const q of [at(0.32, far * 0.6, up * 0.55), at(0, far, up), at(-0.32, far * 0.6, up * 0.55)]) flower.add({ position: q, normal: n }); flower.index.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  stone.scale(1, 0.55, 0.8);
  return { reed: reed.done()!, tuft: tuft.done()!, pad: pad.done()!, flower: flower.done()!, stone };
}
type Growth = keyof ReturnType<typeof growth>;
type Sown = Record<Growth, { spots: number[]; kinds: number[]; colors: number[] }>;

/** Where plants and stones stand. They are typical for such water, and always in the same place, but nobody counted them. */
function sow(ground: Ground, lakes: { lake: Lake; from: number; to: number }[], runs: { stream: Stream; from: number; to: number }[], dry: (x: number, z: number) => boolean, /** A phone gets half as many. */ thin: boolean): Sown {
  const out = Object.fromEntries((["reed", "tuft", "pad", "flower", "stone"] as const).map((k) => [k, { spots: [], kinds: [], colors: [] }])) as unknown as Sown;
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
    const a = cuts[i], b = cuts[i + 1], long = b.s - a.s, steep = (a.level - b.level) / Math.max(1, long);
    for (let d = 0; d < long; d += thin ? 1.6 : 0.8) for (const side of [1, -1]) {
      const t = d / long, r = luck(a.x + d, a.z, side), wide = side > 0 ? a.wl + (b.wl - a.wl) * t : a.wr + (b.wr - a.wr) * t, cx = a.x + (b.x - a.x) * t, cz = a.z + (b.z - a.z) * t, at = (f: number): Spot => [cx + a.nx * side * f, cz + a.nz * side * f];
      if (r > 0.45) { const [x, z] = at(wide + 0.1 + 0.8 * luck(cx, cz, 3)); if (!dry(x, z)) put("tuft", x, ground(x, z) - 0.05, z, 0.5 + 0.55 * r, 1, 0.5, r > 0.86 ? STRAW : GRASS); }
      if (r < 0.05 + 6 * steep) { const [x, z] = at(wide * (0.55 + 0.55 * luck(cx, cz, 4))), size = 0.12 + 0.2 * luck(cz, cx, 6); if (!dry(x, z)) put("stone", x, ground(x, z) + size * 0.2, z, size, 1, 0, [0.40, 0.385, 0.35]); }
    }
  }
  return out;
}

/** Streams, ponds and lakes with real beds. They need ground that isn't flat. `paint` is the material of the ground, which the banks wear too. */
export function buildWater({ file, land, grid: own, decks, uniforms, defines, paint, small, time }: { file: WaterFile; land: Ground; grid: Grid; decks: Deck[]; uniforms: Uniforms; defines: Record<string, number>; /** The material of the hills, once there is one. */ paint: () => THREE.ShaderMaterial; small: boolean; time: { value: number } }) {
  const water = readWater(file, land), ground = dug(land, water), group = new THREE.Group(), phone = small ? 1 : 0;
  group.matrixAutoUpdate = false;
  // Where the map already has a raised road, that is the bridge.
  const raised = decks.filter(([w]) => w >= 2).flatMap(([, ...l]) => { const p: number[][] = []; for (let i = 0; i + 5 < l.length; i += 3) p.push([l[i] / 2, -l[i + 1] / 2, l[i + 3] / 2, -l[i + 4] / 2]); return p; });
  water.bridges = water.bridges.filter((b) => !raised.some(([x0, z0, x1, z1]) => beside([[x0, z0], [x1, z1]], b.x, b.z) < 4));
  const over = (x: number, z: number) => water.bridges.some((b) => Math.abs(b.x - x) < 60 && Math.abs(b.z - z) < 60 && Math.abs((x - b.x) * b.ux + (z - b.z) * b.uz) < Math.max(b.back, b.ahead) + 0.4 && Math.abs((z - b.z) * b.ux - (x - b.x) * b.uz) < b.half + 0.5);

  type Run = { stream: Stream; from: number; to: number };
  type Cell = { x: number; z: number; runs: Run[]; ditches: Run[]; lakes: Lake[]; bridges: Bridge[]; shores: { lake: Lake; from: number; to: number }[]; made: Partial<Record<Part, THREE.Object3D[]>> };
  type Part = "water" | "bank" | "ditch" | "plants";
  const grid = (size: number) => { const all = new Map<string, Cell>(); return { all, at: (x: number, z: number) => { const i = Math.floor(x / size), j = Math.floor(z / size), k = `${i},${j}`; let c = all.get(k); if (!c) all.set(k, (c = { x: (i + 0.5) * size, z: (j + 0.5) * size, runs: [], ditches: [], lakes: [], bridges: [], shores: [], made: {} })); return c; } }; };
  const wide = grid(WIDE), close = grid(CLOSE);
  const cutUp = (stream: Stream, cells: ReturnType<typeof grid>, list: "runs" | "ditches") => { const { cuts } = stream; for (let i = 0; i + 1 < cuts.length; ) { const at = (k: number) => cells.at((cuts[k].x + cuts[k + 1].x) / 2, (cuts[k].z + cuts[k + 1].z) / 2), c = at(i); let to = i + 1; while (to + 1 < cuts.length && at(to) === c) to++; c[list].push({ stream, from: i, to }); i = to; } };
  for (const s of water.streams) { if (s.kind) cutUp(s, wide, "runs"); cutUp(s, close, s.kind ? "runs" : "ditches"); }
  for (const l of water.lakes) {
    for (const cells of [wide, close]) cells.at((l.box[0] + l.box[2]) / 2, (l.box[1] + l.box[3]) / 2).lakes.push(l);
    for (let i = 0; i < l.shore.length; ) { const c = close.at(...l.shore[i]); let to = i + 1; while (to < l.shore.length && close.at(...l.shore[to]) === c) to++; c.shores.push({ lake: l, from: i, to }); i = to; }
  }
  for (const b of water.bridges) for (const cells of [wide, close]) cells.at(b.x, b.z).bridges.push(b);

  const stencil = (ref: number, func: THREE.StencilFunc, pass: THREE.StencilOp, mask = 0xff) => ({ stencilWrite: true, stencilRef: ref, stencilFunc: func, stencilZPass: pass, stencilFuncMask: mask });
  const hole = (lift: number, more: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({ vertexShader: holeVertex, fragmentShader: holeFragment, uniforms: { uLift: { value: lift } }, colorWrite: false, depthWrite: false, side: THREE.DoubleSide, ...more });
  const skin = { ...uniforms, uTime: time };
  // Laid over what is there. The picture itself stays solid, or the page would shine through the water.
  const sheer = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
  const materials = {
    mark: hole(2.5, stencil(2, THREE.AlwaysStencilFunc, THREE.ReplaceStencilOp)),
    keep: hole(4, stencil(0, THREE.AlwaysStencilFunc, THREE.ReplaceStencilOp)),
    far: hole(0, { ...stencil(2, THREE.EqualStencilFunc, THREE.KeepStencilOp), defines: { FAR: 1 }, depthWrite: true, depthFunc: THREE.AlwaysDepth }),
    solid: new THREE.ShaderMaterial({ defines, vertexShader: solidVertex, fragmentShader: solidFragment, uniforms: skin, side: THREE.DoubleSide, ...stencil(2, THREE.EqualStencilFunc, THREE.KeepStencilOp) }),
    rail: new THREE.ShaderMaterial({ defines, vertexShader: solidVertex, fragmentShader: solidFragment, uniforms: skin, side: THREE.DoubleSide }),
    // The surface marks itself with a 3, where trees can be mirrored.
    surface: new THREE.ShaderMaterial({ defines, vertexShader: surfaceVertex, fragmentShader: surfaceFragment, uniforms: skin, side: THREE.DoubleSide, ...sheer, ...stencil(3, THREE.EqualStencilFunc, THREE.ReplaceStencilOp, 2) }),
    mirror: new THREE.ShaderMaterial({ vertexShader: mirrorVertex, fragmentShader: mirrorFragment, uniforms: skin, side: THREE.DoubleSide, depthTest: false, depthWrite: false, ...sheer, ...stencil(3, THREE.EqualStencilFunc, THREE.KeepStencilOp) }),
    plant: new THREE.ShaderMaterial({ defines, vertexShader: plantVertex, fragmentShader: plantFragment, uniforms: { ...skin, uReach: { value: FAR.plants[phone] } }, side: THREE.DoubleSide }),
  };
  let bank: THREE.ShaderMaterial | null = null;
  const bankOf = () => (bank ??= (() => { const p = paint(); return new THREE.ShaderMaterial({ defines: { ...p.defines, BANK: 1 }, vertexShader: terrainVertex, fragmentShader: terrainFragment, uniforms: p.uniforms, side: THREE.DoubleSide, ...stencil(2, THREE.EqualStencilFunc, THREE.KeepStencilOp) }); })());
  const owned: { dispose: () => void }[] = Object.values(materials);
  const show = (geometry: THREE.BufferGeometry | null, material: THREE.ShaderMaterial, order: number) => {
    if (!geometry) return [];
    const m = new THREE.Mesh(geometry, material);
    m.renderOrder = ORDER + order;
    m.matrixAutoUpdate = false;
    group.add(m);
    owned.push(geometry);
    return [m];
  };
  const opened = () => shape({ position: 3 }), bare = () => shape({ position: 3, aWet: 1 });
  const lay = (runs: Run[], lakes: Lake[], bridges: Bridge[]) => {
    const mark = opened(), keep = opened(), surface = shape(SURFACE);
    for (const { stream, from, to } of runs) { openStream(mark, land, stream.cuts, from, to); fillStream(surface, land, stream, from, to); }
    for (const l of lakes) { openLake(mark, land, l, own); closeIslands(keep, land, l); fillLake(surface, land, l); }
    for (const b of bridges) closeBridge(keep, land, b);
    const opening = mark.done();
    return [...show(opening, materials.mark, 0.1), ...show(keep.done(), materials.keep, 0.2), ...show(opening, materials.far, 0.3), ...show(surface.done(), materials.surface, 0.6)];
  };
  const line = (runs: Run[], lakes: Lake[], bridges: Bridge[]) => {
    const bed = bare(), solid = shape(SOLID), rail = shape(SOLID);
    for (const { stream, from, to } of runs) { digStream(bed, land, ground, stream, from, to); if (!from) mouth(solid, land, stream, 0); if (to === stream.cuts.length - 1) mouth(solid, land, stream, 1); }
    for (const l of lakes) digLake(bed, land, ground, l);
    for (const b of bridges) build(solid, rail, land, b, levelAt(b));
    return [...show(bed.done(true), bankOf(), 0.4), ...show(solid.done(), materials.solid, 0.5), ...show(rail.done(), materials.rail, 5)];
  };
  /** The height of the water under a bridge. */
  const levelAt = (b: Bridge) => {
    const lake = water.lakes.find((l) => b.x > l.box[0] && b.x < l.box[2] && b.z > l.box[1] && b.z < l.box[3] && holds(l.top, b.x, b.z));
    if (lake) return lake.level;
    let best = Infinity, level = land(b.x, b.z) - 1;
    for (const { stream } of close.at(b.x, b.z).runs) for (const c of stream.cuts) { const d = Math.hypot(c.x - b.x, c.z - b.z); if (d < best) [best, level] = [d, c.level]; }
    return level;
  };
  let seeds: ReturnType<typeof growth> | null = null;
  const plant = (c: Cell) => {
    if (!seeds) { seeds = growth(); owned.push(...Object.values(seeds)); }
    const sown = sow(ground, c.shores, c.runs, over, small);
    return (Object.keys(sown) as Growth[]).flatMap((what) => {
      const { spots, kinds, colors } = sown[what];
      if (!spots.length) return [];
      const g = new THREE.InstancedBufferGeometry(), s = seeds![what];
      g.setIndex(s.index);
      for (const n of ["position", "normal"]) g.setAttribute(n, s.attributes[n]);
      g.setAttribute("aSpot", new THREE.InstancedBufferAttribute(new Float32Array(spots), 4));
      g.setAttribute("aKind", new THREE.InstancedBufferAttribute(new Float32Array(kinds), 4));
      g.setAttribute("aColor", new THREE.InstancedBufferAttribute(new Float32Array(colors), 3));
      g.instanceCount = spots.length / 4;
      const [m] = show(g, materials.plant, 5.5);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(c.x, land(c.x, c.z), c.z), CLOSE * 0.85);
      return [m];
    });
  };

  /** What each square can show, how it is made, and from how far away. */
  type Piece = { c: Cell; part: Part; size: number; reach: number; make: () => THREE.Object3D[] };
  const parts: Piece[] = [...wide.all.values()].map((c) => ({ c, part: "water" as Part, size: WIDE, reach: Infinity, make: () => lay(c.runs, c.lakes, c.bridges) })), size = CLOSE;
  for (const c of close.all.values()) parts.push(
    ...(c.runs.length || c.lakes.length || c.bridges.length ? [{ c, part: "bank" as const, size, reach: FAR.bank[phone], make: () => line(c.runs, c.lakes, c.bridges) }] : []),
    ...(c.ditches.length ? [{ c, part: "ditch" as const, size, reach: FAR.ditch[phone], make: () => [...lay(c.ditches, [], []), ...line(c.ditches, [], [])] }] : []),
    ...(c.shores.length || c.runs.length ? [{ c, part: "plants" as const, size, reach: FAR.plants[phone], make: () => plant(c) }] : []),
  );
  let mirrored = false, growing = false, first = true;
  return {
    group, ground, water,
    /** Shows what is near enough. What is missing is made nearest first, a little in each picture. */
    follow(eye: THREE.Vector3) {
      const missing: { away: number; make: () => void }[] = [];
      for (const { c, part, size, reach, make } of parts) {
        const away = Math.hypot(Math.max(0, Math.abs(eye.x - c.x) - size / 2), Math.max(0, Math.abs(eye.z - c.z) - size / 2), Math.max(0, eye.y - land(c.x, c.z))), on = away < reach;
        if (on && !c.made[part]) missing.push({ away, make: () => (c.made[part] = make()) });
        else for (const m of c.made[part] ?? []) m.visible = on;
      }
      missing.sort((a, b) => a.away - b.away);
      const start = performance.now(), may = first ? START : PAUSE;
      let n = 0;
      while (n < missing.length && (n === 0 || performance.now() - start < may)) missing[n++].make();
      growing = n < missing.length;
      first = false;
    },
    /** Whether something close by is still to be made. */
    growing: () => growing,
    /** Mirrors the trees on the shores, once they have loaded: east and north in half meters, and their height in decimeters. */
    mirror(trees: Int16Array) {
      if (mirrored) return;
      mirrored = true;
      const cells = new Map<string, number[]>(), ROOM = 13;
      const lakes = water.lakes.filter((l) => l.size > 150), at = new Map<string, Lake[]>();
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
      const quad = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0);
      owned.push(quad);
      for (const [k, list] of cells) {
        const g = new THREE.InstancedBufferGeometry(), n = list.length / 6, tree = new Float32Array(n * 4), look = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) { tree.set(list.slice(i * 6, i * 6 + 4), i * 4); look.set(list.slice(i * 6 + 4, i * 6 + 6), i * 2); }
        g.setIndex(quad.index); g.setAttribute("position", quad.attributes.position);
        g.setAttribute("aTree", new THREE.InstancedBufferAttribute(tree, 4)); g.setAttribute("aLook", new THREE.InstancedBufferAttribute(look, 2));
        g.instanceCount = n;
        show(g, materials.mirror, 0.7);
        const [i, j] = k.split(",").map(Number), x = (i + 0.5) * WIDE, z = (j + 0.5) * WIDE;
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, land(x, z), z), WIDE * 0.8);
      }
    },
    dispose() { for (const o of owned) o.dispose(); bank?.dispose(); group.clear(); },
  };
}
export type WaterView = ReturnType<typeof buildWater>;
