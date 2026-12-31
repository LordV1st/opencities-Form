import { NUMBERS } from "./people-pose.ts";
import { fog, sunlight } from "./shaders.ts";

/** The joints whose spots make the shadow: head, chest, hips, shoulders, elbows, wrists, knees, ankles and toes. */
export const CASTS = [5, 3, 0, 7, 12, 8, 13, 9, 14, 17, 21, 18, 22, 19, 23];
/** The shadow of someone on the ground: the head, the trunk and every limb, as lines with a width from one place in `CASTS` to another. */
const LIMBS: [from: number, to: number, wide: number][] = [[0, 0, 0.105], [1, 2, 0.15], [3, 5, 0.055], [4, 6, 0.055], [5, 7, 0.045], [6, 8, 0.045], [2, 9, 0.09], [2, 10, 0.09], [9, 11, 0.06], [10, 12, 0.06], [11, 13, 0.05], [12, 14, 0.05]], FEET = [11, 12, 13, 14], HIPS = 2;
/** What the picture of everybody holds, one row for each: three numbers of four for each joint, and then where they are, how large, how much of them shows and how the ground rises to the east and south, their colors, and the spots of `CASTS`. */
export const COLUMNS = NUMBERS / 4, SPOTS = COLUMNS + 5, WIDE = SPOTS + CASTS.length;
/** How bright a top, trousers and hair are in the picture before they get their color, as in `site/scripts/art/people`. */
export const EVEN = 0.62;
/** What the shape hands on to the paint. */
export const passed = /* glsl */ `varying vec2 vUv; varying vec3 vOut; varying vec3 vWorld; varying vec3 vTint; varying float vCut; varying float vUp; varying float vShow; varying float vDist;`;
const row = /* glsl */ `uniform sampler2D uPeople; vec4 of(float who, int column) { return texelFetch(uPeople, ivec2(column, int(who + 0.5)), 0); }`;

/** `aAt` is a corner in tenths of a millimeter, and what it belongs to: 1 for a top, 2 for trousers and 3 for hair, plus 4 where the picture is cut out. Up to four joints hold it. */
export const personVertex = /* glsl */ `
  ${row}
  attribute vec4 aAt; attribute vec4 aOut; attribute vec4 aJoints; attribute vec4 aHold; attribute float aWho;
  ${passed}
  void main() {
    vec4 at = vec4(aAt.xyz / 10000.0, 1.0); vec3 n = aOut.xyz, p = vec3(0.0), o = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      if (aHold[i] <= 0.0) break;
      int j = int(aJoints[i] + 0.5) * 3; vec4 a = of(aWho, j), b = of(aWho, j + 1), c = of(aWho, j + 2);
      p += aHold[i] * vec3(dot(a, at), dot(b, at), dot(c, at)); o += aHold[i] * vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n));
    }
    vec4 place = of(aWho, ${COLUMNS}), self = of(aWho, ${COLUMNS + 1});
    float s = sin(place.w), c = cos(place.w), part = mod(aAt.w, 4.0);
    mat3 turn = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
    vTint = part < 0.5 ? vec3(1.0) : of(aWho, ${COLUMNS + 1} + int(part + 0.5)).rgb / ${EVEN.toFixed(2)};
    vUv = uv; vCut = step(3.5, aAt.w); vUp = p.y; vShow = self.y; vOut = turn * o; vWorld = place.xyz + turn * p * self.x;
    vec4 mv = viewMatrix * vec4(vWorld, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
/** The same for an avatar, whose bones three.js moves. It wears its own colors. */
export const avatarVertex = /* glsl */ `
  #include <skinning_pars_vertex>
  uniform float uCut;
  ${passed}
  void main() {
    vec3 transformed = position, objectNormal = normal;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vTint = vec3(1.0); vUv = uv; vCut = uCut; vUp = transformed.y; vShow = 1.0; vOut = mat3(modelMatrix) * objectNormal; vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
    vec4 mv = viewMatrix * vec4(vWorld, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
export const personFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform sampler2D uSheet; uniform float uStorm;
  ${passed}
  void main() {
    if (vShow < 0.99 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > vShow) discard;
    vec4 seen = texture2D(uSheet, vUv);
    if (vCut > 0.5 && seen.a < 0.38) discard;
    vec3 n = normalize(vOut), eye = normalize(cameraPosition - vWorld), c = seen.rgb * vTint;
    if (dot(n, eye) < 0.0 && !gl_FrontFacing) n = -n;
    lookAround(vWorld, n);
    // Light creeps a little around skin and cloth.
    float sun = max((dot(n, uSun) + 0.12) / 1.12, 0.0) * (1.0 - uStorm * 0.8);
    #ifdef PHOTO
    if (sun > 0.0) sun *= reached(vWorld, n);
    #endif
    vec3 light = skylit(uShade * overcast(mix(vec3(0.44, 0.45, 0.47), vec3(0.70, 0.73, 0.78), 0.5 + 0.5 * n.y), uStorm), n) + uBeam * sun * 0.62 + uNight * vec3(0.17, 0.13, 0.08) * (0.6 + 0.4 * n.y);
    float edge = pow(1.0 - max(dot(n, eye), 0.0), 4.0);
    c = c * light * mix(0.74, 1.0, smoothstep(0.0, 0.5, vUp)) + uShade * edge * 0.05;
    #ifdef BANDS
    // The bands on work clothes throw light back to where it comes from.
    c += (1.0 - vCut) * step(seen.a, 0.75) * (uNight * vec3(0.42, 0.45, 0.47) + uGlare * 0.10 * sun) * max(dot(n, eye), 0.0);
    #endif
    gl_FragColor = vec4(haze(c, vDist), 1.0);
  }`;

/** One of the numbers that the corners of a shadow hand on, four at a time. */
export const packed = (n: number) => `vSpot[${n >> 2}].${"xyzw"[n & 3]}`;
/** The spots of the shadow are the same all over it, so its corners read them once: where each one's shadow falls, and how high it is. They come packed, four numbers at a time, with how much shows at the end. */
const spot = (i: number) => `vec3(${[0, 1, 2].map((k) => packed(i * 3 + k)).join(", ")})`, FOURS = Math.ceil((CASTS.length * 3 + 1) / 4), SHOW = packed(CASTS.length * 3);
export const shadowVertex = /* glsl */ `
  ${row}
  uniform vec3 uSun; attribute float aWho; varying vec3 vWorld; varying float vDist; flat varying vec4 vSpot[${FOURS}];
  /** Where the shadow of a spot falls on ground that rises like this, and how far down that is. */
  vec3 fall(vec3 p, vec3 place, vec2 rise, vec2 slant) { float far = (p.y - place.y - dot(rise, p.xz - place.xz)) / max(1.0 + dot(rise, slant), 0.3); return vec3(p.xz + slant * far, far); }
  void main() {
    vec4 place = of(aWho, ${COLUMNS}), self = of(aWho, ${COLUMNS + 1});
    // It starts below the hips, which can be meters away from where someone's movement starts. The head comes first in the list, and is the highest.
    vec2 slant = -uSun.xz / max(uSun.y, 0.25), from = of(aWho, ${SPOTS + HIPS}).xz, far = fall(of(aWho, ${SPOTS}).xyz + vec3(0.0, 0.15, 0.0), place.xyz, self.zw, slant).xy - from, way = length(far) > 0.01 ? normalize(far) : vec2(0.0, 1.0), side = vec2(way.y, -way.x);
    vec2 at = from + side * position.x * 0.9 + way * mix(-0.7, length(far) + 0.5, position.z);
    vec3 p; vWorld = vec3(at.x, place.y + 0.03 + dot(self.zw, at - place.xz), at.y);
    ${CASTS.map((_, i) => `p = fall(of(aWho, ${SPOTS + i}).xyz, place.xyz, self.zw, slant); ${[0, 1, 2].map((k) => `${packed(i * 3 + k)} = p.${"xyz"[k]};`).join(" ")}`).join("\n    ")}
    ${SHOW} = self.y;
    vec4 mv = viewMatrix * vec4(vWorld, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
/** How any shadow lies on the ground: `dark` says how much of the sun something keeps away, and `near` how close above the ground it is, where it is dark without any sun too. */
export const ink = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm; varying vec3 vWorld; varying float vDist;
  vec4 ink(float dark, float near, float show) {
    float sun = dark * uDark * 1.25 * (1.0 - uStorm * 0.85);
    #ifdef PHOTO
    if (sun > 0.0) sun *= unblocked(vWorld, vec3(0.0, 1.0, 0.0));
    #endif
    return vec4(vec3(0.03, 0.035, 0.05), (1.0 - (1.0 - 0.5 * near) * (1.0 - min(0.6, sun))) * show * (1.0 - 0.35 * uNight) * (1.0 - smoothstep(uFar * 0.25, uFar * 0.8, vDist)));
  }`;
export const shadowFragment = /* glsl */ `
  ${ink}
  flat varying vec4 vSpot[${FOURS}];
  float limb(vec3 p, vec3 q, float wide) {
    vec2 way = q.xy - p.xy, to = vWorld.xz - p.xy;
    float t = clamp(dot(to, way) / max(dot(way, way), 1e-5), 0.0, 1.0), soft = 0.012 + 0.03 * mix(p.z, q.z, t);
    return 1.0 - smoothstep(-soft, soft, length(to - way * t) - wide);
  }
  float under(vec3 foot, vec2 slant) { return length(foot.xy - slant * foot.z - vWorld.xz) + max(0.0, foot.z - 0.09); }
  void main() {
    float dark = 0.0; vec2 slant = -uSun.xz / max(uSun.y, 0.25);
    ${LIMBS.map(([a, b, r]) => `dark = max(dark, limb(${spot(a)}, ${spot(b)}, ${r.toFixed(3)}));`).join("\n    ")}
    float near = ${FEET.reduce((least, i) => `min(${least}, under(${spot(i)}, slant))`, "9.0")};
    gl_FragColor = ink(dark, 1.0 - smoothstep(0.02, 0.26, near), ${SHOW});
  }`;
