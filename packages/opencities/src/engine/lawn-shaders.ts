import { FLOORS } from "./draft-shapes.ts";
import { clouds } from "./floor-shader.ts";
import { lamplight } from "./lamplight.ts";
import { fog, sunlight } from "./shaders.ts";
import { nearer } from "./solar-shaders.ts";

/** What grass grows on: a lawn that is mown, and a verge that nobody mows. */
export const LAWN = FLOORS.indexOf("lawn"), VERGE = FLOORS.indexOf("verge");
/** How many meters of height the map of a lawn can tell apart, in 65,535 steps. */
const TALL = 64;
/** What the first number of that map says: nothing grows here, or a lawn on the dark or the light strip of a mower, or a verge. */
const MOWN = 0.4, STRIP = 0.1, WILD = 0.9;

/** The wind over a lawn and its color, the same for the ground and for the blades on it. */
export const turf = /* glsl */ `
  uniform vec4 uGale;
  ${clouds}
  /** How strong the wind is at this spot, from 0 to 1. The gusts wander with those that bend the trees, only slower, because grass is low. */
  float gust(vec2 p) { p -= 0.45 * uGale.zw; return 0.65 * cloud(p * 0.17) + 0.35 * cloud(p * 0.47 + 9.0); }
  /** The strips that a mower leaves, from -1 to 1. Some people mow along their street, and others away from it. */
  float strip(vec2 p, float turn, float own) { float a = turn + (own > 0.5 ? 1.5708 : 0.0), s = sin((sin(a) * p.x + cos(a) * p.y) * 5.7); return s / (abs(s) + 0.35); }
  /** A lawn without its blades: fresher and drier patches, no two gardens the same. */
  vec3 turf(vec2 p, float own, float mown, float wild) {
    float dry = smoothstep(0.30, 0.95, 0.5 * cloud(p * 0.13 + own * 40.0) + 0.3 * cloud(p * 0.61) + 0.35 * own);
    vec3 c = mix(vec3(0.345, 0.420, 0.232), vec3(0.420, 0.452, 0.285), dry);
    return mix(c * (1.0 + 0.055 * mown), c * vec3(1.05, 0.97, 0.98), wild);
  }`;

/** What snow, rain, the shade of houses and the light do to a color on the ground, so that blades and their lawn stay alike. `away` is how many meters off the spot is, and `snow` how much of it snow covers. Goes after `sunlight` and `lamplight`. */
export const weathered = /* glsl */ `
  uniform float uStorm;
  vec3 weathered(vec3 c, vec3 spot, float away, float snow) {
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * snow);
    c *= 1.0 - 0.14 * uWet * (1.0 - uSnow);
    #ifdef PHOTO
    return onGround(c, spot, away < 1600.0 ? mix(unblocked(spot, vec3(0.0, 1.0, 0.0)), 1.0, smoothstep(1200.0, 1600.0, away)) : 1.0, uStorm, lamplight(spot));
    #else
    return c * (uGround + lamplight(spot));
    #endif
  }`;

/** Draws the lawns from straight above into the map that the blades read: what grows at a spot, the number of its lawn, and in two numbers how high the ground is. */
export const plotVertex = /* glsl */ `
  attribute vec3 aFloor; uniform vec4 uPlot; flat varying vec3 vFloor; varying vec3 vPos;
  void main() { vFloor = aFloor; vPos = position; gl_Position = vec4((position.xz - uPlot.xy) / uPlot.z * 2.0 - 1.0, 0.0, 1.0); }`;
export const plotFragment = /* glsl */ `
  uniform vec4 uPlot; flat varying vec3 vFloor; varying vec3 vPos;
  ${turf}
  void main() {
    float grows = vFloor.x == ${LAWN}.0 ? ${MOWN} + ${STRIP} * strip(vPos.xz, vFloor.y, vFloor.z) : vFloor.x == ${VERGE}.0 ? ${WILD} : 0.0, up = clamp((vPos.y - uPlot.w) / ${TALL}.0, 0.0, 1.0) * 255.0;
    gl_FragColor = vec4(grows, vFloor.z, floor(up) / 255.0, fract(up));
  }`;

/** Blades of grass. Nobody keeps a list of them: each grows out of the numbers of its own little square of the world, so it stands in the same spot whenever someone comes back. */
export const bladeVertex = /* glsl */ `
  ${fog} ${lamplight} ${sunlight} ${turf} ${weathered} ${nearer}
  attribute vec4 aBlade; attribute vec2 aAt;
  uniform sampler2D uPlotMap; uniform vec4 uPlot; uniform vec2 uBreeze; uniform float uApart, uReach, uPixel, uShown, uTime, uSway;
  varying vec3 vColor; varying float vDist;
  void main() {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vColor = vec3(0.0); vDist = 0.0;
    vec2 cell = aAt + aBlade.xy, root = (cell + 0.5) * uApart;
    vec3 own = vec3(speck(cell + 0.31), speck(cell.yx + 71.7), speck(cell + 311.9));
    root += 0.9 * (own.xy - 0.5) * uApart;
    vec2 on = (root - uPlot.xy) / uPlot.z;
    if (min(on.x, on.y) < 0.0 || max(on.x, on.y) >= 1.0) return;
    vec4 plot = texelFetch(uPlotMap, ivec2(on * vec2(textureSize(uPlotMap, 0))), 0);
    if (plot.r < 0.1) return;
    vec3 foot = vec3(root.x, uPlot.w + (plot.b + plot.a / 255.0) * ${TALL}.0, root.y);
    // The farther away, the fewer blades there are, and each of them grows a little instead.
    float away = distance(cameraPosition, foot), wild = step(${(MOWN + WILD) / 2}, plot.r), t = aBlade.z;
    float tall = mix(0.055, 0.095, own.z) * (0.7 + 0.6 * cloud(root * 2.3)) * (1.0 + 1.1 * wild + 0.014 * away) * (1.0 - 0.75 * uSnow) * uShown * (1.0 - smoothstep(uReach * 0.55, uReach, away));
    if (tall < 0.004) return;
    // Never finer than about a pixel, or it would flicker.
    float half1 = min(max(mix(0.0022, 0.0040, own.x), uPixel * away * 0.55), 0.6 * tall), way = own.y * 6.2832;
    vec2 wind = normalize(uBreeze), face = vec2(cos(way), sin(way)), eye = cameraPosition.xz - root, seen = normalize(vec2(-eye.y, eye.x) + 0.0001), side = normalize(face + seen * (dot(face, seen) < 0.0 ? -0.9 : 0.9));
    float blows = gust(root), swing = uTime * (2.3 + 1.4 * own.z) + dot(root, wind) * 1.1 + way;
    vec2 bend = vec2(-face.y, face.x) * (0.2 + 0.55 * own.x) + min(uSway, 2.5) * (wind * (0.08 + 0.75 * blows + 0.22 * (0.35 + blows) * sin(swing)) + vec2(-wind.y, wind.x) * 0.12 * (0.35 + blows) * sin(swing * 1.31 + 2.0) + face * 0.06 * sin(uTime * 8.0 + way) * t);
    bend /= max(1.0, length(bend) / 1.5);
    // It keeps about its length while it bends over.
    vec3 p = foot + tall * vec3(bend.x * t * t * 0.6, t * (1.0 - 0.24 * dot(bend, bend) * t), bend.y * t * t * 0.6);
    p.xz += side * aBlade.w * half1 * (1.0 - 0.5 * t);
    vec3 c = turf(root, plot.g, (plot.r - ${MOWN}) / ${STRIP}, wild);
    // Dark between the blades and light at their tips, more so where a gust turns them over.
    c *= mix(0.62, 1.30, t) * (0.86 + 0.28 * own.x) * (1.0 + 0.22 * t * (blows - 0.45) * min(uSway, 2.0));
    c = mix(c, c * vec3(1.16, 1.05, 0.72), 0.55 * t * own.y);
    vColor = weathered(c, foot, away, 0.35 + 0.5 * t);
    vec4 mv = viewMatrix * vec4(p, 1.0);
    // As much nearer as the ground of the lawn, or bumps in the real ground would hide them.
    vDist = -mv.z; pull(mv, 0.25 + 0.003 * vDist);
  }`;
export const bladeFragment = /* glsl */ `
  ${fog}
  varying vec3 vColor; varying float vDist;
  void main() { gl_FragColor = vec4(haze(vColor, vDist), 1.0); }`;
