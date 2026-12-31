import { fog, sunlight } from "./shaders.ts";
import { closeness, grain, HALF, KINDS, look, pictures, place, sunny, SWING, swing, TWIGS, VIEWS, yearOf } from "./tree-shaders.ts";

/** What the largest number of a corner stands for: how far away it can be, and how thick a branch, for a tree that is 1 tall. */
export const FAR = 1.25, THICK = 0.05;
/** A real tree has many more twigs than fit in here. Where they are too fine to tell apart, each stands for so many. */
const DENSE = "1.8";
/** Branches are flat ribbons that turn to whoever looks at them, and are shaded as if they were round. */
const ribbon = /* glsl */ `
  attribute vec4 aSpot; // where the middle of the branch is, and how thick it is
  attribute vec4 aWay; // which way it goes, then the side of this corner: below 0 left and above 0 right, and larger the sooner the twig may go
`;

/** Bare branches up close. */
export const bareVertex = /* glsl */ `
  ${fog} ${sunlight} ${place} ${sunny} ${swing} ${closeness} ${yearOf} ${ribbon}
  uniform float uScale; uniform vec3 uBark[${KINDS}];
  varying vec3 vPos; varying vec3 vAcross; varying vec2 vSide; varying float vDist; flat varying vec2 vSunny; varying vec3 vWood; flat varying vec3 vOwn;
  void main() {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    season();
    vec3 middle = footOf() + vec3(0.0, 0.5 * aTree.z, 0.0); float away = distance(cameraPosition, middle), here = 1.0 - smoothstep(0.76, 1.0, nearness(away));
    if (vYear.x > 0.98 || here <= 0.0) return;
    mat2 turn = turnOf(); vec3 size = sizeOf(), p = aSpot.xyz * ${FAR}, way = aWay.xyz * size; way.xz = turn * way.xz;
    // The branches near the trunk stand still, because the trunk does too.
    vec3 q = swung(bent(stand(p, turn, size)), ${SWING} * size.y * smoothstep(0.05, 0.5, length(p.xz)), fract(aTree.w * 13.7)), eye = cameraPosition - q, across = normalize(cross(way, eye));
    // What is thinner than a pixel is drawn as wide as one. As many twigs as that would be too much stay away, and the last of them let something through.
    float pixel = length(eye) / uScale, thick = aSpot.w * ${THICK}, wide = 2.0 * thick * size.y / pixel, rank = abs(aWay.w);
    if (rank > 0.02) wide *= mix(${DENSE}, 1.0, smoothstep(0.7, 2.5, wide));
    float keep = clamp(wide / 0.8, 0.0, 1.0), some = rank < 0.02 ? 1.0 : clamp((keep - rank) * 8.0 + 1.0, 0.0, 1.0);
    vSide = vec2(sign(aWay.w), some * min(1.0, wide / (rank < 0.02 ? 1.0 : max(keep, 0.01))));
    vPos = q + across * vSide.x * (some > 0.0 ? 0.5 : 0.0) * max(wide, 1.0) * pixel;
    vAcross = across; vWood = mix(${TWIGS}, uBark[int(aGround.w)] * 0.9, smoothstep(0.0006, 0.004, thick)); vOwn = vec3(fract(aTree.w * 91.7), here, vYear.x);
    vSunny = sunnyAt(q, middle);
    vec4 mv = viewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    // As near as the front of a round branch, at the same spot of the screen, so that it covers the stump it grows from.
    mv.xyz *= 1.0 - min(2.0 * thick * size.y / length(eye), 0.5);
    gl_Position = projectionMatrix * mv;
  }
`;
export const bareFragment = /* glsl */ `
  ${fog} ${look} ${grain}
  varying vec3 vPos; varying vec3 vAcross; varying vec2 vSide; varying float vDist; flat varying vec2 vSunny; varying vec3 vWood; flat varying vec3 vOwn;
  void main() {
    // The picture of the tree leaves out just those pixels.
    if (grain() < 1.0 - vOwn.y || vSide.y < 0.1) discard;
    vec3 eye = normalize(cameraPosition - vPos), n = normalize(normalize(vAcross) * vSide.x + eye * sqrt(max(1.0 - vSide.x * vSide.x, 0.0)));
    gl_FragColor = vec4(haze(lit(vWood, n, 0.85, vOwn.x, vSunny, eye), vDist), vSide.y);
  }
`;

/** Takes the pictures of a bare tree from the 64 sides of its other pictures, one for each instance, and writes only how much of a pixel its branches cover. */
export const bakeVertex = /* glsl */ `
  ${pictures} ${ribbon}
  uniform float uShape; uniform float uPixel;
  varying vec2 vIn; varying vec3 vLine;
  void main() {
    float n = float(gl_InstanceID); vec2 cell = vec2(mod(n, ${VIEWS}.0), floor(n / ${VIEWS}.0)); vec3 right, up; axes(sideOf(cell), right, up);
    vec3 p = aSpot.xyz * ${FAR} - vec3(0.0, 0.5, 0.0); vec2 at = vec2(dot(p, right), dot(p, up)), way = vec2(dot(aWay.xyz, right), dot(aWay.xyz, up));
    way = length(way) > 0.01 ? normalize(way) : vec2(0.0, 1.0);
    // Half a pixel more to each side, where the edge fades.
    float wide = aSpot.w * ${THICK} / uPixel * (abs(aWay.w) > 0.02 ? ${DENSE} : 1.0), half_ = max(wide, 0.5) + 0.5;
    vLine = vec3(sign(aWay.w) * half_, max(wide, 0.5), min(1.0, wide * 2.0));
    vIn = at + vec2(-way.y, way.x) * vLine.x * uPixel;
    gl_Position = vec4((onSheet(cell, uShape) + fromMiddle(vIn)) * 2.0 - 1.0, 0.0, 1.0);
  }
`;
export const bakeFragment = /* glsl */ `
  varying vec2 vIn; varying vec3 vLine;
  void main() {
    if (max(abs(vIn.x), abs(vIn.y)) > ${HALF}) discard;
    gl_FragColor = vec4(clamp(vLine.y + 0.5 - abs(vLine.x), 0.0, 1.0) * vLine.z);
  }
`;
