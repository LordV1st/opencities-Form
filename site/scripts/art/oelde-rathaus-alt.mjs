// The older part of the town hall of Oelde at Bahnhofstraße: a brick house with sandstone ornaments, a gable over its balcony, and its extension behind panes of blue-gray glass.
// On every wall here, `u` is simply the courtyard grid's own number: y along the street front, and x with the sign that runs from left to right on the others.
import { chances, room, tone } from "./oelde-rathaus-kit.mjs";
import { pen } from "./oelde-rathaus-kit.mjs";
import { cut } from "./oelde-park-kit.mjs";
import { B } from "./oelde-rathaus-neu.mjs";

const { PI, abs, asin, cos, floor, hypot, max, min, round, sin, sqrt } = Math;
const [EAST, WEST, SOUTH, NORTH] = [43.3, 28.9, -21.1, 1.15], FOOT = 91.6;

const L = {
  brick: { kind: 12, color: "#ffffff", picture: 0, size: [2.4, 1.92], flat: "#a35a45", under: 2 },
  back: { kind: 12, color: "#ead5d3", picture: 0, size: [2.4, 1.92], flat: "#965548", under: 2 },
  tiles: { kind: 12, color: "#ffffff", picture: 1, size: [1.76, 2.04], flat: "#7d564a", under: 7 },
  gray: { kind: 12, color: "#9a9ea3", picture: 1, size: [1.76, 2.04], flat: "#55585c", under: 7 },
  rooms: { kind: 14, color: "#ffffff", picture: 2, flat: "#2f393d", under: 8 },
  plinth: { kind: 12, color: "#ffffff", picture: 3, size: [3.6, 1.8], flat: "#c2a878", under: 0 },
  stone: { kind: 12, color: "#ffffff", picture: 4, size: [1.2, 1.2], flat: "#e2ccb2", under: 1, worn: "#a39c8e" }, pale: { kind: 12, color: "#ffffff", picture: 4, size: [1.2, 1.2], flat: "#ead7c0", under: 1, worn: "#a39c8e" }, red: { kind: 7, color: "#b0604a" }, white: { kind: 4, color: "#eeece7" }, iron: { kind: 5, color: "#6b6c66" }, dark: { kind: 7, color: "#16171a" }, slate: { kind: 3, color: "#5b6269" }, lead: { kind: 5, color: "#6f767c" }, gold: { kind: 6, color: "#c99a3f" }, zinc: { kind: 5, color: "#5a5e60" }, glass: { kind: 8, color: "#2b3a44" }, panel: { kind: 4, color: "#7f97a8" }, deep: { kind: 4, color: "#465660" }, steel: { kind: 5, color: "#b9bdbf" }, lilac: { kind: 1, color: "#a9a6b2" },
};

/** Points along an arc around [u, z] from angle `a0` to `a1`, in degrees counterclockwise from the right. */
const arc = (u, z, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * PI) / 180; return [u + r * cos(a), z + r * sin(a)]; });
/** An opening's outline, counterclockwise from its lower left corner. Its head is an arc that rises from `zs` to `zt`. */
function outline(c, w, z0, zs, zt, n = 10) {
  const h = zt - zs, half = w / 2;
  if (h < 0.01) return [[c - half, z0], [c + half, z0], [c + half, zt], [c - half, zt]];
  const r = (half * half + h * h) / (2 * h), a = (asin(min(1, half / r)) * 180) / PI, wide = h > half - 1e-6 ? 180 - a : a;
  return [[c - half, z0], [c + half, z0], ...arc(c, zt - r, r, 90 - wide, 90 + wide, n)];
}
/** What a rectangle up to the arc's crown leaves over at both sides of the arc. */
const over = (ring, top) => { const head = ring.slice(2); return [[head[0][0], top], [head.at(-1)[0], top], ...[...head].reverse()]; };

/** A window with a white wooden frame in an opening. `cross` is the height of its crossbar, and `lights` how many it has side by side. */
function sash(P, f, c, w, z0, zs, zt, { cross, lights = 2, view = 0, deep = 0.17, frame = 0.07, fan = false } = {}) {
  const ring = outline(c, w, z0, zs, zt, P.plain ? 4 : 10), d = -deep;
  if (P.light) return f.sheet(L.glass, ring, -0.02);
  const [a, , e, g] = room(view), b = room(view)[1];
  f.sheet(L.rooms, ring, d - 0.03, { uv: (u, z) => [a + ((u - c + w / 2) / w) * (e - a), g - ((z - z0) / (zt - z0)) * (g - b)] });
  if (P.phone) { f.bar(L.white, [c, z0], [c, zt], 0.09, d - 0.02, d + 0.02); if (cross) f.bar(L.white, [c - w / 2, cross], [c + w / 2, cross], 0.1, d - 0.02, d + 0.03); return; }
  const inner = outline(c, w - 2 * frame, z0 + frame, max(z0 + frame, zs - 0.01), zt - frame);
  f.solid(L.white, ring, d - 0.04, d + 0.025, { holes: [inner] });
  const top = (u) => { const h = zt - zs; if (h < 0.01) return zt; const r = ((w / 2) ** 2 + h * h) / (2 * h); return zt - r + sqrt(max(0, r * r - (u - c) ** 2)); };
  const low = cross ?? zt;
  for (let i = 1; i < lights; i++) { const u = c - w / 2 + (w * i) / lights; f.box(L.white, u - 0.05, u + 0.05, z0 + frame, (fan ? low : top(u)) - frame * 0.6, d - 0.03, d + 0.03, { skip: "tb" }); }
  if (cross) { f.box(L.white, c - w / 2 + 0.02, c + w / 2 - 0.02, cross - 0.05, cross + 0.05, d - 0.03, d + 0.05, { skip: "lr" }); f.box(L.white, c - w / 2 + 0.02, c + w / 2 - 0.02, cross + 0.05, cross + 0.075, d - 0.03, d + 0.08, { skip: "lr" }); }
  if (fan) for (const t of [40, 90, 140]) f.bar(L.white, [c, cross + 0.05], [c + (w / 2 - 0.02) * cos((t * PI) / 180), cross + (zt - cross - 0.03) * sin((t * PI) / 180)], 0.05, d - 0.03, d + 0.015);
  // The narrow frames of the casements themselves.
  for (let i = 0; i < lights; i++) { const [p, q] = [c - w / 2 + (w * i) / lights + (i ? 0.05 : frame), c - w / 2 + (w * (i + 1)) / lights - (i === lights - 1 ? frame : 0.05)]; f.ring(L.white, p, q, z0 + frame, low - 0.05, 0.045, d - 0.03, d, { tint: "#dedbd4" }); if (cross && !fan) { const h = min(top(p), top(q)) - frame; if (h - cross > 0.25) f.ring(L.white, p, q, cross + 0.05, h, 0.04, d - 0.03, d, { tint: "#dedbd4" }); } }
}
/** Lays bricks around the spot [c, z], so that their joints point at it. */
const around = (look, c, z) => (u, y) => { const [w, h] = look.size, r = hypot(u - c, y - z), a = Math.atan2(y - z, u - c); return [r / w + 40, 40 - (a * 0.75) / h]; };
/** Bricks around an arch: a flat ring of them, small blocks that stand out, and a thin edge above. */
function brickArch(P, f, c, w, zs, zt, { look = L.red } = {}) {
  if (P.light) return;
  const h = zt - zs, r = ((w / 2) ** 2 + h * h) / (2 * h), mid = zt - r, a = (asin((w / 2) / r) * 180) / PI + 2, band = (r0, r1, d, n = 8, x = a, o = {}) => f.solid(look, [...arc(c, mid, r1, 90 - x, 90 + x, n), ...arc(c, mid, r0, 90 + x, 90 - x, n)], 0, d, o);
  f.solid({ ...L.brick, color: "#efe2dc" }, [...arc(c, mid, r + 0.2, 90 - a, 90 + a, P.phone ? 4 : 10), ...arc(c, mid, r + 0.005, 90 + a, 90 - a, P.phone ? 4 : 10)], 0, 0.012, { uv: around(L.brick, c, mid) });
  if (!P.phone) { const n = floor((w + 0.12) / 0.13); for (let i = 0; i < n; i++) { const t = 90 - a + ((i + 0.5) * 2 * a) / n, half = (0.033 / r) * (180 / PI); f.solid(look, [...arc(c, mid, r + 0.1, t + half, t - half, 1).reverse(), ...arc(c, mid, r + 0.2, t + half, t - half, 1)], 0, 0.05, { tint: i % 2 ? "#b9674f" : "#a95a45" }); } }
  band(r + 0.2, r + 0.28, 0.075, P.phone ? 4 : 10, a + 1.5);
}
/** A stone wedge at the top of an arch. */
const keystone = (f, c, z0, z1, w = 0.24, d = 0.09, look = L.pale) => f.solid(look, [[c - w * 0.4, z0], [c + w * 0.4, z0], [c + w * 0.55, z1], [c - w * 0.55, z1]], 0, d);
/** The profiles of cornices, as [up, out] from their lower edge. */
const LEDGE = [[0, 0], [0, 0.05], [0.04, 0.07], [0.04, 0.11], [0.12, 0.13], [0.14, 0.13], [0.16, 0]], CORNICE = [[0, 0], [0, 0.06], [0.08, 0.08], [0.12, 0.16], [0.2, 0.18], [0.26, 0.28], [0.34, 0.34], [0.44, 0.36], [0.44, 0.4], [0.54, 0.42], [0.56, 0]], SILL = [[0, 0], [0, 0.07], [0.03, 0.1], [0.03, 0.14], [0.11, 0.14], [0.14, 0]];
const line = (f, look, u0, u1, z, profile, o) => f.sweep(look, [[u0, z], [u1, z]], profile, o);
/** Blocks of stone at a corner, long and short by turns. */
const quoins = (P, f, u, way, z0, z1) => { if (P.light) return f.box(L.pale, min(u, u + way * 0.45), max(u, u + way * 0.45), z0, z1, 0, 0.03, { skip: "tb" }); const n = round((z1 - z0) / 0.37), h = (z1 - z0) / n; for (let i = 0; i < n; i++) { const w = (i % 2 ? 0.34 : 0.56) * way; f.box(L.pale, min(u, u + w), max(u, u + w), z0 + i * h + 0.008, z0 + (i + 1) * h - 0.008, -0.01, 0.035, { tint: i % 3 ? "#ffffff" : "#f0e8dc" }); } };
/** A carved bracket. `up` and `out` are how high and how deep it is under a ledge at the height `z`. */
const bracket = (f, c, w, z, high, out, look = L.pale) => f.sweep(look, [[c - w / 2, z], [c + w / 2, z]], [[-high, 0], [-high, out * 0.18], [-high * 0.86, out * 0.34], [-high * 0.6, out * 0.36], [-high * 0.42, out * 0.52], [-high * 0.24, out * 0.88], [-high * 0.1, out], [0, out], [0, 0]]);
/** A flower of stone in a round frame. */
const flower = (P, f, u, z, r, d = 0.03, look = L.pale) => { if (P.light) return; f.boss(look, [u, z], [[r, d], [r, d + 0.03], [r * 0.86, d + 0.035], [r * 0.8, d + 0.012], [r * 0.45, d + 0.05], [r * 0.24, d + 0.02], [r * 0.18, d + 0.055], [0, d + 0.07]], { petals: P.phone ? 0 : 5 }); };

/** The wall itself, cut into pieces around its openings, which are given as outlines. */
function brickWall(P, f, look, u0, u1, z0, z1, openings, step = 1.5) {
  const rect = openings.map((r) => [min(...r.map((p) => p[0])), max(...r.map((p) => p[0])), r[0][1], max(...r.map((p) => p[1])) + 0.015]);
  f.field(look, u0, u1, z0, z1, { holes: rect, step });
  openings.forEach((r, i) => { if (r.length > 4) f.sheet(look, over(r, rect[i][3])); if (!P.light) f.solid({ ...look, color: tone(look.color, 0.92) }, r, -0.17, 0, { front: false }); });
}

export function oldBuilding(m, light, phone) {
  const P = pen(m, { phone, light }), chance = chances(77), view = () => [0, 2, 3, 5, 7, 4, 1, 6][floor(chance() * 8)], n = P.plain ? 4 : 10;
  street(P, view, n);
  others(P, view, n);
  roofs(P);
  extension(P, chance);
}

const AXES = [-18.4, -16.32, -14.31, -5.92, -3.85, -1.8], STONES = [-16.32, -3.85], [G0, G1] = [-12.84, -7.43], WIDE = 1.08;
const GROUND = [95.1, 97.02, 97.17, 96.35], FIRST = [98.76, 100.68, 100.83, 100.1];

/** The front toward the street. */
function street(P, view, n) {
  const f = P.wall(B, [EAST, 0], [EAST, 1]), open = (c, [z0, zs, zt]) => outline(c, WIDE, z0, zs, zt, n), cellar = AXES.map((c) => [[c - 0.38, 92.92], [c + 0.38, 92.92], [c + 0.38, 93.72], [c - 0.38, 93.72]]);
  const sides = [[SOUTH, G0], [G1, NORTH]];
  for (const [a, b] of sides) {
    const mine = AXES.filter((c) => c > a && c < b);
    brickWall(P, f, L.brick, a, b, 94.1, 102.2, mine.flatMap((c) => [open(c, GROUND), open(c, FIRST)]));
    f.field(L.plinth, a - 0.06, b + 0.06, FOOT, 94.0, { d: 0.06, holes: cellar.filter(([[u]]) => u > a && u < b).map((r) => [r[0][0], r[1][0], r[0][1], r[2][1]]) });
    line(f, L.stone, a, b, 94.0, [[0, 0.06], [0, 0.1], [0.1, 0.1], [0.18, 0.02], [0.2, 0]], { ends: false });
    line(f, L.stone, a, b, 98.5, LEDGE, { ends: false }); line(f, L.stone, a, b, 101.58, [[0, 0], [0, 0.05], [0.08, 0.08], [0.1, 0]], { ends: false });
    line(f, L.pale, a, b, 102.1, CORNICE, { ends: false });
    if (!P.light) line(f, L.red, a, b, 101.74, [[0, 0], [0, 0.03], [0.07, 0.03], [0.07, 0.06], [0.14, 0.06], [0.16, 0]], { ends: false });
  }
  for (const r of cellar) { const [u0, z0, u1, z1] = [r[0][0], r[0][1], r[1][0], r[2][1]]; f.pane(L.dark, u0, u1, z0, z1, -0.12); if (P.plain) continue; f.reveal(L.stone, u0, u1, z0, z1, 0.06, 0.2); for (let i = 1; i < 7; i++) { const u = u0 + ((u1 - u0) * i) / 7; f.box(L.iron, u - 0.012, u + 0.012, z0, z1, 0, 0.025, { skip: "tb" }); } for (const z of [z0 + 0.2, z1 - 0.2]) f.box(L.iron, u0, u1, z - 0.012, z + 0.012, 0.02, 0.035, { skip: "lr" }); }
  for (const c of AXES) {
    const [z0, zs, zt, cross] = GROUND, [y0, ys, yt, high] = FIRST, stone = STONES.includes(c);
    sash(P, f, c, WIDE, z0, zs, zt, { cross, view: view() }); sash(P, f, c, WIDE, y0, ys, yt, { cross: high, view: view() });
    brickArch(P, f, c, WIDE, zs, zt);
    if (!stone) { brickArch(P, f, c, WIDE, ys, yt); if (!P.light) line(f, L.stone, c - 0.76, c + 0.76, 94.83, SILL); }
    else if (!P.light) stoneAxis(P, f, c);
  }
  quoins(P, f, SOUTH, 1, 94.2, 102.05); quoins(P, f, NORTH, -1, 94.2, 102.05);
  if (!P.light) for (const u of [G0 - 0.12, G1 + 0.12]) { const r = P.phone ? 5 : 8; P.rod(B, L.zinc, [[EAST + 0.3, u, 102.5], [EAST + 0.12, u, 101.9], [EAST + 0.12, u, B.ground([EAST + 0.12, u]) - 0.05]], 0.05, { sides: r }); }
  middle(P, view, n);
  for (const c of [-16.35, -3.8]) stoneDormer(P, c);
}

/** The two window axes that are framed in sandstone from the sill to a shell over the upper window. */
function stoneAxis(P, f, c) {
  for (const s of [-1, 1]) {
    const u = c + s * 0.78, w = 0.15;
    f.box(L.stone, u - w, u + w, 95.0, 97.72, 0, 0.07, { skip: "tb" });
    if (!P.phone) for (let i = 0; i < 4; i++) f.box(L.pale, u - 0.115 + i * 0.068, u - 0.115 + i * 0.068 + 0.03, 95.32, 97.42, 0.07, 0.092, { skip: "tb" });
    f.box(L.pale, u - w - 0.02, u + w + 0.02, 95.0, 95.22, 0, 0.1); f.box(L.pale, u - w - 0.02, u + w + 0.02, 97.5, 97.72, 0, 0.1);
    f.box(L.pale, u - 0.13, u + 0.13, 94.42, 94.83, 0, 0.09); bracket(f, c + s * 0.55, 0.16, 102.1, 0.42, 0.3);
    // The upper window's frame.
    const v = c + s * 0.65; f.box(L.stone, v - 0.11, v + 0.11, 98.76, 100.86, 0, 0.06, { skip: "tb" }); f.box(L.pale, v - 0.13, v + 0.13, 100.7, 100.86, 0, 0.09); bracket(f, c + s * 0.86, 0.2, 98.76, 0.01, 0.1);
    if (!P.phone) for (let i = 0; i < 3; i++) f.box(L.stone, c + s * 0.78 - 0.1 + i * 0.075, c + s * 0.78 - 0.05 + i * 0.075, 98.08, 98.46, 0.05, 0.075, { skip: "tb" });
  }
  line(f, L.stone, c - 1.0, c + 1.0, 94.83, SILL); line(f, L.pale, c - 1.0, c + 1.0, 97.72, [[0, 0], [0, 0.09], [0.08, 0.1], [0.1, 0.16], [0.18, 0.18], [0.2, 0.22], [0.28, 0.23], [0.3, 0]]);
  if (!P.phone) for (let i = 0; i < 17; i++) f.box(L.pale, c - 0.93 + i * 0.1125, c - 0.87 + i * 0.1125, 97.74, 97.8, 0.09, 0.14, { skip: "" });
  f.box(L.stone, c - 0.92, c + 0.92, 98.0, 98.5, 0, 0.05); flower(P, f, c, 98.25, 0.19, 0.05); f.boss(L.pale, [c, 94.68], [[0.12, 0], [0.12, 0.05], [0, 0.09]], { sides: P.phone ? 8 : 14 });
  // The shell: ribs that spread from its foot, within a molded arch.
  const z = 100.92, r = 0.6, ribs = P.phone ? 6 : 11, P2 = (a, q, d) => f.at(c + q * cos(a), d, z + q * sin(a));
  f.sheet(L.pale, [[c - 0.76, 100.86], [c + 0.76, 100.86], [c + 0.76, z], ...arc(c, z, 0.76, 0, 180, P.phone ? 6 : 14).slice(1, -1), [c - 0.76, z]], 0.012, { tint: "#ece6dc" });
  for (let i = 0; i < ribs; i++) { const [a, b] = [(i / ribs) * PI, ((i + 1) / ribs) * PI], mid = (a + b) / 2, [o, p, q, e] = [P2(mid, 0.05, 0.05), P2(a, r, 0.02), P2(mid, r * 1.02, 0.1), P2(b, r, 0.02)]; P.tri(L.pale, [o, p, q]); P.tri(L.pale, [o, q, e], { tint: "#e6ddd0" }); }
  f.boss(L.pale, [c, z], [[0.12, 0.02], [0.12, 0.08], [0.05, 0.11], [0, 0.11]], { sides: P.phone ? 8 : 14 });
  f.sweep(L.pale, arc(c, z, r, 180, 0, P.phone ? 6 : 16), [[0, 0], [0, 0.1], [0.06, 0.13], [0.09, 0.11], [0.16, 0.13], [0.16, 0]], { round: true });
  f.box(L.pale, c - 0.8, c + 0.8, 100.84, 100.93, 0, 0.12); keystone(f, c, z + r - 0.04, z + r + 0.2, 0.2, 0.17);
}

/** The middle of the front, with three arches, the balcony, and the gable above. */
function middle(P, view, n) {
  const f = P.wall(B, [EAST + 0.15, 0], [EAST + 0.15, 1]), M = -10.135, half = P.phone ? 5 : 12, arches = [[M, 1.32, 95.1, 96.3, 96.955], [-11.78, 0.5, 95.1, 96.3, 96.545], [-8.47, 0.54, 95.1, 96.3, 96.565]], doors = [[M, 1.08, 98.6, 101.05], [-11.81, 0.57, 98.6, 101.0], [-8.47, 0.54, 98.6, 101.0]], attic = [[-11.085, 0.83], [-9.17, 0.84]];
  const top = [[G0 + 0.24, 104.9], [G1 - 0.22, 104.9], [G1 - 0.22, 106.72], [-8.2, 106.72], [-9.33, 107.72], [-10.93, 107.72], [-12.05, 106.72], [G0 + 0.24, 106.72]];
  brickWall(P, f, L.brick, G0, G1, 94.1, 104.95, [...arches.map(([c, w, a, b, e]) => outline(c, w, a, b, e, n)), ...doors.map(([c, w, a, b]) => outline(c, w, a, b, b)), ...attic.map(([c, w]) => outline(c, w, 102.86, 103.79, 104.2, n))]);
  const eye = arc(M + 0.03, 106.15, 0.33, 0, 360, P.plain ? 8 : 20).slice(0, -1); f.sheet(L.brick, top, 0, { holes: [eye] }); f.sheet(L.glass, eye, -0.1); if (!P.light) { f.sweep(L.red, eye, [[-0.12, 0], [-0.12, 0.04], [0.02, 0.05], [0.02, -0.1]].map(([a, d]) => [a, d]), { closed: true, round: true }); f.sweep(L.white, eye, [[0.02, -0.1], [0.02, -0.06], [0.07, -0.06], [0.07, -0.1]], { closed: true, round: true }); }
  f.field(L.plinth, G0 - 0.06, G1 + 0.06, FOOT, 94.0, { d: 0.06 }); line(f, L.stone, G0 - 0.02, G1 + 0.02, 94.0, [[0, 0.06], [0, 0.1], [0.1, 0.1], [0.18, 0.02], [0.2, 0]]);
  for (const [u, w] of [[G0, [EAST - 1.2, EAST + 0.15]], [G1, [EAST - 1.2, EAST + 0.15]]]) { const s = u === G0 ? P.wall(B, [w[0], u], [w[1], u]) : P.wall(B, [w[1], u], [w[0], u]); s.field(L.brick, 0, s.long, 94, 102.7); s.field(L.plinth, u === G0 ? 0 : -0.06, s.long + (u === G0 ? 0.06 : 0), FOOT, 94.0, { d: 0.06 }); s.box(L.stone, 0, s.long, 94, 94.1, 0, 0.1); }
  arches.forEach(([c, w, a, b, e], i) => { sash(P, f, c, w, a, b, e, { cross: 96.3, lights: i ? 1 : 2, view: view(), fan: !i && !P.phone, frame: 0.06 }); if (!P.light) { const r = w / 2; f.solid({ ...L.brick, color: "#eedfd8" }, [...arc(c, b, r + 0.27, 0, 180, half), ...arc(c, b, r + 0.01, 180, 0, half)], 0, 0.03, { edge: L.red, uv: around(L.brick, c, b) }); f.sweep(L.red, arc(c, b, r + 0.27, 180, 0, half), [[0, 0], [0, 0.07], [0.07, 0.07], [0.08, 0]], { round: true, tint: "#a55843" }); keystone(f, c, e - 0.02, e + 0.38, i ? 0.22 : 0.3, 0.12); line(f, L.stone, c - r - 0.12, c + r + 0.12, 94.92, SILL); } });
  if (!P.light) {
    for (const [a, b] of [[G0, -12.32], [-11.24, -11.08], [-9.2, -9.02], [-7.92, G1]]) { f.box(L.pale, a, b, 96.2, 96.34, 0, 0.05); f.box(L.pale, a, b, 95.0, 95.12, 0, 0.05); }
    for (const [a, b] of [[G0, -12.45], [-11.35, -11.05], [-9.2, -8.95], [-7.95, G1]]) f.box(L.pale, a, b, 99.97, 100.13, 0, 0.04);
    for (const [a, b] of [[G0, -12.27], [-8.03, G1]]) f.box(L.pale, a, b, 100.95, 101.1, 0, 0.04);
    // Sunken fields under the two narrow windows.
    if (!P.phone) for (const c of [-11.78, -8.47]) { f.pane(L.red, c - 0.4, c + 0.4, 94.42, 94.74, 0.004, { tint: "#7d4335" }); f.ring(L.red, c - 0.46, c + 0.46, 94.36, 94.8, 0.06, 0, 0.03); }
    for (const [a, b] of [[G0, G0 + 0.4], [G1 - 0.4, G1]]) for (const z of [102.68, 103.9, 104.86]) f.box(L.pale, a, b, z, z + 0.15, 0, 0.04);
    f.box(L.pale, G0, -11.7, 102.68, 102.83, 0, 0.05); f.box(L.pale, -10.5, -9.75, 102.68, 102.83, 0, 0.05); f.box(L.pale, -8.55, G1, 102.68, 102.83, 0, 0.05);
  }
  doors.forEach(([c, w, a, b], i) => { sash(P, f, c, w, a, b, b, { cross: 100.18, lights: i ? 1 : 2, view: [4, 7, 5][i], frame: 0.06 }); if (P.light) return; const o = 0.17; f.solid(L.stone, [[c - w / 2 - o, a], [c + w / 2 + o, a], [c + w / 2 + o, b + o], [c - w / 2 - o, b + o]], 0, 0.06, { holes: [[[c - w / 2, a - 0.0], [c + w / 2, a - 0.0], [c + w / 2, b], [c - w / 2, b]].map(([u, z]) => [u, max(z, a + 0.001)])] }); if (!P.phone) f.ring(L.pale, c - w / 2 - o, c + w / 2 + o, a, b + o, 0.05, 0.06, 0.085); keystone(f, c, b, b + 0.24, 0.2, 0.12); });
  attic.forEach(([c, w]) => { sash(P, f, c, w, 102.86, 103.79, 104.2, { cross: 103.75, view: view(), frame: 0.05 }); if (P.light) return; line(f, L.stone, c - 0.66, c + 0.66, 102.7, SILL); const r = w / 2; f.solid({ ...L.brick, color: "#eedfd8" }, [...arc(c, 103.79, r + 0.33, 0, 180, half), ...arc(c, 103.79, r + 0.01, 180, 0, half)], 0, 0.03, { edge: L.red, uv: around(L.brick, c, 103.79) }); f.sweep(L.stone, arc(c, 103.79, r + 0.33, 180, 0, half), [[0, 0], [0, 0.07], [0.05, 0.09], [0.07, 0]], { round: true }); keystone(f, c, 104.2, 104.72, 0.26, 0.13); for (const s of [-1, 1]) { f.box(L.pale, c + s * (r + 0.17) - 0.17, c + s * (r + 0.17) + 0.17, 103.72, 103.95, 0, 0.06); f.boss(L.pale, [c + s * (r + 0.36), 103.74], [[0.05, 0], [0.05, 0.07], [0, 0.1]], { sides: 8 }); } });
  if (P.light) { f.box(L.pale, G0 - 0.2, G1 + 0.25, 98.13, 98.55, 0, 1.4); f.box(L.pale, -10.93, -9.33, 107.55, 108.7, -0.35, 0.05); return; }

  // Over the balcony's doors: a ledge at each side on scrolled brackets, and in the middle a higher one with a curved pediment.
  const ledge = [[0, 0], [0, 0.1], [0.06, 0.12], [0.08, 0.2], [0.16, 0.24], [0.2, 0.3], [0.27, 0.31], [0.3, 0]];
  for (const [a, b] of [[-12.65, -11.05], [-9.22, -7.6]]) { line(f, L.pale, a, b, 101.5, ledge); for (const u of [a + 0.17, b - 0.12]) bracket(f, u, 0.15, 101.5, 0.45, 0.24); f.boss(L.pale, [a < -11 ? a + 0.2 : b - 0.2, 101.87], [[0.09, 0], [0.09, 0.16], [0, 0.18]], { sides: 10 }); }
  line(f, L.pale, -11.05, -9.22, 101.32, [[0, 0], [0, 0.05], [0.42, 0.06], [0.44, 0]]); line(f, L.pale, -11.22, -9.05, 101.76, ledge); f.sweep(L.pale, arc(M, 101.42, 1.0, 152, 28, half), [[-0.12, 0], [-0.12, 0.08], [-0.04, 0.14], [0, 0.24], [0.08, 0.27], [0.1, 0]], { round: true }); f.solid(L.stone, [...arc(M, 101.42, 0.92, 28, 152, half)], 0, 0.06);
  balcony(P, f, M);

  // The cornice below the gable, with its small brick brackets.
  line(f, L.red, G0 - 0.02, G1 + 0.02, 105.18, [[0, 0], [0, 0.08], [0.06, 0.1], [0.08, 0.15], [0.15, 0.17], [0.17, 0]]); line(f, L.iron, G0 - 0.2, G1 + 0.2, 105.35, [[0, 0], [0, 0.24], [0.07, 0.26], [0.09, 0]]);
  if (!P.phone) for (let u = G0 + 0.05; u < G1; u += 0.155) if (abs(u - (G0 + 0.52)) > 0.3 && abs(u - (G1 - 0.5)) > 0.3) f.box(L.red, u, u + 0.075, 105.02, 105.18, 0, 0.1);
  // Two pilasters at the gable's foot, a quarter of a shell beside each, stones that step up under its slopes, and the coping.
  for (const s of [-1, 1]) {
    const u = s < 0 ? -12.315 : -7.925, mirror = (v) => M + s * v * -1, X = (v) => (s < 0 ? v : 2 * M - v);
    f.box(L.pale, u - 0.24, u + 0.24, 104.42, 106.5, 0, 0.13); f.box(L.pale, u - 0.2, u + 0.2, 104.3, 104.42, 0, 0.09); if (!P.phone) { f.ring(L.stone, u - 0.13, u + 0.13, 104.6, 105.1, 0.03, 0.13, 0.15); f.ring(L.stone, u - 0.13, u + 0.13, 105.55, 106.35, 0.03, 0.13, 0.15); }
    line(f, L.pale, u - 0.27, u + 0.27, 106.5, [[0, 0], [0, 0.15], [0.05, 0.17], [0.08, 0.24], [0.16, 0.27], [0.24, 0.28], [0.26, 0]]); line(f, L.pale, u - 0.27, u + 0.27, 105.44, [[0, 0], [0, 0.18], [0.06, 0.2], [0.08, 0]]);
    const c = u + s * 0.24, ring = s < 0 ? [[c, 105.44], ...arc(c, 105.44, 0.46, 90, 180, 6)] : [[c, 105.44], ...arc(c, 105.44, 0.46, 0, 90, 6)]; f.solid(L.pale, ring, -0.05, 0.05); f.sweep(L.pale, s < 0 ? arc(c, 105.44, 0.42, 180, 90, 6) : arc(c, 105.44, 0.42, 90, 0, 6), [[0, 0], [0, 0.1], [0.08, 0.12], [0.1, 0]], { round: true });
    const path = [[X(-12.05), 106.62], [X(-11.95), 106.74], [X(-10.93), 107.7]]; f.sweep(L.pale, s < 0 ? path : path.reverse(), [[-0.22, 0], [-0.22, 0.07], [-0.1, 0.09], [-0.08, 0.14], [0.02, 0.17], [0.05, 0.22], [0.1, 0.2], [0.1, -0.3]], {});
    for (const [a, b, z0, z1] of [[-12.07, -11.72, 105.45, 105.95], [-12.07, -11.85, 105.95, 106.22], [-12.07, -11.5, 106.22, 106.5], [-11.8, -11.2, 106.5, 106.8], [-11.5, -10.95, 106.8, 107.1], [-11.1, -9.7, 107.1, 107.45]]) { const [p, q] = [X(a), X(b)].sort((g, h) => g - h); if (z1 < 107.2 || s < 0) f.box(L.pale, z1 < 107.2 ? p : -10.95, z1 < 107.2 ? q : -9.32, z0 + 0.006, z1 - 0.006, 0, 0.03, { tint: "#f4ecdf" }); }
  }
  // The small house on top with the gilded medallion.
  line(f, L.pale, -11.05, -9.21, 107.5, [[0, 0], [0, 0.12], [0.08, 0.2], [0.14, 0.22], [0.2, 0.2], [0.22, 0]]); f.solid(L.pale, [[-10.86, 107.66], [-9.41, 107.66], [-9.41, 108.35], ...arc(M, 108.2, 0.7, 12, 168, half), [-10.86, 108.35]], -0.4, 0.06);
  f.sweep(L.pale, [[-10.98, 108.34], ...arc(M, 108.2, 0.72, 168, 12, half), [-9.29, 108.34]], [[0, -0.4], [0, 0.1], [0.05, 0.14], [0.08, 0.2], [0.13, 0.22], [0.16, 0.2], [0.17, -0.4]], { round: true });
  f.sweep(L.gold, arc(M, 108.05, 0.32, 360, 0, P.phone ? 10 : 24).slice(0, -1), [[-0.06, 0.06], [-0.05, 0.1], [0, 0.12], [0.05, 0.09], [0.05, 0.06]], { closed: true, round: true }); flower(P, f, M, 108.05, 0.24, 0.07, L.gold);
}

/** The balcony on four stone brackets, with its corner posts and the wrought-iron railing. */
function balcony(P, f, M) {
  const [a, b] = [-13.05, -7.17];
  for (const [z0, z1, e, d] of [[98.13, 98.24, 0.14, 1.2], [98.24, 98.36, 0.07, 1.29], [98.36, 98.47, 0.03, 1.36], [98.47, 98.56, 0, 1.42]]) f.box(L.pale, a + e, b - e, z0, z1, 0, d);
  for (const u of [-12.4, -11.25, -9.1, -7.95]) f.sweep(L.pale, [[u - 0.15, 98.13], [u + 0.15, 98.13]], [[-0.98, 0], [-0.98, 0.1], [-0.92, 0.2], [-0.8, 0.24], [-0.68, 0.22], [-0.56, 0.3], [-0.42, 0.52], [-0.28, 0.82], [-0.18, 1.0], [-0.08, 1.05], [0, 1.05], [0, 0]]);
  const inner = f, post = (u0, u1) => { inner.box(L.pale, u0, u1, 98.56, 99.7, 0.98, 1.38); inner.box(L.pale, u0 - 0.05, u1 + 0.05, 99.7, 99.82, 0.93, 1.43); inner.box(L.pale, u0 - 0.03, u1 + 0.03, 98.56, 98.7, 0.95, 1.41); };
  post(a + 0.06, a + 0.46); post(b - 0.46, b - 0.06);
  // The railing: three rails, thin bars, and scrolls in every field.
  const rail = (p, q, n) => {
    const X = (t, z) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z], long = hypot(q[0] - p[0], q[1] - p[1]), G = ([u, d, z]) => f.at(u, d, z), id = (v) => v, bar = (list, r, s = 4) => P.rod(id, L.iron, list.map(G), r, { sides: s, ends: false });
    for (const z of [98.66, 99.62]) bar([X(0, z), X(1, z)], 0.017, P.phone ? 4 : 6); bar([X(0, 99.45), X(1, 99.45)], 0.01);
    for (let i = 0; i <= n * (P.phone ? 2 : 1); i++) bar([X(i / (n * (P.phone ? 2 : 1)), 98.66), X(i / (n * (P.phone ? 2 : 1)), 99.62)], 0.011);
    if (P.phone) return;
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) / n, w = long / n, curl = (s, z, k, r, turns = 1.35) => Array.from({ length: 13 }, (_, j) => { const t = j / 12, g = r * (1 - 0.72 * t), h = -PI / 2 + t * turns * 2 * PI; return X(c + (s * (w * 0.25 - g * cos(h) * 1)) / long, z + k * (r + g * sin(h))); });
      for (const s of [-1, 1]) { bar([X(c, 98.68), X(c + (s * w * 0.06) / long, 98.95), X(c + (s * w * 0.34) / long, 99.2), X(c + (s * w * 0.42) / long, 99.44)], 0.008); bar(curl(s, 98.7, 1, w * 0.17), 0.008); bar(curl(s, 99.42, -1, w * 0.13), 0.007); }
      bar([X(c, 98.68), X(c, 99.45)], 0.008); bar(Array.from({ length: 9 }, (_, j) => X(c + (w * 0.09 * cos((j / 8) * 2 * PI)) / long, 99.535 + 0.06 * sin((j / 8) * 2 * PI))), 0.006);
    }
  };
  rail([a + 0.46, 1.2], [b - 0.46, 1.2], 8); rail([a + 0.24, 0.02], [a + 0.24, 0.98], 2); rail([b - 0.24, 0.02], [b - 0.24, 0.98], 2);
}

/** A dormer in stone with a rounded top. Its cheeks are slate, and its roof is lead. */
function stoneDormer(P, c) {
  const f = P.wall(B, [EAST - 0.05, 0], [EAST - 0.05, 1]), back = (z) => -(z - 102.75) / 0.712, N = P.phone ? 5 : 12, w = 0.62;
  if (P.light) { f.box(L.pale, c - w, c + w, 102.7, 104.9, -3, 0.05); return; }
  const hole = [[c - 0.3, 102.8], [c + 0.3, 102.8], [c + 0.3, 104.05], [c - 0.3, 104.05]];
  f.solid(L.pale, [[c - w, 102.7], [c + w, 102.7], [c + w, 104.45], [c - w, 104.45]], -0.2, 0.04, { holes: [hole] }); sash(P, f, c, 0.6, 102.8, 104.05, 104.05, { cross: 103.62, deep: 0.1, view: 7, frame: 0.045 });
  for (const s of [-1, 1]) {
    f.box(L.pale, c + s * 0.46 - 0.09, c + s * 0.46 + 0.09, 102.95, 104.1, 0.04, 0.09); bracket(f, c + s * 0.46, 0.18, 104.42, 0.3, 0.2); f.boss(L.pale, [c + s * 0.74, 102.98], [[0.17, -0.1], [0.17, 0.02], [0.1, 0.05], [0.05, 0.02], [0, 0.05]], { sides: 10 }); f.boss(L.pale, [c + s * 0.72, 104.05], [[0.09, -0.05], [0.09, 0.05], [0, 0.07]], { sides: 8 });
    const u = c + s * (w - 0.04), q = [[-0.2, 102.7], [-0.2, 104.5], [back(104.5), 104.5], [back(102.7) - 0.01, 102.7]].map(([d, z]) => f.at(u, d, z)); P.quad(L.slate, s < 0 ? q : [...q].reverse());
  }
  line(f, L.pale, c - w - 0.12, c + w + 0.12, 104.42, [[0, 0], [0, 0.08], [0.06, 0.1], [0.08, 0.18], [0.14, 0.2], [0.16, 0]]);
  // The rounded top, and the same curve carried back to the roof.
  const r = 0.86, z = 104.32, curve = arc(c, z, r, 158, 22, N), top = (p) => p[1]; f.solid(L.pale, [[c - 0.78, 104.56], [c + 0.78, 104.56], ...[...curve].reverse().map(([u, y]) => [u, max(104.56, y)])], -0.15, 0.03);
  f.sweep(L.pale, curve, [[-0.1, 0], [-0.1, 0.08], [-0.03, 0.1], [0, 0.18], [0.07, 0.2], [0.09, 0]], { round: true }); if (!P.phone) f.sweep(L.stone, arc(c, z + 0.1, 0.52, 155, 25, N), [[0, 0.03], [0, 0.06], [0.05, 0.06], [0.05, 0.03]], { round: true });
  curve.slice(1).forEach((q, i) => { const p = curve[i]; P.quad(L.lead, [f.at(p[0], 0, top(p) + 0.08), f.at(q[0], 0, top(q) + 0.08), f.at(q[0], back(top(q) + 0.08) - 0.05, top(q) + 0.08), f.at(p[0], back(top(p) + 0.08) - 0.05, top(p) + 0.08)]); });
  f.box(L.pale, c - 0.09, c + 0.09, 105.2, 105.3, -0.1, 0.12);
}

/** The sides that face the courtyard, the gateway and the extension. Their windows are plainer. */
function others(P, view, n) {
  const walls = [
    [P.wall(B, [WEST, 0], [WEST, -1]), -NORTH, 17.6, [1.0, 3.9, 6.9, 9.9, 13.2, 16.2], [13.2]],
    [P.wall(B, [0, SOUTH], [1, SOUTH]), 37.65, EAST, [39.35], []],
    [P.wall(B, [0, NORTH], [-1, NORTH]), -EAST, -WEST, [-36.4, -32.4], []],
  ];
  walls.forEach(([f, a, b, axes, blind], i) => {
    const w = 1.0, look = i ? L.brick : L.back, open = axes.filter((c) => !blind.includes(c));
    brickWall(P, f, look, a, b, 94.1, 102.2, open.flatMap((c) => [outline(c, w, 95.1, 97.02, 97.17, n), outline(c, w, 98.76, 100.68, 100.83, n)]));
    f.field(L.plinth, a - 0.06, b + 0.06, FOOT, 94.0, { d: 0.06 }); line(f, L.stone, a, b, 94.0, [[0, 0.06], [0, 0.1], [0.1, 0.1], [0.18, 0.02], [0.2, 0]], { ends: false });
    line(f, L.stone, a, b, 98.5, LEDGE, { ends: false }); line(f, L.pale, a, b, 102.1, CORNICE, { ends: false });
    for (const c of axes) for (const [z0, zs, zt, cross] of [GROUND, FIRST]) {
      if (blind.includes(c)) { if (!P.light) f.solid({ ...look, color: "#d2bcb8" }, outline(c, w, z0, zs, zt, n), 0, 0.012); } else sash(P, f, c, w, z0, zs, zt, { cross, view: view() });
      if (!P.light) { brickArch(P, f, c, w, zs, zt); line(f, L.stone, c - 0.68, c + 0.68, z0 - 0.27, SILL); }
    }
  });
  quoins(P, walls[1][0], EAST, -1, 94.2, 102.05); quoins(P, walls[2][0], -EAST, 1, 94.2, 102.05); quoins(P, walls[0][0], -NORTH, 1, 94.2, 102.05); quoins(P, walls[2][0], -WEST, -1, 94.2, 102.05);
}

const EDGE = 102.72, TOP = 108.2, R = { e: EAST + 0.36, w: WEST - 0.36, s: SOUTH - 0.34, n: NORTH + 0.36, x: 36.1, y0: -15.9, y1: -3.6 };
function roofs(P) {
  const up = (from, to) => (TOP - EDGE) / abs(to - from), E = (x) => EDGE + (R.e - x) * up(R.e, R.x), W = (x) => EDGE + (x - R.w) * up(R.w, R.x), S = (x, y) => EDGE + (y - R.s) * up(R.s, R.y0), N = (x, y) => EDGE + (R.n - y) * up(R.n, R.y1), step = { step: 2.2 }, a = [R.x, R.y0], b = [R.x, R.y1];
  P.plate(B, L.tiles, [[R.e, R.s], [R.e, R.n], b, a], E, { ...step, along: [-1, 0] }); P.plate(B, L.tiles, [[R.w, R.n], [R.w, R.s], a, b], W, { ...step, along: [1, 0] });
  P.plate(B, L.tiles, [[R.w, R.s], [R.e, R.s], a], S, { ...step, along: [0, 1] }); P.plate(B, L.tiles, [[R.e, R.n], [R.w, R.n], b], N, { ...step, along: [0, -1] });
  // The roof behind the gable, and the brick cheeks below it.
  const M = -10.135, high = 107.55, low = 105.35, slope = (high - low) / 2.75, side = (x, y) => high - abs(y - M) * slope, reach = (z) => R.e - (z - EDGE) / up(R.e, R.x);
  for (const s of [-1, 1]) {
    P.plate(B, L.tiles, [[EAST, M], [EAST, M + s * 2.9], [reach(low), M + s * 2.9], [reach(high), M]], side, { ...step, along: [0, -s] });
    const y = s < 0 ? G0 : G1, f = s < 0 ? P.wall(B, [0, y], [1, y]) : P.wall(B, [0, y], [-1, y]), X = (x) => (s < 0 ? x : -x), ring = [[X(EAST + 0.15), 102.6], [X(EAST + 0.15), 105.25], [X(reach(105.25)), 105.25], [X(reach(102.6)), 102.6]]; f.sheet(L.brick, s < 0 ? [...ring].reverse() : ring);
    if (!P.light) f.box(L.iron, min(X(EAST + 0.3), X(39.8)), max(X(EAST + 0.3), X(39.8)), 105.24, 105.33, 0, 0.18);
  }
  if (P.light) return;
  const cap = { ...L.tiles, picture: undefined, kind: 7, color: "#7c5346" }, sides = P.phone ? 5 : 8;
  for (const list of [[[...a, TOP], [...b, TOP]], [[...a, TOP], [R.e, R.s, EDGE]], [[...a, TOP], [R.w, R.s, EDGE]], [[...b, TOP], [R.e, R.n, EDGE]], [[...b, TOP], [R.w, R.n, EDGE]], [[EAST - 0.3, M, high], [reach(high), M, high]]]) P.rod(B, cap, list, 0.11, { sides });
  // Gutters, and the low rails that hold back the snow.
  for (const list of [[[R.e, R.s], [R.e, G0]], [[R.e, G1], [R.e, R.n]], [[R.w, R.s], [R.w, R.n]], [[R.w, R.n], [R.e, R.n]], [[37.7, R.s], [R.e, R.s]]]) P.rod(B, L.zinc, list.map(([x, y]) => [x, y, EDGE - 0.02]), 0.075, { sides });
  if (!P.phone) for (const [p, q] of [[SOUTH, -17.2], [-15.6, G0], [G1, -4.7], [-2.9, NORTH]]) for (const z of [0.1, 0.2]) { P.rod(B, L.iron, [[EAST + 0.12, p, EDGE + 0.17 + z], [EAST + 0.12, q, EDGE + 0.17 + z]], 0.012, { sides: 4 }); if (z > 0.15) for (let y = p; y <= q; y += 0.5) P.rod(B, L.iron, [[EAST + 0.12, y, EDGE + 0.15], [EAST + 0.12, y, EDGE + 0.4]], 0.01, { sides: 4, ends: false }); }
  // Dormers of metal and glass toward the courtyard and the gateway.
  for (const y of [-3.4, -5.9, -8.5, -11.6, -14, -16.3]) glassDormer(P, P.wall(B, [28.95, 0], [28.95, -1]), -y, 0.72);
  for (const x of [33, 38.6]) glassDormer(P, P.wall(B, [0, 0.55], [-1, 0.55]), -x, 1.09);
}
/** A dormer with a pane in front, metal cheeks and a roof that is almost flat. `slope` is how steep the roof is that it stands in. */
function glassDormer(P, f, c, slope) {
  const w = 0.75, z0 = 103.0, z1 = 104.75, back = (z) => -(z - z0) / slope - 0.1;
  f.box(L.steel, c - w, c + w, z0 - 0.2, z1, -0.1, 0, { skip: "f" }); f.pane(L.glass, c - w + 0.07, c + w - 0.07, z0 + 0.08, z1 - 0.1, 0.004); if (!P.phone) { f.ring(L.steel, c - w, c + w, z0 - 0.05, z1, 0.09, 0, 0.05); f.box(L.steel, c - 0.03, c + 0.03, z0, z1, 0, 0.04, { skip: "tb" }); } else f.ring(L.steel, c - w, c + w, z0 - 0.05, z1, 0.09, 0, 0.03);
  for (const s of [-1, 1]) { const q = [[0, z0 - 0.2], [0, z1], [back(z1) - 0.1, z1], [back(z0), z0 - 0.2]].map(([d, z]) => f.at(c + s * w, d, z)); P.quad(L.lead, s < 0 ? q : [...q].reverse()); }
  const q = [[-w - 0.06, 0.1], [w + 0.06, 0.1], [w + 0.06, back(z1) - 0.15], [-w - 0.06, back(z1) - 0.15]]; P.quad(L.steel, q.map(([u, d]) => f.at(c + u, d, z1 + 0.05 + (d < 0 ? 0.06 : 0))), { tint: "#aeb4b7" }); f.box(L.steel, c - w - 0.06, c + w + 0.06, z1 - 0.03, z1 + 0.05, -0.05, 0.1, { skip: "lr" });
}

const JOINTS = [94.32, 95.1, 95.9, 96.7, 97.5, 98.28, 99.08, 99.87, 100.67, 101.43, 102.23, 103.05];
/** A front of glass panels with open joints, held by small clamps. `windows` are [u0, u1, z0, z1, w], where `w` is the part of the width that opens, on the left if it is above 0 and otherwise on the right. */
function panels(P, f, u0, u1, uprights, windows, chance, { foot = FOOT, clamps = true } = {}) {
  if (P.light) { f.pane(L.panel, u0, u1, foot, 103.05); for (const [a, b, z0, z1] of windows) f.pane(L.glass, a, b, z0, z1, 0.02); return; }
  const us = [u0, ...uprights, u1], g = 0.008;
  f.field(L.deep, u0, u1, foot, 103.05, { d: -0.05, holes: windows.map((w) => w.slice(0, 4)), step: 3 });
  for (let j = 0; j + 1 < JOINTS.length; j++) for (let i = 0; i + 1 < us.length; i++) {
    // Each panel is cut around the windows that reach into it.
    let list = [[[us[i] + g, JOINTS[j] + g], [us[i + 1] - g, JOINTS[j] + g], [us[i + 1] - g, JOINTS[j + 1] - g], [us[i] + g, JOINTS[j + 1] - g]]];
    for (const [a, b, z0, z1] of windows) list = list.flatMap((r) => { const mid = cut(cut(r, (p) => p[0] - a), (p) => b - p[0]); return [cut(r, (p) => a - p[0]), cut(r, (p) => p[0] - b), cut(mid, (p) => z0 - p[1]), cut(mid, (p) => p[1] - z1)].filter((q) => q.length > 2 && (max(...q.map((p) => p[0])) - min(...q.map((p) => p[0]))) * (max(...q.map((p) => p[1])) - min(...q.map((p) => p[1]))) > 1e-4); });
    const tint = tone(L.panel.color, 0.92 + chance() * 0.14); for (const r of list) f.sheet(L.panel, r, 0, { tint });
    if (clamps && !P.phone) for (let u = us[i] + 0.32; u < us[i + 1] - 0.1; u += 0.68) if (!windows.some(([a, b, z0, z1]) => u > a - 0.05 && u < b + 0.05 && JOINTS[j] > z0 - 0.02 && JOINTS[j] < z1 + 0.02)) f.box(L.iron, u - 0.045, u + 0.045, JOINTS[j] - 0.03, JOINTS[j] + 0.03, -0.02, 0.018);
  }
  for (const [a, b, z0, z1, w = 0.5] of windows) {
    const c = w > 0 ? a + (b - a) * w : b + (b - a) * w, open = w > 0 ? [a, c] : [c, b], shut = w > 0 ? [c, b] : [a, c];
    f.reveal(L.deep, ...open, z0, z1, 0, 0.32); f.pane(L.rooms, open[0] + 0.05, open[1] - 0.05, z0 + 0.05, z1 - 0.05, -0.28, { part: room(floor(chance() * 8)) }); f.ring(L.steel, open[0] + 0.03, open[1] - 0.03, z0 + 0.03, z1 - 0.03, 0.06, -0.3, -0.22, { tint: "#f2f4f5" });
    f.pane(L.glass, shut[0], shut[1], z0, z1, 0, { tint: "#33454f" });
  }
  f.box(L.deep, u0, u1, 103.05, 103.13, -0.3, 0.03);
}

function extension(P, chance) {
  const [x0, x1, y0, y1] = [23.5, WEST, -24.3, -17.7], ROOF = 103.05, levels = [[94.32, 95.9], [97.5, 99.08], [100.67, 102.23]];
  // The narrow tower of glass toward the courtyard. Its windows run around the corner.
  const north = P.wall(B, [0, y1], [-1, y1]), west = P.wall(B, [x0, 0], [x0, -1]), south = P.wall(B, [0, y0], [1, y0]);
  panels(P, north, -28.35, -x0, [-26.57], levels.map(([a, b]) => [-26.52, -x0, a, b, 0.5]), chance); north.box(L.deep, -WEST, -28.35, FOOT, 103.1, -0.3, -0.12, { skip: "b" });
  panels(P, west, -y1, -y0, [20.9], levels.map(([a, b]) => [-y1, -y1 + 1.5, a, b, -0.001]), chance); panels(P, south, x0, 29, [26.2], levels.map(([a, b]) => [26.6, 28.4, a, b, 0.5]), chance);
  P.plate(B, L.lilac, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ROOF, { step: 3 });
  // The part toward the street, with a plinth of plaster and fifteen windows.
  const [E, W0, S] = [37.65, 29.0, -36.15], f = P.wall(B, [E, 0], [E, 1]), rows = [[95.1, 96.35], [98.05, 99.4], [101.0, 102.32]], wins = [[-35.25, -34.0, 0.5], [-32.4, -31.15, 0.5], [-29.6, -28.4, -0.45], [-26.6, -25.35, -0.35], [-23.6, -22.3, -0.5]];
  panels(P, f, S, SOUTH, [-33.2, -30.4, -27.5, -24.5], rows.flatMap(([a, b]) => wins.map(([u, v, w]) => [u, v, a, b, w])), chance);
  f.box(L.lilac, S, SOUTH, FOOT, 94.2, -0.1, 0.05);
  const back = P.wall(B, [W0, 0], [W0, -1]); panels(P, back, -y0, -S, [27.3, 30.3, 33.3], rows.flatMap(([a, b]) => [25.4, 28.3, 31.4, 34.2].map((u) => [u, u + 1.25, a, b, 0.5])), chance, { foot: 90.6 });
  P.wall(B, [W0, S], [E, S]).sheet(L.brick, [[0, 91], [E - W0, 91], [E - W0, 103.1], [4.2, 105.05], [0, 103]]);
  const ridge = 33.2, up = (x) => (x < ridge ? 103.0 + ((x - W0) * 2.05) / (ridge - W0) : 103.1 + ((E - x) * 1.95) / (E - ridge)), z = -20.2;
  P.plate(B, L.gray, [[W0 - 0.1, S], [ridge, S], [ridge, z], [W0 - 0.1, SOUTH]], up, { step: 2.2, along: [1, 0] }); P.plate(B, L.gray, [[ridge, S], [E + 0.1, S], [E + 0.1, SOUTH], [ridge, z]], up, { step: 2.2, along: [-1, 0] });
  if (P.light) return;
  P.rod(B, L.slate, [[ridge, S, up(ridge)], [ridge, z, up(ridge)]], 0.1, { sides: 6 });
  for (const [x, y] of [[31.4, -32], [35.2, -26.3], [35.4, -30.4], [31.2, -26.6]]) { const e = 0.5, r = [[x - e, y - 0.6], [x + e, y - 0.6], [x + e, y + 0.6], [x - e, y + 0.6]]; P.plate(B, L.steel, r, (a) => up(a) + 0.07, { tint: "#8b9296" }); P.plate(B, L.glass, r.map(([a, b]) => [x + (a - x) * 0.8, y + (b - y) * 0.84]), (a) => up(a) + 0.09); }
}
