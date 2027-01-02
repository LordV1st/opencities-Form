import * as THREE from "three";
import { CAPITAL, DEEP, FONT, LID, LINE, NOMINAL, PART, PLATE, PLINTH } from "./pillar-shapes.ts";
import { fog, sunlight } from "./shaders.ts";
import { nearer } from "./solar-shaders.ts";

const f = (n: number) => n.toFixed(4), is = (part: keyof typeof PART, from = "vPart") => `abs(${from} - ${PART[part]}.0) < 0.5`;
/** How far the frame reaches in from the sides, how much of it is left between two layers, and the middle line of each thing on the plate. */
const FRAME = 0.017, SEAM = 0.009, NUMBER = 0.385, TEXT = 0.283, DOTS = 0.222, BELOW = 0.138;

/** How clean things look that people put up, such as pillars and instruments. It needs `fog` and `sunlight`. */
export const mirrors = /* glsl */ `
  uniform float uStorm; uniform vec3 uSky; uniform vec3 uMid;
  /** What a clean surface mirrors: the sky, the houses around as a dark band, and the ground. */
  vec3 around(vec3 r, float rough) {
    vec3 sky = mix(mix(uHorizon, uMid, smoothstep(0.0, 0.35, r.y)), uSky, smoothstep(0.25, 0.85, r.y) * (1.0 - uStorm));
    float a = atan(r.x, r.z) * 6.0, roofs = 0.16 + 0.07 * sin(a) + 0.05 * sin(a * 2.7 + 1.3);
    return mix(uShade * 0.3, mix(uShade * vec3(0.42, 0.42, 0.40), sky, smoothstep(roofs - 0.03 - rough, roofs + 0.03 + rough, r.y)), smoothstep(-0.05 - rough, 0.02 + rough, r.y));
  }
  /** A spot in the light of the day: its color, the way it looks, where the eye is from there, its place, how high above the ground it is, and how much it is metal, mirrors and is rough. */
  vec3 lit(vec3 c, vec3 n, vec3 eye, vec3 at, float high, float metal, float coat, float rough, vec3 glow) {
    float sun = max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    #ifdef PHOTO
    if (sun > 0.0) { lookAround(at, n); sun *= reached(at, n); }
    #endif
    vec3 light = uShade * overcast(mix(vec3(0.52, 0.53, 0.55), vec3(0.78, 0.81, 0.86), 0.5 + 0.5 * n.y), uStorm) + uBeam * sun * 0.6;
    // Close to the ground less of the sky gets there.
    light *= mix(0.62, 1.0, smoothstep(0.0, 0.5, high));
    vec3 r = reflect(-eye, n); float graze = pow(1.0 - max(dot(n, eye), 0.0), 5.0), spark = pow(max(dot(r, normalize(uDisc)), 0.0), mix(260.0, 40.0, rough)) * step(0.001, sun), much = coat + (coat > 0.0 ? 0.55 : 0.0) * graze;
    vec3 mirror = around(r, rough), dull = c * light * (1.0 - much) + mirror * much, shiny = c * light * 0.5 + mirror * c * 0.75;
    vec3 seen = mix(dull, shiny, metal) + uGlare * spark * mix(vec3(0.5), c, metal) + glow;
    seen = mix(seen, vec3(0.90, 0.92, 0.95) * light, uSnow * 0.8 * smoothstep(0.6, 0.9, n.y));
    return seen;
  }`;

/** Letters with a sharp edge, however close people come. `many` says how many spots of the picture lie in one of the screen. */
export const cut = "float cut(float ink, float many) { return clamp((ink - 0.5) / clamp(many, 0.16, 1.0) + 0.5, 0.0, 1.0); }";

/** A pillar. `aSeat` is its foot, `aTurn` the sine and the cosine of the way it looks, and how much larger than usual its plate and its frame are. `aSize` is how much wider than usual it is, how tall, how far it is out of the ground from 0 to 1, and 1 when it is marked. `aSays` is its number, the cells of its text and its last line, and its dots, and `aMore` the water, the snow, 1 for brass, and its line in the table of layers. */
export const pillarVertex = /* glsl */ `
  attribute float aUp; attribute float aPart; attribute float aTrue;
  attribute vec3 aSeat; attribute vec3 aTurn; attribute vec4 aSize; attribute vec3 aColor; attribute vec4 aSays; attribute vec4 aMore;
  varying vec3 vOut; varying vec3 vIn; varying vec3 vWorld; varying vec3 vAt; varying float vDist;
  flat varying float vPart; flat varying vec3 vColor; flat varying vec4 vSays; flat varying vec4 vMore; flat varying float vTop; flat varying float vMarked; flat varying float vBroad;
  vec3 turned(vec3 p) { return vec3(p.x * aTurn.y + p.z * aTurn.x, p.y, p.z * aTurn.y - p.x * aTurn.x); }
  void main() {
    float k = aTurn.z, tall = aSize.y; vec3 p = position * vec3(aSize.x, mix(k, 1.0, aTrue), k), n = normal;
    // The tube stays round, and beside a pillar that is wider.
    if (aTrue > 0.5) p.x = (position.x - ${f(NOMINAL / 2)}) * k + ${f(NOMINAL / 2)} * aSize.x;
    if (${is("snow", "aPart")}) { p.y = position.y * aMore.y; n.y /= max(aMore.y, 0.01); if (aMore.y <= 0.0) p = vec3(0.0); }
    if (aMore.x <= 0.0 && aTrue > 0.5) p = vec3(0.0);
    p.y += aUp * tall;
    vIn = normalize(n); vOut = turned(vIn);
    // Where the spot is on a pillar with a plate of the usual size. What keeps its height says it in meters.
    vAt = vec3(p.x / k, aTrue > 0.5 ? p.y : p.y / k, p.z / k);
    vPart = aPart; vColor = aColor; vSays = aSays; vMore = aMore; vTop = tall / k; vBroad = aSize.x / k; vMarked = aSize.w;
    vec3 world = aSeat + turned(p);
    // It comes up out of the ground in one piece.
    world.y -= (1.0 - aSize.z) * (tall + aMore.y + 0.4);
    vWorld = world;
    vec4 mv = viewMatrix * vec4(world, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
export const pillarFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform sampler2D uDigits; uniform sampler2D uWords; uniform vec3 uGrid; uniform vec2 uWidest; uniform sampler2D uLayers; uniform float uMany;
  varying vec3 vOut; varying vec3 vIn; varying vec3 vWorld; varying vec3 vAt; varying float vDist;
  flat varying float vPart; flat varying vec3 vColor; flat varying vec4 vSays; flat varying vec4 vMore; flat varying float vTop; flat varying float vMarked; flat varying float vBroad;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  ${mirrors}
  ${cut}
  /** How much of a spot a cell of the words covers. \`at\` runs from 0 to 1 over the cell, and \`dx\` and \`dy\` say how fast. */
  float word(float cell, vec2 at, vec2 dx, vec2 dy) {
    if (cell < 0.0 || at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) return 0.0;
    vec2 to = vec2(0.75, -0.75) / uGrid.xy, size = vec2(textureSize(uWords, 0)) / uGrid.xy;
    return cut(textureGrad(uWords, (vec2(mod(cell, uGrid.x), floor(cell / uGrid.x)) + vec2(at.x, 1.0 - at.y)) / uGrid.xy, dx * to, dy * to).r, max(length(dx * size), length(dy * size)));
  }
  /** Dark on pale colors, and white on the others. */
  vec3 inkOn(vec3 paint) { return dot(paint, vec3(0.3, 0.59, 0.11)) > 0.52 ? vec3(0.07, 0.08, 0.11) : vec3(1.0); }
  void main() {
    vec3 n = normalize(vOut), eye = normalize(cameraPosition - vWorld), c = vColor, glow = vec3(0.0);
    vec2 at = vec2(vAt.x * sign(vIn.z), vAt.y), dx = dFdx(at), dy = dFdy(at);
    float px = max(length(dx), length(dy)), metal = 0.0, coat = 0.05, rough = 0.05, tilt = 0.0; vec2 lean = vec2(0.0);
    vec3 brass = vec3(0.80, 0.60, 0.27), frame = mix(mix(vec3(0.21, 0.22, 0.24), brass, vMore.z), vec3(1.0, 0.80, 0.36), vMarked);
    if (${is("stone")}) {
      // Dark granite.
      float speck = noise(vWorld.xz * 160.0 + vWorld.y * 120.0);
      c = vec3(0.27, 0.27, 0.28) * (0.82 + 0.4 * speck * (1.0 - smoothstep(0.003, 0.01, px))); coat = 0.03;
    } else if (${is("metal")}) { c = frame; metal = 1.0; rough = 0.3; }
    else if (${is("snow")}) { c = vec3(0.95, 0.97, 1.0) * (0.95 + 0.08 * noise(vWorld.xz * 60.0 + vWorld.y * 50.0)); coat = 0.0; }
    else if (${is("glass")}) {
      // A tube with water in it, as deep as the rain of that pillar. Every ten centimeters has a line.
      float edge = pow(1.0 - abs(dot(n, eye)), 1.6), deep = smoothstep(px, -px, vAt.y - vMore.x), top = 1.0 - smoothstep(0.004, 0.010 + px, abs(vAt.y - vMore.x));
      c = mix(vec3(0.74, 0.80, 0.83), vec3(0.05, 0.33, 0.62) * (0.8 + 0.4 * edge), deep);
      c = mix(c, vec3(0.80, 0.93, 1.0), top * 0.8);
      float tens = abs(fract(vAt.y * 10.0 + 0.5) - 0.5) / 10.0;
      c = mix(c, vec3(1.0), 0.75 * (1.0 - smoothstep(0.0015, 0.0025 + px, tens)) * (1.0 - smoothstep(0.006, 0.02, px)));
      coat = 0.10 + 0.5 * edge; glow = c * uNight * 0.35;
    } else {
      float top = vTop - ${f(LID)}, side = ${f(NOMINAL / 2)} * vBroad - ${f(FRAME)}, crisp = 1.0 - smoothstep(0.012, 0.030, px);
      vec3 paint = vColor; vec2 low, high; float ink = 0.0, stud = 0.0; bool front = abs(vIn.z) > 0.9;
      if (!front) { at.x = -vAt.z * sign(vIn.x); side = ${f(DEEP / 2 - FRAME)}; low = vec2(-side, ${f(PLATE[0])}); high = vec2(side, top - ${f(SEAM)}); }
      else if (uMany < 0.5 || at.y < ${f(PLATE[1])}) { low = vec2(-side, ${f(PLATE[0])}); high = vec2(side, uMany < 0.5 ? top - ${f(SEAM)} : ${f(PLATE[1] - SEAM)}); }
      else {
        // The layers share what is left above the plate.
        float each = (top - ${f(PLATE[1])}) / uMany, one = clamp(floor((at.y - ${f(PLATE[1])}) / each), 0.0, uMany - 1.0);
        low = vec2(-side, ${f(PLATE[1])} + one * each); high = vec2(side, low.y + each - ${f(SEAM)});
        // From far away a pillar has one color, so that all of them together still tell their story.
        if (crisp > 0.0) {
        vec4 what = texelFetch(uLayers, ivec2(int(one) * 2, int(vMore.w + 0.5)), 0); float value = texelFetch(uLayers, ivec2(int(one) * 2 + 1, int(vMore.w + 0.5)), 0).r;
        paint = mix(vColor, what.rgb, crisp);
        // The letters are as large as the plate allows, with the name above the value or in front of it. \`size\` is that of the value.
        float room = each - ${f(SEAM)}, inner = side - 0.008, over = min(room / 1.95, 2.0 * inner / max(1.0, max(uWidest.x * 0.72, uWidest.y))), beside = min(room / 1.15, 2.0 * inner / (uWidest.x * 0.78 + uWidest.y + 0.4)), size = max(over, beside); bool two = over > beside;
        float less = size * (two ? 0.72 : 0.78), apart = min(size * 0.32, (room - (size + less) * ${f(CAPITAL)}) / 3.0), line = low.y + 0.56 * (room - (two ? (size + less) * ${f(CAPITAL)} + apart : size * ${f(CAPITAL)}));
        vec2 a = vec2(uGrid.z, 1.0) * less / ${f(FONT)}, b = vec2(uGrid.z, 1.0) * size / ${f(FONT)};
        ink = max(word(what.a, (at - vec2(-inner, line + (two ? size * ${f(CAPITAL)} + apart : 0.0) - a.y * ${f(LINE)})) / a, dx / a, dy / a), word(value, (at - vec2(inner - b.x, line - b.y * ${f(LINE)})) / b, dx / b, dy / b));
        }
      }
      if (front && crisp > 0.0 && at.y < ${f(PLATE[1])}) {
        // The number, with its digits beside each other.
        float larger = min(vBroad, 1.25), many = vSays.x < 0.0 ? 0.0 : vSays.x < 10.0 ? 1.0 : vSays.x < 100.0 ? 2.0 : vSays.x < 1000.0 ? 3.0 : 4.0; vec2 size = vec2(0.055, 0.0825) * larger, to = vec2((at.x + size.x * many * 0.5) / size.x, (at.y - ${f(NUMBER)}) / size.y + 0.5);
        if (to.x > 0.0 && to.x < many && to.y > 0.0 && to.y < 1.0) {
          float digit = mod(floor(vSays.x / pow(10.0, many - 1.0 - floor(to.x)) + 0.0001), 10.0); vec2 slope = vec2(0.1, 1.0) / size;
          ink = cut(textureGrad(uDigits, vec2((digit + fract(to.x)) / 10.0, to.y), dx * slope * 0.75, dy * slope * 0.75).r, px / size.y * float(textureSize(uDigits, 0).y));
        }
        vec2 t = vec2(uGrid.z, 1.0) * 0.074 * larger;
        ink = max(ink, word(vSays.y, (at - vec2(-t.x * 0.5, ${f(TEXT)} - t.y * 0.5)) / t, dx / t, dy / t));
        t *= 0.8;
        ink = max(ink, word(vSays.z, (at - vec2(-t.x * 0.5, ${f(BELOW)} - t.y * 0.5)) / t, dx / t, dy / t));
        // A round stud for each one that it counts, ten in a row.
        vec2 grid = vec2(at.x / 0.0208 + 5.0, (${f(DOTS)} - at.y) / 0.0245 + 0.5), cell = floor(grid), off = (fract(grid) - 0.5) * vec2(0.0208, 0.0245);
        if (cell.x >= 0.0 && cell.x < 10.0 && cell.y >= 0.0 && cell.y * 10.0 + cell.x < vSays.w) { stud = 1.0 - smoothstep(0.0085 - px * 0.5, 0.0085 + px * 0.5, length(off)); if (stud > 0.5) { lean = vec2(off.x, off.y) / 0.0085; tilt = 0.9; } }
      }
      // Each plate has slanted edges, and lies in the frame. The thin lines between them go when they are far away.
      vec2 gap = min(at - low, high - at); float in_ = min(gap.x, gap.y), on = smoothstep(-px * 0.5, px * 0.5, mix(gap.x, in_, crisp));
      if (stud < 0.5 && in_ > 0.0 && in_ < 0.0055) { lean = gap.x < gap.y ? vec2(at.x < 0.0 ? -1.0 : 1.0, 0.0) : vec2(0.0, at.y - low.y < high.y - at.y ? -1.0 : 1.0); tilt = 0.55 * (1.0 - smoothstep(0.004, 0.012, px)); }
      vec3 letters = inkOn(paint);
      // Light falls into the glass from above, and across it lies a soft streak.
      float across = (at.x - low.x) * 1.4 + (at.y - low.y);
      paint *= 1.0 + crisp * (0.13 * (at.y - low.y) / (high.y - low.y) - 0.09 + 0.05 * smoothstep(0.10, 0.13, across) * smoothstep(0.23, 0.20, across));
      paint = mix(paint, letters, ink * on * crisp);
      c = mix(frame, paint, on); metal = 1.0 - on; 
      if (stud > 0.0) { c = mix(c, vec3(1.0, 0.72, 0.14), stud); metal = max(metal, stud * 0.6); rough = 0.2; }
      glow = c * on * uNight * 0.85;
    }
    if (tilt > 0.0) {
      // All that tilts is upright, so this points to its right.
      n = normalize(n + (cross(vec3(0.0, 1.0, 0.0), n) * lean.x + vec3(0.0, lean.y, 0.0)) * tilt);
    }
    gl_FragColor = vec4(haze(lit(c, n, eye, vWorld, vAt.y + ${f(PLINTH)}, metal, coat, rough, glow), vDist), 1.0);
  }`;
/** Its shadow on the ground, which counts as flat there. */
const pillarShadowVertex = /* glsl */ `
  uniform vec3 uSun; varying float vDist;
  ${nearer}
  void main() {
    #ifdef USE_INSTANCING
    mat4 place = instanceMatrix;
    #else
    mat4 place = modelMatrix;
    #endif
    vec3 p = (place * vec4(position, 1.0)).xyz, foot = place[3].xyz;
    p -= uSun * (max(0.0, p.y - foot.y) / max(0.12, uSun.y)); p.y = foot.y + 0.03;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    // No bump of the ground may cut holes into it.
    vDist = -mv.z; pull(mv, 0.35);
  }`;
const pillarShadowFragment = /* glsl */ `
  uniform float uStorm, uDark; uniform vec3 uGround; varying float vDist;
  void main() { gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(120.0, 300.0, vDist))); }`;
/** Large words that lie on the ground, such as the name of a decade, inlaid in brass. */
export const inlayVertex = /* glsl */ `
  varying vec2 vUv; varying vec3 vWorld; varying float vDist;
  ${nearer}
  void main() {
    vUv = uv; vWorld = position;
    vec4 mv = viewMatrix * vec4(position, 1.0);
    vDist = -mv.z; pull(mv, 0.3);
  }`;
export const inlayFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm; uniform sampler2D uWords; uniform float uShown;
  varying vec2 vUv; varying vec3 vWorld; varying float vDist;
  ${cut}
  void main() {
    float ink = cut(texture2D(uWords, vUv).r, length(fwidth(vUv) * vec2(textureSize(uWords, 0))) * 0.7), sun = max(uSun.y, 0.0) * (1.0 - uStorm * 0.75);
    if (ink < 0.02) discard;
    #ifdef PHOTO
    if (sun > 0.0) sun *= unblocked(vWorld, vec3(0.0, 1.0, 0.0));
    #endif
    vec3 c = vec3(0.98, 0.83, 0.50) * (uShade * 0.85 + uBeam * sun * 0.6 + uNight * 0.5);
    gl_FragColor = vec4(haze(c, vDist), ink * 0.92 * uShown * (1.0 - 0.8 * uSnow));
  }`;
/** Draws the shadows. The stencil is the one of the other shadows, so ground that lies in two of them isn't darker. */
export const shadowPaint = (uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: pillarShadowVertex, fragmentShader: pillarShadowFragment, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
