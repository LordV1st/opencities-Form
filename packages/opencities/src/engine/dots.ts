import * as THREE from "three";
import { nearer } from "./solar-shaders.ts";

/** What the lights and dots of charging stations say, in the order of `SAYS`: nobody asked yet, free, taken, and nothing known. */
export const colors = /* glsl */ `
  vec3 saying(float state) { return state < 0.5 ? vec3(0.07, 0.42, 0.90) : state < 1.5 ? vec3(0.05, 0.58, 0.26) : state < 2.5 ? vec3(0.83, 0.13, 0.12) : vec3(0.45, 0.49, 0.53); }`;

/** A dot over each thing that a page asks about, while it asks. Up close the things show themselves, so it fades. */
const dotVertex = /* glsl */ `
  attribute vec4 aDot; // its width in pixels, 1 when chosen, 1 when planned or 2 when somebody only applied for it, and what a charging station says, or -1
  attribute vec4 aInk; // its color, and from how many times as far away it shows
  attribute float aShare; // how much of it shows
  uniform float uDense, uAsked, uShow; uniform vec2 uFrom; varying float vShow; flat varying vec3 vKind, vInk;
  ${nearer}
  void main() {
    vec4 mv = viewMatrix * vec4(position, 1.0); float d = length(mv.xyz);
    vKind = aDot.yzw; vInk = aInk.rgb; vShow = uAsked * smoothstep(uFrom.x * aInk.w, uFrom.y * aInk.w, d) * (aDot.z > 0.5 ? uShow : 1.0) * aShare;
    // The sign in the dot of a charging station has to stay whole, even low over the roofs, so it comes closer than the others.
    pull(mv, aDot.w > -0.5 ? 60.0 + d * 0.12 : 30.0 + d * 0.02);
    gl_PointSize = uDense * aDot.x * (1.0 + 0.25 * aDot.y) * mix(1.0, 0.72, smoothstep(3000.0, 9000.0, d));
    if (vShow < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const dotFragment = /* glsl */ `
  varying float vShow; flat varying vec3 vKind, vInk;
  ${colors}
  float half_(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return dot(p - a, vec2(-d.y, d.x)) / length(d); }
  // A flash of two triangles, as wide as the dot from -1 to 1.
  float flash(vec2 p) {
    float w = fwidth(p.x) * 0.8;
    float upper = min(min(half_(p, vec2(0.16, 0.62), vec2(-0.40, -0.10)), half_(p, vec2(-0.40, -0.10), vec2(0.06, -0.10))), half_(p, vec2(0.06, -0.10), vec2(0.16, 0.62)));
    float lower = min(min(half_(p, vec2(-0.16, -0.62), vec2(0.40, 0.10)), half_(p, vec2(0.40, 0.10), vec2(-0.06, 0.10))), half_(p, vec2(-0.06, 0.10), vec2(-0.16, -0.62)));
    return smoothstep(-w, w, max(upper, lower));
  }
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0, w = fwidth(r);
    if (vKind.z > -0.5) {
      // A charging station says more than where it is. A flash or a bar tells free from taken without the color, and gold is only around the chosen one.
      vec2 p = (gl_PointCoord - 0.5) * vec2(2.0, -2.0); float soft = fwidth(p.y);
      vec3 full = saying(vKind.z), rim = vKind.x > 0.5 ? vec3(1.0, 0.76, 0.12) : vec3(1.0);
      float sign_ = vKind.z < 1.5 ? flash(p * 1.12) : vKind.z < 2.5 ? (1.0 - smoothstep(0.17 - soft, 0.17 + soft, abs(p.y))) * (1.0 - smoothstep(0.46 - soft, 0.46 + soft, abs(p.x))) : 0.0;
      full = mix(mix(full, vec3(1.0), sign_), rim, smoothstep(0.80 - w, 0.80 + w, r));
      gl_FragColor = vec4(full, vShow * (1.0 - smoothstep(1.0 - 2.0 * w, 1.0, r)));
      return;
    }
    vec3 c = vKind.x > 0.5 ? vec3(1.0, 0.80, 0.22) : vKind.y > 0.5 ? vec3(0.56, 0.80, 1.0) : vInk, rim = vec3(1.0);
    // What somebody only applied for is a ring, which can be told apart without its color.
    if (vKind.y > 1.5) { rim = vKind.x > 0.5 ? c : vec3(0.20, 0.52, 0.88); c = vec3(1.0); }
    c = mix(c, rim, smoothstep(vKind.y > 1.5 ? 0.62 - w : 0.74 - w, vKind.y > 1.5 ? 0.62 + w : 0.74 + w, r));
    gl_FragColor = vec4(c, vShow * (1.0 - smoothstep(1.0 - 2.0 * w, 1.0, r)));
  }`;

/** One dot: where it stands, how wide it is on the screen in pixels, whether its thing isn't built yet, or somebody only `asked` to build it, and for a charging station the place of what it says in the list of its states. `ink` is its color, with `later` it shows only from so many times as far away, and dots with the same `of` are chosen together. */
/** Something with a dot at a spot on the screen: how far away it is, and `off` says how closely it was met, from 0 for right on it to 1 for just close enough. `dot` is what its dot stands for, when that is what is there, and otherwise `spot` is the part of it that is closest to there. */
export type Hit = { id: string; far: number; off: number; dot?: THREE.Vector3; spot?: THREE.Vector3 };
export type Dot = { at: THREE.Vector3; wide: number; planned: boolean; asked?: boolean; says?: number; ink?: string; later?: number; of?: number };
type Host = { dots: Dot[]; /** They fade in between these distances from the camera, in meters. */ from: [number, number]; dense: THREE.IUniform<number>; /** How much of the dots shows, from 0 to 1. */ asked: THREE.IUniform<number>; /** The same for what isn't built yet. */ show: THREE.IUniform<number> };

export function dotsOf({ dots, from, dense, asked, show }: Host) {
  const shape = new THREE.BufferGeometry().setFromPoints(dots.map((d) => d.at)), mark = new THREE.BufferAttribute(new Float32Array(dots.flatMap((d) => [d.wide, 0, d.planned ? (d.asked ? 2 : 1) : 0, d.says ?? -1])), 4), share = new THREE.BufferAttribute(new Float32Array(dots.length).fill(1), 1), v = new THREE.Vector3();
  shape.setAttribute("aDot", mark); shape.setAttribute("aShare", share);
  shape.setAttribute("aInk", new THREE.Float32BufferAttribute(dots.flatMap(({ ink = "#126be6", later = 1 }) => [...new THREE.Color().setStyle(ink, THREE.LinearSRGBColorSpace).toArray(), later]), 4));
  const paint = new THREE.ShaderMaterial({ vertexShader: dotVertex, fragmentShader: dotFragment, uniforms: { uDense: dense, uAsked: asked, uShow: show, uFrom: { value: new THREE.Vector2(...from) } }, transparent: true, depthWrite: false }), points = new THREE.Points(shape, paint);
  points.frustumCulled = false; points.renderOrder = 22; points.visible = false;
  return {
    points,
    /** Makes one golden, by its place in the list or by its `of`, or none with -1. */
    choose(chosen: number) { dots.forEach(({ of }, i) => mark.setY(i, (of ?? i) === chosen ? 1 : 0)); mark.needsUpdate = true; },
    /** Changes what the dot of a charging station says. */
    say(i: number, says: number) { mark.setW(i, says); mark.needsUpdate = true; },
    /** Shows only a part of one dot, from 0 to 1, for a list where each comes and goes by itself. */
    reveal(i: number, part: number) { share.setX(i, part); share.needsUpdate = true; },
    /** The dot at a spot on the screen, in pixels from the top left. */
    under(camera: THREE.PerspectiveCamera, [px, py, width, height]: [number, number, number, number]): { i: number; far: number; at: THREE.Vector3 } | null {
      if (asked.value < 0.5) return null;
      let least = 6, best: { i: number; far: number; at: THREE.Vector3 } | null = null;
      dots.forEach(({ at, wide, planned, later = 1 }, i) => {
        const far = at.distanceTo(camera.position);
        if (far < ((from[0] + from[1]) / 2) * later || (planned && show.value < 0.5) || share.getX(i) < 0.5 || v.copy(at).project(camera).z > 1) return;
        const off = Math.hypot((v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py) - wide / 2;
        if (off < least) { least = off; best = { i, far, at }; }
      });
      return best;
    },
    dispose() { shape.dispose(); paint.dispose(); },
  };
}
