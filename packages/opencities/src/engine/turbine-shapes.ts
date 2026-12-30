import * as THREE from "three";
import { MAKES, type Make, type Tower } from "./turbine-makes.ts";

/** One turbine in `turbines.json`: its spot, how high its hub is and how wide its rotor in meters, its type, its power, and the day it started or should start. */
export type Turbine = { id: string; at: [lat: number, lon: number]; hub: number; rotor: number; /** Missing when the register has no type. */ model?: string; kw: number; since?: string; planned?: string | true;
  /** For one that isn't built: the day it was permitted or, without a permit, the day somebody applied for it. Then it is drawn paler. It `replaces` older ones when the application says so. */ permit?: string; asked?: string; replaces?: true };
export type TurbineFile = { source: string; license: string; read: string; turbines: Turbine[] };

/** A slice of a shape: where its middle is, half its width and height, how far it is turned, and how much it is shaped like a wing, from 0 to 1. */
type Slice = { at: [x: number, y: number, z: number]; a: number; b: number; turn?: number; wing?: number };

/** A smooth body through slices that lie one behind the other along z. `corner` 2 gives ellipses, and more gives boxes with round corners. */
export function through(slices: Slice[], around: number, corner = 2) {
  const position: number[] = [], core: number[] = [], thin: number[] = [], index: number[] = [], bend = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / corner);
  slices.forEach(({ at: [x, y, z], a, b, turn = 0, wing = 0 }, s) => {
    for (let i = 0; i < around; i++) {
      const t = (i / around) * 2 * Math.PI, u = bend(Math.cos(t)) * a, v = bend(Math.sin(t)) * b * (1 - wing * 0.5 * (1 - Math.cos(t)));
      position.push(x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn), z);
      core.push(x, y, z); thin.push(Math.max(a, b));
      const j = (i + 1) % around, o = (s - 1) * around;
      if (s) index.push(o + i, o + j, o + around + i, o + j, o + around + j, o + around + i);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("aCore", new THREE.Float32BufferAttribute(core, 3));
  g.setAttribute("aThin", new THREE.Float32BufferAttribute(thin, 1));
  g.setIndex(index);
  return g;
}
const done = (g: THREE.BufferGeometry) => { g.computeVertexNormals(); return g; };

/** The blade that the others are scaled from is this long, in meters. */
export const BLADE = 80;
/** And this wide where it is widest. */
export const BLADE_WIDE = 4.5;
/** A blade that points up, with its front edge to the east when seen from the wind. Its length is 1, and its width and thickness are in meters for a blade of `BLADE` meters. */
export function bladeShape() {
  const slices = ([[0.015, 1.6, 1.6, 0, 0], [0.05, 1.6, 1.55, 0.1, 0], [0.12, 1.95, 1.15, 0.24, 0.5], [0.21, 2.25, 0.72, 0.22, 1], [0.34, 1.9, 0.45, 0.15, 1], [0.5, 1.45, 0.3, 0.09, 1], [0.66, 1.1, 0.2, 0.05, 1], [0.82, 0.8, 0.13, 0.02, 1], [0.94, 0.52, 0.08, 0, 1], [0.985, 0.3, 0.05, 0, 1], [1, 0.05, 0.02, 0, 1]] as const)
    // The front edge is nearly straight, and the tip leans into the wind.
    .map(([z, a, b, turn, wing]): Slice => ({ at: [(1.6 - a) * -0.45 - 0.1, -2.4 * z * z, z], a, b, turn: -turn, wing }));
  // Built along z, then set upright: what was up now looks back, away from the wind.
  const g = through(slices, 10), stand = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  g.applyMatrix4(stand); g.getAttribute("aCore").applyMatrix4(stand);
  return done(g);
}
/** The house of most turbines, 1 long, wide and high, with the tower's middle at 0 and its front at 0.28. */
export const boxShape = () => done(through([[-0.72, 0.3, 0.26], [-0.715, 0.44, 0.4], [-0.66, 0.49, 0.47], [-0.2, 0.5, 0.5], [0.16, 0.5, 0.5], [0.25, 0.46, 0.45], [0.28, 0.4, 0.38], [0.281, 0, 0]].map(([z, a, b]) => ({ at: [0, 0, z], a, b })), 20, 6));
/** The cap in front of a rotor, for a hub with a radius of 1. The blades' middle is at 0. */
export const capShape = () => done(through([[-0.75, 0], [-0.75, 0.9], [-0.4, 1.02], [0.2, 1], [0.6, 0.82], [0.9, 0.5], [1.05, 0.22], [1.1, 0]].map(([z, r]) => ({ at: [0, 0, z], a: r, b: r })), 16));
/** The drop that Enercon builds, for a radius of 1. The tower's middle is at 0 and the blades' at 1.3. */
export const dropShape = () => done(through([[-1.55, 0], [-1.5, 0.2], [-1.3, 0.44], [-0.85, 0.7], [-0.2, 0.9], [0.4, 0.99], [0.85, 1], [0.93, 0.97], [0.95, 0.86], [1.3, 0.78], [1.6, 0.58], [1.85, 0.3], [1.95, 0]].map(([z, r]) => ({ at: [0, 0, z], a: r, b: r })), 20));
/** Where a tower of concrete and steel changes from one to the other, in `towerShape`. */
export const JOINT = 0.62;
/** Bare concrete is a little wider at its top than the steel that stands on it. */
export const NARROWER = 0.95;
/** The colors and marks that a turbine has from close and from far away. The green rings, five in a row, and the lights are a share of the height of the hub, the red band is in meters above the ground. */
export const PAINT = { red: "#b71f1a", bare: "#a3a29b", bars: "#83888a", green: ["#1f6b46", "#c3d3bf"], ring: 0.03, rings: 5, band: [40, 43], lights: 0.52 } as const;
/** Which of the quarters of a circle something stands at, as [x, z] for a radius of 1. */
export const quarters = (from = 0) => [0, 1, 2, 3].map((k): [number, number] => { const t = (k * Math.PI) / 2 + from; return [Math.cos(t), Math.sin(t)]; });
/** A tower with a radius and a height of 1. The shader gives each its own. */
export function towerShape(around = 20) {
  const rows = [0, 0.001, 0.05, 0.1, 0.15, 0.25, 0.4, 0.55, JOINT, JOINT + 0.0001, 0.75, 1], g = new THREE.BufferGeometry(), position: number[] = [], index: number[] = [];
  rows.forEach((y, r) => { for (let i = 0; i <= around; i++) { const t = (i / around) * 2 * Math.PI; position.push(Math.cos(t), y, Math.sin(t)); const o = (r - 1) * (around + 1) + i; if (r && i < around) index.push(o, o + around + 1, o + 1, o + 1, o + around + 1, o + around + 2); } });
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  return g;
}

/** A thin bar from one spot to another. It stays about a pixel wide from far away, or goes from there when it is `slight`. */
type Bar = [from: THREE.Vector3, to: THREE.Vector3, half: number, slight?: boolean];
function bars(list: Bar[]) {
  const position: number[] = [], core: number[] = [], thin: number[] = [], index: number[] = [], along = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0.31, 0, 0.95);
  for (const [from, to, half, slight] of list) {
    along.subVectors(to, from).normalize(); u.crossVectors(along, up).normalize(); v.crossVectors(along, u);
    const o = position.length / 3;
    for (const p of [from, to]) for (let i = 0; i < 4; i++) { const [a, b] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i]; position.push(p.x + (u.x * a + v.x * b) * half, p.y + (u.y * a + v.y * b) * half, p.z + (u.z * a + v.z * b) * half); core.push(p.x, p.y, p.z); thin.push(slight ? -half : half); }
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; index.push(o + i, o + j, o + 4 + i, o + j, o + 4 + j, o + 4 + i); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3)); g.setAttribute("aCore", new THREE.Float32BufferAttribute(core, 3)); g.setAttribute("aThin", new THREE.Float32BufferAttribute(thin, 1));
  g.setIndex(index);
  return done(g);
}
/** Where the four legs of a tower of struts stand, for a radius of 1. */
export const LEGS = quarters(0.09);
/** A tower of four legs that lean toward each other, with crossed struts in every field between them. `foot` and `neck` are how far its corners are from the middle. */
export function latticeShape(foot: number, neck: number, high: number) {
  const leg = (i: number, y: number) => { const [x, z] = LEGS[i], r = foot + (neck - foot) * (y / high); return new THREE.Vector3(x * r, y, z * r); }, list: Bar[] = [], levels = [0];
  // Each field is about as high as it is wide, so they get lower toward the top.
  for (let y = 0; y < high - 1; levels.push(y)) { const wide = (foot + (neck - foot) * (y / high)) * Math.SQRT2; y += Math.max(1.6, wide * 0.72); if (y > high - 1.2) y = high; }
  for (let i = 0; i < 4; i++) {
    list.push([leg(i, -1), leg(i, high * 0.5), 0.13], [leg(i, high * 0.5), leg(i, high), 0.1]);
    for (let l = 1; l < levels.length; l++) { const [a, b] = [levels[l - 1], levels[l]], j = (i + 1) % 4; list.push([leg(i, a), leg(j, b), 0.05, true], [leg(j, a), leg(i, b), 0.05, true], [leg(i, b), leg(j, b), 0.05, true]); }
  }
  return bars(list);
}

/** The sizes that nobody published, as they are typical for a turbine of that height and width. */
function typical({ hub, rotor, model = "" }: Turbine): Make {
  const blade = rotor / 2, foot = 1.6 + hub * 0.039, neck = 0.9 + 0.019 * rotor, chord: Make["blade"] = [BLADE_WIDE * (blade / BLADE) ** 0.72, blade * 0.21, 1.5 * (blade / BLADE) ** 0.72];
  // Very tall towers are concrete below and steel above.
  const tower: Tower = { foot, neck, ...(hub >= 138 && { concrete: { to: hub * JOINT, wide: neck * 1.16 } }) };
  if (/^enercon/i.test(model)) { const r = 1 + 0.045 * blade; return { look: "drop", house: [-1.55 * r, 1.95 * r, 2 * r, -r, r], hub: [1.3 * r, r, 0.65 * r], blade: chord, tower: { ...tower, green: true } }; }
  const thick = 0.4 + 0.021 * blade, long = 2.5 + 0.066 * rotor, high = 1.2 + 0.019 * rotor;
  return { look: "plain", house: [-0.72 * long, 0.28 * long, high, -high / 2, high / 2], hub: [0.28 * long + 0.6 * thick, thick, 1.1 * thick], blade: chord, tower };
}

export type Size = ReturnType<typeof sizesOf>;
/** Every size of a turbine in meters: those of its type, or typical ones for its height and width. Some owners add the rotor or the power to the type, as in "NM 1000/60". */
export function sizesOf(turbine: Turbine) {
  const { hub, rotor, model = "" } = turbine, make = MAKES[model] ?? MAKES[model.replace(/\/\d+$/, "")] ?? typical(turbine), blade = rotor / 2, tower = typeof make.tower === "function" ? make.tower(hub) : make.tower, { concrete, lattice = false, green = false } = tower, { look, rack = 0, ring, label } = make, drop = look === "drop";
  const [back, front, wide, low, high] = make.house, [ahead, thick, nose] = make.hub, [chord, at, narrow] = make.blade, foot = lattice ? tower.foot / Math.SQRT2 : tower.foot / 2, neck = lattice ? tower.neck / Math.SQRT2 : tower.neck / 2;
  return {
    look, label, hub, blade, chord, at, narrow, back, front, wide, low, high, ahead, thick, nose, drop, rack, ring,
    /** Radii of the tower at its foot, under its house and where its concrete ends, and which share of its height that is. */
    foot, neck, lattice, waist: concrete ? concrete.wide / 2 : foot + (neck - foot) * JOINT, share: concrete ? Math.min(concrete.to / hub, 0.85) : JOINT, flare: concrete?.flare ?? 1,
    /** What the lower part of its tower is: 0 for steel, 1 for bare and 2 for painted concrete. */
    skin: !concrete ? 0 : concrete.painted ? 2 : 1,
    green, red: Boolean(make.red), lamps: make.lamps ?? (drop ? [thick * 0.35, -0.4] : [wide * 0.35, back + 1.2]),
    /** How high its two red lights stand over the middle of the rotor. */
    lampsAt: drop ? thick * 0.82 : high + rack,
    /** How it warns pilots, as is usual in Germany: from 100 meters with red on its blades, from 150 meters also on its house and tower. */
    warns: hub + blade > 150 ? 2 : hub + blade > 100 ? 1 : 0,
    /** Turns in a second. In a usual breeze the tips of most rotors move at about 50 meters in a second, so small ones turn faster. */
    turns: 50 / (2 * Math.PI * blade),
  };
}
/** How thick a tower is at a height, from its middle. The shader does the same for the towers far away. */
export function radiusAt({ hub, foot, neck, waist, share, flare, skin }: Size, y: number) {
  const t = Math.min(1, Math.max(0, y / hub));
  return t <= share ? waist + (foot - waist) * (1 - t / share) ** flare : THREE.MathUtils.lerp(waist * (skin === 1 ? NARROWER : 1), neck, (t - share) / (1 - share));
}
