/** Where a map draws nothing but the ground, it keeps every fourth height, and the ones between go straight from one to the next. */
export const EVERY = 4;

/** What a height is when it goes straight between the four kept ones around it. Whoever smooths the ground and whoever reads it again asks here, so both get the same whole numbers. */
export function between(up: ArrayLike<number>, across: number, i: number, j: number) {
  const last = across - 1, a = i - (i % EVERY), b = j - (j % EVERY), wide = Math.min(EVERY, last - a) || 1, tall = Math.min(EVERY, last - b) || 1, u = i - a, v = j - b;
  const k = b * across + a, east = u ? wide : 0, south = v ? tall * across : 0;
  return Math.round(((up[k] * (wide - u) + up[k + east] * u) * (tall - v) + (up[k + south] * (wide - u) + up[k + south + east] * u) * v) / (wide * tall));
}

// One letter for each number from -44 to 44, without the two that a JSON string has to escape. A larger one takes three letters.
const MOST = 44, BASE = 2 * MOST + 1, LARGE = "~", LIMIT = MOST * BASE + MOST;
const letter = (v: number) => String.fromCharCode(v + 80 + (v >= 12 ? 1 : 0));
/** Whole numbers as text that compresses well. */
export const written = (numbers: ArrayLike<number>) => {
  const out: string[] = [];
  for (let i = 0; i < numbers.length; i++) {
    const v = numbers[i], high = v + LIMIT;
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

/** All heights of a map as text. `even` has a 1 for each square of `EVERY` heights that go straight from one kept height to the next, and `text` holds the kept heights and then all others, each as what it is off from its neighbors. */
export type SmallHeights = { even: string; text: string };

const kept = (i: number, last: number) => i % EVERY === 0 || i === last;
/** Goes through the heights in the order they are written. `one` is told the spot, and what the height would be if the ground went on as it does to the west and north. */
function through(up: Int32Array, across: number, even: Uint8Array, one: (k: number, guess: number) => void) {
  const last = across - 1, squares = Math.ceil(last / EVERY);
  let west = 0, above = 0;
  for (let j = 0; j < across; j++) if (kept(j, last)) for (let i = 0; i < across; i++) if (kept(i, last)) {
    const k = j * across + i;
    one(k, i ? west : above);
    west = up[k];
    if (!i) above = west;
  }
  for (let j = 0; j < across; j++) {
    const row = Math.min(squares - 1, Math.floor(j / EVERY)) * squares, node = kept(j, last);
    for (let i = 0; i < across; i++) {
      if (node && kept(i, last)) continue;
      const k = j * across + i;
      if (even[row + Math.min(squares - 1, Math.floor(i / EVERY))]) { up[k] = between(up, across, i, j); continue; }
      one(k, i && j ? up[k - 1] + up[k - across] - up[k - across - 1] : up[i ? k - 1 : k - across]);
    }
  }
}

/** Writes the heights of `Hills`, or nothing when they are too steep for it. */
export function packHeights(steps: number[], across: number): SmallHeights | null {
  const up = new Int32Array(steps.length), last = across - 1, squares = Math.ceil(last / EVERY), even = new Uint8Array(squares * squares).fill(1), out: number[] = [];
  let sum = 0, steep = false;
  for (let k = 0; k < up.length; k++) up[k] = sum += steps[k];
  for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) if (up[j * across + i] !== between(up, across, i, j)) even[Math.min(squares - 1, Math.floor(j / EVERY)) * squares + Math.min(squares - 1, Math.floor(i / EVERY))] = 0;
  through(up, across, even, (k, guess) => { const off = up[k] - guess; steep ||= !(Math.abs(off) <= LIMIT); out.push(off); });
  return steep ? null : { even: even.join(""), text: written(out) };
}

/** The heights as they were before `packHeights`. */
export function unpackHeights({ even, text }: SmallHeights, across: number): number[] {
  const up = new Int32Array(across * across), flags = new Uint8Array(even.length), off = numbersOf(text), steps = new Array<number>(up.length);
  for (let k = 0; k < flags.length; k++) flags[k] = even.charCodeAt(k) - 48;
  let n = 0, before = 0;
  through(up, across, flags, (k, guess) => { up[k] = guess + off[n++]; });
  for (let k = 0; k < up.length; k++) { steps[k] = up[k] - before; before = up[k]; }
  return steps;
}
