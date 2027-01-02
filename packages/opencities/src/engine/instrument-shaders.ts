import { isPart } from "./bus-shapes.ts";
import { PART } from "./instrument-shapes.ts";
import { cut, mirrors } from "./pillar-shaders.ts";
import { fog, sunlight } from "./shaders.ts";

const is = (part: keyof typeof PART) => isPart(PART[part]);

/** A piece of a device. `aColor` is its color, and `aPart` what it is. */
export const instrumentVertex = /* glsl */ `
  attribute vec3 aColor; attribute float aPart;
  varying vec3 vOut; varying vec3 vWorld; varying vec3 vAt; varying vec2 vUv; varying float vDist; flat varying vec3 vColor; flat varying float vPart;
  void main() {
    vColor = aColor; vPart = aPart; vAt = position; vUv = uv; vOut = mat3(modelMatrix) * normal; vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    vec4 mv = viewMatrix * vec4(vWorld, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
/** With `CLEAR` it is the glass or the water in it. */
export const instrumentFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform sampler2D uWords; uniform float uMarked; uniform float uFoot;
  varying vec3 vOut; varying vec3 vWorld; varying vec3 vAt; varying vec2 vUv; varying float vDist; flat varying vec3 vColor; flat varying float vPart;
  ${mirrors}
  ${cut}
  void main() {
    vec3 eye = normalize(cameraPosition - vWorld), n = normalize(vOut) * (gl_FrontFacing ? 1.0 : -1.0), c = vColor, glow = vec3(0.0);
    float metal = 0.0, coat = 0.0, rough = 0.3, alpha = 1.0;
    if (${is("metal")}) metal = 1.0;
    else if (${is("gloss")}) { coat = 0.05; rough = 0.15; }
    else if (${is("frame")}) { c = mix(c, vec3(1.0, 0.77, 0.27), uMarked); glow = c * uNight * 0.6 * uMarked; }
    else if (${is("plate")}) {
      // Dark letters on a pale plate, with a light of its own after dark, so that people can always read it.
      vec2 size = vec2(textureSize(uWords, 0));
      c = mix(c, vec3(0.165, 0.075, 0.063), cut(texture2D(uWords, vUv).r, max(length(dFdx(vUv) * size), length(dFdy(vUv) * size))));
      glow = c * uNight * 0.75;
    } else if (${is("ruler")}) {
      // The marks of a gauge: every ten centimeters an E, once to the left and once to the right. From far away they run into one color.
      float cm = vAt.y * 100.0, tens = floor(cm / 10.0), side = mod(tens, 2.0) < 0.5 ? vUv.x : 1.0 - vUv.x, px = fwidth(cm);
      float dark = side < 0.5 && (side > 0.4 || mod(mod(cm, 10.0), 4.0) < 2.0) ? 1.0 : 0.0;
      c = mix(c, vec3(0.09, 0.095, 0.1), mix(dark, 0.34, smoothstep(0.6, 2.0, px)));
    }
    #ifdef CLEAR
    float graze = pow(1.0 - abs(dot(n, eye)), 2.0);
    coat = 0.12; rough = 0.05; glow = c * uNight * 0.3; alpha = mix(CLEAR, 0.95, graze * 0.7);
    #endif
    gl_FragColor = vec4(haze(lit(c, n, eye, vWorld, vWorld.y - uFoot, metal, coat, rough, glow), vDist), alpha);
  }`;
