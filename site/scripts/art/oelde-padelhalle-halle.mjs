// The padel hall of the Motions Racket Club in Oelde: dark sheets on all four sides, a roof that rises to the north and stands out over the entrance, a lime edge around it, tall gates with misted panes, and the club's signs.
// Heights and spots are on the grid of oelde-padelhalle-kit.mjs. The solar panels on the roof aren't drawn here: they come from solar.json.
import { pen } from "./oelde-rathaus-kit.mjs";
import { BAY, DEEP, HIGH, L, LIT, LONG, OUT, PRINT, roof, S, SIDE, STEP } from "./oelde-padelhalle-kit.mjs";

/** The lower and upper edge of the lime strip against the roof, and how thick it is. */
const EDGE = [-0.38, 0.05], THICK = 0.08;
/** The dark underside of the roof, against the roof, and where it lies over the north wall. */
const UNDER = -0.36;
/** Lower and upper edge of the gates, which reach a little into the paving, and of the windows. The concrete below the sheets goes down to `DOWN`. */
const [SILL, GATE] = [-0.35, 4.97], WINDOW = [1.05, 2.97], DOWN = -0.55;
/** On the south and east side the ground is higher, and concrete reaches up to here. */
const HIGHER = 1.0;

// ---- Openings ----

/** Glass that shows the hall behind it, in a dark frame, as [left, right, bottom, top]. `posts` are the spots of the bars between the panes, and `part` is how much of the picture is seen, from left to right. */
function windowIn(P, f, [u0, u1, z0, z1], { posts, part = [0, 1] }) {
  if (P.light) return f.pane({ kind: 8, color: "#46525c" }, u0, u1, z0, z1, 0.05);
  f.reveal(L.frame, u0, u1, z0, z1, 0, 0.14); f.pane(L.inside, u0, u1, z0, z1, -0.13, { part: [part[0], 0, part[1], 1], tint: LIT });
  f.ring(L.frame, u0, u1, z0, z1, 0.075, -0.13, -0.05); for (const u of posts) f.box(L.frame, u - 0.05, u + 0.05, z0 + 0.075, z1 - 0.075, -0.13, -0.05, { skip: "tb" });
  f.box(L.frame, u0 - 0.03, u1 + 0.03, z0 - 0.05, z0, -0.02, 0.05); f.ring(L.frame, u0 - 0.05, u1 + 0.05, z0 - 0.05, z1 + 0.05, 0.05, 0, 0.018, P.phone ? { skip: "tblr" } : {});
}
/** A gate that rolls up under the ceiling: a closed sheet at its foot and then rows of misted panes between dark bars, `d` behind the wall. */
function gate(P, f, u0, u1, { cols = 6, d = -0.5 } = {}) {
  if (P.light) { f.pane({ kind: 8, color: "#8b9291" }, u0, u1, 0.6, GATE - 0.2, 0.05); return f.pane(L.dark, u0, u1, SILL, 0.6, 0.05); }
  const rows = 7, low = 0.6, high = GATE - 0.2, h = (high - low) / rows, w = (u1 - u0) / cols, bar = 0.05;
  f.box(L.dark, u0, u1, SILL, low, d - 0.05, d, { skip: "tb" }); f.pane(L.dark, u0, u1, high, GATE, d); f.pane(L.mist, u0, u1, low, high, d - 0.03, { tint: LIT });
  for (let j = 0; j <= rows; j++) f.box(L.frame, u0, u1, low + j * h - bar, low + j * h + bar, d - 0.03, d + 0.012, { skip: "lr" });
  for (let i = 0; i <= cols; i++) f.box(L.frame, Math.max(u0, u0 + i * w - 0.035), Math.min(u1, u0 + i * w + 0.035), low, high, d - 0.03, d + 0.004, { skip: "tb" });
  if (P.phone) return;
  for (let i = 0; i < 6; i++) f.pane(L.groove, u0, u1, i * 0.12 - 0.12, i * 0.12 - 0.105, d + 0.008);
  f.box(L.frame, u0, u1, SILL, SILL + 0.07, d, d + 0.02, { skip: "lr" }); f.box(L.white, (u0 + u1) / 2 - 0.05, (u0 + u1) / 2 + 0.05, -0.1, -0.07, d + 0.012, d + 0.03);
}
/** The sides and the head of the opening for a gate. */
const mouth = (P, f, u0, u1, deep) => { if (!P.light) f.reveal(L.dark, u0, u1, DOWN, GATE, 0, deep, { skip: "b" }); };

// ---- Small parts on the walls ----

/** A flat floodlight on a short arm, which shines down along the wall. */
function flood(P, f, u, z, { warm = false } = {}) {
  if (P.light) return;
  f.box(L.frame, u - 0.03, u + 0.03, z - 0.03, z + 0.03, 0, 0.22); f.box(L.frame, u - 0.15, u + 0.15, z - 0.02, z + 0.05, 0.16, 0.42);
  const a = f.at(u - 0.13, 0.4, z - 0.028), b = f.at(u + 0.13, 0.4, z - 0.028), c = f.at(u + 0.13, 0.19, z - 0.028), e = f.at(u - 0.13, 0.19, z - 0.028); P.quad(warm ? L.glow : L.night, [e, c, b, a]);
  if (warm) f.pane(L.glow, u - 0.12, u + 0.12, z - 0.015, z + 0.04, 0.427);
}
/** A round white camera close to the wall. */
const camera = (P, f, u, z) => { if (!P.plain) { f.boss(L.white, [u, z], [[0.05, 0], [0.05, 0.1], [0, 0.1]], { sides: 10 }); f.box(L.white, u - 0.045, u + 0.045, z - 0.1, z - 0.02, 0.05, 0.22); f.pane(L.dark, u - 0.03, u + 0.03, z - 0.09, z - 0.03, 0.227); } };
/** A pipe for the rain down a wall, from the gutter to the ground. */
function downpipe(P, f, u, foot, top) {
  if (P.light) return; const own = (p) => p, sides = P.phone ? 5 : 10;
  P.rod(own, L.zinc, [f.at(u, 0.24, top), f.at(u, 0.1, top - 0.35), f.at(u, 0.1, foot)], 0.055, { sides, ends: false });
  if (!P.phone) for (let z = foot + 1.2; z < top - 0.6; z += 2.4) f.box(L.zinc, u - 0.075, u + 0.075, z - 0.02, z + 0.02, 0, 0.165);
}
/** Sheets on a wall from `u0` to `u1`, with openings and the strips that cover their upright joints. */
function sheets(P, f, look, top, { holes, low = 0, every }) {
  if (P.light) return f.pane({ kind: 5, color: "#44484e" }, 0, f.long, low, top, 0);
  f.field(look, 0, f.long, low, top, { holes, step: 2 });
  if (!P.phone) for (let u = every; u < f.long - 1; u += every) { let z = low; for (const [, , a, b] of [...holes.filter((h) => u > h[0] - 0.05 && u < h[1] + 0.05), [0, 0, top, top]]) { if (a > z) f.box(L.dark, u - 0.03, u + 0.03, z, a, 0, 0.012, { skip: "tb" }); z = b; } }
}
/** Concrete below the sheets, from the ground up to `top`, and a strip of metal on it. */
function foot(P, f, u0, u1, low, top, holes = []) { if (P.light) return f.pane({ kind: 1, color: "#bab5aa" }, u0, u1, low, top, 0); f.field(L.concrete, u0, u1, low, top, { holes, d: -0.03, step: 3 }); if (!P.phone) for (const [a, b] of [[u0, holes[0]?.[0] ?? u1], ...holes.map((h, i) => [h[1], holes[i + 1]?.[0] ?? u1])]) if (b > a) f.box(L.frame, a, b, top - 0.012, top + 0.02, -0.03, 0.02, { skip: "lr" }); }

// ---- The four sides ----

/** The west side with the large sign and both gates. `u` runs from north to south. */
function west(P) {
  const f = P.wall(S, [0, 0], [0, -DEEP]), [g0, g1] = [7.6, 22.4], first = [1.15, 4.0, ...WINDOW], second = [25.95, 28.8, ...WINDOW];
  sheets(P, f, L.side, 11, { holes: [[g0, g1, 0, GATE], first, second], every: SIDE }); gable(P, f); foot(P, f, 0, DEEP, DOWN, 0, [[g0, g1, DOWN, 0]]);
  if (P.light) f.pane(L.dark, g0, g1, SILL, GATE, 0.04); else { mouth(P, f, g0, g1, 0.55); f.pane(L.dark, g0, g1, DOWN, GATE, -0.56); }
  gate(P, f, 7.8, 14.05); gate(P, f, 15.65, 22.15);
  // Between the gates stands a dark box with slats.
  if (!P.light) { f.box(L.frame, 14.1, 15.55, DOWN, GATE, -0.55, -0.32, { skip: "tb" }); if (!P.phone) for (let i = 0; i < 26; i++) f.box(L.dark, 14.35, 15.35, 1.75 + i * 0.105, 1.81 + i * 0.105, -0.32, -0.3, { skip: "lr" }); }
  windowIn(P, f, first, { posts: [2.55], part: [0.1, 0.5] }); windowIn(P, f, second, { posts: [27.4], part: [0.55, 0.95] });
  if (P.light) { f.pane({ kind: 4, color: "#5d555b" }, 3.2, 14.65, 8.05, 11.6, 0.1); f.pane({ kind: 4, color: "#f0f2f0" }, 4.6, 13.2, 9.75, 10.6, 0.16); return f.pane(L.lime, 6.32, 11.48, 8.12, 8.46, 0.16); }
  f.pane(L.print, 26.1, 27.25, 2.5, 2.5 + 1.15 * (90 / 284), -0.1, { part: PRINT.wilson });
  // The large sign on its rails, with two lights on long arms.
  f.box(L.white, 3.2, 14.65, 8.05, 11.6, 0.02, 0.075, { skip: "f" }); f.pane(L.sign, 3.2, 14.65, 8.05, 11.6, 0.075, { part: [0, 0, 1, 1] });
  for (const u of [5.97, 11.55]) { P.rod((p) => p, L.frame, [f.at(u, 0, 11.68), f.at(u, 1.2, 11.78)], 0.02, { sides: P.phone ? 4 : 8 }); f.box(L.frame, u - 0.16, u + 0.16, 11.74, 11.8, 1.1, 1.3); f.box(L.frame, u - 0.05, u + 0.05, 11.5, 11.8, 0, 0.03); P.quad(L.night, [[u - 0.14, 1.12], [u + 0.14, 1.12], [u + 0.14, 1.28], [u - 0.14, 1.28]].map(([a, d]) => f.at(a, d, 11.73))); }
  f.box(L.frame, 5.1, 6.46, 2.17, 2.87, 0, 0.02, { skip: "f" }); f.pane(L.parking, 5.1, 6.46, 2.17, 2.87, 0.02, { part: [0, 0, 1, 1] });
  camera(P, f, 1.21, 4.95); f.box(L.frame, 0.72, 0.88, 3.52, 3.68, 0, 0.07); if (!P.phone) f.boss(L.white, [0.8, 3.6], [[0.045, 0.07], [0.045, 0.078], [0, 0.078]], { sides: 12 });
  flood(P, f, 11.0, 5.3); flood(P, f, 19.05, 5.3);
}
/** The sheets above the last whole row on a short side, up to the sloping roof. `u` runs from north to south, or the other way with `back`. */
function gable(P, f, back = false) { const y = (u) => (back ? u - DEEP : -u), top = (u) => roof(y(u)) - 0.05; f.sheet(P.light ? { kind: 5, color: "#44484e" } : L.side, [[0, 11], [f.long, 11], [f.long, top(f.long)], [0, top(0)]], 0); }

/** The north side with the entrance, seen from the parking lot. `at` turns an x on the grid into a spot on the wall. */
function north(P) {
  const f = P.wall(S, [LONG, 0], [0, 0]), at = (x) => LONG - x, span = ([a, b], low, high) => [at(b), at(a), low, high], gates = [[24.4, 29.45], [42.4, 47.5], [60.5, 65.95]].map((g) => span(g, 0, GATE)), windows = [[18.45, 23.4], [30.4, 35.35], [36.35, 41.4], [48.35, 53.4], [54.4, 59.4]].map((w) => span(w, ...WINDOW)), door = span([2.5, 3.75], STEP, 2.22), way = span([11.2, 12.05], STEP, 2.15);
  sheets(P, f, L.long, roof(0) + UNDER, { holes: [...gates, ...windows, door, way], every: BAY });
  foot(P, f, 0, LONG, DOWN, 0, [...gates.map(([a, b]) => [a, b, DOWN, 0]), ...[door, way].map(([a, b]) => [a, b, STEP, 0])].sort((a, b) => a[0] - b[0]));
  for (const [a, b] of gates) { mouth(P, f, a, b, 0.35); gate(P, f, a, b, { cols: 5, d: -0.3 }); }
  windows.forEach((w, i) => windowIn(P, f, w, { posts: [w[0] + (w[1] - w[0]) / 3, w[0] + ((w[1] - w[0]) * 2) / 3], part: i % 2 ? [0.02, 0.98] : [0.98, 0.02] }));
  if (P.light) { f.pane({ kind: 8, color: "#59646c" }, ...door, 0.05); f.pane({ kind: 4, color: "#f0f2f0" }, at(8), at(2.6), 8.35, 9.0, 0.06); return f.pane(L.lime, at(7), at(3.65), 7.3, 7.54, 0.06); }
  // The glass door near the corner, and the one in the porch.
  for (const d of [door, way]) { f.reveal(L.frame, ...d, 0, 0.14); f.pane(L.inside, ...d, -0.12, { part: [0.3, 0.1, 0.48, 1], tint: LIT }); f.ring(L.frame, ...d, 0.1, -0.12, -0.04); f.box(L.steel, d[1] - 0.17, d[1] - 0.14, 0.85, 1.25, -0.04, 0.02); f.box(L.frame, d[0] - 0.03, d[1] + 0.03, STEP, STEP + 0.05, -0.03, 0.09); }
  const wide = 5.8, z = 9.45, over = P.phone ? 0.03 : 0.014; f.pane(L.logo, at(8.2), at(8.2) + wide, z - wide * HIGH, z, over, { part: [0, 0, 1, 1] });
  f.pane(L.print, at(11.6), at(10.55), 3.24, 3.24 + 1.05 * (122 / 218), over, { part: PRINT.come }); f.pane(L.print, windows[0][1] - 1.75, windows[0][1] - 0.3, 1.75, 1.75 + 1.45 * (110 / 276), -0.1, { part: PRINT.logo });
  flood(P, f, at(5.4), 5.5, { warm: true }); for (const x of [27.3, 43.8, 45.4, 56.2, 64.3]) flood(P, f, at(x), 5.25); camera(P, f, at(0.44), 7.65); camera(P, f, at(35.4), 7.85);
  if (!P.phone) { f.box(L.dark, at(5.47), at(5.23), 3.14, 3.36, 0, 0.03); for (const k of [0, 1, 2]) f.box(L.frame, at(5.46), at(5.24), 3.17 + k * 0.065, 3.2 + k * 0.065, 0.03, 0.045, { skip: "lr" }); }
  porch(P);
}
/** The dark porch in front of the door: open toward the corner of the hall, with a light under its lintel, and with one post at its far end. */
function porch(P) {
  const [x0, x1, y1, top] = [10.2, 12.15, 1.6, 2.42], low = STEP - 0.05;
  P.block(S, L.frame, x0, x1, -0.02, y1, top - 0.24, top, { under: L.dark }); for (const x of [x0, x1 - 0.14]) P.block(S, L.frame, x, x + 0.14, y1 - 0.14, y1, low, top - 0.24, { cap: null });
  P.block(S, L.frame, x0, x0 + 0.14, 0, 0.12, low, top - 0.24, { cap: null }); P.block(S, L.wood, x1 - 0.08, x1 - 0.02, 0, 0.75, low, top - 0.24, { cap: null });
  const f = P.wall(S, [x0 + 0.16, y1 - 0.15], [x0 + 0.16, 0.15]); f.box(L.night, 0, f.long, top - 0.275, top - 0.245, -0.03, 0);
}
/** The south side toward the garden, and the east side toward the yard behind, both after the state's 3D mesh of 2024. */
function back(P) {
  const s = P.wall(S, [0, -DEEP], [LONG, -DEEP]), door = [14.5, 15.5, 0.08, 2.2], pane = [54.5, 59.3, 2.15, 4.05], top = roof(-DEEP) - 0.25, e = P.wall(S, [LONG, -DEEP], [LONG, 0]), g = [DEEP - 9.4, DEEP - 1.6];
  sheets(P, s, L.long, top, { holes: [door, pane], low: HIGHER, every: BAY }); foot(P, s, 0, LONG, -0.4, HIGHER, [door]);
  windowIn(P, s, pane, { posts: [56.1, 57.7] }); if (!P.light) { s.reveal(L.frame, ...door, 0, 0.1); s.pane(L.dark, ...door, -0.08); s.box(L.steel, 15.32, 15.4, 1.05, 1.09, -0.08, 0); }
  sheets(P, e, L.side, 11, { holes: [[...g, 0, GATE]], every: SIDE }); gable(P, e, true); foot(P, e, 0, DEEP, DOWN, 0, [[...g, DOWN, 0]]); if (!P.light) e.box(L.concrete, 0, g[0] - 0.4, -0.3, HIGHER, -0.02, 0.05, { skip: "b" });
  mouth(P, e, ...g, 0.35); gate(P, e, ...g, { cols: 7, d: -0.3 }); flood(P, e, (g[0] + g[1]) / 2, 5.3);
  // The gutter and its pipes.
  const z = roof(-DEEP - 0.2) - 0.02; s.box(L.zinc, -0.05, LONG + 0.05, z - 0.17, z, 0.02, 0.24); for (const u of [0.35, 12, 24, 36, 48, 60, 71.6]) downpipe(P, s, u, S.ground([u, -DEEP - 0.1]), z - 0.15);
}

// ---- The roof ----

/** The white roof with its lime edge, the dark underside of the part that stands out, and the beams that carry it. */
function cover(P) {
  const [y0, y1, e] = [-DEEP - 0.2, OUT, THICK], ring = [[0, y0], [LONG, y0], [LONG, y1], [0, y1]];
  P.plate(S, L.roof, ring, (x, y) => roof(y), { step: 6 });
  const edge = (f, z) => { const own = [[0, z(0) + EDGE[0]], [f.long, z(f.long) + EDGE[0]], [f.long, z(f.long) + EDGE[1]], [0, z(0) + EDGE[1]]]; if (P.light) return f.solid(L.lime, own, -0.3, 0); f.solid(L.lime, own, -0.12, 0); if (!P.phone) for (let u = 3; u < f.long - 1; u += 3) f.pane(L.seam, u - 0.006, u + 0.006, z(u) + EDGE[0] + 0.01, z(u) + EDGE[1] - 0.01, 0.006); };
  edge(P.wall(S, [-e, y1 + e], [-e, y0]), (u) => roof(y1 + e - u)); edge(P.wall(S, [LONG + e, y0], [LONG + e, y1 + e]), (u) => roof(y0 + u)); edge(P.wall(S, [LONG + e, y1 + e], [-e, y1 + e]), () => roof(y1));
  P.plate(S, L.black, [[0, -0.05], [LONG, -0.05], [LONG, y1], [0, y1]], (x, y) => roof(y) + UNDER, { down: true });
  // Beams at every joint, deep at the wall and slim at the tip, where a light plate closes them.
  for (let i = 0; i <= 12; i++) {
    const x = Math.min(LONG - 0.1, Math.max(0.1, i * BAY)), f = P.wall(S, [x, 0], [x, y1]), tip = y1 - 0.06, own = [[0, 12.46], [tip, 13.1], [tip, roof(tip) + UNDER + 0.02], [0, roof(0) + UNDER + 0.02]];
    if (P.light && i % 12) continue; f.solid(L.beam, own, -0.1, 0.1); if (!P.light) P.wall(S, [x + 0.07, tip + 0.005], [x - 0.07, tip + 0.005]).pane(L.tip, 0, 0.14, 13.12, 13.52, 0.006);
  }
  if (P.light) return;
  // Six skylights along the high side.
  for (let i = 0; i < 6; i++) {
    const [x, y] = [8.5 + i * 12, -1.3], z = roof(y); P.block(S, L.curb, x - 1.2, x + 1.2, y - 0.55, y + 0.55, z - 0.1, z + 0.28);
    const f = P.wall(S, [x - 1.12, y - 0.47], [x + 1.12, y - 0.47]); f.solid(L.dome, [[0, z + 0.27], [2.24, z + 0.27], [2.05, z + 0.42], [0.19, z + 0.42]], -0.94, 0); P.wall(S, [x + 1.12, y + 0.47], [x - 1.12, y + 0.47]).sheet(L.dome, [[0, z + 0.27], [2.24, z + 0.27], [2.05, z + 0.42], [0.19, z + 0.42]], 0);
  }
}
/** The posts of sheet metal at the four corners. */
function corners(P) {
  if (P.light) return; const w = 0.2, d = 0.025;
  for (const [x, y, a, b] of [[0, 0, 1, -1], [LONG, 0, -1, -1], [LONG, -DEEP, -1, 1], [0, -DEEP, 1, 1]]) { const xs = [x - a * d, x + a * w].sort((p, q) => p - q), ys = [y - b * d, y + b * w].sort((p, q) => p - q); P.block(S, L.post, ...xs, ...ys, y ? HIGHER : 0, roof(y) + (y ? -0.3 : -0.45), { cap: null }); }
}

/** The whole hall. */
export function hall(m, light, phone) { const P = pen(m, { light, phone }); west(P); north(P); back(P); corners(P); cover(P); }
