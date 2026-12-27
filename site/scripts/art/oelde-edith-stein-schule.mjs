// The Edith-Stein-Schule, Zum Drostenholz: two brick wings with double roofs, the hall between them and the gym.
// Heights count from 90.6 m above the sea. The yard lies about 1.2 m over that.
import { GLASS, site, WHITE } from "./oelde-schule-kit.mjs";

export const STEIN = site(441708.854, 5743500.028, 17.1, 90.6);
const PHOTOS = ["https://www.edith-stein-grundschule.de/alles-%C3%BCber-die-schule/bilder/"];
const BRICK = "#a67863", CONCRETE = "#cfcdc4", FASCIA = "#d9dad6", CORRUGATED = "#8b8d8f", FELT = "#565a5e", FRAME = "#eef0ec", BLIND = "#7d8a90", DARK = "#4b5155";
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A classroom wing: two roofs that rise toward each other, with a lower flat strip between them. `x` is its west wall. */
function wing(s, x, { strip, vents }) {
  const { wall, plane, flat } = s, y0 = -37.4, y1 = 0.9, [a, b, c, d] = [x, x + 9.1, x + 11.9, x + 21];
  s.add(box(a, y0, d, y1), -0.5, 4.2, BRICK); s.add(box(a, y0, b, y1), 4.1, 4.75, BRICK); s.add(box(c, y0, d, y1), 4.1, 4.75, BRICK);
  // The gables are brick up to the roof, and its edge is light.
  plane(box(a - 0.15, y0 - 0.12, b + 0.1, y1 + 0.2), 4.7, ([X]) => 5 + (X - a) * 0.2, BRICK, CORRUGATED); plane(box(c - 0.1, y0 - 0.12, d + 0.15, y1 + 0.2), 4.7, ([X]) => 5 + (d - X) * 0.2, BRICK, CORRUGATED);
  flat(box(b, y0 + 0.5, c, y1 - 0.4), 4.5, FASCIA, { base: 4.1, roof: strip, high: 0.1, fascia: 0.36 }); s.lights(vents.map((y) => [(b + c) / 2, y]), 1.05, 1.05, 4.45, { glass: "#eef1f1", high: 0.4 });
  const south = wall([a, y0], [d, y0]), north = wall([d, y1], [a, y1]), west = wall([a, y1], [a, y0]), east = wall([d, y0], [d, y1]), inner = [wall([b + 0.1, y0], [b + 0.1, y1]), wall([c - 0.1, y1], [c - 0.1, y0])];
  south.verge([[-0.15, 4.97], [9.2, 6.84]], 0.2, FASCIA, CORRUGATED, { step: 0.12, thick: 0.18 }); south.verge([[11.8, 6.84], [21.15, 4.97]], 0.2, FASCIA, CORRUGATED, { step: 0.12, thick: 0.18 }); void north;
  // Windows under the eaves, one group for each classroom.
  for (const f of [west, east]) { f.box(0, f.long, 4.72, 4.99, 0.2, FASCIA); for (let i = 0; i < 8; i++) { const u = 0.55 + i * 4.73; f.shop(u, u + 4.05, 2.55, 4.6, { n: 4, over: 0.75, frame: FRAME, pane: BLIND, d: 0.05, t: 0.09 }); f.box(u - 0.05, u + 4.1, 2.42, 2.55, 0.1, CONCRETE); } }
  for (const f of inner) for (let i = 0; i < 6; i++) f.shop(1 + i * 6.05, 6.7 + i * 6.05, 5.2, 6.3, { n: 5, frame: FRAME, pane: BLIND, d: 0.04, t: 0.08 });
  return { south, west, east };
}

export function edith_stein_schule() {
  const s = STEIN.draw(), { wall, plane, flat, block } = s, X = -67.4, w = wing(s, X, { strip: "#5d615f", vents: [-5, -11.6, -19.3, -28.1] });
  // The way in lies between the two gables, up a few steps.
  const { south } = w; south.panel(9.1, 11.9, 0.4, 4.15, CONCRETE, 0.04); south.shop(9.25, 11.75, 1.45, 3.75, { n: 3, over: 0.65, frame: FRAME, d: 0.08 }); south.door(10.5, 1.7, 1.45, 3.1, "#e4e6e2", { pane: GLASS, leaves: 2, d: 0.13 }); south.steps(9.2, 11.8, 0.55, 3, CONCRETE, { landing: 1.5, from: 0.9 }); south.canopy(8.9, 12.1, 4.2, 1.5, FASCIA, { thick: 0.4 }); for (const u of [9.3, 11.7]) south.rail(u, 0.2, u, 2.4, 1.4, 0.95, 0.95, "#8f9497");
  // The house at its northern end.
  s.saddle({ x0: -65.9, x1: -48.6, y0: 0.9, y1: 15.2, left: 4.6, top: 6.62, ridge: -57.2, eaves: 0.3, out: [0, 0.2], base: -0.5, wall: BRICK, tile: FELT, tileRight: "#666a6e", board: FASCIA, step: 0.2 }); block(-64, -60.5, 0.4, 1.8, 6, 7.1, "#dfe3e4"); for (const y of [7.1, 5.3]) plane(box(-56, y - 0.45, -54.1, y + 0.45), 5.6, ([x]) => 6.72 - (x + 57.2) * 0.235, "#dfe3e4", "#aebcc4");
  const north = wall([-48.6, 15.2], [-65.9, 15.2]); for (const u of [2.6, 5.2]) north.win(u, 2, 2.4, 3.9, { cols: 2, frame: FRAME, pane: BLIND, d: 0.05 }); north.door(9.7, 1.9, 0.9, 3.1, "#e4e6e2", { pane: GLASS, leaves: 2, d: 0.05 }); north.canopy(8.4, 11, 3.35, 1.2, FASCIA); north.win(13.2, 2, 2.4, 3.9, { cols: 2, frame: FRAME, pane: BLIND, d: 0.05 });
  link(s, -48.4, -27.65, -46.4); return s.done({ id: "w135706867", name: "Edith-Stein-Schule", photos: PHOTOS, notes: "The south side follows photos of the school. Ivy covers parts of its gables. The windows toward the roof strip and in the shade of the north side are estimated." });
}

/** The low part between the wings: a corridor toward the yard, with a roof that rises behind it. */
function link(s, x0, x1, yard0 = x0, yard1 = x1) {
  const { wall, plane } = s; s.add([[yard0, 5.9], [yard1, 5.9], [yard1, 9.4], [x1, 9.4], [x1, 14.5], [x0, 14.5], [x0, 9.4], [yard0, 9.4]], -0.5, 3.95, CONCRETE);
  plane(box(yard0, 5.6, yard1, 9.5), 3.75, ([, y]) => 4.12 + (y - 5.6) * 0.055, FASCIA, "#6d7173"); plane(box(x0, 9.4, x1, 14.8), 3.85, ([, y]) => 5.12 - (y - 9.4) * 0.18, FASCIA, CORRUGATED);
  const south = wall([yard0, 5.9], [yard1, 5.9]), north = wall([x1, 14.5], [x0, 14.5]), n = Math.round((yard1 - yard0) / 4.7), step = south.long / n;
  for (let i = 0; i < n; i++) { south.shop(i * step + 0.2, (i + 1) * step - 0.2, 1.95, 3.7, { n: 4, frame: FRAME, pane: BLIND, d: 0.04, t: 0.08 }); if (i === Math.floor(n / 2)) south.door(i * step + step / 2, 1.8, 1.15, 3.3, "#e4e6e2", { pane: GLASS, leaves: 2, d: 0.09 }); }
  for (let u = 1.6; u < north.long - 2.4; u += 3.3) north.win(u + 0.8, 1.9, 3, 3.75, { cols: 3, frame: FRAME, pane: BLIND, d: 0.05, t: 0.07 });
}

export function edith_stein_schule_ost() {
  const s = STEIN.draw(), { wall, plane, flat } = s; wing(s, -9.7, { strip: "#c9cbc6", vents: [-4.4, -13.5, -22.7] });
  s.saddle({ x0: -7.7, x1: 9.5, y0: 0.9, y1: 15.4, left: 4.7, right: 4.7, top: 6.42, ridge: 1, eaves: 0.25, out: [0, 0.2], base: -0.5, wall: BRICK, tile: CORRUGATED, board: FASCIA, step: 0.2 }); flat(box(-9.7, 0.9, -7.7, 14.5), 4.45, CONCRETE, { base: -0.5, roof: "#9da19f", edge: FASCIA, high: 0.1, fascia: 0.3 });
  const north = wall([9.5, 15.4], [-7.7, 15.4]); for (const u of [2.4, 5, 7.6]) north.win(u, 2, 2.3, 3.9, { cols: 2, frame: FRAME, pane: BLIND, d: 0.05 }); north.door(11.2, 1.9, 0.8, 3, "#e4e6e2", { pane: GLASS, leaves: 2, d: 0.05 }); north.win(14.2, 2, 2.3, 3.9, { cols: 2, frame: FRAME, pane: BLIND, d: 0.05 }); const east = wall([9.5, 0.9], [9.5, 4.8]); east.win(2, 1.6, 2.2, 3.8, { cols: 2, frame: FRAME, d: 0.05 });
  link(s, -27.65, -9.7); return s.done({ id: "w1107378800", name: "Edith-Stein-Schule, Ostflügel", photos: PHOTOS, notes: "The map's outline ends 10 m before the wing does, and the drawing follows the survey. The windows toward the roof strip and in the shade of the north side are estimated." });
}

export function edith_stein_schule_turnhalle() {
  const s = STEIN.draw(), { wall, flat } = s, hall = box(19.7, 8.9, 35.35, 37), DULL = "#9fa9a4";
  flat(hall, 7.92, BRICK, { base: -0.5, roof: FELT, edge: CONCRETE, high: 0.15, fascia: 1.05, out: 0.12 }); flat([[14.7, 3.8], [35.25, 3.8], [35.25, 8.9], [19.7, 8.9], [19.7, 38.6], [14.7, 38.6]], 3.98, BRICK, { base: -0.5, roof: FELT, edge: CONCRETE, high: 0.15, fascia: 0.5, out: 0.06 }); flat(box(9.6, 4.8, 14.7, 9.3), 3.98, BRICK, { base: -0.5, roof: FELT, edge: CONCRETE, high: 0.15, fascia: 0.5, out: 0.06 });
  const [south, east, north, west] = hall.map((p, i) => wall(p, hall[(i + 1) % 4]));
  // Frames of concrete divide the long side. Glass blocks fill the upper half between them.
  for (let i = 0; i < 6; i++) east.box(Math.max(0, i * 5.5 - 0.1), Math.min(28.1, i * 5.5 + 0.45), 0, 7.7, 0.42, CONCRETE); for (let i = 0; i < 5; i++) { const u = i * 5.5 + 0.45, v = Math.min(28.1, u + 4.95); east.panel(u, v, 0.8, 4.15, CONCRETE, 0.04); east.shop(u, v, 4.2, 6.85, { n: 6, over: 1.3, frame: "#b7c0bb", pane: DULL, d: 0.04, t: 0.05 }); }
  for (const [f, z0] of [[south, 3.9], [north, 0], [west, 3.9]]) { const n = f === west ? 5 : 3, step = f.long / n; for (let i = 0; i <= n; i++) f.box(Math.max(0, i * step - 0.18), Math.min(f.long, i * step + 0.18), z0, 7, 0.14, CONCRETE); }
  for (let i = 0; i < 5; i++) west.shop(0.4 + i * 5.62, 5.2 + i * 5.62, 4.9, 6.7, { n: 6, frame: "#b7c0bb", pane: DULL, d: 0.04, t: 0.05 });
  for (const x of [23.7, 31.8]) for (const y of [31.6, 22.9, 14.1]) { s.add(s.ring(x, y, 0.4, 10), 7.6, 8.15, "#c9cccb"); s.add(s.ring(x, y, 0.5, 10), 8.15, 8.3, "#dfe2e1"); } s.lights([[16.8, 33.8], [16.8, 28.3], [18.5, 11.4], [14, 5.6], [29.2, 5.8]], 1, 1, 3.85);
  const front = wall([14.7, 3.8], [35.25, 3.8]), side = wall([14.7, 38.6], [14.7, 9.3]), end = wall([35.25, 3.8], [35.25, 8.9]); front.shop(0.4, 7.6, 1, 3.3, { n: 6, over: 0.7, frame: FRAME, d: 0.04 }); front.door(4, 1.9, 0.95, 3.1, DARK, { pane: GLASS, leaves: 2, d: 0.09 }); for (const u of [9.6, 11.7, 13.8, 15.9, 18]) front.win(u, 1.6, 2.5, 3.3, { cols: 2, frame: FRAME, d: 0.05, t: 0.07 }); for (const u of [1.6, 3.6]) end.win(u, 1.5, 2.5, 3.3, { cols: 2, frame: FRAME, d: 0.05, t: 0.07 }); for (let u = 2; u < 28; u += 3.2) side.win(u, 1.6, 2.4, 3.3, { cols: 2, frame: FRAME, d: 0.05, t: 0.07 });
  return s.done({ id: "w135706874", name: "Edith-Stein-Schule, Turnhalle", photos: PHOTOS, notes: "The west side stands behind a large tree, so its windows are estimated." });
}
