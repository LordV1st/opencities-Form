// The Letter Sportpark, home of VfB Germania Lette: its clubhouse of 2024 and the stand beside the pitch. The pitch, the tennis courts and the hut are in oelde-sportpark-platz.mjs.
// The site's x axis runs from the pitch toward the clubhouse and its y axis along the pitch toward the northeast, both in meters from near the center spot. Heights count from the clubhouse's floor, 73.1 m above the sea. The pitch lies about 0.4 m lower.
import { GLASS, site } from "./oelde-schule-kit.mjs";

export const SPORTPARK = site(441974.943, 5748274.528, -50.826, 73.1);
/** The lines along both sides of the pitch, its middle and the line of the goal in the northeast. The other goal is as far away in the southwest. */
export const PITCH = { left: -31.2, right: 32.8, middle: 0.8, goal: 50.05 };
/** The club's own photos, which show the walls, the stand and its seats. */
export const CLUB = "https://www.vfb-lette.de/";
const { ceil } = Math;
export const BRICK = "#99594a";
const TILE = "#4b4e52", WHITE = "#ecece8", ZINC = "#84898b", CONCRETE = "#bdbdb6", SHEET = "#c4c9ca", BEAM = "#7b817f", SEATS = ["#23875a", "#e8eae6"];
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** The clubhouse's roof: where its ridge is, how high, and how much both sides fall in a meter. */
const RIDGE = -2.55, TOP = 7.62, roofAt = (y) => TOP - Math.abs(y - RIDGE) * 0.54;
/** Its eaves in the northeast, and its two gables: the outer edge, the wall below, the side it looks to and its eaves in the southwest. */
const EAVES = 5.6, GABLES = [[51, 51.9, -1, -10.75], [86.2, 85.6, 1, -9.3]];

export function vereinsheim() {
  const s = SPORTPARK.draw(), { wall, plane, block, pane } = s, up = ([, y]) => roofAt(y);
  // One storey of brick with rooms under the roof. In the northeast the longer part stands back under the eaves.
  block(51.9, 63.9, -8.7, 5.4, -0.6, 3.2, BRICK); block(63.9, 85.6, -8.7, 3.55, -0.6, 3.2, BRICK); block(51.9, 54.5, -10.45, -8.7, -0.6, 3, BRICK);
  plane(box(51.9, -8.7, 85.6, RIDGE), 3.1, up, BRICK, TILE); plane(box(51.9, RIDGE, 85.6, 3.55), 3.1, up, BRICK, TILE); plane(box(51.9, 3.55, 63.9, 5.4), 2.9, up, BRICK, TILE);
  // The eaves and the overhang at the gables, in narrow strips, because the underside of a sloping part is flat. `trim` covers their steps up close.
  const eaves = (x0, x1, y0, y1, deep = 0.55) => { const n = ceil((y1 - y0) / deep); for (let i = 0; i < n; i++) plane(box(x0, y0 + ((y1 - y0) * i) / n, x1, y0 + ((y1 - y0) * (i + 1)) / n), null, up, WHITE, TILE); };
  eaves(63.9, 85.6, 3.55, EAVES); eaves(51.9, 63.9, 5.4, EAVES); eaves(62.9, 85.6, -9.3, -8.7); eaves(51.9, 62.9, -10.75, -8.7);
  for (const [edge, wall, , foot] of GABLES) for (const [y0, y1] of [[foot, RIDGE], [RIDGE, EAVES]]) eaves(Math.min(edge, wall), Math.max(edge, wall), y0, y1, 0.3);
  const nw = wall([51.9, 5.4], [51.9, -8.7]), sw = wall([51.9, -8.7], [85.6, -8.7]), se = wall([85.6, -8.7], [85.6, 3.55]), ne = wall([63.9, 5.4], [51.9, 5.4]), back = wall([85.6, 3.55], [63.9, 3.55]);
  // Gutters and downpipes.
  for (const [a, b, y] of [[86.2, 51, EAVES], [51, 62.9, -10.75], [62.9, 86.2, -9.3]]) wall([a, y], [b, y]).box(0, Math.abs(b - a), roofAt(y) - 0.14, roofAt(y) - 0.02, 0.12, ZINC);
  sw.pipe(33.55, -0.4, 3.9); ne.pipe(11.85, -0.4, 3.15); ne.pipe(0.15, -0.4, 3.15); sw.pipe(11.2, -0.4, 3.9);

  const frame = { frame: WHITE, d: 0.03, t: 0.08 }, small = (f, u, w, z0, z1, more) => f.win(u, w, z0, z1, { cols: 1, sill: true, sillColor: "#8d8f90", ...frame, ...more }), tall = (f, u, w) => f.win(u, w, 0.05, 2.7, { cols: 1, rows: 3, ...frame }), door = (f, u, w, z1 = 2.7, pane = GLASS) => f.door(u, w, 0.03, z1, WHITE, { pane, d: 0.04 });
  // Toward the tennis courts: changing rooms, with frosted panes and white doors.
  for (const x of [64.7, 68.5, 71.65]) { door(sw, x - 51.9, 1.05, 2.75, "#dfe4e4"); sw.box(x - 52.5, x - 51.3, -0.02, 0.04, 0.9, "#55504e"); }
  for (const [x, w] of [[66.9, 1.2], [70, 1.35], [73.9, 1.4], [77.2, 1.45], [80.6, 1.4], [83.9, 1.4]]) small(sw, x - 51.9, w, 1.75, 2.8, { pane: "#c6d0d3" });
  // Toward the village: small windows below, and two tall ones with closed shutters and rails above them.
  for (const y of [-3.27, -1.22, 0.83]) small(se, y + 8.7, 1.55, 1.75, 2.6);
  for (const y of [-3.25, -1.17]) { se.win(y + 8.7, 1.52, 3.2, 5.2, { cols: 1, shut: 1, shutter: "#d3d6d5", ...frame }); for (const z of [3.45, 3.7, 3.95, 4.2]) se.box(y + 7.86, y + 9.54, z, z + 0.035, 0.16, "#b9bec0", { back: 0.06 }); }
  // Toward the stand.
  for (const y of [3.4, 1.3]) small(nw, 5.4 - y, 1.4, 1.6, 2.6);
  for (const [y, shut] of [[-1.4, 0], [-3.1, 0], [-4.7, 1]]) small(nw, 5.4 - y, 1, 3.95, 5.25, { rows: 2, shut });
  door(nw, 5.4 + 2.05, 1.1, 2.45); door(nw, 5.4 + 4.7, 1.1, 2.45); small(nw, 5.4 + 7.9, 1, 0.6, 2.45);
  // Toward the lawn: doors and tall windows, with small high ones between them.
  small(ne, 63.9 - 53.45, 1.1, 1.8, 2.7); door(ne, 63.9 - 56.1, 0.85); tall(ne, 63.9 - 58.6, 0.95); tall(ne, 63.9 - 62.35, 0.95);
  for (const [x, w] of [[67.75, 0.9], [70.8, 0.85], [74.9, 0.85], [78.05, 0.8], [81.25, 0.75], [84.4, 0.8]]) tall(back, 85.6 - x, w); for (const [x, w] of [[73.3, 1], [76.5, 1], [79.7, 0.95], [82.75, 1.1]]) small(back, 85.6 - x, w, 1.75, 2.7);
  // The porch: posts with white braces under the eaves, and the bar's shutter behind it.
  const porch = wall([54.5, -10.45], [62.9, -10.45]);
  for (const u of [4.1, 8.25]) { porch.box(u - 0.08, u + 0.08, -0.5, 3, 0.08, WHITE, { back: -0.08 }); for (const k of u > 8 ? [-1] : [-1, 1]) porch.bar(u, 2.1, u + k * 0.85, 2.98, 0.12, 0.05, WHITE, { back: -0.05 }); }
  porch.box(0, 8.4, 2.84, 3.02, 0.08, WHITE, { back: -0.08 }); const side = wall([62.75, -10.45], [62.75, -8.7]); side.bar(0.1, 2.1, 0.9, 2.98, 0.12, 0.05, WHITE, { back: -0.05 }); side.box(0, 1.75, 2.84, 3.02, 0.08, WHITE, { back: -0.08 });
  small(sw, 4.6, 2.4, 1, 2.45, { shut: 0.55, shutter: WHITE }); door(sw, 8.6, 1.05, 2.45);
  // The solar modules are laid on by npm run solar, from solar-areas.json.
  for (const x of [65.9, 70.05, 74.8, 79.6]) pane(x - 0.55, x + 0.55, 0.35, 1.75, up); for (const x of [70.05, 74.8, 79.6]) pane(x - 0.6, x + 0.6, -7.3, -5.9, up);
  return s.done({ id: "w1329033774", name: "Vereinsheim des VfB Germania Lette", photos: [CLUB], notes: "The clubhouse was opened on September 1, 2024. The club's own photos show the brick, the windows and doors and the roof windows. The wall under the porch is partly estimated." });
}

export function tribuene() {
  const s = SPORTPARK.draw(), { wall, plane, block } = s, up = ([x]) => 4.62 - (x - 37.7) * 0.062, low = (x) => 3.52 - (x - 37.7) * 0.045, G = -0.75, W = 10.1;
  // The roof falls gently to the back. Steel beams carry it on four pillars of concrete.
  plane(box(37.75, -10.25, 45.05, 10.25), 3.95, up, "#dcdeda", SHEET);
  const front = wall([37.7, 10.3], [37.7, -10.3]), ends = [wall([45.1, 10.3], [37.7, 10.3]), wall([37.7, -10.3], [45.1, -10.3])], rear = wall([45.1, -10.3], [45.1, 10.3]);
  front.box(0, 20.6, low(37.7), 4.65, 0.03, SHEET); rear.box(0, 20.6, 3.75, 4.2, 0.03, SHEET); rear.box(0, 20.6, 3.62, 3.75, 0.14, ZINC); for (const u of [0.35, 20.25]) rear.pipe(u, -0.4, 3.65);
  ends.forEach((f, k) => { for (let i = 0; i < 12; i++) { const [a, b] = [(7.4 * i) / 12, (7.4 * (i + 1)) / 12], X = (u) => (k ? 37.7 + u : 45.1 - u); f.lean(a, b, low((X(a) + X(b)) / 2), up([X(a)]) + 0.03, up([X(b)]) + 0.03, 0.03, SHEET); } });
  for (const y of [-9.95, -3.4, 3.4, 9.95]) { block(37.85, 44.9, y - 0.11, y + 0.11, 3.55, 3.95, BEAM); block(43.95, 44.72, y - 0.2, y + 0.2, G, 3.6, CONCRETE); }
  for (const x of [39.7, 41.9]) block(x - 0.07, x + 0.07, -10.2, 10.2, 3.75, 3.95, BEAM);
  // Plain boards where the club shows its sponsors. `trim` draws the green shield between them.
  const boards = (f, list, z0, z1) => { for (const [a, b, color] of list) f.panel(a, b, z0, z1, color, 0.06); };
  boards(front, [[0.3, 3.1, "#edefec"], [3.3, 6.1, "#dcebe3"], [6.3, 8.8, "#edefec"], [11.1, 13.9, "#dfe8d6"], [14.1, 16.9, "#f0ece8"], [17.1, 20.3, "#3b3f45"]], 3.68, 4.5);
  boards(ends[0], [[0.3, 2.3, "#2c5591"], [2.6, 7, "#d9dcdc"]], 3.68, 4.12); boards(ends[1], [[0.4, 6.8, "#e4e7e4"]], 3.7, 4.12);
  // Three steps with seats, a platform behind them, and walls of concrete that slope down with the steps.
  const steps = [[39.3, -0.03], [40.2, 0.32], [41.1, 0.67]]; for (const [x, z] of steps) block(x, 44.3, -W, W, G, z, CONCRETE);
  for (const y of [-W - 0.2, W]) { block(41.3, 44, y, y + 0.2, G, 1.45, CONCRETE); const f = y > 0 ? wall([41.3, W + 0.2], [39.2, W + 0.2]) : wall([39.2, y], [41.3, y]), [a, b] = y > 0 ? [1.45, 0.2] : [0.2, 1.45]; f.lean(0, 2.1, G, a, b, 0, CONCRETE, { back: -0.2 }); }
  block(44.15, 44.35, -W, W, G, 1.45, CONCRETE);
  for (const y of [9.35, -0.2, -9.45]) steps.forEach(([x, z]) => block(x - 0.4, x + 0.05, y - 0.55, y + 0.55, G, z - 0.17, "#c8c8c1"));
  steps.forEach(([x, z], r) => { for (let i = 0; i < 27; i++) { const y = i < 14 ? 8.5 - i * 0.585 : -1.25 - (i - 14) * 0.585, c = SEATS[(i + r) % 2]; block(x + 0.06, x + 0.46, y - 0.22, y + 0.22, z + 0.02, z + 0.1, c); block(x + 0.42, x + 0.49, y - 0.21, y + 0.21, z + 0.08, z + 0.42, c); } });
  // Boards under the eaves behind the platform, over panes that nobody sees, and tables to stand at.
  const hang = wall([44.2, W], [44.2, -W]); boards(hang, [[0.45, 3.4, "#dde5d8"], [3.5, 6.4, "#33415f"], [7.15, 9.2, "#b7423c"], [9.2, 11, "#ecebe4"], [11, 13.1, "#b7423c"], [13.9, 19.6, "#e2e6dc"]], 2.55, 3.3); for (const u of [0.42, 6.55, 7, 13.35, 13.7, 19.7]) hang.box(u - 0.025, u + 0.025, 1.45, 3.6, 0.04, "#9aa0a2"); for (const [a, b] of [[0.42, 6.55], [7, 13.35], [13.7, 19.7]]) for (const z of [2.6, 3.22]) hang.box(a, b, z, z + 0.03, 0.03, "#9aa0a2");
  for (const y of [5.6, 3.2, -0.6, -3, -6.4]) { block(42.55, 43.05, y - 1.1, y + 1.1, 1.38, 1.43, "#b98f57"); for (const k of [-0.75, 0.75]) block(42.62, 42.98, y + k - 0.03, y + k + 0.03, 0.67, 1.38, "#3f5a49"); }
  block(37.85, 37.93, -10.2, -10.12, -0.6, low(37.9), "#4a4f50"); block(43.3, 43.85, -9.8, -9.2, 0.67, 1.5, "#3c4143");
  return s.done({ id: "w1569174748", name: "Tribüne im Letter Sportpark", photos: [CLUB], notes: "The club's own photos show the seats, the pillars, the steps and the boards. The boards carry plain colors here, without names or the club's crest. The panes behind the seats are left out, because they are clear." });
}

/** What sections can't show, because their lower edges are flat: smooth white boards along the clubhouse's gables, with the wood under the overhang, and the shield on the stand where the club has its crest. The model of the terrace draws them. */
export function trim(Y, { board, crest }) {
  const L = (x, y, z) => Y.level([x, y, z]);
  for (const [x, wall, s, foot] of GABLES) for (const y of [foot, EAVES]) {
    const P = [y, RIDGE], z = P.map(roofAt), [o, i] = [x + s * 0.08, wall + s * 0.02], strip = (x0, z0, x1, z1, out) => Y.m.quad(board, [L(x0, P[0], z[0] + z0), L(x0, P[1], z[1] + z0), L(x1, P[1], z[1] + z1), L(x1, P[0], z[0] + z1)], { out });
    strip(o, -0.3, o, 0.09, L(68, -2.5, 3)); strip(o, 0.09, o - s * 0.14, 0.09, L(68, -2.5, -90)); strip(o, -0.3, i, -0.3, L(68, -2.5, 99));
  }
  const shield = [[-0.72, 4.74], [-0.36, 4.68], [0, 4.76], [0.36, 4.68], [0.72, 4.74], [0.66, 3.95], [0.42, 3.58], [0, 3.32], [-0.42, 3.58], [-0.66, 3.95]], edges = shield.map((p, i) => [p, shield[(i + 1) % shield.length]]);
  for (const [look, x, k] of [[board, 37.56, 1], [crest, 37.54, 0.92]]) for (const e of edges) Y.m.tri(look, [[0, 4.05], ...e].map(([v, z]) => L(x, 0.35 + v * k, 4.05 + (z - 4.05) * k)), { out: L(44, 0, 4) });
  for (const [p, r] of edges) Y.m.quad(crest, [[37.56, p], [37.56, r], [37.68, r], [37.68, p]].map(([x, [v, z]]) => L(x, 0.35 + v, z)), { out: L(37.6, 0.35, 4.05) });
}
