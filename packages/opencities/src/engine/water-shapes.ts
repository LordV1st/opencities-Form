import type { Ground, Hills } from "./hills.ts";

/** What `npm run water` writes. Places are decimeters east and north of the center, heights centimeters above the map's zero. Each row is the change from the one before it. */
export type WaterFile = {
  /** How many heights the map's ground had along one side when this was made. */
  across: number;
  /** Corners of the ground that lie in a bed or a lake, with the height they should have: how many corners further, then decimeters. */
  fill: number[];
  /** Open stretches of streams, downhill. `kind` is 0 for a ditch, 1 for a stream and 2 for a river. `ends` says how each end looks: 0 runs out, 1 comes from a pipe, 2 joins other water or a pipe that a landmark draws. Each cut is a place, the water's height, half its width to the left and right, and how far the banks reach on both sides. Where walls stand on both sides of the last cuts, `feet` holds for each of them how high the left and the right bank end, in centimeters. */
  streams: { name?: string; kind: number; ends: number[]; cuts: number[]; feet?: [left: number, right: number][] }[];
  /** Ponds and lakes: the shore, and from each of its points the way to the top of the bank. */
  lakes: { id: string; name?: string; basin?: true; level: number; color?: number[]; shore: number[]; islands?: number[][] }[];
  /** What carries the ground over the water: a place, a compass-free angle in degrees, half the width, how far it reaches back and ahead, and what it is: 0 a road, 1 a footbridge, 2 a wooden one, 3 a dam, 4 a road whose railings a landmark draws. */
  bridges: number[][];
};
/** A cross section of a stream in meters, east and south of the center. `nx` and `nz` point to its left. */
export type Cut = { x: number; z: number; level: number; wl: number; wr: number; tl: number; tr: number; nx: number; nz: number; /** How far along the stream. */ s: number; /** How high the left and the right bank end, at the foot of a wall. Without a wall they end at the ground. */ hl?: number; hr?: number };
export type Stream = { name?: string; kind: number; ends: number[]; cuts: Cut[] };
export type Spot = [x: number, z: number];
export type Lake = { id: string; name?: string; basin: boolean; level: number; color: number[] | null; shore: Spot[]; top: Spot[]; islands: Spot[][]; box: [number, number, number, number]; size: number };
export type Bridge = { x: number; z: number; /** Along the road. */ ux: number; uz: number; half: number; back: number; ahead: number; kind: number };
export type Water = { streams: Stream[]; lakes: Lake[]; bridges: Bridge[] };

/** The longest piece between two cross sections, so the banks follow the ground. */
const PIECE = 6;
/** How deep the bed lies below the water, by kind of stream, in meters. */
export const DEEP = [0.16, 0.32, 0.7];
/** How fast a lake gets deeper on each meter from the shore, and how deep it gets, in meters. A laser doesn't reach the bottom, so these are typical. */
export const LAKE = { slope: 0.35, deep: 1.1 };
/** What the numbers of a stream's cut in the file are counted in, for each meter: decimeters, and centimeters for the height. */
export const UNITS = [10, 10, 100, 10, 10, 10, 10];
/** The lowest a lake lies below its bank, in meters. */
const FREE = 0.18;

/** Rows of numbers, from a list in which each row is the change from the one before it. */
export const undo = (flat: number[], units: number[]): number[][] => { const at = units.map(() => 0), out: number[][] = []; for (let i = 0; i + units.length <= flat.length; i += units.length) out.push(units.map((u, k) => (at[k] += flat[i + k]) / u)); return out; };
export const boxOf = (ring: Spot[]): [number, number, number, number] => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of ring) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
export const holds = (ring: Spot[], x: number, z: number) => { let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, az] = ring[i], [bx, bz] = ring[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) is = !is; } return is; };
/** How far a spot is from an outline. */
export const beside = (ring: Spot[], x: number, z: number) => {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j], dx = ring[i][0] - ax, dz = ring[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), ex = ax + dx * t - x, ez = az + dz * t - z;
    best = Math.min(best, ex * ex + ez * ez);
  }
  return Math.sqrt(best);
};

/** The ground without the holes that coarse heights have where a corner lies in a bed. */
export function mended<T extends Hills | undefined>(hills: T, file: Pick<WaterFile, "across" | "fill">): T {
  if (!hills || hills.across !== file.across || !file.fill.length) return hills;
  const steps = hills.steps.slice();
  // Each height is the change from the one before it, so a new height also changes the next step.
  for (let i = 0, k = 0, at = -1, sum = 0; i < file.fill.length; i += 2) {
    k += file.fill[i];
    while (at < k) sum += hills.steps[++at];
    const more = file.fill[i + 1] - sum;
    steps[k] += more;
    if (k + 1 < steps.length) steps[k + 1] -= more;
  }
  return { ...hills, steps };
}

/** Turns the file into meters. `land` is the mended ground, which the water always stays below. */
export function readWater(file: WaterFile, land: Ground): Water {
  const streams = file.streams.map(({ name, kind, ends, cuts, feet }): Stream => {
    const rows = undo(cuts, UNITS), line: Cut[] = [];
    feet?.forEach((f, i) => rows[rows.length - feet.length + i].push(f[0] / 100, f[1] / 100));
    rows.forEach((r, i) => {
      const put = (v: number[]) => line.push({ x: v[0], z: -v[1], level: v[2], wl: v[3], wr: v[4], tl: v[5], tr: v[6], nx: 0, nz: 0, s: 0, ...(v.length > 7 && { hl: v[7], hr: v[8] }) });
      if (i) { const p = rows[i - 1], n = Math.ceil(Math.hypot(r[0] - p[0], r[1] - p[1]) / PIECE); for (let k = 1; k < n; k++) put(p.map((v, j) => v + ((r[j] - v) * k) / n)); }
      put(r);
    });
    line.forEach((c, i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      c.nx = (b.z - a.z) / l; c.nz = -(b.x - a.x) / l;
      c.s = i ? line[i - 1].s + Math.hypot(c.x - line[i - 1].x, c.z - line[i - 1].z) : 0;
      // The coarse ground can be lower than the real bank, and the water has to stay in its bed.
      c.level = Math.min(c.level, (c.hl ?? land(c.x + c.nx * c.tl, c.z + c.nz * c.tl)) - 0.12, (c.hr ?? land(c.x - c.nx * c.tr, c.z - c.nz * c.tr)) - 0.12);
    });
    // And it never flows uphill.
    for (let i = 1; i < line.length; i++) line[i].level = Math.min(line[i].level, line[i - 1].level);
    return { name, kind, ends, cuts: line };
  });
  const lakes = file.lakes.map(({ id, name, basin, level, color, shore, islands = [] }): Lake => {
    const rows = undo(shore, [10, 10, 10, 10]), ring = rows.map(([x, y]): Spot => [x, -y]), top = rows.map(([x, y, a, b]): Spot => [x + a, -y - b]);
    const high = top.map(([x, z]) => land(x, z)).sort((a, b) => a - b);
    const size = Math.abs(ring.reduce((s, [x, z], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * z; }, 0) / 2);
    return { id, name, basin: Boolean(basin), level: Math.min(level / 100, high[Math.floor(high.length * 0.08)] - FREE), color: color ?? null, shore: ring, top, islands: islands.map((r) => undo(r, [10, 10]).map(([x, y]): Spot => [x, -y])), box: boxOf(top), size };
  });
  const bridges = file.bridges.map(([x, y, turn, half, back, ahead, kind]): Bridge => ({ x: x / 10, z: -y / 10, ux: Math.cos((turn * Math.PI) / 180), uz: -Math.sin((turn * Math.PI) / 180), half: half / 10, back: back / 10, ahead: ahead / 10, kind }));
  return { streams, lakes, bridges };
}

/** What a cross section is made of, in the order of `sentWater`. */
const CUT = 10;
/** The water with its cross sections and shores as plain numbers. These reach another thread at once, and 80,000 small lists would take it longer than reading the file. */
export const sentWater = ({ streams, lakes, ...rest }: Water) => ({
  ...rest,
  streams: streams.map(({ cuts, ...s }) => ({ ...s, /** Only few cuts have walls. */ feet: cuts.flatMap(({ hl, hr }, i) => (hl === undefined || hr === undefined ? [] : [{ i, hl, hr }])), cuts: Float64Array.from(cuts.flatMap(({ x, z, level, wl, wr, tl, tr, nx, nz, s: along }) => [x, z, level, wl, wr, tl, tr, nx, nz, along])) })),
  lakes: lakes.map(({ shore, top, islands, ...l }) => ({ ...l, rings: [shore, top, ...islands].map((r) => Float64Array.from(r.flat())) })),
});
/** The water as it was before `sentWater`. */
export const waterFrom = ({ streams, lakes, ...rest }: ReturnType<typeof sentWater>): Water => ({
  ...rest,
  streams: streams.map(({ cuts: n, feet, ...s }) => {
    const cuts = Array.from({ length: n.length / CUT }, (_, i): Cut => { const k = i * CUT; return { x: n[k], z: n[k + 1], level: n[k + 2], wl: n[k + 3], wr: n[k + 4], tl: n[k + 5], tr: n[k + 6], nx: n[k + 7], nz: n[k + 8], s: n[k + 9] }; });
    for (const { i, ...foot } of feet) Object.assign(cuts[i], foot);
    return { ...s, cuts };
  }),
  lakes: lakes.map(({ rings, ...l }) => { const [shore, top, ...islands] = rings.map((n) => Array.from({ length: n.length / 2 }, (_, i): Spot => [n[i * 2], n[i * 2 + 1]])); return { ...l, shore, top, islands }; }),
});

/** How high the ground is beside the middle of a stream: the bed, the slope and the bank. `d` counts to the left. */
export function profile(kind: number, level: number, wide: number, top: number, high: number, d: number) {
  if (d <= wide) return level - DEEP[kind] * (1 - (d / wide) ** 2);
  const t = Math.min(1, (d - wide) / Math.max(0.05, top - wide));
  // Steep at the water, and round where it meets the field.
  return level + (high - level) * (t * (1.45 - 0.45 * t));
}

/** The ground with beds and lakes in it, for trees, people and houses. */
export function dug(land: Ground, { streams, lakes, bridges }: Water): Ground {
  const CELL = 16, cells = new Map<number, (() => number)[]>(), key = (i: number, j: number) => (i + 2048) * 4096 + j + 2048;
  let px = 0, pz = 0;
  const put = (a: number, b: number, c: number, d: number, on: () => number) => { for (let i = Math.floor(a / CELL); i <= Math.floor(c / CELL); i++) for (let j = Math.floor(b / CELL); j <= Math.floor(d / CELL); j++) { const l = cells.get(key(i, j)); if (l) l.push(on); else cells.set(key(i, j), [on]); } };
  // Bridges come first: whoever stands on one is not in the water.
  const over = new Map<number, Bridge[]>();
  for (const b of bridges) { const r = Math.max(b.back, b.ahead) + b.half; for (let i = Math.floor((b.x - r) / CELL); i <= Math.floor((b.x + r) / CELL); i++) for (let j = Math.floor((b.z - r) / CELL); j <= Math.floor((b.z + r) / CELL); j++) { const l = over.get(key(i, j)); if (l) l.push(b); else over.set(key(i, j), [b]); } }
  for (const { kind, cuts } of streams) for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1], dx = b.x - a.x, dz = b.z - a.z, long = dx * dx + dz * dz || 1, r = Math.max(a.tl, a.tr, b.tl, b.tr);
    put(Math.min(a.x, b.x) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.z, b.z) + r, () => {
      const t = ((px - a.x) * dx + (pz - a.z) * dz) / long;
      if (t < (i ? -0.12 : 0) || t > (i + 2 < cuts.length ? 1.12 : 1)) return Infinity;
      const u = Math.max(0, Math.min(1, t)), mix = (p: number, q: number) => p + (q - p) * u, d = (px - a.x - dx * u) * mix(a.nx, b.nx) + (pz - a.z - dz * u) * mix(a.nz, b.nz), left = d >= 0, top = left ? mix(a.tl, b.tl) : mix(a.tr, b.tr);
      if (Math.abs(d) >= top) return Infinity;
      const high = land(px, pz);
      return profile(kind, mix(a.level, b.level), left ? mix(a.wl, b.wl) : mix(a.wr, b.wr), top, left ? mix(a.hl ?? high, b.hl ?? high) : mix(a.hr ?? high, b.hr ?? high), Math.abs(d));
    });
  }
  for (const l of lakes) put(...l.box, () => {
    if (px < l.box[0] || pz < l.box[1] || px > l.box[2] || pz > l.box[3] || !holds(l.top, px, pz)) return Infinity;
    const out = l.islands.find((r) => holds(r, px, pz));
    if (out) { const d = beside(out, px, pz); return d > ISLE ? Infinity : l.level + (Math.max(land(px, pz), l.level + FREE) - l.level) * (d / ISLE); }
    if (holds(l.shore, px, pz)) return l.level - Math.min(LAKE.deep, LAKE.slope * beside(l.shore, px, pz));
    const down = beside(l.shore, px, pz), up = beside(l.top, px, pz), t = down / (down + up || 1);
    return l.level + (Math.max(land(px, pz), l.level) - l.level) * (t * (1.45 - 0.45 * t));
  });
  const ground: Ground = (x, z) => {
    const plain = land(x, z), k = key(Math.floor(x / CELL), Math.floor(z / CELL)), l = cells.get(k);
    if (!l) return plain;
    for (const b of over.get(k) ?? []) if (onBridge(b, x, z)) return plain;
    px = x; pz = z;
    let low = plain;
    for (const on of l) low = Math.min(low, on());
    return low;
  };
  return Object.assign(ground, {
    wet: (west: number, north: number, east: number, south: number) => {
      for (let i = Math.floor(west / CELL) - 1; i <= Math.floor(east / CELL) + 1; i++) for (let j = Math.floor(north / CELL) - 1; j <= Math.floor(south / CELL) + 1; j++) if (cells.has(key(i, j))) return true;
      return false;
    },
  });
}
/** How wide the bank of an island is, in meters. */
export const ISLE = 1.3;
export const onBridge = (b: Bridge, x: number, z: number, room = 0) => { const dx = x - b.x, dz = z - b.z, along = dx * b.ux + dz * b.uz; return along > -b.back - room && along < b.ahead + room && Math.abs(dz * b.ux - dx * b.uz) < b.half + room; };

/** Cuts an outline into squares of a grid that starts at `from`, each with its own corners, so the inside of a lake has points too. `halves` cuts each square once more, along the line the ground is folded on, and `cuts` says how often one is cut in half on each side before that, by its place from the west and the north. */
export function squared(ring: Spot[], size: number, from = 0, halves = false, cuts?: (i: number, j: number) => number): Spot[][] {
  const [a, b, c, d] = boxOf(ring), out: Spot[][] = [];
  /** Keeps what lies where `side` isn't negative. */
  const clip = (poly: Spot[], side: (p: Spot) => number) => {
    const kept: Spot[] = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], u = side(p), v = side(q);
      if (u >= 0) kept.push(p);
      if ((u < 0) !== (v < 0)) { const t = u / (u - v); kept.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    return kept;
  };
  const lay = (piece: Spot[], x: number, z: number, wide: number, deep: number) => {
    if (piece.length < 3) return;
    if (deep) {
      const half = wide / 2, east = x + half, south = z + half;
      for (const [row, top] of [[clip(piece, ([, v]) => south - v), z], [clip(piece, ([, v]) => v - south), south]] as const) { lay(clip(row, ([u]) => east - u), x, top, half, deep - 1); lay(clip(row, ([u]) => u - east), east, top, half, deep - 1); }
      return;
    }
    const fold = ([u, v]: Spot) => u - x + v - z - wide;
    for (const part of halves ? [clip(piece, fold), clip(piece, (p) => -fold(p))] : [piece]) if (part.length > 2) out.push(part);
  };
  const first = (v: number) => from + Math.floor((v - from) / size) * size;
  for (let x = first(a); x < c; x += size) {
    const strip = clip(clip(ring, ([u]) => u - x), ([u]) => x + size - u);
    if (strip.length < 3) continue;
    for (let z = first(b); z < d; z += size) lay(clip(clip(strip, ([, v]) => v - z), ([, v]) => z + size - v), x, z, size, cuts?.(Math.round((x - from) / size), Math.round((z - from) / size)) ?? 0);
  }
  return out;
}
/** Gives a spot the number that `add` gave it before, so that squares which touch share their corners. `parts` says into how many parts a meter is cut to tell two spots apart. */
export function shared(add: (x: number, z: number) => number, parts = 100) {
  const known = new Map<number, number>();
  return ([x, z]: Spot) => { const key = Math.round(x * parts) * 1e8 + Math.round(z * parts); let at = known.get(key); if (at === undefined) known.set(key, (at = add(x, z))); return at; };
}
