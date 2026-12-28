import * as THREE from "three";
import { chanceOf, seedOf } from "./chance.ts";
import { type Inscription, PLATE } from "./stone-plates.ts";

/**
 * Small memorial stones and the paving around them, in millimeters from the middle of a group, to the right and toward the reader. A group is as someone sees it who stands in front of the house and reads.
 * Everything here works without a browser.
 */
type Rect = [left: number, top: number, right: number, bottom: number];
/** What fills the joints between stones. */
export type Joint = "sand" | "moss" | "mortar" | "soil";
/** What a paving stone is made of. */
export type Paved = "clinker" | "concrete" | "cobble" | "granite" | "sandstone" | "asphalt";
export type StoneGroup = {
  at: [lat: number, lon: number]; /** The direction of the compass that someone looks in who reads the stones. */ facing: number;
  /** The color of the brass, and how much of it has tarnished, from 0 to 1. */
  brass: string; patina: number;
  stones: (Inscription & { id: string; at: [x: number, y: number] })[];
  /** What was set together with the stones: the hole for it in the paving, where that is larger than the stones, and each cobble in it with its middle, width, height and sometimes its own color. */
  set: { hole?: Rect; joint: Joint; cobbles?: { kind: Paved; tones: string[]; stones: [x: number, y: number, wide: number, high: number, tone?: string][] } };
  /** The paving around it. With `until` it ends there, and the next one goes on. */
  paving: { kind: Paved; pattern: "half" | "upright" | "herringbone" | "mixed" | "setts" | "none"; /** Of one paving stone. Without a pattern there are none. */ size?: [long: number, wide: number]; tones: string[]; joint?: Joint; until?: number }[];
  /** How far the paving is drawn to each side of the middle, in millimeters, where less than usual has room. */
  reach?: readonly [number, number];
  /** Small plants in the joints, with how far they reach in centimeters. */
  weeds?: [x: number, y: number, size: number][];
};

/** What the shader knows each surface by. */
export const KIND: Record<Paved | Joint | "leaf" | "brass", number> = { clinker: 0, concrete: 1, cobble: 2, granite: 3, sandstone: 4, sand: 5, moss: 6, mortar: 7, soil: 8, asphalt: 9, leaf: 10, brass: 11 };
/** How far the paving usually reaches to each side of the middle, in millimeters. */
export const REACH = [1250, 950] as const;
/** The thinnest piece of a cut paving stone that is worth laying. */
const SLIVER = 22;
/** How far below the top of the stones each filling lies. */
const BELOW: Record<Joint, number> = { sand: 7, moss: 5, mortar: 3, soil: 6 };

/** What is left of a rectangle outside of another one: up to four pieces, or itself when they don't touch. */
export function besides([l, t, r, b]: Rect, [hl, ht, hr, hb]: Rect): Rect[] {
  if (r <= hl || l >= hr || b <= ht || t >= hb) return [[l, t, r, b]];
  const high = Math.max(t, ht), low = Math.min(b, hb);
  return ([[l, t, r, ht], [l, hb, r, b], [l, high, hl, low], [hr, high, r, low]] as Rect[]).filter(([a, c, d, e]) => d - a >= SLIVER && e - c >= SLIVER);
}

/** Lays the paving in one pattern over an area, starting at the hole so that the joints meet it. Gives the stones without what the hole takes away. */
export function lay({ pattern, size: [long, wide] = [0, 0] }: StoneGroup["paving"][number], [l, t, r, b]: Rect, start: [x: number, y: number], holes: Rect[], chance: () => number): Rect[] {
  const out: Rect[] = [], [x0, y0] = start, put = (a: number, c: number, w: number, h: number) => { if (a < r && a + w > l && c < b && c + h > t) out.push([Math.max(a, l), Math.max(c, t), Math.min(a + w, r), Math.min(c + h, b)]); };
  if (pattern === "none") put(l, t, r - l, b - t);
  if (pattern === "half") for (let j = Math.floor((t - y0) / wide); y0 + j * wide < b; j++) for (let i = Math.floor((l - x0) / long) - 1; x0 + i * long < r; i++) put(x0 + (i + (j & 1) / 2) * long, y0 + j * wide, long, wide);
  if (pattern === "upright") for (let i = Math.floor((l - x0) / wide); x0 + i * wide < r; i++) for (let j = Math.floor((t - y0) / long) - 1; y0 + j * long < b; j++) put(x0 + i * wide, y0 + (j + (i & 1) / 2) * long, wide, long);
  if (pattern === "herringbone") for (let i = Math.floor((l - x0) / wide) - 2; x0 + i * wide < r; i++) for (let j = Math.floor((t - y0) / wide) - 2; y0 + j * wide < b; j++) {
    const k = (((i - j) % 4) + 4) % 4;
    if (k === 0) put(x0 + i * wide, y0 + j * wide, wide * 2, wide);
    if (k === 3) put(x0 + i * wide, y0 + j * wide, wide, wide * 2);
  }
  if (pattern === "mixed" || pattern === "setts") for (let j = Math.floor((t - y0) / wide); y0 + j * wide < b; j++) for (let x = l - chance() * long; x < r;) { const w = long * (pattern === "mixed" ? [0.72, 1, 1.5][Math.floor(chance() * 3)] : 0.8 + chance() * 0.45); put(x, y0 + j * wide, w, wide); x += w; }
  return holes.reduce((all, hole) => all.flatMap((rect) => besides(rect, hole)), out).filter(([a, c, d, e]) => d - a >= SLIVER && e - c >= SLIVER);
}

/** Collects the corners and triangles of many small blocks. */
function heap() {
  const at: number[] = [], out: number[] = [], tone: number[] = [], made: number[] = [], uv: number[] = [], index: number[] = [], late: number[] = [], color = new THREE.Color();
  return {
    index, /** Triangles that are drawn last. */ late,
    /** Adds a corner in millimeters, with the direction its surface faces. */
    corner(x: number, y: number, z: number, [a, b, c]: readonly number[], hue: THREE.Color, kind: number, seed: number, u = 0, v = 0) { at.push(x / 1000, y / 1000, z / 1000); out.push(a, b, c); tone.push(hue.r, hue.g, hue.b); made.push(kind, seed); uv.push(u, v); return at.length / 3 - 1; },
    hue: (of: string) => color.setStyle(of, THREE.LinearSRGBColorSpace).clone(),
    shape() {
      const g = new THREE.BufferGeometry();
      for (const [name, list, n] of [["position", at, 3], ["normal", out, 3], ["aTone", tone, 3], ["aMade", made, 2], ["uv", uv, 2]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      return g.setIndex(index.concat(late));
    },
  };
}
type Heap = ReturnType<typeof heap>;
type Block = {
  x: number; y: number; wide: number; high: number; /** How far its corners and its upper edges are rounded, in millimeters. */ corner: number; edge: number;
  /** How far its middle stands above its edges, how far its outline wanders, and how deep it goes. */
  crown?: number; wild?: number; deep?: number; top?: number; turn?: number; lean?: [number, number]; kind: number; tone: string; seed: number; /** Its place in the texture, from 0 to 1. */ sheet?: [u: number, v: number, wide: number];
  /** Points around each corner and along each side, and steps over the edge. */ fine?: [round: number, along: number, over: number];
};
/** One stone: rounded corners, a rounded edge and a slightly raised middle. A split one has an outline that wanders in and out. */
function block(to: Heap, { x, y, wide, high, corner, edge, crown = 0, wild = 0, deep = 16, top = 0, turn = 0, lean = [0, 0], kind, tone, seed, sheet, fine: [round, along, over] = [3, 0, 3] }: Block) {
  const chance = chanceOf(seed * 9973 + 17), hue = to.hue(tone).multiplyScalar(0.9 + 0.2 * chance()), r = Math.min(corner, wide / 2, high / 2), [w, h] = [wide / 2 - r, high / 2 - r], cos = Math.cos(turn), sin = Math.sin(turn);
  const around: [x: number, y: number, nx: number, ny: number][] = [];
  for (let k = 0; k < 4; k++) {
    const [[cx, cy], [ox, oy]] = [k, k + 1].map((c) => [[w, h], [-w, h], [-w, -h], [w, -h]][c % 4]), [sx, sy] = [[0, 1], [-1, 0], [0, -1], [1, 0]][k];
    for (let i = 0; i <= round; i++) { const a = ((k + i / round) * Math.PI) / 2, [nx, ny] = [Math.cos(a), Math.sin(a)]; around.push([cx + nx * r, cy + ny * r, nx, ny]); }
    for (let i = 1; i <= along; i++) { const t = i / (along + 1); around.push([cx + (ox - cx) * t + sx * r, cy + (oy - cy) * t + sy * r, sx, sy]); }
  }
  const waves = [2, 3, 5, 8].map((n) => [n, chance() * 7, (0.35 + 0.65 * chance()) / Math.sqrt(n)]), off = around.map(([px, py]) => { const a = Math.atan2(py, px); return wild ? wild * (waves.reduce((sum, [n, from, much]) => sum + much * Math.sin(n * a + from), 0) - 0.5) * 0.8 : 0; });
  const put = (px: number, py: number, up: number, [nx, ny, nz]: number[]) => to.corner(x + px * cos - py * sin, top + up + px * lean[0] + py * lean[1], y + px * sin + py * cos, [nx * cos - nz * sin, ny, nx * sin + nz * cos], hue, kind, seed, ...(sheet ? [sheet[0] + (px / wide + 0.5) * sheet[2], sheet[1] + (py / high + 0.5) * sheet[2]] : []));
  const rings = [around.map(([px, py, nx, ny], i) => put(px + nx * off[i], py + ny * off[i], -deep, [nx, 0, ny]))], n = around.length;
  // Each ring lies further in and higher up on the rounded edge, and the last ones on the raised middle.
  for (let k = 0; k <= over; k++) { const a = (k / over) * (Math.PI / 2), c = Math.cos(a), s = Math.sin(a); rings.push(around.map(([px, py, nx, ny], i) => put(px + nx * (off[i] - edge * (1 - c)), py + ny * (off[i] - edge * (1 - c)), -edge * (1 - s), [nx * c, s, ny * c]))); }
  if (crown) rings.push(around.map(([px, py, nx, ny], i) => { const t = 0.6, [ax, ay] = [(px + nx * (off[i] - edge)) * t, (py + ny * (off[i] - edge)) * t], m = Math.hypot(ax, ay), rise = (crown * 2 * t) / Math.max(1, m / t), l = Math.hypot(rise, 1); return put(ax, ay, crown * (1 - t * t), [(rise * ax) / m / l, 1 / l, (rise * ay) / m / l]); }));
  const middle = put(0, 0, crown, [0, 1, 0]);
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; to.index.push(rings[k][i], rings[k + 1][i], rings[k][j], rings[k][j], rings[k + 1][i], rings[k + 1][j]); }
  const last = rings[rings.length - 1];
  for (let i = 0; i < n; i++) to.index.push(last[i], middle, last[(i + 1) % n]);
}
/** A flat piece of joint filling. It is drawn after the stones, because they cover most of it, and what is covered costs nothing then. */
function bed(to: Heap, [l, t, r, b]: Rect, up: number, kind: number) {
  const hue = to.hue("#ffffff"), [p, q, s, u] = ([[l, t], [r, t], [r, b], [l, b]] as const).map(([x, y]) => to.corner(x, up, y, [0, 1, 0], hue, kind, 0));
  to.late.push(p, u, q, q, u, s);
}
/** A tuft of grass or a small weed: blades that bend outward. */
function tuft(to: Heap, x: number, y: number, size: number) {
  const chance = chanceOf(Math.round(x * 31 + y * 17) + 40009), many = 8 + Math.round(size * 1.6), hues = ["#5d7a3a", "#6f8c42", "#4c6832", "#839650"];
  for (let i = 0; i < many; i++) {
    const a = chance() * Math.PI * 2, long = size * (2.5 + 4.5 * chance()), wide = Math.min(2.2, 0.7 + size * 0.09) * (0.7 + 0.6 * chance()), rise = 0.35 + chance() * 0.75, hue = to.hue(hues[Math.floor(chance() * 4)]), sway = (chance() - 0.5) * 0.9, seed = chance();
    let last: number[] | null = null;
    for (const t of [0, 0.35, 0.7, 1]) {
      const out = long * t * (1 - 0.15 * t), up = long * rise * (t - 0.62 * t * t), w = wide * (t === 0 ? 0.6 : 1 - t) + 0.05, b = a + sway * t, [px, py] = [x + Math.cos(b) * out, y + Math.sin(b) * out];
      const pair: number[] = [-1, 1].map((k) => to.corner(px - Math.sin(b) * w * k, up - 4, py + Math.cos(b) * w * k, [Math.cos(b) * 0.4, 0.9, Math.sin(b) * 0.4], hue, KIND.leaf, seed));
      if (last) to.index.push(last[0], last[1], pair[0], pair[0], last[1], pair[1]);
      last = pair;
    }
  }
}

/** The brass plate of a stone, as part of the paving or on its own. */
const plate = (to: Heap, { at: [x, y], name }: { at: [number, number]; name: string[] }, sheet: [number, number, number], flat = false) => {
  const seed = seedOf(name.join()) % 997, chance = chanceOf(seed + 5), off = (much: number) => (flat ? 0 : (chance() - 0.5) * 2 * much);
  block(to, { x, y, wide: PLATE * 1000, high: PLATE * 1000, corner: 7.5, edge: 2.2, crown: 0.35, top: flat ? 0 : 1.4 + off(0.7), deep: flat ? 4 : 14, turn: off(0.014), lean: [off(0.008), off(0.008)], kind: KIND.brass, tone: "#ffffff", seed: seed / 997, sheet, fine: [6, 0, 5] });
};
/** The plate of one stone on its own, lying at 0 with its upper side. */
export function plateShape({ name }: Inscription) { const to = heap(); plate(to, { at: [0, 0], name }, [0, 0, 1], true); return to.shape(); }
/** Where each stone's plate is in a texture that is `across` plates wide. */
const sheetOf = (i: number, across: number): [number, number, number] => [(i % across) / across, Math.floor(i / across) / across, 1 / across];

/** Everything that lies on the ground at a group, in meters around its middle: x to the right, y up and z toward the reader. */
export function groundShape({ stones, set, paving, weeds = [], reach = REACH }: StoneGroup, across: number) {
  const to = heap(), chance = chanceOf(seedOf(stones[0].name.join())), any = <T>(list: readonly T[]) => list[Math.floor(chance() * list.length)], [w, h] = reach, half = (PLATE * 1000) / 2 + 4;
  const own = stones.map(({ at: [x, y] }): Rect => [x - half, y - half, x + half, y + half]), holes = set.hole ? [set.hole] : own;
  const start: [number, number] = [Math.min(...holes.map((r) => r[0])), Math.min(...holes.map((r) => r[1]))];
  let from = -h;
  for (const zone of paving) {
    const area: Rect = [-w, from, w, zone.until ?? h], loose = zone.pattern === "setts", { kind } = zone;
    from = area[3];
    if (zone.joint) bed(to, area, -BELOW[zone.joint], KIND[zone.joint]);
    for (const [l, t, r, b] of lay(zone, area, start, holes, chance)) {
      if (loose && Math.min(r - l, b - t) < 40) continue;
      const base = { x: (l + r) / 2, y: (t + b) / 2, wide: r - l, high: b - t, kind: KIND[kind], tone: any(zone.tones), seed: chance() };
      if (kind === "asphalt") block(to, { ...base, corner: 1, edge: 1, top: -0.5, fine: [1, 0, 1] });
      else if (loose) block(to, { ...base, wide: base.wide - 8, high: base.high - 8, corner: 16, edge: 11, crown: 2.5, wild: 4, top: (chance() - 0.5) * 3, fine: [2, 1, 2] });
      else block(to, { ...base, wide: base.wide - 5, high: base.high - 5, corner: 3, edge: kind === "clinker" ? 3 : 4, top: (chance() - 0.5) * 1.6, lean: [(chance() - 0.5) * 0.008, (chance() - 0.5) * 0.008] });
    }
  }
  // The filling of the hole lies a little higher than the joints around it, so both can overlap.
  for (const hole of holes) bed(to, hole, -BELOW[set.joint] + 0.6, KIND[set.joint]);
  for (const [x, y, wide, high, tone] of set.cobbles?.stones ?? []) {
    const { kind, tones } = set.cobbles!, pale = kind === "granite";
    block(to, { x, y, wide: wide + 2, high: high + 2, corner: pale ? 11 : 16, edge: pale ? 7 : 11, crown: pale ? 1.5 : 3, wild: 5, top: (chance() - 0.5) * 2.4, turn: (chance() - 0.5) * 0.1, kind: KIND[kind], tone: tone ?? any(tones), seed: chance(), fine: [4, 3, 4] });
  }
  stones.forEach((stone, i) => plate(to, stone, sheetOf(i, across)));
  for (const [x, y, size] of weeds) tuft(to, x, y, size);
  return to.shape();
}
