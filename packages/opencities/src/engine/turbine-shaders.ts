import * as THREE from "three";
import { isPart as is } from "./bus-shapes.ts";
import { inked } from "./lettering.ts";
import { JOINT, NARROWER, PAINT } from "./turbine-shapes.ts";
import { PART } from "./turbine-models.ts";

const rgb = (color: string) => `vec3(${new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace).toArray().map((v) => v.toFixed(3)).join(", ")})`;
/** What every part knows about its turbine: 1 for a green foot or a house with red sides, how it warns pilots, 1 when chosen or 2 while its detailed shape stands there instead, and how much of it shows. */
const look = /* glsl */ `attribute vec4 aLook;`;
/** Leaves out what nobody asked to see. */
const gone = "if (aLook.w < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);";
/** Finds the spot of a corner in the world, for each part of a turbine. Thin parts far away stay about a pixel wide, so they don't flicker or vanish. */
const spot = /* glsl */ `
  ${look}
  uniform float uScale, uDense;
  varying vec4 vLook; varying float vDist;
  float atLeast(vec3 middle, float half_) { return max(1.0, 0.62 * uDense * max(1.0, -(viewMatrix * vec4(middle, 1.0)).z) / uScale / max(half_, 0.001)); }
  #ifdef TOWER
    attribute vec4 aSize; // radius at the foot and the neck, height, and how much the foot flares
    attribute vec3 aBase; // which share of it is concrete, its radius there, and 1 when it is bare
    varying vec3 vUp; // meters above the ground, up to where the concrete is bare, and the height of the hub
    vec3 worldAt(out vec3 normal_) {
      bool above = position.y > ${JOINT} + 0.00005; float t = above ? mix(aBase.x, 1.0, (position.y - ${JOINT}) / ${(1 - JOINT).toFixed(2)}) : aBase.x * position.y / ${JOINT};
      float r = above ? mix(aBase.y * (aBase.z > 0.5 ? ${NARROWER} : 1.0), aSize.y, (t - aBase.x) / (1.0 - aBase.x)) : aBase.y + (aSize.x - aBase.y) * pow(max(0.0, 1.0 - t / aBase.x), aSize.w);
      vec3 middle = instanceMatrix[3].xyz + vec3(0.0, t > 0.0 ? t * aSize.z : -2.0, 0.0);
      vUp = vec3(t * aSize.z, aBase.z > 0.5 ? aBase.x * aSize.z : -9.0, aSize.z);
      normal_ = normalize(vec3(position.x, 0.02, position.z));
      return middle + vec3(position.x, 0.0, position.z) * r * atLeast(middle, r);
    }
  #else
    attribute vec3 aCore; attribute float aThin; // the middle of the part there, and how thick it is, below 0 for what goes from far away
    varying vec3 vPart; varying float vLong; // the spot in the shape itself, and meters from the tip of a blade
    vec3 worldAt(out vec3 normal_) {
      vec3 wide = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), middle = (instanceMatrix * vec4(aCore, 1.0)).xyz;
      vPart = position; vLong = (1.0 - position.y) * wide.y;
      normal_ = normalize(mat3(instanceMatrix) * (normal / (wide * wide)));
      float slight = aThin < 0.0 ? 1.0 - smoothstep(500.0, 2200.0, -(viewMatrix * vec4(middle, 1.0)).z) : 1.0;
      return middle + mat3(instanceMatrix) * (position - aCore) * atLeast(middle, abs(aThin) * wide.x) * slight;
    }
  #endif`;
export const turbineVertex = /* glsl */ `
  ${spot}
  varying vec3 vOut; varying vec3 vWorld;
  void main() {
    vLook = aLook; vWorld = worldAt(vOut);
    vec4 mv = viewMatrix * vec4(vWorld, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
    if (aLook.z > 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    ${gone}
  }`;
/** Light, gold for the chosen one until someone comes close, and haze, the same for both shapes of a turbine. What isn't built yet is see-through and blue. */
const shown = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uNight, uStorm, uFar, uGold;
  varying vec4 vLook; varying float vDist; varying vec3 vOut; varying vec3 vWorld;
  const vec3 RED = ${rgb(PAINT.red)};
  float edge(float a, float b, float v) { float w = max(fwidth(v), 0.001); return smoothstep(a - w, a + w, v) * (1.0 - smoothstep(b - w, b + w, v)); }
  // Two red rings on a blade warn pilots, one at its tip.
  vec3 marked(vec3 c, float fromTip) { return vLook.y > 0.5 ? mix(c, RED, max(edge(-1.0, 6.0, fromTip), edge(12.0, 18.0, fromTip))) : c; }
  vec4 shown(vec3 c, float glow) {
    vec3 n = normalize(vOut), toEye = normalize(cameraPosition - vWorld);
    if (dot(n, toEye) < 0.0) n = -n;
    vec3 light = uShade * 0.74 + uBeam * 0.42 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    light *= 0.89 + 0.11 * n.y;
    c = mix(c * light, c, glow);
    c = mix(c, vec3(1.0, 0.80, 0.26) * (0.55 + 0.45 * light), step(0.5, vLook.z) * 0.55 * uGold);
    float see = vLook.w;
    #ifdef GHOST
      float rim = 1.0 - abs(dot(n, toEye));
      c = mix(mix(vec3(0.20, 0.52, 0.88), c, GHOST) * (1.0 - 0.45 * uNight), vec3(0.75, 0.92, 1.0), 0.55 * rim * rim);
      c = mix(c, vec3(1.0, 0.84, 0.34), step(0.5, vLook.z) * 0.6 * uGold);
      see *= 0.72 + 0.2 * rim;
    #endif
    return vec4(mix(c, uHorizon, 0.92 * smoothstep(uFar * 0.4, uFar * 1.5, vDist)), see);
  }`;
export const turbineFragment = /* glsl */ `
  ${shown}
  #ifdef TOWER
    varying vec3 vUp;
  #else
    varying vec3 vPart; varying float vLong;
  #endif
  void main() {
    vec3 c = vec3(0.90, 0.91, 0.90);
    #ifdef TOWER
      if (vUp.x < vUp.y) c = ${rgb(PAINT.bare)};
      // Enercon paints the foot green, lighter from ring to ring.
      float ring = floor(vUp.x / (vUp.z * ${PAINT.ring}));
      if (vLook.x > 0.5 && ring < ${PAINT.rings.toFixed(1)}) c = mix(${rgb(PAINT.green[0])}, ${rgb(PAINT.green[1])}, ring / ${(PAINT.rings - 0.4).toFixed(1)});
      if (vLook.y > 1.5) c = mix(c, RED, edge(${PAINT.band.map((v) => v.toFixed(1)).join(", ")}, vUp.x));
    #endif
    #ifdef HOUSE
      if (vLook.x > 0.5) c = mix(c, RED, edge(-0.36, 0.38, vPart.y) * step(0.36, abs(vPart.x)) * edge(-0.68, 0.2, vPart.z));
      else if (vLook.y > 1.5) c = mix(c, RED, edge(-0.17, 0.17, vPart.y) * step(0.36, abs(vPart.x)));
    #endif
    #ifdef DROP
      if (vLook.y > 1.5) c = mix(c, RED, edge(-0.15, 0.15, vPart.y) * step(0.3, abs(vPart.x)) * edge(-0.9, 0.73, vPart.z));
    #endif
    #ifdef BLADES
      c = marked(c, vLong);
    #endif
    #ifdef BARS
      c = ${rgb(PAINT.bars)};
    #endif
    gl_FragColor = shown(c, 0.0);
  }`;

/** From this far away the masts, rails and seams are thinner than a pixel, so they go. Meters. */
const THIN = 420;
/** A turbine as its maker builds it, for people who come close. Only houses have lettering, so only their material sets `PRINT`: a shader that can leave out a spot makes a phone draw everything behind it too. */
export const closeVertex = /* glsl */ `
  ${look}
  attribute vec3 aColor; attribute float aPart;
  varying vec4 vLook; varying float vDist; varying vec3 vOut; varying vec3 vWorld; varying vec3 vColor; varying vec2 vUv; varying float vPart;
  void main() {
    vColor = aColor; vPart = aPart; vUv = uv; vLook = aLook;
    vec4 world = instanceMatrix * vec4(position, 1.0), mv = viewMatrix * world;
    vWorld = world.xyz; vOut = mat3(instanceMatrix) * normal; vDist = -mv.z; gl_Position = projectionMatrix * mv;
    if (vDist > ${THIN.toFixed(1)} && ${is(PART.thin)}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    ${gone}
  }`;
export const closeFragment = /* glsl */ `
  ${shown}
  uniform float uOn;
  varying vec3 vColor; varying vec2 vUv; varying float vPart;
  #ifdef PRINT
    uniform sampler2D uWords;
    ${inked}
  #endif
  float chance(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec3 c = vColor; float whole = 1.0, near = 1.0 - smoothstep(${(THIN * 0.4).toFixed(1)}, ${THIN.toFixed(1)}, vDist), lit = 0.0;
    if (${is(PART.steel)}) {
      // Pipes of steel that are bolted together, each with a few seams.
      c *= 1.0 - near * (0.10 * edge(-0.05, 0.05, abs(fract(vUv.y / 22.0) - 0.5) * 22.0 - 11.0 + 0.05) + 0.025 * edge(-0.02, 0.02, abs(fract(vUv.y / 2.75) - 0.5) * 2.75 - 1.375 + 0.02));
    } else if (${is(PART.concrete)}) {
      // Rings of concrete, one on top of the other. The upright joints of one stand between those of the next.
      float up = vUv.y / 3.8, ring = floor(up), side = fract(vUv.x * 2.0 + 0.25 * mod(ring, 2.0) + 0.1), half_ = floor(vUv.x * 2.0 + 0.25 * mod(ring, 2.0) + 0.1), w = length(vec2(dFdx(vUv.x), dFdy(vUv.x))) * 2.0;
      float joint = max(edge(-0.025, 0.025, abs(fract(up) - 0.5) * 3.8 - 1.9 + 0.025), w > 0.2 ? 0.0 : 0.7 * smoothstep(0.497 - w, 0.497, abs(side - 0.5)));
      c *= 1.0 - near * 0.22 * joint;
      c *= 1.0 + (chance(vec2(ring, half_)) - 0.5) * (vColor.r < 0.75 ? 0.09 : 0.02);
    } else if (${is(PART.blade)}) {
      c = marked(c, vUv.y);
    } else if (${is(PART.lamp)}) {
      c = mix(c, vec3(1.0, 0.16, 0.10), uNight * uOn); lit = uNight * uOn;
    }
    #ifdef PRINT
      // Lettering is only there where the word is, and gone before it would flicker.
      if (${is(PART.print)}) { whole = inked(uWords, vUv); if (whole < 0.2) discard; }
    #endif
    gl_FragColor = shown(c, lit); gl_FragColor.a *= whole;
  }`;

/** The shadow, laid on the ground as if it were flat around each turbine. `aFoot` is where it stands, and `aLean` how the ground rises east and south. */
export const turbineShadowVertex = /* glsl */ `
  ${spot}
  attribute vec3 aFoot; attribute vec2 aLean; uniform vec3 uSun;
  void main() {
    vec3 out_, p = worldAt(out_); vLook = aLook;
    p -= uSun * ((p.y - aFoot.y - dot(aLean, p.xz - aFoot.xz)) / max(0.08, uSun.y - dot(aLean, uSun.xz)));
    p.y += 0.25;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
    // Drawn as if a little nearer, so that bumps in the ground and crops don't cover it.
    vec4 nearer = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.35, 10.0 / max(1.0, length(mv.xyz)))), 1.0);
    if (nearer.w > 0.0) gl_Position.z = nearer.z / nearer.w * gl_Position.w;
    ${gone}
  }`;
export const turbineShadowFragment = /* glsl */ `
  uniform float uStorm, uFar, uDark; uniform vec3 uGround; varying vec4 vLook; varying float vDist;
  void main() { gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, vLook.w * uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(uFar * 0.4, uFar, vDist))); }`;

/** The red lights that warn pilots after dark. All of them blink together. */
export const lampVertex = /* glsl */ `
  uniform float uScale, uDense, uNight, uFar; varying float vShow;
  void main() {
    vec4 mv = viewMatrix * vec4(position, 1.0); float d = -mv.z;
    vShow = uNight * (1.0 - smoothstep(uFar, uFar * 3.0, d));
    gl_Position = projectionMatrix * mv; gl_PointSize = max(uDense * 7.0, 5.0 * uScale / max(1.0, d));
    if (vShow < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
export const lampFragment = /* glsl */ `
  uniform float uOn; varying float vShow;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4((vec3(1.0, 0.10, 0.05) * pow(max(0.0, 1.0 - r), 2.0) + vec3(1.0, 0.65, 0.5) * (1.0 - smoothstep(0.12, 0.32, r))) * vShow * uOn, 1.0);
  }`;
