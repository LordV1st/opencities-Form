import * as THREE from "three";
import { box, join } from "./bus-shapes.ts";
import { ROCKS } from "./rocks/kinds.mjs";

/** The finds that people see on their way down. `shaft-finds.ts` shapes them. */
export const FINDS = ["boulder", "inoceramus", "plant", "pyrite", "coal", "ore", "goniatite", "clam"] as const;
export type Find = (typeof FINDS)[number];
/** How a layer looks: one of the scans, or `lost` where nothing of it came up. */
export type RockKind = keyof typeof ROCKS | "lost";
/** The record of a deep borehole. `site/scripts/art/oelde-bore.mjs` writes it. All depths are in meters. */
export type Bore = {
  at: [lat: number, lon: number]; year: number; deep: number;
  /** Degrees Celsius at some depths. A straight line runs between them. */
  heat: [depth: number, degrees: number][];
  /** Where younger rock lies on older rock that was worn down before. */
  gap: number;
  /** How steeply the strata lie, in degrees. `gap` is there twice, first for the rock above it and then for the rock below. */
  dips: [depth: number, degrees: number][];
  /** Where each layer ends, how it looks, its color and what the record says about it, in the record's own words. */
  layers: [to: number, kind: RockKind, color: string, text: string][];
  finds: [depth: number, what: Find][];
};
type Piece = Parameters<typeof join>[0][number];

/** Half the width of the shaft, which is square. */
export const HALF = 18;
/** How high its rim stands over the ground, and how wide it is. */
export const RIM = 0.7, CURB = 1.3;
/** How far the walls go on below the floor, where the last layer lies at a slant. */
const UNDER = 8;
/** How far below the end of the record the floor is, so the cabin has room to stand there. */
const STAND = 0.6;
/** The direction in which the strata go down, as [east, south]. The record doesn't say it. */
const DOWN = [-0.38, -0.925];
/** The height of a piece of the wall, so a layer that gets steeper bends evenly. */
const STEP = 10;
/** The four walls as someone inside sees them, from left to right: where each begins, and which way it goes. */
const WALLS = [[-1, -1, 1, 0], [1, -1, 0, 1], [1, 1, -1, 0], [-1, 1, 0, -1]].map((w) => w as [x: number, z: number, dx: number, dz: number]);
/** The spot on a wall, `u` meters from its left end. */
const onWall = ([x, z, dx, dz]: (typeof WALLS)[number], u: number) => [x * HALF + dx * u, z * HALF + dz * u] as const;

/** What a list of [depth, value] says at a depth. */
export function valueAt(list: [number, number][], depth: number) {
  const i = list.findIndex(([d]) => d >= depth), [b, y] = list[i < 0 ? list.length - 1 : i], [a, x] = list[Math.max(0, (i < 0 ? list.length : i) - 1)];
  return i <= 0 || b === a ? y : x + ((y - x) * (depth - a)) / (b - a);
}
/** The number of the layer at a depth, from 0. */
export const layerAt = ({ layers }: Pick<Bore, "layers">, depth: number) => { const i = layers.findIndex(([to]) => depth < to); return i < 0 ? layers.length - 1 : i; };

/** The walls: every layer of the record, with its strata as steep as the record says. Below them is the floor. */
export function wallShape({ layers, dips, gap, deep }: Bore) {
  const turn = dips.findLastIndex(([d]) => d === gap), young = dips.slice(0, turn), old = dips.slice(turn), rgb = new THREE.Color(), kinds = Object.keys(ROCKS);
  /** How high a stratum is at a spot, when it is `depth` below the middle. */
  const heightOf = (depth: number, x: number, z: number, list: typeof dips) => -depth - Math.tan(THREE.MathUtils.degToRad(valueAt(list, depth))) * (DOWN[0] * x + DOWN[1] * z);
  const at: number[] = [], seam: number[] = [], color: number[] = [], look: number[] = [], index: number[] = [];
  let from = 0;
  layers.forEach(([to, kind, paint, text], i) => {
    const older = from >= gap, list = older ? old : young, end = i === layers.length - 1 ? deep + UNDER : to;
    // The old strata lie at a slant, so on one side of the shaft the first of them reaches higher than where the record meets it. The shader cuts it off at the gap.
    const start = from === gap ? gap - 2 * HALF : from, many = Math.max(1, Math.ceil((end - start) / STEP));
    rgb.setStyle(paint, THREE.LinearSRGBColorSpace);
    for (let k = 0; k < many; k++) for (const [w, wall] of WALLS.entries()) {
      const first = at.length / 3;
      for (const [u, share] of [[0, 1], [2 * HALF, 1], [2 * HALF, 0], [0, 0]]) {
        const depth = start + ((end - start) * (k + share)) / many, [x, z] = onWall(wall, u), y = heightOf(depth, x, z, list);
        at.push(x, y, z); seam.push(w * 2 * HALF + u, depth, older ? y - heightOf(gap, x, z, young) : -1000); rgb.toArray(color, color.length);
        look.push(kind === "lost" ? -1 : kinds.indexOf(kind), Number(/gebändert|geschichtet|plattig|gebankt/.test(text)), 0);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    from = to;
  });
  const first = at.length / 3;
  for (const [x, z] of [[-HALF, HALF], [HALF, HALF], [HALF, -HALF], [-HALF, -HALF]]) { at.push(x, -deep - STAND, z); seam.push(x, z, -1000); rgb.toArray(color, color.length); look.push(look[look.length - 3], 0, 1); }
  index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  const g = new THREE.BufferGeometry().setIndex(index);
  for (const [name, list, size] of [["position", at, 3], ["aSeam", seam, 3], ["aColor", color, 3], ["aLook", look, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  return g;
}

/** The letters of `rulerShape`, in the order in which their picture has them. */
export const DIGITS = "0123456789m";
/** The depth in numbers on every wall, each ten meters, and larger ones each hundred. `uv` is a spot in the picture of `DIGITS`, or below 0 for the lines beside them. */
export function rulerShape(deep: number) {
  const at: number[] = [], uv: number[] = [], index: number[] = [];
  const put = (wall: (typeof WALLS)[number], u0: number, u1: number, y0: number, y1: number, [a, b]: readonly [number, number]) => {
    const first = at.length / 3;
    // A little in front of the rock, so both don't fight for the same spot.
    for (const [u, y, s, t] of [[u0, y0, a, 0], [u1, y0, b, 0], [u1, y1, b, 1], [u0, y1, a, 1]]) { const [x, z] = onWall(wall, u); at.push(x - wall[3] * 0.05, y, z + wall[2] * 0.05); uv.push(s, t); }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  };
  for (const wall of WALLS) for (let depth = 2; depth < deep; depth += 2) {
    const ten = depth % 10 === 0, large = depth % 100 === 0, tall = large ? 2.4 : 1.15, wide = tall * 0.62, right = 2 * HALF - 1.6;
    put(wall, right - (ten ? (large ? 2.6 : 1.6) : 0.6), right, -depth - 0.05, -depth + 0.05, [-1, -1]);
    if (!ten) continue;
    const text = `${depth}m`;
    [...text].forEach((c, i) => { const k = DIGITS.indexOf(c), left = right - 0.8 - (text.length - i) * wide - (c === "m" ? 0 : wide * 0.25); put(wall, left, left + wide, -depth + 0.25, -depth + 0.25 + tall, [k / DIGITS.length, (k + 1) / DIGITS.length]); });
  }
  const g = new THREE.BufferGeometry().setIndex(index);
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** What the pieces of the shaft are made of. */
export const MADE = { plain: 0, /** Glows by itself. */ lamp: 1, /** Paint with stripes that warns people. */ stripes: 2, /** What grows on the ground, on the leaves that close the shaft. */ field: 3 } as const;
const STEEL = "#8b9296", DARK = "#33383c", RED = "#8c3a2c", CONCRETE = "#b3afa5", LIGHT = "#fff1d6", COOL = "#dcebff";
/** An upright pipe. */
const pipe = (r: number, y0: number, y1: number, x = 0, z = 0, sides = 10, top = r) => new THREE.CylinderGeometry(top, r, y1 - y0, sides).translate(x, (y0 + y1) / 2, z);
/** A square bar from one spot to another. */
const bar = (a: THREE.Vector3Tuple, b: THREE.Vector3Tuple, thick: number) => {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), way = to.clone().sub(from);
  return new THREE.BoxGeometry(thick, way.length(), thick).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize())).translate(...from.add(to).multiplyScalar(0.5).toArray());
};

/** The curb around the hole, from `low`, which lies in the ground everywhere, and the footbridge to where the cabin waits. */
export function rimShape(low: number) {
  // Its inner side stands a little in front of the rock.
  const out = HALF + CURB, inner = HALF - 0.06, mid = (out + inner) / 2, wide = out - inner, high = RIM - low, y = (RIM + low) / 2, list: Piece[] = [];
  for (const s of [-1, 1]) list.push([box(2 * out, high, wide, 0, y, s * mid), CONCRETE], [box(wide, high, 2 * inner, s * mid, y, 0), CONCRETE], [box(2 * out, 0.06, 0.25, 0, RIM + 0.03, s * (HALF + 0.14)), "#d9b13a", MADE.stripes], [box(0.25, 0.06, 2 * HALF, s * (HALF + 0.14), RIM + 0.03, 0), "#d9b13a", MADE.stripes]);
  const end = CABIN.wide + 0.12, long = out - end, x = (out + end) / 2;
  list.push([box(long, 0.16, 1.9, x, RIM - 0.08, 0), STEEL]);
  for (const s of [-1, 1]) {
    list.push([box(long, 0.34, 0.12, x, RIM - 0.2, s * 0.95), RED], [box(long, 0.05, 0.05, x, RIM + 1.1, s * 0.92), STEEL], [box(long, 0.035, 0.035, x, RIM + 0.58, s * 0.92), STEEL]);
    for (let p = end + 0.05; p < out; p += 2.35) list.push([box(0.05, 1.1, 0.05, p, RIM + 0.55, s * 0.92), STEEL]);
  }
  return join(list);
}

/** How high the wheels of the tower are, and how thick they are around. */
export const WHEEL = { high: 15.2, round: 1.55 } as const;
/** The tower over the shaft, like that of a mine: two frames beside the hole and a truss across it. */
export function towerShape(low: number) {
  const list: Piece[] = [], x0 = HALF + CURB + 1.4, top = WHEEL.high - 1.2, deep = 2.2;
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) list.push([bar([s * (x0 + 2.4), low, z * 5], [s * x0, top + 1.1, z * deep], 0.52), RED], [bar([s * (x0 + 9), low, z * 5], [s * x0, top, z * deep], 0.42), RED]);
    for (const [y, half] of [[3.4, 4.35], [7.8, 3.45], [11.8, 2.65]]) { const x = s * (x0 + 2.4 * (1 - (y - low) / (top + 1.1 - low))); list.push([bar([x, y, -half], [x, y, half], 0.26), RED]); }
    list.push([bar([s * (x0 + 1.95), 3.4, -4.35], [s * (x0 + 1.25), 7.8, 3.45], 0.18), RED], [bar([s * (x0 + 1.25), 7.8, 3.45], [s * (x0 + 0.6), 11.8, -2.65], 0.18), RED]);
  }
  // The truss: four long bars with a zigzag between them.
  const many = 14, step = (2 * x0) / many;
  for (const z of [-deep, deep]) {
    for (const y of [top - 1.1, top + 1.1]) list.push([bar([-x0, y, z], [x0, y, z], 0.34), RED]);
    for (let i = 0; i < many; i++) { const a = -x0 + i * step, up = i % 2 ? 1 : -1; list.push([bar([a, top - 1.1 * up, z], [a + step, top + 1.1 * up, z], 0.18), RED], [bar([a, top - 1.1, z], [a, top + 1.1, z], 0.14), RED]); }
  }
  for (let i = 0; i <= many; i += 2) for (const y of [top - 1.1, top + 1.1]) list.push([bar([-x0 + i * step, y, -deep], [-x0 + i * step, y, deep], 0.16), RED]);
  // What the wheels rest on, and lamps that shine down into the hole.
  for (const s of [-1, 1]) list.push([box(1.1, 0.5, 0.5, 0, WHEEL.high, s * 0.75), DARK], [box(0.5, WHEEL.high - top, 0.3, 0, (WHEEL.high + top) / 2 + 0.2, s * 1.05), RED], [box(0.4, 0.3, 4.6, 0, top + 1.1, 0), DARK], [box(0.9, 0.14, 0.5, s * 6, top - 1.32, 0), LIGHT, MADE.lamp]);
  return join(list);
}
/** One of the two wheels, around an axle along z. */
export function wheelShape() {
  const r = WHEEL.round, list: Piece[] = [[new THREE.TorusGeometry(r, 0.09, 8, 36), DARK], [new THREE.TorusGeometry(r - 0.12, 0.06, 6, 36), RED], [new THREE.CylinderGeometry(0.2, 0.2, 0.5, 14).rotateX(Math.PI / 2), STEEL]];
  for (let i = 0; i < 8; i++) list.push([new THREE.BoxGeometry(0.09, r - 0.1, 0.09).translate(0, (r - 0.1) / 2, 0).rotateZ((i * Math.PI) / 4), RED]);
  return join(list);
}

/** How thick a leaf is, that closes the hole together with another one. */
const LEAF = 0.5;
/** One of the two leaves, closed, with its hinge along the x axis and the rest toward +z. The field grows on it, and from below it is steel. */
export function leafShape() {
  const list: Piece[] = [[box(2 * HALF - 0.1, LEAF * 0.5, HALF - 0.05, 0, -LEAF * 0.25, HALF / 2), "#85795f", MADE.field], [box(2 * HALF - 0.1, LEAF * 0.3, HALF - 0.05, 0, -LEAF * 0.65, HALF / 2), "#6f767a"]];
  for (let i = 0; i <= 8; i++) list.push([box(0.28, 0.34, HALF - 0.4, -HALF + 0.35 + (i * (2 * HALF - 0.7)) / 8, -LEAF * 0.8 - 0.17, HALF / 2), "#59606a"]);
  for (const z of [0.6, HALF / 2, HALF - 0.5]) list.push([box(2 * HALF - 0.7, 0.42, 0.3, 0, -LEAF * 0.8 - 0.21, z), "#59606a"]);
  list.push([box(2 * HALF - 0.1, LEAF * 0.8, 0.12, 0, -LEAF * 0.4, HALF - 0.02), "#d9b13a", MADE.stripes], [new THREE.CylinderGeometry(0.2, 0.2, 2 * HALF - 0.5, 10).rotateZ(Math.PI / 2), DARK]);
  return join(list);
}

/** The round cabin: half its width, and how high it is inside. Its floor is at 0. */
export const CABIN = { wide: 1.95, tall: 3 } as const;
export function cabinShape() {
  const { wide: r, tall } = CABIN, list: Piece[] = [
    [pipe(r + 0.06, -0.3, -0.02, 0, 0, 40), STEEL], [pipe(r - 0.02, -0.02, 0, 0, 0, 40), "#7a6a55"], [pipe(r * 0.7, -0.5, -0.3, 0, 0, 28, r), DARK], [pipe(0.75, -0.53, -0.5, 0, 0, 20), LIGHT, MADE.lamp],
    [pipe(r + 0.08, tall, tall + 0.2, 0, 0, 40), STEEL], [pipe(r, tall + 0.2, tall + 0.55, 0, 0, 40, 0.75), DARK], [pipe(0.34, tall + 0.55, tall + 1.15, 0, 0, 12, 0.14), STEEL],
    // Light all around the ceiling, inside and out.
    [new THREE.TorusGeometry(r - 0.32, 0.06, 8, 40).rotateX(Math.PI / 2).translate(0, tall - 0.05, 0), LIGHT, MADE.lamp], [pipe(r + 0.085, tall + 0.07, tall + 0.13, 0, 0, 40), LIGHT, MADE.lamp],
    [new THREE.TorusGeometry(r - 0.1, 0.025, 6, 40).rotateX(Math.PI / 2).translate(0, 1.05, 0), "#c9a35a"],
  ];
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4; list.push([pipe(0.045, 0, tall, Math.cos(a) * r, Math.sin(a) * r, 8), STEEL]); }
  // Four people, so everybody sees how large it all is.
  for (const [a, far, tall, coat, legs, skin, hair] of [[0.5, 0.95, 1.8, "#2f5d8a", "#2b2f38", "#d9a883", "#4a3524"], [1.9, 0.85, 1.68, "#c2562f", "#46505e", "#e2b592", "#7a5a34"], [3.7, 1.0, 1.24, "#e0b43c", "#3f5a7c", "#e2b592", "#5c4027"], [5.1, 0.9, 1.74, "#6f8f5d", "#3a3632", "#b98560", "#2c211a"]] as const) {
    const x = Math.cos(a) * far, z = Math.sin(a) * far, k = tall / 1.75, body: Piece[] = [];
    for (const s of [-1, 1]) body.push([new THREE.CapsuleGeometry(0.075, 0.66, 3, 8).translate(s * 0.09, 0.42, 0), legs], [new THREE.CapsuleGeometry(0.052, 0.5, 3, 8).rotateZ(s * 0.12).translate(s * 0.245, 1.1, 0), coat]);
    body.push([new THREE.CapsuleGeometry(0.165, 0.36, 4, 12).scale(1.12, 1, 0.78).translate(0, 1.17, 0), coat], [new THREE.CylinderGeometry(0.055, 0.06, 0.12, 8).translate(0, 1.5, 0), skin], [new THREE.SphereGeometry(0.112, 14, 10).scale(0.92, 1.12, 1).translate(0, 1.63, 0), skin], [new THREE.SphereGeometry(0.12, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(0.96, 1.1, 1.04).translate(0, 1.645, -0.014), hair]);
    // They look out.
    for (const [g, ...rest] of body) list.push([g.scale(k, k, k).rotateY(Math.PI / 2 - a).translate(x, 0, z), ...rest]);
  }
  return join(list);
}
/** The glass around the cabin. */
export const glassShape = () => join([[new THREE.CylinderGeometry(CABIN.wide, CABIN.wide, CABIN.tall, 40, 1, true).translate(0, CABIN.tall / 2, 0), "#cfe6ee"]]);

/** Long lamps in the corners all the way down, the ropes that guide the cabin, and the floor with what is left of the borehole. */
export function fittings(end: number) {
  const deep = end + STAND;
  const list: Piece[] = [], c = HALF - 0.22;
  for (const x of [-c, c]) for (const z of [-c, c]) {
    list.push([box(0.3, deep + 0.4, 0.3, x, -deep / 2 + 0.2, z), DARK]);
    for (let y = 6; y < deep; y += 12) list.push([box(0.2, 5, 0.2, x - Math.sign(x) * 0.12, -y, z - Math.sign(z) * 0.12), COOL, MADE.lamp]);
  }
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) list.push([box(0.035, deep + WHEEL.high - 1.4, 0.035, x * 1.72, (WHEEL.high - 1.4 - deep) / 2, z * 1.72), "#5c6266"]);
  list.push([pipe(0.55, -deep - 0.2, -deep + 0.5, 6.5, 5, 24), RED], [pipe(0.42, -deep, -deep + 0.52, 6.5, 5, 24), "#0a0a0b"], [new THREE.TorusGeometry(3.4, 0.07, 6, 48).rotateX(Math.PI / 2).translate(0, -deep + 0.06, 0), LIGHT, MADE.lamp]);
  return join(list);
}
