import { PHOTO_ATLAS_GRID, PHOTO_PAD, PHOTO_SIZE } from "./scenery-format.mjs";
import { clouds, floorShader } from "./floor-shader.ts";
import { puddleShader } from "./puddle-shader.ts";
import { stoneOf, stones } from "./laid-shader.ts";
import { heaven } from "./heaven-shader.ts";
import { lamplight } from "./lamplight.ts";
import { sharpShader } from "./sharp-shader.ts";
import { CLOUD_SPAN, dome } from "./sky.ts";
import { shadedPaint, skylight } from "./skylight-shader.ts";

/** Late afternoon light, shared by every city. */
export const LIGHT = { sky: "#4a80b4", mid: "#9dbfd6", horizon: "#ecdcc6", storm: "#a3abb4", water: "#3d6278", sand: "#e0d3b5" };
/** Where the sun is: east, up, south. Shadows on the ground use the same direction. */
export const SUN = [-0.62, 0.6, 0.5] as const;

export type Look = { walls: string[]; roofs: string[]; ground: string; road: string; green: string; /** The country beyond an inland map's edge. */ wild?: string; /** Colors of pitched tile roofs, where small buildings usually have them. */ tiles?: string[]; /** Pines and firs instead of trees with round crowns. */ conifers?: boolean; /** Country roads: no sidewalks, crossings, street lamps or traffic lights. */ country?: boolean; /** How common glass fronts are, where 1 is typical and 0.5 is half as many. */ glass?: number; /** How much of the aerial photo shows on streets and roofs, where 1 is all of it. In narrow streets a photo mostly shows leaning buildings. Parks always show it. */ photo?: number; /** Above this many meters over the map's zero, the ground shows all of the photo. For a mountain beside a town whose photo is from a satellite, too coarse for its streets. */ open?: number; /** The color of bare cliffs in high mountains, where snow in the photo stays white on them. Without it, cliffs are pale granite. */ rock?: string; /** How far the air is clear in a park, or in a city in the mountains, in meters, where 11,000 is typical. Thin mountain air is clearer. */ clear?: number; /** The far edge of the country around a park fades into the sky, for a map seen from high up in clear air. */ fades?: boolean };

/** The time of day. See light.ts. */
const day = /* glsl */ `
  uniform vec3 uSun; uniform vec3 uDisc; uniform vec3 uBeam; uniform vec3 uShade; uniform vec3 uGround; uniform vec3 uGlare; uniform float uDark; uniform float uNight;
`;

/** How much of the sun a cloud takes at the spot being drawn. `pastClouds` sets it and `haze` reads it, and either may come first. */
const cloudTook = /* glsl */ `
  #ifndef CLOUD_TOOK
  #define CLOUD_TOOK
  float cloudTook = 0.0;
  #endif
`;
/** How much darker everything in the shade of a cloud gets, beside losing the sun like in the shade of a house. Without it, dark roofs and photos of streets hardly changed. */
const CLOUD_DARK = 0.28;

export const fog = /* glsl */ `
  ${cloudTook}
  ${day}
  uniform vec3 uHorizon;
  uniform float uFar;
  uniform float uSnow; uniform float uWet;
  vec3 haze(vec3 c, float d) { return mix(c * (1.0 - ${CLOUD_DARK} * cloudTook), uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, d)); }
  // Takes the blue out of the sky's own light, and keeps it as bright. The second number is how far gray clouds close the sky, from 0 to 1. What only takes a share of uShade has no blue of its own and doesn't need it.
  vec3 overcast(vec3 light, float storm) { return mix(light, vec3(dot(light, vec3(0.2126, 0.7152, 0.0722))), storm); }
`;

/** The real ground from above, sharpest near the center, or wherever the sharper photos were taken. Used only where a city has photos. */
export const photo = /* glsl */ `
  #ifdef PHOTO
  uniform sampler2D uPhotoNear; uniform sampler2D uPhotoMid; uniform sampler2D uPhotoFar; uniform float uPhoto; uniform float uTown; uniform float uOpen; uniform vec3 uWidth; uniform vec2 uNearAt; uniform vec2 uMidAt;
  #ifdef STREAMED_SCENERY
    uniform sampler2D uPhotoAtlas; uniform sampler2D uPhotoLookup; uniform vec3 uPhotoGrid; uniform float uPhotoLookupSize;
    vec3 photoAt(sampler2D base, vec2 uv, float grid, float band) {
      vec2 point = vec2(uv.x, 1.0 - uv.y) * grid;
      vec2 cell = floor(point);
      if (min(cell.x, cell.y) >= 0.0 && max(cell.x, cell.y) < grid) {
        vec2 address = (cell + vec2(0.5, band * uPhotoLookupSize + 0.5)) / vec2(uPhotoLookupSize, 3.0 * uPhotoLookupSize);
        float slot = floor(texture2D(uPhotoLookup, address).r * 255.0 + 0.5) - 1.0;
        if (slot >= 0.0) {
          const float columns = ${PHOTO_ATLAS_GRID}.0, stride = ${PHOTO_SIZE + PHOTO_PAD * 2}.0;
          vec2 start = vec2(mod(slot, columns), floor(slot / columns)) * stride + ${PHOTO_PAD}.0;
          return texture2D(uPhotoAtlas, (start + fract(point) * ${PHOTO_SIZE}.0) / (columns * stride)).rgb;
        }
      }
      return texture2D(base, uv).rgb;
    }
  #endif
  #ifdef TILED
  // On the shared map each tile has one photo: its west and north edge, then how wide and deep it is.
  uniform sampler2D uPhotoTile; uniform vec4 uTile;
  vec2 onTile(vec2 at) { return vec2((at.x - uTile.x) / uTile.z, 1.0 - (at.y - uTile.y) / uTile.w); }
  vec3 fromAbove(vec2 at) { return texture2D(uPhotoTile, onTile(at)).rgb; }
  #else
  ${sharpShader}
  vec3 fromAbove(vec2 at) {
    vec2 to = vec2(at.x, -at.y);
    vec2 mid = to - uMidAt, near = to - uNearAt;
    float outMid = max(abs(mid.x), abs(mid.y)), outNear = max(abs(near.x), abs(near.y));
    #ifdef STREAMED_SCENERY
    vec3 c = photoAt(uPhotoFar, to / (2.0 * uWidth.z) + 0.5, uPhotoGrid.z, 2.0);
    c = mix(c, photoAt(uPhotoMid, mid / (2.0 * uWidth.y) + 0.5, uPhotoGrid.y, 1.0), 1.0 - smoothstep(0.86 * uWidth.y, 0.993 * uWidth.y, outMid));
    return mix(c, photoAt(uPhotoNear, near / (2.0 * uWidth.x) + 0.5, uPhotoGrid.x, 0.0), 1.0 - smoothstep(0.833 * uWidth.x, 0.992 * uWidth.x, outNear));
    #else
    vec3 c = texture2D(uPhotoFar, to / (2.0 * uWidth.z) + 0.5).rgb;
    #ifdef SHARP_GROUND
    if (uSharpOn > 0.5) return sharpest(at, c);
    #endif
    c = mix(c, texture2D(uPhotoMid, mid / (2.0 * uWidth.y) + 0.5).rgb, 1.0 - smoothstep(0.86 * uWidth.y, 0.993 * uWidth.y, outMid));
    return mix(c, texture2D(uPhotoNear, near / (2.0 * uWidth.x) + 0.5).rgb, 1.0 - smoothstep(0.833 * uWidth.x, 0.992 * uWidth.x, outNear));
    #endif
  }
  #endif
  #endif
`;
/** How much of a spot the sun reaches, from a picture of depths that the graphics chip compares by itself (`sunPicture` in aside.ts). It weighs 4 x 4 of them, and the outer ones count by how far the spot sits into its cell, so an edge is a smooth line instead of steps. The chip blends 2 x 2 in one reading, so four are enough: each lies between its two rows and two columns as much closer to one as that one counts more. */
export const sunOn = /* glsl */ `
  float sunOn(sampler2DShadow map, vec3 s) {
    vec2 size = vec2(textureSize(map, 0)), at = s.xy * size - 0.5, f = fract(at), a = 2.0 - f, b = 1.0 + f, low = (floor(at) - 0.5 + 1.0 / a) / size, high = (floor(at) + 1.5 + f / b) / size;
    return (a.y * (a.x * texture(map, vec3(low, s.z)) + b.x * texture(map, vec3(high.x, low.y, s.z))) + b.y * (a.x * texture(map, vec3(low.x, high.y, s.z)) + b.x * texture(map, vec3(high, s.z)))) / 9.0;
  }
`;
/** How far from the middle of a map its clouds begin to lose their shade, and where the last of it is gone, in meters. The picture repeats after `CLOUD_SPAN`, and from high up people see much farther than that. */
const CLOUDS_END = [9000, 15000];
/** Light getting through the moving clouds, also on surfaces without a house shadow map. */
export const cloudShade = /* glsl */ `
  ${cloudTook}
  uniform sampler2D uCloudMap;
  uniform vec4 uCloudShade;
  float pastClouds(vec3 p) {
    float near = uCloudShade.w > 0.0 ? uCloudShade.w * (1.0 - smoothstep(${CLOUDS_END[0]}.0, ${CLOUDS_END[1]}.0, length(p.xz))) : 0.0;
    if (near <= 0.0) return 1.0;
    vec2 at = (p.xz + uCloudShade.xy) / ${CLOUD_SPAN}.0 + 0.5;
    float d = textureLod(uCloudMap, at, 0.0).r - uCloudShade.z;
    cloudTook = near * smoothstep(-0.05, 0.05, d);
    return 1.0 - cloudTook;
  }
`;

/** Whether the sun reaches a spot, or another building is in the way. */
export const sunlight = /* glsl */ `
  ${skylight}
  ${sunOn}
  #ifdef PHOTO
  uniform sampler2DShadow uSunMap; uniform mat4 uSunView; uniform float uShaded, uSunLift, uSlack;
  // Ground behind all that the picture holds is in the sun, unless something in the picture stands in front of it.
  #ifdef HILLS
  // On slopes, shadows can't be flattened onto the ground, so a second, wider map carries them to the edge of the city.
  uniform sampler2DShadow uWideMap; uniform mat4 uWideView;
  float wide(vec3 p) {
    vec3 s = (uWideView * vec4(p, 1.0)).xyz * 0.5 + 0.5;
    return max(abs(s.x - 0.5), abs(s.y - 0.5)) > 0.495 ? 1.0 : texture(uWideMap, vec3(s.xy, min(s.z, 1.0) - 0.0002));
  }
  #endif
  float pastHouses(vec3 p, vec3 n) {
    vec3 s = (uSunView * vec4(p + n * uSunLift, 1.0)).xyz * 0.5 + 0.5;
    float edge = max(abs(s.x - 0.5), abs(s.y - 0.5));
    #ifdef HILLS
    if (uShaded < 0.5) return 1.0;
    float past = edge > 0.42 ? wide(p + n * 1.6) : 1.0;
    if (edge > 0.495) return past;
    #else
    float past = 1.0;
    if (uShaded < 0.5 || edge > 0.495) return 1.0;
    #endif
    return mix(sunOn(uSunMap, vec3(s.xy, min(s.z, 1.0) - uSlack)), past, smoothstep(0.42, 0.495, edge));
  }
  ${cloudShade}
  float unblocked(vec3 p, vec3 n) { return pastHouses(p, n) * pastClouds(p); }
  /** Only house shadows fade with distance. A passing cloud still shades the far fields. */
  float unblocked(vec3 p, vec3 n, float away) {
    float sun = away < 1600.0 ? mix(pastHouses(p, n), 1.0, smoothstep(1200.0, 1600.0, away)) : 1.0;
    return sun * pastClouds(p);
  }
  /** The same with the shadows of trees. Call \`lookAround\` first. */
  float reached(vec3 p, vec3 n) { return unblocked(p, n) * leafy(); }
  #endif
`;

/** How much farther away the back of a wall counts, as a share of its distance: 1 cm at 10 m. That is enough to tell two walls apart, and less than what hangs on the outside of a wall. */
export const BEHIND = 0.001;
/** How much farther away a building can count by its own number, so that two roofs in the same place never tie. It stays below half of `BEHIND`, and only ever moves a building back, so whatever hangs on its walls stays in front. */
export const APART = 0.0004;
export const buildingVertex = /* glsl */ `
  attribute vec2 aWall; // window bays along the wall, meters up (up is -1 on roofs)
  attribute vec4 aTurn; attribute vec2 aLow; // which way it faces, with what is known (0 to 3) and the facade in one number, then seed and height in meters. Fours in what is known say more: what a wall without windows is made of, 1 for brick, 2 for plaster and 3 for unknown, or how high a window on its own is in decimeters, with 200 more for a shop window, 300 for a garage gate, and 400 to 900 for a front door: bright, medium or dark, and the same three under a small roof. On a plain facade 1 is a stone step, and 2 and 3 are a dark and a white roof over a door
  #ifdef PAINT
  attribute vec4 aPaint; flat varying vec3 vPaint; // its real color, or below 0 when nobody recorded one, which the fourth number of aPaint says
  #endif
  varying vec2 vWall; flat varying vec4 vBuild; varying vec3 vNormal2; varying vec3 vPos; varying vec3 vAway; varying float vDist;
  void main() {
    vWall = aWall; vPos = position; vAway = position - cameraPosition;
    float both = floor(aTurn.w * 32767.0 + 0.5), known = floor(both / 8.0);
    vBuild = vec4(aLow.x, known, both - known * 8.0, aLow.y); vNormal2 = aTurn.xyz;
    #ifdef PAINT
    vPaint = aPaint.a > 0.5 ? aPaint.rgb : vec3(-1.0);
    #endif
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
    #ifndef MODEL
    // Where two houses touch, the back of one wall lies exactly on the front of the other, and people see it across a flat roof. The front always wins, and of two houses in the same place always the same one, or both would flicker.
    float late = ${APART} * fract(aLow.x * 0.6180339);
    if (aWall.y >= 0.0 && dot(mat3(modelViewMatrix) * aTurn.xyz, mv.xyz) > 0.0) late += ${BEHIND};
    gl_Position.z -= late * projectionMatrix[3][2];
    #endif
  }
`;

/** Facades. The map doesn't say which one a real building has, so each is picked by height. */
export const FACADE = { punched: 0, glass: 1, ribbon: 2, piers: 3, plant: 4, plain: 5, lit: 6, /** At most 7, because `cornersOf` packs it into three bits. */ brick: 7 } as const;
/** The small roof over a front door in meters: how far it reaches out from the wall, and how high above the door it hangs. */
export const PORCH = { out: 0.85, over: 0.14 } as const;

export const buildingFragment = /* glsl */ `
  #ifdef MODEL
  #define ROOF 0.25
  #else
  #define ROOF 0.9
  #endif
  ${fog}
  ${photo}
  ${sunlight}
  uniform vec3 uTone[4]; uniform float uHelp; uniform float uShow; uniform vec3 uWalls[6]; uniform vec3 uRoofs[3]; uniform float uStorm; uniform vec3 uSky; uniform vec3 uMid;
  varying vec2 vWall; flat varying vec4 vBuild; varying vec3 vNormal2; varying vec3 vPos; varying vec3 vAway; varying float vDist;
  #ifdef PAINT
  flat varying vec3 vPaint;
  #endif
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  // How much of a pixel this wide falls between a and b in each repeat. Far away it settles on the average, so walls never shimmer.
  float upTo(float x, float a, float b) { return floor(x) * (b - a) + clamp(fract(x) - a, 0.0, b - a); }
  float band(float x, float a, float b, float w) { w = max(w, 0.001); return (upTo(x + w * 0.5, a, b) - upTo(x - w * 0.5, a, b)) / w; }
  // 1 inside a rectangle and 0 outside, with a soft edge, for a spot counted from its lower left corner.
  float inside(vec2 spot, vec2 size, vec2 blur) { vec2 on = smoothstep(-blur, blur, spot) * smoothstep(-blur, blur, size - spot); return on.x * on.y; }
  #ifdef LAID
  ${stones}
  #endif
  // Bricks of 24 by 7 centimeters, each row half a brick farther along. Every one is a little different, and pale joints lie between them. From far away only their mean is left. dx and dy are how far it is in meters from pixel to pixel.
  vec3 bricks(vec3 paint, vec2 meters, vec2 dx, vec2 dy, float seed) {
    const vec2 ONE = vec2(0.25, 0.0833), JOINT = vec2(0.045, 0.14);
    vec2 at = meters / ONE, px = (abs(dx) + abs(dy)) / ONE;
    at.x += 0.5 * mod(floor(at.y), 2.0);
    float size = max(px.x, px.y), joint = 1.0 - (1.0 - band(at.x, 0.0, JOINT.x, px.x)) * (1.0 - band(at.y, 0.0, JOINT.y, px.y));
    #ifdef LAID
    // The row shifts the spot but not how fast it changes.
    paint *= stoneAt(${stoneOf("brick")}, floor(at) + floor(seed * 90.0), (fract(at) - JOINT) / (1.0 - JOINT), dx / ONE, dy / ONE);
    #else
    paint *= 1.0 + (0.42 * (hash(vec3(floor(at), seed)) - 0.5) * (1.0 - smoothstep(0.35, 1.1, size)) + 0.1 * (hash(vec3(floor(at / vec2(3.0, 5.0)), seed + 2.0)) - 0.5) * (1.0 - smoothstep(1.2, 3.5, size)));
    #endif
    return mix(paint * 0.94, vec3(0.64, 0.61, 0.57), 0.42 * joint);
  }
  ${clouds}
  vec3 snowed(vec3 roof) { return mix(roof, vec3(1.14, 1.13, 1.12), uSnow * 0.92); }
  #ifdef DOORS
  // Light on the edges of a field that is set into a door: its lower edge catches it, and its upper one lies in shade. For a spot counted from its lower left corner.
  float hollow(vec2 on, vec2 size, vec2 blur) { vec2 far = size - on; return inside(on, size, blur) * (smoothstep(0.0, 0.035, far.y) - smoothstep(0.0, 0.035, on.y) + 0.5 * (smoothstep(0.0, 0.03, far.x) - smoothstep(0.0, 0.03, on.x))); }
  // A front door, for a spot in meters from its lower left corner: its leaf with a frame, a handle and one of five kinds of panes, and a strip of glass beside it or above it where there is room. "glazed" says how much of the spot is glass.
  vec3 entrance(vec2 on, vec2 size, vec2 blur, vec3 paint, float own, out float glazed) {
    float roll = fract(own * 7.0), beside = size.x > 1.35 ? clamp(size.x - 1.05, 0.3, 0.8) : 0.0;
    if (fract(own * 31.0) < 0.5) on.x = size.x - on.x;
    vec2 leaf = vec2(size.x - beside - 0.14, size.y > 2.32 ? 2.0 : size.y - 0.1), q = on - vec2(0.07, 0.03);
    // Its pane as a rectangle, how many parts bars cut it into, how wide those are, and the field below it.
    vec4 pane = vec4(0.16, 1.02, leaf.x - 0.32, leaf.y - 1.2), field = vec4(0.16, 0.2, leaf.x - 0.32, 0.62); vec2 parts = vec2(2.0); float bar = 0.035;
    if (roll < 0.26) { pane = vec4(leaf.x * 0.6, 0.28, 0.14, leaf.y - 0.5); parts = vec2(1.0); field = vec4(0.0); }
    else if (roll < 0.42) { pane = vec4(0.14, 0.3, leaf.x - 0.28, leaf.y - 0.44); parts = vec2(1.0, 5.0); field = vec4(0.0); }
    else if (roll < 0.62) { pane = vec4(leaf.x * 0.5 - 0.13, 0.5, 0.26, leaf.y - 0.68); parts = vec2(1.0, 4.0); bar = 0.13; field = vec4(0.0); }
    else if (roll < 0.8) { pane = vec4(0.17, 0.95, leaf.x - 0.34, leaf.y - 1.12); parts = vec2(3.0, 1.0); bar = 0.12; }
    vec2 cut = pane.zw / parts, gap = (0.5 - abs(fract((q - pane.xy) / cut) - 0.5)) * cut, open = smoothstep(bar * 0.5 - blur, bar * 0.5 + blur, gap);
    glazed = inside(q - pane.xy, pane.zw, blur) * open.x * open.y;
    float edges = hollow(q - pane.xy + 0.02, pane.zw + 0.04, blur);
    if (field.z > 0.0) edges += hollow(q - field.xy, field.zw, blur) - hollow(q - field.xy - 0.07, field.zw - 0.14, blur);
    // The seam around the leaf, a bar along its foot that sheds the rain, and grooves in a leaf of our days.
    edges -= 1.6 * (inside(q + 0.01, leaf + 0.02, blur) - inside(q, leaf, blur)) + 0.7 * inside(q - vec2(0.0, 0.1), vec2(leaf.x, 0.012), blur);
    if (roll < 0.26) edges -= inside(q, vec2(leaf.x * 0.6 - 0.05, leaf.y), blur) * band((q.y - 0.24) / 0.41, 0.0, 0.03, blur.y / 0.41);
    paint *= 1.0 + 0.28 * clamp(edges, -2.0, 1.0);
    if (beside > 0.0) glazed += inside(on - vec2(leaf.x + 0.15, 0.1), vec2(beside - 0.08, size.y - 0.17), blur);
    if (size.y > 2.32) glazed += inside(on - vec2(0.09, leaf.y + 0.11), vec2(leaf.x - 0.04, size.y - leaf.y - 0.18), blur);
    // The handle is a long bar on a leaf of our days, and a lever on the others.
    vec2 at = q - vec2(leaf.x - 0.075, 0.0);
    #define GRIP(p) (roll < 0.42 ? inside(p - vec2(-0.015, 0.5), vec2(0.03, 1.1), blur) : max(inside(p - vec2(-0.02, 0.86), vec2(0.04, 0.24), blur), inside(p - vec2(-0.12, 1.02), vec2(0.13, 0.024), blur)))
    float grip = GRIP(at), under = GRIP(at + vec2(0.015, 0.03)) * (1.0 - grip);
    glazed *= 1.0 - max(grip, 0.5 * under);
    return mix(paint * (1.0 - 0.4 * under), vec3(0.64, 0.65, 0.66), grip);
  }
  #endif
  void main() {
    float seed = vBuild.x, code = floor(vBuild.y / 4.0), kind = vBuild.y - 4.0 * code, facade = vBuild.z, tall = vBuild.w;
    vec3 n = normalize(vNormal2), eye = normalize(-vAway);
    bool roof = vWall.y < 0.0;
    // The back of a parapet, seen across the roof.
    bool inner = !roof && dot(n, eye) < 0.0;
    if (inner) n = -n;
    lookAround(vPos, n);
    float sun = max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    #ifdef PHOTO
    if (sun > 0.0) sun *= reached(vPos, n);
    #endif
    float pick = hash(vec3(seed, 1.7, 4.2));
    vec3 paint = roof ? uRoofs[0] : uWalls[0];
    if (roof) { for (int i = 1; i < 3; i++) if (pick * 3.0 >= float(i)) paint = uRoofs[i]; }
    else { for (int i = 1; i < 6; i++) if (pick * 6.0 >= float(i)) paint = uWalls[i]; }
    paint *= 0.93 + 0.14 * hash(vec3(seed, 8.1, 2.6));
    // Towers are mostly stone, concrete and metal, rarely brick.
    if (!roof) paint = mix(paint, vec3(1.03, 1.0, 0.95) * (dot(paint, vec3(0.3, 0.59, 0.11)) * 0.7 + 0.2), smoothstep(40.0, 75.0, tall) * 0.8);
    if (facade > 3.5 && facade < 4.5) paint = vec3(0.60, 0.61, 0.62) * (0.85 + 0.3 * pick);
    bool known = false;
    #ifdef PAINT
    known = vPaint.x >= 0.0;
    // Recorded colors are often stronger than the real thing.
    if (known) paint = mix(vPaint, vec3(dot(vPaint, vec3(0.3, 0.59, 0.11))), 0.25);
    #endif

    vec3 glass = vec3(0.0);
    float pane = 0.0, lamp = 0.0;
    if (roof) {
      #ifdef PHOTO
      // Low roofs show the real one. Photos lean on tall buildings, so those keep a typical roof.
      if (!known && facade < 3.5 && n.y > ROOF) paint = mix(paint, fromAbove(vPos.xz), uPhoto * uTown * 0.92 * (1.0 - smoothstep(26.0, 48.0, tall)));
      #endif
      // Weathering, which fades before it could shimmer.
      float close = 1.0 - smoothstep(500.0, 1800.0, vDist);
      paint *= 1.0 + close * (facade > 2.5 && facade < 3.5 ? 0.0 : 0.045) * sin(vPos.x * 0.31 + 2.0 * sin(vPos.z * 0.17 + seed)) * sin(vPos.z * 0.27 + seed);
      #ifndef MODEL
      // A pitched roof is laid in rows of tiles up its slope, or in long sheets when it is pale metal, with a ridge along the top and a gutter at its foot. Each fades before it could shimmer.
      float below = vWall.x, above = -1.0 - vWall.y;
      if (below + above > 0.7 && n.y > 0.5 && n.y < 0.975 && tall < 30.0) {
        float lean = sqrt(1.0 - n.y * n.y), across = dot(vPos.xz, normalize(vec2(-n.z, n.x)));
        vec2 at = vec2(across, above / lean), px = fwidth(at);
        float size = max(px.x, px.y);
        if (min(paint.r, min(paint.g, paint.b)) > 0.5) paint *= 1.03 - 0.2 * band(at.x / 0.9, 0.0, 0.12, px.x / 0.9);
        else {
          #ifdef LAID
          // Tiles from a picture lie one right below the other, and each row throws a shadow on the next.
          vec2 one = at / vec2(0.3, 0.36);
          paint *= stoneAt(${stoneOf("tile")}, floor(one) + floor(seed * 90.0), fract(one), dFdx(one), dFdy(one)) * (1.05 - 0.45 * band(one.y, 0.0, 0.07, px.y / 0.36));
          #else
          float row = at.y / 0.36, line = at.x / 0.3 + 0.5 * mod(floor(row), 2.0), one = hash(vec3(floor(line), floor(row), seed)), some = hash(vec3(floor(at.x / 1.5), floor(at.y / 1.08), seed));
          paint *= 1.07 - 0.26 * band(row, 0.0, 0.27, px.y / 0.36);
          paint *= 1.0 - 0.16 * band(line, 0.0, 0.16, px.x / 0.3) * (1.0 - smoothstep(0.08, 0.2, size));
          paint *= 1.0 + 0.17 * (one - 0.5) * (1.0 - smoothstep(0.1, 0.3, size)) + 0.09 * (some - 0.5) * (1.0 - smoothstep(0.4, 1.1, size));
          #endif
        }
        float edge = max(px.y, 0.03), shown = 1.0 - smoothstep(0.5, 1.6, size);
        paint *= 1.0 + 0.22 * shown * (1.0 - smoothstep(0.24, 0.24 + edge, below / lean)) - 0.16 * shown * smoothstep(0.24, 0.24 + edge, below / lean) * (1.0 - smoothstep(0.34, 0.34 + edge * 1.5, below / lean));
        paint = mix(paint, vec3(0.42, 0.43, 0.44), 0.75 * shown * (1.0 - smoothstep(0.13, 0.13 + edge, at.y)));
      }
      #endif
      // The underside of the eaves.
      if (dot(n, eye) < 0.0) paint *= 0.55;
      paint = snowed(paint);
    } else if (inner) paint *= 0.9;
    else if (facade > 3.5) {
      float w = fwidth(vWall.y / 0.6);
      // What stands out from the wall at a front door: steps of stone, and a small roof, dark or white.
      if (facade < 5.5 && code > 0.5) { paint = code < 1.5 ? vec3(0.66, 0.65, 0.63) : code < 2.5 ? vec3(0.24, 0.25, 0.27) : vec3(0.74, 0.74, 0.73); if (n.y < -0.5) paint *= 0.6; else if (n.y > 0.5) paint = snowed(paint); }
      if (facade < 4.5) paint *= 1.0 - 0.3 * band(vWall.y / 0.6, 0.0, 0.45, w);
      if (facade > 6.5) { vec2 meters = vec2(dot(vPos.xz, normalize(vec2(-n.z, n.x))), vWall.y); paint = bricks(paint, meters, dFdx(meters), dFdy(meters), seed); }
    } else {
      // Taller buildings have a higher ground floor. The rest divides into whole floors under the parapet.
      float base = tall > 12.0 ? 4.6 : 0.0, top = tall > 7.0 ? 1.2 : 0.3;
      float span = max(2.6, tall - base - top), floors = max(1.0, floor(span / 3.5 + 0.5));
      // A window or door that stands on a wall on its own, and a wall that is drawn without any, because they do. The upper edge of one on its own lies under the parapet of its own height.
      bool single = code > 0.5 && facade > 0.5, blank = code > 0.5 && facade < 0.5;
      float sort = floor(code / 100.0);
      bool shop = sort > 1.5 && sort < 2.5, gate = sort > 2.5 && sort < 3.5, door = sort > 3.5;
      float high = single ? mod(code, 100.0) / 10.0 : span / floors;
      vec2 at = vec2(vWall.x, single ? 1.0 - (tall - top - vWall.y) / high : (vWall.y - base) / high);
      vec2 px = fwidth(at);
      float near = 1.0 - smoothstep(0.35, 0.9, max(px.x, px.y));
      vec4 hole = single ? vec4(0.0, 1.0, 0.0, 1.0) : facade < 0.5 ? vec4(0.27, 0.73, 0.28, 0.80) : facade < 1.5 ? vec4(0.035, 0.965, 0.0, 1.0) : facade < 2.5 ? vec4(0.02, 0.98, 0.36, 0.86) : vec4(0.2, 0.8, 0.0, 1.0);
      float body = smoothstep(-0.02, 0.02, at.y) * (1.0 - smoothstep(floors - 0.02, floors + 0.02, at.y));
      pane = band(at.x, hole.x, hole.y, px.x) * band(at.y, hole.z, hole.w, px.y) * body;
      if (blank) pane = 0.0; else if (single) pane = 1.0;

      // Glass takes its color from the sky it faces, brighter toward the top and at a glancing angle.
      float tint = hash(vec3(seed, 5.3, 9.4));
      glass = tint < 0.35 ? vec3(0.21, 0.29, 0.36) : tint < 0.6 ? vec3(0.23, 0.30, 0.31) : tint < 0.8 ? vec3(0.17, 0.20, 0.24) : vec3(0.34, 0.44, 0.52);
      if (known && facade > 0.5 && facade < 1.5 && !single) glass = mix(glass, paint * vec3(0.56, 0.64, 0.70), 0.75);
      float rise = clamp(vWall.y / max(tall, 30.0), 0.0, 1.0), graze = pow(1.0 - max(dot(n, eye), 0.0), 3.0);
      vec3 mirrored = mix(mix(uHorizon, uMid, smoothstep(0.0, 0.55, rise)), uSky, smoothstep(0.5, 1.1, rise) * (1.0 - uStorm));
      mirrored = mix(mirrored, uHorizon * 0.95, uStorm * 0.6);
      vec2 cell = single ? vec2(floor(at.x), 0.0) : floor(at);
      float odd = hash(vec3(cell, seed));
      glass = mix(glass, mirrored, (facade > 0.5 && facade < 1.5 ? 0.34 : 0.2) + 0.45 * graze + (odd - 0.5) * 0.22 * near);
      glass += uGlare * vec3(1.0, 0.965, 0.933) * pow(max(dot(reflect(-eye, n), normalize(uDisc * vec3(1.0, 0.8333, 1.0))), 0.0), 10.0) * 0.35 * (1.0 - uStorm);
      // The slab edge behind the glass, at every floor.
      if (facade > 0.5 && facade < 1.5 && !single) glass *= 1.0 - 0.3 * band(at.y, 0.0, 0.24, px.y);
      if (facade > 2.5) glass = mix(glass, paint * 0.62, band(at.y, 0.0, 0.32, px.y));
      // Blinds drawn in some windows, and a lamp on in a few.
      vec2 within = at - cell;
      bool blind = !door && !shop && hash(vec3(cell.yx, seed + 6.0)) > 0.72;
      if (blind) glass = mix(glass, vec3(0.70, 0.68, 0.63), near * (facade > 0.5 && facade < 1.5 ? 0.2 : 0.45) * smoothstep(0.5, 0.54, within.y));
      if (hash(vec3(cell.yx, seed + 3.0)) > 0.982) glass = mix(glass, vec3(0.93, 0.80, 0.60), near * 0.6);
      // After dark, some buildings are busier than others, and some floors are empty. Further away, windows join into larger patches, so a tower always sparkles instead of blurring.
      if (uNight > 0.0) {
        float busy = 0.12 + 0.4 * hash(vec3(seed, 3.3, 7.7)), lod = max(0.0, log2(max(px.x, px.y) * 2.2)), step0 = floor(lod);
        for (int i = 0; i < 2; i++) {
          float size = exp2(step0 + float(i)); vec2 patch2 = floor(at / size);
          float share = busy * (hash(vec3(patch2.y, seed, 1.1)) > 0.3 ? 1.25 : 0.4), one = step(1.0 - share, hash(vec3(patch2.yx, seed + 3.0))) * (0.55 + 0.45 * hash(vec3(patch2, seed)));
          lamp += (i == 0 ? 1.0 - fract(lod) : fract(lod)) * mix(busy * 0.45, one, 1.0 / (1.0 + 0.3 * (step0 + float(i))));
        }
      }
      // Up close, an ordinary wall shows what it is made of, and each window gets a frame, a depth, a sill and a shutter. All of it lies inside the same hole and keeps the wall's own mean color, so nothing changes from afar. Models are left out, because their walls count from the center of the map.
      float close = 0.0;
      #ifndef MODEL
      // The way along the wall in which its bays count up, and how many meters a pixel covers along it and up.
      vec2 side = vec2(n.z, -n.x), run = vec2(dot(vAway.xz, side), at.x), dx = dFdx(run), dy = dFdy(run), lifts = vec2(dFdx(vWall.y), dFdy(vWall.y)), pm = abs(vec2(dx.x, lifts.x)) + abs(vec2(dy.x, lifts.y));
      if (dx.x * dx.y + dy.x * dy.y < 0.0) side = -side;
      if ((facade < 0.5 || single) && tall < 26.0) close = 1.0 - smoothstep(0.09, 0.22, max(pm.x, pm.y));
      #endif
      // Windows of one house have frames of one color.
      float house = 0.0;
      vec3 frame = vec3(0.0);
      if (close > 0.0) { house = hash(vec3(seed, 4.4, 1.9)); frame = house < 0.7 ? vec3(0.86, 0.87, 0.87) : house < 0.88 ? vec3(0.25, 0.27, 0.29) : vec3(0.36, 0.24, 0.16); }
      // A front door has a color of its own: bright, medium or dark, as the number of its kind says. The same three again have a small roof over them.
      vec3 around = paint;
      #ifdef DOORS
      if (door) {
        float bright = mod(sort - 1.0, 3.0), some = hash(vec3(seed, 6.2, 3.8));
        frame = bright < 0.5 ? (some < 0.7 ? vec3(0.90, 0.90, 0.88) : some < 0.85 ? vec3(0.72, 0.74, 0.75) : vec3(0.80, 0.75, 0.64))
          : bright < 1.5 ? (some < 0.36 ? vec3(0.42, 0.27, 0.15) : some < 0.6 ? vec3(0.34, 0.20, 0.12) : some < 0.8 ? vec3(0.42, 0.44, 0.45) : some < 0.91 ? vec3(0.27, 0.35, 0.28) : vec3(0.40, 0.16, 0.14))
          : (some < 0.5 ? vec3(0.25, 0.27, 0.29) : some < 0.78 ? vec3(0.28, 0.18, 0.13) : some < 0.9 ? vec3(0.16, 0.25, 0.20) : vec3(0.17, 0.23, 0.32));
        // Half of its light is that of the wall around it and half that of the windows, so it belongs to both. With that of the windows alone it glares in the shade.
        paint = frame * 0.85; glass = mix(frame * 0.7, glass, close); pane = 0.5; lamp *= mix(0.4, 1.0, close);
      }
      #endif
      // Windows sit back from the wall, so its edge shades them.
      if (facade < 0.5 || facade > 1.5) glass *= 1.0 - (near - close) * 0.45 * max(smoothstep(hole.w - 0.13, hole.w, within.y) * step(hole.w, 0.95), 1.0 - smoothstep(hole.x, hole.x + 0.09, within.x));
      // A sill or slab line catches the light under each row.
      if ((facade < 0.5 && !blank) || (facade > 1.5 && facade < 2.5)) paint *= 1.0 + (1.0 - close) * (0.12 * band(at.y, hole.z - 0.09, hole.z, px.y) - 0.10 * band(at.y, 0.0, 0.06, px.y));
      #ifndef MODEL
      if (close > 0.0) {
        // One bay and floor in meters, the hole in them, and where this spot lies from the hole's lower left corner. Measured from the camera, because numbers from the center of the map are too coarse and would fray the edges.
        vec2 one = vec2(pm.x / max(px.x, 1e-6), high), size = (hole.yw - hole.xz) * one, spot = (within - hole.xz) * one, blur = max(pm, vec2(0.004));
        vec3 wall = around;
        if (!single && pane < 0.999 && abs(n.y) < 0.02) {
          vec2 meters = vec2(dot(vPos.xz, side), vWall.y);
          // The material is seldom known, only the color. Where that was recorded, a dark red or brown wall counts as brick. That color is the mean of bricks and joints, so the bricks alone are a little redder.
          if (blank && code < 2.5 ? code < 1.5 : known && paint.b < 0.68 * paint.r && dot(paint, vec3(0.3, 0.59, 0.11)) < 0.42) wall = bricks(max(paint * 0.5, (paint - vec3(0.048, 0.046, 0.043)) / 0.87), meters, vec2(dx.x, lifts.x), vec2(dy.x, lifts.y), seed);
          else {
            // Plaster: faint stains, a darker foot where rain splashes up, and a fine grain.
            wall *= (1.0 + 0.07 * (cloud(meters * vec2(1.3, 0.35) + seed) - 0.5)) * (1.0 - 0.22 * (1.0 - smoothstep(0.32 - pm.y, 0.36 + pm.y, vWall.y)));
            float fine = 1.0 - smoothstep(0.02, 0.06, pm.x + pm.y);
            if (fine > 0.0) wall *= 1.0 + 0.07 * fine * (cloud(meters * 26.0) - 0.5);
          }
        }
        if (pane > 0.001) {
          // Glass and frame stand back from the wall, and beside them the sides of the hole show. How far a spot moves with each meter of depth depends on where you look from, and how far its shadow does on the sun.
          float deep = door ? 0.24 : 0.13, own = hash(vec3(cell, seed + 8.0)), facing = dot(uSun, n), shaded = facing > 0.02 ? 0.38 * sun / facing * smoothstep(0.0, 0.5, uBeam.g) : 0.0;
          vec2 slant = vec2(dot(eye.xz, side), eye.y) / max(dot(eye, n), 0.06), on = spot - slant * deep, rim = min(on, size - on), sunny = vec2(dot(uSun.xz, side), uSun.y) / max(facing, 0.02);
          // Sides of the hole: dark above, bright on the sill, and beside brighter where it faces the sun.
          vec3 cheek = wall * (on.y > size.y ? 0.5 : on.y < 0.0 ? 1.12 : on.x < 0.0 == dot(uSun.xz, side) > 0.0 ? 0.92 : 0.66), seen = glass;
          float back = inside(on, size, blur);
          // Curtains hang a hand behind most windows.
          if (own > 0.35 && !shop && !door) {
            float behind = on.x - slant.x * 0.16, cloth = 1.0 - smoothstep(-0.02, 0.02, abs(abs(behind / size.x - 0.5) - 0.5) - 0.12 - 0.12 * own);
            seen = mix(seen, vec3(0.74, 0.73, 0.70) * (0.8 + 0.2 * sin(behind * 70.0)), 0.5 * cloth);
          }
          // The upper edge and one side of the hole shade the glass, as much as the sun reaches this wall at all.
          seen *= 1.0 - shaded * (1.0 - inside(on + sunny * deep, size, vec2(0.02)));
          #ifdef DOORS
          if (door) {
            // The glass of a front door is cloudy, so nobody can look in. Under the leaf lies a threshold of stone.
            float glazed, above = size.y - on.y, stone = 1.0 - smoothstep(0.03 - blur.y, 0.03 + blur.y, on.y);
            vec3 leaf = mix(entrance(on, size, blur, frame, own, glazed), vec3(0.58, 0.57, 0.55), stone);
            glazed *= 1.0 - stone;
            // Less light reaches it in its niche. Its small roof keeps the sun off as far down as the sun is high.
            float shade = (0.7 + 0.3 * smoothstep(0.0, 0.7, above)) * (0.82 + 0.18 * smoothstep(0.0, 0.16, rim.x));
            if (sort > 6.5) shade *= 1.0 - shaded * smoothstep(-0.03, 0.03, ${PORCH.out} * sunny.y - above - ${PORCH.over});
            glass = mix(glass, mix(leaf, mix(seen, vec3(0.42, 0.46, 0.46), 0.4), glazed) * shade, close);
            wall = mix(on.y < 0.0 ? vec3(0.62, 0.61, 0.59) : cheek, leaf * shade, back);
            pane = mix(pane, back * (0.5 + 0.5 * glazed), close);
            lamp *= mix(1.0, back * glazed, close);
          } else {
          #endif
          // The frame, with a post in a wide window, and one every meter or so where it is wider than any in an ordinary wall.
          float wood = 1.0 - inside(on - 0.075, size - 0.15, blur), leaf = smoothstep(0.03, 0.05, min(rim.x, rim.y));
          if (size.x > 1.15) {
            float post = abs(on.x - size.x * (own > 0.8 ? 0.33 : 0.5));
            if (size.x > 2.6) { float sashes = floor(size.x / 1.05 + 0.5); post = abs(fract(on.x / size.x * sashes + 0.5) - 0.5) * size.x / sashes; }
            wood = max(wood, 1.0 - smoothstep(0.06 - blur.x, 0.06 + blur.x, post));
          }
          // A garage gate is made of boards that lie on top of each other.
          if (gate) { wood = 1.0; leaf = min(leaf, 0.4 + 0.6 * smoothstep(0.0, 0.03 + blur.y, abs(fract(on.y / 0.5) - 0.5) * 0.5)); }
          seen = mix(seen, frame * (0.9 + 0.1 * leaf), wood);
          // Shutters, let down over the same part as the blinds that show from afar, or a little.
          float down = shop ? 0.0 : blind ? (hole.w - 0.5) / (hole.w - hole.z) : own < 0.18 ? 0.16 : 0.0;
          float shut = step(0.001, down) * smoothstep(-blur.y, blur.y, on.y - size.y * (1.0 - down));
          float slats = mix(0.93, 0.8 + 0.24 * smoothstep(0.0, 0.35, fract(on.y / 0.055)), 1.0 - smoothstep(0.012, 0.04, pm.y));
          seen = mix(seen, mix(vec3(0.72, 0.71, 0.68), frame, 0.4) * slats, shut);
          // After dark only the glass is lit.
          lamp *= mix(1.0, back * (1.0 - wood) * (1.0 - 0.9 * shut), close);
          glass = mix(glass, mix(cheek, seen, back), close);
          #ifdef DOORS
          }
          #endif
        }
        // A sill of stone or metal under the window, a little wider than it, and its shadow.
        vec3 sill = house < 0.6 ? vec3(0.62, 0.62, 0.61) : vec3(0.34, 0.34, 0.35);
        if (single && !door && spot.y < 0.0) glass = mix(glass, sill, close);
        if (!single && !blank && spot.y < blur.y && spot.y > -0.17 - blur.y) {
          float under = inside(vec2(spot.x + 0.07, 1.0), vec2(size.x + 0.14, 2.0), blur) * smoothstep(-0.17, -0.06, spot.y) * (1.0 - smoothstep(-0.06, -0.05, spot.y));
          wall = mix(wall * (1.0 - 0.34 * under * body), sill, body * inside(spot + vec2(0.07, 0.055), vec2(size.x + 0.14, 0.055), blur));
        }
        paint = mix(paint, wall, close);
      }
      #endif
      if (facade > 0.5 && facade < 1.5 && !door) paint = mix(paint, vec3(0.55, 0.60, 0.64), known ? 0.2 : 0.75);

      // Shopfronts and lobbies along the street.
      if (base > 0.0 && vWall.y < base && code < 0.5) {
        float w = fwidth(vWall.y), shop = band(vWall.x * 0.5, 0.06, 0.94, px.x * 0.5) * smoothstep(0.5 - w, 0.5 + w, vWall.y) * (1.0 - smoothstep(3.6 - w, 3.6 + w, vWall.y));
        pane = shop;
        glass = mix(vec3(0.17, 0.20, 0.23), vec3(0.80, 0.66, 0.46), 0.42 * hash(vec3(floor(vWall.x * 0.5), seed, 2.0)) * near);
        lamp = 0.3 + 0.6 * hash(vec3(floor(vWall.x * 0.5), seed, 2.0));
      }
      // A cap along the top, with its shadow just below.
      float w = fwidth(vWall.y), cap = smoothstep(tall - top - w, tall - top + w, vWall.y);
      paint *= 1.0 + 0.10 * cap;
      paint *= 1.0 - 0.16 * smoothstep(tall - top - 0.7 - w, tall - top - 0.1, vWall.y) * (1.0 - cap);
    }

    // The "needs help" view tints each building by how much is known about it.
    vec3 tone = uTone[0];
    for (int i = 1; i < 4; i++) if (kind > float(i) - 0.5) tone = uTone[i];
    paint = mix(paint, tone, uHelp * (roof ? 0.8 : 0.6)); glass = mix(glass, tone, uHelp * 0.35);

    vec3 ambient = skylit(uShade * overcast(mix(vec3(0.50, 0.54, 0.62), vec3(0.64, 0.68, 0.75), 0.5 + 0.5 * n.y), uStorm), n);
    vec3 light = ambient + uBeam * sun * 0.62;
    vec3 lit = mix(paint * light, glass * (0.72 * uShade + 0.34 * light), pane);
    // Ceiling lights are brighter than the floor beneath them.
    lamp *= 0.72 + 0.4 * smoothstep(0.0, 1.0, fract(max(vWall.y, 0.0) / 3.5));
    float warm = hash(vec3(seed, 2.9, 5.1));
    vec3 lamps = mix(vec3(1.0, 0.72, 0.40), vec3(0.86, 0.90, 0.92), warm * warm) * lamp * pane * uNight;
    // Walls darken near the street, where less sky reaches them.
    #ifdef HILLS
    float over = roof || (facade > 3.5 && facade < 4.5) ? tall : vWall.y;
    #else
    float over = vPos.y;
    #endif
    lit *= footed(mix(0.72, 1.0, smoothstep(0.0, 14.0, over)));
    // Street lamps wash the lowest floors.
    if (!roof) lit += paint * vec3(0.55, 0.36, 0.19) * uNight * exp(-max(over, 0.0) / 7.0) * (1.0 - pane);
    // Floodlights on the crowns of some tall towers.
    if (!roof && tall > 90.0 && pick > 0.5) lit += mix(vec3(1.0, 0.84, 0.62), vec3(0.80, 0.88, 1.0), step(0.8, pick)) * (0.25 + paint) * uNight * 0.55 * smoothstep(tall - 16.0, tall, vWall.y);
    // A landmark whose whole frame is lit after dark, in the same light as its detailed version.
    if (facade > 5.5 && facade < 6.5) lit = mix(lit, mix(paint, vec3(1.0, 0.76, 0.46), 0.42) * (0.78 + 0.37 * abs(n.x * 0.8 + n.z * 0.6)), uNight);
    gl_FragColor = vec4(haze(lit, vDist) + lamps * (1.0 - smoothstep(uFar * 0.5, uFar * 1.6, vDist)), uShow);
  }
`;

export const flatVertex = /* glsl */ `
  varying vec3 vPos; varying float vDist;
  void main() {
    vPos = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

// Far water mirrors the sky near the horizon when it is seen from low down, and shows its own color from above. The sea and the rivers painted on the ground share this, so they match.
const water = /* glsl */ `
  vec3 mirrored(vec3 c, vec3 at, float far) {
    float low = 1.0 - clamp(normalize(cameraPosition - at).y, 0.0, 1.0);
    return mix(c, uHorizon, smoothstep(150.0, 2200.0, far) * 0.55 * low * low * low * low);
  }
`;

/** Sand in its own color, with the light and dark of the photo: footpaths, shade and the wet edge. */
const sand = /* glsl */ `
  vec3 sandy(vec3 color, vec3 real) { return color * clamp(0.62 + 0.6 * dot(real, vec3(0.3, 0.5, 0.2)), 0.7, 1.04); }
`;

export const flatFragment = /* glsl */ `
  ${fog}
  ${lamplight}
  ${water}
  ${photo}
  #ifdef LEVEL
  ${sunlight}
  #else
  ${cloudShade}
  ${shadedPaint}
  #endif
  uniform float uStorm;
  uniform vec3 uColor; uniform float uWater; uniform float uLamp; uniform float uTime;
  varying vec3 vPos; varying float vDist;
  #ifdef SHORE
  uniform sampler2D uPaint; uniform float uHalf; uniform vec3 uSandColor;
  #endif
  ${sand}
  void main() {
    vec3 c = uColor;
    #ifdef SHORE
    // Where the picture on the hills has a beach. Its edge fades into the empty sea, which is taken out.
    vec4 plain = texture2D(uPaint, vec2(vPos.x, -vPos.z) / (2.0 * uHalf) + 0.5);
    float beach = plain.a < 0.1 ? 0.0 : 1.0 - smoothstep(0.05, 0.15, distance(plain.rgb / plain.a, uSandColor));
    #endif
    if (uWater > 0.5) {
      float w = sin(vPos.x * 0.055 + uTime * 0.5) * sin(vPos.z * 0.11 - uTime * 0.7) + 0.6 * sin(vPos.x * 0.021 - vPos.z * 0.05 + uTime * 0.35);
      float fade = 1.0 - smoothstep(300.0, 1400.0, vDist);
      c += vec3(0.32, 0.33, 0.32) * smoothstep(0.75, 1.5, w) * 0.4 * fade;
      c = mirrored(c * uGround, vPos, vDist);
    }
    #ifdef PHOTO
    if (uWater < 0.5) {
      float seen = uPhoto * (1.0 - smoothstep(0.89 * uWidth.z, 0.992 * uWidth.z, max(abs(vPos.x), abs(vPos.z))));
      vec3 real = fromAbove(vPos.xz);
      // Fine grain up close, where the photo runs out of detail.
      float grain = fract(sin(dot(floor(vPos.xz * 2.5), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      real *= 1.0 + 0.07 * grain * (1.0 - smoothstep(150.0, 420.0, vDist));
      #ifdef SAND
      real = sandy(uColor, real);
      #endif
      float worn = uColor.g > uColor.r * 1.05 ? 1.0 : uTown;
      #ifdef SHORE
      c = mix(c, uSandColor, beach);
      real = mix(real, sandy(uSandColor, real), beach);
      worn = mix(worn, 1.0, beach);
      #endif
      c = mix(c, real, seen * worn);
    }
    #endif
    if (uWater < 0.5) {
      c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.8);
      #ifdef LEVEL
      // The same shade as on the slopes beside it.
      c = onGround(c, vPos, unblocked(vPos, vec3(0.0, 1.0, 0.0)), uStorm, lamplight(vPos));
      #else
      c = inShade(c, pastClouds(vPos), uStorm) * (uGround + lamplight(vPos));
      #endif
      c += uLamp * uNight * vec3(0.30, 0.17, 0.07);
    } else {
      // Broad, faint variation, so open ground doesn't look like one sheet of paper.
      c *= 1.0 + 0.045 * sin(vPos.x * 0.021 + 1.3 * sin(vPos.z * 0.013)) * sin(vPos.z * 0.027 + sin(vPos.x * 0.017));
    }
    #ifdef EDGE
    c = mix(c, uHorizon, smoothstep(EDGE * 0.68, EDGE * 0.98, max(abs(vPos.x), abs(vPos.z))));
    #endif
    gl_FragColor = vec4(haze(c, vDist), 1.0);
  }
`;

/** Hills: the photo, or the map's own colors before it arrives, lit by slope and shaded by the buildings on them. */
export const terrainVertex = /* glsl */ `
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist;
  #ifdef BANK
  attribute vec2 aWet; varying vec2 vWet;
  #endif
  void main() {
    vPos = position; vNormal2 = normal;
    #ifdef BANK
    vWet = aWet;
    #endif
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

/** Where the ground is cut open for a square or stairs below the street, as `hills.ts` lays it out. What lies on the ground ends there too, as in `coat.ts`. */
export const opened = /* glsl */ `
  #ifdef PITS
  uniform vec4 uPit[PITS], uPitBox[PIT_BOXES]; uniform int uPitEnd[PIT_BOXES];
  bool inPit(vec2 at) {
    for (int b = 0; b < PIT_BOXES; b++) {
      vec4 box = uPitBox[b];
      if (at.x < box.x || at.y < box.y || at.x > box.z || at.y > box.w) continue;
      bool open = false;
      for (int i = b > 0 ? uPitEnd[b - 1] : 0; i < uPitEnd[b]; i++) {
        vec4 s = uPit[i];
        if ((s.y > at.y) != (s.w > at.y) && at.x < (s.z - s.x) * (at.y - s.y) / (s.w - s.y) + s.x) open = !open;
      }
      if (open) return true;
    }
    return false;
  }
  #endif
`;

export const terrainFragment = /* glsl */ `
  ${fog}
  ${lamplight}
  ${water}
  ${photo}
  ${sunlight}
  ${heaven}
  ${floorShader}
  #ifdef SHARP_GROUND
  ${puddleShader}
  #endif
  ${opened}
  #ifdef TUNNELS
  uniform vec4 uEntry[TUNNELS], uExit[TUNNELS];
  #endif
  uniform sampler2D uPaint; uniform vec3 uWaterColor; uniform vec3 uRoadColor; uniform float uHalf;
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist;
  #ifdef ROCK
  uniform vec3 uRock;
  #endif
  #ifdef SAND
  uniform vec3 uSandColor;
  ${sand}
  #endif
  #ifdef BANK
  /** How far down the bank, where 0 is its top and 1 the bed, and how many meters above the water. */
  varying vec2 vWet;
  float tuft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(12.9898, 78.233)), dot(i + vec2(1.0, 0.0), vec2(12.9898, 78.233)), dot(i + vec2(0.0, 1.0), vec2(12.9898, 78.233)), dot(i + 1.0, vec2(12.9898, 78.233)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
  #endif
  #ifdef CLIFFS
  float dots(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dots(i), dots(i + vec2(1.0, 0.0)), f.x), mix(dots(i + vec2(0.0, 1.0)), dots(i + vec2(1.0, 1.0)), f.x), f.y); }
  float rough(vec2 p) { return soft(p) * 0.5 + soft(p * 2.1 + 5.0) * 0.27 + soft(p * 4.3 + 11.0) * 0.15 + soft(p * 8.9 + 17.0) * 0.08; }
  /** Granite seen from the side, at a spot along the wall and up it: broad stains, streaks that water left, and ledges. */
  float granite(vec2 p, float d) {
    // Bent a little everywhere, so no line is ever straight.
    vec2 q = p + 26.0 * (vec2(rough(p / 90.0), rough(p / 90.0 + 40.0)) - 0.5);
    float broad = rough(q / vec2(150.0, 230.0)), streak = rough(q / vec2(17.0, 330.0) + 31.0), slab = rough(q / vec2(60.0, 38.0) + 3.0);
    float near = 1.0 - smoothstep(500.0, 2600.0, d), fine = rough(q / vec2(5.0, 11.0)) - 0.5;
    return 0.66 + 0.56 * broad - 0.30 * smoothstep(0.52, 0.72, streak) * smoothstep(0.35, 0.6, broad) + 0.26 * (slab - 0.5) + 0.34 * fine * near;
  }
  #endif
  void main() {
    #ifdef LEVEL
    // The flat layers show here, which are sharper than this picture.
    if (vPos.y < 0.03) discard;
    #endif
    #ifdef TUNNELS
    for (int i = 0; i < TUNNELS; i++) {
      vec4 a = uEntry[i], b = uExit[i];
      vec2 axis = b.xy - a.xy, p = vPos.xz - a.xy;
      float len = length(axis), t = dot(p, axis) / (len * len);
      float height = vPos.y - mix(a.z, b.z, t);
      if (t * len > -b.w && (t - 1.0) * len < b.w &&
          abs(dot(p, vec2(axis.y, -axis.x))) < a.w * len && height > -1.0 && height < CLEARANCE) discard;
    }
    #endif
    #ifdef PITS
    if (inPit(vPos.xz)) discard;
    #endif
    #ifdef BANK
    // The water draws its own bed, so nobody sees much of this one.
    if (vWet.x > 0.985) { gl_FragColor = vec4(haze(vec3(0.17, 0.14, 0.10) * uGround, vDist), 1.0); return; }
    #endif
    #ifdef TILED
    vec4 plain = texture2D(uPaint, onTile(vPos.xz));
    #else
    vec4 plain = texture2D(uPaint, vec2(vPos.x, -vPos.z) / (2.0 * uHalf) + 0.5);
    #endif
    if (plain.a < 0.5) discard;
    #ifdef SAND
    // Along the shore the picture fades into the empty sea, which darkens it, so that part is taken out first. See paintFlat.
    plain.rgb /= plain.a;
    #endif
    vec3 n = normalize(vNormal2), c = plain.rgb;
    vec3 real = fromAbove(vPos.xz), lit = n;
    float grain = fract(sin(dot(floor(vPos.xz * 2.5), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    #ifdef SHARP_GROUND
    // The sharp photo has its own detail.
    grain *= 1.0 - uSharpOn;
    real = underfoot(vPos.xz, real, vDist, lit);
    #endif
    #ifdef SAND
    // Beaches are painted in one color too. Wet sand in a photo can look as green as a lawn, so it keeps only the light and dark.
    float beach = 1.0 - smoothstep(0.05, 0.15, distance(plain.rgb, uSandColor));
    real = mix(real, sandy(uSandColor, real), beach);
    #endif
    #ifndef CLIFFS
    real *= 1.0 + 0.07 * grain * (1.0 - smoothstep(150.0, 420.0, vDist));
    #else
    float wild = 1.0;
    #ifndef COUNTRY
    // In a city, only what is green in the photo.
    wild = smoothstep(0.98, 1.12, real.g / max(max(real.r, real.b), 0.001));
    #endif
    #ifdef ROCK
    // Snow is smooth, and stays on walls where the photo shows it.
    float white = smoothstep(0.34, 0.62, min(real.r, real.g));
    // Sunlit snow keeps some room below pure white, so its shape shows.
    real *= 1.0 - 0.13 * white;
    vec3 snowy = real;
    wild = 1.0 - 0.85 * white;
    #endif
    #ifdef SAND
    // No grass grows on a beach.
    wild *= 1.0 - beach;
    #endif
    // Blades and clumps of grass, close up.
    real *= 1.0 + wild * (0.55 * (rough(vPos.xz * 3.0) - 0.5) + 0.3 * (rough(vPos.xz * 0.7) - 0.5)) * (1.0 - smoothstep(20.0, 160.0, vDist));
    // A photo from above is only a smear on a wall, so steep rock is drawn, in the color the photo has around it.
    float steep = n.y;
    #ifndef COUNTRY
    // City ground is coarser, so the foot of a rock face is broken up, or it would follow the triangles.
    steep += 0.34 * (rough(vPos.xz / 14.0) - 0.5);
    #endif
    float wall = 1.0 - smoothstep(0.42, 0.66, steep);
    #ifdef SAND
    // The ground drops steeply into the sea, and that edge of a beach is sand, not rock.
    wall *= 1.0 - beach;
    #endif
    // Brush, stones and grass, where the photo runs out of detail.
    real *= 1.0 + wild * (0.42 * (rough(vPos.xz / 3.5) - 0.5) + 0.34 * (rough(vPos.xz / 16.0 + 9.0) - 0.5)) * (1.0 - smoothstep(700.0, 3200.0, vDist));
    if (wall > 0.0) {
      vec3 around = texture2D(uPhotoFar, vec2(vPos.x, -vPos.z) / (2.0 * uWidth.z) + 0.5, 4.0).rgb;
      vec2 side = abs(n.xz) / max(0.001, abs(n.x) + abs(n.z));
      float rock = granite(vPos.zy, vDist) * side.x + granite(vPos.xy, vDist) * side.y;
      #ifdef ROCK
      real = mix(real, mix(mix(uRock, real, 0.45) * rock, snowy * (0.86 + 0.14 * rock), white), wall * 0.9);
      #else
      real = mix(real, mix(vec3(0.74, 0.71, 0.66), around, 0.3) * rock, wall * 0.9);
      #endif
    }
    #endif
    // Rivers and lakes are painted in one color, which tells them apart. A photo of one is often murky, so it keeps only some of it.
    float dry = smoothstep(0.02, 0.07, distance(plain.rgb, uWaterColor));
    #ifdef CLIFFS
    // Water on a wall is a waterfall, which is drawn on its own.
    dry = max(dry, wall);
    #endif
    float town = mix(uTown, 1.0, dry * smoothstep(uOpen, uOpen + 60.0, vPos.y));
    c = mix(c, mix(mix(real, uWaterColor, 0.6), real, dry), uPhoto * mix(town, 0.4 + 0.6 * town, max(1.0 - dry, smoothstep(1.02, 1.12, plain.g / max(plain.r, 0.001)))));
    #ifdef BANK
    #ifdef SHARP_GROUND
    vec2 bankX = dFdx(vPos.xz), bankY = dFdy(vPos.xz);
    #endif
    // The bank of a stream or a lake: tufts of grass where the photo runs out of detail, then wet earth down to the water.
    float grass = tuft(vPos.xz * 2.1) * 0.55 + tuft(vPos.xz * 6.3) * 0.45, close = 1.0 - smoothstep(80.0, 420.0, vDist), ragged = grass - 0.5;
    c = mix(c, mix(c, vec3(0.30, 0.35, 0.17), 0.5) * (0.66 + 0.72 * grass), close * smoothstep(0.02, 0.3, vWet.x) * (1.0 - vWet.x));
    c = mix(c, mix(c, vec3(0.29, 0.24, 0.17), 0.65) * (0.85 + 0.3 * grass), smoothstep(0.55, 0.85, vWet.x + 0.3 * ragged));
    #ifdef SHARP_GROUND
    // Small stones that waves have washed free.
    float washed = uFloorOn * close * (1.0 - smoothstep(0.12, 0.35, vWet.y + 0.2 * ragged));
    if (washed > 0.0) c *= mix(vec3(1.0), pebbles(vPos.xz, bankX, bankY), washed);
    #endif
    // A hand above the water the ground is soaked: darker, and it shines a little where the sky lies in it.
    c = mix(c, c * vec3(0.70, 0.68, 0.65) + 0.05 * uHorizon * uGround, 1.0 - smoothstep(0.07, 0.15, vWet.y + 0.1 * ragged));
    #endif
    // Snow settles on land.
    #ifdef FESTIVE
    // Plowed streets show through, yards and lawns keep a trace of what lies under the snow, and drifts give it some shape.
    float plowed = 1.0 - smoothstep(0.015, 0.06, distance(plain.rgb, uRoadColor)), under = dot(c, vec3(0.3, 0.59, 0.11));
    float drift = sin(vPos.x * 0.083 + 2.0 * sin(vPos.z * 0.041)) * sin(vPos.z * 0.071 + sin(vPos.x * 0.053)) * 0.5 + 0.5;
    vec3 white2 = vec3(0.90, 0.925, 0.965) * (0.93 + 0.07 * drift) * mix(0.86, 1.02, smoothstep(0.12, 0.6, under));
    c = mix(c, mix(white2, vec3(0.36, 0.37, 0.40), plowed * 0.72), uSnow * 0.93 * dry);
    #else
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.8 * dry);
    #endif
    // Slopes that face the sun are brighter, which is what makes a hill look like one.
    float facing = dot(lit, uSun) / uSun.y;
    c *= mix(1.0, clamp(facing, 0.45, 1.4), 0.55 * (1.0 - uStorm * 0.6));
    c = onGround(c, vPos, unblocked(vPos, n), uStorm, lamplight(vPos) * dry);
    #ifdef SHARP_GROUND
    // Farther off nobody knows what is paved, so whatever isn't green in the photo gets wet there, as it does up close. It fades out, so that no edge shows.
    float bare = 1.0 - smoothstep(1.0, 1.06, greenOf(real));
    c = rained(c, vPos, n, mix(bare * (1.0 - smoothstep(120.0, 400.0, vDist)), floorWet, floorHere.x) * dry, floorHere.x, vDist);
    #endif
    c = mix(mirrored(c, vPos, vDist), c, dry);
    #if !defined(COUNTRY) && !defined(LAMPS)
    // Nobody knows where the lamps stand, so every street glows.
    vec3 lamps = (1.0 - smoothstep(0.015, 0.05, distance(plain.rgb, uRoadColor))) * vec3(0.30, 0.17, 0.07);
    #ifdef SHARP_GROUND
    // Up close, the light ends where the street does.
    lamps = mix(lamps, floorHere.y * real * vec3(0.62, 0.42, 0.22), floorHere.x);
    #endif
    c += lamps * uNight;
    #endif
    gl_FragColor = vec4(haze(c, vDist), 1.0);
  }
`;

/** The country beyond a mountain map's edge, seen only from far away. */
export const beyondFragment = /* glsl */ `
  ${fog}
  ${cloudShade}
  ${shadedPaint}
  uniform sampler2D uBeyond; uniform float uSeen; uniform vec3 uWild; uniform float uHalf; uniform float uStorm;
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist;
  void main() {
    #ifdef SHORE
    if (vPos.y < SHORE) discard;
    #endif
    vec3 c = mix(uWild, texture2D(uBeyond, vec2(vPos.x, -vPos.z) / (2.0 * uHalf) + 0.5).rgb, uSeen);
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.8);
    c = inShade(c, pastClouds(vPos), uStorm);
    c *= mix(1.0, clamp(dot(normalize(vNormal2), uSun) / uSun.y, 0.45, 1.4), 0.55 * (1.0 - uStorm * 0.6)) * uGround;
    #ifdef EDGE
    // In clear air the far edge would show, so it fades into the sky.
    c = mix(c, uHorizon, smoothstep(EDGE * 0.68, EDGE * 0.98, max(abs(vPos.x), abs(vPos.z))));
    #endif
    gl_FragColor = vec4(haze(c, vDist), 1.0);
  }
`;

export const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

export const skyFragment = /* glsl */ `
  ${day}
  ${dome}
  uniform vec3 uSky; uniform vec3 uMid; uniform vec3 uHorizon; uniform float uStorm;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float up = d.y;
    vec3 c = mix(uHorizon, mix(uMid, uHorizon * 0.88, uStorm), smoothstep(-0.01, 0.12, up));
    c = mix(c, mix(uSky, uHorizon * 0.68, uStorm), smoothstep(0.08, 0.4, up));
    vec3 gradient = c;
    float sun = clamp(dot(d, uDisc), 0.0, 1.0);
    c += uGlare * (pow(sun, 60.0) * 0.35 + pow(sun, 6.0) * 0.12) * (1.0 - uStorm);
    // The moon, and stars that thin out toward the city's glow.
    float dusk = smoothstep(0.6, 1.0, uNight) * (1.0 - uStorm);
    vec3 stars = vec3(0.0);
    if (dusk > 0.0 && uReal < 0.5) {
      vec3 at = vDir * 170.0, cell = floor(at);
      float star = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      stars = vec3(0.85, 0.9, 1.0) * step(0.9965, star) * (star - 0.9965) * 285.0 * (1.0 - smoothstep(0.1, 0.45, length(fract(at) - 0.5))) * smoothstep(0.05, 0.4, up) * dusk;
      c += stars;
      c = mix(c, vec3(0.93, 0.94, 0.90), smoothstep(0.99972, 0.9998, sun) * dusk);
    }
    c = clouded(c, d, gradient, stars, sun, dusk, uStorm);
    // A little noise hides the bands a slow gradient would show.
    c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Round soft lights: cars and ballpark floodlights. */
export const lightVertex = /* glsl */ `
  attribute vec3 aColor; attribute float aSize;
  uniform float uScale; uniform float uFade;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vColor = aColor * (1.0 - smoothstep(uFade * 0.25, uFade, -mv.z));
    gl_PointSize = clamp(aSize * uScale / -mv.z, 1.5, 260.0);
    gl_Position = projectionMatrix * mv;
  }
`;

export const lightFragment = /* glsl */ `
  uniform float uLevel;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = pow(max(0.0, 1.0 - d), 2.2);
    gl_FragColor = vec4(vColor * uLevel, a * uLevel);
  }
`;

/** Rain or snow in a box around the view. */
export const fallVertex = /* glsl */ `
  attribute float aEnd;
  uniform float uTime; uniform float uSpeed; uniform float uLength; uniform float uDrift; uniform float uScale; uniform float uFine; uniform float uShare; uniform vec2 uLean;
  void main() {
    vec3 p = position;
    p.y = mod(p.y - uTime * uSpeed, 320.0);
    p.x += sin(uTime * 0.6 + position.z) * uDrift;
    p.xz += uLean * (150.0 - p.y - aEnd * uLength);
    p.y += aEnd * uLength;
    // In light rain or snow only some of it falls.
    if (fract(position.x * 7.31 + position.z * 3.17) > uShare) p = vec3(0.0, -1e5, 0.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(2.0 * uScale / -mv.z, 1.5 * uFine, 6.0 * uFine);
    gl_Position = projectionMatrix * mv;
  }
`;

export const fallFragment = /* glsl */ `
  uniform float uLevel; uniform float uRound; uniform float uFine;
  void main() {
    if (uRound > 0.5 && length(gl_PointCoord - 0.5) > 0.5) discard;
    // A streak of rain is always one pixel wide, so on a photo, whose pixels are finer, it is stronger instead.
    gl_FragColor = vec4(0.88, 0.93, 1.0, uRound > 0.5 ? uLevel : min(0.9, uLevel * uFine));
  }
`;

/** Every building flattened onto the ground along the sun's direction. */
export const shadowVertex = /* glsl */ `
  uniform vec3 uSun;
  varying float vDist;
  void main() {
    vec3 p = position;
    p.xz -= uSun.xz / uSun.y * p.y;
    p.y = 0.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

/**
 * A tree: where it stands, how tall it is with 100 added for each step down the list in tree-shapes.mjs, and a number that varies its shape and color.
 * From far away every tree shares one simple crown, which shaped pulls into its outline, so a street of mixed trees is still drawn in one go.
 */
const tree = /* glsl */ `
  attribute vec4 aTree;
  attribute vec3 aGround; // the ground's height there, and its slope east and south
  uniform float uGrown;
  float shapeOf() { return floor(aTree.z / 100.0); }
  vec3 shaped(vec3 p) {
    float shape = shapeOf(), up = clamp((p.y - 0.25) / 0.74, 0.02, 1.0);
    if (shape < 1.5 || p.y < 0.24) return p;
    if (shape < 2.5) return vec3(p.x, 0.1 + 0.9 * up, p.z) * vec2(min(0.95, 0.27 * sqrt((1.0 - min(up, 0.98)) / up)), 1.0).xyx;
    if (shape < 3.5) return vec3(p.x * 0.72, 0.86 + (p.y - 0.62) * 0.3, p.z * 0.72);
    if (shape < 4.5) return vec3(p.x * 0.3, 0.06 + 0.94 * up, p.z * 0.3);
    if (shape < 5.5) return vec3(p.x * 0.64, 0.26 + 0.74 * up, p.z * 0.64);
    if (shape < 6.5) return vec3(p.x * 1.12, 0.38 + 0.62 * up, p.z * 1.12);
    if (shape < 7.5) return vec3(p.x * 0.78, 0.17 + 0.83 * up, p.z * 0.78);
    if (shape < 8.5) return vec3(p.x * 1.3, 0.6 + 0.4 * up, p.z * 1.3);
    if (shape < 9.5) return vec3(p.x * 0.85, 0.54 + 0.46 * up, p.z * 0.85);
    return vec3(p.x, 0.26 + 0.73 * up, p.z);
  }
  vec3 stand(vec3 p, out mat2 turn) {
    float a = aTree.w * 43.0, wide = 0.85 + 0.4 * fract(aTree.w * 17.3);
    turn = mat2(cos(a), sin(a), -sin(a), cos(a));
    p.xz = turn * p.xz * wide;
    return p * (aTree.z - 100.0 * shapeOf()) * uGrown + vec3(aTree.x, aGround.x, aTree.y);
  }
`;

export const treeVertex = /* glsl */ `
  ${tree}
  attribute float aLeaf;
  uniform float uSimple;
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist; varying float vLeaf; varying float vUp; varying float vOver; varying float vSeed; varying float vShape;
  void main() {
    mat2 turn;
    vec3 p = uSimple > 0.5 ? shaped(position) : position;
    vPos = stand(p, turn);
    vNormal2 = normal; vNormal2.xz = turn * normal.xz;
    vLeaf = aLeaf; vUp = p.y; vOver = vPos.y - aGround.x; vShape = shapeOf(); vSeed = fract(aTree.w * 91.7);
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const treeFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm;
  #ifdef FESTIVE
  uniform float uFestive; uniform float uTime; uniform vec3 uMiddle;
  #endif
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist; varying float vLeaf; varying float vUp; varying float vOver; varying float vSeed; varying float vShape;
  bool is(float shape) { return abs(vShape - shape) < 0.5; }
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  void main() {
    vec3 n = normalize(vNormal2), eye = normalize(cameraPosition - vPos);
    float close = 1.0 - smoothstep(350.0, 1100.0, vDist), clump = noise(vPos * 1.5);
    // Leaves end raggedly, so the outline never looks like a ball.
    if (vLeaf > 0.5 && !is(3.0) && close > 0.0 && noise(vPos * 2.6 + 7.0) > 0.42 + 1.5 * abs(dot(n, eye)) + (1.0 - close)) discard;
    vec3 green = mix(vec3(0.22, 0.28, 0.15), vec3(0.34, 0.37, 0.21), vSeed);
    vec3 bark = vec3(0.34, 0.29, 0.24);
    if (is(2.0)) green *= vec3(0.72, 0.84, 0.92);
    else if (is(3.0)) { green *= vec3(1.02, 1.08, 0.88); bark = vec3(0.45, 0.40, 0.33); }
    else if (is(4.0)) green *= vec3(0.70, 0.82, 0.80);
    else if (is(5.0)) { green *= vec3(1.22, 1.20, 1.02); bark = mix(vec3(0.80, 0.79, 0.75), vec3(0.20, 0.19, 0.18), close * step(0.70, noise(vPos * vec3(2.0, 9.0, 2.0)))); }
    else if (is(6.0)) { green *= vec3(1.20, 1.16, 0.96); bark = mix(vec3(0.66, 0.64, 0.52), vec3(0.42, 0.40, 0.31), close * smoothstep(0.45, 0.6, noise(vPos * vec3(5.0, 3.0, 5.0)))); }
    else if (is(7.0)) green *= vec3(0.74, 0.92, 0.72);
    else if (is(8.0)) green *= vec3(1.20, 1.28, 0.88);
    else if (is(9.0)) { green = mix(green, vec3(0.37, 0.42, 0.34), 0.75); bark = vec3(0.70, 0.64, 0.56); }
    else if (is(10.0)) green = mix(vec3(0.27, 0.12, 0.14), vec3(0.36, 0.16, 0.18), vSeed);
    vec3 c = vLeaf > 0.5 ? green * (1.0 + close * (clump - 0.5) * 0.75) : bark;
    c = mix(c, vec3(0.93, 0.95, 0.98), uSnow * smoothstep(-0.1, 0.6, n.y + (clump - 0.5) * 0.6) * 0.85);
    lookAround(vPos, vPos + uSun * 5.0, vOver);
    float sun = max(dot(n, uSun) * 0.75 + 0.25, 0.0) * (1.0 - uStorm * 0.75);
    if (sun > 0.0) sun *= reached(vPos, n);
    c *= uShade * overcast(mix(vec3(0.50, 0.54, 0.62), vec3(0.64, 0.68, 0.75), 0.5 + 0.5 * n.y), uStorm) * crowned() + uBeam * sun * 0.72;
    c *= mix(0.62, 1.05, smoothstep(0.25, 0.85, vUp));
    #ifdef FESTIVE
    // Christmas lights: every tree around the middle of town is wrapped, and most others. A tree has one color, and some have all of them.
    if (uFestive > 0.01 && vLeaf > 0.5) {
      float pick = fract(vSeed * 13.7), hue = fract(vSeed * 47.3); bool town = distance(vPos.xz, uMiddle.xy) < uMiddle.z;
      if (pick < (town ? 0.97 : 0.66)) {
        vec3 q = vPos * 2.3, cell = floor(q), off = (fract(q) - 0.5 - 0.5 * (vec3(hash(cell), hash(cell + 7.0), hash(cell + 13.0)) - 0.5)) / 2.3;
        off -= n * dot(off, n);
        float px = max(length(dFdx(vPos)), length(dFdy(vPos))), near = 1.0 - smoothstep(0.10, 0.42, px), d = length(off), one = hash(cell + 3.0);
        float which = hue < 0.10 ? floor(one * 6.0) : hue < 0.36 ? 0.0 : hue < 0.62 ? 1.0 : hue < 0.76 ? 2.0 : hue < 0.86 ? 3.0 : hue < 0.95 ? 4.0 : 5.0;
        vec3 light = which < 0.5 ? vec3(1.0, 0.13, 0.10) : which < 1.5 ? vec3(1.0, 0.66, 0.26) : which < 2.5 ? vec3(0.88, 0.93, 1.0) : which < 3.5 ? vec3(0.16, 0.38, 1.0) : which < 4.5 ? vec3(0.10, 0.86, 0.34) : vec3(0.72, 0.26, 1.0);
        // Real bulbs beside someone, and larger ones from the air, where they would be too small to see.
        float tight = mix(2600.0, 260.0, smoothstep(4.0, 95.0, vDist)), bulb = exp(-d * d * tight) * 2.4 + exp(-d * d * tight * 0.17) * 0.8, blink = 0.82 + 0.18 * sin(uTime * (1.0 + 2.0 * one) + one * 40.0);
        // From afar the bulbs melt into a glow that is brightest where the crown faces the eye and thin at its edge.
        float body = 0.46 + 0.42 * clump, dim = mix(0.62, 1.0, exp(-vDist / 1500.0));
        c = mix(c, c * 0.45 + light * 0.09, uFestive) + light * uFestive * mix(body * dim, bulb * blink, near);
        c += vec3(0.8) * uFestive * near * exp(-d * d * tight * 5.0);
      }
    }
    #endif
    gl_FragColor = vec4(haze(c, vDist), 1.0);
  }
`;

/**
 * Lays a tree's shadow on the ground. It hides behind bumps only as if it lay half a meter higher, because the ground isn't quite as even as the shadow.
 * Really raised, it would hang in the air for someone who stands beside it. Flat land needs none of this, and its height is 0.
 * Whatever else lies there like that can say how many meters it counts as higher.
 */
export const shadowOnGround = /* glsl */ `
  void toGround(vec4 mv, float ground, float by) {
    gl_Position = projectionMatrix * mv;
    float eye = -dot(mv.xyz, viewMatrix[1].xyz);
    if (ground != 0.0 && eye > 0.0) gl_Position.z += projectionMatrix[3][2] * by / max(0.5, eye - by);
  }
  void toGround(vec4 mv, float ground) { toGround(mv, ground, 0.5); }
`;

export const treeShadowVertex = /* glsl */ `
  ${tree}
  ${shadowOnGround}
  uniform vec3 uSun;
  varying float vDist;
  void main() {
    mat2 turn;
    vec3 p = stand(shaped(position), turn);
    // Slide along the sunlight until it meets the slope.
    vec2 ray = uSun.xz / uSun.y, off = p.xz - aTree.xy;
    p.xz -= ray * (p.y - aGround.x - dot(aGround.yz, off)) / max(0.3, 1.0 - dot(aGround.yz, ray));
    p.y = aGround.x + dot(aGround.yz, p.xz - aTree.xy);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDist = -mv.z;
    toGround(mv, aGround.x);
  }
`;

export const shadowFragment = /* glsl */ `
  uniform float uStorm; uniform float uFar; uniform float uDark; uniform vec3 uGround;
  varying float vDist;
  void main() { gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(uFar * 0.4, uFar, vDist))); }
`;

/** Streets around a person. `aRoad` is how far across, how far from the nearest crossing, half the road's width, and how far along. */
export const streetVertex = /* glsl */ `
  attribute vec4 aRoad;
  varying vec4 vRoad; varying vec3 vPos; varying float vDist;
  void main() {
    vRoad = aRoad; vPos = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const streetFragment = /* glsl */ `
  ${fog}
  ${lamplight}
  ${photo}
  ${sunlight}
  uniform float uWalk; uniform float uStorm;
  varying vec4 vRoad; varying vec3 vPos; varying float vDist;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
  // 1 between a and b, with edges one pixel soft.
  float within(float x, float a, float b) { float w = max(fwidth(x), 0.001); return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }
  float stroke(vec2 p, vec2 a, vec2 b) {
    vec2 d = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0));
  }
  // White bicycle stencil with the wheels along the path.
  float bicycle(vec2 p) {
    vec2 a = vec2(-0.49, 0.17), b = vec2(0.49, 0.17), c = vec2(-0.13, 0.17);
    vec2 d = vec2(-0.33, -0.21), e = vec2(0.26, -0.21);
    float r = abs(length(vec2(abs(p.x), p.y) - b) - 0.27);
    r = min(r, min(stroke(p,a,c), stroke(p,a,d)));
    r = min(r, min(stroke(p,c,e), stroke(p,d,e)));
    r = min(r, min(stroke(p,c,vec2(-0.4,-0.35)), stroke(p,b,vec2(0.21,-0.36))));
    r = min(r, min(stroke(p,vec2(-0.5,-0.35),vec2(-0.3,-0.35)), stroke(p,vec2(0.21,-0.36),vec2(0.42,-0.36))));
    float aa = max(fwidth(p.x), fwidth(p.y));
    return 1.0 - smoothstep(0.032 - aa, 0.032 + aa, r);
  }
  void main() {
    float across = vRoad.x, free = vRoad.y, half_ = vRoad.z, along = vRoad.w, off = abs(across), close = 1.0 - smoothstep(25.0, 90.0, vDist);
    float grain = (soft(vPos.xz * 9.0) - 0.5) * close + (soft(vPos.xz * 0.35) - 0.5) * 0.9;
    vec3 c;
    if (uWalk > 2.5) {
      bool crossing = uWalk > 3.5;
      c = (crossing ? vec3(0.18, 0.45, 0.63) : vec3(0.31, 0.326, 0.335)) * (1.0 + 0.14 * grain);
      float rim = within(half_ - off, 0.06, 0.16);
      if (crossing) rim *= within(fract(along / 1.6), 0.0, 0.6);
      float mark = bicycle(vec2(mod(along + 24.0, 29.0) - 0.5, across)) * close;
      c = mix(c, vec3(0.90, 0.89, 0.84), max(rim, mark));
    } else if (uWalk > 1.5) {
      vec2 block = vPos.xz / vec2(0.65, 0.36);
      block.x += 0.5 * mod(floor(block.y), 2.0);
      float grout = max(within(fract(block.x), 0.0, 0.025), within(fract(block.y), 0.0, 0.045));
      c = vec3(0.64, 0.612, 0.567) * (1.0 + 0.10 * grain + close * (0.13 * (hash(floor(block)) - 0.5) - 0.24 * grout));
    } else if (uWalk > 0.5) {
      c = vec3(0.60, 0.59, 0.57) * (1.0 + 0.10 * grain);
      // Slabs, and a lighter curb along the road.
      vec2 slab = vec2(off - half_, along) / 1.8;
      c *= 1.0 + 0.06 * (hash(floor(slab)) - 0.5) * close;
      c *= 1.0 - 0.16 * close * max(within(fract(slab.x), 0.0, 0.02), within(fract(slab.y), 0.0, 0.02));
      c = mix(c, vec3(0.71, 0.70, 0.67), within(off - half_, 0.0, 0.32));
    } else {
      c = vec3(0.245, 0.250, 0.262) * (1.0 + 0.22 * grain);
      c *= 1.0 - 0.28 * smoothstep(half_ - 0.55, half_, off) * step(0.0, free);
      float worn = 0.72 + 0.28 * soft(vPos.xz * 3.0), line = 0.0;
      // Dashes between lanes, which stop before a crossing.
      if (half_ >= 4.0) line = max(line, within(off, -1.0, 0.07) * within(fract(along / 9.0), 0.0, 0.34) * step(7.0, free));
      if (half_ >= 6.4) line = max(line, within(abs(off - half_ * 0.5), -1.0, 0.07) * within(fract(along / 9.0), 0.0, 0.34) * step(7.0, free));
      if (half_ >= 3.0) {
        line = max(line, within(free, 1.0, 4.0) * within(fract(across / 1.3), 0.25, 0.75) * step(off, half_ - 0.5));
        line = max(line, within(free, 5.2, 5.6) * step(off, half_ - 0.4));
      }
      c = mix(c, vec3(0.80, 0.80, 0.77), line * worn * 0.85);
    }
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * (uWalk > 0.5 ? 0.85 : 0.55));
    c *= 1.0 - 0.18 * uWet * (1.0 - uSnow);
    float sunny = 1.0;
    #ifdef HILLS
    sunny = unblocked(vPos, vec3(0.0, 1.0, 0.0));
    c = mix(c, c * vec3(0.62, 0.64, 0.69), (1.0 - uStorm * 0.8) * (1.0 - sunny) * smoothstep(0.0, 0.3, uDark));
    #endif
    // Lamplight pools on the street after dark.
    vec3 lamps = lamplight(vPos);
    #ifndef LAMPS
    lamps = uNight * vec3(0.62, 0.42, 0.22) * (0.6 + 0.4 * cos(along * 0.2417));
    #endif
    lookAround(vPos, vec3(0.0));
    c *= uGround * grounded(sunny * (1.0 - uStorm)) + lamps;
    gl_FragColor = vec4(haze(c, vDist), 1.0 - smoothstep(210.0, 270.0, vDist));
  }
`;
