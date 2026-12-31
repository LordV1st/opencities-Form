import { clouds } from "./floor-shader.ts";
import { lamplight } from "./lamplight.ts";
import { fog, shadowOnGround, sunlight } from "./shaders.ts";
import { edge, KINDS, look, place, sunny, yearOf } from "./tree-shaders.ts";
import { weathered } from "./weathered.ts";

/** Days from the one when half of a tree's leaves have fallen: when leaves begin to lie under it, when all of them do, when they begin to go and when the last ones are gone. Then the same for leaves in the air. */
export const LIE = [-18, 22, 35, 150] as const, FALL = [-20, -4, 5, 20] as const;
/** How far leaves lie around a tree, in its height. */
export const ROUND = 0.62;
/** The spots where what lies under a tree up close knows how high the ground is, besides its foot: two rings of eight, in that distance. */
export const RINGS = Array.from({ length: 16 }, (_, i) => { const a = ((i % 8) * Math.PI) / 4, r = i < 8 ? 0.45 : 1.06; return [Math.cos(a) * r, Math.sin(a) * r] as const; });
/** How many of them are 1 m. */
export const RISE = 10;
/** How many leaves of one tree are in the air or have just come down, and how tall such a leaf is, in meters. A real one is about 10 cm, which nobody would see from the other side of the street. Farther than so many meters it stays as large on the screen, up to three times that far, where it is about as large as the leaves of a crown look. */
export const FLYING = 90;
const LEAF = 0.14, SEEN = 18;
/** How many meters a leaf falls in a second, how many seconds it lies there before it starts again, and so how long all of that takes at most, from the top of a tree of 40 m. */
const PACE = [0.8, 1.5] as const, REST = 4;
export const LONGEST = (0.9 * 40) / PACE[0] + REST;

/** How a leaf of each kind looks: how wide it is, how deep its lobes are and how many it has. */
const leaf = /* glsl */ `
  uniform vec3 uForm[${KINDS}];
  /** How far a spot is inside a leaf, which reaches from -1 to 1 along its middle. */
  float inLeaf(vec2 q, vec3 form) { return form.x * (1.0 - q.y * q.y) * (1.0 - form.y * abs(sin(q.y * form.z))) - abs(q.x); }
  /** Leaves are lighter on one half, and darker along their middle. */
  float veined(vec2 q) { return (q.x > 0.0 ? 1.08 : 0.92) * (1.0 - 0.3 * (1.0 - smoothstep(0.02, 0.09, abs(q.x)))); }
`;
const days = /* glsl */ `
  /** How many days ago half of a tree's leaves fell, less than 0 while it still has more of them. After New Year it is the autumn before. */
  float since() { float gone = ownDay() - uLeafing[int(aGround.w)].z; return gone < -180.0 ? gone + 365.0 : gone; }
  /** How much there is of something that comes and goes on four such days, from 0 to 1. */
  float during(float ago, vec4 days) { return smoothstep(days.x, days.y, ago) * (1.0 - smoothstep(days.z, days.w, ago)); }
`;

const days4 = (days: readonly number[]) => `vec4(${days.map((d) => d.toFixed(1)).join(", ")})`;

/** The leaves that lie under a tree. With `CLOSE` they follow the ground and show one by one, and otherwise they are a color on a flat square that leans like the ground at its foot. */
export const litterVertex = /* glsl */ `
  ${fog} ${place} ${shadowOnGround} ${yearOf} ${days} ${leaf}
  varying vec3 vPos; varying vec2 vOff; varying float vDist; flat varying vec3 vForm; flat varying vec3 vLeaf; flat varying float vLies;
  #ifdef CLOSE
  attribute mat4 aRise; // how much higher the ground is at each of those spots than at the foot
  float rise(vec2 off) { int n = int(position.z) - 1; return n < 0 ? 0.0 : aRise[n / 4][n % 4] / ${RISE}.0; }
  #else
  float rise(vec2 off) { return dot(aGround.yz, off); }
  #endif
  void main() {
    float ago = since();
    vForm = uForm[int(aGround.w)]; vOff = position.xy;
    vLies = during(ago, ${days4(LIE)}) * smoothstep(3.0, 9.0, aTree.z) * uGrown;
    if (vLies < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    // They turn brown in a few weeks.
    vLeaf = mix(0.23 * uAutumn[int(aGround.w)], vec3(0.37, 0.255, 0.155), smoothstep(-10.0, 45.0, ago));
    vec2 off = position.xy * aTree.z * ${ROUND};
    vPos = vec3(aTree.x + off.x, aGround.x + rise(off), aTree.y + off.y);
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    // From high above and far away more of them win against a bump in the ground. Whatever stands there comes later and covers them. For someone who walks they would show through a bank.
    toGround(mv, aGround.x, clamp(0.03 * vDist, 0.5, clamp((cameraPosition.y - vPos.y) / 3.0, 0.5, 2.5)));
  }
`;
export const litterFragment = /* glsl */ `
  ${fog} ${lamplight} ${sunlight} ${weathered} ${clouds} ${leaf}
  varying vec3 vPos; varying vec2 vOff; varying float vDist; flat varying vec3 vForm; flat varying vec3 vLeaf; flat varying float vLies;
  #ifdef CLOSE
  /** One leaf in most squares of a grid. They belong to the ground and not to the tree, so where two trees meet they don't lie there twice. */
  void layer(vec2 at, float wide, float much, float px, inout vec3 c, inout float cover) {
    vec2 cell = floor(at / wide);
    if (speck(cell) > much) return;
    // The smaller ones lie farther off the middle, up to the edge of their square.
    vec2 more = vec2(speck(cell + 41.0), speck(cell.yx + 71.7)); float turn = speck(cell.yx + 7.3) * 6.2832, small = mix(2.2, 3.6, speck(cell + 17.9)); vec2 q = (fract(at / wide) - 0.5) * small - (more - 0.5) * (small - 2.0); q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q;
    float there = clamp(inLeaf(q, vForm) / max(px / wide * small, 0.02) + 0.5, 0.0, 1.0);
    c = mix(c, vLeaf * (0.62 + 0.75 * more.x) * mix(vec3(1.0), vec3(1.12, 0.9, 0.8), more.y) * veined(q), there); cover = max(cover, there);
  }
  #endif
  void main() {
    vec2 at = vPos.xz; float px = max(length(dFdx(at)), length(dFdy(at)));
    float much = vLies * (1.0 - smoothstep(0.35, 1.0, length(vOff)));
    if (much < 0.01) discard;
    // The wind heaps them up in some spots and sweeps others clean.
    much = min(much * (0.35 + 1.9 * cloud(at * 0.9) * cloud(at * 0.31 + 7.0)), 0.92);
    vec3 c = vLeaf; float cover = much * 0.8;
    #ifdef CLOSE
    vec3 near = vLeaf; float single = 0.0, far = smoothstep(0.035, 0.09, px);
    if (far < 1.0) {
      // Turned, or people would see their rows along a street.
      layer(mat2(0.88, 0.475, -0.475, 0.88) * at, 0.16, much, px, near, single); layer(mat2(0.36, -0.933, 0.933, 0.36) * at, 0.13, much, px, near, single);
      c = mix(near, c, far); cover = mix(single, cover, far);
    }
    #endif
    if (cover < 0.02) discard;
    gl_FragColor = vec4(haze(weathered(c, vPos, vDist, 0.8), vDist), cover);
  }
`;

/** Leaves on their way down. Each one starts somewhere in the crown, sails to the ground with the wind, lies there for a while and starts again. */
export const flyingVertex = /* glsl */ `
  ${fog} ${sunlight} ${place} ${sunny} ${yearOf} ${days} ${look} ${leaf}
  attribute float aNumber;
  uniform float uSway, uScale; uniform vec2 uDrift[2]; uniform float uTurned; // how far the wind carries a leaf to the east and south in each second of its fall, before it last turned and since, and when that was
  varying vec2 vAt; varying float vDist; flat varying vec3 vForm; flat varying vec3 vColor;
  float speck(float n) { return fract(sin(n * 78.233 + aTree.w * 371.7) * 43758.5453); }
  void main() {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    float ago = since(), own = speck(aNumber), tall = aTree.z;
    vForm = uForm[int(aGround.w)]; vAt = position.xy;
    // Most fall in the two weeks around the middle day.
    float busy = during(ago, ${days4(FALL)}) * min(1.0, 0.45 + 0.4 * uSway) * uGrown;
    if (own > busy) return;
    float from = tall * mix(0.35, 0.9, speck(aNumber + 0.31)), pace = mix(${PACE[0].toFixed(1)}, ${PACE[1].toFixed(1)}, speck(aNumber + 0.57)), falls = from / pace, lies = ${REST.toFixed(1)}, turn = uTime / (falls + lies) + speck(aNumber + 0.73), round = floor(turn), time = fract(turn) * (falls + lies);
    float down = min(time, falls), a = 6.2832 * speck(aNumber + round * 0.137), apart = tall * 0.34 * sqrt(speck(aNumber + round * 0.219)), swing = down * (1.7 + 1.4 * own) + a;
    // A leaf keeps the wind that it started with, or it would jump when that turns. Low above the ground there is less of it, so it never gets far from its tree.
    vec2 blown = (uTime - time < uTurned ? uDrift[0] : uDrift[1]) * down; blown /= 1.0 + length(blown) / (0.6 * tall);
    vec2 off = vec2(cos(a), sin(a)) * apart + blown + vec2(cos(swing), sin(swing * 0.83)) * 0.35 * min(down, 1.0);
    vec3 spot = vec3(aTree.x + off.x, 0.0, aTree.y + off.y); float rise = dot(aGround.yz, off), ground = aGround.x + rise;
    spot.y = ground + 0.03 + from * (1.0 - down / falls) + 0.12 * sin(swing * 2.0) * min(1.0, falls - down);
    // It tumbles in the air and lies flat on the ground.
    float level = smoothstep(0.35, 0.0, falls - down), roll = swing * 1.9 + a, tip = swing * 1.3;
    vec3 along = normalize(vec3(cos(roll), sin(tip) * (1.0 - level), sin(roll))), side = normalize(cross(along, normalize(vec3(sin(tip) * (1.0 - level), 1.0, cos(tip * 0.7) * (1.0 - level)))));
    float away = distance(cameraPosition, spot), size = ${(LEAF / 2).toFixed(3)} * clamp(away / ${SEEN}.0, 1.0, 3.0) * mix(0.75, 1.2, speck(aNumber + 0.91)) * smoothstep(0.0, 0.5, time) * (1.0 - smoothstep(lies - 1.0, lies, time - falls));
    // On a steep bank nobody knows how high the ground is farther away.
    size *= 1.0 - smoothstep(0.7, 1.7, abs(rise));
    // Smaller than about two pixels it would only flicker.
    size *= smoothstep(0.8, 1.6, size * uScale / away);
    if (size <= 0.0) return;
    vec3 p = spot + (along * position.y + side * position.x) * size, eye = normalize(cameraPosition - spot), up = cross(side, along);
    if (dot(up, eye) < 0.0) up = -up;
    vColor = lit(0.23 * uAutumn[int(aGround.w)] * mix(0.8, 1.3, speck(aNumber + 0.47)), up, 0.95, 0.5, sunnyAt(spot, footOf() + vec3(0.0, tall * 0.5, 0.0)), eye);
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const flyingFragment = /* glsl */ `
  ${fog} ${edge} ${leaf}
  varying vec2 vAt; varying float vDist; flat varying vec3 vForm; flat varying vec3 vColor;
  void main() {
    float cover = covered(inLeaf(vAt, vForm), 0.0);
    if (cover < 0.1) discard;
    gl_FragColor = vec4(haze(vColor * veined(vAt), vDist), cover);
  }
`;
