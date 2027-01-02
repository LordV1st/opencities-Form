// What the padel hall of the Motions Racket Club in Oelde, once a joiner's, and its yard are drawn with: their grid, the surfaces and their pictures, and the lettering on the signs.
// The grid starts at the northwestern corner of the hall. x runs along the north wall toward the back, y runs out of that wall, so the hall lies where y is negative, and heights are meters above ZERO.
// The plan and the roof come from the state's aerial photo and heights of 2026. Walls, signs and small parts come from photos of December 2026 whose cameras were worked out. They were only looked at and measured: every picture is drawn by the code below. The signs carry neutral words instead of the real names and logos.
import { frameAt, grid, relief, rgb, smooth } from "./oelde-rathaus-kit.mjs";
import { clear, cloud, fromSvg, hash, painted, shines, word } from "./oelde-park-kit.mjs";
import { concrete, long } from "./oelde-marienhospital-kit.mjs";

const { abs, floor, max, min } = Math;
/** The height that everything here counts from, in meters above the sea: the lower edge of the dark sheets on the walls. */
export const ZERO = 104.45;
const plan = frameAt([51.812747, 8.1207004], 117.96);
export const S = Object.assign(([x, y, z = 0]) => plan([x, y, z + ZERO]), { park: plan.park, earth: plan.earth, ground: (p) => plan.ground(p) - ZERO });
/** How long the hall is, how far it reaches back, and how wide its bays are on the long and on the short sides. */
export const LONG = 71.9, DEEP = 30, BAY = LONG / 12, SIDE = DEEP / 4;
/** The upper edge of the slabs along the wall around the northwestern corner. The doors stand on them. */
export const STEP = -0.12;
/** How far the roof stands out over the north wall, and its height at `y`. It falls toward the south. */
export const OUT = 3.1, roof = (y) => 13.79 + 0.0885 * y;

// ---- The lettering ----

const LIME = "#c3d82f", WHITE = "#f3f5f3", bold = 'font-family="DejaVu Sans, sans-serif" font-weight="700"';
/** How high the word on the signs is for a width of 1. */
export const HIGH = 0.125;
/** What the building is, with the upper left corner of the word at `x`, `y`, and it `wide` across. */
const lettering = (x, y, wide) => word("PADELHALLE", 698, x, y + wide * HIGH, wide, wide * HIGH, `${bold} fill="${WHITE}"`);
/** The name of the game, for a window and the cages, from its left lower end. */
export const padel = (x, y, wide) => word("PADEL", 345, x, y, wide, wide * 0.21, `${bold} fill="${WHITE}"`);

// ---- Surfaces ----

/** An even surface for long strips. Those with this picture aren't cut when the model is packed. */
export const plain = () => relief(32, 32, () => [255, 255, 255, 0.6]);

/** Four sheets one over the other, each one bay long and a meter high, with joints between them and traces of rain. */
const sheets = () => {
  const run = grid(512, (u, v) => cloud(u, v * 0.05, 70, 3, 3)), wide = grid(128, (u, v) => cloud(u, v, 5, 9, 3)), fine = grid(256, (u, v) => cloud(u, v * 0.25, 90, 15, 2));
  return relief(1024, 512, (u, v) => {
    const y = v * 4, row = floor(y), f = y - row, joint = min(min(f, 1 - f) / 0.011, min(u, 1 - u) / 0.0022), edge = smooth(0.5, 1.4, joint), wet = smooth(0.5, 0.72, run(u, v) + (wide(u, v) - 0.5) * 0.4) * (1 - f * 0.55), own = 0.96 + hash(row, 7) * 0.08;
    return [...rgb("#494b4d").map((c) => c * own * (0.35 + 0.65 * edge) * (1 - wet * 0.16) + (fine(u, v) - 0.5) * 7), 0.2 + 0.7 * edge];
  });
};
/** A white roof of welded strips, gray where the water stands. */
const membrane = () => { const wide = grid(128, (u, v) => cloud(u, v * 0.4, 5, 5, 4)), run = grid(256, (u, v) => cloud(u, v * 0.12, 36, 11, 3)); return relief(256, 256, (u, v) => { const x = (u * 4) % 1, seam = min(x, 1 - x) < 0.02 ? 1 : 0, dirt = smooth(0.5, 0.85, wide(u, v) * 0.55 + run(u, v) * 0.5); return [...rgb("#e9ebe9").map((c, i) => c * (1 - dirt * [0.2, 0.19, 0.17][i]) - seam * 14), 0.5 + seam * 0.3]; }); };
/** What someone sees through a window: blue courts between black frames, posts of glued wood and lines of light. */
const inside = () => {
  const court = (x) => `<path d="M${x} 196H${x + 250}V122H${x}Z" fill="#2a4a70"/><path d="M${x} 196L${x + 20} 256H${x + 290}L${x + 250} 196Z" fill="#2f5784"/><path d="M${x + 125} 196L${x + 150} 256M${x + 6} 214H${x + 262}" stroke="#e8eef2" stroke-width="3"/><path d="M${x} 196V70H${x + 250}V196M${x + 62} 196V70M${x + 125} 196V70M${x + 188} 196V70M${x} 112H${x + 250}" stroke="#15171a" stroke-width="5" fill="none"/><path d="M${x + 8} 158H${x + 244}" stroke="#dfe6ea" stroke-width="3"/>`;
  return fromSvg(1024, 256, `<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20242a"/><stop offset=".5" stop-color="#3a4149"/><stop offset="1" stop-color="#23272c"/></linearGradient><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f9caa" stop-opacity=".62"/><stop offset=".52" stop-color="#7e8b99" stop-opacity=".5"/><stop offset=".6" stop-color="#1e2329" stop-opacity=".5"/><stop offset="1" stop-color="#1b1f24" stop-opacity=".55"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="1.3"/></filter></defs><rect width="1024" height="256" fill="url(#a)"/><g filter="url(#b)">${[-90, 190, 470, 750].map(court).join("")}${[60, 330, 610, 890].map((x) => `<path d="M${x} 0V210" stroke="#a98254" stroke-width="13"/>`).join("")}<path d="M0 16H1024" stroke="#8a6a45" stroke-width="12"/>${[20, 180, 340, 500, 660, 820, 980].map((x) => `<path d="M${x} 44L${x + 74} 36" stroke="#f6f8f5" stroke-width="7"/><path d="M${x + 30} 66L${x + 80} 61" stroke="#dfe6e6" stroke-width="4"/>`).join("")}</g><path d="M0 0H1024V256H0Z" fill="url(#c)"/>`);
};
/** Plastic panes that are misted over, with drops that ran down and light behind them. */
const mist = () => { const run = grid(256, (u, v) => cloud(u, v * 0.1, 60, 5, 3)), wide = grid(128, (u, v) => cloud(u, v, 7, 13, 3)); return painted(256, 256, (u, v) => { const f = (v * 4) % 1, low = smooth(0.45, 0.95, f + (wide(u, v) - 0.5) * 0.8), wet = smooth(0.55, 0.75, run(u, v)), k = 0.78 + 0.26 * low - wet * 0.2 + (wide(v, u) - 0.5) * 0.3; return [...rgb("#a3aaa9").map((c) => c * k), 255]; }); };
/** The large sign on the west side, on boards with a white edge. */
const sign = () => fromSvg(1024, 318, `<rect width="1024" height="318" fill="#efefef"/><rect x="4" y="4" width="1016" height="310" fill="#4b4249"/><path d="M257 4V314M512 4V314M767 4V314M4 107H1020M4 214H1020" stroke="#3a3338" stroke-width="1.6"/>${lettering(82, 105, 860)}`);
/** The sign beside the gates: the way to the parking lot, and a square code that leads nowhere. */
const parking = () => {
  const cells = Array.from({ length: 21 * 21 }, (_, i) => [i % 21, floor(i / 21)]), eye = (x, y) => [[0, 0], [14, 0], [0, 14]].some(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7), ring = (x, y) => [[3, 3], [17, 3], [3, 17]].some(([a, b]) => { const d = max(abs(x - a), abs(y - b)); return d === 3 || d <= 1; });
  return fromSvg(512, 264, `<rect width="512" height="264" fill="#33353a"/>${lettering(62, 58, 234)}<path d="M172 176H62M92 148L58 176L92 204" fill="none" stroke="${WHITE}" stroke-width="15"/><rect x="198" y="128" width="98" height="98" rx="17" fill="${LIME}"/><text x="247" y="205" text-anchor="middle" font-size="78" ${bold} fill="#26282c">P</text><g ${bold} font-size="21" fill="${WHITE}" text-anchor="middle"><text x="424" y="46">JETZT</text><text x="424" y="71">PADELPLATZ</text><text x="424" y="96">BUCHEN</text></g><rect x="368" y="116" width="112" height="112" rx="7" fill="${WHITE}"/><g transform="translate(376 124) scale(4.57)" fill="#26282c">${cells.filter(([x, y]) => (eye(x, y) ? ring(x, y) : hash(x, y, 5) < 0.48)).map(([x, y]) => `<rect x="${x}" y="${y}" width="1.04" height="1.04"/>`).join("")}</g>`);
};
/** Small prints with a clear ground, all on one picture. */
const prints = () => clear(512, 128, "#6a6d70", `${word("WILLKOMMEN", 772, 4, 74, 206, 26, `${bold} fill="${WHITE}"`)}${padel(230, 88, 264)}`);
/** Where each print is on that picture, as [left, top, right, bottom]. */
export const PRINT = { welcome: [0, 42 / 128, 218 / 512, 80 / 128], padel: [228 / 512, 14 / 128, 1, 104 / 128] };
export const PICTURES = [
  sheets(), plain(), concrete({ stain: 0.3, k: 23, px: 256 }), membrane(), inside(), mist(),
  shines(sign(), 0.75), shines(clear(640, 640 * HIGH, "#777a7e", lettering(0, 1, 624)), 0.45), parking(), shines(prints(), 0.4),
];
/** A plain color for long strips: a plain surface is cut every 5 meters when it is packed, and one with a picture is not. */
const strip = (color, under = 4) => long(color, under, 1), paint = (color) => ({ kind: 4, color });
const wall = (wide) => ({ kind: 13, color: "#ffffff", picture: 0, size: [wide, 4], flat: "#45474a", under: 5 });
/** A light behind glass, whose tint makes the viewer light it after dark. It draws lots with the tint, and the hall is lit until midnight. */
export const LIT = "#feffff";
/** Every surface of the hall, with the number of its picture. */
export const L = {
  long: wall(BAY), side: wall(SIDE), concrete: { kind: 12, color: "#dcd8cf", picture: 2, size: [2, 2], flat: "#bab5aa", under: 1 }, roof: { kind: 12, color: "#ffffff", picture: 3, size: [6, 6], flat: "#dfe1df", under: 4 },
  inside: { kind: 14, color: LIT, picture: 4, flat: "#3b4754", under: 8 }, mist: { kind: 14, color: LIT, picture: 5, size: [2.2, 2.2], flat: "#8f9695", under: 8 },
  sign: { kind: 10, color: "#ffffff", picture: 6, flat: "#5d555b", under: 4 }, name: { kind: 10, color: "#ffffff", picture: 7, flat: "#9b9d9f", under: 4 }, parking: { kind: 11, color: "#ffffff", picture: 8, flat: "#4a4c50", under: 4 }, print: { kind: 10, color: "#ffffff", picture: 9, flat: "#6a6d70", under: 4 },
  lime: strip("#bdd42e"), black: strip("#1d1f22", 7), post: strip("#4b4f55"), beam: strip("#3b3e42"), frame: strip("#2b2e32"), dark: strip("#25282c", 7), wood: strip("#94795a", 7), zinc: strip("#8b9196", 5),
  tip: paint("#d9d9d4"), groove: { kind: 7, color: "#2a2d30" }, seam: paint("#a3b727"), white: paint("#e8eae8"), steel: { kind: 5, color: "#b9bdbf" }, glow: { kind: 9, color: "#fff3d6" }, night: { kind: 9, color: "#fdf6e4" }, dome: paint("#e4eaec"), curb: paint("#c9cdcd"),
};
