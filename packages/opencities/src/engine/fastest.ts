/** A piece of road between two spots, which are numbers from 0 on, and how many seconds it takes. */
export type Piece = { from: number; to: number; time: number; oneWay?: boolean };
/** The spot at the other end of a piece. */
export const beyond = ({ from, to }: Piece, end: number) => (from === end ? to : from);

/** A heap that gives back the cheapest thing first, as [cost, thing]. */
export function cheapestFirst<T>() {
  const heap: [cost: number, thing: T][] = [];
  return {
    get size() { return heap.length; },
    push(cost: number, thing: T) { const now: [number, T] = [cost, thing]; let i = heap.push(now) - 1; while (i) { const up = (i - 1) >> 1; if (heap[up][0] <= cost) break; heap[i] = heap[up]; i = up; } heap[i] = now; },
    /** Only while there is something in it. */
    pop(): [cost: number, thing: T] {
      const [top] = heap, last = heap.pop()!;
      if (!heap.length) return top;
      for (let i = 0; ;) { let c = 2 * i + 1; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (c >= heap.length || heap[c][0] >= last[0]) { heap[i] = last; return top; } heap[i] = heap[c]; i = c; }
    },
  };
}

export type Ways = ReturnType<ReturnType<typeof waysOn>>;
/** Finds the fastest ways on these pieces from one spot to all others, or with `home` from all others to that one. `time` says how many seconds each takes, or Infinity where no road goes. `by` is the last piece on the way there, and with `home` the first on the way back: its number twice, and one more when people drive it from its end, or -1. `order` lists all spots that can be reached, the nearest first. */
export function waysOn(spots: number, pieces: readonly Piece[]) {
  /** The pieces that meet at each spot, as in `by`, driven away from it. */
  const next: number[][] = Array.from({ length: spots }, () => []);
  pieces.forEach(({ from, to }, i) => { next[from].push(i * 2); next[to].push(i * 2 + 1); });
  return (start: number, home = false) => {
    const time = new Float64Array(spots).fill(Infinity), by = new Int32Array(spots).fill(-1), order: number[] = [], open = cheapestFirst<number>();
    time[start] = 0; open.push(0, start);
    while (open.size) {
      const [cost, at] = open.pop();
      // Someone got here faster since.
      if (cost > time[at]) continue;
      order.push(at);
      for (const step of next[at]) {
        const piece = pieces[step >> 1], other = beyond(piece, at), takes = cost + piece.time;
        // On the way home, the piece is driven toward the spot we come from.
        if ((piece.oneWay && Boolean(step & 1) !== home) || takes >= time[other]) continue;
        time[other] = takes; by[other] = home ? step ^ 1 : step; open.push(takes, other);
      }
    }
    return { time, by, order };
  };
}
