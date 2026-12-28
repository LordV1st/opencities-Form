// Twelve houses along Zur Polterkuhle, Beethovenstraße, Astrid-Lindgren-Straße and Otfried-Preußler-Straße, with the garages that stand beside them.
// They are private homes: they have no names here, no house number is drawn, and nothing says who lives in them. The recording that shows their walls stays private.
// Run with: node site/scripts/art/oelde.mjs polterkuhle_1, and the same with 2 to 12. The hedges and fences are in oelde-polterkuhle-gaerten.mjs.
import { PLAN } from "./oelde-polterkuhle-plan.mjs";
import { ANTHRACITE, home, notes, over, ROOF, sources, STEEL, WHITE } from "./oelde-siedlung.mjs";
import { chance, line, shade, ZINC } from "./oelde-strassen.mjs";

const about = (id, zero, estimated) => ({ id: `w${id}`, zero, name: "Haus", shapeSources: sources(id), notes: notes(estimated) });
const garage = (id, zero, b, estimated = "the side that the recording doesn't show") => ({ ...about(id, zero, estimated), name: "Garage", sections: b.out });
const REAR = "the walls that can't be seen from the street, with the windows there";
/** Single darker bricks, as in hand-made ones. */
const darker = (f, u0, u1, z0, up, color, many, k = 1) => { for (let i = 0; i < many; i++) { const u = u0 + chance(i, k) * (u1 - u0 - 0.5), z = z0 + chance(i, k + 9) * 5; if (z + 0.08 < up(u) && z + 0.08 < up(u + 0.5)) f.box(u, u + 0.5, z, z + 0.075, 0.012, color); } };

/** A gable of cream brick under a wide dark roof, with a balcony that is let into it. */
export function polterkuhle_1() {
  const b = home(...PLAN[1]), { block, pane, plane, roof, wall } = b, BRICK = "#dcc29c", BOARD = "#40302b", RAIL = "#4d352c", TILE = "#54524f", SHUTTER = "#e9e4d9", deep = 1.3;
  const D = 11.58, top = [5.5, 7.38], at = (x) => (x < 5.5 ? 3.5 + (x * 3.88) / 5.5 : 7.38 - ((x - 5.5) * 3.88) / 5.5), IN = { back: -deep };
  block(0, 11, 0, D, 0, 3.25, BRICK);
  roof({ y0: deep, y1: D, left: [0, 3.5], right: [11, 3.5], top, wall: BRICK, tile: TILE });
  const south = wall([0, 0], [11, 0]), north = wall([11, D], [0, D]), back = wall([0, deep], [11, deep]);
  // The front half of the gable is only as thick as the balcony is deep, with a hole for it.
  south.shape([[0, at(0) - 0.05], [5.5, 7.3], [5.75, at(5.75) - 0.05]], 3.2, 0, BRICK, IN); south.shape([[9.87, at(9.87) - 0.05], [11, at(11) - 0.05]], 3.2, 0, BRICK, IN);
  back.shut(6.35, 7.6, 3.35, 5.35, SHUTTER, { ledge: null });
  south.box(5.75, 9.87, 3.12, 3.24, 0.04, BRICK); for (const z of [3.28, 3.64, 4]) south.box(5.75, 9.87, z, z + 0.32, 0.05, RAIL, { back: -0.02 }); south.box(5.7, 9.9, 4.34, 4.44, 0.08, shade(RAIL, 14), { back: -0.06 });
  south.glass(3.65, 4.95, 4, 5.3, { shut: 0.55, shutter: SHUTTER, cols: 2, frame: "#6a625a" }); south.shut(6.45, 8.2, 0.9, 2.7, SHUTTER, { frame: "#6a625a" });
  // The roof stands out by almost a meter all around, over the balcony too.
  const edge = [[-0.95, 2.83], [5.5, 7.42]], rest = [[5.5, 7.42], [11.95, 2.83]];
  wall([0, deep], [11, deep]).verge([...edge, rest[1]], deep + 0.85, BOARD, TILE, { thick: 0.34 }); north.verge(edge.map(([x, z]) => [x, z]).concat([rest[1]]), 0.55, BOARD, TILE, { thick: 0.34 });
  for (const [x0, x1] of [[-0.95, 0], [11, 11.95]]) { plane([[x0, deep], [x1, deep], [x1, D], [x0, D]], null, ([x]) => at(x), BOARD, TILE); const g = x0 < 0 ? -1.06 : 11.95; block(g, g + 0.11, -0.8, D + 0.5, 2.68, 2.8, ZINC); }
  pane(8.9, 9.6, 9, 9.7, over(([x]) => at(x), 0)); b.add(b.ring(4.7, 7.2, 0.42, 10), 6.6, 7.95, "#cfcfcb"); b.add(b.ring(4.7, 7.2, 0.55, 10), 8.05, 8.2, "#dcdcd8"); b.add(b.ring(4.7, 7.2, 0.3, 8), 7.9, 8.1, "#8b8b88");
  south.pipe(10.9, 0, 3.1, "#d8d6cf");
  const east = wall([11, 0], [11, D]), west = wall([0, D], [0, 0]); for (const f of [east, west]) for (const u of [2.2, 5.4, 8.4]) f.glass(u, u + 1.3, 0.95, 2.3, { cols: 2, frame: "#6a625a" }); for (const u of [2.2, 7.2]) north.glass(u, u + 1.4, 0.95, 2.3, { cols: 2, frame: "#6a625a" });
  return { ...about(346619429, 103.68, `${REAR}, the depth of the balcony and the lower half of the wall, which a car hides`), sections: b.out };
}

/** Brown brick with a chimney up the middle of the gable, and collectors for hot water on brackets at both sides of it. */
export function polterkuhle_2() {
  const b = home(...PLAN[2]), { block, chimney, panels, pane, plane, roof, wall } = b, BRICK = "#80584b", TILE = "#454648", SHUTTER = "#e9e5da", FRAME = "#eceae4", CELLS = { color: "#465468" };
  const D = 15.46, top = [5.1, 7.72], L = line([0, 3.9], top), R = line(top, [10.28, 3.88]);
  block(0, 10.28, 0, D, 0, 3.5, BRICK);
  roof({ y0: 0, y1: D, left: [0, 3.9], right: [10.28, 3.88], top, wall: BRICK, tile: TILE });
  const south = wall([0, 0], [10.28, 0]), east = wall([10.28, 0], [10.28, D]), north = wall([10.28, D], [0, D]), west = wall([0, D], [0, 0]), line3 = [[-0.6, L(-0.6)], top, [10.88, R(10.88)]];
  south.verge(line3, 0.28, "#4d4f52", TILE); north.verge(line3.map(([x, z]) => [10.28 - x, z]).reverse(), 0.28, "#4d4f52", TILE);
  for (const [x0, x1, up, g] of [[-0.6, 0, L, -0.71], [10.28, 10.88, R, 10.88]]) { plane([[x0, 0], [x1, 0], [x1, D], [x0, D]], null, ([x]) => up(x), "#4d4f52", TILE); block(g, g + 0.11, -0.2, D + 0.2, 3.28, 3.4, "#55585a"); }
  // The chimney stands out from the wall and carries a steel pipe.
  chimney(5.45, 0.12, 1.6, 0.74, 0, 8.74, BRICK, "#55534f"); b.add(b.ring(5.62, 0.12, 0.14, 8), 8.7, 10.25, STEEL);
  south.shut(2.5, 4.35, 4.42, 5.7, SHUTTER, { frame: FRAME }); south.shut(6.1, 7.15, 4.5, 5.86, SHUTTER, { frame: FRAME });
  for (const [u0, u1, n] of [[0.2, 4.45, 5], [6.35, 9.75, 4]]) {
    const w = (u1 - u0) / n, strip = (p, q, from, to, base, top, color, roofColor) => b.add([south.at(p, to), south.at(q, to), south.at(q, from), south.at(p, from)], base, top, color, { roof: "slope", rise: (to - from) * 1.08, toward: [0, -1], roofColor });
    for (let i = 0; i < 7; i++) {
      const [from, to] = [i, i + 1].map((k) => k * 0.14), low = 4.1 - to * 1.08, high = 4.1 - from * 1.08;
      strip(u0, u1, from, to, low - 0.12, high - 0.02, "#c3c6c8"); for (let k = 0; k < n; k++) strip(u0 + k * w + 0.04, u0 + (k + 1) * w - 0.04, from, to, low - 0.09, high, "#6b7078", "#3c444c");
    }
    for (const u of [u0 + 0.5, u1 - 0.5]) { south.box(u - 0.04, u + 0.04, 2.2, 4, 0.06, "#c3c6c8"); for (let i = 0; i < 12; i++) south.box(u - 0.04, u + 0.04, 2.25 + i * 0.065, 2.36 + i * 0.065, 0.075 * (i + 1), "#c3c6c8", { back: 0.075 * i }); }
  }
  // Toward Beethovenstraße: three windows, and a white front door beside a wide shutter under a white panel.
  east.glass(0.85, 2.25, 1.35, 2.75, { cols: 2, frame: FRAME, ledge: FRAME }); east.glass(3.2, 4.65, 1.35, 2.75, { cols: 2, frame: FRAME, ledge: FRAME }); east.shut(11.5, 13.2, 1.45, 2.7, SHUTTER, { frame: FRAME });
  east.box(5.5, 8.7, 2.6, 3.35, 0.05, FRAME); east.shut(5.55, 7.45, 0.45, 2.6, "#7d756b", { frame: FRAME, ledge: null }); east.entry(7.55, 8.65, 0.45, 2.6, "#e4e2dc", { handle: 7.72 });
  for (let i = 0; i < 3; i++) east.box(5.3, 9, 0, 0.45 - i * 0.15, 1.2 + i * 0.32, "#a7a29a");
  const [UL, UR] = [([x]) => L(x), ([x]) => R(x)];
  for (const [y0, y1, rows] of [[4.05, 11.2, 7], [11.95, 15.05, 3]]) { const wide = rows === 3 ? [[5.35, 10.45, 4], [-0.35, 4.75, 4]] : [[5.35, 8, 2], [2, 4.65, 2]]; for (let i = 0; i < rows; i++) { const [p, q] = [i, i + 1].map((k) => y0 + ((y1 - y0) * k) / rows); wide.forEach(([a, c, n], s) => panels(s ? UL : UR, "x", [[a, c, p + 0.03, q - 0.03, n]], CELLS)); } }
  for (const y of [4.05, 10.3]) pane(8.1, 9.15, y, y + 0.85, UR); pane(0.9, 1.8, 5.5, 6.5, UL);
  for (const u of [2, 6.4, 10.6]) west.glass(u, u + 2, 0.4, 2.6, { cols: 2, frame: FRAME, ledge: FRAME }); for (const u of [3.4, 5.6]) north.glass(u, u + 1.2, 4.4, 5.7, { cols: 2, frame: FRAME, ledge: FRAME });
  return { ...about(346619837, 102.85, `${REAR}, and what cars and bushes hide of the front`), sections: b.out };
}
export function polterkuhle_2_garage() {
  const b = home(...PLAN[2]); b.flat(0.32, 6.89, 15.5, 20, -0.15, 2.5, "#8d8478", { edge: "#dfdcd4", band: 0.3 }); b.wall([6.89, 15.5], [6.89, 20]).shut(0.9, 3.7, -0.1, 2, "#a59f94", { ledge: null });
  return garage(1110219378, 102.85, b);
}

/** Red brick with half hips and a second gable toward the street. */
export function polterkuhle_3() {
  const b = home(...PLAN[3]), { block, chimney, panels, plane, roof, saddle, wall } = b, BRICK = "#a9604f", TILE = "#54555a", EDGE = "#5b5d62", FRAME = "#f0eeea", W = { cols: 2, rows: 3, frame: FRAME, t: 0.055, ledge: FRAME };
  const [X0, X1] = [-4.1, 8.6];
  block(X0, X1, 1, 11.3, 0, 3.7, BRICK); block(0, 5.34, 0, 1.2, 0, 2.95, BRICK);
  const r = saddle({ x0: X0, x1: X1, front: [1, 3.93], back: [11.3, 4.6], top: [5.95, 7.62], hipL: { z: 5.85, x: -1.8 }, hipR: { z: 5.85, x: 6.3 }, wall: BRICK, tile: TILE }), F = ([, y]) => r.F(y);
  // The eaves reach lower over the bay, and the half hips stand out over the gables.
  plane([[-0.45, -0.45], [5.75, -0.45], [5.75, 1.02], [-0.45, 1.02]], null, F, EDGE, TILE); for (const [x0, x1] of [[X0 - 0.4, -0.45], [5.75, X1 + 0.4]]) { plane([[x0, 0.5], [x1, 0.5], [x1, 1.02], [x0, 1.02]], null, F, EDGE, TILE); block(x0, x1, 0.38, 0.5, 3.32, 3.44, FRAME); } block(-0.45, 5.75, -0.57, -0.45, 2.6, 2.72, FRAME);
  plane([[X0 - 0.4, 11.28], [X1 + 0.4, 11.28], [X1 + 0.4, 11.75], [X0 - 0.4, 11.75]], null, ([, y]) => r.B(y), EDGE, TILE);
  const [a, c] = [r.atF(5.85), r.atB(5.85)], east = wall([X1, 1], [X1, 11.3]), west = wall([X0, 11.3], [X0, 1]);
  east.verge([[-0.5, r.F(0.5)], [a - 1, 5.85]], 0.4, EDGE, TILE); east.verge([[c - 1, 5.85], [10.75, r.B(11.75)]], 0.4, EDGE, TILE); west.verge([[-0.45, r.B(11.75)], [11.3 - c, 5.85]], 0.4, EDGE, TILE); west.verge([[11.3 - a, 5.85], [10.8, r.F(0.5)]], 0.4, EDGE, TILE);
  for (const [x, s, m] of [[X1, 1, 6.3], [X0, -1, -1.8]]) { const lean = 1.77 / Math.abs(m - x); plane([[x, a - 0.25], [x + s * 0.45, a - 0.45], [x + s * 0.45, c + 0.45], [x, c + 0.25]], null, ([v]) => 5.87 - s * (v - x) * lean, EDGE, TILE); }
  // The gable over the bay, with its own half hip
  block(0, 5.35, 1, 3.2, 3.4, 5.1, BRICK); const g = roof({ y0: 1, y1: 5.7, left: [0, 5.1], right: [5.35, 5.1], top: [2.67, 7.55], front: { z: 6.25, y: 2.1 }, wall: BRICK, tile: TILE }), gable = wall([0, 1], [5.35, 1]);
  for (const [x0, x1, up] of [[-0.25, 0.02, g.L], [5.33, 5.6, g.R]]) plane([[x0, 0.6], [x1, 0.6], [x1, 2.7], [x0, 2.7]], null, ([x]) => up(x), EDGE, TILE);
  gable.verge([[-0.25, g.L(-0.25)], [g.atL(6.25), 6.25]], 0.4, EDGE, TILE); gable.verge([[g.atR(6.25), 6.25], [5.6, g.R(5.6)]], 0.4, EDGE, TILE); plane([[g.atL(6.25) - 0.3, 0.55], [g.atR(6.25) + 0.3, 0.55], [g.atR(6.25), 1.02], [g.atL(6.25), 1.02]], null, ([, y]) => 6.27 + (y - 1) * 1.18, EDGE, TILE);
  for (const u of [1, 2.3, 3.6]) gable.glass(u, u + 0.8, 4.4, 5.5, W); gable.box(0.45, 4.95, 4.2, 4.32, 0.08, FRAME);
  east.glass(2.9, 4, 4.3, 5.5, W); east.glass(5.45, 6.55, 4.3, 5.5, W); east.glass(6.1, 7.65, 1.2, 2.65, { ...W, cols: 3 });
  for (const s of [1, -1]) { const x = (v) => (s > 0 ? v : 4.6 - v), row = (p, q, y) => [Math.min(x(p), x(q)), Math.max(x(p), x(q)), y, y + 0.87, 1]; panels(F, "x", [...[1.45, 2.36, 3.27].flatMap((y) => [row(6.24, 7.9, y), row(5.8, 6.24, y)]), row(4.6, 6.2, 4.18), row(4.6, 6.1, 5.09)]); }
  panels(F, "x", [[0.15, 5.2, 0, 0.85, 3]]);
  chimney(0.1, 6.2, 0.55, 0.55, 6.6, 8.3, ZINC, "#8d9194"); wall([-0.05, 1], [5.4, 1]).pipe(5.55, 0, 3.3, FRAME, 0.05);
  const front = wall([0, 0], [5.34, 0]), south = wall([X0, 1], [X1, 1]), north = wall([X1, 11.3], [X0, 11.3]); front.glass(0.7, 2.2, 0.1, 2.3, W); front.glass(3.1, 4.6, 0.1, 2.3, W); for (const u of [1.2, 10.3]) south.glass(u, u + 1.3, 0.95, 2.3, W); for (const u of [1.6, 5.2, 9.2]) north.glass(u, u + 1.2, 0.95, 2.3, W); west.glass(4.5, 5.7, 4.3, 5.5, W);
  return { ...about(346619410, 101.36, `${REAR}, the whole ground floor behind the hedge and which of the panels on the left are as on the right`), sections: b.out };
}

/** Hand-made red-brown brick with dark windows that run around the corner, and a flat wing with a pale edge. */
export function polterkuhle_4() {
  const b = home(...PLAN[4]), { block, chimney, panels, pane, wall } = b, BRICK = "#964f40", DARK = "#69403a", SHUTTER = "#e6e4de", PALE = "#d9d0c3", [X, Y] = [6.29, 13.99];
  block(0, X, 0, Y, 0, 4.2, BRICK);
  const r = b.ridge({ x0: 0, x1: X, front: [0, 4.41], back: [Y, 4.41], top: [7, 9.37], wall: BRICK, tile: ROOF, eaves: 0.2 }), F = ([, y]) => r.F(y), gable = (u) => Math.min(r.F(u), r.B(u)) - 0.3;
  const south = wall([0, 0], [X, 0]), east = wall([X, 0], [X, Y]), west = wall([0, Y], [0, 0]), north = wall([X, Y], [0, Y]);
  // The window on the corner: one band of glass over both walls, with narrow posts.
  south.box(0, 4.2, 1.6, 2.62, 0.03, ANTHRACITE); west.box(Y - 1.3, Y, 1.6, 2.62, 0.03, ANTHRACITE); for (const [p, q] of [[0.07, 1.2], [1.3, 3.35], [3.45, 4.13]]) south.box(p, q, 1.68, 2.55, 0.05, "#59636b", { windows: "glass" }); west.box(Y - 1.23, Y - 0.07, 1.68, 2.55, 0.05, "#59636b", { windows: "glass" }); south.box(-0.06, 4.26, 1.52, 1.6, 0.1, ANTHRACITE); west.box(Y - 1.36, Y + 0.06, 1.52, 1.6, 0.1, ANTHRACITE);
  // The gable: a band of windows between white shutters, and a tall window under the tip.
  east.box(2.3, 6.95, 4.2, 5.25, 0.02, ANTHRACITE); for (const [p, q] of [[2.35, 4.05], [4.65, 6.15]]) east.shut(p, q, 4.25, 5.22, SHUTTER, { ledge: null }); for (const [p, q] of [[4.12, 4.58], [6.22, 6.88]]) east.box(p, q, 4.27, 5.18, 0.05, "#59636b", { windows: "glass" }); east.box(2.25, 7, 4.14, 4.2, 0.09, ANTHRACITE);
  east.glass(6.15, 7.8, 6.1, 7.95, { cols: 2, bar: 0.48 }); darker(east, 0.3, 13.6, 3.4, gable, DARK, 60, 3); darker(south, 0.1, 5.8, 0.2, () => 1.45, DARK, 26, 5); darker(south, 0.1, 5.8, 2.8, () => 4.2, DARK, 24, 6);
  // The flat wing, whose pale edge stands out over a place to sit under cover.
  block(X, 16.79, 2.47, 5.8, 0, 2.7, BRICK); block(8.7, 16.79, 1.57, 2.5, 0, 2.7, BRICK); block(X, 16.79, 1.15, 5.8, 2.68, 3.14, PALE); block(X, 16.82, 1.1, 5.83, 3.14, 3.22, ANTHRACITE, { roofColor: "#b5aa99" });
  const wing = wall([8.7, 1.57], [16.79, 1.57]), porch = wall([X, 2.47], [8.7, 2.47]), yard = wall([16.79, 5.8], [X, 5.8]); porch.entry(0.6, 1.7, 0.05, 2.2, ANTHRACITE); wing.glass(1, 3, 0.9, 2.2, { cols: 2 }); yard.glass(1.5, 4.5, 0.1, 2.3, { cols: 3 }); yard.glass(6, 9, 0.1, 2.3, { cols: 3 });
  // On the roof: two collectors on a frame, a roof window, hooks against sliding snow, and a slated chimney.
  panels((p) => F(p) + (p[1] - 1.6) * 0.16, "x", [[2, 4.5, 1.6, 3.4, 2]], { color: "#8d99a3", lift: 0.16 }); pane(1.1, 1.85, 0.7, 1.5, F); for (let i = 0; i < 7; i++) block(0.5 + i * 0.86, 0.72 + i * 0.86, 0.3, 0.42, r.F(0.36), r.F(0.36) + 0.17, "#2f3236");
  chimney(5.8, 8.65, 0.62, 0.62, 7.6, 9.75, "#4d5257", "#3e4246"); east.pipe(0.22, 0, 4.15, STEEL);
  for (const u of [2, 8]) west.glass(u, u + 1.6, 0.9, 2.3, { cols: 2 }); west.glass(6.3, 7.8, 5.2, 6.9, { cols: 2 }); north.glass(1, 5, 0.1, 2.4, { cols: 3 });
  return { ...about(692062581, 100.29, `${REAR}, the wing behind a parked caravan and the bushes, and where the single dark bricks are`), sections: b.out };
}

const PLASTER = "#e8e1d3", WOOD = "#5d3a30";
/** A white cube under a pyramid roof, with upright strips of dark wood that hold the windows. */
export function polterkuhle_5() {
  const b = home(...PLAN[5]), { block, panels, pane, pyramid, wall } = b, [X, Y] = [13.02, 16.02], LEVEL = "#b1a9a1", PLINTH = "#4b4e52";
  block(0, X, 0, Y, 0, 6.05, PLASTER); block(-0.02, X + 0.02, -0.02, Y + 0.02, 0, 0.12, PLINTH);
  const up = pyramid({ x0: 0, x1: X, y0: 0, y1: Y, out: 0.7, low: 6.36, under: 6, top: [6.6, 8, 9.38], soffit: PLASTER });
  const walls = { E: wall([0, 0], [X, 0]), N: wall([X, 0], [X, Y]), W: wall([X, Y], [0, Y]), S: wall([0, Y], [0, 0]) };
  const strip = (f, u0, u1) => { f.box(u0, u1, 0, 6, 0.03, WOOD); for (let z = 0.25; z < 6; z += 0.24) f.box(u0, u1, z, z + 0.025, 0.036, shade(WOOD, -26)); f.glass(u0 + 0.02, u1 - 0.02, 3.78, 4.98, { d: 0.045 }); f.shut(u0 + 0.02, u1 - 0.02, 0.62, 1.82, LEVEL); };
  strip(walls.E, 1.9, 2.95); strip(walls.E, 9.72, 10.72); walls.E.glass(5.4, 7.3, 2.75, 5.1, { cols: 2, bar: 0.62 }); walls.E.shut(5.4, 7.35, 0.05, 2.1, LEVEL, { ledge: null });
  walls.E.pipe(X - 0.12, 0, 5.95, STEEL); for (const [u, z] of [[1.2, 5.35], [4.7, 5.3], [1.1, 2.3], [4.7, 2.3]]) walls.E.disc(u, z, 0.09, 0.02, "#b9b3a8", 4);
  // Panels on three sides of the roof, in rows that get shorter toward the tip
  const rows = [[2.85, 9.95, 0, 1.4, 7], [2.85, 9.95, 1.5, 2.9, 7], [4.4, 8.45, 3, 4.4, 4]]; panels(up.E, "x", rows); panels(up.W, "x", rows.map(([p, q, y0, y1, n]) => [p, q, Y - y1, Y - y0, n])); panels(up.S, "y", [[4, 12, 0.4, 1.4, 5], [4, 12, 1.5, 2.5, 5]]);
  wall([1.2, 0.95], [2.6, 0.95]).dish(0.7, 7.55, 0.5); b.add(b.ring(10.2, 8, 0.4, 8), 7.6, 8.25, "#d5d6d3");
  walls.S.glass(2, 6, 0.1, 2.4, { cols: 3 }); walls.S.glass(9, 12, 0.1, 2.4, { cols: 2 }); for (const u of [2.6, 7, 11.6]) walls.S.glass(u, u + 1.6, 3.6, 5, { cols: 2 }); for (const u of [3, 8.5, 12.4]) walls.W.glass(Math.min(u, X - 2), Math.min(u, X - 2) + 1.4, 3.6, 5, { cols: 2 }); for (const u of [2.4, 6.5, 11]) { walls.N.glass(u, u + 1.2, 3.7, 5, { cols: 1 }); walls.N.glass(u, u + 1.2, 0.95, 2.3, { cols: 1 }); }
  return { ...about(692062578, 99.76, REAR), sections: b.out };
}
export function polterkuhle_5_garage() { const b = home(...PLAN[5]); b.flat(21.14, 26.14, 7.94, 12.43, -0.15, 2.68, "#55585c"); b.wall([21.14, 7.94], [26.14, 7.94]).shut(0.7, 4.3, -0.1, 2.1, "#63676b", { ledge: null }); return garage(912698642, 99.76, b, "where its door is"); }

/** White, with a band of dark windows and red-brown panels around the corner upstairs, and a flat roof over the terrace. */
export function polterkuhle_6() {
  const b = home(...PLAN[6]), { block, panels, pane, pyramid, wall } = b, X = 9.64, SHELL = "#e6e3dc", RED = "#613029", FIELD = "#4b5157", STONES = ["#a08c76", "#8e7c69", "#b09c85", "#97816b"];
  block(0, X, 0, X, 0, 5.75, SHELL);
  const up = pyramid({ x0: 0, x1: X, y0: 0, y1: X, out: 0.95, low: 6.08, under: 5.7, top: [4.8, 4.8, 7.99], soffit: "#f0eee9" }), east = wall([0, 0], [X, 0]), south = wall([0, X], [0, 0]), north = wall([X, 0], [X, X]), west = wall([X, X], [0, X]);
  const band = (f, list, z0 = 3.62, z1 = 5.35) => { for (const [u0, u1, red] of list) if (red) f.box(u0, u1, z0, z1, 0.05, RED); else { f.box(u0, u1, z0, z1, 0.03, ANTHRACITE); f.box(u0 + 0.07, u1 - 0.07, z0 + 0.07, z1 - 0.07, 0.05, FIELD, { windows: "glass" }); } };
  const y = (a, c, red) => [X - c, X - a, red]; band(south, [y(0, 0.55, true), y(0.55, 2.1), y(2.1, 5, true), y(5, 7.4)]); band(east, [[0, 0.3, true], [0.3, 1.75], [1.75, 2.6, true], [6.8, 7.75, true], [7.75, 9.35]]);
  // The terrace: a thin roof over a wide window, a pillar of rough stone and a way in at its end
  block(-1.7, 0, 0.7, 7.2, 2.95, 3.1, ANTHRACITE); block(-1.6, -1.45, 0.85, 1, 0, 2.95, ANTHRACITE); south.glass(X - 3.6, X - 0.6, 0.05, 2.5, { cols: 3, ledge: null }); south.stones(X - 5.1, X - 3.65, 0, 2.9, STONES, { high: 0.17, long: 0.42 }); south.glass(X - 7.9, X - 5.15, 0.05, 2.5, { cols: 2, ledge: null });
  panels(up.S, "y", [[0.7, 8.9, -0.75, -0.02, 5], [1.55, 8.1, 0.12, 0.92, 4], [2.4, 7.3, 1.05, 1.85, 3], [3.2, 6.5, 1.98, 2.78, 2]]); wall([4.2, 2.4], [5.8, 2.4]).dish(0.9, 7.75, 0.48); east.pipe(4.2, 0, 5.7, STEEL); pane(3.7, 5.9, 6.8, 8.9, up.W);
  east.glass(3.1, 4, 1.4, 2.3); east.entry(5.4, 6.5, 0.05, 2.2, ANTHRACITE); for (const u of [1.4, 6.2]) { north.glass(u, u + 1.3, 3.8, 5); west.glass(u, u + 1.6, 3.8, 5, { cols: 2 }); west.glass(u, u + 1.6, 0.9, 2.3, { cols: 2 }); }
  return { ...about(692062584, 99.05, `${REAR}, and the ground floor behind the hedge`), sections: b.out };
}
export function polterkuhle_6_garage() { const b = home(...PLAN[6]); b.flat(9.64, 13.36, 8.3, 16.42, -0.15, 2.57, "#e0ddd5"); b.flat(7.85, 9.64, 9.66, 16.42, -0.15, 2.57, "#e0ddd5"); b.wall([9.64, 8.3], [13.36, 8.3]).shut(0.5, 3.2, -0.1, 2.1, "#4d5257", { ledge: null }); return garage(912698656, 99.05, b, "its door, which the recording doesn't show"); }

/** A gable that is pale in the middle and dark at both sides, with a three-cornered window under the tip. The roof comes down lower over the terrace. */
export function polterkuhle_7() {
  const b = home(...PLAN[7]), { block, chimney, panels, plane, roof, wall } = b, PALE = "#ddd6c8", SIDE = "#57504c", EDGE = "#4a4b4e", [X, Y] = [10.96, 11.48], top = [5.45, 8.99], L = line([0, 4.9], top), R = line(top, [10.96, 4.85]);
  block(0, X, 0, Y, 0, 4.6, SIDE);
  roof({ y0: 0, y1: Y, left: [0, 4.9], right: [X, 4.85], top, wall: SIDE, tile: "#5c5e63" });
  const west = wall([0, 0], [X, 0]), east = wall([X, Y], [0, Y]), north = wall([0, Y], [0, 0]), south = wall([X, 0], [X, Y]), ends = [[-0.6, L(-0.6)], top, [11.6, R(11.6)]];
  west.verge(ends, 0.6, EDGE, "#5c5e63", { under: "#cfc9bc" }); east.verge(ends.map(([x, z]) => [X - x, z]).reverse(), 0.5, EDGE, "#5c5e63", { under: "#cfc9bc" });
  plane([[-0.6, 0], [0, 0], [0, Y], [-0.6, Y]], null, ([x]) => L(x), EDGE, "#5c5e63"); plane([[X, 5.9], [11.6, 5.9], [11.6, Y], [X, Y]], null, ([x]) => R(x), EDGE, "#5c5e63");
  // Over the terrace the roof runs on, on two posts.
  for (let i = 0; i < 5; i++) { const [p, q] = [i, i + 1].map((k) => X + (k * 2.6) / 5); plane([[p, -0.6], [q, -0.6], [q, 5.9], [p, 5.9]], R(q) - 0.22, ([x]) => R(x), EDGE, "#5c5e63"); } for (const y of [0, 5.6]) block(13.15, 13.35, y, y + 0.2, 0, R(13.25) - 0.1, "#e2ded5");
  west.shape([[2.45, L(2.45) - 0.12], [5.45, 8.75], [7.95, R(7.95) - 0.12]], 0, 0.03, PALE); west.triangle(4.45, 6.5, 7.7, 8.55, 0.05, "#3f4449");
  for (const [p, q] of [[3.4, 4.5], [6.35, 7.4]]) { west.glass(p, q, 4.97, 6.28, { d: 0.045 }); west.box(p - 0.03, q + 0.03, 6.28, 6.4, 0.09, ANTHRACITE); west.glass(p, q, 1, 2.4, { d: 0.045 }); }
  south.glass(0.8, 4.8, 0.05, 2.4, { cols: 4, ledge: null }); south.glass(7, 9, 0.9, 2.3, { cols: 2 }); for (const u of [2, 6.6]) { east.glass(u, u + 1.4, 4.9, 6.2, { cols: 2 }); east.glass(u, u + 1.4, 0.9, 2.3, { cols: 2 }); } north.entry(5, 6.1, 0.05, 2.2, ANTHRACITE); for (const u of [1.6, 8.2]) north.glass(u, u + 1.2, 0.9, 2.3);
  const RR = ([x]) => R(x); for (let i = 0; i < 4; i++) panels(RR, "y", [[0.75, 10.95, 6.65 + i * 1.28, 6.65 + i * 1.28 + 1.22, 10]]); chimney(5.85, 5.15, 0.6, 0.6, 8, 9.75, "#8f9396", "#74787b");
  return { ...about(692062579, 99.71, `${REAR}, the ground floor behind the fence and the posts of the terrace. A dormer on the side away from the street is left out`), sections: b.out };
}

/** Dark brown brick under a pyramid roof. */
export function polterkuhle_8() {
  const b = home(...PLAN[8]), { block, chimney, panels, pyramid, wall } = b, BRICK = "#7d524a", [X, Y] = [10.87, 8.75];
  block(0, X, 0, Y, 0, 5.8, BRICK);
  const up = pyramid({ x0: 0, x1: X, y0: 0, y1: Y, out: 0.4, low: 5.98, under: 5.72, top: [5.4, 4.4, 8.16], soffit: "#5a5d60", fascia: "#74787b" }), east = wall([0, 0], [X, 0]), south = wall([0, Y], [0, 0]), north = wall([X, 0], [X, Y]), west = wall([X, Y], [0, Y]), v = (y) => Y - y;
  south.glass(v(6.8), v(5.1), 4, 5.24, { cols: 2 }); south.shut(v(3), v(2.1), 4.02, 5.3, "#5f666b"); east.shut(3.72, 5.1, 4.02, 5.32, "#5f666b"); east.shut(6.35, 7.75, 4.02, 5.3, "#5f666b");
  // The window on the corner, the front door and the window beyond it
  south.shut(v(0.92), Y, 1.46, 2.5, "#6b7277"); east.shut(0, 2.4, 1.46, 2.5, "#6b7277"); east.box(5.6, 7.3, 0, 2.5, 0.02, ANTHRACITE); east.box(5.68, 5.95, 0.15, 2.42, 0.05, "#59636b", { windows: "glass" }); east.entry(6, 7.22, 0.1, 2.45, ANTHRACITE); east.shut(8.5, 9.9, 1.4, 2.45, "#6b7277"); east.box(5.5, 7.4, 0, 0.12, 1, "#a7a29a");
  panels(up.S, "y", [[1.2, 7.8, 0.05, 0.95, 4], [2.05, 7.05, 1.05, 1.95, 3], [2.9, 6.25, 2.05, 2.95, 2], [3.8, 5.45, 3.05, 3.95, 1]]); const rows = [[2, 8.85, 0.2, 1, 4], [2.95, 8.1, 1.12, 1.95, 3], [3.75, 7.15, 2.1, 2.92, 2]]; panels(up.E, "x", rows); panels(up.W, "x", rows.map(([p, q, y0, y1, n]) => [p, q, Y - y1, Y - y0, n]));
  chimney(5.7, 4.1, 0.6, 0.6, 7.6, 8.95, "#8d9295", "#a4a9ac"); wall([Math.max(0, 3.9), 4.9], [5, 4.9]).dish(0.55, 8.3, 0.5);
  for (const u of [1.6, 5.4]) { north.glass(u, u + 1.4, 4, 5.25, { cols: 2 }); north.glass(u, u + 1.4, 1, 2.4, { cols: 2 }); } for (const u of [1.6, 4.8, 8]) west.glass(u, u + 1.4, 4, 5.25, { cols: 2 }); west.glass(3, 7.5, 0.05, 2.4, { cols: 4, ledge: null }); south.glass(1.2, 3.6, 0.05, 2.4, { cols: 2, ledge: null });
  return { ...about(692062604, 98.32, REAR), sections: b.out };
}
export function polterkuhle_8_garage() { const b = home(...PLAN[8]); b.flat(-7.95, -3.94, 0, 4.02, -0.05, 2.95, "#54585c", { edge: "#6b6f73" }); b.wall([-7.95, 0], [-3.94, 0]).shut(0.3, 3.7, 0.12, 2.6, "#5f6468", { ledge: null }); return garage(912698658, 98.32, b, "where its door is"); }

/** Red-brown brick with pale joints and white roller shutters under a pyramid roof. */
export function polterkuhle_9() {
  const b = home(...PLAN[9]), { block, panels, pyramid, wall } = b, BRICK = "#ab8071", SHUTTER = "#e0dacd", DARK = "#5d443e", X = 10;
  block(0, X, 0, X, 0, 6.15, BRICK);
  const up = pyramid({ x0: 0, x1: X, y0: 0, y1: X, out: 0.95, low: 6.44, under: 6.1, top: [5, 5, 9.12], soffit: "#d9d0c4", fascia: "#4d5155" }), east = wall([0, 0], [X, 0]), south = wall([0, X], [0, 0]), north = wall([X, 0], [X, X]), west = wall([X, X], [0, X]), s = { frame: DARK, ledge: shade(DARK, -12) };
  for (const [u0, u1, z0, z1] of [[1.55, 3.4, 4.12, 5.25], [6.4, 8.2, 4.12, 5.25], [0.82, 1.68, 1.5, 2.4], [2.57, 4.38, 1.5, 2.4], [7.82, 8.36, 1.5, 2.4]]) east.shut(u0, u1, z0, z1, SHUTTER, s);
  east.box(5.22, 6.62, 0.1, 2.42, 0.02, DARK); east.entry(5.3, 6.54, 0.12, 2.38, "#4f565b"); for (const z of [0.9, 1.3, 1.7, 2.05]) east.box(5.55, 6.3, z, z + 0.05, 0.065, "#c9ced1"); east.box(5, 6.8, 0, 0.12, 1.1, "#a7a29a");
  for (const [a, c, z0, z1] of [[4.6, 5.65, 4.05, 5.32], [7.85, 9.25, 4.05, 5.35], [3.2, 5.2, 0.1, 2.25], [6.5, 9.45, 0.1, 2.3]]) south.shut(X - c, X - a, z0, z1, SHUTTER, s);
  panels(up.S, "y", [[0.95, 9.2, -0.75, -0.05, 5], [1.7, 8.4, 0.08, 0.9, 4], [2.35, 7.6, 1.02, 1.85, 3], [3.3, 6.75, 1.98, 2.8, 2], [4.2, 5.9, 2.95, 3.75, 1]]); east.pipe(X - 0.1, 0, 6.05, "#c9c6bd"); b.add(b.ring(6.5, 2.6, 0.16, 8), 7.6, 8.25, "#3f4246");
  for (const u of [1.6, 6.4]) { north.shut(u, u + 1.4, 4.1, 5.3, SHUTTER, s); west.shut(u, u + 1.6, 4.1, 5.3, SHUTTER, s); } west.glass(2.6, 7.4, 0.05, 2.3, { cols: 4, ledge: null });
  return { ...about(692062586, 97.8, REAR), sections: b.out };
}
export function polterkuhle_9_garage() { const b = home(...PLAN[9]); b.flat(10.02, 15.49, 1.02, 9.98, -0.15, 2.74, "#ab8071", { edge: "#a9a39a" }); b.wall([10.02, 1.02], [15.49, 1.02]).shut(1, 4, -0.1, 2.1, "#565d61", { ledge: null }); return garage(912698639, 97.8, b); }

/** Cream plaster with a dark band under wide eaves, and a dark strip that holds two windows of the stairs. */
export function polterkuhle_10() {
  const b = home(...PLAN[10]), { block, panels, pane, pyramid, wall } = b, CREAM = "#ddd1bb", DARK = "#55504e", LEVEL = "#a9a7a4", [X, Y] = [11.05, 11.03];
  block(0, X, 0, Y, 0, 6.45, CREAM);
  const up = pyramid({ x0: 0, x1: X, y0: 0, y1: Y, out: 0.8, low: 6.74, under: 6.42, top: [5.5, 5.5, 9.69], soffit: "#d8d2c6" }), east = wall([0, 0], [X, 0]), south = wall([0, Y], [0, 0]), north = wall([X, 0], [X, Y]), west = wall([X, Y], [0, Y]), v = (y) => Y - y;
  for (const f of [east, south, north, west]) f.box(0, f.long, 5.95, 6.43, 0.025, DARK);
  south.shut(v(9.75), v(8), 4.05, 5.4, LEVEL); south.shut(v(3.25), v(1.4), 3.42, 5.45, LEVEL); south.box(v(7), v(4.15), 3.42, 5.42, 0.02, ANTHRACITE); for (const [p, q] of [[7, 5.98], [5.94, 4.98], [4.94, 4.15]]) south.shut(v(p) + 0.03, v(q) - 0.03, 3.45, 5.4, LEVEL, { ledge: null }); south.box(v(7.05), v(4.1), 3.36, 3.42, 0.09, ANTHRACITE);
  east.box(5.72, 7.1, 0, 6, 0.035, DARK); east.glass(5.76, 7.06, 4.8, 5.45, { d: 0.05 }); east.glass(5.76, 7.06, 3.65, 4.3, { d: 0.05 }); east.shut(8.6, 10.1, 4.85, 5.45, LEVEL); east.pipe(0.1, 0, 6.4, "#cfcbc0");
  panels(up.S, "y", [[1.3, 9.75, -0.65, 0.05, 5], [2.05, 9, 0.15, 0.98, 4], [2.75, 8.15, 1.08, 1.92, 3], [3.95, 7.45, 2.05, 2.88, 2], [4.95, 6.6, 3, 3.85, 1]]); pane(4.8, 6, 1.3, 2.6, up.E); pane(4.8, 5.95, 8.6, 9.9, up.W); wall([1, 8.5], [2.4, 8.5]).dish(0.7, 7.9, 0.5);
  south.glass(1.5, 6.5, 0.05, 2.4, { cols: 4, ledge: null }); south.glass(7.6, 9.4, 0.9, 2.4, { cols: 2 }); east.entry(6, 7, 0.05, 2.2, ANTHRACITE); east.glass(1.6, 3.4, 0.9, 2.3, { cols: 2 }); for (const u of [1.8, 7.4]) { north.glass(u, u + 1.4, 4, 5.4, { cols: 2 }); north.glass(u, u + 1.4, 0.9, 2.3, { cols: 2 }); west.glass(u, u + 1.6, 4, 5.4, { cols: 2 }); }
  return { ...about(692062587, 97.35, `${REAR}, and the ground floor behind the fence and the hedge`), sections: b.out };
}

/** Pale plaster under a steep roof without eaves, a window around the corner and a flat wing with a dark way in. */
export function polterkuhle_11() {
  const b = home(...PLAN[11]), { block, chimney, panels, pane, wall } = b, CREAM = "#ded3bf", FRAME = "#85817d", [X0, X1, Y] = [-2.31, 4.12, 13.97], ox = -X0;
  block(X0, X1, 0, Y, 0, 4.3, CREAM);
  const r = b.ridge({ x0: X0, x1: X1, front: [0, 4.47], back: [Y, 4.47], top: [7, 9.42], wall: CREAM, tile: ROOF, edge: "#6b6f74", eaves: 0.1, over: 0.05 }), F = ([, y]) => r.F(y), south = wall([X0, 0], [X1, 0]), east = wall([X1, 0], [X1, Y]), north = wall([X1, Y], [X0, Y]), west = wall([X0, Y], [X0, 0]);
  // The window on the corner, two in the gable
  south.box(3.2 + ox, X1 + ox, 1.3, 2.42, 0.03, ANTHRACITE); south.box(3.27 + ox, X1 + ox - 0.06, 1.38, 2.35, 0.05, "#59636b", { windows: "glass" }); east.box(0, 5.55, 1.3, 2.42, 0.03, ANTHRACITE); for (const [p, q] of [[0.06, 1.55], [1.65, 3.2], [3.3, 4.2], [4.3, 5.48]]) east.box(p, q, 1.38, 2.35, 0.05, "#59636b", { windows: "glass" }); south.box(3.12 + ox, X1 + ox + 0.05, 1.22, 1.3, 0.1, ANTHRACITE); east.box(-0.05, 5.62, 1.22, 1.3, 0.1, ANTHRACITE);
  east.glass(6, 7.5, 5.65, 7.8, { cols: 2, bar: 0.6 }); east.glass(8.9, 10.7, 2.8, 4.9, { cols: 2 });
  // The wing, and the gray frame around the front door
  block(-10.38, X0, -0.12, 4.42, 0, 2.55, CREAM); block(-10.42, X0, -0.16, 4.46, 2.55, 2.9, FRAME, { roofColor: "#7d7873" }); south.box(0, 0.28 + ox, 2.55, 2.92, 0.16, FRAME); south.box(-0.1 + ox, 0.28 + ox, 0, 2.55, 0.16, FRAME); south.box(0, -0.1 + ox, 0, 2.55, 0.02, ANTHRACITE); south.box(1.27 - 0.03, 1.95, 0.2, 2.48, 0.04, "#7d8a92", { windows: "glass" }); south.entry(0.12, 1.2, 0.12, 2.48, ANTHRACITE); south.box(0, 2.2, 0, 0.12, 1, "#a7a29a");
  // On the roof: panels around a window and two large collectors
  panels(F, "x", [[-1.2, 0.1, 0.35, 1.75, 1], [1.45, 3.5, 0.35, 1.75, 2], [-1.75, 3.45, 1.95, 3.2, 5], [2.45, 3.45, 3.3, 4.6, 1], [-1.8, 3.5, 5.6, 6.8, 5]]); panels(F, "x", [[-0.5, 2.15, 3.45, 5.15, 2]], { color: "#77838d", lift: 0.24 }); pane(0.3, 1.3, 0.55, 1.75, F); chimney(3.4, 10.2, 0.55, 0.55, 6.6, 8.75, ZINC, "#55595d");
  wall([-4.2, 0.9], [-2.8, 0.9]).dish(0.7, 3.5, 0.45); for (const u of [1.6, 4.6]) north.glass(u, u + 1.2, 0.9, 2.3); west.glass(6, 8, 0.05, 2.4, { cols: 2 }); west.glass(6.2, 7.7, 5.6, 7.2, { cols: 2 }); wall([X0, 4.42], [-10.38, 4.42]).glass(2, 6, 0.05, 2.4, { cols: 4, ledge: null }); wall([-10.38, -0.12], [X0, -0.12]).glass(3, 4.6, 1.5, 2.2);
  return { ...about(692062588, 97.12, REAR), sections: b.out };
}

/** Pale plaster with four roof windows between solar panels. The upper floor stands out over the front door. */
export function polterkuhle_12() {
  const b = home(...PLAN[12]), { block, chimney, panels, pane, wall } = b, CREAM = "#e2d9c8", BROWN = "#5b423c", DOOR = "#4a5056", [X, Y, IN, DEEP] = [13, 8.8, 11.48, 3.45];
  block(0, IN, 0, Y, 0, 2.42, CREAM); block(IN - 0.1, X, DEEP, Y, 0, 2.42, CREAM);
  const r = b.ridge({ x0: 0, x1: X, front: [0, 4.6], back: [Y, 4.48], top: [4.25, 7.66], base: 2.4, wall: CREAM, tile: ROOF, edge: "#4b4d51", eaves: 0.32, over: 0.28 }), F = ([, y]) => r.F(y);
  const south = wall([0, 0], [X, 0]), east = wall([X, 0], [X, Y]), side = wall([IN, 0], [IN, DEEP]), door = wall([IN, DEEP], [X, DEEP]), north = wall([X, Y], [0, Y]), west = wall([0, Y], [0, 0]);
  door.entry(0.02, 1.12, 0.15, 2.33, DOOR, { handle: 0.22 }); block(IN, X, DEEP - 1.2, DEEP, 0, 0.13, "#9b978f"); side.box(0, 1.15, 1.3, 2.36, 0.03, BROWN); side.glass(1.15, 2.35, 1.35, 2.34); south.box(9.2, IN, 1.3, 2.36, 0.03, BROWN); south.glass(6.6, 9.2, 1.3, 2.36, { cols: 2 });
  east.box(2.28, 6.5, 3.95, 5.2, 0.03, BROWN); east.glass(2.3, 3.95, 3.97, 5.18, { d: 0.05 }); east.glass(5.6, 6.5, 3.97, 5.18, { d: 0.05 });
  const row = (y0, y1) => [[-0.15, 4, y0, y1, 4], [8.95, 13.1, y0, y1, 4]]; panels(F, "x", [...row(0.12, 1.36), ...row(1.42, 2.64), [-0.15, 13.1, 2.7, 3.92, 13]]); for (let i = 0; i < 4; i++) pane(4.5 + i * 1.03, 5.4 + i * 1.03, 0.6, 1.75, F); chimney(5.5, 6.05, 0.6, 0.6, 6, 8.1, "#8f9396", "#74787b");
  for (const u of [1.2, 4]) south.glass(u, u + 1.6, 0.9, 2.34, { cols: 2 }); for (const u of [1.4, 5, 8.6]) north.glass(u, u + 2, 0.05, 2.36, { cols: 2, ledge: null }); west.glass(3.4, 5.4, 4, 5.3, { cols: 2 }); for (const u of [1.4, 5]) west.glass(u, u + 1.4, 0.9, 2.34, { cols: 2 });
  return { ...about(557292384, 97.34, `${REAR}, and the ground floor behind the hedge`), sections: b.out };
}
/** The flat roof beside it, with an open place for a car and a room behind a door. */
export function polterkuhle_12_garage() {
  const b = home(...PLAN[12]), { block, wall } = b, CREAM = "#e2d9c8";
  block(16.12, 18.06, 3.47, 10, 0, 2.42, CREAM); block(12.82, 16.2, 9.85, 10, 0, 2.42, CREAM); block(12.98, 18.09, 3.44, 10.05, 2.42, 2.74, CREAM); block(12.98, 18.12, 3.41, 10.08, 2.74, 2.8, ANTHRACITE, { roofColor: "#8d8a83" }); wall([16.12, 3.47], [18.06, 3.47]).entry(0.62, 1.62, 0.02, 2.02, "#5b6166", { handle: 0.78 });
  return garage(912698635, 97.34, b, "its back");
}
