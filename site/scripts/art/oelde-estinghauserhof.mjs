// The small houses along Estinghauserhof, and the ones at Trippenhof.
import { HEIGHTS, house, PANE, SASH, shade, sources, ZINC } from "./oelde-strassen.mjs";

const PHOTO = (name) => `Estinghauserhof ${name}, Oelde, Landkreis Warendorf.jpg`, EAST = "Estinghauserhof, 1, Oelde, Landkreis Warendorf.jpg", WEST = "Estinghauserhof, 2, Oelde, Landkreis Warendorf.jpg";
const BLACK = "#312c2a", PLASTER = "#eae8e3", ASPHALT = "#45474a", { min, max } = Math;

/** A hoist dormer with a gable to the street and a roof that reaches far over it, on bargeboards. `at` says at which y the main roof has a given height. `eave` is the height of its roof at its lower edge, `over` beyond its walls. Returns its face as a wall. */
const loft = ({ block, facet, wall }, { at, x0, x1, y, foot, eave, top, over, out, wall: color, side = color, tile, edge, thick = 0.2 }) => {
  const m = (x0 + x1) / 2, a = x0 - over, c = x1 + over, up = (x) => top - ((top - eave) * Math.abs(x - m)) / (m - a), w = x1 - x0;
  block(x0, x1, y, at(up(x0)) + 0.1, foot, up(x0) - 0.05, side);
  for (const x of [a, c]) facet([[x, y - out, eave], [m, y - out, top], [m, at(top) + 0.2, top], [x, at(eave) + 0.2, eave]], eave - 0.12, BLACK, tile);
  const f = wall([x0, y], [x1, y]); f.shape([[0, up(x0) - 0.05], [w / 2, top - 0.1], [w, up(x1) - 0.05]], foot, 0.03, color);
  f.verge([[-over, eave], [w / 2, top], [w + over, eave]], out + 0.05, edge, edge, { thick, step: 0.06, lift: 0.05, under: BLACK });
  return f;
};
/** Iron rails like a shallow basket in front of a window. */
const basket = (f, u0, u1, z0, z1, d, color, n) => { f.box(u0, u1, z0, z0 + 0.03, d, "#5d6c66"); for (const z of [z1, (z0 + z1) / 2]) f.box(u0, u1, z - 0.025, z, d, color, { back: d - 0.03 }); for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; f.box(u - 0.02, u + 0.02, z0, z1, d, color); } };
/** Light joints between rows of bricks in one panel. */
const joints = (f, u0, u1, z0, z1, color, step = 0.155, d = 0.014) => { for (let z = z0 + step; z < z1 - 0.05; z += step) f.box(u0, u1, z - 0.012, z + 0.012, d, color); };

/** Estinghauserhof 2: grey plaster over a garage, with brick beside its door. */
export function estinghauserhof_2() {
  const b = house(441003.07, 5741708.449, 12.42), { add, saddle, gutter, wall } = b, GREY = "#cdc8bc", BRICK = "#8b4b3d", Y = 0.55, W = 8.05, TILE = "#a85c42";
  add([[0.01, Y], [W, Y], [8, 6.68], [0.15, 6.84]], 0, 6.15, GREY);
  const { F } = saddle({ x0: 0, x1: W, front: [Y - 0.4, 6.1], back: [6.85, 7.85], top: [4.05, 8.56], wall: GREY, tile: TILE, tileBack: ASPHALT });
  gutter(0, W, Y - 0.42, 6.1); b.pane(5.4, 6.1, 1.9, 2.8, ([, y]) => F(y));
  const f = wall([0, Y], [W, Y]);
  f.box(0, W, 5.85, 6.1, 0.3, "#d9d5cb"); f.pipe(0.12, 0.7, 6.0, "#c3bd9c"); f.pipe(0.12, 0, 0.7, "#c9c6bd", 0.13);
  f.box(0, 0.65, 0, 2.36, 0.04, BRICK); f.box(3.12, 3.75, 0, 2.36, 0.04, BRICK); f.rows(0, 0.65, 0, 2.36, 0.16, shade(BRICK, 26), { d: 0.052, high: 0.025 }); f.rows(3.12, 3.75, 0, 2.36, 0.16, shade(BRICK, 26), { d: 0.052, high: 0.025 });
  // The garage door, of upright steel strips
  f.box(0.65, 3.12, 0.02, 2.3, 0.02, "#a9aca5"); f.box(0.65, 3.12, 2.22, 2.36, 0.03, "#5f5f59"); for (let i = 0; i < 18; i++) f.box(0.72 + i * 0.13, 0.82 + i * 0.13, 0.1, 2.2, 0.04, "#bcbfb8"); f.box(1.85, 1.95, 0.8, 1.0, 0.07, "#5c5e5c");
  f.win(1.88, 1.4, 4.65, 6.0, { cols: 1, shut: 0.98, shutter: "#c9c7c2", sur: "#bdb395", st: 0.12, sd: 0.05, top: 0.02, sill: true, sillColor: "#8f8a7c" });
  f.win(5.6, 1.4, 4.65, 6.0, { cols: 2, shut: 0.25, shutter: "#c9c7c2", sill: true, sillColor: "#8f8a7c" }); f.win(6.5, 1.2, 1.2, 2.45, { cols: 2, sill: true, sillColor: "#8f8a7c" }); f.door(4.75, 1.0, 0.1, 2.3, "#6a5a48", { over: 0.35 }); f.box(4.15, 5.35, 0, 0.1, 0.35, "#8f8d88");
  const g = wall([8, 6.68], [0.15, 6.84]); for (const u of [1.8, 5.8]) { g.win(u, 1.2, 4.4, 5.7); g.win(u, 1.2, 1.1, 2.4); }
  return {
    id: "w346629345", zero: 89.74, name: "Estinghauserhof 2", shapeSources: sources(346629345, PHOTO("4, 1"), EAST),
    notes: `${HEIGHTS} The photos show only the west part of the front, with the garage and the shuttered window over it, and that the front stands half a meter behind that of number 4. The rest of the front, with a door and two windows, the other sides and the roof window are estimated.`, sections: b.out,
  };
}

/** Estinghauserhof 4: a low white timber house with a tall hoist dormer clad in dark boards. */
export function estinghauserhof_4() {
  const b = house(440993.943, 5741706.632, 11.26), { add, saddle, roof, gutter, chimney, wall } = b, W = 9.31, TILE = "#8d5445", BLUE = "#a3adb0", WHITE = "#f1f0ec";
  add([[0, 0], [W, 0], [W, 6.84], [9.3, 11.5], [-0.54, 11.49]], 0, 3.0, PLASTER); add([[0, 0], [W, 0], [W, 6], [-0.27, 6]], 2.9, 4.0, PLASTER); add([[4.98, 11.4], [9.3, 11.4], [9.3, 15.79], [4.98, 15.67]], 0, 2.65, PLASTER);
  const { F, atF } = saddle({ x0: -0.12, x1: W + 0.14, front: [-0.42, 3.98], back: [6.3, 4.05], top: [3.0, 6.98], wall: BLACK, tile: TILE, base: 3.9 });
  // Two roofs side by side, from the front one to the back
  for (const [l, r, m] of [[-0.75, 4.45, 1.5], [4.45, 9.5, 7.0]]) roof({ y0: 4.6, y1: 11.6, left: [l, 2.95], right: [r, 2.95], top: [m, 5.25], wall: PLASTER, tile: "#8a5344" });
  b.plane([[4.85, 11.6], [9.45, 11.6], [9.45, 15.85], [4.85, 15.75]], 2.4, ([, y]) => 3.5 - (y - 11.6) * 0.2, PLASTER, ASPHALT); chimney(4.4, 9.0, 0.5, 0.5, 3.0, 5.5, "#7d5a4d");
  gutter(-0.2, W + 0.1, -0.46, 4.0, "#5f676b"); b.pane(1.0, 2.0, 0.5, 1.7, ([, y]) => F(y));
  const f = wall([0, 0], [W, 0]);
  // The dark board under the eaves, and the timber frame
  f.box(-0.05, W + 0.05, 3.72, 3.95, 0.16, BLACK); f.box(-0.05, W + 0.05, 3.66, 3.78, 0.05, BLACK);
  f.timber({
    posts: [[0.03, 0.3, 3.75, 0.12], [1.68, 0.3, 3.75, 0.17], [3.5, 0.28, 3.75, 0.22], [3.96, 0.28, 2.2, 0.1], [4.3, 2.4, 3.2, 0.1], [4.72, 3.2, 3.75, 0.1], [6.03, 0.75, 3.75, 0.2], [7.52, 0.75, 3.75, 0.19], [9.14, 0.75, 3.75, 0.34]],
    rails: [[3.22, 3.5, 6.0, 0.13], [3.4, 6.0, 9.2, 0.13], [2.55, 0, 3.5, 0.14], [2.42, 3.5, 6.0, 0.14], [1.87, 6.0, 9.2, 0.14], [0.98, 0, 3.5, 0.13], [1.2, 3.5, 4.45, 0.13], [1.2, 5.65, 6.0, 0.13], [0.77, 5.68, W, 0.13]],
  }, BLACK);
  // The door lies deep in dark timber
  f.box(4.36, 4.86, 0.16, 2.36, 0.03, "#262221"); f.box(5.64, 5.74, 0.8, 2.36, 0.035, BLACK); f.box(4.84, 5.66, 0.16, 2.33, 0.02, WHITE); f.arch(5.25, 0.46, 1.32, 1.86, 2.09, 0.045, PANE, { n: 6, windows: "glass" }); f.box(5.02, 5.48, 0.42, 0.98, 0.045, PANE, { windows: "glass" });
  for (const z of [1.55, 1.79, 0.7]) f.box(5.02, 5.48, z, z + 0.03, 0.06, WHITE); f.box(5.235, 5.265, 0.42, 2.06, 0.06, WHITE); f.box(4.92, 5.58, 1.02, 1.28, 0.05, WHITE); f.box(4.92, 5.58, 0.22, 0.36, 0.05, WHITE); f.box(4.89, 4.93, 1.1, 1.3, 0.09, "#8a8d8e");
  f.box(4.36, 5.7, 0, 0.16, 0.2, "#5b5d60"); f.box(-0.02, 4.36, 0, 0.3, 0.06, BLUE); f.box(5.7, W + 0.03, 0, 0.32, 0.07, BLUE); f.box(5.7, W + 0.03, 0.32, 0.72, 0.065, WHITE);
  for (const u of [8.0, 8.2]) for (const z of [0.38, 0.55]) f.box(u, u + 0.15, z, z + 0.12, 0.08, "#8f9496");
  const frame = { cols: 2, rows: 2, frame: WHITE, sur: WHITE, st: 0.16, sd: 0.08, top: 0.13, sill: true };
  f.win(0.86, 1.2, 1.12, 2.29, frame); f.win(2.62, 1.22, 1.12, 2.29, frame); f.win(6.76, 1.02, 2.02, 3.22, frame); f.win(8.28, 1.08, 2.02, 3.22, frame);
  // The lamp beside the door, the downpipe and its elbow toward the neighbor
  f.box(5.44, 5.62, 2.52, 2.78, 0.3, "#cfd2cf", { back: 0.14 }); f.box(5.38, 5.68, 2.78, 2.84, 0.34, "#74787a", { back: 0.1 }); f.box(5.5, 5.56, 2.84, 2.94, 0.24, "#74787a"); f.box(5.46, 5.6, 2.46, 2.52, 0.28, "#74787a", { back: 0.15 });
  f.pipe(-0.08, 0, 3.7, "#5f676b"); f.box(8.62, 8.76, 3.62, 3.98, 0.24, "#6d7376", { back: 0.12 }); f.bar(8.69, 3.68, 9.4, 3.05, 0.1, 0.2, "#6d7376", { step: 0.07, back: 0.08 });
  // What shows of the side toward number 2
  const s = wall([W, 0], [W, 6.84]); s.timber({ posts: [[0.12, 0.72, 3.7, 0.2]], rails: [[2.48, 0, 6.8, 0.13], [1.18, 0, 6.8, 0.13], [3.72, 0, 6.3, 0.14]] }, BLACK); s.bar(0.15, 2.4, 0.75, 1.8, 0.15, 0.024, BLACK, { step: 0.06 }); s.box(0, 6.84, 0, 0.32, 0.05, BLUE);
  const l = wall([-0.54, 11.49], [0, 0]); l.timber({ posts: [2.2, 4.4, 6.6, 8.8, 11.35].map((u) => [u, 0.3, 2.95]), rails: [[1.55, 0, 11.5]] }, BLACK); l.box(0, l.long, 0, 0.3, 0.05, BLUE); for (const u of [3.3, 7.7]) l.win(u, 1.0, 1.65, 2.75, { frame: WHITE });
  const g = wall([4.98, 11.66], [-0.54, 11.49]); g.win(1.6, 1.1, 1.0, 2.2, { frame: WHITE }); g.door(3.6, 0.95, 0.05, 2.1, "#5a5552", { pane: PANE });
  // The dormer: a shutter of dark boards for goods, and slates on its sides
  const d = loft(b, { at: atF, x0: 3.55, x1: 5.15, y: 0.22, foot: 4.1, eave: 5.85, top: 7.02, over: 0.55, out: 0.62, wall: "#3a3431", side: "#77777a", tile: TILE, edge: "#b9bfc1", thick: 0.17 });
  d.box(0.12, 1.48, 4.5, 6.1, 0.05, "#2f2a28"); for (let u = 0.2; u < 1.42; u += 0.17) d.box(u, u + 0.13, 4.52, 6.1, 0.065, "#433c39"); for (const u of [0, 1.48]) d.box(u, u + 0.12, 4.45, 6.0, 0.07, "#77777a");
  for (const h of [wall([5.15, 0.22], [5.15, 2.4]), wall([3.55, 2.4], [3.55, 0.22])]) { const left = h.at(0, 0)[1] > 1; for (let z = 4.75; z < 5.95; z += 0.2) { const deep = min(2.15, atF(z) - 0.22); if (deep > 0.1) h.box(left ? 2.18 - deep : 0, left ? 2.18 : deep, z, z + 0.03, 0.014, "#5d5d60"); } }
  return {
    id: "w346629378", zero: 89.84, name: "Estinghauserhof 4", shapeSources: sources(346629378, PHOTO("4, 1"), PHOTO("6, 1"), EAST, PHOTO("10, 1")),
    notes: `${HEIGHTS} The front, its dormer and the start of the east side follow the photo, which shows the ridge of the front roof almost a meter higher than LoD2. The two roofs behind it follow the aerial photo of 2024, with estimated heights. The other sides are estimated.`, sections: b.out,
  };
}

/** Estinghauserhof 6: a white timber gable with a wide roof edge. */
export function estinghauserhof_6() {
  const b = house(440985.888, 5741705.08, 10.88), { add, block, roof, gutter, chimney, wall } = b, W = 6.72, TILE = "#4a4844", PLINTH = "#9aa2a8", CAP = "#8d9599";
  add([[0, 0], [W, 0], [6.17, 10.58], [0.27, 10.35]], 0, 4.4, PLASTER);
  const r = roof({ y0: 0, y1: 10.6, left: [-0.3, 4.28], right: [7.02, 4.28], top: [3.36, 8.05], wall: PLASTER, tile: TILE });
  const f = wall([0, 0], [W, 0]);
  f.verge([[-0.3, 4.28], [3.36, 8.05], [7.02, 4.28]], 0.35, CAP, CAP, { thick: 0.17, step: 0.065, under: BLACK });
  const under = (u) => (u < 3.36 ? r.L(u) : r.R(u)) - 0.1;
  f.timber({
    posts: [[0.08, 0.3, 4.4, 0.16], [2.02, 2.1, 4.4, 0.13], [3.72, 0.3, 4.4, 0.17], [5.2, 0.3, 4.4, 0.16], [6.62, 0.3, 4.4, 0.22], [2.0, 4.4, 5.65, 0.1], [2.06, 5.65, under(2.06), 0.1], [3.16, 4.4, 7.7, 0.13], [4.33, 4.4, 5.65, 0.11], [4.37, 5.65, under(4.4), 0.11]],
    rails: [[4.4, 0, W, 0.13], [3.22, 0.1, 6.6, 0.14], [2.13, 0.1, 3.7, 0.12], [2.27, 3.7, 6.6, 0.13], [1.07, 0.1, 0.8, 0.11], [1.07, 2.0, 3.7, 0.11], [5.66, 1.12, 5.6, 0.13], [6.82, 2.24, 4.5, 0.11], [7.66, 3.05, 3.68, 0.11]],
  }, BLACK);
  f.bar(2.12, 3.1, 2.62, 2.15, 0.12, 0.024, BLACK, { step: 0.06 }); f.bar(2.62, 2.15, 3.22, 0.33, 0.12, 0.024, BLACK, { step: 0.08 });
  // Carved brackets under the gable, which stands out a little
  for (const u of [2.02, 3.72, 5.2, 6.62]) { f.box(u - 0.1, u + 0.1, 4.2, 4.34, 0.16, BLACK); f.box(u - 0.08, u + 0.08, 4.0, 4.2, 0.11, BLACK); f.box(u - 0.07, u + 0.07, 3.86, 4.0, 0.075, BLACK); }
  const DARK = { cols: 2, rows: 2, frame: "#2b2725", pane: "#a9b3b5", t: 0.05, d: 0.045 };
  /** A small dark window in black timber. */
  const window = (u0, u1, z0, z1, l, r2) => { f.box(u0, u1, z0, z1, 0.034, "#27231f"); f.win((l + r2) / 2, r2 - l, z0 + 0.12, z1 - 0.1, DARK); f.box(u0 - 0.03, u1 + 0.03, z0 - 0.06, z0 + 0.03, 0.12, BLACK); };
  window(1.05, 1.98, 3.38, 4.34, 1.18, 1.92); window(5.28, 6.24, 3.38, 4.34, 5.42, 6.2);
  for (const [u0, u1, l] of [[4.06, 5.13, 4.36], [5.27, 6.36, 5.62]]) { window(u0, u1, 0.95, 2.22, l, u1 - 0.08); for (let i = 0; i < 4; i++) f.box(l + 0.06, u1 - 0.14, 1.32 + i * 0.2, 1.4 + i * 0.2, 0.078, "#d9d6cd"); f.box(u0 + 0.1, u1 - 0.06, 0.9, 1.06, 0.2, "#38332f"); for (let i = 0; i < 6; i++) f.box(u0 + 0.14 + i * 0.14, u0 + 0.25 + i * 0.14, 1.04, 1.13 + (i % 3) * 0.04, 0.19, ["#5f7a4a", "#7a6aa6", "#6c8a55"][i % 3]); }
  // The door deep in the wall, the letter box and the bells
  f.box(0.76, 1.98, 0.08, 2.08, 0.034, "#1f1b1a"); f.door(1.4, 0.86, 0.1, 2.02, "#2c2624", { d: 0.045, panel: "#38312e" }); f.box(0.8, 2.05, 2.16, 2.23, 0.09, BLACK);
  f.box(2.08, 2.38, 1.72, 1.98, 0.06, "#8d8a83"); f.box(1.98, 2.42, 1.17, 1.46, 0.16, "#9da2a4"); f.box(1.98, 2.42, 1.4, 1.48, 0.19, "#b4b8b9");
  f.box(-0.04, 0.76, 0, 0.3, 0.07, PLINTH); f.box(1.66, W + 0.05, 0, 0.32, 0.07, PLINTH); f.box(0.76, 1.66, 0, 0.09, 0.1, "#a6a49d");
  gutter(6.98, 7.1, 0.2, 4.3, "#667075"); block(6.98, 7.12, -0.3, 10.5, 4.16, 4.3, "#667075"); block(-0.42, -0.28, -0.3, 10.5, 4.16, 4.3, "#667075");
  f.pipe(6.5, 0, 4.0, "#727c82", 0.16); f.bar(6.5, 3.95, 6.98, 4.25, 0.1, 0.22, "#727c82", { step: 0.12, back: 0.1 }); f.pipe(-0.1, 0, 3.55, "#727c82", 0.1); f.bar(-0.34, 4.2, -0.1, 3.5, 0.1, 0.16, "#727c82", { step: 0.12, back: 0.04 });
  // The gate in the gap toward number 4, and the side over it
  block(6.8, 8.15, 0.35, 0.45, 0.05, 1.95, "#2d2826"); const s = wall([W, 0], [6.17, 10.58]); s.timber({ posts: [[0.13, 0.3, 4.3, 0.24], ...[2.4, 4.6, 6.8, 9, 10.45].map((u) => [u, 0.3, 4.3])], rails: [[3.12, 0, 10.5], [2.05, 0, 10.5], [4.3, 0, 10.5]] }, BLACK); s.bar(0.25, 3.0, 1.0, 2.1, 0.15, 0.024, BLACK, { step: 0.06 }); s.box(0, s.long, 0, 0.3, 0.05, PLINTH);
  const l = wall([0.27, 10.35], [0, 0]); l.timber({ posts: [0.1, 2.3, 4.5, 6.7, 8.6, 10.22].map((u) => [u, 0.3, 4.3]), rails: [[3.12, 0, 10.3], [2.05, 0, 10.3], [4.3, 0, 10.3]] }, BLACK);
  const g = wall([6.17, 10.58], [0.27, 10.35]); g.timber({ posts: [0.1, 2, 3.9, 5.8].map((u) => [u, 0, 4.05]), rails: [[3.98, 0, 5.9], [2.2, 0, 5.9]] }, BLACK); g.win(2.95, 1.0, 2.5, 3.7);
  chimney(5.2, 7.7, 0.4, 0.4, 5.8, 7.4, "#6f5a52"); b.pane(1.15, 1.6, 3.1, 3.6, ([x]) => r.L(x)); b.pane(4.65, 4.85, 3.0, 3.6, ([x]) => r.R(x), { frame: "#c9cfd2", glass: "#dfe5e8" });
  return {
    id: "w346629349", zero: 89.84, name: "Estinghauserhof 6", shapeSources: sources(346629349, PHOTO("6, 1"), PHOTO("4, 1"), PHOTO("8, 1")),
    notes: `${HEIGHTS} The gable on the lane, the gate and the start of the east side follow the photo. The rest of the sides and the back are estimated.`, sections: b.out,
  };
}

/** Estinghauserhof 8: brick between dark timber, with a wide arched door and a hoist dormer. */
export function estinghauserhof_8() {
  const b = house(440976.462, 5741702.466, 15.27), { add, block, saddle, roof, gutter, chimney, wall } = b, W = 8.38, BRICK = "#9d6c5a", JOINT = "#bda290", WOOD = "#3b3533", TILE = "#b4654e", BROWN = "#5d4330", IRON = "#2c2b2c", STONE = "#b5b1a5";
  add([[0, 0], [W, 0], [9.19, 10.35], [0.87, 11.02]], 0, 4.25, BRICK);
  const { atF } = saddle({ x0: -0.72, x1: W + 0.62, front: [-0.65, 4.2], back: [6.6, 4.7], top: [3.2, 8.46], wall: WOOD, tile: TILE, base: 4.1 });
  roof({ y0: 3.4, y1: 11.0, left: [-0.5, 4.3], right: [9.4, 4.3], top: [4.55, 8.46], wall: WOOD, tile: TILE, base: 4.0 }); chimney(3.3, 6.6, 0.55, 0.55, 6.4, 9.0, "#8a5243");
  gutter(-0.75, W + 0.62, -0.7, 4.2, "#4a4644"); const f = wall([0, 0], [W, 0]);
  f.box(-0.1, W + 0.1, 3.86, 4.12, 0.42, "#2f2a28"); f.box(0, W, 3.78, 3.9, 0.05, WOOD); for (let i = 0; i < 12; i++) f.box(0.05 + i * 0.75, 0.2 + i * 0.75, 3.98, 4.12, 0.6, WOOD);
  // The timber frame
  f.timber({
    posts: [[0.08, 0.32, 3.85, 0.16], [1.38, 0.35, 1.0, 0.12], [1.38, 2.35, 2.95, 0.12], [2.56, 0.32, 3.85, 0.28], [5.18, 0.32, 3.85, 0.26], [6.6, 0.35, 0.98, 0.13], [6.6, 2.42, 3.0, 0.13], [7.58, 1.0, 2.4, 0.15], [8.23, 0.32, 3.85, 0.28]],
    rails: [[0.28, 0, 2.5, 0.14], [0.28, 5.2, W, 0.14], [1.03, 0, 2.5, 0.11], [1.03, 5.2, W, 0.11], [2.4, 0, 2.5, 0.13], [2.42, 5.2, W, 0.13], [3.0, 0, 2.5, 0.14], [3.02, 5.2, W, 0.14]],
  }, WOOD);
  for (const [u0, u1, z0, z1] of [[0.18, 1.3, 0.38, 0.96], [1.46, 2.4, 0.38, 0.96], [0.18, 1.3, 2.48, 2.92], [1.46, 2.4, 2.48, 2.92], [5.34, 6.52, 0.38, 0.96], [6.68, 8.08, 0.38, 0.96], [5.34, 6.52, 2.5, 2.94], [6.68, 8.08, 2.5, 2.94], [0.18, 0.48, 1.1, 2.32], [2.2, 2.4, 1.1, 2.32], [5.34, 5.56, 1.1, 2.34], [7.38, 7.5, 1.1, 2.34], [7.68, 8.08, 1.1, 2.34], [0.18, 0.44, 3.1, 3.78], [2.24, 2.4, 3.1, 3.78], [5.34, 5.6, 3.1, 3.78], [7.62, 8.08, 3.1, 3.78]]) joints(f, u0, u1, z0, z1, JOINT);
  // Windows in brown frames, with iron baskets and flower pots
  const pots = (us, z, d) => { for (const u of us) { f.box(u - 0.14, u + 0.14, z, z + 0.15, d, "#a65a3e", { back: 0.05 }); for (let i = 0; i < 3; i++) f.box(u - 0.17 + i * 0.12, u - 0.07 + i * 0.12, z + 0.15, z + 0.26 + (i % 2) * 0.05, d + 0.02, ["#8f4a55", "#6d7f4d", "#a35a62"][i], { back: 0.06 }); } };
  for (const [u0, u1, z0, z1] of [[0.5, 2.2, 1.1, 2.32], [5.58, 7.36, 1.1, 2.36], [0.46, 2.22, 3.08, 3.84], [5.62, 7.6, 3.1, 3.84]]) {
    f.box(u0, u1, z0, z1, 0.05, BROWN); const m = (u0 + u1) / 2;
    for (const [a, c] of [[u0 + 0.08, m - 0.04], [m + 0.04, u1 - 0.08]]) { f.box(a, c, z0 + 0.06, z1 - 0.08, 0.062, "#3f2f25"); f.win((a + c) / 2, c - a - 0.12, z0 + 0.1, z1 - 0.12, { cols: 3, rows: z1 - z0 > 1 ? 4 : 2, frame: "#6b4e39", pane: "#4b4d4d", t: 0.035, d: 0.075 }); }
    basket(f, u0 - 0.1, u1 + 0.14, z0 - 0.06, z0 + 0.18, 0.2, IRON, 5); if (z0 < 2) pots([u0 + 0.5, m + 0.42], z0 - 0.03, 0.2);
  }
  // The arch over the door: black timber, a fan of panes and three panels with leaded glass
  const M = 3.88; f.box(2.7, 5.05, 0.2, 3.5, 0.034, WOOD); f.arch(M, 2.06, 2.3, 2.4, 3.38, 0.05, BROWN, { n: 14 }); f.arch(M, 1.9, 2.4, 2.42, 3.3, 0.065, "#aab3b5", { n: 14, windows: "glass" }); f.arch(M, 0.8, 2.4, 2.42, 2.84, 0.078, "#59656c", { n: 8, windows: "glass" });
  for (const a of [28, 62, 118, 152]) { const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; f.bar(M + 0.12 * c, 2.44 + 0.1 * s, M + 0.93 * c, 2.42 + 0.86 * s, 0.045, 0.1, BROWN, { step: 0.07 }); }
  for (let i = 0; i < 8; i++) { const p = (i * Math.PI) / 8, q = ((i + 1) * Math.PI) / 8; f.bar(M + 0.42 * Math.cos(p), 2.43 + 0.43 * Math.sin(p), M + 0.42 * Math.cos(q), 2.43 + 0.43 * Math.sin(q), 0.045, 0.1, BROWN, { step: 0.08 }); }
  for (const s of [-1, 1]) { f.bar(M + s * 1.12, 2.45, M + s * 0.98, 2.95, 0.12, 0.07, WOOD, { step: 0.1 }); f.bar(M + s * 0.98, 2.95, M + s * 0.55, 3.34, 0.12, 0.07, WOOD, { step: 0.1 }); f.box(M + s * 1.05 - 0.07, M + s * 1.05 + 0.07, 3.2, 3.42, 0.06, "#8f5a45"); }
  f.box(2.7, 5.05, 3.5, 3.84, 0.06, "#5d3a30"); for (const z of [3.6, 3.71]) f.box(2.75, 5.0, z, z + 0.02, 0.072, "#4a2d26"); f.box(2.66, 5.09, 3.8, 3.88, 0.09, WOOD);
  f.box(2.85, 4.91, 0.16, 2.3, 0.045, BROWN); f.box(2.8, 4.96, 2.26, 2.4, 0.12, "#6d503a"); f.box(2.8, 4.96, 2.3, 2.34, 0.15, "#4d3729");
  for (const [u, w] of [[3.2, 0.52], [3.88, 0.6], [4.56, 0.52]]) {
    f.box(u - w / 2, u + w / 2, 0.22, 2.22, 0.06, "#674a35"); f.box(u - 0.14, u + 0.14, 1.12, 2.08, 0.075, "#8e979b", { windows: "glass" }); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) f.bar(u - 0.13, 1.6 + i * 0.3 - 0.15 - s * 0.14 - 0.15, u + 0.13, 1.6 + i * 0.3 - 0.15 + s * 0.14 - 0.15, 0.022, 0.087, "#55595c", { step: 0.075 });
    f.box(u - 0.16, u + 0.16, 0.62, 0.98, 0.078, "#54392a"); f.box(u - 0.1, u + 0.1, 0.7, 0.9, 0.092, "#735440"); f.box(u - 0.16, u + 0.16, 0.28, 0.54, 0.078, "#54392a");
  }
  for (const u of [3.53, 4.23]) f.box(u - 0.035, u + 0.035, 0.2, 2.24, 0.1, "#50392a"); f.box(3.6, 3.66, 1.02, 1.2, 0.13, "#3a3a3a");
  for (const u of [2.6, 5.16]) { f.box(u - 0.09, u + 0.09, 2.08, 2.26, 0.26, "#d8c88f", { back: 0.09 }); f.box(u - 0.13, u + 0.13, 2.26, 2.33, 0.3, "#5b5d5e", { back: 0.05 }); f.box(u - 0.07, u + 0.07, 2.02, 2.08, 0.24, "#5b5d5e", { back: 0.1 }); }
  // The low stone wall under the frame and the steps
  f.box(-0.1, 2.55, 0, 0.21, 0.1, STONE); f.box(5.2, W + 0.05, 0, 0.21, 0.1, STONE); f.box(2.45, 5.25, 0, 0.13, 0.42, "#8f7a70"); f.box(2.7, 5.05, 0.13, 0.2, 0.12, "#6f5f57"); f.pipe(7.85, 0, 3.5, "#54403a", 0.14); f.bar(7.1, 4.0, 7.85, 3.45, 0.1, 0.24, "#54403a", { step: 0.12, back: 0.12 });
  // Gates of dark boards in the gaps on both sides
  for (const [x0, x1] of [[-1.6, -0.02], [W + 0.02, 9.7]]) { block(x0, x1, 0.3, 0.4, 0.05, 2.0, "#2d2928"); const k = wall([x0, 0.3], [x1, 0.3]); k.under(0, k.long, 1.9, (u) => 2.0 + 0.16 * (1 - ((2 * u) / k.long - 1) ** 2), 6, 0.01, "#2d2928"); for (let u = 0.12; u < k.long - 0.1; u += 0.2) k.box(u, u + 0.15, 0.1, 1.94, 0.02, "#38322f"); }
  // The sides and the back go on in the same way
  for (const [s, us] of [[wall([W, 0], [9.19, 10.35]), [0.12, 2.1, 4.2, 6.3, 8.4, 10.25]], [wall([0.87, 11.02], [0, 0]), [0.1, 2.2, 4.4, 6.6, 8.8, 10.92]], [wall([9.19, 10.35], [0.87, 11.02]), [0.1, 2.1, 4.2, 6.2, 8.24]]]) { s.timber({ posts: us.map((u) => [u, 0.2, 4.1]), rails: [[0.28, 0, s.long], [2.95, 0, s.long], [1.9, 0, s.long], [4.05, 0, s.long]] }, WOOD); s.box(0, s.long, 0, 0.2, 0.08, STONE); }
  const g = wall([9.19, 10.35], [0.87, 11.02]); for (const u of [3.15, 5.2]) g.win(u, 1.1, 2.05, 2.85, { frame: "#6b4e39", rows: 2 }); g.door(7.2, 1.0, 0.2, 1.84, BROWN);
  const d = loft(b, { at: atF, x0: 3.85, x1: 4.92, y: -0.2, foot: 4.3, eave: 6.25, top: 7.72, over: 0.62, out: 0.55, wall: "#423a37", tile: TILE, edge: "#7b7672", thick: 0.2 });
  d.box(0.1, 0.97, 4.75, 6.25, 0.05, "#574e4b"); for (let u = 0.12; u < 0.92; u += 0.17) d.box(u, u + 0.14, 4.78, 6.22, 0.064, "#635956"); for (const z of [4.95, 5.95]) d.box(0.12, 0.7, z, z + 0.05, 0.085, IRON); d.box(0.72, 0.95, 5.5, 5.62, 0.09, IRON); for (const u of [-0.02, 0.99]) d.box(u, u + 0.1, 4.6, 6.45, 0.09, WOOD); d.box(-0.05, 1.12, 6.32, 6.46, 0.1, WOOD); d.box(0.48, 0.6, 6.7, 7.3, 0.35, WOOD);
  return {
    id: "w346629322", zero: 89.88, name: "Estinghauserhof 8", shapeSources: sources(346629322, PHOTO("8, 1"), PHOTO("6, 1"), PHOTO("4, 1"), WEST),
    notes: `${HEIGHTS} The front with its arched door, the dormer and the gates follow the photo. The carving and the words in the beam over the door are left out. The roof behind the front one follows the aerial photo of 2024. The sides and the back are estimated.`, sections: b.out,
  };
}

/** Estinghauserhof 10: a plain plaster gable at the west end of the timber houses. */
export function estinghauserhof_10() {
  const b = house(440966.885, 5741701.611, 8.31), { add, block, roof, gutter, chimney, wall } = b, W = 7.91, PUTZ = "#c5bdb0", WHITE = "#ebe9e4", TILE = "#4b4a46", PLINTH = "#8b8985";
  add([[0, 0], [W, 0], [7.9, 6.96], [5.98, 6.95], [5.97, 9.01], [0, 9.01]], 0, 6.5, PUTZ);
  const r = roof({ y0: 0, y1: 7.1, left: [-0.22, 6.6], right: [8.13, 6.6], top: [4.02, 10.92], wall: PUTZ, tile: TILE }); roof({ y0: 7.1, y1: 9.12, left: [-0.22, 6.6], right: [6.05, r.R(6.05)], top: [4.02, 10.9], wall: PUTZ, tile: TILE, base: 6.4 }); block(4.02, 5.97, 7.0, 9.01, 6.4, 8.8, PUTZ);
  chimney(5.3, 4.9, 0.45, 0.45, 9.0, 10.75, "#6e5a52"); for (const [y, x] of [[1.3, 1.9], [2.6, 1.7], [3.9, 2.5], [5.4, 2.3]]) b.pane(x, x + 0.42, y, y + 0.3, ([v]) => r.L(v), { frame: "#8a9094", glass: "#cfd6da" });
  const f = wall([0, 0], [W, 0]); f.verge([[-0.22, 6.6], [4.02, 10.92], [8.13, 6.6]], 0.14, WHITE, TILE, { thick: 0.22, step: 0.12 }); for (const [u0, u1] of [[-0.22, 0.5], [7.45, 8.13]]) f.box(u0, u1, 6.36, 6.58, 0.13, WHITE);
  const side = wall([0, 9.01], [0, 0]); side.box(-0.05, 9.05, 6.34, 6.56, 0.06, WHITE); block(-0.36, -0.2, -0.12, 9.15, 6.5, 6.66, "#6c7072"); block(8.1, 8.26, -0.12, 7.05, 6.5, 6.66, "#6c7072");
  side.box(0.28, 1.12, 1.42, 2.76, 0.03, WHITE); side.louvre(0.36, 1.04, 1.5, 2.7, "#dfdeda", { d: 0.045 }); side.box(0.2, 1.2, 1.34, 1.43, 0.12, "#8f8c86"); side.pipe(8.86, 0, 6.3, "#7b7f80");
  f.box(-0.02, 3.72, 0, 0.36, 0.045, PLINTH); f.box(4.76, W + 0.02, 0, 0.4, 0.045, PLINTH); side.box(0, 9.01, 0, 0.36, 0.045, PLINTH); for (const u of [1.3, 6.1]) f.box(u - 0.45, u + 0.45, 0.06, 0.2, 0.06, "#4b4b4a");
  f.box(7.5, 7.56, 0.4, 6.35, 0.03, "#aba298"); f.pipe(7.8, 0, 6.35, "#7b7f80", 0.1);
  /** A window deep in its white reveal, with the box of a roller shutter. */
  const window = (u0, u1, z0, z1, shut) => { f.box(u0, u1, z0, z1, 0.03, WHITE); f.win((u0 + u1) / 2, u1 - u0 - 0.26, z0 + 0.04, z1 - 0.14, { cols: u1 - u0 > 1.1 ? 2 : 1, shut, shutter: "#d5d3cc", d: 0.045 }); f.box(u0 - 0.06, u1 + 0.12, z0 - 0.1, z0, 0.14, "#8b8883"); };
  window(1.18, 2.5, 4.22, 5.86, 0.15); window(3.88, 4.86, 4.22, 5.86, 0.12); window(5.98, 7.22, 4.22, 5.86, 0.55); window(1.14, 2.46, 1.2, 2.86, 0.16); window(5.84, 7.1, 1.22, 2.86, 0.18); window(3.34, 3.98, 7.32, 8.32, 0); window(4.42, 5.06, 7.32, 8.32, 0);
  for (const [u0, u1] of [[1.24, 2.3], [5.9, 6.95]]) { f.box(u0, u1, 1.2, 1.36, 0.2, "#4d5150"); for (let i = 0; i < 6; i++) f.box(u0 + 0.05 + i * 0.165, u0 + 0.17 + i * 0.165, 1.34, 1.45 + (i % 3) * 0.04, 0.2, ["#8d6a58", "#7a7a52", "#a07a68"][i % 3], { back: 0.05 }); }
  f.box(3.74, 4.76, 0.14, 2.86, 0.03, WHITE); f.door(4.25, 0.84, 0.16, 2.7, "#dddbd5", { over: 0.45, d: 0.045 }); f.box(3.74, 4.76, 0, 0.14, 0.18, "#a5a19a"); f.box(3.5, 3.62, 2.66, 2.78, 0.1, "#55534f");
  const g = wall([5.97, 9.01], [0, 9.01]); for (const u of [1.6, 4.4]) { g.win(u, 1.1, 1.1, 2.5); g.win(u, 1.1, 4.2, 5.6); } g.win(2.6, 0.8, 7.4, 8.4); const e = wall([W, 0], [7.9, 6.96]); for (const u of [2, 5]) e.win(u, 0.9, 4.3, 5.5);
  return {
    id: "w346629365", zero: 89.97, name: "Estinghauserhof 10", shapeSources: sources(346629365, PHOTO("10, 1"), PHOTO("8, 1"), WEST),
    notes: `${HEIGHTS} The gable on the lane and the west side follow the photos. The entrance door hides deep in the wall in the photos, so its leaf is estimated, as are the east side and the back.`, sections: b.out,
  };
}

/** Estinghauserhof 5: a white gable over a ground floor of brown boards, with a way for cars under one corner. */
export function estinghauserhof_5() {
  const b = house(440993.706, 5741700.495, -168.1), { add, block, roof, wall } = b, PUTZ = "#e6e3de", BETON = "#b3b0a6", WOOD = "#7d5a40", TILE = "#3d4146", METAL = "#a4acaf", FRAME = "#4b5054", X = -0.64, R = 9.18, D = 13.7;
  add([[X, 0], [R, 0], [R, D], [X, D]], 2.27, 6.5, PUTZ); block(4.02, R - 0.02, 0.02, D, 0, 2.3, WOOD); block(X + 0.03, 4.1, 5.2, D, 0, 2.3, BETON); block(X + 0.03, X + 0.28, 0.9, 5.3, 0, 2.27, BETON);
  // The boarded wall along the way, which narrows a little toward the back
  add([[4.05, 0.03], [4.05, 5.2], [3.2, 5.2], [3.35, 1.0]], 0, 2.3, WOOD); { const k = wall([3.35, 1.0], [4.05, 0.03]), q = wall([3.2, 5.2], [3.35, 1.0]); for (let z = 0.16; z < 2.2; z += 0.19) { k.box(0, k.long, z, z + 0.022, 0.012, "#5d4230"); q.box(0, q.long, z, z + 0.022, 0.012, "#5d4230"); } k.box(0.5, 0.78, 1.72, 2.0, 0.03, "#c9cdd0"); }
  const r = roof({ y0: 0, y1: D, left: [X - 0.05, 6.52], right: [R + 0.1, 6.52], top: [4.35, 12.72], wall: PUTZ, tile: TILE }), side = wall([X, D], [X, 0]), f = wall([X, 0], [R, 0]), back = wall([R, D], [X, D]), at = (x) => x - X;
  // Broad metal edges on both gables, a little over the tiles
  for (const [k, foot, top] of [[f, [at(X - 0.12), at(R + 0.16)], at(4.35)], [back, [at(X - 0.16), at(R + 0.12)], R - 4.35]]) { k.verge([[foot[0], 6.62], [top, 12.88], [foot[1], 6.62]], 0.06, METAL, METAL, { thick: 0.16, step: 0.14, lift: 0.1 }); for (let i = 0; i < 2; i++) { const [p, q] = [[foot[0], top], [top, foot[1]]][i]; k.verge([[p, i ? 12.88 : 6.62], [q, i ? 6.62 : 12.88]], 0.05, METAL, METAL, { thick: 0.1, step: 0.2, lift: 0.1 }); } }
  for (const y of [0.03, D - 0.48]) for (const [x0, x1, up] of [[X - 0.12, 4.35, r.L], [4.35, R + 0.16, r.R]]) b.plane([[x0, y], [x1, y], [x1, y + 0.45], [x0, y + 0.45]], 6.38, ([x]) => up(x) + 0.14, METAL, METAL);
  // The dark corrugated top of the gable
  { const lo = 9.92, l = at(r.atL(lo)), e = at(r.atR(lo)), m = at(4.35); f.triangle(l + 0.12, e - 0.12, lo, 12.6, 0.03, "#8e8c8f"); f.box(l, e, lo - 0.05, lo + 0.05, 0.08, METAL); for (let u = l + 0.35; u < e - 0.25; u += 0.17) { const top = 12.45 - (Math.abs(u - m) * (12.6 - lo)) / (m - l - 0.12); if (top - lo > 0.15) f.box(u, u + 0.05, lo + 0.05, top, 0.045, "#7c7a7e"); } }
  const window = (k, u, w, z0, z1) => { k.box(u - w / 2 - 0.03, u + w / 2 + 0.03, z0, z1 + 0.03, 0.02, shade(PUTZ, -16)); k.win(u, w, z0, z1, { cols: 2, frame: FRAME, pane: "#5d666c", t: 0.07, d: 0.035 }); k.box(u - w / 2 - 0.05, u + w / 2 + 0.05, z0 - 0.06, z0, 0.14, "#55595c"); };
  for (const x of [3.42, 6.28]) window(f, at(x), 1.3, 6.98, 8.38); for (const x of [2.12, 5.1, 7.78]) window(f, at(x), 1.36, 3.94, 5.48);
  // The boards of the ground floor, with two windows
  const g = wall([4.02, 0], [R, 0]); g.box(0, g.long, 0.05, 2.62, 0.035, WOOD); g.box(-0.02, g.long + 0.02, 2.62, 2.68, 0.07, METAL); for (let z = 0.2; z < 2.6; z += 0.19) g.box(0, g.long, z, z + 0.024, 0.05, "#5d4230"); for (const x of [5.1, 7.75]) { g.box(x - 4.02 - 0.66, x - 4.02 + 0.66, 0.82, 2.36, 0.056, "#5d4230"); g.win(x - 4.02, 1.2, 0.88, 2.32, { cols: 2, frame: FRAME, pane: "#5d666c", d: 0.07 }); g.box(x - 4.72, x - 3.32, 0.8, 0.88, 0.16, "#55595c"); }
  // The side on the parking lot: bare concrete with its joints, plaster over it, gutter, snow guard and roof windows
  side.box(0, D - 0.02, 2.84, 2.87, 0.015, shade(PUTZ, -40)); side.box(-0.02, D + 0.02, 2.25, 2.3, 0.02, shade(PUTZ, -30)); for (let u = 1.4; u < D - 1; u += 1.35) side.box(u, u + 0.03, 0.05, 2.2, 0.0, shade(BETON, -14)); block(X - 0.2, X - 0.02, 0.2, D - 0.2, 6.36, 6.52, "#8d9598"); { const x = X + 0.55, z = r.L(x); block(x, x + 0.05, 0.5, D - 0.5, z + 0.28, z + 0.33, "#565b5e"); block(x, x + 0.05, 0.5, D - 0.5, z + 0.12, z + 0.17, "#565b5e"); for (let y = 0.7; y < D - 0.5; y += 0.8) block(x, x + 0.06, y, y + 0.05, z, z + 0.33, "#565b5e"); }
  const glass = { frame: "#3a3d40", glass: "#dfe5ea" }; b.pane(1.75, 2.75, 8.95, 9.95, ([x]) => r.L(x), glass); b.pane(-0.15, 0.75, 6.95, 8.0, ([x]) => r.L(x), glass); { const z = r.L(0.95); block(0.93, 0.99, 6.35, 6.41, z - 0.1, z + 0.75, "#8d9598"); b.block(0.8, 0.88, 6.0, 6.75, z + 0.3, z + 1.0, "#64696d"); } block(2.75, 2.92, 1.45, 1.62, r.L(2.83) - 0.1, r.L(2.83) + 0.35, "#35383b");
  for (const y of [5.0, 9.6]) b.pane(6.4, 7.3, y, y + 0.9, ([x]) => r.R(x), glass);
  for (const x of [1.6, 4.4, 7.2]) { window(back, R - x, 1.3, 3.94, 5.48); if (x !== 4.4) window(back, R - x, 1.2, 6.98, 8.3); } for (const x of [5.4, 7.6]) window(back, R - x, 1.4, 0.3, 2.1); const w2 = wall([R, 0], [R, D]); for (const u of [3, 7, 11]) window(w2, u, 1.0, 4.2, 5.4);
  return {
    id: "w346627842", zero: 89.83, name: "Estinghauserhof 5", shapeSources: sources(346627842, PHOTO("5, 1"), WEST),
    notes: `${HEIGHTS} The gable on the lane, the side on the parking lot and the way for cars follow the photo. How deep that way is, the west side and the back are estimated.`, sections: b.out,
  };
}

/** Estinghauserhof 9: a narrow brick gable with three small arches, a long flower box and dark boards at the top. */
export function estinghauserhof_9() {
  const b = house(440974.604, 5741696.882, -167.5), { add, block, roof, wall } = b, W = 5.51, BRICK = "#8a6256", JOINT = "#735045", TILE = "#6b605a", STONE = "#c9b79c", IRON = "#2b2a2b";
  add([[0, 0], [W, 0], [5.1, 13.4], [-0.41, 13.4]], 0, 5.95, BRICK); add([[-0.41, 13.3], [5.1, 13.3], [5.05, 14.82], [-0.45, 14.66]], 0, 2.9, "#b9b4ab");
  const r = roof({ y0: 0, y1: 13.4, left: [-0.38, 5.6], right: [5.85, 5.6], top: [2.73, 10.4], wall: BRICK, tile: TILE }), f = wall([0, 0], [W, 0]);
  f.verge([[-0.38, 5.6], [2.73, 10.4], [5.85, 5.6]], 0.55, "#39322f", TILE, { thick: 0.24, under: "#2f2927" }); f.box(-0.1, 0.28, 5.35, 5.75, 0.4, "#39322f"); f.box(5.23, 5.6, 5.35, 5.75, 0.4, "#39322f"); block(5.8, 5.96, -0.3, 13.3, 5.5, 5.66, ZINC); block(-0.5, -0.34, -0.3, 13.3, 5.5, 5.66, ZINC);
  f.rows(0, W, 0, 5.5, 0.24, JOINT); for (let z = 5.7; z < 8.2; z += 0.24) f.box(max(0.02, r.atL(z) + 0.2), min(W - 0.02, r.atR(z) - 0.2), z, z + 0.025, 0.012, JOINT);
  // Three arches of cut stone, deep and dark behind
  for (const u of [1.6, 2.86, 4.12]) { f.arch(u, 1.2, 0, 2.2, 2.62, 0.04, STONE, { n: 10 }); f.arch(u, 0.92, 0.1, 2.1, 2.42, 0.055, "#2f2a28", { n: 8 }); f.box(u - 0.62, u + 0.62, 0, 0.2, 0.07, shade(STONE, -22)); f.box(u - 0.36, u + 0.36, 0.2, 2.05, 0.07, "#4a3f39"); f.box(u - 0.28, u + 0.28, 0.95, 1.98, 0.085, PANE, { windows: "glass" }); }
  // Windows with their shutters down, over a long flower box behind an iron rail
  for (const u of [1.6, 2.86, 4.12]) { f.box(u - 0.5, u + 0.5, 4.0, 5.3, 0.02, "#4d3029"); f.win(u, 0.9, 4.0, 5.22, { cols: 1, shut: 0.9, shutter: "#c3c4bf", d: 0.034 }); f.box(u - 0.56, u + 0.56, 5.24, 5.4, 0.04, "#96645a"); }
  f.box(0.85, 4.95, 3.6, 3.72, 0.34, "#4b3b34"); f.box(0.9, 4.9, 3.72, 3.98, 0.3, "#5a4a40", { back: 0.06 }); for (let i = 0; i < 20; i++) f.box(0.92 + i * 0.2, 1.12 + i * 0.2, 3.94, 4.06 + ((i * 7) % 5) * 0.03, 0.34 + ((i * 3) % 4) * 0.02, ["#6f8a45", "#87a052", "#5d7a3e"][i % 3], { back: 0.08 }); for (const z of [3.66, 4.02]) f.box(0.82, 4.98, z, z + 0.03, 0.43, IRON, { back: 0.4 }); for (let i = 0; i <= 8; i++) f.box(0.84 + i * 0.51, 0.88 + i * 0.51, 3.64, 4.04, 0.43, IRON);
  // The door in the gable, with a small iron balcony, under boards
  f.shape([[r.atL(8.3) + 0.15, 8.35], [2.73, 10.2], [r.atR(8.3) - 0.15, 8.35]], 8.25, 0.06, "#3d3532"); for (let u = 1.6; u < 3.9; u += 0.22) f.box(u, u + 0.03, 8.3, 8.3 + max(0.1, 1.75 - Math.abs(u - 2.73) * 1.52), 0.075, "#2b2523");
  f.arch(2.73, 1.2, 6.8, 7.95, 8.15, 0.03, "#5c3a31", { n: 6 }); f.win(2.73, 1.0, 6.82, 7.95, { cols: 2, d: 0.045, frame: "#5a4236" }); f.box(1.9, 3.56, 6.72, 6.8, 0.36, "#4b3b34"); f.box(1.9, 3.56, 7.32, 7.36, 0.36, IRON, { back: 0.33 }); for (const z of [6.95, 7.12]) f.box(1.9, 3.56, z, z + 0.025, 0.36, IRON, { back: 0.33 }); for (let i = 0; i <= 5; i++) f.box(1.9 + i * 0.324, 1.94 + i * 0.324, 6.8, 7.34, 0.35, IRON);
  f.pipe(5.3, 0, 5.4, "#5d5650");
  b.pane(1.2, 1.6, 5.6, 6.2, ([x]) => r.L(x)); b.pane(1.1, 1.5, 8.6, 9.2, ([x]) => r.L(x)); block(2.5, 2.95, 6.4, 6.8, 9.6, 10.75, "#8a857e");
  const g = wall([5.1, 13.4], [-0.41, 13.4]); for (const u of [1.5, 3.9]) g.win(u, 1.2, 3.6, 5.0); g.win(2.75, 1.0, 6.7, 8.0); const h = wall([5.05, 14.82], [-0.45, 14.66]); h.shop(0.5, 4.9, 0.2, 2.4, { n: 4, frame: SASH, pane: PANE });
  for (const [s, us] of [[wall([W, 0], [5.1, 13.4]), [3, 7.5, 11]], [wall([-0.41, 13.4], [0, 0]), [2.5, 6.5]]]) for (const u of us) s.win(u, 0.9, 3.8, 5.0);
  return {
    id: "w346627736", zero: 90.01, name: "Estinghauserhof 9", shapeSources: sources(346627736, WEST, PHOTO("5, 1")),
    notes: `${HEIGHTS} The gable follows the two street views, which show it at a sharp angle, so widths are less certain than heights. Its east edge is behind a plant and a sheet in the photo. The sides and the back are estimated.`, sections: b.out,
  };
}

/** Estinghauserhof 11: a red brick gable with an old shop window, and a taller part behind it. */
export function estinghauserhof_11() {
  const b = house(440968.17, 5741695.456, -167.07), { add, block, roof, wall, plane } = b, W = 6.81, BRICK = "#925243", JOINT = "#774235", TILE = "#685e58", WHITE = "#e6e4de", Y = 4.7;
  add([[0, 0], [W, 0], [7.0, Y + 0.1], [0.04, Y + 0.1]], 0, 4.3, BRICK); add([[0.04, Y], [7.05, Y], [7.45, 11.6], [0.12, 11.6]], 0, 5.0, "#b8b0a4");
  const r = roof({ y0: 0, y1: Y + 0.1, left: [-0.24, 4.05], right: [7.06, 4.05], top: [3.4, 8.72], wall: BRICK, tile: TILE }), q = roof({ y0: Y, y1: 11.7, left: [-0.25, 4.85], right: [7.55, 4.85], top: [3.55, 10.32], wall: "#4a4644", tile: TILE });
  const f = wall([0, 0], [W, 0]); f.verge([[-0.24, 4.05], [3.4, 8.72], [7.06, 4.05]], 0.22, "#3f3431", TILE, { thick: 0.2 }); { const k = wall([0.04, Y], [7.05, Y]); k.verge([[-0.29, 4.85], [3.51, 10.32], [7.5, 4.85]], 0.14, "#3f3431", TILE, { thick: 0.2 }); }
  f.rows(0, W, 0.2, 4.0, 0.235, JOINT); for (let z = 4.2; z < 8.2; z += 0.235) f.box(max(0.02, r.atL(z) + 0.2), min(W - 0.02, r.atR(z) - 0.2), z, z + 0.022, 0.012, JOINT);
  f.box(3.95, W + 0.02, 0, 0.18, 0.05, "#8d8a84");
  /** A window with a roller shutter in a white box, a ledge under it and a row of upright bricks over it. */
  const window = (u, w, z0, z1, shut) => { f.box(u - w / 2 - 0.08, u + w / 2 + 0.08, z1, z1 + 0.22, 0.02, shade(BRICK, 14)); f.win(u, w, z0, z1, { cols: 2, bar: 0.3, shut, shutter: "#e0dfd9", d: 0.034 }); f.box(u - w / 2, u + w / 2, z1 - 0.17, z1, 0.07, WHITE); f.box(u - w / 2 - 0.14, u + w / 2 + 0.14, z0 - 0.14, z0, 0.11, "#d9d5ca"); };
  window(0.9, 0.72, 3.4, 4.62, 0.98); window(2.22, 0.76, 3.4, 4.68, 0.94); window(4.12, 0.8, 3.4, 4.74, 0.52); window(5.5, 0.82, 3.42, 4.76, 0.8); f.win(3.36, 0.72, 5.5, 6.82, { cols: 2, frame: "#d9d7cf", d: 0.034 }); f.box(2.9, 3.82, 5.36, 5.5, 0.11, "#cfcabd"); f.box(2.92, 3.8, 6.82, 7.04, 0.02, shade(BRICK, 14));
  // The shop window stands out from the wall, under a white canopy
  f.box(0.75, 4.2, 0, 0.6, 0.12, "#a39e94"); f.box(1.9, 2.7, 0.12, 0.42, 0.135, "#55524d"); f.box(0.7, 4.28, 0.56, 0.67, 0.4, WHITE); f.box(0.78, 4.2, 0.67, 2.62, 0.34, "#b7b3a8"); f.shop(0.82, 4.16, 0.67, 2.6, { n: 2, frame: "#b7b3a8", pane: "#9aa3a6", d: 0.355, t: 0.06 });
  for (const s of [wall([4.2, -0.34], [4.2, 0]), wall([0.78, 0], [0.78, -0.34])]) s.box(0.04, 0.3, 0.74, 2.56, 0.012, "#c9c9c2");
  f.box(-0.12, W, 2.58, 2.8, 0.42, WHITE); f.box(-0.2, W + 0.08, 2.8, 2.92, 0.6, "#d8d5cc"); f.box(-0.2, W + 0.08, 2.92, 2.96, 0.62, "#8d8b85");
  f.arch(5.5, 0.98, 0.98, 2.2, 2.34, 0.025, "#7a3e30", { n: 6 }); f.win(5.5, 0.84, 1.0, 2.24, { cols: 1, shut: 0.97, shutter: "#e0dfd9", d: 0.04 }); f.box(4.95, 6.05, 0.84, 0.99, 0.12, "#d9d5ca"); f.box(6.4, 6.46, 1.3, 1.42, 0.03, "#dcdad4");
  block(W + 0.02, 7.62, 0.4, 0.5, 0.05, 2.1, "#3b3230"); { const k = wall([W + 0.02, 0.4], [7.62, 0.4]); for (let u = 0.05; u < 0.75; u += 0.15) k.box(u, u + 0.11, 0.1, 2.05, 0.02, "#463c39"); }
  block(7.02, 7.16, -0.15, Y, 3.96, 4.1, ZINC); block(-0.34, -0.2, -0.15, Y, 3.96, 4.1, ZINC); f.pipe(6.72, 0.1, 4.0, "#7b7f80");
  b.pane(1.6, 2.1, 5.6, 6.3, ([x]) => q.L(x), { glass: "#c9d2d8" }); const g = wall([7.45, 11.6], [0.12, 11.6]); for (const u of [1.7, 3.7, 5.7]) g.win(u, 1.2, 3.4, 4.7); for (const u of [1.7, 5.4]) g.win(u, 1.3, 0.9, 2.3); g.door(3.6, 1.0, 0.1, 2.2, "#8a8d8a", { pane: PANE }); g.win(3.7, 1.2, 6.4, 7.7); for (const u of [2.4, 5]) { wall([7.05, Y], [7.45, 11.6]).win(u, 1, 3.4, 4.6); wall([0.12, 11.6], [0.04, Y]).win(u, 1, 3.4, 4.6); }
  return {
    id: "w346627844", zero: 90.04, name: "Estinghauserhof 11", shapeSources: sources(346627844, WEST, PHOTO("5, 1")),
    notes: `${HEIGHTS} The gable follows the street view, which shows it at a sharp angle. The photos show that the front part is lower than LoD2 has it. The taller part behind it, which reaches farther back than the outline, follows LoD2 and the aerial photo of 2024. Its walls are estimated.`, sections: b.out,
  };
}

/** Estinghauserhof 13: a small gable in light plaster. */
export function estinghauserhof_13() {
  const b = house(440960.74, 5741693.741, -167.51), { add, block, roof, wall, plane } = b, W = 6.2, PUTZ = "#dad5c5", STONE = "#b8a283", TILE = "#5f5853", WHITE = "#efeeea";
  add([[0, 0], [W, 0], [W, 8.03], [0, 8.03]], 0, 4.75, PUTZ);
  const r = roof({ y0: 0, y1: 8.05, left: [-0.25, 4.6], right: [6.45, 4.6], top: [3.2, 7.95], wall: PUTZ, tile: TILE }), f = wall([0, 0], [W, 0]);
  f.verge([[-0.25, 4.6], [3.2, 7.95], [6.45, 4.6]], 0.28, "#5b4a42", TILE, { thick: 0.18, under: "#6b574c" }); block(6.4, 6.55, -0.2, 8.05, 4.5, 4.65, ZINC); block(-0.35, -0.2, -0.2, 8.05, 4.5, 4.65, ZINC); f.box(-0.02, W + 0.02, 0, 0.42, 0.04, "#cbc7bb"); f.box(-0.02, W + 0.02, 0.42, 0.5, 0.06, STONE);
  const window = (u, w, z0, z1) => { f.win(u, w, z0, z1, { cols: 2, bar: 0.28, frame: WHITE, sur: STONE, st: 0.13, sd: 0.05, top: 0.14, sill: true, sillColor: "#94836a" }); };
  for (const u of [1.35, 3.1, 4.85]) window(u, 0.92, 3.72, 4.85); window(1.35, 0.92, 1.0, 2.28); window(4.85, 0.92, 1.0, 2.28); window(3.1, 0.7, 5.75, 6.75); f.box(2.5, 3.7, 0.1, 2.5, 0.05, STONE); f.door(3.1, 0.95, 0.12, 2.36, "#6a5545", { d: 0.065, over: 0.4 }); f.box(2.4, 3.8, 0, 0.12, 0.35, "#a5a094");
  // The glass roof on the yard
  plane([[0.57, 8.03], [5.9, 8.03], [5.9, 11.91], [0.57, 11.91]], 2.35, ([, y]) => 2.85 - (y - 8.03) * 0.1, WHITE, "#b9c8cc"); for (let i = 0; i <= 7; i++) plane([[0.55 + i * 0.755, 8.03], [0.62 + i * 0.755, 8.03], [0.62 + i * 0.755, 11.93], [0.55 + i * 0.755, 11.93]], null, ([, y]) => 2.92 - (y - 8.03) * 0.1, WHITE, WHITE); block(0.57, 5.9, 11.8, 11.91, 0, 0.7, WHITE); for (const x of [0.57, 2.3, 4.05, 5.8]) block(x, x + 0.1, 11.8, 11.91, 0.7, 2.4, WHITE); wall([5.9, 11.85], [0.57, 11.85]).shop(0, 5.33, 0.7, 2.36, { n: 5, frame: WHITE, pane: "#a9b9be", d: 0.0 });
  const g = wall([W, 8.03], [0, 8.03]); g.win(1.5, 1.2, 3.2, 4.4); g.win(4.3, 1.2, 3.2, 4.4); g.shop(0.8, 4.8, 0.1, 2.3, { n: 3, frame: WHITE }); g.win(3, 0.9, 5.3, 6.4); const s = wall([W, 0], [W, 8.03]); for (const u of [2, 5.6]) { s.win(u, 1, 1.0, 2.3); s.win(u, 1, 3.0, 4.2); }
  return {
    id: "w346628159", zero: 90.07, name: "Estinghauserhof 13", shapeSources: sources(346628159, WEST, PHOTO("5, 1")),
    notes: `${HEIGHTS} The photos show this gable only from the side and from far away: its light plaster, the windows framed in stone and the roof edge follow them, and the number and width of the openings are estimated. The glass roof on the yard follows the aerial photo of 2024. The sides and the back are estimated.`, sections: b.out,
  };
}

/** Trippenhof 2-4: a bank of light brown brick and dark metal, with two steep roofs, a clock at its corner and an older house of red brick at its south end. */
export function trippenhof_2_4() {
  const b = house(441028.604, 5742083.791, -94.17), { add, block, saddle, roof, plane, chimney, dormer, gutter, wall } = b;
  const BRICK = "#ad9673", STRIPE = "#e0dcd4", METAL = "#48433f", GLASS = "#4a5358", EDGE = "#35312f", CLOCK = "#50433d", STONE = "#8f8b76", DARK = "#2b2a2a", TILE = "#54575a", GRAVEL = "#a49c8d", STEEL = "#b4b9bb", FLOOR = "#8b8780", RED = "#94513f", MORTAR = shade(BRICK, -26), DEEP = "#8b7a5f", SOFFIT = "#8a857b";
  /** A band around a floor along a line of spots: a light stripe, bricks over it, and a dark cap. The band lies on the left of the line's way. */
  const band = (spots, z0, z1, { stripe = 0.32, wide = 0.3 } = {}) => { for (let i = 0; i + 1 < spots.length; i++) {
    const [[ax, ay], [cx, cy]] = [spots[i], spots[i + 1]], long = Math.hypot(cx - ax, cy - ay), n = [-(cy - ay) / long, (cx - ax) / long], strip = (d0, d1, from, to, c) => add([[ax + n[0] * d0, ay + n[1] * d0], [cx + n[0] * d0, cy + n[1] * d0], [cx + n[0] * d1, cy + n[1] * d1], [ax + n[0] * d1, ay + n[1] * d1]], from, to, c);
    strip(-0.03, wide, z0, z0 + stripe, STRIPE); strip(0, wide, z0 + stripe, z1 - 0.09, BRICK); strip(-0.04, wide + 0.02, z1 - 0.09, z1, EDGE);
    const f = wall(spots[i], spots[i + 1]); for (let z = z0 + stripe + 0.29; z < z1 - 0.15; z += 0.29) f.box(0, long, z - 0.012, z + 0.012, 0.012, MORTAR);
  } };
  /** A dark rail over a band. */
  const rail = (p, q, z0, z1) => { const f = wall(p, q), n = Math.round(f.long / 1.75); f.box(0, f.long, z1 - 0.08, z1, 0, EDGE, { back: -0.08 }); f.box(0, f.long, z0 + 0.18, z0 + 0.215, -0.01, EDGE, { back: -0.07 }); for (let i = 0; i <= n; i++) { const u = max(0.04, min(f.long - 0.04, (f.long * i) / n)); f.box(u - 0.04, u + 0.04, z0, z1 - 0.08, 0, EDGE, { back: -0.08 }); } };

  // The ground floor, and the floor over it, which reaches far out
  add([[-22.19, 3.86], [-10, 3.86], [-10, 2.2], [-2.5, 2.2], [-2.5, 16.5], [-22.2, 16.5]], 0, 3.7, DEEP); block(-18.9, 4.87, 16.4, 33.4, 0, 3.7, BRICK); block(-2.6, 18.6, -0.3, 19.6, 0, 8.02, BRICK); block(4.8, 10.5, 13, 27.3, 0, 8, BRICK);
  add([[-22.35, 1.35], [-17.35, 1.35], [-17.35, -1.1], [2, -1.1], [2, 3], [-2, 14], [-22.35, 14]], 3.66, 4.5, "#c9c4b9", { roofColor: FLOOR }); block(-22.35, -2, 13.9, 34.85, 3.66, 4.5, "#c9c4b9", { roofColor: FLOOR }); block(-2.1, 7.95, 27.2, 34.85, 3.66, 4.5, "#c9c4b9", { roofColor: FLOOR });
  band([[-22.4, 34.9], [-22.4, 1.3], [-17.4, 1.3], [-17.4, -1.15], [1.95, -1.15]], 3.65, 5.4); band([[8, 27.3], [8, 34.9], [-22.4, 34.9]], 3.65, 5.4);
  block(-17.4, -16.2, -1.1, 1, 0, 3.7, BRICK); rail([-22.35, 1.4], [-17.3, 1.4], 5.4, 5.98); rail([-15.55, -1.05], [1.9, -1.05], 5.4, 5.98); rail([-22.35, 13], [-22.35, 1.5], 5.4, 5.98);
  // A section has no underside, so a thin plate closes each floor from below
  add([[-22.35, 1.35], [-17.35, 1.35], [-17.35, -1.1], [2, -1.1], [2, 3], [-2, 14], [-22.35, 14]], 3.6, 3.645, SOFFIT); block(-22.35, -2, 13.9, 34.85, 3.6, 3.645, SOFFIT); block(-2.1, 7.95, 27.2, 34.85, 3.6, 3.645, SOFFIT); block(-20.15, -9.45, 1.75, 13.2, 7.8, 7.845, SOFFIT); block(-17.42, -15.43, -1.22, 1.97, 6.3, 6.335, EDGE); block(-3.57, -0.5, 3.53, 7.5, 7.9, 7.945, SOFFIT); block(18.3, 23, -1.25, 5.5, 3.6, 3.645, SOFFIT); block(-0.55, 18.4, -0.95, 0, 7.92, 7.945, EDGE);
  // What lies in the shade below: a long window, a blank board, and doors of glass
  const west = wall([-22.19, 3.86], [-10, 3.86]); west.shop(1.5, 5.6, 1.6, 2.62, { n: 3, frame: DARK, pane: "#767c7c" }); west.box(6.9, 8.3, 1.0, 2.95, 0.06, DARK); west.box(7.02, 8.18, 1.1, 2.85, 0.075, "#5f7583");
  const doors = wall([-11.6, 2.14], [-2.5, 2.14]); doors.box(0, 9.1, 0.6, 3.66, 0, DARK, { back: -0.1 }); doors.shop(0, 9.1, 0.72, 3.4, { n: 8, frame: DARK, pane: "#4a5051", over: 0.72, d: 0.03, t: 0.1 }); block(-11.7, -11.55, 2.1, 3.9, 0, 3.66, DARK);
  block(-16.1, -2.5, -0.3, 3.9, 0, 0.72, "#77716a"); for (const [y, z] of [[-0.65, 0.58], [-1.0, 0.44]]) block(-16.1, -11.8, y, 0, 0, z, "#77716a");
  // Low walls of rough stone with plants, two handrails, and the posts of a glass sculpture
  const bed = (ring, top, green) => { add(ring, 0, top, STONE, { roofColor: green ? "#6f7a55" : "#8f8272" }); };
  bed([[-22.0, -0.4], [-21.3, -2.5], [-19.5, -3.25], [-17.6, -2.7], [-17.6, 1.2], [-21.6, 1.2]], 1.0); bed([[-11.7, -2.9], [-7.6, -2.9], [-2.6, -1.9], [-2.6, 0], [-11.7, 0]], 1.0, true);
  for (const [x, y, w, d, h, c] of [[-10.9, -1.3, 0.9, 0.5, 0.3, "#a49d90"], [-9.4, -1.9, 1.3, 0.8, 0.26, "#51633f"], [-7.4, -1.6, 1.5, 0.8, 0.24, "#596b45"], [-5.3, -1.3, 1.0, 0.6, 0.28, "#a49d90"], [-20.6, -1.8, 0.4, 0.3, 0.14, "#a77a62"], [-19.9, -2.4, 0.35, 0.3, 0.14, "#c0b7a6"], [-18.4, -1.8, 0.5, 0.35, 0.15, "#a77a62"]]) block(x - w / 2, x + w / 2, y - d / 2, y + d / 2, 0.9, 1 + h, c);
  for (const [x, y, w] of [[-21.2, -1.7, 0.18], [-19.4, -2.5, 0.18], [-20.0, -0.75, 0.14]]) block(x - w / 2, x + w / 2, y - w / 2, y + w / 2, 0.95, 3.55, STEEL);
  for (const [p, q] of [[[-21.2, -1.7], [-20.0, -0.75]], [[-20.0, -0.75], [-19.4, -2.5]]]) { const g = wall(p, q); g.box(0, g.long, 1.0, 1.12, 0.04, STEEL, { back: -0.06 }); g.box(0, g.long, 3.44, 3.5, 0.02, "#aab4b8", { back: -0.05 }); }
  for (const x of [-15.9, -11.95]) { for (const [y, z, h] of [[-0.35, 0.7, 0.92], [-1.65, 0.3, 0.86]]) block(x - 0.03, x + 0.03, y - 0.03, y + 0.03, z - 0.2, z + h, STEEL); plane([[x - 0.03, -1.7], [x + 0.03, -1.7], [x + 0.03, -0.3], [x - 0.03, -0.3]], 1.05, ([, y]) => 1.18 + ((y + 1.7) * 0.46) / 1.4, STEEL, STEEL); }
  // A blank board on the band, and a pole
  wall([-17.4, -1.15], [2, -1.15]).box(1.12, 2.65, 4.0, 5.0, 0.16, "#dfe2e2"); add(b.ring(-10.2, -0.55, 0.06, 6), 4.4, 12.1, "#d5d7d6");

  // The first floor of the north part, set back behind a terrace, and the bricks that reach out over it
  block(-19.65, -9.4, 3.7, 13.1, 4.4, 7.9, DARK); block(-18.8, 4.87, 13, 33.4, 4.4, 9.42, METAL, { roofColor: GRAVEL }); block(4.8, 10.5, 13, 27.3, 7.9, 9.42, BRICK, { roofColor: GRAVEL });
  const up = wall([-19.65, 3.7], [-9.4, 3.7]); for (const [a, c] of [[0.02, 1.1], [2.95, 4.2]]) up.box(a, c, 4.5, 7.8, 0.03, METAL); up.shop(1.25, 2.6, 4.5, 7.75, { n: 1, over: 0.75, frame: DARK, pane: "#59625f" }); up.shop(3.2, 4.4, 4.5, 7.4, { n: 1, frame: DARK, pane: "#aebabf", over: 1.1, d: 0.04 }); up.shop(5.0, 10.2, 4.5, 7.7, { n: 4, frame: DARK, over: 0.75 });
  block(-20.15, -9.45, 1.75, 13.2, 7.85, 8.2, "#d2ccc1", { roofColor: GRAVEL }); block(-20.1, -9.5, 1.8, 13.2, 8.1, 9.35, BRICK, { roofColor: GRAVEL }); band([[-20.2, 33.45], [-20.2, 1.7], [-17.2, 1.7]], 7.85, 9.6, { stripe: 0.3, wide: 1.45 }); band([[-15.6, 1.7], [-9.4, 1.7], [-9.4, 7.6]], 7.85, 9.6, { stripe: 0.3 });
  // The pier with the clocks
  block(-17.2, -15.6, -1.0, 1.95, 4.4, 9.51, BRICK); block(-17.24, -15.56, -1.04, 2, 9.51, 9.62, EDGE); block(-17.45, -15.4, -1.25, 2.0, 6.42, 7.8, CLOCK); block(-17.4, -15.45, -1.2, 1.95, 6.34, 6.42, EDGE);
  for (const [f, u] of [[wall([-17.45, 2], [-17.45, -1.25]), 2.3], [wall([-17.45, -1.25], [-15.4, -1.25]), 1.16]]) {
    f.disc(u, 7.12, 0.5, 0.03, "#2f2b2a", 14); f.disc(u, 7.12, 0.46, 0.05, "#f3f4f2", 14); for (let i = 0; i < 12; i++) { const t = (i * Math.PI) / 6; f.box(u + 0.38 * Math.sin(t) - 0.018, u + 0.38 * Math.sin(t) + 0.018, 7.12 + 0.38 * Math.cos(t) - 0.03, 7.12 + 0.38 * Math.cos(t) + 0.03, 0.062, "#2f2f30"); }
    f.bar(u, 7.12, u + 0.06, 7.36, 0.05, 0.066, "#1f1f20", { step: 0.05 }); f.bar(u - 0.04, 7.2, u + 0.18, 6.78, 0.035, 0.074, "#1f1f20", { step: 0.05 });
  }
  const jo = [wall([-17.2, 1.7], [-17.2, -1]), wall([-17.2, -1], [-15.6, -1]), wall([-15.6, -1], [-15.6, 1.7])]; for (const f of jo) for (const [z0, z1] of [[5.45, 6.3], [7.95, 9.45]]) for (let z = z0; z < z1; z += 0.29) f.box(0, f.long, z - 0.012, z + 0.012, 0.012, MORTAR);
  // The steep roof over it, with a gable of dark panels
  block(-19.6, -9.4, 3.7, 13.4, 9.3, 12.42, METAL); const r = roof({ y0: 3.72, y1: 13.4, left: [-18.45, 12.4], right: [-9.95, 12.4], top: [-14.2, 16.7], wall: METAL, tile: "#5a5d49", tileRight: "#575a5a", base: 12.3 }), g = wall([-19.6, 3.7], [-9.4, 3.7]);
  g.gable([[1.15, 12.42], [5.4, 16.74], [9.65, 12.42]], 12.3, METAL, "#77797a", { d: 0.02, thick: 0.1 }); g.box(0, 1.1, 12.3, 12.45, 0.06, EDGE); g.box(9.7, 10.2, 12.3, 12.45, 0.06, EDGE);
  for (const u of [1.2, 2.55, 3.95, 5.35, 6.7, 8.05]) g.box(u - 0.08, u + 0.08, 9.6, max(12.3, r.at(u - 19.6) - 0.32), 0.07, "#211f1f"); g.box(0, 10.2, 11.35, 11.38, 0.04, "#25221f"); for (const [a, c] of [[2.7, 3.8], [6.85, 7.95]]) g.box(a, c, 11.42, min(r.at(a - 19.6), r.at(c - 19.6)) - 0.35, 0.045, shade(METAL, a > 5 ? 16 : 6));
  const n = wall([-19.6, 13.4], [-19.6, 3.7]); for (const u of [2.4, 4.8, 7.2, 8.5]) n.box(u - 0.02, u + 0.02, 9.7, 12.3, 0.02, "#25221f"); n.box(0, 9.7, 12.3, 12.45, 0.06, EDGE);

  // Between the two roofs: a terrace, and a box of bricks
  block(-9.5, -0.5, 7.4, 13.1, 4.4, 9.42, BRICK, { roofColor: GRAVEL }); block(-3.5, -0.4, 3.7, 7.5, 4.4, 8.1, BRICK); block(-3.55, -0.5, 3.55, 7.5, 7.98, 9.4, BRICK, { roofColor: GRAVEL }); band([[-3.6, 7.4], [-3.6, 3.5], [-0.5, 3.5]], 7.95, 9.8, { stripe: 0.3 }); band([[-9.4, 7.35], [-3.6, 7.35]], 7.95, 9.7, { stripe: 0.3 });
  const mid = wall([-9.4, 7.4], [-3.6, 7.4]); mid.shop(0.5, 5.5, 4.5, 7.5, { n: 4, frame: EDGE, over: 0.7 }); const s1 = wall([-3.5, 7.4], [-3.5, 3.7]); s1.shop(1.0, 2.3, 4.5, 7.4, { n: 1, frame: EDGE, over: 0.7 }); const s2 = wall([-3.5, 3.7], [-0.5, 3.7]); s2.shop(1.55, 2.5, 4.5, 7.6, { n: 1, frame: EDGE, over: 0.75 });

  // The south part: piers of brick through both floors, with deep windows between them
  const slots = [0, 1, 2, 3, 4, 5].map((i) => [1.97 + i * 2.508, 3.16 + i * 2.508]), piers = slots.map(([, c], i) => [c, slots[i + 1]?.[0] ?? 18.3]);
  const rows = (f, u0, u1, z0, z1) => { for (let z = z0 + 0.29; z < z1 - 0.05; z += 0.29) f.box(u0 + 0.012, u1 - 0.012, z - 0.012, z + 0.012, 0.012, MORTAR); };
  block(-2.5, 1.97, -0.85, 0, 0, 3.66, BRICK); block(-0.5, 1.97, -0.85, 0, 5.3, 8.02, BRICK); rows(wall([-0.5, 3.5], [-0.5, -0.85]), 0, 4.35, 5.4, 8); rows(wall([-0.5, -0.85], [1.97, -0.85]), 0, 2.47, 5.4, 8); rows(wall([-2.5, -0.85], [1.97, -0.85]), 0, 4.47, 1.0, 3.66); rows(wall([-2.5, 2.2], [-2.5, -0.85]), 0, 3.05, 1.0, 3.66);
  for (const [a, c] of piers) { block(a, c, -0.85, -0.2, 0, 8.02, BRICK); block(a - 0.02, c + 0.02, -1.18, -0.2, 3.65, 3.97, STRIPE); block(a, c, -1.15, -0.2, 3.97, 5.27, BRICK); block(a - 0.03, c + 0.03, -1.19, -0.2, 5.27, 5.36, EDGE); const f = wall([a, -0.85], [c, -0.85]), k = wall([a, -1.15], [c, -1.15]); rows(f, 0, c - a, 1.0, 3.65); rows(f, 0, c - a, 5.4, 8); rows(k, 0, c - a, 3.97, 5.27); }
  for (const [a, c] of slots) {
    block(a, c, -0.8, -0.2, 3.62, 5.3, BRICK); block(a, c, -0.8, -0.2, 7.05, 8.02, "#5b5754"); block(a, c, -0.52, -0.2, 1.6, 3.7, DARK); block(a + 0.1, c - 0.1, -0.55, -0.2, 1.8, 3.6, GLASS, { windows: "glass" }); block(a, c, -0.63, -0.2, 5.3, 7.1, DARK); block(a + 0.1, c - 0.1, -0.66, -0.2, 5.42, 7.0, GLASS, { windows: "glass" }); block(a, c, -1.0, -0.2, 5.2, 5.34, METAL); block(a, c, -0.79, -0.2, 0.6, 1.7, "#5b5754"); for (const z of [0.85, 0.95, 1.05]) wall([a, -0.79], [c, -0.79]).box(0.12, 1.07, z, z + 0.04, 0.012, "#7d7975");
  }
  block(-2.55, 18.35, -0.92, -0.2, 0, 0.98, STONE); { const f = wall([-2.55, -0.92], [18.35, -0.92]); for (const [z, s] of [[0.32, 0], [0.64, 0.5]]) { f.box(0, 20.9, z - 0.015, z + 0.015, 0.012, shade(STONE, -28)); for (let u = 0.4 + s; u < 20.8; u += 1.0) f.box(u - 0.015, u + 0.015, z - 0.32, z, 0.014, shade(STONE, -28)); } }
  // Dark metal around the top, and the steep roof
  block(-0.6, 18.45, -1.0, 12.4, 7.98, 9.52, METAL, { roofColor: "#5b5856" }); { const f = wall([-0.6, -1.0], [18.45, -1.0]); f.box(-0.04, 19.09, 9.5, 9.64, 0.05, EDGE); f.box(0, 19.05, 7.95, 8.02, 0.02, EDGE); for (let u = 2.35; u < 18.9; u += 2.4) f.box(u - 0.012, u + 0.012, 8.02, 9.5, 0.012, shade(METAL, -18)); const l = wall([-0.6, 3.5], [-0.6, -1]); l.box(0, 4.54, 9.5, 9.64, 0.05, EDGE); l.box(2.2, 2.225, 8.02, 9.5, 0.012, shade(METAL, -18)); }
  const { F, B, atF, atB } = saddle({ x0: -0.5, x1: 18.35, front: [0.7, 9.8], back: [11.2, 9.8], top: [6.0, 15.6], wall: METAL, tile: TILE, base: 9.4 });
  const gable = wall([-0.5, 11.2], [-0.5, 0.7]), other = wall([18.35, 0.7], [18.35, 11.2]); gable.gable([[0, 9.82], [5.2, 15.64], [10.5, 9.82]], 9.5, METAL, "#5c5856", { d: 0.06, thick: 0.17 }); other.gable([[0, 9.82], [5.3, 15.64], [10.5, 9.82]], 9.5, METAL, "#5c5856", { d: 0.06, thick: 0.17 });
  for (const [f, m] of [[gable, 5.2], [other, 5.3]]) { const top = (u) => 15.6 - Math.abs(u - m) * 1.095 - 0.22; for (let u = m - 3.75; u < m + 4; u += 1.25) f.box(u - 0.012, u + 0.012, 9.6, top(u), 0.092, "#2a2726"); for (const z of [11.0, 12.4, 13.8]) { const h = (15.3 - z) / 1.095; f.box(m - h, m + h, z - 0.012, z + 0.012, 0.094, "#2a2726"); } }
  chimney(0.2, 5.85, 1.4, 2.2, 9.6, 16.25, METAL, EDGE); chimney(17.85, 6, 0.95, 2.3, 9.6, 16.05, METAL, EDGE);
  for (const x of [10.8, 16.0]) dormer({ at: atF, x0: x - 1.1, x1: x + 1.1, y: 0.95, foot: 9.6, eaves: 10.15, top: 11.85, wall: METAL, tile: TILE, edge: EDGE, over: 0.2 });
  // Dark strips and a roof window on the back
  for (const [a, c, z0, z1, color] of [[0.6, 12.2, 11.9, 13.2, "#2c3038"], [13.4, 18.0, 11.9, 13.2, "#2c3038"], [3.2, 4.3, 13.7, 14.95, "#c9d3d8"]]) plane([[a, atB(z1)], [c, atB(z1)], [c, atB(z0)], [a, atB(z0)]], 11, ([, y]) => B(y) + 0.08, color, color);
  for (const x of [6.8, 10.6, 13.5, 16.0]) { for (const e of [-1, 1]) b.facet([[x + e * 0.95, 11.3, 10.5], [x, 11.3, 11.7], [x, atB(11.7) - 0.1, 11.7], [x + e * 0.95, atB(10.5) - 0.1, 10.5]], 9.6, METAL, TILE); block(x - 0.8, x + 0.8, atB(10.5), 11.2, 9.5, 10.5, METAL); wall([x + 0.8, 11.3], [x - 0.8, 11.3]).box(0.2, 1.4, 9.75, 10.45, 0.02, PANE, { windows: "glass" }); }
  // The terrace at the south end of the front, over a deep recess with a door of glass
  block(18.3, 23, -1.25, 5.5, 3.66, 4.95, "#c9c4b9", { roofColor: FLOOR }); band([[18.35, 0], [18.35, -1.3], [23.05, -1.3], [23.05, 5.6]], 3.65, 5.4); block(18.3, 23, 0.6, 5.6, 0, 3.7, BRICK); block(22.35, 23, -0.85, 0.7, 0, 3.7, BRICK); block(18.3, 23, -0.9, 0.7, 0, 0.35, STONE); wall([18.4, 0.6], [22.35, 0.6]).shop(0.05, 3.9, 0.4, 3.5, { n: 3, frame: DARK, pane: "#4a5051", over: 0.7 }); for (const [x, w, h] of [[19.4, 1.2, 0.4], [21.2, 1.5, 0.55], [22.4, 0.8, 0.35]]) block(x - w / 2, x + w / 2, -0.95, -0.35, 4.9, 5.3 + h, "#5d6b4a");

  // The low wing behind, and the older house of red brick
  block(10.4, 23.4, 18.9, 20.4, 0, 5.1, BRICK, { roofColor: GRAVEL }); block(10.4, 15.6, 12.3, 19, 0, 4.7, BRICK, { roofColor: "#8f8b84" });
  const h = saddle({ x0: 18.4, x1: 35.4, front: [5.0, 7.05], back: [18.75, 7.3], top: [12.1, 11.5], wall: RED, tile: "#5a5b57", base: 6.6 }); block(22.12, 34.95, 5.61, 18.2, 0, 7.15, RED); plane([[15.6, 12.1], [18.4, 12.1], [18.4, 18.75], [15.6, 18.75]], 0, ([, y]) => h.B(y), RED, "#5a5b57"); block(18.3, 22.2, 5.6, 18.2, 0, 7.15, RED);
  gutter(23.05, 35.4, 4.98, 7.05); block(23.05, 35.3, 5.15, 5.62, 6.62, 6.98, "#4a3a34"); block(34.9, 35, 5.61, 18.2, 0, 7.1, RED);
  const q = wall([23.05, 5.61], [34.95, 5.61]), LIGHT = "#efeeea"; q.pipe(11.78, 0.1, 6.9, "#8f9496");
  for (const u of [1.6, 4.5, 7.4, 10.3]) for (const z of [0.5, 4.0]) q.win(u, 1.4, z, z + 2.1, { cols: 2, bar: 0.36, frame: LIGHT, sill: true, sillColor: shade(RED, -30) });
  const e = wall([35, 5.61], [35, 18.2]); e.shape([[0, 7.1], [6.45, 11.15], [12.59, 7.45]], 6.9, 0.02, RED); e.verge([[-0.6, 7.0], [6.49, 11.5], [13.14, 7.3]], 0.34, "#d8d6d0", "#5a5b57", { thick: 0.2, step: 0.15 }); e.box(4.2, 12.59, 4.5, 4.62, 0.04, shade(RED, -20)); for (const u of [4.7, 6.2]) e.win(u, 0.6, 3.2, 4.4, { cols: 1, frame: "#4d3a34" });
  const t = wall([34.95, 18.2], [15.7, 18.2]); for (const u of [2, 5, 8]) for (const z of [0.6, 4.1]) t.win(u, 1.1, z, z + 1.9, { cols: 2, bar: 0.36, frame: LIGHT, sill: true, sillColor: shade(RED, -30) }); { const y = 15, z = h.B(y); chimney(29.5, y, 1.6, 0.9, z - 0.6, z + 0.7, "#6b6460"); }

  // The flat roofs: light covers over the rooms below, and long windows under them
  block(-18.85, 4.9, 33.2, 33.45, 4.5, 9.7, METAL); block(10.35, 10.55, 13, 27.3, 9.3, 9.7, EDGE); block(4.75, 4.95, 27.3, 33.45, 9.3, 9.7, EDGE);
  for (const [x0, x1, y0, y1, z] of [[-16.9, -14.5, 13.5, 14.7, 10.9], [-13.8, -7.0, 13.6, 15.6, 11.7], [-6.2, 5.7, 22.7, 24.0, 10.4]]) { block(x0, x1, y0, y1, 9.4, z - 0.35, "#c3ccd0"); b.roof({ y0, y1, left: [x0, z - 0.36], right: [x1, z - 0.36], top: [(x0 + x1) / 2, z], wall: "#c3ccd0", tile: "#d5dde0" }); } block(9.5, 10.3, 19.9, 26.8, 9.4, 9.85, "#cdd6d9");
  // The back: bricks over long windows on the first floor, and a terrace all along
  for (const [p, r1] of [[[4.9, 33.45], [-18.85, 33.45]], [[-18.85, 33.45], [-18.85, 13.4]], [[4.9, 27.3], [4.9, 33.45]], [[10.55, 13], [10.55, 27.3]]]) { const f = wall(p, r1); f.shop(0.3, f.long - 0.3, 5.5, 7.75, { n: Math.round(f.long / 1.7), frame: DARK, d: 0.03 }); f.box(0, f.long, 7.95, 8.25, 0.5, STRIPE); f.box(0, f.long, 8.25, 9.62, 0.47, BRICK); f.box(0, f.long, 9.62, 9.72, 0.5, EDGE); }
  for (const [p, r1] of [[[4.87, 33.4], [-18.9, 33.4]], [[-18.9, 33.4], [-18.9, 16.6]], [[10.5, 19.7], [10.5, 27.3]], [[-22.2, 16.5], [-22.2, 3.86]]]) { const f = wall(p, r1); f.shop(0.8, f.long - 0.8, 0.9, 3.2, { n: Math.round(f.long / 2), frame: DARK, d: 0.03 }); }
  return {
    id: "w346630535", zero: 89.22, name: "Trippenhof 2-4", shapeSources: sources(346630535, "Trippenhof 2-4, 1, Oelde, Landkreis Warendorf.jpg", "Trippenhof, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The brick bands, piers with deep windows, dark metal, clocks and both steep roofs follow the photos. The board and the pole at the front are blank, and the glass sculpture shows only its posts. The back and the red brick house at the south end follow the state's 3D mesh, with estimated windows. Solar panels on the flat roof are left to the map's solar data.`,
    sections: b.out,
  };
}

/** Trippenhof 7: a narrow, tall house of brick and timber whose gable of dark boards reaches out over the lane. */
export function trippenhof_7() {
  const b = house(441019.068, 5742069.409, 81.82), { add, block, plane, wall } = b, BRICK = "#96594a", JOINT = "#b98f7c", BOARD = "#6f4439", WOOD = "#453a35", SLATE = "#7f8488", WHITE = "#eceae5", MIX = "#7b5446", ridge = (y) => 2.2 + 0.058 * (y + 0.45), S = ([x, y]) => 10.5 - (ridge(y) - x) * 0.735, N = ([x, y]) => 10.5 - (x - ridge(y)) * 0.773;
  add([[-0.75, 0], [5.27, 0], [5.19, 8.26], [0.35, 9.4]], 0, 8.0, BRICK); block(-0.75, 5.27, -0.4, 0.2, 6.6, 8.0, BOARD);
  plane([[-1.0, -0.45], [ridge(-0.45), -0.45], [ridge(9.1), 9.1], [0.1, 9.35]], 7.9, S, BOARD, MIX); plane([[ridge(-0.45), -0.45], [5.5, -0.45], [5.42, 8.3], [ridge(9.1), 9.1]], 7.9, N, BOARD, "#666b70");
  // Slates along the edge of the roof, moss on its ridge, and the gutter
  plane([[ridge(0), -0.44], [5.49, -0.44], [5.49, 0.05], [ridge(0), 0.05]], 7.92, (p) => N(p) + 0.04, BOARD, SLATE); plane([[-0.99, -0.44], [ridge(0), -0.44], [ridge(0), 0.05], [-0.99, 0.05]], 7.92, (p) => S(p) + 0.04, BOARD, SLATE); block(ridge(4) - 0.12, ridge(4) + 0.12, 0.05, 9.0, 10.3, 10.53, "#6d7350");
  block(5.44, 5.58, -0.5, 8.2, 7.8, 7.93, ZINC); block(-1.12, -0.98, -0.5, 4.6, 7.98, 8.1, ZINC);
  const f = wall([-0.75, 0], [5.27, 0]), g = wall([-0.75, -0.45], [5.27, -0.45]), W = 6.02, X = (x) => x + 0.75;
  // The gable of boards, and what holds it up
  for (let u = 0.22; u < W; u += 0.24) { const top = min(S([u - 0.75, -0.45]), N([u - 0.75, -0.45])) - 0.22; g.box(u - 0.012, u + 0.012, 6.62, top, -0.03, shade(BOARD, -26), { back: -0.1 }); g.box(u - 0.012, u + 0.012, 7.9, top, 0.012, shade(BOARD, -26)); }
  f.box(-0.03, W + 0.03, 6.48, 6.64, 0.42, WOOD, { back: 0.3 }); for (const u of [0.1, 2.0, 4.0, W - 0.1]) f.box(u - 0.08, u + 0.08, 6.42, 6.6, 0.4, WOOD);
  for (const u of [X(-0.05), X(1.65), X(3.4)]) g.win(u, 0.85, 6.78, 7.82, { cols: 2, frame: WHITE, sur: WOOD, st: 0.08, sd: 0.05 }); g.win(X(1.95), 0.75, 8.35, 9.45, { cols: 2, frame: WHITE, sur: WOOD, st: 0.08, sd: 0.05 });
  g.verge([[-0.25, 8.17], [X(2.2), 10.52], [X(5.5), 7.97]], 0.08, WOOD, SLATE, { thick: 0.18, step: 0.08 });
  // Brick walls with windows under low arches
  f.box(-0.02, W + 0.02, 0, 0.75, 0.05, "#8d8a83"); for (let z = 0.98; z < 6.4; z += 0.31) f.box(0.02, W - 0.02, z - 0.01, z + 0.01, 0.014, JOINT);
  for (const u of [X(-0.05), X(1.65), X(3.4)]) { f.arch(u, 1.0, 3.45, 4.75, 4.95, 0.018, shade(BRICK, -34), { n: 6 }); f.win(u, 0.9, 3.55, 4.85, { cols: 2, bar: 0.34, frame: WHITE, d: 0.026, arch: 0.12 }); f.box(u - 0.55, u + 0.55, 3.38, 3.48, 0.07, "#8d8a83"); }
  for (const u of [X(-0.05), X(2.3)]) { f.arch(u, 1.05, 1.25, 2.68, 2.88, 0.018, shade(BRICK, -34), { n: 6 }); f.win(u, 0.95, 1.35, 2.78, { cols: 2, bar: 0.34, frame: WHITE, d: 0.026, arch: 0.12 }); f.box(u - 0.57, u + 0.57, 1.18, 1.28, 0.07, "#8d8a83"); } f.door(X(4.1), 0.95, 0.3, 2.7, "#4c3a33", { over: 0.45 }); f.box(X(3.55), X(4.65), 0, 0.3, 0.3, "#8d8a83"); f.pipe(0.1, 0.2, 6.5, "#8f9496", 0.1);
  // The side over the roof of the neighbor: timber filled with brick, and a light downpipe
  const n = wall([5.27, 0], [5.19, 8.26]); n.timber({ posts: [0.09, 0.95, 1.85, 2.75, 3.65, 4.55, 5.45, 6.35, 7.25, 8.15].map((u) => [u, 4.4, 7.9, 0.15]), rails: [[7.68, 0, 8.26, 0.2], [6.6, 0, 8.26, 0.14], [5.55, 0, 8.26, 0.14]] }, WOOD); for (let z = 4.7; z < 7.6; z += 0.31) n.box(0.17, 8.1, z - 0.01, z + 0.01, 0.014, JOINT); n.pipe(0.25, 4.8, 7.85, "#c9cbc8", 0.1);
  // The other side in light plaster over a grey foot, and the back
  const s = wall([0.35, 9.4], [-0.75, 0]); s.box(0, s.long, 1.05, 7.95, 0.03, "#e4e3df"); s.box(0, s.long, 0, 1.05, 0.05, "#9b9892"); const r = wall([5.19, 8.26], [0.35, 9.4]); for (const u of [1.3, 3.5]) for (const z of [1.1, 3.7, 6.2]) r.win(u, 0.95, z, z + 1.25, { cols: 2, frame: WHITE, sill: true, sillColor: "#9b9892" });
  r.shape([[0, 7.95], [2.45, 10.3], [r.long, 8.1]], 7.9, 0.02, "#e4e3df");
  return {
    id: "w346630574", zero: 88.92, name: "Trippenhof 7", shapeSources: sources(346630574, "Trippenhof, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The street view shows this house from the side: its roof with slates along the edge, the gable of boards over the lane, and timber with brick over the neighbor's roof. The front is seen at a very sharp angle, so its windows follow the state's 3D mesh, and their panes, the door and the back are estimated. The mesh has the south wall up to 75 cm outside the map's outline.`,
    sections: b.out,
  };
}
