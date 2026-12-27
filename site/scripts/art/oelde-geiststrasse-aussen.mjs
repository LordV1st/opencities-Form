// The houses along Geiststraße farther out, from number 38 to number 46.
import { HEIGHTS, house, line, shade, sources } from "./oelde-strassen.mjs";

const PHOTO = (n) => `Geiststraße ${n}, 1, Oelde, Landkreis Warendorf.jpg`;
/** A line of spots [u, z], from left to right, moved `by` to its lower side. */
const lower = (line, by) => line.map(([u, z], i) => {
  const n = (a, c) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / l, (a[0] - c[0]) / l]; }, p = i ? n(line[i - 1], line[i]) : n(line[0], line[1]), q = line[i + 1] ? n(line[i], line[i + 1]) : p, k = by / (1 + p[0] * q[0] + p[1] * q[1]);
  return [u + (p[0] + q[0]) * k, z + (p[1] + q[1]) * k];
});

/** A roof with its ridge along the street over a house whose sides aren't quite square to it. `left` and `right` say where they are at a given y. */
const slanted = (b, left, right, { front, back, top, wall, tile, tileBack = tile, base = Math.min(front[1], back[1]) - 0.2 }) => {
  const F = line(front, top), B = line(top, back), m = top[0]; for (const [y, up, c] of [[front[0], F, tile], [back[0], B, tileBack]]) b.plane([[left(y), y], [right(y), y], [right(m), m], [left(m), m]], base, ([, v]) => up(v), wall, c); return { F, B };
};

/** Geiststraße 38: a low brick villa with a parapet that curves over the roof's edge, and a taller gable with a round arch. */
export function geiststrasse_38() {
  const b = house(440825.910, 5741563.940, 63.73), { add, facet, chimney, pane, wall, saddle, block } = b;
  const BRICK = "#94523f", DARK = "#70392d", TILE = "#474a4e", WHITE = "#efeeea", CAP = "#575a5d", W = 14.01, D = 10.13, top = [5.07, 8.5];
  add([[0, 0], [W, 0], [13.98, D], [0, 10.22]], 0, 4.2, BRICK); add([[8.42, 10], [13.49, 10], [13.56, 12.31], [12.17, 14.37], [9.98, 14.34], [8.39, 12.27]], 0, 4.2, BRICK);
  const r = saddle({ x0: 0, x1: W, front: [-0.05, 4.2], back: [10.4, 4.1], top, wall: BRICK, tile: TILE });
  // The wing at the back, whose roof has a many-sided end
  const P = [11, 11.4, 7.7], Q = [11, 6, 7.7], A = [8.15, 6, 4.05], B = [8.15, 12.35, 4.05], C = [9.9, 14.6, 4.05], E = [12.25, 14.6, 4.05], F = [13.8, 12.4, 4.05], G = [13.8, 6, 4.05];
  for (const face of [[A, B, P, Q], [B, C, P], [C, E, P], [E, F, P], [F, G, Q, P]]) facet(face, 3.92, CAP, TILE);
  for (const x of [6.4, 7.75]) pane(x, x + 0.72, 0.9, 1.75, ([, y]) => r.F(y)); chimney(13.55, 5.05, 0.5, 0.5, 7.6, 9.6, "#a0503f");
  const f = wall([0, 0], [W, 0]);
  /** A tall white window under a flat brick arch. */
  const window = (g, u, w = 0.92, z0 = 0.98, z1 = 2.92, more) => { g.win(u, w, z0, z1, { cols: 2, bar: 0.32, arch: more?.plain ? 0 : 0.14, d: 0.03, ...more }); g.hood(u, w + 0.3, z1 + 0.04, 0.12, DARK, { thick: 0.22, ...(more?.plain ? { n: 4 } : { teeth: shade(DARK, 22) }) }); g.box(u - w / 2 - 0.12, u + w / 2 + 0.12, z0 - 0.14, z0, 0.1, "#5e4039"); };
  f.box(0, W, 0, 0.32, 0.06, "#7d5a4c"); for (const u of [1.3, 2.95, 5.12, 7.25]) window(f, u);
  // The door stands back under an arch, over three steps
  f.arch(8.98, 1.74, 0.32, 2.98, 3.3, 0.02, "#4b2e27"); f.hood(8.98, 2.05, 3.0, 0.32, DARK, { thick: 0.24, teeth: shade(DARK, 22) }); f.door(9.15, 1.02, 0.36, 2.98, "#8a5c33", { over: 0.68, d: 0.05, panel: "#9b6b3e" }); f.box(9.02, 9.28, 1.35, 2.1, 0.08, "#4b4238");
  f.hood(8.98, 1.9, 2.96, 0.32, "#46484a", { thick: 0.07, d: 0.62 }); f.box(8.02, 8.07, 1.0, 2.94, 0.55, "#3d3532"); f.box(8.95, 9.11, 2.62, 2.8, 0.35, "#e9e7e0", { back: 0.18 });
  for (const [z, out] of [[0.12, 0.95], [0.24, 0.62], [0.36, 0.3]]) f.box(8.05, 9.9, z - 0.12, z, out, "#8d8a84");
  // The cornice and the parapet over it: a low gable, then a round top
  f.box(0, 9.8, 3.52, 3.62, 0.07, DARK); f.dentils(0, 9.8, 3.62, 3.74, shade(BRICK, 12), { step: 0.3 }); f.box(-0.05, 9.8, 3.74, 3.86, 0.13, DARK); f.box(0, 0.32, 3.86, 4.7, 0.12, BRICK); f.box(4.32, 4.66, 3.86, 4.72, 0.12, BRICK);
  const edge = [[-0.08, 4.68], [0.32, 4.74], [2.15, 5.36], [4.0, 4.74], [6.55, 4.68], [6.85, 4.78], [7.1, 4.95], [7.4, 5.03], [7.7, 4.95], [7.95, 4.78], [8.25, 4.68], [9.8, 4.64]];
  f.shape(edge, 3.86, 0.05, CAP, { back: -0.32 }); f.shape(lower(edge, 0.1), 3.86, 0.07, BRICK, { back: -0.28 });
  f.shape([[0.36, 4.5], [2.15, 5.11], [3.94, 4.5]], 4.1, 0.085, DARK); f.shape([[0.36, 4.37], [2.15, 4.98], [3.94, 4.37]], 4.2, 0.1, BRICK); f.box(4.7, 9.75, 4.42, 4.5, 0.1, DARK); f.box(4.7, 9.75, 4.0, 4.07, 0.1, DARK); f.arch(7.4, 0.84, 4.07, 4.5, 4.88, 0.115, DARK); f.arch(7.4, 0.6, 4.07, 4.5, 4.77, 0.13, BRICK);
  // The tall part on the right, a little in front of the rest
  block(9.78, W + 0.02, -0.12, 4, 0, 6.15, BRICK); for (const x of [9.78, W + 0.02]) facet([[x, 0.05, 6.1], [11.9, 0.05, 8.0], [11.9, r.atF(8.0) + 0.2, 8.0], [x, r.atF(6.1) + 0.2, 6.1]], 5.95, CAP, TILE);
  const g = wall([9.78, -0.12], [W + 0.02, -0.12]), m = 2.13, w = g.long, brow = [[-0.06, 6.32], [0.55, 6.32], [0.82, 6.46], [1.05, 6.86], [1.48, 7.98], [2.78, 7.98], [3.21, 6.86], [3.44, 6.46], [3.71, 6.32], [w + 0.06, 6.32]], FIELD = "#9b5643";
  g.shape(brow, 6.0, 0.06, "#8d7970", { back: -0.28 }); g.shape(lower(brow, 0.09), 5.9, 0.08, BRICK, { back: -0.25 }); g.box(1.5, 2.76, 7.8, 8.6, 0.09, BRICK, { back: -0.35 }); g.box(1.44, 2.82, 8.55, 8.68, 0.14, DARK, { back: -0.4 }); g.box(2.02, 2.24, 7.3, 8.5, 0.105, shade(BRICK, -10)); g.box(2.06, 2.2, 7.62, 7.86, 0.12, "#3c2a26");
  g.box(0, w, 0, 0.32, 0.06, "#7d5a4c"); window(g, 1.17, 0.96); window(g, 2.96, 0.96); g.box(0, w, 3.52, 3.62, 0.06, DARK); g.box(0, w, 3.62, 6.0, 0.08, BRICK);
  for (const s of [0, 1]) { const u0 = s ? w - 0.62 : 0; g.box(u0, u0 + 0.62, 3.62, 6.1, 0.13, BRICK); g.box(u0 - 0.03, u0 + 0.65, 3.62, 3.8, 0.17, DARK); for (const [z, l, d] of [[4.86, 0.1, 0.15], [5.0, 0.18, 0.17]]) g.box(s ? w - 0.62 - l : 0.3, s ? w - 0.3 : 0.62 + l, z, z + 0.14, d, DARK); }
  // The brighter wall under the round arch, with two small windows
  g.arch(m, 3.56, 5.14, 5.14, 6.92, 0.095, shade(BRICK, -12), { n: 18 }); g.arch(m, 3.16, 5.14, 5.14, 6.72, 0.11, DARK, { n: 18 }); g.arch(m, 3.03, 3.62, 5.14, 6.65, 0.125, FIELD, { n: 18 }); g.dentils(1.0, 3.3, 3.86, 3.98, DARK, { step: 0.2, d: 0.14 });
  for (const u of [1.62, 2.67]) { g.arch(u, 1.0, 5.4, 5.45, 5.95, 0.14, shade(FIELD, -22), { n: 10 }); g.win(u, 0.64, 4.72, 5.78, { cols: 1, arch: 0.3, d: 0.155 }); g.box(u - 0.42, u + 0.42, 4.55, 4.72, 0.24, "#5e4039"); g.box(u - 0.32, u + 0.32, 4.72, 4.82, 0.28, "#7a4a36"); for (let i = 0; i < 4; i++) g.box(u - 0.28 + i * 0.15, u - 0.17 + i * 0.15, 4.82, 4.92 + (i % 2) * 0.05, 0.27, i % 3 ? "#c2314a" : "#5f7f45"); }
  // The gable to the right, with a white base and white boards along the roof
  const h = wall([W, 0], [13.98, D]); h.box(0, D, 0, 0.28, 0.07, "#e4e2dc"); h.verge([[-0.1, 4.2], [5.07, 8.5], [10.35, 4.12]], 0.14, WHITE, TILE); h.pipe(0.3, 0, 4.1);
  for (const [u, blind] of [[1.4, true], [3.55, true], [6.35, false], [8.6, false]]) { if (blind) { h.arch(u, 0.72, 1.0, 2.85, 2.97, 0.014, shade(DARK, -8)); h.hood(u, 0.98, 2.99, 0.12, DARK, { thick: 0.2, n: 4 }); h.box(u - 0.48, u + 0.48, 0.86, 1.0, 0.1, "#5e4039"); } else window(h, u, 0.78, 1.0, 2.97); }
  const h2 = wall([W, 0], [W, D]); for (const u of [3.35, 6.35]) window(h2, u, 0.8, 4.92, 6.25);
  const k = wall([0, 10.22], [0, 0]); k.box(0, 10.2, 0, 0.3, 0.06, "#7d5a4c"); k.verge([[-0.15, 4.12], [5.15, 8.5], [10.3, 4.2]], 0.14, WHITE, TILE, { step: 0.2 }); for (const u of [2.4, 5.1, 7.8]) window(k, u, 0.85, 0.98, 2.92, { plain: 1 }); for (const u of [4.1, 6.2]) window(k, u, 0.8, 4.92, 6.25, { plain: 1 });
  const n = wall([8.4, 10.22], [0, 10.22]); for (const u of [1.8, 4.2, 6.6]) window(n, u, 0.95, 0.98, 2.92, { plain: 1 }); const o = wall([12.17, 14.37], [9.98, 14.34]); window(o, 1.1, 1.0, 0.98, 2.92, { plain: 1 }); for (const [p, q] of [[[8.39, 12.27], [8.42, 10.2]], [[13.49, 10.12], [13.56, 12.31]]]) window(wall(p, q), 1.05, 0.95, 0.98, 2.92, { plain: 1 });
  // The fence in front of the garden: brick posts with iron rails between them
  const y = -5.3, RED = "#9c5140", IRON = "#a9aaa6", rail = wall([0, y], [1, y]), free = { back: -0.14 };
  for (const u of [-2.5, 3.38, 6.86, 9.52, 12.68, 15.98]) { rail.box(u, u + 0.45, 0, 1.0, 0.16, RED, { back: -0.3 }); rail.box(u - 0.03, u + 0.48, 1.0, 1.07, 0.2, "#4d4745", { back: -0.34 }); }
  for (const [u0, u1, low] of [[-2.05, 3.38, 0.3], [3.83, 6.86, 0.3], [7.33, 9.5, 0.05], [9.97, 12.68, 0.3], [13.15, 15.96, 0.05]]) {
    if (low > 0.1) { rail.box(u0, u1, 0, 0.26, 0.12, RED, { back: -0.22 }); rail.box(u0, u1, 0.26, 0.32, 0.15, "#4d4745", { back: -0.25 }); }
    const c = low > 0.1 ? IRON : u0 > 13 ? "#4a4d4e" : IRON; for (const z of [low + 0.1, 0.76]) rail.box(u0, u1, z, z + 0.04, 0, c, free); const q = Math.round((u1 - u0) / 0.38); for (let i = 1; i < q; i++) rail.box(u0 + (i * (u1 - u0)) / q - 0.012, u0 + (i * (u1 - u0)) / q + 0.012, low, 0.9, 0, c, free);
  }
  return {
    id: "w346627501", zero: 90.72, name: "Geiststraße 38", shapeSources: sources(346627501, PHOTO(38)),
    notes: `${HEIGHTS} That model is too simple here, so the ridge, the gable and the parapet are measured in the photo instead. The front, the gable to the north and the fence follow the photo. The other sides, and the shape of the roof over the wing at the back, are estimated.`, sections: b.out,
  };
}

/** Geiststraße 40: two storeys of dark red brick under a red roof, with arched windows and toothed brick bands. */
export function geiststrasse_40() {
  const b = house(440824.702, 5741546.836, 63.32), { add, chimney, pane, gutter, wall } = b;
  const BRICK = "#905346", DARK = "#703e34", TEETH = "#85493d", TILE = "#8c5c51", ZINC = "#83898c", W = 11.58, D = 9.6, top = [4.8, 12.66];
  add([[0.08, D], [0, 0], [W, 0], [11.48, D]], 0, 7.9, BRICK); const r = slanted(b, (y) => (0.08 * y) / D, (y) => W - (0.1 * y) / D, { front: [-0.3, 7.88], back: [9.9, 7.88], top, wall: BRICK, tile: TILE, tileBack: shade(TILE, -10) });
  chimney(6.7, 4.4, 0.62, 0.58, 11.6, 13.6, "#565b61"); for (const [x, y] of [[6.8, 1.35], [5.4, 1.2]]) pane(x, x + 0.62, y, y + 0.62, ([, v]) => r.F(v), { glass: "#c3cbd0" }); pane(3.8, 4.4, 5.7, 6.3, ([, v]) => r.B(v)); gutter(-0.05, W + 0.05, -0.32, 7.93, ZINC);
  const window = (f, u, w, z0, z1, more) => { f.win(u, w, z0, z1, { cols: 1, arch: more?.plain ? 0 : 0.13, d: 0.03, t: 0.07, ...more }); f.hood(u, w + 0.32, z1 + 0.03, 0.13, DARK, { thick: 0.27, ...(more?.plain ? { n: 4 } : { teeth: TEETH }) }); f.box(u - w / 2 - 0.12, u + w / 2 + 0.12, z0 - 0.13, z0, 0.1, "#5b3d37"); };
  const bands = (f, L, plain) => { f.box(0, L, 0, 0.56, 0.07, "#b9b5ab"); f.stones(0, L, 0, 0.5, ["#c3bfb5", "#b3aea3", "#cbc7bd"], { high: 0.25, long: plain ? 1.6 : 0.8, d: 0.075 }); f.box(0, L, 0.5, 0.58, 0.12, "#a5a197"); f.box(0, L, 4.02, 4.1, 0.06, DARK); if (!plain) f.dentils(0, L, 4.1, 4.2, TEETH, { step: 0.3, d: 0.05 }); f.box(0, L, 4.2, 4.32, 0.09, DARK); };
  const f = wall([0, 0], [W, 0]); bands(f, W); f.box(0, W, 7.38, 7.48, 0.05, DARK); f.dentils(0, W, 7.48, 7.6, TEETH, { step: 0.3, d: 0.07 }); f.box(0, W, 7.6, 7.72, 0.12, DARK); f.box(0, W, 7.72, 7.84, 0.2, BRICK);
  for (const [u, w, shut] of [[1.78, 1.42, 0.86], [5.42, 0.95, 0.78], [8.24, 0.95, 0.88], [10.08, 0.95, 0.9]]) {
    window(f, u, w, 5.08, 7.0, { cols: w > 1 ? 2 : 1 }); window(f, u, w, 1.32, 3.3, { cols: 2, bar: 0.3, shut }); f.box(u - w / 2 - 0.08, u + w / 2 + 0.08, 3.08, 3.26, 0.11, "#dedcd6");
  }
  for (const u of [3.7, 10.0]) f.box(u - 0.4, u + 0.4, 0.1, 0.34, 0.11, "#3d3b39");
  // The gable to the north, with the door
  const g = wall([W, 0], [11.48, D]); bands(g, D); for (const [z0, z1, l, d] of [[7.38, 7.48, 0.5, 0.05], [7.48, 7.72, 0.62, 0.09], [7.72, 7.95, 0.75, 0.13]]) { g.box(0, l, z0, z1, d, z0 > 7.45 && z0 < 7.6 ? DARK : BRICK); g.box(D - l, D, z0, z1, d, z0 > 7.45 && z0 < 7.6 ? DARK : BRICK); } g.verge([[-0.3, 7.88], [4.8, 12.66], [9.9, 7.88]], 0.13, "#8b9093", TILE); for (const [a, c] of [[0, 4.8], [D, 4.8]]) { g.bar(a, 7.84, c, 12.34, 0.16, 0.06, BRICK, { step: 0.5 }); for (let i = 2; i < 17; i++) { const u = a + ((i + 0.5) * (c - a)) / 17, z = 7.62 + ((i + 0.5) * 4.5) / 17 - 0.12; g.box(u - 0.07, u + 0.07, z, z + 0.16, 0.05, DARK); } }
  g.arch(2.45, 0.95, 5.08, 6.9, 7.02, 0.014, shade(BRICK, -14)); g.hood(2.45, 1.27, 7.05, 0.13, DARK, { thick: 0.27, teeth: TEETH }); g.box(1.85, 3.05, 4.95, 5.08, 0.1, "#5b3d37"); window(g, 4.78, 0.86, 5.1, 7.0, { bar: 0.36 }); window(g, 7.2, 0.86, 5.1, 7.0, { bar: 0.36 });
  window(g, 0.95, 0.5, 1.42, 2.36, { arch: 0 }); g.box(0.68, 1.22, 2.18, 2.38, 0.08, "#dedcd6"); window(g, 8.9, 0.6, 1.42, 2.36); g.arch(4.9, 1.24, 0.4, 3.2, 3.4, 0.016, "#5a2f27"); g.hood(4.9, 1.5, 3.3, 0.17, DARK, { thick: 0.27, teeth: TEETH }); g.door(4.78, 0.92, 0.42, 3.16, "#4a3630", { over: 0.52, d: 0.04, panel: "#5a443c" }); g.box(4.1, 5.7, 0, 0.4, 0.9, "#a5a197"); g.box(6.0, 6.28, 2.45, 2.85, 0.24, "#2f3133");
  window(g, 3.43, 0.6, 8.68, 9.82, { bar: 0.35 }); window(g, 6.05, 0.6, 8.68, 9.82, { bar: 0.35 }); g.arch(4.75, 0.6, 9.0, 10.15, 10.28, 0.014, shade(BRICK, -14)); g.hood(4.75, 0.9, 10.28, 0.12, DARK, { thick: 0.22, teeth: TEETH });
  const h = wall([0.08, D], [0, 0]), plain = 1; bands(h, D, plain); h.verge([[-0.3, 7.88], [4.8, 12.66], [9.9, 7.88]], 0.13, "#8b9093", TILE, { step: 0.2 }); for (const u of [2.4, 4.8, 7.2]) window(h, u, 0.86, 5.1, 7.0, { bar: 0.36, plain }); for (const u of [2.4, 7.2]) window(h, u, 0.9, 1.32, 3.3, { bar: 0.3, plain }); for (const u of [3.5, 6.1]) window(h, u, 0.6, 8.68, 9.82, { plain });
  const k = wall([11.48, D], [0.08, D]); bands(k, 11.4, plain); for (const u of [5.6, 7.8, 10]) { window(k, u, 0.95, 5.08, 7.0, { cols: 2, plain }); window(k, u, 0.95, 1.32, 3.3, { cols: 2, plain }); }
  return {
    id: "w346627894", zero: 90.69, name: "Geiststraße 40", shapeSources: sources(346627894, PHOTO(40)),
    notes: `${HEIGHTS} The front and the gable to the north follow the photo, where trees hide the top of the gable. The other two sides are estimated.`, sections: b.out,
  };
}

/** Geiststraße 42: a low, light house with tall windows, dark red shutters and a gabled dormer over the door. */
export function geiststrasse_42() {
  const b = house(440811.435, 5741520.074, 63.42), { add, facet, saddle, dormer, block, plane, gutter, wall } = b;
  const GREY = "#d3d3cf", WHITE = "#efefec", RED = "#74272f", TILE = "#8c5a4c", STONE = "#a9a59c", LEDGE = "#8e8b85", W = 16.85, D = 10.41, top = [5.1, 9.12];
  add([[-0.1, D], [-0.1, 0], [W, 0], [W, D]], 0, 4.85, GREY); const r = saddle({ x0: -0.1, x1: W, front: [-0.4, 4.92], back: [10.75, 4.85], top, wall: GREY, tile: TILE, tileBack: shade(TILE, -8), base: 4.72 });
  gutter(-0.2, W + 0.15, -0.42, 4.95);
  // A wide cross roof at the back, as the aerial photo shows it
  b.roof({ y0: 5.1, y1: 10.5, left: [-0.05, 5.0], right: [10.7, 5.6], top: [7.1, 8.6], wall: GREY, tile: shade(TILE, 8), tileRight: shade(TILE, -8), base: 4.6 });
  const f = wall([0, 0], [W, 0]); f.box(-0.1, W, 0, 0.55, 0.04, STONE); f.box(-0.1, W + 0.1, 4.5, 4.62, 0.14, WHITE); f.box(-0.1, W + 0.12, 4.62, 4.8, 0.26, GREY);
  /** A window with small panes in a white surround, between dark red shutters. */
  const window = (u) => { f.win(u, 0.98, 1.68, 3.95, { cols: 2, rows: 3, bar: 0.36, t: 0.06, sur: WHITE, st: 0.12, sd: 0.05, top: 0.2 }); for (const s of [-1, 1]) f.box(u + s * 0.24 - 0.012, u + s * 0.24 + 0.012, 1.72, 3.9, 0.05, WHITE); f.shutters(u, 1.02, 1.66, 4.0, 0.5, RED, { step: 0.13, slat: "#55191f" }); f.box(u - 0.72, u + 0.72, 1.5, 1.64, 0.13, LEDGE); };
  for (const u of [0.95, 3.2, 5.42, 10.48, 12.85, 15.18]) window(u);
  f.box(6.95, 8.92, 0, 4.2, 0.05, WHITE); f.box(7.2, 8.66, 0.45, 3.98, 0.062, "#b9b9b5"); f.door(7.93, 1.12, 0.45, 3.9, "#ecebe7", { over: 0.8, leaves: 2, d: 0.08, panel: "#c5c4c6" }); f.box(6.95, 8.92, 0.0, 0.42, 0.65, "#9b978f"); f.box(9.05, 9.5, 1.65, 1.95, 0.16, "#8b8f92");
  // The gabled dormer over the door
  const g = dormer({ at: r.atF, x0: 5.95, x1: 10.95, y: 0.12, foot: 4.7, eaves: 7.05, top: 9.2, wall: GREY, side: "#54585e", tile: TILE, out: 0.22, over: 0.3, edge: WHITE }), w = g.long, d = 0.24;
  for (const u of [0, w - 0.62]) { g.box(u, u + 0.62, 5.0, 7.0, d + 0.04, GREY); g.box(u + 0.12, u + 0.5, 5.15, 6.8, d + 0.06, shade(GREY, 8)); } g.box(-0.2, w + 0.2, 6.92, 7.08, d + 0.08, WHITE); g.box(-0.35, w + 0.35, 7.08, 7.24, d + 0.2, shade(GREY, -6)); g.verge([[-0.42, 7.1], [w / 2, 9.22], [w + 0.42, 7.1]], d + 0.2, WHITE, TILE, { thick: 0.17 });
  for (const u of [1.98, 3.4]) { g.win(u, 0.62, 5.68, 6.68, { cols: 2, rows: 3, t: 0.05, d: d + 0.03, sur: WHITE, st: 0.12, sd: d + 0.05, top: 0.12 }); g.box(u - 0.52, u + 0.52, 5.44, 5.6, d + 0.14, LEDGE); }
  g.disc(w / 2, 8.02, 0.34, d + 0.03, WHITE, 12); g.disc(w / 2, 8.02, 0.24, d + 0.05, "#8d9091", 12); for (let i = -2; i <= 2; i++) g.box(w / 2 - 0.2, w / 2 + 0.2, 8.02 + i * 0.09, 8.05 + i * 0.09, d + 0.065, "#6f7274");
  // The eyebrow dormer beside it: a low window under tiles that swing up beside the big dormer and sink back to the right
  const y = 1.05, x0 = 10.95, x1 = 14.3, N = 10, hump = (x) => { const t = Math.max(0, (x - 11.75) / (x1 - 11.75)); return 6.18 + 0.76 * (1 - t * t * (3 - 2 * t)) - 0.05 * Math.max(0, 11.5 - x); }, spots = Array.from({ length: N + 1 }, (_, i) => x0 + ((x1 - x0) * i) / N), e = wall([x0, y], [x1, y]);
  for (const [up, d, c] of [[0.05, 0.17, shade(TILE, -14)], [-0.05, 0.19, GREY]]) e.shape(spots.map((x) => [x - x0, hump(x) + up]), 5.6, d, c);
  for (let i = 0; i < N; i++) { const [p, q] = [spots[i], spots[i + 1]], far = r.atF(Math.max(hump(p), hump(q))) + 0.25; plane([[p, y - 0.16], [q, y - 0.16], [q, far], [p, far]], Math.min(hump(p), hump(q)) - 0.07, ([x]) => hump(p) + ((x - p) * (hump(q) - hump(p))) / (q - p) + 0.03, shade(TILE, -14), TILE); }
  e.win(0.72, 0.78, 6.04, 6.58, { cols: 3, rows: 2, t: 0.05, d: 0.21, sur: WHITE, st: 0.08, sd: 0.22, top: 0.08 });
  // The gable to the north, over the roof of the shop
  const h = wall([W, 0], [W, D]); h.verge([[-0.42, 4.95], [5.1, 9.14], [10.78, 4.9]], 0.26, "#e3e2de", TILE, { thick: 0.26 }); h.box(-0.25, 0.85, 4.5, 4.8, 0.2, GREY); h.box(0, 1.1, 0, 0.55, 0.05, STONE); h.pipe(0.62, 0, 4.4, "#7c8083");
  h.box(4.38, 6.68, 5.5, 6.86, 0.05, WHITE); for (const u of [4.93, 6.13]) h.win(u, 0.86, 5.64, 6.72, { cols: 2, d: 0.07 }); h.box(4.4, 6.7, 5.4, 5.5, 0.12, WHITE); h.box(5.75, 5.9, 4.35, 4.5, 0.2, "#eceae4");
  const k = wall([-0.1, D], [-0.1, 0]); k.verge([[-0.35, 4.9], [5.31, 9.14], [10.83, 4.95]], 0.22, "#e3e2de", TILE); for (const u of [2.6, 5.3, 8.1]) k.win(u, 0.98, 1.68, 3.95, { cols: 2, rows: 3, bar: 0.36, sur: WHITE, st: 0.12, sd: 0.05 }); k.win(8.0, 0.8, 5.64, 6.6, { cols: 2 });
  const n = wall([W, D], [-0.1, D]); for (const u of [2, 4.6, 7.4, 10, 12.6, 15.2]) n.win(u, 1.0, 1.5, 3.7, { cols: 2, bar: 0.35, sur: WHITE, st: 0.12, sd: 0.05 }); const n2 = wall([W, 10.5], [-0.1, 10.5]); for (const u of [8.8, 10.6]) n2.win(u, 0.9, 5.2, 6.6, { cols: 2, sur: WHITE, st: 0.12, sd: 0.05 });
  return [{
    id: "w346628115", zero: 90.73, name: "Geiststraße 42", shapeSources: sources(346628115, PHOTO(42)),
    notes: `${HEIGHTS} The front, the dormers and the gable to the north follow the photo, where a van hides the lower left. The cross roof at the back follows the state's aerial photo of 2024 and its height is estimated, as are the walls at the back and to the south.`, sections: b.out,
  }, shop()];
}

/** The flat shop beside Geiststraße 42, dark gray with a red frame around its glass. */
function shop() {
  const b = house(440818.421, 5741536.187, 64.40), { add, wall } = b, DARK = "#55575b", FRAME = "#3e4145", RED = "#a3262f", H = 3.28, OUT = [[-0.68, 0.33], [-0.02, 0.33], [0, 0], [3.92, 0], [4.08, 12.08], [0.25, 12.13], [0.1, 8.49], [-0.55, 8.58]];
  add(OUT, 0, H - 0.12, "#5f6165", { roofColor: "#74777a" }); const f = wall([0, 0], [3.92, 0]), g = wall([3.92, 0], [4.08, 12.08]), glass = { frame: FRAME, d: 0.03, t: 0.09, pane: "#46525a" };
  f.box(-0.7, 3.98, 2.42, 3.2, 0.06, DARK); f.box(-0.72, 4.02, 3.14, H, 0.12, "#44474a"); g.box(-0.06, 12.08, 2.42, 3.2, 0.06, DARK); g.box(-0.12, 12.1, 3.14, H, 0.12, "#44474a");
  f.shop(1.45, 3.9, 0.1, 2.26, { n: 3, ...glass }); f.box(0.32, 1.4, 0.08, 2.26, 0.04, FRAME); f.box(0.42, 1.28, 0.2, 2.16, 0.06, "#46525a", { windows: "glass" }); f.box(1.1, 1.14, 0.25, 2.12, 0.12, "#c8cacb"); f.box(0.12, 0.29, 0, 2.42, 0.1, RED); f.box(0.12, 3.96, 2.26, 2.42, 0.1, RED); f.box(0, 3.92, 0, 0.1, 0.05, "#77797b");
  f.box(0.45, 3.42, 2.56, 2.98, 0.1, "#a9adb0"); g.shop(0.02, 4.2, 0.1, 2.26, { n: 4, ...glass }); g.box(-0.05, 4.3, 2.26, 2.42, 0.1, RED); wall([-0.68, 0.33], [-0.02, 0.33]).door(0.33, 0.6, 0.05, 2.4, "#6a6d70");
  for (const u of [6.4, 9.4]) g.win(u, 1.2, 1.1, 2.2, { frame: FRAME }); wall([4.08, 12.08], [0.25, 12.13]).win(1.9, 1.4, 1.0, 2.2, { frame: FRAME });
  return {
    id: "w1388594696", zero: 90.74, name: "Geiststraße 42 (Laden)", shapeSources: sources(1388594696, PHOTO(42)),
    notes: `${HEIGHTS} The front follows the photo, without the name on its sign. The sides and the back are estimated.`, sections: b.out,
  };
}

/** Geiststraße 44: a broad brick house with white shutters and a corner porch that carries a balcony. */
export function geiststrasse_44() {
  const b = house(440801.833, 5741497.340, 67.13), { add, block, chimney, gutter, wall } = b;
  const BRICK = "#a06354", FRONT = "#845044", DARK = "#7a4539", STONE = "#cdc1aa", LEAF = "#e8e7e2", WHITE = "#efeeea", TILE = "#86594f", W = 12.7, D = 12.3, top = [6.1, 12.15];
  add([[0, 0], [W, 0], [W, 0.2], [0, 0.2]], 0, 7.0, FRONT); add([[0, 0.2], [W, 0.2], [12.64, 12.34], [-0.18, 12.21]], 0, 7.0, BRICK); slanted(b, (y) => (-0.18 * y) / D, (y) => W - (0.06 * y) / D, { front: [-0.45, 7.02], back: [12.75, 7.0], top, wall: BRICK, tile: TILE, base: 6.86 });
  chimney(12.2, 6.1, 0.42, 0.5, 11.6, 12.9, "#8f7468", "#a39c94");
  // The newer part at the back, whose upper floor stands out over the lower one between two white bands
  add([[2.98, 12.2], [11.52, 12.2], [11.45, 14.41], [10.89, 15.33], [9.99, 15.84], [2.98, 15.96]], 0, 3.4, "#a45444"); block(2.95, 12.75, 12.25, 16.2, 3.3, 6.6, "#a9584a", { roofColor: "#8b8c88" }); for (const [z0, z1] of [[3.28, 3.62], [6.26, 6.72]]) for (const [x0, x1, y0, y1] of [[2.88, 12.82, 16.0, 16.27], [12.6, 12.82, 12.25, 16.0], [2.88, 3.05, 12.25, 16.0]]) block(x0, x1, y0, y1, z0, z1, "#efeeea"); gutter(-0.4, W + 0.4, -0.5, 7.02, "#5e6163");
  const f = wall([0, 0], [W, 0]); f.box(0, W, 0, 0.22, 0.05, "#c3beb2"); f.rows(0, W, 0.3, 0.66, 0.36, DARK); f.box(0, W, 6.72, 6.86, 0.4, "#57514d");
  /** A wide window in a stone frame, on a stone ledge with two brackets. */
  const wide = (u, w) => { f.win(u, w, 1.1, 2.78, { cols: 5, bar: 0, t: 0.05, sur: STONE, st: 0.17, sd: 0.08, top: 0.15 }); f.box(u - w / 2 - 0.32, u + w / 2 + 0.32, 0.97, 1.1, 0.24, STONE); for (const s of [-1, 1]) f.box(u + s * w * 0.32 - 0.06, u + s * w * 0.32 + 0.06, 0.78, 0.97, 0.18, STONE); f.dentils(u - w / 2 - 0.15, u + w / 2 + 0.15, 2.94, 3.16, DARK, { step: 0.17, w: 0.13, d: 0.015 }); };
  wide(2.62, 2.0); wide(9.95, 2.05);
  f.box(5.05, 5.3, 0.1, 2.9, 0.1, STONE); f.box(6.45, 6.7, 0.1, 2.9, 0.1, STONE); for (const z of [0.35, 1.45, 2.5]) for (const u of [4.96, 6.62]) f.box(u, u + 0.17, z, z + 0.36, 0.11, STONE); f.hood(5.875, 1.66, 2.86, 0.2, STONE, { thick: 0.2, d: 0.1 }); f.box(5.7, 6.05, 2.98, 3.34, 0.15, STONE); f.arch(5.875, 1.16, 0.12, 2.86, 3.04, 0.02, "#4d4238"); f.door(5.875, 1.04, 0.12, 2.86, "#6a5c49", { d: 0.045, leaves: 1, panel: "#75664f" }); f.box(5.1, 6.65, 0, 0.12, 0.35, STONE);
  // The upper windows in pairs, with white shutters
  for (const [u, w] of [[1.93, 0.72], [3.35, 0.72], [5.96, 0.84], [8.72, 0.84], [10.5, 0.84]]) { f.win(u, w, 4.62, 6.08, { cols: 2, rows: 2, bar: 0, t: 0.05, shut: u < 2 ? 0.55 : 0 }); f.box(u - w / 2 - 0.08, u + w / 2 + 0.08, 4.5, 4.6, 0.09, DARK); }
  for (const [u0, u1] of [[0.98, 1.46], [2.38, 2.84], [3.8, 4.26], [4.9, 5.42], [6.48, 7.0], [7.72, 8.2], [9.2, 9.68], [11.02, 11.54]]) f.louvre(u0, u1, 4.56, 6.14, LEAF, { slat: "#8e8f8b" });
  // The porch, with a balcony on its roof
  block(12.6, 15.55, 0.45, 4.4, 0, 3.72, FRONT); block(12.6, 15.78, 0.22, 4.65, 3.68, 3.85, "#d5d2c9"); block(12.6, 15.86, 0.14, 4.73, 3.85, 4.0, "#5f5c58");
  const p = wall([W, 0.45], [15.55, 0.47]), q = wall([15.55, 0.47], [15.55, 4.4]); for (const s of [p, q]) s.box(0, s.long, 0, 0.12, 0.05, "#c3beb2");
  for (const s of [p, q]) { for (let i = 0; i < 5; i++) s.box(0.02, s.long + 0.12, 4.12 + i * 0.17, 4.25 + i * 0.17, 0.12, WHITE, { back: 0.06 }); s.box(0, s.long + 0.12, 5.0, 5.05, 0.13, "#d9d9d5", { back: 0.05 }); for (const u of [0.05, s.long / 2, s.long]) s.box(u, u + 0.05, 4.0, 5.0, 0.05, "#c9c9c5", { back: 0 }); }
  // A wrought iron sun with a pale crescent
  p.hoop(1.25, 2.1, 0.5, 0.12, 0.07, "#3a3633", 20); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, l = i % 4 ? 0.66 : 0.88; p.bar(1.25 + Math.cos(a) * 0.5, 2.1 + Math.sin(a) * 0.5, 1.25 + Math.cos(a) * l, 2.1 + Math.sin(a) * l, 0.06, 0.09, i % 4 ? "#3a3633" : "#6d6761", { step: 0.4 }); } for (let i = 0; i < 6; i++) { const [a, c] = [i, i + 1].map((v) => 1.75 + (v * 2.8) / 6); p.bar(1.25 + Math.cos(a) * 0.4, 2.1 + Math.sin(a) * 0.4, 1.25 + Math.cos(c) * 0.4, 2.1 + Math.sin(c) * 0.4, 0.07, 0.1, "#b9b6ae", { step: 0.5 }); }
  q.box(0.5, 1.86, 0.1, 2.74, 0.07, "#a89a80"); q.box(0.62, 1.74, 0.15, 2.62, 0.082, "#8d8069"); q.door(1.05, 0.8, 0.15, 2.6, WHITE, { pane: "#5a6670", d: 0.1 }); q.box(0.4, 1.95, 0, 0.14, 0.7, "#8f8b84"); q.win(2.68, 0.42, 1.6, 2.66, { cols: 1, d: 0.03 }); q.box(2.4, 2.98, 1.5, 1.6, 0.09, DARK); for (const u of [0.18, 2.16]) { q.box(u - 0.09, u + 0.09, 2.22, 2.5, 0.24, "#33302e", { back: 0.08 }); q.box(u - 0.03, u + 0.03, 2.36, 2.42, 0.1, "#33302e"); }
  // The white pier in front of the door
  block(15.65, 16.25, -0.55, 0.3, 0, 1.9, "#f1f0ec"); block(15.6, 16.3, -0.6, 0.35, 1.9, 1.98, "#8f8b80");
  // The gable to the north
  const g = wall([W, 0], [12.64, 12.34]); g.verge([[-0.5, 7.0], [6.1, 12.17], [12.8, 6.98]], 0.5, WHITE, TILE, { thick: 0.24, under: "#dcdad4" }); for (const u of [2.9, 9.4]) g.box(u - 0.08, u + 0.08, 7.02 + (6.1 - Math.abs(u - 6.1)) * 0.79 - 0.05, 7.02 + (6.1 - Math.abs(u - 6.1)) * 0.79 + 0.12, 0.42, WHITE);
  g.box(11.75, 12.34, 0, 6.8, 0.1, shade(BRICK, 8)); const cut = (u, w, z1) => g.dentils(u - w / 2 - 0.15, u + w / 2 + 0.15, z1 + 0.02, z1 + 0.24, DARK, { step: 0.17, w: 0.13, d: 0.015 }), ledge = (u, w, z) => g.box(u - w / 2 - 0.12, u + w / 2 + 0.12, z - 0.12, z, 0.09, DARK);
  g.win(2.5, 1.1, 4.05, 6.12, { cols: 2, shut: 0.45 }); g.louvre(1.32, 1.93, 4.05, 6.2, LEAF, { slat: "#8e8f8b" }); g.louvre(3.08, 3.68, 4.05, 6.2, LEAF, { slat: "#8e8f8b" }); cut(2.5, 1.1, 6.14); g.win(5.98, 0.82, 4.6, 6.42, { cols: 1, shut: 0.7 }); cut(5.98, 0.82, 6.42); ledge(5.98, 0.82, 4.6); g.win(9.12, 0.84, 4.72, 6.42, { cols: 1, shut: 0.42 }); cut(9.12, 0.84, 6.42); ledge(9.12, 0.84, 4.72);
  g.win(5.95, 0.84, 8.16, 9.58, { cols: 2, arch: 0.08 }); g.hood(5.95, 1.0, 9.6, 0.08, DARK, { thick: 0.2 }); ledge(5.95, 0.84, 8.16); g.win(9.9, 1.75, 0.95, 3.02, { cols: 2, shut: 0.52 }); cut(9.9, 1.75, 3.02);
  // The sides that the photo doesn't show
  const h = wall([-0.18, 12.21], [0, 0]); h.verge([[-0.4, 7.0], [6.1, 12.17], [12.6, 7.0]], 0.35, WHITE, TILE, { thick: 0.24 }); for (const u of [3, 6.1, 9.2]) { h.win(u, 1.0, 4.6, 6.1, { cols: 2 }); h.win(u, 1.0, 1.1, 2.7, { cols: 2 }); } h.win(6.1, 0.9, 8.2, 9.6, { cols: 2 });
  const k = wall([12.75, 16.2], [2.95, 16.2]); for (const u of [2.0, 5.0, 8.0]) k.win(u, 1.6, 4.0, 5.6, { cols: 2 }); const low = wall([9.99, 15.84], [2.98, 15.96]); for (const u of [1.8, 5.0]) low.win(u, 1.6, 0.9, 2.5, { cols: 2 }); const side = wall([12.75, 12.35], [12.75, 16.2]); side.win(0.78, 0.74, 4.46, 5.78, { cols: 1, frame: "#8b8d8c" }); side.box(0.44, 1.12, 3.62, 4.4, 0.03, "#efeeea");
  return {
    id: "w346627649", zero: 90.77, name: "Geiststraße 44", shapeSources: sources(346627649, PHOTO(44)),
    notes: `${HEIGHTS} The front, the porch and the gable to the north follow the photo, where a tree hides some of the middle. The size of the part at the back follows the photo and the state's aerial photo of 2024. The south side and the back are estimated.`, sections: b.out,
  };
}

/** Geiststraße 46: a brick house with bright red corners, and a shop front of pale stone from the middle of the last century. */
export function geiststrasse_46() {
  const b = house(440795.062, 5741478.399, 71.25), { add, gutter, wall } = b;
  const BRICK = "#8a5044", BRIGHT = "#a9503d", DARK = "#64392f", STONE = "#cfc7b7", WHITE = "#f0f0ed", TILE = "#3e4347", W = 15.33, top = [5, 12.25];
  add([[0, 0], [W, 0], [15.1, 10.01], [0.21, 9.76]], 0, 7.95, BRICK); slanted(b, (y) => (0.21 * y) / 9.8, (y) => W - (0.23 * y) / 10, { front: [-0.4, 7.95], back: [10.35, 7.95], top, wall: BRICK, tile: TILE, base: 7.8 }); gutter(-0.2, W + 0.25, -0.45, 7.97, "#a9acad");
  const f = wall([0, 0], [W, 0]);
  /** A window or a blind one under a bright flat arch. */
  const window = (g, u, w, z0, z1, { blind, ...more } = {}) => { if (blind) g.arch(u, w, z0, z1 - 0.08, z1, 0.014, blind); else g.win(u, w, z0, z1, { cols: 1, d: 0.03, ...more }); g.hood(u, w + 0.24, z1 + 0.02, 0.09, BRIGHT, { thick: 0.22, n: more.plain ? 4 : 8 }); g.box(u - w / 2 - 0.22, u + w / 2 + 0.22, z1 + 0.32, z1 + 0.38, 0.08, DARK); };
  const bands = (g, L, plain) => { g.box(0, L, 5.12, 5.28, 0.08, DARK); g.box(0, L, 4.42, 4.5, 0.06, DARK); if (!plain) g.dentils(0, L, 4.3, 4.42, BRIGHT, { step: 0.24, d: 0.05 }); };
  bands(f, W); for (const u of [1.98, 3.76, 5.55, 7.36, 9.16, 10.96, 12.96]) window(f, u, 0.76, 5.4, 6.92); f.box(0, W, 7.7, 7.86, 0.34, "#5b4a45"); for (const [u, s] of [[0, 1], [W, -1]]) f.quoins(u, s, 4.5, 7.7, BRIGHT, { long: 0.55, short: 0.42, high: 0.42 });
  // The shop front: pale stone, a thin canopy and a white board over it
  f.box(-0.02, W + 0.02, 0, 3.66, 0.16, STONE); for (let u = 10.6; u < W; u += 0.62) f.box(u, u + 0.02, 0.2, 1.3, 0.17, "#bdb4a3"); f.box(0, W, 0, 0.14, 0.18, "#6b6a67"); f.shop(1.15, 8.68, 0.56, 3.12, { n: 3, frame: "#8f8d86", d: 0.17, t: 0.05, pane: "#3c484d" }); for (let i = 0; i < 3; i++) f.box(1.22 + i * 2.5, 3.66 + i * 2.5, 2.74, 3.06, 0.205, "#4c6b5d");
  f.box(8.72, 9.78, 0.24, 3.12, 0.17, "#8f8d86"); f.door(9.25, 0.94, 0.26, 3.04, "#77766f", { over: 0.62, pane: "#3c484d", d: 0.19 }); f.bar(9.28, 0.85, 9.5, 1.35, 0.05, 0.27, "#e9e9e6"); f.box(7.6, 9.85, 0.12, 0.26, 0.4, "#d6d1c6"); f.box(7.4, 10.0, 0, 0.12, 0.62, "#c7c1b5");
  f.box(11.12, 14.06, 1.3, 3.12, 0.2, "#b9b1a2"); for (const u of [11.66, 12.6, 13.54]) f.win(u, 0.74, 1.46, 3.0, { cols: 1, d: 0.22, frame: "#e6e4de" }); f.box(11.0, 14.18, 1.24, 1.36, 0.28, "#b9b1a2"); for (const u of [11.8, 13.4]) f.box(u - 0.42, u + 0.42, 0.02, 0.16, 0.2, "#33302e");
  f.box(-0.75, W + 0.5, 3.66, 3.78, 1.05, "#45474a"); f.box(-0.7, W + 0.45, 3.62, 3.67, 0.98, "#c9c5bb"); f.box(0.25, 14.85, 3.84, 4.32, 0.34, WHITE);
  // The gable to the north, where most windows are blind
  const g = wall([W, 0], [15.1, 10.01]), L = g.long, SHADE = shade(BRICK, -16); g.box(0, 0.3, 0, 3.66, 0.05, STONE); g.stones(0.3, L, 0, 0.66, ["#b0a896", "#a29a88", "#bab2a1"], { high: 0.22, long: 0.55 }); bands(g, L); g.dentils(0.3, L, 7.72, 7.86, DARK, { step: 0.28, w: 0.16, d: 0.05 });
  for (const [u, s] of [[0, 1], [L, -1]]) g.quoins(u, s, s > 0 ? 3.7 : 0.7, 7.7, BRIGHT, { long: 0.5, short: 0.38, high: 0.42 });
  for (const u of [1.48, 4.95, 8.55]) { window(g, u, 0.9, 1.25, 3.2, { blind: SHADE }); g.box(u - 0.5, u + 0.5, 1.12, 1.25, 0.09, DARK); } window(g, 1.5, 0.92, 5.3, 6.95, { blind: SHADE }); window(g, 4.97, 0.82, 5.3, 6.92, { shut: 1, shutter: "#e9e8e4" }); window(g, 8.5, 0.84, 5.3, 6.95, { blind: "#8d8078" });
  window(g, 4.97, 0.8, 8.7, 9.95, { cols: 1 }); for (const u of [3.93, 6.05]) { g.box(u - 0.17, u + 0.17, 8.55, 9.72, 0.014, DARK); g.box(u - 0.28, u + 0.28, 9.72, 9.88, 0.05, BRIGHT); } g.box(3.6, 6.4, 8.42, 8.52, 0.08, DARK); for (const u of [4.42, 4.68, 5.26, 5.52]) g.box(u - 0.07, u + 0.07, 10.55, 10.9, 0.016, "#3a2521");
  g.verge([[-0.45, 7.95], [5, 12.27], [10.4, 7.95]], 0.4, WHITE, TILE, { thick: 0.3 }); for (const [a, c] of [[0.35, 5], [9.6, 5]]) { g.bar(a, 7.94, c, 11.62, 0.2, 0.04, BRIGHT, { step: 0.6 }); for (let i = 0; i < 12; i++) { const u = a + ((i + 0.5) * (c - a)) / 12; g.box(u - 0.08, u + 0.08, 7.72 + ((i + 0.5) * 3.68) / 12, 7.86 + ((i + 0.5) * 3.68) / 12, 0.06, BRIGHT); } } g.pipe(0.2, 0, 7.4, "#e2e1dc"); g.pipe(L - 0.35, 0, 7.6, "#75706b");
  const h = wall([0.21, 9.76], [0, 0]); const plain = 1; bands(h, h.long, plain); h.verge([[-0.5, 7.95], [4.75, 12.27], [10.15, 7.95]], 0.3, WHITE, TILE, { thick: 0.3, step: 0.2 }); for (const u of [1.9, 4.9, 7.9]) { window(h, u, 0.85, 5.3, 6.95, { plain }); window(h, u, 0.85, 1.25, 3.2, { plain }); } window(h, 4.9, 0.8, 8.7, 9.95, { plain });
  const k = wall([15.1, 10.01], [0.21, 9.76]); bands(k, k.long, plain); for (const u of [2, 4.8, 7.5, 10.2, 13]) { window(k, u, 0.85, 5.4, 6.92, { cols: 2, plain }); window(k, u, 0.95, 1.2, 3.0, { cols: 2, plain }); }
  // The white garden gate beside the house
  const gate = wall([15.47, -0.1], [16.45, -0.1]); for (const z of [0.25, 1.3]) gate.box(0, 0.98, z, z + 0.08, 0, "#f1f0ec", { back: -0.25 }); for (let i = 0; i < 6; i++) gate.box(0.02 + i * 0.172, 0.1 + i * 0.172, 0.08, 1.55, 0.02, "#f1f0ec", { back: -0.25 });
  return {
    id: "w346627915", zero: 90.77, name: "Geiststraße 46", shapeSources: sources(346627915, PHOTO(46)),
    notes: `${HEIGHTS} The front and the gable to the north follow the photo, where a tree hides the upper windows on the left. The south side and the back are estimated.`, sections: b.out,
  };
}

/** Geiststraße 45: a flat white car workshop whose thin roof reaches far out on a single post, as over the pumps of an old filling station. */
export function geiststrasse_45() {
  const WHITE = "#ecebe6", EDGE = "#43474a", ROOF = "#939da1", UNDER = "#e6e5e0", GLASS = "#4b565d", FRAME = "#8b9195", at = () => house(440821.697, 5741495.949, -15.83);
  // The canopy: a white ceiling, a thin dark edge and a roof that rises a little to its ridge
  const a = at(), RIM = [[-0.05, -0.5], [8.8, -0.5], [8.8, 6.75], [-0.25, 6.75]], M = [2.6, 3.1, 4.7], N = [8.8, 3.1, 4.7], [P, , , Q] = RIM;
  a.add([[0.1, -0.36], [8.8, -0.36], [8.8, 6.6], [-0.08, 6.6]], 3.96, 4.1, UNDER); a.add(RIM, 4.08, 4.25, EDGE);
  for (const face of [[[...P, 4.27], [8.8, -0.5, 4.27], N, M], [[...Q, 4.27], [8.8, 6.75, 4.27], N, M], [[...P, 4.27], [...Q, 4.27], M]]) a.facet(face, 4.24, EDGE, ROOF);
  a.add(a.ring(3.0, 2.9, 0.18, 10), 0, 4.0, WHITE); a.add(a.ring(3.0, 2.9, 0.24, 10), 3.7, 3.84, WHITE); a.add(a.ring(3.0, 2.9, 0.32, 10), 3.84, 3.97, WHITE);
  for (const [x, y, l] of [[0.7, 0.9, 1.5], [1.6, 1.9, 1.5], [4.0, 1.3, 1.5]]) a.block(x, x + l, y, y + 0.09, 3.86, 3.95, "#fafaf7");
  // The office under it, whose front stands at a slant between the canopy and the workshop
  const L = [5.44, 2.97], R = [8.0, 0.1], f = a.wall(L, R); a.add([L, R, [8.9, 0.1], [8.9, 6.0], [8.82, 6.0]], 0, 4.0, WHITE); f.box(0, f.long, 0, 0.25, 0.03, "#8f8d88");
  for (const [u0, u1] of [[0.07, 0.66], [0.93, 1.54], [2.38, 3.03], [3.24, 3.8]]) f.win((u0 + u1) / 2, u1 - u0, 0.7, 2.57, { cols: 1, frame: u1 > 3.5 ? FRAME : "#f6f5f2", t: 0.06, pane: GLASS });
  f.door(1.94, 0.56, 0.02, 2.74, "#33373a", { pane: GLASS, over: 0.5 }); f.box(0.45, 3.82, 2.88, 3.9, 0.03, "#f8f7f4"); f.box(0.53, 1.8, 3.32, 3.42, 0.045, "#4a90bd"); f.box(2.52, 3.75, 3.0, 3.13, 0.045, "#4a90bd"); f.box(-0.64, -0.02, 3.1, 3.93, 0.04, "#2f3a5a", { back: -0.08 });
  for (const u of [0.75, 1.65, 2.55, 3.4]) f.box(u - 0.09, u + 0.09, 3.84, 3.94, 0.3, "#5a5d5f"); const g = a.wall([8.82, 6.0], L); g.win(1.5, 1.2, 1.2, 2.4, { cols: 2 });
  // The workshop, which reaches toward the street's next house
  const c = at(), T = [12.6, 1.5, 4.68], U = [12.7, -8.55, 4.68], V = [8.8, 3.1, 4.7], EAVES = [[7.7, -0.5], [7.8, -8.55], [17.15, -8.55], [14.4, 1.5], [13.1, 6.75], [8.8, 6.75], [8.8, -0.5]], [e0, e1, e2, e3, e4, e5, e6] = EAVES.map((p) => [...p, 4.27]);
  c.add([[8.0, 0.1], [8.1, -8.45], [17.0, -8.45], [12.95, 6.1], [8.8, 6.1], [8.8, 0.1]], 0, 4.1, WHITE); c.add(EAVES, 4.06, 4.25, EDGE); for (const face of [[e0, e1, U, T], [e0, e6, V], [e0, V, T], [e2, e3, T], [e2, T, U], [e3, e4, T], [e4, e5, V], [e4, V, T]]) c.facet(face, 4.24, EDGE, ROOF);
  const w = c.wall([8.0, -0.4], [8.1, -8.45]); w.box(0, 8, 0, 0.12, 0.03, "#8f8d88"); w.box(0.05, 3.95, 0.04, 3.3, 0.03, FRAME); for (let i = 0; i < 5; i++) { const u = 0.12 + i * 0.76; w.box(u, u + 0.7, 0.1, 3.24, 0.05, "#c9cbca"); w.box(u + 0.08, u + 0.62, 1.1, 3.1, 0.066, GLASS, { windows: "glass" }); w.box(u + 0.08, u + 0.62, 0.2, 1.0, 0.062, "#9a6a54"); }
  w.box(0.66, 2.8, 3.34, 4.02, 0.07, "#4c7fb4"); w.box(2.83, 5.15, 3.3, 3.96, 0.07, "#e3ae45"); w.win(4.95, 0.62, 1.2, 3.15, { cols: 1, frame: FRAME }); w.win(6.6, 2.0, 2.4, 3.1, { cols: 3, frame: FRAME }); c.block(13.4, 14.1, -4.4, -3.7, 4.3, 4.85, "#a9adad"); c.block(10.6, 11.3, 2.2, 2.9, 4.4, 4.95, "#c0bdb2");
  const s = c.wall([8.1, -8.45], [17.0, -8.45]); for (const u of [2, 5, 8]) s.win(u, 1.6, 2.2, 3.2, { cols: 2, frame: FRAME }); const e = c.wall([17.0, -8.45], [12.95, 6.1]); for (const u of [2.5, 6, 9.5, 13]) e.win(u, 1.8, 2.2, 3.2, { cols: 2, frame: FRAME });
  const notes = `${HEIGHTS} The photo shows the walls toward the street and the yard, partly behind cars. The outline of the workshop follows the state's model and its aerial photo of 2024, because the outline on the map is only a part of it. The signs are left blank, the folding doors are drawn closed, and the other sides are estimated.`;
  return [{ id: "w346627761", zero: 90.67, name: "Geiststraße 45 (Büro und Vordach)", shapeSources: sources(346627761, PHOTO(45)), notes, sections: a.out }, { id: "w350177312", zero: 90.68, name: "Geiststraße 45", shapeSources: sources(350177312, PHOTO(45)), notes, sections: c.out }];
}
