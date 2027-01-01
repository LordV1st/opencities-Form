import * as THREE from "three";
import type { Solid } from "./pick.ts";

// A preview. Puddles and damp streets in the rain, after explore/puddles.ts of the original, pull request 396.
// It holds two ways to draw them, to compare: `uPuddles` is 0 for none, 1 for the lean way with fewer steps and 2 for the full one,
// which also works out what doesn't show, as the original does, so that both cost what was measured.

/** How far the picture of rooftops reaches from its middle, in meters, and how many cells it has across. */
const REACH = 192, ACROSS = 128, CELL = (2 * REACH) / ACROSS, NOTHING = -500, LAMPS = 10;

/** Marks how high the buildings stand in each cell around a spot, row by row from the north. */
export function rooftops(solids: readonly Solid[], x: number, z: number) {
  const high = new Float32Array(ACROSS * ACROSS).fill(NOTHING), x0 = x - REACH, z0 = z - REACH;
  for (const { ring, box, high: top } of solids) {
    if (box.max.x < x0 || box.min.x > x + REACH || box.max.z < z0 || box.min.z > z + REACH) continue;
    const from = Math.max(0, Math.ceil((box.min.z - z0) / CELL - 0.5)), to = Math.min(ACROSS - 1, Math.floor((box.max.z - z0) / CELL - 0.5));
    for (let j = from; j <= to; j++) {
      const north = -(z0 + (j + 0.5) * CELL), cuts: number[] = [];
      for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) { const a = ring[i], b = ring[k]; if (a.y > north !== b.y > north) cuts.push(((b.x - a.x) * (north - a.y)) / (b.y - a.y) + a.x); }
      cuts.sort((a, b) => a - b);
      for (let k = 0; k + 1 < cuts.length; k += 2) for (let i = Math.max(0, Math.ceil((cuts[k] - x0) / CELL - 0.5)); i <= Math.min(ACROSS - 1, Math.floor((cuts[k + 1] - x0) / CELL - 0.5)); i++) high[j * ACROSS + i] = Math.max(high[j * ACROSS + i], top);
    }
  }
  return high;
}

const data = new Uint16Array(ACROSS * ACROSS).fill(THREE.DataUtils.toHalfFloat(NOTHING)), roofs = new THREE.DataTexture(data, ACROSS, ACROSS, THREE.RedFormat, THREE.HalfFloatType);
roofs.minFilter = roofs.magFilter = THREE.LinearFilter;
roofs.needsUpdate = true;
const where = new THREE.Vector3(0, 0, REACH), lamps = Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -999, 0, 0)), count = { value: 0 }, on = { value: 0 };
let all: readonly (readonly [number, number, number, number])[] = [], last = { x: Infinity, z: Infinity, map: -1 };
export const puddles = {
  uniforms: { uMirrorRoofs: { value: roofs }, uMirrorAt: { value: where }, uMirrorLamps: { value: lamps }, uMirrorCount: count, uPuddles: on } as Record<string, THREE.IUniform>,
  on,
  lamps(list: typeof all) { all = list; last.x = Infinity; },
  /** Looks around a spot again once it has moved, or once the map has changed, which `map` counts. Says whether anything changed. `solids` is only asked for then, because collecting them takes time. */
  around(solids: () => readonly Solid[], map: number, x: number, z: number) {
    if (Math.hypot(x - last.x, z - last.z) < 12 && map === last.map) return false;
    last = { x, z, map };
    where.set(x, z, REACH);
    rooftops(solids(), x, z).forEach((h, i) => { data[i] = THREE.DataUtils.toHalfFloat(h); });
    roofs.needsUpdate = true;
    const near = all.filter((l) => Math.hypot(l[0] - x, l[2] - z) < 90).sort((a, b) => Math.hypot(a[0] - x, a[2] - z) - Math.hypot(b[0] - x, b[2] - z)).slice(0, LAMPS);
    count.value = near.length;
    near.forEach((l, i) => lamps[i].set(l[0], l[1], l[2], l[3]));
    return true;
  },
};

/** `rained` wets the ground at a spot. `c` is its color in the light of the day, `dry` what it is made of, `n` which way it faces and `street` how much of it is paved. Goes after `floorShader`. */
export const puddleShader = /* glsl */ `
  #ifdef SHARP_GROUND
  uniform sampler2D uMirrorRoofs; uniform vec3 uMirrorAt; uniform vec4 uMirrorLamps[${LAMPS}]; uniform int uMirrorCount; uniform float uPuddles, uTime;
  bool full() { return uPuddles > 1.5; }
  vec3 wetSky(float up) { return mix(mix(uHorizon, uHorizon * 0.88, smoothstep(-0.01, 0.12, up)), uHorizon * 0.68, smoothstep(0.08, 0.4, up)); }
  float roofAt(vec2 p) { return texture2D(uMirrorRoofs, (p - uMirrorAt.xy) / (2.0 * uMirrorAt.z) + 0.5).r; }
  /** What still water mirrors: the sky, and the outlines of the buildings around, with made-up windows. */
  vec3 housesIn(vec3 at, vec3 c, vec2 way, float climb) {
    // Under a roof, or in a courtyard of a shape that is only roughly known, every step would meet a wall.
    if (roofAt(at.xz) > at.y + 0.5) return c;
    float far = 2.0, before = 0.0;
    for (int i = 0; i < 11; i++) {
      if (i >= 7 && !full()) break;
      if (roofAt(at.xz + way * far) > at.y + climb * far) {
        for (int k = 0; k < 6; k++) { if (k >= 5 && !full()) break; float mid = (before + far) * 0.5; if (roofAt(at.xz + way * mid) > at.y + climb * mid) far = mid; else before = mid; }
        vec2 hit = at.xz + way * far;
        float up = climb * far, side = hit.x * 0.7 + hit.y * 0.7;
        vec2 pane = vec2(side / 2.6, up / 3.0), in_ = abs(fract(pane) - 0.5);
        float glass = (1.0 - smoothstep(0.16, 0.30, in_.x)) * (1.0 - smoothstep(0.22, 0.34, in_.y)) * (1.0 - smoothstep(25.0, 70.0, far));
        vec3 brick = mix(vec3(0.46, 0.33, 0.28), vec3(0.52, 0.50, 0.47), step(0.5, speck(floor(hit / 14.0))));
        vec3 wall = mix(brick, vec3(0.24, 0.26, 0.29), glass * 0.8) * uShade * 0.8;
        vec3 lit = step(0.6, speck(floor(pane) + 7.0)) * vec3(1.0, 0.72, 0.42);
        return mix(wall, c, (1.0 - uNight) * 0.25 + 0.3 * smoothstep(20.0, 120.0, far)) + uNight * glass * lit * 0.8;
      }
      before = far;
      far *= full() ? 1.5 : 1.9;
    }
    return c;
  }
  vec3 lampsIn(vec3 at, vec2 way, float climb, float still) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < ${LAMPS}; i++) {
      if (i >= uMirrorCount) break;
      vec2 delta = uMirrorLamps[i].xz - at.xz; float away = dot(delta, way);
      if (away < 0.5) continue;
      float beside = (delta.x * way.y - delta.y * way.x) / (0.16 + away * mix(0.045, 0.02, still)), rise = (climb - (uMirrorLamps[i].y - at.y) / away) / mix(0.55, 0.2, still);
      sum += exp(-beside * beside - rise * rise) / (1.0 + away * 0.012);
    }
    return vec3(1.0, 0.70, 0.38) * sum;
  }
  vec2 ringsAt(vec2 at) {
    vec2 sum = vec2(0.0);
    for (int i = 0; i < 2; i++) {
      vec2 p = at * (i == 0 ? 2.1 : 3.3) + float(i) * 0.37, cell = floor(p), d = fract(p) - 0.5;
      float own = speck(cell), clock = uTime * 1.4 + own * 9.0, t = fract(clock);
      d += (vec2(speck(cell + floor(clock)), speck(cell - floor(clock) + 5.0)) - 0.5) * 0.5;
      float far = length(d) - t * 0.42;
      sum += normalize(d + 0.001) * sin(far * 60.0) * exp(-far * far * 700.0) * (1.0 - t);
    }
    return sum;
  }
  vec3 rained(vec3 c, vec3 at, vec3 n, float street, float d) {
    float rain = uWet * (1.0 - uSnow) * min(uPuddles, 1.0) * street;
    if (rain < 0.01) return c;
    float slope = length(n.xz) / max(n.y, 0.1), level = 1.0 - smoothstep(0.03, 0.08, slope);
    float need = 0.60 + 0.25 * (1.0 - uWet), dips = full() || level > 0.0 ? cloud(at.xz * 0.19 + 60.0) * 0.66 : 0.0;
    if (full() || dips + 0.34 > need) dips += cloud(at.xz * 0.63 + 4.0) * 0.24 + cloud(at.xz * 2.3) * 0.10;
    float stands = level * smoothstep(need, need + 0.045, dips) * rain, damp = rain * (1.0 - stands);
    c *= mix(1.0, 0.5, rain) * mix(1.0, 0.8, stands);
    vec3 eye = normalize(cameraPosition - at), up = vec3(0.0, 1.0, 0.0);
    float near = 1.0 - smoothstep(8.0, 26.0, d);
    if (full() || stands * near > 0.01) up.xz += ringsAt(at.xz) * 0.055 * stands * near + (vec2(cloud(at.xz * 3.1 + uTime * 0.7), cloud(at.xz * 3.1 + 30.0 - uTime * 0.6)) - 0.5) * 0.03 * stands * near;
    if (full() || (d < 22.0 && damp > 0.01)) up.xz += (vec2(cloud(at.xz * 6.0), cloud(at.xz * 6.0 + 40.0)) - 0.5) * 0.09 * damp * (1.0 - smoothstep(6.0, 22.0, d));
    up = normalize(up);
    float bare = 1.0 - clamp(dot(eye, up), 0.0, 1.0), much = 0.04 + 0.96 * bare * bare * bare;
    float shine = much * mix((0.26 + 0.3 * uNight) * damp, 0.95, stands);
    if (shine < 0.004) return c;
    vec3 r = reflect(-eye, up); r.y = abs(r.y);
    float run = max(length(r.xz), 0.001), climb = r.y / run; vec2 way = r.xz / run;
    vec3 seen = wetSky(r.y);
    if (full() || stands > 0.01) seen = mix(seen, housesIn(at, seen, way, climb), stands > 0.01 ? stands : 0.0);
    c = mix(c, seen, shine);
    if (uNight > 0.05) c += uNight * lampsIn(at, way, climb, stands) * mix(0.45 * damp, 1.0, stands) * (0.12 + 0.88 * much);
    return c;
  }
  #endif
`;
