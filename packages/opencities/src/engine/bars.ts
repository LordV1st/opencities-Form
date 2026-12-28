import * as THREE from "three";
import { letGo } from "./corners.ts";
import type { Ground } from "./hills.ts";
import { setBack } from "./parts.ts";
import { blockOf, first, type Solid } from "./pick.ts";
import { haze } from "./trail-shaders.ts";

/** A spot in meters east and south of the middle of the map. */
type Flat = { x: number; z: number };
/** A column over an area that bulges outward everywhere. */
export type Bar = { /** The corners of the area. */ flat: Flat[]; middle: Flat; /** How many meters it rises over the ground. */ tall: number; color: string; /** The place of the area in the list. */ area: number; /** The number by which it is chosen, together with others that have the same. */ of: number };
type Host = { ground: Ground; dense: THREE.IUniform<number> } & Record<"uFar" | "uNight" | "uOn" | "uChosen", THREE.IUniform>;

/** How many meters stay free around each column inside its area, so that neighbors don't look like one wall, and how deep it stands in the ground, where the land is uneven between its corners. */
const FREE = 4, DEEP = 6;
/** How many seconds a column takes to rise, and by how many more the last one starts after the first. */
const RISE = 1.1, LATER = 0.9;
/** How strongly the color covers what is behind it: close by, where people want to find their street, and from so many meters away. */
const CLOSE = 0.28, COVERS = 0.84, FROM = 200, FULL = 900;

const vertexShader = /* glsl */ `
  attribute vec4 aEdge; // how many meters it is to the left, the right and the upper edge of this side, and by how many this corner rises
  attribute vec3 aColor; attribute vec2 aBar; // its number, and when it rises, from 0 for the first to 1 for the last
  uniform float uRisen, uChosen; varying vec3 vColor, vEdge; varying float vShow, vOne, vFar;
  ${haze}
  void main() {
    float t = clamp(uRisen * ${(1 + LATER / RISE).toFixed(3)} - aBar.y * ${(LATER / RISE).toFixed(3)}, 0.0, 1.0), up = 1.0 - (1.0 - t) * (1.0 - t) * (1.0 - t);
    vec4 mv = viewMatrix * vec4(position + vec3(0.0, aEdge.w * up, 0.0), 1.0);
    vOne = abs(aBar.x - uChosen) < 0.5 ? 1.0 : 0.0;
    vFar = length(mv.xyz); vColor = aColor; vEdge = vec3(aEdge.xy, aEdge.z * up); vShow = clear(vFar) * smoothstep(0.0, 0.1, up);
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
    const position: number[] = [], edge: number[] = [], tint: number[] = [], about: number[] = [], index: number[] = [], ink = new THREE.Color(), last = Math.max(1, ...bars.map(({ middle: m }) => Math.hypot(m.x, m.z)));
    solids = bars.map(({ flat, middle, tall, color, area, of }) => {
      // Its corners run the same way for every column, so that all sides face out.
      const out = flat.map((p) => new THREE.Vector2(p.x, -p.z));
      if (THREE.ShapeUtils.isClockWise(out)) out.reverse();
      const ring = setBack(out, out.map(() => true), FREE) ?? out, feet = ring.map((p) => ground(p.x, -p.y)), later = Math.hypot(middle.x, middle.z) / last;
      ink.setStyle(color, THREE.LinearSRGBColorSpace);
      const put = (x: number, y: number, z: number, light: number, left: number, right: number, top: number, up: number) => { position.push(x, y, z); edge.push(left, right, top, up); tint.push(ink.r * light, ink.g * light, ink.b * light); about.push(of, later); return position.length / 3 - 1; };
      /** How far the middle is from the nearest side. */
      let near = Infinity;
      ring.forEach((a, k) => {
        // Walls toward the south and the west are lighter, as in the afternoon.
        const next = (k + 1) % ring.length, b = ring[next], wide = a.distanceTo(b), light = 0.8 + 0.11 * (((b.x - a.x) * 0.87 - (b.y - a.y) * 0.5) / wide), low = put(a.x, feet[k] - DEEP, -a.y, light, 0, wide, tall + DEEP, 0);
        put(b.x, feet[next] - DEEP, -b.y, light, wide, 0, tall + DEEP, 0); put(b.x, feet[next], -b.y, light, wide, 0, 0, tall); put(a.x, feet[k], -a.y, light, 0, wide, 0, tall);
        index.push(low, low + 1, low + 2, low, low + 2, low + 3);
        near = Math.min(near, Math.abs((b.x - a.x) * (a.y + middle.z) - (a.x - middle.x) * (b.y - a.y)) / wide);
      });
      // The lid is a fan around its middle, where the edge is farthest away.
      const hub = put(middle.x, feet.reduce((sum, y) => sum + y, 0) / feet.length, middle.z, 1, near, near, near, tall), rim = ring.map((p, k) => put(p.x, feet[k], -p.y, 1, 0, 0, 0, tall));
      rim.forEach((r, k) => index.push(hub, r, rim[(k + 1) % rim.length]));
      // Whoever is inside a column looks out of it, because its sides only show from outside.
      return { ...blockOf(String(area), ring, Math.min(...feet) - DEEP, Math.max(...feet) + tall), open: true };
    });
    const g = new THREE.BufferGeometry().setIndex(index);
    for (const [key, list, size] of [["position", position, 3], ["aEdge", edge, 4], ["aColor", tint, 3], ["aBar", about, 2]] as const) g.setAttribute(key, new THREE.Float32BufferAttribute(list, size));
    return letGo(g);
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
    /** The area whose column a ray meets first, within so many meters, or null. */
    under(ray: THREE.Ray, far: number) { const [near, hit] = first(ray, solids); return hit && near < far ? Number(hit.id) : null; },
    /** For tests: how many there are and how far they rose. */
    status: () => ({ many: solids.length, risen: uRisen.value }),
    dispose() { clear(); depth.dispose(); paint.dispose(); },
  };
}
