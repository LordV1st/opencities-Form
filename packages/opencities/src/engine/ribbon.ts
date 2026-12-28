import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { trailFragment, trailVertex } from "./trail-shaders.ts";

export type Point = [x: number, y: number];
export const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Across a line at each of its points, one unit to its right. At a bend it is a little longer, so that what lies beside the line stays as far from it. */
export function sidesOf(line: Point[]): Point[] {
  const unit = (u: Point, v: Point): Point => { const l = far(u, v) || 1; return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; };
  return line.map((p, i): Point => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], s = i ? unit(a, p) : unit(p, b), t = i < line.length - 1 ? unit(p, b) : unit(a, p), x = s[0] + t[0], y = s[1] + t[1], l = Math.hypot(x, y);
    if (l < 0.4) return [t[1], -t[0]];
    const longer = Math.min(1.7, 2 / l) / l;
    return [y * longer, -x * longer];
  });
}

/** Meters between two points of a line, and where the ground is uneven. */
const STEP = 12, FINE = 3;
/** Says whether the ground between two points isn't straight, by more than `off` meters. Points count to the north, and the ground to the south. */
export const unevenOn = (ground: Ground, off = 0.05) => (a: Point, b: Point) => { const [p, q] = [ground(a[0], -a[1]), ground(b[0], -b[1])]; return [0.25, 0.5, 0.75].some((t) => Math.abs(ground(a[0] + (b[0] - a[0]) * t, -a[1] - (b[1] - a[1]) * t) - p - (q - p) * t) > off); };
/** The same line with more points, so that it follows the ground and never dips into it. */
export function finer(line: Point[], uneven: (a: Point, b: Point) => boolean): Point[] {
  const split = (q: Point, p: Point, n: number) => Array.from({ length: n }, (_, k): Point => [q[0] + ((p[0] - q[0]) * (k + 1)) / n, q[1] + ((p[1] - q[1]) * (k + 1)) / n]);
  const even = line.flatMap((p, i) => (i ? split(line[i - 1], p, Math.max(1, Math.ceil(far(p, line[i - 1]) / STEP))) : [p]));
  return even.flatMap((p, i) => (i && uneven(even[i - 1], p) ? split(even[i - 1], p, Math.max(1, Math.ceil(far(p, even[i - 1]) / FINE))) : [p]));
}

/** A line with a width, for the shaders of the trails. `up` is the height of the ground at each point, `shift` how far beside the line it lies, counted in its own widths, `wide` its share of the usual width, `at` when something passes each point, and `of` the number it is chosen by. */
export type Strip = { line: Point[]; side: Point[]; up: number[]; shift?: number[]; wide?: number; at?: number[]; color: string; edge?: string; of: number };
/** Later than any tour. */
const NEVER = 1e9;
const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace).toArray();
/** The shape of all these strips together. `timed` keeps when something passes them, for the same choice in `inksOf`. */
export function shapeOf(strips: Strip[], timed = false) {
  // Each point of a line has a corner on either side, and two triangles to the point before. All plans of a town have 90,000 corners, and lists that grow would take a phone twice as long.
  const points = strips.reduce((n, s) => n + s.line.length, 0), list = (n: number) => new Float32Array(points * 2 * n), xyz = list(3), across = list(2), place = list(3), color = list(3), edges = list(3), route = list(1), time = list(timed ? 1 : 0), index = new (points * 2 < 65536 ? Uint16Array : Uint32Array)(Math.max(0, points - strips.length) * 6);
  let o = 0, k = 0;
  for (const { line, side, up, shift, wide = 1, at, color: ink, edge = "#ffffff", of } of strips) {
    const c = rgb(ink), e = rgb(edge);
    line.forEach(([x, y], i) => {
      if (i) { index.set([o - 2, o - 1, o, o - 1, o + 1, o], k); k += 6; }
      for (const w of [-1, 1]) { xyz.set([x, up[i], -y], o * 3); across.set([side[i][0], -side[i][1]], o * 2); place.set([shift?.[i] ?? 0, w, wide], o * 3); color.set(c, o * 3); edges.set(e, o * 3); if (timed) time[o] = at?.[i] ?? NEVER; route[o++] = of; }
    });
  }
  const shape = new THREE.BufferGeometry();
  for (const [name, from, n] of [["position", xyz, 3], ["aSide", across, 2], ["aPlace", place, 3], ["aColor", color, 3], ["aEdge", edges, 3], ["aRoute", route, 1], ...(timed ? [["aAt", time, 1] as const] : [])] as const) shape.setAttribute(name, new THREE.BufferAttribute(from, n));
  return shape.setIndex(new THREE.BufferAttribute(index, 1));
}
/** What strips are drawn with, one after the other. Behind houses and trees they still show, but faintly. */
export const inksOf = (uniforms: Record<string, THREE.IUniform>, timed = false) => [[false, 0.3], [true, 0.95]].map(([depthTest, see]) => new THREE.ShaderMaterial({ vertexShader: trailVertex, fragmentShader: trailFragment, defines: timed ? { TIMED: 1 } : {}, uniforms: { ...uniforms, uSee: { value: see } }, transparent: true, depthWrite: false, depthTest: Boolean(depthTest), side: THREE.DoubleSide }));
