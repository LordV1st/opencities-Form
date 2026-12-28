import * as THREE from "three";
import { box, join } from "./bus-shapes.ts";

/** Kinds of aircraft that look different from far away. They are typical ones: an airliner with two or four engines, a long one, one with propellers, a business jet and so on. */
export type PlaneKind = "jet" | "wide" | "four" | "prop" | "small" | "light" | "glider" | "helicopter" | "balloon";
type Piece = Parameters<typeof join>[0][number];
/** One end of a wing: where its front edge is, and how many meters it goes back from there. */
type Edge = [x: number, y: number, z: number, chord: number];

/** What turns: the rotor of a helicopter lies flat, and a propeller stands upright. */
export const SPIN = { rotor: 1, propeller: 2 } as const;
/** Nobody's colors, so that no aircraft looks like one of an airline that it doesn't belong to. */
const HULL = "#f5f6f8", WING = "#cdd3db", DARK = "#39424d", TAIL = "#5b7391", ROPE = "#c0532e";
/** The outline of a hull from its nose to its tail: which share of its length, which share of its radius, and how far its middle lies higher there, in radii. */
const AIRLINER = [[0, 0.02, -0.25], [0.012, 0.38, -0.2], [0.04, 0.76, -0.1], [0.09, 1, 0], [0.68, 1, 0], [0.86, 0.64, 0.3], [1, 0.12, 0.72]];
const LITTLE = [[0, 0.1, -0.3], [0.05, 0.55, -0.2], [0.2, 0.8, -0.1], [0.32, 1, 0], [0.5, 0.95, 0], [0.72, 0.45, 0.2], [1, 0.12, 0.4]];

/** A round body along the way it flies. The nose is at -z. */
function hull(rows: number[][], long: number, r: number, [x, y, z]: number[] = [0, 0, 0], around = 12) {
  const g = new THREE.LatheGeometry(rows.map(([t, wide]) => new THREE.Vector2(Math.max(0.01, wide * r), (t - 0.5) * long)), around).rotateX(Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (rows[i % rows.length][2] ?? 0) * r);
  return g.translate(x, y, z);
}
/** A wing or a fin from its root to its tip. An `upright` one is thin from side to side. */
function wing(root: Edge, tip: Edge, thick: number, upright = false) {
  const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const out = p.getX(i) + 0.5, half = p.getY(i) * thick * (1 - 0.6 * out), [x, y, z, chord] = root.map((v, k) => v + (tip[k] - v) * out);
    p.setXYZ(i, x + (upright ? half : 0), y + (upright ? 0 : half), z + (p.getZ(i) + 0.5) * chord);
  }
  g.computeVertexNormals();
  return g;
}
/** The same wing on both sides. */
const wings = (root: Edge, tip: Edge, thick: number): Piece[] => [1, -1].map((s) => [wing([root[0] * s, ...root.slice(1)] as Edge, [tip[0] * s, ...tip.slice(1)] as Edge, thick), WING]);
/** Blades around a hub. Every corner sits in the hub, and `uv` holds how far it is from there, so that the shader can turn them. */
function blades([x, y, z]: number[], many: number, reach: number, wide: number, kind: number): Piece {
  const g = new THREE.BufferGeometry(), at: number[] = [], out: number[] = [];
  for (let i = 0; i < many; i++) { const t = (i / many) * 2 * Math.PI, [c, s] = [Math.cos(t), Math.sin(t)]; for (const [a, b] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) { at.push(x, y, z); out.push(c * a * reach - (s * b * wide) / 2, s * a * reach + (c * b * wide) / 2); } }
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(out, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(at.flatMap((_, i) => (i % 3 ? [] : kind === SPIN.rotor ? [0, 1, 0] : [0, 0, 1])), 3));
  return [g, DARK, kind];
}

/** How far the wings of an airliner go back, for each meter to the side. */
const LEAN = 0.5;
function airliner({ long, span, r, engines }: { long: number; span: number; r: number; engines: number[] }): Piece[] {
  const half = span / 2, front = -0.13 * long, tip = front + 0.04 * long + half * LEAN, up = half * 0.09;
  return [
    [hull(AIRLINER, long, r), HULL], [box(1.95 * r, 0.12 * r, 0.62 * long, 0, 0.28 * r, -0.07 * long), DARK],
    ...wings([r * 0.5, -r * 0.55, front, long * 0.2], [half, up - r * 0.55, tip, long * 0.045], r * 0.5),
    ...[1, -1].map((s): Piece => [wing([half * s, up - r * 0.55, tip, long * 0.045], [half * s * 1.02, up + r * 0.6, tip + long * 0.03, long * 0.02], 0.2, true), TAIL]),
    ...wings([r * 0.2, r * 0.55, 0.37 * long, 0.1 * long], [half * 0.36, r * 0.9, 0.44 * long, 0.045 * long], r * 0.25),
    [wing([0, r * 0.8, 0.31 * long, 0.16 * long], [0, r + long * 0.15, 0.44 * long, 0.065 * long], r * 0.3, true), TAIL],
    ...engines.flatMap((share) => [1, -1].map((s): Piece => { const x = half * share; return [hull([[0, 0.82], [0.12, 1], [0.6, 0.95], [1, 0.5]], r * 2.3, r * 0.58, [x * s, share * up - r * 1.25, front + x * LEAN + r * 0.1], 10), DARK]; })),
  ];
}

/** What each kind is made of. Sizes are meters, and all of them are only typical. */
const MAKES: Record<PlaneKind, () => Piece[]> = {
  jet: () => airliner({ long: 39, span: 35, r: 1.98, engines: [0.33] }),
  wide: () => airliner({ long: 66, span: 63, r: 2.95, engines: [0.31] }),
  four: () => airliner({ long: 71, span: 66, r: 3.2, engines: [0.34, 0.62] }),
  prop: () => [
    [hull(AIRLINER, 27, 1.4), HULL], [box(2.73, 0.2, 15, 0, 0.35, -2), DARK], ...wings([0.6, 1.4, -2, 2.6], [13.5, 1.5, -1.2, 1.4], 0.45),
    [wing([0, 0.9, 8.6, 4.4], [0, 5.6, 11.6, 2.2], 0.4, true), TAIL], ...wings([0, 5.6, 11.4, 2], [3.7, 5.6, 12.1, 1.1], 0.25),
    ...[1, -1].flatMap((s): Piece[] => [[hull([[0, 0.3], [0.2, 0.9], [0.7, 1], [1, 0.3]], 6.2, 0.7, [4 * s, 1, -2.3], 8), DARK], blades([4 * s, 1, -5.5], 6, 2, 0.45, SPIN.propeller)]),
  ],
  small: () => [
    [hull(AIRLINER, 17, 1.05), HULL], [box(2.05, 0.22, 6.5, 0, 0.3, -2.4), DARK], ...wings([0.4, -0.75, -0.6, 3.6], [8.4, -0.2, 3, 1], 0.3), ...wings([0, 3.5, 7.3, 1.6], [3, 3.5, 8.3, 0.7], 0.2),
    [wing([0, 0.6, 5, 3.2], [0, 3.6, 7.2, 1.7], 0.25, true), TAIL], ...[1, -1].map((s): Piece => [hull([[0, 0.8], [0.15, 1], [0.6, 0.95], [1, 0.5]], 3.2, 0.52, [1.55 * s, 0.45, 3.9], 8), DARK]),
  ],
  light: () => [
    [hull(LITTLE, 8.2, 0.72), HULL], [box(1.36, 0.5, 1.7, 0, 0.42, -0.7), DARK], ...wings([0, 0.86, -1.5, 1.6], [5.5, 1, -1.3, 1.15], 0.22),
    ...wings([0, 0.3, 3, 1.1], [1.75, 0.3, 3.3, 0.7], 0.12), [wing([0, 0.3, 2.5, 1.5], [0, 1.65, 3.3, 0.8], 0.12, true), TAIL], blades([0, -0.2, -4.15], 2, 0.95, 0.22, SPIN.propeller),
  ],
  glider: () => [
    [hull(LITTLE, 7, 0.4), HULL], [box(0.74, 0.25, 1.4, 0, 0.26, -1.6), DARK], ...wings([0, 0.3, -1, 0.95], [9, 0.75, -0.75, 0.4], 0.14), ...wings([0, 1.45, 3, 0.55], [1.3, 1.45, 3.1, 0.35], 0.08),
    [wing([0, 0.1, 2.5, 1], [0, 1.45, 2.9, 0.65], 0.1, true), HULL],
  ],
  helicopter: () => [
    [hull([[0, 0.1, -0.3], [0.08, 0.6, -0.2], [0.25, 0.95], [0.6, 1], [0.85, 0.7, 0.2], [1, 0.25, 0.4]], 6, 1.05, [0, 0, -1.6]), HULL], [box(1.95, 0.8, 1.9, 0, 0.2, -3), DARK], [hull([[0, 1.3], [1, 0.6]], 5.4, 0.27, [0, 0.55, 3.6], 8), HULL],
    [wing([0, 0.4, 5.3, 1.1], [0, 1.9, 6.1, 0.7], 0.16, true), TAIL], [box(1.1, 0.7, 2, 0, 1.2, -1.2), WING], ...[1, -1].map((s): Piece => [box(0.12, 0.12, 3.8, s * 0.95, -1.35, -1.6), DARK]),
    blades([0, 1.85, -1.4], 4, 5.3, 0.5, SPIN.rotor),
  ],
  balloon: () => [[new THREE.LatheGeometry([[0.6, -9], [2.5, -7.5], [7, -1.5], [8, 3], [6.8, 7], [3.8, 9.6], [0.01, 10.5]].map(([r, y]) => new THREE.Vector2(r, y)), 16), ROPE], [box(1.4, 1.2, 1.4, 0, -12, 0), DARK]],
};
/** How long each kind is, in meters, how high its highest part is over its middle, and the tips of its wings, where its lights are. */
export const sizeOf = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); const { min, max } = g.boundingBox!; return { long: Math.max(max.z - min.z, max.x - min.x, max.y - min.y), top: max.y, tip: max.x, tail: max.z }; };
/** The shape of an aircraft that flies toward -z, with its middle at 0. */
export const planeShape = (kind: PlaneKind) => join(MAKES[kind]());
