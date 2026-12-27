// The Thomas-Morus-Gymnasium, Zur Dicken Linde: the square house around its court, the new white house, the hall between them, the science block and the house in the south.
// Heights count from 90 m above the sea. The yard lies about 0.8 m under that, and the lower court of the new house 4.4 m.
import { GLASS, site, WHITE } from "./oelde-schule-kit.mjs";

const { min } = Math;
export const THOMAS = site(441466.314, 5741726.477, -16.3, 90);
const PHOTOS = ["https://www.tmg-oelde.de/"], NOTE = "The school's pages show only rooms inside, so the walls follow the state's 3D mesh and aerial photos.";
const PLASTER = "#d3d3cb", EAVES = "#6a6e70", SHEET = "#777b7e", FRAME = "#e6e7e3", PALE = "#e4e4df", BRIGHT = "#eceeec", DARK = "#4b5155", GREENISH = "#9aa9a0", PEBBLES = "#96897a";
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Strips of windows over a pale band, as [from, to] along the wall. */
const strips = (f, spans, floors, high = 1.15, band = 0.85) => { for (const [a, b] of spans) for (const z of floors) { f.shop(a, b, z, z + high, { n: Math.max(1, Math.round((b - a) / 1.15)), frame: FRAME, d: 0.04, t: 0.08 }); f.panel(a, b, z - band, z - 0.03, PALE, 0.05); } };

/** The square house. Its roof rises from both sides to a ridge that runs around near the outer edge. */
export function thomas_morus_gymnasium() {
  const s = THOMAS.draw(), { wall, plane } = s, o = box(-1, -2.9, 36.5, 48.1), i = box(11.1, 11, 23.8, 34);
  for (const r of [box(-1, -2.9, 11.1, 48.1), box(23.8, -2.9, 36.5, 48.1), box(11.1, -2.9, 23.8, 11), box(11.1, 34, 23.8, 48.1)]) s.add(r, -1.4, 6.2, PLASTER, { roofColor: SHEET });
  s.add(box(-0.98, -2.88, 5, 48.08), 6, 7.6, PLASTER); s.add(box(30.6, -2.88, 36.48, 48.08), 6, 7.6, PLASTER); s.add(box(5, -2.88, 30.6, 4), 6, 7.6, PLASTER); s.add(box(5, 41, 30.6, 48.08), 6, 7.6, PLASTER);
  // Four sides, each with a short slope outward and a long one toward the court.
  const O = box(-1.35, -3.25, 36.85, 48.45), R = box(2.9, 1, 32.6, 44.1), I = i, zo = 7.98, zr = 8.8, zi = 6.35;
  const flat = (a, b, za, zb, axis, base, c) => { const p = a[0][axis], q = b[0][axis]; plane([a[0], a[1], b[1], b[0]], base, (v) => za + ((v[axis] - p) / (q - p)) * (zb - za), c, SHEET); };
  for (const [j, k, axis] of [[0, 1, 1], [1, 2, 0], [2, 3, 1], [3, 0, 0]]) { flat([O[j], O[k]], [R[j], R[k]], zo, zr, axis, 7.05, EAVES); flat([R[j], R[k]], [I[j], I[k]], zr, zi, axis, 6.05, EAVES); }
  for (let j = 0; j < 4; j++) { const [a, b] = [O[j], I[j]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = 14; for (let k = 4; k < n; k++) { const at = (q) => [a[0] + t[0] * L * q, a[1] + t[1] * L * q], [p, q] = [at(k / n), at((k + 1) / n)], h = 8.86 - ((k + 0.5) / n - 0.31) * 3.4; if (h > 6.4) s.add([[p[0] - t[1] * 0.1, p[1] + t[0] * 0.1], [p[0] + t[1] * 0.1, p[1] - t[0] * 0.1], [q[0] + t[1] * 0.1, q[1] - t[0] * 0.1], [q[0] - t[1] * 0.1, q[1] + t[0] * 0.1]], h - 0.35, min(h + 0.05, 8.86), "#a9adae"); } }
  s.block(24.8, 25.8, 0, 2.3, 8.3, 9.2, "#9b9fa1");
  const [S, E, N, W] = o.map((p, k) => wall(p, o[(k + 1) % 4]));
  strips(W, [[1.5, 9], [9.4, 17.9], [19.8, 25.4], [26.8, 33.2], [33.9, 42], [43, 50.4]], [5]); strips(W, [[1.9, 8.8], [9.3, 17.8], [20, 25.4], [28, 33.2], [33.9, 42]], [1.75]);
  W.door(18.8, 1.1, -0.8, 2.75, DARK, { pane: GLASS, d: 0.06 }); for (let k = 0; k < 3; k++) W.door(43.6 + k * 2, 1.86, -0.75, 2.9, "#2f5597", { pane: "#5b7fb0", leaves: 2, d: 0.06, over: 0.8 }); W.canopy(42.4, 48.8, 3.35, 0.9, "#dfe3e6"); W.win(49.8, 1.1, 0.4, 2.8, { cols: 1, d: 0.04 });
  strips(E, [[0.6, 9.9], [11, 17], [17.8, 25.2], [26.2, 29.2], [29.8, 49.6]], [4.95]); strips(E, [[0.8, 4], [4.4, 9.4], [18.4, 24.6], [30.2, 33.2], [35, 37.4], [39.2, 41.6], [42.6, 49.4]], [0.95]); for (const u of [34, 38.2, 11.6]) E.door(u, 1.2, -0.8, 1.9, DARK, { pane: GLASS, d: 0.05 });
  strips(S, [[7.7, 10.9], [11.7, 18.7], [19.4, 26]], [5.05]); strips(N, [[7.8, 10.8], [11.5, 18.8], [19.5, 29.8]], [5.05]); strips(N, [[7.8, 10.8], [13.8, 18.4], [19.5, 26.2]], [1.65]); N.door(12.3, 1.9, -0.8, 1.7, DARK, { pane: GLASS, leaves: 2, d: 0.05 });
  for (const [f, us] of [[E, [10.4, 17.4, 25.7]], [W, [9.2, 18.1, 26.1, 42.5]]]) for (const u of us) f.pipe(u, f === W && u > 42 ? 3.4 : -0.8, 7.1, "#8b8f92"); for (const f of [S, N]) for (const u of [11.3, 19.1]) f.pipe(u, f === S ? 3.7 : -0.8, 7.1, "#8b8f92");
  // The court has tall fields of glass between plain walls.
  const court = [[[11.1, 34], [11.1, 11], [[0.4, 5.3], [10.2, 13], [17.4, 22.4]]], [[11.1, 11], [23.8, 11], [[0.4, 4.7], [9.6, 12.3]]], [[23.8, 11], [23.8, 34], [[0.5, 5.6], [10.3, 13], [17.4, 22.5]]], [[23.8, 34], [11.1, 34], [[0.4, 4.2], [8.4, 12.3]]]];
  for (const [p, q, spans] of court) { const f = wall(q, p); for (const [b, a] of spans.map((s) => s.map((u) => f.long - u))) { for (const z of [0, 3.75]) f.shop(a, b, z, z + 2.2, { n: Math.round((b - a) / 1.2), over: 0.7, frame: FRAME, d: 0.04, t: 0.08 }); f.panel(a, b, 2.24, 3.71, BRIGHT, 0.05); } }
  // The way from the south side to the hall is covered, first by a light roof on posts and then by a low part with a roof of pebbles.
  plane(box(-4, -8.1, 13.2, -2.9), 1.72, ([, y]) => 2.05 + (y + 8.1) * 0.11, BRIGHT, GREENISH); s.flat(box(-4, -11.5, 14.6, -8.1), 2.05, BRIGHT, { base: 1.65, roof: "#5e6664", high: 0.12, fascia: 0.38 });
  for (let x = -3.6; x < 14.5; x += 3.55) { s.add(s.ring(x, -11.1, 0.08, 8), -1.2, 1.7, "#7a8082"); s.add(s.ring(x, -8.2, 0.08, 8), -1.2, 1.75, "#7a8082"); }
  s.flat(box(13.3, -8.3, 24.9, -2.9), 3.85, PLASTER, { base: -1.2, roof: PEBBLES, edge: BRIGHT, high: 0.2, fascia: 0.34 }); const link = wall([13.3, -8.3], [24.9, -8.3]); link.shop(0.4, 9, -0.7, 2.6, { n: 6, over: 0.8, frame: FRAME, d: 0.05 }); link.door(5.1, 1.9, -0.8, 1.7, BRIGHT, { pane: GLASS, leaves: 2, d: 0.09 });
  return s.done({ id: "r153897", name: "Thomas-Morus-Gymnasium", photos: PHOTOS, notes: `${NOTE} The windows of the south-west corner, the doors and the court are partly estimated.` });
}

/** The new house: three floors of white plaster, with fields of windows that reach over all of them. */
export function thomas_morus_neubau() {
  const s = THOMAS.draw(), { wall } = s, ring = [[-65.7, 13.1], [-58.7, 9.5], [-58, 11.1], [-53.8, 9.2], [-49.3, 18.2], [-37.5, 18.2], [-37.5, 33.1], [-15.7, 33.1], [-15.7, 38.1], [-13.3, 38.1], [-13.3, 40.4], [-5.9, 40.4], [-5.9, 51.3], [-34.5, 51.3], [-34.5, 50.2], [-36.2, 50.2], [-54.1, 36.4]], white = "#e9ebe9";
  s.flat(ring, 7.7, white, { base: -6, roof: "#5b5f62", edge: "#d5d8d8", high: 0.75, fascia: 0.12, thick: 0.4, out: 0.05 }); ring.forEach((p, i) => { const f = wall(p, ring[(i + 1) % ring.length]); f.box(-0.02, f.long + 0.02, 6.9, 7.6, 0.02, white, { back: -0.38 }); });
  const w = ring.map((p, i) => wall(p, ring[(i + 1) % ring.length])), OLIVE = "#a19c86", SAND = "#c2b893";
  /** One field: three floors of glass with panels between them. */
  const field = (f, a, b, { top = 6.4, floors = 3, panel = OLIVE, n = Math.max(2, Math.round((b - a) / 1.45)) } = {}) => {
    const low = top - 1.9 - (floors - 1) * 3.6; f.panel(a, b, low, top, "#7e7d70", 0.02);
    for (let k = 0; k < floors; k++) { const z = top - 1.9 - k * 3.6; f.shop(a, b, z, z + 1.9, { n, frame: "#c9c8bd", pane: "#434c55", d: 0.03, t: 0.07 }); if (k < floors - 1) f.panel(a, b, z - 1.7, z, k ? OLIVE : panel, 0.05); }
  };
  // Toward the meadow, and around the corner into the court.
  for (const [a, b] of [[0.6, 4.9], [5.6, 9.8], [10.6, 14.8], [15.6, 19.8], [20.6, 24.7]]) field(w[16], a, b); for (const [a, b] of [[4.2, 8.3], [9.4, 13.6], [14.3, 18.4], [19.2, 22.5]]) field(w[15], a - 1.5 > 0 ? a - 1.5 : a, b - 1.5);
  field(w[2], 0.9, 4.2, { n: 3 }); field(w[3], 8.2, 10, { n: 1 }); field(w[4], 0, 3.6, { n: 2 }); field(w[5], 1.2, 5.1); field(w[5], 6.2, 10, { panel: SAND }); field(w[5], 13.1, 14.7, { n: 1 });
  for (const [a, b, p] of [[0.3, 6.3, OLIVE], [6.8, 13.5, SAND], [14, 20.7, OLIVE]]) { field(w[6], a, b, { floors: 2, panel: p, n: 4, top: 6.2 }); w[6].shop(a, b, -4.2, -0.9, { n: 4, over: 0.8, frame: "#5b6064", pane: "#38424a", d: 0.04, t: 0.09 }); }
  w[6].door(10.15, 1.9, -4.35, -2, "#5b6064", { pane: GLASS, leaves: 2, d: 0.09 });
  // The way in at the corner, behind glass over two floors.
  for (const [f, a, b, z0, z1, n] of [[w[10], 2.4, 7.5, -0.8, 6.5, 6], [w[11], 0, 3.2, -0.8, 6.5, 3]]) for (let k = 0; k < 4; k++) f.shop(a, b, z0 + ((z1 - z0) * k) / 4, z0 + ((z1 - z0) * (k + 1)) / 4, { n, frame: "#5b6064", pane: "#3a444c", d: 0.04, t: 0.07 });
  w[11].shop(3.3, 9.9, -0.8, 2.2, { n: 5, frame: "#5b6064", pane: "#3a444c", d: 0.04, t: 0.09 }); w[11].door(6.6, 1.9, -0.8, 1.5, "#5b6064", { pane: GLASS, leaves: 2, d: 0.08 }); for (const z of [0.6, 4]) w[10].win(1.1, 0.75, z, z + 2.3, { cols: 1, d: 0.04 });
  const n = w[12]; for (const [a, b, m] of [[1.4, 9.3, 5], [17.5, 28.2, 7]]) field(n, a, b, { floors: 2, top: 6.2, n: m }); for (const [z0, z1] of [[0.4, 3.2], [3.4, 6.2]]) n.shop(14.2, 16.2, z0, z1, { n: 1, frame: "#c9c8bd", d: 0.04 }); for (const z of [2.7, -0.9]) n.win(12.25, 2.9, z, z + 1.35, { cols: 2, d: 0.04 }); n.shop(14.2, 21, -3.8, -1, { n: 5, frame: "#5b6064", d: 0.04 }); for (const u of [22.5, 24.8, 27]) n.win(u, 2, -1.7, -1, { cols: 2, d: 0.04 });
  // The school's three letters lie on their side.
  for (const [a, z0, b, z1] of [[2, 5.8, 3.1, 5.8], [2.05, 5.2, 2.05, 4.45], [2.05, 4.4, 2.4, 4.1], [2.4, 4.1, 3, 4.1], [3.6, 5.7, 3.6, 6.35], [3.7, 5.15, 5, 5.15], [5, 5.15, 5.3, 4.9], [5.3, 4.9, 5.3, 3.5], [4.5, 3.5, 4.5, 4.55], [3.7, 3.5, 3.7, 4.55], [2.4, 3.5, 3.05, 3.5], [2.05, 3.2, 2.4, 3.5], [2.05, 2.3, 2.05, 3.2], [2.05, 2.3, 2.4, 2], [2.4, 2, 3.9, 2], [2.8, 2.8, 3.9, 2.8]]) w[0].bar(a, z0, b, z1, 0.26, 0.05, "#6b7176", { step: 0.2 });
  s.lights([[-55, 16.3], [-52.7, 15.7], [-18.6, 45.4]], 1.7, 1.1, 6.95); s.add(s.ring(-31, 40.4, 0.5, 10), 6.7, 8.5, "#c6c9ca");
  return s.done({ id: "w35594014", name: "Thomas-Morus-Gymnasium, Neubau", photos: PHOTOS, notes: `${NOTE} The lowest floor and the frames of the windows are partly estimated.` });
}

/** The hall over the lower court, glazed toward it, with the way along its south side. */
export function thomas_morus_halle() {
  const s = THOMAS.draw(), { wall } = s, hall = box(-45.1, -2, -15.9, 13.1), pale = "#cfd4d2";
  s.flat(hall, 4.4, pale, { base: -5, roof: GREENISH, edge: "#c5ccca", high: 0.22, fascia: 0.95, out: 0.1 });
  const north = wall([-15.9, 13.1], [-45.1, 13.1]), n = 19, step = 28.4 / n; for (const [z0, z1] of [[-3.6, -1.35], [-1.3, 0.8], [0.85, 2.95]]) north.shop(0.4, 28.8, z0, z1, { n, frame: "#dbe3e4", pane: "#8fa3a8", d: 0.04, t: 0.09 }); for (let k = 0; k <= n; k += 1) north.box(0.36 + k * step, 0.48 + k * step, -4, 3.3, 0.16, "#dfe5e5");
  s.flat([[-45.1, -8], [-14.3, -8], [-14.3, -3.7], [-12.5, -3.7], [-12.5, 12.6], [-15.9, 12.6], [-15.9, -2], [-45.1, -2]], 2.35, "#d6d4cc", { base: -5, roof: "#5e6664", edge: BRIGHT, high: 0.2, fascia: 0.34 }); s.block(-15.7, -12.8, -1.5, 12.3, 2.1, 2.22, "#7a7150", { roofColor: "#7a7150" });
  s.lights(Array.from({ length: 12 }, (_, k) => [-42.6 + k * 2.17, -3.9]), 1.1, 1.1, 2.2, { glass: "#e6eaea", high: 0.3 });
  const south = wall([-45.1, -8], [-14.3, -8]), east = wall([-12.5, -3.7], [-12.5, 12.6]); south.shop(0.6, 30, -1, 1.7, { n: 21, over: 0.7, frame: FRAME, d: 0.04, t: 0.09 }); for (const u of [6, 16, 26]) south.door(u, 1.9, -1.1, 1.05, DARK, { pane: GLASS, leaves: 2, d: 0.09 }); east.win(12.2, 1.1, 0.4, 1.6, { cols: 1, d: 0.04 }); east.panel(2, 4.2, -0.8, 1.6, WHITE, 0.03);
  // A dark roof on posts runs along it, and a light one closes it in the west.
  s.flat(box(-40.9, -11.5, -4, -8), 2.05, BRIGHT, { base: 1.65, roof: "#5e6664", high: 0.12, fascia: 0.38 }); for (let x = -40; x < -4; x += 3.55) s.add(s.ring(x, -11.1, 0.08, 8), -3, 1.7, "#7a8082");
  s.flat(box(-49.5, -11.5, -40.9, -7.6), 2.15, "#d6d4cc", { base: -5, roof: GREENISH, edge: BRIGHT, high: 0.15, fascia: 0.34 }); wall([-49.5, -11.5], [-40.9, -11.5]).shop(0.5, 7.9, -0.8, 1.5, { n: 6, frame: FRAME, d: 0.04 });
  return s.done({ id: "w35594017", name: "Thomas-Morus-Gymnasium, Halle", photos: PHOTOS, notes: `${NOTE} The windows under the covered way can't be seen from above and are estimated.` });
}

export function thomas_morus_westbau() {
  const s = THOMAS.draw(), { wall } = s, ring = [[-63.7, -7.5], [-46.7, -7.5], [-46.7, -1.5], [-45.2, -1.5], [-45.2, 4.4], [-63.7, 4.4]];
  s.flat(ring, 1, "#d9d9d3", { base: -5, roof: "#e9ebea", edge: BRIGHT, high: 0.2, fascia: 0.36 }); const north = wall([-45.2, 4.4], [-63.7, 4.4]), west = wall([-63.7, 4.4], [-63.7, -7.5]); strips(north, [[1.2, 5.6], [10.5, 17.6]], [-1.5], 1.4); north.door(8, 1.9, -3.2, -0.7, DARK, { pane: GLASS, leaves: 2, d: 0.06 }); strips(west, [[1.4, 6], [6.6, 10.6]], [-1.5], 1.4); s.block(-54.4, -47.6, -6.9, -5.9, 0.7, 1.7, "#c4c8c8");
  return s.done({ id: "w1110227437", name: "Thomas-Morus-Gymnasium, Westbau", photos: PHOTOS, notes: `${NOTE} The windows are estimated.` });
}

export function thomas_morus_suedwestbau() {
  const s = THOMAS.draw(), { wall } = s, ring = box(-62.3, -23.5, -49.5, -7.6);
  s.flat(ring, 2.25, "#dcdcd7", { base: -5, roof: "#6f7a72", edge: "#5d6063", high: 0.15, fascia: 1.4, out: 0.18, thick: 0.4 });
  const [south, east, , west] = ring.map((p, i) => wall(p, ring[(i + 1) % 4])); strips(west, [[1.4, 6.6], [8.2, 14.4]], [-0.75], 1.3); strips(south, [[1.2, 5.4], [6.6, 11.4]], [-0.75], 1.3); east.door(6, 1.1, -2.6, -0.4, DARK, { pane: GLASS, d: 0.05 }); strips(east, [[1.2, 4.6]], [-0.75], 1.3);
  return s.done({ id: "w35594019", name: "Thomas-Morus-Gymnasium, Südwestbau", photos: PHOTOS, notes: `${NOTE} The windows are estimated, because cars and hedges stand in front of them.` });
}

/** The block for the sciences in the east. */
export function thomas_morus_ostbau() {
  const s = THOMAS.draw(), { wall } = s, ring = [[47.6, 16.5], [61.9, 16.5], [61.9, 13.9], [72.3, 13.9], [72.3, 21.8], [69.9, 21.8], [69.9, 46.5], [62, 46.5], [62, 44.4], [47.6, 44.4], [47.6, 35.9], [50.3, 35.9], [50.3, 23.9], [47.6, 23.9]];
  s.flat(ring, 7.7, "#c3c2b9", { base: -1.8, roof: "#55595b", edge: "#a9aba8", high: 0.18, fascia: 0.3, out: 0.06 });
  const w = ring.map((p, i) => wall(p, ring[(i + 1) % ring.length]));
  strips(w[0], [[0.8, 8.8], [9.8, 11.1], [12.3, 13.9]], [5.15], 0.95, 1); strips(w[0], [[0.8, 8.8]], [1.8], 0.95, 1); w[0].door(11.8, 1.9, -0.9, 1.5, DARK, { pane: GLASS, leaves: 2, d: 0.05 });
  strips(w[2], [[0.8, 9]], [5.15, 1.8], 0.95, 1); strips(w[5], [[1.3, 10.4]], [4.7, 1.1], 1.25, 0.9); strips(w[5], [[13, 22]], [4.7, 1.1], 1.25, 0.9); strips(w[8], [[0.8, 3.8], [4.5, 7.5], [8.3, 11.3], [12.5, 13.9]], [4.55, 1.05], 1.45, 0.6);
  strips(w[11], [[0.5, 3.1], [8.3, 11.4]], [4.75], 1.35, 0.8); strips(w[11], [[0.5, 3.1], [8.3, 11.4]], [1.75], 1.2, 0.7); for (const [z0, z1] of [[0.9, 2.9], [3.6, 6.3]]) w[11].shop(4, 5.7, z0, z1, { n: 2, frame: FRAME, d: 0.05 }); w[11].door(4.85, 1.7, -0.9, 0.85, DARK, { pane: GLASS, leaves: 2, d: 0.05 });
  s.lights([[56.2, 31.3]], 1.1, 1.6, 7.5); for (const [x, y] of [[53, 36.5], [56, 35.2], [59, 33.8], [55, 24], [59, 24], [62.5, 21.8], [62, 36.2]]) s.add(s.ring(x, y, 0.16, 8), 7.4, 8, "#c9cccb");
  // A light roof over the stairs to the cellar.
  s.flat([[69.9, 21.9], [72.3, 21.9], [72.3, 17.4], [73.6, 17.4], [73.6, 23.5], [69.9, 23.5]], 1.78, "#b5b8b6", { base: 1.5, roof: "#c5c9c9", high: 0.08, fascia: 0.26 }); s.block(73.45, 73.6, 17.4, 23.5, -1.8, 0.1, "#b5b8b6"); for (const y of [17.6, 20.4, 23.3]) s.block(73.46, 73.58, y - 0.05, y + 0.05, 0, 1.6, "#8b9092");
  return s.done({ id: "w35594021", name: "Thomas-Morus-Gymnasium, Ostbau", photos: PHOTOS, notes: `${NOTE} The windows behind the trees in the east are estimated.` });
}

/** The house in the south: two floors toward the yard, and a long steep roof toward the street, with a dormer. The way over the low part joins it to the square house. */
export function thomas_morus_suedbau() {
  const s = THOMAS.draw(), { wall, plane } = s, SLATE = "#5a5d62", up = (z, from) => ([, y]) => z + ((y - from) / (-37.2 - from)) * (8 - z);
  const steep = ([, y]) => 8.02 + ((y + 37.2) / 3.25) * 4.85;
  s.add([[21.8, -40.3], [36.6, -40.3], [36.6, -30.2], [30.2, -30.2], [30.2, -7.4], [21.8, -7.4]], -1.6, 3, PLASTER); s.block(21.8, 30.2, -37, -7.4, 2.9, 6.7, PLASTER); plane(box(21.6, -37.2, 30.2, -32.6), 6.4, up(6.95, -32.6), PLASTER, SLATE); s.flat(box(21.6, -32.6, 30.2, -7.4), 7.05, BRIGHT, { base: 6.4, roof: PEBBLES, high: 0.14, fascia: 0.4 });
  plane(box(30.2, -37.2, 36.6, -30.2), 2.9, up(5.95, -30.2), PLASTER, SLATE); s.flat([[30.2, -30.2], [32, -30.2], [32, -18.4], [34.2, -18.4], [34.2, -7.4], [30.2, -7.4]], 6.08, PLASTER, { base: -1.6, roof: PEBBLES, edge: BRIGHT, high: 0.14, fascia: 0.3 });
  plane(box(21.6, -40.45, 36.6, -37.2), 2.85, steep, PLASTER, SLATE);
  // The dormer.
  s.block(31.7, 36.6, -39.6, -37.4, 4.2, 6.75, BRIGHT, { roofColor: SLATE }); const dormer = wall([31.7, -39.6], [36.6, -39.6]); dormer.shop(0.3, 4.85, 4.75, 6.1, { n: 6, frame: WHITE, d: 0.04, t: 0.1 });
  const south = wall([21.8, -40.3], [36.6, -40.3]), west = wall([21.8, -7.4], [21.8, -40.3]); south.shop(8.1, 9.8, 0.9, 1.9, { n: 2, frame: WHITE, d: 0.04 }); south.shop(10.3, 14.4, 1, 2, { n: 5, frame: WHITE, d: 0.04 }); south.panel(10.3, 14.4, -0.3, 0.95, WHITE, 0.04); south.box(0, 14.8, 2.75, 3.02, 0.12, "#7c8083");
  for (const [a, b] of [[1.6, 5.2], [6.4, 7.8], [9.4, 15.6], [17.4, 23.6], [25.6, 29]]) { west.shop(a, b, 5.2, 6.5, { n: Math.round((b - a) / 1.2), frame: WHITE, d: 0.04 }); west.panel(a, b, 4.5, 5.16, WHITE, 0.05); } strips(west, [[9.4, 15.6], [17.4, 23.6], [25.6, 30.4]], [1.2], 1.3); west.door(4.6, 1.9, -0.6, 1.8, DARK, { pane: GLASS, leaves: 2, d: 0.05 });
  return s.done({ id: "w1110227435", name: "Thomas-Morus-Gymnasium, Südbau", photos: PHOTOS, notes: `${NOTE} The west side stands behind trees, so its lower floor is estimated.` });
}

export function thomas_morus_suedost() {
  const s = THOMAS.draw(), { wall, plane } = s, SLATE = "#5a5d62", up = ([, y]) => 5.6 + ((y + 29.6) / -7.6) * 2.4;
  s.add([[36.6, -40.3], [61.8, -40.3], [61.8, -14.6], [36.6, -14.6]], -1.6, 2.1, PLASTER, { roofColor: PEBBLES }); s.block(39.7, 58.3, -29.6, -14.7, 2, 5.3, PLASTER); s.flat(box(39.7, -29.6, 58.3, -14.7), 5.6, "#7d8284", { base: 5.1, roof: SLATE, high: 0.12, fascia: 0.4 });
  plane(box(36.6, -37.2, 58.3, -29.6), 2, up, PLASTER, SLATE); plane(box(36.6, -40.45, 58.3, -37.2), 2, ([, y]) => 8.02 + ((y + 37.2) / 3.25) * 4.85, PLASTER, SLATE); s.block(36.6, 39.2, -39.6, -37.4, 4.2, 6.75, BRIGHT, { roofColor: SLATE }); wall([36.6, -39.6], [39.2, -39.6]).shop(0, 2.3, 4.75, 6.1, { n: 3, frame: WHITE, d: 0.04, t: 0.1 });
  for (const [p, q] of [[[58.3, -40.3], [61.8, -40.3]], [[61.8, -40.3], [61.8, -14.6]]]) { const f = wall(p, q); f.box(0, f.long, 1.95, 2.3, 0.05, BRIGHT, { back: -0.28 }); }
  s.flat([[36.6, -18.3], [39.7, -18.3], [39.7, -14.6], [61.9, -14.6], [61.9, -8], [36.6, -8]], 2.45, PLASTER, { base: -1.6, roof: GREENISH, edge: BRIGHT, high: 0.15, fascia: 0.34 });
  s.flat([[34.2, -8], [61.8, -8], [61.8, -2.7], [55.2, -2.7], [55.2, 2.3], [42.7, 2.3], [42.7, -2.6], [34.2, -2.6]], 2.95, PLASTER, { base: -1.6, roof: GREENISH, edge: BRIGHT, high: 0.15, fascia: 0.34 }); s.flat(box(25.7, -7.4, 34.2, -2.9), 5.95, PLASTER, { base: -1.6, roof: PEBBLES, edge: BRIGHT, high: 0.14, fascia: 0.3 });
  s.lights([[45.8, -7.1], [49.2, -7.1], [52.4, -7.1]], 1, 0.9, 2.7); s.lights([[44.3, -11.3], [49, -11.3], [53.7, -11.3]], 1.3, 1.3, 2.35); s.block(53.6, 56.4, -7.8, -3.4, 2.7, 3.75, "#c3c8ca"); s.block(56.4, 60.4, -7.4, -5.6, 2.7, 3.55, "#aeb4b7"); s.block(56.8, 58, -9.6, -8.9, 2.3, 2.8, "#c3c8ca");
  const south = wall([36.6, -40.3], [61.8, -40.3]), east = wall([61.8, -40.3], [61.8, -2.7]), north = wall([55.2, 2.3], [42.7, 2.3]); south.box(0, 21.7, 2.75, 3.02, 0.12, "#7c8083"); strips(south, [[7.5, 9.6], [11.4, 13.4]], [0.7], 1.2); south.panel(20.4, 23.4, -0.8, 1.9, WHITE, 0.03);
  strips(east, [[4.6, 9.2], [15.8, 19.6]], [0.3], 1.2); east.shop(24.2, 26.8, -0.6, 1.8, { n: 3, frame: WHITE, d: 0.05 }); for (const u of [28, 29.6, 32, 33.2]) east.win(u, 0.95, 0.1, 1.9, { cols: 1, d: 0.05, t: 0.1 }); strips(north, [[1.6, 5.4], [6.4, 10.8]], [0.5], 1.3);
  return s.done({ id: "w35594009", name: "Thomas-Morus-Gymnasium, Halle im Süden", photos: PHOTOS, notes: `${NOTE} The windows behind trees and in the shade of the north side are estimated.` });
}

export function thomas_morus_nordost() {
  const s = THOMAS.draw(), { wall, plane } = s, r = box(55, -2.7, 63.6, 6.2); s.add(r, -1.6, 3.9, "#c3c9c4"); plane(box(54.6, -2.8, 63.9, 6.5), 3.7, ([, y]) => 4.05 + (y + 2.8) * 0.125, BRIGHT, GREENISH);
  const [, east, north, west] = r.map((p, i) => wall(p, r[(i + 1) % 4])); for (const u of [3.4, 4.6]) east.win(u, 0.85, 0.6, 2.8, { cols: 1, frame: WHITE, d: 0.05, t: 0.1 }); east.panel(7.8, 8.3, -0.8, 3.6, WHITE, 0.03); north.door(4.2, 1.9, -0.9, 1.6, DARK, { pane: GLASS, leaves: 2, d: 0.05 }); north.shop(5.8, 8, 0.4, 2.8, { n: 2, frame: WHITE, d: 0.05 }); west.win(1.2, 0.9, 0.6, 2.8, { cols: 1, frame: WHITE, d: 0.05 });
  return s.done({ id: "w1110227436", name: "Thomas-Morus-Gymnasium, Anbau im Osten", photos: PHOTOS, notes: `${NOTE} The north side lies in the shade, so its door is estimated.` });
}
