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
const one = (v: number) => (Math.abs(v) <= MOST ? letter(v) : `${LARGE}${letter(Math.floor((v + LIMIT) / BASE) - MOST)}${letter(((v + LIMIT) % BASE) - MOST)}`);
/** Whether `written` can hold them all. */
export const writable = (numbers: ArrayLike<number>) => { for (let i = 0; i < numbers.length; i++) if (!(Math.abs(numbers[i]) <= LIMIT)) return false; return true; };
/** Two numbers from -4 to 4 share a letter, because most are that small, and compress better together. */
const TWO = 4, SPAN = 2 * TWO + 1;
/** Whole numbers as text that compresses well. Two that don't fit into one letter stand behind a "~", each on its own. */
export const written = (numbers: ArrayLike<number>) => {
  const out: string[] = [];
  for (let i = 0; i < numbers.length; i += 2) {
    const a = numbers[i], b = numbers[i + 1];
    out.push(i + 1 === numbers.length ? LARGE + one(a) : Math.abs(a) <= TWO && Math.abs(b) <= TWO ? letter((a + TWO) * SPAN + b + TWO - MOST) : LARGE + one(a) + one(b));
  }
  return out.join("");
};
/** Reads them all. */
export function numbersOf(text: string) {
  const out = new Int16Array(text.length * 2), end = text.length, small = (c: number) => (c > 92 ? c - 81 : c - 80);
  let n = 0, i = 0;
  const next = () => { const c = text.charCodeAt(i++); return c === 126 ? small(text.charCodeAt(i++)) * BASE + small(text.charCodeAt(i++)) : small(c); };
  while (i < end) {
    const c = text.charCodeAt(i++);
    if (c === 126) { out[n++] = next(); if (i < end) out[n++] = next(); }
    else { const v = small(c) + MOST; out[n++] = Math.floor(v / SPAN) - TWO; out[n++] = (v % SPAN) - TWO; }
  }
  return out.subarray(0, n);
}

/** All heights of a map as text. `even` has a 1 for each square of `EVERY` heights that go straight from one kept height to the next, and `text` holds what all others are off from their guess. */
export type SmallHeights = { even: string; text: string; /** The steps of the finer squares, `fine` in `Hills`. */ finer?: string };

/** Goes through the heights in the order they are written: every fourth one, then those halfway between, and halfway again. `off` holds what each is off from what it would be on an even slope. This fills it, or with `back` fills the heights from it. It says how many there are. */
function through(up: Int32Array, across: number, even: Uint8Array, off: Int32Array | Int16Array, back: boolean) {
  const last = across - 1, squares = Math.floor(last / EVERY), full = squares * EVERY;
  let n = 0;
  for (let j = 0; j < across; j += EVERY) for (let i = 0; i < across; i += EVERY) {
    const k = j * across + i, west = k - EVERY, north = k - EVERY * across, guess = i && j ? up[west] + up[north] - up[north - EVERY] : i ? up[west] : j ? up[north] : 0;
    if (back) up[k] = guess + off[n++]; else off[n++] = up[k] - guess;
  }
  if (back) for (let b = 0; b < squares; b++) for (let a = 0; a < squares; a++) if (even[b * squares + a] === 1) {
    // The same as `between`, which would look for the four corners again for each height.
    const k = (b * across + a) * EVERY, w = up[k], e = up[k + EVERY], sw = up[k + EVERY * across], se = up[k + EVERY * across + EVERY];
    for (let v = 0; v < EVERY; v++) for (let u = 0; u < EVERY; u++) up[k + v * across + u] = Math.round(((w * (EVERY - u) + e * u) * (EVERY - v) + (sw * (EVERY - u) + se * u) * v) / (EVERY * EVERY));
  }
  for (let s = EVERY / 2; s >= 1; s /= 2) {
    const d = 2 * s, down = s * across;
    // First those between two in a row, then those between two rows, and then the middles.
    for (const [i0, j0] of [[s, 0], [0, s], [s, s]]) for (let j = j0; j < across; j += d) {
      const row = j < full ? Math.floor(j / EVERY) * squares : -1, north = j * across - down, south = j + s <= last ? j * across + down : north;
      for (let i = i0; i < across; i += d) {
        const k = j * across + i;
        if (row >= 0 && i < full && even[row + Math.floor(i / EVERY)] === 1) continue;
        // At the edge of the map there is a height on one side only.
        const west = k - s, east = i + s <= last ? k + s : west, guess = !j0 ? (up[west] + up[east] + 1) >> 1 : !i0 ? (up[north + i] + up[south + i] + 1) >> 1 : (up[west] + up[east] + up[north + i] + up[south + i] + 2) >> 2;
        if (back) up[k] = guess + off[n++]; else off[n++] = up[k] - guess;
      }
    }
  }
  return n;
}

/** Writes the heights of `Hills`, or nothing when they are too steep for it. */
export function packHeights(steps: number[], across: number): SmallHeights | null {
  const up = new Int32Array(steps.length), squares = Math.floor((across - 1) / EVERY), even = new Uint8Array(squares * squares).fill(1), room = new Int32Array(up.length);
  let sum = 0;
  for (let k = 0; k < up.length; k++) up[k] = sum += steps[k];
  for (let j = 0; j < squares * EVERY; j++) for (let i = 0; i < squares * EVERY; i++) if (up[j * across + i] !== between(up, across, i, j)) even[Math.floor(j / EVERY) * squares + Math.floor(i / EVERY)] = 0;
  const off = room.subarray(0, through(up, across, even, room, false));
  return !writable(off) ? null : { even: even.join(""), text: written(off) };
}

/** The heights as they were before `packHeights`. */
export function unpackHeights({ even, text }: SmallHeights, across: number): number[] {
  const up = new Int32Array(across * across), flags = new Uint8Array(even.length), steps = new Array<number>(up.length);
  for (let k = 0; k < flags.length; k++) flags[k] = even.charCodeAt(k) - 48;
  through(up, across, flags, numbersOf(text), true);
  for (let k = 0, before = 0; k < up.length; k++) { steps[k] = up[k] - before; before = up[k]; }
  return steps;
}
