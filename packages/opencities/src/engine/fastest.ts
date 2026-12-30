/** A piece of road between two spots, which are numbers from 0 on, and how many seconds it takes. */
export type Piece = { from: number; to: number; time: number; oneWay?: boolean };
/** The fastest ways from one spot to all others, or with `home` from all others to that one. `time` says how many seconds each takes, or Infinity where no road goes. `by` is the last piece on the way there, and with `home` the first on the way back: its number twice, and one more when people drive it from its end, or -1. */
export function fastest(spots: number, pieces: readonly Piece[], from: number, home = false) {
  const time = new Float64Array(spots).fill(Infinity), by = new Int32Array(spots).fill(-1), next = aroundOf(spots, pieces), queue = [from];
  time[from] = 0;
  // Whoever is reached faster than before tells the next ones again, until nothing changes.
  for (const at of queue) for (const step of next[at]) {
    const { from: a, to: b, time: takes, oneWay } = pieces[step >> 1], turned = step & 1, other = turned ? a : b;
    // On the way home, the piece is driven toward the spot we come from.
    if (oneWay && Boolean(turned) !== home) continue;
    if (time[at] + takes < time[other] - 1e-6) { time[other] = time[at] + takes; by[other] = home ? step ^ 1 : step; queue.push(other); }
  }
  return { time, by };
}
const known = new WeakMap<readonly Piece[], number[][]>();
/** The pieces that meet at each spot, as in `by`, driven away from it. */
function aroundOf(spots: number, pieces: readonly Piece[]) {
  let next = known.get(pieces);
  if (!next) { known.set(pieces, (next = Array.from({ length: spots }, () => []))); pieces.forEach(({ from, to }, i) => { next![from].push(i * 2); next![to].push(i * 2 + 1); }); }
  return next;
}
