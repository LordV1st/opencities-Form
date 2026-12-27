// Six houses along Lange Straße, Oelde's old main street and now its pedestrian zone.
import { HEIGHTS, house, SHUT, sources } from "./oelde-altstadt.mjs";

/** A dormer with a gable to the side. `at` says where the main roof has a given height, and `front` is the x of the dormer's face. */
function dormer(b, { at, front, y0, y1, eaves, top, wall: color, tile, edge = "#5c5a58", win }) {
  const s = Math.sign(front - at(top)), m = (y0 + y1) / 2, x = front + s * 0.18;
  b.block(Math.min(front, at(eaves)), Math.max(front, at(eaves)), y0, y1, eaves - 2, eaves, color);
  for (const y of [y0 - 0.12, y1 + 0.12]) b.facet([[x, y, eaves - 0.08], [x, m, top], [at(top) - s * 0.2, m, top], [at(eaves) - s * 0.2, y, eaves - 0.08]], eaves - 0.2, edge, tile);
  const f = s > 0 ? b.wall([front, y0], [front, y1]) : b.wall([front, y1], [front, y0]), w = f.long;
  f.shape([[0, eaves], [w / 2, top - 0.15], [w, eaves]], eaves - 0.3, 0.19, color); f.win(w / 2, win?.w ?? w * 0.62, eaves - (win?.high ?? 1.15), eaves - 0.02, { cols: 2, d: 0.2, ...win });
}

/** Lange Straße 10: cream plaster, a gable with scrolls and a tall head, and a dark canopy over the shop. */
export function lange_strasse_10() {
  const b = house(440999.0, 5741910.06, 92.92), { block, add, roof, wall } = b;
  const CREAM = "#dfd8ca", LINE = "#cfc7b7", WHITE = "#efeeea", STONE = "#cec7ba", DARK = "#484b50", W = 10.78, G = 0.14;
  add([[0, 0], [W, 0], [10.57, 13.26], [9.83, 13.21], [8.9, 18.06], [7.81, 18.0], [7.85, 22.76], [0.55, 22.95]], 0, 7.3, CREAM); add([[0.6, 22.9], [4.65, 22.85], [4.55, 25.36], [0.67, 25.51]], 0, 5.8, CREAM, { roofColor: "#5c6064" });
  roof({ y0: 0.25, y1: 13.6, left: [-0.3, 7.35], right: [9.8, 8.0], top: [5.1, 12.2], wall: CREAM, tile: "#8b8883", tileRight: "#56575b" });
  roof({ y0: 13.4, y1: 23.0, left: [-0.1, 7.4], right: [8.1, 7.9], top: [4.7, 11.5], wall: "#cfc8ba", tile: "#a1604f", tileRight: "#8c5144" }); block(9.75, 10.6, 0.3, 13.2, 7.0, 8.0, WHITE);

  const f = wall([0, 0], [W, 0]);
  // The shop: glass between dark piers, under a canopy in four parts
  f.box(0, W, 0, 0.28, 0.1, "#4a4a49"); f.shop(0.65, 3.42, 0.28, 2.6, { n: 2, frame: "#2f3133", d: 0.03 }); f.shop(3.8, 6.48, 0.28, 2.6, { n: 2, frame: "#2f3133", d: 0.03 }); f.shop(6.85, 10.4, 0.28, 2.6, { n: 2, frame: "#2f3133", d: 0.03 });
  for (const u of [3.42, 6.48]) f.box(u, u + 0.38, 0, 2.6, 0.16, "#262829"); f.box(0, 0.62, 0, 2.6, 0.55, WHITE); f.box(10.4, W, 0, 2.6, 0.12, WHITE);
  for (const [u0, u1] of [[-0.1, 0.78], [0.9, 4.85], [4.97, 8.66], [8.78, W + 0.1]]) { f.box(u0, u1, 2.52, 3.0, 1.25, DARK); f.cap(u0 + 0.06, u1 - 0.06, 3.0, 3.32, 1.2, "#5d6167"); } f.box(0, W, 2.44, 2.54, 1.15, "#8b8984");
  // The upper floor, with a wide bay in the middle and stone blocks on the corners
  f.box(3.74, 7.04, 3.8, 11.0, G, CREAM); f.box(-0.04, W + 0.04, 3.82, 3.98, 0.12, LINE); f.box(3.68, 7.1, 3.78, 4.02, G + 0.12, LINE);
  for (let i = 0; i < 8; i++) { const w = i % 2 ? 0.56 : 0.84, z = 4.02 + i * 0.375; f.box(0, w, z, z + 0.355, 0.05, STONE); f.box(W - w, W, z, z + 0.355, 0.05, STONE); } for (const u of [0.32, W - 0.62]) f.box(u, u + 0.32, 5.52, 5.86, 0.12, "#bcb4a5");
  const shutters = { shut: 0.97, shutter: "#e4e3df", sur: WHITE, st: 0.2, top: 0.26 }; f.win(2.0, 1.18, 4.02, 6.08, shutters); f.win(8.68, 1.08, 4.02, 6.08, shutters); f.win(5.4, 1.14, 4.05, 6.08, { ...shutters, d: G + 0.02, sd: G + 0.08 });
  for (const [u0, u1, d] of [[-0.1, 3.66, 0], [3.66, 7.12, G], [7.12, W + 0.1, 0]]) { f.box(u0, u1, 7.02, 7.2, d + 0.12, LINE); f.box(u0 - 0.03, u1 + 0.03, 7.2, 7.42, d + 0.24, "#d9d1c2"); }
  // The gable with its scrolls, stone balls and head
  f.gable([[0.95, 8.0], [1.7, 8.68], [3.9, 11.0], [6.95, 11.0], [9.4, 8.68], [10.0, 8.0]], 7.3, CREAM, "#56575b", { d: 0.03, thick: 0.1, back: -0.3 });
  for (const k of [-1, 1]) { const at = (a, c, z0, z1, d, color) => (k < 0 ? f.box(a, c, z0, z1, d, color, { back: -0.3 }) : f.box(W - 0.08 - c, W - 0.08 - a, z0, z1, d, color, { back: -0.3 })), u = (v) => (k < 0 ? v : W - 0.08 - v); at(0.1, 1.72, 7.42, 7.72, 0.14, STONE); at(0.5, 1.72, 7.72, 8.05, 0.12, STONE); at(1.05, 1.72, 8.05, 8.42, 0.12, STONE); at(1.12, 1.8, 8.42, 8.54, 0.18, LINE); f.disc(u(0.42), 7.82, 0.24, 0.17, LINE, 6); f.disc(u(0.86), 8.14, 0.24, 0.17, LINE, 6); f.disc(u(1.45), 8.64, 0.17, 0.12, LINE, 6); }
  f.win(5.38, 0.98, 7.55, 9.86, { rows: 2, bar: 0.36, arch: 0.47, d: G + 0.02, sur: WHITE, sd: G + 0.08, st: 0.21, top: 0.22 });
  f.box(3.62, 7.12, 10.98, 11.1, G + 0.1, LINE); f.box(3.7, 7.04, 11.1, 11.95, G + 0.04, "#dcd5c6", { back: -0.55 }); f.box(3.56, 7.18, 11.92, 12.04, G + 0.14, LINE, { back: -0.6 }); f.box(3.46, 7.28, 12.04, 12.16, G + 0.24, "#8b8880", { back: -0.65 }); f.box(4.15, 6.6, 12.16, 12.68, G, CREAM, { back: -0.45 }); f.box(4.1, 6.65, 12.68, 12.74, G + 0.05, "#6b6a67", { back: -0.5 });
  for (const u of [4.35, 6.45]) f.disc(u, 11.5, 0.17, G + 0.1, STONE, 6);
  const h = wall([7.85, 22.76], [0.55, 22.95]); for (const u of [1.6, 5.6]) h.win(u, 1, 6.1, 7.2, {});
  return {
    id: "w208597035", name: "Lange Straße 10", shapeSources: sources(208597035, "Lange Straße 10, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front follows a photo, without the name on its canopy. The scrolls are simplified, and the back is estimated.`, sections: b.out,
  };
}

/** Lange Straße 11: a white plaster gable over an arcade, with red tiles. */
export function lange_strasse_11() {
  const b = house(441011.464, 5741924.274, -81.87), { block, add, roof, wall, pane } = b;
  const WHITE = "#efefec", LINE = "#dadad5", SOFT = "#f7f7f4", TILE = "#a65a45", DARK = "#87473a", PLINTH = "#a3a5a3", W = 10.7, IN = [[0, 1.1], [2.47, 1.07], [4.85, 2.41], [5.97, 2.41], [8.36, 1.07], [W, 1.1]], BACK = [[10.48, 17.76], [-0.39, 17.5]];
  add([...IN, ...BACK], 0, 2.75, WHITE); add([[0, 0], [W, 0.01], ...BACK], 2.75, 4.65, WHITE);
  const r = roof({ y0: 0, y1: 17.6, left: [-0.35, 4.55], right: [10.98, 4.55], top: [5.15, 10.5], front: { z: 8.62, y: 2.2 }, back: { z: 8.3, y: 15.1 }, wall: WHITE, tile: DARK, tileRight: TILE });
  dormer(b, { at: r.atR, front: 9.9, y0: 9.1, y1: 11.4, eaves: 7.0, top: 8.3, wall: WHITE, tile: TILE, win: { high: 1.5 } }); dormer(b, { at: r.atL, front: 0.35, y0: 4.9, y1: 9.3, eaves: 6.9, top: 9.0, wall: WHITE, tile: DARK, win: { high: 1.3, w: 2.2, cols: 3 } });
  pane(6.4, 6.95, 12.6, 13.3, ([x]) => r.R(x));

  // The arcade and the shops behind it
  for (const [u0, u1] of [[0, 0.56], [2.0, 2.56], [3.9, 4.46], [5.97, 6.53], [8.05, 8.61], [10.12, W]]) { block(u0, u1, 0.02, 0.6, 0, 2.75, WHITE); block(u0 - 0.03, u1 + 0.03, -0.02, 0.63, 0, 0.32, PLINTH); }
  for (let i = 0; i < 5; i++) { const s = wall(IN[i], IN[i + 1]), l = s.long; s.box(0, l, 0, 0.12, 0.03, PLINTH); if (i === 2) s.door(l / 2, 0.98, 0.1, 2.6, "#e2e2de", { over: 0.5, pane: "#3d464d" }); else s.shop(0.25, l - 0.25, 0.12, 2.62, { n: 2, frame: "#e4e4e0", over: 0.5 }); }
  const f = wall([0, 0], [W, 0.01]);
  f.box(-0.02, W + 0.02, 3.5, 3.62, 0.07, LINE); const edge = [[-0.32, 4.6], [r.atL(8.62), 8.64], [r.atR(8.62), 8.64], [W + 0.25, 4.6]]; f.verge(edge, 0.24, "#8d969b", "#8d969b", { thick: 0.14, step: 0.06 });
  f.gable([[0.02, 4.85], [r.atL(8.62) + 0.06, 8.56], [r.atR(8.62) - 0.06, 8.56], [W - 0.02, 4.8]], 4.2, WHITE, "#d6d6d1", { d: 0.012, thick: 0.3 });
  for (const u of [3.18, 5.28, 7.42]) { f.win(u, 0.92, 5.12, 6.62, { rows: 4, d: 0.05 }); f.box(u - 0.46, u + 0.46, 6.62, 6.86, 0.08, "#e2e2de"); for (const s of [-1, 1]) f.box(u + s * 0.58 - 0.12, u + s * 0.58 + 0.12, 5.1, 6.86, 0.09, SOFT); f.box(u - 0.7, u + 0.7, 6.86, 7.08, 0.09, SOFT); f.box(u - 0.8, u + 0.8, 4.93, 5.1, 0.17, LINE); f.box(u - 0.45, u + 0.45, 5.3, 5.33, 0.14, "#c9cbca", { back: 0.11 }); }
  f.disc(5.32, 7.78, 0.52, 0.06, SOFT, 10); f.disc(5.32, 7.78, 0.39, 0.075, "#dededa", 10); f.box(1.45, 4.35, 2.92, 3.38, 0.2, "#dfe3e4"); f.box(5.85, 9.95, 2.98, 3.4, 0.12, "#55585b"); f.box(0.85, 1.1, 3.1, 3.3, 0.14, "#c0453c");
  const h = wall(...BACK); h.box(0, h.long, 4.5, 8.0, 0.01, WHITE); for (const u of [2.5, 5.4, 8.3]) { h.win(u, 1, 1, 2.4, {}); h.win(u, 0.9, 4.9, 6.2, {}); }
  return {
    id: "w346627570", name: "Lange Straße 11", shapeSources: sources(346627570, "Lange Straße 11, 1, Oelde, Landkreis Warendorf.jpg", "Lange Straße 13, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front follows a photo, without the names on its signs. The shops behind the arcade are simplified, and the back is estimated.`, sections: b.out,
  };
}

/** Lange Straße 13: a white gable of the 1950s with windows in stone frames, and the parts behind it. */
export function lange_strasse_13() {
  const b = house(441013.231, 5741911.628, -82.73), { add, roof, wall, pane, chimney } = b;
  const WHITE = "#ececea", STONE = "#7b684a", STONE2 = "#6b5a40", DARK = "#4d4f53", TILE = "#54565b", W = 9.28;
  add([[0, 0], [W, 0], [9.24, 16.48], [0, 16.4]], 0, 6.95, WHITE); add([[0, 16.4], [11.4, 16.42], [11.48, 26.4], [-0.05, 26.3]], 0, 4.75, WHITE);
  const r = roof({ y0: 0.25, y1: 16.5, left: [-0.25, 6.9], right: [9.5, 6.9], top: [4.55, 11.3], wall: WHITE, tile: TILE }); roof({ y0: 16.45, y1: 26.4, left: [-0.35, 4.7], right: [11.75, 4.7], top: [5.5, 10.5], wall: WHITE, tile: TILE });
  for (const y of [2, 6.3, 9.5, 12.7, 15.5]) pane(1.1, 1.8, y - 0.55, y + 0.55, ([x]) => r.L(x)); for (const y of [9, 14.7]) pane(7.2, 7.95, y - 0.65, y + 0.65, ([x]) => r.R(x)); chimney(5.95, 17.3, 0.85, 0.9, 9.6, 11.4, "#5d6063");
  // Flat buildings in the yard
  add([[7.71, 26.3], [11.46, 26.4], [11.5, 30.5], [7.96, 30.58]], 0, 2.9, WHITE, { roofColor: "#d9dbda" }); add([[7.96, 30.58], [9.55, 30.6], [9.53, 32.56], [8.6, 32.52], [7.86, 31.57]], 0, 3.0, WHITE, { roofColor: "#8b9196" });
  add([[9.55, 30.58], [11.51, 30.52], [15.93, 30.93], [15.95, 33.6], [18.45, 33.65], [18.06, 41.32], [13.77, 41.05], [13.95, 38.46], [13.5, 38.24], [9.33, 37.96]], 0, 4.7, WHITE, { roofColor: "#757c83" }); add([[15.93, 30.93], [16.12, 29.5], [18.66, 29.7], [18.45, 33.65], [15.95, 33.6]], 0, 3.4, WHITE, { roofColor: "#6d747a" });
  const y = wall([9.33, 37.96], [9.53, 32.56]); for (const u of [1.3, 3.6]) y.win(u, 1.6, 2.3, 3.6, { cols: 3 });

  const f = wall([0, 0], [W, 0]);
  f.gable([[-0.02, 7.42], [0.1, 7.44], [3.42, 11.45], [5.02, 11.45], [8.66, 7.42], [W + 0.02, 7.42]], 6.8, WHITE, DARK, { d: 0.03, thick: 0.07, back: -0.3 });
  for (const [u0, u1, z0] of [[3.42, 5.02, 11.3], [3.32, 5.14, 11.62], [3.22, 5.28, 11.86], [3.12, 5.42, 12.06]]) f.box(u0, u1, z0, 12.2, 0.05, WHITE, { back: -0.45 }); f.box(3.04, 5.54, 12.2, 12.28, 0.12, DARK, { back: -0.5 });
  for (const [u0, z0] of [[8.95, 6.5], [8.85, 6.85], [8.72, 7.15]]) f.box(u0, W + (9.1 - u0) * 0.35, z0, 7.4, 0.08, WHITE, { back: -0.3 }); f.box(8.62, W + 0.18, 7.38, 7.45, 0.12, DARK, { back: -0.3 });
  /** Three narrow windows in one stone frame, with their shutters down. */
  const stone = (u0, u1, z0, z1) => { const w = u1 - u0; f.box(u0, u1, z0, z1, 0.04, "#5b4d38"); f.box(u0 - 0.04, u1 + 0.04, z1 - 0.1, z1 + 0.02, 0.17, STONE); f.box(u0 - 0.05, u1 + 0.05, z0 - 0.02, z0 + 0.16, 0.17, STONE2); for (let i = 0; i < 4; i++) { const u = u0 + 0.1 + (i * (w - 0.2)) / 3; f.box(u - 0.11, u + 0.11, z0, z1, 0.14, i % 2 ? STONE2 : STONE); if (i < 3) f.box(u + 0.13, u + (w - 0.2) / 3 - 0.13, z0 + 0.18, z1 - 0.1, 0.06, SHUT); } };
  stone(1.36, 3.84, 4.78, 6.56); stone(5.02, 7.5, 4.78, 6.56); stone(3.12, 5.42, 7.82, 9.28);
  // The canopy and the shop under it
  f.box(-0.08, W + 0.06, 2.98, 3.72, 1.3, WHITE); f.box(-0.12, W + 0.1, 3.72, 3.82, 1.36, "#3b3936"); f.box(0, W, 2.72, 2.98, 1.12, "#8b7a69");
  f.box(0, W, 0, 0.18, 0.06, "#4a4642"); f.box(0, 0.92, 0, 2.72, 0.14, "#34322f"); f.box(8.45, W, 0, 2.72, 0.14, "#34322f"); f.shop(0.92, 8.45, 0.18, 2.72, { n: 4, frame: "#2c2b29", pane: "#5b5443", d: 0.03, t: 0.06 }); for (const u of [0.14, 8.58]) f.box(u, u + 0.52, 0.95, 1.6, 0.17, "#a39d8d");
  const g = wall([W, 0], [9.24, 16.48]); g.pipe(2.7, 0.1, 6.8, "#4a4d50"); for (const u of [5, 8.4, 11.6]) { g.win(u, 1.1, 1.2, 2.5, {}); g.win(u, 1.1, 4.6, 5.9, {}); }
  const l = wall([0, 16.4], [0, 0]); for (const u of [2.4, 6.4, 8]) l.win(u, 1.2, 5.2, 6.3, {}); const h = wall([11.48, 26.4], [-0.05, 26.3]); for (const u of [5.4, 8.4]) for (const z of [1.1, 5.1]) h.win(u, 1.2, z, z + 1.3, {});
  return {
    id: "w346627970", name: "Lange Straße 13", shapeSources: sources(346627970, "Lange Straße 13, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front follows a photo, without the names on its signs. The sides, the back and the flat buildings in the yard follow the mesh, and their windows are estimated.`, sections: b.out,
  };
}

/** Lange Straße 20: a small brick house between bigger neighbors, with white frames around its two windows. */
export function lange_strasse_20() {
  const b = house(441002.612, 5741861.343, 97.51), { block, add, roof, facet, wall } = b;
  const BRICK = "#8d4637", WHITE = "#ebe9e4", LINE = "#d6d3cc", CREAM = "#d8d1b6", TILE = "#5c5d58", GUTTER = "#4b4e4c", BROWN = "#33271f", W = 6.44;
  block(0, W, 1.05, 5.95, 0, 2.75, "#4d4541"); block(0, W, 0, 5.95, 2.75, 7.95, BRICK); add([[0, 5.9], [6.3, 5.9], [6.1, 15.21], [-0.11, 15.39]], 0, 4.7, "#a89f94");
  facet([[0, -0.2, 7.98], [W, -0.2, 7.98], [W, 2.9, 9.85], [0, 2.9, 9.85]], 7.9, "#a7a9a6", TILE); facet([[0, 6.1, 7.9], [W, 6.1, 7.9], [W, 2.9, 9.85], [0, 2.9, 9.85]], 7.8, "#a7a9a6", "#55565a"); roof({ y0: 5.2, y1: 15.3, left: [-0.1, 4.7], right: [6.3, 4.7], top: [2.8, 7.75], wall: "#a89f94", tile: "#514c4b" });

  const f = wall([0, 0], [W, 0]);
  // Under the boards the house steps back, with a door on each side of the shop window
  for (const [u0, u1] of [[0, 0.34], [6.12, W]]) { block(u0, u1, 0.02, 1.1, 0, 2.75, WHITE); for (let z = 0.36; z < 2.7; z += 0.38) f.box(u0, u1, z, z + 0.018, 0.005, "#b9b6af"); } block(0.34, 0.46, 0.05, 1.1, 0, 2.75, BRICK); block(5.98, 6.12, 0.05, 1.1, 0, 2.75, CREAM); block(0.46, 5.98, 0.1, 1.1, 0, 0.08, "#8d8f8e");
  const s = wall([0, 1.05], [W, 1.05]); s.box(0.5, 1.05, 0.08, 2.7, 0.03, "#8f8c85"); s.door(1.52, 0.92, 0.35, 2.6, "#2a2522", { d: 0.03 }); s.box(1.02, 2.02, 0.08, 0.35, 0.4, "#7d7f7e"); s.box(2.06, 2.16, 0, 2.7, 0.7, "#8a8d8d");
  s.box(2.16, 4.02, 0.05, 0.34, 0.72, "#8f979a"); s.box(2.16, 4.02, 0.34, 2.42, 0.7, "#3d464d", { windows: "glass" }); s.box(2.16, 4.02, 2.42, 2.7, 0.72, "#7f8688"); for (const u of [2.16, 3.32, 3.96]) s.box(u, u + 0.06, 0.34, 2.42, 0.74, "#9aa0a2"); s.shop(4.06, 4.6, 0.12, 2.5, { frame: "#4a4c4d" }); s.door(5.22, 1.1, 0.1, 2.6, BROWN, { d: 0.03 }); s.box(4.82, 5.62, 0.42, 2.2, 0.06, "#4a5054", { windows: "glass" });
  f.box(0.2, 6.14, 2.72, 3.9, 0.3, CREAM); for (let z = 2.9; z < 3.85; z += 0.165) f.box(0.2, 6.14, z, z + 0.02, 0.31, "#a89f83"); f.box(2.03, 4.3, 3.02, 3.6, 0.42, "#9ea3a1"); f.box(2.08, 4.25, 3.07, 3.55, 0.44, "#d5d9d4");
  // White corners, bands and the frames of the two windows
  for (const [u0, u1] of [[0, 0.3], [6.14, W]]) { f.box(u0, u1, 2.75, 7.6, 0.05, WHITE); for (let z = 3.1; z < 7.5; z += 0.38) f.box(u0, u1, z, z + 0.018, 0.055, "#b9b6af"); }
  f.box(-0.02, W + 0.02, 4.14, 4.3, 0.12, LINE); f.box(-0.06, W + 0.06, 4.3, 4.4, 0.22, WHITE); f.box(-0.02, W + 0.02, 7.55, 7.72, 0.1, WHITE); f.box(-0.04, W + 0.04, 7.72, 7.9, 0.2, WHITE); f.box(-0.06, W + 0.06, 7.86, 8.0, 0.36, GUTTER, { back: 0.16 }); f.pipe(6.28, 4.9, 7.8, "#e4e3df");
  for (const u of [2.02, 4.55]) {
    for (const s2 of [-1, 1]) { f.box(u + s2 * 0.78 - 0.17, u + s2 * 0.78 + 0.17, 5.18, 7.55, 0.08, WHITE); for (const [z0, z1] of [[5.18, 5.45], [6.44, 6.64], [7.0, 7.3]]) f.box(u + s2 * 0.82 - 0.22, u + s2 * 0.82 + 0.22, z0, z1, 0.1, WHITE); }
    f.box(u - 0.65, u + 0.65, 7.02, 7.55, 0.08, WHITE); f.box(u - 0.62, u + 0.62, 6.98, 7.08, 0.13, LINE); f.box(u - 0.1, u + 0.1, 7.05, 7.3, 0.15, WHITE); f.win(u, 1.24, 5.18, 7.0, { cols: 1, d: 0.02, t: 0.08 }); f.box(u - 0.62, u + 0.62, 6.72, 6.98, 0.06, "#dcdcd8"); f.box(u - 1.04, u + 1.04, 5.02, 5.18, 0.2, WHITE);
  }
  const h = wall([6.1, 15.21], [-0.11, 15.39]); for (const u of [1.7, 4.4]) h.win(u, 1, 1.1, 2.4, {});
  return {
    id: "w346627813", name: "Lange Straße 20", shapeSources: sources(346627813, "Lange Straße 20 + 22, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front follows a photo, without the name on its sign, because that shop has moved. The back is estimated.`, sections: b.out,
  };
}

/** Lange Straße 22: a tall brick gable with cream frames. */
export function lange_strasse_22() {
  const b = house(441003.568, 5741854.101, 97.52), { add, roof, wall, pane, chimney } = b;
  const BRICK = "#8b5b50", SOLDIER = "#7a4b42", CREAM = "#d8d0bd", PLASTER = "#aaa395", W = 7.3, Y = 0.3;
  add([[-0.02, Y], [W, Y], [7.22, 16.58], [-0.63, 16.7]], 0, 10.15, BRICK);
  const r = roof({ y0: Y + 0.15, y1: 16.6, left: [-0.4, 10.1], right: [7.6, 10.1], top: [3.55, 14.6], wall: BRICK, tile: "#a06650", tileRight: "#5a4a46" }); pane(6.35, 6.95, 8.8, 9.45, ([x]) => r.R(x)); chimney(4.2, 11.1, 0.75, 0.95, 13, 15.2, "#6e5a53"); chimney(3.25, 5.6, 0.6, 0.6, 13.4, 15.1, "#7f6156");

  const f = wall([-0.02, Y], [W, Y]), L = f.long;
  f.gable([[-0.06, 10.55], [0.35, 10.8], [3.66, 14.95], [6.97, 10.8], [L + 0.06, 10.55]], 10, BRICK, "#a9a193", { d: 0.04, thick: 0.13, back: -0.3 });
  for (const [u0, u1] of [[-0.1, 0.42], [L - 0.42, L + 0.1]]) { f.box(u0, u1, 10.1, 10.6, 0.14, CREAM, { back: -0.35 }); f.box(u0 + 0.06, u1 - 0.06, 9.92, 10.12, 0.1, CREAM); }
  const frame = { sur: CREAM, st: 0.13, sd: 0.09, d: 0.02, t: 0.07, cols: 1 };
  for (const u of [1.92, 5.38]) { f.win(u, 1.42, 4.52, 5.86, frame); f.win(u, 1.42, 7.24, 8.6, { ...frame, shut: 0.72 }); for (const z of [5.99, 8.73]) f.box(u - 0.85, u + 0.85, z, z + 0.3, 0.03, SOLDIER); for (const z of [4.52, 7.24]) f.box(u - 0.87, u + 0.87, z - 0.14, z, 0.13, CREAM); }
  for (const u of [2.36, 4.94]) { f.win(u, 0.72, 9.94, 10.98, { ...frame, st: 0.11 }); f.box(u - 0.47, u + 0.47, 9.82, 9.94, 0.12, CREAM); f.box(u - 0.47, u + 0.47, 11.1, 11.34, 0.045, SOLDIER); }
  // The shop, with plaster around it
  f.box(0, L, 0, 3.62, 0.05, PLASTER); f.box(0, L, 3.62, 3.86, 0.04, SOLDIER); f.box(0, L, 0, 0.3, 0.07, "#8a8478"); f.shop(0.7, 4.3, 0.55, 3.0, { n: 2, d: 0.07 }); f.box(4.95, 6.35, 0.2, 3.05, 0.055, "#2e2c2a"); f.door(5.75, 1.0, 0.35, 2.95, "#3b2f28", { d: 0.07, pane: "#6d6455" }); f.box(4.9, 6.4, 0, 0.18, 0.75, "#8f8a80"); f.box(5.0, 6.3, 0, 0.34, 0.42, "#8f8a80"); f.awning(0.25, 6.3, 3.58, 1.5, "#dcd6c8", { drop: 0.55, front: 0.14, edge: "#cfc8b8" });
  const g = wall([W, Y], [7.22, 16.58]); g.box(0, g.long, 7.4, 10.1, 0.015, PLASTER); g.box(-0.02, g.long, 10.02, 10.14, 0.28, "#6d7174", { back: 0.1 });
  const h = wall([7.22, 16.58], [-0.63, 16.7]); for (const u of [2, 5.8]) for (const z of [1.3, 4.6, 7.3]) h.win(u, 1.2, z, z + 1.35, {});
  return {
    id: "w208597027", name: "Lange Straße 22", shapeSources: sources(208597027, "Lange Straße 20 + 22, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The right half of the front follows a photo, and the left half repeats it as the mesh shows. The shop front and the back are estimated.`, sections: b.out,
  };
}

/** Lange Straße 27: white plaster with ocher frames under a big half hip, and a timber wing across the back. */
export function lange_strasse_27() {
  const b = house(441018.627, 5741841.7, -83.65), { add, roof, facet, pane, chimney, wall } = b;
  const WHITE = "#efeeea", OCHER = "#c49a3e", LINE = "#dcdad3", BROWN = "#85704a", LEFT = "#54474a", RIGHT = "#bd7150", BACK = "#8d5f53", ZINC = "#8e979c", W = 10.55;
  add([[0, 0], [W, 0], [11.12, 20.9], [0.4, 20.9]], 0, 5.55, WHITE); add([[0.15, 20.7], [10.55, 20.7], [10.8, 27.48], [0.35, 27.7]], 0, 7.5, "#dfddd3");
  const r = roof({ y0: 0, y1: 23.5, left: [-0.45, 5.45], right: [11.2, 5.5], top: [5.2, 12.0], front: { z: 9.95, y: 2.3 }, wall: WHITE, tile: LEFT, tileRight: RIGHT, tileHip: "#ab5c44" });
  facet([[-0.1, 20.35, 7.6], [10.95, 20.35, 7.6], [10.95, 24.2, 11.35], [-0.1, 24.2, 11.35]], 7.45, "#cfcdc4", BACK); facet([[-0.1, 28.0, 7.55], [10.95, 28.0, 7.55], [10.95, 24.2, 11.35], [-0.1, 24.2, 11.35]], 7.45, "#cfcdc4", BACK);
  chimney(7.3, 8.4, 0.85, 1.5, 9.4, 12.8, "#5e5553", "#b9b8b4"); chimney(4.85, 17.3, 0.75, 0.9, 11, 12.7, "#6d5a54"); pane(9.0, 9.55, 7.2, 7.8, ([x]) => r.R(x)); pane(8.95, 9.65, 15.3, 16.1, ([x]) => r.R(x));
  for (const y of [9.8, 17.7]) dormer(b, { at: r.atR, front: 10.35, y0: y, y1: y + 1.9, eaves: 7.45, top: 8.75, wall: "#e6e4de", tile: "#a9664d", win: { high: 1.0 } }); dormer(b, { at: r.atL, front: 0.75, y0: 10.2, y1: 11.7, eaves: 7.6, top: 8.6, wall: "#d9d8d3", tile: LEFT, win: { high: 0.9 } });

  const f = wall([0, 0], [W, 0]);
  const edge = [[-0.42, 5.5], [r.atL(9.95), 9.98], [r.atR(9.95), 9.98], [W + 0.6, 5.55]];
  f.gable([[0, 5.8], [edge[1][0] + 0.06, 9.9], [edge[2][0] - 0.06, 9.9], [W, 6.05]], 5.35, WHITE, LINE, { d: 0.012, thick: 0.32 }); f.verge(edge, 0.24, ZINC, ZINC, { thick: 0.14, step: 0.06 });
  for (const u of [2.96, 5.0, 6.98]) { f.win(u, 0.92, 6.24, 7.94, { cols: 4, rows: 3, bar: 0.33, t: 0.045, d: 0.05, sur: OCHER, st: 0.2, top: 0.2, sd: 0.08 }); f.box(u - 0.66, u + 0.66, 6.04, 6.24, 0.08, OCHER); }
  /** A plaster panel in an ocher frame. */
  const panel = (u0, u1, z0, z1, t = 0.06, d = 0.06) => { f.box(u0, u1, z0, z1, d, OCHER); f.box(u0 + t, u1 - t, z0 + t, z1 - t, d + 0.015, WHITE); };
  panel(0.72, 1.76, 5.06, 5.86); panel(2.6, 3.68, 5.04, 5.84); panel(4.5, 5.72, 5.16, 5.84, 0.13, 0.07); panel(6.55, 7.52, 4.98, 5.78); panel(8.32, 9.26, 4.92, 5.7);
  const diamond = (u, z, w, h, d, color) => { f.shape([[u - w, z], [u, z + h], [u + w, z]], z - 0.01, d, color); for (let i = 0; i < 6; i++) f.box(u - w * (1 - (i + 0.5) / 6), u + w * (1 - (i + 0.5) / 6), z - (h * (i + 1)) / 6, z - (h * i) / 6, d, color); }; diamond(4.95, 8.98, 0.62, 0.5, 0.07, OCHER); diamond(4.95, 8.98, 0.34, 0.27, 0.085, "#46515b");
  for (const k of [-1, 1]) { const u = (v) => 4.95 + k * v, bx = (a, c, z0, z1) => f.box(Math.min(u(a), u(c)), Math.max(u(a), u(c)), z0, z1, 0.06, OCHER); bx(1.4, 2.28, 8.52, 8.59); bx(1.4, 1.47, 8.52, 9.3); bx(1.4, 1.84, 9.23, 9.3); f.bar(u(2.26), 8.55, u(1.8), 9.27, 0.07, 0.06, OCHER, { step: 0.12 }); }
  // The shops
  f.box(0, W, 0, 0.75, 0.07, BROWN); f.box(0, 0.42, 5.2, 5.5, 0.14, OCHER); f.box(0.03, 0.38, 4.5, 5.2, 0.08, OCHER); f.box(W - 0.42, W, 5.2, 5.5, 0.14, OCHER); f.box(W - 0.38, W - 0.03, 4.5, 5.2, 0.08, OCHER); f.pipe(0.2, 0.1, 5.4, "#6d7174", 0.2);
  f.shop(0.98, 3.95, 0.92, 3.82, { n: 2, frame: "#5b5d5d", over: 0.6 }); f.shop(6.55, 9.35, 0.88, 3.85, { n: 2, frame: "#d9d8d2" }); f.box(0.9, 4.05, 0.8, 0.92, 0.14, LINE); f.box(6.45, 9.45, 0.76, 0.88, 0.14, LINE);
  f.box(4.45, 5.72, 0.5, 3.85, 0.015, "#6a5f50"); f.shop(4.5, 5.68, 0.55, 3.8, { frame: "#7d6a50", over: 0.6 }); f.box(4.35, 5.85, 0, 0.5, 0.45, "#8f8c85"); f.box(4.25, 5.95, 0, 0.26, 0.8, "#8f8c85"); f.box(9.62, 10.0, 1.95, 2.95, 0.1, "#2e2f30");
  f.box(0.95, 4.85, 4.08, 4.24, 0.24, "#4d5250"); for (let i = 0; i < 20; i++) f.box(1.0 + i * 0.19, 1.19 + i * 0.19, 3.86, 4.08, 0.3, i % 2 ? "#e3e4df" : "#4f6358", { back: 0.24 }); f.box(6.2, 10.1, 4.12, 4.24, 0.22, "#5d5a55"); f.awning(6.5, 9.95, 4.1, 1.55, "#d8b88c", { drop: 0.72, front: 0.16, edge: "#c9a578" });
  const l = wall([0.4, 20.9], [0, 0]), n = l.long; l.box(n - 0.62, n, 3.9, 5.2, 0.06, OCHER); l.box(n - 0.7, n + 0.05, 5.2, 5.42, 0.14, OCHER); l.box(n - 0.7, n, 3.75, 3.9, 0.1, LINE); l.box(0, n, 0, 0.75, 0.05, BROWN);
  // The wing across the back, with timber in the west gable
  const t = wall([0.35, 27.7], [0.15, 20.7]), T = t.long, up = (u) => 11.15 - Math.abs(u - T * 0.5) * 0.98; t.shape([[-0.05, 7.6], [T / 2, 11.2], [T + 0.05, 7.6]], 7.4, 0.02, "#d5d9da"); t.timber({ posts: [0.1, 1.4, 2.8, 4.2, 5.6, T - 0.1].map((u) => [u, 0.4, Math.min(up(u), 10.5)]), rails: [[0.5, 0, T], [2.6, 0, T], [4.3, 0, T], [6.0, 0, T], [7.6, 0, T], [9.4, T / 2 - 1.6, T / 2 + 1.6]] }, "#6e6a66", { d: 0.045, w: 0.16 }); for (const [u, z] of [[2.1, 6.3], [4.9, 6.3], [3.5, 8.0]]) t.win(u, 0.8, z, z + 1.1, { d: 0.05 });
  const e = wall([10.55, 20.7], [10.8, 27.48]), E = e.long; e.shape([[-0.05, 7.6], [E / 2, 11.2], [E + 0.05, 7.6]], 7.4, 0.02, "#dfddd3"); for (const [u, z] of [[2, 5.4], [4.8, 5.4], [3.4, 8]]) e.win(u, 1, z, z + 1.3, { d: 0.03 }); const h = wall([10.8, 27.48], [0.35, 27.7]); for (const u of [1.8, 4.2, 6.6, 9]) for (const z of [1.2, 4.8]) h.win(u, 1, z, z + 1.35, {});
  return {
    id: "w208597033", name: "Lange Straße 27", shapeSources: sources(208597033, "Lange Straße 27, 1, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The front follows a photo, without the names on its signs. The roof, the dormers and the wing across the back follow the mesh. The wing's timber and windows are estimated.`, sections: b.out,
  };
}
