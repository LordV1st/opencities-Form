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

/** A line with a width, for the shaders of the trails. `up` is the height of the ground at each point, `shift` how far beside the line it lies, counted in its own widths, `wide` its share of the usual width, and `of` the number it is chosen by. */
export type Strip = { line: Point[]; side: Point[]; up: number[]; shift?: number[]; wide?: number; color: string; edge?: string; of: number };
const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace).toArray();
/** The shape of all these strips together. */
export function shapeOf(strips: Strip[]) {
  const xyz: number[] = [], across: number[] = [], place: number[] = [], color: number[] = [], edges: number[] = [], route: number[] = [], index: number[] = [];
  for (const { line, side, up, shift, wide = 1, color: ink, edge = "#ffffff", of } of strips) {
    const first = xyz.length / 3, c = rgb(ink), e = rgb(edge);
    line.forEach(([x, y], i) => {
      for (const w of [-1, 1]) { xyz.push(x, up[i], -y); across.push(side[i][0], -side[i][1]); place.push(shift?.[i] ?? 0, w, wide); color.push(...c); edges.push(...e); route.push(of); }
      if (i) { const o = first + i * 2; index.push(o - 2, o - 1, o, o - 1, o + 1, o); }
    });
  }
  const shape = new THREE.BufferGeometry();
  for (const [name, list, n] of [["position", xyz, 3], ["aSide", across, 2], ["aPlace", place, 3], ["aColor", color, 3], ["aEdge", edges, 3], ["aRoute", route, 1]] as const) shape.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  return shape.setIndex(index);
}
/** What strips are drawn with, one after the other. Behind houses and trees they still show, but faintly. */
export const inksOf = (uniforms: Record<string, THREE.IUniform>) => [[false, 0.3], [true, 0.95]].map(([depthTest, see]) => new THREE.ShaderMaterial({ vertexShader: trailVertex, fragmentShader: trailFragment, uniforms: { ...uniforms, uSee: { value: see } }, transparent: true, depthWrite: false, depthTest: Boolean(depthTest), side: THREE.DoubleSide }));
