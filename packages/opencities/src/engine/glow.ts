import * as THREE from "three";
import type { Strip } from "./ribbon.ts";

/** Light that stands on the outline of an area like a curtain, for something flat or hidden, such as an old wall under trees. It goes up on `line`, over the ground at `up`, and is `tall` meters high. */
export type Curtain = Pick<Strip, "line" | "up"> & { tall: number; color: string; of: number };
/** How many seconds a curtain takes to rise, and by how many more the last one starts after the first. */
const RISE = 1.6, LATER = 0.7;
/** How much of it shows through houses and trees, and where nothing is in front of it. */
const SEE = [[false, 0.5], [true, 0.7]] as const;

const vertexShader = /* glsl */ `
  attribute vec4 aLight; // how many meters along the outline, how tall, 1 at its upper edge, and when it starts to rise, from 0 to 1
  attribute vec3 aColor; attribute float aOf; uniform float uRisen, uFar, uChosen; varying vec3 vColor; varying vec2 vPlace; varying float vShow;
  void main() {
    float t = clamp(uRisen * ${(1 + LATER / RISE).toFixed(3)} - aLight.w * ${(LATER / RISE).toFixed(3)}, 0.0, 1.0), one = uChosen < -0.5 ? 0.0 : abs(aOf - uChosen) < 0.5 ? 1.0 : -1.0;
    vec4 mv = viewMatrix * vec4(position + vec3(0.0, aLight.z * aLight.y * t * t * (3.0 - 2.0 * t) * (1.0 + 0.25 * max(0.0, one)), 0.0), 1.0);
    vColor = aColor; vPlace = vec2(aLight.x, aLight.z); vShow = (one < -0.5 ? 0.5 : 1.0 + 0.4 * max(0.0, one)) * (1.0 - 0.9 * smoothstep(uFar * 0.32, uFar * 1.25, length(mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }`;
const fragmentShader = /* glsl */ `
  uniform float uSee, uOn, uTime; varying vec3 vColor; varying vec2 vPlace; varying float vShow;
  void main() {
    // Two slow waves that run against each other, so that it never looks like a pattern.
    float wave = sin(vPlace.x * 0.21 + uTime * 0.9) * sin(vPlace.x * 0.083 - uTime * 0.55), up = 1.0 - vPlace.y;
    float much = clamp(uSee * uOn * vShow * up * (0.45 + 0.55 * up) * (0.86 + 0.24 * wave), 0.0, 1.0);
    // It adds light more than it covers what is behind it, and is almost white where it leaves the ground.
    gl_FragColor = vec4(mix(vColor, vec3(1.0, 0.96, 0.84), 0.55 * up * up * up) * much, much * 0.5);
  }`;

/** Draws curtains of light. `uOn` says how much of them shows and `uChosen` which one people chose, as for the lines of the areas. */
export function glowOf({ uFar, uOn, uChosen }: Record<"uFar" | "uOn" | "uChosen", THREE.IUniform>) {
  const group = new THREE.Group(), uRisen = { value: 0 }, uTime = { value: 0 };
  const inks = SEE.map(([depthTest, see]) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { uFar, uOn, uChosen, uRisen, uTime, uSee: { value: see } }, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, depthTest, side: THREE.DoubleSide }));
  const clear = () => { (group.children[0] as THREE.Mesh | undefined)?.geometry.dispose(); group.clear(); };
  return {
    group,
    /** Stands these up instead of the ones before. */
    show(curtains: Curtain[]) {
      clear();
      if (!curtains.length) return;
      const at: number[] = [], light: number[] = [], color: number[] = [], of: number[] = [], index: number[] = [];
      curtains.forEach((c, k) => {
        const rgb = new THREE.Color().setStyle(c.color, THREE.LinearSRGBColorSpace).toArray(), later = (k * 0.618) % 1;
        let along = 0;
        c.line.forEach(([x, y], i) => {
          if (i) { const o = at.length / 3; along += Math.hypot(x - c.line[i - 1][0], y - c.line[i - 1][1]); index.push(o - 2, o, o - 1, o - 1, o, o + 1); }
          for (const top of [0, 1]) { at.push(x, c.up[i], -y); light.push(along, c.tall, top, later); color.push(...rgb); of.push(c.of); }
        });
      });
      const shape = new THREE.BufferGeometry().setIndex(index);
      for (const [name, list, n] of [["position", at, 3], ["aLight", light, 4], ["aColor", color, 3], ["aOf", of, 1]] as const) shape.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      inks.forEach((ink, i) => { const mesh = new THREE.Mesh(shape, ink); mesh.frustumCulled = false; mesh.renderOrder = 21.95 + i * 0.001; group.add(mesh); });
    },
    /** Lets the same ones rise again. */
    rise() { uRisen.value = 0; },
    /** `dt` lets it rise, and `flow` moves its waves, which people can hold still. */
    step(dt: number, flow: number, still: boolean) { uRisen.value = still ? 1 : Math.min(1, uRisen.value + dt / (RISE + LATER)); uTime.value = (uTime.value + flow) % 3600; },
    /** For tests: how many corners it has and how far it rose. */
    status: () => ({ corners: (group.children[0] as THREE.Mesh | undefined)?.geometry.getAttribute("position").count ?? 0, risen: uRisen.value }),
    dispose() { clear(); for (const ink of inks) ink.dispose(); },
  };
}
