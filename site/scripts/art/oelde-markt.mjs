// Three old houses on Oelde's market square: a black and white timber house, the former school in red brick, and a brick house with a plastered gable.
import { rect } from "./oelde-tools.mjs";
import { HEIGHTS, house, sources } from "./oelde-altstadt.mjs";

/** Am Markt 1: white walls between dark timber, with a half hip toward the square. */
export function am_markt_1() {
  const b = house(440978.781, 5741961.375, 107.33), { block, add, roof, pane, plane, wall } = b;
  const WHITE = "#efefec", BEAM = "#4b3a31", TILE = "#44494e", W = 10.0, D = 11, STONE = "#8f9088";
  add([[0, 0], [9.8, 0], [10.1, 10.8], [0.4, 11.1]], 0, 5.3, WHITE);
  const r = roof({ y0: 0, y1: D, left: [-0.35, 5.02], right: [W + 0.5, 5.02], top: [5.1, 11.7], front: { z: 8.95, y: 2.9 }, wall: WHITE, tile: TILE });
  for (const [x0, x1] of [[-0.42, -0.3], [W + 0.45, W + 0.57]]) block(x0, x1, 0, D, 4.95, 5.08, "#3c4043");
  pane(1.2, 2.2, 1.6, 2.5, ([x]) => r.L(x), { glass: "#c9d2d8" }); pane(1.5, 2.4, 6.4, 7.3, ([x]) => r.L(x), { glass: "#c9d2d8" });
  // Solar panels on the slope toward the yard
  for (const [x0, x1, y0, y1] of [[2.55, 4.75, 3.15, 11.0], [1.15, 2.45, 3.15, 6.2], [1.15, 2.45, 7.5, 11.0]]) plane(rect(x0, x1, y0, y1), null, ([x]) => r.L(x) + 0.13, "#2b3038", "#20262f");

  const f = wall([0, 0], [W, 0]), us = [1.13, 2.95, 4.72, 6.75, 8.78];
  const win = (g, u, z0, z1, w = 1.14) => g.win(u, w, z0, z1, { t: 0.1, d: 0.045 });
  f.box(0, W, 0, 0.27, 0.05, STONE);
  for (const u of us) { win(f, u, 0.95, 2.3); win(f, u, 3.75, 5.1); }
  win(f, 2.95, 6.6, 7.95, 1.18); win(f, 6.85, 6.6, 7.95, 1.18);
  const pairs = us.flatMap((u) => [u - 0.68, u + 0.68]), gaps = [[0.3, 0.42], ...us.slice(1).map((u, i) => [us[i] + 0.68, u - 0.68]), [9.46, 9.92]], attic = [1.75, 2.27, 3.63, 4.05, 5.35, 6.02, 7.52, 8.12];
  f.timber({
    posts: [[0.1, 0.25, 5.2, 0.22], [W - 0.1, 0.25, 5.2, 0.24], ...pairs.map((u) => [u, 0.27, 5.2]), ...attic.map((u) => [u, 5.35, Math.min(8.75, r.at(u) - 0.25)]), [9.3, 5.35, 5.75]],
    rails: [[5.27, 0, W, 0.2], [2.4, 0.1, W, 0.15], [6.48, r.atL(6.6), r.atR(6.6)], [8.08, 2.27, 3.63], [8.08, 6.02, 7.52], [7.6, 3.63, 6.02, 0.13], [7.6, r.atL(7.75), 2.27, 0.13], [7.6, 7.52, r.atR(7.75), 0.13], [8.72, r.atL(8.8), r.atR(8.8), 0.2], ...us.flatMap((u) => [[0.82, u - 0.68, u + 0.68], [3.62, u - 0.68, u + 0.68]]), ...gaps.flatMap(([a, c]) => [[1.3, a, c, 0.13], [3.92, a, c, 0.13]])],
  }, BEAM);
  f.verge([[-0.35, 5.02], [r.atL(8.95), 8.95]], 0.26, BEAM, TILE); f.verge([[r.atR(8.95), 8.95], [W + 0.5, 5.02]], 0.26, BEAM, TILE);
  f.box(r.atL(8.95) - 0.05, r.atR(8.95) + 0.05, 8.82, 8.97, 0.34, "#34383b");

  // The side toward the square's corner, with the door
  const g = wall([9.8, 0], [10.1, 10.8]);
  g.box(0, g.long, 0, 0.27, 0.05, STONE);
  for (const u of [1.05, 3.3, 5.75]) win(g, u, 3.7, 4.95, 1.1);
  for (const u of [0.85, 3.25]) win(g, u, 0.95, 2.2, 1.1);
  g.timber({
    posts: [[0.1, 0.25, 5], ...[0.42, 1.68, 2.65, 3.92, 5.1, 6.4].map((u) => [u, 0.27, 5]), [8.0, 4.2, 5], [9.7, 0.27, 5]],
    rails: [[2.4, 0, 6.4], [3.55, 0.42, 1.68], [3.55, 2.65, 3.92], [3.55, 5.1, 6.4], [3.85, 1.68, 2.65], [3.85, 3.92, 5.1], [0.82, 0.42, 1.68], [0.82, 2.65, 3.92], [1.35, 1.68, 2.65], [1.35, 3.92, 5.1], [4.1, 6.4, 9.7, 0.28]],
    braces: [[1.78, 3.4, 2.45, 0.3], [0.1, 2.3, 0.4, 3.4]],
  }, BEAM);
  g.door(5.75, 1.1, 0.2, 2.3, "#3f332c", { pane: PANE_DARK });
  g.box(7.0, 8.9, 1.85, 3.15, 0.1, "#e4e6e4"); g.box(7.1, 8.8, 2.75, 3.05, 0.11, "#2c7f62"); g.box(7.1, 8.8, 2.0, 2.12, 0.11, "#3a3d3f");
  // The other two sides stand close to their neighbors, so only the timber is hinted at
  for (const h of [wall([0.4, 11.1], [0, 0])]) h.timber({ posts: [0.2, 2.4, 4.6, 6.8, 9, 10.9].map((u) => [u, 0.2, 5]), rails: [[2.4, 0, h.long], [4.95, 0, h.long]] }, BEAM);
  return {
    id: "w346627899", name: "Am Markt 1", shapeSources: sources(346627899, "Oelde - Am Markt 1.jpg", "Lange Straße in Oelde - panoramio.jpg"),
    notes: `${HEIGHTS} The front and the side with the door follow a photo. The two sides that no photo shows are estimated.`, sections: b.out,
  };
}
const PANE_DARK = "#2f363c";

/** Am Markt 8: the former school, with a cross gable under a carved truss. */
export function am_markt_8() {
  const b = house(441023.984, 5742024.914, 0.02), { block, add, plane, pane, chimney, wall } = b;
  const BRICK = "#9d513e", FIELD = "#944a39", DARK = "#5b443e", BAND = "#6a4a42", STONE = "#a19a88", TILE = "#6f5f5b", BARGE = "#7c5049", SOFFIT = "#4d3832", W = 18.44, D = 12.04, RIDGE = 14.1, Y = 6.2, FALL = 0.7, up = (y) => RIDGE - Math.abs(y - Y) * FALL, OVER = 0.95;
  add([[0, 0], [W, 0], [W, D], [-0.4, D]], 0, 9.3, BRICK);
  // The roof, and the wedge of wall under it at both ends
  const front = up(-OVER), back = up(D + OVER), X = 8.95, HALF = 4.45, PEAK = 14.35, RISE = 1.19, cross = (x) => PEAK - Math.abs(x - X) * RISE;
  for (const [x, foot] of [[-0.2, X - HALF], [W, X + HALF]]) plane([[x, -OVER], [foot, -OVER], [X, Y], [x, Y]], front - 0.12, ([, y]) => up(y), BRICK, TILE);
  plane(rect(-0.2, W, Y, D + OVER), back - 0.12, ([, y]) => up(y), BRICK, TILE);
  wall([W, 0], [W, D]).verge([[-OVER, front], [Y, RIDGE], [D + OVER, back]], 1.0, BARGE, TILE, { thick: 0.34, step: 0.2, under: SOFFIT }); wall([-0.2, D], [-0.2, 0]).verge([[-OVER, back], [D - Y, RIDGE], [D + OVER, front]], 0.95, BARGE, TILE, { thick: 0.34, step: 0.11, under: SOFFIT });
  // The cross gable stands a little in front of the wall
  const L = 5.0, R = 13.2, OUT = -0.32;
  block(L, R, OUT, 0.2, 0, 9.6, FIELD);
  plane([[X - HALF, OUT], [X, OUT], [X, Y]], 8.95, ([x]) => cross(x), BRICK, TILE); plane([[X, OUT], [X + HALF, OUT], [X, Y]], 8.95, ([x]) => cross(x), BRICK, TILE);

  const lintel = (f, u, z, w = 1.4) => { f.box(u - w / 2, u + w / 2, z, z + 0.13, 0.1, DARK); f.box(u - w / 2 - 0.08, u + w / 2 + 0.08, z + 0.13, z + 0.24, 0.16, "#4f4a49"); };
  const high = (f, u) => { f.win(u, 1.02, 5.5, 7.6, { bar: 0.3, rows: 2, arch: 0.1 }); lintel(f, u, 7.76); }, low = (f, u) => { f.win(u, 1.08, 1.86, 3.85, { bar: 0.3, rows: 2, arch: 0.1 }); f.box(u - 0.75, u + 0.75, 1.72, 1.86, 0.13, DARK); lintel(f, u, 4.0); };
  const blind = (f, u, z0, z1, w = 1.08) => { f.box(u - w / 2, u + w / 2, z0, z1, 0.012, "#7d4a3d"); f.box(u - w / 2 - 0.05, u - w / 2, z0, z1, 0.03, "#5e3027"); lintel(f, u, z1 + 0.16); };
  const bands = (f, long = f.long, u0 = 0) => { f.box(u0, long, 0, 0.82, 0.09, STONE); f.box(u0, long, 0.82, 0.93, 0.14, "#8e8876"); f.box(u0 - 0.02, long + 0.02, 5.25, 5.42, 0.09, BAND); };

  // The south front: two windows, the cross gable, two windows
  const s = wall([0, 0], [W, 0]);
  bands(s); s.box(0, L, 8.45, 9.2, 0.06, DARK); s.box(R, W, 8.45, 9.2, 0.06, DARK);
  for (const u of [1.78, 4.0, 14.2, 16.7]) { high(s, u); low(s, u); }
  for (const u of [1.7, 4.5, 14.2, 17]) s.box(u - 0.45, u + 0.45, 0.15, 0.5, 0.1, "#4a4b4a");
  s.box(-0.95, L - 0.7, front - 0.1, front + 0.03, OVER + 0.1, "#6d6f70", { back: OVER }); s.box(R + 0.3, W + 0.95, front - 0.1, front + 0.03, OVER + 0.1, "#6d6f70", { back: OVER });
  const c = wall([L, OUT], [R, OUT]), M = X - L, w = c.long;
  bands(c);
  // Pilasters between arched fields
  for (const [u0, u1] of [[0, 0.42], [2.72, 3.0], [M + 0.92, M + 1.2], [w - 0.42, w]]) c.box(u0, u1, 0.93, 8.7, 0.12, BRICK);
  for (const [u, half, z] of [[1.57, 1.12, 8.45], [M, 1.32, 10.45], [w - 1.57, 1.12, 8.45]]) { c.under(u - half - 0.2, u + half + 0.2, z - 0.35, (x) => z + Math.sqrt(Math.max(0, (half + 0.2) ** 2 - (x - u) ** 2)), 10, 0.09, DARK); c.under(u - half, u + half, z - 0.4, (x) => z + Math.sqrt(Math.max(0, half * half - (x - u) ** 2)), 10, 0.11, FIELD); }
  for (const u of [1.57, w - 1.57]) { high(c, u); low(c, u); } high(c, M);
  c.box(M - 0.75, M + 0.75, 0.2, 3.4, 0.03, "#54463d"); c.door(M, 1.2, 0.3, 3.3, "#6a5f50", { over: 0.8, pane: PANE_DARK, d: 0.05 }); lintel(c, M, 3.55, 1.7); c.box(M - 1.1, M + 1.1, 0, 0.18, 1.1, STONE); c.box(M - 0.95, M + 0.95, 0, 0.34, 0.75, STONE);
  for (const k of [-0.56, 0.56]) c.win(M + k, 0.62, 9.35, 10.75, { d: 0.13, arch: 0.3, bar: 0.25 });
  c.box(M - 1.15, M + 1.15, 9.2, 9.33, 0.17, DARK); c.arch(M, 0.9, 12.35, 12.45, 12.8, 0.03, "#4b3a35", { n: 6 });
  c.verge([[M - HALF, cross(X - HALF)], [M, PEAK], [M + HALF, cross(X + HALF)]], 0.68, BARGE, TILE, { thick: 0.34, step: 0.14, under: SOFFIT });
  // The carved truss in the peak
  c.box(M - 1.55, M + 1.55, 12.35, 12.5, 0.6, BARGE, { back: 0.45 }); c.box(M - 0.08, M + 0.08, 12.5, 14.1, 0.6, BARGE, { back: 0.45 });
  for (const k of [-1, 1]) { c.bar(M + k * 1.3, 12.5, M + k * 0.95, 13.15, 0.12, 0.58, BARGE, { back: 0.46 }); c.bar(M + k * 0.95, 13.15, M, 13.65, 0.12, 0.58, BARGE, { back: 0.46 }); c.box(M + k * 1.35 - 0.1, M + k * 1.35 + 0.1, 12.0, 12.4, 0.58, BARGE); }
  c.box(0.65, 2.25, 0.98, 1.5, 0.12, "#e8e9e8");
  for (const u of [L - 0.12, R + 0.12]) s.pipe(u, 0.2, 9.0, "#77797a");

  // The west gable, with a glazed bay on the upper floor. Its left end is the north corner.
  const g = wall([-0.4, D], [0, 0]), at = (y) => D - y;
  bands(g);
  for (const y of [9.3, 5.9, 2.45]) { g.box(at(y) - 0.65, at(y) + 0.65, 1.55, 1.68, 0.12, DARK); blind(g, at(y), 1.68, 3.85); }
  for (const y of [6.0, 2.45]) high(g, at(y));
  g.box(at(9.6) - 1.5, at(9.6) + 1.5, 5.3, 8.3, 0.62, "#5f3b33"); g.box(at(9.6) - 1.6, at(9.6) + 1.6, 5.12, 5.34, 0.72, "#6f7375"); g.cap(at(9.6) - 1.6, at(9.6) + 1.6, 8.28, 8.55, 0.72, "#76554c"); g.win(at(9.6), 2.7, 5.4, 8.2, { cols: 4, rows: 2, bar: 0.25, d: 0.64 });
  g.box(0.9, g.long - 0.9, 9.25, 9.38, 0.08, BAND);
  for (const [y, z1] of [[9.6, 10.75], [7.2, 11.15], [4.85, 11.15], [2.45, 10.75]]) g.win(at(y), 0.62, 9.42, z1, { rows: 3, arch: 0.08 });
  // The dark stepped frieze under the roof
  for (const k of [0, 1]) for (const [a, z] of [[0.1, 8.7], [1.05, 9.35], [2.1, 10.05], [3.2, 10.85], [4.2, 11.6]]) { const u0 = k ? g.long - a - 1.05 : a; g.box(u0, u0 + 1.05, z, z + 0.75, 0.05, DARK); }
  g.box(g.long / 2 - 1.0, g.long / 2 + 1.0, 12.35, 12.9, 0.05, DARK);
  // The north side, with a stair tower in the middle
  const n = wall([W, D], [-0.4, D]), to = (x) => W - x;
  bands(n); n.box(0, n.long, 8.45, 9.2, 0.06, DARK); n.box(-0.9, n.long + 0.9, back - 0.1, back + 0.03, OVER + 0.1, "#6d6f70", { back: OVER });
  for (const x of [1.65, 4.4, 7.2]) { low(n, to(x)); blind(n, to(x), 5.5, 7.5); }
  for (const x of [12.9, 15.7]) { low(n, to(x)); high(n, to(x)); }
  n.box(to(11.75), to(8.45), 0, 8.9, 0.3, BRICK); n.box(to(11.75), to(8.45), 0, 0.85, 0.36, STONE);
  { const u = to(10.1), d = 0.31; for (const k of [-0.55, 0.55]) n.win(u + k, 0.6, 7.3, 8.6, { d, arch: 0.28, bar: 0.25 }); n.box(u - 1.1, u + 1.1, 7.12, 7.26, d + 0.1, DARK); n.win(u, 1.08, 3.85, 5.95, { d, bar: 0.32, rows: 2 }); n.box(u - 0.7, u + 0.7, 3.7, 3.84, d + 0.1, DARK); n.box(u - 0.75, u + 0.75, 6.1, 6.32, d + 0.1, DARK); n.door(u, 1.35, 0.4, 2.65, "#4a4039", { over: 0.5, pane: PANE_DARK, d: d + 0.02 }); n.box(u - 0.95, u + 0.95, 2.75, 3.0, d + 0.1, DARK); n.box(u - 0.95, u + 0.95, 0, 0.36, 1.1, STONE); }
  for (const u of [to(12.0), to(8.2)]) n.pipe(u, 0.2, 9.0, "#77797a");
  // The east gable can only be seen from the air
  const e = wall([W, 0], [W, D]);
  bands(e); for (const u of [3.1, 6.0, 8.9]) { low(e, u); high(e, u); } for (const u of [4.75, 7.2]) e.win(u, 0.8, 9.4, 11.1, { rows: 3, arch: 0.1 }); e.box(0.9, D - 0.9, 9.25, 9.38, 0.08, BAND);

  const slope = ([, y]) => up(y);
  pane(8.55, 9.6, 10.2, 11.05, slope, { glass: "#aab6be" }); pane(11.4, 12.05, 11.1, 11.7, slope, { glass: "#aab6be" }); pane(6.0, 6.5, 11.45, 11.8, slope, { glass: "#aab6be" });
  chimney(10.75, 5.4, 0.8, 0.7, 13.1, 14.5, "#6b4a42");
  return {
    id: "w346630547", name: "Jobcenter Kreis Warendorf", shapeSources: sources(346630547, "Am Markt 8, 1, Oelde, Landkreis Warendorf.jpg", "Am Markt 8, 3, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The south, west and north sides follow photos. The entrance in the south is behind a tree there, and the windows of the east gable are estimated.`, sections: b.out,
  };
}

/** Am Markt 10: red brick along the street, and a plastered gable in neo-Gothic style. */
export function am_markt_10() {
  const b = house(441000.608, 5741977.704, -81.44), { block, add, plane, facet, pane, chimney, wall } = b;
  const CREAM = "#e6dec6", WHITE = "#e4e1da", LINE = "#c9c5bc", BRICK = "#8f4538", DARK = "#5f3f38", STONE = "#7e8078", TILE = "#4b4c50", W = 8.16, MID = 13.55, D = 18.6, X0 = (y) => (y * 1.5) / D;
  add([[0, 0], [W, 0], [W, MID], [X0(MID), MID]], 0, 7.15, BRICK);
  // The house gets narrower toward the back, so each side of the roof is two faces
  const Z = 11.15, E0 = [-0.28, 0.2, 7.05], E1 = [X0(MID) - 0.28, MID, 7.05], R0 = [4.18, 0.2, Z], R1 = [4.7, MID, Z], F0 = [W + 0.22, 0.2, 7.05], F1 = [W + 0.22, MID, 7.05], GRAY = "#7d7a78";
  facet([E0, R0, R1], 6.9, "#b98a78", TILE); const L = facet([E0, R1, E1], 6.9, "#b98a78", TILE); const R = facet([F0, R0, R1], 6.9, "#b98a78", GRAY); facet([F0, R1, F1], 6.9, "#b98a78", GRAY);
  for (const [y0, y1] of [[1.35, 2.55], [2.95, 4.15]]) pane(1.2, 2.2, y0, y1, L); pane(1.75, 2.45, 6.65, 7.75, L); pane(1.9, 2.7, 10.6, 11.75, L);
  pane(6.1, 7.2, 1.7, 2.9, R); pane(6.4, 6.9, 7.4, 8.0, R); pane(6.3, 6.95, 11.4, 12.2, R);
  chimney(4.1, 8.8, 0.95, 0.95, 10.2, 11.7, "#5b6167");
  // The low part at the back, with a terrace behind a rim of red tiles
  add([[X0(MID), MID], [W - 0.1, MID], [8.0, D], [1.5, D]], 0, 3.85, BRICK, { roofColor: "#c9c9c6" });
  const inner = [[2.3, MID], [6.6, MID], [6.6, 17.2], [2.3, 17.2]], RED = "#96543f", rim = (p, q, i, j, up) => plane([p, q, j, i], 3.75, up, "#7c4a3c", RED);
  rim([X0(MID) - 0.15, MID], [1.35, D + 0.15], inner[0], inner[3], ([x]) => 3.85 + Math.max(0, x - 1.1) * 0.65); rim([1.35, D + 0.15], [8.1, D + 0.15], inner[3], inner[2], ([, y]) => 3.85 + (D + 0.15 - y) * 0.55); rim([8.1, D + 0.15], [8.1, MID], inner[2], inner[1], ([x]) => 3.85 + (8.1 - x) * 0.55);

  // The plastered gable
  const f = wall([0, 0], [W, 0]), M = 4.18, xs = [2.05, 4.22, 6.4];
  block(0, W, -0.06, 0.3, 0, 7.4, CREAM);
  const COPING = "#a5a8ab";
  f.gable([[-0.1, 8.3], [0.62, 8.3], [M - 0.5, 11.55], [M - 0.45, 11.8], [M + 0.45, 11.8], [M + 0.5, 11.55], [W - 0.62, 8.3], [W + 0.1, 8.3]], 7.2, CREAM, COPING, { thick: 0.24, back: -0.3 });
  for (const [u0, u1] of [[-0.16, 0.66], [W - 0.66, W + 0.16]]) { f.box(u0, u1, 8.08, 8.32, 0.2, COPING, { back: -0.34 }); f.box(u0, u1, 7.9, 8.08, 0.13, WHITE); } f.box(M - 0.6, M + 0.6, 11.62, 11.82, 0.2, COPING, { back: -0.34 });
  f.box(0, W, 0, 0.6, 0.12, STONE); f.box(-0.1, W + 0.1, 4.7, 4.82, 0.16, LINE); f.box(-0.14, W + 0.14, 4.82, 4.97, 0.24, WHITE);
  const O = 0.07;
  for (const x of xs) {
    f.win(x, 0.86, 1.65, 3.3, { bar: 0.32, rows: 2, d: O + 0.01, sur: WHITE, st: 0.2, sd: O + 0.13, sill: true, sillColor: WHITE });
    f.box(x - 0.78, x + 0.78, 3.55, 3.75, O + 0.18, WHITE); f.arch(x, 1.06, 3.75, 3.76, 4.3, O + 0.16, WHITE, { n: 8 }); f.arch(x, 0.8, 3.75, 3.76, 4.12, O + 0.175, "#d3cdbd", { n: 6 });
    f.win(x, 0.9, 5.02, 6.65, { rows: 1, d: O + 0.01, sur: WHITE, st: 0.2, sd: O + 0.13, top: 0.42, shut: x === xs[0] ? 0.55 : 0.8 });
  }
  // Pointed arches over the two outer windows, and a taller one around the attic window
  for (const x of [xs[0], xs[2]]) { f.arch(x, 1.72, 6.0, 6.75, 8.2, O + 0.03, WHITE, { n: 10 }); f.arch(x, 1.46, 6.0, 6.75, 7.95, O + 0.045, CREAM, { n: 10 }); f.arch(x, 0.95, 7.1, 7.12, 7.7, O + 0.06, "#d9d5ca", { n: 6 }); }
  f.arch(xs[1], 1.9, 6.0, 9.1, 10.75, O + 0.03, WHITE, { n: 10 }); f.arch(xs[1], 1.66, 6.0, 9.1, 10.55, O + 0.045, CREAM, { n: 10 }); f.box(xs[1] - 0.78, xs[1] + 0.78, 6.95, 7.5, O + 0.13, WHITE); f.box(xs[1] - 0.45, xs[1] + 0.45, 7.5, 8.2, O + 0.08, WHITE);
  f.win(xs[1], 0.62, 8.4, 9.65, { rows: 2, d: O + 0.05, sur: WHITE, st: 0.17, sd: O + 0.14, sill: true, sillColor: WHITE });
  for (const [u0, u1] of [[0.1, 1.15], [2.85, 3.35], [5.1, 5.6], [7.3, W - 0.1]]) { f.box(u0, u1, 5.98, 6.12, O + 0.12, LINE); f.box((u0 + u1) / 2 - 0.16, (u0 + u1) / 2 + 0.16, 5.78, 5.98, O + 0.07, LINE); }

  // Red brick along the street
  const g = wall([X0(MID), MID], [0, 0]), at = (y) => g.long - y, arch = (u, z, w = 1.05) => { g.box(u - w / 2, u + w / 2, z, z + 0.12, 0.1, DARK); g.box(u - w / 2 + 0.2, u + w / 2 - 0.2, z + 0.12, z + 0.2, 0.13, "#4c4a4a"); };
  g.box(0, g.long, 0, 0.62, 0.08, STONE); g.box(0, g.long, 4.62, 4.76, 0.08, DARK); g.box(0, g.long, 6.7, 6.98, 0.09, "#7c3c31"); g.box(-0.05, g.long - 0.15, 6.88, 7.1, 0.38, ZINC_DARK, { back: 0.2 });
  for (const y of [10.9, 8.9, 6.5, 4.4, 2.25]) {
    const u = at(y), closed = y === 8.9;
    if (closed) for (const [z0, z1] of [[4.85, 6.35], [1.5, 3.15]]) { g.box(u - 0.42, u + 0.42, z0, z1, 0.012, "#7a382d"); g.box(u - 0.47, u - 0.42, z0, z1, 0.03, "#5b2a22"); }
    else g.win(u, 0.84, 4.85, 6.35, { shut: y === 6.5 ? 0.25 : 0.7, arch: 0.08 });
    g.box(u - 0.5, u + 0.5, 6.36, 6.52, 0.03, "#a55444");
    if (y !== 6.5) { if (!closed) g.win(u, 0.86, 1.5, 3.15, { bar: 0.3, rows: 2, arch: 0.08 }); g.box(u - 0.6, u + 0.6, 1.37, 1.5, 0.12, DARK); arch(u, 3.42); }
  }
  { const u = at(6.5); g.box(u - 0.6, u + 0.6, 0.6, 3.1, 0.012, "#5b2a22"); g.door(u, 0.95, 0.62, 2.9, "#3a2c26", { over: 0.5 }); arch(u, 3.4, 1.7); for (const [i, k] of [[0, 1.75], [1, 1.35], [2, 0.95]]) g.box(u - 0.7 - 0.25 * (3 - i), u + 0.7 + 0.25 * (3 - i), 0, 0.2 * (i + 1), k, "#74776f"); }
  g.pipe(0.15, 0.1, 7.0, "#7b828a"); g.box(at(3.25), at(2.75), 0.62, 1.6, 0.3, "#9b958a");
  const k = wall([1.5, D], [X0(MID), MID]);
  k.box(0, k.long, 0, 0.55, 0.08, STONE); for (const y of [17.0, 15.0]) { const u = D - y; k.win(u, 0.85, 1.4, 2.95, { bar: 0.3, rows: 2 }); k.box(u - 0.6, u + 0.6, 1.27, 1.4, 0.12, DARK); k.box(u - 0.52, u + 0.52, 3.15, 3.3, 0.1, DARK); }
  // The gable at the back rises over the terrace
  const h = wall([W, MID], [X0(MID), MID]);
  for (const u of [1.7, 3.3, 5.0]) h.win(u, 0.9, 4.7, 6.7, { rows: 2 }); for (const u of [2.6, 4.2]) h.win(u, 0.9, 7.7, 9.3, { rows: 2 });
  h.verge([[0, 7.2], [W - 4.35, 11.15], [h.long + 0.1, 7.1]], 0.12, "#8b9094", TILE);
  const q = wall([8.0, D], [1.5, D]); for (const u of [1.6, 3.3, 5]) q.win(u, 1.0, 0.9, 2.95, { rows: 1 });
  return {
    id: "w307930661", name: "Am Markt 10", shapeSources: sources(307930661, "Oelde - Am Markt 10.jpg"),
    notes: `${HEIGHTS} The plastered gable and the brick side follow a photo. The back and its terrace are drawn after the mesh, and their windows are estimated.`, sections: b.out,
  };
}
const ZINC_DARK = "#5d6367";
