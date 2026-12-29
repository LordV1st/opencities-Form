/** Pixels along one side of the picture of the waves. */
export const WAVES = 256;
/** How much brighter than the light around them the brightest lines on a bed can be. */
export const NET = 4;

/**
 * Small waves for all water, worked out once into a picture that repeats, so no pixel of the water has to work them out again. Red and green are how steep the water is along the picture and across it, where half is level.
 * Blue is how steep it is altogether, squared. Its smaller copies average that too, so from far away it still says how rough the water is where single waves are too small to see.
 * The fourth number is the light that these waves gather on a bed below them.
 */
export function wavePicture(side = WAVES) {
  const east = new Float32Array(side * side), south = new Float32Array(side * side), mask = side - 1;
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 44; n++) {
    // From two long waves to 26 short ones across the picture, mostly along the wind. Whole numbers make it repeat.
    const many = 2 * 13 ** (n / 43), turn = (next() + next() + next() - 1.5) * 1.5, kx = Math.round(many * Math.cos(turn)), kz = Math.round(many * Math.sin(turn)), long = Math.hypot(kx, kz) || 1, from = next() * Math.PI * 2;
    // Crests are sharper than troughs.
    const slope = Float32Array.from({ length: side }, (_, i) => { const a = (i / side) * Math.PI * 2 + from; return Math.cos(a) * Math.exp(1.1 * (Math.sin(a) - 1)); });
    for (let z = 0, i = 0; z < side; z++) for (let x = 0; x < side; x++, i++) { const s = slope[(kx * x + kz * z) & mask]; east[i] += (s * kx) / long; south[i] += (s * kz) / long; }
  }
  let sum = 0;
  for (let i = 0; i < east.length; i++) sum += east[i] ** 2 + south[i] ** 2;
  // Steepest is 1, which only few spots reach.
  const by = 0.42 / Math.sqrt(sum / east.length), light = new Float32Array(side * side), out = new Uint8Array(side * side * 4), whole = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  // Every spot of the surface bends its light a little to the side, and where it falls close together the bed is bright. Four rays for each pixel leave no gaps.
  const bend = side * 0.034;
  for (let z = 0; z < side; z++) for (let x = 0; x < side; x++) {
    const i = z * side + x, r = z * side + ((x + 1) & mask), b = ((z + 1) & mask) * side + x;
    for (const u of [0, 0.5]) for (const v of [0, 0.5]) {
      const px = x + u - (east[i] + (east[r] - east[i]) * u + (east[b] - east[i]) * v) * by * bend, pz = z + v - (south[i] + (south[r] - south[i]) * u + (south[b] - south[i]) * v) * by * bend, fx = Math.floor(px), fz = Math.floor(pz), tx = px - fx, tz = pz - fz;
      for (const [k, much] of [[0, (1 - tx) * (1 - tz)], [1, tx * (1 - tz)], [2, (1 - tx) * tz], [3, tx * tz]]) light[((fz + (k >> 1)) & mask) * side + ((fx + (k & 1)) & mask)] += much / 4;
    }
  }
  for (let i = 0; i < east.length; i++) { const x = Math.max(-1, Math.min(1, east[i] * by)), z = Math.max(-1, Math.min(1, south[i] * by)); out.set([whole(127.5 + x * 127.5), whole(127.5 + z * 127.5), whole((x * x + z * z) * 255), whole((light[i] * 255) / NET)], i * 4); }
  return out;
}
