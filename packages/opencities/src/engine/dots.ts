import * as THREE from "three";
import { nearer } from "./solar-shaders.ts";

/** A dot over each thing that a page asks about, while it asks. Up close the things show themselves, so it fades. */
const dotVertex = /* glsl */ `
  attribute vec3 aDot; // its width in pixels, 1 when chosen, 1 when planned
  uniform float uDense, uAsked, uShow; uniform vec2 uFrom; varying float vShow; flat varying vec2 vKind;
  ${nearer}
  void main() {
    vec4 mv = viewMatrix * vec4(position, 1.0); float d = length(mv.xyz);
    vKind = aDot.yz; vShow = uAsked * smoothstep(uFrom.x, uFrom.y, d) * (aDot.z > 0.5 ? uShow : 1.0);
    pull(mv, 30.0 + d * 0.02);
    gl_PointSize = uDense * aDot.x * (1.0 + 0.25 * aDot.y) * mix(1.0, 0.72, smoothstep(3000.0, 9000.0, d));
    if (vShow < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const dotFragment = /* glsl */ `
  varying float vShow; flat varying vec2 vKind;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0, w = fwidth(r);
    vec3 c = vKind.x > 0.5 ? vec3(1.0, 0.80, 0.22) : vKind.y > 0.5 ? vec3(0.56, 0.80, 1.0) : vec3(0.07, 0.42, 0.90);
    c = mix(c, vec3(1.0), smoothstep(0.74 - w, 0.74 + w, r));
    gl_FragColor = vec4(c, vShow * (1.0 - smoothstep(1.0 - 2.0 * w, 1.0, r)));
  }`;

/** One dot: where it stands, how wide it is on the screen in pixels, and whether its thing isn't built yet. */
export type Dot = { at: THREE.Vector3; wide: number; planned: boolean };
type Host = { dots: Dot[]; /** They fade in between these distances from the camera, in meters. */ from: [number, number]; dense: THREE.IUniform<number>; /** How much of the dots shows, from 0 to 1. */ asked: THREE.IUniform<number>; /** The same for what isn't built yet. */ show: THREE.IUniform<number> };

export function dotsOf({ dots, from, dense, asked, show }: Host) {
  const shape = new THREE.BufferGeometry().setFromPoints(dots.map((d) => d.at)), mark = new THREE.BufferAttribute(new Float32Array(dots.flatMap((d) => [d.wide, 0, d.planned ? 1 : 0])), 3), v = new THREE.Vector3();
  shape.setAttribute("aDot", mark);
  const paint = new THREE.ShaderMaterial({ vertexShader: dotVertex, fragmentShader: dotFragment, uniforms: { uDense: dense, uAsked: asked, uShow: show, uFrom: { value: new THREE.Vector2(...from) } }, transparent: true, depthWrite: false }), points = new THREE.Points(shape, paint);
  points.frustumCulled = false; points.renderOrder = 22; points.visible = false;
  return {
    points,
    /** Makes one golden, or none with -1. */
    choose(chosen: number) { dots.forEach((_, i) => mark.setY(i, i === chosen ? 1 : 0)); mark.needsUpdate = true; },
    /** The dot at a spot on the screen, in pixels from the top left. */
    under(camera: THREE.PerspectiveCamera, [px, py, width, height]: [number, number, number, number]): { i: number; far: number } | null {
      if (asked.value < 0.5) return null;
      let least = 6, best: { i: number; far: number } | null = null;
      dots.forEach(({ at, wide, planned }, i) => {
        const far = at.distanceTo(camera.position);
        if (far < (from[0] + from[1]) / 2 || (planned && show.value < 0.5) || v.copy(at).project(camera).z > 1) return;
        const off = Math.hypot((v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py) - wide / 2;
        if (off < least) { least = off; best = { i, far }; }
      });
      return best;
    },
    dispose() { shape.dispose(); paint.dispose(); },
  };
}
