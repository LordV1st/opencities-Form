import { fog, shadowOnGround, sunlight } from "./shaders.ts";

/** How many pictures of a tree lie side by side. Together they show it from every side and from above. */
export const VIEWS = 8;
/** Half of what one picture shows, for a tree that is 1 tall. Its middle is halfway up. */
export const HALF = 0.56;

/** How many kinds of trees one sheet of pictures can stand for. Two kinds may share the same pictures in another color. */
export const KINDS = 8;

/** Where a tree stands: east, height above the ground's zero, south. Then how tall it is, a number that varies it, the slope of its ground and its kind. */
export const place = /* glsl */ `
  attribute vec4 aTree; attribute vec4 aGround;
  uniform float uGrown;
  uniform float uPicture[${KINDS}]; // which pictures show each kind of tree
  float pictureOf() { return uPicture[int(aGround.w)]; }
  const vec3 MIDDLE = vec3(0.0, 0.5, 0.0);
  mat2 turnOf() { float a = aTree.w * 43.0; return mat2(cos(a), sin(a), -sin(a), cos(a)); }
  vec3 sizeOf() { float wide = 0.85 + 0.4 * fract(aTree.w * 17.3); return vec3(wide, 1.0, wide) * aTree.z * uGrown; }
  vec3 footOf() { return vec3(aTree.x, aGround.x, aTree.y); }
  /** From a tree that is 1 tall to its spot on the map, and back for a direction. */
  vec3 stand(vec3 p, mat2 turn, vec3 size) { p *= size; p.xz = turn * p.xz; return p + footOf(); }
  vec3 inside(vec3 d, mat2 turn, vec3 size) { d.xz = d.xz * turn; return d / size; }
  uniform vec4 uGale; uniform float uTime; // how far gusts bend the trees to the east and south, and how far the wind has carried the gusts there
  /** How strong the gusts are at a spot, from 0 to 1, about 200 m from one to the next. */
  float gusts(vec2 at) { return 0.5 + 0.25 * (sin(at.x * 0.031 + 1.3 * sin(at.y * 0.017)) + sin(at.y * 0.027 + 1.3 * sin(at.x * 0.019))); }
  /** Where a spot of a tree on the map is while gusts bend it. The foot stays. The gusts run over the town with the wind, and small trees swing faster than tall ones. Nothing here may depend on the direction alone, or every tree would jump when the wind turns. */
  vec3 bent(vec3 p) {
    if (dot(uGale.xy, uGale.xy) < 0.000001) return p;
    float tall = max(aTree.z, 1.0), up = clamp((p.y - aGround.x) / tall, 0.0, 1.1), own = aTree.w * 40.0, swing = uTime * 9.0 / sqrt(tall) + own;
    float gust = gusts(aTree.xy - uGale.zw);
    p.xz += tall * up * up * (uGale.xy * (0.06 + 0.12 * gust + 0.04 * (0.4 + gust) * sin(swing)) + vec2(-uGale.y, uGale.x) * 0.025 * (0.4 + gust) * sin(swing * 0.73 + own));
    return p;
  }
`;

/** How thin a branch has the color of twigs, and from how thick on that of bark, for a tree that is 1 tall. */
export const THIN = 0.0006, BARKED = 0.004;
/** The color of a branch in winter, with some of the bark of its kind. Nobody measured that of twigs. `OPEN` is how much light reaches it. */
export const branch = /* glsl */ `
  const float OPEN = 0.85;
  vec3 branch(vec3 bark, float some) { return mix(vec3(0.36, 0.315, 0.28), bark * 0.9, some); }
`;

/** How many days earlier or later than others of its kind a tree may be. */
export const SPREAD = 7;
/** From how many days before the usual one until how many days after it the leaves of a tree open, and fall. */
export const OPENS = [-3, 24], FALLS = [-18, 20];
/**
 * What a day of the year does to a tree, only while a page shows one (`YEAR`). Every tree has its own week. The pictures and boughs are of trees in summer. What shows before the leaves
 * come and after they fell is in bare.ts.
 */
export const yearOf = /* glsl */ `
  #ifdef YEAR
  uniform float uDay; uniform vec3 uLeafing[${KINDS}]; uniform vec3 uAutumn[${KINDS}];
  flat varying vec4 vYear; flat varying vec3 vAutumn; // how many of its leaves are there, how fresh they are, how many have turned, and a number of its own
  /** The day that a tree has. */
  float ownDay() { return uDay + ${2 * SPREAD}.0 * (fract(aTree.w * 57.3) - 0.5); }
  void season() {
    vec3 on = uLeafing[int(aGround.w)]; float own = ownDay();
    vYear = vec4(smoothstep(on.x + ${OPENS[0]}.0, on.x + ${OPENS[1]}.0, own) * (1.0 - smoothstep(on.z + ${FALLS[0]}.0, on.z + ${FALLS[1]}.0, own)), 1.0 - smoothstep(on.x + 14.0, on.x + 52.0, own), smoothstep(on.y - 20.0, on.y + 16.0, own), fract(aTree.w * 31.7));
  }
  #endif
`;
const inYear = /* glsl */ `
  #ifdef YEAR
  flat varying vec4 vYear; flat varying vec3 vAutumn;
  /** Whether a color is a leaf and not wood. The leaves of young trees are nearly gray, but never as red and blue as bark. */
  float leafy(vec3 paint) { return clamp((2.0 * paint.g - paint.r - paint.b) / (0.2 * paint.r + 0.0001), 0.0, 1.0); }
  float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + vYear.w * 40.0) * 43758.5453); }
  /** Tufts of leaves without hard edges, as evenly spread from 0 to 1 as single dice. */
  float tufts(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return smoothstep(0.12, 0.88, mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0, 1.0)), f.x), f.y)); }
  /** The color of a leaf on that day. The second number runs from 0 to 1, because the leaves of a tree don't all turn at once. */
  vec3 colored(vec3 leaf, float which) {
    float much = dot(leaf, vec3(0.3, 0.59, 0.11));
    vec3 turned = much * mix(vAutumn, vAutumn * vec3(1.1, 0.9, 0.86), vYear.w);
    return mix(leaf * mix(vec3(1.0), vec3(1.32, 1.34, 0.98), vYear.y), turned, smoothstep(which * 0.5, which * 0.5 + 0.5, vYear.z));
  }
  /** What shows on that day of a color in a tree's picture: with the tint of its kind, how much of it is a leaf and not wood, and its number for the colors. */
  vec3 dressed(vec3 paint, vec3 tint, float green, float which) {
    // In their pictures the leaves of young trees are nearly gray. Beside trees that just turned green they would look dead.
    vec3 fresh = mix(dot(paint, vec3(0.3, 0.59, 0.11)) * vec3(0.98, 1.09, 0.62), paint, clamp((paint.g - paint.r) / (0.1 * paint.r + 0.0001), 0.0, 1.0));
    return mix(tinted(paint, tint), colored(tinted(fresh, tint), which), green);
  }
  /** Whether a leaf is there. */
  float there(float which) { return smoothstep(which * 0.8, which * 0.8 + 0.2, vYear.x); }
  #endif
`;

/** Which picture shows a tree from which side: the upper half of a ball, unfolded onto a square. The same idea as three.ez's octahedral-impostor (MIT, Andrea Gargaro). */
export const pictures = /* glsl */ `
  const float LAST = ${VIEWS - 1}.0;
  uniform vec2 uSheet; // how many shapes lie side by side and one above the other
  vec2 cellOf(vec3 d) { vec3 o = d / (abs(d.x) + abs(d.y) + abs(d.z)); return vec2(1.0 + o.x + o.z, 1.0 + o.z - o.x) * 0.5 * LAST; }
  vec3 sideOf(vec2 cell) { vec2 g = cell / LAST; vec3 d = vec3(g.x - g.y, 0.0, g.x + g.y - 1.0); d.y = 1.0 - abs(d.x) - abs(d.z); return normalize(d); }
  void axes(vec3 d, out vec3 right, out vec3 up) { right = normalize(cross(d.y > 0.999 ? vec3(-1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), d)); up = cross(d, right); }
  /** The middle of a picture on the whole sheet. */
  vec2 onSheet(vec2 cell, float shape) { return (vec2(mod(shape, uSheet.x), floor(shape / uSheet.x)) + (cell + 0.5) / ${VIEWS}.0) / uSheet; }
  /** From a spot in a picture, which runs from -HALF to HALF, to the way from its middle. */
  vec2 fromMiddle(vec2 at) { return at / ${(2 * HALF * VIEWS).toFixed(2)} / uSheet; }
`;

/** What someone sees of a tree's pictures along one ray. `picture` finds the three pictures around the direction people look from, and `seen` reads them. Leaves up close use it too, as long as they stand in for the picture. */
const toPicture = /* glsl */ `
  uniform float uScale; uniform float uSide;
  varying vec4 vAt; varying vec2 vAt3; flat varying vec4 vMiddle; flat varying vec2 vMiddle3; flat varying vec3 vWeight; flat varying vec2 vLevel; flat varying float vCrisp;
  vec2 through(vec3 cam, vec3 ray, vec3 side) { vec3 right, up; axes(side, right, up); vec3 hit = cam - ray * dot(cam, side) / dot(ray, side); return vec2(dot(hit, right), dot(hit, up)); }
  void picture(vec3 cam, vec3 ray, vec3 seen, float tall) {
    vec2 g = cellOf(seen), low = min(floor(g), LAST - 1.0), f = g - low, other = f.x > f.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0), first = low;
    // Three pictures laid over each other blur. The closest one counts for most, and the others only while it changes.
    vWeight = vec3(1.0 - max(f.x, f.y), abs(f.x - f.y), min(f.x, f.y)); vWeight *= vWeight * vWeight; vWeight /= vWeight.x + vWeight.y + vWeight.z;
    if (tall < 0.12 * uSide) { first = floor(g + 0.5); vWeight = vec3(1.0, 0.0, 0.0); }
    vAt = vec4(through(cam, ray, sideOf(first)), through(cam, ray, sideOf(low + other))); vAt3 = through(cam, ray, sideOf(low + 1.0));
    float shown = pictureOf(); vMiddle = vec4(onSheet(first, shown), onSheet(low + other, shown)); vMiddle3 = onSheet(low + 1.0, shown);
    // The level of the smaller copies, and how full a leaf's edge must be there. Small copies thin out otherwise.
    vLevel.x = clamp(log2(uSide / tall), 0.0, 4.0); vLevel.y = mix(0.5, 0.3, vLevel.x * 0.25);
    vCrisp = 0.9 * smoothstep(0.35, 0.9, tall / uSide);
  }
`;
const fromPicture = /* glsl */ `
  uniform sampler2D uTrees; uniform sampler2D uLit;
  varying vec4 vAt; varying vec2 vAt3; flat varying vec4 vMiddle; flat varying vec2 vMiddle3; flat varying vec3 vWeight; flat varying vec2 vLevel; flat varying float vCrisp;
  /** Seen from between two sides, a ray can leave a picture. Nothing is there, although the next picture on the sheet is. */
  float within(vec2 at) { return max(abs(at.x), abs(at.y)) < ${(HALF * 0.985).toFixed(4)} ? 1.0 : 0.0; }
  /** The color and how much of the pixel it covers, and the light there. */
  vec4 seen(out vec3 l) {
    vec2 first = vMiddle.xy + fromMiddle(vAt.xy); float coarse = max(vLevel.x - 1.0, 0.0);
    vec4 s = textureLod(uTrees, first, vLevel.x); l = textureLod(uLit, first, coarse).rgb;
    s.a *= within(vAt.xy);
    if (vWeight.x < 1.0) {
      vec2 second = vMiddle.zw + fromMiddle(vAt.zw), third = vMiddle3 + fromMiddle(vAt3);
      vec4 b = textureLod(uTrees, second, vLevel.x), c = textureLod(uTrees, third, vLevel.x);
      vec3 a = vec3(s.a, b.a * within(vAt.zw), c.a * within(vAt3)), w = vWeight * (a + 0.001);
      w /= w.x + w.y + w.z;
      s = vec4(s.rgb * w.x + b.rgb * w.y + c.rgb * w.z, dot(vWeight, a));
      l = l * w.x + textureLod(uLit, second, coarse).rgb * w.y + textureLod(uLit, third, coarse).rgb * w.z;
      if (w.y > max(w.x, w.z)) first = second; else if (w.z > w.x) first = third;
    }
    // What a picture loses when it is stretched or laid over another: the difference between a leaf and the leaves around it.
    vec3 around = textureLod(uTrees, first, vLevel.x + 2.0).rgb;
    s.rgb = clamp(s.rgb + (s.rgb - around) * vCrisp, s.rgb * 0.45, s.rgb * 1.7);
    return s;
  }
`;

/** How much of a pixel the branches of a tree without its leaves cover, from the pictures of them that bare.ts takes, from the same sides as the others. */
const bareSeen = /* glsl */ `
  uniform sampler2D uBare; uniform float uFiner; // and by how many steps the other pictures are finer
  float bareSeen() {
    float level = max(vLevel.x - uFiner, 0.0), much = vWeight.x * within(vAt.xy) * textureLod(uBare, vMiddle.xy + fromMiddle(vAt.xy), level).r;
    if (vWeight.x < 1.0) much += vWeight.y * within(vAt.zw) * textureLod(uBare, vMiddle.zw + fromMiddle(vAt.zw), level).r + vWeight.z * within(vAt3) * textureLod(uBare, vMiddle3 + fromMiddle(vAt3), level).r;
    return much;
  }
`;

/** How near a tree has to be until all of its leaves are its own. At 1 it would only just get the first. */
export const GROWN = 0.42;
/**
 * Which trees stand close enough for their real shape. Among many trees, one is always about to change, so nobody may notice when. On the way closer, boughs first grow out of the
 * picture one after the other, in the picture's own light. Only when all are there the picture fades, and the light inside the crown takes over.
 */
export const closeness = /* glsl */ `
  uniform float uClose; // how many times its own height away a tree gets its first real leaves
  float nearness(float away) { return away / max(aTree.z * uClose, 0.01); }
  /** How much of a tree without leaves is still its picture, all of it at once. The rest is its own wood. */
  float pictured(float near) { return smoothstep(0.76, 1.0, near); }
`;
/** How much sun and sky a spot of a tree gets past the houses and the other trees. Its own crown is left out, because the pictures and the grid of light inside it already know that. */
export const sunny = /* glsl */ `
  vec2 sunnyAt(vec3 p, vec3 middle) {
    vec3 q = mix(p, middle, 0.4);
    lookAround(p, q + uSun * aTree.z * 0.6, p.y - aGround.x);
    return vec2(reached(q, vec3(0.0)), crowned());
  }
`;
/**
 * How far a bough up close swings in an ordinary wind. `much` is how far its tip goes in a usual breeze. It moves with gusts of the same kind as those that bend whole trees, only smaller ones, about 60 m from one to the next.
 * The directions belong to the bough and not to the wind, or all of them would jump when it turns.
 */
export const swing = /* glsl */ `
  uniform float uSway;
  vec3 swung(vec3 p, float much, float own) {
    float gust = gusts((p.xz - uGale.zw) * 3.5), a = uTime * (1.5 + 1.1 * own) + 40.0 * (own + aTree.w), b = uTime * (6.0 + 3.0 * own) + 70.0 * own;
    vec3 way = vec3(sin(a), 0.55 * sin(a * 1.37 + 1.0), cos(a * 0.83)) + 0.4 * gust * sin(b) * vec3(0.8, 0.9, -0.6);
    return p + way * much * uSway * (0.3 + 1.2 * gust);
  }
`;
export const grain = /* glsl */ `float grain() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }`;

/** How leaves and bark look in the light: their own color, from where light reaches a spot, how open that spot is, a number that varies the tree, and how much sun and sky the houses and trees around leave it. */
export const look = /* glsl */ `
  uniform float uStorm;
  vec3 lit(vec3 paint, vec3 from, float open, float seed, vec2 sunny, vec3 eye) {
    paint *= mix(vec3(0.90, 0.94, 0.96), vec3(1.10, 1.05, 0.98), seed);
    paint = mix(paint, vec3(0.93, 0.95, 0.98), uSnow * smoothstep(0.1, 0.8, from.y) * 0.85);
    // Light comes in through a cone. The sun reaches a leaf when it stands inside that cone, and shines through a little from behind.
    float at = dot(from, uSun), rim = sqrt(max(1.0 - open * open, 0.0));
    float sun = smoothstep(-0.42, 0.34, at - rim) * (0.45 + 0.55 * max(at, 0.0)) + 0.34 * open * pow(max(dot(-eye, uSun), 0.0), 2.0);
    vec3 sky = uShade * overcast(mix(vec3(0.11, 0.13, 0.155), vec3(0.98, 1.05, 1.12), open * sqrt(open)), uStorm) * (0.84 + 0.16 * from.y) * sunny.y;
    vec3 c = paint * 1.1 * (sky + uBeam * sun * sunny.x * (1.0 - uStorm * 0.75) * 1.2);
    // With the sun behind the viewer a whole crown is lit and would look bleached, so the brightest leaves are held back.
    return c / (1.0 + 0.5 * max(dot(c, vec3(0.21, 0.72, 0.07)) - 0.15, 0.0) * (1.0 - uSnow));
  }
  // The tint of a kind is for its leaves. Wood has more red than green, and keeps its own color.
  vec3 tinted(vec3 paint, vec3 tint) { return paint * mix(vec3(1.0), tint, clamp((paint.g - paint.r) / (0.1 * paint.r + 0.0001), 0.0, 1.0)); }
`;
/** The direction light comes from, as the pictures keep it, for a tree that is turned. */
const direction = /* glsl */ `
  vec3 fromLit(vec3 l, vec2 turn) {
    vec2 f = l.rb * 2.0 - 1.0; vec3 n = vec3(f.x, 1.0 - abs(f.x) - abs(f.y), f.y);
    if (n.y < 0.0) n.xz = (1.0 - abs(n.zx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.z >= 0.0 ? 1.0 : -1.0);
    n = normalize(n); n.xz = mat2(turn.x, turn.y, -turn.y, turn.x) * n.xz; return n;
  }
`;
/** Leaf edges take part of a pixel, where the canvas smooths edges. Without that they are cut. */
export const edge = /* glsl */ `
  float covered(float a, float cut) { return clamp((a - cut) / max(fwidth(a), 0.02) + 0.5, 0.0, 1.0); }
`;

/** How far the tip of a bough swings in a usual breeze, in heights of its tree. A bough is about an eighth of that long. */
export const SWING = "0.005";

/** Trees up close. With `GROWN` for those that have all of their own leaves, which leaves out the pictures. Those are drawn as wood and as leaves, because the graphics chip skips wood that something hides, but nothing behind a cutout: `LEAF` says which one it is. */
export const closeTreeVertex = /* glsl */ `
  ${fog}
  ${sunlight}
  ${place}
  ${sunny}
  ${swing}
  #ifndef GROWN
  ${closeness}
  ${pictures}
  ${toPicture}
  flat varying float vOwn;
  #endif
  uniform vec3 uBark[${KINDS}]; uniform vec3 uTint[${KINDS}];
  attribute vec3 aLeaf; // where on the sheet of boughs, and 0 for wood or 1 to 2 for leaves, in the order they grow
  #ifndef GROWN
  attribute vec3 aFoot; // where a bough grows from
  #endif
  ${yearOf}
  varying vec4 vIn; varying vec3 vPos; varying vec3 vNormal2; varying float vDist; varying vec3 vLeaf; varying vec2 vSunny; flat varying vec4 vBark; flat varying vec4 vTurn; flat varying vec3 vTint;
  void main() {
    #ifdef YEAR
    // With few leaves people see through a crown, so every bough behind it is drawn too. Half of them are enough then, and none without leaves.
    season(); vAutumn = uAutumn[int(aGround.w)];
    if (aLeaf.z > 0.5 && (vYear.x <= 0.0 || aLeaf.z - 1.0 > mix(0.5, 1.0, smoothstep(0.0, 0.4, vYear.x)))) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    #endif
    mat2 turn = turnOf(); vec3 size = sizeOf(), middle = stand(MIDDLE, turn, size), p = position; float fades = 1.0, sways = 1.0;
    #ifndef GROWN
    vec3 cam = inside(cameraPosition - middle, turn, size), d = normalize(cam); float away = distance(cameraPosition, middle), at = nearness(away), first = max(aLeaf.z - 1.0, 0.0) * 0.65;
    float here = 1.0 - pictured(at), own = 1.0 - smoothstep(${GROWN}, 0.8, at);
    // A bough that hasn't grown yet has no size, so nothing is worked out for its corners, above all no shadow.
    if (here <= first) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    p = mix(aFoot, position, smoothstep(first, first + 0.35, here));
    // A picture stands still, so a bough begins to move as its own leaves come.
    vOwn = sways = smoothstep(first, first + 0.35, own); if (aLeaf.z < 0.5) fades = smoothstep(0.6, 1.0, here);
    #ifdef YEAR
    if (vYear.x <= 0.0) fades = here;
    #endif
    picture(cam, p - MIDDLE - cam, normalize(vec3(d.x, max(d.y, 0.02), d.z)), uScale * ${(2 * HALF).toFixed(2)} * aTree.z / away);
    #endif
    vPos = bent(stand(p, turn, size));
    // The foot of a bough stays, and so does wood. The sheet knows the upper edge of a card.
    if (sways > 0.0 && aLeaf.z > 0.5 && fract(aLeaf.y * 2.0) > 0.5) vPos = swung(vPos, ${SWING} * size.y * sways, aLeaf.z - 1.0);
    vIn = vec4(position, pictureOf()); vTint = uTint[int(aGround.w)];
    vNormal2 = normal; vNormal2.xz = turn * normal.xz;
    vLeaf = aLeaf; vBark = vec4(uBark[int(aGround.w)], size.y); vTurn = vec4(turn[0], fract(aTree.w * 91.7), fades);
    vSunny = sunnyAt(vPos, middle);
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const closeTreeFragment = /* glsl */ `
  ${fog}
  ${look}
  ${edge}
  precision highp sampler3D;
  #ifndef GROWN
  ${direction}
  ${grain}
  ${pictures}
  ${fromPicture}
  flat varying float vOwn;
  #endif
  ${inYear}
  uniform sampler2D uBoughs; uniform sampler2D uBarkPicture; uniform sampler3D uInside; uniform float uKinds;
  varying vec4 vIn; varying vec3 vPos; varying vec3 vNormal2; varying float vDist; varying vec3 vLeaf; varying vec2 vSunny; flat varying vec4 vBark; flat varying vec4 vTurn; flat varying vec3 vTint;
  void main() {
    #ifndef GROWN
    #ifdef YEAR
    // Without leaves, wood leaves out just those pixels that its picture still has.
    if (vYear.x <= 0.0 && grain() < 1.0 - vTurn.w) discard;
    if (vYear.x > 0.0)
    #endif
    if (vTurn.w < 1.0 && grain() >= vTurn.w) discard;
    #endif
    vec3 eye = normalize(cameraPosition - vPos), face = normalize(cross(dFdx(vPos), dFdy(vPos))), paint; float cover = 1.0;
    #ifdef YEAR
    float which = 0.5; // the leaf's number
    #endif
    bool leaf = LEAF;
    // Half of a card is empty, so nothing else is worked out before that is known.
    if (leaf) {
      vec4 bough = texture2D(uBoughs, vLeaf.xy);
      vec2 texel = fwidth(vLeaf.xy) * vec2(textureSize(uBoughs, 0));
      paint = tinted(bough.rgb, vTint); cover = covered(bough.a, mix(0.5, 0.3, smoothstep(1.0, 12.0, max(texel.x, texel.y))));
      // A card seen from its edge would give itself away as a line.
      cover *= smoothstep(0.1, 0.4, abs(dot(face, eye)));
      if (cover < 0.1) discard;
      #ifdef YEAR
      // Every leaf falls by itself. The stems in the picture go with the last ones, because the tree has twigs of its own then.
      float green = leafy(bough.rgb); which = dice(floor(vLeaf.xy * vec2(textureSize(uBoughs, 0)) / 9.0));
      cover *= mix(smoothstep(0.0, 0.3, vYear.x), there(which), green);
      if (cover < 0.1) discard;
      paint = dressed(bough.rgb, vTint, green, which);
      #endif
    }
    // Bark is laid on from two sides, 70 cm wide, whichever a face looks to more.
    else paint = vBark.rgb * texture2D(uBarkPicture, (abs(face.x) > abs(face.z) ? vPos.zy : vPos.xy) / 0.7).rgb * 1.7;
    // The light inside the crown comes from one grid for all cards. It is read a little inside each shape's own part.
    vec3 in3 = vec3(vIn.x / ${(2 * HALF).toFixed(2)} + 0.5, vIn.y / ${(2 * HALF).toFixed(2)}, vIn.z / ${(2 * HALF).toFixed(2)} + 0.5);
    vec4 light = texture(uInside, vec3(in3.xz, (clamp(in3.y, 0.032, 0.968) + floor(vIn.w + 0.5)) / uKinds));
    vec3 n = normalize(light.xyz * 2.0 - 1.0); n.xz = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * n.xz;
    // People see the side of a leaf that looks at them, so light from behind the tree hardly reaches it.
    n = normalize(n + eye * 0.5);
    if (!leaf) n = normalize(n * 0.5 + normalize(vNormal2));
    #ifdef YEAR
    // Without leaves the sky reaches every branch.
    light.a = mix(max(light.a, 0.8), light.a, vYear.x);
    #endif
    vec3 color = lit(paint, n, light.a, vTurn.z, vSunny, eye);
    #ifndef GROWN
    // A bough that has just grown shows what the picture showed there. One after the other, they change to their own leaves.
    if (vOwn < 1.0 && leaf) {
      vec3 l; vec4 was = seen(l), then = vec4(tinted(was.rgb, vTint), 1.0);
      #ifdef YEAR
      then.rgb = dressed(was.rgb, vTint, leafy(was.rgb), which);
      #endif
      color = mix(lit(then.rgb, fromLit(l, vTurn.xy), l.g, vTurn.z, vSunny, eye), color, vOwn);
    }
    #endif
    gl_FragColor = vec4(haze(color, vDist), cover);
  }
`;

/** A tree as a card that faces the camera. It blends the three pictures around the direction people look from. Only a tiny one takes the closest, where nobody sees it change. */
export const cardVertex = /* glsl */ `
  ${fog}
  ${sunlight}
  ${place}
  ${sunny}
  ${closeness}
  ${pictures}
  ${toPicture}
  uniform float uWide[${KINDS}]; uniform vec3 uTint[${KINDS}];
  varying vec3 vPos; varying float vDist; varying vec2 vSunny; flat varying vec4 vTurn; flat varying vec3 vTint;
  ${yearOf}
  #ifdef YEAR
  ${branch}
  uniform vec3 uBark[${KINDS}]; uniform float uBarked[${KINDS}]; // and how much of the branches has its color
  varying vec2 vCard; // where a spot of the card is
  flat varying vec4 vBranches; // the color of the branches, and whether they still show here
  #endif
  void main() {
    mat2 turn = turnOf(); vec3 size = sizeOf(), middle = stand(MIDDLE, turn, size), right, up;
    float away = distance(cameraPosition, middle), near = nearness(away), shown = smoothstep(0.5, 0.76, near);
    #ifdef YEAR
    // The branches of its own take over all at once from those in the picture, while leaves do it one bough after the other.
    season(); vBranches = vec4(branch(uBark[int(aGround.w)], uBarked[int(aGround.w)]), pictured(near));
    if (vYear.x <= 0.0) shown = vBranches.w;
    #endif
    vec3 cam = inside(cameraPosition - middle, turn, size), d = normalize(cam), seen = normalize(vec3(d.x, max(d.y, 0.02), d.z));
    axes(d, right, up);
    vec3 p = right * position.x * uWide[int(aGround.w)] + up * position.y * ${(HALF * 0.97).toFixed(3)}, ray = p - cam;
    vPos = bent(stand(p + MIDDLE, turn, size));
    picture(cam, ray, seen, uScale * ${(2 * HALF).toFixed(2)} * aTree.z / away);
    vTurn = vec4(turn[0], fract(aTree.w * 91.7), shown); vTint = uTint[int(aGround.w)];
    vSunny = sunnyAt(vPos, middle);
    #ifdef YEAR
    vAutumn = uAutumn[int(aGround.w)]; vCard = vec2(position.x * uWide[int(aGround.w)], position.y * ${(HALF * 0.97).toFixed(3)});
    #endif
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = shown > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const cardFragment = /* glsl */ `
  ${fog}
  ${look}
  ${direction}
  ${edge}
  ${grain}
  ${pictures}
  ${fromPicture}
  ${inYear}
  #ifdef YEAR
  varying vec2 vCard; flat varying vec4 vBranches;
  ${branch} ${bareSeen}
  #endif
  varying vec3 vPos; varying float vDist; varying vec2 vSunny; flat varying vec4 vTurn; flat varying vec3 vTint;
  void main() {
    if (vTurn.w < 1.0 && grain() >= vTurn.w) discard;
    vec3 l; vec4 s = seen(l); float cover = covered(s.a, vLevel.y), open = l.g;
    #ifndef YEAR
    if (cover < 0.1) discard;
    vec3 paint = tinted(s.rgb, vTint);
    #else
    // Leaves come and go in tufts. Where a tree is too small on the screen for them, all of it changes a little.
    float px = length(fwidth(vCard.xy)) * 0.7, bare = vYear.x < 1.0 && grain() < vBranches.w ? bareSeen() : 0.0;
    // Half of a card is empty, so nothing else is worked out before that is known.
    if (cover < 0.1 && bare < 0.02) discard;
    float green = leafy(s.rgb), tiny = smoothstep(0.006, 0.014, px), which = 0.5, stays = vYear.x;
    if (tiny < 1.0 && vYear.x > 0.0) { which = mix(tufts(vCard.xy * 34.0) * 0.6 + tufts(vCard.yx * 81.0) * 0.4, 0.5, tiny); stays = mix(there(which), vYear.x, tiny); }
    vec3 paint = dressed(s.rgb, vTint, green, which);
    if (vYear.x < 1.0) {
      cover *= mix(1.0, stays, green);
      // Between the leaves that are left, and where there are none, the same branches show as up close.
      bare *= 1.0 - cover;
      float wooden = (bare + cover * (1.0 - green) * (1.0 - vYear.x)) / max(cover + bare, 0.001);
      paint = mix(paint, vBranches.rgb, wooden); open = mix(l.g, OPEN, wooden);
      cover += bare;
      // The canvas knows only a few steps between nothing and all of a pixel.
      if (cover < 0.9) cover += (grain() - 0.5) * 0.25;
    }
    if (cover < 0.1) discard;
    #endif
    gl_FragColor = vec4(haze(lit(paint, fromLit(l, vTurn.xy), open, vTurn.z, vSunny, normalize(cameraPosition - vPos)), vDist), cover);
  }
`;

/** A tree's shadow is its picture from the sun's side, laid along the ground. */
export const cardShadowVertex = /* glsl */ `
  ${place}
  ${shadowOnGround}
  ${pictures}
  uniform float uWide[${KINDS}]; uniform vec3 uSun;
  varying float vDist; varying vec2 vAt;
  ${yearOf}
  vec3 laid(vec3 p) {
    vec2 ray = uSun.xz / uSun.y, off = p.xz - aTree.xy;
    p.xz -= ray * (p.y - aGround.x - dot(aGround.yz, off)) / max(0.3, 1.0 - dot(aGround.yz, ray));
    return p;
  }
  void main() {
    mat2 turn = turnOf(); vec3 size = sizeOf(), d = normalize(inside(uSun, turn, size)), right, up;
    vec2 cell = floor(cellOf(vec3(d.x, max(d.y, 0.02), d.z)) + 0.5);
    axes(sideOf(cell), right, up);
    vec2 at = position.xy * vec2(uWide[int(aGround.w)], ${(HALF * 0.97).toFixed(3)});
    vAt = onSheet(cell, pictureOf()) + fromMiddle(at);
    vec3 p = laid(bent(stand(MIDDLE + right * at.x + up * at.y, turn, size)));
    // The picture is from almost the sun's side. This keeps the foot of the shadow at the foot of the tree.
    p.xz += aTree.xy - laid(stand(MIDDLE - right * dot(right, MIDDLE) - up * dot(up, MIDDLE), turn, size)).xz;
    p.y = aGround.x + dot(aGround.yz, p.xz - aTree.xy);
    #ifdef YEAR
    season();
    #endif
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDist = -mv.z;
    toGround(mv, aGround.x);
  }
`;
export const cardShadowFragment = /* glsl */ `
  uniform sampler2D uTrees; uniform float uStorm; uniform float uFar; uniform float uDark; uniform vec3 uGround;
  varying float vDist; varying vec2 vAt;
  #ifdef YEAR
  flat varying vec4 vYear; uniform sampler2D uBare;
  #endif
  void main() {
    float full = texture2D(uTrees, vAt, -0.5).a < 0.4 ? 0.0 : 1.0;
    #ifdef YEAR
    full = vYear.x < 1.0 ? max(full * vYear.x, 0.85 * (1.0 - vYear.x) * texture2D(uBare, vAt, -0.5).r) : full;
    #endif
    if (full < 0.02) discard;
    gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, full * uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(uFar * 0.4, uFar, vDist)));
  }
`;
