// What the house of the Stadtwerke Ostmünsterland in Oelde and its yard are drawn with: their grid, the surfaces and their pictures, and the company's sign.
// The grid starts at the northern corner of the house. x runs along the entrance front, from left to right for whoever stands before it, y runs into the house, and heights are meters above ZERO.
// The plan comes from the state's aerial photo. Heights, windows and small parts come from photos whose cameras were worked out from the corners of the house. They were only looked at and measured: every picture is drawn by the code below.
import { arc, bricks, chances, frame, grid, relief, rgb, smooth } from "./oelde-rathaus-kit.mjs";
import { cloud, EMPTY, fromSvg, painted } from "./oelde-park-kit.mjs";
import { concrete, gravel, long, painting } from "./oelde-marienhospital-kit.mjs";

const { cos, max, PI } = Math;
/** The height that everything here counts from, in meters above the sea: the paving at the northern corner of the house. */
export const ZERO = 100.16;
const plan = frame(-1234.64, -1453.19, 217.36);
export const S = Object.assign(([x, y, z = 0]) => plan([x, y, z + ZERO]), { park: plan.park, ground: (p) => plan.ground(p) - ZERO });
/** How wide the entrance front is, and how far the house reaches back. */
export const [WIDE, DEEP] = [12.98, 28.06];

// ---- The sign ----

// On the wall they are of colored plastic, and on everything printed the same colors look stronger.
const DYE = { red: "#e04a65", lime: "#86da4a", dot: "#80373f", wine: "#7f3139" }, PRINT = { red: "#b5215f", lime: "#c5d60a", dot: "#7b1c44", wine: "#7a2338" };
// Each letter as strokes between lines of 100 units height, with how far it reaches to the right.
const LETTERS = {
  S: ["M48 21C43 12 36 8 28 8C16 8 9 16 9 27C9 40 18 44 29 49C41 54 49 59 49 72C49 84 40 92 28 92C18 92 10 88 6 78", 56], T: ["M2 8.5H58M30 8.5V100", 60], A: ["M5 100L41 5L77 100M19 70H63", 82], D: ["M12 8.5H28C52 8.5 66 26 66 50C66 74 52 91.5 28 91.5H12Z", 74], W: ["M5 0L33 93L56 20L79 93L107 0", 112],
  E: ["M50 8.5H12V91.5H50M12 49H46", 54], R: ["M12 100V8.5H30C45 8.5 52 17 52 29C52 42 44 50 30 50H12M32 50L56 100", 61], K: ["M12 0V100M60 0L13 57M30 38L62 100", 65], O: ["M50 8.5A41.5 41.5 0 1 1 49.9 8.5Z", 100], M: ["M9 100L17 8L47 72L77 8L85 100", 94], Ü: ["M11 0V58C11 80 20 91.5 37 91.5C54 91.5 63 80 63 58V0M24 -21V-10M50 -21V-10", 74], N: ["M12 100V5L68 95V0", 80], L: ["M12 0V91.5H48", 50],
  U: ["M11 0V58C11 80 20 91.5 37 91.5C54 91.5 63 80 63 58V0", 74], F: ["M50 8.5H12V100M12 50H46", 54], I: ["M12 0V100", 24], " ": ["", 18],
};
/** A word in capital letters, `wide` across, whose upper left corner is at `x`, `y`. `bold` is how thick its strokes are, in hundredths of its height. */
export const spell = (word, x, y, wide, high, color, bold = 16.5) => {
  const gap = bold - 7.5; let at = 0; const parts = [...word].map((c) => { const part = `<path d="${LETTERS[c][0]}" transform="translate(${at})"/>`; at += LETTERS[c][1] + gap; return part; });
  return `<g transform="translate(${x} ${y}) scale(${wide / (at - gap)} ${high / 100})" fill="none" stroke="${color}" stroke-width="${bold}" stroke-linejoin="miter" stroke-miterlimit="6">${parts.join("")}</g>`;
};
/** The two large letters S and O as thick strokes in two colors, each a list of points to the right of and below their upper left corner, in centimeters on the front of the house. `n` is how many steps a bow has. */
export const strokes = (n) => [["red", [...arc(28.5, 28.5, 18, -180, -90, n), [66.5, 10.5]]], ["lime", [...arc(28.5, 28.5, 18, -180, -270, n), ...arc(56, 65, 18.5, -90, 90, n), [13.5, 83.5]]], ["red", arc(132.6, 46.5, 36.3, -73, 172, n * 2)], ["lime", arc(132.6, 46.5, 36.3, -188, -73, n)]];
/** The dark spots where the strokes meet. */
export const DOTS = [[10.5, 28.5], [143.2, 11.5], [96.7, 51]];
/** Both letters as a picture. */
export const letters = (one) => `<g fill="none" stroke-width="21" stroke-linecap="round" stroke-linejoin="round">${strokes(16).map(([dye, line]) => `<path d="M${line.map((p) => p.map((v) => v.toFixed(2)).join(" ")).join("L")}" stroke="${one ?? PRINT[dye]}"/>`).join("")}</g>${one ? "" : DOTS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9.6" fill="${PRINT.dot}"/>`).join("")}`;
/** The company's name in two lines, in units of a centimeter on the front of the house. */
const name = (color) => `${spell("STADTWERKE", 0, 68, 234, 26, color)}${spell("OSTMÜNSTERLAND", 41, 107, 342, 26, color)}`;
/** The whole sign with its upper left corner at `x`, `y` and `wide` across. With `one` it is of a single color, and otherwise in the colors for print. */
const sign = (x, y, wide, one) => `<g transform="translate(${x} ${y}) scale(${wide / 418})">${name(one ?? PRINT.wine)}<g transform="translate(240 0)">${letters(one)}</g></g>`;

// ---- Surfaces ----

/** A picture with a clear ground, whose edges blend toward `color`. */
export const clear = (w, h, color, inner) => Object.assign(fromSvg(w, h, `<rect width="${w}" height="${h}" fill="${color}" fill-opacity="${EMPTY / 255}"/>${inner}`), { cutout: true });
/** Long slim bricks in light gray, a few of them bluish, brownish or yellow, in dark joints that lie back. A row is 16 pixels high: with any other number its smaller copies show stripes from afar. */
const brick = () => bricks({ w: 1024, h: 1024, across: 16, rows: 64, tones: ["#eeede2", "#e8e8dc", "#f3f1e4", "#dfe0d5", "#e5e1d6", "#d7d8cd", "#d2d1c9", "#ded6cc", "#c5c4ba", "#e8dcc0", "#b7b5ab"], joint: "#74736a", gap: 0.18, pits: 0.25, k: 12 });
/** Concrete steps that stand in the rain: green and brown where the water stays, more or less of it with `green`. */
export const steps = ({ base = "#b3afa4", green: much = 1 } = {}) => { const fine = grid(256, (u, v) => cloud(u, v, 80, 3, 2)), wide = grid(128, (u, v) => cloud(u, v * 0.6, 6, 9, 4)), run = grid(256, (u, v) => cloud(u, v * 0.2, 30, 15, 3)); return relief(512, 512, (u, v) => { const green = much * smooth(0.35, 0.75, wide(u, v) * 0.6 + run(u, v) * 0.45), g = fine((u * 2) % 1, (v * 2) % 1) - 0.5; return [...rgb(base).map((c, i) => c * (1 - green * [0.4, 0.33, 0.52][i]) + g * 40), 0.6 + g * 0.6]; }); };
/** One solar module: two halves of dark cells in a thin frame. */
export const module = () => fromSvg(128, 224, `<rect width="128" height="224" fill="#8d949b"/><rect x="3" y="3" width="122" height="218" fill="#1c2738"/>${Array.from({ length: 7 }, (_, i) => `<path d="M${3 + (i * 122) / 6} 3V221" stroke="#33415a" stroke-width="1.6"/>`).join("")}${Array.from({ length: 21 }, (_, i) => `<path d="M3 ${3 + (i * 218) / 20}H125" stroke="#2b384f" stroke-width="1.2"/>`).join("")}<rect x="3" y="109" width="122" height="6" fill="#5d6a80"/>`);
// The pattern of the company's design: a lime field, a red band and the clear ground, whose rows reach into each other like fingers with round ends. Rows with red fingers and rows between them take turns, from the top.
// Numbers are hundredths of the width. A red row is a list of [from, to], the longest first. A row between them has lime up to `lime`, ground from `ground` on, and maybe a dot of lime.
const BOARD = [
  [[-9, 49]], { lime: 38.6, ground: 42 }, [[13.8, 53.4]], { lime: 19.3, ground: 34 }, [[19.3, 86]], { lime: 66, ground: 71 }, [[19.3, 90], [12.5, 15.5]], { lime: 44.5, dot: 48.8, ground: 64.6 }, [[25.3, 76], [81, 87]], { lime: 60.7, ground: 66.7 }, [[33, 90.3], [20, 21.5]],
  { lime: 42, dot: 46, ground: 52 }, [[32, 88.6], [29.2, 30.4]], { lime: 58.4, ground: 61.7 }, [[47, 79.6], [5.8, 25.3]], { lime: 54, ground: 64.6 }, [[52.5, 80.5], [24.5, 28.3]], { lime: 60, ground: 69.8 }, [[60, 87]], { lime: 78.8, ground: 83.6 }, [[55.5, 94]], { lime: 73, ground: 74 }, [[73, 80]], { lime: 74, ground: 75 },
];
/** `n` rows of the same kind for a banner: the band falls from the upper left corner to the lower right one, where it reaches `reach`. */
const falling = (n, k, reach) => {
  const c = chances(k * 131 + 7);
  return Array.from({ length: n }, (_, i) => { const t = i / (n - 1), end = 4 + (reach - 4) * t ** 1.9, field = max(-9, end * (0.15 + 0.5 * t) - 5 * (1 - t)); return i % 2 ? { lime: field + c() * 13 * t, ground: max(field + 13 * t + 2, end * (0.62 + c() * 0.2)) } : [[field * (0.35 + c() * 0.6), end * (0.92 + c() * 0.16)], ...(c() < 0.35 && t > 0.2 ? [[end * 1.13, end * 1.13 + c() * 3]] : [])]; });
};
/** Such rows in a field `w` units wide that ends at its lower left corner, 0, 0. The first one starts `high` units above it, they lie `step` apart and rise by `slope` degrees, and `ground` is the color that they stand on. */
function pattern(w, high, step, rows, ground, slope = 0) {
  const turn = cos((slope * PI) / 180), k = w / 100 / turn, line = (a, b, y, color) => `<path d="M${(a * k).toFixed(1)} ${y}H${(b * k).toFixed(1)}" stroke="${color}"/>`;
  return `<g transform="rotate(${-slope})" stroke-width="${(step * 1.05).toFixed(1)}" stroke-linecap="round">${rows.map((r, i) => {
    const y = (i * step - high * turn).toFixed(1);
    if (Array.isArray(r)) return [r[0][0] > 0 ? line(-9, r[0][0], y, PRINT.lime) : "", ...r.map(([a, b]) => line(a, b, y, PRINT.red))].join("");
    return [line(max(-9, r.lime), max(-9, r.ground), y, PRINT.red), r.ground < 100 ? line(r.ground, 120, y, ground) : "", line(-20, r.lime, y, PRINT.lime), r.dot ? line(r.dot - 1, r.dot, y, PRINT.lime) : ""].join("");
  }).join("")}</g>`;
}
/** The front of the sign at the road. */
export const board = () => { const words = ["Standort Oelde", "Albert-Einstein-Straße 14", "59302 Oelde", "", "www.so.de"]; return fromSvg(512, 1000, `<rect width="512" height="1000" fill="#75777a"/>${sign(70, 58, 380)}<g font-family="DejaVu Sans, sans-serif" font-size="27" fill="${PRINT.wine}">${words.map((t, i) => (t ? `<text x="136" y="${344 + i * 38.5}">${t}</text>` : "")).join("")}</g><g transform="translate(0 1000)">${pattern(512, 154, 11.4, BOARD, "#75777a", 12.6)}</g>`); };
/** A banner that hangs from its pole on the left: white, with the sign near its top and the pattern in the lower corner beside the pole. */
export const banner = () => fromSvg(256, 725, `<rect width="256" height="725" fill="#f3f3f7"/>${sign(34, 66, 188)}<g transform="translate(0 725)">${pattern(256, 262, 9.7, falling(28, 3, 88), "#f3f3f7")}</g><path d="M0 0H256M0 725H256" stroke="#d4d4dc" stroke-width="8"/>`);
/** The foil on the side glass of the entrance. */
const foil = () => fromSvg(256, 512, `<rect width="256" height="512" fill="#dfeae4"/>${sign(72, 56, 118)}<g transform="translate(0 512)">${pattern(256, 160, 9, falling(24, 5, 112), "#dfeae4", 14)}</g>`);
/** Small signs, all on one picture: how to reach the roof with a ladder, a sheet of paper, and the display cubes in the entrance. */
const notes = () => fromSvg(256, 128, `<rect width="256" height="128" fill="#f2f3f0"/><rect x="3" y="3" width="74" height="122" fill="#f6f6f4" stroke="#b5402f" stroke-width="6"/><path d="M28 18V110M52 18V110M28 34H52M28 52H52M28 70H52M28 88H52" stroke="#23262a" stroke-width="6"/><rect x="80" width="48" height="64" fill="#f4f4f1"/>${[14, 22, 30, 38, 46].map((y) => `<path d="M86 ${y}h${22 + (y % 13)}" stroke="#9a9fa2" stroke-width="3"/>`).join("")}<rect x="128" width="128" height="128" fill="#e9efec"/><text x="192" y="58" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="22" font-weight="700" fill="#80373f">SO NAH.</text><path d="M128 126H256" stroke="#c9d1cd" stroke-width="4"/>`);
export const NOTE = { ladder: [0, 0, 80 / 256, 1], paper: [80 / 256, 0, 0.5, 0.5], cube: [0.5, 0, 1, 1] };

/** A picture on something with light in it, which after dark is this many times as bright as its own paint. */
export const shines = (picture, shine) => Object.assign(picture, { shine });
export const PICTURES = [
  brick(), painting(), concrete({ stain: 0.35, k: 19 }), steps(), gravel(), module(),
  shines(clear(1024, 192, DYE.wine, `<g transform="translate(4 4) scale(2.64) translate(0 -64)">${name(DYE.wine)}</g>`), 2), clear(256, 82, "#e9ecec", sign(1, 0, 254, "#e9ecec")), foil(), notes(), shines(painted(16, 16, () => [255, 255, 255, 255]), 1.15),
];
/** A plain color for long strips: a plain surface is cut every 5 meters when it is packed, and one with a picture is not. */
const strip = (color, under = 4) => long(color, under, 1);
/** A color that shines by itself after dark, as the letters on the wall do. */
const shining = (color) => ({ kind: 10, color, picture: 10, size: [1, 1], flat: color, under: 9 });
/** Every surface, with the number of its picture. */
export const L = {
  brick: { kind: 12, color: "#ffffff", picture: 0, size: [4, 4], flat: "#b9bbb7", under: 2 }, concrete: { kind: 12, color: "#e4e1da", picture: 2, size: [2, 2], flat: "#c3c0b8", under: 1 }, steps: { kind: 12, color: "#ffffff", picture: 3, size: [2, 2], flat: "#98968a", under: 1 },
  white: { kind: 12, color: "#fffdf6", picture: 4, size: [1.6, 1.6], flat: "#d2cec4", under: 7 }, sedum: { kind: 12, color: "#c99a88", picture: 4, size: [2.4, 2.4], flat: "#7b5f51", under: 7 },
  solar: { kind: 11, color: "#ffffff", picture: 5, flat: "#27344a", under: 8 }, name: { kind: 10, color: "#ffffff", picture: 6, flat: "#9d4a50", under: 9 }, label: { kind: 11, color: "#ffffff", picture: 7, flat: "#5b6066", under: 4 }, foil: { kind: 11, color: "#ffffff", picture: 8, flat: "#d9ddcf", under: 8 }, notes: { kind: 11, color: "#ffffff", picture: 9, flat: "#e8ebe8", under: 4 },
  trim: strip("#3a4047"), frame: { kind: 4, color: "#33393f" }, panel: { kind: 4, color: "#444a52" }, door: { kind: 4, color: "#3c4148" }, shade: strip("#1e2124", 7), groove: { kind: 7, color: "#24282c" }, dark: strip("#2b2f34", 7), glass: { kind: 8, color: "#3b464b" }, steel: { kind: 5, color: "#b9bdbf" }, zinc: { kind: 5, color: "#9aa3aa" }, black: { kind: 4, color: "#1b1d20" }, plastic: { kind: 4, color: "#e6e8e6" }, gray: { kind: 4, color: "#7d8389" }, exit: { kind: 9, color: "#7fe0a0" }, alarm: { kind: 4, color: "#c23a30" },
  red: shining(DYE.red), lime: shining(DYE.lime), dot: shining(DYE.dot), wine: shining(DYE.wine),
};
