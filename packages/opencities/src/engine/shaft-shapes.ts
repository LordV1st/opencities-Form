import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box, join } from "./bus-shapes.ts";

type Piece = Parameters<typeof join>[0][number];

/** Half the width of the hole in the ground, which is square, and of the shaft in it, which is round. */
export const HALF = 5, ROUND = 3.6;
/** Where people stand in the cabin: how high their eyes are over its floor, and how far south of its middle. */
export const EYE = 1.62, BACK = 0.45;
/** How high its rim stands over the ground, and how wide it is. */
export const RIM = 0.7, CURB = 0.8;
/** How far down the walls are drawn. Nobody sees deeper from above. */
const DEEP = 70;
/** What the pieces of the shaft are made of. */
export const MADE = { plain: 0, /** Glows by itself. */ lamp: 1, /** Paint with stripes that warns people. */ stripes: 2, /** What grows on the ground, on the leaves that close the shaft. */ field: 3 } as const;
/** The green of the cabin and the oak of its rail are those of the scans in `inside/`. */
const STEEL = "#7d8488", DARK = "#33383c", RED = "#8c3a2c", GREEN = "#2f4a40", OAK = "#8a4f2c", CONCRETE = "#b3afa5", LIGHT = "#ffe3b8";
/** An upright pipe. */
const pipe = (r: number, y0: number, y1: number, x = 0, z = 0, sides = 10, top = r) => new THREE.CylinderGeometry(top, r, y1 - y0, sides).translate(x, (y0 + y1) / 2, z);
/** A square bar from one spot to another. */
const bar = (a: THREE.Vector3Tuple, b: THREE.Vector3Tuple, thick: number) => {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), way = to.clone().sub(from);
  return new THREE.BoxGeometry(thick, way.length(), thick).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize())).translate(...from.add(to).multiplyScalar(0.5).toArray());
};
const hoop = (r: number, thick: number, y: number, sides = 48) => new THREE.TorusGeometry(r, thick, 6, sides).rotateX(Math.PI / 2).translate(0, y, 0);

/** The curb around the hole, from `low`, which lies in the ground everywhere, the slab with the round opening, and the footbridge to where the cabin waits. */
export function rimShape(low: number) {
  const out = HALF + CURB, inner = HALF - 0.06, mid = (out + inner) / 2, wide = out - inner, high = RIM - low, y = (RIM + low) / 2, list: Piece[] = [];
  for (const s of [-1, 1]) list.push([box(2 * out, high, wide, 0, y, s * mid), CONCRETE], [box(wide, high, 2 * inner, s * mid, y, 0), CONCRETE], [box(2 * out, 0.06, 0.2, 0, RIM + 0.03, s * (HALF + 0.12)), "#d9b13a", MADE.stripes], [box(0.2, 0.06, 2 * HALF, s * (HALF + 0.12), RIM + 0.03, 0), "#d9b13a", MADE.stripes]);
  const slab = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector2(x * inner, z * inner)));
  slab.holes.push(new THREE.Path().absarc(0, 0, ROUND, 0, Math.PI * 2));
  list.push([new THREE.ShapeGeometry(slab, 32).rotateX(-Math.PI / 2).translate(0, RIM - 0.12, 0), CONCRETE], [hoop(ROUND + 0.05, 0.07, RIM - 0.1, 64), STEEL]);
  const end = CABIN.wide + 0.12, long = out - end, x = (out + end) / 2;
  list.push([box(long, 0.1, 1.3, x, RIM - 0.05, 0), STEEL]);
  for (const s of [-1, 1]) {
    list.push([box(long, 0.22, 0.1, x, RIM - 0.16, s * 0.65), GREEN], [box(long, 0.05, 0.05, x, RIM + 1.1, s * 0.64), OAK], [box(long, 0.03, 0.03, x, RIM + 0.58, s * 0.64), STEEL]);
    for (let p = end + 0.05; p < out; p += 1.2) list.push([box(0.045, 1.1, 0.045, p, RIM + 0.55, s * 0.64), GREEN]);
  }
  return join(list);
}
/** The wall below the opening: first concrete, and then the rock, with rings of steel and lamps. */
export function liningShape() {
  const tube = (from: number, to: number) => new THREE.LatheGeometry([new THREE.Vector2(ROUND, -from), new THREE.Vector2(ROUND, -to)], 64), list: Piece[] = [[tube(-RIM + 0.12, 3), CONCRETE], [tube(3, 9), "#a98d68"], [tube(9, DEEP), "#8f8d84"]];
  for (let y = 3; y < DEEP; y += 3) list.push([hoop(ROUND - 0.04, 0.09, -y), DARK]);
  for (let y = 5; y < DEEP; y += 6) for (const a of [1, 2.2, 4.1, 5.3]) list.push([box(0.16, 0.5, 0.16, Math.sin(a) * (ROUND - 0.12), -y, Math.cos(a) * (ROUND - 0.12)), LIGHT, MADE.lamp]);
  for (const s of [-1, 1]) list.push([box(0.16, DEEP, 0.16, s * 2.35, -DEEP / 2 + RIM, 0), STEEL]);
  return join(list);
}

/** How high the wheels of the tower are, and how thick they are around. */
export const WHEEL = { high: 14.2, round: 1.4 } as const;
/** The tower over the shaft, like that of a mine: two frames beside the hole and a truss across it. */
export function towerShape(low: number) {
  const list: Piece[] = [], x0 = HALF + CURB + 0.6, top = WHEEL.high - 1.1, deep = 1.7;
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) list.push([bar([s * (x0 + 1.6), low, z * 3.6], [s * x0, top + 0.8, z * deep], 0.4), RED], [bar([s * (x0 + 7), low, z * 3.6], [s * x0, top, z * deep], 0.34), RED]);
    for (const [y, half] of [[3.4, 3.15], [7.6, 2.5], [11.2, 1.95]]) { const x = s * (x0 + 1.6 * (1 - (y - low) / (top + 0.8 - low))); list.push([bar([x, y, -half], [x, y, half], 0.2), RED]); }
    list.push([bar([s * (x0 + 1.3), 3.4, -3.15], [s * (x0 + 0.8), 7.6, 2.5], 0.14), RED], [bar([s * (x0 + 0.8), 7.6, 2.5], [s * (x0 + 0.4), 11.2, -1.95], 0.14), RED]);
  }
  // The truss: four long bars with a zigzag between them.
  const many = 8, step = (2 * x0) / many;
  for (const z of [-deep, deep]) {
    for (const y of [top - 0.8, top + 0.8]) list.push([bar([-x0, y, z], [x0, y, z], 0.28), RED]);
    for (let i = 0; i < many; i++) { const a = -x0 + i * step, up = i % 2 ? 1 : -1; list.push([bar([a, top - 0.8 * up, z], [a + step, top + 0.8 * up, z], 0.14), RED], [bar([a, top - 0.8, z], [a, top + 0.8, z], 0.11), RED]); }
  }
  for (let i = 0; i <= many; i += 2) for (const y of [top - 0.8, top + 0.8]) list.push([bar([-x0 + i * step, y, -deep], [-x0 + i * step, y, deep], 0.13), RED]);
  // What the wheels rest on, and lamps that shine down into the hole.
  for (const s of [-1, 1]) list.push([box(1, 0.45, 0.45, 0, WHEEL.high, s * 0.7), DARK], [box(0.45, WHEEL.high - top, 0.28, 0, (WHEEL.high + top) / 2 + 0.2, s * 0.95), RED], [box(0.36, 0.28, 3.6, 0, top + 0.8, 0), DARK], [box(0.8, 0.12, 0.45, s * 3.4, top - 0.98, 0), LIGHT, MADE.lamp]);
  return join(list);
}
/** One of the two wheels, around an axle along z. */
export function wheelShape() {
  const r = WHEEL.round, list: Piece[] = [[new THREE.TorusGeometry(r, 0.08, 8, 36), DARK], [new THREE.TorusGeometry(r - 0.11, 0.055, 6, 36), RED], [new THREE.CylinderGeometry(0.18, 0.18, 0.46, 14).rotateX(Math.PI / 2), STEEL]];
  for (let i = 0; i < 8; i++) list.push([new THREE.BoxGeometry(0.08, r - 0.1, 0.08).translate(0, (r - 0.1) / 2, 0).rotateZ((i * Math.PI) / 4), RED]);
  return join(list);
}

/** What throws a shadow, in one shape. The wheels stand still in it, because nobody sees their spokes turn there. */
export const shadeShape = (parts: THREE.Mesh[]) => mergeGeometries(parts.map((p) => p.geometry.clone().translate(...p.position.toArray())))!;

/** How thick a leaf is, that closes the hole together with another one. */
export const LEAF = 0.4;
/** One of the two leaves, closed, with its hinge along the x axis and the rest toward +z. The field grows on it, and from below it is steel. */
export function leafShape() {
  const wide = 2 * HALF - 0.1, list: Piece[] = [[box(wide, LEAF * 0.5, HALF - 0.05, 0, -LEAF * 0.25, HALF / 2), "#85795f", MADE.field], [box(wide, LEAF * 0.3, HALF - 0.05, 0, -LEAF * 0.65, HALF / 2), "#6f767a"]];
  for (let i = 0; i <= 5; i++) list.push([box(0.16, 0.24, HALF - 0.3, -HALF + 0.25 + (i * (2 * HALF - 0.5)) / 5, -LEAF * 0.8 - 0.12, HALF / 2), "#59606a"]);
  for (const z of [0.4, HALF / 2, HALF - 0.35]) list.push([box(2 * HALF - 0.5, 0.28, 0.2, 0, -LEAF * 0.8 - 0.14, z), "#59606a"]);
  list.push([box(wide, LEAF * 0.8, 0.1, 0, -LEAF * 0.4, HALF - 0.02), "#d9b13a", MADE.stripes], [new THREE.CylinderGeometry(0.15, 0.15, 2 * HALF - 0.4, 10).rotateZ(Math.PI / 2), DARK]);
  return join(list);
}

/** The cabin, a cage of steel like that of a mine: half its width, and how high it is inside. Its floor is at 0. `site/scripts/blender/shaft/cage.py` makes the one that people ride in, with the same measures. */
export const CABIN = { wide: 1.75, tall: 2.7 } as const;
export function cabinShape() {
  const { wide: r, tall } = CABIN, list: Piece[] = [
    [pipe(r, -0.17, -0.02, 0, 0, 40), GREEN], [pipe(r - 0.03, -0.02, 0, 0, 0, 40), "#5d5148"], [hoop(r - 0.02, 0.035, 1.08), OAK],
    [pipe(r + 0.02, tall, tall + 0.14, 0, 0, 40), GREEN], [pipe(r - 0.02, tall + 0.14, tall + 0.5, 0, 0, 32, 0.12), STEEL], [pipe(0.17, tall + 0.3, tall + 0.62, 0, 0, 14), GREEN], [pipe(0.07, tall + 0.6, tall + 0.95, 0, 0, 10), STEEL],
  ];
  for (const y of [0.32, 0.52, 0.72, 0.92]) list.push([hoop(r - 0.02, 0.01, y), STEEL]);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4, b = (i * Math.PI) / 4; list.push([pipe(0.026, 0, 1.05, Math.sin(a) * (r - 0.02), Math.cos(a) * (r - 0.02), 4), GREEN], [pipe(0.04, tall - 0.15, tall - 0.05, Math.sin(b) * (r - 0.02), Math.cos(b) * (r - 0.02), 10), LIGHT, MADE.lamp]); }
  for (const deg of [67.5, 112.5, 247.5, 292.5]) { const a = (deg * Math.PI) / 180; list.push([pipe(0.034, 1.05, tall, Math.sin(a) * (r - 0.02), Math.cos(a) * (r - 0.02), 12), GREEN]); }
  return join(list);
}
