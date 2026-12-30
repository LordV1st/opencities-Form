// The Gesamtschule at its second site, Bultstraße: the brick house with its light attic, the gray hall beside it, the low house for the arts and crafts, and the pavilions for the afternoon.
// Heights count from 88 m above the sea, the level of the yard.
import { GLASS, inset, site, WHITE } from "./oelde-schule-kit.mjs";

const { max, min } = Math;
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

/** The low house beside the hall. Its roof is planted. */
export function gesamtschule_technikhaus() {
  const s = BULT.draw(), { wall } = s, ring = [[-2, -12.3], [17.2, -12.3], [17.2, 0.3], [16.5, 0.3], [16.5, 5.5], [17.2, 5.5], [17.2, 18.2], [16.5, 18.2], [16.5, 23.4], [17.2, 23.4], [17.2, 46.4], [-2, 46.4], [-2, 23.4], [-1.2, 23.4], [-1.2, 18.2], [-2, 18.2], [-2, 5.5], [-1.2, 5.5], [-1.2, 0.3], [-2, 0.3]];
  s.add(ring, -1.2, 2.95, "#a8544a", { roofColor: "#a19d92" });
  s.flat([[-2, -12.3], [17.2, -12.3], [17.2, 46.4], [-2, 46.4]], 3.27, "#c9ccca", { base: 2.85, roof: "#a19d92", edge: "#c9ccca", fascia: 0.36, high: 0.2, out: 0.06, thick: 0.35 });
  s.add([[-0.9, -11.2], [16.1, -11.2], [16.1, 45.3], [-0.9, 45.3]], 3, 3.12, "#6b6459", { roofColor: "#6e675a" });
  s.lights([[7.5, 36.9], [7.5, 23], [7.5, 20.1], [7.5, 4.5], [7.5, 1.5]], 2, 1.9, 3.15, { glass: "#e3e8e9", high: 0.4 }); for (const [x, y] of [[10.5, 31], [10.5, 12], [4.4, 26], [11.8, -6], [12.5, 41]]) s.add(s.ring(x, y, 0.17, 8), 3, 3.75, "#d6d8d6");
  const south = wall([-2, -12.3], [17.2, -12.3]), north = wall([17.2, 46.4], [-2, 46.4]), dark = "#4a4f55", frame = "#e4e5e1";
  south.panel(6.9, 12.4, -0.6, 2.75, dark, 0.03); south.door(9.7, 1.9, -0.65, 2.3, dark, { pane: GLASS, leaves: 2, d: 0.08 }); for (const u of [7.75, 11.55]) south.win(u, 1.35, 0.7, 2.35, { cols: 1, frame, d: 0.06, t: 0.09 }); south.panel(0.6, 2.6, 2.2, 2.65, "#e6e6e2", 0.04);
  for (const u of [2.6, 7.4, 12.4]) north.win(u, 1.6, 0.9, 2.4, { cols: 2, frame, d: 0.05, t: 0.09 });
  // Along both sides fields of windows between brick, and dark panels where the walls step back.
  for (const [p, q, side] of [[[17.2, -12.3], [17.2, 0.3], 1], [[17.2, 5.5], [17.2, 18.2], 1], [[17.2, 23.4], [17.2, 46.4], 1], [[-2, 46.4], [-2, 23.4], -1], [[-2, 18.2], [-2, 5.5], -1], [[-2, 0.3], [-2, -12.3], -1]]) {
    const f = wall(p, q), many = f.long > 20 ? [[1.6, 5.4], [6.6, 10.4], [15.2, 19]] : [[1.2, 5], [6.6, 10.4]];
    for (const [u0, u1] of many) { f.panel(u0 - 0.15, u1 + 0.15, -0.2, 0.75, dark, 0.03); f.shop(u0, u1, 0.75, 2.5, { n: 3, frame, d: 0.05, t: 0.09 }); }
    if (f.long > 20) f.door(side > 0 ? 12.9 : 13, 1.1, -0.3, 2.1, "#d5d7d4", { d: 0.05 });
  }
  for (const [p, q] of [[[16.5, 0.3], [16.5, 5.5]], [[16.5, 18.2], [16.5, 23.4]], [[-1.2, 5.5], [-1.2, 0.3]], [[-1.2, 23.4], [-1.2, 18.2]]]) { const f = wall(p, q); f.panel(0, f.long, -0.3, 2.85, "#d9dcda", 0.03); f.door(2.6, 1.9, -0.3, 2.2, dark, { pane: GLASS, leaves: 2, d: 0.07 }); for (const u of [0.75, 4.45]) f.win(u, 0.95, 0.2, 2.3, { cols: 1, frame: dark, d: 0.06, t: 0.08 }); }
  return s.done({ id: "w1115962928", name: "Gesamtschule Oelde, Technikhaus", notes: `${NOTE} The doors and the west side, which lies in the shade there, are estimated.` });
}

/** The pavilions have a grid of their own, because they stand a little askew to the brick house. Heights count from 87 m. */
export const PAVILIONS = site(441562.362, 5742232.936, -15.5, 87);
const BOARD = "#b3b6b0", EDGE = "#eef0ee", ROOF = "#83898a", STONE = "#92847b";

/** The covered way between the two houses, from x0 to x1. Each house draws the half beside it. */
const way = (s, x0, x1) => {
  s.flat([[x0, 9.9], [x1, 9.9], [x1, 13], [x0, 13]], 3.05, EDGE, { roof: "#7f796c", base: 2.6, high: 0.15, fascia: 0.42, out: 0.05, thick: 0.28 }); s.block(x0, x1, 12.75, 12.95, 0, 2.65, "#c3c5c1");
  const f = s.wall([x0, 9.9], [x1, 9.9]); for (const u of [0.4, 3.35, 6.3]) f.post(u, -0.25, 0, 2.65, "#6d7376", 0.07);
};

export function gesamtschule_ganztag() {
  const s = PAVILIONS.draw(), { wall } = s, box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const low = (ring, top, color = BOARD, roof = ROOF, o = {}) => s.flat(ring, top, color, { roof, edge: EDGE, high: 0.18, fascia: 0.32, out: 0.05, thick: 0.28, ...o });
  // The corridors between the rooms.
  low([[-3.6, -30], [5.1, -30], [5.1, -24.6], [9.9, -24.6], [9.9, -21.6], [4.9, -21.6], [4.9, -13.2], [9.8, -13.2], [9.8, -10.3], [4.8, -10.3], [4.8, -1.8], [13.5, -1.8], [13.5, 1.8], [6.4, 1.8], [-2.4, 1.8], [-2.4, -17], [-3.6, -17]], 3.05);
  low(box(1.9, 10, 15.2, 13.9), 3.55); low(box(0.4, 13.9, 12, 28.3), 3.45, BOARD, "#858a78");
  // Each room has a roof that rises toward the corridor, with a strip of windows on top of that side. Two rooms are plain.
  const room = (x0, x1, y0, y1, rise, flat = 3.55) => {
    low(box(x0, y0, x1, y1), flat + 0.25, BOARD, ROOF);
    if (rise) {
      const [a, b] = rise > 0 ? [x1 - 2.9, x1] : [x0, x0 + 2.9], top = ([x]) => flat + 0.05 + 1.2 * (rise > 0 ? (x - a) / (b - a) : (b - x) / (b - a));
      s.plane([[a, y0 + 0.05], [b, y0 + 0.05], [b, y1 - 0.05], [a, y1 - 0.05]], flat - 0.1, top, EDGE, ROOF);
      const f = rise > 0 ? wall([x1, y0], [x1, y1]) : wall([x0, y1], [x0, y0]); f.panel(0, f.long, 3, flat + 1.28, "#dfe2e0", 0.06); f.shop(0.3, f.long - 0.3, flat + 0.05, flat + 1, { n: 6, frame: "#eceeec", pane: "#6d7c85", d: 0.1, t: 0.08 });
    }
    for (const f of rise >= 0 ? [wall([x0, y1], [x0, y0])] : [wall([x1, y0], [x1, y1])]) { f.shop(0.45, f.long - 0.45, 0.95, 2.6, { n: 6, frame: "#e7e9e5", d: 0.05, t: 0.12 }); f.panel(0, f.long, 2.95, 3.5, "#9ea19c", 0.05); f.panel(0.35, f.long - 0.35, 0.3, 0.85, "#9ea19c", 0.03); }
    return [wall([x0, y0], [x1, y0]), wall([x1, y1], [x0, y1])];
  };
  room(-6.4, 2.1, -14, -5.6, 1); room(-6.4, 2.1, -25.3, -17, 1); const [south] = room(-6.4, 2.4, -36.8, -28.4, 0, 3.6);
  room(4.8, 13.4, -10.3, -1.8, -1, 3.65); room(4.9, 13.6, -21.6, -13.2, -1, 3.65); const [end] = room(5.1, 13.7, -33.2, -24.6, -0.1 * 0, 3.75);
  room(6.4, 15.1, 1.8, 10.2, -1, 4); room(3.4, 12, 13.8, 22.2, -1, 4);
  for (const f of [south, end]) for (const u of [2.3, 5.9]) f.win(u, 1.9, 0.95, 2.6, { cols: 2, frame: "#e7e9e5", d: 0.05, t: 0.1 });
  { const f = wall([13.7, -33.2], [13.7, -24.6]); f.shop(0.45, 8.1, 0.95, 2.6, { n: 6, frame: "#e7e9e5", d: 0.05, t: 0.12 }); }
  // The northern end.
  low(box(3.4, 28.3, 14.2, 42.4), 4.3, BOARD, "#877f72"); low(box(8, 28, 17.7, 35.3), 4.45, BOARD, "#8a8172"); s.plane(box(8, 28.05, 10.6, 35.25), 4, ([x]) => 5.25 - (x - 8) * 0.4, EDGE, ROOF);
  { const n = wall([14.2, 42.4], [3.4, 42.4]), e = wall([17.7, 28], [17.7, 35.3]), w = wall([3.4, 42.4], [3.4, 30.2]); n.door(3, 1.9, 0, 2.2, "#5b6468", { pane: GLASS, leaves: 2, d: 0.06 }); for (const u of [6.2, 8.9]) n.win(u, 1.8, 0.95, 2.6, { cols: 2, frame: "#e7e9e5", d: 0.05 }); e.shop(0.5, 6.8, 0.95, 2.6, { n: 5, frame: "#e7e9e5", d: 0.05, t: 0.12 }); for (const u of [2, 5, 8]) w.win(u, 1.6, 0.95, 2.6, { cols: 2, frame: "#e7e9e5", d: 0.05 }); }
  // The hall in the middle, with a roof that rises to the east.
  s.add([[-12.7, 13], [-8.7, 13], [-8.7, 4.8], [-2, 4.8], [-2, 16], [-6.4, 16], [-6.4, 20.8], [-12.7, 20.8]], 0, 4.35, BOARD, { roofColor: ROOF }); for (const [p, q] of [[[-6.4, 20.8], [-12.7, 20.8]], [[-12.7, 20.8], [-12.7, 13]], [[-12.7, 13], [-8.7, 13]], [[-8.7, 13], [-8.7, 5]]]) { const f = wall(p, q); f.box(0, f.long, 4.2, 4.6, 0.05, EDGE, { back: -0.28 }); }
  s.plane(box(-2.2, -2.2, 1.9, 13.9), 0, ([x]) => 4.75 + max(0, min(1, (x + 1.2) / 2)) * 1, EDGE, ROOF);
  { const f = wall([-6.4, 20.8], [-12.7, 20.8]), g = wall([-12.7, 20.8], [-12.7, 13]); f.shop(0.4, 5.9, 0.2, 3.6, { n: 4, over: 0.9, frame: "#dfe3e4", d: 0.05, t: 0.1 }); f.door(3.1, 1.9, 0.1, 2.5, "#dfe3e4", { pane: GLASS, leaves: 2, d: 0.1 }); g.shop(0.4, 2.8, 0.2, 3.4, { n: 2, frame: "#dfe3e4", d: 0.05 }); }
  // The two taller parts: one with light plaster toward the garden, and one with the chimney.
  low([[-6.5, 16], [-3.3, 16], [-3.3, 13.7], [0.4, 13.7], [0.4, 35.2], [-6.5, 35.2]], 7.8, "#c4bcae", "#8d9292");
  { const e = wall([0.4, 13.7], [0.4, 35.2]), n = wall([0.4, 35.2], [-6.5, 35.2]), w = wall([-6.5, 35.2], [-6.5, 16]); e.wins([8.7, 13.1, 17.7], 1.5, 5, 6.45, { cols: 2, frame: EDGE, d: 0.05, t: 0.12 }); n.win(5.7, 1.5, 1.5, 4, { cols: 1, rows: [0.5], frame: EDGE, d: 0.05, t: 0.12 }); for (const [u0, u1] of [[0.6, 4], [7.5, 12]]) { w.shop(u0, u1, 4.9, 6.9, { n: 3, frame: EDGE, d: 0.05, t: 0.1 }); w.shop(u0, u1, 1.1, 3.6, { n: 3, frame: EDGE, d: 0.05, t: 0.1 }); } }
  low([[-19.7, -2.9], [-15, -2.9], [-15, -1], [-8.6, -1], [-8.6, -5.6], [-2.4, -5.6], [-2.4, 5.1], [-19.7, 5.1]], 7.45, STONE, "#7d766c");
  { const sw = wall([-15, -1], [-8.6, -1]), se = wall([-8.6, -5.6], [-2.4, -5.6]), w = wall([-19.7, 5.1], [-19.7, -2.9]); sw.shop(0.4, 6, 4.2, 6.6, { n: 4, over: 1, frame: "#d9dcda", d: 0.05, t: 0.1 }); sw.shop(0.4, 6, 0.1, 2.8, { n: 4, frame: "#5b6468", d: 0.05, t: 0.08 }); se.panel(1.7, 6.1, 4.1, 4.75, EDGE, 0.05); w.win(6.2, 1.2, 4.6, 6, { cols: 1, frame: EDGE, d: 0.05 }); }
  s.add(s.ring(-17.3, 1.2, 1.15, 10), 7, 7.6, "#4c5052"); s.add(s.ring(-17.3, 1.2, 0.8, 10), 7.6, 8.35, "#5a5f61"); s.add(s.ring(-17.3, 1.2, 0.5, 10), 8.35, 8.6, "#8f9497"); s.block(-0.9, 0.2, -4.4, -3.4, 2.8, 3.6, EDGE); s.block(-0.7, 0, -4.2, -3.6, 3.6, 3.68, "#a9b6bd", { windows: "glass" });
  low(box(-22.4, -2.9, -19.7, 0.5), 4.6, STONE, "#7d766c");
  s.lights([[-1.8, -19.5]], 1.4, 2.6, 3.6);
  // A roof on posts keeps the way to the hall dry.
  low(box(-22, -5.8, -8.6, -2.9), 3.6, EDGE, "#a7acad", { base: 3.2, high: 0.12, fascia: 0.45 }); { const f = wall([-22, -5.8], [-8.6, -5.8]); for (const u of [0.3, 3, 6.3, 9.5, 12.9]) f.post(u, -0.35, 0, 3.25, "#6d7376", 0.07); }
  const back = wall([-22, -2.9], [-15, -2.9]); back.shop(2.6, 6.8, 0.1, 2.9, { n: 3, frame: "#5b6468", d: 0.05, t: 0.08 });
  // The parts around the small court.
  low([[-22.4, 5.1], [-8.7, 5.1], [-8.7, 8.7], [-12.7, 8.7], [-12.7, 12.9], [-22.4, 12.9]], 3.15, BOARD, "#5f6567"); { const f = wall([-22.4, 10], [-22.4, 5.1]); f.shop(0.5, 4.4, 0.1, 2.7, { n: 3, frame: "#dfe3e4", d: 0.05 }); }
  way(s, -30.3, -22.4);
  return s.done({ id: "w35670993", name: "Gesamtschule Oelde, Ganztagszentrum", notes: `${NOTE} The doors and the west sides, which lie in the shade there, are estimated.` });
}

export function gesamtschule_ganztag_west() {
  const s = PAVILIONS.draw(), { wall } = s, ring = [[-50.3, -4.5], [-38.2, -4.5], [-38.2, 4], [-41.3, 4], [-41.3, 7.9], [-47.5, 7.9], [-47.5, 4], [-50.3, 4]];
  s.flat(ring, 4.75, "#8f8a86", { roof: "#85807a", edge: EDGE, high: 0.18, fascia: 0.4, out: 0.06, thick: 0.28 }); s.flat([[-50.3, 4], [-38.2, 4], [-38.2, 18.4], [-50.3, 18.4]], 3.05, "#d3d3cd", { roof: "#7d7469", edge: EDGE, high: 0.18, fascia: 0.36, out: 0.05, thick: 0.28 });
  const south = wall([-50.3, -4.5], [-38.2, -4.5]), east = wall([-38.2, -4.5], [-38.2, 18.4]), north = wall([-38.2, 18.4], [-50.3, 18.4]), west = wall([-50.3, 4], [-50.3, -4.5]);
  south.shop(0.3, 11.8, 1.5, 3.05, { n: 10, frame: "#d9dcda", d: 0.05, t: 0.09 }); south.panel(0, 12.1, 1.15, 1.45, EDGE, 0.1); south.panel(0, 12.1, 3.7, 4.05, EDGE, 0.08); south.panel(0, 12.1, 3.1, 3.7, "#6c6864", 0.05);
  east.win(1.4, 1.4, 1.1, 2.7, { cols: 1, frame: EDGE, d: 0.05, t: 0.1 }); east.win(6.2, 1.2, 1.1, 2.7, { cols: 1, frame: EDGE, d: 0.05, t: 0.1 }); east.door(11, 1.9, 0, 2.2, "#5b6468", { pane: GLASS, leaves: 2, d: 0.06 }); for (const u of [3.4, 8.6]) north.win(u, 1.4, 1.1, 2.35, { cols: 2, frame: EDGE, d: 0.05, t: 0.1 }); west.shop(5.4, 8, 1.7, 3.2, { n: 2, frame: EDGE, d: 0.05 });
  way(s, -38.15, -30.3);
  return s.done({ id: "w348385479", name: "Gesamtschule Oelde, Haus am Ganztagszentrum", notes: `${NOTE} The doors are estimated.` });
}
