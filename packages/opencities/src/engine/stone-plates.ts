/**
 * The writing on small memorial plates of brass, as if someone had hammered it in letter by letter: which line stands where, and how deep the metal is at each spot.
 * The letters are strokes of our own, drawn after no font. Only `platesOf` needs a browser.
 */
import { chanceOf, seedOf } from "./chance.ts";

/** What stands on one stone: the name in one or two lines of large letters, and the lines below it. After `gap` of those comes a little more room. */
export type Inscription = { name: string[]; then: string[]; gap?: number };
/** One line: how tall its letters are and where their middle is from the top, as shares of the plate. */
export type PlateLine = { text: string; big: boolean; y: number };
/** One letter: its middle from the left and from the top, how much it leans, and its size, all as shares of the plate. */
export type PlateLetter = { sign: string; x: number; y: number; lean: number; wide: number; tall: number };

/** How wide a plate is in meters, and how deep the letters go into it. */
export const PLATE = 0.096, DEEP = 0.0006;
/** How much brass has tarnished, from 0 to 1, as the height that the noise of its spots has to reach where feet keep it bright. */
export const wornFrom = (patina: number) => 0.32 + 0.3 * patina;
/** How bright the picture is where the plate is even. Letters are darker, and the metal that the hammer pushed up beside them is a little brighter. */
export const EVEN = 160;

/** The strokes of each sign in a box 1 tall, with its width first. */
const SIGNS: Record<string, [wide: number, strokes: string]> = {
  A: [1.06, "M0 1L.53 0L1.06 1M.17 .68H.89"], B: [0.92, "M0 0V1H.5C1.06 1 1.06 .47 .5 .47H0M.5 .47C.98 .47 .98 0 .5 0H0"], C: [0.92, "M.92 .24C.84 -.07 0 -.16 0 .5C0 1.16 .84 1.07 .92 .76"],
  D: [0.95, "M0 0V1H.38C1.14 1 1.14 0 .38 0Z"], E: [0.8, "M.8 0H0V1H.8M0 .48H.68"], F: [0.78, "M.78 0H0V1M0 .48H.66"], G: [0.96, "M.92 .24C.84 -.07 0 -.16 0 .5C0 1.16 .96 1.12 .96 .57H.54"],
  H: [0.95, "M0 0V1M.95 0V1M0 .48H.95"], I: [0, "M0 0V1"], J: [0.62, "M.62 0V.7C.62 1.1 .03 1.1 0 .74"], K: [0.9, "M0 0V1M.88 0L0 .6M.3 .4L.9 1"], L: [0.74, "M0 0V1H.74"],
  M: [1.2, "M0 1V0L.6 .76L1.2 0V1"], N: [0.95, "M0 1V0L.95 1V0"], O: [1, "M0 .5C0 -.17 1 -.17 1 .5C1 1.17 0 1.17 0 .5Z"], P: [0.88, "M0 1V0H.46C1.02 0 1.02 .55 .46 .55H0"], Q: [1, "M0 .5C0 -.17 1 -.17 1 .5C1 1.17 0 1.17 0 .5ZM.62 .72L1.02 1.06"],
  R: [0.92, "M0 1V0H.46C1.02 0 1.02 .53 .46 .53H0M.44 .53L.92 1"], S: [0.86, "M.83 .21C.75 -.08 .04 -.11 .04 .25C.04 .57 .86 .41 .86 .74C.86 1.12 .08 1.08 0 .78"], T: [0.9, "M0 0H.9M.45 0V1"], U: [0.94, "M0 0V.66C0 1.12 .94 1.12 .94 .66V0"],
  V: [1, "M0 0L.5 1L1 0"], W: [1.4, "M0 0L.34 1L.7 .18L1.06 1L1.4 0"], X: [0.94, "M0 0L.94 1M.94 0L0 1"], Y: [0.94, "M0 0L.47 .5L.94 0M.47 .5V1"], Z: [0.88, "M0 0H.88L0 1H.88"],
  Ä: [1.06, "M0 1L.53 0L1.06 1M.17 .68H.89M.26 -.19V-.15M.8 -.19V-.15"], Ö: [1, "M0 .5C0 -.17 1 -.17 1 .5C1 1.17 0 1.17 0 .5ZM.24 -.23V-.19M.76 -.23V-.19"], Ü: [0.94, "M0 0V.66C0 1.12 .94 1.12 .94 .66V0M.22 -.19V-.15M.72 -.19V-.15"],
  0: [0.86, "M0 .5C0 -.17 .86 -.17 .86 .5C.86 1.17 0 1.17 0 .5Z"], 1: [0.34, "M0 .22L.34 0V1"], 2: [0.84, "M.02 .27C.04 -.1 .84 -.1 .82 .28C.81 .5 0 .8 0 1H.84"], 3: [0.84, "M.04 .16C.2 -.07 .8 -.07 .78 .24C.77 .46 .48 .47 .32 .47C.58 .47 .84 .5 .84 .74C.84 1.1 .1 1.1 0 .8"],
  4: [0.88, "M.64 1V0L0 .7H.88"], 5: [0.84, "M.77 0H.13L.07 .46C.28 .31 .84 .33 .84 .68C.84 1.11 .1 1.09 0 .82"], 6: [0.84, "M.75 .12C.4 -.12 0 .28 0 .66C0 1.12 .84 1.12 .84 .68C.84 .3 .1 .31 .01 .62"], 7: [0.84, "M0 0H.84L.28 1"],
  8: [0.86, "M.43 .46C-.04 .46 0 0 .43 0C.86 0 .9 .46 .43 .46C-.13 .46 -.13 1 .43 1C.99 1 .99 .46 .43 .46"], 9: [0.84, "M.09 .88C.44 1.12 .84 .72 .84 .34C.84 -.12 0 -.12 0 .32C0 .7 .74 .69 .83 .38"],
  ".": [0, "M0 .97V1"], "-": [0.44, "M0 .52H.44"], "/": [0.54, "M0 1.04L.54 -.04"], "?": [0.74, "M0 .23C.04 -.08 .74 -.1 .74 .25C.74 .5 .36 .48 .36 .73M.36 .97V1"],
};
/** The signs that a plate can carry. */
export const canWrite = (text: string) => [...text].every((sign) => sign === " " || sign in SIGNS);

/** How tall both kinds of letters are, how wide one with a width of 1 is, and the room between two, as shares of the plate. Measured on photos. The same punch makes all strokes, so they are equally thick. */
const BIG = { tall: 0.096, wide: 0.044, apart: 0.0135 }, SMALL = { tall: 0.047, wide: 0.0285, apart: 0.0125 }, THICK = 0.0113;
/** The widest that a line may be. */
const WIDEST = 0.89;

/** Where each line stands. The more there are, the closer they get, as on the real ones. */
export function linesOf({ name, then, gap = 0 }: Inscription, begins: string): PlateLine[] {
  const rows = [{ text: begins, big: false }, ...name.map((text) => ({ text, big: true })), ...then.map((text) => ({ text, big: false }))];
  // A little more room parts who someone was from what was done to them, unless the plate is full.
  let y = 0;
  const at = rows.map(({ big }, i) => (y += !i ? 0 : big && rows[i - 1].big ? 0.112 : big ? 0.122 : rows[i - 1].big ? 0.109 : 0.088 + (i === 1 + name.length + gap && rows.length < 9 ? 0.018 : 0)));
  const tight = Math.min(1, 0.77 / y), top = 0.488 - (y * tight) / 2;
  return rows.map((row, i) => ({ ...row, y: top + at[i] * tight }));
}

/** Every letter of a stone. Each was set by hand, so none stands quite straight. */
export function lettersOf(what: Inscription, begins: string): PlateLetter[] {
  const chance = chanceOf(seedOf(what.name.join() + what.then.join())), off = (much: number) => (chance() - 0.5) * 2 * much;
  return linesOf(what, begins).flatMap(({ text, big, y }) => {
    const { tall, wide, apart } = big ? BIG : SMALL, steps = [...text].map((sign) => (sign === " " ? 0.62 : SIGNS[sign][0]) * wide + (sign === "." ? apart * 1.2 : apart)), full = steps.reduce((a, b) => a + b, -apart), k = Math.min(1, WIDEST / full);
    let x = 0.5 - (full * k) / 2 + off(0.006);
    const drop = off(0.002), tilt = off(0.004);
    return [...text].flatMap((sign, i) => {
      const from = x, w = sign === " " ? 0 : SIGNS[sign][0] * wide * k;
      x += steps[i] * k;
      return sign === " " ? [] : [{ sign, x: from + w / 2 + off(0.0014), y: y + drop + (from - 0.5) * tilt + off(0.0016), lean: off(0.024), wide: wide * k, tall: tall * (1 + off(0.012)) }];
    });
  });
}

/** How the hammered groove gets deeper toward its middle: how wide each pass is, as a share of the stroke, and how bright. */
const GROOVE = [1.12, 0.96, 0.8, 0.64, 0.48, 0.32, 0.18].map((wide) => [wide, Math.round(EVEN * Math.min(1, wide / 1.12) ** 1.7)]);

/** Draws the plates of some stones into one texture with `across` of them side by side, `size` pixels each: how high the metal is at every spot. */
export function platesOf(stones: Inscription[], begins: string, size: number): { data: Uint8Array<ArrayBuffer>; across: number; side: number } {
  const across = Math.ceil(Math.sqrt(stones.length)), side = across * size, data = new Uint8Array(side * side).fill(EVEN);
  const sheet = Object.assign(document.createElement("canvas"), { width: size, height: size }), g = sheet.getContext("2d", { willReadFrequently: true });
  if (!g) return { data, across, side };
  g.lineCap = g.lineJoin = "round";
  const gray = (v: number) => `rgb(${v},${v},${v})`;
  stones.forEach((stone, n) => {
    const letters = new Path2D();
    for (const { sign, x, y, lean, wide, tall } of lettersOf(stone, begins)) letters.addPath(new Path2D(SIGNS[sign][1]), new DOMMatrix().translate(x * size, y * size).rotate((lean * 180) / Math.PI).scale(wide * size, tall * size).translate(-SIGNS[sign][0] / 2, -0.5));
    const pass = (by: number, v: number) => { g.strokeStyle = gray(v); g.lineWidth = Math.max(0.6, THICK * size * by); g.stroke(letters); };
    g.fillStyle = gray(EVEN);
    g.fillRect(0, 0, size, size);
    for (const [by, v] of [[2.3, EVEN + 5], [1.95, EVEN + 12], [1.6, EVEN + 18]]) pass(by, v);
    for (const [by, v] of GROOVE) pass(by, v);
    const from = g.getImageData(0, 0, size, size).data, left = (n % across) * size, top = Math.floor(n / across) * size;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) data[(top + y) * side + left + x] = from[(y * size + x) * 4];
  });
  // A phone keeps the memory of a canvas until it is empty.
  sheet.width = 0;
  return { data, across, side };
}
