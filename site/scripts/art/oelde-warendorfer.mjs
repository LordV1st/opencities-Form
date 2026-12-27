// Buildings along Warendorfer Straße and Mühlenweg: four villas from around 1900 by the crossing, and the brick houses by the old town.
import { chance, HEIGHTS, house, PANE, shade, sources } from "./oelde-strassen.mjs";

const { abs, cos, max, min, PI, sin } = Math;

/** Follows a curve on a wall with a band whose top is `up`, `thick` high. */
const trace = (f, u0, u1, up, n, thick, d, color, more) => { for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map((k) => u0 + ((u1 - u0) * k) / n), [a, c] = [up(p), up(q)]; f.lean(p, q, min(a, c) - thick, a, c, d, color, more); } };
/** A curve like a bell: `z` at both ends and `rise` higher over `c`. */
const bell = (c, half, z, rise) => (x) => z + rise * cos((min(1, abs(x - c) / half) * PI) / 2) ** 2;
/** Railings of upright bars between a top and a bottom rail. They stand free, `d` before the wall. */
const railing = (f, u0, u1, z0, z1, color, { d = 0.05, step = 0.22, w = 0.04 } = {}) => {
  const n = max(1, Math.round((u1 - u0) / step)), more = { back: d - 0.06 };
  f.box(u0, u1, z1 - 0.06, z1, d, color, more); f.box(u0, u1, z0, z0 + 0.05, d, color, more);
  for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; f.box(u - w / 2, u + w / 2, z0 + 0.04, z1 - 0.05, d - 0.01, color, { back: d - 0.05 }); }
};
/** A roller shutter that is down, with its slats. */
const roller = (f, u0, u1, z0, z1, color, d, step = 0.24) => { f.box(u0, u1, z0, z1, d, color); f.rows(u0, u1, z0, z1, step, shade(color, -24), { d: d + 0.012, high: 0.04 }); };

/** Warendorfer Straße 25: a pale pink villa with half hips, a bay under a balcony and a gable over it, all full of white plaster ornaments. */
export function warendorfer_strasse_25() {
  const b = house(441079.587, 5742523.215, 89.65), { add, block, facet, plane, wall } = b;
  const PINK = "#ddd0cb", WHITE = "#f0eeeb", ROSE = "#c9a597", PLINTH = "#bba9a2", TILE = "#7b5d53", REAR = "#94594a", SLATE = "#63645f", BROWN = "#5b4540", SHUTTER = "#d9d6d1";
  const A = 2.5, Z = 17.55, D = 11, top = [5.5, 14], gx = 10.05;
  block(A + 0.08, Z - 0.08, 0, D, 0, 8.25, PINK);
  const r = b.saddle({ x0: A + 0.05, x1: Z - 0.05, front: [0.01, 8.798], back: [10.99, 8.505], top, hipL: { z: 11.95, x: 4.6 }, hipR: { z: 11.95, x: 15.7 }, wall: BROWN, tile: TILE, tileBack: REAR, tileHip: SLATE });
  plane([[A + 0.05, -0.4], [Z - 0.05, -0.4], [Z - 0.05, 0.01], [A + 0.05, 0.01]], 8.36, ([, y]) => r.F(y), BROWN, TILE); plane([[A + 0.05, 10.99], [Z - 0.05, 10.99], [Z - 0.05, 11.42], [A + 0.05, 11.42]], 8.0, ([, y]) => r.B(y), BROWN, REAR);
  // The gable over the bay, with its own roof
  block(7.5, 12.6, -0.62, 4, 7, 10.8, PINK);
  b.roof({ y0: -0.57, y1: 5.15, left: [7.3, 10.75], right: [12.8, 10.75], top: [gx, 13.55], wall: BROWN, tile: TILE, base: 10.6 });
  facet([[7.12, 2.0, r.F(2.0) + 0.05], [7.38, 2.0, r.F(2.0) + 0.05], [gx, 5.02, r.F(5.02) + 0.05], [gx - 0.22, 5.02, r.F(5.02) + 0.05]], 10, "#a9adaf", "#a9adaf");
  facet([[12.98, 2.0, r.F(2.0) + 0.05], [gx + 0.22, 5.02, r.F(5.02) + 0.05], [gx, 5.02, r.F(5.02) + 0.05], [12.72, 2.0, r.F(2.0) + 0.05]], 10, "#a9adaf", "#a9adaf");
  // Skylights and the chimney
  b.pane(4.9, 5.45, 3.3, 4.05, ([, y]) => r.F(y)); b.pane(14.95, 15.5, 3.3, 4.05, ([, y]) => r.F(y)); b.pane(13.6, 15.05, 9.75, 10.75, ([, y]) => r.B(y), { glass: "#c3cdd3" }); b.pane(7.45, 8.1, 9.5, 10.2, ([, y]) => r.B(y), { glass: "#c3cdd3" });
  block(12.3, 12.95, 6.35, 7.0, 11.9, 14.5, "#5d4b47"); block(12.22, 13.03, 6.27, 7.08, 14.5, 14.58, "#d7d8d6"); block(12.5, 12.75, 6.55, 6.8, 14.58, 14.78, "#c9c6bf");
  // The bay and its balcony
  const bay = [[7.55, 0], [7.69, -0.85], [9.2, -2.45], [11, -2.45], [12.5, -0.85], [12.6, 0]], slab = [[7.4, -0.6], [7.42, -1], [9.06, -2.8], [11.14, -2.8], [12.78, -1], [12.8, -0.6]], wider = (k) => bay.map(([x, y], i) => [x + (i < 2 ? -k : i > 3 ? k : i === 2 ? -k * 0.4 : k * 0.4), i && i < 5 ? y - k * (i === 2 || i === 3 ? 1 : 0.4) : y]);
  add(bay, 0, 7.1, PINK); add(wider(0.06), 0, 3.2, PLINTH); add(wider(0.14), 3.2, 3.4, WHITE); add(wider(0.09), 3.4, 3.6, WHITE); add(wider(0.05), 6.55, 6.62, WHITE); add(wider(0.18), 7.05, 7.22, WHITE);
  add(slab, 7.22, 7.56, ROSE); add(slab, 7.56, 7.62, "#a68478");
  const E = "#eae4df", rails = [[1, 2, 6], [2, 3, 6], [3, 4, 6]];
  for (const [i, j, n] of rails) { const p = slab[i], q = slab[j], f = wall(p, q), w = f.long, k = 0.02; f.box(0, w, 8.06, 8.18, k, E, { back: -0.22 }); f.box(0, w, 7.6, 7.68, k, E, { back: -0.2 }); for (const [a, c] of [[0, 0.34], [w - 0.34, w]]) f.box(a, c, 7.66, 8.08, 0, E, { back: -0.18 }); for (let s = 0; s < n; s++) { const u = 0.5 + ((s + 0.5) * (w - 1)) / n; f.box(u - 0.075, u + 0.075, 7.68, 7.9, -0.01, WHITE, { back: -0.16 }); f.box(u - 0.045, u + 0.045, 7.9, 8.07, -0.035, WHITE, { back: -0.13 }); } }
  for (const [x0, x1] of [[7.4, 7.6], [12.6, 12.8]]) { block(x0, x1, -1, -0.6, 7.6, 8.18, E); }

  /** Lines on the plinth, as if it were cut stone. */
  const stonework = (f, u0, u1, d = 0.075) => f.rows(u0, u1, 1.0, 3.15, 0.38, shade(PLINTH, -28), { d, high: 0.04 });
  const cellar = (f, u, w, d = 0.08) => { f.box(u - w / 2, u + w / 2, 1.7, 2.82, d, "#494c4e"); for (const k of [-1, 0, 1]) f.box(u + k * w * 0.27 - 0.02, u + k * w * 0.27 + 0.02, 1.7, 2.8, d + 0.03, WHITE); for (const z of [2.0, 2.5]) f.box(u - w / 2, u + w / 2, z, z + 0.05, d + 0.03, WHITE); };
  /** A capital: white scrolls over the pilaster. */
  const capital = (f, u0, u1) => { f.box(u0, u1, 7.45, 8.12, 0.05, ROSE); const n = u1 - u0 > 0.5 ? 3 : 2, w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const m = u0 + (i + 0.5) * w; f.box(m - w * 0.36, m + w * 0.36, 7.45, 7.86, 0.09, WHITE); f.box(m - w * 0.45, m + w * 0.45, 7.8, 8.08, 0.16, WHITE); f.box(m - w * 0.16, m + w * 0.16, 7.5, 7.98, 0.19, "#dcd6d1"); } };
  const pilaster = (f, u0, u1) => { f.box(u0, u1, 3.6, 7.4, 0.05, WHITE); f.rows(u0, u1, 3.7, 7.4, 0.52, "#d8d3ce", { d: 0.062, high: 0.03 }); f.box(u0 - 0.04, u1 + 0.04, 7.37, 7.46, 0.09, WHITE); capital(f, u0, u1); };
  /** The front of either side of the bay: pilasters, the frieze with its medallion, and the big window under a curved hood. */
  const side = (f, w, pu = [[0, 0.44], [w - 0.44, w]]) => {
    const c = w / 2; stonework(f, 0, w); f.box(-0.06, w, 0, 3.2, 0.06, PLINTH); f.box(-0.1, w, 3.2, 3.4, 0.14, WHITE); f.box(-0.06, w, 3.4, 3.6, 0.09, WHITE); cellar(f, c, 0.95);
    f.box(0, w, 7.4, 8.12, 0.02, ROSE); f.box(0, w, 7.36, 7.45, 0.07, WHITE); f.dentils(0.5, w - 0.5, 8.0, 8.1, WHITE, { step: 0.24, w: 0.12, d: 0.06 });
    for (const s of [-1, 1]) f.box(c + s * 1.08 - 0.82, c + s * 1.08 + 0.82, 7.55, 7.88, 0.05, WHITE); f.disc(c, 7.72, 0.19, 0.07, WHITE, 6);
    for (const [a, q] of pu) pilaster(f, a, q);
    // The hood swings up over the arch of the window
    const up = bell(c, 1.38, 6.58, 0.76); f.under(c - 1.28, c + 1.28, 6.3, (x) => up(x) - 0.05, 10, 0.05, WHITE); f.under(c - 0.8, c + 0.8, 6.56, (x) => up(x) - 0.14, 8, 0.07, "#e4dbd6"); trace(f, c - 1.38, c + 1.38, up, 12, 0.1, 0.17, WHITE);
    f.disc(c, 6.93, 0.15, 0.11, WHITE, 4); for (const [a, z0, q, z1] of [[-0.12, 6.86, -0.5, 6.66], [0.12, 6.86, 0.5, 6.66], [-0.1, 6.95, -0.42, 6.86], [0.1, 6.95, 0.42, 6.86]]) f.bar(c + a, z0, c + q, z1, 0.08, 0.1, WHITE);
    for (const s of [-1, 1]) { f.box(c + s * 1.07 - 0.17, c + s * 1.07 + 0.17, 4.12, 6.5, 0.06, WHITE); f.box(c + s * 1.1 - 0.1, c + s * 1.1 + 0.1, 5.62, 6.48, 0.13, WHITE); f.box(c + s * 1.1 - 0.13, c + s * 1.1 + 0.13, 5.58, 5.66, 0.15, WHITE); f.box(c + s * 1.1 - 0.06, c + s * 1.1 + 0.06, 5.44, 5.58, 0.12, WHITE); }
    f.arch(c, 1.84, 4.12, 6.1, 6.46, 0.08, "#d9d1cc"); f.win(c, 1.66, 4.14, 6.36, { cols: 1, bar: 0.26, arch: 0.3, d: 0.095, t: 0.08 }); f.box(c - 1.28, c + 1.28, 3.99, 4.12, 0.18, WHITE);
  };
  const F1 = wall([A, 0], [7.5, 0]), F2 = wall([12.6, 0], [Z, 0]); side(F1, 4.86); side(F2, F2.long);
  // The cornice, and the gutter over it
  for (const [f, w] of [[F1, 5], [F2, F2.long]]) { f.box(-0.12, w, 8.12, 8.22, 0.14, WHITE); f.box(-0.24, w, 8.22, 8.34, 0.26, WHITE); f.box(-0.3, w, 8.34, 8.42, 0.38, "#e2ddd8"); f.box(-0.02, w, 8.42, 8.5, 0.46, "#5c5350", { back: 0.3 }); }
  F2.box(F2.long, F2.long + 0.24, 8.22, 8.34, 0.26, WHITE); F2.box(F2.long, F2.long + 0.3, 8.34, 8.42, 0.38, "#e2ddd8"); F1.pipe(4.9, 0.3, 8.3, "#cfc7c1", 0.14); wall([12.6, 0], [Z, 0]).pipe(0.1, 0.3, 8.3, "#cfc7c1", 0.14);

  // The walls of the bay
  for (const [i, u, uw] of [[1, 1.08, 0.9], [2, 0.9, 0.9], [3, 1.12, 0.9]]) {
    const f = wall(bay[i], bay[i + 1]), w = f.long; stonework(f, 0, w); f.box(0, w, 5.52, 5.6, 0.05, WHITE); f.box(0, w, 4.2, 4.32, 0.05, WHITE); cellar(f, u, i === 2 ? 0.55 : 0.62);
    f.win(u, uw, 4.36, 6.4, { cols: 1, bar: 0.31, sur: WHITE, st: 0.14, sd: 0.07, top: 0.16, sill: true, t: 0.08 }); for (const s of [0.14, w - 0.14, u - 0.6, u + 0.6]) f.box(s - 0.065, s + 0.065, 6.8, 6.93, 0.06, WHITE);
    trace(f, u - 0.36, u + 0.36, (x) => 6.8 + 1.4 * (x - u) ** 2, 4, 0.09, 0.09, WHITE); for (const s of [-1, 1]) f.box(u + s * 0.36 - 0.05, u + s * 0.36 + 0.05, 6.8, 7.02, 0.08, WHITE);
  }
  // The gable: the balcony's door under a shell, and a window high up
  const G = wall([7.5, -0.62], [12.6, -0.62]), m = gx - 7.5;
for (const [d, less, color] of [[-0.03, 0.05, BROWN], [0, 0.2, PINK]]) G.shape([[-0.06, 10.86 - less], [m, 13.55 - less], [5.16, 10.86 - less]], 10.4, d, color);
  for (const [a, q] of [[-0.24, 0.34], [4.76, 5.34]]) { G.box(a, q, 10.62, 10.76, 0.24, WHITE); G.box(a + 0.08, q - 0.08, 10.5, 10.62, 0.16, WHITE); G.box(a + 0.14, q - 0.14, 10.42, 10.5, 0.1, WHITE); }
  roller(G, m - 1.15, m - 0.46, 7.62, 9.62, SHUTTER, 0.04); roller(G, m - 0.38, m + 1.15, 7.62, 9.62, SHUTTER, 0.04); G.box(m - 0.47, m - 0.37, 7.62, 9.64, 0.07, WHITE); for (const s of [-1, 1]) { G.box(m + s * 1.24 - 0.09, m + s * 1.24 + 0.09, 7.62, 9.66, 0.05, WHITE); G.box(m + s * 1.38 - 0.06, m + s * 1.38 + 0.06, 7.62, 9.6, 0.07, ROSE); }
  G.box(m - 1.55, m + 1.55, 9.62, 9.72, 0.16, WHITE); G.arch(m, 1.1, 9.72, 9.72, 10.27, 0.07, WHITE, { n: 12 }); G.arch(m, 0.88, 9.72, 9.72, 10.16, 0.085, "#d8cfc9", { n: 10 }); for (const a of [25, 58, 90, 122, 155]) G.bar(m + 0.1 * cos((a * PI) / 180), 9.76 + 0.1 * sin((a * PI) / 180), m + 0.38 * cos((a * PI) / 180), 9.74 + 0.38 * sin((a * PI) / 180), 0.09, 0.11, WHITE);
  G.win(m, 0.62, 11.25, 12.18, { cols: 1, sur: WHITE, st: 0.13, sd: 0.06, top: 0.05, sill: true });
  for (const f of [wall([7.5, 3], [7.5, -0.62]), wall([12.6, -0.62], [12.6, 3])]) { f.box(0, f.long, 10.55, 10.75, 0.1, WHITE); f.dentils(0, f.long, 10.42, 10.53, WHITE, { step: 0.26, w: 0.13, d: 0.06 }); }

  /** The end walls under the half hips: the wall in front of a white and a brown edge, so that all three end in smooth lines. */
  const gable = (f, at) => {
    const w = f.long, up = (y) => (y < 5.5 ? r.F(y) : r.B(y)), [hl, hr] = [r.atF(11.95), r.atB(11.95)].map(at).sort((p, q) => p - q), [zl, zr] = at(0) < at(D) ? [up(0), up(D)] : [up(D), up(0)];
    for (const [d, less, color] of [[-0.035, 0.1, BROWN], [-0.018, 0.2, WHITE], [0, 0.42, PINK]]) f.shape([[0, zl - less], [hl + less * 0.4, 11.95 - less * 0.75], [hr - less * 0.4, 11.95 - less * 0.75], [w, zr - less]], 3.5, d, color, { back: -0.3 });
    f.box(hl - 0.25, hr + 0.25, 11.88, 12.06, 0.26, BROWN);
    f.box(0, f.long, 0, 3.2, 0.04, PLINTH); f.box(-0.1, f.long + 0.1, 3.2, 3.4, 0.12, WHITE); f.box(0, f.long, 3.4, 3.55, 0.07, WHITE);
    for (const [a, q] of [[0, 0.55], [f.long - 0.55, f.long]]) { pilaster(f, a, q); for (const [z0, z1, out] of [[8.1, 8.22, 0.14], [8.22, 8.34, 0.24], [8.34, 8.42, 0.32]]) f.box(a - (a ? 0.2 : out), q + (a ? out : 0.2), z0, z1, out, WHITE); }
  };
  const S = wall([A, D], [A, 0]), N = wall([Z, 0], [Z, D]); gable(S, (y) => D - y); gable(N, (y) => y);
  // North: two closed louvred windows, two others and the garage
  for (const [u, w, open] of [[1.78, 1.0, 0], [4.05, 1.0, 0], [7.08, 1.0, 1], [8.9, 1.0, 1]]) {
    N.arch(u, w + 0.3, 4.12, 6.28, 6.5, 0.05, WHITE); N.arch(u, w, 4.12, 6.1, 6.3, 0.065, open ? PINK : "#c8b9b2"); N.box(u - w / 2 - 0.24, u + w / 2 + 0.24, 4.0, 4.12, 0.16, WHITE);
    if (open) N.win(u - 0.04, w - 0.14, 4.14, 5.92, { cols: 2, bar: 0.32, d: 0.08 }); else N.rows(u - w / 2 + 0.05, u + w / 2 - 0.05, 4.14, 6.12, 0.15, "#a8988f", { d: 0.078, high: 0.06 });
  }
  for (const u of [3.62, 7.36]) N.win(u, 0.98, 8.2, 9.98, { cols: 1, sur: WHITE, st: 0.14, sd: 0.06, top: 0.04, sill: true, t: 0.12 });
  cellar(N, 1.85, 0.85, 0.06); N.box(6.5, 9.6, 0.4, 2.7, 0.06, "#6d5d56"); N.rows(6.55, 9.55, 0.5, 2.65, 0.3, "#5b4c46", { d: 0.075 }); N.box(10.55, 10.75, 2.25, 2.65, 0.25, "#38393a"); N.pipe(6.05, 0.3, 3.1, "#cfc7c1");
  // South: the door to the terrace under a round pediment, small windows beside it, and one below
  const c = D - 5.45; roller(S, c - 0.82, c + 0.32, 7.0, 9.6, SHUTTER, 0.05); roller(S, c + 0.38, c + 0.82, 7.0, 9.6, SHUTTER, 0.05); S.box(c + 0.31, c + 0.39, 7, 9.62, 0.075, WHITE); for (const s of [-1, 1]) { S.box(c + s * 0.95 - 0.13, c + s * 0.95 + 0.13, 6.7, 10.02, 0.06, WHITE); for (const z of [7.4, 8.1, 8.7, 9.35]) S.box(c + s * 1.05 - 0.09, c + s * 1.05 + 0.09, z, z + 0.08, 0.1, WHITE); }
  S.box(c - 1.08, c + 1.08, 9.62, 10.1, 0.055, PINK); S.box(c - 1.1, c + 1.1, 10.02, 10.12, 0.12, WHITE); S.box(c - 1.1, c + 1.1, 10.12, 10.4, 0.05, WHITE); S.box(c - 1.24, c + 1.24, 10.4, 10.54, 0.2, WHITE); S.arch(c, 1.96, 10.54, 10.54, 11.05, 0.08, WHITE, { n: 12 }); S.arch(c, 1.6, 10.54, 10.54, 10.93, 0.095, "#dcd3ce", { n: 10 }); for (const a of [20, 45, 68, 90, 112, 135, 160]) S.bar(c + 0.08 * cos((a * PI) / 180), 10.6, c + 0.56 * cos((a * PI) / 180), 10.6 + 0.27 * sin((a * PI) / 180), 0.08, 0.12, WHITE);
  for (const [u, z] of [[D - 8.35, 8.2], [D - 2.25, 8.4]]) { S.win(u, 0.58, z, z + 1.05, { cols: 1, sur: WHITE, st: 0.13, sd: 0.06, top: 0.06, sill: true }); trace(S, u - 0.42, u + 0.42, (x) => z + 1.22 + 0.06 * abs(sin(((x - u) * PI) / 0.28)), 6, 0.09, 0.09, WHITE); }
  roller(S, D - 2.98, D - 1.52, 4.3, 5.66, SHUTTER, 0.03); S.box(D - 2.98, D - 1.52, 4.16, 4.32, 0.05, "#4c535a"); for (const u of [D - 3.1, D - 1.4]) S.box(u - 0.11, u + 0.11, 4.1, 5.72, 0.06, WHITE); S.box(D - 3.25, D - 1.25, 5.66, 5.82, 0.08, WHITE); S.box(D - 3.3, D - 1.2, 3.98, 4.1, 0.16, WHITE); S.box(D - 4.05, D - 3.88, 4.7, 5.2, 0.24, "#33363a");

  // The low part around the southwest corner, with the terrace on its roof
  const L = [[0.25, 4.45], [A, 4.45], [A, D], [7.8, D], [7.8, 13.1], [1.15, 13.1], [1.15, 6.5], [0.25, 6.5]], out = [[0.05, 4.25], [A, 4.25], [A, D], [8, D], [8, 13.3], [0.95, 13.3], [0.95, 6.7], [0.05, 6.7]];
  add(L, 0, 6.36, PINK); add(out, 6.36, 6.58, "#55504e"); const T = (p, q) => wall(p, q), W1 = T([0.25, 6.5], [0.25, 4.45]), W2 = T([0.25, 4.45], [A, 4.45]), W3 = T([1.15, 13.1], [1.15, 6.5]), W4 = T([7.8, 13.1], [1.15, 13.1]), W5 = T([7.8, D], [7.8, 13.1]);
  for (const f of [W1, W2, W3, W4, W5]) railing(f, 0, f.long, 6.62, 7.55, "#eceae6", { d: 0.08, step: 0.3 });
  W1.win(1.05, 0.8, 4.2, 5.5, { cols: 1, frame: "#e6e0db", sill: false }); W1.box(0.55, 1.55, 4.08, 4.18, 0.12, WHITE); W2.box(0.55, 1.95, 2.9, 5.1, 0.05, WHITE); W2.door(1.25, 1.1, 2.9, 4.95, "#e9e7e2", { d: 0.07 }); for (let i = 0; i < 6; i++) W2.box(0.86 + i * 0.14, 0.92 + i * 0.14, 3.3, 4.75, 0.105, "#3a4046"); W2.box(0.4, 2.2, 2.7, 2.9, 1.1, "#a09c96"); W2.box(0.4, 2.2, 1.8, 2.7, 0.9, PLINTH);
  for (let i = 0; i < 6; i++) W2.box(0.5, 2.1, 0, 2.62 - i * 0.28, 1.15 + (i + 1) * 0.28, "#a09c96", { back: 1.1 + i * 0.28 });
  roller(W3, 3.05, 5.3, 4.3, 5.4, SHUTTER, 0.03); W3.box(3.05, 5.3, 4.12, 4.3, 0.04, "#4c535a"); W3.box(2.95, 5.4, 4.0, 4.12, 0.12, WHITE); W4.win(1.8, 1.8, 4.2, 5.4, { shut: 0.8 }); W4.win(4.9, 1.6, 4.2, 5.4, { shut: 0.8 }); W5.win(0.75, 0.9, 4.2, 5.4, { cols: 1, shut: 0.7, sur: WHITE, st: 0.09, sd: 0.05 });
  for (const [f, u] of [[W3, 1.4], [W3, 4.2], [W4, 3.3]]) f.win(u, 0.7, 1.6, 2.4);

  // The back: a deck over the cellar, with a wall of pierced concrete blocks at its end
  const R = wall([Z, D], [A, D]); add([[7.8, D], [Z, D], [Z, 13.7], [12.6, 13.7], [12.6, 14.8], [7.8, 14.8]], 2.95, 3.2, "#d6d0ca"); block(12.9, 17.4, 13, 13.5, 0, 2.95, PINK); block(17.2, 17.4, D, 13.5, 0, 2.95, PINK); for (const [x, y] of [[8, 14.6], [12.3, 14.6]]) block(x - 0.15, x + 0.15, y - 0.15, y + 0.15, 0, 2.95, PINK);
  const K = wall([Z, D], [Z, 13.7]); K.box(0, 2.1, 3.2, 3.5, 0, "#8d7568", { back: -0.15 }); K.box(0, 2.1, 3.5, 5.36, -0.05, "#a9a49c", { back: -0.1 }); for (let i = 0; i < 6; i++) K.box(i * 0.39, i * 0.39 + 0.14, 3.5, 5.36, 0, "#dedad3", { back: -0.15 }); for (let j = 0; j < 6; j++) K.box(0, 2.1, 3.5 + j * 0.35, 3.6 + j * 0.35, 0.01, "#dedad3", { back: -0.16 }); K.box(2.1, 2.55, 3.2, 5.4, 0.01, "#93786a", { back: -0.4 }); K.box(0.7, 1.6, 0.4, 2.5, -0.12, "#a5968e", { back: -0.3 });
  railing(wall([12.6, 13.7], [7.8, 13.7]), 0, 0.1, 3.2, 4.2, WHITE); railing(wall([Z - 0.4, 13.7], [12.6, 13.7]), 0, 4.5, 3.2, 4.2, "#e9e7e2", { step: 0.32 }); railing(wall([12.6, 14.8], [7.8, 14.8]), 0, 4.8, 3.2, 4.2, "#e9e7e2", { step: 0.32 });
  R.box(-0.1, R.long, 7.98, 8.14, 0.32, WHITE); R.box(0, R.long, 7.85, 7.98, 0.18, WHITE); R.box(0, R.long, 8.02, 8.12, 0.44, "#a68f86", { back: 0.3 }); R.pipe(0.12, 3.2, 8, "#d2c8c2"); R.box(0.1, 4.9, 5.95, 6.2, 0.2, "#eeedea"); R.door(5.05, 0.75, 3.2, 5.4, SHUTTER, { d: 0.03 }); R.box(4.6, 5.5, 5.4, 5.52, 0.05, WHITE); R.win(1.5, 1.5, 3.3, 5.4, { cols: 2 }); R.win(3.5, 1.3, 3.3, 5.4, { cols: 2 });
  R.win(7.08, 0.86, 5.1, 7.05, { cols: 1, sur: WHITE, st: 0.14, sd: 0.05 }); railing(R, 6.65, 7.51, 5.1, 6.2, WHITE, { d: 0.14, step: 0.17 }); R.door(7.08, 0.86, 3.2, 4.95, "#e9e7e2", { pane: PANE }); R.win(8.95, 0.42, 3.9, 5.25, { cols: 1, sur: WHITE, st: 0.09, sd: 0.05 });
  return {
    id: "w276970961", zero: 93.68, name: "Warendorfer Straße 25", shapeSources: sources(276970961, ...[1, 2, 3].map((i) => `Warendorfer Straße 25, ${i}, Oelde, Landkreis Warendorf.jpg`)),
    notes: `${HEIGHTS} The street side, both gables and the upper part of the back follow the three photos. The map draws the south end 2.5 m too long, so it follows the aerial photo of the state. The lower back, hidden by bushes, and the steps are estimated.`, sections: b.out,
  };
}

/** Warendorfer Straße 29: a red brick villa with white plaster around every window, a small pediment and a porch to Mühlenweg. */
export function warendorfer_strasse_29() {
  const b = house(441088.075, 5742592.947, 88.44), { add, block, facet, plane, wall } = b;
  const BRICK = "#a65745", PORCH = "#935040", WHITE = "#f1efec", MAUVE = "#96817c", DARK = "#5d4a45", SLATE = "#5f625f", SIDE = "#4b4a4b", STONE = "#b89d92", PLASTER = "#ecebe7", SHUTTER = "#dbd9d5", ANNEX = "#7d4a3e";
  const W = 13.95, D = 14.6, off = (o) => [[-o, -o], [W + o, -o], [W + o, D + o], [5.4 - o, D + o], [5.4 - o, 13.55 + o], [-o, 13.55 + o]];
  add(off(0), 0, 9.05, BRICK); add(off(0.06), 0, 0.9, STONE); add(off(0.26), 9.0, 9.14, DARK); add(off(0.4), 9.12, 9.36, MAUVE); add(off(0.47), 9.36, 9.46, "#7e7672");
  // The hipped roof, and the smaller one over the part that stands out at the back
  const low = 9.46, P = [6.98, 6.78, 13.05], C = [[-0.5, -0.5], [14.45, -0.5], [14.45, 14.05], [-0.5, 14.05]].map(([x, y]) => [x, y, low]), k = (P[2] - low) / 7.47, R = [9.68, 10.3, low + 4.77 * k];
  for (let i = 0; i < 4; i++) facet([C[i], C[(i + 1) % 4], P], 9.4, SLATE, SLATE);
  facet([[14.45, 15.1, low], [4.9, 15.1, low], R], 9.4, SLATE, SLATE); facet([[4.9, 15.1, low], [4.9, 8.6, low], [9.68, 8.6, R[2]], R], 9.4, SLATE, SLATE); facet([[14.45, 14, low], [14.45, 15.1, low], R, [9.68, 9.4, R[2]]], 9.4, SLATE, SLATE);
  const E = wall([0, 0], [W, 0]), S = wall([0, 13.55], [0, 0]), N = wall([W, 0], [W, D]), Wa = wall([W, D], [5.4, D]), Wb = wall([5.4, 13.55], [0, 13.55]), Wc = wall([5.4, D], [5.4, 13.55]);
  for (const [f, u0, u1] of [[E, -0.5, W + 0.5], [S, -0.5, 3.5], [S, 9.6, 14.05], [N, -0.5, D + 0.5], [Wa, -0.5, 9.05], [Wb, 0.5, 5.9]]) f.box(u0, u1, 9.4, 9.53, 0.58, "#8e9396", { back: 0.44 });
  b.pane(2.2, 2.9, 3.9, 4.6, ([x]) => low + (x + 0.5) * k); block(4.18, 5.14, 4.9, 5.88, 11, 13.75, "#5f5a58"); block(4.02, 5.3, 4.74, 6.04, 13.92, 14.04, "#4b4c4d"); block(4.3, 5.02, 5.02, 5.76, 13.7, 13.94, "#5f5a58");
  // Dormers with hipped roofs to the street and to the north
  block(4.35, 9.45, 0.02, 6, 9.4, 11.35, SIDE); const H = wall([4.35, 0.02], [9.45, 0.02]); H.box(0, 5.1, 9.5, 11.08, 0.02, BRICK); H.box(-0.03, 5.13, 11.05, 11.4, 0.05, WHITE); const he = 11.38, ht = 13.0;
  facet([[3.95, -0.45, he], [9.85, -0.45, he], [6.9, 2.3, ht]], he - 0.06, "#6f6e6b", SLATE); facet([[3.95, -0.45, he], [6.9, 2.3, ht], [6.9, 6.6, ht], [3.95, 4.6, he]], he - 0.06, "#6f6e6b", SLATE); facet([[9.85, -0.45, he], [9.85, 4.6, he], [6.9, 6.6, ht], [6.9, 2.3, ht]], he - 0.06, "#6f6e6b", SLATE);
  for (const u of [1.48, 3.32]) { H.box(u - 0.75, u + 0.75, 9.55, 11.1, 0.05, WHITE); H.win(u, 1.0, 9.62, 10.98, { cols: 2, rows: 3, d: 0.065 }); }
  block(10.6, 13.35, 3.75, 5.55, 9.4, 11.3, SIDE); const J = wall([13.35, 3.75], [13.35, 5.55]); J.box(0, 1.8, 10, 11.3, 0.02, "#d9d7d2"); J.win(0.9, 1.2, 10.1, 11.15, { cols: 2 }); facet([[13.75, 3.4, 11.3], [13.75, 5.9, 11.3], [12.5, 4.65, 11.95]], 11.24, "#6f6e6b", SLATE); facet([[13.75, 3.4, 11.3], [12.5, 4.65, 11.95], [9.4, 4.65, 11.95], [9.4, 3.4, 11.3]], 11.24, "#6f6e6b", SLATE); facet([[13.75, 5.9, 11.3], [9.4, 5.9, 11.3], [9.4, 4.65, 11.95], [12.5, 4.65, 11.95]], 11.24, "#6f6e6b", SLATE);

  /** White bands along a wall, and the cornice between the floors. */
  const bands = (f, u0, u1, list = [[0.9, 1.07, 0.08], [1.65, 1.8, 0.05], [3.1, 3.26, 0.05], [3.9, 4.06, 0.05], [4.64, 4.96, 0.07], [5.72, 5.86, 0.14], [5.86, 6.04, 0.07], [7.16, 7.32, 0.05]]) => { for (const [z0, z1, d] of list) f.box(u0, u1, z0, z1, d, WHITE); f.box(u0, u1, 4.96, 5.1, 0.2, WHITE); f.box(u0, u1, 5.1, 5.13, 0.2, "#8b8783"); };
  const teeth = (f, u0, u1) => f.dentils(u0, u1, 8.8, 9.0, DARK, { step: 0.4, w: 0.2, d: 0.22 });
  /** A window on the ground floor: a flat arch with a keystone, a ledge and a panel under it. `sh` is how far its shutter is down. */
  const lower = (f, u, w, { sh = 0.7, panel = true } = {}) => {
    f.arch(u, w + 0.52, 1.8, 3.94, 4.34, 0.08, WHITE, { n: 8 }); f.win(u, w, 1.86, 4.1, { cols: w > 1.2 ? 1 : 1, arch: 0.2, d: 0.095, t: 0.08 }); if (sh) f.arch(u, w - 0.06, 4.08 - sh, 3.87, 4.06, 0.13, SHUTTER, { n: 6 });
    f.box(u - 0.13, u + 0.13, 4.06, 4.46, 0.15, "#e3dfda"); f.box(u - 0.18, u + 0.18, 4.44, 4.52, 0.17, WHITE); f.box(u - w / 2 - 0.36, u + w / 2 + 0.36, 1.74, 1.86, 0.2, "#cdc4bd"); for (const s of [-1, 1]) f.box(u + s * (w / 2 + 0.16) - 0.11, u + s * (w / 2 + 0.16) + 0.11, 2.4, 2.54, 0.11, WHITE);
    if (panel) { f.box(u - w / 2 - 0.18, u + w / 2 + 0.18, 1.07, 1.7, 0.09, WHITE); f.box(u - w / 2, u + w / 2, 1.18, 1.56, 0.105, "#e2dfda"); f.box(u - w / 2 + 0.05, u + w / 2 - 0.05, 1.23, 1.51, 0.12, WHITE); }
  };
  /** A window on the upper floor under a straight ledge. */
  const upper = (f, u, w, { sh = 0.3, panel = true, bar = 0.32, cols = 1 } = {}) => {
    f.box(u - w / 2 - 0.26, u + w / 2 + 0.26, 6.02, 8.42, 0.08, WHITE); f.win(u, w, 6.08, 7.95, { cols, bar, d: 0.095, t: 0.08, shut: sh }); f.box(u - w / 2 - 0.33, u + w / 2 + 0.33, 8.36, 8.46, 0.15, WHITE); f.box(u - w / 2 - 0.42, u + w / 2 + 0.42, 8.46, 8.6, 0.23, WHITE);
    if (panel) { f.box(u - w / 2 - 0.2, u + w / 2 + 0.2, 5.13, 5.74, 0.09, WHITE); f.box(u - w / 2 - 0.02, u + w / 2 + 0.02, 5.22, 5.64, 0.105, "#e2dfda"); f.box(u - w / 2 + 0.03, u + w / 2 - 0.03, 5.27, 5.59, 0.12, WHITE); }
  };
  // To the street
  bands(E, -0.05, W); teeth(E, -0.2, W + 0.2); E.pipe(4.1, 0, 9.0, "#8b9094", 0.16); E.pipe(9.4, 0, 9.0, "#8b9094", 0.13);
  lower(E, 2.32, 1.5); lower(E, 5.76, 0.96, { sh: 0.75 }); lower(E, 7.64, 0.96, { sh: 0.75 }); lower(E, 11.65, 1.5);
  upper(E, 2.32, 1.5, { sh: 0.85, bar: 0 }); upper(E, 5.76, 0.96); upper(E, 7.64, 0.96); upper(E, 11.65, 1.5, { sh: 0 });
  // The white bands turn the corner to the plain north side
  for (const [z0, z1] of [[0.9, 1.07], [1.65, 1.8], [3.1, 3.26], [3.9, 4.06], [4.64, 5.13], [5.72, 6.04], [7.16, 7.32]]) N.box(-0.05, 0.36, z0, z1, 0.07, WHITE);
  for (const [u, w, z0, z1] of [[6.85, 0.95, 5.95, 8], [6.85, 0.95, 1.9, 4.0], [12.4, 0.95, 1.9, 4.0]]) { N.arch(u, w + 0.24, z1 - 0.3, z1 - 0.12, z1 + 0.22, 0.03, "#83412f"); N.win(u, w, z0, z1, { cols: 1, bar: 0.34, arch: 0.16, d: 0.045 }); N.box(u - w / 2 - 0.25, u + w / 2 + 0.25, z0 - 0.16, z0, 0.12, "#6b4238"); }
  N.win(9.6, 0.9, 3.35, 4.05); N.pipe(8.9, 0, 9, "#8d5143"); N.box(10.5, 10.6, 0.9, 9, 0.05, "#7e4233"); N.box(0.36, D, 8.86, 9.0, 0.1, DARK);

  // To Mühlenweg: white corner stones, two pairs of windows, and the pediment over the door from the terrace
  bands(S, 8.5, 13.6); for (const [z0, z1, d] of [[5.72, 5.86, 0.14], [5.86, 6.04, 0.07], [7.16, 7.32, 0.05]]) S.box(0, 8.6, z0, z1, d, WHITE); teeth(S, -0.2, 13.75);
  for (const u of [10.4, 12.12]) {
    lower(S, u, 1.08); S.box(u - 0.72, u + 0.72, 6.02, 8.16, 0.08, WHITE); S.win(u, 1.08, 6.08, 7.98, { cols: 1, shut: 0.82, d: 0.095, t: 0.08 }); S.arch(u, 1.5, 8.12, 8.32, 8.66, 0.12, WHITE, { n: 8 }); S.arch(u, 1.2, 8.12, 8.14, 8.42, 0.135, "#dfdbd6", { n: 6 }); S.box(u - 0.82, u + 0.82, 8.2, 8.32, 0.16, WHITE);
    S.disc(u, 1.38, 0.14, 0.13, "#dedad5", 6); for (const s of [-1, 1]) { S.box(u + s * 0.58 - 0.1, u + s * 0.58 + 0.1, 5.56, 5.72, 0.16, WHITE); S.box(u + s * 0.58 - 0.07, u + s * 0.58 + 0.07, 5.42, 5.56, 0.1, WHITE); }
  }
  for (const u of [1.36, 3.12]) { S.box(u - 0.7, u + 0.7, 6.02, 8.2, 0.08, WHITE); S.win(u, 1.0, 6.08, 7.95, { cols: 1, shut: 0.85, d: 0.095, t: 0.08 }); S.arch(u, 1.4, 8.18, 8.36, 8.66, 0.1, WHITE, { n: 6 }); }
  S.awning(-0.1, 3.95, 8.5, 0.62, "#dedbd4", { drop: 0.14, front: 0.12, edge: "#f0eeea" });
  S.quoins(4.06, 1, 6.04, 8.8, WHITE, { long: 0.56, short: 0.4, high: 0.25, d: 0.075 }); S.quoins(9.1, -1, 5.9, 8.8, WHITE, { long: 0.76, short: 0.56, high: 0.25, d: 0.075 }); S.box(8.4, 9.12, 5.1, 5.74, 0.09, WHITE);
  for (let i = 0; i < 13; i++) S.box(8.36 + (i % 2) * 0.1, 9.05, 1.07 + i * 0.275, 1.32 + i * 0.275, 0.075 + 0.02 * chance(i, 3), i % 2 ? "#e6e2dd" : WHITE);
  S.box(5.6, 7.4, 6.02, 8.44, 0.08, WHITE); S.box(5.94, 7.06, 6.02, 8.08, 0.095, "#dcd8d3"); S.door(6.5, 0.98, 6.04, 7.98, "#e9e7e3", { pane: PANE, d: 0.11 }); S.box(6.04, 6.96, 7.52, 7.94, 0.15, SHUTTER); for (const s of [-1, 1]) { S.box(6.5 + s * 0.83 - 0.12, 6.5 + s * 0.83 + 0.12, 8.18, 8.44, 0.16, WHITE); S.box(6.5 + s * 0.83 - 0.09, 6.5 + s * 0.83 + 0.09, 8.04, 8.18, 0.12, WHITE); } S.box(5.4, 7.6, 8.44, 8.56, 0.24, WHITE); S.box(5.32, 7.68, 8.56, 8.68, 0.32, WHITE);
  const m = 6.55, pt = 11.15, px = (pt - low) / k - 0.5; facet([[0, 13.55 - m + 3.15, 9.34], [0, 13.55 - m, pt], [px, 13.55 - m, pt], [-0.4, 13.55 - m + 3.15, 9.34]].reverse(), 9.2, WHITE, SLATE); facet([[0, 13.55 - m - 3.15, 9.34], [-0.4, 13.55 - m - 3.15, 9.34], [px, 13.55 - m, pt], [0, 13.55 - m, pt]].reverse(), 9.2, WHITE, SLATE);
  S.shape([[m - 2.7, 9.42], [m, 10.95], [m + 2.7, 9.42]], 9.36, 0.06, WHITE); for (let i = 0; i < 5; i++) S.box(m - 1.42 + i * 0.28, m + 1.42 - i * 0.28, 9.44 + i * 0.22, 9.68 + i * 0.22, 0.08, BRICK); S.disc(m, 9.98, 0.36, 0.1, WHITE, 10); S.disc(m, 9.98, 0.2, 0.12, "#a49c96", 8);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const u = m + s * (2.55 - i * 0.42), z = 9.6 + i * 0.24; S.box(u - 0.09, u + 0.09, z - 0.1, z + 0.06, 0.24, DARK, { back: 0.05 }); }
  S.box(m - 3.1, m + 3.1, 9.14, 9.4, 0.52, MAUVE); S.verge([[m - 3.3, 9.36], [m, pt + 0.06]], 0.5, MAUVE, SLATE, { thick: 0.28, step: 0.1, under: "#7c6863" }); S.verge([[m, pt + 0.06], [m + 3.3, 9.36]], 0.5, MAUVE, SLATE, { thick: 0.28, step: 0.1, under: "#7c6863" });

  // The porch: one room behind a wide window, and an open corner with the stairs to the door
  const X = -3, y0 = 5.05, y1 = 13.67, top = 5.76; block(X, 0, 8.72, y1, 0, top, PORCH); block(X, 0, y0, 8.8, 0, 1.0, PORCH); block(X, 0, y0, 8.8, 4.2, top, PORCH); block(X, X + 0.36, y0, 6.05, 0.9, 4.3, PORCH); block(-0.62, 0, y0, y0 + 0.36, 0.9, 4.3, PORCH); block(X + 0.3, 0, y0 + 0.3, 8.72, 4.1, 4.21, "#dcd9d3");
  const F = wall([X, y1], [X, y0]), G = wall([X, y0], [0, y0]), L = wall([0, y1], [X, y1]); for (const f of [F, G, L]) { const w = f.long; f.box(-0.1, w + 0.1, 4.95, 5.12, 0.1, WHITE); f.box(-0.06, w + 0.06, 5.12, 5.17, 0.14, "#5c5f61"); f.box(-0.08, w + 0.08, top, top + 0.1, 0.08, "#7d8789", { back: -0.3 }); f.box(-0.05, w + 0.05, 0, 0.95, 0.05, STONE); f.rows(0, w, 0.05, 0.92, 0.3, shade(STONE, -26), { d: 0.062 }); }
  block(X + 0.2, -0.2, y0 + 0.2, y1 - 0.2, top - 0.25, top - 0.1, "#8b8d8c");
  F.box(0.5, 4.48, 1.5, 4.22, 0.05, WHITE); F.win(2.49, 3.6, 1.66, 4.06, { cols: 1, d: 0.065, t: 0.1, shut: 0.5 }); F.box(0.4, 4.58, 1.5, 1.62, 0.18, WHITE);
  F.box(4.95, 5.12, 1, 4.2, 0.05, WHITE); F.box(7.62, 7.78, 1, 4.2, 0.05, WHITE); F.box(4.95, 7.78, 4.06, 4.22, 0.05, WHITE); F.box(5.1, 7.64, 1.8, 1.93, 0.04, WHITE, { back: -0.24 }); F.box(5.1, 7.64, 1.0, 1.12, 0.02, WHITE, { back: -0.22 }); for (let i = 0; i < 9; i++) F.box(5.2 + i * 0.27, 5.32 + i * 0.27, 1.1, 1.82, 0, WHITE, { back: -0.14 });
  G.box(0.2, 0.36, 1, 4.1, 0.05, WHITE); G.box(2.38, 2.6, 1, 4.1, 0.05, WHITE); G.box(0.2, 2.6, 4.02, 4.18, 0.05, WHITE);
  // Inside the open corner
  const B = wall([0, 8.72], [0, y0]), I = wall([X, 8.72], [0, 8.72]); I.box(0.36, 3, 1, 4.1, 0.02, PLASTER); B.box(0, 3.5, 1, 4.1, 0.1, PLASTER); B.arch(1.95, 1.2, 1, 3.5, 4.0, 0.12, "#3b2f2b"); B.door(1.95, 1.0, 1, 3.2, "#4a372f", { d: 0.14 });
  for (let i = 0; i < 6; i++) block(X + 0.3, -0.45, y0 - 0.3 * (i + 1), y0 - 0.3 * i, 0, 0.95 - i * 0.165, "#a19a93");
  const Q = wall([X + 0.24, y0], [X + 0.24, y0 - 1.95]); Q.bar(0, 1.92, 1.9, 0.95, 0.1, 0.05, WHITE, { back: -0.03 }); Q.bar(0, 1.12, 1.9, 0.15, 0.07, 0.04, WHITE, { back: -0.03 }); for (let i = 0; i < 7; i++) { const u = 0.05 + i * 0.3, z = 1.08 - u * 0.51; Q.box(u - 0.04, u + 0.04, z, z + 0.8, 0.03, WHITE, { back: -0.03 }); if (i < 6) Q.disc(u + 0.15, z + 0.32, 0.11, 0.03, WHITE, 4); }
  L.box(0.42, 2.58, 1.5, 4.12, 0.05, WHITE); L.win(1.5, 1.7, 1.66, 3.95, { cols: 2, d: 0.065, shut: 0.44 }); L.box(0.35, 2.65, 1.42, 1.54, 0.16, WHITE);

  // The back is white plaster, with the stairs' window over the side door
  Wa.box(0, Wa.long, 0.9, 9.0, 0.03, PLASTER); Wb.box(0, 5.12, 0.9, 9.0, 0.03, PLASTER); Wc.box(0, Wc.long, 0.9, 9.0, 0.03, PLASTER); Wb.box(4.75, 5.55, 4.64, 5.13, 0.12, WHITE); Wb.box(5.12, 5.55, 5.72, 6.04, 0.12, WHITE); Wb.pipe(4.68, 0, 9, "#8b9094", 0.14); for (const f of [Wa, Wb, Wc]) f.box(0, f.long, 8.86, 9.0, 0.1, DARK);
  Wa.win(5.2, 0.86, 5.95, 7.8, { cols: 1, arch: 0.2, bar: 0.35, d: 0.045 }); Wa.box(4.45, 6.0, 5.75, 5.87, 0.14, WHITE); Wa.win(5.2, 0.86, 2.1, 3.95, { cols: 1, arch: 0.2, d: 0.045, shut: 0.45 });
  Wb.win(0.42, 0.72, 4.4, 6.9, { cols: 1, arch: 0.2, bar: 0.33, d: 0.045 }); Wb.box(0.02, 0.95, 4.2, 4.32, 0.14, WHITE); Wb.win(3.35, 1.25, 1.75, 3.95, { cols: 1, shut: 0.18, d: 0.045 }); Wb.box(2.4, 4.2, 1.58, 1.7, 0.16, WHITE); Wb.arch(0.45, 0.95, 1, 2.6, 2.86, 0.045, "#c9c7c2"); Wb.door(0.45, 0.8, 1, 2.6, "#4b3a33", { d: 0.06 }); Wb.box(2.5, 3.6, 4.35, 4.42, 0.06, WHITE); Wb.box(2.5, 3.6, 5.0, 5.07, 0.06, WHITE);
  Wc.win(0.52, 0.34, 5.8, 6.7, { cols: 1, d: 0.045 }); Wc.win(0.52, 0.34, 1.9, 2.95, { cols: 1, rows: 3, d: 0.045 }); block(4.35, 5.95, 13.56, 14.95, 3.5, 3.64, "#e6e4df"); for (let i = 0; i < 5; i++) block(4.4, 5.36, 13.55 + i * 0.28, 13.83 + i * 0.28 + 0.6, 0, 0.98 - i * 0.2, "#a5a19b");
  // The low brick wing behind the house, with a small balcony
  block(10, W, D, 16.8, 0, 7.0, ANNEX); block(9.6, 16.1, 16.8, 20.4, 0, 7.0, ANNEX); block(9.75, W + 0.12, D, 16.9, 7.0, 7.2, "#8d8c89"); block(9.35, 16.3, 16.65, 20.6, 7.0, 7.2, "#8d8c89"); block(15, 15.9, 19.2, 20.1, 7.2, 8.0, "#5c4b46");
  const V = wall([10, 16.8], [10, D]), Y = wall([9.6, 20.4], [9.6, 16.8]), Z = wall([W, D], [W, 16.8]); V.box(0.55, 1.5, 5.3, 6.2, 0.03, "#b9c2c4"); for (const a of [0.79, 1.02, 1.26]) V.box(a - 0.02, a + 0.02, 5.3, 6.2, 0.045, "#8f9a9d"); roller(Y, 0.9, 3.2, 3.8, 6.2, SHUTTER, 0.03); block(8.2, 9.6, 16.9, 20.4, 3.5, 3.7, "#c9c6c0"); block(8.2, 8.26, 16.9, 20.4, 3.6, 4.85, "#e8e7e3"); for (const y of [16.9, 20.34]) block(8.2, 9.6, y, y + 0.06, 3.6, 4.85, "#e8e7e3");
  Z.win(1.05, 0.9, 5.0, 6.4, { shut: 0.95 }); Z.win(1.05, 0.9, 1.9, 3.2); const T = wall([16.1, 20.4], [9.6, 20.4]); for (const u of [1.6, 4.4]) { T.win(u, 1.4, 4.4, 5.8); T.win(u, 1.4, 1.3, 2.7); }
  return {
    id: "w306217897", zero: 95.31, name: "Warendorfer Straße 29", shapeSources: sources(306217897, ...[1, 2, 3, 4].map((i) => `Warendorfer Straße 29, ${i}, Oelde, Landkreis Warendorf.jpg`)),
    notes: `${HEIGHTS} All four sides follow the photos. The porch and the low wing behind the house aren't on the map, and are placed after the photos and the aerial photo of the state. What hedges and trees hide, such as the cellar and the back of the wing, is estimated.`, sections: b.out,
  };
}

/** A steep roof that swings out at its foot, along a wall from `p` to `q`. `form` lists how far in from the wall it is at each height, as [in, z] from the foot up. `turns` says at which ends it goes around an outer corner. */
const skirt = (b, p, q, form, base, color, tile, turns = [0, 0]) => {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], at = (u, o) => [p[0] + t[0] * u - t[1] * o, p[1] + t[1] * u + t[0] * o];
  for (let i = 0; i + 1 < form.length; i++) { const [[o0, z0], [o1, z1]] = [form[i], form[i + 1]]; b.plane([at(turns[0] * o0, o0), at(long - turns[1] * o0, o0), at(long - turns[1] * o1, o1), at(turns[0] * o1, o1)], min(base, z0 - 0.06), ([x, y]) => z0 + ((-(x - p[0]) * t[1] + (y - p[1]) * t[0] - o0) * (z1 - z0)) / (o1 - o0), color, tile); }
};

/** Warendorfer Straße 27: a white villa under steep slate roofs, with a bow and a balcony in its gable, two open corners with stone pillars, and a tower with a timber top. */
export function warendorfer_strasse_27() {
  const b = house(441078.905, 5742549.129, 87.07), { add, block, facet, plane, wall } = b;
  const WHITE = "#efeeeb", SLATE = "#4d4b4f", ROOF = "#56554f", MOSS = "#54553f", BLUE = "#6f9fc1", SKY = "#a9c0d2", TIMBER = "#4f3b36", RED = "#5c433c", METAL = "#a9adb0", SAND = ["#a1977f", "#938e7e", "#88867b", "#a89a78", "#7b7b74"], STONE = "#8d887a", BRICK = "#7a4a3e";
  add([[0, 0], [5.35, 0], [5.35, -1.88], [10.4, -1.88], [10.4, -0.97], [14.94, -0.97], [14.94, 14.67], [10.41, 14.67], [10.41, 9.33], [0.44, 9.33], [0.44, 5.63], [0, 5.63]], 0, 4.7, WHITE);
  block(1.1, 13.6, 0.35, 8.8, 4.6, 7.95, SLATE); block(-0.06, 1.2, 0.3, 5.3, 4.5, 7.8, SLATE);

  // The big roof: its ridge runs along the street, with a half hip over the south gable
  const A = [5, 4.7, 13.5], B = [9.4, 4.7, 13.5], e = 0.25, k = 1.25, ez = A[2] - k * (A[1] - e), hz = A[2] - k * (A[1] - 1.3);
  facet([[-0.12, e, ez], [14.25, e, ez], B, A, [-0.12, 1.3, hz]], 7.7, SLATE, ROOF); facet([[-0.12, 4.25, hz], [-0.12, 1.3, hz], A], 7.8, SLATE, ROOF); facet([[-0.12, 5.25, 7.75], [-0.12, 4.25, hz], A], 7.7, SLATE, ROOF);
  facet([[0.9, 9.05, 7.95], [0.9, 4.6, 7.95], A], 7.8, SLATE, ROOF); facet([[14.25, 9.05, 7.95], [0.9, 9.05, 7.95], A, B], 7.8, SLATE, ROOF); facet([[14.25, e, ez], [14.25, 9.05, ez], B], 7.7, SLATE, ROOF);
  // It runs on over the entrance in the north, over the open corner in the south and over the low rooms behind
  const north = ([x]) => 6.27 + (18.05 - x) * 0.51, box = ([, y]) => 6.72 + (y + 1.95) * 0.56; plane([[14.0, -0.4], [18.05, -0.4], [18.05, 4.4], [14.0, 4.4]], 6.14, north, SLATE, MOSS); plane([[1.94, -1.95], [5.2, -1.95], [5.2, 0.6], [1.94, 0.6]], 6.6, box, SLATE, ROOF);
  const rear = ([, y]) => 8 - (y - 8.95) * 0.28; plane([[10.3, 8.8], [13.4, 8.8], [13.4, 15.05], [10.3, 15.05]], 6.15, rear, SLATE, ROOF); plane([[7.2, 8.8], [10.35, 8.8], [10.35, 12.15], [7.2, 12.15]], 6.95, rear, SLATE, ROOF);
  // Steep slates under the big roof, from the gutters up
  const S1 = [[-0.45, 4.86], [0, 5.06], [0.13, 5.6], [0.22, 6.5], [0.3, 8]], S2 = [[-0.45, 4.86], [0, 5.08], [0.5, 5.6], [0.85, 6.5], [1.24, 8.05]], S3 = [[-0.5, 4.86], [0, 5.06], [0.25, 5.6], [0.4, 6.6], [0.55, 8]], S4 = [[-0.4, 4.75], [0, 5.05], [0.2, 5.7], [0.35, 6.6], [0.52, 7.8]];
  skirt(b, [0, 0], [2.1, 0], S1, 4.72, SLATE, SLATE); skirt(b, [10.2, -0.97], [14.94, -0.97], S2, 4.72, SLATE, SLATE, [0, 1]); skirt(b, [14.94, -0.97], [14.94, 1], S2, 4.72, SLATE, SLATE, [1, 0]);
  skirt(b, [0.44, 9.33], [0.44, 5.3], S3, 4.72, SLATE, SLATE, [1, 0]); skirt(b, [5.6, 9.33], [0.44, 9.33], S3, 4.72, SLATE, SLATE, [0, 1]); skirt(b, [5.35, 0.6], [5.35, -1.62], S4, 4.62, SLATE, SLATE); skirt(b, [10.4, -1.62], [10.4, 0.2], S4, 4.62, SLATE, SLATE);
  const E = wall([0, 0], [10, 0]), F = wall([10.4, -0.97], [14.94, -0.97]), S = wall([0, 5.63], [0, 0]), R = wall([0.44, 9.33], [0.44, 5.63]), W = wall([5.5, 9.33], [0.44, 9.33]), Q = wall([14.94, -0.97], [14.94, 0]);
  for (const [f, u0, u1] of [[E, 0, 2.05], [F, 0.3, 5.36], [Q, -0.42, 0.8], [R, -0.42, 3.72], [W, 0.6, 5.48]]) { f.box(u0, u1, 4.58, 4.76, 0.4, WHITE); f.box(u0, u1 + 0.04, 4.76, 4.9, 0.5, RED); }
  // Chimneys
  for (const [x0, x1, y0, y1, z0] of [[5.1, 6.35, 4.0, 5.15, 11.6], [10, 11.15, 4.25, 5.4, 11]]) { block(x0, x1, y0, y1, z0, 13.9, SLATE); block(x0 - 0.06, x1 + 0.06, y0 - 0.06, y1 + 0.06, 13.9, 14.04, "#d9dad8"); block(x0 + 0.2, x1 - 0.2, y0 + 0.2, y1 - 0.2, 14.04, 14.18, "#7a4a40"); block(x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05, 14.18, 14.25, "#5a5b5c"); }
  block(5.5, 6.15, 6.95, 7.55, 9, 13.3, BRICK); block(5.74, 5.9, 7.17, 7.33, 13.3, 14.2, BRICK); block(11.7, 12.25, 8.35, 8.9, 7.6, 12.4, BRICK); block(11.9, 12.06, 8.55, 8.71, 12.4, 13.2, BRICK);
  for (const [x0, x1, y0, y1] of [[2.6, 3.05, 1.75, 2.45], [11.05, 11.5, 1.75, 2.45]]) b.pane(x0, x1, y0, y1, ([, y]) => A[2] - k * (A[1] - y), { glass: "#b9c1c4", frame: "#8d9192" });

  /** A blue window in a white wall, with a crossbar, small panes over it and a blue ledge. */
  const blue = (f, u, w, z0, z1, { cols = 2, ledge = true } = {}) => { f.box(u - w / 2, u + w / 2, z0, z1, 0.018, BLUE); f.win(u, w - 0.06, z0 + 0.03, z1, { cols, bar: 0.34, frame: BLUE, d: 0.032, t: 0.075 }); const top = z1 - (z1 - z0) * 0.34; f.box(u - w / 2 + 0.1, u + w / 2 - 0.1, (top + z1) / 2 - 0.02, (top + z1) / 2 + 0.02, 0.07, BLUE); for (let i = 0; i < cols; i++) { const c = u + ((i + 0.5) / cols - 0.5) * (w - 0.1); f.box(c - 0.02, c + 0.02, top + 0.03, z1 - 0.06, 0.07, BLUE); } if (ledge) f.box(u - w / 2 - 0.14, u + w / 2 + 0.1, z0 - 0.12, z0, 0.16, "#6389a3"); };
  /** Two white windows with small panes, side by side in slate. */
  const pair = (f, us, w, z0, z1) => { for (const u of us) { f.win(u, w, z0, z1, { cols: 2, bar: 0.34, rows: 2, d: 0.05, t: 0.06 }); f.box(u - w / 2 + 0.05, u + w / 2 - 0.05, z1 - 0.27, z1 - 0.235, 0.085, "#f1f1ed"); } f.box(us[0] - w / 2 - 0.12, us.at(-1) + w / 2 + 0.12, z0 - 0.08, z0, 0.13, "#a7aaad"); };
  /** A small white window in slate, wider than high. */
  const slot = (f, u, w, z0, z1, cols = 2) => { f.win(u, w, z0, z1, { cols, d: 0.05, t: 0.06 }); f.box(u - w / 2 - 0.05, u + w / 2 + 0.05, z0 - 0.05, z0, 0.1, "#c9cbca"); };

  // The south side: a slate gable with a round window, and beside it a dormer over the lower wall
  const G = wall([-0.06, 5.63], [-0.06, 0]); G.shape([[-0.05, 4.95], [0.08, 5.3], [0.2, 6.2], [0.38, 7.8], [1.36, 9.24], [4.32, 9.24], [5.15, 7.95], [5.3, 6.5], [5.45, 5.6], [5.63, 5.08], [6.03, 4.92]], 4.52, 0.02, SLATE);
  G.rows(0.4, 5.1, 4.6, 7.8, 0.32, shade(SLATE, -12), { d: 0.034, high: 0.03 }); G.rows(1.35, 4.3, 7.8, 9.2, 0.32, shade(SLATE, -12), { d: 0.034, high: 0.03 });
  G.arch(2.86, 1.5, 5.62, 6.62, 7.36, 0.045, "#77787c"); G.win(2.92, 1.18, 5.66, 7.28, { cols: 2, bar: 0.4, arch: 0.58, d: 0.06 }); G.box(2.05, 3.65, 5.48, 5.62, 0.16, METAL);
  blue(S, 4.62, 0.95, 1.8, 3.74); blue(R, 1.22, 0.95, 1.72, 3.72); for (const u of [2.5, 3.25]) S.win(u, 0.42, 0.05, 0.42, { cols: 1, frame: "#8fa9bb" });
  block(0.32, 1.6, 5.35, 7.4, 5.2, 7.05, SLATE); const D = wall([0.32, 7.4], [0.32, 5.35]); pair(D, [0.52, 1.36], 0.54, 5.45, 6.8); facet([[-0.2, 7.95, 7.05], [-0.2, 5.1, 7.05], [1.35, 5.1, 8.45], [1.35, 7.95, 8.45]], 6.95, SLATE, ROOF);

  // The open corner in the south, under a box of slates that leans on a stone pillar
  block(2.05, 4.72, -1.57, 0.4, 4.25, 6.75, SLATE); block(2.0, 4.78, -1.63, 0, 4.02, 4.27, RED); block(2.1, 4.7, -1.55, 0, 3.98, 4.04, WHITE);
  const H = wall([2.05, 0.4], [2.05, -1.57]), I = wall([2.05, -1.57], [4.72, -1.57]); H.shape([[0, 7.95], [1.97, 6.88]], 6.6, 0.02, SLATE); H.rows(0, 1.97, 4.3, 6.9, 0.32, shade(SLATE, -12), { d: 0.03 }); I.rows(0, 2.67, 4.3, 6.6, 0.32, shade(SLATE, -12), { d: 0.03 });
  slot(H, 1.28, 0.66, 6.06, 6.52); slot(I, 0.62, 0.78, 6.02, 6.48); slot(I, 2.12, 0.74, 5.98, 6.42); I.box(-0.1, 3.1, 6.6, 6.72, 0.42, METAL, { back: 0.33 }); for (let i = 0; i < 7; i++) I.box(0.1 + i * 0.4, 0.26 + i * 0.4, 4.16, 4.28, 0.1, "#46342f");
  block(2.05, 4.72, -1.57, 0, 0, 0.72, STONE); block(2.0, 4.85, -1.65, 0, 0.72, 0.84, "#77756d");
  block(2.07, 2.65, -1.55, -0.95, 0.84, 4.0, STONE); for (const [f, w] of [[wall([2.07, -0.95], [2.07, -1.55]), 0.6], [wall([2.07, -1.55], [2.65, -1.55]), 0.58], [wall([2.65, -1.55], [2.65, -0.95]), 0.6]]) f.stones(0, w, 0.84, 4.0, SAND, { high: 0.29, long: 0.36, d: 0.015 });
  /** A blue balustrade of boards between posts. */
  const fence = (f, u0, u1, z, posts) => { f.box(u0, u1, z + 0.68, z + 0.78, 0, BLUE, { back: -0.1 }); f.box(u0, u1, z + 0.08, z + 0.16, 0, BLUE, { back: -0.1 }); const n = Math.round((u1 - u0) / 0.17); for (let i = 0; i < n; i++) f.box(u0 + (i + 0.25) * (u1 - u0) / n, u0 + (i + 0.8) * (u1 - u0) / n, z + 0.12, z + 0.7, -0.03, BLUE, { back: -0.08 }); for (const u of posts) { f.box(u - 0.11, u + 0.11, z, z + 0.88, 0.03, BLUE, { back: -0.16 }); f.box(u - 0.09, u + 0.09, z + 0.88, z + 0.94, 0.01, "#83aecb", { back: -0.14 }); } };
  fence(I, 0.62, 2.62, 0.84, [0.74, 1.62, 2.5]); fence(wall([2.05, 0], [2.05, -0.95]), 0.02, 0.93, 0.84, [0.14]);
  const J = wall([5.35, 0], [5.35, -1.88]); J.box(0.02, 0.72, 0.84, 2.85, 0.02, BLUE); J.win(0.37, 0.6, 1.0, 2.8, { cols: 2, rows: 4, frame: BLUE, pane: "#8b8468", d: 0.035 }); J.pipe(1.3, 0, 4.4, "#dfe0df", 0.1);
  blue(E, 1.0, 1.0, 1.8, 3.74); E.pipe(0.2, 0, 4.6, "#dfe0df", 0.12);

  // The white gable to the street, with a bow, a balcony on it and a door behind
  const V = wall([5.35, -1.88], [10.4, -1.88]), left = [[-0.38, 4.62], [-0.36, 4.78], [-0.05, 5.0], [0.18, 5.65], [0.34, 6.6], [0.53, 7.8]], rightSide = [[4.52, 7.8], [4.66, 6.6], [4.88, 5.55], [5.14, 5.02], [5.44, 4.78], [5.46, 4.62]];
  V.shape([...left, [1.25, 7.8]], 4.55, 0.02, WHITE, { back: -0.28 }); V.shape([[3.75, 7.8], ...rightSide], 4.55, 0.02, WHITE, { back: -0.28 }); block(5.92, 6.6, -1.86, 0.6, 4.6, 7.6, WHITE); block(9.1, 9.82, -1.86, 0.6, 4.6, 7.6, WHITE); block(5.92, 9.82, -0.88, 0.6, 4.6, 7.6, WHITE); block(5.92, 9.82, -1.86, 0.6, 7.5, 7.9, WHITE);
  b.roof({ y0: -2.04, y1: 2.7, left: [5.42, 7.8], right: [10.28, 7.8], top: [7.85, 10.6], wall: SLATE, tile: ROOF, tileRight: MOSS, base: 7.62 });
  const up = (u) => 10.6 - abs(u - 2.5) * 1.152, under = (low, d, c) => V.shape([[0.3, up(0.3) - low], [2.5, 10.6 - low], [4.7, up(4.7) - low]], 7.8, d, c); under(0.09, 0.18, WHITE); under(0.3, 0.195, "#d2d0cb"); under(0.34, 0.21, WHITE); under(0.45, 0.225, "#dad8d4"); under(0.48, 0.24, WHITE); V.box(0.53, 4.52, 7.5, 7.82, 0.02, WHITE);
  for (const [a, c] of [[0.02, 1.3], [3.7, 4.98]]) { V.box(a + 0.12, c - 0.06, 7.64, 7.76, 0.24, WHITE); V.box(a + 0.05, c, 7.76, 7.85, 0.32, WHITE); V.box(a, c + 0.05, 7.85, 7.94, 0.38, "#e3e2de"); }
  for (const u of [2.08, 2.95]) { V.box(u - 0.27, u + 0.27, 8.24, 8.62, 0.255, "#cfcecb"); V.win(u + 0.02, 0.36, 8.27, 8.57, { cols: 2, frame: "#8fa3b2", d: 0.27, t: 0.05 }); }
  const K = wall([5.35, -0.88], [10.4, -0.88]); K.box(1.36, 3.74, 4.9, 7.32, 0.02, BLUE); for (const u of [1.92, 2.56, 3.2]) K.win(u, 0.4, 5.25, 7.12, { cols: 1, bar: 0.36, d: 0.04 });
  const mx = 7.9, my = -1.4255, bow = (r, list) => list.map((a) => [mx + r * sin((a * PI) / 180), my - r * cos((a * PI) / 180)]), turnsAt = [-76.2, -67.5, -40.5, -13.5, 13.5, 40.5, 67.5, 76.2], close = (r) => [...bow(r, turnsAt), [mx + 1.7, -1.7], [mx - 1.7, -1.7]];
  add(close(1.7), 0, 4.8, WHITE); add(close(1.905), 0, 1.6, WHITE); add(close(1.905), 3.04, 3.2, WHITE); add(close(1.905), 3.86, 4.84, WHITE); add(close(1.98), 4.84, 4.93, "#7d5048"); add(close(2.0), 1.56, 1.7, "#6d8a9c");
  const inner = bow(1.7, turnsAt), outer = bow(1.905, turnsAt), rail = bow(1.9, turnsAt);
  for (let i = 0; i < 7; i++) {
    const f = wall(outer[i], outer[i + 1]), g = wall(inner[i], inner[i + 1]), r = wall(rail[i], rail[i + 1]), w = f.long, n = Math.round(w / 0.125);
    if (i % 6) { for (const [a, c] of [[0, 0.1], [w - 0.1, w]]) f.box(a, c, 1.6, 4, 0, WHITE, { back: -0.22 }); const m = g.long / 2; g.box(m - 0.36, m + 0.36, 1.7, 3.05, 0.02, BLUE); g.win(m, 0.66, 1.72, 3.03, { cols: 1, frame: BLUE, pane: "#7e8284", d: 0.035 }); g.box(m - 0.36, m + 0.36, 3.2, 3.87, 0.02, BLUE); g.win(m, 0.66, 3.22, 3.85, { cols: 3, rows: 2, frame: BLUE, d: 0.035, t: 0.05 }); } else f.box(0, w, 1.6, 4, 0, WHITE, { back: -0.22 });
    r.box(0, w, 5.72, 5.77, 0.05, "#c3ccd3", { back: -0.03 }); r.box(0, w, 4.95, 4.99, 0.03, "#c3ccd3", { back: -0.02 }); for (let j = 0; j < n; j++) r.box(((j + 0.2) * w) / n, ((j + 0.75) * w) / n, 4.97, 5.74, 0.02, "#d5dbe0", { back: -0.015 });
  }
  V.pipe(4.42, 0, 4.3, "#dfe0df", 0.12);

  // North of the gable: a dormer over a wide window
  blue(F, 2.1, 1.55, 1.82, 3.76, { cols: 3 }); F.pipe(0.35, 0, 4.6, "#dfe0df", 0.12); F.pipe(0.6, 0, 4.6, "#dfe0df", 0.12);
  block(11.1, 13, -0.45, 1.2, 5.3, 7.4, SLATE); pair(wall([11.1, -0.45], [13, -0.45]), [0.5, 1.36], 0.58, 5.72, 7.18); facet([[10.8, -0.85, 7.42], [13.3, -0.85, 7.42], [13.3, 1.2, 8.95], [10.8, 1.2, 8.95]], 7.3, SLATE, ROOF);

  // The open corner with the entrance: a stone base and pillar under slates to the street and timber to the north
  block(14.94, 17.76, -0.24, 3.93, 0, 1.58, STONE); block(14.94, 17.72, 1.3, 3.93, 1.58, 4.1, WHITE); block(17.1, 17.72, -0.2, 0.34, 1.58, 4.05, STONE); block(14.6, 17.7, -0.2, 3.9, 4.25, 6.4, SLATE); block(14.94, 17.78, -0.27, 1.45, 4.02, 4.27, RED); block(14.9, 17.76, -0.24, 3.9, 4.24, 4.42, TIMBER);
  const L = wall([14.6, -0.2], [17.7, -0.2]), N = wall([17.72, -0.2], [17.72, 3.93]), M = wall([17.76, -0.24], [17.76, 3.93]); L.shape([[0, 7.9], [3.1, 6.35]], 4.4, 0.02, SLATE); L.rows(0, 3.1, 4.4, 6.3, 0.32, shade(SLATE, -12), { d: 0.034 }); slot(L, 1.9, 0.78, 5.5, 5.98);
  for (const [f, u0, u1] of [[wall([17.1, -0.2], [17.72, -0.2]), 0, 0.62], [N, 0, 0.54]]) f.stones(u0, u1, 1.6, 4.02, SAND, { high: 0.3, long: 0.4, d: 0.015 }); M.stones(0, 4.1, 0, 1.56, SAND, { high: 0.27, long: 0.62, d: 0.015 }); wall([14.94, -0.24], [17.76, -0.24]).stones(0, 2.82, 0, 1.56, SAND, { high: 0.27, long: 0.62, d: 0.015 });
  for (let i = 0; i < 6; i++) block(15.2, 16.9, -0.24 - 0.27 * (i + 1), -0.24 - 0.27 * i, 0, 1.36 - i * 0.2, "#a5a096"); wall([14.94, 1.3], [17.72, 1.3]).door(1.55, 1.1, 1.58, 3.6, "#39322f", { over: 0.4 });
  N.box(0, 4.13, 4.42, 6.25, 0.02, WHITE); N.timber({ posts: [[0.08, 4.4, 6.3], [0.63, 4.4, 6.3], [1.2, 4.4, 5.5], [1.78, 4.4, 6.3], [2.35, 4.4, 6.3], [2.9, 4.4, 6.3], [3.48, 4.4, 5.5], [4.02, 4.4, 6.3]], rails: [[4.44, 0, 4.13, 0.12], [6.22, 0, 4.13, 0.12], [5.5, 0.63, 1.78], [5.5, 2.9, 4.02]] }, TIMBER, { w: 0.14, d: 0.045 }); slot(N, 1.2, 0.9, 5.62, 6.08); slot(N, 3.46, 0.86, 5.6, 6.06);
  for (let i = 0; i < 8; i++) N.box(0.15 + i * 0.52, 0.3 + i * 0.52, 4.28, 4.42, 0.12, "#3f2f2b"); for (const u of [2.72, 3.28]) { N.box(u - 0.17, u + 0.17, 2.0, 3.24, 0.02, "#c9d3da"); N.win(u - 0.07, 0.2, 2.02, 3.22, { cols: 1, frame: BLUE, d: 0.035, t: 0.04 }); } N.box(2.42, 3.62, 1.86, 1.98, 0.14, "#6389a3"); for (const u of [1.15, 3.1]) M.box(u - 0.26, u + 0.26, 0.25, 0.5, 0.05, "#3b3f42"); N.pipe(4.0, 1.5, 6.1, "#dfe0df", 0.14); N.pipe(4.0, 0, 1.5, RED, 0.14); N.box(-0.2, 4.13, 6.14, 6.26, 0.34, RED, { back: 0.25 });

  // The tower: a stone foot, a white shaft with the tall window of the stairs, a top of timber and slates, and a roof in two steps
  block(13.95, 18.43, 3.93, 10.37, 0, 8.05, WHITE); block(14, 18.52, 3.84, 10.46, 0, 2.1, STONE); block(18.3, 18.75, 9.95, 10.55, 0, 2.0, STONE);
  const T = wall([18.43, 3.93], [18.43, 10.37]), U = wall([18.52, 3.84], [18.52, 10.46]); U.stones(0, 6.62, 0, 2.08, SAND, { high: 0.3, long: 0.72, d: 0.015 }); wall([17.76, 3.84], [18.52, 3.84]).stones(0, 0.76, 0, 2.08, SAND, { high: 0.3, long: 0.5, d: 0.015 }); wall([18.52, 10.46], [17.6, 10.46]).stones(0, 0.92, 0, 2.08, SAND, { high: 0.3, long: 0.5, d: 0.015 });
  T.box(2.4, 4.1, 2.12, 7.18, 0.018, "#d3d9dc"); T.box(2.4, 3.92, 2.12, 7.16, 0.032, BLUE);
  for (const [z0, z1, fine] of [[2.2, 3.25, 0], [3.28, 3.54, 1], [3.64, 4.2, 1], [4.34, 5.86, 0], [6.0, 7.08, 1]]) for (const [u0, u1] of [[2.47, 2.62], [2.7, 3.27], [3.37, 3.84]]) { T.box(u0, u1, z0, z1, 0.05, fine ? "#77797a" : "#6f6751", { windows: "glass" }); if (fine && u1 - u0 > 0.3) for (let j = 1; j < 3; j++) T.box(u0 + ((u1 - u0) * j) / 3 - 0.02, u0 + ((u1 - u0) * j) / 3 + 0.02, z0, z1, 0.066, SKY); }
  T.box(2.42, 3.9, 6.48, 6.52, 0.066, SKY); for (const u of [1.32, 5.28]) { T.box(u - 0.19, u + 0.19, 2.12, 3.26, 0.02, "#cdd2d4"); T.box(u - 0.19, u - 0.06, 2.12, 3.26, 0.035, "#5d7f99"); } for (const u of [2.4, 3.45]) U.box(u - 0.27, u + 0.27, 0.12, 0.36, 0.05, "#3b3f42");
  block(13.72, 18.6, 3.8, 10.78, 8.05, 8.2, TIMBER); block(13.75, 18.56, 3.84, 10.74, 8.18, 10.6, WHITE); block(13.7, 18.4, 10.6, 10.8, 8.1, 10.55, SLATE); block(13.68, 13.9, 3.78, 10.8, 8.1, 10.55, SLATE);
  const X = wall([13.68, 3.82], [18.58, 3.82]), Y = wall([18.58, 3.82], [18.58, 10.76]), O = wall([18.58, 10.8], [13.68, 10.8]), P = wall([13.68, 10.8], [13.68, 3.78]);
  X.timber({ posts: [[0.6, 8.2, 10.4], [1.17, 8.2, 9.72], [1.64, 8.2, 10.4], [2.15, 8.2, 8.88], [2.66, 8.2, 10.4], [3.2, 8.2, 10.4], [3.72, 8.2, 9.72], [4.26, 8.2, 10.4], [4.82, 8.1, 10.5]], rails: [[8.26, 0, 4.9, 0.14], [10.42, 0, 4.9, 0.16], [9.75, 0.6, 1.64], [9.75, 3.2, 4.26], [8.9, 1.64, 2.66]] }, TIMBER, { w: 0.14, d: 0.03 }); slot(X, 1.12, 0.86, 9.85, 10.3); slot(X, 3.73, 0.84, 9.85, 10.3); X.win(2.38, 0.32, 9.15, 10.28, { cols: 1, rows: 3, d: 0.05, t: 0.05 }); X.box(2.02, 2.58, 8.98, 9.06, 0.03, TIMBER); X.box(1.98, 2.18, 8.9, 10.4, 0.028, TIMBER);
  Y.timber({ posts: [[0.1, 8.1, 10.5, 0.24], [0.88, 8.2, 10.4], [1.48, 8.2, 10.4], [2.08, 8.2, 9.2], [2.7, 8.2, 10.4], [3.3, 8.2, 10.4], [3.9, 8.2, 10.4], [4.5, 8.2, 10.4], [5.1, 8.2, 9.2], [5.72, 8.2, 10.4], [6.28, 8.2, 10.4], [6.84, 8.1, 10.5, 0.2]], rails: [[8.26, 0, 6.94, 0.14], [10.42, 0, 6.94, 0.16], [9.24, 1.48, 2.7], [9.24, 4.5, 5.72]] }, TIMBER, { w: 0.14, d: 0.03 }); for (const u of [2.02, 5.05]) { Y.win(u, 0.86, 9.34, 10.28, { cols: 2, rows: 3, d: 0.05 }); Y.box(u + 0.44, u + 0.62, 9.2, 10.4, 0.028, TIMBER); }
  for (const [f, w] of [[X, 4.9], [Y, 6.94]]) for (let i = 0; i < w / 0.5 - 1; i++) f.box(0.2 + i * 0.5, 0.36 + i * 0.5, 8.04, 8.18, 0.1, "#3f2f2b", { back: -0.1 });
  O.rows(0, 4.9, 8.15, 10.5, 0.32, shade(SLATE, -12), { d: 0.03 }); P.rows(0, 7, 8.15, 10.5, 0.32, shade(SLATE, -12), { d: 0.03 }); slot(O, 1.2, 0.78, 9.78, 10.24); slot(O, 3.72, 0.8, 9.76, 10.22);
  // The eaves, the lower roof that swings out, and the hipped roof on top
  const ring4 = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], eaves = [13.2, 19.0, 3.36, 11.2]; add(ring4(...eaves), 10.45, 10.68, SLATE); add(ring4(13.62, 18.66, 3.74, 10.86), 10.34, 10.5, "#3f3734");
  const c4 = ring4(...eaves); for (let i = 0; i < 4; i++) skirt(b, c4[i], c4[(i + 1) % 4], [[0, 10.66], [0.7, 11.0], [0.98, 11.6], [1.12, 12.6]], 10.6, i === 1 || i === 2 ? MOSS : ROOF, i === 1 || i === 2 ? MOSS : ROOF, [1, 1]);
  add(ring4(14.33, 17.87, 4.49, 10.07), 12.2, 12.66, SLATE); const h = [13.88, 18.14, 4.14, 10.12], z4 = 12.62, [t0, t1] = [[16.02, 6.45, 15.4], [16.02, 7.95, 15.4]], q = ring4(...h).map((p) => [...p, z4]);
  facet([q[0], q[1], t0], 12.54, SLATE, ROOF); facet([q[1], q[2], t1, t0], 12.54, SLATE, MOSS); facet([q[2], q[3], t1], 12.54, SLATE, ROOF); facet([q[3], q[0], t0, t1], 12.54, SLATE, ROOF);
  for (const u of [15.7, 16.75]) { const f = wall([u - 0.26, 4.2], [u + 0.26, 4.2]); f.box(0, 0.52, 11.35, 12.1, 0.12, "#9a9d9c"); f.box(0.07, 0.45, 11.42, 12.03, 0.14, "#777a78"); } { const f = wall([16.4, 10.36], [15.9, 10.36]); f.box(0, 0.5, 11.35, 12.05, 0.12, "#9a9d9c"); f.box(0.07, 0.43, 11.42, 11.98, 0.14, "#777a78"); }

  // The low wing behind the tower, with a gable of slates, and the rooms beside it
  block(13.19, 17.6, 10.37, 15.1, 0, 4.7, WHITE); b.roof({ y0: 10.4, y1: 15.12, left: [12.85, 4.62], right: [18.1, 4.62], top: [15.45, 7.92], wall: SLATE, tile: ROOF, tileRight: MOSS, base: 4.55 });
  const Z = wall([17.6, 15.12], [13.19, 15.12]), C = wall([17.6, 10.4], [17.6, 15.1]), Zb = wall([13.19, 14.7], [10.41, 14.7]); Z.shape([[0, 4.7], [2.15, 7.75], [4.41, 4.7]], 3.9, 0.02, SLATE); Z.box(0, 4.41, 3.9, 4.72, 0.02, SLATE); Z.rows(0.55, 3.8, 4.0, 5.2, 0.32, shade(SLATE, -12), { d: 0.034 }); Z.box(0.9, 3.45, 5.85, 5.93, 0.1, "#3f3e41"); Z.verge([[-0.48, 4.62], [2.15, 7.92], [4.73, 4.62]], 0.34, "#454347", ROOF, { thick: 0.26, step: 0.15, under: "#403e42" }); slot(Z, 1.12, 0.78, 5.42, 5.72); slot(Z, 2.7, 0.78, 5.42, 5.72); slot(Z, 1.94, 0.28, 4.95, 5.7, 1);
  C.timber({ posts: Array.from({ length: 8 }, (_, i) => [0.12 + i * 0.57, 3.98, 4.66]), rails: [[4.24, 0, 4.12, 0.16]] }, TIMBER, { w: 0.14 }); blue(C, 2.35, 1.15, 1.8, 3.5, { cols: 3 }); C.pipe(0.12, 0, 4.4, "#dfe0df", 0.14); Z.win(2.2, 1.2, 1.5, 2.9, { frame: BLUE });
  block(10.41, 13.3, 11.9, 14.67, 4.6, 6.3, SLATE); Zb.box(0, 2.78, 3.92, 6.3, 0.03, SLATE); Zb.rows(0, 2.78, 4.0, 6.2, 0.32, shade(SLATE, -12), { d: 0.044 }); Zb.box(0, 2.85, 3.78, 3.9, 0.18, RED); slot(Zb, 0.45, 0.5, 5.3, 5.72); slot(Zb, 1.3, 0.62, 5.28, 5.72); blue(Zb, 0.72, 1.3, 1.7, 3.55, { cols: 3 });
  block(6.25, 10.41, 9.3, 11.9, 0, 3.1, WHITE); block(7.3, 10.41, 8.9, 11.9, 3.05, 7.1, SLATE); const low = wall([10.41, 11.9], [6.25, 11.9]); facet([[5.75, 12.3, 3.1], [5.75, 9.8, 3.1], [7.35, 10.9, 3.98]], 3.02, SLATE, ROOF); facet([[10.4, 12.3, 3.1], [5.75, 12.3, 3.1], [7.35, 10.9, 3.98], [10.4, 10.9, 3.98]], 3.02, SLATE, ROOF);
  for (const u of [3.3]) { low.box(u - 0.17, u + 0.17, 1.75, 2.95, 0.03, "#7f9aa0"); low.rows(u - 0.15, u + 0.15, 1.78, 2.94, 0.12, "#56696f", { d: 0.045, high: 0.05 }); } blue(low, 1.4, 1.1, 1.3, 2.8);
  // The round turret with its light metal roof
  const cx = 5.55, cy = 9.35; add(b.ring(cx, cy, 1.56, 16), 0, 4.98, WHITE); add(b.ring(cx, cy, 1.64, 16), 4.94, 7.5, SLATE); add(b.ring(cx, cy, 2.05, 16), 7.42, 7.62, "#444245"); const cap = b.ring(cx, cy, 2.12, 16); for (let i = 0; i < 16; i++) { const p = cap[i], n = cap[(i + 1) % 16]; if (max(p[1], n[1]) > 8.6) facet([[...p, 7.62], [...n, 7.62], [cx, cy, 8.2]], 7.56, "#b9bcbd", "#c6c9ca"); }
  { const a = 1.05, f = wall([cx + 1.64 * sin(a + 0.16), cy + 1.64 * cos(a + 0.16)], [cx + 1.64 * sin(a - 0.16), cy + 1.64 * cos(a - 0.16)]); f.win(f.long / 2, 0.42, 6.05, 7.4, { cols: 1, bar: 0.4, d: 0.04 }); }
  blue(W, 3.5, 0.95, 1.6, 3.62);
  // A dormer with a flat metal roof to the back
  block(8.4, 10.6, 7.2, 8.8, 8, 10.1, SLATE); pair(wall([10.6, 8.8], [8.4, 8.8]), [0.72, 1.62], 0.6, 9.1, 10); plane([[8.25, 6.9], [10.85, 6.9], [10.85, 9.05], [8.25, 9.05]], 10.02, ([, y]) => 10.14 + (9.05 - y) * 0.16, "#8d9192", "#b4b8b9");
  return {
    id: "w306217700", zero: 94.48, name: "Warendorfer Straße 27", shapeSources: sources(306217700, ...[1, 2, 3].map((i) => `Warendorfer Straße 27, ${i}, Oelde, Landkreis Warendorf.jpg`)),
    notes: `${HEIGHTS} All four sides follow the photos. The state's model shows only a plain roof here, so the roofs, the tower and the open corners are measured in the photos. What trees and hedges hide at the entrance and behind the house is estimated. Signs are left out.`, sections: b.out,
  };
}

/** Mühlenweg 1: a white house with round corners under a wide skirt of dark tiles, a timbered upper floor with two high gables, and a curved white wall to the neighbors. */
export function muehlenweg_1() {
  const b = house(441032.178, 5742584.237, 160.64), { add, block, facet, plane, wall } = b;
  const WHITE = "#f0f0ed", TILE = "#48443f", TILE2 = "#42413a", TIM = "#645d57", DARK = "#3d3634", GUTTER = "#383534", BRICK = "#7f4e3e", ZINK = "#7f8589", SLATE = "#4f4d50", ROLL = "#a9a9ab", GREY = "#c9c9c6";
  add([[7.46, 0], [6.9, 12.48], [3.86, 12.34], [3.81, 13.42], [-1.87, 13.27], [-1.83, 12.44], [-2.6, 12.36], [-3.1, 12.1], [-3.41, 11.77], [-3.7, 11.4], [-3.8, 11.01], [-3.79, 9.97], [-3.5, 9.4], [-3.14, 9.06], [-2.7, 8.8], [-2.19, 8.7], [-2.24, 3.8], [-2.84, 3.53], [-3.38, 3.05], [-3.7, 2.6], [-3.82, 2.21], [-3.84, 1.6], [-3.78, 0.96], [-3.5, 0.42], [-3.03, 0.04], [-2.32, -0.3], [0, -0.3], [0, 0]], 0, 5.0, WHITE);

  // The skirt of tiles all around, with its gutter
  const form = [[0, 5.2], [1.5, 6.0], [3.05, 8.2]]; add([[-3.82, -0.62], [7.3, -0.62], [7.2, 0.4], [6.7, 12.3], [4.1, 12.72], [-3.82, 12.72]], 4.96, 5.1, WHITE); block(-1.95, 3.9, 12.3, 13.5, 4.98, 5.25, GREY);
  skirt(b, [-3.9, 12.8], [-3.9, -0.7], form, 5.08, TILE, TILE, [1, 1]); skirt(b, [-3.9, -0.7], [4.8, -0.7], form, 5.08, TILE2, TILE2, [1, 0]); skirt(b, [4.7, -0.7], [7.25, -0.7], [[0, 5.2], [2.05, 6.3]], 5.08, TILE2, TILE2); skirt(b, [4.2, 12.8], [-3.9, 12.8], form, 5.08, TILE, TILE, [0, 1]);
  for (const [f, w] of [[wall([-3.9, 12.8], [-3.9, -0.7]), 13.5], [wall([-3.9, -0.7], [7.25, -0.7]), 11.15], [wall([4.2, 12.8], [-3.9, 12.8]), 8.1]]) f.box(-0.08, w + 0.08, 5.06, 5.24, 0.08, GUTTER);
  // The hips' round tiles
  for (const [x, y, s] of [[-3.9, -0.7, 1], [-3.9, 12.8, -1]]) for (const [[o0, z0], [o1, z1]] of [[form[0], form[1]], [form[1], form[2]]]) facet([[x + o0 - 0.1, y + s * (o0 + 0.1), z0 + 0.07], [x + o0 + 0.1, y + s * (o0 - 0.1), z0 + 0.07], [x + o1 + 0.1, y + s * (o1 - 0.1), z1 + 0.07], [x + o1 - 0.1, y + s * (o1 + 0.1), z1 + 0.07]].slice()[s > 0 ? "slice" : "reverse"](), z0 - 0.02, "#54534a", "#54534a");

  // The upper floor and the crossed roofs over it
  block(-2.4, 2, 3.47, 9.03, 5, 8.5, WHITE); block(-0.8, 4.75, 0.1, 11.9, 5, 8.5, WHITE); add([[4.7, 1.25], [7.2, 1.25], [6.75, 12.4], [4.7, 12.4]], 4.9, 7.8, WHITE);
  const slope = 1.2, top = 12.06, foot = 2.97, low = top - slope * foot;
  /** Two slopes that lean on a ridge from `p` to `q`. */
  const pitched = (p, q, half, z0, z1, base, c0, c1) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], at = (r, s, z) => [r[0] + n[0] * s, r[1] + n[1] * s, z]; facet([at(q, -half, z0), at(q, 0, z1), at(p, 0, z1), at(p, -half, z0)], base, TILE, c0); facet([at(q, 0, z1), at(q, half, z0), at(p, half, z0), at(p, 0, z1)], base, TILE, c1); };
  pitched([-2.88, 6.25], [2, 6.25], foot, low, top, low - 0.08, TILE2, TILE); pitched([2, -0.24], [2, 12.2], foot, low, top, low - 0.08, TILE2, TILE); facet([[2, 0.85, 7.78], [7.2, 0.85, 7.78], [6.95, 6.6, 10.9], [2, 6.6, 10.9]], 7.7, TILE, TILE2); facet([[2, 6.6, 10.9], [6.95, 6.6, 10.9], [6.72, 12.35, 7.78], [2, 12.35, 7.78]], 7.7, TILE, TILE);
  block(0.08, 0.64, 3.08, 3.68, 9, 12.62, BRICK); block(0.04, 0.68, 3.04, 3.72, 12.4, 12.55, "#74463a"); block(0.26, 0.46, 3.28, 3.48, 12.62, 12.74, "#b9b6b0"); block(2.24, 3.0, 5.95, 6.55, 11, 12.78, "#75493b");

  /** The upper part of a gable: tiles at the edge, a white board, timber and white panels. `h` counts from the middle. */
  const gable = (f, m, rails) => {
    const layer = (down, d, c) => f.shape([[m - (top - down - 8.6) / slope, 8.6], [m, top - down], [m + (top - down - 8.6) / slope, 8.6]], 8.5, d, c), tip = (h) => top - 0.52 - abs(h) * slope;
    layer(0.12, 0.02, WHITE); layer(0.41, 0.035, TIM); layer(0.6, 0.05, WHITE);
    for (const h of [-1.32, -0.67, 0, 0.67, 1.36]) f.box(m + h - 0.075, m + h + 0.075, 8.9, tip(abs(h) - 0.06), 0.065, TIM); for (const z of rails) { const w = (top - 0.46 - z) / slope; f.box(m - w, m + w, z - 0.06, z + 0.06, 0.073, TIM); }
    f.box(m - 0.67, m + 0.67, rails[0], 10.42, 0.062, TIM); for (const h of [-0.33, 0.35]) { f.win(m + h, 0.46, 9.56, 10.34, { cols: 1, rows: 2, d: 0.085, t: 0.06 }); f.box(m + h - 0.26, m + h + 0.26, 9.5, 9.56, 0.12, WHITE); }
    f.box(m - 2.88, m + 2.88, 8.44, 8.68, 0.08, WHITE, { back: -0.4 }); f.cap(m - 2.62, m + 2.62, 8.68, 8.97, 0.2, TILE); for (let i = 0; i < 20; i++) f.cap(m - 2.6 + i * 0.262, m - 2.48 + i * 0.262, 8.7, 8.99, 0.22, "#3d3a36");
  };
  gable(wall([-2.86, 9.2], [-2.86, 3.3]), 2.95, [9.44, 10.46, 11.02]); gable(wall([-1, -0.22], [5, -0.22]), 3, [9.32, 10.42]);
  /** Tall white windows with small panes at the top, set in timber. */
  const row = (f, us, w, z0, z1, sill = true) => { f.box(us[0] - w / 2 - 0.13, us.at(-1) + w / 2 + 0.13, z0 - 0.1, z1 + 0.1, 0.03, TIM); for (const u of us) { f.win(u, w, z0, z1, { cols: 1, bar: 0.32, d: 0.05, t: 0.06 }); const c = z1 - (z1 - z0) * 0.32; f.box(u - 0.018, u + 0.018, c, z1 - 0.04, 0.085, "#f1f1ed"); f.box(u - w / 2 + 0.05, u + w / 2 - 0.05, (c + z1) / 2 - 0.018, (c + z1) / 2 + 0.018, 0.085, "#f1f1ed"); } if (sill) f.box(us[0] - w / 2 - 0.1, us.at(-1) + w / 2 + 0.1, z0 - 0.06, z0, 0.12, WHITE); };
  const E = wall([-2.4, 9.03], [-2.4, 3.47]), N = wall([-0.8, 0.1], [4.75, 0.1]);
  E.timber({ posts: [[0.09, 5.7, 8.46, 0.17], [0.66, 5.7, 8.46], [1.3, 5.6, 8.46], [1.94, 5.6, 6.5], [2.6, 5.6, 6.5], [3.28, 5.6, 6.5], [3.99, 5.6, 8.46], [4.69, 5.7, 8.46], [5.47, 5.7, 8.46, 0.17]], rails: [[8.4, 0, 5.56, 0.1], [8.26, 1.3, 3.99, 0.12], [7.07, 0, 1.3, 0.12], [7.07, 3.99, 5.56, 0.12], [6.42, 1.3, 3.99, 0.12]] }, TIM, { w: 0.14, d: 0.035 }); row(E, [1.64, 2.28, 2.95, 3.64], 0.48, 6.56, 8.14);
  N.timber({ posts: [[0.09, 5.5, 8.46, 0.17], [0.75, 5.5, 8.46], [1.44, 5.5, 6.2], [1.44, 7.8, 8.46], [2.07, 5.5, 8.46], [2.72, 5.5, 8.46], [3.42, 5.5, 8.46], [4.08, 5.5, 6.2], [4.08, 7.8, 8.46], [4.74, 5.5, 8.46], [5.46, 5.5, 8.46, 0.17]], rails: [[8.36, 0, 5.55, 0.14], [7.92, 0, 5.55, 0.12], [6.12, 0, 5.55, 0.13]] }, TIM, { w: 0.13, d: 0.035 }); row(N, [1.12, 1.76], 0.45, 6.24, 7.8, true); row(N, [3.76, 4.42], 0.45, 6.24, 7.8, true);
  // The sides of the two gables, and the part between the gable and the curved wall
  const A = wall([-2.4, 3.47], [-0.8, 3.47]), B = wall([-0.8, 3.47], [-0.8, 0.1]), C = wall([4.75, 0.1], [4.75, 1.25]), D = wall([4.75, 1.25], [7.15, 1.25]), S = wall([-0.8, 11.9], [-0.8, 9.03]);
  A.timber({ posts: [[0.08, 5.8, 8.46, 0.17], [0.82, 6.5, 8.46], [1.45, 7.4, 8.46]], rails: [[8.4, 0, 1.6, 0.1], [6.98, 0, 0.9, 0.12]] }, TIM, { w: 0.14, d: 0.035 }); row(A, [0.44], 0.5, 7.1, 8.24); B.timber({ posts: [[3.28, 5.6, 8.46, 0.17], [2.55, 6, 8.46], [1.95, 6.5, 8.46], [1.2, 7, 8.46]], rails: [[8.38, 0, 3.37, 0.12], [7.92, 0, 3.37, 0.11]] }, TIM, { w: 0.13, d: 0.035 });
  C.timber({ posts: [[0.07, 5.6, 8.46, 0.14], [0.66, 5.6, 8.46], [1.08, 5.6, 8.46]], rails: [[7.92, 0, 1.15, 0.11]] }, TIM, { w: 0.12, d: 0.035 }); row(C, [0.37], 0.4, 6.24, 7.78); D.timber({ posts: [[0.1, 5.8, 7.8, 0.16], [0.66, 5.8, 7.8], [2.0, 5.8, 7.8]], rails: [[7.74, 0, 2.4, 0.1]] }, TIM, { w: 0.13, d: 0.035 }); row(D, [1.04, 1.68], 0.47, 6.28, 7.64);
  S.timber({ posts: [[0.08, 5.9, 8.46, 0.17], [0.78, 6, 8.46], [1.55, 6.5, 8.46], [2.3, 7, 8.46]], rails: [[8.38, 0, 2.87, 0.12], [7.95, 0, 2.87, 0.11]] }, TIM, { w: 0.13, d: 0.035 });
  const A2 = wall([-0.8, 9.03], [-2.4, 9.03]); A2.timber({ posts: [[1.52, 5.8, 8.46, 0.17], [0.8, 6.5, 8.46], [0.15, 7.4, 8.46]], rails: [[8.4, 0, 1.6, 0.1], [7.6, 0, 1.6, 0.12]] }, TIM, { w: 0.14, d: 0.035 });
  for (const [f, u0, u1, z] of [[A, 0, 1.6, 8.5], [A2, 0, 1.6, 8.5], [B, 0, 3.3, 8.5], [C, 0.05, 1.15, 8.5], [S, -0.2, 2.87, 8.5], [D, 0.1, 2.4, 7.84]]) { f.box(u0, u1, z - 0.08, z, 0.28, WHITE); f.box(u0, u1, z - 0.02, z + 0.08, 0.36, GUTTER); }

  // The ground floor to the street: a timbered wall of windows between the round corners
  const F = wall([-2.2, 8.72], [-2.24, 3.76]); F.box(0, 4.96, 1.9, 4.98, 0.02, WHITE); F.box(0, 4.96, 0, 1.9, 0.02, "#e7e7e4");
  F.timber({ posts: [[0.08, 1.95, 4.98, 0.16], [0.8, 1.95, 4.98, 0.17], [1.5, 1.95, 4.98, 0.17], [2.2, 1.95, 4.98, 0.17], [2.9, 1.95, 4.98, 0.17], [3.6, 1.95, 4.98, 0.17], [4.28, 1.95, 4.98, 0.17], [4.88, 1.95, 4.98, 0.16]], rails: [[4.88, 0, 4.96, 0.2], [4.02, 0, 4.96, 0.14], [2.63, 0, 4.96, 0.14], [2.0, 0, 4.96, 0.14]] }, DARK, { d: 0.045 });
  for (let i = 0; i < 5; i++) { const u = 1.15 + i * 0.7; F.win(u, 0.5, 4.12, 4.74, { cols: 2, rows: 2, d: 0.04, t: 0.05, pane: "#68786a" }); F.win(u, 0.5, 2.72, 3.92, { cols: 1, d: 0.04, t: 0.055, pane: "#83878a" }); F.box(u - 0.27, u + 0.27, 2.68, 2.75, 0.1, WHITE); }
  // The door in the round corner, with its stairs
  const G = wall([-3.8, 11.0], [-3.79, 9.97]), H = wall([-3.5, 9.4], [-3.14, 9.06]), J = wall([-3.78, 9.97], [-3.5, 9.4]); G.box(0.1, 0.94, 2.3, 4.5, 0.03, "#dcdcd8"); G.door(0.52, 0.76, 2.3, 4.44, "#f4f4f2", { over: 0.42, d: 0.045, panel: "#ebebe8" }); for (const u of [0.36, 0.68]) G.box(u - 0.015, u + 0.015, 4.04, 4.4, 0.08, WHITE); G.box(0.2, 0.84, 4.2, 4.23, 0.08, WHITE); G.box(0.24, 0.8, 3.4, 3.72, 0.09, "#33353a"); G.box(0.33, 0.71, 3.28, 3.84, 0.095, "#33353a"); G.box(0.46, 0.58, 3.98, 4.24, 0.22, "#37383a", { back: 0.05 });
  J.box(0.2, 0.56, 2.5, 4.48, 0.02, "#dcdcd8"); J.win(0.38, 0.28, 2.6, 4.44, { cols: 1, bar: 0.36, d: 0.035, t: 0.045 }); wall([-3.1, 12.1], [-3.41, 11.77]).win(0.24, 0.26, 3.0, 4.4, { cols: 1, d: 0.03, t: 0.045 }); H.box(0.42, 0.48, 0, 4.9, 0.015, WHITE);
  block(-5.0, -3.7, 9.9, 11.2, 0, 2.28, "#b0aca4"); for (let i = 0; i < 9; i++) block(-5.0, -3.9, 11.2 + i * 0.27, 11.47 + i * 0.27, 0, 2.05 - i * 0.23, "#b0aca4");
  const R = wall([-5, 13.6], [-5, 9.9]); R.bar(0, 1.1, 2.4, 3.18, 0.05, 0.02, "#33353a", { back: -0.03, step: 0.5 }); R.box(2.4, 3.7, 3.15, 3.2, 0.02, "#33353a", { back: -0.03 }); for (let i = 0; i < 7; i++) { const u = 0.05 + i * 0.58, z = min(3.16, 1.1 + u * 0.866); R.box(u, u + 0.03, z - 0.86, z, 0.01, "#33353a", { back: -0.02 }); }
  // Windows in the northern round corner and in the cellar
  const K = wall([-3.78, 0.96], [-3.5, 0.42]), L = wall([-3.5, 0.42], [-3.03, 0.04]), M = wall([-2.32, -0.3], [0, -0.3]), O = wall([-2.84, 3.53], [-3.38, 3.05]), P = wall([-3.82, 2.21], [-3.84, 1.6]);
  L.box(0.08, 0.54, 3.58, 4.48, 0.02, "#dcdcd8"); L.win(0.31, 0.36, 3.64, 4.42, { cols: 2, rows: 4, d: 0.035, t: 0.04, frame: "#4a4746" }); M.box(0.62, 1.02, 3.64, 4.52, 0.02, "#dcdcd8"); M.win(0.86, 0.24, 3.7, 4.48, { cols: 1, rows: 4, d: 0.035, t: 0.04, frame: "#4a4746" }); M.box(0.66, 1.0, 1.0, 2.1, 0.02, "#d4d4d0"); M.box(0.84, 0.96, 1.05, 2.05, 0.035, "#55585b");
  O.box(0.22, 0.5, 3.7, 4.5, 0.02, "#d4d4d0"); O.box(0.36, 0.47, 3.74, 4.46, 0.035, "#4b4f54"); P.box(0.05, 0.56, 1.75, 2.15, 0.02, "#4a4c4e"); K.box(0.05, 0.4, 1.78, 2.15, 0.02, "#4a4c4e");

  // To Mühlenweg: two wide windows behind closed shutters
  const Q = wall([0, 0], [7.4, 0]); for (const [u0, u1] of [[1.25, 2.42], [4.6, 6.3]]) { Q.box(u0 - 0.03, u1 + 0.03, 2.56, 4.38, 0.018, "#dadad7"); roller(Q, u0, u1, 2.58, 4.34, ROLL, 0.03, 0.16); Q.box(u0 - 0.12, u1 + 0.06, 2.42, 2.56, 0.14, "#5e5b59"); Q.box(u0 - 0.1, u1 + 0.04, 2.34, 2.42, 0.08, WHITE); }
  for (const [u, w] of [[1.7, 0.8], [4.72, 0.78], [6.07, 0.78]]) { Q.box(u - w / 2, u + w / 2, 0.6, 1.14, 0.02, "#d6d6d2"); Q.win(u + 0.06, w - 0.2, 0.64, 1.1, { cols: 2, d: 0.035, t: 0.05, pane: "#8d9296" }); }
  Q.pipe(0.12, 0, 4.7, "#dfe0df", 0.12); Q.bar(0.12, 4.72, 0.05, 5.02, 0.1, 0.2, "#dfe0df", { back: 0.05 }); Q.pipe(6.98, 0, 5.0, "#dfe0df", 0.12);

  // The white wall to the neighbors, with its curved top under zinc
  const W = wall([7.46, 0], [6.9, 12.48]), curve = [[-0.32, 6.18], [0.3, 6.45], [0.7, 6.85], [0.95, 7.3], [1.15, 7.9], [1.27, 8.56], [2.0, 8.78], [2.75, 9.15], [3.7, 9.84], [4.6, 10.46], [5.6, 10.98], [6.7, 11.3], [7.8, 11.32], [8.9, 11.08], [9.95, 10.72], [11.3, 10.1], [12.48, 9.52]];
  W.shape(curve, 4.9, 0.0, ZINK, { back: -0.42 }); W.shape(curve.map(([u, z]) => [u, z - 0.07]), 4.9, 0.02, WHITE, { back: -0.34 }); W.box(-0.32, 12.48, 0, 4.9, 0.02, WHITE, { back: -0.34 });
  // The back, which no photo shows: slates with plain windows
  const T = wall([4.75, 11.9], [-0.8, 11.9]), U = wall([6.72, 12.4], [4.75, 12.4]), V = wall([3.81, 13.42], [-1.87, 13.27]); T.shape([[0, 8.46], [2.75, 11.6], [5.5, 8.46]], 5.2, 0.02, SLATE); U.box(0, 1.97, 5, 7.7, 0.02, SLATE); for (const u of [1.5, 4.0]) T.win(u, 1.0, 6.7, 8.0, { cols: 2 }); T.win(2.75, 0.9, 9.2, 10.2, { cols: 2 }); U.win(1.1, 0.9, 6.2, 7.4, { cols: 2 }); for (const u of [1.0, 2.84, 4.7]) V.win(u, 1.4, 2.5, 4.3, { cols: 2 });
  return {
    id: "w348396560", zero: 95.02, name: "Mühlenweg 1", shapeSources: sources(348396560, ...[1, 2, 3].map((i) => `Mühlenweg 1, ${i}, Oelde, Landkreis Warendorf.jpg`)),
    notes: `${HEIGHTS} The east, the north and the curved wall in the west follow the photos. The state's model shows only a flat block here, so the roofs are measured in the photos. The back and what hedges hide are estimated, and the inscription in the gable is left out.`, sections: b.out,
  };
}

/** Warendorfer Straße 4: a square house of dark brick under a steep hipped roof, with a stepped brick gable over the eaves and a low shop beside it. */
export function warendorfer_strasse_4() {
  const b = house(441139.879, 5742267.753, -71.49), { add, block, facet, wall } = b;
  const BRICK = "#7d5b4e", SOLDIER = "#62463c", ROOF = "#4b4b4c", STONE = "#939182", WHITE = "#efeeea", BROWN = "#4b3a33", CREAM = "#cfcabd", RAIL = "#3a3a3b";
  const R = 10.47, D = 9.6; add([[0, 0], [R, 0], [R, 3.95], [9.5, 3.95], [9.5, 5.55], [R, 5.55], [R, D], [0, D]], 0, 3.55, BRICK); block(0, R, 0, D, 3.5, 6.55, BRICK);
  // The roof, with its gutter and skylights
  const e = 0.5, low = 6.72, P = [4.87, 4.8, 11.76], Q = [7.55, 4.8, 11.76], c = [[-e, -e, low], [R + e, -e, low], [R + e, D + e, low], [-e, D + e, low]]; facet([c[0], c[1], Q, P], 6.66, ROOF, ROOF); facet([c[1], c[2], Q], 6.66, ROOF, ROOF); facet([c[2], c[3], P, Q], 6.66, ROOF, ROOF); facet([c[3], c[0], P], 6.66, ROOF, ROOF);
  add([[-0.36, -0.36], [R + 0.36, -0.36], [R + 0.36, D + 0.36], [-0.36, D + 0.36]], 6.52, 6.62, CREAM); add([[-0.5, -0.5], [R + 0.5, -0.5], [R + 0.5, D + 0.5], [-0.5, D + 0.5]], 6.62, 6.74, "#4e4f50");
  const hip = ([x]) => low + ((R + e - x) * (11.76 - low)) / (R + e - Q[0]); for (const y of [2.95, 4.38]) b.pane(9.42, 9.98, y, y + 0.66, hip, { glass: "#aab6bd", frame: "#8d8f90" });
  block(3.75, 4.55, 4.35, 4.9, 10.4, 12.55, "#87574a"); block(3.71, 4.59, 4.31, 4.94, 12.42, 12.52, "#6f4539");

  const W = wall([0, 0], [R, 0]), S = wall([R, 0], [R, D]), N = wall([0, D], [0, 0]), E = wall([R, D], [0, D]);
  for (const f of [W, S, E, N]) { const w = f.long; f.box(-0.02, w + 0.02, 0, 0.78, 0.04, STONE); f.box(0, w, 4.58, 4.72, 0.03, SOLDIER); f.box(0, w, 6.2, 6.52, 0.025, SOLDIER); }
  /** A white window in brick, with standing bricks over it and a brick ledge. */
  const pane = (f, u, w, z0, z1, { cols = 2, over = 0.34 } = {}) => { f.box(u - w / 2 - 0.02, u + w / 2 + 0.02, z0 - 0.02, z1 + 0.02, 0.012, "#5a3e35"); f.win(u, w - 0.04, z0, z1, { cols, d: 0.026, t: 0.085 }); f.box(u - w / 2 - 0.04, u + w / 2 + 0.04, z0 - 0.14, z0 - 0.02, 0.07, SOLDIER); if (over) { f.box(u - w / 2 - 0.02, u + w / 2 + 0.02, z1 + 0.02, z1 + over, 0.024, SOLDIER); const n = Math.round(w / 0.16); for (let i = 0; i < n; i++) f.box(u - w / 2 + ((i + 0.35) * w) / n, u - w / 2 + ((i + 0.65) * w) / n, z1 + 0.04, z1 + over - 0.02, 0.036, shade(SOLDIER, -14)); } };
  for (const u of [2.63, 7.18]) { pane(W, u, 1.72, 1.62, 3.1); pane(W, u, 1.72, 4.76, 6.2, { over: 0 }); W.box(u - 0.35, u + 0.5, 0.05, 0.5, 0.055, "#6f7678"); }
  pane(S, 4.72, 1.02, 4.74, 6.12, { cols: 1, over: 0 }); pane(S, 6.87, 0.62, 2.26, 3.32, { cols: 1 });
  for (const u of [2.6, 7]) { pane(E, u, 1.4, 1.62, 3.1); pane(E, u, 1.4, 4.76, 6.2, { over: 0 }); } pane(N, 2.5, 1.2, 4.76, 6.2, { over: 0 });
  // The door in its corner, under a flat white roof
  const Dr = wall([9.5, 3.95], [9.5, 5.55]); Dr.box(0, 1.6, 0.85, 3.5, 0.02, "#4a332b"); Dr.door(0.8, 1.05, 0.85, 3.3, "#33292a", { over: 0.45, pane: "#4d5355", d: 0.035 }); Dr.box(1.12, 1.17, 1.6, 2.2, 0.1, "#b9babb");
  for (const [y0, y1, x1, z] of [[3.75, 6.45, 11.35, 0.85], [3.45, 6.75, 11.65, 0.57], [3.15, 7.05, 11.95, 0.29]]) block(9.45, x1, y0, y1, 0, z, "#6f6d69"); block(R - 0.05, 11.75, 3.2, 6.62, 3.66, 3.82, "#e3e4e0"); block(R - 0.05, 11.7, 3.25, 6.57, 3.62, 3.67, "#b9bab6");
  const rail = wall([11.2, 6.5], [12.4, 6.5]); rail.box(0, 0.05, 0.8, 1.75, 0.02, RAIL, { back: -0.03 }); rail.box(1.15, 1.2, 0, 1.0, 0.02, RAIL, { back: -0.03 }); rail.bar(0, 1.75, 1.2, 1.0, 0.05, 0.02, RAIL, { back: -0.03, step: 0.6 });
  S.pipe(0.12, 0, 6.6, "#55504d", 0.1);

  // The brick gable with steps and stone caps that breaks through the eaves
  block(3.3, 6.9, 0.76, 1.15, 7.4, 9.6, BRICK); block(3.36, 6.84, 1.1, 3.6, 7.6, 9.12, "#55575a"); block(3.26, 6.94, 1.1, 3.8, 9.1, 9.26, "#e2e1dc");
  const G = wall([3.27, 0.75], [6.93, 0.75]); G.box(0, 3.66, 7.4, 9.6, 0.02, BRICK, { back: -0.36 }); G.box(0.68, 2.78, 9.55, 9.98, 0.02, BRICK, { back: -0.36 }); G.shape([[1.3, 9.9], [1.73, 10.38], [2.16, 9.9]], 9.85, 0.02, BRICK, { back: -0.36 });
  G.box(-0.04, 0.7, 9.58, 9.68, 0.06, "#8b8379", { back: -0.4 }); G.box(2.76, 3.7, 9.58, 9.68, 0.06, "#8b8379", { back: -0.4 }); G.box(0.64, 1.32, 9.96, 10.06, 0.06, "#8b8379", { back: -0.4 }); G.box(2.14, 2.82, 9.96, 10.06, 0.06, "#8b8379", { back: -0.4 }); G.bar(1.26, 9.98, 1.73, 10.46, 0.07, 0.07, "#aca59a", { back: -0.42, step: 0.17 }); G.bar(1.73, 10.46, 2.2, 9.98, 0.07, 0.07, "#aca59a", { back: -0.42, step: 0.17 });
  G.box(-0.03, 3.69, 9.18, 9.28, 0.06, SOLDIER); G.box(0, 3.66, 9.28, 9.56, 0.032, shade(BRICK, -10)); for (const u of [1.04, 2.52]) { G.box(u - 0.38, u + 0.38, 7.92, 9.0, 0.032, "#4d352d"); G.win(u + 0.03, 0.62, 7.95, 8.98, { cols: 1, d: 0.045, t: 0.075, pane: "#8b9a9c" }); }

  // The low shop beside it, with a terrace behind a green screen
  add([[-4.57, 0.36], [0, 0.42], [1.4, 9.55], [1.42, 17.95], [-4.47, 18.09]], 0, 3.85, BRICK); add([[-4.6, 0.33], [0, 0.39], [1.4, 9.55], [1.42, 17.95], [-4.5, 18.12]], 3.85, 3.97, "#5c5d5e");
  const L = wall([-4.57, 0.36], [-0.02, 0.42]); L.box(0, 4.53, 0, 2.62, 0.02, BROWN); L.shop(0.35, 4.45, 0.24, 2.44, { n: 3, frame: "#5b5049", pane: "#7f918f", d: 0.035, t: 0.07 }); L.box(-0.5, 4.5, 2.6, 2.84, 0.6, "#5a463d"); L.box(-0.5, 4.5, 2.84, 2.9, 0.62, "#b4b0a6"); L.box(0, 4.55, 0, 0.22, 0.05, "#5d5b57");
  for (const [p, q] of [[[-4.5, 0.75], [-0.05, 0.75]]]) { const f = wall(p, q); f.box(0, 4.4, 3.95, 4.75, 0, "#2f4f45", { back: -0.05 }); } const K = wall([1.42, 17.95], [-4.47, 18.09]); for (const u of [1.5, 4.2]) K.win(u, 1.3, 1.2, 2.6);
  return {
    id: "w348376496", zero: 89.73, name: "Warendorfer Straße 4", shapeSources: sources(348376496, "Warendorfer Straße, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The street front, the south side and the roof follow the photo, where the roof is hipped and 1.7 m higher than the plain one in the state's model. The left part of the front stands behind a tree. The back, the north side and the low part behind the shop are estimated.`, sections: b.out,
  };
}

/** Warendorfer Straße 7: a long low brick house with a bare gable of new brick and a dark tiled roof. */
export function warendorfer_strasse_7() {
  const b = house(441127.943, 5742256.091, 108.15), { add, block, facet, wall } = b;
  const BRICK = "#8d5343", NEW = "#a2543f", ROOF = "#4c4845", STONE = "#cdcac0", DARK = "#403c3a";
  add([[0, 0], [13.35, 0], [15.59, 6.17], [16.36, 7.24], [13.98, 7.26], [-0.05, 7.02]], 0, 5.6, BRICK); add([[7.85, 7], [13.98, 7], [14.02, 11.11], [8.74, 11.17], [8.7, 8.07], [7.86, 8.07]], 0, 4.7, "#97604f"); facet([[8.6, 7.1, 5.32], [14.08, 7.1, 5.32], [14.12, 11.26, 4.84], [8.64, 11.32, 4.84]], 4.68, "#8a8a86", "#a6a59f"); facet([[7.76, 7.1, 5.32], [8.6, 7.1, 5.32], [8.6, 8.17, 5.2], [7.76, 8.17, 5.2]], 4.68, "#8a8a86", "#a6a59f");
  block(4.4, 8.7, 7, 9.95, 0, 2.86, "#c9b996"); facet([[4.3, 7.05, 3.24], [8.7, 7.05, 3.24], [8.7, 10.15, 2.98], [4.3, 10.15, 2.98]], 2.86, "#8a8a86", "#a6a59f"); facet([[-0.05, 7.05, 3.24], [4.3, 7.05, 3.24], [4.3, 10.15, 2.98], [-0.05, 10.15, 2.98]], 2.92, "#a9b4c2", "#c5ccd6");
  block(0, 4.4, 9.8, 9.95, 2.72, 2.92, "#4d3326"); for (const x of [0.05, 2.1, 4.2]) block(x, x + 0.14, 9.8, 9.94, 0, 2.74, "#4d3326"); for (let x = 0.05; x < 4.2; x += 0.8) block(x, x + 0.08, 7.05, 10.1, 2.8, 2.93, "#4d3326");
  const z0 = 5.52, top = 9.14; facet([[0.02, -0.32, z0], [13.24, -0.32, z0], [14.62, 3.5, top], [0.02, 3.5, top]], 5.44, BRICK, ROOF); facet([[0.02, 3.5, top], [14.62, 3.5, top], [16.36, 7.34, z0], [0.02, 7.34, z0]], 5.44, BRICK, ROOF); block(0, 14.75, 3.42, 3.58, 9.05, 9.2, "#5b5753");
  const up = ([, y]) => z0 + ((y + 0.32) * (top - z0)) / 3.82; for (const [x, y] of [[5.2, 1.1], [8.4, 2.2], [12.9, 2.9]]) b.pane(x, x + 0.5, y, y + 0.4, up, { glass: "#c3c9cb", frame: "#8d8f90" });
  block(2.05, 3.05, 3.25, 3.8, 8.6, 9.72, "#8a5546"); block(2.01, 3.09, 3.21, 3.84, 9.62, 9.72, "#74463a"); block(2.35, 2.55, 3.42, 3.62, 9.72, 9.92, "#b7b3aa");
  // The gable in the south, without windows
  const S = wall([-0.05, 7.02], [0, 0]), E = wall([0, 0], [13.35, 0]), w = S.long; S.shape([[-0.3, 5.54], [w - 3.5, 9.2], [w + 0.3, 5.54]], 5.4, 0.03, "#7d7a72", { back: -0.12 }); S.shape([[-0.04, 5.66], [w - 3.5, 9.06], [w + 0.02, 5.66]], 5.3, 0.045, NEW); S.box(0, w, 0, 5.42, 0.045, NEW); S.rows(0, w, 0.3, 5.4, 0.5, shade(NEW, -4), { d: 0.057, high: 0.02 }); S.box(0, w, 0, 0.12, 0.06, "#6f6a64");
  const N1 = wall([13.36, 0], [14.62, 3.5]), N2 = wall([14.62, 3.5], [16.32, 7.25]); N1.shape([[0, 5.4], [0, 5.78], [N1.long + 0.03, 9.08], [N1.long + 0.03, 5.4]], 5.4, 0.03, BRICK, { back: -0.02 }); N2.shape([[-0.03, 5.4], [-0.03, 9.08], [N2.long, 5.62], [N2.long, 5.4]], 5.4, 0.03, BRICK, { back: -0.02 });
  // The street front, with two doors
  E.box(-0.04, 13.35, 5.36, 5.5, 0.3, "#5d4a41"); E.box(-0.05, 13.3, 5.46, 5.56, 0.42, DARK); E.pipe(0.24, 0, 5.3, DARK, 0.1); E.box(0, 13.35, 0, 0.12, 0.03, "#6f6a64");
  /** A white window in a thin pale frame. */
  const win = (u0, u1, z, h) => { const u = (u0 + u1) / 2, wide = u1 - u0; E.box(u0, u1, z, h, 0.02, STONE); E.win(u, wide - 0.16, z + 0.07, h - 0.08, { cols: 2, d: 0.034, t: 0.085, pane: "#59636a" }); E.box(u0 - 0.03, u1 + 0.03, z - 0.05, z + 0.03, 0.09, "#b5b2a8"); };
  for (const [a, c] of [[0.65, 1.97], [4.02, 5.42], [10.95, 12.4]]) win(a, c, 1.08, 2.53); for (const [a, c] of [[0.65, 1.95], [4.02, 5.4], [6.6, 7.95], [10.95, 12.35]]) win(a, c, 3.74, 5.12);
  for (const [a, c] of [[2.55, 3.5], [6.7, 7.6]]) { E.box(a, c, 0.1, 2.55, 0.02, STONE); E.door((a + c) / 2, c - a - 0.18, 0.14, 2.46, "#5e6163", { over: 0.4, pane: "#70787b", d: 0.034 }); E.box(a - 0.08, c + 0.12, 0, 0.13, 0.28, "#bdb9ae"); }
  E.box(7.75, 9.15, 0.45, 2.55, 0.02, STONE); E.win(8.12, 0.6, 0.52, 2.47, { cols: 1, d: 0.034, t: 0.08, pane: "#59636a" }); E.box(7.86, 8.38, 0.6, 1.2, 0.07, "#f1f1ed"); E.win(8.76, 0.62, 0.52, 2.47, { cols: 1, d: 0.034, t: 0.08, pane: "#59636a" }); E.box(7.72, 9.18, 0.38, 0.47, 0.09, "#b5b2a8");
  // The back, which no photo shows
  const W = wall([13.98, 7.26], [-0.05, 7.02]); for (const u of [7.6, 9.8, 12]) W.win(u, 1.1, 3.8, 5, { d: 0.03 }); W.door(11.5, 1, 0.1, 2.3, "#5e6163", { pane: "#70787b", d: 0.03 }); const X = wall([14.02, 11.11], [8.74, 11.17]); for (const u of [1.4, 3.8]) { X.win(u, 1.1, 1.1, 2.4); X.win(u, 1.1, 3.3, 4.4); } wall([8.7, 9.95], [4.4, 9.95]).win(2.1, 1.4, 1, 2.2);
  return {
    id: "w348376509", zero: 89.79, name: "Warendorfer Straße 7", shapeSources: sources(348376509, "Warendorfer Straße, 2, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The street front, the south gable and the roof follow the photo. The state's model has a hip in the south, where the photo shows a gable. The parts behind the house follow the aerial photo of the state, with estimated heights, and the back is estimated.`, sections: b.out,
  };
}
