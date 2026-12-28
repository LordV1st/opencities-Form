import { isPart } from "./bus-shapes.ts";
import { MADE, RIM } from "./shaft-shapes.ts";

/** The bit of the stencil that marks the hole. Water, areas and the other shadows use the lowest ones. */
export const HOLE = 0x80;
/** The bit for the shadow on the rim and the leaves, so that bars that cross don't darken it twice. */
export const SHADE = 0x40;

/** Whatever is built: the rim, the tower, the leaves, the wall of the shaft and the cabin. Everything is measured from the middle of the hole, at the height of the ground. */
export const builtVertex = /* glsl */ `
  attribute vec3 aColor; attribute float aPart; uniform vec3 uBase; varying vec3 vAt, vOwn, vNormal2, vColor; varying float vPart;
  void main() { vec4 p = modelMatrix * vec4(position, 1.0); vOwn = position; vAt = p.xyz - uBase; vNormal2 = normalize(mat3(modelMatrix) * normal); vColor = aColor; vPart = aPart; gl_Position = projectionMatrix * viewMatrix * p; }`;
export const builtFragment = /* glsl */ `
  uniform vec3 uBase, uSun, uBeam, uShade; uniform float uStorm, uNight, uCabin;
  varying vec3 vAt, vOwn, vNormal2, vColor; varying float vPart;
  float hash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float patches(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
  void main() {
    vec3 n = normalize(vNormal2), c = vColor;
    if (${isPart(MADE.stripes)}) c = mix(vec3(0.13), c, step(0.5, fract((vOwn.x + vOwn.y + vOwn.z) * 1.4)));
    if (${isPart(MADE.field)}) c = mix(c, vec3(0.42, 0.44, 0.29), smoothstep(0.35, 0.65, patches(vOwn.xz * 1.3))) * (0.7 + 0.6 * patches(vOwn.xz * 9.0));
    // How much of the day gets this far down, and the lamp of the cabin.
    float day = vAt.y > ${RIM.toFixed(2)} ? 1.0 : exp(vAt.y / 9.0) * 0.85, open = smoothstep(-0.5, ${RIM.toFixed(2)}, vAt.y), dark = 1.0 - day * (1.0 - uNight) * 0.9;
    vec3 to = vec3(0.0, uCabin + 1.6, 0.0) - vAt; float d = length(to);
    vec3 lamps = vec3(1.0, 0.86, 0.66) * 1.6 * mix(0.6, 0.12 + 0.88 * max(dot(n, to / d), 0.0), smoothstep(1.2, 3.0, d)) / (1.0 + d * d / 60.0) + vec3(0.12, 0.12, 0.13);
    vec3 sky = uShade * 0.74 + uBeam * 0.42 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75) * open;
    vec3 seen = c * (sky * day * (0.9 + 0.1 * n.y) + lamps * dark);
    if (${isPart(MADE.lamp)}) seen = c * (0.85 + 0.35 * dark);
    // Far down the shaft gets lost in the dark.
    gl_FragColor = vec4(mix(seen, vec3(0.02, 0.018, 0.016), (1.0 - exp(-max(0.0, uCabin - vAt.y) / 26.0)) * (1.0 - open)), 1.0);
  }`;

/** The shadow of the tower on something flat: on the ground, on the rim and on the open leaves. `uPlane` is how high that is in the middle of the hole, and how it rises east and south. */
export const shadeVertex = /* glsl */ `
  uniform vec3 uBase, uSun, uPlane; uniform float uNearer; varying vec2 vOn; varying float vUp;
  void main() {
    vec3 p = position;
    vUp = p.y - uPlane.x - dot(uPlane.yz, p.xz);
    p -= uSun * (vUp / max(0.08, uSun.y - dot(uPlane.yz, uSun.xz)));
    vOn = p.xz;
    vec4 mv = viewMatrix * vec4(p + uBase, 1.0);
    gl_Position = projectionMatrix * mv;
    // On the ground it is drawn as if a little nearer, so that small bumps don't cover it.
    vec4 nearer = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.35, uNearer / max(1.0, length(mv.xyz)))), 1.0);
    if (nearer.w > 0.0) gl_Position.z = nearer.z / nearer.w * gl_Position.w;
  }`;
export const shadeFragment = /* glsl */ `
  uniform float uStorm, uDark, uShow; uniform vec3 uGround; uniform vec4 uOn; varying vec2 vOn; varying float vUp;
  void main() {
    // The legs go on below the ground. uOn is how far east and west, from where to where along the z axis, and how wide the opening is, over which nothing lies.
    if (vUp < 0.0 || abs(vOn.x) > uOn.x || vOn.y < uOn.y || vOn.y > uOn.z || dot(vOn, vOn) < uOn.w * uOn.w) discard;
    gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, uShow * uDark * (1.0 - uStorm * 0.8));
  }`;

/** A box around the hole. The stencil finds the ground inside it, and nothing of the box itself shows. */
export const markVertex = "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
export const markFragment = "void main() { gl_FragColor = vec4(0.0); }";
/** Wipes away what is there, down to the greatest depth. */
export const wipeVertex = "void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }";
export const wipeFragment = "void main() { gl_FragColor = vec4(0.02, 0.018, 0.016, 1.0); }";
/** The sky over the shaft, once nothing else of the city is drawn. */
export const skyFragment = /* glsl */ `uniform vec3 uHorizon, uSky; void main() { gl_FragColor = vec4(mix(uSky, uHorizon, 0.35), 1.0); }`;
