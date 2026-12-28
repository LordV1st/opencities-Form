import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box, join } from "./bus-shapes.ts";
import { bend, flank, flat, front, louvres, plate, put } from "./charging-kit.ts";
import { letteringOf } from "./lettering.ts";
import { radiusAt, type Size, through } from "./turbine-shapes.ts";

/** What each piece of a turbine is made of. The shader draws the joints of a tower and the red on a blade, and lets thin pieces go from farther away. */
export const PART = { plain: 0, print: 1, steel: 2, concrete: 3, blade: 4, thin: 5, lamp: 6 } as const;
type Piece = [g: THREE.BufferGeometry, color: string, part?: number];
/** Draws something for one side of a house. `x` says where a spot along the house is on that side. */
type Side = (x: (z: number) => number) => Piece[];

const WHITE = "#e6e8e6", GREY = "#c9cdcc", DARK = "#33393d", BLACK = "#16191b", RED = "#b71f1a", METAL = "#9aa1a4", LAMP = "#c4231c", CONCRETE = "#bdbcb5", BARE = "#a3a29b", GALVANIZED = "#83888a";
/** The way a door looks, seen from above. */
const DOOR = 2.6;
const WORDS = letteringOf({ NORDEX: [5.2, "600"], TACKE: [4.6, "italic 800"], HSW: [2.4, "700"], "1000": [2.5, "700"], "NEG MICON": [6.6, "600"], Vestas: [4, "600"], "E-115": [3, "600"] });
export const wordSheet = WORDS.sheet;
const word = (...args: Parameters<typeof WORDS.word>): Piece[] => WORDS.word(...args).map(([g, color]) => [g, color, PART.print]);

/** The same on both sides of a house, `out` meters from its middle. */
const both = (out: number, draw: Side) => [1, -1].flatMap((side) => flank(side, out, draw((z) => -side * z)));
/** A thin line along a side. */
const line = (x0: number, y0: number, x1: number, y1: number, half: number, color: string, out = 0.015): Piece => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, a = (-dy / l) * half, b = (dx / l) * half; return [flat([[x0 - a, y0 - b], [x1 - a, y1 - b], [x1 + a, y1 + b], [x0 + a, y0 + b]], out), color]; };
/** A thin upright pole, or one that lies along x or z. */
const pole = (x: number, y0: number, y1: number, z: number, r = 0.025, color = METAL): Piece => [new THREE.CylinderGeometry(r, r, y1 - y0, 6).translate(x, (y0 + y1) / 2, z), color, PART.thin];
const across = (wide: number, y: number, z: number, r = 0.025, color = METAL): Piece => [new THREE.CylinderGeometry(r, r, wide, 6).rotateZ(Math.PI / 2).translate(0, y, z), color, PART.thin];
const beam = (x: number, y: number, z0: number, z1: number, r = 0.025, color = METAL): Piece => [new THREE.CylinderGeometry(r, r, z1 - z0, 6).rotateX(Math.PI / 2).translate(x, y, (z0 + z1) / 2), color, PART.thin];

/** A slice of a house: where it is, how wide it is at the bottom and the top, its lowest and highest point, how round its corners are, and how far its top leans toward the wind. */
type Slice = { z: number; wide: number; top?: number; low: number; high: number; soft?: number; lean?: number };
/** A house through slices from the back to the front, closed at both ends. Edges sharper than about 35 degrees stay edges. */
function shell(slices: Slice[], color = WHITE): Piece {
  const n = 4, count = n * 4, position: number[] = [], index: number[] = [];
  for (const { z, wide, top = wide, low, high, soft = 0.2, lean = 0 } of slices) {
    const r = Math.min(soft, (high - low) / 2.01, wide / 2.01, top / 2.01), corners = [[wide / 2, low, -1, 1], [top / 2, high, -1, -1], [-top / 2, high, 1, -1], [-wide / 2, low, 1, 1]];
    corners.forEach(([x, y, a, b], c) => { for (let i = 0; i < n; i++) { const t = ((c - 1 + i / (n - 1)) * Math.PI) / 2, yy = y + b * r + Math.sin(t) * r; position.push(x + a * r + Math.cos(t) * r, yy, z + (lean * (yy - low)) / (high - low)); } });
  }
  for (let s = 1; s < slices.length; s++) for (let i = 0; i < count; i++) { const o = (s - 1) * count, j = (i + 1) % count; index.push(o + i, o + j, o + count + j, o + i, o + count + j, o + count + i); }
  for (let i = 1; i < count - 1; i++) { const o = (slices.length - 1) * count; index.push(0, i + 1, i, o, o + i, o + i + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(slices.length * count * 2), 2)); g.setIndex(index);
  return [toCreasedNormals(g, 0.62), color];
}
/** A round body along z, through [z, radius] from the back to the front. `from` and `wide` cut a strip out of it, in radians around z, where 0 looks east. */
function turned(profile: [z: number, r: number][], color = WHITE, n = 28, from = 0, wide = 2 * Math.PI): Piece {
  return [new THREE.LatheGeometry(profile.map(([z, r]) => new THREE.Vector2(Math.max(r, 0.001), z)), n, from + Math.PI / 2, wide).rotateX(Math.PI / 2), color];
}
/** How thick a round body is at a spot along it. */
const thickAt = (profile: [z: number, r: number][], z: number) => { const i = Math.max(1, profile.findIndex(([at]) => at >= z)), [[z0, r0], [z1, r1]] = [profile[i - 1], profile[i]]; return THREE.MathUtils.lerp(r0, r1, z1 === z0 ? 1 : (z - z0) / (z1 - z0)); };
/** Lays small pieces that were drawn around y 0 against the side of a round body, at a height over its middle. */
const against = (r: number, y: number, list: Piece[]) => list.map(([g, ...rest]): Piece => [g.translate(0, 0, r).rotateX(-Math.asin(y / r)), ...rest]);

/** Slats in a wall that lies at z 0, from one height to another. */
const vents = (wide: number, low: number, high: number, color = "#a7aeb0", pitch = 0.14, deep = 0.05): Piece[] => louvres(wide, low, high, deep + 0.012, color, pitch, deep);
/** A hatch in the roof: a light lid in a dark frame. */
const hatch = (x: number, y: number, z: number, wide: number, deep = wide): Piece[] => [[box(wide, 0.05, deep, x, y + 0.01, z), DARK], [box(wide - 0.24, 0.09, deep - 0.24, x, y + 0.02, z), WHITE]];
/** The two red lights on a house that warns pilots, and a mast with the instruments that measure the wind. */
const lamps = ([x, y, z]: Size["lamps"]): Piece[] => [-1, 1].flatMap((s): Piece[] => [[new THREE.CylinderGeometry(0.13, 0.15, 0.12, 10).translate(s * x, y + 0.06, z), METAL], [new THREE.CylinderGeometry(0.11, 0.12, 0.24, 10).translate(s * x, y + 0.24, z), LAMP, PART.lamp]]);
function mast(x: number, y: number, z: number, high: number): Piece[] {
  return [pole(x, y, y + high, z, 0.03), [box(0.7, 0.04, 0.04, x, y + high * 0.82, z), METAL, PART.thin], ...[-0.33, 0.33].flatMap((d): Piece[] => [pole(x + d, y + high * 0.82, y + high * 0.82 + 0.22, z, 0.015, DARK), d < 0 ? [new THREE.CylinderGeometry(0.11, 0.11, 0.06, 8).translate(x + d, y + high * 0.82 + 0.24, z), DARK, PART.thin] : [box(0.02, 0.12, 0.34, x + d, y + high * 0.82 + 0.26, z - 0.08), DARK, PART.thin]])];
}
/** A rail around a rectangle on a roof. */
const rail = (wide: number, y: number, z0: number, z1: number, high = 0.9): Piece[] => [[-1, z0], [1, z0], [-1, z1], [1, z1]].map(([s, z]) => pole((s * wide) / 2, y, y + high, z)).concat([z0, z1].map((z) => across(wide, y + high, z)), [-1, 1].map((s) => beam((s * wide) / 2, y + high, z0, z1)));

type Look = (s: Size) => Piece[];
/** The newest houses of Nordex: a long box with red sides, a rack with coolers and lights on its tail, and hatches as the aerial photo shows them. */
const delta: Look = ({ back, front: to, wide, low, high }) => [
  shell([{ z: back + 0.25, wide: wide - 0.5, low: low + 0.35, high: high - 0.1, lean: -0.35, soft: 0.3 }, { z: back + 0.6, wide, low, high, lean: -0.35, soft: 0.35 }, { z: to - 0.5, wide, low, high, soft: 0.35 }, { z: to, wide: wide - 0.7, low: low + 0.35, high: high - 0.3, soft: 0.5 }]),
  ...both(wide / 2, (x) => [
    [flat([[x(back + 0.75), low + 0.42], [x(to - 0.55), low + 0.42], [x(to - 0.55), high - 0.4], [x(back + 0.5), high - 0.4]], 0.02), RED],
    ...[...Array(8)].map((_, i) => { const z = back + 1.9 + i * 1.32; return line(x(z), low + 0.42, x(z), high - 0.4, 0.02, "#8f1713", 0.03); }),
    line(x(back + 0.7), low + 0.98, x(to - 0.55), low + 0.98, 0.02, "#8f1713", 0.03), ...word("NORDEX", 1, x(back + 4.3), 0.25, 0.045, "#f3f4f2"),
  ]),
  // On the roof: the field over the generator, a hatch, two small ones, and the seams between the lids.
  [box(2.7, 0.06, 2.3, 0, high, to - 2.1), "#6d7477"], [box(2.3, 0.07, 0.08, 0, high + 0.01, to - 2.1), WHITE], [box(0.9, 0.08, 0.7, 0.6, high, to - 0.65), DARK],
  ...hatch(0, high, to - 4.7, 1.7), ...hatch(-0.75, high, to - 6.4, 0.95), ...hatch(0.75, high, to - 6.4, 0.95),
  ...[to - 3.6, to - 7.4, back + 2.6].map((z): Piece => [box(wide - 0.7, 0.02, 0.05, 0, high + 0.005, z), GREY]),
  // The rack on the tail.
  [box(wide - 0.5, 1.05, 0.5, 0, high + 0.55, back + 0.75), "#4b5357"], ...put(vents(wide - 0.8, high + 0.12, high + 1, "#6b7478"), 0, 0, back + 0.75), ...put(vents(wide - 0.8, high + 0.12, high + 1, "#6b7478"), 0, 0, back + 0.75, Math.PI),
  [box(wide - 0.3, 0.1, 0.9, 0, high + 1.12, back + 0.75), WHITE], ...[-1, 1].map((s): Piece => [box(0.12, 1.15, 0.9, s * (wide / 2 - 0.22), high + 0.55, back + 0.75), WHITE]),
  ...mast(0.4, high + 1.17, back + 0.7, 1.5), ...mast(-0.7, high + 1.17, back + 0.7, 1.1),
  // Behind: the doors through which the crane lifts parts.
  ...put([front(wide - 1.4, low + 0.7, high - 0.45, 0, GREY), line(0, low + 0.7, 0, high - 0.45, 0.025, METAL)], 0, 0, back + 0.05, Math.PI),
];
/** The Nordex N117: rounded and white behind, with red sides that end in a slant. */
const n117: Look = ({ back, front: to, wide, low, high }) => [
  shell([{ z: back, wide: wide - 1.3, low: -0.55, high: high - 0.45, soft: 0.6 }, { z: back + 0.35, wide: wide - 0.35, low: -0.95, high: high - 0.12, soft: 0.6 }, { z: back + 1, wide, low: -1.2, high, soft: 0.45 }, { z: back + 3.2, wide, low, high, soft: 0.35 }, { z: to - 0.5, wide, low, high, soft: 0.35 }, { z: to, wide: wide - 0.8, low: low + 0.4, high: high - 0.4, soft: 0.6 }]),
  ...both(wide / 2, (x) => [
    [flat([[x(back + 3.25), low + 0.4], [x(to - 0.45), low + 0.4], [x(to - 0.45), high - 0.4], [x(back + 1.7), high - 0.4], [x(back + 1.7), -0.72]], 0.02), RED],
    [flat([[x(back + 1.75), -0.35], [x(back + 3.5), -1.02], [x(back + 4.4), -1.02], [x(back + 1.75), 0]], 0.03), "#4a4f54"], ...word("NORDEX", 0.95, x(back + 5.6), 0.4, 0.04, "#f3f4f2"),
    ...[...Array(5)].map((_, i) => line(x(back + 1.05 + i * 0.13), -0.7, x(back + 1.05 + i * 0.13), 1.05, 0.045, DARK, 0.02)),
  ]),
  ...put([...Array(5)].map((_, i) => front(wide - 1.7, -0.2 + i * 0.28, -0.04 + i * 0.28, 0.02, DARK)), 0, 0, back, Math.PI),
  [box(2.4, 0.05, 2.4, 0, high, to - 1.8), "#aab0b2"], ...hatch(0.2, high, to - 0.9, 0.9), [box(0.08, 0.07, 2.4, -0.5, high, to - 1.8), WHITE], ...hatch(-0.6, high, back + 1.9, 0.8), ...hatch(0.45, high, back + 1.9, 0.8),
  ...rail(2.6, high, back + 0.8, back + 2.6, 0.75), ...mast(0.3, high, back + 0.8, 2), ...mast(-0.8, high, back + 0.8, 1.5),
  [new THREE.TorusGeometry(0.5, 0.02, 5, 16).rotateX(Math.PI / 2).translate(0.3, high + 1.9, back + 0.8), METAL, PART.thin],
];
/** The older houses of Nordex: a lying cylinder that gets thinner behind, with a collar over the tower. */
const cylinder: Look = ({ back, front: to, wide, neck, low, high }) => {
  const r = wide / 2, stand = Math.min(neck, r * 0.85), body: [number, number][] = [[back, 0], [back, r * 0.62], [back + 0.12, r * 0.7], [back * 0.45, r * 0.98], [back * 0.4, r], [to - 0.15, r], [to, r * 0.93], [to, 0]];
  return [
    turned(body), turned([[to, r * 0.8], [to + 0.3, r * 0.8]], DARK), turned([[to - 0.55, r + 0.012], [to - 0.5, r + 0.012]], METAL), turned([[back * 0.42, r + 0.012], [back * 0.42 + 0.05, r + 0.012]], METAL),
    [new THREE.CylinderGeometry(stand + 0.1, stand + 0.16, -low * 0.8, 24).translate(0, low * 0.67, 0), WHITE], [new THREE.CylinderGeometry(stand + 0.2, stand + 0.2, 0.1, 24).translate(0, low * 1.05, 0), GREY],
    ...both(0, (x) => [...against(r, r * 0.42, word("NORDEX", r * 0.56, x(back * 0.12), 0, 0.03, "#3a4247")), ...against(r, -r * 0.35, [front(0.5, -r * 0.16, r * 0.16, 0.02, DARK, 0, x(back * 0.33))])]),
    ...put([front(r * 0.7, -r * 0.35, r * 0.3, 0.02, DARK)], 0, 0, back, Math.PI), ...hatch(0, high - 0.03, back * 0.25, 0.7), ...hatch(0, high - 0.03, to - 0.8, 0.55),
    beam(0, high + 0.12, back - 0.5, back * 0.5, 0.03), pole(0, r * 0.75, high + 0.12, back * 0.55), ...mast(0, high * 0.72, back - 0.42, 0.9),
  ];
};
/** The NEG Micon NM 1000: the belly rises behind, and a hump with the cooler sits on the tail. */
const micon: Look = ({ back, front: to, wide, low, high }) => [
  shell([{ z: back, wide: wide - 0.9, low: -0.5, high: 0.55, soft: 0.12 }, { z: back + 0.45, wide: wide - 0.35, low: -0.72, high: high - 0.05, soft: 0.15 }, { z: -1.9, wide, low: low + 0.3, high, soft: 0.15 }, { z: -1.4, wide, low, high, soft: 0.2 }, { z: to - 0.35, wide, low, high: high + 0.05, soft: 0.25 }, { z: to, wide: wide - 0.5, low: low + 0.35, high: high - 0.2, soft: 0.4 }]),
  shell([{ z: back + 0.5, wide: wide - 0.9, low: 0.9, high: high + 0.25, soft: 0.1 }, { z: back + 0.95, wide: wide - 0.8, low: 0.9, high: high + 0.95, soft: 0.12 }, { z: back + 1.75, wide: wide - 0.8, low: 0.9, high: high + 0.95, soft: 0.12 }, { z: back + 2.05, wide: wide - 0.8, low: 0.9, high: high + 0.05, soft: 0.1 }]),
  [box(wide - 1.2, 0.62, 0.06, 0, high + 0.5, back + 1.93), BLACK],
  ...both(wide / 2, (x) => [line(x(back + 0.5), -0.28, x(to - 0.4), -0.62, 0.02, METAL), line(x(-1.65), -0.52, x(-1.65), high - 0.2, 0.015, GREY), ...word("NEG MICON", 0.52, x(-1.9), 0.42, 0.02, "#3c4f6b")]),
  ...hatch(0, high + 0.03, -0.9, 0.8), ...hatch(0, high + 0.04, 0.7, 0.7), ...mast(0.35, high + 0.93, back + 1.3, 1.1), pole(-0.4, high + 0.93, high + 2.4, back + 1.3),
];
/** The Tacke TW 600: a box whose roof is narrower than its floor, cut off below behind. */
const tacke600: Look = ({ back, front: to, wide, low, high }) => [
  shell([{ z: back, wide: wide - 0.1, top: wide - 0.7, low: 0.15, high: high - 0.08, soft: 0.05 }, { z: -1.75, wide, top: wide - 0.6, low, high, soft: 0.05 }, { z: to - 0.45, wide, top: wide - 0.6, low, high: high - 0.05, soft: 0.05 }, { z: to, wide: wide - 0.35, top: wide - 0.95, low: low + 0.1, high: high - 0.4, soft: 0.05 }]),
  [box(1.1, 0.14, 1.9, 0, high + 0.05, -2.2), WHITE], ...both(wide / 2, (x) => bend([...word("TACKE", 0.52, x(-0.95), 0.62, 0.03, "#4f8fc4"), line(x(back + 0.1), 0.12, x(to - 0.1), 0.12, 0.012, GREY, 0)], (p) => { p.z += 0.02 - (0.3 * (p.y - low)) / (high - low); })),
  ...put(vents(1.2, 0.4, 1, undefined, 0.12), 0, 0, back, Math.PI), ...hatch(0, high - 0.02, 0.2, 0.7), ...mast(0.45, high - 0.05, back + 0.25, 1.5), [new THREE.CylinderGeometry(1.24, 1.24, 0.12, 24).translate(0, low - 0.05, 0), DARK],
];
/** The Tacke TW 1.5: a wedge with round edges. */
const tacke1500: Look = ({ back, front: to, wide, low, high }) => [
  shell([{ z: back, wide: wide - 1.1, low: 0.1, high: high - 0.45, soft: 0.35 }, { z: back + 0.5, wide: wide - 0.5, low: -0.25, high: high - 0.1, soft: 0.4 }, { z: -2.4, wide, low: low + 0.1, high, soft: 0.45 }, { z: to - 0.7, wide, low, high: high - 0.05, soft: 0.45 }, { z: to, wide: wide - 0.6, low: low + 0.3, high: high - 0.4, soft: 0.7 }]),
  ...both(wide / 2, (x) => [line(x(-2.4), low + 0.55, x(to - 0.7), low + 0.55, 0.015, GREY), ...vents(1.1, 0.1, 0.8, undefined, 0.12).map(([g, ...rest]): Piece => [g.translate(x(-3.6), 0, 0), ...rest])]),
  ...hatch(0, high - 0.02, -0.4, 0.9), ...hatch(0, high - 0.03, -3.4, 1.1), ...rail(1.5, high - 0.05, back + 0.9, back + 2.2, 0.7), ...mast(0.5, high - 0.1, back + 0.9, 1.5),
];
/** The HSW 1000: an angular box, cut upward below its tail. */
const hsw: Look = ({ back, front: to, wide, low, high }) => {
  const own = "#dcdacd";
  return [
    shell([{ z: back, wide: wide - 0.5, low: 0.1, high: high - 0.1, soft: 0.06 }, { z: back + 0.35, wide: wide - 0.15, low: -0.35, high, soft: 0.06 }, { z: -2.5, wide, low, high, soft: 0.06 }, { z: to - 0.3, wide, low, high, soft: 0.06 }, { z: to, wide: wide - 0.25, low: low + 0.1, high: high - 0.2, soft: 0.06 }], own),
    ...both(wide / 2, (x) => [front(4, 0.18, 1.05, 0.012, "#e6e4d8", 0, x(-1.6)), ...word("HSW", 0.66, x(-1.6) - 0.95, 0.62, 0.025, "#2d4b86"), ...word("1000", 0.62, x(-1.6) + 0.85, 0.6, 0.025, "#8f9290"), line(x(-2.5), low + 0.04, x(-2.5), high - 0.05, 0.012, "#c3c1b3"), line(x(to - 0.5), low + 0.05, x(to - 0.5), high - 0.05, 0.012, "#c3c1b3")]),
    ...put(vents(1.6, 0.35, 1.15, "#c9c7ba", 0.14, 0.06), 0, 0, back, Math.PI), ...hatch(0, high - 0.02, -3.6, 0.9), ...hatch(0, high - 0.02, 0, 0.8), ...mast(0.4, high, back + 0.6, 1.2), [new THREE.CylinderGeometry(1.42, 1.42, 0.1, 26).translate(0, low - 0.04, 0), "#7d6f62"],
  ];
};
/** The AN Bonus 1.3 MW: long and slim, with a wider cooler on its tail. */
const bonus: Look = ({ back, front: to, wide, low, high }) => [
  shell([{ z: back + 1.4, wide: wide - 0.1, low: low + 0.25, high: high - 0.1, soft: 0.3 }, { z: -2, wide, low, high, soft: 0.35 }, { z: to - 0.6, wide, low, high, soft: 0.35 }, { z: to, wide: wide - 0.5, low: low + 0.25, high: high - 0.3, soft: 0.6 }]),
  shell([{ z: back, wide: wide + 0.35, low: -0.55, high: high - 0.05, soft: 0.12 }, { z: back + 1.35, wide: wide + 0.35, low: -0.55, high: high - 0.05, soft: 0.12 }, { z: back + 1.75, wide: wide - 0.1, low: -0.45, high: high - 0.2, soft: 0.12 }]),
  ...put(vents(wide - 0.1, -0.4, high - 0.25, METAL, 0.16, 0.08), 0, 0, back, Math.PI), ...both(wide / 2, (x) => [line(x(back + 1.9), 0.1, x(to - 0.6), 0.1, 0.014, GREY), line(x(-2), low + 0.2, x(-2), high - 0.2, 0.014, GREY)]),
  ...hatch(0, high - 0.02, -0.4, 0.8), ...hatch(0, high - 0.02, -3.2, 1), ...mast(0.5, high - 0.05, back + 0.9, 1.4),
];
/** The Südwind S46: a box that narrows toward its nose. */
const suedwind: Look = ({ back, front: to, wide, low, high }) => [
  shell([{ z: back, wide: wide - 0.3, low: low + 0.45, high: high - 0.15, soft: 0.2 }, { z: back + 0.3, wide, low: low + 0.25, high, soft: 0.25 }, { z: -1.8, wide: wide - 0.25, low, high, soft: 0.25 }, { z: to, wide: wide - 1.3, low: low + 0.25, high: high - 0.35, soft: 0.35 }]),
  ...put(vents(1.7, -0.3, 0.8, undefined, 0.14, 0.06), 0, 0, back, Math.PI), ...hatch(0, high - 0.02, -0.9, 0.8), ...hatch(0, high - 0.02, -3.6, 1), ...mast(0.6, high, back + 0.4, 1.3), ...both(wide / 2 - 0.03, (x) => [line(x(back + 0.4), low + 0.8, x(back + 3), low + 0.8, 0.014, GREY)]),
];
/** The V52 and V80 of Vestas: a box with cut edges. The larger one has dark stripes along its sides. */
const vestas: Look = ({ back, front: to, wide, low, high, blade }) => {
  const big = blade > 35, cut = big ? 0.3 : 0.2;
  return [
    shell([{ z: back, wide: wide - 0.5, low: low + 0.55, high: high - 0.25, soft: cut }, { z: back + 0.35, wide: wide - 0.05, low: low + 0.3, high, soft: cut }, { z: back * 0.45, wide, low, high, soft: cut }, { z: to - 0.5, wide, low, high, soft: cut }, { z: to, wide: wide - 0.4, low: low + 0.2, high: high - 0.25, soft: cut * 1.5 }]),
    ...both(wide / 2, (x) => [...(big ? [0.42, -0.42].map((y) => line(x(back + 0.6), y, x(to - 0.6), y, 0.09, "#2f4a6d")) : [line(x(back + 0.5), -0.35, x(to - 0.5), -0.35, 0.05, "#2f4a6d")]), ...word("Vestas", big ? 0.62 : 0.5, x(back * 0.42), big ? 0 : 0.25, 0.02, "#2f4a6d")]),
    ...put(vents(wide - 1, low + 0.9, high - 0.5), 0, 0, back, Math.PI), ...hatch(0, high - 0.02, to - 1.1, big ? 1 : 0.7), ...hatch(-wide * 0.2, high - 0.02, back * 0.5, big ? 1 : 0.7), ...hatch(wide * 0.22, high - 0.02, back * 0.5, big ? 1 : 0.7),
    ...mast(0.4, high, back + 0.7, 1.4), ...mast(-0.5, high, back + 0.7, 1),
  ];
};
/** The Vestas V172: a long box with a tall cooler across its tail. */
const enventus: Look = ({ back, front: to, wide, low, high }) => [
  shell([{ z: back, wide: wide - 0.3, low: low + 0.3, high: high - 0.1, soft: 0.2 }, { z: back + 0.4, wide, low, high, soft: 0.25 }, { z: to - 0.7, wide, low, high, soft: 0.25 }, { z: to, wide: wide - 0.9, low: low + 0.4, high: high - 0.4, soft: 0.6 }]),
  ...both(wide / 2, (x) => [...[-7, -3.4, 0.2].map((z) => line(x(z), low + 0.1, x(z), high - 0.1, 0.02, GREY)), line(x(back + 0.4), low + 1, x(to - 0.7), low + 1, 0.015, GREY), ...word("Vestas", 1.15, x(-5.2), 0.55, 0.025, "#2f4a6d")]),
  // The cooler: dark fields in a white frame, on legs.
  [box(wide + 0.2, 0.14, 0.7, 0, high + 3.1, back + 1.1), WHITE], [box(wide + 0.2, 0.12, 0.7, 0, high + 0.5, back + 1.1), WHITE], ...[-1, -1 / 3, 1 / 3, 1].map((s): Piece => [box(0.12, 3.1, 0.7, s * (wide / 2 + 0.05), high + 1.55, back + 1.1), WHITE]), [box(wide, 2.5, 0.3, 0, high + 1.8, back + 1.1), "#3f474b"],
  ...hatch(0, high - 0.02, 1.4, 1.4), ...hatch(-0.9, high - 0.02, -3, 1.1), ...hatch(0.9, high - 0.02, -3, 1.1), ...mast(0, high + 3.17, back + 1.1, 1.4),
];
/** The Cypress of GE: a high box with a red stripe, louvres on its tail and a flat cooler on top. */
const cypress: Look = ({ back, front: to, wide, low, high }) => [
  shell([{ z: back, wide: wide - 0.5, low: low + 0.8, high: high - 0.15, soft: 0.35 }, { z: back + 0.6, wide, low: low + 0.4, high, soft: 0.4 }, { z: -4, wide, low, high, soft: 0.4 }, { z: to - 0.6, wide, low, high: high - 0.1, soft: 0.4 }, { z: to, wide: wide - 0.8, low: low + 0.4, high: high - 0.6, soft: 0.7 }]),
  ...both(wide / 2, (x) => [front(to - back - 1.4, -0.85, 1.15, 0.015, RED, 0, x((back + to) / 2)), ...[-7.2, -4, -0.8].map((z) => line(x(z), low + 0.1, x(z), high - 0.45, 0.02, GREY, 0.025))]),
  ...put(vents(wide - 1.2, low + 1.3, high - 0.6, undefined, 0.2, 0.08), 0, 0, back, Math.PI), [box(wide - 0.8, 0.65, 2.6, 0, high + 0.3, back + 2.3), WHITE], [box(wide - 1.1, 0.04, 2.3, 0, high + 0.64, back + 2.3), "#5b6468"],
  ...hatch(0, high - 0.03, 0.4, 1.2), ...hatch(0, high - 0.02, -4.4, 1.6), ...rail(wide - 1, high, -3.2, -0.6, 0.9), ...mast(0, high + 0.63, back + 1.2, 1.4),
];
/** The Enercon E-160: a long flat box behind a short drum, with red sides. */
const e160: Look = ({ back, front: to, wide, low, high, thick }) => [
  shell([{ z: back, wide: wide - 0.1, low: low + 0.05, high, soft: 0.1 }, { z: to - 1.2, wide, low, high, soft: 0.1 }, { z: to - 0.9, wide: wide - 1, low: low + 0.1, high: high - 0.1, soft: 0.5 }]),
  turned([[to - 1, thick + 0.3], [to - 0.9, thick + 0.45], [to + 0.5, thick + 0.45], [to + 0.6, thick + 0.3], [to + 0.6, 0]], GREY, 36),
  ...both(wide / 2, (x) => [front(to - back - 1.7, low + 0.9, high - 0.12, 0.015, RED, 0, x((back + to - 1.2) / 2)), ...[-7.4, -4.6, -1.8, 0.9].map((z) => line(x(z), low + 0.05, x(z), high - 0.05, 0.02, METAL, 0.025)), ...[-8.8, -6].flatMap((z) => put(vents(1.6, low + 0.15, low + 0.75, METAL, 0.12), x(z), 0, 0))]),
  ...put(vents(wide - 0.8, low + 0.5, high - 0.4, METAL, 0.18, 0.08), 0, 0, back, Math.PI), ...hatch(0, high - 0.02, -0.6, 1.4), ...hatch(-1.2, high - 0.02, -5, 1.2), ...hatch(1.2, high - 0.02, -5, 1.2), ...rail(wide - 0.4, high, back + 0.3, to - 1.5, 0.9), ...mast(0, high, back + 0.6, 2),
];

/** The outline of the round houses of Enercon behind their blades, for a radius of 1: the tail, the widest spot over the tower, and the ring of the generator. The front of it turns with the blades. */
function dropOf({ back, ahead, thick }: Size) {
  const seam = ahead - thick * 0.62, tail: [number, number][] = [[0, 0], [0.015, 0.13], [0.06, 0.24], [0.16, 0.42], [0.32, 0.65], [0.5, 0.82], [0.68, 0.93], [0.82, 0.985], [0.9, 1], [1, 1]];
  return { seam, body: tail.map(([t, r]): [number, number] => [back + (seam - back) * t, r * thick]) };
}
const drop: Look = (s) => {
  const { back, thick, neck, blade, warns } = s, { seam, body } = dropOf(s), big = blade > 50, middle = blade > 35, ring = (z: number): Piece => { const r = thickAt(body, z) + 0.012; return turned([[z - 0.02, r], [z + 0.02, r]], "#8d9492", 36); }, collar = thickAt(body, 0), top = (z: number) => thickAt(body, z), rib = top(-0.4);
  const spread = Math.asin(Math.min(1, (warns > 1 ? 0.16 : 0) * 1.9)), stripe = body.filter(([z]) => z > back + (seam - back) * 0.3).map(([z, r]): [number, number] => [z, r + 0.02]);
  return [
    turned(body, WHITE, 40), turned([[seam, thick], [seam + 0.001, thick * 0.9]], DARK, 40), ...[0.32, 0.68, 0.9].map((t) => ring(back + (seam - back) * t)),
    ...(spread ? [0, Math.PI].map((at) => turned(stripe, RED, 6, at - spread / 2, spread)) : []),
    // The house sits on the tower like a hood.
    [new THREE.CylinderGeometry(neck + 0.12, neck + 0.32, collar * 0.75, 28).translate(0, -collar * 0.8, 0), WHITE], [new THREE.CylinderGeometry(neck + 0.4, neck + 0.4, 0.12, 28).translate(0, -collar * 1.13, 0), GREY],
    ...both(0, (x) => (big ? [-0.35, 0.85] : [0.3]).flatMap((z) => against(top(z), thick * 0.28, [front(big ? 0.95 : 0.6, -0.27, 0.27, 0.03, METAL, 0, x(z)), front(big ? 0.8 : 0.48, -0.2, 0.2, 0.045, DARK, 0, x(z))]))),
    ...(big ? both(0, (x) => against(top(-2.1), 0.75, bend(word("E-115", 0.4, x(-2.1), 0, 0.05, "#3d4447"), (p) => { p.z += top(x(p.x)) - top(-2.1); }))) : []),
    // A white rib across the back carries the instruments, and a hatch lies in front of it.
    turned([[-0.52, rib - 0.2], [-0.5, rib + 0.16], [-0.3, rib + 0.16], [-0.28, rib - 0.2]], "#f1f2f0", 24, Math.PI / 2 - 1.25, 2.5), ...hatch(0, top(1.1) - 0.02, 1.1, middle ? 0.8 : 0.55),
    ...mast(0.1, rib + 0.12, -0.4, middle ? 1.6 : 1.1),
    ...(big ? [[box(1.8, 0.08, 1.7, 0, top(-1.3) + 0.15, -1.5), METAL] as Piece, ...rail(1.8, top(-1.3) + 0.15, -2.35, -0.65, 0.95), [box(0.9, 0.5, 0.6, 0.3, top(-1.3) + 0.45, -1.7), DARK] as Piece] : []),
  ];
};
/** A house without the look of any maker, for a type that nobody has measured yet. */
const plain: Look = ({ back, front: to, wide, low, high, warns }) => [
  shell([{ z: back, wide: wide * 0.7, low: low * 0.6, high: high * 0.85, soft: wide * 0.12 }, { z: back * 0.93, wide, low: low * 0.9, high, soft: wide * 0.14 }, { z: back * 0.3, wide, low, high, soft: wide * 0.14 }, { z: to * 0.75, wide, low, high, soft: wide * 0.14 }, { z: to, wide: wide * 0.8, low: low * 0.8, high: high * 0.8, soft: wide * 0.25 }]),
  ...(warns > 1 ? both(wide / 2, (x) => [front((to - back) * 0.8, low * 0.4, high * 0.4, 0.015, RED, 0, x((back + to) / 2))]) : []),
  ...put(vents(wide * 0.6, low * 0.35, high * 0.6), 0, 0, back, Math.PI), ...hatch(0, high - 0.02, 0, wide * 0.3), ...hatch(0, high - 0.02, back * 0.5, wide * 0.32), ...mast(0, high, back * 0.85, 1.3),
];
const HOUSES: [RegExp, Look][] = [
  [/^Nordex N1[346]/, delta], [/^Nordex N117/, n117], [/^Nordex N(43|50)/, cylinder], [/^NEG Micon NM 1000/, micon], [/^Tacke TW 600/, tacke600], [/^Tacke TW 1\.5/, tacke1500], [/^HSW 1000/, hsw], [/^AN 1,3/, bonus], [/^Südwind S46/, suedwind], [/^Vestas V(52|80)$/, vestas], [/^Vestas V172/, enventus], [/^GE [56]\.\d-1[56]/, cypress], [/^Enercon E-160/, e160],
];
/** The house of a turbine, with the middle of the tower at x and z 0, and the middle of the rotor at y 0. */
export function houseShape(model: string, size: Size) {
  const look = HOUSES.find(([is]) => is.test(model))?.[1] ?? (size.drop ? drop : plain);
  return join([...look(size), ...(size.warns ? lamps(size.lamps) : [])]);
}

/** One blade that points up, from the hub to its tip. */
function bladeOf({ blade, chord, at, narrow, thick, drop: enercon }: Size): Piece[] {
  const root = thick * 0.75, round = Math.min(chord * 0.31, thick * 0.62), slices = [], n = 22;
  for (let i = 0; i <= n; i++) {
    // More slices at both ends, where the shape changes the most.
    const t = i / n, z = root + (blade - root) * (t < 0.4 ? t * 0.75 : t < 0.8 ? 0.3 + (t - 0.4) * 1.4 : 0.86 + (t - 0.8) * 0.7), out = z / blade;
    // From a round root to the widest spot, then narrower along a line, and round at the tip.
    const from = thick * (enercon ? 1.15 : 1.25), grown = THREE.MathUtils.smoothstep(z, from, enercon ? thick * 1.5 : at), slim = THREE.MathUtils.smoothstep(z, from, at * 1.5), late = Math.max(0, (z - at) / (blade * 0.9 - at)), cut = Math.sqrt(Math.max(0, 1 - Math.max(0, (out - 0.93) / 0.0705) ** 2));
    const wide = THREE.MathUtils.lerp(chord, narrow, late ** 0.8) * (0.04 + 0.96 * cut), a = THREE.MathUtils.lerp(round, wide / 2, grown), b = THREE.MathUtils.lerp(round, wide * THREE.MathUtils.lerp(0.17, 0.075, Math.min(1, out * 1.4)), slim ** 0.6);
    // The front edge is nearly straight, and the tip leans into the wind. Enercon bends the last bit of it back.
    slices.push({ at: [(round - a) * 0.5 * grown - 0.02 * a, -0.024 * blade * out * out - (enercon ? -1.3 * Math.max(0, (out - 0.975) / 0.025) ** 2 : 0), z] as [number, number, number], a, b, turn: -grown * 0.26 * (1 - Math.min(1, out * 1.1)) ** 1.5, wing: grown });
  }
  const g = through(slices, 14), p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (i % 14) / 14; uv[i * 2 + 1] = blade - p.getZ(i); }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.rotateX(-Math.PI / 2).computeVertexNormals();
  return [
    [g, WHITE, PART.blade], [new THREE.CylinderGeometry(round * 1.12, round * 1.16, thick * 0.42, 22).translate(0, thick * 0.98, 0), WHITE], [new THREE.CylinderGeometry(round * 1.05, round * 1.05, 0.08, 22).translate(0, thick * 1.2, 0), enercon ? METAL : DARK],
  ];
}
/** The hub or nose of a rotor, with the middle of the blades at 0. */
function hubOf(model: string, size: Size): Piece[] {
  const { thick: r, nose, ahead, front: to } = size, back = -(ahead - to) + 0.12;
  if (size.drop) { const { seam } = dropOf(size); return [turned([[seam - ahead + 0.05, r * 0.9], [seam - ahead + 0.06, r * 0.995], [-r * 0.2, r * 0.985], [r * 0.2, r * 0.93], [nose * 0.45, r * 0.76], [nose * 0.7, r * 0.53], [nose * 0.88, r * 0.31], [nose * 0.97, r * 0.14], [nose, 0]], WHITE, 40)]; }
  // Two of the old ones have a bare hub of cast iron without a nose.
  if (/^Tacke TW 600/.test(model)) return [[new THREE.SphereGeometry(r, 24, 16), WHITE], turned([[back, r * 0.72], [0, r * 0.72]], WHITE), turned([[back, r * 0.86], [back + 0.14, r * 0.86]], METAL)];
  if (/^HSW/.test(model)) return [turned([[back, r * 0.7], [-r * 0.6, r * 0.9], [0, r], [nose * 0.45, r * 0.9], [nose * 0.8, r * 0.6], [nose * 0.97, r * 0.25], [nose, 0]], "#d3cfbf")];
  if (size.red && nose > 2) return [turned([[back, r * 0.55], [back + 0.35, r * 0.72], [-r * 0.45, r * 0.94], [0, r], [r * 0.4, r * 0.95], [nose * 0.72, r * 0.68], [nose * 0.93, r * 0.36], [nose, 0]], WHITE, 36), turned([[back + 0.02, r * 0.57], [back + 0.12, r * 0.6]], DARK, 36)];
  // Long noses are pointed, and short ones round.
  const slim = nose / r > 1.4 ? 0.72 : 0.9;
  return [turned([[back, r * 0.8], [back + 0.1, r * 0.9], [-r * 0.3, r], [r * 0.3, r * 0.99], [nose * 0.5, r * slim], [nose * 0.78, r * slim * 0.66], [nose * 0.95, r * slim * 0.3], [nose, 0]], WHITE, 32), turned([[back - 0.14, r * 0.66], [back, r * 0.66]], DARK, 24)];
}
/** A whole rotor, with one blade up. Seen from the wind it turns clockwise. */
export const rotorShape = (model: string, size: Size) => join([...hubOf(model, size), ...[0, 1, 2].flatMap((k) => bladeOf(size).map(([g, ...rest]): Piece => [g.rotateZ((-k * 2 * Math.PI) / 3), ...rest]))]);

/** The door at the foot of a tower with its landing, stairs and rails, for someone who looks at it from the outside. `sill` is its height over the ground, and 0 the skin of the tower. */
function doorOf(sill: number, high: number, wide: number, color: string, arched: boolean): Piece[] {
  const steps = Math.max(2, Math.round(sill / 0.2)), deep = 1.3, run = steps * 0.26, r = arched ? wide / 2 : 0.04, side = wide / 2 + 0.22;
  return [
    [plate(wide + 0.24, high + 0.24, 0.6, r + 0.1, 0, sill + high / 2 + 0.04, 0.05, 0.02), GREY], [plate(wide, high, 0.5, r, 0, sill + high / 2, 0.08, 0.02), color], ...put(vents(wide * 0.6, sill + 0.25, sill + 0.7, undefined, 0.09, 0.03), 0, 0, 0), [box(0.05, 0.22, 0.06, wide * 0.36, sill + high * 0.47, 0.11), BLACK],
    [box(side * 2, 0.07, deep, 0, sill - 0.04, deep / 2 + 0.05), METAL], ...[...Array(steps)].map((_, i): Piece => [box(side * 2 - 0.1, 0.05, 0.28, 0, sill - ((i + 1) * sill) / (steps + 1) - 0.02, deep + 0.05 + (i + 0.5) * 0.26), METAL]),
    ...[-1, 1].flatMap((s): Piece[] => [
      pole(s * side, 0, sill + 1.05, deep + 0.02, 0.03), pole(s * side, 0, sill + 1.05, 0.25, 0.03), pole(s * side, -0.1, 1, deep + run, 0.03), beam(s * side, sill + 1.05, 0.25, deep + 0.02, 0.03), beam(s * side, sill + 0.55, 0.25, deep + 0.02),
      [new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(run, sill), 6).rotateX(Math.PI / 2 + Math.atan2(sill, run)).translate(s * side, sill / 2 + 1.03, deep + 0.02 + run / 2), METAL, PART.thin], [new THREE.CylinderGeometry(0.05, 0.05, Math.hypot(run, sill), 6).rotateX(Math.PI / 2 + Math.atan2(sill, run)).translate(s * (side - 0.06), sill / 2 - 0.05, deep + 0.02 + run / 2), METAL],
    ]),
  ];
}
/** The tower from its foundation up to the house. The ground is at 0. */
export function towerShape(model: string, size: Size, hub: number) {
  const { foot, neck, low, thick, drop: round, skin, share, green, warns, lattice } = size, top = hub + (round ? -thick * 0.9 : low + 0.12), r = (y: number) => radiusAt(size, hub, y);
  /** A piece of the wall between two heights. Its corners know how high they are. */
  const wall = (y0: number, y1: number, color: string, part: number, out = 0): Piece => {
    const n = Math.max(1, Math.ceil((y1 - y0) / (size.flare > 1 ? 5 : 25))), g = new THREE.LatheGeometry(Array.from({ length: n + 1 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / n; return new THREE.Vector2(r(y) + out, y); }), foot > 3 ? 48 : 32), at = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < at.count; i++) uv.setY(i, at.getY(i));
    return [g, color, part];
  };
  if (lattice) {
    // Its legs are the same from far away, so only what stands on them and beside them is here: feet of concrete, a ladder, and the ring under the house.
    const leg = (i: number) => (i / 4) * 2 * Math.PI + 0.09, ladder: Piece[] = [-0.2, 0.2].map((x) => pole(x, 0.3, top - 1, 0, 0.035, GALVANIZED));
    for (let y = 0.6; y < top - 1.2; y += 0.6) ladder.push([box(0.4, 0.03, 0.03, 0, y, 0), GALVANIZED, PART.thin]);
    return join([...[0, 1, 2, 3].map((i): Piece => [box(1.6, 1.4, 1.6, Math.cos(leg(i)) * foot, -0.35, Math.sin(leg(i)) * foot), CONCRETE]), ...ladder, [new THREE.CylinderGeometry(neck * 0.95, neck * 0.95, 1.1, 24).translate(0, top - 0.4, 0), WHITE], [new THREE.CylinderGeometry(neck * 1.25, neck * 1.25, 0.1, 16).translate(0, top - 1.1, 0), GALVANIZED]]);
  }
  // The wall in bands from the ground up, each with its color.
  const joint = skin ? hub * share : 0, step = hub * 0.03, bare = skin === 1 ? BARE : WHITE, cuts = [...new Set([-1.5, ...(green ? [1, 2, 3, 4, 5].map((i) => i * step) : []), ...(warns > 1 ? [40, 43] : []), ...(joint ? [joint] : []), top])].sort((a, b) => a - b), fade = (i: number) => `#${new THREE.Color("#1f6b46").lerp(new THREE.Color("#c3d3bf"), i / 4.6).getHexString()}`;
  const walls = cuts.slice(1).map((y1, i) => { const y0 = cuts[i], y = (Math.max(0, y0) + y1) / 2; return wall(y0, y1, warns > 1 && y > 40 && y < 43 ? RED : green && y < step * 5 ? fade(Math.floor(y / step)) : y < joint ? bare : WHITE, y < joint ? PART.concrete : PART.steel); });
  const wide = foot * 1.13 + 0.6, sill = skin ? 1.5 : 1.7, modern = foot > 2.1, face = Math.PI / 2 - DOOR, lights = warns > 1 ? [0, 1, 2, 3].map((k): Piece => { const y = hub * 0.52, t = (k * Math.PI) / 2, out = r(y) + 0.12; return [new THREE.CylinderGeometry(0.12, 0.14, 0.3, 8).translate(Math.cos(t) * out, y, Math.sin(t) * out), LAMP, PART.lamp]; }) : [];
  return join([
    ...walls, [new THREE.CylinderGeometry(wide, wide + 0.15, 2.2, 40).translate(0, -0.95, 0), CONCRETE],
    ...(skin === 1 ? [wall(joint - 1.4, joint + 0.1, GREY, PART.plain, 0.06)] : []),
    [new THREE.CylinderGeometry(r(top) + 0.1, r(top) + 0.1, 0.25, 32).translate(0, top - 0.1, 0), GREY],
    ...lights, ...put(doorOf(sill, modern ? 2.15 : 1.95, modern ? 1 : 0.8, green ? "#4f7f62" : "#8b9497", /^Nordex N1/.test(model)), Math.cos(DOOR) * (r(sill + 1) - 0.02), 0.15, Math.sin(DOOR) * (r(sill + 1) - 0.02), face),
  ]);
}
