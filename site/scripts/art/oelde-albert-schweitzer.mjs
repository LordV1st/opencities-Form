// The Albert-Schweitzer-Schule in Zur Axt: the long brick house with white windows, its northern wing with the blue roof, and the covered yard.
// Heights count from 85.4 m above the sea, the level of the yard.
import { GLASS, site, WHITE } from "./oelde-schule-kit.mjs";

export const SCHWEITZER = site(441684.244, 5742152.184, 40, 85.4);
const BRICK = "#a88876", FOOT = "#a59b8f", TILE = "#55555a", BLUE = "#9fb6c2", DARK = "#6a5149";
const PHOTOS = ["https://www.ass-oelde.de/unsere-schule/", "https://www.ass-oelde.de/ogs/"];

export function albert_schweitzer_schule() {
  const s = SCHWEITZER.draw(), { wall } = s;
  // Both halves of the long house stand at a slight angle. Their own grids have x across the house from the yard, and y toward the west.
  const west = s.grid(10, 11, 88.08), east = s.grid(25.4, 13.5, 99.2), roof = { wall: BRICK, tile: TILE, board: "#d3cdc2", ridge: 4.2, left: 7.7, top: 9.5, eaves: 0.4, step: 0.2 };
  west.saddle({ ...roof, x0: 0, x1: 11.6, y0: 0, y1: 53.7, right: 6.75, out: [0, 0.25] }); east.saddle({ ...roof, x0: 0, x1: 10.7, y0: 0, y1: 15.6, right: 6.75, out: [0.25, 0] });
  const front = wall([-43.7, 12.8], [10, 11]), side = wall([10, 11], [25.4, 13.5]), end = wall([25.4, 13.5], [23.7, 24.1]), gable = wall([-43.3, 24.4], [-43.7, 12.8]), back = wall([10, 22.6], [-43.3, 24.4]);
  const band = (f, a, b, d = 0.03) => { for (const [z0, z1] of [[2.55, 4.55], [5.85, 7.45]]) { f.shop(a, b, z0, z1, { n: Math.round((b - a) / 0.95), over: 0.5, frame: WHITE, d, t: 0.11 }); f.box(a - 0.06, b + 0.06, z0 - 0.12, z0, d + 0.1, "#cfc9be"); } };
  front.panel(0, front.long, 0, 1.45, FOOT, 0.02); side.panel(0, side.long, 0, 1.45, FOOT, 0.02); gable.panel(0, gable.long, 0, 1.45, FOOT, 0.02); back.panel(0, back.long, 0, 1.45, FOOT, 0.02);
  for (const [a, b] of [[12, 16.5], [16.9, 20.7], [25, 28], [28.4, 31.4], [35.3, 38.2], [38.6, 41.6], [45.6, 48.4], [48.8, 51.5]]) band(front, a, b);
  // Three shallow bays reach from the ground to the gutter.
  for (const [a, b] of [[21.75, 24.4], [32, 34.55], [42.25, 44.9]]) { front.box(a, b, 0, 7.35, 0.6, BRICK); front.box(a - 0.08, b + 0.08, 7.3, 7.55, 0.7, TILE); band(front, a + 0.3, b - 0.3, 0.63); front.box(a, b, 0, 1.45, 0.62, FOOT); }
  // The western stairs have a gable of their own, glazed from the ground to the top.
  const bay = s.grid(-34.7, 12.4, -1.92); bay.saddle({ x0: -2.45, x1: 2.45, y0: -1.3, y1: 4, left: 7.45, top: 8.75, eaves: 0.25, out: [0.25, 0], wall: "#c3b0a1", tile: TILE, board: "#dedad2", step: 0.15 });
  const tall = bay.wall([-2.45, -1.3], [2.45, -1.3]); for (const [z0, z1] of [[0.9, 3.4], [3.5, 5.9], [6, 7.6]]) tall.shop(1, 3.9, z0, z1, { n: 4, frame: "#dfe4e6", pane: "#66747d", d: 0.04, t: 0.1 });
  // The entrance: glass over both floors, around the bend of the house.
  for (const [f, a, b, n] of [[front, 52.4, 53.75, 1], [side, -0.05, 4.4, 4]]) for (const [z0, z1] of [[0.1, 2.6], [2.75, 5], [5.15, 7.4]]) f.shop(a, b, z0, z1, { n, over: 0.7, frame: "#e1e5e6", pane: "#51606a", d: 0.05, t: 0.1 });
  side.door(2.2, 1.9, 0.05, 2.5, "#dde0e0", { pane: GLASS, leaves: 2, d: 0.09 });
  side.shop(8.7, 13.5, 5.8, 7.45, { n: 5, frame: WHITE, pane: "#d99a45", d: 0.04, t: 0.11 }); side.shop(11.5, 13, 3.95, 4.7, { n: 2, frame: WHITE, d: 0.04 });
  end.win(5.55, 1.15, 5, 7.2, { cols: 2, rows: 2, d: 0.03 }); for (const u of [3.5, 5.1, 6.7, 8.3, 9.9]) for (const [z0, z1] of [[2.2, 4.05], [5.65, 7.2]]) { gable.win(u, 1.35, z0, z1, { cols: 2, bar: 0.3, t: 0.1, d: 0.03 }); gable.box(u - 0.75, u + 0.75, z0 - 0.12, z0, 0.1, "#cfc9be"); }
  gable.door(2.4, 1.1, 0, 1.95, "#d9d9d5"); front.win(3.2, 1.2, 3.5, 4.4, { cols: 2, d: 0.03 });
  for (const u of [1.8, 6.6, 11.5, 16.4, 21.3, 26.2, 31.1, 47.5]) for (const z of [1.9, 4.85]) back.win(u, 1.5, z, z + 1.55, { cols: 2, bar: 0.3, d: 0.03, t: 0.09 });
  for (const [f, us] of [[front, [6.4, 11.7, 25, 35, 45.2]], [side, [4.9, 15.2]], [back, [9, 19, 29, 45]]]) for (const u of us) f.pipe(u, 0, f === back ? 6.4 : 7.4, "#8d8a85");
  // The bay with a gable on the northern side.
  s.saddle({ x0: -36.4, x1: -30.1, y0: 21, y1: 27, left: 6.75, top: 7.6, eaves: 0.25, out: [0, 0.2], wall: BRICK, tile: TILE, board: "#d3cdc2", step: 0.15 });
  const north = wall([-30.1, 27], [-36.4, 27]); north.shop(1.6, 4.7, 1.6, 5.9, { n: 3, over: 0.8, frame: WHITE, d: 0.04 });
  s.chimney(17.6, 16.9, 0.9, 1.7, 8, 10.15, "#6d6562"); west.pane(5.6, 6.5, 22.4, 23.1, ([x]) => 9.5 - (x - 4.2) * 0.372);

  // The northern wing. Its front part is glazed under a blue metal roof, which runs into the big one.
  const n = s.grid(8, 23.5, 6), wing = { x0: -0.2, x1: 8.8, ridge: 4.6, wall: DARK, step: 0.2 };
  n.saddle({ ...wing, y0: -5.5, y1: 9.1, left: 6.3, top: 8.4, tile: BLUE, board: "#c9d3d8", eaves: 0.35, out: [0, 0] }); n.saddle({ ...wing, y0: 9.1, y1: 20.9, left: 6.7, top: 9.15, tile: TILE, board: "#d3cdc2", eaves: 0.4, out: [0.12, 0.25] });
  const we = n.wall([8.8, 0], [8.8, 20.9]), ww = n.wall([-0.2, 20.9], [-0.2, 0]), wn = n.wall([8.8, 20.9], [-0.2, 20.9]);
  we.shop(0.6, 7.2, 0.4, 6.1, { n: 5, over: 1.7, frame: "#e6e8e7", pane: "#48555e", d: 0.05, t: 0.14 }); we.box(7.3, 9.3, 0, 6.1, 0.06, "#e3e4e1");
  we.door(5.35, 1.8, 0.35, 2.6, "#dcdedd", { pane: GLASS, leaves: 2, d: 0.09 });
  we.win(11, 1.4, 4.5, 6, { cols: 2, bar: 0.3, d: 0.03 }); we.win(18.5, 1.4, 4.5, 6, { cols: 2, bar: 0.3, d: 0.03 }); we.door(14.6, 1.1, 1.9, 4, "#d6cfc0", { pane: GLASS });
  ww.shop(13.4, 20.4, 0.4, 6.1, { n: 5, over: 1.7, frame: "#e6e8e7", pane: "#48555e", d: 0.05, t: 0.14 }); ww.box(11.7, 13.3, 0, 6.1, 0.06, "#e3e4e1");
  ww.win(1.95, 1.1, 3.7, 5.6, { cols: 1, d: 0.03, t: 0.12 }); ww.win(3.6, 1.8, 3.8, 5, { cols: 2, d: 0.03, t: 0.1 }); for (const u of [6.15, 9.2]) ww.win(u, 1.7, 4, 5.5, { cols: 2, bar: 0.25, d: 0.03, t: 0.1 });
  wn.win(4.4, 1.6, 4.2, 5.7, { cols: 2, d: 0.03 });

  // The covered yard: a roof on posts, open toward the yard, with brick at the back.
  const shed = [[14.3, 11.3], [17, -7.5], [24, -6.6], [21.4, 12.4]], rise = ([x, y]) => 2.95 + (x - 14.3 - (11.3 - y) * 0.143) * 0.09;
  s.plane(shed, 2.62, rise, "#5d5a5c", "#66656a");
  const open = wall(shed[0], shed[1]), closed = wall(shed[1], shed[2]), rear = wall(shed[2], shed[3]);
  for (let i = 0; i < 5; i++) open.box(0.15 + i * 4.55, 0.35 + i * 4.55, 0, 2.65, 0.02, "#8a7a6d", { back: -0.2 }); open.box(0, open.long, 2.5, 2.92, 0.06, "#7b7674");
  closed.box(0.2, 6.9, 0, 2.7, -0.05, "#cbb8a3", { back: -0.35 }); closed.shop(1, 4.6, 2.1, 2.62, { n: 5, frame: WHITE, d: 0.02 }); rear.box(0.2, rear.long, 0, 2.7, -0.05, BRICK, { back: -0.35 }); wall([15.2, 10.9], [20.9, 11.9]).box(0, 5.8, 0, 2.7, 0, BRICK, { back: -0.3 });
  return s.done({ id: "w35575479", name: "Albert-Schweitzer-Schule", photos: PHOTOS, notes: "The windows toward the north are partly hidden by trees and shade, so their division is estimated, and so are the doors. The orange blinds in the east are shown as in the pictures." });
}

/** The Olympiahalle next door, where the school has its sports: a wide hall with one glazed side, and the low part with the changing rooms. In its own grid y runs north along the hall. */
export function olympiahalle() {
  const s = SCHWEITZER.draw(), g = s.grid(68.1, -35.5, 5), { wall } = g, BROWN = "#a06c5b", ROOF = "#5a5c60", EDGE = "#c4c9ca";
  g.saddle({ x0: 0, x1: 23.1, y0: 0, y1: 33.9, left: 8.15, right: 8.25, top: 8.7, ridge: 11.5, eaves: 0.12, out: [0.1, 0.1], wall: BROWN, tile: ROOF, board: "#7d8183", step: 0.1 });
  const west = wall([0, 33.9], [0, 0]), south = wall([0, 0], [23.1, 0]), east = wall([23.1, 0], [23.1, 33.9]), north = wall([23.1, 33.9], [8.5, 33.9]);
  // A field of glass blocks and panes in white frames, up to the roof.
  west.panel(3.3, 28, 1.7, 8, "#dfe4e5", 0.03); for (let i = 0; i < 9; i++) for (const [z0, z1] of [[2, 3.15], [3.4, 4.45], [4.7, 5.6], [5.85, 6.8], [7, 7.8]]) west.box(3.45 + i * 2.72, 6 + i * 2.72, z0, z1, 0.055, z0 < 6 ? "#55646e" : "#7c8d99", { windows: "glass" });
  west.box(28.05, 33.9, 0, 8, 0.05, BROWN); west.box(0, 33.9, 7.95, 8.3, 0.16, "#7d8183"); east.box(0, 33.9, 8, 8.35, 0.16, "#7d8183");
  south.win(1.7, 1.2, 5.6, 7, { cols: 1, d: 0.03 }); for (const u of [1, 6.6, 12.2, 17.8]) east.shop(u, u + 5.2, 5.9, 7.7, { n: 4, frame: "#dfe4e5", d: 0.04 }); north.shop(1.5, 13, 5.9, 7.3, { n: 8, frame: "#dfe4e5", d: 0.04 });
  // Changing rooms: a low ring with a raised middle, which has a gable of its own toward the car park.
  const low = { roof: "#696c6e", edge: EDGE, fascia: 0.45, out: 0.1 };
  g.flat([[-2.3, 30.6], [8.5, 30.6], [8.5, 53.7], [-2.3, 53.7]], 3.68, BROWN, low); g.flat([[-3.2, 53.7], [9.4, 53.7], [9.4, 57.1], [-3.2, 57.1]], 3.75, BROWN, low); g.flat([[-3.3, 25.3], [0.1, 25.3], [0.1, 30.5], [-3.3, 30.5]], 3.72, BROWN, { ...low, roof: "#e4e6e6" });
  g.saddle({ x0: -0.1, x1: 7.3, y0: 33.9, y1: 56.2, base: 3.4, left: 4.9, right: 4.75, top: 5.6, eaves: 0.2, out: [0, 0.2], wall: "#77706d", tile: ROOF, board: EDGE, step: 0.12 });
  const over = g.grid(3.6, 50.4, 90); over.saddle({ x0: -2.9, x1: 2.9, y0: 0, y1: 4.2, base: 3.4, left: 4.9, top: 6.35, eaves: 0.2, out: [0, 0.2], wall: "#77706d", tile: ROOF, board: EDGE, step: 0.12 });
  const long = wall([-2.3, 53.7], [-2.3, 33.8]), rear = wall([8.5, 33.9], [8.5, 53.7]), door = wall([-3.3, 30.5], [-3.3, 25.3]), head = wall([9.4, 57.1], [-3.2, 57.1]);
  long.shop(0.4, 18, 1.55, 3.2, { n: 14, frame: "#dfe2e1", pane: "#8c9ba4", d: 0.04, t: 0.08 }); rear.shop(1, 18.6, 1.4, 3.2, { n: 12, frame: "#dfe2e1", pane: "#8c9ba4", d: 0.04, t: 0.08 });
  for (const u of [2, 7]) head.shop(u, u + 3.4, 1.9, 3.1, { n: 3, frame: "#dfe2e1", d: 0.04 });
  door.shop(2.3, 5, 1.25, 3.25, { n: 4, over: 0.6, frame: "#dfe2e1", d: 0.05 }); door.door(1.2, 1.9, 1.2, 3.2, "#dfe2e1", { pane: GLASS, leaves: 2, d: 0.06 });
  return s.done({ id: "w35575480", name: "Olympiahalle", notes: "The northern and eastern walls stand behind trees in every picture, so their windows are estimated, and so is the entrance." });
}
