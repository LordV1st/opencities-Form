import * as THREE from "three";

/** What each piece of a vehicle is made of. The shader in vehicle-shaders.ts draws the rest. `paint` takes the color of each vehicle, and `coat` is the same with a color that never changes. */
export const MADE = { plain: 0, paint: 1, glass: 2, head: 3, tail: 4, rubber: 5, rim: 6, metal: 7, plate: 8, display: 9, amber: 10, seam: 11, hollow: 12, lens: 13, white: 14, open: 15, coat: 16 } as const;
/** [along, value] points of a smooth line, in rising order. */
export type Line = [at: number, value: number][];
/** A body that is described by its outlines, in meters. It drives toward +z, its left is +x, and the street is at y = 0. */
export type Form = {
  /** How high it is in the middle, from the back to the front. */
  top: Line;
  /** The height where the windows begin. */
  belt: Line;
  /** Half its width, from the back to the front. */
  half: Line;
  /** Its lower edge. */
  low: Line;
  /** How far forward the front reaches at each height, and how far back the back does. */
  nose: Line; tail: Line;
  /** How deep the front and the back curve around, and how square the corners are, where 2 is an ellipse. */
  round: { nose: [deep: number, power: number]; tail: [deep: number, power: number] };
  /** How much the windows lean inward for each meter up, how far the roof curves down to its edge, and how soft that edge is. */
  lean: number; crown: number; soft: number;
  /** How far the sides pull in toward the street. */
  tuck?: number;
  /** The middle of each axle, the radius of the wheels, how wide they are, and how much room is around them. */
  axles: number[]; wheel: number; tire: number; room?: number;
};
type Point = [x: number, y: number, z: number];

const { abs, cos, hypot, max, min, PI, sin, sign } = Math;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** The smaller of two numbers, with a soft change from one to the other. */
const soft = (a: number, b: number, k: number) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
/** A smooth line through points, without swinging past them. */
export const smooth = (points: Line) => {
  const n = points.length, slope = points.map((p, i) => {
    if (!i || i === n - 1) return 0;
    const before = (p[1] - points[i - 1][1]) / (p[0] - points[i - 1][0]), after = (points[i + 1][1] - p[1]) / (points[i + 1][0] - p[0]);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  if (n > 1) { slope[0] = (points[1][1] - points[0][1]) / (points[1][0] - points[0][0]); slope[n - 1] = (points[n - 1][1] - points[n - 2][1]) / (points[n - 1][0] - points[n - 2][0]); }
  return (x: number) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (x > points[i + 1][0]) i++;
    const [x0, y0] = points[i], [x1, y1] = points[i + 1], h = x1 - x0, t = (x - x0) / h, u = 1 - t;
    return y0 * (1 + 2 * t) * u * u + y1 * t * t * (3 - 2 * t) + h * t * u * (slope[i] * u - slope[i + 1] * t);
  };
};

/** The surface of a body, as half its width at every spot along it and every height. */
export function surface(f: Form) {
  const top = smooth(f.top), belt = smooth(f.belt), half = smooth(f.half), under = smooth(f.low), nose = smooth(f.nose), tail = smooth(f.tail), room = f.room ?? 0.06, arch = f.wheel + room, tuck = f.tuck ?? 0.07;
  const [noseDeep, nosePower] = f.round.nose, [tailDeep, tailPower] = f.round.tail;
  /** Above a wheel, the lower edge is a round arch. */
  const low = (z: number) => { let y = under(z); for (const a of f.axles) if (abs(z - a) < arch) y = max(y, f.wheel + Math.sqrt(arch * arch - (z - a) * (z - a)) * 0.98); return y; };
  const wide = (z: number, y: number) => {
    const w = half(z), b = min(belt(z), top(z)), lower = max(0, 0.62 - y) / 0.4;
    let side = soft(w - tuck * lower * lower - 0.02 * max(0, y - 0.62), w - 0.012 + f.lean * (b - y), 0.05);
    // A flared lip around each wheel.
    for (const a of f.axles) { const d = (hypot(y - f.wheel, z - a) - arch) / 0.05; if (abs(d) < 3 && y > f.wheel) side += 0.012 * Math.exp(-d * d); }
    const over = top(z) - y, roof = over <= 0 ? 0 : w * (over / f.crown) ** (1 / 2.3), ahead = nose(y) - z, behind = z - tail(y);
    if (over <= 0 || ahead <= 0 || behind <= 0) return 0;
    let x = soft(side, roof, f.soft);
    if (ahead < noseDeep * 1.3) x = soft(x, w * (ahead / noseDeep) ** (1 / nosePower), 0.03);
    if (behind < tailDeep * 1.3) x = soft(x, w * (behind / tailDeep) ** (1 / tailPower), 0.03);
    return max(0, x);
  };
  /** The spot on the outside where a line across the body ends, from halfway in to far outside. */
  const seek = (inside: (t: number) => boolean, from: number, to: number) => { let a = from, b = to; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (inside(m)) a = m; else b = m; } return a; };
  const center = (f.nose[0][1] + f.tail[0][1]) / 2;
  return {
    form: f, top, belt, half, low, nose, tail, wide, arch,
    /** The height of the roof, the bonnet or a sloping window, over a spot. */
    over: (x: number, z: number) => seek((y) => wide(z, y) > abs(x) + 1e-5, min(belt(z), top(z)) - 0.12, top(z) + 0.01),
    front: (x: number, y: number) => seek((z) => wide(z, y) > abs(x) + 1e-5, center, f.nose[0][1] + 1),
    back: (x: number, y: number) => seek((z) => wide(z, y) > abs(x) + 1e-5, center, f.tail[0][1] - 1),
  };
}
export type Surface = ReturnType<typeof surface>;

/** Collects the pieces of a vehicle, and joins them into one shape. */
export class Coachwork {
  private position: number[] = []; private normal: number[] = []; private skin: number[] = []; private move: number[] = []; private index: number[] = [];
  /** Where new corners belong: a wheel turns around its axle, and a door slides away. */
  private moving: Point = [0, 0, 0];
  private rgb: number[] = [1, 1, 1]; private made = 0;
  /** 2 for someone who stands beside it, 1 for the map from close, 0 for far away. */
  readonly detail: 0 | 1 | 2;
  constructor(detail: 0 | 1 | 2) { this.detail = detail; }
  get triangles() { return this.index.length / 3; }
  paint(color: string, made: keyof typeof MADE = "plain") { this.rgb = new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace).toArray(); this.made = MADE[made]; return this; }
  private corner(p: Point, n: Point, shade = 1) {
    this.position.push(...p); this.normal.push(...n); this.move.push(...this.moving);
    this.skin.push(...this.rgb.map((v) => Math.round(255 * min(1, v * shade))), this.made);
    return this.position.length / 3 - 1;
  }
  /** Rows of corners as one bent skin, with soft light over it. `out` is a direction that points away from the body. */
  sheet(rows: Point[][], out: Point | ((p: Point) => Point), shade: (p: Point) => number = () => 1) {
    const n = rows[0].length, sum = rows.map((r) => r.map((): Point => [0, 0, 0])), tris: [number, number][][] = [];
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k + 1 < n; k++) for (const t of [[[i, k], [i, k + 1], [i + 1, k + 1]], [[i, k], [i + 1, k + 1], [i + 1, k]]] as [number, number][][]) {
      const [a, b, c] = t.map(([r, q]) => rows[r][q]), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const face: Point = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (hypot(...face) < 1e-9) continue;
      const m: Point = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], o = typeof out === "function" ? out(m) : out, turned = face[0] * o[0] + face[1] * o[1] + face[2] * o[2] < 0;
      for (const [r, q] of t) for (let j = 0; j < 3; j++) sum[r][q][j] += turned ? -face[j] : face[j];
      tris.push(turned ? [t[0], t[2], t[1]] : t);
    }
    const at = rows.map((r, i) => r.map((p, k) => { const s = sum[i][k], l = hypot(...s); return this.corner(p, l > 1e-9 ? [s[0] / l, s[1] / l, s[2] / l] : [0, 1, 0], shade(p)); }));
    for (const t of tris) this.index.push(...t.map(([r, q]) => at[r][q]));
    return this;
  }
  flat(a: Point, b: Point, c: Point, d: Point, out: Point) { return this.sheet([[a, b], [d, c]], out); }
  /** A small screen with writing. Its corners are at the bottom left, bottom right, top right and top left, for someone who looks at it. The shader finds the words with `uv`, from the left to the right and from the bottom to the top. */
  words(corners: [Point, Point, Point, Point], out: Point, [u0, v0, u1, v1] = [0, 0, 1, 1]) {
    this.paint("#0b0b0a", "display");
    const at = corners.map((p, i) => { this.moving = [i === 0 || i === 3 ? u0 : u1, i < 2 ? v0 : v1, 0]; return this.corner(p, out); });
    this.moving = [0, 0, 0]; this.index.push(at[0], at[1], at[2], at[0], at[2], at[3]);
    return this;
  }
  /** A screen across the front. It follows the bend, `x` to both sides and from one height to the other. */
  across(s: Surface, x: number, y0: number, y1: number) {
    const n = this.detail > 1 ? 6 : 4, out = this.detail > 1 ? 0.02 : 0.05, spot = (i: number, y: number): Point => { const q = mix(-x, x, i / n); return [q, y, s.front(abs(q), y) + out]; };
    for (let i = 0; i < n; i++) this.words([spot(i, y0), spot(i + 1, y0), spot(i + 1, y1), spot(i, y1)], [0, 0.3, 1], [i / n, 0, (i + 1) / n, 1]);
    return this;
  }
  /** A block with six sides. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    const X = [x0, x1], Y = [y0, y1], Z = [z0, z1];
    for (const s of [0, 1]) { const o = s * 2 - 1; this.flat([X[s], y0, z0], [X[s], y0, z1], [X[s], y1, z1], [X[s], y1, z0], [o, 0, 0]).flat([x0, y0, Z[s]], [x1, y0, Z[s]], [x1, y1, Z[s]], [x0, y1, Z[s]], [0, 0, o]).flat([x0, Y[s], z0], [x1, Y[s], z0], [x1, Y[s], z1], [x0, Y[s], z1], [0, o, 0]); }
    return this;
  }
  /** A round, egg-like piece, such as a mirror. Above 1, `square` makes it blockier. */
  egg(x: number, y: number, z: number, a: number, b: number, c: number, square = 1, around = 8, up = 6) {
    const p = (v: number) => sign(v) * abs(v) ** (1 / square);
    return this.sheet(Array.from({ length: up + 1 }, (_, i) => Array.from({ length: around + 1 }, (_, k): Point => { const t = (i / up - 0.5) * PI, s = (k / around) * 2 * PI; return [x + a * p(cos(t)) * p(cos(s)), y + b * p(sin(t)), z + c * p(cos(t)) * p(sin(s))]; })), (q) => [q[0] - x, q[1] - y, q[2] - z]);
  }
  /** A thin round bar. */
  bar(a: Point, b: Point, r: number, n = 6) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1, w = d.map((v) => v / l), u = abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], sl = hypot(...s), e = s.map((v) => v / sl), g = [w[1] * e[2] - w[2] * e[1], w[2] * e[0] - w[0] * e[2], w[0] * e[1] - w[1] * e[0]];
    const m = [0, 1, 2].map((i) => (a[i] + b[i]) / 2);
    return this.sheet([a, b].map((p) => Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * 2 * PI; return [0, 1, 2].map((i) => p[i] + (e[i] * cos(t) + g[i] * sin(t)) * r) as Point; })), (q) => { const o = [0, 1, 2].map((i) => q[i] - m[i]), k = o[0] * w[0] + o[1] * w[1] + o[2] * w[2]; return o.map((v, i) => v - w[i] * k) as Point; });
  }

  /** The body itself. `every` is about how many meters lie between two rows of corners along it. */
  body(s: Surface, every: number, rows: [side: number, window: number, roof: number]) {
    const { form: f } = s, [nd, np] = f.round.nose, [td, tp] = f.round.tail, bend = this.detail ? [0, 0.3, 0.55, 0.75, 0.9, 1] : [0, 0.7, 1], mid = 0.6;
    // Rows close to the front and the back follow their outline. In between they stand straight.
    type Row = { z: (y: number) => number };
    const straight = new Set<number>(), from = s.tail(mid) + td * 1.02, to = s.nose(mid) - nd * 1.02, n = Math.ceil((to - from) / every);
    for (let i = 1; i < n; i++) straight.add(mix(from, to, i / n));
    const steps = [6, 10, 14][this.detail];
    for (const a of f.axles) { for (const z of straight) if (abs(z - a) < s.arch * 1.06) straight.delete(z); for (let i = 0; i <= steps; i++) straight.add(a - s.arch * cos((i / steps) * PI)); for (const e of [-1, 1]) straight.add(a + e * (s.arch + 0.004)); }
    // The roof starts and ends where its line bends the most.
    if (this.detail) for (const [z] of f.top) if (![...straight].some((q) => abs(q - z) < 0.03)) straight.add(z);
    // An axle can sit so close to an end that its arch reaches into the curve there.
    const all: Row[] = [...bend.map((b) => ({ z: (y: number) => s.tail(y) + td * b ** tp })), ...[...straight].filter((z) => z > from && z < to).sort((a, b) => a - b).map((z) => ({ z: () => z })), ...[...bend].reverse().map((b) => ({ z: (y: number) => s.nose(y) - nd * b ** np }))];
    const [ns, nw, nr] = rows, half: Point[][] = all.map((row) => {
      const zm = row.z(mid), roof = s.top(zm), foot = s.low(zm), edge = 0.86, B = max(foot + 0.02, min(s.belt(zm), roof - f.crown * edge ** 2.3 - 0.015)), T = max(B, roof - f.crown * edge ** 2.3), out: Point[] = [], put = (y: number) => { const z = row.z(y); out.push([s.wide(z, y), y, z]); };
      for (let i = 0; i <= ns; i++) put(mix(foot, B, 1 - (1 - i / ns) ** 1.25));
      for (let i = 1; i <= nw; i++) put(mix(B, T, i / nw));
      for (let i = 1; i < nr; i++) put(mix(T, roof, 1 - (1 - i / nr) ** 2.3));
      let y = roof; for (let i = 0; i < 4; i++) y = s.top(row.z(y));
      out.push([0, y, row.z(y)]);
      return out;
    });
    const long = s.nose(mid) - s.tail(mid), center = (s.nose(mid) + s.tail(mid)) / 2, away = (p: Point): Point => [p[0], (p[1] - 0.8) * 1.2, max(0, abs(p[2] - center) - long * 0.36) * sign(p[2] - center) * 2.2];
    // Both halves at once, so the light runs over the middle without a line.
    this.sheet(half.map((r) => [...r, ...r.slice(0, -1).reverse().map(([x, y, z]): Point => [-x, y, z])]), away, (p) => mix(0.62, 1, min(1, max(0, (p[1] - 0.12) / 0.45))));
    return this;
  }
  /** What is below: a dark floor, and the hollows around the wheels. */
  belly(s: Surface, color = "#141517") {
    this.paint(color, "hollow");
    const { form: f } = s, y = min(...f.low.map((p) => p[1])) + 0.03, z0 = s.tail(y) + 0.4, z1 = s.nose(y) - 0.45, w = s.half((z0 + z1) / 2) - 0.12;
    this.flat([-w, y, z0], [w, y, z0], [w, y, z1], [-w, y, z1], [0, -1, 0]);
    if (!this.detail) return this;
    const n = this.detail * 5;
    for (const a of f.axles) for (const e of [-1, 1]) {
      const arc = Array.from({ length: n + 1 }, (_, i): [number, number] => { const t = (i / n) * PI; return [f.wheel + s.arch * sin(t) * 0.98, a - s.arch * cos(t)]; }), inner = w - f.tire - 0.12;
      this.sheet([arc.map(([h, z]): Point => [e * (s.wide(z, max(h, s.low(z)) + 0.01) - 0.006), max(h, y), z]), arc.map(([h, z]): Point => [e * inner, max(h, y), z])], (p) => [0, f.wheel - p[1], a - p[2]]);
      this.sheet([arc.map(([h, z]): Point => [e * inner, max(h, y), z]), arc.map(([, z]): Point => [e * inner, y, z])], [e, 0, 0]);
    }
    return this;
  }

  /** A patch on both sides of a body, from rows of spots: how far along it, and how high. */
  on(s: Surface, rows: [z: number, y: number][][], out = 0.004, only?: 1 | -1) {
    const e = 0.006;
    for (const side of only ? [only] : [1, -1]) this.sheet(rows.map((r) => r.map(([z, y]): Point => {
      const x = s.wide(z, y), dy = max(-3, min(3, (s.wide(z, y + e) - s.wide(z, y - e)) / (2 * e))), dz = max(-3, min(3, (s.wide(z + e, y) - s.wide(z - e, y)) / (2 * e))), l = hypot(1, dy, dz);
      return [side * (x + out / l), y - (dy * out) / l, z - (dz * out) / l];
    })), [side, 0, 0]);
    return this;
  }
  /** The same with four edges: where it begins and ends along the body, at its lower and its upper edge, and how high those are at every spot. */
  pane(s: Surface, [a, b]: [number, number], [c, d]: [number, number], low: (z: number) => number, high: (z: number) => number, out = 0.004, n = 6, up = 3, only?: 1 | -1) {
    const k = this.detail > 1 ? n : Math.max(1, Math.ceil(n / 3)), m = this.detail > 1 ? up : 1;
    return this.on(s, Array.from({ length: m + 1 }, (_, j) => Array.from({ length: k + 1 }, (_, i): [number, number] => { const v = j / m, z = mix(mix(a, b, i / k), mix(c, d, i / k), v); return [z, mix(low(z), high(z), v)]; })), out, only);
  }
  /** A patch on both sides with straight rows, each at one height. */
  sides(s: Surface, rows: [y: number, z0: number, z1: number][], out = 0.004, n = 6, only?: 1 | -1) {
    const k = this.detail > 1 ? n : Math.max(1, Math.ceil(n / 3));
    return this.on(s, rows.map(([y, a, b]) => Array.from({ length: k + 1 }, (_, i): [number, number] => [mix(a, b, i / k), y])), out, only);
  }
  /** A patch on the roof, the bonnet or a window that slopes. Each row is a spot along the body, and its left and right end. */
  lid(s: Surface, rows: [z: number, x0: number, x1: number][], out = 0.004, n = 8) {
    const e = 0.01, k = this.detail > 1 ? n : Math.max(2, Math.ceil(n / 3));
    return this.sheet(rows.map(([z, a, b]) => Array.from({ length: k + 1 }, (_, i): Point => { const x = mix(a, b, i / k), y = s.over(x, z), dz = (s.over(x, z + e) - s.over(x, z - e)) / (2 * e), l = hypot(1, dz); return [x, y + out / l, z - (dz * out) / l]; })), [0, 1, 0]);
  }
  /** A patch on the front (1) or the back (-1). Each row is a height, and its two ends across. `both` draws it again on the other side. */
  end(s: Surface, way: 1 | -1, ends: [y: number, x0: number, x1: number][], out = 0.005, n = 6, both = false) {
    // With fewer corners, the body bulges between them. So the patch lies a little higher.
    if (this.detail < 2) out = out * 2 + 0.014;
    const k = this.detail > 1 ? n : Math.max(1, Math.ceil(n / 2)), at = way > 0 ? s.front : s.back, rows = ends.flatMap((r, i) => {
      // Rows close enough together to follow the bend of the front.
      if (!i) return [r];
      const q = ends[i - 1], m = Math.ceil((r[0] - q[0]) / (this.detail > 1 ? 0.075 : 0.35));
      return Array.from({ length: m }, (_, j) => r.map((v, c) => mix(q[c], v, (j + 1) / m)) as typeof r);
    });
    for (const m of both ? [1, -1] : [1]) this.sheet(rows.map(([y, a, b]) => Array.from({ length: k + 1 }, (_, i): Point => { const x = mix(a, b, i / k), z = at(x, y), e = 0.012, dx = (at(abs(x) + e, y) - at(max(0, abs(x) - e), y)) / (abs(x) < e ? abs(x) + e : 2 * e), l = hypot(1, dx); return [m * (x - (way * sign(x) * dx * out * way) / l), y, z + (way * out) / l]; })), [0, 0, way]);
    return this;
  }
  /** Thin lines on both sides, for doors and flaps. */
  lines(s: Surface, path: [z: number, y: number][], thick = 0.007, only?: 1 | -1) {
    if (this.detail < 2) return this;
    const all = path.flatMap((p, i) => { if (!i) return [p]; const q = path[i - 1], n = Math.max(1, Math.round(hypot(p[0] - q[0], p[1] - q[1]) / 0.16)); return Array.from({ length: n }, (_, k): [number, number] => [mix(q[0], p[0], (k + 1) / n), mix(q[1], p[1], (k + 1) / n)]); });
    for (const side of only ? [only] : [1, -1]) {
      const edge = (e: number) => all.map(([z, y], i): Point => { const a = all[max(0, i - 1)], b = all[min(all.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = z - ((b[1] - a[1]) / l) * e, v = y + ((b[0] - a[0]) / l) * e; return [side * (s.wide(u, v) + 0.0025), v, u]; });
      this.sheet([edge(-thick / 2), edge(thick / 2)], [side, 0, 0]);
    }
    return this;
  }
  /** Thin lines on the bonnet or the roof. */
  seams(s: Surface, path: [x: number, z: number][], thick = 0.008, both = true) {
    if (this.detail < 2) return this;
    const all = path.flatMap((p, i) => { if (!i) return [p]; const q = path[i - 1], n = Math.max(1, Math.round(hypot(p[0] - q[0], p[1] - q[1]) / 0.12)); return Array.from({ length: n }, (_, k): [number, number] => [mix(q[0], p[0], (k + 1) / n), mix(q[1], p[1], (k + 1) / n)]); });
    for (const m of both ? [1, -1] : [1]) {
      const edge = (e: number) => all.map(([x, z], i): Point => { const a = all[max(0, i - 1)], b = all[min(all.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = x - ((b[1] - a[1]) / l) * e, v = z + ((b[0] - a[0]) / l) * e; return [m * u, s.over(u, v) + 0.003, v]; });
      this.sheet([edge(-thick / 2), edge(thick / 2)], [0, 1, 0]);
    }
    return this;
  }

  /** Everything drawn in `what` moves with a door: `along` meters along the body and `out` meters away from it when it is wide open. */
  door(along: number, out: number, what: () => void) { this.moving = [along, -1, out]; what(); this.moving = [0, 0, 0]; return this; }
  /** Everything drawn in `what` turns around a line across the vehicle, as far as its wheels have rolled, such as the lid of a bin. Below 0, the last number keeps it apart from a wheel. */
  hinge(along: number, up: number, what: () => void) { this.moving = [along, up, -1]; what(); this.moving = [0, 0, 0]; return this; }
  /** Two wheels of one axle. The front ones also steer. `spokes` says how the rim looks, and 0 is a covered steel wheel. */
  axle(z: number, out: number, r: number, wide: number, { steers = false, spokes = 5, rim = 0.68, color = "#a9adb1", twin = false }: { steers?: boolean; spokes?: number; rim?: number; color?: string; twin?: boolean } = {}) {
    const n = [8, 12, 24][this.detail], hole = r * rim;
    for (const e of [1, -1]) {
      const x = e * out, ring = (px: number, pr: number): Point[] => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 2 * PI; return [x + e * px, r + pr * sin(t), z + pr * cos(t)]; }), outward: Point = [e, 0, 0], radial = (p: Point): Point => [0, p[1] - r, p[2] - z];
      this.moving = [z, r, steers ? out - wide / 2 : 0];
      this.paint("#1a1b1c", "rubber");
      if (!this.detail) { this.sheet([ring(0, r), ring(0, hole)], outward).sheet([ring(0, r), ring(-wide, r)], radial).paint(color, "rim").sheet([ring(-0.004, hole), ring(-0.004, 0)], outward); continue; }
      this.sheet([ring(-wide, r * 0.97), ring(-wide * 0.86, r), ring(-wide * 0.14, r), ring(-0.012, r * 0.975), ring(0, r * 0.9), ring(-0.008, hole * 1.02)], (p) => { const q = radial(p), l = hypot(...q) || 1; return [e * 0.4, q[1] / l, q[2] / l]; });
      if (this.detail < 2) { this.paint(color, "rim").sheet([ring(-0.016, hole), ring(-0.03, hole * 0.3), ring(-0.012, 0)], outward); continue; }
      const deep = spokes ? -wide * 0.36 : -0.03;
      this.paint(color, "metal").sheet([ring(-0.008, hole * 1.02), ring(-0.012, hole * 0.95), ring(deep, hole * 0.88)], (p) => [e * 0.6, r - p[1], z - p[2]]);
      if (!spokes) {
        // A pressed steel wheel: a dish with round holes, and the hub in the middle.
        this.sheet([ring(deep, hole * 0.9), ring(deep + (twin ? -0.05 : 0.02), hole * 0.62), ring(deep + (twin ? -0.07 : 0.03), hole * 0.34)], outward).paint("#3a3c3f", "metal").sheet([ring(deep + (twin ? -0.07 : 0.03), hole * 0.36), ring(twin ? -0.02 : 0.012, hole * 0.3), ring(twin ? -0.01 : 0.02, 0)], outward);
        this.paint("#17181a", "hollow");
        for (let i = 0; i < 8; i++) { const t = (i / 8) * 2 * PI, q = hole * 0.75; this.egg(x + e * (deep + 0.004), r + q * sin(t), z + q * cos(t), 0.012, hole * 0.1, hole * 0.1, 1, 6, 4); }
        continue;
      }
      this.paint("#16181a", "hollow").sheet([ring(deep, hole * 0.9), ring(deep, 0)], outward);
      this.paint("#77797c", "metal").sheet([ring(deep + 0.02, hole * 0.66), ring(deep + 0.02, 0)], outward);
      this.paint(color, "metal");
      for (let i = 0; i < spokes; i++) {
        const t = (i / spokes) * 2 * PI, at = (q: number, w: number, px: number): Point => [x + e * px, r + q * sin(t) + w * cos(t), z + q * cos(t) - w * sin(t)], a = hole * 0.12, b = hole * 0.93, w = (hole * 1.5) / (spokes + 2.5);
        this.sheet([[at(a, -w * 0.55, -0.05), at(b, -w * 0.42, -0.035)], [at(a, -w * 0.4, -0.014), at(b, -w * 0.3, -0.014)], [at(a, w * 0.4, -0.014), at(b, w * 0.3, -0.014)], [at(a, w * 0.55, -0.05), at(b, w * 0.42, -0.035)]], outward);
      }
      this.sheet([ring(-0.03, hole * 0.26), ring(-0.004, hole * 0.2), ring(0, 0)], outward);
    }
    this.moving = [0, 0, 0];
    return this;
  }

  /** One shape. aSkin is the color and what it is made of, and aMove what it moves with. */
  build() {
    const g = new THREE.BufferGeometry(), n = this.position.length / 3, small = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) small[i * 4 + k] = Math.round(this.normal[i * 3 + k] * 127);
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(small, 4), 3, 0, true));
    g.setAttribute("aSkin", new THREE.BufferAttribute(new Uint8Array(this.skin), 4));
    g.setAttribute("aMove", new THREE.Float32BufferAttribute(this.move, 3));
    g.setIndex(n < 65536 ? new THREE.Uint16BufferAttribute(this.index, 1) : new THREE.Uint32BufferAttribute(this.index, 1));
    return g;
  }
}
