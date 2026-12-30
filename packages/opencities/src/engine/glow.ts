import * as THREE from "three";
import { shapeOf, type Strip } from "./ribbon.ts";
import { CHOSEN, haze, LIGHT, nearby } from "./trail-shaders.ts";

/** How many seconds a curtain takes to rise, and by how many more the last one starts after the first. */
const RISE = 1.6, LATER = 0.7;
/** How much of it shows through houses and trees, and where nothing is in front of it. Each spot is drawn only once. */
const SEE = [[THREE.GreaterDepth, 0.5], [THREE.LessEqualDepth, 1.05]] as const;
/** When one that gives way shows through what is in front of it, not at all and in full: how steeply people look down at it, and from how many meters away. From close to the ground half a town would lie between, and close by it is a yellow patch in a tree or on a roof. */
const STEEP = [0.04, 0.14] as const, FAR = [250, 600] as const;

const vertexShader = /* glsl */ `
  attribute vec3 aPlace; // how many meters along the outline, 1 at its upper edge and -1 at the lower one, and how tall, below zero where it gives way up close
  attribute vec3 aColor; attribute float aRoute; uniform float uRisen, uChosen, uSee; varying vec3 vColor; varying vec2 vPlace; varying float vShow;
  ${haze}
  void main() {
    float top = aPlace.y * 0.5 + 0.5, t = clamp(uRisen * ${(1 + LATER / RISE).toFixed(3)} - fract(aRoute * 0.618) * ${(LATER / RISE).toFixed(3)}, 0.0, 1.0), one = uChosen < -0.5 ? 0.0 : abs(aRoute - uChosen) < 0.5 ? 1.0 : -1.0;
    vec4 mv = viewMatrix * vec4(position + vec3(0.0, top * abs(aPlace.z) * t * t * (3.0 - 2.0 * t) * (1.0 + 0.25 * max(0.0, one)), 0.0), 1.0);
    vColor = aColor; vPlace = vec2(aPlace.x, top); vShow = uSee * (one < -0.5 ? 0.5 : 1.0 + 0.4 * max(0.0, one)) * clear(length(mv.xyz)) * (aPlace.z < 0.0 ? ${nearby(`length(mv.xyz) / (one > 0.5 ? ${CHOSEN.toFixed(1)} : 1.0)`, LIGHT)} * (uSee < 1.0 ? smoothstep(${STEEP[0]}, ${STEEP[1]}, (cameraPosition.y - position.y) / length(mv.xyz)) * ${nearby("length(mv.xyz)", FAR)} : 1.0) : 1.0);
    gl_Position = projectionMatrix * mv;
  }`;
const fragmentShader = /* glsl */ `
  uniform float uOn, uTime; varying vec3 vColor; varying vec2 vPlace; varying float vShow;
  void main() {
    // Two slow waves that run against each other, so that it never looks like a pattern.
    float wave = sin(vPlace.x * 0.21 + uTime * 0.9) * sin(vPlace.x * 0.083 - uTime * 0.55), up = 1.0 - vPlace.y;
    float much = clamp(uOn * vShow * up * (0.45 + 0.55 * up) * (0.86 + 0.24 * wave), 0.0, 1.4);
    // It adds light more than it covers what is behind it, and is almost white where it leaves the ground.
    gl_FragColor = vec4(mix(vColor, vec3(1.0, 0.96, 0.84), 0.55 * up * up * up) * much, much * 0.5);
  }`;

/** Draws light that stands on lines like a curtain, for something flat or hidden, such as an old wall under trees. `uOn` says how much of it shows and `uChosen` which one people chose, as for the lines of the areas. */
export function glowOf({ uFar, uOn, uChosen }: Record<"uFar" | "uOn" | "uChosen", THREE.IUniform>) {
  const group = new THREE.Group(), uRisen = { value: 0 }, uTime = { value: 0 };
  const inks = SEE.map(([depthFunc, see]) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { uFar, uOn, uChosen, uRisen, uTime, uSee: { value: see } }, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, depthFunc, side: THREE.DoubleSide }));
  const clear = () => { (group.children[0] as THREE.Mesh | undefined)?.geometry.dispose(); group.clear(); };
  return {
    group,
    /** Stands these up instead of the ones before. The `shift` of a strip is how many meters each point is along the line, and `wide` how many the curtain is tall. */
    show(strips: Strip[]) {
      clear();
      if (!strips.length) return;
      const shape = shapeOf(strips);
      inks.forEach((ink, i) => { const mesh = new THREE.Mesh(shape, ink); mesh.frustumCulled = false; mesh.renderOrder = 21.95 + i * 0.001; group.add(mesh); });
    },
    /** Lets them rise from the ground once more. */
    rise() { uRisen.value = 0; },
    /** `dt` lets them rise, and `flow` moves their waves, which people can hold still. */
    step(dt: number, flow: number, still: boolean) { uRisen.value = still ? 1 : Math.min(1, uRisen.value + dt / (RISE + LATER)); uTime.value = (uTime.value + flow) % 3600; },
    /** For tests: how many corners they have and how far they rose. */
    status: () => ({ corners: (group.children[0] as THREE.Mesh | undefined)?.geometry.getAttribute("position").count ?? 0, risen: uRisen.value }),
    dispose() { clear(); for (const ink of inks) ink.dispose(); },
  };
}
