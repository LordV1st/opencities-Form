import { fog, sunlight } from "./shaders.ts";
import { nearer } from "./solar-shaders.ts";

/** How high a letter's cell is, in letter sizes. Its middle is halfway up a capital, so that a name lies along the middle of the street. */
export const CELL = 1.5;
/** Up to the first distance, in meters, names are paint: houses and trees cover them. From the second one on, streets are too narrow for that, and names lie over what stands beside them. */
export const PAINT = [200, 480] as const;

const beyond = `smoothstep(${PAINT[0].toFixed(1)}, ${PAINT[1].toFixed(1)}, vDist)`;

/** One letter flat on the street. It leans with the ground, and is drawn a little nearer than it is, so that the street never flickers through. */
export const nameVertex = /* glsl */ `
  attribute vec3 aSpot; attribute vec3 aRun; attribute float aLean; // its middle, one letter size the way people read, and how much higher the ground is one letter size toward its top
  attribute vec4 aCell; attribute float aWide; attribute float aShow; // where it is on the sheet, its width in letter sizes, and how much of it shows
  varying vec2 vAt; varying vec3 vPos; varying float vDist; flat varying float vShow;
  ${nearer}
  void main() {
    vPos = aSpot + aRun * position.x * aWide + vec3(aRun.z, aLean, -aRun.x) * position.y * ${CELL.toFixed(1)};
    vAt = mix(aCell.xy, aCell.zw, position.xy + 0.5); vShow = aShow;
    vec4 mv = viewMatrix * vec4(vPos, 1.0);
    vDist = length(mv.xyz); pull(mv, 0.08 + 0.004 * vDist + 45.0 * ${beyond});
  }`;

/** White paint on dark asphalt, in the light and the shadows of the ground around it. Up close it is worn and the stones show through. On snow the letters are cleared down to the street. */
export const nameFragment = /* glsl */ `
  uniform sampler2D uSheet; uniform float uStorm;
  varying vec2 vAt; varying vec3 vPos; varying float vDist; flat varying float vShow;
  ${fog}
  ${sunlight}
  float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + 1.0), f.x), f.y); }
  void main() {
    vec2 seen = texture2D(uSheet, vAt).rg;
    float ink = clamp((seen.r - 0.5) / max(fwidth(seen.r), 0.02) + 0.5, 0.0, 1.0), close = 1.0 - smoothstep(60.0, 260.0, vDist);
    if (ink + seen.g < 0.004) discard;
    // Tires take the paint off in patches and between the stones.
    float worn = smoothstep(0.30, 0.62, 0.6 * soft(vPos.xz * 0.9) + 0.4 * soft(vPos.xz * 5.0)), stones = soft(vPos.xz * 22.0);
    ink *= mix(0.92, 0.62 + 0.28 * worn + 0.10 * stones, close);
    float under = seen.g * 0.5 * (1.0 - ink), all = ink + under;
    if (all * vShow < 0.004) discard;
    float white = smoothstep(0.25, 0.6, uSnow);
    vec3 paint = mix(vec3(0.97, 0.96, 0.93), vec3(0.25, 0.27, 0.31), white), bed = mix(vec3(0.20, 0.21, 0.23), vec3(0.93, 0.95, 0.98), white), c = mix(bed, paint, ink / all);
    #ifdef PHOTO
    // From far away, the shadow of a bridge or a row of houses would only take letters out of a name.
    c = mix(c, vec3(0.13, 0.16, 0.24), (1.0 - 0.7 * ${beyond}) * uDark * (1.0 - uStorm * 0.8) * (1.0 - reached(vPos, vec3(0.0, 1.0, 0.0))));
    #endif
    // At night the paint throws back what little light there is.
    c = c * uGround + uNight * (1.0 - white) * (ink / all) * vec3(0.40, 0.36, 0.30);
    gl_FragColor = vec4(haze(c, vDist), all * vShow);
  }`;
