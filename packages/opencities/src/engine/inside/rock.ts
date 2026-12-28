import * as THREE from "three";

/** The scans that a wall can show at the same time. */
export const SLOTS = 3;
/** Layers that a wall can show at the same time. */
export const LAYERS = 14;
/** Half the height of the wall that is drawn with every bump, in meters, how far apart its corners are there, and how far down it goes. */
const FINE = 4.4, STEP = { small: 0.075, large: 0.045 }, DEEP = 90, HIGH = 60;

/** What the wall of a shaft needs to know. Angles run clockwise from north, as seen from above. */
export type Rock = {
  /** The depth of the cabin's floor, in meters, and how fast it moves, in meters a second. */ uDepth: THREE.IUniform<number>; uSpeed: THREE.IUniform<number>;
  /** Down to where each layer reaches, its color, and its scan, how thick its beds are and how much coal it holds. */ uEnd: THREE.IUniform<number[]>; uTint: THREE.IUniform<THREE.Color[]>; uLook: THREE.IUniform<THREE.Vector4[]>;
  /** For each scan: how many times it goes around, how far its bumps reach, its mean brightness, and how much of its own color stays. */ uScan: THREE.IUniform<THREE.Vector4[]>;
  uColor: THREE.IUniform<(THREE.Texture | null)[]>; uNormal: THREE.IUniform<(THREE.Texture | null)[]>; uMore: THREE.IUniform<(THREE.Texture | null)[]>;
  /** The direction toward which the layers fall, in radians, how steeply they do above and below the gap, as a slope, and how deep the gap is. */ uFall: THREE.IUniform<THREE.Vector4>;
  /** The two nearest hollows in the wall, both in the north: the middle of each over the cabin's floor, how much narrower than high it is, and its depth. */ uHollow: THREE.IUniform<THREE.Vector3[]>;
  uRound: THREE.IUniform<number>; uWet: THREE.IUniform<number>;
};

const shared = /* glsl */ `
#define SLOTS ${SLOTS}
#define LAYERS ${LAYERS}
uniform float uDepth, uSpeed, uRound, uWet;
uniform float uEnd[LAYERS]; uniform vec3 uTint[LAYERS]; uniform vec4 uLook[LAYERS]; uniform vec4 uScan[SLOTS];
uniform sampler2D uColor[SLOTS], uNormal[SLOTS], uMore[SLOTS];
uniform vec4 uFall; uniform vec3 uHollow[2];
float rHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// Noise that closes around the shaft: x counts whole cells around it, and there are "round" of them.
float rNoise(vec2 p, float round) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = mod(i.x, round), b = mod(i.x + 1.0, round);
  return mix(mix(rHash(vec2(a, i.y)), rHash(vec2(b, i.y)), f.x), mix(rHash(vec2(a, i.y + 1.0)), rHash(vec2(b, i.y + 1.0)), f.x), f.y);
}
/** How deep a spot of the wall lies within its layers, which fall to one side. The older ones below the gap fall more steeply, and are cut off by it. Two layers meet along an uneven line, which "torn" moves up and down. */
float bedOf(float angle, float depth, float torn, out float among) {
  float side = uRound * cos(angle - uFall.x), young = depth - uFall.y * side;
  if (young + torn < uFall.w) { among = young + torn; return young; }
  float old = depth - uFall.z * side;
  among = max(old + torn, uFall.w + 0.001); return old;
}
int layerOf(float bed) { int n = 0; for (int i = 0; i < LAYERS - 1; i++) n += bed > uEnd[i] ? 1 : 0; return n; }
/** The same scan a second time, mirrored and larger. Patches of both lie beside each other, so that no stone seems to come back. */
vec2 againOf(vec2 spot, float around) { float k = (around - 2.0) / around; return vec2(-spot.x * k + 0.37, spot.y * k + 0.61); }
float otherOf(float angle, float bed) { float u = angle / 6.2831853; return smoothstep(0.44, 0.56, rNoise(vec2(u * 10.0, bed * 0.42 + 3.0), 10.0) * 0.7 + rNoise(vec2(u * 37.0, bed * 1.7), 37.0) * 0.3); }
/** The shaft is blasted out of the rock, so it is never quite round. */
float wallAt(float angle, float depth, float y) {
  float u = angle / 6.2831853, r = uRound + (rNoise(vec2(u * 7.0, depth * 0.33), 7.0) - 0.5) * 0.5 + (rNoise(vec2(u * 19.0, depth * 0.9), 19.0) - 0.5) * 0.2;
  float across = (mod(angle + 9.42477796, 6.2831853) - 3.14159265) * uRound;
  for (int i = 0; i < 2; i++) {
    // Flatter at the bottom, so that something can stand in it.
    float up = y - uHollow[i].x; up = up < 0.0 ? up * 1.7 : up;
    r += uHollow[i].z * (1.0 - smoothstep(0.35, 1.12, length(vec2(across * uHollow[i].y, up)) / 1.05));
  }
  return r;
}`;

/** The angle and the height of a corner come in as x and y. */
const place = /* glsl */ `
float angle = position.x, y = position.y + uShift, depth = uDepth - y;
float among; float bed = bedOf(angle, depth, 0.0, among); int layer = layerOf(among), slot = int(uLook[layer].x);
vec4 scan = uScan[slot];
vec2 spot = vec2(angle / 6.2831853 * scan.x, bed * scan.x / (6.2831853 * uRound));
float high = 0.5;
#ifdef BUMPS
vec2 again = againOf(spot, scan.x); float other = otherOf(angle, bed);
if (slot == 0) high = mix(textureLod(uMore[0], spot, uBlur).b, textureLod(uMore[0], again, uBlur).b, other); else if (slot == 1) high = mix(textureLod(uMore[1], spot, uBlur).b, textureLod(uMore[1], again, uBlur).b, other); else high = mix(textureLod(uMore[2], spot, uBlur).b, textureLod(uMore[2], again, uBlur).b, other);
#endif
float r = wallAt(angle, depth, y);
vec3 way = vec3(sin(angle), 0.0, -cos(angle)), side = vec3(cos(angle), 0.0, sin(angle));
float across = (wallAt(angle + 0.02, depth, y) - r) / (0.02 * uRound), along = (wallAt(angle, depth - 0.07, y + 0.07) - r) / 0.07;
`;

const vertexHead = `${shared}
uniform float uShift, uBlur;
varying vec2 vRock; varying vec3 vRight, vUp;`;

/** The same corners for the picture and for the shadows. */
const moved = "vec3 transformed = way * (r - (high - 0.5) * scan.y + uBack) + vec3(0.0, y, 0.0);";

const fragmentHead = `${shared}
varying vec2 vRock; varying vec3 vRight, vUp;
vec4 rColor, rMore; vec3 rNormal; float rCoal, rDamp;
void read(int slot, vec2 at, vec2 dx, vec2 dy) {
  if (slot == 0) { rColor = textureGrad(uColor[0], at, dx, dy); rNormal = textureGrad(uNormal[0], at, dx, dy).xyz; rMore = textureGrad(uMore[0], at, dx, dy); }
  else if (slot == 1) { rColor = textureGrad(uColor[1], at, dx, dy); rNormal = textureGrad(uNormal[1], at, dx, dy).xyz; rMore = textureGrad(uMore[1], at, dx, dy); }
  else { rColor = textureGrad(uColor[2], at, dx, dy); rNormal = textureGrad(uNormal[2], at, dx, dy).xyz; rMore = textureGrad(uMore[2], at, dx, dy); }
  rNormal = rNormal * 2.0 - 1.0;
}
void readRock() {
  float angle = vRock.x, depth = vRock.y, u = angle / 6.2831853, torn = (rNoise(vec2(u * 60.0, depth * 0.5), 60.0) - 0.5) * 0.10 + (rNoise(vec2(u * 260.0, depth * 3.0), 260.0) - 0.5) * 0.03;
  float among, bed = bedOf(angle, depth, torn, among);
  int layer = layerOf(among), slot = int(uLook[layer].x);
  vec4 look = uLook[layer], scan = uScan[slot];
  float size = scan.x / (6.2831853 * uRound);
  vec2 spot = vec2(u * scan.x, bed * size);
  // A little warped, so that the same stone doesn't come back in the same shape.
  spot += (vec2(rNoise(vec2(u * 11.0, depth * 0.5), 11.0), rNoise(vec2(u * 13.0, depth * 0.45 + 7.0), 13.0)) - 0.5) * 0.10;
  // From the angle and the depth, because the layers jump where the old ones are cut off.
  float fall = (among > uFall.w ? uFall.z : uFall.y) * uRound * sin(angle - uFall.x);
  vec2 tilt = vec2(scan.x / 6.2831853, size), ax = dFdx(vRock), ay = dFdy(vRock), dx = vec2(ax.x, ax.y + fall * ax.x) * tilt, dy = vec2(ay.x, ay.y + fall * ay.x) * tilt;
  // Whoever rushes past sees streaks, as a camera would.
  float rush = uSpeed * size * 0.016;
  if (rush > abs(dy.y)) dy.y = dy.y < 0.0 ? -rush : rush;
  float other = otherOf(angle, bed);
  if (other < 1.0) read(slot, spot, dx, dy);
  if (other > 0.0) {
    vec4 color = rColor, more = rMore; vec3 bump = rNormal; float k = (scan.x - 2.0) / scan.x;
    read(slot, againOf(spot, scan.x), dx * vec2(-k, k), dy * vec2(-k, k));
    rNormal.x = -rNormal.x;
    if (other < 1.0) { rColor = mix(color, rColor, other); rMore = mix(more, rMore, other); rNormal = mix(bump, rNormal, other); }
  }
  // The light and dark of the scan, in the color that the record of the borehole names.
  vec3 own = rColor.rgb / scan.z; float grey = dot(own, vec3(0.2126, 0.7152, 0.0722));
  vec3 rock = uTint[layer] * mix(vec3(pow(grey, 0.9)), own, scan.w);
  rock *= 0.78 + 0.44 * rNoise(vec2(u * 9.0, bed * 0.8), 9.0);
  // Thin beds: some a little darker, as mud settled year after year.
  if (look.y > 0.0) { float b = bed / look.y, line = rNoise(vec2(u * 24.0, b), 24.0) * 0.6 + rHash(vec2(floor(b + rNoise(vec2(u * 30.0, b * 0.3), 30.0) * 0.7), 3.0)) * 0.8; rock *= 0.72 + 0.4 * line; }
  // Seams of coal lie between the beds, black and shining.
  rCoal = 0.0;
  if (look.z > 0.0) {
    float seam = fract(bed / 1.9 + 0.1), wide = 0.05 + 0.10 * rHash(vec2(floor(bed / 1.9 + 0.1), 9.0));
    rCoal = look.z * smoothstep(0.0, 0.012, seam) * (1.0 - smoothstep(wide, wide + 0.012, seam + (grey - 1.0) * 0.012));
    rock = mix(rock, vec3(0.012, 0.012, 0.014) * (0.6 + 0.8 * grey), rCoal);
  }
  // Water seeps out of cracks and runs down the wall.
  float run = u + (rNoise(vec2(u * 23.0, depth * 0.7), 23.0) - 0.5) * 0.045 + (rNoise(vec2(u * 90.0, depth * 2.6), 90.0) - 0.5) * 0.012;
  rDamp = uWet * smoothstep(0.5, 0.8, rNoise(vec2(run * 31.0, depth * 0.17), 31.0) * 0.5 + rNoise(vec2(run * 97.0, depth * 0.4), 97.0) * 0.26 + rNoise(vec2(u * 410.0, depth * 9.0), 410.0) * 0.12 + (1.0 - rMore.b) * 0.2);
  rock *= 1.0 - 0.38 * rDamp;
  rColor = vec4(rock, 1.0);
}`;

/** The wall of a shaft: real scanned rock, in the layers and colors of a borehole. It stays around the cabin, and the rock runs along it. */
export function rockWall(rock: Rock, small: boolean) {
  const trash: { dispose(): void }[] = [], group = new THREE.Group();
  const patch = (m: THREE.Material, own: Record<string, THREE.IUniform>, bumps: boolean, solid: boolean) => {
    if (bumps) m.defines = { ...m.defines, BUMPS: 1 };
    m.customProgramCacheKey = () => `rock-${bumps}-${solid}`;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, rock, own);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${vertexHead}\nuniform float uBack;`);
      if (solid) {
        s.vertexShader = s.vertexShader
          .replace("#include <beginnormal_vertex>", `${place}\nvec3 objectNormal = normalize(-way + side * across + vec3(0.0, along, 0.0));`)
          .replace("#include <begin_vertex>", `${moved}\nvRock = vec2(angle, depth); vRight = normalMatrix * normalize(side + way * across); vUp = normalMatrix * normalize(vec3(0.0, 1.0, 0.0) + way * along);`);
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", `#include <common>\n${fragmentHead}`)
          .replace("#include <map_fragment>", "readRock(); diffuseColor.rgb = rColor.rgb;")
          .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(mix(clamp(rMore.g * 0.95 + 0.05, 0.0, 1.0), 0.34, rCoal), 0.16, rDamp * 0.85);")
          .replace("#include <normal_fragment_maps>", "normal = normalize(normalize(vRight) * rNormal.x + normalize(vUp) * rNormal.y * mix(1.0, 0.5, rDamp) + normal * max(rNormal.z, 0.2));")
          .replace("#include <aomap_fragment>", "float shade = mix(1.0, rMore.r, 0.85); reflectedLight.indirectDiffuse *= shade; reflectedLight.indirectSpecular *= shade; reflectedLight.directDiffuse *= mix(1.0, rMore.r, 0.35);");
      } else s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", `${place}\n${moved}`);
    };
    trash.push(m);
    return m;
  };
  /** A piece of the wall between two heights, in `parts` around the shaft, so that only what is in view is drawn. Its corners jump along with the rock, a whole step at a time, so bumps never swim. */
  const piece = (rows: number[], columns: number, step: number, parts: number, own: { uShift: THREE.IUniform<number>; uBack: THREE.IUniform<number>; uBlur: THREE.IUniform<number> }, bumps: boolean) => {
    const look = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, shadowSide: THREE.FrontSide }), own, bumps, true), dark = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), own, bumps, false);
    const many = Math.ceil(columns / parts), n = many + 1, low = rows[0], high = rows[rows.length - 1], round = rock.uRound.value;
    for (let p = 0; p < parts; p++) {
      const at: number[] = [], index: number[] = [];
      for (const y of rows) for (let i = 0; i <= many; i++) at.push(((p + i / many) / parts) * Math.PI * 2, y, 0);
      for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < many; i++) { const a = r * n + i, b = a + 1, c = a + n, d = c + 1; if ((r + i) % 2) index.push(a, b, d, a, d, c); else index.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("normal", new THREE.Int8BufferAttribute(at.length, 3)), mesh = new THREE.Mesh(g, look), way = ((p + 0.5) / parts) * Math.PI * 2;
      g.setIndex(index);
      // The shader works out the normals too, but without any three.js would make every triangle flat.
      // It also moves the corners, so where they end up is said here. A hollow reaches farther out.
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(Math.sin(way) * round, (low + high) / 2, -Math.cos(way) * round), Math.hypot((high - low) / 2, parts > 1 ? (Math.PI / parts) * round : round) + 1.6);
      mesh.customDepthMaterial = dark;
      mesh.castShadow = bumps; mesh.receiveShadow = true;
      trash.push(g);
      group.add(mesh);
    }
    return { own, step };
  };
  const span = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  const step = STEP[small ? "small" : "large"], round = Math.round((2 * Math.PI * rock.uRound.value) / step / 8) * 8, mid = step * 5, own = (back: number, blur: number) => ({ uShift: { value: 0 }, uBack: { value: back }, uBlur: { value: blur } });
  const pieces = [
    piece(span(1.5 - FINE, 1.5 + FINE, step), round, step, 8, own(0, small ? 3 : 2.4), true),
    piece(span(-22, 1.5 - FINE + mid * 2, mid), Math.round(round / 5), mid, 1, own(0.03, 5), true),
    piece(span(1.5 + FINE - mid * 2, 18, mid), Math.round(round / 5), mid, 1, own(0.03, 5), true),
    piece(span(-DEEP, -21, 1.5), 96, 1.5, 1, own(0.05, 9), false),
    piece(span(17, HIGH, 1.5), 96, 1.5, 1, own(0.05, 9), false),
  ];
  return {
    group,
    /** Puts the corners of the wall where they were on the rock. */
    step() { for (const { own, step } of pieces) own.uShift.value = rock.uDepth.value % step; },
    dispose() { for (const o of trash) o.dispose(); },
  };
}
