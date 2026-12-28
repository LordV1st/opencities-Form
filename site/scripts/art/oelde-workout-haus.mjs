// The gym "Workout Fitness, Wellness & Spa" in Oelde: a long hall of dark sheet metal on a raised terrace, and behind it a white annex that stands one floor lower and has solar panels on its roof.
// Heights and spots are on the grid of oelde-workout-kit.mjs.
import { arc, pen } from "./oelde-rathaus-kit.mjs";
import { ledge } from "./oelde-marienhospital-kit.mjs";
import { glazing } from "./oelde-stadtwerke-haus.mjs";
import { rect } from "./oelde-tools.mjs";
import { EAST, FLOOD, FLOODS, FLOOR, L, NORTH, S, SIGN, SOUTH, SPLIT, WEST } from "./oelde-workout-kit.mjs";

/** The upper edges of both roofs, the foot of the walls on both sides of the split, and the heads of the hall's windows and of the annex's lower and upper ones. */
const TOP = 8.47, LOW_TOP = 8.34, FOOT = 3.3, LOW_FOOT = 0.3, HEAD = 6.78, WAY_HEAD = 6.8, DOOR = 2.98, UPPER = 6.34;
/** Where the three openings of the entrance are, along the side of the hall. */
const WAY = [[29.28, 30.55], [30.73, 33.07], [33.26, 34.45]];
/** How far windows lie behind the wall, and how far the three openings of the entrance do. */
const BACK = 0.2, DEEP = 0.36;
/** The room behind a window: 4 a hall with stairs, 5 a gym. */
const STAIRS = 4, GYM = 5;

// ---- Windows ----

/** The sides of an opening, the sill, and the pale edge over its head. */
function opening(P, f, u0, u1, z0, z1, { deep = BACK, look = L.trim, sill = true, drip = false } = {}) {
  if (P.light) return;
  f.reveal(look, u0, u1, z0, z1, 0, deep + 0.06, { skip: "tb" }); f.reveal(L.shade, u0, u1, z0, z1, 0, deep + 0.06, { skip: "lrb" });
  if (sill) f.box(L.trim, u0 - 0.03, u1 + 0.03, z0 - 0.04, z0 + 0.01, -deep, 0.045); if (drip) f.box(L.cover, u0 - 0.04, u1 + 0.04, z1, z1 + 0.04, 0, 0.035, { skip: "lr" });
}
/** An opening with its window. `cuts` are the middles of the bars between its panes, `sashes` the panes that open, `rail` a bar across those, `blind` how far down a blind hangs behind the glass, and `frost` whether the panes are frosted halfway up. */
function window(P, f, u0, u1, z0, z1, { cuts = [], deep = BACK, room = GYM, blind, frost, ...o } = {}) {
  opening(P, f, u0, u1, z0, z1, { deep, ...o }); glazing(P, f, u0, u1, z0, z1, { ...o, d: -deep, kind: room, posts: cuts.map((u) => [u - 0.045, u + 0.045]) });
  if (P.light) { if (blind) f.pane(L.blind, u0 + 0.08, u1 - 0.08, blind, z1 - 0.08, 0.11); return; }
  if (blind) f.pane(L.blind, u0 + 0.05, u1 - 0.05, blind, z1 - 0.05, -deep - 0.045); if (frost) [...cuts, u1].forEach((b, i) => { const a = cuts[i - 1] ?? u0, e = o.sashes?.includes(i) ? 0.12 : 0.05; f.pane(L.frost, a + e, b - e, 1.25, 2.5, -deep - 0.045); });
}
/** A window in three parts for the lists below, the middle one of which is narrower and opens. */
const three = (u0, u1, z0, z1, o) => { const side = (u1 - u0) * 0.365; return [u0, u1, z0, z1, { cuts: [u0 + side, u1 - side], sashes: [1], ...o }]; };

// ---- Small parts on the walls ----

/** A dark pipe for the rain with the box that it hangs from. `box` is the middle of the box if it isn't over the pipe. */
function downpipe(P, f, u, foot, high, { box = u } = {}) {
  const at = (v, d, z) => f.at(v, d, z), low = high - 0.26, line = [at(u, 0.1, foot), at(u, 0.1, low - 0.36), at(box, 0.13, low - 0.06), at(box, 0.13, low + 0.05)];
  P.rod((p) => p, L.pipe, box === u ? [line[0], line[3]] : line, 0.05, { sides: P.phone ? 5 : 10, ends: false }); f.box(L.pipe, box - 0.14, box + 0.14, low, high, 0.01, 0.25); if (P.phone) return;
  f.box(L.pipe, box - 0.16, box + 0.16, high - 0.04, high, 0, 0.27); for (let z = foot + 0.6; z < low - 0.5; z += 1.75) f.box(L.pipe, u - 0.065, u + 0.065, z - 0.02, z + 0.02, 0, 0.16);
}
/** A flat lamp on an arm that stands straight out from the wall and tips up a little. */
function floodlight(P, f, u, z) {
  const at = (d, h) => f.at(u, d, z + h); f.box(L.gray, u - 0.05, u + 0.05, z - 0.07, z + 0.07, 0, 0.05); P.rod((p) => p, L.gray, [at(0.04, 0), at(0.36, 0.06)], 0.022, { sides: P.phone ? 4 : 8 });
  const side = (s, h) => [[0.3, 0.02 + h], [0.78, 0.12 + h]].map(([d, y]) => f.at(u + s * 0.1, d, z + y)), [a, b, c, e] = [side(-1, 0.06), side(1, 0.06), side(-1, 0), side(1, 0)];
  P.quad(L.gray, [a[1], b[1], b[0], a[0]]); P.quad(L.glow, [c[0], e[0], e[1], c[1]]); P.quad(L.gray, [c[0], c[1], a[1], a[0]]); P.quad(L.gray, [e[1], e[0], b[0], b[1]]); P.quad(L.gray, [c[1], e[1], b[1], a[1]]);
}
/** A door handle as tall as an arm, away from the door on two feet. */
const handle = (P, f, u, z0, z1, d) => { P.rod((p) => p, L.steel, [f.at(u, d + 0.08, z0), f.at(u, d + 0.08, z1)], 0.018, { sides: P.phone ? 4 : 10 }); if (!P.phone) for (const z of [z0 + 0.12, z1 - 0.12]) P.rod((p) => p, L.steel, [f.at(u, d, z), f.at(u, d + 0.08, z)], 0.011, { sides: 6 }); };
/** The large sign on the front. Several cut-outs one behind the other look as thick as the real letters. */
function sign(P, f) {
  const [u0, u1] = [SIGN.x0, SIGN.x1].map((x) => x - WEST);
  if (P.light) { const [x, z, r] = SIGN.disc; f.sheet(L.letters, arc(x - WEST, z, r, 0, 324, 9), 0.09); f.pane(L.gray, 0.75 - WEST, 4.56 - WEST, 6.78, 7.09, 0.09); return; }
  for (const d of P.phone ? [0.06] : [0.025, 0.036, 0.047, 0.058]) f.pane(L.sign, u0, u1, SIGN.z0, SIGN.z1, d, { part: [0, 0, 1, 1] });
}

// ---- Roofs ----

/** The metal edge around a roof that lies at `deck`, over a dark gap. */
function edge(P, look, ring, z, high, deck) {
  if (P.light) return ledge(P, S, look, ring, [[0, z - high], [0, z], [-0.35, z], [-0.35, deck]], { closed: true });
  ledge(P, S, L.shade, ring, [[0, z - high - 0.05], [0.02, z - high - 0.05], [0.02, z - high]], { closed: true }); ledge(P, S, look, ring, [[0, z - high], [0.055, z - high], [0.055, z], [-0.35, z + 0.01], [-0.35, deck]], { closed: true });
}
function roofs(P) {
  // The roof of the hall falls a little from its middle to both long sides, where the water runs in a strip of light sheet metal.
  const middle = (EAST + WEST) / 2, up = (x) => 8.42 - Math.abs(x - middle) * 0.016, inset = 0.33;
  edge(P, L.coping, rect(WEST, EAST, SOUTH, SPLIT), TOP, 0.16, 8.2);
  for (const [a, b] of [[WEST + inset, middle], [middle, EAST - inset]]) P.plate(S, L.roof, rect(a, b, SOUTH + inset, SPLIT - inset), up, { step: 3 });
  if (!P.light) for (const x of [WEST + inset, EAST - inset - 0.6]) P.plate(S, L.gutter, rect(x, x + 0.6, SOUTH + inset, SPLIT - inset), (v) => up(v) + 0.012);
  for (const [x, y] of [[5.95, 20.35], [12.6, 14.5]]) { P.block(S, L.pale, x - 0.85, x + 0.85, y - 0.85, y + 0.85, 8.3, 8.58); if (P.light) continue; P.block(S, L.dome, x - 0.75, x + 0.75, y - 0.75, y + 0.75, 8.58, 8.66, { cap: null }); rect(x - 0.75, x + 0.75, y - 0.75, y + 0.75).forEach((a, i, ring) => P.tri(L.dome, [S([...a, 8.66]), S([...ring[(i + 1) % 4], 8.66]), S([x, y, 8.8])])); }

  const deck = 8.1; edge(P, L.pale, rect(WEST, EAST, SPLIT, NORTH), LOW_TOP, 0.15, deck); P.plate(S, L.felt, rect(WEST + inset, EAST - inset, SPLIT + inset, NORTH - inset), deck, { step: 3 });
  // Five rows of solar panels, each like a flat tent along the hall. The outer two are longer.
  for (let i = 0; i < 5; i++) {
    const x = 4 + i * 2.48, n = i % 4 ? 5 : 6, [low, high] = [deck + 0.06, deck + 0.25];
    for (let j = 0; j < (P.light ? 1 : n); j++) { const [a, b] = P.light ? [36.1, 36.1 + n * 1.8] : [36.1 + j * 1.8, 36.1 + j * 1.8 + 1.77]; for (const s of [-1, 1]) { const q = [[x + s * 1.16, a, low], [x + s * 1.16, b, low], [x + s * 0.04, b, high], [x + s * 0.04, a, high]].map((p) => S(p)); P.quad(L.solar, s > 0 ? q : q.toReversed(), { uv: [[0.002, 0.998], [0.002, 0.002], [0.998, 0.002], [0.998, 0.998]] }); } }
    // Dark ends close each tent.
    for (const [y, s] of [[36.1, 1], [36.1 + n * 1.8 - 0.03, -1]]) { const t = [[x - 1.16, y, low], [x + 1.16, y, low], [x, y, high]].map((p) => S(p)); P.tri(L.shade, s > 0 ? t : t.toReversed(), { uv: [[0, 0], [1, 0], [0.5, 0.1]] }); }
  }
  P.rod(S, L.gray, [[0.22, 35.45, deck], [0.22, 35.45, 8.94]], P.light ? 0.08 : 0.055, { sides: P.plain ? 5 : 12 }); if (P.light) return;
  P.turned(S, L.gray, [0.22, 35.45], [[0.055, 8.8], [0.085, 8.82], [0.085, 8.93], [0, 8.96]], { sides: P.phone ? 6 : 14 }); for (const [x, y] of [[12.9, 48.7], [16.1, 44]]) P.turned(S, L.gray, [x, y], [[0.12, deck], [0.12, deck + 0.3], [0.16, deck + 0.32], [0, deck + 0.4]], { sides: P.phone ? 6 : 14 });
}

// ---- The entrance ----

/** Three deep openings with a double door in the middle, and the box with the logo over them. `u` turns a distance from the front into one on the wall. */
function entrance(P, f, u) {
  const [left, [d1, d0], right] = WAY.map((v) => v.map(u)), head = WAY_HEAD, o = { deep: DEEP, drip: true }, middle = (d0 + d1) / 2, transom = 6.3;
  [left, right].forEach(([b, a], i) => window(P, f, a, b, FLOOR, head, { ...o, seed: 61 + i }));
  window(P, f, d0, d1, FLOOR, transom, { ...o, cuts: [middle], sashes: [0, 1], seed: 63, drip: false }); opening(P, f, d0, d1, transom, head, { deep: DEEP - 0.05, sill: false, drip: true });
  if (!P.light) { f.box(L.trim, d0, d1, transom, head, -DEEP - 0.05, -DEEP + 0.05, { skip: "lrt" }); f.pane(L.word, middle - 0.56, middle + 0.56, 6.41, 6.69, -DEEP + 0.056, { part: [0, 0, 1, 1] }); for (const s of [-1, 1]) handle(P, f, middle + s * 0.17, 4.6, 5.85, -DEEP + 0.02); }
  const [b, a] = [30.2, 33.85].map(u), e = P.light ? 0 : 0.012; f.box(L.trim, a, b, 7.1, 8.1, 0, 0.25); f.pane(L.box, a + e, b - e, 7.1 + e, 8.1 - e, P.light ? 0.28 : P.phone ? 0.262 : 0.256, { part: [0, 0, 1, 1] });
}

// ---- Everything together ----

/** The house, drawn into one model. `light` is the simple version for far away. */
export function house(m, light, phone = false) {
  const P = pen(m, { light, phone }), wall = (a, b) => P.wall(S, a, b), [sw, se, me, ne, nw, mw] = [[WEST, SOUTH], [EAST, SOUTH], [EAST, SPLIT], [EAST, NORTH], [WEST, NORTH], [WEST, SPLIT]];
  // Each wall with the way from a distance on the grid to one along it: x from the western corner or y from the southern one, and the other way around where a wall runs back.
  const front = wall(sw, se), street = wall(se, me), lot = wall(mw, sw), back = wall(ne, nw), east = wall(me, ne), west = wall(nw, mw), e = (y) => y - SOUTH, w = (y) => SPLIT - y, n = (x) => EAST - x, a = (y) => y - SPLIT, b = (y) => NORTH - y;
  // Every wall with its surface, its lower and upper edge, and its windows.
  const hall = { look: L.trim, rail: 2.12, drip: true }, high = [FOOT, TOP - 0.1], low = [LOW_FOOT, LOW_TOP - 0.1], over = 0.95, cellar = { room: STAIRS, over: 1.5, sill: false }, small = { over: 0.3, room: STAIRS };
  const walls = [
    [front, L.wet, high, []],
    [street, L.sheet, high, [[0.72, 4.92], [6.67, 10.77], [18.33, 22.36], [24.01, 28.05], [29.69, 33.81]].map((v, i) => three(...v.map(e), FLOOR, HEAD, { ...hall, seed: i + 1 }))],
    [lot, L.wet, high, [...[[1, 5.09], [6.78, 10.87], [18.35, 22.42]].map(([from, to], i) => three(w(to), w(from), FLOOR, HEAD, { ...hall, seed: i + 11 })), [w(16.71), w(12.59), FLOOR, HEAD, { ...hall, cuts: [w(14.05), w(15.35)], sashes: [0, 1], rail: 2.2, seed: 21 }]], WAY.map(([from, to]) => [w(to), w(from), FLOOR, WAY_HEAD])],
    // The ground floor of the annex shows on three sides.
    [back, L.shaded, low, [
      three(n(15.3), n(11.36), 4.03, UPPER, { over, blind: 4.08 }), three(n(9.8), n(5.81), 5.06, UPPER, { over: 0.6, blind: 5.25 }), [n(4.3), n(3.11), 4.03, UPPER, { over, sashes: [0], rail: 0.92 }],
      [n(13.8), n(11.38), 0.8, DOOR, { ...cellar, cuts: [n(12.4)], sashes: [1], frost: true }], [n(9.8), n(5.87), 0.8, DOOR, { ...cellar, cuts: [n(8.38), n(7.29)], sashes: [1], frost: true, seed: 34 }],
    ]],
    [east, L.plaster, low, [...[[37.11, 41.01], [42.95, 46.77], [48.66, 52.55]].map((v, i) => three(...v.map(a), 4.04, UPPER, { over, rail: 0.88, seed: 41 + i })), [a(43.91), a(45.7), 2.24, DOOR, { ...small, seed: 45 }], [a(45.7), a(46.8), 0.95, DOOR, { ...cellar, sashes: [0], seed: 46 }]]],
    [west, L.plaster, low, [three(b(46.75), b(42.2), 5.59, UPPER, { over: 0.6, seed: 51 }), three(b(54.05), b(51.05), 5.59, UPPER, { over: 0.6, sashes: [0, 1], seed: 52 }), [b(45.6), b(43.77), 2.2, DOOR, { ...small, seed: 53 }], [b(46.79), b(45.65), 0.82, DOOR, { ...cellar, sashes: [0], rail: 1.05, seed: 54 }], [b(54.05), b(52.88), 0.82, DOOR, { ...cellar, sashes: [0], rail: 1.05, seed: 55 }]]],
  ];
  // The openings of the entrance only need their holes here.
  for (const [f, look, [z0, z1], windows, more = []] of walls) { f.field(look, 0, f.long, z0, z1, { step: 1.9, holes: P.light ? [] : [...windows, ...more].map((v) => v.slice(0, 4)) }); for (const [u0, u1, y0, y1, o] of windows) window(P, f, u0, u1, y0, y1, { look, ...o }); }
  entrance(P, lot, w); sign(P, front); roofs(P);
  if (P.light) return;

  // Strips over the joints between two bays of the hall, and at its corners.
  const cover = (f, u, r = 0.085) => f.box(L.cover, u - r, u + r, FOOT, TOP - 0.17, 0, 0.022, { skip: "tb" });
  for (const x of [5.67, 11.91]) cover(front, x - WEST); for (const y of [5.85, 11.63, 17.45, 23.22, 28.93]) { cover(street, e(y)); cover(lot, w(y)); } for (const [f, u] of [[front, 0.07], [front, front.long - 0.07], [street, 0.07], [lot, lot.long - 0.07]]) cover(f, u, 0.07);
  // Pipes for the rain, lamps, and what else hangs on the walls.
  downpipe(P, lot, w(17.1), FLOOR, 8.1); downpipe(P, lot, w(34.6), FLOOR, 8.16); for (const y of [17.1, 34.1]) downpipe(P, street, e(y), 3.8, 8.1); downpipe(P, street, e(0.05), 3.8, 8.1);
  downpipe(P, west, b(35.55), FLOOR, 7.9); downpipe(P, west, b(54.38), 0.84, 7.97, { box: b(53.9) }); downpipe(P, east, a(35.55), 1.0, 7.8); downpipe(P, east, a(53.95), 0.8, 8.05); for (const [, y] of FLOODS) floodlight(P, west, b(y), FLOOD);
  west.box(L.black, b(35.28), b(34.92), 5.08, 5.52, 0, 0.17); west.box(L.gray, b(35.24), b(34.96), 5.4, 5.43, 0.17, 0.176);
  back.box(L.black, n(10.6), n(10.46), 2.7, 2.9, 0, 0.12); back.pane(L.glow, n(10.58), n(10.48), 2.72, 2.8, 0.125); back.box(L.steel, n(4.64), n(4.56), 1.3, 1.4, 0, 0.1); back.box(L.gray, n(11.24), n(11.16), 5.55, 5.65, 0, 0.05); east.box(L.gray, a(37.4), a(37.6), 3.35, 3.55, 0, 0.09);
}
