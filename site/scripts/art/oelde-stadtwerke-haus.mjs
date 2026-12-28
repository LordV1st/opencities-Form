// The house of the Stadtwerke Ostmünsterland in Oelde: two floors of light gray brick with wide dark windows that run around three of its corners, an open corner with steps for the entrance, and solar panels on a green roof.
// Heights and spots are on the grid of oelde-stadtwerke-kit.mjs.
import { arc, pen } from "./oelde-rathaus-kit.mjs";
import { aside, roomLook } from "./oelde-buecherei-kit.mjs";
import { ledge } from "./oelde-marienhospital-kit.mjs";
import { rect } from "./oelde-tools.mjs";
import { DEEP, DOTS, L, NOTE, S, strokes, WIDE } from "./oelde-stadtwerke-kit.mjs";

const { atan2, ceil, min, PI, round } = Math;
/** Lower and upper edge of the windows on both floors, of the floor behind the entrance, and of the roof. */
const LOW = [1.42, 3.67], HIGH = [4.84, 7.09], FLOOR = 1.02, SOFFIT = 3.68, TOP = 8.4, DECK = 8.18;
/** From where to where three openings reach: the strips of glass over both floors, the stairs on the side toward the path, and the middle windows toward the garden. */
const STRIP = [0.93, 8.28], STAIRS = [11.39, 16.53], GARDEN = [5.4, 7.6];
/** How far the glass lies behind the brick, and how far it does where windows meet at a corner. */
const BACK = 0.27, CORNER = 0.32;

// ---- Windows ----

/** A real room behind a pane that starts `left` meters from the room's left wall. */
const room = (kind, seed) => { const [k, color, picture, flat, under] = roomLook(kind, 2.7, 0, seed * 37 + 11); return { kind: k, color, picture, flat, under }; };
/** Glass in dark frames between `u0` and `u1`. `posts` are the bars between the panes, as [from, to]. `sashes` are the numbers of the panes that open, counted from `u0`. They have a frame of their own, and `rail` puts a bar across them. */
export function glazing(P, f, u0, u1, z0, z1, { d = -BACK, posts = [], sashes = [], rail = 0, kind = 2, seed = 1, wide = 0.075, over = 0.62 } = {}) {
  if (P.light) return f.pane(L.glass, u0, u1, z0, z1, 0.09);
  // No window can be wider than the room behind it. The one behind a gym's window, kind 5, reaches far to both sides.
  const own = kind === 5 ? 9 : 5.4, n = ceil((u1 - u0) / (own - 0.4)), w = (u1 - u0) / n, left = (kind === 5 ? (own - w) / 2 - 0.3 : 0.1) + ((seed * 7) % 5) * 0.1 * min(1, own - 0.2 - w);
  for (let i = 0; i < n; i++) { const [a, b] = [u0 + i * w, u0 + (i + 1) * w]; P.quad(room(kind, seed * 5 + i), [[a, z0], [b, z0], [b, z1], [a, z1]].map(([u, z]) => f.at(u, d - 0.06, z)), { uv: [[left, over + z1 - z0], [left + w, over + z1 - z0], [left + w, over], [left, over]] }); }
  const skip = P.phone ? "tblr" : "tb"; f.ring(L.frame, u0, u1, z0, z1, wide, d - 0.06, d);
  for (const [a, b] of posts) f.box(L.frame, a, b, z0 + wide, z1 - wide, d - 0.06, d, { skip });
  const edges = [u0 + wide, ...posts.toSorted((a, b) => a[0] - b[0]).flat(), u1 - wide];
  for (const i of sashes) { const [a, b] = [edges[i * 2], edges[i * 2 + 1]]; f.ring(L.frame, a - 0.01, b + 0.01, z0 + wide - 0.01, z1 - wide + 0.01, 0.075, d - 0.04, d + 0.025, P.phone ? { skip: "tblr" } : {}); if (rail) f.box(L.frame, a, b, z0 + rail - 0.025, z0 + rail + 0.025, d - 0.04, d + 0.015, { skip: P.phone ? "lrtb" : "lr" }); if (!P.phone) f.box(L.steel, b - 0.06, b - 0.035, z0 + (z1 - z0) * 0.42, z0 + (z1 - z0) * 0.42 + 0.12, d + 0.025, d + 0.05); }
}
/** Dark sheets one over the other, with joints at the heights `joints` and upright ones at `posts`. */
function panels(P, f, u0, u1, z0, z1, { d = -BACK + 0.03, joints = [], posts = [] } = {}) {
  if (P.light) return f.pane(L.panel, u0, u1, z0, z1, 0.09);
  f.box(L.panel, u0, u1, z0, z1, d - 0.1, d, { skip: "tb" }); const e = P.phone ? 0.013 : 0.007;
  for (const z of joints) f.pane(L.groove, u0, u1, z - 0.007, z + 0.007, d + e); for (const u of posts) f.pane(L.groove, u - 0.007, u + 0.007, z0, z1, d + e);
}
/** The sides, the head and the sill of an opening in the brick. */
function opening(P, f, u0, u1, z0, z1, { sill = true } = {}) {
  if (P.light) return;
  const deep = BACK + 0.06;
  f.reveal(L.brick, u0, u1, z0, z1, 0, deep, { skip: "tb" }); f.reveal(L.shade, u0, u1, z0, z1, 0, deep, { skip: "lrb" });
  if (sill) f.box(L.trim, u0, u1, z0 - 0.035, z0 + 0.012, -deep, 0.035);
}
/** The head and the sill of an opening that runs around a corner. `ring` gives its outline on the ground plan, for how far it stands out before the wall. */
function around(P, ring, z0, z1) { if (P.light) return; P.plate(S, L.shade, ring(0), z1, { down: true }); P.prism(S, L.trim, ring(0.035), z0 - 0.035, z0 + 0.012, { under: L.trim }); }
/** A strip of glass and metal over both floors, flush with the brick. `at` lists where its panes end. */
function strip(P, f, u0, u1, at, seed, sash) {
  const [z0, z1] = STRIP, ends = [u0, ...at, u1], posts = at.map((u) => [u - 0.045, u + 0.045]), floors = [[1.05, 3.56], [4.47, 7.0]];
  if (P.light) { f.pane(L.panel, u0, u1, z0, z1, 0.09); for (const z of floors) f.pane(L.glass, u0 + 0.1, u1 - 0.1, ...z, 0.12); return; }
  f.reveal(L.trim, u0, u1, z0, z1, 0, 0.2, { skip: "b" });
  floors.forEach(([a, b], i) => glazing(P, f, u0, u1, a, b, { d: -0.09, posts, sashes: sash, rail: i ? 0.85 : 0, seed: seed + i }));
  for (const [a, b] of [[3.86, 4.47], [7.28, 8.2]]) { panels(P, f, u0, u1, a, b, { d: -0.05 }); if (!P.phone) for (let i = 0; i + 1 < ends.length; i++) f.ring(L.frame, ends[i] + 0.03, ends[i + 1] - 0.03, a, b, 0.05, -0.05, -0.03); }
  for (const [a, b] of [[3.56, 3.86], [7.0, 7.28]]) f.box(L.trim, u0, u1, a, b, -0.1, 0.055);
  for (const u of [u0, u1 - 0.09]) f.box(L.trim, u, u + 0.09, z0, z1 - 0.08, -0.1, 0.03, { skip: "tb" });
  f.box(L.trim, u0, u1, 8.2, z1, -0.1, 0.03); f.box(L.trim, u0, u1, z0, 1.05, -0.1, 0.05);
}

// ---- Small parts on the walls ----

/** A pipe for the rain with the box under the roof that it hangs from. */
function downpipe(P, f, u, foot) {
  const at = (d, z) => f.at(u, d, z), own = (p) => p; P.rod(own, L.zinc, [at(0.09, foot), at(0.09, 7.62)], 0.05, { sides: P.phone ? 5 : 10, ends: false });
  f.box(L.zinc, u - 0.17, u + 0.17, 7.6, 7.85, 0, 0.2); if (P.phone) return;
  for (const z of [1.9, 3.9, 5.9]) f.box(L.zinc, u - 0.065, u + 0.065, z - 0.02, z + 0.02, 0, 0.15);
}
/** A round lamp or a camera close to the wall. */
const eye = (f, u, z, r = 0.075) => f.boss(L.black, [u, z], [[r, 0], [r, 0.1], [r * 0.8, 0.13], [0, 0.13]], { sides: 10 });
/** A pipe for fresh air on the ground, with a round hood of blades. */
function vent(P, spot) {
  const z = S.ground(spot) - 0.1, r = 0.2, sides = P.phone ? 8 : 18, blades = P.phone ? [[r, 1.32], [r + 0.05, 1.32], [r + 0.05, 1.6], [0, 1.68]] : [[r, 1.3], ...Array.from({ length: 5 }, (_, i) => [[r + 0.06, 1.3 + i * 0.062], [r + 0.02, 1.345 + i * 0.062]]).flat(), [r + 0.06, 1.61], [0, 1.68]];
  P.turned(S, L.zinc, spot, [[r, z], [r, 1.3]], { sides }); P.turned(S, L.gray, spot, blades, { sides, soft: false });
}

// ---- The sign ----

/** An outline around a line of points, `wide` across, with round ends of `n` steps. */
function stroke(line, wide, n) {
  const e = wide / 2, sides = [aside(line, e), aside(line, -e).reverse()], end = ([x, y], [px, py]) => arc(x, y, e, (atan2(py - y, px - x) * 180) / PI, (atan2(py - y, px - x) * 180) / PI + 180, n).slice(1, -1);
  return [...sides[0], ...end(line.at(-1), sides[0].at(-1)), ...sides[1], ...end(line[0], sides[1].at(-1))];
}
/** The large letters S and O in front of the wall, with their upper left corner at `u`, `z`. */
function letters(P, f, u, z, d0, d1) {
  const at = ([x, y]) => [u + x / 100, z - y / 100];
  for (const [dye, line] of strokes(P.light ? 3 : P.phone ? 6 : 14)) { const ring = stroke(line.map(at), 0.21, P.light ? 2 : P.phone ? 4 : 8); if (P.light) f.sheet(L[dye], ring, d1); else f.solid(L[dye], ring, d0, d1); }
  if (!P.light) for (const p of DOTS) f.boss(L.dot, at(p), [[0.097, d1], [0.097, d1 + 0.012], [0, d1 + 0.012]], { sides: P.phone ? 8 : 18 });
}
/** The company's sign on the entrance front. It stands before the wall on white rails. */
function sign(P, f) {
  const [u, z] = [8.22, 7.427];
  letters(P, f, u + 2.4, z, P.light ? 0.1 : 0.07, P.light ? 0.14 : 0.11);
  if (P.light) { f.pane({ ...L.wine, color: "#a5666b" }, 8.24, 10.5, 6.52, 6.7, 0.12); f.pane({ ...L.wine, color: "#a5666b" }, 8.66, 12.02, 6.13, 6.31, 0.12); return; }
  // The letters of the name are cut out of a picture. Several of them one behind the other look as thick as the real ones.
  const [w, h] = [1024 / 264, 192 / 264], [a, top] = [u - 4 / 264, z - 0.64 + 4 / 264]; for (const d of P.phone ? [0.1] : [0.075, 0.087, 0.099, 0.11]) f.pane(L.name, a, a + w, top - h, top, d, { part: [0, 0, 1, 1] });
  if (P.phone) return;
  for (const [b, c, y] of [[8.24, 12.35, 6.61], [8.66, 12.02, 6.22], [10.8, 11.9, 7.31]]) f.box(L.plastic, b, c, y - 0.02, y + 0.02, 0.02, 0.05); for (const b of [8.71, 10.17, 10.89, 11.87]) f.box(L.plastic, b - 0.02, b + 0.02, 6.1, 7.3, 0.03, 0.055);
}

// ---- The entrance ----

/** The open corner with the door, its column and the steps down to the yard. */
function entrance(P) {
  const [x0, back] = [8.3, 2.9], side = P.wall(S, [x0, 0], [x0, back]), door = P.wall(S, [x0, back], [WIDE - 0.28, back]), low = S.ground([10.5, -1.4]) - 0.3;
  const cheek = (a, b, y0, y1) => { P.block(S, L.concrete, a, b, y0, y1, low, 1.3); if (!P.light) P.block(S, L.trim, a - 0.02, b + 0.02, y0 - 0.02, y1 + 0.02, 1.3, 1.335, { under: L.trim }); };
  cheek(8.0, 8.2, -1.3, 0); cheek(12.73, WIDE, -1.3, 2.7);
  if (P.light) { P.block(S, L.steps, 8.2, 12.73, -1.0, 0, low, 0.6); return; }
  P.turned(S, L.concrete, [12.55, 0.42], [[0.12, FLOOR], [0.12, SOFFIT]], { sides: P.phone ? 8 : 24 });
  P.plate(S, L.dark, [[x0, 0], [WIDE, 0], [WIDE, 4.66], [WIDE - 0.4, 4.66], [WIDE - 0.4, back + 0.1], [x0, back + 0.1]], SOFFIT, { down: true }); P.plate(S, L.steps, [[x0 - 0.1, 0.2], [12.73, 0.2], [12.73, back + 0.1], [x0 - 0.1, back + 0.1]], FLOOR, { step: 1.2 });
  // Six steps, whose treads stand out a little over the shade below them.
  const n = 6, rise = (FLOOR - 0.1) / n; for (let i = 0; i < n; i++) { const y = 0.2 - i * 0.3, z = FLOOR - i * rise, f = P.wall(S, [8.2, y], [12.73, y]); f.field(L.steps, 0, f.long, z - rise - (i === n - 1 ? 0.35 : 0), z, { step: 1.5 }); if (!P.phone) { f.box(L.steps, 0, f.long, z - 0.045, z, -0.02, 0.025, { skip: "lr" }); f.pane(L.groove, 0, f.long, z - 0.053, z - 0.045, 0.007); } if (i) P.plate(S, L.steps, [[8.2, y], [12.73, y], [12.73, y + 0.3], [8.2, y + 0.3]], z, { step: 1.5 }); }
  P.wall(S, [8.2, 0], [x0, 0]).pane(L.brick, 0, 0.1, FLOOR - 0.02, 1.35, 0.002);
  // The wall on the left: brick, then glass, then a dark frame.
  side.field(L.brick, 0, 0.55, FLOOR, SOFFIT); glazing(P, side, 0.55, 2.35, FLOOR, SOFFIT, { d: -0.05, seed: 41 }); side.box(L.frame, 0.55, 2.35, 3.12, 3.2, -0.1, -0.03, { skip: "lr" }); panels(P, side, 2.35, back, FLOOR, SOFFIT, { d: -0.02 });
  // The door has two leaves with a handle that is almost as high as they are.
  const u = (x) => x - x0; door.pane(L.dark, 0, door.long, 3.1, SOFFIT, 0); glazing(P, door, 0, 0.3, FLOOR, 3.12, { d: 0.01, seed: 42, wide: 0.05 });
  for (const [a, b] of [[8.62, 9.52], [9.54, 10.63]]) { door.box(L.door, u(a), u(b), FLOOR + 0.02, 3.1, -0.1, 0.03, { skip: "b" }); if (!P.phone) door.ring(L.frame, u(a), u(b), FLOOR + 0.02, 3.1, 0.07, 0.03, 0.036); } door.pane(L.groove, u(9.515), u(9.545), FLOOR, 3.1, 0.02);
  P.rod((p) => p, L.steel, [door.at(u(9.44), 0.1, FLOOR + 0.08), door.at(u(9.44), 0.1, 3.04)], 0.018, { sides: P.phone ? 4 : 10 }); if (!P.phone) { for (const z of [1.4, 2.7]) P.rod((p) => p, L.steel, [door.at(u(9.44), 0.03, z), door.at(u(9.44), 0.1, z)], 0.01, { sides: 6 }); door.box(L.steel, u(9.58), u(9.62), 1.82, 1.98, 0.03, 0.05); }
  door.pane(L.label, u(9.78), u(10.5), 2.33, 2.33 + 0.72 * (134 / 418), P.phone ? 0.05 : 0.045, { part: [0, 0, 1, 1] });
  glazing(P, door, u(10.65), u(12.27), FLOOR, 3.14, { d: 0.01, seed: 43 }); door.box(L.frame, u(12.25), u(12.6), FLOOR, SOFFIT, -0.1, 0.03, { skip: "tb" }); P.block(S, L.frame, 12.55, 12.7, back - 0.03, back + 0.12, FLOOR, SOFFIT, { cap: null });
  door.pane(L.notes, u(11.05), u(11.3), 2.32, 2.55, P.phone ? 0.03 : 0.018, { part: NOTE.paper }); for (const [a, z] of [[11.55, 1.1], [11.72, 1.56], [12.02, 1.1]]) door.pane(L.notes, u(a), u(a) + 0.45, z, z + 0.45, P.phone ? 0.03 : 0.0175 + (z > 1.5 ? 0.002 : 0), { part: NOTE.cube });
  // Around the corner: glass under a bar, with the foil on it.
  const f = P.wall(S, [WIDE, 0], [WIDE, DEEP]), d = -0.28; glazing(P, f, back, 4.66, FLOOR, SOFFIT, { d, seed: 44 }); f.box(L.frame, back, 4.66, 3.24, 3.36, d - 0.06, d + 0.01, { skip: "lr" }); f.pane(L.foil, back + 0.12, 4.5, 1.12, 3.2, d - (P.phone ? 0.04 : 0.05), { part: [0, 0, 1, 1] }); f.reveal(L.brick, back, 4.66, FLOOR, SOFFIT, 0, 0.34, { skip: "ltb" });
  // The handrail runs up beside the right cheek.
  const rail = [[12.6, -1.25, 0.95], [12.6, -1.1, 1.0], [12.6, 0.2, 1.9], [12.6, 0.38, 1.9]], thin = P.phone ? 4 : 8; P.rod(S, L.steel, rail, 0.02, { sides: thin }); for (const [y, z] of [[-1.1, 0.1], [0.2, FLOOR]]) P.rod(S, L.steel, [[12.6, y, z], [12.6, y, z + 0.9]], 0.018, { sides: thin });
}

// ---- Roof ----

function roof(P) {
  const ring = rect(0, WIDE, 0, DEEP);
  if (P.light) { ledge(P, S, L.trim, ring, [[0, 8.28], [0, TOP], [-0.66, TOP], [-0.66, DECK]], { closed: true }); P.plate(S, L.sedum, rect(0.6, WIDE - 0.6, 0.6, DEEP - 0.6), DECK); }
  else {
    ledge(P, S, L.shade, ring, [[0, 8.24], [0.012, 8.24], [0.012, 8.3]], { closed: true }); ledge(P, S, L.trim, ring, [[0, 8.3], [0.045, 8.3], [0.045, TOP], [-0.66, TOP + 0.015], [-0.66, DECK]], { closed: true });
    P.plate(S, L.white, rect(0.6, WIDE - 0.6, 0.6, DEEP - 0.6), DECK, { step: 3 }); P.plate(S, L.sedum, rect(1.12, WIDE - 1.12, 1.12, DEEP - 1.12), DECK + 0.03, { step: 3 });
    for (const [x, y, w, l] of [[1.4, 10.8, 0.7, 2.0], [1.4, 17, 0.7, 1.9], [11.75, 5.7, 0.7, 1.7], [11.6, 16.9, 0.8, 1.9]]) { P.plate(S, L.white, rect(x - w / 2, x + w / 2, y - l / 2, y + l / 2), DECK + 0.05); if (!P.phone) P.block(S, L.zinc, x - 0.15, x + 0.15, y - 0.15, y + 0.15, DECK, DECK + 0.12); }
  }
  // Three rows of modules that lean toward the southwest.
  const [low, high] = [DECK + 0.14, DECK + 0.42];
  for (const [x0, runs] of [[3.12, [[2.7, 13.25], [13.65, 25.2]]], [5.68, [[2.7, 13.25], [13.65, 25.2]]], [8.35, [[2.7, 9.1], [9.5, 13.9], [16.75, 25.2]]]]) for (const [y0, y1] of runs) {
    const x1 = x0 + 1.72, n = P.light ? 1 : round((y1 - y0) / 1.05), w = (y1 - y0) / n, up = (x) => high + ((low - high) * (x - x0)) / (x1 - x0);
    for (let i = 0; i < n; i++) { const [a, b] = [y0 + i * w, y0 + (i + 1) * w - (P.light ? 0 : 0.02)]; P.quad(P.light ? { kind: 8, color: L.solar.flat } : L.solar, [[x0, a], [x1, a], [x1, b], [x0, b]].map(([x, y]) => S([x, y, up(x)])), { uv: [[0.002, 0.002], [0.002, 0.998], [0.998, 0.998], [0.998, 0.002]] }); }
    P.wall(S, [x0, y1], [x0, y0]).pane(L.dark, 0, y1 - y0, DECK, high, 0); if (P.light) continue;
    for (const [y, s] of [[y0, 1], [y1, -1]]) { const t = [[x0, y, DECK], [x1, y, DECK], [x1, y, low], [x0, y, high]].map((p) => S(p)); P.quad(L.dark, s > 0 ? t : t.reverse(), { uv: [[0, 0], [1, 0], [1, 0.1], [0, 0.4]] }); } P.wall(S, [x1, y0], [x1, y1]).pane(L.zinc, 0, y1 - y0, low - 0.04, low, 0.001);
  }
  if (!P.plain) for (const p of [[1.9, 1.9], [11.1, 1.9], [1.9, 14.5], [11.1, 16.1], [1.9, 26], [11.1, 25.1]]) { P.block(S, L.concrete, p[0] - 0.13, p[0] + 0.13, p[1] - 0.13, p[1] + 0.13, DECK, DECK + 0.12); P.rod(S, L.steel, [[...p, DECK + 0.1], [...p, DECK + 2.1]], 0.008, { sides: 4 }); }
}

// ---- Everything together ----

/** The house, drawn into one model. `light` is the simple version for far away. */
export function house(m, light, phone = false) {
  const P = pen(m, { light, phone }), foot = -0.6, front = P.wall(S, [0, 0], [WIDE, 0]), right = P.wall(S, [WIDE, 0], [WIDE, DEEP]), back = P.wall(S, [WIDE, DEEP], [0, DEEP]), left = P.wall(S, [0, DEEP], [0, 0]), y = (a, b) => [DEEP - b, DEEP - a];
  const walls = [
    [front, [[0, 3, ...LOW], [0, 3, ...HIGH], [5.35, 7.68, ...STRIP], [8.3, WIDE, FLOOR, SOFFIT], [8.0, WIDE, foot, FLOOR]]],
    [right, [[0, 2.7, foot, SOFFIT], [2.7, 4.66, FLOOR, SOFFIT], [1.69, 4.66, ...HIGH], [6.31, 10.51, 2.7, 3.67], [6.31, 10.51, 6.12, 7.09], [...STAIRS, FLOOR, 7.09], [17.83, DEEP, ...HIGH], [17.83, 20.79, ...LOW], [23.64, DEEP, ...LOW]]],
    [back, [[0, 3, ...LOW], [0, 3, ...HIGH], [...GARDEN, 1.13, 3.67], [...GARDEN, ...HIGH], [10, WIDE, ...LOW], [10, WIDE, ...HIGH]]],
    [left, [...[LOW, HIGH].flatMap((z) => [[0, 9.9], [17.78, 20.76], [23.62, DEEP]].map(([a, b]) => [...y(a, b), ...z])), [...y(11.69, 16.26), ...STRIP]]],
  ];
  // From far away the walls are whole, and the windows lie in front of them.
  for (const [f, holes] of walls) f.field(L.brick, 0, f.long, foot, 8.3, { holes: P.light ? [] : holes, step: 1.9 });
  roof(P); entrance(P); sign(P, front);

  // Windows that run around a corner: first the northern one, then the eastern and the southern.
  const c = CORNER + 0.09;
  const north = (e) => [[-e, -e], [3, -e], [3, c], [c, c], [c, 9.9], [-e, 9.9]], east = (e) => [[-e, 23.62], [c, 23.62], [c, DEEP - c], [2.98, DEEP - c], [2.98, DEEP + e], [-e, DEEP + e]], south = (y0) => (e) => [[WIDE - c, y0], [WIDE + e, y0], [WIDE + e, DEEP + e], [9.98, DEEP + e], [9.98, DEEP - c], [WIDE - c, DEEP - c]];
  for (const z of [LOW, HIGH]) for (const ring of [north, east, south(z === HIGH ? 17.83 : 23.64)]) around(P, ring, ...z);
  const e = P.light ? 0 : CORNER, d = -CORNER; let seed = 0;
  for (const z of [LOW, HIGH]) {
    const up = z === HIGH; seed += 20;
    if (!P.light) { front.reveal(L.brick, 0, 3, ...z, 0, c, { skip: "ltb" }); left.reveal(L.brick, ...y(0, 9.9), ...z, 0, c, { skip: "rtb" }); left.reveal(L.brick, ...y(23.62, DEEP), ...z, 0, c, { skip: "ltb" }); back.reveal(L.brick, 10, WIDE, ...z, 0, c, { skip: "rtb" }); back.reveal(L.brick, 0, 3, ...z, 0, c, { skip: "ltb" }); right.reveal(L.brick, up ? 17.83 : 23.64, DEEP, ...z, 0, c, { skip: "rtb" }); }
    // The entrance front.
    glazing(P, front, e, 3, ...z, { d, posts: [[0.45, 0.68], [1.9, 2.05]], sashes: [2], rail: up ? 0.5 : 0, seed: seed + 1 });
    // The side toward the meadow, given from the northern corner on.
    glazing(P, left, ...y(e, 4.35), ...z, { d, posts: [y(0.32, 0.62), y(0.95, 1.05), y(2.05, 2.2)], sashes: [1], rail: up ? 0.5 : 0, seed: seed + 2 }); panels(P, left, ...y(4.35, 7.1), ...z, { d: d + 0.03, joints: [0.56, 1.13, 1.7].map((h) => z[0] + h) }); glazing(P, left, ...y(7.1, 9.9), ...z, { d, posts: [y(8.82, 8.98)], sashes: [0], seed: seed + 3 });
    opening(P, left, ...y(17.78, 20.76), ...z); glazing(P, left, ...y(17.78, 20.76), ...z, { posts: [y(18.58, 18.74)], sashes: [1], rail: up ? 0.5 : 0, seed: seed + 4 });
    glazing(P, left, ...y(23.62, DEEP - e), ...z, { d, posts: [y(25.5, 25.68), y(26.6, 26.75), y(27.25, 27.5)], sashes: [2], rail: up ? 0.5 : 0, seed: seed + 5 });
    // The side toward the path.
    if (up) { glazing(P, right, 17.83, 20.65, ...z, { d, posts: [[18.5, 18.66]], sashes: [0], rail: 0.3, seed: seed + 6 }); panels(P, right, 20.65, 23.4, ...z, { d: d + 0.03, joints: [5.42, 5.97, 6.5] }); }
    else { opening(P, right, 17.83, 20.79, ...z); glazing(P, right, 17.83, 20.79, ...z, { posts: [[18.45, 18.61]], sashes: [0], seed: seed + 6 }); }
    glazing(P, right, up ? 23.4 : 23.64, DEEP - e, ...z, { d, posts: [[25.4, 25.58], [26.5, 26.65], [27.1, 27.4]], sashes: [1], rail: up ? 0.3 : 0, seed: seed + 7 });
    // The side toward the garden. No photo shows it, and its windows follow the state's 3D mesh.
    glazing(P, back, e, 3, ...z, { d, posts: [[1.4, 1.55]], sashes: [1], seed: seed + 8 }); glazing(P, back, 10, WIDE - e, ...z, { d, posts: [[11.4, 11.55]], sashes: [0], seed: seed + 9 });
    const z0 = up ? z[0] : 1.13; opening(P, back, ...GARDEN, z0, z[1]); glazing(P, back, ...GARDEN, z0, z[1], { posts: [[6.43, 6.57]], sashes: [0, 1], seed: seed + 10 });
    // Low windows over the corridor.
    const w = up ? [6.12, 7.09] : [2.7, 3.67], cuts = [6.31, 7.03, 8.05, 8.77, 9.79, 10.51]; opening(P, right, 6.31, 10.51, ...w); for (let i = 0; i < 5; i++) if (i % 2) panels(P, right, cuts[i], cuts[i + 1], ...w, { joints: [(w[0] + w[1]) / 2] }); else glazing(P, right, cuts[i], cuts[i + 1], ...w, { seed: seed + 11 + i, sashes: [0] });
  }
  opening(P, right, 1.69, 4.66, ...HIGH); glazing(P, right, 1.69, 4.66, ...HIGH, { posts: [[3.38, 3.52]], sashes: [1], rail: 0.5, seed: 81 });
  strip(P, front, 5.35, 7.68, [], 90, []); strip(P, left, ...y(11.69, 16.26), [15.45, 14.05, 12.7].map((v) => DEEP - v), 92, [0]);

  // The stairs behind their tall front of glass.
  const bars = [[12.48, 12.62], [13.04, 13.16], [14.73, 14.87], [16.2, 16.46]]; opening(P, right, ...STAIRS, FLOOR, 7.09, { sill: false });
  if (P.light) { glazing(P, right, ...STAIRS, FLOOR, 7.09); panels(P, right, ...STAIRS, 3.6, 4.47); }
  else {
    glazing(P, right, ...STAIRS, 4.47, 7.09, { posts: bars, sashes: [0], rail: 0.9, seed: 95, kind: 4, over: 0.3 }); glazing(P, right, ...STAIRS, FLOOR, 3.6, { posts: bars, seed: 97, kind: 4, over: 1.4 }); panels(P, right, ...STAIRS, 3.6, 4.47, { d: -BACK + 0.02, posts: [12.55, 13.1, 14.8] });
    right.box(L.frame, 11.45, 12.5, 3.2, 3.3, -0.35, -BACK + 0.02, { skip: "lr" }); right.ring(L.frame, 11.45, 12.5, FLOOR, 3.22, 0.1, -0.33, -BACK + 0.025); P.rod((p) => p, L.steel, [right.at(12.38, -BACK + 0.09, 1.25), right.at(12.38, -BACK + 0.09, 3.1)], 0.018, { sides: P.phone ? 4 : 8 });
  }
  if (P.light) return;

  // What hangs on the walls.
  downpipe(P, right, 5.58, 0.2); downpipe(P, right, 17.25, 0.6); downpipe(P, left, DEEP - 17.17, 0.6); downpipe(P, left, DEEP - 10.95, 0.3); vent(P, [-0.5, 6.05]); vent(P, [-0.5, 5.2]);
  front.box(L.trim, 6.1, 6.93, 0.03, 0.48, 0, 0.02); front.pane(L.notes, 3.05, 3.2, 5.5, 5.74, P.phone ? 0.016 : 0.012, { part: NOTE.ladder }); front.pane(L.exit, 6.72, 6.95, 3.33, 3.47, -0.135);
  if (P.phone) return;
  for (const u of [6.0, 16.7]) eye(right, u, 7.7, 0.05); for (const u of [16.87, 17.55]) eye(right, u, 3.93); for (const v of [5.4, 10.75]) eye(left, DEEP - v, 3.9); eye(left, DEEP - 16.55, 7.7, 0.05); eye(left, DEEP - 11.4, 7.7, 0.05);
  right.box(L.gray, 16.82, 17.08, 2.73, 2.87, 0, 0.08); right.box(L.plastic, 10.07, 10.23, 7.2, 7.3, 0, 0.1); right.box(L.alarm, 10.08, 10.22, 7.3, 7.47, 0, 0.09); left.box(L.plastic, DEEP - 23.1, DEEP - 22.9, 5.88, 6.1, 0, 0.12); left.boss(L.black, [DEEP - 23, 6.0], [[0.06, 0.12], [0.05, 0.135], [0, 0.135]], { sides: 12 });
}
