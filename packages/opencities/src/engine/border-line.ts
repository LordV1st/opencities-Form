import * as THREE from "three";
import type { Ground } from "./hills.ts";

/** What `border.json` holds: the city's border as rings of [latitude, longitude], and where it comes from. */
export type BorderFile = { source: string; rings: [lat: number, lon: number][][] };
type Host = {
  file: BorderFile; ground: Ground; scene: THREE.Scene; scale: THREE.IUniform<number>;
  /** Pixels of the screen for each pixel of the page. */
  dense: () => number;
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
};

/** Meters between two spots of the line, and how far it floats over the ground, so grass and the far, simpler ground don't cover it. */
const PACE = 15, OVER = 1.5;
/** Half its width: pixels on the screen, and at least so many meters. */
const WIDE = 3, LEAST = 0.5;

const vertex = /* glsl */ `
  attribute vec3 aSide; // the way to the side, and which side
  attribute float aAlong; uniform float uScale, uDense; varying float vAlong, vSide, vAway;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vAway = max(1.0, -mv.z); vAlong = aAlong; vSide = aSide.z;
    float wide = max(${LEAST.toFixed(1)}, ${WIDE.toFixed(1)} * uDense * vAway / uScale);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(aSide.x, 0.0, aSide.y) * wide, 1.0);
  }`;
/** A pale line with a strong one in its middle, in long dashes. Its length follows the distance in steps of two, so the dashes look alike from everywhere. */
const fragment = /* glsl */ `
  uniform float uSee; varying float vAlong, vSide, vAway;
  void main() {
    float every = 24.0 * exp2(floor(log2(max(1.0, vAway / 500.0)) + 0.5)), at = fract(vAlong / every), soft = fwidth(vAlong / every);
    float dash = smoothstep(0.0, soft, at) * (1.0 - smoothstep(0.72, 0.72 + soft, at)), core = 1.0 - smoothstep(0.52, 0.68, abs(vSide));
    gl_FragColor = vec4(mix(vec3(1.0, 0.97, 0.93), vec3(0.80, 0.08, 0.36), dash * core), uSee * (1.0 - smoothstep(0.86, 1.0, abs(vSide))));
  }`;

/** The points of a ring with nothing longer than `PACE` between them, the first one again at the end: east, south, and meters from the start. */
export function along(ring: [x: number, z: number][], pace = PACE) {
  const out: [number, number, number][] = [];
  let far = 0;
  ring.forEach(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length], long = Math.hypot(u - x, v - z), n = Math.max(1, Math.ceil(long / pace));
    if (!long) return;
    for (let k = 0; k < n; k++) out.push([x + ((u - x) * k) / n, z + ((v - z) * k) / n, far + (long * k) / n]);
    far += long;
  });
  if (out.length) out.push([out[0][0], out[0][1], far]);
  return out;
}

/** The city's border as a line on the ground. */
export function borderLine({ file, ground, scene, scale, dense, spot }: Host) {
  const position: number[] = [], side: number[] = [], far: number[] = [], index: number[] = [];
  for (const ring of file.rings) {
    const line = along(ring.map(spot)), first = position.length / 3, last = line.length - 1;
    line.forEach(([x, z, s], k) => {
      const [ax, az] = line[k ? k - 1 : last - 1], [bx, bz] = line[k < last ? k + 1 : 1], long = Math.hypot(bx - ax, bz - az) || 1, up = ground(x, z) + OVER;
      for (const e of [-1, 1]) { position.push(x, up, z); side.push((-(bz - az) / long) * e, ((bx - ax) / long) * e, e); far.push(s); }
      if (k) { const o = first + k * 2; index.push(o - 2, o - 1, o, o - 1, o + 1, o); }
    });
  }
  const shape = new THREE.BufferGeometry(), group = new THREE.Group(), uDense = { value: 1 };
  for (const [name, list, n] of [["position", position, 3], ["aSide", side, 3], ["aAlong", far, 1]] as const) shape.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  shape.setIndex(index);
  // Behind houses, trees and hills it still shows, but faintly.
  const looks = [[false, 0.4], [true, 0.95]].map(([depthTest, see]) => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { uScale: scale, uDense, uSee: { value: see } }, transparent: true, depthWrite: false, depthTest: depthTest as boolean, side: THREE.DoubleSide }));
  looks.forEach((m, i) => { const mesh = new THREE.Mesh(shape, m); mesh.frustumCulled = false; mesh.renderOrder = 23 + i * 0.5; group.add(mesh); });
  group.visible = false;
  scene.add(group);
  return {
    get on() { return group.visible; },
    show(next: boolean) { group.visible = next; },
    step() { uDense.value = dense(); },
    dispose() { group.removeFromParent(); shape.dispose(); for (const m of looks) m.dispose(); },
  };
}
