// Three houses of about 1900 on Oelde's Bahnhofstraße: a pink one with a bay, one with a stepped gable, and the brick corner house of the pharmacy.
import { HEIGHTS, house, sources } from "./oelde-altstadt.mjs";

const { max, sqrt } = Math;

/** Bahnhofstraße 5: pink plaster and white stucco over a black shop front, with a bay on the upper floor. */
export function bahnhofstrasse_5() {
  const b = house(440952.24, 5742057.091, 81.86), { block, add, plane, facet, ring, wall } = b;
  const PINK = "#d8a090", WHITE = "#ece8e1", LINE = "#d3cdc4", GRANITE = "#3a3f41", SLATE = "#4b5157", FOIL = "#dfe1e0", ZINC = "#5e6468", W = 11.4, EAVES = 8.85, TOP = 10.75;
  const OUT = [[0, 0], [W, 0], [12.16, 21.81], [1.3, 22.29]], IN = [[1.0, 1.25], [10.35, 1.25], [11.05, 20.75], [2.2, 21.1]];
  add(OUT, 0, EAVES, PINK, { roofColor: SLATE });
  // Steep slate all around, a white flat roof on top, and a yard in the west
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; facet([[...OUT[i], EAVES], [...OUT[j], EAVES], [...IN[j], TOP], [...IN[i], TOP]], EAVES - 0.1, i === 3 ? "#b9b6ae" : SLATE, i === 3 ? "#c9cac7" : SLATE); }
  add([IN[0], IN[1], IN[2], IN[3], [1.75, 13], [3.3, 13], [3.1, 8.1], [1.4, 8.1]], EAVES, TOP + 0.06, SLATE, { roofColor: FOIL });
  add([[3.5, 1.9], [9.8, 1.9], [10.4, 20.2], [3.9, 20.4]], TOP, 11.75, FOIL, { roof: "pointed", rise: 0.9, roofColor: FOIL });

  const f = wall([0, 0], [W, 0]), M = W / 2, both = (u, w, draw) => { draw(u); draw(W - u - w); };
  f.box(0, W, 0, 4.1, 0.05, GRANITE);
  f.box(-0.05, W + 0.05, 4.08, 4.18, 0.14, LINE); f.box(-0.08, W + 0.08, 4.18, 4.3, 0.2, WHITE);
  both(0, 0.26, (u) => { f.box(u, u + 0.26, 4.3, 7.5, 0.09, WHITE); f.box(u + 0.05, u + 0.21, 5.1, 5.8, 0.12, LINE); });
  f.box(-0.05, W + 0.05, 7.42, 7.55, 0.14, WHITE); f.box(-0.08, W + 0.08, 7.55, 7.68, 0.2, LINE);
  f.box(0, W, 7.95, 8.02, 0.05, LINE);
  for (const u of [0.05, 1.05, 2.15, 2.45, 3.55]) both(u, 0.18, (x) => { f.box(x, x + 0.18, 7.8, 8.42, 0.2, WHITE); f.box(x + 0.03, x + 0.15, 7.72, 7.85, 0.13, LINE); });
  f.box(-0.12, W + 0.12, 8.42, 8.6, 0.24, WHITE); f.box(-0.2, W + 0.2, 8.6, 8.8, 0.4, LINE); f.box(-0.24, W + 0.24, 8.8, 8.92, 0.46, ZINC);
  // Two windows on each side of the bay
  for (const s of [-1, 1]) {
    const m = M + s * 3.45;
    f.box(m - 1.52, m + 1.52, 4.86, 4.98, 0.22, WHITE);
    for (const k of [-0.76, 0.76]) f.win(m + k, 0.92, 4.98, 6.95, s < 0 ? { shut: 0.97, d: 0.03 } : { bar: 0.3, d: 0.03 });
    for (const k of [-1.32, 0, 1.32]) f.box(m + k - (k ? 0.13 : 0.3), m + k + (k ? 0.13 : 0.3), 4.98, 7.0, 0.13, WHITE);
    f.box(m - 0.045, m + 0.045, 5.3, 6.8, 0.145, PINK); f.box(m - 1.5, m + 1.5, 6.95, 7.18, 0.13, WHITE); f.box(m - 1.55, m + 1.55, 7.14, 7.2, 0.19, LINE);
  }
  // The bay
  const HALF = 1.78, FRONT = 1.15, DEEP = 0.95, round = (g) => [[M - HALF - g, 0.05], [M - FRONT - g * 0.5, -DEEP - g], [M + FRONT + g * 0.5, -DEEP - g], [M + HALF + g, 0.05]];
  for (const [i, k] of [0.42, 0.62, 0.8, 0.93].entries()) add(round(0).map(([x, y]) => [M + (x - M) * k, y < 0 ? y * k : y]), 3.42 + i * 0.18, 3.62 + i * 0.18, "#b97f70");
  add(round(0.02), 4.12, 5.02, PINK); add(round(0.08), 4.12, 4.26, WHITE); add(round(0.1), 4.92, 5.08, WHITE); add(round(-0.03), 5.05, 7.1, WHITE); add(round(0.08), 7.05, 7.25, WHITE); add(round(0), 7.2, 7.8, PINK); add(round(0.12), 7.78, 7.98, WHITE);
  const q = round(0), front = wall(q[1], q[2]), sides = [wall(q[0], q[1]), wall(q[2], q[3])];
  for (const k of [-1, 1]) { const u = FRONT + k * 0.55; front.box(u - 0.42, u + 0.42, 5.1, 7.0, 0.01, "#46515b", { windows: "glass" }); front.box(u - 0.42, u + 0.42, 6.3, 6.38, 0.04, WHITE); }
  for (const g of sides) { g.box(0.2, g.long - 0.2, 5.1, 7.0, 0.01, "#46515b", { windows: "glass" }); g.box(0.2, g.long - 0.2, 6.3, 6.38, 0.04, WHITE); }
  for (const x of [M - FRONT, M + FRONT]) { add(ring(x, -DEEP - 0.02, 0.17, 10), 5.05, 6.95, PINK); add(ring(x, -DEEP - 0.02, 0.21, 10), 5.05, 5.65, WHITE); add(ring(x, -DEEP - 0.02, 0.24, 10), 6.85, 7.08, WHITE); front.box(x - M + FRONT - 0.13, x - M + FRONT + 0.13, 7.25, 7.78, 0.08, WHITE); }
  for (let i = 0; i < 5; i++) front.box(0.12 + i * 0.44, 0.42 + i * 0.44, 4.36, 4.84, 0.06, i === 2 ? LINE : WHITE);
  for (const g of sides) for (const u of [0.14, 0.64]) g.box(u, u + 0.34, 4.36, 4.84, 0.06, WHITE);
  // Its round pediment
  const arc = (r, h) => (x) => 7.95 + max(0, sqrt(max(0, ((r * r + h * h) / (2 * h)) ** 2 - (x - FRONT) ** 2)) - ((r * r + h * h) / (2 * h) - h));
  front.under(FRONT - 1.66, FRONT + 1.66, 7.92, arc(1.66, 1.24), 12, 0.07, ZINC, { back: -DEEP }); front.under(FRONT - 1.62, FRONT + 1.62, 7.92, arc(1.62, 1.18), 12, 0.1, WHITE); front.under(FRONT - 1.36, FRONT + 1.36, 7.92, arc(1.36, 0.95), 10, 0.13, PINK);
  front.box(FRONT - 0.48, FRONT + 0.48, 8.14, 8.56, 0.17, WHITE); for (const k of [-1, 1]) front.box(FRONT + k * 0.78 - 0.18, FRONT + k * 0.78 + 0.18, 8.05, 8.42, 0.16, LINE); front.box(FRONT - 0.2, FRONT + 0.2, 8.7, 9.25, 0.17, WHITE);

  // The gabled dormer in the middle, and a round-topped one on each side
  const Y = 0.28, HIGH = 10.72, PEAK = 11.95, c = wall([M - 1.6, Y], [M + 1.6, Y]);
  block(M - 1.6, M + 1.6, Y, 3.2, EAVES - 0.1, HIGH, PINK, { roofColor: FOIL });
  plane([[M - 1.85, Y - 0.15], [M, Y - 0.15], [M, 4.2], [M - 1.85, 4.2]], HIGH - 0.05, ([x]) => PEAK - (M - x) * 0.66, PINK, "#83898c"); plane([[M, Y - 0.15], [M + 1.85, Y - 0.15], [M + 1.85, 4.2], [M, 4.2]], HIGH - 0.05, ([x]) => PEAK - (x - M) * 0.66, PINK, "#83898c");
  c.gable([[-0.25, HIGH], [1.6, PEAK + 0.02], [3.45, HIGH]], HIGH - 0.1, PINK, WHITE, { d: 0.2, thick: 0.17 }); c.box(-0.22, 3.42, 10.56, 10.74, 0.28, WHITE); c.box(1.42, 1.78, 10.95, 11.5, 0.26, WHITE); for (const k of [-0.75, 0.75]) c.box(1.6 + k - 0.32, 1.6 + k + 0.32, 10.82, 11.05, 0.25, LINE);
  c.box(-0.05, 3.25, 10.1, 10.2, 0.08, LINE); for (const u of [0, 2.95]) c.box(u, u + 0.25, 8.9, 10.55, 0.07, WHITE);
  for (const u of [1.12, 2.08]) c.win(u, 0.66, 8.95, 9.85, { cols: 1, d: 0.03 }); c.box(0.5, 2.7, 9.85, 10.02, 0.1, WHITE); for (const u of [0.5, 1.45, 2.4]) c.box(u, u + 0.3, 8.9, 9.86, 0.1, WHITE);
  for (const s of [-1, 1]) c.cap(1.6 + s * 1.78 - 0.18, 1.6 + s * 1.78 + 0.18, 8.95, 9.75, 0.1, WHITE);
  for (const x of [2.27, W - 2.27]) {
    const g = wall([x - 0.82, Y], [x + 0.82, Y]), up = (u) => 10.12 + 0.52 * (1 - ((u - 0.82) / 0.98) ** 2);
    block(x - 0.82, x + 0.82, Y, 1.6, EAVES - 0.1, 10.15, PINK, { roofColor: ZINC }); g.under(-0.14, 1.78, 10.1, up, 6, 0.14, "#878d8f", { back: -1.9 }); g.under(-0.06, 1.7, 9.95, (u) => up(u) - 0.16, 6, 0.16, PINK, { back: 0 });
    for (const u of [-0.02, 1.44]) g.box(u, u + 0.22, 8.9, 10.15, 0.06, WHITE); g.win(0.82, 0.9, 8.98, 9.95, { d: 0.03, sur: WHITE, st: 0.12, sd: 0.1 });
  }
  // The shop front, under a black awning
  f.shop(1.15, 9.5, 0.12, 2.35, { n: 6, frame: "#26292b", d: 0.07 }); f.awning(1.12, 10.5, 3.35, 1.05, "#2c2e30", { drop: 0.55, front: 0.5, edge: "#262829" }); f.box(1.05, 10.55, 3.35, 3.5, 0.28, "#232527");

  // The long side toward the lane, and the back
  const g = wall([W, 0], [12.16, 21.81]);
  g.box(0, 1.3, 0, 4.1, 0.05, GRANITE); g.box(-0.1, g.long, 8.55, 8.8, 0.2, LINE); g.box(-0.1, g.long, 8.8, 8.92, 0.28, ZINC); g.box(1.3, g.long, 0, 0.55, 0.05, "#9a8a82"); g.box(0, g.long, 4.12, 4.26, 0.06, "#c99686");
  for (const y of [5.8, 7.45, 11.7, 14.1, 16.8, 18.35, 20.2]) g.win(y, 0.95, 5.55, 7.45, { bar: 0.3, sur: "#ddd3c8", st: 0.13, sd: 0.07, sill: true });
  for (const y of [9.35, 14.1, 16.8]) g.win(y, 0.95, 2.1, 3.85, { bar: 0.3, sur: "#ddd3c8", st: 0.13, sd: 0.07, sill: true }); for (const y of [11.7, 18.8]) g.door(y, 1.05, 0.1, 3.6, "#5d4a40", { over: 0.6, pane: "#46515b" });
  for (const y of [3.75, 7.1, 10.45, 13.85, 15.85, 18.4]) { const k = 11.4 + (y * 0.76) / 21.81 - 0.3, d = wall([k, y - 0.8], [k + 0.05, y + 0.8]); add([[k, y - 0.8], [k + 0.05, y + 0.8], [k - 1.6, y + 0.8], [k - 1.65, y - 0.8]], EAVES - 0.1, 10.62, "#c9bfb4", { roofColor: FOIL }); d.win(0.8, 1.15, 9.0, 10.35, { d: 0.02 }); }
  const h = wall([12.16, 21.81], [1.3, 22.29]); for (const u of [2, 4.6, 7.2]) for (const z of [1.6, 5.6]) h.win(u, 1.0, z, z + 1.7, { bar: 0.3 });
  return {
    id: "w307929585", name: "Bahnhofstraße 5", shapeSources: sources(307929585, "Bahnhofstraße 5, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front follows a photo of 2021, without the name of the shop of that time. The side toward the lane is drawn after the mesh, and the back is estimated.`, sections: b.out,
  };
}

/** Bahnhofstraße 7: a stepped gable with stone finials, on the corner of Bernhard-Raestrup-Platz. */
export function bahnhofstrasse_7() {
  const b = house(440954.432, 5742071.792, 83.26), { block, add, facet, plane, pane, chimney, wall } = b;
  const CREAM = "#e6d6b0", WHITE = "#eeece5", LINE = "#d6d3c9", STONE = "#85867d", PLINTH = "#8a8d90", TILE = "#a5553f", DARK = "#7a4a3d", SLATE = "#4e545b", W = 10.76;
  add([[0, 0], [W, 0], [11.59, 7.95], [10.78, 8.94], [11.2, 13], [1.11, 13.17]], 0, 7.1, CREAM);
  add([[6.5, 12.9], [11.2, 12.9], [12.25, 22.27], [6.9, 22.85]], 0, 8.1, CREAM); add([[3.69, 12.96], [6.55, 12.9], [6.95, 22.85], [4.58, 23.1]], 0, 4.6, "#dcd3bd", { roofColor: "#a3a49f" });
  const Z = 11.2, E0 = [-0.15, 0.3, 7.0], E1 = [0.95, 13.2, 7.0], R0 = [5.5, 0.3, Z], R1 = [6.3, 9.1, Z];
  facet([E0, R0, R1], 6.85, CREAM, TILE); facet([E0, R1, [4.1, 9.1, 9.35], [4.35, 13.2, 9.2], E1], 6.85, CREAM, TILE);
  facet([[W + 0.2, 0.3, 7.0], R0, R1], 6.85, CREAM, DARK); facet([[W + 0.2, 0.3, 7.0], R1, [11.75, 8.2, 7.0]], 6.85, CREAM, DARK);
  // The wing behind it has a flat top and steep slate toward the square
  add([[4.2, 9.1], [9.6, 9.1], [10.4, 22.4], [6.8, 22.8], [6.5, 13.1], [4.45, 13.2]], 7.0, 10.75, CREAM, { roofColor: "#6e737a" });
  facet([[11.0, 8.9, 8.05], [12.4, 22.25, 8.05], [10.4, 22.4, 10.75], [9.6, 9.1, 10.75]], 7.9, SLATE, SLATE); wall([6.2, 9.1], [9.7, 9.1]).box(0, 3.5, 7.4, 10.7, 0.04, SLATE);
  block(5.2, 6.6, 9.6, 11.6, 10.7, 10.95, "#e4e7e8"); block(8.0, 9.0, 17.8, 18.7, 10.7, 10.95, "#e4e7e8");
  chimney(7.3, 7.6, 0.8, 0.75, 9.8, 12.0, "#a05340"); pane(1.35, 1.95, 2.7, 3.35, ([x, y]) => 7.0 + ((x + 0.15 - (y * 1.1) / 13) * 4.2) / 5.55); pane(2.5, 3.1, 7.4, 8.05, ([x, y]) => 7.0 + ((x + 0.15 - (y * 1.1) / 13) * 4.2) / 5.55);
  block(9.4, 10.9, 6.7, 8.3, 7.2, 8.35, "#94483a", { roof: "slope", rise: 0.35, toward: [1, 0], roofColor: SLATE }); wall([10.9, 6.7], [10.9, 8.3]).win(0.8, 0.9, 7.45, 7.95, { cols: 2 });

  // The stepped gable
  const f = wall([0, 0], [W, 0]), M = 5.28, steps = [[0, 1.3, 7.95], [1.3, 2.6, 9.32], [2.6, 3.95, 10.85], [3.95, 6.62, 12.3], [6.62, 8.0, 10.85], [8.0, 9.4, 9.32], [9.4, W, 7.95]];
  for (const [i, [u0, u1, z]] of steps.entries()) {
    const low = i < 3 ? steps[i - 1]?.[2] ?? 7 : steps[i + 1]?.[2] ?? 7, left = i < 3;
    f.box(u0, u1, 6.9, z, 0.05, WHITE, { back: -0.32 });
    if (i !== 3) {
      // A stone finial on the outer end of each step, and a few low merlons beside it
      const e = left ? u0 : u1, s = left ? 1 : -1, at = (a, c) => [e + s * a, e + s * c].sort((p, q) => p - q);
      f.box(u0 - (left ? 0.06 : 0), u1 + (left ? 0 : 0.06), z, z + 0.13, 0.12, STONE, { back: -0.38 }); f.box(...at(0.04, 0.4), z + 0.13, z + 0.62, 0.08, STONE, { back: -0.34 }); f.box(...at(-0.03, 0.5), z + 0.58, z + 0.72, 0.13, STONE, { back: -0.38 });
      for (const a of [0.62, 0.88, 1.12]) f.box(...at(a, a + 0.13), z + 0.13, z + 0.3, 0.05, STONE, { back: -0.25 });
      f.box(...at(0.42, 1.42), low - 0.5, z - 0.32, 0.07, CREAM); f.box(...at(0.3, 0.42), low + 0.05, z - 0.62, 0.07, CREAM);
    }
  }
  f.under(3.95, 6.62, 12.28, (u) => 12.3 + 0.42 * max(0, 1 - ((u - M) / 1.05) ** 2), 8, 0.05, WHITE, { back: -0.32 }); f.box(M - 0.22, M + 0.22, 12.4, 12.95, 0.1, LINE, { back: -0.36 }); for (const u of [4.15, 6.42]) f.box(u - 0.2, u + 0.2, 12.05, 12.38, 0.09, LINE);
  f.box(4.35, 6.22, 6.9, 11.9, 0.07, CREAM); f.box(M - 0.55, M + 0.55, 11.85, 12.35, 0.07, CREAM); f.bar(M, 11.1, M, 12.25, 0.06, 0.1, LINE); for (const k of [-1, 1]) { f.bar(M, 11.45, M + k * 0.27, 11.8, 0.05, 0.1, LINE); f.bar(M + k * 0.27, 11.8, M + k * 0.2, 11.95, 0.05, 0.1, LINE); }
  f.box(1.3, 9.4, 6.9, 7.65, 0.07, CREAM);
  const D = 0.075, head = (u, z, w) => { for (const [a, h] of [[w, 0.1], [w * 0.62, 0.2], [w * 0.22, 0.28]]) f.box(u - a / 2, u + a / 2, z, z + h, D + 0.07, WHITE); };
  f.win(M, 0.68, 7.3, 8.85, { cols: 1, d: D, pane: "#363d44", sur: WHITE, st: 0.22, sd: D + 0.07, sill: true, sillColor: STONE }); head(M, 9.0, 1.05);
  for (const u of [3.5, 7.06]) { f.box(u - 0.35, u + 0.35, 7.3, 8.55, D, CREAM); for (const k of [-0.45, 0.45]) f.box(u + k - 0.1, u + k + 0.1, 7.3, 8.6, D + 0.07, WHITE); f.box(u - 0.55, u + 0.55, 8.55, 8.72, D + 0.07, WHITE); head(u, 8.7, 0.95); f.box(u - 0.6, u + 0.6, 7.15, 7.3, D + 0.15, STONE); }
  for (const k of [-0.33, 0.33]) f.box(M + k - 0.08, M + k + 0.08, 9.8, 10.7, D + 0.07, WHITE); f.box(M - 0.41, M + 0.41, 10.65, 10.8, D + 0.07, WHITE); head(M, 10.78, 0.7); f.box(M - 0.48, M + 0.48, 9.68, 9.8, D + 0.13, LINE);
  f.box(-0.04, 0.7, 6.9, 7.05, 0.16, STONE); f.box(W - 0.8, W + 0.04, 7.0, 7.15, 0.16, STONE);
  // The white frieze with garlands, and six windows
  const garlands = (g, u0, u1, z0) => { g.box(u0, u1, z0, z0 + 0.68, 0.06, WHITE); const n = Math.round((u1 - u0) / 1.35); for (let i = 0; i < n; i++) { const m = u0 + ((i + 0.5) * (u1 - u0)) / n; for (let k = 0; k < 4; k++) { const p = -0.5 + k * 0.25, y = (x) => z0 + 0.52 - 0.3 * (1 - (x / 0.5) ** 2); g.bar(m + p, y(p), m + p + 0.25, y(p + 0.25), 0.07, 0.085, LINE, { step: 1 }); } g.box(m + 0.56, m + 0.7, z0 + 0.12, z0 + 0.6, 0.085, LINE); } };
  garlands(f, -0.05, W + 0.05, 5.98);
  const stone = (g, u, z0, z1, w = 0.74, o = {}) => { g.win(u, w, z0, z1, { sur: WHITE, st: 0.2, sd: 0.09, top: 0.24, d: 0.02, ...o }); g.box(u - w * 0.35, u + w * 0.35, z1 + 0.2, z1 + 0.34, 0.09, WHITE); };
  for (const u of [1.32, 2.57, 4.72, 5.97, 8.05, 9.35]) stone(f, u, 4.5, 5.82, 0.74, { cols: 1, shut: 0.6 });
  for (const u of [1.95, 5.35, 8.7]) f.box(u - 1.3, u + 1.3, 4.34, 4.46, 0.17, STONE);
  f.box(0, W, 3.22, 3.3, 0.06, LINE); f.box(0, W, 0, 0.62, 0.05, PLINTH);
  for (const [u0, u1] of [[0.95, 3.0], [4.5, 6.55], [8.45, 9.85]]) { f.shop(u0, u1, 0.42, 2.8, { frame: WHITE, d: 0.06, t: 0.09 }); f.awning(u0 - 0.35, u1 + 0.1, 3.18, 0.85, "#eeefec", { drop: 0.35, front: 0.1 }); f.box(u0 - 0.4, u1 + 0.15, 3.14, 3.28, 0.14, WHITE); }
  f.box(7.0, 7.98, 0.2, 2.95, 0.02, "#8a5a38"); f.door(7.49, 0.82, 0.22, 2.75, "#4c3a30", { over: 0.4, pane: "#46515b", d: 0.03 });
  // The side toward the square
  const g = wall([W, 0], [11.59, 7.95]);
  garlands(g, 0, g.long, 5.98); g.box(0, g.long, 0, 0.62, 0.05, PLINTH); g.box(-0.05, g.long + 0.1, 6.9, 7.05, 0.2, "#7c6a55");
  g.shop(0.55, 2.85, 0.42, 2.8, { frame: WHITE, d: 0.06, t: 0.09, over: 0.3 }); g.box(0.3, 3.1, 2.95, 3.1, 0.14, WHITE); g.box(3.6, 6.3, 0.62, 2.8, 0.012, "#d9c9a3"); g.box(3.35, 6.55, 2.95, 3.1, 0.14, WHITE);
  { const u = 1.2; g.box(u - 0.33, u + 0.33, 4.5, 5.82, 0.02, CREAM); for (const k of [-0.43, 0.43]) g.box(u + k - 0.1, u + k + 0.1, 4.5, 5.9, 0.09, WHITE); g.box(u - 0.53, u + 0.53, 5.82, 6.0, 0.09, WHITE); g.box(u - 0.6, u + 0.6, 4.34, 4.46, 0.17, STONE); }
  for (const u of [4.35, 6.05, 7.3]) stone(g, u, 4.5, 5.82); g.box(3.75, 4.95, 4.34, 4.46, 0.17, STONE); g.box(5.45, 7.9, 4.34, 4.46, 0.17, STONE);
  const c = wall([11.59, 7.95], [10.78, 8.94]); c.box(0, c.long, 0, 0.62, 0.05, PLINTH); c.box(0, c.long, 5.98, 6.66, 0.06, WHITE); c.win(c.long / 2, 0.6, 1.35, 2.85, { sur: WHITE, st: 0.1 });
  const h = wall([10.78, 8.94], [12.25, 22.27]);
  h.box(0, h.long, 0, 0.62, 0.05, PLINTH); h.box(0, h.long, 4.15, 4.25, 0.06, "#cdbf9c"); garlands(h, 0, 4.6, 6.75); garlands(h, 7.6, h.long, 6.75); h.box(-0.1, h.long + 0.1, 7.95, 8.12, 0.3, "#7c6a55");
  for (const u of [2.55, 6.1, 9.4, 11.9]) { stone(h, u, 4.95, 6.6, 0.86, { bar: 0.3 }); h.box(u - 0.75, u + 0.75, 4.8, 4.93, 0.17, STONE); h.win(u, 1.05, 1.4, 3.05, { bar: 0.3, arch: 0.18, sur: CREAM, st: 0.2, sd: 0.12, top: 0.2 }); h.box(u - 0.7, u + 0.7, 1.26, 1.4, 0.15, STONE); }
  // The small gable in the middle of the wing
  { const p = h.at(4.65, 0), q = h.at(7.55, 0), t = wall(p, q), m = t.long / 2, back = [t.at(m, -2.6), t.at(t.long + 0.25, -1.2), t.at(-0.25, -1.2)];
    add([p, q, t.at(t.long, -1.6), t.at(0, -1.6)], 7.9, 9.55, CREAM); facet([[...t.at(-0.3, 0.35), 9.25], [...t.at(m, 0.35), 10.95], [...back[0], 10.95], [...t.at(-0.3, -1.5), 9.25]], 9.15, CREAM, SLATE); facet([[...t.at(t.long + 0.3, 0.35), 9.25], [...t.at(m, 0.35), 10.95], [...back[0], 10.95], [...t.at(t.long + 0.3, -1.5), 9.25]], 9.15, CREAM, SLATE);
    t.verge([[-0.3, 9.25], [m, 10.95], [t.long + 0.3, 9.25]], 0.42, WHITE, SLATE, { thick: 0.18, step: 0.16 });
    t.win(m, 0.7, 8.15, 9.55, { arch: 0.3, bar: 0.3, sur: WHITE, st: 0.18, sd: 0.12, d: 0.05 }); t.box(m - 0.65, m + 0.65, 8.02, 8.14, 0.17, WHITE); }
  for (const u of [1.0, 10.9]) { const p = h.at(u - 0.6, -0.55), q = h.at(u + 0.6, -0.55), t = wall(p, q); add([p, q, t.at(1.2, -1.3), t.at(0, -1.3)], 8.2, 9.75, WHITE, { roof: "slope", rise: 0.15, toward: [1, 0], roofColor: SLATE }); t.win(0.6, 0.85, 8.6, 9.5, {}); }
  const l = wall([1.11, 13.17], [0, 0]); for (const u of [4.4, 7.6]) l.win(u, 0.8, 4.9, 6.1);
  const r = wall([12.25, 22.27], [6.9, 22.85]); for (const u of [1.4, 3.6]) for (const z of [1.5, 4.9]) r.win(u, 1, z, z + 1.6, { bar: 0.3 });
  return {
    id: "w346630511", name: "Bahnhofstraße 7", shapeSources: sources(346630511, "Bahnhofstraße 7, 1, Oelde, Landkreis Warendorf.jpg", "Bahnhofstraße 5, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The stepped gable and the side toward the square follow a photo. The garlands are simplified, and the yard side is estimated.`, sections: b.out,
  };
}

/** The pharmacy's corner house, its red-roofed half on the square, and the gabled house beside it. On the map they are three buildings, and they stand up to two meters closer to the streets than the map has them. */
export function bahnhofstrasse_9() {
  const BRICK = "#743a33", CREAM = "#e8dfc6", LINE = "#d2c7ab", OCHRE = "#d9bf90", GROOVE = "#b79c70", PLINTH = "#7d6a55", SLATE = "#5b5c60", RED = "#9f5744", TOP = 11.6;
  const N = [4.5, 12.3], A = [-1.0, -0.65], C = [0.25, -2.15], S = [14.7, -3.38], E = [21.3, -3.95], F = [22.65, 8.2], K = [14.8, 9.75], Q = [10.7, 10.65], SPLIT = 8.55, west = 14.07;
  const P = [N[0] + ((A[0] - N[0]) * SPLIT) / west, N[1] + ((A[1] - N[1]) * SPLIT) / west], start = () => house(440953.065, 5742090.329, 101.64);
  const pediment = (f, u, z, w = 1.5, d = 0) => { f.box(u - w / 2, u + w / 2, z, z + 0.1, d + 0.2, LINE); f.triangle(u - w / 2, u + w / 2, z + 0.08, z + 0.58, d + 0.22, CREAM); f.triangle(u - w / 2 + 0.28, u + w / 2 - 0.28, z + 0.14, z + 0.44, d + 0.24, LINE); };
  /** The two brick floors: bands, a parapet and a cornice, with windows at `us`, of which `blind` ones are walled up. */
  const floors = (f, us, { blind = [], shut = [], color = BRICK, low = 6.05, cornice = true } = {}) => {
    const L = f.long;
    f.box(0, L, 4.85, TOP, 0.02, color);
    f.box(-0.05, L + 0.05, 4.78, 4.92, 0.22, LINE); f.box(0, L, 4.92, 5.82, 0.08, CREAM); f.box(-0.05, L + 0.05, 5.8, 5.98, 0.17, LINE);
    f.box(0, L, 7.12, 7.27, 0.06, CREAM); f.box(-0.03, L + 0.03, 9.08, 9.2, 0.14, LINE); f.box(-0.05, L + 0.05, 9.2, 9.36, 0.18, CREAM); f.box(0, L, 10.14, 10.28, 0.06, CREAM);
    if (cornice) { f.box(-0.04, L + 0.04, 11.0, 11.2, 0.12, LINE); f.box(-0.1, L + 0.1, 11.2, 11.48, 0.26, CREAM); f.box(-0.16, L + 0.16, 11.48, 11.68, 0.42, CREAM); f.box(-0.17, L + 0.17, 11.66, 11.76, 0.44, "#4f5458"); }
    for (const u of us) {
      const wall_up = blind.includes(u);
      for (const [z0, z1, w, st] of [[low, 7.85, 0.92, 0.22], [9.38, 10.58, 0.88, 0.17]]) {
        if (wall_up) { f.box(u - w / 2, u + w / 2, z0, z1, 0.05, "#dccfae"); for (const s of [-1, 1]) f.box(u + (s * (w + st)) / 2 - st / 2, u + (s * (w + st)) / 2 + st / 2, z0, z1, 0.13, CREAM); f.box(u - w / 2 - st, u + w / 2 + st, z1, z1 + 0.2, 0.13, CREAM); }
        else f.win(u, w, z0, z1, { cols: z0 > 9 ? 1 : 2, bar: z0 > 9 ? 0 : 0.3, d: 0.045, sur: CREAM, st, sd: 0.13, top: 0.2, shut: z0 < 9 && shut.includes(u) ? 0.6 : 0, shutter: "#d9d2bd" });
        for (const s of [-1, 1]) f.box(u + s * (w / 2 + st) - 0.1, u + s * (w / 2 + st) + 0.1, z0 > 9 ? 10.1 : 7.08, z0 > 9 ? 10.32 : 7.31, 0.15, CREAM);
      }
      f.box(u - 0.66, u + 0.66, 8.02, 8.36, 0.14, CREAM); f.box(u - 0.5, u + 0.5, 8.12, 8.28, 0.155, LINE); pediment(f, u, 8.36); f.box(u - 0.1, u + 0.1, 10.62, 10.92, 0.18, CREAM);
    }
  };
  /** The plastered ground floor, with joints like large blocks. */
  const ground = (f, u0 = 0, u1 = f.long) => { f.box(u0, u1, 0, 4.8, 0.05, OCHRE); f.box(u0, u1, 0, 0.55, 0.1, PLINTH); f.box(u0, u1, 1.36, 1.48, 0.13, "#c4a777"); for (let z = 1.86; z < 4.2; z += 0.4) f.box(u0, u1, z, z + 0.05, 0.058, GROOVE); for (let u = u0 + 0.25; u + 1.3 < u1; u += 1.75) f.box(u, u + 1.35, 0.72, 1.2, 0.07, "#cfb381"); };
  const window = (f, u) => { f.box(u - 0.62, u + 0.62, 1.48, 3.62, 0.062, OCHRE); f.win(u, 0.92, 1.5, 3.45, { bar: 0.3, d: 0.066 }); for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) f.bar(u + k, 3.55, u + k * 1.6, 4.25, 0.05, 0.07, GROOVE, { step: 0.4 }); };
  const panel = (f, u) => { f.box(u - 0.5, u + 0.5, 1.5, 3.55, 0.1, "#eceeec"); f.box(u - 0.4, u + 0.4, 1.62, 3.42, 0.115, "#dfe3e1"); f.box(u - 0.25, u + 0.25, 2.85, 3.2, 0.125, "#6f9f5e"); };
  const sign = (f, u) => { f.letters("A", u - 0.35, 3.95, 0.8, "#b3262c", { d: 0.42, back: 0.26, wide: 0.9, thick: 0.14 }); f.box(u - 0.05, u + 0.05, 4.1, 4.2, 0.4, "#6d7174"); };

  const Ra = [5.05, 1.5, 14.75], Rb = [7.2, 7.8, 14.95], Re = [18.45, 0.1, 14.5], V = [10.3, 5.35, 11.9], X = [6.35, 5.3, 14.87], out = [];
  // The corner house
  {
    const b = start(), { add, facet, chimney, pane, wall } = b;
    add([A, C, S, [14.75, 5.4], [10.6, 5.4], [6.3, 5.2], P], 0, TOP, BRICK);
    const up = facet([[...A, 11.7], [...Ra], [...X], [...P, 11.7]], TOP - 0.1, BRICK, SLATE); facet([[...A, 11.7], [...C, 11.7], [...Ra]], TOP - 0.1, BRICK, SLATE);
    facet([[...C, 11.7], [...S, 11.75], Re, Ra], TOP - 0.1, BRICK, SLATE); facet([Ra, Re, [14.6, 5.4, 11.9], V], TOP - 0.1, BRICK, SLATE); facet([Ra, V, X], TOP - 0.1, BRICK, SLATE);
    chimney(3.1, 2.6, 0.65, 0.65, 12.5, 15.6, "#8b4b3d"); chimney(15.0, 1.2, 0.6, 0.6, 13.6, 15.1, "#7d6c66"); pane(4.2, 5.0, -1.0, -0.4, ([x, y]) => 11.7 + ((y + 2.15 + x * 0.085) * 2.95) / 4.0); void up;
    const w = wall(P, A), e = wall(A, C), s = wall(C, S), o = -SPLIT;
    floors(w, [9.5, 13.0].map((u) => u + o), { blind: [13 + o], shut: [9.5 + o] }); ground(w); panel(w, 9.5 + o); panel(w, 13.05 + o); w.box(0, 0.14, 4.85, TOP - 0.6, 0.07, CREAM); w.pipe(w.long - 0.12, 0.4, 11.5);
    floors(e, [e.long / 2], { shut: [e.long / 2] }); ground(e); { const m = e.long / 2; e.box(m - 0.62, m + 0.62, 0, 3.95, 0.07, "#3a3f43"); e.box(m - 0.55, m + 0.55, 2.95, 3.9, 0.12, "#e9ecea"); e.box(m - 0.2, m + 0.2, 3.4, 3.8, 0.135, "#6f9f5e"); for (const k of [-0.27, 0.27]) e.box(m + k - 0.24, m + k + 0.24, 0.15, 2.85, 0.095, "#46515b", { windows: "glass" }); }
    const us = [1.5, 3.75, 5.3, 7.5, 9.95, 13.1];
    floors(s, us, { shut: us.slice(0, 4) }); ground(s, 0, 9.05); s.box(9.05, s.long, 0, 4.8, 0.05, OCHRE);
    for (const [u0, u1] of [[1.5, 3.1], [3.45, 5.15], [5.5, 7.35]]) { s.box(u0, u1, 0.75, 3.75, 0.135, "#eef0ee"); s.box(u0 + 0.12, u1 - 0.12, 0.88, 2.75, 0.155, "#46515b", { windows: "glass" }); s.box(u0 + 0.35, u1 - 0.35, 3.05, 3.4, 0.15, "#5d8f7a"); }
    s.box(9.15, 12.8, 0, 3.4, 0.055, "#8f7a57"); s.box(9.15, 12.8, 0, 0.55, 0.07, "#6b5b49"); s.win(11.0, 1.1, 1.35, 3.05, { cols: 1, d: 0.07, frame: "#2f3335" }); s.door(9.75, 1.0, 0.5, 2.9, "#4c4038", { pane: "#46515b", d: 0.07 }); s.box(9.15, 10.4, 0, 0.45, 0.5, "#8d8880"); s.shop(13.1, 14.35, 0.25, 3.2, { frame: "#2c2f31", d: 0.07 });
    sign(s, 9.2); s.box(3.35, 4.3, 3.85, 4.75, 0.5, "#e9ecea", { back: 0.3 }); for (const z of [4, 4.55]) s.box(3.8, 3.85, z, z + 0.05, 0.32, "#8d9396");
    const n = wall([14.75, 5.4], [10.6, 5.4]); n.box(0, n.long, 11.45, 11.6, 0.05, "#8d8f90");
    out.push({ id: "w346630599", name: "Meyers Apotheke", shapeSources: sources(346630599, "Bahnhofstraße 9, 1, Oelde, Landkreis Warendorf.jpg"), notes: `${HEIGHTS} The walls follow a photo. They stand up to two meters farther out than the outline in OpenStreetMap, because the mesh shows them there.`, sections: b.out });
  }
  // Its half on the square, under red tiles
  {
    const b = start(), { add, facet, pane, wall } = b;
    add([N, P, [6.3, 5.2], [10.6, 5.4], Q], 0, TOP, "#a08a7c");
    facet([[...N, 11.7], [...P, 11.7], X, Rb], TOP - 0.1, BRICK, RED); facet([X, V, [...Q, 11.8], Rb], TOP - 0.1, BRICK, "#7e4f45"); facet([[...N, 11.7], [...Q, 11.8], Rb], TOP - 0.1, BRICK, "#7e4f45");
    void pane;
    const w = wall(N, P); floors(w, [1.85, 4.8, 7.4]); ground(w); window(w, 1.95); window(w, 4.85); w.box(6.85, 7.95, 0, 3.6, 0.07, "#6f5b41"); w.door(7.4, 0.95, 0.35, 3.1, "#54453a", { over: 0.6, d: 0.075 }); sign(w, 7.9);
    const n = wall(Q, N); n.box(-0.1, n.long + 0.1, 11.45, 11.75, 0.2, "#4f5458"); for (const u of [1.5, 3.6]) for (const z of [1.6, 6.2, 9.2]) n.win(u, 0.95, z, z + 1.5, { bar: 0.3 });
    out.push({ id: "w346630589", name: "Bernhard-Raestrup-Platz 2", shapeSources: sources(346630589, "Bahnhofstraße 9, 1, Oelde, Landkreis Warendorf.jpg"), notes: `${HEIGHTS} The side on the square follows a photo, and the back is estimated. The walls stand farther out than the outline in OpenStreetMap, because the mesh shows them there.`, sections: b.out });
  }
  // The gabled house beside it
  {
    const b = start(), { add, facet, block, chimney, wall } = b, WHITE = "#e9e7df", RIDGE0 = [18.2, -3.4, 14.45], RIDGE1 = [19.15, 8.95, 14.45];
    add([S, E, F, [19.3, 8.9], K, [14.75, 5.4]], 0, TOP, "#8f6f62"); add([[10.7, 5.4], [14.75, 5.4], K, Q], 0, 11.5, "#8f6f62", { roofColor: "#5d6165" });
    facet([[...S, 11.7], RIDGE0, RIDGE1, [...K, 11.7]], TOP - 0.1, BRICK, "#7b706a"); facet([[...E, 11.8], RIDGE0, RIDGE1, [...F, 11.8]], TOP - 0.1, BRICK, "#4b5158");
    chimney(17.7, 6.35, 0.8, 0.8, 13, 15.2, "#8b4b3d"); block(12.0, 12.6, 7.3, 7.9, 11.4, 11.8, "#c9cdce");
    const f = wall(S, E), L = f.long, m = L / 2, us = [1.3, 2.95, 5.2];
    floors(f, us, { cornice: false, color: "#8a4539", low: 5.98 });
    for (const [u0, u1] of [[0, 0.42], [L - 0.42, L]]) { f.box(u0, u1, 4.92, 11.3, 0.15, WHITE); for (let z = 5.3; z < 11; z += 0.55) f.box(u0, u1, z, z + 0.04, 0.158, "#cfcbbf"); }
    f.box(-0.05, L + 0.05, 11.05, 11.25, 0.18, LINE); f.box(-0.15, L + 0.15, 11.25, 11.6, 0.34, CREAM);
    // The gable: white all over, with a stepped field of brick inside
    f.shape([[-0.1, 12.05], [0.3, 12.05], [m - 0.75, 14.45], [m - 0.7, 14.85], [m + 0.7, 14.85], [m + 0.75, 14.45], [L - 0.3, 12.05], [L + 0.1, 12.05]], 11.5, 0.12, WHITE, { back: -0.25 });
    for (let i = 0; i < 9; i++) { const z = 12.0 + i * 0.25, half = (14.45 - z) * 1.05 - 0.42 - (i % 2) * 0.13; f.box(m - half, m + half, z, z + 0.26, 0.14, "#8a4539"); }
    f.box(0.35, L - 0.35, 11.85, 12.02, 0.17, WHITE); for (const k of [-0.52, 0.52]) { f.arch(m + k, 0.92, 12.02, 12.75, 13.2, 0.17, WHITE, { n: 6 }); f.arch(m + k, 0.6, 12.02, 12.7, 13.0, 0.185, "#d8d3c3", { n: 6 }); } f.box(m - 0.78, m + 0.78, 14.8, 14.95, 0.24, "#b9bbb8", { back: -0.32 });
    f.box(0, L, 0, 4.8, 0.05, "#cdb48a"); f.box(0, L, 0, 0.3, 0.08, PLINTH);
    f.shop(0.15, 2.3, 0.3, 3.2, { n: 1, frame: "#2c2f31", d: 0.07 }); f.box(2.4, 3.7, 0, 3.2, 0.06, "#2a2c2e"); f.door(3.05, 0.95, 0.15, 2.7, "#34383a", { pane: "#46515b", d: 0.07 }); f.shop(3.85, L - 0.2, 0.3, 3.2, { n: 2, frame: "#2c2f31", d: 0.07 }); f.awning(-0.1, L - 0.1, 4.05, 1.5, "#e8e6dd", { drop: 0.55, front: 0.16 });
    const g = wall([14.75, 9.78], [10.7, 10.62]), h = wall(F, [19.3, 8.9]); for (const u of [1.1, 2.9]) for (const z of [1.6, 5.2, 8.6]) g.win(u, 0.95, z, z + 1.5, { bar: 0.3 }); for (const z of [1.6, 5.2, 8.6]) h.win(1.7, 0.95, z, z + 1.5, { bar: 0.3 });
    out.push({ id: "w346630518", name: "Bahnhofstraße 9", shapeSources: sources(346630518, "Bahnhofstraße 9, 1, Oelde, Landkreis Warendorf.jpg", "Bahnhofstraße, Oelde.JPG"), notes: `${HEIGHTS} The front follows a photo, and the back is estimated. The front stands farther out than the outline in OpenStreetMap, because the mesh shows it there.`, sections: b.out });
  }
  return out;
}
