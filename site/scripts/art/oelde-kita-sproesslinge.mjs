// The city's kindergarten Die Sprösslinge in Ludgerusstraße: two houses with one tiled roof each, pushed a little apart, and awnings toward the garden.
// Heights count from 90.7 m above the sea. The ground lies about 0.4 m over that.
import { GLASS, site } from "./oelde-schule-kit.mjs";

export const SPROSS = site(442124.672, 5743528.586, 23.7, 90.7);
const BRICK = "#b08069", TILE = "#a2624f", FRAME = "#f0f0ec", RED = "#c2414d", BOARD = "#5b4a40";
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

export function kita_sproesslinge() {
  const s = SPROSS.draw(), { wall, plane } = s;
  const N = s.saddle({ x0: -0.2, x1: 17.6, y0: -9.6, y1: 19.7, base: -0.6, left: 3.42, right: 3.4, top: 6.88, ridge: 8.7, eaves: 0.9, out: [0.15, 0.7], wall: BRICK, tile: TILE, board: BOARD, step: 0.2 }), S = s.saddle({ x0: -2.4, x1: 15.3, y0: -31.2, y1: -10.45, base: -0.6, left: 3.42, right: 3.42, top: 6.88, ridge: 6.45, eaves: 0.9, out: [0.7, 0.05], wall: BRICK, tile: TILE, board: BOARD, step: 0.2 });
  s.block(1, 15, -10.5, -9.5, -0.6, 3.3, BRICK); plane(box(8.7, -12, 18.5, -9.5), 2.85, ([x]) => 6.9 - (x - 8.7) * 0.391, BRICK, TILE); s.block(15.2, 17.6, -11.9, -9.5, -0.6, 3, BRICK);
  // The low room in the south-west has a small roof of its own.
  s.block(-2.4, 5.3, -34.3, -31.1, -0.6, 3, BRICK); plane(box(-5.7, -34.8, 1.5, -31.8), 2.05, ([x]) => 4.85 - (1.5 - x) * 0.355, BRICK, "#ad6a52"); plane(box(1.5, -34.8, 6.2, -31.8), 2.85, ([x]) => 4.85 - (x - 1.5) * 0.36, BRICK, "#ad6a52"); for (const y of [-34.4, -32.2]) s.block(-5.4, -5.25, y - 0.08, y + 0.08, -0.6, 2.2, BOARD);
  const garden = (f, spans) => { for (const [a, b] of spans) { f.shop(a, b, 0.5, 2.75, { n: Math.round((b - a) / 1.05), over: 0.5, frame: FRAME, d: 0.05, t: 0.09 }); f.door((a + b) / 2, 1, 0.45, 2.3, FRAME, { pane: GLASS, d: 0.09 }); } }, small = (f, us, w = 1.6) => { for (const u of us) f.win(u, w, 1.3, 2.7, { cols: 2, frame: FRAME, d: 0.05, t: 0.08, sill: true, sillColor: "#a99c90" }); };
  const wN = wall([-0.2, 19.7], [-0.2, -9.6]), wS = wall([-2.4, -10.45], [-2.4, -31.2]), eN = wall([17.6, -11.9], [17.6, 19.7]), eS = wall([15.3, -31.2], [15.3, -11.9]);
  garden(wN, [[16.4, 22]]); small(wN, [2, 5, 8, 11, 14, 24.6, 27.4]); garden(wS, [[1.6, 7.2], [13.8, 19.6]]); small(wS, [10.4], 2); garden(eS, [[9.9, 12.6], [13.2, 15.8], [16.3, 18.8]]); small(eS, [2, 4.8, 7.4]); small(eN, [6, 9, 15.6, 18.4, 21.2, 24, 27, 29.8]);
  eN.door(3.2, 1.9, 0.35, 2.55, "#8d3f38", { pane: GLASS, leaves: 2, d: 0.07 }); eN.win(4.8, 0.8, 0.45, 2.5, { cols: 1, frame: FRAME, d: 0.05 }); eN.door(12.3, 1.2, 0.35, 2.5, "#8d3f38", { pane: GLASS, d: 0.07 });
  // Red awnings shade the doors to the garden.
  for (const [f, a, b, n] of [[wall([-1.1, 19.7], [-1.1, -9.6]), 16.2, 22.2, 2], [wall([-3.3, -10.45], [-3.3, -31.2]), 1.2, 7.2, 2], [wall([-3.3, -10.45], [-3.3, -31.2]), 13.7, 19.7, 2], [wall([16.2, -31.2], [16.2, -11.9]), 9.7, 19.1, 3]]) for (let i = 0; i < n; i++) { const w = (b - a) / n; f.awning(a + i * w + 0.03, a + (i + 1) * w - 0.03, 2.98, 1.5, RED, { drop: 0.32, front: 0.16 }); }
  // The gables: a loft window under the ridge in the north, and a tall one in the south.
  const north = wall([17.6, 19.7], [-0.2, 19.7]), south = wall([-2.4, -31.2], [15.3, -31.2]), room = wall([-2.4, -34.3], [5.3, -34.3]);
  north.lean(6.4, 8.9, 5.05, 5.75, 6.4, 0.05, FRAME); north.lean(8.9, 11.4, 5.05, 6.4, 5.75, 0.05, FRAME); north.lean(6.5, 8.8, 5.15, 5.65, 6.25, 0.07, GLASS, { windows: "glass" }); north.lean(9, 11.3, 5.15, 6.25, 5.65, 0.07, GLASS, { windows: "glass" }); north.win(8.9, 1.5, 2.6, 4.8, { cols: 2, frame: FRAME, d: 0.05, t: 0.09 }); for (const u of [5, 12.8]) north.win(u, 1.4, 3.6, 4.6, { cols: 2, frame: FRAME, d: 0.05 }); small(north, [2, 5.4, 12.4, 15.8]);
  south.panel(7.8, 10, 3.3, 6, FRAME, 0.05); south.shop(7.9, 9.9, 3.4, 5.9, { n: 2, over: 0.9, frame: FRAME, d: 0.07, t: 0.09 }); south.awning(10.1, 16.6, 3.1, 1.2, RED, { drop: 0.3, front: 0.16 }); south.shop(10.3, 16.4, 0.5, 2.7, { n: 6, over: 0.5, frame: FRAME, d: 0.05, t: 0.09 }); room.win(2.3, 1.8, 1.3, 2.7, { cols: 2, frame: FRAME, d: 0.05 }); room.win(5.4, 1.8, 1.3, 2.7, { cols: 2, frame: FRAME, d: 0.05 });
  // Windows in the roof.
  for (const [x, y, w, d, up] of [[4.5, 11.5, 1.3, 1.4, N], [4.5, 6.9, 1.3, 1.3, N], [7.3, 0.8, 1.3, 1.6, N], [11.7, 12.8, 1.1, 0.8, N], [11.7, 11.3, 1.1, 0.8, N], [11.7, 9.4, 1.1, 0.8, N], [11.7, 7.2, 1.1, 1.3, N], [11.7, 1.9, 1.1, 0.8, N], [9.85, -8.9, 1.3, 1.7, N], [11.25, -8.9, 1.3, 1.7, N], [10.5, -13, 1.4, 1, S], [5, -15.4, 1.1, 0.9, S], [4.6, -19.8, 2.1, 2.1, S], [2.1, -20.6, 1.1, 1.6, S], [5, -27, 1.2, 1.6, S]]) { plane(box(x - w / 2, y - d / 2, x + w / 2, y + d / 2), Math.min(up(x - w / 2), up(x + w / 2)) - 0.3, ([X]) => up(X) + 0.09, "#d5d7d6", "#5d6b75"); }
  s.block(7, 7.6, -12.2, -10.2, 6, 6.95, "#e2e4e3");
  return s.done({ id: "w306306037", name: "Kindertagesstätte Die Sprösslinge", notes: "No open photo of the house was found, so the walls follow the mesh and aerial photos. The windows and doors under the eaves and awnings are estimated." });
}

