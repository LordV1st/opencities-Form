import { fog, sunlight } from "./shaders.ts";
import { nearer } from "./solar-shaders.ts";

export const draftVertex = /* glsl */ `
  attribute vec2 aFloor; flat varying vec2 vFloor; varying vec3 vPos; varying vec3 vOut; varying float vDist;
  ${nearer}
  void main() {
    vFloor = aFloor; vPos = position; vOut = normal;
    vec4 mv = viewMatrix * vec4(position, 1.0);
    vDist = -mv.z; pull(mv, 0.25 + 0.003 * vDist);
  }`;
/** Lawn, small stones with open joints, large slabs and beds. Their patterns fade before they are finer than a pixel. */
export const draftFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm, uShown; flat varying vec2 vFloor; varying vec3 vPos; varying vec3 vOut; varying float vDist;
  float dice(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + 1.0), f.x), f.y); }
  /** How much of a joint of this width shows at p, where stones of this size lie in rows. */
  float joint(vec2 p, vec2 size, float wide, float shift) {
    p.x += shift * size.x * mod(floor(p.y / size.y), 2.0);
    vec2 off = abs(fract(p / size) - 0.5) * size, line = 0.5 * size - off, w = max(fwidth(p), vec2(0.001));
    return max(1.0 - smoothstep(wide * 0.5, wide * 0.5 + w.x, line.x), 1.0 - smoothstep(wide * 0.5, wide * 0.5 + w.y, line.y));
  }
  void main() {
    float turn = vFloor.y, near = 1.0 - smoothstep(18.0, 70.0, vDist), large = soft(vPos.xz * 0.13), mid = soft(vPos.xz * 0.9), fine = mix(0.5, soft(vPos.xz * 7.0) * 0.55 + soft(vPos.xz * 23.0) * 0.45, 1.0 - smoothstep(25.0, 110.0, vDist));
    vec2 p = vec2(cos(turn) * vPos.x - sin(turn) * vPos.z, -sin(turn) * vPos.x - cos(turn) * vPos.z);
    vec3 c;
    if (vFloor.x < 0.5) c = mix(vec3(0.365, 0.425, 0.255), vec3(0.465, 0.485, 0.325), smoothstep(0.3, 0.85, large * 0.6 + mid * 0.4)) * (0.76 + 0.48 * fine);
    else if (vFloor.x < 1.5) { vec2 stone = vec2(0.2, 0.1); c = vec3(0.600, 0.585, 0.560) * (0.93 + 0.14 * mid); c = mix(c, c * (0.86 + 0.28 * dice(floor(p / stone))), near); c = mix(c, vec3(0.400, 0.430, 0.320), joint(p, stone, 0.018, 0.5) * near * 0.85); }
    else if (vFloor.x < 2.5) { vec2 slab = vec2(0.6, 0.6); c = vec3(0.735, 0.715, 0.680) * (0.95 + 0.1 * mid); c = mix(c, c * (0.95 + 0.1 * dice(floor(p / slab))), near); c = mix(c, c * 0.62, joint(p, slab, 0.012, 0.0) * (1.0 - smoothstep(30.0, 110.0, vDist))); }
    else { float leaves = smoothstep(0.2, 0.5, soft(vPos.xz * 1.9)); c = mix(vec3(0.300, 0.275, 0.235), vec3(0.330, 0.400, 0.245), leaves) * (0.70 + 0.60 * fine); }
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * (vFloor.x > 0.5 && vFloor.x < 2.5 ? 0.6 : 0.85));
    c *= 1.0 - 0.14 * uWet * (1.0 - uSnow);
    #ifdef PHOTO
    if (vDist < 1600.0) c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - reached(vPos, normalize(vOut))) * (1.0 - smoothstep(1200.0, 1600.0, vDist)));
    #endif
    gl_FragColor = vec4(haze(c * uGround, vDist), uShown);
  }`;

/** The stems of small trees. */
export const stemVertex = /* glsl */ `
  varying vec3 vOut; varying float vDist;
  void main() { vOut = normal; vec4 mv = viewMatrix * instanceMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
export const stemFragment = /* glsl */ `
  ${fog}
  varying vec3 vOut; varying float vDist;
  void main() { gl_FragColor = vec4(haze(vec3(0.40, 0.33, 0.27) * (0.72 + 0.28 * dot(normalize(vOut), normalize(vec3(-0.62, 0.6, 0.5)))) * uGround, vDist), 1.0); }`;
