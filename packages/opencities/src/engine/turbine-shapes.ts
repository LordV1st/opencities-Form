import * as THREE from "three";

/** One turbine in `turbines.json`: its spot, how high its hub is and how wide its rotor in meters, its type, its power, and the day it started or should start. */
export type Turbine = { id: string; at: [lat: number, lon: number]; hub: number; rotor: number; /** Missing when the register has no type. */ model?: string; kw: number; since?: string; planned?: string | true };
export type TurbineFile = { source: string; license: string; read: string; turbines: Turbine[] };

/** A slice of a shape: where its middle is, half its width and height, how far it is turned, and how much it is shaped like a wing, from 0 to 1. */
type Slice = { at: [x: number, y: number, z: number]; a: number; b: number; turn?: number; wing?: number };

/** A smooth body through slices that lie one behind the other along z. `corner` 2 gives ellipses, and more gives boxes with round corners. */
function through(slices: Slice[], around: number, corner = 2) {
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
/** A tower with a radius and a height of 1. The shader gives each its own. */
export function towerShape(around = 20) {
  const rows = [0, 0.001, 0.05, 0.1, 0.15, 0.25, 0.4, 0.55, 0.62, 0.6201, 0.75, 1], g = new THREE.BufferGeometry(), position: number[] = [], index: number[] = [];
  rows.forEach((y, r) => { for (let i = 0; i <= around; i++) { const t = (i / around) * 2 * Math.PI; position.push(Math.cos(t), y, Math.sin(t)); const o = (r - 1) * (around + 1) + i; if (r && i < around) index.push(o, o + around + 1, o + 1, o + 1, o + around + 1, o + around + 2); } });
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  return g;
}

/** The sizes that the register doesn't have, as they are typical for a turbine of that height and width, in meters. */
export function sizesOf({ hub, rotor, model = "" }: Turbine) {
  const blade = rotor / 2, drop = /^enercon/i.test(model), head = drop ? 1 + 0.045 * blade : 0, cap = 0.4 + 0.021 * blade, long = 2.5 + 0.066 * rotor, high = 1.2 + 0.019 * rotor;
  return {
    blade, drop, head, cap, long, high, tip: hub + blade, wide: (blade / BLADE) ** 0.72,
    /** From the tower's middle to the middle of the blades. */
    ahead: drop ? head * 1.3 : long * 0.28 + cap * 0.6,
    foot: 0.8 + hub * 0.0195, neck: 0.45 + 0.0095 * rotor,
    /** Very tall towers are concrete below and steel above. */
    concrete: hub >= 138,
    /** How it warns pilots, as is usual in Germany: from 100 meters with red on its blades, from 150 meters also on its house and tower. */
    warns: hub + blade > 150 ? 2 : hub + blade > 100 ? 1 : 0,
    /** Turns in a second. In a usual breeze the tips of most rotors move at about 50 meters in a second, so small ones turn faster. */
    turns: 50 / (2 * Math.PI * blade),
  };
}
