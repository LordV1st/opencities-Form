import { MAT, SHOOTS } from "./hedge-pictures.ts";
import { fog, sunlight } from "./shaders.ts";

/** How leaves look in the light. `sunny` is how much sun the houses around leave them, and `over` how high they are above the ground. */
const look = /* glsl */ `
  uniform float uStorm;
  float speck(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(speck(i), speck(i + vec2(1.0, 0.0)), f.x), mix(speck(i + vec2(0.0, 1.0)), speck(i + 1.0), f.x), f.y); }
  vec3 lit(vec3 c, vec3 n, float sunny, float over) {
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.85 * smoothstep(0.55, 0.9, n.y));
    // The sun still reaches leaves that look a little away from it. Less sky gets to the foot of a hedge.
    float sun = smoothstep(-0.25, 1.0, dot(n, uSun)) * sunny * (1.0 - uStorm * 0.75);
    return c * (uShade * (0.74 + 0.2 * n.y) * mix(0.55, 1.0, smoothstep(0.0, 0.55, over)) + uBeam * 0.62 * sun + uNight * vec3(0.10, 0.075, 0.045));
  }`;
const sunny = /* glsl */ `
  #ifdef PHOTO
    #define SUNNY(p, n) reached(p, n)
  #else
    #define SUNNY(p, n) 1.0
  #endif`;

export const hedgeVertex = /* glsl */ `
  ${fog} ${sunlight} ${sunny}
  attribute float aFoot; varying vec3 vWorld, vOut; varying vec2 vOn; varying float vDist, vOver, vSunny;
  void main() {
    vWorld = position; vOut = normal; vOn = uv; vOver = position.y - aFoot; vSunny = SUNNY(position, normal);
    vec4 mv = viewMatrix * vec4(position, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
/** The skin of a hedge. Two parts of the picture of leaves take turns in patches, so nobody sees it repeat, and each plant is a little lighter or darker than the next. */
export const hedgeFragment = /* glsl */ `
  ${fog} ${look}
  uniform sampler2D uMat; varying vec3 vWorld, vOut; varying vec2 vOn; varying float vDist, vOver, vSunny;
  vec3 leaves(vec2 at) {
    vec3 a = texture2D(uMat, at / ${MAT.toFixed(2)}).rgb, b = texture2D(uMat, vec2(-at.x, at.y) * ${(0.87 / MAT).toFixed(4)} + vec2(0.37, 0.61)).rgb;
    return mix(a, b, smoothstep(0.42, 0.58, cloud(at * 1.7 + 0.12 * (a.rg - b.rg))));
  }
  void main() {
    vec3 n = normalize(vOut), c = leaves(vOn);
    // On top the picture lies flat, or it would shrink to a point on a round bush.
    float top = smoothstep(0.72, 0.9, n.y);
    if (top > 0.0) c = mix(c, leaves(vWorld.xz), top);
    c *= 0.86 + 0.28 * cloud(vec2(vOn.x * 1.9, vOn.y * 0.4) + 7.0);
    gl_FragColor = vec4(haze(lit(c, n, vSunny, vOver), vDist), 1.0);
  }`;

/** Shoots that stand out of the skin. They shrink into it with the distance, so none of them comes or goes at once. */
export const shootVertex = /* glsl */ `
  ${fog} ${sunlight} ${sunny}
  attribute vec4 aSpot, aUp, aSide; uniform float uReach; varying vec2 vOn; varying vec3 vOut; varying float vDist, vSunny, vTint, vAlong;
  void main() {
    float away = distance(cameraPosition, aSpot.xyz), size = aSpot.w * (1.0 - smoothstep(uReach * 0.55, uReach, away));
    vec3 up = aUp.xyz, side = normalize(aSide.xyz - up * dot(aSide.xyz, up)), out1 = cross(up, side), p = aSpot.xyz + size * (side * position.x + up * position.y + out1 * 0.18 * position.y * position.y);
    vOn = (vec2(mod(aUp.w, ${SHOOTS}.0), floor(aUp.w / ${SHOOTS}.0)) + clamp(uv, 0.01, 0.99)) / ${SHOOTS}.0; vAlong = position.y; vTint = aSide.w; vOut = normalize(out1 + 0.35 * up); vSunny = SUNNY(aSpot.xyz, vOut);
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDist = -mv.z; gl_Position = size > 0.01 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  }`;
export const shootFragment = /* glsl */ `
  ${fog} ${look}
  uniform sampler2D uShoots; varying vec2 vOn; varying vec3 vOut; varying float vDist, vSunny, vTint, vAlong;
  void main() {
    vec4 t = texture2D(uShoots, vOn);
    float a = clamp((t.a - 0.4) / max(fwidth(t.a), 0.02) + 0.5, 0.0, 1.0);
    if (a < 0.05) discard;
    // Deep inside it is as dark as the leaves around it.
    vec3 c = t.rgb / max(t.a, 0.01) * mix(0.62, 1.12, smoothstep(0.1, 0.8, vAlong)) * (0.84 + 0.32 * vTint);
    gl_FragColor = vec4(haze(lit(c, normalize(vOut), vSunny, 1.0), vDist), a);
  }`;

/** The shadow of a hedge on the ground, which is level around it, as for the other things beside a street. */
export const hedgeShadowVertex = /* glsl */ `
  uniform vec3 uSun; attribute float aFoot; varying float vDist;
  void main() {
    vec3 p = position - uSun * (max(0.0, position.y - aFoot) / max(0.12, uSun.y));
    p.y = aFoot + 0.04;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDist = length(mv.xyz); gl_Position = projectionMatrix * mv;
    vec4 nearer = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.12, 0.7 / max(1.0, vDist))), 1.0);
    if (nearer.w > 0.0) gl_Position.z = nearer.z / nearer.w * gl_Position.w;
  }`;
export const hedgeShadowFragment = /* glsl */ `
  uniform float uStorm, uDark, uEnd; uniform vec3 uGround; varying float vDist;
  void main() { gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(uEnd * 0.4, uEnd * 0.8, vDist))); }`;
