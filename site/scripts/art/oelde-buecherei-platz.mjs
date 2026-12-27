// Draws the square around Oelde's library: paving in arcs, a curb of granite, walls of rough blocks, the tall stone, hawthorns behind iron guards, lamps, the signpost, benches, the terrace on the east side, and the big letters OELDE.
// Positions are measured in the aerial photo of March 2026 (10 cm to a dot), and heights and looks in photos. See SOURCES.md in the place's folder and the notes at the end.
// Everything is in the library's grid: x runs east along its long front, y into the house, z up, in meters.
// Run with: node site/scripts/art/oelde-buecherei-platz.mjs, again after the map's ground changes.
import { readFileSync, writeFileSync } from "node:fs";
import { CONE, shapeIn, tallOf, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { chances, cloud, fromSvg, painted, putOnMap, tuft } from "./oelde-park-kit.mjs";
import { arcs, foliage, grid, pavers, relief, smooth } from "./oelde-rathaus-kit.mjs";
import { arc, aside, curve, GLASS, groundAt, LAMP, mark, METAL, mix, onMap, PAINT, pen, PICTURE, plus, RELIEF, ROUGH, SMOOTH, steps, sub, text, toGrid, toPark, unit, wall, ZERO } from "./oelde-buecherei-kit.mjs";
import { FOLDER, SCENE } from "./oelde-park-data.mjs";

const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin } = Math;

/* Pictures, all drawn here. */
const P = { arcs: 0, slabs: 1, band: 2, granite: 3, stele: 4, leaves: 5, bloom: 6, needles: 7, grass: 8, mesh: 9, rust: 10, wicker: 11, signs: 12, plan: 13, grooves: 14, planks: 15 };
const fine = grid(256, (u, v) => cloud(u, v, 60, 11, 3)), wide = grid(128, (u, v) => cloud(u, v, 4, 23, 4));
/** A twig full of leaves with lobes, as hawthorns have them, and between them round heads of small double flowers. */
const twig = (seed, leaves, flowers) => {
  const c = chances(seed), greens = ["#3f5c26", "#4a6a2c", "#5a7a35", "#365122", "#6d8b43"], pinks = ["#c8476b", "#d96a88", "#b83a5e", "#e08aa0"], out = [`<rect width="256" height="256" fill="#4b672a" fill-opacity="0.04"/>`];
  for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i - 2) * 0.62 + (c() - 0.5) * 0.3, r = 82 + c() * 34; out.push(`<path d="M128 250Q${128 + cos(a) * 30} ${200 - i * 3} ${128 + cos(a) * r} ${142 + sin(a) * r}" stroke="#5a4634" stroke-width="3.4" fill="none"/>`); }
  for (let i = 0; i < leaves; i++) { const a = c() * 2 * PI, r = Math.sqrt(c()) * 106, s = 0.85 + c() * 0.6; out.push(`<path transform="translate(${(128 + cos(a) * r).toFixed(1)} ${(122 + sin(a) * r).toFixed(1)}) rotate(${round(c() * 360)}) scale(${s.toFixed(2)})" d="M0,14L-2,5L-10,6L-6,0L-13,-5L-5,-6L-5,-13L0,-8L5,-13L5,-6L13,-5L6,0L10,6L2,5Z" fill="${greens[floor(c() * 5)]}"/>`); }
  for (let i = 0; i < flowers; i++) { const a = c() * 2 * PI, r = Math.sqrt(c()) * 88, x = 128 + cos(a) * r, y = 118 + sin(a) * r; for (let k = 0; k < 9; k++) out.push(`<circle cx="${(x + (c() - 0.5) * 26).toFixed(1)}" cy="${(y + (c() - 0.5) * 20).toFixed(1)}" r="${(4 + c() * 3).toFixed(1)}" fill="${pinks[floor(c() * 4)]}"/>`); }
  return Object.assign(fromSvg(256, 256, out.join("")), { cutout: true });
};
/** The plan of the town behind glass, from the map's own streets. The library is the red spot. */
const plan = () => {
  const scene = JSON.parse(readFileSync(SCENE, "utf8")), [e0, n0] = onMap([14, 6]), k = 0.42, at = (e, n) => [(192 + (e / 10 - e0) * k).toFixed(1), (300 - (n / 10 - n0) * k).toFixed(1)].join(), path = (list) => { const out = []; for (let i = 0; i < list.length; i += 2) out.push(at(list[i], list[i + 1])); return out.join("L"); };
  const close = (list) => abs(list[0] / 10 - e0) < 900 && abs(list[1] / 10 - n0) < 1100, ways = scene.roads.filter((r) => close(r.slice(1)));
  return `<rect width="384" height="576" fill="#f0ead6"/><clipPath id="p"><rect x="14" y="70" width="356" height="440"/></clipPath><g clip-path="url(#p)"><rect x="14" y="70" width="356" height="440" fill="#f6f1e2"/>${scene.green.filter(close).map((g) => `<path d="M${path(g)}Z" fill="#c5d9a4"/>`).join("")}${scene.water.filter(close).map((g) => `<path d="M${path(g)}Z" fill="#8ebfe0"/>`).join("")}${scene.buildings.filter((b) => close(b.slice(2))).map((b) => `<path d="M${path(b.slice(2))}Z" fill="#d9b79c"/>`).join("")}${ways.map((r) => `<path d="M${path(r.slice(1))}" fill="none" stroke="#fff" stroke-width="${max(1.4, r[0] * 0.42)}"/>`).join("")}<circle cx="192" cy="300" r="7" fill="#d2262e" stroke="#fff" stroke-width="2"/></g><rect width="384" height="56" fill="#1f3c6e"/>${text(18, 39, 30, "#fff", "Stadtplan Oelde", 'font-weight="700"')}${text(18, 540, 17, "#333", "Ihr Standort: Stadtbücherei")}<circle cx="360" cy="534" r="6" fill="#d2262e"/>`;
};
/** What stands on the signpost, on the glass sign and on the box for electric bicycles, in one picture. */
const BLADES = ["Bahnhof", "Rathaus", "Marktplatz", "St. Johannes", "Volkshochschule", "Vier-Jahreszeiten-Park"];
/** One blade of the signpost: a name in the middle, a narrow field with an arrow beyond a thin line, and a pointed tip on white. Seen from behind, it points to the left. */
const blade = (name, back) => { const long = name.length > 16, x = 210 + (long ? 22 : 34) * (back ? 1 : -1), turn = back ? 'transform="translate(420 0) scale(-1 1)"' : "", info = name === "Rathaus"; return `<rect width="420" height="84" fill="#1c2c57"/><g ${turn}><path d="M404,0L418,42L404,84H420V0Z" fill="#eef1f5"/><path d="M352,8V76" stroke="#8d9ab8" stroke-width="2"/><path d="M364,46H390M381,36L391,46L381,56" fill="none" stroke="#e9edf4" stroke-width="4"/></g>${text(x - (info ? 26 : 0), 54, long ? 27 : 34, "#f4f6fa", name, 'text-anchor="middle"')}${info ? `<circle cx="${x + 78}" cy="42" r="21" fill="#f4f6fa"/>${text(x + 78, 54, 34, "#1c2c57", "i", 'text-anchor="middle" font-weight="700"')}` : ""}`; };
const signs = () => `<rect width="1024" height="908" fill="#e9e4d4"/>${BLADES.map((name, i) => `<g transform="translate(0 ${i * 86})">${blade(name)}</g>`).join("")}
<g transform="translate(420 0)"><rect width="604" height="334" fill="#d9d2bd"/><path d="M0,0H604V70L0,300Z" fill="#e3decd"/>${mark(38, 88, 1.18)}${text(182, 158, 62, "#0a5f9e", "Stadtbibliothek")}${text(182, 226, 62, "#0a5f9e", "Oelde", 'font-weight="700"')}</g>
<g transform="translate(420 334)"><rect width="300" height="434" fill="#eef0ef"/>${text(22, 52, 30, "#25282a", "HIER E-BIKE", 'font-weight="700"')}${text(22, 90, 30, "#25282a", "LADEN.", 'font-weight="700"')}${text(22, 128, 30, "#25282a", "SO KOSTENLOS.", 'font-weight="700"')}<circle cx="72" cy="226" r="42" fill="#9cc21f"/><g fill="none" stroke="#c2312b" stroke-width="6"><circle cx="166" cy="236" r="27"/><circle cx="252" cy="236" r="27"/><path d="M166,236L186,196H232L252,236M186,196L206,236H166M206,236L232,196M222,180H242"/></g><rect x="14" y="330" width="272" height="3" fill="#a8adae"/><rect x="262" y="20" width="16" height="42" fill="#b9bdbd"/></g>
<g transform="translate(720 334)"><rect width="304" height="434" fill="#1c2c57"/><path d="M12,12H292V96H52L12,54Z" fill="none" stroke="#e9edf4" stroke-width="4"/><rect x="60" y="26" width="56" height="56" fill="#2f6fd0" stroke="#fff" stroke-width="3"/>${text(74, 72, 46, "#fff", "P", 'font-weight="700"')}<path d="M12,112H292V196H52L12,154Z" fill="none" stroke="#e9edf4" stroke-width="4"/>${text(60, 166, 32, "#f4f6fa", "Stadtbücherei")}</g><rect y="516" width="420" height="252" fill="#8f989b"/>${BLADES.map((name, i) => `<g transform="translate(${(i % 3) * 341} ${768 + floor(i / 3) * 70}) scale(0.81)">${blade(name, true)}</g>`).join("")}`;
const SHOW = { behind: (i) => [((i % 3) * 341 + 2) / 1024, (769 + floor(i / 3) * 70) / 908, ((i % 3) * 341 + 338) / 1024, (835 + floor(i / 3) * 70) / 908], blade: (i) => [2 / 1024, (i * 86 + 1) / 908, 418 / 1024, (i * 86 + 83) / 908], glass: [422 / 1024, 2 / 908, 1022 / 1024, 332 / 908], box: [422 / 1024, 336 / 908, 718 / 1024, 766 / 908], left: [[722 / 1024, 336 / 908, 1022 / 1024, 438 / 908], [722 / 1024, 440 / 908, 1022 / 1024, 538 / 908]] };
const pictures = {
  // Small setts of granite in arcs, 2.7 m of them, with sand and a little moss between them.
  // An even number of rows, because every second one is moved by half a stone.
  [P.arcs]: arcs({ wide: 1.35, radius: 0.98, stone: 2.7 / 28, arcs: 2, rows: 28, colors: ["#a3a4a3", "#afafac", "#97999a", "#b9b7b1", "#8b8e91", "#a9a59c"], joint: "#7d7360", moss: "#6f7347", px: 1024 }),
  [P.slabs]: pavers({ colors: ["#8d867c", "#958e84", "#867f76", "#9b948a"], joint: "#5d574e", across: 3, rows: 4, w: 512, h: 512, gap: 0.03 }),
  // The gutter of dark basalt, two stones wide.
  [P.band]: pavers({ colors: ["#5c6066", "#666a70", "#54585e", "#70737a"], joint: "#8a8376", across: 7, rows: 2, w: 512, h: 160, gap: 0.09, k: 19 }),
  // Split granite, gray with light and dark grains.
  [P.granite]: relief(384, 384, (u, v) => { const n = wide(u, v), g = fine(u, v) - 0.5, chip = smooth(0.62, 0.8, cloud(u, v, 14, 47, 3)), k = 200 + (n - 0.5) * 60 + g * 78 - chip * 26; return [k, k * 0.985, k * 0.955, 0.35 + (cloud(u, v, 9, 31, 4) - 0.5) * 1.3 + g * 0.3]; }),
  // The tall stone: red sandstone, split by hand, dark where the rain runs down.
  [P.stele]: relief(384, 512, (u, v) => { const n = cloud(u, v, 5, 61, 5), stain = smooth(0.45, 0.72, cloud(u, v * 0.4, 6, 67, 4)), g = fine(u, v) - 0.5, crack = smooth(0.62, 0.7, cloud(u, v * 0.5, 9, 71, 4)), k = 1 + (n - 0.5) * 0.5 + g * 0.34 - stain * 0.28; return [142 * k, 108 * k, 96 * k, 0.45 + (cloud(u, v, 8, 83, 5) - 0.5) * 1.7 + g * 0.3 - crack * 0.25]; }),
  [P.leaves]: twig(7, 62, 0), [P.bloom]: twig(19, 40, 17),
  [P.needles]: foliage("#2e4425", "#3d5a2e", "#16240f", 5),
  [P.grass]: tuft(192, 192, 60, 6, 9, ["#6f8a3a", "#4a6428", "#a39a5c"], 1.3),
  // Welded wire of the benches. White, so that the color of the bench shows.
  [P.mesh]: Object.assign(painted(128, 128, (u, v) => { const on = (t, n, w) => abs(((t * n) % 1) - 0.5) < w; return [255, 255, 255, on(u, 8, 0.13) || on(v, 4, 0.075) ? 255 : 10]; }), { cutout: true }),
  // Weathering steel: rust in soft drips.
  [P.rust]: relief(384, 384, (u, v) => { const drip = cloud(u, v * 0.12, 16, 91, 4), n = wide(u, v), g = fine(u, v) - 0.5, k = 1 + (drip - 0.5) * 0.7 + g * 0.18; return [168 * k, (100 + (n - 0.5) * 34) * k, (62 + (n - 0.5) * 24) * k, 0.5 + g * 0.12]; }),
  [P.wicker]: relief(128, 128, (u, v) => { const x = u * 8, y = v * 16, over = (floor(x) + floor(y)) % 2, fx = x - floor(x) - 0.5, fy = y - floor(y) - 0.5, h = over ? 1 - fx * fx * 2.4 - fy * fy * 1.6 : 0.62 - fy * fy * 1.6, k = 0.62 + h * 0.42; return [176 * k, 158 * k, 132 * k, h * 0.7]; }),
  [P.signs]: fromSvg(1024, 908, signs()), [P.plan]: fromSvg(384, 576, plan()),
  [P.grooves]: relief(256, 256, (u, v) => { const r = 0.5 + 0.5 * cos((v * 14 + (cloud(u, v, 5, 3, 3) - 0.5) * 0.7) * 2 * PI), g = fine(u, v) - 0.5, k = 1 - r * 0.2 + g * 0.3; return [146 * k, 112 * k, 100 * k, 0.75 - r * 0.6 + g * 0.2]; }),
  [P.planks]: relief(256, 256, (u, v) => { const row = v * 4, f = row - floor(row), gap = min(f, 1 - f) < 0.04, grain = cloud(u * 0.2, v, 40, 7, 3), k = gap ? 0.4 : 0.85 + (grain - 0.5) * 0.7 + ((floor(row) * 7) % 3) * 0.05; return [166 * k, 124 * k, 84 * k, gap ? 0 : 0.6]; }),
};

/* Surfaces: [kind, tint, picture, color from far away, surface from far away]. */
const made = (n, tint, usual, under = ROUGH) => [RELIEF, tint, n, usual, under], cutout = (n, tint, usual) => [PICTURE, tint, n, usual, ROUGH];
const ARCS = made(P.arcs, "#ffffff", "#a2a09a"), SLABS = made(P.slabs, "#ffffff", "#8e877d"), PALE = made(P.slabs, "#dfe6ee", "#a9abae"), BAND = made(P.band, "#ffffff", "#5f6268");
const CURB = ["#e2e0da", "#d6d4ce", "#ebe8e0"].map((c) => made(P.granite, c, "#b9b6ae")), BLOCK = ["#e8e4db", "#d3cfc6", "#f4f0e6", "#c4c0b8", "#dcd6ca"].map((c) => made(P.granite, c, "#b0aba0")), MORTAR = [ROUGH, "#7f7a70"];
const STELE = made(P.stele, "#d2c4bf", "#6f554c"), GROOVES = made(P.grooves, "#d2c4bf", "#6f554c"), BARK = [ROUGH, "#5b5148"], TWIG = [ROUGH, "#64574a"], NEEDLES = made(P.needles, "#ffffff", "#33491f"), LEAF = cutout(P.leaves, "#ffffff", "#4b672a"), YEW = cutout(P.leaves, "#5d7a55", "#2c401f"), BLOOM = cutout(P.bloom, "#ffffff", "#8f6a55"), GRASS = cutout(P.grass, "#ffffff", "#647d35");
const IRON = [METAL, "#1f2220"], DARK = [METAL, "#33383a"], ZINC = [METAL, "#8d969a"], STEEL = [METAL, "#a4a8a8"], RED = [PAINT, "#a5292c"], BLUE = [PAINT, "#1c2c57"], WIRE = cutout(P.mesh, "#cf5a41", "#b8503c"), COAT = [PAINT, "#c24a36"], RUST = made(P.rust, "#ffffff", "#8f5433", METAL), SHADED = made(P.rust, "#c9a894", "#7a4a30", METAL), PANE = [GLASS, "#b9c6c8"];
const WICKER = made(P.wicker, "#ffffff", "#a8957c"), CLOTH = [ROUGH, "#ddd6c6"], WOVEN = [ROUGH, "#3c4043"], FRAME = [METAL, "#4a4f52"], TOP = [SMOOTH, "#7d766c"], POT = [PAINT, "#a9adb0"], BLACK = [PAINT, "#2d3034"], SOIL = [ROUGH, "#4b3b2c"], WOOD = made(P.planks, "#ffffff", "#a67c54"), GREEN = [ROUGH, "#1d5640"], GRAY = [ROUGH, "#4c5158"], WHITE = [PAINT, "#e6e8e6"];

/* Where the square ends. */
/** The middle of the curb between square and street, from west to east. East of its end the pavement lies as low as the street. */
const EDGE = curve([[-22, -29.3], [-20, -27.1], [-16, -23.4], [-12, -20.1], [-8, -17], [-5, -14.9], [-3.4, -13.9], [0, -11.8], [2, -10.6], [5, -9.1], [8, -7.7], [10, -6.9], [12, -6.25], [13.3, -5.9]], 4), HALF = 0.17, END = EDGE.at(-1);
/** The gutter runs a meter outside the curb, and then between pavement and street. */
const GUTTER = curve([[-21.3, -30.1], [-19.2, -27.8], [-15.3, -24.2], [-11.4, -20.9], [-7.3, -17.8], [-2.8, -14.7], [0.6, -12.7], [5.5, -10], [8.4, -8.7], [12.4, -7.2], [16, -6.05], [19.5, -4.95], [22, -3.95], [25, -2.95], [28, -2.2], [31, -1.75], [36, -1.25], [41, -0.85]], 4);
/** The house, with its two bays, as the paving meets it. */
const FRONT = [[27.33, -0.04], [19.4, -0.04], [19.4, -1.05], [15.44, -1.05], [15.44, -0.04], [11.6, -0.04], [11.6, -1.05], [7.63, -1.05], [7.63, -0.04], [-0.03, -0.04]];
/** How far a spot is from a line. */
const off = (line, [x, y]) => { let best = 1e9; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], d = [b[0] - a[0], b[1] - a[1]], t = max(0, min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); best = min(best, hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t)); } return best; };
const LIFT = 0.03, RISE = 0.075, CORNER = [END, [END[0], -3.87]];
/** The top of the paving. The square rises a little toward its curb, because the map's ground has no step there. */
const square = (x, y) => groundAt(x, y) + LIFT + (RISE - LIFT) * smooth(1.8, 0.2, min(off(EDGE, [x, y]), off(CORNER, [x, y])));
/** The pavement lies as low as the street, except where it meets the end of the curb behind the granite wall. */
const pavement = (x, y) => groundAt(x, y) + LIFT + (RISE - LIFT) * smooth(1.8, 0.2, off(CORNER, [x, y])) * smooth(-4.3, -3.95, y);
const HATCH = [18.86, -2.15], TALL = [36.6, 3.9], stand = (x, y) => (x < END[0] ? square : pavement)(x, y);

/** Lays a surface over the ground. `way` is the direction in degrees, counted from east toward the house, in which the arcs bulge. */
function lay(m, look, ring, up, { holes = [], size, way = -90 } = {}) {
  const [a, b] = [toPark([0, 0]), toPark([cos((way * PI) / 180), sin((way * PI) / 180)])], turn = (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / PI;
  m.lay(look, ring.map(toPark), 0, { holes: holes.map((h) => h.map(toPark)), size, turn, up: (x, y) => { const g = toGrid([x, y]); return groundOn(up, g); } });
}
/** `lay` counts from the map's zero, and the grid from its own. */
const groundOn = (up, [x, y]) => up(x, y) + ZERO;

function paving(m, w, fine) {
  // Both sides go on below the curb, so nothing shows between its stones.
  const x0 = END[0], far = [[-25.2, -27.4], [-26.4, -20], [-26.6, -10], [-25.6, -3.6], [-17.3, -2.6], [-15.9, -1.3], [-11, 0.1], [-7.1, 0.1], [-7.1, 0.34], [-0.03, 0.34]];
  lay(m, ARCS, [...far, ...FRONT.toReversed().slice(0, 7).filter(([x]) => x < x0), [x0, -0.04], [x0, EDGE.at(-1)[1]], ...aside(EDGE, 0.1).toReversed().slice(1)], square, { size: 2.7, way: -60 });
  // East of the curb: the pavement around the corner, as far as the terrace, with a strip of slabs.
  const strip = [[31.7, -0.5], [41, 0.1], [41, 1.25], [31.6, 0.7]], floorOf = [[33, 0.9], [41, 1.4], [41, 8.6], [33, 8.6]], hatch = arc(...HATCH, 0.33, 0, 360, 24).slice(1);
  lay(m, ARCS, [[x0, -0.04], ...FRONT.toReversed().filter(([x]) => x > x0), [27.33, 5.2], [29.3, 5.2], [29.3, 7.45], [27.33, 7.45], [27.33, 13], [30.6, 13], [31.6, 9.4], [41, 9], [41, -0.72], ...GUTTER.toReversed().slice(1).filter(([x]) => x > x0).map(([x, y]) => [x, y + 0.12]), [x0, -6.75]], pavement, { size: 2.7, way: -80, holes: [strip, floorOf, hatch] });
  lay(m, SLABS, strip, pavement, { size: 1.5, way: -86 }); lay(m, PALE, floorOf, pavement, { size: 1.5, way: -86 });
  // Setts between curb and gutter.
  const beside = GUTTER.filter(([x]) => x < x0).map(([x, y]) => [x - 0.05, y + 0.12]); lay(m, ARCS, [...beside, [x0, -6.75], ...EDGE.toReversed()], pavement, { size: 2.7, way: -60 });
  // The gutter.
  let far0 = 0; const side = [0.13, -0.13].map((o) => aside(GUTTER, o));
  for (let i = 0; i + 1 < GUTTER.length; i++) { const [a, b] = [GUTTER[i], GUTTER[i + 1]], l = hypot(...sub(b, a)), at = (p) => [...p, pavement(...p) + 0.004], uv = [[far0 / 0.9, 1], [(far0 + l) / 0.9, 1], [(far0 + l) / 0.9, 0], [far0 / 0.9, 0]]; w.quad(BAND, at(side[0][i]), at(side[0][i + 1]), at(side[1][i + 1]), at(side[1][i]), { uv }); far0 += l; }
  // The cover of a drain in its iron ring. It lies as steep as the ground does here.
  const [hx, hy] = HATCH, round24 = (r, h) => arc(hx, hy, r, 0, 360, 24).map(([x, y]) => [x, y, pavement(x, y) + h]), iron = [METAL, "#6b4a36"], rims = [round24(0.35, -0.02), round24(0.35, 0.006), round24(0.29, 0.006), round24(0.29, 0)];
  for (let i = 0; i < 24; i++) { for (let k = 0; k < 3; k++) w.quad(iron, rims[k][i], rims[k][i + 1], rims[k + 1][i + 1], rims[k + 1][i]); w.tri([ROUGH, "#a39b8e"], rims[3][i], rims[3][i + 1], [hx, hy, pavement(hx, hy)]); }
  curb(w, fine);
}
/** The curb: long stones of granite with a worn upper edge, about 1.1 m each. */
function curb(w, fine) {
  const chance = chances(12), stones = [], [p, q] = EDGE.slice(-2), past = plus(q, unit(sub(q, p)), HALF);
  // Around the corner the last stone of the long row lies in front of the first one of the short row.
  for (const line of [[...EDGE, past], [[q[0], q[1] + HALF], CORNER[1]]]) {
    const parts = line.slice(1).map((b, i) => hypot(...sub(b, line[i]))), long = parts.reduce((t, l) => t + l), at = (s) => { let i = 0; while (i + 1 < parts.length && s > parts[i]) s -= parts[i++]; return mix(line[i], line[i + 1], s / parts[i]); };
    for (let from = 0; from < long - 0.01;) { let to = from + 0.95 + chance() * 0.35; if (long - to < 0.5) to = long; stones.push([at(from + 0.004), at(to - 0.004)]); from = to; }
  }
  for (const [a, b] of stones) {
    const l = hypot(...sub(b, a)), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], look = CURB[floor(chance() * 3)], z = (p) => square(...p) + 0.012, F = wall(a, t, [t[1], -t[0]]), shift = chance() * 4, e = fine ? 0.018 : 0.001;
    const H = (u) => z(mix(a, b, u / l)), low = (u) => groundAt(...F(u, 0, HALF).slice(0, 2)) - 0.04, q = (u, d, h) => F(u, h, d), uv = (list) => list.map(([x, y]) => [x / 0.9 + shift, y / 0.9 + 9]);
    w.quad(look, q(0, HALF - e, H(0)), q(l, HALF - e, H(l)), q(l, -HALF + e, H(l)), q(0, -HALF + e, H(0)), { uv: uv([[0, 0], [l, 0], [l, 0.3], [0, 0.3]]) });
    if (fine) { w.quad(look, q(0, HALF, H(0) - e), q(l, HALF, H(l) - e), q(l, HALF - e, H(l)), q(0, HALF - e, H(0)), { uv: uv([[0, 0.32], [l, 0.32], [l, 0.3], [0, 0.3]]) }); w.quad(look, q(l, -HALF, H(l) - e), q(0, -HALF, H(0) - e), q(0, -HALF + e, H(0)), q(l, -HALF + e, H(l)), { uv: uv([[l, 0.32], [0, 0.32], [0, 0.3], [l, 0.3]]) }); }
    w.quad(look, q(0, HALF, low(0)), q(l, HALF, low(l)), q(l, HALF, H(l) - e), q(0, HALF, H(0) - e), { uv: uv([[0, 0.6], [l, 0.6], [l, 0.32], [0, 0.32]]) });
  }
}

/** A wall of split granite with a row of larger stones on top. `tall` is one course, and the last one ends at `top`. */
function masonry(w, a, b, top, { deep = 0.3, tall = 0.125, stone = 0.34, cap = 0.14, seed = 1, low = -0.1, fine }) {
  const chance = chances(seed), l = hypot(...sub(b, a)), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = [t[1], -t[0]], corner = (u, d) => [a[0] + t[0] * u + out[0] * d, a[1] + t[1] * u + out[1] * d], sides = [[wall(corner(0, 0), t, out), l], [wall(corner(l, 0), out.map((v) => -v), t), deep], [wall(corner(l, -deep), t.map((v) => -v), out.map((v) => -v)), l], [wall(corner(0, -deep), out, t.map((v) => -v)), deep]], pick = () => BLOCK[floor(chance() * BLOCK.length)];
  const mid = corner(l / 2, -deep / 2), turn = (Math.atan2(t[1], t[0]) * 180) / PI, body = top - cap;
  w.box(MORTAR, mid, [l - 0.05, deep - 0.05], low, body, { turn });
  for (const [F, wide] of sides) for (let z = body, i = 0; z > low; z -= tall, i++) for (let u = 0; u < wide - 0.02;) {
    let to = min(wide, u + (fine ? stone : stone * 3) * (0.7 + chance() * 0.7)); if (wide - to < 0.12) to = wide;
    const g = 0.007; w.block(pick(), F, u + (u ? g : 0), to - (to < wide ? g : 0), z - tall + g, z - g, -0.03, -0.008 + chance() * 0.016, { bevel: fine ? 0.012 : 0, size: 0.7, skip: fine ? "" : "lrtb" }); u = to;
  }
  for (let u = 0; u < l - 0.02;) { let to = min(l, u + 0.55 + chance() * 0.45); if (l - to < 0.3) to = l; w.box(pick(), corner((u + to) / 2, -deep / 2), [to - u - 0.012, deep + 0.05], body + 0.006, top + chance() * 0.012, { turn, bevel: fine ? 0.018 : 0, base: true, size: 0.7 }); u = to; }
}

/** The tall stone of red sandstone, split and left rough, with a grooved east face. */
function stele(m, w, fine) {
  const [c, s] = [cos(-10 * PI / 180), sin(-10 * PI / 180)], [x, y] = [-0.45, -8], ring = [[-0.63, 0.35], [0.63, 0.35], [0.63, -0.35], [-0.63, -0.35]].map(([u, v]) => toPark([x + u * c - v * s, y + u * s + v * c])), low = groundOn(square, [x, y]) - 0.08;
  m.rock(STELE, ring, low, low + 3.08, { top: 0.035, rough: fine ? 0.055 : 0.04, step: fine ? 0.13 : 0.4, size: 1.5, faces: [undefined, GROOVES], tops: [3.02, 3.0, 3.1, 3.08].map((h) => low + h) });
  for (let i = 0; i < (fine ? 16 : 6); i++) { const a = (i / 16) * 2 * PI * (fine ? 1 : 2.6); tufts(w, [x + 0.86 * cos(a) * 0.95, y + 0.56 * sin(a)], 0.16, i); }
}

/** A tuft of grass: two pictures that cross. */
function tufts(w, [x, y], size, seed, up = stand) { const a = seed * 2.4, z = up(x, y) - 0.02; for (const t of [a, a + PI / 2]) { const [e, f] = [cos(t) * size, sin(t) * size]; w.quad(GRASS, [x - e, y - f, z], [x + e, y + f, z], [x + e, y + f, z + size * 1.5], [x - e, y - f, z + size * 1.5], { uv: UP, n: SKYWARD }); } }
const UP = [[0.001, 0.999], [0.999, 0.999], [0.999, 0.001], [0.001, 0.001]], SKYWARD = Array(4).fill([0, 0, 1]);
/** One picture of leaves at a spot, turned at random. Its light comes from `from`, the middle of the crown. */
function spray(w, look, p, size, from, chance) { const a = chance() * 2 * PI, b = (chance() - 0.5) * 2.2, e = [cos(a), sin(a), 0], f = [-sin(a) * sin(b), cos(a) * sin(b), cos(b)], n = unit(plus(unit(sub(p, from)), [0, 0, 0.7])), at = (i, j) => plus(plus(p, e, i * size), f, j * size); w.quad(look, at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), { uv: UP, n: Array(4).fill(n) }); }

/** An old hawthorn: a bent trunk, a few long boughs, and leaves with red flowers at the ends of its twigs. */
function hawthorn(w, [x, y], seed, { tall = 2.1, reach = 1.5, girth = 0.075, guard = true, twigs = 6, bloom = 0.18, size = 1 }, fine) {
  const chance = chances(seed * 977 + 5), z = stand(x, y) - 0.05, r = (a, b) => a + (b - a) * chance(), lean = [r(-0.12, 0.12), r(-0.12, 0.12)], top = [x + lean[0], y + lean[1], z + tall], heart = plus(top, [0, 0, 0.75]), ends = [];
  w.soft(70, () => w.tube(BARK, curve([[x, y, z], [x + lean[0] * 0.1 + r(-0.05, 0.05), y + r(-0.05, 0.05), z + tall * 0.35], [x + lean[0] * 0.7 + r(-0.06, 0.06), y + lean[1] * 0.6, z + tall * 0.7], top], fine ? 3 : 1), fine ? steps(9).map((t) => girth * (1.35 - 0.55 * t ** 0.5)) : [girth * 1.2, girth, girth, girth * 0.8], { sides: fine ? 8 : 5, caps: false }));
  const boughs = fine ? 8 : 6;
  for (let i = 0; i < boughs; i++) {
    const a = ((i + r(-0.3, 0.3)) / boughs) * 2 * PI, last = i === boughs - 1, far = last ? 0.25 : reach * r(0.65, 1.08), high = last ? r(1.5, 1.8) : r(0.45, 1.35), start = plus(top, [0, 0, -r(0, 0.35)]), knee = plus(start, [cos(a) * far * 0.4, sin(a) * far * 0.4, high * r(0.35, 0.6)]), end = plus(start, [cos(a) * far, sin(a) * far, high]), line = curve([start, knee, end], fine ? 3 : 1);
    w.tube(TWIG, line, steps(line.length - 1).map((t) => girth * (0.5 - 0.36 * t)), { sides: fine ? 6 : 3, caps: false }); ends.push([end, a]);
    for (let k = 0; k < (fine ? twigs : 3); k++) { const t = r(0.35, 0.98), p = line[min(line.length - 1, round(t * (line.length - 1)))], b = a + r(-1.5, 1.5), long = r(0.3, 0.68) * size, q = plus(p, [cos(b) * long, sin(b) * long, r(-0.12, 0.42)]); if (fine) w.tube(TWIG, [p, plus(mix(p, q, 0.55), [0, 0, 0.04]), q], [girth * 0.17, girth * 0.11, girth * 0.05], { sides: 4, caps: false }); ends.push([q, b]); if (fine) spray(w, LEAF, plus(mix(p, q, 0.45), [0, 0, 0.05]), r(0.15, 0.22) * size, heart, chance); }
  }
  for (const [p] of ends) for (let k = 0; k < 2; k++) spray(w, chance() < bloom ? BLOOM : LEAF, plus(p, [r(-0.2, 0.2) * size, r(-0.2, 0.2) * size, r(-0.12, 0.2) * size]), (fine ? r(0.19, 0.27) : r(0.26, 0.36)) * size, heart, chance);
  if (!guard) return;
  // The guard: twelve upright bars that spread toward the ground, held by rings.
  const at = (a, h) => { const s = 0.17 + 0.15 * smooth(0.62, 0.05, h); return [x + cos(a) * s, y + sin(a) * s, z + 0.05 + h]; };
  if (fine) { for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; w.tube(IRON, [0.03, 0.25, 0.42, 0.62, 1.82].map((h) => at(a, h)), 0.0055, { sides: 4, caps: false }); } for (const h of [0.08, 0.36, 0.66, 0.95, 1.24, 1.53, 1.8]) w.tube(IRON, steps(12).map((t) => at(t * 2 * PI, h)), 0.0065, { sides: 4, caps: false }); }
  else for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; w.tube(IRON, [0.03, 0.62, 1.82].map((h) => at(a, h)), 0.008, { sides: 3, caps: false }); }
  for (let i = 0; i < (fine ? 34 : 12); i++) { const a = i * 2.4, s = 0.24 + 0.62 * ((i * 0.618) % 1); tufts(w, [x + cos(a) * s, y + sin(a) * s * 0.7], r(0.1, 0.17), i); }
}

/** A shrub or a clipped yew: a lumpy body, and with `look` single sprays of leaves that break its outline. */
function shrub(w, [x, y], [rx, ry, high], z, seed, { look, count = 40, size = 0.17, body = NEEDLES, square: k = 1, foot = 0.1 } = {}, fine = true) {
  const chance = chances(seed * 331 + 7), n = fine ? 26 : 9, rows = fine ? 12 : 5, lump = (a, t) => 1 + 0.1 * sin(a * 3 + seed) * sin(t * 5 + seed) + 0.06 * sin(a * 7 + t * 9 + seed * 2), at = (i, j) => { const a = (i / n) * 2 * PI, t = sin((j / rows) * (PI / 2)), r = (foot > 0.5 ? (1 - t ** 3.2) ** 0.5 : sin(PI * min(1, 0.22 + t * 0.78)) ** 0.7) * lump(a, t), pull = (v) => Math.sign(v) * abs(v) ** k; return [x + rx * r * pull(cos(a)), y + ry * r * pull(sin(a)), z + high * t]; };
  w.soft(80, () => { for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const uv = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([e, f]) => [(e / n) * ceil(4 * (rx + ry)), 40 - (f / rows) * high * 1.6]); w.quad(body, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), { uv }); } });
  if (look) for (let i = 0; i < (fine ? count : count / 4); i++) { const p = at(chance() * n, chance() ** 0.8 * rows * 0.94); spray(w, look, p, size * (fine ? 1 : 1.6) * (0.7 + chance() * 0.5), [x, y, z + high * 0.4], chance); }
}

/** A lamp of the old town: a slim post, a cylinder of glass and a wide flat disc over it, held by a hoop. */
function lamp(w, [x, y], look, tall, fine, z = stand(x, y) - 0.03) {
  const n = fine ? 16 : 8, ring = (list, l = look, sides = n) => w.turned(l, [x, y], list.map(([r, h]) => [r, z + h]), { sides });
  ring([[0.062, 0], [0.062, 1.1], [0.05, 1.14], [0.045, tall - 0.75], [0.062, tall - 0.74], [0.062, tall - 0.62], [0.085, tall - 0.6], [0.085, tall - 0.57], [0.02, tall - 0.565]]);
  ring([[0.078, tall - 0.565], [0.078, tall - 0.24]], [LAMP, "#e6eae6"]);
  ring([[0.078, tall - 0.25], [0.13, tall - 0.235], [0.35, tall - 0.215], [0.352, tall - 0.205], [0.2, tall - 0.16], [0.12, tall - 0.13], [0.12, tall - 0.1], [0.001, tall - 0.085]], look, fine ? 24 : 10);
  if (fine) { for (const k of [-1, 1]) w.tube(look, [[x + k * 0.09, y, z + tall - 0.58], [x + k * 0.09, y, z + tall - 0.24]], 0.006, { sides: 5 }); w.tube(look, arc(0, tall - 0.12, 0.085, 0, 180, 10).map(([u, h]) => [x + u, y, z + h + (h > tall - 0.119 ? 0.05 : 0)]), 0.008, { sides: 6 }); w.block(DARK, wall([x, y], [1, 0], [0, -1]), -0.03, 0.03, z + 0.55, z + 0.85, 0, 0.066, { bevel: 0.004 }); }
}
/** Shows a part of the picture with all signs on a flat board. */
const board = (w, F, u0, u1, z0, z1, d, [a, b, c, e]) => w.quad([PICTURE, "#ffffff", P.signs, "#4a5670", SMOOTH], F(u0, z0, d), F(u1, z0, d), F(u1, z1, d), F(u0, z1, d), { uv: [[a, e], [c, e], [c, b], [a, b]] });

/** The signpost: six blades toward the town center on both sides, and two that point the other way. */
function signpost(w, fine) {
  const [x, y] = [14.42, -4], z = 4;
  w.turned(ZINC, [x, y], [[0.09, pavement(x, y) - 0.03], [0.09, 0.03], [0.038, 0.05], [0.038, z], [0.001, z + 0.02]], { sides: fine ? 12 : 6 });
  const both = (a, i, long) => { const t = [cos(a), sin(a)], h1 = 3.58 - i * 0.215, h0 = h1 - 0.2, F = wall([x, y], t, [t[1], -t[0]]), B = wall([x, y], [-t[0], -t[1]], [-t[1], t[0]]); w.block(BLUE, F, 0.03, long, h0, h1, -0.012, 0.012, { bevel: 0.002 }); w.block(BLUE, B, -long, -0.03, h0, h1, 0, 0.012, { bevel: 0.002 }); board(w, F, 0.05, long - 0.004, h0 + 0.004, h1 - 0.004, 0.0165, SHOW.blade(i)); board(w, B, 0.004 - long, -0.05, h0 + 0.004, h1 - 0.004, 0.0165, SHOW.behind(i)); };
  BLADES.forEach((_, i) => both(0.05, i, 0.9)); SHOW.left.forEach((spot, i) => { const a = i ? -2.6 : 2.7, t = [cos(a), sin(a)], F = wall([x, y], [-t[0], -t[1]], [-t[1], t[0]]), h1 = 3.62 - i * 0.215; w.block(BLUE, F, -0.9, -0.03, h1 - 0.2, h1, -0.012, 0.012, { bevel: 0.002 }); w.block(BLUE, wall([x, y], t, [t[1], -t[0]]), 0.03, 0.9, h1 - 0.2, h1, 0, 0.012, { bevel: 0.002 }); board(w, F, -0.896, -0.05, h1 - 0.196, h1 - 0.004, 0.0165, spot); });
}

/** A case with a plan of the town beside the lamp. */
function showcase(w, fine) {
  const c = [10.33, -5.28], z = square(...c), F = wall(c, unit([1, -0.16]), unit([-0.16, -1])), B = wall(c, unit([-1, 0.16]), unit([0.16, 1]));
  for (const u of [-0.4, 0.4]) w.box(STEEL, F(u, 0, 0).slice(0, 2), [0.055, 0.055], z - 0.05, z + 1.86, { turn: -9, bevel: fine ? 0.004 : 0 });
  for (const G of [F, B]) { w.block(DARK, G, -0.37, 0.37, z + 0.42, z + 1.78, 0, 0.03, { bevel: 0.004 }); w.sign([PICTURE, "#ffffff", P.plan, "#d8d3c0", SMOOTH], G, -0.335, 0.335, z + 0.47, z + 1.73, 0.036); }
}

/** The library's sign: a sheet of frosted glass between two square posts. */
function glassSign(w, fine) {
  const F = wall([28.1, 1.44], [0, 1], [1, 0]), B = wall([28.1, 1.44], [0, -1], [-1, 0]), z = pavement(28.1, 1.44);
  for (const u of [-0.68, 0.68]) { w.box(STEEL, [28.1, 1.44 + u], [0.06, 0.09], z - 0.05, z + 1.02, { bevel: fine ? 0.004 : 0 }); if (fine) for (const h of [0.6, 0.93]) w.box(ZINC, [28.1, 1.44 + u * 0.94], [0.075, 0.05], z + h - 0.025, z + h + 0.025, { bevel: 0.003 }); }
  w.block(PANE, F, -0.63, 0.63, z + 0.47, z + 0.99, -0.004, 0.004); board(w, F, -0.625, 0.625, z + 0.475, z + 0.985, 0.0085, SHOW.glass); w.face([SMOOTH, "#d8d2c0"], B, [[-0.625, z + 0.475], [0.625, z + 0.475], [0.625, z + 0.985], [-0.625, z + 0.985]], 0.0085);
}

/** A red bench with three seats of welded wire. It looks south. */
function bench(w, x, fine) {
  const y = -0.14, z = stand(x, y), n = fine ? 5 : 2, line = curve([[-0.3, 0.4], [-0.27, 0.45], [0, 0.415], [0.17, 0.42], [0.25, 0.52], [0.34, 0.8], [0.4, 0.83]], n);
  for (let i = -1; i <= 1; i++) {
    const [a, b] = [x + i * 0.61 - 0.285, x + i * 0.61 + 0.285];
    let far = 0;
    w.soft(60, () => line.slice(1).forEach(([d, h], k) => { const [e, g] = line[k], l = hypot(d - e, h - g); w.quad(WIRE, [a, y + e, z + g], [b, y + e, z + g], [b, y + d, z + h], [a, y + d, z + h], { uv: [[0, far], [2.85, far], [2.85, far + l * 5], [0, far + l * 5]] }); far += l * 5; }));
    if (fine) { for (const u of [a, b]) w.tube(COAT, line.map(([d, h]) => [u, y + d, z + h]), 0.008, { sides: 5 }); for (const [d, h] of [line[0], line.at(-1)]) w.tube(COAT, [[a, y + d, z + h], [b, y + d, z + h]], 0.008, { sides: 5 }); for (const u of [a + 0.1, b - 0.1]) w.tube(RED, [[u, y - 0.2, z + 0.41], [u, y + 0.16, z + 0.39]], 0.012, { sides: 5 }); }
  }
  w.box(RED, [x, y + 0.02], [1.86, 0.07], z + 0.31, z + 0.38, { base: true, bevel: fine ? 0.006 : 0 }); for (const u of [-0.56, 0.56]) { w.box(RED, [x + u, y + 0.02], [0.07, 0.07], z - 0.05, z + 0.32, { bevel: fine ? 0.006 : 0 }); if (fine) w.box(RED, [x + u, y + 0.02], [0.16, 0.16], z - 0.01, z + 0.012); }
}

/** The west end of the house: a low wall around a bed with yews, two benches in front, a bin, and a box where electric bicycles are charged. */
function west(m, w, fine) {
  masonry(w, [-7, 0.35], [-0.06, 0.35], 0.95, { tall: 0.092, stone: 0.25, cap: 0.1, deep: 0.26, seed: 4, low: 0.3, fine }); masonry(w, [-7, 3.1], [-7, 0.62], 0.95, { tall: 0.092, stone: 0.25, cap: 0.1, deep: 0.26, seed: 9, low: 0.3, fine });
  masonry(w, [-11, 0.35], [-10, 0.35], 0.95, { tall: 0.092, stone: 0.25, cap: 0.1, deep: 0.3, seed: 13, low: 0.3, fine });
  w.face(SOIL, (u, v, d) => [u, v, d], [[-6.76, 0.6], [-0.05, 0.6], [-0.05, 9.4], [-1.9, 9.4], [-1.9, 3.1], [-6.76, 3.1]], 0.86);
  for (const [spot, size, seed] of [[[-1.05, 2.3], [0.92, 1.05, 2.5], 3], [[-0.95, 4.8], [0.62, 0.68, 2.15], 5], [[-0.95, 7.05], [0.62, 0.7, 2.45], 8]]) shrub(w, spot, size, 0.75, seed, { look: YEW, count: 30, size: 0.15, foot: 1 }, fine);
  shrub(w, [-6.1, 1.6], [0.85, 0.8, 0.95], 0.72, 12, { look: LEAF, count: 46, size: 0.22 }, fine); shrub(w, [-3.7, 1.8], [1.5, 0.7, 0.45], 0.76, 15, { look: LEAF, count: 34, size: 0.19 }, fine);
  for (let i = 0; i < (fine ? 30 : 8); i++) { const t = (i * 0.618) % 1; tufts(w, [-6.5 + t * 6.1, 0.72 + ((i * 0.37) % 1) * 0.5], 0.16 + ((i * 0.77) % 1) * 0.1, i, () => 0.87); }
  bench(w, -4.88, fine); bench(w, -1.6, fine);
  const z = square(0.2, -0.46);
  w.box([PAINT, "#464b51"], [0.2, -0.46], [0.42, 0.3], z + 0.04, z + 0.98, { bevel: fine ? 0.025 : 0 }); w.box(DARK, [0.2, -0.46], [0.36, 0.24], z - 0.02, z + 0.05); for (const [dir, o] of [[[1, 0], [0, -1]], [[0, -1], [-1, 0]]]) { const F = wall([0.2, -0.46], dir, o), d = o[0] ? 0.214 : 0.154, h = o[0] ? 0.08 : 0.14; w.quad([ROUGH, "#101112"], F(-h, z + 0.76, d), F(h, z + 0.76, d), F(h, z + 0.88, d), F(-h, z + 0.88, d)); w.quad(DARK, F(-h - 0.05, z + 0.68, d), F(h + 0.05, z + 0.68, d), F(h + 0.05, z + 0.69, d), F(-h - 0.05, z + 0.69, d)); }
  const F = wall([-0.52, 0.98], [0, -1], [-1, 0]); w.box([PAINT, "#e4e7e6"], [-0.28, 0.98], [0.48, 0.72], 0.86, 1.88, { bevel: fine ? 0.012 : 0 }); board(w, F, -0.34, 0.34, 0.9, 1.84, 0.006, SHOW.box);
}

/** Between the two bays: clipped yew and shrubs with white flowers, and the wall in front of the eastern bay. */
function between(w, fine) {
  const z = (x, y) => stand(x, y) - 0.05;
  shrub(w, [12.42, -0.75], [0.55, 0.6, 1.4], z(12.4, -0.75), 21, { foot: 1, square: 0.7 }, fine); shrub(w, [13.42, -0.7], [0.56, 0.55, 1.12], z(13.4, -0.7), 23, { look: LEAF, count: 34, size: 0.15, foot: 1, square: 0.8 }, fine); shrub(w, [14.7, -0.78], [0.72, 0.62, 1.42], z(14.7, -0.78), 27, { look: LEAF, count: 56, size: 0.17, foot: 1, square: 0.8 }, fine);
  if (fine) { const c = chances(77); for (let i = 0; i < 26; i++) { const a = PI + c() * PI, t = 0.3 + c() * 0.62, k = (1 - t ** 3.2) ** 0.5, p = [14.7 + cos(a) * 0.76 * k, -0.78 + sin(a) * 0.66 * k, z(14.7, -1) + 1.42 * t]; w.turned([PAINT, "#f4f2ea"], p.slice(0, 2), [[0.001, p[2] - 0.02], [0.034, p[2]], [0.001, p[2] + 0.012]], { sides: 6 }); } }
  masonry(w, [13.45, -4.15], [18.35, -4.15], 0.86, { seed: 21, low: -0.12, fine }); for (let i = 0; i < (fine ? 22 : 6); i++) tufts(w, [13.6 + ((i * 0.618) % 1) * 4.8, -4.22], 0.05 + ((i * 0.37) % 1) * 0.07, i, pavement);
}

/** A post of steel with a slanted top, against cars on the pavement. */
const bollard = (w, [x, y], fine) => { const z = pavement(x, y), n = fine ? 12 : 6, r = 0.042, at = (i, h) => { const a = (i / n) * 2 * PI; return [x + r * cos(a), y + r * sin(a), z + h + (h ? sin(a) * 0.03 : -0.04)]; }; w.soft(50, () => { for (let i = 0; i < n; i++) w.quad(STEEL, at(i, 0), at(i + 1, 0), at(i + 1, 0.93), at(i, 0.93)); }); for (let i = 1; i + 1 < n; i++) w.tri(STEEL, at(0, 0.93), at(i, 0.93), at(i + 1, 0.93)); if (fine) w.turned(DARK, [x, y], [[r + 0.001, z + 0.78], [r + 0.003, z + 0.785], [r + 0.003, z + 0.815], [r + 0.001, z + 0.82]], { sides: n }); };

/** The terrace of the café beside the entrance, about as in the photos: two sofas, tables with chairs, folded sunshades and plants in pots. */
function terrace(w, fine) {
  const b = fine ? 0.03 : 0;
  // Each thing stands on the ground at its own spot, because the terrace falls 2 cm on every meter.
  const part = (look, [x, y], turn, [u, v], size, h0, h1, o = {}) => { const z = pavement(x, y), [c, s] = [cos((turn * PI) / 180), sin((turn * PI) / 180)]; w.box(look, [x + u * c - v * s, y + u * s + v * c], size, z + h0, z + h1, { turn, bevel: b, size: look[0] === RELIEF ? 0.28 : undefined, ...o }); };
  const sofa = (spot, turn, wide) => { part(WICKER, spot, turn, [0, 0], [wide, 0.78], 0.05, 0.4); part(WICKER, spot, turn, [0, 0.33], [wide, 0.14], 0.38, 0.84); for (const k of [-1, 1]) part(WICKER, spot, turn, [k * (wide / 2 - 0.07), -0.05], [0.14, 0.7], 0.38, 0.62); const n = round((wide - 0.28) / 0.75), l = (wide - 0.3) / n; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * l; part(CLOTH, spot, turn, [u, -0.07], [l - 0.02, 0.64], 0.4, 0.52, { bevel: fine ? 0.035 : 0 }); part(CLOTH, spot, turn, [u, 0.21], [l - 0.06, 0.12], 0.52, 0.86, { bevel: fine ? 0.035 : 0 }); } };
  sofa([32.97, 2.68], 192, 2.35); sofa([32.05, 4.3], 102, 1.4); sofa([33.9, 5.35], 12, 0.85); const low = [32.8, 3.65]; part(TOP, low, 12, [0, 0], [1.1, 0.65], 0.44, 0.47, { bevel: 0, base: true }); for (const [u, v] of [[-0.48, -0.26], [0.48, -0.26], [0.48, 0.26], [-0.48, 0.26]]) part(FRAME, low, 12, [u, v], [0.04, 0.04], 0, 0.44, { bevel: 0 });
  const chair = (spot, turn) => {
    part(WOVEN, spot, turn, [0, 0], [0.46, 0.44], 0.42, 0.45, { bevel: 0, base: true }); part(WOVEN, spot, turn, [0, 0.23], [0.46, 0.03], 0.45, 0.92, { bevel: 0 });
    const [c, s] = [cos((turn * PI) / 180), sin((turn * PI) / 180)], z = pavement(...spot), at = (u, v, h) => [spot[0] + u * c - v * s, spot[1] + u * s + v * c, z + h];
    if (!fine) { for (const k of [-1, 1]) for (const v of [-0.22, 0.24]) w.tube(FRAME, [at(k * 0.21, v, 0), at(k * 0.21, v, 0.44)], 0.014, { sides: 3, caps: false }); return; }
    for (const k of [-1, 1]) { w.tube(FRAME, [at(k * 0.24, -0.24, 0), at(k * 0.24, -0.2, 0.64), at(k * 0.24, 0.24, 0.66)], 0.011, { sides: 5 }); w.tube(FRAME, [at(k * 0.23, 0.3, 0), at(k * 0.23, 0.23, 0.44), at(k * 0.23, 0.26, 0.94)], 0.011, { sides: 5 }); }
  };
  for (const [x, y, turn, seats] of [[38, 3.3, 3, 4], [39.9, 4.4, 8, 3], [36.4, 5.5, -4, 4], [38.5, 6.4, 5, 3], [34.5, 6.9, 0, 2]]) {
    part(TOP, [x, y], turn, [0, 0], [0.8, 0.8], 0.72, 0.75, { bevel: 0, base: true }); const z = pavement(x, y); w.turned(FRAME, [x, y], [[0.03, z + 0.03], [0.03, z + 0.72]], { sides: fine ? 8 : 4 }); part(FRAME, [x, y], turn, [0, 0], [0.55, 0.05], 0, 0.03, { bevel: 0 }); part(FRAME, [x, y], turn, [0, 0], [0.05, 0.55], 0, 0.03, { bevel: 0 });
    for (let i = 0; i < seats; i++) { const a = turn + i * 90 + ((i * 37 + x * 11) % 14) - 7, r = 0.7; chair([x + r * sin((-a * PI) / 180), y + r * cos((a * PI) / 180)], a); }
  }
  // A tall table on folding legs of white steel.
  part(WHITE, TALL, 24, [0, 0], [1.25, 0.7], 1.14, 1.18, { bevel: fine ? 0.012 : 0, base: true });
  { const [x, y] = TALL, [c, s] = [cos((24 * PI) / 180), sin((24 * PI) / 180)], at = (u, v, h) => [x + u * c - v * s, y + u * s + v * c, pavement(x, y) + h]; for (const v of [-0.3, 0.3]) for (const k of [-1, 1]) w.tube(WHITE, [at(-0.42 * k, v + k * 0.015, 0), at(0.42 * k, v + k * 0.015, 1.14)], 0.014, { sides: fine ? 6 : 3 }); if (fine) for (const [u, h] of [[-0.36, 0.09], [0.36, 0.09]]) w.tube(WHITE, [at(u, -0.3, h), at(u, 0.3, h)], 0.011, { sides: 5 }); }
  // Sunshades, folded: their cloth hangs in deep pleats around the pole.
  for (const [[x, y], look, tall] of [[[34.75, 4.15], GREEN, 3.85], [[33.4, 4.2], GRAY, 2.95]]) {
    const z = pavement(x, y), n = fine ? 24 : 8, line = [[0.03, tall], [0.08, tall - 0.12], [0.13, tall - 0.6], [0.17, tall - 1.2], [0.16, tall - 1.6], [0.12, tall - 1.66], [0.23, tall - 1.95], [0.2, tall - 2.08]], at = ([r, h], i) => { const a = (i / n) * 2 * PI, s = r * (i % 2 ? 0.72 : 1.12); return [x + s * cos(a), y + s * sin(a), z + h]; };
    w.soft(30, () => line.slice(1).forEach((q, k) => { for (let i = 0; i < n; i++) w.quad(look, at(q, i), at(q, i + 1), at(line[k], i + 1), at(line[k], i)); })); w.turned(WHITE, [x, y], [[0.024, z], [0.024, z + tall - 1.9]], { sides: 8 }); w.turned(WHITE, [x, y], [[0.02, z + tall - 0.02], [0.03, z + tall + 0.03], [0.001, z + tall + 0.06]], { sides: 8 }); w.box([ROUGH, "#8b8d8d"], [x, y], [0.55, 0.55], z, z + 0.08, { bevel: b / 2 });
  }
  const pot = ([x, y], look, r, h) => { const z = pavement(x, y); w.turned(look, [x, y], [[r * 0.68, z - 0.01], [r, z + h - 0.05], [r * 1.07, z + h - 0.05], [r * 1.07, z + h], [r * 0.95, z + h], [r * 0.93, z + h - 0.05]], { sides: fine ? 18 : 8 }); w.turned(SOIL, [x, y], [[r * 0.94, z + h - 0.05], [0.001, z + h - 0.04]], { sides: fine ? 18 : 8 }); };
  // A thin tree in a pot beside the steps, a loose bush in the large pot, and flowers.
  const slim = [30.9, 5.0]; pot(slim, BLACK, 0.22, 0.45); shrub(w, slim, [0.26, 0.26, 0.5], pavement(...slim) + 0.4, 37, { look: LEAF, count: 18, size: 0.14 }, fine); hawthorn(w, slim, 31, { tall: 1.95, reach: 0.34, girth: 0.018, guard: false, bloom: 0, twigs: 3, size: 0.62 }, fine);
  for (const [spot, seed] of [[[34.82, 3.12], 41], [[40.4, 2.2], 43]]) { pot(spot, POT, 0.31, 0.53); hawthorn(w, spot, seed, { tall: 0.62, reach: 0.44, girth: 0.02, guard: false, bloom: 0, twigs: 3, size: 0.72 }, fine); shrub(w, spot, [0.27, 0.27, 0.3], pavement(...spot) + 0.48, seed, { look: LEAF, count: 16, size: 0.14 }, fine); }
  for (const [spot, seed] of [[[35.1, 3.65], 51], [[37.3, 2.1]]]) { pot(spot, seed ? WHITE : BLACK, 0.15, 0.26); shrub(w, spot, [0.18, 0.18, 0.2], pavement(...spot) + 0.22, seed ?? 9, { look: BLOOM, count: 16, size: 0.09 }, fine); }
}

/** The big letters in the west: weathering steel on a long base, each 2 m tall and 45 cm deep. */
const curveOf = (x, y, rx, ry, k, n, from = 0, to = 2 * PI) => steps(n).map((t) => { const a = from + (to - from) * t; return [x + rx * Math.sign(cos(a)) * abs(cos(a)) ** k, y + ry * Math.sign(sin(a)) * abs(sin(a)) ** k]; });
function letters(w, light, phone) {
  const n = light ? 10 : phone ? 16 : 36, a = [-22, -10.7], t = unit([5.6, 5.1]), F = wall(a, t, [t[1], -t[0]]), z = square(-19.2, -8.1), long = 7.57, tall = 2, wide = 1.33;
  const E = { ring: [[0, 0], [1.22, 0], [1.22, 0.42], [0.46, 0.42], [0.46, 0.8], [1.08, 0.8], [1.08, 1.2], [0.46, 1.2], [0.46, 1.58], [1.22, 1.58], [1.22, 2], [0, 2]] }, L = { ring: [[0, 0], [1.15, 0], [1.15, 0.43], [0.47, 0.43], [0.47, 2], [0, 2]] };
  const O = { ring: curveOf(wide / 2, tall / 2, wide / 2, tall / 2, 0.86, n).slice(1), hole: curveOf(wide / 2, tall / 2, 0.21, 0.56, 0.75, n).slice(1) }, D = { ring: [[0, 0], [0.55, 0], ...curveOf(0.55, 1, 0.78, 1, 0.8, n / 2, -PI / 2, PI / 2).slice(1, -1), [0.55, 2], [0, 2]], hole: [[0.46, 0.44], [0.55, 0.44], ...curveOf(0.55, 1, 0.33, 0.56, 0.8, n / 2, -PI / 2, PI / 2).slice(1, -1), [0.55, 1.56], [0.46, 1.56]] };
  const up = z + 0.24, [front, back] = [-0.32, -0.77];
  // The base: a flat box of the same steel on hidden feet.
  const B = (u0, u1, d0, d1, h0, h1, look) => w.block(look, F, u0, u1, z + h0, z + h1, d0, d1, { bevel: light ? 0 : 0.004, size: 1.6 });
  B(0, long, -1.2, 0, 0.03, 0.19, SHADED); w.quad(RUST, F(0, z + 0.19, -0.004), F(long, z + 0.19, -0.004), F(long, z + 0.19, -1.2), F(0, z + 0.19, -1.2), { uv: [[0, 0], [long / 1.6, 0], [long / 1.6, 0.75], [0, 0.75]] }); w.quad(SHADED, F(long, z + 0.03, -1.2), F(0, z + 0.03, -1.2), F(0, z + 0.19, -1.2), F(long, z + 0.19, -1.2), { uv: [[0, 0.1], [long / 1.6, 0.1], [long / 1.6, 0], [0, 0]] });
  if (!light && !phone) for (let i = 0; i < 9; i++) w.tube(STEEL, [F(0.25 + i * 0.88, z + 0.12, 0), F(0.25 + i * 0.88, z + 0.12, 0.006)], 0.011, { sides: 6 });
  [O, E, L, D, E].forEach(({ ring, hole }, i) => {
    const u = 0.16 + i * 1.47, move = (list) => list.map(([p, q]) => [p + u, q + up]), outline = move(ring), inside = hole && move(hole), R = wall(F(0, 0, back), t.map((v) => -v), [-t[1], t[0]]);
    w.face(RUST, F, outline, front, { holes: inside ? [inside] : [], size: 1.6 }); w.face(RUST, R, outline.map(([p, q]) => [-p, q]), 0, { holes: inside ? [inside.map(([p, q]) => [-p, q])] : [], size: 1.6 });
    const rim = (list, out) => w.soft(32, () => { let far = 0; list.forEach((p, k) => { const q = list[(k + 1) % list.length], l = hypot(...sub(q, p)), four = [F(...p, front), F(...p, back), F(...q, back), F(...q, front)], uv = [[0, far], [0.28, far], [0.28, far + l / 1.6], [0, far + l / 1.6]]; if (out) w.quad(SHADED, ...four, { uv }); else w.quad(SHADED, four[3], four[2], four[1], four[0], { uv: [uv[3], uv[2], uv[1], uv[0]] }); far += l / 1.6; }); });
    rim(outline, true); if (inside) rim(inside, false);
    for (const p of [0.3, 0.95]) B(u + p, u + p + 0.14, -0.7, -0.4, 0.19, 0.27 + (hole && ring === O.ring ? 0.05 : 0), STEEL);
  });
  if (light) return;
  // Planters of planks at both ends and behind the letters.
  for (const [[x, y], turn, seed] of [[[-15.2, -4.1], 42, 61], [[-23.4, -11.5], 40, 63], [[-21.8, -5.7], 42, 65]]) { const g = square(x, y); w.box(WOOD, [x, y], [0.95, 0.95], g - 0.04, g + 0.58, { turn, size: 0.6, bevel: phone ? 0 : 0.006 }); w.box(SOIL, [x, y], [0.86, 0.86], g + 0.5, g + 0.585, { turn }); shrub(w, [x, y], [0.42, 0.42, 0.7], g + 0.5, seed, { look: LEAF, count: 18, size: 0.19 }, !phone); }
}

const HAWTHORNS = [[[-2.15, -4.5], 3], [[2.45, -4.6], 7], [[7.15, -4.7], 11], [[12.2, -4.75], 16]], POSTS = [[21.9, -2.95], [26, -1.85], [34.5, -0.75], [36.95, -0.45], [39.4, -0.2]];
/** From far away: the tall stone, the walls, the letters and the trees. */
function far(m, w) {
  stele(m, { quad() {} }, false); letters(w, true);
  w.box([ROUGH, "#aaa69c"], [15.9, -4], [4.9, 0.3], -0.1, 0.86); w.box([ROUGH, "#aaa69c"], [-3.5, 0.5], [7, 0.3], 0.3, 0.95);
  for (const [[x, y], seed] of HAWTHORNS) { const z = square(x, y); w.box(BARK, [x, y], [0.13, 0.13], z, z + 2.2); w.turned([ROUGH, "#5f7336"], [x, y], [[0.3, z + 2], [1.25, z + 2.6], [1.3, z + 3.2], [0.7, z + 3.9], [0.001, z + 4.1]], { sides: 7, from: seed }); }
  for (const [x, y, rx, ry, h] of [[-1.05, 2.45, 1, 1.2, 3.2], [-0.95, 4.75, 0.75, 0.85, 2.9], [-0.95, 7.05, 0.8, 0.9, 3.2], [12.9, -0.72, 1, 0.55, 1.6], [14.7, -0.78, 0.7, 0.6, 1.65]]) w.box([ROUGH, "#3a5228"], [x, y], [rx * 1.7, ry * 1.7], 0.2, h);
}
function draw(m, light, phone) {
  const w = pen(m), fine = !phone;
  if (light) return far(m, w);
  paving(m, w, fine); stele(m, w, fine); west(m, w, fine); between(w, fine); showcase(w, fine); signpost(w, fine); glassSign(w, fine); terrace(w, fine); letters(w, false, phone);
  for (const [spot, seed] of HAWTHORNS) hawthorn(w, spot, seed, { tall: 2 + (seed % 3) * 0.12, reach: 1.35 + (seed % 4) * 0.12 }, fine);
  lamp(w, [10.45, -5.5], DARK, 4.75, fine); lamp(w, [31.75, -0.5], ZINC, 4.3, fine); lamp(w, [-16.7, -23.3], DARK, 4.4, fine);
  for (const spot of POSTS) bollard(w, spot, fine);
  if (fine) { const c = chances(5); for (let i = 0; i < 44; i++) { const x = 0.6 + c() * 26; if (abs(x - 9.61) > 2.1 && abs(x - 17.42) > 2.1 && (x < 11.7 || x > 15.4)) tufts(w, [x, -0.1 - c() * 0.04], 0.035 + c() * 0.05, i); } }
}

/** The laser scan took two lamps for trees, and the blue spruce beside the parking lot is a conifer. */
function trees() {
  const file = `${FOLDER}trees.bin`, bytes = readFileSync(file), all = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), kept = [], near = (i, spot, r) => hypot(...sub([all[i] / 2, all[i + 1] / 2], onMap(spot))) < r;
  for (let i = 0; i < all.length; i += 3) { if (near(i, [-16.7, -23.3], 1) || near(i, [40.8, -6], 1)) continue; kept.push(all[i], all[i + 1], near(i, [-13.2, 1.4], 1) && shapeIn(all[i + 2]) !== CONE ? withShape(tallOf(all[i + 2]), CONE) : all[i + 2]); }
  writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer));
}

await putOnMap("stadtbuecherei-platz", {
  name: "Platz an der Stadtbücherei Oelde", open: true, spot: toPark([6, -5]), source: "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0", phone: true, fine: 0.004,
  notes: "Positions from the aerial photo of March 2026. Heights and looks are measured in CC0 photos by GeorgDerReisende, three photos that LordV1st sent, and views in the Architektur-Bildarchiv, none of which are in this repository. Assumed: what the signpost says, the plan in the case, the exact branches of the trees, the plants, and where the café's sofas, tables and sunshades stand, which changes with the season. The step at the curb is lower than in reality, because the map's ground is smooth there.",
  draw,
}, pictures);
trees();
