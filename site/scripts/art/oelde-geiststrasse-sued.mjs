// The houses along Geiststraße south of the old town, from the slate gable of number 19 to the old shop at number 46.
import { HEIGHTS, house, PANE, shade, sources, ZINC } from "./oelde-strassen.mjs";

/** Geiststraße 19: a gable clad in slate, with white shutters and a little porch roof. */
export function geiststrasse_19() {
  const b = house(440928.148, 5741733.389, -120.72), { add, facet, chimney, wall } = b;
  const SLATE = "#41464c", ROW = "#33373c", WHITE = "#ecebe6", LEAF = "#dfdeda", TILE = "#3c3f43", W = 8.49, top = [4.15, 9.4];
  add([[0, 0], [W, 0], [8.4, 9.2], [8.04, 16.24], [0.35, 15.85], [0.05, 9.5]], 0, 3.6, SLATE);
  const r = b.roof({ y0: 0, y1: 16, left: [-0.25, 3.4], right: [8.72, 3.55], top, front: { z: 6.62, y: 2.3 }, wall: SLATE, tile: TILE });
  chimney(5.9, 5, 0.65, 0.65, 7.6, 10.1, "#4a4e54");
  const f = wall([0, 0], [W, 0]), { l, r: rr } = r.ends[0];
  f.box(0, W, 0, 0.36, 0.05, "#4b4b4a"); f.rows(0, W, 0.36, 3.4, 0.27, ROW); for (let z = 3.6; z < 6.4; z += 0.27) f.box(Math.max(0.05, l - (6.62 - z) * 0.8 + 0.2), Math.min(W - 0.05, rr + (6.62 - z) * 0.76 - 0.2), z, z + 0.03, 0.012, ROW);
  // White boards along the edges and, scalloped, under the hip
  f.verge([[-0.25, 3.4], [l, 6.62]], 0.2, WHITE, TILE); f.verge([[rr, 6.62], [8.72, 3.55]], 0.2, WHITE, TILE);
  f.box(l - 0.1, rr + 0.1, 6.5, 6.68, 0.34, "#d9d7cf"); f.under(l + 0.12, rr - 0.12, 6.5, () => 6.52, 1, 0.12, WHITE); for (let i = 0; i < 3; i++) { const w = (rr - l - 0.24) / 3; f.under(l + 0.12 + i * w, l + 0.12 + (i + 1) * w, 6.3, () => 6.52, 1, 0.1, WHITE); f.box(l + 0.12 + (i + 0.25) * w, l + 0.12 + (i + 0.75) * w, 6.24, 6.32, 0.1, WHITE); }
  /** A white window with a crossbar, a ledge over it and shutters beside it. */
  const window = (u, w, z0, z1, leaves) => { f.win(u, w, z0, z1, { cols: 2, rows: 2, bar: 0.34, sur: WHITE, st: 0.13, sd: 0.07, top: 0.14, sill: true }); f.box(u - w / 2 - 0.2, u + w / 2 + 0.2, z1 + 0.14, z1 + 0.2, 0.14, WHITE); for (const [u0, u1] of leaves) f.louvre(u0, u1, z0 - 0.06, z1 + 0.07, LEAF); };
  window(1.52, 1.08, 1.0, 2.66, [[0.2, 0.8], [2.22, 2.78]]); window(6.5, 1.08, 1.0, 2.68, [[5.17, 5.8], [7.23, 7.88]]);
  window(3.35, 0.98, 4.32, 5.86, [[2.1, 2.68], [3.98, 4.6]]); window(5.27, 0.98, 4.32, 5.86, [[5.93, 6.45]]);
  // The door between pilasters, with a slate roof over it
  f.box(3.5, 4.76, 0.3, 2.86, 0.05, WHITE); f.door(4.12, 0.86, 0.3, 2.68, "#33302e", { over: 0.42, d: 0.07, pane: "#6d747a" }); f.box(3.66, 4.58, 2.16, 2.24, 0.1, WHITE);
  for (const u of [3.22, 4.79]) { f.box(u, u + 0.23, 0.3, 2.84, 0.34, WHITE); f.box(u - 0.04, u + 0.27, 2.7, 2.84, 0.4, WHITE); }
  f.box(3.15, 5.1, 0, 0.3, 0.75, "#8f8c86"); f.box(2.9, 5.32, 2.86, 2.95, 0.62, WHITE);
  facet([[2.92, -0.6, 2.95], [5.3, -0.6, 2.95], [4.86, 0, 3.72], [3.32, 0, 3.72]], 2.93, SLATE, "#5b605c"); facet([[2.92, -0.6, 2.95], [3.32, 0, 3.72], [2.92, 0, 2.95]], 2.93, SLATE, "#5b605c"); facet([[5.3, -0.6, 2.95], [4.86, 0, 3.72], [5.3, 0, 2.95]], 2.93, SLATE, "#5b605c");
  // Plain sides and back
  const g = wall([8.04, 16.24], [0.35, 15.85]); for (const u of [1.9, 5.6]) { g.win(u, 1.1, 1.0, 2.5); g.win(u === 1.9 ? 2.9 : 4.7, 0.95, 4.4, 5.7); }
  for (const s of [wall([8.4, 9.2], [8.04, 16.24]), wall([0.35, 15.85], [0.05, 9.5])]) for (const u of [1.6, 4.4]) s.win(u, 1.0, 1.0, 2.4);
  return {
    id: "w346629400", zero: 90.0, name: "Geiststraße 19", shapeSources: sources(346629400, "Geiststraße 19, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front follows the photo. The sides and the back are estimated.`, sections: b.out,
  };
}

/** Geiststraße 25: brown plaster on a base of rough stone, a tall timber gable, and a round bay on the corner under two small gables. */
export function geiststrasse_25() {
  const b = house(440922.844, 5741695.521, 161.13), { add, block, facet, plane, chimney, wall } = b;
  const PLASTER = "#ab8c63", DARK = "#6d5238", STONE = ["#8d8671", "#7c7664", "#9b9179", "#86806f", "#a09a86"], TILE = "#a9513f", WOOD = "#4a322b", CREAM = "#ece5d2", OCHRE = "#b98a34", WHITE = "#e9e6de", SLATE = "#6f7473", SOFFIT = "#cdc7bb";
  // The side toward Geiststraße leans a little, so it has a grid of its own: u along it from the corner, and d out of it
  const t = [0.1839, 0.983], T = (u, d = 0) => [14.39 + t[0] * u + t[1] * d, 1.72 + t[1] * u - t[0] * d], RIDGE = 15.3, X = 10.1, U = 2.3, cross = [X, 4.86], low = [13.93, 0.25];
  add([[-0.05, 0], [11.85, 0], T(0), T(5.66), [5.04, 10.11], [3.85, 10.37], [3.46, 6.93], [-0.15, 7.14]], 0, 7.95, PLASTER, { roofColor: TILE }); add([[X, 0.5], [12.5, 0.5], [12.5, 1.4], T(0.1), T(5.66), [X, 8.28]], 7.9, 10.1, PLASTER);
  // The two big roofs, which meet over the middle of the house, and the lower one on the left
  const steep = (x) => (x < X ? RIDGE - 1.54 * (X - x) : RIDGE - 1.92 * (x - X)), up = ([x]) => steep(x);
  plane([[5.35, 0], [X, 0], [X, 8.7], [5.35, 8.7]], 7.85, up, PLASTER, TILE); plane([[X, 0], [13.9, 0], low, cross], 7.85, up, PLASTER, TILE); plane([cross, [13.5, 7.4], [X, 8.7]], 7.85, up, PLASTER, TILE);
  facet([[...cross, RIDGE], [...T(U), RIDGE], [...T(-1.53), 7.95], [...low, 7.95]], 7.85, PLASTER, TILE); facet([[...cross, RIDGE], [...T(U), RIDGE], [...T(5.6), 10.25], [X, 8.2, 10.25]], 10, PLASTER, TILE);
  const r = b.saddle({ x0: -0.15, x1: 5.45, front: [-0.35, 8.1], back: [7.35, 8.2], top: [3.55, 13.08], wall: PLASTER, tile: TILE }); facet([[5.4, 0.1, 8.67], [5.79, 0.1, 8.67], [8.66, 3.55, 13.08], [5.4, 3.55, 13.08]], 8, PLASTER, TILE); facet([[5.4, 3.55, 13.08], [8.66, 3.55, 13.08], [5.6, 7.2, 8.4], [5.4, 7.2, 8.4]], 8, PLASTER, TILE); chimney(0.35, 4.75, 0.6, 1.4, 12, 14.6, "#5d646a");
  const left = wall([-0.15, 7.14], [-0.05, 0]), L = left.long; left.verge([[0, 8.35], [3.59, 13.08], [7.45, 8.15]], 0.3, WHITE, TILE, { under: SOFFIT });
  const s = b.shed({ at: r.atF, x0: 2.1, x1: 5.5, y: 0.6, foot: 8.6, eaves: 9.95, top: 10.9, wall: WOOD, side: "#5d646a", tile: TILE, out: 0.35 }); for (const u of [0.62, 1.72, 2.8]) s.win(u, 0.82, 9.16, 9.84, { cols: 2, rows: 1, d: 0.03 }); s.box(-0.05, 3.45, 9.02, 9.12, 0.07, WOOD);

  const f = wall([0, 0], [11.85, 0]), g = wall(T(0), T(5.66)), c = wall([11.85, 0], T(0));
  // The base of rough stone, with a pier on each side of the corner
  const stone = (k, u0, u1, z1) => { k.box(u0, u1, 0, z1, 0.03, "#6f6a5c"); k.stones(u0, u1, 0, z1, STONE, { high: 0.3, long: 0.52, d: 0.04 }); };
  stone(f, 0, 1.3, 2.75); stone(f, 3.08, 4.0, 2.75); stone(f, 4.55, 5.6, 2.75); stone(f, 7.42, 9.15, 2.75); stone(f, 1.3, 3.08, 1.4); stone(f, 4.0, 4.55, 1.4); stone(f, 5.6, 7.42, 1.4); stone(f, 9.15, 11.1, 0.62); stone(f, 11.1, 11.85, 2.7); stone(c, 0, 3.06, 0.62); stone(g, 0, 0.4, 2.75); stone(g, 0.4, 2.3, 0.62); stone(g, 2.6, 4.95, 0); g.stones(2.6, 5.0, 2.95, 3.62, STONE, { d: 0.02 });
  f.box(9.15, 11.1, 1.28, 1.38, 0.07, DARK); c.box(0, 3.06, 1.28, 1.38, 0.07, DARK); g.box(0.4, 2.2, 1.28, 1.38, 0.06, DARK);
  /** A white window with a crossbar and small panes over it, set into a dark frame. */
  const window = (k, u, w, z0, z1, { cols = 2, bar = 0.34, small = 3 } = {}) => {
    const cut = z1 - (z1 - z0) * bar; k.box(u - w / 2 - 0.07, u + w / 2 + 0.07, z0 - 0.02, z1 + 0.07, 0.012, DARK); k.win(u, w, z0, z1, { cols, bar, sill: true, sillColor: WHITE, d: 0.03 });
    for (let i = 1; i < small; i++) k.box(u - w / 2 + (i * w) / small - 0.015, u - w / 2 + (i * w) / small + 0.015, cut, z1 - 0.05, 0.065, WHITE); k.box(u - w / 2 + 0.05, u + w / 2 - 0.05, (cut + z1) / 2 - 0.015, (cut + z1) / 2 + 0.015, 0.065, WHITE);
  };
  /** The same with a white diamond in each pane over the crossbar. */
  const diamonds = (k, u, w, z0, z1, cols) => {
    const cut = z1 - (z1 - z0) * 0.34, m = (cut + z1) / 2, h = (z1 - cut) / 2 - 0.07; k.box(u - w / 2 - 0.07, u + w / 2 + 0.07, z0 - 0.02, z1 + 0.07, 0.055, DARK); k.win(u, w, z0, z1, { cols, bar: 0.34, sill: true, sillColor: WHITE, d: 0.075 });
    for (let i = 0; i < cols; i++) { const v = u - w / 2 + ((i + 0.5) * w) / cols, q = Math.min(0.24, w / cols / 2 - 0.08); for (const [a, e] of [[-q, 0], [0, q]]) for (const d of [1, -1]) k.bar(v + a, m + (a ? 0 : d * h), v + e, m + (e ? 0 : d * h), 0.035, 0.112, WHITE, { step: 0.5 }); }
  };
  diamonds(f, 2.18, 1.65, 1.5, 3.6, 3); diamonds(f, 4.27, 0.42, 1.5, 3.6, 1); diamonds(f, 6.5, 1.65, 1.5, 3.6, 3); diamonds(f, 10.2, 0.92, 1.5, 3.6, 2); diamonds(c, 1.54, 1.62, 1.5, 3.62, 3);
  for (const u of [1.0, 2.98, 5.42, 7.38, 9.32]) window(f, u, 0.98, 5.4, 7.2);
  f.box(-0.05, 11.1, 5.16, 5.32, 0.09, DARK); f.box(0, 5.4, 7.7, 7.95, 0.14, DARK); f.pipe(-0.02, 0.1, 7.9, "#5a5550"); f.pipe(10.85, 4.2, 7.7, "#5a5550");

  // The timber gable: a row of white points, a row of diamonds, and windows between cream panels
  const l = (z) => 6.12 + (z - 8.1) / 1.62, rr = (z) => 2 * X - l(z);
  f.shape([[l(8.1), 8.1], [X, 14.72], [rr(8.1), 8.1]].map(([u, z]) => [Math.min(u, 11.85), u > 11.85 ? steep(11.85) - 0.5 : z]), 8.0, 0.02, CREAM); f.box(l(8.05), 11.8, 7.95, 8.12, 0.08, WOOD);
  const row = (z0, z1, color) => f.lean(l(z0) + 0.1, l(z1), z0, z0 + 0.1, z1, 0.03, color); row(8.12, 8.92, OCHRE); f.box(l(8.92), 11.8, 8.12, 8.92, 0.03, OCHRE); row(10.86, 11.62, OCHRE); f.box(l(11.62), rr(11.62), 10.86, 11.62, 0.03, OCHRE);
  // White points and diamonds: ochre triangles stand before a white strip, so the edges are straight
  f.box(6.75, 10.95, 8.2, 8.88, 0.04, WHITE); for (const u of [6.7, 7.55, 8.4, 9.24, 10.08, 10.93]) f.triangle(u - 0.42, u + 0.42, 8.2, 8.86, 0.05, OCHRE);
  f.box(8.36, 11.66, 10.94, 11.24, 0.04, WHITE); for (const u of [8.33, 9.17, 10.02, 10.86, 11.7]) f.triangle(u - 0.42, u + 0.42, 10.94, 11.25, 0.05, OCHRE); for (const u of [8.75, 9.6, 10.44, 11.28]) f.triangle(u - 0.4, u + 0.4, 11.24, 11.56, 0.045, WHITE);
  for (const u of [8.9, 9.75, 10.6]) window(f, u, 0.62, 9.08, 10.24, { cols: 1, small: 3, bar: 0.42 }); for (const u of [9.67, 10.53]) window(f, u, 0.62, 11.8, 12.95, { cols: 1, small: 3, bar: 0.42 });
  f.timber({
    posts: [[6.74, 8.12, 9.0], [7.55, 8.12, 10.45], [8.4, 8.12, 10.45], [9.32, 8.12, 10.45, 0.13], [10.18, 8.12, 10.45, 0.13], [11.05, 8.12, 10.45], [8.32, 10.86, 11.7, 0.13], [9.17, 10.86, 13.1], [10.03, 10.86, 11.7, 0.13], [10.1, 11.7, 14.3, 0.13], [10.88, 10.86, 11.7, 0.13], [11.02, 11.7, 13.1]],
    rails: [[8.98, l(8.9), 11.8, 0.15], [10.42, l(10.4), 11.7, 0.13], [10.76, l(10.75), 11.75, 0.2], [11.7, l(11.65), rr(11.65), 0.13], [13.08, l(13), rr(13), 0.14]],
    braces: [[l(8.1) + 0.05, 8.1, l(13.9), 13.9, 0.2], [rr(10.9) - 0.05, 10.9, rr(13.9), 13.9, 0.2], [l(9.0) + 0.3, 9.0, 7.5, 10.4, 0.12]],
  }, WOOD, { d: 0.055 });
  f.box(l(10.6), 11.6, 10.52, 10.64, 0.1, OCHRE);
  // The roof reaches far over the gable, a little farther near the top
  f.verge([[5.35, 7.98], [7.5, steep(7.5)]], 0.42, WHITE, TILE, { thick: 0.26, step: 0.15, under: SOFFIT }); f.verge([[7.5, steep(7.5)], [X, RIDGE], [12.3, steep(12.3)]], 0.62, WHITE, TILE, { thick: 0.26, step: 0.15, under: SOFFIT }); f.box(7.32, 7.62, steep(7.5) - 0.62, steep(7.5) - 0.2, 0.6, WHITE); f.box(5.42, 5.85, 7.72, 8.02, 0.42, WHITE);
  for (const [k, at] of [[f, X], [g, U]]) k.box(at - 0.02, at + 0.02, 15.2, 16.2, 0.5, "#4a4d50", { back: 0.44 });

  // The round bay, with six windows
  const M = [12.23, 2.32], R = 2.54, spot = (deg, more = 0) => [M[0] + (R + more) * Math.cos((deg * Math.PI) / 180), M[1] + (R + more) * Math.sin((deg * Math.PI) / 180)], arc = (more, a = -114, e = 18, n = 14) => Array.from({ length: n + 1 }, (_, i) => spot(a + ((e - a) * i) / n, more)), inner = [[13.6, 2.6], [11.6, 0.6]];
  add([...arc(0), ...inner], 4.2, 7.75, PLASTER); add([...arc(0.07), ...inner], 5.1, 5.27, DARK); add([...arc(-0.35, -110, 14), ...inner], 4.05, 4.22, DARK);
  add([[10.4, -0.45], [14.34, -0.45], T(2.42, 0.38), T(2.42), [13.5, 2.2], [11.5, 0.2], [10.4, 0]], 7.72, 7.97, "#574a3f", { roofColor: TILE });
  for (const at of [-112, -91.5, -69.5, -38, -17, 4]) { const k = wall(spot(at - 8.5), spot(at + 8.5)), w = k.long; k.box(-0.05, w + 0.05, 5.28, 7.32, 0.035, DARK); k.win(w / 2, w - 0.06, 5.36, 7.2, { cols: 1, bar: 0.34, d: 0.05, sill: true, sillColor: WHITE }); for (const v of [-0.12, 0.12]) k.box(w / 2 + v - 0.013, w / 2 + v + 0.013, 6.6, 7.14, 0.085, WHITE); k.box(0.08, w - 0.08, 6.85, 6.88, 0.085, WHITE); }

  // Two small gables over the bay: timber on the left, slate on the right
  const small = wall([10.4, -0.05], [14.0, -0.05]), side = wall(T(-1.35, 0.05), T(2.43, 0.05));
  small.shape([[0, 7.95], [1.78, 11.0], [3.56, 7.95]], 7.9, 0.03, CREAM); small.timber({ posts: [0.62, 1.05, 1.48, 1.9, 2.33, 2.76].map((u) => [u, 7.95, 7.95 + (u < 1.78 ? u : 3.56 - u) * 1.71 - 0.05, 0.13]), rails: [[8.0, 0.05, 3.5, 0.14]], braces: [[0.05, 7.98, 1.74, 10.9, 0.18], [1.82, 10.9, 3.5, 7.98, 0.18]] }, WOOD, { d: 0.06 });
  small.verge([[-0.07, 7.93], [1.78, 11.2], [3.58, 7.95]], 0.42, WHITE, TILE, { thick: 0.24, step: 0.15, under: SOFFIT }); facet([[10.33, -0.05, 7.93], [12.18, -0.05, 11.2], [12.18, 1.2, 11.2], [10.33, 0.1, 7.93]], 7.85, CREAM, TILE);
  side.shape([[0, 7.95], [1.75, 11.25], [3.78, 7.95]], 7.9, 0.03, SLATE); side.rows(0.6, 3.1, 7.95, 9.0, 0.22, shade(SLATE, -22), { d: 0.04 }); side.rows(1.1, 2.4, 9.0, 10.1, 0.22, shade(SLATE, -22), { d: 0.04 });
  side.verge([[-0.17, 7.95], [1.75, 11.6], [3.85, 7.9]], 0.34, WHITE, TILE, { thick: 0.24, step: 0.15, under: "#8a857c" }); facet([[...T(0.4, 0.05), 11.6], [...T(2.5, 0.05), 7.9], [...T(2.5, -0.4), 7.9], [...T(0.4, -0.6), 11.6]], 7.85, SLATE, TILE);

  // The gable toward Geiststraße, clad in slate, over the stairs with their tall window
  g.shape([[0.35, 11.4], [U, 14.9], [5.35, 10.35]], 10.3, 0.06, SLATE); g.rows(0.75, 4.9, 10.35, 11.3, 0.22, shade(SLATE, -22), { d: 0.072 }); g.rows(1.3, 3.8, 12.4, 13.4, 0.22, shade(SLATE, -22), { d: 0.072 }); g.box(0.9, 5.66, 10.2, 10.34, 0.12, DARK); for (const u of [1.85, 2.72]) window(g, u, 0.72, 11.42, 12.4, { cols: 1, bar: 0.42 }), g.win(u, 0.68, 11.44, 12.38, { cols: 1, bar: 0.4, d: 0.085 });
  g.verge([[0.4, steep(12)], [U, RIDGE]], 0.45, WHITE, TILE, { thick: 0.26, step: 0.15, under: SOFFIT }); g.verge([[U, RIDGE], [5.75, 10.1]], 0.5, WHITE, TILE, { thick: 0.26, step: 0.15, under: SOFFIT }); g.box(5.3, 5.8, 9.85, 10.2, 0.5, WHITE);
  g.arch(3.86, 1.36, 3.7, 8.55, 9.0, 0.02, DARK, { n: 6 }); g.arch(3.8, 1.12, 3.76, 8.45, 8.86, 0.035, "#dad8d2", { n: 6 }); for (const [z0, z1] of [[3.84, 4.5], [4.6, 6.2], [6.3, 6.86], [6.96, 7.95], [8.05, 8.5]]) for (const [u0, u1] of [[3.32, 3.92], [3.99, 4.28]]) g.box(u0, u1, z0, z1, 0.06, "#4c565e", { windows: "glass" });
  for (let i = 0; i < 6; i++) { const w = 0.3 * Math.sqrt(1 - ((i - 2.5) / 3.2) ** 2); g.box(1.98 - w, 1.98 + w, 8.2 + i * 0.18, 8.38 + i * 0.18, 0.03, "#3e4248", { windows: "glass" }); } g.box(1.05, 1.98, 1.4, 3.6, 0.02, DARK); g.pipe(1.32, 4.2, 7.7, "#5a5550"); g.pipe(5.6, 2.9, 10, "#5a5550");
  // The porch of the stairs
  g.box(2.15, 5.66, 2.74, 2.9, 1.5, "#b5b0a4", { back: 0 }); g.box(2.3, 2.5, 0, 2.74, 1.35, "#b9b5ab", { back: 0 }); g.box(5.45, 5.6, 0, 2.74, 1.35, "#b9b5ab", { back: 0 }); g.box(2.6, 5.4, 0, 2.7, 0.02, "#5b5145"); g.door(3.95, 1.1, 0.15, 2.4, "#4a3d33", { pane: "#59636b", d: 0.05 }); g.box(3.1, 4.8, 0, 0.15, 1.1, "#9a968c", { back: 0 });

  const back = wall(T(5.66), [5.04, 10.11]), rear = wall([13.7, 8.7], [5.35, 8.7]); rear.win(3.6, 1.0, 10.9, 12.3, { bar: 0.34 }); for (const u of [2.2, 5.2, 8.4]) for (const z of [1.5, 5.4]) back.win(u, 1.0, z, z + 1.7, { bar: 0.34 }); for (const u of [2, 5]) for (const z of [1.6, 5.4]) left.win(u, 0.9, z, z + 1.6, { bar: 0.34 }); left.win(L / 2, 0.9, 9.2, 10.4, { bar: 0.34 });
  return {
    id: "w346628163", zero: 90.23, name: "Geiststraße 25", shapeSources: sources(346628163, "Geiststraße 25, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The sides toward Estinghauserhof and Geiststraße follow the photo. A tree hides part of the slate gable. The left end and the back are estimated.`, sections: b.out,
  };
}

/** What Simmeriss 1 and Geiststraße 28 share: two plastered houses of one size, with the same windows, bands and cornice under one long black roof. */
const twins = (b, PLASTER) => {
  const TRIM = "#dcd8ce", STONE = "#8f8981", DARK = "#4d4039", SHUTTER = "#cbab88", PANEL = "#e8e5de";
  /** A window in its frame. `shut` lowers the shutter by that share. */
  const window = (f, u, w, z0, z1, { wide = w + 0.36, shut = 0, sill = true } = {}) => {
    f.box(u - wide / 2, u + wide / 2, z0 - 0.02, z1 + 0.2, 0.045, TRIM); f.box(u - wide / 2 + 0.08, u + wide / 2 - 0.08, z0, z1 + 0.1, 0.057, shade(TRIM, -14)); f.win(u, w, z0, z1, { cols: 2, bar: 0.3, d: 0.075, shut, shutter: SHUTTER }); if (sill) f.box(u - wide / 2 - 0.08, u + wide / 2 + 0.08, z0 - 0.13, z0 - 0.02, 0.14, TRIM);
  };
  /** The roof over an upper window, on two consoles. `peak` puts a flat triangle on it. */
  const roof = (f, u, z, wide = 1.9, peak = 0) => {
    for (const v of [-1, 1]) f.box(u + v * (wide / 2 - 0.2) - 0.09, u + v * (wide / 2 - 0.2) + 0.09, z - 0.36, z, 0.17, shade(TRIM, -10)); f.box(u - wide / 2, u + wide / 2, z, z + 0.09, 0.24, TRIM); f.box(u - wide / 2 - 0.06, u + wide / 2 + 0.06, z + 0.09, z + 0.17, 0.3, TRIM);
    if (peak) { f.triangle(u - wide / 2 - 0.02, u + wide / 2 + 0.02, z + 0.17, z + 0.17 + peak, 0.26, TRIM); f.triangle(u - wide / 2 + 0.32, u + wide / 2 - 0.32, z + 0.2, z + peak - 0.02, 0.275, shade(TRIM, -22)); }
  };
  /** A flat panel with a raised ornament in it, under a window. */
  const panel = (f, u, w, z0, z1, plain) => {
    f.box(u - w / 2, u + w / 2, z0, z1, 0.04, TRIM); if (plain) { f.box(u - w / 2 + 0.07, u + w / 2 - 0.07, z0 + 0.06, z1 - 0.06, 0.055, PANEL); return; }
    f.box(u - w / 2 + 0.07, u + w / 2 - 0.07, z0 + 0.06, z1 - 0.06, 0.052, shade(PLASTER, -26)); const m = (z0 + z1) / 2; f.disc(u, m, 0.15, 0.085, TRIM, 8); for (const v of [-1, 1]) { f.disc(u + v * 0.33, m, 0.09, 0.075, TRIM, 6); f.box(Math.min(u + v * 0.12, u + v * 0.27), Math.max(u + v * 0.12, u + v * 0.27), m - 0.03, m + 0.03, 0.07, TRIM); }
  };
  /** Base, bands, the small openings under the roof, and the cornice with its teeth. */
  const bands = (f, u0, u1, pairs, { frieze = 8.87, teeth = 9.42 } = {}) => {
    f.box(u0, u1, 0, 0.45, 0.06, STONE); f.box(u0, u1, 0.45, 0.52, 0.08, shade(STONE, 14)); f.box(u0, u1, 4.42, 4.54, 0.07, TRIM); f.box(u0, u1, 4.54, 4.64, 0.13, TRIM); f.box(u0, u1, frieze, frieze + 0.1, 0.06, TRIM);
    for (const u of pairs) f.box(u - 0.2, u + 0.2, frieze + 0.13, frieze + 0.47, 0.03, DARK);
    f.dentils(u0, u1, teeth, teeth + 0.2, TRIM, { step: 0.28, w: 0.15, d: 0.12 }); f.box(u0, u1, teeth + 0.2, teeth + 0.32, 0.2, TRIM); f.box(u0 - 0.02, u1 + 0.02, teeth + 0.32, teeth + 0.5, 0.32, TRIM); f.box(u0 - 0.03, u1 + 0.03, teeth + 0.5, teeth + 0.63, 0.44, ZINC);
  };
  return { TRIM, STONE, DARK, SHUTTER, PANEL, window, roof, panel, bands };
};

/** Simmeriss 1: the orange house on the corner of Geiststraße, with a balcony over its door. */
export function simmeriss_1() {
  const b = house(440873.016, 5741651.693, 80.0), { add, block, facet, chimney, wall } = b;
  const PLASTER = "#dcac84", ROOF = "#4b4c50", WOOD = "#4b352c", RAIL = "#5b5d60", { TRIM, STONE, window, roof, panel, bands } = twins(b, PLASTER);
  add([[0, 0], [12.55, 0], [12.37, 12.78], [0, 12.75]], 0, 9.95, PLASTER, { roofColor: ROOF });
  b.saddle({ x0: 0, x1: 12.95, front: [-0.45, 10.08], back: [13.2, 10.08], top: [6.4, 14.72], hipR: { z: 10.08, x: 7.9 }, wall: TRIM, tile: ROOF, tileHip: "#46474b" }); chimney(5.4, 6.4, 0.9, 0.9, 13.5, 16.9, "#54585d", "#3f4246");
  add([[0.18, 12.7], [3.87, 12.75], [3.86, 15.2], [0.21, 15.18]], 0, 8.2, PLASTER); facet([[0, 15.45, 8.2], [4.1, 15.45, 8.2], [4.1, 12.7, 10.25], [0, 12.7, 10.25]], 8.05, PLASTER, ROOF);

  const f = wall([0, 0], [12.55, 0]), s = wall([12.55, 0], [12.37, 12.78]);
  bands(f, 0, 12.55, [1.05, 1.68, 3.08, 3.72, 5.55, 6.2, 8.08, 8.72, 10.18, 10.84]); f.quoins(12.55, -1, 0.52, 9.3, TRIM, { long: 0.46, short: 0.3 });
  f.box(0.45, 4.15, 1.2, 3.7, 0.03, TRIM); window(f, 1.42, 1.15, 1.35, 3.45, { shut: 0.35 }); window(f, 3.2, 1.15, 1.35, 3.45); window(f, 8.32, 1.0, 1.35, 3.45); window(f, 10.5, 1.0, 1.35, 3.45);
  for (const u of [2.3, 8.32, 10.5]) { f.box(u - 0.14, u + 0.14, 3.5, 3.95, 0.12, TRIM); f.disc(u, 3.72, 0.13, 0.17, shade(TRIM, -12), 8); }
  for (const u of [1.25, 3.35, 8.3, 10.48]) { window(f, u, 1.0, 5.5, 7.6); roof(f, u, 8.12); panel(f, u, 1.3, 4.78, 5.34); }
  // The door, with the balcony on four consoles over it
  f.box(4.92, 6.78, 0, 3.62, 0.05, TRIM); f.box(4.92, 5.12, 0.5, 3.62, 0.09, TRIM); f.box(6.58, 6.78, 0.5, 3.62, 0.09, TRIM); f.box(4.82, 6.88, 3.62, 3.76, 0.16, TRIM); f.door(5.85, 1.4, 0.45, 2.8, WOOD, { pane: PANE, d: 0.075, leaves: 2 }); f.box(5.15, 6.55, 2.86, 3.45, 0.075, WOOD); f.box(5.22, 6.48, 2.93, 3.38, 0.09, PANE, { windows: "glass" }); f.disc(5.85, 4.0, 0.24, 0.12, shade(TRIM, -16), 8); f.triangle(5.5, 6.2, 4.05, 4.36, 0.1, TRIM);
  for (const [z, d] of [[0.15, 1.2], [0.3, 0.85], [0.45, 0.5]]) f.box(5.0, 6.7, 0, z, d, "#9b978f");
  for (const u of [4.62, 6.98]) { f.box(u - 0.14, u + 0.14, 4.2, 4.42, 0.95, TRIM); f.box(u - 0.14, u + 0.14, 3.98, 4.2, 0.6, TRIM); f.box(u - 0.14, u + 0.14, 3.76, 3.98, 0.28, TRIM); }
  f.box(4.36, 7.24, 4.42, 4.6, 1.22, TRIM); f.box(4.42, 7.18, 4.6, 5.38, 1.12, shade(TRIM, -8), { back: 0.96 }); for (const u of [4.42, 7.02]) f.box(u, u + 0.16, 4.6, 5.38, 0.98, shade(TRIM, -8)); f.box(4.36, 7.24, 5.38, 5.52, 1.18, TRIM, { back: 0.9 }); for (const u of [4.36, 7.0]) f.box(u, u + 0.24, 5.38, 5.52, 0.92, TRIM);
  for (const [u0, u1] of [[4.68, 5.4], [5.5, 6.1], [6.2, 6.92]]) { f.box(u0, u1, 4.72, 5.26, 1.14, shade(PLASTER, -26), { back: 1.1 }); f.disc((u0 + u1) / 2, 4.99, 0.19, 1.17, TRIM, 8); }
  for (const u of [4.42, 5.4, 6.1, 6.92]) f.box(u, u + 0.12, 4.6, 5.38, 1.16, TRIM, { back: 1.1 });
  window(f, 5.85, 1.1, 5.0, 7.6, { sill: false }); roof(f, 5.85, 8.1, 2.1, 0.42);

  const e = s.long; bands(s, 0, e, [2.8, 3.45, 6.05, 6.72, 9.6, 10.25]); s.quoins(0, 1, 0.52, 9.3, TRIM, { long: 0.46, short: 0.3 }); s.quoins(e, -1, 0.52, 9.3, TRIM, { long: 0.46, short: 0.3 });
  for (const u of [3.15, 9.95]) { window(s, u, 1.05, 1.42, 3.5, { wide: 1.5 }); s.box(u - 0.14, u + 0.14, 3.56, 4.0, 0.12, TRIM); window(s, u, 1.05, 5.5, 7.7, { shut: 0.96 }); roof(s, u, 8.2); }
  s.box(5.4, 7.45, 0.45, 3.8, 0.05, TRIM); s.box(5.4, 5.62, 0.5, 3.8, 0.09, TRIM); s.box(7.23, 7.45, 0.5, 3.8, 0.09, TRIM); s.door(6.42, 1.3, 0.62, 2.9, WOOD, { pane: PANE, d: 0.075 }); s.box(5.8, 7.05, 2.98, 3.55, 0.075, PANE, { windows: "glass" }); s.box(5.3, 7.55, 3.8, 3.92, 0.2, TRIM); for (const u of [5.5, 7.35]) s.box(u - 0.12, u + 0.12, 3.92, 4.42, 0.22, TRIM); s.box(5.7, 7.15, 3.95, 4.4, 0.04, TRIM); s.disc(6.42, 4.17, 0.17, 0.09, shade(TRIM, -16), 8);
  for (let i = 0; i < 4; i++) s.box(5.65, 7.2, 0, 0.155 * (i + 1), 1.75 - 0.32 * i, "#9b978f"); for (const u of [5.6, 7.22]) { s.box(u, u + 0.04, 0, 1.0, 1.75, RAIL, { back: 1.71 }); s.box(u, u + 0.04, 0.6, 1.55, 0.5, RAIL, { back: 0.46 }); for (let i = 0; i < 4; i++) add([s.at(u, 0.4 + 0.34 * i), s.at(u + 0.04, 0.4 + 0.34 * i), s.at(u + 0.04, 0.74 + 0.34 * i), s.at(u, 0.74 + 0.34 * i)], 1.34 - 0.17 * i, 1.55 - 0.17 * i, RAIL, { roof: "slope", rise: 0.17, toward: [1, 0] }); }
  window(s, 6.42, 1.25, 5.15, 7.75, { wide: 1.7 }); roof(s, 6.42, 8.05, 2.1, 0.45); s.pipe(e - 0.08, 0.1, 9.8, "#8d9092");

  const back = wall([12.37, 12.78], [3.87, 12.75]), rear = wall([3.86, 15.2], [0.21, 15.18]); for (const u of [1.6, 4.2, 6.8]) for (const z of [1.4, 5.5]) back.win(u, 1.0, z, z + 1.9, { bar: 0.3 }); for (const z of [1.4, 5.3]) rear.win(1.8, 0.9, z, z + 1.5, { bar: 0.3 });
  return {
    id: "w346628032", zero: 90.67, name: "Simmeriss 1", shapeSources: sources(346628032, "Geiststraße 28 + Simmeriss 1, 1, Oelde, Landkreis Warendorf.jpg", "Geiststraße 28 + Simmeriss 1, 2, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} Both street sides follow the photos. Bushes and parked cars hide parts of the base. The ornaments are simplified, and the back is estimated.`, sections: b.out,
  };
}

/** Geiststraße 28: the yellow half of the same pair, with six windows in a row on each floor. */
export function geiststrasse_28() {
  const b = house(440870.475, 5741637.262, 80.01), { add, facet, chimney, wall } = b;
  const PLASTER = "#e6d59f", ROOF = "#4b4c50", { TRIM, window, roof, panel, bands } = twins(b, PLASTER);
  add([[0, 0], [14.65, 0], [14.79, 12.72], [0.01, 12.68]], 0, 9.95, PLASTER, { roofColor: ROOF });
  b.saddle({ x0: -0.4, x1: 14.68, front: [-0.45, 10.08], back: [13.1, 10.08], top: [6.35, 14.7], hipL: { z: 10.08, x: 4.6 }, wall: TRIM, tile: ROOF, tileHip: "#46474b" }); chimney(12.5, 6.4, 0.85, 0.85, 13.5, 16.3, "#54585d", "#3f4246"); chimney(3.4, 6, 0.55, 0.55, 12, 15.6, "#54585d", "#3f4246");
  add([[12.98, 12.6], [14.79, 12.6], [14.82, 15.07], [14.13, 15.09], [14.15, 14.14], [12.99, 14.12]], 0, 8.7, PLASTER, { roofColor: ROOF });

  const f = wall([0, 0], [14.65, 0]), AT = [0.98, 2.62, 5.35, 7.7, 10.8, 12.9];
  bands(f, 0, 14.25, [0.75, 1.32, 2.3, 2.9, 5.03, 5.65, 7.38, 8.0, 10.5, 11.12, 12.6, 13.2]); f.quoins(0, 1, 0.52, 9.3, TRIM, { long: 0.36, short: 0.24 }); f.quoins(14.2, -1, 0.52, 9.3, TRIM, { long: 0.46, short: 0.3 }); f.pipe(14.42, 0.1, 9.8, "#8d9092");
  AT.forEach((u, i) => { window(f, u, 0.95, 1.18, 3.3, { wide: 1.26, shut: [0, 0, 0.96, 0, 0.4, 0][i] }); f.box(u - 0.13, u + 0.13, 3.36, 3.78, 0.12, TRIM); window(f, u, 0.95, 5.2, 7.4, { wide: 1.26, shut: [0, 0.3, 0, 0, 0, 0.96][i] }); roof(f, u, 8.02, 1.62); panel(f, u, 1.26, 4.68, 5.05, true); });

  const l = wall([0.01, 12.68], [0, 0]), back = wall([12.98, 12.7], [0.01, 12.68]); bands(l, 0, l.long, [3.0, 3.6, 9.0, 9.6]); for (const u of [3.3, 9.3]) { window(l, u, 0.95, 1.18, 3.3); window(l, u, 0.95, 5.2, 7.4); } for (const u of [1.6, 4.5, 7.4, 10.4]) for (const z of [1.3, 5.3]) back.win(u, 1.0, z, z + 1.9, { bar: 0.3 });
  return {
    id: "w346628085", zero: 90.7, name: "Geiststraße 28", shapeSources: sources(346628085, "Geiststraße 28 + Simmeriss 1, 1, Oelde, Landkreis Warendorf.jpg", "Geiststraße 28 + Simmeriss 1, 2, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front follows the photos, which show it at an angle. The left end and the back are estimated.`, sections: b.out,
  };
}

/** Geiststraße 36: a blue inn between white pillars, with a curved gable in the middle, two pointed dormers, and a hall behind it. */
export function geiststrasse_36() {
  const b = house(440841.057, 5741579.457, 61.43), { add, block, facet, plane, chimney, wall } = b;
  const BLUE = "#98abc9", TRIM = "#ebe7dd", TILE = "#6a6361", BROWN = "#97877a", GREEN = "#85908c", FLAT = "#7d8580", SLATE = "#54565b", SILL = "#4c525f", DARK = "#3b3d42", W = 26.68, L = 7.1;
  // The front house, the terrace beside it, and what stands behind
  add([[L, 0], [W, 0], [W, 5.4], [L, 5.4]], 0, 7.2, BLUE); for (const [x0, x1, y, z] of [[L - 0.12, 13.98, -0.35, 7.3], [13.98, 20.22, 0.05, 7.71], [20.22, W + 0.1, -0.35, 7.3]]) b.saddle({ x0, x1, front: [y, z], back: [5.45, 10.0], top: [3.9, 11.6], wall: BROWN, tile: TILE }); add([[L, 4.6], [W, 4.6], [W, 5.45], [L, 5.45]], 7.1, 9.9, BROWN); b.gutter(L - 0.1, 13.9, -0.35, 7.32, DARK); b.gutter(20.3, W + 0.1, -0.35, 7.32, DARK);
  add([[0, 0], [L, 0], [L, 7.9], [0, 7.6]], 0, 4.35, BLUE, { roofColor: "#a6b0ae" }); add([[0.9, 7.7], [4.6, 7.9], [2.9, 13.9], [0, 12.9], [0, 9]], 0, 4.1, "#b3b2ab", { roofColor: "#a9b2b4" });
  add([[4.6, 8.3], [15.8, 6.7], [16.7, 10.3], [16.4, 13.3], [14.5, 20.5], [1.9, 16.5]], 0, 6.9, "#b3b2ab", { roofColor: FLAT }); block(14.6, 17.9, 5.4, 8, 0, 6.6, "#b3b2ab", { roofColor: FLAT }); chimney(10.4, 11.4, 0.7, 0.7, 6.9, 7.7, "#c9c9c4");
  const R = [21.8, 5.4, 11], S = [21.3, 9.6, 11], e = 8.5, tail = [[17.8, 5.4], [W, 5.4], [26.5, 13.5], [23.5, 18.9], [16.5, 16.8]]; add(tail, 0, e, BROWN);
  facet([[17.8, 5.4, e], R, S, [16.5, 16.8, e]], e - 0.1, BROWN, GREEN); facet([R, [W, 5.4, e], S], e - 0.1, BROWN, GREEN); facet([[W, 5.4, e], [26.5, 13.5, e], S], e - 0.1, BROWN, GREEN); facet([[26.5, 13.5, e], [23.5, 18.9, e], S], e - 0.1, BROWN, GREEN); facet([[23.5, 18.9, e], [16.5, 16.8, e], S], e - 0.1, BROWN, GREEN);
  chimney(25.6, 6.3, 0.9, 1.5, 8.6, 12.6, "#75594d", "#5a4a44"); block(23.2, 25.4, 7.6, 9.6, 9, 12.0, "#4a4c50"); chimney(18.9, 15.3, 0.7, 0.7, 8.6, 10.0, "#c9c9c4");
  // The hall, with its ridge along the long side
  const o = [7.64, 20.85], v = [0.957, 0.29], up = ([x, y]) => 10.2 - 0.62 * Math.abs((x - o[0]) * v[0] + (y - o[1]) * v[1]), hall = [[1.26, 18.92], [14.03, 22.79], [8.24, 41.87], [6.16, 45.2], [-5.45, 41.34]], end = [0.95, 43.25];
  add(hall, 0, 5.95, "#a89a8b"); plane([[1.26, 18.92], o, end, [-5.45, 41.34]], 5.9, up, "#a89a8b", "#8a8480"); plane([o, [14.03, 22.79], [8.24, 41.87], [6.16, 45.2], end], 5.9, up, "#a89a8b", "#8a8480");

  const f = wall([0, 0], [W, 0]), g = wall([W, 0], [W, 5.45]);
  g.box(0.02, 5.45, 0, 7.25, 0.02, BROWN); g.shape([[-0.2, 7.3], [3.9, 11.4], [5.45, 9.9]], 7.2, 0.02, BROWN);
  /** A pillar of white stones. */
  const pillar = (k, u0, u1, z1) => { k.box(u0, u1, 0, z1, 0.1, TRIM); for (let z = 0.62; z < z1 - 0.2; z += 0.52) k.box(u0 - 0.004, u1 + 0.004, z, z + 0.035, 0.108, shade(TRIM, -58)); };
  for (const [u0, u1] of [[L, 7.85], [13.1, 13.9], [20.3, 21.0], [25.95, W]]) pillar(f, u0, u1, 7.0); f.box(0.3, 1.1, 0, 4.2, 0.13, TRIM);
  f.box(L - 0.05, W, 6.98, 7.12, 0.17, TRIM); f.box(L - 0.05, W, 7.12, 7.26, 0.27, TRIM); f.box(13.95, 20.25, 7.26, 7.3, 0.3, DARK); f.box(0, W, 0, 0.32, 0.03, shade(BLUE, -22));
  for (const [u0, u1] of [[7.85, 13.1], [21.0, 25.95]]) { f.box(u0, u1, 3.48, 3.56, 0.05, TRIM); f.box(u0, u1, 3.56, 3.68, 0.1, "#8b8e90"); }
  const window = (u, w, z0, z1, { side = 0.2, top = 0.24, shut = 0, d = 0.05, cols = 2 } = {}) => { f.box(u - w / 2 - side, u + w / 2 + side, z0 - 0.06, z1 + top, d, TRIM); f.win(u, w, z0, z1, { cols, bar: 0.3, d: d + 0.012, shut, shutter: "#c4c4c1" }); f.box(u - w / 2 - side - 0.04, u + w / 2 + side + 0.04, z0 - 0.18, z0 - 0.05, d + 0.08, SILL); };
  for (const u of [9.02, 10.5, 12.0, 15.3, 17.4, 19.45, 22.0, 23.45, 24.95]) window(u, 0.82, 4.52, 6.2); for (const u of [9.65, 11.95]) window(u, 1.1, 0.62, 2.72); for (const u of [17.55, 19.25]) window(u, 0.95, 0.62, 2.7, { shut: 0.97 }); for (const u of [22.0, 23.45, 24.95]) window(u, 0.95, 0.62, 2.75, { shut: 0.97 });
  for (const u of [3.1, 5.9]) window(u, 1.3, 0.95, 2.35, { side: 0.16, top: 0.18, cols: 3 }); f.box(0, L, 4.2, 4.4, 0.08, TRIM);
  // The door, the empty sign over it, and the lanterns
  f.box(14.75, 16.6, 0, 2.78, 0.06, TRIM); f.box(14.95, 16.4, 0.1, 2.62, 0.07, "#b9aa94"); f.door(15.95, 0.95, 0.12, 2.5, "#4d3b30", { pane: PANE, d: 0.085 }); f.box(14.7, 16.65, 0, 0.12, 0.5, "#a19c92");
  f.box(14.6, 20.0, 3.22, 3.86, 0.1, "#77736b"); f.box(14.68, 19.92, 3.29, 3.79, 0.115, "#35363a"); for (const u of [14.6, 20.0]) f.disc(u, 3.54, 0.3, 0.11, "#35363a", 10);
  for (const u of [13.5, 20.65, 26.3]) { f.box(u - 0.02, u + 0.02, 2.36, 2.42, 0.42, DARK); f.box(u - 0.11, u + 0.11, 2.45, 2.85, 0.43, "#d9d6c4", { back: 0.21, windows: "lit" }); f.box(u - 0.15, u + 0.15, 2.85, 2.93, 0.47, DARK, { back: 0.17 }); f.box(u - 0.06, u + 0.06, 2.93, 3.08, 0.38, DARK, { back: 0.26 }); f.box(u - 0.13, u + 0.13, 2.39, 2.45, 0.45, DARK, { back: 0.19 }); }
  // The terrace with its rail of glass
  for (const [k, u0, u1] of [[f, 0.1, L], [wall([0, 7.6], [0, 0]), 0, 7.5]]) { for (let u = u0; u < u1 - 0.3; u += 1.17) k.box(u, Math.min(u + 1.11, u1), 4.42, 5.2, -0.06, "#b9cdd3", { back: -0.1, windows: "glass" }); k.box(u0, u1, 5.2, 5.25, -0.04, "#9ba0a3", { back: -0.12 }); }

  // The curved gable in the middle
  const M = 17.1, curve = [[13.9, 7.2], [14.0, 8.0], [14.35, 8.7], [14.9, 9.15], [15.4, 9.3], [15.55, 9.8], [15.95, 10.22], [16.5, 10.45], [M, 10.52]], spots = [...curve, ...curve.slice(0, -1).reverse().map(([u, z]) => [2 * M - u, z])];
  f.gable(spots, 7.0, BLUE, TRIM, { d: 0.06, thick: 0.13, back: -0.3 }); window(17.05, 0.95, 8.22, 9.7, { side: 0.14, top: 0.18, d: 0.095 });
  for (let i = 0; i < 8; i++) { const w = 0.33 * Math.sqrt(1 - ((i - 3.5) / 4.4) ** 2); f.box(18.45 - w, 18.45 + w, 7.95 + i * 0.16, 8.11 + i * 0.16, 0.11, i % 2 ? "#b5764f" : "#c08560"); }
  facet([[14.0, 0.05, 7.6], [M, 0.05, 10.3], [M, 2.62, 10.3]], 7.2, BLUE, TILE); facet([[M, 0.05, 10.3], [2 * M - 14.0, 0.05, 7.6], [M, 2.62, 10.3]], 7.2, BLUE, TILE);
  // The dormers: a window in front, a white triangle of glass at each side, and a pointed roof of slate
  for (const u of [10.2, 23.7]) {
    const y = 0.8, a = 0.72, z = 9.4; block(u - a, u + a, y, y + 2, 8, z, SLATE); const k = wall([u - a, y], [u + a, y]); k.win(a, 0.9, 8.36, 9.3, { cols: 2, bar: 0.35, d: 0.03, sill: true, sillColor: TRIM });
    for (const [p, q, near] of [[[u + a, y], [u + a, y + 2], 1], [[u - a, y + 2], [u - a, y], 0]]) { const s = wall(p, q), w = s.long, at = (d) => (near ? d : w - d); s.box(Math.min(at(0.18), at(1.3)), Math.max(at(0.18), at(1.3)), 8.2, 9.36, 0.015, TRIM); s.box(Math.min(at(0.27), at(1.2)), Math.max(at(0.27), at(1.2)), 8.2, 9.28, 0.03, "#aeb9c0", { windows: "glass" }); }
    const c = [u, y + 0.95], ring = (h, zz) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([x, yy]) => [c[0] + x, c[1] + yy, zz]), slope = (h0, z0, h1, z1) => { const p = ring(h0, z0), q = ring(h1, z1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; facet(h1 ? [p[i], p[j], q[j], q[i]] : [p[i], p[j], [...c, z1]], z0 - 0.06, SLATE, SLATE); } };
    slope(1.15, z, 0.72, z + 0.3); block(c[0] - 0.72, c[0] + 0.72, c[1] - 0.72, c[1] + 0.72, z, z + 0.28, SLATE); slope(0.72, z + 0.3, 0.38, z + 0.75); block(c[0] - 0.38, c[0] + 0.38, c[1] - 0.38, c[1] + 0.38, z + 0.28, z + 0.74, SLATE); slope(0.38, z + 0.75, 0, z + 1.45);
    add(b.ring(...c, 0.09, 6), z + 1.32, z + 1.6, DARK, { roof: "pointed", rise: 0.18 }); add(b.ring(...c, 0.03, 5), z + 1.55, z + 1.8, DARK);
  }

  const long = wall([-5.45, 41.34], [1.26, 18.92]); for (let u = 3; u < 22; u += 4) long.win(u, 1.8, 2.2, 3.9, { cols: 3 });
  return {
    id: "w346627675", zero: 90.68, name: "Geiststraße 36", shapeSources: sources(346627675, "Geiststraße 36, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front follows the photo. A tree hides part of the curved gable and the left dormer. The houses behind it follow the city's aerial photo of 2024, and their heights are estimated.`, sections: b.out,
  };
}
