import * as THREE from "three";
import { quad } from "./bus-shapes.ts";

/** What each piece of a charging post is made of. The shader draws the rest: lights that say free or taken, a screen, lettering and dark glass. */
export const PART = { plain: 0, lamp: 1, screen: 2, print: 3, glass: 4 } as const;
export type Piece = [g: THREE.BufferGeometry, color: string, part?: number];
type Spot = readonly [number, number, number];
export const RUBBER = "#17191b", STEEL = "#b9bec1";

/** An upright block with round corners, from one height to another. */
export function block(w: number, d: number, low: number, high: number, r: number) {
  const s = new THREE.Shape(), x = w / 2, y = d / 2;
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return new THREE.ExtrudeGeometry(s, { depth: high - low, bevelEnabled: false, curveSegments: 3 }).rotateX(-Math.PI / 2).translate(0, low, 0);
}
/** An upright block over any outline, given as [x, z] seen from above. */
export const prism = (outline: [number, number][], low: number, high: number) => new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: high - low, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, low, 0);
export const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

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
export function louvres(w: number, low: number, high: number, z: number, color: string, pitch = 0.05, deep = 0.026, x = 0): Piece[] {
  const n = Math.max(1, Math.round((high - low) / pitch)), step = (high - low) / n, a = x - w / 2, b = x + w / 2, slat = step * 0.68;
  return Array.from({ length: n }, (_, i): Piece[] => { const y = low + i * step; return [[quad([a, y, z], [b, y, z], [b, y + slat, z - deep * 0.7], [a, y + slat, z - deep * 0.7]), color], [quad([a, y + slat, z - deep], [b, y + slat, z - deep], [b, y + step, z - deep], [a, y + step, z - deep]), "#0c0e0f"], [quad([a, y, z - deep], [b, y, z - deep], [b, y, z], [a, y, z]), "#0c0e0f"]]; }).flat();
}
/** A post that keeps cars away, with bands around it. */
export function bollard(x: number, z: number, high: number, r: number, base: string, bands: [low: number, high: number, color: string][]): Piece[] {
  const tube = (a: number, b: number, wide: number, color: string): Piece => [new THREE.CylinderGeometry(wide, wide, b - a, 10).translate(x, (a + b) / 2, z), color];
  return [tube(-0.2, high, r, base), ...bands.map(([a, b, color]) => tube(a, b, r + 0.002, color))];
}

/** Lettering, with how wide each word is for its height. The words are drawn in an ordinary typeface, and never as anyone's logo. */
const WORDS: Record<string, [wide: number, font: string]> = {
  IONITY: [4.6, "600"], mer: [2.3, "300"], EnBW: [2.9, "600"], erenja: [3.1, "italic 400"], "HIGH POWER CHARGER": [8, "600"], "300 kW": [3.6, "800"], Ladestation: [5.4, "700"], "EnBW mobility+": [7, "500"], car: [2, ""], bolt: [0.7, ""],
};
const COLS = 2, ROWS = Math.ceil(Object.keys(WORDS).length / COLS), CELL = [512, 64] as const;
/** A word that looks toward +z, with its middle at `x` and `y`. `up` turns it, so that it reads from the bottom to the top. Several colors follow each other along it. */
export function word(text: string, high: number, x: number, y: number, z: number, color: string | string[], up = false): Piece[] {
  const i = Object.keys(WORDS).indexOf(text), [wide] = WORDS[text], list = [color].flat(), share = wide / 8, u = (t: number) => ((i % COLS) + 0.5 + (t - 0.5) * share) / COLS, top = 1 - Math.floor(i / COLS) / ROWS, w = wide * high;
  return list.map((c, k) => {
    const [a, b] = [k / list.length, (k + 1) / list.length], g = quad([(a - 0.5) * w, -high / 2, 0], [(b - 0.5) * w, -high / 2, 0], [(b - 0.5) * w, high / 2, 0], [(a - 0.5) * w, high / 2, 0], [u(a), top - 1 / ROWS, u(b), top]);
    return [(up ? g.rotateZ(Math.PI / 2) : g).translate(x, y, z), c, PART.print];
  });
}
/** All the words on one picture, white on nothing. */
export function wordSheet() {
  const canvas = typeof document === "undefined" ? null : Object.assign(document.createElement("canvas"), { width: COLS * CELL[0], height: ROWS * CELL[1] }), g = canvas?.getContext("2d");
  if (!canvas || !g) return new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  g.fillStyle = g.strokeStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  Object.entries(WORDS).forEach(([text, [wide, font]], i) => {
    g.save(); g.translate(((i % COLS) + 0.5) * CELL[0], Math.floor(i / COLS) * CELL[1]);
    if (text === "car") {
      // A car from the side with a cable, as signs for charging show it.
      g.lineWidth = 4; g.lineJoin = g.lineCap = "round";
      g.stroke(new Path2D("M-46 46h-6v-13q2-6 12-8l18-3 14-13h28l18 14q12 2 16 8v15h-8M-26 46h46")); g.stroke(new Path2D("M-46 46a10 10 0 0 0 20 0a10 10 0 0 0-20 0M20 46a10 10 0 0 0 20 0a10 10 0 0 0-20 0M-22 22h48"));
    } else if (text === "bolt") g.fill(new Path2D("M8 6-16 36h12L-8 58 16 28H4z"));
    else { g.font = `${font} 52px "Avenir Next", "Segoe UI", Roboto, Arial, sans-serif`; g.scale((wide * CELL[1] - 8) / g.measureText(text).width, 1); g.fillText(text, 0, 49); }
    g.restore();
  });
  const t = new THREE.CanvasTexture(canvas); t.anisotropy = 4;
  return t;
}
