// The shapes of devices that measure something, a little larger than they are, with a plate for the number. Works without a browser, so it can be tested.
import * as THREE from "three";
import { join } from "./bus-shapes.ts";

/** What a place measures: the weather, water that rises and falls, how full a tank in the ground is, or how wet the soil is. */
export type Kind = "weather" | "stream" | "tank" | "soil";
/** What the shader paints each piece as. */
export const PART = { dull: 0, metal: 1, gloss: 2, frame: 3, plate: 4, ruler: 5 } as const;
/** The plate with the number, in meters. It looks the same from both sides, and posts run through the middle of it. */
export const PLATE = { wide: 0.74, high: 0.47, deep: 0.09 };
/** From the lowest to the highest line beside the glass over a tank, in meters above the ground. */
export const GLASS = { from: 0.3, below: 0.2 };
type Spot = [x: number, y: number, z: number];
/** What a device is made of. Everything stands around its foot and looks toward +z. */
export type Device = {
  /** What stays still. */ body: THREE.BufferGeometry;
  /** Cups that turn in the wind, and the vane, whose arrow points to +x before it turns. Both turn around `top`. */ cups?: THREE.BufferGeometry; vane?: THREE.BufferGeometry; top?: Spot;
  /** Water one meter high on its own foot, which stands at `bottom` and can rise by `room`. */ water?: THREE.BufferGeometry; bottom?: number; room?: number;
  /** Glass, drawn last. */ glass?: THREE.BufferGeometry;
};

const STEEL = "#b3b9bc", DARK = "#4b5256", BLACK = "#25292b", WHITE = "#f1f3f1", CREAM = "#f7efdd", STONE = "#9b9a95", WOOD = "#9a7248", RED = "#a2352a", INK = "#2a1310";

/** Collects pieces into one shape. Each has a color, and a part for the shader. */
function kit() {
  const pieces: [THREE.BufferGeometry, string, number][] = [];
  const put = (g: THREE.BufferGeometry, color: string, [x, y, z]: Spot, part: keyof typeof PART = "dull", turn: Spot = [0, 0, 0]) => {
    pieces.push([g.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(x, y, z), color, PART[part]]); return it;
  };
  const it = {
    put,
    box: (w: number, h: number, d: number, color: string, at: Spot, part?: keyof typeof PART, turn?: Spot) => put(new THREE.BoxGeometry(w, h, d), color, at, part, turn),
    pipe: (top: number, foot: number, h: number, color: string, at: Spot, part?: keyof typeof PART, turn?: Spot, many = 20) => put(new THREE.CylinderGeometry(top, foot, h, many), color, at, part, turn),
    round: (outline: [r: number, y: number][], color: string, at: Spot, part?: keyof typeof PART, turn?: Spot) => put(new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), 28), color, at, part, turn),
    bent: (line: Spot[], r: number, color: string, part?: keyof typeof PART) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p))), 24, r, 8), color, [0, 0, 0], part),
    /** A block with round corners, seen from the front. */
    slab(w: number, h: number, d: number, r: number, color: string, [x, y, z]: Spot, part?: keyof typeof PART) {
      const s = new THREE.Shape(), [a, b] = [w / 2 - r, h / 2 - r];
      ([[a, -b, -0.5], [a, b, 0], [-a, b, 0.5], [-a, -b, 1]] as const).forEach(([cx, cy, from]) => s.absarc(cx, cy, r, from * Math.PI, (from + 0.5) * Math.PI));
      return put(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 5 }), color, [x, y, z - d / 2], part);
    },
    /** The plate for the number, with the same words on both sides. */
    plate(x: number, y: number, z = 0) {
      const { wide, high, deep } = PLATE;
      it.slab(wide + 0.035, high + 0.035, deep, 0.035, INK, [x, y, z], "frame");
      for (const back of [0, 1]) put(new THREE.PlaneGeometry(wide, high), CREAM, [x, y, z + (back ? -1 : 1) * (deep / 2 + 0.002)], "plate", [0, back * Math.PI, 0]);
      return it;
    },
    foot: (x = 0) => it.pipe(0.13, 0.16, 0.5, STONE, [x, -0.17, 0]).pipe(0.055, 0.06, 0.05, DARK, [x, 0.1, 0], "metal"),
    done: () => join(pieces),
  };
  return it;
}

/** A mast with the shield of white blades around the thermometer, the rain gauge, the cups and the vane. */
function weather(tall: number): Device {
  const k = kit(), arm = tall - 0.62, post = tall - 0.3, left = -0.5, s = 1.75;
  k.foot().pipe(0.026, 0.03, post, STEEL, [0, post / 2, 0], "metal").pipe(0.018, 0.018, 1.06, STEEL, [0, arm, 0], "metal", [0, 0, Math.PI / 2]).box(0.07, 0.07, 0.07, DARK, [0, arm, 0], "metal");
  for (let i = 0; i < 8; i++) k.round([[0.06, 0.02], [0.09, 0.012], [0.112, -0.006], [0.112, -0.012], [0.09, 0.001], [0.06, 0.007]].map(([r, y]) => [r * s, y * s]), WHITE, [left, arm + 0.06 + i * 0.03 * s, 0], "gloss", [0, 0, 0.07]);
  k.pipe(0.075 * s, 0.075 * s, 0.235 * s, "#5d6366", [left, arm + 0.06 + 0.115 * s, 0]).round([[0.1085 * s, 0], [0.1 * s, 0.01 * s], [0.06 * s, 0.028 * s], [0, 0.03 * s]], WHITE, [left, arm + 0.06 + 0.235 * s, 0], "gloss").pipe(0.05 * s, 0.05 * s, 0.01, "#1d2b45", [left, arm + 0.066 + 0.265 * s, 0], "gloss");
  k.round([[0, 0], [0.083, 0], [0.09, 0.09], [0.128, 0.3], [0.15, 0.36], [0.15, 0.45], [0.14, 0.45], [0.135, 0.375], [0.015, 0.255]], WHITE, [0.5, arm + 0.01, 0], "gloss").pipe(0.152, 0.152, 0.018, DARK, [0.5, arm + 0.378, 0]);
  k.pipe(0.031, 0.043, 0.25, DARK, [0, post + 0.02, 0]).plate(0, tall * 0.5);
  const cups = kit().pipe(0.05, 0.05, 0.08, DARK, [0, 0.17, 0]);
  // Each arm points away from the middle. Its cup is open toward where it comes from, so the wind pushes the round side ahead.
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3, c = Math.cos(a), d = Math.sin(a);
    cups.pipe(0.009, 0.009, 0.2, STEEL, [c * 0.116, 0.178, d * 0.116], "dull", [Math.PI / 2, Math.PI / 2 - a, 0]);
    cups.put(new THREE.SphereGeometry(0.065, 14, 8, 0, Math.PI), WHITE, [c * 0.232, 0.178, d * 0.232], "gloss", [0, -a, 0]);
  }
  const vane = kit().pipe(0.012, 0.012, 0.6, STEEL, [0, 0, 0], "dull", [0, 0, Math.PI / 2]).put(new THREE.ConeGeometry(0.037, 0.12, 14), RED, [0.34, 0, 0], "gloss", [0, 0, -Math.PI / 2]).box(0.2, 0.17, 0.01, WHITE, [-0.29, 0.034, 0]);
  return { body: k.done(), cups: cups.done(), vane: vane.done(), top: [0, post, 0] };
}

/** A staff with the marks of a gauge, and the sensor that hangs over the water from a bent pipe. The staff has no numbers, because nobody knows how deep the water is. */
function stream(tall: number): Device {
  const k = kit(), staff = tall - 0.35, x = 0.3, top = tall - 0.06;
  k.box(0.2, staff + 0.4, 0.05, DARK, [-0.3, staff / 2 - 0.2, 0]);
  for (const back of [0, 1]) k.put(new THREE.PlaneGeometry(0.18, staff), "#f2c12e", [-0.3, staff / 2, back ? -0.027 : 0.027], "ruler", [0, back * Math.PI, 0]);
  k.foot(x).bent([[x, 0.1, 0], [x, tall * 0.5, 0], [x, tall - 0.3, 0], [x - 0.1, top, 0.02], [x - 0.3, top, 0.12], [x - 0.36, top - 0.03, 0.28]], 0.026, STEEL, "metal");
  k.slab(0.2, 0.16, 0.13, 0.02, WHITE, [x - 0.36, top - 0.14, 0.3], "gloss").pipe(0.045, 0.055, 0.09, BLACK, [x - 0.36, top - 0.26, 0.3]).plate(x, tall - 1.0);
  return { body: k.done() };
}

/** A glass on the lid of a tank that lies in the ground. The water in it stands as high as in the tank, as a share of the whole. */
function tank(tall: number): Device {
  const k = kit(), room = tall - GLASS.from - GLASS.below, middle = GLASS.from + room / 2;
  k.pipe(0.42, 0.44, 0.4, STONE, [0, -0.15, 0], "dull", [0, 0, 0], 32).pipe(0.34, 0.34, 0.03, "#3a3f42", [0, 0.06, 0], "metal", [0, 0, 0], 32);
  for (let i = -3; i <= 3; i++) k.box(0.5 * Math.sqrt(1 - (i / 4.5) ** 2), 0.012, 0.03, "#555b5f", [0, 0.08, i * 0.085], "metal");
  k.slab(0.42, room + 0.3, 0.03, 0.05, CREAM, [0, middle, -0.16]).pipe(0.028, 0.028, 0.2, STEEL, [0, 0.14, -0.14], "metal");
  // Every twentieth has a line, and every quarter a long one. The board between them keeps the lines apart from the glass.
  for (let i = 0; i <= 20; i++) { const long = i % 5 ? 0.045 : 0.075; for (const side of [-1, 1]) for (const z of [-0.144, -0.176]) k.box(long, 0.01, 0.003, INK, [side * (0.2 - long / 2), GLASS.from + (i / 20) * room, z]); }
  for (const y of [GLASS.from - 0.04, tall - GLASS.below + 0.04]) k.pipe(0.125, 0.125, 0.07, STEEL, [0, y, 0], "metal").box(0.07, 0.05, 0.16, DARK, [0, y, -0.09], "metal");
  k.pipe(0.009, 0.009, room - 0.06, BLACK, [0, middle + 0.03, 0]).pipe(0.024, 0.024, 0.16, STEEL, [0, GLASS.from + 0.1, 0], "metal");
  k.box(0.5, 0.05, 0.03, DARK, [0.3, tall * 0.65, -0.16], "metal").plate(0.64, tall * 0.65, -0.1);
  const pipe = (r: number, h: number, y: number, open: boolean) => kit().put(new THREE.CylinderGeometry(r, r, h, 24, 1, open), open ? "#dff2fa" : "#3f86ad", [0, y, 0], "gloss").done();
  return { body: k.done(), water: pipe(0.092, 1, 0.5, false), bottom: GLASS.from, room, glass: pipe(0.108, room + 0.02, middle, true) };
}

/** A post with the box that sends, and the probe with its three needles in the ground. */
function soil(tall: number): Device {
  const k = kit(), y = tall * 0.43;
  k.box(0.07, tall + 0.3, 0.05, WOOD, [0, tall / 2 - 0.2, 0]).put(new THREE.ConeGeometry(0.05, 0.1, 4).rotateY(Math.PI / 4), WOOD, [0, tall, 0]);
  k.slab(0.24, 0.28, 0.13, 0.025, WHITE, [0, y, 0.09], "gloss").box(0.16, 0.05, 0.004, "#56616a", [0, y + 0.06, 0.157]).pipe(0.01, 0.01, 0.2, BLACK, [0.08, y + 0.24, 0.09]);
  k.bent([[0, y - 0.13, 0.09], [-0.02, y * 0.5, 0.16], [-0.2, 0.1, 0.3], [-0.4, 0.12, 0.34], [-0.48, 0.26, 0.34], [-0.5, 0.26, 0.32]], 0.013, BLACK);
  k.slab(0.1, 0.2, 0.045, 0.015, BLACK, [-0.5, 0.17, 0.32], "gloss");
  for (const x of [-0.535, -0.5, -0.465]) k.pipe(0.007, 0.005, 0.16, STEEL, [x, 0.01, 0.32], "metal", [0, 0, 0], 8);
  return { body: k.plate(0, tall - 0.48).done() };
}

/** A device of one kind, so many meters tall. Only its post changes with that, and what it carries keeps its size. */
export const deviceOf = (kind: Kind, tall: number): Device => ({ weather, stream, tank, soil })[kind](tall);
/** How far a tap may be from the foot, in meters: as far as its plate or anything else reaches. */
export const REACH: Record<Kind, number> = { weather: 0.67, stream: 0.7, tank: 1.03, soil: 0.64 };

/** How far the vane turns around its post, for wind from a compass direction in degrees, where the whole device is turned by `turn` already. Its arrow points into the wind. */
export const vaneTurn = (from: number, turn: number) => Math.PI / 2 - (from * Math.PI) / 180 - turn;
/** How fast the cups go around at so many kilometers an hour, in radians a second. Cups run slower than the wind, and in a storm these stay slow enough to be seen. */
export const cupPace = (speed: number) => Math.min(14, speed / 3.6 / 0.58);
