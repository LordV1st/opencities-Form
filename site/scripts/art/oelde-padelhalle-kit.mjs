// What the padel hall of the Motions Racket Club in Oelde, once a joiner's, and its yard are drawn with: their grid, the surfaces and their pictures, and the club's lettering.
// The grid starts at the northwestern corner of the hall. x runs along the north wall toward the back, y runs out of that wall, so the hall lies where y is negative, and heights are meters above ZERO.
// The plan and the roof come from the state's aerial photo and heights of 2026. Walls, signs and small parts come from photos of December 2026 whose cameras were worked out. They were only looked at and measured: every picture is drawn by the code below.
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

// ---- The club's lettering ----

const LIME = "#c3d82f", WHITE = "#f3f5f3";
/** The first word as it stands on the west side, 1816 units wide. A unit is half a centimeter there. */
const MOTIONS = "M1040 459c-16-3-25-17-25-41c0-5 0-10 0-11c-1-3-4-2-10 2c-7 5-33 18-41 21c-25 9-41 9-53-3c-2-1-4-3-6-4c-6-5-10-13-12-23c-1-11 4-27 13-41c1-2 3-6 5-9c9-19 23-43 33-58c2-2 4-5 5-7c2-1 4-4 5-6c1-2 4-6 6-9c7-8 14-19 21-28c1-3 4-6 5-7c1-1 3-4 4-6c1-2 3-5 5-6c1-2 3-5 5-8c2-4 5-8 11-16c7-10 6-12-7-10c-2 0-6 1-9 1c-3 0-7 1-9 1c-3 0-10 1-18 2c-16 1-23 2-29 3c-3 1-7 1-9 1c-3 0-7 1-9 1c-2 0-6 0-9 0c-3 0-5 1-7 1c-2 0-6 1-9 1c-4 1-9 1-12 2c-4 0-9 0-12 1c-2 0-6 0-8 1c-16 2-17-2-8-25c10-26 23-36 51-36c1 0 3 0 4 0c6-1 17-3 26-3c3-1 10-1 14-1c5-1 12-1 17-1c4-1 11-1 15-1c20-1 27-2 34-2c4-1 10-1 14-1c3 0 10-1 15-1c10 0 10 0 13-2c3-2 12-13 22-27c12-18 30-38 35-38c7-2 26 11 31 20c5 8 2 16-11 33c-5 7-5 9-2 10c1 0 17 0 38 0c30 0 37 0 42 0c10 1 14 2 23 2c53 2 66 8 52 23c-9 10-26 22-33 25c-10 2-36 3-81 1c-18-1-25 0-31 1c-4 1-4 1-26 1c-22 0-25 0-30 9c-3 5-10 14-13 19c-4 4-7 9-10 14c-2 4-4 7-10 14c-1 2-6 9-11 15c-4 7-9 14-11 17c-2 3-5 7-7 10c-2 2-5 7-8 11c-3 4-6 9-7 10c0 1-4 7-7 12c-4 5-8 11-9 13c-1 3-4 8-6 11c-2 3-5 9-7 12c-2 3-4 7-5 9c-6 10-4 12 7 7c1-1 5-3 8-5c7-4 26-14 29-16c1-1 6-4 11-7c20-12 24-15 36-26c10-8 17-12 23-12c10 1 28 12 34 22c5 6 5 7-7 22c-19 22-27 33-25 39c1 5 6 3 25-8c4-2 9-5 13-6c3-2 7-5 9-6c2-1 6-3 8-4c5-3 20-12 21-13c2-2 3-3 5-9c12-36 38-67 67-78c15-6 23-7 40-3c13 3 12 4 24-9c9-10 19-11 35-3c31 16 41 29 42 59c0 25-13 63-30 86c-1 2-3 4-5 6c-9 14-34 37-50 47c-29 17-57 21-86 14c-15-4-24-7-30-12c-6-4-10-12-15-29c-1-7-4-7-12-1c-12 9-30 20-44 26c-11 5-13 6-20 9c-24 8-42 12-50 11zM746 458c-28-3-50-12-57-23c-32-49 4-152 62-177c15-6 28-7 47-2c6 2 9 1 13-4c17-18 24-18 49-4c22 13 30 24 33 45c4 25-6 63-24 89c-19 29-38 47-64 61c-17 10-42 16-59 15zM1486 456c-15-3-27-16-25-26c2-6 11-27 16-36c5-8 6-11 4-13c-1-2-4 0-10 5c-2 3-7 7-10 9c-3 3-7 7-10 9c-12 11-21 19-27 24c-11 10-12 11-17 15c-9 8-10 8-14 8c-10 0-32-12-36-19c-3-5 1-13 12-33c2-2 4-7 6-10c2-3 5-9 7-12c2-3 5-9 7-12c2-4 6-10 9-14c3-4 7-11 9-15c3-3 7-10 11-16c3-5 7-11 9-14c1-2 4-7 6-10c2-3 4-7 5-8c1-2 5-8 7-13c3-5 7-10 7-11c1-2 2-4 3-6c1-1 3-4 4-6c6-12 17-13 32-2c14 11 16 16 10 31c-5 12-14 29-20 37c-11 14-9 25 2 14c2-2 5-4 6-5c1-1 5-4 7-7c3-2 7-6 9-7c7-6 12-11 16-15c2-2 6-5 8-7c2-2 6-6 9-9c16-15 32-27 38-28c10-1 30 16 29 27c0 3-5 12-12 22c-4 6-21 34-25 40c-1 2-3 5-4 7c-13 20-13 23 2 13c2-1 9-5 16-9c7-5 14-9 16-10c2-1 6-3 10-6c15-9 17-11 18-14c0-2 0-3-1-11c-2-11 3-19 19-34c20-20 41-32 82-44c39-12 61-13 74-2c23 18 24 36 4 49c-21 12-38 15-45 8c-5-5-3-5-34 5c-43 15-49 24-18 27c5 0 14 1 20 3c32 6 50 46 32 71c-11 15-40 33-71 44c-2 0-6 2-8 2c-7 3-20 6-27 7c-4 1-8 2-10 2c-30 5-47-11-44-39c0-8-1-8-10-1c-3 2-7 5-9 7c-2 1-5 3-6 4c-4 2-15 9-21 12c-4 2-8 5-9 5c-3 2-12 6-18 9c-14 6-33 10-40 8zM482 452c-23-4-26-25-8-53c3-4 9-15 14-23c2-3 4-7 5-9c1-1 3-4 4-6c1-2 3-6 4-8c5-8 12-23 17-35c1-2 2-4 3-6c5-11 8-20 12-29c0-2 2-6 3-9c7-17 4-20-9-8c-4 3-9 7-13 10c-1 1-4 4-6 6c-2 1-6 5-9 7c-4 4-12 11-18 16c-1 2-4 4-5 5c-2 1-7 7-13 12c-5 5-11 11-12 12c-2 2-8 8-14 15c-7 6-14 13-16 16c-3 3-10 10-17 17c-6 6-13 13-15 15c-2 1-7 7-12 11c-19 19-27 26-38 30c-2 1-6 3-9 5c-14 7-21 9-31 7c-24-5-28-29-9-57c3-5 5-8 11-19c2-2 3-5 4-6c1-2 3-4 4-6c2-3 11-18 14-24c2-3 4-7 6-9c1-2 4-7 6-9c2-3 4-6 6-10c1-3 5-9 8-14c2-4 5-9 5-11c1-1 2-3 3-5c3-5 7-12 12-22c10-20 19-37 21-40c1-3 2-5 2-7c1-2 2-5 3-6c2-6 5-13 6-15c2-3 6-13 8-17c0-2 2-5 3-8c1-3 3-9 5-14c2-4 4-10 5-13c1-2 2-7 3-9c1-2 2-7 3-9c1-3 3-7 3-10c1-3 2-7 2-9c3-12 3-16-1-15c-5 1-42 26-59 40c-2 1-5 3-6 4c-3 2-11 9-15 13c-4 3-10 8-13 10c-2 1-4 2-7 4c-6 6-15 14-22 20c-9 8-11 10-19 18c-4 3-9 8-11 10c-6 5-9 8-12 12c-1 1-6 6-9 9c-7 7-44 43-50 50c-2 2-6 6-10 10c-4 3-9 8-11 11c-3 3-12 12-20 20c-8 9-17 19-20 22c-3 3-6 7-7 8c-3 2-6 6-12 13c-3 3-6 7-8 9c-3 3-12 12-18 19c-3 4-18 20-21 24c-1 1-3 4-5 6c-2 2-5 5-7 7c-13 16-41 28-55 24c-14-4-19-14-16-28c2-8 4-15 19-45c4-7 5-11 11-23c3-8 7-16 10-22c3-7 5-11 8-17c3-8 8-17 12-26c2-4 5-10 7-13c5-11 7-16 12-25c2-5 5-10 6-12c0-1 4-8 7-14c4-8 6-13 7-15c4-14 15-28 23-31c11-4 31 10 36 25c3 8 3 12 1 22c-2 7-2 8 0 8c1 0 9-8 12-12c2-1 4-4 6-6c2-2 5-5 6-7c3-4 29-30 43-44c22-20 30-28 34-31c2-2 7-6 10-10c4-3 8-7 9-8c2-2 5-5 8-7c7-6 8-7 15-12c3-3 8-7 10-9c13-11 16-14 21-16c3-2 4-3 8-6c5-5 31-23 39-28c2-1 4-3 6-4c1-1 4-3 7-5c2-1 6-3 8-5c6-4 21-11 30-15c20-8 57-9 69-2c19 9 27 35 21 72c-4 29-22 87-36 117c-4 10-3 12 5 6c16-12 32-23 48-32c49-26 85-24 99 6c5 10 6 26 4 39c-1 2-1 6-1 8c-1 5-2 9-4 16c-1 4-2 9-3 11c-3 11-14 39-22 55c-6 13-6 13 10 8c15-4 22-5 30-5c32-1 33 27 1 44c-3 2-10 5-15 8c-4 2-9 5-11 6c-7 4-25 15-35 23c-3 2-7 5-9 6c-5 4-23 18-29 22c-33 27-36 29-50 33c-9 3-14 4-20 3zM1252 397c24-9 52-53 59-93c2-9 0-22-3-24c-3-2-12 5-23 19c0 1-3 4-5 7c-15 19-30 47-37 67c-7 18-2 29 9 24zM767 396c13-5 25-18 40-46c10-16 17-41 17-54c0-21-6-21-22-1c-2 2-5 6-7 8c-5 6-10 14-15 22c-12 18-11 17-20 37c-11 23-7 40 7 34zM1629 396c16-3 40-9 53-14c25-11 25-16-2-17c-8 0-13-1-18-2c-7-1-8-1-18 6c-3 3-11 8-17 13c-19 14-19 16 2 14zM1134 287c-29-3-33-38-8-66c13-14 25-16 44-8c21 10 26 24 17 43c-9 19-33 33-53 31z";
/** The second line, letter by letter with where each starts. */
const RACKET = [[6, "M0 0h44q22 0 22 23q0 17 -14 21l17 28h-24l-14 -25h-15v25h-21zM21 17v14h23q5 0 5 -7q0 -7 -5 -7z"], [105, "M23.5 0h28l23.5 72h-23l-5 -14h-19l-5 14h-23zM37.5 21l-8 21h16z"], [213, "M67 45q-4 27 -34 27q-33 0 -33 -36q0 -36 33 -36q30 0 34 26h-22q-3 -9 -12 -9q-12 0 -12 19q0 19 12 19q9 0 12 -10z"], [320, "M0 0h21v28l18 -28h25l-23 33l24 39h-26l-13 -23l-5 7v16h-21z"], [425, "M0 0h59v18h-38v10h35v16h-35v10h39v18h-60z"], [519, "M0 0h67v18h-23.0v54h-21v-54h-23.0z"], [669, "M69 45q-4 27 -34 27q-35 0 -35 -36q0 -36 35 -36q30 0 34 26h-22q-3 -9 -12 -9q-14 0 -14 19q0 19 14 19q9 0 12 -10z"], [775, "M0 0h21v54h34v18h-55z"], [864, "M0 0h21v43q0 12 13.5 12q13.5 0 13.5 -12v-43h21v43q0 30 -34.5 30q-34.5 0 -34.5 -30z"], [972, "M0 0h45q18 0 18 19q0 11 -9 15q11 5 11 17q0 21 -21 21h-44zM21 16v12h21q5 0 5 -6q0 -6 -5 -6zM21 43v13h23q5 0 5 -6.5q0 -6.5 -5 -6.5z"]];
/** Both lines with the upper left corner of the first at `x`, `y`, and that one `wide` across. */
const lettering = (x, y, wide) => `<g transform="translate(${x} ${y}) scale(${wide / 1816})" fill-rule="evenodd"><path d="${MOTIONS}" fill="${WHITE}"/><g transform="translate(386 598)" fill="${LIME}">${RACKET.map(([at, d]) => `<path d="${d}" transform="translate(${at})"/>`).join("")}</g></g>`;
/** How high both lines are together, for a first one of width 1. */
export const HIGH = 670 / 1816;

// ---- Surfaces ----

const bold = 'font-family="DejaVu Sans, sans-serif" font-weight="700"';

/** The name of a maker of rackets. */
export const wilson = (x, y, wide) => word("Wilson", 381, x, y, wide, wide * 0.21, `font-family="DejaVu Serif, serif" font-weight="700" fill="${WHITE}"`);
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
const sign = () => fromSvg(1024, 318, `<rect width="1024" height="318" fill="#efefef"/><rect x="4" y="4" width="1016" height="310" fill="#4b4249"/><path d="M257 4V314M512 4V314M767 4V314M4 107H1020M4 214H1020" stroke="#3a3338" stroke-width="1.6"/>${lettering(107, 13, 809)}`);
/** The sign beside the gates: the way to the parking lot, and a square code that leads nowhere. */
const parking = () => {
  const cells = Array.from({ length: 21 * 21 }, (_, i) => [i % 21, floor(i / 21)]), eye = (x, y) => [[0, 0], [14, 0], [0, 14]].some(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7), ring = (x, y) => [[3, 3], [17, 3], [3, 17]].some(([a, b]) => { const d = max(abs(x - a), abs(y - b)); return d === 3 || d <= 1; });
  return fromSvg(512, 264, `<rect width="512" height="264" fill="#33353a"/>${lettering(62, 26, 226)}<path d="M172 176H62M92 148L58 176L92 204" fill="none" stroke="${WHITE}" stroke-width="15"/><rect x="198" y="128" width="98" height="98" rx="17" fill="${LIME}"/><text x="247" y="205" text-anchor="middle" font-size="78" ${bold} fill="#26282c">P</text><g ${bold} font-size="21" fill="${WHITE}" text-anchor="middle"><text x="424" y="46">JETZT</text><text x="424" y="71">PADELPLATZ</text><text x="424" y="96">BUCHEN</text></g><rect x="368" y="116" width="112" height="112" rx="7" fill="${WHITE}"/><g transform="translate(376 124) scale(4.57)" fill="#26282c">${cells.filter(([x, y]) => (eye(x, y) ? ring(x, y) : hash(x, y, 5) < 0.48)).map(([x, y]) => `<rect x="${x}" y="${y}" width="1.04" height="1.04"/>`).join("")}</g>`);
};
/** Small prints with a clear ground, all on one picture. */
const prints = () => clear(512, 256, "#6a6d70", `${word("COME IN.", 505, 2, 54, 206, 46, `${bold} fill="${WHITE}"`)}${word("GAME ON.", 554, 2, 112, 206, 46, `${bold} fill="${LIME}"`)}${wilson(236, 88, 268)}${lettering(10, 146, 262)}`);
/** Where each print is on that picture, as [left, top, right, bottom]. */
export const PRINT = { come: [0, 0, 218 / 512, 122 / 256], wilson: [228 / 512, 14 / 256, 1, 104 / 256], logo: [4 / 512, 140 / 256, 280 / 512, 250 / 256] };
export const PICTURES = [
  sheets(), plain(), concrete({ stain: 0.3, k: 23, px: 256 }), membrane(), inside(), mist(),
  shines(sign(), 0.75), shines(clear(640, 238, "#777a7e", lettering(3, 1, 634)), 0.45), parking(), shines(prints(), 0.4),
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
  sign: { kind: 10, color: "#ffffff", picture: 6, flat: "#5d555b", under: 4 }, logo: { kind: 10, color: "#ffffff", picture: 7, flat: "#9b9d9f", under: 4 }, parking: { kind: 11, color: "#ffffff", picture: 8, flat: "#4a4c50", under: 4 }, print: { kind: 10, color: "#ffffff", picture: 9, flat: "#6a6d70", under: 4 },
  lime: strip("#bdd42e"), black: strip("#1d1f22", 7), post: strip("#4b4f55"), beam: strip("#3b3e42"), frame: strip("#2b2e32"), dark: strip("#25282c", 7), wood: strip("#94795a", 7), zinc: strip("#8b9196", 5),
  tip: paint("#d9d9d4"), groove: { kind: 7, color: "#2a2d30" }, seam: paint("#a3b727"), white: paint("#e8eae8"), steel: { kind: 5, color: "#b9bdbf" }, glow: { kind: 9, color: "#fff3d6" }, night: { kind: 9, color: "#fdf6e4" }, dome: paint("#e4eaec"), curb: paint("#c9cdcd"),
};
