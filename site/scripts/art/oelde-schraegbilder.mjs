// Five buildings of Oelde that were plainly wrong on the map: an office beside the town hall, a row of shops and flats on Ruggestraße, the hall beside the church in Stromberg, a home on Zur Axt, and the gym of the Gesamtschule.
// Nobody published a free photo of them. Their walls are measured in the oblique aerial photos that the district of Warendorf shows on its map portal, straightened into meters. Roofs and their heights come from the district's 3D mesh of 2019, and their colors from the state's aerial photo of March 2026.
import { house, line, PANE, shade, ZINC } from "./oelde-strassen.mjs";
import { inset, site, WHITE } from "./oelde-schule-kit.mjs";
import { rect } from "./oelde-tools.mjs";

/** The district's map portal, whose oblique photos and 3D mesh show all of them, and the state's aerial photos. */
const sources = (way) => ["https://geoportal.kreis-warendorf.de/", "https://www.opengeodata.nrw.de/produkte/geobasis/lusat/akt/dop/", `https://www.openstreetmap.org/way/${way}`];
const HEIGHTS = "No published height was found, so none is given as a fact. Heights and the roof are measured in the district's 3D mesh of 2019, and the walls in its oblique aerial photos of 2019 (Kreis Warendorf). An aerial photo of March 2026 (Geobasis NRW) shows the same roofs.";

/** A round top in the shape of half an ellipse: how high it is at `u`, with its middle, half its width, its foot and how far it rises. */
const oval = (middle, half, foot, rise) => (u) => foot + rise * Math.sqrt(Math.max(0, 1 - ((u - middle) / half) ** 2));

/** The youth welfare office beside the town hall: a plastered house under a steep red hipped roof, with a long flat dormer toward the street and a wide one flush with the wall behind. */
export function jugendamt() {
  const b = house(440939.898, 5742216.176, 95.68), { block, plane, wall } = b, W = 15.81, D = 10.59;
  const PLASTER = "#e6dfd0", STONE = "#b4ada0", TILE = "#a5563f", TIN = "#8b908e", SLATE = "#5a5f63", LEAF = "#eceae4", foot = 6.85, over = 0.4, top = 12.65;
  block(0, W, 0, D, 0, 7.05, PLASTER);
  const r = b.saddle({ x0: -over, x1: W + over, front: [-over, foot], back: [D + over, foot], top: [5.25, top], hipL: { z: foot, x: 4.1 }, hipR: { z: foot, x: 11.95 }, wall: PLASTER, tile: TILE });
  b.gutter(-over, W + over, -over, foot); b.gutter(-over, W + over, D + over + 0.06, foot); for (const x of [-over, W + over + 0.06]) block(x - 0.1, x + 0.04, -over, D + over, foot - 0.1, foot + 0.02, ZINC);

  const window = (f, u, w, z0, z1, more) => f.win(u, w, z0, z1, { bar: 0.3, sur: STONE, st: 0.09, sd: 0.04, sill: true, frame: LEAF, ...more });
  // Toward the street: two rows of tall windows, and the vents of the cellar
  const f = wall([0, 0], [W, 0]); f.box(0, W, 0, 0.75, 0.04, shade(PLASTER, -22));
  for (const u of [1.6, 3.85, 7.4, 8.95, 10.7, 12.45, 13.95]) { window(f, u, 0.85, 1.3, 3.1); window(f, u, 0.85, 4.5, 6.2); }
  for (const u of [8.95, 10.8, 12.35, 14]) f.box(u - 0.4, u + 0.4, 0.05, 0.36, 0.055, PANE, { windows: "glass" });
  // The long dormer stands almost over the wall, behind a strip of tiles
  const e = b.shed({ at: r.atF, x0: 3.55, x1: 12.15, y: 0.25, foot: 7.2, eaves: 9.55, top: 10.2, wall: PLASTER, tile: TIN });
  for (const x of [4.95, 6.95, 8.85, 10.85]) window(e, x - 3.55, 0.85, 7.75, 9.2, { sill: false });

  // Behind, the wall goes on up into the roof
  const g = wall([W, D], [0, D]), back = line([D + 0.25, 9.6], [7.6, 10.05]); block(2.2, 13.4, 7, D, 7, 9.5, PLASTER);
  plane(rect(2.05, 13.55, 7.6, D + 0.25), 9.42, ([, y]) => back(y), TIN, TIN);
  for (const [u, w, z0, z1] of [[5.05, 1.1, 8, 9.25], [6.95, 0.85, 8, 9.25], [11.35, 1.3, 8, 9.25], [5.05, 0.85, 5, 6.45], [6.95, 0.85, 5, 6.45], [10, 0.5, 5, 6.4], [12.65, 1.3, 5, 6.45], [5.05, 0.85, 2.1, 3.55], [6.95, 0.85, 2.1, 3.55], [10, 0.42, 2.1, 3.5], [12.65, 1.3, 2.1, 3.55]]) window(g, u, w, z0, z1, w < 0.6 ? { cols: 1, bar: 0 } : {});

  // North: a dormer under a round tin hood
  const n = wall([W, 0], [W, D]); window(n, 5.4, 0.8, 1.7, 2.75); window(n, 5.45, 0.8, 4.45, 6); window(n, 8.25, 0.8, 4.45, 6); n.box(7.1, 7.35, 2.3, 2.5, 0.2, LEAF);
  block(14, W - 0.1, 4.6, 6.2, 7, 9.4, SLATE); const h = wall([W - 0.1, 4.6], [W - 0.1, 6.2]); h.win(0.8, 1.1, 7.95, 9.3, { frame: LEAF, bar: 0.3, d: 0.03 });
  h.under(-0.18, 1.78, 9.35, oval(0.8, 0.98, 9.4, 0.62), 10, 0.22, "#c9ccca", { back: -2.1 });
  // South: a dormer under a pointed slate roof
  const s = wall([0, D], [0, 0]); window(s, 5.55, 0.8, 4.65, 6.2);
  // The way in is on this side, under a round glass canopy on white posts
  s.box(4.3, 6.4, 0, 0.95, 1.3, "#bdb6ab", { back: 0 }); s.box(4.6, 6.1, 0, 0.72, 1.65, "#bdb6ab", { back: 1.3 }); s.door(5.35, 1, 0.95, 3, "#dfe0dc", { pane: PANE, over: 0.5 });
  for (const u of [4.35, 6.35]) for (const d of [0.12, 0.7, 1.28]) s.box(u - 0.04, u + 0.04, 0.95, 2.75, d, LEAF, { back: d - 0.08 });
  s.under(4.25, 6.45, 2.72, oval(5.35, 1.12, 2.8, 0.7), 10, 1.28, "#b9c3c8", { back: 0, windows: "glass" }); s.under(4.25, 6.45, 2.7, oval(5.35, 1.12, 2.84, 0.7), 10, 1.36, LEAF, { back: 1.28 });
  block(0.35, 2, 4.3, 5.85, 7.4, 9.15, LEAF); wall([0.35, 5.85], [0.35, 4.3]).win(0.775, 1.15, 7.9, 9.05, { frame: LEAF, bar: 0.3, d: 0.03 });
  b.saddle({ x0: 0.15, x1: 2.05, front: [4.1, 9.1], back: [6.05, 9.1], top: [5.075, 10], hipL: { z: 9.1, x: 1.15 }, wall: LEAF, tile: SLATE, base: 9 });
  b.chimney(9.3, 6.3, 0.5, 0.5, 11, 12.55, "#c9c6be");
  return { id: "w257514879", zero: 93.16, name: "Jugendamt", shapeSources: sources(257514879), notes: `${HEIGHTS} The number, size and place of the windows and dormers are measured. How the windows are divided is estimated, and so are the door and the shape of its canopy, which the photos show only roughly. The plants on the walls are left out.`, sections: b.out };
}

/** The shops and flats on Ruggestraße, only called "Haus" because people live there: five fronts in white, terracotta and brick under four red roofs with their ridges toward the street, flat strips between them, and one long canopy over the shop windows. */
export function ruggestrasse_ladenzeile() {
  const b = house(441019.7, 5742148.2, 51.8), { add, block, facet, plane, roof, wall } = b, W = 34.4;
  const WHITE = "#ecebe6", TERRA = "#bd8c70", BRICK = "#94523f", TILE = "#a5563f", FLAT = "#7b8180", SEAM = "#666c6c", FRAME = "#83878a", DARK = "#33393f", BASE = "#d9d6ce", RAIL = "#a3a8aa";
  const low = 12.5, strip = 12.62;

  // The ground floor with its bays, a little in front of the walls behind it, and the shop windows
  const street = [[0, -0.03], [3.2, -0.03], [3.79, -0.51], [5.65, -0.65], [8.92, -0.65], [9.49, -0.5], [10.29, 0.17], [11.66, 0.15], [12.77, 1.17], [16.93, 1.17], [16.93, 0.05], [23.68, 0.05], [25.52, -1.87], [25.52, -2.33], [28.82, -2.33], [30.03, -3.49], [32.72, -3.47], [33.93, -2.26], [W, -2.26]];
  add([...street, [W, 2], [0, 2]], 0, 3, BASE);
  for (const [i, p] of street.slice(0, -1).entries()) { const f = wall(p, street[i + 1]), n = Math.round(f.long / 1.3); if (f.long > 1.1) f.shop(0.12, f.long - 0.12, 0.12, 2.72, { n, frame: FRAME, over: 0.5 }); }

  // The walls, plaster and brick by turns toward the street and brick behind. They stand on the ground, because the sign of a shop only hangs on a wall that does. The corner at 1.2 keeps one away from the left end, where the house next door stands in front
  add([[0, 0], [1.2, 0], [5.3, 0], [5.3, -0.62], [8.95, -0.62], [8.95, 2], [0, 2]], 0, 8.95, WHITE); add([[0, 1.9], [8.95, 1.9], [8.95, 13.1], [4.06, 13.1], [4.06, 11.62], [0.4, 11.62], [0.4, 13.1], [0, 13.1]], 0, 8.95, BRICK); wall([0, 13.1], [0, 0]).box(0, 13.1, 0, 8.95, 0.03, WHITE);
  block(8.29, 17, 1.2, 3, 0, 11.88, WHITE); block(9.4, 15.8, 1.2, 3, 11.8, 12.5, WHITE); add([[8.29, 2.9], [17, 2.9], [17, 13.1], [13.35, 13.1], [13.35, 14.6], [8.29, 14.6]], 0, 12.4, BRICK);
  block(17.9, 25.6, 0.08, 3, 0, 11.88, TERRA); block(17.9, 24.3, 0.08, 3, 11.8, 12.5, TERRA); block(17, 18, 0.08, 3, 0, 11.35, TERRA); add([[17, 2.9], [26.3, 2.9], [26.3, 13.65], [21.1, 13.65], [21.1, 14.65], [17, 14.65]], 0, 12.4, BRICK);
  add([[25.55, -2.3], [29, -2.3], [29, -1.7], [W, -1.7], [W, 2], [25.55, 2]], 0, 8.4, BRICK); add([[25.55, 1.9], [W, 1.9], [W, 13.1], [34, 13.1], [34, 11.62], [30.4, 11.62], [30.4, 13.1], [25.55, 13.1]], 0, 8.4, BRICK); wall([W, -1.7], [W, 13.1]).box(0, 14.8, 0, 8.4, 0.03, WHITE);

  // Four roofs, two of them with hips toward the street
  const r1 = roof({ y0: 0, y1: 13.2, left: [-0.12, 8.98], right: [7.2, 12.7], top: [5.4, 14.5], wall: BRICK, tile: TILE });
  roof({ y0: 1.1, y1: 14.7, left: [9.4, low], right: [15.8, low], top: [12.6, 15.8], front: { z: low, y: 4 }, wall: BRICK, tile: TILE });
  roof({ y0: -0.02, y1: 13.75, left: [17.9, low], right: [24.3, low], top: [21.1, 15.8], front: { z: low, y: 3.3 }, wall: BRICK, tile: TILE });
  roof({ y0: -1.7, y1: 13.1, left: [26.9, 12.78], right: [W + 0.12, 8.36], top: [28.4, 14.25], wall: BRICK, tile: TILE });
  // Where a bay stands in front, the roof comes farther down and has a little gable of its own
  const down = r1.R, up = line([25.5, 11.38], [28.4, 14.25]);
  plane(rect(7.1, 9.02, -0.63, 1.75), 8.8, ([x]) => down(x), WHITE, TILE); plane(rect(5.2, 7.1, -0.63, 0.02), 8.8, ([x]) => down(7.1) - (7.1 - x), WHITE, TILE);
  plane(rect(25.48, 27.1, -2.31, 0.8), 8.3, ([x]) => up(x), BRICK, TILE); plane(rect(27.1, 29.1, -2.31, -1.7), 8.3, ([x]) => up(27.1) - (x - 27.1), BRICK, TILE); plane(rect(27.1, 28.4, -1.7, 0), 8.3, ([x]) => up(x), BRICK, TILE);
  plane(rect(16.95, 17.9, -0.02, 1.8), 11, ([x]) => low - (17.9 - x), TERRA, TILE);

  // The flat strips between them, each ending in a small slope of tiles over the street
  for (const [x0, x1, y0, y1] of [[7.15, 9.5, 1.15, 13.2], [15.7, 18, 1.15, 14.65], [24.2, 26.95, 0.02, 13.7]]) {
    block(x0, x1, y0 + 0.65, y1, 11.9, strip, BRICK, { roofColor: FLAT }); plane(rect(x0 + 0.3, x1, y0 - 0.05, y0 + 0.75), 11.8, ([, y]) => strip - 0.72 + (y - y0) * 1.03, TILE, TILE);
    for (let y = y0 + 1.5; y < y1; y += 0.9) block(x0 + 0.08, x1 - 0.08, y, y + 0.09, strip - 0.05, strip + 0.03, SEAM);
  }
  block(8.29, 9.5, 13.2, 14.65, 11.9, strip, BRICK, { roofColor: FLAT });
  // A glass box on one ridge and a light well on another
  block(19.95, 21.5, 5.5, 8.1, 14, 16.2, DARK, { roofColor: WHITE, windows: "glass" }); block(20.15, 21.3, 5.7, 7.9, 16.15, 16.25, DARK, { windows: "glass" }); block(21.1, 21.6, 5.4, 8.2, 14.5, 16.12, TILE);
  block(5.1, 6.05, 3.7, 4.95, 13.4, 14.95, WHITE); block(5.27, 5.88, 3.87, 4.78, 14.9, 15, DARK);

  // White: a gable with wide windows, and a narrow bay
  const set = { frame: FRAME, d: 0.03 }, a = wall([0, 0], [7.2, 0]); a.shape([[0, 9.02], [5.4, 14.42], [7.2, 12.62]], 8.9, 0.02, WHITE); a.win(3, 3.9, 4.85, 6.35, { ...set, cols: 4 }); a.win(3.05, 2.2, 7.65, 9.2, set);
  a.verge([[-0.12, 8.98], [5.3, 14.4]], 0.1, WHITE, TILE); const bay = wall([5.3, -0.62], [8.95, -0.62]); for (const [z0, z1] of [[4, 5.25], [6.7, 8], [9.55, 10.9]]) bay.win(1.85, 0.95, z0, z1, { ...set, cols: 1 });
  // White: double windows on the left, and balconies one over another on the right
  const c = wall([8.95, 1.2], [17, 1.2]); for (const [z0, z1] of [[4.75, 6.15], [7.7, 9.2], [10.4, 11.85]]) c.win(1.75, 2.2, z0, z1, set);
  for (const z of [4.3, 7, 9.9]) { c.win(5, 1.5, z, z + 1.95, { ...set, bar: 0 }); c.box(4, 6, z - 0.16, z, 0.5, BASE, { back: 0 }); c.box(4, 6, z + 0.05, z + 0.98, 0.5, RAIL, { back: 0.44 }); for (const u of [4, 5.95]) c.box(u, u + 0.05, z, z + 0.98, 0.46, RAIL, { back: 0 }); }
  // Terracotta: a tall dark strip of glass with round ends, and three windows
  const e = wall([17, 0.08], [25.55, 0.08]); e.under(2, 4.2, 11.4, oval(3.1, 1.1, 11.4, 0.6), 8, 0.08, DARK); e.box(2, 4.2, 3.4, 11.4, 0.08, DARK);
  for (let i = 0; i < 6; i++) for (const u of [2.12, 3.16]) e.box(u, u + 0.92, 3.6 + i * 1.32, 4.8 + i * 1.32, 0.1, i > 3 ? "#7e8e98" : PANE, { windows: "glass" });
  for (const [z0, z1] of [[5.1, 6.45], [7.95, 9.3], [10.6, 11.95]]) e.win(6.65, 1.35, z0, z1, set);
  // Brick: a bay with a strip of small panes on its left side, and four wide windows beside it
  const side = wall([25.55, 0.08], [25.55, -2.3]); side.box(0.35, 2.05, 3.9, 11, 0.09, DARK); for (let i = 0; i < 8; i++) for (const u of [0.47, 1.26]) side.box(u, u + 0.68, 4.05 + i * 0.86, 4.8 + i * 0.86, 0.112, "#93a3ac", { windows: "glass" });
  const d = wall([25.55, -2.3], [29, -2.3]); for (const [z0, z1] of [[4.1, 5.35], [6.75, 8], [9.35, 10.6]]) d.win(1, 1.15, z0, z1, { ...set, sill: true, sillColor: BASE });
  const g = wall([29, -1.7], [W, -1.7]); for (const u of [1.15, 2.95]) for (const [z0, z1] of [[4.75, 6.3], [7.65, 9.05]]) g.win(u, 1.35, z0, z1, { ...set, cols: 1 }); g.box(1.95, 2.15, 4.2, 9.9, 0.08, shade(BRICK, 26));
  g.verge([[0, 13.67], [W - 29 + 0.12, 8.36]], 0.1, shade(BRICK, 20), TILE);

  // The canopy: a white edge that follows the fronts, with tiles sloping up to the wall
  const edge = [[-0.3, -1], [0.2, -1.6], [9, -1.6], [10, -0.4], [16, -0.4], [16.7, -0.95], [19, -0.95], [19.8, -1.6], [23.8, -1.6], [25.8, -3.7], [33.3, -3.7], [34.5, -2.4]];
  /** Where the tiles over a corner of the edge meet the wall. At the right end that is nearer. */
  const inner = ([x, y]) => { const to = x > 34 ? -1.66 : y + 1.6; return [x, to, 3.5 + (0.58 * (to - y)) / 1.6]; };
  add([...edge, [34.5, -1.6], [25.8, -1.6], [23.8, 0.2], [17, 0.2], [17, 1.3], [8.9, 1.3], [8.9, 0.1], [-0.3, 0.1]], 3, 3.45, WHITE);
  for (const [i, p] of edge.slice(0, -1).entries()) { const q = edge[i + 1], f = wall(p, q); f.box(-0.05, f.long + 0.05, 2.95, 3.6, 0.1, WHITE, { back: -0.12 }); if (i) facet([[...p, 3.5], [...q, 3.5], inner(q), inner(p)], 3.4, WHITE, TILE); }
  block(25.8, W, -2.15, -1.65, 3.4, 4.08, TILE); block(16, 17.05, 0.6, 1.25, 3.4, 4.08, TILE); block(13.35, 15, -1.45, 0.4, 2.95, 4.75, WHITE);

  // Behind: brick with wide windows, and white balconies
  const m = wall([W, 13.1], [0, 13.1]), rear = (x0, x1, y, z0, z1, n = 2) => wall([x1, y], [x0, y]).win((x1 - x0) / 2, x1 - x0, z0, z1, { ...set, cols: n });
  rear(26.6, 29.1, 13.1, 5, 6.4, 3); rear(26.6, 29.1, 13.1, 7.95, 9.15, 3); for (const [z0, z1] of [[4.3, 5.6], [7.1, 8.5], [10, 11.4]]) rear(22, 25, 13.65, z0, z1, 3);
  rear(10.7, 13, 14.6, 3.5, 4.8); rear(10.7, 13, 14.6, 9.7, 10.6); rear(5.2, 8, 13.1, 5, 6.3, 3); rear(5.2, 8, 13.1, 7.75, 8.95, 3);
  for (const [x0, x1] of [[30.4, 34], [0.4, 4.06]]) { block(x0, x1, 11.5, 13.2, 5.05, 5.25, BASE); m.box(W - x1, W - x0, 5.05, 6.45, 0.1, WHITE, { back: 0 }); rear(x0 + 0.5, x1 - 0.5, 11.62, 5.3, 7.5, 3); }
  for (const [x0, x1, y, floors] of [[17.3, 21, 14.65, [5.8, 8.4]], [13.4, 17.1, 13.1, [5, 7.6]]]) for (const z of floors) { block(x0, x1, y, 15.7, z, z + 0.18, BASE); wall([x1, 15.7], [x0, 15.7]).box(0, x1 - x0, z, z + 1.2, 0.08, WHITE, { back: 0 }); for (const x of [x0, x1 - 0.08]) block(x, x + 0.08, y, 15.7, z, z + 1.2, WHITE); rear(x0 + 0.6, x1 - 0.6, y, z + 0.2, z + 2.2, 3); }
  return { id: "w346630577", zero: 90.73, name: "Haus", brick: BRICK, shapeSources: sources(346630577), notes: `${HEIGHTS} The fronts, the back, the canopy and their windows are measured. The shop windows under the canopy and how the other windows are divided are estimated.`, sections: b.out };
}

/** Where the hall and the room beside it start on the state's grid, and how it is turned. */
const KREUZKIRCHE = [445035.587, 5739037.664, 93.69];
/** The hall south of the church in Stromberg: brick under a pale band and a slate roof with many faces, three wide gates, and a pergola whose beams spread like a fan. A roofed way leads from it along the church. */
export function kreuzkirche_anbau() {
  const b = house(...KREUZKIRCHE), { add, block, facet, plane, wall } = b;
  const BRICK = "#a3674e", BAND = "#e8e6dc", SLATE = "#6a6d71", EDGE = "#d9d7ce", GATE = "#465560", WHITE = "#efeee9", BEAM = "#d2cfc6", FLAT = "#8d908b";
  const walls = [[-6.18, 4.82], [-0.94, 0.02], [13.47, 0], [14.25, -0.64], [15.6, -2.17], [19.96, -2.77], [20.2, -0.95], [21.06, 5.35], [3.81, 7.4], [4.17, 13.97], [-1.98, 14.27], [-2.43, 13.62]];
  add(walls, 0, 3.2, BRICK); add(walls, 3.2, 5.2, BAND);

  // The roof, as triangles between its eaves and its ridges
  const S = [-6.45, 4.95, 5.2], E = [-1.05, -0.3, 5.2], N = [13.4, -0.3, 5.25], H = [17.75, -2.65, 7.25], T = [20.35, -3, 5.7], P = [21.05, 5.55, 5.6], W = [4.3, 7.75, 5.5], X = [4.35, 14.2, 5.55], Y = [-2.3, 14.45, 5.55], a = [1.3, 4, 7.75], c = [-1.2, 6.2, 8.1], d = [0.1, 11.2, 7.45], g = [18.2, 2.8, 7.1];
  for (const face of [[S, E, c], [E, a, c], [S, c, Y], [c, d, Y], [Y, d, X], [d, X, W], [d, W, c], [W, a, c], [a, W, g], [W, P, g], [E, N, g], [E, g, a], [g, H, T], [g, T, P]]) facet(face, Math.min(...face.map((p) => p[2])) - 0.18, shade(SLATE, -18), SLATE);
  // Toward the church it ends in one more face over a wall that turns
  const up = facet([N, H, g], 5.1, WHITE, SLATE); plane([N, [14.3, -0.95], [15.55, -2.35], H], 5.1, up, WHITE, SLATE);

  // The front with three gates, under a dark window in the roof
  const f = wall([-2.43, 13.62], [-6.18, 4.82]); for (const [u0, u1] of [[1.45, 3.65], [4.05, 6.2], [6.65, 9.2]]) f.shop(u0, u1, 0.3, 2.86, { n: 2, frame: WHITE, pane: GATE }); f.box(1.2, 9.4, 2.86, 3.12, 0.4, WHITE);
  for (const u of [3.85, 6.42]) f.box(u - 0.16, u + 0.16, 0, 2.86, 0.3, WHITE); f.box(4.25, 6.5, 3.9, 5.78, 0.42, "#2f353b", { back: -1.6, windows: "glass" });
  const at = (u, d, z) => [...f.at(u, d), z], top = [at(5.375, -0.95, 7.1), at(5.375, -3, 7.1)];
  facet([at(4.1, 0.55, 5.72), at(6.65, 0.55, 5.72), top[0]], 5.6, EDGE, SLATE); for (const u of [4.1, 6.65]) facet([at(u, 0.55, 5.72), top[0], top[1], at(u, -1.2, 5.72)], 5.6, EDGE, SLATE);
  block(-3.4, -1.95, 13.62, 14.7, 0, 4.35, BRICK); block(-3.48, -1.87, 13.54, 14.78, 4.35, 4.55, WHITE);
  const e = wall([0, 0], [13.47, 0]); e.door(4.65, 1.7, 0.75, 3, "#dcdad1", { leaves: 2 }); e.win(8.9, 2.6, 1.45, 2.65, { cols: 3, frame: WHITE });

  // The pergola: beams that lean outward and turn step by step, from the wall to an arc
  const arc = [[19.9, 8.9], [17.5, 9.3], [15, 10.2], [12.7, 11.2], [11, 12.3], [9.8, 13.2], [8.3, 14.8], [6.6, 16.8]], long = 15.9;
  /** A beam from p to q, each with the height of its top. */
  const beam = (p, q, wide) => { const f = wall(p.slice(0, 2), q.slice(0, 2)); f.verge([[0, p[2]], [f.long, q[2]]], wide - 0.05, BEAM, BEAM, { thick: 0.2, lift: 0 }); };
  for (let s = 0; s <= 21.6; s += 0.72) {
    const from = s < long ? [19.95 - s, 5.5 + s * 0.121] : [4.15, 7.6 + s - long], turn = ((91 - 2.5 * Math.min(s, 17)) * Math.PI) / 180, [dx, dy] = [Math.cos(turn), Math.sin(turn)];
    // It ends where it crosses the arc
    for (const [k, p] of arc.slice(0, -1).entries()) { const [ex, ey] = [arc[k + 1][0] - p[0], arc[k + 1][1] - p[1]], det = dx * ey - dy * ex, far = ((p[0] - from[0]) * ey - (p[1] - from[1]) * ex) / det, on = ((p[0] - from[0]) * dy - (p[1] - from[1]) * dx) / det; if (on >= 0 && on <= 1) beam([...from, 5.42], [from[0] + dx * far, from[1] + dy * far, 4.8], 0.12); }
  }
  const inner = [[4.6, 14], [7.2, 11.5], [9.8, 9.3], [13.6, 7.5]], outer = arc.map(([x, y]) => [x - 0.25, y - 0.45]);
  for (const [line, z] of [[inner, 4.98], [outer, 4.66]]) for (let i = 0; i + 1 < line.length; i++) beam([...line[i], z], [...line[i + 1], z], 0.14);
  for (const [[x, y], z] of [...[1, 2].map((i) => [inner[i], 4.8]), ...[0, 2, 4, 7].map((i) => [outer[i], 4.5])]) block(x - 0.08, x + 0.08, y - 0.08, y + 0.08, 0, z, BEAM);
  for (const [x, y, z] of [[7.9, 12.8, 4.96], [7.4, 11.2, 5.06], [9.5, 8.5, 5.24], [13.9, 9, 5.03], [17.3, 8.6, 5]]) block(x - 0.18, x + 0.18, y - 0.18, y + 0.18, z, z + 0.18, WHITE);

  // The roofed way toward the church
  const way = [[20.35, 5.6], [30.63, 4.02], [30.39, 2.03], [35.2, 1.4], [35.75, 6.85], [31.09, 7.5], [20.54, 8.89]]; add(way, 5.2, 5.72, WHITE, { roofColor: FLAT });
  for (const [x, y] of [[21, 8.6], [24.4, 8.15], [27.8, 7.7], [31.1, 7.25], [24.2, 5.2], [27.5, 4.75]]) block(x - 0.09, x + 0.09, y - 0.09, y + 0.09, 0, 5.2, WHITE);
  const notes = `${HEIGHTS} The state's plain 3D model shows this roof about two meters too low, so the mesh and the photos were followed.`, about = { zero: 151.6, name: "Kreuzkirche, Anbau", brick: BRICK };
  const small = house(...KREUZKIRCHE); small.add([[30.39, 2.03], [29.59, -4.09], [30.26, -4.19], [33.74, -4.69], [34.53, -4.2], [35.27, 1.38]], 0, 6, BAND, { roofColor: FLAT });
  return [
    { id: "w931362193", ...about, shapeSources: sources(931362193), notes: `${notes} The beams of the pergola are measured one by one only near its middle, and its posts, the posts of the roofed way and how gates and windows are divided are estimated.`, sections: b.out },
    { id: "w931362194", ...about, shapeSources: sources(931362194), notes: `${notes} Its walls can't be seen well in the photos, so they are left plain.`, sections: small.out },
  ];
}

/** A home on Zur Axt, only called "Haus" because people live there: red brick under a gray gabled roof. Behind the house, the roof goes on over a balcony two meters deep. The state's 3D model cuts every roof off at the walls in the land register, so the map had only a narrow strip of that side, and the roof seemed to have a single slope. */
export function zur_axt_30() {
  const b = house(441893.456, 5742081.317, 138.18), { add, block, chimney, gutter, plane, wall } = b, W = 11.22, D = 7.86, BACK = 9.75, WING = W - 0.3;
  const BRICK = "#743825", TILE = "#55585c", MOSS = "#6c6a68", SLATE = "#4a4d52", EDGE = "#c9c8c4", WHITE = "#e6e6e2", FRAME = "#eceae4";
  const foot = [0, 2.75], ridge = [6.76, 6.83], end = [BACK, 4.96], front = line(foot, ridge), back = line(ridge, end), thick = 0.2, below = (y) => back(y) - thick / 2;
  // The left part of the front stands farther back, and the roof ends there with it
  const LEFT = 4.55, NOTCH = 1.21, plan = (y) => [[LEFT, 0], [W, 0], [W, y], [0, y], [0, NOTCH], [LEFT, NOTCH]];
  add(plan(D), 0, 2.6, BRICK); plane(plan(ridge[0]), 2.5, ([, y]) => front(y), BRICK, TILE); add(rect(0, W, ridge[0], D), 2.5, below(ridge[0]), BRICK, { roof: "slope", rise: below(ridge[0]) - below(D), toward: [0, 1] });
  // Behind, the roof is only as thick as its boards. The gable toward the side street goes on under it, and the other side is open
  add(rect(0, W, ridge[0], BACK), end[1] - thick, ridge[1], EDGE, { roof: "board", rise: ridge[1] - end[1], toward: [0, 1], roofColor: MOSS });
  plane(rect(WING, W, D - 0.05, BACK - 0.05), 0, ([, y]) => below(y), BRICK);
  wall([W, 0], [W, 1]).verge([foot, ridge, end], 0.12, EDGE, TILE, { thick }); wall([0, 0], [0, -1]).verge([[-BACK, end[1]], [-ridge[0], ridge[1]], [-NOTCH, front(NOTCH)]], 0.12, EDGE, TILE, { thick });
  gutter(LEFT, W + 0.1, -0.05, foot[1]); gutter(-0.1, LEFT, NOTCH - 0.05, front(NOTCH)); gutter(-0.1, W + 0.1, BACK + 0.1, end[1]);
  chimney(6.75, 4.3, 1.35, 0.8, 5, 7.5, SLATE, "#c9c6be");

  // The balcony runs along the whole back, with white panels between its posts
  const RAIL = BACK - 0.1; block(0, WING, D - 0.05, RAIL, 2.42, 2.75, WHITE);
  for (const [f, n] of [[wall([WING, RAIL], [0, RAIL]), 3], [wall([0, RAIL], [0, D]), 1]]) {
    f.box(0, f.long, 3.02, 3.75, -0.01, WHITE, { back: -0.05 }); for (let i = 0; i < n; i++) { const u = (i * f.long) / n; f.box(u, u + 0.08, 2.7, 3.8, 0, FRAME, { back: -0.08 }); }
  }
  const window = (f, u, w, z0, z1, more) => f.win(u, w, z0, z1, { frame: FRAME, sill: true, sillColor: EDGE, ...more }), rear = wall([WING, D], [0, D]);
  window(rear, 1.6, 1.6, 3.6, 4.95); window(rear, 4.2, 0.95, 2.8, 4.95, { sill: false }); window(rear, 6.2, 2, 3.6, 4.95); window(rear, 9.3, 1.4, 3.6, 4.95);
  window(rear, 1.7, 1.6, 0.9, 2.25); window(rear, 5.4, 2.6, 0.08, 2.25, { cols: 3, sill: false }); window(rear, 9.2, 1.6, 0.9, 2.25);
  // The way in, under a flat canopy
  const f = wall([LEFT, 0], [W, 0]); block(4.75, 7.75, -1.05, 0.02, 2.08, 2.22, WHITE); f.box(0.7, 2.6, 0, 0.12, 0.9, "#b4ada0", { back: 0 });
  f.door(1.5, 1, 0.12, 2.06, FRAME, { pane: PANE }); window(f, 4.8, 1.6, 0.95, 2.25); window(wall([0, NOTCH], [LEFT, NOTCH]), 2.2, 1.9, 0.95, 2.4);
  return { id: "w348389901", zero: 86.43, brick: BRICK, name: "Haus", shapeSources: sources(348389901), notes: `${HEIGHTS} The ridge has the height of the state's 3D model LoD2. The roof, the balcony, the chimney and the canopy are measured. Windows and doors lie in the shade in every photo, so they are estimated, and so are the posts of the balcony. The low roofs that join the house in the garden and at its side are left out.`, sections: b.out };
}

/** The gym of the Gesamtschule at Bultstraße: a tall hall between white pillars, with glass along both sides, and the low rooms that wrap around two of its sides. They are two buildings on the map, and are drawn together so that they look like one. */
export function turnhalle_bultstrasse() {
  const SEA = 87.5, GYM = site(441317.16, 5742121.01, -27.1155, SEA), W = 27.95, D = 15.85, BRICK = "#a98b80", FASCIA = "#dcded9", GRAVEL = "#85796b", FRAME = "#dfe1dd", SKY = "#5f6e76", DOME = "#dfe5e6";
  // The two roofs with their raised edges, the foot of the hall's white band, and the white band of the low rooms
  const HIGH = 7.31, HIGH_EDGE = 0.26, BAND = 5.5, LOW = 3.28, LOW_EDGE = 0.18, LOW_BAND = 0.55;
  const wallsOf = (b, ring) => ring.map((p, i) => b.wall(p, ring[(i + 1) % ring.length]));
  const gym = GYM.draw(), hall = rect(0, W, 0, D), [south, east, north, west] = wallsOf(gym, hall);
  gym.add(hall, 0, BAND + 0.05, BRICK); gym.flat(inset(hall, -0.1), HIGH, FASCIA, { base: BAND, roof: "#8d918f", edge: WHITE, high: HIGH_EDGE, fascia: 0.36, out: 0.06, thick: 0.35 });
  gym.lights([4.45, 13.95, 23.55].flatMap((x) => [5, 11].map((y) => [x, y])), 1.3, 1.3, HIGH - HIGH_EDGE, { glass: DOME, high: 0.35 });
  // Pillars stand in front of the walls and end halfway up the white band. Between those of the long sides everything is glass, down to a sill or to the low roof.
  const HALF = 0.2, BAY = 5.41, bays = [0, 1, 2, 3, 4, 5].map((i) => 0.45 + i * BAY), pillars = (f, spots, foot) => { for (const u of spots) f.box(u - HALF, u + HALF, foot, 6.35, 0.36, WHITE); };
  pillars(south, bays, 0); pillars(north, bays, LOW - 0.1); pillars(east, [5.15, 10.5], 0); pillars(west, [5.35, 10.7], 0);
  for (const u of bays.slice(0, -1)) for (const [f, sill] of [[south, 1.05], [north, LOW + 0.12]]) { const from = u + HALF, to = u + BAY - HALF; f.shop(from, to, sill, BAND, { n: 4, over: 0.62, frame: FRAME, pane: SKY, d: 0.03, t: 0.07 }); f.box(from, to, sill - 0.14, sill, 0.2, WHITE); }

  const low = GYM.draw(), ring = [[W, 0.95], [33.1, 0.95], [33.1, 11.1], [30.5, 11.1], [30.5, 20.63], [0, 20.63], [0, D], [W, D]], [end, front, , court, yard] = wallsOf(low, ring);
  low.flat(ring, LOW, BRICK, { roof: GRAVEL, edge: WHITE, high: LOW_EDGE, fascia: LOW_BAND, out: 0.06 }); low.block(W, 28.15, D, 20.4, 3, LOW, WHITE); low.block(W, 30.5, 11, 11.2, 3, LOW, WHITE);
  low.lights([[3.9, 18.5], [7.9, 18.5], [11.9, 18.5], [19.5, 18.6], [26.5, 16.7], [30.7, 5.35]], 0.75, 0.75, LOW - LOW_EDGE, { glass: DOME, high: 0.25 });
  // High strips of windows over a white band, toward the bicycles and toward the yard
  for (const [f, u0, u1] of [[front, 1.9, 9.6], [yard, 6.4, 14]]) { f.shop(u0, u1, 2.28, LOW - LOW_BAND, { n: 8, frame: FRAME, d: 0.03, t: 0.07 }); f.panel(u0, u1, 1.85, 2.28, WHITE, 0.05); }
  const door = (f, u, w, leaves) => f.door(u, w, 0.2, 2.4, FRAME, { pane: PANE, leaves, d: 0.05 });
  court.shop(1.3, 6.5, 1.05, 2.45, { n: 5, frame: FRAME, d: 0.04 }); door(court, 0.7, 1, 1); door(court, 8.2, 1.9, 2); door(end, 0.95, 1, 1); door(yard, 4.3, 1.9, 2);
  yard.canopy(2.4, 6.2, 2.75, 1.6, "#a3abad", { thick: 0.14 }); for (const u of [2.6, 6]) yard.post(u, 1.45, 0, 2.65, "#6d7376", 0.06);

  const about = (way, s) => ({ id: `w${way}`, zero: SEA, brick: BRICK, name: "Gesamtschule Oelde, Turnhalle", shapeSources: sources(way), notes: `${HEIGHTS} Pillars, bands, strips of windows and roof lights are measured. Estimated are the color of the brick, how glass is divided, the doors, the posts of the canopy and what trees hide. The roof that led to the school in 2019 is gone in 2026.`, sections: s.out });
  return [about(348383654, gym), about(1347049516, low)];
}
