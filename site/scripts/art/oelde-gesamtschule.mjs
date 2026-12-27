// The Gesamtschule at its first site, Düdingsweg: the long white block with its bands of windows, the red-brown wing beside it and the older one under solar panels.
// Heights count from 85 m above the sea, the level of the upper yard.
import { GLASS, site, WHITE } from "./oelde-schule-kit.mjs";

export const GESAMT = site(441774.069, 5742112.211, 45.5, 85);
const PLASTER = "#e2e3df", SHADE = "#bcc1c1", LID = "#4f555b", FELT = "#5d6067", BROWN = "#6d5048", BRICK = "#95594b", TILE = "#7d4a41", PANEL = "#8d9494", FLAT = "#96a09b";
const NOTE = "The school's pages show no outside view, so the walls follow the state's 3D mesh and aerial photos alone. Doors, blinds and thin frames are estimated.";

export function gesamtschule_haupthaus() {
  const s = GESAMT.draw(), { wall } = s, X0 = -18.6, X1 = 0.4, Y0 = -24.3, Y1 = 34.6, FLOORS = [1.85, 5.55, 9.25];
  s.block(X0, X1, Y0, Y1, 0, 11, PLASTER);
  // A dark lid of roofing felt, about a meter thick, lies over the walls.
  s.roof({ y0: Y0 - 0.12, y1: Y1 + 0.12, left: [X0 - 0.15, 11.8], right: [X1 + 0.15, 11.8], top: [-9.2, 13.15], wall: LID, tile: FELT, base: 10.95 });
  s.block(-14.2, -11.2, -13.9, -12, 12, 14.2, "#8d7468", { roofColor: "#5b5450" }); s.block(-12.6, -12, -13.2, -12.7, 14, 14.55, "#b9bcbd");
  const east = wall([X1, Y0], [X1, Y1]), west = wall([X0, Y1], [X0, Y0]), north = wall([X1, Y1], [X0, Y1]);
  /** One floor of one bay: four panes over a white band, with a gray one under it. */
  const bay = (f, a, b, z, { band = true, n = 4, top = z + 1.55 } = {}) => {
    f.shop(a + 0.2, b - 0.2, z, top, { n, frame: WHITE, d: 0.02, t: 0.09 });
    if (band) { f.panel(a, b, z - 0.9, z - 0.02, WHITE, 0.09); f.panel(a, b, z - 1.7, z - 0.92, SHADE, 0.03); }
  };
  const posts = [4.9, 9.55, 14.35, 19.1, 23.95, 29.7, 34.5, 39.3, 44.15, 49, 53.9, 58.75];
  posts.slice(1).forEach((b, i) => { for (const z of FLOORS) bay(east, posts[i], b, z, { n: b - posts[i] > 5.2 ? 5 : 4 }); });
  // The stairs at the southern end are behind slats, with a door to the yard under them.
  east.panel(1.2, 4.6, 0.4, 10.9, "#59636b", 0.02); for (let z = 5.2; z < 10.8; z += 0.42) east.box(1.3, 4.5, z, z + 0.17, 0.12, "#e6e8e7");
  east.shop(1.3, 4.5, 2.5, 4.75, { n: 3, frame: "#dfe1df", d: 0.05 });
  east.shop(14.6, 16.6, 0.15, 2.9, { n: 2, over: 0.8, frame: "#7e8488", d: 0.12 });
  for (const u of [24, 41]) east.pipe(u, 0, 11, "#7b8084", 0.16);
  for (const [a, b] of [[0.35, 4.95], [5.15, 9.7]]) for (const z of FLOORS) bay(west, a, b, z);
  // Two tall fields of glass light the main stairs.
  for (const [a, b] of [[10.35, 15.1], [15.95, 20.4]]) { west.shop(a, b, 1.9, 4.2, { n: 4, over: 1.1, frame: "#dfe3e4", d: 0.05 }); west.shop(a, b, 5.45, 8.3, { n: 2, over: 1.2, frame: "#cfd5d8", pane: "#66727c", d: 0.05 }); west.shop(a, b, 9.25, 10.8, { n: 2, frame: "#cfd5d8", pane: "#66727c", d: 0.05 }); west.panel(a - 0.1, b + 0.1, 8.35, 9.2, WHITE, 0.08); west.panel(a - 0.1, b + 0.1, 4.5, 5.4, WHITE, 0.08); }
  west.box(15.1, 15.9, 1.9, 10.9, 0.12, WHITE);
  // Under the upper floors the ground floor is brown brick between white pillars.
  const pillars = [20.85, 25.5, 30.2, 34.95, 38.75, 43.4, 48.25, 53.1, 58.5];
  west.panel(10, 58.9, 0, 3.55, BROWN, 0.025); pillars.slice(1).forEach((b, i) => { for (const z of FLOORS.slice(1)) bay(west, pillars[i], b, z); });
  for (const u of pillars.slice(0, -1)) west.box(u - 0.13, u + 0.13, 0, 3.8, 0.2, WHITE);
  west.shop(21.2, 25.1, 2.85, 3.5, { n: 4, frame: WHITE, d: 0.05 }); for (const u of [28, 41, 51]) west.win(u, 0.95, 2.1, 3, { cols: 1, d: 0.05 });
  west.door(32.4, 1.9, 0, 2.3, "#8d9497", { pane: GLASS, leaves: 2, d: 0.06 }); west.door(17.6, 1.9, 0, 1.88, "#7e8488", { pane: GLASS, leaves: 2, d: 0.06 });
  for (const u of [10, 20.6]) west.pipe(u, 0, 11, "#596067", 0.14);
  // The northern gable has one stack of windows in its middle.
  for (const [z0, z1] of [[1.1, 3.3], [4.9, 7.3], [9, 10.9]]) north.shop(8.2, 10.4, z0, z1, { n: 2, over: 0.8, frame: WHITE, d: 0.04 });
  for (const [z0, z1] of [[3.35, 4.85], [7.35, 8.95]]) north.panel(8.2, 10.4, z0, z1, "#cfd3d2", 0.06);
  north.panel(0, north.long, 0, 0.5, "#9c9f9b", 0.03); east.panel(4.9, 58.9, 0, 0.12, "#9c9f9b", 0.05);
  return s.done({ id: "w685822366", name: "Gesamtschule Oelde, Haupthaus", notes: NOTE });
}

export function gesamtschule_fluegel() {
  const s = GESAMT.draw(), { wall } = s, ring = [[-15.3, -39.7], [25.5, -46.2], [28.3, -28.3], [0.5, -24.35], [-15, -24.35]];
  s.flat(ring, 7.72, BRICK, { roof: FLAT, edge: "#8b8f8f", fascia: 0.4, out: 0.06 });
  const [south, east, north] = ring.map((p, i) => wall(p, ring[(i + 1) % 5]));
  const strip = (f, a, b, z0, z1) => { f.shop(a, b, z0, z1, { n: Math.max(2, Math.round((b - a) / 0.95)), frame: "#e4e8e5", pane: "#5b6970", d: 0.05, t: 0.08 }); f.box(a - 0.05, b + 0.05, z0 - 0.12, z0, 0.1, "#c9cdca"); };
  for (const [a, b] of [[13.2, 18.8], [20, 26.2], [27.9, 35.5], [36.6, 40]]) strip(south, a, b, 5.5, 6.85);
  for (const [a, b] of [[12.5, 17.3], [18.4, 22.3], [23.7, 29.7], [31.8, 39.5]]) strip(south, a, b, 1.8, 3.35);
  for (const [a, b] of [[1.2, 8], [9.6, 16], [17.6, 26.2]]) strip(north, a, b, 5.5, 6.9);
  for (const [a, b] of [[1, 9], [11, 17.5], [19, 26.6]]) strip(north, a, b, 1.7, 3.5);
  // The entrance: two floors of glass behind a bridge with a roof.
  south.panel(0.9, 11.2, 0.8, 7.3, "#5f6f70", 0.02); for (const [z0, z1] of [[1.35, 3.6], [4.4, 7.1]]) south.shop(1.1, 11, z0, z1, { n: 7, over: 0.8, frame: "#dfe5e2", pane: "#4c5c60", d: 0.05 });
  south.panel(1.1, 11, 3.65, 4.35, "#7f9290", 0.05); south.box(0.6, 11.3, 6.95, 7.72, 0.5, "#c5cdcf");
  const b = s.grid(-10.3, -40.6, -9.07);
  b.block(-2, 2, -6.2, 0.4, 0, 2.62, "#9b9c97", { roofColor: "#a8a9a5" }); b.plane([[-2.1, -6.3], [2.1, -6.3], [2.1, 0.3], [-2.1, 0.3]], 5.0, ([, y]) => 5.75 + y * 0.03, "#a9b5b9", "#a3b4bd");
  for (const x of [-1.9, 1.9]) { for (const y of [-6, -3]) b.add(b.ring(x, y, 0.08, 8), 2.5, 5.1, "#e2e4e2"); const f = b.wall(x < 0 ? [x, 0.3] : [x, -6.2], x < 0 ? [x, -6.2] : [x, 0.3]); for (const z of [2.95, 3.25, 3.6]) f.box(0, 6.5, z, z + 0.05, 0.03, "#a9adae", { back: -0.05 }); }
  // On the eastern end two walls of brick stand left and right of a strip of glass. The school's sign hangs on the left one.
  east.panel(7.3, 10.85, 0, 7.4, "#4f6165", 0.02); for (const [z0, z1] of [[0.75, 3.5], [4.3, 7.2]]) east.shop(7.45, 10.75, z0, z1, { n: 3, over: 0.8, frame: "#dfe5e2", pane: "#4c5c60", d: 0.05 });
  for (const [a, c] of [[0, 7.2], [10.9, east.long]]) { east.box(a, c, 1.25, 7.72, 0.28, BRICK); east.box(a, c, 0, 1.25, 0.3, "#d9d6cc"); }
  east.circles(2.1, 6.4, [[0.85, "#f0f0ec"], [0.52, BRICK]], BRICK, 0.31, { n: 14 }); east.words("GESAMTSCHULE", 3.2, 6.45, 0.44, "#f0f0ec", { d: 0.34, wide: 0.5 }); east.words("OELDE", 1.25, 4.75, 0.42, "#f0f0ec", { d: 0.34, wide: 0.55 });
  s.lights([[3.5, -33.4], [10.4, -34.6], [17.6, -35.8], [24.4, -36.9]], 1.3, 1.3, 7.45); s.lights([[-11, -30.9], [-5.4, -31.9]], 2.4, 1.3, 7.45);
  return s.done({ id: "w35585214", name: "Gesamtschule Oelde, Fachräume", notes: `${NOTE} The two floors toward the yard lie in deep shade in every picture, so their windows are drawn like those of the other side. The sign's small letters can't be read and are drawn from the school's name.`, ...older(s) });
}

/** The older wing under a red-brown roof. The map holds it in one outline with the flat one, so both are one building. In its own grid y runs west along the ridge and x north from the front. */
function older(s) {
  const g = s.grid(-16.8, -46.9, 80.93), LONG = 41.1, roof = { wall: BRICK, tile: TILE, board: "#b9b4ac", ridge: 5.75, top: 13.95, eaves: 0.45, step: 0.2 };
  g.saddle({ ...roof, x0: 0, x1: 16.1, y0: 0, y1: 16.5, left: 11.45, right: 9.6, out: [0.25, 0] });
  g.saddle({ ...roof, x0: 0, x1: 12.2, y0: 16.5, y1: LONG, left: 11.45, right: 11.2, out: [0, 0.25] });
  // The part that reaches farther north ends in a gable of its own beside the shorter one.
  const step = g.wall([16.1, 16.5], [12.2, 16.5]); step.shape([[0, 9.6], [3.9, 11.15]], 0, 0.02, BRICK);
  const front = g.wall([0, LONG], [0, 0]), back = g.wall([12.2, 16.5], [12.2, LONG]), gable = g.wall([0, 0], [16.1, 0]), end = g.wall([12.2, LONG], [0, LONG]);
  front.panel(0.5, 40.5, 1.3, 11.1, PANEL, 0.03); front.panel(0, front.long, 0, 1.3, "#a3a49f", 0.04);
  for (let i = 0; i < 15; i++) for (const z of [2.75, 6.25, 9.6]) { const u = 0.7 + i * 2.65; front.shop(u + 0.1, u + 2.55, z, z + 1.35, { n: 3, frame: "#dadedc", d: 0.05, t: 0.07 }); front.panel(u + 0.1, u + 2.55, z - 0.95, z - 0.05, "#b7bdbc", 0.05); }
  for (let i = 0; i <= 15; i++) front.box(0.62 + i * 2.65, 0.78 + i * 2.65, 1.3, 11.1, 0.1, "#a4abab");
  front.box(40.55, 41.05, 0, 11.3, 0.14, "#dcdedb");
  for (const u of [3.7, 6.35, 8.95, 11.6]) for (const z of [7, 9.75]) back.win(u, 1.45, z, z + 1.45, { cols: 2, frame: "#cfd3d1", d: 0.03 });
  for (const u of [1.2, 3.7, 6.35, 8.95, 11.6]) back.win(u, 1.45, 4.1, 5.5, { cols: 2, frame: "#cfd3d1", d: 0.03 });
  back.win(1.2, 1.45, 7, 8.4, { cols: 2, frame: "#cfd3d1", d: 0.03 });
  gable.win(4.9, 2, 5.4, 7.1, { cols: 2, frame: "#cfd3d1", d: 0.03 }); gable.win(9.6, 2.1, 9.4, 11.2, { cols: 2, frame: "#cfd3d1", d: 0.03 }); for (const u of [11.9, 13, 14.1]) gable.win(u, 0.75, 8.95, 9.75, { cols: 1, frame: "#cfd3d1", d: 0.03 });
  for (const u of [7.4, 9.9]) for (const z of [6.4, 9.6]) end.win(u, 1.5, z, z + 1.5, { cols: 2, frame: "#cfd3d1", d: 0.03 });
  g.pane(10.4, 12.6, 4.6, 6.9, (p) => 13.95 - (p[0] - 5.75) * 0.42, { frame: "#dfe2e1", glass: "#b9c6cc" });
  g.chimney(11.6, 2.2, 0.8, 1.2, 10, 13.2, "#6d463d");
  return {};
}
