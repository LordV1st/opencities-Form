import type { Ground, Hills } from "./hills.ts";

/** What `npm run relief` writes: heights between the corners of the ground's own squares, from a public laser scan. A square is cut in half on each side up to three times, so squares of 16 meters get a height every 2 meters where the ground is uneven, and none where it is flat. */
export type ReliefFile = {
  /** How many heights the map's ground had along one side when this was made. */
  across: number;
  /** The ground it was made for, as one number from `stampOf`. `npm run check` compares it, because these heights count from that ground. */
  stamp: number;
  /** What a number of 1 stands for, in centimeters. */
  unit: number;
  /** How often each square is cut in half, 0 to 3 times, row by row from the northwest. */
  cuts: string;
  /** How far each corner of the ground's own squares is off, in the same order. */
  corners: string;
  /** How far the middles are off after each cut. Every middle is guessed from what lies around it, so most of these are 0. Squares go from the last to the first, because each one takes its east and south side from its neighbors. See `grow`. */
  middles: string[];
};
/** The same heights, ready to look up. A square that is cut `cuts` times has n + 1 heights along each side, from place `first` in `fine`, with n = 2 ** cuts. */
export type Relief = {
  half: number; across: number;
  /** The corners of the ground's own squares, in meters. */
  up: Float32Array;
  cuts: Uint8Array; first: Int32Array; fine: Int16Array;
  /** How many steps of `fine` are a meter. */
  per: number;
  ground: Ground;
  /** The height at a corner of the finest squares, counted from the northwest. */
  at: (p: number, q: number) => number;
};

/** The finest squares along one side of the ground's own. */
export const PARTS = 8;
/** Most cuts: 2 ** 3 is `PARTS`. */
export const DEEPEST = 3;

// One letter for each number from -44 to 44, without the two that a JSON string has to escape. A larger one takes three letters.
const MOST = 44, BASE = 2 * MOST + 1, LARGE = "~";
const letter = (v: number) => String.fromCharCode(v + 80 + (v >= 12 ? 1 : 0));
/** Whole numbers as text that compresses well. */
export const written = (numbers: ArrayLike<number>) => {
  const out: string[] = [];
  for (let i = 0; i < numbers.length; i++) {
    const v = numbers[i], high = v + MOST * BASE + MOST;
    out.push(Math.abs(v) <= MOST ? letter(v) : `${LARGE}${letter(Math.floor(high / BASE) - MOST)}${letter((high % BASE) - MOST)}`);
  }
  return out.join("");
};
/** Reads them all. */
export function numbersOf(text: string) {
  const out = new Int16Array(text.length), one = (c: number) => (c > 92 ? c - 81 : c - 80);
  let n = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    out[n++] = c === 126 ? one(text.charCodeAt(++i)) * BASE + one(text.charCodeAt(++i)) : one(c);
  }
  return out.subarray(0, n);
}

type Own = Pick<Hills, "across" | "fine">;
/** Squares whose finer ground was made for this map by hand, such as an embankment, keep it. Each has its own heights without the last row and column, in meters. */
function handmade({ fine }: Own) {
  const out = new Map<number, Float32Array>();
  if (fine?.across !== PARTS) return out;
  let square = 0, sum = 0, s = 0;
  for (const step of fine.squares) { const own = new Float32Array(PARTS * PARTS); for (let i = 0; i < own.length; i++) own[i] = (sum += fine.steps[s++]) / 10; out.set(square += step, own); }
  return out;
}

/**
 * Works out the heights of all squares, a row at a time. `codes` says for each cut how many times `unit` the middles are off their guess. Reading a file and writing one go through here, so both guess the same: whoever writes one passes empty lists and `wanted`, which gives those numbers for a guess, the square and the place in it, counted in the finest squares.
 */
export function* grow({ half, across, fine }: Hills, up: Float32Array, asked: Uint8Array, unit: number, codes: (Int16Array | number[])[], wanted?: (guess: number, square: number, a: number, b: number) => number): Generator<void, Relief> {
  const own = handmade({ across, fine }), cuts = asked.slice(), first = new Int32Array(across * across), W = PARTS + 1, last = across - 1;
  for (const k of own.keys()) cuts[k] = DEEPEST;
  let size = 0, highest = 1;
  for (let k = 0; k < cuts.length; k++) { first[k] = size; if (cuts[k]) size += (2 ** cuts[k] + 1) ** 2; highest = Math.max(highest, Math.abs(up[k])); }
  // Centimeters, or coarser steps in the mountains, where they wouldn't fit.
  const list = new Int16Array(size), per = Math.min(100, Math.floor(30_000 / highest)), S = new Float64Array(W * W);
  const place = codes.map(() => 0);
  /** Copies the heights that a neighbor `k` has on its west or north side into the east or south side of the square being made, every `s` finest squares. `to` is where that side starts in `S`, and `by` how far apart its heights are. */
  const share = (k: number, west: boolean, s: number, to: number, by: number) => {
    const from = first[k], deep = cuts[k], n = 1 << deep, step = west ? n + 1 : 1, wide = PARTS >> deep;
    for (let t = s; t < PARTS; t += s) {
      const i = Math.floor(t / wide), u = (t - i * wide) / wide, a = list[from + i * step];
      S[to + t * by] = (u ? a + (list[from + (i + 1) * step] - a) * u : a) / per;
    }
  };
  const straight = (a: number, b: number, s: number, to: number, by: number) => { for (let t = s; t < PARTS; t += s) S[to + t * by] = a + ((b - a) * t) / PARTS; };
  for (let j = last - 1; j >= 0; j--) {
    for (let i = last - 1; i >= 0; i--) {
      const k = j * across + i, deep = cuts[k];
      if (!deep) continue;
      const s0 = PARTS >> deep, n = 1 << deep, most = asked[k];
      S[0] = up[k]; S[PARTS] = up[k + 1]; S[PARTS * W] = up[k + across]; S[W * W - 1] = up[k + across + 1];
      if (i + 1 < last && cuts[k + 1]) share(k + 1, true, s0, PARTS, W); else straight(S[PARTS], S[W * W - 1], s0, PARTS, W);
      if (j + 1 < last && cuts[k + across]) share(k + across, false, s0, PARTS * W, 1); else straight(S[PARTS * W], S[W * W - 1], s0, PARTS * W, 1);
      // A side is only as fine as the coarser of its two squares, and beyond that it stays straight.
      const west = i ? Math.min(most, asked[k - 1]) : 0, north = j ? Math.min(most, asked[k - across]) : 0;
      for (let cut = 1; cut <= most; cut++) {
        const s = PARTS >> cut, d = 2 * s, from = codes[cut - 1];
        let c = place[cut - 1];
        for (let b = 0; b < PARTS; b += d) for (let a = s; a < PARTS; a += d) { const p = b * W + a; let h = (S[p - s] + S[p + s]) / 2; if (b || cut <= north) { if (wanted) from[c] = wanted(h, k, a, b); h += from[c++] * unit; } S[p] = h; }
        for (let b = s; b < PARTS; b += d) for (let a = 0; a < PARTS; a += d) { const p = b * W + a; let h = (S[p - s * W] + S[p + s * W]) / 2; if (a || cut <= west) { if (wanted) from[c] = wanted(h, k, a, b); h += from[c++] * unit; } S[p] = h; }
        for (let b = s; b < PARTS; b += d) for (let a = s; a < PARTS; a += d) { const p = b * W + a, h = (S[p - s] + S[p + s] + S[p - s * W] + S[p + s * W]) / 4; if (wanted) from[c] = wanted(h, k, a, b); S[p] = h + from[c++] * unit; }
        place[cut - 1] = c;
      }
      const made = own.get(k);
      if (made) {
        for (let b = 0; b < PARTS; b++) for (let a = b ? 0 : 1; a < PARTS; a++) S[b * W + a] = made[b * PARTS + a];
        for (const [step, beside] of [[W, i ? cuts[k - 1] : 0], [1, j ? cuts[k - across] : 0]]) {
          const wide = PARTS >> beside;
          for (let t = 0; t < PARTS; t += wide) for (let u = 1; u < wide; u++) S[(t + u) * step] = S[t * step] + ((S[(t + wide) * step] - S[t * step]) * u) / wide;
        }
      }
      for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) list[first[k] + b * (n + 1) + a] = Math.round(S[b * s0 * W + a * s0] * per);
    }
    yield;
  }
  return { half, across, up, cuts, first, fine: list, per, ...lookup(half, across, up, cuts, first, list, per) };
}

function lookup(half: number, across: number, up: Float32Array, cuts: Uint8Array, first: Int32Array, list: Int16Array, per: number): Pick<Relief, "ground" | "at"> {
  const cell = (2 * half) / (across - 1), most = across - 1.001, last = across - 2;
  /** Two flat triangles in a square, the same ones the ground is drawn with, so nothing floats or sinks. */
  const flat = (from: ArrayLike<number>, at: number, row: number, u: number, v: number) => {
    const b = from[at + 1], d = from[at + row];
    if (u + v <= 1) { const a = from[at]; return a + (b - a) * u + (d - a) * v; }
    const e = from[at + row + 1];
    return e + (d - e) * (1 - u) + (b - e) * (1 - v);
  };
  const inside = (i: number, j: number, u: number, v: number) => {
    const k = j * across + i, deep = cuts[k];
    if (!deep) return flat(up, k, across, u, v);
    const n = 1 << deep, x = u * n, y = v * n, a = Math.min(n - 1, Math.floor(x)), b = Math.min(n - 1, Math.floor(y));
    return flat(list, first[k] + b * (n + 1) + a, n + 1, x - a, y - b) / per;
  };
  return {
    ground: (x, z) => {
      const c = Math.min(most, Math.max(0, (x + half) / cell)), r = Math.min(most, Math.max(0, (z + half) / cell)), i = Math.floor(c), j = Math.floor(r);
      return inside(i, j, c - i, r - j);
    },
    at: (p, q) => { const i = Math.min(last, p >> DEEPEST), j = Math.min(last, q >> DEEPEST); return inside(i, j, p / PARTS - i, q / PARTS - j); },
  };
}

/** The corners of the ground's own squares, in meters. */
export function cornersOf({ steps }: Pick<Hills, "steps">) {
  const up = new Float32Array(steps.length);
  let sum = 0;
  for (let i = 0; i < steps.length; i++) up[i] = (sum += steps[i]) / 10;
  return up;
}

/** One number for the heights that a file counts from, so that a change to them is noticed. */
export function stampOf({ across, steps, fine }: Pick<Hills, "across" | "steps" | "fine">) {
  let stamp = across;
  for (const list of [steps, fine?.squares ?? [], fine?.steps ?? []]) for (const v of list) stamp = (Math.imul(stamp, 31) + v) | 0;
  return stamp >>> 0;
}
/** How many numbers a file has to hold for each cut. */
export function middlesIn(across: number, cuts: ArrayLike<number>) {
  const out = Array<number>(DEEPEST).fill(0);
  for (let j = 0; j < across - 1; j++) for (let i = 0; i < across - 1; i++) {
    const k = j * across + i;
    for (let cut = 1, m = 1; cut <= cuts[k]; cut++, m *= 2) out[cut - 1] += 3 * m * m - (i && cuts[k - 1] >= cut ? 0 : m) - (j && cuts[k - across] >= cut ? 0 : m);
  }
  return out;
}

/** Reads the file a row at a time. */
function* rowsOf(hills: Hills, file: ReliefFile): Generator<void, Relief> {
  const up = cornersOf(hills), cuts = new Uint8Array(up.length), unit = file.unit / 100, corners = numbersOf(file.corners);
  for (let k = 0; k < cuts.length; k++) { cuts[k] = file.cuts.charCodeAt(k) - 48; up[k] += corners[k] * unit; }
  return yield* grow(hills, up, cuts, unit, file.middles.map(numbersOf));
}
/** Reads the file, or nothing if it was made for other ground. `rest` lets the page answer in between. */
export async function reliefOf(hills: Hills, file: ReliefFile, rest: () => Promise<void>): Promise<Relief | null> {
  if (hills.across !== file.across) return null;
  const rows = rowsOf(hills, file);
  for (let since = performance.now(); ; ) {
    const row = rows.next();
    if (row.done) return row.value;
    if (performance.now() - since > 25) { await rest(); since = performance.now(); }
  }
}
/** The same at once, for the builder. */
export function reliefNow(hills: Hills, file: ReliefFile): Relief | null {
  if (hills.across !== file.across) return null;
  const rows = rowsOf(hills, file);
  for (;;) { const row = rows.next(); if (row.done) return row.value; }
}

/**
 * Lifts raised roads out of the ground. Their heights are guesses from coarser ground, so the ramps and embankments that the finer heights show would bury some of them.
 * It changes the lists themselves, so that traffic, walkers and the small map keep to the same road.
 */
export function settle(decks: number[][], ground: Ground) {
  const STEP = 6, OVER = 0.06, EDGE = 0.8;
  for (const deck of decks) {
    const [width, ...line] = deck, half = (width / 2) * EDGE;
    // Cables aren't roads.
    if (width < 2) continue;
    const out = [width];
    for (let i = 0; i < line.length; i += 3) {
      const [x, y, h] = line.slice(i, i + 3).map((v) => v / 2), next = i + 3 < line.length, [dx, dy] = next ? [line[i + 3] / 2 - x, line[i + 4] / 2 - y] : [x - line[i - 3] / 2, y - line[i - 2] / 2], long = Math.hypot(dx, dy) || 1, ax = (dy / long) * half, ay = (-dx / long) * half, n = next ? Math.ceil(long / STEP) : 1;
      for (let k = 0; k < n; k++) {
        const t = k / n, px = x + dx * t, py = y + dy * t, own = k ? h + (line[i + 5] / 2 - h) * t : h, middle = ground(px, -py);
        // The road is level from side to side, so a slope beside it counts too, but not a steep bank.
        const under = Math.max(middle, ...[-1, 1].map((s) => Math.min(middle + 0.5, ground(px + ax * s, -(py + ay * s))))) + OVER;
        if (!k || under > own) out.push(px * 2, py * 2, Math.max(own, under) * 2);
      }
    }
    deck.splice(0, deck.length, ...out);
  }
}
