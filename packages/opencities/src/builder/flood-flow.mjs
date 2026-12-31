// Works out which way the water of heavy rain flows. The federal maps say how fast it is, but not where it goes in North Rhine-Westphalia, so this follows the ground.

/** The four cells beside one of a square, below 0 where it ends. */
export const besideOf = (i, side) => { const x = i % side; return [x ? i - 1 : -1, x + 1 < side ? i + 1 : -1, i - side, i + side < side * side ? i + side : -1]; };
/** How far every spot of a surface is drawn toward its neighbors each time. */
const PULL = 1.85;

/**
 * Evens out heights over some cells of a square, as water does. Each is held to its `wish` as strongly as `keep` says, and drawn to the cells beside it as strongly as `ease` says for the two of them.
 * It gives the heights, and for each cell the numbers of its four neighbors and how strongly it is drawn to them. A missing one is the cell itself, which draws nothing.
 * @param {ArrayLike<number>} cells @param {number} side @param {Float64Array} wish @param {Float64Array} keep @param {(cell: number, beside: number) => number} ease @param {number} rounds
 */
export function evened(cells, side, wish, keep, ease, rounds) {
  const many = cells.length, own = new Int32Array(side * side).fill(-1), level = wish.slice(), sums = keep.slice(), beside = new Int32Array(many * 4), eases = new Float64Array(many * 4);
  for (let k = 0; k < many; k++) own[cells[k]] = k;
  for (let k = 0; k < many; k++) besideOf(cells[k], side).forEach((n, j) => {
    const o = own[n] ?? -1;
    beside[k * 4 + j] = o < 0 ? k : o;
    if (o >= 0) sums[k] += eases[k * 4 + j] = ease(cells[k], n);
  });
  for (let round = 0; round < rounds; round++) for (let k = 0, a = 0; k < many; k++, a += 4)
    level[k] += ((keep[k] * wish[k] + eases[a] * level[beside[a]] + eases[a + 1] * level[beside[a + 1]] + eases[a + 2] * level[beside[a + 2]] + eases[a + 3] * level[beside[a + 3]]) / sums[k] - level[k]) * PULL;
  return { level, beside, eases };
}

/** How many cells beside fast water still count, so that a stream can turn before it slows down. */
const BESIDE = 12;
/** How fast water flows where the maps give no speed, in m/s. */
const SLOW = 0.03;
/** How much a spot keeps the height of its ground, and how often it is evened out. The less it keeps, the longer a dam or a hedge in the ground can be that the water passes. */
const KEEP = 0.001, ROUNDS = 200;

/**
 * Which way the water goes in each cell of a square, as two numbers east and south whose length is its speed. `speed` is the speed of each cell in m/s, `wet` says where there is water, and `land` gives the height of the ground at a cell.
 * The ground alone goes up and down along a stream, so this evens it out, but only across water, and more easily where the water is fast. Then the way is down. On the streams of Oelde, whose way is known, it is right at 97 of 100 spots.
 * @param {Float32Array} speed @param {Uint8Array} wet @param {number} side @param {(cell: number) => number} land
 */
export function flowOf(speed, wet, side, land) {
  const taken = new Uint8Array(speed.length), found = [], take = (i) => { taken[i] = 1; found.push(i); };
  for (let i = 0; i < speed.length; i++) if (speed[i]) take(i);
  for (let n = 0, from = 0; n < BESIDE; n++) for (const to = found.length; from < to; from++) for (const k of besideOf(found[from], side)) if (wet[k] && !taken[k]) take(k);
  const cells = Int32Array.from(found).sort(), fast = (i) => speed[i] || SLOW;
  const { level, beside, eases } = evened(cells, side, Float64Array.from(cells, land), Float64Array.from(cells, (i) => KEEP * fast(i)), (i, n) => (2 * fast(i) * fast(n)) / (fast(i) + fast(n)), ROUNDS);
  const east = new Float32Array(speed.length), south = new Float32Array(speed.length);
  for (let k = 0, a = 0; k < cells.length; k++, a += 4) {
    const i = cells[k], down = (j) => eases[a + j] * (level[k] - level[beside[a + j]]), x = down(1) - down(0), z = down(3) - down(2), long = Math.hypot(x, z);
    if (speed[i] && long) { east[i] = (x / long) * speed[i]; south[i] = (z / long) * speed[i]; }
  }
  return { east, south };
}
