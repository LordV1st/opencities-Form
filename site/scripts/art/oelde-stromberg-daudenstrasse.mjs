// The old houses along Daudenstraße in Stromberg, most of them white plaster between dark timber.
import { chance, HEIGHTS, house, shade, sources } from "./oelde-strassen.mjs";

const WHITE = "#eae9e4", BEAM = "#3a3230", RED = "#a5533c", WOOD = "#8a4334";
const photo = (n, more = "1") => `Daudenstra${n[0] === "s" ? "sse" : "ße"} ${n.replace("s", "")}, ${more}, Stromberg, Oelde, Landkreis Warendorf.jpg`;
/** Rails at the same heights in each of several bays [from, to]. */
const rails = (bays, heights, h) => bays.flatMap(([a, c]) => heights.map((z) => (h ? [z, a, c, h] : [z, a, c])));
/** A window between two posts, with a dark sill of timber under it. */
const inBay = (f, u, w, z0, z1, more = {}) => { f.win(u, w, z0, z1, { cols: 2, rows: 3, d: 0.05, t: 0.075, ...more }); f.box(u - w / 2 - 0.08, u + w / 2 + 0.08, z0 - 0.09, z0, 0.12, BEAM); };

/** Slanting timber [u0, z0, u1, z1], from its foot to its head, with smooth edges: a dark slope on the wall and a slope in the wall's color over it. Posts and rails lie in front of both. */
const braces = (f, list, color, wall, d = 0, thick = 0.16) => { for (const [u0, z0, u1, z1] of list) { const e = (thick * Math.hypot(u1 - u0, z1 - z0)) / (z1 - z0) / 2, slope = (s, at, c) => (u1 > u0 ? f.lean(u0 + s, u1 + s, z0, z0, z1, at, c) : f.lean(u1 + s, u0 + s, z0, z1, z0, at, c)), k = u1 > u0 ? 1 : -1; slope(-e * k, d + 0.01, color); f.box(u1 - e, u1 + e, z0, z1, d + 0.01, color); slope(e * k, d + 0.022, wall); } };
/** Ivy on a wall, under a line of spots [u, z]: one green shape with leaves of other greens on it. */
const ivy = (f, line, z0 = 0) => {
  const G = "#4d6138", at = (u) => { const i = Math.max(1, line.findIndex(([x]) => x >= u)), [a, c] = [line[i - 1], line[i]]; return a[1] + ((u - a[0]) * (c[1] - a[1])) / (c[0] - a[0]); }, [from, to] = [line[0][0], line.at(-1)[0]], n = Math.max(3, Math.round((to - from) / 0.45));
  f.under(from, to, z0, (u) => at(u) - 0.2 + 0.4 * chance(u * 3, z0), n, 0.12, G);
  for (let i = 0; i < n * 5; i++) { const u = from + (to - from) * chance(i, 3), z = z0 + (at(u) - z0) * Math.sqrt(chance(i, 11)), w = 0.24 + 0.3 * chance(i, 5), h = 0.18 + 0.3 * chance(i, 7), k = 0.22 * (chance(i, 13) - 0.5); f.lean(Math.max(from - 0.1, u - w / 2), Math.min(to + 0.1, u + w / 2), Math.max(z0, z - h), z + k, z - k, 0.16 + 0.14 * chance(i, 17), shade(G, Math.round(34 * (chance(i, 19) - 0.4)))); }
};

/** The edge of a gable along a line of spots [u, z]: a smooth board on the wall, and tiles that reach out over it. The wall inside it stands 7 centimeters out, so what is on it needs a depth of 0.1. `out` can be a list, one for each stretch, and `rim` is the color of the tiles' edge. */
const edge = (f, spots, z0, wall, board, tile, { out = 0.25, thick = 0.32, skip, rim = board } = {}) => {
  const inner = spots.map(([u, z]) => [u, z - thick]), cut = ([u, z], [v, y]) => (z < z0 ? [u + ((z0 - z) * (v - u)) / (y - z), z0] : [u, z]);
  f.shape(spots.map(([u, z]) => [u, z - 0.05]), z0 - 0.05, 0.05, board); f.shape([cut(inner[0], inner[1]), ...inner.slice(1, -1), cut(inner.at(-1), inner.at(-2))], z0, 0.07, wall);
  for (let i = 0; i + 1 < spots.length; i++) if (i !== skip) f.verge([spots[i], spots[i + 1]], out[i] ?? out, rim, tile, { thick: 0.16, lift: 0, step: 0.12, under: board });
};

/** Daudenstraße 1: a long timber house under a red roof with half hips, with a slate dormer along the street. */
export function daudenstrasse_1() {
  const b = house(445133.548, 5739278.841, 11.19), { add, block, chimney, facet, saddle, shed, wall } = b, W = 22.3;
  add([[0, 0], [22.3, 0], [22.3, 12.45], [0, 12.45]], 0, 5.2, WHITE);
  const r = saddle({ x0: 0, x1: 22.3, front: [-0.4, 5.15], back: [12.85, 5.15], top: [6.2, 12.68], hipL: { z: 10.18, x: 1.7 }, hipR: { z: 10.06, x: 19.95 }, wall: WHITE, tile: RED, base: 5.11 }), HIP = 9.74;
  for (const [x, m] of [[-0.32, 1.7], [22.62, 19.95]]) facet([[x, r.atF(HIP) - 0.05, HIP], [x, r.atB(HIP) + 0.05, HIP], [m, 6.2, 12.71]], HIP - 0.08, RED, RED);
  for (const [y0, y1] of [[-0.43, 0.02], [12.44, 12.88]]) block(-0.04, 22.34, y0, y1, 4.88, 5.12, BEAM);
  // The guard that keeps snow on the roof
  for (const z of [5.5, 5.72]) block(0.2, 22.1, -0.2, -0.17, z, z + 0.035, WOOD); for (let x = 0.3; x < 22.2; x += 1.55) block(x, x + 0.07, -0.24, 0.06, 5.36, 5.8, WOOD);
  chimney(8.4, 5.45, 0.68, 0.64, 10.6, 13.0, "#404143", "#2f3032"); chimney(11.1, 6.9, 0.9, 0.6, 10.8, 13.25, "#a4644e", "#4a4543");
  for (const x of [13.4, 18.1]) for (let i = 0; i < 3; i++) block(x + i * 0.22, x + i * 0.22 + 0.15, 5.0, 5.15, 11.2, 11.75, WOOD);

  const f = wall([0, 0], [W, 0]), left = [2.22, 5.02, 7.84, 10.64], right = [14.0, 16.9, 19.78], low = (u) => u > 10 && u < 15, solid = [[2.9, 4.3], [5.73, 7.13], [8.55, 9.93], [14.7, 16.17], [17.6, 19.05]], ends = [[0.2, 1.5], [20.5, 22.1]], open = [[1.55, 2.9], [4.3, 5.73], [7.13, 8.55], [9.93, 11.33], [13.28, 14.7], [16.17, 17.6], [19.05, 20.5]];
  f.box(0, W, 0, 0.36, 0.07, "#b9ad99");
  f.timber({
    posts: [[0.12, 0.36, 4.95, 0.24], ...[1.52, 2.9, 4.3, 5.73, 7.13, 8.55, 9.93, 11.33, 14.7, 16.17, 17.6, 19.05, 20.5].map((u) => [u, 0.36, 4.95, 0.19]), ...[11.66, 12.97, 13.28].map((u) => [u, 0.36, 4.95, 0.14]), [22.13, 0.36, 4.95, 0.26]],
    rails: [[0.45, 0, 11.7, 0.17], [0.45, 12.95, W, 0.17], [4.9, 0, W, 0.12], ...rails([...solid, ...ends], [4.08, 3.15, 2.26, 1.34]), ...rails([[11.33, 11.66], [12.97, 13.28]], [4.08, 3.15, 2.26, 1.34], 0.11), ...rails(open, [3.4], 0.17), ...rails(open, [2.7], 0.19), ...rails(open.filter(([a]) => !low(a + 1)), [0.93], 0.17), ...rails(open.filter(([a]) => low(a + 1)), [1.1], 0.17), [3.46, 11.66, 12.97, 0.13], [2.86, 11.66, 12.97, 0.16]],
  }, BEAM, { d: 0.036 }); braces(f, [[0.42, 0.5, 1.22, 4.9], [21.87, 0.5, 20.82, 4.9]], BEAM, WHITE);
  for (const u of [...left, ...right]) { inBay(f, u, 1.24, 3.57, 4.83); low(u) ? inBay(f, u, 1.24, 1.28, 2.56) : inBay(f, u, 1.24, 1.09, 2.58, { rows: 2, bar: 0.36 }); }
  f.box(11.73, 12.9, 0.12, 2.78, 0.02, "#26302e"); f.door(12.32, 1.0, 0.2, 2.72, "#2e3b38", { over: 0.4, d: 0.05, leaves: 1, panel: "#364541" }); for (let z = 0.4; z < 2.1; z += 0.16) f.bar(11.95, z, 12.7, z + 0.1, 0.03, 0.085, "#26312e", { step: 1 }); f.box(11.6, 13.05, 0, 0.16, 0.3, "#a99d8a");
  for (const u of [7.35, 18.95]) { f.bar(u, 4.06, u + 0.42, 4.2, 0.06, 0.32, "#4b4745", { step: 1, back: 0.2 }); f.box(u + 0.19, u + 0.23, 4.11, 4.15, 0.3, "#4b4745"); }
  f.pipe(0.05, 0.2, 4.9, "#4a4a4a", 0.14); f.pipe(W - 0.02, 0.2, 4.9, "#4a4a4a", 0.14);

  // The dormer: dark boards, four windows between grey shutters
  const g = shed({ at: r.atF, x0: 5.35, x1: 16.65, y: 0.95, foot: 6.2, eaves: 7.62, top: 10.02, wall: "#3c3d40", tile: RED, out: 0.4 });
  g.rows(0, 11.3, 6.6, 7.55, 0.16, "#333437"); block(5.22, 16.78, 0.47, 0.58, 7.5, 7.68, "#8f9296");
  for (const u of [1.35, 4.15, 7.05, 10.2]) { g.box(u - 0.62, u + 0.62, 6.62, 7.5, 0.05, "#5b5d60"); g.win(u, 0.86, 6.74, 7.44, { cols: 2, rows: 2, d: 0.07, t: 0.06, shut: u === 4.15 ? 0.8 : 0 }); for (const s of [-1, 1]) g.box(u + s * 0.6 - 0.03, u + s * 0.6 + 0.03, 6.72, 7.46, 0.36, "#7a7d80"); g.box(u - 0.5, u + 0.5, 6.7, 6.76, 0.14, "#55575a"); }
  for (const u of [1.35, 10.2]) { g.box(u - 0.36, u + 0.36, 6.64, 6.78, 0.36, "#4c5b46"); for (let i = 0; i < 5; i++) g.box(u - 0.34 + i * 0.14, u - 0.22 + i * 0.14, 6.78, 6.86 + 0.06 * chance(i, u), 0.34, i % 2 ? "#a86a9c" : "#5f7f4a", { back: 0.16 }); }

  /** The timber gable, with u from its left edge. `mirror` turns it round for the other end. */
  const gable = (e, mirror) => {
    const L = e.long, m = (u) => (mirror ? L - u : u), pair = (a, c) => (mirror ? [m(c), m(a)] : [a, c]), z = HIP, [l, h] = pair(r.atF(z), r.atB(z)), up = (u) => Math.min(z, r.F(m(u)), r.B(m(u))), mid = mirror ? [[2.98, 4.35], [8.95, 10.35]] : [[2.98, 4.35], [6.05, 7.18], [8.95, 10.35]];
    edge(e, [[mirror ? m(12.85) : -0.4, 5.15], [l, z], [h, z], [mirror ? m(-0.4) : 12.85, 5.15]], 5.14, WHITE, "#c9c8c3", RED, { skip: 1 });
    e.box(0, L, 0, 0.36, 0.07, "#b9ad99");
    e.timber({
      posts: [[m(0.1), 0.36, 5.1, 0.2], [m(L - 0.1), 0.36, 5.1, 0.2], ...[1.4, 2.88, 4.45, ...(mirror ? [] : [5.95, 7.26]), 8.95, 10.35, 11.75].map((u) => [m(u), 0.36, 5.1, 0.18])],
      rails: [[0.45, 0, L, 0.17], ...rails([...mid, [0.2, 1.4], [11.75, L - 0.1]].map(([a, c]) => pair(a, c)), [4.07, 3.14, 2.2, 1.27]), ...rails([[1.4, 2.88], ...(mirror ? [] : [[4.45, 5.95], [7.26, 8.95]]), [10.35, 11.75]].map(([a, c]) => pair(a, c)), [3.4, 2.7, 0.95], 0.17)],
    }, BEAM, { d: 0.036 }); braces(e, [[m(0.26), 0.5, m(1.22), 5.1]], BEAM, WHITE);
    e.timber({ posts: [1.5, 2.88, 4.35, 5.8, 7.1, 8.42, 9.78, 11].map((u) => [m(u), 5.2, up(m(u)) - 0.3, 0.16]), rails: [[5.13, 0, L, 0.18], [6.34, 1.0, L - 1.0, 0.13], [7.52, 2.05, L - 2.05, 0.13], [8.55, 2.95, L - 2.95, 0.13]] }, BEAM, { d: 0.1 });
    for (const u of [2.14, ...(mirror ? [] : [5.2, 8.18]), 11.05]) { inBay(e, m(u), 1.22, 3.57, 4.86); inBay(e, m(u), 1.22, 1.1, 2.6, { rows: 2, bar: 0.36 }); }
    for (const [u, w, z0, z1, rows] of [[3.66, 1.18, 6.44, 7.46, 3], [6.4, 1.0, 6.44, 7.36, 3], [9.07, 1.12, 6.44, 7.38, 3], [5.0, 1.1, 8.66, 9.42, 2], [7.68, 1.08, 8.66, 9.42, 2]]) inBay(e, m(u), w, z0, z1, { rows, d: 0.12 });
    e.box(l - 0.12, h + 0.12, z - 0.24, z - 0.06, 0.3, BEAM);
  };
  gable(wall([22.3, 0], [22.3, 12.45]), false);
  // The gable in the west has a tall arched glass door, where the barn door was
  const w = wall([0, 12.45], [0, 0]); gable(w, true);
  w.box(3.55, 7.35, 0.2, 3.3, 0.02, "#2e2927"); w.arch(5.45, 3.8, 0.3, 3.1, 4.0, 0.055, BEAM); w.arch(5.45, 2.95, 0.3, 3.05, 3.85, 0.075, "#e4e4e0");
  for (const [a, c] of [[4.1, 5.02], [5.12, 5.98], [6.08, 6.8]]) for (const [z0, z1] of [[0.42, 1.38], [1.48, 2.42], [2.52, 3.02]]) w.box(a, c, z0, z1, 0.1, "#46515b", { windows: "glass" }); w.arch(4.86, 1.1, 3.12, 3.13, 3.55, 0.1, "#46515b", { n: 4 }); w.arch(6.04, 1.1, 3.12, 3.13, 3.55, 0.1, "#46515b", { n: 4 });
  w.timber({ posts: [[3.42, 0.36, 5.1, 0.2], [7.5, 0.36, 5.1, 0.22]], rails: rails([[7.5, 8.05]], [4.07, 3.14, 2.2, 1.27]) }, BEAM);

  const back = wall([22.3, 12.45], [0, 12.45]), at = Array.from({ length: 16 }, (_, i) => 0.12 + (i * 22.05) / 15);
  back.box(0, back.long, 0, 0.36, 0.07, "#b9ad99"); back.timber({ posts: at.map((u) => [u, 0.36, 4.95, 0.18]), rails: [[0.45, 0, back.long, 0.17], [2.8, 0, back.long, 0.18], [4.9, 0, back.long, 0.12]] }, BEAM); for (let i = 1; i < 15; i += 3) for (const z of [1.1, 3.45]) inBay(back, (at[i] + at[i + 1]) / 2, 1.2, z, z + 1.3, { rows: 1 });
  return {
    id: "w361073233", zero: 145.98, name: "Daudenstraße 1", shapeSources: sources(361073233, photo("1"), "Stromberg - Daudenstraße 1.jpg"),
    notes: `${HEIGHTS} The front and the gable in the east follow two photos. A tree hides much of the gable in the west and the last meters of the one in the east, and the back is estimated.`, sections: b.out,
  };
}

/** Daudenstraße 2: a grey plastered gable with white frames, and a new white gable beside it, joined by a glass and zinc house behind. */
export function daudenstrasse_2() {
  const b = house(445117.514, 5739264.834, -162.92), { add, block, facet, pane, roof, wall } = b, WALL = "#bbb5b4", TRIM = "#ebeae6", ZINK = "#83898b", NEW = "#ecebe8", DARK = "#4b4e55", GLASS = "#3b444b";
  // The old house: the ridge runs into the block, and the right side of the roof ends at the zinc house
  add([[0, 0], [11.6, 0], [10.6, 3.4], [8.43, 10.55], [7.74, 12.6], [0.11, 12.67]], 0, 5.75, WALL);
  const top = [6.1, 12.35]; roof({ y0: 0, y1: 3.4, left: [-0.3, 5.85], right: [12.0, 5.95], top, wall: WALL, tile: RED });
  facet([[-0.3, 3.4, 5.85], [6.1, 3.4, 12.35], [4.75, 12.65, 12.35], [-0.2, 12.65, 5.85]], 5.6, WALL, RED); facet([[6.1, 3.4, 12.35], [7.5, 3.4, 10.83], [6.46, 10.5, 10.83], [5.06, 10.5, 12.35]], 10.5, WALL, RED); facet([[5.06, 10.5, 12.35], [8.43, 10.5, 8.69], [7.74, 12.65, 9.11], [4.75, 12.65, 12.35]], 5.6, WALL, RED);
  const f = wall([0, 0], [11.6, 0]);
  f.box(0, 11.6, 0, 0.38, 0.05, "#8f8d92"); for (const [a, c] of [[1.28, 2.03], [3.0, 3.78], [6.2, 6.98]]) f.box(a, c, 0.02, 0.24, 0.065, "#3a3a3d");
  f.quoins(0.03, 1, 0.38, 5.7, TRIM, { long: 0.62, short: 0.36, high: 0.31, d: 0.04 }); f.quoins(11.57, -1, 0.38, 5.5, TRIM, { long: 0.52, short: 0.28, high: 0.31, d: 0.04 });
  const win = (u, z0, z1, w = 0.9) => { f.box(u - w / 2 - 0.19, u + w / 2 + 0.19, z0 - 0.18, z1 + 0.18, 0.03, TRIM); f.box(u - w / 2, u + w / 2, z0, z1, 0.045, shade(TRIM, -26)); f.win(u, w - 0.06, z0 + 0.03, z1 - 0.02, { cols: 2, rows: 3, d: 0.06, t: 0.06 }); };
  for (const u of [1.58, 3.22, 6.62, 8.3, 10.01]) win(u, 1.14, 2.5); for (const u of [1.42, 3.15, 4.92, 6.6, 8.31, 10.05]) win(u, 4.04, 5.26);
  f.box(4.27, 5.63, 0.38, 2.89, 0.03, TRIM); f.box(4.5, 5.42, 0.38, 2.66, 0.045, shade(TRIM, -30)); f.door(4.98, 0.8, 0.42, 2.62, "#8b6a48", { over: 0.42, d: 0.06, pane: "#4b5054", panel: "#7d5e3f" }); f.box(4.35, 5.55, 0, 0.2, 0.55, "#98948f"); f.box(4.45, 5.45, 0.2, 0.38, 0.28, "#98948f");
  // Arched windows in the gable, the middle one blind, over one long sill
  f.box(3.98, 8.07, 6.5, 6.62, 0.13, TRIM); for (const u of [4.55, 6.05, 7.53]) { f.arch(u, 1.08, 6.6, 7.95, 8.24, 0.085, TRIM); if (u === 6.05) f.arch(u, 0.76, 6.62, 7.85, 8.06, 0.1, WALL); else f.win(u, 0.66, 6.7, 8.0, { cols: 2, rows: 3, d: 0.1, t: 0.055, arch: 0.14 }); }
  f.disc(6.02, 9.74, 0.47, 0.085, TRIM, 14); f.disc(6.02, 9.74, 0.29, 0.1, "#4a535a", 10); for (const a of [0, 1, 2]) { const [x, z] = [Math.cos(0.5 + a * 1.047) * 0.28, Math.sin(0.5 + a * 1.047) * 0.28]; f.bar(6.02 - x, 9.74 - z, 6.02 + x, 9.74 + z, 0.045, 0.125, "#eeeeea", { step: 0.12 }); }
  f.box(5.98, 6.06, 8.86, 8.94, 1.05, "#dddcd7");
  edge(f, [[-0.3, 5.85], top, [12.0, 5.95]], 5.72, WALL, "#d8d7d1", RED, { out: 0.24, thick: 0.42 }); block(11.98, 12.08, 0, 3.4, 5.72, 5.92, "#5d6163"); f.pipe(11.66, 0.3, 5.7, "#5d6163", -0.12);
  const q = wall([7.74, 12.66], [0.11, 12.7]); q.shape([[0, 9.0], [2.99, 12.25], [7.95, 5.4]], 0, 0.06, WALL); for (const [u, z] of [[1.6, 1.1], [5.6, 1.1], [1.6, 4.0], [5.6, 4.0], [3, 7.2]]) q.win(u, 1.0, z, z + 1.3, { cols: 2, rows: 3, d: 0.08 });
  const s = wall([0.11, 12.67], [0, 0]); for (const u of [2, 5, 8.2]) s.win(u, 0.9, 4.1, 5.2, { cols: 2, rows: 3 });

  // The new house: white gables that stand up as a broad band beside dark tiles
  const X = 17.0, EL = 5.95, ER = 6.2, H = 12.5; add([[12.72, 0], [21.09, 0.01], [21.23, 12.67], [12.72, 12.55]], 0, 5.9, NEW);
  for (const [y0, y1, up, c] of [[0, 0.75, 0.12, NEW], [0.75, 11.8, 0, DARK], [11.8, 12.55, 0.12, NEW]]) roof({ y0, y1, left: [12.62, EL + up], right: [21.25, ER + up], top: [X, H + up], wall: NEW, tile: c });
  const g = wall([12.72, 0], [21.09, 0.01]), tall = (h, u, w, z0, z1, { rail = 0, shut = 0 } = {}) => { h.box(u - w / 2 - 0.03, u + w / 2 + 0.03, z0 - 0.06, z1 + 0.03, 0.02, "#2f3337"); h.win(u, w, z0, z1, { cols: w > 1.2 ? 1 : 2, rows: 1, frame: "#2f3337", pane: "#5c666e", d: 0.04, t: 0.07, shut, shutter: "#d3d4d3" }); if (rail) { h.box(u - w / 2 - 0.02, u + w / 2 + 0.02, z0 + 0.06, z0 + rail, 0.12, "#9fb4c4", { back: 0.08 }); h.box(u - w / 2 - 0.05, u + w / 2 + 0.05, z0 + rail, z0 + rail + 0.05, 0.14, "#3a4046", { back: 0.06 }); } };
  g.box(0, 8.37, 0, 0.14, 0.02, "#a9acb2"); for (const u of [2.08, 6.5]) { tall(g, u, 1.08, 0.1, 1.9); tall(g, u, 1.08, 2.65, 4.4); tall(g, u, 1.08, 5.22, 7.0, { rail: 0.85 }); } tall(g, 4.2, 1.36, 7.85, 9.68, { rail: 0.85, shut: 0.55 });
  block(12.5, 12.66, 0.1, 12.4, 5.75, 5.95, ZINK); block(21.2, 21.36, 0.1, 12.4, 6.0, 6.2, ZINK); for (const x of [14.3, 14.95]) block(x, x + 0.28, 3, 3.28, 8.2, 9.2, "#3c3f44");
  const side = wall([21.09, 0.01], [21.23, 12.67]); for (const u of [2.4, 6.3, 10.2]) for (const z of [0.6, 3.3]) tall(side, u, 1.1, z, z + 1.5); block(17.6, 20.7, 4.1, 8.9, 7.5, 10.7, ZINK); const box = wall([20.7, 4.1], [20.7, 8.9]); for (const u of [1.3, 3.5]) tall(box, u, 1.7, 7.9, 10.2);
  const rear = wall([21.23, 12.67], [12.72, 12.55]); for (const u of [2, 6.4]) for (const z of [0.6, 3.3]) tall(rear, u, 1.5, z, z + 1.6); tall(rear, 4.2, 1.8, 7.4, 9.6);

  // The house in between: dark glass, and zinc over it with two roof windows toward the street
  add([[10.5, 2.4], [12.76, 2.4], [12.76, 10.9], [8.6, 10.5]], 0, 8.4, GLASS); add([[7.4, 3.4], [15.1, 3.4], [15.1, 10.5], [6.1, 10.5], [6.1, 4.8]], 5, 10.9, ZINK); block(7.6, 10.52, 3.41, 6, 8.36, 11.45, ZINK, { roofColor: "#6f7578" });
  const v = wall([10.55, 2.4], [12.76, 2.4]); for (const u of [0.02, 1.08, 2.12]) v.box(u, u + 0.07, 0, 8.4, 0.05, "#2c3134"); for (const z of [2.7, 5.4, 7.6]) v.box(0, 2.21, z, z + 0.14, 0.05, "#2c3134"); for (const z of [3.2, 3.45, 3.7, 3.95, 5.8, 6.05, 6.3]) v.box(0.1, 2.1, z, z + 0.03, 0.03, "#aeb4b7"); v.box(1.25, 2.05, 0.05, 2.3, 0.07, "#4a5258", { windows: "glass" }); v.box(-0.1, 2.21, 8.05, 8.4, 0.25, "#d8d7d2");
  const k = wall([7.6, 3.4], [15.1, 3.4]); for (let u = 0.35; u < 7.4; u += 0.5) k.box(u, u + 0.03, 8.4, u < 2.95 ? 11.42 : 10.88, 0.03, "#6c7275"); for (const [u, z] of [[1.2, 10.55], [4.75, 9.75]]) { k.box(u - 0.52, u + 0.52, z - 0.62, z + 0.62, 0.06, "#4c5154"); k.box(u - 0.42, u + 0.42, z - 0.52, z + 0.52, 0.08, "#8c98a4", { windows: "glass" }); }
  return {
    id: "w361073158", zero: 145.99, name: "Daudenstraße 2", shapeSources: sources(361073158, photo("2"), "Stromberg - Daudenstraße 2.jpg"),
    notes: `${HEIGHTS} The gable in the old style, the glass joint and the left half of the new gable follow two photos. The right half of the new gable, the sides and the back are estimated, and the flat roofs follow an aerial photo of 2024.`, sections: b.out,
  };
}

/** Daudenstraße 4: a long timber house with two floors, and the ends of its beams showing between them. */
export function daudenstrasse_4() {
  const b = house(445137.277, 5739270.425, -164.30), { add, block, saddle, wall } = b, INK = "#332f2f", STONE = "#a79c8b", TILE = "#a35e43", L = 19.75;
  add([[0, 0], [L, 0], [19.6, 11.18], [-0.02, 11.14]], 0, 6.4, WHITE);
  const r = saddle({ x0: 0, x1: L, front: [-0.55, 6.3], back: [11.7, 6.3], top: [5.6, 12.53], wall: WHITE, tile: TILE, base: 6.26 });
  for (const [y0, y1] of [[-0.58, 0.05], [11.1, 11.73]]) block(-0.05, L + 0.05, y0, y1, 6.0, 6.27, "#242222"); block(-0.3, L + 0.2, -0.68, -0.54, 6.2, 6.33, "#5a5d5f");
  // Low flat rooms behind
  add([[0.7, 11.1], [14.4, 11.15], [14.4, 13.9], [5.64, 13.84], [5.6, 15.44], [0.69, 15.39]], 0, 3.8, "#d9d6cf", { roofColor: "#7b7a77" }); add([[14.4, 11.15], [19.58, 11.18], [19.53, 12.98], [18.64, 13.93], [14.4, 13.9]], 0, 6.3, "#d9d6cf", { roofColor: "#7b7a77" });
  const back = wall([18.64, 13.92], [5.64, 13.84]); for (const u of [1.6, 6.2, 8.6, 11]) back.win(u, 1.2, 1.0, 2.3); back.win(1.6, 1.2, 4.1, 5.3);

  const f = wall([0, 0], [L, 0]);
  f.box(0, L, 0, 0.3, 0.08, STONE); for (const u of [6.1, 10.4]) f.box(u - 0.4, u + 0.4, 0.02, 0.22, 0.095, "#3b3a38");
  const up = [1.26, 2.24, 3.25, 5.0, 6.2, 7.93, 8.32, 9.45, 9.75, 10.85, 11.15, 11.42, 12.5, 12.72, 13.8, 14.12, 15.25, 15.6, 15.95, 17.1, 17.76, 18.87], down = [0.95, 1.3, 2.46, 2.85, 3.95, 5.0, 6.05, 6.4, 7.4, 7.93, 8.25, 9.27, 9.7, 10.75, 11.17, 11.5, 12.55, 12.85, 13.9, 14.1, 15.2, 15.45, 16.1, 17.05, 17.85, 19.0];
  const above = [5.6, 8.88, 10.3, 11.96, 13.26, 14.68, 16.52, 18.31], below = [1.88, 6.9, 8.76, 10.22, 12.02, 13.38, 16.57, 18.42], gaps = (posts, us) => { const all = [0.2, ...posts, L - 0.1]; return all.slice(0, -1).map((a, i) => [a, all[i + 1]]).filter(([a, c]) => !us.some((u) => u > a && u < c)); };
  f.timber({
    posts: [[0.1, 0.3, 6.05, 0.2], [L - 0.12, 0.3, 6.05, 0.24], ...up.map((u) => [u, 3.4, 6.05, 0.15]), ...down.map((u) => [u, 0.3, 3.1, 0.16])],
    rails: [[0.4, 0, 14.1, 0.18], [0.4, 15.2, L, 0.18], [3.42, 0, L, 0.2], [3.03, 0, L, 0.16], ...rails(gaps(up, above), [5.15, 4.3], 0.13), ...rails(gaps(down, [...below, 14.65]), [2.13, 1.16], 0.13), ...above.map((u) => [4.3, u - 0.55, u + 0.55, 0.15]), ...below.map((u) => [0.93, u - 0.5, u + 0.5, 0.15])],
  }, INK, { d: 0.036 }); braces(f, [[3.58, 3.4, 4.87, 6.0], [7.72, 3.4, 6.36, 6.0]], INK, WHITE);
  for (let i = 0; i < 18; i++) f.box(0.12 + i * 1.12, 0.36 + i * 1.12, 3.13, 3.31, 0.16, i % 2 ? INK : "#3d3836");
  for (const u of above) inBay(f, u, 0.94, 4.42, 5.8, { frame: "#e7e6e2" }); for (const u of below) { inBay(f, u, 0.88, 1.06, 2.86, { rows: 1, bar: 0.27, frame: "#e7e6e2" }); for (const s of [-1, 1]) f.bar(u + s * 0.35, 1.42, u + s * 0.06, 1.34, 0.03, 0.084, "#e7e6e2", { step: 1 }); f.box(u - 0.43, u + 0.43, 2.36, 2.43, 0.1, "#efeeea"); }
  f.box(14.18, 15.12, 0.3, 3.0, 0.02, "#262525"); f.door(14.68, 0.86, 0.32, 2.3, "#3a3938", { d: 0.05, panel: "#454442" }); f.win(14.6, 0.72, 2.42, 2.9, { cols: 2, rows: 1, d: 0.05 }); f.box(13.95, 15.35, 0, 0.18, 0.75, STONE); f.box(14.1, 15.2, 0.18, 0.32, 0.4, STONE);
  f.pipe(0.02, 0.2, 6.0, "#74787a", 0.1); f.pipe(L - 0.02, 0.2, 6.0, "#74787a", 0.1);

  // The gable toward the narrow way in the east: dark boards at the top, a hatch and wide windows
  const g = wall([0, 11.14], [0, 0]), G = g.long, roof = (u) => Math.min(r.F(G - u), r.B(G - u));
  edge(g, [[-0.56, 6.3], [5.54, 12.53], [G + 0.55, 6.3]], 6.12, WHITE, "#d6d5d0", TILE, { out: 0.4, thick: 0.3 });
  g.box(0, G, 0, 0.3, 0.07, STONE); g.under(3.95, 7.0, 10.2, (u) => roof(u) - 0.34, 6, 0.1, "#40342c"); for (let u = 4.2; u < 6.9; u += 0.3) g.box(u, u + 0.03, 10.2, roof(u) - 0.42, 0.115, "#2e2622");
  g.timber({ posts: [[0.12, 0.3, 6.15, 0.24], [G - 0.13, 0.3, 6.15, 0.24], ...[1.3, 2.6, 3.9, 5.1, 6.38, 7.68, 8.87, 10.02].map((u) => [u, 3.3, 6.15, 0.15]), [8.87, 0.3, 3.2, 0.2], [10.02, 0.3, 3.2, 0.18]], rails: [[3.3, 0, G, 0.18], [4.3, 0, G, 0.13], [5.24, 6.45, 7.65, 0.13], [5.24, 10.05, G, 0.13], ...rails([[0.2, 1.3], [1.3, 2.6]], [5.24], 0.13), [2.12, 10.05, G, 0.13], [1.16, 10.05, G, 0.13], [0.4, 8.87, G, 0.17]] }, INK, { d: 0.036 }); braces(g, [[10.16, 3.3, 10.98, 6.15], [10.2, 0.4, 10.98, 3.25]], INK, WHITE);
  g.timber({ posts: [2.0, 3.25, 4.55, 5.86, 7.15, 8.5, 9.8].map((u) => [u, 6.25, Math.min(10.15, roof(u) - 0.35), 0.14]), rails: [[6.21, 0, G, 0.2], [7.66, 1.5, G - 1.5, 0.13], [9.02, 2.8, G - 2.8, 0.13], [10.18, 3.95, 7.2, 0.14]] }, INK, { d: 0.1 });
  g.box(5.94, 7.07, 7.73, 8.95, 0.12, "#4b3b30"); for (const z of [8.0, 8.7]) g.box(6.0, 7.0, z, z + 0.05, 0.135, "#2e2622");
  const three = (u, w, z0, z1) => { g.win(u, w, z0, z1, { cols: 3, rows: 2, d: 0.05, t: 0.075 }); g.box(u - w / 2 - 0.1, u + w / 2 + 0.1, z0 - 0.1, z0, 0.14, INK); };
  three(5.6, 1.45, 4.42, 5.72); three(3.25, 1.1, 4.42, 5.72); three(6.05, 1.55, 1.26, 2.8); three(2.6, 1.55, 1.26, 2.8);
  for (const u of [8.28, 9.45]) { g.box(u - 0.57, u + 0.57, 4.36, 5.98, 0.04, INK); inBay(g, u, 0.88, 4.44, 5.74, { d: 0.06, rows: 3 }); } inBay(g, 9.45, 0.88, 1.32, 2.72);
  const h = wall([L, 0], [19.6, 11.18]), H = h.long; edge(h, [[-0.55, 6.3], [5.6, 12.53], [H + 0.52, 6.3]], 6.12, WHITE, "#d6d5d0", TILE, { out: 0.3 });
  h.timber({ posts: [0.12, 2.3, 4.5, 6.7, 8.9, H - 0.12].map((u) => [u, 0.3, 6.15]), rails: rails([[0, H]], [0.4, 2.1, 3.3, 4.7]) }, INK); h.timber({ posts: [3.4, 5.6, 7.8].map((u) => [u, 6.25, Math.min(r.F(u), r.B(u)) - 0.4]), rails: [[6.21, 0, H, 0.2], [8.4, 2.3, H - 2.3]] }, INK, { d: 0.1 });
  return {
    id: "w361073154", zero: 146.07, name: "Daudenstraße 4", shapeSources: sources(361073154, photo("4"), photo("2"), "Stromberg - Daudenstraße 2.jpg"),
    notes: `${HEIGHTS} The front and the right half of the gable follow three photos. A neighbor hides the rest of that gable, which is estimated like the other gable and the back.`, sections: b.out,
  };
}

/** Daudenstraße 12: brick under a big dark hip roof, half hidden by ivy, with two garages and a terrace beside it. */
export function daudenstrasse_12() {
  const b = house(445185.571, 5739268.708, 160.71), { add, block, facet, pane, wall } = b, BRICK = "#8f6150", OLD = "#8d6856", TILE = "#5b5f66", FASCIA = "#8b8e92", STONE = "#a9a59b", GAP = "#63483d", SHUT = "#cfcdc8";
  add([[-4.24, 0.72], [10.8, 0], [10.86, 10.95], [-3.41, 11.17]], 0, 6.15, BRICK);
  const [A, B, C, D] = [[-4.8, 0.3], [11.35, -0.5], [11.4, 11.5], [-3.95, 11.72]]; add([A, B, C, D], 6.02, 6.36, FASCIA);
  const up = facet([[...A, 6.4], [...B, 6.4], [7.6, 5.4, 11.93], [0.1, 5.5, 11.7]], 6.3, TILE, TILE); facet([[...B, 6.4], [...C, 6.4], [7.6, 5.4, 11.93]], 6.3, TILE, TILE); facet([[...D, 6.4], [...C, 6.4], [7.6, 5.4, 11.93], [0.1, 5.5, 11.93]], 6.3, TILE, TILE); const left = facet([[...A, 6.4], [0.1, 5.5, 11.8], [...D, 6.4]], 6.3, TILE, TILE);
  for (const [x0, x1, y0, y1] of [[2.8, 3.95, 3.95, 4.8], [-1.0, 0.0, 1.55, 2.35], [2.5, 3.65, 1.25, 2.2], [4.9, 6.0, 1.15, 2.05]]) pane(x0, x1, y0, y1, up); pane(-3.65, -2.85, 5.1, 6.0, left); pane(1.6, 2.6, 8.4, 9.3, facet([[...D, 6.2], [...C, 6.2], [7.6, 5.4, 11.73]], 6.1, TILE, TILE));
  block(0.02, 7.6, 5.38, 5.56, 11.8, 12.02, "#6a6e75");

  const f = wall([-4.24, 0.72], [10.8, 0]), e = f, X = 4.24;
  /** A white window in the brick, with a sill of tiles under it. `shut` is how far the shutter is down. */
  const win = (h, u, w, z0, z1, more) => { h.box(u - w / 2 - 0.09, u + w / 2 + 0.09, z0 - 0.14, z0 - 0.02, 0.1, GAP); h.win(u, w, z0, z1, { cols: 1, rows: 1, t: 0.09, shutter: SHUT, ...more }); };
  f.rows(0, f.long, 0.2, 6, 0.45, shade(BRICK, -14));
  win(e, 1.7, 0.95, 4.17, 5.68, { shut: 0.5 }); win(f, X + 1.35, 0.98, 4.12, 5.62); win(f, X + 4.9, 0.98, 4.12, 5.62); win(f, X + 8.5, 0.95, 4.12, 5.6, { shut: 0.9 }); win(f, X + 1.7, 1.1, 1.15, 2.7); win(f, X + 5.6, 1.1, 1.15, 2.7);
  f.box(X + 7.25, X + 9.95, 1.0, 2.88, 0.015, "#6b5145"); win(f, X + 7.85, 0.82, 1.12, 2.76, { d: 0.03 }); win(f, X + 9.1, 0.86, 1.12, 2.76, { d: 0.03 }); f.pipe(X + 10.62, 0.2, 5.95, "#9a9d9f", 0.1);
  // The entrance under the concrete slab
  e.box(0, 2.42, 0.42, 3.05, 0.015, "#33312f"); e.box(0.84, 1.9, 0.5, 2.7, 0.05, "#76777a"); for (const u of [0.78, 1.93]) e.box(u - 0.03, u + 0.04, 0.45, 2.72, 0.07, "#a9acae"); e.box(1.0, 1.16, 1.35, 1.5, 0.08, "#4a4c4e"); e.box(-0.2, 2.75, 0, 0.22, 1.5, "#8e8b85"); e.box(-0.2, 2.6, 0.2, 0.42, 1.0, "#98958f"); e.box(0.3, 1.25, 0.22, 0.55, 1.35, "#a27a68", { back: 1.05 }); for (let i = 0; i < 6; i++) e.box(0.34 + i * 0.15, 0.46 + i * 0.15, 0.55, 0.64 + 0.08 * chance(i, 2), 1.3, ["#d9a83a", "#b8542f", "#5f7547"][i % 3], { back: 1.1 });
   e.box(-0.1, 1.85, 3.05, 3.5, 0.6, STONE);
  ivy(f, [[1.95, 4.2], [2.6, 5.3], [4.2, 5.6], [5.05, 4.4], [6.4, 4.0], [7.6, 3.9], [8.8, 3.5], [10, 3.2], [10.6, 1.9]]);
  const r = wall([10.8, 0], [10.86, 10.95]), back = wall([10.86, 10.95], [-3.41, 11.17]); for (const h of [r, back]) for (const u of h === r ? [2.4, 5.6, 8.6] : [1.8, 5, 8.6, 12.2]) for (const z of [1.15, 4.12]) win(h, u, 1.2, z, z + 1.45, { cols: 2 });
  const s = wall([-3.41, 11.17], [-4.24, 0.72]); win(s, 9.3, 0.8, 3.6, 5.6); win(s, 5.6, 2.2, 3.55, 5.6, { cols: 2 });

  const g = house(445195.094, 5739262.931, 156.1), GW = 6.76, DOOR = "#8c8078"; g.add([[0, 0], [GW, 0], [6.75, 9.44], [-0.02, 8.95]], 0, 3.05, OLD); g.add([[-0.12, -0.12], [GW, -0.12], [6.75, 9.44], [-0.12, 8.95]], 3.03, 3.5, STONE, { roofColor: "#8b8983" });
  const d = g.wall([0, 0], [GW, 0]), side = g.wall([-0.02, 8.95], [0, 0]); for (const [u0, u1] of [[0.85, 3.75], [4.65, 5.72]]) { d.box(u0, u1, 0.05, 2.62, 0.02, DOOR); for (let u = u0 + 0.12; u < u1 - 0.04; u += 0.24) d.box(u, u + 0.045, 0.05, 2.6, 0.04, shade(DOOR, -20)); }
  ivy(d, [[5.5, 2.3], [6.0, 3.0], [GW, 3.0]]); for (const h of [d, side]) for (let i = 0; i < 4; i++) h.box(0, h.long, 3.52 + i * 0.22, 3.71 + i * 0.22, 0.1, "#efeeea", { back: 0.05 });
  // Slats and an awning over the terrace
  for (const y of [0.5, 4.4, 8.2]) { g.block(3.9, 4.02, y, y + 0.12, 3.5, 5.35, "#c8c4ba"); g.facet([[3.7, y, 5.3], [6.76, y, 5.95], [6.76, y + 0.12, 5.95], [3.7, y + 0.12, 5.3]], null, "#c8c4ba", "#c8c4ba"); } for (let i = 0; i < 6; i++) g.block(3.8 + i * 0.52, 3.9 + i * 0.52, 0.35, 8.6, 5.33 + i * 0.11, 5.43 + i * 0.11, "#cfcbc1");
  g.facet([[3.75, -0.1, 5.45], [6.9, -0.1, 6.0], [6.9, 0.3, 6.05], [3.75, 0.3, 5.5]], 5.35, "#a9a7a1", "#b5b3ad");
  const about = `${HEIGHTS} The front follows a photo, with its ivy, which hides the windows of the ground floor in the middle. The other sides are estimated, and the roof windows at the back are left out.`;
  return [
    { id: "w443632118", zero: 146.73, name: "Daudenstraße 12", shapeSources: sources(443632118, photo("s12")), notes: about, sections: b.out },
    { id: "w1110051407", zero: 147.0, name: "Garage", shapeSources: sources(1110051407, photo("s12")), notes: `${HEIGHTS} The front follows a photo, and the terrace over it is simplified.`, sections: g.out },
  ];
}

/** Daudenstraße 16: a timber gable with a round arched barn door, carved brackets and grey boards at the top. */
export function daudenstrasse_16() {
  const b = house(445226.503, 5739232.968, 130.84), { add, block, roof, wall } = b, INK = "#3b3433", GREY = "#8b8782", STONE = "#b5ab98", W = 9.62;
  add([[0, 0], [W, 0], [9.84, 12.3], [-0.09, 12.3]], 0, 4.6, WHITE);
  const r = roof({ y0: 0, y1: 12.32, left: [-0.27, 4.48], right: [10.09, 4.48], top: [4.68, 11.43], wall: WHITE, tile: RED, base: 4.46 });
  const f = wall([0, 0], [W, 0]);
  edge(f, [[-0.27, 4.48], [4.68, 11.43], [10.09, 4.48]], 4.45, WHITE, "#8f867f", RED, { out: 0.32, thick: 0.34 });
  f.box(0, W, 0, 0.36, 0.1, STONE);
  const bay = [0.29, 1.87, 3.57, 6.93, 8.25, 9.5], left = [[0.4, 1.78], [1.96, 3.4]], right = [[7.1, 8.16], [8.34, 9.4]];
  f.timber({
    posts: [[0.29, 0.36, 4.35, 0.16], [1.87, 0.36, 4.35, 0.16], [3.57, 0.36, 4.35, 0.36], [6.93, 0.36, 4.35, 0.34], [8.25, 0.36, 4.35, 0.18], [9.5, 0.36, 4.35, 0.24]],
    rails: [...rails(left, [3.27, 2.76, 1.12], 0.12), ...rails(right, [3.48, 2.38, 1.29], 0.14)],
  }, INK, { d: 0.036 }); braces(f, [[7.24, 0.36, 8.2, 3.45]], INK, WHITE);
  // Brackets with painted tips under the floor above, and smaller ones under the boards
  for (const [i, u] of [...bay, 5.25].entries()) { f.box(u - 0.1, u + 0.1, 4.0, 4.3, 0.26, INK); f.box(u - 0.09, u + 0.09, 3.78, 4.0, 0.17, "#4b4342"); f.box(u - 0.09, u + 0.09, 3.7, 3.78, 0.19, ["#8d8a4e", "#8fa3a4", "#a59a6a"][i % 3]); f.box(u - 0.1, u + 0.1, 4.2, 4.3, 0.28, "#6d5a68"); }
  for (const u of [2.6, 3.63, 4.67, 5.7, 6.75]) { f.box(u - 0.09, u + 0.09, 7.05, 7.32, 0.26, INK); f.box(u - 0.08, u + 0.08, 6.8, 7.05, 0.18, "#8f9a86"); }
  // Two wide white frames to the left of the door
  for (const [a, c, u] of [[0.33, 1.8, 1.24], [1.94, 3.36, 2.66]]) { f.box(a, c, 1.18, 2.72, 0.06, "#f2f1ee"); f.box(a + 0.04, c - 0.04, 1.24, 2.66, 0.08, "#e3e2de"); f.win(u, 0.96, 1.33, 2.56, { cols: 2, rows: 3, d: 0.1, t: 0.07 }); f.box(a, c, 1.14, 1.22, 0.14, "#f2f1ee"); }
  // The barn door: a braided arch around two quarter circles of glass, a door on the left and plaster on the right
  const M = 5.26, BRAID = "#7f95a3";
  f.box(3.75, 6.77, 0.36, 3.86, 0.05, "#4b3d33"); for (const [z, u0, u1] of [[3.75, 3.9, 6.65], [3.66, 4.0, 6.6], [3.57, 6.0, 6.7]]) f.box(u0, u1, z - 0.012, z + 0.02, 0.062, "#8f7a4c"); for (const [a, c] of [[3.76, 5.16], [5.4, 6.76]]) f.box(a, c, 3.88, 4.27, 0.05, WHITE);
  f.arch(M, 3.24, 0.75, 2.05, 3.64, 0.075, BRAID, { n: 16 }); f.arch(M, 3.0, 0.7, 2.05, 3.5, 0.09, "#352f2e", { n: 16 }); for (let i = 0; i < 26; i++) { const a = Math.PI * ((i + 0.5) / 26), [x, z] = [Math.cos(a) * 1.56, Math.sin(a) * 1.52]; f.bar(M + x * 0.98, 2.05 + z * 0.98, M + x * 1.025, 2.05 + z * 1.025, 0.05, 0.1, i % 2 ? "#e4e0c8" : "#4f6a7a", { step: 1 }); } for (const s of [-1, 1]) for (let z = 0.85; z < 2.0; z += 0.24) f.box(M + s * 1.56 - 0.05, M + s * 1.56 + 0.05, z, z + 0.09, 0.1, "#e4e0c8");
  for (const s of [-1, 1]) { // Each fan of glass, as a quarter of a circle
    const [a, c] = s < 0 ? [M - 1.42, M - 0.1] : [M + 0.1, M + 1.42], up = (R) => (u) => 2.44 + Math.sqrt(Math.max(0, R * R - (u - M) ** 2)) * 0.74; f.under(a, c, 2.42, up(1.44), 8, 0.105, "#efeeea"); f.under(s < 0 ? a + 0.07 : c - 1.24, s < 0 ? a + 1.24 : c - 0.07, 2.49, up(1.36), 8, 0.12, "#46525a", { windows: "glass" });
    for (const q of [0.36, 0.72, 1.12]) f.bar(M + s * (0.1 + 0.2 * Math.cos(q)), 2.48 + 0.15 * Math.sin(q), M + s * 1.32 * Math.cos(q), 2.46 + 0.97 * Math.sin(q), 0.035, 0.135, "#efeeea", { step: 0.07 }); for (let i = 0; i < 4; i++) { const [p, q] = [i, i + 1].map((k) => 0.12 + k * 0.33); f.bar(M + s * (0.05 + 0.74 * Math.cos(p)), 2.46 + 0.6 * Math.sin(p), M + s * (0.05 + 0.74 * Math.cos(q)), 2.46 + 0.6 * Math.sin(q), 0.035, 0.137, "#efeeea", { step: 0.12 }); } f.box(s < 0 ? M - 0.3 : M + 0.1, s < 0 ? M - 0.1 : M + 0.3, 2.46, 2.62, 0.14, "#efeeea");
  }
  f.box(3.8, 6.72, 2.3, 2.42, 0.12, INK); f.box(M - 0.09, M + 0.09, 0.36, 3.5, 0.14, INK); f.door(4.64, 1.02, 0.38, 2.28, "#2d3a39", { d: 0.105, panel: "#374645" }); for (let i = 0; i < 9; i++) f.box(4.28 + (i % 3) * 0.25, 4.49 + (i % 3) * 0.25, 1.42 + Math.floor(i / 3) * 0.24, 1.62 + Math.floor(i / 3) * 0.24, 0.14, "#313f41");
  for (const [a, c] of [[5.42, 6.06], [6.17, 6.7]]) for (const [z0, z1] of [[0.4, 1.24], [1.37, 2.28]]) f.box(a, c, z0, z1, 0.11, WHITE); f.box(3.35, 5.4, 0, 0.34, 0.42, "#9d9685");
  // The gable
  const G = [1.55, 2.6, 3.63, 4.68, 5.71, 6.75, 7.79];
  f.timber({ posts: G.map((u) => [u, 4.5, Math.min(7.35, r.at(u) - 0.4), 0.15]), rails: [[4.38, -0.05, W + 0.1, 0.2], [5.46, 0.6, 8.95, 0.13], [6.43, 1.3, 8.25, 0.13], [7.33, 1.85, 7.65, 0.14]] }, INK, { d: 0.1 });
  f.box(1.58, 2.56, 4.47, 5.42, 0.13, "#f2f1ee"); f.win(2.12, 0.66, 4.62, 5.3, { cols: 2, rows: 2, d: 0.15, t: 0.06 });
  f.shape([[1.95, 7.5], [4.68, 11.12], [7.52, 7.5]], 7.38, 0.13, GREY); for (let u = 2.2; u < 7.4; u += 0.2) f.box(u, u + 0.022, 7.4, r.at(u) - 0.5, 0.145, shade(GREY, u % 0.6 < 0.2 ? -34 : -22));
  // The side along the garden gate, with its eaves low over the timber
  const g = wall([W, 0], [9.84, 12.3]), S = g.long; g.box(0, S, 0, 0.34, 0.08, STONE); g.timber({ posts: [[0.17, 0.34, 4.5, 0.34], [1.35, 2.4, 4.5, 0.14], ...[2.42, 3.6, 4.8, 6.0, 7.3, 8.6, 9.9, 11.2].map((u) => [u, 0.34, 4.5, 0.18]), [S - 0.12, 0.34, 4.5, 0.24]], rails: [[0.42, 0, S, 0.16], ...rails([[0.3, S]], [3.5, 2.4, 1.29], 0.14)] }, INK, { d: 0.036 }); braces(g, [[1.75, 0.45, 0.4, 3.45]], INK, WHITE);
  for (const u of [4.2, 7.95, 10.55]) inBay(g, u, 0.84, 1.42, 2.28, { rows: 2 }); block(10.06, 10.17, -0.1, 12, 4.36, 4.48, "#5d6163"); g.pipe(0.3, 0.3, 4.4, "#5d6163", 0.12);
  const back = wall([9.84, 12.3], [-0.09, 12.3]), B = (u) => r.at(9.88 - u); edge(back, [[-0.25, 4.48], [5.2, 11.43], [10.15, 4.48]], 4.45, WHITE, "#8f867f", RED, { out: 0.15 }); back.timber({ posts: [0.2, 2.4, 4.6, 6.9, 9.6].map((u) => [u, 0.3, 4.4]), rails: rails([[0, back.long]], [0.4, 2.4]) }, INK); back.timber({ posts: [2.4, 4.6, 6.9].map((u) => [u, 4.4, B(u) - 0.45]), rails: [[4.38, 0, back.long, 0.18], [6.4, 1.9, 8.1]] }, INK, { d: 0.1 }); for (const u of [1.3, 3.5, 5.75]) inBay(back, u, 1.1, 1.0, 2.2);
  return {
    id: "w730255616", zero: 147.23, name: "Daudenstraße 16", shapeSources: sources(730255616, "Stromberg - Daudenstraße 16.jpg", "Daudenstrasse, 1, Stromberg, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The gable follows two photos, without the words carved over the door. The first meters of the side follow a photo, and the rest of it and the back are estimated.`, sections: b.out,
  };
}

/** Daudenstraße 16a: the dark brick house whose roof runs into the timber gable beside it. */
export function daudenstrasse_16a() {
  const b = house(445230.835, 5739227.371, 130.25), { add, block, facet, saddle, wall } = b, BRICK = "#7a5a50", STONE = "#a9a294", W = 7.06, top = [5.0, 11.1], F = (y) => 5.95 + ((y + 0.4) * 5.15) / 5.4;
  add([[0, 0], [W, 0], [6.89, 10.34], [0.04, 9.87]], 0, 5.95, BRICK);
  saddle({ x0: -0.35, x1: W, front: [-0.4, 5.95], back: [10.4, 5.95], top, hipL: { z: 5.95, x: 3.0 }, wall: BRICK, tile: RED, base: 5.93 });
  // The roof goes on until it meets the higher roof beside it, and so does a little of the wall
  facet([[W, 0, F(0)], [8.15, 0, F(0)], [11.5, 5, 11.1], [W, 5, 11.1]], F(0) - 0.1, BRICK, RED); facet([[W, 10.4, 5.95], [8.1, 10.4, 5.95], [11.5, 5, 11.1], [W, 5, 11.1]], 5.9, BRICK, RED); block(W, 8.1, 0.1, 0.5, 4.3, F(0) - 0.05, BRICK); block(-0.4, W + 0.55, -0.42, 0.04, 5.62, 5.92, "#5b4d47"); block(-0.42, W + 0.6, -0.52, -0.4, 5.84, 5.96, "#5d6163"); block(-0.37, 0.05, -0.1, 10.3, 5.62, 5.92, "#5b4d47");
  const f = wall([0, 0], [W, 0]), WHITEN = "#ecebe7"; f.box(0, W, 0, 0.55, 0.05, STONE); f.rows(0, W, 0.55, 5.6, 0.34, shade(BRICK, -12)); f.box(1.5, 2.3, 0.12, 0.36, 0.065, "#3d3a37");
  const win = (h, u, z0, z1, w = 1.04) => { h.box(u - w / 2 - 0.02, u + w / 2 + 0.02, z0 - 0.02, z1 + 0.02, 0.015, "#4b3a34"); h.win(u + 0.08, w - 0.16, z0, z1, { cols: 2, rows: 3, d: 0.03, t: 0.07 }); h.box(u - w / 2 - 0.1, u + w / 2 + 0.1, z0 - 0.12, z0 - 0.02, 0.1, "#57443d"); }, box = (h, u, z) => { for (const a of [0, 0.14]) h.box(u - 0.62, u + 0.62, z + a, z + a + 0.03, 0.26, WHITEN, { back: 0.22 }); for (const a of [-0.6, -0.2, 0.2, 0.57]) h.box(u + a, u + a + 0.03, z, z + 0.16, 0.25, WHITEN, { back: 0.1 }); };
  for (const u of [2.05, 3.57, 5.35]) { win(f, u, 4.05, 5.3); box(f, u, 4.03); } for (const u of [2.05, 3.57]) { win(f, u, 1.33, 2.62); box(f, u, 1.31); }
  f.box(4.8, 6.0, 0.4, 2.64, 0.02, "#3b2f2b"); f.door(5.4, 1.0, 0.42, 2.5, "#54443c", { d: 0.04, pane: "#4a5257", over: 0.36 }); f.box(4.7, 6.1, 0, 0.2, 0.75, STONE); f.box(4.8, 6.0, 0.2, 0.4, 0.4, STONE); f.pipe(0.12, 0.2, 5.8, "#4e4641");
  for (const [h, us] of [[wall([0.04, 9.87], [0, 0]), [2.2, 5, 7.8]], [wall([6.89, 10.34], [0.04, 9.87]), [1.5, 3.5, 5.4]]]) for (const u of us) for (const z of [1.33, 4.05]) win(h, u, z, z + 1.27);
  return {
    id: "w779535460", zero: 147.23, name: "Daudenstraße 16a", shapeSources: sources(779535460, "Daudenstrasse, 1, Stromberg, Oelde, Landkreis Warendorf.jpg", "Stromberg - Daudenstraße 16.jpg"),
    notes: `${HEIGHTS} The front follows two photos that show it from the side. The other walls are estimated.`, sections: b.out,
  };
}

/** Daudenstraße 17: a red timber house with a round arched barn door and weathered boards, and the ivy covered sheds behind it. */
export function daudenstrasse_17() {
  const b = house(445255.058, 5739216.373, -47.65), { add, block, chimney, facet, roof, wall } = b, PLASTER = "#c46a54", INK = "#3b322e", TILE = "#5b5552", OLD = "#756b60", W = 9.84, DOOR = "#2d4243";
  add([[0, 0], [W, -0.06], [9.88, 9.37], [-0.19, 9.43]], 0, 4.55, PLASTER);
  const r = roof({ y0: 0, y1: 9.4, left: [-0.34, 4.49], right: [10.1, 4.49], top: [5.1, 10.5], wall: PLASTER, tile: TILE, base: 4.47 });
  const f = wall([0, 0], [W, -0.06]), pair = (h, a, c, z0, z1, rows, d = 0.05) => { const m = (a + c) / 2, w = (c - a) / 2; h.win(a + w / 2, w, z0, z1, { cols: 2, rows, d, t: 0.05, frame: "#eceae6" }); h.win(m + w / 2, w, z0, z1, { cols: 2, rows, d, t: 0.05, frame: "#eceae6" }); h.box(a - 0.06, c + 0.06, z0 - 0.07, z0, d + 0.05, "#d9d7d1"); };
  edge(f, [[-0.34, 4.49], [5.1, 10.5], [10.1, 4.49]], 4.47, PLASTER, "#7d7871", TILE, { out: 0.34, thick: 0.3 });
  f.box(0.6, W, 0, 0.2, 0.06, "#a39a88"); f.box(0.05, 0.68, 0, 0.42, 0.14, "#a39a88");
  f.timber({
    posts: [[0.2, 0.3, 4.48, 0.26], [0.54, 0.4, 4.48, 0.3], [3.7, 0.2, 4.48, 0.3], [4.14, 1.0, 4.48, 0.1], [5.35, 0.2, 4.48, 0.18], [6.82, 0.2, 4.48, 0.18], [8.22, 0.2, 4.48, 0.18], [9.75, 0.2, 4.48, 0.17]],
    rails: [...rails([[3.85, 9.75]], [3.47, 2.32], 0.13), [0.98, 3.85, 5.3, 0.13], [1.25, 6.9, 9.7, 0.12]],
  }, INK, { d: 0.036 }); braces(f, [[7.82, 0.35, 6.95, 3.6]], INK, PLASTER);
  for (const u of [5.35, 6.82, 8.22]) for (const [k, z] of [[0.24, 4.3], [0.18, 4.14], [0.13, 3.96]]) f.box(u, u + k, z, z + 0.17, 0.06, INK);
  for (const [a, c] of [[4.22, 5.12], [5.72, 6.66]]) { pair(f, a, c, 3.6, 4.42, 2); pair(f, a, c, 1.1, 2.22, 3); }
  // The barn door: a strip of windows, a heavy beam and an arch over two dark green leaves
  const M = 2.05; f.box(0.68, 3.56, 0.2, 4.48, 0.03, INK); f.box(0.7, 3.55, 3.42, 3.78, 0.075, "#463b34"); for (let i = 0; i < 3; i++) f.win(1.285 + i * 0.87, 0.87, 3.82, 4.43, { cols: 3, rows: 2, d: 0.08, t: 0.055, frame: "#eceae6" }); f.box(0.82, 3.5, 3.77, 3.82, 0.12, "#d9d7d1");
  f.arch(M, 2.96, 0.2, 2.4, 3.58, 0.05, "#463b34", { n: 14 }); f.arch(M, 2.7, 0.2, 2.35, 3.44, 0.064, "#1f2a2a", { n: 14 }); f.arch(M, 2.62, 0.2, 2.35, 3.4, 0.076, DOOR, { n: 14 }); for (const s of [-1, 1]) f.shape(s < 0 ? [[0.72, 3.4], [0.74, 3.4], [1.02, 3.4]] : [[3.12, 3.4], [3.44, 3.4], [3.52, 3.4]], 3.3, 0.086, PLASTER);
  for (const s of [-1, 1]) {
    const [a, c] = s < 0 ? [M - 1.17, M - 0.16] : [M + 0.16, M + 1.17], up = (u) => 2.4 + Math.sqrt(Math.max(0, 1.21 ** 2 - (u - M) ** 2)) * 0.78; f.under(a, c, 2.52, up, 7, 0.09, "#4e6165", { windows: "glass" }); f.box(s < 0 ? c - 0.26 : a, s < 0 ? c : a + 0.26, 2.52, 2.68, 0.104, DOOR);
    for (const q of [0.3, 0.68, 1.1]) f.bar(M + s * (0.14 + 0.24 * Math.cos(q)), 2.54 + 0.18 * Math.sin(q), M + s * (0.1 + 1.05 * Math.cos(q)), 2.48 + 0.86 * Math.sin(q), 0.035, 0.104, DOOR, { step: 0.07 });
    // Boards laid in diamonds on each leaf
    const m = M + s * 0.66, X = (u) => Math.max(M - 1.28, Math.min(M + 1.28, u)); for (const k of [0.2, 0.42]) for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) f.bar(m + p * k, 1.3, m, 1.3 + q * k, 0.03, 0.09, "#1c2a2b", { step: 0.07 });
    for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const k of [0.2, 0.42]) f.bar(X(m + p * 0.55), 1.3 + q * (k - 0.12), m, 1.3 + q * (k + 0.43), 0.03, 0.09, "#1c2a2b", { step: 0.07 });
  }
  f.box(M - 1.33, M + 1.33, 2.26, 2.36, 0.12, "#3c5455"); f.box(M - 0.07, M + 0.07, 0.22, 3.36, 0.11, "#354c4d"); f.box(0.45, 0.78, 2.14, 2.24, 0.12, "#8f8676"); f.box(3.62, 3.76, 1.95, 2.2, 0.075, "#e4e2dc");
  // The gable
  const G = [2.02, 3.5, 4.85, 6.12, 7.42, 8.66];
  f.box(0, W, 4.5, 4.66, 0.13, OLD); f.timber({ posts: G.map((u) => [u, 4.66, Math.min(7.15, r.at(u) - 0.36), 0.15]), rails: [[5.9, 1.62, 8.6, 0.14]] }, INK, { d: 0.1 }); f.box(2.1, 3.42, 5.84, 5.96, 0.112, OLD); for (const [a, c] of [[3.6, 4.66], [6.28, 7.3]]) pair(f, a, c, 6.04, 7.08, 3, 0.115);
  f.shape([[2.44, 7.16], [5.1, 10.1], [7.55, 7.16]], 7.14, 0.13, "#8b8379"); for (let u = 2.62, i = 0; u < 7.4; u += 0.19, i++) f.box(u, u + (i % 3 ? 0.025 : 0.1), 7.16, r.at(u) - 0.5, 0.145, ["#aaa399", "#6b6259", "#5f574f"][i % 3]);
  // The side along the drive
  const g = wall([-0.19, 9.43], [0, 0]); g.box(0, g.long, 0, 0.13, 0.06, "#a39a88"); g.timber({ posts: [[0.13, 0.13, 4.5, 0.24], ...[1.72, 3.42, 5.46, 7.5].map((u) => [u, 0.13, 4.5, 0.21]), [9.35, 0.13, 4.5, 0.17]], rails: [...rails([[0.2, 9.35]], [3.33, 2.2], 0.14), [1.05, 1.72, 9.35, 0.14]] }, INK, { d: 0.036 }); braces(g, [[8.0, 0.15, 9.3, 3.2]], INK, PLASTER);
  g.win(1.32, 0.5, 1.12, 2.04, { cols: 2, rows: 3, d: 0.05, t: 0.05, frame: "#eceae6" }); pair(g, 1.88, 2.84, 1.12, 2.04, 3); pair(g, 6.36, 7.36, 1.12, 2.04, 3); g.box(3.12, 3.3, 0.32, 0.5, 0.12, "#b9b6ae"); block(-0.46, -0.32, -0.4, 9.8, 4.36, 4.5, "#777b7c"); g.pipe(9.22, 0.13, 4.4, "#5d5955", 0.09);
  // The other two sides, which no photo shows
  const e = wall([W, -0.06], [9.88, 9.37]), h = wall([9.88, 9.37], [-0.19, 9.43]); edge(h, [[-0.2, 4.49], [4.78, 10.5], [10.22, 4.49]], 4.47, PLASTER, "#7d7871", TILE, { out: 0.34, thick: 0.3 });
  for (const w of [e, h]) w.timber({ posts: [[0.12, 0.13, 4.5, 0.22], ...[1.9, 3.8, 5.7, 7.6].map((u) => [u, 0.13, 4.5, 0.2]), [w.long - 0.12, 0.13, 4.5, 0.22]], rails: rails([[0, w.long]], [3.33, 2.2, 1.05], 0.14) }, INK, { d: 0.036 }); for (const u of [1.0, 2.9, 6.7]) pair(e, u - 0.48, u + 0.48, 1.13, 2.1, 3); for (const u of [6.75, 8.6]) pair(h, u - 0.48, u + 0.48, 1.13, 2.1, 3); h.box(0, h.long, 4.5, 4.66, 0.13, INK); h.timber({ posts: [2.6, 4.8, 7.0].map((u) => [u, 4.66, r.at(9.88 - u) - 0.4, 0.16]), rails: [[6.6, 2.0, 7.7, 0.14]] }, INK, { d: 0.1 }); pair(h, 3.3, 4.3, 4.95, 5.95, 3, 0.1);
  // A wide dormer on the right slope, known only from above, the chimney and a few panes of glass between the tiles
  block(8.0, 9.3, 2.6, 5.1, 5.2, 6.72, PLASTER); facet([[9.6, 2.45, 6.62], [9.6, 5.25, 6.62], [7.4, 5.25, 7.9], [7.4, 2.45, 7.9]], 6.6, "#6a625c", TILE); const o = wall([9.3, 2.6], [9.3, 5.1]); for (const u of [0.7, 1.8]) o.win(u, 0.9, 5.6, 6.5, { cols: 2, rows: 1 });
  chimney(5.35, 5.95, 0.66, 0.62, 9.6, 10.95, "#8a5444", "#7a4a3c"); facet([[1.75, 4.6, 6.84], [2.1, 4.6, 7.23], [2.1, 5.2, 7.23], [1.75, 5.2, 6.84]], 6.8, TILE, "#c5ccce");
  // The lean-to behind the house, under ivy, and the shed that it leads to
  const c = house(445255.058, 5739216.373, -47.65), l = c.wall([-0.21, 13.06], [-0.19, 9.43]); c.add([[-0.21, 13.06], [-0.19, 9.43], [2.01, 9.45], [2.05, 12.43]], 0, 2.4, PLASTER); c.facet([[-0.4, 9.43, 2.42], [2.02, 9.43, 3.6], [2.05, 12.43, 3.6], [-0.4, 13.06, 2.42]], 2.3, PLASTER, "#625a48"); ivy(l, [[0, 2.3], [2.6, 2.2], [3.1, 1.2], [3.35, 0.5]], 0.25); c.block(-0.5, -0.38, 9.5, 13.0, 2.32, 2.42, "#a9aaa6");
  const s = house(445265.622, 5739223.232, -62.19), S = [[-3.51, 4.26], [-2.34, 0.04], [9.59, 0], [9.61, 3.9]], q = s.wall(S[0], S[1]);
  s.add([S[1], S[2], S[3], S[0]], 0, 2.55, PLASTER); s.facet([[-2.45, -0.15, 2.5], [9.6, -0.15, 2.5], [9.6, 1.95, 5.1], [-3.0, 2.15, 5.1]], 2.4, PLASTER, "#8a7f78"); s.facet([[9.6, 4.05, 2.5], [-3.6, 4.45, 2.5], [-3.0, 2.15, 5.1], [9.6, 1.95, 5.1]], 2.4, PLASTER, "#8a7f78"); s.facet([[-2.36, -0.2, 2.62], [2.6, -0.2, 2.62], [1.7, 1.2, 4.3], [-0.6, 1.5, 4.72], [-2.85, 1.7, 4.95]], 2.3, "#4d6138", "#52683a"); for (let i = 0; i < 40; i++) { const y = 0.05 + 1.5 * chance(i, 2), x = -2.4 + (4.4 - y * 1.6) * chance(i, 4), z = 2.55 + ((y + 0.15) * 2.6) / 2.1, k = 0.18 + 0.2 * chance(i, 6), c = shade("#52683a", Math.round(40 * (chance(i, 8) - 0.45))); s.facet([[x - k, y - k * 0.8, z - k + 0.16], [x + k, y - k * 0.8, z - k + 0.12], [x + k * 0.7, y + k * 0.8, z + k + 0.1], [x - k * 0.7, y + k * 0.8, z + k + 0.14]], z - k - 0.1, c, c); }
  q.shape([[0, 2.5], [q.long / 2, 5.0], [q.long, 2.5]], 2.45, 0.02, PLASTER); ivy(q, [[1.4, 3.2], [2.3, 4.8], [3.3, 3.8], [q.long, 2.7]], 0.4);
  const from = (id) => sources(id, photo("17"), "Stromberg - Daudenstraße 17.jpg"), low = `${HEIGHTS} The side to the drive follows two photos, and the rest is simplified.`;
  return [
    { id: "w723688467", zero: 147.62, name: "Daudenstraße 17", shapeSources: from(723688467), notes: `${HEIGHTS} The gable and the side along the drive follow two photos. The other two sides are estimated, the dormer on the right slope is known only from above, and the lean-to behind the house is simplified.`, sections: [...b.out, ...c.out] },
    { id: "w779535462", zero: 147.61, name: "Schuppen", shapeSources: from(779535462), notes: low, sections: s.out },
  ];
}

/** Daudenstraße 20: a large red timber house with black beams, a blue-grey barn door and black boards at the top of the gable, and its wing with a brick gable. */
export function daudenstrasse_20() {
  const b = house(445261.222, 5739186.463, 132.30), { add, block, chimney, facet, roof, wall } = b, PLASTER = "#b8392e", INK = "#2f2b2a", TILE = "#a9543f", RIM = "#94483a", TEAL = "#3a4c52", DOOR = "#435a63", STONE = "#a5a29a", BRICK = "#80493b", W = 10.94;
  add([[0, 0], [W, 0], [10.9, 13.33], [10.9, 17.35], [-0.42, 17.35], [-0.4, 11.06], [0, 11.06]], 0, 4.95, PLASTER);
  const r = roof({ y0: 0, y1: 17.35, left: [-0.71, 4.89], right: [11.56, 4.89], top: [5.46, 12.1], wall: PLASTER, tile: TILE, base: 4.87 });
  const win = (h, a, c, z0, z1, cols, rows, d = 0.075) => h.win((a + c) / 2, c - a, z0, z1, { cols, rows, d, t: 0.07, frame: "#f0efec" }), sash = (h, a, c, z0, z1, cut, d = 0.075) => { win(h, a, c, cut, z1, 3, 1, d); win(h, a, c, z0, cut, 2, 2, d); }, frame = (h, a, c, z0, z1) => { h.box(a, c, z0, z1, 0.055, TEAL); h.box(a - 0.03, c + 0.03, z1 - 0.04, z1 + 0.03, 0.12, TEAL); h.box(a - 0.03, c + 0.03, z0 - 0.06, z0 + 0.02, 0.1, TEAL); };
  const f = wall([0, 0], [W, 0]);
  edge(f, [[-0.71, 4.89], [2.2, 8.29], [5.46, 12.1], [8.73, 8.23], [11.56, 4.89]], 4.87, PLASTER, INK, TILE, { out: [0.3, 0.55, 0.55, 0.3], thick: 0.42, rim: RIM });
  f.box(0, W, 0, 0.08, 0.05, STONE); f.box(0, W, 0.08, 0.2, 0.05, INK);
  f.timber({
    posts: [[0.05, 0.1, 4.9, 0.12], [1.46, 0.1, 4.9, 0.2], [2.94, 0.1, 4.9, 0.24], [3.22, 0.1, 4.9, 0.32], [4.45, 3.7, 4.9, 0.2], [5.51, 3.7, 4.9, 0.2], [6.82, 0.1, 4.9, 0.32], [7.14, 0.1, 4.9, 0.2], [8.98, 0.1, 4.9, 0.2], [10.89, 0.1, 4.9, 0.12]],
    rails: [...rails([[0, 2.9]], [3.36, 2.57], 0.15), ...rails([[7.1, W]], [3.24, 2.53], 0.15), ...rails([[0, 2.9], [7.1, W]], [0.86], 0.14)],
  }, INK, { d: 0.036 });
  // Windows in blue-grey frames: two panes wide above, and with three panes in a row over them below
  frame(f, 0.08, 1.38, 3.42, 4.64); frame(f, 1.53, 2.83, 3.42, 4.64); win(f, 0.15, 1.28, 3.48, 4.6, 2, 3); win(f, 1.61, 2.73, 3.48, 4.6, 2, 3); f.box(4.52, 5.45, 3.7, 4.66, 0.055, INK); win(f, 4.6, 5.38, 3.74, 4.58, 3, 4);
  for (const [a, c] of [[7.7, 8.9], [9.1, 10.36]]) { frame(f, a, c, 3.32, 4.6); win(f, a + 0.12, a + 1.12, 3.4, 4.53, 2, 3); }
  for (const [a, c, u] of [[0.05, 1.42, 0.18], [1.5, 2.85, 1.61], [7.58, 8.92, 7.7], [9.05, 10.42, 9.2]]) { frame(f, a, c, 0.98, 2.5); sash(f, u, u + 1.13, 1.04, 2.42, 1.93); }
  // The barn door under a flat arch with a twisted edge
  const M = 5.0; f.box(3.36, 6.68, 2.4, 3.72, 0.05, INK); f.box(3.4, 6.62, 0, 2.5, 0.05, INK); for (const [z, u0, u1] of [[3.63, 3.5, 6.55], [3.55, 3.75, 6.25], [3.47, 3.5, 4.3], [3.47, 5.8, 6.65]]) f.box(u0, u1, z - 0.012, z + 0.016, 0.062, "#7d3a34"); for (const [a, c] of [[3.4, 3.66], [6.34, 6.6]]) f.box(a, c, 3.06, 3.32, 0.062, PLASTER);
  f.arch(M, 3.2, 0.05, 2.2, 3.4, 0.066, DOOR, { n: 16 }); for (let i = 0; i < 24; i++) { const [p, q] = [i, i + 1].map((k) => (Math.PI * k) / 24); f.bar(M - Math.cos(p) * 1.63, 2.17 + Math.sin(p) * 1.26, M - Math.cos(q) * 1.63, 2.17 + Math.sin(q) * 1.26, 0.06, 0.09, i % 2 ? "#cfc4b2" : "#8f3a33", { step: 0.2 }); } for (const s of [-1, 1]) for (let z = 1.0, i = 0; z < 2.15; z += 0.2, i++) f.box(M + s * 1.63 - 0.03, M + s * 1.63 + 0.03, z, z + 0.2, 0.09, i % 2 ? "#cfc4b2" : "#8f3a33");
  for (const s of [-1, 1]) {
    const X = (a, c) => (s < 0 ? [M - c, M - a] : [M + a, M + c]), at = M + s * 0.38; f.under(...X(0.38, 1.1), 2.56, (u) => 2.56 + Math.sqrt(Math.max(0, 0.72 ** 2 - (u - at) ** 2)) * 0.82, 7, 0.08, "#55666c", { windows: "glass" }); for (const q of [0.35, 0.8, 1.2]) f.bar(at + s * 0.16 * Math.cos(q), 2.56 + 0.14 * Math.sin(q), at + s * 0.74 * Math.cos(q), 2.56 + 0.6 * Math.sin(q), 0.04, 0.094, DOOR, { step: 0.08 });
    for (const [z0, z1] of [[0.18, 0.92], [1.14, 2.1]]) { f.box(...X(0.32, 1.28), z0, z1, 0.078, shade(DOOR, -26)); f.box(...X(0.4, 1.2), z0 + 0.08, z1 - 0.08, 0.092, shade(DOOR, 6)); } f.box(...X(0.28, 1.32), 0.96, 1.06, 0.1, shade(DOOR, 10)); f.box(...X(1.42, 1.54), 0.05, 2.28, 0.12, shade(DOOR, 8));
    f.box(M + s * 1.95 - 0.08, M + s * 1.95 + 0.08, 2.04, 2.2, 0.2, "#f3f1ea"); f.box(...X(1.66, 1.84), 0.82, 0.9, 0.12, "#5f9283"); f.box(...X(1.78, 1.86), 0.88, 1.0, 0.12, "#5f9283");
  }
  f.box(M - 1.6, M + 1.6, 2.28, 2.42, 0.11, shade(DOOR, 10)); f.box(M - 0.09, M + 0.09, 0.05, 3.3, 0.125, shade(DOOR, 8)); f.box(M - 0.12, M + 0.12, 2.36, 2.72, 0.14, shade(DOOR, 14));
  for (const [i, u] of [0.05, 1.46, 2.92, 3.24, 4.45, 5.55, 6.82, 7.16, 9.06, 10.9].entries()) { f.box(u - 0.08, u + 0.08, 4.38, 4.68, 0.24, INK); f.box(u - 0.07, u + 0.07, 4.16, 4.38, 0.16, i % 2 ? "#4c5a55" : "#3a3533"); }
  // The gable: seven posts, two pairs of closed shutters and black boards
  const G = [1.83, 3.1, 4.38, 5.64, 6.88, 8.1, 9.22];
  f.box(-0.05, W + 0.05, 4.7, 4.9, 0.16, INK); f.timber({ posts: G.map((u) => [u, 4.85, Math.min(8.12, r.at(u) - 0.46), 0.19]), rails: [[5.93, 0.75, 10.2, 0.13], [7.07, 1.75, 9.25, 0.13]] }, INK, { d: 0.1 }); for (const u of G.slice(1, 6)) { f.box(u - 0.08, u + 0.08, 7.84, 8.12, 0.26, INK); f.box(u - 0.07, u + 0.07, 7.6, 7.84, 0.18, "#5a5f55"); }
  for (const [a, c] of [[3.22, 4.27], [7.0, 7.98]]) { f.box(a, c, 6.0, 7.0, 0.115, "#2c3d41"); for (const [p, q] of [[a + 0.03, (a + c) / 2 - 0.02], [(a + c) / 2 + 0.02, c - 0.03]]) { f.box(p, q, 6.03, 6.97, 0.13, "#3a5055"); for (const z of [6.16, 6.76]) f.box(p, q, z, z + 0.07, 0.145, "#2c3d41"); } }
  f.shape([[2.38, 8.12], [5.46, 11.7], [8.5, 8.12]], 8.08, 0.15, "#393432"); for (let u = 2.9, i = 0; u < 8.05; u += 0.21, i++) f.box(u, u + (i % 4 === 1 ? 0.09 : 0.024), 8.12, r.at(u) - 0.62, 0.165, ["#23201f", "#4b4542", "#1f1d1c", "#5e5955"][i % 4]);
  block(5.44, 5.48, 0.28, 0.32, 11.9, 13.9, "#2b2b2b"); block(5.12, 5.8, 0.285, 0.315, 12.72, 12.76, "#2b2b2b"); block(5.445, 5.475, 0.0, 0.6, 12.72, 12.76, "#2b2b2b"); block(5.16, 5.44, 0.285, 0.315, 13.12, 13.42, "#2b2b2b");
  // The long side, up to the wing
  const g = wall([W, 0], [10.9, 13.33]), GREY = "#8c9092";
  g.box(-0.05, 7.25, 0, 0.13, 0.09, STONE); g.box(0, 7.2, 0.13, 0.2, 0.045, INK);
  g.timber({
    posts: [[0.14, 0.13, 4.95, 0.26], [1.76, 0.13, 4.95, 0.21], [3.49, 0.13, 4.95, 0.22], [5.18, 0.13, 4.95, 0.22], [6.66, 0.13, 4.95, 0.21], [8.72, 0.13, 4.95, 0.22], [10.8, 0.1, 4.95, 0.2], [10.24, 2.4, 3.6, 0.12], [12.72, 0.1, 4.95, 0.2]],
    rails: [[4.84, 0, 13.3, 0.16], [3.61, 0, 13.3, 0.14], ...rails([[0, 7.25], [10.2, 13.3]], [2.42], 0.13), ...rails([[0, 7.25], [8.8, 11.2], [12.4, 13.3]], [1.24], 0.14), [2.02, 6.7, 7.3, 0.16], [2.68, 6.7, 7.4, 0.13]],
  }, INK, { d: 0.036 }); braces(g, [[3.24, 0.15, 1.92, 3.5], [5.42, 0.15, 6.58, 3.45]], INK, PLASTER);
  for (const [a, c, z0, z1] of [[3.58, 4.98, 3.68, 4.76], [7.44, 8.64, 3.72, 4.8], [11.22, 12.34, 3.74, 4.8], [3.58, 5.08, 0.8, 2.36], [8.82, 10.22, 1.28, 3.28]]) frame(g, a, c, z0, z1); win(g, 3.72, 4.82, 3.74, 4.66, 2, 2); win(g, 7.52, 8.55, 3.78, 4.74, 2, 2); win(g, 11.3, 12.26, 3.8, 4.74, 4, 3); win(g, 3.72, 4.93, 0.88, 2.24, 2, 3); win(g, 8.96, 10.02, 2.56, 3.18, 4, 2); win(g, 8.96, 10.02, 1.36, 2.56, 4, 3);
  g.box(7.24, 8.76, 0.05, 2.66, 0.055, "#22292c"); g.box(7.18, 8.82, 2.6, 2.7, 0.16, TEAL); win(g, 7.4, 8.32, 2.04, 2.5, 5, 2); g.door(7.86, 0.96, 0.06, 1.98, "#2c3c42", { d: 0.075, panel: "#374a51" }); g.box(7.2, 8.8, 0, 0.1, 0.4, STONE);
  g.box(11.18, 12.44, 0.05, 2.5, 0.055, "#22292c"); g.door(11.8, 1.0, 0.3, 2.34, "#27343a", { d: 0.075, panel: "#303f46" }); g.box(11.1, 12.5, 0, 0.16, 0.8, STONE); g.box(11.2, 12.4, 0.16, 0.3, 0.45, STONE); for (const u of [8.86, 11.12]) g.box(u - 0.09, u + 0.09, 2.24, 2.42, 0.22, "#f3f1ea"); g.pipe(0.62, 0.13, 4.85, "#5d6163");
  block(11.5, 11.66, -0.3, 12.95, 4.78, 4.92, GREY); block(10.86, 10.9, 6.7, 12.6, 5.78, 5.96, "#8b7f78"); for (const [x, y, z] of [[10.9, 5.9, 5.95], [9.25, 11.7, 8.1], [7.0, 11.55, 10.65], [6.85, 12.4, 10.85]]) block(x - 0.07, x + 0.07, y - 0.07, y + 0.07, z - 0.6, z, "#8d4a3b");
  chimney(8.0, 4.0, 0.72, 0.68, 8.3, 10.3, "#8a4f40", "#6f4337"); chimney(6.75, 10.05, 0.72, 0.68, 9.9, 12.7, "#8a4f40", "#6f4337");
  // The left side, with a chimney on the outside and a dormer with a hipped roof that the photo from the street shows only in part
  block(-0.42, 0.02, 1.74, 2.35, 0, 6.5, "#9a5a45"); block(-0.5, 0.06, 1.68, 2.41, 6.5, 6.72, "#6f4d40"); block(-0.42, 0.02, 1.74, 2.35, 6.72, 6.92, "#9a5a45");
  const h = wall([0, 11.06], [0, 0]); h.timber({ posts: [0.12, 1.8, 3.5, 5.2, 6.9, 8.3, 9.8, 10.95].map((u) => [u, 0.13, 4.95, 0.2]), rails: rails([[0, 11.06]], [4.84, 3.61, 2.42, 1.24, 0.17], 0.14) }, INK, { d: 0.036 }); for (const u of [2.65, 6.05, 9.05]) { frame(h, u - 0.6, u + 0.6, 1.3, 2.36); win(h, u - 0.5, u + 0.5, 1.36, 2.3, 2, 3); frame(h, u - 0.6, u + 0.6, 3.68, 4.76); win(h, u - 0.5, u + 0.5, 3.74, 4.66, 2, 2); }
  block(-0.82, -0.67, -0.3, 17.6, 4.78, 4.92, GREY); block(0.1, 2.4, 9.4, 11.8, 5.6, 6.5, "#37322f"); for (const s of [[[-0.2, 9.1, 6.45], [-0.2, 12.1, 6.45], [1.2, 10.6, 7.6]], [[-0.2, 9.1, 6.45], [1.2, 10.6, 7.6], [2.6, 10.6, 7.6], [2.6, 9.1, 6.45]], [[-0.2, 12.1, 6.45], [1.2, 10.6, 7.6], [2.6, 10.6, 7.6], [2.6, 12.1, 6.45]]]) facet(s, 6.4, INK, TILE); const o = wall([0.1, 11.8], [0.1, 9.4]); for (const u of [0.65, 1.75]) win(o, u - 0.42, u + 0.42, 5.85, 6.4, 2, 1, 0.03);
  const h2 = wall([-0.42, 17.35], [-0.4, 11.06]); h2.timber({ posts: [0.12, 1.6, 3.15, 4.7, 6.17].map((u) => [u, 0.13, 4.88, 0.2]), rails: rails([[0, 6.29]], [4.8, 3.61, 2.42, 1.24, 0.17], 0.14) }, INK, { d: 0.036 }); for (const u of [2.38, 3.92]) { frame(h2, u - 0.6, u + 0.6, 1.3, 2.36); win(h2, u - 0.5, u + 0.5, 1.36, 2.3, 2, 3); }
  const k = wall([10.9, 17.35], [-0.42, 17.35]), B = (u) => r.at(10.9 - u); edge(k, [[-0.66, 4.89], [5.44, 12.1], [11.61, 4.89]], 4.87, PLASTER, INK, TILE, { out: 0.3, thick: 0.42, rim: RIM }); k.timber({ posts: [2.3, 4.0, 5.7, 7.4, 9.1, 11.2].map((u) => [u, 0.13, 4.95, 0.2]), rails: rails([[0.7, 11.32]], [3.61, 2.42, 1.24, 0.17], 0.14) }, INK, { d: 0.036 }); k.box(0, 11.32, 4.75, 4.95, 0.14, INK); k.timber({ posts: [1.8, 3.6, 5.44, 7.3, 9.1].map((u) => [u, 4.9, B(u) - 0.5, 0.19]), rails: [[6.3, 1.3, 9.6, 0.14], [8.1, 2.8, 8.1, 0.14]] }, INK, { d: 0.1 }); for (const u of [4.85, 8.25]) { win(k, u - 0.55, u + 0.55, 1.36, 2.32, 2, 2); win(k, u - 0.55, u + 0.55, 3.72, 4.68, 2, 2); } for (const u of [4.5, 6.4]) win(k, u - 0.5, u + 0.5, 5.2, 6.2, 2, 2, 0.115);
  // The wing: red plaster to the garden and bricks between the timber of its gable
  const w0 = 18.87, up = (y) => (y < 16.7 ? 3.7 + ((y - 12.4) * 4.05) / 4.3 : 7.75 - ((y - 16.7) * 4.05) / 4.25);
  add([[10.88, 13.33], [w0, 13.43], [18.81, 20.55], [10.21, 20.45], [10.21, 17.3]], 0, 3.72, PLASTER);
  facet([[11.0, 12.4, up(12.4)], [w0, 12.4, up(12.4)], [w0, 16.7, 7.75], [9.1, 16.7, 7.75], [11.0, 14.2, up(14.2)]], 3.6, BRICK, TILE); facet([[w0, 16.7, 7.75], [w0, 20.95, 3.7], [10.2, 20.95, 3.7], [10.2, 17.4, up(17.4)], [9.1, 17.4, up(17.4)], [9.1, 16.7, 7.75]], 3.6, PLASTER, TILE); block(11.2, 19.3, 12.3, 12.44, 3.56, 3.7, GREY); block(15.2, 19.1, 13.0, 13.04, 4.3, 4.56, "#8b7f78"); block(10.2, 19.2, 20.92, 21.06, 3.56, 3.7, GREY);
  const n = wall([10.88, 13.33], [w0, 13.43]); n.timber({ posts: [0.95, 2.14, 3.2, 4.45, 5.55, 6.72, 7.9].map((u) => [u, 0.1, 3.72, 0.17]), rails: rails([[0, 7.98]], [3.62, 2.62, 1.26, 0.16], 0.14) }, INK, { d: 0.036 }); n.box(0.02, 0.9, 0.05, 1.2, 0.055, "#22292c"); n.box(3.3, 4.36, 0.05, 2.55, 0.055, "#22292c"); n.door(3.83, 0.96, 0.08, 2.1, "#2c3c42", { d: 0.075, panel: "#374a51" }); win(n, 3.38, 4.28, 2.14, 2.5, 4, 1); n.box(3.2, 4.46, 0, 0.1, 0.4, STONE);
  win(n, 1.04, 2.02, 1.32, 2.5, 4, 3, 0.06); frame(n, 5.58, 6.68, 1.32, 2.86); win(n, 5.7, 6.56, 1.38, 2.78, 4, 5); n.pipe(7.72, 0.1, 3.6, GREY);
  const q = wall([w0, 13.43], [18.81, 20.55]), at = (u) => up(13.43 + u), P = [0.09, 1.14, 2.28, 3.45, 4.64, 5.88, 7.03]; q.box(0, 7.12, 0, 3.72, 0.02, BRICK); edge(q, [[-1.05, 3.7], [3.27, 7.75], [7.52, 3.7]], 3.6, BRICK, INK, TILE, { out: 0.45, thick: 0.34, rim: RIM }); q.rows(0, 7.12, 0.2, 3.5, 0.3, shade(BRICK, -14), { d: 0.026, high: 0.02 });
  q.timber({ posts: P.map((u) => [u, 0.1, 3.8, 0.16]), rails: rails([[0, 7.12]], [2.52, 0.18], 0.15) }, INK, { d: 0.05 }); braces(q, [[0.62, 1.2, 0.16, 2.45], [6.5, 1.2, 6.96, 2.45]], INK, BRICK, 0.028, 0.12); q.box(-0.1, 7.22, 3.72, 3.88, 0.12, INK); q.timber({ posts: P.slice(1, 6).map((u) => [u, 3.88, Math.min(6.1, at(u) - 0.42), 0.16]), rails: [[5.05, 0.95, 5.65, 0.15], [6.12, 2.05, 4.5, 0.15]] }, INK, { d: 0.1 }); q.bar(3.27, 6.2, 2.85, 6.85, 0.12, 0.1, INK, { step: 0.1 }); q.bar(3.27, 6.2, 3.7, 6.85, 0.12, 0.1, INK, { step: 0.1 });
  for (const [a, c] of [[2.37, 3.37], [3.54, 4.55]]) win(q, a, c, 3.98, 4.96, 2, 1, 0.115); win(q, 4.75, 5.78, 1.35, 2.42, 2, 1); q.box(2.37, 3.36, 0.1, 2.44, 0.045, "#20272a"); q.door(2.86, 0.88, 0.12, 2.3, "#2c3c42", { d: 0.065, panel: "#374a51" }); q.box(3.56, 3.74, 2.26, 2.42, 0.22, "#f3f1ea");
  const z = wall([18.81, 20.55], [10.21, 20.45]); z.timber({ posts: [0.1, 1.5, 2.9, 4.3, 5.7, 7.1, 8.5].map((u) => [u, 0.1, 3.7, 0.17]), rails: rails([[0, 8.6]], [2.62, 1.26, 0.16], 0.14) }, INK, { d: 0.036 }); for (const u of [2.2, 5.0]) win(z, u - 0.55, u + 0.55, 1.36, 2.5, 2, 2, 0.06); wall([10.21, 20.45], [10.21, 17.35]).timber({ posts: [0.1, 1.55, 3.0].map((u) => [u, 0.1, 3.7, 0.17]), rails: rails([[0, 3.1]], [2.62, 1.26, 0.16], 0.14) }, INK, { d: 0.036 });
  return {
    id: "w361073166", zero: 148.01, name: "Daudenstraße 20", shapeSources: sources(361073166, "Stromberg - Daudenstraße 20 - 2.jpg", "Stromberg - Daudenstraße 20 - 1.jpg", "Oelde-Stromberg Monument 001 Daudenstraße 20 2019-03-21.jpg"),
    notes: `${HEIGHTS} The gable, the long side and the front of the wing follow three photos, without the words carved over the door. A tree hides the middle of the wing. The left side and the back are estimated, and so are the middle of the wing, the top of the chimneys and the dormer on the left.`, sections: b.out,
  };
}

/** Daudenstraße 22: a white timber house with dark green window surrounds and a half hip, and the brick barn with a garage beside it. */
export function daudenstrasse_22() {
  const b = house(445298.093, 5739177.975, 138.15), { add, block, chimney, facet, pane, roof, wall } = b, INK = "#3b312e", GREEN = "#24443c", TILE = "#55514f", W = 10.16, BASE = "#8f8c82";
  const L = (x) => 3.72 + ((x + 0.3) * 6.68) / 6;
  add([[1.09, 0], [W, 0], [W, 10.8], [1.06, 10.8]], 0, 5.05, WHITE); add([[0, 0], [1.2, 0], [1.2, 5.35], [0, 5.35]], 0, 3.7, WHITE); add([[W, 8.58], [12.38, 8.58], [12.38, 10.82], [W, 10.82]], 0, 2.35, WHITE);
  const r = roof({ y0: 0, y1: 10.8, left: [0.8, L(0.8)], right: [10.25, 5.0], top: [5.7, 10.4], front: { z: 8.75, y: 1.5 }, wall: WHITE, tile: TILE, base: 4.92 });
  facet([[-0.3, 0, L(-0.3)], [0.85, 0, L(0.85)], [0.85, 5.55, L(0.85)], [-0.3, 5.55, L(-0.3)]], 3.66, WHITE, TILE); facet([[4.1, -0.28, 8.42], [7.2, -0.28, 8.42], [5.72, 1.5, 10.42]], 8.36, INK, TILE); facet([[W, 8.4, 5.1], [12.6, 8.4, 2.3], [12.6, 11.0, 2.3], [W, 11.0, 5.1]], 2.24, WHITE, TILE);
  const f = wall([0, 0], [W, 0]), win = (h, a, c, z0, z1, d = 0.115) => { h.win((a + c) / 2, c - a, z0, z1, { cols: 2, rows: 3, d, t: 0.06, frame: "#eeedea" }); h.box(a - 0.06, c + 0.06, z0 - 0.06, z0, d + 0.06, "#d8d7d2"); }, two = (h, a, c, z0, z1, d) => { win(h, a, (a + c) / 2, z0, z1, d); win(h, (a + c) / 2, c, z0, z1, d); };
  edge(f, [[-0.3, 3.72], [4.22, 8.75], [7.09, 8.75], [10.25, 5.0]], 3.7, WHITE, INK, TILE, { out: 0.3, thick: 0.3, skip: 1 });
  f.box(0, W, 0.68, 3.75, 0.07, WHITE); f.box(-0.04, W + 0.04, 0, 0.68, 0.12, BASE);
  f.timber({
    posts: [[0.1, 0.68, 3.75, 0.2], [1.43, 0.68, 5.1, 0.13], [2.18, 3.33, 5.8, 0.11], [3.3, 0.68, 3.33, 0.13], [3.84, 0.68, 5.86, 0.12], [4.36, 0.68, 5.86, 0.13], [5.55, 0.68, 5.86, 0.12], [6.14, 0.68, 5.86, 0.13], [7.38, 0.68, 5.86, 0.13], [8.05, 3.33, 5.86, 0.11], [8.05, 0.68, 1.47, 0.11], [9.32, 0.68, 5.86, 0.13], [W - 0.08, 0.68, 5.05, 0.16],
      [3.55, 5.86, 7.6, 0.12], [4.72, 5.86, 8.6, 0.12], [5.85, 5.86, 8.6, 0.12], [7.05, 5.86, 8.45, 0.13], [8.22, 5.86, 7.1, 0.12]],
    rails: [[0.74, 0, W, 0.12], [3.33, 0, W, 0.12], ...rails([[0.62, 2.5], [3.84, 4.36], [5.55, 6.14], [7.38, 8.05], [9.32, W]], [4.58], 0.11), ...rails([[2.18, 3.84], [4.36, 5.55], [6.14, 7.38], [8.05, 9.32]], [4.21], 0.11), ...rails([[0.1, 3.3], [8.05, 9.32]], [1.47], 0.11), ...rails([[3.84, 4.36], [5.55, 6.14], [9.32, W]], [1.97], 0.11), [5.88, 2.0, 9.5, 0.13], [5.12, 1.0, 1.7, 0.13], [6.76, 3.55, 7.05, 0.11], [7.27, 7.05, 8.3, 0.11], [7.27, 3.2, 4.72, 0.11], [8.55, 4.5, 6.85, 0.14]],
  }, INK, { d: 0.1 });
  for (const [a, c] of [[1.58, 3.12], [7.5, 9.14]]) { f.box(a - 0.08, c + 0.12, 1.55, 3.26, 0.104, GREEN); f.box(a - 0.1, c + 0.14, 3.12, 3.28, 0.16, GREEN); two(f, a, c, 1.56, 3.0); }
  for (const u of [3.1, 4.95, 6.76, 8.68]) { f.box(u - 0.56, u + 0.56, 4.28, 5.82, 0.104, GREEN); f.box(u - 0.58, u + 0.58, 5.68, 5.84, 0.16, GREEN); win(f, u - 0.47, u + 0.47, 4.32, 5.56); } for (const u of [5.3, 6.48]) { f.box(u - 0.5, u + 0.5, 6.8, 8.12, 0.104, GREEN); win(f, u - 0.44, u + 0.44, 6.84, 7.94); }
  // The door on its landing, with a wrought iron railing
  f.box(4.42, 5.5, 0.68, 2.88, 0.104, "#1c332d"); f.door(4.96, 0.9, 0.7, 2.74, "#234038", { d: 0.12, pane: "#2a3a3c" }); for (const z of [1.98, 2.4]) f.box(4.62, 5.3, z, z + 0.04, 0.16, "#1c332d"); for (const u of [4.84, 5.06]) f.box(u, u + 0.04, 1.7, 2.6, 0.16, "#1c332d"); f.box(5.76, 6.06, 1.48, 1.8, 0.2, "#4a4f52"); f.box(5.8, 5.92, 2.4, 2.66, 0.24, "#6b6b68");
  block(3.6, 7.2, -1.35, 0, 0, 0.66, "#6d4b42"); block(3.55, 7.25, -1.4, 0, 0.58, 0.68, "#8b8278"); for (const [z0, z1] of [[1.5, 1.55], [0.78, 0.82]]) block(4.9, 7.15, -1.33, -1.28, z0, z1, "#232424"); for (let x = 4.9; x < 7.2; x += 0.22) block(x, x + 0.03, -1.33, -1.28, 0.68, 1.5, "#232424"); block(7.1, 7.15, -1.3, -0.1, 1.5, 1.55, "#232424"); for (let y = -1.1; y < -0.1; y += 0.24) block(7.1, 7.15, y, y + 0.03, 0.68, 1.5, "#232424"); for (const [k, z] of [[0, 0.44], [0.3, 0.22]]) block(3.6 - 0.3 - k, 3.6, -1.3, -0.1, 0, z, BASE);
  // The low side to the left
  const g = wall([0, 5.35], [0, 0]); g.box(0, 5.35, 0, 0.62, 0.05, BASE); g.timber({ posts: [0.08, 1.1, 2.15, 3.2, 4.33, 5.27].map((u) => [u, 0.62, 3.68, 0.12]), rails: rails([[0, 5.35]], [3.6, 2.65, 1.62, 0.7], 0.11) }, INK, { d: 0.036 }); block(-0.44, -0.3, -0.25, 5.55, 3.56, 3.7, "#5b5e5f"); g.pipe(0.0, 0.1, 3.5, "#5b5e5f");
  const l = wall([1.06, 10.8], [1.09, 5.35]); l.timber({ posts: [0.1, 1.4, 2.7, 4.0, 5.35].map((u) => [u, 0.2, 5.0, 0.13]), rails: rails([[0, 5.45]], [4.85, 3.5, 2.2, 0.3], 0.12) }, INK, { d: 0.036 }); l.box(4.55, 5.0, 3.7, 4.5, 0.05, "#3c4a4c", { windows: "glass" }); for (const u of [2.05, 3.35]) win(l, u - 0.45, u + 0.45, 2.3, 3.4, 0.05);
  // The other sides, which no photo shows
  const e = wall([W, 0], [W, 8.58]), k = wall([W, 10.8], [1.06, 10.8]), B = (u) => r.at(W - u); edge(k, [[-0.09, 5.0], [4.46, 10.4], [9.36, 4.95]], 4.95, WHITE, INK, TILE, { out: 0.3, thick: 0.3 });
  e.box(0, 8.58, 0, 0.62, 0.05, BASE); e.timber({ posts: [0.08, 1.7, 3.3, 4.9, 6.5, 8.4].map((u) => [u, 0.62, 5.0, 0.13]), rails: rails([[0, 8.58]], [4.85, 3.4, 2.05, 0.7], 0.12) }, INK, { d: 0.036 }); for (const u of [2.5, 5.7]) { win(e, u - 0.45, u + 0.45, 2.12, 3.3, 0.05); win(e, u - 0.45, u + 0.45, 3.6, 4.7, 0.05); }
  k.timber({ posts: [0.1, 1.6, 3.1, 4.5, 6.0, 7.5, 9.0].map((u) => [u, 0.1, 5.0, 0.13]), rails: rails([[0, 9.1]], [3.4, 2.1, 0.9], 0.12) }, INK, { d: 0.036 }); k.box(0, 9.1, 4.92, 5.06, 0.12, INK); k.timber({ posts: [2.2, 4.46, 6.7].map((u) => [u, 5.0, B(u) - 0.4, 0.13]), rails: [[7.2, 2.0, 7.0, 0.12]] }, INK, { d: 0.1 }); for (const u of [2.35, 3.8, 6.75]) win(k, u - 0.45, u + 0.45, 2.18, 3.3, 0.05); for (const u of [3.4, 5.5]) win(k, u - 0.45, u + 0.45, 5.6, 6.8);
  block(10.25, 10.38, -0.25, 8.5, 4.9, 5.03, "#5b5e5f"); chimney(3.4, 5.2, 0.6, 0.6, 7.6, 9.9, "#7d5146", "#5a4a45"); pane(7.3, 8.0, 6.1, 7.0, ([x]) => r.at(x)); facet([[1.5, 4.0, L(1.5) + 0.03], [1.8, 4.0, L(1.8) + 0.03], [1.8, 4.6, L(1.8) + 0.03], [1.5, 4.6, L(1.5) + 0.03]], L(1.5), TILE, "#c5ccce");
  // The brick barn on the way to number 20
  const c = house(445283.225, 5739186.891, 161.67), BRICK = "#7d4e42", STONE = "#8f887b", DARK = "#4d4b4a", F = (y) => 3.62 + ((y + 0.3) * 2.78) / 2.85;
  c.add([[0, 0], [13.9, 0], [13.92, 4.91], [0.06, 5.04]], 0, 3.75, BRICK); c.saddle({ x0: 0, x1: 13.9, front: [-0.3, 3.62], back: [5.3, 3.62], top: [2.55, 6.4], wall: BRICK, tile: DARK, base: 3.6 });
  const m = c.wall([0.06, 5.04], [0, 0]), n = c.wall([0, 0], [13.9, 0]), o = c.wall([13.9, 0], [13.92, 4.91]), rim = [[-0.26, 3.62], [2.49, 6.4], [5.34, 3.62]]; edge(m, rim, 3.6, BRICK, "#a19a90", DARK, { out: 0.2, thick: 0.2 }); edge(o, rim.map(([u, z]) => [u - 0.04, z]), 3.6, BRICK, "#a19a90", DARK, { out: 0.2, thick: 0.2 });
  m.box(0, 5.04, 3.14, 3.24, 0.05, shade(BRICK, -26)); m.box(2.36, 4.92, 2.26, 2.5, 0.06, "#b7b2a5"); for (const u of [2.42, 4.76]) m.box(u, u + 0.14, 0.1, 2.26, 0.05, "#a8a397"); m.box(2.56, 4.76, 0.1, 2.26, 0.035, "#dcdcd8"); for (let u = 2.7; u < 4.7; u += 0.2) m.box(u, u + 0.03, 0.14, 2.24, 0.047, "#b9b9b5"); for (const u of [1.7, 3.24]) { m.box(u - 0.32, u + 0.32, 3.64, 3.72, 0.12, shade(BRICK, -20)); m.win(u, 0.56, 3.72, 4.8, { cols: 1, rows: 1, d: 0.09, t: 0.07, frame: "#eceae6", pane: "#3a4247" }); }
  n.stones(0, 13.9, 0, 0.45, [STONE, shade(STONE, -14), shade(STONE, 12)], { high: 0.23, long: 0.7 }); n.rows(0, 13.9, 0.6, 3.5, 0.32, shade(BRICK, -12)); for (const u of [2.38, 5.68]) { n.box(u - 0.34, u + 0.34, 1.02, 1.12, 0.1, "#8c857a"); n.win(u, 0.52, 1.12, 2.02, { cols: 2, rows: 2, d: 0.03, t: 0.06, frame: "#eceae6" }); }
  c.block(8.3, 9.65, 0, 2.2, 3.7, 4.72, "#4a4644"); c.facet([[8.1, -0.25, 4.72], [9.85, -0.25, 4.72], [9.85, 1.85, F(1.85)], [8.1, 1.85, F(1.85)]], 4.6, "#4a4644", DARK); for (const [z0, z1] of [[2.78, 3.6], [3.72, 4.6]]) n.box(8.36, 9.58, z0, z1, 0.05, "#96948e"); n.box(10.2, 11.2, 0.1, 2.2, 0.04, "#27443f"); n.box(10.1, 11.3, 2.2, 2.34, 0.05, "#8c857a"); c.block(-0.1, 14, -0.42, -0.3, 3.5, 3.62, "#5b5e5f"); c.chimney(0.95, 2.8, 0.56, 0.56, 5.9, 6.95, "#8a5242", "#7a4a3c");
  for (const u of [2.5]) o.win(u, 0.8, 4.0, 4.9, { cols: 2, rows: 1, d: 0.09, frame: "#eceae6" });
  const photos = ["Daudenstrasse 22, 1, Stromberg, Oelde, Landkreis Warendorf.jpg"];
  return [
    { id: "w193561879", zero: 147.5, name: "Daudenstraße 22", shapeSources: sources(193561879, ...photos), notes: `${HEIGHTS} The gable and the low side on the left follow one photo. A tree hides part of the gable, so two of its windows, the timber around them and the half hip are estimated. The other sides are estimated.`, sections: b.out },
    { id: "w563617343", zero: 147.77, name: "Scheune", shapeSources: sources(563617343, ...photos), notes: `${HEIGHTS} The gable and most of the front follow one photo. The back and the far end are estimated.`, sections: c.out },
  ];
}

/** Daudenstraße 21: the tall old storehouse, three floors of yellow and red bricks between grey timber, under a steep roof with a gable of grey boards. */
export function daudenstrasse_21() {
  const b = house(445301.232, 5739201.578, 6.27), { add, block, chimney, roof, wall } = b, INK = "#6a645e", BRICK = "#c5805a", MORTAR = "#dcb08a", TILE = "#b5573f", BOARD = "#9c9895", RIM = "#78736e", W = 6.95, H = 7.11, FRAME = "#d6d3cc", FOOT = 0.3;
  add([[0, 0], [W, 0], [W, H], [0, H]], 0, 7.45, BRICK);
  const r = roof({ y0: -0.36, y1: H + 0.2, left: [-0.78, 7.3], right: [7.76, 7.3], top: [3.49, 13.34], wall: BOARD, tile: TILE, base: 7.14 }); block(-0.77, 7.75, -0.35, H + 0.19, 7.02, 7.16, "#57524d");
  const RAILS = [6.05, 4.84, 3.6, 2.45, 1.15], leaded = (h, a, c, z0, z1, n, cut, d = 0.05) => { const w = (c - a) / n; for (let i = 0; i < n; i++) { const u = a + (i + 0.5) * w; h.win(u, w, z0, cut ?? z1, { cols: 1, rows: 2, d, t: 0.055, frame: FRAME, pane: "#5d676b" }); if (cut) h.win(u, w, cut, z1, { cols: 1, rows: 1, d, t: 0.05, frame: FRAME, pane: "#5d676b" }); } h.box(a - 0.03, c + 0.03, z0 - 0.05, z0, d + 0.05, FRAME); };
  const side = (h, posts, n, slants) => { braces(h, slants, INK, BRICK, 0, 0.22); for (let z = 0.32; z < 7; z += 0.29) { let u = 0; for (const [u0, z0, u1, z1] of [...slants].sort((p, q) => p[0] + p[2] - q[0] - q[2])) if (z < z1 + 0.05) { const m = u0 + ((z - z0) * (u1 - u0)) / (z1 - z0); h.box(u, m - 0.13, z, z + 0.035, 0.03, MORTAR); u = m + 0.13; } h.box(u, h.long, z, z + 0.035, 0.03, MORTAR); } for (let i = 0; i < n; i++) { const u = 0.3 + (h.long - 0.7) * chance(i, 3), z = 0.32 + 0.29 * (i % 6 ? 11 + Math.floor(11 * chance(i, 9)) : Math.floor(3 * chance(i, 9))), w = 0.25 + 0.3 * chance(i, 5); h.box(u, u + w, z + 0.17, z + 0.24, 0.026, ["#d8ab74", "#a85a3f", "#cf9260"][i % 3]); } h.timber({ posts: posts.map(([a, c]) => [(a + c) / 2, 0, 7.3, c - a]), rails: rails([[0, h.long]], RAILS, 0.18) }, INK, { d: 0.036 }); h.box(0, h.long, -0.02, 0.1, 0.044, INK); };
  // The gable to the street
  const f = wall([0, 0], [W, 0]);
  side(f, [[0, 0.16], [1.15, 1.42], [2.46, 2.72], [3.94, 4.2], [5.38, 5.65], [6.78, W]], 36, [[3.86, 0.1, 2.76, 3.5], [4.28, 0.35, 5.32, 3.5]]);
  leaded(f, 1.45, 2.42, 6.2, 6.94, 2); leaded(f, 4.24, 5.35, 6.2, 6.94, 2); leaded(f, 1.45, 2.42, 3.74, 4.72, 2, 4.36); leaded(f, 4.23, 5.33, 3.74, 4.72, 2, 4.36); f.box(1.42, 2.46, 0.08, 2.2, 0.05, INK); f.win(1.94, 0.94, 0.12, 1.3, { cols: 4, rows: 2, d: 0.06, t: 0.05, frame: "#8b867f", pane: "#4a5357" }); f.win(1.94, 0.94, 1.34, 2.14, { cols: 4, rows: 2, d: 0.06, t: 0.05, frame: "#8b867f", pane: "#4a5357" });
  for (const [a, c] of [[1.15, 1.42], [2.46, 2.72], [3.94, 4.2], [5.38, 5.65]]) { f.box(a + 0.03, c - 0.03, 6.78, 7.02, 0.32, INK); f.box(a + 0.04, c - 0.04, 6.5, 6.78, 0.18, INK); }
  // Grey boards that hang out over the bricks, with two hatches under a strip of glass and a small opening at the top
  const at = (u) => Math.max(7.3, r.at(u)), s0 = wall([0, -0.36], [W, -0.36]), spots = [[-0.78, 7.3], [1.2, 10.09], [3.49, 13.34], [5.78, 10.09], [7.76, 7.3]]; edge(s0, spots, 7.14, BOARD, RIM, TILE, { out: [0.2, 0.34, 0.34, 0.2], thick: 0.3 });
  for (const [a, c, col] of [[0.33, 0.52, 8], [1.62, 1.8, -12], [2.9, 3.1, 14], [4.0, 4.18, -10], [5.7, 5.88, 10]]) s0.box(a, c, 7.16, Math.min(9.0, at(a) - 0.6, at(c) - 0.6), 0.085, shade(BOARD, col)); for (let u = -0.32; u < 7.4; u += 0.215) s0.box(u, u + 0.025, 7.16, at(u) - 0.42, 0.1, "#6f6a66");
  s0.shape([[1.66, 10.36], [3.49, 12.98], [5.32, 10.36]], 10.32, 0.13, BOARD); s0.box(1.62, 5.36, 10.3, 10.38, 0.16, "#57524d"); for (let u = 1.9; u < 5.2; u += 0.27) s0.box(u, u + 0.025, 10.4, at(u) - 0.42, 0.145, "#6f6a66"); s0.shape([[3.05, 12.46], [3.49, 12.98], [3.93, 12.46]], 12.42, 0.16, "#3f3b38"); s0.box(3.45, 3.53, 12.44, 12.9, 0.175, INK);
  for (const [a, c] of [[2.02, 3.24], [3.68, 4.88]]) { s0.box(a, c, 9.1, 9.94, 0.13, shade(BOARD, -10)); for (let i = 1; i < 4; i++) s0.box(a + (i * (c - a)) / 4, a + (i * (c - a)) / 4 + 0.025, 9.12, 9.92, 0.146, "#6f6a66"); for (const z of [9.24, 9.76]) s0.box(a, c, z, z + 0.03, 0.16, "#5f5a56"); s0.box(a, c, 9.94, 10.3, 0.13, FRAME); for (let i = 0; i < 4; i++) s0.box(a + 0.03 + (i * (c - a)) / 4, a - 0.01 + ((i + 1) * (c - a)) / 4, 9.97, 10.27, 0.15, "#8a97a0", { windows: "glass" }); }
  // The side along the drive, with its windows in rows of one and three
  const g = wall([0, H], [0, 0]), pairs = [[1.9, 2.32, 1], [3.55, 4.92, 3]]; side(g, [[0, 0.16], [1.6, 1.86], [3.24, 3.5], [5.0, 5.22], [6.72, H]], 36, [[1.46, 0.12, 0.18, 3.5], [5.42, 0.12, 6.7, 3.5]]); for (const [a, c, n] of pairs) for (const [z0, z1, cut] of [[1.26, 2.3, 1.96], [3.76, 4.74, 4.4], [6.22, 6.94]]) leaded(g, a, c, z0, z1, n, cut); block(-0.93, -0.78, -0.4, H + 0.3, 7.2, 7.34, "#55595b"); g.pipe(1.55, 0, 7.1, "#5f6467", 0.14);
  // The other two sides, which no photo shows
  const e = wall([W, 0], [W, H]), k = wall([W, H], [0, H]); for (const h of [e, k]) { side(h, [[0, 0.16], [1.6, 1.86], [3.4, 3.66], [5.1, 5.36], [h.long - 0.16, h.long]], 24, [[1.46, 0.12, 0.18, 3.5], [h.long - 1.46, 0.12, h.long - 0.18, 3.5]]); for (const [z0, z1, cut] of [[1.26, 2.3, 1.96], [3.76, 4.74, 4.4], [6.22, 6.94]]) { leaded(h, 2.0, 3.2, z0, z1, 2, cut); leaded(h, 3.8, 5.0, z0, z1, 2, cut); } } block(7.76, 7.91, -0.4, H + 0.3, 7.2, 7.34, "#55595b");
  const s1 = wall([W, H + 0.2], [0, H + 0.2]); edge(s1, spots.map(([u, z]) => [W - u, z]).reverse(), 7.14, BOARD, RIM, TILE, { out: 0.3, thick: 0.3 }); for (let u = -0.32; u < 7.4; u += 0.43) s1.box(u, u + 0.025, 7.16, at(W - u) - 0.42, 0.1, "#6f6a66");
  chimney(3.1, 5.1, 0.62, 0.62, 11.8, 13.55, "#8f5140", "#6a4438");
  // Everything stands on a base of grey stones, so it moves up by the height of the base
  const s = b.out.map((x) => ({ ...x, base: Math.round(((x.base ?? 0) + FOOT) * 100) / 100, top: Math.round((x.top + FOOT) * 100) / 100 })), low = house(445301.232, 5739201.578, 6.27); low.add([[0, 0], [W, 0], [W, H], [0, H]], 0, FOOT, "#8d8c88"); for (const [p, q] of [[[0, 0], [W, 0]], [[0, H], [0, 0]], [[W, 0], [W, H]], [[W, H], [0, H]]]) low.wall(p, q).stones(0, p[0] === q[0] ? H : W, 0, FOOT, ["#8d8c88", "#9b9a95", "#807f7a"], { high: 0.15, long: 0.5 });
  return {
    id: "w193561864", zero: 147.54, name: "Daudenstraße 21", shapeSources: sources(193561864, "Stromberg Speicher Daudenstraße IMGP5939 smial wp.jpg", "Stromberg Speicher Daudenstraße IMGP5942 smial wp.jpg"),
    notes: `${HEIGHTS} The gable and the side along the drive follow two photos. The other two sides are estimated.`, sections: [...low.out, ...s],
  };
}
