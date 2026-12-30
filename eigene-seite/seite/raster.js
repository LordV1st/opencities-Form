// Pictures of numbers, such as how hot or how loud it is at every spot, and how a file keeps them. Works without the page, so it can be tested.

/** In a file, each number of a picture is one letter. For a picture that is much like another one, it only says how much the two differ, which packs better. */
const LETTERS = 91;
const FIRST = 35, BACKSLASH = 92;
const letter = (n) => { const code = FIRST + n; return String.fromCharCode(code < BACKSLASH ? code : code + 1); };
const valueOf = (code) => code - FIRST - (code > BACKSLASH ? 1 : 0);
export const pack = (all, like) => Array.from(all, (v, i) => letter((v - (like?.[i] ?? 0) + LETTERS) % LETTERS)).join("");
export function unpack(text, like) {
  const all = new Uint8Array(text.length);
  for (let i = 0; i < all.length; i++) all[i] = (valueOf(text.charCodeAt(i)) + (like ? like[i] : 0)) % LETTERS;
  return all;
}
/** One number of a picture, without unpacking all of them. `like` is the one at the same place of the picture that it is much like. */
export const numberAt = (text, i, like = 0) => (valueOf(text.charCodeAt(i)) + like) % LETTERS;

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Paints a picture of numbers: `toneOf` gives red, green, blue and how much it covers for each of them. 0 stays clear. */
export function painted(numbers, toneOf) {
  const tones = new Uint8Array(LETTERS * 4), pixels = new Uint32Array(numbers.length);
  for (let v = 1; v < LETTERS; v++) tones.set(toneOf(v), v * 4);
  // Four bytes at once, because there can be more than a million pixels.
  const words = new Uint32Array(tones.buffer);
  for (let i = 0; i < pixels.length; i++) pixels[i] = words[numbers[i]];
  return new Uint8Array(pixels.buffer);
}

/** Makes something when it is first asked for, and keeps it. */
export const once = (make) => { let made; return () => (made ??= make()); };
/** Gives the place of a spot in a picture of so many pixels that fills `box`, or -1 outside of it. */
export const placeIn = ([south, west, north, east], wide, high) => ([lat, lon]) => { const x = Math.floor(((lon - west) / (east - west)) * wide), y = Math.floor(((north - lat) / (north - south)) * high); return x < 0 || y < 0 || x >= wide || y >= high ? -1 : y * wide + x; };
