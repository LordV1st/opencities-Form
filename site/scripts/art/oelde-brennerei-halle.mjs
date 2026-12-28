// The brick hall "Schwarze's Alte Brennerei" in Oelde with its shop behind the arched window.
// Its outline and roof follow the state's 3D mesh, and its windows and shop follow a floor plan and photos that were only looked at and measured.
import { chances } from "./oelde-rathaus-kit.mjs";
import { arc, arched, headOf, L, office, pen, S } from "./oelde-brennerei-kit.mjs";
import { outlined } from "./oelde-brennerei-pictures.mjs";

const { PI, abs, cos, floor, hypot, max, min, round, sin } = Math;
/** The hall's outer walls, its floor and its roof. */
const [X0, X1, Y0, Y1] = [-11.45, -2.78, -25.95, -10.4], MID = (X0 + X1) / 2, FLOOR = 89.12, TOP = 100.32, PITCH = 0.965, OVER = 0.48;
const roofAt = (x) => TOP - abs(x - MID) * PITCH;

export function hall(m, light, phone) {
  const P = pen(m, light, phone);
  gable(P); street(P); back(P); roof(P); shop(P);
}

/** The arched window of the gable: its width, where its arch starts, and its crown. */
const ARCH = { c: 4.23, w: 4.03, zs: FLOOR + 4.74, zt: FLOOR + 5.22 };
/** The gable toward the drive. On it, `u` runs from the left corner, as someone in front of it sees it. */
function gable(P) {
  const f = P.wall(S, [X1, Y1], [X0, Y1]), W = X1 - X0, half = W / 2, z = (h) => FLOOR + h, { c, w, zs, zt } = ARCH, n = P.plain ? 4 : 14, foot = z(-0.35), eaves = roofAt(X0) - 0.14, eye = [c + 0.05, z(7.27)];
  const door = arched(c, w, z(0), zs, zt, n), hole = arc(...eye, 0.29, 0, 360, P.plain ? 8 : 18).slice(0, -1);
  if (P.light) { f.sheet(L.brick, [[0, foot], [W, foot], [W, eaves], [half, TOP - 0.14], [0, eaves]]); f.sheet(L.glass, door, 0.03); f.sheet(L.paint, [[-OVER, roofAt(X0 - OVER) - 0.32], [half, TOP - 0.4], [half, TOP - 0.05], [-OVER, roofAt(X0 - OVER)]], 0.5); f.sheet(L.paint, [[W + OVER, roofAt(X0 - OVER) - 0.32], [W + OVER, roofAt(X0 - OVER)], [half, TOP - 0.05], [half, TOP - 0.4]], 0.5); return; }

  // The wall in pieces: beside the window, over it, and the peak with the round window.
  f.field(L.brick, 0, W, foot, z(6.5), { holes: [[c - w / 2, c + w / 2, foot, zt + 0.02]] });
  f.sheet(L.brick, [[door[2][0], zt + 0.02], [door.at(-1)[0], zt + 0.02], ...door.slice(2).reverse()]);
  f.sheet(L.brick, [[0, z(6.5)], [W, z(6.5)], [W, eaves], [half, TOP - 0.14], [0, eaves]].filter((p, i, l) => i < 2 || p[1] > z(6.5) || l.length < 4), 0, { holes: [hole] });
  f.solid(L.brick, door, -0.42, 0, { front: false });
  // The middle stands out a little, up to the ledge. Two pillars carry it.
  const [a, b] = [1.39, 7.06], [l, r] = [c - w / 2, c + w / 2];
  for (const [p, q] of [[a, l], [r, b]]) { f.box(L.brick, p, q, z(3.95), z(5.94), 0, 0.07, { skip: "tb" }); }
  f.sheet(L.brick, [...door.slice(2).reverse(), [r, z(5.94)], [l, z(5.94)]], 0.07);
  for (const [p, q] of [[a, l - 0.12], [r + 0.12, b]]) {
    f.box(L.light, p, q, z(0.34), z(3.32), 0, 0.17, { skip: "b" });
    f.sweep(L.light, [[p - 0.06, z(3.32)], [q + 0.06, z(3.32)]], [[0, 0.1], [0, 0.2], [0.07, 0.2], [0.07, 0.15], [0.45, 0.15], [0.45, 0.2], [0.53, 0.23], [0.53, 0.27], [0.62, 0.27], [0.66, 0.07]]);
    f.box(L.stone, p - 0.06, q + 0.06, foot, z(0.34), 0, 0.24, { skip: "b" });
  }
  for (const [p, q] of [[0, a - 0.06], [b + 0.06, W]]) f.box(L.stone, p - (p ? 0 : 0.03), q + (p ? 0.03 : 0), foot, z(0.3), 0, 0.05, { skip: "b" });

  // Three rings of bricks over the arch, and the ring around the round window with its hood.
  const head = headOf(w, zs, zt), ring = (look, mid, r0, r1, from, to, d0, d1, many = n) => f.solid(look, [...arc(...mid, r1, from, to, many), ...arc(...mid, r0, to, from, many)], d0, d1, { uv: (u, h) => { const [x, y] = [u - mid[0], h - mid[1]], q = hypot(x, y); return [q / look.size[0] + 40, 40 - (Math.atan2(y, x) * (r0 + 0.2)) / look.size[1]]; } });
  ring(L.light, [c, head.mid], head.r + 0.004, head.r + 0.37, 90 - head.a - 2.6, 90 + head.a + 2.6, 0, 0.1); ring(L.dark, [c, head.mid], head.r + 0.37, head.r + 0.47, 90 - head.a - 3.4, 90 + head.a + 3.4, 0, 0.13);
  ring(L.dark, eye, 0.3, 0.44, 0, 360, 0, 0.03, P.phone ? 8 : 20); ring(L.light, eye, 0.44, 0.6, 0, 360, 0, 0.06, P.phone ? 8 : 20); ring(L.dark, eye, 0.62, 0.74, 8, 172, 0, 0.1, P.phone ? 5 : 14);
  for (const s of [-1, 1]) f.box(L.dark, eye[0] + s * 0.75 - 0.12, eye[0] + s * 0.75 + 0.12, eye[1] + 0.02, eye[1] + 0.12, 0, 0.1);
  f.sheet(L.glass, hole, -0.14); f.solid(L.brick, hole, -0.14, 0, { front: false });
  if (!P.phone) { f.solid(L.paint, hole, -0.14, -0.08, { holes: [arc(...eye, 0.24, 0, 360, 18).slice(0, -1)] }); f.box(L.paint, eye[0] - 0.02, eye[0] + 0.02, eye[1] - 0.25, eye[1] + 0.25, -0.13, -0.09, { skip: "tb" }); f.box(L.paint, eye[0] - 0.25, eye[0] + 0.25, eye[1] - 0.02, eye[1] + 0.02, -0.13, -0.09, { skip: "lr" }); }

  // The ledge that the letters stand on, with a row of upright bricks.
  const [g0, g1] = [1.24, 7.21], ledge = z(5.94);
  f.sweep(L.light, [[g0 + 0.1, ledge], [g1 - 0.1, ledge]], [[0, 0.07], [0, 0.12], [0.07, 0.12], [0.07, 0.17], [0.15, 0.17], [0.15, 0.2], [0.27, 0.2], [0.27, 0.26], [0.33, 0.27], [0.4, 0.05], [0.4, 0]]);
  if (!P.phone) for (let u = g0 + 0.14; u < g1 - 0.14; u += 0.095) f.box(L.light, u, u + 0.06, ledge + 0.27, ledge + 0.345, 0.2, 0.285, { skip: "b", tint: floor(u * 91) % 3 ? "#ffdccb" : "#e3b5a4" });
  letters(P, f, z);

  // The great window: thin steel bars, and gray doors in its middle.
  const e = -0.3, bar = P.phone ? 0.06 : 0.05, crown = (u) => head.mid + Math.sqrt(max(0, head.r ** 2 - (u - c) ** 2)), [d0, d1, dt] = [c - 1.02, c + 1.02, z(2.67)], field = w / 8;
  f.solid(L.anthracite, door, e - 0.05, e + 0.05, { holes: [arched(c, w - 0.12, z(0.05), zs - 0.02, zt - 0.06, n)] });
  for (let i = 1; i < 8; i++) { const u = l + field * i, middle = u > d0 + 0.05 && u < d1 - 0.05; f.box(L.anthracite, u - bar / 2, u + bar / 2, middle ? dt : z(0.05), crown(u) - 0.03, e - 0.04, e + 0.04, { skip: "tb" }); }
  for (const h of [1.37, 2.69, 3.98]) for (const [p, q] of h < 2 ? [[l, d0], [d1, r]] : [[l, r]]) f.box(L.anthracite, p, q, z(h) - bar / 2, z(h) + bar / 2, e - 0.035, e + 0.035, { skip: "lr" });
  if (!P.phone) for (const h of [3.33, 4.56]) f.box(L.anthracite, l, r, z(h) - 0.008, z(h) + 0.008, e - 0.01, e + 0.012, { skip: "lr" });
  for (const s of [0, 1]) {
    const [p, q] = s ? [c + 0.006, d1] : [d0, c - 0.006]; f.box(L.door, p, q, z(0.02), dt - 0.02, e - 0.05, e + 0.07, { skip: "b" });
    const h = c + (s ? 0.17 : -0.17); P.rod(S, L.steel, [[X1 - h, Y1 + e + 0.14, z(0.42)], [X1 - h, Y1 + e + 0.14, z(1.55)]], 0.017, { sides: P.phone ? 4 : 10 });
    if (!P.phone) { for (const t of [0.5, 1.47]) P.rod(S, L.steel, [[X1 - h, Y1 + e + 0.07, z(t)], [X1 - h, Y1 + e + 0.14, z(t)]], 0.011, { sides: 6 }); }
    if (s) P.sign(f, "entrance", q - 0.24, q - 0.08, z(0.35), z(2.35), e + 0.07 + P.over);
  }
  // The wooden gable: boards along the roof, a crossbeam, and curved crosses in the peak.
  const slope = (u, d) => TOP - 0.02 - abs(u - half) * PITCH - d, D = 0.5, edge = half + OVER;
  for (const s of [-1, 1]) {
    const X = (v) => half + s * v, order = (q) => (s > 0 ? q : [...q].reverse());
    f.solid(L.paint, order([[X(edge), slope(X(edge), 0.33)], [X(edge), slope(X(edge), 0.02)], [X(0), slope(half, 0.02)], [X(0), slope(half, 0.36)]]), D - 0.06, D);
    f.solid(L.paint, order([[X(edge + 0.02), slope(X(edge + 0.02), 0.1)], [X(edge + 0.02), slope(X(edge + 0.02), 0)], [X(0), slope(half, 0)], [X(0), slope(half, 0.1)]]), D, D + 0.035);
    // The ends of the beams that carry the overhang.
    for (const v of [2.42, 3.86]) { const u = X(v), t = slope(u, 0.4); f.box(L.paint, u - 0.08, u + 0.08, t - 0.2, t, 0, D + 0.1, { skip: "" }); if (!P.phone) f.solid(L.paint, order([[X(v + 0.05), t - 0.2], [X(v - 0.05), t - 0.2], [X(v - 0.05), t - 0.34], [X(v + 0.05), t - 0.28]]).reverse(), 0, 0.3); }
  }
  const low = z(9.56), span = (h) => (TOP - 0.36 - h) / PITCH;
  f.box(L.paint, half - span(low) - 0.05, half + span(low) + 0.05, low, low + 0.17, D - 0.08, D - 0.01, { skip: "" });
  const lath = (p, q) => f.bar(L.paint, p, q, 0.115, D - 0.07, D - 0.015);
  for (const s of [-1, 1]) { const X = (v) => half + s * v; lath([X(-0.1), low + 0.14], [X(0.74), low + 0.84]); lath([X(-0.36), low + 1.16], [X(0.86), low + 0.14]); lath([X(0.62), low + 0.16], [X(1.02), low + 0.5]); }
  f.boss(L.paint, [half, low + 0.84], [[0.11, D - 0.03], [0.11, D + 0.01], [0, D + 0.03]], { sides: P.phone ? 6 : 12 });
  if (!P.phone) for (const u of [0.75, 1.1, 7.35, 7.75]) f.box(L.black2, u - 0.05, u + 0.05, z(0.02), z(0.03), 0.5, 0.6);
}
/** The iron letters over the arch. On a phone they are flat. */
function letters(P, f, z) {
  const write = (word, u, h, size, d, look = L.letters) => { const { letters: list, wide } = outlined("cook", word, size, P.phone ? 1 : 3); for (const { ring, holes } of list) { const at = (r) => r.map(([x, y]) => [u + x, h + y]); if (P.phone) f.sheet(look, at(ring), d + 0.05, { holes: holes.map(at) }); else f.solid(look, at(ring), d, d + 0.05, { holes: holes.map(at) }); } return wide; };
  const size = 0.33, { wide } = outlined("cook", "Schwarze's Alte Brennerei", size); write("Schwarze's Alte Brennerei", 4.28 - wide / 2, z(6.44), size, 0.06);
  if (!P.phone) f.box(L.letters, 1.95, 6.62, z(6.345), z(6.375), 0.06, 0.09);
  // "SEIT" in plain bars, because the open font has no letter for it here, and the year.
  const bars = (list, u, h, k) => { for (const [x0, y0, x1, y1] of list) f.bar(L.letters, [u + x0 * k, h + y0 * k], [u + x1 * k, h + y1 * k], 0.035, 0.08, 0.1); };
  bars([[0.6, 1, 0, 0.95], [0, 0.95, 0, 0.55], [0, 0.55, 0.6, 0.45], [0.6, 0.45, 0.6, 0.05], [0.6, 0.05, 0, 0]], 2.05, z(5.62), 0.2); bars([[0, 0, 0, 0.75], [0, 0.75, 0.42, 0.75], [0, 0.4, 0.34, 0.4], [0, 0, 0.42, 0]], 2.22, z(5.62), 0.2); bars([[0, 0, 0, 0.75]], 2.36, z(5.62), 0.2); bars([[0.25, 0, 0.25, 0.75], [0, 0.75, 0.5, 0.75]], 2.41, z(5.62), 0.2);
  write("1664", 6.05, z(5.62), 0.17, 0.075);
}

/** The long side toward Paulsburg, with brick pillars, a window over both floors and three pairs of windows. `u` runs south. */
function street(P) {
  const f = P.wall(S, [X0, Y1], [X0, Y0]), long = Y1 - Y0, z = (h) => FLOOR + h, foot = z(-0.4), top = roofAt(X0) - 0.12, look = { frame: L.anthracite, sill: L.sill, reveal: L.light, deep: 0.22, wide: 0.075 }, chance = chances(41);
  const windows = [{ ...look, u0: 1.76, u1: 2.8, z0: z(0.32), z1: z(5.55), cols: 2, rows: [z(1.95), z(3.45), z(4.6)], room: { kind: 2, seed: 9, drop: 0.2 } }, ...[6.01, 9.59, 12.7].flatMap((c) => [{ ...look, u0: c - 0.52, u1: c + 0.52, z0: z(0.12), z1: z(2.35), rows: [z(1.6)], room: office(chance, { share: 0, drop: 0.5 }) }, { ...look, u0: c - 0.52, u1: c + 0.52, z0: z(3.45), z1: z(5.55), rows: [z(4.8)], room: office(chance, { share: 0, drop: 0.5 }) }])];
  P.facade(f, L.brick, 0, long, foot, top, windows);
  for (const [a, b] of [[0, 0.5], [3.83, 4.52], [7.5, 8.155], [11.03, 11.67], [long - 0.5, long]]) f.box(L.brick, a, b, foot, z(6.0), 0, 0.13, { skip: "b" });
  if (P.light) return;
  f.box(L.brick, 0.5, long - 0.5, z(6.0), top, 0, 0.1, { skip: "lrt" }); f.box(L.stone, -0.08, long + 0.08, foot, z(0.06), 0, 0.16, { skip: "b" });
  for (const w of windows) f.solid(L.light, [[w.u0 - 0.02, w.z1 + 0.005], [w.u1 + 0.02, w.z1 + 0.005], [w.u1 + 0.1, w.z1 + 0.27], [w.u0 - 0.1, w.z1 + 0.27]], 0, 0.02, { uv: (u, h) => [h / 2.6 + 40, 40 - u / 1.85] });
  for (const u of [0.28, long - 0.3]) P.pipe(S, [[X0 - OVER + 0.02, Y1 - u, roofAt(X0 - OVER) - 0.12], [X0 - 0.2, Y1 - u, z(5.75)], [X0 - 0.2, Y1 - u, z(-0.1)]]);
}

/** The gable in the south, with bricked-up doors and three arched openings behind slats. */
function back(P) {
  const f = P.wall(S, [X0, Y0], [X1, Y0]), W = X1 - X0, half = W / 2, z = (h) => FLOOR + h, foot = z(-0.4), eaves = roofAt(X0) - 0.14;
  f.field(L.brick, 0, W, foot, eaves); f.sheet(L.brick, [[0, eaves], [W, eaves], [half, TOP - 0.14]]);
  const slats = (c, w, z0, zs, zt) => { const ring = arched(c, w, z0, zs, zt, P.plain ? 4 : 10); f.sheet(L.anthracite, ring, 0.02); if (P.plain) return; for (let h = z0 + 0.08; h < zs; h += 0.12) f.box({ kind: 4, color: "#51565c" }, c - w / 2, c + w / 2, h, h + 0.03, 0.02, 0.05, { skip: "lr" }); const { r, mid, a } = headOf(w, zs, zt); f.solid(L.light, [...arc(c, mid, r + 0.24, 90 - a - 2, 90 + a + 2, 8), ...arc(c, mid, r + 0.005, 90 + a + 2, 90 - a - 2, 8)], 0, 0.07); f.box(L.light, c - w / 2 - 0.08, c + w / 2 + 0.08, z0 - 0.09, z0, 0, 0.09); };
  slats(half, 0.95, z(6.3), z(7.85), z(8.2)); slats(half - 1.05, 0.55, z(6.3), z(7.4), z(7.55)); slats(half + 1.05, 0.55, z(6.3), z(7.4), z(7.55));
  if (P.light) return;
  for (const c of [half - 1.35, half + 1.35]) { f.pane(L.light, c - 0.62, c + 0.62, z(0.1), z(2.55), 0.012); f.box(L.dark, c - 0.75, c + 0.75, z(2.55), z(2.72), 0, 0.08); f.ring(L.dark, c - 0.68, c + 0.68, z(0.04), z(2.61), 0.06, 0, 0.03); }
  const D = 0.5; for (const s of [-1, 1]) { const X = (v) => half + s * v, order = (q) => (s > 0 ? q : [...q].reverse()), at = (v, d) => TOP - 0.02 - v * PITCH - d; f.solid(L.paint, order([[X(half + OVER), at(half + OVER, 0.3)], [X(half + OVER), at(half + OVER, 0.02)], [X(0), at(0, 0.02)], [X(0), at(0, 0.34)]]), D - 0.06, D); for (const v of [2.42, 3.86]) f.box(L.paint, X(v) - 0.08, X(v) + 0.08, at(v, 0.58), at(v, 0.4), 0, D + 0.08); }
}

function roof(P) {
  const up = (x) => roofAt(x), [y0, y1] = [Y0 - 0.52, Y1 + 0.52], [w, e] = [X0 - OVER, X1 + OVER];
  P.slope(S, L.red, [[w, y0], [MID, y0], [MID, y1], [w, y1]], up, [-1, 0], { open: [1], step: 1.8 }); P.slope(S, L.red, [[MID, y0], [e, y0], [e, y1], [MID, y1]], up, [1, 0], { open: [3], step: 1.8 });
  P.ridge(S, [MID, y0, TOP + 0.02], [MID, y1, TOP + 0.02]); P.gutter(S, [w - 0.05, y0, up(w) - 0.1], [w - 0.05, y1, up(w) - 0.1]);
  if (P.light) return;
  if (!P.phone) for (let y = y0 + 0.6; y < y1; y += 0.88) { const f = P.wall(S, [w, y + 0.05], [w, y - 0.05]); f.box(L.paint, 0, 0.1, up(w) - 0.36, up(w) - 0.18, -0.5, 0.0, { skip: "tr" }); }
  // One small window in the roof.
  const [x, y] = [-9.3, -20.6], G = (u, v, k) => S([x + u, y + v, up(x + u) + k]); P.quad(L.zinc, [G(-0.34, -0.3, 0.06), G(0.34, -0.3, 0.06), G(0.34, 0.3, 0.06), G(-0.34, 0.3, 0.06)]); P.quad(L.glass, [G(-0.26, -0.22, 0.075), G(0.26, -0.22, 0.075), G(0.26, 0.22, 0.075), G(-0.26, 0.22, 0.075)]);
}

// ---- The shop ----

/** Bottles as solid shapes: [radius, height] from the foot up, and the colors of glass, label and cap. */
const SHAPES = [[[0.037, 0], [0.037, 0.17], [0.014, 0.215], [0.013, 0.29]], [[0.043, 0], [0.043, 0.13], [0.03, 0.17], [0.014, 0.19], [0.014, 0.25]], [[0.034, 0], [0.034, 0.2], [0.016, 0.24], [0.013, 0.31]]];
const DYES = [["#b86a24", "#f0dfb8", "#7d2a20"], ["#e4e2d6", "#c8372d", "#262523"], ["#2b231e", "#d8c07a", "#1c1a18"], ["#d3b83f", "#fbf6dc", "#b98f22"], ["#9b2f22", "#f6eee0", "#26211d"], ["#8fae4a", "#f7f7ea", "#4c6a24"], ["#c8d4d0", "#2f4a6d", "#b9bcc0"]];

/** Shelves of oak up to the ceiling along both sides, bottles between strips of light, a counter of brass, and a glass wall with an arch behind it. */
function shop(P) {
  if (P.light) return;
  const z = (h) => FLOOR + h, [a, b] = [X0 + 0.5, X1 - 0.5], [front, part, end] = [Y1 - 0.42, -16.3, Y0 + 0.5], HIGH = 5.95, c = chances(1664);
  P.block(S, L.herring, a, b, end, front, z(0), z(0.02), { cap: L.herring, sides: false });
  P.plate(S, L.ceiling, [[a, end], [b, end], [b, front], [a, front]], z(HIGH), { down: true });
  // Behind the gable and under the ceiling, plain walls close the room.
  const inner = P.wall(S, [a, front], [b, front]); inner.sheet(L.ceiling, [[0, z(5.3)], [b - a, z(5.3)], [b - a, z(HIGH)], [0, z(HIGH)]]); P.wall(S, [b, end], [a, end]).pane(L.olive, 0, b - a, z(0), z(HIGH));
  for (const [x, way] of [[a, 1], [b, -1]]) shelf(P, x, way, way > 0 ? -13.6 : -11.15, part, end, { z, c, HIGH });
  P.wall(S, [a, -13.6], [a, front]).pane(L.ceiling, 0, front + 13.6, z(0), z(HIGH)); P.wall(S, [b, front], [b, -11.15]).pane(L.ceiling, 0, front + 11.15, z(0), z(HIGH));
  if (!P.phone) { P.block(S, L.oak, a, a + 0.6, -13.5, -11.7, z(0), z(0.42)); P.block(S, { kind: 7, color: "#8d978f" }, a, a + 0.58, -13.48, -11.72, z(0.42), z(0.52)); for (const [y, dye] of [[-13.2, "#2f6c6e"], [-12.85, "#c1b79c"], [-12.1, "#3f4f45"]]) P.block(S, { kind: 7, color: dye }, a + 0.05, a + 0.2, y - 0.18, y + 0.18, z(0.52), z(0.88)); }

  // Above the shelves, white walls reach up to the ceiling.
  P.wall(S, [a + 0.01, part - 9.2], [a + 0.01, front]).pane(L.ceiling, 0, front - part + 9.2, z(4.9), z(HIGH)); P.wall(S, [b - 0.01, front], [b - 0.01, part - 9.2]).pane(L.ceiling, 0, front - part + 9.2, z(4.9), z(HIGH));

  // The counter, with light under it.
  const mid = (a + b) / 2, [k0, k1] = [mid - 1.6, mid + 1.6]; P.block(S, L.black2, k0 + 0.12, k1 - 0.12, -14.72, -13.98, z(0.02), z(0.12)); P.block(S, L.brass, k0, k1, -14.8, -13.9, z(0.12), z(1.1), { cap: { kind: 8, color: "#6d6148" } }); P.block(S, L.lamp, k0 + 0.05, k1 - 0.05, -14.75, -13.93, z(0.1), z(0.118));
  P.block(S, L.black2, k0 + 0.3, k1 - 0.3, -15.9, -15.3, z(0.02), z(1.22));

  // The glass wall: only its dark frame is drawn, with an arch at each side, and the upper floor behind it.
  const f = P.wall(S, [b - 0.42, part], [a + 0.42, part]), W = f.long, bars = [0, W * 0.2, W * 0.4, W * 0.6, W * 0.8, W];
  for (const u of bars) f.box(L.black2, u - 0.03, u + 0.03, z(0), z(u > 0.1 && u < W - 0.1 ? HIGH - 0.1 : 3.4), -0.05, 0.05, { skip: "tb" });
  for (const h of [2.3, 2.75]) f.box(L.black2, 0, W, z(h) - 0.035, z(h) + 0.035, -0.05, 0.05, { skip: "lr" }); f.box(L.black2, W * 0.2, W * 0.8, z(HIGH - 0.13), z(HIGH - 0.05), -0.05, 0.05);
  if (!P.phone) for (const s of [0, 1]) { const list = arc(s ? W - 1.35 : 1.35, z(3.4), 1.35, s ? 0 : 180, 90, 9); for (let i = 0; i < 9; i++) f.bar(L.black2, list[i], list[i + 1], 0.07, -0.05, 0.05); }
  P.block(S, { kind: 7, color: "#d9d1c0" }, a + 0.42, b - 0.42, end, part - 0.1, z(2.38), z(2.66), { cap: L.herring, under: L.ceiling }); if (!P.phone) P.block(S, L.black2, mid - 0.6, mid + 0.6, end + 0.02, end + 0.06, z(1.3), z(2));

  // Lamps on long cords, and strips of light along the ceiling.
  for (const x of [a + 1.25, b - 1.25]) P.block(S, L.lamp, x - 0.03, x + 0.03, end, front, z(HIGH - 0.05), z(HIGH - 0.02), { under: L.lamp });
  for (const [x, y, h] of P.phone ? [[mid - 1, -12.6, 3.3], [mid + 0.8, -13.2, 3]] : [[mid - 1.7, -12.3, 3.5], [mid - 0.9, -13.1, 3.1], [mid - 0.2, -12.5, 3.75], [mid + 0.5, -13.4, 3.2], [mid + 1.2, -12.8, 3.6], [mid + 1.9, -13.6, 3.25]]) { P.rod(S, L.black2, [[x, y, z(h)], [x, y, z(HIGH)]], 0.006, { sides: 3 }); P.turned(S, L.brass, [x, y], [[0, z(h - 0.015)], [0.075, z(h)], [0.03, z(h + 0.05)], [0.012, z(h + 0.1)]], { sides: P.phone ? 6 : 12 }); P.turned(S, L.lamp, [x, y], [[0, z(h - 0.07)], [0.034, z(h - 0.045)], [0.034, z(h - 0.02)], [0, z(h + 0.0)]], { sides: P.phone ? 5 : 10 }); }
}
/** One side of the shop: from the wall at `x`, shelves stand out in the direction `way`, from `y1` south to `y0`. */
function shelf(P, x, way, y1, part, y0, { z, c, HIGH }) {
  const deep = 0.42, face = x + way * deep, [LOW, UP] = [0.5, 4.95], f = way > 0 ? P.wall(S, [face, y0], [face, y1]) : P.wall(S, [face, y1], [face, y0]), long = y1 - y0, u = (y) => (way > 0 ? y - y0 : y1 - y);
  const pane = (look, ya, yb, h0, h1, d, o) => { const [p, q] = [u(ya), u(yb)].sort((i, j) => i - j); f.pane(look, p, q, z(h0), z(h1), d, o); };
  if (P.phone) { f.field(L.shelves, 0, long, z(LOW), z(UP)); f.pane(L.oak, 0, long, z(0), z(LOW), 0.01); f.pane(L.oak, 0, long, z(UP), z(HIGH), 0.01); return; }
  f.pane(L.oak, 0, long, z(0.07), z(LOW), 0); f.pane(L.lamp, 0, long, z(0.02), z(0.06), -0.04);
  // Behind the glass wall nobody comes close, so a picture is enough there.
  const seen = part - 1.6; pane(L.shelves, y0, seen, LOW, UP, -0.02);
  const rows = 10, step = (UP - LOW) / rows, bays = round((y1 - seen) / 1.02), wide = (y1 - seen) / bays;
  pane(L.oak, seen, y1, LOW, UP, -deep + 0.01, { tint: "#ffe3b6" });
  for (let j = 0; j <= rows; j++) { const h = LOW + j * step; f.box(L.oak, ...[u(seen), u(y1)].sort((p, q) => p - q), z(h) - 0.018, z(h) + 0.018, -deep + 0.01, 0, { skip: "" }); if (j) { const [p, q] = [u(seen), u(y1)].sort((i, k) => i - k); f.pane(L.lamp, p, q, z(h) - 0.034, z(h) - 0.018, -0.03); } if (j < rows) f.box(L.brass, ...[u(seen), u(y1)].sort((p, q) => p - q), z(h) + 0.095, z(h) + 0.105, -0.02, -0.01, { skip: "lr" }); }
  for (let i = 0; i <= bays; i++) {
    const y = y1 - i * wide, v = u(y); f.box(L.oak, v - 0.02, v + 0.02, z(LOW), z(UP), -deep + 0.01, 0.012, { skip: "tb" });
    // Above the shelves the boards bend toward the middle of the ceiling.
    const n = 7, G = (r, h, s) => S([face + way * r, y + s * 0.02, z(h)]), list = Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * (PI / 2); return [0.95 * (1 - cos(t)), UP - 0.75 + (HIGH - UP + 0.75) * sin(t)]; });
    for (let k = 0; k < n; k++) { const [p, q] = [list[k], list[k + 1]]; for (const s of [-1, 1]) { const four = [G(-deep, p[1], s), G(p[0], p[1], s), G(q[0], q[1], s), G(-deep, q[1], s)]; P.quad(L.oak, s * way > 0 ? four : four.reverse(), { uv: [[0, 0], [0.3, 0], [0.3, 0.1], [0, 0.1]] }); } const e = [G(p[0], p[1], -1), G(p[0], p[1], 1), G(q[0], q[1], 1), G(q[0], q[1], -1)]; P.quad(L.oak, way > 0 ? e : e.reverse(), { uv: [[0, 0], [0.03, 0], [0.03, 0.1], [0, 0.1]] }); }
    if (i === bays) break;
    for (let j = 0; j < rows; j++) {
      const h = LOW + j * step + 0.018, close = i < 3 && j < 8, dye = DYES[floor(c() * DYES.length)], shape = SHAPES[floor(c() * SHAPES.length)];
      if (close) for (let k = 0; k < 9; k++) { const yy = y - 0.09 - k * ((wide - 0.18) / 8), T = (look, l) => P.turned(S, look, [face - way * 0.1, yy], l.map(([r, q]) => [r, z(h + q)]), { sides: 6 }), top = shape.at(-1); T({ kind: 8, color: dye[0] }, shape); T({ kind: 4, color: dye[1] }, [[shape[0][0] + 0.002, 0.045], [shape[0][0] + 0.002, 0.125]]); T({ kind: 4, color: dye[2] }, [[top[0] + 0.004, top[1] - 0.05], [top[0] + 0.004, top[1]], [0, top[1]]]); }
      else { const row = floor(c() * 8), half = floor(c() * 2) / 2; pane(L.rows, y - wide + 0.03, y - 0.03, LOW + j * step + 0.018, LOW + j * step + 0.018 + step * 0.78, -0.11, { part: [half, row / 8, half + 0.5, (row + 1) / 8] }); }
    }
  }
}
