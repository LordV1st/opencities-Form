// The Bewegungspark on Bergelerweg in Oelde, drawn in code and put on the map: parkour, calisthenics, two streetball courts, the ball court, the climbing boulders and the pump track.
// Outlines and spots are read from the state's aerial photo of March 2026 (Geobasis NRW, 10 cm). Heights come from the state's surface model of the same month, from the shadows in that photo, and from four photos of 27 December 2026 whose viewpoints were worked out from the outlines.
// The people, stickers and logos in the photos are left out on purpose, and the photos themselves are not in the repository.
// Run with: node site/scripts/art/oelde-park.mjs [names]. Surfaces follow the map's ground, so run it again after oelde-park-ground.mjs.
import { DATA, heights } from "./oelde-park-data.mjs";
import { chances, cloud, DULL, fromSvg, ground, LAMP, leaves, METAL, PAINT, painted, paving, PICTURE, putOnMap, sandstone, STONE, tuft, wires, wood } from "./oelde-park-kit.mjs";
import { ball, egg, join, noise } from "./sculpt.mjs";

const { PI, atan2, ceil, cos, hypot, max, min, sin } = Math;
const SOURCE = "https://www.opengeodata.nrw.de/produkte/geobasis/hm/bdom50_las/bdom50_las/";

// Colors in typical daylight, from the photos.
const TUBE = "#434b52", WHITE = "#e6e3da", CREAM = "#cfc7b4", ZINC = "#a9afb1", GREEN = "#2f5e4a", SOIL = "#5d4a3c", DARK = "#33383b";
const PLAN = [["yellow", "#e2b45c"], ["asphalt", "#8b8d90"]];

// The pictures, by number.
const P = { dark: 0, light: 1, grid: 2, green: 3, gold: 4, rust: 5, cream: 6, log: 7, wire: 8, grass: 9, tall: 10, hedge: 11, info: 12, rules: 13, board: 14, face: 15 };
/** A small plan of the park for its boards, drawn from the same outlines. */
const plan = (x, y, k) => {
  const at = (r) => r.map(([a, b]) => `${(x + (a - 36) * k).toFixed(1)},${(y + (b + 14) * k).toFixed(1)}`).join(" "), shape = (r, c) => `<polygon points="${at(r)}" fill="${c}"/>`;
  return `<rect x="${x}" y="${y}" width="${132 * k}" height="${126 * k}" fill="#cfe0b4"/>${shape([[50.7, 50.4], [65.4, 12], [112, 29.8], [97.4, 67.8]], "#c9836f")}${shape(LIGHT, "#e9e5da")}${shape(DATA.areas.yellow, PLAN[0][1])}${shape(FITNESS, "#d9714a")}${shape(KHAKI, "#b9b09b")}${shape(BLUE, "#5b8fc4")}${shape(DATA.areas.asphalt, PLAN[1][1])}${DATA.areas.islands.map((r) => shape(r, "#cfe0b4")).join("")}${shape(CHIPS, "#d9b98f")}`;
};
const words = (x, y, size, color, text, more = "") => `<text x="${x}" y="${y}" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" font-size="${size}" fill="${color}" ${more}>${text}</text>`, rows = (x, y, w, n, step, c = "#9aa09c") => Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * step}" width="${w * (0.72 + 0.28 * Math.abs(sin(i * 2.7 + x)))}" height="${step * 0.36}" fill="${c}"/>`).join("");

// 1. Outlines in park meters, see oelde-park-data.mjs.
const KHAKI = [[41, 68.6], [43.7, 62.2], [54.8, 63.3], [56, 69.1], [56, 75.2], [41, 75.2]], BLUE = [[41, 75.2], [56, 75.2], [56, 80], [55.3, 87], [43.3, 86.8], [41, 80.3]];
const FITNESS = [[60.5, 69.2], [68.4, 71.4], [70.9, 74], [66.4, 79.4], [58.5, 79.5], [58.1, 72.1]];
const LIGHT = [[43.7, 62], [41.6, 61.5], [38.5, 65.5], [37.3, 68.5], [38.8, 75], [37.7, 81.5], [41.9, 89.4], [48.2, 89.2], [58.1, 93.4], [59, 99.4], [61.3, 101.7], [62.3, 93.8], [58.2, 88.9], [58.8, 81], [58.3, 79.5], [58.1, 72.1], [60.5, 69.2], [68.4, 71.4], [71.1, 73.7], [75.8, 76.8], [80.1, 76], [85.5, 78], [85.3, 79], [94, 82], [94.6, 83.3], [92, 96.1], [97.1, 92.1], [97.3, 81.7], [100.8, 80.2], [105.7, 84.9], [105.4, 87.1], [110.8, 91.7], [116.4, 87.2], [103.8, 76.3], [105.4, 72], [103.1, 71.4], [100, 74], [99, 76.6], [97, 79], [88.6, 76.2], [86, 74.9], [60.4, 65.4], [55.8, 64.1], [54.8, 63.4], [56, 69.1], [56, 80], [55.3, 87], [43.3, 86.8], [41, 80.3], [41, 68.6]];
const EAST = [[85.3, 79], [94, 82], [94.6, 83.3], [92, 96.1], [91, 100], [86.5, 103.7], [83.5, 102.5], [83, 94.6], [86.6, 93.7], [87.3, 85], [84.8, 81.4]], WEST = [[62.4, 93.8], [66.2, 89.7], [68.6, 91.2], [67.8, 92.6], [66.2, 97.2], [72.8, 104.3], [72.3, 106.8], [71.7, 108.1], [61.3, 104.2]];
const GRAY = [[[87.4, 71.2], [89.1, 71.7], [88.5, 76.1], [86.1, 74.9]], [[56.7, 59.8], [60.7, 61.1], [60.3, 65.4], [55.8, 64.1]], [[43.7, 52.9], [46.5, 54.6], [44.1, 61.9], [41.6, 61.4], [40.9, 58.6]]];
const VERGE = [[[105.4, 87.1], [106.1, 86.7], [111.4, 91.2], [110.8, 91.8]], [[103.8, 76.3], [104.3, 75.8], [117, 86.7], [116.4, 87.2]], [[110.8, 91.8], [116.4, 87.2], [115.8, 86.7], [110.3, 91.2]]];
const CHIPS = [[115.8, 54.6], [120.5, 58], [122.2, 60.5], [112.9, 70.1], [107.6, 68.3], [109.5, 63.5]], REST = [[107.6, 68.3], [112.9, 70.1], [116.8, 66.8], [118.5, 69.2], [115.7, 73.2], [107.8, 70.6]], PING = [[114.4, 78.8], [118.2, 75.2], [121.9, 78.1], [117.7, 81.9]];
const BEDS = [
  { ring: [[58.9, 81], [66.4, 80.6], [71.2, 74.5], [75.1, 76.9], [73.3, 81], [67.6, 89], [66.2, 89.3], [62.3, 93.4], [58.5, 88.6]], many: 128, tall: 0.1 },
  { ring: [[89.5, 72.4], [97.4, 75], [98.4, 76.6], [97, 78.4], [89.2, 75.8]], many: 38, tall: 0.12 },
  { ring: [[97.8, 91.2], [97.8, 82.1], [100.8, 80.8], [104.8, 84.6], [104.4, 88], [101.8, 90.6]], many: 78, tall: 0.16 },
  { ring: [[43.8, 89.8], [48.3, 89.7], [57.8, 93.9], [58.7, 99.8], [55, 99.8], [49, 98], [45, 94]], many: 76, tall: 0.1 },
];

// 2. Everything that stands in the park.
const pic = (n, usual, tint = "#ffffff", under = DULL) => [PICTURE, tint, n, usual, under];
const stone = { green: pic(P.green, "#98a294", "#ffffff", STONE), gold: pic(P.gold, "#c6ac74", "#ffffff", STONE), rust: pic(P.rust, "#a8713f", "#ffffff", STONE), cream: pic(P.cream, "#c3b9a4", "#ffffff", STONE) };
const timber = pic(P.log, "#97897b"), tube = [METAL, TUBE], white = [PAINT, WHITE];
/** Heights above the ground turn into heights above the map's zero. The yellow floor and the asphalt have the measured shape, and everything else follows the map's ground. */
const yellow = (x, y) => heights(x, y) + 0.02, on = (up) => ([x, y, h = 0]) => [x, y, up(x, y) + h];

function parkour(m, light) {
  const Y = on(yellow), G = on((x, y) => ground(x, y) + 0.03), low = (ring, up = heights) => min(...ring.map((p) => up(...p))) - 0.12, foot = (ring, up = heights) => ring.reduce((t, p) => t + up(...p), 0) / ring.length;
  // Sandstone blocks: outline, height, stone, and how much narrower they are at the top.
  const rocks = [
    [[[79.2, 80.4], [80.3, 80.6], [80.25, 81.6], [79.25, 81.5]], 1.9, "green", 0.12], [[[73.9, 85.35], [76.8, 85.3], [76.85, 86.25], [73.9, 86.25]], 0.75, "cream", 0.05, { faces: { 1: stone.rust } }],
    [[[79.6, 87.0], [80.2, 85.7], [82.2, 85.3], [82.5, 86.0]], 1.0, "rust", 0.05], [[[83.2, 87.7], [84.2, 85.7], [85.3, 86.1], [84.9, 87.9]], 1.25, "rust", 0.05],
    [[[80.4, 90.7], [81.2, 89.1], [84.3, 90.2], [83.7, 91.6]], 0.85, "rust", 0.06, { cap: stone.green }], [[[76.8, 92.1], [77.0, 91.0], [77.9, 91.1], [77.8, 92.1]], 1.3, "gold", 0.93],
    [[[73.3, 92.2], [74.2, 91.3], [75.4, 92.3], [74.6, 93.1]], 0.8, "cream", 0.32, { faces: { 3: stone.rust } }], [[[74.4, 96.05], [74.6, 95.0], [76.4, 94.8], [76.75, 95.6], [76.05, 96.1]], 2.05, "gold", 0.05, { faces: { 2: stone.green }, tops: 1 }],
    [[[69, 95.6], [70.5, 95.6], [70.6, 96.6], [68.9, 96.6]], 1.9, "cream", 0.16], [[[75.85, 98.35], [76.85, 98.3], [77.0, 99.45], [76.0, 99.5]], 1.75, "green", 0.34, { faces: { 2: stone.cream } }],
    [[[76.6, 101.4], [77.4, 101.45], [77.35, 102.95], [76.5, 102.9]], 2.9, "green", 0.13], [[[72.8, 101.1], [74.2, 100.9], [74.1, 102.1], [72.8, 102.0]], 2.25, "rust", 0.1, { faces: { 0: stone.green, 3: stone.green } }],
    [[[65.0, 99.3], [65.6, 99.1], [67.0, 101.6], [66.5, 101.9]], 1.2, "green", 0.04], [[[66.2, 97.3], [66.8, 97.2], [68.5, 99.1], [68.1, 99.5]], 1.0, "cream", 0.05, { faces: { 1: stone.rust } }],
    [[[63.9, 102.5], [64.35, 102.3], [64.9, 103.4], [64.45, 103.6]], 0.4, "cream", 0.03], [[[83.2, 82.4], [87.6, 84.0], [87.5, 84.65], [83.2, 83.15]], 1.0, "cream", 0.04, { cap: stone.green }],
    [[[80.9, 94.0], [83.0, 93.75], [83.0, 94.4], [81.0, 94.6]], 0.72, "cream", 0.03], [[[83.02, 93.72], [86.7, 93.5], [86.62, 94.1], [83.1, 94.4]], 0.74, "cream", 0.03, { faces: { 1: stone.green } }],
    ...[0, 1, 2, 3].map((i) => [[[82.6, 94.45 + i * 0.7], [83.1, 94.45 + i * 0.7], [83.08 - (i === 3 ? 0.12 : 0), 95.13 + i * 0.7], [82.62, 95.13 + i * 0.7]], 0.72 - i * 0.012, "green", 0.02 + (i === 3 ? 0.1 : 0), { faces: { 1: stone.cream } }]),
    [[[90.5, 87.8], [91.65, 87.6], [91.8, 88.6], [90.6, 88.85]], 1.05, "rust", 0.06, { cap: stone.gold }],
    // Low steps.
    [[[83.1, 99.85], [83.5, 99.8], [83.65, 100.85], [83.25, 100.95]], 0.3, "green", 0.02], [[[84.3, 95.75], [85.15, 95.7], [85.2, 96.05], [84.35, 96.1]], 0.22, "green", 0.03], [[[87.8, 95.75], [88.75, 95.8], [88.72, 96.25], [87.8, 96.2]], 0.26, "gold", 0.02, { cap: stone.green }], [[[89.3, 96.35], [90.3, 96.4], [90.28, 96.85], [89.28, 96.8]], 0.26, "gold", 0.02, { cap: stone.green }],
    [[[89.85, 82.95], [91.0, 82.55], [91.1, 82.85], [89.95, 83.3]], 0.32, "cream", 0.02], [[[90.65, 85.05], [91.9, 84.8], [91.95, 85.25], [90.7, 85.5]], 0.38, "cream", 0.02], [[[71.45, 85.4], [71.9, 85.3], [72.0, 86.35], [71.6, 86.4]], 0.4, "cream", 0.05],
    ...[[78.75, 97.85], [78.6, 98.95], [72.1, 91.35], [72.1, 92.55], [73.3, 93.1], [75.5, 81.2], [74.6, 82.4], [86.4, 81.7], [88.35, 81.8], [92.9, 83.5], [88.85, 87.2], [89.35, 86.4], [87.9, 91.95], [84.6, 99.2], [66, 92.7], [64.2, 95.4], [66.4, 104.1], [68.4, 104.1]].map(([x, y], i) => [[[x - 0.2, y - 0.14], [x + 0.2, y - 0.14], [x + 0.2, y + 0.14], [x - 0.2, y + 0.14]], 0.2 + (i % 3) * 0.04, ["green", "gold", "cream"][i % 3], 0.03]),
  ];
  for (const [ring, tall, name, top, o = {}] of rocks) {
    if (light && tall < 0.35) continue;
    const base = foot(ring), small = tall < 0.45, high = base + tall;
    m.rock(stone[name], ring, low(ring), high, { rough: light ? 0 : small ? 0.015 : 0.06, step: light ? 9 : small ? 0.5 : 0.34, top, size: small ? 1.1 : 1.7, ...o, tops: o.tops && ring.map((_, i) => high - (i === 0 || i === 4 ? 0.12 : i === 1 ? 0.05 : 0)) });
  }
  // Walls to sit on, around the beds.
  const seats = [[[58.4, 79.8], [66.4, 80.3]], [[66.6, 79.4], [71.2, 74], [75.6, 76.7], [73.6, 81]], [[62.5, 93.8], [66.2, 89.8], [68.5, 91.1]], [[89.2, 72.2], [88.9, 75.95], [97, 78.75], [98.7, 76.7]], [[97.4, 91.5], [97.4, 81.95], [100.8, 80.45], [105.5, 84.8]], [[48.3, 89.3], [58, 93.5], [59.1, 100]]];
  for (const line of seats) line.slice(1).forEach((b, i) => {
    const a = line[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = ceil(l / 2.1), at = (t) => [0, 1].map((j) => a[j] + (b[j] - a[j]) * t), all = max(...[0, 0.25, 0.5, 0.75, 1].map((t) => ground(...at(t))));
    for (let k = 0; k < n; k++) { const [p, q] = [at(k / n + 0.006), at((k + 1) / n - 0.006)]; m.bar([STONE, ["#d2cab8", "#cbc3b1", "#d7d0c0"][k % 3]], p, q, 0.5, min(ground(...p), ground(...q)) - 0.2, all + 0.42, { ends: k === n - 1 && i < line.length - 2 ? 0.2 : 0 }); }
    // Some of them carry a wooden seat.
    if (!light && l > 5) for (const t of [0.3, 0.72]) { const d = 0.9 / l; for (const s of [-0.17, 0, 0.17]) { const o = [((b[1] - a[1]) / l) * s, (-(b[0] - a[0]) / l) * s], [p, q] = [t - d, t + d].map((e) => at(e).map((v, j) => v + o[j])); m.bar([DULL, "#6d5c4c"], p, q, 0.13, all + 0.44, all + 0.49); } }
  });
  m.bar([STONE, "#c3bba9"], [58.55, 81], [58.05, 88.4], 0.18, ground(58.3, 85) - 0.2, ground(58.3, 85) + 0.12);
  if (light) return;

  // The ground: dark and light paving, the yellow floor and the red one, and the beds.
  const dark = pic(P.dark, "#7f858a", "#ffffff", STONE), pale = pic(P.light, "#c3bdb2", "#ffffff", STONE);
  m.lay(pale, LIGHT, 0.03, { size: 1.6, turn: 18 });
  for (const r of [EAST, WEST]) m.lay(dark, r, 0.034, { size: 1.6, turn: 8 });
  for (const r of GRAY) m.lay(dark, r, 0.034, { size: 1.6, turn: 18 });
  for (const r of VERGE) m.lay(pic(P.grid, "#a5a78f", "#ffffff", STONE), r, 0.045, { size: 2.4, turn: 41 });
  m.lay([DULL, "#e0ad55"], DATA.areas.yellow, 0.02, { up: heights, fine: 0.5, from: [DATA.ground.x, DATA.ground.y] });
  m.skirt([DULL, "#4a4641"], DATA.areas.yellow, (x, y) => heights(x, y) + 0.02, 0.35);
  m.lay([DULL, "#cf6a42"], FITNESS, 0.045);
  for (const { ring } of BEDS) m.lay([DULL, SOIL], ring, 0.05);
  for (const [a, b] of [[[85.3, 79], [94, 82]], [[94, 82], [94.6, 83.3]], [[94.6, 83.3], [92, 96.1]], [[92, 96.1], [91, 100]]]) m.line([STONE, "#5a5d5f"], [a, b], 0.12, 0.05);

  // Bars of steel tube. A bar runs through its points, with heights above the floor.
  const bars = (list, r = 0.026) => { const p = list.map(Y); m.tube(tube, p, r); }, post = (x, y, h, sleeve = 0.55) => { m.tube(tube, [Y([x, y, -0.1]), Y([x, y, h])], 0.032); m.tube(tube, [Y([x, y, -0.1]), Y([x, y, h * sleeve])], 0.048); }, between = (a, b, h) => { const [p, q] = [Y([...a, 0]), Y([...b, 0])], high = (p[2] + q[2]) / 2 + h; m.tube(tube, [[p[0], p[1], high], [q[0], q[1], high]], 0.026); };
  // The hurdles in front, from the low hook to the block wall.
  bars([[81.5, 101.75, -0.05], [81.5, 101.75, 0.22], [81.45, 101.65, 0.28], [80.85, 100.4, 0.28]]); post(80.8, 100.3, 1.14); between([80.8, 100.3], [81, 98], 1.08); post(81, 98, 1.14); bars([[81, 98, 0.22], [81.05, 96.55, 0.22], [81.05, 96.45, 0.16], [81.05, 96.45, -0.05]]);
  post(82.1, 98.4, 1.08); bars([[82.1, 98.4, 1.02], [81.85, 96.5, 1.02], [81.84, 96.38, 0.94], [81.84, 96.38, -0.05]]);
  // The tall frame beside the high slab.
  post(75.2, 105.9, 2.4); post(77.2, 104.8, 2.4); post(73.65, 103.5, 1.85); post(73.1, 105.5, 2.4); between([75.2, 105.9], [77.2, 104.8], 2.35); between([75.2, 105.9], [73.1, 105.5], 2.35); between([77.2, 104.8], [73.65, 103.5], 1.8); between([73.1, 105.5], [73.65, 103.5], 1.2);
  post(79.6, 101.4, 1.0); post(80, 103.4, 1.0); between([79.6, 101.4], [80, 103.4], 0.95);
  // A second one behind the stones.
  post(70.9, 98.4, 2.3); post(72.8, 96.5, 2.4); post(71, 94.9, 2.4); between([70.9, 98.4], [72.8, 96.5], 2.26); between([72.8, 96.5], [71, 94.9], 2.36); between([70.9, 98.4], [72.8, 96.5], 0.85);
  // The tall ones on the mound.
  post(78.6, 88.8, 2.35); post(76.85, 87.7, 2.35); post(78.75, 85.6, 2.35); post(80.1, 84.6, 2.1); post(81.9, 84.5, 2.1); post(81.5, 82.7, 2.1); between([78.6, 88.8], [76.85, 87.7], 2.3); between([78.6, 88.8], [78.75, 85.6], 2.3); between([78.6, 88.8], [76.85, 87.7], 1.25); between([78.75, 85.6], [80.1, 84.6], 2.05); between([81.9, 84.5], [80.1, 84.6], 2.05); between([81.9, 84.5], [81.5, 82.7], 2.05); between([81.9, 84.5], [80.1, 84.6], 1.1);
  post(83.3, 83.9, 1.9); between([81.9, 84.5], [83.3, 83.9], 1.85);
  // The hurdle at the eastern edge.
  post(86.55, 88.7, 1.08); post(86.8, 87.1, 1.08); post(85.45, 86.6, 1.08); between([86.55, 88.7], [86.8, 87.1], 1.02); between([86.8, 87.1], [85.45, 86.6], 1.02);

  // Logs on white posts, with heights to the middle of the log above the floor.
  const legs = (x, y, h) => m.box(white, [[x - 0.05, y - 0.05], [x + 0.05, y - 0.05], [x + 0.05, y + 0.05], [x - 0.05, y + 0.05]], Y([x, y])[2] - 0.15, Y([x, y])[2] + h);
  const log = (a, b, posts = [0.16, 0.84], r = 0.105) => {
    const [p, q] = [Y(a), Y(b)], n = 4, c = chances(Math.round(a[0] * 91 + a[1] * 37)), list = Array.from({ length: n + 1 }, (_, i) => p.map((v, j) => v + ((q[j] - v) * i) / n + (i && i < n ? (c() - 0.5) * (j === 2 ? 0.05 : 0.09) : 0)));
    m.tube(timber, list, [r * 1.06, r * 0.88], { sides: 9, size: 1.3, end: [DULL, "#7d6c5b"] });
    for (const t of posts) { const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; legs(x, y, p[2] + (q[2] - p[2]) * t - Y([x, y])[2] - r * 0.6); }
  };
  log([83.4, 100.35, 0.42], [87.65, 97.6, 0.44], [0.97], 0.115); log([88.35, 99.95, 0.34], [86.2, 98.15, 0.3]); log([87.2, 98.1, 0.46], [89.75, 99, 0.34], [0.12, 0.88], 0.12);
  log([88.5, 90.2, 0.42], [90.95, 91.2, 0.42]); log([88.85, 93, 0.46], [91.05, 93.05, 0.42]); log([89.2, 92.8, 0.56], [90.65, 95.05, 0.3]); log([88.1, 95.05, 0.3], [91, 94.6, 0.34]);
  log([79.7, 103.75, 0.28], [79.2, 101.4, 0.26]); log([84, 90.3, 0.75], [86.15, 91.15, 0.55], [0.9]); post(85.95, 91.25, 0.02);
  m.tube(timber, [Y([85.95, 91.3, -0.1]), Y([85.95, 91.3, 1.1])], 0.1, { sides: 9, size: 1.3, end: [DULL, "#7d6c5b"] });
  log([79.65, 92.1, 0.5], [81.35, 89.6, 0.55]); log([80, 93, 0.36], [82.35, 92.5, 0.42]); log([79.3, 91.2, 0.42], [80.6, 93.2, 0.34]);
  log([70.4, 90.3, 0.45], [72.05, 88.1, 0.45]); log([76.35, 83.15, 0.42], [78.3, 83.2, 0.42]); log([76.9, 82.6, 0.95], [79.25, 81.1, 1.0], [0.05]); log([76.2, 83.1, 0.62], [76.4, 85.5, 0.5]);
  log([80.05, 80, 0.55], [82.9, 80.8, 0.6]); log([79.9, 80.1, 0.8], [81.8, 78.8, 0.7], [0.9]); log([81.2, 79.3, 0.8], [83.1, 81, 0.55]); log([77.6, 78, 0.8], [79.9, 78.9, 0.75]); log([77.4, 79.3, 0.65], [79.8, 79.2, 0.8], [0.12]);
  log([67.9, 92.7, 0.42], [70.5, 92.4, 0.42]); log([68.2, 102.35, 0.42], [70.6, 101.5, 0.42]); log([68.6, 101.1, 0.4], [72.3, 100.3, 0.44]); log([70.4, 105.35, 0.42], [72.9, 104.4, 0.44]); log([71, 104.7, 0.55], [73, 103.1, 0.5]);
  log([73.4, 101.5, 1.2], [72.3, 98.8, 1.25], []);
  // Trunks that stand upright or lean on each other.
  const trunk = (a, b, r = 0.12) => m.tube(timber, [Y(a), Y(b)], [r, r * 0.86], { sides: 9, size: 1.3, end: [DULL, "#7d6c5b"] });
  trunk([72.6, 99.3, -0.1], [72.6, 99.3, 1.55], 0.1); trunk([74.6, 88.9, -0.1], [74.6, 88.9, 1.8]); trunk([75.15, 90.3, -0.1], [74.9, 88.8, 2.15]); trunk([75.8, 89.4, -0.1], [74.95, 88.3, 1.6], 0.1);
  trunk([81.1, 80.1, -0.1], [81.15, 79.95, 2.5]); trunk([78, 81.3, -0.1], [78.05, 81, 2.6]); trunk([76.95, 80, -0.1], [77, 79.8, 2.3]); trunk([77.25, 78.9, -0.1], [77.7, 78.2, 1.9], 0.1);

  // Calisthenics: two long bars with rungs, bars to push up on, and a sloping bench.
  const F = on((x, y) => ground(x, y) + 0.045), pole = (x, y, h) => m.tube(tube, [F([x, y, -0.05]), F([x, y, h])], 0.045), rail = (a, b, r = 0.021) => m.tube([METAL, "#8f9699"], [F(a), F(b)], r);
  const one = [[62.1, 72.1], [66.6, 73.95]], two = [[61.6, 73.1], [66.1, 74.95]], part = ([a, b], t) => [0, 1].map((j) => a[j] + (b[j] - a[j]) * t);
  for (const l of [one, two]) { for (const t of [0, 0.5, 1]) pole(...part(l, t), 2.55); rail([...l[0], 2.5], [...l[1], 2.5], 0.026); }
  for (let i = 0; i <= 12; i++) rail([...part(one, i / 12), 2.5], [...part(two, i / 12), 2.5], 0.017);
  rail([...one[0], 1.6], [...two[0], 1.6]); rail([...one[1], 1.2], [...two[1], 1.2]); pole(67.4, 74.3, 2.2); rail([...one[1], 2.15], [67.4, 74.3, 2.15]); pole(66.9, 75.3, 1.4); rail([...two[1], 1.35], [66.9, 75.3, 1.35]);
  for (const [x, y] of [[60.6, 75.5], [61, 76.1]]) { pole(x, y, 1.3); pole(x + 1.5, y + 0.55, 1.3); rail([x, y, 1.27], [x + 1.5, y + 0.55, 1.27], 0.024); }
  for (const [x, y] of [[64.6, 75.7], [65.6, 76]]) pole(x, y, 0.55); rail([64.5, 75.7, 0.52], [65.7, 76.05, 0.52], 0.03);
  for (const k of [0, 0.62]) rail([61 + k, 77.95 + k * 0.4, 0.12], [61.9 + k, 76.35 + k * 0.4, 1.05], 0.026);
  for (let i = 0; i < 7; i++) rail([61.05 + i * 0.13, 77.85 - i * 0.23, 0.18 + i * 0.135], [61.65 + i * 0.13, 78.1 - i * 0.23, 0.18 + i * 0.135], 0.014);

  // Tall grass in the beds. Each tuft is three sheets that cross.
  for (const [n, { ring, many, tall }] of BEDS.entries()) {
    const c = chances(411 + n * 97), xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), spots = [], hold = (p) => { let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > p[1] !== ring[j][1] > p[1] && p[0] < ((ring[j][0] - ring[i][0]) * (p[1] - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) is = !is; return is; };
    for (let i = 0; i < many * 60 && spots.length < many; i++) { const p = [min(...xs) + c() * (max(...xs) - min(...xs)), min(...ys) + c() * (max(...ys) - min(...ys))]; if (hold(p) && spots.every((q) => hypot(q[0] - p[0], q[1] - p[1]) > 0.62)) spots.push(p); }
    for (const [x, y] of spots) {
      const big = c() < tall, w = big ? 0.62 + c() * 0.16 : 0.62 + c() * 0.2, h = big ? 1.75 + c() * 0.45 : 0.8 + c() * 0.35, a = c() * PI, tone = ["#ffffff", "#f3e9dc", "#e9dccb"][Math.floor(c() * 3)], z = ground(x, y), u = c() < 0.5 ? [0, 1] : [1, 0];
      for (let k = 0; k < 3; k++) { const d = [cos(a + (k * PI) / 3) * w, sin(a + (k * PI) / 3) * w]; m.sheet(pic(big ? P.tall : P.grass, "#a58d6b", tone), [x - d[0], y - d[1]], [x + d[0], y + d[1]], z, z + h, [[u[0], 0.999], [u[1], 0.999], [u[1], 0], [u[0], 0]]); }
    }
  }
  // Young trees are held by three stakes with a frame.
  for (const [x, y] of [[63, 83.6], [61.7, 87.7], [66.1, 86.4], [71, 78.6], [101.3, 87.4], [47.5, 59], [53.3, 60.3]]) stakes(m, x, y);

  // Benches, bins, the board with the rules, and the board and white wall at the entrance.
  for (const [a, b] of [[[62.6, 66.2], [64.3, 66.85]], [[77, 71.65], [78.7, 72.3]]]) bench(m, a, b, 1);
  bin(m, [96, 92.45], [96.45, 92.2]); bin(m, [84, 73.55], [84.4, 73.75]);
  sign(m, [85.9, 74.6], [0.86, 0.5], P.rules, 0.52, 1.75, 2.65);
  const board = [[105.75, 85.75], [105.55, 86.65]], z = ground(105.6, 86.2);
  for (const [i, p] of board.entries()) m.tube([METAL, ZINC], [[...p, z - 0.1], [...p, z + 1.62], [p[0] + (i ? 0.02 : -0.02), p[1] + (i ? -0.1 : 0.1), z + 1.7]], 0.026);
  m.tube([METAL, ZINC], [[board[0][0] - 0.02, board[0][1] + 0.1, z + 1.7], [board[1][0] + 0.02, board[1][1] - 0.1, z + 1.7]], 0.026); m.board(pic(P.info, "#e8e4da", "#ffffff", PAINT), board[1], board[0], z + 0.62, z + 1.66, undefined, [METAL, ZINC]);
  const w = ground(105.5, 87.6);
  m.bar([PAINT, "#eceae4"], [105.95, 88.1], [105.5, 87.45], 0.42, w - 0.1, w + 1.28); m.bar([PAINT, "#eceae4"], [105.5, 87.45], [105.05, 86.8], 0.42, w - 0.1, w + 1.66);
  { const t = [0.569, 0.822], n = [-t[1], t[0]], a = [105.5 + n[0] * -0.21, 87.45 + n[1] * -0.21], q = [a[0] + n[0] * 0.42, a[1] + n[1] * 0.42]; m.board(pic(P.face, "#eceae4", "#ffffff", PAINT), a, q, w + 1.29, w + 1.65); m.board(pic(P.face, "#eceae4", "#ffffff", PAINT), q, a, w + 1.29, w + 1.65); }
  // Bicycle racks of dark tube beside the eastern bed, and bright ones at the ball court.
  for (let i = 0; i < 6; i++) arch(m, [106.25 - i * 0.74, 83.1 - i * 0.6], [0.63, -0.78], 0.85, 0.8, tube);
  for (let i = 0; i < 7; i++) arch(m, [92.2 + i * 0.72, 66.95 + i * 0.27], [0.12, 0.99], 0.95, 0.75, [METAL, "#c3c9ca"]);
  // Bollards across the entrance.
  for (const [x, y] of [[111.6, 91], [112.8, 90.05], [114, 89.1], [115.2, 88.1]]) for (let i = 0; i < 7; i++) m.tube([PAINT, i % 2 ? "#c3352d" : "#ece9e2"], [[x, y, ground(x, y) + i * 0.157 - (i ? 0 : 0.1)], [x, y, ground(x, y) + (i + 1) * 0.157]], 0.045, { sides: 10, caps: i === 6 });
}

/** Three stakes with a frame around a young tree, which the map draws itself. */
function stakes(m, x, y) {
  const z = ground(x, y), p = [0, 1, 2].map((k) => [x + 0.55 * cos(k * 2.094 + 0.4), y + 0.55 * sin(k * 2.094 + 0.4)]), w = pic(P.log, "#a3917b");
  for (const q of p) m.tube(w, [[...q, z - 0.1], [...q, z + 1.95]], 0.045, { sides: 6, size: 1.3 });
  p.forEach((a, k) => { const b = p[(k + 1) % 3], e = [0, 1].map((j) => (b[j] - a[j]) * 0.12); m.tube(w, [[a[0] - e[0], a[1] - e[1], z + 1.86], [b[0] + e[0], b[1] + e[1], z + 1.86]], 0.04, { sides: 6, size: 1.3 }); });
}
/** A bench of wooden slats on steel feet. `side` says on which side of the line from a to b people sit. */
function bench(m, a, b, side, slats = "#8d7a66") {
  const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-t[1] * side, t[0] * side], z = max(ground(...a), ground(...b)) + 0.03, at = (p, d) => [p[0] + n[0] * d, p[1] + n[1] * d];
  for (const d of [0.06, 0.2, 0.34, 0.48]) m.bar([DULL, slats], at(a, d), at(b, d), 0.11, z + 0.42, z + 0.46);
  for (const [i, h] of [0.56, 0.69, 0.82].entries()) m.bar([DULL, slats], at(a, -0.05 - i * 0.045), at(b, -0.05 - i * 0.045), 0.035, z + h, z + h + 0.11);
  for (const s of [0.12, l / 2, l - 0.12]) { const p = [a[0] + t[0] * s, a[1] + t[1] * s]; m.tube([METAL, ZINC], [[...at(p, 0.5), z - 0.05], [...at(p, 0.44), z + 0.4], [...at(p, 0), z + 0.41], [...at(p, -0.16), z + 0.92]], 0.024, { sides: 6 }); m.tube([METAL, ZINC], [[...at(p, -0.06), z - 0.05], [...at(p, 0.02), z + 0.41]], 0.024, { sides: 6 }); }
}
/** A galvanized litter bin in a frame. */
function bin(m, a, b) {
  const z = ground(...a), l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-t[1], t[0]], zinc = [METAL, ZINC];
  for (const p of [a, b]) m.bar(zinc, [p[0] - n[0] * 0.13, p[1] - n[1] * 0.13], [p[0] + n[0] * 0.13, p[1] + n[1] * 0.13], 0.045, z - 0.08, z + 0.9);
  m.bar(zinc, a, b, 0.36, z + 0.88, z + 0.94, { ends: 0.02 }); m.bar(zinc, [a[0] + t[0] * 0.05, a[1] + t[1] * 0.05], [b[0] - t[0] * 0.05, b[1] - t[1] * 0.05], 0.3, z + 0.2, z + 0.76);
}
/** A board on one post. `t` runs along the board. */
function sign(m, [x, y], t, picture, wide, low, high) { const z = ground(x, y), e = [t[0] * wide / 2, t[1] * wide / 2]; m.tube([METAL, ZINC], [[x, y, z - 0.1], [x, y, z + high]], 0.03); m.board(pic(picture, "#e8e4da", "#ffffff", PAINT), [x - e[0] - t[1] * 0.04, y - e[1] + t[0] * 0.04], [x + e[0] - t[1] * 0.04, y + e[1] + t[0] * 0.04], z + low, z + high, undefined, [METAL, ZINC]); }
/** A bent tube to lean a bicycle on. */
function arch(m, [x, y], t, long, high, look) { const z = ground(x, y), P2 = (u, h) => [x + t[0] * u, y + t[1] * u, z + h], r = 0.16; m.tube(look, [P2(0, -0.1), P2(0, high - r), P2(r * 0.3, high - r * 0.3), P2(r, high), P2(long - r, high), P2(long - r * 0.3, high - r * 0.3), P2(long, high - r), P2(long, -0.1)], 0.028); }
/** A dark street lamp with a flat head that points along `t`. */
function lamp(m, [x, y], t, high) { const z = ground(x, y), q = [[-0.06, -0.06], [0.06, -0.06], [0.06, 0.06], [-0.06, 0.06]].map(([a, b]) => [x + a, y + b]); m.box([PAINT, DARK], q, z - 0.1, z + high); const e = [x + t[0] * 0.95, y + t[1] * 0.95]; m.bar([PAINT, DARK], [x, y], e, 0.2, z + high - 0.07, z + high + 0.02); m.bar([LAMP, "#f4ead2"], [x + t[0] * 0.3, y + t[1] * 0.3], [x + t[0] * 0.9, y + t[1] * 0.9], 0.15, z + high - 0.085, z + high - 0.07); }
/** A fence of welded wire between posts. `plants` hangs a picture of climbing plants on it. */
function fence(m, a, b, high, { color = GREEN, every = 2.5, plants, inner = 1, tops = high } = {}) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / every)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); m.box([PAINT, color], [[x - 0.035, y - 0.035], [x + 0.035, y - 0.035], [x + 0.035, y + 0.035], [x - 0.035, y + 0.035]], ground(x, y) - 0.1, ground(x, y) + high + 0.05); }
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i / n), at((i + 1) / n)], low = [ground(...p) + 0.04, ground(...q) + 0.04], w = l / n;
    m.sheet(pic(P.wire, color, color, METAL), p, q, low, low.map((v) => v + high), [[0, high], [w, high], [w, 0], [0, 0]]);
    if (plants) for (const side of [0.09, -0.09]) { const o = [-t[1] * side * inner, t[0] * side * inner], u = i * 0.37 + side; m.sheet(pic(plants.picture, plants.usual, plants.tint ?? "#ffffff"), [p[0] + o[0], p[1] + o[1]], [q[0] + o[0], q[1] + o[1]], low, low.map((v) => v + plants.high), [[u, 0.998], [u + w / 4, 0.998], [u + w / 4, 0], [u, 0]]); }
  }
}

function courts(m, light) {
  // From far away only the two baskets show.
  if (light) { for (const [y, w] of [[77.45, 1], [72.7, -1]]) { const z = ground(48.3, y); m.bar([PAINT, DARK], [48.3, y - w * 1.6], [48.3, y - w * 1.4], 0.2, z - 0.1, z + 3.3); m.bar([PAINT, "#dfe2e2"], [47.4, y], [49.2, y], 0.2, z + 2.9, z + 4); } return; }
  const lines = [PAINT, "#f1efe8"], arcOf = ([x, y], r, from, to, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [x + r * cos(a), y + r * sin(a)]; });
  m.lay([DULL, "#a89e8b"], KHAKI, 0.05); m.lay([DULL, "#4c80b4"], BLUE, 0.05);
  // Each half has a line of three points, a zone and a small half circle under its basket.
  for (const [base, way] of [[76.35, 1], [73.8, -1]]) {
    const y = (d) => base + way * d, h = [48.3, y(1.35)], end = way > 0 ? [PI, 0] : [PI, 2 * PI];
    for (const l of [[[41.75, base], [54.85, base]], [[41.75, base], [41.75, y(3)]], [[54.85, base], [54.85, y(3)]], [[45.85, base], [45.85, y(5.8)], [50.75, y(5.8)], [50.75, base]], arcOf([h[0], y(3)], 6.55, ...end).map(([x, q]) => [x, y(3) + (q - y(3)) * 0.82]), arcOf(h, 1.3, ...end)]) m.line(lines, l, 0.05, 0.062);
    // The basket: a bent post, a board and a ring.
    const z = ground(48.3, base) + 0.05, b = y(1.12), s = y(-0.55);
    m.tube([PAINT, way > 0 ? DARK : ZINC], [[48.3, s, z - 0.1], [48.3, s, z + 2.4], [48.3, y(-0.38), z + 2.95], [48.3, y(0.05), z + 3.3], [48.3, b - way * 0.05, z + 3.4]], 0.075, { sides: 10 });
    m.box([PAINT, "#dfe2e2"], [[47.4, b - 0.02], [49.2, b - 0.02], [49.2, b + 0.02], [47.4, b + 0.02]], z + 2.95, z + 4, { base: true });
    const f = b + way * 0.032; for (const [p, q, w] of [[[47.98, 3.0], [48.62, 3.0]], [[48.62, 3.0], [48.62, 3.47]], [[48.62, 3.47], [47.98, 3.47]], [[47.98, 3.47], [47.98, 3.0]]].map((e) => [...e, 0.05])) m.tube([PAINT, "#26313a"], [[p[0], f, z + p[1] + 0.1], [q[0], f, z + q[1] + 0.1]], w / 2, { sides: 4 });
    m.tube([PAINT, "#c3352d"], Array.from({ length: 19 }, (_, i) => [48.3 + 0.225 * cos((i * PI) / 9), b + way * (0.38 + 0.225 * sin((i * PI) / 9)), z + 3.05]), 0.012, { sides: 6, caps: false }); m.tube([PAINT, "#c3352d"], [[48.3, b, z + 3.05], [48.3, b + way * 0.16, z + 3.05]], 0.02);
  }
  // Tall fences of wire between and beside the courts.
  const o = { color: TUBE, every: 2.5 };
  fence(m, [40.95, 75.15], [56.1, 75.15], 4.4, o); fence(m, [40.95, 63.4], [40.95, 80.1], 4.4, o); fence(m, [56.15, 63.3], [56.15, 80], 4.4, o);
  for (const [a, b] of [[[37.55, 68.1], [39.3, 64.3]], [[37.75, 82.3], [39.9, 85.2]]]) bench(m, a, b, 1);
  lamp(m, [52.3, 54], [0.35, 0.94], 5); lamp(m, [75.5, 62.4], [-0.35, 0.94], 5); lamp(m, [99.95, 72.5], [-0.6, 0.8], 5);
}

function pitch(m, light) {
  const [W, N, E, S] = [[51, 50.4], [65.4, 12], [112, 29.8], [97.4, 67.8]];
  // From far away the hedges on three sides are plain blocks.
  if (light) { for (const [a, b] of [[W, N], [N, E], [E, S]]) for (let i = 0; i < 5; i++) { const [p, q] = [i / 5, (i + 1) / 5].map((t) => [0, 1].map((j) => a[j] + (b[j] - a[j]) * t)), z = [ground(...p), ground(...q)]; m.bar([DULL, "#63492f"], p, q, 0.3, min(...z) - 0.2, max(...z) + 1.95); } return; }
  const hedge = { picture: P.hedge, usual: "#63492f", high: 2.05 }, thin = { picture: P.hedge, usual: "#63492f", tint: "#e2d8cc", high: 1.75 }, on2 = ([a, b], t) => [0, 1].map((j) => a[j] + (b[j] - a[j]) * t);
  fence(m, W, N, 3, { plants: hedge }); fence(m, N, E, 3, { plants: hedge }); fence(m, E, S, 3, { plants: hedge });
  // The side toward the path, with its two gates.
  const side = [W, S], G = [0.826, 0.862, 0.899];
  fence(m, W, on2(side, 0.66), 3, { plants: thin }); fence(m, on2(side, 0.66), on2(side, G[0]), 3); fence(m, on2(side, G[2]), S, 3);
  for (const [a, b] of [[on2(side, G[0]), [90.4, 66.55]], [on2(side, G[1]), on2(side, G[2])]]) {
    const z = [ground(...a), ground(...b)], mid = on2([a, b], 0.5), l = hypot(b[0] - a[0], b[1] - a[1]);
    for (const [p, h] of [[a, z[0]], [b, z[1]]]) m.box([PAINT, GREEN], [[p[0] - 0.05, p[1] - 0.05], [p[0] + 0.05, p[1] - 0.05], [p[0] + 0.05, p[1] + 0.05], [p[0] - 0.05, p[1] + 0.05]], h - 0.1, h + 2.5);
    for (const h of [0.1, 1.15, 2.42]) m.bar([PAINT, GREEN], a, b, 0.045, max(...z) + h, max(...z) + h + 0.05);
    m.sheet(pic(P.wire, GREEN, GREEN, METAL), a, b, [z[0] + 0.12, z[1] + 0.12], [z[0] + 2.4, z[1] + 2.4], [[0, 2.3], [l, 2.3], [l, 0], [0, 0]]); void mid;
  }
  // Goals without nets.
  for (const [a, b, h] of [[[62.2, 53.75], [64.9, 54.75], 2], [[84.9, 62.3], [87.6, 63.3], 2], [[75.5, 16.8], [78.4, 17.95], 2], [[98.6, 26], [101.5, 27.1], 2], [[102.75, 51.2], [104.3, 47], 2.1]]) { const z = [a, b].map((p) => ground(...p)); m.tube([PAINT, "#eceae4"], [[...a, z[0] - 0.05], [...a, z[0] + h], [...b, z[1] + h], [...b, z[1] - 0.05]], 0.045); }
  // The large board and two small signs on the fence.
  const p = [on2(side, 0.931), on2(side, 0.992)], z = ground(...p[0]), out = [-0.035, 0.07], move = ([x, y]) => [x + out[0] * 1.4, y + out[1] * 1.4];
  m.board(pic(P.board, "#e8e6df", "#ffffff", PAINT), move(p[0]), move(p[1]), z + 1, z + 2.75, undefined, [METAL, ZINC]);
  const q = [on2(side, 0.906), on2(side, 0.918)].map(move); for (const h of [1.5, 2.1]) m.board(pic(P.rules, "#e8e6df", "#ffffff", PAINT), q[0], q[1], z + h, z + h + 0.5, [0, 0, 1, 0.5], [METAL, ZINC]);
}

function boulders(m, light) {
  // Climbing boulders of sprayed concrete, each as a soft shape: spot, half its length and depth, height, turn, and how far its head leans.
  const list = [[112.75, 65.75, 0.62, 0.42, 3.2, 0.5, -0.5], [113.2, 64.75, 0.66, 0.45, 3.1, 0.7, 0.18], [114.35, 63.35, 0.62, 0.45, 3.25, 0.9, 0.05], [114.95, 62.1, 0.44, 0.42, 3.1, 0.6, 0.22], [116.2, 61.45, 0.78, 0.42, 3.3, 0.35, 0.12]];
  for (const [n, [x, y, a, b, tall, turn, lean]] of list.entries()) {
    const z = ground(x, y) + 0.02, c = cos(turn), s = sin(turn);
    const f = (u, h, v) => {
      const t = max(0, min(1, h / tall)), k = 0.9 + 0.32 * sin(t * 2.6 + n * 1.3) + (t < 0.18 ? (0.18 - t) * 1.6 : 0), p = u * c + v * s - lean * t * t, q = v * c - u * s - lean * 0.3 * sin(t * 5);
      let d = egg(p, h - tall * 0.44, q, a * k, tall * 0.56, b * k * 1.02);
      d = join(d, ball(p + lean * 0.2, h - tall * 0.86, q, 0.34), 0.35);
      // Hollows to hold on to.
      return light ? d : d + noise(u * 1.9 + n * 7, h * 1.5, v * 1.9) * 0.09 + max(0, noise(u * 3.6 + n * 3, h * 3.1, v * 3.6) - 0.35) * 0.16;
    };
    m.soft([STONE, light ? "#c6b9a2" : "#cdbfa6"], [x, y, z - 0.25], (u, h, v) => max(f(u, h, v), -h), [-1.6, -0.1, -1.6, 1.6, tall + 0.5, 1.6], light ? 0.42 : 0.085);
    // Colored holds.
    if (!light) { const c2 = chances(77 + n * 31); for (let i = 0; i < 16; i++) { const an = c2() * 2 * PI, h = 0.5 + c2() * (tall - 0.9); let r = 1.6; while (r > 0 && f(cos(an) * r, h, sin(an) * r) > 0.01) r -= 0.02; if (r > 0.05) { const e = [x + cos(an) * r, y + sin(an) * r, z - 0.25 + h], w = 0.045 + c2() * 0.03; m.tube([PAINT, ["#4a4d50", "#3f6f9e", "#5c5f62", "#b8902f"][i % 4]], [e, [e[0] + cos(an) * 0.05, e[1] + sin(an) * 0.05, e[2]]], [w, w * 0.55], { sides: 7 }); } } }
  }
  // The wedge of sandstone beside the path, with a slab at its high side.
  const w = [[108.65, 74.5], [110.3, 74.5], [110.55, 77.4], [108.85, 77.4]], z = ground(109.5, 76);
  m.rock(stone.rust, w, z - 0.15, z + 2, { tops: [z + 2.05, z + 2, z + 0.12, z + 0.1], top: 0.02, rough: light ? 0 : 0.06, step: light ? 9 : 0.34, cap: stone.cream, size: 1.7 });
  m.rock(stone.green, [[108.6, 74.15], [110.35, 74.15], [110.35, 74.5], [108.6, 74.5]], z - 0.15, z + 2.2, { top: 0.04, rough: light ? 0 : 0.04, step: light ? 9 : 0.34, size: 1.7 });
  if (light) return;
  m.lay([DULL, "#a98863"], CHIPS, 0.045); m.lay(pic(P.light, "#c3bdb2", "#ffffff", STONE), REST, 0.035, { size: 1.6, turn: 20 }); m.lay(pic(P.light, "#c3bdb2", "#ffffff", STONE), PING, 0.035, { size: 1.6, turn: 45 });
  m.line([STONE, "#6b645a"], [[115.8, 54.6], [120.5, 58], [122.2, 60.5], [112.9, 70.1], [107.6, 68.3]], 0.1, 0.07);
  { // Loose chips.
    const c = chances(909), tones = ["#b9966c", "#94734f", "#c7a87f", "#7f6245"], [xs, ys] = [0, 1].map((j) => CHIPS.map((p) => p[j]));
    for (let i = 0; i < 2600; i++) { const x = min(...xs) + c() * (max(...xs) - min(...xs)), y = min(...ys) + c() * (max(...ys) - min(...ys)); let is = false; for (let k = 0, j = CHIPS.length - 1; k < CHIPS.length; j = k++) if (CHIPS[k][1] > y !== CHIPS[j][1] > y && x < ((CHIPS[j][0] - CHIPS[k][0]) * (y - CHIPS[k][1])) / (CHIPS[j][1] - CHIPS[k][1]) + CHIPS[k][0]) is = !is; const a = c() * PI, l = 0.03 + c() * 0.05, z2 = ground(x, y) + 0.055 + c() * 0.02; if (is) m.tri([DULL, tones[i % 4]], [[x - cos(a) * l, y - sin(a) * l, z2], [x + cos(a) * l, y + sin(a) * l, z2 + 0.012], [x - sin(a) * l * 0.6, y + cos(a) * l * 0.6, z2 + 0.006]]); }
  }
  bench(m, [116, 72.1], [117.25, 70.35], -1); bench(m, [117.3, 70.28], [118.45, 68.65], -1); bin(m, [113.35, 71.75], [113.8, 71.9]);
  sign(m, [101.8, 72.9], [0.62, 0.78], P.rules, 0.52, 1.75, 2.65);
  { // The table for table tennis, of concrete.
    const c = [118.05, 78.4], t = [0.72, -0.69], n = [0.69, 0.72], z2 = ground(...c) + 0.035, q = (u, v) => [c[0] + t[0] * u + n[0] * v, c[1] + t[1] * u + n[1] * v];
    m.box([STONE, "#c9ccca"], [q(-1.37, -0.76), q(1.37, -0.76), q(1.37, 0.76), q(-1.37, 0.76)], z2 + 0.69, z2 + 0.76, { base: true });
    for (const u of [-0.8, 0.8]) m.bar([STONE, "#b9b6ae"], q(u, -0.42), q(u, 0.42), 0.16, z2 - 0.05, z2 + 0.69);
    m.bar([METAL, "#8f9699"], q(0, -0.8), q(0, 0.8), 0.02, z2 + 0.76, z2 + 0.91); for (const v of [-0.74, 0, 0.74]) m.bar([PAINT, "#f1efe8"], q(-1.37, v), q(1.37, v), 0.02, z2 + 0.76, z2 + 0.763);
  }
  // The wooden fence along Weitkampweg: two round rails that overlap at every post.
  const run = (path) => {
    const w2 = [DULL, "#c2a884"], posts = path.slice(1).flatMap((b, i) => { const a = path[i], l = hypot(b[0] - a[0], b[1] - a[1]), k = max(1, Math.round(l / 2.4)); return Array.from({ length: k + (i === path.length - 2 ? 1 : 0) }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]); });
    posts.forEach((p, i) => {
      const z2 = ground(...p), b = posts[i + 1] ?? posts[i - 1], a2 = atan2(b[1] - p[1], b[0] - p[0]), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [p[0] + (cos(a2) * u - sin(a2) * v) * 0.065, p[1] + (sin(a2) * u + cos(a2) * v) * 0.065]);
      m.box([DULL, "#8a7a68"], q, z2 - 0.15, z2 + 1.14);
      if (!posts[i + 1]) return;
      const l = hypot(b[0] - p[0], b[1] - p[1]), t = [(b[0] - p[0]) / l, (b[1] - p[1]) / l], s = [t[1] * 0.12, -t[0] * 0.12], z3 = ground(...b), up = i % 2 ? 0.05 : -0.05;
      for (const h of [0.45, 0.93]) m.tube(w2, [[p[0] - t[0] * 0.22 - s[0], p[1] - t[1] * 0.22 - s[1], z2 + h + up], [b[0] + t[0] * 0.22 - s[0], b[1] + t[1] * 0.22 - s[1], z3 + h + up]], 0.058, { sides: 8, end: [DULL, "#d3bd9b"] });
    });
  };
  run([[110.4, 92.2], [105.2, 96.2], [97.6, 101.9], [91.4, 107], [78.6, 116]]); run([[117.1, 86.8], [128.6, 78.1], [150.2, 60.8], [152.9, 59.1], [154.5, 57], [154.9, 54.6]]);
  bin(m, [155.6, 53.6], [156.05, 53.8]);
  { const [x, y] = [119.4, 88.6], z2 = ground(x, y); for (let i = 0; i < 10; i++) { const [a, b] = [i, i + 1].map((k) => (k * PI) / 5); m.quad([PAINT, i % 2 ? "#c3352d" : "#ece9e2"], [[x + 0.42 * cos(a), y + 0.42 * sin(a), z2], [x + 0.42 * cos(b), y + 0.42 * sin(b), z2], [x + 0.42 * cos(b), y + 0.42 * sin(b), z2 + 0.2], [x + 0.42 * cos(a), y + 0.42 * sin(a), z2 + 0.2]], { out: [x, y, z2 + 0.1] }); } m.soft([STONE, "#a9a396"], [x, y, z2 + 0.18], (u, h, v) => max(egg(u, h, v, 0.36, 0.42, 0.36), -h), [-0.5, -0.05, -0.5, 0.5, 0.6, 0.5], 0.08); }
}

function pump(m, light) {
  // The shelter: 6.30 by 2.80 m, 2.50 m high at its eaves, on slim posts, with a roof of trapezoid sheet.
  const c = [130.5, 44.6], a = (25 * PI) / 180, t = [cos(a), sin(a)], n = [-sin(a), cos(a)], q = (u, v) => [c[0] + t[0] * u + n[0] * v, c[1] + t[1] * u + n[1] * v], z = ground(...c) + 0.04, gray = [PAINT, "#383e42"], high = (v) => z + 2.62 - v * 0.09;
  const roof = [q(-3.15, -1.4), q(3.15, -1.4), q(3.15, 1.4), q(-3.15, 1.4)], tops = [-1.4, -1.4, 1.4, 1.4].map(high);
  m.box(gray, roof, tops.map((v) => v - 0.12), tops, { base: true, top: [PAINT, "#5a6066"] });
  for (const u of [-2.9, 0, 2.9]) for (const v of [-0.95, 1.05]) m.bar(gray, q(u, v - 0.04), q(u, v + 0.04), 0.08, z - 0.15, high(v) - 0.1);
  if (light) return;
  for (let i = 0; i < 25; i++) { const u = -3.1 + i * 0.258; m.quad([PAINT, "#4c5257"], [[...q(u, -1.4), high(-1.4) + 0.035], [...q(u + 0.09, -1.4), high(-1.4) + 0.035], [...q(u + 0.09, 1.4), high(1.4) + 0.035], [...q(u, 1.4), high(1.4) + 0.035]]); }
  for (const u of [-2.9, 0, 2.9]) m.quad(gray, [[...q(u, -1.35), high(-1.35) - 0.12], [...q(u, 1.35), high(1.35) - 0.12], [...q(u, 1.35), high(1.35) - 0.2], [...q(u, -1.35), high(-1.35) - 0.2]]);
  bench(m, q(-2.6, 1.0), q(-0.2, 1.0), -1, "#a08d76"); bench(m, q(0.2, 1.0), q(2.6, 1.0), -1, "#a08d76");
  // A floor of paving under and beside it, and the asphalt of the track, which keeps the shape of its waves and banks.
  m.lay(pic(P.light, "#c3bdb2", "#ffffff", STONE), [q(-3.6, -2.2), q(3.9, -2.2), q(3.9, 1.7), q(-3.6, 1.7)], 0.035, { size: 1.6, turn: 25 });
  m.lay([DULL, "#7f8285"], DATA.areas.asphalt, 0.02, { holes: DATA.areas.islands, up: heights, fine: 1, from: [DATA.ground.x, DATA.ground.y] });
  for (const r of [DATA.areas.asphalt, ...DATA.areas.islands]) m.skirt([DULL, "#6d6c66"], r, (x, y) => heights(x, y) + 0.02, 0.3);
  // Bright lines along the inner edges.
  const inset = (r, e) => r.map((p, i) => { const [a2, b2] = [r[(i + r.length - 1) % r.length], r[(i + 1) % r.length]], d = (u, v) => { const l = hypot(v[0] - u[0], v[1] - u[1]); return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; }, f = d(a2, p), g = d(p, b2), s = r.reduce((k, [x, y], j) => { const [x2, y2] = r[(j + 1) % r.length]; return k + x * y2 - x2 * y; }, 0) > 0 ? 1 : -1, k = 1 + f[0] * g[0] + f[1] * g[1]; return [p[0] + ((f[1] + g[1]) * e * s) / k, p[1] - ((f[0] + g[0]) * e * s) / k]; });
  for (const r of DATA.areas.islands) { const l = inset(r, 0.35); m.line([PAINT, "#d9d9d3"], [...l, l[0]], 0.09, 0.034, { up: heights, fine: 1, from: [DATA.ground.x, DATA.ground.y] }); }
  lamp(m, [134.6, 46.9], [-0.4, -0.9], 4.4); arch(m, [135.6, 45.7], [0.8, 0.55], 0.8, 0.8, [METAL, ZINC]); bin(m, q(-3.7, 0.9), q(-3.3, 0.95));
  const p = [q(3.35, -1.2), q(3.35, -0.2)], z2 = ground(...p[0]); for (const e of p) m.tube([METAL, ZINC], [[...e, z2 - 0.1], [...e, z2 + 1.55]], 0.026); m.board(pic(P.info, "#e8e4da", "#ffffff", PAINT), p[1], p[0], z2 + 0.55, z2 + 1.55, undefined, [METAL, ZINC]);
}

// 3. The pictures.
const pictures = [];
pictures[P.dark] = paving("#878d92", "#5c6158", 8, 16, { gap: 0.055 }); pictures[P.light] = paving("#c9c3b8", "#8f8a7c", 8, 16, { gap: 0.045, spread: 14 });
// Grass pavers: a wavy net of concrete with grass in its holes.
pictures[P.grid] = painted(512, 512, (u, v) => { const wave = 0.5 + 0.3 * Math.asin(sin(v * 16 * PI)) * (2 / PI), x = (((u * 12 + wave) % 1) + 1) % 1, hole = Math.abs(x - 0.5) < 0.27 && Math.abs(((v * 16) % 1) - 0.5) < 0.42, n = cloud(u, v, 40, 3, 3) - 0.5, g = cloud(u, v, 60, 9, 2) - 0.5; return hole ? [84 + g * 70, 104 + g * 80, 58 + g * 50] : [190 + n * 50, 186 + n * 50, 174 + n * 50]; });
pictures[P.green] = sandstone("#a3ab9d", "#8d988f", "#6f776c", 21, { layers: 0.25 }); pictures[P.gold] = sandstone("#d2b87e", "#b9a071", "#8a7450", 37, { layers: 0.2 }); pictures[P.rust] = sandstone("#b5763c", "#8f6a48", "#5f4027", 53, { layers: 0.32, share: 0.45 }); pictures[P.cream] = sandstone("#c9beaa", "#b4aa98", "#85796a", 71, { layers: 0.22 });
pictures[P.log] = wood("#a7998b", "#8d8073", "#4d443c"); pictures[P.wire] = wires();
pictures[P.grass] = tuft(512, 384, 210, 16, 5, ["#bfa27c", "#7d5f42", "#a08a78"]); pictures[P.tall] = tuft(384, 640, 150, 26, 17, ["#b98f5c", "#7a5431", "#c2ab95"]); pictures[P.hedge] = leaves("#7a5a3b", "#5a5038", "#33281c", 0.62, 91);
pictures[P.info] = fromSvg(512, 560, `<rect width="512" height="560" fill="#f1efe9"/><rect width="512" height="74" fill="#d9b23a"/>${words(22, 51, 37, "#ffffff", "BEWEGUNGSPARK OELDE", 'textLength="468"')}<circle cx="40" cy="116" r="17" fill="#c3352d"/>${words(34, 127, 29, "#ffffff", "i")}${rows(72, 104, 170, 2, 18, "#6f7773")}${rows(26, 150, 214, 12, 18)}${plan(262, 96, 1.72)}${rows(262, 330, 226, 3, 18)}${["#e2b45c", "#d9714a", "#5b8fc4", "#8b8d90"].map((c, i) => `<circle cx="${52 + i * 62}" cy="418" r="22" fill="${c}"/>`).join("")}<rect y="462" width="512" height="98" fill="#e2dfd6"/>${rows(26, 480, 460, 3, 24, "#b3b6b0")}`);
pictures[P.rules] = fromSvg(256, 420, `<rect width="256" height="420" fill="#f3f1eb"/><rect width="256" height="62" fill="#d9b23a"/>${words(18, 42, 27, "#ffffff", "SPIELREGELN", 'textLength="220"')}${Array.from({ length: 6 }, (_, i) => `<circle cx="36" cy="${98 + i * 44}" r="13" fill="${i % 3 ? "#8b9296" : "#c3352d"}"/>${rows(64, 88 + i * 44, 168, 2, 14)}`).join("")}<rect y="362" width="256" height="58" fill="#dfe3e0"/>${rows(22, 376, 210, 2, 17)}`);
pictures[P.board] = fromSvg(768, 420, `<rect width="768" height="420" fill="#f1f0ec"/>${words(28, 48, 34, "#4a5a50", "PARKOURANLAGE OELDE")}${rows(28, 66, 420, 1, 26, "#8b9296")}${plan(28, 100, 2.24)}${rows(360, 112, 372, 13, 20)}`);
pictures[P.face] = fromSvg(128, 128, `<rect width="128" height="128" fill="#eceae4"/><ellipse cx="40" cy="40" rx="8" ry="12" fill="#2a2c2e"/><ellipse cx="88" cy="42" rx="8" ry="12" fill="#2a2c2e"/><path d="M26 76Q62 112 104 74" fill="none" stroke="#2a2c2e" stroke-width="10" stroke-linecap="round"/>`);

// 4. Put them on the map.
const NOTE = "Outlines from the state's aerial photo and surface model of March 2026. Heights from shadows and four photos of 27 December 2026.";
const MODELS = {
  parkour: ["bewegungspark-oelde", { name: "Bewegungspark Oelde", building: "w667821605", spot: [80, 86], draw: parkour, source: SOURCE, notes: `${NOTE} Where bars and logs behind the stones run, and what the boards say, is estimated.` }],
  courts: ["bewegungspark-oelde-streetball", { name: "Streetball im Bewegungspark Oelde", building: "w35325324", spot: [48.5, 75], draw: courts, source: SOURCE, notes: `${NOTE} The baskets are of a usual size.` }],
  pitch: ["bewegungspark-oelde-bolzplatz", { name: "Bolzplatz im Bewegungspark Oelde", building: "w35325325", spot: [81.5, 40], draw: pitch, source: SOURCE, notes: `${NOTE} How thick the plants on the fence are is estimated.` }],
  boulders: ["bewegungspark-oelde-kletterfelsen", { name: "Kletterfelsen im Bewegungspark Oelde", building: "n12061201278", spot: [116, 74], draw: boulders, source: SOURCE, notes: `${NOTE} The hollows and holds of the climbing boulders are estimated.` }],
  pump: ["pumptrack-oelde", { name: "Pumptrack Oelde", building: "w1302267631", spot: [134, 20], draw: pump, source: SOURCE, notes: "Outline of the asphalt from the state's aerial photo, and its waves from the state's surface model, both of March 2026. The shelter's size comes from its maker, Thieme." }],
};
const wanted = process.argv.slice(2);
for (const [name, [id, o]] of Object.entries(MODELS)) if (!wanted.length || wanted.includes(name)) await putOnMap(id, o, pictures);
