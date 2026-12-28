import { isPart } from "./bus-shapes.ts";
import { ROCKS } from "./rocks/kinds.mjs";
import { CABIN, HALF, MADE, RIM } from "./shaft-shapes.ts";

/** The bit of the stencil that marks the hole. Water, shadows and areas use the lower ones. */
export const HOLE = 0x80;

/** The light down there. Everything is measured from the middle of the hole, at the height of the ground. */
const light = /* glsl */ `
  uniform vec3 uBase, uSun, uBeam, uShade; uniform float uStorm, uNight, uCabin;
  /** How much of the day gets this far down. */
  float dayAt(vec3 p) { return p.y > ${RIM.toFixed(2)} ? 1.0 : exp(p.y / 15.0) * 0.85; }
  /** The lamp of the cabin, which goes along, and the long lamps in the corners. */
  vec3 lampsAt(vec3 p, vec3 n) {
    vec3 to = vec3(0.0, uCabin + ${(CABIN.tall * 0.6).toFixed(2)}, 0.0) - p; float d = length(to), k = length(vec2(${HALF.toFixed(1)}) - abs(p.xz));
    // Whoever stands in the cabin gets light from every side.
    return vec3(1.0, 0.88, 0.71) * 1.95 * mix(0.5, 0.12 + 0.88 * max(dot(n, to / d), 0.0), smoothstep(1.5, 4.5, d)) / (1.0 + d * d / 420.0) + vec3(0.7, 0.83, 1.0) * 0.6 / (1.0 + k * k / 26.0) + vec3(0.13, 0.14, 0.16);
  }
  vec3 lit(vec3 c, vec3 p, vec3 n) {
    float day = dayAt(p), open = smoothstep(-0.5, ${RIM.toFixed(2)}, p.y);
    vec3 sky = uShade * 0.74 + uBeam * 0.42 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75) * open;
    return c * (sky * day * (0.9 + 0.1 * n.y) + lampsAt(p, n) * (1.0 - day * (1.0 - uNight) * 0.9));
  }
  /** Far away the shaft gets lost in the dark. */
  vec3 deeper(vec3 c, vec3 p) { return mix(c, vec3(0.035, 0.038, 0.045), (1.0 - exp(-distance(p, cameraPosition - uBase) / 170.0)) * (1.0 - dayAt(p))); }`;

const noise = /* glsl */ `
  float hash(float v) { return fract(sin(v * 127.1) * 43758.5453); }
  float wave(float v) { float a = floor(v), t = v - a; return mix(hash(a), hash(a + 1.0), t * t * (3.0 - 2.0 * t)); }`;

/** One of the scans of rock. x is how bright a spot is, half being as bright as the rest, and yz how it slopes. */
const rock = /* glsl */ `
  uniform highp sampler2DArray uRock; uniform float uRush;
  const float WIDE[${Object.keys(ROCKS).length}] = float[](${Object.values(ROCKS).map(({ wide }) => wide.toFixed(1)).join(", ")});
  vec3 rockAt(vec2 seam, float kind) {
    int k = int(max(0.0, kind) + 0.5); vec2 at = seam / WIDE[k];
    // The same scan at another size hides that it repeats. Whoever rushes past sees no details.
    vec3 a = texture(uRock, vec3(at, float(k))).xyz, b = texture(uRock, vec3(at * 0.31 + vec2(0.37, 0.11), float(k))).xyz;
    return mix(vec3(0.5), vec3(a.x * (0.55 + 0.9 * b.x), a.yz * 0.65 + b.yz * 0.35), 1.0 - 0.85 * uRush);
  }
  /** Turns a slope on a wall into a direction. */
  vec3 toward(vec2 slope, vec3 n) { return normalize(n + vec3(-n.z, 0.0, n.x) * slope.x + vec3(0.0, slope.y, 0.0)); }`;

export const wallVertex = /* glsl */ `
  attribute vec3 aSeam, aColor, aLook; // how far along the walls, how deep in the record and how far above the gap; the kind of rock, whether it has bands, and whether it is the floor
  uniform vec3 uBase;
  varying vec3 vAt, vSeam, vColor, vLook;
  void main() { vAt = position; vSeam = aSeam; vColor = aColor; vLook = aLook; gl_Position = projectionMatrix * viewMatrix * vec4(position + uBase, 1.0); }`;
export const wallFragment = /* glsl */ `
  ${light}
  ${noise}
  ${rock}
  varying vec3 vAt, vSeam, vColor, vLook;
  void main() {
    // The old strata end where the sea came over them.
    if (vSeam.z > 0.0) discard;
    vec3 n = abs(vAt.x) > abs(vAt.z) ? vec3(-sign(vAt.x), 0.0, 0.0) : vec3(0.0, 0.0, -sign(vAt.z)), scan = rockAt(vSeam.xy * vec2(1.0, -1.0), vLook.x);
    float still = 1.0 - 0.85 * uRush, bend = 0.12 * wave(vSeam.x * 0.35), s = vSeam.y + bend;
    // Wide and narrow beds, a little lighter or darker than each other.
    float bed = (wave(s * 0.42) - 0.5) * 0.16 + (wave(s * 1.9) - 0.5) * 0.1 + vLook.y * (smoothstep(0.35, 0.65, wave(s * 4.6)) - 0.5) * 0.2;
    vec3 c = vColor * (0.42 + 1.16 * scan.x) * (1.0 + bed * still);
    // Nobody knows what was here, because the drill brought nothing up.
    if (vLook.x < -0.5) c = vec3(0.30, 0.31, 0.32) + 0.10 * smoothstep(0.42, 0.5, abs(fract((vSeam.x + vAt.y) * 0.55) - 0.5));
    // A dark line where the sea came over the old land.
    c *= 1.0 - 0.5 * smoothstep(-0.4, 0.0, vSeam.z);
    vec2 slope = (scan.yz - 0.5) * 2.2;
    gl_FragColor = vec4(deeper(lit(c, vAt, vLook.z > 0.5 ? normalize(vec3(slope.x, 2.4, -slope.y)) : toward(slope, n)), vAt), 1.0);
  }`;

export const rulerVertex = /* glsl */ `
  uniform vec3 uBase; varying vec3 vAt; varying vec2 vUv;
  void main() { vAt = position; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position + uBase, 1.0); }`;
export const rulerFragment = /* glsl */ `
  ${light}
  uniform sampler2D uDigits; uniform float uRush; varying vec3 vAt; varying vec2 vUv;
  void main() {
    vec3 n = abs(vAt.x) > abs(vAt.z) ? vec3(-sign(vAt.x), 0.0, 0.0) : vec3(0.0, 0.0, -sign(vAt.z));
    float a = (vUv.x < 0.0 ? 1.0 : texture2D(uDigits, vUv).a) * (0.9 - 0.6 * uRush);
    if (a < 0.02) discard;
    gl_FragColor = vec4(deeper(lit(vec3(0.97, 0.95, 0.88), vAt, n) + 0.12, vAt), a);
  }`;

/** A find on the wall. Each one is a square with its own picture, and drawn far larger than it is. */
export const findVertex = /* glsl */ `
  uniform vec3 uBase, uSpot; uniform float uSize; attribute vec3 aAcross; varying vec3 vAt, vNormal2; varying vec2 vUv;
  void main() { vUv = uv * 2.0 - 1.0; vNormal2 = normal; vAt = position + uSpot + aAcross * vUv.x * uSize + vec3(0.0, vUv.y * uSize, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(vAt + uBase, 1.0); }`;
export const findFragment = /* glsl */ `
  ${light}
  ${rock}
  uniform sampler2D uRelief; uniform vec3 uRockColor, uFirst, uSecond; uniform float uKind, uShine;
  varying vec3 vAt, vNormal2; varying vec2 vUv;
  void main() {
    float r = length(vUv), soft = fwidth(r), in_ = 1.0 - smoothstep(0.90 - soft, 0.90, r), edge = 1.0 - smoothstep(1.0 - soft, 1.0, r);
    if (edge < 0.01) discard;
    vec4 relief = texture2D(uRelief, vUv * 0.5 / 0.90 + 0.5); vec3 scan = rockAt(vUv * 1.6, uKind);
    vec3 c = uRockColor * (0.55 + 0.9 * scan.x); c = mix(c, uFirst, relief.z); c = mix(c, uSecond, relief.w);
    vec2 slope = (relief.xy * 2.0 - 1.0) * 1.7 + (scan.yz - 0.5) * 0.9 * (1.0 - max(relief.z, relief.w) * 0.7);
    vec3 n = toward(slope, vNormal2), to = normalize(vec3(0.0, uCabin + 4.5, 0.0) + vec3(-vNormal2.z, 0.0, vNormal2.x) * -6.0 - vAt), eye = normalize(cameraPosition - uBase - vAt);
    // A lamp of its own from above and from one side, so its shape stands out.
    vec3 seen = c * (0.26 + 1.05 * max(dot(n, to), 0.0)) * vec3(1.0, 0.95, 0.86) + vec3(1.0, 0.93, 0.8) * uShine * max(relief.z, relief.w) * pow(max(dot(n, normalize(to + eye)), 0.0), 34.0) * 0.8;
    seen = mix(vec3(1.0, 0.86, 0.58) * (0.8 + 0.2 * dayAt(vAt)), seen, in_);
    gl_FragColor = vec4(deeper(seen, vAt), edge * (1.0 - uRush));
  }`;

/** Whatever is built: the rim, the tower, the leaves and the cabin. */
export const builtVertex = /* glsl */ `
  attribute vec3 aColor; attribute float aPart; uniform vec3 uBase; varying vec3 vAt, vOwn, vNormal2, vColor; varying float vPart;
  void main() { vec4 p = modelMatrix * vec4(position, 1.0); vOwn = position; vAt = p.xyz - uBase; vNormal2 = normalize(mat3(modelMatrix) * normal); vColor = aColor; vPart = aPart; gl_Position = projectionMatrix * viewMatrix * p; }`;
export const builtFragment = /* glsl */ `
  ${light}
  ${noise}
  ${rock}
  varying vec3 vAt, vOwn, vNormal2, vColor; varying float vPart;
  void main() {
    vec3 n = normalize(vNormal2), c = vColor;
    if (${isPart(MADE.stripes)}) c = mix(vec3(0.13), c, step(0.5, fract((vOwn.x + vOwn.y + vOwn.z) * 0.7)));
    if (${isPart(MADE.field)}) { float grass = rockAt(vOwn.xz * 0.27, 0.0).x, soil = rockAt(vOwn.zx, 0.0).x; c = mix(c, vec3(0.42, 0.44, 0.29), smoothstep(0.42, 0.62, grass) * 0.7) * (0.45 + 1.1 * soil); }
    float glows = ${isPart(MADE.lamp)} ? 1.0 : 0.0, day = dayAt(vAt) * (1.0 - uNight);
    gl_FragColor = vec4(deeper(mix(lit(c, vAt, n), c * (1.0 - 0.15 * day), glows), vAt), 1.0);
  }`;
/** Glass, which shows mostly where people see it from the side. */
export const glassFragment = /* glsl */ `
  ${light}
  varying vec3 vAt, vNormal2, vColor; varying float vPart;
  void main() { float side = 1.0 - abs(dot(normalize(vNormal2), normalize(cameraPosition - uBase - vAt))); gl_FragColor = vec4(lit(vColor, vAt, vec3(0.0, 1.0, 0.0)) * 0.5 + 0.35, 0.05 + 0.4 * side * side * side); }`;

/** A box around the hole. The stencil finds the ground inside it, and nothing of the box itself shows. */
export const markVertex = /* glsl */ `uniform vec3 uBase; void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position + uBase, 1.0); }`;
export const markFragment = "void main() { gl_FragColor = vec4(0.0); }";
/** Wipes away what is there, down to the greatest depth. */
export const wipeVertex = "void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }";
export const wipeFragment = "void main() { gl_FragColor = vec4(0.035, 0.038, 0.045, 1.0); }";
/** The sky over the shaft, once nothing else of the city is drawn. */
export const skyFragment = /* glsl */ `uniform vec3 uHorizon, uSky; void main() { gl_FragColor = vec4(mix(uSky, uHorizon, 0.35), 1.0); }`;
