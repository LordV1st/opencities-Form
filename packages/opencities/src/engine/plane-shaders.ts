import { isPart as is } from "./bus-shapes.ts";
import { SPIN } from "./plane-shapes.ts";

/** Aircraft fly farther away than the camera draws anything, and there they still show, behind everything else. */
const kept = /* glsl */ `gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);`;
export const planeVertex = /* glsl */ `
  attribute vec3 aColor; attribute float aPart; uniform float uTurn;
  varying vec3 vOut, vWorld, vColor; varying float vDist;
  void main() {
    float vPart = aPart; vec3 at = position; vec2 c = vec2(cos(uTurn), sin(uTurn)), out_ = vec2(c.x * uv.x - c.y * uv.y, c.y * uv.x + c.x * uv.y);
    if (${is(SPIN.rotor)}) at += vec3(out_.x, 0.0, out_.y);
    if (${is(SPIN.propeller)}) at += vec3(out_, 0.0);
    vec4 world = modelMatrix * vec4(at, 1.0), mv = viewMatrix * world;
    vWorld = world.xyz; vOut = mat3(modelMatrix) * normal; vColor = aColor; vDist = -mv.z;
    gl_Position = projectionMatrix * mv; ${kept}
  }`;
export const planeFragment = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uNight, uStorm, uFar, uGold;
  varying vec3 vOut, vWorld, vColor; varying float vDist;
  void main() {
    vec3 n = normalize(vOut), toEye = normalize(cameraPosition - vWorld);
    if (dot(n, toEye) < 0.0) n = -n;
    // The underside is darker, so that it stands out against a bright sky.
    vec3 light = uShade * (0.62 + 0.26 * n.y) + uBeam * 0.5 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75), c = mix(vColor, vec3(1.0, 0.76, 0.12), uGold * 0.8);
    vec3 seen = c * (light + uNight * 0.42);
    gl_FragColor = vec4(mix(seen, uHorizon, 0.35 * smoothstep(uFar * 0.4, uFar * 2.0, vDist)), 1.0);
  }`;

/** What a mark is: an even line, a line that fades out toward its end, or a round dot, which has both ends in one spot. */
export const MARK = { line: 0, trail: 1, dot: 2 } as const;
/** Lines and dots that keep their width on the screen: the trail behind an aircraft, the line down to the ground, and its lights. */
export const markVertex = /* glsl */ `
  attribute vec3 aFrom, aTo; attribute vec4 aInk; attribute vec2 aWide; // its color, and its width in pixels with the kind of mark
  uniform float uScale, uDense; varying vec4 vInk; varying vec2 vAt; flat varying float vKind;
  void main() {
    vec4 a = viewMatrix * vec4(aFrom, 1.0), b = viewMatrix * vec4(aTo, 1.0), mv = mix(a, b, position.x);
    float wide = 0.5 * aWide.x * uDense * max(1.0, -mv.z) / uScale;
    vInk = aInk; vKind = aWide.y; vAt = vec2(position.x, position.y);
    if (vKind > 1.5) { vAt.x = position.x * 2.0 - 1.0; mv.xy += vAt * wide; }
    else mv.xyz += normalize(cross(b.xyz - a.xyz + vec3(0.0, 0.001, 0.0), mv.xyz)) * position.y * wide;
    gl_Position = projectionMatrix * mv; ${kept}
  }`;
export const markFragment = /* glsl */ `
  varying vec4 vInk; varying vec2 vAt; flat varying float vKind;
  void main() {
    float see = vKind > 1.5 ? 1.0 - smoothstep(0.35, 1.0, length(vAt)) : (1.0 - smoothstep(0.55, 1.0, abs(vAt.y))) * (vKind > 0.5 ? (1.0 - vAt.x) * (1.0 - vAt.x) : 1.0);
    gl_FragColor = vec4(vInk.rgb, vInk.a * see);
  }`;
