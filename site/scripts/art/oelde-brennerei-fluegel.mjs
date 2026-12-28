// The southern and the eastern wing of the Schwarze distillery in Oelde, around its courtyard. Outlines, roofs and windows follow the state's 3D mesh and photos that were only looked at.
import { chances } from "./oelde-rathaus-kit.mjs";
import { E, L, office, pen, rect, T } from "./oelde-brennerei-kit.mjs";

const { max } = Math;
/** The ridge of the southern wing, and the slopes to its south and north. */
const RIDGE = -20.06, HIGH = 100.55, tiled = (_, y) => HIGH - (RIDGE - y) * 0.853, felted = (_, y) => HIGH - (y - RIDGE) * 0.215;
/** The same for the eastern wing, on its own grid. */
const EAST = 40.7, steep = (x) => HIGH - (x - EAST) * 0.747, gentle = (x) => HIGH - (EAST - x) * 0.13;

export function wings(m, light, phone) { const P = pen(m, light, phone); south(P); east(P); blocks(P); }

const row = (list, w, z0, z1, o) => list.map((u) => ({ u0: u - w / 2, u1: u + w / 2, z0, z1, ...o }));

function south(P) {
  const c = chances(77), ends = [-2.2, 29.3, 44.2], look = { frame: L.frame, sill: L.sill, deep: 0.14 };
  // The side of the courtyard: gray plaster with pairs of tall windows upstairs, and a dark canopy over the ramps.
  const f = P.wall(T, [ends[1], -13.6], [2.1, -13.6]), at = (x) => ends[1] - x, pairs = [6.2, 8.6, 11.7, 14.7, 18.4, 20.7, 24.9].map(at), foot = 88.3, entry = [at(15.9), at(14.9), 88.85, 91];
  /** The two ramps: where each starts and ends, and its gates. */
  const ramps = [[16.8, 25.9, 3], [2.4, 9.6, 2]].map(([a, b, n]) => { const [p, q] = [at(b), at(a)], w = (q - p) / n; return { p, q, gates: Array.from({ length: n }, (_, i) => [p + i * w + 0.35, p + (i + 1) * w - 0.35, 89.65, 92.3]) }; });
  P.facade(f, L.wing, 0, f.long, foot, 99.1, [
    ...pairs.flatMap((u) => row([u], 1.42, 96.85, 98.55, { ...look, cols: 3, rows: [98.05], room: office(c) })), ...pairs.flatMap((u) => row([u], 1.38, 94.4, 95.45, { ...look, cols: 2, room: office(c) })),
    ...row([14.55].map(at), 0.32, 92.25, 93.45, { ...look, cols: 1 }), ...row([13.35, 12.85].map(at), 0.38, 92.85, 93.3, { ...look, cols: 1 }), ...row([11.7].map(at), 0.32, 91.9, 93.2, { ...look, cols: 1 }),
  ], { more: [...ramps.flatMap((r) => r.gates), entry] });
  if (!P.light) {
    for (const { p, q, gates } of ramps) {
      f.solid(L.blue, rect(p, q, 92.75, 93.75), 0, 1.7); f.box(L.zinc, p - 0.02, q + 0.02, 93.75, 93.8, 0, 1.72); f.pane(L.paint, p, q, 92.74, 92.75, 1.6);
      for (const g of gates) P.shutter(f, ...g, { deep: 0.14 }); f.box(L.concrete, p, q, foot, 89.6, 0, 1.45, { skip: "b" });
      if (!P.phone) for (let u = p + 0.6; u < q; u += 2.2) f.box(L.black2, u - 0.09, u + 0.09, 89.1, 89.55, 1.45, 1.56);
    }
    P.door(f, ...entry, { look: L.door, glass: 90, over: 0.3 }); f.box(L.zinc, at(16.2), at(14.6), 91.15, 91.22, 0, 0.9); f.box(L.concrete, at(16.1), at(14.7), foot, 88.83, 0, 0.9, { skip: "b" });
    for (const x of [16.6, 9.75, 2.5]) P.pipe(T, [[x, -13.25, 98.95], [x, -13.5, 98.7], [x, -13.5, 88.7]]);
  }
  // The corner beside the hall, where the bridge from the brewery arrives.
  const corner = [[-2.5, -13.6], [2.1, -13.6], [2.1, -10.95], [-2.5, -10.95]]; const north = P.wall(T, corner[2], corner[3]), way = [1.6, 3.9, 88.9, 91.4]; P.walls(T, L.white, corner, foot, 96, { skip: [0, 2, 3] }); P.facade(north, L.white, 0, north.long, foot, 96, row([3.6], 0.8, 93.3, 94.5, { ...look, frame: L.anthracite }), { more: [way] }); P.walls(T, L.brick, corner, 96, 98.35, { skip: [0, 3] }); P.flat(T, L.felt, corner.map(([x, y]) => [x, y + (y > -11 ? 0.2 : 0)]), 98.55, { edge: L.paint, tall: 0.3 });
  P.shutter(north, ...way, { look: L.anthracite });

  // The side of the parking lot: brick on a light base, with white windows and one gate.
  const g = P.wall(T, [ends[0], -25.95], [ends[2], -25.95]), on = (x) => x - ends[0], brick = { frame: L.paint, sill: L.concrete, reveal: L.brick, deep: 0.12 }, door = [on(14.75), on(15.75), 90.85, 92.95], gate = [on(30), on(33.9), 90.87, 92.65];
  P.facade(g, L.brick, 0, g.long, 90.85, 95.45, [
    ...row([13.3].map(on), 1.05, 93.55, 94.6, { ...brick, room: office(c) }), ...row([15.25].map(on), 1.05, 93.65, 94.65, { ...brick, room: office(c) }),
    ...[18.3, 20.6, 24.5, 26.7].flatMap((x) => [...row([on(x)], 1.02, 93.7, 94.65, { ...brick, room: office(c) }), ...row([on(x)], 0.98, 91.35, 93.1, { ...brick, rows: [92.5], room: office(c) })]),
    ...row([31.1, 32.85, 36.2, 37.65].map(on), 1.05, 94.1, 94.65, { ...brick, cols: 2 }),
  ], { more: [door, gate] });
  P.facade(g, L.base, 0, g.long, 88.1, 90.85, [], { d: P.light ? 0 : 0.06 });
  if (!P.light) {
    g.box(L.base, 0, g.long, 90.83, 90.87, 0, 0.09, { skip: "lrb" });
    for (const x of [0.4, 3.6, 7.6, 10.6, 16.8, 22.55, 28.5, 34.8, 40, 43.9]) g.box(L.brick, on(x) - 0.26, on(x) + 0.26, 90.87, 95.15, 0, 0.12, { skip: "tb" });
    P.door(g, ...door, { look: L.paint, leaves: 1, glass: 91.6, deep: 0.08 }); g.box(L.concrete, on(14.4), on(16.1), 88.1, 90.84, 0.06, 1.3, { skip: "b" });
    for (let i = 0; i < 11; i++) g.box(L.concrete, on(16.1) + i * 0.29, on(16.1) + (i + 1) * 0.29, 88.1, 90.64 - i * 0.18, 0.06, 1.3, { skip: "lb" });
    const step = (x, z) => [x, -27.2, z]; P.railing(T, [step(14.45, 90.84), step(16.1, 90.84), step(19.2, 88.95)]);
    P.shutter(g, ...gate, { look: L.frame }); g.field(L.base, on(29.9), on(34), 92.65, 94, { d: 0.02 });
    for (const x of [36.4, 37.7, 39]) { g.pane(L.dark, on(x) - 0.45, on(x) + 0.45, 91.5, 93.2, 0.012); g.ring(L.light, on(x) - 0.5, on(x) + 0.5, 91.45, 93.25, 0.06, 0, 0.03); }
    P.gutter(T, [-2, -26.52, 95.02], [44.7, -26.52, 95.02]); for (const x of [3.6, 16.8, 28.5, 43.9]) P.pipe(T, [[x, -26.5, 94.95], [x, -26.13, 94.7], [x, -26.13, 88.7]]);
  }

  // The roofs. The tiles end in a hip toward the corner.
  const hip = [38.51, RIDGE], tip = [44.7, -26.45];
  P.slope(T, L.red, [[-6.3, RIDGE], [-1.75, -26.45], tip, hip], tiled, [0, -1], { open: [0, 2, 3], step: 2.2 });
  P.slope(T, L.felt, [[-6.3, RIDGE], hip, [30.1, -13.1], [2.1, -13.1], [2.1, -12.6], [-1.9, -12.6], [-3.6, -14.5]], felted, [0, 1], { open: [0, 1, 4, 5, 6], step: 3, edge: L.zinc });
  P.ridge(T, [-6.4, RIDGE, HIGH + 0.02], [...hip, HIGH + 0.02]); P.ridge(T, [...hip, HIGH + 0.02], [...tip, tiled(0, tip[1]) + 0.05]);
  for (const x of [8.6, 12.4, 13.95]) P.pane(T, x - 0.42, -24.95, x + 0.42, -23.85, tiled, { look: L.anthracite });
  for (const [x, y] of [[-0.6, -13.6], [0.5, -17.6]]) P.pane(T, x - 0.65, y - 0.6, x + 0.65, y + 0.6, felted, { look: L.paint, glass: L.dome, tall: 0.3 });
  for (const x of [18, 21.4, 27.2, 33, 37]) dormer(P, x, c);
}
/** A wide window in the tiled roof under a slope of its own. */
function dormer(P, x, c) {
  const [w, front, z0, z1] = [2.5, -25.25, 96.1, 97.62], f = P.wall(T, [x - w / 2, front], [x + w / 2, front]), top = (_, y) => 97.72 + (y - front) * 0.42, back = front + (97.72 - tiled(0, front)) / (0.853 - 0.42);
  P.facade(f, L.paint, 0, w, z0, z1 + 0.08, [{ u0: 0.12, u1: w - 0.12, z0: 96.45, z1: 97.55, cols: 2, frame: L.frame, deep: 0.06, room: office(c) }]);
  P.slope(T, L.red, [[x - w / 2 - 0.1, front - 0.15], [x + w / 2 + 0.1, front - 0.15], [x + w / 2 + 0.1, back], [x - w / 2 - 0.1, back]], top, [0, -1], { open: [2], thick: 0.1 });
  if (!P.light) for (const s of [-1, 1]) { const X = x + (s * w) / 2, three = [[X, front, z0 - 0.1], [X, back, tiled(0, back)], [X, front, 97.7]].map((p) => T(p)); P.tri(L.clay, s > 0 ? three : three.reverse()); }
}

function east(P) {
  const c = chances(31), wall = P.wall(E, [47.55, -19.2], [47.55, -2]), foot = 88;
  P.facade(wall, L.brick, 0, wall.long, foot, 95.5, []);
  if (!P.light) { for (let u = 0.3; u < wall.long; u += 3.32) wall.box(L.brick, u - 0.26, u + 0.26, foot, 95.15, 0, 0.12, { skip: "b" }); wall.box(L.base, 0, wall.long, foot, 88.95, 0, 0.14, { skip: "lrb" }); P.gutter(E, [48.12, -19.8, 95.0], [48.12, -2, 95.0]); P.pipe(E, [[48.1, -9, 94.95], [47.73, -9, 94.7], [47.73, -9, 88.6]]); }
  const white = P.wall(E, [47.45, -2], [47.45, 2.6]); P.facade(white, L.white, 0, white.long, foot, 95.55, []);
  P.slope(E, L.red, [[EAST, -14.3], [48.05, -19.8], [48.05, 2.6], [43.1, 2.6], [43.1, -4], [EAST, -4]], steep, [1, 0], { open: [0, 2, 3, 4, 5], step: 2.2 });
  P.slope(E, L.felt, [[EAST, -14.3], [EAST, -4], [31.4, -4.6], [30.6, -9.6]], gentle, [-1, 0], { open: [0, 1, 2, 3], step: 3 });
  P.ridge(E, [EAST, -14.3, HIGH + 0.02], [EAST, -4.6, HIGH + 0.02]);
  // The short wall that closes the corner of the courtyard.
  const inner = P.wall(E, [31, -4.9], [31, -9.9]); P.facade(inner, L.wing, 0, inner.long, 88.3, 99.25, [...row([1.3, 3.6], 1.35, 96.85, 98.55, { sill: L.sill, cols: 3, rows: [98.05], room: office(c) }), ...row([1.3, 3.6], 1.35, 94.4, 95.45, { sill: L.sill, room: office(c) })]);
  if (!P.light) inner.box(L.blue, 0, inner.long, 92.75, 93.75, 0, 1.2);
  for (const y of [-2.2, 0.6]) P.pane(E, 44.6, y - 0.55, 45.7, y + 0.55, steep, { look: L.anthracite });
  for (const [x, y] of [[40, -5.9], [39.9, -7.4]]) P.pane(E, x - 0.6, y - 0.55, x + 0.6, y + 0.55, gentle, { look: L.paint, glass: L.dome, tall: 0.3 });
}

/** The tall white blocks north of the eastern wing. */
function blocks(P) {
  const c = chances(5), look = { frame: L.frame, sill: L.sill, deep: 0.14 }, foot = 88, floors = [[94.8, 97.05], [98.5, 100.65]];
  // Under the hipped roof. Its own walls show above the wings.
  const hip = [[31, -4.9], [43.1, -4.9], [43.1, 2.5], [31, 2.5]], u = (y, from) => from - y;
  P.walls(E, L.white, hip, 88.3, 104.7, { skip: [2], sides: { 3: [...row([-0.9, -2.9].map((y) => u(y, 2.5)), 1.1, 102.35, 103.4, { ...look, room: office(c) }), ...row([-0.9, -2.9].map((y) => u(y, 2.5)), 1.1, 98.6, 100, { ...look, room: office(c) }), ...row([-0.9, -2.9].map((y) => u(y, 2.5)), 1.1, 95.2, 96.55, { ...look, room: office(c) }), ...row([-1.9].map((y) => u(y, 2.5)), 1.5, 89.7, 91.6, { ...look, cols: 3, room: office(c) })] } });
  const [x0, x1, y0, y1] = [30.6, 43.5, -5.3, 2.7], mid = -1.3, top = 107.1, rise = (top - 104.55) / (mid - y0), up = (_, y) => top - Math.abs(y - mid) * rise, [r0, r1] = [34, 40.1], side = (x) => 104.55 + max(0, x < 37 ? (x - x0) * ((top - 104.55) / (r0 - x0)) : (x1 - x) * ((top - 104.55) / (x1 - r1)));
  P.slope(E, L.mossy, [[x0, y0], [x1, y0], [r1, mid], [r0, mid]], up, [0, -1], { open: [1, 2, 3] }); P.slope(E, L.mossy, [[x1, y1], [x0, y1], [r0, mid], [r1, mid]], up, [0, 1], { open: [1, 2, 3] }); P.slope(E, L.mossy, [[x1, y0], [x1, y1], [r1, mid]], side, [1, 0], { open: [1, 2] }); P.slope(E, L.mossy, [[x0, y1], [x0, y0], [r0, mid]], side, [-1, 0], { open: [1, 2] });
  P.ridge(E, [r0, mid, top], [r1, mid, top], { look: L.gravel }); for (const [p, q] of [[[x0, y0], r0], [[x0, y1], r0], [[x1, y0], r1], [[x1, y1], r1]]) P.ridge(E, [...p, 104.6], [q, mid, top], { look: L.gravel });
  P.gutter(E, [x0 - 0.05, y0, 104.48], [x0 - 0.05, y1, 104.48]);

  // The middle, with a ribbed roof that rises toward the east.
  const west = P.wall(E, [30.5, 15.3], [30.5, 2.5]), v = (y) => 15.3 - y, gate = [v(7.9), v(4.2), 88.75, 92.2], ribs = (x) => 102.8 + (x - 30.1) * 0.105;
  P.facade(west, L.white, 0, west.long, 88.3, 102.7, [...floors.flatMap(([a, b]) => row([11.98, 9.5, 7, 4.4].map(v), 1.42, a, b, { ...look, cols: 2, rows: [b - 0.62], room: office(c) })), ...row([12, 9.5].map(v), 1.42, 90.6, 92.7, { ...look, cols: 3, rows: [92.1], room: office(c) })], { more: [gate] });
  P.slope(E, L.felt, [[30.1, 2.6], [42.5, 2.6], [42.5, 15.4], [30.1, 15.4]], ribs, [-1, 0], { open: [0, 1, 2], edge: L.zinc });
  // The strip where this block stands out before the tower, and the tower's wall above its roof.
  P.wall(E, [30.5, 2.5], [31, 2.5]).pane(L.white, 0, 0.5, 88.3, 102.7); P.wall(E, [43.1, 2.5], [31, 2.5]).pane(L.white, 0, 12.1, 102.5, 104.7);
  if (!P.light) {
    P.gutter(E, [30.02, 2.6, 102.65], [30.02, 15.4, 102.65]); P.pipe(E, [[30.05, 3, 102.6], [30.35, 3, 102.3], [30.35, 3, 88.7]]);
    P.shutter(west, ...gate); west.box(L.zinc, v(8.2), v(3.9), 92.6, 92.7, 0, 1.6); if (!P.phone) for (const y of [8, 4.1]) west.bar(L.zinc, [v(y), 93.6], [v(y), 92.65], 0.04, 0.02, 0.06);
  }
  // The tallest block with its three rows of windows.
  const tall = [[42.4, 2.6], [47.45, 2.6], [47.45, 14.7], [42.4, 14.7]], e = (y) => y - 2.6;
  P.walls(E, L.white, tall, foot, 105.6, { sides: { 1: [[96.4, 97.9], [99.2, 100.6], [102.3, 103.6]].flatMap(([a, b]) => row([4.1, 6.7, 9.4, 12].map(e), 1.3, a, b, { ...look, room: office(c) })) } }); P.flat(E, L.bright, tall, 105.72);
  if (!P.light && !P.phone) P.pipe(E, [[47.55, 14.3, 105.4], [47.55, 14.3, 88.6]]);
}
