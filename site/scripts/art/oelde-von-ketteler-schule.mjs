// The Von-Ketteler-Schule in Von-Ketteler-Straße: white sheet roofs around a small court, a low link and the gym.
// Heights count from 96 m above the sea, the level of the yard.
import { GLASS, site, WHITE } from "./oelde-schule-kit.mjs";

export const KETTELER = site(440757.298, 5742975.028, -16.4, 96);
const PHOTOS = ["https://www.von-ketteler-schule-oelde.de/", "https://www.von-ketteler-schule-oelde.de/hauptstandort-oelde/"];
const PLASTER = "#dcdcd4", FIBRE = "#a9acab", TIN = "#e6eaec", COOL = "#ced7dd", ROOF = "#6b7176", DARK = "#4b5155", BASE = "#a5a59e";
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const COLORS = ["#b0386f", "#8d6fae", "#3f66ad", "#3f66ad", "#2f6b52", "#4f9a53", "#9cc25a", "#e2c440"];

export function von_ketteler_schule() {
  const s = KETTELER.draw(), { wall, plane, block } = s;
  // The west wing has two floors, and its roof falls toward the court. The other wings have one.
  s.add(box(9.4, -25.9, 21.9, 12.6), -0.6, 6.7, PLASTER); plane(box(8.9, -26.3, 22.2, 12.85), 6.5, ([x]) => 8.92 - (x - 8.9) * 0.143, FIBRE, TIN);
  s.add(box(10.4, 12.6, 29.7, 20.2), -0.6, 4.05, PLASTER); plane(box(9.8, 12.85, 29.6, 20.5), 3.9, ([, y]) => 4.68 - (y - 12.85) * 0.062, WHITE, TIN); plane(box(22.2, 10.4, 29.6, 12.85), 3.9, ([, y]) => 4.68 - (12.85 - y) * 0.13, WHITE, TIN);
  s.add([[34, -17.4], [45, -17.4], [45.3, 19.8], [29.6, 20.1], [29.6, 10.6], [34, 10.6]], -0.6, 4.55, PLASTER); plane(box(33.9, -17.6, 45.5, 20.2), 4.4, ([x]) => 5.02 + (x - 33.9) * 0.096, FIBRE, COOL); plane(box(29.6, 10.45, 33.9, 20.35), 4.2, ([x]) => 4.6 + (x - 29.6) * 0.097, FIBRE, COOL);
  s.add(box(21.9, -17.6, 34, -9.4), -0.6, 4.6, PLASTER); plane(box(22.2, -17.6, 33.9, -9.2), 4.4, ([x]) => 6.95 - (x - 22.2) * 0.165, FIBRE, TIN);
  s.add(box(21.9, -24.2, 44.9, -17.6), -0.6, 2.95, PLASTER); plane(box(21.8, -24.6, 45.1, -17.5), 2.8, ([, y]) => 3.12 + (y + 24.6) * 0.13, WHITE, "#dde4e8");
  for (const [x, y, z] of [[14.2, 16, 4.4], [20.3, 8.4, 7.2], [19.7, -18.8, 7.3], [36.3, -1.5, 5.2], [30, -13.4, 5.6], [35.4, -19, 3.8]]) { block(x - 0.5, x + 0.5, y - 0.5, y + 0.5, z - 0.1, z + 0.45, "#c4c9cb"); block(x - 0.4, x + 0.4, y - 0.4, y + 0.4, z + 0.4, z + 0.52, "#8f979c"); }
  // The strip in the south: a row of windows, and between them one panel in every color of the rainbow.
  const south = wall([21.9, -24.2], [44.9, -24.2]); south.panel(0, 23, -0.5, 0.42, BASE, 0.03);
  COLORS.forEach((color, i) => { const u = 0.35 + i * 2.8; south.shop(u, u + 2, 1.15, 2.6, { n: 2, frame: WHITE, d: 0.05, t: 0.09 }); south.panel(u + 2.05, u + 2.75, 1.15, 2.6, color, 0.05); });
  // The way in, under the west wing.
  const front = wall([9.4, -25.9], [21.9, -25.9]); front.panel(6.6, 12.1, -0.4, 3.75, WHITE, 0.1); front.shop(7, 11.7, 0.1, 3.4, { n: 4, over: 0.9, frame: "#7e8487", d: 0.12, t: 0.09 }); front.door(9.35, 2, 0.1, 2.4, "#7e8487", { pane: GLASS, leaves: 2, d: 0.17 }); front.panel(0, 12.5, 4.35, 6.6, FIBRE, 0.03); front.canopy(6.2, 12.4, 4, 1.4, WHITE);
  // Toward the yard the upper floor has windows between green, yellow and red panels, over a low part with a lean-to roof.
  const yard = wall([8.9, 12.6], [8.9, -26.1]), hues = ["#8fb487", "#79b26a", "#b9cf5c", "#e7cf52", "#e59a4d", "#d8593f", "#c9422f", "#a9c9b6"]; 
  hues.forEach((color, i) => { const u = 1.3 + i * 4.62; yard.shop(u, u + 3.3, 6.75, 8.3, { n: 3, frame: WHITE, d: 0.06, t: 0.09 }); if (i < 7) yard.panel(u + 3.4, u + 4.5, 6.75, 8.3, hues[i], 0.05); }); wall([9.4, 12.6], [9.4, -25.9]).panel(0, 38.5, 5.1, 6.5, FIBRE, 0.03);
  s.add(box(6.8, -25.4, 9.5, 7.9), -0.6, 3.1, PLASTER); plane(box(6.3, -25.7, 9.4, 8.1), 2.95, ([x]) => 3.35 + (x - 6.3) * 0.31, WHITE, "#8d959a");
  const low = wall([6.8, 7.9], [6.8, -25.4]); for (let i = 0; i < 7; i++) { const u = 0.5 + i * 4.75; low.shop(u, u + 3.1, 0.95, 2.75, { n: 3, frame: WHITE, d: 0.05, t: 0.09 }); if (i % 2) low.door(u + 3.75, 1, -0.05, 2.75, "#5f7f94", { pane: GLASS, d: 0.05, over: 0.55 }); } low.panel(0, 33, -0.5, 0.4, BASE, 0.03);
  // East and north.
  const east = wall([45, -17.4], [45.3, 19.8]), corner = wall([45.3, 19.8], [29.6, 20.1]), north = wall([29.6, 20.2], [10.4, 20.2]); east.panel(0, east.long, 4.4, 5, FIBRE, 0.03); for (let i = 0; i < 7; i++) { const u = 1.1 + i * 5.05; east.shop(u, u + 3.8, 1.75, 4.1, { n: 3, over: 0.75, frame: WHITE, d: 0.05, t: 0.1 }); if (i < 6) east.panel(u + 3.9, u + 4.9, 1.75, 4.1, "#c9463a", 0.05); }
  const lit = (f, spans) => { for (const [a, b] of spans) f.shop(a, b, 1.7, 3.7, { n: Math.round((b - a) / 1.25), over: 0.7, frame: WHITE, d: 0.05, t: 0.1 }); }; lit(corner, [[6.6, 9.6], [10.2, 15]]); lit(north, [[0.5, 4.8], [5.4, 10.8], [13.4, 17.6]]); north.panel(11, 13.2, 1.7, 3.7, "#8fc07c", 0.05); corner.door(4.4, 1.9, -0.05, 2.3, DARK, { pane: GLASS, leaves: 2, d: 0.05 });
  // White posts divide the walls of the court.
  const court = [[wall([21.9, 10.6], [21.9, -9.4]), 5, [[0.3, 3.75], [4.85, 6.3]]], [wall([21.9, -9.4], [34, -9.4]), 5, [[0.3, 3.9]]], [wall([34, -9.4], [34, 10.6]), 5, [[0.3, 4]]], [wall([34, 10.6], [21.9, 10.6]), 5, [[0.3, 3.4]]]];
  for (const [f, n, floors] of court) { const step = f.long / n; for (const [z0, z1] of floors) for (let i = 0; i < n; i++) f.shop(i * step + 0.25, (i + 1) * step - 0.25, z0, z1, { n: 3, over: z1 - z0 > 2 ? 1 : 0, frame: "#8b9093", d: 0.03, t: 0.07 }); for (let i = 0; i <= n; i++) f.box(Math.max(0, i * step - 0.22), Math.min(f.long, i * step + 0.22), -0.1, floors.at(-1)[1] + 0.2, 0.16, WHITE); if (floors[1]) f.panel(0, f.long, 3.85, 4.75, WHITE, 0.08); }
  return s.done({ id: "r2323934", name: "Von-Ketteler-Schule", photos: PHOTOS, notes: "The colored panels and the way in follow photos of the school. The wall toward the yard lies in the shade in all pictures, so its lower windows and doors are estimated." });
}

export function von_ketteler_schule_verbindung() {
  const s = KETTELER.draw(), { wall, plane } = s;
  s.add([[-23.6, 13], [10.4, 12.7], [10.4, 17.4], [4.7, 17.5], [4.7, 22.9], [-18.4, 23.2], [-18.4, 18], [-23.6, 18]], -0.6, 2.75, PLASTER);
  const S = ([, y]) => 2.92 + (y - 12.5) * 0.195, N = ([, y]) => 3.9 - (y - 17.5) * 0.12; plane(box(-23.9, 12.5, 9.8, 17.5), 2.62, S, "#5b6064", ROOF); plane(box(-18.8, 17.5, 5.1, 23.6), 2.62, N, "#5b6064", ROOF); plane(box(-23.9, 17.5, -18.8, 18.3), 2.62, N, "#5b6064", ROOF); plane(box(5.1, 17.5, 9.8, 17.9), 2.62, N, "#5b6064", ROOF);
  const south = wall([-23.6, 12.99], [10.4, 12.71]), north = wall([4.7, 22.95], [-18.4, 23.15]); south.panel(0, 34, -0.5, 0.35, BASE, 0.03); for (const [a, b] of [[1.3, 5.6], [6.2, 11.8], [12.4, 16.6], [18.6, 25.6]]) { south.shop(a, b, 1.2, 2.45, { n: Math.round((b - a) / 1.2), frame: WHITE, d: 0.05, t: 0.08 }); south.panel(a, b, 0.4, 1.16, WHITE, 0.05); } for (const u of [17.6, 27.4]) south.door(u, 1.6, 0, 2.4, DARK, { pane: GLASS, leaves: 2, d: 0.05 });
  for (const [a, b] of [[0.8, 5.4], [6, 10.6], [11.4, 15.8], [16.4, 21.8]]) north.shop(a, b, 1.1, 2.5, { n: 4, frame: WHITE, d: 0.05, t: 0.08 }); s.add(s.ring(0.2, 21.8, 0.25, 10), 3.2, 3.85, "#9aa0a3");
  return s.done({ id: "w174000362", name: "Von-Ketteler-Schule, Verbindungsbau", photos: PHOTOS, notes: "The doors are estimated." });
}

export function von_ketteler_schule_turnhalle() {
  const s = KETTELER.draw(), { wall, plane } = s, STONE = "#cac6ba", EDGE = "#6f7478";
  s.add([[-55.3, 9.9], [-23.7, 9.7], [-23.6, 27.7], [-55.3, 27.9]], -0.6, 3, STONE);
  const g = s.grid(-29, 14, 90); g.saddle({ x0: 0.1, x1: 13.9, y0: 0, y1: 26.3, base: 2.9, left: 7.35, top: 8.42, eaves: 0.35, out: [0, 0.25], wall: STONE, tile: "#71777b", board: EDGE, step: 0.2 });
  plane(box(-55.6, 9.4, -29, 14.1), 2.9, ([, y]) => 3.32 + (y - 9.4) * 0.06, EDGE, ROOF); plane(box(-29, 9.4, -23.2, 18.6), 2.9, ([, y]) => 3.3 + (y - 9.4) * 0.078, EDGE, ROOF); plane(box(-29, 18.6, -23.2, 28.1), 2.9, ([, y]) => 4.02 - (y - 18.6) * 0.075, EDGE, ROOF);
  const south = wall([-55.3, 9.88], [-23.7, 9.72]), high = wall([-55.3, 14.1], [-29, 14.1]), north = wall([-23.6, 27.7], [-55.3, 27.9]), hallNorth = wall([-29, 27.9], [-55.3, 27.9]), east = wall([-29, 14.1], [-29, 27.9]), side = wall([-23.7, 9.7], [-23.6, 27.7]);
  for (let i = 0; i < 12; i++) south.win(1.8 + i * 2.42, 2, 1.75, 2.65, { cols: 2, frame: WHITE, d: 0.05, t: 0.08 }); south.door(30.8, 1.2, -0.1, 2.2, "#dcdeda", { d: 0.05 });
  // Glass blocks light the hall from the south, under a dark band.
  for (let i = 0; i < 5; i++) high.shop(0.4 + i * 5.15, 5.35 + i * 5.15, 5.35, 6.35, { n: 5, frame: "#dfe5e5", pane: "#c9d6d8", d: 0.05, t: 0.05 }); high.panel(0, high.long, 4.1, 4.7, "#dcdad0", 0.05); high.panel(0, high.long, 6.45, 7.2, "#7d7a74", 0.05); east.panel(0, 13.8, 4.8, 6.3, "#dcd8cc", 0.04);
  for (let i = 0; i <= 5; i++) hallNorth.box(Math.max(0, i * 5.2 - 0.05), Math.min(26.3, i * 5.2 + 0.4), 0, 6.9, 0.22, "#dfe2e1"); for (let i = 0; i < 5; i++) { hallNorth.shop(0.45 + i * 5.2, 5.1 + i * 5.2, 3.6, 6.15, { n: 4, over: 1.1, frame: "#c9d2d6", d: 0.05, t: 0.08 }); hallNorth.panel(0.4 + i * 5.2, 5.15 + i * 5.2, 6.2, 6.85, "#e3e7e7", 0.08); } void north;
  side.door(12, 1.9, 0, 2.2, DARK, { pane: GLASS, leaves: 2, d: 0.05 }); side.win(2.2, 1.6, 1.6, 2.6, { cols: 2, frame: WHITE, d: 0.05 });
  return s.done({ id: "w873068687", name: "Von-Ketteler-Schule, Turnhalle", photos: PHOTOS, notes: "The doors in the east are estimated." });
}
