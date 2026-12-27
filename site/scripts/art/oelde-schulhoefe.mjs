// The yards and playgrounds of the city's schools in Oelde and of the kindergarten Die Sprösslinge, one model for each.
// Where things stand is read in the state's aerial photos and its 3D mesh of June 2024 (Geobasis NRW). What they look like comes from the schools' own pages, which were only looked at. No child, sticker or plate is drawn.
// Run with: node site/scripts/art/oelde-schulhoefe.mjs [names]. Everything stands on the map's ground, so run it again after the ground changes.
import { SCHWEITZER } from "./oelde-albert-schweitzer.mjs";
import { STEIN } from "./oelde-edith-stein-schule.mjs";
import { BULT, PAVILIONS } from "./oelde-gesamtschule-bultstrasse.mjs";
import { GESAMT } from "./oelde-gesamtschule.mjs";
import { THOMAS } from "./oelde-gymnasium.mjs";
import { SPROSS } from "./oelde-kita-sproesslinge.mjs";
import { LAMBERT } from "./oelde-lambertus-schule.mjs";
import { OVERBERG } from "./oelde-overbergschule.mjs";
import { clearTrees, disc, LOOK, putYard, rect, turned } from "./oelde-schulhof-kit.mjs";
import { KETTELER } from "./oelde-von-ketteler-schule.mjs";

const { PI, cos, sin } = Math;
const dull = (c) => [4, c], arc = (x, y, r, a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * PI) / 180; return [x + r * cos(t), y + r * sin(t)]; });
const DAYS = "Read in the state's aerial photos and 3D mesh of June 2024 (Geobasis NRW).";

function overberg(Y, light) {
  // The large sail over the sand, with its point in the middle.
  Y.sail([[17.4, -22, 2.6], [21.6, -24.8, 2.6], [21, -30, 2.6], [16.2, -31.2, 2.6], [11.6, -28.2, 2.6], [12.2, -24.4, 2.6]], "#d9704c", { sag: -1.5 });
  const sand = [[11, -24], [11.4, -29.2], [9.8, -32.4], [4.6, -33.6], [5.8, -39.4], [27.2, -40.3], [27.2, -29.6], [22.2, -29], [21.6, -24], [16.8, -21.6]], chips = [[1, -33.6], [3.8, -40.4], [5, -46], [0.2, -46], [-4.6, -44.4], [-10.2, -45.2], [-15.8, -43.6], [-19, -40.8], [-15.4, -39.6], [-10.2, -37.6], [-3.8, -36]];
  if (light) return;
  Y.area(LOOK.asphalt, [[2.8, -20.6], [2.8, 22.8], [4, 24], [4, 31.6], [31, 31.6], [31, 22], [28, 20], [26, 14], [31, 9], [33, 8.4], [49, 8], [52, 3], [52.4, -20.4], [36, -20.6], [36, -26], [28.6, -28], [28.2, -20.8]], 0.02); Y.area(LOOK.slabs, rect(-5, -21.4, 2.8, -12.4), 0.025);
  Y.pit(LOOK.sand, sand); Y.pit(LOOK.chips, chips, { edge: LOOK.timber });
  Y.ringed(LOOK.pale, 8.4, -34, 1.1, 0.3, 0.12, 14); Y.swing(23, -36, 80, { wide: 2.4, tall: 2.6, nest: LOOK.rope }); Y.stump(LOOK.timber, 13.6, -35.4); Y.stump(LOOK.timber, 14.4, -36.2, 0.2, 0.3); Y.stump(LOOK.timber, 14.2, -37.2);
  // The climbing frame on wood chips: a tower with a roof, an arched bridge to a second one, and a slide.
  Y.tower(-12.6, -41, 8, { floor: 1.5, tall: 3.3, roof: dull("#7a5a42"), open: [0, 2], ladder: 1 }); Y.tower(-7.4, -40.2, 8, { floor: 1.5, open: [0, 2, 3] }); Y.planks([-11.8, -40.9, 1.5], [-8.2, -40.3, 1.5], { sag: -0.35 }); Y.slide(-7.3, -41, -82, { tall: 1.5, long: 3 }); Y.slide(-13.4, -41.1, 188, { tall: 1.5, long: 2.9 });
  Y.beam([-4.4, -39.6], [-1.8, -42], { tall: 0.5 }); Y.beam([-1.8, -42], [0.8, -40.6], { tall: 0.4 }); for (const [x, y] of [[1.6, -39.4], [2.2, -40.6], [2.6, -41.9], [3, -43.2]]) Y.stump(LOOK.timber, x, y, 0.2, 0.35);
  // Seats: three steps of stone in a ring on wood chips, blocks around the round place in the north, and low walls around the table in the east.
  Y.area(LOOK.chips, disc(24.8, 8.8, 6.5, 26), 0.05); Y.tiers(LOOK.pale, 23.9, 7, [1, 1.55, 2.1], { tall: 0.3, wide: 0.53, from: 100, to: 440, long: 1 }); Y.area(LOOK.slabs, disc(23.9, 7, 1, 12), 0.075);
  for (const [a, b, n] of [[105, 250, 8], [-45, 45, 6]]) for (let i = 0; i < n; i++) { const t = a + ((b - a) * i) / (n - 1), [x, y] = disc(19.6, 26.2, 3.3, 1, t)[0]; Y.block(LOOK.pale, x, y, 0.45, 0.62, 0.45, t); }
  for (const [a, b] of [[108, 252], [-72, 72]]) Y.row(LOOK.pale, arc(38.6, -9.2, 3.9, a, b, 14), 0.4, 0.45, { long: 1.5 }); Y.pingpong(38.6, -9.2, 90); Y.area(LOOK.sand, disc(38.6, -9.2, 3.6, 20), 0.03);
  // Streets for practising, painted on the asphalt.
  const L = LOOK.line; for (const l of [[[4.2, -19.8], [28.6, -19.8]], [[12.8, 0.4], [12.8, 18.8], [17, 18.8], [17, 0.4], [12.8, 0.4]], [[14.9, 3.2], [14.9, 16]], [[28.4, -19.5], [28.4, -13.6]], [[28.4, -4.6], [28.4, 2]], [[37.6, 0.4], [33, 0.6], [30.6, 2.4]], [[40.2, 0.6], [52, 1.6]], [[33.4, -4.6], [47.6, -3.4]]]) Y.stripe(L, l);
  for (const [x, y, y1] of [[9.8, -14, 22], [6.6, -14, 14]]) for (let v = y; v < y1; v += 2) Y.stripe(L, [[x, v], [x, v + 1]]); for (let i = 0; i < 7; i++) Y.stripe(L, [[14.8 + i * 1.5, -6], [14.8 + i * 1.5, -3.8]], 0.1); Y.stripe(L, [[14.8, -3.8], [23.8, -3.8]]);
  Y.ringed(L, 25, -9.2, 4, 0.12); Y.ringed(L, 25, -9.2, 1.7, 0.12); for (let i = 0; i < 5; i++) Y.stripe(L, [[9.7, -20.4 + i * 0.55], [11.5, -20.4 + i * 0.55]], 0.27); for (let i = 0; i < 8; i++) Y.stripe(L, [[3.8, -11.4 + i], [5, -10.6 + i]], 0.14); Y.stripe(L, [[3.7, -12], [3.7, -3.4], [5.1, -3.4], [5.1, -12], [3.7, -12]]);
  // The chessboard, the ramp to the door, and the rails above the stairs to the cellar.
  Y.area(LOOK.slabs, rect(-3.2, -18, 1.8, -13), 0.03); for (let i = 0; i < 8; i++) for (let j = i % 2; j < 8; j += 2) Y.area(dull("#3c3f42"), rect(-2.6 + i * 0.47, -17.4 + j * 0.47, -2.13 + i * 0.47, -16.93 + j * 0.47), 0.045);
  for (const l of [[[-1.3, 22.6], [-1.3, 31.4]], [[-0.1, 24.2], [-0.1, 31.4]], [[3, 24], [1.2, 31.4]], [[-1.3, 22.6], [3, 24]]]) { Y.row(LOOK.pale, l, 0.16, 0.45); Y.rod(LOOK.steel, l.map((p) => [...p, 1.2]), 0.022); for (const k of [0.02, 0.5, 0.98]) Y.pole(LOOK.steel, l[0][0] + (l[1][0] - l[0][0]) * k, l[0][1] + (l[1][1] - l[0][1]) * k, 1.2, 0.02); }
  Y.stairs(LOOK.gray, [44.6, 22.2], [38.2, 22.2], 5.2, -1.5, 0.7, { rail: [0, 3.2, 6.4] }); Y.stairs(LOOK.gray, [40.4, 60.6], [40.4, 63.6], -9.6, -1.7, 0, { rail: [] }); Y.retain(LOOK.pale, [[40, 64], [50.4, 64]], 0.24, 0.35); Y.rod(LOOK.steel, [[40, 64, 1.1], [50.4, 64, 1.1]], 0.022); for (let i = 0; i < 6; i++) Y.pole(LOOK.steel, 40.1 + i * 2.05, 64, 1.1, 0.02);
  // Benches, tables on the lawn, bicycles, bins and fences.
  for (const [x, y] of [[-2.2, 58.5], [-2.2, 54]]) Y.picnic(x, y, 90, { look: LOOK.gray }); Y.bench(7.2, 33.6, 180, { back: false }); Y.bench(24.4, 33.6, 180, { back: false }); Y.bench(31.6, 12.6, 215); Y.bench(35, 5.4, 160); Y.bin(29.4, 30.4); Y.bin(9.2, -21.4); Y.bin(28.2, 13.6);
  Y.racks(21.6, 65.2, 0, 8); Y.racks(21.6, 61, 0, 8); Y.fence([[3.6, -54.6], [29, -55.2], [57, -55.4]], { high: 1.6 }); Y.fence([[57.2, -22.5], [57.8, 4]], { high: 1.4 }); Y.hedge([[-35, 0], [-34.6, -24]], { tall: 1.3 });
}

function gesamtschule(Y, light) {
  if (light) { Y.pole(LOOK.steel, 33.4, 13.2, 4, 0.1); return; }
  // The striped paving along the house, and the lines for ball games on the asphalt.
  Y.area(LOOK.asphalt, [[-59.6, 13.6], [-51, 9.3], [-48.6, 7.8], [-43.2, 5], [-36, 3.4], [-33.2, -3], [-29.6, -9], [-26, -5.4], [-26, 26.2], [-20.2, 26.2], [-20.2, 45.6], [-52, 46.6], [-60.6, 43], [-61, 30]], 0.02); Y.area(LOOK.asphalt, [[-51, 1.7], [-46, -1], [-48.2, -5.2], [-20.4, -23.6], [-20.2, -28], [-28, -28.4], [-32, -24], [-56, -22], [-60, -20], [-61, -2], [-55, 1.6]], 0.02);
  Y.bands([[-20.2, -17.4], [-20.2, 26.2], [-25.9, 26.2], [-25.9, -5.4], [-29.8, -9], [-28, -16]], 90);
  Y.row(LOOK.curb, [[-59, 26.2], [-20.2, 26.2]], 0.25, 0.03); Y.row(LOOK.curb, [[-26, -5], [-26, 26.2]], 0.2, 0.03);
  for (const l of [[[-57, 35], [-25, 35]], [[-57, 44], [-30, 44]], [[-45, 35.6], [-45, 46]], [[-57, 29], [-26, 29]], [[-37.4, 12], [-37.4, 19]], [[-57, 19.8], [-27, 19.8]], [[-43.4, 19.8], [-43.4, 26]]]) Y.stripe(LOOK.line, l, 0.08);
  for (const [x, y] of [[-47, 13.5], [-48.8, 11.5], [-34.2, 14.2], [-36.6, 12], [-31.6, 12], [-34.2, 10]]) { Y.area(LOOK.soil, disc(x, y, 0.5, 12), 0.06); Y.ringed([1, "#8a5a4c"], x, y, 0.55, 0.14, 0.05, 14); }
  // Two flights of steps up to the forecourt, the walls beside them, and the beds with their hedges.
  Y.stairs(LOOK.gray, [-43.2, 4.9], [-48.6, 7.7], 2.1, 0.05, 1.25, { rail: [0, 6] }); Y.stairs(LOOK.gray, [-45.9, -0.9], [-50.9, 1.7], 1.7, 1.3, 2.15, { rail: [0, 5.6] });
  Y.retain(LOOK.gray, [[-59.4, 13.4], [-51, 9]], 0.25, 1.1); Y.fence([[-59.4, 13.2], [-51, 8.8]], { high: 1.1, color: "#4a5054" });
  for (const [a, b, z] of [[[-43.2, 4.8], [-36, 3.2], 0.8], [[-36, 3.2], [-33.4, -3], 1.4], [[-33.4, -3], [-31.2, -8.4], 1.8], [[-31.2, -8.4], [-27.9, -16.2], 2.4], [[-27.9, -16.2], [-20, -17.8], 2.6]]) Y.retain(LOOK.gray, [a, b], 0.25, z);
  Y.hedge([[-48, -5], [-34, -14.4], [-20.4, -23.2]], { wide: 0.6, tall: 0.8 }); Y.hedge([[-46.4, -2.2], [-32, -8.2]], { wide: 0.5, tall: 0.6 }); Y.hedge([[-43.4, 4.2], [-36.6, 2.7]], { wide: 0.5, tall: 0.5 });
  Y.shrubs([[-45.6, -1.6], [-43.6, 3.6], [-36.6, 2.2], [-32.6, -7.4]], { tall: 0.45, many: 26, k: 2 }); Y.shrubs([[-46.6, -4.6], [-32, -8.8], [-29, -15.6], [-33, -13.2]], { tall: 0.5, many: 34, k: 3 }); Y.shrubs([[-28, -17], [-21, -18.6], [-21, -22]], { tall: 0.6, many: 9, k: 4 });
  const tub = [[-58.2, -14], [-53.2, -13], [-52.2, -17], [-58.6, -18.4]]; Y.row(LOOK.gray, tub, 0.3, 0.7, { closed: true, over: 0.15 }); Y.hedge([[-57.2, -15], [-53.8, -14.3], [-53.2, -16.6], [-57.6, -17.4]], { wide: 0.7, tall: 1.2, closed: true });
  // The net to climb in its round of sand, with stones along its edge, and slabs that lead over the lawn.
  Y.area(LOOK.sand, disc(33.4, 13.2, 5.1, 28), 0.035); Y.web(33.4, 13.2, { r: 3.4, tall: 4 }); for (let i = 0; i < 26; i++) { const [x, y] = disc(33.4, 13.2, 5.4, 26)[i]; Y.boulder(LOOK.pale, x, y, 0.28, 0.26, i % 5); }
  Y.area(LOOK.slabs, [[27.6, -35.6], [29.4, -36], [29, -39], [27.2, -38.6]], 0.04); for (let i = 0; i < 5; i++) Y.row(LOOK.gray, [[30 + i * 0.72, -36.4 - i * 0.12], [29.6 + i * 0.72, -39.2 - i * 0.12]], 0.36, 0.07);
  // Seats in the lawn and in front of the entrance, the square around the tree there, and bicycles.
  for (const [x, y, t] of [[9, 58.6, 90], [4.6, 40, 90], [44, 24, 300], [24, -4, 60]]) Y.bench(x, y, t); Y.beam([-9.6, 57.2], [-1.4, 57], { tall: 0.4, posts: [0.05, 0.5, 0.95], r: 0.13 });
  Y.row(LOOK.gray, rect(-13, -59.8, -4.4, -54), 0.3, 0.32, { closed: true, over: 0.15 }); Y.racks(-9.4, -61.4, 0, 9); Y.racks(-10.6, 71.5, 0, 6); Y.bin(-14.8, -49.4); Y.bin(-28.6, 27.4); for (const y of [-49.6, -53]) Y.bench(-2.6, y, 90, { back: false });
}

function schweitzer(Y, light) {
  Y.sail([[-12.6, 42, 2.7], [-6.8, 41.8, 2.4], [-6.6, 37.4, 2.7], [-12.2, 36.8, 2.4]], "#dd6a35", { sag: 0.2 });
  Y.hut(-55.8, 15.8, 38, 5.4, 2.7, { tall: 2.2, top: 2.45, wall: LOOK.wood, roof: dull("#b9bab4") });
  if (light) return;
  Y.area(LOOK.asphalt, [[-45, 12.6], [-44.6, 6], [-41, 1], [-36, -2.4], [-20, -4.5], [5, -5.6], [9, -6.2], [11, -9.8], [13.2, -11], [17, -11], [16.4, -7.8], [14.2, 11], [4.6, 10.2], [-37, 9.8]], 0.02); Y.area(LOOK.slabs, [[-36.6, -2.6], [-33.2, -3.4], [-39.4, -35], [-42.6, -34.4]], 0.045); Y.area(LOOK.asphalt, [[-10.2, -34.4], [-8, -19.4], [8.8, -19.2], [9.4, -34.6]], 0.02);
  // Games painted on the asphalt: fields to hop through, boxes with a cross, and two rings of dots.
  const C = [dull("#ecebe4"), dull("#e2d9b8")], frame = (c, q, u0, v0, u1, v1) => Y.stripe(c, [[u0, v0], [u1, v0], [u1, v1], [u0, v1], [u0, v0]].map((p) => q(p)), 0.09);
  const grid = (x, y, c) => { const q = turned(x, y, 0); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) frame(c, q, (i - 1.5) * 0.7, (j - 1) * 0.62, (i - 0.5) * 0.7, j * 0.62); };
  const hop = (x, y, c, back = 1) => { const q = turned(x, y, back > 0 ? 0 : 180); for (const [u, v] of [[-1.4, 0], [-0.8, 0], [-0.2, 0], [0.4, 0.3], [0.4, -0.3], [1, 0]]) frame(c, q, u - 0.28, v - 0.28, u + 0.28, v + 0.28); };
  const box = (x, y, c, turn = 0) => { const q = turned(x, y, turn); frame(c, q, -0.55, -0.95, 0.55, 0.95); Y.stripe(c, [q([-0.55, -0.95]), q([0.55, 0.95])], 0.09); Y.stripe(c, [q([-0.55, 0.95]), q([0.55, -0.95])], 0.09); Y.ringed(c, ...q([1.45, 0]), 0.55, 0.09, 0.04, 14); frame(c, q, -1.25, -0.3, -0.65, 0.3); frame(c, q, -1.9, -0.3, -1.3, 0.3); };
  for (const [x, y, c] of [[-26.4, 8.5, 1], [-12.4, 7.8, 0], [-13.2, 0.5, 0], [-13.5, -1.8, 1]]) grid(x, y, C[c]); for (const [x, y, c, b] of [[-23, 8.3, 0, 1], [-18.4, 8.1, 1, -1], [-13, 4.6, 0, 1], [-13.4, 2.6, 1, 1], [-18, 1, 0, 1], [-24.5, -1.6, 1, 1]]) hop(x, y, C[c], b); for (const [x, y, c, t] of [[-26.5, 5.5, 1, 0], [-21.3, 5.1, 1, 180], [-24.7, 1.8, 0, 0], [-18.7, -2.1, 1, 0]]) box(x, y, C[c], t);
  Y.dots(C[0], -14, 2, 5.3, 44, 0.09); Y.dots(C[0], -5, 0.8, 3.2, 28, 0.09); Y.pingpong(10.4, 1.4, 84);
  // The climbing frame in its round of sand, with yellow posts, and the red net to swing in farther west.
  Y.pit(LOOK.sand, disc(-6.6, -12.9, 5.3, 28), { edge: LOOK.pale, wide: 0.2 }); Y.nets(-7.4, -12.4, { r: 2, tall: 2.4, look: LOOK.yellow, from: 15 }); Y.beam([-4.4, -10.4], [-3, -12.8], { tall: 0.4 }); Y.stump(LOOK.timber, -3.2, -14.4); Y.stump(LOOK.timber, -4, -15.6, 0.2, 0.3);
  Y.pit(LOOK.sand, [[-42, -4.6], [-38, -5], [-37.4, -7], [-38.6, -9.4], [-40.6, -9.6], [-42.2, -7.6]], { edge: null }); Y.swing(-39.9, -7, 75, { wide: 2.4, tall: 2.6, nest: LOOK.red_, look: LOOK.yellow });
  // A pipe to crawl through between boulders, a small tower with a ladder, seats of stone and a log.
  Y.tunnel(-50.8, -2.8, 15, 6.6, 1.05); for (const [i, [x, y]] of [[-54.6, -5.2], [-53.8, -1.9], [-51.6, -0.6], [-48.4, -0.4], [-46.4, -1.2], [-47.6, -3.8], [-50, -5], [-52.2, -5.8]].entries()) Y.boulder(LOOK.pale, x, y, 0.5, 0.45, i);
  Y.tower(-48.8, -13.6, 0, { floor: 1.2, tall: 2.9, roof: dull("#d9d9d2"), open: [1], ladder: 1 }); Y.slide(-48.8, -14.2, -80, { tall: 1.2, long: 2.4 }); Y.area(LOOK.chips, disc(-48.8, -13.8, 2.6, 16), 0.03);
  for (const [x, y] of [[4.4, -9.3], [8.4, -12.5]]) { Y.area(LOOK.slabs, disc(x, y, 1.5, 16), 0.05); for (const [i, p] of disc(x, y, 1.1, 6, 20).entries()) Y.boulder(LOOK.pale, ...p, 0.27, 0.42, i); }
  Y.rod(LOOK.timber, [[1.6, -14.9, 0.22], [5.3, -15.9, 0.24]], 0.22, { sides: 9, size: 1.3, end: dull("#cdab7f") });
  // The sand behind the house, and the bed of the school's garden.
  Y.pit(LOOK.sand, [[-22.4, 41.6], [-19, 43.4], [-12.8, 45.6], [-3, 44], [-4, 37], [-11, 33.8], [-15, 31.8], [-19.6, 32.4], [-22.4, 35]], { edge: LOOK.timber, wide: 0.18, tall: 0.15 }); Y.stump(LOOK.timber, -16, 40); Y.stump(LOOK.timber, -17, 38.8, 0.2, 0.3); Y.hut(-18.4, 37, 20, 1.6, 1.4, { tall: 1.2, top: 1.7 });
  const bed = rect(6.8, 56.2, 12.4, 59.2); Y.row(LOOK.timber, bed, 0.12, 0.35, { closed: true }); Y.shrubs(bed, { tall: 0.5, many: 14, k: 6 }); Y.fence([[-29.6, 38.8], [-24, 41.6], [-12, 46]], { high: 1.2 });
  // The court for ball games in its tall fence, benches and bins.
  Y.fence([[-10.2, -34.4], [-8, -19.4], [8.8, -19.2], [9.4, -34.6]], { high: 3.2, color: "#5b6468" }); Y.fence([[-10.2, -34.4], [9.4, -34.6]], { high: 1.2, color: "#5b6468" }); Y.basket(-8, -27.6, 0); Y.basket(8, -27.2, 180); for (const l of [[[-7.4, -20.6], [7.8, -20.4], [8.2, -33.4], [-9, -33.4], [-7.4, -20.6]], [[0, -20.5], [-0.3, -33.4]]]) Y.stripe(LOOK.line, l, 0.08);
  for (const [x, y, t] of [[-9.6, 9, 180], [-18, 9.4, 180], [2, 8.6, 180], [12.4, -9.4, 90]]) Y.bench(x, y, t); Y.bin(13, 6); Y.bin(-36, -1.6);
}

function gymnasium(Y, light) {
  // The lower court of the new house: light setts, seats and wide steps up to the main house.
  Y.stairs(LOOK.pale, [-16.6, 33], [-16.6, 19.6], 2.1, -4.4, -3, { rail: light ? [] : [0.2, 6.7, 13.2] }); Y.stairs(LOOK.pale, [-10.8, 33], [-10.8, 19.6], 1.4, -2.75, -2.1); Y.stairs(LOOK.pale, [-7.3, 33], [-7.3, 19.6], 2.2, -2.05, -0.8, { rail: light ? [] : [0.2, 6.7, 13.2] });
  Y.retain(LOOK.gray, [[-15.8, 33.2], [-4.8, 33.2]], 0.25, -0.5); Y.retain(LOOK.gray, [[-13.2, 13.4], [-13.2, 19.3], [-4.8, 19.3]], 0.25, -0.45);
  if (light) return;
  Y.area(LOOK.setts, [[-37.6, 18.3], [-49.6, 17.9], [-52, 13.6], [-13.4, 13.4], [-13.4, 19.4], [-14.6, 19.6], [-14.6, 32.9], [-37.6, 32.9]], 0.03); Y.area(LOOK.setts, [[-12.4, -6], [-1.6, -6], [-1.6, 50], [-5.2, 50], [-5.6, 40], [-14.4, 40], [-15.6, 38], [-15.6, 33.4], [-4.6, 33.4], [-4.6, 19], [-12.4, 19]], 0.03); Y.area(LOOK.setts, [[-14.5, 19.7], [-5.1, 19.7], [-5.1, 32.9], [-14.5, 32.9]], 0.03);
  for (const [x, y] of [[-27.1, 29.6], [-20.2, 29.6], [-27.1, 23.4], [-20.2, 23.2]]) Y.treeSpot(x, y, 1.8); for (const [x, y] of [[-33.6, 28.3], [-31.7, 28.6], [-30.6, 28.5], [-33.6, 26.5], [-32.6, 26.3]]) Y.round(LOOK.pale, [[x, y, -0.1], [x, y, 0.45]], 0.36);
  Y.row(LOOK.pale, [[-32.4, 18.9], [-16.6, 18.9]], 0.7, 0.5); for (const [a, b] of [[-31.8, -28], [-26.4, -22.6], [-21, -17.2]]) Y.box(LOOK.wood, turned((a + b) / 2, 18.9, 0), [(a - b) / 2, -0.28, 0.5], [(b - a) / 2, 0.28, 0.56]); Y.row(LOOK.pale, [[-31.7, 20], [-31.7, 23]], 0.6, 0.45);
  Y.hedge([[-12.6, 13.6], [-12.6, 18.4]], { wide: 0.6, tall: 0.7 }); Y.hedge([[-12.4, 20], [-5, 20]], { wide: 0.5, tall: 0.6 }); for (const y of [23.3, 29.3, 36.8, 14.3]) Y.hedge([[-6.5, y], [-4.9, y]], { wide: 1.5, tall: 0.9 }); for (const [x, y] of [[-10.8, 37.6], [-8.6, 14.2]]) { Y.row(LOOK.pale, rect(x - 1, y - 0.9, x + 1, y + 0.9), 0.2, 0.45, { closed: true, over: 0.1 }); Y.shrubs(rect(x - 0.8, y - 0.7, x + 0.8, y + 0.7), { tall: 0.6, many: 4, k: 11 }); }
  // The southern yard with its tables, the square of steps to sit on, and a ring for ball games.
  Y.area(LOOK.asphalt, [[-43.5, -17.2], [-15, -17.2], [-12.5, -12.4], [14.6, -12], [14.6, -8.6], [21.6, -8.6], [21.6, -40], [15.4, -41], [-40, -41], [-40, -29], [-43.5, -29]], 0.02); Y.stripe(LOOK.curb, [[-32.2, -17.3], [-32.2, -41]], 0.5); Y.stripe(LOOK.curb, [[-9.1, -12.5], [-9.1, -41]], 0.5);
  for (const [x, y, t] of [[-1.2, -16.8, 90], [12.7, -31.5, 0], [12.7, -35.4, 0], [5.5, -38.7, 0], [-10.4, -39.4, 90]]) Y.pingpong(x, y, t, LOOK.gray); Y.block(LOOK.gray, 3.2, -16.4, 3.8, 3.8, 0.42); Y.block(LOOK.gray, 3, -16.2, 2.2, 2.2, 0.84); Y.block(LOOK.pale, 3, -16.2, 0.8, 0.8, 1.2);
  Y.ringed(LOOK.line, -26.3, -23, 1.9, 0.08); Y.basket(-21.8, -22.8, 180); Y.row(LOOK.gray, rect(-17.4, -30, -8.6, -22), 0.35, 0.45, { closed: true, over: 0.17 }); Y.hedge([[-46.4, -13], [-46.2, -39]], { wide: 1, tall: 0.9 });
  // The forecourt in the east: pale slabs scattered over gray paving, and cubes with wooden seats.
  Y.area(LOOK.slabs, [[36.8, -2], [42.5, -2], [42.5, 2.3], [54.6, 2.3], [54.6, 6.6], [63.4, 6.6], [63.4, 0], [71.4, 0], [71.4, 13.6], [62, 13.6], [62, 16.2], [47.5, 16.2], [47.5, 24], [42, 24], [41.6, 9.8], [38, 9]], 0.025);
  for (let i = 0; i < 64; i++) { const x = 42.4 + ((i * 7.31) % 28.4), y = 7 + ((i * 3.77) % 5.8); if (x > 54 && x < 64 && y < 7.4) continue; Y.area(LOOK.pale, rect(x, y, x + 0.8 + (i % 3) * 0.4, y + 0.45 + (i % 2) * 0.4), 0.045 + (i % 4) * 0.003); }
  for (const [x, y, t] of [[48.6, 4.1, 0], [52.7, 3.9, 0], [67.3, 0.8, 90]]) { const q = turned(x, y, t); Y.box(LOOK.pale, q, [-0.7, -0.62, -0.1], [0.7, 0.62, 0.42]); for (let i = 0; i < 6; i++) Y.box(LOOK.wood, q, [-0.74, -0.64 + i * 0.215, 0.43], [0.74, -0.45 + i * 0.215, 0.48]); }
  Y.hedge([[39.4, 9.4], [39.6, 24.6]], { wide: 1.6, tall: 1 }); for (const x of [40, 44.4, 65]) Y.racks(x + 1, x > 60 ? -4.6 : 12.6, 0, 5);
}

function ketteler(Y, light) {
  Y.area(LOOK.asphalt, [[-24.5, -31.5], [-24.5, 1.5], [-24.2, 9.5], [-20, 12.4], [4.6, 12.4], [9.2, 11.8], [6.6, 8], [6.4, -26], [-0.9, -31.5]], 0.02);
  if (light) return;
  // Streets for practising with a roundabout, painted on the asphalt. The right half mirrors the left one.
  const L = LOOK.line, half = (list) => { Y.stripe(L, list, 0.13); Y.stripe(L, list.map(([x, y]) => [-23.4 - x, y]), 0.13); }, bend = (x, y, a, b, r = 1.1) => arc(x, y, r, a, b, 5);
  half([...bend(-18.7, 4.7, 180, 90), ...bend(-13.4, 4.9, 90, 0, 0.8), [-12.6, 1], ...bend(-18.7, 2.1, 270, 180)]); half([[-19.8, 2.1], [-19.8, 4.7]]);
  half([[-12.7, -18.8], [-12.7, -2.4], ...bend(-13.8, -2.4, 0, 90), ...bend(-18.7, -2.4, 90, 180), [-19.8, -20.6], ...bend(-18.7, -20.8, 180, 270), [-16.2, -22], ...arc(-11.7, -23.2, 4.55, 164, 102, 8)]);
  half([...arc(-11.7, -23.2, 4.55, 196, 270, 10)]); half([[-16.1, -24.4], ...bend(-19.1, -25.5, 90, 180), ...bend(-19.1, -28.1, 180, 270)]); Y.ringed(L, -11.7, -23.2, 2.25, 0.13);
  for (const [x, y, v] of [[-11.5, 1.6, 1], [-11.5, -1.9, 1], [-11.6, -18.2, 1], [-21.8, 5.3, 1], [-1.9, 5, 1], [-22.2, -28.5, 1], [-2.6, -28.9, 1], [-19.4, 0, 0], [-13.4, 0, 0], [-9.7, 0, 0], [-19.6, -23.1, 0], [-16.9, -23, 0], [-6.7, -23.3, 0], [-4.7, -23.4, 0]]) Y.stripe(L, v ? [[x, y - 0.6], [x, y + 0.6]] : [[x - 0.6, y], [x + 0.6, y]], 0.13); Y.stripe(L, [[0, 9.7], [-0.9, -31.4]], 0.13);
  // The sand with its climbing frame, an old trunk, logs to balance on, and the tables.
  Y.pit(LOOK.sand, [[-55.8, 5.9], [-51.7, 6.4], [-43, 7], [-30.3, 7.4], [-30.3, 1.7], [-26.1, 1.6], [-26.3, -6.9], [-34.9, -7.1], [-38.5, -5.1], [-46.8, -5.1], [-49.5, -3.2], [-56.6, -3.7], [-54.5, 1.2]]); Y.area(LOOK.slabs, rect(-30.3, 1.7, -24.6, 6.2), 0.04);
  Y.nets(-49.8, 1.2, { r: 2.5, tall: 2.3, from: 10 }); Y.beam([-47.4, 0.8], [-45.4, 0.6], { tall: 0.9 }); Y.beam([-48.6, -0.8], [-46.8, -1.2], { tall: 0.5 }); Y.rod(LOOK.timber, [[-40.4, -2.4, 0.2], [-38.2, -2.8, 0.55], [-36.4, -3.9, 0.75], [-34.6, -4.6, 0.45], [-32.2, -4.9, 0.2]], [0.36, 0.16], { sides: 9, size: 1.3, end: dull("#cdab7f") });
  for (const y of [-0.8, -2.2, -3.6, -5.3]) Y.beam([-29.5, y + 0.12], [-28.2, y - 0.12], { tall: 0.32 }); Y.pingpong(-25.2, 4.2, 90); Y.pingpong(0.2, 3.4, 90, LOOK.green); Y.pingpong(8.2, 22.6, 0);
  Y.stairs(LOOK.gray, [-25.2, 8.4], [-25.2, 9.6], 4.6, -2.3, 0, { steps: 13 }); Y.row(LOOK.pale, [[-35.4, 8.2], [-25, 8.2]], 0.2, 0.2); Y.rod(LOOK.steel, [[-35.4, 8.2, 1.1], [-25, 8.2, 1.1]], 0.024); for (let i = 0; i < 7; i++) Y.pole(LOOK.steel, -35.4 + i * 1.73, 8.2, 1.1, 0.02);
  // The court inside: a wooden deck, paving and a bed with a square stone.
  Y.area(LOOK.wood, rect(23.3, 6, 33.6, 10.2), 0.06); Y.area(LOOK.setts, rect(23, -1.6, 33.8, 6), 0.03); Y.area(LOOK.soil, rect(22.8, -8.8, 33.8, -1.6), 0.03); Y.block(LOOK.pale, 28.1, -5.2, 1.7, 1.7, 0.5); Y.shrubs(rect(23, -8.6, 26.4, -2), { tall: 0.6, many: 8, k: 21 }); Y.shrubs(rect(30.4, -8.4, 33.4, -2.2), { tall: 0.7, many: 7, k: 22, bed: false }); Y.pole(LOOK.steel, 26.2, 4.4, 2.4, 0.03); Y.sail([[25.4, 3.6, 2.2], [27, 3.6, 2.2], [27, 5.2, 2.2], [25.4, 5.2, 2.2]], "#d9d5c8", { poles: null, sag: -0.35 }); Y.picnic(26.2, 1.6, 0); Y.bench(31.6, 3, 90);
  // Raised beds in the north, and the sign and the bicycles at the way in from the south.
  for (const r of [rect(11.4, 20.9, 12.3, 24.9), rect(15.6, 21, 18.2, 22.8)]) { Y.row(LOOK.timber, r, 0.1, 0.5, { closed: true }); Y.shrubs(r, { tall: 0.55, many: 5, k: 23 }); }
  Y.area(LOOK.slabs, [[16.2, -31], [22.2, -31], [21.6, -26], [16.4, -26]], 0.045); Y.racks(19.2, -34, 0, 5, { step: 0.8 }); Y.area(LOOK.pale, rect(10.8, -31.6, 14.6, -30), 0.04); Y.sign(LOOK.ketteler, [11.2, -30.8], [14.2, -30.8], 0.9, 0.75);
  for (const [x, y, t] of [[-21.4, 10.6, 180], [-6, 11, 180], [3.4, -8, 90], [-26.2, -10, 90]]) Y.bench(x, y, t); Y.bin(5, 9.6); Y.fence([[-24.8, -31.8], [-24.8, -8]], { high: 1.2 });
}

function stein(Y, light) {
  Y.pencil(-65, -46.6, "#c8372f", 2.6, 0.2); Y.pencil(-63.7, -46.9, "#e6bd2e", 2.6, 0.2); Y.pencil(-62.4, -47.1, "#3f8a4a", 2.6, 0.2); Y.pencil(-61.1, -47.4, "#2c5f9e", 2.6, 0.2);
  if (light) return;
  Y.area(LOOK.asphalt, [[-46.2, 5.4], [-10.9, 5.4], [-10.9, 0.5], [-12.6, -2], [-12.6, -38], [-41, -38], [-41.8, -22], [-42.8, -20.2], [-42.8, -14.8], [-42.3, -10.6], [-42.6, 0], [-46.2, 1]], 0.02);
  // Two rings of stone around the tree, with a gap to walk in, on red paving.
  Y.area(LOOK.red, disc(-20.9, -6, 6.4, 28), 0.05); Y.area(LOOK.soil, disc(-20.9, -6, 3.6, 20), 0.075); Y.tiers(LOOK.pale, -20.9, -6, [3.7, 4.3], { tall: 0.3, wide: 0.55, from: 190, to: 430 }); Y.tiers(LOOK.pale, -20.9, -6, [3.7], { tall: 0.3, wide: 0.5, from: 80, to: 180 });
  for (const [x, y] of [[-11.7, -6.3], [-11.8, -17.6]]) Y.pingpong(x, y, 90, LOOK.green); for (const [x, y] of [[-34.4, -11.6], [-34.7, -23.7], [-20.3, -17.9]]) { Y.area(LOOK.slabs, rect(x - 2, y - 2, x + 2, y + 2), 0.045); Y.treeSpot(x, y, 1.6); }
  // The planted edge in the west: a curved wall of rough stone, stumps and logs to balance on.
  const wall = [[-42.9, -14.8], [-44.6, -16], [-45.1, -17.6], [-44.3, -19.6], [-42.9, -20.3]]; wall.slice(1).forEach((b, i) => { const a = wall[i], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; Y.block([1, ["#b9b1a0", "#a99f8c", "#c4bcab"][(i + k) % 3]], a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.58, 0.45, 0.42 + (k % 2) * 0.06, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI); } }); Y.boulder(LOOK.pale, -42.6, -17.7, 0.55, 0.5);
  Y.shrubs([[-46, -4], [-43.4, -4], [-42.9, -14], [-46, -14]], { tall: 0.9, many: 13, k: 31 }); Y.shrubs([[-46, -20.6], [-43, -21], [-42.4, -36], [-46, -36]], { tall: 0.9, many: 16, k: 32 }); for (const [a, b] of [[[-42.2, -23], [-41.6, -26.4]], [[-41.5, -27], [-41.3, -30.4]]]) Y.beam(a, b, { tall: 0.4 }); for (const [x, y] of [[-39.6, -31], [-38.8, -31.8], [-37.8, -32.2], [-36.8, -32], [-36, -31.2]]) Y.stump(LOOK.timber, x, y, 0.24, 0.4);
  Y.box(LOOK.yellow, turned(-44.9, -2.6, 0), [-0.6, -0.5, 0], [0.6, 0.5, 1.15]); Y.box(LOOK.blue, turned(-43.5, -2.6, 0), [-0.6, -0.5, 0], [0.6, 0.5, 1.15]);
  // The small court, and the playground on wood chips: a climbing frame, a board to rock on, a curved log and a tower with a hut, a ramp and a blue slide.
  Y.area(LOOK.slabs, rect(14.9, -8.4, 28.8, 3.3), 0.025); Y.area([1, "#8b8f92"], rect(16, -7.2, 28, 0.7), 0.045); Y.stripe(LOOK.line, [[16.1, -7.1], [27.9, -7.1], [27.9, 0.6], [16.1, 0.6], [16.1, -7.1]], 0.08); Y.goal(16, -3.2, 90, { wide: 2.4, tall: 1.6, deep: 0.8 }); Y.goal(28, -3.2, 270, { wide: 2.4, tall: 1.6, deep: 0.8 });
  Y.pit(LOOK.chips, [[16.5, -8.7], [28.8, -8.7], [29.6, -26], [27.4, -26.3], [27.2, -37.6], [21, -38], [18.6, -33], [14, -27.5], [15.3, -19.6], [14.5, -14]], { edge: LOOK.timber }); Y.nets(20, -13.9, { r: 3, tall: 2.2, from: 5, inner: false }); Y.seesaw(23.8, -20.8, -42); Y.rod(LOOK.timber, [[16.2, -24, 0.4], [17.4, -24.5, 0.42], [18.8, -24.8, 0.42], [20.1, -24.9, 0.4]], 0.11, { sides: 8, size: 1.3 }); for (const [x, y] of [[16.6, -24.2], [18.2, -24.7], [19.7, -24.9]]) Y.pole(LOOK.timber, x, y, 0.38, 0.07, { sides: 7, size: 1.3 });
  Y.tower(24.2, -35.4, 0, { w: 1.8, d: 1.8, floor: 1.6, tall: 3.5, roof: dull("#5f7a45"), open: [1, 2], ladder: 0 }); Y.slide(24.2, -34.5, 90, { tall: 1.6, long: 3.3, side: LOOK.blue }); Y.planks([19.9, -35.4, 0.15], [23.3, -35.4, 1.6]);
  for (const [x, y, t] of [[14.6, -11, 270], [30.6, -6, 90], [30.6, -14, 90], [-30, 4.4, 180], [-22, 4.4, 180]]) Y.bench(x, y, t); Y.bin(-12, 2.6); Y.bin(30.2, 1.4); Y.fence([[-68, -44.2], [-60, -44.6]], { high: 1.4 }); Y.fence([[-57, -44.8], [-42.4, -45.4]], { high: 1.4 }); Y.racks(-52, -42.4, 0, 8);
}

function lambertus(Y, light) {
  Y.sail([[-7.5, 19, 2.9], [4, 22, 3.6], [-0.5, 11, 3]], "#e0633a", { sag: 0.15 }); Y.block(LOOK.pale, -1, -24.1, 0.5, 0.5, 2.1);
  if (light) return;
  // The yard with its lines of red brick, a bed for the large trees, and the round of gravel.
  const trees = [[-14, -4.4], [-8.6, -2.8], [0, -3.4], [4, -4.6], [6, -12], [3.6, -15], [-10, -18], [-14.8, -15.6]];
  Y.area(LOOK.slabs, [[-23, 25.8], [-16.2, 25.2], [-15.6, 22.5], [-12, 18.5], [-6, 19.5], [-2, 23], [5, 22.5], [14.5, 24.3], [17.2, 19.6], [19.6, 13], [22, 8], [24, 2], [18.4, -2], [20.4, -8], [22.8, -12], [23.6, -18], [26, -22], [23.5, -27], [17.5, -26], [16.8, -21], [4, -24.5], [3.7, -28.4], [-8, -30.6], [-12, -30.5], [-12, -35], [-22, -35], [-23, -30]], 0.02, { holes: [trees] }); Y.area(LOOK.soil, trees, 0.03); Y.row(LOOK.gray, trees, 0.22, 0.12, { closed: true });
  for (const [a, b] of [[[-16.9, 19.6], [-9.8, 15.2]], [[-9.8, 15.2], [-8.7, 1]], [[-8.7, 1], [-8.7, -2.6]], [[8.9, -15.6], [13.6, -21.4]], [[16.3, -25], [26, -21.6]], [[4.4, 22.6], [14.4, 24]]]) Y.stripe(LOOK.red, [a, b], 0.45, 0.04); Y.area([1, "#cfc6b4"], disc(-1, -23.8, 4.3, 26), 0.045); Y.round(LOOK.timber, [[-2.5, -28.5, -0.1], [-2.5, -28.5, 0.85]], 0.95, { sides: 14, size: 1.3, end: LOOK.soil }); Y.shrubs(disc(-2.5, -28.5, 0.6, 8), { tall: 1.3, many: 1, k: 41, bed: false });
  // The corner to play in: sand between logs, a frame of beams, nets to climb, an old trunk and seats of stone.
  Y.pit(LOOK.sand, [[9.8, 17.6], [10.6, 20.6], [15.4, 21.4], [17, 18.4], [14, 17], [11.4, 16.6]], { edge: LOOK.timber, wide: 0.2, tall: 0.2 }); for (const [x, y] of [[11, 17.6], [11.4, 20.2], [15.2, 20.6], [15.4, 18]]) Y.pole(LOOK.timber, x, y, 2.3, 0.08, { sides: 8, size: 1.3 }); for (const [a, b] of [[[10.6, 17.5, 2.3], [15.8, 17.9, 2.3]], [[11, 20.1, 2.3], [15.6, 20.7, 2.3]], [[11.2, 17.2, 2.42], [11.5, 20.6, 2.42]], [[13.2, 17.4, 2.42], [13.4, 20.8, 2.42]], [[15.3, 17.6, 2.42], [15.3, 21, 2.42]]]) Y.rod(LOOK.timber, [a, b], 0.07, { sides: 8, size: 1.3 });
  Y.pit(LOOK.chips, disc(4.6, 6.6, 3.6, 20), { edge: LOOK.timber }); Y.nets(4.6, 6.6, { r: 2.1, tall: 2.4, rope: LOOK.blue }); Y.rod(LOOK.timber, [[-15.8, 20.7, 0.3], [-13.6, 18.5, 0.3]], 0.34, { sides: 10, size: 1.3, end: dull("#cdab7f") }); for (const [x, y] of [[6.7, 16.5], [6.4, 14.1]]) Y.round(LOOK.pale, [[x, y, -0.1], [x, y, 0.45]], 0.42);
  for (const y of [23.6, 20, 16.4, 12.8]) Y.pingpong(-20.4, y, 90, LOOK.green); Y.hedge([[4, -25.6], [16, -22]], { wide: 1.6, tall: 1 }); Y.hedge([[-8.4, -31], [-11.4, -30.8]], { wide: 0.8, tall: 1 });
  for (const [x, y, t] of [[-15.4, 6, 90], [-15.4, -2, 90], [-15.4, -10, 90], [9.4, -14, 230], [18.4, -14, 270], [12, -19.6, 200]]) Y.bench(x, y, t); Y.bin(-14.6, 14); Y.bin(20.8, -19.4); Y.stairs(LOOK.gray, [13.6, 22], [15.2, 24.4], 1.6, 1, 1.5, { steps: 3 }); Y.racks(-9, -33.4, 90, 6);
}

function bultstrasse(Y, light) {
  Y.goal(78, 18.6, 122, { wide: 3, tall: 2 }); Y.goal(101.4, 32.2, 302, { wide: 3, tall: 2 });
  if (light) return;
  // The striped ways across the park between the houses.
  Y.bands([[50.4, 38], [54.6, 38], [57.6, 30], [66.2, -14.8], [61.8, -14.8], [53.4, 29]], 101.5); Y.bands([[60, 12.4], [61, 9.8], [65, 13.8], [63.4, 15.6]], 42, { step: 0.8 }); Y.bands([[62.6, 3.4], [63, 1.2], [75, -3.6], [74, -1.4]], -23, { step: 0.8 }); Y.bands([[59, 3.4], [55, 3.6], [36.4, -13], [38.8, -14], [55.6, 0.8], [59.4, 1]], 38, { step: 0.9 });
  // Rows of stone to sit on, a long seat and the red pitch.
  for (const [a, b] of [[[59.6, 30], [59, 24.6]], [[62, 29.6], [63.5, 21.6]], [[65.4, 28], [67, 18.4]]]) { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6); for (let i = 0; i < n; i++) { const P = (t) => [0, 1].map((j) => a[j] + (b[j] - a[j]) * t); Y.row(LOOK.pale, [P((i + 0.03) / n), P((i + 0.97) / n)], 0.7, 0.45); } } Y.row(LOOK.dark, [[60.4, 19.2], [61, 14.8]], 0.8, 0.45);
  Y.area(LOOK.clay, [[73, 26], [75.4, 28.6], [97, 40], [106, 24], [99, 15], [84.4, 10], [83, 10.2]], 0.025); Y.stripe(LOOK.line, [[76.2, 24.6], [97, 37.4], [104, 25], [84, 13], [76.2, 24.6]], 0.08); Y.stripe(LOOK.line, [[86.6, 31], [94, 19]], 0.08);
  // The round seat under the tree in the west.
  Y.tiers(LOOK.wood, 31, -38, [1.1], { tall: 0.45, wide: 0.5, long: 0.7, gap: 0.02 }); for (const [x, y] of [[-46.5, -57], [-46.5, -62]]) Y.treeSpot(x, y, 2); for (const [x, y] of [[22, -30], [12, -44], [28, -48]]) Y.bench(x, y, 0); Y.racks(1, -16.4, 0, 8); Y.racks(12, -16.4, 0, 8);
}

function pavilions(Y, light) {
  Y.area(LOOK.asphalt, [[-51, 18.8], [-38, 18.8], [-38, 13.3], [-13, 13.3], [-13, 31], [-24, 33], [-31, 33], [-36, 30.4], [-38.6, 27.6], [-51.2, 26.4]], 0.02);
  if (light) return;
  // Striped paving in front of the canopy, with tables, and more of it beside the lawn.
  Y.bands([[-50, -14], [-10, -14], [-10, -5.8], [-22, -5.8], [-37.8, -4.8], [-50, -4.8]], 90); Y.bands(rect(-38, 4, -23, 9.6), 90); Y.bands(rect(-14, -20.6, -10.2, -14), 90); Y.bands([[-22.4, -20.4], [-18.4, -20.4], [-18.4, -31.4], [-14, -31.8], [-14, -35.6], [-22.4, -35.4]], 90);
  for (const [x, y] of [[-21.8, -12.5], [-18.9, -12.4], [-15.8, -12.6]]) Y.picnic(x, y, 90, { look: LOOK.dark }); Y.picnic(-20.7, -27.8, 90, { look: LOOK.dark, long: 2.6 }); Y.pingpong(-45.7, 24.9, 3, LOOK.gray); for (const [x, y, c] of [[-42.4, 27.4, "#3a3f42"], [-41, 27.4, "#3a3f42"], [-39.1, 27.4, "#2c5f9e"], [-37.2, 26, "#e4b62c"]]) Y.box([4, c], turned(x, y, 0), [-0.55, -0.4, 0], [0.55, 0.4, 1.1]);
  for (const x of [-46, -40]) Y.racks(x, -8.4, 0, 6); Y.row(LOOK.gray, [[-51.4, 27], [-51.4, 14]], 0.2, 0.3); Y.bench(-30, 7, 180); Y.bench(-34.4, -9, 90); Y.bin(-24.4, -6.6); Y.hedge([[-51, 27.6], [-40, 31]], { wide: 1.2, tall: 1 });
}

function sproesslinge(Y, light) {
  Y.sail([[-15.1, -10.7, 2.5], [-8.8, -14.9, 2.3], [-10.1, -21.7, 2.6], [-17.4, -20.9, 2.4]], "#e8e2d2", { sag: 0.25 });
  if (light) return;
  // Sand in five places between the trees, with logs to balance on, a swing and a slide from a small tower.
  for (const r of [[[-7, 10.8], [-4.2, 10], [-3.6, 7.7], [-5.2, 5.1], [-8.3, 3], [-10.4, 2.3], [-10.7, 3.6], [-8.6, 5.4], [-8.4, 8.6]], [[-18.2, 3.6], [-16.6, 6.7], [-14, 6.2], [-12, 4.1], [-11.7, 2], [-14.8, 1.4], [-17.7, 1]], [[-12, -3.2], [-8.8, -3.2], [-6.8, -5.3], [-8.1, -10.2], [-10.4, -10.6], [-13, -9.4], [-16.1, -7.9], [-15.6, -5.8]], [[-4.9, -5.3], [-3.1, -3.7], [-1.6, -3.7], [-1.8, -7.9], [-3.1, -8.7], [-4.7, -7.9]], [[-13.8, -11.4], [-9.1, -14.9], [-9.9, -21.4], [-13.5, -28.2], [-15.6, -29.2], [-15.1, -24], [-17.4, -21.4]]]) Y.pit(LOOK.sand, r, { edge: LOOK.timber, tall: 0.14 });
  Y.swing(-6, 7, 62, { wide: 2.6, tall: 2.2 }); Y.tower(-16, 4.4, 20, { w: 1.2, d: 1.2, floor: 1.1, tall: 2.7, roof: dull("#b0453a"), open: [0], ladder: 2 }); Y.slide(-15.3, 4.6, 0, { tall: 1.1, long: 2.3 }); for (let i = 0; i < 4; i++) Y.beam([-4, -4.6 - i * 0.95], [-2.4, -4.9 - i * 0.95], { tall: 0.28, r: 0.08 });
  Y.nets(-11.4, -6.4, { r: 1.5, tall: 1.8 }); for (const [x, y] of [[-12.4, -16], [-11.6, -16.8], [-13, -18.4]]) Y.stump(LOOK.timber, x, y, 0.2, 0.35); Y.hut(-14, -25.4, 60, 1.7, 1.5, { tall: 1.25, top: 1.8, roof: dull("#4f7a4c") }); Y.rod(LOOK.timber, [[-9, -26.6, 0.24], [-7, -27.6, 0.24]], 0.22, { sides: 9, size: 1.3, end: dull("#cdab7f") });
  // The terrace at the bay, the way in with bicycles and its hedge.
  Y.area(LOOK.slabs, [[-0.8, 3.4], [-2.6, 3.4], [-4.3, 1.8], [-4.3, -2], [-2.6, -3.5], [-0.8, -3.5]], 0.04); Y.picnic(-2.7, 0, 90, { long: 1.4 }); Y.area(LOOK.slabs, rect(18.4, -8, 20.9, 3.6), 0.03); Y.area(LOOK.red, rect(18.4, 3.6, 23, 6), 0.03); Y.area(LOOK.red, rect(18.4, -10, 23, -8), 0.03); Y.racks(19.4, -0.6, 90, 6); Y.hedge([[22, 3.4], [22, -7.8]], { wide: 1.6, tall: 0.9 });
  Y.bench(-6.4, -12.6, 60); Y.bench(-4.6, -22, 90); Y.bin(20.6, -10.6);
}

const YARDS = {
  overberg: ["schulhof-overbergschule", { site: OVERBERG, spot: [15, 0], name: "Schulhof der Overbergschule", draw: overberg, notes: `${DAYS} The school's own photos show the climbing frame, the ring of stone seats, the painted streets and the sail. The parts of the frame, the benches and the bins are placed by estimate.` }],
  gesamtschule: ["schulhof-gesamtschule", { site: GESAMT, spot: [0, 10], name: "Schulhof der Gesamtschule Oelde", draw: gesamtschule, notes: `${DAYS} The striped paving, the steps, the beds with hedges and the climbing net in its round of sand are seen from above. The heights of walls and hedges are measured, and the benches, bins and the shape of the net are estimates.` }],
  schweitzer: ["schulhof-albert-schweitzer-schule", { site: SCHWEITZER, spot: [-10, 0], name: "Schulhof der Albert-Schweitzer-Schule", draw: schweitzer, notes: `${DAYS} The school's own photos show the yellow climbing frame and the red swing. The painted games are simplified, and the pipe, the small tower, the benches and the bins are partly estimates.` }],
  gymnasium: ["schulhof-thomas-morus-gymnasium", { site: THOMAS, spot: [10, 0], name: "Schulhof des Thomas-Morus-Gymnasiums", draw: gymnasium, notes: `${DAYS} The court with its steps, seats and trees, the southern yard with its tables and the pale slabs in the east are seen from above. The heights of walls and seats are measured. The slabs are scattered by a rule, and small things are estimates.` }],
  ketteler: ["schulhof-von-ketteler-schule", { site: KETTELER, spot: [-10, -5], name: "Schulhof der Von-Ketteler-Schule", draw: ketteler, notes: `${DAYS} The painted streets with the roundabout follow the aerial photo. The school's own photos show the sign, the bicycle stands and the playground. The old trunk in the sand, the benches and the court inside are partly estimates.` }],
  stein: ["schulhof-edith-stein-schule", { site: STEIN, spot: [-20, -10], name: "Schulhof der Edith-Stein-Schule", draw: stein, notes: `${DAYS} The school's own photos show the ring of stone around the tree, the curved wall, the tower with its hut and the four large pencils in front. The pencils, the tower, the benches and the fence are placed by estimate.` }],
  lambertus: ["schulhof-lambertus-schule", { site: LAMBERT, spot: [0, 0], name: "Schulhof der Lambertus-Schule Stromberg", draw: lambertus, notes: `${DAYS} The school's own photos show the lines of brick, the orange sail, the wooden frame, the nets and the tables. What stands under the trees, such as the nets, and the tables in the north are placed by estimate.` }],
  bultstrasse: ["schulgelaende-bultstrasse", { site: BULT, spot: [55, 5], name: "Schulgelände an der Bultstraße", draw: bultstrasse, notes: `${DAYS} The striped ways, the rows of stone, the red pitch and its goal are seen from above. The second goal, the lines on the pitch, the round seat and the bicycle stands are estimates.` }],
  pavilions: ["schulhof-bultstrasse-ganztag", { site: PAVILIONS, spot: [-25, 0], name: "Schulhof des Ganztags an der Bultstraße", draw: pavilions, notes: `${DAYS} The striped paving, the tables in front of the canopy and the table on the asphalt are seen from above. The bicycle stands, benches and bins are estimates.` }],
  sproesslinge: ["garten-kita-sproesslinge", { site: SPROSS, spot: [-5, -5], name: "Garten der Kita Die Sprösslinge", draw: sproesslinge, notes: `${DAYS} The places of the sand, the sail, the logs, the terrace, the bicycles and the hedge are seen from above. No open photo of the garden was found, so the swing, the small tower, the nets and the den are estimates.` }],
};
const wanted = process.argv.slice(2);
if (!wanted.length || wanted.includes("ketteler")) clearTrees(KETTELER, [[7.6, -23], [16, -23], [16, 12], [7.6, 12]], "they are the edge of the school's roof");
for (const [name, [id, o]] of Object.entries(YARDS)) if (!wanted.length || wanted.includes(name)) await putYard(id, o);
