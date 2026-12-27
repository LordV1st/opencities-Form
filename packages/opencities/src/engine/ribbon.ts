import type { Ground } from "./hills.ts";

export type Point = [x: number, y: number];
const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Across a line at each of its points, one unit to its right. At a bend it is a little longer, so that what lies beside the line stays as far from it. A closed line ends where it starts. */
export function sidesOf(line: Point[], closed = false): Point[] {
  const last = line.length - 1, unit = (u: Point, v: Point): Point => { const l = far(u, v) || 1; return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; };
  return line.map((p, i): Point => {
    const [a, b] = [line[i > 0 ? i - 1 : closed ? last - 1 : 0], line[i < last ? i + 1 : closed ? 1 : last]];
    const s = i > 0 || closed ? unit(a, p) : unit(p, b), t = i < last || closed ? unit(p, b) : unit(a, p), x = s[0] + t[0], y = s[1] + t[1], l = Math.hypot(x, y);
    if (l < 0.4) return [t[1], -t[0]];
    const longer = Math.min(1.7, 2 / l) / l;
    return [y * longer, -x * longer];
  });
}

/** Meters between two points of a line, and where the ground is uneven. */
const STEP = 12, FINE = 3;
/** Says whether the ground between two points isn't straight. Points count to the north, and the ground to the south. */
export const unevenOn = (ground: Ground) => (a: Point, b: Point) => { const [p, q] = [ground(a[0], -a[1]), ground(b[0], -b[1])]; return [0.25, 0.5, 0.75].some((t) => Math.abs(ground(a[0] + (b[0] - a[0]) * t, -a[1] - (b[1] - a[1]) * t) - p - (q - p) * t) > 0.05); };
/** The same line with more points, so that it follows the ground and never dips into it. */
export function finer(line: Point[], uneven: (a: Point, b: Point) => boolean): Point[] {
  const split = (q: Point, p: Point, n: number) => Array.from({ length: n }, (_, k): Point => [q[0] + ((p[0] - q[0]) * (k + 1)) / n, q[1] + ((p[1] - q[1]) * (k + 1)) / n]);
  const even = line.flatMap((p, i) => (i ? split(line[i - 1], p, Math.max(1, Math.ceil(far(p, line[i - 1]) / STEP))) : [p]));
  return even.flatMap((p, i) => (i && uneven(even[i - 1], p) ? split(even[i - 1], p, Math.max(1, Math.ceil(far(p, even[i - 1]) / FINE))) : [p]));
}
