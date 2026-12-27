import { PART } from "./charging-kit.ts";
import { colors } from "./dots.ts";

const is = (part: number) => `abs(vPart - ${part.toFixed(1)}) < 0.5`;
/** A post. `aSays` holds the state of up to four of its points, and `aHow` how many there are, 1 when chosen, and how much of it shows. */
export const postVertex = /* glsl */ `
  attribute vec3 aColor; attribute float aPart; attribute vec4 aSays; attribute vec3 aHow;
  varying vec3 vColor; varying vec3 vOut; varying vec3 vWorld; varying vec2 vUv; varying float vPart; varying float vDist; varying vec3 vOwn; flat varying vec4 vSays; flat varying vec3 vHow;
  void main() {
    vOwn = position; vColor = aColor; vPart = aPart; vUv = uv; vSays = aSays; vHow = aHow;
    vec4 world = instanceMatrix * vec4(position, 1.0);
    vWorld = world.xyz; vOut = mat3(instanceMatrix) * normal;
    vec4 mv = viewMatrix * world;
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
export const postFragment = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uNight, uStorm, uSnow, uFar; uniform sampler2D uWords;
  varying vec3 vColor; varying vec3 vOut; varying vec3 vWorld; varying vec2 vUv; varying float vPart; varying float vDist; varying vec3 vOwn; flat varying vec4 vSays; flat varying vec3 vHow;
  ${colors}
  void main() {
    if (vHow.z < 0.99 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > vHow.z) discard;
    vec3 n = normalize(vOut), toEye = normalize(cameraPosition - vWorld), c = vColor; float whole = 1.0;
    if (dot(n, toEye) < 0.0) n = -n;
    vec3 light = uShade * 0.8 + uBeam * 0.4 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    if (${is(PART.lamp)}) {
      // Each point has its own piece of the strip, with a dark gap between two.
      float x = clamp(vUv.x, 0.0, 0.999) * vHow.x, i = floor(x), gap = min(fract(x), 1.0 - fract(x));
      float says = i < 0.5 ? vSays.x : i < 1.5 ? vSays.y : i < 2.5 ? vSays.z : vSays.w;
      vec3 glow = saying(says);
      bool quiet = says > 2.5;
      c = quiet ? glow * 0.6 * light : glow * mix(1.05, 1.5, uNight) + vec3(0.10, 0.12, 0.10);
      if (vHow.x > 1.5 && gap < 0.05 && i + step(0.5, fract(x)) > 0.5 && i + step(0.5, fract(x)) < vHow.x - 0.5) c = vec3(0.05);
    } else if (${is(PART.screen)}) {
      vec2 p = vUv; float near = 1.0 - smoothstep(12.0, 40.0, vDist);
      float lines = step(0.12, p.x) * (step(abs(p.y - 0.74), 0.07) * step(p.x, 0.62) + step(abs(p.y - 0.46), 0.045) * step(p.x, 0.85) + step(abs(p.y - 0.27), 0.045) * step(p.x, 0.5));
      c = mix(vec3(0.10, 0.17, 0.23), vec3(0.62, 0.78, 0.86), lines * near) * (max(light, vec3(0.55)) + 0.25 * uNight);
    } else if (${is(PART.glass)}) {
      // Dark glass shows the sky, most of all along its surface.
      c = c * light + mix(uHorizon, uShade, 0.4) * (0.05 + 0.6 * pow(1.0 - max(dot(n, toEye), 0.0), 3.0)) * (1.0 - 0.7 * uNight);
    } else {
      // Lettering is only there where the word is, and gone before it would flicker.
      if (${is(PART.print)}) { float a = texture2D(uWords, vUv).a; whole = clamp((a - 0.5) / max(fwidth(a), 0.02) + 0.5, 0.0, 1.0) * (1.0 - smoothstep(70.0, 90.0, vDist)); if (whole < 0.2) discard; }
      c *= light + uNight * vec3(0.22, 0.17, 0.10);
    }
    // The chosen one stands on gold, and keeps the colors of its make.
    c = mix(c, vec3(1.0, 0.76, 0.12) * (0.55 + 0.45 * light), vHow.y * 0.9 * step(vOwn.y, 0.052) * step(length(vOwn.xz), 1.1));
    c = mix(c, vec3(0.90, 0.92, 0.95) * light, uSnow * 0.8 * smoothstep(0.6, 0.9, n.y));
    gl_FragColor = vec4(mix(c, uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, vDist)), whole);
  }`;

/** Its shadow, laid on the ground as if that were flat around a post. */
export const postShadowVertex = /* glsl */ `
  attribute vec3 aHow; attribute float aPart; uniform vec3 uSun; varying float vShow; varying float vDist;
  void main() {
    vec3 p = (instanceMatrix * vec4(position, 1.0)).xyz; float high = max(0.0, p.y - instanceMatrix[3].y);
    p -= uSun * (high / max(0.12, uSun.y)); p.y = instanceMatrix[3].y + 0.03;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vShow = aHow.z; vDist = -mv.z; gl_Position = projectionMatrix * mv;
    vec4 nearer = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.2, 0.35 / max(1.0, length(mv.xyz)))), 1.0);
    if (nearer.w > 0.0) gl_Position.z = nearer.z / nearer.w * gl_Position.w;
    if (${is(PART.print).replace("vPart", "aPart")}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
export const postShadowFragment = /* glsl */ `
  uniform float uStorm, uDark; uniform vec3 uGround; varying float vShow; varying float vDist;
  void main() { gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, vShow * uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(120.0, 300.0, vDist))); }`;
