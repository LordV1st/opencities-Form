import * as THREE from "three";
import type { Ground } from "./hills.ts";

/** Where the person with the phone is. `accuracy` is how many meters it may be off, and `facing` a compass direction in degrees, or null as long as nobody knows it. */
export type Here = { at: [lat: number, lon: number]; accuracy: number; facing: number | null };
export type HereMark = ReturnType<typeof hereOf>;

/** The shorter way around from one angle to another, in radians. */
export const swing = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** Goes from one number toward another, by so much at most. */
export const toward = (from: number, to: number, by: number) => from + THREE.MathUtils.clamp(to - from, -by, by);

const BLUE = "vec3(0.10, 0.45, 0.91)";
/** On the ground: a pale circle that shows how far off the spot may be, and a beam toward where the phone points. */
const groundVertex = `uniform float uReach; varying vec2 vAt; void main() { vAt = position.xy * uReach; gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt.x, 0.0, -vAt.y, 1.0); }`;
const groundFragment = `uniform float uAccuracy, uBeam, uFacing, uKnown; varying vec2 vAt;
void main() {
  float r = length(vAt), soft = fwidth(r), inside = 1.0 - smoothstep(uAccuracy - soft, uAccuracy, r);
  float circle = inside * mix(0.13, 0.5, smoothstep(uAccuracy - 3.0 * soft, uAccuracy - 2.0 * soft, r)) * smoothstep(0.09, 0.2, uAccuracy / uBeam);
  // Someone who stands in it would see everything in blue.
  circle *= 1.0 - smoothstep(7.0, 14.0, uAccuracy / uBeam);
  float off = abs(atan(sin(atan(vAt.x, vAt.y) - uFacing), cos(atan(vAt.x, vAt.y) - uFacing)));
  float beam = uKnown * (1.0 - smoothstep(0.46, 0.54, off)) * (1.0 - smoothstep(0.15, 1.0, r / uBeam)) * 0.85;
  gl_FragColor = vec4(${BLUE}, max(circle, beam));
}`;
/** The dot itself always has the same size on the screen. */
const dotVertex = `uniform float uDense; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = 30.0 * uDense; }`;
const dotFragment = `void main() {
  float r = length(gl_PointCoord - 0.5) * 30.0, white = 1.0 - smoothstep(10.0, 11.0, r), blue = 1.0 - smoothstep(7.0, 8.0, r);
  gl_FragColor = vec4(mix(vec3(white), ${BLUE}, blue), max(white, 0.35 * (1.0 - smoothstep(10.0, 15.0, r))));
}`;

/** The spot of the person with the phone, seen through houses and trees, so nobody loses it. It glides from one reading to the next. */
export function hereOf({ ground, scene, spot, dense, still }: { ground: Ground; scene: THREE.Scene; spot: (at: [lat: number, lon: number]) => [x: number, z: number]; dense: () => number; still: boolean }) {
  const u = { uReach: { value: 1 }, uAccuracy: { value: 0 }, uBeam: { value: 1 }, uFacing: { value: 0 }, uKnown: { value: 0 }, uDense: { value: 1 } };
  const flat = { uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide };
  const group = new THREE.Group(), circle = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...flat, vertexShader: groundVertex, fragmentShader: groundFragment }));
  const dot = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3)), new THREE.ShaderMaterial({ ...flat, vertexShader: dotVertex, fragmentShader: dotFragment }));
  circle.renderOrder = 27; dot.renderOrder = 28;
  for (const o of [circle, dot]) { o.frustumCulled = false; group.add(o); }
  // It shows on old maps and photos too.
  group.userData.stays = true;
  let to: { x: number; z: number; accuracy: number; facing: number | null } | null = null;
  const now = { x: 0, z: 0, facing: null as number | null };
  return {
    /** Where the mark is right now, in meters east and south of the middle of the map, and its compass direction in radians. */
    now,
    set({ at, accuracy, facing }: Here) {
      const [x, z] = spot(at), first = !to;
      to = { x, z, accuracy, facing: facing === null ? null : (facing * Math.PI) / 180 };
      if (!first) return;
      Object.assign(now, { x, z });
      u.uAccuracy.value = accuracy;
      scene.add(group);
    },
    step(dt: number, /** How far away the camera is, in meters. */ distance: number) {
      if (!to) return;
      const near = (rate: number) => (still ? 1 : 1 - Math.exp(-dt * rate)), k = near(2.5);
      now.x += (to.x - now.x) * k;
      now.z += (to.z - now.z) * k;
      u.uAccuracy.value += (to.accuracy - u.uAccuracy.value) * k;
      now.facing = to.facing === null ? null : now.facing === null ? to.facing : now.facing + swing(now.facing, to.facing) * near(12);
      u.uFacing.value = now.facing ?? 0;
      u.uKnown.value = now.facing === null ? 0 : 1;
      u.uBeam.value = distance * 0.14;
      u.uReach.value = Math.max(u.uAccuracy.value, u.uBeam.value) * 1.02;
      u.uDense.value = dense();
      group.position.set(now.x, ground(now.x, now.z) + 0.5, now.z);
    },
    remove() {
      scene.remove(group);
      for (const o of [circle, dot]) { o.geometry.dispose(); o.material.dispose(); }
    },
  };
}
