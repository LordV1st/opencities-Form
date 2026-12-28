import * as THREE from "three";
import { car, type Car, type Model } from "./car-shapes.ts";
import { Coachwork, surface, type Surface } from "./coachwork.ts";

/** What each piece is made of. The shader draws the rest. */
export const PART = { plain: 0, sign: 7, text: 8, paving: 9, lamp: 10 } as const;
type Point = readonly [number, number, number];
type Corner = [number, number, number]; type Corners = [Corner, Corner, Corner, Corner];
type Piece = [g: THREE.BufferGeometry, color: string, part?: number];

/** Joins colored pieces into one shape. Triangles of a piece go on sharing their corners. */
export function join(list: Piece[]) {
  const many = (of: (g: THREE.BufferGeometry) => number) => list.reduce((sum, [g]) => sum + of(g), 0), count = many((g) => g.attributes.position.count), turns = many((g) => (g.index ?? g.attributes.position).count);
  const all = { position: new Float32Array(count * 3), normal: new Float32Array(count * 3), uv: new Float32Array(count * 2), aColor: new Float32Array(count * 3), aPart: new Float32Array(count) }, index = new (count > 65535 ? Uint32Array : Uint16Array)(turns), rgb = new THREE.Color();
  let o = 0, t = 0;
  for (const [piece, color, part = PART.plain] of list) {
    const { position, normal, uv } = piece.attributes, n = position.count;
    all.position.set(position.array, o * 3); all.normal.set(normal.array, o * 3); all.uv.set(uv.array, o * 2); all.aPart.fill(part, o, o + n);
    rgb.setStyle(color, THREE.LinearSRGBColorSpace);
    for (let i = o; i < o + n; i++) rgb.toArray(all.aColor, i * 3);
    for (let i = 0; i < (piece.index?.count ?? n); i++) index[t++] = o + (piece.index?.getX(i) ?? i);
    o += n; piece.dispose();
  }
  const g = new THREE.BufferGeometry().setIndex(new THREE.BufferAttribute(index, 1));
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2], ["aColor", 3], ["aPart", 1]] as const) g.setAttribute(name, new THREE.BufferAttribute(all[name], size));
  return g;
}
/** Asks in a shader what a spot is made of. */
export const isPart = (part: number) => `abs(vPart - ${part.toFixed(1)}) < 0.5`;

export const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** A flat piece with four corners: bottom left, bottom right, top right and top left, seen from its front. */
export function quad(a: Point, b: Point, c: Point, d: Point, [u0, v0, u1, v1]: number[] = [0, 0, 1, 1]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  g.computeVertexNormals();
  return g;
}
/** What the shape of a bus is made of, from close, from the map and from far away. */
export type Body = Pick<Model, "long" | "wide" | "tall" | "wheel" | "room" | "shape"> & { /** Meters from the front to each axle. */ axles: [number, number] };
const WHITE = "#f3f3f0", BLACK = "#0e1012", TRIM = "#23282c", GLASS = "#20272c";

/** Two leaves of a door on the right. They slide out and apart. Behind them is the inside of the bus. */
function leaves(k: Coachwork, s: Surface, a: number, b: number, low: number, high: number) {
  const m = (a + b) / 2, rows = (y0: number, y1: number, z0: number, z1: number): [number, number, number][] => [0, 0.25, 0.5, 0.75, 1].map((t) => [y0 + (y1 - y0) * t, z0, z1]);
  if (!k.detail) { k.paint(GLASS, "glass").sides(s, [[low, a, b], [high, a, b]], 0.02, 2, -1); return; }
  k.paint("#5a5c58", "open").sides(s, rows(low - 0.06, high, a, b), 0.004, 3, -1);
  for (const [z0, z1, way] of [[a, m, -1], [m, b, 1]] as const) k.door(way * (b - a) * 0.46, 0.09, () => {
    k.paint(BLACK, "lens").sides(s, rows(low - 0.06, high, z0, z1), 0.02, 2, -1).paint(GLASS, "glass").sides(s, rows(low + 0.04, high - 0.08, z0 + 0.05, z1 - 0.05), 0.024, 2, -1);
    if (k.detail > 1) k.paint("#e3b21c", "plain").bar([-s.wide(m, 1.3) - 0.045, 0.85, m + way * 0.1], [-s.wide(m, 1.3) - 0.045, 1.75, m + way * 0.1], 0.016, 6);
  });
}

/** A low-floor city bus of twelve meters, with doors on the right. */
const cityBus: Body = {
  long: 12, wide: 2.55, tall: 3.2, axles: [2.7, 8.6], wheel: 0.48, room: { half: 1.2, low: 1.08, high: 2.62, back: -5.7, front: 5.75, seats: [4.05, 0.78, 12] },
  shape(detail) {
    const k = new Coachwork(detail), full = detail > 1, w = 1.275, s = surface({
      top: [[-6, 2.94], [-5.8, 3.04], [5.5, 3.05], [5.8, 3.0], [6, 2.9]], belt: [[-6, 1.05], [6, 1.05]], half: [[-6, 1.2], [-5.6, w], [5.3, w], [6, 1.2]], low: [[-6, 0.4], [-5, 0.32], [5.2, 0.32], [6, 0.3]],
      nose: [[0.3, 5.92], [0.7, 5.99], [1.1, 6], [2.3, 5.94], [3.05, 5.78]], tail: [[0.3, -5.92], [0.8, -6], [2.2, -5.97], [3.05, -5.88]], round: { nose: [0.32, 2.8], tail: [0.16, 3] }, lean: 0.025, crown: 0.17, soft: 0.12, tuck: 0.02, axles: [3.3, -2.6], wheel: 0.48, tire: 0.3, room: 0.07,
    }), high = 2.6, two = [1, -1] as const, doors: [number, number][] = [[4.36, 5.56], [-0.42, 0.92]];
    k.paint(WHITE, "paint").body(s, [2.4, 0.9, 0.45][detail], full ? [7, 4, 7] : detail ? [4, 2, 4] : [2, 1, 2]).belly(s);
    // One dark band of glass on each side, with thin gaps between the panes.
    for (const side of two) for (const [a, b] of side > 0 ? [[-5.6, 5.5]] : [[-5.6, -0.5], [1.0, 4.28]]) {
      const n = detail ? Math.max(1, Math.round((b - a) / 1.55)) : 1, pane = (z0: number, z1: number, y0: number, y1: number, out: number, m: number) => k.pane(s, [z0, z1], [z0, z1], () => y0, () => y1, out, m, 2, side);
      if (detail) { k.paint(BLACK, "lens"); pane(a, b, 1.1, high, 0.004, 12); }
      for (let i = 0; i < n; i++) {
        const z0 = a + ((b - a) * i) / n + 0.025, z1 = a + ((b - a) * (i + 1)) / n - 0.025;
        k.paint(GLASS, "glass"); pane(z0, z1, 1.14, high - 0.05, 0.007, 2);
        // A small part at the top that tilts open.
        if (full && i % 2) { k.paint(BLACK, "seam"); pane(z0 + 0.05, z1 - 0.05, 2.16, 2.185, 0.0095, 1); }
      }
    }
    for (const [a, b] of doors) leaves(k, s, a, b, 0.42, 2.52);
    // The front: one large pane that also covers the display, the lamps, and the number.
    const front = (rows: [number, number, number][], out: number, n: number, both = false) => k.end(s, 1, rows, out, n, both), back = (rows: [number, number, number][], out: number, n: number, both = false) => k.end(s, -1, rows, out, n, both);
    if (detail) { k.paint(BLACK, "lens"); front([[0.98, -1.12, 1.12], [2.86, -1.02, 1.02]], 0.004, 10); }
    k.paint(GLASS, "glass"); front([[1.03, -1.09, 1.09], [2.44, -1.04, 1.04]], 0.008, 10);
    k.across(s, 0.92, 2.49, 2.78);
    if (detail) {
      k.paint("#39404a", "lens"); front([[0.56, 0.72, 1.17], [0.88, 0.8, 1.18]], 0.004, 6, true);
      k.paint("#f2f4f5", "head"); front([[0.82, 0.84, 1.15], [0.845, 0.84, 1.15]], 0.009, 5, true); for (const x of [0.86, 1.02]) front([[0.62, x - 0.03, x + 0.03], [0.65, x - 0.055, x + 0.055], [0.71, x - 0.055, x + 0.055], [0.74, x - 0.03, x + 0.03]], 0.0085, 2, true);
      k.paint(TRIM, "plain"); front([[0.36, -0.98, 0.98], [0.47, -1.06, 1.06]], 0.004, 8); k.paint("#eceeec", "plate"); front([[0.52, -0.26, 0.26], [0.63, -0.26, 0.26]], 0.014, 2);
    } else { k.paint("#e8ebec", "head"); front([[0.58, 0.75, 1.1], [0.86, 0.75, 1.1]], 0.02, 2, true); }
    // Behind: a window, the lid over the engine, and the lamps on top of each other.
    k.paint(GLASS, "glass"); back([[1.72, -0.98, 0.98], [2.5, -0.95, 0.95]], 0.008, 6);
    k.paint(detail ? "#5d0f10" : "#8f1712", detail ? "lens" : "tail"); back([[0.78, 0.98, 1.16], [1.46, 0.98, 1.16]], 0.005, 2, true);
    k.words([[-0.26, 2.58, s.back(0.2, 2.6) - 0.03], [0.26, 2.58, s.back(0.2, 2.6) - 0.03], [0.26, 2.8, s.back(0.2, 2.8) - 0.03], [-0.26, 2.8, s.back(0.2, 2.8) - 0.03]].map(([x, y, q]) => [-x, y, q] as Corner) as Corners, [0, 0, -1], [0, 0, 0.27, 1]);
    if (detail) {
      k.paint("#b3191a", "tail"); back([[1.2, 1.0, 1.14], [1.43, 1.0, 1.14]], 0.01, 2, true); k.paint("#d8791d", "amber"); back([[1.02, 1.0, 1.14], [1.16, 1.0, 1.14]], 0.01, 2, true); k.paint("#dcdedd", "white"); back([[0.82, 1.0, 1.14], [0.97, 1.0, 1.14]], 0.01, 2, true);
      k.paint(TRIM, "plain"); back([[0.44, -1.0, 1.0], [0.52, -1.06, 1.06]], 0.005, 6); k.paint("#eceeec", "plate"); back([[0.55, -0.26, 0.26], [0.66, -0.26, 0.26]], 0.014, 2);
      k.paint("#7d1512", "tail"); back([[2.86, 0.6, 0.84], [2.89, 0.6, 0.84]], 0.012, 2, true);
    }
    // The line and where it goes, also beside the front door.
    const q = -s.wide(3.5, 2.3) - 0.02;
    k.words([[q, 2.24, 2.7], [q, 2.24, 4.18], [q, 2.5, 4.18], [q, 2.5, 2.7]], [-1, 0, 0]);
    if (full) {
      k.paint(TRIM, "plain"); for (let i = 0; i < 6; i++) back([[0.8 + i * 0.11, -0.8, 0.8], [0.85 + i * 0.11, -0.8, 0.8]], 0.008, 4);
      k.paint(BLACK, "seam"); for (const y of [0.72, 1.56]) back([[y, -0.88, 0.88], [y + 0.01, -0.88, 0.88]], 0.004, 6);
      for (const side of two) {
        // Flaps along the bottom, lamps and reflectors.
        for (const z of [-5.2, -4.3, -3.5, -1.4, 1.7, 2.3]) if (side > 0 || z !== -0.4) k.lines(s, [[z, 0.36], [z, 0.92]], 0.008, side);
        k.lines(s, [[-5.5, 0.93], [-3.3, 0.93]], 0.008, side).lines(s, [[-1.95, 0.93], [side > 0 ? 2.6 : -0.5, 0.93]], 0.008, side);
        k.paint("#d8791d", "amber"); for (const z of [-5.0, -3.6, -1.2, 1.6, 4.1]) k.sides(s, [[0.74, z, z + 0.12], [0.79, z, z + 0.12]], 0.008, 1, side); k.paint(BLACK, "seam");
      }
      k.paint(TRIM, "plain"); for (const x of [0.62, -0.2]) k.bar([x, 1.02, s.front(Math.abs(x), 1.02) + 0.03], [x - 0.5, 1.62, s.front(Math.abs(x - 0.5), 1.62) + 0.03], 0.014, 5);
    }
    if (detail) {
      // Mirrors on arms, like the feelers of an insect.
      for (const e of two) { k.paint(TRIM, "plain").bar([e * 1.12, 2.78, 5.72], [e * 1.3, 2.7, 6.12], 0.028, 5).egg(e * 1.32, 2.4, 6.16, 0.12, 0.27, 0.08, 1.8, full ? 12 : 6, full ? 8 : 4); if (full) k.paint("#8b969d", "lens").flat([e * 1.32 - 0.09, 2.18, 6.075], [e * 1.32 + 0.09, 2.18, 6.075], [e * 1.32 + 0.09, 2.6, 6.075], [e * 1.32 - 0.09, 2.6, 6.075], [0, 0, -1]); }
      // On the roof: air conditioning, hatches, and a cover over the batteries.
      k.paint("#dfe0dd", "plain").box(-0.85, 0.85, 3.0, 3.24, 1.3, 3.5).box(-0.75, 0.75, 3.0, 3.2, -5.2, -3.7).paint("#c3c7c6", "plain").box(-0.4, 0.4, 3.0, 3.1, -0.7, 0.1).box(-0.4, 0.4, 3.0, 3.1, -3.0, -2.2);
      if (full) { k.paint("#4a5054", "hollow"); for (const x of [-0.42, 0.42]) k.sheet([[0.3, 0].map(() => [x, 3.245, 2.9] as Corner), ...Array.from({ length: 2 }, (_, j) => Array.from({ length: 2 }, (_, i) => [x + (i - 0.5) * 0.56, 3.245, 2.62 + j * 0.56] as Corner))].slice(1), [0, 1, 0]).sheet([0, 1].map((j) => [0, 1].map((i) => [x + (i - 0.5) * 0.56, 3.245, 1.62 + j * 0.56] as Corner)), [0, 1, 0]); }
    }
    k.axle(3.3, 1.25, 0.48, 0.28, { steers: true, spokes: 0, rim: 0.6 }).axle(-2.6, 1.25, 0.48, 0.3, { spokes: 0, twin: true, rim: 0.6 });
    return k;
  },
};

/** The screen with the line behind the top of the windshield, and a wide door on the right. */
const more = (car: { roof: [number, number] }, x: number, door?: [number, number]) => (k: Coachwork, s: Surface) => {
  const top = car.roof[0] - 0.07;
  k.across(s, x, top - x * 0.27, top);
  if (door) leaves(k, s, door[0], door[1], 0.5, car.roof[0] - 0.16);
};
const seat = { goods: false, spokes: 0 };
/** The tall one that volunteers drive as a small bus, and a van for a line that is called by phone. */
const small: Car = { ...seat, long: 7.2, wide: 1.03, tall: 2.74, axles: [2.62, 2.0], wheel: 0.35, bonnet: [1.02, 1.26], cowl: 2.86, brow: 2.08, stern: -3.4, roof: [2.6, 2.66], belt: [1.24, 1.24], back: [0.015, 0.08], posts: [[1.72, 1.72], [0.42, 0.42], [-0.86, -0.86], [-2.1, -2.1]], cuts: [1.7], last: [-3.4, -3.36], lean: 0.1, crown: 0.09, sill: 0.28, grille: [0.56, 0.74, 0.9], lamps: [0.6, 0.94, 0.8, 1.06], tails: [0.85, 0.97, 0.9, 1.36], seats: [1.62, 0.84, 6] };
const shuttle: Car = { ...seat, long: 5.1, wide: 0.97, tall: 1.94, axles: [1.62, 1.48], wheel: 0.335, bonnet: [0.96, 1.16], cowl: 1.78, brow: 1.02, stern: -2.36, roof: [1.84, 1.88], belt: [1.1, 1.12], back: [0.02, 0.12], posts: [[0.62, 0.6], [-0.62, -0.62]], last: [-2.24, -2.16], lean: 0.2, crown: 0.08, sill: 0.22, grille: [0.52, 0.7, 0.8], lamps: [0.52, 0.89, 0.76, 0.94], tails: [0.78, 0.92, 0.86, 1.3], seats: [0.55, 0.95, 3] };
const asBus = (c: Car, tall: number): Body => { const m = car(c); return { ...m, wide: m.wide * 2, tall, axles: [c.long / 2 - c.axles[0], c.long / 2 + c.axles[1]] }; };

export const BODIES: Record<"bus" | "small" | "van", Body> = { bus: cityBus, small: asBus({ ...small, more: more(small, 0.7, [0.46, 1.64]) }, 2.8), van: asBus({ ...shuttle, more: more(shuttle, 0.5) }, 1.95) };

/** A stop's pole: the round sign, a board with the name and the lines, and the timetable behind glass. It looks toward +z. */
export function poleShape() {
  const GREY = "#8d9497", list: Piece[] = [
    [new THREE.CylinderGeometry(0.032, 0.036, 3, 8).translate(0, 1.5, 0), GREY], [new THREE.CylinderGeometry(0.12, 0.14, 0.05, 10).translate(0, 0.025, 0), "#6f7679"], [new THREE.CylinderGeometry(0.23, 0.23, 0.02, 28).rotateX(Math.PI / 2).translate(0, 2.76, 0.045), "#0f7a43"],
    [box(0.56, 0.4, 0.022, 0, 2.28, 0.045), "#dfe2e0"], [box(0.46, 0.68, 0.05, 0, 1.42, 0.055), "#5d6569"],
  ];
  for (const s of [1, -1]) {
    const face = (w: number, y0: number, y1: number, z: number, uv: number[], color: string, part: number): Piece => [quad([-s * w, y0, z], [s * w, y0, z], [s * w, y1, z], [-s * w, y1, z], uv), color, part];
    list.push(face(0.225, 2.535, 2.985, 0.045 + s * 0.0115, [-1, -1, 1, 1], "#f3d21b", PART.sign), face(0.27, 2.09, 2.47, 0.045 + s * 0.0125, [0, 0.66, 1, 1], "#f6f6f2", PART.text), face(0.21, 1.1, 1.74, 0.055 + s * 0.0265, [0, 0, 1, 0.64], "#f6f6f2", PART.text));
  }
  return join(list);
}

/** The sign "only buses may drive in": a red ring, and a small plate with a bus below it. It looks toward +z. */
export function onlyBusesShape() {
  const disc = (r: number, z: number) => new THREE.CylinderGeometry(r, r, 0.012, 28).rotateX(Math.PI / 2).translate(0, 2.42, z), plate = (w: number, h: number, x: number, y: number, z: number, color: string): Piece => [box(w, h, 0.012, x, y, z), color];
  return join([
    [new THREE.CylinderGeometry(0.03, 0.034, 2.75, 8).translate(0, 1.375, 0), "#8d9497"], [disc(0.3, 0.04), "#c1121f"], [disc(0.215, 0.048), "#f5f5f1"],
    plate(0.5, 0.28, 0, 1.92, 0.04, "#1d1f20"), plate(0.48, 0.26, 0, 1.92, 0.044, "#f5f5f1"), plate(0.34, 0.12, 0, 1.935, 0.048, "#1d1f20"), ...[-0.1, 0, 0.1].map((x) => plate(0.07, 0.045, x, 1.955, 0.052, "#f5f5f1")),
    ...[-0.1, 0.1].map((x): Piece => [new THREE.CylinderGeometry(0.028, 0.028, 0.012, 12).rotateX(Math.PI / 2).translate(x, 1.87, 0.048), "#1d1f20"]),
  ]);
}

/** A shelter with a flat roof, open toward +z, `w` meters long and `d` deep. The glass is a shape of its own, because it is see-through. */
export function shelterShape(w: number, d: number, tall: number) {
  const METAL = "#878e92", x = w / 2 - 0.06, z = d / 2 - 0.08, bays = Math.max(2, Math.round(w / 1.6)), list: Piece[] = [], panes: Piece[] = [], pane = (a: Point, b: Point, c: Point, e: Point) => panes.push([quad(a, b, c, e), "#cfe2e6"]);
  const post = (px: number, pz: number) => list.push([box(0.08, tall, 0.08, px, tall / 2, pz), METAL]);
  for (let i = 0; i <= bays; i++) post(-x + (2 * x * i) / bays, -z);
  post(-x, z); post(x, z);
  if (w > 5) post(0, z);
  list.push([box(w + 0.3, 0.1, d + 0.45, 0, tall + 0.05, 0.05), "#a9afb1"], [box(w + 0.34, 0.16, 0.05, 0, tall + 0.03, d / 2 + 0.29), METAL], [box(w + 0.34, 0.16, 0.05, 0, tall + 0.03, -d / 2 - 0.17), METAL], [box(w - 0.4, 0.03, 0.12, 0, tall - 0.02, 0), "#f4efe2", PART.lamp]);
  for (const y of [0.16, 1.05, tall - 0.12]) { list.push([box(2 * x, 0.05, 0.04, 0, y, -z), METAL]); for (const s of [-1, 1]) list.push([box(0.04, 0.05, 2 * z, s * x, y, 0), METAL]); }
  for (let i = 0; i < bays; i++) { const a = -x + (2 * x * i) / bays + 0.05, b = -x + (2 * x * (i + 1)) / bays - 0.05; pane([a, 0.19, -z], [b, 0.19, -z], [b, tall - 0.15, -z], [a, tall - 0.15, -z]); }
  for (const s of [-1, 1]) pane([s * x, 0.19, -z + 0.05], [s * x, 0.19, z - 0.05], [s * x, tall - 0.15, z - 0.05], [s * x, tall - 0.15, -z + 0.05]);
  // Wire seats along the back wall, and the timetable at one side.
  const seats = Math.max(2, Math.floor((w * 0.55) / 0.55));
  list.push([box(seats * 0.55, 0.05, 0.05, -w * 0.12, 0.4, -z + 0.28), "#5e666a"]);
  for (let i = 0; i < seats; i++) { const sx = -w * 0.12 + (i - (seats - 1) / 2) * 0.55; list.push([box(0.46, 0.04, 0.4, sx, 0.46, -z + 0.34), "#3f6f9e"], [box(0.46, 0.42, 0.04, sx, 0.72, -z + 0.14), "#3f6f9e"]); }
  for (const s of [-1, 1]) list.push([box(0.05, 0.4, 0.05, -w * 0.12 + s * (seats * 0.55 * 0.4), 0.2, -z + 0.28), "#5e666a"]);
  list.push([box(0.9, 1.15, 0.05, w * 0.34, 1.45, -z + 0.06), "#5d6569"], [quad([w * 0.34 - 0.4, 0.93, -z + 0.09], [w * 0.34 + 0.4, 0.93, -z + 0.09], [w * 0.34 + 0.4, 1.97, -z + 0.09], [w * 0.34 - 0.4, 1.97, -z + 0.09], [0, 0, 1, 0.64]), "#f6f6f2", PART.text]);
  return { solid: join(list), glass: join(panes) };
}
/** A bench of slats, for a stop without a shelter. */
export const benchShape = () => join([...[0, 0.13, 0.26].map((z): Piece => [box(1.6, 0.04, 0.1, 0, 0.46, z - 0.13), "#8a6a47"]), ...[0.66, 0.8].map((y): Piece => [box(1.6, 0.1, 0.035, 0, y, -0.24), "#8a6a47"]), ...[-0.62, 0.62].flatMap((x): Piece[] => [[box(0.06, 0.45, 0.36, x, 0.225, 0), "#565d61"], [box(0.05, 0.45, 0.05, x, 0.66, -0.23), "#565d61"]])]);
/** A round litter bin on a foot, white at the station and grey elsewhere through its instance. */
export const binShape = () => join([[new THREE.CylinderGeometry(0.2, 0.17, 0.62, 14).translate(0, 0.52, 0), "#e6e8e6"], [new THREE.CylinderGeometry(0.21, 0.21, 0.05, 14).translate(0, 0.85, 0), "#4e565a"], [new THREE.CylinderGeometry(0.04, 0.09, 0.22, 8).translate(0, 0.11, 0), "#4e565a"]]);

/** The raised pavement of a platform, with a light curb toward the lane and the ribbed strip that blind people feel. `ring` and `edge` are in the scene's meters. */
export function platformShape(ring: [number, number][], edge: [number, number][], ground: (x: number, z: number) => number, height: number) {
  // A corner every two meters, so the pavement follows the ground as closely as the lane beside it.
  const flat = ring.flatMap(([x, z], i) => { const [u, v] = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(Math.hypot(u - x, v - z) / 2)); return Array.from({ length: n }, (_, k) => new THREE.Vector2(x + ((u - x) * k) / n, -(z + ((v - z) * k) / n))); });
  if (THREE.ShapeUtils.isClockWise(flat)) flat.reverse();
  const top = (x: number, z: number, up = height) => ground(x, z) + up, list: Piece[] = [], at = (v: THREE.Vector2, up?: number): Point => [v.x, top(v.x, -v.y, up), -v.y], around = new THREE.Box2().setFromPoints(flat);
  /** The part of a shape on one side of a line of the grid. */
  const cut = (shape: THREE.Vector2[], axis: "x" | "y", value: number, side: 1 | -1) => shape.flatMap((a, i) => {
    const b = shape[(i + 1) % shape.length], from = (a[axis] - value) * side, to = (b[axis] - value) * side, out = from >= 0 ? [a] : [];
    return from >= 0 !== to >= 0 ? [...out, a.clone().lerp(b, from / (from - to))] : out;
  });
  for (let x = around.min.x; x < around.max.x; x += 2) for (let y = around.min.y; y < around.max.y; y += 2) {
    const cell = cut(cut(cut(cut(flat, "x", x, 1), "x", x + 2, -1), "y", y, 1), "y", y + 2, -1);
    if (cell.length < 3) continue;
    const g = new THREE.BufferGeometry(), p = cell.slice(2).flatMap((c, k) => [cell[0], cell[k + 1], c]);
    g.setAttribute("position", new THREE.Float32BufferAttribute(p.flatMap((v) => at(v)), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(p.flatMap((v) => [v.x, v.y]), 2)); g.computeVertexNormals();
    list.push([g, "#b9b3a8", PART.paving]);
  }
  flat.forEach((a, i) => { const b = flat[(i + 1) % flat.length]; list.push([quad(at(a, -0.3), at(b, -0.3), at(b), at(a)), "#a8a59d"]); });
  // Along the lane, from the curb inward.
  for (let i = 1; i < edge.length; i++) {
    const [ax, az] = edge[i - 1], [bx, bz] = edge[i], l = Math.hypot(bx - ax, bz - az);
    if (l < 0.3) continue;
    const nx = (bz - az) / l, nz = -(bx - ax) / l, n = Math.max(1, Math.round(l / 2));
    for (let k = 0; k < n; k++) for (const [from, to, up, color] of [[0, 0.2, 0.018, "#d8d6cf"], [0.62, 0.92, 0.02, "#f0efe9"]] as const) {
      const p = (t: number, off: number): Point => { const x = ax + (bx - ax) * t + nx * off, z = az + (bz - az) * t + nz * off; return [x, top(x, z, height + up), z]; };
      const q = quad(p(k / n, from), p((k + 1) / n, from), p((k + 1) / n, to), p(k / n, to));
      if (q.attributes.normal.getY(0) < 0) { q.dispose(); list.push([quad(p((k + 1) / n, from), p(k / n, from), p(k / n, to), p((k + 1) / n, to)), color]); } else list.push([q, color]);
    }
  }
  return join(list);
}
