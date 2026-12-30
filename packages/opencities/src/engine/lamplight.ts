import * as THREE from "three";

/** One street lamp: where its light hangs in the scene, in meters, and how high that is above the ground under it. */
export type Shining = readonly [x: number, y: number, z: number, tall: number];

/** The squares that lamps are sorted into, in meters, so that a spot on the ground only asks the few around it. */
export const CELL = 40;
/** How far the light of a lamp reaches, and how wide it spreads, for each meter that it hangs above the ground. A street lamp throws more light to its sides than a bare bulb would, or the street would be dark halfway to the next one. */
const REACH = 4.5, SPREAD = 1.4;

/**
 * Sorts lamps into squares. The numbers come in pairs. The first ones are for the squares, row by row from the north: where the list of a square starts, and how many lamps it has.
 * After them come those lists, with two pairs for each lamp: its place, then how high it is, once in the scene and once above the ground. `box` is the west and north edge, and how many squares there are across and down.
 */
export function sortLamps(lamps: readonly Shining[]) {
  let west = Infinity, north = Infinity, east = -Infinity, south = -Infinity;
  for (const [x, , z, tall] of lamps) { const r = tall * REACH; west = Math.min(west, x - r); east = Math.max(east, x + r); north = Math.min(north, z - r); south = Math.max(south, z + r); }
  const across = Math.floor((east - west) / CELL) + 1, down = Math.floor((south - north) / CELL) + 1, squares = across * down, counts = new Uint32Array(squares);
  /** Goes through the squares that each lamp reaches. Its light is round, so it misses some corners of the box around it. */
  const each = (visit: (square: number, lamp: Shining) => void) => {
    for (const lamp of lamps) {
      const x = lamp[0] - west, z = lamp[2] - north, r = lamp[3] * REACH, right = Math.floor((x + r) / CELL), low = Math.floor((z + r) / CELL);
      for (let j = Math.floor((z - r) / CELL); j <= low; j++) for (let i = Math.floor((x - r) / CELL); i <= right; i++) {
        const dx = Math.max(i * CELL - x, 0, x - (i + 1) * CELL), dz = Math.max(j * CELL - z, 0, z - (j + 1) * CELL);
        if (dx * dx + dz * dz < r * r) visit(j * across + i, lamp);
      }
    }
  };
  // Counted first, so every list has its place before the lamps go into it.
  each((square) => { counts[square]++; });
  const pairs = new Float32Array(2 * across * Math.ceil((squares + 2 * counts.reduce((sum, n) => sum + n, 0)) / across));
  let next = squares;
  counts.forEach((n, square) => { pairs[2 * square] = next; next += 2 * n; });
  each((square, [x, y, z, tall]) => { const at = 2 * (pairs[2 * square] + 2 * pairs[2 * square + 1]++); pairs[at] = x; pairs[at + 1] = z; pairs[at + 2] = y; pairs[at + 3] = tall; });
  return { pairs, box: [west, north, across, down] as const };
}

/** The lamps that light the ground, for the materials with `LAMPS` in their defines. `shine` says which there are. Without any, the shader never asks for the picture. */
export function buildLamps() {
  const uniforms = { uLamps: { value: null as THREE.DataTexture | null }, uLampBox: { value: new THREE.Vector4(0, 0, 0, 0) } }, { uLamps, uLampBox } = uniforms;
  const dispose = () => { uLamps.value?.dispose(); uLamps.value = null; uLampBox.value.set(0, 0, 0, 0); };
  return {
    uniforms, dispose,
    shine(lamps: readonly Shining[]) {
      dispose();
      if (!lamps.length) return;
      const { pairs, box } = sortLamps(lamps);
      uLamps.value = new THREE.DataTexture(pairs, box[2], pairs.length / 2 / box[2], THREE.RGFormat, THREE.FloatType);
      uLamps.value.needsUpdate = true;
      uLampBox.value.set(...box);
    },
  };
}

/** `lamplight` is how much light the street lamps throw on level ground at a spot after dark. 1 is right under one of them. Multiply it with the color of the ground. Without `LAMPS`, nobody knows where they stand, and it is 0. */
export const lamplight = /* glsl */ `
  #ifdef LAMPS
  uniform highp sampler2D uLamps; uniform vec4 uLampBox;
  vec2 lampPair(int at) { int wide = int(uLampBox.z); return texelFetch(uLamps, ivec2(at % wide, at / wide), 0).rg; }
  vec3 lamplight(vec3 at) {
    vec2 cell = floor((at.xz - uLampBox.xy) / ${CELL.toFixed(1)});
    if (uNight < 0.004 || cell.x < 0.0 || cell.y < 0.0 || cell.x >= uLampBox.z || cell.y >= uLampBox.w) return vec3(0.0);
    vec2 list = lampPair(int(cell.y) * int(uLampBox.z) + int(cell.x));
    float sum = 0.0;
    for (int i = int(list.x), end = i + 2 * int(list.y); i < end; i += 2) {
      vec2 off = lampPair(i) - at.xz, high = lampPair(i + 1);
      // The square of how far away it is, for how far its light reaches, and how high it hangs over this spot.
      float far = dot(off, off) / (${(REACH * REACH).toFixed(4)} * high.y * high.y), up = high.x - at.y;
      if (far < 1.0 && up > 0.0) { float near = inversesqrt(up * up + dot(off, off) / ${(SPREAD * SPREAD).toFixed(4)}); sum += (1.0 - far) * (1.0 - far) * high.y * high.y * up * near * near * near; }
    }
    // Where many lamps stand close together, their light doesn't blind anyone.
    return vec3(0.86, 0.58, 0.31) * uNight * min(sum, 1.6);
  }
  #else
  vec3 lamplight(vec3 at) { return vec3(0.0); }
  #endif
`;
