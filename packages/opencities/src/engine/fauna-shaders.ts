import { fog, sunlight } from "./shaders.ts";

/** What the picture of all animals holds, one row for each: where it is and which way it looks, its size and how it lies, its twelve joints, and how much of it shows, how the ground rises to the east and south, and how high above it the animal is. */
export const COLUMNS = 6;
/** Joints of an animal, and the most spots and lines of its shadow, as `site/scripts/art/fauna` writes them. */
export const JOINTS = 12, SPOTS = 14, LIMBS = 12;
const row = /* glsl */ `
  uniform sampler2D uBeasts; uniform vec3 uPivot[${JOINTS}]; uniform vec3 uAxis[${JOINTS}]; uniform float uHeart;
  attribute float aWho;
  vec4 of(int column) { return texelFetch(uBeasts, ivec2(column, int(aWho + 0.5)), 0); }
  vec3 round_(vec3 v, vec3 axis, float a) { float c = cos(a), s = sin(a); return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c); }
  /** Lays the body down around its middle, and turns it the way it looks. */
  vec3 lie(vec3 v, vec4 place, vec4 self) { v = round_(round_(v, vec3(0.0, 0.0, 1.0), self.w), vec3(1.0, 0.0, 0.0), self.z); float s = sin(place.w), c = cos(place.w); return vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x); }
  /** Turns a corner by up to four joints, the outermost first. */
  void bend(inout vec3 p, inout vec3 n, vec4 joints, vec4 hold) {
    vec4 bends[3]; for (int i = 0; i < 3; i++) bends[i] = of(2 + i);
    for (int i = 0; i < 4; i++) {
      if (hold[i] <= 0.0) continue;
      int j = int(joints[i] + 0.5); float a = bends[j / 4][j % 4] * hold[i];
      p = uPivot[j] + round_(p - uPivot[j], uAxis[j], a); n = round_(n, uAxis[j], a);
    }
  }`;

/** `aAt` is a corner, and what it belongs to: 1 for a wing that only shows in the air, 2 for legs that are tucked away there, and 4 for what is flat and cut out of the picture. It hands on the same as `personVertex`, so animals wear the paint of people. */
export const beastVertex = /* glsl */ `
  ${row}
  attribute vec4 aAt; attribute vec4 aOut; attribute vec4 aJoints; attribute vec4 aHold; uniform float uUnit, uTall;
  varying vec2 vUv; varying vec3 vOut; varying vec3 vWorld; varying vec3 vTint; varying float vCut; varying float vUp; varying float vShow; varying float vDist;
  void main() {
    vec4 place = of(0), self = of(1), last = of(5); vec3 p = aAt.xyz * uUnit, n = aOut.xyz;
    int side = p.x > 0.0 ? 0 : 1; float open = self.y;
    if (aAt.w == 1.0) p = mix(uPivot[6 + side], p, open); else if (aAt.w == 2.0) p = mix(p, uPivot[4 + side], open);
    bend(p, n, aJoints, aHold);
    vUp = 0.12 + 0.6 * p.y / uTall;
    vec3 heart = vec3(0.0, uHeart, 0.0);
    vOut = lie(n, place, self); vWorld = place.xyz + (lie(p - heart, place, self) + heart) * self.x;
    vCut = step(3.5, aAt.w); vUv = uv; vShow = last.x; 
    // No two are quite as bright as each other. A small one is a little darker.
    vTint = vec3(self.x);
    vec4 mv = viewMatrix * vec4(vWorld, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv;
    // Both sides of a butterfly's wing lie almost in the same spot, so only the one that faces the eye is drawn.
    if (vCut > 0.5 && dot(vOut, cameraPosition - vWorld) < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;

const FOURS = Math.ceil((SPOTS * 3 + 3) / 4), packed = (n: number) => `vSpot[${n >> 2}].${"xyzw"[n & 3]}`, each = <T>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i));
/** The shadow is a sheet on the ground, away from the sun. Its corners work out where the shadow of each spot falls, and how high the spot is. */
export const beastShadeVertex = /* glsl */ `
  ${row}
  uniform vec3 uSun; uniform vec3 uSpot[${SPOTS}]; uniform vec4 uSpotJoints[${SPOTS}]; uniform vec4 uSpotHold[${SPOTS}]; uniform float uWide;
  varying vec3 vWorld; varying float vDist; flat varying vec4 vSpot[${FOURS}];
  void main() {
    vec4 place = of(0), self = of(1), last = of(5); vec2 rise = last.yz, slant = -uSun.xz / max(uSun.y, 0.25), lo = vec2(1e4), hi = vec2(-1e4); vec3 none = vec3(0.0), heart = vec3(0.0, uHeart, 0.0), fell[${SPOTS}];
    for (int i = 0; i < ${SPOTS}; i++) {
      vec3 p = uSpot[i]; bend(p, none, uSpotJoints[i], uSpotHold[i]);
      p = (lie(p - heart, place, self) + heart) * self.x; p.y += last.w;
      float far = (p.y - dot(rise, p.xz)) / max(1.0 + dot(rise, slant), 0.3);
      fell[i] = vec3(p.xz + slant * far, max(far, 0.0)); lo = min(lo, fell[i].xy); hi = max(hi, fell[i].xy);
    }
    vec2 room = vec2(uWide * self.x + 0.08), at = mix(lo - room, hi + room, position.xz);
    // Small animals are seen from close by, where a shadow must lie flat on the ground or it covers their feet.
    vWorld = vec3(place.x + at.x, place.y - last.w + clamp(0.004 * distance(cameraPosition, place.xyz), 0.003, 0.03) + dot(rise, at), place.z + at.y);
    // Spots stay small numbers, so that phones keep them exact.
    ${each(SPOTS, (i) => [0, 1, 2].map((k) => `${packed(i * 3 + k)} = fell[${i}].${"xyz"[k]};`).join(" ")).join("\n    ")}
    ${packed(SPOTS * 3)} = last.x; ${packed(SPOTS * 3 + 1)} = self.x; ${packed(SPOTS * 3 + 2)} = self.y;
    vec4 mv = viewMatrix * vec4(vWorld, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; vWorld.xz = at;
  }`;
export const beastShadeFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm; uniform vec3 uLimb[${LIMBS}]; varying vec3 vWorld; varying float vDist; flat varying vec4 vSpot[${FOURS}];
  void main() {
    vec3 spot[${SPOTS}]; ${each(SPOTS, (i) => `spot[${i}] = vec3(${[0, 1, 2].map((k) => packed(i * 3 + k)).join(", ")});`).join(" ")}
    float dark = 0.0, size = ${packed(SPOTS * 3 + 1)};
    for (int i = 0; i < ${LIMBS}; i++) {
      if (uLimb[i].z == 0.0) break;
      vec3 p = spot[int(uLimb[i].x + 0.5)], q = spot[int(uLimb[i].y + 0.5)]; vec2 way = q.xy - p.xy, to = vWorld.xz - p.xy;
      // Lines less than 0 wide are the wings of a bird, which show as far as they are open.
      float wide = size * (uLimb[i].z < 0.0 ? -uLimb[i].z * ${packed(SPOTS * 3 + 2)} : uLimb[i].z);
      if (wide < 1e-5) continue;
      float t = clamp(dot(to, way) / max(dot(way, way), 1e-6), 0.0, 1.0), high = mix(p.z, q.z, t), soft_ = 0.12 * wide + 0.03 * high;
      // High up, what is small casts hardly any shadow.
      dark = max(dark, (1.0 - smoothstep(-soft_, soft_, length(to - way * t) - wide)) * min(1.0, wide / (0.02 * high + 1e-4)));
    }
    float a = min(0.62, dark * uDark * 1.25 * (1.0 - uStorm * 0.85)) + 0.16 * dark * uStorm;
    gl_FragColor = vec4(vec3(0.03, 0.035, 0.05), a * ${packed(SPOTS * 3)} * (1.0 - 0.35 * uNight) * (1.0 - smoothstep(uFar * 0.25, uFar * 0.8, vDist)));
  }`;
