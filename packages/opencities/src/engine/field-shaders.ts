import { KIND } from "./field-shapes.ts";
import { fog, photo, sunlight } from "./shaders.ts";

/**
 * How each kind of crop looks around the middle of May, when rape blooms, and in the middle of July, when grain is ripe and maize is tall:
 * two colors that take turns across a field, the height in meters, and how much of the ground its leaves hide. These are typical for the
 * north of Germany. Nobody measured them on these fields.
 */
type Look = [main: string, other: string, height: number, cover: number];
export type Season = "spring" | "summer";
export const SEASONS: Record<Season, Record<keyof typeof KIND, Look>> = {
  spring: {
    other: ["#7d9a57", "#7d9a57", 0, 1], wheat: ["#4c8534", "#639643", 0.5, 1], barley: ["#8bb062", "#7aa354", 0.8, 1], rye: ["#719d5b", "#83aa6c", 1, 1], oats: ["#5b963f", "#76a853", 0.3, 1],
    maize: ["#6ca342", "#7bab4d", 0.12, 0.28], rape: ["#e2cb2a", "#cdbd30", 1.3, 1], beet: ["#5a983a", "#6da549", 0.12, 0.4], potato: ["#55893b", "#6a9849", 0.25, 0.55], bean: ["#5e9247", "#71a057", 0.4, 0.85],
    ley: ["#60983f", "#76a751", 0.3, 1], meadow: ["#6ba143", "#84ae56", 0.15, 1], flowers: ["#86a055", "#a3a860", 0.4, 1], vegetable: ["#6b9a55", "#7da664", 0.2, 0.5], orchard: ["#6f9d4b", "#83a95b", 0.1, 1],
  },
  summer: {
    other: ["#7d9a57", "#7d9a57", 0, 1], wheat: ["#cdb06a", "#bd9e58", 0.85, 1], barley: ["#d8c794", "#c9b57f", 0.7, 1], rye: ["#cbb07c", "#b99e6a", 1.3, 1], oats: ["#ccc07e", "#b3b470", 1, 1],
    maize: ["#477a33", "#5b8a3e", 2.3, 1], rape: ["#a69a58", "#8d8b4e", 1.3, 1], beet: ["#437d38", "#589044", 0.45, 1], potato: ["#4a7e37", "#669046", 0.55, 1], bean: ["#5a8440", "#799150", 1, 1],
    ley: ["#6a9a48", "#83a859", 0.3, 1], meadow: ["#7a9f50", "#92a962", 0.15, 1], flowers: ["#a5a45b", "#8b984c", 0.8, 1], vegetable: ["#5d8f4e", "#74a062", 0.35, 0.75], orchard: ["#779b4d", "#8ba55e", 0.1, 1],
  },
};
/** Meters between the rows of a crop, and between the lanes that a tractor keeps free for spraying. 0 is none. */
export const ROWS: Record<keyof typeof KIND, [rows: number, lanes: number]> = { other: [0, 0], wheat: [0, 24], barley: [0, 24], rye: [0, 24], oats: [0, 24], maize: [0.75, 0], rape: [0, 24], beet: [0.5, 24], potato: [0.75, 27], bean: [0.45, 24], ley: [0, 0], meadow: [0, 0], flowers: [0, 0], vegetable: [0.6, 12], orchard: [0, 0] };
export const KINDS = Object.keys(KIND).length;

const shared = /* glsl */ `
  uniform vec4 uGrow[${KINDS}];
  varying vec3 vPos; varying vec3 vUp; varying float vDist; flat varying int vKind; flat varying vec3 vOwn; varying float vHigh; flat varying float vWall;
`;
/** \`aLook\` and \`aSlope\` are made in field-shapes.ts. Every field wins against the ground right under it, by a distance that grows with how far away it is. */
export const fieldVertex = /* glsl */ `
  attribute vec4 aLook, aSlope; uniform vec3 uFocus, uStanding;
  ${shared}
  void main() {
    float up = step(15.5, mod(aLook.x, 32.0));
    vKind = int(mod(aLook.x, 16.0) + 0.5); vWall = step(31.5, aLook.x); vHigh = up;
    vOwn = vec3(aLook.y / 255.0, cos(aLook.z / 255.0 * 3.14159265), sin(aLook.z / 255.0 * 3.14159265));
    vUp = vec3(aSlope.x, sqrt(max(0.0, 1.0 - dot(aSlope.xy, aSlope.xy))), aSlope.y);
    vPos = position;
    #ifdef CLOSE
    // Where plants stand one by one, the surface sinks between them.
    float among = uStanding.z > 0.0 ? 0.62 + 0.38 * smoothstep(0.55 * uStanding.z, uStanding.z, distance(position.xz, uStanding.xy)) : 1.0;
    vPos.y += up * max(0.05, among * uGrow[vKind].x * (1.0 - smoothstep(0.7 * uFocus.z, uFocus.z, distance(position.xz, uFocus.xy))));
    const float least = 0.03, most = 0.002;
    #else
    const float least = 0.3, most = 0.012;
    #endif
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
    vec4 front = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.5, (least + most * vDist) / max(1.0, vDist))), 1.0);
    if (gl_Position.w > 0.0 && front.w > 0.0) gl_Position.z = front.z / front.w * gl_Position.w;
  }
`;

export const fieldFragment = /* glsl */ `
  ${fog}
  ${photo}
  ${sunlight}
  uniform vec3 uMain[${KINDS}], uOther[${KINDS}]; uniform vec2 uRows[${KINDS}]; uniform float uTime, uStorm;
  ${shared}
  float dots(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dots(i), dots(i + vec2(1.0, 0.0)), f.x), mix(dots(i + vec2(0.0, 1.0)), dots(i + vec2(1.0, 1.0)), f.x), f.y); }
  /** How much of a pixel, \`px\` meters wide, lies on lines that are \`wide\` meters across and come back every so many meters. */
  float lines(float at, float every, float wide, float px) {
    float off = abs(fract(at / every) - 0.5) * every;
    return mix(1.0 - smoothstep(max(0.0, wide - px) * 0.5, (wide + px) * 0.5, off), wide / every, smoothstep(0.3, 0.8, px / every));
  }
  void main() {
    vec4 grow = uGrow[vKind];
    vec2 at = vPos.xz, along = vOwn.yz, rows = uRows[vKind];
    float across = dot(at, vec2(-along.y, along.x)), px = max(fwidth(across), 0.001), span = max(length(dFdx(at)), length(dFdy(at))), near = 1.0 - smoothstep(0.15, 0.7, span);
    float broad = soft(at / 43.0 + vOwn.x * 90.0) * 0.6 + soft(at / 13.0) * 0.4;
    vec3 soil = mix(vec3(0.53, 0.44, 0.34), vec3(0.63, 0.54, 0.42), soft(at / 27.0));
    vec3 c = mix(uMain[vKind], uOther[vKind], broad) * (0.94 + 0.12 * vOwn.x);
    // Leaves, ears and clods, only where a pixel is small enough to show them.
    c *= 1.0 + 0.34 * near * (0.5 * soft(at * 5.0) + 0.5 * soft(at * 13.0) - 0.5) + 0.08 * (soft(at / 2.6) - 0.5);
    if (vWall < 0.5) {
      if (rows.x > 0.0) {
        float leaves = lines(across + 0.12 * near * (soft(at * 1.7) - 0.5), rows.x, rows.x * min(1.0, grow.y * 0.98), px);
        // Where the leaves of two rows meet, it is darker between them.
        c = mix(mix(soil, c * 0.62, smoothstep(0.7, 1.0, grow.y)), c, grow.y > 0.98 ? lines(across, rows.x, rows.x * 0.62, px) * 0.75 + 0.25 : leaves);
      }
      if (rows.y > 0.0) {
        float wheels = lines(across + 0.95, rows.y, 0.5, px) + lines(across - 0.95, rows.y, 0.5, px);
        c = mix(c, mix(soil, c * 0.6, 0.45), min(1.0, wheels) * mix(0.75, 0.38, smoothstep(0.2, 1.2, px)));
      }
      // Some meadows were just mown, in swaths.
      if ((vKind == ${KIND.meadow} || vKind == ${KIND.ley}) && vOwn.x > 0.62) c = mix(c, vec3(0.67, 0.70, 0.43), 0.3) * (0.975 + 0.05 * lines(across + 0.8 * soft(at / 9.0), 6.0, 3.0, px));
      if (vKind == ${KIND.flowers}) {
        float which = dots(floor(at * 4.0) + 7.0);
        vec3 bloom = which < 0.35 ? vec3(0.83, 0.20, 0.13) : which < 0.6 ? vec3(0.33, 0.42, 0.80) : which < 0.85 ? vec3(0.95, 0.80, 0.24) : vec3(0.95);
        c = mix(c, bloom, near * step(0.86, dots(floor(at * 4.0))));
      }
      if (vKind == ${KIND.orchard}) c = mix(c, c * 0.86, lines(across, 4.0, 1.4, px));
      // Wind runs over tall grain.
      c *= 1.0 + 0.055 * smoothstep(0.25, 0.7, grow.x) * (1.0 - smoothstep(350.0, 1400.0, vDist)) * sin(dot(at, vec2(0.13, 0.08)) + 2.6 * soft(at / 19.0) - uTime * 1.5);
    } else {
      vec3 face = normalize(cross(dFdx(vPos), dFdy(vPos)));
      float run = dot(at, normalize(vec2(face.z, -face.x) + 1e-5)), stalk = soft(vec2(run * 9.0, vHigh * 2.0)), top = 0.72 + 0.28 * dots(vec2(floor(run * 8.0), vOwn.x));
      if (vHigh > mix(1.0, top, near)) discard;
      c *= mix(1.0, 0.45 + 0.55 * vHigh + 0.45 * (stalk - 0.5), 0.35 + 0.65 * near);
      if (grow.y < 0.98) discard;
    }
    #ifdef PHOTO
    // The photo adds what is real in this field: wet spots, tracks and thin places.
    c *= mix(1.0, clamp(dot(fromAbove(at), vec3(0.8)), 0.72, 1.25), 0.32 * uPhoto);
    #endif
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.8);
    vec3 n = normalize(vUp);
    c *= mix(1.0, clamp(dot(n, uSun) / uSun.y, 0.45, 1.4), 0.55 * (1.0 - uStorm * 0.6));
    #ifdef PHOTO
    if (vDist < 1600.0) c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - reached(vPos, n)) * (1.0 - smoothstep(1200.0, 1600.0, vDist)));
    #endif
    gl_FragColor = vec4(haze(c * uGround, vDist), 1.0);
  }
`;

/** Single plants close by, made in field-plants.ts. They bend in the wind, and shrink away at the edge of the circle they stand in. */
export const plantVertex = /* glsl */ `
  attribute float aPart; attribute vec4 aAt; attribute vec3 aOwn; uniform vec4 uGrow[${KINDS}]; uniform vec3 uStanding; uniform float uTime;
  varying vec3 vPos; varying float vDist; varying float vUp; varying float vPart; flat varying int vKind; flat varying float vSeed;
  void main() {
    vKind = int(aOwn.x + 0.5); vSeed = aOwn.z; vPart = aPart; vUp = position.y;
    float tall = uGrow[vKind].x * aOwn.y * (1.0 - smoothstep(0.8 * uStanding.z, uStanding.z, distance(aAt.xz, uStanding.xy))), wide = min(tall, 0.35 + 0.65 * tall), c = cos(aAt.w), s = sin(aAt.w);
    vec3 p = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c) * vec3(wide, tall, wide);
    p.xz += position.y * position.y * tall * 0.07 * vec2(sin(uTime * 1.7 + aAt.x * 0.31 + aAt.z * 0.19 + vSeed * 2.0), 0.6 * sin(uTime * 1.3 + aAt.z * 0.37));
    vPos = aAt.xyz + p;
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }
`;
export const plantFragment = /* glsl */ `
  ${fog}
  uniform vec3 uMain[${KINDS}], uOther[${KINDS}]; uniform vec4 uGrow[${KINDS}]; uniform float uStorm;
  varying vec3 vPos; varying float vDist; varying float vUp; varying float vPart; flat varying int vKind; flat varying float vSeed;
  void main() {
    vec3 c = mix(uMain[vKind], uOther[vKind], vSeed), n = normalize(cross(dFdx(vPos), dFdy(vPos)));
    bool yellow = c.r > c.g;
    if (vKind == ${KIND.rape} && vPart < 1.5) c = yellow ? vec3(0.36, 0.52, 0.24) : c * 0.85;
    if (vKind == ${KIND.maize} && vPart > 1.5) c = vec3(0.74, 0.68, 0.40);
    if (vKind == ${KIND.flowers} && vPart > 1.5) c = vSeed < 0.3 ? vec3(0.83, 0.20, 0.13) : vSeed < 0.55 ? vec3(0.36, 0.44, 0.82) : vSeed < 0.8 ? vec3(0.95, 0.80, 0.24) : vec3(0.95);
    // Darker near the ground, where little light arrives.
    c *= (0.45 + 0.62 * smoothstep(0.0, 0.85, vUp)) * (0.84 + 0.3 * abs(dot(n, uSun)));
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.7 * smoothstep(0.4, 1.0, vUp));
    gl_FragColor = vec4(haze(c * uGround, vDist), 1.0);
  }
`;

/** A band of light around the field that someone tapped. It is as high on the screen from everywhere. */
export const chosenVertex = /* glsl */ `
  attribute float aTop; varying float vTop;
  void main() {
    vTop = aTop;
    float far = -(modelViewMatrix * vec4(position, 1.0)).z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, aTop * max(2.6, far * 0.016), 0.0), 1.0);
  }
`;
export const chosenFragment = /* glsl */ `
  uniform float uSeen; varying float vTop;
  void main() { gl_FragColor = vec4(1.0, 0.86, 0.36, uSeen * (0.95 - 0.85 * vTop)); }
`;
