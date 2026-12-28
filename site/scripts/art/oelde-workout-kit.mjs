// What the gym "Workout Fitness, Wellness & Spa" in Oelde and the ground around it are drawn with: their grid, the shape of the ground, the surfaces and their pictures, and the gym's logo.
// The grid starts close to the southwestern corner of the hall. x runs along the front with the large sign, from left to right for whoever stands before it, y runs back into the house, and heights are meters above ZERO.
// The plan comes from the state's aerial photo. Heights, windows and small parts come from photos whose cameras were worked out from the corners of the house. They were only looked at and measured: every picture is drawn by the code below.
import { frameAt, grid, relief, rgb, smooth } from "./oelde-rathaus-kit.mjs";
import { cloud, fromSvg, painted } from "./oelde-park-kit.mjs";
import { CENTER, KX, KY } from "./oelde-park-data.mjs";
import { long, painting } from "./oelde-marienhospital-kit.mjs";
import { rect } from "./oelde-tools.mjs";
import { clear, module, shines, spell } from "./oelde-stadtwerke-kit.mjs";
import { sunk } from "../../../packages/opencities/src/engine/pit.ts";

const { max, min, PI, sin } = Math, mix = (a, b, t) => a + (b - a) * t;
/** The height that everything here counts from, in meters above the sea. */
export const ZERO = 100;
/** The compass direction of the x axis. */
export const TURN = 74.186;
const plan = frameAt([CENTER[0] - 1428.1 / KY, CENTER[1] - 1666.6 / KX], TURN);
export const S = Object.assign(([x, y, z = 0]) => plan([x, y, z + ZERO]), { park: plan.park, earth: plan.earth, ground: (p) => plan.ground(p) - ZERO });
/** The outer walls: from west to east, and from the front of the hall over the line where the white annex begins to the back. */
export const [WEST, EAST, SOUTH, SPLIT, NORTH] = [-0.37, 18.07, -0.35, 34.78, 54.55];
/** The floor of the hall and the terrace before it. The ground is up to 3.5 m lower behind the house. */
export const FLOOR = 4.05;

// ---- The ground ----

/** The parking lot lies up to 3.3 m below the terrace, behind a wall. The map's ground knows only one height every 2 m and would run from one to the other in a long slope, so it is cut open here, from the wall to the line `far` in the lot. */
export const CUT = { far: -10.6, wall: -5.3, inside: -0.2, south: -8.2, corner: 34.85, north: 45.5 };
/** The stairs along the annex: where they start and end, how high they are at both ends, and how many steps they have. */
export const STEPS = { x0: -2.1, x1: WEST, y0: 36.28, y1: 42.57, high: 4.04, low: 0.78, n: 20 };
/** Each step: where its front is, how high its tread is, and where the tread ends. The last one is the parking lot itself. */
export function treads() { const { y0, y1, high, low, n } = STEPS, rise = (high - low) / n, run = (y1 - y0) / (n - 1); return Array.from({ length: n }, (_, i) => ({ y: y0 + i * run, z: high - (i + 1) * rise, to: y0 + (i + 1) * run, rise })); }
/** How high the parking lot is meant to be. At the edges of the cut it meets the map's own ground. */
function slope([x, y]) {
  const own = S.ground([x, y]); if (x <= CUT.far || y <= CUT.south || y >= CUT.north) return own;
  return mix(S.ground([CUT.far, y]) + (x - CUT.far) * 0.012, own, max(smooth(4, -CUT.south, -y), smooth(STEPS.y1, CUT.north, y)));
}
/** A floor of squares between lines across it, each cut into two flat triangles. */
const floor = (xs, ys, up) => ys.slice(1).flatMap((y1, i) => xs.slice(1).flatMap((x1, j) => { const [a, b, c, d] = [[xs[j], ys[i]], [x1, ys[i]], [x1, y1], [xs[j], y1]].map((p) => [...p, up(p)]); return [[a, b, c], [a, c, d]]; }));
const SIDE = STEPS.x0 - 0.2, ACROSS = [CUT.far, -8, CUT.wall], ALONG = [CUT.south, -6.1, -4, -2, 0, ...Array.from({ length: 15 }, (_, i) => 2.32 * (i + 1)), CUT.corner], BEHIND = [CUT.corner, STEPS.y0, 38.4, 40.5, STEPS.y1, 44, CUT.north], natural = (x, y) => S.ground([x, y]);
const level = sunk(natural, [{ edge: rect(CUT.far, 1, CUT.south, CUT.north), floor: floor([...ACROSS, SIDE, 1], [...ALONG, ...BEHIND.slice(1)], slope) }]);
/** How high the parking lot is, on the same triangles as its floor. It goes on under the walls, so that the light on its paving doesn't change beside them. */
export const lot = ([x, y]) => level(x, y);
/** The cuts: the lot with the stairs, and the foot of the wall on the other side of the house. */
const PITS = (() => {
  // Under each step the floor is flat too, and ends a little below and behind it, so that nothing of it shows.
  const { far, wall, inside, south, corner, north } = CUT, { y0, y1 } = STEPS, hidden = 0.02, stair = treads().slice(0, -1).map(({ y, z, to }) => rect(SIDE, inside, y - hidden, to - hidden).map((p) => [...p, z - hidden])), east = [EAST - 0.2, 19.3, 20.6], back = [SPLIT - 0.06, 36, 37.4], foot = ([x, y]) => (x > 19.5 || y > 37 ? S.ground([x, y]) : 1.1);
  return [
    { name: "Parking lot of Workout Fitness", edge: [[far, south], [wall, south], [wall, corner], [SIDE, corner], [SIDE, y0 - hidden], [inside, y0 - hidden], [inside, north], [far, north]], floor: [...floor(ACROSS, ALONG, lot), ...floor([...ACROSS, SIDE], BEHIND, lot), ...stair, ...floor([SIDE, inside], [y1 - hidden, 44, north], lot)] },
    { name: "Foot of the wall east of Workout Fitness", edge: rect(east[0], east[2], back[0], back[2]), floor: floor(east, back, foot) },
  ];
})();
/** The same for `pits` in the extras of the place, in latitude, longitude and meters above the sea. */
export const pits = () => PITS.map(({ name, edge, floor }) => ({ name, edge: edge.map(spotOf), floor: floor.map((f) => f.map((p) => [...spotOf(p), Math.round((p[2] + ZERO) * 100) / 100])) }));
/** A spot on the grid in latitude and longitude, to a centimeter. */
export const spotOf = ([x, y]) => S.earth([x, y]).map((v) => Math.round(v * 1e7) / 1e7);
const cut = sunk(natural, PITS);
/** How high people stand at a spot, with the cuts in the ground. */
export const floorAt = ([x, y]) => cut(x, y);

// ---- Barriers ----

/** What people can't walk through, as `barriers` in the extras: the railing on the wall, the wall beside the stairs, the sign and the cypress. */
export const BARRIERS = [
  { line: [[-5.2, 0.53], [-5.2, 34.75], [STEPS.x0, 34.75]], tall: 1.1 }, { line: [[STEPS.x0 - 0.1, 34.95], [STEPS.x0 - 0.1, 42.9]], tall: 0.9 },
  { line: [[-4.6, -8.18], [-4.1, -8.18]], tall: 2 }, { line: [[-4.7, -5.2], [-4.2, -5.2], [-4.2, -4.7], [-4.7, -4.7], [-4.7, -5.2]], tall: 4 },
];

// ---- Lamps ----

/** The masts on the parking lot, and how high their lamps hang over the ground. */
export const MASTS = [[-24.25, 7.05], [-24.25, 24], [-24.25, 41.55]], MAST = 8;
/** The lamps on arms high on the annex, over the stairs. */
export const FLOODS = [48.92, 38.54].map((y) => [WEST, y]), FLOOD = 7.46;
/** Where the light of each lamp comes from, with its height and which way its arm points: 1 to the east, and -1 to the west. */
export const LIGHTS = [...MASTS.map(([x, y]) => ({ at: [x + 0.36, y], up: S.ground([x, y]) + MAST, way: 1 })), ...FLOODS.map(([x, y]) => ({ at: [x - 0.54, y], up: FLOOD + 0.07, way: -1 }))];

// ---- Pictures ----

/** The gym's logo with its middle at 0, 0, in centimeters on the front of the hall: a disc, and before it a band that hangs down twice like a W and then sweeps up to the right. */
export const BAND = "M-58 -18C-58 -21 -48 -21 -46 -18C-44 -14 -45 -4 -42 2C-40 6.5 -36 6 -32 4C-26 0 -21 -4 -16 -4C-9 -4 -7 6.5 5 6.8C18 7 34 -4 45 -13L61 -26C65 -28.5 66 -26 64 -23L49 -8C38 2 22 14 8 18.5C-6 22 -9 8 -16 8C-22 8 -30 15.5 -41 16C-54 16 -60 2 -60 -8Z";
const logo = (color, disc = color) => `<mask id="band" maskUnits="userSpaceOnUse" x="-80" y="-80" width="160" height="160"><rect x="-80" y="-80" width="160" height="160" fill="#fff"/><path d="${BAND}" fill="#000" stroke="#000" stroke-width="5.5"/></mask><circle r="47.7" fill="${disc}" mask="url(#band)"/><path d="${BAND}" fill="${color}"/>`;
/** The line below it, in slim letters far apart, from `x` on and `wide` across. */
const small = (x, y, wide, size, color) => {
  const letters = [["W", 1.1], ["e", 0.68], ["l", 0.34], ["l", 0.34], ["n", 0.71], ["e", 0.68], ["s", 0.6], ["s", 0.6], ["", 0.1], ["&amp;", 0.87], ["", 0.1], ["S", 0.72], ["p", 0.72], ["a", 0.67]], slim = 0.7, gap = (wide - letters.reduce((s, [, w]) => s + w, 0) * size * slim) / (letters.length - 1);
  let at = x; return letters.map(([c, w]) => { const part = `<text transform="translate(${at} ${y}) scale(${slim} 1)" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="${size}" fill="${color}">${c}</text>`; at += w * size * slim + gap; return part; }).join("");
};
/** The name in fat letters, cut off evenly above and below. */
const fat = (word, x, y, wide, high, color) => `<clipPath id="${word.slice(0, 4)}"><rect x="${x - 9}" y="${y}" width="${wide + 18}" height="${high}"/></clipPath><g clip-path="url(#${word.slice(0, 4)})">${spell(word, x, y, wide, high, color, 27)}</g>`;

/** The sheets of the hall: dark, with fine ribs that run across and a joint every 1.03 m. Four of them are one picture high. `rain` is how clearly pale streaks run down from the joints. */
const sheets = (rain, k) => { const run = grid(256, (u, v) => cloud(u, v * 0.03, 60, k, 3)), wide = grid(128, (u, v) => cloud(u, v * 0.3, 7, k + 5, 3)), fine = grid(256, (u, v) => cloud(u, v, 90, k + 9, 2)); return relief(992, 704, (u, v) => {
  const t = (((v - 0.7778) * 4) % 1 + 1) % 1, row = Math.floor((v - 0.7778) * 4 + 4) % 4, joint = min(t, 1 - t) < 0.007 ? 1 : 0, rib = sin(t * 21 * 2 * PI), r = run((u + row * 0.27) % 1, v), streak = rain * smooth(0.5, 0.74, r) * (1 - smooth(0.1 + 0.9 * run((u * 3 + row * 0.41) % 1, 0.5), 1.15, t)), dull = (wide(u, v) - 0.5) * 9 + (fine(u, v) - 0.5) * 7;
  return [...rgb("#444a4f").map((c) => (c + dull + rib * 2.4 + streak * 21) * (1 - joint * 0.62)), 0.55 + rib * 0.12 - joint * 0.5];
}); };
/** Rough white plaster. `green` is how much of it algae have colored where the sun hardly gets. */
const plaster = (base, green, k) => { const fine = grid(256, (u, v) => cloud(u, v, 64, k, 2)), wide = grid(128, (u, v) => cloud(u, v, 5, k + 5, 4)), run = grid(256, (u, v) => cloud(u, v * 0.2, 26, k + 9, 3)); return relief(480, 480, (u, v) => { const g = fine((u * 2) % 1, (v * 2) % 1) - 0.5, tint = green * smooth(0.2, 0.9, wide(u, v) * 0.45 + run(u, v) * 0.6); return [...rgb(base).map((c, i) => c * (1 - tint * [0.1, 0.11, 0.26][i]) + g * 24 + (wide(v, u) - 0.5) * 7), 0.5 + g * 0.9]; }); };
/** The large sign on the hall: the logo over two lines. `disc` is the middle and the radius of the logo. */
export const SIGN = { x0: 0.69, x1: 4.62, z0: 6.42, z1: 8.16, disc: [2.655, 7.665, 0.47] };
const sign = () => clear(1024, 454, "#c3cac9", `<g transform="scale(${1024 / (SIGN.x1 - SIGN.x0) / 100})"><g transform="translate(${(SIGN.disc[0] - SIGN.x0) * 100} ${(SIGN.z1 - SIGN.disc[1]) * 100})">${logo("#c9cfce", "#bcc6c4")}</g>${fat("WORKOUT FITNESS", 5, (SIGN.z1 - 7.12) * 100, 383, 38, "#d3d8d6")}${small(77, (SIGN.z1 - 6.487) * 100, 232, 22.5, "#d9dcda")}</g>`);
/** The box over the entrance with the logo and the name in two lines, which shine at night. */
const box = () => fromSvg(730, 200, `<rect width="730" height="200" fill="#41474c"/><g transform="translate(142 100) scale(1.72)">${logo("#f4efec")}</g>${fat("WORKOUT", 292, 62, 330, 44, "#f4efec")}${fat("FITNESS", 292, 128, 256, 44, "#f4efec")}`);
/** The word over the entrance. */
const word = () => clear(256, 64, "#e9ebea", `<text x="128" y="50" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="46" textLength="244" lengthAdjust="spacingAndGlyphs" fill="#e9ebea">EINGANG</text>`);

export const PICTURES = [sheets(0.25, 3), sheets(1, 13), plaster("#f3eedf", 0.05, 23), plaster("#fdf6d6", 0.4, 33), painting(), module(), sign(), shines(box(), 1.5), word(), painted(64, 64, (u, v) => [176, 181, 178, 255].map((c) => c - ((v * 32) % 1 < 0.12 ? 9 : 0)))];
/** A plain color for long strips: a plain surface is cut every 5 meters when it is packed, and one with a picture is not. */
const strip = (color, under = 4) => long(color, under, 4);
const SHEET = { kind: 12, color: "#ffffff", size: [6, 4.132], flat: "#454b50", under: 4 }, PLASTER = { kind: 12, color: "#ffffff", size: [3, 3], flat: "#e6e3da", under: 1 };
/** Every surface, with the number of its picture. */
export const L = {
  sheet: { ...SHEET, picture: 0 }, wet: { ...SHEET, picture: 1, color: "#d6d5d3" }, plaster: { ...PLASTER, picture: 2 }, shaded: { ...PLASTER, picture: 3, flat: "#dcd8c2" },
  roof: strip("#d9d3c4", 7), felt: strip("#9b9f99", 7), gutter: strip("#b9bbb8", 5), solar: { kind: 11, color: "#ffffff", picture: 5, flat: "#27344a", under: 8 }, sign: { kind: 11, color: "#ffffff", picture: 6, flat: "#c3cac9" }, box: { kind: 10, color: "#ffffff", picture: 7, flat: "#6a6f73", under: 4 }, word: { kind: 11, color: "#ffffff", picture: 8, flat: "#8f9496" }, blind: { kind: 11, color: "#ffffff", picture: 9, size: [1.6, 1.6], flat: "#aeb3b0" },
  cover: strip("#545b60"), coping: strip("#4c5358", 5), pale: strip("#c9ccca", 5), shade: strip("#1e2124", 7), trim: strip("#33393e"), black: { kind: 4, color: "#191b1e" }, pipe: { kind: 4, color: "#2a2f34" }, gray: { kind: 4, color: "#7d8389" }, steel: { kind: 5, color: "#b9bdbf" }, dome: { kind: 4, color: "#e3e8e8" }, frost: { kind: 4, color: "#76817f" }, glow: { kind: 9, color: "#f3f1e6" }, letters: { kind: 4, color: "#c6cccb" },
};
