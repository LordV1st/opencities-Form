// The Marienhospital in Oelde: the tower with its wards, the base around it, the south wing on Spellerstraße, the eastern block, the open stairs and the low house by the parking lot.
// See oelde-marienhospital-kit.mjs for the grid. Walls run from left to right as someone outside sees them, so on a northern or a western wall `u` counts from the far end.
import { pen } from "./oelde-rathaus-kit.mjs";
import { band, cap, concreteWall, every, H, L, ledge, max, min, pane, rim, SHUT, SIGN, slab } from "./oelde-marienhospital-kit.mjs";

/** The lower and upper edge of the windows in each storey, from the lowest up. */
const LOW = [[92.54, 94.14], [96.05, 97.65], [99.56, 101.12]], HIGH = [[103.1, 104.65], [106.4, 107.95], [109.67, 111.22], [113.0, 114.55]];
/** Where the wall's edges lie: the white sheet metal of the low roofs, and the concrete edges of the tower. */
const EAVES = 102.27, BASE = 95.5, STRIP = 98.95, TOWER = 112.04, CORE = 116.97, EAST = 115.37;
/** How deep the walls go. The ground falls to the north. */
const FOOT = 88.6, DEEP = 86.8;
/** Where one pour of concrete ends and the next begins. */
const JOINTS = [...LOW, ...HIGH].flat();

export function hospital(m, light, phone) {
  const P = pen(m, { phone, light }), F = H, flat = (look, ring, z, o) => P.plate(F, look, ring, z, o), rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const south = (y, x0, x1) => P.wall(F, [x0, y], [x1, y]), north = (y, x0, x1) => P.wall(F, [x1, y], [x0, y]), east = (x, y0, y1) => P.wall(F, [x, y0], [x, y1]), west = (x, y0, y1) => P.wall(F, [x, y1], [x, y0]);
  /** A wall with rows of windows. `rows` holds [u0, u1, [z0, z1], windows] for each row. */
  const facade = (f, z0, z1, rows, { stain, more = [], joints = JOINTS, seed = 1 } = {}) => {
    const lower = rows.flatMap(([, , [low], list]) => list.filter((w) => w[2]?.low).map(([a, b, o]) => [a, b, low - o.low, low]));
    concreteWall(P, f, 0, f.long, z0, z1, { holes: [...rows.map(([a, b, [c, d]]) => [a, b, c, d]), ...lower, ...more], stain, joints: joints.filter((z) => z > z0 && z < z1 - 0.3) });
    rows.forEach(([a, b, [c, d], list, o], i) => band(P, f, a, b, c, d, list, { seed: seed * 10 + i, ...o }));
  };

  southWing(P, F, { facade, south, east, west, flat, rect });
  block(P, F, { facade, south, north, east, flat, rect });
  base(P, F, { facade, south, north, east, west, flat, rect });
  tower(P, F, { facade, south, north, east, west, flat, rect });
  stairs(P, F, { south, north, east, west, flat, rect });
  lowHouse(P, F, { south, north, east, west, flat, rect });
}

// ---- The south wing ----

function southWing(P, F, { facade, south, east, west, flat, rect }) {
  const single = (z, i) => [3.69, 5.68, z, [[3.69, 5.68, { sash: 0, shut: [0.52, 0, 0.6][i] }]]], loggia = [7.23, 12.35, 91.6, 102.02], f = south(0, 0, 13.85);
  facade(f, FOOT, EAVES, [...LOW.map(single), [3.69, 5.68, [90.42, 91.04], [[3.78, 4.62, { sash: 0, shut: 1 }], [4.76, 5.6, { sash: 0, shut: 1 }]]]], { more: [loggia], seed: 2 });
  // The loggia on every floor, with its balcony of brown boards and a red rail.
  const [a, b, low, high] = loggia, back = south(1.5, 0, 13.85), floors = [91.6, 95.12, 98.62];
  if (P.light) back.pane(L.shade, a, b, low, high);
  else {
    back.field(L.wall, a, b, low, high, { step: 2.5 });
    for (const [x, g] of [[a, east(a, 0, 1.5)], [b, west(b, 0, 1.5)]]) g.field(L.wall, 0, 1.5, low, high, { step: 1.8, tint: x === a ? undefined : "#e9e7e2" });
    flat(L.soffit, rect(a, b, 0, 1.5), high, { down: true }); flat(L.tar, rect(a, b, 0, 1.5), low);
    floors.forEach((z, i) => {
      const door = [7.3, 11.85, z + 0.05, z + 2.52];
      back.box(L.brown, door[0], door[1], door[2], door[3], 0, 0.05, { skip: "b" });
      for (const [u0, u1, foot, k] of [[7.38, 7.92, 0.08, 1], [8.02, 8.78, 0.95, 2], [9.95, 11.72, 0.95, 3]]) pane(P, back, u0, u1, z + foot, z + 2.46, { d: 0.14, sash: 0, shut: i === 0 && k === 3 ? 1 : i === 2 && k === 2 ? 0.4 : 0, seed: i * 5 + k });
    });
  }
  for (const z of floors.slice(1)) {
    const front = south(-0.92, 0, 13.85), [x0, x1] = [6.78, 12.52];
    P.block(F, L.soffit, x0 + 0.1, x1 - 0.1, -0.85, 1.5, z - 0.32, z, { under: L.soffit, cap: L.tar });
    for (const [g0, g1] of [[x0, 9.63], [9.66, x1]]) front.box(L.rust, g0, g1, z - 0.42, z + 0.74, -0.04, 0);
    for (const x of [x0, x1 - 0.04]) P.block(F, L.rust, x, x + 0.04, -0.88, 0, z - 0.42, z + 0.74);
    if (!P.light) { P.rod(F, L.rail, [[x0 + 0.02, 0, z + 0.92], [x0 + 0.02, -0.9, z + 0.92], [x1 - 0.02, -0.9, z + 0.92], [x1 - 0.02, 0, z + 0.92]], 0.035, { sides: P.phone ? 4 : 8 }); for (const x of [x0 + 0.06, 9.645, x1 - 0.06]) P.rod(F, L.rail, [[x, -0.87, z + 0.7], [x, -0.87, z + 0.92]], 0.018, { sides: 5 }); }
  }
  redStairs(P, F, { south, east, flat, rect });

  // Toward the courtyard and toward the garden.
  const W = west(0, 0, 44.2), G = (y) => 44.2 - y, eleven = every(G(41.25), 3.48, 1.82, 11);
  facade(W, FOOT, EAVES, [[G(35.7), G(7.4), LOW[0], every(G(35.4), 3.48, 1.82, 8), { shut: SHUT.none }], [G(41.6), G(4.2), LOW[1], eleven], [G(41.6), G(4.2), LOW[2], eleven]], { seed: 3 });
  const E = east(13.85, 0, 38.9), seven = (low) => [...every(5.2, 2.56, 2.0, 6), [21.7, 23.7, low ? { low: 0.76 } : {}]], small = [[29.35, 31.45], [36.15, 38.15]];
  facade(E, FOOT, EAVES, [...LOW.map((z, i) => [5.1, 23.8, z, seven(i), { shut: SHUT.open }]), ...LOW.slice(1).flatMap((z) => small.map(([a0, b0]) => [a0, b0, z, [[a0, b0, { sash: 0 }]]]))], { seed: 4 });
  gallery(P, F, { west, flat, rect });
}

/** The red steel stairs in front of the loggia, with their glass porch and the screen of punched sheet metal. */
function redStairs(P, F, { south, east, flat, rect }) {
  const front = south(-0.5, 0, 14), [x0, x1, top] = [6.78, 9.75, 94.08];
  if (P.light) { P.block(F, L.red, x0, x1, -0.5, 0.1, 91.9, top); south(-1.85, 0, 14).box(L.red, 7.2, 12.55, 90.1, 92.8, -0.05, 0); return; }
  front.box(L.red, x0, x0 + 0.24, 89.9, top, -0.6, 0); front.box(L.red, x1 - 0.12, x1, 91.6, top, -0.12, 0); front.box(L.red, x0, x1, top - 0.14, top, -1.4, 0.03);
  front.pane({ kind: 4, color: "#6f7c80" }, x0 + 0.24, x1 - 0.12, 92.05, top - 0.14, -0.06); flat(L.red, rect(x0, x1, -0.5, 1.4), top + 0.01);
  const steps = 9, z = 90.12, up = (91.6 - z) / steps, run = 0.28, from = 7.35;
  front.solid(L.red, [[x0 + 0.24, 90.0], [from + 0.5, 90.0], [x1, 91.35], [x1, 92.05], [x0 + 0.24, 92.05]], -0.05, 0);
  for (let i = 0; i < steps; i++) { const x = from + i * run, h = z + (i + 1) * up; P.block(F, L.shade, x, x + run + 0.03, -1.8, -0.5, h - 0.035, h, { under: L.shade }); }
  P.block(F, L.red, from + steps * run, 12.5, -1.8, 0, 91.5, 91.6, { under: L.shade, cap: L.tar });
  const screen = south(-1.85, 0, 14), posts = [7.2, 8.88, 10.5, 12.05, 12.55];
  posts.forEach((x) => P.block(F, L.red, x - 0.03, x + 0.03, -1.9, -1.84, 89.8, 92.8));
  for (const h of [90.18, 92.74]) screen.box(L.red, 7.2, 12.55, h, h + 0.06, -0.03, 0.03);
  // Two sheets with a slightly different color, or the holes would cancel out from one side.
  screen.pane(L.holes, 7.2, 12.55, 90.2, 92.76, 0.012); P.wall(F, [12.55, -1.85], [7.2, -1.85]).pane(L.holes, 0, 5.35, 90.2, 92.76, 0.012, { tint: "#e8e0de" });
  const side = east(12.55, -1.85, 0); side.pane(L.holes, 0, 1.85, 90.2, 92.76, 0.012); P.wall(F, [12.55, 0], [12.55, -1.85]).pane(L.holes, 0, 1.85, 90.2, 92.76, 0.012, { tint: "#e8e0de" });
}

/** The way along the courtyard: a raised terrace, posts of dark steel and a flat roof with a white edge. */
function gallery(P, F, { west, flat, rect }) {
  const [y0, y1, x] = [7.4, 35.75, -2.35], g = west(x, y0, y1), long = y1 - y0;
  P.block(F, L.wall, x, 0, y0, y1, 89, 91.6, { cap: L.tar }); g.box(L.white, 0, long, 91.32, 92.02, -0.12, 0.04); g.box(L.white, 0, long, 95.0, 95.74, -0.3, 0.02);
  P.block(F, L.white, x, 0, y1, y1 + 0.02, 95.0, 95.74); flat(L.tar, rect(x + 0.1, 0, y0, y1), 95.6); flat(L.soffit, rect(x, 0, y0, y1), 95.02, { down: true });
  if (P.light) return;
  for (let u = 0.12; u < long; u += 3.36) { g.box(L.shade, u - 0.07, u + 0.07, 92.0, 95.0, -0.16, -0.02, { skip: "tb" }); g.box(L.red, u - 0.05, u + 0.05, 95.0, 96.05, 0.02, 0.1); }
  if (P.phone) return;
  P.rod(F, L.red, [[x - 0.06, y0 + 0.1, 96.0], [x - 0.06, y1 - 0.1, 96.0]], 0.022, { sides: 5 }); for (const h of [92.35, 92.65, 92.9]) P.rod(F, L.shade, [[x + 0.05, y0 + 0.1, h], [x + 0.05, y1 - 0.1, h]], 0.018, { sides: 5 });
}

// ---- The eastern block and its lower end ----

function block(P, F, { facade, south, north, east, flat, rect }) {
  const S = south(38.9, 13.85, 42.2), G = (x) => x - 13.85, long = [[14.75, 16.7], [18.1, 20.0], [21.45, 23.35], [24.8, 26.8], [28.1, 29.95], [31.25, 32.95], [34.15, 36.0], [37.8, 39.6], [40.2, 41.6]].map(([a, b]) => [G(a), G(b)]), upper = [[16.35, 18.25], [19.8, 21.7]].map(([a, b]) => [G(a), G(b)]);
  const louvres = [G(28), G(32.15), 99.95, 101.5];
  // Below the higher part the wall runs on under the lower roof, so the front is drawn in two pieces.
  const low = P.wall(F, [13.85, 38.9], [42.2, 38.9]), high = south(38.9, 13.85, 37.2);
  facade(low, FOOT, STRIP, [[G(20.6), G(42.0), LOW[0], long.slice(2)], [G(14.6), G(42.0), LOW[1], long]], { seed: 5, more: [[0.3, 3.8, 91.6, 94.3]] });
  facade(high, STRIP, EAVES, [[G(14.7), G(23.1), LOW[2], upper]], { seed: 6, more: [louvres] });
  high.reveal(L.soffit, ...louvres, 0, 0.35); high.pane(L.shade, ...louvres, -0.35);
  if (!P.light) for (let i = 0; i <= 13; i++) { const u = louvres[0] + 0.1 + i * 0.305; high.box(L.white, u - 0.065, u + 0.065, louvres[2], louvres[3], -0.25, -0.02, { skip: "tb" }); }
  const end = east(37.2, 38.9, 54.4), window = [0.6, 1.9, [99.95, 100.95], [[0.6, 1.9, { sash: 0 }]]];
  facade(end, STRIP, EAVES, [window], { seed: 7 });
  const strip = east(42.2, 38.9, 55.4); facade(strip, FOOT, STRIP, LOW.slice(0, 2).map((z) => [1.2, 15.4, z, every(1.7, 3.4, 1.9, 4)]), { seed: 8 });
  facade(north(54.4, 13.7, 37.2), 95.6, EAVES, LOW.slice(1).map((z) => [2, 21.6, z, every(2.6, 3.4, 1.9, 6)]), { seed: 9 });
  facade(north(55.4, 37.2, 42.2), 95.6, STRIP, [], {});

  // One roof covers the block and the south wing. Its edge runs around both.
  const z = 103.02, wing = [[0, 44.2], [0, 0], [13.85, 0], [13.85, 38.9], [37.2, 38.9], [37.2, 54.4], [13.7, 54.4]];
  cap(P, F, wing, EAVES, { rise: 1.05, inset: 0.98, roof: z, seed: 2 }); flat(L.gravel, [[1, 44.2], [1, 1], [12.8, 1], [12.8, 39.9], [36.1, 39.9], [36.1, 53.3], [13.7, 53.3], [13.7, 44.2]], z, { step: 5 });
  cap(P, F, [[37.2, 38.9], [42.2, 38.9], [42.2, 55.4], [37.2, 55.4]], STRIP, { rise: 0.9, inset: 0.98, roof: 99.5, seed: 3 }); flat(L.gravel, rect(37.2, 41.1, 39.9, 54.3), 99.5, { step: 5 });
  if (P.light) return;
  for (const [x, y] of [[20.6, 48.5], [24.4, 48.8], [19.8, 45], [29.2, 45.2], [20.2, 43], [29.8, 50.2], [6.2, 12], [6.4, 24], [7.6, 33]]) P.turned(F, L.steel, [x, y], [[0.16, z], [0.16, z + 0.35], [0.24, z + 0.38], [0.2, z + 0.46], [0, z + 0.5]], { sides: P.phone ? 6 : 12 });
  entrance(P, F, { south, east, flat });
}

/** The main entrance in the corner between the two wings, under its dark roof whose edges lean outward. */
function entrance(P, F, { south, east, flat }) {
  const top = [[13.85, 29.2], [17.75, 29.2], [20.0, 32.2], [20.0, 36.2], [18.2, 38.9]], foot = [[13.85, 30.15], [17.3, 30.15], [19.1, 32.55], [19.1, 35.95], [17.2, 38.9]], [z0, z1] = [94.4, 95.38];
  top.slice(1).forEach((q, i) => { const p = top[i]; P.quad({ kind: 4, color: "#3a3c40" }, [[...foot[i], z0], [...foot[i + 1], z0], [...q, z1], [...p, z1]].map((v) => F(v))); });
  ledge(P, F, { kind: 4, color: "#54575b" }, top, [[0, z1], [0.02, z1], [0.02, z1 + 0.05], [-0.75, z1 + 0.05], [-0.75, z1 - 0.12]]);
  flat(L.shade, [...foot, [13.85, 38.9]], z0, { down: true }); flat(L.sedum, [...top, [13.85, 38.9]], z1 - 0.1);
  if (P.light) return;
  // Glass doors below it. No photo shows them close up.
  const a = east(13.87, 31, 38.9), b = south(38.88, 13.85, 17.65);
  for (const [f, posts] of [[a, [0, 1.6, 3.2, 4.8, 6.4, 7.9]], [b, [0, 1.0, 1.95, 2.9, 3.78]]]) {
    f.pane(L.shade, posts[0], posts.at(-1), 91.6, 94.4, 0.01);
    posts.slice(1).forEach((q, i) => pane(P, f, posts[i], q, 91.62, 94.36, { d: 0.12, sash: 0, seed: i + 3 }));
    f.box(L.frame, posts[0], posts.at(-1), 93.72, 93.82, 0.02, 0.13);
  }
  for (const [x, y] of [[18.2, 33.2], [16.6, 36.6]]) P.turned(F, L.lamp, [x, y], [[0, z0 - 0.02], [0.14, z0 - 0.018], [0.14, z0]], { sides: 12, soft: false });
}

// ---- The base around the tower ----

function base(P, F, { facade, south, north, east, west, flat, rect }) {
  const ring = [[-6.5, 36.3], [-6.5, 44.2]], outer = [[42.2, 55.4], [42.2, 59.9], [38.35, 59.9], [38.35, 92.65], [-23.7, 90.3], [-23.7, 36.3], [-6.5, 36.3], [-6.5, 44.2]], z = 96.1;
  const S = south(36.3, -23.7, -6.5), G = (x) => x + 23.7;
  facade(S, FOOT, BASE, [[G(-15.95), G(-11.35), [92.72, 94.28], [[G(-15.95), G(-14.0), { sash: 0, shut: 0 }], [G(-13.3), G(-11.35), { sash: 0, shut: 0 }]]], [G(-21.3), G(-11.35), [90.35, 91.25], every(G(-20.2), 2.4, 1.5, 4), { shut: SHUT.none }]], { joints: [92.72, 94.28], seed: 11 });
  facade(east(-6.5, 36.3, 44.2), FOOT, BASE, [], {}); if (!P.plain) S.box(L.sheet, G(-8.0), G(-7.35), 91.3, 91.72, 0, 0.03);
  // The western front, with the windows of the tower above it carried on below.
  const W = west(-23.7, 36.3, 90.3), Y = (y) => 90.3 - y, wards = WARDS.map((y) => [Y(y), Y(y) + 2.45]);
  facade(W, DEEP, BASE, [[Y(88.1), Y(44.4), [92.75, 94.32], wards, { shut: SHUT.wards }], [Y(88.1), Y(68), [89.95, 91.12], wards.slice(0, 5), { shut: SHUT.open }], [Y(66.6), Y(44.4), [89.95, 91.12], wards.slice(6), { shut: SHUT.none }]], { joints: [92.75, 94.32], seed: 12 });
  const N = P.wall(F, [38.35, 92.65], [-23.7, 90.3]), E = east(38.35, 59.9, 92.65);
  facade(N, DEEP, BASE, [[1, 57, [93.0, 94.62], every(1.6, 1.9, 1.35, 29), { shut: SHUT.none }], [1.6, 11, [90.3, 91.3], every(2, 1.9, 1.35, 5), { shut: SHUT.none }]], { joints: [93], more: [[12.4, 25.6, 88.2, 91.3]], seed: 13 });
  // The gate for deliveries, in the shade below the northern front.
  N.reveal(L.soffit, 12.4, 25.6, 88.2, 91.3, 0, 0.6); N.pane(L.shade, 12.4, 25.6, 88.2, 91.3, -0.6);
  if (!P.light) for (let i = 0; i < 4; i++) N.box({ kind: 5, color: "#8d9193" }, 12.7 + i * 3.25, 15.4 + i * 3.25, 88.2, 91.0, -0.58, -0.5, { skip: "b" });
  facade(E, FOOT, BASE, LOW.slice(0, 1).map(([a, b]) => [2, 31, [a, b], every(2.6, 3.4, 1.9, 8)]), { joints: [], seed: 14 }); facade(P.wall(F, [42.2, 59.9], [38.35, 59.9]), FOOT, BASE, [], {}); facade(east(42.2, 55.4, 59.9), FOOT, BASE, [], {});
  cap(P, F, outer, BASE, { rise: 0.98, inset: 1.05, roof: z, seed: 4 }); void ring;
  flat(L.gravel, [[41.1, 55.4], [41.1, 58.8], [37.25, 58.8], [37.25, 91.55], [-22.6, 89.25], [-22.6, 37.4], [-7.6, 37.4], [-7.6, 44.2], [11.6, 44.2], [11.6, 54.4], [37.2, 54.4], [37.2, 55.4]], z, { step: 6 });
  outsideStairs(P, F, { west }); roofPlant(P, F, { south, north, east, west, flat, rect }, z);
}
/** The northern edge of the windows of the wards, from north to south. */
const WARDS = [88.08, 84.35, 80.62, 76.88, 73.14, 69.4, 65.66, 61.9, 57.93, 54.17, 50.4, 46.64];

/** The white outside stairs on the western front and in the north, which lead to the upper floor of the base. */
function outsideStairs(P, F, { west }) {
  const [x, wide] = [-25.55, 1.85], z = 91.55, foot = 90.05;
  /** One flight with a landing: `at` turns (how far out, how far along) into the grid. */
  const flight = (at, along, from, to, end, low) => {
    const path = [[0, along], [0, from], [0, to, low - z], [0, end, low - z]].map(([o, a, lift]) => [...at(o, a), lift ?? 0]), profile = [[0, z - 0.35], [0, z + 0.42], [-0.05, z + 0.45], [0, z + 0.49], [0, z + 1.02], [-0.08, z + 1.12], [-0.18, z + 1.12], [-0.18, z - 0.35]];
    ledge(P, F, L.white, path, P.plain ? [[0, z - 0.35], [0, z + 1.12], [-0.18, z + 1.12], [-0.18, z - 0.35]] : profile, { ends: true });
  };
  // On the western front: the landing in the north, and the steps down to the south.
  flight((o, a) => [x + o, a], 61.9, 56.0, 50.9, 50.1, foot);
  P.block(F, L.white, x, -23.7, 61.72, 61.9, z - 0.35, z + 1.12); P.block(F, L.white, x + 0.1, -23.7, 56, 61.8, z - 0.35, z, { under: L.soffit, cap: L.tar });
  if (P.light) return;
  const steps = 9; for (let i = 0; i < steps; i++) { const y = 56 - i * 0.57, h = z - (i * (z - foot)) / steps; P.block(F, L.wall, x + 0.18, x + wide, y - 0.57, y, h - 0.4, h - 0.17); }
  P.quad(L.soffit, [[x + 0.1, 56, z - 0.35], [x + 0.1, 50.9, foot - 0.35], [x + wide, 50.9, foot - 0.35], [x + wide, 56, z - 0.35]].map((v) => F(v)));
}

/** What stands on the northeastern roof: the plant room, the open court beside the tower, and four rows of coolers with their fans. */
function roofPlant(P, F, { south, north, east, west, flat, rect }, z) {
  const solid = ([x0, x1, y0, y1], top, rise = 0.35) => { P.block(F, L.wall, x0, x1, y0, y1, z, top, { cap: null }); cap(P, F, rect(x0, x1, y0, y1), top, { rise, inset: 0.45, roof: top + 0.1, closed: true }); flat(L.gravel, rect(x0 + 0.5, x1 - 0.5, y0 + 0.5, y1 - 0.5), top + 0.1); };
  solid([20.2, 26.6, 71.1, 87.1], 98.9); solid([15.6, 20.6, 84.6, 86.6], 97.4, 0.25);
  // The court is open down to the ground floor. Seen from above, a dark floor and its white edge are enough.
  flat(L.shade, rect(11.6, 16.4, 70.4, 84.6), z + 0.02); ledge(P, F, L.cap, [[11.6, 69.7], [17.1, 69.7], [17.1, 85.2], [11.6, 85.2]], [[0, z], [0, z + 0.55], [-0.7, z + 0.6], [-0.7, z]]);
  for (const y of [66, 71.25, 76.2, 81.6]) {
    const [x0, x1, y1] = [27.2, 34.1, y + 2.65];
    P.block(F, L.plastic, x0, x1, y, y1, z + 0.7, z + 2.0, { under: L.shade });
    if (P.light) continue;
    for (const x of [x0 + 0.1, (x0 + x1) / 2, x1 - 0.1]) for (const q of [y + 0.1, y1 - 0.1]) P.rod(F, L.steel, [[x, q, z], [x, q, z + 0.7]], 0.04, { sides: 4, ends: false });
    for (const [f, long] of [[south(y - 0.01, x0, x1), 1], [north(y1 + 0.01, x0, x1), 1]]) if (long) f.pane({ kind: 7, color: "#8b8f8e" }, 0.12, x1 - x0 - 0.12, z + 0.85, z + 1.85, 0.012);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const at = [x0 + 0.88 + i * 1.7, y + 0.72 + j * 1.18]; P.turned(F, L.shade, at, [[0.5, z + 2.0], [0.5, z + 2.12], [0.42, z + 2.12], [0.4, z + 2.03], [0, z + 2.03]], { sides: P.phone ? 8 : 18 }); if (!P.phone) P.turned(F, L.steel, at, [[0.13, z + 2.03], [0.1, z + 2.09], [0, z + 2.1]], { sides: 10 }); }
  }
  if (P.light) return;
  for (const [k, x] of [[0, 31.4], [0.55, 32.7]]) P.rod(F, L.plastic, [[x, 87.3, z + 0.1], [x, 87.3, z + 0.75], [x, 90.6 - k, z + 0.75], [37.3, 90.6 - k, z + 0.75], [37.3, 90.6 - k, z]], 0.12, { sides: P.phone ? 5 : 10 });
}

// ---- The tower ----

function tower(P, F, { facade, south, north, east, west, flat, rect }) {
  const z0 = 95.9, rows = [LOW[1], LOW[2], ...HIGH.slice(0, 3)], W = west(-17.9, 43.2, 88.9), Y = (y) => 88.9 - y, stain = 1.75;
  facade(W, z0, TOWER, rows.map((z) => [Y(88.1), Y(44.15), z, WARDS.map((y) => [Y(y), Y(y) + 2.45]), { shut: SHUT.wards }]), { stain, seed: 21 });
  const N = north(88.9, -17.9, 11.6), X = (x) => 11.6 - x;
  facade(N, z0, TOWER, rows.slice(1).map((z) => [X(3.3), X(-9.35), z, every(X(2.05), 3.77, 2.5, 3), { shut: SHUT.none }]), { stain, seed: 22 });
  N.pane(L.word, X(3.95), X(-9.6), 96.98, 98.25, 0.09, { part: [0, 0, 1, 1] });
  facade(south(43.2, -17.9, -11.85), z0, TOWER, [], { stain }); facade(east(-11.85, 43.2, 44.2), z0, TOWER, [], {});

  // The southern front of the higher part. Its upper edge falls toward the east.
  const S = south(44.2, -11.85, 13.7), G = (x) => x + 11.85, left = [G(-6.18), G(-4.11)], right = [G(4.29), G(6.38)], corner = [[107.1, 107.95], [110.4, 111.25], [113.75, 114.57]], up = [0.6, 3.9];
  const column = ([a, b], z, i = 0) => [a, b, z, [[a, b, { sash: 0.5, shut: a === left[0] ? 0.48 + ((i * 5) % 4) * 0.07 : 0 }]]], louvre = [G(-7.3), G(-2.95), 115.6, 116.75];
  const holes = [...LOW.slice(1), ...HIGH.slice(0, 3), [113.58, 114.5]].map((z, i) => column(left, z, i)), eastern = [HIGH[0], [106.75, 107.9], ...HIGH.slice(2)].map((z) => column(right, z)), edge = [[103.8, 104.65], ...corner].map((z) => [G(12.72), G(13.7), z, [[G(12.72), G(13.7), { sash: 0, shut: 0 }]]]);
  facade(S, FOOT, 113.4, [column(left, [90.4, 91.08]), column(left, [92.6, 94.2]), ...holes.slice(0, -1), ...eastern.slice(0, 3), ...edge.slice(0, 3)], { seed: 23 });
  // Above that, the wall is cut to its sloping edge.
  const top = [[G(-7.3), CORE], [G(up[0]), CORE], [G(up[1]), EAST], [G(13.7), EAST]], cutAt = (u) => (u < top[1][0] ? CORE : u > top[2][0] ? EAST : CORE + ((EAST - CORE) * (u - top[1][0])) / (top[2][0] - top[1][0]));
  const above = [holes.at(-1), eastern.at(-1), edge.at(-1)], us = [G(-7.3), ...left, louvre[1], G(up[0]), G(2.2), G(up[1]), ...right, G(9.5), G(12.72), G(13.7)].sort((a, b) => a - b);
  // The rain has darkened the upper two meters, along the slope too.
  const wet = P.light ? 0 : 1.9, streaked = { ...L.stained, size: [4, wet] };
  us.slice(1).forEach((b, i) => {
    const a = us[i], open = [...above.map(([p, q, [c, d]]) => [p, q, c, d]), louvre].filter((h) => h[0] < b - 0.01 && h[1] > a + 0.01).sort((p, q) => p[2] - q[2]), [ha, hb] = [cutAt(a), cutAt(b)], n = P.plain ? 1 : max(1, Math.round((b - a) / 1.9));
    const piece = (look, za, zb, ya, yb) => { for (let k = 0; k < n; k++) { const at = (t, p, q) => [a + (b - a) * t, p + (q - p) * t], [t0, t1] = [k / n, (k + 1) / n], c = [at(t0, za, zb), at(t1, za, zb), at(t1, ya, yb), at(t0, ya, yb)]; P.quad(look, c.map(([u, z]) => S.at(u, 0, z)), { uv: c.map(([u, z]) => (look === streaked ? [u / 4, min(0.998, max(0.002, (cutAt(u) - z) / wet))] : [u / 2 + 40, 40 - z / 2])) }); } };
    let from = 113.4;
    for (const [, , low, high] of [...open, [0, 0, null, null]]) {
      const [ta, tb] = low === null ? [ha, hb] : [low, low], [da, db] = [min(ta, max(from, ha - wet)), min(tb, max(from, hb - wet))];
      if (max(da, db) > from + 0.01) piece(L.wall, from, from, da, db);
      if (ta - da > 0.01 || tb - db > 0.01) piece(streaked, da, db, ta, tb);
      from = high;
    }
  });
  above.forEach(([a, b, [c, d], list], i) => band(P, S, a, b, c, d, list, { seed: 60 + i }));
  S.reveal(L.soffit, ...louvre, 0, 0.3); S.pane(L.shade, ...louvre, -0.3); if (!P.light) for (let z = louvre[2] + 0.1; z < louvre[3]; z += 0.16) S.box(L.dark, louvre[0], louvre[1], z, z + 0.05, -0.24, -0.04, { skip: "lr" });

  // The sides of the higher part, above the roof of the wards and above the eastern block.
  facade(west(-7.3, 44.2, 78.3), 111.6, CORE, [], { stain: 1.9, more: [[31.8, 34.1, 115.6, 116.75]] }); west(-7.3, 44.2, 78.3).pane(L.shade, 31.8, 34.1, 115.6, 116.75, -0.2); facade(north(78.3, -7.3, 11.6), 111.6, CORE, [], { stain: 1.9 });
  const E1 = east(13.7, 44.2, 54.4), E2 = east(11.6, 54.4, 78.3), E3 = east(11.6, 78.3, 88.9), V = (y) => y - 54.4;
  facade(E1, 102.2, EAST, [[103.8, 104.65], ...corner].map((z) => [0, 1.75, z, [[0, 1.75, { sash: 0, shut: 0 }]]]), { stain: 1.5, seed: 24 });
  facade(north(54.4, 11.6, 13.7), 95.6, EAST, [], { stain: 1.5 });
  const small = [V(59.0), V(60.8)], bays = [[V(63.0), V(70.7)], [V(72.0), V(77.6)]];
  facade(E2, 95.9, CORE, [...LOW.slice(1), ...HIGH].flatMap((z, i) => [...(i > 1 ? [[...small, z, [[...small, { sash: 0 }]]]] : []), ...bays.map(([a, b], k) => [a, b, z, k ? [[a + 0.3, a + 2.6], [a + 3.0, b - 0.3]] : [[a + 0.3, a + 2.5], [a + 2.8, a + 5.0], [a + 5.3, b - 0.3]]])]), { more: bays.map(([a, b]) => [a, b, 115.75, 116.8]), seed: 25 });
  for (const [a, b] of bays) { E2.reveal(L.soffit, a, b, 115.75, 116.8, 0, 0.3); E2.pane(L.shade, a, b, 115.75, 116.8, -0.3); }
  facade(E3, 95.9, TOWER, rows.map((z) => [1.4, 9.2, z, every(1.8, 3.77, 2.45, 2)]), { stain, seed: 26 });

  // The roofs, with their edges of concrete.
  rim(P, F, [[11.6, 78.3], [11.6, 88.9], [-17.9, 88.9], [-17.9, 43.2], [-11.85, 43.2], [-11.85, 44.2]], TOWER, { roof: 111.7 });
  flat(L.gravel, [[11, 78.3], [11, 88.1], [-17.1, 88.1], [-17.1, 44], [-7.3, 44], [-7.3, 78.3]], 111.7, { step: 6 });
  const slope = (x) => (x < up[0] ? 0 : x > up[1] ? EAST - CORE : ((EAST - CORE) * (x - up[0])) / (up[1] - up[0]));
  rim(P, F, [[-7.3, 44.2], [up[0], 44.2], [up[1], 44.2, EAST - CORE], [13.7, 44.2, EAST - CORE], [13.7, 54.4, EAST - CORE], [11.6, 54.4, EAST - CORE], [11.6, 54.5], [11.6, 78.3], [-7.3, 78.3]], CORE, { rise: 0.6, inset: 0.6, roof: 116.5, closed: true });
  flat(L.gravel, rect(-6.4, 10.7, 54, 77.4), 116.5, { step: 6 }); flat(L.sedum, rect(-6.4, 0.3, 45.1, 54), 116.52, { step: 6, tint: "#c3cfae" }); P.plate(F, L.sheet, rect(0.3, 3.95, 45, 53.4), (x) => 116.55 + slope(x)); flat(L.sedum, rect(3.95, 12.9, 45, 54), 114.98, { step: 6 });
  const hut = [0.1, 9.6, 53.4, 58.4]; P.block(F, L.wall, ...hut, 114.9, 118.5, { cap: null }); rim(P, F, rect(...hut), 118.5, { rise: 0.35, inset: 0.35, roof: 118.6, closed: true }); flat(L.gravel, rect(0.7, 9, 54, 57.8), 118.6);
  if (P.light) return balconies(P, F, { south, east, west, flat, rect });
  P.block(F, L.wall, -6.6, 0.1, 53.8, 54.1, 116.5, 117.1); P.block(F, L.wall, 9.6, 12.9, 49.4, 49.7, 114.9, 115.7); P.block(F, L.plastic, 10.7, 12.2, 46.2, 47.9, 114.9, 115.35); P.block(F, L.plastic, -1.6, -0.1, 69.7, 71.4, 116.5, 116.95);
  P.rod(F, L.plastic, [[-3.1, 65.8, 116.9], [-3.1, 68.6, 116.9]], 0.4, { sides: P.phone ? 6 : 14 }); P.rod(F, L.steel, [[-3.1, 68.6, 116.9], [-3.1, 73.6, 116.9]], 0.14, { sides: 6 });
  masts(P, F); balconies(P, F, { south, east, west, flat, rect });
}

/** The platform with the masts of the mobile networks: a dark box that widens upward, with a dish on its western side and slim antennas all around its rail. */
function masts(P, F) {
  const [x0, x1, y0, y1] = [-5.4, -1.8, 73.9, 77.9], ring = (o) => [[x0 + o, y0 + o], [x1 - o, y0 + o], [x1 - o, y1 - o], [x0 + o, y1 - o]], [low, high] = [ring(0.55), ring(0)], dark = { kind: 7, color: "#2d2a29" }, sides = P.phone ? 5 : 8;
  low.forEach((p, i) => { const j = (i + 1) % 4; P.quad(dark, [[...p, 116.5], [...low[j], 116.5], [...high[j], 120.2], [...high[i], 120.2]].map((v) => F(v))); });
  P.block(F, { kind: 4, color: "#77746d" }, x0, x1, y0, y1, 120.2, 120.95, { cap: L.tar });
  P.turned(F, L.steel, [x0 + 0.35, 75.6], [[0, 118.9], [0.1, 118.9], [0.1, 119.6], [0, 119.6]], { sides });
  P.wall(F, [x0, y1], [x0, y0]).boss(L.plastic, [y1 - 75.6, 119.3], [[0.36, 0.02], [0.33, 0.1], [0, 0.12]], { sides: P.phone ? 10 : 20 });
  const mast = (x, y, foot, top, look = dark, r = 0.1) => { P.rod(F, L.steel, [[x, y, foot - 0.5], [x, y, top - 0.15]], 0.035, { sides: 5 }); P.block(F, look, x - r, x + r, y - 0.13, y + 0.13, foot, top, { under: look }); };
  for (const [x, y, foot, top, look] of [[-5.5, 78.15, 117.6, 121.2], [-5.6, 77.6, 119.9, 122.9], [-5.55, 76.5, 120, 122.4], [-5.65, 75.7, 120.2, 123.1, { kind: 4, color: "#c9b3a6" }], [-5.55, 74.6, 119.9, 123.0], [-5.4, 73.6, 117.9, 121.2], [-3.6, 73.7, 120, 122.8], [-1.7, 74.2, 120, 122.9], [-1.65, 77.4, 120, 122.8], [-3.5, 78.05, 120, 122.6]]) mast(x, y, foot, top, look);
  for (const [x, y] of [[-5.3, 77.3], [-5.3, 74.2]]) P.rod(F, L.steel, [[x, y, 120.9], [x, y, 124.7]], [0.04, 0.015], { sides: 5 });
  if (!P.phone) for (const [x, y, z] of [[-4.8, 76.9, 121.2], [-4.6, 75.1, 121.7], [-2.6, 76.2, 121.1]]) { P.rod(F, L.steel, [[x, y, 120.9], [x, y, z + 0.5]], 0.04, { sides: 5 }); P.turned(F, L.plastic, [x, y], [[0, z - 0.25], [0.19, z - 0.22], [0.19, z + 0.22], [0, z + 0.25]], { sides: 10 }); }
}

/** The balconies on the southern front, one above the other, with their white parapets in two rows and the roof of concrete. */
function balconies(P, F, { south, east, west, flat, rect }) {
  const [x0, x1, y, mid] = [-11.85, -6.25, 40.72, -9.3], path = [[x0, 44.2], [x0, y], [x1, y], [x1, 44.2]], front = south(y, x0, x1), long = x1 - x0, sides = [west(x0, y, 43.2), east(x1, y, 44.2)], inner = rect(x0 + 0.1, x1 - 0.1, y + 0.1, 44.2);
  // The house comes forward behind the left half, and the doors lie in the shade behind the right one.
  south(43.2, x0, mid).field(L.wall, 0, mid - x0, 95.9, 111, { step: 3 }); east(mid, 43.2, 44.2).field(L.wall, 0, 1, 95.9, 111, { step: 3 });
  for (const g of [99.07, 102.5, 105.65, 108.87]) {
    ledge(P, F, L.white, path, P.plain ? [[-0.7, g - 1.42], [0, g - 0.82], [0, g - 0.04], [-0.14, g - 0.04]] : [[-0.95, g - 1.34], [-0.95, g - 1.42], [-0.7, g - 1.42], [0, g - 0.82], [0, g - 0.44], [-0.018, g - 0.43], [-0.018, g - 0.405], [0, g - 0.395], [0, g - 0.04], [-0.14, g - 0.04], [-0.14, g - 0.3]]);
    flat(L.soffit, inner, g - 1.34, { down: true }); flat(L.tar, inner, g - 0.3);
    for (const [f, l] of [[front, long], ...sides.map((s) => [s, s.long])]) {
      const parts = f === front ? [[0, l / 2 - 0.035], [l / 2 + 0.035, l]] : [[0, l]];
      if (P.light) { f.box(L.white, 0, l, g + 0.04, g + 0.76, -0.12, 0); continue; }
      f.box(L.shade, 0.02, l - 0.02, g - 0.04, g + 0.04, -0.12, -0.05, { skip: "tb" });
      for (const [a, b] of parts) { slab(P, f, a, b, g + 0.04, g + 0.76, { thick: 0.12, cut: 0.1 }); if (f === front) f.pane(L.orange, a + 0.4, b - 0.38, g - 0.032, g + 0.032, -0.02); }
    }
    if (!P.light) { const back = south(44.18, mid, x1); back.pane(L.shade, 0, x1 - mid, g - 0.3, g + 2.0, 0.01); pane(P, back, 0.15, 2.6, g - 0.25, g + 1.95, { d: 0.12, seed: round7(g), shut: 0 }); }
  }
  const z = 110.92;
  ledge(P, F, { ...L.stained, size: [4, 2.6], flat: "#a19d96" }, path, [[0, z], [0, z + 0.92], [-0.85, z + 1.42], [-1.05, z + 1.42], [-1.05, z + 1.2]]); flat(L.gravel, rect(x0 + 0.9, x1 - 0.9, y + 0.9, 44.2), z + 1.2); flat(L.soffit, rect(x0, x1, y, 44.2), z + 0.02, { down: true });
}
const round7 = (z) => Math.round(z * 7) % 97;

// ---- The open stairs beside the south wing ----

function stairs(P, F, { south, north, east, west, flat, rect }) {
  const [x0, x1, y0, land] = [-7.2, -0.06, 0.3, 91.95], f = south(y0, x0, x1), concrete = { ...L.stained, size: [4, 5.6], color: "#fbf9f4", flat: "#c9c6bf" };
  // The hall behind the landing, with a flat roof and a small house for the lift on it.
  const hall = south(2.8, -5.0, 0), door = [0.5, 2.2, land, 93.95], glass = [2.72, 4.95, land, 94.3];
  hall.field(L.white, 0, 5, 89, 95.6, { holes: [door, glass], step: 2.4 }); west(-5, 2.8, 7.3).field(L.white, 0, 4.5, 89, 95.9, { step: 2.4 }); north(7.3, -5, 0).field(L.white, 0, 5, 89, 95.9, { step: 2.4 });
  flat(L.gravel, rect(-6.2, -0.05, 1.4, 7.25), 95.82, { step: 4 }); ledge(P, F, L.cap, [[0, 7.3], [-5, 7.3], [-5, 2.8]], [[0, 95.6], [0, 95.95], [-0.25, 95.95], [-0.25, 95.8]]);
  P.block(F, L.white, -4.95, -2.3, 3.75, 6.4, 95.7, 97.05, { cap: null }); ledge(P, F, L.white, rect(-4.95, -2.3, 3.75, 6.4), [[0, 97.05], [-0.32, 97.42], [-0.45, 97.42], [-0.45, 97.2]], { closed: true }); flat(L.tar, rect(-4.6, -2.65, 4.1, 6.05), 97.2);

  // The roof over the landing and the steps: rough concrete that leans inward and goes down with the stairs.
  const fall = -1.6, path = [[x0, 8.1, fall], [x0, 5.55, fall], [x0, 2.5], [x0, y0], [x1, y0]], roof = [[-0.55, 94.5], [0, 94.5], [0, 95.18], [-0.95, 95.98], [-1.2, 95.98], [-1.2, 95.8]];
  ledge(P, F, concrete, path, roof, { ends: true });
  const drop = (_, y) => (y < 2.5 ? 0 : y > 5.55 ? fall : (fall * (y - 2.5)) / 3.05);
  for (const [a, b] of [[2.5, 5.55], [5.55, 8.1]]) { P.plate(F, L.tar, rect(x0 + 1.1, -5.0, a, b), (x, y) => 95.86 + drop(x, y)); P.plate(F, L.white, rect(x0 + 0.4, -5.0, a, b), (x, y) => 94.5 + drop(x, y), { down: true }); }
  flat(L.white, rect(x0 + 0.4, x1, y0 + 0.4, 2.8), 94.56, { down: true }); P.block(F, concrete, x0, -5, 8.05, 8.1, 92.9, 93.58);

  // The landing with its parapet in two rows.
  P.block(F, L.white, x0 + 0.1, 0, y0 + 0.75, 2.8, 91.15, land, { under: L.soffit, cap: L.tar }); P.quad(L.white, [[x0, y0 + 0.75, 91.15], [x1, y0 + 0.75, 91.15], [x1, y0, 91.57], [x0, y0, 91.57]].map((v) => F(v)));
  f.box(L.white, 0, f.long, 91.57, 92.12, -0.2, 0);
  if (P.light) f.box(L.white, 0, f.long, 92.15, 92.78, -0.2, 0);
  else { f.box(L.shade, 0.05, f.long - 0.05, 92.1, 92.2, -0.16, -0.05, { skip: "tb" }); for (const [a, b] of [[0, 2.08], [2.15, 4.6], [4.67, f.long]]) slab(P, f, a, b, 92.18, 92.8, { cut: 0.17, thick: 0.2 }); for (const u of [0.2, 2.1, 4.62, f.long - 0.12]) f.box(L.shade, u - 0.2, u + 0.2, 92.1, 92.18, -0.1, 0.004, { skip: "" }); f.pane(L.signs, 0.12, 0.56, 91.66, 92.08, 0.02, { part: SIGN.notice }); }

  // The steps down to the square, between two parapets that follow them.
  const low = 90.1, down = low - land + 0.02, line = [[x0, 7.9, down], [x0, 6.05, down], [x0, 2.2], [x0, y0 + 0.2]], parapet = P.plain ? [[0, 91.3], [0, 92.8], [-0.2, 92.8], [-0.2, 91.3]] : [[0, 91.3], [0, 92.11], [-0.05, 92.13], [-0.05, 92.18], [0, 92.2], [0, 92.63], [-0.1, 92.8], [-0.2, 92.8], [-0.2, 91.3]];
  ledge(P, F, L.white, line, parapet, { ends: true }); if (P.light) return;
  ledge(P, F, L.white, line.map(([, y, lift]) => [-5.05, y, lift ?? 0]), [[0, 91.3], [0, 92.8], [-0.2, 92.8], [-0.2, 91.3]], { ends: true });
  const steps = 11; for (let i = 0; i < steps; i++) { const y = 2.2 + i * 0.35, h = land - ((i + 1) * (land - low)) / steps; P.block(F, L.wall, x0 + 0.2, -5.05, y, y + 0.35, h - 0.3, h); }
  P.quad(L.soffit, [[x0, 6.05, 89.75], [x0, 2.2, 91.3], [-5.05, 2.2, 91.3], [-5.05, 6.05, 89.75]].reverse().map((v) => F(v)));

  // Doors, a round lamp, and what stands below the landing.
  hall.reveal(L.white, ...door, 0, 0.2); hall.pane(L.shade, ...door, -0.2); for (const [a, b] of [[0.54, 1.34], [1.37, 2.16]]) { hall.box(L.dark, a, b, land + 0.02, 93.9, -0.18, -0.12, { skip: "" }); hall.pane({ kind: 8, color: "#aebcc0" }, a + 0.28, a + 0.46, 92.95, 93.4, -0.1); }
  pane(P, hall, glass[0], 3.8, glass[2], glass[3], { d: -0.05, sash: 0, seed: 4 }); pane(P, hall, 3.8, glass[1], glass[2], glass[3], { d: -0.05, sash: 0, seed: 9 });
  P.turned(F, L.lamp, [-2.45, 2.55], [[0, 94.1], [0.13, 94.13], [0.17, 94.24], [0.17, 94.36], [0, 94.4]], { sides: P.phone ? 8 : 16 });
  P.turned(F, L.plum, [-6.35, 1.35], [[0.17, 89.6], [0.17, 90.6]], { sides: P.phone ? 8 : 18 }); P.block(F, { kind: 4, color: "#3f3234" }, -6.55, -6.15, 1.15, 1.55, 90.6, 91.2);
  const shed = south(0.95, -4.5, -0.4), gate = [2.6, 3.55, 89.8, 91.1]; P.block(F, L.wall, -4.5, -0.4, 0.95, 2.8, 89.3, 91.16, { cap: null }); shed.box(L.plastic, 0, 2.55, 89.3, 90.86, 0, 0.03); shed.box(L.plum, ...gate, 0, 0.04, { skip: "b" }); shed.pane(L.glass, 0.65, 1.3, 90.9, 91.14, 0.02);
}

// ---- The low house by the parking lot ----

function lowHouse(P, F, { south, north, east, west, flat, rect }) {
  const [x0, x1, y0, y1, z] = [-46.3, -24.8, 36.05, 44.1, 93.42], S = south(y0, x0, x1), G = (x) => x - x0;
  concreteWall(P, S, 0, S.long, FOOT, z, { holes: [[G(-34.6), G(-28.2), 90.2, 92.55]] });
  for (const f of [north(y1, x0, x1), east(x1, y0, y1), west(x0, y0, y1)]) concreteWall(P, f, 0, f.long, FOOT, z);
  cap(P, F, rect(x0, x1, y0, y1), z, { rise: 0.95, inset: 0.98, roof: 94.1, closed: true, seed: 7 }); flat(L.gravel, rect(x0 + 1.1, x1 - 1.1, y0 + 1.1, y1 - 1.1), 94.1, { step: 5 });
  // The covered entrance, and the shed beside it.
  P.block(F, L.white, -35.1, -27.7, 33.6, y0, 92.55, 92.92, { under: L.soffit, cap: L.tar }); P.block(F, L.wall, -46.2, -41.65, 32.55, 35.05, FOOT, 92.8, { cap: null }); ledge(P, F, L.cap, rect(-46.2, -41.65, 32.55, 35.05), [[0, 92.8], [0.03, 92.8], [0.03, 93.12], [-0.25, 93.14], [-0.25, 92.95]], { closed: true }); flat(L.tar, rect(-46, -41.85, 32.75, 34.85), 92.95);
  S.pane(L.shade, G(-34.6), G(-28.2), 90.2, 92.55, -0.3); if (P.light) return;
  S.reveal(L.soffit, G(-34.6), G(-28.2), 90.2, 92.55, 0, 0.3); for (let i = 0; i < 4; i++) pane(P, S, G(-34.6) + i * 1.6, G(-34.6) + (i + 1) * 1.6, 90.2, 92.5, { d: -0.12, sash: 0, seed: i + 40 });
  for (const x of [-34.9, -27.95]) P.block(F, L.white, x - 0.12, x + 0.12, 33.7, 33.95, FOOT, 92.6);
}
