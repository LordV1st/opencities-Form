import { CUT, KIND, KINDS, STUBBLED } from "./field-shapes.ts";
import { INSIDE } from "./field-edges.ts";
import { lamplight } from "./lamplight.ts";
import { cloudShade, fog, photo, sunlight } from "./shaders.ts";
import { shadedPaint, skylight } from "./skylight-shader.ts";

/**
 * How each kind of crop looks around the middle of May, when rape blooms, and in the middle of July, when grain is ripe and maize is tall:
 * - two colors that take turns across a field, seen from above
 * - the height in meters, and how much of the ground its leaves hide
 * - what it carries: 0 for leaves alone, 1 for ears or flowers, 2 for pods
 * - the colors of its leaves, and of its ears, flowers or pods
 * - 1 for stubble, for grass that nobody mowed lately, and for trees and bushes without leaves
 * These are typical for the north of Germany. Nobody measured them on these fields. Woody kinds have the grass between their rows as the second color.
 */
export type Look = [main: string, other: string, height: number, cover: number, carries: number, leaf: string, top: string, bare?: number];
export type Season = "spring" | "summer";
type Kind = (typeof KINDS)[number];
/** How every kind looks at one moment. */
export type Dress = Record<Kind, Look>;
const spring: Omit<Record<Kind, Look>, "cut"> = {
  other: ["#7c925f", "#7c925f", 0, 1, 0, "#7c925f", "#7c925f"],
  wheat: ["#57783e", "#6c894d", 0.5, 1, 0, "#618446", "#859c62"], barley: ["#8ba76b", "#80975c", 0.8, 1, 1, "#759055", "#a6b782"], rye: ["#779261", "#889f71", 1, 1, 1, "#739161", "#9dad82"], oats: ["#668849", "#7e9b5c", 0.3, 1, 0, "#6e8f4f", "#8eaa71"],
  maize: ["#76954e", "#839d58", 0.12, 0.28, 0, "#7e9e54", "#c9b56a"], rape: ["#e2cb2a", "#cdbd30", 1.3, 1, 1, "#66814f", "#f0d728"], beet: ["#668a46", "#779754", 0.12, 0.4, 0, "#6e934b", "#b4c691"], potato: ["#5e7d44", "#728c52", 0.25, 0.55, 0, "#648349", "#f1eef2"], bean: ["#67864f", "#78945e", 0.4, 0.85, 0, "#708f57", "#f1ece6"],
  ley: ["#6a8a4a", "#7e9a5a", 0.3, 1, 0, "#73924f", "#c98ab0"], meadow: ["#75934e", "#84a462", 0.15, 1, 1, "#7d9a54", "#ecd040"], flowers: ["#84985f", "#919f67", 0.4, 1, 1, "#7e965b", "#e9d04a"], fallow: ["#839162", "#9da56a", 0.35, 1, 0, "#82935f", "#b9b07a"], vegetable: ["#728e5b", "#839b69", 0.2, 0.5, 0, "#7c9a66", "#d9dec7"], asparagus: ["#9a8b6c", "#8c7f60", 0.2, 0.06, 0, "#7e9262", "#7e9262"],
  orchard: ["#637e45", "#80985a", 0, 0.46, 0, "#688449", "#6d5a48"], berries: ["#5d7b49", "#80985a", 0, 0.42, 0, "#61804c", "#6d5a48"], nursery: ["#65824d", "#7f9960", 0, 0.5, 0, "#698851", "#7b6a58"], firs: ["#416445", "#79975c", 0, 0.62, 0, "#446947", "#6d5a48"], coppice: ["#728d57", "#7b965e", 0, 0.7, 0, "#76935b", "#8a7a64"],
};
const summer: typeof spring = {
  other: spring.other,
  wheat: ["#cdb06a", "#bd9e58", 0.85, 1, 1, "#c6a75f", "#d2b06a"], barley: ["#d8c794", "#c9b57f", 0.7, 1, 1, "#cdb87e", "#e0cf9c"], rye: ["#cbb07c", "#b99e6a", 1.3, 1, 1, "#bfa56e", "#cdb27f"], oats: ["#c3b277", "#b3aa6c", 1, 1, 1, "#aaa866", "#d3c691"],
  maize: ["#506f3b", "#637e47", 2.3, 1, 1, "#56783f", "#b9a56c"], rape: ["#a69a58", "#8d8b4e", 1.3, 1, 2, "#8c8f50", "#b3a45f"], beet: ["#4e713f", "#62834c", 0.45, 1, 0, "#547b43", "#b4c691"], potato: ["#53723f", "#6d854e", 0.55, 1, 1, "#597a43", "#f1eef2"], bean: ["#617947", "#778a58", 1, 1, 1, "#67814d", "#8f9a58"],
  ley: ["#728d51", "#839f63", 0.3, 1, 1, "#7c9657", "#c98ab0"], meadow: ["#7a965a", "#8fa16b", 0.15, 1, 0, "#829d60", "#ecd040"], flowers: ["#98a45b", "#8b984c", 0.8, 1, 1, "#829258", "#e9d04a"], fallow: ["#b0a56c", "#94985a", 0.7, 1, 1, "#a19b5e", "#c4ae7c"], vegetable: ["#658454", "#7a9567", 0.35, 0.75, 0, "#6f8f60", "#d9dec7"], asparagus: ["#678451", "#7d945f", 1.3, 0.62, 0, "#729059", "#729059"],
  orchard: ["#556f3d", "#7c945a", 0, 0.52, 0, "#587440", "#6d5a48"], berries: ["#526f41", "#7c945a", 0, 0.45, 0, "#577544", "#6d5a48"], nursery: ["#5c7946", "#82975f", 0, 0.52, 0, "#607e4a", "#7b6a58"], firs: ["#3d5f3e", "#7c945a", 0, 0.62, 0, "#406341", "#6d5a48"], coppice: ["#66814e", "#7e935c", 0, 0.75, 0, "#6b8651", "#8a7a64"],
};
export const STUBBLE: Look = ["#cdb678", "#bfa669", 0.14, 1, 1, "#d3bd84", "#e2cd93", 1];
export const SEASONS: Record<Season, Dress> = {
  // A field that is harvested by July is barley like any other in May.
  spring: { ...spring, cut: spring.barley }, summer: { ...summer, cut: STUBBLE },
};
/** Meters between the rows of a crop, between the lanes that a tractor keeps free for spraying, and from the edge to where it turns. 0 is none. */
export const ROWS: Record<Kind, [rows: number, lanes: number, turn: number]> = {
  other: [0, 0, 0], wheat: [0, 24, 12], barley: [0, 24, 12], rye: [0, 24, 12], oats: [0, 24, 12], cut: [0, 0, 18], maize: [0.75, 0, 9], rape: [0, 24, 12], beet: [0.5, 24, 12], potato: [0.75, 24, 9], bean: [0.45, 24, 12], ley: [0, 0, 12], meadow: [0, 0, 12], flowers: [0, 0, 0], fallow: [0, 0, 0], vegetable: [0.6, 12, 6], asparagus: [2, 0, 6],
  orchard: [5, 0, 0], berries: [3, 0, 0], nursery: [1.8, 0, 0], firs: [1.5, 0, 0], coppice: [2.5, 0, 0],
};

const shared = /* glsl */ `
  uniform vec4 uGrow[${KINDS.length}];
  varying vec3 vPos; varying vec3 vUp; varying float vDist; flat varying int vKind; flat varying vec4 vOwn; varying float vHigh; varying float vAmong; flat varying float vWall;
`;
/** Close by, the surface of a crop sinks between its plants: to this share of its height, and only where the crop covers so much of the ground, from the first number on and all of it from the second. */
export const AMONG = 0.5, COVERS = [0.85, 0.97] as const;
/** \`aLook\` and \`aSlope\` are made in field-shapes.ts. Every field wins against the ground right under it, by a distance that grows with how far away it is. */
export const fieldVertex = /* glsl */ `
  attribute vec4 aLook, aSlope; uniform vec3 uFocus, uStanding;
  ${shared}
  void main() {
    float up = step(63.5, mod(aLook.x, 128.0)), way = (aLook.z * 256.0 + aLook.w) / 65535.0 * 3.14159265;
    vKind = int(mod(aLook.x, 64.0) + 0.5); vWall = step(127.5, aLook.x); vHigh = up;
    vOwn = vec4(mod(aLook.y, 128.0) / 127.0, cos(way), sin(way), step(127.5, aLook.y));
    vUp = vec3(aSlope.x, sqrt(max(0.0, 1.0 - dot(aSlope.xy, aSlope.xy))), aSlope.y);
    vPos = position; vAmong = 0.0;
    #ifdef CLOSE
    // Where plants stand one by one, the surface sinks between them. A crop that leaves bare ground between its rows never lifts it.
    if (uStanding.z > 0.0) vAmong = 1.0 - smoothstep(0.3 * uStanding.z, 0.95 * uStanding.z, distance(position.xz, uStanding.xy));
    float among = uStanding.z > 0.0 ? mix(${AMONG.toFixed(2)}, 1.0, smoothstep(0.6 * uStanding.z, uStanding.z, distance(position.xz, uStanding.xy))) : 1.0;
    vPos.y += up * max(0.05, among * uGrow[vKind].x * smoothstep(${COVERS.join(", ")}, uGrow[vKind].y) * (1.0 - smoothstep(0.7 * uFocus.z, uFocus.z, distance(position.xz, uFocus.xy))));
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

/** Flowers of a mixed strip: poppies, cornflowers, corn marigolds and daisies, by a number from 0 to 1. */
const blossoms = /* glsl */ `vec3 blossom(float which) { return which < 0.3 ? vec3(0.80, 0.19, 0.12) : which < 0.55 ? vec3(0.33, 0.40, 0.78) : which < 0.8 ? vec3(0.93, 0.76, 0.20) : vec3(0.94, 0.94, 0.90); }`;

/** Whether a crop is stubble. For grass and for trees the fourth number of `uGrow` says something else. */
const stubble = /* glsl */ `bool stubble(int kind, float bare) { return bare > 0.5 && (${STUBBLED.map((k) => `kind == ${k}`).join(" || ")}); }`;
export const fieldFragment = /* glsl */ `
  ${stubble}
  ${fog}
  ${lamplight}
  ${photo}
  ${sunlight}
  uniform vec3 uMain[${KINDS.length}], uOther[${KINDS.length}], uTop[${KINDS.length}], uRows[${KINDS.length}]; uniform float uTime, uStorm, uSway; uniform vec2 uBreeze; uniform sampler2D uEdges; uniform vec4 uEdgeMap;
  ${shared}
  ${blossoms}
  // Kept small first: far from the center a graphics card has too few digits left, and the spots become stripes.
  float dots(vec2 p) { return fract(sin(dot(mod(p, 977.0), vec2(12.9898, 78.233))) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dots(i), dots(i + vec2(1.0, 0.0)), f.x), mix(dots(i + vec2(0.0, 1.0)), dots(i + vec2(1.0, 1.0)), f.x), f.y); }
  /** How much of a pixel, \`px\` meters wide, lies on a line that is \`wide\` meters across and \`off\` meters away. */
  float line(float off, float wide, float px) { return 1.0 - smoothstep(max(0.0, wide - px) * 0.5, (wide + px) * 0.5, abs(off)); }
  /** The same for lines that come back every so many meters. */
  float lines(float at, float every, float wide, float px) { return mix(line((fract(at / every) - 0.5) * every, wide, px), wide / every, smoothstep(0.3, 0.8, px / every)); }
  /** Round spots, one in most squares of a grid that is \`every\` meters wide. The second number is which one it is. */
  vec2 spots(vec2 p, float every, float size, float share, float px) {
    vec2 i = floor(p / every); float own = dots(i + 3.0);
    vec2 off = (fract(p / every) - 0.5 - 0.5 * (vec2(dots(i), dots(i + 17.0)) - 0.5)) * every;
    return vec2(step(own, share) * (1.0 - smoothstep(size - px * 0.6, size + px * 0.6, length(off))), own / max(share, 0.001));
  }
  void main() {
    vec4 grow = uGrow[vKind]; vec3 rows = uRows[vKind];
    vec2 at = vPos.xz, along = vOwn.yz, bent = mat2(0.8, 0.6, -0.6, 0.8) * at;
    float across = dot(at, vec2(-along.y, along.x)), down = dot(at, along), px = max(fwidth(across), 0.001), span = max(length(dFdx(at)), length(dFdy(at))), near = 1.0 - smoothstep(0.15, 0.7, span), mid = 1.0 - smoothstep(1.2, 4.0, span);
    float edge = texture2D(uEdges, (at - uEdgeMap.xy) / uEdgeMap.zw).r * ${(INSIDE).toFixed(1)}, broad = soft(at / 43.0 + vOwn.x * 90.0) * 0.6 + soft(at / 13.0) * 0.4;
    // Near its edge a field is worked along that edge. Everywhere else it is worked along its rows.
    bool turns = edge < rows.z;
    float lie = turns ? edge : across, wide = turns ? span : px;
    bool woody = vKind >= ${KIND.orchard} && vKind <= ${KIND.coppice}, cut = stubble(vKind, grow.w);
    vec3 soil = mix(vec3(0.53, 0.44, 0.34), vec3(0.63, 0.54, 0.42), soft(at / 27.0));
    vec3 c = woody ? mix(uOther[vKind], uOther[vKind] * 0.9, broad) : mix(uMain[vKind], uOther[vKind], broad);
    c *= 0.94 + 0.12 * vOwn.x;
    // Leaves, ears and clods, only where a pixel is small enough to show them. The spots are bent, or they would lie in a grid.
    if (near > 0.0) bent += 0.22 * vec2(soft(at * 2.3 + 5.0), soft(at.yx * 1.9 + 11.0));
    c *= 1.0 + 0.36 * near * (0.45 * soft(bent * 5.0) + 0.55 * soft(bent * 14.0) - 0.5) + 0.09 * (soft(at / 2.6) - 0.5);
    // Every pass of the drill or the mower leaves its own shade, and thin streaks run along with it.
    if (rows.z > 0.0 && !woody) c *= 1.0 + mid * (0.07 * (dots(vec2(floor(lie / 3.0), vOwn.x * 50.0 + (turns ? 7.0 : 0.0))) - 0.5) + 0.07 * (soft(vec2(lie / 0.9, (turns ? 0.0 : down) / 60.0 + vOwn.x * 9.0)) - 0.5));
    if (vWall < 0.5) {
      if (rows.x > 0.0) {
        float leaves = lines(lie + 0.12 * near * (soft(at * 1.7) - 0.5) * min(1.0, rows.x), rows.x, rows.x * min(1.0, grow.y * 0.98), wide);
        if (woody) {
          // The shade of the trees lies on the grass. Under them it is trodden and bare.
          c = mix(c, mix(soil, c, 0.45), 0.5 * lines(across, rows.x, rows.x * 0.2, px));
          c = mix(c, uMain[vKind] * (0.72 + 0.4 * soft(at * 1.1)), 0.86 * leaves * (0.55 + 0.45 * smoothstep(0.35, 0.65, soft(vec2(across / rows.x, down / 1.6)))) * smoothstep(2.0, 4.0, edge));
        } else {
          // Ridges catch the light on one side.
          float ridge = (turns ? 0.0 : dot(vec2(-along.y, along.x), uSun.xz)) * (fract(lie / rows.x) < 0.5 ? -1.0 : 1.0) * (1.0 - smoothstep(0.1, 0.35, wide / rows.x));
          soil *= (1.0 + 0.3 * ridge) * (1.0 + 0.3 * near * (soft(at * 9.0) - 0.5));
          // Where the leaves of two rows meet, it is darker between them.
          c = mix(mix(soil, c * 0.55, smoothstep(0.7, 1.0, grow.y)), c * (1.0 + 0.12 * ridge), grow.y > 0.98 ? lines(lie, rows.x, rows.x * 0.62, wide) * 0.8 + 0.2 : leaves);
          // Among single plants there is earth in their shade, with fallen leaves.
          c = mix(c, mix(soil * (0.92 - 0.42 * smoothstep(0.3, 1.0, grow.y)), uMain[vKind] * 0.55, 0.55 * lines(lie, rows.x, rows.x * 0.4, wide) + 0.25 * soft(bent * 9.0)), vAmong * 0.92);
          c = mix(c, soil, 0.7 * line(edge - rows.z, 0.5, span) * mid);
        }
      }
      // Seen from above, a grain field up close is ears beside ears over dark gaps.
      if (vKind >= ${KIND.wheat} && vKind <= ${KIND.oats} && near > 0.0) { vec2 e = spots(mat2(0.6, 0.8, -0.8, 0.6) * at * vec2(1.0, 0.55), 0.05, 0.014, 0.62, span); c = mix(c, mix(c * 0.76, uTop[vKind] * 1.06, e.x), near * vAmong * 0.75 * smoothstep(0.35, 0.7, grow.x)); }
      if (rows.y > 0.0) {
        // Two wheels, along the rows and once around the field.
        float lane = rows.y * 0.5, wheels = turns || edge < lane - 1.2 ? 0.0 : lines(across + 0.95, rows.y, 0.5, px) + lines(across - 0.95, rows.y, 0.5, px);
        wheels = max(wheels, line(edge - lane + 0.95, 0.5, span) + line(edge - lane - 0.95, 0.5, span));
        c = mix(c, mix(soil, c * 0.6, 0.42), min(1.0, wheels) * mix(0.94, 0.42, smoothstep(0.1, 1.2, span)));
      }
      if (cut) {
        // Stubble in fine rows, and the straw behind the combine: still lying in swaths, or baled already.
        c = mix(c, soil, 0.32 * (1.0 - lines(lie, 0.15, 0.08, wide)) + 0.1 * broad);
        c *= 1.0 + 0.05 * mid * (mod(floor(lie / 9.0), 2.0) * 2.0 - 1.0);
        float swath = lines(lie + 0.5 * (soft(vec2(down / 3.0, lie / 9.0)) - 0.5), 9.0, 1.7, wide);
        c = mix(c, uTop[vKind] * (0.86 + 0.3 * near * soft(at * vec2(7.0, 9.0)) + 0.08), swath * (vOwn.w > 0.5 ? 0.2 : 0.88));
        c = mix(c, c * 0.66, (vOwn.w > 0.5 ? 0.0 : 0.6) * near * line((fract(lie / 9.0) - 0.5) * 9.0 - 0.95 * sign(uSun.x + 0.01), 0.35, wide));
      }
      // Some meadows were just mown, in swaths. In others flowers come up in patches.
      if (vKind == ${KIND.meadow} || vKind == ${KIND.ley}) {
        if (vOwn.x > 0.62 && grow.w < 0.5) c = mix(c, vec3(0.67, 0.69, 0.43), 0.34) * (0.95 + 0.1 * lines(lie + 0.7 * (soft(vec2(lie / 7.0, down / 9.0)) - 0.5), 4.5, 1.6, wide));
        else { float patches = smoothstep(0.42, 0.75, soft(at / 9.0) * 0.6 + soft(at / 3.1) * 0.4) * clamp(grow.z, 0.0, 1.0); vec2 s = spots(at, 0.28, 0.035, 0.75, span); c = mix(c, uTop[vKind], patches * mix(0.13, s.x * 0.95, near)); }
      }
      if (vKind == ${KIND.flowers}) {
        // Each color keeps to its own drifts, as seed mixes do.
        float drift = soft(at / 7.0 + vOwn.x * 40.0), thick = smoothstep(0.25, 0.7, soft(at / 4.0)) * (0.35 + 0.65 * grow.x) * clamp(grow.z, 0.0, 1.0);
        vec2 s = spots(at, 0.24, 0.045, 0.8, span), t = spots(at + 5.3, 0.31, 0.04, 0.7, span);
        c = mix(c, blossom(fract(drift * 1.6 + 0.35 * s.y)), thick * mix(0.2, s.x, near)); c = mix(c, blossom(fract(drift * 1.6 + 0.4 + 0.3 * t.y)), thick * t.x * near);
      }
      // Land that rests grows in tufts, with bare and brown spots.
      if (vKind == ${KIND.fallow}) { float tufts = soft(at / 1.7) * 0.5 + soft(at / 5.3) * 0.5; c = mix(c * 0.92, mix(c, uTop[vKind], 0.42), smoothstep(0.2, 0.8, tufts)); }
      // Heavy ears lie down here and there after a storm.
      if (vKind >= ${KIND.wheat} && vKind <= ${KIND.oats}) { float down2 = smoothstep(0.69, 0.76, soft(at / 21.0 + vOwn.x * 31.0) * 0.72 + soft(at / 6.0) * 0.28) * smoothstep(0.6, 0.8, grow.x) * step(0.5, grow.z) * step(8.0, edge); c = mix(c, c * (0.93 + 0.17 * soft(vec2(down / 2.2, across / 0.5) + 4.0 * soft(at / 5.0))), down2 * mid); }
      // Grass and weeds along the edge.
      if (!woody && grow.x < 0.35) c = mix(c, mix(vec3(0.46, 0.55, 0.30), vec3(0.60, 0.58, 0.38), soft(at / 1.3)), 0.75 * (1.0 - smoothstep(0.7, 1.5, edge + 0.9 * (soft(at / 2.1) - 0.5))) * mid);
      // Wind runs over tall grain.
      c *= 1.0 + 0.055 * min(uSway, 1.7) * smoothstep(0.25, 0.7, grow.x) * (1.0 - smoothstep(350.0, 1400.0, vDist)) * sin(dot(at, uBreeze) + 2.6 * soft(at / 19.0) - uTime * 1.5);
    } else {
      if (grow.y < 0.98) discard;
      vec3 face = normalize(cross(dFdx(vPos), dFdy(vPos)));
      float run = dot(at, normalize(vec2(face.z, -face.x) + 1e-5)), stalk = soft(vec2(run * 16.0, vHigh * 2.5)), top = 0.8 + 0.2 * dots(vec2(floor(run * 11.0), vOwn.x));
      if (vHigh > mix(1.0, top, near)) discard;
      // Stalks below, ears or flowers above, and big leaves all the way up in maize.
      float ears = smoothstep(0.72, 0.86, vHigh + 0.12 * (stalk - 0.5)) * step(0.5, grow.z);
      vec3 side = mix(c * (0.5 + 0.5 * vHigh), mix(c, uTop[vKind], 0.6) * 1.04, ears);
      if (vKind == ${KIND.maize}) side = c * (0.42 + 0.5 * vHigh) * (0.7 + 0.65 * soft(vec2(run * 4.0 + 2.0 * sin(vHigh * 9.0), vHigh * 9.0)));
      if (vKind == ${KIND.rape} && grow.z < 1.5) side = mix(vec3(0.36, 0.50, 0.24) * (0.6 + 0.5 * vHigh), c, smoothstep(0.5, 0.7, vHigh + 0.2 * (stalk - 0.5)));
      c = mix(c * (0.62 + 0.38 * vHigh), side * (0.8 + 0.42 * stalk), 0.35 + 0.65 * near);
    }
    #ifdef PHOTO
    // The photo adds what is real in this field: wet spots, tracks and thin places.
    c *= mix(1.0, clamp(dot(fromAbove(at), vec3(0.8)), 0.72, 1.25), 0.32 * uPhoto);
    #endif
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.8);
    vec3 n = normalize(vUp);
    c *= mix(1.0, clamp(dot(n, uSun) / uSun.y, 0.45, 1.4), 0.55 * (1.0 - uStorm * 0.6));
    c = onGround(c, vPos, unblocked(vPos, n, vDist), uStorm, lamplight(vPos));
    gl_FragColor = vec4(haze(c, vDist), 1.0);
  }
`;

/** For plants, which look up once each how dark it is where they stand. */
const around = /* glsl */ `
  uniform vec3 uGround, uBeam; uniform float uDark;
  ${skylight}
  ${cloudShade}
  vec4 lightAtRoot(vec3 p) {
    lookAround(p, p, 0.0);
    float sun = pastClouds(p);
    return vec4(grounded(sun), sun);
  }
`;

/** Single plants close by, made in field-plants.ts. They bend in the wind, and shrink away at the edge of the circle they stand in. */
export const plantVertex = /* glsl */ `
  ${around}
  ${stubble}
  attribute float aPart; attribute vec2 aOn; attribute vec4 aAt; attribute vec3 aOwn; uniform vec4 uGrow[${KINDS.length}]; uniform vec3 uStanding; uniform float uTime, uSway; uniform vec2 uBreeze;
  varying vec4 vAround; varying vec3 vPos; varying float vDist; varying float vUp; varying vec2 vOn; flat varying int vPart; flat varying int vKind; flat varying float vSeed;
  void main() {
    vAround = lightAtRoot(aAt.xyz);
    vKind = int(aOwn.x + 0.5); vPart = int(aPart + 0.5); vSeed = aOwn.z; vOn = aOn;
    float which = fract(aPart); vUp = position.y;
    vec4 grow = uGrow[vKind];
    // Right in front of the camera they duck, so that nobody looks through a single leaf.
    float duck = mix(1.0, 0.3 + 0.7 * smoothstep(0.8, 3.4, distance(aAt.xz, cameraPosition.xz)), 1.0 - smoothstep(1.0, 4.0, cameraPosition.y - aAt.y - grow.x));
    float tall = duck * grow.x * aOwn.y * (1.0 - smoothstep(0.85 * uStanding.z, uStanding.z, distance(aAt.xz, uStanding.xy))), wide = stubble(vKind, grow.w) ? 1.0 : min(max(tall, 0.16), 0.35 + 0.65 * tall), c = cos(aAt.w), s = sin(aAt.w);
    vec3 p = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c) * vec3(wide, tall, wide);
    // Ears, flowers and pods only when this crop carries them.
    bool shown = vPart < 2 || (vPart == 4 ? grow.z > 0.5 && grow.z < 1.5 : vPart == 5 ? grow.z > 1.5 || (vKind == ${KIND.bean} && grow.z > 0.5) : grow.z > 0.5);
    if (vPart == 4 && vKind != ${KIND.rape} && vKind != ${KIND.flowers}) shown = shown && fract(vSeed * 5.3 + which * 9.25) < (vKind == ${KIND.fallow} ? 0.22 : 0.3);
    if (vPart == 4) vSeed = fract(vSeed + which * 6.1);
    if (!shown) p = vec3(0.0);
    p.xz += position.y * position.y * tall * 0.07 * (uSway * vec2(sin(uTime * 1.7 + aAt.x * 0.31 + aAt.z * 0.19 + vSeed * 2.0), 0.6 * sin(uTime * 1.3 + aAt.z * 0.37)) + uBreeze * 9.0 * max(0.0, uSway - 1.0));
    vPos = aAt.xyz + p;
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }
`;
export const plantFragment = /* glsl */ `
  ${fog}
  ${shadedPaint}
  uniform vec3 uLeaf[${KINDS.length}], uTop[${KINDS.length}]; uniform vec4 uGrow[${KINDS.length}]; uniform float uStorm;
  varying vec4 vAround; varying vec3 vPos; varying float vDist; varying float vUp; varying vec2 vOn; flat varying int vPart; flat varying int vKind; flat varying float vSeed;
  ${blossoms}
  void main() {
    vec3 leaf = uLeaf[vKind], top = uTop[vKind], c = leaf * (0.88 + 0.24 * vSeed), n = normalize(cross(dFdx(vPos), dFdy(vPos)));
    float close = 1.0 - smoothstep(5.0, 16.0, vDist), across = abs(vOn.x);
    if (vPart == 0) {
      // A light rib runs down the middle of broad leaves, with veins to both sides.
      if (vKind == ${KIND.maize} || vKind == ${KIND.beet} || vKind == ${KIND.vegetable}) c = mix(c * (1.0 + 0.10 * close * sin(vOn.y * 46.0 + across * 7.0)), leaf * 1.45 + 0.08, close * (1.0 - smoothstep(0.08, 0.2, across)) * 0.75);
      else c *= 1.0 + 0.14 * close * (1.0 - smoothstep(0.0, 0.3, across));
    } else if (vPart == 1) c *= 0.92;
    else if (vPart == 2) {
      // Grains sit in two rows, one above the other.
      float grain = fract(vOn.y * 8.0 + across * 0.9);
      if (close > 0.3 && across > 0.72 + 0.28 * sin(grain * 3.1416)) discard;
      c = top * (0.9 + 0.2 * vSeed) * mix(1.0, 0.74 + 0.36 * sin(grain * 3.1416) + 0.1 * across, close);
    } else if (vPart == 3) c = top * 1.12;
    else if (vPart == 4) {
      float r = length(vOn), a = atan(vOn.y, vOn.x), petals = vKind == ${KIND.rape} ? 4.0 : vKind == ${KIND.potato} ? 5.0 : vSeed < 0.3 ? 4.0 : 11.0;
      if (r > mix(0.9, 0.7 + 0.3 * abs(cos(a * petals * 0.5)), close)) discard;
      c = vKind == ${KIND.flowers} || vKind == ${KIND.fallow} ? blossom(vSeed) : top;
      vec3 heart = vKind == ${KIND.flowers} && vSeed < 0.3 ? vec3(0.12, 0.10, 0.10) : vKind == ${KIND.rape} ? vec3(0.72, 0.68, 0.18) : vKind == ${KIND.bean} ? vec3(0.16, 0.13, 0.14) : vec3(0.90, 0.68, 0.18);
      c = mix(c * (0.86 + 0.16 * r), heart, 1.0 - smoothstep(0.2, 0.3, r));
      n = vec3(0.0, 1.0, 0.0);
    } else if (vPart == 5) c = vKind == ${KIND.bean} ? leaf * 0.9 : top * (0.9 + 0.2 * vSeed);
    else if (vPart == 6) c = top * (0.8 + 0.2 * vSeed);
    else c = mix(leaf * 1.12, vec3(0.42, 0.31, 0.19), smoothstep(0.8, 0.95, vOn.y));
    // Darker near the ground, where little light arrives. Thin leaves let some of the sun through.
    float lit = abs(dot(n, uSun));
    c *= (0.42 + 0.64 * smoothstep(0.0, 0.8, vUp)) * (0.80 + 0.36 * lit * (1.0 - 0.5 * uStorm));
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.7 * smoothstep(0.4, 1.0, vUp));
    cloudTook = 1.0 - vAround.a;
    gl_FragColor = vec4(haze(inShade(c, vAround.a, uStorm) * uGround * vAround.rgb, vDist), 1.0);
  }
`;

/** Trees, bushes and bales, made in field-things.ts. */
export const thingVertex = /* glsl */ `
  ${around}
  attribute float aPart; attribute vec4 aAt, aOwn; uniform float uTime; uniform vec3 uSun;
  varying vec4 vAround; varying vec3 vPos; varying vec3 vNormal2; varying vec3 vIn; varying float vDist; flat varying int vPart; flat varying int vKind; flat varying float vSeed;
  void main() {
    vAround = lightAtRoot(aAt.xyz);
    vKind = int(aOwn.x + 0.5); vPart = int(aPart + 0.5); vSeed = aOwn.y; vIn = position;
    float c = cos(aAt.w), s = sin(aAt.w);
    vec3 p = position * vec3(aOwn.w, aOwn.z, aOwn.w);
    p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
    vNormal2 = vec3(normal.x * c - normal.z * s, normal.y, normal.x * s + normal.z * c);
    if (vPart == 0) p.xz += 0.02 * aOwn.z * position.y * vec2(sin(uTime * 1.4 + aAt.x * 0.3 + vSeed * 6.0), 0.6 * sin(uTime * 1.1 + aAt.z * 0.4));
    if (vPart == 3) { p.xz -= uSun.xz / max(uSun.y, 0.35) * aOwn.z * 0.45; p.y += 0.07; }
    vPos = aAt.xyz + p;
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
    // The shadow lies on the ground without flickering into it.
    if (vPart == 3) { vec4 front = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.5, (0.25 + 0.013 * vDist) / max(1.0, vDist))), 1.0); if (front.w > 0.0) gl_Position.z = front.z / front.w * gl_Position.w; }
  }
`;
export const thingFragment = /* glsl */ `
  ${fog}
  ${shadedPaint}
  uniform vec3 uLeaf[${KINDS.length}], uTop[${KINDS.length}], uOther[${KINDS.length}]; uniform vec4 uGrow[${KINDS.length}]; uniform float uStorm;
  varying vec4 vAround; varying vec3 vPos; varying vec3 vNormal2; varying vec3 vIn; varying float vDist; flat varying int vPart; flat varying int vKind; flat varying float vSeed;
  float dots(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float soft(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(dots(i), dots(i + vec3(1, 0, 0)), f.x), mix(dots(i + vec3(0, 1, 0)), dots(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(dots(i + vec3(0, 0, 1)), dots(i + vec3(1, 0, 1)), f.x), mix(dots(i + vec3(0, 1, 1)), dots(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  void main() {
    vec3 n = normalize(vNormal2), c;
    float near = 1.0 - smoothstep(60.0, 260.0, vDist), light = 0.62 + 0.5 * max(0.0, dot(n, uSun)) * (1.0 - 0.6 * uStorm) + 0.12 * n.y;
    // Leaves are counted from the foot of their own tree, for the same reason.
    vec3 leafy = vIn * 3.0 + vSeed * 40.0; leafy += 0.12 * sin(leafy.yzx * 7.0);
    // Up close the edge of a crown is made of leaves, not of a ball.
    if (vPart == 0 && vDist < 90.0 && abs(dot(n, normalize(cameraPosition - vPos))) < (0.4 * soft(leafy * 6.0) + 0.42 * soft(leafy * 23.0)) * (1.0 - vDist / 90.0)) discard;
    // Without leaves a crown is a haze of twigs, and so is its shade.
    if (vKind != ${CUT} && (vPart == 0 || vPart == 3) && dots(floor(vPart == 0 ? vIn * 26.0 : vPos * 9.0)) < 0.78 * uGrow[vKind].w) discard;
    if (vPart == 0) c = uLeaf[vKind] * (0.86 + 0.28 * vSeed) * (1.0 + 0.7 * near * (0.6 * soft(leafy * 4.5) + 0.4 * soft(leafy * 13.0) - 0.5)) * (1.0 + 0.75 * (1.0 - smoothstep(8.0, 40.0, vDist)) * (soft(leafy * 34.0) - 0.5)) * (0.72 + 0.42 * smoothstep(0.1, 0.9, vIn.y));
    else if (vPart == 1) c = uTop[vKind];
    else if (vPart == 2) {
      // Straw is wound around the bale, so its ends show a spiral.
      float r = length(vec2(vIn.x, vIn.y - 0.5)), end = step(0.7, abs(dot(normalize(vIn - vec3(0.0, 0.5, 0.0)), vec3(0.0, 0.0, 1.0)))) * step(0.42, abs(vIn.z));
      c = uTop[vKind] * (0.86 + 0.2 * vSeed) * mix(1.0, end > 0.5 ? 0.76 + 0.3 * abs(sin(r * 62.0 + atan(vIn.y - 0.5, vIn.x))) : 0.82 + 0.3 * soft(vec3(vIn.z * 60.0, vIn.y * 5.0, vIn.x * 5.0)), near);
      light = 0.58 + 0.55 * max(0.0, dot(n, uSun)) + 0.16 * n.y;
    } else {
      // Sun falls through the leaves at the edge of a tree's shade.
      if (vKind != ${CUT} && length(vIn.xz) > 0.24 + 0.24 * soft(vec3(vPos.xz * 2.6, vSeed * 9.0))) discard;
      c = (vKind == ${CUT} ? uLeaf[vKind] : uOther[vKind]) * mix(0.64, 0.9, uStorm); light = 1.0;
    }
    c = mix(c * light, vec3(0.90, 0.92, 0.95), uSnow * 0.8 * smoothstep(0.1, 0.7, n.y));
    cloudTook = 1.0 - vAround.a;
    gl_FragColor = vec4(haze(inShade(c, vAround.a, uStorm) * uGround * vAround.rgb, vDist), 1.0);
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
