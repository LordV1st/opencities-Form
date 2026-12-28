import type { Find } from "./shaft-shapes.ts";

/** How each find is colored: two paints that `reliefOf` mixes in, and how much it shines. */
export const FIND_LOOKS: Record<Find, { paints: [string, string]; shine: number }> = {
  boulder: { paints: ["#a8644f", "#a9aaa6"], shine: 0.15 }, inoceramus: { paints: ["#b9b1a0", "#8a8272"], shine: 0.2 }, plant: { paints: ["#1b1c1d", "#2c2d2e"], shine: 0.35 }, pyrite: { paints: ["#c9a94e", "#8d7431"], shine: 1 },
  coal: { paints: ["#131416", "#26282b"], shine: 0.8 }, ore: { paints: ["#d9d6cc", "#6b3d20"], shine: 0.7 }, goniatite: { paints: ["#6c6a63", "#9a8f74"], shine: 0.4 }, clam: { paints: ["#5d5c58", "#3a3b3d"], shine: 0.3 },
};
/** What is there at a spot: how high it stands out of the rock, and how much of the two paints it has. */
type Spot = readonly [high: number, first: number, second: number];
const NOTHING: Spot = [0, 0, 0], { abs, atan2, cos, exp, floor, hypot, log, max, min, PI, round, sin, sqrt } = Math;
/** A number between 0 and 1 that is always the same for the same place. */
const chance = (a: number, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const ease = (a: number, b: number, v: number) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A smooth random surface. */
const noise = (x: number, y: number) => { const a = floor(x), b = floor(y), s = ease(0, 1, x - a), t = ease(0, 1, y - b), row = (q: number) => chance(a, q) + (chance(a + 1, q) - chance(a, q)) * s; return row(b) + (row(b + 1) - row(b)) * t; };

/** A shell that grew from its beak at the top, always in the same shape: how far a spot was from there when the edge was there, from 0 to 1. `c` is the middle of the grown shell, seen from the beak, and `wide` and `high` are half its size. */
const grown = (x: number, y: number, [cx, cy]: [number, number], wide: number, high: number) => { const a = 1 / wide ** 2, b = 1 / high ** 2, along = x * cx * a + y * cy * b; return along <= 0 ? 9 : (x * x * a + y * y * b) / (2 * along); };

/** The shapes, over a square from -1 to 1. x goes right and y up. */
const SHAPES: Record<Find, (x: number, y: number) => Spot> = {
  // Stones that the ice brought from the north: round, and each of another kind.
  boulder(x, y) {
    let best = NOTHING;
    for (const [i, [a, b, r, flat, turn]] of [[-0.3, 0.16, 0.42, 0.78, 0.4], [0.36, 0.34, 0.3, 0.85, -0.5], [0.34, -0.26, 0.34, 0.7, 0.2], [-0.24, -0.5, 0.26, 0.8, -0.2], [0.02, 0.62, 0.17, 0.9, 0], [-0.68, -0.22, 0.16, 0.9, 0.8]].entries()) {
      const u = (x - a) * cos(turn) + (y - b) * sin(turn), v = ((y - b) * cos(turn) - (x - a) * sin(turn)) / flat, d = hypot(u, v) / (r * (1 + 0.12 * (noise(u / r + 9 * i, v / r) - 0.5)));
      if (d < 1) { const high = r * 0.62 * sqrt(1 - d * d), grain = noise(x * 46, y * 46) * 0.45 + 0.55; if (high > best[0]) best = [high + 0.004 * grain, i % 3 === 0 ? grain : 0.12, i % 3 === 0 ? 0 : grain * (i % 3 === 1 ? 0.95 : 0.6)]; }
    }
    return best;
  },
  // A clam of the chalk sea, with the wide, round folds that it is known for.
  inoceramus(x, y) {
    const g = grown(x + 0.16 + 0.1 * y, y - 0.7, [0.2, -0.72], 0.62, 0.74);
    if (g > 1) return NOTHING;
    const fold = abs(sin(g ** 0.82 * PI * 11)), rim = ease(1, 0.93, g);
    return [(0.26 * sqrt(max(0, 1 - g * g)) + 0.045 * fold * ease(0.03, 0.4, g)) * rim, 0.85 * rim, 0.55 * (1 - fold) * rim];
  },
  // A frond of a plant from the coal age, pressed flat and turned to coal.
  plant(x, y) {
    const sway = x - 0.1 * sin(y * 1.7 + 0.4), side = sway < 0 ? -1 : 1, out = abs(sway), reach = 0.74 * ease(1.02, -0.4, y) + 0.05, lean = 0.62;
    if (out < 0.016 + 0.012 * ease(1, -1, y) && y < 0.9) return [0.05, 1, 0];
    // Leaflets on both sides of each branch, and branches on both sides of the stem.
    const pitch = 0.19, t = y - out * lean - (side > 0 ? 0.095 : 0), k = round(t / pitch), off = (t - k * pitch) / hypot(1, lean), along = out * hypot(1, lean) + off * lean;
    if (along > reach || k * pitch > 0.86 || k * pitch < -1.02) return NOTHING;
    if (abs(off) < 0.007) return [0.035, 1, 0];
    const p = 0.062, m = round((along - abs(off) * 0.35) / p), u = along - abs(off) * 0.35 - m * p, long = 0.082 * ease(reach + 0.02, reach * 0.4, along) + 0.012, d = hypot(u / (p * 0.44), (abs(off) - long / 2) / (long / 2));
    return d < 1 && m > 0 ? [0.03 * sqrt(1 - d * d) + 0.004, 0.95, abs(u) < 0.004 ? 0.6 : 0.1] : NOTHING;
  },
  // Cubes of fool's gold, grown into each other.
  pyrite(x, y) {
    let best = NOTHING;
    for (let i = 0; i < 13; i++) {
      const a = chance(i, 1) * 2.4 + i, far = 0.62 * sqrt(i / 13), cx = far * cos(i * 2.4), cy = far * sin(i * 2.4), r = 0.12 + 0.2 * chance(i, 2) * (1 - far * 0.7), tilt = 0.35 + 0.3 * chance(i, 3);
      const u = ((x - cx) * cos(a) + (y - cy) * sin(a)) / r, v = ((y - cy) * cos(a) - (x - cx) * sin(a)) / r;
      if (abs(u) > 1.5 || abs(v) > 1.5) continue;
      // Three faces of a cube that stands at a slant. Fine lines run along each.
      const high = min(1 + u * tilt - v * tilt * 0.8, 2.1 - u * 1.9 - v * 0.3, 2.1 + v * 2.1 - u * 0.2, 2.1 + u * 2.3, 2.1 - v * 2.4), face = high === 1 + u * tilt - v * tilt * 0.8;
      if (high > 0 && high * r * 0.6 > best[0]) best = [high * r * 0.6 + (face ? 0.0025 * sin(u * 44) : 0.0025 * sin(v * 40)), 1, face ? 0 : 0.35];
    }
    return best;
  },
  // A seam of coal: shiny bands that break into blocks.
  coal(x, y) {
    const wave = y + 0.05 * sin(x * 2.2) + 0.03 * noise(x * 3, 4), edge = 0.5 + 0.05 * noise(x * 5, 1);
    if (abs(wave) > edge) return NOTHING;
    const row = floor(wave * 11 + 0.4 * noise(x * 4, 2)), step = 0.1 + 0.16 * chance(row, 5), col = floor(x / step + chance(row, 6)), fx = abs((x / step + chance(row, 6)) - col - 0.5) * 2, fy = abs(wave * 11 + 0.4 * noise(x * 4, 2) - row - 0.5) * 2, dull = chance(row, 7) > 0.6;
    return [(0.05 + 0.05 * chance(col, row)) * ease(1, 0.86, fx) * ease(1, 0.7, fy) + 0.03, 1, dull ? 0.9 : 0.1 * chance(col, row + 3)];
  },
  // A white vein of calcite with brown crystals of zinc blende.
  ore(x, y) {
    const line = (x * 0.55 + y * 0.83 + 0.09 * sin(x * 4 + 1) + 0.06 * noise(x * 6, y * 6)) / 0.34, vein = ease(1, 0.8, abs(line)), thin = ease(0.045, 0.02, abs(x * 0.9 - y * 0.42 - 0.34 + 0.05 * sin(y * 7)));
    let high = 0.05 * max(vein, thin * 0.8) * (0.75 + 0.5 * abs(((x * 7.3 + y * 3.1) % 1) - 0.5)), brown = 0;
    for (let i = 0; i < 12; i++) {
      const t = (i - 5.5) / 6.4, a = i * 1.9, r = 0.075 + 0.075 * chance(i, 8), cx = t * 0.83 + 0.1 * (chance(i, 9) - 0.5), cy = -t * 0.6 + 0.3 * (chance(i, 4) - 0.5), u = ((x - cx) * cos(a) + (y - cy) * sin(a)) / r, v = ((y - cy) * cos(a) - (x - cx) * sin(a)) / r;
      const rise = min(1 - v * 0.9, 1 + v * 0.7 - u * 1.1, 1 + v * 0.7 + u * 1.1);
      if (rise > 0 && 0.04 + rise * r * 0.55 > high) { high = 0.04 + rise * r * 0.55; brown = 1; }
    }
    return high > 0.004 ? [high, max(vein, thin), brown] : NOTHING;
  },
  // A goniatite, an old relative of the ammonites: a shell in a tight spiral, with the zigzag of its chamber walls.
  goniatite(x, y) {
    const r = hypot(x, y) / 0.86, turn = atan2(y, x) + PI, wider = 2.45, rate = log(wider) / (2 * PI), end = 5.2;
    if (r > 1 || r < 0.012) return NOTHING;
    // The outer edge of the whorl that a spot is in. It ends at the opening.
    let way = turn - end; if (way > 0) way -= 2 * PI;
    let outer = exp(rate * way);
    if (outer < r) return NOTHING;
    while (outer / wider > r) { outer /= wider; way -= 2 * PI; }
    const inner = outer / wider, t = (r - inner) / (outer - inner), round_ = sqrt(max(0, 1 - (2 * t - 0.86) ** 2 / 1.3)), old = way < -1.7;
    const seam = abs((((way * 17) / (2 * PI) + 0.34 * abs(((t * 2.6) % 1) * 2 - 1)) % 1) + 0.5) * 2, groove = old ? ease(0.16, 0.02, abs(1 - seam)) : 0, ribs = 0.006 * sin(way * 46 + t * 3);
    return [outer * 0.34 * round_ + ribs * (old ? 0.4 : 1) - groove * 0.018 + 0.02, 0.85, old ? 0.55 * (1 - groove) : 0.1];
  },
  // The flat clam that gave the Posidonia shale its name, with fine rings.
  clam(x, y) {
    const one = (px: number, py: number, size: number, turn: number): Spot => {
      const u = (px * cos(turn) + py * sin(turn)) / size, v = (py * cos(turn) - px * sin(turn)) / size, g = grown(u + 0.12, v - 0.62, [0.12, -0.66], 0.8, 0.68);
      if (g > 1 || v > 0.6) return NOTHING;
      const ring = abs(sin(g * PI * 19)), rim = ease(1, 0.95, g);
      return [size * (0.1 * sqrt(max(0, 1 - g * g)) + 0.02 * ring) * rim, 0.8 * rim, 0.7 * (1 - ring) * rim];
    };
    return [one(x + 0.2, y - 0.2, 0.68, 0.25), one(x - 0.5, y + 0.45, 0.42, -0.5), one(x + 0.55, y + 0.6, 0.28, 0.9)].reduce((a, b) => (b[0] > a[0] ? b : a));
  },
};

/** The picture of a find, as pixels: how it slopes to the right and up, and how much of its two paints is there. */
export function reliefOf(find: Find, side: number) {
  const out = new Uint8Array(side * side * 4), high = new Float32Array(side * side), byte = (v: number) => max(0, min(255, round(v)));
  for (let i = 0; i < high.length; i++) {
    const [h, first, second] = SHAPES[find](((i % side) + 0.5) / side * 2 - 1, (floor(i / side) + 0.5) / side * 2 - 1);
    high[i] = h; out[i * 4 + 2] = byte(first * 255); out[i * 4 + 3] = byte(second * 255);
  }
  // Slopes between the neighbors on both sides, in the same units along the picture as in height.
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const i = y * side + x, right = high[y * side + min(side - 1, x + 1)] - high[y * side + max(0, x - 1)], up = high[min(side - 1, y + 1) * side + x] - high[max(0, y - 1) * side + x];
    out[i * 4] = byte(127.5 - (right * side) / 4 * 127.5 * 0.7); out[i * 4 + 1] = byte(127.5 - (up * side) / 4 * 127.5 * 0.7);
  }
  return out;
}
