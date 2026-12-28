// The tower of St. Johannes in Oelde: a square foot with stepped buttresses, the main door in its deep arch, three clocks, and on top an eight-sided belfry between four turrets of dark sandstone.
// Its heights and widths were read from two photos whose cameras were worked out from corners on the map and in the state's 3D mesh.
import { pen, smooth } from "./oelde-rathaus-kit.mjs";
import { age, bent, buttress, carve, course, crocket, finial, foil, gablet, J, ledge, light, mold, pierced, pinnacle, pointed, recess, regular, side, spandrel, spire, spotOn, turnedAt } from "./oelde-gotik-kit.mjs";
import { L } from "./oelde-johannes-steine.mjs";
import { ball, box, egg, join, rod } from "./sculpt.mjs";

const { PI, abs, cos, hypot, max, min, sin } = Math;
/** The middle of the tower, and how far its walls stand from it: the square foot, and the belfry with its eight sides. */
export const TOWER = { x: -18.89, y: 2.69 };
const FOOT = 4.5, BELL = 4.285, HALF = BELL * Math.tan(PI / 8), LOW = 88.2, TOP = 114.35, GALLERY = 126;
/** The wall that looks toward `deg` (0 is east, 90 north), `far` meters from the middle of the tower. On it, `u` counts from its middle to the right. */
const facing = (P, deg, far) => { const n = [cos((deg * PI) / 180), sin((deg * PI) / 180)], a = [TOWER.x + n[0] * far, TOWER.y + n[1] * far]; return P.wall(J, a, [a[0] - n[1], a[1] + n[0]]); };
const WEST = 180, SOUTH = 270, EAST = 0, NORTH = 90;

export function tower(m, bare, phone) {
  const P = pen(m, { light: bare, phone });
  for (const deg of [WEST, SOUTH, EAST, NORTH]) foot(P, deg);
  crown(P);
  for (let i = 0; i < 8; i++) belfry(P, i * 45);
  for (const deg of [45, 135, 225, 315]) turret(P, deg);
  gallery(P);
  age(m, L.dark.picture, "#524e4b", "#fff5e4", "#85836f");
}

// ---- The square foot ----

const PORTAL = pointed(-0.07, 2.73, LOW, 96.4, 100.55), LANCETS = [-1.38, 1.36].map((c) => pointed(c, 0.98, 103.85, 109.3, 110.62));
const JAMB = [[-0.42, -0.44], [-0.42, -0.36], [-0.37, -0.34], [-0.31, -0.35], [-0.28, -0.24], [-0.19, -0.2], [-0.15, -0.08], [-0.05, -0.05], [0, 0]];
const STAGES = [{ z: 89.35, d: 1.32 }, { z: 94, d: 1.2 }, { z: 100, d: 1.06 }, { z: 106.05, d: 0.92 }, { z: 110, d: 0.62 }];

function foot(P, deg) {
  const f = facing(P, deg, FOOT), west = deg === WEST, low = deg === EAST ? 101.5 : LOW, open = deg === EAST ? [] : west ? [PORTAL, ...LANCETS] : LANCETS, look = { quoin: L.quoin, wall: L.white, stone: L.cap };
  if (P.light) f.field(L.white, -FOOT, FOOT, low, TOP); else {
    if (deg !== EAST && !west) { pierced(P, f, L.low, -3.55, 3.55, LOW, 94.1, []); pierced(P, f, L.white, -3.55, 3.55, 94.1, TOP, open); } else pierced(P, f, L.white, -3.55, 3.55, low, TOP, open);
    for (const s of [-1, 1]) side(P, L.quoin, s < 0 ? [(z) => f.at(-FOOT, 0, z), (z) => f.at(-3.55, 0, z)] : [(z) => f.at(3.55, 0, z), (z) => f.at(FOOT, 0, z)], s < 0 ? 0 : 0.05, s < 0 ? 0.95 : 1, deg === EAST ? low : 105.6, TOP);
  }
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-FOOT, -3.5] : [3.5, FOOT];
    if (deg === EAST) buttress(P, f, look, a + 0.12, b - 0.12, 104, STAGES.slice(-1), { last: 1.25 }); else buttress(P, f, look, a, b, LOW, STAGES, { last: 1.25, narrow: 4 });
    // A small gable at the front of the uppermost stage, and a pinnacle on its slope.
    const c = s * 4, w = 0.38; gablet(P, f, L.dark, c - w, c + w, 110.05, 0.6, 0.1, 0.66, { cap: L.cap });
    pinnacle(P, spotted(f), L.dark, [0.3, c], 0, 0.34, 110.6, 112.7, 115.1, { h: 0.36, rows: 6, leaf: 0.13, top: 0.17, steps: [[111.35, 112.55]] });
  }
  if (deg === EAST) return;
  for (const [a, b] of west ? [[-3.5, -2.86], [2.74, 3.5]] : [[-3.5, 3.5]]) { ledge(P, f, L.cap, a, b, 94.45, 0.16, { high: 0.3 }); ledge(P, f, L.cap, a, b, 89.5, 0.14, { high: 0.14, face: 1.2 }); }
  ledge(P, f, L.cap, -3.5, 3.5, 103.87, 0.22, { high: 0.28 });
  if (!P.light) f.pane(L.ochre, -3.5, 3.5, 103.18, 103.42, 0.012);
  for (const a of LANCETS) lancet(P, f, a, west);
  clock(P, f);
  if (west) portal(P, f);
}
/** A wall as a grid of its own: x stands out from it, and y runs along it. */
const spotted = (f) => ([d, u, z]) => f.at(u, d, z);

/** One of the two slim windows over each other wall. On the west they are walled up around a small window, and on the other sides their upper half has glass. */
function lancet(P, f, a, west) {
  if (P.light) return f.sheet({ kind: 1, color: west ? "#8d6f49" : "#6f6552" }, a.ring(-0.12, 3), 0.02);
  const { c } = a, d = -0.42, inner = a.ring(-0.42, P.phone ? 3 : 6), half = 0.29, split = 107.2, small = pointed(c, 0.27, 104.42, 105.42, 105.95), n = P.phone ? 6 : 12;
  mold(P, f, L.ochre, a, JAMB, { tint: "#efe2cc" });
  // The sloping sill.
  P.quad(L.cap, [f.at(c - 0.98, 0.02, 103.85), f.at(c + 0.98, 0.02, 103.85), f.at(c + 0.6, d, 104.22), f.at(c - 0.6, d, 104.22)], { uv: [[0, 0], [1.9, 0], [1.6, 0.6], [0.3, 0.6]].map((q) => spotOn(L.cap, ...q)) });
  const lights = [-half, half].map((o) => light(c + o, 0.235, west ? 106.55 : split, 109.2, 109.72, 0.07, n)), eye = foil(c, 109.95, 3, 0.07, 0.07, 90, P.phone ? 8 : 18);
  if (west) {
    f.sheet(L.fill, inner, d - 0.05, { holes: P.phone ? [] : [small.ring(0.05, 5)] });
    if (!P.phone) f.solid(L.ochre, a.ring(-0.42, 6, 106.4), d - 0.04, d + 0.05, { holes: [...lights, eye] });
    mold(P, f, L.ochre, small, [[0, d - 0.18], [0, d + 0.06], [0.06, d + 0.08], [0.1, d + 0.16], [0.19, d + 0.17], [0.23, d + 0.1], [0.23, d - 0.02]], { n: P.phone ? 3 : 6 });
    f.sheet(L.leaded, small.ring(0, 5), P.phone ? d + 0.02 : d - 0.17);
  } else {
    f.sheet(L.fill, [[c - 0.56, 104], [c + 0.56, 104], [c + 0.56, split], [c - 0.56, split]], d - 0.02); f.sheet(L.leaded, a.ring(-0.42, P.phone ? 3 : 6, split), d - 0.1);
    f.solid(L.ochre, a.ring(-0.42, 6, split), d - 0.09, d + 0.05, { holes: [...lights, ...(P.phone ? [] : [eye])] });
    f.box(L.ochre, c - 0.055, c + 0.055, 104.2, split, d - 0.02, d + 0.05, { skip: "tb" }); f.box(L.cap, c - 0.56, c + 0.56, split - 0.12, split, d - 0.04, d + 0.09, { skip: "lr" });
  }
}

/** A clock: a black dial in a ring of stone, with golden hands that show ten past ten. */
function clock(P, f) {
  const z = 112.12, r = 0.88, ring = Array.from({ length: P.plain ? 12 : 36 }, (_, i, { length } = { length: P.plain ? 12 : 36 }) => { const a = (i / length) * 2 * PI; return [r * cos(a), z + r * sin(a)]; }), uv = (u, h) => [0.5 + (u / r) * 0.499, 0.5 - ((h - z) / r) * 0.499];
  if (P.light) return f.sheet({ kind: 7, color: "#17181b" }, ring, 0.04);
  // Blocks of ochre stone that the ring was let into.
  if (!P.phone) for (let i = 0; i < 15; i++) { const a = (i / 15) * 2 * PI + 0.2, u = 1.02 * cos(a), h = z + 1.0 * sin(a), w = 0.13 + ((i * 7) % 5) * 0.022; f.pane(L.fill, u - w, u + w, h - 0.12, h + 0.12, 0.008); }
  f.boss(L.ochre, [0, z], [[1.03, 0], [1.03, 0.06], [0.99, 0.09], [0.92, 0.09], [0.88, 0.03]], { sides: P.phone ? 16 : 36 });
  f.sheet(L.dial, ring, 0.035, { uv });
  for (const [deg, l, w, d] of [[305, 0.5, 0.085, 0.07], [60, 0.76, 0.06, 0.09]]) { const a = (deg * PI) / 180, [s, c] = [sin(a), cos(a)]; f.bar(L.gold, [-s * 0.16, z - c * 0.16], [s * l, z + c * l], w, d - 0.02, d); }
  f.boss(L.gold, [0, z], [[0.06, 0.05], [0.06, 0.1], [0, 0.11]], { sides: 8 });
}

/** The main door: a deep arch of many moldings with leaves around it, a window of four lights, two doors, and the church's patron between them. */
function portal(P, f) {
  const a = PORTAL, { c } = a, d = -1.4, n = P.phone ? 6 : 12, w = 1.66;
  if (P.light) { f.sheet({ kind: 1, color: "#a88a5e" }, a.ring(0, 4), 0.02); f.sheet({ kind: 8, color: "#4b5b6f" }, pointed(c, 1.55, 93.1, 96.4, 99.2).ring(0, 4), 0.04); return f.pane({ kind: 7, color: "#4b2b22" }, c - 1.55, c + 1.55, LOW, 92, 0.04); }
  mold(P, f, L.ochre, a, P.phone ? [[-1.07, -1.42], [-0.95, -1.16], [-0.8, -1], [-0.62, -0.9], [-0.5, -0.72], [-0.34, -0.5], [-0.14, -0.2], [0, 0]] : [[-1.07, -1.46], [-1.07, -1.3], [-1.02, -1.27], [-0.97, -1.18], [-0.86, -1.16], [-0.82, -1.02], [-0.75, -0.96], [-0.66, -0.99], [-0.6, -0.95], [-0.57, -0.84], [-0.5, -0.8], [-0.46, -0.68], [-0.39, -0.66], [-0.35, -0.52], [-0.27, -0.47], [-0.22, -0.42], [-0.15, -0.21], [-0.11, -0.12], [-0.05, -0.1], [-0.03, 0], [0, 0]], { n, tint: (j, i, all) => (j >= 9 && j <= 14 && i < all / 3 ? ["#c9c3bd", "#a39d97", "#8b8681", "#a8a29c"][i % 4] : j % 5 === 2 ? "#dcd5cb" : "#ffffff") });
  // The feet of the moldings stand on a plinth.
  const at = (u, e) => [TOWER.x - FOOT - e, TOWER.y - u];
  for (const s of [-1, 1]) { const [p, q] = [at(c + s * 2.8, 0.05), at(c + s * 1.62, -1.32)], g = P.wall(J, ...(s < 0 ? [p, q] : [q, p])); g.box(L.ochre, 0, g.long, LOW, 89.45, -0.6, 0.02, { skip: "b", tint: "#cfc4ae" }); }
  // The hood with its leaves, and the flower on its stem.
  mold(P, f, L.dark, a, [[0, -0.02], [0, 0.1], [0.05, 0.14], [0.13, 0.12], [0.17, 0]], { n, low: 95.9 });
  const W = spotted(f); leaves(P, W, a.edge(0.15, 14, { every: 9, low: 96.3 }), P.phone ? [0, 3, 6, 9, 12] : [0, 2, 4, 6, 8, 10, 12], 0.34);
  for (const s of [-1, 1]) { P.turned(W, L.dark, [0.1, c + s * 2.86], [[0.02, 95.55], [0.13, 95.72], [0.1, 95.86], [0.16, 95.98], [0, 96.02]], { sides: 6 }); }
  P.turned(W, L.dark, [0.12, c], [[0.2, 100.6], [0.1, 100.85], [0.075, 101.4], [0.14, 101.46], [0.08, 101.55]], { sides: P.phone ? 4 : 8 }); finial(P, W, L.dark, [0.12, c, 101.55], 0.33, { rows: [[0.35, 1]] });
  // The window: four lights under two arches, and above them a bent triangle with three foils. The stone between them is a hand's breadth thick, and the glass lies behind it.
  const sill = 93.12, steps = P.phone ? 3 : 8, back = d - 0.08, front = d + 0.02, rib = [[-0.035, front], [-0.02, d + 0.1], [0.02, d + 0.1], [0.035, front]];
  f.sheet(L.story, a.ring(-1.07, n, sill), d - 0.1, { uv: (u, z) => [(u - c + w) / (2 * w), 1 - (z - sill) / 6.3] });
  const plate = (ring, hole, line = true) => { f.solid(L.pale, ring, back, front, { holes: hole ? [hole] : [] }); if (line && !P.phone) f.sweep(L.pale, ring, rib, { closed: true }); };
  for (const o of [-1.17, -0.39, 0.39, 1.17]) { const head = pointed(c + o, 0.39, 96.5, 96.62, 97.26); plate(spandrel(head, light(c + o, 0.33, 96.5, 96.6, 97.18, 0.13, P.phone ? 8 : 18), steps), null, false); if (!P.phone) mold(P, f, L.pale, head, rib, { n: 6 }); }
  for (const s of [-1, 1]) {
    const m = c + s * 0.79; plate(bent([[m - 0.4, 97.3], [m + 0.4, 97.3], [m, 98.02]], [0.09, 0.1, 0.1], steps), foil(m, 97.56, 3, 0.19, 0.165, 90, P.phone ? 12 : 30));
    mold(P, f, L.pale, pointed(m, 0.755, 96.5, 96.62, 98.06), P.phone ? [[-0.04, front], [0.04, front]] : rib, { n: steps });
    f.boss(L.pale, [c + s * 0.96, 98.13], P.phone ? [[0.21, front], [0.15, front]] : [[0.205, back], [0.2, d + 0.09], [0.155, d + 0.09], [0.145, back]], { sides: P.phone ? 8 : 20 });
  }
  plate(bent([[c - 0.78, 98.05], [c + 0.78, 98.05], [c, 99.4]], [0.23, 0.2, 0.2], steps), foil(c, 98.42, 3, 0.27, 0.4, 90, P.phone ? 15 : 42));
  for (const o of [-1.56, -0.78, 0, 0.78, 1.56]) f.box(L.pale, c + o - 0.05, c + o + 0.05, sill, 96.62, back, d + 0.09, { skip: "tb" });
  // The sill, the lintel and the two doors.
  f.box(L.cap, c - w, c + w, 92.94, sill, d - 0.1, d + 0.2, { skip: "b" }); f.pane(L.ochre, c - w, c + w, 92.02, 92.94, d + 0.06); f.box(L.ochre, c - w, c + w, 91.96, 92.06, d - 0.1, d + 0.12, { skip: "lr" });
  for (const s of [-1, 1]) {
    const [p, q] = s < 0 ? [c - 1.55, c - 0.2] : [c + 0.2, c + 1.55]; f.pane(L.door, p, q, LOW, 91.98, d - 0.06);
    f.box(L.ochre, s < 0 ? c - w : q, s < 0 ? p : c + w, LOW, 91.98, d - 0.08, d + 0.06, { skip: "tb" });
    if (P.phone) continue;
    // Panels in a frame, each with a rosette, and in the middle row a pair of hands.
    const rows = [[88.98, 0.44], [89.47, 0.44], [89.98, 0.78], [90.83, 0.44], [91.33, 0.5]], cw = (q - p - 0.1) / 2, frame = { kind: 7, color: "#33231f" }, carved = { kind: 7, color: "#4a2a26" };
    f.box(frame, (p + q) / 2 - 0.06, (p + q) / 2 + 0.06, LOW, 91.98, d - 0.06, d - 0.01, { skip: "tb" });
    rows.forEach(([z, h], i) => [0, 1].forEach((k) => {
      const l = p + 0.04 + k * (cw + 0.06), r = l + cw - 0.02, mid = (l + r) / 2, y = z + h / 2; f.ring(frame, l, r, z, z + h, 0.05, d - 0.06, d - 0.02, { skip: "" });
      if (i === 2) return f.solid(carved, [[mid - 0.06, y - 0.24], [mid + 0.06, y - 0.24], [mid + 0.075, y], [mid + 0.04, y + 0.24], [mid - 0.02, y + 0.26], [mid - 0.05, y + 0.02], [mid - 0.1, y + 0.06]].map(([u, v]) => [k ? 2 * mid - u : u, v]), d - 0.06, d - 0.03);
      f.boss(carved, [mid, y], [[0.145, d - 0.06], [0.145, d - 0.035], [0.115, d - 0.03], [0.1, d - 0.045], [0.05, d - 0.025], [0, d - 0.015]], { petals: 5, sides: 20 });
    }));
    f.box(L.iron, s < 0 ? q - 0.12 : p + 0.07, s < 0 ? q - 0.07 : p + 0.12, 89.75, 90.05, d - 0.02, d + 0.03);
  }
  patron(P, f, c, d);
}
/** Carved leaves on the outer edge of an arch, at the same spots on both sides. `W` is the wall's own grid. */
const leaves = (P, W, edge, spots, s) => { for (const i of spots) for (const right of [0, 1]) { const { p, out } = edge[right ? edge.length - 1 - i : i]; crocket(P, W, L.dark, [0.08, p[0], p[1]], [0.25, out[0], out[1]], [0, (right ? -1 : 1) * out[1], abs(out[0])], s); } };

/** The patron between the doors: a bearded man in a long robe, with one hand on his chest, on a slim post and under a small canopy. */
function patron(P, f, c, d) {
  const W = spotted(f);
  f.box(L.ochre, c - 0.2, c + 0.2, LOW, 92, d - 0.1, d + 0.12, { skip: "tb" });
  P.turned(W, L.pale, [d + 0.24, c], [[0.2, LOW], [0.2, 89.1], [0.13, 89.2], [0.12, 89.95], [0.17, 90.02], [0.15, 90.1], [0.24, 90.28], [0.24, 90.38], [0, 90.38]], { sides: 8, soft: false });
  const robe = (x, y, z) => {
    // The cloak hangs in folds that sweep from his right hip down to his left foot, and its end lies over his arm.
    const sway = 0.03 * sin(y * 2.2), run = x - sway + 0.34 * (1.15 - y) * smooth(1.2, 0.2, y) - 0.12 * (1.15 - y), down = smooth(1.3, 1.0, y), folds = down * (0.013 * sin(run * 62) + 0.008 * sin(run * 27 + 1.2)) + (1 - down) * 0.006 * sin(x * 70), wide = 0.175 + 0.055 * smooth(0.55, 0, y) - 0.015 * smooth(0.8, 1.05, y) + 0.055 * smooth(1.05, 1.35, y);
    const trunk = max((hypot((x - sway) / wide, z / (wide * 0.74)) - 1) * wide * 0.74 + folds, y - 1.46, 0.07 - y);
    let s = join(trunk, egg(x, y - 1.4, z, 0.225, 0.12, 0.13), 0.1);
    // Head, beard and long hair.
    s = join(s, egg(x + 0.005, y - 1.7, z - 0.025, 0.08, 0.12, 0.1), 0.04); s = join(s, egg(x + 0.005, y - 1.6, z - 0.075, 0.055, 0.1, 0.045), 0.025); s = join(s, egg(x + 0.005, y - 1.695, z - 0.128, 0.014, 0.035, 0.018), 0.015); s = join(s, egg(x, y - 1.7, z + 0.035, 0.105, 0.135, 0.095), 0.015); for (const k of [-1, 1]) s = join(s, egg(x - k * 0.085, y - 1.56, z + 0.01, 0.045, 0.12, 0.06), 0.03);
    // His right hand points to his heart, and the left arm hangs down.
    s = join(s, rod(x, y, z, [-0.21, 1.36, 0], [-0.245, 1.05, 0.05], 0.07, 0.066), 0.05); s = join(s, rod(x, y, z, [-0.245, 1.05, 0.05], [-0.06, 1.17, 0.175], 0.055, 0.034), 0.03); s = join(s, rod(x, y, z, [-0.06, 1.17, 0.175], [0.02, 1.26, 0.17], 0.032, 0.016), 0.02);
    s = join(s, rod(x, y, z, [0.21, 1.36, 0], [0.265, 1.02, 0.02], 0.07, 0.05), 0.05); s = join(s, rod(x, y, z, [0.265, 1.02, 0.02], [0.25, 0.8, 0.09], 0.045, 0.03), 0.02); s = join(s, egg(x - 0.245, y - 0.73, z - 0.1, 0.028, 0.07, 0.035), 0.02);
    s = join(s, egg(x + 0.215, y - 0.78, z - 0.05, 0.075, 0.34, 0.1) + 0.01 * sin(x * 90), 0.03); s = join(s, rod(x, y, z, [-0.17, 0.98, 0.1], [0.17, 0.34, 0.15], 0.03, 0.02), 0.06);
    for (const [u, w] of [[-0.09, 0.2], [0.1, 0.17]]) s = join(s, egg(x - u, y - 0.075, z - w, 0.05, 0.04, 0.1), 0.015);
    return join(s, box(x, y - 0.03, z, 0.21, 0.04, 0.2, 0.01), 0.01);
  };
  carve(P, f, L.statue, [c, 90.38], d + 0.24, robe, [-0.42, -0.05, -0.3, 0.42, 1.92, 0.34], P.phone ? 0.085 : 0.024);
  // The canopy.
  f.box(L.pale, c - 0.2, c + 0.2, 92.52, 92.66, d, d + 0.42); pinnacle(P, W, L.pale, [d + 0.24, c], 0, 0.3, 92.66, 93.15, 94.45, { h: 0.3, rows: 5, leaf: 0.09, top: 0.09 });
  if (!P.phone) for (const s of [-1, 1]) pinnacle(P, W, L.pale, [d + 0.36, c + s * 0.22], 0, 0.1, 92.5, 93, 93.62, { h: 0.1, rows: 3, leaf: 0.04, top: 0.035 });
}

/** The ledge on top of the square foot, and the slopes between its corners and the belfry. */
function crown(P) {
  const { x, y } = TOWER, plan = regular(x, y, 4, FOOT);
  course(P, J, L.ochre, plan, [[0, TOP - 0.05], [0.07, TOP], [0.07, 114.55]]);
  course(P, J, L.cap, plan, P.light ? [[0, 114.4], [0.22, 114.6], [-0.4, 115]] : [[0.07, 114.55], [0.13, 114.57], [0.22, 114.63], [0.22, 114.72], [-0.4, 115]]);
  P.plate(J, L.cap, regular(x, y, 4, FOOT - 0.38), 115);
}

// ---- The belfry ----

const WINDOW = pointed(0, 1.1, 116.15, 121.1, 123);

function belfry(P, deg) {
  const f = facing(P, deg, BELL), main = deg % 90 === 0, z0 = 114.95, n = P.phone ? 4 : 9;
  if (P.light) { f.field(L.white, -HALF, HALF, z0, GALLERY); if (main) { f.sheet({ kind: 7, color: "#3a3631" }, WINDOW.ring(-0.1, 3), 0.03); } return; }
  for (const s of [-1, 1]) side(P, L.quoin, s < 0 ? [(z) => f.at(-HALF, 0, z), (z) => f.at(0.5 - HALF, 0, z)] : [(z) => f.at(HALF - 0.5, 0, z), (z) => f.at(HALF, 0, z)], s < 0 ? 0 : 0.5, s < 0 ? 0.5 : 1, z0, 125.75);
  if (!main) { for (const s of [-1, 1]) f.field(L.white, s < 0 ? 0.5 - HALF : 0.5, s < 0 ? -0.5 : HALF - 0.5, z0, 125.75); return; }
  pierced(P, f, L.white, 0.5 - HALF, HALF - 0.5, z0, 125.75, [WINDOW]);
  const a = WINDOW, d = -0.46, W = spotted(f), inner = a.ring(-0.4, n, 116.5);
  mold(P, f, L.dark, a, P.phone ? [[-0.4, -0.55], [-0.4, -0.42], [-0.28, -0.3], [-0.15, -0.14], [0, 0]] : [[-0.4, -0.6], [-0.4, -0.42], [-0.35, -0.41], [-0.31, -0.3], [-0.23, -0.29], [-0.19, -0.16], [-0.12, -0.15], [-0.08, -0.05], [0, 0]], { n });
  // Large blocks fill the narrow strips between the window and the corners.
  for (const s of [-1, 1]) { const [p, q] = s < 0 ? [-1.32, -1.1] : [1.1, 1.32]; f.pane(L.fill, p, q, 116.12, 121.1, 0.006); f.pane(L.fill, s < 0 ? -1.32 : 0.86, s < 0 ? -0.86 : 1.32, 115, 116.12, 0.006); f.pane(L.fill, s < 0 ? -0.5 : 0.17, s < 0 ? -0.17 : 0.5, 124.78, 125.02, 0.006); }
  P.quad(L.dark, [f.at(-1.1, 0.03, 116.12), f.at(1.1, 0.03, 116.12), f.at(0.7, d + 0.06, 116.55), f.at(-0.7, d + 0.06, 116.55)], { uv: [[0, 0], [2.2, 0], [1.8, 0.6], [0.4, 0.6]].map((q) => spotOn(L.dark, ...q)) });
  // Three lights with tracery over them, and slats behind.
  const lights = [-0.465, 0, 0.465].map((o) => light(o, 0.19, 116.58, 120.85, 121.24, 0.06, P.phone ? 6 : 14)), eyes = P.phone ? [foil(0, 121.8, 3, 0.2, 0.2, 90, 12)] : [foil(-0.31, 121.55, 3, 0.09, 0.115, 90, 18), foil(0.31, 121.55, 3, 0.09, 0.115, 90, 18), foil(0, 122.02, 4, 0.1, 0.11, 45, 20)];
  f.solid(L.dark, inner, d - 0.06, d + 0.06, { holes: [...lights, ...eyes], tint: "#d9d2c8" });
  f.sheet(L.black, inner, d - 0.36);
  const pitch = P.phone ? 0.42 : 0.135; for (let z = 116.6; z < 121; z += pitch) { const slat = [f.at(-0.7, d - 0.08, z), f.at(0.7, d - 0.08, z), f.at(0.7, d - 0.24, z + pitch * 0.72), f.at(-0.7, d - 0.24, z + pitch * 0.72)]; P.quad(L.wood, slat); P.quad(L.wood, slat.reverse()); }
  // The hood with its leaves, which ends in a point with a flower, and the carved brackets that hold it.
  mold(P, f, L.dark, a, [[0, -0.02], [0, 0.1], [0.06, 0.14], [0.14, 0.12], [0.17, 0]], { n, low: 120.9 });
  f.solid(L.dark, [[-0.46, a.top(-0.46, 0.1)], [0, a.peak(0.1)], [0.46, a.top(0.46, 0.1)], [0.17, a.top(0.17, 0.1) + 0.34], [0.05, 123.95], [-0.05, 123.95], [-0.17, a.top(0.17, 0.1) + 0.34]], -0.02, 0.13);
  leaves(P, W, a.edge(0.15, 10, { every: 9, low: 121.1 }), P.phone ? [2, 6] : [0, 2, 4, 6, 8], 0.27);
  finial(P, W, L.dark, [0.09, 0, 123.92], 0.21, { rows: [[0, 0.7], [0.9, 1]] });
  f.box(L.fill, -0.17, 0.17, 124.62, 125.28, 0, 0.12); if (!P.phone) gablet(P, f, L.dark, -0.2, 0.2, 125.2, 0.22, 0, 0.15);
  for (const s of [-1, 1]) {
    const c = s * 1.33; f.box(L.dark, c - 0.13, c + 0.13, 120.3, 120.9, 0, 0.3); P.turned(W, L.dark, [0.14, c], [[0.02, 119.75], [0.12, 119.95], [0.1, 120.08], [0.2, 120.3]], { sides: P.phone ? 5 : 8 });
    if (!P.phone) { gablet(P, f, L.dark, c - 0.17, c + 0.17, 120.88, 0.3, 0, 0.32); for (const [u, up] of [[-0.1, 120.0], [0.1, 120.0], [0, 120.12]]) crocket(P, W, L.dark, [0.2, c + u, up], [0.85, u * 4, 0.2], [0, 0, 1], 0.16); }
    if (deg === EAST) { P.rod(W, L.dark, [[0.12, c, 115], [0.12, c, 118.2]], 0.1); P.turned(W, L.dark, [0.12, c], [[0.1, 118.1], [0.2, 118.3], [0.2, 118.42], [0, 118.5]], { sides: 8 }); }
  }
}

/** One of the four turrets that stand before the slanted sides of the belfry: four stages of slim shafts with niches between them, and a spire of leaves. */
function turret(P, deg) {
  const a = (deg * PI) / 180, G = turnedAt(J, TOWER.x + 4.67 * cos(a), TOWER.y + 4.67 * sin(a), deg);
  const plan = (r, back = -0.55) => [[back, -r], [0, -r], [r * 0.866, -r / 2], [r * 0.866, r / 2], [0, r], [back, r]], tiers = [[115, 117.55, 0.95], [117.55, 120.35, 0.87], [120.35, 123.45, 0.79], [123.45, 126.12, 0.7]];
  if (P.light) { for (const [z0, z1, r] of tiers) { course(P, G, L.dark, plan(r), [[0, z0], [0, z1]], { open: true }); P.plate(G, L.dark, plan(r), z1); } return P.turned(G, L.dark, [0, 0], [[0.72, 126.1], [0.1, 129.6], [0.34, 129.9], [0, 130.35]], { sides: 6, soft: false }); }
  tiers.forEach(([z0, z1, r], i) => {
    const next = tiers[i + 1]?.[2] ?? r, p = plan(r), top = z1 - 0.18, foot = z0 + (i ? 0.26 : 0.4), sill = foot + 0.32;
    for (let k = 0; k < 5; k++) {
      const f = P.wall(G, p[k], p[k + 1]), c = f.long / 2;
      if (k === 0 || k === 4) { f.field(L.dark, 0, f.long, z0, z1); continue; }
      const niche = pointed(c, f.long * 0.27, sill, top - 0.5, top - 0.14);
      if (P.phone) { f.field(L.dark, 0, f.long, z0, z1); f.sheet(L.dark, niche.ring(0, 3), 0.01, { tint: "#574f49" }); continue; }
      pierced(P, f, L.dark, 0, f.long, z0, z1, [niche], { n: 5, step: 9 });
      recess(P, f, L.dark, niche.ring(0, 5), 0.17, { tint: "#b5aca0", back: "#857c72" });
    }
    if (!P.phone) for (let k = 1; k < 5; k++) { const [x, y] = p[k]; P.rod(G, L.dark, [[x * 1.03, y * 1.03, foot], [x * 1.03, y * 1.03, top - 0.42]], 0.075, { sides: 6, ends: false }); P.turned(G, L.dark, [x * 1.03, y * 1.03], [[0.075, top - 0.45], [0.12, top - 0.36], [0.12, top - 0.3], [0, top - 0.26]], { sides: 6, soft: false }); P.turned(G, L.dark, [x * 1.03, y * 1.03], [[0, foot], [0.13, foot], [0.13, foot + 0.1], [0.075, foot + 0.16]], { sides: 6, soft: false }); }
    if (!i) course(P, G, L.dark, p, [[0.13, z0], [0.13, z0 + 0.24], [0, foot]], { open: true });
    if (i < 3) course(P, G, L.dark, p, [[0, z1 - 0.18], [0.1, z1 - 0.11], [0.1, z1], [next - r, z1 + 0.27]], { open: true });
    else for (let k = 0; k < 5; k++) { const f = P.wall(G, p[k], p[k + 1]), c = f.long / 2, wide = min(c, 0.36); gablet(P, f, L.dark, c - wide, c + wide, z1 - 0.02, 0.62, -0.35, 0.02); if (!P.phone) for (const s of [-1, 1]) for (const t of [0.25, 0.7]) crocket(P, spotted(f), L.dark, [0.04, c + s * wide * (1 - t), z1 + 0.04 + 0.62 * t], [0, s * 0.8, 0.6], [0, -s * 0.6, 0.8], 0.12); }
  });
  P.plate(G, L.dark, plan(0.69), 126.1);
  spire(P, G, L.dark, [0, 0], 126.2, 129.62, 0.66, 0.1, { sides: 6, turn: 30, rows: 8, leaf: 0.18, top: 0.34, low: 0.18 });
  // The slim pier in front, which stands on the corner of the square foot.
  const x = 1.12; P.block(G, L.dark, x - 0.09, x + 0.09, -0.09, 0.09, 115, 117.55, { cap: null });
  if (!P.phone) { P.block(G, L.dark, x - 0.16, x + 0.16, -0.16, 0.16, 115, 115.3); P.block(G, L.dark, x - 0.2, x + 0.2, -0.2, 0.2, 117.5, 117.72, { under: L.dark }); for (const k of [-90, 0, 90]) { const b = (k * PI) / 180, [c, s] = [cos(b), sin(b)], f = P.wall(G, [x + 0.2 * c + 0.2 * s, 0.2 * s - 0.2 * c], [x + 0.2 * c - 0.2 * s, 0.2 * s + 0.2 * c]); gablet(P, f, L.dark, 0, 0.4, 117.7, 0.42, -0.2, 0); } }
  for (const [z, h] of [[117.5, 0.2], [119.3, 0.24]]) P.block(G, L.dark, 0.6, x, -0.07, 0.07, z, z + h, { under: L.dark });
  pinnacle(P, G, L.dark, [x, 0], 0, 0.27, 117.7, 119.75, 121.75, { h: 0.34, rows: 6, leaf: 0.12, top: 0.13, steps: [[118.35, 119.55]] });
}

// ---- The gallery ----

function gallery(P) {
  const { x, y } = TOWER, plan = regular(x, y, 8, BELL);
  if (P.light) { course(P, J, L.dark, plan, [[0, 125.9], [0.22, 126.4], [0, 126.6], [0, 127.7]]); P.plate(J, L.lead, regular(x, y, 8, BELL - 0.05), (a, b) => 127.7 + max(0, 1.2 * (1 - hypot(a - x, b - y) / BELL))); }
  else {
    course(P, J, L.fill, plan, [[0, 125.7], [0.09, 125.98], [0.09, 126.34]], { tint: "#cfc6bb" }); course(P, J, L.dark, plan, [[0.09, 126.34], [0.16, 126.4], [0.27, 126.48], [0.27, 126.57], [0.08, 126.66]]);
    course(P, J, L.dark, regular(x, y, 8, BELL - 0.02), [[0, 126.6], [0.05, 126.6], [0.05, 126.72], [0, 126.76]]);
    P.plate(J, L.lead, regular(x, y, 8, BELL - 0.2), (a, b) => 126.75 + 2 * max(0, 1 - hypot(a - x, b - y) / (BELL - 0.6)), { step: 1.5 });
  }
  for (let i = 0; i < 8; i++) {
    const deg = i * 45, f = facing(P, deg, BELL), b = ((deg + 22.5) * PI) / 180, [px, py] = [x + 4.12 * cos(b), y + 4.12 * sin(b)];
    pinnacle(P, J, L.dark, [px, py], deg + 22.5, 0.56, P.light ? 126 : 126.6, 128.85, 131.2, { h: 0.52, rows: 5, leaf: 0.15, top: 0.26 });
    if (P.light) continue;
    // A frieze of small arches, and the railing with three openings of four foils.
    const m = P.phone ? 4 : 8, w = (2 * HALF) / m, low = [];
    for (let k = m - 1; k >= 0; k--) { const c = -HALF + (k + 0.5) * w; low.push([c + w / 2 - 0.03, 125.55], ...(P.phone ? [[c + w * 0.36, 125.8], [c, 125.94], [c - w * 0.36, 125.8]] : [[c + 0.17, 125.6], [c + 0.19, 125.72], [c + 0.13, 125.79], [c + 0.1, 125.8], [c + 0.07, 125.89], [c, 125.94], [c - 0.07, 125.89], [c - 0.1, 125.8], [c - 0.13, 125.79], [c - 0.19, 125.72], [c - 0.17, 125.6]]), [c - w / 2 + 0.03, 125.55]); }
    f.solid(L.dark, [[-HALF, 126.02], ...low.reverse(), [HALF, 126.02]], 0, 0.09);
    const holes = [-0.93, 0, 0.93].map((c) => foil(c, 127.12, 4, 0.17, 0.185, 45, P.phone ? 12 : 28)); f.solid(L.dark, [[-1.35, 126.7], [1.35, 126.7], [1.35, 127.56], [-1.35, 127.56]], -0.24, -0.06, { holes }); f.sheet(L.dark, [[-1.35, 126.7], [1.35, 126.7], [1.35, 127.56], [-1.35, 127.56]].reverse(), -0.24, { holes });
    const G = turnedAt(J, x, y, deg); P.block(G, L.dark, BELL - 0.28, BELL - 0.02, -1.4, 1.4, 127.55, 127.66, { cap: null, under: L.dark }); P.block(G, L.copper, BELL - 0.3, BELL, -1.4, 1.4, 127.66, 127.72, { under: L.copper });
    gargoyle(P, [x + 4.55 * cos(b), y + 4.55 * sin(b)], deg + 22.5);
  }
  // Two lightning rods.
  if (!P.light) for (const deg of [135, 225]) { const a = (deg * PI) / 180, [u, v] = [x + 4.5 * cos(a), y + 4.5 * sin(a)]; P.rod(J, L.zinc, [[u, v, 129.6], [u, v, 132.4]], 0.018, { sides: 4 }); }
}

/** A beast that spits out the rain: a long neck with a crest, folded wings and an open mouth. */
function gargoyle(P, [x, y], deg) {
  const G = turnedAt(J, x, y, deg - 90), f = P.wall(G, [0, 0], [-1, 0]), shape = (u, y, z) => {
    let s = rod(u, y, z, [0, 0, -0.2], [0, 0.02, 0.55], 0.17, 0.12); s = join(s, rod(u, y, z, [0, 0.02, 0.5], [0, 0.1, 0.82], 0.12, 0.1), 0.06); s = join(s, egg(u, y - 0.13, z - 0.88, 0.11, 0.12, 0.15), 0.05);
    s = join(s, rod(u, y, z, [0, 0.14, 0.95], [0, 0.17, 1.1], 0.06, 0.045), 0.03); s = join(s, rod(u, y, z, [0, 0.05, 0.93], [0, 0.0, 1.05], 0.05, 0.035), 0.02);
    for (const k of [-1, 1]) { s = join(s, rod(u, y, z, [k * 0.06, 0.2, 0.85], [k * 0.1, 0.31, 0.74], 0.04, 0.015), 0.02); s = join(s, egg(u - k * 0.16, y - 0.06, z - 0.32, 0.05, 0.16, 0.26), 0.04); s = join(s, rod(u, y, z, [k * 0.12, -0.06, 0.4], [k * 0.13, -0.16, 0.6], 0.05, 0.035), 0.03); }
    return s;
  };
  carve(P, f, L.dark, [0, 126.28], 0, shape, [-0.32, -0.26, -0.24, 0.32, 0.36, 1.2], P.phone ? 0.13 : 0.05);
}
