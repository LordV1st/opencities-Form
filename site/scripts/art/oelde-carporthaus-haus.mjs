// The house with a carport on Otfried-Preußler-Straße: white plaster with brown-violet fields between dark windows, an upper floor that stands out over the front door, a tiled roof with solar panels, and a flat roof beside it over a place for a car and a store.
// See oelde-carporthaus-kit.mjs for the grid. It is a private home, so it has no name and no number, and what stands behind its windows isn't drawn.
import { pen } from "./oelde-rathaus-kit.mjs";
import { gable } from "./oelde-rathaus-neu.mjs";
import { BACK, DEEP, EAST, F, FALL, gutter, H, hexa, IN, L, laid, leaf, pane, pipe, sides, STORE, UPRIGHT, WALL, WEST, X, Y } from "./oelde-carporthaus-kit.mjs";
import { rect } from "./oelde-tools.mjs";

const { abs, max, min } = Math;
/** Heights: the foot of the walls, the underside of the upper floor, the soffit under the eaves, the ceiling of the carport and the flat roof. */
const FOOT = -0.6, UP = 2.17, SOFFIT = 3.82, CEILING = 2.28, FLAT = 2.55;
/** The roof: its ridge, how far it reaches over the walls and the gables, and how thick it is there. */
const RIDGE = [4.35, 7.42], EAVES = 0.54, OVER = 0.22, THICK = 0.16, BOX = 0.39;
const roof = (y) => RIDGE[1] - FALL * abs(y - RIDGE[0]), up = (_, y) => roof(y);
/** Where people can walk under the house: up to the front door, and into the carport. */
export const GATES = [[1.5, 2.1, [12.22, -1], [12.22, DEEP]], [3.3, 2.25, [14.66, 2.4], [14.66, 9.8]]].map(([width, height, ...ends]) => ({ width, height, ends: ends.map((p) => H.earth(p).map((v) => Math.round(v * 1e6) / 1e6)) }));

export function house(m, light, phone) {
  const P = pen(m, { light, phone }), T = { ...sides(P), flat: (look, x0, x1, y0, y1, z, o) => P.plate(F, look, rect(x0, x1, y0, y1), z, o) };
  for (const part of [groundFloor, upperFloor, tiledRoof, onTheRoof, dormer, entrance, carport, flatRoof]) part(P, T);
}

/** A field in brown plaster with windows beside it, flush with the white wall. */
const brown = (f, [u0, u1], z0, z1) => f.field(L.brown, u0, u1, z0, z1);
/** A small round spotlight that is let into a ceiling. */
const spot = (P, x, y, z) => { if (P.light) return; if (!P.phone) P.turned(F, L.steel, [x, y], [[0.03, z - 0.008], [0.045, z - 0.006]], { sides: 10 }); P.turned(F, L.lamp, [x, y], [[0, z - 0.007], [0.03, z - 0.007]], { sides: P.phone ? 6 : 8 }); };
/** A steel tube on the wall that shines up and down. */
const tube = (P, f, u, z) => { if (P.light) return; const at = ([a, d, h]) => f.at(u + a, 0.075 + d, h), o = { sides: P.phone ? 6 : 12 }; P.turned(at, L.steel, [0, 0], [[0.04, z], [0.04, z + 0.21]], o); P.turned(at, L.lamp, [0, 0], [[0.04, z + 0.2], [0, z + 0.2]], o); P.turned(at, L.lamp, [0, 0], [[0, z + 0.01], [0.04, z + 0.01]], o); f.box(L.steel, u - 0.02, u + 0.02, z + 0.06, z + 0.15, 0, 0.04); };

// ---- Walls ----

function groundFloor(P, { south, east, west, north }) {
  const open = (list) => (P.light ? [] : list), wall = (f, holes) => { f.field(L.white, 0, f.long, 0.06, UP, { holes: open(holes) }); f.field(L.plinth, 0, f.long, FOOT, 0.06, { d: -0.02, step: 3 }); };
  { // Toward the garden: a wide window beside a brown field, a sliding door, and the kitchen's window with the brown field that runs around the corner
    const f = south(0, 0, IN), door = [6.32, 8.54], wide = [0.93, 3.45], kitchen = [8.54, 10.34];
    wall(f, [[0, wide[1], 0.06, UP], [...door, 0.06, UP], [kitchen[0], IN, 1.17, UP]]);
    brown(f, [0, 0.93], 0.06, UP); brown(f, [10.34, IN], 1.17, UP); pane(P, f, wide, 0.06, UP, { sash: 0.03, deep: 0.16 }); pane(P, f, door, 0.03, UP, { panes: [1.08, 1], sill: 0.02 }); pane(P, f, kitchen, 1.17, UP, { jamb: L.brown }); tube(P, f, 4.89, 1.68);
  }
  { // Beside the front door
    const f = east(IN, 0, DEEP); wall(f, [[0, 2.75, 1.17, UP]]); brown(f, [0, 1.15], 1.17, UP); pane(P, f, [1.15, 2.75], 1.17, UP, { panes: [1.6, 1], jamb: L.brown, sill: 0.07 });
    if (!P.light) { for (const u of [2.28, 2.49, 2.7]) P.rod((p) => f.at(...p), L.black, [[u, 0.035, 1.18], [u, 0.035, UP - 0.01]], 0.009, { sides: 6 }); f.box(L.black, 3.29, 3.35, 1.2, 1.35, 0, 0.018); f.boss(L.steel, [3.32, 1.24], [[0.012, 0.02], [0.001, 0.022]], { sides: 8 }); }
  }
  { const f = south(DEEP, IN, X); wall(f, [[0.05, 1.11, 0.06, UP]]); leaf(P, f, [0.05, 1.11], 0.1, UP, { bar: true }); if (!P.light) f.box(L.mail, 1.13, 1.5, 0.76, 1.21, 0.004, 0.11); }
  { // In the carport
    const f = east(X, DEEP, Y), slit = f.u(3.65, 4.6); wall(f, [[...slit, 0.06, UP]]); pane(P, f, slit, 0.06, UP - 0.04, { sill: 0.02 });
  }
  { // Toward the fields: a door with a brown field and a window, and a tall slit beside the store
    const f = north(Y, 0, X), slit = f.u(12.01, 12.53), door = f.u(8.85, 9.55), window = f.u(5.9, 6.91), field = f.u(6.91, 8.85);
    wall(f, [[...slit, 0.06, UP], [...door, 0.06, UP], [field[0], window[1], 1.17, UP]]); brown(f, field, 1.17, UP); pane(P, f, slit, 0.06, UP, { sill: 0.09 }); pane(P, f, door, 0.03, UP, { sill: 0.02, sash: 0.09 }); pane(P, f, window, 1.17, UP, { sill: 0.06 });
  }
  { // Toward the west: a sliding door as wide as the terrace, under an awning that is rolled up
    const f = west(0, 0, Y), door = f.u(0.98, 5.15); wall(f, [[door[0], Y, 0.06, UP]]); brown(f, f.u(0, 0.98), 0.06, UP); pane(P, f, door, 0.03, UP, { panes: [1.91, 2.26], sill: 0.03, sash: 0.08 }); if (!P.light) f.box(L.frame, ...f.u(3, 3.24), 0.08, UP - 0.05, -0.14, -0.06, { skip: "tb" });
    for (const y of [5.66, 0.45]) tube(P, f, f.to(y), 1.7);
    const [a, b] = f.u(0.53, 5.65); if (P.light) f.box(L.frame, a, b, 2.5, 2.68, 0, 0.17); else { P.rod((p) => f.at(...p), L.frame, [[a, 0.115, 2.6], [b, 0.115, 2.6]], 0.078, { sides: 12 }); f.box(L.frame, a, b, 2.62, 2.678, 0.02, 0.115); f.box(L.black, a + 0.03, b - 0.03, 2.508, 2.53, 0.02, 0.17); for (const u of [a + 0.5, b - 0.5]) f.box(L.black, u - 0.09, u + 0.09, 2.47, 2.56, 0, 0.1); }
  }
}

function upperFloor(P, { south, north, east, west, flat }) {
  south(0, 0, X).field(L.white, 0, X, UP, SOFFIT); north(Y, 0, X).field(L.white, 0, X, UP, SOFFIT);
  flat(L.smooth, IN, X, 0, DEEP, UP, { down: true }); for (const y of [0.54, 1.75, 2.95]) spot(P, 12.22, y, UP);
  // Each gable reaches out to the ends of the boxes under the eaves. Its two windows lie in one opening, with a brown field between them.
  for (const [f, list, z0, z1] of [[east(X, 0, Y), [[1.95, 3.61, [1.1, 1]], [5.12, 6.82, [1, 1.1]]], 3.76, 4.97], [west(0, 0, Y), [[2.14, 3.86, [1.95, 1]], [4.9, 6.57, [1.6, 1]]], 3.79, 4.94]]) {
    const under = (y) => roof(y) - THICK, ends = [[0, UP], [Y, UP], [Y, SOFFIT], [Y + BOX, SOFFIT], [Y + BOX, under(Y + BOX)], [RIDGE[0], under(RIDGE[0])], [-BOX, under(-BOX)], [-BOX, SOFFIT], [0, SOFFIT]], hole = [list[0][0], list[1][1]];
    gable(P, f, ends.map(([y, z]) => [f.to(y), z]), { look: L.white, step: 1.3, holes: P.light ? [] : [[...f.u(...hole), z0, z1]] });
    if (P.light) f.pane(L.brown, ...f.u(...hole), z0, z1, 0.02); else brown(f, f.u(list[0][1], list[1][0]), z0, z1);
    for (const [a, b, panes] of list) pane(P, f, f.u(a, b), z0, z1, { panes, sill: 0.06 });
  }
  if (!P.light) { const f = east(X, 0, Y); f.box(L.zinc, 3.43, 3.57, 5.69, 5.98, 0, 0.012); for (let z = 5.71; z < 5.96; z += 0.035) f.pane(L.black, 3.445, 3.555, z, z + 0.014, 0.016); }
}

// ---- The roof ----

function tiledRoof(P, { south, north, flat }) {
  const [x0, x1] = [-OVER, X + OVER], [y0, y1] = [-EAVES, Y + EAVES];
  P.plate(F, L.tiles, rect(x0, x1, y0, RIDGE[0]), up, { along: [0, -1], step: 1.7 }); P.plate(F, L.tiles, rect(x0, x1, RIDGE[0], y1), up, { along: [0, 1], step: 1.7 });
  // White boxes under the eaves, with spotlights, and the gutters in front of them
  for (const [f, out, s] of [[south(-BOX, 0, X), -BOX, -1], [north(Y + BOX, 0, X), Y + BOX, 1]]) {
    const wall = s < 0 ? 0 : Y, edge = s < 0 ? y0 : y1; flat(L.smooth, 0, X, out, wall, SOFFIT, { down: true }); f.pane(L.smooth, 0, X, SOFFIT, roof(out) - 0.05);
    if (!P.light) flat(L.smooth, x0, x1, edge, out, (_, y) => roof(y) - 0.05, { down: true });
    gutter(P, x0 - 0.02, x1 + 0.02, edge + s * 0.06, 3.97); for (const x of s < 0 ? [1.26, 3.31, 5.37, 7.44, 9.51, 11.58] : [1.21, 3.24, 5.24, 7.24, 9.24, 11.24]) spot(P, x, wall + s * 0.2, SOFFIT);
    const [x, collar] = s < 0 ? [0.1, 1.95] : [10.79, 1.3]; pipe(P, [[0.6, 3.92], [0.6, 3.8], [0.52, 3.66], [0.18, 3.42], [0.08, 3.3], [0.08, -0.1]].map(([d, z]) => [x, wall + s * d, z]), [3.1, collar, 0.75, 0.3]);
  }
  // At the gables: a white board under the tiles, and tiles with an edge that hangs down
  for (const [a, b] of [[x0, 0], [X, x1]]) {
    const outer = a < 0 ? x0 : x1; for (const [c, d] of [[-BOX, RIDGE[0]], [RIDGE[0], Y + BOX]]) P.plate(F, L.smooth, rect(a, b, c, d), (_, y) => roof(y) - THICK, { down: true, step: 1.7 });
    const n = P.plain ? 1 : 16; for (const [from, to] of [[y0, RIDGE[0]], [y1, RIDGE[0]]]) for (let i = 0; i < n; i++) {
      // The lower end of each tile lies on the one below it, so it stands a little higher.
      const [p, q] = [i, i + 1.04].map((k) => from + ((to - from) * min(k, n)) / n), [k0, k1] = P.plain ? [0, 0] : [0.035, 0.008];
      laid(P, L.tile, [outer - (a < 0 ? 0.02 : 0.09), outer + (a < 0 ? 0.09 : 0.02), min(p, q), max(p, q)], (_, y) => roof(y) + (y === p ? k0 : k1), [-THICK - 0.01, 0.012]);
    }
  }
  // The ridge, tile by tile
  const n = P.plain ? 1 : 33; for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1.08)) / n; P.rod(F, L.tile, [[a, RIDGE[0], RIDGE[1] + 0.005], [min(b, x1 + 0.01), RIDGE[0], RIDGE[1] + 0.005]], P.plain ? 0.11 : [0.118, 0.1], { sides: P.plain ? 6 : 10 }); }
}

function onTheRoof(P) {
  // Panels: a row over the whole width, and two rows on both sides of the roof windows
  const wide = 0.826, rows = [[0.1, 1.37], [1.41, 2.68], [2.72, 3.99]];
  for (const [r, [y0, y1]] of rows.entries()) for (const [from, n] of r === 2 ? [[-0.07, 16]] : [[-0.07, 5], [9.02, 5]]) {
    if (P.light) laid(P, { kind: 8, color: L.panel.flat }, [from, from + n * wide, y0, y1], up, [0.02, 0.13]);
    else { for (let i = 0; i < n; i++) laid(P, L.black, [from + i * wide + 0.008, from + (i + 1) * wide - 0.008, y0, y1], up, [0.09, 0.125], { top: L.panel, uv: UPRIGHT }); if (!P.phone) for (const y of [y0 + 0.28, y1 - 0.28]) laid(P, L.zinc, [from + 0.03, from + n * wide - 0.03, y - 0.02, y + 0.02], up, [0.03, 0.09]); }
  }
  // Four roof windows side by side
  for (let i = 0; i < 4; i++) {
    const [a, b, c, d] = [4.38 + i * 1.03, 5.33 + i * 1.03, 0.5, 1.85]; if (P.light) { laid(P, L.clear, [a, b, c, d], up, [0, 0.08]); continue; }
    laid(P, L.zinc, [a - 0.04, b + 0.04, c - 0.16, d + 0.1], up, [0, 0.018]); laid(P, L.zinc, [a, b, c, d], up, [0.01, 0.07]);
    for (const [x0, x1, y0, y1] of [[a, a + 0.075, c, d], [b - 0.075, b, c, d], [a + 0.075, b - 0.075, c, c + 0.07], [a + 0.075, b - 0.075, d - 0.1, d]]) laid(P, L.zinc, [x0, x1, y0, y1], up, [0.06, 0.115]);
    laid(P, L.clear, [a + 0.075, b - 0.075, c + 0.07, d - 0.1], up, [0.06, 0.085]);
  }
  // The chimney in its coat of slates under a plate on four feet, and the pipe of a drain
  const [a, b, c, d] = [5.28, 5.91, 5.84, 6.47]; P.block(F, L.slates, a, b, c, d, roof(d) - 0.1, 7.78, { cap: L.shade }); P.block(F, L.zinc, a - 0.07, b + 0.07, c - 0.07, d + 0.07, 7.86, 7.895, { under: L.zinc });
  if (!P.light) { for (const x of [a + 0.05, b - 0.05]) for (const y of [c + 0.05, d - 0.05]) P.block(F, L.steel, x - 0.02, x + 0.02, y - 0.02, y + 0.02, 7.78, 7.86); P.rod(F, L.tile, [[10.2, 6, roof(6) - 0.05], [10.2, 6, roof(6) + 0.42]], 0.06); P.rod(F, L.tile, [[10.2, 6, roof(6) + 0.42], [10.2, 6, roof(6) + 0.5]], 0.085); }
}

/** The dormer toward the fields, as flush as a second gable, with a roof that is almost level. */
function dormer(P, { north, east, west }) {
  const [x0, x1, face, top] = [4.16, 8.36, 8.73, 5.7], at = (z) => RIDGE[0] + (RIDGE[1] - z) / FALL, f = north(face, x0, x1), low = roof(face) - 0.1, back = at(top + 0.06) + 0.1, hole = [f.u(4.41, 8.05), 4.42, 5.3].flat();
  f.field(L.white, 0, f.long, low, top, { holes: P.light ? [] : [hole] }); if (!P.light) brown(f, f.u(5.8, 6.77), 4.42, 5.3); else f.pane(L.brown, ...hole, 0.02);
  for (const [a, b, panes] of [[4.41, 5.8, [1, 1.5]], [6.77, 8.05, [1, 1.4]]]) pane(P, f, f.u(a, b), 4.42, 5.3, { panes, sill: 0.05 });
  for (const s of [west(x0, back, face), east(x1, back, face)]) { const u = s.to(face); gable(P, s, [[u, low], [u, top], [s.to(back), top]], { look: L.white, step: 1.1 }); }
  const slab = (look, a, b, c, d, z, thick, o) => laid(P, look, [a, b, c, d], (_, y) => z + (face + 0.18 - y) * 0.02, [-thick, 0], o);
  slab(L.pipe, x0 - 0.1, x1 + 0.1, back, face + 0.18, 5.8, 0.1, { top: L.pipe, under: true }); if (P.light) return;
  for (const x of [x0 - 0.13, x1 + 0.07]) slab(L.pipe, x, x + 0.06, back, face + 0.2, 5.835, 0.15); f.box(L.zinc, -0.12, f.long + 0.12, 5.64, 5.79, 0.16, 0.26); pipe(P, [[x1 + 0.06, face + 0.2, 5.66], [x1 + 0.06, face + 0.06, 5.5], [x1 + 0.06, face + 0.06, roof(face) + 0.02]]);
}

// ---- The front door, the carport and the store ----

/** Two slabs of dark granite in front of the door. */
function entrance(P) { const [x0, x1, y0] = [IN - 0.01, 12.95, 1.25]; if (P.light) return; P.block(F, L.edge, x0, x1 - 0.03, y0 + 0.03, DEEP, -0.1, 0.05); P.block(F, L.granite, x0, x1, y0, DEEP, 0.05, 0.1); }

function carport(P, { south, north, east, west, flat }) {
  const wall = (f, holes = [], z1 = FLAT - 0.07) => f.field(L.white, 0, f.long, FOOT, z1, { holes: P.light ? [] : holes });
  { const f = south(DEEP, STORE, EAST), door = f.u(16.74, 17.65); wall(f, [[...door, 0.02, 1.95]]); leaf(P, f, door, 0.02, 1.95); tube(P, f, 0.2, 1.62); }
  south(DEEP, X, STORE).field(L.white, 0, STORE - X, CEILING, FLAT - 0.07); wall(east(EAST, DEEP, BACK)); wall(north(BACK, WEST, EAST));
  { const f = west(WEST, Y, BACK), door = f.u(9, 9.82); wall(f, [[...door, 0.02, 1.9]]); leaf(P, f, door, 0.02, 1.9); }
  // Inside: the back wall, the wall of the store with its dark sliding door, and spotlights
  wall(south(BACK - WALL, WEST + WALL, STORE), [], CEILING); wall(east(WEST + WALL, Y, BACK - WALL), [], CEILING); { const f = west(STORE, DEEP, BACK - WALL), door = f.u(5, 8); wall(f, [], CEILING); f.box(L.frame, ...door, 0.05, 2.1, 0.02, 0.07); if (!P.light) { f.box(L.black, door[0] - 0.2, door[1] + 0.2, 2.1, 2.16, 0, 0.09); for (let u = door[0] + 0.5; u < door[1] - 0.1; u += 0.5) f.pane(L.black, u - 0.006, u + 0.006, 0.06, 2.09, 0.073); } }
  flat(L.smooth, X, STORE, DEEP, Y, CEILING, { down: true, step: 1.6 }); flat(L.smooth, WEST + WALL, STORE, Y, BACK - WALL, CEILING, { down: true, step: 1.6 }); for (const [x, y] of [[13.55, 5], [15.7, 5], [13.55, 7.4], [15.7, 7.4]]) spot(P, x, y, CEILING);
  if (P.light) return;
  // At the back: a box that catches the roof's rain, with its pipe, and a flat lamp
  const f = north(BACK, WEST, EAST), x = 13.48, u = f.to(x), out = (half, d, z) => rect(x - half, x + half, BACK, BACK + d).map((p) => [...p, z]);
  hexa(P, L.zinc, out(0.12, 0.2, 2.28), out(0.13, 0.22, 2.5)); hexa(P, L.zinc, out(0.06, 0.12, 2.08), out(0.12, 0.2, 2.28), { under: true }); f.box(L.zinc, u - 0.15, u + 0.15, 2.49, 2.52, 0, 0.24); pipe(P, [[x, BACK + 0.07, 2.1], [x, BACK + 0.07, -0.1]], [1.86, 0.5]);
  const lamp = f.to(14.8); f.box(L.zinc, lamp - 0.1, lamp + 0.1, 2.02, 2.06, 0, 0.12); f.pane(L.lamp, lamp - 0.08, lamp + 0.08, 2.024, 2.032, 0.121);
}

function flatRoof(P, { flat }) {
  const ring = [[WEST, Y], [X, Y], [X, DEEP], [EAST, DEEP], [EAST, BACK], [WEST, BACK]], z = FLAT - 0.09;
  P.plate(F, L.gravel, ring, z, { step: 2.4 });
  // A folded edge of zinc all around, except along the house
  for (const [a, b] of [[2, 3], [3, 4], [4, 5], [5, 0]]) { const f = P.wall(F, ring[a], ring[b]); f.box(L.zinc, -0.03, f.long + 0.03, FLAT - 0.08, FLAT, -0.16, 0.03); }
  if (P.light) return;
  // Four panels that lean east, on low rails
  for (let i = 0; i < 4; i++) { const [y0, y1] = [4.1 + i * 0.96, 5.02 + i * 0.96], lean = (x) => 2.92 - ((x - 13.37) * 0.28) / 1.15; laid(P, L.black, [13.37, 14.52, y0, y1], lean, [-0.035, 0], { top: L.panel, under: true, uv: [UPRIGHT[3], ...UPRIGHT.slice(0, 3)] }); for (const y of [y0 + 0.1, y1 - 0.1]) P.rod(F, L.steel, [[13.45, y, z], [13.45, y, lean(13.45) - 0.03], [14.5, y, lean(14.5) - 0.03]], 0.015, { sides: 4 }); }
  // A collector for hot water: dark tubes of glass that lie side by side, and the box that joins them
  P.block(F, L.frame, 14.97, 15.2, 4.1, 9.2, 2.62, 2.86, { under: L.frame }); for (const x of [15.6, 17.4]) P.block(F, L.steel, x - 0.03, x + 0.03, 4.1, 9.2, z, 2.66); const wide = P.phone ? 2 : 1; for (let y = 4.2; y < 9.15; y += 0.16 * wide) P.rod(F, L.tube, [[15.2, y, 2.76], [17.45, y, 2.7]], 0.036 * wide, { sides: 6 });
  P.block(F, L.pipe, 13.15, 14.35, 8.05, 9.25, z, 2.62, { cap: L.pipe }); P.block(F, L.clear, 13.23, 14.27, 8.13, 9.17, 2.62, 2.68);
}
