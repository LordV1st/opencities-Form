// What belongs to the Schwarze distillery along Herrenstraße in Oelde: the villa with its low side wing, and the corner house with the long wing behind it and the bridge of the adult education center.
// Outlines and roofs follow the state's 3D mesh. Windows and moldings follow photos that were only looked at and measured, because the mesh shows them too high under wide eaves.
import { chances } from "./oelde-rathaus-kit.mjs";
import { arc, arched, CORNICE, L, LEDGE, N, office, pen, rect, row, signLook } from "./oelde-brennerei-kit.mjs";

const { abs, max, min } = Math;
/** A white band around a window, wider below it. */
const casing = (P, f, q, { wide = 0.16, head = true } = {}) => { const [look, d] = [L.trim, 0.04]; if (P.light) return f.ring(look, q.u0 - wide, q.u1 + wide, q.z0 - wide, q.z1 + wide, wide, 0.01, 0.03); f.ring(look, q.u0 - wide, q.u1 + wide, q.z0 - wide * 0.6, q.z1 + wide, wide, 0, d); f.box(look, q.u0 - wide - 0.05, q.u1 + wide + 0.05, q.z0 - wide * 0.6 - 0.09, q.z0 - wide * 0.6, 0, d + 0.06); if (head) f.sweep(look, [[q.u0 - wide - 0.04, q.z1 + wide], [q.u1 + wide + 0.04, q.z1 + wide]], LEDGE.map(([z, e]) => [z * 1.2, e])); };

// ---- The villa ----

export function villa(m, light, phone) { const P = pen(m, light, phone); mainHouse(P); sideWing(P); ramp(P); }

const V = { w: -9.75, e: 8.45, s: 44.45, n: 54.95, ridge: 49.7, top: 102.75, k: 0.79 }, AXES = [6.1, 3.75, 1.37, -1.05, -3.5, -5.9, -8.35];
const roofV = (_, y) => V.top - abs(y - V.ridge) * V.k;
function mainHouse(P) {
  const c = chances(1890), { w, e, s, n, ridge, top, k } = V, foot = 88.9, eave = roofV(0, n) - 0.12, glass = { frame: L.frame, reveal: L.trim, deep: 0.13, cols: 2 }, low = { z0: 90.55, z1: 92.45, rows: [91.9] }, high = { z0: 94.4, z1: 96.35, rows: [95.8] };
  const front = P.wall(N, [e, n], [w, n]), at = (x) => e - x, door = [at(-3.5) - 0.62, at(-3.5) + 0.62, 90.4, 92.72], flat = (q, x, wide = 1.05) => ({ ...glass, ...q, u0: x - wide / 2, u1: x + wide / 2, room: office(c) });
  const windows = AXES.map(at).flatMap((u, i) => [...(i === 4 ? [] : [flat(low, u)]), flat(high, u)]);
  P.facade(front, L.mauve, 0, front.long, foot, eave, windows, { more: [door] });
  for (const q of windows) casing(P, front, q, { head: q.z0 > 94 });
  if (P.light) front.pane(L.trim, ...door, 0.02);
  else {
    // Flat round arches over the windows of the ground floor, and a larger one over the door with a still in an oval.
    AXES.map(at).forEach((u, i) => { const r = i === 4 ? 0.98 : 0.76, z = i === 4 ? 93.0 : 92.88, many = P.phone ? 7 : 16; front.solid(L.trim, [...arc(u, z, r + 0.13, 0, 180, many), ...arc(u, z, r, 180, 0, many)], 0, 0.05); for (const g of [-1, 1]) front.box(L.trim, u + g * (r + 0.065) - 0.13, u + g * (r + 0.065) + 0.13, z - 0.1, z, 0, 0.07); });
    const u = at(-3.5), oval = arc(0, 0, 1, 0, 360, P.phone ? 10 : 24).slice(0, -1).map(([x, y]) => [u + x * 0.28, 93.48 + y * 0.36]); front.solid(L.iron, oval, 0, 0.05); front.sheet(signLook("emblem"), oval.map(([x, z]) => [u + (x - u) * 0.88, 93.48 + (z - 93.48) * 0.9]), 0.05 + P.over, { uv: (x, z) => [(x - u) / 0.6 + 0.5, 0.5 - (z - 93.48) / 0.75] });
    P.door(front, ...door, { look: L.frame, leaves: 2, glass: 91.2, over: 0.5, room: { kind: 4, seed: 12 } }); front.ring(L.trim, door[0] - 0.14, door[1] + 0.14, door[2] - 0.14, door[3] + 0.14, 0.14, 0, 0.05);
    P.sign(front, "notice", at(-4.75) - 0.2, at(-4.75) + 0.2, 91.5, 92.05, 0.02); front.box(L.stone, 0, front.long, foot, 90.15, 0, 0.07, { skip: "lr" }); front.sweep(L.trim, [[-0.3, eave - 0.42], [front.long + 0.3, eave - 0.42]], CORNICE.map(([z, d]) => [z * 1.15, d * 0.9]));
  }

  // The gables, whose tips are cut off.
  const cut = 101.65, half = (top - cut) / k, y = (h) => (top - h) / k;
  for (const [side, x] of [["w", w], ["e", e]]) {
    const west = side === "w", f = west ? P.wall(N, [x, n], [x, s]) : P.wall(N, [x, s], [x, n]), v = (q) => (west ? n - q : q - s), mid = v(ridge);
    const list = west ? [52.4, 49, 45.6].flatMap((q) => [flat(low, v(q)), flat(high, v(q))]).concat(row([mid - 0.42, mid + 0.42], 0.72, 98.7, 100.25, { ...glass, cols: 1, rows: [99.85], room: office(c) })) : [-1.95, -0.65, 0.65, 1.95].flatMap((q) => row([mid + q], 0.55, 98.95, 100.35, { ...glass, reveal: L.mauve, sill: L.stone, zs: 100.08, cols: 1, rows: [99.9], room: office(c) }));
    const below = list.filter((q) => q.z0 < 98), above = list.filter((q) => q.z0 >= 98);
    P.facade(f, L.mauve, 0, f.long, foot, eave, below); f.sheet(L.mauve, [[0, eave], [f.long, eave], [mid + y(cut) - 0.1, cut], [mid - y(cut) + 0.1, cut]], 0, { holes: P.light ? [] : above.map((q) => arched((q.u0 + q.u1) / 2, q.u1 - q.u0, q.z0, q.zs ?? q.z1, q.z1, P.phone ? 4 : 10)) });
    for (const q of above) P.window(f, q); if (west) { for (const q of below) casing(P, f, q, { head: q.z0 > 94 }); casing(P, f, { u0: mid - 0.78, u1: mid + 0.78, z0: 98.7, z1: 100.25 }); }
    if (P.light) continue;
    f.box(L.stone, 0, f.long, foot, 90.15, 0, 0.07, { skip: "lr" });
    for (const g of [-1, 1]) { const o = [[mid + g * (f.long / 2 + 0.42), eave - 0.2], [mid + g * (half + 0.1), cut - 0.1], [mid + g * (half - 0.12), cut + 0.06], [mid + g * (f.long / 2 + 0.42), eave + 0.12]]; f.solid(L.trim, g > 0 ? o.toReversed() : o, 0.0, 0.3); }
    f.sweep(L.trim, [[mid - half - 0.1, cut - 0.3], [mid + half + 0.1, cut - 0.3]], CORNICE);
  }
  // The side of the garden.
  const back = P.wall(N, [w, s], [e, s]), b = (x) => x - w, small = [-8.4, -5.9, -3.4, -0.9, 3.2, 6.2];
  P.facade(back, L.cream, 0, back.long, foot, eave, [...small.map((x) => flat(high, b(x))), ...[-2.2, 0.2, 3.2, 6.2].map((x) => flat(low, b(x)))]);
  if (!P.light) back.box(L.trim, 0, back.long, eave - 0.3, eave, 0, 0.2, { skip: "lr" });
  // The terrace with rooms below it.
  const terrace = [[-10.1, 40.6], [-4.3, 40.6], [-4.3, s], [-10.1, s]]; P.walls(N, L.mauve, terrace, foot, 93.6, { skip: [2], sides: { 0: row([1.5, 4.3], 1.5, 90.6, 92.7, { ...glass, cols: 2, room: office(c) }), 3: row([1.95], 1.9, 90.6, 92.8, { ...glass, cols: 3, room: office(c) }) } }); P.flat(N, L.felt, terrace, 93.75);
  P.railing(N, [[-4.35, s, 93.8], [-4.35, 40.68, 93.8], [-10.02, 40.68, 93.8], [-10.02, s, 93.8]]);

  // The roof.
  const [x0, x1, y0, y1] = [w - 0.35, e + 0.35, s - 0.48, n + 0.48], [r0, r1] = [w + 1.15, e - 1.15], tip = half + 0.02, zt = (x) => top - max(0, x < 0 ? r0 - x : x - r1) * ((top - cut) / (r0 - x0));
  P.slope(N, L.black, [[x1, y1], [x0, y1], [x0, ridge + tip], [r0, ridge], [r1, ridge], [x1, ridge + tip]], roofV, [0, 1], { open: [2, 3, 4], step: 2.3 }); P.slope(N, L.black, [[x0, y0], [x1, y0], [x1, ridge - tip], [r1, ridge], [r0, ridge], [x0, ridge - tip]], roofV, [0, -1], { open: [2, 3, 4], step: 2.3 });
  P.slope(N, L.black, [[x0, ridge + tip], [x0, ridge - tip], [r0, ridge]], zt, [-1, 0], { open: [1, 2] }); P.slope(N, L.black, [[x1, ridge - tip], [x1, ridge + tip], [r1, ridge]], zt, [1, 0], { open: [1, 2] });
  const dark = { look: { kind: 7, color: "#4b4c50" } }; P.ridge(N, [r0, ridge, top], [r1, ridge, top], dark); for (const g of [-1, 1]) { P.ridge(N, [x0, ridge + g * tip, cut], [r0, ridge, top], dark); P.ridge(N, [x1, ridge + g * tip, cut], [r1, ridge, top], dark); }
  P.block(N, L.pillar, -5.4, -4.6, 49.05, 49.75, 101.5, 103.6); if (!P.light) { P.block(N, L.concrete, -5.48, -4.52, 48.97, 49.83, 103.6, 103.72); for (const x of [-5.18, -4.82]) P.block(N, L.clay, x - 0.12, x + 0.12, 49.28, 49.52, 103.72, 103.95); }
  if (P.light) return;
  for (const [x, z] of [[2.2, 99.6], [-1.4, 101], [-6.8, 99.6]]) { const q = ridge + (top - z) / k; P.pane(N, x - 0.28, q - 0.3, x + 0.28, q + 0.3, roofV, { look: L.zinc }); }
  for (const x of [-6.6, 3.2]) P.pane(N, x - 0.4, 46.2, x + 0.4, 47.3, roofV, { look: L.anthracite });
  P.gutter(N, [x0, y1 + 0.06, roofV(0, y1) - 0.1], [x1, y1 + 0.06, roofV(0, y1) - 0.1]); P.gutter(N, [x0, y0 - 0.06, roofV(0, y0) - 0.1], [x1, y0 - 0.06, roofV(0, y0) - 0.1]); for (const x of [w + 0.12, e - 0.12]) P.pipe(N, [[x, y1 + 0.05, roofV(0, y1) - 0.12], [x, n + 0.09, 97.6], [x, n + 0.09, 89.1]], { look: L.iron });
}

/** The ramp to the door, with an iron railing and a banner. */
function ramp(P) {
  const n = V.n, y = n + 1.45, z = 90.38, [a, b, c] = [-2.7, -5.1, -10.1]; if (P.light) return;
  P.block(N, L.concrete, b, a, n, y, 88.9, z);
  const low = N.ground([c, y]) + 0.02, side = P.wall(N, [b, y], [c, y]); side.sheet(L.stone, [[0, 88.9], [side.long, 88.9], [side.long, low], [0, z]]); P.quad(L.concrete, [N([c, n, low]), N([c, y, low]), N([b, y, z]), N([b, n, z])].toReversed());
  for (let i = 0; i < 6; i++) P.block(N, L.stone, a + i * 0.3, a + (i + 1) * 0.3, n, y, 88.9, z - (i + 1) * 0.165);
  const rail = [[c + 0.1, y - 0.08, low], [b, y - 0.08, z], [a - 0.02, y - 0.08, z]]; P.railing(N, rail, { gap: 0.14 }); P.railing(N, [[a, n + 0.2, z], [a + 1.75, n + 0.2, 89.42]], { gap: 0.4 });
  const f = P.wall(N, [a - 0.2, y - 0.04], [b + 0.1, y - 0.04]); f.box(L.purple, 0.1, 1.72, z + 0.12, z + 0.94, 0, 0.012); P.sign(f, "banner", 0.12, 1.7, z + 0.13, z + 0.93, 0.012 + P.over);
}

/** The low wing toward the drive: a front with pillars, and a hipped roof around a flat middle. */
function sideWing(P) {
  const c = chances(45), foot = 88.6, glass = { frame: L.frame, reveal: L.trim, deep: 0.12 }, [x0, x1, x2] = [V.e, 14.6, 23.35], [s, n] = [41.55, 54.35];
  // The part with the pillars.
  const f = P.wall(N, [x1, n - 0.05], [x0, n - 0.05]), at = (x) => x1 - x, three = (x) => row([at(x)], 1.75, 90.4, 92.35, { ...glass, cols: 3, rows: [91.8], room: office(c) }), wide = [...three(12.75), ...three(10.45)];
  P.facade(f, L.tan, 0, f.long, foot, 93.75, wide);
  if (!P.light) { for (const x of [14.05, 11.6, 9.3]) { f.box(L.trim, at(x) - 0.13, at(x) + 0.13, 90.1, 92.65, 0, 0.09); f.box(L.trim, at(x) - 0.17, at(x) + 0.17, 92.6, 92.78, 0, 0.13); } f.box(L.trim, at(14.25), at(9.1), 90.2, 90.34, 0, 0.12); f.box(L.trim, 0, f.long, 92.8, 92.92, 0, 0.1, { skip: "lr" }); for (let u = 0.25; u < f.long - 0.2; u += 0.46) f.box(L.trim, u, u + 0.3, 93.05, 93.42, 0, 0.03); f.box(L.trim, 0, f.long, 93.52, 93.75, 0, 0.22, { skip: "lr" }); f.box(L.base, 0, f.long, foot, 89.6, 0, 0.05, { skip: "lr" }); }
  // The corner part, with plain windows in pairs and an entrance toward the drive.
  const ring = [[14.6, s], [x2, s], [x2, n], [14.6, n]], g = (x) => x2 - x, pairs = [21.2, 19.75, 17.6, 16.2].flatMap((x) => row([g(x)], 0.98, 90.4, 92.1, { ...glass, rows: [91.6], room: office(c) }));
  const lane = row([11.2, 9.1], 0.98, 90.4, 92.1, { ...glass, rows: [91.6], room: office(c) }), walls = [0, 1, 2, 3].map((i) => P.wall(N, ring[i], ring[(i + 1) % 4])), recess = [5.2, 7.6, 88.95, 92.2], door = [1.2, 2.2, 88.95, 91.2];
  P.facade(walls[0], L.tan, 0, walls[0].long, foot, 93.1, row([2, 5.5], 1.3, 90.4, 92, { ...glass, room: office(c) })); P.facade(walls[1], L.tan, 0, walls[1].long, foot, 93.1, lane, { more: [recess, door] }); P.facade(walls[2], L.tan, 0, walls[2].long, foot, 93.1, pairs); P.facade(walls[3], L.cream, 0, walls[3].long, foot, 93.1, []);
  for (const q of [...lane, ...pairs]) casing(P, walls[lane.includes(q) ? 1 : 2], q, { head: false, wide: 0.13 });
  if (!P.light) {
    const e = walls[1]; e.solid(L.tan, rect(...recess), -1.1, 0, { front: false }); P.door(P.wall(N, [x2 - 1.1, s], [x2 - 1.1, n]), recess[0] + 0.5, recess[1] - 0.5, 89.35, 91.6, { look: L.frame, glass: 90.1, deep: 0.02 }); P.wall(N, [x2 - 1.1, s], [x2 - 1.1, n]).field(L.tan, recess[0], recess[1], recess[2], recess[3], { holes: [[recess[0] + 0.5, recess[1] - 0.5, 89.35, 91.6]] });
    for (let i = 0; i < 3; i++) e.box(L.concrete, recess[0], recess[1], recess[2] - 0.3, recess[2] + 0.13 * (3 - i), -1.1, -0.35 * (2 - i) + 0.1, { skip: "lrb" }); P.door(e, ...door, { look: L.frame, deep: 0.1, reveal: L.tan });
    for (const w of walls.slice(0, 3)) { for (const [u0, u1] of w === e ? [[0, door[0]], [door[1], recess[0]], [recess[1], e.long]] : [[0, w.long]]) w.box(L.base, u0, u1, foot, 89.4, 0, 0.05, { skip: "b" }); w.box(L.trim, -0.2, w.long + 0.2, 92.95, 93.2, 0, 0.22); }
    P.sign(walls[2], "notice", 0.5, 0.85, 90.9, 91.4, 0.02); P.pipe(N, [[x2 + 0.06, n - 0.3, 93.1], [x2 + 0.06, n - 0.3, 88.8]], { look: L.bronze }); e.bar(L.steel, [0.3, 89.7], [1, 90.2], 0.04, 0.1, 0.14);
  }
  // Tiled slopes on the outside, and a flat roof lower down in the middle.
  const o = 0.45, [a, b, d, u] = [14.6, x2 + o, s - o, n + o], low = 93.12, w = 3.1, top = 95.35, k = (top - low) / w, [ib, id, iu] = [b - w, d + w, u - w], east = (x) => low + (b - x) * k, north = (_, y) => low + (u - y) * k, south = (_, y) => low + (y - d) * k, open = { edge: L.trim, open: [1, 2, 3] };
  P.slope(N, L.mossy, [[b, d], [b, u], [ib, iu], [ib, id]], east, [1, 0], open); P.slope(N, L.mossy, [[b, u], [a, u], [a, iu], [ib, iu]], north, [0, 1], open); P.slope(N, L.mossy, [[a, d], [b, d], [ib, id], [a, id]], south, [0, -1], open);
  const high = 94.0, front = (_, y) => 93.8 + (u - 0.05 - y) * 0.62; P.slope(N, L.mossy, [[a, u - 0.05], [x0, u - 0.05], [x0, 52.4], [a, 52.4]], front, [0, 1], open);
  const inner = [[a, id], [ib, id], [ib, iu], [a, iu]]; P.plate(N, L.felt, inner, high, { along: [0, 1] }); for (const i of [1, 2]) { const [p, q] = [inner[i], inner[(i + 1) % 4]]; P.wall(N, q, p).pane(L.base, 0, Math.hypot(q[0] - p[0], q[1] - p[1]), high, top); } P.wall(N, inner[1], inner[0]).pane(L.base, 0, ib - a, high, top);
  if (!P.light) { const t = { look: { kind: 7, color: "#8a7a66" } }; for (const [p, q] of [[[a, iu], [ib, iu]], [[ib, iu], [ib, id]], [[ib, id], [a, id]]]) P.ridge(N, [...p, top], [...q, top], t); for (const [p, q] of [[[b, u], [ib, iu]], [[b, d], [ib, id]]]) P.ridge(N, [...p, low], [...q, top], t); }
  // Between the villa and the corner part.
  const flat = [[x0, 43.4], [a, 43.4], [a, 52.4], [x0, 52.4]]; P.plate(N, L.felt, flat, 93.7, { along: [0, 1] }); const back = P.wall(N, flat[0], flat[1]); P.facade(back, L.cream, 0, back.long, foot, 93.8, [...row([1.6], 2.2, 90.3, 92.6, { ...glass, cols: 3, room: office(c) }), ...row([4.6], 1.2, 90.6, 92.4, { ...glass, room: office(c) })]); P.wall(N, [a, 52.4], [x0, 52.4]).pane(L.base, 0, a - x0, 93.7, 95.15);
  const link = [[x0, 48.6], [10, 48.6], [10, 52.6], [x0, 52.6]]; P.walls(N, L.tan, link, 93.6, 96.35, { skip: [3], sides: { 2: row([0.8], 0.7, 95.35, 96.05, { ...glass, cols: 1, room: office(c) }) } }); P.slope(N, L.mossy, [[x0, 48.4], [10.25, 48.4], [10.25, 52.85], [x0, 52.85]], (x) => 97.05 - (x - x0) * 0.42, [1, 0], { open: [3] });
}

// ---- The corner house and the long wing ----

export function corner(m, light, phone) { const P = pen(m, light, phone); cornerHouse(P); longWing(P); connector(P); bridge(P); }

/** Storeys of the corner house: [foot, head] of its windows. */
const ROWS = [[90.75, 92.6], [95.1, 96.5], [98.05, 99.7]];
function cornerHouse(P) {
  const c = chances(7), [w, e, s, n] = [29.45, 42, 42.4, 54.85], foot = 88.6, top = 102.75, north = P.wall(N, [e, n], [w, n]), west = P.wall(N, [w, n], [w, s]), pink = L.mauve, glass = { frame: L.frame, reveal: L.trim, deep: 0.14, cols: 1 };
  const sides = [[north, [39.7, 37.1, 34.4, 31.8].map((x) => e - x), [0.28, 1.0, 3.6, 6.25, 8.9, 11.45, 12.25], 4], [west, [1.95, 4.95, 7.95, 11.05], [0.28, 0.95, 3.45, 6.45, 9.45, 12.15], 3]];
  for (const [f, axes, posts, arches] of sides) {
    const wide = f === north ? 1.35 : 1.5, list = axes.flatMap((u, i) => { const bay = f === west && i === 0, door = f === west && i === 3; return ROWS.flatMap(([z0, z1], j) => ((bay || door) && j === 0 ? [] : row([u], wide, z0, z1, { ...glass, rows: j ? [] : [92.15], room: office(c, j ? { share: c() < 0.45 ? 110 + Math.round(c() * 30) : 0 } : {}) }))); }), door = f === west && [axes[3] - 0.6, axes[3] + 0.6, 89.15, 91.75];
    P.facade(f, pink, 0, f.long, foot, top, list, { more: door ? [door] : [] });
    if (P.light) { for (const u of posts) f.pane(L.trim, u - 0.26, u + 0.26, 92.9, 100.3, 0.03); f.pane(L.trim, 0, f.long, 100.3, 101.4, 0.03); axes.forEach((u) => f.pane(L.trim, u - 0.6, u + 0.6, 93.45, 94.6, 0.03)); continue; }
    // Pairs of pilasters, white fields and half circles, and the ledge between the storeys.
    for (const u of posts) for (const d of [-0.2, 0.2]) f.box(L.trim, u + d - 0.13, u + d + 0.13, 93.3, 100.3, 0, 0.09, { skip: "tb" });
    axes.forEach((u, i) => {
      f.box(L.trim, u - 0.62, u + 0.62, 93.5, 94.55, 0, 0.045); f.box(L.trim, u - wide / 2 - 0.08, u + wide / 2 + 0.08, 94.98, 95.1, 0, 0.12); f.box(L.trim, u - wide / 2 - 0.08, u + wide / 2 + 0.08, 97.93, 98.05, 0, 0.12);
      if (i < arches) f.solid(L.trim, arc(u, 96.68, wide / 2 - 0.02, 0, 180, P.phone ? 7 : 16), 0, 0.045);
      if (!P.phone && f === north && i < 4) { const o = arc(0, 0, 1, 0, 360, 16).slice(0, -1).map(([x, y]) => [u + x * 0.42, 100.85 + y * 0.2]); f.solid(pink, o, 0.1, 0.14); }
    });
    // Ledges that run around the corner of the house, with a row of blocks under two of them.
    const ledge = (look, z0, z1, d) => f.box(look, f === west ? -d : 0, f === north ? f.long + d : f.long, z0, z1, 0, d, { skip: "lr" });
    ledge(L.trim, 100.3, 101.35, 0.1); ledge(L.trim, 101.35, 101.5, 0.18); ledge(L.trim, 102.1, top, 0.32); for (let u = 0.2; u < f.long - 0.2; u += P.phone ? 1.26 : 0.63) f.box(L.trim, u, u + 0.2, 101.62, 102.1, 0, 0.2, { skip: "t" });
    ledge(L.trim, 93.12, 93.3, 0.16); if (!P.phone) for (let u = 0.12; u < f.long - 0.1; u += 0.24) f.box(L.trim, u, u + 0.13, 92.95, 93.12, 0, 0.09, { skip: "t" });
    // The stone-like ground floor, and purple strips of film in its windows.
    // Both stop at the pillars of the door.
    for (const [u0, u1] of door ? [[-0.12, door[0] - 0.1], [door[1] + 0.1, f.long]] : [[0, f.long + 0.12]]) { f.box(L.base, u0, u1, foot, 90.05, 0, 0.09, { skip: "lrb" }); f.box(pink, u0, u1, 90.05, 90.2, 0, 0.12, { skip: "lr" }); }
    for (const q of list.filter((q) => q.z0 === ROWS[0][0])) { P.sign(f, "film", q.u0 + 0.07, q.u1 - 0.07, q.z0 + 0.07, q.z0 + 0.45, -0.14 + P.over); f.box(L.base, q.u0 - 0.06, q.u1 + 0.06, q.z0 - 0.1, q.z0, 0, 0.12); if (!P.phone) { f.pane(L.black2, q.u0 + 0.35, q.u1 - 0.35, 89.3, 89.7, 0.09 + P.over); } }
    if (!P.phone) for (let z = 90.55; z < 92.9; z += 0.42) { let u = 0; for (const [a, b] of [...list.filter((q) => q.z0 === ROWS[0][0]).map((q) => [q.u0, q.u1]), ...(door ? [[0, 3.3], [door[0] - 0.3, door[1] + 0.3]] : []), [f.long, f.long]].sort((p, q) => p[0] - q[0])) { if (a > u + 0.1) f.pane(L.groove, u, a, z, z + 0.022, P.over); u = b; } }
    if (door) { P.door(f, ...door, { look: L.frame, glass: 89.9, over: 0.45, room: { kind: 4, seed: 41 } }); f.box(L.trim, door[0] - 0.35, door[1] + 0.35, 91.95, 92.3, 0, 0.55); f.box(L.concrete, door[0] - 0.2, door[1] + 0.2, foot, 89.13, 0, 0.5, { skip: "b" }); for (const u of [door[0] - 0.22, door[1] + 0.22]) f.box(L.base, u - 0.16, u + 0.16, foot, 91.95, 0, 0.14, { skip: "b" }); P.sign(f, "film", door[1] + 0.02, door[1] + 0.42, 90.6, 91, 0.15 + P.over); }
  }
  P.wall(N, [e, s], [e, n]).pane(pink, 0, n - s, foot, top); P.wall(N, [e, s - 0.01], [w, s - 0.01]).pane(L.white, 0, e - w, 101, top);
  bay(P, w, n, c);
  // The flat roof rises toward its middle.
  const [x0, x1, y0, y1] = [w - 0.55, e + 0.3, s, n + 0.55], low = top + 0.12, tip = [36.5, 48], up = (x, y) => low + 1.0 * (1 - max(x < tip[0] ? (tip[0] - x) / (tip[0] - x0) : (x - tip[0]) / (x1 - tip[0]), y > tip[1] ? (y - tip[1]) / (y1 - tip[1]) : 0));
  const o = { edge: L.anthracite, open: [1, 2], under: L.trim }; P.slope(N, L.bright, [[x1, y1], [x0, y1], tip], up, [0, 1], o); P.slope(N, L.bright, [[x0, y1], [x0, y0], [tip[0], y0], tip], up, [-1, 0], { ...o, open: [1, 2, 3] }); P.slope(N, L.bright, [[x1, y0], [x1, y1], tip, [tip[0], y0]], up, [1, 0], { ...o, open: [1, 2, 3] });
  if (P.light) return;
  P.gutter(N, [x0 - 0.05, y1, low - 0.08], [x0 - 0.05, y0, low - 0.08], { look: L.anthracite }); P.gutter(N, [x0, y1 + 0.05, low - 0.08], [x1, y1 + 0.05, low - 0.08], { look: L.anthracite }); P.pipe(N, [[w - 0.5, n - 0.05, low - 0.1], [w - 0.14, n - 0.05, 102], [w - 0.14, n - 0.05, 93.6], [w - 0.14, n - 0.05, 93.4]], { look: L.paint });
  // A low fence along the edge holds back snow.
  for (const line of [[[x0 + 0.35, y1 - 0.35, low + 0.08], [x0 + 0.35, y0, low + 0.08]], [[x0 + 0.35, y1 - 0.35, low + 0.08], [x1 - 0.2, y1 - 0.35, low + 0.08]]]) P.railing(N, line, { tall: 0.26, gap: 0.4, r: 0.008, rail: 0.01, look: L.zinc });
}
/** The small bay at the corner, with a slate roof. */
function bay(P, w, n, c) {
  const ring = [[w, n - 3.35], [w, n + 0.02], [w - 0.75, n + 0.02], [w - 1.35, n - 0.75], [w - 1.35, n - 2.6], [w - 0.75, n - 3.35]], glass = { frame: L.frame, reveal: L.trim, deep: 0.1, cols: 1 }, z = 92.95, tip = [w, n - 1.65, 94.15];
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (a[0] === w && b[0] === w) return; const f = P.wall(N, a, b), u = f.long / 2; P.facade(f, L.mauve, 0, f.long, 88.6, z, f.long > 0.9 ? row([u], min(0.95, f.long - 0.35), 90.75, 92.5, { ...glass, rows: [92.05], room: office(c) }) : []); if (!P.light) { if (f.long > 0.9) P.sign(f, "film", u - min(0.95, f.long - 0.35) / 2 + 0.06, u + min(0.95, f.long - 0.35) / 2 - 0.06, 90.82, 91.15, -0.1 + P.over); f.box(L.base, 0, f.long, 88.6, 90.05, 0, 0.07, { skip: "lrb" }); f.box(L.trim, 0, f.long, z - 0.12, z + 0.06, 0, 0.12); } const out = ([x, y]) => [x === w ? w : x - 0.22, y + (y > n - 0.5 ? 0.2 : y < n - 3 ? -0.2 : 0), z + 0.06]; P.tri(L.slate, [N(out(a)), N(out(b)), N(tip)]); if (!P.light) P.rod(N, L.zinc, [out(a), out(b)], 0.045, { sides: 5 }); });
}

/** The long white wing, whose roof drops steeply toward the east. */
function longWing(P) {
  const c = chances(88), [w, e, s, n] = [29.55, 42.9, 18.1, 42.4], foot = 88, up = (x) => 102.95 + (x - 29.3) * 0.113, glass = { frame: L.frame, sill: L.sill, deep: 0.14, cols: 2 };
  const west = P.wall(N, [w, n], [w, s]), v = (y) => n - y, door = [v(39.65), v(38.05), 90.45, 93.35];
  P.facade(west, L.white, 0, west.long, 88.4, 102.8, [...[41.1, 38.7].flatMap((y) => [...row([v(y)], 1.5, 98.05, 99.7, { ...glass, room: office(c) }), ...row([v(y)], 1.5, 95.1, 96.6, { ...glass, room: office(c) })]), ...row([v(41.1)], 1.35, 93.3, 93.85, { ...glass, room: office(c) }), ...row([v(41.1)], 1.35, 91.0, 91.5, { ...glass, room: office(c) })], { more: [door] });
  if (!P.light) {
    P.door(west, ...door, { look: L.frame, leaves: 2, glass: 90.9, over: 0.75, room: { kind: 4, seed: 77 } }); P.sign(west, "notice", v(40.3), v(39.95), 91.4, 91.8, 0.02);
    // Steps with a landing in front of the door.
    P.block(N, L.concrete, w - 2.6, w, 37.6, 39.9, foot, 90.43); for (let i = 0; i < 8; i++) P.block(N, L.concrete, w - 2.6, w, 39.9 + i * 0.3, 40.2 + i * 0.3, foot, 90.25 - i * 0.18);
    P.railing(N, [[w - 2.52, 42.3, 88.95], [w - 2.52, 39.9, 90.43], [w - 2.52, 37.65, 90.43]], { gap: 0.15, look: L.steel });
    for (const [z0, z1] of [[95.7, 95.8], [100.6, 100.75]]) west.box(L.trim, 0, 4.6, z0, z1, 0, 0.05, { skip: "lr" });
  }
  const east = P.wall(N, [e, s], [e, n]), y = (q) => q - s;
  // The windows of the eastern side lie toward its southern end.
  P.facade(east, L.white, 0, east.long, foot, 101, [29.6, 32.55, 35.2].flatMap((q) => [[96.3, 97.95], [99.15, 100.45]].flatMap(([a, b]) => row([y(q)], 1.35, a, b, { ...glass, room: office(c) }))));
  // Both ends reach up to the ridge.
  const drop = (x) => 104.25 - (x - 40.8) * 1.28, end = (z) => [[w, z], [e, z], [e, drop(e) - 0.1], [40.8, up(40.8) - 0.1], [w, up(w) - 0.1]];
  P.wall(N, [w, s], [e, s]).sheet(L.white, end(99).map(([x, z]) => [x - w, z])); P.wall(N, [e, n], [w, n]).sheet(L.white, end(foot).map(([x, z]) => [e - x, z]).toReversed());
  P.slope(N, L.bright, [[w - 0.35, s], [40.8, s], [40.8, n], [w - 0.35, n]], up, [-1, 0], { open: [1], edge: L.zinc, step: 4 }); P.slope(N, L.gravelly, [[40.8, s], [e + 0.35, s], [e + 0.35, n], [40.8, n]], drop, [1, 0], { open: [3], edge: L.zinc });
  if (P.light) return;
  P.gutter(N, [w - 0.42, s, 102.8], [w - 0.42, n - 0.6, 102.8]); P.gutter(N, [e + 0.42, s, 101.35], [e + 0.42, n, 101.35]); for (const q of [s + 0.4, n - 0.5]) P.pipe(N, [[e + 0.42, q, 101.3], [e + 0.1, q, 100.7], [e + 0.1, q, 88.7]]);
  P.pane(N, 32.2, 32.4, 33.7, 34, up, { look: L.paint, glass: L.dome, tall: 0.35 }); P.block(N, L.zinc, 40.4, 42.2, 33.2, 34.6, 103, 104.9);
}

/** The two-storey houses between the brewery and the long wing, over the drive. */
export const DRIVE = [20.6, 26.5];
const CROWN = 93.35;
function connector(P) {
  const c = chances(3), [w, e, s, n] = [15.35, 29.55, 17.9, 30.2], foot = 88.4, top = 101.25, glass = { frame: L.frame, sill: L.sill, deep: 0.14, cols: 2 };
  const south = P.wall(N, [w, s], [e, s]), at = (x) => x - w, yard = [17.6, 20.1, 22.6, 25, 27.5].map(at), north = P.wall(N, [e, n], [w, n]), v = (x) => e - x, street = [27.4, 25.05, 22.7, 20.35, 18].map(v);
  const storeys = (list, wide) => [[96.35, 97.95], [99.5, 100.9]].flatMap(([a, b]) => list.flatMap((u) => row([u], wide, a, b, { ...glass, room: office(c) })));
  P.facade(south, L.white, 0, south.long, foot, top, [...storeys(yard, 1.35), ...row([at(18)], 1.5, 90.2, 91.9, { ...glass, cols: 3, room: office(c) })], { more: [[at(DRIVE[0]), at(DRIVE[1]), foot, CROWN]] });
  north.pane(L.white, v(DRIVE[0]), north.long, foot, 98); north.pane(L.white, 0, v(DRIVE[1]), foot, 98); P.facade(north, L.white, 0, north.long, 98, top, street.flatMap((u) => row([u], 1.35, 99.7, 100.9, { ...glass, room: office(c) })));
  P.wall(N, [e, s], [e, n]).pane(L.white, 0, n - s, foot, top); P.wall(N, [w, n], [w, s]).pane(L.white, 0, n - s, 90, top);
  P.flat(N, L.felt, [[w, s], [e, s], [e, n], [w, n]], top + 0.1);
  for (const [x, y] of [[18.2, 27.1], [23.2, 27.1], [27.6, 27.1], [18.6, 21.4], [23.1, 21.4], [27.8, 21.5]]) P.pane(N, x - 0.8, y - 0.75, x + 0.8, y + 0.75, () => top + 0.1, { look: L.paint, glass: L.dome, tall: 0.38 });
  // Beside it, the narrow house in the northwest and the new one toward the courtyard.
  const old = [[8.05, 22.4], [w, 22.4], [w, 28.7], [8.05, 28.7]]; P.walls(N, L.white, old, foot, 101.1, { skip: [0, 1], sides: { 2: [[93.2, 94.9], [96.5, 98.1], [99.4, 100.7]].flatMap(([a, b]) => row([2, 5.1], 1.1, a, b, { ...glass, room: office(c) })) } }); P.flat(N, L.felt, old, 101.2);
  const fresh = [[7.55, 16.95], [16.3, 16.95], [16.3, 22.5], [7.55, 22.5]], dark = { frame: L.anthracite, reveal: L.white, sill: L.sill, deep: 0.2, cols: 1 }, gate = [1.0, 3.0, 88.85, 91.7];
  P.walls(N, L.white, fresh, foot, 102, { skip: [0], sides: { 1: row([2.4], 1.2, 99.4, 101, { ...dark, room: office(c) }) } }); const face = P.wall(N, fresh[0], fresh[1]); P.facade(face, L.white, 0, face.long, foot, 102, [[90, 92.4], [93.6, 95.6], [96.6, 98.4], [99.4, 101.1]].flatMap(([a, b], i) => row(i ? [2, 4.4, 6.8] : [4.6, 6.9], 1.2, a, b, { ...dark, room: office(c, { share: 0 }) })), { more: [gate] }); P.flat(N, L.felt, fresh, 102.1);
  if (!P.light) { P.door(face, ...gate, { look: L.anthracite, leaves: 2, glass: 89.1, over: 0.45, reveal: L.white, room: { kind: 4, seed: 55 } }); face.box(L.zinc, 0.7, 3.3, 91.95, 92.05, 0, 1.2); }
}

/** The bridge of the adult education center and the drive below it, which runs on under the house behind. */
function bridge(P) {
  const c = chances(21), [w, e, s, n] = [15.4, 29.55, 30.2, 37.7], top = 98, [a, b] = DRIVE, f = P.wall(N, [e, n], [w, n]), v = (x) => e - x, back = 17.9;
  P.facade(f, L.trim, 0, f.long, CROWN, top, [27.55, 25.05, 22.55, 20.05, 17.55].flatMap((x) => row([v(x)], 1.45, 95.7, 97.5, { frame: L.frame, sill: L.trim, deep: 0.1, cols: 2, room: office(c, { share: 0 }) }))); P.wall(N, [w, n], [w, s]).pane(L.white, 0, n - s, 88.4, top); f.pane(L.white, v(a), f.long, 88.4, CROWN);
  P.flat(N, L.felt, [[w, s], [e, s], [e, n], [w, n]], top + 0.08, { edge: L.anthracite, tall: 0.18 });
  if (P.light) return;
  f.box(L.paint, v(26.95), v(24.45), 94.1, 95.05, 0, 0.03); P.sign(f, "vhs", v(26.93), v(24.47), 94.12, 95.03, 0.03 + P.over);
  // The ceiling with its beams, the walls and the pillars.
  P.plate(N, L.trim, rect(a, e, back, n), CROWN, { down: true }); for (const y of [n - 0.15, 34, 30.3, 26, 22, back + 0.15]) { P.block(N, L.trim, a, y > 30 ? e : b, y - 0.15, y + 0.15, CROWN - 0.55, CROWN, { cap: false, under: L.trim }); }
  P.wall(N, [a, back], [a, n]).pane(L.cream, 0, n - back, 88.4, CROWN); P.wall(N, [b, 30.2], [b, back]).pane(L.cream, 0, 30.2 - back, 88.4, CROWN); P.wall(N, [e, 30.2], [b, 30.2]).pane(L.cream, 0, e - b, 88.4, CROWN); P.block(N, L.trim, b - 0.02, b + 0.4, n - 0.42, n, 88.4, CROWN);
  for (const y of [35.5, 28, 20]) P.block(N, L.lamp, 23.3, 23.9, y - 0.08, y + 0.08, CROWN - 0.09, CROWN - 0.03, { under: L.lamp });
  // Bins stand under the bridge, and a mesh gate stands open toward the courtyard.
  for (const [x, y] of [[21.4, 31.4], [21.4, 33.1], [25.6, 27.5]]) { const z = N.ground([x, y]); P.block(N, L.bin, x - 0.55, x + 0.55, y - 0.65, y + 0.65, z + 0.18, z + 1.15); P.block(N, { ...L.bin, color: "#24304a" }, x - 0.6, x + 0.6, y - 0.7, y + 0.7, z + 1.15, z + 1.27); if (!P.phone) for (const p of [-0.45, 0.45]) for (const q of [-0.5, 0.5]) P.turned(N, L.black2, [x + p, y + q], [[0.09, z], [0.09, z + 0.18]], { sides: 8 }); }
  P.railing(N, [[b - 0.15, 18.3, N.ground([b, 18.3])], [b - 0.15, 21, N.ground([b, 21])]], { tall: 1.75, gap: 0.12, look: L.zinc });
  // Brick pillars with boards between them along the garden of the villa.
  for (const [i, y] of [38.4, 40.1, 41.4].entries()) { const z = N.ground([a - 0.4, y]); P.block(N, L.pillar, a - 0.62, a - 0.22, y - 0.2, y + 0.2, z - 0.3, z + 1.5); P.block(N, L.concrete, a - 0.68, a - 0.16, y - 0.26, y + 0.26, z + 1.5, z + 1.6); if (i) { P.block(N, L.cover, a - 0.45, a - 0.38, [38.4, 40.1][i - 1] + 0.2, y - 0.2, z + 0.75, z + 1.85); P.block(N, L.pillar, a - 0.55, a - 0.28, [38.4, 40.1][i - 1] + 0.2, y - 0.2, z - 0.3, z + 0.75); } }
}
