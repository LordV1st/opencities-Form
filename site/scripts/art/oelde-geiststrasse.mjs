// Five houses where Geiststraße leaves Oelde's market: the coffee house, a timber house, a long white inn, a brick gable and the small timber inn Raemmelken.
import { rect } from "./oelde-tools.mjs";
import { HEIGHTS, house, sources } from "./oelde-altstadt.mjs";

/** The height of a flat roof through three corners, at any spot. */
const lay = ([x0, y0, z0], [x1, y1, z1], [x2, y2, z2]) => { const e = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0), gx = ((z1 - z0) * (y2 - y0) - (z2 - z0) * (y1 - y0)) / e, gy = ((z2 - z0) * (x1 - x0) - (z1 - z0) * (x2 - x0)) / e, up = ([x, y]) => z0 + (x - x0) * gx + (y - y0) * gy; up.x = (y, z) => x0 + (z - z0 - (y - y0) * gy) / gx; return up; };

/** Geiststraße 1: beige plaster with white Jugendstil bands, gilded lions on the corners and a tall hip roof. */
export function geiststrasse_1() {
  const b = house(441008.282, 5741778.931, 100.55), { block, add, facet, plane, pane, chimney, wall } = b;
  const BEIGE = "#dcc296", WHITE = "#ebe7db", LINE = "#d5cfbf", GOLD = "#c99a2e", GREEN = "#7d8478", TILE = "#45494d", FRAME = "#6f766d", W = 18.17, OUT = [[0, 0], [W, 0], [17.22, 16.53], [-1.03, 13.97]], EAVES = 8.65;
  add(OUT, 0, EAVES, BEIGE);
  const over = [[-0.35, -0.35], [W + 0.35, -0.35], [17.6, 16.95], [-1.4, 14.3]].map((p) => [...p, EAVES]), R0 = [4.0, 7.3, 15.7], R1 = [13.0, 8.2, 15.7];
  facet([over[0], over[1], R1, R0], EAVES - 0.12, "#5d6163", TILE); facet([over[1], over[2], R1], EAVES - 0.12, "#5d6163", TILE); facet([over[2], over[3], R0, R1], EAVES - 0.12, "#5d6163", TILE); facet([over[3], over[0], R0], EAVES - 0.12, "#5d6163", TILE);
  const front = lay(over[0], over[1], R0), right = lay(over[1], over[2], R1), back = lay(over[2], over[3], R0), left = lay(over[3], over[0], R0);
  pane(3.5, 4.05, 1.35, 2.0, front); pane(12.4, 13.0, 1.7, 2.35, front); pane(16.55, 17.0, 6.1, 6.7, right); pane(16.4, 16.85, 10.2, 10.8, right); pane(7.6, 8.25, 13.0, 13.6, back); pane(0.6, 1.1, 3.1, 3.7, left);
  chimney(11.5, 5.1, 0.7, 0.7, 13.0, 15.5, "#5c6166"); chimney(4.6, 8.9, 0.65, 0.65, 14.0, 16.3, "#5c6166"); chimney(10.6, 9.8, 0.75, 0.75, 13.7, 16.2, "#5c6166");
  block(9.0, 10.75, 1.5, 4.2, 9.6, 11.55, "#6a6f70", { roof: "slope", rise: 0.15, toward: [0, -1], roofColor: "#7c8082" }); wall([9.0, 1.5], [10.75, 1.5]).win(0.87, 1.4, 10.2, 11.25, { cols: 2 });
  // The gabled bay in the west
  block(-1.25, 1.6, 6.15, 8.65, 0, 9.7, WHITE); for (const s of [-1, 1]) plane(s < 0 ? rect(-1.45, 2.4, 5.95, 7.4) : rect(-1.45, 2.4, 7.4, 8.85), 9.5, ([, y]) => 11.25 - Math.abs(y - 7.4) * 1.05, WHITE, TILE); { const g = wall([-1.25, 8.65], [-1.25, 6.15]); for (const z of [1.2, 5.7, 8.6]) g.win(1.25, 1.1, z, z + 1.6, { bar: 0.3 }); }

  const O = { frame: FRAME, pane: "#3d464d", bar: 0.32, sur: WHITE, st: 0.28, sd: 0.1, top: 0.12, d: 0.02, t: 0.07 };
  /** The upper floor: windows under a carved band, with small white squares between them. */
  const upper = (f, us) => {
    const L = f.long;
    f.box(0, L, 0, 0.72, 0.06, "#cbb084"); f.box(0, L, 5.02, 5.42, 0.06, WHITE); f.box(-0.03, L + 0.03, 5.38, 5.45, 0.11, LINE); f.box(0, L, 7.72, 8.12, 0.07, WHITE);
    f.box(-0.08, L + 0.08, 8.12, 8.3, 0.14, WHITE); f.box(-0.16, L + 0.16, 8.3, 8.52, 0.24, LINE); f.box(-0.22, L + 0.22, 8.5, 8.66, 0.34, WHITE);
    for (const [i, u] of us.entries()) {
      f.win(u, 1.0, 5.72, 7.66, O); f.box(u - 0.83, u + 0.83, 5.45, 5.72, 0.1, WHITE); for (const s of [-1, 1]) f.box(u + s * 0.72 - 0.14, u + s * 0.72 + 0.14, 5.72, 6.25, 0.125, WHITE);
      f.disc(u, 7.93, 0.19, 0.14, LINE, 6);
      if (i) { const m = (u + us[i - 1]) / 2; for (const [a, z] of [[-0.16, 7.3], [0.16, 7.3], [0, 7.52]]) f.box(m + a - 0.1, m + a + 0.1, z - 0.1, z + 0.1, 0.05, WHITE); }
    }
  };
  const lion = (f, u0, u1) => { f.box(u0, u1, 7.02, 7.66, 0.17, GOLD); f.box(u0, u1, 7.36, 7.52, 0.21, "#dcb04a"); for (let i = 0; i < 3; i++) f.box(u0 + ((i + 0.15) * (u1 - u0)) / 3, u0 + ((i + 0.75) * (u1 - u0)) / 3, 7.6, 7.78 - (i % 2) * 0.06, 0.19, "#dcb04a"); for (let i = 0; i < 5; i++) f.box(u0 + ((i + 0.25) * (u1 - u0)) / 5, u0 + ((i + 0.65) * (u1 - u0)) / 5, 6.72 - (i % 2) * 0.14, 7.05, 0.15, GOLD); };
  const show = (f, u0, u1) => { f.box(u0 - 0.1, u1 + 0.1, 0.72, 0.86, 0.12, GREEN); f.shop(u0, u1, 0.86, 3.42, { frame: GREEN, d: 0.05, t: 0.09 }); f.box(u0, u1, 3.42, 3.98, 0.12, GREEN); for (let u = u0 + 0.1; u < u1 - 0.05; u += 0.32) f.box(u, u + 0.08, 3.44, 3.96, 0.14, "#90968b"); };

  const f = wall([0, 0], [W, 0]);
  upper(f, [2.0, 4.35, 6.75, 9.15, 11.75, 14.1, 16.5]);
  for (const u of [2.0, 4.35, 6.75, 11.75]) { f.win(u, 0.98, 1.72, 4.0, { ...O, top: 0.24 }); f.box(u - 0.8, u + 0.8, 1.42, 1.72, 0.1, WHITE); f.box(u - 0.35, u + 0.35, 0.08, 0.36, 0.08, "#5a5b58"); }
  f.box(8.95, 9.35, 0.72, 4.15, 0.12, WHITE); f.box(10.35, 10.75, 0.72, 4.15, 0.12, WHITE); f.box(8.95, 10.75, 3.95, 4.25, 0.15, WHITE); f.box(9.35, 10.35, 0.3, 3.95, 0.03, "#b7ab92"); f.door(9.85, 0.95, 0.5, 3.3, "#5c564b", { over: 0.6, pane: "#3d464d", d: 0.04 }); f.box(9.2, 10.5, 0, 0.5, 0.6, "#a39c8d");
  show(f, 14.25, 17.35); f.box(13.95, 17.65, 4.05, 4.17, 0.22, LINE);
  f.box(17.72, W + 0.06, 0.72, 7.72, 0.09, WHITE); f.box(0, 0.4, 0.72, 7.72, 0.09, WHITE); lion(f, 17.62, W + 0.17);

  const g = wall([W, 0], [17.22, 16.53]), L = g.long;
  upper(g, [2.4, 4.45, 6.45, 8.5, 10.6, 12.7, 14.75]);
  g.box(-0.06, 0.72, 0.72, 7.72, 0.09, WHITE); g.box(L - 0.5, L, 0.72, 7.72, 0.09, WHITE); lion(g, -0.17, 0.5); lion(g, L - 0.62, L);
  show(g, 1.35, 4.75); g.box(1.15, 4.95, 4.02, 4.1, 0.16, LINE);
  // The entrance with the name over it, between pilasters
  g.box(5.25, 11.75, 5.15, 5.38, 0.32, WHITE); g.box(5.15, 11.85, 5.36, 5.44, 0.4, LINE); g.box(5.35, 11.6, 4.42, 5.12, 0.07, BEIGE); g.box(5.35, 11.6, 4.28, 4.44, 0.16, LINE); g.box(5.35, 11.6, 3.95, 4.28, 0.11, WHITE);
  for (const u of [5.5, 11.2]) { g.box(u, u + 0.32, 0.72, 3.95, 0.13, WHITE); g.box(u - 0.06, u + 0.38, 3.7, 3.82, 0.2, LINE); }
  for (const u of [5.55, 6.15, 6.75, 9.85, 10.4, 10.95]) g.box(u, u + 0.4, 4.6, 4.98, 0.1, WHITE); g.letters("E.vom Kolke", 7.35, 4.62, 0.36, "#9a7a3a", { d: 0.1, wide: 0.44 });
  g.box(5.95, 7.15, 0.3, 3.95, 0.03, "#a99a7c"); g.door(6.45, 0.92, 0.45, 3.85, "#4e4a43", { over: 0.8, pane: "#3d464d", d: 0.04 }); g.box(5.85, 7.35, 0, 0.42, 0.7, "#a39c8d"); g.box(7.2, 7.95, 0.72, 3.95, 0.05, BEIGE);
  show(g, 8.35, 10.85);
  g.box(12.25, 15.2, 4.05, 4.2, 0.28, WHITE); g.box(12.4, 15.05, 3.55, 4.05, 0.14, WHITE); for (const u of [12.4, 14.7]) g.box(u, u + 0.35, 0.72, 3.55, 0.14, WHITE); show(g, 12.8, 14.65);
  for (const u of [3, 9.6, 13.7]) g.box(u - 0.35, u + 0.35, 0.08, 0.38, 0.08, "#5a5b58");
  // The two sides on the yard are plain
  for (const [k, us] of [[wall([17.22, 16.53], [-1.03, 13.97]), [2, 5, 8, 11, 14, 16.6]], [wall([-1.03, 13.97], [0, 0]), [1.7, 3.9, 10, 12.4]]]) { k.box(-0.1, k.long + 0.1, 8.3, 8.6, 0.2, WHITE); for (const u of us) for (const [z0, z1] of [[1.72, 3.9], [5.72, 7.6]]) k.win(u, 1, z0, z1, { frame: FRAME, bar: 0.32 }); }
  return {
    id: "w346629309", name: "Geiststraße 1", shapeSources: sources(346629309, "Geiststraße 1, 1, Oelde, Landkreis Warendorf.jpg", "Geiststraße 3, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The sides on Lange Straße and Geiststraße follow photos. The carving, the lions and the lettering are simplified. The two sides on the yard are estimated.`, sections: b.out,
  };
}

/** Geiststraße 2: black timber, white walls, red tiles and flower boxes. */
export function geiststrasse_2() {
  const b = house(441006.888, 5741811.127, 80.62), { add, facet, chimney, wall } = b;
  const WHITE = "#eeeeea", BEAM = "#33302f", TILE = "#a5533c", DARK = "#7d4436", EAVES = 4.9, RIDGE = 9.8, A = [0, 0], B = [5.92, 0], C = [4.33, 7.67], D = [-3.09, 5.03];
  add([A, B, C, D], 0, EAVES, WHITE);
  const R0 = [2.62, 1.5, RIDGE], R1 = [1.22, 5.0, RIDGE], L0 = [-0.32, -0.1, EAVES], L1 = [-3.4, 4.95, EAVES], P0 = [6.2, -0.1, EAVES], P1 = [4.6, 7.75, EAVES], up = lay(L0, L1, R0), down = lay(P0, P1, R0), H = 8.5, xl = up.x(-0.08, H), xr = down.x(-0.08, H), Z = 8.55, wall4 = (x) => D[1] + ((x - D[0]) * (C[1] - D[1])) / (C[0] - D[0]) + 0.05, rear = (at) => { let x = 1; for (let i = 0; i < 30; i++) x = at.x(wall4(x), Z); return [x, wall4(x), Z]; }, Q0 = rear(up), Q1 = rear(down);
  facet([L0, L1, Q0, R1, R0, [xl, -0.1, H]], EAVES, DARK, TILE); facet([P0, P1, Q1, R1, R0, [xr, -0.1, H]], EAVES, DARK, DARK); facet([Q0, Q1, R1], EAVES, DARK, TILE);
  facet([[xl, -0.1, H], [xr, -0.1, H], R0], EAVES, DARK, TILE);
  chimney(1.25, 5.2, 0.65, 0.6, 8.8, 10.6, "#93483a");

  const flowers = (f, u, w = 1.15) => { f.box(u - w / 2, u + w / 2, 3.02, 3.36, 0.24, "#4d6b35"); bloom(f, u - w / 2, u + w / 2, 3.04); };
  const awning = (f, u0, u1, out) => { f.awning(u0, u1, 2.72, out, "#cfcac2", { drop: 0.42, front: 0.24, edge: "#bdb8b3" }); f.box(u0, u1, 2.66, 2.8, 0.16, BEAM); };

  // The gable
  const f = wall([-0.05, -0.1], [5.97, -0.1]), O = 0.05, W = f.long, l = xl + 0.05, r = xr + 0.05, rake = (z) => [up.x(-0.1, z) + 0.05, down.x(-0.1, z) + 0.05], up_to = (u) => Math.min(H, up([u - 0.05, -0.1]), down([u - 0.05, -0.1])) - 0.3;
  f.box(0, W, 0, 0.3, O + 0.02, "#4a4846");
  f.shape([[-0.15, EAVES + 0.05], [l, H - 0.04], [r, H - 0.04], [W + 0.1, EAVES + 0.05]], EAVES - 0.1, 0.02, WHITE);
  f.verge([[-0.28, EAVES], [l, H]], 0.24, BEAM, TILE, { thick: 0.3 }); f.verge([[r, H], [W + 0.26, EAVES]], 0.24, BEAM, DARK, { thick: 0.3 }); f.box(l - 0.12, r + 0.12, H - 0.14, H + 0.02, 0.34, "#5a4038");
  f.timber({
    posts: [[0.13, 0.3, 4.8, 0.26], ...[1.35, 2.5, 3.62, 4.85].map((u) => [u, 0.3, 4.8]), [W - 0.13, 0.3, 4.8, 0.26], ...[1.2, 1.98, 2.85, 3.7, 4.5].map((u) => [u, 5, 5.9]), ...[1.45, 2.14, 2.88, 3.55, 4.25].map((u) => [u, 5.95, 7.0]), ...[2.1, 2.88, 3.55].map((u) => [u, 7.0, 7.8]), [2.88, 7.8, 8.4]].map(([u, a, c, w]) => [u, a, a > 4.9 ? Math.min(c, up_to(u)) : c, w]),
    rails: [[4.82, 0, W, 0.22], [2.78, 0, W, 0.2], [3.6, 0.13, 1.35], [3.6, 2.5, 3.62], [3.6, 4.85, W - 0.1], [3.08, 1.35, 2.5], [3.08, 3.62, 4.85], ...[[5.95, 0.18], [7.0, 0.16], [7.82, 0.15]].map(([z, h]) => [z, rake(z)[0] + 0.15, rake(z)[1] - 0.15, h]), [1.35, 2.5, 3.62], [1.35, 4.85, W - 0.1]],
  }, BEAM, { w: 0.19, d: O });
  for (const u of [1.93, 4.24]) { f.win(u, 0.92, 3.2, 4.6, { rows: 2, d: O }); flowers(f, u, 1.2); }
  for (const u of [2.5, 3.2]) f.win(u, 0.5, 6.1, 6.9, { cols: 1, rows: 2, d: O }); flowersAttic(f);
  f.shop(1.45, 2.4, 0.4, 2.65, { frame: BEAM, d: O }); f.shop(3.72, 4.75, 0.4, 2.65, { frame: BEAM, d: O }); f.shop(0.32, 1.2, 0.6, 2.65, { frame: "#d9d8d3", d: O }); awning(f, 0.1, W + 0.5, 1.35);
  // The long side toward Geiststraße
  const g = wall(D, A), G = g.long;
  g.box(0, G, 0, 0.3, 0.05, "#4a4846"); g.box(-0.1, G + 0.15, EAVES - 0.2, EAVES + 0.03, 0.34, "#46352f");
  g.timber({ posts: [[0.12, 0.3, 4.7, 0.22], ...[1.32, 1.52, 2.68, 4.08, 4.42, 5.35].map((u) => [u, 0.3, 4.7]), [G - 0.13, 0.3, 4.75, 0.26]], rails: [[4.68, 0, G, 0.2], [2.78, 0, G, 0.2], [3.7, 2.68, 4.08], [3.08, 0.2, 2.68], [3.08, 4.42, 5.35], [1.4, 2.68, 4.08]], braces: [[2.8, 3.6, 3.2, 2.85, 0.15], [3.3, 2.7, 3.95, 0.4, 0.15]] }, BEAM, { w: 0.18 });
  for (const u of [0.72, 2.1, 4.9]) { g.win(u, 0.92, 3.2, 4.55, { rows: 2, d: 0.02 }); flowers(g, u, 1.15); }
  g.shop(0.28, 1.2, 0.4, 2.6, { frame: "#e3e2dd" }); g.shop(1.65, 2.55, 0.4, 2.6, { frame: "#e3e2dd" }); g.shop(4.52, 5.25, 0.4, 2.6, { frame: "#e3e2dd" }); awning(g, 0.1, G - 0.3, 1.2);
  return {
    id: "w346627920", name: "Geiststraße 2", shapeSources: sources(346627920, "Geiststraße 2, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} Both sides on the street follow a photo. The other two stand against the neighbors.`, sections: b.out,
  };
}
const flowersAttic = (f) => { f.box(2.1, 3.6, 5.95, 6.18, 0.2, "#4d6b35"); bloom(f, 2.05, 3.65, 5.9); };
/** Red geraniums in a window box. */
const bloom = (f, u0, u1, z) => { const n = Math.round((u1 - u0) / 0.125); for (let i = 0; i < n; i++) { const u = u0 + ((i + 0.5) * (u1 - u0)) / n, up = ((i * 7) % 5) * 0.045; f.box(u - 0.075, u + 0.075, z + 0.06 + up, z + 0.21 + up, 0.31 - ((i * 3) % 4) * 0.02, "#c23a35"); if (i % 2) f.box(u - 0.07, u + 0.05, z + 0.27 + up * 0.6, z + 0.4 + up * 0.6, 0.27, i % 4 === 1 ? "#b3302f" : "#5a7a3b"); } };

/** Geiststraße 3: a long white house under one high roof, with a gate to the yard. The map counts its western end as a building of its own. */
export function geiststrasse_3() {
  const WHITE = "#e9e9e5", TILE = "#404448", BACK = "#66676a", GRAY = "#565b5e", PLINTH = "#6f716f", BRICK = "#8d5a48", BEAM = "#4b3a33", EAVES = 7.35, start = () => house(440987.97, 5741792.562, -151.52), out = [];
  // Its front stands a little closer to the street than the map has it, and bends at the gate
  const V0 = [-0.1, -0.3], V1 = [14.75, -1.12], V2 = [21.5, 0.08], G0 = [1.35, 12.2], G1 = [15.7, 11.5], G2 = [20.5, 10.9], R0 = [0.62, 5.85, 14.3], R1 = [15.15, 5.05, 14.3], R2 = [21.02, 5.05, 14.3];
  const windows = (f, us) => { for (const u of us) { f.win(u, 0.95, 4.78, 6.35, { rows: 3, sur: "#dfdfda", st: 0.13, sd: 0.07, d: 0.02 }); f.box(u - 0.68, u + 0.68, 4.62, 4.76, 0.13, "#d6d6d1"); } };
  const eaves = (f) => { f.box(0, f.long, 0, 0.42, 0.05, PLINTH); f.box(0, f.long, 6.95, 7.12, 0.12, "#dcdcd7"); f.box(-0.05, f.long + 0.05, EAVES - 0.12, EAVES + 0.02, 0.42, "#53585a", { back: 0.28 }); for (let u = 0.6; u < f.long; u += 1.35) f.box(u, u + 0.16, 6.98, 7.24, 0.3, "#d6d6d1"); };
  const slopes = (b, a, c, r0, r1, p, q) => { const o = (v) => [v[0], v[1] - 0.36, EAVES], i = (v) => [v[0], v[1] + 0.3, EAVES]; for (const [m, n, color] of [[o(a), o(c), TILE], [i(p), i(q), BACK]]) { b.facet([m, n, r1], EAVES - 0.12, "#5d6163", color); b.facet([m, r1, r0], EAVES - 0.12, "#5d6163", color); } return [lay(o(a), r1, r0), lay(i(p), r1, r0)]; };
  {
    const b = start(), { add, pane, wall } = b;
    add([V0, V1, G1, G0], 0, EAVES, WHITE); const [front, back] = slopes(b, V0, V1, R0, R1, G0, G1);
    b.plane([[14.78, -1.4], [15.0, -1.4], [15.3, 5.05], [15.1, 5.05]], null, (p) => front(p) + 0.05, "#9aa3a8", "#9aa3a8");
    for (const [x, y] of [[7.4, 10.3], [9.35, 10.3]]) pane(x - 0.4, x + 0.4, y - 0.55, y + 0.55, back);
    const f = wall(V0, V1); eaves(f); windows(f, [1.6, 3.9, 5.95, 8.0, 10.05, 11.9, 13.75]);
    for (const u of [1.7, 4.1, 6.1, 10.1, 11.95, 13.75]) { f.win(u, 0.98, 0.62, 2.72, { bar: 0.27, rows: 4, d: 0.02 }); f.box(u - 0.6, u + 0.6, 0.48, 0.6, 0.12, "#d6d6d1"); }
    f.box(7.55, 8.85, 0.2, 2.75, 0.02, "#d2d3cf"); f.door(8.2, 0.95, 0.25, 2.65, "#8e8d86", { over: 0.45, pane: "#46515b" }); f.box(7.4, 9.0, 0, 0.22, 0.5, PLINTH);
    for (const u of [2.95, 5.05, 7.05, 9.1, 11, 12.9]) { f.box(u - 0.04, u + 0.04, 2.1, 2.2, 0.35, "#2e3132"); f.box(u - 0.15, u + 0.15, 1.98, 2.12, 0.42, "#2e3132", { back: 0.18 }); }
    f.box(7.3, 9.1, 3.0, 3.5, 0.09, "#5d3a29"); for (const [u, z0, z1] of [[13.1, 2.95, 4.2]]) { f.box(u - 0.03, u + 0.03, z0 - 0.12, z1 + 0.12, 1.0, "#2e3132", { back: 0.9 }); f.box(u - 0.05, u + 0.05, z0, z1, 0.88, "#5d3a29", { back: 0.12 }); f.box(u - 0.035, u + 0.035, z1 + 0.06, z1 + 0.12, 1.0, "#2e3132", { back: 0 }); }
    // The gable in the east: brick and timber over the white wall
    const e = wall(G0, V0), M = e.long * 0.5, r = (u) => 14.1 - Math.abs(u - M) * 1.07;
    e.gable([[0, EAVES], [M, 14.25], [e.long, EAVES]], EAVES - 0.1, BRICK, "#6d7274", { d: 0.03, thick: 0.18 }); e.timber({ posts: [2, 3.6, 5.2, 6.8, 8.4, 10.1].map((u) => [u, 7.4, r(u) - 0.3]), rails: [[7.45, 0.3, e.long - 0.3, 0.2], [9.6, M - 3.9, M + 3.9], [11.6, M - 2.1, M + 2.1]] }, BEAM, { d: 0.06, w: 0.2 }); for (const u of [4.4, 7.6]) e.win(u, 0.7, 8.1, 9.2, { d: 0.055 });
    const h = wall(G1, G0); h.box(0, h.long, 0, 0.42, 0.05, PLINTH); for (const u of [1.6, 4.3, 6.8, 9.3, 12]) { h.win(u, 1.0, 1.0, 2.6, { bar: 0.3 }); h.win(u, 1.0, 4.9, 6.4, { bar: 0.3 }); }
    out.push({ id: "w346629327", name: "Geiststraße 3", shapeSources: sources(346629327, "Geiststraße 3, 1, Oelde, Landkreis Warendorf.jpg", "Geiststraße 3, 4, Oelde, Landkreis Warendorf.jpg"), notes: `${HEIGHTS} The front follows a photo, without the pictures on its signs. It stands up to a meter closer to the street than the outline in OpenStreetMap, because the mesh shows it there. The east gable is drawn after the mesh, and the back is estimated.`, sections: b.out });
  }
  {
    const b = start(), { add, wall } = b;
    add([V1, V2, G2, G1], 0, EAVES, WHITE); slopes(b, V1, V2, R1, R2, G1, G2);
    const f = wall(V1, V2); eaves(f); windows(f, [2.1, 5.55]);
    f.box(0.12, 4.55, 0, 3.32, 0.1, GRAY); f.box(0.55, 4.15, 0, 2.95, 0.115, "#2f3335"); for (let i = 0; i < 6; i++) f.box(0.62 + i * 0.38, 0.95 + i * 0.38, 0.1, 2.85, 0.13, "#3a3f42"); for (const s of [0, 1]) f.box(s ? 3.75 : 0.55, s ? 4.15 : 0.95, 2.62, 2.96, 0.14, GRAY);
    f.box(0.45, 4.75, 3.42, 4.45, 0.09, "#6a4a38"); f.box(0.45, 4.75, 3.42, 3.72, 0.1, "#a23a34"); f.pipe(f.long - 0.15, 0.1, 7.2, "#6d7274");
    const w = wall(V2, G2), M = w.long * 0.47, r = (u) => 14.1 - Math.abs(u - M) * 1.25; w.gable([[0, EAVES], [M, 14.25], [w.long, EAVES]], EAVES - 0.1, BRICK, "#6d7274", { d: 0.03, thick: 0.18 }); w.timber({ posts: [1.6, 3.2, 5, 6.8, 8.8].map((u) => [u, 7.4, r(u) - 0.3]), rails: [[9.6, M - 3.2, M + 3.4], [11.6, M - 1.7, M + 1.7]] }, BEAM, { d: 0.06, w: 0.2 });
    const h = wall(G2, G1); for (const u of [1.3, 3.4]) { h.win(u, 1.0, 1.0, 2.6, { bar: 0.3 }); h.win(u, 1.0, 4.9, 6.4, { bar: 0.3 }); }
    out.push({ id: "w346629355", name: "Geiststraße 3 (Tor)", shapeSources: sources(346629355, "Geiststraße 3, 1, Oelde, Landkreis Warendorf.jpg"), notes: `${HEIGHTS} The gate to the yard and the windows over it follow a photo. The house shares its roof with Geiststraße 3. The back is estimated.`, sections: b.out });
  }
  return out;
}

/** Geiststraße 4: a brick gable with cream cornices and a darker bay in the middle. */
export function geiststrasse_4() {
  const b = house(440993.817, 5741806.787, 15.52), { add, facet, chimney, wall } = b;
  const BRICK = "#93493b", DARK = "#6c3f37", CREAM = "#ddd2b6", COPING = "#544b48", TILE = "#9c5844", LIGHT = "#b07b64", SHUTTER = "#e3e3df", W = 7.89, M = 3.98;
  add([[0, 0], [W, 0], [8.45, 6.23], [5.92, 6.47], [5.88, 13.6], [5.85, 14.39], [1.3, 15.28], [0.45, 15.26]], 0, 7.1, BRICK);
  const R0 = [4.0, 0.25, 11.3], R1 = [4.25, 14.75, 11.3], left = [[-0.2, 0.25, 7.0], [0.2, 15.35, 7.0]], down = lay(R0, R1, [8.08, 0.25, 7.15]), at = (x, y) => [x, y, down([x, y])];
  facet([left[0], R0, R1, left[1]], 6.85, BRICK, TILE); facet([R0, R1, at(5.98, 14.45), at(6.05, 6.5), at(8.62, 6.25), at(8.08, 0.25)], 6.85, BRICK, LIGHT);
  chimney(5.05, 4.7, 0.75, 0.7, 9.6, 12.2, "#b0593c"); chimney(2.1, 14.6, 0.75, 0.75, 8.5, 15.5, "#8d5a48");

  const f = wall([0, 0], [W, 0]), O = 0.05;
  f.gable([[-0.08, 8.35], [0.62, 8.35], [3.5, 11.35], [3.55, 11.7], [4.42, 11.7], [4.47, 11.35], [7.25, 8.3], [W + 0.08, 8.3]], 7.0, BRICK, COPING, { d: O, thick: 0.17, back: -0.3 });
  f.box(0, W, 0.3, 7.1, O + 0.02, BRICK); f.box(-0.02, W + 0.02, 0, 0.32, O + 0.08, "#9d998b"); const D = O + 0.03;
  // The bay in the middle is darker brick, set back between the two sides
  for (const [u0, u1] of [[0, 3.18], [4.76, W]]) f.box(u0, u1, 0.32, 7.05, D + 0.09, BRICK); f.box(3.18, 4.76, 0.32, 9.8, D, DARK);
  const ARC = (r, up) => Array.from({ length: 13 }, (_, i) => { const a = (i * Math.PI) / 12; return [M - r * Math.cos(a), 9.8 + up * Math.sin(a)]; }); f.shape(ARC(1.02, 1.05), 9.7, D + 0.11, "#a55b49"); f.shape(ARC(0.79, 0.82), 9.6, D + 0.13, DARK);
  const S = D + 0.09;
  for (const [u0, u1] of [[-0.25, 3.25], [4.7, W + 0.2]]) { f.box(u0, u1, 7.08, 7.25, S + 0.1, "#c9bd9f"); f.box(u0 - 0.08, u1 + (u0 > 0 ? 0.08 : 0), 7.25, 7.48, S + 0.2, CREAM); } f.box(-0.05, W + 0.05, 4.6, 4.74, S + 0.06, CREAM);
  const rail = (u, z) => { for (const v of [u - 0.76, u + 0.72]) f.box(v, v + 0.04, z + 0.12, z + 0.16, S + 0.26, "#eceae4", { back: D }); f.box(u - 0.76, u + 0.76, z + 0.24, z + 0.28, S + 0.26, "#eceae4", { back: S + 0.2 }); f.box(u - 0.76, u + 0.76, z, z + 0.04, S + 0.26, "#eceae4", { back: S + 0.2 }); for (let i = 0; i < 9; i++) f.box(u - 0.76 + i * 0.185, u - 0.73 + i * 0.185, z, z + 0.26, S + 0.25, "#eceae4", { back: S + 0.21 }); };
  for (const [u, d] of [[1.7, S], [M, D], [6.1, S]]) { f.win(u, 1.06, 4.76, 6.85, { rows: 2, shut: 0.42, shutter: SHUTTER, d: d + 0.01 }); rail(u, 4.7); }
  for (const [u, w, z0, shut] of [[1.83, 1.45, 0.92, 0.6], [6.12, 1.32, 1.08, 0.62]]) { f.win(u, w, z0, 3.3, { cols: u < 3 ? 1 : 2, shut, shutter: SHUTTER, d: S + 0.01 }); f.box(u - w / 2 - 0.16, u + w / 2 + 0.16, z0 - 0.17, z0, S + 0.12, CREAM); }
  const lintel = (u, w, z, d) => { f.under(u - w / 2, u + w / 2, z, (x) => z + 0.3 - 0.16 * ((x - u) / (w / 2)) ** 2, 6, d, "#5e453f"); }; lintel(1.83, 1.75, 3.42, S + 0.09); lintel(6.12, 1.65, 3.42, S + 0.09); lintel(M, 1.55, 3.4, D + 0.08); lintel(M, 1.4, 6.95, D + 0.08); lintel(M, 1.45, 9.55, D + 0.15);
  f.box(3.28, 4.68, 3.82, 4.42, D + 0.05, CREAM); f.box(3.38, 4.58, 3.92, 4.32, D + 0.06, "#e6dcc3");
  f.door(M, 1.2, 0.4, 2.55, "#6e4a2b", { leaves: 2, panel: "#7f5833", d: D + 0.01 }); for (const k of [-0.28, 0.28]) f.box(M + k - 0.15, M + k + 0.15, 1.45, 2.2, D + 0.045, "#46515b", { windows: "glass" }); f.box(M - 0.6, M + 0.6, 2.55, 3.15, D + 0.01, "#e9e6dd"); f.box(M - 0.52, M + 0.52, 2.63, 3.07, D + 0.03, "#8f9aa1", { windows: "glass" });
  f.box(3.05, 4.9, 0, 0.17, 0.75, "#8e8b83"); f.box(3.15, 4.8, 0, 0.36, 0.42, "#8e8b83"); for (const [u0, u1] of [[1.3, 2.3], [5.6, 6.6]]) f.box(u0, u1, 0.05, 0.26, O + 0.1, "#d8d8d2");
  f.win(M, 0.98, 8.35, 9.45, { rows: 2, d: D + 0.01, arch: 0.1 }); rail(M, 8.3); f.box(M - 0.1, M + 0.1, 10.0, 10.25, D + 0.15, "#c9c3a8");
  for (const u of [2.25, 5.65]) { f.win(u, 0.5, 7.95, 8.9, { cols: 1, rows: 2, d: D + 0.01, arch: 0.08 }); f.box(u - 0.38, u + 0.38, 7.84, 7.95, S + 0.06, CREAM); f.box(u - 0.3, u + 0.3, 8.92, 9.12, D + 0.05, "#7d4236"); }
  f.box(3.5, 4.5, 11.68, 11.8, 0.2, COPING, { back: -0.36 }); for (const [u0, u1] of [[-0.14, 0.66], [7.2, W + 0.14]]) f.box(u0, u1, 8.22, 8.38, 0.18, COPING, { back: -0.36 });
  const g = wall([W, 0], [8.45, 6.23]); g.win(3, 0.9, 5.2, 6.6, {}); const l = wall([0.45, 15.26], [0, 0]); for (const u of [3, 6.5, 10]) l.win(u, 0.9, 5, 6.5, {});
  const h = wall([5.92, 6.47], [5.88, 13.6]); for (const u of [1.6, 4.4]) for (const z of [1.2, 4.9, 7.4]) h.win(u, 0.9, z, z + 1.4, {});
  return {
    id: "w208597029", name: "Geiststraße 4", shapeSources: sources(208597029, "Geiststraße 4, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The gable follows a photo. The other sides stand close to the neighbors and are estimated.`, sections: b.out,
  };
}

/** Geiststraße 6: the small inn Raemmelken, brick between dark timber under two gables. */
export function geiststrasse_6() {
  const b = house(440986.752, 5741806.247, 13.57), { add, block, roof, facet, chimney, pane, wall } = b;
  const BRICK = "#ab7259", BEAM = "#3d2e29", TILE = "#8f4d40", TILE2 = "#9d5a4a", W = 6.28, M = 2.92, GLASS = "#4b4a42";
  add([[0, 0], [W, 0], [5.79, 12.48], [0.42, 12.45]], 0, 4.55, BRICK); block(3.68, W, -1.19, 0.1, 0, 3.95, BRICK);
  const r = roof({ y0: 0, y1: 12.6, left: [-0.25, 4.63], right: [6.3, 4.4], top: [M, 8.45], wall: BRICK, tile: TILE, tileRight: TILE2 });
  // The smaller gable's roof runs back into the big one
  const N = 4.98, Z = 6.12, S = 1.38;
  facet([[3.4, -1.19, Z - (N - 3.4) * S], [N, -1.19, Z], [N, 0.9, Z], [3.4, 0.9, Z - (N - 3.4) * S]], 3.7, BRICK, TILE); facet([[6.56, -1.19, Z - (6.56 - N) * S], [N, -1.19, Z], [N, 2.2, Z], [6.56, 2.2, Z - (6.56 - N) * S]], 3.7, BRICK, TILE2);
  pane(0.7, 1.55, 3.6, 4.7, ([x]) => r.L(x), { glass: "#c3ccd2" }); chimney(2.5, 9.85, 0.55, 0.55, 7.4, 9.3, "#94493c", "#7d4136");

  const f = wall([0, 0], [3.68, 0]), glass = { frame: "#5a4a3e", pane: GLASS, rows: 3, t: 0.05 };
  f.box(0, 3.68, 0, 0.2, 0.05, "#5b5550");
  f.timber({ posts: [[0.09, 0.2, 4], [0.62, 0.2, 4.2, 0.2], [3.5, 0.2, 4.2, 0.24], [2.35, 4.2, 6.1, 0.17], [3.5, 4.2, 6.05, 0.16], [1.4, 4.2, r.at(1.4) - 0.35]], rails: [[4.12, 0, 3.68, 0.2], [3.33, 0.62, 3.5, 0.34], [5.12, 0.42, 3.68, 0.14], [2.3, 0.05, 0.55, 0.13]], braces: [[0.1, 0.9, 0.5, 3.6, 0.12]] }, BEAM, { d: 0.05 });
  // The round-arched entrance under the name
  f.box(0.75, 3.35, 0.15, 3.2, 0.03, BRICK); f.arch(2.05, 2.62, 0.15, 1.9, 3.18, 0.045, BEAM, { n: 10 }); f.arch(2.05, 2.36, 0.15, 1.88, 3.04, 0.06, "#57463a", { n: 10 });
  f.box(1.55, 2.55, 0.2, 1.95, 0.08, "#4c3a30"); for (const k of [-0.24, 0.24]) f.box(2.05 + k - 0.17, 2.05 + k + 0.17, 0.95, 1.8, 0.1, GLASS, { windows: "glass" }); f.arch(2.05, 1.0, 2.05, 2.3, 2.9, 0.085, GLASS, { n: 6, windows: "glass" }); for (const u of [1.18, 2.92]) for (const [z0, z1] of [[1.0, 1.85], [2.0, 2.55]]) f.box(u - 0.2, u + 0.2, z0, z1, 0.085, GLASS, { windows: "glass" });
  f.letters("RAEMMELKEN", 1.0, 3.2, 0.27, "#d8a63a", { d: 0.085, wide: 0.6, thick: 0.032 });
  for (const u of [0.75, 3.4]) { f.box(u - 0.04, u + 0.04, 2.55, 2.62, 0.3, "#26282a"); f.box(u - 0.1, u + 0.1, 2.15, 2.52, 0.36, "#33373a", { back: 0.16 }); } f.box(0.95, 1.0, 2.65, 3.15, 0.55, "#eeeeea", { back: 0.1 });
  f.win(2.91, 0.84, 5.25, 5.98, { ...glass, cols: 3, d: 0.04 }); f.win(3.9, 0.5, 5.25, 5.98, { ...glass, cols: 2, d: 0.04 });
  // Dark boards in the top of the gable, which goes on behind the smaller one
  const t = wall([-0.25, 0], [6.3, 0]); { const l = (z) => r.atL(z) + 0.25, q = (z) => r.atR(z) + 0.25, a = l(6.05), c = q(6.05), m = M + 0.25; t.shape([[a, 6.05], [m, 8.42], [c, 6.05]], 6.0, 0.1, "#41332e"); t.box(a, c, 5.98, 6.14, 0.14, BEAM); for (const k of [-1.2, -0.6, 0, 0.6, 1.2]) t.box(m + k - 0.02, m + k + 0.02, 6.14, r.at(M + k) - 0.3, 0.115, "#2f2521"); t.verge([[0, 4.63], [m, 8.45], [6.55, 4.4]], 0.5, BEAM, TILE, { thick: 0.3, under: "#2f2521" }); }

  const g = wall([3.68, -1.19], [W, -1.19]), G = g.long;
  g.box(0, G, 0, 0.2, 0.05, "#5b5550");
  g.timber({ posts: [[0.13, 0.2, 3.9, 0.26], [G - 0.13, 0.2, 3.9, 0.24], [1.3, 0.2, 3.9, 0.16], [0.66, 2.95, 3.9, 0.12], [1.92, 2.95, 3.9, 0.12], [1.3, 4.0, 4.7, 0.13]], rails: [[3.95, -0.1, G + 0.1, 0.17], [2.92, 0, G, 0.13], [1.98, 0, G, 0.15], [0.92, 0, G, 0.15], [4.75, 0.35, 2.25, 0.12]] }, BEAM, { d: 0.05 });
  for (const [z0, z1] of [[3.0, 3.85], [1.05, 1.88]]) for (const u of [0.99, 1.61]) g.win(u, 0.5, z0, z1, { ...glass, cols: 2, d: 0.03 }); g.box(1.42, 2.3, 2.12, 2.82, 0.07, "#4a4038"); for (const z of [2.2, 2.45, 2.68]) g.box(1.5, 2.22, z, z + 0.09, 0.085, "#c79a3c"); for (const u of [0.42, 2.15]) g.box(u - 0.22, u + 0.22, 1.05, 1.7, 0.1, "#5a4435");
  g.verge([[-0.3, Z - 1.6 * S], [N - 3.68, Z], [2.9, Z - 1.6 * S]], 0.42, BEAM, TILE, { thick: 0.26, under: "#2f2521" });
  const s = wall([3.68, 0], [3.68, -1.19]); s.timber({ posts: [[0.08, 0.2, 3.9]], rails: [[3.95, 0, 1.19, 0.17], [2.92, 0, 1.19, 0.13], [1.98, 0, 1.19], [0.92, 0, 1.19]] }, BEAM); for (const [z0, z1] of [[3.0, 3.85], [1.05, 1.88]]) s.win(0.6, 0.52, z0, z1, { ...glass, cols: 2, d: 0.02 });
  const e = wall([5.79, 12.48], [0.42, 12.45]); e.win(2.7, 1, 1.2, 2.6, {}); e.box(1.7, 3.6, 4.5, 6.6, 0.03, "#41332e");
  return {
    id: "w346628031", name: "Raemmelken", shapeSources: sources(346628031, "Geiststraße 6, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front follows a photo. That photo also has a tall chimney, which the mesh of 2024 no longer shows, so it is short here. The long sides stand against the neighbors.`, sections: b.out,
  };
}
