// Houses at the southern end of Lange Straße, and single ones around the old town.
import { HEIGHTS, house, line, shade, sources, ZINC } from "./oelde-strassen.mjs";

const { abs, max, min } = Math;
/** The state's 3D mesh, which some roofs, backs and yards of these houses are read from. */
const MESH = "https://www.opengeodata.nrw.de/produkte/geobasis/3dg/", WHITE = "#efeeea";
const REST = `${HEIGHTS} Roofs and sides that the photo doesn't show follow the state's 3D mesh of June 2024 (Geobasis NRW).`;

/** Lange Straße 30: a long low house with a timbered front of painted brick, a red shop front, and the gate of an old yard beside it. It is two outlines on the map. */
export function lange_strasse_30() {
  const [s, n] = [0, 1].map(() => house(441013.184, 5741754.436, 101.32)), M = 6.9, END = 20.24, BRICK = "#dedbd3", WOOD = "#3b332e", TILE = "#6b6d6b", EDGE = "#2f2d2c", RED = "#8b2f2e", GREY = "#74777a", MOSS = "#45443c", CREAM = "#e6dcc4", GATE = "#cfb98f", BOARD = "#c9b487";
  const top = (x) => (x < 5.35 ? 5.8 + 0.243 * x : 7.1);
  // The southern part has a roof that rises along the street, and the northern one an almost flat one that rises to the yard
  s.add([[0, 0], [M, 0], [5.56, 12.79], [-0.18, 12.09]], 0, 5.75, BRICK); s.plane([[0, -0.18], [5.35, -0.18], [5.35, 12.76], [-0.18, 12.09]], 5.4, ([x]) => 5.8 + 0.243 * max(0, x), BRICK, TILE); s.add([[5.35, -0.18], [M, -0.18], [5.56, 12.79], [5.35, 12.76]], 5.6, 7.1, BRICK, { roofColor: TILE });
  for (let y = 1.2; y < 11; y += 1.25) s.plane([[0.6, y], [5.3, y], [5.3, y + 0.5], [0.6, y + 0.5]], null, ([x]) => 5.86 + 0.243 * x, "#8f9390", "#8f9390");
  n.add([[M, 0], [END, 0], [20.08, 3.28], [11.98, 4.39], [6.44, 4.4]], 0, 6.8, BRICK); n.plane([[M, -0.18], [END + 0.12, -0.18], [20.2, 3.35], [11.98, 4.45], [6.44, 4.45]], 6.7, ([, y]) => 7.1 + 0.03 * max(0, y), BRICK, "#777a77");
  n.add([[6.44, 4.4], [11.98, 4.39], [11.53, 7.48], [11.28, 9.27], [9.83, 9.46], [9.99, 13.17], [5.57, 12.79]], 0, 7.1, BRICK); n.plane([[6.46, 4.4], [11.98, 4.39], [11.4, 8.6], [6.03, 8.6]], 6.9, ([, y]) => 7.25 + 0.17 * (y - 4.4), BRICK, TILE); n.add([[6.03, 8.6], [11.4, 8.6], [11.28, 9.27], [9.83, 9.46], [9.99, 13.17], [5.57, 12.79]], 6.9, 7.95, BRICK, { roofColor: TILE });
  for (const x of [6.9, 7.9, 8.9, 9.9, 10.9]) n.plane([[x, 4.6], [x + 0.35, 4.6], [x + 0.1, 8.5], [x - 0.25, 8.5]], null, ([, y]) => 7.31 + 0.17 * (y - 4.4), "#8f9390", "#8f9390");

  // One front over both parts: whatever crosses the seam is cut there
  const f = s.wall([0, 0], [M, 0]), g = n.wall([M, 0], [24.5, 0]), box = (u0, u1, ...more) => { if (u0 < M) f.box(u0, min(u1, M), ...more); if (u1 > M) g.box(max(u0, M) - M, u1 - M, ...more); }, bar = (u0, z0, u1, z1, ...more) => ((u0 + u1) / 2 < M ? f.bar(u0, z0, u1, z1, ...more) : g.bar(u0 - M, z0, u1 - M, z1, ...more));
  box(0, 14.6, 0, 0.18, 0.05, MOSS); box(14.6, END, 0, 0.36, 0.05, MOSS); for (let z = 3; z < 6.9; z += 0.31) box(z > 5.7 ? (z - 5.7) / 0.243 + 0.1 : 0, END, z, z + 0.025, 0.012, "#cfccc4"); for (let z = 0.6; z < 2.3; z += 0.31) box(14.6, END, z, z + 0.025, 0.012, "#cbc7bd");
  const posts = [0.08, 1.55, 3.07, 4.52, 6.07, 7.57, 9.08, 10.64, 12.1, 13.35, 14.52, 15.62, 16.78, 17.95, 19.07, 20.14]; for (const u of posts) { const w = u > 20 || u === 12.1 ? 0.1 : 0.075; box(u - w, u + w, u < 14.6 ? 2.7 : 2.4, top(u) - 0.1, 0.034, WOOD); }
  for (const [z, u0, u1, h] of [[3.25, 0, END, 0.12], [4.78, 0, 4.52, 0.1], [4.78, 7.57, 14.52, 0.11], [4.74, 16.78, END, 0.11], [6.15, 1.55, 12.1, 0.1], [5.85, 12.1, END, 0.12], [2.38, 14.6, END, 0.07]]) box(u0, u1, z - h / 2, z + h / 2, 0.042, WOOD);
  for (const [u0, u1] of [[4.6, 6], [6.15, 7.5], [14.6, 15.54], [15.7, 16.7]]) { bar(u0, 3.6, u1, 5.7, 0.13, 0.026, WOOD, { step: 0.22 }); bar(u0, 5.7, u1, 3.6, 0.13, 0.02, WOOD, { step: 0.22 }); }
  bar(0.12, 3.62, 1.45, 5.75, 0.13, 0.026, WOOD, { step: 0.22 }); bar(10.75, 5.75, 11.98, 3.6, 0.13, 0.026, WOOD, { step: 0.22 }); bar(19.12, 3.55, 20.05, 5.65, 0.13, 0.026, WOOD, { step: 0.22 });
  f.verge([[-0.05, 5.74], [5.35, 7.08]], 0.24, EDGE, EDGE, { thick: 0.2, step: 0.12 }); box(5.35, END + 0.1, 6.92, 7.12, 0.24, EDGE);
  // The shop: glass in a red frame of brick, with the entrance stepping back
  const pane = (u0, u1, z0, z1, parts) => { box(u0, u1, z0, z1, 0.075, GREY); const w = (u1 - u0 - 0.1) / parts; for (let i = 0; i < parts; i++) { const a = u0 + 0.05 + i * w + 0.05, c = u0 + 0.05 + (i + 1) * w - (i === parts - 1 ? 0.05 : 0); box(a, c, z0 + 0.1, z1 - 0.1, 0.09, "#56646a", { windows: "glass" }); } };
  box(0.05, 14.62, 0.18, 2.7, 0.06, RED); pane(0.68, 3.84, 0.18, 2.32, 1); pane(4.18, 7.4, 0.18, 2.34, 1); pane(11.03, 14.12, 0.3, 2.36, 2);
  box(7.74, 10.74, 0.18, 2.34, 0.07, "#2b2a2b"); box(7.74, 8.0, 0.18, 2.34, 0.085, "#6e2726"); box(8.02, 8.12, 0.24, 2.3, 0.095, GREY); box(9.08, 9.2, 0.24, 2.3, 0.095, GREY); box(9.24, 10.66, 0.42, 2.26, 0.09, "#6d7a7e", { windows: "glass" }); box(9.08, 10.74, 0.3, 0.42, 0.1, GREY); box(0.3, 14.3, 2.42, 2.45, 0.072, shade(RED, -16));
  // A bricked-up window under a row of teeth
  box(17.36, 20.06, 0.42, 1.86, 0.02, "#d3cec3"); box(17.3, 20.1, 1.86, 1.93, 0.07, "#cfcac0"); box(17.3, 20.1, 2.1, 2.16, 0.07, BRICK); for (let u = 17.36; u < 20; u += 0.19) box(u, u + 0.1, 1.95, 2.1, 0.06, "#f0eee8"); for (const [u, z, w] of [[16.6, 0.85, 0.3], [17.6, 1.05, 0.7], [18.5, 1.3, 0.45], [17.1, 1.35, 0.35], [18.2, 0.75, 0.5]]) box(u, u + w, z, z + 0.05, 0.03, "#9b8f86");
  f.pipe(-0.12, 0.2, 5.7, "#d9d8d4", 0.1); g.pipe(END - M + 0.02, 0.1, 6.95, "#2c2b2c", 0.1);

  // The gate to the yard, with a terrace and white woven panels on top
  const wall = (x0, x1, y0, y1, z0, z1) => n.block(x0, x1, y0, y1, z0, z1, CREAM); wall(END + 0.06, 20.72, 0.02, 3.6, 0, 5.32); wall(24.38, 24.55, 0.02, 3.6, 0, 5.32); wall(20.72, 24.38, 0.02, 3.6, 3.42, 5.32); n.block(END + 0.06, 24.55, -0.05, 0.2, 5.3, 5.38, "#ab9d79"); n.block(20.72, 24.38, 0.42, 0.6, 0, 3.42, GATE);
  const d = n.wall([20.72, 0.42], [24.38, 0.42]); for (const u of [0.82, 1.68, 2.52, 3.3]) d.box(u - 0.02, u + 0.02, 0.05, 3.4, 0.02, "#a8946c"); for (const z of [1.12, 2.16]) for (const [a, c] of [[0.05, 0.78], [0.86, 1.64], [1.72, 2.48], [2.56, 3.26]]) d.box(a, c, z, z + 0.04, 0.03, "#b39e74"); d.box(1.58, 1.63, 0.95, 1.25, 0.06, "#4a4440"); g.box(20.73 - M, 24.45 - M, 3.86, 4.92, 0.03, BOARD);
  for (const [a, c, up] of [[20.62, 22.22, 0.16], [22.26, 23.02, 0], [23.06, 24.72, 0.18]]) { g.under(a - M, c - M, 5.4, (u) => 6.1 + up * (1 - ((2 * (u + M) - a - c) / (c - a)) ** 2), up ? 4 : 1, -0.12, "#dfe4ea", { back: -0.18 }); for (let z = 5.52; z < 6.1; z += 0.16) g.box(a - M + 0.05, c - M - 0.05, z, z + 0.03, -0.1, "#b9c1cb", { back: -0.14 }); }
  for (const [u, z, w, h, c] of [[19.2, 6.72, 0.9, 0.25, "#5b7a3f"], [19.75, 6.42, 1.0, 0.42, "#4e6c36"], [20.3, 6.2, 0.7, 0.62, "#688a47"], [20.9, 6.35, 0.9, 0.35, "#56743b"]]) g.box(u - M, u - M + w, z, z + h, 0.3 - 0.05 * w, c);
  const back = s.wall([5.56, 12.79], [-0.18, 12.09]); for (const u of [1.7, 4.1]) back.win(u, 1.1, 1.1, 2.4, { sill: true, sillColor: "#b9b4a9" });
  const about = { name: "Lange Straße 30", notes: `${REST} The front follows the photo, without the old name over the gate. Behind the tree the timber frame continues the pattern beside it, and the windows at the back are estimated.` }, photo = "Lange Straße 30, 1, Oelde, Landkreis Warendorf.jpg";
  return [{ id: "w346629357", zero: 89.43, ...about, shapeSources: [...sources(346629357, photo), MESH], sections: s.out }, { id: "w508019777", zero: 89.38, ...about, shapeSources: [...sources(508019777, photo), MESH], sections: n.out }];
}

/** Lange Straße 40: a tiny house of grey plaster on the corner, with a steep roof and white windows. */
export function lange_strasse_40() {
  const b = house(441021.415, 5741712.216, 99.5), { add, plane, chimney, gutter, wall } = b, FRONT = "#83827f", SIDE = "#95938e", TILE = "#4b4845", EDGE = "#50535a", BOARD = "#b6ad9b", TRIM = "#ecebe7", DARK = "#4b4e52", W = 5.34, D = 4.5, R = [2.72, 7.92], left = (y) => -0.16 * y;
  add([[0, 0], [W, 0], [5.16, D], [left(D), D]], 0, 4.2, FRONT); add([[left(D), D], [5.16, D], [5.1, 5.88], [4.06, 5.81], [-0.88, 5.5]], 0, 2.55, SIDE, { roofColor: "#77756f" });
  const F = line([-0.22, 4.4], R), B = line(R, [D + 0.2, 4.1]); plane([[0, -0.22], [W + 0.06, -0.22], [5.24, R[0]], [left(R[0]), R[0]]], 4.24, ([, y]) => F(y), SIDE, TILE); plane([[left(R[0]), R[0]], [5.24, R[0]], [5.16, D + 0.2], [left(D + 0.2), D + 0.2]], 4.0, ([, y]) => B(y), SIDE, TILE);
  // Rows of tiles on the front of the roof
  for (let y = 0.05; y < 2.6; y += 0.26) plane([[left(y) + 0.02, y], [5.3, y], [5.3, y + 0.05], [left(y) + 0.02, y + 0.05]], null, ([, v]) => F(v) + 0.035, "#35322f", "#35322f");
  chimney(2.1, 2.95, 0.5, 0.46, 7.2, 8.42, "#7c4b41", "#6b4139"); b.block(left(R[0]), 5.24, R[0] - 0.09, R[0] + 0.09, 7.86, 7.98, "#5a5a50");
  const f = wall([0, 0], [W, 0]);
  f.box(0, W, 0, 0.2, 0.03, "#8f887a"); f.box(-0.02, W, 4.2, 4.32, 0.14, BOARD); gutter(-0.25, W + 0.1, -0.24, 4.42, "#4a4745");
  /** A window in a wide white frame. */
  const window = (g, u0, u1, z0, z1, more) => { g.box(u0, u1, z0, z1, 0.05, TRIM); g.box(u0 - 0.02, u1 + 0.02, z0 - 0.03, z0 + 0.05, 0.12, "#dad8d2"); g.win((u0 + u1) / 2, u1 - u0 - 0.24, z0 + 0.1, z1 - 0.12, { cols: 1, d: 0.062, t: 0.07, ...more }); };
  const BLIND = "#b5b8b6"; window(f, 0.74, 1.76, 3.14, 4.18, { shut: 0.55, shutter: "#a9bcc0" }); window(f, 2.12, 3.16, 3.14, 4.18, { shut: 0.55, shutter: "#a9bcc0" }); window(f, 4.27, 5.2, 3.12, 4.16, { shut: 0.5, shutter: "#a9bcc0" }); window(f, 0.72, 1.84, 0.8, 2.2, { shut: 0.62, shutter: BLIND }); window(f, 2.12, 3.22, 0.8, 2.2, { shut: 0.62, shutter: BLIND });
  for (const u of [1.28, 2.67]) for (let i = 0; i < 7; i++) f.box(u - 0.4, u + 0.4, 1.32 + i * 0.105, 1.345 + i * 0.105, 0.104, "#96999a");
  // The door in its dark frame, with a pane, a letter box beside it and a small old sign
  f.box(4.36, 5.2, 0, 2.14, 0.05, DARK); f.door(4.8, 0.62, 0.05, 1.98, "#5d6166", { d: 0.065, panel: "#6d7277" }); f.box(4.62, 4.98, 1.08, 1.84, 0.095, "#a9b9bd", { windows: "glass" }); f.box(0.64, 0.8, 2.4, 2.62, 0.05, "#b9b4a6"); f.box(4.64, 4.74, 2.4, 2.48, 0.03, "#5c5b58"); f.pipe(0.13, 0.05, 4.3, "#46423f", 0.09); f.pipe(W - 0.02, 0.05, 4.3, "#8a9196", 0.09);
  // The gable to the lane
  const g = wall([-0.88, 5.5], [0, 0]), l = g.long; g.shape([[l - 4.56, 4.14], [l - 2.755, 7.86], [l - 0.02, 4.42]], 3.9, 0.02, SIDE); g.box(l - 4.56, l, 0, 0.16, 0.03, "#77756b"); g.verge([[1.02, 4.12], [l - 2.755, 7.88]], 0.26, EDGE, EDGE, { thick: 0.17, step: 0.09 }); g.verge([[l - 2.755, 7.88], [l + 0.2, 4.4]], 0.26, EDGE, EDGE, { thick: 0.17, step: 0.09 });
  window(g, 1.66, 2.24, 3.1, 4.1); for (const [u, z] of [[2.86, 6.1], [3.5, 6.17]]) { g.box(u - 0.2, u + 0.2, z - 0.31, z + 0.31, 0.04, TRIM); g.win(u, 0.3, z - 0.26, z + 0.26, { cols: 2, rows: 2, d: 0.05, t: 0.035 }); }
  g.box(3.3, 3.84, 4.34, 5.72, 0.04, "#d0cbbb"); for (let i = 1; i < 6; i++) g.box(3.3 + i * 0.09 - 0.01, 3.3 + i * 0.09 + 0.012, 4.38, 5.68, 0.052, "#a09a88"); for (const z of [4.34, 5.2]) g.box(3.26, 3.88, z, z + 0.05, 0.06, "#8d8674");
  g.box(1.64, 3.18, 0.92, 2.14, 0.05, TRIM); g.box(1.6, 3.22, 0.88, 0.96, 0.12, "#c9c6be"); g.box(1.6, 3.22, 2.12, 2.18, 0.1, "#77756f"); for (const u of [2.04, 2.8]) g.win(u, 0.58, 1.0, 2.06, { cols: 1, d: 0.062, shut: 0.55, shutter: BLIND }); for (const [u, z, w] of [[3.7, 2.62, 1.2], [4.4, 0.7, 0.8], [2.4, 3.0, 0.9]]) g.box(u, u + w, z, z + 0.02, 0.012, "#85837d");
  // The wall of the small yard, with a wooden fence on top
  g.box(-0.02, l - 4.54, 0, 2.5, 0.03, SIDE); g.box(-0.02, 1.02, 2.5, 2.58, 0.06, "#c9c8c3"); for (let u = 0.02; u < 0.98; u += 0.12) g.box(u, u + 0.1, 2.6, 3.92, 0.04, u % 0.24 < 0.12 ? "#8f7a48" : "#83703f"); for (const z of [2.75, 3.72]) g.box(0, 1.0, z, z + 0.08, 0.07, "#77653a"); for (const u of [0.02, 0.92]) g.box(u, u + 0.09, 2.2, 4.02, 0.1, "#77653a");
  const h = wall([5.16, D], [left(D), D]); h.win(2.9, 0.9, 2.9, 3.8);
  return {
    id: "w346629303", zero: 89.55, name: "Lange Straße 40", shapeSources: sources(346629303, "Lange Straße 40, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front and the gable follow the photo, which shows that the house is less deep than its outline: behind it is a low yard with a fence. The side to the yard is estimated.`, sections: b.out,
  };
}

/** Lange Straße 42: a corner house of about 1900 in white painted brick, with a cut corner, stone frames and a metal roof with a gable. */
export function lange_strasse_42() {
  const b = house(441023.591, 5741699.754, 100.1), side = house(441022.11, 5741708.07, -164.3), { add, block, facet, plane, wall } = b;
  const PAINT = "#dfdacf", ROW = "#cbc5b8", STONE = "#a0957d", DARK = "#857b66", BRICK = "#83503f", MORTAR = "#6f4236", METAL = "#756c6a", SEAM = "#5a5250", FILL = "#e2dbcd", FRAME = "#f3f3f0", KNEE = 10.3, EAVE = 8.0;
  const C = [7.35, 0], E = [8.35, 1.045], N = [7.55, 9.11], S = [-0.27, 9.32];
  add([[0, 0], C, E, N, S], 0, EAVE, PAINT);
  // The steep foot of the roof, and its almost flat top
  const a = [-0.05, -0.2], c = [7.44, -0.2], e = [8.56, 0.97], n = [7.74, 9.13], a1 = [-0.05, 1.06], c1 = [6.85, 1.06], e1 = [6.97, 1.2], n1 = [6.36, 9.14], z = (p, h) => [...p, h], P = [3.3, 5.85, 10.68];
  facet([z(a, EAVE), z(c, EAVE), z(c1, KNEE), z(a1, KNEE)], 7.9, METAL, METAL); facet([z(c, EAVE), z(e, EAVE), z(e1, KNEE)], 7.9, METAL, shade(METAL, -8)); facet([z(c, EAVE), z(e1, KNEE), z(c1, KNEE)], 7.9, METAL, shade(METAL, -8)); facet([z(e, EAVE), z(n, EAVE), z(n1, KNEE)], 7.9, METAL, METAL); facet([z(e, EAVE), z(n1, KNEE), z(e1, KNEE)], 7.9, METAL, METAL);
  add([a1, c1, e1, n1, S], 7.9, KNEE, METAL); for (const [p, q] of [[a1, c1], [c1, n1], [n1, S], [S, a1]]) facet([z(p, KNEE), z(q, KNEE), P], KNEE - 0.1, METAL, "#8b8d8a");
  const F = line([-0.2, EAVE], [1.06, KNEE]); for (let x = 0.4; x < 7; x += 0.52) if (x < 3.1 || x > 5.4) plane([[x, -0.12], [x + 0.05, -0.12], [x + 0.05, 1.04], [x, 1.04]], null, ([, y]) => F(y) + 0.05, SEAM, SEAM);

  const f = wall([0, 0], C), k = wall(C, E), g = side.wall([1.05, 0], [9.15, 0]), G = 1.05, walls = [[f, 0, 7.35], [k, 0, k.long], [g, 0, 8.1]];
  for (const [w, u0, u1] of walls) {
    // Bands around the house, and the cornice under the gutter
    w.rows(u0, u1, 3.85, 6.85, 0.3, ROW, { high: 0.02 }); w.rows(u0, u1, 7.1, 7.7, 0.3, ROW, { high: 0.02 });
    w.box(u0 - 0.04, u1 + 0.04, 3.5, 3.62, 0.09, STONE); w.box(u0 - 0.06, u1 + 0.06, 3.62, 3.76, 0.17, DARK); w.box(u0 - 0.03, u1 + 0.03, 6.86, 6.96, 0.08, STONE); w.box(u0 - 0.05, u1 + 0.05, 6.96, 7.05, 0.14, DARK); w.box(u0 - 0.04, u1 + 0.04, 7.72, 7.84, 0.1, STONE); w.box(u0 - 0.06, u1 + 0.06, 7.84, 7.98, 0.2, STONE); w.box(u0 - 0.06, u1 + 0.06, 7.94, 8.04, 0.27, "#4d4745");
  }
  /** A stone frame around an opening, with a ledge under it and a key stone over it. */
  const frame = (w, u, wide, z0, z1, { d = 0.1, foot = true } = {}) => { const t = 0.2; for (const s of [-1, 1]) w.box(u + s * (wide / 2 + t / 2) - t / 2, u + s * (wide / 2 + t / 2) + t / 2, z0, z1, d, STONE); w.box(u - wide / 2 - t, u + wide / 2 + t, z1, z1 + 0.2, d, STONE); w.box(u - wide / 2 - t - 0.04, u + wide / 2 + t + 0.04, z1 + 0.2, z1 + 0.27, d + 0.06, DARK); w.box(u - 0.11, u + 0.11, z1 + 0.02, z1 + 0.33, d + 0.09, shade(STONE, 14)); if (foot) w.box(u - wide / 2 - t - 0.1, u + wide / 2 + t + 0.1, z0 - 0.14, z0, d + 0.1, DARK); };
  const glass = { cols: 1, frame: FRAME, t: 0.08, pane: "#66747a" };
  // Brick on the ground floor, with wide shop windows and a dark recess for the door
  for (const [w, l] of [[f, 7.35], [k, k.long]]) { w.box(0, l, 0, 3.5, 0.03, BRICK); w.rows(0, l, 0.45, 2.95, 0.21, MORTAR, { d: 0.04, high: 0.022 }); for (let u = 0.05; u < l - 0.1; u += 0.15) { w.box(u, u + 0.03, 2.98, 3.2, 0.042, MORTAR); w.box(u, u + 0.03, 0.05, 0.4, 0.042, MORTAR); } }
  for (const [w, u0, u1] of [[f, 1.02, 3.36], [f, 5.12, 6.86], [k, 0.03, 1.41]]) { w.box(u0, u1, 0.44, 2.95, 0.09, FRAME); w.box(u0 + 0.1, u1 - 0.1, 0.55, 2.84, 0.112, "#5b6b72", { windows: "glass" }); }
  f.box(3.55, 4.82, 0, 2.86, 0.055, "#3a3e3d"); f.box(3.62, 4.78, 0, 0.12, 0.35, "#6b6d6b"); f.box(3.75, 4.78, 0.12, 0.24, 0.18, "#7a7c79"); f.box(3.98, 4.74, 0.24, 2.44, 0.075, "#e9e9e6"); f.box(3.98, 4.74, 2.5, 2.78, 0.075, "#4b5459", { windows: "glass" }); f.box(4.3, 4.64, 0.95, 2.18, 0.09, "#59636a", { windows: "glass" }); for (const u of [4.3, 4.41, 4.52, 4.63]) f.box(u - 0.014, u + 0.014, 0.92, 2.2, 0.11, "#1f2021"); f.box(4.03, 4.07, 1.1, 1.45, 0.11, "#55585a");
  // The upper floor
  for (const [u, w] of [[2.0, 0.84], [6.08, 0.92]]) { frame(f, u, w, 4.48, 6.24); f.win(u, w, 4.48, 6.24, glass); } frame(k, 0.725, 0.62, 4.48, 6.28); k.win(0.725, 0.62, 4.48, 6.28, glass);
  for (const u of [3.22, 4.82]) { f.box(u, u + 0.38, 3.76, 6.86, 0.11, STONE); f.box(u - 0.04, u + 0.42, 4.42, 4.55, 0.16, DARK); f.box(u - 0.04, u + 0.42, 6.42, 6.56, 0.16, DARK); f.box(u, u + 0.38, 7.05, 9.08, 0.13, STONE); f.box(u - 0.05, u + 0.43, 8.98, 9.1, 0.2, DARK); }
  f.box(3.6, 4.82, 4.34, 4.48, 0.2, DARK); f.box(3.6, 4.82, 3.8, 4.34, 0.06, PAINT); f.box(3.76, 4.66, 3.92, 4.28, 0.09, STONE); f.box(3.84, 4.58, 3.99, 4.21, 0.105, DARK); f.hood(4.21, 1.5, 6.32, 0.22, STONE, { thick: 0.2, d: 0.13, n: 8 }); f.box(4.1, 4.32, 6.24, 6.6, 0.18, shade(STONE, 14)); f.box(3.6, 4.82, 4.48, 6.4, 0.05, STONE); f.win(4.21, 0.84, 4.48, 6.24, { ...glass, d: 0.07 });
  // The gable over the entrance: an arched window under a roof on brackets
  block(3.22, 5.2, 0.02, 1.4, 7.9, 9.05, STONE); f.box(3.6, 4.82, 7.05, 7.86, 0.08, PAINT); f.box(3.72, 4.7, 7.15, 7.72, 0.1, STONE); f.box(3.8, 4.62, 7.22, 7.65, 0.112, DARK); for (const [p, q, r, t] of [[4.02, 7.44, 4.21, 7.6], [4.21, 7.6, 4.4, 7.44], [4.02, 7.44, 4.21, 7.28], [4.21, 7.28, 4.4, 7.44]]) f.bar(p, q, r, t, 0.035, 0.13, "#c5baa2", { step: 0.2 });
  f.shape([[3.22, 9.05], [4.21, 10.3], [5.2, 9.05]], 8.9, 0.1, STONE); f.box(3.6, 4.82, 7.9, 8.98, 0.11, STONE); f.arch(4.21, 1.24, 7.98, 8.98, 9.62, 0.13, shade(STONE, 10), { n: 10 }); f.arch(4.21, 0.92, 8.0, 8.92, 9.4, 0.15, FRAME, { n: 10 }); f.arch(4.21, 0.76, 8.92, 8.95, 9.3, 0.172, "#66747a", { n: 8, windows: "glass" }); f.box(3.83, 4.59, 8.1, 8.82, 0.172, "#66747a", { windows: "glass" }); f.box(4.12, 4.3, 9.5, 9.82, 0.19, STONE); f.box(3.68, 4.74, 7.88, 8.0, 0.2, DARK);
  for (const s of [-1, 1]) { const x = 4.21 + s * 1.3; facet([[x, -0.02, 8.98], [4.21, -0.02, 10.72], [4.21, 1.5, 10.72], [x, 0.36, 8.98]], 8.9, "#6b6258", "#8b8886"); facet([[x, 0.36, 8.98], [4.21, 1.5, 10.72], [4.21, 0.36, 10.72]], 8.9, "#6b6258", "#8b8886");  f.bar(4.21 + s * 0.72, 9.72, 4.21 + s * 0.95, 9.42, 0.09, 0.6, STONE, { step: 0.12, back: 0.5 }); f.box(x - s * 0.33 - 0.09, x - s * 0.33 + 0.09, 9.12, 9.3, 0.6, STONE, { back: 0.1 }); f.box(x - s * 0.33 - 0.07, x - s * 0.33 + 0.07, 8.9, 9.12, 0.3, STONE, { back: 0.1 }); }
  f.verge([[2.91, 8.98], [4.21, 10.72], [5.51, 8.98]], 0.62, STONE, "#8b8886", { thick: 0.2, step: 0.08, lift: 0.03, under: DARK });
  f.box(4.14, 4.28, 9.85, 10.6, 0.62, STONE, { back: 0.5 }); f.box(3.52, 4.9, 10.0, 10.11, 0.6, STONE, { back: 0.5 }); f.box(4.13, 4.29, 9.76, 9.87, 0.66, DARK, { back: 0.48 });
  // Two dormers under small gables
  const at = (h) => -0.2 + ((h - EAVE) * 1.26) / (KNEE - EAVE), dormer = (h, m) => { const d = h.dormer({ at: (v) => min(at(v), 1.4), x0: m - 0.5, x1: m + 0.5, y: 0.5, foot: 8.02, eaves: 9.42, top: 10.12, wall: "#5d5350", tile: "#8b8886", out: 0.42, over: 0.2, edge: "#6b6258" }); d.win(0.5, 0.62, 8.12, 9.4, { ...glass, d: 0.47 }); for (const s of [0, 1]) d.bar(s ? 1.18 : -0.18, 9.4, 0.5, 10.08, 0.11, 0.5, STONE, { step: 0.1, back: 0.4 }); };
  dormer(b, 1.75); dormer(side, 7.1);

  // The side to the lane: two rows of tall frames, most of them filled in
  g.box(0, 8.1, 0, 0.26, 0.06, "#96907f"); g.rows(0, 8.1, 0.3, 3.5, 0.3, ROW, { high: 0.02 });
  for (const u of [2.0, 4.42, 6.66]) {
    const v = u - G, open = u > 6; frame(g, v, 1.02, 1.08, 2.94); frame(g, v, 1.02, 4.46, 6.22); g.box(v - 0.66, v + 0.66, 0.3, 0.94, 0.07, STONE); g.box(v - 0.52, v + 0.52, 0.4, 0.86, 0.085, DARK); g.box(v - 0.46, v + 0.46, 0.45, 0.81, 0.1, STONE);
    if (open) { g.win(v, 1.02, 1.08, 2.94, { ...glass, cols: 2 }); g.win(v, 1.02, 4.46, 6.22, { ...glass, cols: 2, shut: 0.96, shutter: "#d5d3cc" }); } else for (const [z0, z1] of [[1.08, 2.94], [4.46, 6.22]]) g.box(v - 0.51, v + 0.51, z0, z1, 0.02, FILL);
  }
  for (let i = 0; i < 4; i++) g.box(7.62 - G + i * 0.33, 7.92 - G + i * 0.33, 1.24, 1.56, 0.14, "#e8e8e5"); g.pipe(0.08, 0.05, 7.95, "#574c47", 0.13);
  for (let x = 1.6; x < 9; x += 0.52) if (x < 6.3 || x > 7.9) side.plane([[x, -0.12], [x + 0.05, -0.12], [x + 0.05, 1.3], [x, 1.3]], null, ([, y]) => line([-0.2, EAVE], [1.36, KNEE])(y) + 0.05, SEAM, SEAM);
  return {
    id: "w346627885", zero: 89.62, name: "Lange Straße 42", shapeSources: sources(346627885, "Lange Straße 42, 1, Oelde, Landkreis Warendorf.jpg", "Lange Straße 40, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} Both sides and the cut corner follow the photo, without the strips on the shop windows. The plaster ornaments are simplified. The flat top of the roof follows an aerial photo of 2024, and the back is estimated.`, sections: [...b.out, ...side.out],
  };
}

/** A hipped roof whose foot is flatter than the rest. The feet lie at `z` around x0, x1, y0 and y1, the slope changes `k` further in at the height `kz`, and the ridge runs along y at `top`. An end that is `open` runs into something else instead of having a hip. */
const flared = ({ facet }, { x0, x1, y0, y1, z, k, kz, top, wall, tile, hip = tile, open = [], half = (x1 - x0) / 2 }) => {
  const m = (x0 + x1) / 2, [a, c] = open, A = [a ? y0 : y0 + k, a ? y0 : y0 + half], C = [c ? y1 : y1 - k, c ? y1 : y1 - half], [p, q] = [x0 + k, x1 - k];
  for (const [e, i] of [[x0, p], [x1, q]]) { facet([[e, y0, z], [e, y1, z], [i, C[0], kz], [i, A[0], kz]], z - 0.22, wall, tile); facet([[i, A[0], kz], [i, C[0], kz], [m, C[1], top], [m, A[1], top]], kz - 0.4, wall, tile); }
  for (const [open1, y, [i, r]] of [[a, y0, A], [c, y1, C]]) if (!open1) { facet([[x0, y, z], [x1, y, z], [q, i, kz], [p, i, kz]], z - 0.22, wall, hip); facet([[p, i, kz], [q, i, kz], [m, r, top]], kz - 0.4, wall, hip); }
};

/** The adult education center in Overbergstraße, an old school: a high middle between two lower wings, with hipped roofs, yellow plaster panels and deep windows. */
export function overbergstrasse_4() {
  const b = house(440807.302, 5741761.93, 9.41), { add, block, facet, plane, wall, pane, shed } = b, YELLOW = "#ecdfb8", PALE = "#d2cbc8", FOOT = "#837b75", TILE = "#735150", HIP = "#875545", EAVE = 10.42, SOFFIT = "#5b5350", IN = 0.36, METAL = "#a3a9b0", GUT = "#8e938c", FRAME = "#f4f4f2";
  // The walls stand back behind a layer with openings, so that the windows sit as deep as they do
  add([[0, IN], [10.8 - IN, IN], [10.9 - IN, 38.36 - IN], [0.36, 38.42 - IN], [0.38, 38.03], [-1.11, 38.02], [-1.12, 31.46], [0.21, 31.45], [0.14, 24.47], [-2.32, 24.49], [-2.35, 19.56], [-2.35, 16.17], [-2.35, 7.03], [0.03, 7]], 0, EAVE, PALE); block(-2.92, -2.3, 16.17, 19.52, 0, 13.7, PALE);
  add([[0.1, 7.2], [10.78 - IN, 7.2], [10.85 - IN, 28.3], [0.1, 28.3]], EAVE, 13.8, PALE); block(-2.34, 0.2, 13.9, 22.5, EAVE, 13.8, PALE);
  // Roofs: a lower one on each wing, a higher one over the middle, and a hip to the west
  const at = (y0, s = 1) => (h) => y0 + s * (h < 11.7 ? ((h - 10.45) * 2) / 1.25 : 2 + (h - 11.7) / 1.23);
  flared(b, { x0: -0.6, x1: 11.5, y0: -0.6, y1: 10.6, z: 10.45, k: 2, kz: 11.7, top: 16.7, wall: SOFFIT, tile: TILE, hip: HIP, open: [0, 1] }); flared(b, { x0: -0.6, x1: 11.5, y0: 25, y1: 39, z: 10.45, k: 2, kz: 11.7, top: 16.7, wall: SOFFIT, tile: TILE, open: [1, 0] });
  flared(b, { x0: -0.5, x1: 11.5, y0: 6.65, y1: 28.85, z: 13.85, k: 1.7, kz: 14.95, top: 20, wall: SOFFIT, tile: TILE });
  for (const [y, s, k] of [[13.3, 1, 0], [23.1, -1, 1]]) { const m = 18.2, d = abs(m - y); facet([[-3.5, y, 13.85], [2, y, 13.85], [5.4, m, 18.4], [0.8, m, 18.4]], 13.6, SOFFIT, TILE); }
  facet([[-3.5, 13.3, 13.85], [-3.5, 23.1, 13.85], [0.8, 18.2, 18.4]], 13.6, SOFFIT, TILE);
  // The strip of roof along the middle, over the first floor, and the low parts at the back
  plane([[10.85, 10], [11.5, 10], [11.5, 25.5], [10.85, 25.5]], 10.2, ([x]) => 10.45 + (11.5 - x) * 0.8, SOFFIT, TILE); for (const [y0, y1] of [[6.9, 13.9], [22.5, 24.6]]) plane([[-2.8, y0], [0.14, y0], [0.14, y1], [-2.8, y1]], 10.2, ([x]) => 10.45 + (x + 2.8) * 0.42, SOFFIT, TILE); plane([[-1.5, 31.4], [0.2, 31.4], [0.2, 38.1], [-1.5, 38.1]], 10.2, ([x]) => 10.45 + (x + 1.5) * 0.1, SOFFIT, TILE);
  // Gutters
  for (const [x0, x1, y0, y1, z] of [[-0.62, 11.52, -0.7, -0.56, 10.45], [-0.62, 11.52, 38.96, 39.1, 10.45], [11.46, 11.6, -0.6, 39, 10.45], [-0.7, -0.56, -0.6, 6.9, 10.45], [11.46, 11.6, 6.6, 28.9, 13.85], [-0.6, -0.46, 6.6, 13.3, 13.85], [-0.6, -0.46, 23.1, 28.9, 13.85], [-3.6, -3.46, 13.3, 23.1, 13.85]]) block(x0, x1, y0, y1, z - 0.1, z + 0.04, GUT);

  const S = wall([0, 0], [10.8, 0]), E = wall([10.8, 0], [10.92, 38.36]), N = wall([10.95, 38.36], [0.36, 38.42]), s1 = wall([0, IN], [10.8, IN]), e1 = wall([10.8 - IN, 0], [10.92 - IN, 38.36]), n1 = wall([10.95, 38.36 - IN], [0.36, 38.42 - IN]), deep = { back: -IN - 0.02 };
  /** One floor of a wall: panels between the openings, and in each a white window with its roller shutter. */
  const floor = (f, g, from, to, us, wide, [z0, sill, z1, z2], { box = true, shut = () => 0, pier = YELLOW, ends = pier, rows = 3, rails = box } = {}) => {
    f.box(from, to, z0, sill, 0, YELLOW, deep); f.box(from, to, z1, z2, 0, YELLOW, deep); let u = from;
    us.forEach((m, i) => {
      f.box(u, m - wide / 2, sill, z1, 0, i ? pier : ends, deep); u = m + wide / 2; const down = shut(i), high = z1 - sill; g.win(m, wide - 0.06, sill + 0.03, z1, down ? { cols: 1, frame: FRAME, t: 0.08 } : { cols: 2, rows, bar: 0.24, frame: FRAME, t: 0.08, pane: "#4e5a63" });
      if (down) { f.box(m - wide / 2 + 0.06, m + wide / 2 - 0.06, z1 - high * down, z1, -0.08, "#a9adb0", { back: -0.12 }); for (let z = z1 - 0.3; z > z1 - high * down; z -= 0.36) f.box(m - wide / 2 + 0.06, m + wide / 2 - 0.06, z, z + 0.07, -0.06, "#7e8386", { back: -0.1 }); }
      if (rails) for (const s of [-1, 1]) f.box(m + s * (wide / 2 - 0.04) - 0.04, m + s * (wide / 2 - 0.04) + 0.04, sill, z1, 0.07, "#7d8386");
      f.box(m - wide / 2 - 0.08, m + wide / 2 + 0.08, sill - 0.06, sill + 0.01, 0.1, "#7b7c80");
    });
    f.box(u, to, sill, z1, 0, ends, deep); if (box) f.box(us[0] - wide / 2 - 0.22, us.at(-1) + wide / 2 + 0.24, z1 - 0.02, z1 + 0.3, 0.24, METAL);
  };
  const LOW = [2.3, 3.32, 5.95, 6.95], HIGH = [6.95, 7.22, 9.8, 10.25], corner = (f, u0, u1, z0 = 2.3, z1 = 10.25) => f.box(u0, u1, z0, z1, 0.03, PALE, deep), foot = (f, u0, u1) => { f.box(u0, u1, 0, 2.2, 0.06, FOOT, deep); f.box(u0, u1, 2.2, 2.32, 0.09, PALE, deep); };
  for (const [f, g, w] of [[S, s1, 10.8], [N, n1, 10.59]]) {
    foot(f, 0, w); corner(f, 0, 1.12); corner(f, w - 1.1, w); const us = [2.36, 5.38, 8.38]; const more = f === S ? {} : { rows: 1, rails: false }; floor(f, g, 1.12, w - 1.1, us, 2.02, LOW, more); floor(f, g, 1.12, w - 1.1, us, 2.02, HIGH, { pier: PALE, ends: YELLOW, ...more }); f.box(1.12, w - 1.1, 6.98, 7.14, 0.05, "#dcd6cf");
    for (const u of [2.36, 5.38, 8.38]) f.win(u + 0.2, 1.3, 1.0, 1.95, { d: 0.075, frame: FRAME, t: 0.08 });
  }
  // The long side to the street: a blind panel, the high middle with two groups of three windows, and the northern wing
  foot(E, 0, E.long); corner(E, 0, 1.15); E.box(1.15, 7.05, 2.3, 10.25, 0, YELLOW, deep); E.box(1.32, 6.9, 2.6, 2.66, 0.03, PALE); E.box(1.32, 6.9, 10.0, 10.06, 0.03, PALE); for (const [u0, u1] of [[7.05, 8.6], [17, 18.5], [26.9, 28.4]]) corner(E, u0, u1); corner(E, 37.2, E.long);
  const left = [9.55, 12.3, 15.05], right = [20.45, 23.2, 25.95], wing = [30.6, 33.3, 36], down = (i) => [0.92, 0.95, 0.9][i];
  floor(E, e1, 8.6, 17, left, 1.66, LOW, { shut: down }); floor(E, e1, 18.5, 26.9, right, 1.66, LOW, { shut: down }); floor(E, e1, 28.4, 37.2, wing, 1.66, LOW, { rails: false }); for (const [a, c, us] of [[8.6, 17, left], [18.5, 26.9, right], [28.4, 37.2, wing]]) { floor(E, e1, a, c, us, 1.66, HIGH, { rows: 2, rails: false }); E.box(a, c, 6.98, 7.12, 0.05, "#dcd6cf"); }
  for (const [a, c, us] of [[8.6, 17, left], [18.5, 26.9, right]]) floor(E, e1, a, c, us, 1.66, [10.9, 11.45, 13.15, 13.75], { box: false, rows: 2 });
  for (const [u0, u1] of [[7.2, 8.6], [17, 18.5], [26.9, 28.3]]) { const m = (u0 + u1) / 2; E.box(u0, u1, 10.9, 13.75, 0.03, PALE, deep); E.box(m - 0.36, m + 0.36, 11.5, 13.3, 0.05, "#c3bba9"); E.box(m - 0.31, m + 0.31, 11.55, 13.25, 0.062, YELLOW); for (const [a, z0, c, z1] of [[0, 11.6, 0.28, 12.4], [0.28, 12.4, 0, 13.2], [0, 13.2, -0.28, 12.4], [-0.28, 12.4, 0, 11.6]]) E.bar(m + a, z0, m + c, z1, 0.06, 0.075, "#b9b09c", { step: 0.2 }); }
  E.box(7.15, 28.35, 13.66, 13.8, 0.12, PALE); for (const [f, w] of [[S, 10.8], [E, 38.36], [N, 10.59]]) f.box(0, w, 10.1, 10.3, 0.12, PALE); const hall = wall([-0.02, 7.2], [10.86, 7.2]), back = wall([10.9, 28.3], [0.1, 28.3]); for (const f of [hall, back]) f.box(0, 10.8, 13.62, 13.8, 0.1, PALE);
  E.pipe(6.95, 0.4, 10.2, "#e4e4e0", 0.14); E.pipe(7.5, 10.9, 13.7, "#e4e4e0", 0.2); E.pipe(28.65, 0.4, 10.2, "#e4e4e0", 0.14);

  // The back: likely windows, and the high staircase in the middle
  const W = wall([-2.35, 24.49], [-2.35, 7.03]), T = wall([-2.92, 19.52], [-2.92, 16.17]), A = wall([0.03, 7], [0, 0]), Z = wall([-1.11, 38.02], [-1.12, 31.46]); const plain = { cols: 2, bar: 0.24, frame: FRAME, t: 0.08, sill: true, sillColor: "#b9b2ad" };
  for (const [f, l, us] of [[W, W.long, [2.6, 10.6, 13.2, 15.8]], [A, 7, [1.9, 4.9]], [Z, Z.long, [1.6, 4.9]]]) { f.box(0, l, 0, 2.2, 0.05, FOOT); for (const u of us) for (const z of [3.35, 7.1]) f.win(u, 1.5, z, z + 2.3, plain); } T.box(0, T.long, 0, 2.2, 0.05, FOOT); wall([0.21, 31.45], [0.14, 24.47]).box(0, 6.98, 0, 2.2, 0.05, FOOT); for (const z of [4.4, 7.7, 11.2]) T.win(T.long / 2, 1.8, z, z + 2.2, { ...plain, cols: 3 }); T.door(T.long / 2, 1.6, 0.2, 2.7, "#5f4a3c", { leaves: 2, over: 0.5 });
  W.win(3.2, 1.2, 11.4, 13.1, plain); W.win(9.2, 1.2, 11.4, 13.1, plain);

  // Dormers in the two hips, roof windows, a flat dormer in the middle and a vent on the ridge
  for (const [y, s, x0, x1] of [[0.75, 1, 4.1, 7.3], [37.65, -1, 4.1, 7.3]]) {
    const up = at(-0.6), h = s > 0 ? wall([x0, y], [x1, y]) : wall([x1, y], [x0, y]), far = up(13.45); block(x0, x1, min(y, s > 0 ? up(12.9) : 38.4 - up(12.9)), max(y, s > 0 ? up(12.9) : 38.4 - up(12.9)), 10.6, 12.95, "#a65a43");
    const o = y - s * 0.25, i = s > 0 ? far : 38.4 - far; plane(s > 0 ? [[x0 - 0.15, o], [x1 + 0.15, o], [x1 + 0.15, i], [x0 - 0.15, i]] : [[x0 - 0.15, i], [x1 + 0.15, i], [x1 + 0.15, o], [x0 - 0.15, o]], 12.88, ([, v]) => 13.02 + (0.45 * (v - o)) / (i - o), SOFFIT, TILE); h.box(-0.18, 3.38, 12.93, 13.05, 0.34, GUT);
    for (const u of [0.58, 1.6, 2.62]) h.win(u, 0.92, 11.0, 12.85, { cols: 1, bar: 0.24, frame: FRAME, t: 0.09 });
  }
  const up = (x) => 14.95 + (min(x + 0.6, 11.5 - x) - 1.7) * 1.17, low = (x) => 11.7 + (min(x + 0.6, 11.5 - x) - 2) * 1.23, flat = (x) => 10.45 + min(x + 0.6, 11.5 - x) * 0.625; plane([[7.9, 15.7], [10.15, 15.7], [10.15, 20], [7.9, 20]], 14.6, ([x]) => 15.25 + (10.15 - x) * 0.95, TILE, shade(TILE, 6)); block(10.1, 10.2, 15.7, 20, 14.9, 15.27, GUT);
  for (const y of [4.4, 30.4, 34]) for (const x of [1.25, 9.65]) pane(x - 0.5, x + 0.5, y - 0.6, y + 0.6, ([v]) => max(low(v), flat(v)) + 0.02); block(5.3, 5.7, 17.4, 18.2, 19.8, 20.45, "#b9bdc1");
  return {
    id: "w242532101", zero: 90.3, name: "Volkshochschule Oelde", shapeSources: [...sources(242532101, "Overbergstraße 4, 1, Oelde, Landkreis Warendorf.jpg"), MESH],
    notes: `${REST} The southern front and the long side follow the photo, where a tree hides much of the long side. The northern front repeats the southern one, and the windows at the back are estimated.`, sections: b.out,
  };
}

/** Stromberger Tor 10: an old corner inn under a wide dark roof, with white boards on one side and white panels in dark timber on the other. */
export function stromberger_tor_10() {
  const b = house(441044.524, 5741563.45, 17.46), { add, block, plane, wall, pane, chimney } = b, W = 18.44, PLASTER = "#c9c6c0", BOARD = "#eceef0", DARK = "#4c4d48", WOOD = "#3f3734", FASCIA = "#55473f", PANEL = "#e9e9e6", BRICK = "#8d5a48", TILE = "#4a4644", GREY = "#b3b4b3", FOOT = 6.3, TOP = 11.55, A = [13, 5.2];
  add([[-0.07, 12.91], [0, 0], [W, 0], [18.21, 13.01], [7.69, 12.99]], 0, 6.2, PLASTER);
  const S = line([-0.25, FOOT], [A[1], TOP]), N = line([A[1], TOP], [13.1, 6.44]), E = line([18.69, FOOT], [A[0], TOP]), O = line([7.7, 6.44], [A[0], TOP]);
  plane([[-0.12, -0.25], [18.69, -0.25], A, [-0.12, A[1]]], 6.05, ([, y]) => S(y), PLASTER, TILE); plane([[-0.12, A[1]], A, [7.7, 13.1], [-0.12, 13.1]], 6.05, ([, y]) => N(y), PLASTER, TILE); plane([[18.69, -0.25], [18.46, 13.1], [A[0], 13.1], A], 6.05, ([x]) => E(x), PLASTER, TILE); plane([A, [A[0], 13.1], [7.7, 13.1]], 6.05, ([x]) => O(x), PLASTER, TILE);
  block(-0.12, A[0], A[1] - 0.1, A[1] + 0.1, TOP - 0.06, TOP + 0.05, "#3d3a39"); block(A[0] - 0.1, A[0] + 0.1, A[1], 13.1, TOP - 0.06, TOP + 0.05, "#3d3a39"); b.gutter(-0.2, 18.75, -0.24, FOOT - 0.02, "#6e7371"); b.gutter(-0.2, 7.7, 13.2, 6.4, "#6e7371");
  for (const [x, y] of [[2.2, 1.3], [5.9, 1.45]]) pane(x - 0.4, x + 0.4, y - 0.5, y + 0.5, ([, v]) => S(v)); for (const x of [2.2, 5.8]) pane(x - 0.4, x + 0.4, 10.1, 11.1, ([, v]) => N(v)); for (const y of [7.05, 10.9]) pane(16.85, 17.95, y - 0.45, y + 0.45, ([v]) => E(v));
  chimney(10.7, 3.9, 0.55, 0.5, 9.8, 12.2, "#8a4f41", "#5e5450"); chimney(13.4, 10, 0.5, 0.5, 10.9, 12.2, "#8a4f41", "#5e5450"); add(b.ring(11.2, 0.6, 0.17, 8), 6.9, 7.75, "#8d9294"); add(b.ring(11.2, 0.6, 0.26, 8), 7.68, 7.78, "#777c7e");

  // The side with boards: dark boards under the roof, a brick foot, and blank signs
  const f = wall([0, 0], [W, 0]); f.box(0, W, 5.3, 6.22, 0.2, FASCIA); for (let u = 0.6; u < W; u += 1.2) f.box(u, u + 0.03, 5.32, 6.2, 0.212, "#483b34");
  f.box(7.5, W, 1.17, 5.3, 0.06, BOARD); for (let u = 7.8; u < 18.3; u += 0.31) f.box(u, u + 0.03, 1.2, 5.28, 0.066, "#c3c6c9"); f.box(7.35, W, 0, 0.38, 0.1, "#a59f94"); f.box(7.35, W, 0.38, 1.12, 0.09, BRICK); f.rows(7.35, W, 0.38, 1.12, 0.15, "#75483a", { d: 0.095, high: 0.022 }); f.box(7.35, W + 0.1, 1.12, 1.19, 0.14, "#403a37"); f.box(10.25, 10.45, 0.52, 0.74, 0.1, "#3b302c");
  const white = { frame: "#e6e8ea", d: 0.09 }; f.win(8.75, 1.1, 4.02, 5.12, { ...white, rows: 3 }); f.box(8.1, 9.4, 3.94, 4.02, 0.14, "#dcdfe1");
  f.box(11.4, 13.56, 5.02, 5.2, 0.1, "#e0e2e4"); f.win(11.92, 0.8, 4.06, 5.0, { ...white, shut: 0.35, shutter: "#c5c8ca" }); f.win(13.18, 0.7, 4.06, 5.0, white); f.box(11.4, 13.56, 3.96, 4.06, 0.14, "#dcdfe1"); f.win(16.8, 0.62, 3.98, 4.84, { ...white, cols: 1 }); f.box(16.4, 17.15, 3.88, 3.98, 0.13, "#dcdfe1"); f.box(16.4, 17.15, 4.84, 4.92, 0.13, "#dcdfe1");
  f.box(8.18, 9.34, 1.22, 2.58, 0.09, "#dfe2e4"); f.box(8.28, 9.26, 1.26, 2.46, 0.11, GREY); f.rows(8.28, 9.26, 1.26, 2.46, 0.24, "#969999", { d: 0.116, high: 0.03 }); f.box(8.12, 9.4, 2.58, 2.68, 0.15, "#5a5550"); f.win(12.68, 0.72, 1.22, 2.4, { frame: DARK, d: 0.09 });
  f.box(14.42, 16.78, 1.05, 2.56, 0.1, WOOD); f.box(14.58, 16.62, 1.1, 2.46, 0.12, GREY); f.rows(14.58, 16.62, 1.1, 2.46, 0.24, "#999c9c", { d: 0.126, high: 0.03 }); f.awning(14.3, 16.95, 2.86, 0.42, "#5d5c5b", { drop: 0.28, front: 0.05, edge: "#4a4948" });
  f.box(14.44, 16.6, 3.08, 3.56, 0.2, "#dfe3e4"); f.box(16.6, 16.68, 3.04, 3.6, 0.21, "#2f6150"); f.box(13.66, 14.24, 2.94, 3.7, 0.19, "#6b6a4c"); f.box(13.48, 14.42, 3.1, 3.54, 0.185, "#6b6a4c"); f.box(13.7, 14.2, 3.0, 3.64, 0.205, "#e4e6e2"); f.box(13.56, 14.34, 3.14, 3.5, 0.2, "#e4e6e2"); f.pipe(7.55, 1.0, 5.3, "#dfe2e4", 0.14); f.pipe(7.55, 0.1, 1.0, "#8d6a4c", 0.14);
  // The part beside it, which the tree hides, is estimated above its shop window
  f.box(0, 7.35, 0, 0.3, 0.05, "#a59f94"); f.shop(5.1, 7.05, 0.7, 2.05, { frame: "#45423f" }); f.shop(1.0, 3.0, 0.7, 2.05, { frame: "#45423f" }); f.door(4.05, 1.0, 0.1, 2.2, "#5b5651", { pane: "#4a545b" }); for (const u of [1.6, 3.9, 6.1]) f.win(u, 1.1, 3.95, 5.1, { sill: true, sillColor: "#a7a49e" });

  // The side with timber
  const g = wall([W, 0], [18.21, 13.01]), L = 13; g.box(0, L, 5.28, 6.22, 0.2, FASCIA); for (let u = 0.6; u < L; u += 1.2) g.box(u, u + 0.03, 5.32, 6.2, 0.212, "#483b34"); g.box(0, L, 0, 0.3, 0.1, "#a59f94"); g.box(0, 5.8, 0.3, 1.12, 0.09, BRICK); g.box(6.9, L, 0.3, 1.12, 0.09, BRICK); for (const [a, c] of [[0, 5.8], [6.9, L]]) { g.rows(a, c, 0.3, 1.12, 0.164, "#75483a", { d: 0.095, high: 0.022 }); g.box(a, c, 1.12, 1.19, 0.14, "#403a37"); }
  g.box(0, L, 1.19, 5.28, 0.03, PANEL);
  const beam = (u0, u1, z0, z1, d = 0.06, c = DARK) => g.box(u0, u1, z0, z1, d, c); for (const u of [0.02, 0.7, 3.12, 4, 4.45, 5.64, 7.1, 8.36, 8.88, 9.66, 11.96, 12.78]) beam(u, u + (u === 0.02 || u === 4 || u === 8.88 || u === 12.78 ? 0.14 : 0.1), 1.7, 5.28); beam(0, L, 5.14, 5.28, 0.065);
  for (const [u0, u1] of [[0.05, 0.72], [3.2, 4.5], [8.42, 9.7], [12.02, 12.9]]) for (const z of [1.66, 2.58, 3.5, 4.42]) beam(u0, u1, z - 0.05, z + 0.06);
  for (const [u0, u1, us] of [[0.74, 3.2, [1.4, 2.5]], [4.5, 5.72, [5.12]], [7.16, 8.44, [7.8]], [9.72, 12.04, [10.3, 11.42]]]) {
    beam(u0, u1, 3.84, 5.2, 0.075); beam(u0, u1, 1.19, 2.96, 0.075); beam(u0, u1, 3.76, 3.86, 0.1); beam(u0, u1, 2.88, 2.98, 0.1); if (us.length > 1) beam((us[0] + us[1]) / 2 - 0.06, (us[0] + us[1]) / 2 + 0.06, 2.96, 3.8, 0.07);
    for (const u of us) { g.box(u - 0.42, u + 0.42, 3.96, 5.02, 0.09, "#5d5e58"); g.win(u, 0.7, 4.0, 4.96, { cols: 1, frame: "#e9eaea", d: 0.1 }); g.box(u - 0.46, u + 0.46, 2.52, 2.8, 0.11, "#5d5e58"); g.box(u - 0.4, u + 0.4, 1.22, 2.5, 0.1, GREY); g.rows(u - 0.4, u + 0.4, 1.22, 2.5, 0.26, "#979a9a", { d: 0.106, high: 0.03 }); }
  }
  // The entrance steps back, under a blank sign
  g.box(5.74, 6.98, 0.3, 3.0, 0.07, DARK); g.box(5.84, 6.88, 0.42, 2.92, 0.085, "#dcdcd8"); g.box(6.0, 6.84, 0.42, 2.5, 0.1, "#4b3c33"); g.box(6.14, 6.7, 1.3, 2.3, 0.115, "#4a545b", { windows: "glass" }); g.box(5.74, 6.98, 0, 0.3, 0.45, "#8f8a82"); g.box(5.74, 6.98, 0.3, 0.42, 0.2, "#8f8a82"); beam(5.7, 7.12, 3.84, 3.92); g.box(5.42, 7.72, 3.24, 3.76, 0.24, "#dfe3e4"); g.box(5.38, 7.76, 3.2, 3.25, 0.25, "#8d9190"); g.box(5.38, 7.76, 3.75, 3.8, 0.25, "#8d9190");
  g.pipe(0.1, 0.9, 5.3, "#47413d", 0.22); g.pipe(0.1, 0.1, 0.9, "#8d6a4c", 0.22); g.box(-0.08, L + 0.1, 6.16, 6.3, 0.34, "#6e7371", { back: 0.2 });
  const r = wall([7.69, 12.99], [-0.07, 12.91]), w = wall([-0.07, 12.91], [0, 0]); for (const u of [1.6, 4.2, 6.6]) for (const z of [1.3, 3.9]) r.win(u, 1, z, z + 1.2, { sill: true, sillColor: "#a7a49e" }); for (const u of [3.4, 9.4]) for (const z of [1.3, 3.9]) w.win(u, 1, z, z + 1.2, { sill: true, sillColor: "#a7a49e" }); for (const u of [6.6, 8.6]) w.win(u, 0.8, 7.2, 8.2, { d: 0.12, sill: true, sillColor: "#a7a49e" });
  return {
    id: "w346627905", zero: 88.35, name: "Stromberger Tor 10", shapeSources: sources(346627905, "Stromberger Tor 10, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} Both sides at the corner follow the photo, with blank signs. A tree hides the western end of the front, so its windows are estimated, and so are the back and the western gable. Roof windows and chimneys follow an aerial photo of 2024.`, sections: b.out,
  };
}

/** Stromberger Tor 17: a villa of about 1910 with a slated gable, a bay with a metal roof, plaster ornaments, and a low wooden shop built onto it. */
export function stromberger_tor_17() {
  const b = house(441082.891, 5741549.974, -70.95), { add, block, facet, plane, saddle, wall, pane } = b, W = 16.18, L = 3.72, D = 8.46, CREAM = "#efe9da", SIDE = "#e9deba", STONE = "#c6bd97", LEDGE = "#b1a680", TILE = "#4b5054", SLATE = "#5e6063", SEAM = "#4b4d50", DARK = "#3a3a3a", WOOD = "#4b4138", BLIND = "#c3c6c7", LINE = "#d6cfbe", RELIEF = "#fbf8ef";
  add([[L, 0], [W, 0], [16.19, 8.45], [6.6, D], [3.84, 8.43]], 0, 7.7, CREAM);
  const R = saddle({ x0: 3.5, x1: 16.3, front: [-0.3, 7.75], back: [D + 0.28, 7.6], top: [4.1, 12], hipL: { z: 9.9, x: 5.3 }, hipR: { z: 9.9, x: 14.2 }, wall: CREAM, tile: TILE }); block(5.3, 14.2, 4.0, 4.2, 11.94, 12.06, "#3d4246"); pane(13.35, 13.95, 0.9, 1.45, ([, y]) => R.F(y)); pane(8.3, 9.3, 6.5, 7.6, ([, y]) => R.B(y)); b.gutter(3.4, 16.35, -0.3, 7.78, DARK); b.gutter(3.4, 16.35, D + 0.4, 7.62, DARK);
  for (let y = 0.05; y < 3.9; y += 0.36) { const e = (R.F(y) - 9.9) * 0.857, i = max(0, e) + 0.12; if (y < 2.9) block(3.5 + i, 4.9 + y, y, y + 0.05, R.F(y) - 0.1, R.F(y) + 0.09, "#3e4347"); block(10.55 - y * 0.95, 16.3 - i, y, y + 0.05, R.F(y) - 0.1, R.F(y) + 0.09, "#3e4347"); }

  const f = wall([0, 0], [W, 0]);
  // Cornice, frieze, the band between the floors, and joints on the ground floor
  f.box(L, W, 7.56, 7.74, 0.16, STONE); f.box(L, W, 7.2, 7.26, 0.06, STONE); f.box(L + 0.1, 5, 7.28, 7.54, 0.03, RELIEF); f.box(10.2, W - 0.2, 7.28, 7.54, 0.03, RELIEF); for (let u = 10.5; u < 15.9; u += 0.52) f.box(u, u + 0.26, 7.34, 7.48, 0.05, "#dfd8c6");
  f.box(7.55, W, 3.74, 3.92, 0.13, STONE); f.box(7.55, W, 3.92, 3.98, 0.18, LEDGE); f.box(7.55, W, 3.44, 3.7, 0.04, RELIEF); for (let u = 11.2; u < 16; u += 0.4) f.box(u, u + 0.2, 3.52, 3.62, 0.055, "#dfd8c6"); f.box(7.55, W, 0, 0.7, 0.05, "#cfc8b6"); f.box(7.55, 11.15, 3.36, 3.42, 0.05, LINE); f.box(12.7, W, 3.36, 3.42, 0.05, LINE);
  for (let z = 0.98; z < 3.3; z += 0.37) for (const [u0, u1] of [[7.56, 7.86], [8.74, 9.44], [10.3, 11.14], [12.7, 13.44], [14.36, 14.94], [15.84, W]]) f.box(u0, u1, z, z + 0.035, 0.014, LINE);
  /** A window with its shutter partly down. */
  const blind = (g, u0, u1, z0, z1, down = 0.96, { cols = 1, d = 0.05, step = 0.2 } = {}) => { const low = z1 - (z1 - z0) * down; g.win((u0 + u1) / 2, u1 - u0, z0, z1, { cols, d, frame: "#eceae4", shut: down, shutter: BLIND }); g.rows(u0 + 0.05, u1 - 0.05, low, z1, step, "#a4a8aa", { d: d + 0.042, high: 0.028 }); };
  for (const [u0, u1] of [[7.9, 8.7], [9.48, 10.26], [13.48, 14.32], [14.98, 15.8]]) { const z0 = u0 > 13 ? 1.32 : 1.18; f.box(u0 - 0.03, u1 + 0.03, 2.86, 3.24, 0.035, STONE); blind(f, u0, u1, z0, 2.9, 0.97, { d: 0.03 }); } f.box(7.84, 10.4, 1.04, 1.14, 0.12, STONE); f.box(13.4, 15.9, 1.18, 1.28, 0.12, STONE);
  // The entrance, set back in a grey stone frame
  f.box(11.18, 12.64, 0, 3.3, 0.06, "#8d8b86"); f.box(11.34, 12.5, 0.1, 3.14, 0.075, "#5f5d59"); f.door(11.74, 0.8, 0.1, 2.72, "#77492d", { d: 0.09, pane: "#5a3a26", over: 0 }); f.box(11.36, 12.12, 2.76, 3.08, 0.1, "#46433f"); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) f.box(11.45 + i * 0.2, 11.6 + i * 0.2, 1.3 + j * 0.3, 1.5 + j * 0.3, 0.13, "#946140"); f.box(11.1, 12.7, 0, 0.1, 0.4, "#9a968e"); f.box(10.66, 10.86, 2.84, 3.1, 0.12, "#d5d3cb");
  /** An ornate frame with an arched top around a window, on a panel under its sill. */
  const frame = (u0, u1, z0, z1, a, c, rise, panels) => {
    const w = 0.24; for (const [p, q] of [[u0 - w, u0], [u1, u1 + w]]) { f.box(p, q, z0, z1 + 0.12, 0.07, STONE); f.box(p - 0.05, q + 0.05, z0 + 0.02, z0 + 0.4, 0.09, STONE); f.box(p - 0.07, q + 0.07, z1 - 0.12, z1 + 0.16, 0.1, STONE); }
    f.box(u0 - w, u1 + w, z1, z1 + 0.26, 0.07, STONE); f.hood((a + c) / 2, c - a, z1 + 0.2, rise, STONE, { thick: 0.12, d: 0.1, n: 8 }); f.under(a, c, z1 + 0.2, (u) => z1 + 0.24 + rise * (1 - ((2 * u - a - c) / (c - a)) ** 2), 6, 0.075, RELIEF); f.box(u0 - w - 0.1, u1 + w + 0.1, z0 - 0.12, z0, 0.18, LEDGE);
    f.box(u0 - w, u1 + w, z0 - 0.58, z0 - 0.12, 0.05, STONE); for (const [p, q] of panels) f.box(p, q, z0 - 0.5, z0 - 0.2, 0.065, RELIEF);
  };
  frame(5.0, 6.62, 4.62, 6.55, 5.2, 6.42, 0.24, []); f.box(5.0, 6.62, 6.2, 6.58, 0.05, STONE); blind(f, 5.02, 6.6, 4.62, 6.24, 0.84, { cols: 2 }); frame(11.3, 12.22, 4.62, 6.55, 11.42, 12.1, 0.2, [[11.36, 12.16]]); f.box(11.3, 12.22, 6.28, 6.58, 0.05, STONE); blind(f, 11.32, 12.2, 4.62, 6.32, 0.8);
  frame(13.28, 15.7, 4.62, 6.6, 13.6, 15.38, 0.3, [[13.36, 14.14], [14.84, 15.62]]); blind(f, 13.3, 14.16, 4.62, 6.34, 0.8); blind(f, 14.8, 15.68, 4.62, 6.34); f.box(14.16, 14.8, 4.62, 6.6, 0.07, STONE); f.box(14.26, 14.7, 4.7, 6.56, 0.085, RELIEF); for (let i = 0; i < 5; i++) f.box(14.4, 14.56, 4.86 + i * 0.36, 5.04 + i * 0.36, 0.11, "#e3dccb"); f.box(13.3, 15.68, 6.34, 6.62, 0.05, STONE);

  // The bay on its console
  const P = [[7.6, 0], [8.15, -0.7], [10.55, -0.7], [11.05, 0]], big = (o) => [[7.6 - o, 0], [8.15 - o * 0.7, -0.7 - o], [10.55 + o * 0.7, -0.7 - o], [11.05 + o, 0]]; add(P, 3.86, 6.95, CREAM); add(big(0.14), 3.7, 3.88, STONE); add(big(0.05), 3.5, 3.72, "#d9d1b6"); add(big(-0.22), 3.36, 3.52, STONE); add(big(0.08), 6.62, 6.7, STONE); add(big(0.16), 6.88, 6.99, STONE); f.box(8.98, 9.62, 2.95, 3.4, 0.3, "#cfc7ae"); f.box(9.1, 9.5, 2.75, 3.0, 0.2, "#d9d2bd");
  const roof = [[7.5, 0.05, 6.98], [8.06, -0.9, 6.98], [10.64, -0.9, 6.98], [11.2, 0.05, 6.98]], in1 = [[8.3, 0.05, 7.6], [8.5, -0.45, 7.6], [10.2, -0.45, 7.6], [10.4, 0.05, 7.6]], METAL = "#5b5148"; facet([roof[1], roof[2], in1[2], in1[1]], 6.9, METAL, METAL); facet([roof[0], roof[1], in1[1], in1[0]], 6.9, METAL, shade(METAL, 6)); facet([roof[2], roof[3], in1[3], in1[2]], 6.9, METAL, shade(METAL, -6)); add(in1.map(([x, y]) => [x, y]), 6.9, 7.6, METAL);
  const c = wall(P[1], P[2]), l = wall(P[0], P[1]), r = wall(P[2], P[3]); blind(c, 0.42, 1.08, 4.7, 6.42, 0.86); blind(c, 1.4, 2.06, 4.7, 6.42, 0.88); c.box(1.1, 1.38, 4.66, 6.5, 0.06, RELIEF); c.box(0.3, 2.16, 4.56, 4.66, 0.13, LEDGE); c.box(0.36, 2.1, 4.04, 4.5, 0.05, STONE); c.box(0.86, 1.6, 4.12, 4.42, 0.075, RELIEF); c.box(0.36, 2.1, 6.72, 6.86, 0.04, "#dfd7bf");
  for (const s of [0.18, 2.24]) { c.box(s - 0.13, s + 0.13, 6.7, 6.88, 0.06, STONE); c.hood(s, 0.24, 6.18, 0.12, STONE, { thick: 0.05, d: 0.035, n: 4 }); for (const k of [-0.1, 0.1]) c.box(s + k - 0.025, s + k + 0.025, 5.5, 6.2, 0.03, STONE); }
  for (const g of [l, r]) { blind(g, 0.24, 0.66, 4.7, 6.42, 0.86); g.box(0.16, 0.74, 4.56, 4.66, 0.12, LEDGE); }

  // The slated gable on its brackets
  const m = 7.6, FEET = 7.95, APEX = 10.9, up = (x) => APEX - abs(x - m) * ((APEX - FEET) / 3.1), y0 = -0.45; block(4.98, 10.12, y0, 0.3, 7.32, 8.1, SLATE); block(5.02, 10.08, -0.3, 0.1, 7.06, 7.34, SLATE);
  for (const s of [-1, 1]) { const x = m + s * 3.1, i = m + s * 2.58; facet([[i, y0, up(i)], [m, y0, APEX], [m, 3.1, APEX], [i, 0.6, up(i)]], 7.9, SLATE, TILE); facet([[x, y0, FEET], [i, y0, up(i)], [i, 0.7, up(i)], [x, 0.1, FEET]], 7.76, DARK, TILE); }
  const g = wall([4.98, y0], [10.12, y0]), k = m - 4.98; g.shape([[0.02, 8.45], [k, APEX - 0.02], [5.12, 8.45]], 8, 0.012, SLATE); g.verge([[k - 3.1, FEET], [k, APEX], [k + 3.1, FEET]], 0.34, "#45433f", TILE, { thick: 0.26, step: 0.08, under: "#4a4742" }); for (let z = 7.55; z < 10.4; z += 0.2) { const e = max(0.03, abs(z - FEET > 0.5 ? (z - FEET - 0.45) * 1.05 : 0)); if (e < k - 0.2) g.box(e, 5.14 - e, z, z + 0.025, 0.022, SEAM); }
  g.box(0, 5.14, 7.98, 8.12, 0.05, "#6a6c6e"); g.box(k - 0.98, k + 0.98, 8.2, 9.98, 0.05, "#696b6e"); for (const u of [k - 0.42, k + 0.42]) g.win(u, 0.64, 8.28, 9.8, { cols: 1, bar: 0.36, frame: "#d8d8d3", t: 0.05, d: 0.065 }); g.box(k - 1.06, k + 1.06, 8.16, 8.24, 0.1, "#55575a"); for (const u of [0.1, 0.9, 1.7, 2.5]) g.box(u, u + 0.24, 6.98, 7.3, 0.03, DARK, { back: -0.45 });
  add(b.ring(m, y0 - 0.2, 0.085, 6), 10.8, 12.1, DARK); g.box(k - 0.42, k + 0.36, 11.98, 12.08, 0.25, DARK, { back: 0.17 }); g.box(k - 0.6, k - 0.4, 11.93, 12.13, 0.25, DARK, { back: 0.15 }); g.hoop(k, 11.35, 0.17, 0.11, 0.25, DARK, { back: 0.15 });

  // The low shop of dark wood beside the house, which reaches over part of its front
  add([[0, 0], [L + 0.1, 0], [3.8, 8.16], [0.46, 8.16], [0.38, 7.01]], 0, 3.98, "#8b8478", { roofColor: "#77756f" }); f.box(0, 7.55, 0, 4.0, 0.14, WOOD); f.box(0, 7.55, 3.98, 4.06, 0.2, "#cfc4a8"); for (let u = 0.14; u < 7.5; u += 0.24) f.box(u, u + 0.03, 3.3, 3.96, 0.152, "#3a322c"); f.box(0.05, 8.0, 3.06, 3.28, 0.45, "#e5e4df"); f.box(0.05, 7.55, 0, 0.3, 0.17, "#c9c5b9");
  for (const [u0, u1, z0, z1, rise] of [[0.3, 2.25, 0.36, 2.05, 0.38], [4.62, 7.02, 0.36, 2.0, 0.42]]) { f.box(u0 - 0.06, u1 + 0.06, z0 - 0.06, z1, 0.16, "#cfccc3"); f.under(u0 - 0.06, u1 + 0.06, z1 - 0.02, (u) => z1 + rise * (1 - ((2 * u - u0 - u1) / (u1 - u0 + 0.12)) ** 2), 6, 0.16, "#2f2a26"); f.box(u0, (u0 + u1) / 2 - 0.02, z0, z1 - 0.04, 0.175, "#526069", { windows: "glass" }); f.box((u0 + u1) / 2 + 0.02, u1, z0, z1 - 0.04, 0.175, "#526069", { windows: "glass" }); }
  f.arch(3.32, 1.02, 0.3, 2.1, 2.42, 0.16, "#3a342e", { n: 6 }); f.box(2.9, 3.74, 0.95, 2.1, 0.175, "#4d565a", { windows: "glass" }); f.box(2.9, 3.74, 0.88, 0.95, 0.19, "#d5d2ca"); for (const [u0, u1] of [[0.02, 0.2], [2.4, 2.76], [3.9, 4.5], [7.12, 7.5]]) for (let u = u0; u < u1; u += 0.18) f.box(u, u + 0.03, 0.32, 3.04, 0.152, "#3a322c");

  // The plain side over the shop, the pipes, and the back, which is estimated
  const n = wall([L, 8.4], [L, 0]); n.box(0, 8.4, 4, 7.7, 0.02, SIDE); n.shape([[0.1, 7.72], [2.05, 9.78], [6.3, 9.78], [8.3, 7.82]], 7.4, 0.24, SIDE); for (const y of [3.05, 5.2]) { n.win(8.4 - y, 0.56, 7.95, 9.2, { cols: 1, d: 0.26, frame: "#d9d5c6" }); n.box(8.4 - y - 0.4, 8.4 - y + 0.4, 7.8, 7.92, 0.36, STONE); }
  f.pipe(L - 0.02, 4.05, 7.6, DARK, 0.1); f.pipe(W - 0.03, 0.1, 7.7, "#4b4641", 0.1); const a = wall([16.19, 8.45], [3.84, 8.43]); for (const u of [1.8, 4.6, 7.4, 10.4]) for (const z of [1.3, 4.7]) a.win(u, 1.1, z, z + 1.6, { sill: true, sillColor: STONE });
  return {
    id: "w346628028", zero: 88.16, name: "Stromberger Tor 17", shapeSources: sources(346628028, "Stromberger Tor 17, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front and the plain side follow the photo, without the house number, the advertisements and the year on the weathervane. The plaster ornaments are simplified. The back is estimated, and its roof window follows an aerial photo of 2024.`, sections: b.out,
  };
}

/** Carl-Haver-Platz 7, the shared office of the parishes: an old brick house with a wide gable, and a plainer part of red brick beside it that the map lacks. */
export function carl_haver_platz_7() {
  const b = house(441120.179, 5741972.964, -176.6), { add, block, facet, plane, saddle, shed, wall, pane, chimney } = b, BRICK = "#99604f", MORTAR = "#865345", RED = "#a36754", DARK = "#7b4a3f", STONE = "#cbc6b9", BLANK = "#dcd8cc", TILE = "#6b6562", CLAY = "#8c6256", FRAME = "#f3f2ee", EAVE = 7.75, WEST = 28.66, EDGE = "#d8d4ca";
  // The old house under a hipped roof, its gable to the square, and the newer part under a lower roof
  add([[-0.02, 1.1], [22.2, 1.15], [22.2, 12.6], [-0.45, 12.6]], 0, EAVE, BRICK); const M = saddle({ x0: -0.65, x1: 22.45, front: [0.7, EAVE], back: [12.95, EAVE], top: [6.9, 12.9], hipL: { z: EAVE, x: 4.1 }, hipR: { z: EAVE, x: 18 }, wall: EDGE, tile: TILE });
  add([[9.05, -0.5], [20.15, -0.5], [20.15, 1.2], [9.05, 1.2]], 0, 8.3, BRICK); const G = b.roof({ y0: -0.5, y1: 6.9, left: [8.85, 8.2], right: [20.45, 8.2], top: [14.65, 13.2], wall: BRICK, tile: TILE });
  block(22.2, WEST, 1.2, 13.3, 0, 7.7, RED); const O = saddle({ x0: 20.5, x1: WEST + 0.12, front: [0.8, 7.72], back: [13.7, 7.72], top: [7.25, 10.6], wall: RED, tile: CLAY });
  block(4.1, 18, 6.8, 7, 12.84, 12.96, "#5c5754"); block(14.55, 14.75, -0.5, 6.9, 13.13, 13.26, "#5c5754"); block(19.6, WEST + 0.1, 7.15, 7.35, 10.55, 10.66, "#77493f"); for (const [x0, x1, y, z] of [[-0.6, 8.9, 0.68, 7.72], [20.4, 22.4, 0.68, 7.72], [22.4, WEST + 0.1, 0.78, 7.68], [-0.6, 16.4, 13, 7.72], [22.4, WEST + 0.1, 13.76, 7.68]]) block(x0, x1, y - 0.08, y + 0.06, z - 0.1, z + 0.03, "#9b9d9c");
  // Dormers, chimneys and roof windows
  for (const x0 of [4.25, 7.1]) { const d = shed({ at: M.atF, x0, x1: x0 + 1.35, y: 2.2, foot: 8.6, eaves: 10.5, top: 11.1, wall: "#8f8a85", tile: "#77716e" }); d.win(0.675, 1.05, 9.3, 10.4, { frame: FRAME }); }
  for (const x0 of [4.2, 7.4, 10.65, 13.6, 17.05]) { const x1 = x0 + 1.3, y = 11.75; block(x0, x1, 9.4, y, 8.4, 10.25, "#8f8a85"); plane([[x0 - 0.1, 9], [x1 + 0.1, 9], [x1 + 0.1, y + 0.2], [x0 - 0.1, y + 0.2]], 10.1, ([, v]) => 10.3 + ((y + 0.2 - v) * 0.75) / 2.95, "#8f8a85", "#77716e"); wall([x1, y], [x0, y]).win(0.65, 1.05, 9.05, 10.1, { frame: FRAME }); }
  chimney(17.2, 8.3, 0.75, 0.75, 10.5, 13.5, "#7d4a3f", "#a9a49a"); chimney(22.5, 9.9, 0.7, 1, 9, 11.9, "#8f5446", "#b5b0a6"); pane(18, 18.7, 1.35, 2, ([x]) => G.R(x)); pane(26.5, 27.4, 9.9, 10.9, ([, y]) => O.B(y)); pane(0.45, 1.35, 6.4, 7.5, ([x]) => EAVE + ((x + 0.65) * 5.15) / 4.75);
  // A small wing and a low hall at the back
  block(16.6, 22.1, 12.6, 16.2, 0, 6.4, BRICK); b.roof({ y0: 11, y1: 16.4, left: [16.4, 6.4], right: [22.3, 6.4], top: [19.4, 8.75], wall: BRICK, tile: TILE }); add([[2.54, 12.6], [11.04, 12.6], [10.87, 18.06], [2.35, 18.06]], 0, 3.1, RED, { roofColor: "#c3c7ca" }); add([[2.35, 18.06], [12.6, 18.06], [12.35, 24.03], [11.5, 24.05], [11.46, 31.2], [1.97, 31.1]], 0, 2.95, RED, { roofColor: "#8d8f90" });
  facet([[2.2, 18.06, 2.95], [1.85, 31.2, 2.95], [7.3, 27, 3.85], [7.5, 18.06, 3.85]], 2.8, RED, "#8d8f90"); facet([[12.6, 18.06, 2.95], [7.5, 18.06, 3.85], [7.3, 27, 3.85], [11.5, 31.2, 2.95]], 2.8, RED, "#8d8f90"); facet([[1.85, 31.2, 2.95], [11.5, 31.2, 2.95], [7.3, 27, 3.85]], 2.8, RED, "#8d8f90");

  const w = wall([0, -0.5], [WEST, -0.5]), f = wall([0, 1.12], [WEST, 1.12]), g = wall([0, 1.2], [WEST, 1.2]);
  for (const [h, u0, u1] of [[w, 9.05, 20.15], [f, 0, 9], [f, 20.2, 22.2]]) { h.rows(u0, u1, 0.9, 4, 0.4, MORTAR, { high: 0.02 }); h.rows(u0, u1, 4.3, h === w ? 8.3 : 7.4, 0.4, MORTAR, { high: 0.02 }); h.box(u0, u1, 0, 0.86, 0.05, "#87523f"); h.box(u0 - (h === w ? 0.08 : 0), u1 + (h === w ? 0.08 : 0), 4.08, 4.22, 0.1, STONE); }
  g.rows(22.3, WEST, 0.6, 7.7, 0.4, "#8f5846", { high: 0.02 });
  /** A white window with small panes over the bar, a brick arch, a sill, and a pale panel under it. */
  const window = (h, u, wide, z0, z1, { cols = 3, panel, shut = 0, teeth = STONE, low = 0.78 } = {}) => {
    const bar = z1 - 0.62; h.box(u - wide / 2, u + wide / 2, z0, z1 - 0.1, 0.03, FRAME); h.under(u - wide / 2, u + wide / 2, z1 - 0.12, (x) => z1 - 0.06 + 0.1 * (1 - ((2 * (x - u)) / wide) ** 2), 4, 0.03, FRAME); const p = (wide - 0.08 * (cols + 1)) / cols;
    for (let i = 0; i < cols; i++) { const a = u - wide / 2 + 0.08 + i * (p + 0.08); if (!shut) { h.box(a, a + p, z0 + 0.1, z0 + (bar - z0) * low, 0.052, "#a9b2b6", { windows: "glass" }); h.box(a, a + p, z0 + (bar - z0) * low + 0.05, bar - 0.05, 0.052, "#49545c", { windows: "glass" }); } for (const s of [0, 1]) h.box(a + s * (p / 2 + 0.02), a + s * (p / 2 + 0.02) + p / 2 - 0.02, bar + 0.05, z1 - 0.1, 0.052, "#4f5a62", { windows: "glass" }); }
    if (shut) h.box(u - wide / 2 + 0.05, u + wide / 2 - 0.05, z1 - (z1 - z0) * shut, z1 - 0.02, 0.07, "#cfcfca");
    h.hood(u, wide + 0.36, z1 - 0.02, 0.2, DARK, { thick: 0.26, d: 0.06, teeth: "#a8685a", n: 8 }); h.box(u - wide / 2 - 0.14, u + wide / 2 + 0.14, z0 - 0.13, z0 - 0.01, 0.13, STONE); if (panel) h.box(u - panel / 2, u + panel / 2, 4.4, 4.68, 0.035, teeth);
  };
  for (const u of [11.35, 18]) { window(w, u, 1.45, 5.1, 7.15, { panel: 1.5, low: 0.5 }); window(w, u, 1.42, 1.18, 3.4, { low: 0.5 }); } window(w, 14.75, 1.42, 1.18, 3.4, { low: 0.5 }); for (const u of [14.02, 15.28]) window(w, u, 0.98, 5.1, 7, { cols: 2, low: 0.5 }); w.box(13.86, 15.54, 4.4, 4.68, 0.035, BLANK);
  // The gable: strips with stone balls, a pale edge, brick in steps under it, and blind panels
  const top = (u) => 13.2 - abs(u - 14.65) * 0.862; for (const u of [13.15, 16.15]) { w.box(u - 0.14, u + 0.14, 0.86, top(u) - 0.1, 0.09, BRICK); w.box(u - 0.2, u + 0.2, top(u) - 0.1, 12.45, 0.14, STONE, { back: -0.22 }); add(b.ring(u, -0.54, 0.2, 8), 12.42, 12.74, "#8f8b82"); add(b.ring(u, -0.54, 0.12, 8), 12.72, 12.82, "#8f8b82"); }
  w.box(9.05, 9.32, 0.86, 7, 0.06, BRICK); w.box(9.1, 9.34, 7, 8.1, 0.12, BLANK); w.box(19.9, 20.14, 7, 8.1, 0.12, BLANK); w.box(8.98, 13.0, 8.33, 8.46, 0.13, STONE); w.box(13.3, 16, 8.33, 8.46, 0.13, STONE); w.box(16.3, 20.22, 8.33, 8.46, 0.13, STONE); w.verge([[8.8, 8.18], [14.65, 13.22]], 0.16, STONE, STONE, { thick: 0.2, step: 0.12 }); w.verge([[14.65, 13.22], [20.5, 8.18]], 0.16, STONE, STONE, { thick: 0.2, step: 0.12 });
  for (const s of [-1, 1]) { const at = (u) => 14.65 + s * (14.65 - u), box = (u0, u1, ...more) => w.box(min(at(u0), at(u1)), max(at(u0), at(u1)), ...more); for (const [u0, u1] of [[10.4, 11.4], [11.75, 12.78]]) { const n = 4; for (let i = 0; i < n; i++) { const p = u0 + ((u1 - u0) * i) / n, q = u0 + ((u1 - u0) * (i + 1)) / n; box(p, q, 8.75, top(p) - 0.62, 0.03, BLANK); box(p + 0.02, q - 0.06, top(p) - 0.6, top(p) - 0.32, 0.075, DARK); } } box(13.6, 14.5, 8.75, 11.3, 0.03, BLANK); for (let i = 0; i < 5; i++) box(13.4 + i * 0.24, 13.54 + i * 0.24, top(13.4 + i * 0.24) - 0.6, top(13.4 + i * 0.24) - 0.32, 0.075, DARK); }

  // The older part on the left, with the main door of yellow oak
  window(f, 7.85, 0.98, 5.0, 6.75, { cols: 2, panel: 1 }); window(f, 4.87, 0.98, 5.0, 6.75, { cols: 2, panel: 1, shut: 0.97 }); window(f, 1.9, 0.98, 5.0, 6.75, { cols: 2, panel: 1 }); window(f, 4.87, 0.98, 1.3, 3.2, { cols: 2 }); window(f, 1.9, 0.98, 1.3, 3.2, { cols: 2 }); f.box(0, 9, 7.42, 7.68, 0.32, EDGE);
  f.box(7.12, 8.62, 0.1, 3.18, 0.066, "#a87a3a"); f.under(7.12, 8.62, 3.16, (u) => 3.2 + 0.16 * (1 - ((u - 7.87) / 0.75) ** 2), 5, 0.066, "#a87a3a"); f.box(7.2, 8.54, 2.55, 3.16, 0.075, "#46505a", { windows: "glass" }); f.box(7.72, 7.78, 2.5, 3.2, 0.09, "#a87a3a"); for (let u = 7.24; u < 8.5; u += 0.2) f.box(u, u + 0.03, 0.2, 2.44, 0.08, "#8f6630"); for (const u of [7.82, 8.02]) f.box(u - 0.07, u + 0.07, 0.9, 2.2, 0.1, "#4f5a61", { windows: "glass" }); f.hood(7.87, 1.86, 3.3, 0.2, DARK, { thick: 0.28, d: 0.06, teeth: "#a8685a", n: 8 }); f.box(7.0, 8.75, 0, 0.1, 0.4, "#a49f96");
  // The narrow part with a side door and its steps
  window(f, 21.05, 0.62, 5.0, 6.85, { cols: 1, shut: 0.72 }); f.box(20.72, 21.4, 4.3, 4.78, 0.05, STONE); f.box(20.82, 21.3, 4.38, 4.7, 0.075, BLANK); f.box(20.2, 22.4, 7.42, 7.68, 0.32, EDGE); f.box(20.8, 21.62, 0.9, 3.4, 0.03, "#5a2f22"); f.door(21.21, 0.74, 0.92, 2.8, "#74432c", { d: 0.05 }); f.box(21.05, 21.37, 1.9, 2.5, 0.09, "#3f3a36"); f.box(20.88, 21.54, 2.88, 3.34, 0.05, "#4a525a", { windows: "glass" }); f.hood(21.21, 1.1, 3.42, 0.16, DARK, { thick: 0.24, d: 0.06, teeth: "#a8685a", n: 6 });
  for (let i = 0; i < 4; i++) f.box(20.55, 22.15, i * 0.22, (i + 1) * 0.22, 1.4 - i * 0.28, "#9a958b"); f.box(22.05, 22.12, 0.9, 1.8, 0.3, "#b9bdbd", { back: 0.23 }); f.box(22.05, 22.12, 0.4, 1.4, 1.2, "#b9bdbd", { back: 1.13 }); f.box(22.05, 22.12, 1.4, 1.48, 1.2, "#b9bdbd", { back: 0.23 }); g.pipe(22.25, 0.1, 7.6, "#c9cbcb", 0.12);
  // The plain part of red brick
  for (const u of [23.3, 25.4, 27.52]) { g.box(u - 0.5, u + 0.5, 6.05, 7.25, 0.05, FRAME); g.box(u - 0.38, u + 0.38, 6.17, 7.13, 0.072, "#4c565d", { windows: "glass" }); g.box(u + 0.24, u + 0.3, 6.12, 7.2, 0.08, FRAME); g.box(u - 0.55, u + 0.55, 7.27, 7.52, 0.03, DARK); }
  for (const u of [23.42, 25.57, 27.67]) { g.box(u - 0.48, u + 0.48, 2.48, 4.1, 0.05, FRAME); g.box(u - 0.36, u + 0.36, 2.62, 3.98, 0.072, "#4c565d", { windows: "glass" }); g.box(u - 0.55, u + 0.55, 4.12, 4.38, 0.03, DARK); g.box(u - 0.4, u + 0.4, 0.72, 1.28, 0.05, FRAME); g.box(u - 0.32, u + 0.32, 0.8, 1.2, 0.072, "#4c565d", { windows: "glass" }); }

  // Sides and back, which are estimated
  const plain = { cols: 2, bar: 0.3, frame: FRAME, sill: true, sillColor: STONE }, e = wall([-0.45, 12.6], [-0.02, 1.1]), k = wall([WEST, 13.3], [22.2, 13.3]), s = wall([22.2, 12.6], [-0.45, 12.6]), h = wall([2.54, 13], [1.97, 31.1]), o = wall([1.97, 31.1], [11.46, 31.2]); for (const z of [1.3, 5]) { for (const u of [2.2, 5.6, 9]) e.win(u, 1, z, z + 1.8, plain); for (const u of [1.3, 3.6, 5.4]) k.win(u, 1, z, z + 1.5, plain); } for (const u of [7.4, 10.4, 13.4, 16.4, 19.6]) s.win(u, 1, 5, 6.8, plain); for (let u = 2; u < 17; u += 3) h.win(u, 1.8, 1, 2.4, { cols: 3 }); for (const u of [2, 4.8, 7.6]) o.win(u, 1.6, 1, 2.4, { cols: 2 });
  return {
    id: "w1443889399", zero: 87.42, name: "Ökumenisches Pfarrbüro", shapeSources: [...sources(1443889399, "Carl-Haver-Platz 7, 1, Oelde, Landkreis Warendorf.jpg"), MESH],
    notes: `${REST} The front follows the photo, where trees hide the left end and half of the gable, which is drawn like its other half. The part of red brick on the right is missing from the outline on the map, so it reaches beyond it. The sides and the back are estimated.`, sections: b.out,
  };
}

/** Herrenstraße 9: a long plastered house with white window frames, arches of plaster and half hips, and low wings around a small court beside it. */
export function herrenstrasse_9() {
  const b = house(440881.147, 5741974.748, -172.97), { add, block, facet, plane, saddle, wall, pane, chimney } = b, W = 18.5, D = 10.3, WALL = "#a4958b", TRIM = "#ebeae7", LEDGE = "#d9d7d2", TILE = "#54575a", OLD = "#65625f", FOOT = "#7d7973", DARK = "#4a4340", FLAT = "#b9bcbb", PLAIN = { cols: 2, bar: 0.3, frame: "#f2f2ef" };
  add([[0, 0], [W, 0], [18.6, 10.27], [0, 10.4]], 0, 9.28, WALL); const M = saddle({ x0: 0, x1: 18.57, front: [-0.6, 9.5], back: [10.75, 9.45], top: [4.95, 13.7], hipL: { z: 12.5, x: 1.9 }, hipR: { z: 12.5, x: 16.7 }, wall: WALL, tile: TILE }); block(1.9, 16.7, 4.85, 5.05, 13.63, 13.77, "#46494c");
  for (const [x, y] of [[5.8, 0.55], [12.5, 0.55], [12.6, 2.6]]) pane(x - 0.28, x + 0.28, y - 0.36, y + 0.36, ([, v]) => M.F(v)); for (const x of [3.6, 11.1]) pane(x - 0.4, x + 0.4, 9, 10, ([, v]) => M.B(v)); chimney(13.3, 4.3, 0.62, 0.62, 12.6, 14.8, "#6d5349", "#5d4a43"); add(b.ring(16.9, 0.9, 0.09, 6), 10.5, 11.2, "#3e4042"); add(b.ring(9.5, 6.9, 0.16, 8), 12, 12.7, "#9da2a5");

  // Low wings around a flat court, a staircase against the house, and two flat parts at the back
  add([[-14.37, 0.01], [0.01, -0.53], [0, 4.3], [-10, 4.3], [-10, 7.4], [-8.4, 7.4], [-8.36, 12.42], [-14.62, 12.41]], 0, 4.25, WALL); add([[-10, 4.3], [0, 3.4], [0, 12.4], [-0.99, 12.45], [-0.99, 13.2], [-4.58, 13.3], [-4.47, 11.94], [-8.4, 11.87]], 0, 4.4, WALL, { roofColor: FLAT }); add([[0, 10.4], [4.6, 10.5], [4.64, 12.22], [0, 12.4]], 0, 4.4, WALL, { roofColor: FLAT }); add([[12.5, 10.3], [18.44, 10.29], [18.44, 13.6], [12.6, 13.77]], 0, 4.5, WALL, { roofColor: FLAT });
  for (const [p, q, z] of [[[4.64, 12.22], [0, 12.4], 4.4], [[18.44, 13.6], [12.6, 13.77], 4.5], [[-0.99, 13.2], [-4.58, 13.3], 4.4], [[-4.47, 11.94], [-8.36, 11.87], 4.4]]) { const r = wall(p, q); r.box(-0.05, r.long + 0.05, z - 0.1, z + 0.14, 0.08, DARK, { back: -0.16 }); }
  block(-1.3, 0, 1.7, 10.2, 4.3, 7.4, WALL); plane([[-1.45, 1.6], [0, 1.6], [0, 10.3], [-1.45, 10.3]], 7.3, ([x]) => 7.65 + (x + 1.45) * 0.45, WALL, OLD);
  const A = [-11.4, 2, 6.35], C = [-11.4, 9, 6.35]; facet([[-14.85, -0.6, 4.35], [-5.9, -0.95, 4.35], [-5.9, 2, 6.35], A], 4.15, WALL, OLD); facet([[-14.95, 12.6, 4.3], [-14.85, -0.6, 4.3], A, C], 4.15, WALL, OLD); facet([[-8.2, 12.6, 4.3], [-14.95, 12.6, 4.3], C, [-8.2, 9, 6.35]], 4.15, WALL, OLD); facet([A, [-9.7, 3.7, 4.95], [-9.7, 7.3, 4.95], C], 4.2, WALL, OLD); facet([A, [-5.9, 2, 6.35], [-5.9, 4.1, 4.6], [-9.7, 4.1, 4.6]], 4.2, WALL, OLD); facet([C, [-9.7, 7.3, 4.95], [-8.2, 7.3, 4.95], [-8.2, 9, 6.35]], 4.2, WALL, OLD);
  saddle({ x0: -5.95, x1: 0, front: [-0.95, 4.95], back: [4.3, 4.75], top: [2.2, 6.45], wall: WALL, tile: OLD }); block(-5.75, 0, -0.45, 0, 4.2, 4.9, WALL);

  const f = wall([0, 0], [W, 0]), g = wall([W, 0], [18.6, 10.27]), e = wall([-14.37, 0.01], [0.01, -0.53]);
  // The front under a white eaves board, and white boards along the edge of the gable
  f.box(-0.2, 18.8, 9.08, 9.42, 0.56, TRIM); b.gutter(-0.3, 18.85, -0.6, 9.52, DARK); f.box(0, W, 0, 0.34, 0.04, FOOT); g.box(0, D, 0, 0.34, 0.04, FOOT); for (let u = 0.35; u < W; u += 0.62) f.box(u, u + 0.03, 0.02, 0.32, 0.05, "#66625c"); f.rows(0, W, 0, 0.34, 0.17, "#66625c", { d: 0.05, high: 0.025 });
  const gable = [[-0.62, 9.42], [(12.5 - 9.5) * 1.321 - 0.6, 12.42]], end = [[6.6, 12.42], [10.8, 9.38]]; g.verge(gable, 0.34, TRIM, TILE, { thick: 0.34, step: 0.09 }); g.verge(end, 0.34, TRIM, TILE, { thick: 0.34, step: 0.09 }); g.box(gable[1][0], end[0][0], 12.1, 12.46, 0.34, TRIM);
  /** A round band of plaster: a white arch with the wall's color on top of it, a little smaller. */
  const round = (w, u, wide, z, high, thick) => { for (const [k, t, d, c] of [[0, 0, 0.06, TRIM], [thick, thick, 0.075, WALL]]) { const h = wide / 2 - k; w.under(u - h, u + h, z, (x) => z + (high - t) * Math.sqrt(max(0, 1 - ((x - u) / h) ** 2)), 10, d, c); } };
  /** A window in a wide white frame. The upper ones have a cornice, the lower ones often an arch of plaster above them. */
  const window = (w, u, up, arch = !up) => {
    const z = up ? 5.32 : 1.45; for (const s of [-1, 1]) w.box(u + s * 0.65 - 0.13, u + s * 0.65 + 0.13, z - 0.14, z + 1.95, 0.09, TRIM); w.box(u - 0.78, u + 0.78, z + 1.95, z + 2.22, 0.09, TRIM); w.win(u, 1.04, z, z + 1.95, { cols: 2, rows: 2, bar: 0.36, frame: "#f4f4f2", t: 0.07, d: 0.03, pane: "#4b555c" }); w.box(u - 0.84, u + 0.84, z - 0.27, z - 0.13, 0.18, LEDGE);
    if (up) { w.box(u - 0.8, u + 0.8, z + 2.22, z + 2.44, 0.12, TRIM); w.box(u - 0.9, u + 0.9, z + 2.44, z + 2.56, 0.24, LEDGE); }
    if (arch) { round(w, u, 1.76, 3.86, 0.78, 0.1); for (const s of [-1, 1]) w.box(u + s * 0.88 - 0.1, u + s * 0.88 + 0.1, 3.74, 3.92, 0.1, TRIM); }
  };
  const axes = [1.45, 3.92, 6.28, 8.75, 11.25, 13.8, 16.35]; axes.forEach((u, i) => { window(f, u, true); if (i !== 4) window(f, u, false); }); for (const [i, u] of [1.87, 5.38, 8.8].entries()) { window(g, u, true); window(g, u, false, i === 1); }
  for (const u of [4.42, 6.1]) { g.box(u - 0.58, u + 0.58, 9.12, 10.85, 0.08, TRIM); g.win(u, 0.8, 9.2, 10.65, { cols: 2, bar: 0.34, frame: "#f4f4f2", d: 0.092 }); g.box(u - 0.66, u + 0.66, 9, 9.12, 0.16, LEDGE); }
  // The entrance: a double door in a white frame, with a round plaque in the arch, a landing with a railing, and a ramp
  f.box(10.2, 12.3, 0.2, 3.76, 0.09, TRIM); f.box(10.12, 12.38, 3.64, 3.8, 0.16, LEDGE); f.box(10.62, 12.04, 0.3, 3.5, 0.105, "#dcdbd7"); f.box(10.7, 11.96, 2.76, 3.42, 0.125, "#4b525a", { windows: "glass" }); for (const s of [0, 1]) { const u = 10.7 + s * 0.64; f.box(u, u + 0.62, 0.32, 2.7, 0.125, "#f1f1ee"); for (const k of [0, 1]) for (let i = 0; i < 3; i++) f.box(u + 0.1 + k * 0.23, u + 0.29 + k * 0.23, 1.42 + i * 0.36, 1.74 + i * 0.36, 0.145, "#4b555c", { windows: "glass" }); f.box(u + 0.1, u + 0.52, 0.5, 1.2, 0.14, "#deddd8"); }
  round(f, 11.25, 2.24, 3.95, 1.05, 0.13); for (const s of [-1, 1]) f.box(11.25 + s * 1.12 - 0.12, 11.25 + s * 1.12 + 0.12, 3.84, 4.02, 0.12, TRIM); f.box(11.13, 11.37, 4.9, 5.16, 0.14, TRIM); f.disc(11.25, 4.36, 0.36, 0.09, "#ecebe6", { n: 8 }); f.disc(11.25, 4.36, 0.25, 0.106, "#3d3a3a", { n: 8 }); f.box(12.5, 13.02, 1.72, 2.36, 0.12, "#c9ced2");
  const STEP = "#8a867e", BAR = "#3d3b3a", rod = (u, z0, z1) => f.box(u - 0.02, u + 0.02, z0, z1, 1.5, BAR, { back: 1.44 }), rail = (u0, z0, u1, z1) => f.bar(u0, z0, u1, z1, 0.06, 1.51, BAR, { step: 0.3, back: 1.43 }); f.box(8.3, 12.6, 0, 0.3, 1.55, STEP); f.lean(12.6, 16.2, 0, 0.3, 0.04, 1.55, STEP); f.box(7.95, 8.3, 0, 0.2, 1.55, STEP); f.box(7.6, 7.95, 0, 0.1, 1.55, STEP);
  rail(7.3, 0.7, 8.3, 1.24); rail(8.3, 1.24, 10.9, 1.24); rail(12.2, 1.22, 16.1, 0.94); for (let u = 8.3; u < 11; u += 0.32) rod(u, 0.3, 1.24); for (const [u, z] of [[7.35, 0.72], [7.85, 1], [12.25, 1.22], [13.55, 1.12], [14.85, 1.03], [16.05, 0.94]]) rod(u, 0, z); f.pipe(18.35, 0.1, 9.1, "#4f403a", 0.12); f.pipe(0.12, 0.1, 9.1, "#4f403a", 0.12);

  // The low wing: narrow windows in pairs, then wide ones between flat pillars under a frieze
  e.box(0, 14.39, 0, 0.3, 0.05, FOOT); for (const u of [2.4, 3.74, 5.52, 6.88]) { e.box(u - 0.56, u + 0.56, 1.2, 3.34, 0.05, TRIM); e.win(u, 0.84, 1.32, 3.22, { cols: 1, d: 0.062, shut: 0.55, shutter: "#8f8b86", frame: "#e6e5e1" }); } for (const [u0, u1] of [[1.78, 4.36], [4.9, 7.5]]) e.box(u0, u1, 1.08, 1.2, 0.14, LEDGE);
  e.box(8.7, 14.39, 1.1, 1.24, 0.15, LEDGE); for (const [u0, u1] of [[8.8, 9.22], [11.05, 11.4], [13.1, 13.5]]) { e.box(u0, u1, 1.24, 3.2, 0.1, TRIM); e.box(u0 - 0.05, u1 + 0.05, 3.2, 3.36, 0.14, TRIM); } for (const [u, w] of [[10.14, 1.6], [12.25, 1.5], [13.94, 0.8]]) e.win(u, w, 1.26, 3.2, { cols: w > 1 ? 3 : 1, d: 0.04, shut: 0.4, shutter: "#8f8b86", frame: "#e6e5e1" });
  e.box(8.66, 14.39, 3.88, 3.99, 0.42, LEDGE, { back: -0.05 }); e.box(8.7, 14.39, 3.99, 4.5, 0.36, TRIM, { back: -0.05 }); for (let u = 9.15; u < 14.3; u += 0.47) e.box(u, u + 0.08, 4.02, 4.46, 0.375, "#8e8078"); e.box(8.66, 14.39, 4.5, 4.62, 0.44, LEDGE, { back: -0.05 }); e.box(-0.4, 8.66, 4.22, 4.34, 0.72, "#5b5552", { back: 0.6 }); e.box(8.5, 14.39, 4.84, 4.95, 0.5, "#5b5552", { back: 0.4 });

  // Backs and the other gable, which are estimated
  const h = wall([18.6, 10.27], [0, 10.4]), k = wall([18.44, 13.6], [12.6, 13.77]), l = wall([-1.3, 10.2], [-1.3, 1.7]), t = wall([0, 10.4], [0, 0]), v = wall([-14.62, 12.41], [-14.37, 0.01]), s = wall([-8.36, 12.42], [-14.62, 12.41]), more = { ...PLAIN, sill: true, sillColor: LEDGE }; for (const u of [1.5, 4.3, 7.2, 10.2, 13.1, 16]) h.win(u, 1.05, 5.4, 7.3, more); for (const u of [7.6, 9.6, 11.6]) h.win(u, 1.05, 1.5, 3.4, more); for (const u of [1.6, 4.2]) k.win(u, 1.4, 1.2, 3, more);
  wall([18.44, 10.29], [18.44, 13.6]).shop(0.5, 2.9, 0.4, 3.2, { n: 2 }); l.win(4.2, 1, 5.2, 6.8, more); for (const u of [4.6, 6.4]) t.win(u, 0.8, 9.2, 10.65, more); for (const u of [2, 4.8, 7.6, 10.2]) v.win(u, 1.1, 1.4, 3.1, more); for (const u of [1.6, 4.6]) s.win(u, 1.2, 1.4, 3.1, more);
  return {
    id: "w346627681", zero: 89.06, name: "Herrenstraße 9", shapeSources: [...sources(346627681, "Herrenstraße 9, 1, Oelde, Landkreis Warendorf.jpg"), MESH],
    notes: `${REST} The front, the gable at the corner and the low wing follow the photo. The plaque over the door stays plain. The backs and the other gable are estimated.`, sections: b.out,
  };
}

/** Lange Straße 45: a large shop with a white front along the street, a corner of purple brick with tall windows, and flat roofs behind them. */
export function lange_strasse_45() {
  const b = house(441025.677, 5741754.1, -80.69), t = house(441032.373, 5741713.244, 5.89), { add, wall } = b, PLASTER = "#e9e8e4", BRICK = "#7a625b", DARK = "#6a524c", MORTAR = "#8f7c74", FRAME = "#4b4f52", COPING = "#8a908e", MEMBRANE = "#dbdad4", GRAVEL = "#a08d7c", GLASS = "#65727a", LEDGE = "#c9c9c5", TOWER = "#62504a";
  // The tall part to the north, the hall behind the street front, and the parapets around their roofs
  const north = [[-21.69, 1.9], [0, 0], [0.7, 0.5], [15.11, 32.65], [7.45, 36.58], [-1.34, 40.82]]; add(north, 0, 10.5, PLASTER, { roofColor: MEMBRANE });
  add([[0.7, 0.5], [22.4, 0.5], [23.6, 5.4], [41.75, 4.5], [42.36, 14.6], [42.49, 18.28], [43.9, 20.83], [42.99, 29.08], [29.32, 35.69], [25.28, 27.45], [15.11, 32.65]].map(([x, y]) => (x > 41 ? [x - 1.32, y] : [x, y])), 0, 5.4, PLASTER, { roofColor: MEMBRANE });
  const edge = (p, q, z0, z1, c, more = {}) => { const w = wall(p, q); w.box(0, w.long, z0, z1, 0.03, c, { back: -0.32, ...more }); w.box(-0.03, w.long + 0.03, z1, z1 + 0.1, 0.07, COPING, { back: -0.36 }); return w; };
  const f = edge([-21.69, 1.9], [0, 0], 10.4, 11.6, PLASTER), k = edge([-1.34, 40.82], [-21.69, 1.9], 10.4, 11.6, PLASTER); edge([0.7, 0.5], [15.11, 32.65], 10.4, 11.6, PLASTER); edge([15.11, 32.65], [-1.34, 40.82], 10.4, 11.6, PLASTER); edge([42.99 - 1.32, 29.08], [29.32, 35.69], 5.3, 6, PLASTER);
  add([[4, 5.3], [17, 32.2], [21, 30.2], [10.3, 9.8]], 5.38, 5.44, GRAVEL); add([[4, 5.3], [10.3, 9.8], [37.9, 9.8], [37.7, 5.4]], 5.38, 5.45, GRAVEL); for (const [x, y, w, z0, z1, c] of [[-1.4, 28.3, 2.2, 10.45, 11, "#eceff0"], [5.1, 25, 2.2, 10.45, 11, "#eceff0"], [-9.9, 4, 0.7, 10.45, 11.1, "#8f9494"], [33.2, 21.4, 1.1, 5.35, 6.3, "#a5aaaa"]]) b.block(x - w / 2, x + w / 2, y - w / 2, y + w / 2, z0, z1, c); b.block(12.6, 13.8, 11, 13.6, 5.4, 6.3, "#c9cdcd"); b.block(20.8, 22, 27.6, 31, 5.4, 6.3, "#c9cdcd"); for (let y = 11.7; y < 13.6; y += 1.2) add(b.ring(13.2, y, 0.42, 8), 6.3, 6.36, "#5d6263"); for (let y = 28.2; y < 31; y += 1.1) add(b.ring(21.4, y, 0.42, 8), 6.3, 6.36, "#5d6263");
  b.block(4, 19.6, 1.2, 2.6, 5.4, 6.7, "#a9adad");

  // The front to the street: a corner of dark brick and glass, then white plaster with blank signs
  const at = (x) => (x + 21.69) * (f.long / 21.69); f.box(0, at(-13.5), 0, 11.6, 0.05, TOWER); f.box(at(-21.4), at(-17.6), 4.3, 9.7, 0.08, FRAME); for (let i = 0; i < 4; i++) for (const [z0, z1] of [[4.42, 6.95], [7.05, 9.58]]) f.box(at(-21.3 + i * 0.93), at(-20.45 + i * 0.93), z0, z1, 0.1, GLASS, { windows: "glass" });
  const street = wall([0, 0], [22.4, 0]); b.block(0, 22.4, 0, 0.55, 0, 11, PLASTER); street.box(0, 22.44, 11, 11.1, 0.04, COPING, { back: -0.6 });
  /** Two leaves of glass in a dark frame, set back a little in the white wall. */
  const glass = (w, u0, u1, z0, z1, { cols = 2, bar = 0, sill = true, d = 0.02 } = {}) => { w.box(u0, u1, z0, z1, d, FRAME); const p = (u1 - u0 - 0.07) / cols, cuts = bar ? [[z0 + 0.07, bar - 0.035], [bar + 0.035, z1 - 0.07]] : [[z0 + 0.07, z1 - 0.07]]; for (let i = 0; i < cols; i++) for (const [a, c] of cuts) w.box(u0 + 0.07 + i * p, u0 + (i + 1) * p, a, c, d + 0.022, GLASS, { windows: "glass" }); if (sill) w.box(u0 - 0.05, u1 + 0.05, z0 - 0.07, z0, d + 0.1, LEDGE); };
  for (const [w, o, list, low] of [[f, at, [[-11.85, -10.75], [-8.6, -7.45]], 6.8], [f, at, [[-3.8, -2]], 6.1], [street, (x) => x, [[0.2, 2], [6.6, 8.3], [10.1, 11.9], [15.4, 17.2], [18.8, 20.6]], 5.9]]) for (const [a, c] of list) glass(w, o(a), o(c), low, low + (low > 6.5 ? 3 : 2.3));
  for (const [w, o, list] of [[f, at, [[-21, -18.2], [-17.4, -14.2], [-12.4, -10.2], [-9.4, -7], [-4.4, -1.6]]], [street, (x) => x, [[0.1, 2.6], [5.4, 8.5], [9.2, 12.2], [14.6, 17.5], [18, 20.9]]]]) for (const [a, c] of list) glass(w, o(a), o(c), 0.05, 3.1, { bar: 2.35, sill: false, d: w === f && a < -14 ? 0.07 : 0.02 });
  for (const [w, u0, u1] of [[street, 5.1, 12.1], [f, at(-5.6), at(-0.2)]]) { w.box(u0, u1, 3.36, 4.16, 0.22, "#d4d6d6"); w.box(u0, u1, 3.32, 3.36, 0.24, COPING); w.box(u0, u1, 4.16, 4.2, 0.24, COPING); } for (const u of [4.2, 13.9]) street.box(u - 0.02, u + 0.02, 0, 11, 0.012, "#c4c3bf"); f.box(at(-6.25), at(-6.2), 0, 11.5, 0.05, "#c4c3bf"); for (const u of [3.4, 4.9, 13.2, 14.2]) street.box(u - 0.1, u + 0.1, 2.0, 2.2, 0.2, "#6f7476");

  // The corner of brick, with parapet, tall windows and a recessed entrance
  const S = [[22.4, 0], [40.1, 0], [41.6, 3.55], [41.66, 4.5], [40.6, 5.1], [23.6, 5.8]], base = (z0, z1, list, more) => add(list, z0, z1, BRICK, more); base(2.42, 8.2, S, { roofColor: MEMBRANE }); base(0, 2.45, [[33.6, 0], ...S.slice(1), [23.6, 5.8], [22.4, 1.5], [33.6, 1.5]]); base(0, 2.45, [[22.4, 0], [22.8, 0], [22.8, 1.6], [22.4, 1.6]]);
  const g = wall([22.4, 0], [40.1, 0]), c = wall([40.1, 0], [41.6, 3.55]), h = t.wall([3.45, 0], [18.3, 0]), U = (x) => x - 22.4, V = (u) => u - 3.45, tall = [[g, 0, g.long], [c, 0, c.long]];
  for (const [w, u0, u1] of tall) { w.box(u0, u1, 8.1, 8.36, 0.02, BRICK, { back: -0.35 }); w.box(u0 - 0.04, u1 + 0.04, 8.36, 8.56, 0.07, COPING, { back: -0.42 }); } for (const [p, q] of [[[41.75, 4.5], [23.6, 5.8]], [[23.6, 5.8], [22.4, 0]]]) { const w = wall(p, q); w.box(0, w.long, 8.1, 8.36, 0.02, BRICK, { back: -0.3 }); w.box(-0.04, w.long + 0.04, 8.36, 8.56, 0.06, COPING, { back: -0.36 }); }
  // Rows of bricks between the openings, and upright ones over them
  const courses = (w, u0, u1, z0, z1, d = 0.012) => { for (let z = z0 + 0.25; z < z1 - 0.05; z += 0.5) w.box(u0, u1, z, z + 0.03, d, MORTAR); }, lintel = (w, u0, u1, z, high = 0.4, d = 0.03) => { w.box(u0, u1, z, z + high, d, DARK); for (let u = u0 + 0.24; u < u1 - 0.1; u += 0.3) w.box(u, u + 0.03, z + 0.02, z + high - 0.02, d + 0.012, MORTAR); };
  courses(g, 0, U(40.1), 7.9, 8.3); courses(g, U(33.7), U(37.2), 0, 7.8); courses(g, U(37.2), U(40.1), 5, 7.8); courses(g, 0, U(33.6), 2.8, 3.2); for (const [a, e] of [[22.4, 23], [25.7, 27.2], [29.8, 31.2]]) courses(g, U(a), U(e), 3.2, 7.8); courses(c, 0, c.long, 5, 8.3); courses(c, 0, 0.3, 0, 5);
  for (const [a, e] of [[23.1, 25.6], [27.3, 29.7], [31.35, 33.6]]) { glass(g, U(a), U(e), 3.25, 7.7, { bar: 6.25 }); g.box(U(a) + 0.05, U(e) - 0.05, 4.72, 4.8, 0.05, FRAME); lintel(g, U(a) - 0.1, U(e) + 0.1, 7.7, 0.24); }
  glass(g, U(37.3), U(39.55), 0.42, 4.55, { bar: 2.75 }); lintel(g, U(37.2), U(39.65), 4.57); glass(c, 0.36, 3.6, 0.42, 4.55, { bar: 2.75 }); lintel(c, 0.26, 3.74, 4.57);
  const inner = wall([22.8, 1.5], [33.6, 1.5]); inner.box(0, 10.8, 0, 2.42, 0, "#4f4440"); glass(inner, 0.6, 4.6, 0.05, 2.3, { cols: 3, sill: false }); glass(inner, 7.4, 9.6, 0.05, 2.3, { cols: 2, sill: false }); inner.box(9.9, 10.5, 0.6, 1.4, 0.1, "#a5342c"); lintel(g, U(22.8), U(33.6), 2.42, 0.36);
  // Around the corner: a window, a pier, and a yard door under a long beam of brick
  t.block(3.3, 18.3, 0, 0.36, 4.6, 6, BRICK); t.block(3.3, 7.52, 0, 1.3, 0, 4.6, BRICK); h.box(V(3.4), V(18.34), 6, 6.12, 0.06, COPING, { back: -0.42 }); h.box(-0.14, V(4.02), 5.9, 8.36, 0.02, BRICK, { back: -0.9 }); h.box(-0.18, V(4.08), 8.36, 8.56, 0.07, COPING, { back: -0.95 }); courses(h, 0, V(18.3), 5.1, 6); courses(h, V(6.3), V(7.5), 0, 4.6); courses(h, 0, V(3.8), 0, 4.6); lintel(h, V(3.8), V(18.3), 4.6, 0.38);
  glass(h, V(3.85), V(6.25), 0.42, 4.55, { bar: 2.75 }); h.box(V(7.1), V(7.5), 3.7, 3.9, 0.3, "#c9cccb"); t.block(18.3, 18.55, 0, 1.3, 0, 6, BRICK); t.block(7.5, 18.3, 0.3, 1.2, 4.5, 4.62, "#d8d7d2"); const r = t.wall([7.5, 1.2], [18.3, 1.2]); r.box(0, 10.8, 0, 4.6, 0, PLASTER); r.box(0, 10.8, 0, 0.25, 0.02, "#b9b9b5"); for (const [a, e] of [[1.38, 2.1], [3.26, 5]]) { r.box(a, e, 0.05, 2.28, 0.04, "#53585b"); r.box(e - 0.16, e - 0.1, 1.05, 1.2, 0.09, "#b9bdbd"); r.box(a - 0.1, e + 0.25, 2.55, 2.62, 0.14, "#9da2a2"); }

  // The side to the square in the north, and the ends, which are estimated
  const n = (y) => (40.82 - y) * (k.long / 38.92); k.box(n(8.9), k.long, 0, 11.6, 0.05, TOWER); k.box(n(8.5), n(2.3), 6, 9, 0.08, FRAME); for (let i = 0; i < 5; i++) k.box(n(8.4) + i * 1.36, n(8.4) + i * 1.36 + 1.28, 6.1, 8.9, 0.1, GLASS, { windows: "glass" }); for (const y of [38, 31.4, 25.8, 12.4]) glass(k, n(y + 1.15), n(y - 1.15), 4.95, 8.7, { bar: 7.7 });
  for (const [a, e] of [[2.4, 8.2], [10, 15.6], [17.2, 22.4], [24, 28]]) { glass(k, n(e), n(a), 0.05, 3.4, { cols: 4, bar: 2.6, sill: false, d: a < 9 ? 0.07 : 0.02 }); k.box(n(e) - 0.2, n(a) + 0.2, 4.1, 4.18, 1.2, "#aeb9bd"); for (let u = n(e); u <= n(a) + 0.1; u += (n(a) - n(e)) / 4) k.box(u - 0.03, u + 0.03, 4.02, 4.1, 1.2, FRAME); }
  return {
    id: "w307929223", zero: 89.54, name: "Lange Straße 45", shapeSources: [...sources(307929223, "Lange Straße 45, 1, Oelde, Landkreis Warendorf.jpg"), MESH],
    notes: `No published height was found, so none is given as a fact. The corner of brick and the white front follow the photo, with blank signs. The state's 3D model LoD2 still shows older houses here, so the tall northern part and its sides follow the state's 3D mesh of June 2024 (Geobasis NRW), and the flat roofs an aerial photo of 2024. The inside of the entrance and the ground floor in the north are estimated.`, sections: [...b.out, ...t.out],
  };
}
