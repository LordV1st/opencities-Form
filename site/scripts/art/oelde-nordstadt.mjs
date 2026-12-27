// Houses in the north and south of the town: Kleygarten, Grüner Weg, Lindenstraße, Schmale Gasse and Zum Mühlenteich.
import { chance, HEIGHTS, house, shade, sources } from "./oelde-strassen.mjs";

/** The curve of a gable or a console: the spots of a line, cut into steps that are small enough to look smooth. */
const smooth = (spots, n = 3) => spots.flatMap(([u, z], i) => (i + 1 === spots.length ? [[u, z]] : Array.from({ length: n }, (_, k) => { const t = k / n, [p, q, r, s] = [spots[Math.max(0, i - 1)], spots[i], spots[i + 1], spots[Math.min(spots.length - 1, i + 2)]]; return [0, 1].map((a) => 0.5 * (2 * q[a] + (r[a] - p[a]) * t + (2 * p[a] - 5 * q[a] + 4 * r[a] - s[a]) * t * t + (3 * q[a] - p[a] - 3 * r[a] + s[a]) * t * t * t)); })));
/** Small blocks along a sloping edge. */
const beads = (f, u0, z0, u1, z1, color, { step = 0.3, size = 0.09, d = 0.1 } = {}) => { const n = Math.max(1, Math.round(Math.hypot(u1 - u0, z1 - z0) / step)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, u = u0 + (u1 - u0) * t, z = z0 + (z1 - z0) * t; f.box(u - size / 2, u + size / 2, z - size / 2, z + size / 2, d, color); } };

/** The edge of a steep roof that reaches far over a gable: tiles, a board at the front and a dark ceiling under it. */
const eaves = (f, spots, out, board, tile, ceiling, thick) => { const [[u0, z0], [u1, z1]] = spots, t = 0.12 / (z1 - z0), low = z0 < z1 ? [[u0 - (u1 - u0) * t, z0 - 0.12], spots[1]] : [spots[0], [u1 + (u0 - u1) * t, z1 - 0.12]]; f.verge(spots, out, board, tile, { thick, step: 0.12, under: tile }); f.verge(low.map(([u, z]) => [u, z - 0.16]), out - 0.09, ceiling, ceiling, { thick: 0.12, step: 0.24, under: ceiling }); };

const KLEY = { WHITE: "#eceae5", TRIM: "#c5c4c0", TILE: "#ad5840", STONE: "#a59c8c", SLATE: "#4a4e54", DARK: "#4b4d50", PIPE: "#47494b" };

/** Kleygarten 10: the southern half of a villa from the time of Art Nouveau, with a slate gable, an oriel under it and a white gable on its side. */
export function kleygarten_10() {
  const b = house(440829.551, 5742222.869, -89.97), { add, block, facet, chimney, wall, pane, roof } = b;
  const { WHITE, TRIM, TILE, STONE, SLATE, DARK, PIPE } = KLEY, LIGHT = "#d3d4d2", BRICK = "#a8583f", W = 8.36;
  const ring = [[0, 0], [8.36, 0], [8.35, 3.08], [10.39, 3.13], [10.41, 12.36], [4.4, 12.35], [4.39, 14.49], [0.01, 14.47]];
  add(ring, 0, 7.92, WHITE);
  // The roof behind the slate gable, with a break near the ridge, and the hipped roof of the wing beside it
  const top = 14.98, kink = 13.87, T = [TILE, TILE], gable = [[0, 7.95], [1.25, 10.6], [2.55, kink], [5.52, kink], [7.42, 10.4], [8.75, 7.65]];
  facet([[0, 0, 7.95], [0, 12.6, 7.95], [2.55, 8.3, kink], [2.55, 0, kink]], 7.8, ...T);
  facet([[2.55, -1, kink], [4.1, 0, top], [4.1, 7.7, top], [2.55, 8.3, kink]], 13.72, ...T); facet([[5.52, -1, kink], [4.1, 0, top], [4.1, 7.6, top], [5.52, 6.8, kink]], 13.72, ...T);
  facet([[2.55, -1, kink], [5.52, -1, kink], [4.1, 0, top]], 13.72, ...T);
  facet([[7.42, 0, 10.4], [5.52, 0, kink], [5.52, 6.8, kink], [7.42, 4.45, 10.4]], 7.8, ...T); facet([[8.75, 0, 7.65], [7.42, 0, 10.4], [7.42, 4.45, 10.4], [8.75, 2.78, 7.65]], 7.55, ...T);
  facet([[10.75, 2.78, 7.95], [6, 7.7, 15.2], [4.3, 7.7, 15.2], [4.1, 7.55, 14.95], [5.52, 6.8, kink], [7.42, 4.45, 10.4], [8.75, 2.78, 7.95]], 7.75, ...T);
  // The slope to the south leaves room for the white gable
  facet([[10.42, 3.12, 8.45], [10.42, 12.35, 8.45], [6, 7.7, 15.2]], 7.75, ...T); facet([[10.75, 2.78, 7.95], [10.75, 5.55, 7.95], [10.42, 5.55, 8.45], [10.42, 3.12, 8.45]], 7.75, ...T); facet([[10.75, 10.25, 7.95], [10.75, 12.7, 7.95], [10.42, 12.35, 8.45], [10.42, 10.25, 8.45]], 7.75, ...T);
  facet([[10.75, 12.7, 7.95], [0, 12.7, 7.95], [4.2, 7.7, 15.2], [6, 7.7, 15.2]], 7.75, ...T);
  // Toward number 12 the two roofs are joined by a third one across them
  facet([[0, 2, 7.95], [2.55, 6.05, 14], [0, 6.05, 14]], 7.8, ...T); facet([[0, 6.05, 14], [2.55, 6.05, 14], [0, 12.6, 7.95]], 7.8, ...T);
  roof({ y0: 9.5, y1: 14.8, left: [0, 7.95], right: [4.7, 7.95], top: [2.2, 12.1], back: { z: 8, y: 12.3 }, wall: TILE, tile: TILE });
  chimney(4.1, 4.4, 0.85, 1.45, 14.2, 15.8, BRICK, "#7d8a80");
  // Gutters
  for (const [x0, x1, y0, y1] of [[8.68, 8.82, -0.6, 2.8], [8.7, 10.82, 2.7, 2.84], [10.68, 10.82, 2.7, 5.4], [10.68, 10.82, 10.4, 12.75]]) block(x0, x1, y0, y1, 7.78, 7.94, PIPE);
  block(8.36, 8.76, -0.05, 2.78, 7.62, 7.72, "#6a6c6d"); block(8.36, 10.75, 2.78, 3.13, 7.68, 7.76, "#6a6c6d"); for (const [y0, y1] of [[2.78, 5.4], [10.4, 12.7]]) block(10.41, 10.75, y0, y1, 7.68, 7.76, "#6a6c6d");
  // The front: slates over the first floor, with a flared foot
  const f = wall([0, 0], [W, 0]);
  f.box(0, W, 0, 1.02, 0.04, STONE); f.box(0.02, 4.75, 8.05, 8.34, 0.06, SLATE); f.box(0.02, 4.75, 8.34, 8.62, 0.1, shade(SLATE, 14)); for (let u = 0.12; u < 4.7; u += 0.24) f.box(u, u + 0.11, 8.36, 8.6, 0.115, shade(SLATE, -10));
  f.shape(gable.map(([u, z]) => [u, z - 0.1]), 8.05, 0.02, SLATE); { const up = (z, [p, q]) => p[0] + ((z - p[1]) * (q[0] - p[0])) / (q[1] - p[1]); for (let z = 8.9; z < 13.7; z += 0.3) f.box(up(z, z < 10.6 ? gable : gable.slice(1)) + 0.1, up(z, z < 10.4 ? gable.slice(4) : gable.slice(3)) - 0.1, z, z + 0.03, 0.034, shade(SLATE, -14)); }
  // Wide eaves over the gable, on purlins. The upper part reaches out farther than the lower one
  for (const [spots, out, thick] of [[[[-0.02, 7.9], [1.25, 10.6]], 0.7, 0.5], [[[1.2, 10.5], [2.55, kink]], 1, 0.56], [[[5.52, kink], [7.46, 10.33]], 1, 0.46], [[[7.42, 10.4], [8.76, 7.62]], 0.7, 0.5]]) eaves(f, spots, out, LIGHT, TILE, DARK, thick);
  f.box(2.55, 5.52, 13.62, 13.9, 1.0, LIGHT, { back: 0.92 }); f.box(2.6, 5.45, 13.66, 13.76, 0.92, DARK); f.box(2.6, 5.45, 13.7, 13.76, 1.015, TRIM, { back: 0.98 }); beads(f, 2.7, 13.7, 5.4, 13.7, "#aeb0ae", { d: 1.03, step: 0.26, size: 0.08 });
  for (const [u, z, out] of [[1.62, 10.75, 0.98], [0.36, 8.2, 0.68], [6.9, 10.6, 0.98], [8.2, 8.0, 0.68]]) f.box(u - 0.12, u + 0.12, z, z + 0.24, out, LIGHT);
  f.win(4.0, 0.92, 12.02, 13.12, { cols: 2, rows: 3, d: 0.05, sur: WHITE, st: 0.06, sd: 0.08 });
  f.win(2.8, 1.46, 9.06, 10.66, { cols: 2, d: 0.05, frame: WHITE, sur: WHITE, st: 0.08, sd: 0.09, t: 0.1 }); f.box(2.0, 3.6, 10.72, 10.8, 0.16, WHITE); f.box(2.02, 3.58, 9.26, 9.3, 0.16, WHITE); f.box(2.02, 3.58, 9.4, 9.44, 0.16, WHITE);
  // First floor: two windows with a chequered field between them
  for (const u of [1.18, 3.24]) { f.win(u, 0.96, 6.02, 7.88, { cols: 2, bar: 0.3, sur: TRIM, st: 0.05, sd: 0.05, shut: u < 2 ? 1 : 0.9, sill: true, sillColor: TRIM }); f.box(u - 0.6, u + 0.6, 7.88, 8.02, 0.1, TRIM); }
  f.box(1.74, 2.68, 6.05, 8.0, 0.014, "#b9bab8"); for (let r = 0; r < 8; r++) for (let i = r % 2; i < 5; i += 2) f.box(1.74 + i * 0.188, 1.74 + (i + 1) * 0.188, 6.05 + r * 0.244, 6.05 + (r + 1) * 0.244, 0.03, WHITE);
  // Ground floor: a wide window in a frame of sandstone with an arch over it, and two narrow ones
  const SAND = ["#aba392", "#b5ac9b", "#a39a89", "#bab2a2"]; f.stones(0.75, 1.2, 1.7, 4.3, SAND, { high: 0.42, long: 0.45 }); f.stones(3.36, 3.8, 1.7, 4.3, SAND, { high: 0.42, long: 0.45 }); f.stones(0.75, 3.85, 4.3, 4.95, SAND, { high: 0.65, long: 1.3 });
  for (let i = 0; i < 13; i++) { const [p, q] = [i, i + 1].map((k) => 0.95 + (k * 2.7) / 13), up = (u) => 5.42 - 0.35 * ((u - 2.3) / 1.35) ** 2; f.lean(p + 0.01, q - 0.01, 4.96, up(p), up(q), 0.05 + 0.02 * (i % 2), SAND[i % 4]); }
  f.win(2.28, 2.14, 1.85, 4.28, { cols: 3, bar: 0.28, d: 0.02, shut: 0.72 }); f.box(1.1, 3.46, 1.7, 1.85, 0.12, TRIM);
  for (const u of [5.55, 6.7]) { f.win(u, 0.62, 2.02, 3.98, { cols: 2, bar: 0.3, sur: TRIM, st: 0.1, sd: 0.05, shut: 0.42 }); f.box(u - 0.45, u + 0.45, 4.08, 4.22, 0.12, TRIM); } f.box(4.95, 7.3, 1.84, 2.0, 0.14, TRIM); f.box(5.1, 7.15, 1.72, 1.84, 0.08, TRIM);
  // The oriel, on a curved console, with a gable of its own
  const o = [4.78, 7.3], deep = 0.7; for (let i = 0; i < 7; i++) { const t = i / 7, out = 0.12 + (deep - 0.12) * t ** 1.6; block(o[0] + 0.42 * (1 - t) ** 1.5, o[1], -out, 0, 4.2 + 0.9 * t, 4.2 + 0.9 * (t + 1 / 7), i % 2 ? "#b3b2ae" : "#bab9b5"); }
  block(o[0] - 0.12, o[1] + 0.12, -deep - 0.12, 0, 5.08, 5.24, TRIM); block(o[0] - 0.2, o[1] + 0.2, -deep - 0.2, 0, 5.24, 5.32, "#8d8d8b"); block(...o, -deep, 0, 5.32, 8.3, WHITE);
  block(o[0] - 0.1, o[1] + 0.1, -deep - 0.1, 0, 8.3, 8.46, WHITE); block(o[0] - 0.2, o[1] + 0.18, -deep - 0.2, 0, 8.46, 8.6, TRIM); block(o[0] - 0.24, o[1] + 0.22, -deep - 0.24, 0, 8.6, 8.65, "#6d6f70");
  const g = wall([o[0], -deep], [o[1], -deep]), side = wall([o[1], -deep], [o[1], 0]), left = wall([o[0], 0], [o[0], -deep]), curve = smooth([[-0.12, 8.65], [0.1, 8.84], [0.32, 9.35], [0.62, 9.85], [0.98, 10.35], [1.22, 10.86], [1.48, 10.35], [1.76, 9.85], [2.12, 9.2], [2.55, 8.65]], 2);
  g.shape(curve, 8.62, 0.02, "#5b5e60", { back: -0.7 }); g.shape(curve.map(([u, z]) => [u + (1.22 - u) * 0.05, z - 0.09]), 8.63, 0.05, WHITE);
  for (let i = 0; i < 9; i++) { const u = 0.28 + i * 0.235, z = curve.reduce((h, [p, q], k) => (k && curve[k - 1][0] <= u && p > u ? curve[k - 1][1] + ((u - curve[k - 1][0]) * (q - curve[k - 1][1])) / (p - curve[k - 1][0]) : h), 8.7) - 0.28; if (Math.abs(u - 1.22) > 0.3) g.box(u - 0.02, u + 0.02, 8.68, z, 0.064, TRIM); }
  g.box(1.02, 1.42, 9.35, 10.05, 0.07, TRIM); g.disc(1.22, 9.4, 0.14, 0.085, "#adaca8"); g.box(0.98, 1.46, 10.0, 10.1, 0.09, "#b5b4b0"); g.box(1.12, 1.32, 10.12, 10.42, 0.07, TRIM);
  g.dentils(0.4, 2.1, 8.02, 8.22, TRIM, { step: 0.15, w: 0.09, d: 0.03 }); g.dentils(-0.05, 2.6, 5.1, 5.2, WHITE, { step: 0.16, w: 0.08, d: 0.14 }); side.dentils(0, 0.7, 5.1, 5.2, WHITE, { step: 0.16, w: 0.08, d: 0.14 });
  for (const u of [0.63, 1.2, 1.77]) { g.win(u, 0.42, 5.9, 7.72, { cols: 1, bar: 0.32, t: 0.05, d: 0.012 }); g.box(u - 0.28, u + 0.28, 7.66, 7.9, 0.08, TRIM); for (const s of [-1, 1]) g.box(u + s * 0.23 - 0.05, u + s * 0.23 + 0.05, 7.5, 7.66, 0.07, TRIM); g.box(u - 0.2, u + 0.2, 5.42, 5.76, 0.03, "#dcdad5"); g.box(u - 0.05, u + 0.05, 5.46, 5.72, 0.045, TRIM); g.box(u - 0.2, u + 0.2, 5.76, 5.8, 0.045, TRIM); }
  for (const u of [0.18, 2.3]) for (const [w, h] of [[0.05, 0.22], [0.1, 0.13], [0.15, 0.05]]) g.box(u - w, u + w, 7.45 - h, 7.45 + h, 0.03 + w / 20, "#bfbebb");
  side.win(0.5, 0.26, 5.9, 7.75, { cols: 1, bar: 0.36, t: 0.04 }); side.box(0.36, 0.64, 5.4, 5.78, 0.03, TRIM); for (const [w, h] of [[0.05, 0.22], [0.1, 0.13], [0.15, 0.05]]) side.box(0.18 - w, 0.18 + w, 7.45 - h, 7.45 + h, 0.03 + w / 20, "#bfbebb"); left.box(0.1, 0.6, 5.5, 5.8, 0.03, TRIM);
  f.pipe(0.12, 0, 7.8, PIPE, 0.14);
  // The dormer on the slope to the south, clad in slate
  block(7.1, 7.98, 0.75, 2.75, 8.7, 10.72, "#5d6064"); block(6.95, 8.18, 0.5, 2.95, 10.72, 10.84, "#55504c"); const d = wall([7.98, 0.75], [7.98, 2.75]); d.box(0, 2, 9.02, 10.72, 0.02, "#54443d"); for (const u of [0.52, 1.48]) d.win(u, 0.78, 9.12, 10.6, { cols: 1, d: 0.035, t: 0.07 }); d.box(0.05, 1.95, 9.12, 9.3, 0.12, "#7c6659");
  const right = (x) => 13.87 - ((x - 5.52) * 3.47) / 1.9, south = ([x]) => 7.95 + (10.75 - x) * 1.526, west = ([, y]) => 7.95 + (y - 2.78) * 1.4736;
  pane(6.2, 6.55, 1.25, 1.8, ([x]) => right(x)); pane(7.6, 8.05, 6.5, 7.05, south); pane(8.3, 9.0, 4.0, 4.5, west); add(b.ring(9.55, 4.95, 0.13, 8), 9, 10.95, "#8d9091"); add(b.ring(9.55, 4.95, 0.19, 8), 10.95, 11.02, "#55504c");
  // The wall between the front and the wing, and the wing's own front
  const s = wall([W, 0], [8.35, 3.08]), w = wall([8.35, 3.08], [10.39, 3.13]); s.box(0, 3.08, 0, 1.0, 0.04, STONE); w.box(0, 2.04, 0, 1.0, 0.04, STONE); w.win(1.0, 0.8, 1.9, 3.7, { cols: 2, bar: 0.3, sur: TRIM, st: 0.1, sd: 0.05, sill: true }); w.win(1.0, 0.8, 5.6, 7.2, { cols: 2, bar: 0.3 });
  // The gable to the south, with three windows over each other in one frame
  const p = wall([10.39, 3.13], [10.41, 12.36]), M = 4.72; p.box(0, 9.23, 0, 1.0, 0.04, STONE); p.box(2.35, 7.15, 0, 1.02, 0.14, STONE); p.box(2.35, 7.15, 1.02, 7.95, 0.12, WHITE);
  p.shape([[2.35, 8.7], [3.35, 11.5], [6.1, 11.5], [7.15, 8.7]], 7.95, 0.12, WHITE); p.box(2.35, 7.15, 7.9, 8.72, 0.12, WHITE);
  p.verge([[2.24, 8.5], [3.36, 11.62]], 0.4, LIGHT, TILE, { thick: 0.62, under: LIGHT }); p.verge([[6.08, 11.62], [7.36, 8.5]], 0.4, LIGHT, TILE, { thick: 0.56, under: LIGHT }); p.box(3.3, 6.14, 11.36, 11.64, 0.4, LIGHT);
  beads(p, 2.36, 8.55, 3.4, 11.4, "#aeb0ae", { d: 0.42, step: 0.26, size: 0.08 }); beads(p, 6.04, 11.4, 7.24, 8.55, "#aeb0ae", { d: 0.42, step: 0.26, size: 0.08 }); beads(p, 3.5, 11.5, 5.95, 11.5, "#aeb0ae", { d: 0.42, step: 0.26, size: 0.08 });
  { const y = 3.13, up = 12.35; facet([[10.8, y + 3.32, 11.64], [10.8, y + 6.12, 11.64], [9.4, y + M, up]], 11.5, ...T); facet([[10.8, y + 3.32, 11.64], [9.4, y + M, up], [7.85, y + M, up], [8.32, y + 3.32, 11.64]], 11.4, ...T); facet([[10.8, y + 6.12, 11.64], [9.4, y + M, up], [7.85, y + M, up], [8.32, y + 6.12, 11.64]], 11.4, ...T); facet([[10.45, y + 2.24, 8.5], [10.45, y + 3.36, 11.64], [8.32, y + 3.36, 11.64], [10.38, y + 2.24, 8.5]], 7.9, ...T); facet([[10.45, y + 7.36, 8.5], [10.45, y + 6.08, 11.64], [8.32, y + 6.08, 11.64], [10.38, y + 7.36, 8.5]], 7.9, ...T); }
  for (const u of [M - 0.9, M, M + 0.9]) {
    p.win(u, 0.62, 9.18, 10.7, { cols: 1, bar: 0.38, d: 0.135, t: 0.07 }); for (const [z0, z1] of [[10.14, 10.62], [7.18, 7.76]]) for (const k of [-0.09, 0.09]) p.box(u + k - 0.015, u + k + 0.015, z0, z1, 0.18, "#f1f1ed"); p.box(u - 0.33, u + 0.33, 9.4, 9.44, 0.2, WHITE);
    p.box(u - 0.35, u + 0.35, 8.14, 8.84, 0.135, "#b4b3af"); p.win(u - 0.04, 0.62, 5.88, 7.86, { cols: 1, bar: 0.36, d: 0.135, t: 0.07 }); p.box(u - 0.39, u + 0.31, 5.28, 5.56, 0.135, "#b4b3af");
  }
  p.box(3.42, 6.08, 8.98, 9.1, 0.24, TRIM); p.box(3.34, 6.0, 5.68, 5.82, 0.24, TRIM); p.box(2.3, 6.9, 4.98, 5.1, 0.34, TRIM); p.box(2.35, 6.85, 4.86, 4.98, 0.22, TRIM); for (const u of [2.5, 3.32, 4.15, 5.0, 5.88, 6.7]) { p.box(u - 0.16, u + 0.16, 4.72, 4.86, 0.3, TRIM); p.box(u - 0.12, u + 0.12, 4.6, 4.72, 0.22, TRIM); }
  p.win(3.25, 1.75, 1.95, 4.0, { cols: 3, bar: 0.3, d: 0.14, sur: TRIM, st: 0.14, sd: 0.17, sill: true }); p.win(6.76, 0.56, 1.95, 3.9, { cols: 1, d: 0.14, bar: 0.3, sur: TRIM, st: 0.13, sd: 0.17, shut: 0.45 }); p.box(6.3, 7.24, 4.06, 4.2, 0.26, TRIM);
  p.box(2.55, 3.5, 0.15, 0.62, 0.155, "#46515b"); for (let u = 2.65; u < 3.5; u += 0.17) p.box(u, u + 0.03, 0.15, 0.62, 0.17, "#77756f"); p.pipe(0.12, 0, 7.8, PIPE, 0.14); p.pipe(8.75, 0, 7.8, PIPE, 0.14);
  // Plain back
  const e = wall([10.41, 12.36], [4.4, 12.35]), h = wall([4.39, 14.49], [0.01, 14.47]); for (const z of [1.9, 5.7]) { for (const u of [1.5, 4.3]) e.win(u, 1.1, z, z + 1.8, { cols: 2, bar: 0.3 }); h.win(2.2, 1.5, z, z + 1.8, { cols: 3, bar: 0.3 }); }
  return {
    id: "w348380715", zero: 94.27, name: "Kleygarten 10", shapeSources: sources(348380715, "Kleygarten 10, 1, Oelde, Landkreis Warendorf.jpg", "Kleygarten 12, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front and the south side follow the photos, the ground floor partly behind bushes. The back and the joining roof toward number 12 are estimated from the model and the state's aerial photo.`, sections: b.out,
  };
}

/** Kleygarten 12: the northern half, plastered white, with a curved gable beside the main one, a round bay under it and a low wing with a little parapet. */
export function kleygarten_12() {
  const b = house(440829.532, 5742231.201, -89.94), { add, block, facet, chimney, wall, pane, plane } = b;
  const { WHITE, TRIM, TILE, STONE, PIPE } = KLEY, T = [TILE, TILE], EDGE = "#8b8f93", W = 8.36, BROWN = "#6b5d57";
  add([[-2.02, 3.15], [0, 3.12], [0, 0], [8.33, 0], [8.35, 14.48], [3.97, 14.48], [3.94, 12.37], [-2.02, 12.34]], 0, 8.0, WHITE);
  // The main roof, steep below and flatter above, and the one across it toward number 10
  const top = 14.05, kink = 11.42, foot = 8.2;
  facet([[-0.36, 0, foot], [-0.36, 14.5, foot], [1.18, 14.5, kink], [1.18, 0, kink]], 8.01, ...T); facet([[1.18, 0, kink], [1.18, 14.5, kink], [4.12, 14.5, top], [4.12, 0, top]], 8.01, ...T);
  facet([[7.05, 0, kink], [4.12, 0, top], [4.12, 14.5, top], [7.05, 14.5, kink]], 8.01, ...T); facet([[W, 0, 8], [7.05, 0, kink], [7.05, 14.5, kink], [W, 14.5, 8]], 8.01, ...T);
  facet([[W, 2, 7.95], [W, 6.05, 14], [4.2, 6.05, 14], [7.05, 4.3, kink]], 7.8, ...T); facet([[W, 6.05, 14], [W, 12.6, 7.95], [7.05, 8.86, kink], [4.2, 6.05, 14]], 7.8, ...T);
  chimney(3.72, 8.05, 0.7, 1.4, 13.2, 14.95, "#a8583f", "#6a6f6a");
  // The wing: a steep roof around a flat one
  facet([[-2.38, 2.78, 8.3], [0.3, 2.78, 8.3], [0.3, 3.55, 10.55], [-1.62, 3.55, 10.55]], 8, ...T); facet([[-2.38, 2.78, 8.3], [-1.62, 3.55, 10.55], [-1.62, 6.6, 10.55], [-2.38, 6.6, 8.3]], 8, ...T); facet([[-2.38, 9.92, 8.3], [-1.62, 9.92, 10.55], [-1.62, 11.95, 10.55], [-2.38, 12.7, 8.3]], 8, ...T); facet([[-2.38, 12.7, 8.3], [-1.62, 11.95, 10.55], [0.3, 11.95, 10.55], [0.3, 12.7, 8.3]], 8, ...T);
  block(-1.62, 1, 3.55, 11.95, 8.3, 10.5, TILE); block(-1.72, 1, 3.45, 12.05, 10.5, 10.76, BROWN, { roofColor: "#8d8b88" });
  for (const [x0, x1, y0, y1] of [[-2.46, -0.36, 2.7, 2.84], [-2.46, -2.32, 2.7, 6.5], [-2.46, -2.32, 10.02, 12.78]]) block(x0, x1, y0, y1, 8.14, 8.3, PIPE);
  block(-2.34, 0, 2.82, 3.15, 8, 8.12, "#b9b8b4"); for (const [y0, y1] of [[2.82, 6.5], [10.02, 12.66]]) block(-2.34, -2.02, y0, y1, 8, 8.12, "#b9b8b4"); block(-0.42, -0.3, 0, 2.8, 8.04, 8.2, PIPE); block(-0.34, 0, 0, 3.1, 8, 8.06, "#b9b8b4");
  const mansard = ([x]) => 8.3 + (x + 2.38) * 2.96; pane(-2.2, -1.85, 4.55, 5.25, mansard); block(-2.16, -1.7, 4.4, 5.4, 9.75, 9.83, "#d6d7d5"); add(b.ring(-2.14, 4.0, 0.14, 8), 8.6, 11.05, "#a7aaab"); add(b.ring(-2.14, 4.0, 0.25, 8), 11.05, 11.12, "#6a625c");
  // The main gable
  const f = wall([0, 0], [W, 0]), main = [[0.12, 8.0], [0.42, 9.6], [1.18, kink], [4.12, top], [7.05, kink], [W - 0.02, 8.2]];
  f.shape(main, 7.9, 0.06, WHITE); f.box(0, W, 0, 0.66, 0.05, STONE); f.stones(0.02, 4.2, 0, 0.64, ["#a59c8c", "#ada493", "#9b9282", "#b2a997"], { high: 0.32, long: 0.6, d: 0.06 });
  for (const [p, q] of [[main[1], main[2]], [main[2], main[3]], [main[3], main[4]]]) { f.verge([p, q], 0.18, "#d5d6d4", EDGE, { thick: p[1] > 11 && q[1] > 11 ? 0.13 : 0.24 }); const flat = p[1] > 11 && q[1] > 11, s = q[0] > 4.2 ? -1 : 1, off = flat ? [0, -0.21] : [0.12, -0.06]; f.bar(p[0] + s * off[0], p[1] + off[1], q[0] + s * off[0], q[1] + off[1], flat ? 0.16 : 0.15, 0.075, TRIM, { step: 0.2 }); beads(f, p[0] + s * off[0], p[1] + off[1], q[0] + s * off[0], q[1] + off[1], "#a4a4a1", { d: 0.09, step: 0.36, size: 0.08 }); }
  /** A line of plaster bent over a window like a little gable. */
  const hood = (u, half, z0, z1, z2, thick) => { for (const s of [-1, 1]) { f.box(u + s * half - thick / 2, u + s * half + thick / 2, z0, z1, 0.09, TRIM); f.bar(u + s * half, z1, u, z2, thick, 0.09, TRIM, { step: 0.24 }); } };
  f.box(3.93, 4.28, 12.36, 13.0, 0.075, TRIM); f.triangle(3.93, 4.28, 13.0, 13.2, 0.075, TRIM); f.win(4.1, 0.24, 12.4, 12.98, { cols: 1, rows: 3, d: 0.09, t: 0.04 }); hood(4.1, 0.44, 12.8, 12.98, 13.42, 0.07); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.box(4.1 + s * 0.44 - 0.07, 4.1 + s * 0.44 + 0.07, 12.32 + i * 0.16, 12.43 + i * 0.16, 0.085, TRIM);
  // A half circle drawn in the plaster, with small flowers in it
  for (let i = 0; i < 18; i++) { const [p, q] = [i, i + 1].map((k) => Math.PI + (k * Math.PI * 0.86) / 18 + 0.05); f.bar(4.15 + 1.42 * Math.cos(p), 12.62 + 1.42 * Math.sin(p), 4.15 + 1.42 * Math.cos(q), 12.62 + 1.42 * Math.sin(q), 0.035, 0.075, "#d2d1cd", { step: 0.5 }); }
  for (const [u, z] of [[3.5, 11.75], [3.88, 11.72], [4.1, 11.9], [4.44, 11.92], [4.1, 11.5], [4.46, 11.52], [4.24, 12.12], [5.0, 11.76]]) f.box(u - 0.06, u + 0.06, z - 0.06, z + 0.06, 0.08, "#c9c8c4");
  f.win(2.28, 0.92, 9.2, 10.5, { cols: 1, bar: 0.26, d: 0.075, sur: "#d8d7d3", st: 0.1, sd: 0.085 }); hood(2.33, 0.62, 10.35, 11.05, 11.62, 0.13); f.disc(2.33, 11.14, 0.18, 0.09, TRIM); f.disc(2.33, 11.14, 0.09, 0.105, "#aeaeaa"); f.box(1.82, 2.84, 10.86, 10.93, 0.09, TRIM); for (const s of [-1, 1]) f.disc(2.33 + s * 0.36, 11.02, 0.09, 0.09, TRIM);
  f.win(2.62, 1.6, 5.62, 7.36, { cols: 2, bar: 0.32, d: 0.075, sur: TRIM, st: 0.12, sd: 0.1 }); f.box(1.6, 3.7, 7.5, 7.66, 0.18, TRIM); f.box(1.55, 3.85, 5.36, 5.52, 0.2, TRIM); for (const u of [1.75, 3.2, 3.62]) f.box(u - 0.06, u + 0.06, 5.16, 5.3, 0.08, TRIM);
  f.win(2.42, 1.4, 1.72, 3.62, { cols: 2, bar: 0.3, d: 0.075, sur: TRIM, st: 0.12, sd: 0.1 }); f.box(1.5, 3.36, 3.86, 3.98, 0.17, TRIM); f.dentils(1.62, 3.24, 3.66, 3.8, "#a9a9a5", { step: 0.16, w: 0.08, d: 0.115 }); f.box(1.45, 3.4, 1.5, 1.64, 0.18, TRIM); for (const u of [1.45, 3.4]) { f.box(u - 0.05, u + 0.05, 0.8, 4.3, 0.085, TRIM); f.disc(u, 4.2, 0.08, 0.1, TRIM); f.disc(u, 3.75, 0.08, 0.1, TRIM); }
  f.box(2.2, 3.3, 0.02, 0.42, 0.1, "#46515b"); for (let u = 2.3; u < 3.3; u += 0.18) f.box(u, u + 0.03, 0.02, 0.42, 0.12, "#77756f");
  // The part under the curved gable stands a little before the rest
  const c = wall([4.12, -0.25], [8.34, -0.25]), R = 4.22, curve = smooth([[0.02, 8.2], [0.08, 9.1], [0.35, 10.1], [0.72, 11.0], [1.08, 11.8], [1.42, 12.36], [1.92, 12.58], [2.36, 12.42], [2.76, 11.85], [3.2, 11.1], [3.66, 10.15], [3.98, 9.2], [4.2, 8.2]], 2);
  block(4.12, 8.34, -0.25, 0, 0, 8.2, WHITE); c.shape(curve, 8.18, 0.05, EDGE, { back: -0.32 }); c.shape(curve.map(([u, z]) => [2.05 + (u - 2.05) * 0.965, z - 0.07]), 8.18, 0.065, WHITE);
  c.shape(smooth([[1.28, 12.02], [1.52, 12.3], [1.9, 12.4], [2.24, 12.26], [2.52, 11.98]], 2), 11.06, 0.08, "#d0cfcb"); c.hoop(1.9, 11.86, 0.32, 0.07, 0.1, "#b3b3af", 14); for (const s of [-1, 1]) { c.bar(1.9 + s * 0.06, 11.5, 1.9 + s * 0.4, 11.25, 0.07, 0.1, "#b3b3af"); c.box(1.9 + s * 0.56 - 0.04, 1.9 + s * 0.56 + 0.04, 11.12, 12.0, 0.1, "#b9b9b5"); }
  c.box(1.22, 2.6, 10.98, 11.08, 0.16, TRIM); c.dentils(1.3, 2.52, 10.86, 10.96, TRIM, { step: 0.14, w: 0.08, d: 0.11 });
  for (const s of [-1, 1]) { c.box(1.9 + s * 0.6 - 0.07, 1.9 + s * 0.6 + 0.07, 9.18, 10.86, 0.09, TRIM); for (const k of [0.98, 1.26]) { c.disc(1.9 + s * k, 10.86, 0.08, 0.08, TRIM); } } c.win(1.9, 0.86, 9.18, 10.6, { cols: 1, bar: 0.3, d: 0.075, shut: 0.55 }); c.box(1.14, 2.66, 9.0, 9.14, 0.18, TRIM);
  for (let u = 0.9; u < 3.6; u += 0.2) c.box(u, u + 0.13, 8.5 + 0.04 * Math.sin(u * 9), 8.68, 0.08, "#cfcecb");
  // Three windows between flat pilasters
  c.box(0.42, 3.86, 8.06, 8.18, 0.16, TRIM); for (const u of [0.48, 1.52, 2.62, 3.78]) { c.box(u - 0.1, u + 0.1, 5.6, 8.06, 0.1, "#d0cfcb"); } for (const u of [1, 2.08, 3.2]) { c.box(u - 0.42, u + 0.42, 7.62, 8.02, 0.075, "#d6d5d1"); c.dentils(u - 0.36, u + 0.36, 7.72, 7.92, "#b7b6b2", { step: 0.18, w: 0.12, d: 0.09 }); c.win(u, 0.7, 5.75, 7.58, { cols: 1, bar: 0.33, d: 0.075, t: 0.07, shut: u < 1.5 ? 0.88 : 0, shutter: "#cfcdc8" }); }
  // The round bay
  const [cx, cy, r] = [6.25, 0.59, 1.94], turn = Math.PI / 6.2, arc = (rad, y = 0) => { const p = Array.from({ length: 6 }, (_, i) => { const a = (i - 2.5) * turn; return [cx + rad * Math.sin(a), cy - rad * Math.cos(a)]; }); return [...p, [p[5][0], y], [p[0][0], y]]; };
  add(arc(r + 0.05), 0, 0.72, STONE); add(arc(r), 0.72, 5.3, WHITE); add(arc(r + 0.05), 0.72, 0.8, TRIM); add(arc(r + 0.12), 1.46, 1.62, TRIM); add(arc(r + 0.05), 1.36, 1.46, TRIM); add(arc(r + 0.14), 4.52, 4.62, TRIM); add(arc(r + 0.07), 4.38, 4.52, TRIM); add(arc(r + 0.1), 5.24, 5.38, TRIM); add(arc(r + 0.2), 5.38, 5.52, "#b2b3b0", { roofColor: "#8d9092" }); plane(arc(r + 0.1), 5.5, ([, y]) => 5.6 + (y + 1.4) * 0.12, "#b2b3b0", "#8d9092");
  const bay = arc(r); for (let i = 0; i < 5; i++) { const s = wall(bay[i], bay[i + 1]), u = s.long / 2; s.win(u, 0.56, 1.66, 3.62, { cols: 1, bar: 0.24, t: 0.06, sur: TRIM, st: 0.1, sd: 0.05 }); for (const k of [-0.08, 0.08]) s.box(u + k - 0.014, u + k + 0.014, 3.2, 3.56, 0.06, "#f1f1ed"); s.box(u - 0.38, u + 0.38, 3.74, 3.98, 0.06, TRIM); s.box(u - 0.44, u + 0.44, 3.98, 4.06, 0.12, TRIM); s.box(u - 0.26, u + 0.26, 3.52, 3.66, 0.075, "#dedcd6"); if (i > 1) s.box(u - 0.24, u + 0.24, 0.1, 0.55, 0.075, "#46515b"); }
  f.pipe(8.3, 0, 7.9, PIPE, 0.36);
  // The wing: its front stands back behind the entrance, its side has a little gable with a parapet
  const w = wall([-2.02, 3.15], [0, 3.12]), s = wall([0, 3.12], [0, 0]), n = wall([-2.02, 12.34], [-2.02, 3.15]);
  w.win(1.32, 0.72, 5.5, 7.2, { cols: 1, bar: 0.3, sur: TRIM, st: 0.08, sd: 0.05 }); w.door(1.1, 1.05, 0.7, 3.2, "#5b4a40", { over: 0.5, pane: "#46515b" }); w.box(0.4, 1.8, 0, 0.7, 1.1, "#a59c8c"); w.box(0.4, 1.8, 0, 0.35, 1.5, "#a59c8c"); w.box(0, 2.02, 0, 0.66, 0.04, STONE); s.box(0, 3.12, 0, 0.66, 0.04, STONE); s.win(1.5, 0.9, 1.7, 3.6, { cols: 2, bar: 0.3, sur: TRIM, st: 0.1, sd: 0.05 });
  n.box(0, 9.19, 0, 0.66, 0.04, STONE); const lean = ([x]) => 11.6 - (x + 1.75) * 0.24; plane([[-1.8, 6.54], [1.1, 6.54], [1.1, 9.98], [-1.8, 9.98]], 8, (q) => lean(q) - 0.12, WHITE, WHITE); for (let i = 0; i < 3; i++) plane([[-1.75 + i * 0.95, 6.4], [-0.8 + i * 0.95, 6.4], [-0.8 + i * 0.95, 10.12], [-1.75 + i * 0.95, 10.12]], null, lean, BROWN, "#8d8b88");
  const crest = smooth([[2.78, 11.72], [3.1, 11.76], [3.6, 11.96], [4.05, 12.04], [4.5, 11.96], [5.0, 11.76], [5.4, 11.72]], 2); n.shape([[2.36, 11.7], ...crest, [5.8, 11.7]], 7.9, 0.02, WHITE, { back: -0.28 }); n.shape(crest.map(([u, z]) => [u, z + 0.06]), 11.64, 0.09, EDGE, { back: -0.32 }); n.shape(crest.map(([u, z]) => [u, z - 0.02]), 11.4, 0.1, WHITE);
  for (const [u0, u1] of [[2.36, 2.92], [5.24, 5.8]]) { n.box(u0, u1, 7.9, 12.26, 0.05, WHITE, { back: -0.42 }); n.box(u0 - 0.07, u1 + 0.07, 12.26, 12.34, 0.12, EDGE, { back: -0.49 }); }
  n.shape(smooth([[3.12, 11.4], [3.5, 11.58], [4.05, 11.68], [4.6, 11.58], [4.98, 11.4]], 2), 11.16, 0.05, TRIM); for (const u of [3.8, 4.3]) n.box(u - 0.03, u + 0.03, 11.14, 11.62, 0.065, WHITE);
  for (const u of [3.5, 4.62]) { n.win(u, 0.74, 9.2, 10.9, { cols: 1, bar: 0.38, d: 0.035, t: 0.07 }); n.box(u - 0.48, u + 0.48, 9.04, 9.18, 0.16, TRIM); }
  n.win(5.06, 0.92, 5.56, 7.58, { cols: 2, bar: 0.4, t: 0.055 }); for (const k of [-0.32, -0.12, 0.12, 0.32]) n.box(5.06 + k - 0.012, 5.06 + k + 0.012, 6.85, 7.52, 0.06, "#f1f1ed"); n.box(4.3, 5.75, 5.38, 5.52, 0.16, TRIM); n.win(5.92, 1.6, 1.8, 3.4, { cols: 3, bar: 0.3, sur: TRIM, st: 0.14, sd: 0.06, sill: true }); n.box(4.85, 7.0, 3.64, 3.8, 0.12, TRIM); n.pipe(8.98, 0, 8.1, PIPE, 0.12); n.pipe(0.12, 0, 8.1, PIPE, 0.12);
  // Plain back
  const e = wall([8.35, 14.48], [3.97, 14.48]), g = wall([3.94, 12.37], [-2.02, 12.34]); for (const z of [1.7, 5.6]) { e.win(2.2, 1.5, z, z + 1.8, { cols: 3, bar: 0.3 }); for (const u of [1.6, 4.2]) g.win(u, 1.1, z, z + 1.8, { cols: 2, bar: 0.3 }); } wall([8.36, 14.5], [-0.36, 14.5]).win(4.3, 1.0, 9.4, 10.9, { cols: 2, d: 0.03 });
  return {
    id: "w348380717", zero: 94.39, name: "Kleygarten 12", shapeSources: sources(348380717, "Kleygarten 12, 1, Oelde, Landkreis Warendorf.jpg", "Kleygarten 10, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front and the north side follow the photos. A tree hides the entrance and part of the ground floor, so the door is estimated, and so are the back and the joining roof toward number 10, with the state's aerial photo as a guide.`, sections: b.out,
  };
}

/** One half of the double house Grüner Weg 15 and 17. x runs from its gable to the wall both halves share, and `flip` turns it around for number 17. `down` is how much higher the ground stands there. */
function doppelhaus(b, { W, flip, down, plaster, paint, light, plinth }) {
  const X = (x) => (flip ? W - x : x), Z = (z) => (z <= 0 ? z : z - down), TILE = "#a5523b", T = [TILE, TILE], SLATE = "#4b4a4b", PIPE = "#b9b5a8";
  const block = (x0, x1, y0, y1, z0, z1, ...more) => b.block(...[X(x0), X(x1)].sort((p, q) => p - q), y0, y1, Z(z0), Z(z1), ...more), facet = (spots, base, ...more) => b.facet(spots.map(([x, y, z]) => [X(x), y, Z(z)]), Z(base), ...more);
  /** A wall as seen in number 15. In number 17 everything on it is turned around. */
  const wall = (p, q) => {
    const f = flip ? b.wall([X(q[0]), q[1]], [X(p[0]), p[1]]) : b.wall(p, q), L = f.long, U = (u0, u1) => (flip ? [L - u1, L - u0] : [u0, u1]), S = (s) => { const m = s.map(([u, z]) => [flip ? L - u : u, Z(z)]); return flip ? m.reverse() : m; };
    return { long: L, box: (u0, u1, z0, z1, ...m) => f.box(...U(u0, u1), Z(z0), Z(z1), ...m), win: (u, w, z0, z1, m) => f.win(flip ? L - u : u, w, Z(z0), Z(z1), m), door: (u, w, z0, z1, ...m) => f.door(flip ? L - u : u, w, Z(z0), Z(z1), ...m), louvre: (u0, u1, z0, z1, ...m) => f.louvre(...U(u0, u1), Z(z0), Z(z1), ...m), shape: (s, z0, ...m) => f.shape(S(s), Z(z0), ...m), verge: (s, ...m) => f.verge(S(s), ...m), bar: (u0, z0, u1, z1, ...m) => f.bar(flip ? L - u0 : u0, Z(z0), flip ? L - u1 : u1, Z(z1), ...m), dentils: (u0, u1, z0, z1, ...m) => f.dentils(...U(u0, u1), Z(z0), Z(z1), ...m), arch: (u, w, z0, s, a, ...m) => f.arch(flip ? L - u : u, w, Z(z0), Z(s), Z(a), ...m), pipe: (u, z0, z1, ...m) => f.pipe(flip ? L - u : u, Z(z0), Z(z1), ...m) };
  };
  const D = 10.8, FOOT = [[-0.45, 7.48], [0.4, 8.3], [1.25, 9.32], [5.4, 14.62]], roof = [...FOOT, ...FOOT.slice(0, 3).reverse().map(([y, z]) => [D - y, z])];
  block(0, W, 0, D, 0, 7.42, plaster); for (let i = 0; i + 1 < roof.length; i++) { const [[y0, z0], [y1, z1]] = [roof[i], roof[i + 1]]; facet([[0, y0, z0], [W, y0, z0], [W, y1, z1], [0, y1, z1]], Math.min(z0, z1) - (i === 0 || i === 5 ? 0.1 : 0.4), ...T); }
  block(0, W, -0.32, 0, 7.32, 7.42, light); block(0, W, -0.52, -0.38, 7.36, 7.5, PIPE); block(0, W, D, D + 0.3, 7.32, 7.42, light); block(0, W, D + 0.38, D + 0.52, 7.36, 7.5, PIPE);
  // The front: a painted frieze with shutters over a plain ground floor
  const f = wall([0, 0], [W, 0]), M = 4.58; f.box(0, W, 0, 0.8, 0.06, plinth); f.box(-0.06, W, 0.8, 0.94, 0.12, paint); f.box(0, W, 5.05, 7.2, 0.014, paint); f.box(-0.02, W, 6.92, 7.2, 0.05, paint); f.box(-0.06, W, 7.2, 7.3, 0.16, light); f.box(-0.1, W, 7.28, 7.36, 0.24, light); f.box(-0.08, W, 4.95, 5.06, 0.16, paint); f.dentils(0, W, 4.85, 4.95, shade(paint, -16), { step: 0.2, w: 0.12, d: 0.12 });
  const squares = (g, u, w = 0.42) => { g.box(u - w / 2 - 0.05, u + w / 2 + 0.05, 5.06, 6.84, 0.03, paint); g.box(u - w / 2 - 0.08, u + w / 2 + 0.08, 6.84, 6.9, 0.08, light); for (const z of [5.16, 5.72, 6.28]) { g.box(u - w / 2, u + w / 2, z, z + 0.46, 0.055, light); g.box(u - w / 2 + 0.08, u + w / 2 - 0.08, z + 0.08, z + 0.38, 0.07, shade(paint, 14)); g.box(u - w / 2 + 0.14, u + w / 2 - 0.14, z + 0.14, z + 0.32, 0.085, light); } };
  for (const u of [0.24, M, 2 * M - 0.05]) squares(f, u); for (const s of [-1, 1]) for (const k of [1.44, 3.13]) f.win(M + s * k, 0.92, 5.14, 6.84, { cols: 2, rows: 2, bar: 0.36, d: 0.03, t: 0.06 });
  for (const s of [-1, 1]) for (const [p, w] of [[0.62, 0.56], [2.29, 0.62], [3.98, 0.56]]) f.louvre(M + s * p - w / 2, M + s * p + w / 2, 5.1, 6.88, "#e6e3da", { d: 0.09, step: 0.16 });
  // Three narrow windows between painted posts, and two round-headed ones
  f.box(1.45, 4.6, 1.72, 3.2, 0.05, paint); f.box(1.4, 4.65, 3.02, 3.2, 0.09, paint); f.box(1.36, 4.7, 3.2, 3.28, 0.15, light); f.box(1.28, 4.78, 3.28, 3.42, 0.24, paint); f.box(1.36, 4.68, 1.58, 1.72, 0.17, paint);
  for (const u of [1.99, 3.02, 4.05]) f.win(u, 0.62, 1.74, 2.96, { cols: 1, d: 0.065, t: 0.06 }); for (const u of [2.505, 3.535]) { f.box(u - 0.2, u + 0.2, 1.72, 3.0, 0.08, paint); for (const z of [1.82, 2.2, 2.58]) { f.box(u - 0.15, u + 0.15, z, z + 0.31, 0.1, light); f.box(u - 0.08, u + 0.08, z + 0.08, z + 0.23, 0.115, shade(paint, 14)); } }
  for (const u of [6.03, 7.86]) { f.win(u, 1.02, 1.74, 3.62, { cols: 2, rows: 2, bar: 0.36, arch: 0.48, d: 0.03, t: 0.06 }); for (const s of [-1, 1]) { f.box(u + s * 0.66 - 0.15, u + s * 0.66 + 0.15, 1.74, 3.0, 0.06, paint); f.bar(u + s * 0.05, 3.1, u + s * 0.3, 3.44, 0.04, 0.07, "#f1f1ed"); } } f.box(5.14, 8.75, 1.6, 1.74, 0.17, paint);
  for (const u of [3.1, 7.0]) { f.box(u - 0.3, u + 0.3, 0.12, 0.6, 0.08, shade(plinth, -26)); }
  f.pipe(0.1, 0, 7.3, PIPE, 0.16);
  // An eyebrow window in the roof
  { const c = 6.8, half = 1.75, n = 14, y0 = 0.72, up = (x) => 8.74 + 0.78 * Math.max(0, 1 - ((x - c) / half) ** 2) ** 0.85, back = (z) => Math.max(y0 + 0.12, (z - 8.12) / 0.68), over = 0.14; for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map((k) => c - half + (k * 2 * half) / n), [zp, zq] = [up(p), up(q)]; facet([[p, y0 - over, zp - 0.08], [q, y0 - over, zq - 0.08], [q, back(zq), zq + (back(zq) - y0) * 0.6], [p, back(zp), zp + (back(zp) - y0) * 0.6]], 8.55 + Math.max(0, Math.min(zp, zq) - 8.9), ...T); }
    const e = wall([c - half, y0 - 0.06], [c + half, y0 - 0.06]), lens = (low, less) => Array.from({ length: 17 }, (_, i) => [(i * half) / 8, up(c - half + (i * half) / 8) - less]).filter(([, z]) => z > low + 0.02); e.shape(lens(8.6, 0.06), 8.6, 0.02, "#eeece6"); e.shape(lens(8.8, 0.17), 8.8, 0.04, "#46515b");
    for (const [u, z] of [[-0.95, 9.05], [-0.42, 9.28], [0.42, 9.28], [0.95, 9.05]]) e.bar(half + u * 0.3, 8.8, half + u, z, 0.05, 0.065, "#f1f1ed"); e.bar(half - 0.62, 9.02, half + 0.62, 9.02, 0.05, 0.075, "#f1f1ed"); e.box(half - 0.03, half + 0.03, 8.8, 9.36, 0.065, "#f1f1ed"); }
  // The gable
  const g = wall([0, D], [0, 0]), gable = roof.map(([y, z]) => [D - y, z]).reverse(); g.shape(gable.filter(([u]) => u > 0.3 && u < 10.5).map(([u, z]) => [u, z - 0.08]).map(([u, z], i, a) => (i === 0 ? [0.02, 7.9] : i === a.length - 1 ? [D - 0.02, 7.9] : [u, z])), 7.4, 0.02, plaster); for (let i = 0; i + 1 < gable.length; i++) g.verge([gable[i], gable[i + 1]], 0.32, paint, TILE, { thick: 0.32, step: 0.12 });
  g.box(0, D, 0, 0.8, 0.06, plinth); g.box(0, D, 0.8, 0.94, 0.12, paint); g.box(0, D, 6.92, 7.24, 0.05, paint); g.box(-0.1, D + 0.1, 7.24, 7.36, 0.16, light); g.box(-0.16, D + 0.16, 7.36, 7.5, 0.24, light); g.box(-0.08, D + 0.08, 4.95, 5.06, 0.16, paint); g.dentils(0, D, 4.85, 4.95, shade(paint, -16), { step: 0.2, w: 0.12, d: 0.12 });
  for (const u of [0.3, 3.7, 7.1, 10.5]) squares(g, u, 0.46);
  for (const [u, z0, z1] of [[5.4, 11.35, 12.5], [3.4, 8.45, 9.62], [5.4, 8.45, 9.62], [7.45, 8.45, 9.62]]) { g.win(u, 0.7, z0, z1, { cols: 2, rows: 3, d: 0.04, t: 0.05 }); g.box(u - 0.46, u + 0.46, z0 - 0.12, z0, 0.12, paint); for (const s of [-1, 1]) g.louvre(u + s * 0.66 - 0.22, u + s * 0.66 + 0.22, z0 - 0.02, z1, "#e6e3da", { d: 0.09, step: 0.16 }); } g.win(9.75, 0.5, 2.0, 3.0, { cols: 2, d: 0.03 }); g.box(9.45, 10.05, 1.9, 2.0, 0.1, paint);
  // The porch: a small gable with a slate roof, and an open corner where the stairs come up
  const a = -1.5, [y0, y1, m] = [1.5, 8.75, 5.35], P = [[-0.5, 3.36], [0.2, 3.84], [1.5, 4.9], [m - y0, 7.0]]; block(a, 0, 2.87, y1, 0, 3.45, plaster); block(a, 0, y0, 2.87, 0, 1.0, "#9a948a"); block(a, a + 0.26, y0, 2.87, 0, 1.86, plaster); block(a, a + 0.42, y0, y0 + 0.5, 1.86, 3.05, paint); block(a, 0, y0, 2.87, 3.05, 3.45, plaster);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = P.map(([u, z]) => [s > 0 ? y0 + u : 2 * m - y0 - u, z]), [[ya, za], [yb, zb]] = [q[i], q[i + 1]]; facet([[a, ya, za], [0.02, ya, za], [0.02, yb, zb], [a, yb, zb]], za - (i ? 0.5 : 0.1), SLATE, SLATE); }
  const p = wall([a, 2 * m - y0], [a, y0]), L = p.long, up = [...P, ...P.slice(0, 3).reverse().map(([u, z]) => [L - u, z])]; p.shape([[0.02, 3.6], ...up.slice(1, 6).map(([u, z]) => [u, z - 0.1]), [L - 0.02, 3.6]], 3.4, 0.02, plaster); for (let i = 0; i < 6; i++) p.verge([up[i], up[i + 1]], 0.26, paint, SLATE, { thick: 0.22, step: 0.12 });
  const k = L - (8.6 - y0); p.box(0, L, 3.24, 3.42, 0.12, paint); p.win(k + 3.36, 1.0, 4.24, 5.14, { cols: 2, d: 0.04 }); p.box(k + 2.8, k + 3.92, 4.12, 4.24, 0.12, paint); for (const u of [1.8, 4.75]) p.box(k + u - 0.05, k + u + 0.05, 4.84, 4.96, 0.05, "#5b5046"); for (const u of [0.62, 1.95, 2.62]) { p.box(k + u - 0.17, k + u + 0.17, 2.48, 3.1, 0.03, paint); p.win(k + u, 0.24, 2.55, 3.05, { cols: 1, d: 0.045, t: 0.04 }); }
  p.win(k + 4.2, 0.9, 2.02, 2.98, { cols: 2, d: 0.03 }); p.box(k + 3.68, k + 4.72, 1.9, 2.02, 0.12, paint); for (let i = 0; i < 6; i++) p.box(k + 3.8 + i * 0.16, k + 3.83 + i * 0.16, 2.04, 2.96, 0.075, "#e8e6e0"); for (const z of [2.2, 2.5, 2.8]) p.box(k + 3.76, k + 4.64, z, z + 0.03, 0.088, "#e8e6e0"); p.box(k + 5.6, k + 6.62, 1.82, 1.94, 0.12, paint); p.box(0, L, 0, 0.8, 0.06, plinth); p.pipe(L - 0.04, 0, 3.3, "#4a4542", 0.1);
  const n = wall([a, 2.87], [0, 2.87]); n.door(0.95, 0.95, 1.0, 3.0, "#5a463a", { pane: "#46515b" });
  // The stairs with their curved wall
  for (let i = 0; i < (down ? 4 : 5); i++) block(a + 0.24, -0.08, y0 - 0.3 * (i + 1), y0, 0, 1.0 - i * 0.2, "#9a948a"); for (let i = 0; i < 6; i++) { const t = [i / 6, (i + 1) / 6], h = (v) => 0.75 + 1.1 * Math.cos(v * 1.5) ** 0.8; facet([[a, y0 - 1.1 * t[0], h(t[0])], [a + 0.24, y0 - 1.1 * t[0], h(t[0])], [a + 0.24, y0 - 1.1 * t[1], h(t[1])], [a, y0 - 1.1 * t[1], h(t[1])]], 0, plaster, light); }
  return { X, Z, wall, block, facet, plaster, paint, TILE, roofBack: (y) => 14.62 - (y - 5.4) * 1.277 };
}
/** What the back of both halves has: a low extension and a dormer with a gable, which only the aerial photo shows. */
function rueckseite(h, W, x0, dormer) {
  const { block, facet, wall, plaster, paint, TILE } = h, D = 10.8, T = [TILE, TILE]; block(x0, W, D, 13.36, 0, 4.0, plaster); block(x0 - 0.05, W, D, 13.42, 4.0, 4.14, "#c9c6bd", { roofColor: "#7a7b78" });
  for (const u of [1.6, 4.8]) wall([W, 13.36], [x0, 13.36]).win(u, 1.8, 0.95, 3.1, { cols: 3 }); const back = wall([W, D], [0, D]); for (const u of [1.8, 4.6, 7.6]) back.win(u, 1.1, 5.3, 6.8, { cols: 2 }); back.win(W - x0 / 2, 1.0, 1.7, 3.0, { cols: 2 });
  block(dormer - 0.8, dormer + 0.8, 7.9, 9.55, 9.2, 10.9, plaster); for (const s of [-1, 1]) facet([[dormer + s * 0.95, 9.7, 10.84], [dormer, 9.7, 11.75], [dormer, 7.5, 11.75], [dormer + s * 0.95, 8.2, 10.84]], 10.7, ...T); const d = wall([dormer + 0.8, 9.55], [dormer - 0.8, 9.55]); d.shape([[0, 10.86], [0.8, 11.6], [1.6, 10.86]], 9.4, 0.02, plaster); d.win(0.8, 1.0, 9.75, 10.75, { cols: 2, d: 0.04 });
}
const DOPPEL = "Grüner Weg 15 + 17, 1, Oelde, Landkreis Warendorf.jpg", ZWEI = "Grüner Weg 15 + 17, 2, Oelde, Landkreis Warendorf.jpg";

/** Grüner Weg 15: the eastern half of a double house, plastered white with olive green trim. */
export function gruener_weg_15() {
  const b = house(440629.037, 5742147.028, 177.85), W = 9.52, h = doppelhaus(b, { W, down: 0, plaster: "#e2dfd6", paint: "#99945c", light: "#d3cfae", plinth: "#8a8562" });
  rueckseite(h, W, 2.82, 7.1); b.chimney(9.1, 5.4, 0.8, 0.9, 13.8, 15.3, "#4c4e51", "#3b3d40");
  // Two roof windows and solar panels on the slope to the back
  for (const x of [2.8, 6.8]) b.pane(x - 0.45, x + 0.45, 6.4, 7.4, ([, y]) => h.roofBack(y)); for (let i = 0; i < 5; i++) for (const y of [8.35, 9.0]) b.pane(0.7 + i * 0.92, 1.6 + i * 0.92, y, y + 0.62, ([, v]) => h.roofBack(v), { frame: "#b9bcc0", glass: "#262c38" });
  return {
    id: "w346629255", zero: 95.52, name: "Grüner Weg 15", shapeSources: sources(346629255, DOPPEL, ZWEI),
    notes: `${HEIGHTS} The front, the gable and the porch follow the photos. The back is estimated, with the state's aerial photo as a guide for the extension, the dormer, the roof windows and the solar panels.`, sections: b.out,
  };
}

/** Grüner Weg 17: the western half, the same house the other way around, with brown trim. */
export function gruener_weg_17() {
  const b = house(440619.502, 5742147.386, 177.9), W = 9.84, h = doppelhaus(b, { W, flip: true, down: 0.32, plaster: "#c2b8a3", paint: "#7f6857", light: "#b7a48d", plinth: "#75675b" });
  rueckseite(h, W, 3.4, 7.44); b.chimney(4.95, 5.4, 0.8, 0.9, 13.6, 14.95, "#7b4a3e", "#55565a");
  return {
    id: "w346629256", zero: 95.88, name: "Grüner Weg 17", shapeSources: sources(346629256, ZWEI, DOPPEL),
    notes: `${HEIGHTS} The front follows the photos. Trees hide the gable and the porch, so they are drawn like those of number 15, which is the same house the other way around. The back is estimated, with the state's aerial photo as a guide.`, sections: b.out,
  };
}

/** Lindenstraße 23: a low house of brown brick with a wide dormer. */
export function lindenstrasse_23() {
  const b = house(441308.761, 5742333.05, 35.61), { add, block, wall, saddle, shed, plane, gutter } = b, W = 11.05, D = 8.17, BRICK = "#7d5a4d", JOINT = "#8d6c5f", TILE = "#a5614e", STONE = "#c9c3b6";
  add([[0, 0], [W, 0], [W, D], [0, D]], 0, 4.7, BRICK); const r = saddle({ x0: -0.12, x1: W + 0.12, front: [-0.36, 4.5], back: [D + 0.36, 4.5], top: [4.08, 8.46], wall: BRICK, tile: TILE, base: 4.46 });
  block(-0.12, W + 0.12, -0.36, 0, 4.36, 4.48, "#dedad0"); block(-0.12, W + 0.12, D, D + 0.36, 4.36, 4.48, "#dedad0"); gutter(-0.2, W + 0.2, -0.38, 4.6); gutter(-0.2, W + 0.2, D + 0.46, 4.6);
  const f = wall([0, 0], [W, 0]); f.box(0, W, 0, 0.82, 0.03, "#bdb8ad"); f.rows(0, W, 0.86, 4.46, 0.225, JOINT, { high: 0.022 });
  /** A white window in a frame of light stone. */
  const window = (u0, u1, z0, z1, cut) => { const m = (u0 + u1) / 2, w = u1 - u0; f.box(u0 - 0.13, u1 + 0.13, z0 - 0.02, z1 + 0.12, 0.05, STONE); f.box(u0, u1, z0, z1, 0.065, "#f1f1ed"); for (const [a, c] of cut ? [[u0 + 0.08, cut - 0.07], [cut + 0.07, u1 - 0.08]] : [[u0 + 0.06, m - 0.02], [m + 0.02, u1 - 0.06]]) f.box(a, c, z0 + 0.1, z1 - 0.07, 0.085, cut ? "#8f979b" : "#46515b", { windows: "glass" }); f.box(u0 - 0.2, u1 + 0.2, z0 - 0.14, z0 - 0.02, 0.15, STONE); return w; };
  window(0.82, 3.34, 1.66, 3.16, 1.68); window(7.85, 10.2, 1.66, 3.16, 9.52); window(6.64, 7.12, 2.14, 2.92); f.box(6.64, 7.12, 2.52, 2.56, 0.1, "#f1f1ed"); f.box(6.66, 7.12, 2.14, 2.26, 0.24, "#e9e7e1"); f.box(6.66, 7.12, 2.26, 2.42, 0.22, "#8a5a50");
  // The door with its eight panes, two steps before it
  f.box(4.86, 6.02, 0.82, 3.08, 0.05, STONE); f.box(4.98, 5.9, 0.82, 2.98, 0.065, "#f1f1ed"); for (let i = 0; i < 4; i++) for (const u of [5.18, 5.48]) f.box(u, u + 0.24, 1.14 + i * 0.42, 1.5 + i * 0.42, 0.085, "#46515b", { windows: "glass" }); f.box(5.04, 5.08, 1.72, 2.14, 0.12, "#3a3a3a");
  for (const [i, z] of [0.8, 0.6, 0.4, 0.2].entries()) f.box(4.62 - Math.min(i, 1) * 0.34, 6.16 + Math.min(i, 1) * 0.28, 0, z, 0.42 + i * 0.3, "#b3ab9e"); f.box(4.42, 4.56, 2.62, 2.92, 0.16, "#5a4238"); f.pipe(0.22, 0, 4.5, "#8b8f92");
  // The dormer, with cheeks of slate and a strip of newer tiles under it
  const d = shed({ at: r.atF, x0: 3.66, x1: 7.42, y: 0.72, foot: 4.9, eaves: 6.68, top: 7.4, wall: "#e9e7e1", side: "#4c4f53", tile: "#8f5b4c", out: 0.3, over: 0.18 }); d.box(0, 0.36, 5.1, 6.68, 0.03, "#4c4f53"); d.box(3.4, 3.76, 5.1, 6.68, 0.03, "#4c4f53"); for (const z of [5.5, 5.76, 6.02, 6.28, 6.54]) for (const u of [0, 3.4]) d.box(u, u + 0.36, z, z + 0.025, 0.045, "#3c3f43");
  d.box(0.36, 3.4, 5.28, 6.58, 0.03, "#f1f1ed"); for (const [a, c] of [[0.44, 1.32], [1.42, 2.3], [2.46, 3.32]]) d.box(a, c, 5.42, 6.42, 0.055, "#7f888d", { windows: "glass" }); d.box(2.32, 2.44, 5.3, 6.58, 0.06, "#6f6a66"); d.box(-0.06, 3.82, 5.2, 5.3, 0.14, "#6b6f72");
  plane([[3.6, 0.12], [7.48, 0.12], [7.48, 0.66], [3.6, 0.66]], null, ([, y]) => r.F(y) + 0.05, "#7e4636", "#7e4636");
  // Plain sides and back
  for (const s of [wall([W, 0], [W, D]), wall([0, D], [0, 0])]) { s.win(2.5, 1.1, 1.66, 3.1); s.win(5.8, 1.1, 1.66, 3.1); s.win(D / 2, 1.2, 5.1, 6.4, { d: 0.14 }); } const e = wall([W, D], [0, D]); for (const [u, w] of [[1.9, 1.6], [5.4, 1.0], [8.8, 1.6]]) e.win(u, w, 1.66, 3.1);
  return {
    id: "w348383781", zero: 88.26, name: "Lindenstraße 23", shapeSources: sources(348383781, "Lindenstraße 23, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front follows the photo. A tree hides the right end of the dormer, so its width is estimated, and so are the sides and the back.`, sections: b.out,
  };
}

/** Large slates in rows over a gable wall. `edges` says from where to where a row at a height goes. */
const slates = (f, edges, z0, z1, colors, { high = 0.29, long = 0.42, d = 0.03, skip = [] } = {}) => { const n = Math.round((z1 - z0) / high), h = (z1 - z0) / n; for (let r = 0; r < n; r++) { const a = z0 + r * h, c = a + h, [p, q] = edges(c); for (let u = p, i = 0; u < q - 0.06; i++) { const w = i || r % 2 ? long : long / 2, end = q - u - w < 0.12 ? q : u + w; if (!skip.some(([s, t, x, y]) => u > s - 0.02 && end < t + 0.02 && a > x - 0.02 && c < y + 0.02)) f.box(u + 0.012, end - 0.012, a + 0.012, c - 0.008, d + 0.012 * ((i + r) % 2), colors[Math.floor(chance(r * 3 + 1, i * 5 + 2) * colors.length)]); u = end; } } };

const GASSE = "Schmale Gasse, 1, Oelde, Landkreis Warendorf.jpg";

/** Schmale Gasse 3: two white gables side by side, a low one under a corrugated roof and a tall one under dark tiles. */
export function schmale_gasse_3() {
  const b = house(441298.868, 5742280.319, -55.07), { add, block, wall, roof, plane, gutter } = b, WHITE = "#e5e4e0", FOOT = "#7d7f81", TILE = "#45484b", SHEET = "#5a5d61", CREAM = "#d6d1c1", GREY = "#b9babb", SILL = "#55585b";
  // The low part. Its left slope runs on over the yard wing behind it
  add([[0, 0], [3.95, 0], [3.95, 6.8], [0, 6.8]], 0, 6.7, CREAM); add([[0, 3.6], [0, 6.8], [-3.1, 6.8], [-3.14, 3.59]], 0, 5.6, CREAM); const low = ([x]) => 7.64 - (1.95 - x) * 0.376;
  plane([[-0.12, 0], [1.95, 0], [1.95, 3.5], [-0.12, 3.5]], 6.62, low, "#53565a", SHEET); plane([[-3.3, 3.5], [1.95, 3.5], [1.95, 6.85], [-3.3, 6.85]], 5.5, low, CREAM, SHEET); plane([[1.95, 0], [3.95, 0], [3.95, 6.85], [1.95, 6.85]], 5.5, ([x]) => 7.64 - (x - 1.95) * 0.35, WHITE, SHEET);
  for (let x = -2.9; x < 3.9; x += 0.4) { const y = x < 0 ? 3.5 : 0, up = x < 1.95 ? low : ([p]) => 7.64 - (p - 1.95) * 0.35; plane([[x, y], [x + 0.07, y], [x + 0.07, 6.8], [x, 6.8]], null, (p) => up(p) + 0.03, "#4a4d51", "#4a4d51"); }
  // The flat roof behind it, with two domes of light
  add([[-0.5, 6.8], [4.0, 6.8], [4.03, 11.77], [-0.53, 11.82]], 0, 3.1, CREAM, { roofColor: "#4b4e50" }); for (const y of [8.3, 9.4]) { add(b.ring(1.7, y, 0.5, 8), 3.1, 3.3, "#d5d8da"); add(b.ring(1.7, y, 0.36, 8), 3.3, 3.42, "#c3d0d6"); }
  // The tall part, and the wing behind it
  add([[3.9, 0], [10.95, 0], [11, 9.43], [3.95, 9.4]], 0, 5.5, WHITE); const m = roof({ y0: 0, y1: 9.42, left: [3.9, 5.5], right: [11.25, 5.24], top: [7.45, 9.34], wall: TILE, tile: TILE, base: 5.2 });
  add([[4, 9.4], [9.91, 9.4], [9.94, 13.49], [4, 13.59]], 0, 4.2, WHITE); plane([[3.9, 9.4], [10.05, 9.4], [10.05, 13.7], [3.9, 13.7]], 4.1, ([, y]) => 5 - (y - 9.4) * 0.144, WHITE, "#8b8c89");
  gutter(-3.3, 0.02, 3.5, 5.62); for (const [x, y0, y1, z] of [[-0.22, -0.2, 3.5, 6.8], [11.3, -0.25, 9.6, 5.26]]) block(x - 0.07, x + 0.07, y0, y1, z - 0.1, z + 0.03, GREY);
  // The low gable, with a bent line in the plaster, two windows and a walled-up door
  const f = wall([0, 0], [11, 0]); f.box(0, 11, 0, 0.55, 0.03, FOOT); f.shape([[0, 6.88], [1.95, 7.6], [3.95, 6.9]], 5.5, 0.02, WHITE); f.box(0, 3.95, 0.55, 5.5, 0.02, WHITE); f.verge([[-0.14, 6.85], [1.95, 7.64], [4.0, 6.9]], 0.26, "#a3a7aa", SHEET, { thick: 0.18, step: 0.04 });
  f.bar(0.25, 6.62, 1.95, 7.22, 0.06, 0.05, "#c9c8c4", { step: 0.06 }); f.bar(1.95, 7.22, 3.75, 6.62, 0.06, 0.05, "#c9c8c4", { step: 0.06 });
  f.win(1.88, 1.75, 3.9, 5.4, { cols: 2, shut: 0.3, sill: true, sillColor: SILL, d: 0.04, st: 0.02, sd: 0.04 }); f.win(1.2, 1.2, 1.02, 2.55, { cols: 2, sill: true, sillColor: SILL, d: 0.04, st: 0.02, sd: 0.04 });
  f.box(2.5, 3.6, 0, 2.62, 0.045, "#cecdc9"); f.box(2.6, 3.5, 0, 2.52, 0.058, "#dddcd8"); f.box(2.6, 3.5, 0, 0.5, 0.07, "#8f9193");
  // The tall gable
  f.shape([[3.95, 5.5], [7.45, 9.26], [10.98, 5.46]], 5.4, 0.02, WHITE); f.verge([[4.0, 5.6], [7.45, 9.34], [11.25, 5.24]], 0.3, "#d6d6d3", TILE, { thick: 0.2, step: 0.07, lift: 0.04 }); f.verge([[4.0, 5.63], [7.45, 9.38], [11.27, 5.26]], 0.34, "#35383a", TILE, { thick: 0.09, lift: 0.1, step: 0.08 });
  f.box(7.2, 7.92, 6.12, 7.02, 0.04, "#4a4f53"); for (const z of [6.4, 6.68]) f.box(7.2, 7.92, z, z + 0.04, 0.07, "#b5b7b8"); f.box(7.14, 7.98, 6.04, 6.12, 0.12, SILL);
  for (const [u, w, z0, z1, more] of [[6.75, 0.84, 3.55, 4.76, {}], [8.14, 0.9, 3.55, 4.76, {}], [5.3, 0.92, 0.9, 2.44, {}], [8.94, 1.76, 0.96, 2.4, { cols: 2, shut: 0.62 }]]) f.win(u, w, z0, z1, { cols: 1, sill: true, sillColor: SILL, d: 0.04, st: 0.02, sd: 0.04, ...more });
  f.door(6.88, 1.06, 0.08, 2.56, "#3d3230", { d: 0.05, panel: "#4a3e3b" }); f.box(6.0, 6.3, 1.1, 1.4, 0.16, "#4b4e50"); f.box(6.04, 6.26, 1.48, 1.84, 0.1, "#d2d3d1");
  // The box that collects the rain between the two roofs, and the pipes
  f.box(4.3, 5.35, 6.08, 6.32, 0.2, GREY); f.bar(3.95, 5.5, 4.9, 6.1, 0.1, 0.16, GREY, { back: 0.06 }); f.pipe(3.88, 0, 5.55, GREY, 0.12); f.pipe(10.85, 0, 5.2, GREY, 0.12); f.pipe(0.02, 0, 6.7, GREY, 0.1);
  // The old plaster on the side
  const s = wall([0, 3.6], [0, 0]), t = wall([-3.14, 3.59], [0, 3.6]); s.box(0, 3.55, 6.2, 6.62, 0.03, "#625f59"); s.box(0.9, 1.15, 2.05, 2.35, 0.12, "#5d5049"); s.box(1.35, 1.65, 1.6, 1.9, 0.03, "#a7a598");
  for (const [k, deep, c] of [[0, 1.5, "#c9c3b3"], [1, 0.7, "#b0aa9b"], [2, 0.3, "#8a857a"]]) for (let i = 0; i < 14; i++) s.box(i * 0.254, (i + 1) * 0.254, 6.2 - deep * (0.5 + 0.8 * chance(i, k)), 6.21, 0.012 + 0.006 * k, c);
  t.shape([[0, 5.62], [3.12, 6.8]], 5.4, 0.02, "#8b887e"); t.verge([[-0.12, 5.76], [3.1, 6.97]], 0.16, "#c6c9ca", SHEET, { thick: 0.16 });
  // The back is a guess
  const e = wall([9.94, 13.49], [4, 13.59]); e.win(1.6, 1.2, 1.0, 2.4); e.door(3.4, 0.95, 0.05, 2.15, "#6a6e70", { pane: "#46515b" }); e.win(4.8, 1.1, 1.0, 2.4); const g = wall([11, 9.43], [3.95, 9.4]); g.shape([[0, 5.5], [3.55, 9.26], [7.05, 5.5]], 4.9, 0.02, WHITE); g.win(3.55, 1.1, 6.0, 7.3, { d: 0.04 }); const h = wall([4.03, 11.77], [-0.53, 11.82]); h.win(1.4, 1.2, 1.0, 2.3); h.door(3.3, 0.95, 0.05, 2.15, "#6a6e70");
  return {
    id: "w348383799", zero: 87.92, name: "Schmale Gasse 3", shapeSources: sources(348383799, GASSE),
    notes: `${HEIGHTS} The street front and the side with the old plaster follow the photo, which looks along the street. The wing in the yard is higher here than in the 3D model, because the photo shows its wall. The flat roof behind and its domes follow the state's aerial photo of 2024, and the windows at the back are estimated.`, sections: b.out,
  };
}

/** Schmale Gasse 5: a tall gable with large slates over a ground floor of brick. */
export function schmale_gasse_5() {
  const b = house(441305.728, 5742270.562, -55.35), { add, wall, roof, pane, chimney, block } = b, BRICK = "#855648", SLATE = "#4b4f54", TILE = "#474b50", LIGHT = "#80848a", DARK = "#2f3133", ring = [[0.13, 7.78], [0, 0], [7.78, 0], [8.11, 8.78], [8.47, 8.77], [8.55, 14.28], [-0.31, 14.15], [-0.42, 10.81], [0.0, 10.8]];
  add(ring, 0, 2.8, BRICK); add(ring, 2.8, 5.5, SLATE);
  const r = roof({ y0: 0, y1: 8.6, left: [-0.25, 5.43], right: [8.1, 5.38], top: [3.9, 9.83], wall: TILE, tile: TILE, tileRight: LIGHT, base: 5.3 }); roof({ y0: 8.6, y1: 14.25, left: [-0.55, 5.36], right: [8.65, 5.0], top: [3.9, 9.8], wall: TILE, tile: TILE, tileRight: LIGHT, base: 4.95 });
  for (const [x, y0, y1, z] of [[-0.32, -0.25, 8.6, 5.42], [8.17, -0.25, 8.6, 5.36], [8.72, 8.6, 14.4, 5.0]]) block(x - 0.07, x + 0.07, y0, y1, z - 0.1, z + 0.03, "#8f9396"); chimney(6.4, 6.1, 0.55, 0.55, 7.0, 8.2, "#c9c8c4"); pane(1.4, 2.1, 5.0, 5.9, ([x]) => r.L(x));
  // The gable: every slate is drawn, and the windows lie between them
  const f = wall([0, 0], [7.78, 0]), L = (z) => 0.05 + Math.max(0, (z - 5.62) * 0.945), R = (z) => 7.74 - Math.max(0, (z - 5.62) * 0.91), holes = [[3.3, 4.2, 6.05, 7.3], [2.0, 2.86, 3.5, 4.75], [3.4, 4.26, 3.5, 4.75], [4.8, 5.68, 3.5, 4.75]], tones = ["#565a5f", "#50545a", "#5c6066", "#666a6f", "#4c5055"];
  f.shape([[-0.02, 5.6], [3.9, 9.75], [7.8, 5.55]], 5.3, 0.02, "#3c3f43"); f.box(0, 7.78, 2.86, 5.5, 0.02, "#3c3f43"); slates(f, (z) => [L(z), R(z)], 2.88, 9.4, tones, { skip: holes });
  for (const [u0, u1, z0, z1] of holes) { f.box(u0, u1, z0, z1, 0.055, "#33363a"); const m = (u0 + u1) / 2; for (const [p, q] of [[u0 + 0.05, m - 0.03], [m + 0.03, u1 - 0.05]]) f.box(p, q, z0 + 0.06, z1 - 0.06, 0.075, "#3a424a", { windows: "glass" }); f.box(u0 - 0.05, u1 + 0.05, z0 - 0.08, z0, 0.12, "#a9acae"); }
  f.verge([[-0.25, 5.43], [3.9, 9.83], [8.1, 5.38]], 0.32, DARK, TILE, { thick: 0.24 });
  // The ground floor under a long grey ledge
  f.rows(0, 7.78, 0.3, 2.72, 0.2, "#96695a", { high: 0.024, d: 0.014 }); f.box(0, 7.78, 0, 0.32, 0.03, "#5e5a57"); f.box(0, 7.78, 2.74, 2.88, 0.05, "#6b4a40"); f.box(1.55, 7.1, 2.74, 2.86, 0.36, "#9b9ea1"); f.box(1.62, 6.95, 2.5, 2.74, 0.26, "#6f7376"); f.box(1.62, 6.95, 2.5, 2.58, 0.3, "#b9bbbb");
  f.door(0.78, 0.86, 0.12, 2.36, "#4b302a", { d: 0.045, panel: "#5a3b33" }); for (const [u, w] of [[2.72, 1.44], [4.9, 1.4]]) { f.box(u - w / 2 - 0.06, u + w / 2 + 0.06, 0.96, 2.42, 0.03, "#6f463b"); f.win(u, w, 1.02, 2.36, { cols: 2, d: 0.045, bar: 0 }); f.box(u - w / 2 - 0.1, u + w / 2 + 0.1, 0.88, 0.98, 0.1, "#6f463b"); } f.pipe(7.4, 0, 5.3, "#8f9396", 0.1);
  // The back is a guess
  const e = wall([8.55, 14.28], [-0.31, 14.15]); e.shape([[0, 5.3], [4.66, 9.72], [8.86, 5.35]], 4.9, 0.02, SLATE); for (const u of [2.0, 6.7]) { e.win(u, 1.2, 1.0, 2.4); e.win(u, 1.1, 3.6, 4.9); } e.door(4.4, 0.95, 0.05, 2.15, "#6a6e70", { pane: "#46515b" }); e.win(4.4, 1.0, 6.2, 7.5, { d: 0.04 });
  return {
    id: "w348383891", zero: 87.88, name: "Schmale Gasse 5", shapeSources: sources(348383891, GASSE),
    notes: `${HEIGHTS} The gable to the street follows the photo, which looks along the street, so widths there are measured at a flat angle. The colors of the two slopes and the chimney follow the state's aerial photo of 2024. The back is estimated.`, sections: b.out,
  };
}

/** Schmale Gasse 7: a low white house under a steep red roof that comes down almost to the door, with one wide dormer. */
export function schmale_gasse_7() {
  const b = house(441310.82, 5742263.328, -55.53), { add, wall, plane, shed, gutter, chimney, pane } = b, W = 10.31, WHITE = "#e7e6e2", TILE = "#a5614f", OLD = "#8f5b4d", NEW = "#bb6c4b", SLATE = "#656b70", PIPE = "#8c9093", knee = [1, 5.55], top = [3.5, 10.05];
  add([[0, 0], [W, 0], [W, 7.05], [0, 6.98]], 0, 3.7, WHITE); add([[0, 3.5], [W, 3.5], [W, 7.05], [0, 6.98]], 3.7, 5, WHITE);
  const lowUp = ([, y]) => 4.15 + 1.4 * y, highUp = ([, y]) => knee[1] + (y - knee[0]) * 1.8, back = ([, y]) => top[1] - (y - top[0]) * 1.42;
  plane([[-0.12, -0.35], [W + 0.1, -0.35], [W + 0.1, 1], [-0.12, 1]], 3.52, lowUp, TILE, TILE); plane([[-0.12, 1], [W + 0.1, 1], [W + 0.1, 3.5], [-0.12, 3.5]], 3.7, highUp, TILE, TILE); plane([[-0.12, 3.5], [W + 0.1, 3.5], [W + 0.1, 7.2], [-0.12, 7.2]], 4.75, back, TILE, OLD);
  plane([[-0.12, 3.38], [W + 0.1, 3.38], [W + 0.1, 3.5], [-0.12, 3.5]], null, (p) => highUp(p) + 0.09, "#c5b3a8", "#c5b3a8");
  // Slopes at the back, with newer tiles on the last one
  add([[3.36, 7], [W, 7.05], [10.33, 8.2], [3.37, 8.2]], 0, 4.4, WHITE); plane([[3.25, 6.9], [W + 0.1, 6.9], [W + 0.1, 8.3], [3.25, 8.3]], 4.3, ([, y]) => 5.0 - (y - 6.9) * 0.32, WHITE, OLD); add([[3.37, 8.2], [8.23, 8.2], [8.24, 13.06], [3.37, 13.06]], 0, 2.9, WHITE); plane([[3.25, 8.25], [8.36, 8.25], [8.36, 13.2], [3.25, 13.2]], 2.85, ([, y]) => 4.5 - (y - 8.25) * 0.29, WHITE, NEW);
  const f = wall([0, 0], [W, 0]); f.box(0, W, 0, 0.3, 0.025, "#cfccc4"); f.box(0, W, 3.42, 3.6, 0.3, "#d6d5d0"); gutter(-0.15, W + 0.12, -0.37, 3.72, "#a9acac");
  // The dormer: slate on its cheeks, a shutter that is half down, and windows without light behind them
  const at = (z) => (z < knee[1] ? (z - 4.15) / 1.4 : knee[0] + (z - knee[1]) / 1.8), d = shed({ at, x0: 2.95, x1: 6.15, y: 0.25, foot: 4.4, eaves: 5.62, top: 7.0, wall: SLATE, side: SLATE, tile: TILE, out: 0.45, over: 0.25 });
  d.box(0.05, 3.15, 4.52, 5.5, 0.03, "#ecebe7"); d.box(0.05, 3.15, 5.5, 5.62, 0.04, "#4a4643"); d.box(0.14, 1.12, 5.08, 5.46, 0.07, "#d9d9d4"); for (const [p, q, z] of [[0.14, 0.58, 5.06], [0.66, 1.12, 5.06], [1.26, 2.06, 5.44], [2.2, 3.06, 5.44]]) d.box(p, q, 4.6, z, 0.052, "#454e55", { windows: "glass" }); d.box(-0.05, 3.25, 4.42, 4.52, 0.1, "#c9c9c4");
  plane([[2.7, -0.2], [6.4, -0.2], [6.4, -0.08], [2.7, -0.08]], 5.5, ([, y]) => 5.66 + (y + 0.2) * 0.67, "#cfc6b8", "#cfc6b8");
  // Ground floor
  f.win(1.1, 1.38, 1.06, 2.46, { cols: 2, shut: 0.68, sill: true, sillColor: "#94675b", d: 0.03, st: 0.02, sd: 0.04 }); f.win(6.3, 1.34, 1.06, 2.5, { cols: 2, sill: true, sillColor: "#94675b", d: 0.03, st: 0.02, sd: 0.04 });
  f.door(3.45, 0.86, 0.1, 2.46, "#a7aaab", { d: 0.035, pane: "#6d777c", panel: "#9a9ea0" }); f.box(2.75, 4.05, 2.5, 2.58, 0.5, "#8d9092"); f.box(2.72, 2.96, 1.22, 1.62, 0.14, "#2f3234"); f.box(4.2, 4.38, 1.98, 2.28, 0.14, "#2f3234"); f.box(2.95, 3.95, 0, 0.12, 0.3, "#a7a49d"); f.pipe(0.1, 0, 3.55, PIPE, 0.12); f.pipe(W - 0.12, 0, 3.55, PIPE, 0.12);
  // Side gables, chimney and back
  const gable = (up) => [[0, 3.75], [1, 5.45], [3.5, 9.9], [6.98, 4.98]].map(up); wall([W, 0], [W, 7.05]).shape(gable((p) => p), 3.6, 0.12, WHITE); wall([0, 6.98], [0, 0]).shape(gable(([y, z]) => [6.98 - y, z]).reverse(), 3.6, 0.13, WHITE); chimney(5.3, 4.5, 0.6, 0.5, 8.2, 10.5, "#9b5a49"); pane(5.6, 6.4, 5.3, 6.0, back);
  const s = wall([W, 0], [W, 7.05]); s.win(5.6, 0.9, 1.1, 2.4); s.win(3.5, 1.0, 5.6, 6.9, { d: 0.14 }); const g = wall([0, 6.98], [0, 0]); g.win(3.5, 1.0, 5.6, 6.9, { d: 0.14 });
  const e = wall([8.24, 13.06], [3.37, 13.06]); e.win(1.3, 1.1, 1.0, 2.2); e.door(3.3, 0.95, 0.05, 2.15, "#6a6e70", { pane: "#46515b" }); const h = wall([3.35, 6.99], [0.01, 6.98]); h.win(1.7, 1.2, 1.0, 2.4); wall([10.33, 8.2], [8.23, 8.2]).win(1.05, 1.0, 1.0, 2.3);
  return {
    id: "w348383973", zero: 87.83, name: "Schmale Gasse 7", shapeSources: sources(348383973, GASSE),
    notes: `${HEIGHTS} The street front follows the photo, which looks along the street, so widths there are measured at a flat angle. The eaves are lower than in the 3D model, because the photo shows them so. The two colors of the tiles, the chimney and the roof window follow the state's aerial photo of 2024. The sides and the back are estimated.`, sections: b.out,
  };
}

/** Schmale Gasse 9: a narrow gable of reddish brown brick with dark eaves. */
export function schmale_gasse_9() {
  const b = house(441317.224, 5742254.054, -55.04), { add, wall, roof, plane, block } = b, W = 6.55, BRICK = "#8d5f51", JOINT = "#9f7364", TILE = "#4c504f", DARK = "#2e2c2c", RED = "#6e483d", GREY = "#8c9093";
  add([[0, 0], [W, 0], [6.57, 7.64], [0.02, 7.64]], 0, 5.6, BRICK); roof({ y0: 0, y1: 7.64, left: [-0.25, 5.57], right: [6.82, 5.57], top: [3.3, 9.19], wall: TILE, tile: TILE, base: 5.45 });
  add([[0.02, 7.64], [4.05, 7.64], [4.07, 18.07], [-0.31, 18.07], [-0.32, 9.54], [0.02, 9.54]], 0, 2.55, "#d8d6d0"); plane([[-0.4, 7.64], [4.15, 7.64], [4.15, 18.15], [-0.4, 18.15]], 2.5, ([, y]) => 3.34 - (y - 7.64) * 0.064, "#d8d6d0", "#75787a");
  for (const x of [-0.32, 6.89]) block(x - 0.07, x + 0.07, -0.25, 7.8, 5.47, 5.6, GREY);
  const f = wall([0, 0], [W, 0]); f.shape([[-0.02, 5.7], [3.3, 9.1], [W + 0.02, 5.7]], 5.4, 0.02, BRICK); f.verge([[-0.25, 5.57], [3.3, 9.19], [6.82, 5.57]], 0.3, DARK, TILE, { thick: 0.24 }); f.box(0, W, 0, 0.35, 0.03, "#6f5a52"); f.rows(0.02, W - 0.02, 0.4, 5.6, 0.22, JOINT, { high: 0.024, d: 0.014 }); for (let z = 5.82; z < 8.9; z += 0.22) f.box(0.2 + (z - 5.7) * 0.976, W - 0.2 - (z - 5.7) * 0.956, z - 0.012, z + 0.012, 0.034, JOINT);
  const window = (u0, u1, z0, z1, more) => { f.box(u0 - 0.06, u1 + 0.06, z0 - 0.02, z1 + 0.2, 0.034, RED); f.win((u0 + u1) / 2, u1 - u0, z0, z1, { cols: 2, d: 0.05, sill: true, sillColor: RED, st: 0.02, sd: 0.04, ...more }); };
  window(0.6, 1.75, 3.76, 5.02, { shut: 0.5 }); window(2.45, 3.45, 3.76, 5.02); window(4.55, 5.6, 3.76, 5.02); window(0.5, 1.6, 1.12, 2.42, { shut: 0.6 }); window(3.95, 4.95, 1.12, 2.42);
  f.box(2.55, 3.6, 0.1, 2.52, 0.034, RED); f.door(3.08, 0.94, 0.1, 2.44, "#5b3b33", { d: 0.05, panel: "#6b483e", over: 0.45 }); f.box(2.5, 3.66, 0, 0.12, 0.3, "#a7a49d"); for (const u of [0.1, W - 0.1]) f.pipe(u, 0, 5.4, GREY, 0.1);
  // The back is a guess
  const e = wall([6.57, 7.64], [0.02, 7.64]); e.shape([[0, 5.65], [3.27, 9.08], [6.55, 5.65]], 5.4, 0.02, BRICK); e.win(3.27, 1.0, 6.3, 7.5, { d: 0.04 }); e.win(1.3, 1.1, 1.0, 2.3); for (const u of [1.6, 4.9]) e.win(u, 1.1, 3.8, 5.0); const h = wall([4.07, 18.07], [-0.31, 18.07]); h.win(1.2, 1.1, 1.0, 2.2); h.door(3.2, 0.95, 0.05, 2.1, "#6a6e70");
  return {
    id: "w348383979", zero: 87.78, name: "Schmale Gasse 9", shapeSources: sources(348383979, GASSE),
    notes: `${HEIGHTS} The gable follows the photo, but it is seen from far along the street, so the widths of the windows are only about right. The next house hides its right end, where a window is a guess, and so is the back.`, sections: b.out,
  };
}

const LINDEN = "Lindenstraße, 1, Oelde, Landkreis Warendorf.jpg";

/** Lindenstraße 6: a long block of brown brick with white bands, shops under a canopy and a plain white gable to the west. */
export function lindenstrasse_6() {
  const b = house(441210.997, 5742241.704, -145.46), { add, block, wall, saddle, pane, chimney } = b, W = 14.18, D = 10.05, LIGHT = "#8f6658", BROWN = "#765a50", WHITE = "#ecebe7", PLAIN = "#d6d5d1", GREY = "#8f9396", NIGHT = "#33373b", TILE = "#69544d", PIPE = "#5d4a43", CUT = 5.75;
  add([[0, 0], [CUT, 0], [CUT, D], [0, D]], 0, 9.5, LIGHT); add([[CUT, 0], [W, 0], [W, D], [CUT, D]], 0, 9.5, BROWN); const r = saddle({ x0: 0, x1: W, front: [0, 9.64], back: [D + 0.1, 9.64], top: [5.05, 12.2], wall: PLAIN, tile: TILE, base: 9.4 });
  // The eaves: a white box that stands out over the street, and a gutter at the back
  block(-0.05, W + 0.04, -0.6, 0, 9.44, 9.58, WHITE); block(-0.05, W + 0.06, -0.66, 0, 9.58, 9.66, GREY); block(0, W, D, D + 0.25, 9.46, 9.64, GREY);
  const f = wall([0, 0], [W, 0]); f.box(0, W, 9.16, 9.6, 0.05, WHITE); f.rows(0, CUT - 0.05, 3.5, 9.16, 0.26, shade(LIGHT, 16), { high: 0.024, d: 0.014 }); f.rows(CUT + 0.05, W, 3.5, 9.16, 0.26, shade(BROWN, 14), { high: 0.024, d: 0.014 });
  f.box(0, CUT - 0.18, 6.4, 6.7, 0.08, WHITE); f.box(CUT + 0.12, W - 0.1, 6.4, 6.7, 0.08, WHITE); f.pipe(CUT - 0.08, 3.3, 9.1, PIPE, 0.1); f.bar(CUT - 0.08, 9.08, 4.85, 9.44, 0.1, 0.3, PIPE, { back: 0.2 });
  // The left part: white windows side by side, with their shutters partly down
  for (const [z0, z1, down] of [[7.76, 9.14, [0.42, 0.42, 0.42, 1]], [4.45, 6.32, [0.34, 0.34, 0.34, 0.34]]]) {
    f.box(0.3, 5.18, z0, z1, 0.035, WHITE); f.box(0.22, 5.26, z0 - 0.08, z0, 0.13, "#d9d8d3");
    for (const [i, [u0, u1]] of [[0.42, 1.52], [1.9, 2.56], [2.96, 3.46], [3.86, 5.08]].entries()) { const m = z1 - 0.06 - (z1 - z0 - 0.12) * down[i]; f.box(u0, u1, m, z1 - 0.04, 0.075, "#dfdfda"); for (let z = m + 0.12; z < z1 - 0.1; z += 0.14) f.box(u0, u1, z, z + 0.024, 0.09, "#c6c6c1"); if (m - z0 > 0.3) f.box(u0 + 0.05, u1 - 0.05, z0 + 0.1, m - 0.04, 0.06, "#6b767d", { windows: "glass" }); }
    for (const u of [1.68, 3.62]) f.box(u - 0.13, u + 0.13, z0, z1, 0.12, WHITE); f.box(2.62, 2.88, z0, z1, 0.1, WHITE);
  }
  for (const u of [1.68, 3.62]) for (const [z0, z1] of [[6.7, 7.68], [3.4, 4.37]]) f.box(u - 0.13, u + 0.13, z0, z1, 0.06, WHITE);
  // The right part: a wide window between two white posts, and narrow dark ones beside them
  for (const [z0, z1, list] of [[7.7, 9.12, [[7.82, 8.5], [11.52, 12.05], [13.38, 13.88]]], [4.52, 6.34, [[5.98, 6.5], [7.82, 8.5], [11.52, 12.05], [13.38, 13.88]]]]) {
    for (const [u0, u1] of list) { f.box(u0, u1, z0, z1, 0.03, "#4a3a34"); f.box(u0 + 0.07, u1 - 0.07, z0 + 0.07, z1 - 0.07, 0.052, NIGHT, { windows: "glass" }); f.box(u0 - 0.03, u1 + 0.03, z0 - 0.07, z0, 0.09, "#55433c"); }
    f.box(8.98, 11.24, z0, z1, 0.03, "#a5a9ab"); for (const [u0, u1] of [[9.08, 9.72], [9.82, 10.42], [10.52, 11.14]]) f.box(u0, u1, z0 + 0.1, z1 - (z0 < 5 ? 0.32 : 0.08), 0.052, "#4b555c", { windows: "glass" }); f.box(8.9, 11.3, z0 - 0.08, z0, 0.12, "#b9bbbb");
  }
  f.box(9.0, 11.22, 6.08, 6.34, 0.07, "#8b8f92"); for (const u of [8.68, 11.38]) f.box(u - 0.07, u + 0.07, 3.45, 9.16, 0.1, WHITE); f.box(8.55, 11.5, 4.28, 4.33, 0.2, "#d2d3d2", { back: 0.14 });
  // Shops under a thin canopy. Their signs stay blank
  f.box(-0.1, W, 3.08, 3.2, 0.7, "#9ea2a4"); f.box(-0.1, W, 3.2, 3.36, 0.62, "#c9cbcb"); f.box(0, W, 3.0, 3.44, 0.03, "#5a4a44"); f.shop(0.3, 5.4, 0.28, 3.0, { n: 3, frame: "#c3c7c9", pane: "#5b676f", over: 0.55 }); f.box(0, 5.5, 0, 0.28, 0.05, "#6d6a66");
  f.box(CUT - 0.2, 7.62, 0, 3.0, 0.025, "#4a3833"); f.door(6.8, 1.0, 0.05, 2.35, "#5c625f", { d: 0.045, pane: "#46515b", over: 0 }); f.box(6.3, 7.3, 2.42, 2.94, 0.045, "#46515b", { windows: "glass" });
  f.shop(7.7, 12.05, 0.66, 3.0, { n: 2, frame: "#8a8480", pane: "#7f8b90" }); f.box(7.65, 12.1, 0.56, 0.68, 0.14, "#d8d6cf"); f.box(7.65, 12.1, 0, 0.56, 0.05, "#6a4e44"); f.box(12.1, 12.6, 0, 3.0, 0.06, "#4e3c36"); f.door(13.02, 0.8, 0.1, 2.9, "#b9bcbc", { d: 0.045, pane: "#7f8b90" }); f.box(13.48, 14.02, 0.66, 3.0, 0.03, "#8a8480"); f.box(13.55, 13.95, 0.74, 2.92, 0.052, "#7f8b90", { windows: "glass" }); f.box(13.46, 14.04, 0, 0.62, 0.06, "#6a4e44"); f.box(14.04, W, 0, 9.16, 0.03, "#dddcd8");
  // The gable to the west is plain, with two round openings
  const s = wall([W, 0], [W, D]); s.box(0, D, 0, 9.5, 0.02, PLAIN); s.shape([[0, 9.6], [5.05, 12.14], [D, 9.6]], 9.4, 0.02, PLAIN); s.verge([[-0.02, 9.62], [5.05, 12.2], [D + 0.1, 9.62]], 0.1, "#7b7672", TILE, { thick: 0.12, step: 0.05 }); for (let z = 0.1; z < 9.3; z += 0.4) s.box(0, 0.12, z, z + 0.2, 0.045, "#e8e7e3"); for (const u of [2.95, 4.2]) s.disc(u, 9.2, 0.09, 0.035, "#3a3a3a", 6); s.box(0.12, D, 0, 0.35, 0.035, "#aeaca6");
  // Chimneys, roof windows and solar panels
  chimney(3.2, 5.4, 0.55, 0.55, 11.4, 13.0, "#7f5a4d"); chimney(8.1, 6.4, 0.5, 0.5, 11, 12.7, "#7f5a4d"); pane(8.3, 10.7, 6.5, 7.6, ([, y]) => r.B(y), { glass: "#c3cbcf" }); for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) pane(11.8 + i * 1.12, 12.88 + i * 1.12, 5.4 + k * 0.94, 6.3 + k * 0.94, ([, y]) => r.B(y), { frame: "#aab0b4", glass: "#26303f" });
  // The back is a guess
  const e = wall([W, D], [0, D]); for (const z of [4.5, 7.6]) for (const u of [1.8, 4.6, 7.4, 10.0, 12.6]) e.win(u, 1.3, z, z + 1.35); for (const u of [1.8, 4.6, 10.0]) e.win(u, 1.3, 1.1, 2.4); e.door(7.4, 1.0, 0.05, 2.2, "#6a6e70", { pane: "#46515b" }); e.box(0, W, 0, 0.3, 0.02, "#8f8c86");
  return {
    id: "w346630564", zero: 88.64, name: "Lindenstraße 6", shapeSources: sources(346630564, LINDEN),
    notes: `${HEIGHTS} The front and the plain gable follow the photo, which looks along the street. The signs of the shops stay blank. The chimneys, the roof window and the solar panels follow the state's aerial photo of 2024, and the back is estimated.`, sections: b.out,
  };
}

/** Lindenstraße 8: a narrow front of dark slate between two brick houses, with six white windows. */
export function lindenstrasse_8() {
  const b = house(441219.674, 5742247.609, -145.76), { add, block, wall, saddle, pane } = b, W = 10.45, SLATE = "#55575b", WHITE = "#f0f0ec", TILE = "#514b49", PLASTER = "#d8d5cd";
  add([[0, 0], [10.5, 0], [10.41, 10], [10.04, 10.02], [10.02, 12.6], [-0.13, 12.6]], 0, 8.9, PLASTER); const r = saddle({ x0: 0, x1: W, front: [-0.2, 9.12], back: [12.8, 9.0], top: [6.4, 11.9], wall: PLASTER, tile: TILE, base: 8.85 }); add([[-0.13, 12.6], [10.02, 12.6], [10.0, 14.69], [7.8, 17.3], [-0.15, 17.23]], 0, 3.2, PLASTER, { roofColor: "#77796c" });
  // The flat dormer toward the yard, as seen from above
  block(1.5, 7.0, 9.0, 12.2, 9.4, 11.1, "#c9c7c1"); block(1.35, 7.15, 8.6, 12.4, 11.1, 11.25, "#8b8e8f"); for (const [x, y] of [[2.65, 3.5], [6.2, 3.5]]) pane(x - 0.45, x + 0.45, y - 0.6, y + 0.6, ([, v]) => r.F(v));
  // The front: slates in narrow rows, windows in groups of three
  const f = wall([0, 0], [10.5, 0]); f.box(0, 10.5, 3.0, 8.95, 0.02, SLATE); f.rows(0, 10.5, 3.05, 8.9, 0.24, "#404246", { high: 0.026, d: 0.034 }); f.box(0, 10.5, 8.94, 9.14, 0.24, WHITE); f.box(-0.02, 10.52, 9.12, 9.26, 0.32, "#54575a");
  for (const [z0, z1, down] of [[6.78, 8.2, [0, 0, 0.2]], [3.76, 5.2, [0, 0, 1]]]) for (const [i, u] of [4.72, 6.6, 8.46].entries()) { f.box(u - 0.86, u + 0.86, z0 - 0.06, z1 + 0.06, 0.05, "#3f4145"); f.win(u, 1.56, z0, z1, { cols: 2, d: 0.062, t: 0.1, frame: WHITE, shut: down[i], shutter: "#e2e2dd" }); f.box(u - 0.86, u + 0.86, z0 - 0.12, z0 - 0.05, 0.14, "#d5d5d0"); }
  // The shop. Signs hide most of it in the photo, so it is a guess
  f.box(0, 10.5, 0, 3.0, 0.02, "#6d6a68"); f.box(0, 10.5, 2.98, 3.1, 0.6, "#9ea2a4"); f.shop(3.9, 10.1, 0.45, 2.7, { n: 3, frame: "#c3c7c9", pane: "#5b676f", d: 0.035 }); f.door(3.1, 1.0, 0.08, 2.5, "#8b8f91", { d: 0.035, pane: "#5b676f" }); f.win(1.3, 1.5, 0.9, 2.5, { d: 0.035 }); f.box(0, 10.5, 0, 0.3, 0.032, "#57534f");
  const e = wall([10.02, 12.6], [-0.13, 12.6]); for (const u of [1.6, 5.0, 8.4]) e.win(u, 1.3, 6.4, 7.8); for (const u of [1.6, 8.4]) e.win(u, 1.3, 3.8, 5.1); e.door(5.0, 1.0, 3.25, 5.4, "#e4e4df", { pane: "#46515b" }); const d = wall([7.0, 12.2], [1.5, 12.2]); for (const u of [1.4, 4.1]) d.win(u, 1.6, 9.75, 10.95); const h = wall([7.8, 17.3], [-0.15, 17.23]); h.win(2, 1.4, 1.0, 2.3); h.door(4.6, 1.0, 0.05, 2.15, "#6a6e70"); h.win(6.6, 1.2, 1.0, 2.3);
  return {
    id: "w346630627", zero: 88.59, name: "Lindenstraße 8", shapeSources: sources(346630627, LINDEN),
    notes: `${HEIGHTS} The slate front with its six windows follows the photo, which looks along the street. Signs hide the ground floor and the next house hides the left end, so both are estimated. The 3D model has only a flat block here, so the slopes, the dormer and the roof windows follow the state's aerial photo of 2024, with an estimated ridge.`, sections: b.out,
  };
}
