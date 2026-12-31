import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paint } from "../shapes.ts";
import { BUILD, type Wheel } from "./physics.ts";

// A buggy at a scale of about 1 to 8: a painted shell on a black tub, big tires, and an arm, a shaft and a spring for each wheel that move with it. No real make was copied.
// Everything is in meters from the middle of its weight, facing +z, with its left on +x.
const { PI, abs, cos, max, min, sign, sin } = Math, V = THREE.Vector3;
const SHELL = 0xf06a16, STRIPE = 0xf4f1e8, GLASS = 0x10161c, BLACK = 0x1b1c1f, CARBON = 0x2b2d31, RUBBER = 0x1d1d1e, RIM = 0xe9e7df, NUT = 0x3a8fd6, STEEL = 0xaeb3b8, SPRING = 0x2f9be0, LAMP = 0xfff6dc, TAIL = 0xc3211b;
/** Where a wheel's middle is while the car stands. */
const LOW = BUILD.wheel - BUILD.middle;

type Paint = number | ((x: number, y: number, z: number) => number);
/** Gives every corner of a shape its color. */
function colored(g: THREE.BufferGeometry, color: Paint) {
  const flat = g.index ? g.toNonIndexed() : g, at = flat.getAttribute("position"), n = at.count, colors = new Float32Array(n * 3);
  if (flat !== g) g.dispose();
  flat.deleteAttribute("uv");
  // A triangle has one color, so that a stripe ends in a sharp line.
  for (let i = 0; i < n; i += 3) {
    const mean = (k: 0 | 1 | 2) => (at.getComponent(i, k) + at.getComponent(i + 1, k) + at.getComponent(i + 2, k)) / 3, c = paint(typeof color === "number" ? color : color(mean(0), mean(1), mean(2)));
    for (let k = 0; k < 3; k++) colors.set([c.r, c.g, c.b], (i + k) * 3);
  }
  flat.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return flat;
}
const box = (w: number, h: number, l: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, l).translate(x, y, z);
/** A rod from one spot to another. */
function rod(from: number[], to: number[], thick: number, sides = 6) {
  const a = new V(...(from as [number, number, number])), b = new V(...(to as [number, number, number])), g = new THREE.CylinderGeometry(thick, thick, a.distanceTo(b), sides);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** Slices from the nose to the tail: where it is, half its width, its lowest and highest point, and how square it is. */
type Slice = [z: number, half: number, low: number, high: number, square: number];
/** A smooth skin over slices, closed at both ends. `color` hears how far around a strip is, from 0 at the top over the car's left to 0.5 at the bottom and back with a minus sign, and where along the car it is. So stripes and windows end in clean lines. `fine` puts that many more slices between two. */
function skin(slices: Slice[], color: (around: number, z: number) => number, around = 36, fine = 6) {
  const curves = [0, 1, 2, 3, 4].map((k) => new THREE.CatmullRomCurve3(slices.map((s, i) => new V(i, s[k], 0)), false, "catmullrom", 0.35)), rows = (slices.length - 1) * fine, at: number[] = [], index: number[] = [], colors: number[] = [];
  const cut = (r: number) => curves.map((c) => c.getPoint(r / rows).y);
  for (let r = 0; r <= rows; r++) {
    const [z, half, low, high, square] = cut(r);
    for (let a = 0; a < around; a++) {
      const t = ((a + 0.5) / around) * 2 * PI, e = 2 / square, x = sign(sin(t)) * abs(sin(t)) ** e, y = sign(cos(t)) * abs(cos(t)) ** e;
      at.push(x * half, (low + high) / 2 + (y * (high - low)) / 2, z);
    }
  }
  const put = (hex: number, ...three: number[]) => { index.push(...three); const c = paint(hex); for (let i = 0; i < 3; i++) colors.push(c.r, c.g, c.b); };
  for (let r = 0; r < rows; r++) {
    const z = (cut(r)[0] + cut(r + 1)[0]) / 2;
    for (let a = 0; a < around; a++) { const p = r * around + a, q = r * around + ((a + 1) % around), share = (a + 1) / around, hex = color(share > 0.5 ? share - 1 : share, z); put(hex, p, q, p + around); put(hex, q, q + around, p + around); }
  }
  for (const [row, way] of [[0, 1], [rows, -1]]) {
    const middle = at.length / 3, [z, , low, high] = cut(row);
    at.push(0, (low + high) / 2, z);
    for (let a = 0; a < around; a++) { const p = row * around + a, q = row * around + ((a + 1) % around); put(color(0.3, z), ...(way > 0 ? [middle, q, p] : [middle, p, q])); }
  }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setIndex(index);
  g.computeVertexNormals();
  const flat = g.toNonIndexed().setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.dispose();
  return flat;
}

/** The painted shell with its windows, a white stripe down the middle and a black sill. */
function shellOf() {
  const stripe = (around: number) => (abs(around) > 0.04 && abs(around) < 0.1 ? STRIPE : SHELL);
  const body = skin([[0.262, 0.03, -0.006, 0.012, 2.2], [0.245, 0.062, -0.016, 0.03, 2.6], [0.19, 0.078, -0.022, 0.05, 2.8], [0.11, 0.082, -0.024, 0.066, 3], [0.04, 0.094, -0.026, 0.072, 3.4], [-0.05, 0.101, -0.026, 0.074, 3.4], [-0.12, 0.092, -0.024, 0.072, 3], [-0.19, 0.078, -0.016, 0.066, 2.8], [-0.225, 0.06, -0.004, 0.056, 2.6]], (a) => (abs(a) > 0.36 ? BLACK : stripe(a)));
  // Windows all around, with a roof, two pillars and a tail in the color of the shell.
  const cabin = skin([[0.105, 0.046, 0.056, 0.066, 2.4], [0.06, 0.06, 0.056, 0.098, 2.8], [0.015, 0.066, 0.056, 0.126, 3.2], [-0.045, 0.066, 0.056, 0.13, 3.2], [-0.1, 0.058, 0.056, 0.116, 3], [-0.165, 0.044, 0.056, 0.074, 2.4]], (a, z) => (abs(a) > 0.3 ? SHELL : (abs(a) < 0.12 && z < 0.02 && z > -0.085) || z < -0.128 ? stripe(a) : abs(a) > 0.1 && (abs(z - 0.024) < 0.006 || abs(z + 0.05) < 0.006 || z < -0.105) ? SHELL : GLASS));
  // The hood opens toward the driver, and every fender is a flare over its wheel.
  const scoop = skin([[0.16, 0.018, 0.05, 0.06, 2.4], [0.125, 0.026, 0.055, 0.079, 3], [0.085, 0.028, 0.055, 0.081, 3]], (_a, z) => (z > 0.142 ? BLACK : SHELL), 20, 4);
  const flares = [1, -1].flatMap((s) => [1, -1].map((f) => new THREE.TorusGeometry(0.094, 0.009, 6, 20, PI * 0.62).rotateZ(PI * 0.19).scale(1, 0.9, 2.6).rotateY(PI / 2).translate(s * 0.093, LOW - 0.006, f * 0.17)));
  return mergeGeometries([
    body, cabin, scoop,
    ...flares.map((g) => colored(g, BLACK)),
    // The high wing at the back, which people know these cars by.
    colored(box(0.2, 0.005, 0.05).rotateX(0.12).translate(0, 0.127, -0.243), SHELL), colored(box(0.2, 0.005, 0.026).rotateX(0.5).translate(0, 0.1355, -0.279), STRIPE),
    ...[1, -1].map((s) => colored(box(0.004, 0.036, 0.082, s * 0.1, 0.13, -0.252), STRIPE)),
  ]);
}

/** Everything black below and around the shell: the tub, the bumpers, the towers that hold the springs, the wing's struts and the bar with its lamps. */
function frameOf() {
  const parts: THREE.BufferGeometry[] = [], put = (g: THREE.BufferGeometry, c: Paint) => parts.push(colored(g, c));
  put(box(0.15, 0.01, 0.36, 0, -0.041, 0), CARBON);
  // The tub bends up at both ends, so it slides over what it hits.
  for (const f of [1, -1]) { put(box(0.105, 0.008, 0.075).rotateX(-f * 0.3).translate(0, -0.031, f * 0.212), CARBON); put(box(0.062, 0.05, 0.052, 0, -0.012, f * 0.17), BLACK); put(box(0.112, 0.062, 0.006, 0, 0.03, f * 0.137), CARBON); }
  // A soft bumper in front, a guard behind, and bars along the sides.
  put(new THREE.CapsuleGeometry(0.013, 0.12, 4, 8).rotateZ(PI / 2).scale(1, 1, 1.4).translate(0, -0.018, 0.268), BLACK);
  put(box(0.1, 0.02, 0.012, 0, -0.016, -0.246), BLACK);
  for (const s of [1, -1]) {
    put(rod([s * 0.074, -0.038, 0.09], [s * 0.112, -0.024, 0.055], 0.005), BLACK); put(rod([s * 0.112, -0.024, 0.055], [s * 0.112, -0.024, -0.055], 0.005), BLACK); put(rod([s * 0.112, -0.024, -0.055], [s * 0.074, -0.038, -0.09], 0.005), BLACK);
    put(rod([s * 0.034, 0.05, -0.2], [s * 0.05, 0.126, -0.246], 0.005), CARBON);
    put(rod([s * 0.05, 0.12, -0.02], [s * 0.05, 0.142, -0.01], 0.003), BLACK);
  }
  put(box(0.118, 0.013, 0.012, 0, 0.143, -0.01), BLACK);
  // The motor looks out at the back, as it needs air.
  put(new THREE.CylinderGeometry(0.02, 0.02, 0.062, 14).rotateZ(PI / 2).translate(0, 0.02, -0.232), STEEL);
  for (let i = -2; i <= 2; i++) put(new THREE.CylinderGeometry(0.0225, 0.0225, 0.004, 14).rotateZ(PI / 2).translate(i * 0.012, 0.02, -0.232), NUT);
  return mergeGeometries(parts);
}

/** Lamps in the nose, on the roof and at the back. They need no light from outside. */
const lampsOf = () => mergeGeometries([
  ...[1, -1].map((s) => colored(new THREE.CylinderGeometry(0.0115, 0.0115, 0.006, 14).rotateX(PI / 2 - 0.35).translate(s * 0.05, 0.022, 0.2475), LAMP)),
  ...[-2, -1, 0, 1, 2].map((i) => colored(new THREE.CylinderGeometry(0.0052, 0.0052, 0.004, 10).rotateX(PI / 2).translate(i * 0.022, 0.143, -0.003), LAMP)),
  ...[1, -1].map((s) => colored(box(0.022, 0.009, 0.004, s * 0.036, 0.042, -0.2275), TAIL)),
]);

/** One wheel around x, with its outside toward +x: a tire with blocks in three rows, and a dish with six spokes. */
function wheelOf() {
  const r = BUILD.wheel, wide = 0.038, parts: THREE.BufferGeometry[] = [], round = (line: [number, number][], n = 28) => new THREE.LatheGeometry(line.map(([x, y]) => new THREE.Vector2(x, y)), n).rotateZ(-PI / 2);
  parts.push(colored(round([[0.05, -wide + 0.004], [0.062, -wide], [0.0705, -wide + 0.006], [0.0735, -wide + 0.016], [0.0742, 0], [0.0735, wide - 0.016], [0.0705, wide - 0.006], [0.062, wide], [0.05, wide - 0.004]]), RUBBER));
  const many = 17;
  for (let i = 0; i < many; i++) for (const [side, by] of [[0, 0], [1, 0.5], [-1, 0.5]]) {
    const turn = ((i + by) / many) * 2 * PI, g = side ? box(0.021, 0.012, 0.0135).rotateZ(-side * 0.36).rotateY(side * 0.32).translate(side * 0.0255, r - 0.0078, 0) : box(0.019, 0.01, 0.014).rotateY(i % 2 ? 0.45 : -0.45).translate(0, r - 0.005, 0);
    parts.push(colored(g.rotateX(turn), RUBBER));
  }
  parts.push(colored(round([[0.049, wide - 0.005], [0.0515, wide - 0.002], [0.052, wide - 0.008], [0.047, wide - 0.016], [0.044, 0.006], [0.044, -wide + 0.006], [0.051, -wide + 0.002]]), RIM), colored(round([[0.0005, 0.006], [0.044, 0.004]], 20), BLACK));
  for (let i = 0; i < 6; i++) parts.push(colored(box(0.007, 0.041, 0.012, 0.0165, 0.0265, 0).rotateZ(-0.2).translate(0.004, 0, 0).rotateX((i / 6) * 2 * PI), RIM));
  parts.push(colored(new THREE.CylinderGeometry(0.013, 0.014, 0.012, 14).rotateZ(-PI / 2).translate(0.02, 0, 0), RIM), colored(new THREE.CylinderGeometry(0.0075, 0.0075, 0.012, 6).rotateZ(-PI / 2).translate(0.029, 0, 0), NUT));
  return mergeGeometries(parts);
}

/** A spring of six turns, 1 long from 0 up along y. */
function coilOf() {
  const turns = 6, line = new (class extends THREE.Curve<THREE.Vector3> { getPoint(t: number, to = new V()) { const a = t * turns * 2 * PI; return to.set(cos(a), t, sin(a)); } })(), g = new THREE.TubeGeometry(line, turns * 10, 0.16, 4);
  return colored(g, SPRING);
}

export type Look = ReturnType<typeof lookOf>;
/** The whole car. `env` is what its paint reflects. */
export function lookOf(env: THREE.Texture) {
  const group = new THREE.Group(), owned: { dispose(): void }[] = [], own = <T extends { dispose(): void }>(x: T) => { owned.push(x); return x; };
  const shine = own(new THREE.MeshPhysicalMaterial({ vertexColors: true, envMap: env, metalness: 0.1, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.8 })), dull = own(new THREE.MeshStandardMaterial({ vertexColors: true, envMap: env, roughness: 0.72, metalness: 0.05, envMapIntensity: 0.6 })), light = own(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(own(g), m); o.renderOrder = 10; group.add(o); return o; };
  const many = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => { const o = own(new THREE.InstancedMesh(own(g), m, n)); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.renderOrder = 10; o.frustumCulled = false; group.add(o); return o; };
  mesh(shellOf(), shine); mesh(frameOf(), dull); mesh(lampsOf(), light);
  const tires = many(wheelOf(), dull, 4), coils = many(coilOf(), dull, 4), plain = new THREE.CylinderGeometry(1, 1, 1, 7).translate(0, 0.5, 0), PER = 7, rods = many(colored(plain, 0xffffff), dull, 4 * PER);
  const tone = [BLACK, BLACK, BLACK, STEEL, STEEL, NUT, STEEL].map((c) => paint(c));
  for (let i = 0; i < 4 * PER; i++) rods.setColorAt(i, tone[i % PER]);
  // The antenna is as long as the car is high, and carries a small flag.
  const whip = new THREE.Group(), pole = mesh(mergeGeometries([colored(rod([0, 0, 0], [0, 0.2, 0], 0.0013, 5), BLACK), colored(new THREE.PlaneGeometry(0.05, 0.028).rotateY(PI / 2).translate(0, 0.183, -0.026), SHELL)]), own(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  whip.position.set(0.056, 0.062, -0.14); whip.add(pole); group.add(whip);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), tilt = new THREE.Quaternion(), size = new V(), from = new V(), way = new V(), up = new V(0, 1, 0), hub = new V(), foot = new V(), top = new V(), X = new V(1, 0, 0), Y = up;
  const lay = (into: THREE.InstancedMesh, i: number, a: THREE.Vector3, b: THREE.Vector3, thick: number, starts = 0, ends = 1) => {
    way.subVectors(b, a); from.copy(a).addScaledVector(way, starts);
    const long = way.length();
    into.setMatrixAt(i, m.compose(from, q.setFromUnitVectors(up, way.divideScalar(long)), size.set(thick, long * (ends - starts), thick)));
  };
  return {
    group, whip, materials: [shine, dull],
    /** Moves the wheels with their arms and springs to where the physics have them. */
    move(wheels: readonly Wheel[], steered: number) {
      wheels.forEach((w, i) => {
        const s = w.side, z = (w.front ? 1 : -1) * BUILD.base * 0.5, y = LOW + max(-0.03, min(0.06, w.pressed - (BUILD.weight * 9.81) / 4 / BUILD.spring)), k = i * PER;
        hub.set((s * BUILD.track) / 2, y, z);
        // The outside of a wheel looks away from the car, so those on the right are turned around.
        q.setFromAxisAngle(Y, (w.front ? steered : 0) + (s < 0 ? PI : 0)).multiply(tilt.setFromAxisAngle(X, s * w.turned));
        tires.setMatrixAt(i, m.compose(hub, q, size.set(1, 1, 1)));
        const inner = s * 0.128;
        for (const [j, dz] of [0.032, -0.032].entries()) lay(rods, k + j, top.set(s * 0.045, -0.036, z + dz), foot.set(inner, y - 0.022, z), 0.0052);
        lay(rods, k + 2, top.set(s * 0.05, 0.02, z), foot.set(inner, y + 0.024, z), 0.004);
        lay(rods, k + 3, top.set(s * 0.03, -0.014, z), foot.set(inner, y, z), 0.0045);
        // The spring stands on the lower arm and hangs from the tower.
        const t = 0.62, tower = (w.front ? -1 : 1) * 0.026;
        foot.set(s * 0.045 + (inner - s * 0.045) * t, -0.036 + (y - 0.022 + 0.036) * t + 0.006, z + tower); top.set(s * 0.05, 0.062, z + tower);
        lay(rods, k + 4, foot, top, 0.0034); lay(rods, k + 5, foot, top, 0.0082, 0.5, 1);
        lay(coils, i, foot, top, 0.0128, 0.08, 0.84);
        lay(rods, k + 6, top.set(s * 0.03, 0.002, z + (w.front ? -0.036 : 0.036)), foot.set(inner, y + 0.006, z + (w.front ? -0.036 * cos(steered) : 0.036)), 0.0028);
      });
      for (const o of [tires, rods, coils]) o.instanceMatrix.needsUpdate = true;
    },
    dispose() { group.removeFromParent(); for (const o of owned) o.dispose(); },
  };
}
