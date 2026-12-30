import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { trailFragment, trailVertex } from "./trail-shaders.ts";

export type Point = [x: number, y: number];
export const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** A line that a file keeps in decimeters, each point as the change from the one before, in meters. */
export const pointsOf = (d: number[]) => { const out: Point[] = []; let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) out.push([(x += d[i]) / 10, (y += d[i + 1]) / 10]); return out; };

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
export const unevenOn = (ground: Ground, off = 0.05) => {
  // The next piece begins where the last one ended, so that height is known.
  let end: Point | null = null, high = 0;
  return (a: Point, b: Point) => { const p = a === end ? high : ground(a[0], -a[1]), q = ground(b[0], -b[1]); end = b; high = q; return [0.25, 0.5, 0.75].some((t) => Math.abs(ground(a[0] + (b[0] - a[0]) * t, -a[1] - (b[1] - a[1]) * t) - p - (q - p) * t) > off); };
};
/** The way from one point to the next in `n` steps, without the first point. */
export const split = (q: Point, p: Point, n: number) => Array.from({ length: n }, (_, k): Point => [q[0] + ((p[0] - q[0]) * (k + 1)) / n, q[1] + ((p[1] - q[1]) * (k + 1)) / n]);
/** The same line with more points, so that it follows the ground and never dips into it. */
export function finer(line: Point[], uneven: (a: Point, b: Point) => boolean): Point[] {
  const even = line.flatMap((p, i) => (i ? split(line[i - 1], p, Math.max(1, Math.ceil(far(p, line[i - 1]) / STEP))) : [p]));
  return even.flatMap((p, i) => (i && uneven(even[i - 1], p) ? split(even[i - 1], p, Math.max(1, Math.ceil(far(p, even[i - 1]) / FINE))) : [p]));
}

/** A line with a width, for the shaders of the trails. `up` is the height of the ground at each point, `shift` how far beside the line it lies, counted in its own widths, `wide` its share of the usual width, `yields` whether it gives way up close, and `of` the number it is chosen by. */
export type Strip = { line: Point[]; side: Point[]; up: number[]; shift?: number[]; wide?: number; yields?: boolean; color: string; edge?: string; of: number };
const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace).toArray();
/** How high the road is at each point of a line. */
export const heightsOf = (line: Point[], side: Point[], road: (x: number, z: number, ux: number, uz: number) => number) => line.map(([x, y], i) => { const [a, b] = side[i], l = Math.hypot(a, b) || 1; return road(x, -y, -b / l, -a / l); });
/** The shape of all these strips together. */
export function shapeOf(strips: Strip[]) {
  // Each point of a line has a corner on either side, and two triangles to the point before. All plans of a town have 90,000 corners, and lists that grow would take a phone twice as long.
  const points = strips.reduce((n, s) => n + s.line.length, 0), list = (n: number) => new Float32Array(points * 2 * n), xyz = list(3), across = list(2), place = list(3), color = list(3), edges = list(3), route = list(1), index = new (points * 2 < 65536 ? Uint16Array : Uint32Array)(Math.max(0, points - strips.length) * 6);
  let o = 0, k = 0;
  for (const { line, side, up, shift, wide = 1, yields, color: ink, edge = "#ffffff", of } of strips) {
    const c = rgb(ink), e = rgb(edge);
    line.forEach(([x, y], i) => {
      if (i) { index.set([o - 2, o - 1, o, o - 1, o + 1, o], k); k += 6; }
      // Lists for each corner would take longer than all the rest.
      for (let w = -1; w < 2; w += 2) {
        const a = o * 3;
        xyz[a] = x; xyz[a + 1] = up[i]; xyz[a + 2] = -y; across[o * 2] = side[i][0]; across[o * 2 + 1] = -side[i][1]; place[a] = shift?.[i] ?? 0; place[a + 1] = w; place[a + 2] = yields ? -wide : wide;
        color.set(c, a); edges.set(e, a); route[o++] = of;
      }
    });
  }
  const shape = new THREE.BufferGeometry();
  for (const [name, from, n] of [["position", xyz, 3], ["aSide", across, 2], ["aPlace", place, 3], ["aColor", color, 3], ["aEdge", edges, 3], ["aRoute", route, 1]] as const) shape.setAttribute(name, new THREE.BufferAttribute(from, n));
  return shape.setIndex(new THREE.BufferAttribute(index, 1));
}
/** When something passes each point of these strips, for the shader. A strip that nothing passes has no times. It belongs to a shape of the same strips, as its `aAt`. */
export function timesOf(strips: { line: Point[]; at?: number[] }[]) {
  const times = new Float32Array(strips.reduce((n, s) => n + s.line.length, 0) * 2);
  let o = 0;
  for (const { line, at } of strips) for (let i = 0; i < line.length; i++) { times[o++] = times[o++] = at ? at[i] : 1e9; }
  return times;
}
/** What strips are drawn with, one after the other. Behind houses and trees they still show, but faintly, unless they give way up close. With `timed`, a strip turns into the color `uDone` where something has passed it at `uNow`. */
export const inksOf = (uniforms: Record<string, THREE.IUniform>, timed = false) => [[false, 0.3], [true, 0.95]].map(([depthTest, see]) => new THREE.ShaderMaterial({ vertexShader: trailVertex, fragmentShader: trailFragment, defines: timed ? { TIMED: 1 } : {}, uniforms: { ...uniforms, uSee: { value: see } }, transparent: true, depthWrite: false, depthTest: Boolean(depthTest), side: THREE.DoubleSide }));

type Seen = [x: number, y: number, far: number];
/** Looks for what is at a spot on the screen, in pixels from the top left. */
export function aimAt(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number) {
  const v = new THREE.Vector3(), per = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
  /** How many pixels from there something in the scene shows, and how far away it is, or null behind the camera. */
  const spot = (x: number, y: number, z: number): Seen | null => { v.set(x, y, z); const away = v.distanceTo(camera.position); v.project(camera); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py, away]; };
  return {
    spot,
    /** How close a strip passes, where 1 is `slack` pixels beside its edge, and how far away it is there. Null when it isn't that close. */
    strip({ line, side, up, shift }: Pick<Strip, "line" | "side" | "up" | "shift">, { uWide, uLeast, uLift }: Record<"uWide" | "uLeast" | "uLift", THREE.IUniform<number>>, slack: number) {
      let last: Seen | null = null, best: { off: number; far: number } | null = null;
      for (let i = 0; i < line.length; i++) {
        const x = line[i][0], y = up[i] + uLift.value, z = -line[i][1], away = v.set(x, y, z).distanceTo(camera.position), over = shift ? shift[i] * Math.max(uLeast.value, (uWide.value * away) / per) * 2.05 : 0;
        const now = spot(x + side[i][0] * over, y, z - side[i][1] * over);
        if (now && last) {
          const dx = now[0] - last[0], dy = now[1] - last[1], t = Math.min(1, Math.max(0, -(last[0] * dx + last[1] * dy) / (dx * dx + dy * dy || 1))), off = Math.hypot(last[0] + dx * t, last[1] + dy * t) / (Math.max(uWide.value, (uLeast.value * per) / away) + slack);
          if (off < (best?.off ?? 1)) best = { off, far: last[2] + (now[2] - last[2]) * t };
        }
        last = now;
      }
      return best;
    },
  };
}
