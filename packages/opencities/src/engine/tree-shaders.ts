import { fog, sunlight } from "./shaders.ts";

/** How many pictures of a tree lie side by side. Together they show it from every side and from above. */
export const VIEWS = 8;
/** Half of what one picture shows, for a tree that is 1 tall. Its middle is halfway up. */
export const HALF = 0.56;

/** How many kinds of trees one sheet of pictures can stand for. Two kinds may share the same pictures in another color. */
export const KINDS = 8;

/** Where a tree stands: east, height above the ground's zero, south. Then how tall it is, a number that varies it, the slope of its ground and its kind. */
const place = /* glsl */ `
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
`;

/** Which picture shows a tree from which side: the upper half of a ball, unfolded onto a square. The same idea as three.ez's octahedral-impostor (MIT, Andrea Gargaro). */
const pictures = /* glsl */ `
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

/**
 * Which trees stand close enough for their real shape. Among many trees, one is always about to change, so nobody may notice when. On the way closer, boughs first grow out of the
 * picture one after the other, in the picture's own light. Only when all are there the picture fades, and the light inside the crown takes over.
 */
const closeness = /* glsl */ `
  uniform float uClose; // how many times its own height away a tree gets its first real leaves
  float nearness(float away) { return away / max(aTree.z * uClose, 0.01); }
`;
const grain = /* glsl */ `float grain() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }`;

/** How leaves and bark look in the light: their own color, from where light reaches a spot, how open that spot is, a number that varies the tree, and how much sun the houses around leave it. */
const look = /* glsl */ `
  uniform float uStorm;
  vec3 lit(vec3 paint, vec3 from, float open, float seed, float sunny, vec3 eye) {
    paint *= mix(vec3(0.90, 0.94, 0.96), vec3(1.10, 1.05, 0.98), seed);
    paint = mix(paint, vec3(0.93, 0.95, 0.98), uSnow * smoothstep(0.1, 0.8, from.y) * 0.85);
    // Light comes in through a cone. The sun reaches a leaf when it stands inside that cone, and shines through a little from behind.
    float at = dot(from, uSun), rim = sqrt(max(1.0 - open * open, 0.0));
    float sun = smoothstep(-0.42, 0.34, at - rim) * (0.45 + 0.55 * max(at, 0.0)) + 0.34 * open * pow(max(dot(-eye, uSun), 0.0), 2.0);
    vec3 sky = uShade * mix(vec3(0.11, 0.13, 0.155), vec3(0.98, 1.05, 1.12), open * sqrt(open)) * (0.84 + 0.16 * from.y);
    vec3 c = paint * 1.1 * (sky + uBeam * sun * sunny * (1.0 - uStorm * 0.75) * 1.2);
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
const edge = /* glsl */ `
  float covered(float a, float cut) { return clamp((a - cut) / max(fwidth(a), 0.02) + 0.5, 0.0, 1.0); }
`;

export const closeTreeVertex = /* glsl */ `
  ${fog}
  ${sunlight}
  ${place}
  ${closeness}
  ${pictures}
  ${toPicture}
  uniform vec3 uBark[${KINDS}]; uniform vec3 uTint[${KINDS}];
  attribute vec3 aLeaf; // where on the sheet of boughs, and 0 for wood or 1 to 2 for leaves, in the order they grow
  attribute vec3 aFoot; // where a bough grows from
  varying vec4 vIn; varying vec3 vPos; varying vec3 vNormal2; varying float vDist; varying vec3 vLeaf; varying float vSunny; flat varying vec4 vBark; flat varying vec4 vTurn; flat varying float vOwn; flat varying vec3 vTint;
  void main() {
    mat2 turn = turnOf(); vec3 size = sizeOf(), middle = stand(MIDDLE, turn, size), cam = inside(cameraPosition - middle, turn, size), d = normalize(cam);
    float away = distance(cameraPosition, middle), at = nearness(away), here = 1.0 - smoothstep(0.76, 1.0, at), first = max(aLeaf.z - 1.0, 0.0) * 0.65;
    vec3 p = mix(aFoot, position, smoothstep(first, first + 0.35, here));
    vPos = stand(p, turn, size); vIn = vec4(position, pictureOf()); vTint = uTint[int(aGround.w)];
    picture(cam, p - MIDDLE - cam, normalize(vec3(d.x, max(d.y, 0.02), d.z)), uScale * ${(2 * HALF).toFixed(2)} * aTree.z / away);
    float own = smoothstep(0.42, 0.8, 1.22 - at); vOwn = smoothstep(first, first + 0.35, own);
    vNormal2 = normal; vNormal2.xz = turn * normal.xz;
    vLeaf = aLeaf; vBark = vec4(uBark[int(aGround.w)], size.y); vTurn = vec4(turn[0], fract(aTree.w * 91.7), aLeaf.z > 0.5 ? 1.0 : smoothstep(0.6, 1.0, here));
    vSunny = reached(mix(vPos, middle, 0.4), vec3(0.0));
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = at < 1.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
export const closeTreeFragment = /* glsl */ `
  ${fog}
  ${look}
  ${direction}
  ${edge}
  ${grain}
  precision highp sampler3D;
  ${pictures}
  ${fromPicture}
  uniform sampler2D uBoughs; uniform sampler2D uBarkPicture; uniform sampler3D uInside; uniform float uKinds;
  varying vec4 vIn; varying vec3 vPos; varying vec3 vNormal2; varying float vDist; varying vec3 vLeaf; varying float vSunny; flat varying vec4 vBark; flat varying vec4 vTurn; flat varying float vOwn; flat varying vec3 vTint;
  void main() {
    if (vTurn.w < 1.0 && grain() >= vTurn.w) discard;
    vec3 eye = normalize(cameraPosition - vPos), face = normalize(cross(dFdx(vPos), dFdy(vPos))), paint; float cover = 1.0;
    vec4 bough = texture2D(uBoughs, vLeaf.xy);
    vec2 texel = fwidth(vLeaf.xy) * vec2(textureSize(uBoughs, 0));
    // Bark is laid on from two sides, 70 cm wide, whichever a face looks to more.
    vec3 bark = texture2D(uBarkPicture, (abs(face.x) > abs(face.z) ? vPos.zy : vPos.xy) / 0.7).rgb;
    // The light inside the crown comes from one grid for all cards. It is read a little inside each shape's own part.
    vec3 in3 = vec3(vIn.x / ${(2 * HALF).toFixed(2)} + 0.5, vIn.y / ${(2 * HALF).toFixed(2)}, vIn.z / ${(2 * HALF).toFixed(2)} + 0.5);
    vec4 light = texture(uInside, vec3(in3.xz, (clamp(in3.y, 0.032, 0.968) + floor(vIn.w + 0.5)) / uKinds));
    vec3 n = normalize(light.xyz * 2.0 - 1.0); n.xz = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * n.xz;
    // People see the side of a leaf that looks at them, so light from behind the tree hardly reaches it.
    n = normalize(n + eye * 0.5);
    if (vLeaf.z > 0.5) {
      paint = tinted(bough.rgb, vTint); cover = covered(bough.a, mix(0.5, 0.3, smoothstep(1.0, 12.0, max(texel.x, texel.y))));
      // A card seen from its edge would give itself away as a line.
      cover *= smoothstep(0.1, 0.4, abs(dot(face, eye)));
    } else { paint = vBark.rgb * bark * 1.7; n = normalize(n * 0.5 + normalize(vNormal2)); }
    if (cover < 0.1) discard;
    vec3 color = lit(paint, n, light.a, vTurn.z, vSunny, eye);
    // A bough that has just grown shows what the picture showed there. One after the other, they change to their own leaves.
    if (vOwn < 1.0 && vLeaf.z > 0.5) {
      vec3 l; vec4 was = seen(l);
      color = mix(lit(tinted(was.rgb, vTint), fromLit(l, vTurn.xy), l.g, vTurn.z, vSunny, eye), color, vOwn);
    }
    gl_FragColor = vec4(haze(color, vDist), cover);
  }
`;

/** A tree as a card that faces the camera. It blends the three pictures around the direction people look from. Only a tiny one takes the closest, where nobody sees it change. */
export const cardVertex = /* glsl */ `
  ${fog}
  ${sunlight}
  ${place}
  ${closeness}
  ${pictures}
  ${toPicture}
  uniform float uWide[${KINDS}]; uniform vec3 uTint[${KINDS}];
  varying vec3 vPos; varying float vDist; varying float vSunny; flat varying vec4 vTurn; flat varying vec3 vTint;
  void main() {
    mat2 turn = turnOf(); vec3 size = sizeOf(), middle = stand(MIDDLE, turn, size), right, up;
    float away = distance(cameraPosition, middle), shown = smoothstep(0.5, 0.76, nearness(away));
    vec3 cam = inside(cameraPosition - middle, turn, size), d = normalize(cam), seen = normalize(vec3(d.x, max(d.y, 0.02), d.z));
    axes(d, right, up);
    vec3 p = right * position.x * uWide[int(aGround.w)] + up * position.y * ${(HALF * 0.97).toFixed(3)}, ray = p - cam;
    vPos = stand(p + MIDDLE, turn, size);
    picture(cam, ray, seen, uScale * ${(2 * HALF).toFixed(2)} * aTree.z / away);
    vTurn = vec4(turn[0], fract(aTree.w * 91.7), shown); vTint = uTint[int(aGround.w)];
    vSunny = reached(mix(vPos, middle, 0.4), vec3(0.0));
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
  varying vec3 vPos; varying float vDist; varying float vSunny; flat varying vec4 vTurn; flat varying vec3 vTint;
  void main() {
    if (vTurn.w < 1.0 && grain() >= vTurn.w) discard;
    vec3 l; vec4 s = seen(l); float cover = covered(s.a, vLevel.y);
    if (cover < 0.1) discard;
    gl_FragColor = vec4(haze(lit(tinted(s.rgb, vTint), fromLit(l, vTurn.xy), l.g, vTurn.z, vSunny, normalize(cameraPosition - vPos)), vDist), cover);
  }
`;

/** A tree's shadow is its picture from the sun's side, laid along the ground. */
export const cardShadowVertex = /* glsl */ `
  ${place}
  ${pictures}
  uniform float uWide[${KINDS}]; uniform vec3 uSun;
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
    vAt = onSheet(cell, pictureOf()) + fromMiddle(at);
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
