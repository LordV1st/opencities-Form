import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { clearFor, pick, type Solid } from "./pick.ts";
import { haze } from "./trail-shaders.ts";

/** A column over an area that bulges outward everywhere. */
export type Bar = { /** The corners of the area, in meters east and south of the middle of the map. */ flat: { x: number; z: number }[]; /** How many meters it rises over the ground. */ tall: number; color: string; /** Its number, by which it is chosen. */ of: number };
type Host = { ground: Ground; dense: THREE.IUniform<number> } & Record<"uFar" | "uNight" | "uOn" | "uChosen", THREE.IUniform>;

/** How many meters stay free around each column inside its area, so that neighbors don't look like one wall, and how deep it stands in the ground, where the land is uneven between its corners. */
const FREE = 4, DEEP = 6;
/** How many seconds a column takes to rise, and by how many more the last one starts after the first. */
const RISE = 1.1, LATER = 0.9;
/** How strongly the color covers what is behind it: close by, where people want to find their street, and from so many meters away. */
const CLOSE = 0.28, COVERS = 0.84, FROM = 200, FULL = 900;

const vertexShader = /* glsl */ `
  attribute vec4 aEdge; // how many meters it is to the left, the right and the upper edge of this side, and by how many this corner rises
  attribute vec3 aColor; attribute vec3 aBar; // its number, how light this side is, and when it rises, from 0 for the first to 1 for the last
  uniform float uRisen, uChosen; varying vec3 vColor, vEdge; varying float vShow, vOne, vFar;
  ${haze}
  void main() {
    float t = clamp(uRisen * ${(1 + LATER / RISE).toFixed(3)} - aBar.z * ${(LATER / RISE).toFixed(3)}, 0.0, 1.0), up = 1.0 - (1.0 - t) * (1.0 - t) * (1.0 - t);
    vec4 mv = viewMatrix * vec4(position + vec3(0.0, aEdge.w * up, 0.0), 1.0);
    vOne = abs(aBar.x - uChosen) < 0.5 ? 1.0 : 0.0;
    vFar = length(mv.xyz); vColor = aColor * aBar.y; vEdge = vec3(aEdge.xy, aEdge.z * up); vShow = clear(vFar) * smoothstep(0.0, 0.1, up);
    gl_Position = projectionMatrix * mv;
  }`;
const fragmentShader = /* glsl */ `
  uniform float uOn, uNight, uDense; varying vec3 vColor, vEdge; varying float vShow, vOne, vFar;
  void main() {
    // A bright line along its edges, as thin on the screen from everywhere. Where a column is only some pixels wide, the lines would be all that is left of it.
    float off = min(min(vEdge.x, vEdge.y), vEdge.z), pixel = max(fwidth(off), 1e-4), wide = pixel * uDense * (vOne > 0.5 ? 3.0 : 1.1);
    float line = (1.0 - smoothstep(wide * 0.6, wide * 1.4, off)) * (vOne > 0.5 ? 1.0 : 0.6 * (1.0 - smoothstep(4.0, 12.0, pixel * uDense)));
    float much = mix(${CLOSE.toFixed(2)}, ${COVERS.toFixed(2)}, smoothstep(${FROM.toFixed(1)}, ${FULL.toFixed(1)}, vFar));
    gl_FragColor = vec4(mix(vColor, vec3(1.0), line) * mix(1.0, 0.72, uNight), uOn * vShow * max(much, line * 0.9));
  }`;

/**
 * Columns for what should show as a height, such as how many people live in an area. They are see-through, so that the streets below stay
 * in sight, but only toward the city: of two columns one behind the other, people see the nearer one alone.
 */
export function barsOf({ ground, dense, ...shared }: Host) {
  const group = new THREE.Group(), uRisen = { value: 0 }, uniforms = { ...shared, uDense: dense, uRisen };
  // First only how near they are, a little farther than they really are, and then the color of what is nearest.
  const depth = new THREE.ShaderMaterial({ vertexShader, fragmentShader: "void main() { gl_FragColor = vec4(0.0); }", uniforms, transparent: true, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const paint = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false });
  let solids: Solid[] = [];
  const clear = () => { (group.children[0] as THREE.Mesh | undefined)?.geometry.dispose(); group.clear(); solids = []; };
  /** The shape of all columns together. */
  const shapeOf = (bars: Bar[]) => {
    const at: number[] = [], edge: number[] = [], color: number[] = [], bar: number[] = [], index: number[] = [], ink = new THREE.Color(), last = Math.max(1, ...bars.map(({ flat: [a] }) => Math.hypot(a.x, a.z)));
    solids = bars.map(({ flat, tall, color: name, of }, i) => {
      const n = flat.length, turn = flat.reduce((sum, a, k) => { const b = flat[(k + 1) % n]; return sum + a.x * b.z - b.x * a.z; }, 0), mid = { x: flat.reduce((s, p) => s + p.x, 0) / n, z: flat.reduce((s, p) => s + p.z, 0) / n };
      // Its corners run the same way for every column, so that all sides face out.
      const ring = (turn > 0 ? [...flat].reverse() : flat).map((p) => { const dx = mid.x - p.x, dz = mid.z - p.z, far = Math.hypot(dx, dz), t = Math.min(0.5, (FREE * Math.SQRT2) / far); return { x: p.x + dx * t, z: p.z + dz * t }; }), feet = ring.map((p) => ground(p.x, p.z));
      const later = Math.hypot(flat[0].x, flat[0].z) / last;
      ink.setStyle(name, THREE.LinearSRGBColorSpace);
      const put = (p: { x: number; z: number }, y: number, light: number, left: number, right: number, top: number, up: number) => { at.push(p.x, y, p.z); edge.push(left, right, top, up); color.push(ink.r, ink.g, ink.b); bar.push(of, light, later); return at.length / 3 - 1; };
      ring.forEach((a, k) => {
        // Walls toward the south and the west are lighter, as in the afternoon.
        const b = ring[(k + 1) % n], wide = Math.hypot(b.x - a.x, b.z - a.z), light = 0.8 + 0.11 * (((a.z - b.z) * -0.5 + (b.x - a.x) * 0.87) / wide), [y, w] = [feet[k], feet[(k + 1) % n]];
        const [p, q, r, s] = [put(a, y - DEEP, light, 0, wide, tall + DEEP, 0), put(b, w - DEEP, light, wide, 0, tall + DEEP, 0), put(b, w, light, wide, 0, 0, tall), put(a, y, light, 0, wide, 0, tall)];
        index.push(p, q, r, p, r, s);
      });
      // The lid is a fan around its middle, where the edge is farthest away.
      const inner = Math.min(...ring.map((a, k) => { const b = ring[(k + 1) % n]; return Math.abs((b.x - a.x) * (a.z - mid.z) - (a.x - mid.x) * (b.z - a.z)) / Math.hypot(b.x - a.x, b.z - a.z); })), hub = put(mid, feet.reduce((s, y) => s + y, 0) / n, 1, inner, inner, inner, tall), rim = ring.map((p, k) => put(p, feet[k], 1, 0, 0, 0, tall));
      rim.forEach((r, k) => index.push(hub, r, rim[(k + 1) % n]));
      const low = Math.min(...feet) - DEEP, high = Math.max(...feet) + tall, box = new THREE.Box3();
      for (const p of ring) for (const y of [low, high]) box.expandByPoint(new THREE.Vector3(p.x, y, p.z));
      return { id: String(i), ring: ring.map((p) => new THREE.Vector2(p.x, -p.z)), low, high, box };
    });
    const g = new THREE.BufferGeometry().setIndex(index);
    for (const [key, list, size] of [["position", at, 3], ["aEdge", edge, 4], ["aColor", color, 3], ["aBar", bar, 3]] as const) g.setAttribute(key, new THREE.Float32BufferAttribute(list, size));
    return g;
  };
  return {
    group,
    /** Stands these up instead of the ones before. */
    show(bars: Bar[], order: number) {
      clear();
      if (!bars.length) return;
      const shape = shapeOf(bars);
      [depth, paint].forEach((m, i) => { const mesh = new THREE.Mesh(shape, m); mesh.frustumCulled = false; mesh.renderOrder = order + i * 0.001; group.add(mesh); });
    },
    /** Lets them rise from the ground once more. */
    rise() { uRisen.value = 0; },
    step(dt: number, still: boolean) { uRisen.value = still ? 1 : Math.min(1, uRisen.value + dt / (RISE + LATER)); },
    /** The place in the list of the first column that a ray meets within so many meters, or null. */
    under(ray: THREE.Ray, far: number) { const hit = pick(ray, solids); return hit && clearFor(ray, [hit]) < far ? Number(hit.id) : null; },
    /** For tests: how many there are and how far they rose. */
    status: () => ({ bars: solids.length, risen: uRisen.value }),
    dispose() { clear(); depth.dispose(); paint.dispose(); },
  };
}
