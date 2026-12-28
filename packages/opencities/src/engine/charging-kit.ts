import * as THREE from "three";
import { box, quad } from "./bus-shapes.ts";
import { letteringOf } from "./lettering.ts";

export { box };

/** What each piece of a charging post is made of. The shader draws the rest: lights that say free or taken, a screen, lettering and dark glass. */
export const PART = { plain: 0, lamp: 1, screen: 2, print: 3, glass: 4 } as const;
export type Piece = [g: THREE.BufferGeometry, color: string, part?: number];
type Spot = readonly [number, number, number];
export const RUBBER = "#17191b", STEEL = "#b9bec1";

/** An upright block with round corners, from one height to another. */
export const block = (w: number, d: number, low: number, high: number, r: number) => new THREE.ExtrudeGeometry(outline(w, d, r), { depth: high - low, bevelEnabled: false, curveSegments: 3 }).rotateX(-Math.PI / 2).translate(0, low, 0);
/** An upright block over any outline, given as [x, z] seen from above. */
export const prism = (outline: [number, number][], low: number, high: number) => new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: high - low, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, low, 0);

/** A rectangle with round corners as an outline. `foot` is the radius at the bottom, where it differs from the one at the top. */
function outline(w: number, h: number, r: number, foot = r) {
  const x = w / 2, y = h / 2, s = new THREE.Shape();
  return s.moveTo(-x + foot, -y).lineTo(x - foot, -y).absarc(x - foot, -y + foot, foot, -Math.PI / 2, 0, false).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false).lineTo(-x, -y + foot).absarc(-x + foot, -y + foot, foot, Math.PI, Math.PI * 1.5, false) as THREE.Shape;
}
/** A plate that looks toward +z, `deep` meters thick behind its front. `x` and `y` are its middle, and `z` its front. */
export const plate = (w: number, h: number, deep: number, r: number, x: number, y: number, z: number, foot = r) => new THREE.ExtrudeGeometry(outline(w, h, r, foot), { depth: deep, bevelEnabled: false, curveSegments: r > 0.05 || foot > 0.05 ? 6 : 3 }).translate(x, y, z - deep);
/** The same with an opening, so only its border is there. */
export function frame(w: number, h: number, deep: number, r: number, border: number, x: number, y: number, z: number) {
  const s = outline(w, h, r); s.holes.push(outline(w - 2 * border, h - 2 * border, Math.max(0.001, r - border)));
  return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: r > 0.05 ? 6 : 3 }).translate(x, y, z - deep);
}
/** A flat shape that looks toward +z, with its corners as [x, y]. */
export const flat = (corners: [number, number][], z: number) => new THREE.ShapeGeometry(new THREE.Shape(corners.map(([x, y]) => new THREE.Vector2(x, y)))).translate(0, 0, z);
/** A flat upright piece in front, from one height to another. */
export const front = (w: number, y0: number, y1: number, z: number, color: string, part?: number, x = 0): Piece => [quad([x - w / 2, y0, z], [x + w / 2, y0, z], [x + w / 2, y1, z], [x - w / 2, y1, z]), color, part];
/** A round piece that looks toward +z, with its middle at `z`. */
export const disc = (r: number, thick: number, x: number, y: number, z: number, n = 14) => new THREE.CylinderGeometry(r, r, thick, n).rotateX(Math.PI / 2).translate(x, y, z);

/** Lights that belong to one point, or that every point has its own part of, from left to right. */
export function lamp(g: THREE.BufferGeometry, many: number, point?: number): Piece {
  const at = g.attributes.position, uv = g.attributes.uv;
  g.computeBoundingBox(); const { min, max } = g.boundingBox!;
  for (let i = 0; i < at.count; i++) uv.setXY(i, point === undefined ? (at.getX(i) - min.x) / (max.x - min.x || 1) : (Math.min(point, many - 1) + 0.5) / many, 0.5);
  return [g, "#ffffff", PART.lamp];
}
/** Moves pieces that were made around the middle, and turns them first. A quarter turn to the left makes +z look toward -x. */
export const put = (list: Piece[], x: number, y: number, z: number, turn = 0): Piece[] => list.map(([g, ...rest]) => [g.rotateY(turn).translate(x, y, z), ...rest]);
/** Pieces of the front on a side of the post, where -1 is on the left of someone in front of it. On the left +x is toward the front, and on the right toward the back. */
export const flank = (side: number, out: number, list: Piece[]) => put(list, side * out, 0, 0, (side * Math.PI) / 2);
/** Moves every corner of some pieces, such as onto a wall that leans. */
export function bend(list: Piece[], move: (p: THREE.Vector3) => void): Piece[] {
  const p = new THREE.Vector3();
  for (const [g] of list) { const at = g.attributes.position; for (let i = 0; i < at.count; i++) { move(p.fromBufferAttribute(at as THREE.BufferAttribute, i)); at.setXYZ(i, p.x, p.y, p.z); } g.computeVertexNormals(); }
  return list;
}

/** A thick cable through some spots. */
export const hose = (spots: Spot[], r = 0.016, color = RUBBER): Piece => [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spots.map((s) => new THREE.Vector3(...s)), false, "centripetal"), spots.length * 4, r, 6), color];
/** A plug in its holder, with the light around it. Its cable starts at the end of the grip, which `grip` gives. CHAdeMO has a round one, and the others a flat one. */
export function plug(x: number, y: number, z: number, kind: string, light: Piece | null, color = RUBBER): Piece[] {
  const round = kind === "CHAdeMO";
  return [
    ...(light ? [light] : []), [plate(0.09, 0.125, 0.012, 0.025, x, y, z + 0.004), "#0c0d0e"],
    [round ? disc(0.036, 0.1, x, y + 0.005, z + 0.05) : plate(0.062, 0.095, 0.085, 0.02, x, y + 0.005, z + 0.09), color],
    [new THREE.CylinderGeometry(0.019, 0.022, 0.15, 8).rotateX(-0.35).translate(x, y - 0.065, z + 0.115), color],
  ];
}
export const grip = (x: number, y: number, z: number): Spot => [x, y - 0.14, z + 0.14];
/** A socket with its lid, for people who bring their own cable. */
export const socket = (x: number, y: number, z: number, light: Piece | null, r = 0.042, lid = "#3b4146"): Piece[] => [...(light ? [light] : []), [disc(r, 0.022, x, y, z + 0.004), RUBBER], [disc(r * 0.8, 0.03, x, y, z + 0.004), lid], [box(r * 1.1, 0.012, 0.012, x, y - r * 0.45, z + 0.022), RUBBER]];
/** Slats that shed the rain, from one height to another, with a dark gap over each of them. */
export function louvres(w: number, low: number, high: number, z: number, color: string, pitch = 0.05, deep = 0.026): Piece[] {
  const n = Math.max(1, Math.round((high - low) / pitch)), step = (high - low) / n, a = -w / 2, b = w / 2, slat = step * 0.68;
  return Array.from({ length: n }, (_, i): Piece[] => { const y = low + i * step; return [[quad([a, y, z], [b, y, z], [b, y + slat, z - deep * 0.7], [a, y + slat, z - deep * 0.7]), color], [quad([a, y + slat, z - deep], [b, y + slat, z - deep], [b, y + step, z - deep], [a, y + step, z - deep]), "#0c0e0f"], [quad([a, y, z - deep], [b, y, z - deep], [b, y, z], [a, y, z]), "#0c0e0f"]]; }).flat();
}
/** A post that keeps cars away, with bands around it. */
export function bollard(x: number, z: number, high: number, r: number, base: string, bands: [low: number, high: number, color: string][]): Piece[] {
  const tube = (a: number, b: number, wide: number, color: string): Piece => [new THREE.CylinderGeometry(wide, wide, b - a, 10).translate(x, (a + b) / 2, z), color];
  return [tube(-0.2, high, r, base), ...bands.map(([a, b, color]) => tube(a, b, r + 0.002, color))];
}

/** What stands on the posts. The two signs are a flash, and a car from the side with a cable, as signs for charging show it. */
export const { word, sheet: wordSheet } = letteringOf({
  IONITY: [4.6, "600"], mer: [2.3, "300"], EnBW: [2.9, "600"], erenja: [3.1, "italic 400"], "HIGH POWER CHARGER": [8, "600"], "300 kW": [3.6, "800"], Ladestation: [5.4, "700"], "EnBW mobility+": [7, "500"], car: [2, ""], bolt: [0.7, ""],
  SO: [1.5, "800"], eSTATION: [3.7, "600"], "für E-Fahrzeuge": [5, "500"], "Regioladen+": [5.2, "500"], STADTWERKE: [5.2, "600"], OSTMÜNSTERLAND: [7.6, "600"],
}, PART.print, {
  car(g) {
    g.lineWidth = 4; g.lineJoin = g.lineCap = "round";
    g.stroke(new Path2D("M-46 46h-6v-13q2-6 12-8l18-3 14-13h28l18 14q12 2 16 8v15h-8M-26 46h46")); g.stroke(new Path2D("M-46 46a10 10 0 0 0 20 0a10 10 0 0 0-20 0M20 46a10 10 0 0 0 20 0a10 10 0 0 0-20 0M-22 22h48"));
  },
  bolt(g) { g.fill(new Path2D("M8 6-16 36h12L-8 58 16 28H4z")); },
});
