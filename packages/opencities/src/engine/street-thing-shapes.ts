import * as THREE from "three";
import { FENCES } from "./fences.ts";
import { benchShape, join } from "./bus-shapes.ts";

/** What each piece is made of. The shader draws the rest. */
export const PART = { plain: 0, lamp: 1, stripes: 2, glass: 3 } as const;
type Piece = [g: THREE.BufferGeometry, color: string, part?: number];
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** An upright pipe from `y0` to `y1`, `r0` thick at its foot and `r1` at its top. */
const pipe = (r0: number, r1: number, y0: number, y1: number, sides = 8, x = 0, z = 0) => new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1).translate(x, (y0 + y1) / 2, z);
/** The same without its ends, for pieces that stand on each other. */
const ring = (r0: number, r1: number, y0: number, y1: number, sides = 12) => new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1, true).translate(0, (y0 + y1) / 2, 0);
/** Marks the corners that go up and down with the height of a post: those above `from` meters. */
function lifted(g: THREE.BufferGeometry, from: number) { const at = g.attributes.position; g.setAttribute("aLift", new THREE.Float32BufferAttribute(Array.from({ length: at.count }, (_, i) => Number(at.getY(i) > from)), 1)); return g; }
const still = (g: THREE.BufferGeometry) => lifted(g, Infinity);

const STEEL = "#7f878a", ZINC = "#979e9d", GLASS = "#e9e6da";
/** An upright post of galvanized steel that gets thinner toward its top, with its small door. It is one meter high here, and the shader makes it as tall as it is. */
const mast = (color: string, foot: number, top: number): Piece[] => [[ring(foot, top, -0.3, 1), color], [ring(foot + 0.006, foot + 0.004, -0.3, 0.05), color], [box(0.055, 0.26, 0.02, 0, 0.6, foot - 0.008), "#8a9190"]];
/** A lamp on top of its post, as in the streets with homes: a cone of white glass that gets wider toward its flat hat. */
export function postLamp() {
  return lifted(join([
    ...mast(ZINC, 0.058, 0.038), [ring(0.05, 0.05, 0.93, 1.02), ZINC], [ring(0.055, 0.105, 1.02, 1.07, 14), "#5d625f"],
    [ring(0.1, 0.205, 1.07, 1.52, 18), GLASS, PART.lamp], [ring(0.205, 0.32, 1.52, 1.535, 20), "#d9dad4", PART.lamp], [ring(0.32, 0.315, 1.535, 1.555, 20), "#a4aaa9"], [ring(0.315, 0.05, 1.555, 1.62, 20), "#8b9291"],
  ]), 0.9);
}
/** A lamp of clear glass on a dark cone, under a wide shade that is white from below, as in the streets built since about 2010. */
export function dishLamp() {
  return lifted(join([
    ...mast(ZINC, 0.057, 0.038), [ring(0.045, 0.05, 0.95, 1.01, 12), "#34383a"], [ring(0.05, 0.125, 1.01, 1.16, 14), "#34383a"], [ring(0.13, 0.13, 1.16, 1.2, 14), "#2b2f31"],
    [ring(0.124, 0.124, 1.2, 1.6, 16), "#dfe3e0", PART.glass], [ring(0.14, 0.21, 1.6, 1.625, 20), "#eeeae0", PART.lamp], [ring(0.21, 0.23, 1.625, 1.632, 20), "#c9c7be", PART.lamp], [ring(0.23, 0.415, 1.632, 1.605, 22), "#efece2", PART.lamp],
    [ring(0.415, 0.415, 1.605, 1.62, 22), "#3a3f42"], [ring(0.415, 0.09, 1.62, 1.7, 22), "#474c4f"], [ring(0.09, 0.02, 1.7, 1.72, 14), "#3a3f42"],
  ]), 0.9);
}
/** A mast that bends over the street in a wide curve and carries one long, thin lamp. */
export function bowLamp() {
  const MAST = "#85837c", bend = new THREE.CatmullRomCurve3([[0, 1, 0], [0, 1.7, 0.03], [0, 2.35, 0.26], [0, 2.75, 0.68], [0, 2.93, 1.1]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const long = (g: THREE.BufferGeometry) => g.rotateX(-0.27).translate(0, 3.08, 1.72);
  return lifted(join([
    ...mast(MAST, 0.07, 0.047), [new THREE.TubeGeometry(bend, 14, 0.036, 8), MAST],
    [long(box(0.13, 0.045, 1.32, 0, 0.03, 0)), "#8f9290"], [long(box(0.085, 0.03, 1.32, 0, 0.066, 0)), "#7c807e"], [long(box(0.115, 0.045, 1.28, 0, -0.015, 0)), GLASS, PART.lamp],
  ]), 0.9);
}
/** A lamp on a bent arm over the street, as along the main roads. The arm reaches toward +z. */
export function armLamp() {
  const bend = new THREE.CatmullRomCurve3([[0, 1, 0], [0, 1.28, 0.03], [0, 1.5, 0.22], [0, 1.6, 0.55], [0, 1.62, 0.85]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return lifted(join([
    [pipe(0.09, 0.09, -0.3, 0.72, 9), STEEL], [pipe(0.1, 0.07, 0.72, 0.78, 9), STEEL], [pipe(0.062, 0.042, 0.78, 1, 9), STEEL], [new THREE.TubeGeometry(bend, 9, 0.036, 7), STEEL],
    [new THREE.SphereGeometry(1, 12, 8).scale(0.15, 0.065, 0.36).translate(0, 1.635, 1.05), "#8b9294"], [new THREE.CylinderGeometry(1, 1, 0.012, 14).scale(0.105, 1, 0.27).translate(0, 1.575, 1.07), GLASS, PART.lamp],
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
/** The stem of a round bush, a meter high here like the post of a lamp. */
const stem = () => lifted(join([[pipe(0.045, 0.03, -0.15, 1, 7), "#5f5346"]]), 0.9);
/** The post of a sign, a meter high here like that of a lamp. */
const post = (steel = "#9aa2a4", cap = "#6f7679") => lifted(join([[pipe(0.032, 0.032, -0.25, 1, 8), steel], [pipe(0.034, 0.01, 1, 1.015, 8), cap]]), 0.9);
/** The dark square post of a fence, as tall as `post`. */
const squarePost = () => lifted(join([[box(0.06, 1.25, 0.04, 0, 0.375, 0), "#31373c"], [box(0.066, 0.016, 0.046, 0, 1.006, 0), "#24292d"]]), 0.9);
/** The round post of a rail of pine, and the square one of a white fence. */
const woodPost = () => lifted(join([[pipe(0.05, 0.048, -0.25, 0.99, 9), "#8d7350"], [pipe(0.048, 0.02, 0.99, 1.005, 9), "#a58c66"]]), 0.9);
const whitePost = () => lifted(join([[box(0.09, 1.25, 0.09, 0, 0.375, 0), "#e6e5df"], [box(0.105, 0.02, 0.105, 0, 1.008, 0), "#d9d8d1"]]), 0.9);
/** Something flat that holds a sign, one meter wide and high, with its front toward +z. */
const face = () => { const g = new THREE.PlaneGeometry(1, 1); g.setAttribute("aColor", new THREE.Float32BufferAttribute(new Array(12).fill(1), 3)); g.setAttribute("aPart", new THREE.Float32BufferAttribute(new Array(4).fill(0), 1)); return still(g.toNonIndexed()); };
/** Panels of fences, one meter wide and high here. Each copy is stretched to the space between its posts. The shader draws the bars of a steel mat. */
const mesh = (paint: string) => join([[new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), paint]]);
const boards = () => join([...Array.from({ length: 14 }, (_, i): Piece => [box(0.052, 0.94, 0.02, (i + 0.5) / 14 - 0.5, 0.53, 0.02), i % 3 ? "#8f7352" : "#866b4c"]), ...[0.2, 0.82].map((y): Piece => [box(1, 0.07, 0.03, 0, y, -0.005), "#75593b"])]);
const rails = () => join([0.45, 0.9].map((y): Piece => [box(1, 0.1, 0.04, 0, y, 0.03), "#8a6f50"]));
const pole = () => join([[new THREE.CylinderGeometry(0.05, 0.05, 1, 9).rotateZ(Math.PI / 2).scale(1, 1.5, 1).translate(0, 0.94, 0.05), "#9a7f58"]]);
const whiteRails = () => join([0.3, 0.6, 0.9].map((y): Piece => [box(1, 0.1, 0.03, 0, y, 0), "#e9e8e2"]));
/** Its bars end in tips like spears. */
const spears = () => join([...[0.12, 0.84].map((y): Piece => [box(1, 0.03, 0.022, 0, y, 0), "#343b41"]), ...Array.from({ length: 11 }, (_, i): Piece[] => { const x = (i + 0.5) / 11 - 0.5; return [[new THREE.BoxGeometry(0.009, 0.93, 0.013).translate(x, 0.475, 0), "#3a4147"], [new THREE.ConeGeometry(0.014, 0.09, 4).translate(x, 0.985, 0), "#3a4147"]]; }).flat()]);

/** A railing of thin upright bars, a fifth of a meter above the ground. */
const bars = () => join([[box(1, 0.045, 0.045, 0, 0.98, 0), "#3a4147"], [box(1, 0.025, 0.02, 0, 0.16, 0), "#3a4147"], ...Array.from({ length: 15 }, (_, i): Piece => [box(0.007, 0.81, 0.014, (i + 0.5) / 15 - 0.5, 0.565, 0), "#40474d"])]);
/** The folded steel of a guard rail: two ribs with a groove between them, in front of its girders. */
const guard = () => join([[box(1, 0.13, 0.05, 0, 0.91, 0.07), "#a3a9aa"], [box(1, 0.15, 0.02, 0, 0.78, 0.055), "#868d8f"], [box(1, 0.13, 0.05, 0, 0.65, 0.07), "#a3a9aa"]]);
/** Long boards that lie on each other between two girders, every other one a little deeper. They reach into the ground, because it is never quite even. */
const noise = () => join(Array.from({ length: 7 }, (_, i): Piece => [box(1, i ? 1 / 6 : 0.2, i % 2 ? 0.09 : 0.12, 0, i ? (i - 0.5) / 6 : -0.1, 0), i ? (i % 2 ? "#7d7a6c" : "#8a8778") : "#8f8d86"]));
/** A wall under a cap that reaches out a little. */
const wall = (kind: string, paint: string, cap: string, thick = FENCES[kind].thick!) => join([[box(1, 1.3, thick, 0, 0.32, 0), paint], [box(1, 0.04, thick + 0.06, 0, 0.98, 0), cap]]);
/** The stake of a fence around a pasture, with four sides, because there are thousands of them. */
const stake = () => lifted(join([[pipe(0.05, 0.045, -0.25, 1.06, 4), "#7b6a51"]]), 0.9);
const girder = () => lifted(join([[box(0.1, 1.27, 0.07, 0, 0.375, 0), "#8b9192"]]), 0.9);
/** One step of a flight, a meter wide, deep and high here. */
const step = () => join([[box(1, 1, 1, 0, 0.5, 0), "#b4b1a8"]]);

export const SHAPES = { postLamp, armLamp, dishLamp, bowLamp, stem, bench: () => still(benchShape()), plainBench: () => still(plainBench()), picnic: () => still(picnic()), bin: () => still(bin()), letters: () => still(letters()), bollard: () => still(bollard()), post: () => post(), darkPost: () => post("#363c40", "#2b3033"), squarePost, woodPost, whitePost, face, wires: () => still(mesh("#5d6a63")), boards: () => still(boards()), rails: () => still(rails()), mats: () => still(mesh("#3a4146")), darkWires: () => still(mesh("#3d4347")), pole: () => still(pole()), whiteRails: () => still(whiteRails()), spears: () => still(spears()),
  strands: () => still(mesh("#6f7472")), bars: () => still(bars()), guard: () => still(guard()), noise: () => still(noise()), concrete: () => still(wall("concrete", "#a9a69e", "#b8b5ad")), plaster: () => still(wall("plaster", "#d3cbba", "#a9a294")), stone: () => still(wall("stone", "#96928a", "#a6a29a")), brick: () => still(wall("brick", "#96604b", "#b0a797")), stake, girder, step: () => still(step()) } as const;
export type ShapeName = keyof typeof SHAPES;
