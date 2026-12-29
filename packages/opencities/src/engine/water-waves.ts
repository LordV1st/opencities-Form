/** Pixels along one side of the picture of the waves. */
export const WAVES = 256;
/** Level water, until the picture is there. */
export const LEVEL = [128, 128, 0, 64];
/** How much brighter than the light around them the brightest lines on a bed can be. */
export const NET = 4;

/**
 * Small waves for streams and lakes, worked out once into a picture that repeats, so no pixel of the water has to work them out again. Red and green are how steep the water is along the picture and across it, where half is level.
 * Blue is how steep it is altogether, squared. Its smaller copies average that too, so from far away it still says how rough the water is where single waves are too small to see.
 * The fourth number is the light that these waves gather on a bed below them.
 */
export function wavePicture(side = WAVES) {
  const east = new Float32Array(side * side), south = new Float32Array(side * side), mask = side - 1;
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 44; n++) {
    // From two long waves to 26 short ones across the picture, mostly along the wind. Whole numbers make it repeat.
    const many = 2 * 13 ** (n / 43), turn = (next() + next() + next() - 1.5) * 0.95, kx = Math.max(1, Math.round(many * Math.cos(turn))), kz = Math.round(many * Math.sin(turn)), long = Math.hypot(kx, kz), from = next() * Math.PI * 2;
    // Crests are sharper than troughs.
    const slope = Float32Array.from({ length: side }, (_, i) => { const a = (i / side) * Math.PI * 2 + from; return Math.cos(a) * Math.exp(1.1 * (Math.sin(a) - 1)); });
    for (let z = 0, i = 0; z < side; z++) for (let x = 0; x < side; x++, i++) { const s = slope[(kx * x + kz * z) & mask]; east[i] += (s * kx) / long; south[i] += (s * kz) / long; }
  }
  let sum = 0;
  for (let i = 0; i < east.length; i++) sum += east[i] ** 2 + south[i] ** 2;
  // Steepest is 1, which only few spots reach.
  const by = 0.42 / Math.sqrt(sum / east.length), light = new Float32Array(side * side), out = new Uint8ClampedArray(side * side * 4);
  // Every spot of the surface bends its light a little to the side, and where it falls close together the bed is bright. Four rays for each pixel leave no gaps.
  const bend = side * 0.034;
  for (let z = 0; z < side; z++) for (let x = 0; x < side; x++) {
    const i = z * side + x, r = z * side + ((x + 1) & mask), b = ((z + 1) & mask) * side + x;
    for (const u of [0, 0.5]) for (const v of [0, 0.5]) {
      const px = x + u - (east[i] + (east[r] - east[i]) * u + (east[b] - east[i]) * v) * by * bend, pz = z + v - (south[i] + (south[r] - south[i]) * u + (south[b] - south[i]) * v) * by * bend, fx = Math.floor(px), fz = Math.floor(pz), tx = (px - fx) / 4, tz = pz - fz;
      const here = (fz & mask) * side, below = ((fz + 1) & mask) * side, left = fx & mask, right = (fx + 1) & mask;
      light[here + left] += (0.25 - tx) * (1 - tz); light[here + right] += tx * (1 - tz); light[below + left] += (0.25 - tx) * tz; light[below + right] += tx * tz;
    }
  }
  for (let i = 0, k = 0; i < east.length; i++) {
    const x = Math.max(-1, Math.min(1, east[i] * by)), z = Math.max(-1, Math.min(1, south[i] * by));
    out[k++] = 127.5 + x * 127.5; out[k++] = 127.5 + z * 127.5; out[k++] = (x * x + z * z) * 255; out[k++] = (light[i] * 255) / NET;
  }
  return new Uint8Array(out.buffer);
}
