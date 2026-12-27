// Draws the public library of Oelde, the town's old courthouse of 1831 on Geiststrasse, with every roof tile, glazing bar and molding.
// Shape and heights come from the state's 3D mesh and the outline in OpenStreetMap. Windows, moldings, portal and roof are measured in photos:
// "Oelde - Stadtbücherei - 1", "- 2" and "- Portal" by GeorgDerReisende on Wikimedia Commons (CC0), photos that LordV1st sent in December 2026, and views in the
// Architektur-Bildarchiv, which were only used to measure. None of them is in this repository, and every picture on the model is drawn by this script.
// The gable carried a printed collage in 2023 and 2024. It was made to last a few months, and like the figure at the west end it is left out, as in the photos that LordV1st sent.
// Run with: node site/scripts/art/oelde-buecherei.mjs, again after the map's ground changes. The square in front is in oelde-buecherei-platz.mjs.
import { chances, cloud, fromSvg, painted, putOnMap, wood } from "./oelde-park-kit.mjs";
import { grid, relief, smooth } from "./oelde-rathaus-kit.mjs";
import { arc, aside, curve, GLASS, groundAt, hollowsOf, LAMP, METAL, mix, out, PAINT, pen, PICTURE, plus, RELIEF, roomLook, ROUGH, scroll, SLATE, SMOOTH, steps, toPark, trim, unit, wall } from "./oelde-buecherei-kit.mjs";

const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math;

/* Pictures, all drawn here. */
const P = { tooled: 0, words: 1, plate: 2, board: 3, badge: 4, poster: 5, step: 6, oak: 7, tiles: 8, plaster: 9, broken: 10, lattice: 11 };
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), text = (x, y, size, color, words, more = "") => `<text x="${x}" y="${y}" font-family="Inter, DejaVu Sans, sans-serif" font-size="${size}" fill="${color}" ${more}>${words}</text>`;
/** The letters over the door are cut by hand, with a wide A, a tall T and a bar over the A. Each is a few straight or bent cuts on a grid of 10 by 14, and in ALTERA the T and the E share a stem. */
const CUTS = { A: [8, "M0,14L4,0L8,14M1.6,9H6.4M2.2,0H5.8"], "&": [11, "M0,0H11M3.6,0V14M11,14H6.6V0M6.6,7H10"], U: [7, "M0,0V10A3.5,4 0 0 0 7,10V0"], D: [8, "M0,0V14C11,14 11,0 0,0"], I: [1, "M0.5,0V14"], T: [8, "M0,0H8M4,0V14"], R: [7, "M0,14V0C8,-0.5 8,7.5 0,7M2.5,7L7,14"], E: [6, "M6,0H0V14H6M0,7H4.5"], L: [6, "M0,0V14H6"], P: [7, "M0,14V0C8.5,-0.5 8.5,8 0,7.5"], S: [6, "M6,1.5C3,-1.5 -1,1 1,5C2.5,7.5 6,7.5 6,11C6,15 1,15 0,12"], 1: [3, "M0,3L2.5,0V14"], 8: [6, "M3,0C-1,0 0,6.5 3,6.8C7,7.2 7,14 3,14C-1,14 -1,7.2 3,6.8C6,6.5 7,0 3,0"], 3: [6, "M0,1C3,-1.5 7,2 4,5.5L2.5,6.5C8,6.5 7,14 2.5,14L0,12.5"], " ": [5, ""] };
const cutIn = (words, x, y, k) => { let at = 0; return [...words].map((c) => { const [wide, d] = CUTS[c], p = `<path transform="translate(${at} 0)" d="${d}"/>`; at += wide + 3; return p; }).join("").replace(/^/, `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke-linejoin="round" stroke-linecap="round">`) + "</g>"; };
const inscription = () => { const both = (dx, dy, color, thick) => `<g transform="translate(${dx} ${dy})" stroke="${color}" stroke-width="${thick}">${cutIn("AUDIATUR", 176, 26, 3.7)}${cutIn("ET", 500, 28, 3.7)}${cutIn("AL&RA", 612, 27, 3.7)}${cutIn("PARS", 842, 28, 3.7)}${cutIn("1831", 503, 92, 2.4)}</g>`; return both(1.4, 1.4, "#ffffff", 0.9) + both(0, 0, "#9c907f", 1.15) + both(-0.5, -0.5, "#6b6154", 0.6); };
/** The round letter of the library's sign: a yellow O with darker waves, and a blue bar under it. */
const mark = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><defs><clipPath id="o${round(x)}"><path d="M40,0H60C88,0 100,12 100,42V68C100,98 88,110 60,110H40C12,110 0,98 0,68V42C0,12 12,0 40,0Z"/></clipPath></defs><g clip-path="url(#o${round(x)})"><rect width="100" height="110" fill="#ffd500"/><path d="M0,40C35,28 65,62 100,46V110H0Z" fill="#fbb900"/><path d="M0,86C40,60 60,96 100,72V110H0Z" fill="#f39200"/></g><rect x="37" y="24" width="26" height="62" rx="12" fill="#e9ebe9"/><rect x="12" y="122" width="76" height="11" fill="#0067b1"/></g>`;
const HOURS = [["Montag", ["Geschlossen"]], ["Dienstag", ["9:00–12:00 Uhr", "14:30–18:00 Uhr"]], ["Mittwoch", ["14:30–18:00 Uhr"]], ["Donnerstag", ["9:00–18:00 Uhr"]], ["Freitag", ["9:00–12:00 Uhr"]], ["Samstag", ["9:00–12:00 Uhr"]]];
const plate = () => {
  let y = 292;
  const brown = "#5b3a33", rows = HOURS.map(([day, times]) => { const own = text(52, y, 25, "#2f2b2a", day) + times.map((t, i) => text(468, y + i * 29, 25, "#2f2b2a", t, 'text-anchor="end"')).join(""); y += 34 + (times.length - 1) * 29; return own; }).join("");
  const wheel = `<g fill="none" stroke="${brown}" stroke-width="7" stroke-linecap="round"><circle cx="186" cy="640" r="24"/><path d="M178,588V622H206L222,654"/></g><circle cx="177" cy="574" r="9" fill="${brown}"/>`, pram = `<path d="M282,606H350A34,34 0 0 1 282,606Z" fill="${brown}"/><path d="M316,600V566A34,34 0 0 1 350,600Z" fill="${brown}"/><path d="M282,606L268,588" stroke="${brown}" stroke-width="6"/><g fill="none" stroke="${brown}" stroke-width="6"><circle cx="298" cy="658" r="11"/><circle cx="334" cy="658" r="11"/></g>`;
  return `<rect width="512" height="830" fill="#e4eae9"/><path d="M0,0H512V120L0,470Z" fill="#eef2f1"/><path d="M512,330L120,830H512Z" fill="#d6dfde"/>${text(256, 92, 58, "#141414", "Stadtbücherei", 'text-anchor="middle" font-weight="600"')}${text(256, 162, 58, "#141414", "Oelde", 'text-anchor="middle" font-weight="600"')}${text(52, 244, 27, "#2f2b2a", "Öffnungszeiten:", 'font-weight="500"')}${rows}<g fill="none" stroke="${brown}" stroke-width="5"><rect x="136" y="548" width="104" height="132" rx="16"/><rect x="262" y="548" width="104" height="132" rx="16"/></g>${wheel}${pram}<path d="M250,722H430V600" fill="none" stroke="${brown}" stroke-width="13"/><path d="M430,560L408,606H452Z" fill="${brown}"/>${text(52, 730, 21, brown, "SEITENEINGANG", 'font-weight="600" letter-spacing="1"')}`;
};
/** The white board beside the door: the sign, a view of the house, and lines that stand for its small print. */
const board = () => {
  const windows = [0, 1, 2, 3, 4].flatMap((i) => [0, 1].map((j) => (i === 2 && j ? "" : `<rect x="${330 + i * 66}" y="${128 + j * 76}" width="34" height="48" fill="#b07d2e"/><rect x="${335 + i * 66}" y="${133 + j * 76}" width="24" height="38" fill="#7e93a6"/>`))).join("");
  const lines = (x, y, n, wide, seed) => { const c = chances(seed); return Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * 11}" width="${round(wide * (0.62 + c() * 0.38))}" height="3.4" fill="#83868a"/>`).join(""); };
  return `<rect width="768" height="528" fill="#f5f6f5"/>${mark(152, 22, 0.36)}${text(196, 40, 21, "#0067b1", "Stadtbibliothek")}${text(196, 62, 21, "#0067b1", "Oelde", 'font-weight="700"')}<rect x="84" y="88" width="600" height="206" fill="#e69a33"/><rect x="90" y="94" width="588" height="194" fill="#3c6fae"/><path d="M90,160C120,120 160,150 180,190V288H90Z M640,94H678V288H560C600,240 560,130 640,94Z" fill="#2c4a2a"/><rect x="306" y="94" width="342" height="194" fill="#eceeec"/><rect x="306" y="274" width="342" height="14" fill="#b07d2e"/>${windows}<rect x="460" y="196" width="36" height="80" fill="#4b3a30"/>${text(110, 336, 17, "#3b3d40", "WILLKOMMEN IN DER STADTBIBLIOTHEK", 'font-weight="600"')}${text(486, 336, 17, "#3b3d40", "ÖFFNUNGSZEITEN", 'font-weight="600"')}${lines(110, 352, 11, 330, 7)}${lines(486, 352, 7, 60, 11)}${lines(570, 352, 7, 90, 13)}`;
};
/** The badge of a listed building: a shield with a river, a horse and a rose, only hinted at. */
const badge = () => `<rect width="128" height="160" fill="#eceae3"/>${text(64, 18, 15, "#222", "DENKMAL", 'text-anchor="middle" font-weight="700"')}<path d="M8,28H120V84C120,124 96,146 64,156C32,146 8,124 8,84Z" fill="#f4f4f0" stroke="#33352f" stroke-width="3"/><path d="M10,30H64V152C34,142 10,122 10,84Z" fill="#16884a"/><path d="M12,98C30,80 40,64 64,56V74C46,80 34,96 20,112Z" fill="#f2f2ee"/><path d="M66,30H118V84C118,94 116,102 112,110H66Z" fill="#d0352f"/><path d="M76,96C76,70 82,56 98,44C106,52 104,60 110,66C100,70 102,84 108,98C98,92 90,92 86,102Z" fill="#f2f2ee"/><circle cx="66" cy="126" r="11" fill="#d0352f"/><circle cx="66" cy="126" r="4" fill="#e9bf3c"/>`;
/** Four covers and notices for the windows of the ground floor, made up. */
const posters = () => { const c = chances(5), one = (x, back, ink, kind) => `<g transform="translate(${x} 0)"><rect width="126" height="176" fill="${back}"/>${kind === 0 ? `<circle cx="63" cy="74" r="34" fill="${ink}"/><rect x="18" y="126" width="90" height="10" fill="${ink}"/><rect x="18" y="144" width="60" height="7" fill="${ink}"/>` : kind === 1 ? `<path d="M10,150L50,50L78,110L96,80L116,150Z" fill="${ink}"/><rect x="14" y="16" width="98" height="16" fill="${ink}"/>` : kind === 2 ? Array.from({ length: 9 }, (_, i) => `<rect x="14" y="${18 + i * 16}" width="${round(50 + c() * 48)}" height="6" fill="${ink}"/>`).join("") : `<rect x="16" y="20" width="94" height="66" fill="${ink}"/><rect x="16" y="100" width="94" height="8" fill="#444"/><rect x="16" y="116" width="70" height="8" fill="#444"/><rect x="16" y="132" width="80" height="8" fill="#444"/>`}</g>`; return `<rect width="512" height="176" fill="#e8e6df"/>${one(1, "#f3d54a", "#3f6d3c", 0)}${one(129, "#7fb4d2", "#1f4a63", 1)}${one(257, "#f4f1ea", "#a8423c", 2)}${one(385, "#e2e7dc", "#5d7f9f", 3)}`; };
const waves = grid(256, (u, v) => cloud(u, v, 5, 13, 4)), sand = grid(512, (u, v) => cloud(u, v, 90, 7, 2));
const pictures = {
  // Plaster, laid on by hand and painted white: long soft waves under a fine grain. White, so that the color of the wall shows.
  [P.plaster]: relief(512, 512, (u, v) => { const broad = waves(u, v), fine = sand(u, v) - 0.5, k = 246 + (broad - 0.5) * 7 + fine * 9; return [k, k * 0.998, k * 0.992, 0.45 + (broad - 0.5) * 0.16 + fine * 0.07]; }),
  // Fine grooves of the mason's chisel, across the stone, and a few chips.
  [P.tooled]: relief(256, 256, (u, v) => { const wave = v * 42 + cloud(u, v, 6, 3, 3) * 1.6, groove = 0.5 + 0.5 * cos(wave * 2 * PI), chip = smooth(0.74, 0.84, cloud(u, v, 30, 9, 2)), wear = cloud(u, v, 5, 21, 3), k = 240 - 13 * groove * (0.4 + 0.8 * wear) - chip * 9 + (wear - 0.5) * 20; return [k, k * 0.995, k * 0.98, 0.6 - groove * 0.05 * (0.4 + 0.9 * wear) - chip * 0.02]; }),
  // The steps: worn sandstone, gray where people walk and brown under it.
  [P.step]: relief(512, 512, (u, v) => { const patch = cloud(u, v, 3, 41, 4), rusty = cloud(u, v, 4, 72, 4), grain = sand(u, v) - 0.5, pit = smooth(0.78, 0.88, cloud(u, v, 40, 9, 2)), t = smooth(0.35, 0.7, patch), q = smooth(0.56, 0.74, rusty) * 0.55; return [...[[208, 190], [194, 183], [168, 164]].map(([warm, cool], i) => (warm + (cool - warm) * t) * (1 - q) + [176, 142, 104][i] * q + grain * 26 - pit * 18), 0.5 + grain * 0.05 - pit * 0.03]; }),
  [P.broken]: Object.assign(painted(192, 384, (u, v) => { const edge = min(1, min(u, 1 - u) * 7) * min(1, v * 2.2) * min(1, (1 - v) * 3), body = cloud(u, v, 5, 31, 5), deep = cloud(u, v, 18, 57, 3), solid = edge * (body + 0.5 * (1 - abs(v - 0.6) * 1.7)) > 0.56 + (deep - 0.5) * 0.5; return [...[172, 122, 70].map((c, i) => c * (0.6 + deep * 0.85) + (body - 0.5) * [30, 22, 10][i]), solid ? 255 : 10]; }), { cutout: true }),
  [P.words]: fromSvg(1024, 136, `<rect width="1024" height="136" fill="#eeece7"/>${inscription()}`), [P.plate]: fromSvg(512, 830, plate()), [P.board]: fromSvg(768, 528, board()), [P.badge]: fromSvg(128, 160, badge()), [P.poster]: fromSvg(512, 176, posters()),
  // One square of the grille that holds back the snow: three bars across, and upright ones between them.
  [P.lattice]: Object.assign(painted(128, 128, (u, v) => { const on = abs(((u * 6) % 1) - 0.5) < 0.09 || abs(v - 0.5) < 0.04; return [255, 255, 255, on ? 255 : 10]; }), { cutout: true }),
  [P.oak]: wood("#3b2a24", "#46342c", "#241a16"),
  // For phones: eight tiles across and two rows, with the light and shade that their waves have on a computer.
  [P.tiles]: painted(1024, 256, (u, v, i, j) => { const x = u * 8 - floor(u * 8), row = floor(v * 2), y = v * 2 - row, n = floor(u * 8) + row * 8, one = [0, -14, 9, -5, 13, -9, 4, -18, 7, 0, -12, 11, -4, 6, -15, 3][n], roll = 0.5 + 0.5 * cos((x - 0.16) * 2 * PI), light = 0.72 + 0.3 * roll - 0.18 * max(0, sin((x - 0.3) * 2 * PI)) - 0.34 * max(0, 1 - (1 - y) * 9) + (cloud(u, v, 32, 7, 3) - 0.5) * 0.16; return [152 + one, 76 + one * 0.7, 56 + one * 0.5].map((c) => c * light); }),
};
const pic = (n, tint, usual = tint, under = SMOOTH) => [PICTURE, tint, n, usual, under];

/* Surfaces. */
const plaster = (tint) => [RELIEF, tint, P.plaster, tint, ROUGH], stone = (n, tint, usual) => [RELIEF, tint, n, usual, SMOOTH];
const WHITE = plaster("#fdf9ee"), AGED = plaster("#ebe7dc"), OCHRE = [SMOOTH, "#dba63e"], TOOLED = stone(P.tooled, "#eeb84b", "#dba63e"), BROWN = [SMOOTH, "#95773a"], SASH = [PAINT, "#f6f6f2"], RIM = [PAINT, "#dfe0dc"], PATINA = [METAL, "#333d3b"], IRON = [METAL, "#22241f"], LEAD = [SLATE, "#74787a"], GREEN = [SLATE, "#858b74"];
// The grain of the wood runs up. ALONG lays it across, for rails and beams.
const OAK = pic(P.oak, "#ffffff", "#3b2b25", PAINT), ALONG = [...OAK, true], CARVED = [PAINT, "#3c2c26"], DEEP = [PAINT, "#291d19"], DARK = [ROUGH, "#1b1c1b"], PANE = [GLASS, "#39454c"], MORTAR = [ROUGH, "#8f8379"];
const BLOCKS = ["#dba640", "#d4a03b", "#dfac48", "#d7a440", "#d09b3c"].map((c) => stone(P.tooled, c, c));
const JOINT = [ROUGH, "#8f6a25"], CLAY = ["#8c4532", "#944c37", "#843e2e", "#99533c", "#914835", "#7f3b2d", "#954f3a", "#884231"], OLD = ["#773f31", "#6f3d32", "#7d4638", "#6d4b41"];

/* The house. The east gable is square to the front, and the west one a little shorter. */
const XE = 27.265, YE = 12.65, YW = 12.36, PLINTH = 0.99;
const SOUTH = wall([0, 0], [1, 0], [0, -1]), EAST = wall([XE, 0], [0, 1], [1, 0]), WEST = wall([0, 0], [0, -1], [-1, 0]), NORTH = wall([XE, YE], unit([-XE, YW - YE]), unit([YW - YE, XE]));
/** The roof from the eaves to the ridge, as seen from the side: y and z. It is flatter over the eaves. */
const RIDGE = [6.4, 16.1], FRONT = [[-0.5, 7.98], [0.9, 9.22], RIDGE], BACK = [[13.18, 7.9], [11.85, 9.05], RIDGE];
/** Both ends of the roof lean back above the attic windows: where that starts, how high, and how steeply it rises. */
const HIPS = { east: { x: 27.55, z: 12.45, rise: 1.06, way: 1 }, west: { x: -0.28, z: 12.62, rise: 0.93, way: -1 } };
const heightOf = (line, y) => { const i = abs(y - line[0][0]) < abs(line[1][0] - line[0][0]) && (y - line[1][0]) * (line[0][0] - line[1][0]) > 0 ? 0 : 1, [a, b] = [line[i], line[i + 1]]; return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]); };
const roofZ = (y) => (y < RIDGE[0] ? heightOf(FRONT, y) : heightOf(BACK, y)), hipZ = ({ x, z, rise, way }, at) => z + rise * (x - at) * way, spotOn = (line, z) => { const i = z < line[1][1] ? 0 : 1, [a, b] = [line[i], line[i + 1]]; return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]); };
const ends = Object.fromEntries(Object.entries(HIPS).map(([k, h]) => [k, { ...h, top: h.x - (h.way * (RIDGE[1] - h.z)) / h.rise, y0: spotOn(FRONT, h.z), y1: spotOn(BACK, h.z) }]));

/* Windows: middle, bottom and top of the stone around them. */
const pair = (list, z0, z1, more) => list.map((u) => ({ u, z0, z1, ...more }));
const TALL = { rows: [2, 3] }, EASTERN = [...pair([4.02, 6.33, 8.63], 8.507, 10.43, { room: 3 }), ...pair([1.7], 5.46, 7.383, { room: 0, from: 0.2 }), ...pair([4.02], 5.46, 7.383, { room: 1, from: 3.3 }), ...pair([6.33], 5.46, 7.383, { room: 1, from: 3.3 }), ...pair([8.63], 5.46, 7.383, { room: 1, from: 7.7 }), ...pair([10.95], 5.46, 7.383, { room: 2, from: 9.6 }), ...pair([1.72, 4.02], 1.747, 4.256, { ...TALL, room: 0, from: 0.2, posters: true }), ...pair([8.63, 10.95], 1.747, 4.256, { ...TALL, room: 0, from: 7.5, posters: true })];
const SOUTHERN = [...[3.07, 5.75, 9.59, 13.41, 17.32, 21.13, 23.9].map((u, i) => ({ u, z0: 5.366, z1: 7.27, room: [2, 2, 0, 0, 0, 0, 0][i], from: [1.9, 1.9, 7.6, 11.4, 15.3, 20, 20][i], tilt: i === 2 })), ...[3.07, 5.75, 13.41, 21.13, 23.9].map((u, i) => ({ u, z0: 1.753, z1: 4.213, ...TALL, room: 0, from: [1.9, 1.9, 11.4, 20, 20][i], posters: i < 2, share: [0, 0, 0, 152, 146][i] }))];
const NORTHERN = [...[1.67, 4.07, 6.27, 9.67, 11.77, 14.07, 18.1, 21, 24].map((u, i) => ({ u, z0: 5.366, z1: 7.27, room: i % 3 ? 0 : 2 })), ...[1.77, 3.97, 9.67, 11.67, 14.27, 18.1, 21, 24].map((u) => ({ u, z0: 1.753, z1: 4.213, ...TALL, room: 0 }))];
/** The west gable was rebuilt in simpler forms: flat frames, and wide windows on the ground floor. Its `u` runs south, so all are below 0. */
const WESTERN = [...pair([-7.95, -4.12], 8.59, 10.29, { wide: 1.72, rows: [3], room: 3 }), ...pair([-8.73, -6.1, -3.5], 5.176, 6.86, { wide: 1.69, rows: [3], room: 2 }), ...pair([-8.7, -6.09, -3.48], 1.6, 4.1, { wide: 2.17, rows: [2, 3], columns: 3, room: 0 })];
const DOOR = { u: 6.32, z0: 0.77, z1: 4.315, wide: 1.92 };
/** The two bays on the front: middle, half as wide as they are, how far they stand out, and their roofs. */
const BAYS = [{ x: 9.61, roof: LEAD, half: 2.16, top: 5.36 }, { x: 17.42, roof: GREEN, half: 2.3, top: 5.5 }], BAY = 1.96, OUT = 1;

/** Everything about the house. `fine` leaves nothing out, and on a phone small parts are drawn with fewer corners. */
function house(w, fine) {
  const chance = chances(1831), pick = (list) => list[floor(chance() * list.length)];
  walls(w); plinth(w, fine, pick);
  for (const [F, list] of [[EAST, EASTERN], [SOUTH, SOUTHERN], [NORTH, NORTHERN]]) for (const o of list) { surround(w, F, o, fine); pane(w, F, o, fine); }
  for (const o of WESTERN) { plain(w, WEST, o); pane(w, WEST, o, fine); }
  cornices(w, fine); gutters(w, fine);
  if (fine) tiles(w, chance); else rows(w);
  caps(w, fine, pick); extras(w, fine);
  for (const bay of BAYS) porch(w, bay, fine, pick);
  portal(w, fine); stairs(w, fine); irons(w, fine); signs(w); sideDoor(w, fine);
}

/** One copy of the plaster covers 1.6 m, and the walls are cut into squares, so that the shade under the eaves ends there. */
const PLASTER = { size: 1.6, grid: 1.15 };
function walls(w) {
  const hole = ({ u, z0, z1, wide = 1.5 }) => [[u - wide / 2 + 0.05, z0 - 0.05], [u + wide / 2 - 0.05, z0 - 0.05], [u + wide / 2 - 0.05, z1 - 0.05], [u - wide / 2 + 0.05, z1 - 0.05]];
  const notch = (a, b, top) => [[a, PLINTH], [a, top], [b, top], [b, PLINTH]], gable = (y0, y1, end, door = []) => [[y0, PLINTH], ...door, [y1, PLINTH], [y1, 7.75], [end.y1 - 0.1, end.z - 0.12], [end.y0 + 0.1, end.z - 0.12], [y0, 7.95]], ring = arc(6.336, 11.334, 0.36, 0, 360, 28).slice(1);
  w.face(WHITE, SOUTH, [[0, PLINTH], [XE, PLINTH], [XE, 7.8], [0, 7.8]], 0, { holes: SOUTHERN.map(hole), ...PLASTER });
  w.face(WHITE, EAST, gable(0, YE, ends.east, notch(DOOR.u - DOOR.wide / 2 + 0.05, DOOR.u + DOOR.wide / 2 - 0.05, DOOR.z1 - 0.05)), 0, { holes: [...EASTERN.map(hole), ring], ...PLASTER });
  w.face(AGED, WEST, gable(0, YW, ends.west).map(([y, z]) => [-y, z]), 0, { holes: WESTERN.map(hole), ...PLASTER });
  w.face(WHITE, NORTH, [[0, 0.3], [XE, 0.3], [XE, 7.8], [0, 7.8]], 0, { holes: [...NORTHERN.map(hole), hole({ ...SIDE, z0: 0.6 })], ...PLASTER });
}

/** A run of painted sandstone blocks, in courses of different heights. The top edge slopes, so that rain runs off. */
function courses(w, F, u0, u1, low, pick, fine, { gaps = [], d = 0.05 } = {}) {
  const heights = [PLINTH, 0.79, 0.47, 0.16, -0.15, -0.5].filter((z, i, all) => i === 0 || all[i - 1] > low - 0.1);
  for (let i = 0; i + 1 < heights.length; i++) {
    const [z1, z0] = [heights[i], heights[i + 1]], long = 0.98, n = max(1, round((u1 - u0) / long)), cuts = i % 2 ? steps(n) : [0, ...steps(n).slice(1).map((t) => t - 0.5 / n), 1];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const [a, b] = [cuts[k], cuts[k + 1]].map((t) => u0 + (u1 - u0) * t);
      if (b - a < 0.02) continue;
      let parts = [[a, b, z0, z1]];
      for (const [g0, g1, h0, h1] of gaps) parts = parts.flatMap(([p, q, y0, y1]) => (g1 <= p || g0 >= q || h1 <= y0 || h0 >= y1 ? [[p, q, y0, y1]] : [[p, min(q, g0), y0, y1], [max(p, g1), q, y0, y1], [max(p, g0), min(q, g1), y0, h0], [max(p, g0), min(q, g1), h1, y1]].filter(([x0, x1, y2, y3]) => x1 - x0 > 0.01 && y3 - y2 > 0.01)));
      for (const [p, q, y0, y1] of parts) w.block(pick(BLOCKS), F, p, q, y0, y1, 0, d, { bevel: fine ? 0.007 : 0, size: 0.8, skip: `bt${p > u0 + 1e-3 ? "l" : ""}${q < u1 - 1e-3 ? "r" : ""}` });
    }
  }
  w.quad(OCHRE, F(u0, PLINTH, d - 0.007), F(u1, PLINTH, d - 0.007), F(u1, PLINTH + 0.035, 0), F(u0, PLINTH + 0.035, 0));
}
/** A cellar opening: its dark inside and an old grille of bars that end in scrolls, or two plain bars. */
function cellar(w, F, [u0, u1, z0, z1], fine, scrolls, d = 0.05) {
  w.quad(DARK, F(u0, z0, d - 0.22), F(u1, z0, d - 0.22), F(u1, z1, d - 0.22), F(u0, z1, d - 0.22));
  w.quad(OCHRE, F(u0, z0, d), F(u1, z0, d), F(u1, z0 + 0.03, d - 0.22), F(u0, z0 + 0.03, d - 0.22)); w.quad(OCHRE, F(u0, z1, d - 0.22), F(u1, z1, d - 0.22), F(u1, z1, d), F(u0, z1, d));
  w.quad(OCHRE, F(u0, z0, d - 0.22), F(u0, z0, d), F(u0, z1, d), F(u0, z1, d - 0.22)); w.quad(OCHRE, F(u1, z0, d), F(u1, z0, d - 0.22), F(u1, z1, d - 0.22), F(u1, z1, d));
  if (!fine) return;
  const bar = (a, b, r = 0.008) => w.tube(IRON, [F(...a, d - 0.09), F(...b, d - 0.09)], r, { sides: 6, caps: false }), mid = (z0 + z1) / 2;
  if (!scrolls) { bar([u0, mid], [u1, mid]); bar([(u0 + u1) / 2, z0], [(u0 + u1) / 2, z1]); return; }
  bar([u0, z1 - 0.09], [u1, z1 - 0.09]); bar([u0, z0 + 0.06], [u1, z0 + 0.06]);
  for (let i = 0, n = round((u1 - u0) / 0.21); i < n; i++) { const u = u0 + ((i + 0.5) * (u1 - u0)) / n, way = i % 2 ? -1 : 1; w.tube(IRON, scroll([u, mid - 0.02], 0.075, way > 0 ? 180 : 0, 1.15, way, 14).map((p) => F(...p, d - 0.09)), 0.006, { sides: 5 }); }
}
const HOLES = [[2.4, 3.35, 0.4, 0.66], [5.85, 6.8, 0.4, 0.66], [21.4, 21.9, 0.4, 0.66], [23.55, 24.05, 0.4, 0.66], [24.2, 24.7, 0.4, 0.66]];
function plinth(w, fine, pick) {
  const [a, b] = BAYS.map(({ x }) => [x - BAY, x + BAY]);
  for (const [u0, u1, low] of [[-0.05, a[0], 0.33], [a[1], b[0], 0.28], [b[1], XE + 0.05, 0]]) courses(w, SOUTH, u0, u1, low, pick, fine, { gaps: HOLES });
  HOLES.forEach((h) => cellar(w, SOUTH, h, fine, false));
  courses(w, EAST, -0.05, DOOR.u - 0.96, 0, pick, fine); courses(w, EAST, DOOR.u + 0.96, YE + 0.05, 0.1, pick, fine);
  courses(w, WEST, -YW, 0.05, 0.35, pick, fine);
}

/** The stone around a window: tooled in front, molded toward the glass, plain again above the sill, and a sill that stands out. */
const MOLD = [[0, 0], [0, 0.018], [0.125, 0.018], [0.131, 0.004], [0.139, -0.004], [0.15, -0.006], [0.154, -0.028], [0.166, -0.036], [0.174, -0.05], [0.178, -0.205]], BLOCKY = [[0, 0], [0, 0.018], [0.165, 0.018], [0.178, 0.004], [0.178, -0.205]];
function surround(w, F, { u, z0, z1, wide = 1.5, stop = 0.28 }, fine, { foot = z0, sill = true } = {}) {
  const [a, b] = [u - wide / 2, u + wide / 2], from = foot + stop, look = TOOLED, size = 0.4;
  if (!fine) { w.band(OCHRE, F, [[a, foot], [a, z1], [b, z1], [b, foot]], [[0, 0], [0, 0.018], [0.14, 0.018], [0.178, -0.05], [0.178, -0.205]]); }
  else {
    w.band(look, F, [[a, from], [a, z1], [b, z1], [b, from]], MOLD.slice(0, 3), { size }); w.band(OCHRE, F, [[a, from], [a, z1], [b, z1], [b, from]], MOLD.slice(2));
    for (const [p, q] of [[[a, foot], [a, from]], [[b, from], [b, foot]]]) { w.band(look, F, [p, q], BLOCKY.slice(0, 3), { size }); w.band(OCHRE, F, [p, q], BLOCKY.slice(2)); }
    // Where the molding starts, the block below runs into it at a slant.
    for (const [side, k] of [[a, 1], [b, -1]]) { const at = (i, z, d) => F(side + k * i, z, d), three = [[0.125, from + 0.05, 0.018], [0.125, from, 0.018], [0.165, from, 0.018], [0.178, from, 0], [0.174, from + 0.01, -0.05]].map((p) => at(...p)); for (let i = 1; i + 1 < three.length; i++) k > 0 ? w.tri(OCHRE, three[0], three[i], three[i + 1]) : w.tri(OCHRE, three[0], three[i + 1], three[i]); }
    // The stones it is made of: a lintel over two jambs.
    for (const [p, q] of [[a + 0.004, a + 0.12], [b - 0.12, b - 0.004]]) w.quad(JOINT, F(p, z1 - 0.186, 0.0195), F(q, z1 - 0.186, 0.0195), F(q, z1 - 0.182, 0.0195), F(p, z1 - 0.182, 0.0195));
  }
  if (sill) { w.block(fine ? TOOLED : OCHRE, F, a - 0.07, b + 0.07, z0 - 0.162, z0, 0, 0.07, { bevel: fine ? 0.008 : 0, size: 0.4 }); w.quad(OCHRE, F(a + 0.17, z0, 0.02), F(b - 0.17, z0, 0.02), F(b - 0.17, z0 + 0.012, -0.21), F(a + 0.17, z0 + 0.012, -0.21)); }
}
/** A plain frame of four flat stones, with a thin sill in it. */
function plain(w, F, { u, z0, z1, wide }) {
  const [a, b] = [u - wide / 2, u + wide / 2];
  w.band(BROWN, F, [[a, z0], [a, z1], [b, z1], [b, z0]], [[0, 0], [0, 0.015], [0.18, 0.015], [0.195, 0], [0.195, -0.17]], { closed: true });
  w.block(BROWN, F, a + 0.12, b - 0.12, z0 + 0.13, z0 + 0.2, 0, 0.05, { bevel: 0.006 });
}

/** A window: a frame, two casements, their glazing bars, and the room behind. The upper pair of a tall window has two rows of panes and the lower one three. */
function pane(w, F0, { u, z0, z1, wide = 1.5, rows = [4], columns = 2, room = 0, from, posters: show, tilt, share = room === 1 ? 58 : room === 2 && z0 > 5 ? 100 + ((abs(u) * 37) % 45) : 0, mold = 0.178 }, fine) {
  const stone = wide === 1.5 ? 0.178 : mold !== 0.178 ? mold : 0.195, half = wide / 2 - stone, low = z0 + (wide === 1.5 || mold !== 0.178 ? 0.012 : 0.19), high = z1 - stone, F = out(F0, -0.2), rim = 0.034, stile = 0.05, bar = 0.026, mid = 0.062;
  const lines = rows.length > 1 ? [[z1 - 1, high], [low, z1 - 1.194]] : [[low, high]], left = from ?? u - 2.5, top = z1 + 0.35;
  // What is behind the glass. The numbers say where in the room each corner is, and the picture's number which room it is.
  const behind = roomLook(room, u - left, share, abs(u) * 13 + z0 * 29);
  const glass = (a, b, z2, z3, d, lean = 0) => w.quad(behind, F(a, z2, d), F(b, z2, d), F(b, z3, d - lean), F(a, z3, d - lean), { uv: [[a, z2], [b, z2], [b, z3], [a, z3]].map(([x, z]) => [max(0, x - left), max(0, top - z)]), raw: true });
  if (rows.length > 1) { const z = lines[1][1]; w.block(SASH, F, u - half, u + half, z, z + 0.194, -0.05, 0.004, { skip: "lr", bevel: 0.003 }); if (fine) { w.block(SASH, F, u - half, u + half, z + 0.15, z + 0.178, 0.004, 0.032, { skip: "", bevel: 0.006 }); w.block(SASH, F, u - half, u + half, z + 0.03, z + 0.05, 0.004, 0.016, { bevel: 0.004 }); } }
  // The outer frame.
  for (const [a, b, c, d] of [[u - half, u - half + rim, low, high], [u + half - rim, u + half, low, high]]) w.block(SASH, F, a, b, c, d, -0.05, 0, { skip: "tb", bevel: fine ? 0.004 : 0 });
  w.block(SASH, F, u - half + rim, u + half - rim, high - rim, high, -0.05, 0, { skip: "lrt", bevel: fine ? 0.004 : 0 });
  lines.forEach(([z2, z3], part) => {
    const t0 = z2 + (part === lines.length - 1 ? 0.07 : 0.012), t1 = z3 - (part === 0 ? rim : 0.012), d = -0.012, count = rows.length > 1 ? rows[part] : rows[0];
    for (const side of [-1, 1]) {
      const [a, b] = side < 0 ? [u - half + rim, u - 0.006] : [u + 0.006, u + half - rim], open = tilt && side < 0 ? 0.16 : 0, G = open ? (x, z, e = 0) => F(x, z, e - (open * (z - t0)) / (t1 - t0)) : F, [sl, sr] = side < 0 ? [stile, mid] : [mid, stile], bevel = fine ? 0.006 : 0;
      w.block(SASH, G, a, a + sl, t0, t1, -0.05, d, { bevel, skip: "l" }); w.block(SASH, G, b - sr, b, t0, t1, -0.05, d, { bevel, skip: "r" });
      w.block(SASH, G, a + sl - bevel, b - sr + bevel, t0, t0 + 0.07, -0.05, d, { bevel, skip: "lr" }); w.block(SASH, G, a + sl - bevel, b - sr + bevel, t1 - 0.045, t1, -0.05, d, { bevel, skip: "lr" });
      const [p, q, r, s] = [a + sl, b - sr, t0 + 0.07, t1 - 0.045];
      if (open) { w.quad(DARK, F(a, t0, -0.17), F(b, t0, -0.17), F(b, t1, -0.17), F(a, t1, -0.17)); w.quad(PANE, G(p, r, d - 0.02), G(q, r, d - 0.02), G(q, s, d - 0.02), G(p, s, d - 0.02)); } else glass(p, q, r, s, d - 0.022);
      const thin = (a0, a1, c0, c1, skip) => (fine ? w.block(SASH, G, a0, a1, c0, c1, d - 0.022, d - 0.001, { bevel: 0.007, skip }) : w.quad(SASH, G(a0, c0, d - 0.004), G(a1, c0, d - 0.004), G(a1, c1, d - 0.004), G(a0, c1, d - 0.004)));
      for (let i = 1; i < columns; i++) { const x = p + ((q - p) * i) / columns; thin(x - bar / 2, x + bar / 2, r, s, "bt"); }
      for (let j = 1; j < count; j++) { const z = r + ((s - r) * j) / count; thin(p, q, z - bar / 2, z + bar / 2, "lr"); }
      // Covers and notices stand behind the lowest panes.
      if (show && fine && part === lines.length - 1) for (let i = 0; i < columns; i++) { const x = p + ((q - p) * (i + 0.5)) / columns, n = (round(u * 7) + i + (side > 0 ? 2 : 0)) % 4, wide2 = 0.078, tall = 0.108; w.quad(pic(P.poster, "#ffffff", "#8fa0a0", ROUGH), F(x - wide2, r + 0.012, d - 0.0195), F(x + wide2, r + 0.012, d - 0.0195), F(x + wide2, r + 0.012 + tall * 2, d - 0.0195), F(x - wide2, r + 0.012 + tall * 2, d - 0.0195), { uv: [[n, 1], [n + 0.96, 1], [n + 0.96, 0], [n, 0]].map(([e, f]) => [0.004 + e / 4, 1e-3 + f * 0.998]) }); }
    }
    if (!fine) return;
    // The strip that covers the gap between the casements, and the hinges.
    w.block(SASH, F, u - 0.02, u + 0.02, t0, t1, d, 0.006, { bevel: 0.008, skip: "tb" });
    for (const side of [-1, 1]) for (const z of [t0 + 0.12, t1 - 0.12]) w.tube(RIM, [F(u + side * (half - rim), z - 0.035, 0.004), F(u + side * (half - rim), z + 0.035, 0.004)], 0.008, { sides: 6 });
  });
  // The board at the bottom that throws rain off the frame.
  if (fine) w.soft(50, () => w.band(SASH, F, [[u - half + 0.012, low + 0.085], [u + half - 0.012, low + 0.085]], [[0, 0], [0.004, 0.012], [0.02, 0.03], [0.045, 0.042], [0.06, 0.042], [0.062, 0.02], [0.062, 0.004], [0.085, 0.004]].map(([o, d]) => [o, d])));
  else w.quad(SASH, F(u - half, low, 0.01), F(u + half, low, 0.01), F(u + half, low + 0.09, 0), F(u - half, low + 0.09, 0));
  if (fine && z0 > 5 && F0 === EAST) for (let i = 0; i < 26; i++) { const x = u - half + 0.03 + (i * (2 * half - 0.06)) / 25, a = F(x, low - 0.005, 0.1), b = F(x + (i % 3 - 1) * 0.02, low + 0.1, 0.09 + (i % 2) * 0.05), e = plus(a, [0, 0.0022, 0]); w.tri(IRON, a, e, b); }
}
/** The profile of the main cornice, from the wall outward: how far out, and how high. */
const CORNICE = [[0, 7.47], [0.05, 7.47], [0.05, 7.545], [0.075, 7.56], [0.1, 7.57], [0.1, 7.66], [0.13, 7.69], [0.18, 7.72], [0.235, 7.76], [0.27, 7.81], [0.28, 7.835], [0.35, 7.835], [0.35, 7.93], [0.375, 7.945], [0.4, 7.985], [0.4, 8.0], [0, 8.05]];
function cornices(w, fine) {
  const profile = fine ? CORNICE : CORNICE.filter((_, i) => [0, 2, 5, 8, 11, 12, 14, 16].includes(i));
  // It turns the corner of the gable and ends there.
  w.ledge(OCHRE, [[-0.02, 0], [XE, 0], [XE, 0.58]], profile); w.ledge(OCHRE, [[XE, YE - 0.55], [XE, YE], [-0.02, YW]], profile.map(([o, z]) => [o * 0.94, z - 0.07]));
  // Joints between its stones, about every 1.3 m.
  if (fine) for (let x = 1.25; x < XE; x += 1.31) for (const [a, b] of [[11, 12], [4, 5]]) w.quad(JOINT, [x, -CORNICE[a][0] - 0.0015, CORNICE[a][1]], [x + 0.006, -CORNICE[a][0] - 0.0015, CORNICE[a][1]], [x + 0.006, -CORNICE[b][0] - 0.0015, CORNICE[b][1]], [x, -CORNICE[b][0] - 0.0015, CORNICE[b][1]]);
  // Along the edges of both gables. The line runs up one side, across under the hip and down the other.
  const rake = [[0, 0], [0, 0.2], [0.05, 0.2], [0.06, 0.17], [0.13, 0.15], [0.17, 0.11], [0.19, 0.09], [0.27, 0.075], [0.29, 0.05], [0.35, 0.05], [0.36, 0]], line = (end, y0, y1) => { const under = (l, y) => [y, heightOf(l, y) - 0.07]; return [under(FRONT, y0), under(FRONT, 0.55), [FRONT[1][0], FRONT[1][1] - 0.07], [end.y0 + 0.05, end.z - 0.05], [end.y1 - 0.05, end.z - 0.05], [BACK[1][0], BACK[1][1] - 0.07], under(BACK, y1)]; };
  w.band(OCHRE, EAST, line(ends.east, -0.4, 13.08), rake);
  w.band(BROWN, WEST, line(ends.west, -0.4, 13.05).map(([y, z]) => [-y, z]).reverse(), rake.map(([o, d]) => [o, d * 0.8]));
  // A dark strip of metal closes the tiles on the west side.
  w.band(PATINA, WEST, line(ends.west, -0.45, 13.1).map(([y, z]) => [-y, z + 0.1]).reverse(), [[0.05, 0], [0.05, 0.19], [0.1, 0.19], [0.1, 0.16]]);
  // The round opening in the gable, with its grille.
  const ring = arc(6.336, 11.334, 0.525, 360, 0, fine ? 36 : 16).slice(1);
  w.soft(30, () => w.band(OCHRE, EAST, ring, [[0, 0], [0, 0.03], [0.17, 0.03], [0.185, 0.015], [0.185, -0.28]], { closed: true }));
  w.face(DARK, EAST, arc(6.336, 11.334, 0.36, 0, 360, 16).slice(1), -0.28);
  if (fine) { for (let i = -3; i <= 3; i++) { const h = sqrt(0.34 ** 2 - (i * 0.09) ** 2); w.tube(IRON, [EAST(6.336 + i * 0.09, 11.334 - h, -0.14), EAST(6.336 + i * 0.09, 11.334 + h, -0.14)], 0.007, { sides: 5, caps: false }); } for (const z of [-0.11, 0.11]) w.tube(IRON, [EAST(6.336 - 0.33, 11.334 + z, -0.13), EAST(6.336 + 0.33, 11.334 + z, -0.13)], 0.007, { sides: 5, caps: false }); }
}

/** Gutters on brackets, and the pipes that lead the rain down. */
function gutters(w, fine) {
  const n = fine ? 8 : 4, half = (a, b, r = 0.078) => w.soft(40, () => { const d = unit([b[0] - a[0], b[1] - a[1]]), side = [d[1], -d[0]], at = (p, t) => { const g = PI + t * PI; return [p[0] + side[0] * r * cos(g), p[1] + side[1] * r * cos(g), p[2] + r * sin(g)]; }; for (let i = 0; i < n; i++) w.quad(PATINA, at(a, i / n), at(b, i / n), at(b, (i + 1) / n), at(a, (i + 1) / n)); for (const [p, back] of [[a, 0], [b, 1]]) for (let i = 1; i < n; i++) { const t = [p, at(p, i / n), at(p, (i + 1) / n)]; w.tri(PATINA, ...(back ? t : [t[0], t[2], t[1]])); } });
  const south = [[-0.22, -0.575, 8.02], [XE + 0.2, -0.575, 7.98]], north = [[XE + 0.2, 13.25, 7.92], [-0.22, 13.25, 7.95]];
  half(...south); half(...north);
  for (const [k, e] of Object.entries(ends)) half(...(k === "east" ? [[e.x + 0.08, e.y0 - 0.05, e.z + 0.02], [e.x + 0.08, e.y1 + 0.05, e.z]] : [[e.x - 0.08, e.y1 + 0.05, e.z], [e.x - 0.08, e.y0 - 0.05, e.z + 0.02]]));
  if (fine) for (let x = 0.4; x < XE; x += 0.92) for (const [y, z, k] of [[-0.575, 8, 1], [13.25, 7.93, -1]]) w.tube(PATINA, arc(0, 0, 0.083, k > 0 ? 170 : 10, k > 0 ? 360 : -180, 7).map(([a, b]) => [x, y + a, z + b]), 0.008, { sides: 4, caps: false });
  /** A pipe from the gutter to the wall, down to the plinth and around its edge. */
  const pipe = (F, u, d0, z, low, lean = 0) => {
    const s = fine ? 10 : 6, line = curve([[u + lean, z - 0.05, d0], [u + lean, z - 0.2, d0], [u, z - 0.72, 0.1], [u, z - 0.95, 0.1]], fine ? 4 : 1), foot = [[u, 1.32, 0.1], [u, 1.18, 0.13], [u, 1.06, 0.15], [u, low, 0.15]];
    w.tube(PATINA, [...line, ...foot].map((p) => F(...p)), 0.05, { sides: s });
    if (!fine) return;
    for (const t of [z - 0.93, 5.2, 3.3]) w.tube(PATINA, [F(u, t, 0.1), F(u, t + 0.07, 0.1)], 0.056, { sides: s });
    w.tube(PATINA, [F(u, 1.0, 0.15), F(u, 0.7, 0.15), F(u, low, 0.15)], 0.06, { sides: s });
    for (const t of [6.4, 4.4, 2.4]) { w.tube(IRON, [F(u, t, 0.1), F(u, t + 0.035, 0.1)], 0.057, { sides: s }); w.tube(IRON, [F(u, t + 0.017, 0.05), F(u, t + 0.017, 0)], 0.008, { sides: 5 }); }
  };
  pipe(SOUTH, 0.55, 0.56, 8, 0.3, 0.3); pipe(SOUTH, 15.1, 0.56, 7.98, 0.25, -0.1); pipe(SOUTH, XE - 0.17, 0.56, 7.96, -0.05, 0.1);
  pipe(NORTH, 3.1, 0.6, 7.9, 0.2); pipe(NORTH, 10.55, 0.6, 7.9, 0.5); pipe(NORTH, 23, 0.6, 7.92, 0.3);
  // The gutters of the hips end in bent pipes that empty onto the back of the roof.
  for (const e of Object.values(ends)) { const x = e.x + e.way * 0.08, y = e.y1, s = -e.way; w.tube(PATINA, curve([[x, y - 0.1, e.z - 0.04], [x, y + 0.1, e.z - 0.2], [x + s * 0.05, y + 0.42, e.z - 0.36], [x + s * 0.3, y + 0.5, roofZ(y + 0.5) + 0.12]], fine ? 4 : 2), 0.055, { sides: fine ? 9 : 5 }); }
}

/** The faces of the roof: `at(u, v, h)` is a spot `u` along the eaves, `v` up the slope and `h` above it, and `shown` says how far a spot is inside its edges. */
function slopes() {
  const list = [], along = (line, way) => {
    const runs = line.slice(1).map((b, i) => { const a = line[i], l = hypot(b[0] - a[0], b[1] - a[1]); return { a, l, t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; }), [first, second] = runs, n = runs.map(({ t }) => [-abs(t[1]) * way, abs(t[0])]);
    // The bend over the eaves is soft.
    const spot = (v) => { const k = max(0, min(1, (v - first.l + 0.45) / 0.9)), r = v < first.l ? first : second, d = v < first.l ? v : v - first.l; return { p: [r.a[0] + r.t[0] * d, r.a[1] + r.t[1] * d + 0.045 * k * (1 - k) * 4], n: unit([n[0][0] * (1 - k) + n[1][0] * k, n[0][1] * (1 - k) + n[1][1] * k]) }; };
    return { long: first.l + second.l, spot };
  };
  const between = (x) => min(hipZ(ends.east, x), hipZ(ends.west, x));
  for (const [line, way] of [[FRONT, 1], [BACK, -1]]) { const { long, spot } = along(line, way); list.push({ long, from: way > 0 ? -0.2 : -XE - 0.17, to: way > 0 ? XE + 0.17 : 0.2, u: [way, 0, 0], at: (u, v, h) => { const { p, n } = spot(v); return [way * u, p[0] + n[0] * h, p[1] + n[1] * h]; }, up: (v) => { const { n } = spot(v); return [0, n[0], n[1]]; }, shown: [(p) => between(p[0]) - roofZ(way > 0 ? min(p[1], RIDGE[0]) : max(p[1], RIDGE[0]))] }); }
  for (const e of Object.values(ends)) { const l = hypot(1, e.rise), long = (abs(e.x - e.top) * l), n = [e.rise / l, 1 / l]; list.push({ long, from: e.way > 0 ? e.y0 : -e.y1, to: e.way > 0 ? e.y1 : -e.y0, u: [0, e.way, 0], at: (u, v, h) => [e.x + e.way * (-v / l + n[0] * h), e.way * u, e.z + (v * e.rise) / l + n[1] * h], up: () => [e.way * n[0], 0, n[1]], shown: [(p) => roofZ(p[1]) - hipZ(e, p[0])] }); }
  return list;
}
/** One clay pantile across, from its roll to its trough: how far, how high, and how steep it is there. */
const TILE = 0.208, ROW = 0.3236, WAVE = [[0, 0.03], [0.14, 0.047], [0.29, 0.032], [0.45, 0.009], [0.68, 0], [1, 0.03]];
const tilt = WAVE.map((_, i) => { const n = WAVE.length - 1, a = i ? WAVE[i - 1] : [WAVE[n - 1][0] - 1, WAVE[n - 1][1]], b = i < n ? WAVE[i + 1] : [WAVE[1][0] + 1, WAVE[1][1]]; return (b[1] - a[1]) / ((b[0] - a[0]) * TILE); });
function tiles(w, chance) {
  for (const face of slopes()) {
    const rowsUp = ceil(face.long / ROW), across = ceil((face.to - face.from) / TILE), wide = (face.to - face.from) / across;
    for (let r = 0; r < rowsUp; r++) for (let c = 0; c < across; c++) {
      const v0 = r * ROW, v1 = min(face.long, v0 + ROW + 0.035), u = face.from + c * wide, off = (chance() - 0.5) * 0.006, turn = (chance() - 0.5) * 0.006, aged = chance() < 0.07 + 0.1 * (r / rowsUp) + 0.4 * max(0, (r - rowsUp + 4) / 4), list = aged ? OLD : CLAY, tone = [ROUGH, list[floor(chance() * list.length)]];
      const corner = ([x, h], i, v, lift) => { const s = face.up(v); return { p: face.at(u + x * wide, v, h + lift + off + turn * x), n: unit([0, 1, 2].map((j) => s[j] - face.u[j] * tilt[i])) }; };
      const low = WAVE.map((q, i) => corner(q, i, v0, 0.034)), high = WAVE.map((q, i) => corner(q, i, v1, 0)), all = [...low, ...high], worth = all.map(({ p }) => min(...face.shown.map((f) => f(p))));
      if (max(...worth) < -0.05) continue;
      const whole = min(...worth) >= -0.05;
      for (let i = 0; i + 1 < WAVE.length; i++) {
        let ring = [low[i], low[i + 1], high[i + 1], high[i]];
        if (!whole) for (const f of face.shown) ring = trim(ring, (p) => f(p) + 0.05);
        for (let k = 1; k + 1 < ring.length; k++) w.tri(tone, ring[0].p, ring[k].p, ring[k + 1].p, { n: [ring[0].n, ring[k].n, ring[k + 1].n] });
      }
      // The front edge of the lowest rows shows how thick a tile is.
      if (r < 2 && whole) for (let i = 0; i + 1 < WAVE.length; i++) { const [a, b] = [WAVE[i], WAVE[i + 1]].map(([x, h]) => face.at(u + x * wide, v0 + 0.002, h + 0.034 + off + turn * x - 0.016)); w.quad([ROUGH, OLD[2]], a, b, low[i + 1].p, low[i].p); }
    }
    under(w, face);
  }
}
/** A dark surface under the tiles, so that no light shines through their gaps. */
function under(w, face, h = -0.03) { const n = 14; for (let r = 0; r < n; r++) { const [v0, v1] = [r / n, (r + 1) / n].map((t) => t * face.long); let ring = [[face.from + 0.05, v0], [face.to - 0.05, v0], [face.to - 0.05, v1], [face.from + 0.05, v1]].map(([u, v]) => ({ p: face.at(u, v, h) })); for (const f of face.shown) ring = trim(ring, f); for (let k = 1; k + 1 < ring.length; k++) w.tri([ROUGH, "#4a3029"], ring[0].p, ring[k].p, ring[k + 1].p); } }
/** The roof for phones: a strip for each row, with a picture of its tiles. */
function rows(w) {
  const look = pic(P.tiles, "#ffffff", "#b2583f", ROUGH);
  for (const face of slopes()) for (let r = 0, n = ceil(face.long / ROW); r < n; r++) {
    const v0 = r * ROW, v1 = min(face.long, v0 + ROW + 0.02), middle = (face.from + face.to) / 2, parts = face.to - face.from > 20 ? [[face.from, middle], [middle, face.to]] : [[face.from, face.to]];
    for (const [a, b] of parts) for (const [p, q, f0, f1] of [[v0, v1, 0.06, 0.02], [v0, v0 + 0.001, 0.01, 0.06]]) {
      const lip = q - p < 0.01, uv = (u, v) => [(u - a) / TILE / 8 + 1e-3, lip ? 0.49 : (r % 2) / 2 + 0.499 - ((v - p) / (q - p)) * 0.498];
      let ring = [[a, p, f0], [b, p, f0], [b, q, f1], [a, q, f1]].map(([u, v, h]) => ({ p: face.at(u, v, h), uv: uv(u, v) }));
      for (const f of face.shown) ring = trim(ring, f);
      for (let k = 1; k + 1 < ring.length; k++) w.tri(look, ring[0].p, ring[k].p, ring[k + 1].p, { uv: [ring[0].uv, ring[k].uv, ring[k + 1].uv] });
    }
  }
}

/** Round tiles in mortar on the ridge and the four hips. */
function caps(w, fine, pick) {
  const { east, west } = ends, up = (x, y, z) => [x, y, z + 0.03], run = (a, b, r = 0.115) => {
    const l = hypot(...b.map((v, i) => v - a[i])), n = fine ? round(l / 0.36) : 3, d = unit(b.map((v, i) => v - a[i])), side = unit([d[1], -d[0], 0]), top = unit([side[1] * d[2] - side[2] * d[1], side[2] * d[0] - side[0] * d[2], side[0] * d[1] - side[1] * d[0]]), k = fine ? 7 : 4;
    const at = (t, s, h) => { const g = -0.15 * PI + (s / k) * 1.3 * PI; return a.map((v, i) => v + (b[i] - v) * t + side[i] * h * cos(g) + top[i] * h * sin(g)); };
    for (let i = 0; i < n; i++) { const look = [ROUGH, pick(OLD)], t0 = i / n, t1 = (i + 1) / n + (i < n - 1 ? 0.05 / l : 0); w.soft(50, () => { for (let s = 0; s < k; s++) w.quad(look, at(t0, s, r + 0.014), at(t0, s + 1, r + 0.014), at(t1, s + 1, r - 0.004), at(t1, s, r - 0.004)); }); if (fine) for (let s = 0; s < k; s++) w.quad(MORTAR, at(t0, s, r - 0.02), at(t0, s + 1, r - 0.02), at(t0, s + 1, r + 0.014), at(t0, s, r + 0.014)); }
    // The mortar that they lie in shows on both sides.
    for (const s of [-1, 1]) { const e = (t, o, h) => a.map((v, i) => v + (b[i] - v) * t + side[i] * s * o + top[i] * h), q = [e(0, r + 0.016, -0.03), e(1, r + 0.016, -0.03), e(1, r - 0.012, 0.03), e(0, r - 0.012, 0.03)]; w.quad(MORTAR, ...(s > 0 ? q : [q[1], q[0], q[3], q[2]])); }
  };
  const [e, o] = [up(east.top, ...RIDGE), up(west.top, ...RIDGE)];
  run(o, e, 0.125);
  for (const [end, tip] of [[east, e], [west, o]]) for (const y of [end.y0, end.y1]) run(up(end.x, y, end.z), tip);
  if (!fine) return;
  // Lightning rods, their wires along the ridge, and the rods that hold them.
  const wire = [...steps(20).map((t) => plus(mix(o, e, t), [0, 0, 0.2]))];
  w.tube(IRON, wire, 0.005, { sides: 4, caps: false });
  for (const p of wire.filter((_, i) => i % 2)) w.tube(IRON, [plus(p, [0, 0, -0.09]), p], 0.005, { sides: 4, caps: false });
  for (const p of [e, o]) w.tube(IRON, [plus(p, [0, 0, 0.05]), plus(p, [0, 0, 0.75])], [0.008, 0.004], { sides: 5 });
  for (const end of [east, west]) w.tube(IRON, [plus(end === east ? e : o, [0, 0, 0.2]), [end.x, end.y0, end.z + 0.2], ...steps(9).slice(1).map((t) => { const y = end.y0 + (-0.45 - end.y0) * t; return [end.x - end.way * 0.1, y, roofZ(y) + 0.13]; })], 0.005, { sides: 4, caps: false });
}

/** Grilles that hold the snow, roof windows, and the chimney. */
function extras(w, fine) {
  const faces = slopes(), guard = (face, u0, u1, v) => {
    const n = round((u1 - u0) / 0.92);
    for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; w.tube(IRON, [face.at(u, v + 0.42, 0.06), face.at(u, v, 0.05), plus(face.at(u, v, 0.05), [0, 0, 0.23])], 0.011, { sides: 4, caps: false }); }
    for (const h of [0.04, 0.13, 0.23]) w.tube(IRON, [plus(face.at(u0, v, 0.05), [0, 0, h]), plus(face.at(u1, v, 0.05), [0, 0, h])], 0.008, { sides: 4, caps: false });
    for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => plus(face.at(u0 + ((u1 - u0) * k) / n, v, 0.05), [0, 0, 0.04])); w.quad(pic(P.lattice, "#22241f", "#7d5a4d", ROUGH), a, b, plus(b, [0, 0, 0.19]), plus(a, [0, 0, 0.19]), { uv: [[0, 0.998], [2, 0.998], [2, 0.002], [0, 0.002]] }); }
  };
  if (fine) { const [s, n, e, o] = faces; guard(s, 0, XE, 0.62); guard(n, -XE, 0, 0.62); guard(e, ends.east.y0 + 0.35, ends.east.y1 - 0.35, 0.2); guard(o, -ends.west.y1 + 0.35, -ends.west.y0 - 0.35, 0.2); }
  for (const [k, u, v, wide, tall] of [[0, 9.8, 1.95, 0.47, 0.56], [0, 20.1, 1.95, 0.47, 0.56], [1, -24.5, 2.1, 0.47, 0.56], [1, -13.2, 2.1, 0.47, 0.56]]) {
    const f = faces[k], at = (a, b, h) => f.at(u + a, v + b, h), q = (look, a0, a1, b0, b1, h) => w.quad(look, at(a0, b0, h), at(a1, b0, h), at(a1, b1, h), at(a0, b1, h)), e = wide / 2;
    q(LEAD, -e - 0.12, e + 0.12, -0.16, tall + 0.1, 0.07); for (const [a0, a1, b0, b1] of [[-e, e, 0, 0.05], [-e, e, tall - 0.05, tall], [-e, -e + 0.05, 0, tall], [e - 0.05, e, 0, tall]]) q(PATINA, a0, a1, b0, b1, 0.13);
    for (const [a, b, c, d] of [[-e, 0, e, 0], [e, 0, e, tall], [e, tall, -e, tall], [-e, tall, -e, 0]]) w.quad(PATINA, at(a, b, 0.05), at(c, d, 0.05), at(c, d, 0.13), at(a, b, 0.13));
    q([GLASS, "#8fa3ad"], -e + 0.05, e - 0.05, 0.05, tall - 0.05, 0.12);
  }
  const [x, y] = [8, 7.55];
  w.box([SLATE, "#54544f"], [x, y], [0.95, 0.62], 14, 16.62); w.box([ROUGH, "#6d6a64"], [x, y], [1.07, 0.74], 16.62, 16.7, { base: true }); w.box(LEAD, [x, y], [1.15, 0.82], 14.55, 14.7);
}

/** One of the two bays on the front: rusticated corners, a tall window over a white panel, and a gable of its own. */
function porch(w, { x, roof, half, top }, fine, pick) {
  const F = wall([x, -OUT], [1, 0], [0, -1]), L = wall([x - BAY, 0], [0, -1], [-1, 0]), R = wall([x + BAY, -OUT], [0, 1], [1, 0]), low = groundAt(x, -1.1) - 0.05, under = 4.22, wide = 1.76, floor0 = PLINTH;
  const hole = [-0.62, 0.62, 0.29, 0.65].map((v) => v);
  courses(w, F, -BAY - 0.05, BAY + 0.05, low, pick, fine, { gaps: [hole] }); cellar(w, F, hole, fine, true);
  courses(w, L, 0, OUT + 0.05, low, pick, fine); courses(w, R, -0.05, OUT, low, pick, fine);
  // White walls between the corners.
  w.face(WHITE, F, [[-BAY + 0.36, floor0], [-wide / 2 + 0.05, floor0], [-wide / 2 + 0.05, 4.1], [wide / 2 - 0.05, 4.1], [wide / 2 - 0.05, floor0], [BAY - 0.36, floor0], [BAY - 0.36, under], [-BAY + 0.36, under]], 0, PLASTER);
  w.face(WHITE, L, [[0, floor0], [OUT - 0.36, floor0], [OUT - 0.36, under], [0, under]], 0, PLASTER); w.face(WHITE, R, [[0.36, floor0], [OUT, floor0], [OUT, under], [0.36, under]], 0, PLASTER);
  // Corner stones with deep joints.
  for (let i = 0; i < 7; i++) {
    const z1 = under - i * 0.4614, z0 = max(floor0, z1 - 0.4614), look = pick(BLOCKS), b = fine ? 0.017 : 0;
    for (const [G, a0, a1, skip] of [[F, -BAY - 0.02, -BAY + 0.39, "l"], [F, BAY - 0.39, BAY + 0.02, "r"], [L, OUT - 0.39, OUT + 0.02, "r"], [R, -0.02, 0.39, "l"]]) w.block(look, G, a0, a1, z0, z1, 0, 0.02, { bevel: b, size: 0.8, skip: `${skip}tb` });
  }
  const own = { u: 0, z0: 1.77, z1: 4.16, wide, rows: [2, 3], room: 2, from: -2.4, stop: 0.3, share: 150 + x };
  surround(w, F, own, fine, { foot: floor0, sill: false }); pane(w, F, { ...own, mold: 0.1781 }, fine);
  w.block(fine ? TOOLED : OCHRE, F, -0.702, 0.702, 1.6, 1.775, -0.2, 0.03, { bevel: fine ? 0.008 : 0, skip: "lr", size: 0.4 });
  w.face(WHITE, F, [[-0.702, floor0], [0.702, floor0], [0.702, 1.6], [-0.702, 1.6]], -0.12, PLASTER);
  // The cornice around it, broken forward over the corners, and the one that climbs along the gable.
  const around = [[x - BAY, 0], [x - BAY, -OUT], [x + BAY, -OUT], [x + BAY, 0]], small = [[0, 4.2], [0.035, 4.2], [0.035, 4.245], [0.05, 4.26], [0.085, 4.275], [0.1, 4.3], [0.1, 4.345], [0.12, 4.36], [0.12, 4.385], [0, 4.41]];
  w.ledge(OCHRE, around, small, { caps: false });
  const slope = (top - 4.6) / half, foot = 4.6, D = half - BAY, S = steps(5).map((t) => [D - 0.03 - 0.1 * t - 0.022 * sin(2 * PI * t), -0.035 - 0.125 * t]);
  const rake = [[0, -0.38], [max(0, D - 0.265), -0.34], ...(fine ? [[max(0, D - 0.235), -0.29], [max(0, D - 0.19), -0.25]] : []), [D - 0.15, -0.225], [D - 0.15, -0.175], [D - 0.13, -0.175], ...(fine ? S.toReversed() : [S.at(-1), S[0]]), [D, -0.03], [D, 0]], dark = hollowsOf(rake, -1);
  w.face(WHITE, F, [[-BAY + 0.02, 4.38], [BAY - 0.02, 4.38], [0, 4.38 + (BAY - 0.02) * slope * 1.02]], 0.004, PLASTER);
  // One molding climbs along the gable and lies level under the eaves on both sides. The two meet at the corners, and the level cornice cuts off what is below it.
  w.above(4.39, () => rake.slice(1).forEach((q, i) => {
    const end = (k) => ([o, z]) => F(k * (BAY + o), foot + z, o), ridge = ([o, z]) => F(0, foot + z + slope * (BAY + o), o), back = (k) => ([o, z]) => F(k * (BAY + o), foot + z, -OUT), p = rake[i], [d0, d1] = dark[i];
    for (const [from, to] of [[back(-1), end(-1)], [end(-1), ridge], [ridge, end(1)], [end(1), back(1)]]) w.quad(OCHRE, from(p), to(p), to(q), from(q), { dark: [d0, d0, d1, d1] });
  }));
  // Sheets of metal with raised seams and a turned edge.
  for (const k of [-1, 1]) {
    const at = (a, d, h = 0) => F(k * a, top + 0.03 - a * slope + h, d), n = fine ? 3 : 1, quad = (look, a, b, c, d) => (k > 0 ? w.quad(look, a, b, c, d) : w.quad(look, b, a, d, c));
    quad(roof, at(0, 0.31), at(half + 0.06, 0.31), at(half + 0.06, -OUT), at(0, -OUT)); quad(roof, at(0, 0.312, -0.05), at(half + 0.06, 0.312, -0.05), at(half + 0.06, 0.312), at(0, 0.312));
    if (fine) for (let i = 0; i <= n; i++) { const d = 0.3 - (i * (OUT + 0.28)) / n; for (const e of [-0.008, 0.008]) quad(roof, at(0, d + e, 0), at(half + 0.06, d + e, 0), at(half + 0.06, d + e, 0.028), at(0, d + e, 0.028)); quad(roof, at(0, d + 0.008, 0.028), at(half + 0.06, d + 0.008, 0.028), at(half + 0.06, d - 0.008, 0.028), at(0, d - 0.008, 0.028)); }
  }
  if (fine) { w.tube(roof, [F(0, top + 0.05, 0.31), F(0, top + 0.05, -OUT)], 0.022, { sides: 6 }); w.quad(LEAD, ...[[-half, foot + 0.06], [half, foot + 0.06]].map(([a, z]) => [x + a, -0.012, z]), [x, -0.012, top + 0.17], [x, -0.012, top + 0.17]); }
}

/** The way in: painted stone with its words, a fanlight like a sun, and two carved doors behind iron bars. */
function portal(w, fine) {
  const { u, z0, z1, wide } = DOOR, F = EAST, [a, b] = [u - wide / 2, u + wide / 2], deep = -0.3, face = 0.2, open = b - a - 2 * face;
  const jamb = [[0, 0], [0, 0.03], [face, 0.03]], inner = [[face, 0.03], [face + 0.012, 0.015], [face + 0.03, deep]];
  // The sides, and over them the stone with the words.
  for (const [p, q] of [[[a, z0], [a, z1 - face]], [[b, z1 - face], [b, z0]]]) w.band(fine ? TOOLED : OCHRE, F, [p, q], jamb, { size: 0.4 });
  w.band(OCHRE, F, [[a, z0], [a, z1], [b, z1], [b, z0]], inner);
  w.sign(pic(P.words, "#eeb84b", "#dba63e"), F, a, b, z1 - 0.2551, z1, 0.03); for (const [p, q, z] of [[a, a, 0]]) w.quad(OCHRE, F(p, z1, 0), F(p, z1, 0.03), F(b, z1, 0.03), F(q, z1, 0));
  w.quad(OCHRE, F(b, z1 - 0.26, 0.03), F(b, z1 - 0.26, 0), F(b, z1, 0), F(b, z1, 0.03)); w.quad(OCHRE, F(a, z1 - 0.26, 0), F(a, z1 - 0.26, 0.03), F(a, z1, 0.03), F(a, z1, 0));
  w.quad(OCHRE, F(a + face, z1 - 0.2551, 0.03), F(a + face, z1 - face, 0.0295), F(b - face, z1 - face, 0.0295), F(b - face, z1 - 0.2551, 0.03));
  // At its feet the paint has gone and the stone is crumbling, more on the left than on the right.
  if (fine) for (const [p, k, h0, h1] of [[a, 1, 0.79, 1.42], [b, -1, 0.95, 1.42]]) {
    const on = pic(P.broken, "#ffffff", "#8c6238", ROUGH), uv = [[0, 1], [0.6, 1], [0.6, 0], [0, 0]].map(([e, f]) => [e, f * 0.998]), in2 = uv.map(([e, f]) => [e ? 0.998 : 0.6, f]), q = (x0, d0, x1, d1, t) => { const four = [F(p + k * x0, h0, d0), F(p + k * x1, h0, d1), F(p + k * x1, h1, d1), F(p + k * x0, h1, d0)]; w.quad(on, ...(k > 0 ? four : [four[1], four[0], four[3], four[2]]), { uv: k > 0 ? t : [t[1], t[0], t[3], t[2]] }); };
    q(0.004, 0.036, face, 0.036, uv); q(face - 0.004, 0.034, face + 0.026, deep + 0.03, in2);
  }
  const D = out(F, deep), [l, r] = [u - open / 2 + 0.03, u + open / 2 - 0.03], m = (l + r) / 2;
  // The frame around the fanlight, and the beam over the doors.
  const [f0, f1] = [3.52, 4.1];
  w.band(OAK, D, [[l - 0.05, z0], [l - 0.05, f1 + 0.07], [r + 0.05, f1 + 0.07], [r + 0.05, z0]], [[0, 0.02], [0.05, 0.02], [0.085, 0.02], [0.095, -0.01], [0.095, -0.05]], { size: 0.5 });
  const [x0, x1] = [l + 0.045, r - 0.045];
  w.quad(roomLook(4, 2.4, 0, 77), D(x0, f0, -0.03), D(x1, f0, -0.03), D(x1, f1, -0.03), D(x0, f1, -0.03), { uv: [[1.7, 0.55], [3.1, 0.55], [3.1, 0], [1.7, 0]].map(([p, q]) => [p, q + 0.1]), raw: true });
  sun(w, D, [m, (f0 + f1) / 2 + 0.02], [x0, x1, f0, f1], fine);
  w.band(ALONG, D, [[l - 0.02, 3.5], [r + 0.02, 3.5]], [[-0.02, -0.02], [-0.02, 0.05], [0.01, 0.075], [0.03, 0.08], [0.045, 0.06], [0.06, 0.055], [0.075, 0.035], [0.11, 0.03], [0.115, 0.015], [0.15, 0.012], [0.15, -0.03]], { size: 0.5 });
  if (fine) for (const [p, k] of [[l - 0.02, 1], [r + 0.02, -1]]) { const q = [D(p, 3.52, -0.02), D(p, 3.52, 0.05), D(p, 3.47, 0.08), D(p, 3.42, 0.035), D(p, 3.35, 0.012), D(p, 3.35, -0.03)]; for (let i = 1; i + 1 < q.length; i++) k > 0 ? w.tri(CARVED, q[0], q[i + 1], q[i]) : w.tri(CARVED, q[0], q[i], q[i + 1]); }
  for (const side of [-1, 1]) leaf(w, D, side < 0 ? [l, m - 0.05] : [m + 0.05, r], side, fine);
  // The post between the doors, with a small capital and a foot.
  w.block(OAK, D, m - 0.05, m + 0.05, 0.93, 3.24, -0.02, 0.045, { bevel: 0.006, size: 0.5, skip: "tb" });
  if (fine) for (const e of [-0.024, 0, 0.024]) w.block(CARVED, D, m + e - 0.007, m + e + 0.007, 1.78, 3.14, 0.045, 0.054, { bevel: 0.004 });
  for (const [z2, z3, e, d] of [[3.24, 3.27, 0.06, 0.058], [3.27, 3.33, 0.068, 0.07], [3.33, 3.36, 0.078, 0.082], [1.62, 1.66, 0.062, 0.06], [0.93, 0.97, 0.062, 0.058], [0.775, 0.93, 0.068, 0.066]]) w.block(CARVED, D, m - e, m + e, z2, z3, -0.02, d, { bevel: 0.005 });
  // The threshold.
  w.quad(SLAB[1], F(a + face, z0 + 0.004, 0.03), F(b - face, z0 + 0.004, 0.03), D(r + 0.05, z0 + 0.012, 0), D(l - 0.05, z0 + 0.012, 0), { uv: [[0, 0.99], [0.9, 0.99], [0.9, 0.7], [0, 0.7]] });
}
/** The sun in the fanlight: a wreath of laurel around an oval, and fluted rays that widen toward the frame. */
function sun(w, D, [x, z], [x0, x1, z2, z3], fine) {
  const n = fine ? 18 : 14, rx = 0.165, rz = 0.18, edge = (g) => { const c = cos(g), s = sin(g), t = min(c > 0 ? (x1 - x) / c : c < 0 ? (x0 - x) / c : 1e9, s > 0 ? (z3 - z) / s : s < 0 ? (z2 - z) / s : 1e9); return [x + c * t, z + s * t]; }, on = (g, k = 1) => [x + rx * k * cos(g), z + rz * k * sin(g)];
  for (let i = 0; i < n; i++) {
    const g = ((i + 0.5) / n) * 2 * PI, a = on(g, 1.05), b = edge(g), l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = [-t[1], t[0]], w0 = 0.011, w1 = 0.011 + l * 0.05, at = (p, e, d) => D(p[0] + s[0] * e, p[1] + s[1] * e, d), folds = fine ? [[-1, 0], [-0.75, 0.018], [-0.5, 0.005], [-0.25, 0.024], [0, 0.007], [0.25, 0.024], [0.5, 0.005], [0.75, 0.018], [1, 0]] : [[-1, 0], [0, 0.022], [1, 0]];
    for (let k = 0; k + 1 < folds.length; k++) { const [[e0, d0], [e1, d1]] = [folds[k], folds[k + 1]]; w.quad(CARVED, at(a, e1 * w0, d1), at(a, e0 * w0, d0), at(b, e0 * w1, d0), at(b, e1 * w1, d1)); }
  }
  const ring = steps(fine ? 40 : 18).map((t) => D(...on(t * 2 * PI, 0.98), 0.02)); w.tube(CARVED, ring, fine ? ring.map((_, i) => 0.026 + (i % 2) * 0.005) : 0.028, { sides: fine ? 8 : 5, caps: false });
  if (fine) { w.tube(CARVED, steps(28).map((t) => D(...on(t * 2 * PI, 0.8), 0.014)), 0.009, { sides: 6, caps: false }); w.tube(CARVED, arc(x - 0.045, z + rz + 0.03, 0.036, 0, 300, 9).map((p) => D(...p, 0.026)), 0.011, { sides: 6 }); w.tube(CARVED, arc(x + 0.045, z + rz + 0.03, 0.036, 180, -120, 9).map((p) => D(...p, 0.026)), 0.011, { sides: 6 }); w.tube(CARVED, [D(x, z + rz + 0.02, 0.02), D(x, z + rz + 0.085, 0.03)], [0.022, 0.008], { sides: 7 }); }
}
/** One door: a glass panel behind bars under a pair of scrolls, a rounded rail with the slot for letters, and a panel with a small carved sun. */
function leaf(w, D, [a, b], side, fine) {
  const s = 0.085, [p, q] = [a + s, b - s], d = 0.02, bevel = fine ? 0.006 : 0, o = { bevel, size: 0.5 };
  w.block(OAK, D, a, p, 0.775, 3.35, -0.03, d, { ...o, skip: "tb" }); w.block(OAK, D, q, b, 0.775, 3.35, -0.03, d, { ...o, skip: "tb" });
  w.block(ALONG, D, p, q, 0.775, 0.94, -0.03, d, { ...o, skip: "lrb" }); w.block(ALONG, D, p, q, 3.24, 3.35, -0.03, d, { ...o, skip: "lrt" }); w.block(ALONG, D, p, q, 1.56, 1.8, -0.03, d, { ...o, skip: "lr" });
  w.quad(roomLook(4, 2.4, 0, 77), D(p, 1.8, -0.02), D(q, 1.8, -0.02), D(q, 3.24, -0.02), D(p, 3.24, -0.02), { uv: [[p, 1.8], [q, 1.8], [q, 3.24], [p, 3.24]].map(([x, z]) => [x - DOOR.u + 2.5, 4.2 - z]), raw: true });
  w.block(OAK, D, p, q, 0.94, 1.56, -0.03, -0.012, { size: 0.5, skip: "lrtb" });
  const [cx, cz] = [(p + q) / 2, 1.25], [hx, hz] = [(q - p) / 2 - 0.02, 0.29], n = fine ? 24 : 12, rim = (g) => { const c = cos(g), e = sin(g), t = min(hx / (abs(c) || 1e-9), hz / (abs(e) || 1e-9)); return [cx + c * t, cz + e * t]; };
  for (let i = 0; i < n; i++) { const [g0, g1] = [i, i + 1].map((k) => (k / n) * 2 * PI), m = (g0 + g1) / 2, r0 = 0.05, c = (g, r) => [cx + r * cos(g), cz + r * sin(g)], e = rim(m), tip = [cx + (e[0] - cx) * 0.93, cz + (e[1] - cz) * 0.93], [k0, k1] = [rim(g0), rim(g1)].map(([x, z]) => [cx + (x - cx) * 0.9, cz + (z - cz) * 0.9]); w.tri(CARVED, D(...c(m, r0), 0.004), D(...k0, -0.011), D(...tip, 0.008)); w.tri(CARVED, D(...c(m, r0), 0.004), D(...tip, 0.008), D(...k1, -0.011)); w.tri(DEEP, D(...c(g0, r0), -0.0105), D(...k0, -0.0105), D(...c(m, r0), 0.004)); w.tri(DEEP, D(...c(m, r0), 0.004), D(...k1, -0.0105), D(...c(g1, r0), -0.0105)); }
  if (fine) { w.tube(CARVED, arc(cx, cz, 0.045, 0, 360, 18).map((c) => D(...c, 0)), 0.01, { sides: 6, caps: false }); w.face(CARVED, D, arc(cx, cz, 0.036, 0, 360, 14).slice(1), 0.004); for (const [x0, x1, y0, y1] of [[p, q, 0.94, 0.957], [p, q, 1.543, 1.56], [p, p + 0.016, 0.957, 1.543], [q - 0.016, q, 0.957, 1.543]]) w.block(CARVED, D, x0, x1, y0, y1, -0.012, 0.012, { bevel: 0.006 }); }
  // The rounded rail, its ledge, and the slot.
  w.soft(45, () => w.band(ALONG, D, [[a + 0.03, 1.8], [b - 0.03, 1.8]], [[0, 0.02], [0, 0.05], [0.012, 0.058], [0.03, 0.055], [0.036, 0.04], [0.06, 0.06], [0.1, 0.07], [0.14, 0.062], [0.168, 0.04], [0.175, 0.055], [0.2, 0.052], [0.206, 0.03], [0.21, 0.02]], { size: 0.5 }));
  if (side < 0) { w.block([METAL, "#5f625d"], D, cx - 0.14, cx + 0.12, 1.672, 1.728, 0.05, 0.078, { bevel: 0.006 }); if (fine) w.block([METAL, "#74776f"], D, cx - 0.115, cx + 0.095, 1.685, 1.714, 0.078, 0.084, { bevel: 0.004 }); }
  else { w.block(IRON, D, a + 0.012, a + 0.052, 1.6, 1.84, 0.02, 0.032, { bevel: 0.006 }); w.tube(IRON, curve([D(a + 0.032, 1.75, 0.03), D(a + 0.032, 1.75, 0.085), D(a + 0.08, 1.755, 0.1), D(a + 0.16, 1.742, 0.092)], 4), 0.011, { sides: 7 }); }
  if (!fine) { for (let i = 0; i < 5; i++) { const x = p + 0.04 + ((q - p - 0.08) * i) / 4; w.quad(IRON, D(x - 0.008, 1.82, 0.05), D(x + 0.008, 1.82, 0.05), D(x + 0.008, 3.18, 0.05), D(x - 0.008, 3.18, 0.05)); } return; }
  // A pair of scrolls joined by a rolled ledge.
  w.block(CARVED, D, a + 0.075, b - 0.075, 3.262, 3.312, 0.02, 0.05, { bevel: 0.012 });
  for (const [x, way] of [[a + 0.075, 1], [b - 0.075, -1]]) { w.tube(CARVED, scroll([x, 3.255], 0.052, 90, 1.6, way, 26, 0.18).map((c) => D(...c, 0.04)), 0.012, { sides: 7 }); }
  // Bars with bent ends between three rails, held by clamps.
  const R = out(D, 0.055), rail = (z) => w.block(IRON, R, p - 0.012, q + 0.012, z - 0.008, z + 0.008, -0.006, 0.006);
  for (const z of [1.83, 2.27, 3.17]) rail(z);
  for (let i = 0; i < 6; i++) {
    const x = p + 0.012 + ((q - p - 0.024) * i) / 5;
    w.tube(IRON, [R(x, 1.83, 0.004), R(x, 3.17, 0.004)], 0.0075, { sides: 6, caps: false });
    for (const [z, k] of [[2.27, 1], [2.27, -1]]) w.tube(IRON, [R(x, z - 0.02 * k, 0.005), R(x, z + 0.03 * k, 0.005)], [0.0125, 0.0075], { sides: 6 });
    if (i < 5) { const gap = (q - p - 0.024) / 10; for (const [z, k] of [[3.13, 1], [1.87, -1]]) w.tube(IRON, arc(x + gap, z, gap * 0.8, k > 0 ? 0 : 180, k > 0 ? 180 : 360, 7).map((c) => R(...c, 0.004)), 0.0055, { sides: 5 }); }
  }
  for (const x of [p - 0.03, q + 0.03]) for (const z of [1.98, 2.52, 3.06]) { w.block(IRON, D, x - 0.02, x + 0.02, z - 0.012, z + 0.012, 0.02, 0.06, { bevel: 0.004 }); w.tube(IRON, [D(x - 0.02, z, 0.06), D(x + 0.02, z, 0.06)], 0.012, { sides: 6 }); }
}

/** Four rounded steps of sandstone. Each is as wide as `half` twice over at the wall and `deep` in front of it, and `cuts` says where one stone of its edge ends and the next begins. */
const STEPS = [{ z: 0.77, half: 1.17, deep: 1.22, cuts: [0.2, 0.5, 0.86] }, { z: 0.635, half: 1.43, deep: 1.48, cuts: [0.24, 0.46, 0.78] }, { z: 0.5, half: 1.71, deep: 1.75, cuts: [0.3, 0.7] }, { z: 0.365, half: 1.97, deep: 2.0, cuts: [0.2, 0.52, 0.8] }];
const SLAB = ["#f7f2e8", "#fcebd6", "#f1efe8", "#f7e3cc", "#fbf1e0"].map((c) => stone(P.step, c, "#b4aa97")), RISER = ["#ab9880", "#a08e78", "#b5a084"].map((c) => stone(P.step, c, "#8d7f6b")), GROUT = [ROUGH, "#6d6252"];
function stairs(w, fine) {
  const n = fine ? 44 : 14, size = 1.1, line = ({ half, deep }) => steps(n).map((t) => { const g = (t - 0.5) * PI, k = 2 / 3.7; return [XE + deep * abs(cos(g)) ** k, DOOR.u + half * Math.sign(sin(g)) * abs(sin(g)) ** k]; });
  STEPS.forEach((o, i) => {
    const { z } = o, low = i < 3 ? STEPS[i + 1].z - 0.01 : -0.1, path = line(o), ends = [0, ...(fine ? o.cuts.map((t) => round(t * n)) : []), n], uv = (p) => [(p[0] - 20) / size + i * 0.37, (p[1] + 10) / size + i * 0.21], flat = (look, ...q) => { for (let k = 1; k + 1 < q.length; k++) { const three = [q[0], q[k], q[k + 1]]; w.tri(look, ...three.map((p) => [p[0], p[1], z]), { uv: three.map(uv) }); } };
    ends.slice(1).forEach((to, j) => {
      const part = path.slice(ends[j], to + 1), top = SLAB[(i * 2 + j * 3) % SLAB.length];
      w.soft(48, () => { w.ledge(RISER[(i + j) % 3], part, [[-0.055, low], [-0.055, z - 0.083]], { caps: false, size }); w.ledge(top, part, fine ? [[-0.055, z - 0.083], [-0.04, z - 0.078], [-0.03, z - 0.07], [-0.01, z - 0.064], [0, z - 0.046], [0, z - 0.028], [-0.008, z - 0.01], [-0.026, z]] : [[-0.055, z - 0.083], [0, z - 0.05], [-0.02, z]], { caps: false, size }); });
      // The stones of the edge are 34 cm deep. Behind them the platform has slabs of its own.
      const edge = aside(part, fine ? -0.026 : -0.02), back = aside(part, i ? -0.42 : -0.34);
      for (let k = 0; k + 1 < edge.length; k++) flat(top, edge[k], edge[k + 1], back[k + 1], back[k]);
      if (!fine || j === 0) return;
      const [a, b, f] = [edge[0], back[0], part[0]], l = hypot(b[0] - a[0], b[1] - a[1]), s = [(-(b[1] - a[1]) / l) * 0.003, ((b[0] - a[0]) / l) * 0.003], on = (p, h, k) => [p[0] + s[0] * k, p[1] + s[1] * k, h];
      w.quad(GROUT, on(a, z + 0.0015, 1), on(b, z + 0.0015, 1), on(b, z + 0.0015, -1), on(a, z + 0.0015, -1)); w.quad(GROUT, on(aside(part, 0.002)[0], z - 0.05, 1), on(a, z + 0.001, 1), on(a, z + 0.001, -1), on(aside(part, 0.002)[0], z - 0.05, -1)); w.quad(GROUT, on(aside(part, -0.053)[0], low, 1), on(aside(part, -0.053)[0], z - 0.085, 1), on(aside(part, -0.053)[0], z - 0.085, -1), on(aside(part, -0.053)[0], low, -1));
    });
    if (i) return;
    const inner = aside(path, -0.337), split = [-0.62, 0.66].map((e) => DOOR.u + e), piece = (from, to) => { let ring = [[XE - 0.02, inner[0][1]], ...inner.map(([x, y]) => [x, y]), [XE - 0.02, inner[n][1]]].map((p) => ({ p })); ring = trim(trim(ring, (p) => p[1] - from), (p) => to - p[1]); return ring.map(({ p }) => p); };
    [[-9, split[0] - 0.003], [split[0] + 0.003, split[1] - 0.003], [split[1] + 0.003, 99]].forEach(([from, to], k) => flat(SLAB[[2, 0, 4][k]], ...piece(from, to)));
    w.quad(GROUT, [XE, inner[0][1], z - 0.004], [XE + 1, inner[0][1], z - 0.004], [XE + 1, inner[n][1], z - 0.004], [XE, inner[n][1], z - 0.004]);
  });
  // An old drain pipe stands beside the lowest step.
  w.tube(PATINA, [EAST(8.42, -0.1, 0.55), EAST(8.42, 0.62, 0.55)], 0.05, { sides: fine ? 10 : 6 }); w.tube(PATINA, [EAST(8.42, 0.6, 0.55), EAST(8.42, 0.64, 0.55)], 0.062, { sides: fine ? 10 : 6 });
}

/** Everything that a smith made: the anchors in the gable, both handrails and the lantern. */
function irons(w, fine) {
  const s = fine ? 8 : 5, k = fine ? 14 : 6;
  // Each anchor is a stem that opens into two horns, bent out and down again.
  for (const [u, z] of [[2.86, 7.88], [5.16, 7.88], [7.46, 7.88], [9.78, 7.88], [2.86, 4.77], [9.79, 4.77]]) {
    w.tube(IRON, [EAST(u, z - 0.71, 0.03), EAST(u, z - 0.4, 0.03), EAST(u, z - 0.25, 0.035)], [0.013, 0.015, 0.02], { sides: s });
    for (const way of [-1, 1]) w.tube(IRON, [[0, -0.26], [0.02, -0.17], [0.06, -0.075], [0.13, -0.01], ...arc(0.155, -0.115, 0.115, 85, -62, k)].map(([a, b], i) => EAST(u + way * a, z + b, 0.04 + 0.02 * sin(i / 5))), fine ? [0.017, 0.017, 0.016, 0.015, ...steps(k).map((t) => 0.015 - 0.004 * t)] : 0.015, { sides: s });
    if (fine) w.tube(IRON, [EAST(u, z - 0.275, 0.036), EAST(u, z - 0.235, 0.036)], 0.026, { sides: 8 });
    w.tube(IRON, [EAST(u, z - 0.45, 0.03), EAST(u, z - 0.45, 0)], 0.01, { sides: 5 });
  }
  // The handrails: they start in a scroll on the stone, run level, and go down with the steps.
  for (const way of [-1, 1]) {
    const at = (a, z) => EAST(DOOR.u + way * a, z, 0.12), start = scroll([0.94, 1.58], 0.055, 90, 1.25, 1, 16, 0.3).reverse(), end = scroll([1.87, 1.065], 0.05, 40, 1.2, -1, 14, 0.3);
    w.tube(IRON, [...start, ...curve([[0.94, 1.635], [1.06, 1.625], [1.16, 1.575], [1.86, 1.12]], fine ? 5 : 2)].map((p) => at(...p)), 0.016, { sides: s, flat: 0.7 });
    w.tube(IRON, [[1.86, 1.12], ...end].map((p) => at(...p)), 0.015, { sides: s, flat: 0.7 });
    for (const [a, z] of [[1.08, 1.6], [1.8, 1.14]]) { w.tube(IRON, curve([at(a, z), EAST(DOOR.u + way * a, z - 0.07, 0.11), EAST(DOOR.u + way * a, z - 0.1, 0.05), EAST(DOOR.u + way * a, z - 0.1, 0.0)], 3), 0.011, { sides: s }); w.tube(IRON, [EAST(DOOR.u + way * a, z - 0.1, 0.0), EAST(DOOR.u + way * a, z - 0.1, 0.012)], 0.036, { sides: fine ? 12 : 6 }); }
  }
  lantern(w, fine);
}
function lantern(w, fine) {
  const L = EAST(5.07, 0, 0.33), at = (g, r, z) => [L[0] + r * cos(g), L[1] + r * sin(g), z], n = 6, g = (i) => ((i + 0.5) / n) * 2 * PI, s = fine ? 6 : 4, [low, high, top] = [2.73, 3.2, 3.3], [r0, r1] = [0.095, 0.185];
  for (let i = 0; i < n; i++) {
    const [a, b] = [g(i), g(i + 1)];
    w.quad([LAMP, "#d9dcd2"], at(a, r0 - 0.004, low), at(b, r0 - 0.004, low), at(b, r1 - 0.004, high), at(a, r1 - 0.004, high));
    w.tube(IRON, [at(a, r0, low), at(a, r1, high)], 0.008, { sides: s, caps: false }); w.tri(IRON, at(a, r1 + 0.055, high - 0.012), at(b, r1 + 0.055, high - 0.012), at(0, 0, top + 0.02)); w.quad(IRON, at(b, r1 + 0.055, high - 0.012), at(a, r1 + 0.055, high - 0.012), at(a, r1 - 0.01, high), at(b, r1 - 0.01, high));
    for (const [z, r] of [[low, r0], [high, r1]]) w.tube(IRON, [at(a, r, z), at(b, r, z)], 0.011, { sides: s, caps: false });
    if (fine) { const m = 0.5, r = r0 + (r1 - r0) * m, z = low + (high - low) * m, mid = [at(a, r, z), at(b, r, z)], c = mix(...mid, 0.5); w.tube(IRON, mid, 0.007, { sides: 5, caps: false }); w.tube(IRON, [mix(at(a, r0, low), at(b, r0, low), 0.5), mix(at(a, r1, high), at(b, r1, high), 0.5)], 0.006, { sides: 5, caps: false }); w.tube(IRON, [plus(c, [0, 0, -0.018]), plus(c, [0, 0, 0.018])], 0.016, { sides: 6 }); w.tube(IRON, [plus(mid[0], [0, 0, -0.02]), plus(mid[0], [0, 0, 0.02])], 0.014, { sides: 6 }); }
  }
  w.turned(IRON, L, [[0, low - 0.05], [0.05, low - 0.04], [0.115, low - 0.012], [0.12, low], [0, low + 0.004]], { sides: n, from: g(0), angle: 20 });
  // A pointed bar carries it, on two arms with round plates.
  w.tube(IRON, [[2.17, 0.004], [2.3, 0.013], [2.4, 0.018], [2.5, 0.015], [2.62, 0.02], [2.7, 0.014]].map(([z]) => [L[0], L[1], z]), [0.004, 0.013, 0.018, 0.015, 0.02, 0.014], { sides: fine ? 8 : 5 });
  for (const z of [2.35, 2.58]) { w.tube(IRON, [[L[0], L[1], z], EAST(5.07, z, 0.02)], 0.013, { sides: s + 2 }); w.tube(IRON, [EAST(5.07, z, 0), EAST(5.07, z, 0.018), EAST(5.07, z, 0.03)], [0.062, 0.06, 0.03], { sides: fine ? 16 : 8 }); w.tube(IRON, [[L[0], L[1], z - 0.02], [L[0], L[1], z + 0.02]], 0.026, { sides: s + 2 }); }
  if (!fine) return;
  w.tube(IRON, steps(12).map((t) => [L[0], L[1] + 0.022 * cos(t * 2 * PI), top + 0.045 + 0.022 * sin(t * 2 * PI)]), 0.006, { sides: 5, caps: false });
  for (const k of [-1, 1]) w.tube(IRON, curve([[0, 0.065], [0.008, 0.09], [0.03, 0.115], [0.05, 0.16]], 6).map(([a, b]) => [L[0], L[1] + k * a, top + b]), 0.004, { sides: 5 });
}

/** Signs on the gable, the badge of a listed building, and the siren on the west side. */
function signs(w) {
  const back = [METAL, "#c3c9c8"];
  w.block(back, EAST, 2.57, 3.17, 1.755, 2.728, 0.03, 0.038); w.sign(pic(P.plate, "#ffffff", "#dfe6e5", PAINT), EAST, 2.57, 3.17, 1.755, 2.728, 0.0395);
  for (const u of [2.61, 3.13]) for (const z of [1.8, 2.69]) w.tube(METAL_PIN, [EAST(u, z, 0), EAST(u, z, 0.052)], 0.014, { sides: 8 });
  w.block([PAINT, "#e6e8e6"], EAST, 4.68, 5.51, 1.735, 2.325, 0.035, 0.05); w.sign(pic(P.board, "#ffffff", "#e3e6e6", PAINT), EAST, 4.68, 5.51, 1.735, 2.325, 0.0515);
  w.block([PAINT, "#dddcd6"], EAST, 7.515, 7.635, 2.485, 2.635, 0, 0.008); w.sign(pic(P.badge, "#ffffff", "#8c7a63", PAINT), EAST, 7.515, 7.635, 2.485, 2.635, 0.0095);
  w.block([PAINT, "#e3e4df"], WEST, -4.97, -4.64, 7.12, 7.42, 0, 0.17, { bevel: 0.02 }); for (let i = 0; i < 5; i++) w.block([PAINT, "#c4c6c0"], WEST, -4.95, -4.66, 7.16 + i * 0.05, 7.175 + i * 0.05, 0.17, 0.176);
  w.tube([LAMP, "#b8262b"], [WEST(-4.8, 7.42, 0.09), WEST(-4.8, 7.52, 0.09)], 0.05, { sides: 10 });
}
const METAL_PIN = [METAL, "#b9bdbb"];

/** The door at the back that needs no steps. What it looks like is assumed; only its place and size are measured. */
const SIDE = { u: 7.15, z0: 0.5, z1: 3.6, wide: 1.7 };
function sideDoor(w, fine) {
  const { u, z0, z1, wide } = SIDE, half = wide / 2 - 0.178, D = out(NORTH, -0.2);
  surround(w, NORTH, SIDE, fine, { sill: false });
  w.block(SASH, D, u - half, u + half, 2.72, 2.84, -0.05, 0.01, { bevel: 0.004 }); w.quad(PANE, D(u - half, 2.84, -0.03), D(u + half, 2.84, -0.03), D(u + half, z1 - 0.178, -0.03), D(u - half, z1 - 0.178, -0.03));
  for (const [a, b] of [[u - half, u - 0.01], [u + 0.01, u + half]]) { w.block(OAK, D, a, b, z0, 2.72, -0.05, 0, { bevel: 0.004, size: 0.5 }); w.quad(PANE, D(a + 0.12, 1.5, 0.002), D(b - 0.12, 1.5, 0.002), D(b - 0.12, 2.55, 0.002), D(a + 0.12, 2.55, 0.002)); }
  w.box([SMOOTH, "#a9a59b"], [19.95, YE + 0.9], [2.4, 1.9], -0.2, groundAt(20, 13.5) + 0.04);
}

/** The house from far away: plain walls with their windows, and a smooth roof. It loads with the map, so it stays small. */
function far(w) {
  const dark = [GLASS, "#46525a"], flat = (look, F, u0, u1, z0, z1, d) => w.quad(look, F(u0, z0, d), F(u1, z0, d), F(u1, z1, d), F(u0, z1, d)), gable = (y0, y1, end) => [[y0, -0.4], [y1, -0.4], [y1, 7.85], [end.y1, end.z], [end.y0, end.z], [y0, 8.35]];
  w.face(WHITE, SOUTH, [[0, -0.4], [XE, -0.4], [XE, 8], [0, 8]]); w.face(WHITE, NORTH, [[0, -0.4], [XE, -0.4], [XE, 7.9], [0, 7.9]]); w.face(WHITE, EAST, gable(0, YE, ends.east)); w.face(WHITE, WEST, gable(0, YW, ends.west).map(([y, z]) => [-y, z]));
  const { east, west } = ends, tips = [[east.top, ...RIDGE], [west.top, ...RIDGE]], clay = [ROUGH, "#b2583f"], eave = (line, x) => [x, ...line[0]], bend = (line, x) => [x, ...line[1]];
  for (const [line, a, b] of [[FRONT, -0.2, XE + 0.17], [BACK, XE + 0.17, -0.2]]) { const [e, o] = line === FRONT ? [east, west] : [west, east], q = (end) => (line === FRONT ? end.y0 : end.y1), t = line === FRONT ? tips : [...tips].reverse(); w.quad(clay, eave(line, a), eave(line, b), bend(line, b), bend(line, a)); w.quad(clay, bend(line, a), bend(line, b), [e.x, q(e), e.z], [o.x, q(o), o.z]); w.quad(clay, [o.x, q(o), o.z], [e.x, q(e), e.z], t[0], t[1]); }
  w.tri(clay, [east.x, east.y0, east.z], [east.x, east.y1, east.z], tips[0]); w.tri(clay, [west.x, west.y1, west.z], [west.x, west.y0, west.z], tips[1]);
  for (const [F, list, ochre, side] of [[EAST, EASTERN, OCHRE, 0], [SOUTH, SOUTHERN, OCHRE, 0], [NORTH, NORTHERN, OCHRE, 0], [WEST, WESTERN, BROWN, 0.18]]) for (const { u, z0, z1, wide = 1.5 } of list) { flat(ochre, F, u - wide / 2 - (side ? 0 : 0.05), u + wide / 2 + (side ? 0 : 0.05), z0 - (side ? 0 : 0.16), z1, 0.1); flat(dark, F, u - wide / 2 + 0.24, u + wide / 2 - 0.24, z0 + side + 0.05, z1 - 0.22, 0.2); }
  flat(OCHRE, EAST, DOOR.u - 0.96, DOOR.u + 0.96, 0.7, DOOR.z1, 0.1); flat([ROUGH, "#4a382e"], EAST, DOOR.u - 0.74, DOOR.u + 0.74, 0.75, 4.1, 0.2);
  for (const [F, a, b] of [[SOUTH, 0, XE], [EAST, 0, YE], [WEST, -YW, 0]]) flat(OCHRE, F, a, b, -0.4, PLINTH, 0.1);
  for (const [F, a, b, z] of [[SOUTH, -0.2, XE + 0.2, 7.95], [NORTH, -0.2, XE + 0.2, 7.88]]) { w.quad(OCHRE, F(a, 7.45, 0), F(b, 7.45, 0), F(b, z, 0.42), F(a, z, 0.42)); w.quad([ROUGH, "#3a4341"], F(a, z, 0.6), F(b, z, 0.6), F(b, z + 0.12, 0.6), F(a, z + 0.12, 0.6)); }
  for (const { x, roof, half, top } of BAYS) {
    const F = wall([x, -OUT], [1, 0], [0, -1]);
    w.box(WHITE, [x, -OUT / 2], [BAY * 2, OUT], -0.4, 4.5); flat(OCHRE, F, -BAY, BAY, -0.4, PLINTH, 0.1); flat(OCHRE, F, -BAY, -BAY + 0.4, 0.9, 4.4, 0.1); flat(OCHRE, F, BAY - 0.4, BAY, 0.9, 4.4, 0.1); flat(OCHRE, F, -0.88, 0.88, 0.9, 4.16, 0.1); flat(dark, F, -0.62, 0.62, 1.85, 3.95, 0.2); flat(WHITE, F, -0.7, 0.7, 1, 1.6, 0.2);
    w.tri(OCHRE, F(-half, 4.35, 0.3), F(half, 4.35, 0.3), F(0, top, 0.3)); w.quad([ROUGH, roof[1]], F(0, top + 0.05, 0.3), F(half, 4.6, 0.3), F(half, 4.6, -OUT), F(0, top + 0.05, -OUT)); w.quad([ROUGH, roof[1]], F(-half, 4.6, 0.3), F(0, top + 0.05, 0.3), F(0, top + 0.05, -OUT), F(-half, 4.6, -OUT));
  }
  w.box([ROUGH, "#54544f"], [8, 7.55], [0.95, 0.62], 14, 16.7); STEPS.slice(0, 4).forEach(({ z, half, deep }) => w.box([SMOOTH, "#aca28e"], [XE + deep / 2, DOOR.u], [deep, half * 1.8], -0.2, z));
}

await putOnMap("stadtbuecherei-oelde", {
  name: "Stadtbücherei Oelde", building: "w162776232", open: false, spot: toPark([XE / 2, YE / 2]), source: "https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer", phone: true, fine: 0.004,
  notes: "Outline from OpenStreetMap. Roof, eaves and heights from the state's 3D mesh of NRW (2025). Windows, moldings, porches, portal and steps are measured in CC0 photos by GeorgDerReisende, three photos that LordV1st sent, and views in the Architektur-Bildarchiv, none of which are in this repository. Assumed: the west half of the north side, which trees hide in every photo, how the back door looks, the rooms behind the windows, the covers in them, and the small print on the signs. The printed collage of 2023 on the gable is left out, because it was made to last only a few months.",
  draw: (m, light, phone) => { const w = pen(m); if (light) far(w); else house(w, !phone); },
}, pictures);
