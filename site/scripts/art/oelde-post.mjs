// The Alte Post in Oelde: a long house in yellow plaster with white pilasters, one gable on Bahnhofstraße and the long front on Poststraße.
import { building } from "./oelde-tools.mjs";

const { abs, max, sqrt } = Math;
const YELLOW = "#efd98a", WHITE = "#e9e8e3", SHADE = "#c9c9c3", LINE = "#b4b4ae", GROOVE = "#c6c6c0", PLINTH = "#a3a49d", TILE = "#6b605b", SLATE = "#565c60", SASH = "#f4f4f1", PANE = "#4a555f", BRICK = "#8a4a3c", ZINC = "#6e7274";

export function alte_post() {
  // x runs from the west gable to Bahnhofstraße, y from the yard to Poststraße.
  const b = building(440920.445, 5742262.433, 7.2), { block, plane, add, ring, wall } = b;
  const W = -18.16, E = 14.1, S = -3.07, N = 9.18, MID = (S + N) / 2, HALF = N - MID, RIDGE = 14.4, FALL = 0.79, up = ([, y]) => RIDGE - abs(y - MID) * FALL, EAVES = up([0, N]);

  // Walls, and a roof that reaches half a meter past them
  block(W, E, S, N, 0, EAVES, YELLOW);
  const EDGE = HALF + 0.5, FOOT = RIDGE - EDGE * FALL;
  add([[W, MID - EDGE], [E, MID - EDGE], [E, MID + EDGE], [W, MID + EDGE]], FOOT - 0.02, RIDGE, YELLOW, { roof: "gable", rise: RIDGE - FOOT, roofColor: TILE });

  /** Panes in a white frame, two high ones and two small ones over a crossbar. */
  const sash = (f, u, w, z0, z1, d = 0.03) => {
    f.box(u - w / 2, u + w / 2, z0, z1, d, SASH);
    const bar = z1 - (z1 - z0) * 0.32, p = 0.07;
    for (const s of [-1, 1]) for (const [a, c] of [[z0 + 0.1, bar - 0.04], [bar + 0.04, z1 - p]]) f.box(u + (s < 0 ? -w / 2 + p : 0.035), u + (s < 0 ? -0.035 : w / 2 - p), a, c, d + 0.025, PANE, { windows: "glass" });
  };
  /** The white surround, which stands out so the window sits deeper. */
  const surround = (f, u, w, z0, z1, t = 0.17, d = 0.1) => { for (const s of [-1, 1]) f.box(u + s * (w / 2 + t / 2) - t / 2, u + s * (w / 2 + t / 2) + t / 2, z0, z1 + t, d, WHITE); f.box(u - w / 2, u + w / 2, z1, z1 + t, d, WHITE); };
  const low = (f, u, w = 1) => { sash(f, u, w, 1.5, 3.95); surround(f, u, w, 1.42, 3.95); f.box(u - w / 2 - 0.27, u + w / 2 + 0.27, 1.27, 1.42, 0.18, LINE); f.box(u - w / 2 - 0.17, u + w / 2 + 0.17, 4.12, 4.4, 0.08, WHITE); f.box(u - w / 2 - 0.27, u + w / 2 + 0.27, 4.4, 4.46, 0.18, SHADE); f.box(u - w / 2 - 0.32, u + w / 2 + 0.32, 4.46, 4.53, 0.24, LINE); };
  const high = (f, u, w = 1) => { sash(f, u, w, 5.86, 8.1); surround(f, u, w, 5.8, 8.1); f.triangle(u - w / 2 - 0.25, u + w / 2 + 0.25, 8.27, 8.74, 0.15, SHADE); f.triangle(u - w / 2 - 0.12, u + w / 2 + 0.12, 8.31, 8.65, 0.17, WHITE); };
  /** A flat column on the wall. The upper ones have grooves. */
  const column = (f, u0, u1, floor, grooves = floor) => {
    const [z0, z1] = floor ? [5.78, 8.72] : [0.95, 4.95];
    f.box(u0, u1, z0, z1, 0.11, WHITE); f.box(u0 - 0.05, u1 + 0.05, z1 - 0.2, z1 - 0.13, 0.15, LINE); f.box(u0 - 0.07, u1 + 0.07, z1 - 0.06, z1 + 0.02, 0.18, SHADE);
    if (!floor) f.box(u0 - 0.04, u1 + 0.04, 0, 0.98, 0.17, PLINTH);
    else f.box(u0 - 0.03, u1 + 0.03, z0, z0 + 0.12, 0.14, WHITE);
    if (grooves) { const n = Math.round((u1 - u0 - 0.1) / 0.105), gap = (u1 - u0 - 0.1) / n; for (let i = 0; i < n; i++) f.box(u0 + 0.05 + gap * (i + 0.3), u0 + 0.05 + gap * (i + 0.7), z0 + 0.22, z1 - 0.28, 0.125, GROOVE); }
  };
  /** The foot of the wall, the band between the floors, and the cornice under the roof. */
  const bands = (f, cornice = true) => {
    f.box(0, f.long, 0, 0.95, 0.1, PLINTH);
    f.box(-0.13, f.long + 0.13, 4.97, 5.06, 0.19, SHADE); f.box(-0.12, f.long + 0.12, 5.06, 5.62, 0.13, WHITE); f.box(-0.2, f.long + 0.2, 5.62, 5.7, 0.2, SHADE); f.box(-0.26, f.long + 0.26, 5.7, 5.78, 0.27, LINE);
    if (cornice) { f.box(-0.12, f.long + 0.12, 8.74, 9.12, 0.13, WHITE); f.box(-0.24, f.long + 0.24, 9.0, 9.1, 0.25, SHADE); f.box(-0.3, f.long + 0.3, 9.1, FOOT + 0.14, 0.36, WHITE); f.box(-0.12, f.long + 0.12, FOOT - 0.04, FOOT + 0.07, 0.62, ZINC, { back: 0.45 }); }
  };
  const pipe = (f, u) => add(ring(...f.at(u, 0.24), 0.07, 6), 0, 9.1, ZINC);

  // The long front on Poststraße: eleven windows to a floor, with the door in the seventh place
  const STEP = 2.757, FIRST = 1.96, along = Array.from({ length: 11 }, (_, i) => FIRST + i * STEP);
  {
    const f = wall([E, N], [W, N]);
    bands(f);
    for (const [i, u] of along.entries()) {
      if (i !== 6) low(f, u);
      high(f, u);
      if (i) { column(f, u - STEP / 2 - 0.31, u - STEP / 2 + 0.31, 0); column(f, u - STEP / 2 - 0.25, u - STEP / 2 + 0.25, 1); }
    }
    for (const [u0, u1] of [[0, 1.05], [f.long - 1.5, f.long]]) { column(f, u0, u1, 0); column(f, u0, u1, 1); }
    const u = along[6];
    surround(f, u, 1.15, 0, 3.95); f.box(u - 0.575, u + 0.575, 0.45, 3.95, 0.03, SASH); f.box(u - 0.5, u + 0.5, 3.2, 3.86, 0.055, PANE, { windows: "glass" }); f.box(u - 0.03, u + 0.03, 3.15, 3.9, 0.07, SASH);
    for (const s of [-1, 1]) { f.box(u + s * 0.27 - 0.2, u + s * 0.27 + 0.2, 1.55, 2.95, 0.055, PANE, { windows: "glass" }); f.box(u + s * 0.27 - 0.2, u + s * 0.27 + 0.2, 0.65, 1.4, 0.05, SHADE); for (const z of [2.0, 2.47]) f.box(u + s * 0.27 - 0.2, u + s * 0.27 + 0.2, z, z + 0.04, 0.07, SASH); f.box(u + s * 0.27 - 0.02, u + s * 0.27 + 0.02, 1.55, 2.95, 0.07, SASH); }
    f.box(u - 0.72, u + 0.72, 4.12, 4.4, 0.08, WHITE); f.box(u - 0.85, u + 0.85, 4.4, 4.53, 0.22, LINE);
    f.box(u - 1.1, u + 1.1, 0, 0.16, 1.05, PLINTH); f.box(u - 0.95, u + 0.95, 0, 0.32, 0.72, PLINTH); f.box(u - 0.85, u + 0.85, 0, 0.47, 0.4, PLINTH);
    pipe(f, 1.2); pipe(f, along[6] + 1.75); pipe(f, f.long - 0.3);
  }
  // The gable on Bahnhofstraße, with a white bay in the middle
  {
    const f = wall([E, S], [E, N]), m = f.long / 2;
    bands(f, false);
    for (const [u0, u1] of [[0, 1.72], [f.long - 1.72, f.long]]) { column(f, u0, u1, 0); column(f, u0, u1, 1, false); f.box(u0 - 0.05, u1 + 0.05, 8.74, 8.9, 0.16, WHITE); f.box(u0 - 0.1, u1 + 0.1, 8.9, 9.0, 0.22, LINE); }
    for (const [i, u] of [[0, 0.38], [1, f.long - 0.38 - 0]]) for (let k = 0; k < 4; k++) f.box(u + (i ? 0.02 : -0.32) + k * 0.09, u + (i ? 0.06 : -0.28) + k * 0.09, 6.0, 8.44, 0.125, GROOVE);
    for (const s of [-1, 1]) { low(f, m + s * 3.32); high(f, m + s * 3.32); column(f, m + s * 1.5 - 0.55, m + s * 1.5 + 0.55, 0); }
    low(f, m);
    // The bay on the upper floor
    f.box(m - 2.05, m + 2.05, 5.78, 8.62, 0.11, WHITE); f.box(m - 2.1, m + 2.1, 8.62, 8.74, 0.18, SHADE); f.box(m - 2.18, m + 2.18, 8.74, 8.84, 0.25, LINE);
    for (const s of [-1, 1]) for (const x of [0.92, 1.8]) f.box(m + s * x - 0.015, m + s * x + 0.015, 6.05, 8.4, 0.122, LINE);
    sash(f, m, 1, 5.86, 8.0, 0.125); surround(f, m, 1, 5.8, 8.0, 0.15, 0.19); f.box(m - 0.68, m + 0.68, 8.15, 8.35, 0.17, WHITE); f.box(m - 0.76, m + 0.76, 8.35, 8.44, 0.25, LINE);
    // The gable: the edge of the tiles, a white strip and the yellow wall inside it
    const L = f.long;
    f.triangle(-0.5, L + 0.5, FOOT - 0.02, RIDGE + 0.05, 0.03, TILE); f.triangle(-0.36, L + 0.36, FOOT - 0.02, RIDGE - 0.12, 0.05, WHITE, { back: 0 }); f.triangle(0.26, L - 0.26, FOOT - 0.02, RIDGE - 0.62, 0.07, YELLOW, { back: 0 });
    for (const [u0, u1] of [[-0.42, 0.62], [L - 0.62, L + 0.42]]) { f.box(u0, u1, FOOT - 0.12, FOOT + 0.02, 0.3, SHADE); f.box(u0, u1, FOOT + 0.02, FOOT + 0.18, 0.4, WHITE); }
    const D = 0.08;
    for (const s of [-1, 1]) { sash(f, m + s * 0.55, 0.82, 9.12, 11.1, D); surround(f, m + s * 0.55, 0.82, 9.05, 11.1, 0.12, D + 0.07); for (const z of [9.3, 9.5]) f.box(m + s * 0.55 - 0.42, m + s * 0.55 + 0.42, z, z + 0.035, D + 0.09, LINE); }
    f.box(m - 1.25, m + 1.25, 8.92, 9.05, D + 0.12, LINE); f.box(m - 1.22, m + 1.22, 11.42, 11.55, D + 0.1, LINE);
    for (const s of [-1, 1]) { const u = m + s * 3.05; sash(f, u, 0.56, 9.45, 10.7, D); surround(f, u, 0.56, 9.38, 10.7, 0.12, D + 0.07); f.box(u - 0.46, u + 0.46, 9.25, 9.38, D + 0.12, LINE); }
    for (const [r, d, color] of [[0.4, D, LINE], [0.32, D + 0.02, WHITE]]) { f.under(m - r, m + r, 12.55, (x) => 12.55 + sqrt(max(0, r * r - (x - m) ** 2)), 8, d, color); for (let i = 0; i < 8; i++) { const x = -r + ((i + 0.5) * r) / 4; f.box(m + x - r / 8, m + x + r / 8, 12.55 - sqrt(r * r - x * x), 12.55, d, color); } }
    // The name on the band
    const LETTERS = { A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.35, 0.8, 0.35]], l: [[0.5, 0, 0.5, 1]], t: [[0.5, 0, 0.5, 0.95], [0.15, 0.65, 0.85, 0.65]], e: [[0.1, 0.35, 0.9, 0.35], [0.1, 0.05, 0.1, 0.65], [0.1, 0.65, 0.9, 0.65], [0.9, 0.35, 0.9, 0.65], [0.1, 0.05, 0.9, 0.05]], P: [[0.1, 0, 0.1, 1], [0.1, 0.95, 0.85, 0.95], [0.85, 0.5, 0.85, 1], [0.1, 0.5, 0.85, 0.5]], o: [[0.1, 0.05, 0.9, 0.05], [0.1, 0.65, 0.9, 0.65], [0.1, 0, 0.1, 0.65], [0.9, 0, 0.9, 0.65]], s: [[0.1, 0.05, 0.9, 0.05], [0.1, 0.35, 0.9, 0.35], [0.1, 0.65, 0.9, 0.65], [0.1, 0.35, 0.1, 0.65], [0.9, 0.05, 0.9, 0.35]] };
    let u = m - 0.92;
    for (const c of "Alte Post") { for (const [x0, y0, x1, y1] of LETTERS[c] ?? []) f.bar(u + x0 * 0.17, 5.18 + y0 * 0.32, u + x1 * 0.17, 5.18 + y1 * 0.32, 0.045, 0.16, "#9b9b95", { step: 0.16 }); u += c === "l" ? 0.17 : c === " " ? 0.16 : 0.225; }
  }
  // The yard side and the west gable, kept plain
  {
    const f = wall([W, S], [E, S]);
    bands(f);
    for (const [i, x] of along.entries()) { const u = f.long - x; if (E - x > 3.4) { if (i !== 4 && i !== 5) low(f, u); } high(f, u); }
    column(f, 0, 1.1, 0); column(f, 0, 1.1, 1); pipe(f, 1.25);
    const door = 0.55 - W; surround(f, door, 1.9, 0, 3.3); f.box(door - 0.95, door + 0.95, 0.2, 3.3, 0.03, SASH); for (const k of [-0.62, 0, 0.62]) f.box(door + k - 0.26, door + k + 0.26, 0.45, 2.45, 0.055, PANE, { windows: "glass" }); f.box(door - 0.86, door + 0.86, 2.6, 3.2, 0.055, PANE, { windows: "glass" }); f.box(door - 1.4, door + 1.4, 0, 0.2, 1.4, PLINTH);
    const g = wall([W, N], [W, S]), m = g.long / 2;
    bands(g, false);
    for (const [u0, u1] of [[0, 1.1], [g.long - 1.1, g.long]]) { column(g, u0, u1, 0); column(g, u0, u1, 1, false); }
    for (const k of [-3.32, 0, 3.32]) { low(g, m + k); high(g, m + k); }
    g.triangle(-0.5, g.long + 0.5, FOOT - 0.02, RIDGE + 0.05, 0.03, TILE); g.triangle(-0.36, g.long + 0.36, FOOT - 0.02, RIDGE - 0.12, 0.05, WHITE, { back: 0 }); g.triangle(0.26, g.long - 0.26, FOOT - 0.02, RIDGE - 0.62, 0.07, YELLOW, { back: 0 });
    for (const s of [-0.62, 0.62]) { sash(g, m + s, 0.9, 9.6, 11.1, 0.08); surround(g, m + s, 0.9, 9.53, 11.1, 0.12, 0.14); }
  }

  // Four roof windows on each side, under long roofs of their own, with slate on their cheeks
  for (const s of [-1, 1]) for (const x of [-13.25, -5.1, -2.3, 6]) {
    const w = 0.82, front = MID + s * (HALF - 0.55), foot = up([0, front]), high = foot + 1.62, back = MID + s * 2.1, tail = up([0, back]) + 0.04;
    const f = s > 0 ? wall([x + w, front], [x - w, front]) : wall([x - w, front], [x + w, front]), roof = ([, y]) => high + ((tail - high) * abs(y - front)) / abs(back - front);
    const [y0, y1] = [front, back];
    plane([[x - w, y0], [x + w, y0], [x + w, y1], [x - w, y1]], foot - 0.4, roof, SLATE, TILE);
    plane([[x - w - 0.14, y0 + s * 0.2], [x + w + 0.14, y0 + s * 0.2], [x + w + 0.14, y1], [x - w - 0.14, y1]], high - 0.16, ([, y]) => roof([0, y]) + 0.1, WHITE, TILE);
    f.box(0, 2 * w, foot + 0.02, high - 0.08, 0.05, SASH); f.box(0.16, 2 * w - 0.16, foot + 0.2, high - 0.22, 0.07, SHADE);
    for (const k of [0.2, w + 0.04]) for (const [a, c] of [[foot + 0.25, foot + 0.88], [foot + 0.95, high - 0.27]]) f.box(k, k + w - 0.24, a, c, 0.09, PANE, { windows: "glass" });
  }
  // Chimneys
  for (const [x, y, w, d, top, color] of [[1.9, 4.05, 0.6, 0.6, 15.45, BRICK], [-3.3, 4.05, 0.6, 0.6, 15.45, BRICK], [-8, 2.2, 1.45, 1.6, 14.9, "#7d6f66"]]) { block(x - w / 2, x + w / 2, y - d / 2, y + d / 2, 12.6, top, color); block(x - w / 2 - 0.06, x + w / 2 + 0.06, y - d / 2 - 0.06, y + d / 2 + 0.06, top - 0.22, top - 0.08, "#6b3c32"); }

  // The low wing on Bahnhofstraße, and the round glass roof over the yard door
  block(3.9, E, -6.25, S, 0, 4.75, YELLOW, { roofColor: "#5d5f60" });
  for (const f of [wall([3.9, -6.25], [E, -6.25]), wall([E, -6.25], [E, S - 0.1]), wall([3.9, S - 0.1], [3.9, -6.25])]) { f.box(0, f.long, 0, 0.6, 0.06, PLINTH); f.box(-0.06, f.long + 0.06, 4.35, 4.85, 0.1, WHITE); f.box(-0.12, f.long + 0.12, 4.85, 4.95, 0.16, ZINC); const n = Math.round(f.long / 2.6); for (let i = 0; i < n; i++) { const u = (f.long * (i + 0.5)) / n; sash(f, u, 1.2, 1.4, 3.4); surround(f, u, 1.2, 1.32, 3.4, 0.12, 0.07); } }
  add(ring(0.55, -5.75, 1.95, 16), 3.45, 3.95, "#cfd8d8", { roof: "pointed", rise: 0.42, roofColor: "#b9cbcf" });
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.5; add(ring(0.55 + 1.75 * Math.cos(a), -5.75 + 1.75 * Math.sin(a), 0.09, 6), 0, 3.5, "#d8dad8"); }

  const commons = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name)}`;
  return {
    id: "w257514880", name: "Alte Post",
    shapeSources: [commons("Bahnhofstraße_27,_1,_Oelde,_Landkreis_Warendorf.jpg"), commons("Poststraße-Bahnhofstraße,_Oelde.JPG"), "https://www.openstreetmap.org/way/257514880", "https://www.wcs.nrw.de/geobasis/wcs_nw_ndom?SERVICE=WCS&REQUEST=GetCapabilities"],
    notes: "No published height was found, so none is given as a fact. The roof, its windows and the chimneys are measured in the state's 0.5 m surface model and photo from the air (Geobasis NRW). The fronts on Poststraße and Bahnhofstraße follow the photos. The yard side, the west gable and the low wing can't be seen in any free photo, so their windows are estimated.",
    sections: b.out,
  };
}
