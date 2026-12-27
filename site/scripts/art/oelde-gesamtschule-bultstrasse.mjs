// The Gesamtschule at its second site, Bultstraße: the brick house with its light attic, the gray hall beside it, the low house for the arts and crafts, and the pavilions for the afternoon.
// Heights count from 88 m above the sea, the level of the yard.
import { GLASS, inset, site, WHITE } from "./oelde-schule-kit.mjs";

export const BULT = site(441471.498, 5742171.344, -25.8, 88);
const BRICK = "#8f463a", ATTIC = "#d6d8d5", BAND = "#eceae4", CLAD = "#a5a9a7", FLAT = "#9aa1a3";
const NOTE = "The school's pages show no outside view, so the walls follow the state's 3D mesh and aerial photos alone.";

export function gesamtschule_bultstrasse() {
  const s = BULT.draw(), { wall } = s;
  const ring = [[-57.4, -57], [-57.4, -47.1], [-12.7, -47.1], [-12.7, -36], [-22.2, -36], [-22.2, -22.6], [-33, -22.6], [-33, -36], [-57.4, -36], [-57.4, -22.6], [-67.9, -22.6], [-67.9, -31.7], [-79.3, -31.7], [-79.3, -40.1], [-67.9, -40.1], [-67.9, -57]];
  s.add(ring, 0, 8.75, BRICK); const attic = inset(ring, 0.45); s.flat(attic, 12.05, ATTIC, { base: 8.7, roof: FLAT, edge: "#c3c9cb", fascia: 0.3, out: 0.12, high: 0.22, thick: 0.5 });
  const walls = ring.map((p, i) => wall(p, ring[(i + 1) % ring.length])), high = attic.map((p, i) => wall(p, attic[(i + 1) % ring.length]));
  walls.forEach((f, i) => { if (i !== 7) f.box(-0.06, f.long + 0.06, 8.6, 9.35, 0.1, BAND, { back: -0.5 }); });
  const [a, b, c, d, e, f, , , , j, , , , n, o] = walls;
  const row = (w, from, to, floors = [2.2, 5.85], tall = 1.95) => { for (const z of floors) { w.shop(from, to, z, z + tall, { n: Math.max(1, Math.round((to - from) / 1.17)), over: 0.6, frame: "#e2e3de", d: 0.03, t: 0.09 }); w.box(from - 0.08, to + 0.08, z - 0.16, z, 0.12, BAND); } };
  for (const [p, q] of [[0.7, 2], [4.1, 11.2], [13, 14.3], [17, 24], [26.3, 27.5], [29.6, 36.7]]) row(b, p, q);
  for (const [p, q] of [[4.1, 11.2], [17, 24], [29.6, 36.7], [39.5, 42.2]]) b.shop(p, q, -0.35, 0.45, { n: Math.round((q - p) / 1.2), frame: "#e2e3de", d: 0.03 });
  b.door(26.9, 1.9, -0.3, 1.85, "#c9ccc9", { pane: GLASS, leaves: 2, d: 0.05 }); b.canopy(25.6, 28.2, 2.05, 1.2, "#c6cac9");
  // The attic has strips of windows toward the yard.
  for (const [p, q] of [[3.4, 23.2], [26, 27], [29.8, 41.4]]) high[1].shop(p, q, 10.85, 11.7, { n: Math.max(1, Math.round((q - p) / 1.2)), frame: "#aab2b5", d: 0.04, t: 0.05 }); high[13].shop(1.2, 9, 10.85, 11.7, { n: 6, frame: "#aab2b5", d: 0.04, t: 0.05 });
  for (const u of [2.7, 5.5, 9.1]) for (const z of [2.9, 6.5]) a.win(u, 1, z, z + 1.35, { cols: 1, d: 0.03, t: 0.09 });
  row(c, 2, 9.2, [2, 5.7]); c.shop(2, 9.2, -0.6, 0.35, { n: 6, frame: "#e2e3de", d: 0.03 });
  d.door(4.6, 1.2, -0.7, 1.6, "#c9ccc9", { pane: GLASS, d: 0.05 }); row(e, 1.9, 7.9, [2.1, 5.9]); row(f, 1.7, 8.7, [2.2, 5.9]); f.shop(1.7, 8.7, -0.6, 1, { n: 6, frame: "#e2e3de", d: 0.03 }); row(j, 1.2, 8.6, [2.2, 5.9]); row(n, 2.5, 7.2, [2.2, 5.9], 1.6);
  // Between the two northern ends a light front with long windows closes the court. Plants grow on its roof.
  s.flat([[-57.4, -36], [-33, -36], [-33, -28.4], [-57.4, -28.4]], 8.6, "#d3d9dc", { roof: "#7b7a55", edge: "#c3c9cb", fascia: 0.35 });
  const court = wall([-33, -28.4], [-57.4, -28.4]); for (const [p, q] of [[0.5, 8.9], [9.7, 13.9], [14.7, 23.6]]) { row(court, p, q, [2.25, 5.9]); court.shop(p, q, -1.7, 0.4, { n: Math.round((q - p) / 1.2), over: 0.6, frame: "#e2e3de", d: 0.03 }); }
  // Toward the west a tall field of glass lights the stairs, and the school's sign hangs beside it.
  for (const [z0, z1] of [[1.6, 4.4], [4.6, 7], [7.2, 8.5]]) o.shop(1.2, 7, z0, z1, { n: 5, frame: "#cfd6d9", pane: "#5b6c77", d: 0.05 });
  o.circles(10.6, 7.35, [[0.85, "#f0f0ec"], [0.52, BRICK]], BRICK, 0.03, { n: 14 }); o.words("GESAMTSCHULE", 11.75, 7.35, 0.44, "#f0f0ec", { d: 0.08, wide: 0.5 }); o.words("OELDE", 9.8, 5.6, 0.42, "#f0f0ec", { d: 0.08, wide: 0.55 });
  s.lights([[-59, -42.3]], 1.6, 1.4, 11.8); s.lights([[-25.9, -37.8]], 1.6, 1.2, 11.8); for (const [x, y] of [[-46, -41.6], [-46, -43], [-33.2, -41.6], [-33.2, -43], [-23.9, -41.6], [-14.6, -40.6], [-14.6, -42], [-64, -37], [-63, -54.6], [-61.8, -54.6], [-62, -24.4]]) s.add(s.ring(x, y, 0.16, 8), 11.7, 12.35, "#5f6467");

  // The low part that joins the brick house and the hall, glazed on the ground floor.
  s.flat([[-69.8, -71], [-53.3, -71], [-53.3, -57], [-69.8, -57]], 6.78, CLAD, { roof: "#8b8c84", edge: "#b9bebd", fascia: 0.35 });
  const lobby = wall([-53.3, -71], [-53.3, -57]), rear = wall([-69.8, -57], [-69.8, -63.7]);
  lobby.shop(4.8, 13.8, 5, 6.3, { n: 11, frame: "#e2e3de", d: 0.04, t: 0.1 }); lobby.panel(0.3, 13.8, 4, 4.85, "#c4c8c6", 0.05); lobby.shop(0.4, 13.7, 0, 3.4, { n: 9, over: 0.9, frame: "#dfe2df", pane: "#4b5a62", d: 0.05, t: 0.1 }); lobby.canopy(0.2, 13.9, 3.95, 1.1, "#c9cecd", { thick: 0.4 });
  lobby.door(7.2, 1.9, 0, 2.45, "#dfe2df", { pane: GLASS, leaves: 2, d: 0.1 }); rear.shop(0.5, 6, 4.9, 6.2, { n: 5, frame: "#e2e3de", d: 0.04 });

  // The hall: gray boards, and windows in pairs on two floors.
  const hall = [[-81.4, -102.6], [-47, -102.6], [-47, -71], [-69.8, -71], [-69.8, -63.7], [-81.4, -63.7]]; s.flat(hall, 7.5, CLAD, { roof: "#80877f", edge: "#b9bebd", fascia: 0.4, out: 0.08 });
  s.flat([[-47, -93], [-39.4, -93], [-39.4, -73.6], [-47, -73.6]], 3.72, CLAD, { roof: "#6b6f72", edge: "#b9bebd", fascia: 0.35, out: 0.08 });
  s.saddle({ x0: -75, x1: -52.4, y0: -94, y1: -75.2, base: 7.1, left: 7.55, top: 8.42, ridge: -63.8, eaves: 0, out: [0, 0], wall: "#878d86", tile: "#828981" });
  s.lights([-67.8, -63.8, -59.8].flatMap((x) => [-79.1, -83.4, -87.7, -92].map((y) => [x, y])), 2.1, 1.9, 8.15, { glass: "#dfe6e8", high: 0.35 });
  const [hs, he, , , hn, hw] = hall.map((p, i) => wall(p, hall[(i + 1) % 6])), annex = wall([-39.4, -93], [-39.4, -73.6]);
  const pairs = (w, from, many, floors, step = 2.4) => { for (const z of floors) { for (let i = 0; i < many; i++) w.win(from + i * step, 1.85, z, z + 1.55, { cols: 2, d: 0.04, t: 0.15, frame: "#e6e7e3" }); w.box(from - 1.05, from + (many - 1) * step + 1.05, z - 0.42, z - 0.04, 0.05, "#dfe1dd"); } };
  for (const [w, u0, u1] of [[hs, 0, hs.long], [hw, 7, 29.6], [hn, 1, 10.8]]) for (const z of [3.35, 0.35]) w.panel(u0, u1, z, z + 0.55, "#8f9492", 0.03);
  pairs(hs, 1.85, 14, [1.35, 4.8]); pairs(hw, 8.4, 9, [1.35, 4.8]); pairs(hw, 33.2, 3, [1.35]); pairs(hn, 2.4, 4, [1.35, 4.8]); pairs(he, 11.2, 4, [4.8]); pairs(he, 25.6, 2, [4.8]); pairs(annex, 1.35, 8, [1.25]);
  return s.done({ id: "w323952194", name: "Gesamtschule Oelde, Standort Bultstraße", notes: `${NOTE} Doors, the division of the windows and the lettering of the sign are estimated.` });
}

export function gesamtschule_bultstrasse_unterstand() {
  const s = BULT.draw(), { wall } = s, ring = [[-20.6, -60.9], [-19.4, -78.7], [-14, -78.5], [-10.4, -60.4]];
  s.plane(ring, 1.72, ([x]) => 1.95 + (x + 15) * 0.012, "#c9cdcc", "#dfe3e4");
  const [west, south, , north] = ring.map((p, i) => wall(p, ring[(i + 1) % 4]));
  for (let i = 0; i < 6; i++) west.box(0.1 + i * 3.5, 0.24 + i * 3.5, -3, 1.75, -0.05, "#7a7f81", { back: -0.2 }); for (const f of [south, north]) f.box(0.1, f.long - 0.1, -3, 1.6, -0.06, "#9d968c", { back: -0.16 });
  const back = wall([-14.1, -78.4], [-10.5, -60.6]); back.box(0.1, back.long - 0.1, -3, 1.7, -0.06, "#9d968c", { back: -0.16 });
  return s.done({ id: "w348383669", name: "Gesamtschule Oelde, Unterstand", notes: `${NOTE} What is under the roof can't be seen from above, so its posts and boards are estimated.` });
}
