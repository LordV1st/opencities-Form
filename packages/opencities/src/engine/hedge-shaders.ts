import { MAT, SHOOTS } from "./hedge-pictures.ts";
import { clouds } from "./floor-shader.ts";
import { fog, sunlight } from "./shaders.ts";
import { laid, shaded } from "./street-thing-shaders.ts";
import { edge } from "./tree-shaders.ts";

/** How leaves look in the light. `sunny` is how much sun and sky the houses and trees around leave them, and `over` how high they are above the ground. */
const look = /* glsl */ `
  uniform float uStorm;
  ${clouds}
  vec3 lit(vec3 c, vec3 n, vec2 sunny, float over) {
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.85 * smoothstep(0.55, 0.9, n.y));
    // The sun still reaches leaves that look a little away from it. Less sky gets to the foot of a hedge.
    float sun = smoothstep(-0.25, 1.0, dot(n, uSun)) * sunny.x * (1.0 - uStorm * 0.75);
    return c * (uShade * sunny.y * (0.74 + 0.2 * n.y) * mix(0.55, 1.0, smoothstep(0.0, 0.55, over)) + uBeam * 0.62 * sun + uNight * vec3(0.10, 0.075, 0.045));
  }`;
const sunny = /* glsl */ `
  #ifdef PHOTO
    #define SUNNY(p, n) reached(p, n)
  #else
    #define SUNNY(p, n) 1.0
  #endif`;

export const hedgeVertex = /* glsl */ `
  ${fog} ${sunlight} ${sunny}
  attribute float aFoot; varying vec3 vWorld, vOut; varying vec2 vOn; varying vec2 vSunny; varying float vDist, vOver;
  void main() {
    vWorld = position; vOut = normal; vOn = uv; vOver = position.y - aFoot; lookAround(position, normal, position); vSunny = vec2(SUNNY(position, normal), crowned());
    vec4 mv = viewMatrix * vec4(position, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
/** The skin of a hedge. Two parts of the picture of leaves take turns in patches, so nobody sees it repeat, and each plant is a little lighter or darker than the next. */
export const hedgeFragment = /* glsl */ `
  ${fog} ${look}
  uniform sampler2D uMat; varying vec3 vWorld, vOut; varying vec2 vOn; varying vec2 vSunny; varying float vDist, vOver;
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
  attribute vec4 aSpot, aUp, aSide; uniform float uReach; varying vec2 vOn; varying vec3 vOut; varying vec2 vSunny; varying float vDist, vTint, vAlong;
  void main() {
    float away = distance(cameraPosition, aSpot.xyz), size = aSpot.w * (1.0 - smoothstep(uReach * 0.55, uReach, away));
    if (size <= 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec3 up = aUp.xyz, side = normalize(aSide.xyz - up * dot(aSide.xyz, up)), out1 = cross(up, side), p = aSpot.xyz + size * (side * position.x + up * position.y + out1 * 0.18 * position.y * position.y);
    vOn = (vec2(mod(aUp.w, ${SHOOTS}.0), floor(aUp.w / ${SHOOTS}.0)) + clamp(uv, 0.01, 0.99)) / ${SHOOTS}.0; vAlong = position.y; vTint = aSide.w; vOut = normalize(out1 + 0.35 * up); lookAround(aSpot.xyz, vOut, aSpot.xyz); vSunny = vec2(SUNNY(aSpot.xyz, vOut), crowned());
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
export const shootFragment = /* glsl */ `
  ${fog} ${look} ${edge}
  uniform sampler2D uShoots; varying vec2 vOn; varying vec3 vOut; varying vec2 vSunny; varying float vDist, vTint, vAlong;
  void main() {
    vec4 t = texture2D(uShoots, vOn);
    float a = covered(t.a, 0.4);
    if (a < 0.05) discard;
    // Deep inside it is as dark as the leaves around it. Its tip is no lighter than they are, or a clipped hedge would look spotted.
    vec3 c = t.rgb / max(t.a, 0.01) * mix(0.60, 0.94, smoothstep(0.1, 0.8, vAlong)) * (0.90 + 0.20 * vTint);
    gl_FragColor = vec4(haze(lit(c, normalize(vOut), vSunny, 1.0), vDist), a);
  }`;

export const hedgeShadowVertex = `${laid} attribute float aFoot; void main() { lay(position, aFoot); }`;
export const hedgeShadowFragment = `${shaded} void main() { gl_FragColor = shaded(); }`;
