// The Lambertus-Schule in Stromberg: the old brick house with its steep tiled roof, the house for the classes in the south, the north wing, and the hall and glazed room in the east.
// Heights count from 147 m above the sea. The yard lies about 1 m over that.
import { GLASS, site, WHITE } from "./oelde-schule-kit.mjs";

export const LAMBERT = site(445390.870, 5739300.843, 33, 147);
/** Where the wing in the east has its own grid, and how far that one is turned from the site's. */
export const EAST = [17.2, 22.2, 23.1];
const PHOTOS = ["https://www.lambertus-schule.de/unsere-schule/wir-stellen-uns-vor/"];
const BRICK = "#8c4a3c", LIGHTER = "#a5664f", TILE = "#a9523d", DUSK = "#7d463a", STONE = "#b9b2a2", SHINGLE = "#6d5a4e", SHEET = "#8f8f8c", DULL = "#74777a", FRAME = "#efefea", BROWN = "#5d463a", DARK = "#474c50";
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

export function lambertus_schule() {
  const s = LAMBERT.draw(), { wall, plane, flat, block } = s;
  // The old house: one tall floor with white windows in stone frames, under a steep roof with a row of low dormers on both sides.
  s.saddle({ x0: -33.9, x1: -23.5, y0: -30.2, y1: 14.2, base: -1, left: 5.3, right: 5.4, top: 12.05, ridge: -28.6, eaves: 0.7, out: [0.15, 0.15], wall: BRICK, tile: TILE, tileRight: DUSK, board: "#cfc8b8", step: 0.3 });
  for (const y of [-22, -15.8, -10.4, -4.4, 1.6, 8]) for (const side of [-1, 1]) {
    const x = side < 0 ? -33.45 : -24.05, inner = side < 0 ? -30.2 : -27.1, f = side < 0 ? wall([x, y + 1.7], [x, y - 1.7]) : wall([x, y - 1.7], [x, y + 1.7]), low = side < 0 ? 5.9 : 5.95;
    plane(box(Math.min(x, inner), y - 1.7, Math.max(x, inner), y + 1.7), low - 0.6, ([X]) => 7.35 + Math.abs(X - x) * 0.92, TILE, side < 0 ? TILE : DUSK); f.panel(0, 3.4, low + 0.1, 7.2, "#c9c1b2", 0.03); f.shop(0.35, 3.05, low + 0.25, 7.1, { n: 3, frame: FRAME, d: 0.05, t: 0.08 }); f.box(-0.12, 3.52, 7.2, 7.42, 0.14, TILE);
  }
  const west = wall([-33.9, 14.2], [-33.9, -30.2]), east = wall([-23.5, -30.2], [-23.5, 14.2]), tall = (f, u, w = 1.35, z0 = 2, z1 = 4.45) => { f.box(u - w / 2 - 0.16, u + w / 2 + 0.16, z0 - 0.2, z1 + 0.2, 0.05, STONE); f.win(u, w, z0, z1, { cols: 2, rows: 2, bar: 0.3, frame: FRAME, d: 0.07, t: 0.07 }); };
  for (const f of [west, east]) { f.box(-0.02, f.long + 0.02, -1, 1.35, 0.07, "#a39c8e"); f.box(0, f.long, 4.85, 5.1, 0.16, STONE); }
  for (let i = 0; i < 6; i++) for (const k of [0, 1, 2]) { const u = 2.4 + i * 6.9 + k * 1.85; if (u < 43.4) tall(west, u); if (i !== 1 && i !== 4 && u < 43.4) tall(east, u); } for (const [u0, color] of [[9.3, "#d9b53a"], [30, "#7b5a94"]]) { east.box(u0 + 0.9, u0 + 3.1, 0.7, 3.8, 0.1, STONE); east.door(u0 + 2, 1.7, 0.95, 3.55, color, { pane: GLASS, leaves: 2, d: 0.13, over: 0.6 }); tall(east, u0 + 4.6); east.steps(u0 + 0.8, u0 + 3.2, 0.25, 2, "#aaa59a", { landing: 1.1, from: 0.75 }); }
  const south = wall([-33.9, -30.2], [-23.5, -30.2]), north = wall([-23.5, 14.2], [-33.9, 14.2]); for (const u of [3.6, 5.2, 6.8]) tall(south, u, 0.95, 5.4, 7.3); for (const u of [5.6, 6.8]) tall(north, u, 0.95, 6.1, 7.9); tall(north, 5.1, 0.9, 9.4, 10.5); tall(north, 2.2, 1.2, 2, 4.4);
  // The small house at its northern end.
  s.saddle({ x0: -38.5, x1: -28.8, y0: 14.2, y1: 27.1, base: -1, left: 4.55, top: 10.85, ridge: -33.65, eaves: 0.55, out: [0.12, 0.2], wall: BRICK, tile: TILE, tileRight: DUSK, board: "#cfc8b8", step: 0.3 });
  for (const y of [25, 17.4]) plane(box(-36.2, y - 0.4, -35.2, y + 0.4), 7, ([x]) => 4.65 + (x + 38.5) * 1.299, "#d5d8d8", "#54626b");
  const w2 = wall([-38.5, 27.1], [-38.5, 14.2]), e2 = wall([-28.8, 14.2], [-28.8, 27.1]), n2 = wall([-28.8, 27.1], [-38.5, 27.1]); for (const f of [w2, e2, n2]) f.box(-0.02, f.long + 0.02, -1, 1.3, 0.07, "#a39c8e"); for (const u of [2, 5.2, 8.4, 11]) { tall(w2, u, 1.2, 1.9, 3.8); if (u !== 5.2) tall(e2, u, 1.2, 1.9, 3.8); } e2.door(5.2, 1.3, 0.85, 3.1, "#7b5a94", { pane: GLASS, d: 0.07 }); for (const u of [3.3, 6.4]) tall(n2, u, 1.2, 1.9, 3.9); tall(n2, 4.85, 1, 6, 7.6);
  // The house in the south: two floors of brick, and dark shingles on the gables and under the roof.
  const house = [[-39.9, -53.7], [-15.7, -53.7], [-15.7, -43.65], [-12.3, -43.65], [-12.3, -35.75], [-22.4, -35.75], [-22.4, -39.2], [-31.6, -39.2], [-31.6, -36], [-39.9, -36]], L = ([, y]) => 12.12 - Math.abs(y + 44.7) * 0.368; s.add(house, -1.6, 8.05, LIGHTER);
  plane(box(-40.1, -54.05, -15.4, -44.7), 7.95, L, SHINGLE, SHEET); plane(box(-40.1, -44.7, -12, -39.2), 7.95, L, SHINGLE, SHEET); plane(box(-40.1, -39.2, -31.5, -35.7), 7.95, L, SHINGLE, SHEET); plane(box(-22.5, -39.2, -12, -35.45), 7.95, L, SHINGLE, SHEET); s.add(box(-24.1, -51.8, -23.6, -51.4), 9, 10.6, "#8a8f91");
  const [hs, he, , he2, hn, , , , hn2, hw] = house.map((p, i) => wall(p, house[(i + 1) % house.length])), pair = (f, a, b, floors = [2.55, 5.95]) => { for (const z of floors) { f.shop(a, b, z, z + 1.9, { n: Math.max(2, Math.round((b - a) / 1.15)), over: 0.6, frame: BROWN, d: 0.05, t: 0.1 }); f.box(a - 0.08, b + 0.08, z - 0.16, z, 0.1, "#b7aea2"); } };
  for (const [a, b] of [[3.4, 6.2], [7.4, 11], [12.1, 15.6], [16.8, 20.4]]) pair(hs, a, b); for (const [a, b] of [[1, 4.7], [5.8, 9.2], [10.4, 13.9]]) pair(hw, a, b); for (const [a, b] of [[0.9, 4.2], [5.5, 8.7]]) pair(hn, a, b); pair(hn2, 1.4, 4.2); pair(he2, 2.2, 5.6, [5.95]); he.door(8.4, 1.1, 0.9, 3, BROWN, { pane: GLASS, d: 0.05 });
  wall([-22.4, -39.2], [-31.6, -39.2]).shop(1, 8.2, 5.4, 7.4, { n: 6, frame: BROWN, d: 0.05, t: 0.1 });
  // Between them a low part with the way in, set back under its roof.
  s.add([[-33.2, -39.2], [-23.6, -39.2], [-23.6, -30.2], [-33.2, -30.2]], -1, 4.4, "#7c6a60"); flat(box(-33.4, -39.2, -21.9, -30.2), 4.8, SHINGLE, { base: 4.1, roof: "#a59d90", edge: SHINGLE, high: 0.12, fascia: 0.7 }); for (const y of [-38.8, -34.7, -30.6]) block(-22.3, -22.05, y - 0.12, y + 0.12, -1, 4.15, BROWN); const way = wall([-23.6, -39.2], [-23.6, -30.2]); way.shop(0.8, 8.4, 0.85, 3.9, { n: 6, over: 0.8, frame: BROWN, pane: "#2f363b", d: 0.05, t: 0.1 }); way.door(4.6, 2.2, 0.85, 3.1, BROWN, { pane: GLASS, leaves: 2, d: 0.1 });
  return s.done({ id: "w193561821", name: "Lambertus-Schule", photos: PHOTOS, notes: "The houses toward the yard follow photos of the school. The windows behind the trees in the west are drawn like the others." });
}

export function lambertus_schule_nord() {
  const s = LAMBERT.draw(), { wall, plane } = s, g = s.grid(10.5, 26.7, 90), W = 34.1;
  // The north wing: two floors and a cellar with windows. Its ridge runs along x, so it is drawn on a turned grid.
  g.saddle({ x0: 0, x1: 10.2, y0: 0, y1: W, base: -1.2, left: 8.9, top: 12.15, ridge: 5.1, eaves: 0.4, out: [0.1, 0.2], wall: LIGHTER, tile: TILE, tileRight: "#b0705a", board: "#e2ddd2", step: 0.2 });
  const south = wall([-23.6, 26.7], [10.5, 26.7]), north = wall([10.5, 36.9], [-23.6, 36.9]), west = wall([-23.6, 36.9], [-23.6, 26.7]), win = (f, u, z0, z1, w = 1.35, cols = 2) => { f.box(u - w / 2 - 0.1, u + w / 2 + 0.1, z0 - 0.14, z1 + 0.12, 0.05, "#dedad0"); f.win(u, w, z0, z1, { cols, bar: 0.3, frame: FRAME, d: 0.07, t: 0.08 }); };
  south.box(0, 34.1, 8.42, 8.75, 0.2, "#e2ddd2"); south.box(0, 34.1, -1.2, 0.9, 0.06, "#98948a");
  for (let i = 0; i < 14; i++) win(south, 6.9 + i * 2.02, 6.6, 8.35); for (const u of [7.4, 9.3, 11.5, 13.4, 16.9, 19, 21.1, 23.2, 26.4, 28.5, 30.6, 32.7]) win(south, u, 3.1, 4.85); for (const u of [7.4, 9.3, 11.5, 13.4, 16.9, 19, 21.1, 23.2, 26.4, 28.5, 30.6, 32.7]) win(south, u, 0.55, 1.6, 1.2); for (const [z0, z1] of [[3.1, 5.1], [6.4, 8.2]]) { south.box(0.8, 5.1, z0 - 0.15, z1 + 0.15, 0.05, "#dedad0"); south.shop(0.95, 4.95, z0, z1, { n: 4, frame: FRAME, d: 0.07, t: 0.09 }); } south.door(3, 1.9, 0, 2.3, "#5d463a", { pane: GLASS, leaves: 2, d: 0.08 });
  for (const u of [4.1, 11.4, 13.9, 18.6, 21.6, 25.4, 29, 32]) { win(north, u, 6.5, 8.3, 1.25); if (u > 5) win(north, u, 2.9, 4.6, 1.25); } north.shop(3.4, 4.8, 1.2, 4.6, { n: 2, over: 1, frame: FRAME, d: 0.06 }); north.door(8.6, 1.1, 5.4, 7.9, "#6c4a3c", { pane: GLASS, d: 0.06 });
  // Stairs outside lead up to the upper floor.
  north.box(6, 9.6, 5.1, 5.35, 1.3, "#d6d2c8"); north.rail(6, 1.25, 9.6, 1.25, 5.35, 5.35, 1, "#c9ccca"); for (let i = 0; i < 14; i++) north.box(9.6 + i * 0.29, 9.92 + i * 0.29, 4.95 - i * 0.3, 5.1 - i * 0.3, 1.25, "#d6d2c8"); north.rail(9.6, 1.25, 13.6, 1.25, 5.3, 1.1, 1, "#c9ccca"); for (const u of [6.15, 9.4]) north.post(u, 1.15, 0, 5.1, "#c9ccca", 0.07);
  west.box(1, 4.6, 6.1, 8.3, 0.05, "#dedad0"); west.shop(1.2, 4.4, 6.3, 8.15, { n: 3, frame: FRAME, d: 0.07 }); for (const u of [4.35, 5.35]) win(west, u, 9.6, 10.6, 0.75, 1); west.panel(1.1, 4.5, 1.5, 3, "#d8d2c6", 0.04); win(west, 7.4, 2.9, 4.6);
  g.block(6.4, 7.2, 9.3, 10.1, 10, 11.7, "#a5614c"); g.block(5.4, 6.2, 20.6, 23.3, 11, 12.1, "#c9c4b8"); g.block(4.9, 5.4, 30.7, 31.4, 11.5, 12.6, "#a5614c");
  // The low hall at the corner. Two gable roofs meet in it at an angle.
  const e = s.grid(...EAST), P = [14.8, 27.9], Q = [28, 44.2], M = [21.4, 36.05], at = ([X, Y]) => { const a = (-EAST[2] * Math.PI) / 180, x = X - EAST[0], y = Y - EAST[1]; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; }, one = ([, y]) => 7.85 - Math.abs(y - 36.05) * 0.285, two = ([x]) => 7.8 - Math.abs(x - 9.25) * 0.25;
  plane([[10.3, 27.7], P, M, [10.3, 36.05]], -0.8, one, LIGHTER, DULL); plane([[10.3, 36.05], M, Q, [10.3, 44.3]], -0.8, one, LIGHTER, SHEET); const [p, q, m] = [at(P), at(Q), at(M)];
  e.plane([[0, 0], [9.25, 0], m, p], -0.8, two, LIGHTER, SHEET); e.plane([[9.25, 0], [18.5, 0], q, m], -0.8, two, LIGHTER, DULL);
  const outer = e.wall([18.5, 0.1], q), inner = e.wall(p, [0, 0.1]), back = wall(Q, [10.3, 44.3]), side = wall([10.3, 44.3], [10.3, 36.9]); for (const [a, b] of [[0.8, 4], [5, 8.2], [9.2, 12.4]]) { outer.shop(a, b, 2.2, 4.6, { n: 3, over: 0.8, frame: FRAME, d: 0.05, t: 0.1 }); } for (const [a, b] of [[1.2, 4.6], [6, 9.4], [10.8, 14.2]]) back.shop(a, b, 2.2, 4.5, { n: 3, over: 0.8, frame: FRAME, d: 0.05, t: 0.1 }); void side;
  inner.shop(0.4, inner.long - 0.3, 0.95, 4.6, { n: 5, over: 1.1, frame: "#dfe3e2", d: 0.05, t: 0.1 }); inner.door(3, 2, 0.95, 3.2, "#4d7ea0", { pane: GLASS, leaves: 2, d: 0.1 }); for (const f of [outer, back, inner]) f.box(0, f.long, 5, 5.35, 0.14, "#e6e6e1"); e.block(10.6, 12.2, 0.4, 1.4, 7, 8.9, LIGHTER);
  return s.done({ id: "w193561843", name: "Lambertus-Schule, Nordflügel", photos: PHOTOS, notes: "The outside stairs and the windows follow the mesh and photos. The low hall stands among trees, so its windows and door are estimated." });
}

/** The hall in the east with its side aisle, the low part with a way in, and the glazed room. */
export function lambertus_schule_ost() {
  const s = LAMBERT.draw(), e = s.grid(...EAST), { wall, plane, flat, block } = e, SOFT = "#9d9890";
  e.saddle({ x0: 4.4, x1: 18.4, y0: -26, y1: -0.05, base: -0.8, left: 8.05, right: 8.1, top: 9.6, ridge: 11.75, eaves: 0.15, out: [0.12, 0.05], wall: LIGHTER, tile: "#a3a19d", tileRight: DULL, gable: LIGHTER, board: "#dcdbd5", step: 0.2 });
  plane([[0, -22.6], [4.5, -22.6], [4.5, 0], [0, 0]], -0.8, ([x]) => 3.85 + x * 0.07, SOFT, "#8b8983"); const west = wall([4.4, -0.1], [4.4, -26]), aisle = wall([0, 0], [0, -22.6]), east = wall([18.4, -26], [18.4, -0.1]);
  // High windows between white pillars light the hall over the aisle.
  for (const f of [west, east]) { f.panel(0, f.long, 7.25, 8, SOFT, 0.06); for (let i = 0; i < 8; i++) { const u = 0.35 + i * 3.2; f.shop(u + 0.2, u + 3, 5.4, 7.2, { n: 3, frame: "#d9d8d2", d: 0.04, t: 0.07 }); f.box(u - 0.15, u + 0.15, f === west ? 4 : 0, 7.3, 0.12, WHITE); } }
  for (let i = 0; i < 6; i++) { const u = 0.4 + i * 3.7; aisle.shop(u, u + 3.3, i === 1 ? 0.9 : 1.6, 3.5, { n: 3, over: 0.6, frame: "#d9d8d2", d: 0.05, t: 0.08 }); } aisle.door(5.75, 1.9, 0.9, 3.1, DARK, { pane: GLASS, leaves: 2, d: 0.1 }); aisle.box(0, 22.6, 3.55, 3.95, 0.08, "#e6e6e1");
  // The low part.
  const low = [[-8.2, -22.6], [-8.2, -28.4], [-7.4, -28.4], [-7.4, -33.5], [0.3, -33.5], [0.3, -36.4], [13.4, -36.4], [13.4, -26], [4.4, -26], [4.4, -22.6]], top = ([x]) => (x < 9.2 ? 4.35 + (x + 8.2) * 0.09 : 5.92 - (x - 9.2) * 0.09);
  s.add(low.map((p) => p).reduce((r, [x, y]) => { const a = (EAST[2] * Math.PI) / 180; return [...r, [EAST[0] + x * Math.cos(a) - y * Math.sin(a), EAST[1] + x * Math.sin(a) + y * Math.cos(a)]]; }, []), -0.8, 4, LIGHTER);
  for (const r of [[[-8.4, -28.4], [4.4, -28.4], [4.4, -22.5], [-8.4, -22.5]], [[-7.6, -33.7], [0.3, -33.7], [0.3, -28.4], [-7.6, -28.4]], [[0.3, -36.4], [4.4, -36.4], [4.4, -28.4], [0.3, -28.4]], [[4.4, -36.4], [9.2, -36.4], [9.2, -26.1], [4.4, -26.1]], [[9.2, -36.4], [13.5, -36.4], [13.5, -26.1], [9.2, -26.1]]]) plane(r, 3.85, top, SHINGLE, SHEET);
  flat([[13.4, -36.4], [18.2, -36.4], [18.2, -26], [13.4, -26]], 4.25, LIGHTER, { base: -0.8, roof: "#8b8983", edge: "#e6e6e1", high: 0.12, fascia: 0.4 }); block(8.3, 12.6, -28.3, -26, 5, 7.6, "#9fb0ba", { windows: "glass", roofColor: "#9fb3c2" }); block(15.3, 17.6, -28.2, -26, 4, 7, "#9fb0ba", { windows: "glass", roofColor: "#9fb3c2" }); block(13, 14.8, -26.8, -25.7, 6, 10.3, LIGHTER);
  const [w1, , w2, s1] = low.map((p, i) => wall(low[(i + 1) % low.length], p)); void w1; const front = wall([-8.2, -22.6], [-8.2, -28.4]), way = wall([-7.4, -28.4], [-7.4, -33.5]), south = wall([-7.4, -33.5], [0.3, -33.5]), north = wall([0, -22.6], [-8.2, -22.6]); void w2; void s1;
  front.win(3, 3.2, 1.8, 3.4, { cols: 3, frame: FRAME, d: 0.05 }); way.shop(0.5, 4.6, 0.95, 3.6, { n: 4, over: 0.7, frame: DARK, d: 0.05, t: 0.09 }); way.door(2.6, 2, 0.95, 2.9, DARK, { pane: GLASS, leaves: 2, d: 0.1 }); for (const u of [2, 5.4]) south.win(u, 2, 1.8, 3.4, { cols: 2, frame: FRAME, d: 0.05 }); for (const u of [2.4, 5.6]) north.win(u, 2, 1.8, 3.4, { cols: 2, frame: FRAME, d: 0.05 });
  // The glazed room, under a flat roof with a broad white edge.
  const room = [[-0.1, -49.7], [18.8, -49.7], [18.8, -36.4], [-0.1, -36.4]]; flat(room, 6, LIGHTER, { base: -0.8, roof: "#8e9088", edge: WHITE, high: 0.2, fascia: 0.75, out: 0.35, thick: 0.35 }); const [rs, re, rn, rw] = room.map((p, i) => wall(p, room[(i + 1) % 4]));
  rw.panel(0.3, 12, 0.9, 5.2, "#dcdcd6", 0.03); rw.shop(0.4, 11.4, 2.35, 5.2, { n: 7, over: 1.25, frame: "#e3e4e0", pane: "#5f6d75", d: 0.06, t: 0.12 }); for (const u of [1.9, 5.1, 8.3]) rw.post(u, -0.9, 0.9, 5.2, "#3f6fa8", 0.16, 10); for (const [f, spans] of [[rs, [[1, 5.4], [6.4, 10.8], [11.8, 16.2]]], [re, [[1.2, 5.6], [7.4, 11.8]]]]) for (const [a, b] of spans) f.shop(a, b, 2.35, 5.2, { n: 3, over: 1.25, frame: "#e3e4e0", pane: "#5f6d75", d: 0.06, t: 0.12 }); void rn;
  for (const [x, y] of [[5.2, -37], [4.8, -38], [9.3, -39.3], [8.8, -40.3], [13.2, -41.5], [12.6, -42.6]]) e.add(e.ring(x, y, 0.16, 8), 5.6, 6.3, "#d9dbd9");
  return s.done({ id: "w193561886", name: "Lambertus-Schule, Ostflügel", photos: PHOTOS, notes: "The glazed room follows a photo of the school. The east side stands behind trees, so its windows are estimated." });
}
