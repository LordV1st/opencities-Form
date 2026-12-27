import { fog, sunlight } from "./shaders.ts";

/** How many pictures of a tree lie side by side. Together they show it from every side and from above. */
export const VIEWS = 8;
/** Half of what one picture shows, for a tree that is 1 tall. Its middle is halfway up. */
export const HALF = 0.56;

/** Where a tree stands: east, height above the ground's zero, south. Then how tall it is, a number that varies it, the slope of its ground and its shape. */
const place = /* glsl */ `
  attribute vec4 aTree; attribute vec4 aGround;
  uniform float uGrown;
  const vec3 MIDDLE = vec3(0.0, 0.5, 0.0);
  mat2 turnOf() { float a = aTree.w * 43.0; return mat2(cos(a), sin(a), -sin(a), cos(a)); }
  vec3 sizeOf() { float wide = 0.85 + 0.4 * fract(aTree.w * 17.3); return vec3(wide, 1.0, wide) * aTree.z * uGrown; }
  vec3 footOf() { return vec3(aTree.x, aGround.x, aTree.y); }
  /** From a tree that is 1 tall to its spot on the map, and back for a direction. */
  vec3 stand(vec3 p, mat2 turn, vec3 size) { p *= size; p.xz = turn * p.xz; return p + footOf(); }
  vec3 inside(vec3 d, mat2 turn, vec3 size) { d.xz = d.xz * turn; return d / size; }
`;

/** Which picture shows a tree from which side: the upper half of a ball, unfolded onto a square. The same idea as three.ez's octahedral-impostor (MIT, Andrea Gargaro). */
const pictures = /* glsl */ `
  const float LAST = ${VIEWS - 1}.0;
  uniform vec2 uSheet; // how many shapes lie side by side and one above the other
  vec2 cellOf(vec3 d) { vec3 o = d / (abs(d.x) + abs(d.y) + abs(d.z)); return vec2(1.0 + o.x + o.z, 1.0 + o.z - o.x) * 0.5 * LAST; }
  vec3 sideOf(vec2 cell) { vec2 g = cell / LAST; vec3 d = vec3(g.x - g.y, 0.0, g.x + g.y - 1.0); d.y = 1.0 - abs(d.x) - abs(d.z); return normalize(d); }
  void axes(vec3 d, out vec3 right, out vec3 up) { right = normalize(cross(d.y > 0.999 ? vec3(-1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), d)); up = cross(d, right); }
  /** A spot in a picture, from -HALF to HALF, on the whole sheet. */
  vec2 onSheet(vec2 at, vec2 cell, float shape) { return (vec2(mod(shape, uSheet.x), floor(shape / uSheet.x)) + (cell + at / ${(2 * HALF).toFixed(2)} + 0.5) / ${VIEWS}.0) / uSheet; }
`;

/** Which trees stand close enough for their real shape. Both kinds cross over with a fine grain in between, so no tree pops. */
const closeness = /* glsl */ `
  uniform float uClose; // how many times its own height away a tree turns into a picture
  float pictured(float away) { return smoothstep(0.9, 1.0, away / max(aTree.z * uClose, 0.01)); }
`;
const grain = /* glsl */ `float grain() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }`;

/** How leaves and bark look in the light. \`tone\` is how bright a leaf is, with the shade inside the crown. Wood lies below 0.28. */
const look = /* glsl */ `
  uniform float uStorm;
  vec3 lit(float tone, vec3 n, float seed, float sunny, vec3 eye) {
    float leaf = smoothstep(0.24, 0.32, tone), bright = max(tone - 0.3, 0.0) / 0.7;
    vec3 green = mix(vec3(0.205, 0.26, 0.142), vec3(0.325, 0.352, 0.20), seed) * (0.36 + 1.5 * bright);
    // Young outer leaves are a little more yellow than old ones in the shade.
    green *= mix(vec3(0.92, 1.0, 1.06), vec3(1.06, 1.02, 0.92), smoothstep(0.15, 0.75, bright));
    vec3 c = mix(vec3(0.33, 0.29, 0.245) * (0.45 + tone * 3.2), green, leaf);
    c = mix(c, vec3(0.93, 0.95, 0.98), uSnow * smoothstep(-0.1, 0.6, n.y + (bright - 0.5) * 0.6) * 0.85);
    // Leaves let some sunlight through, so a crown glows softly against the sun.
    float facing = max(dot(n, uSun) * 0.72 + 0.28, 0.0), through = leaf * 0.3 * pow(max(dot(-eye, uSun), 0.0), 3.0);
    float sun = (facing + through) * (1.0 - uStorm * 0.75) * sunny;
    return c * (uShade * mix(vec3(0.46, 0.50, 0.57), vec3(0.66, 0.70, 0.76), 0.5 + 0.5 * n.y) + uBeam * sun * 0.86);
  }
`;
/** The same for pictures made in Blender: their own color, from where light reaches a spot, and how much of it. */
const painted = /* glsl */ `
  uniform sampler2D uLit; uniform float uStorm; uniform vec4 uTint; // the last number holds how strongly colors stay
  vec3 paintedLit(vec3 paint, vec3 from, float open, float seed, float sunny, vec3 eye) {
    float gray = dot(paint, vec3(0.3, 0.59, 0.11));
    paint = mix(vec3(gray), paint, uTint.w) * uTint.rgb * mix(vec3(0.90, 0.94, 0.96), vec3(1.10, 1.05, 0.98), seed);
    // Light comes in through a cone. The sun reaches a leaf when it stands inside, and shines through a little from behind.
    float at = dot(from, uSun), cone = sqrt(max(1.0 - open * open, 0.0));
    float sun = smoothstep(-0.42, 0.34, at - cone) * (0.45 + 0.55 * max(at, 0.0)) + 0.16 * open * pow(max(dot(-eye, uSun), 0.0), 3.0);
    vec3 c = mix(paint, vec3(0.93, 0.95, 0.98), uSnow * smoothstep(0.1, 0.8, from.y) * 0.85);
    return c * (uShade * mix(vec3(0.20, 0.23, 0.26), vec3(0.80, 0.86, 0.92), open) * (0.85 + 0.15 * from.y) + uBeam * sun * sunny * (1.0 - uStorm * 0.75) * 1.25);
  }
`;
/** Leaf edges take part of a pixel, where the canvas smooths edges. Without that they are cut. */
const edge = /* glsl */ `
  float covered(float a, float cut) { return clamp((a - cut) / max(fwidth(a), 0.02) + 0.5, 0.0, 1.0); }
`;

export const closeTreeVertex = /* glsl */ `
  ${fog}
  ${sunlight}
  ${place}
  ${closeness}
  attribute vec4 aLeaf; // where on the sheet of leaves, how much light reaches it, and 1 for a leaf or 0 for wood
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist; varying vec4 vLeaf; varying float vSunny; flat varying float vSeed; flat varying float vGone;
  void main() {
    mat2 turn = turnOf(); vec3 size = sizeOf(), middle = stand(MIDDLE, turn, size);
    vPos = stand(position, turn, size);
    vNormal2 = normal; vNormal2.xz = turn * normal.xz;
    vLeaf = aLeaf; vSeed = fract(aTree.w * 91.7); vGone = pictured(distance(cameraPosition, middle));
    vSunny = reached(mix(vPos, middle, 0.4), vec3(0.0));
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = vGone < 1.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const closeTreeFragment = /* glsl */ `
  ${fog}
  ${look}
  ${edge}
  ${grain}
  uniform sampler2D uLeaves;
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist; varying vec4 vLeaf; varying float vSunny; flat varying float vSeed; flat varying float vGone;
  void main() {
    if (vGone > 0.0 && grain() < vGone) discard;
    vec3 n = normalize(vNormal2), eye = normalize(cameraPosition - vPos);
    vec4 leaf = texture2D(uLeaves, vLeaf.xy);
    vec2 texel = fwidth(vLeaf.xy) * vec2(768.0, 256.0);
    float cover = vLeaf.w > 0.5 ? covered(leaf.a, mix(0.5, 0.3, smoothstep(1.0, 12.0, max(texel.x, texel.y)))) : 1.0;
    if (cover < 0.1) discard;
    float tone = vLeaf.w > 0.5 ? 0.3 + 0.7 * min(leaf.r * vLeaf.z, 1.0) : 0.22 * vLeaf.z;
    gl_FragColor = vec4(haze(lit(tone, n, vSeed, vSunny, eye), vDist), cover);
  }
`;

/** Takes the pictures: every view of one shape in one go, each drawn into its own square. */
export const snapVertex = /* glsl */ `
  ${pictures}
  attribute vec4 aLeaf; attribute vec2 aCell;
  varying vec3 vNormal2; varying vec4 vLeaf; varying vec2 vAt;
  void main() {
    vec3 d = sideOf(aCell), right, up, p = position - vec3(0.0, 0.5, 0.0);
    axes(d, right, up);
    vAt = vec2(dot(p, right), dot(p, up)); vNormal2 = normal; vLeaf = aLeaf;
    vec2 at = (aCell + vAt / ${(2 * HALF).toFixed(2)} + 0.5) / ${VIEWS}.0;
    gl_Position = vec4(at * 2.0 - 1.0, -dot(p, d), 1.0);
  }
`;
export const snapFragment = /* glsl */ `
  uniform sampler2D uLeaves;
  varying vec3 vNormal2; varying vec4 vLeaf; varying vec2 vAt;
  void main() {
    if (max(abs(vAt.x), abs(vAt.y)) > ${(HALF * 0.98).toFixed(3)}) discard;
    vec4 leaf = textureLod(uLeaves, vLeaf.xy, 1.5);
    if (vLeaf.w > 0.5 && leaf.a < 0.45) discard;
    vec3 n = normalize(vNormal2); n /= abs(n.x) + abs(n.y) + abs(n.z);
    vec2 flatN = n.y >= 0.0 ? n.xz : (1.0 - abs(n.zx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.z >= 0.0 ? 1.0 : -1.0);
    gl_FragColor = vec4(vLeaf.w > 0.5 ? 0.3 + 0.7 * min(leaf.r * vLeaf.z, 1.0) : 0.22 * vLeaf.z, flatN * 0.5 + 0.5, 1.0);
  }
`;
/** Makes the pictures half as wide, which smooths them, and lays them on the sheet. */
export const layVertex = /* glsl */ `varying vec2 vAt; uniform vec4 uSpot; void main() { vAt = uv; gl_Position = vec4((uSpot.xy + uv) / uSpot.zw * 2.0 - 1.0, 0.0, 1.0); }`;
export const layFragment = /* glsl */ `
  uniform sampler2D uBig; varying vec2 vAt;
  void main() {
    vec2 px = 0.5 / vec2(textureSize(uBig, 0));
    vec4 sum = vec4(0.0);
    // Only what is there counts, so an edge keeps the color of its leaves.
    for (int i = 0; i < 4; i++) { vec4 c = texture2D(uBig, vAt + px * vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0)); sum += vec4(c.rgb * c.a, c.a); }
    gl_FragColor = sum.a > 0.0 ? vec4(sum.rgb / sum.a, sum.a / 4.0) : vec4(0.42, 0.5, 0.5, 0.0);
  }
`;

/** A tree as a card that faces the camera. Nearby it blends the three pictures around the direction people look from, farther away it takes the closest. */
export const cardVertex = /* glsl */ `
  ${fog}
  ${sunlight}
  ${place}
  ${closeness}
  ${pictures}
  uniform float uWide[6]; uniform float uScale; uniform float uSide;
  varying vec3 vPos; varying float vDist; varying float vSunny; varying vec4 vAt; varying vec2 vAt3; flat varying vec3 vWeight; flat varying vec4 vTurn; flat varying vec2 vLevel;
  vec2 through(vec3 cam, vec3 ray, vec3 side) { vec3 right, up; axes(side, right, up); vec3 hit = cam - ray * dot(cam, side) / dot(ray, side); return vec2(dot(hit, right), dot(hit, up)); }
  void main() {
    mat2 turn = turnOf(); vec3 size = sizeOf(), middle = stand(MIDDLE, turn, size), right, up;
    float away = distance(cameraPosition, middle), shown = pictured(away);
    vec3 cam = inside(cameraPosition - middle, turn, size), d = normalize(cam), seen = normalize(vec3(d.x, max(d.y, 0.02), d.z));
    axes(d, right, up);
    vec3 p = right * position.x * uWide[int(aGround.w)] + up * position.y * ${(HALF * 0.97).toFixed(3)}, ray = p - cam;
    vPos = stand(p + MIDDLE, turn, size);
    vec2 g = cellOf(seen), low = min(floor(g), LAST - 1.0), f = g - low, other = f.x > f.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vWeight = vec3(1.0 - max(f.x, f.y), abs(f.x - f.y), min(f.x, f.y));
    float tall = uScale * ${(2 * HALF).toFixed(2)} * aTree.z / away;
    vec2 first = low;
    if (tall < 0.6 * uSide) { first = floor(g + 0.5); vWeight = vec3(1.0, 0.0, 0.0); }
    vAt = vec4(onSheet(through(cam, ray, sideOf(first)), first, aGround.w), onSheet(through(cam, ray, sideOf(low + other)), low + other, aGround.w));
    vAt3 = onSheet(through(cam, ray, sideOf(low + 1.0)), low + 1.0, aGround.w);
    // The level of the smaller copies, and how full a leaf's edge must be there. Small copies thin out otherwise.
    vLevel.x = clamp(log2(uSide / tall), 0.0, 4.0); vLevel.y = mix(0.5, 0.3, vLevel.x * 0.25);
    vTurn = vec4(turn[0], fract(aTree.w * 91.7), shown);
    vSunny = reached(mix(vPos, middle, 0.4), vec3(0.0));
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = shown > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const cardFragment = /* glsl */ `
  ${fog}
  #ifdef PAINTED
  ${painted}
  #else
  ${look}
  #endif
  ${edge}
  ${grain}
  uniform sampler2D uTrees;
  varying vec3 vPos; varying float vDist; varying float vSunny; varying vec4 vAt; varying vec2 vAt3; flat varying vec3 vWeight; flat varying vec4 vTurn; flat varying vec2 vLevel;
  void main() {
    if (vTurn.w < 1.0 && grain() >= vTurn.w) discard;
    vec4 s = textureLod(uTrees, vAt.xy, vLevel.x);
    if (vWeight.x < 1.0) {
      vec4 b = textureLod(uTrees, vAt.zw, vLevel.x), c = textureLod(uTrees, vAt3, vLevel.x);
      vec3 w = vWeight * (vec3(s.a, b.a, c.a) + 0.001);
      s = vec4((s.rgb * w.x + b.rgb * w.y + c.rgb * w.z) / (w.x + w.y + w.z), dot(vWeight, vec3(s.a, b.a, c.a)));
    }
    float cover = covered(s.a, vLevel.y);
    if (cover < 0.1) discard;
    #ifdef PAINTED
    vec4 l = textureLod(uLit, vAt.xy, vLevel.x);
    if (vWeight.x < 1.0) l = l * vWeight.x + textureLod(uLit, vAt.zw, vLevel.x) * vWeight.y + textureLod(uLit, vAt3, vLevel.x) * vWeight.z;
    vec2 f = l.rg * 2.0 - 1.0;
    #else
    vec2 f = s.gb * 2.0 - 1.0;
    #endif
    vec3 n = vec3(f.x, 1.0 - abs(f.x) - abs(f.y), f.y);
    if (n.y < 0.0) n.xz = (1.0 - abs(n.zx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.z >= 0.0 ? 1.0 : -1.0);
    n = normalize(n); n.xz = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * n.xz;
    #ifdef PAINTED
    gl_FragColor = vec4(haze(paintedLit(s.rgb, n, l.b, vTurn.z, vSunny, normalize(cameraPosition - vPos)), vDist), cover);
    return;
    #else
    gl_FragColor = vec4(haze(lit(s.r, n, vTurn.z, vSunny, normalize(cameraPosition - vPos)), vDist), cover);
    #endif
  }
`;

/** A tree's shadow is its picture from the sun's side, laid along the ground. */
export const cardShadowVertex = /* glsl */ `
  ${place}
  ${pictures}
  uniform float uWide[6]; uniform vec3 uSun;
  varying float vDist; varying vec2 vAt;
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
    vAt = onSheet(at, cell, aGround.w);
    vec3 p = laid(stand(MIDDLE + right * at.x + up * at.y, turn, size));
    // The picture is from almost the sun's side. This keeps the foot of the shadow at the foot of the tree.
    p.xz += aTree.xy - laid(stand(MIDDLE - right * dot(right, MIDDLE) - up * dot(up, MIDDLE), turn, size)).xz;
    p.y = aGround.x + dot(aGround.yz, p.xz - aTree.xy) + (aGround.x == 0.0 ? 0.0 : 0.5);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const cardShadowFragment = /* glsl */ `
  uniform sampler2D uTrees; uniform float uStorm; uniform float uFar; uniform float uDark; uniform vec3 uGround;
  varying float vDist; varying vec2 vAt;
  void main() {
    if (texture2D(uTrees, vAt, -0.5).a < 0.4) discard;
    gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(uFar * 0.4, uFar, vDist)));
  }
`;
