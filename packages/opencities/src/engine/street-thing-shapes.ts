import * as THREE from "three";
import { benchShape, join } from "./bus-shapes.ts";

/** What each piece is made of. The shader draws the rest. */
export const PART = { plain: 0, lamp: 1, stripes: 2 } as const;
type Piece = [g: THREE.BufferGeometry, color: string, part?: number];
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** An upright pipe from `y0` to `y1`, `r0` thick at its foot and `r1` at its top. */
const pipe = (r0: number, r1: number, y0: number, y1: number, sides = 8, x = 0, z = 0) => new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1).translate(x, (y0 + y1) / 2, z);
/** Marks the corners that go up and down with the height of a post: those above `from` meters. */
function lifted(g: THREE.BufferGeometry, from: number) { const at = g.attributes.position; g.setAttribute("aLift", new THREE.Float32BufferAttribute(Array.from({ length: at.count }, (_, i) => Number(at.getY(i) > from)), 1)); return g; }
const still = (g: THREE.BufferGeometry) => lifted(g, Infinity);

const STEEL = "#7f878a", GREY = "#4a5054";
/** A lamp on top of its post, as in the streets with homes: a flat hat over a ring of light. The post is one meter high here, and the shader makes it as tall as it is. */
export function postLamp() {
  return lifted(join([
    [pipe(0.075, 0.075, -0.3, 0.72, 9), GREY], [pipe(0.085, 0.06, 0.72, 0.76, 9), GREY], [pipe(0.045, 0.032, 0.76, 1, 9), GREY],
    [pipe(0.05, 0.1, 1, 1.07, 12), GREY], [pipe(0.1, 0.17, 1.07, 1.3, 14), "#e9e6da", PART.lamp], [pipe(0.27, 0.25, 1.3, 1.335, 18), GREY], [pipe(0.25, 0.05, 1.335, 1.4, 18), GREY],
  ]), 0.9);
}
/** A lamp on a bent arm over the street, as along the main roads. The arm reaches toward +z. */
export function armLamp() {
  const bend = new THREE.CatmullRomCurve3([[0, 1, 0], [0, 1.28, 0.03], [0, 1.5, 0.22], [0, 1.6, 0.55], [0, 1.62, 0.85]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return lifted(join([
    [pipe(0.09, 0.09, -0.3, 0.72, 9), STEEL], [pipe(0.1, 0.07, 0.72, 0.78, 9), STEEL], [pipe(0.062, 0.042, 0.78, 1, 9), STEEL], [new THREE.TubeGeometry(bend, 9, 0.036, 7), STEEL],
    [new THREE.SphereGeometry(1, 12, 8).scale(0.15, 0.065, 0.36).translate(0, 1.635, 1.05), "#8b9294"], [new THREE.CylinderGeometry(1, 1, 0.012, 14).scale(0.105, 1, 0.27).translate(0, 1.575, 1.07), "#e9e6da", PART.lamp],
  ]), 0.9);
}
/** A bench of slats without a back. */
const plainBench = () => join([...[0, 0.13, 0.26].map((z): Piece => [box(1.6, 0.045, 0.1, 0, 0.45, z - 0.13), "#8a6a47"]), ...[-0.62, 0.62].map((x): Piece => [box(0.06, 0.43, 0.34, x, 0.215, 0), "#565d61"])]);
/** A table with a bench on each side, of boards. */
const picnic = () => join([
  ...[-0.3, -0.15, 0, 0.15, 0.3].map((z): Piece => [box(1.8, 0.04, 0.135, 0, 0.74, z), "#927350"]), ...[-0.72, 0.72].flatMap((z): Piece[] => [-0.075, 0.075].map((o) => [box(1.8, 0.04, 0.13, 0, 0.45, z + o), "#8a6a47"])),
  ...[-0.62, 0.62].flatMap((x): Piece[] => [[box(0.07, 0.07, 1.6, x, 0.39, 0), "#6d5338"], [box(0.07, 0.07, 0.72, x, 0.69, 0), "#6d5338"], ...[-1, 1].map((s): Piece => [box(0.07, 0.84, 0.08, 0, 0, 0).rotateX(s * 0.42).translate(x, 0.36, s * 0.36), "#6d5338"])]),
]);
const bin = () => join([[pipe(0.035, 0.035, -0.1, 1.05, 8, 0, -0.2), STEEL], [pipe(0.16, 0.18, 0.38, 0.9, 14), "#5b6468"], [pipe(0.19, 0.19, 0.88, 0.92, 14), "#3c4346"]]);
/** A yellow letter box on its foot. The flap and the slot look toward +z. */
const letters = () => join([
  [box(0.1, 0.62, 0.1, 0, 0.29, -0.02), "#5b6062"], [box(0.3, 0.03, 0.3, 0, 0.015, 0), "#5b6062"], [box(0.48, 0.66, 0.34, 0, 0.92, 0), "#f2c200"], [box(0.5, 0.05, 0.37, 0, 1.27, 0.005), "#f7cd10"],
  [box(0.36, 0.045, 0.02, 0, 1.16, 0.168), "#23211a"], [box(0.4, 0.03, 0.06, 0, 1.2, 0.18), "#d9ad00"], [box(0.24, 0.17, 0.012, 0, 0.88, 0.171), "#f4f1e4"],
]);
const bollard = () => join([[pipe(0.045, 0.045, -0.1, 0.94, 10), "#ffffff", PART.stripes], [pipe(0.052, 0.02, 0.94, 0.985, 10), "#8d9497"], [pipe(0.06, 0.06, 0, 0.03, 10), "#8d9497"]]);
/** The post of a sign, a meter high here like that of a lamp. */
const post = () => lifted(join([[pipe(0.032, 0.032, -0.25, 1, 8), "#9aa2a4"], [pipe(0.034, 0.01, 1, 1.015, 8), "#6f7679"]]), 0.9);
/** The dark square post of a fence, as tall as `post`. */
const squarePost = () => lifted(join([[box(0.06, 1.25, 0.04, 0, 0.375, 0), "#31373c"], [box(0.066, 0.016, 0.046, 0, 1.006, 0), "#24292d"]]), 0.9);
/** Something flat that holds a sign, one meter wide and high, with its front toward +z. */
const face = () => { const g = new THREE.PlaneGeometry(1, 1); g.setAttribute("aColor", new THREE.Float32BufferAttribute(new Array(12).fill(1), 3)); g.setAttribute("aPart", new THREE.Float32BufferAttribute(new Array(4).fill(0), 1)); return still(g.toNonIndexed()); };
/** Panels of fences, one meter wide and high here. Each copy is stretched to the space between its posts. The shader draws the bars of a steel mat. */
const mesh = (color: string) => join([[new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), color]]);
const boards = () => join([...Array.from({ length: 14 }, (_, i): Piece => [box(0.052, 0.94, 0.02, (i + 0.5) / 14 - 0.5, 0.53, 0.02), i % 3 ? "#8f7352" : "#866b4c"]), ...[0.2, 0.82].map((y): Piece => [box(1, 0.07, 0.03, 0, y, -0.005), "#75593b"])]);
const rails = () => join([0.45, 0.9].map((y): Piece => [box(1, 0.1, 0.04, 0, y, 0.03), "#8a6f50"]));

export const SHAPES = { postLamp, armLamp, bench: () => still(benchShape()), plainBench: () => still(plainBench()), picnic: () => still(picnic()), bin: () => still(bin()), letters: () => still(letters()), bollard: () => still(bollard()), post, squarePost, face, wires: () => still(mesh("#5d6a63")), boards: () => still(boards()), rails: () => still(rails()), mats: () => still(mesh("#3a4146")) } as const;
export type ShapeName = keyof typeof SHAPES;
