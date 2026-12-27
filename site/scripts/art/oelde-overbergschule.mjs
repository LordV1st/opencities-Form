// The Overbergschule in Marienstraße: the long classroom wing with the low one beside it, the glazed link, the dark block for the afternoon and the gym.
// Heights count from 98.6 m above the sea, and the yard lies about 1.2 m over that.
import { GLASS, site, WHITE } from "./oelde-schule-kit.mjs";

export const OVERBERG = site(440392.861, 5741299.734, -22, 98.6);
const PHOTOS = ["https://www.overbergschule-oelde.de/unsere-schule/", "https://www.overbergschule-oelde.de/unsere-schule/bildergalerie/"];
const PLASTER = "#dfe0dc", STRIP = "#a4a8a7", FASCIA = "#7d8183", FIBRE = "#696c70", DARK = "#4b5153", BRICK = "#6a5a55", FOOT = "#a0a19c", YELLOW = "#d9b13c", RED = "#b5483c";
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

export function overbergschule() {
  const s = OVERBERG.draw(), { block, wall, wall: w } = s;
  // The classroom wing: three floors under a nearly flat gable. Its middle and north part stand a little farther east.
  const roof = { wall: PLASTER, tile: FIBRE, board: FASCIA, left: 10.15, top: 10.98, eaves: 0.35, step: 0.2 };
  s.saddle({ ...roof, x0: -20.6, x1: -9.5, y0: -24.6, y1: 28, out: [0.2, 0] });
  s.saddle({ ...roof, x0: -20.6, x1: -6.8, y0: 28, y1: 39.6, ridge: -15, out: [0, 0] });
  s.saddle({ ...roof, x0: -17.2, x1: -6.8, y0: 39.6, y1: 63.8, out: [0, 0.2] });
  const fascia = (f, u0 = 0, u1 = f.long) => f.box(u0, u1, 9.86, 10.14, 0.36, FASCIA);
  // Every classroom has one narrow stack of panels toward the yard, with a window on each floor.
  const stack = (f, u, floors, width = 2.25) => {
    f.panel(u - width / 2, u + width / 2, Math.min(...floors) - 1.9, 9.85, STRIP);
    for (const z of floors) { f.win(u, width - 0.1, z, z + 1.25, { cols: 3, d: 0.05 }); f.panel(u - width / 2, u + width / 2, z - 0.85, z - 0.06, WHITE, 0.055); }
  };
  const e1 = w([-9.5, -24.6], [-9.5, -7.5]), e2 = w([-6.8, 28], [-6.8, 63.8]), e3 = w([-9.5, -7.5], [-9.5, 28]);
  stack(e1, 10.4, [8, 4]);
  e2.box(8.3, 10.5, 6.6, 9.85, 0.03, STRIP); e2.win(9.4, 2.1, 8, 9.25, { cols: 3, d: 0.05 }); e2.panel(8.3, 10.5, 7.15, 7.94, WHITE, 0.055);
  for (const u of [19.65, 29.2]) stack(e2, u, [8, 4]);
  for (const u of [3.1, 12.6, 22.1, 32]) { e3.panel(u - 1.1, u + 1.1, 6.2, 9.85, STRIP); e3.win(u, 2.1, 8, 9.25, { cols: 3, d: 0.05 }); e3.panel(u - 1.1, u + 1.1, 7.15, 7.94, WHITE, 0.055); }
  for (const f of [e1, e2, e3]) fascia(f);
  e1.panel(0, e1.long, 0, 1.75, FOOT, 0.02); e2.panel(11.5, e2.long, 0, 1.75, FOOT, 0.02);
  for (const [f, u] of [[e1, 0.35], [e1, 16.7], [e2, 11.4], [e2, 27.6], [e2, 35.5], [e3, 10.9], [e3, 28.6]]) f.pipe(u, f === e3 || u < 11.45 && f === e2 ? 5 : 0, 9.9, "#8b8f92");
  // Toward Marienstraße each floor is one long strip of windows over a white band, between tall windows of the stairs.
  const west = w([-20.6, 39.6], [-20.6, -24.6]), far = w([-17.2, 63.8], [-17.2, 39.6]);
  const strips = (f, spans) => { for (const [a, b] of spans) for (const z of [2.3, 5.55, 8.55]) { f.shop(a, b, z, z + 1.4, { n: Math.round((b - a) / 1.25), frame: "#e4e4e0", pane: GLASS, d: 0.04, t: 0.06 }); f.panel(a, b, z - 0.95, z - 0.02, WHITE, 0.05); } };
  const stairs = (f, spans) => { for (const [a, b] of spans) range(5, (i) => f.shop(a, b, 2.4 + i * 1.5, 3.86 + i * 1.5, { n: Math.round((b - a) / 0.95), frame: "#cfd1cf", d: 0.05, t: 0.07 })); };
  strips(west, [[5.8, 10.6], [13.2, 17], [19, 25.2], [26, 34.6], [35.4, 44.4], [45.2, 57.8]]); stairs(west, [[0.4, 5.1], [58.4, 63.2]]);
  strips(far, [[1, 9], [9.8, 15.5], [16.3, 23.6]]);
  for (const f of [west, far]) { fascia(f); f.panel(0, f.long, 0, 1.3, FOOT, 0.02); }
  for (const u of [12, 17.9, 25.6, 35, 44.8, 58.1]) west.pipe(u, 0, 9.9, "#8b8f92");
  // The two gables have one window on each floor at their eastern and western corner.
  const south = w([-20.6, -24.6], [-9.5, -24.6]), north = w([-6.8, 63.8], [-17.2, 63.8]);
  for (const [f, u] of [[south, 9.4], [north, 1.5]]) for (const z of [4.1, 8]) { f.win(u, 2.4, z, z + 1.45, { cols: 3, d: 0.04 }); f.panel(u - 1.2, u + 1.2, z - 0.95, z - 0.04, WHITE, 0.05); }
  south.panel(0, south.long, 0, 1.75, FOOT, 0.02); north.panel(0, north.long, 0, 1.75, FOOT, 0.02);
  // Plant room on the roof.
  s.flat([[-16, -20.5], [-12.4, -20.5], [-12.4, -11.4], [-16, -11.4]], 13.2, "#8d9193", { base: 10.3, roof: "#5d6062", edge: "#a3a7a8", high: 0.5 });
  block(-15.4, -14.2, -13.2, -12, 12.6, 13.5, "#b9bcbd"); block(-14.6, -13, -19.6, -18, 12.6, 13.35, "#9ea2a4");

  // The low wing toward the yard: a row of windows under the roof, with yellow and red panels between them.
  s.plane([[-9.5, -7.5], [-1.8, -7.5], [-1.8, 39.6], [-6.8, 39.6], [-6.8, 28], [-9.5, 28]], 0, ([x]) => 4.68 + (-1.8 - x) * 0.055, PLASTER, "#7c8786");
  const low = w([-1.8, -7.5], [-1.8, 32]), side = w([-9.5, -7.5], [-1.8, -7.5]);
  low.box(-0.1, low.long, 4.42, 4.76, 0.16, FASCIA); side.box(0, side.long + 0.1, 4.42, 4.86, 0.16, FASCIA);
  const groups = [[0.35, 1.75], [2.1, 4.3], [4.65, 6.9], [7.25, 9.6], [10, 11.1], [11.45, 13.8], [14.2, 16.5], [16.9, 19.4], [19.75, 20.9], [21.2, 23.8], [29.6, 32.1], [32.7, 35.1]];
  groups.forEach(([a, b], i) => { low.win((a + b) / 2, b - a, 3.2, 4.3, { cols: b - a > 1.5 ? 4 : 2, d: 0.04 }); low.panel(a, b, 2.5, 3.16, WHITE, 0.05); const next = groups[i + 1]?.[0]; if (next && next - b < 1) low.panel(b, next, 2.5, 4.3, i % 3 === 1 ? RED : YELLOW, 0.045); });
  low.panel(24, 29.4, 2.5, 4.3, "#cfd2cf", 0.04); low.shop(35.4, 39.2, 1.9, 4.35, { n: 4, over: 0.9, frame: "#eceae5", d: 0.05 });
  low.panel(0, 32, 0, 1.75, FOOT, 0.02); side.panel(0, side.long, 0, 1.75, FOOT, 0.02);
  side.shop(0.5, 2.6, 1.3, 4, { n: 2, over: 0.8, frame: "#eceae5", d: 0.05 });
  for (const u of [1.9, 14, 32.4]) low.pipe(u, 0, 4.5, "#8b8f92");
  const domes = (list, z, r) => { for (const [x, y] of list) { s.add(s.ring(x, y, r, 12), z - 0.2, z + 0.12, "#c9cccb"); s.add(s.ring(x, y, r * 0.86, 12), z + 0.1, z + 0.3, "#e6e9ea", { roof: "dome", rise: 0.2 }); } };
  domes([-1.5, 3.4, 8.2, 12.9, 17.8, 22.6].map((y) => [-8.75, y]), 5.05, 0.62); domes([36, 32.5, 28.8].map((y) => [-5.9, y]), 4.9, 0.22);
  return OVERBERG_DONE(s, { id: "w35584408", name: "Overbergschule", notes: "The yard side follows photos of the school. The strips of windows toward Marienstraße are partly hidden by trees in all pictures, and those of the northern half are drawn like the rest. The colors of the small panels are taken from a photo, their order is estimated." });
}
const OVERBERG_DONE = (s, o) => s.done({ photos: PHOTOS, ...o });

/** The link between both halves of the school, with columns toward the yard and the main entrance toward the north. */
export function overbergschule_eingang() {
  const s = OVERBERG.draw(), { block, wall } = s;
  s.flat([[-1.8, 32], [30.7, 32], [30.7, 39.9], [-1.8, 39.9]], 4.85, "#6f7476", { base: 4, roof: "#7c8786", edge: "#8b9092", fascia: 0.85, out: 0.12 });
  block(-1.7, 30.6, 34.6, 39.8, 0, 4.05, DARK);
  const yard = wall([-1.7, 34.6], [30.6, 34.6]);
  for (let i = 0; i < 7; i++) { const u = 0.2 + i * 4.62; if (i === 6) continue; yard.shop(u + 0.25, u + 4.4, 1.0, 3.95, { n: 3, over: 1.1, frame: "#e6e5e0", d: 0.05 }); }
  yard.box(27.95, 32.3, 0, 4, 0.05, "#5a5f61");
  // The first door and the third one are red.
  for (const u of [6.6, 20.4]) yard.door(u, 1.15, 0.9, 3.05, RED, { d: 0.09, pane: GLASS });
  for (let i = 0; i < 7; i++) s.add(s.ring(2.8 + i * 4.68, 32.45, 0.17, 12), 0, 4.05, "#eceae4");
  // Toward the north a low bay of dark panels, and the porch in its middle.
  s.flat([[2.7, 39.7], [27.3, 39.7], [27.3, 41.7], [2.7, 41.7]], 4.5, DARK, { roof: "#7c8786", edge: "#8b9092" });
  const bay = wall([27.3, 41.7], [2.7, 41.7]);
  for (const [a, b] of [[0.4, 9], [16.6, 24.2]]) { bay.shop(a, b, 2.6, 3.9, { n: Math.round((b - a) / 1.4), frame: "#d9dad7", d: 0.05 }); for (let u = a; u < b - 0.5; u += 1.45) bay.box(u, u + 1.4, 1, 2.5, 0.03, "#3f4547"); }
  s.flat([[11.2, 41.6], [18.1, 41.6], [18.1, 46.1], [11.2, 46.1]], 4.85, "#7b8082", { base: 4.05, roof: "#89989a", edge: "#9aa0a2", fascia: 0.8 });
  for (const x of [11.5, 17.8]) for (const y of [45.8]) s.add(s.ring(x, y, 0.17, 12), 0, 4.1, "#eceae4");
  const door = wall([18.1, 41.75], [11.2, 41.75]);
  door.shop(0.1, 6.8, 1, 4.05, { n: 6, over: 0.95, frame: "#e6e5e0", d: 0.06 });
  // The plain ends of the link on both sides of the bay.
  const ends = wall([30.7, 39.9], [-1.8, 39.9]); ends.shop(0.5, 3, 2.7, 3.9, { n: 2, frame: "#e6e5e0", d: 0.04 }); ends.box(28.4, 32.4, 1, 3.95, 0.04, "#3f4547");
  return OVERBERG_DONE(s, { id: "w355671399", name: "Overbergschule, Eingang", notes: "The glazed wall behind the columns stands about 2.6 m back, which is estimated, as are its doors. The dark panels and the porch are drawn after a photo of the school." });
}

export function overbergschule_ganztag() {
  const s = OVERBERG.draw(), { wall } = s, ring = [[31.2, 22.2], [52.6, 22.2], [52.3, 58.6], [31.2, 58.6]];
  s.flat(ring, 5.55, DARK, { roof: "#76807f", edge: "#a4a9aa", fascia: 0.45, out: 0.1 });
  s.block(33.8, 51, 31.6, 49, 5.1, 5.42, "#8b9493", { roofColor: "#7b8685" });
  const [south, east, north, west] = ring.map((p, i) => wall(p, ring[(i + 1) % 4]));
  // Boards run around the whole block, over and under one strip of windows.
  for (const f of [south, east, north, west]) for (const z of [0.55, 1.15, 4.45, 4.8]) f.box(0, f.long, z, z + 0.5, 0.03, z > 4 ? "#5b6163" : "#565c5e");
  const strip = (f, a, b, z0 = 2.45, z1 = 4.3) => { f.shop(a, b, z0, z1, { n: Math.round((b - a) / 1.2), frame: "#d5d8d6", d: 0.05, t: 0.07 }); f.box(a - 0.05, b + 0.05, z0 - 0.14, z0, 0.12, "#c4c8c7"); };
  strip(east, 5.8, 28); strip(west, 1, 9.4); strip(west, 28.4, 35.6); strip(north, 1.2, 10); strip(north, 13.6, 20.8);
  for (const [a, b] of [[1, 2.4], [5.4, 6.9], [7.1, 9], [9.4, 11.4], [11.7, 13.6]]) strip(south, a, b, 3.75, 4.9);
  for (const [a, b] of [[5.4, 6.9], [9.4, 11.4], [11.7, 13.6]]) strip(south, a, b, 1.3, 2.8);
  south.door(8.05, 1.5, -0.3, 2.4, "#5f6668", { pane: GLASS, leaves: 2, d: 0.06 }); north.door(12, 1.7, 0.3, 2.7, "#d9dad7", { pane: GLASS, leaves: 2, d: 0.06 });
  for (const y of [46.6, 43, 39.4]) { s.add(s.ring(42, y, 0.85, 14), 5.3, 5.62, "#c9cccb"); s.add(s.ring(42, y, 0.75, 14), 5.6, 5.95, "#eceeee", { roof: "dome", rise: 0.33 }); }
  s.block(47.1, 47.9, 45.4, 51, 5.4, 6.05, "#aeb5b7"); s.block(45.4, 47.2, 45.4, 46.1, 5.4, 6.05, "#aeb5b7"); s.block(46.8, 48.2, 50.2, 51.4, 5.4, 6.3, "#b9bfc1");
  return OVERBERG_DONE(s, { id: "w355671400", name: "Overbergschule, Ganztagsgebäude", notes: "No photo shows this block from close by, so its boards and the division of its windows are estimated from the state's 3D mesh." });
}

export function overbergschule_sporthalle() {
  const s = OVERBERG.draw(), { wall } = s, t = s.grid(0, 0, 90);
  // The hall's ridge runs along x, so it is drawn in a grid that is turned by a quarter: its x is y here, and its y is -x.
  t.saddle({ x0: -43.9, x1: -28.1, y0: -55.5, y1: -27.2, left: 7.45, top: 8.75, eaves: 0.35, out: [0.2, 0.2], wall: BRICK, tile: FIBRE, board: FASCIA, step: 0.2 });
  const north = wall([55.5, -28.1], [27.2, -28.1]), south = wall([27.2, -43.9], [55.5, -43.9]);
  for (const f of [north, south]) { f.box(0, f.long, 7.12, 7.42, 0.36, FASCIA); }
  for (let i = 0; i < 6; i++) { const u = 0.35 + i * 4.62; north.shop(u, u + 4.5, 5.2, 7, { n: 4, frame: "#dcdedb", d: 0.05 }); south.shop(u, u + 4.5, 5.6, 7, { n: 4, frame: "#dcdedb", d: 0.05 }); }
  for (let i = 0; i < 5; i++) north.box(4.75 + i * 4.62, 5.05 + i * 4.62, 0, 7.1, 0.1, "#cfd0cb");
  // Equipment on the north side, changing rooms on the west and south.
  s.plane([[37, -28], [55.5, -28], [55.5, -23.2], [37, -23.2]], 0, ([, y]) => 2.65 + (-23.2 - y) * 0.2, BRICK, FIBRE);
  const gear = wall([55.5, -23.2], [37, -23.2]); gear.box(-0.1, gear.long + 0.1, 2.35, 2.7, 0.2, FASCIA); for (const u of [5, 13]) gear.door(u, 2.6, 0.3, 2.3, "#8e9496", { leaves: 2 });
  t.saddle({ x0: -48.4, x1: -42.6, y0: -27.2, y1: -11, ridge: -43.8, left: 3.6, right: 4.75, top: 4.9, eaves: 0.12, out: [0, 0.12], wall: BRICK, tile: FIBRE, board: FASCIA, step: 0.2 });
  s.flat([[12.2, -51.8], [15.8, -51.8], [15.8, -51], [35, -51], [35, -48.4], [12.2, -48.4]], 2.95, BRICK, { roof: "#707576", edge: FASCIA, fascia: 0.4, out: 0.12 });
  s.flat([[12.4, -42.6], [27.2, -42.6], [27.2, -40.8], [15.9, -40.8], [15.9, -39.4], [12.4, -39.4]], 3, BRICK, { roof: "#707576", edge: FASCIA, fascia: 0.4, out: 0.12 });
  s.flat([[27.2, -48.7], [55.5, -48.7], [55.5, -43.9], [27.2, -43.9]], 3.08, BRICK, { roof: "#707576", edge: FASCIA, fascia: 0.4, out: 0.1 });
  const front = wall([15.8, -51], [35, -51]), corner = wall([12.2, -51.8], [15.8, -51.8]), back = wall([27.2, -40.8], [15.9, -40.8]), end = wall([11, -42.6], [11, -48.4]);
  front.shop(0.4, 2.7, 1.2, 2.4, { n: 2, frame: "#e2e3df", d: 0.05 }); front.door(4.2, 1.9, 0, 2.35, "#dfe0dc", { pane: GLASS, leaves: 2, d: 0.05 });
  for (let i = 0; i < 5; i++) front.shop(7.4 + i * 2.3, 9.55 + i * 2.3, 0.35, 2.45, { n: 2, over: 0.7, frame: "#e2e3df", d: 0.05 });
  corner.shop(0.5, 3, 1.4, 2.4, { n: 3, frame: "#e2e3df", d: 0.05 });
  for (const u of [1.2, 4.6, 8]) back.shop(u, u + 2.4, 1.6, 2.4, { n: 3, frame: "#e2e3df", d: 0.05 });
  end.shop(2.2, 3.6, 0.9, 3.1, { n: 2, frame: "#e2e3df", d: 0.05 });
  return OVERBERG_DONE(s, { id: "w348396562", name: "Overbergschule, Turnhalle", notes: "The changing rooms' doors and small windows are partly hidden by trees in the pictures, so their division is estimated." });
}
