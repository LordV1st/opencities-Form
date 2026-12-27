// Houses along Eickhoff, Bahnhofstraße and Poststraße.
import { HEIGHTS, PANE, SASH, ZINC, chance, house, line, shade, sources } from "./oelde-strassen.mjs";

const { PI, cos, max, min, round, sin, sqrt } = Math;
const photo = (name, n = 1) => `${name}, ${n}, Oelde, Landkreis Warendorf.jpg`;

/** Upright boards side by side, cut off along `up` at the top and rounded at the foot. The gaps between them show the wall behind. */
const boards = (f, u0, u1, z0, up, color, { step = 0.25, gap = 0.09, d = 0.05, foot = 0.05 } = {}) => {
  const n = max(1, round((u1 - u0) / step)), s = (u1 - u0) / n;
  for (let i = 0; i < n; i++) { const [a, c] = [u0 + i * s + gap / 2, u0 + (i + 1) * s - gap / 2]; if (max(up(a), up(c)) < z0 + 0.08) continue; f.lean(a, c, z0, max(z0 + 0.04, up(a)), max(z0 + 0.04, up(c)), d, color); if (foot) f.box(a + (c - a) * 0.22, c - (c - a) * 0.22, z0 - foot, z0 + 0.01, d, color); }
};
/** Two leaves of louvred shutters that are closed over a window, in their frame, with a ledge under it. */
const closed = (f, u, w, z0, z1, leaf, slat, { frame = SASH, fr = 0.12, sill = frame, d = 0.05 } = {}) => {
  f.box(u - w / 2 - fr, u + w / 2 + fr, z0 - fr, z1 + fr, d, frame); f.box(u - w / 2 - fr - 0.05, u + w / 2 + fr + 0.05, z0 - fr - 0.1, z0 - fr, d + 0.07, sill);
  f.louvre(u - w / 2, u - 0.012, z0, z1, leaf, { d: d + 0.03, slat, step: 0.125 }); f.louvre(u + 0.012, u + w / 2, z0, z1, leaf, { d: d + 0.03, slat, step: 0.125 });
};
/** A ledge in steps under the eaves: a list of [z0, z1, d]. */
const steps = (f, u0, u1, list, color) => { for (const [z0, z1, d] of list) f.box(u0, u1, z0, z1, d, color); };
/** A slope whose ridge and foot aren't parallel, in strips across it, each a flat plane. `foot` and `top` give [y, z] at x. */
const twisted = (b, x0, x1, foot, top, n, base, color, tile) => { for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map((k) => x0 + ((x1 - x0) * k) / n), up = line(foot((p + q) / 2), top((p + q) / 2)); b.plane([[p, foot(p)[0]], [q, foot(q)[0]], [q, top(q)[0]], [p, top(p)[0]]], base, ([, y]) => up(y), i === 0 || i === n - 1 ? color : tile, tile); } };
/** A lantern on an arm beside a door or window. */
const lantern = (f, u, z, d = 0.4, color = "#26282a") => { f.box(u - 0.02, u + 0.02, z - 0.16, z - 0.12, d, color); f.box(u - 0.09, u + 0.09, z, z + 0.3, d + 0.09, "#c9c6b4", { back: d - 0.09 }); f.box(u - 0.12, u + 0.12, z + 0.3, z + 0.36, d + 0.12, color, { back: d - 0.12 }); f.box(u - 0.06, u + 0.06, z + 0.36, z + 0.46, d + 0.06, color, { back: d - 0.06 }); f.box(u - 0.07, u + 0.07, z - 0.12, z, d + 0.07, color, { back: d - 0.07 }); };

/** Eickhoff 2: a low plastered house with a slate gable toward the church, green shutters and a boarded gable over the door. */
export function eickhoff_2() {
  const b = house(441080.941, 5742041.865, -134.97), { add, block, plane, wall, chimney } = b;
  const PLASTER = "#e4e0d4", OLD = "#cfc8b8", SLATE = "#454b52", ROW = "#363b41", LIGHT = "#565d65", TILE = "#b5573f", NEW = "#c2624a", GREEN = "#2f5a49", LEAF = "#74886a", SLAT = "#cbccbe", WHITE = "#efeeea", GUTTER = "#3c5044";
  const slant = (y) => 17.31 + 0.2315 * y, R = [3.2, 7.55], F = line([-0.35, 3.58], R), back = (x) => 8.12 - 0.135 * (x - 3.7);
  add([[3.5, 0], [17.31, 0], [18.72, 6.09], [3.89, 8.09]], 0, 3.45, PLASTER);
  // The roof. Its back leans a little more toward the gable, because the house narrows there
  for (const [x0, x1, y] of [[3.42, 10.35, -0.35], [10.35, 13.9, 0.05], [13.9, 0, -0.35]]) plane([[x0, y], [x1 || slant(-0.35), y], [x1 || slant(R[0]), R[0]], [x0, R[0]]], 3.4, ([, v]) => F(v), x1 ? OLD : SLATE, TILE);
  twisted(b, 3.42, 18.05, (x) => [back(x) + 0.25, 3.3], () => R, 7, 3.1, PLASTER, TILE); plane([[18.05, R[0]], [18.05, back(18.05) + 0.2], [slant(6.1), 6.1], [slant(6.1), 6.05]], 3.1, ([, y]) => 7.55 - (y - 3.2) * 1.36, SLATE, TILE);
  block(3.42, 18.05, R[0] - 0.09, R[0] + 0.09, 7.4, 7.63, "#a34a36"); chimney(12.4, 3.75, 0.8, 0.6, 6.6, 8.65, "#7d4a3d"); block(12.15, 12.65, 3.55, 3.95, 8.65, 8.85, "#4a4a4b");
  // The narrow part with a flat roof, beside number 4
  add([[0, 0], [3.5, 0], [3.62, 4.3], [0.12, 4.3]], 0, 6.2, "#d6cfbd"); add([[0, -0.06], [3.56, -0.06], [3.68, 4.36], [0.12, 4.36]], 6.2, 6.3, "#76777a"); add([[0.12, 4.3], [3.62, 4.3], [3.89, 8.09], [4.03, 9.23], [0.27, 9.48]], 0, 3, PLASTER, { roofColor: "#77787a" });
  const f = wall([0, 0], [17.31, 0]), g = wall([17.31, 0], [18.72, 6.09]);
  for (const [u, w, z0, z1] of [[0.98, 0.95, 4.35, 5.72], [2.5, 0.9, 4.35, 5.75], [1.05, 1.1, 1.08, 2.75]]) { f.win(u, w, z0, z1, { cols: 2, rows: 2, bar: 0.32, frame: "#e6e5de" }); f.box(u - w / 2 - 0.16, u + w / 2 + 0.16, z0 - 0.13, z0, 0.12, "#8d8778"); }
  f.box(2.12, 3.28, 0.05, 2.75, 0.02, "#6d695f"); f.box(2.3, 3.2, 0.05, 2.7, 0.042, "#8b887e"); f.box(3, 3.16, 2.15, 2.65, 0.06, PANE, { windows: "glass" }); f.pipe(3.45, 0, 3.45, "#8d8a80"); f.box(0, 12, 0, 0.08, 0.03, "#8a867c"); f.box(13.9, 17.31, 0, 0.14, 0.03, "#9d998e");
  // Eaves: a wooden ledge in steps and a green gutter, both cut where the gable over the door stands
  for (const [u0, u1] of [[3.35, 10.33], [13.92, 17.25]]) { steps(f, u0, u1, [[3.08, 3.2, 0.14], [3.2, 3.32, 0.22], [3.32, 3.46, 0.32]], OLD); f.box(u0 - 0.05, u1 + 0.05, 3.46, 3.6, 0.45, GUTTER); }
  // The two windows with open shutters and the one behind closed ones
  for (const u of [5.08, 8.16]) { f.win(u, 1.1, 1, 2.8, { cols: 2, rows: 2, bar: 0.3, sur: WHITE, st: 0.06, sd: 0.05, top: 0.12 }); f.box(u - 0.72, u + 0.72, 2.9, 2.97, 0.12, WHITE); f.box(u - 0.72, u + 0.72, 0.88, 0.97, 0.12, WHITE); f.shutters(u, 1.2, 1.02, 2.78, 0.58, LEAF, { slat: SLAT, step: 0.13, d: 0.07 }); }
  closed(f, 10.48, 1.12, 1, 2.76, LEAF, SLAT, { fr: 0.14 });
  // The door, set back in its green frame
  f.box(12.08, 13.86, 0, 2.86, 0.03, GREEN); f.box(12.02, 13.92, 2.8, 2.9, 0.1, GREEN); f.box(12.3, 13.68, 0.02, 2.66, 0.045, "#dcd9cd"); f.door(12.99, 1.24, 0.06, 2.62, GREEN, { over: 0.5, d: 0.06, leaves: 2, panel: "#e2e2d4" });
  for (const u of [12.68, 13.3]) { f.box(u - 0.2, u + 0.2, 1.08, 2, 0.1, PANE, { windows: "glass" }); f.box(u - 0.16, u + 0.16, 0.24, 0.72, 0.1, GREEN); f.disc(u, 0.48, 0.12, 0.115, "#e2e2d4", 6); } f.box(12.37, 13.61, 2.08, 2.16, 0.12, "#dcd9cd"); f.box(11.95, 13.95, 0, 0.07, 0.35, "#6f6d69");
  // The big window with a green surround
  f.box(14.83, 16.66, 0.58, 2.72, 0.03, GREEN); f.win(15.76, 1.22, 0.62, 2.68, { cols: 2, rows: 2, bar: 0.32, frame: WHITE, d: 0.05, t: 0.08 }); f.box(15.13, 16.39, 1.92, 2.02, 0.12, WHITE); for (const u of [14.98, 16.52]) f.box(u - 0.14, u + 0.14, 0.6, 2.72, 0.1, GREEN);
  f.box(14.7, 16.8, 2.72, 2.95, 0.12, WHITE); f.box(14.6, 16.9, 2.95, 3.03, 0.2, GREEN); f.box(14.5, 17, 3.03, 3.1, 0.28, GREEN); f.box(14.72, 16.78, 0.46, 0.6, 0.18, GREEN);
  // The gable over the door
  const top = 7.12, m = 12.13; block(10.35, 13.9, 0, 2.4, 3.4, 5.78, PLASTER); for (const s of [-1, 1]) b.facet([[m + s * 2.12, 0, 5.9], [m, 0, top], [m, 3, top], [m + s * 2.12, 2.1, 5.9]], 5.72, OLD, NEW);
  block(m - 0.08, m + 0.08, -0.2, 2.95, top - 0.05, top + 0.07, NEW); f.shape([[10.35, 5.72], [m, top - 0.12], [13.9, 5.72]], 5.5, 0.03, "#9d9c8e"); boards(f, 10.35, 13.9, 5.62, (u) => top - 0.22 - Math.abs(u - m) * 0.62, "#dcdacb", { step: 0.17, gap: 0.05, d: 0.07 }); f.box(m - 0.05, m + 0.05, 6.25, 6.4, 0.09, "#4b4b45");
  f.verge([[m - 2.15, 5.86], [m - 1.1, 6.4], [m, top]], 0.24, WHITE, NEW, { thick: 0.18 }); f.verge([[m, top], [m + 1.1, 6.4], [m + 2.15, 5.86]], 0.24, WHITE, NEW, { thick: 0.18 }); block(m + 2.05, m + 2.2, -0.15, 1.9, 5.78, 5.9, GUTTER); for (const u of [11.3, 12.92]) closed(f, u, 0.92, 4.4, 5.42, LEAF, SLAT, { fr: 0.12 });
  // The gable clad in slate
  const h = 3.32, up = (u) => (u < h ? 3.6 + ((u + 0.05) * (7.5 - 3.6)) / (h + 0.05) : 7.5 - ((u - h) * (7.5 - 3.6)) / (6.35 - h)); g.box(0, 6.25, 0, 3.4, 0.03, SLATE); g.shape([[0, 3.6], [h, 7.45], [6.2, 3.75]], 3.3, 0.03, SLATE); g.box(0, 6.25, 0, 0.12, 0.09, "#7a7d80");
  for (let z = 0.3; z < 5.5; z += 0.2) { const l = z > 3.4 ? ((z - 3.4) * (h + 0.05)) / 3.9 : 0, r = z > 3.4 ? 6.2 - ((z - 3.4) * 2.95) / 3.9 : 6.25; g.box(l, r, z, z + 0.03, 0.045, ROW); for (let u = l + 0.15 + (round(z * 5) % 2) * 0.4; u < r - 0.3; u += 0.8) g.box(u, u + 0.2, z + 0.04, z + 0.19, 0.042, LIGHT); }
  for (const u of [1.88, 4.92]) {
    g.under(u - 0.86, u + 0.86, 3.02, (x) => 3.02 + sqrt(max(0, 1 - ((x - u) / 0.86) ** 2)) * 0.72, 10, 0.055, LIGHT); for (const [z, w] of [[3.18, 0.8], [3.34, 0.72], [3.5, 0.56]]) g.box(u - w, u + w, z, z + 0.03, 0.068, ROW);
    g.win(u, 1.06, 1.02, 2.74, { cols: 2, rows: 2, bar: 0.32, sur: WHITE, st: 0.12, sd: 0.08, top: 0.18, d: 0.05 }); g.box(u - 0.74, u + 0.74, 2.92, 2.98, 0.16, WHITE); g.box(u - 0.72, u + 0.72, 0.78, 0.9, 0.15, WHITE); g.shutters(u, 1.32, 0.98, 2.76, 0.48, LEAF, { slat: SLAT, step: 0.13, d: 0.08 });
  }
  for (const u of [2.6, 4.06]) closed(g, u, 1, 4.4, 5.42, LEAF, SLAT, { fr: 0.12 }); g.shape([[1.7, 5.6], [h, 7.4], [4.85, 5.6]], 5.52, 0.05, GREEN); boards(g, 1.7, 4.85, 5.56, (u) => up(u) - 0.1, WHITE, { step: 0.21, gap: 0.075, d: 0.09, foot: 0.07 });
  g.verge([[-0.16, 3.52], [h, 7.6]], 0.34, WHITE, TILE, { thick: 0.3 }); g.verge([[h, 7.6], [6.5, 3.55]], 0.34, WHITE, TILE, { thick: 0.3 }); g.box(h - 0.05, h + 0.05, 6.75, 7.95, 0.4, WHITE, { back: 0.3 }); g.box(h - 0.08, h + 0.08, 7.95, 8.08, 0.43, WHITE, { back: 0.27 }); g.box(h - 0.04, h + 0.04, 8.08, 8.35, 0.39, WHITE, { back: 0.31 });
  g.pipe(0.42, 0, 3.05); g.bar(0.42, 3.05, -0.05, 3.4, 0.09, 0.16, ZINC);
  // The side toward the garden, which no photo shows
  const k = wall([18.72, 6.09], [3.89, 8.09]); for (const u of [2, 5, 11.5]) k.win(u, 1.1, 1, 2.4); k.door(8.2, 1, 0.05, 2.15, GREEN, { pane: PANE });
  return {
    id: "w346630604", zero: 87.83, name: "Eickhoff 2", shapeSources: sources(346630604, photo("Eickhoff 2"), photo("Eickhoff")),
    notes: `${HEIGHTS} The street front and the slate gable follow the photos. The side toward the garden and the low part behind the flat roof are estimated.`, sections: b.out,
  };
}

/** Single bricks that are a little lighter or darker than the rest, spread over a wall. */
const bricks = (f, u0, u1, z0, z1, n, colors, d = 0.014) => { for (let i = 0; i < n; i++) { const u = u0 + chance(i, u1 + 3) * (u1 - u0 - 0.5), z = z0 + round((chance(i + 9, z1) * (z1 - z0 - 0.1)) / 0.15) * 0.15; f.box(u, u + 0.25 + 0.25 * chance(i, 5), z, z + 0.075, d + 0.004 * (i % 3), colors[i % colors.length]); } };

/** Eickhoff 10: a plain brick front with deep windows in concrete frames. */
export function eickhoff_10() {
  const b = house(441120.668, 5742082.343, -134.2), { add, wall, saddle, roof, pane, chimney, gutter } = b;
  const BRICK = "#a5523f", JOINT = "#94483a", TILE = "#5f4a44", CONCRETE = "#74796c", STONE = "#77715f", WOOD = "#6b5a49", WHITE = "#eeeeea", INNER = "#5b6a5d", W = 10.65;
  add([[0, 0], [W, 0], [10.77, 17.43], [2.22, 17.62], [2.74, 7.43], [0, 7.57]], 0, 7.05, BRICK);
  const r = saddle({ x0: 0, x1: W, front: [-0.3, 7.42], back: [7.6, 7.35], top: [3.9, 11.35], wall: BRICK, tile: TILE, tileBack: "#a87b68" });
  roof({ y0: 4.1, y1: 17.5, left: [2.35, 7.2], right: [10.8, 7.2], top: [6.55, 11.3], wall: BRICK, tile: "#6d5148", tileRight: "#a06a57" });
  for (const x of [3.02, 5.39, 7.72, 9.03]) pane(x - 0.4, x + 0.4, 0.15, 1.15, r.F, { glass: "#9fb2bf" }); chimney(5.85, 3.9, 0.6, 0.55, 10.4, 11.95, "#80503f", "#5f5f5e");
  const f = wall([0, 0], [W, 0]); f.rows(0, W, 0.1, 7.1, 0.3, JOINT, { high: 0.024 }); bricks(f, 0, W, 0.3, 7, 90, ["#ae5a45", "#9a4b3b", "#ad6350", "#994a3a"]);
  // Concrete frames, set deep, and upright bricks over them
  for (const [u0, u1] of [[0.38, 1.7], [2.05, 3.42], [3.97, 5.72], [6.33, 7.65], [8, 9.3]]) {
    f.box(u0, u1, 5.74, 6.08, 0.02, "#a9594a"); for (let u = u0 + 0.16; u < u1; u += 0.16) f.box(u, u + 0.03, 5.74, 6.08, 0.034, JOINT);
    f.box(u0, u1, 4.15, 5.74, 0.07, CONCRETE); f.box(u0 + 0.08, u1 - 0.08, 4.22, 5.67, 0.082, INNER); f.win((u0 + u1) / 2 + 0.07, u1 - u0 - 0.3, 4.24, 5.55, { cols: 1, d: 0.094, frame: WHITE, t: 0.08 }); f.box(u0 + 0.22, u0 + 0.28, 4.3, 5.5, 0.12, WHITE);
  }
  for (const [u0, u1, posts, shut, light] of [[0.5, 3.45, [1.42, 2.45], 0.68, "#b4623e"], [6.4, 9.35, [7.4, 8.4], 0.52, "#a9594a"]]) {
    f.box(u0, u1, 2.62, 3.02, 0.02, light); for (let u = u0 + 0.16; u < u1; u += 0.16) f.box(u, u + 0.03, 2.62, 3.02, 0.034, JOINT);
    f.box(u0, u1, 0.87, 2.62, 0.07, CONCRETE); f.box(u0 + 0.08, u1 - 0.08, 0.97, 2.54, 0.082, WOOD); const cuts = [u0 + 0.14, ...posts, u1 - 0.14];
    for (let i = 0; i < 3; i++) { const [p, q] = [cuts[i] + 0.1, cuts[i + 1] - 0.1]; f.win((p + q) / 2, q - p, 1.02, 2.44, { cols: 1, d: 0.094, frame: WHITE, shut, shutter: "#c9cacb" }); for (let z = 2.36; z > 2.44 - 1.42 * shut; z -= 0.12) f.box(p + 0.04, q - 0.04, z, z + 0.025, 0.142, "#adafb1"); }
    for (const u of posts) f.box(u - 0.1, u + 0.1, 0.97, 2.54, 0.2, WOOD); f.box(u0 + 0.08, u1 - 0.08, 0.95, 1.02, 0.16, "#7d7263");
  }
  f.box(4.03, 5.77, 2.62, 3.02, 0.02, "#a9594a"); for (let u = 4.19; u < 5.77; u += 0.16) f.box(u, u + 0.03, 2.62, 3.02, 0.034, JOINT);
  f.box(4.03, 5.77, 0, 2.62, 0.07, CONCRETE); f.box(4.11, 5.69, 0.1, 2.54, 0.082, INNER); f.door(5.12, 1, 0.16, 2.42, "#5d4334", { d: 0.095, panel: "#6d5140" }); f.box(4.2, 4.56, 1.35, 1.72, 0.2, "#8d9290"); f.box(4.03, 5.77, 0, 0.14, 0.3, "#8c8d84");
  for (const u of [0.85, 1.85, 6.9, 8.8]) f.box(u - 0.4, u + 0.4, 0.02, 0.2, 0.02, "#3b3431"); f.box(10.17, 10.21, 0, 7.05, 0.03, "#5a3830");
  f.box(0, 10.2, 7, 7.08, 0.1, STONE); f.box(0, 10.25, 7.08, 7.3, 0.22, STONE); gutter(-0.05, 10.3, -0.32, 7.45, "#66625c"); f.box(10.22, W, 7.02, 7.7, 0.12, "#8a8372"); f.box(10.16, W, 7.7, 7.8, 0.16, "#6f6a5e"); f.pipe(-0.12, 0, 7.2, "#a3aeb2");
  // Sides and back, which no photo shows
  const g = wall([10.77, 17.43], [2.22, 17.62]), s = wall([2.22, 17.62], [2.74, 7.43]); for (const u of [2, 4.3, 6.6]) for (const z of [1, 4.2]) g.win(u, 1.1, z, z + 1.45, { frame: WHITE }); g.win(4.25, 1.1, 7.9, 9.2, { frame: WHITE }); for (const u of [2.5, 6.5]) for (const z of [1, 4.2]) s.win(u, 1.1, z, z + 1.45, { frame: WHITE });
  return {
    id: "w346630621", zero: 88.14, name: "Eickhoff 10", shapeSources: sources(346630621, photo("Eickhoff 10")),
    notes: `${HEIGHTS} The street front follows the photo. The wing behind it follows the outline and the state's aerial photo, and its walls are estimated.`, sections: b.out,
  };
}

/** Eickhoff 8: a gable of red brick with pale joints, white shutters and a small row of teeth between the floors. */
export function eickhoff_8() {
  const b = house(441112.91, 5742074.37, -134.51), { add, block, wall, roof, chimney } = b;
  const BRICK = "#a7503d", JOINT = "#c49a88", TILE = "#4b4d50", SLATE = "#85898d", WHITE = "#ecebe6", SLAT = "#b9bbba", STONE = "#a39a8c", W = 11.67, top = [5.85, 11.9];
  add([[0, 0], [W, 0], [W, 12.15], [0, 11.95]], 0, 7, BRICK); add([[W, 5.4], [15.6, 5.4], [15.67, 17.27], [11.62, 17.83], [W, 12.2]], 0, 6.8, BRICK); add([[0, 11.95], [7.6, 12.1], [7.52, 12.74], [4.22, 12.71], [4.18, 15.99], [0.01, 15.97]], 0, 3.6, BRICK, { roofColor: "#77787a" });
  roof({ y0: 0, y1: 12.1, left: [-0.15, 7.18], right: [W + 0.15, 7.18], top, wall: BRICK, tile: TILE }); roof({ y0: 5.4, y1: 17.5, left: [11.6, 6.8], right: [15.75, 6.85], top: [13.65, 9.85], wall: BRICK, tile: TILE }); chimney(7.2, 10.4, 0.7, 0.7, 10, 12.7, "#7d4438");
  const f = wall([0, 0], [W, 0]), up = (u) => (u < top[0] ? line([0, 7.3], top)(u) : line(top, [W, 7.3])(u));
  f.rows(0, W, 0.15, 7.2, 0.3, JOINT, { high: 0.024 }); for (let z = 7.35; z < 11.2; z += 0.3) { const l = ((z - 7.3) * top[0]) / 4.6; f.box(l + 0.1, W - l - 0.1, z, z + 0.024, 0.012, JOINT); }
  f.box(0, W, 0, 0.14, 0.05, "#4c4a49"); f.box(0, W, 4.24, 4.36, 0.05, BRICK); f.box(0, W, 4.36, 4.46, 0.12, STONE); f.dentils(0, W, 4.12, 4.24, "#b45d49", { step: 0.28, d: 0.06 });
  // Bricks in steps along the edges of the gable, on a strip at each corner
  for (const s of [0, 1]) { const at = (u) => (s ? W - u : u), bar = (p, q, z0, z1, d, c) => f.box(min(at(p), at(q)), max(at(p), at(q)), z0, z1, d, c); bar(0, 0.5, 6.5, 6.6, 0.09, "#b45d49"); bar(0, 0.42, 6.6, 7.3, 0.06, BRICK); for (let i = 0; i < 18; i++) { const u = 0.3 + i * 0.3; bar(u, u + 0.32, up(u) - 0.62, up(u) - 0.42, 0.06, "#b45d49"); bar(u + 0.12, u + 0.32, up(u) - 0.74, up(u) - 0.62, 0.04, "#b45d49"); } }
  f.verge([[0, 7.32], top], 0.08, SLATE, SLATE, { thick: 0.34 }); f.verge([top, [W, 7.32]], 0.08, SLATE, SLATE, { thick: 0.34 }); for (const u of [0, W]) block(u - 0.3, u + 0.3, -0.12, 0.5, 7.1, 7.42, SLATE); block(top[0] - 0.22, top[0] + 0.22, -0.1, 0.35, 11.7, 12.7, "#a0614f"); block(top[0] - 0.32, top[0] + 0.32, -0.18, 0.43, 12.7, 12.95, "#a0614f");
  /** A window under a flat arch of bricks, with white shutters folded back. */
  const window = (u, w, z0, z1, leaf) => { f.hood(u, w + 0.16, z1 + 0.02, 0.1, "#b8604b", { thick: 0.36, d: 0.03, n: 6 }); f.win(u, w, z0, z1, { cols: 2, rows: 1, bar: 0.3, frame: WHITE, d: 0.034 }); f.box(u - w / 2 - 0.1, u + w / 2 + 0.1, z0 - 0.12, z0, 0.1, STONE); f.shutters(u, w + 0.06, z0 - 0.02, z1 + 0.02, leaf, WHITE, { slat: SLAT, step: 0.14, d: 0.07 }); };
  for (const u of [1.36, 4.35, 7.32, 10.31]) { window(u, 1.02, 4.6, 6.3, 0.5); if (u !== 7.32) window(u, 1.3, 0.8, 2.82, 0.6); } for (const u of [4.6, 7.1]) window(u, 0.8, 7.5, 9, 0.42);
  f.hood(7.32, 1.4, 2.78, 0.1, "#b8604b", { thick: 0.36, d: 0.03, n: 6 }); f.door(7.32, 1.25, 0.2, 2.78, "#5b4a3e", { over: 0.5, pane: PANE }); f.box(6.6, 8.04, 0, 0.18, 0.4, STONE);
  for (const [p, q, us] of [[[W, 5.4], [15.6, 5.4], [2]], [[15.6, 5.4], [15.67, 17.27], [2, 5, 8]], [[W, 12.15], [0, 11.95], [6.2, 9.8]]]) { const g = wall(p, q); for (const u of us) for (const z of q[1] === 11.95 ? [4.4] : [1, 4.2]) g.win(u, 1, z, z + 1.4, { frame: WHITE, sur: undefined }); }
  return {
    id: "w346630529", zero: 88.23, name: "Eickhoff 8", shapeSources: sources(346630529, photo("Eickhoff 10"), photo("Eickhoff")),
    notes: `${HEIGHTS} The photos show the left edge of the brick front close by and the rest from far away. So its bricks, shutters and gable follow them, and the number of windows and the door are estimated, as are the sides and the back.`, sections: b.out,
  };
}

/** Eickhoff 12: a white gable with a band between its two floors. */
export function eickhoff_12() {
  const b = house(441125.831, 5742087.655, -134.18), { add, block, wall, roof, chimney } = b;
  const WALL = "#ecebe7", EDGE = "#f4f3f0", TILE = "#9c5f4c", GREY = "#8b8b8a", W = 7.41;
  add([[0, 0], [W, 0], [W, 8.74], [0.02, 8.75]], 0, 5.9, WALL); add([[5.87, 8.73], [8.58, 8.4], [8.62, 11.09], [5.87, 11.12]], 0, 2.9, WALL, { roofColor: "#7c7d7f" });
  const top = [3.7, 10.45]; roof({ y0: 0, y1: 8.75, left: [-0.3, 6.05], right: [7.65, 6.05], top, wall: WALL, tile: TILE, tileRight: "#a96852" }); block(top[0] - 0.09, top[0] + 0.09, -0.4, 8.8, 10.35, 10.55, "#8a5243"); chimney(4.4, 5.6, 0.55, 0.55, 9, 11.2, "#8a5a4c");
  const f = wall([0, 0], [W, 0]); f.verge([[-0.32, 6.05], top], 0.42, EDGE, TILE, { thick: 0.22 }); f.verge([top, [7.68, 6.05]], 0.42, EDGE, "#a96852", { thick: 0.22 }); f.box(0, W, 0, 0.12, 0.03, GREY); f.box(0, W, 3.52, 3.66, 0.07, EDGE);
  for (const u of [0.3, 7.11]) { f.box(u - 0.35, u + 0.35, 5.82, 6.02, 0.3, EDGE); f.box(u - 0.25, u + 0.25, 5.62, 5.82, 0.16, EDGE); }
  /** A window with a rim of plastered bricks. */
  const window = (u, w, z0, z1, more = {}) => { f.box(u - w / 2 - 0.13, u + w / 2 + 0.13, z0, z1 + 0.13, 0.035, EDGE); f.win(u, w, z0, z1, { cols: 1, d: 0.05, frame: "#fafaf8", ...more }); f.box(u - w / 2 - 0.18, u + w / 2 + 0.18, z0 - 0.12, z0, 0.13, GREY); };
  window(1.72, 1.55, 0.82, 2.22, { cols: 2 }); window(4.83, 1.08, 0.8, 2.3); for (const u of [1.5, 5.1]) window(u, 1.08, 3.8, 5, { shut: 0.58, shutter: "#d5d6d5" }); window(3.25, 1.02, 6.42, 8, { cols: 2 });
  for (const u of [1.5, 5.1]) for (let z = 4.35; z < 4.95; z += 0.12) f.box(u - 0.48, u + 0.48, z, z + 0.025, 0.1, "#bdbfbe");
  f.box(5.78, 7.05, 0.08, 2.42, 0.035, EDGE); f.box(5.9, 6.95, 0.08, 2.3, 0.05, "#d9d8d4"); f.door(6.42, 0.95, 0.1, 2.05, "#f7f7f5", { d: 0.062, panel: "#e3e3e0" }); f.box(6, 6.85, 2.1, 2.26, 0.07, PANE, { windows: "glass" }); for (const z of [1, 1.3, 1.6]) f.box(6.45, 6.72, z, z + 0.24, 0.11, PANE, { windows: "glass" }); lantern(f, 5.55, 1.55, 0.25); f.box(5.7, 7.1, 0, 0.1, 0.35, GREY); f.pipe(7.33, 0, 5.9, "#a3aeb2");
  const g = wall([W, 8.74], [0.02, 8.75]), s = wall([0.02, 8.75], [0, 0]); for (const u of [3, 5.6]) for (const z of [1, 3.8]) g.win(u, 1.05, z, z + 1.35); for (const u of [2.2, 6]) for (const z of [1, 3.8]) s.win(u, 1, z, z + 1.35);
  return {
    id: "w346630640", zero: 88.26, name: "Eickhoff 12", shapeSources: sources(346630640, photo("Eickhoff 10")),
    notes: `${HEIGHTS} The white gable follows the photo of the house beside it, which shows all of it from the side. The other walls are estimated.`, sections: b.out,
  };
}

/** A square on its tip, as in a barn door, with a cross of bars. */
const diamond = (f, u, z, r, frame, d) => { for (const [k, c, at] of [[r, frame, d], [r * 0.72, PANE, d + 0.02]]) { f.under(u - k, u + k, z, (x) => z + k - Math.abs(x - u), 2, at, c); for (let i = 0; i < 10; i++) { const x = -k + (i * k) / 5; f.box(u + x, u + x + k / 5, z - (k - Math.abs(x + k / 10)), z, at, c); } } f.box(u - 0.02, u + 0.02, z - r * 0.7, z + r * 0.7, d + 0.035, frame); f.box(u - r * 0.7, u + r * 0.7, z - 0.02, z + 0.02, d + 0.035, frame); };
/** Pale joints of brickwork, in rows, on a stretch of wall. */
const joints = (f, u0, u1, z0, z1, color, step = 0.2) => f.rows(u0, u1, z0, z1, step, color, { high: 0.021, d: 0.011 });

/** Eickhoff 21: a small timber house with a brick gable, and a cat on its ridge. */
export function eickhoff_21() {
  const b = house(441111.523, 5742086.577, 42.7), { add, block, plane, wall, chimney } = b;
  const BRICK = "#c4623f", JOINT = "#d68d6b", PLASTER = "#c96d4c", TIMBER = "#4d463f", TILE = "#b45f4b", WHITE = "#efeeea", EDGE = "#c5cacb", CAT = "#6d7378", W = 6.27, top = [2.88, 8.75];
  const L = line([-0.32, 4.5], top), R = line(top, [6.52, 4.4]);
  add([[0, 0], [W, 0], [5.84, 11.44], [4.67, 11.46], [4.66, 12.03], [3.93, 12.03], [3.96, 9.22], [-0.08, 9.18]], 0, 4.35, PLASTER);
  plane([[-0.32, 0], [top[0], 0], [top[0], 9.4], [-0.4, 9.4]], 4.3, ([x]) => L(x), BRICK, TILE); plane([[top[0], 0], [6.52, 0], [6.16, 9.4], [top[0], 9.4]], 4.25, ([x]) => R(x), BRICK, "#a5543f"); plane([[3.85, 9.4], [6.16, 9.4], [6.05, 11.5], [4.7, 11.5], [4.7, 12.1], [3.85, 12.1]], 4.25, ([x]) => R(x), PLASTER, "#a5543f");
  block(top[0] - 0.09, top[0] + 0.09, -0.25, 9.45, 8.62, 8.84, "#a65441"); chimney(1.1, 5.7, 0.85, 0.7, 5.8, 8.6, "#96523f"); for (const s of [-1, 1]) b.facet([[1.1, 5.35, 8.95], [1.1, 6.05, 8.95], [1.1 + s * 0.42, 6.05, 8.72], [1.1 + s * 0.42, 5.35, 8.72]], 8.7, "#55585a", "#55585a");
  // The cat, walking up to the gable
  const c = (y0, y1, z0, z1, w = 0.07) => block(top[0] - w, top[0] + w, y0, y1, z0, z1, CAT); c(0.62, 1.2, 9.05, 9.24); c(0.44, 0.64, 9.16, 9.36, 0.06); c(0.46, 0.5, 9.36, 9.42, 0.05); for (const y of [0.64, 0.74, 1.06, 1.14]) c(y, y + 0.06, 8.82, 9.08, 0.05); c(1.18, 1.26, 9.16, 9.42, 0.04); c(1.24, 1.32, 9.38, 9.5, 0.04);
  const f = wall([0, 0], [W, 0]), side = wall([-0.08, 9.18], [0, 0]);
  f.box(0, W, 0, 4.4, 0.006, BRICK); joints(f, 0, W, 0.3, 4.4, JOINT); for (let z = 4.55; z < 8.4; z += 0.2) f.box(max(0.02, ((z - 4.5) * 3.2) / 4.25 - 0.32 + 0.05), min(W - 0.02, 6.52 - ((z - 4.4) * 3.64) / 4.35 - 0.05), z, z + 0.021, 0.011, JOINT); f.box(0, W, 0, 0.32, 0.03, "#94826a");
  f.timber({
    posts: [[0.06, 0, 4.4, 0.16], [0.43, 0.32, 3.4, 0.13], [1.86, 0.32, 4.4], [3.45, 0, 4.3], [4.92, 0, 4.35], [6.18, 0, 4.4, 0.2], [2.12, 2.35, 3.4, 0.02], [1.38, 4.4, 6.12, 0.13], [2.58, 4.4, 7.02, 0.16], [3.66, 4.4, 7.02, 0.16], [4.86, 4.4, 6.15, 0.13]],
    rails: [[2.36, 0.1, 6.2, 0.13], [0.9, 0.4, 1.9, 0.1], [3.3, 0.4, 1.86, 0.13], [3.5, 1.9, 3.45, 0.12], [3.3, 3.45, 4.9, 0.13], [3.44, 4.9, 6.2, 0.12], [4.38, 0, 6.27], [5.38, 0.55, 5.5, 0.13], [6.18, 1.15, 4.86, 0.13], [7.02, 1.82, 4.1, 0.13]],
    braces: [[2.3, 7.02, 3.18, 8.2, 0.12], [2.5, 7.95, 3.4, 7.05, 0.12], [5.86, 2.4, 6.14, 3.36, 0.11]],
  }, TIMBER); f.box(3.02, 3.16, 7.08, 7.22, 0.85, "#3d3833");
  /** A window with a wide white frame that stands out a little. */
  const window = (g, u0, u1, z0, z1, more) => { g.box(u0, u1, z0, z1, 0.09, WHITE); g.box(u0 - 0.04, u1 + 0.04, z0 - 0.05, z0 + 0.02, 0.14, WHITE); g.box(u0 - 0.03, u1 + 0.03, z1 - 0.04, z1 + 0.03, 0.12, WHITE); g.win((u0 + u1) / 2, u1 - u0 - 0.24, z0 + 0.12, z1 - 0.12, { frame: "#fbfbf9", d: 0.1, ...more }); };
  window(f, 0.48, 1.74, 0.96, 2.32, { cols: 2 }); window(f, 3.62, 4.82, 0.96, 2.32, { cols: 2 }); window(f, 5.04, 6.08, 0.96, 2.32, { cols: 2 }); window(f, 0.42, 1.88, 3.38, 4.3, { cols: 2, rows: 2 }); window(f, 3.48, 4.9, 3.42, 4.34, { cols: 2, rows: 2 }); window(f, 2.58, 3.66, 5.4, 6.2, { cols: 1 });
  f.box(2.3, 3.52, 0.05, 2.32, 0.09, WHITE); f.door(2.91, 0.94, 0.1, 2.16, "#33312f", { d: 0.1, pane: "#69717a" }); f.box(2.2, 3.6, 0, 0.12, 0.3, "#8a8579"); f.pipe(-0.16, 0, 4.1, "#4c4f51");
  f.verge([[-0.34, 4.5], top], 0.32, EDGE, TILE, { thick: 0.24, under: "#55504a" }); f.verge([top, [6.54, 4.4]], 0.32, EDGE, TILE, { thick: 0.24, under: "#55504a" }); block(-0.42, -0.3, 0, 9.4, 4.32, 4.46, "#4a4643");
  // The plastered side toward the yard
  side.box(0, 9.1, 0, 0.3, 0.02, "#94826a"); side.timber({
    posts: [[0.1, 0, 4.35], [1.15, 0.3, 4.35], [2.2, 0.3, 4.35], [3.3, 0, 4.35], [5.15, 0, 4.35], [6.9, 0, 4.35], [9.05, 0, 4.4, 0.24]], rails: [[3.38, 0, 9.05], [2.34, 0, 9.05], [0.38, 0, 9.05], [4.28, 0, 9.05, 0.12]],
    braces: [[3.42, 3.3, 4.2, 0.5, 0.13], [8.92, 3.3, 7.95, 0.5, 0.15]],
  }, TIMBER); window(side, 3.44, 4.18, 3.46, 4.3, { cols: 2, rows: 3, t: 0.045 }); window(side, 4.4, 5.05, 0.95, 2.26, { cols: 2, rows: 4, t: 0.045 }); window(side, 2.5, 3.18, 0.95, 1.95, { cols: 2, rows: 3, t: 0.045 }); window(side, 6, 6.7, 0.95, 2.2, { cols: 2, rows: 4, t: 0.045 }); lantern(side, 4, 2.42, 0.22, "#dfe0dc");
  const g = wall([W, 0], [5.84, 11.44]); g.box(3.2, 11.4, 0, 4.2, 0.01, "#b9674a"); const k = wall([3.96, 9.22], [-0.08, 9.18]); k.win(1.2, 0.9, 1, 2.2); k.win(2.6, 0.9, 1, 2.2); k.win(2.4, 0.9, 4.9, 6);
  return {
    id: "w346630631", zero: 88.37, name: "Eickhoff 21", shapeSources: sources(346630631, photo("Eickhoff 21")),
    notes: `${HEIGHTS} The gable to the street and the side toward the yard follow the photo. A car and a tree hide their lowest parts, which are estimated, like the back.`, sections: b.out,
  };
}

/** Eickhoff 25: a long black and white timber house with a barn door in its gable and two dormers over the lane. */
export function eickhoff_25() {
  const b = house(441119.275, 5742101.08, 41.17), { add, block, plane, wall, facet } = b;
  const WALL = "#edece7", TIMBER = "#332d29", DARK = "#28221f", TILE = "#b25e44", WHITE = "#f3f2ee", EDGE = "#e4e2db", STONE = "#b4996f", PLINTH = "#c8ad87", W = 7.09, E = 14.64, Z = 22.19, m = 3.45, high = 8.9;
  const RIGHT = line([m, high], [6.5, 5.05]), FLARE = line([6.5, 5.05], [7.48, 4.28]), LEFT = line([0.4, 5.05], [m, high]), FLAREL = line([-0.44, 4.35], [0.4, 5.05]);
  add([[0, 0], [W, 0], [W, E], [-0.04, E]], 0, 4.2, WALL); add([[1.39, E], [W, E], [7.05, Z], [1.37, Z]], 0, 4.2, WALL);
  // The slope over the lane runs on without a break, the other one is shorter at the back
  add([[0.4, 0], [6.5, 0], [6.5, E], [0.4, E]], 4.1, 4.8, WALL); add([[1.7, E], [6.5, E], [6.5, Z], [1.7, Z]], 4.1, 4.8, WALL); plane([[m, 0], [6.5, 0], [6.5, E], [m, E]], 4.76, ([x]) => RIGHT(x), WALL, TILE); plane([[4.2, E], [6.5, E], [6.5, Z + 0.2], [4.2, Z + 0.2]], 4.76, ([x]) => RIGHT(x), WALL, TILE); plane([[6.5, 0], [7.48, 0], [7.48, Z + 0.2], [6.5, Z + 0.2]], 4.12, ([x]) => FLARE(x), TIMBER, TILE);
  plane([[0.4, 0], [m, 0], [m, E + 0.1], [0.4, E + 0.1]], 4.76, ([x]) => LEFT(x), WALL, "#c0694d"); plane([[-0.44, 0], [0.4, 0], [0.4, E + 0.1], [-0.44, E + 0.1]], 4.12, ([x]) => FLAREL(x), TIMBER, "#c0694d"); const back = line([1.1, 4.3], [4.2, RIGHT(4.2)]); plane([[1.1, E], [4.2, E], [4.2, Z + 0.2], [1.1, Z + 0.2]], 4.15, ([x]) => back(x), WALL, "#c0694d");
  block(m - 0.1, m + 0.1, -0.5, E, high - 0.12, high + 0.08, "#a4543d"); block(4.1, 4.3, E, Z + 0.2, RIGHT(4.2) - 0.12, RIGHT(4.2) + 0.08, "#a4543d"); b.chimney(2.2, 14.1, 0.7, 0.7, 6.5, 9.6, "#8a4d3d"); block(7.42, 7.54, -0.3, Z + 0.25, 4.14, 4.27, "#4b4a49"); block(7.05, 7.44, 0, Z, 3.98, 4.13, TIMBER); for (const z of [5.58, 5.7]) block(6.12, 6.16, 0.4, Z - 0.2, z, z + 0.035, "#3e3b39");
  // The two dormers, boarded in black
  for (const y of [8.2, 12.87]) {
    const tip = 8.18, foot = 6.85, half = 1.14, face = 5.98, deep = (z) => m + ((high - z) * 3.05) / 3.85; block(4.9, face, y - 0.8, y + 0.8, 5.5, 6.9, DARK); for (const s of [-1, 1]) facet([[face, y + s * half, foot - 0.06], [face, y, tip], [deep(tip) - 0.1, y, tip], [deep(foot) - 0.1, y + s * half, foot - 0.06]], 6.72, DARK, "#bb634a");
    const g = wall([face, y - half], [face, y + half]); g.shape([[0.1, 6.8], [half, tip - 0.1], [2 * half - 0.1, 6.8]], 6.7, 0.03, DARK); g.verge([[-0.05, foot - 0.04], [half, tip]], 0.22, EDGE, "#bb634a", { thick: 0.18 }); g.verge([[half, tip], [2 * half + 0.05, foot - 0.04]], 0.22, EDGE, "#bb634a", { thick: 0.18 }); g.win(half, 0.92, 5.72, 6.78, { cols: 2, rows: 4, t: 0.055, frame: WHITE, d: 0.05 }); g.box(half - 0.55, half + 0.55, 5.64, 5.72, 0.12, WHITE);
  }
  const f = wall([0, 0], [W, 0]), s = wall([W, 0], [7.05, Z]);
  // The gable with the barn door
  f.shape([[0.95, 7], [m, high - 0.05], [5.95, 7]].map(([u, z]) => [u, min(z, high - 0.1)]).map(([u, z], i) => (i === 1 ? [u, z] : [i ? 4.95 : 1.95, z])), 6.96, 0.045, DARK); for (let u = 2.1; u < 4.9; u += 0.22) f.box(u, u + 0.03, 7, max(7.05, high - 0.2 - Math.abs(u - m) * 1.27), 0.058, "#1f1a18");
  f.timber({
    posts: [[0.1, 0, 4.1, 0.2], [1.1, 0, 4.1], [2.5, 0, 4.1, 0.2], [3.18, 0, 4.1, 0.24], [6.4, 0, 4.1, 0.24], [6.99, 0, 4.2, 0.22], [2.3, 0.9, 1.95, 0.1], [2.3, 3.1, 4, 0.1], [1.9, 4.1, 7], [3.15, 4.1, 7], [4.38, 4.1, 7], [5.6, 4.1, 6.1], [0.75, 4.1, 5.4, 0.15]],
    rails: [[4.06, 0, 7.09, 0.2], [3.1, 0.1, 3.1, 0.13], [1.95, 0.1, 3.1, 0.13], [0.9, 0.1, 3.1, 0.13], [0.16, 0, 3.1, 0.14], [3.55, 3.1, 6.5, 0.22], [5.3, 0.65, 6.25, 0.14], [6.05, 1.3, 1.9, 0.14], [6.05, 4.4, 5.65, 0.14], [6.62, 1.9, 4.4, 0.12], [6.98, 1.75, 5.1, 0.14]], braces: [[6.15, 5.1, 7, 4.2, 0.2], [0.75, 5.1, 0.05, 4.25, 0.2]],
  }, TIMBER); f.dentils(2.2, 5.5, 3.72, 3.95, TIMBER, { step: 1, w: 0.15, d: 0.16 });
  f.box(0.2, 6.9, 0, 0.1, 0.04, PLINTH); f.arch(4.78, 3.2, 0, 2.3, 3.52, 0.05, TIMBER, { n: 12 }); f.arch(4.78, 2.9, 0.05, 2.25, 3.36, 0.07, DARK, { n: 12 }); for (let u = 3.5; u < 6.2; u += 0.24) f.box(u, u + 0.025, 0.08, 2.1, 0.083, "#1b1715"); f.box(3.35, 6.21, 2.06, 2.14, 0.1, "#1b1715"); f.box(4.75, 4.81, 0.08, 3.34, 0.1, "#1b1715");
  for (const u of [4.15, 5.58]) diamond(f, u, 2.72, 0.36, WHITE, 0.09); f.win(5.58, 0.8, 1, 1.72, { cols: 4, rows: 3, t: 0.03, frame: "#4a443f", pane: "#8c9593", d: 0.1 });
  for (const [u0, u1, z0, z1] of [[1.24, 2.16, 1, 1.86], [1.24, 2.16, 3.18, 3.94], [2, 3.05, 5.4, 6.5], [3.26, 4.28, 5.4, 6.5]]) { f.win((u0 + u1) / 2, u1 - u0, z0, z1, { cols: 4, rows: 3, t: 0.05, frame: WHITE, d: 0.05 }); f.box((u0 + u1) / 2 - 0.045, (u0 + u1) / 2 + 0.045, z0, z1, 0.085, WHITE); f.box(u0 - 0.06, u1 + 0.06, z0 - 0.07, z0, 0.12, WHITE); }
  f.verge([[-0.5, 4.3], [0.4, 5.05], [m, high]], 0.55, EDGE, TILE, { thick: 0.3, under: DARK }); f.verge([[m, high], [6.5, 5.05], [7.54, 4.24]], 0.55, EDGE, TILE, { thick: 0.3, under: DARK }); lantern(f, 2.2, 2.45, 0.35);
  // The sign on its iron arm, left blank
  f.box(6.55, 6.6, 3.1, 3.16, 0.85, "#1f2020"); f.box(6.25, 6.9, 3.28, 3.58, 0.3, "#27473a", { back: 0.2 }); f.box(6.4, 6.78, 2.4, 2.98, 0.3, "#27473a", { back: 0.2 }); f.box(6.5, 6.88, 1.05, 1.8, 0.04, "#27473a");
  // The long side on the lane
  s.box(0, Z, 0, 0.14, 0.05, PLINTH); s.timber({
    posts: [[0.09, 0.1, 4.2, 0.2], [2.06, 0.1, 4.2], [4.28, 0.1, 4.2], [5.84, 0.1, 4.2], [7.64, 0.1, 4.2], [9.62, 0.1, 4.2], [12.08, 0.1, 4.2], [14.52, 0.1, 4.2, 0.13], [3.04, 3.15, 4.2, 0.2], [6.44, 3.15, 4.2, 0.11], [10.68, 3.15, 4.2, 0.11], [11.74, 3.15, 4.2, 0.24], [3.14, 1, 2.1, 0.24], [5.48, 1, 2.1, 0.24], [6.62, 1, 2.1, 0.12], [8.5, 1, 2.1, 0.12], [10.86, 1, 2.1, 0.12], [11.84, 1, 2.1, 0.24]],
    rails: [[0.2, 0, 14.6, 0.17], [1.02, 0, 14.55, 0.14], [2.1, 0, 14.55, 0.16], [3.17, 0, 14.55, 0.15]], braces: [[0.12, 2.65, 1.5, 0.25, 0.14], [14.4, 2.75, 13.15, 0.25, 0.14]],
  }, TIMBER); s.dentils(1.4, 14.9, 3.95, 4.15, TIMBER, { step: 1.92, w: 0.16, d: 0.22 });
  for (const [u0, u1, z0, z1] of [[2.2, 3, 1.12, 2.02], [4.42, 5.32, 1.12, 2.02], [6.72, 7.5, 1.12, 2.02], [8.6, 9.48, 1.12, 2.02], [10.96, 11.7, 1.12, 2.02], [2.18, 2.92, 3.26, 4.1], [6.52, 7.46, 3.26, 4.1], [10.76, 11.6, 3.26, 4.1]]) { s.win((u0 + u1) / 2, u1 - u0, z0, z1, { cols: 3, rows: 3, t: 0.05, frame: WHITE, d: 0.05 }); s.box(u0 - 0.03, u1 + 0.03, z0 - 0.06, z0, 0.11, WHITE); }
  for (const u of [16.5, 18.62]) { s.box(u - 0.64, u + 0.64, 0.76, 2.5, 0.05, STONE); s.box(u - 0.7, u + 0.7, 0.82, 0.92, 0.12, STONE); s.win(u, 0.96, 0.96, 2.38, { cols: 3, rows: 3, bar: 0.4, t: 0.05, frame: WHITE, d: 0.07 }); s.box(u - 0.5, u + 0.5, 1.76, 1.84, 0.13, WHITE); }
  for (const u of [6.2, 14.95, 21.7]) lantern(s, u, 2.68, 0.45); s.pipe(0.5, 0, 3.9, "#8f9495"); s.pipe(22.1, 0, 3.9, "#8f9495");
  // The back and the side toward the garden, which no photo shows
  const g = wall([7.05, Z], [1.37, Z]), y = wall([-0.04, E], [0, 0]); g.win(1.6, 1, 1, 2.1, { frame: WHITE }); g.win(4, 1, 1, 2.1, { frame: WHITE }); g.win(2.9, 0.9, 4.9, 5.9, { frame: WHITE }); y.timber({ posts: [2.4, 4.8, 7.2, 9.6, 12].map((u) => [u, 0.1, 4.2]), rails: [[0.2, 0, E], [2.1, 0, E], [3.17, 0, E]] }, TIMBER);
  return {
    id: "w346630608", zero: 88.57, name: "Eickhoff 25", shapeSources: sources(346630608, photo("Eickhoff 25"), photo("Lehmwall")),
    notes: `${HEIGHTS} The gable and the long side follow the photos, where a tree hides the left edge of the gable. The side toward the garden, the back and the chimney are estimated.`, sections: b.out,
  };
}

/** Lehmwall 7, the Heimathaus: a white gable with brown stone frames, a relief over its windows and a lower wing beside it. */
export function lehmwall_7() {
  const b = house(441110.085, 5742130.241, 36.66), { add, block, plane, wall } = b;
  const WALL = "#eeede9", BOARDS = "#45342c", RIM = "#3a2d27", STONE = "#a2835a", PLINTH = "#a98a55", TILE = "#94604f", TIMBER = "#352f2b", WHITE = "#f3f2ee", W = 9.35, m = 2.95, high = 9.15, D = 14.45;
  add([[0, 0], [5.7, 0], [5.6, D], [-1.19, 14.44]], 0, 4.5, WALL); add([[5.7, 0], [W, 0], [9.44, 5.85], [5.7, 5.91]], 0, 4.6, WALL);
  // The ridge of the long house leans a little to the west, like its outline
  b.facet([[m, 0, high], [2.3, D + 0.3, high], [-1.85, D + 0.3, 3.9], [-0.62, 0, 4.6]], 3.8, WALL, "#9d6653"); b.facet([[m, 0, high], [6.55, 0, 4.82], [6.26, D + 0.3, 4.4], [2.3, D + 0.3, high]], 4.3, WALL, TILE); b.facet([[m - 0.09, 0, high + 0.07], [m + 0.09, 0, high + 0.07], [2.39, D + 0.3, high + 0.07], [2.21, D + 0.3, high + 0.07]], high - 0.1, "#87574a", "#87574a");
  const F = line([-0.35, 4.72], [2.92, 8.05]), B = line([2.92, 8.05], [6.2, 4.75]); plane([[3.6, 2.92], [4, 2.92], [W + 0.25, 2.92], [W + 0.25, -0.35], [6.3, -0.35]], 4.55, ([, y]) => F(y), WALL, "#a16a58"); plane([[3.6, 2.92], [W + 0.25, 2.92], [W + 0.25, 6.2], [5.6, 6.2]], 4.55, ([, y]) => B(y), WALL, TILE); block(4.2, W + 0.25, 2.83, 3.01, 7.95, 8.13, "#87574a");
  const f = wall([0, 0], [W, 0]), up = (u) => (u < m ? line([-0.6, 4.55], [m, high])(u) : line([m, high], [6.55, 4.75])(u)); f.box(0, W, 0, 0.47, 0.05, PLINTH); f.box(5.7, 5.74, 0.47, 4.8, 0.02, "#d2d0ca");
  // Dark boards at the top and along the roof
  f.shape([[0.88, 6.45], [m, high - 0.1], [5.12, 6.45]], 6.44, 0.05, BOARDS); f.box(0.95, 5.05, 6.44, 6.54, 0.065, RIM); for (let u = 1.2; u < 4.9; u += 0.24) f.box(u, u + 0.025, 6.54, max(6.6, up(u) - 0.12), 0.063, "#37291f"); f.verge([[-0.95, 4.12], [m, high]], 0.45, RIM, "#9d6653", { thick: 0.34, under: BOARDS }); f.verge([[m, high], [6.75, 4.56]], 0.45, RIM, TILE, { thick: 0.34, under: BOARDS });
  for (const u of [0.6, 5.35]) f.box(u - 0.1, u + 0.1, 5.05, 5.22, 0.4, RIM); f.box(2.6, 3.32, 5.72, 6.3, 0.06, "#8a7048"); f.box(2.68, 3.24, 5.8, 6.22, 0.045, "#6d5638"); f.disc(2.96, 6, 0.16, 0.085, "#93774c", 8); for (let i = 0; i < 5; i++) { const a = PI / 2 + (i * 2 * PI) / 5; f.bar(2.96, 6, 2.96 + 0.22 * cos(a), 6 + 0.2 * sin(a), 0.07, 0.1, "#93774c"); }
  /** A window of six panes in a frame of brown stone. */
  const window = (g, u, w, z0, z1) => { g.box(u - w / 2 - 0.16, u + w / 2 + 0.16, z0, z1 + 0.16, 0.05, STONE); g.box(u - w / 2 - 0.22, u + w / 2 + 0.22, z0 - 0.15, z0, 0.1, STONE); g.win(u, w, z0, z1, { cols: 2, rows: 3, t: 0.07, frame: WHITE, d: 0.062 }); };
  for (const u of [2, 3.98]) { window(f, u, 0.92, 1.35, 2.54); window(f, u, 0.92, 4.26, 5.46); } window(f, 7.75, 0.86, 1.35, 2.54);
  f.box(0.34, 1.16, 0.98, 2.02, 0.1, "#dadcdb"); f.box(0.42, 1.08, 1.06, 1.94, 0.115, "#c9d3cf"); f.pipe(9.2, 0, 4.5, "#6c7072"); f.pipe(0.02, 0, 4.4, "#6c7072");
  // The timber wall along the lane, seen only from the side
  const s = wall([-1.19, 14.44], [0, 0]); s.box(0, 14.49, 0, 0.4, 0.04, PLINTH);
  s.timber({ posts: [0.1, 1.9, 3.7, 5.5, 7.3, 9.15, 11].map((u) => [u, 0.4, 4.4, 0.18]), rails: [[0.5, 0, 11, 0.16], [1.3, 0, 9.2, 0.14], [2.45, 0, 9.2, 0.14], [3.3, 0, 11, 0.16], [4.3, 0, 11, 0.16]], braces: [[0.2, 3.2, 1.8, 0.6, 0.14], [5.6, 3.2, 7.2, 0.6, 0.14]] }, TIMBER);
  s.box(9.25, 10.9, 0.2, 3.22, 0.05, "#2f2825"); for (let u = 9.45; u < 10.85; u += 0.2) s.box(u, u + 0.03, 0.3, 3.15, 0.064, "#221d1a"); window(s, 13.3, 0.92, 1.35, 2.54); for (const u of [2.8, 4.6, 8.2]) s.win(u, 0.8, 1.42, 2.36, { cols: 2, rows: 3, t: 0.05, frame: WHITE });
  const e = wall([W, 0], [9.44, 5.85]), k = wall([5.6, D], [-1.19, 14.44]), y = wall([5.7, 5.91], [5.6, D]); window(e, 2.9, 0.86, 1.35, 2.54); for (const u of [2, 4.8]) window(k, u, 0.92, 1.35, 2.54); window(k, 3.4, 0.92, 4.8, 6); for (const u of [2, 6]) window(y, u, 0.92, 1.35, 2.54);
  e.verge([[-0.36, 4.7], [2.92, 8.05], [6.2, 4.73]], 0.28, "#c9cbc9", TILE, { thick: 0.2 });
  return {
    id: "w346630601", zero: 88.87, name: "Heimathaus Oelde", shapeSources: sources(346630601, photo("Lehmwall")),
    notes: `${HEIGHTS} The gable and the wing beside it follow the photo. The timber wall along the lane is seen only from the side, so its pattern is simplified, and the back is estimated.`, sections: b.out,
  };
}

/** A tall round-arched window with a fan of bars over its crossbar, set back behind a paler reveal. `spring` is where the arch starts. */
const fanlight = (f, u, w, z0, spring, z1, { frame = SASH, reveal = "#c9c6bf", d = 0.02, rows = 2, clear = 0 } = {}) => {
  f.arch(u, w, z0, spring, z1, d, reveal, { n: 6 }); const v = w - 0.3, top = z1 - 0.14; f.arch(u, v, z0 + 0.04, spring, top, d + 0.015, frame, { n: 6 }); f.under(u - v / 2 + 0.07, u + v / 2 - 0.07, spring + 0.06, (x) => spring + sqrt(max(0, 1 - ((x - u) / (v / 2 - 0.07)) ** 2)) * (top - spring - 0.07), 6, d + 0.035, PANE, { windows: "glass" });
  const wide = (v - 0.21) / 2; if (!clear) for (const s of [0, 1]) for (let r = 0; r < rows; r++) { const h = (spring - z0 - 0.2) / rows, a = u - v / 2 + 0.07 + s * (wide + 0.07); f.box(a, a + wide, z0 + 0.12 + r * h, z0 + 0.08 + (r + 1) * h, d + 0.035, PANE, { windows: "glass" }); }
  f.box(u - v / 2 - 0.02, u + v / 2 + 0.02, spring - 0.04, spring + 0.06, d + 0.055, frame); for (const a of [45, 90, 135]) f.bar(u, spring + 0.04, u + cos((a * PI) / 180) * (v / 2 - 0.05), spring + sin((a * PI) / 180) * (top - spring - 0.05), 0.05, d + 0.05, frame);
};
/** A roof whose foot is flatter than the rest, over four corners: `eave`, `kink` and `ridge` are [x0, x1, y0, y1, z], the ridge as [x0, x1, y, z]. */
const flared = (b, eave, kink, ridge, wall, tile, dark = tile) => {
  const [e, k] = [eave, kink].map(([x0, x1, y0, y1, z]) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]), [r0, r1, y, z] = ridge, L = [r0, y, z], R = [r1, y, z];
  for (let i = 0; i < 4; i++) b.facet([e[i], e[(i + 1) % 4], k[(i + 1) % 4], k[i]], eave[4] - 0.18, wall, i % 3 === 0 ? tile : dark);
  for (const [spots, c] of [[[k[0], k[1], R, L], tile], [[k[1], k[2], R], dark], [[k[2], k[3], L, R], dark], [[k[3], k[0], L], tile]]) b.facet(spots, kink[4] - 0.15, c, c);
};
/** A steep dormer clad like the roof, on any side of a house. `at(u, d)` is a spot `u` along the wall and `d` behind it, and `deep(z)` is where the roof has that height. */
const steepDormer = (b, { at, u, half, d, foot, eaves, top, deep, color, light }) => {
  b.add([at(u - half, d), at(u + half, d), at(u + half, deep(eaves) + 0.1), at(u - half, deep(eaves) + 0.1)], foot, eaves, color);
  for (const s of [-1, 1]) b.facet([[...at(u + s * (half + 0.1), d - 0.12), eaves - 0.1], [...at(u, d - 0.12), top], [...at(u, deep(top) + 0.1), top], [...at(u + s * (half + 0.1), deep(eaves) + 0.1), eaves - 0.1]], eaves - 0.2, color, light);
  return b.wall(at(u - half, d), at(u + half, d));
};

/** Poststraße 6: a villa under a tall slate roof, with two bays, stone children on fluted columns and a terrace on its low wing. */
export function poststrasse_6() {
  const b = house(440854.228, 5742292.788, -5.61), { add, block, wall, facet } = b;
  const WALL = "#e1ded7", SHADE = "#aca89f", STONE = "#ae967b", DEEP = "#917d68", SLATE = "#4b5056", LIGHT = "#5d636a", PLINTH = "#82848a", DARK = "#4d4844", WHITE = "#f1f1ee", LEDGE = "#666b70", W = 14.74, B = 11.46, L = -4.04, R = -9.13;
  add([[L, 0], [W, 0], [14.73, B], [L, B]], 0, 8.65, WALL); add([[R, 0.37], [L, 0.38], [L, B], [9.48, B], [9.48, 19.8], [-9.14, 19.79]], 0, 5.8, WALL, { roofColor: "#8d8b85" });
  // The roof: a flat foot far over the walls and steep slate above it
  block(L - 0.75, W + 0.75, -0.8, B + 0.8, 8.5, 8.75, DARK); flared(b, [-4.95, 15.65, -0.9, 12.36, 8.9], [-3.7, 14.4, 0.35, 11.11, 9.75], [1.3, 9.4, 5.73, 17.26], DARK, LIGHT, SLATE); for (const [x0, x1, y0, y1] of [[-5.03, 15.73, -0.98, -0.86], [-5.03, 15.73, 12.32, 12.44], [-5.03, -4.91, -0.9, 12.36], [15.61, 15.73, -0.9, 12.36]]) block(x0, x1, y0, y1, 8.76, 8.92, "#5a5d5f");
  block(9.35, 10.55, 7.4, 8.7, 12.8, 17.9, "#50555b"); block(9.27, 10.63, 7.32, 8.78, 17.9, 18.02, "#3c4044");
  const up = 7.51 / 5.38, side = 7.51 / 5, front = (u, d) => [u, d]; const slates = (g, half) => { for (let z = 11.3; z < 12.3; z += 0.2) g.box(half - (12.5 - z) * 0.5, half + (12.5 - z) * 0.5, z, z + 0.022, 0.15, "#3b4045", { back: 0.1 }); };
  const face = (g, half) => { g.shape([[half - 0.8, 11], [half, 12.5], [half + 0.8, 11]], 10.9, 0.13, SLATE); g.win(half, 0.82, 9.85, 11.05, { cols: 2, frame: WHITE, d: 0.05 }); g.box(half - 0.5, half + 0.5, 9.76, 9.85, 0.12, WHITE); slates(g, half); };
  for (const u of [1.13, 3.94, 6.76, 9.57]) face(steepDormer(b, { at: front, u, half: 0.76, d: 0.3, foot: 9.5, eaves: 11.05, top: 12.58, deep: (z) => 0.35 + (z - 9.75) / up, color: SLATE, light: LIGHT }), 0.76);
  face(steepDormer(b, { at: (u, d) => [W - d, u], u: 5.8, half: 0.8, d: 0.36, foot: 9.5, eaves: 11.05, top: 12.58, deep: (z) => W - 14.4 + (z - 9.75) / side, color: SLATE, light: LIGHT }), 0.8); face(steepDormer(b, { at: (u, d) => [L + d, B - u], u: 5.6, half: 0.8, d: 0.36, foot: 9.5, eaves: 11.05, top: 12.58, deep: (z) => L * -1 - 3.7 + (z - 9.75) / side, color: SLATE, light: LIGHT }), 0.8);
  // Roof windows on both ends
  for (const [y, z] of [[3.75, 12.1], [3.2, 10.2]]) { const e = (h) => 14.4 - (h - 9.75) / side + 0.06, w = (h) => -3.7 + (h - 9.75) / side - 0.06; for (const x of [e, w]) facet([[x(z), y - 0.32, z + 0.05], [x(z), y + 0.32, z + 0.05], [x(z + 0.75), y + 0.32, z + 0.8], [x(z + 0.75), y - 0.32, z + 0.8]], z - 0.1, "#8b9399", "#a9b6bd"); }
  const f = wall([L, 0], [W, 0]), S = (x) => x - L, e = wall([W, 0], [14.73, B]), s = wall([R, 0.37], [L, 0.38]), w = wall([-9.14, 19.79], [R, 0.37]), n = wall([L, B], [L, 0.38]);
  // Plinth and the band that runs around the house
  f.box(0, S(W), 0, 1.02, 0.05, PLINTH); e.box(0, B, 0, 1.02, 0.05, PLINTH); s.box(0, 5.09, 0, 1.02, 0.05, "#5f6064"); w.box(0, 19.42, 0, 1.02, 0.05, "#5f6064"); for (const [g, u1] of [[f, S(W)], [e, B], [s, 5.05], [w, 19.42]]) { g.box(0, u1, 3.84, 3.94, 0.07, STONE); g.box(0, u1, 3.94, 3.99, 0.11, STONE); }
  /** The wedge of stone over an arch. */
  const wedge = (g, u, z, d = 0) => { g.box(u - 0.13, u + 0.13, z, z + 0.22, 0.1 + d, STONE); g.box(u - 0.18, u + 0.18, z + 0.22, z + 0.5, 0.14 + d, STONE); g.box(u - 0.31, u + 0.31, z + 0.5, z + 0.56, 0.26 + d, STONE); g.box(u - 0.28, u + 0.28, z + 0.56, z + 0.7, 0.23 + d, DEEP); };
  const tall = (g, u) => { fanlight(g, u, 1.6, 2.1, 3.92, 4.7, { reveal: SHADE }); g.box(u - 0.86, u + 0.86, 1.9, 2.06, 0.13, STONE); g.box(u - 0.8, u + 0.8, 1.84, 1.9, 0.07, DEEP); for (const k of [-0.72, 0.72]) g.box(u + k - 0.09, u + k + 0.09, 1.58, 1.84, 0.08, STONE); wedge(g, u, 4.66); };
  for (const x of [1.13, 3.94, 6.76, 9.57]) tall(f, S(x)); tall(s, 2.55); for (const u of [1.6, 4.1, 6.55, 9.65, 13.7, 17.85]) tall(w, u);
  /** Two fluted columns, each with a stone child on it. */
  const portal = (x) => {
    const u = S(x); f.box(u - 1.8, u + 1.8, 1.02, 3.84, 0.1, STONE); for (const k of [-1.6, 1.6]) f.box(u + k * 0.98 - 0.16, u + k * 0.98 + 0.16, 1.02, 3.84, 0.16, DEEP); f.box(u - 1.85, u + 1.85, 3.84, 4, 0.18, STONE); f.box(u - 0.8, u + 0.8, 1.02, 3.92, 0.11, WALL);
    for (const k of [-1.4, 1.4]) {
      const [cx, cy] = f.at(u + k, 0.18); b.block(cx - 0.42, cx + 0.42, cy - 0.38, cy + 0.2, 0.98, 1.2, DEEP); b.block(cx - 0.4, cx + 0.4, cy - 0.36, cy + 0.2, 3.84, 4.02, STONE); add(b.ring(cx, cy, 0.34, 12), 1.2, 3.84, STONE); for (let i = -3; i <= 3; i++) { const a = (i * PI) / 8; add(b.ring(cx + 0.33 * sin(a), cy - 0.33 * cos(a), 0.05, 4), 1.35, 3.72, DEEP); }
      const t = k > 0 ? 0.06 : -0.06, body = (x0, x1, y0, y1, z0, z1, c = DEEP) => b.block(cx + x0, cx + x1, cy + y0, cy + y1, z0, z1, c); body(-0.24, 0.24, -0.24, 0.16, 4.02, 4.14, STONE); body(-0.15, -0.02, -0.14, 0.04, 4.14, 4.42); body(0.02, 0.15, -0.14, 0.04, 4.14, 4.42); body(-0.17, 0.17, -0.15, 0.08, 4.4, 4.78); body(-0.26, -0.16, -0.18, 0.02, 4.46, 4.74); body(0.16, 0.26, -0.18, 0.02, 4.46, 4.74); body(-0.12 - t, 0.2 - t, -0.26, -0.14, 4.5, 4.62, STONE); add(b.ring(cx + t / 2, cy - 0.06, 0.15, 8), 4.78, 5.04, DEEP); add(b.ring(cx + t / 2, cy - 0.05, 0.12, 8), 5.04, 5.1, "#7d644b");
    }
  };
  portal(-2.1); portal(12.8); fanlight(f, S(-2.1), 1.5, 2.1, 3.92, 4.7, { reveal: SHADE, d: 0.125 }); f.box(S(-2.95), S(-1.25), 1.92, 2.08, 0.24, STONE); wedge(f, S(-2.1), 4.68);
  // The front door with its iron grille, and the steps up to it
  f.arch(S(12.8), 1.5, 1.05, 3.92, 4.7, 0.125, "#4a3a30", { n: 10 }); f.box(S(12.16), S(13.44), 1.1, 3.75, 0.14, "#5a4436"); for (const x of [12.48, 13.12]) { f.box(S(x) - 0.24, S(x) + 0.24, 1.75, 3.55, 0.155, "#2d2a28"); for (let z = 1.95; z < 3.4; z += 0.32) f.hoop(S(x), z + 0.1, 0.12, 0.03, 0.17, "#7a6650", 8); } f.box(S(12.05), S(13.55), 3.78, 3.92, 0.16, STONE); for (const a of [30, 60, 90, 120, 150]) f.bar(S(12.8), 3.95, S(12.8) + 0.62 * cos((a * PI) / 180), 3.95 + 0.66 * sin((a * PI) / 180), 0.03, 0.15, "#8a7458"); wedge(f, S(12.8), 4.68);
  block(10.95, W + 0.1, -1.35, 0, 0, 1.02, "#5b5a59"); for (let i = 0; i < 5; i++) block(10.95 - (i + 1) * 0.33, 10.95 - i * 0.33, -1.35, -0.06, 0, 0.85 - i * 0.17, "#66645f"); const h = wall([9.2, -1.3], [W, -1.3]); for (const d of [0, -1.15]) { h.bar(0.15, 1.05, 1.8, 1.95, 0.05, d + 0.03, "#8d9396", { step: 1, back: d - 0.03 }); h.box(1.8, 2.9, 1.93, 1.98, d + 0.03, "#8d9396", { back: d - 0.03 }); for (const [u, z] of [[0.25, 0.1], [1.8, 1]]) h.box(u - 0.02, u + 0.02, z, z + 0.93, d + 0.03, "#8d9396", { back: d - 0.03 }); }
  // Upstairs: a strip that stands out over stone brackets, and a bay at each end of it
  block(2.4, 8.2, -0.3, 0, 5.4, 8.5, WALL); for (const [z0, z1, y] of [[6.36, 6.46, 0.36], [6.46, 6.56, 0.42]]) block(2.4, 8.2, -y, 0, z0, z1, STONE); const mid = wall([2.4, -0.3], [8.2, -0.3]);
  /** A window with a crossbar and small panes, set back in the wall. */
  const small = (g, u, v, z0, z1, { d = 0.02, reveal = SHADE, cols = 4 } = {}) => { g.box(u - v / 2 - 0.1, u + v / 2 + 0.1, z0 - 0.02, z1 + 0.08, d, reveal); g.win(u, v, z0, z1, { cols, rows: 2, bar: 0.3, t: 0.045, frame: WHITE, d: d + 0.013 }); g.box(u - 0.05, u + 0.05, z0, z1, d + 0.05, WHITE); g.box(u - v / 2, u + v / 2, z0 + (z1 - z0) * 0.68, z0 + (z1 - z0) * 0.73, d + 0.06, WHITE); };
  small(mid, 1.64, 1.2, 6.62, 8.35); small(mid, 4.12, 1.2, 6.62, 8.35); for (const x of [3.05, 5.3, 7.55]) b.block(x - 0.09, x + 0.09, -0.62, 0, 8.25, 8.5, DARK);
  const bay = (x) => {
    const [x0, x1, y] = [x - 1.3, x + 1.3, -0.75]; block(x0, x1, y, 0, 5.5, 8.62, WALL); block(x0 + 0.2, x1 - 0.2, y + 0.2, 0, 5.36, 5.5, WALL); for (const [z0, z1, o] of [[6.36, 6.46, 0.06], [6.46, 6.58, 0.12], [8.5, 8.6, 0.08]]) block(x0 - o, x1 + o, y - o, 0, z0, z1, STONE); for (const k of [-0.95, 0.95]) { block(x + k - 0.13, x + k + 0.13, -0.6, 0, 5.12, 5.36, STONE); block(x + k - 0.13, x + k + 0.13, -0.35, 0, 4.98, 5.12, DEEP); }
    block(x0 - 0.03, x1 + 0.03, y - 0.05, 0, 8.6, 8.86, SHADE); const g = wall([x0, y], [x1, y]); g.dentils(0, 2.6, 8.76, 8.84, "#8c877e", { step: 0.2, d: 0.09 }); g.box(0, 2.6, 6.58, 8.5, 0.01, "#b5b0a7"); for (const u of [0.32, 2.28]) { g.box(u - 0.27, u + 0.27, 6.58, 8.5, 0.05, "#bbb6ac"); g.box(u - 0.16, u + 0.16, 6.72, 8.36, 0.065, SHADE); g.box(u - 0.11, u + 0.11, 6.78, 8.3, 0.078, "#bbb6ac"); } small(g, 1.3, 1.22, 6.68, 8.38, { reveal: "#928e86" });
    for (const q of [wall([x0, 0], [x0, y]), wall([x1, y], [x1, 0])]) { q.box(0, 0.75, 6.58, 8.5, 0.01, "#a19c93"); q.win(0.38, 0.4, 6.66, 8.36, { cols: 1, rows: 2, bar: 0.3, t: 0.05, frame: WHITE, d: 0.03 }); }
  };
  bay(1.13); bay(9.57); for (const x of [2.55, 3.94, 6.76, 8.1]) block(x - 0.12, x + 0.12, -0.28, 0, 5.2, 5.4, DEEP);
  f.pipe(0.12, 0, 8.3); e.pipe(0.78, 0, 8.3); e.pipe(11.3, 0, 8.3); for (let u = 0.4; u < 18.6; u += 0.62) if (![1.13, 9.57].some((x) => Math.abs(S(x) - u) < 1.45)) f.box(u - 0.05, u + 0.05, 8.4, 8.52, 0.6, "#3b3734"); for (let u = 0.3; u < 11.3; u += 0.62) e.box(u - 0.05, u + 0.05, 8.4, 8.52, 0.6, "#3b3734");
  // The side with its own door under a carved arch
  for (const u of [2.68, 6.1, 7.65]) small(e, u, 1.05, 6.55, 8.28); e.box(3.68, 4.75, 2, 3.6, 0.02, SHADE); e.win(4.2, 0.9, 2.06, 3.52, { cols: 2, rows: 2, frame: WHITE, d: 0.034 }); e.box(10.05, 11.02, 2.22, 3.05, 0.02, SHADE); e.win(10.5, 0.8, 2.26, 2.98, { cols: 4, rows: 2, t: 0.045, frame: WHITE, d: 0.034 });
  for (const u of [5.55, 7.18]) e.box(u - 0.3, u + 0.3, 1.02, 3.7, 0.1, STONE); e.box(5.08, 7.65, 3.7, 3.86, 0.16, STONE); e.box(5, 7.73, 3.86, 4, 0.24, STONE); e.box(5.85, 6.88, 1.05, 3.7, 0.04, DEEP); e.door(6.36, 0.86, 1.1, 3.6, "#463a35", { d: 0.055, panel: "#554640" }); e.arch(6.36, 1.86, 4, 4.05, 5.05, 0.1, STONE, { n: 12 }); fanlight(e, 6.36, 1.2, 3.98, 4.02, 4.72, { reveal: DEEP, d: 0.115, clear: 1 }); for (const u of [5.3, 7.42]) e.disc(u, 4.14, 0.17, 0.16, STONE, 6); e.box(6.12, 6.6, 4.98, 5.12, 0.16, STONE); lantern(e, 7.42, 3.05, 0.28); e.box(5, 7.8, 0, 1.02, 0.9, "#8b8b89"); for (let i = 0; i < 4; i++) e.box(7.8 + i * 0.33, 8.13 + i * 0.33, 0, 0.82 - i * 0.2, 0.9, "#8b8b89");
  // The terrace on the low wing: piers, a dark ledge and iron railings between them
  const parapet = (g, piers) => { for (const [u0, u1] of piers) { g.box(u0, u1, 5.7, 6.72, 0.012, WALL, { back: -0.55 }); g.box(u0 - 0.1, u1 + 0.1, 6.72, 6.88, 0.12, LEDGE, { back: -0.66 }); } for (let i = 0; i + 1 < piers.length; i++) { const [p, q] = [piers[i][1], piers[i + 1][0]]; g.box(p - 0.14, q + 0.1, 5.8, 5.98, 0.11, LEDGE, { back: -0.4 }); g.box(p, q, 6.66, 6.7, -0.1, "#3f4346", { back: -0.16 }); g.box(p, q, 6.06, 6.09, -0.1, "#3f4346", { back: -0.16 }); const k = round((q - p) / 0.42); for (let j = 1; j < k; j++) { const u = p + (j * (q - p)) / k; g.box(u - 0.01, u + 0.01, 6.09, 6.66, -0.11, "#3f4346", { back: -0.14 }); } } };
  parapet(w, [[0, 0.95], [2.75, 3.5], [5.2, 5.95], [7.8, 8.9], [11.65, 12.4], [15.15, 15.9], [18.5, 19.42]]); parapet(s, [[0, 0.9], [4.3, 5.05]]);
  // Upstairs behind the terrace
  small(n, B - 1.75, 1.35, 6.4, 8.25, { cols: 3 }); n.win(B - 3.3, 0.7, 5.9, 8.05, { cols: 2, rows: 2, bar: 0.25, frame: WHITE }); block(L - 0.55, L, 4.5, 7.6, 5.8, 8.6, WALL); block(L - 0.6, L, 4.45, 7.65, 8.35, 8.62, SHADE); const q = wall([L - 0.55, 7.6], [L - 0.55, 4.5]); small(q, 1.55, 1.3, 6.4, 8.2); n.win(1.6, 0.9, 6.4, 8.05, { cols: 2, rows: 2, bar: 0.3, frame: WHITE });
  // The back, which no photo shows
  const k = wall([14.73, B], [9.48, B]), o = wall([9.48, 19.8], [-9.14, 19.79]), v = wall([9.48, B], [9.48, 19.8]); k.win(2.6, 1.1, 6.6, 8.2, { rows: 2, bar: 0.3 }); for (const u of [1.2, 4.6]) v.win(u, 0.95, 2.1, 4.1, { rows: 1, bar: 0.4, frame: WHITE }); for (let u = 2; u < 18; u += 3.4) o.win(u, 1.1, 2.1, 3.9, { rows: 2, bar: 0.3, frame: WHITE }); o.box(0, 18.62, 5.68, 5.86, 0.1, LEDGE); v.box(0, 8.3, 5.68, 5.86, 0.1, LEDGE); const back = wall([W, B], [L, B]); for (const u of [7, 10, 13, 16]) small(back, u, 1.05, 6.5, 8.2);
  return {
    id: "w348380729", zero: 94.4, name: "Poststraße 6", shapeSources: sources(348380729, photo("Poststraße 6"), photo("Poststraße 6", 2)),
    notes: `${HEIGHTS} The street front, both ends and the terrace follow the two photos. The map draws only one shallow bay at the west end, but the photos show two over the arched windows, so they stand where the photos have them. The stone figures are simplified, and the back is estimated.`, sections: b.out,
  };
}

/** A small round lump of plaster, from two flat boxes. */
const lump = (f, u, z, r, d, color) => { f.box(u - r, u + r, z - r * 0.45, z + r * 0.45, d, color); f.box(u - r * 0.55, u + r * 0.55, z - r, z + r, d, color); };
/** Art Nouveau ornaments of plaster: a row of leaves on a stem, a shell under a sill, and a mask with rolled horns that stands on the corner of two walls. `s` says to which side of the corner it goes. */
const leaves = (f, u0, u1, z, color, d = 0.09) => { const n = max(2, round((u1 - u0) / 0.17)); f.box(u0, u1, z - 0.03, z + 0.05, d, color); for (let i = 0; i <= n; i++) { const r = 0.07 + 0.06 * chance(i, round(u0 * 9)); lump(f, u0 + ((u1 - u0) * i) / n, z + 0.05 + 0.07 * sin(i * 2.1), r, d + 0.013 + (i % 3) * 0.012, color); } };
const shell = (f, u, z, color) => { for (const [k, down, r] of [[0, 0.13, 0.15], [-0.2, 0.09, 0.11], [0.2, 0.09, 0.11], [-0.36, 0.05, 0.07], [0.36, 0.05, 0.07]]) lump(f, u + k, z - down, r, k ? 0.08 + Math.abs(k) * 0.06 : 0.12, color); };
const mask = (f, u, s, color, dark) => {
  const box = (p, q, z0, z1, d, c = color) => f.box(min(u + s * p, u + s * q), max(u + s * p, u + s * q), z0, z1, d, c);
  f.hoop(u + s * 0.42, 7.06, 0.24, 0.14, 0.1, color, 8); lump(f, u + s * 0.42, 7.06, 0.09, 0.09, color); box(0.02, 0.4, 7.22, 7.34, 0.115); box(0, 0.16, 6.84, 7.44, 0.17); box(0, 0.09, 7.44, 7.62, 0.13); box(0.05, 0.13, 7.08, 7.14, 0.184, dark); box(0.13, 0.4, 6.72, 6.92, 0.09); lump(f, u + s * 0.46, 6.74, 0.1, 0.13, color);
  for (const [p, q, z0, z1] of [[0.1, 0.36, 6.2, 6.74], [0.12, 0.38, 5.86, 6.2], [0.16, 0.34, 5.74, 5.86]]) box(p, q, z0, z1, 0.07); lump(f, u + s * 0.25, 5.72, 0.09, 0.085, color); for (let i = 0; i < 5; i++) f.bar(u + s * (i % 2 ? 0.1 : 0.01), 5.5 + i * 0.27, u + s * (i % 2 ? 0.01 : 0.1), 5.77 + i * 0.27, 0.05, 0.11, color); f.hoop(u + s * 0.13, 5.37, 0.12, 0.05, 0.09, color, 6);
};

/** Poststraße 9: a red corner house with cream ornaments and a tall bent gable over its cut corner. */
export function poststrasse_9() {
  const b = house(440828.002, 5742279.160, -143.18), { add, block, facet, wall } = b;
  const RED = "#b8492f", CREAM = "#d5c8a8", ROUGH = ["#cabb98", "#bfae8a", "#d3c6a5"], DARK = "#a3967b", GROOVE = "#963a26", TILE = "#5c5f62", SUN = "#6d6864", PLINTH = "#7b7d76", GREY = "#a19c90", GUTTER = "#4c4b49", WHITE = "#f3f3f0", N = 10.22, H = 10.13;
  const rest = [[3.34, 0], [9.39, 8.13], [-2.07, 16.67], [-6.4, 11.89], [-4.56, 10.23], [-7.62, 6.81], [0, 0]]; add([...rest, [1, 0], [1, 0.55], [2.42, 0.55], [2.42, 0]], 0, 3.32, RED); add(rest, 3.32, 8.02, RED);
  // The roof over the cut corner, with a lower end toward the yard
  const A = [1.2, 7.3, 14.06], B = [-3.8, 11.28, 14.06]; facet([[-0.15, -0.4, 8.05], [3.54, -0.4, 8.05], A], 7.95, GUTTER, TILE); facet([[3.54, -0.4, 8.05], [9.95, 8.21, 8.05], A], 7.95, GUTTER, TILE); facet([[-8, 6.61, 8.05], [-0.15, -0.4, 8.05], A, B], 7.95, GUTTER, TILE); facet([[9.95, 8.21, 8.05], [0.15, 15.5, 8.05], B, A], 7.95, GUTTER, SUN);
  facet([[0.15, 15.5, 8.05], [-1.92, 17.06, 8.05], [-5.41, 13.2, 13.28], [-3.15, 11.75, 13.28]], 7.95, RED, SUN); facet([[-5.41, 13.2, 13.28], [-3.15, 11.75, 13.28], [-4.66, 10.33, 11.3], [-6.5, 12, 11.3]], 7.95, RED, TILE);
  // The bent gable
  const G = [[-0.12, 8.02], [0.72, 10.66], [1.66, 11.15], [2.58, 10.62], [3.46, 8.02]]; for (const [i, y] of [[0, 3.1], [1, 3.6], [2, 3.6], [3, 3.1]]) { const [[p, z], [q, w]] = [G[i], G[i + 1]]; facet(i === 0 ? [[p, -0.1, z], [q, -0.1, w], [q, y, w]] : i === 3 ? [[p, -0.1, z], [q, -0.1, w], [p, y, z]] : [[p, -0.1, z], [q, -0.1, w], [q, y, w], [p, y, z]], 7.95, "#8e877b", TILE); }
  const f = wall([0, 0], [3.34, 0]), n = wall([-7.62, 6.81], [0, 0]), w = wall([3.34, 0], [9.39, 8.13]); f.shape(G.map(([u, z]) => [u, z - 0.05]), 7.98, 0.11, "#8e877b"); f.shape([[0, 8.02], [0.79, 10.55], [1.66, 11], [2.51, 10.51], [3.34, 8.02]], 7.98, 0.13, CREAM); f.shape([[0.16, 8.02], [0.9, 10.42], [1.66, 10.82], [2.4, 10.38], [3.18, 8.02]], 7.98, 0.145, RED);
  f.win(1.67, 1.1, 8.65, 10.05, { cols: 1, d: 0.17, sur: CREAM, st: 0.13, sd: 0.19, top: 0.15, shut: 1, shutter: "#e3e3df" }); f.box(0.98, 2.38, 8.47, 8.63, 0.24, DARK); for (let z = 8.78; z < 10; z += 0.12) f.box(1.15, 2.19, z, z + 0.022, 0.255, "#c2c3c0"); for (let i = 0; i < 9; i++) f.bar(1.16 + i * 0.113, i % 2 ? 8.88 : 8.7, 1.273 + i * 0.113, i % 2 ? 8.7 : 8.88, 0.03, 0.27, "#f6f6f2", { step: 1 });
  // Plinth, band and cornice around the three street walls
  for (const [g, long, u0, u1] of [[f, 3.34, 1, 2.45], [n, N, 9, 9], [w, H, 9, 9]]) {
    for (const [p, q] of long < 4 ? [[0, u0], [u1, long]] : [[0, long]]) { g.box(p, q, 0, 0.56, 0.04, PLINTH); g.stones(p, q, 0.02, 0.54, ["#85877f", "#777971", "#8f9188"], { high: 0.27, long: 0.55, d: 0.055 }); g.box(p, q, 0.55, 0.67, 0.1, "#6f716c"); }
    g.box(0, long, 4.94, 5.04, 0.07, DARK); g.box(0, long, 5.04, 5.12, 0.13, "#b7a98c"); g.box(0, long, 5.12, 5.19, 0.18, DARK); g.box(0, long, 7.62, 7.94, 0.2, GREY); g.box(0, long, 7.78, 7.96, 0.32, GREY); g.box(-0.05, long + 0.05, 7.96, long < 4 ? 8.02 : 8.12, long < 4 ? 0.34 : 0.43, GUTTER);
  }
  // Smooth and rough stones in turn at the corners
  const corner = (g, u, s, smooth, rough) => { for (let i = 0; i < 9; i++) { const z = 0.7 + i * 0.47, k = i % 2 ? rough : smooth, [p, q] = [min(u, u + s * k), max(u, u + s * k)]; if (i % 2) { g.box(p, q, z - 0.02, z + 0.44, 0.06, ROUGH[1]); g.stones(p, q, z - 0.02, z + 0.44, ROUGH, { high: 0.22, long: 0.2, d: 0.075 }); } else g.box(p, q, z, z + 0.43, 0.05, CREAM); } };
  corner(f, 0, 1, 0.5, 0.36); corner(f, 3.34, -1, 0.5, 0.36); for (const [g, near, s, far] of [[n, N, -1, 0], [w, 0, 1, H]]) { corner(g, near, s, 0.46, 0.74); corner(g, far, -s, 0.42, 0.55); for (let i = 1; i < 9; i++) { const z = 0.68 + i * 0.47, [p, q] = [0.45, (g === n ? N : H) - 0.45]; g.box(p, q, z - 0.012, z + 0.014, 0.012, GROOVE); } }
  mask(f, 0, 1, CREAM, DARK); mask(f, 3.34, -1, CREAM, DARK); mask(n, N, -1, CREAM, DARK); mask(w, 0, 1, CREAM, DARK);
  // The front: a window with ears, and the white door under a flat arch
  f.win(1.68, 0.93, 5.22, 7.02, { cols: 2, bar: 0.32, frame: WHITE, sur: CREAM, st: 0.22, sd: 0.07, top: 0.32, d: 0.02 }); for (const u of [1.02, 2.34]) f.box(u - 0.08, u + 0.08, 7.08, 7.34, 0.085, CREAM); leaves(f, 1.05, 2.3, 7.41, CREAM, 0.06);
  f.under(0.47, 2.93, 3.3, (x) => 3.52 + 0.4 * (1 - ((x - 1.7) / 1.23) ** 2), 14, 0.05, CREAM); for (const [p, q] of [[0.47, 0.74], [2.66, 2.93]]) f.box(p, q, 2.88, 3.31, 0.05, CREAM); f.under(0.73, 2.67, 3.3, (x) => 3.34 + 0.34 * (1 - ((x - 1.7) / 0.97) ** 2), 12, 0.062, RED);
  block(1, 1.05, 0.02, 0.55, 0.6, 3.32, "#ddd6c4"); block(2.37, 2.42, 0.02, 0.55, 0.6, 3.32, "#ddd6c4"); const o = wall([0, 0.55], [3.34, 0.55]); o.box(1, 2.42, 0.6, 3.32, 0.01, "#c7bda6"); o.door(1.71, 1.3, 0.72, 2.72, WHITE, { d: 0.022, panel: "#ebebe8" }); o.box(1.5, 1.53, 0.74, 2.7, 0.06, "#c6c7c5"); o.box(1.06, 2.36, 2.72, 3.28, 0.022, "#dfdfdb"); o.box(1.06, 2.36, 2.7, 2.78, 0.05, "#c9cac7"); o.disc(1.24, 3.03, 0.11, 0.05, "#56534b", 8); o.box(1.62, 1.68, 1.55, 1.8, 0.08, "#8d9294"); f.box(0.45, 0.92, 1.24, 1.56, 0.08, "#a7998f");
  block(1.02, 2.4, 0.38, 0.56, 0, 0.7, "#4d4e4d"); for (let i = 0; i < 3; i++) block(1 - i * 0.04, 2.42 + i * 0.04, 0.2 - i * 0.19, 0.4, 0, 0.52 - i * 0.17, "#4d4e4d"); block(1.12, 1.17, -0.1, -0.05, 0.1, 1.42, "#5a5e60");
  // Both side walls: a window with a tall panel and a pair under one arch, and vines over the windows upstairs
  for (const [g, at] of [[n, (u) => N - u], [w, (u) => u]]) {
    const one = 2.88, two = [6.5, 8.36], mid = 7.43; g.box(at(one) - 0.98, at(one) + 0.98, 2.36, 3.6, 0.04, CREAM); g.box(at(one) - 0.7, at(one) + 0.7, 3.6, 4.7, 0.055, "#dbcfb1"); g.box(at(one) - 0.34, at(one) + 0.34, 3.64, 3.84, 0.067, RED); for (const k of [-0.22, 0, 0.22]) lump(g, at(one) + k, 3.74, 0.075, 0.08, CREAM);
    g.lean(at(one) - 1.02, at(one) - 0.7, 3.5, 3.62, 4.2, 0.052, CREAM); g.lean(at(one) + 0.7, at(one) + 1.02, 3.5, 4.2, 3.62, 0.052, CREAM); for (const s of [-1, 1]) { for (const [k, z, r] of [[1.08, 3.48, 0.1], [1.14, 3.24, 0.09], [1.06, 3, 0.1], [0.8, 4.42, 0.06], [0.78, 4.6, 0.07]]) lump(g, at(one) + s * k, z, r, 0.075, CREAM); g.bar(at(one) + s * 0.72, 4.72, at(one), 4.86, 0.05, 0.065, CREAM); } lump(g, at(one), 4.86, 0.1, 0.09, CREAM);
    g.win(at(one), 1.26, 1.45, 3.36, { cols: 3, bar: 0.3, frame: WHITE, sur: CREAM, st: 0.2, sd: 0.09, top: 0.18, d: 0.054 }); g.box(at(one) - 1.12, at(one) + 1.12, 1.3, 1.45, 0.17, "#c9bc9c"); shell(g, at(one), 1.3, CREAM);
    const P = min(at(5.72), at(9.14)), Q = max(at(5.72), at(9.14)); g.box(P, Q, 3.3, 4.2, 0.05, CREAM); g.lean(P, P + 0.55, 4.18, 4.2, 4.44, 0.05, CREAM); g.box(P + 0.55, Q - 0.55, 4.19, 4.44, 0.05, CREAM); g.lean(Q - 0.55, Q, 4.18, 4.44, 4.2, 0.05, CREAM); g.under(P + 0.28, Q - 0.28, 3.28, (x) => 3.34 + 0.66 * (1 - ((x - at(mid)) / 1.43) ** 2), 14, 0.062, RED); lump(g, at(mid), 4.06, 0.26, 0.13, CREAM); lump(g, at(mid), 4.08, 0.13, 0.16, DARK, 7); g.box(at(mid) - 0.04, at(mid) + 0.04, 2.86, 3.82, 0.075, CREAM); for (const z of [3.62, 3.4, 3.18, 2.96]) g.disc(at(mid), z, 0.085, 0.095, CREAM); for (const u of [P + 0.1, Q - 0.1]) { lump(g, u, 4.3, 0.13, 0.085, CREAM); lump(g, u, 4.06, 0.1, 0.075, CREAM); }
    for (const x of two) { g.win(at(x), 0.86, 1.45, 3.34, { cols: 2, bar: 0.3, frame: WHITE, sur: CREAM, st: 0.27, sd: 0.09, top: 0.24, d: 0.02 }); shell(g, at(x), 1.3, CREAM); g.win(at(x), 0.86, 5.2, 7.12, { cols: 2, bar: 0.3, frame: WHITE, sur: CREAM, st: 0.27, sd: 0.08, top: 0.24, d: 0.02 }); leaves(g, at(x) - 0.72, at(x) + 0.72, 7.46, CREAM); for (const s of [-1, 1]) lump(g, at(x) + s * 0.74, 7.26, 0.13, 0.1, CREAM); } g.box(P - 0.1, Q + 0.1, 1.3, 1.45, 0.17, "#c9bc9c");
    for (let i = 0; i < 6; i++) { const z = 5.25 + i * 0.4, k = i % 2 ? 0.09 : -0.09; g.bar(at(mid) + k, z, at(mid) - k, z + 0.4, 0.09, 0.06, CREAM); if (i !== 3) lump(g, at(mid) - k, z + 0.36, 0.11, 0.08, CREAM); }
    g.win(at(one), 0.86, 5.2, 7.12, { cols: 2, bar: 0.3, frame: WHITE, sur: CREAM, st: 0.26, sd: 0.08, top: 0.24, d: 0.02 }); leaves(g, at(one) - 0.55, at(one) + 0.55, 7.46, CREAM); for (const s of [-1, 1]) { lump(g, at(one) + s * 0.76, 7.3, 0.14, 0.1, CREAM); g.bar(at(one) + s * 0.82, 7.2, at(one) + s * 0.74, 6.3, 0.07, 0.07, CREAM); lump(g, at(one) + s * 0.76, 6.26, 0.1, 0.085, CREAM); }
    for (const x of [2.85, 6.5, 8.36]) g.box(at(x) - 0.4, at(x) + 0.4, 0.06, 0.3, 0.115, "#33373a");
  }
  n.pipe(0.55, 0, 7.7, "#4d4540");
  // Roof windows on both street sides and toward the garden
  const pane = ([x, y, z], [tx, ty], [ux, uy], up, across, high, glass) => facet([[x - tx * across, y - ty * across, z], [x + tx * across, y + ty * across, z], [x + tx * across + ux * high, y + ty * across + uy * high, z + up * high], [x - tx * across + ux * high, y - ty * across + uy * high, z + up * high]], z - 0.1, "#6d7275", glass);
  pane([-2.3, 4.05, 10.05], [-0.7456, 0.6664], [0.6664, 0.7456], 0.905, 0.45, 0.8, "#b9c6cd"); pane([5.15, 5.35, 10.35], [0.597, 0.802], [-0.802, 0.597], 0.905, 0.4, 0.8, "#b9c6cd"); for (const [x, y] of [[5.8, 9.4], [3.72, 10.95]]) pane([x, y, 9.68], [-0.802, 0.597], [-0.597, -0.802], 1.01, 0.4, 0.8, "#dfe6ea");
  // The wide dormer toward the garden and the plain walls there, which no photo shows
  const D = (u, y) => [9.39 - 0.802 * u - 0.597 * y, 8.13 + 0.597 * u - 0.802 * y]; add([D(8.35, 0.8), D(11.2, 0.8), D(11.2, 2.4), D(8.35, 2.4)], 8, 10.95, "#6f6a66"); facet([[...D(8.2, 0.6), 10.9], [...D(11.35, 0.6), 10.9], [...D(11.35, 3.75), 12.1], [...D(8.2, 3.75), 12.1]], 10.8, "#625e5b", "#827570"); const q = wall(D(8.35, 0.8), D(11.2, 0.8)); for (const u of [0.8, 2.05]) q.win(u, 0.95, 9.5, 10.7, { frame: WHITE });
  const s = wall([9.39, 8.13], [-2.07, 16.67]), e = wall([-2.07, 16.67], [-6.4, 11.89]), k = wall([-4.56, 10.23], [-7.62, 6.81]); s.box(0, 14.29, 0, 0.62, 0.04, PLINTH); s.box(0, 14.29, 7.94, 8.12, 0.43, GUTTER); s.box(0, 14.29, 7.72, 7.96, 0.18, GREY); for (const u of [2, 5.2, 8.6, 12]) for (const z of [1.45, 5.3]) s.win(u, 1.05, z, z + 1.75, { cols: 2, bar: 0.3, frame: WHITE, sill: true, sillColor: CREAM }); for (const u of [1.8, 4.6]) for (const z of [1.45, 5.3]) e.win(u, 0.95, z, z + 1.65, { cols: 2, bar: 0.3, frame: WHITE }); k.shape([[-1.2, 13.45], [4.59, 8.2]], 7.95, 0.02, RED); k.win(2.2, 0.9, 5.3, 6.9, { cols: 2, bar: 0.3, frame: WHITE }); k.door(3.3, 0.95, 0.1, 2.2, "#6b5a4c", { pane: PANE });
  return {
    id: "w348380733", zero: 95.1, name: "Poststraße 9", shapeSources: sources(348380733, photo("Poststraße 9")),
    notes: `${HEIGHTS} The three walls toward the street follow the photo, with their ornaments simplified. The walls toward the garden and the yard are estimated, and the wide dormer there follows the state's aerial photo.`, sections: b.out,
  };
}

/** Poststraße 5: a cream house with three small dormers, a low pediment and a glazed veranda with cut boards along its eaves. */
export function poststrasse_5() {
  const b = house(440874.278, 5742260.095, 91.85), { add, block, facet, wall, saddle, roof, dormer, pane } = b;
  const WALL = "#dcd8cb", LIGHT = "#e4e1d6", TRIM = "#cbc6b8", WHITE = "#eeede8", PINK = "#bda695", PLINTH = "#8d8a7e", TILE = "#5a5d62", SHEET = "#646b6b", SLATE = "#43464a", DARK = "#3e4143", IRON = "#3a3b3c", CURTAIN = "#c9c7c0", x0 = -0.62, W = 10.95, J = 4.36, V = 7.98, D = 12.86;
  add([[x0, 2.75], [W, 2.76], [W, D], [x0, D]], 0, 5.9, WALL); const r = saddle({ x0, x1: W, front: [2, 5.72], back: [13.6, 5.75], top: [7.8, 9.45], wall: WALL, tile: TILE }); for (const y of [2, 13.6]) block(-1.15, 11.45, y - 0.12, y + 0.03, 5.6, 5.75, DARK); block(-1.15, 11.45, 7.7, 7.9, 9.36, 9.53, "#4d5054");
  const f = wall([0, 0], [V, 0]), g = wall([x0, 2.75], [W, 2.76]), n = wall([W, 2.76], [W, D]), s = wall([x0, D], [x0, 2.75]), e = wall([V, 0], [V, 2.76]);
  for (const [w, q, p] of [[n, -0.76, 5.04], [s, -0.74, 5.06]]) { w.verge([[q, 5.7], [p, 9.45]], 0.5, WHITE, TILE, { thick: 0.22, under: "#d8d6cd" }); w.verge([[p, 9.45], [10.84, 5.75]], 0.5, WHITE, TILE, { thick: 0.22, under: "#d8d6cd" }); for (const u of [1.7, 8.38]) w.box(u - 0.07, u + 0.07, 6.98, 7.14, 0.5, WHITE); w.box(0, 10.1, 0, 1.15, 0.05, PLINTH); w.box(0, 10.1, 4.72, 4.79, 0.05, TRIM); w.box(0, 10.1, 4.79, 4.87, 0.1, TRIM); }
  g.box(8.6, 11.57, 0, 1.15, 0.05, PLINTH); g.box(8.6, 11.62, 4.72, 4.79, 0.05, TRIM); g.box(8.6, 11.67, 4.79, 4.87, 0.1, TRIM); g.box(0, 0.62, 0, 1.15, 0.05, PLINTH);
  // Dormers with a white face, boards cut into scallops and slates at the sides
  for (const x of [1.26, 5.22, 8.56]) {
    const h = dormer({ at: r.atF, x0: x - 0.44, x1: x + 0.44, y: 3.02, foot: 6.2, eaves: 7.18, top: 7.68, wall: WHITE, side: SLATE, tile: TILE, out: 0.06, over: 0.3, edge: "#d9d8d0" }); h.box(0, 0.88, 6.36, 7.1, 0.1, LIGHT); h.win(0.44, 0.62, 6.45, 7, { cols: 2, frame: WHITE, d: 0.115, t: 0.055 }); h.box(-0.03, 0.91, 6.32, 6.41, 0.17, WHITE); h.box(-0.02, 0.9, 7.02, 7.08, 0.16, WHITE); for (let i = 0; i < 5; i++) h.box(0.03 + i * 0.17, 0.17 + i * 0.17, 7.12 + (i % 2) * 0.03, 7.2, 0.12 + (i % 2) * 0.013, i % 2 ? WHITE : "#d5d3ca");
    h.verge([[-0.32, 7.12], [0.44, 7.68]], 0.34, WHITE, TILE, { thick: 0.13, step: 0.14 }); h.verge([[0.44, 7.68], [1.2, 7.12]], 0.34, WHITE, TILE, { thick: 0.13, step: 0.14 }); for (const u of [0.02, 0.86]) h.box(u - 0.05, u + 0.05, 7.08, 7.2, 0.3, WHITE);
  }
  // The chimney in slate, a roof window and small vents
  block(2.5, 3.3, 6, 6.8, 8, 9.72, "#4b4e51"); block(2.42, 3.38, 5.92, 6.88, 9.72, 9.84, "#3a3c3f"); block(2.78, 3.02, 6.28, 6.52, 9.84, 10, "#5a5a58"); const c = wall([2.5, 6], [3.3, 6]), k = wall([3.3, 6], [3.3, 6.8]); for (const w of [c, k]) for (let i = 0; i < 7; i++) w.bar(0.02, 8.35 + i * 0.2, 0.78, 8.15 + i * 0.2, 0.03, 0.012, "#606468", { step: 1 }); pane(5.3, 5.85, 6.45, 7.2, r.F, { glass: "#c3ccd2" }); for (const x of [0.75, 4.6, 9.67]) block(x - 0.1, x + 0.1, 6.85, 7.05, 8.6, 8.98, "#393b3d");
  // The part with the pediment
  add([[0, 0], [J, 0], [J, 2.76], [0, 2.75]], 0, 4.4, WALL); roof({ y0: 0, y1: 2.9, left: [-0.28, 4.42], right: [J + 0.28, 4.42], top: [2.18, 5.62], wall: WALL, tile: SHEET }); f.box(0, V, 0, 1.12, 0.05, PLINTH); f.box(0, V, 1.12, 1.17, 0.07, "#9b988c");
  f.box(-0.12, J + 0.08, 4.18, 4.26, 0.08, TRIM); f.box(-0.2, J + 0.14, 4.26, 4.35, 0.18, TRIM); f.box(-0.3, J + 0.2, 4.35, 4.44, 0.3, TRIM); const m = 2.18; f.verge([[-0.32, 4.44], [m, 5.62]], 0.32, TRIM, SHEET, { thick: 0.16 }); f.verge([[m, 5.62], [J + 0.3, 4.44]], 0.32, TRIM, SHEET, { thick: 0.16 }); f.shape([[0.35, 4.62], [m, 5.47], [J - 0.35, 4.62]], 4.55, 0.1, "#c4bfb0"); f.shape([[0.55, 4.6], [m, 5.36], [J - 0.55, 4.6]], 4.5, 0.115, WALL);
  // A shield with leaves in the pediment
  f.box(m - 0.1, m + 0.1, 4.78, 5.02, 0.15, "#aaa598"); f.under(m - 0.13, m + 0.13, 4.7, (x) => 5.06 - Math.abs(x - m) * 0.3, 2, 0.135, "#b5b0a2"); for (const [u, z] of [[-0.17, 4.9], [0.17, 4.9], [-0.12, 4.74], [0.12, 4.74], [0, 5.12], [-0.1, 5.16], [0.1, 5.16]]) lump(f, m + u, z, 0.055, 0.14, "#b0ab9d");
  f.box(1.32, 2.62, 1.98, 4, 0.05, LIGHT); f.hood(1.97, 1.3, 3.98, 0.06, LIGHT, { thick: 0.1, d: 0.05, n: 6 }); f.hood(1.97, 1.4, 4.06, 0.06, WHITE, { thick: 0.05, d: 0.09, n: 6 }); f.box(1.27, 2.67, 1.86, 1.98, 0.14, WHITE); f.win(2, 0.92, 2.06, 3.88, { cols: 2, rows: 2, bar: 0.32, frame: WHITE, d: 0.062 }); f.box(1.5, 2.5, 3.25, 3.32, 0.12, WHITE);
  f.box(3.28, 3.74, 2.6, 3.2, 0.02, LIGHT); f.win(3.55, 0.34, 2.66, 3.16, { cols: 1, frame: WHITE, d: 0.034 }); f.box(3.2, 3.8, 2.5, 2.58, 0.12, WHITE);
  /** An iron grille in front of a cellar window. */
  const grille = (w, u, z0, z1) => { w.box(u - 0.44, u + 0.44, z0, z1, 0.065, "#2f3132"); for (let i = 0; i < 7; i++) w.box(u - 0.36 + i * 0.12 - 0.012, u - 0.36 + i * 0.12 + 0.012, z0 + 0.03, z1 - 0.03, 0.12, "#77756c"); for (const z of [z0 + 0.12, z1 - 0.12]) w.box(u - 0.42, u + 0.42, z - 0.012, z + 0.012, 0.133, "#77756c"); }; grille(f, 1.95, 0.22, 0.85); grille(f, 6.15, 0.14, 0.74);
  f.pipe(J, 0, 4.3, "#a39c90"); f.pipe(J, 3.9, 4.35, "#5a4f49", 0.16);
  // The veranda: white posts, windows with curtains, and panels with plaster leaves over and under them
  const X = J + 0.08; add([[X, 0], [V, 0], [V, 2.76], [X, 2.76]], 0, 4.55, LIGHT); facet([[X - 0.1, -0.28, 4.62], [V + 0.24, -0.28, 4.62], [V + 0.24, 2.76, 5.5], [X - 0.1, 2.76, 5.5]], 4.45, WHITE, SHEET); block(X, V + 0.2, -0.38, -0.26, 4.52, 4.64, "#59605f");
  /** One bay between two posts: `low` panel or none, a window or door, and the panel at the top. */
  const panel = (w, u0, u1, z0, z1) => { w.box(u0, u1, z0, z1, 0.02, PINK); const u = (u0 + u1) / 2, z = (z0 + z1) / 2, t = u1 - u0 > 0.7; w.box(u - 0.15 * (t ? 1 : 0.5), u + 0.15 * (t ? 1 : 0.5), z - 0.045, z + 0.045, 0.035, WHITE); w.box(u - 0.08 * (t ? 1 : 0.6), u + 0.08 * (t ? 1 : 0.6), z - 0.075, z + 0.075, 0.035, WHITE); for (const s of [-1, 1]) { const p = s < 0 ? u0 : u1; w.box(min(p, p - s * 0.06), max(p, p - s * 0.06), z0, z1, 0.032, "#dedad0"); for (const [q, o] of [[z0, 0.05], [z1 - 0.05, 0]]) w.box(min(p, p - s * 0.16), max(p, p - s * 0.16), q, q + 0.05, 0.032, "#dedad0"); } };
  const glazed = (w, u0, u1, z0, z1, { cols = 2, d = 0.03 } = {}) => { const u = (u0 + u1) / 2, wide = u1 - u0; w.win(u, wide, z0, z1, { cols, bar: 0.26, frame: WHITE, d, t: 0.06 }); const cut = z1 - (z1 - z0) * 0.26; for (let i = 0; i < cols; i++) { const a = u0 + 0.07 + (i * (wide - 0.05)) / cols, c = u0 - 0.01 + ((i + 1) * (wide - 0.05)) / cols + 0.03; for (const [p, q] of [[cut + 0.04, z1 - 0.07], [z0 + 0.56, cut - 0.04]]) { w.box(a, c - 0.03, p, q, d + 0.034, CURTAIN); for (let v = a + 0.08; v < c - 0.08; v += 0.12) w.box(v, v + 0.03, p, q, d + 0.046, "#b3b1aa"); } w.box(a, c - 0.03, z0 + 0.5, z0 + 0.54, d + 0.03, WHITE); } };
  const post = (w, u0, u1) => { w.box(u0, u1, 1.17, 4.5, 0.075, WHITE); };
  post(f, X, X + 0.11); post(f, 5.55, 5.72); post(f, 6.76, 6.93); post(f, V - 0.09, V + 0.07); f.box(X, V + 0.05, 1.17, 1.28, 0.09, WHITE); f.box(X, V + 0.05, 1.84, 1.92, 0.1, WHITE); f.box(X, V + 0.05, 3.8, 3.9, 0.095, WHITE); f.box(X, V + 0.05, 4.28, 4.46, 0.085, "#b5b1a5");
  for (const [u0, u1] of [[X + 0.11, 5.55], [5.72, 6.76], [6.93, V - 0.09]]) { panel(f, u0 + 0.03, u1 - 0.03, 1.34, 1.74); glazed(f, u0 + 0.01, u1 - 0.01, 1.95, 3.78); panel(f, u0 + 0.03, u1 - 0.03, 3.94, 4.26); }
  e.box(0, 2.76, 0, 1.12, 0.05, PLINTH); e.box(0, 2.76, 1.17, 1.28, 0.09, WHITE); post(e, 0, 0.1); post(e, 0.98, 1.14); post(e, 2.6, 2.76); e.box(0, 2.76, 3.8, 3.9, 0.095, WHITE); e.box(0, 2.76, 4.28, 4.46, 0.085, "#b5b1a5"); panel(e, 0.13, 0.95, 1.34, 1.74); glazed(e, 0.12, 0.96, 1.95, 3.78, { cols: 1 }); panel(e, 0.16, 0.93, 3.94, 4.26); panel(e, 1.2, 2.54, 3.94, 4.26);
  e.box(1.2, 2.54, 1.2, 3.8, 0.03, WHITE); e.shop(1.22, 2.52, 3.24, 3.76, { n: 2, frame: WHITE, pane: "#8f979b", d: 0.045, t: 0.06 }); e.box(1.16, 2.58, 3.16, 3.24, 0.12, WHITE); for (const u of [1.55, 2.19]) { e.win(u, 0.6, 1.95, 3.14, { cols: 1, rows: 2, frame: WHITE, pane: "#9da2a2", d: 0.045, t: 0.09 }); e.box(u - 0.22, u + 0.22, 1.32, 1.86, 0.045, "#dcdad3"); } e.box(1.83, 1.89, 2, 2.06, 0.14, DARK);
  // Boards with cut edges along the veranda's eaves and up its side
  const scallops = (w, u0, u1, z, d, color = WHITE) => { const k = round((u1 - u0) / 0.13); for (let i = 0; i < k; i++) { const u = u0 + ((i + 0.5) * (u1 - u0)) / k; w.box(u - 0.045, u + 0.045, z - 0.06, z + 0.02, d, color); w.box(u - 0.02, u + 0.02, z - 0.1, z - 0.05, d, color); } };
  f.box(X, V + 0.26, 4.42, 4.53, 0.3, WHITE, { back: 0.24 }); scallops(f, X, V + 0.26, 4.42, 0.3); e.lean(0, 2.76, 4.44, 4.6, 5.42, 0.11, "#dbd9d0"); for (let u = 0.2; u < 2.7; u += 0.2) e.box(u, u + 0.02, 4.46, 4.62 + u * 0.29, 0.125, "#bdbab0"); scallops(e, 0, 2.76, 4.44, 0.12); e.verge([[-0.3, 4.55], [2.76, 5.46]], 0.26, WHITE, SHEET, { thick: 0.12, step: 0.05 });
  // The flower box and the stairs with an iron railing
  e.box(0.12, 0.98, 1.95, 2.12, 0.3, "#e3e2de", { back: 0.1 }); for (let i = 0; i < 6; i++) { const u = 0.2 + i * 0.14, d = 0.24 + 0.06 * (i % 2); e.box(u - 0.08, u + 0.08, 2.1, 2.2, d, "#4f6b42", { back: 0.1 }); e.box(u - 0.06, u + 0.06, 2.18, 2.3 + 0.05 * (i % 3), d + 0.02, "#c84a4c", { back: 0.12 }); }
  block(V, 9.2, 1.05, 2.76, 0, 1.1, "#85827a"); for (let i = 0; i < 6; i++) block(9.2 + i * 0.3, 9.5 + i * 0.3, 1.05, 2.76, 0, 0.92 - i * 0.18, i % 2 ? "#7c7a72" : "#85827a"); const h = wall([V, 1], [12, 1]); h.box(0.06, 1.22, 1.9, 1.94, 0.03, IRON, { back: -0.03 }); h.bar(1.22, 1.92, 3.15, 0.88, 0.05, 0.03, IRON, { step: 0.2, back: -0.03 }); h.bar(1.22, 1.5, 3.15, 0.46, 0.04, 0.03, IRON, { step: 0.2, back: -0.03 }); for (const u of [1.2, 2.16, 3.12]) { const z = u > 1.3 ? 1.92 - (u - 1.22) * 0.54 : 1.92; h.box(u - 0.018, u + 0.018, max(0.02, z - 0.9), z, 0.03, IRON, { back: -0.03 }); }
  // The gable to the north, with flat arches over its windows. Trees hide its right half
  /** A tall window in a plaster frame with a flat arch. */
  const window = (w, u, z0, z1, wide = 0.98) => { w.box(u - wide / 2 - 0.17, u + wide / 2 + 0.17, z0, z1 + 0.1, 0.04, LIGHT); w.hood(u, wide + 0.34, z1 + 0.08, 0.07, LIGHT, { thick: 0.1, d: 0.04, n: 4 }); w.hood(u, wide + 0.44, z1 + 0.16, 0.07, WHITE, { thick: 0.05, d: 0.09, n: 4 }); w.win(u, wide, z0 + 0.03, z1, { cols: 2, rows: 2, bar: 0.3, frame: WHITE, d: 0.052 }); w.box(u - wide / 2 - 0.24, u + wide / 2 + 0.24, z0 - 0.12, z0, 0.13, WHITE); };
  for (const u of [1.6, 3.95, 6.3, 8.65]) window(n, u, 1.94, 3.86); for (const u of [4.18, 5.9]) window(n, u, 5.55, 7.28, 0.95); n.box(3.4, 6.7, 5.36, 5.45, 0.12, TRIM);
  // The walls that no photo shows
  for (const u of [1.45, 3.8, 6.15, 8.5]) window(s, u, 1.94, 3.86); for (const u of [4.2, 5.92]) window(s, u, 5.55, 7.28, 0.95); const q = wall([W, D], [x0, D]); q.box(0, 11.57, 0, 1.15, 0.05, PLINTH); q.box(0, 11.57, 4.72, 4.87, 0.06, TRIM); for (const u of [1.5, 3.7, 7.9, 10.1]) window(q, u, 1.94, 3.86); q.door(5.8, 1.1, 1.15, 3.3, "#6b5a4c", { over: 0.5, pane: PANE }); q.box(5.1, 6.5, 0, 1.12, 1, "#85827a"); for (let i = 0; i < 4; i++) q.box(5.1, 6.5, 0, 0.9 - i * 0.22, 1.3 + i * 0.3, "#7c7a72");
  return {
    id: "w348380714", zero: 94.73, name: "Poststraße 5", shapeSources: sources(348380714, photo("Poststraße 5")),
    notes: `${HEIGHTS} The side toward the garden with its veranda and the left half of the north gable follow the photo. The other walls are estimated.`, sections: b.out,
  };
}

/** Sheet metal on top of a wall that ends in a line of spots [u, z], between the depths `d0` and `d1`. */
const lid = (b, f, spots, d0, d1, color) => { for (let i = 0; i + 1 < spots.length; i++) { const [[p, z0], [q, z1]] = [spots[i], spots[i + 1]]; b.facet([[...f.at(p, d0), z0 + 0.03], [...f.at(q, d0), z1 + 0.03], [...f.at(q, d1), z1 + 0.03], [...f.at(p, d1), z0 + 0.03]], undefined, color, color); } };
/** The spots along a round top that is `half` wide and `rise` high. */
const dome = (u, half, z, rise, n) => Array.from({ length: n + 1 }, (_, i) => { const x = -half + (2 * half * i) / n; return [u + x, z + rise * sqrt(max(0, 1 - (x / half) ** 2))]; });

/** Bahnhofstraße 17: a brick villa of the town hall with stone frames, a tall gable over a balcony, and a newer wing clad in dark glass. */
export function bahnhofstrasse_17() {
  const b = house(440945.685, 5742169.624, 96.81), { add, block, facet, wall, roof, pane } = b;
  const BRICK = "#a25546", DEEP = "#8a4639", TOOTH = "#73392e", JOINT = "#93493c", STONE = "#dcc3a4", CUT = "#c9ab8a", BASE = "#c2ad8c", TILE = "#9a5c4d", SUN = "#a96956", LEAD = "#8f9498", SLATE = "#4d5157", GUTTER = "#3b3a3a", WHITE = "#f1f1ee", GLASS = "#4c5a59", GREY = "#8b8a87", W = 22.31, D = 14.31, M = 11.01;
  add([[0, 0], [W, 0], [22.32, D], [0, 14.3]], 0, 11.3, BRICK);
  // The hipped roof and the new wing's grey one
  const E = [-0.42, -0.42, 11.3], S = [22.73, -0.42, 11.3], N = [22.73, 14.73, 11.3], O = [-0.42, 14.73, 11.3], R = [5.2, 7.2, 17.32], T = [17.1, 7.2, 17.32]; facet([E, S, T, R], 11.18, GUTTER, TILE); facet([N, O, R, T], 11.18, GUTTER, SUN); facet([S, N, T], 11.18, GUTTER, TILE); facet([O, E, R], 11.18, GUTTER, SUN); block(5.2, 17.1, 7.1, 7.3, 17.2, 17.42, "#8b5143");
  add([[-15, 5.77], [0, 5.77], [0, 14.33], [-15, 14.33]], 0, 11.75, GLASS); facet([[-15, 5.55, 11.7], [1, 5.55, 11.7], [1, 10.1, 14.22], [-15, 10.1, 14.22]], 11.6, GREY, GREY); facet([[-15, 10.1, 14.22], [1, 10.1, 14.22], [1, 14.5, 11.72], [-15, 14.5, 11.72]], 11.6, GREY, "#7f7f7d");
  add([[-4.57, 14.33], [2.28, 14.33], [2.28, 19.45], [-4.57, 19.44]], 0, 12.08, "#8da3a1", { roofColor: "#98978f" });
  const f = wall([0, 0], [W, 0]), n = wall([W, 0], [22.32, D]), w = wall([22.32, D], [2.28, 14.3]), s = wall([0, 5.77], [0, 0]);
  for (const [g, u0, u1] of [[f, 0, 8.31], [f, 13.71, W], [n, 0, D], [w, 0, 20.04], [s, 0, 5.77]]) {
    g.rows(u0, u1, 2, 10.9, 0.5, JOINT); g.box(u0, u1, 0, 1.8, 0.06, BASE); g.box(u0, u1, 1.8, 1.94, 0.11, "#cdb999"); g.box(u0, u1, 6.92, 7, 0.06, CUT); g.box(u0, u1, 7, 7.1, 0.12, STONE); g.box(u0, u1, 10.4, 10.5, 0.06, STONE); g.box(u0, u1, 10.9, 11.05, 0.14, STONE); g.box(u0, u1, 11.02, 11.22, 0.3, STONE); g.box(u0 - (u0 ? 0 : 0.35), u1 + (u1 > 21 || g === n || g === s ? 0.35 : 0), 11.22, 11.36, 0.44, GUTTER);
  }
  for (const [g, u, side, swap] of [[f, 0, 1, 0], [f, W, -1, 0], [n, 0, 1, 1], [s, 5.77, -1, 1]]) g.quoins(u, side, 1.95, 10.38, STONE, { long: swap ? 0.42 : 0.72, short: swap ? 0.72 : 0.42, high: 0.3 });
  /** A window in the brickwork under a flat arch with teeth. `blind` is one that is walled up. */
  const window = (g, u, z0, z1, { wide = 1.02, cols = 2, sill = 0, blind = 0 } = {}) => {
    g.box(u - wide / 2 - 0.13, u + wide / 2 + 0.13, z0, z1 + 0.03, 0.018, DEEP); if (blind) g.box(u - wide / 2, u + wide / 2, z0, z1 - 0.06, 0.032, "#9b5042"); else { g.win(u, wide, z0, z1 - 0.04, { cols, bar: 0.28, frame: WHITE, d: 0.034, t: 0.075 }); g.box(u - wide / 2, u + wide / 2, z1 - (z1 - z0) * 0.29 - 0.03, z1 - (z1 - z0) * 0.29 + 0.05, 0.085, WHITE); }
    g.hood(u, wide + 0.36, z1 - 0.02, 0.12, DEEP, { thick: 0.34, d: 0.07, teeth: TOOTH, n: 5 }); g.hood(u, wide + 0.46, z1 + 0.32, 0.12, "#a85c4c", { thick: 0.07, d: 0.12, n: 3 }); if (sill) { g.box(u - wide / 2 - 0.42, u + wide / 2 + 0.42, z0 - 0.16, z0, 0.14, sill === 2 ? "#a98d74" : CUT); }
  };
  for (const x of [2.2, 6.6, 15.42, 19.85]) { window(f, x, 3, 5.25, { sill: 1 }); window(f, x, 7.12, 9.55); }
  // The two windows in stone frames, one over the other, and the dormer over them
  for (const x of [4.42, 17.6]) {
    f.box(x - 0.98, x + 0.98, 2.98, 5.75, 0.03, BRICK); window(f, x, 3, 5.25); f.box(x - 1.18, x + 1.18, 2.84, 3, 0.2, CUT); f.box(x - 0.62, x + 0.62, 2.72, 2.84, 0.08, STONE); for (const k of [-0.86, 0.86]) { f.box(x + k - 0.16, x + k + 0.16, 2.28, 2.84, 0.1, STONE); f.box(x + k - 0.2, x + k + 0.2, 3, 3.2, 0.16, STONE); f.box(x + k - 0.16, x + k + 0.16, 3.2, 5.5, 0.12, STONE); for (const q of [-0.06, 0.06]) f.box(x + k + q - 0.02, x + k + q + 0.02, 3.3, 5.3, 0.135, CUT); f.box(x + k - 0.21, x + k + 0.21, 5.5, 5.64, 0.17, STONE); f.box(x + k - 0.18, x + k + 0.18, 5.64, 6, 0.14, STONE); lump(f, x + k, 5.82, 0.07, 0.16, CUT); f.box(x + k - 0.16, x + k + 0.16, 6.2, 6.88, 0.14, STONE); for (const q of [-0.07, 0.07]) f.box(x + k + q - 0.02, x + k + q + 0.02, 6.28, 6.8, 0.155, CUT); }
    lump(f, x, 2.7, 0.13, 0.12, STONE); f.box(x - 0.7, x + 0.7, 5.72, 6, 0.1, STONE); f.box(x - 1.15, x + 1.15, 6, 6.1, 0.2, STONE); f.box(x - 1.24, x + 1.24, 6.1, 6.2, 0.28, CUT); f.box(x - 0.7, x + 0.7, 6.2, 6.92, 0.09, STONE); f.box(x - 0.58, x + 0.58, 6.28, 6.84, 0.105, "#d0b493"); f.disc(x, 6.56, 0.23, 0.125, CUT, 6); lump(f, x, 6.56, 0.13, 0.15, "#a98b6c");
    f.arch(x, 1.56, 7.1, 9.75, 10.36, 0.13, STONE, { n: 8 }); f.box(x - 0.55, x + 0.55, 7.1, 9.55, 0.145, "#b49a7f"); f.win(x, 1, 7.12, 9.5, { cols: 2, bar: 0.28, frame: WHITE, d: 0.16, t: 0.075 }); f.box(x - 0.86, x + 0.86, 9.6, 9.72, 0.19, STONE); f.arch(x, 1.2, 9.74, 9.76, 10.2, 0.15, CUT, { n: 6 }); for (const a of [20, 55, 90, 125, 160]) f.bar(x + 0.1 * cos((a * PI) / 180), 9.8 + 0.08 * sin((a * PI) / 180), x + 0.5 * cos((a * PI) / 180), 9.76 + 0.38 * sin((a * PI) / 180), 0.05, 0.17, STONE, { step: 1 });
    f.box(x - 0.1, x + 0.1, 10.3, 10.48, 0.17, STONE); for (const k of [-0.88, 0.88]) { lump(f, x + k, 7.26, 0.16, 0.15, STONE); lump(f, x + k * 0.93, 7.5, 0.08, 0.14, STONE); } for (const k of [-0.7, 0.7]) { f.box(x + k - 0.09, x + k + 0.09, 10.62, 10.92, 0.26, CUT); f.box(x + k - 0.07, x + k + 0.07, 10.44, 10.62, 0.16, CUT); }
    block(x - 0.82, x + 0.82, 0.55, 3, 11.4, 13.5, SLATE); facet([[x - 0.95, 0.5, 13.5], [x + 0.95, 0.5, 13.5], [x + 0.95, 3.15, 13.72], [x - 0.95, 3.15, 13.72]], 13.4, "#e2e3e2", LEAD); const g = wall([x - 0.92, 0.1], [x + 0.92, 0.1]), more = { back: -0.55 }; g.box(0, 1.84, 11.3, 13.35, 0, STONE, more); g.under(0.02, 1.82, 13.35, (u) => 13.4 + 0.72 * sqrt(max(0, 1 - ((u - 0.92) / 0.9) ** 2)), 8, 0, STONE, more); lid(b, g, dome(0.92, 0.9, 13.4, 0.72, 8), -0.03, -0.54, LEAD);
    g.box(-0.05, 1.89, 13.28, 13.38, 0.09, STONE); g.under(0.2, 1.64, 13.38, (u) => 13.4 + 0.55 * sqrt(max(0, 1 - ((u - 0.92) / 0.72) ** 2)), 6, 0.03, CUT); g.under(0.34, 1.5, 13.38, (u) => 13.4 + 0.42 * sqrt(max(0, 1 - ((u - 0.92) / 0.58) ** 2)), 6, 0.045, STONE); lump(g, 0.92, 13.56, 0.12, 0.07, CUT); g.box(0.4, 1.44, 11.42, 13.18, 0.015, "#b9a084"); g.win(0.92, 0.72, 11.46, 13.1, { cols: 2, bar: 0.3, frame: WHITE, d: 0.03, t: 0.07 });
    for (const u of [0.16, 1.68]) { for (const h of [11.5, 13.08]) lump(g, u, h, 0.15, 0.06, STONE); for (const h of [11.86, 12.26, 12.66]) g.box(u - 0.15, u + 0.15, h, h + 0.32, 0.045, "#d4b997"); }
  }
  // The middle part stands out a little and rises into a gable. Its own roof runs back to the main ridge
  const Y = -0.4, a = 8.31, z = 13.71; block(a, z, Y, 3.2, 0, 14, BRICK); roof({ y0: 0, y1: 7.2, left: [a - 0.25, 13.98], right: [z + 0.25, 13.98], top: [M, 17.1], wall: BRICK, tile: SUN, tileRight: TILE }); const g = wall([a, Y], [z, Y]), m = 2.7, H = 5.4;
  for (const q of [wall([z, Y], [z, 3.2]), wall([a, 3.2], [a, Y])]) { const at = (u) => (q.at(0, 0)[0] > M ? u : 3.6 - u), bar = (p, r, z0, z1, d, c) => q.box(min(at(p), at(r)), max(at(p), at(r)), z0, z1, d, c); q.rows(0, 3.6, 11.4, 13.7, 0.5, JOINT); bar(0, 3.6, 13.62, 13.8, 0.06, DEEP); bar(0, 3.6, 13.9, 14.04, 0.26, GUTTER); bar(0, 0.62, 13.34, 13.52, 0.03, STONE); bar(0, 0.62, 12.58, 12.76, 0.03, STONE); bar(0, 0.4, 0, 1.8, 0.06, BASE); for (const h of [2.65, 3.75, 7, 8, 9.2, 11.12]) bar(0, 0.4, h, h + 0.15, 0.03, STONE); }
  g.rows(0, H, 2, 13.9, 0.5, JOINT); g.box(0, H, 0, 1.8, 0.06, BASE); g.box(0, H, 1.8, 2, 0.11, STONE);
  // The gable: stone with steps, a brick field, a round window and a round head with a rosette
  const thick = { back: -0.45 }; g.shape([[0.3, 15.28], [0.98, 15.28], [1.74, 16.36], [3.66, 16.36], [4.42, 15.28], [5.1, 15.28]], 13.98, 0, STONE, thick); for (const [z0, z1, k] of [[14.04, 15, 1.55], [15, 15.25, 1.34], [15.25, 15.5, 1.13], [15.5, 15.75, 0.92], [15.75, 15.92, 0.78]]) g.box(m - k, m + k, z0, z1, 0.02, BRICK); for (const h of [14.4, 14.72]) g.box(m - 1.55, m + 1.55, h, h + 0.03, 0.032, JOINT);
  g.verge([[0.2, 15.36], [1, 15.36], [1.76, 16.44], [3.64, 16.44], [4.4, 15.36], [5.2, 15.36]], 0.16, STONE, LEAD, { thick: 0.2, step: 0.12 }); g.box(1.98, 3.42, 16.4, 16.95, 0.02, STONE, thick); g.under(1.9, 3.5, 16.95, (u) => 16.95 + 0.72 * sqrt(max(0, 1 - ((u - m) / 0.8) ** 2)), 10, 0.1, STONE, thick); lid(b, g, dome(m, 0.8, 16.95, 0.72, 10), 0.07, -0.44, LEAD); g.box(1.84, 3.56, 16.86, 16.97, 0.16, STONE); g.under(2.1, 3.3, 16.97, (u) => 16.97 + 0.54 * sqrt(max(0, 1 - ((u - m) / 0.6) ** 2)), 6, 0.12, CUT); g.under(2.18, 3.22, 16.97, (u) => 16.97 + 0.46 * sqrt(max(0, 1 - ((u - m) / 0.52) ** 2)), 6, 0.135, STONE); g.disc(m, 16.92, 0.33, 0.17, "#94694a", 8); for (let i = 0; i < 6; i++) lump(g, m + 0.19 * cos((i * PI) / 3), 16.92 + 0.19 * sin((i * PI) / 3), 0.07, 0.19, "#ad8560");
  g.disc(m, 14.95, 0.45, 0.04, DEEP, 8); g.disc(m, 14.95, 0.33, 0.055, WHITE, 8); g.disc(m, 14.95, 0.26, 0.07, PANE, 8); g.box(m - 0.02, m + 0.02, 14.68, 15.22, 0.085, WHITE);
  g.box(-0.1, H + 0.1, 13.88, 14.04, 0.2, "#6d3a30"); g.box(-0.06, H + 0.06, 13.78, 13.88, 0.12, DEEP); g.dentils(0, H, 13.66, 13.78, TOOTH, { step: 0.24, d: 0.08 }); for (const s of [0, 1]) { const at = (u) => (s ? H - u : u), bar = (p, q, z0, z1, d, c) => g.box(min(at(p), at(q)), max(at(p), at(q)), z0, z1, d, c); bar(0.36, 0.84, 13.1, 15.18, 0.1, STONE); bar(0.5, 0.7, 14.2, 15.05, 0.115, CUT); bar(0.5, 0.7, 13.28, 13.7, 0.115, CUT); bar(0.4, 0.8, 12.96, 13.1, 0.07, STONE); g.lean(min(at(0), at(0.32)), max(at(0), at(0.32)), 14, s ? 14.55 : 14.12, s ? 14.12 : 14.55, 0.02, STONE, thick); for (const [p, q, h] of [[0, 1.05, 13.34], [0, 0.45, 12.58], [0, 0.72, 11.12]]) bar(p, q, h, h + 0.17, 0.03, STONE); }
  g.box(1.95, 3.45, 11.12, 11.29, 0.03, STONE);
  /** A round-arched window under a brick arch with stones at its foot and its top. */
  const arched = (u, v, z0, spring, high = v / 2) => {
    const up = (more) => (x) => spring + 0.04 + (high + more) * sqrt(max(0, 1 - ((x - u) / (v / 2 + more)) ** 2)), half = v / 2, stone = (p, q, h0, h1, d) => g.box(p, q, h0, h1, d, STONE); g.under(u - half - 0.42, u + half + 0.42, spring, up(0.42), 8, 0.034, CUT); g.under(u - half - 0.34, u + half + 0.34, spring, up(0.34), 8, 0.047, DEEP);
    g.arch(u, v + 0.18, z0, spring, spring + high + 0.09, 0.06, "#6f3a2f", { n: 6 }); g.arch(u, v, z0, spring, spring + high, 0.073, WHITE, { n: 6 }); for (const [p, q] of [[u - half + 0.07, u - 0.035], [u + 0.035, u + half - 0.07]]) g.box(p, q, z0 + 0.08, spring - 0.08, 0.095, PANE, { windows: "glass" }); g.under(u - half + 0.08, u + half - 0.08, spring + 0.02, (x) => spring + (high - 0.08) * sqrt(max(0, 1 - ((x - u) / (half - 0.08)) ** 2)), 4, 0.095, PANE, { windows: "glass" });
    for (const s of [-1, 1]) stone(u + s * (half + 0.26) - 0.16, u + s * (half + 0.26) + 0.16, spring - 0.08, spring + 0.14, 0.085); stone(u - 0.11, u + 0.11, spring + high + 0.08, spring + high + 0.42, 0.11);
  };
  for (const k of [-1.04, 1.04]) { arched(m + k, 0.84, 11.32, 12.5); g.box(m + k - 0.72, m + k + 0.72, 11.12, 11.28, 0.16, "#8a7361"); }
  for (const [k, v] of [[-1.82, 0.7], [0, 1.12], [1.82, 0.7]]) { arched(m + k, v, 2.86, 4.05, v * 0.5); g.box(m + k - v / 2 - 0.3, m + k + v / 2 + 0.3, 2.68, 2.85, 0.15, STONE); } for (const [p, q] of [[0, 0.38], [1.38, 1.98], [3.42, 4.02], [5.02, H]]) { g.box(p, q, 3.72, 3.88, 0.06, STONE); g.box(p, q, 2.68, 2.85, 0.1, STONE); } for (const k of [-1.82, 1.82]) g.box(m + k - 0.25, m + k + 0.25, 2.2, 2.52, 0.012, TOOTH);
  // The upper floor: three openings in stone frames under ledges, the middle one with an arched pediment
  for (const [k, v, z0, z1] of [[-1.82, 0.62, 7.15, 9.2], [0, 1.02, 6.15, 9.3], [1.82, 0.62, 7.15, 9.2]]) { const u = m + k; g.box(u - v / 2 - 0.26, u + v / 2 + 0.26, 6.1, z1 + 0.24, 0.06, STONE); g.box(u - v / 2 - 0.08, u + v / 2 + 0.08, z0, z1 + 0.07, 0.074, "#c6ab8d"); g.win(u, v, z0, z1, { cols: k ? 1 : 2, bar: 0.27, frame: WHITE, d: 0.09, t: 0.08 }); g.box(u - v / 2, u + v / 2, z1 - (z1 - z0) * 0.28 - 0.03, z1 - (z1 - z0) * 0.28 + 0.05, 0.14, WHITE); g.box(u - 0.09, u + 0.09, z1 + 0.16, z1 + 0.42, 0.12, STONE); }
  for (const [p, q] of [[0, 0.28], [1.45, 1.92], [3.48, 3.95], [5.12, H]]) for (const h of [8, 9.2]) g.box(p, q, h, h + 0.15, 0.03, STONE); for (const [p, q] of [[0.05, 1.72], [3.68, 5.35]]) { g.box(p, q, 9.82, 9.92, 0.2, STONE); g.box(p - 0.06, q + 0.06, 9.92, 10.04, 0.32, "#9c8672"); for (const u of [p + 0.22, q - 0.2]) { g.box(u - 0.09, u + 0.09, 9.56, 9.82, 0.2, CUT); g.box(u - 0.07, u + 0.07, 9.36, 9.56, 0.11, CUT); } } lump(g, 0.2, 10.13, 0.12, 0.2, CUT); lump(g, 5.2, 10.13, 0.12, 0.2, CUT);
  g.box(1.72, 3.68, 9.8, 10.36, 0.1, STONE); g.box(1.6, 3.8, 9.84, 9.94, 0.22, STONE); g.box(1.5, 3.9, 10.34, 10.46, 0.32, "#9c8672"); g.under(1.86, 3.54, 10.44, (u) => 10.46 + 0.42 * (1 - ((u - m) / 0.84) ** 2), 8, 0.3, "#9c8672"); g.under(1.98, 3.42, 10.44, (u) => 10.42 + 0.36 * (1 - ((u - m) / 0.72) ** 2), 6, 0.315, STONE); g.under(2.15, 3.25, 10.44, (u) => 10.4 + 0.27 * (1 - ((u - m) / 0.55) ** 2), 6, 0.33, "#b0977c");
  // The balcony on its consoles
  block(a + 0.25, z - 0.25, -1.45, Y, 5.32, 5.62, "#b79c7f"); block(a + 0.16, z - 0.16, -1.75, Y, 5.6, 5.86, STONE); block(a + 0.08, z - 0.08, -1.9, Y, 5.84, 6, STONE); block(a + 0.04, z - 0.04, -1.94, Y, 6, 6.08, "#8d8f90"); for (const x of [a + 0.55, 10.2, 11.82, z - 0.55]) { block(x - 0.15, x + 0.15, -1.15, Y, 5.05, 5.34, STONE); block(x - 0.12, x + 0.12, -0.8, Y, 4.8, 5.06, CUT); }
  for (const x of [a + 0.33, z - 0.33]) { block(x - 0.22, x + 0.22, -1.86, -1.28, 6.06, 7.1, STONE); block(x - 0.27, x + 0.27, -1.92, -1.22, 7.1, 7.22, "#a08a75"); block(x - 0.2, x + 0.2, -0.72, Y, 6.06, 7.1, STONE); block(x - 0.25, x + 0.25, -0.76, Y, 7.1, 7.22, "#a08a75"); }
  const IRON = "#2f3132", rail = (q, u0, u1, k) => { for (const h of [6.18, 7.02]) q.box(u0, u1, h, h + 0.045, 0.02, IRON, { back: -0.02 }); for (let i = 1; i < k; i++) { const u = u0 + (i * (u1 - u0)) / k; q.box(u - 0.012, u + 0.012, 6.22, 7.02, 0.02, IRON, { back: -0.02 }); } }; rail(wall([a, -1.65], [z, -1.65]), 0.55, 4.85, 14); rail(wall([a + 0.33, 0], [a + 0.33, -2]), 0.72, 1.28, 3); rail(wall([z - 0.33, -2], [z - 0.33, 0]), 0.72, 1.28, 3);
  f.pipe(8.18, 0, 11.1, "#4a3d38"); f.pipe(13.86, 0, 11.1, "#4a3d38"); w.pipe(11.9, 0, 11.1, "#4a3d38");
  for (const [q, us] of [[f, [2.2, 4.42, 6.6, 15.42, 17.6, 19.85]], [g, [m - 1.82, m, m + 1.82]]]) for (const u of us) { q.box(u - 0.36, u + 0.36, 0.72, 1.55, 0.075, "#33312f"); for (const k of [-0.13, 0.13]) q.box(u + k - 0.015, u + k + 0.015, 0.75, 1.52, 0.1, "#6b655c"); }
  // The courtyard side and the ends of the villa
  for (const u of [2.2, 4.95, 7.6, 10.35, 13.7, 18.6]) { const three = u > 10; window(w, u, 3.05, 5.45, { wide: three ? 1.55 : 1.1, cols: three ? 3 : 2, sill: 2 }); window(w, u, 7.22, 9.6, { wide: 1.12 }); } window(w, 16.2, 7.22, 9.6, { wide: 1.12, blind: 1 }); window(n, 4.3, 7.22, 9.7, { wide: 1.2, blind: 1 }); window(s, 0.75, 2.75, 5.1, { wide: 1.1, blind: 1, sill: 1 }); window(s, 0.9, 7.15, 9.55); s.box(0.5, 1.3, 0.7, 1.45, 0.075, "#33312f");
  for (const u of [4.55, 7.05, 9.6, 12.6, 15.1, 17.4]) {
    const x = 22.32 - u, y = 13.55; block(x - 0.72, x + 0.72, 11.7, y, 11.9, 13.72, "#b98273"); facet([[x - 0.84, y + 0.12, 13.7], [x + 0.84, y + 0.12, 13.7], [x + 0.84, 11.5, 13.82], [x - 0.84, 11.5, 13.82]], 13.58, "#8d949c", "#8d949c"); const q = wall([x + 0.75, y], [x - 0.75, y]); q.box(0, 1.5, 11.95, 13.64, 0.03, WHITE); q.win(0.75, 1.06, 12.08, 13.52, { cols: 2, frame: WHITE, pane: "#8e9ba6", d: 0.045, t: 0.09 }); q.box(-0.05, 1.55, 11.88, 11.97, 0.12, "#a3a9ae");
  }
  for (const y of [4.65, 10.05]) { block(20.4, 21.75, y - 0.7, y + 0.7, 11.9, 13.85, "#7f8a8f"); block(19.6, 21.9, y - 0.78, y + 0.78, 13.85, 13.98, "#8b8a83"); const q = wall([21.75, y - 0.7], [21.75, y + 0.7]); q.win(0.7, 1.3, 12.05, 13.8, { cols: 2, frame: "#e4e4e1", pane: "#a7b3ba", d: 0.02, t: 0.07 }); for (const p of [wall([20.4, y - 0.7], [21.75, y - 0.7]), wall([21.75, y + 0.7], [20.4, y + 0.7])]) p.shop(0.05, 1.3, 12.3, 13.8, { frame: "#7d7b74", pane: "#aab8be", t: 0.06 }); }
  // The new wing: panels of dark glass with joints, and windows set back in them
  for (const [q, long, ledge] of [[wall([-15, 5.77], [0, 5.77]), 15, 1.9], [wall([-4.57, 14.33], [-15, 14.33]), 10.43, 1.9], [wall([-15, 14.33], [-15, 5.77]), 8.56, 1.9]]) {
    q.box(0, long, 0, ledge, 0.03, "#6a6e6e"); q.box(0, long, 11.55, 11.8, 0.22, "#6c6e6f"); for (let h = ledge; h < 11.4; h += 1.17) q.box(0, long, h - 0.015, h + 0.015, 0.02, "#333d3c"); for (let u = long - 1.75, i = 0; u > 0.3; u -= 1.75, i++) q.box(u - 0.015, u + 0.015, ledge, 11.5, 0.02, "#333d3c");
    for (let u = long - 0.95, i = 0; u > 0.9; u -= 3.05, i++) for (const h of [2.95, 6.4, 9.75]) { const v = i % 2 ? 0.95 : 1.5; q.box(u - v / 2, u + v / 2, h, h + 1.45, 0.034, "#23292b"); q.box(u - v / 2 + 0.05, u + v * 0.1, h + 0.06, h + 1.39, 0.05, "#7d8c91", { windows: "glass" }); }
  }
  for (const [x, y] of [[-3, 7.6], [-7.5, 7.6], [-11.5, 8.4]]) pane(x - 0.5, x + 0.5, y, y + 1.1, (p) => 11.7 + (p[1] - 5.55) * 0.554, { glass: "#b7c2c9" });
  // The stairwell of glass between the villa and the wing
  for (const [q, long, k] of [[wall([2.28, 14.33], [2.28, 19.45]), 5.12, 3], [wall([2.28, 19.45], [-4.57, 19.44]), 6.85, 4], [wall([-4.57, 19.44], [-4.57, 14.33]), 5.11, 3]]) for (let i = 0; i < 6; i++) q.shop(0, long, 0.15 + i * 1.96, 2.11 + i * 1.96, { n: k, frame: "#7d908f", pane: i % 3 === 1 ? "#a9bebb" : "#9ab1af", t: 0.035 });
  return {
    id: "w346630533", zero: 91.09, name: "Bahnhofstraße 17", shapeSources: sources(346630533, photo("Bahnhofstraße 17"), photo("Bahnhofstraße 17", 2), photo("Bahnhofstraße 17", 3)),
    notes: `${HEIGHTS} The villa follows three photos, with its stone carving simplified. Windows behind trees repeat the ones beside them. Only one stretch of the new wing's glass front and one edge of the glass stairwell are seen, so the rest of both is estimated. The map lets the wing stand out toward the street beside the villa, which neither the photo nor the aerial photo shows, so that part is left out.`, sections: b.out,
  };
}

/** A brick house with a gable wall that stands over its roof, covered with sheet metal. `feet` are the four corners of the roof as [x, y, z], and `ridge` its two ends. Gives back the gable's wall. */
const parapet = (b, wide, spots, feet, [p, q], brick, tile, metal) => {
  b.facet([feet[0], feet[1], q, p], feet[0][2] - 0.2, brick, tile); b.facet([feet[3], feet[2], q, p], feet[0][2] - 0.2, brick, shade(tile, 8)); const f = b.wall([0, 0], [wide, 0]); f.shape(spots, feet[0][2] - 0.3, 0, brick, { back: -0.45 }); lid(b, f, spots, -0.01, -0.44, metal);
  for (const e of [feet[0], feet[3]]) { const up = (x) => e[2] + ((x - e[0]) * (p[2] - e[2])) / (p[0] - e[0]) + 0.06; b.facet([[e[0], 0.4, up(e[0])], [p[0], 0.4, up(p[0])], [p[0], 1.05, up(p[0])], [e[0], 1.05, up(e[0])]], e[2] - 0.1, metal, metal); } return f;
};
/** A sheet-metal canopy over shop windows, with upright seams. */
const canopy = (f, u0, u1, z0, z1, d, color, step) => { f.box(u0, u1, z0, z1, d, color); f.box(u0 - 0.03, u1 + 0.03, z1, z1 + 0.05, d + 0.04, shade(color, -25)); for (let u = u0 + step; u < u1 - 0.05; u += step) f.box(u - 0.02, u + 0.02, z0, z1, d + 0.03, shade(color, -30)); };

/** Eickhoff 1: a brick gable at the corner of the market square, with a white band, a grey canopy and shop windows. */
export function eickhoff_1() {
  const b = house(441056.912, 5742029.277, 43.16), { add, wall } = b;
  const BRICK = "#9a5a4a", WARM = "#a8644e", PANEL = "#a87a61", JOINT = "#8b4f41", TILE = "#4a5053", METAL = "#b4bac0", BAND = "#eae7e0", GREY = "#7a7f82", WHITE = "#efefec", W = 8.61;
  add([[0, 0], [W, 0], [8.93, 12.29], [0.58, 12.5]], 0, 6.25, BRICK); const f = parapet(b, W, [[0, 7.35], [0.68, 7.35], [4.4, 11.02], [7.92, 7.35], [W, 7.35]], [[-0.14, 0.05, 6.3], [0.44, 12.6, 6.3], [9.07, 12.4, 6.3], [W, 0.05, 6.3]], [[4.3, 0.05, 10.8], [4.8, 12.5, 10.8]], BRICK, TILE, METAL);
  f.box(-0.03, 0.72, 7.33, 7.43, 0.05, GREY, { back: -0.5 }); f.box(7.88, W, 7.33, 7.43, 0.05, GREY, { back: -0.5 }); f.verge([[0.68, 7.36], [4.4, 11.02], [7.92, 7.36]], 0.05, "#6a6f73", METAL, { thick: 0.09 }); f.rows(0, W, 3.3, 7.3, 0.4, JOINT); for (let z = 7.6; z < 10.6; z += 0.4) f.box(0.9 + (z - 7.35) * 1.02, 7.7 - (z - 7.35) * 0.96, z, z + 0.03, 0.012, JOINT);
  // The upper floor: a warmer brick, four windows over paler panels, and the white band
  f.box(0.16, 7.72, 3.25, 5.54, 0.016, WARM); f.box(0.16, 7.72, 5.53, 6, 0.07, BAND); for (const u of [1.48, 3, 4.55, 6.12]) { f.box(u - 0.53, u + 0.53, 3.28, 4.02, 0.028, PANEL); f.rows(u - 0.53, u + 0.53, 3.3, 4, 0.2, "#96694f", { d: 0.04 }); for (const k of [-0.56, 0.56]) f.box(u + k - 0.025, u + k + 0.025, 3.28, 4.05, 0.04, "#5d352c"); f.box(u - 0.53, u + 0.53, 4.08, 5.53, 0.028, "#7a4336"); f.win(u, 0.98, 4.1, 5.5, { cols: 1, frame: WHITE, d: 0.04, t: 0.09 }); f.box(u - 0.6, u + 0.6, 4.02, 4.1, 0.12, "#6c6a67"); }
  for (const u of [3.35, 4.55]) { f.box(u - 0.45, u + 0.45, 6.85, 8.06, 0.018, "#7a4336"); f.win(u, 0.84, 6.88, 8.03, { cols: 1, frame: WHITE, d: 0.032, t: 0.09 }); f.box(u - 0.52, u + 0.52, 6.78, 6.87, 0.12, "#5f5d5b"); }
  // Rain hoppers and pipes at both ends of the band
  for (const u of [0.06, 8.12]) { f.lean(u - 0.1, u + 0.34, 6.3, 6.48, 6.48, 0.3, "#8d9295"); f.box(u - 0.02, u + 0.2, 6.05, 6.32, 0.22, "#8d9295"); f.pipe(u + 0.06, 0, 6.1, "#7d8285"); }
  // The canopy, a rolled-up awning and the shop windows between brick piers
  f.box(0, W, 0, 3.24, 0.014, "#5b4a45"); f.box(0.1, 2.02, 2.72, 3.24, 0.28, "#6d7276"); canopy(f, 2.02, W, 2.74, 3.2, 0.62, "#8a9094", 0.42); f.box(2.7, 7.9, 2.42, 2.66, 0.66, "#2f8f77", { back: 0.4 }); for (let u = 2.9; u < 7.9; u += 0.36) f.box(u - 0.06, u + 0.06, 2.34, 2.44, 0.645, "#2a806a", { back: 0.6 }); f.box(4.6, 6.4, 3.25, 3.34, 0.5, "#6f665c");
  f.box(0, 0.16, 0, 2.72, 0.05, BRICK); f.box(2.1, 2.62, 0, 2.72, 0.05, BRICK); f.box(7.66, W, 0, 2.72, 0.05, BRICK); for (const [u0, u1] of [[0.16, 2.1], [2.62, 4.2], [4.2, 7.66]]) { f.box(u0, u1, 0, 0.36, 0.05, "#8f6f5c"); f.box(u0, u1, 0.34, 0.42, 0.09, "#77787a"); }
  f.shop(0.18, 2.08, 0.42, 2.7, { n: 2, frame: WHITE, d: 0.034 }); f.shop(2.64, 4.2, 0.42, 2.7, { n: 1, frame: WHITE, d: 0.034 }); f.shop(4.26, 7.62, 0.42, 2.7, { n: 2, frame: WHITE, d: 0.034, t: 0.1 }); f.box(2.25, 2.55, 0.95, 1.32, 0.2, "#d9d9d6"); for (const u of [1.2, 5]) f.box(u - 0.4, u + 0.4, 0.06, 0.26, 0.062, "#37322f");
  // The side toward the market square, and the back, which no photo shows
  const s = wall([0.58, 12.5], [0, 0]), k = wall([8.93, 12.29], [0.58, 12.5]); s.rows(0, 12.5, 0.2, 6.2, 0.4, JOINT); s.box(0, 12.05, 6.14, 6.34, 0.2, "#565b5e"); s.box(12.05, 12.51, 0, 7.33, 0.04, BRICK); s.box(12, 12.55, 7.3, 7.43, 0.1, GREY); s.box(0, 12.05, 0, 0.24, 0.03, "#6d5a50"); for (const u of [2.4, 5.4, 8.4]) { s.win(u, 1.1, 4.1, 5.45, { cols: 2, frame: WHITE }); s.box(u - 0.62, u + 0.62, 4.02, 4.1, 0.1, "#6c6a67"); } for (const u of [2, 6.3]) for (const z of [1, 4.1]) k.win(u, 1.1, z, z + 1.35, { cols: 2, frame: WHITE }); k.win(4.2, 1.1, 7, 8.2, { cols: 2, frame: WHITE });
  return {
    id: "w346630544", zero: 88.0, name: "Eickhoff 1", shapeSources: sources(346630544, photo("Eickhoff")),
    notes: `${HEIGHTS} The gable toward the street follows the photo, which shows it at an angle. Of the side toward the market square the photo shows only the corner, so its windows are estimated, as is the back.`, sections: b.out,
  };
}

/** Eickhoff 3: a brown brick gable beside it, with a small brick pier on its tip and a brown canopy over the shop. */
export function eickhoff_3() {
  const b = house(441063.191, 5742035.165, 43.39), { add, block, wall } = b;
  const BRICK = "#997561", JOINT = "#866553", TILE = "#4a5053", METAL = "#b4bac0", BROWN = "#5b473d", WHITE = "#e9e8e3", W = 9.58;
  add([[0, 0], [W, 0], [9.86, 12.64], [0.45, 12.89]], 0, 6.2, BRICK); const f = parapet(b, W, [[0, 7.36], [0.62, 7.36], [4.72, 11.36], [5.06, 11.36], [9, 7.36], [W, 7.36]], [[0, 0.05, 6.25], [0.4, 12.95, 6.25], [10, 12.7, 6.25], [9.72, 0.05, 6.25]], [[4.8, 0.05, 11.25], [5.2, 12.8, 11.25]], BRICK, TILE, METAL);
  f.verge([[0.62, 7.37], [4.72, 11.38]], 0.05, "#6a6f73", METAL, { thick: 0.09 }); f.verge([[5.06, 11.38], [9, 7.37]], 0.05, "#6a6f73", METAL, { thick: 0.09 }); f.box(0, 0.64, 7.33, 7.43, 0.05, "#7a7f82", { back: -0.5 }); f.box(8.98, W, 7.33, 7.43, 0.05, "#7a7f82", { back: -0.5 }); block(4.6, 5.18, -0.02, 0.75, 11.2, 11.72, "#8a5a4a"); block(4.5, 5.28, -0.12, 0.85, 11.72, 11.8, "#5b5552"); block(4.42, 5.36, -0.2, 0.93, 11.8, 11.88, "#4c4845");
  f.rows(0, W, 3.3, 7.3, 0.4, JOINT); for (let z = 7.6; z < 11; z += 0.4) f.box(0.85 + (z - 7.36) * 1.025, 8.8 - (z - 7.36) * 0.985, z, z + 0.03, 0.012, JOINT); f.box(0, W, 3.98, 4.06, 0.05, "#77695f");
  // Four windows upstairs and two in the gable, some with their shutter down
  for (const [u, w, z0, z1, shut] of [[1.2, 1.4, 4.08, 5.42, 0], [3.3, 1.5, 4.08, 5.42, 0.75], [5.82, 1.5, 4.08, 5.42, 0], [7.95, 1.5, 4.08, 5.42, 0], [3.7, 1.1, 6.98, 8.2, 0.62], [5.8, 1.1, 6.98, 8.2, 0]]) { f.box(u - w / 2 - 0.04, u + w / 2 + 0.04, z0, z1 + 0.03, 0.018, "#6e4d3f"); f.win(u, w - 0.06, z0 + 0.03, z1, { cols: 2, frame: WHITE, d: 0.032, t: 0.08, shut, shutter: "#dcdcd8" }); for (let z = z1 - 0.12; z > z1 - (z1 - z0) * shut; z -= 0.13) f.box(u - w / 2 + 0.06, u + w / 2 - 0.06, z, z + 0.022, 0.08, "#b7b8b5"); f.box(u - w / 2 - 0.1, u + w / 2 + 0.1, z0 - 0.06, z0 + 0.02, 0.12, "#d5d3cd"); }
  // The canopy, a blank sign board and the shop with its door and a grey gate
  f.box(0, W, 0, 3.24, 0.014, "#c9c6be"); canopy(f, 0, W, 2.86, 3.22, 0.7, BROWN, 0.28); f.box(1, 6.05, 2.36, 2.84, 0.45, "#e4e3dd", { back: 0.3 }); f.box(0, W, 0, 0.14, 0.03, "#5a5552"); f.box(0.02, 1.62, 0.1, 2.86, 0.032, WHITE); f.door(0.6, 0.94, 0.28, 2.4, WHITE, { d: 0.045, pane: PANE }); f.box(0.08, 1.12, 0, 0.26, 0.3, "#b9ab97"); f.shop(1.72, 6.2, 0.14, 2.38, { n: 3, frame: WHITE, d: 0.045, t: 0.13 }); f.box(6.2, 6.88, 0.12, 2.86, 0.06, "#d9d7d0"); f.box(6.9, 9.08, 0.02, 2.45, 0.032, "#a7a39b"); for (let u = 7.2; u < 9; u += 0.3) f.box(u, u + 0.025, 0.04, 2.42, 0.046, "#918d86"); f.box(6.9, 9.08, 2.45, 2.86, 0.045, "#b9b6ae"); f.box(9.1, W, 0.1, 2.86, 0.06, "#e2e1dc"); for (const u of [2.8, 4.9]) f.box(u - 0.35, u + 0.35, 0.02, 0.12, 0.05, "#2f2d2b");
  // The sides and the back, which no photo shows
  const k = wall([9.86, 12.64], [0.45, 12.89]), e = wall([W, 0], [9.86, 12.64]); for (const u of [2, 4.7, 7.4]) for (const z of [1, 4.1]) k.win(u, 1.15, z, z + 1.35, { cols: 2, frame: WHITE }); k.win(4.7, 1.1, 7.1, 8.3, { cols: 2, frame: WHITE }); for (const u of [4, 9]) e.win(u, 1, 4.1, 5.4, { cols: 2, frame: WHITE }); e.box(0.4, 12.6, 6.1, 6.28, 0.18, "#565b5e");
  return {
    id: "w307930662", zero: 88.0, name: "Eickhoff 3", shapeSources: sources(307930662, photo("Eickhoff")),
    notes: `${HEIGHTS} The gable follows the photo, which shows it at an angle and with a tree in front of its right half, so the windows there repeat those on the left. The sign over the shop is left blank. The sides and the back are estimated.`, sections: b.out,
  };
}
