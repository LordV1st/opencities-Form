import { FLOORS } from "./floors/kinds.mjs";
import { FLOOR_FAR, FLOOR_PIXEL, LEAFY } from "./floors.ts";
import { LAID, PATTERN } from "./paving.ts";

/** The number of a scan and how many meters wide it is, as `scanAt` wants them. */
export const scanOf = (name: keyof typeof FLOORS) => `vec2(${Object.keys(FLOORS).indexOf(name)}.0, ${FLOORS[name].toFixed(2)})`;

/** Numbers that look like chance for every spot, and soft clouds made of them. */
export const clouds = /* glsl */ `
  float speck(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(speck(i), speck(i + vec2(1.0, 0.0)), f.x), mix(speck(i + vec2(0.0, 1.0)), speck(i + 1.0), f.x), f.y); }`;

/** How much of the ground that is drawn from scans shows so many meters away. */
export const floorFade = /* glsl */ `
  float floorFade(float d) { return 1.0 - smoothstep(${(FLOOR_FAR * 0.55).toFixed(1)}, ${FLOOR_FAR.toFixed(1)}, d); }`;

/** What a scan of real ground looks like at a spot of its picture. Half is as bright as the ground around it. */
export const scans = /* glsl */ `
  uniform float uFloorOn; uniform mediump sampler2DArray uFloorDetail;
  vec3 scanAt(vec3 spot, vec2 dx, vec2 dy) { return 2.0 * textureGrad(uFloorDetail, spot, dx, dy).rgb; }
  /** Wet gravel, in a bed or at a shore. Water brings out its pattern. */
  vec3 pebbles(vec2 at, vec2 dx, vec2 dy) { const vec2 scan = ${scanOf("gravel")}; vec3 light = scanAt(vec3(at / scan.y, scan.x), dx / scan.y, dy / scan.y); return light * light; }`;

/** Ground without a pattern changes in patches to the same scan, turned and smaller, or people would see how it repeats. Goes after `clouds`. */
export const patches = /* glsl */ `
  const vec2 TURNED = vec2(0.545, 0.839); const float SMALLER = 0.83;
  float patchAt(vec2 at, vec2 scan, float ragged) { return smoothstep(0.38, 0.62, cloud(at * 0.55 + scan.x * 17.0) + 0.2 * ragged); }`;

/** `underfoot` draws the ground right around someone from scans of real ground. `at` is the spot, `c` the photo with its streets so far, and `n` which way the ground faces. */
export const floorShader = /* glsl */ `
  #ifdef SHARP_GROUND
  ${scans}
  uniform float uFloorGreen; uniform float uFloorWide; uniform vec4 uFloorBox; uniform sampler2D uFloor; uniform mediump sampler2DArray uFloorShape;
  ${clouds}
  ${patches}
  ${floorFade}
  /** Above 1 for what is green in a photo, and below it for what is paved or bare. */
  float greenOf(vec3 c) { return c.g / (0.5 * (c.r + c.b) + 0.01); }
  /** One scan at this spot, turned as way says: its light and dark, and which way its little bumps face. How fast the spot changes from pixel to pixel comes along, so no line shows where one scan ends and the next begins. */
  void scanned(vec2 at, vec2 dx, vec2 dy, vec2 way, vec2 scan, float close, out vec3 light, out vec2 slope) {
    mat2 turned = mat2(way.x, -way.y, way.y, way.x) / scan.y; vec3 spot = vec3(turned * at, scan.x); dx = turned * dx; dy = turned * dy;
    light = scanAt(spot, dx, dy); slope = vec2(0.0);
    if (close > 0.0) { vec2 s = (textureGrad(uFloorShape, spot, dx, dy).rg * 2.0 - 1.0) * close; slope = vec2(way.x * s.x + way.y * s.y, way.y * s.x - way.x * s.y); }
  }
  /** How much of the ground at this spot is drawn here, and how much of it is a street or a sidewalk, where lamps shine after dark. */
  vec2 floorHere = vec2(0.0);
  /** How much of it gets wet so that it shows: all but lawns. */
  float floorWet = 0.0;
  vec3 underfoot(vec2 at, vec3 c, float d, inout vec3 n) {
    vec2 inside = min(at - uFloorBox.xy, uFloorBox.zw - at);
    float near = uFloorOn * smoothstep(0.0, 7.0, min(inside.x, inside.y)) * floorFade(d);
    vec2 dx = dFdx(at), dy = dFdy(at);
    float across = max(length(dx), length(dy));
    if (near < 0.004) return c;
    vec3 m = texture2D(uFloor, at / uFloorWide).rgb;
    // Edges are sharper than the picture they come from, but never finer than a pixel on the screen.
    float soft = clamp(0.12 * across / ${FLOOR_PIXEL.toFixed(3)}, 0.08, 0.5);
    vec2 firm = smoothstep(0.5 - soft, 0.5 + soft, m.rg);
    // The photo without its smallest spots.
    vec4 seen = textureLod(uSharp0, at / uSharpWide[0], 2.6);
    vec2 edge = min(at - uSharpBox[0].xy, uSharpBox[0].zw - at);
    vec3 wide = min(edge.x, edge.y) > 1.0 && seen.a > 0.9 ? seen.rgb : c;
    float gravel = min(firm.r, firm.g), asphalt = firm.r - gravel, stones = firm.g - gravel, open = 1.0 - gravel - asphalt - stones, ragged = cloud(at * 7.0) - 0.5;
    // A little blue means plants, but the edges of curbs and of white paint have some too, and there it comes with red and green.
    // Plants show in infrared light, even in the shade. Without such a photo, the color has to tell.
    float green = greenOf(wide), lawn = uFloorGreen > 0.5 ? smoothstep(0.3, 0.7, max(0.0, m.b - 0.63 * m.g - 0.37 * min(m.r, m.g)) * ${(255 / LEAFY).toFixed(2)} / max(1.0 - max(m.r, m.g), 0.15) + 0.5 * ragged) : smoothstep(1.0, 1.06, green + 0.05 * ragged);
    if (uFloorGreen < 0.5) { float over = stones * smoothstep(1.04, 1.1, green); stones -= over; open += over; }
    float grass = open * lawn, bare = open - grass;
    // How stones are laid is a number, so it is read without mixing it with the one beside it.
    float laid = floor(texelFetch(uFloor, ivec2(mod(at, uFloorWide) / ${FLOOR_PIXEL.toFixed(3)}), 0).a * 255.0 + 0.5), turn = mod(laid, ${PATTERN}.0) * ${(Math.PI / LAID).toFixed(6)}, setts = step(${PATTERN - 0.5}, laid);
    vec2 way = vec2(cos(turn), sin(turn)), slope = vec2(0.0);
    // Every spot shows one scan, the one there is most of. Its number, and how wide it is.
    vec2 scan = stones > 0.5 ? (setts > 0.5 ? ${scanOf("setts")} : ${scanOf("stones")}) : grass > max(gravel, asphalt + bare) ? ${scanOf("grass")} : gravel > asphalt + bare ? ${scanOf("gravel")} : ${scanOf("asphalt")};
    // Farther away, a pixel is as wide as many stones. Light and dark alone show the shape there.
    float close = 1.0 - smoothstep(0.03, 0.06, across);
    // One patch goes over softly into the other, grain by grain, because each catches the sun a little differently.
    float other = stones > 0.5 ? 0.0 : patchAt(at, scan, ragged);
    if (stones <= 0.5) way = vec2(1.0, 0.0);
    vec3 light = vec3(1.0);
    if (other < 1.0) scanned(at, dx, dy, way, scan, close, light, slope);
    if (other > 0.0) {
      vec3 second; vec2 leaning; scanned(at, dx, dy, TURNED, scan * vec2(1.0, SMALLER), close, second, leaning);
      if (other < 1.0) other = clamp(other + 3.0 * (second.g - light.g) * other * (1.0 - other), 0.0, 1.0);
      light = mix(light, second, other); slope = mix(slope, leaning, other);
    }
    // The photo is from a March noon with long shadows. The map draws its own, so they are taken back here. Shade is dark, and blue from the sky, but what little color it has there is mostly noise.
    vec3 own = mix(c, wide, 0.5);
    float bright = max(dot(own, vec3(0.3, 0.59, 0.11)), 0.05), cool = own.b / max(own.r, 0.05), shade = max(stones + gravel, smoothstep(0.70, 0.86, cool)) * (1.0 - smoothstep(0.27, 0.47, bright));
    vec3 ground = mix(mix(own, vec3(bright) * vec3(1.06, 1.0, 0.91), mix(0.35, 1.0, smoothstep(0.86, 1.0, cool))), vec3(0.51, 0.48, 0.44) * (0.9 + 0.1 * bright / 0.35), shade);
    // Thin shadows and dark cars stand out from the ground around them, which shows what lies there. Soil is dark too, but never blue.
    vec3 around = seen.a > 0.9 ? textureLod(uSharp0, at / uSharpWide[0], 5.0).rgb : wide;
    ground = mix(ground, mix(around, vec3(dot(around, vec3(0.3, 0.59, 0.11))) * vec3(1.05, 1.0, 0.92), 0.6), 0.85 * smoothstep(0.02, 0.16, dot(around, vec3(0.3, 0.59, 0.11)) - bright) * smoothstep(0.66, 0.78, cool));
    // The photo is bright and creamy, which looks like sand up close.
    float glare = dot(ground, vec3(0.3, 0.59, 0.11));
    ground = mix(ground, vec3(glare) * vec3(1.025, 1.0, 0.955), 0.42) * (1.0 - 0.24 * smoothstep(0.45, 0.85, glare));
    // A lawn has one green in the sun and in the shade, a little fresher than in March, like the leaves on the trees.
    if (grass > 0.004) {
    vec3 turf = mix(own, vec3(0.36, 0.40, 0.245), 0.35 + 0.65 * (1.0 - smoothstep(0.22, 0.36, bright))) * vec3(0.92, 1.0, 0.84);
    // Thicker and thinner patches, some a little dry, or it would be a carpet.
    float tufts = cloud(at * 3.1), dry = smoothstep(0.52, 0.85, cloud(at * 0.37 + 5.0) * 0.6 + tufts * 0.4);
    turf = mix(turf, vec3(dot(turf, vec3(0.3, 0.59, 0.11))) * vec3(1.16, 1.06, 0.66), 0.55 * dry) * (0.80 + 0.26 * cloud(at * 0.9) + 0.24 * tufts);
    ground = mix(ground, turf, grass);
    }
    own = ground;
    // On a road the photo shows parked cars and shadows of trees, so it only gives a hint of its color.
    own = mix(own, mix(vec3(0.49, 0.487, 0.485), wide, 0.25), asphalt);
    own *= light;
    float chalk = smoothstep(0.72, 0.9, m.b), curb = smoothstep(0.38, 0.55, m.b) * (1.0 - chalk), along = fract(dot(at, way));
    own = mix(own, vec3(0.66, 0.655, 0.635) * (0.4 + 0.6 * light) * (1.0 - 0.35 * (1.0 - smoothstep(0.008, 0.02 + soft * 0.1, along))), curb);
    own = mix(own, vec3(0.90, 0.895, 0.875) * (0.55 + 0.45 * light), chalk * (chalk > 0.004 ? 0.80 + 0.2 * smoothstep(0.25, 0.6, cloud(at * 9.0)) : 1.0));
    floorHere = vec2(near, max(asphalt, 0.8 * stones)); floorWet = (1.0 - grass) * (bare > 0.5 ? 0.85 : 1.0);
    n = normalize(n + near * (1.0 - 0.6 * chalk) * vec3(slope.x, 0.0, slope.y));
    return mix(c, own, near);
  }
  #endif
`;
