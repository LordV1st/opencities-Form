// The houses along Ruggestraße.
// The state's 3D mesh of June 2024 shows that several outlines on OpenStreetMap are up to a meter too narrow or shifted, so the walls stand where the mesh and the photos have them.
import { readFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { HEIGHTS, house, shade, sources, PANE, ZINC, line } from "./oelde-strassen.mjs";

const { max, min } = Math, read = (f) => JSON.parse(readFileSync(new URL(`../../../places/de/oelde/${f}`, import.meta.url), "utf8")), { hills } = read("scene.json"), [LAT, LON] = read("place.json").center, METERS = 111320;
const ground = groundOf(hills), seaLevel = ([lat, lon]) => (hills.low ?? 0) + ground((lon - LON) * METERS * Math.cos((LAT * Math.PI) / 180), -(lat - LAT) * METERS);
/** Moves sections, whose heights count from `zero` meters above the sea, to where the viewer draws them: above the average ground under everything that stands on the ground, steps and garden walls too. */
const settle = (sections, zero) => {
  const under = sections.filter((s) => !s.base).flatMap((s) => s.outline).map(seaLevel), up = zero - under.reduce((a, b) => a + b, 0) / under.length, cm = (v) => Math.round(v * 100) / 100; if (process.env.UP) console.log("up", up.toFixed(2));
  return sections.map((s) => { const top = max(0.1, cm(s.top + up)), base = s.base && min(top - 0.05, max(0.01, cm(s.base + up))); return { ...s, ...(base && { base }), top, ...(s.roofHeight && { roofHeight: min(s.roofHeight, Math.floor((top - (base ?? 0)) * 1000) / 1000) }) }; });
};

const PHOTO = (n, i = 1) => `Ruggestraße${n ? ` ${n}` : ""}, ${i}, Oelde, Landkreis Warendorf.jpg`, STREET = PHOTO("", 2), STREET2 = PHOTO("");
const MESH = `${HEIGHTS.replace("LoD2 (Geobasis NRW)", "LoD2 and its 3D mesh of June 2024 (Geobasis NRW)")} The walls stand where the mesh shows them, which is up to a meter beside the outline on OpenStreetMap.`;

/** A roof with its ridge along y over a house whose ends stand askew. `front` and `back` give the y of the ends at an x. */
const along = (b, { left, right, top, front, back, wall, tile, tileRight = tile, base = min(left[1], right[1]) - 0.15 }) => {
  const [m, z] = top, [l] = left, [r] = right, L = line(left, top), R = line(top, right);
  b.plane([[l, front(l)], [m, front(m)], [m, back(m)], [l, back(l)]], base, ([x]) => L(x), wall, tile);
  b.plane([[m, front(m)], [r, front(r)], [r, back(r)], [m, back(m)]], base, ([x]) => R(x), wall, tileRight);
  return { L, R, at: (x) => (x < m ? L(x) : R(x)) };
};
/** The same with its ridge along x. `left` and `right` give the x of the ends at a y. */
const across = (b, { front, back, top, left, right, wall, tile, tileBack = tile, base = front[1] - 0.1, baseBack = back[1] - 0.15 }) => {
  const [m, z] = top, [f] = front, [k] = back, F = line(front, top), B = line(top, back);
  b.plane([[left(f), f], [right(f), f], [right(m), m], [left(m), m]], base, ([, y]) => F(y), wall, tile);
  b.plane([[left(m), m], [right(m), m], [right(k), k], [left(k), k]], baseBack, ([, y]) => B(y), wall, tileBack);
  return { F, B, at: (y) => (y < m ? F(y) : B(y)), atF: (h) => f + ((h - front[1]) * (m - f)) / (z - front[1]), atB: (h) => k - ((h - back[1]) * (k - m)) / (z - back[1]) };
};
/** Panels or windows that lie on a roof: `up` is the roof's height at a spot. */
const flat = (b, x0, x1, y0, y1, up, color, lift = 0.08) => b.plane([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], null, (p) => up(p) + lift, color, color);

/** Ruggestraße 10: light gray plaster with a steep gable to the street, a black roof and a shop under a thin zinc canopy. */
export function ruggestrasse_10() {
  const b = house(441026.663, 5742117.505, -88.73), { add, wall, pane, chimney } = b;
  const PLASTER = "#e6e1dc", SHOP = "#eeedea", FOOT = "#55565a", TILE = "#43464b", CAP = "#8f9396", SILL = "#4a4b4e", front = line([-0.45, 0], [9.15, -0.68]);
  add([[-0.45, 0], [9.15, -0.68], [9.2, 13.65], [-0.35, 13.85]], 0, 6.85, PLASTER);
  const r = along(b, { left: [-0.6, 6.82], right: [9.32, 6.82], top: [4.45, 11.62], front, back: line([-0.35, 13.85], [9.2, 13.65]), wall: PLASTER, tile: TILE });
  for (const [x, y, z] of [[3.75, 5.6, 12.12], [4.4, 8.2, 12.3]]) { chimney(x, y, 0.6, 0.6, 10.6, z, "#4b4e52", "#54575b"); b.block(x - 0.42, x + 0.42, y - 0.42, y + 0.42, z + 0.14, z + 0.2, "#3f4246"); b.block(x - 0.12, x + 0.12, y - 0.2, y + 0.2, z - 0.02, z + 0.16, "#4b4e52"); }
  pane(7.1, 8, 5.6, 6.5, ([x]) => r.R(x)); pane(1.1, 1.9, 5.9, 6.7, ([x]) => r.L(x)); pane(1, 1.8, 2.3, 3.1, ([x]) => r.L(x));
  const f = wall([-0.45, 0], [9.15, -0.68]), W = f.long, U = (x) => (x + 0.45) * (W / 9.6);
  f.gable([[U(-0.6), 6.86], [U(4.45), 11.66], [U(9.32), 6.86]], 3, PLASTER, "#a9acad", { d: 0.03, thick: 0.17 });
  // Deep openings with white sides, dark sills and thin frames
  const window = (u0, u1, z0, z1, more) => { const u = (u0 + u1) / 2, w = u1 - u0; f.win(u, w - 0.16, z0, z1 - 0.08, { cols: 2, frame: "#f2f1ed", sur: "#f4f3f0", st: 0.08, sd: 0.1, top: 0.08, d: 0.075, ...more }); f.box(u0 - 0.06, u1 + 0.06, z0 - 0.09, z0, 0.16, SILL); };
  window(1.72, 2.85, 4.5, 6.15); window(4.25, 5.35, 4.5, 6.15); window(6.68, 7.82, 4.5, 6.15); window(4.33, 5.2, 7.75, 9.2, { shut: 1 });
  f.box(0, W, 0.5, 2.96, 0.03, SHOP); f.lean(0, W, 0, 0.55, 0.75, 0.045, FOOT); f.box(-0.02, W + 0.04, 2.95, 3.12, 0.5, CAP); f.box(-0.03, W + 0.05, 3.12, 3.17, 0.53, "#6f7376");
  f.shop(1, 3.75, 0.7, 2.75, { frame: "#4a4d50", d: 0.055 }); f.box(1, 3.75, 0.62, 0.7, 0.13, SILL); f.shop(5.85, 8.65, 0.76, 2.8, { frame: "#4a4d50", d: 0.055 }); f.box(5.85, 8.65, 0.68, 0.76, 0.13, SILL);
  f.box(3.98, 5.72, 0.2, 2.8, 0.05, "#c9c6c2"); f.door(4.85, 1.36, 0.35, 2.72, "#3d4043", { leaves: 1, pane: "#3d464d", over: 0.42, d: 0.062 }); f.box(3.9, 5.75, 0, 0.34, 0.42, "#8b8a87"); f.box(4.02, 5.65, 0, 0.18, 0.72, "#7e7d7a");
  f.box(0.24, 0.66, 1.3, 1.66, 0.17, "#2b2d30"); f.pipe(W - 0.1, 0.1, 2.95, "#46484b", 0.1);
  // The side beside the passage
  const s = wall([9.15, -0.68], [9.2, 13.65]); s.box(0, s.long, 0, 0.62, 0.03, FOOT); s.pipe(8.7, 0, 6.75, "#5a5d60"); s.box(0, s.long, 6.72, 6.84, 0.2, "#4a4d50"); s.box(7.6, 7.72, 6.9, 7.75, -0.55, "#2f3134", { back: -0.75 });
  const low = (u, z, w = 0.95, high = 1.5, on = s) => { on.win(u, w - 0.14, z, z + high, { cols: 2, frame: "#f2f1ed", sur: "#f4f3f0", st: 0.07, sd: 0.08, top: 0.07, d: 0.055 }); on.box(u - w / 2 - 0.05, u + w / 2 + 0.05, z - 0.09, z, 0.13, SILL); }; low(6.48, 4.5); low(6.58, 1.3); for (let i = 0; i < 6; i++) s.box(6.16 + i * 0.16, 6.19 + i * 0.16, 1.28, 2.8, 0.13, "#3a3c3e", { back: 0.09 });
  s.box(7.55, 8.05, 6.05, 6.65, 0.02, "#6b6966"); low(11.4, 4.5); low(11.4, 1.3);
  const k = wall([9.2, 13.65], [-0.35, 13.85]), t = wall([-0.35, 13.85], [-0.45, 0]); k.gable([[0.1, 6.86], [4.75, 11.66], [9.8, 6.86]], 0.1, PLASTER, "#a9acad", { d: 0.03, thick: 0.17 }); for (const u of [2.2, 7.2]) { low(u, 4.4, 1.1, 1.5, k); low(u, 1.2, 1.1, 1.5, k); } low(4.75, 7.7, 0.9, 1.4, k); k.door(4.75, 1, 0.1, 2.3, "#8b8d8e", { d: 0.07 }); for (const u of [4, 9.4]) low(u, 4.4, 0.95, 1.5, t); t.box(0, t.long, 6.72, 6.84, 0.2, "#4a4d50");
  return { id: "w346630613", name: "Ruggestraße 10", shapeSources: sources(346630613, PHOTO(10), PHOTO(12)), notes: `${MESH} The front and the front part of the right side follow the photos. The back and the other windows on the sides are estimated.`, sections: settle(b.out, 89.98) };
}

/** Ruggestraße 12: a low house with a gable of black slates, four windows in broad white boxes, and a shop set back under a white board. */
export function ruggestrasse_12() {
  const b = house(441027.342, 5742127.82, -88.25), { add, wall } = b;
  const SLATE = "#34373b", ROW = "#292c30", WHITE = "#eeede9", TILE = "#3b3e42", PLASTER = "#dcd8d0", front = line([-0.5, -0.5], [9, -0.95]);
  add([[-0.5, 0.3], [9, 0.2], [9, 10.75], [-0.3, 10.75]], 0, 4.75, PLASTER); add([[-0.5, -0.55], [9, -1], [9, 0.6], [-0.5, 0.6]], 2.62, 4.75, SLATE);
  const r = along(b, { left: [-0.12, 4.72], right: [8.9, 4.72], top: [4.2, 8.78], front, back: () => 10.75, wall: SLATE, tile: TILE });
  const f = wall([-0.5, -0.55], [9, -1]), W = f.long;
  // The slates run up over the edge of the gable, and end in a flat shoulder with a ball on it
  const edge = [[0, 5.2], [0.25, 5.2], [3.8, 8.88], [4.7, 8.88], [8.35, 5.26], [W, 5.26]];
  f.shape(edge, 3, 0.05, "#4c5155", { back: -0.4 }); f.shape([[0, 4.98], [0.42, 5.02], [3.9, 8.62], [4.6, 8.62], [8.22, 5.02], [W, 5.02]], 3, 0.07, SLATE); f.box(3.72, 4.78, 8.86, 8.96, 0.12, "#8c9094", { back: -0.45 }); f.box(8.28, W + 0.05, 5.24, 5.31, 0.13, "#6d7174", { back: -0.45 }); f.box(-0.03, 0.3, 5.18, 5.25, 0.13, "#6d7174", { back: -0.45 });
  b.add(b.ring(...f.at(9.12, -0.12), 0.05, 6), 5.28, 5.44, "#6d7174"); b.add(b.ring(...f.at(9.12, -0.12), 0.11, 8), 5.42, 5.62, "#7f8386", { roof: "dome", rise: 0.1 });
  for (let z = 3.22; z < 8.5; z += 0.24) { const l = z < 4.95 ? 0.03 : 0.5 + (z - 5.02) * 0.967, q = z < 4.95 ? W - 0.03 : 8.14 - (z - 5.02) * 1.005; if (q - l > 0.3) f.box(l, q, z, z + 0.03, 0.084, ROW); }
  // Windows deep in white frames, on white ledges
  for (const [u0, u1] of [[0.65, 2.05], [2.45, 3.8], [4.3, 5.65], [6.15, 7.4]]) {
    const u = (u0 + u1) / 2, w = u1 - u0; for (const [p, q, a, c] of [[u0, u0 + 0.12, 3.95, 5.78], [u1 - 0.12, u1, 3.95, 5.78], [u0, u1, 5.66, 5.78]]) f.box(p, q, a, c, 0.27, WHITE);
    f.box(u0, u1, 3.95, 5.7, 0.085, "#e2e1dc"); f.win(u, w - 0.38, 3.98, 5.6, { cols: 2, d: 0.1, shut: 0.52, shutter: "#dcdcd7" });
  }
  for (const [u0, u1] of [[0.58, 2.12], [2.36, 5.73], [6.07, 7.48]]) f.box(u0, u1, 3.8, 3.95, 0.33, WHITE);
  // The board over the shop, which goes on over the passage to the next house
  f.box(0, 10.3, 2.52, 2.94, 0.42, WHITE, { back: -0.55 }); for (const z of [2.62, 2.73, 2.84]) f.box(0, 10.3, z, z + 0.022, 0.435, "#cbcac5", { back: 0.3 });
  f.box(0, 10.32, 2.94, 3, 0.47, "#53575b", { back: -0.55 }); f.cap(0, W, 3, 3.3, 0.42, SLATE);
  const s = wall([-0.5, 0.3], [9, 0.2]); s.box(0, s.long, 0, 2.5, 0.012, WHITE); s.box(0, s.long, 0, 0.16, 0.05, "#a3a19c");
  s.door(0.5, 0.88, 0.16, 2.3, WHITE, { pane: PANE, over: 0.34 }); s.shop(1.05, 1.75, 0.26, 2.32, { frame: WHITE, d: 0.03 }); s.shop(1.9, 2.62, 0.26, 2.32, { frame: WHITE, d: 0.03 }); s.shop(2.72, 5.5, 0.32, 2.32, { frame: WHITE, d: 0.03 }); s.shop(5.6, 8.05, 0.32, 2.32, { frame: WHITE, d: 0.03 });
  add([[8.42, -1.08], [8.92, -1.1], [8.92, -0.6], [8.42, -0.58]], 0, 2.7, WHITE);
  // Plain sides and back
  const g = wall([9, 0.6], [9, 10.75]), k = wall([9, 10.75], [-0.3, 10.75]), t = wall([-0.3, 10.75], [-0.5, 0.6]);
  for (const u of [3.4, 7.4]) g.win(u, 0.9, 1.3, 2.6, { sill: true, sillColor: "#8a8883" }); k.win(1.8, 1.1, 1.2, 2.6); k.win(7.4, 1.1, 1.2, 2.6); k.door(4.6, 1, 0.05, 2.2, "#7b7d7f"); for (const u of [2.9, 6]) k.win(u, 1, 4.6, 5.9, { cols: 2 });
  return { id: "w346630562", name: "Ruggestraße 12", shapeSources: sources(346630562, PHOTO(12), PHOTO(14)), notes: `${MESH} The front follows the photo. The back and the sides are estimated.`, sections: settle(b.out, 90.15) };
}

/** Ruggestraße 14: a tall gable of gray slates with a small hip, which gets narrower toward the back, over a white shop. */
export function ruggestrasse_14() {
  const b = house(441028.761, 5742138.303, -98.02), { add, wall, facet, block, pane } = b;
  const SLATE = "#6f7071", ROW = "#5d5e60", WHITE = "#eeedea", TILE = "#85898c", FRAME = "#f0f0ec", DARK = "#3c4046";
  const A = [-0.38, -0.4], B = [9.87, -0.75], C = [8.4, 11.4], D = [3.3, 11.6], top = 11.45, eave = 6.85, P = [4.8, 1.7, top], Q = [5.9, 11.75, top], L = [-0.5, -0.38, eave], R = [10, -0.74, eave], H = [2.95, -0.5, 10.05], K = [6.45, -0.62, 10.05], M = [3.18, 11.68, eave], N = [8.5, 11.5, eave];
  add([A, B, C, D], 0, 6.9, SLATE);
  for (const t of [[L, H, P], [L, P, Q], [L, Q, M], [K, R, P], [R, N, Q]]) facet(t, 6.6, SLATE, TILE); const up = facet([R, Q, P], 6.6, SLATE, TILE); facet([H, K, P], 6.6, SLATE, TILE);
  block(5.68, 6.42, 7.9, 8.8, 9.6, 12.12, SLATE); block(5.58, 6.52, 7.8, 8.9, 12.1, 12.3, "#4e5053"); pane(7.15, 7.95, 3, 4, up);
  const f = wall(A, B), W = f.long, edge = [[-0.12, 6.78], [3.33, 10.02], [6.84, 10.02], [W + 0.13, 6.78]];
  f.gable(edge, 6.5, SLATE, "#a9acad", { d: 0.05, thick: 0.17 }); f.box(3.2, 6.97, 9.96, 10.1, 0.34, "#8f9396"); f.box(3.35, 6.82, 9.8, 9.96, 0.2, "#c9c8c3");
  for (let z = 4.62; z < 9.8; z += 0.25) { const l = max(0.03, (z - 6.95) * 1.065 + 0.1), q = min(W - 0.03, W - (z - 6.95) * 1.075 - 0.1); f.box(l + 0.12, q - 0.12, z, z + 0.03, 0.084, ROW); }
  // The slates swing out over the shop
  f.cap(0, W, 3.74, 4.5, 0.34, SLATE); f.box(0, W, 3.66, 3.76, 0.36, "#9a9ea0"); f.box(0, W, 3.52, 3.68, 0.12, WHITE);
  for (const [u0, u1, shut] of [[0.6, 1.9, 0], [2.5, 3.85, 0], [4.2, 5.55, 0], [6.1, 7.5, 1], [8.1, 9.55, 1]]) { f.win((u0 + u1) / 2, u1 - u0 - 0.24, 4.95, 6.24, { cols: shut ? 1 : 2, frame: FRAME, d: 0.1, sur: WHITE, st: 0.12, sd: 0.17, top: 0.12, shut: shut || 0.12, shutter: "#dddcd7" }); f.box(u0 - 0.03, u1 + 0.03, 6.33, 6.39, 0.21, WHITE); f.box(u0 - 0.02, u1 + 0.02, 4.86, 4.95, 0.2, "#b9b8b3"); }
  f.win(5.06, 1.16, 8.06, 8.98, { cols: 1, frame: FRAME, d: 0.1, sur: WHITE, st: 0.12, sd: 0.17, top: 0.12 }); f.box(4.3, 5.84, 7.98, 8.06, 0.2, "#b9b8b3"); f.louvre(3.66, 4.28, 8, 9.06, "#d3d2cc", { d: 0.12 });
  // The shop
  f.box(0, W, 0, 3.54, 0.02, WHITE); f.box(0, W, 0, 0.36, 0.05, "#d3d1cb"); for (const [u0, u1] of [[6.2, 7.2], [7.6, 8.6]]) f.box(u0, u1, 0.06, 0.32, 0.065, DARK, { windows: "glass" });
  for (const [u0, u1] of [[0.35, 3.4], [5.7, 9.1]]) { f.box(u0, u1, 2.96, 3.48, 0.14, "#f7f6f3"); f.box(u0 - 0.03, u1 + 0.03, 3.48, 3.53, 0.18, "#b9bab8"); } f.box(3.5, 5.55, 3.02, 3.44, 0.035, "#9aa3a8", { windows: "glass" });
  f.shop(0.3, 3.32, 0.8, 2.9, { frame: "#f1f0ed", d: 0.035 }); f.shop(5.7, 9.02, 0.8, 2.9, { frame: "#f1f0ed", d: 0.035 }); for (const [u0, u1] of [[0.25, 3.37], [5.65, 9.07]]) f.box(u0, u1, 0.72, 0.8, 0.14, "#c4c3be");
  f.shop(3.5, 4.32, 0.24, 2.92, { frame: "#f1f0ed", d: 0.035 }); f.door(4.92, 1.06, 0.2, 2.92, "#f1f0ed", { pane: "#46515b", over: 0.5, d: 0.04 }); f.box(3.48, 5.6, 0, 0.2, 0.4, "#9b9994"); f.box(9.22, 9.96, 0.3, 3.28, 0.05, "#94989a"); f.box(9.57, 9.6, 0.32, 3.26, 0.064, "#83878a");
  // Plain sides and back, seen only from the yard
  const s = wall(B, C), t = wall(D, A), k = wall(C, D); s.box(0.45, 3, 4.4, 6.72, 0.03, "#dedcd7"); s.box(0, s.long, 6.72, 6.84, 0.16, "#3b3e41"); t.box(0, t.long, 6.72, 6.84, 0.16, "#3b3e41"); for (const u of [5.4, 9.2]) { s.win(u, 1, 4.9, 6.2, { sill: true, sillColor: WHITE }); s.win(u, 1, 1.4, 2.8, { sill: true, sillColor: WHITE }); } for (const u of [4, 8]) t.win(u, 1, 4.9, 6.2, { sill: true, sillColor: WHITE }); k.win(1.5, 1, 4.9, 6.2); k.win(3.6, 1, 4.9, 6.2); k.win(1.5, 1, 1.3, 2.6); k.door(3.6, 1, 0.05, 2.2, "#7b7d7f"); k.win(2.5, 0.9, 7.8, 9.1);
  return { id: "w346630578", name: "Ruggestraße 14", shapeSources: sources(346630578, PHOTO(14), PHOTO(12)), notes: `${MESH} The front follows the photo. The sides and the back are estimated.`, sections: settle(b.out, 90.3) };
}

/** Ruggestraße 32: brick with white window frames, pilasters and a white cornice, with its ridge along the street and a tall gable of plain brick on the left. */
export function ruggestrasse_32() {
  const b = house(441125.186, 5742189.04, -157.76), { add, wall, chimney } = b;
  const BRICK = "#aa7d6f", GABLE = "#ad5139", WHITE = "#efede6", CREAM = "#e2dfd5", STONE = "#b3a690", TILE = "#ba6a55", FOOT = "#b4a994", side = line([-0.05, 0], [10, -0.45]);
  add([[0, -0.05], [11.7, -0.05], [11.4, 10.9], [7.3, 10.9], [7.3, 10], [-0.45, 10]], 0, 6.5, GABLE);
  const r = across(b, { front: [-0.3, 6.7], back: [10.12, 6.2], top: [4.87, 11.35], left: (y) => side(y) - 0.02, right: line([-0.05, 11.72], [10.9, 11.42]), wall: GABLE, tile: TILE });
  b.plane([[7.2, 10.05], [11.42, 10.05], [11.4, 11], [7.2, 11]], 5.4, ([, y]) => r.B(y), GABLE, TILE);
  for (const [x0, x1, y0, y1] of [[5.6, 10, 5.4, 6.75], [2, 10, 6.8, 9.2]]) { const n = Math.round((x1 - x0) / 1.02), w = (x1 - x0) / n; for (let i = 0; i < n; i++) flat(b, x0 + i * w + 0.02, x0 + (i + 1) * w - 0.02, y0, y1, ([, y]) => r.B(y), "#2c3442", 0.12); }
  chimney(8, 4.4, 0.7, 0.5, 10.6, 11.9, GABLE, "#6d6a66"); b.gutter(-0.1, 11.85, -0.36, 6.74, "#8a8d8f");
  const f = wall([0, -0.05], [11.7, -0.05]), W = f.long;
  f.box(0, W, 0.4, 6.5, 0.012, BRICK); f.box(0, W, 0, 0.42, 0.045, shade(FOOT, -14)); f.stones(0, W, 0, 0.42, [FOOT, shade(FOOT, 8), shade(FOOT, -8)], { high: 0.42, long: 1.1, d: 0.06 });
  // The cornice, the band under the upper windows and the pilasters at both ends
  f.box(0, W, 6.24, 6.42, 0.1, WHITE); f.dentils(0.6, W - 0.1, 6.36, 6.5, WHITE, { step: 0.3, d: 0.17 }); f.box(-0.05, W + 0.05, 6.48, 6.62, 0.26, WHITE); f.box(0, W, 4.24, 4.36, 0.09, WHITE); f.box(0, W, 4.18, 4.24, 0.05, CREAM);
  for (const [u0, u1] of [[0.04, 0.58], [W - 0.18, W]]) { f.box(u0, u1, 0.42, 1.3, 0.12, WHITE); f.box(u0, u1, 1.3, 4, 0.07, WHITE); for (let u = u0 + 0.09; u < u1 - 0.08; u += 0.13) f.box(u, u + 0.06, 1.45, 3.85, 0.1, WHITE); f.box(u0 - 0.03, u1 + 0.02, 4, 4.2, 0.13, WHITE); f.box(u0, u1, 4.36, 6.05, 0.07, WHITE); f.box(u0 + 0.06, u1 - 0.05, 4.55, 5.9, 0.09, CREAM); f.box(u0 - 0.03, u1 + 0.02, 6.05, 6.24, 0.15, WHITE); }
  // Upper windows: flat arches in white frames with ears and an apron
  for (const [u0, u1] of [[0.75, 2], [2.65, 3.95], [4.8, 6.1], [6.95, 8.25], [8.65, 9.95], [10.15, 11.45]]) {
    const u = (u0 + u1) / 2, w = 0.84; f.box(u - w / 2 - 0.16, u + w / 2 + 0.16, 4.36, 5.75, 0.08, WHITE); f.under(u - w / 2 - 0.16, u + w / 2 + 0.16, 5.7, (x) => 6.16 - 0.34 * ((x - u) / 0.58) ** 2, 6, 0.08, WHITE); f.box(u0, u1, 5.42, 5.62, 0.1, WHITE); f.box(u - 0.09, u + 0.09, 5.9, 6.22, 0.13, WHITE);
    f.win(u, w, 4.46, 5.94, { cols: 2, bar: 0.32, arch: 0.18, d: 0.104 }); f.box(u - w / 2 - 0.1, u + w / 2 + 0.1, 3.98, 4.2, 0.06, WHITE); f.box(u - w / 2 + 0.02, u + w / 2 - 0.02, 4.03, 4.14, 0.075, CREAM);
  }
  const lower = (u0, u1) => { const u = (u0 + u1) / 2, w = u1 - u0 - 0.4; f.win(u, w, 1.32, 3.04, { cols: 2, bar: 0.3, sur: WHITE, st: 0.18, sd: 0.08, top: 0.18, d: 0.03, sill: true }); f.box(u0 - 0.04, u1 + 0.04, 3.18, 3.28, 0.16, WHITE); f.box(u - 0.09, u + 0.09, 3, 3.2, 0.13, WHITE); f.box(u0 + 0.08, u1 - 0.08, 0.62, 1.1, 0.045, shade(BRICK, -10)); };
  lower(4.8, 6.2); lower(8.6, 9.95); lower(10.15, 11.5);
  // The shop window, the door with its top light and steps, and an empty sign board
  f.box(0.9, 3.85, 0.42, 3.5, 0.06, WHITE); f.box(0.82, 3.93, 3.46, 3.62, 0.2, WHITE); f.box(1.1, 3.65, 3.14, 3.4, 0.085, CREAM); f.shop(1.12, 3.62, 0.62, 3, { n: 1, frame: "#d8d4c9", d: 0.075 }); f.box(1.06, 3.7, 0.5, 0.62, 0.14, STONE);
  f.box(5.7, 9.6, 3.46, 3.86, 0.1, "#f3f2ee"); f.box(5.66, 9.64, 3.86, 3.9, 0.13, "#c9c8c3");
  f.box(6.92, 8.36, 0.42, 3.24, 0.06, WHITE); f.box(6.84, 8.44, 3.2, 3.32, 0.18, WHITE); f.door(7.64, 1.06, 0.48, 3, "#7a4a30", { leaves: 1, over: 0.62, d: 0.075, pane: "#5b5148" }); f.box(6.95, 8.35, 0, 0.44, 0.5, STONE); f.box(6.85, 8.45, 0, 0.26, 0.85, STONE); f.box(6.8, 8.5, 0, 0.1, 1.15, shade(STONE, -12));
  f.pipe(0.69, 0.3, 6.5, "#8a8d8f", 0.14);
  // The gable on the left, with bricked-up windows beside the one in the attic
  const g = wall([-0.45, 10], [0, -0.05]), G = g.long; g.box(0, G, 0, 0.52, 0.09, "#a0977f");
  g.gable([[-0.12, 6.22], [(10 - 4.87) * (G / 10.05), 11.4], [G + 0.32, 6.74]], 0.5, GABLE, WHITE, { d: 0.03 });
  const plain = (u0, u1, z0, z1, more) => { const u = (u0 + u1) / 2; g.win(u, u1 - u0, z0, z1, { cols: 2, bar: 0.3, d: 0.07, sill: true, sillColor: "#8a4232", ...more }); g.hood(u, u1 - u0 + 0.1, z1, 0.06, "#8a4232", { thick: 0.22, n: 4, d: 0.07 }); };
  plain(1.6, 3.2, 1.3, 2.8); plain(5.7, 6.5, 0.6, 2.3); plain(5.1, 5.9, 4.2, 5.5); g.win(5.45, 0.52, 7.27, 8.35, { cols: 1, bar: 0.32, d: 0.07 }); for (const [u0, u1] of [[4.1, 4.45], [6.4, 6.8]]) g.box(u0, u1, 7.27, 8.35, 0.07, "#cdbfae"); g.box(3.7, 6.95, 7.1, 7.27, 0.12, "#a9988a"); g.disc(5.35, 9.55, 0.2, 0.07, "#2e2b2a", 8);
  add(b.ring(...g.at(3.55, 0.2), 0.12, 8), 1.8, 12, "#2f3234"); g.box(3.5, 3.6, 1.75, 1.95, 0.22, "#2f3234"); for (const z of [3.4, 6, 8.6]) g.box(3.4, 3.7, z, z + 0.06, 0.34, "#4b4e50");
  // Plain right side and back
  const s = wall([11.7, -0.05], [11.4, 10.9]), k = wall([11.4, 10.9], [7.3, 10.9]), t = wall([7.3, 10], [-0.45, 10]); s.box(0, s.long, 0, 0.45, 0.09, "#a0977f"); s.gable([[0, 7.05], [4.92, 11.4], [s.long + 0.1, 5.8]], 0.4, GABLE, WHITE, { d: 0.03 });
  for (const u of [3.4, 6.4]) s.win(u, 0.9, 7.3, 8.5, { sill: true, sillColor: "#8a4232", d: 0.07 }); s.win(7, 0.9, 4.2, 5.6, { sill: true, sillColor: "#8a4232", d: 0.07 }); for (const [w, u] of [[k, 2], [t, 1.8], [t, 5.4]]) for (const z of [1.2, 4.1]) w.win(u, 1, z, z + 1.4, { sill: true, sillColor: "#8a4232" });
  return { id: "w346630596", name: "Ruggestraße 32", shapeSources: sources(346630596, PHOTO(32)), notes: `${MESH} The front and the gable on the left follow the photo. The right side and the back are estimated.`, sections: settle(b.out, 89.84) };
}

/** Ruggestraße 2: brown brick with sandstone frames, three flat dormers with slates at the sides, and a shop under a long dark canopy. */
export function ruggestrasse_2() {
  const b = house(441002.528, 5742087.178, -170.78), { add, wall, facet, chimney } = b;
  const BRICK = "#7a534c", STONE = "#cbb68c", TILE = "#45474c", SLATE = "#5b5e61", SHEET = "#b4b8ba", FRAME = "#eeede8", GRANITE = "#2c2d30", CANOPY = "#4b4e56", GRAY = "#8d8f92", PLASTER = "#9a8f80";
  const A = [0.1, 0.35], B = [15.4, -0.55], C = [16.05, 9.89], D = [1.8, 10.65], E = [0.99, 5.7], slope = (B[1] - A[1]) / (B[0] - A[0]), Y = (x) => A[1] + slope * (x - A[0]);
  // The way in lies back between two shop windows, so the ground floor has a notch
  add([A, [5.7, Y(5.7)], [6.6, 1.7], [8.7, 1.6], [8.9, Y(8.9)], [12.5, Y(12.5)], B, C, D, E], 0, 3.2, BRICK); add([A, B, C, D, E], 3.15, 6.75, BRICK); add([[11.5, 10], [16.1, 9.8], [17.1, 15.9], [11.6, 15.9]], 0, 4.4, BRICK, { roofColor: "#8b8d8e" });
  const front = facet([[-0.05, 0.05, 6.8], [15.45, -0.86, 6.8], [15.65, 4.8, 11.35], [0.85, 5.72, 11.35]], 6.68, BRICK, TILE); facet([[0.85, 5.72, 11.35], [15.65, 4.8, 11.35], [16.12, 10.15, 8.35], [1.78, 10.95, 8.35]], 6.6, BRICK, TILE); chimney(12.8, 4, 0.9, 0.7, 9.8, 11.95, BRICK, "#6e6f70");
  const f = wall(A, B), W = f.long, left = wall(E, A), right = wall(B, C);
  // The brick cornice and the gutter
  f.box(0, W, 6.3, 6.42, 0.05, shade(BRICK, -14)); f.box(0, W, 6.42, 6.54, 0.1, BRICK); f.box(0, W, 6.54, 6.7, 0.16, shade(BRICK, -8)); f.box(0.06, W + 0.1, 6.7, 6.84, 0.36, "#8b8c8a"); f.box(0.06, W + 0.1, 6.82, 6.86, 0.38, "#c9cbca"); f.pipe(W, 6, 6.72, "#8a8f93", 0.12);
  // Three dormers: slates at the sides, two narrow windows each, and a flat roof that reaches far out
  for (const [x0, x1] of [[2.3, 4.95], [5.65, 8.6], [9.1, 12.05]]) {
    const d = -0.62, u0 = x0 - 0.1, u1 = x1 - 0.1, w = u1 - u0; f.box(u0, u1, 7.2, 8.78, d, SLATE, { back: -3.1 }); f.box(u0 - 0.32, u1 + 0.32, 8.76, 8.9, d + 0.42, SHEET, { back: -3.3 }); f.box(u0 - 0.3, u1 + 0.3, 8.68, 8.77, d + 0.38, "#6b6d6e", { back: -3.2 });
    const q = wall(f.at(u0, d), f.at(u1, d)); for (const u of [w * 0.3, w * 0.72]) { q.box(u - 0.36, u + 0.36, 7.4, 8.6, 0.03, FRAME); for (const s of [-0.16, 0.16]) q.box(u + s - 0.12, u + s + 0.12, 7.5, 8.52, 0.052, PANE, { windows: "glass" }); } q.rows(0, w, 7.3, 8.66, 0.28, shade(SLATE, -16)); q.pipe(w - 0.12, 7.2, 8.7, "#a5a9ab", 0.1);
    for (const s of [wall(f.at(u1, d), f.at(u1, d - 2.4)), wall(f.at(u0, d - 2.4), f.at(u0, d))]) for (let z = 7.75; z < 8.7; z += 0.24) s.box(s === undefined ? 0 : 0.05, 2.35, z, z + 0.03, 0.012, shade(SLATE, -16));
  }
  // Windows deep in sandstone
  const window = (u0, u1, cols) => { const u = (u0 + u1) / 2, w = u1 - u0; f.win(u, w - 0.36, 4.4, 5.72, { cols, frame: FRAME, sur: STONE, st: 0.17, sd: 0.11, top: 0.13 }); f.box(u0 - 0.06, u1 + 0.06, 4.28, 4.4, 0.18, STONE); f.box(u0 - 0.05, u1 + 0.05, 5.86, 6.1, 0.015, shade(BRICK, -12)); };
  window(3.2, 5.5, 3); window(6.35, 7.65, 2); window(8, 9.3, 2); window(10.1, 12.3, 3);
  // The tall window of the stairs, with a white beam across it, and the small pipes beside it
  f.box(13.72, 15.34, 3.78, 5.95, 0.02, shade(BRICK, -26)); f.win(14.53, 1.5, 3.86, 5.2, { cols: 3, frame: FRAME, pane: "#a5a18c", d: 0.034 }); f.win(14.53, 1.5, 5.4, 5.88, { cols: 3, frame: FRAME, pane: "#a5a18c", d: 0.034 }); f.box(13.7, 15.36, 5.2, 5.4, 0.08, "#e9e8e3"); f.box(13.7, 15.36, 3.74, 3.84, 0.1, "#e9e8e3");
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const u = 12.68 + i * 0.19, z = 5.02 + k * 0.21; f.box(u - 0.055, u + 0.055, z - 0.055, z + 0.055, 0.05, "#b0684f"); f.box(u - 0.025, u + 0.025, z - 0.025, z + 0.025, 0.062, "#2f2a28"); } f.box(9.55, 9.75, 5.95, 6.12, 0.04, GRAY); f.box(12.42, 12.6, 5.98, 6.14, 0.05, "#e9e8e3");
  // The canopy and the shop
  f.box(-0.4, 15.36, 3.16, 3.44, 1.02, CANOPY, { back: -0.1 }); f.box(-0.42, 15.38, 3.42, 3.5, 1.06, "#6c707a", { back: -0.1 }); f.box(-0.35, 15.3, 3.1, 3.18, 0.96, "#a7a5a0", { back: -0.1 }); f.box(0, W, 3.5, 3.72, 0.06, "#cfcdc6");
  f.box(0, 5.62, 2.9, 3.12, 0.03, GRANITE); f.box(0, 0.86, 0, 2.9, 0.03, GRANITE); f.shop(0.86, 5.62, 0.42, 2.9, { n: 2, frame: GRANITE, d: 0.03 }); f.box(0, 5.62, 0, 0.42, 0.06, GRANITE); f.shop(8.95, 12.42, 0.46, 2.94, { n: 2, frame: "#303236", d: 0.03 }); f.box(8.9, 12.5, 0, 0.46, 0.06, GRANITE); f.box(8.9, 12.5, 2.94, 3.12, 0.05, GRANITE);
  for (const [p, q, more] of [[[5.7, Y(5.7)], [6.6, 1.7], { n: 1 }], [[6.6, 1.7], [8.7, 1.6], { n: 2, over: 0.5 }], [[8.7, 1.6], [8.9, Y(8.9)], { n: 1 }]]) { const g = wall(p, q); g.box(0, g.long, 0, 3.12, 0.02, GRANITE); g.shop(0.06, g.long - 0.06, 0.3, 2.92, { frame: "#dcdbd6", d: 0.035, ...more }); }
  f.box(12.46, W, 0, 3.12, 0.045, GRANITE); f.box(12.56, 13.08, 0, 3.12, 0.09, "#55575c"); f.box(13.12, 14.16, 0.1, 2.75, 0.06, "#1f2022"); f.door(13.64, 0.92, 0.12, 2.6, "#3a3c3f", { pane: "#4a525a", d: 0.075 }); f.box(14.26, 15.12, 1.12, 2.74, 0.065, "#d9cfb4"); f.box(14.38, 15, 1.24, 2.62, 0.09, PANE, { windows: "glass" });
  // The plastered gable on the left over the lower house next door, and plain windows at the back
  left.gable([[0, 11.42], [5.55, 6.86]], 4.6, PLASTER, "#4b4d50", { d: 0.03 }); left.box(0, left.long, 4.6, 6.86, 0.05, PLASTER); right.gable([[0, 6.86], [5.55, 11.42], [right.long + 0.2, 8.45]], 4, BRICK, "#4b4d50", { d: 0.03 }); for (const u of [2.6, 6.6]) right.win(u, 1, 4.5, 5.8, { sill: true, sillColor: STONE, d: 0.07 }); right.win(5.4, 0.9, 7.6, 8.8, { sill: true, sillColor: STONE, d: 0.07 });
  const k = wall(C, D); for (const u of [1.6, 5, 8.4, 11.8]) { k.win(u, 1.3, 4.7, 6, { sill: true, sillColor: STONE }); if (u > 5) k.win(u, 1.3, 1.2, 2.6, { sill: true, sillColor: STONE }); }
  return { id: "w346630642", name: "Ruggestraße 2", shapeSources: sources(346630642, PHOTO(2)), notes: `${MESH} The front, its dormers and the shop follow the photo. The right side and the back are estimated.`, sections: settle(b.out, 89.39) };
}

/** The house beside number 32: yellow plaster in two shades, white window frames and a dark roof with its ridge along the street. */
export function ruggestrasse_30() {
  const b = house(441111.688, 5742181.712, -156.06), { add, wall, pane } = b;
  const YELLOW = "#e3c77a", CREAM = "#eed9a2", WHITE = "#e6e8ec", TILE = "#474a4f", FOOT = "#5d5f63", BRICK = "#8a4a3b", front = -0.22, right = 13.55;
  add([[0, front], [right, front], [right, 9.85], [0, 9.85]], 0, 7.05, YELLOW);
  const r = b.saddle({ x0: -0.05, x1: right + 0.05, front: [front - 0.32, 7.2], back: [10.15, 7], top: [4.9, 12.02], wall: YELLOW, tile: TILE, tileBack: "#5b5f64", base: 6.9 });
  for (const [x, y, w] of [[0.5, 4.35, 0.75], [5.95, 4.05, 0.8]]) { b.block(x - w / 2, x + w / 2, y - 0.3, y + 0.3, 10.8, 12.75, BRICK); b.block(x - w / 2 - 0.06, x + w / 2 + 0.06, y - 0.36, y + 0.36, 12.45, 12.62, shade(BRICK, 10)); b.block(x - w / 2 - 0.02, x + w / 2 + 0.02, y - 0.32, y + 0.32, 12.75, 12.85, shade(BRICK, -14)); }
  for (const [x0, x1, y0, y1] of [[2.75, 3.85, 1.25, 2.3], [8.3, 9.4, 1.25, 2.3]]) pane(x0, x1, y0, y1, ([, y]) => r.F(y)); pane(4, 5.1, 7.6, 8.7, ([, y]) => r.B(y));
  const f = wall([0, front], [right, front]), W = f.long; b.gutter(-0.1, right + 0.1, front - 0.36, 7.2, "#54575a");
  f.box(0, W, 0.48, 3.28, 0.012, CREAM); f.box(0, W, 0, 0.5, 0.04, FOOT); f.box(0, W, 6.48, 6.92, 0.05, "#e2ddd0"); f.box(0, W, 6.8, 6.95, 0.2, "#cfcabd"); f.pipe(0.16, 0.1, 7, "#4c4f52");
  // Windows deep in light frames, with bars above and a crossbar below
  const window = (u0, u1, z0, z1, more) => { const u = (u0 + u1) / 2, w = u1 - u0; f.win(u, w - 0.26, z0, z1 - 0.12, { cols: 2, sur: WHITE, st: 0.12, sd: 0.1, top: 0.1, d: 0.03, ...more }); f.box(u0 - 0.06, u1 + 0.06, z1 - 0.02, z1 + 0.05, 0.15, "#f1f1ee"); f.box(u0 - 0.05, u1 + 0.05, z0 - 0.08, z0, 0.15, "#c9c5b8"); };
  for (const u of [0.35, 1.9, 3.7, 5.5, 7.25, 9, 10.75, 12.15]) window(u, u + 1.12, 4.65, 6.25, { rows: 3 });
  window(1.05, 2.35, 1.2, 3.05, { bar: 0.26 }); for (const u of [3.75, 5.5, 9.05, 10.75, 12.15]) window(u, u + 1.12, 1.2, 3.05, { bar: 0.26 });
  f.box(7.12, 8.42, 0.2, 3, 0.1, WHITE); f.box(7.06, 8.48, 2.98, 3.06, 0.15, "#f1f1ee"); f.door(7.77, 1, 0.24, 2.88, "#eceae4", { over: 0.52, d: 0.115 }); f.box(7.05, 8.5, 0, 0.22, 0.45, "#8f8c86");
  // The gable toward number 32 is covered with brown boards along its edge
  const g = wall([0, 9.85], [0, front]), s = wall([right, front], [right, 9.85]), k = wall([right, 9.85], [0, 9.85]), at = (w, side, color = YELLOW) => { w.gable(side ? [[-0.25, 7.25], [4.9 - front, 12.1], [10.3, 7.1]] : [[-0.25, 7.1], [4.95, 12.1], [10.3, 7.25]], 0.6, color, "#6a4c44", { d: 0.03, thick: 0.26 }); w.box(0, w.long, 0, 0.5, 0.07, FOOT); for (const u of [3.6, 6.2]) w.win(u, 0.9, 7.6, 8.9, { sur: WHITE, d: 0.07, st: 0.1 }); };
  at(g, 0, "#80594e"); at(s, 1); g.win(3.2, 1, 4.6, 5.9, { sur: WHITE, d: 0.07, st: 0.1 }); for (const u of [1.6, 4.6, 7.6, 11]) { k.win(u, 1.1, 4.4, 5.9, { sur: WHITE, st: 0.1 }); k.win(u, 1.1, 1.2, 2.7, { sur: WHITE, st: 0.1 }); }
  return { id: "w346630581", name: "Ruggestraße 30", shapeSources: sources(346630581, PHOTO(32)), notes: `${MESH} The left three quarters of the front and the roof follow the photo of the house next door. The right end, the sides and the back are estimated.`, sections: settle(b.out, 90.18) };
}

/** Ruggestraße 29: a long white house with a red roof and flat zinc dormers, and beside it a narrow one of slates and dark glazed tiles, with a row of nine windows under a cornice that rises in a curve. */
export function ruggestrasse_29() {
  const b = house(441093.728, 5742188.841, 22.03), { add, block, wall, facet, plane } = b;
  const WHITE = "#e4e1d9", BASE = "#8d8f8f", TILE = "#b96a51", DARK = "#5b534c", GLASS = "#4a5058", METAL = "#8e979c", LIGHT = "#b7bfc3", PIPE = "#8a9094";
  add([[0, 0], [16.1, 0], [16.1, 11.1], [-1.5, 11.1]], 0, 7.5, WHITE);
  // The white house
  const r = across(b, { front: [-0.3, 7.66], back: [11.4, 7.66], top: [5.5, 13.7], left: line([0, -0.15], [11.1, -1.62]), right: () => 16.1, wall: WHITE, tile: TILE, tileBack: shade(TILE, -16) });
  const f = wall([0, 0], [16.1, 0]); f.box(0, 16.1, 0, 0.46, 0.03, BASE); f.box(-0.1, 16.1, 7.44, 7.56, 0.24, DARK); b.gutter(-0.2, 16.1, -0.36, 7.7, PIPE); f.pipe(0.45, 0.1, 7.6, PIPE); f.pipe(15.72, 0.1, 7.6, PIPE);
  for (const u of [1.6, 3.78, 5.95, 8.12, 10.3, 12.45, 14.6]) for (const [z0, z1] of [[1.32, 3.18], [5, 6.62]]) { f.win(u, 1.08, z0, z1, { cols: 2, frame: DARK, pane: GLASS }); f.box(u - 0.62, u + 0.62, z0 - 0.08, z0, 0.12, "#77716a"); }
  // Box dormers of zinc, four toward the street and three behind
  for (const [x0, x1, y0, y1, z] of [[3, 4.7, 0.62, 3, 11.1], [5.1, 6.8, 0.62, 3, 11.1], [9.5, 11.2, 0.62, 3, 11.1], [11.6, 13.3, 0.62, 3, 11.1], [0.9, 2.4, 8.2, 10.5, 11], [5.1, 6.7, 8.2, 10.5, 11], [9.5, 11, 8.2, 10.5, 11]]) {
    const back = y0 > 5; block(x0, x1, y0, y1, 8.2, z - 0.1, METAL); block(x0 - 0.12, x1 + 0.12, y0 - 0.14, y1 + 0.14, z - 0.12, z, LIGHT);
    const q = back ? wall([x1, y1], [x0, y1]) : wall([x0, y0], [x1, y0]); q.win(q.long / 2, q.long - 0.3, 9.1, z - 0.28, { cols: 2, frame: DARK, pane: GLASS, d: 0.03 }); q.box(0, q.long, 8.9, 9.02, 0.08, LIGHT);
  }
  const g = wall([-1.5, 11.1], [0, 0]), k = wall([16.1, 11.1], [-1.5, 11.1]); g.gable([[-0.3, 7.7], [5.65, 13.76], [11.5, 7.7]], 0.5, WHITE, "#8a5442", { d: 0.03, thick: 0.18 }); g.box(0, g.long, 0, 0.5, 0.07, BASE);
  for (const u of [3.4, 7.6]) for (const z of [1.3, 4.9]) g.win(u, 1, z, z + 1.6, { frame: DARK, pane: GLASS, d: 0.07 }); g.win(5.6, 1, 8.4, 9.9, { frame: DARK, pane: GLASS, d: 0.07 }); for (let i = 0; i < 6; i++) for (const z of [1.3, 5]) k.win(2 + i * 2.7, 1.1, z, z + 1.6, { frame: DARK, pane: GLASS });

  // The house of slates: glazed tiles below, dark plaster above, and a parapet that hides a flat strip of roof
  const X = 16.1, W = 8.8, SLATE = "#565b5f", ROOF = "#6f7579", PALE = "#aebab4", WALL = "#4a524f", TILES = ["#4b412c", "#55492f", "#43391f", "#4a3626", "#3d3d2b"], FIELD = "#40382a", FRAME = "#ecebe6", PLASTER = "#e4e1da", side = line([0, 24.9], [11.1, 25.6]);
  add([[X, 0], [X + W, 0], [25.6, 11.1], [X, 11.1]], 0, 7.35, PLASTER, { roofColor: "#c9cbc6" }); add([[X, 2.3], [side(2.3), 2.3], [side(9.6), 9.6], [X, 9.6]], 7.3, 9.9, SLATE);
  const s = wall([X, 0], [X + W, 0]), top = (u) => { const t = Math.abs(u - 4.4); return 7.36 + 1.26 * (Math.cos(Math.PI * min(t / 2.75, 1)) + 1) * 0.5; };
  s.box(0, W, 0, 7.3, 0.02, WALL); s.box(0, W, 0, 0.5, 0.035, BASE);
  for (const [u0, u1] of [[0, 0.92], [7.98, W]]) { s.box(u0, u1, 0, 0.42, 0.14, "#3c372b"); s.stones(u0, u1, 0.42, 3.72, TILES, { high: 0.3, long: 0.34, d: 0.06 }); } s.stones(0, W, 3.74, 4.24, TILES, { high: 0.25, long: 0.42, d: 0.06 }); s.box(0, W, 3.68, 3.75, 0.12, "#2f2c26"); s.box(-0.02, W + 0.02, 4.24, 4.34, 0.14, "#2f2c26");
  // Nine narrow windows in three groups
  s.box(1.14, 8.44, 4.9, 6.92, 0.035, "#3a413f"); s.box(1.08, 8.5, 4.84, 4.93, 0.13, PALE); s.box(1, 8.56, 6.9, 7, 0.16, "#2f3331");
  for (let n = 0; n < 9; n++) { const u0 = 1.24 + n * 0.795 + Math.floor(n / 3) * 0.02, u1 = u0 + 0.7; s.box(u0, u0 + 0.3, 4.96, 6.88, 0.09, PALE); s.box(u0 + 0.3, u1, 4.96, 6.88, 0.05, FRAME); for (const [a, c] of [[5.02, 5.84], [5.98, 6.82]]) s.box(u0 + 0.36, u1 - 0.05, a, c, 0.072, GLASS, { windows: "glass" }); s.box(u0 + 0.3, u1, 5.86, 5.96, 0.1, FRAME); } for (const u of [3.62, 6.02]) s.box(u - 0.07, u + 0.05, 4.93, 6.9, 0.14, "#333937");
  for (const u of [0.62, 8.2]) { s.box(u - 0.2, u + 0.2, 6.55, 7.12, 0.08, PALE); for (const t of [-0.14, 0, 0.14]) s.box(u + t - 0.05, u + t + 0.05, 6.46, 6.56, 0.08, PALE); }
  // The cornice in a curve, with a field of tiles under it. The name on it is left out
  s.under(1.5, 7.3, 7, (u) => top(u) - 0.1, 20, 0.04, WALL, { back: -0.25 }); s.under(2.45, 6.35, 7.02, (u) => top(u) - 0.24, 14, 0.075, FIELD); for (const z of [7.3, 7.58, 7.86, 8.14]) s.box(4.4 - (8.7 - z) * 1.22, 4.4 + (8.7 - z) * 1.22, z, z + 0.025, 0.09, "#2f2a20");
  const edge = [-0.08, ...Array.from({ length: 37 }, (_, i) => 1.65 + (i * 5.5) / 36), W + 0.08]; for (let i = 0; i + 1 < edge.length; i++) { const [p, q] = [edge[i], edge[i + 1]], [zp, zq] = [top(p), top(q)]; s.lean(p, q, min(zp, zq) - 0.2, zp + 0.04, zq + 0.04, 0.46, PALE, { back: -0.3 }); }
  for (const u of [0.55, 8.2]) { s.box(u - 0.42, u + 0.42, 7.3, 7.98, -0.05, WALL, { back: -0.7 }); s.box(u - 0.5, u + 0.5, 7.96, 8.08, 0.05, PALE, { back: -0.78 }); }
  // The shop: white frames with a lattice over the panes, and the door between them
  s.box(0.92, 7.98, 0, 0.4, 0.05, "#9a9c9b"); s.box(0.92, 7.98, 0.38, 3.7, 0.045, "#35383a"); for (const [u0, u1, n] of [[1.05, 4.26, 2], [5.66, 7.92, 1]]) { s.shop(u0, u1, 0.4, 2.62, { n, frame: FRAME, pane: GLASS, d: 0.07 }); s.box(u0 - 0.05, u1 + 0.05, 2.6, 2.7, 0.14, FRAME); s.box(u0 - 0.05, u1 + 0.05, 0.36, 0.44, 0.16, FRAME); s.shop(u0, u1, 2.7, 3.52, { frame: FRAME, pane: GLASS, d: 0.07, t: 0.05 }); const m = Math.round((u1 - u0) / 0.64), w = (u1 - u0) / m; for (let i = 0; i < m; i++) { const a = u0 + i * w, c = a + w / 2; for (const [p, zp, q, zq] of [[a, 3.11, c, 3.5], [a, 3.11, c, 2.72], [a + w, 3.11, c, 3.5], [a + w, 3.11, c, 2.72]]) for (let k = 0; k < 4; k++) { const x = p + ((q - p) * (k + 0.5)) / 4, z = zp + ((zq - zp) * (k + 0.5)) / 4; s.box(x - 0.05, x + 0.05, z - 0.055, z + 0.055, 0.1, FRAME); } } }
  s.box(4.26, 5.66, 0.4, 3.52, 0.05, "#2c2f31"); s.door(4.95, 1.02, 0.42, 2.52, FRAME, { pane: "#4d5358", over: 0.4, d: 0.06 }); s.box(4.4, 5.52, 2.62, 3.46, 0.062, GLASS, { windows: "glass" }); s.box(4.3, 5.62, 0, 0.4, 0.5, "#b7a98c"); s.box(4.05, 5.75, 0, 0.22, 0.85, "#a89a7e");
  for (const u of [4.12, 5.78]) { s.box(u - 0.02, u + 0.02, 0, 1.2, 0.85, "#3b3d3e", { back: 0.6 }); s.box(u - 0.02, u + 0.02, 1.16, 1.22, 0.84, "#3b3d3e", { back: 0.08 }); } s.pipe(W - 0.02, 0.1, 7.3, PIPE, 0.16);
  // The big roof with a half hip over the plain wall on the right, and the steep gable in the middle
  const ridge = [22.7, 7.2, 14.45], hip = [[side(4.9), 4.9, 12.5], [side(9.6), 9.6, 11.8]], up = line([0.45, 8.5], [7.2, 14.45]), down = line([7.2, 14.45], [11.15, 10.15]);
  plane([[X, 0.45], [X + 0.75, 0.45], [X + 0.75, 2.3], [side(2.3) - 0.7, 2.3], [side(0.45) - 0.7, 0.45], [side(0.45), 0.45], hip[0].slice(0, 2), [22.7, 7.2], [X, 7.2]], 7.3, ([, y]) => up(y), SLATE, ROOF);
  plane([[X, 7.2], [22.7, 7.2], hip[1].slice(0, 2), [side(11.2), 11.2], [X, 11.2]], 7.3, ([, y]) => down(y), SLATE, shade(ROOF, -18)); facet([ridge, hip[0], hip[1]], 7.3, SLATE, ROOF);
  const h = wall([X + 1, 2.3], [23.9, 2.3]); h.box(0, h.long, 7.4, 10.55, 0.02, SLATE); h.rows(0, h.long, 8, 10.4, 0.26, shade(SLATE, -18), { d: 0.034 }); h.box(-0.1, 1.05, 10.4, 10.62, 0.3, FRAME); h.box(5.35, h.long + 0.15, 10.4, 10.62, 0.3, FRAME); h.box(5.7, h.long + 0.5, 10.62, 10.72, 0.38, "#53585b");
  const m = 20.2, feet = [17.45, 22.95], z0 = 10.6; for (const [x, c] of [[feet[0], ROOF], [feet[1], shade(ROOF, -10)]]) { facet([[x, 2.18, z0], [m, 2.18, 15.05], [m, 7.5, 14.7]], 9.6, SLATE, c); facet([[x, 2.18, z0], [m, 7.5, 14.7], [x, 3.3, z0]], 9.6, SLATE, c); }
  const v = wall([feet[0], 2.18], [feet[1], 2.18]); v.gable([[-0.1, z0], [m - feet[0], 15.12], [5.6, z0]], 9.4, SLATE, "#d9d9d3", { d: 0.06, thick: 0.34 }); for (let z = 10.55; z < 14.4; z += 0.26) { const t = (14.72 - z) * 0.6; v.box(2.75 - t, 2.75 + t, z, z + 0.03, 0.094, shade(SLATE, -18)); }
  for (const u of [1.62, 3.78]) { v.win(u, 1.12, 8.75, 10.5, { cols: 2, bar: 0.34, sur: FRAME, st: 0.2, sd: 0.2, top: 0.12, d: 0.1 }); v.under(u - 0.76, u + 0.76, 10.62, (x) => 10.92 - 0.2 * max(0, Math.abs(x - u) - 0.42) / 0.34, 4, 0.22, FRAME); v.box(u - 0.8, u + 0.8, 8.64, 8.76, 0.26, FRAME); } v.win(2.75, 0.72, 11.98, 13.05, { cols: 1, sur: FRAME, st: 0.15, sd: 0.2, top: 0.13, d: 0.1, sill: true });
  add(b.ring(m, 3.2, 0.05, 6), 14.8, 16.1, "#6d7274"); add(b.ring(m, 3.2, 0.2, 8), 16.05, 16.4, "#4c5052", { roof: "dome", rise: 0.18 }); add(b.ring(m, 3.2, 0.03, 4), 16.4, 16.7, "#4c5052");
  // The plain wall on the right
  const e = wall([24.9, 0], [25.6, 11.1]); e.shape([[0.3, 8.55], [4.92, 12.56], [9.62, 11.86], [11.2, 10.2]], 7, 0.03, "#6a6f72"); e.box(0, e.long, 0, 7.3, 0.05, PLASTER); e.shape([[0.35, 8.4], [4.92, 12.38], [9.6, 11.7], [11.12, 10.1]], 7.2, 0.05, PLASTER);
  for (const [z, q] of [[4.4, 6.2], [1.5, 2.72]]) { e.win(7.85, 1.2, z, q, { cols: 2, frame: "#3f4140", pane: GLASS, d: 0.07 }); e.box(7.18, 8.52, z - 0.08, z, 0.14, "#77716a"); }
  const t = wall([25.6, 11.1], [X, 11.1]); for (const u of [1.8, 5, 8]) for (const z of [1.3, 4.9, 8.2]) t.win(u, 1.1, z, z + 1.5, { frame: DARK, pane: GLASS });
  return { id: "w346630629", name: "Ruggestraße 29", shapeSources: sources(346630629, PHOTO(29)), notes: `${MESH} The slate house and the right end of the white house follow the photo, and the long front of the white house and its dormers follow the mesh. The curved cornice is without the name that stands on it. The left end and the back are estimated.`, sections: settle(b.out, 90.29) };
}

/** Ruggestraße 23: yellow brick with red bands on a base of white stone, a tall gable of red brick toward the street, a red side with yellow edges, and a wall of patterned brick around the garden. */
export function ruggestrasse_23() {
  const b = house(441059.779, 5742175.547, 20.97), { add, block, wall, facet, plane } = b;
  const GOLD = "#c5a45a", RED = "#a55a45", BAND = "#80473c", DARK = "#54504c", STONE = "#d6d2c8", TILE = "#4d5055", SLOPE = "#7c4c40", WHITE = "#eeedea", FRIEZE = "#b9a88f", OLIVE = "#8b8a72";
  const Z = 9.3, main = { front: [0.02, Z], back: [14.55, 9.1], top: [7.3, 14.4] };
  add([[0.35, 0], [5.35, 0], [5.35, 0.33], [14.95, 0.36], [14.95, 12.9], [12.6, 14.3], [0.2, 14.2]], 0, 9.15, RED); block(-2.9, 0.3, 8.2, 14.2, 0, 8.4, RED);
  const F = line(main.front, main.top), B = line(main.top, main.back);
  plane([[2.95, 0.02], [14.97, 0.02], [14.97, 7.3], [2.95, 7.3]], 9.05, ([, y]) => F(y), RED, TILE); plane([[2.95, 7.3], [14.97, 7.3], [14.97, 12.9], [12.6, 14.55], [2.95, 14.55]], 9, ([, y]) => B(y), RED, TILE);
  // The cross roof behind the street gable, flatter at its foot, and the low wing on the left
  const cross = (x0, x1, z0, z1, y0, y1, c) => plane([[x0, 0.4], [x1, 0.4], [x1, y1], [x0, y0]], 9, ([x]) => z0 + ((x - x0) * (z1 - z0)) / (x1 - x0), RED, c);
  cross(0.05, 1, 9.3, 10.45, 7.7, 7.7, TILE); cross(1, 2.95, 10.45, 14.62, 7.7, 7.7, TILE); cross(2.95, 5.55, 14.62, 9.6, 7.7, 0.9, shade(TILE, 8));
  plane([[-2.95, 11.1], [2.95, 11.1], [2.95, 7.95], [-2.95, 7.95]], 8.2, ([, y]) => 8.4 + (y - 7.95) * 0.86, GOLD, TILE); plane([[-2.95, 11.1], [2.95, 11.1], [2.95, 14.5], [-2.95, 14.5]], 8.2, ([, y]) => 11.1 - (y - 11.1) * 0.6, RED, TILE);
  const bay = wall([0.35, 0], [5.35, 0]), f = wall([5.35, 0.33], [14.95, 0.36]), side = wall([5.35, 0], [5.35, 0.33]), g = wall([14.95, 0.36], [14.95, 12.9]), W = f.long, G = bay.long;
  /** The yellow wall with its base of white stone, cellar windows, red bands, the dark ledge between the floors and the frieze under the eaves. */
  const dress = (w, u0, u1, cellar, high = 8.7) => {
    w.box(u0, u1, 0, high, 0.02, GOLD); w.box(u0, u1, 0, 0.5, 0.13, "#8f8b80"); let u = u0; for (const c of [...cellar, u1 + 0.2]) { if (c - 0.2 - u > 0.05) { w.box(u, c - 0.2, 0.48, 1.24, 0.1, shade(STONE, -30)); w.stones(u, c - 0.2, 0.5, 1.22, [STONE, shade(STONE, 8), shade(STONE, -8)], { high: 0.24, long: 0.9, d: 0.12 }); } if (c < u1) { w.box(c - 0.2, c + 0.2, 0.5, 1.22, 0.035, "#2f3133"); for (const z of [0.72, 0.94]) w.box(c - 0.2, c + 0.2, z, z + 0.03, 0.08, "#6b6d6e"); } u = c + 0.2; }
    w.box(u0, u1, 1.24, 1.42, 0.16, "#8f8b7e"); for (const [a, c] of [[2, 2.14], [4.06, 4.2], [5.76, 5.9], [7.76, 7.9]]) if (c < high) w.box(u0, u1, a, c, 0.034, BAND); w.box(u0, u1, 4.9, 5.2, 0.16, DARK); w.box(u0, u1, 5.18, 5.24, 0.2, "#6d6963");
  };
  /** A deep window with a flat arch, red brick around it, brown sides and a sloping ledge. */
  const window = (w, u, wide, z0, z1, d, upper) => {
    const rise = 0.2; w.arch(u, wide + 0.34, z0 - 0.05, z1 - rise, z1 + 0.22, d, RED, { n: 6 }); w.arch(u, wide, z0, z1 - rise, z1, d + 0.014, SLOPE, { n: 6 });
    w.win(u + 0.04, wide - 0.3, z0 + 0.03, z1 - 0.1, { cols: 2, bar: 0.3, arch: 0.12, frame: WHITE, d: d + 0.028 }); if (upper) { w.box(u - wide / 2, u + wide / 2, 5.24, z0, d + 0.014, "#a89a86"); w.cap(u - wide / 2 + 0.03, u + wide / 2 - 0.03, 5.26, z0 - 0.02, d + 0.12, "#d5d2ca"); } else { w.box(u - wide / 2 - 0.1, u + wide / 2 + 0.1, 1.42, z0 - 0.05, d, BAND); w.box(u - wide / 2 - 0.08, u + wide / 2 + 0.08, z0 - 0.34, z0 - 0.22, d + 0.1, "#6d5a50"); }
  };
  dress(f, 0, W, [1.6, 4.1, 6.55]); dress(bay, 0, G, [1.2, 2.5, 3.8], 8.4); side.box(0, 0.33, 0, 9.2, 0.02, GOLD);
  for (const u of [2.12, 4.6, 7.08]) { window(f, u, 1.04, 2.1, 4.1, 0.05); window(f, u, 1.04, 5.86, 7.86, 0.05, 1); }
  // The eaves: a pale frieze, red steps and the gutter
  f.box(0, W, 8.62, 8.72, 0.06, DARK); f.box(0, W, 8.72, 8.98, 0.05, FRIEZE); for (let u = 0.1; u < W; u += 0.42) f.box(u, u + 0.18, 8.78, 8.92, 0.064, "#8a6a58"); f.box(0, W, 8.98, 9.1, 0.1, RED); f.box(0, W, 9.1, 9.24, 0.18, BAND); f.box(-0.05, W + 0.15, 9.24, 9.38, 0.36, "#5a5d60");
  // The bay with its tall gable: two windows on each floor, three under a round arch, and a crown of brick
  const m = G / 2, face = 0.06; for (const s of [-1, 1]) { window(bay, m + s * 0.72, 0.98, 2.15, 4.1, 0.05); window(bay, m + s * 0.72, 0.98, 5.95, 7.9, 0.05, 1); }
  for (const [u, z0, z1, c] of [[G, 8.4, 9.35, RED], [G, 9.35, 10.75, RED]]) bay.box(m - u / 2, m + u / 2, z0, z1, face, c, { back: -0.55 }); bay.box(0.3, G - 0.3, 8.42, 8.55, 0.2, DARK); bay.box(0.45, G - 0.45, 8.55, 9.1, face + 0.014, GOLD); for (const s of [-0.85, 0, 0.85]) bay.box(m + s - 0.17, m + s + 0.17, 8.66, 8.98, face + 0.03, "#4a2f2a"); bay.box(0.4, G - 0.4, 9.1, 9.26, 0.24, DARK);
  bay.shape([[0.42, 10.72], [0.95, 12.35], [m - 0.95, 12.9], [m + 0.95, 12.9], [G - 0.95, 12.35], [G - 0.42, 10.72]], 10.7, face, RED, { back: -0.55 }); bay.box(m - 0.92, m + 0.92, 12.8, 14.7, face, RED, { back: -0.55 });
  for (const s of [-1, 1]) {
    const at = (p, q) => (s > 0 ? [m + p, m + q] : [m - q, m - p]); bay.box(...at(2.06, 2.56), 10.7, 10.86, 0.16, DARK, { back: -0.65 }); bay.box(...at(0.9, 1.4), 12.3, 13.3, face - 0.02, RED, { back: -0.5 }); bay.box(...at(0.88, 1.48), 13.28, 13.4, 0.1, DARK, { back: -0.6 }); bay.box(...at(2.02, 2.52), 9.3, 10.72, face + 0.05, RED, { back: -0.6 }); for (const z of [9.55, 10.15]) bay.box(...at(2.0, 2.54), z, z + 0.1, face + 0.09, BAND, { back: -0.62 });
    const [p, q] = at(1.32, 2.08); s > 0 ? bay.lean(p, q, 10.6, 12.42, 10.95, face - 0.02, OLIVE, { back: -0.5 }) : bay.lean(p, q, 10.6, 10.95, 12.42, face - 0.02, OLIVE, { back: -0.5 });
  }
  bay.box(m - 1.08, m + 1.08, 13.2, 13.42, 0.2, DARK); bay.box(m - 1.1, m + 1.1, 14.62, 14.78, 0.24, DARK, { back: -0.7 }); bay.lean(m - 1.05, m, 14.72, 14.78, 15.02, 0.18, "#5f5b56", { back: -0.65 }); bay.lean(m, m + 1.05, 14.72, 15.02, 14.78, 0.18, "#5f5b56", { back: -0.65 });
  for (const [r, c, d] of [[1.72, BAND, 0.03], [1.56, "#c08a62", 0.045], [1.4, GOLD, 0.06]]) bay.arch(m, r * 2, 9.26, 10.5, 10.5 + r * 0.98, face + d, c, { n: 12 });
  for (const s of [-0.86, 0, 0.86]) { bay.arch(m + s, 0.72, 9.3, 10.75, 11.05, face + 0.075, SLOPE, { n: 4 }); bay.win(m + s + 0.03, 0.46, 9.34, 10.84, { cols: 1, bar: 0.32, frame: WHITE, d: face + 0.09, arch: 0.1 }); } for (const s of [-0.43, 0.43]) bay.box(m + s - 0.05, m + s + 0.05, 9.28, 10.6, face + 0.13, "#d8d4ca");
  // The red side: yellow brick at the corner and, in steps, under the edge of the roof
  const tip = 7.3 - 0.36; g.gable([[0, 9.56], [tip, 14.52], [12.5, 10.35]], 1, RED, TILE, { d: 0.035, thick: 0.14 }); g.box(-0.02, 0.62, 1.4, 8.75, 0.06, GOLD); g.box(-0.02, 0.62, 0, 1.4, 0.1, "#b6b1a4"); g.box(0, 0.72, 8.72, 8.98, 0.08, FRIEZE); g.box(-0.1, 0.95, 8.98, 9.3, 0.16, BAND); for (const [a, c] of [[2, 2.14], [4.06, 4.2], [5.76, 5.9], [7.76, 7.9]]) g.box(-0.02, 0.62, a, c, 0.075, BAND); g.box(-0.04, 0.64, 4.9, 5.2, 0.12, DARK);
  const roofline = (u) => (u < tip ? 9.3 + ((u + 0.3) * 5.06) / (tip + 0.3) : 14.36 - ((u - tip) * 4.13) / (12.6 - tip)), up = 0.72; for (let u = 0.95; u < 10.3; u += 0.26) { const a = Math.min(roofline(u), roofline(u + 0.26)), c = [roofline(u), roofline(u + 0.26)]; g.lean(u, u + 0.26, a - up, c[0] - 0.04, c[1] - 0.04, 0.075, GOLD); }
  g.pipe(0.78, 0.5, 9, "#5b4c44", 0.1); const ledge = (u0, u1, z) => { g.box(u0, u1, z, z + 0.2, 0.2, "#6b5149"); for (const u of [u0 + 0.16, u1 - 0.16]) g.box(u - 0.09, u + 0.09, z - 0.26, z, 0.14, "#6b5149"); };
  const opening = (u, w, z0, z1, more) => { g.win(u, w, z0, z1, { cols: 2, bar: 0.34, frame: WHITE, d: 0.07, arch: 0.08, ...more }); g.hood(u, w + 0.16, z1 + 0.02, 0.06, shade(RED, -16), { thick: 0.24, n: 4, d: 0.07 }); g.box(u - w / 2 - 0.12, u + w / 2 + 0.12, z0 - 0.13, z0, 0.13, "#6b5149"); };
  opening(5.76, 0.7, 9.05, 10.65); opening(7.52, 0.7, 9.02, 10.6); ledge(5.12, 6.62, 11.04); ledge(6.88, 8.36, 11.02); opening(6.52, 0.92, 4.2, 6.12, { shut: 0.16 }); ledge(5.7, 7.42, 6.54); opening(8.92, 0.84, 4.75, 7.02, { shut: 0.66 }); ledge(8.18, 9.9, 7.7); for (let i = 0; i < 6; i++) g.box(8.56 + i * 0.135, 8.585 + i * 0.135, 4.75, 5.6, 0.13, "#c9c9c4", { back: 0.09 });
  g.box(3.6, 4.5, 5.66, 7.55, 0.07, shade(RED, -12)); g.hood(4.05, 1.06, 7.56, 0.08, shade(RED, -16), { thick: 0.22, n: 4, d: 0.07 }); g.box(3.42, 4.66, 5.5, 5.64, 0.12, "#6b5149"); ledge(3.26, 4.98, 7.96);
  g.box(1.16, 4.12, 0.7, 3.92, 0.07, "#5f4a43"); g.shop(1.24, 4.04, 0.8, 3.86, { n: 1, frame: "#7d6a62", d: 0.085 }); g.box(1, 4.2, 3.88, 4.16, 0.34, WHITE); g.box(0.96, 4.24, 4.14, 4.2, 0.38, "#8f9294");
  g.under(7.2, 10.5, 3.46, (u) => 3.66 + 0.26 * (1 - ((u - 8.85) / 1.65) ** 2), 8, 1.1, "#5c5650"); g.door(7.9, 1.05, 0.6, 2.9, "#6a4a3e", { over: 0.4, d: 0.07 }); g.win(9.5, 0.9, 1.6, 2.9, { cols: 2, frame: WHITE, d: 0.07 });
  // Plain back and left
  const k = wall([12.6, 14.3], [-2.9, 14.2]), l = wall([-2.9, 8.2], [0.2, 8.2]); block(2.7, 4.3, 14.2, 15.6, 0, 11.35, RED, { roofColor: "#c9ccce" }); for (const u of [1.6, 4.2, 6.6, 12.8]) for (const z of [1.8, 5.4]) k.win(u, 1, z, z + 1.8, { cols: 2, bar: 0.3, sill: true, sillColor: BAND }); l.box(0, l.long, 0, 8.4, 0.02, GOLD); l.box(0, l.long, 0, 1.2, 0.05, STONE); l.win(1.4, 1, 5.8, 7.6, { cols: 2, bar: 0.3, d: 0.03, sill: true, sillColor: BAND }); l.door(1.4, 1.2, 0.3, 2.8, "#5c4638", { over: 0.5 });
  const o = wall([0.2, 8.2], [0.35, 0]); for (const u of [2.4, 5.4]) for (const z of [2.1, 5.9]) o.win(u, 0.9, z, z + 1.8, { cols: 2, bar: 0.3, sill: true, sillColor: BAND });

  // The garden wall: yellow brick with patterns in red, a coping of red tiles, and posts under small stone gables
  const posts = [[15.16, 0.62], [17.5, 0.7], [20.6, 0.8], [23.9, 0.9], [27.75, 1.02], [28, 3.5], [28.2, 6.25], [28.4, 9.1], [28.6, 11.7]];
  const COPE = "#b3604c", WALL = "#b8934e", DOT = "#d8bd7c", turnAt = 4;
  posts.forEach(([x, y], i) => {
    if (i + 1 < posts.length) {
      const [p, q] = [posts[i], posts[i + 1]], w = wall(p, q), n = w.long, o1 = 0.32, o2 = n - 0.32; w.box(0, n, 0, 0.42, 0.2, "#77766a", { back: -0.18 }); w.box(0, n, 0.4, 1.66, 0.14, WALL, { back: -0.14 }); w.box(0, n, 1.64, 1.96, 0.18, "#6d5c42", { back: -0.18 }); w.cap(0, n, 1.96, 2.12, 0.26, COPE, { back: 0 }); w.box(0, n, 1.96, 2.1, 0, COPE, { back: -0.24 });
      w.box(o1, o2, 0.62, 0.68, 0.154, BAND); w.box(o1, o2, 1.44, 1.5, 0.154, BAND); for (const z of [0.74, 1.3]) for (let u = o1 + 0.06; u < o2 - 0.1; u += 0.4) w.box(u, u + 0.17, z, z + 0.08, 0.154, DOT); for (let u = o1 + 0.3; u < o2 - 0.2; u += 0.62) w.box(u - 0.05, u + 0.05, 0.9, 1.2, 0.154, BAND);
    }
    const [e, h] = i === turnAt ? [0.36, 2.75] : [0.27, 2.42]; block(x - e, x + e, y - e, y + e, 0, h, "#94713f"); block(x - e - 0.07, x + e + 0.07, y - e - 0.07, y + e + 0.07, h - 0.14, h, "#6d5340"); block(x - e - 0.1, x + e + 0.1, y - e - 0.1, y + e + 0.1, h, h + 0.34, "#7d756a", { roof: "gable", rise: 0.3 }); block(x - e - 0.04, x + e + 0.04, y - e - 0.04, y + e + 0.04, 0, 0.45, "#77766a");
  });
  const house23 = { id: "w346630521", name: "Ruggestraße 23", shapeSources: sources(346630521, PHOTO(23)), notes: `${MESH} The red side and the garden wall follow the photo. The front and its gable are seen at a very flat angle there, so their widths follow the mesh. The left side and the back are estimated.`, sections: settle(b.out, 91.05) };
  // The long building of red brick behind it, with barred windows and a roof that is partly gray and partly red
  const c = house(441059.779, 5742175.547, 20.97), P = [16.3, 10.75, 11.4], Q = [14.4, 31.9, 11.4], R1 = [23.05, 11.2, 6.25], R2 = [20.75, 30.5, 6.25], L1 = [9.75, 13.95, 6.35], L2 = [7.85, 31.7, 6.35], T = [15.82, 16.1, 11.4], V = [22.48, 16, 6.25], GRAY = "#6a6e72", RUST = "#b26a55";
  c.add([[14.95, 10.75], [22.75, 11.3], [20.5, 30.4], [17.9, 32], [8.05, 31.6], [10, 14.05], [14.95, 14.05]], 0, 6.3, RED); c.facet([R1, P, T, V], 6.1, RED, GRAY); c.facet([V, T, Q, [17.9, 32, 8.4], R2], 6.1, RED, RUST); c.facet([L1, P, Q, L2], 6.1, RED, TILE); c.facet([[14.95, 10.75, 10.3], P, [14.95, 13, 10.3]], 6.1, RED, TILE);
  const n = c.wall([14.95, 10.7], [22.75, 11.25]), t = c.wall([22.75, 11.3], [20.5, 30.4]); n.shape([[0, 10.35], [1.36, 11.36], [7.82, 6.4]], 5.9, 0.03, RED); n.lean(1.36, 7.95, 6.1, 11.5, 6.42, 0.012, "#7d7a76");
  /** A window with white bars. */
  const barred = (w, u, wide, z0, z1, d = 0.03) => { w.box(u - wide / 2, u + wide / 2, z0, z1, d, "#4b5054", { windows: "glass" }); for (let i = 0; i <= 4; i++) w.box(u - wide / 2 + (i * wide) / 4 - 0.02, u - wide / 2 + (i * wide) / 4 + 0.02, z0, z1, d + 0.03, "#dcdcd6"); for (const z of [z0, (z0 + z1) / 2, z1 - 0.04]) w.box(u - wide / 2, u + wide / 2, z, z + 0.04, d + 0.03, "#dcdcd6"); w.box(u - wide / 2 - 0.08, u + wide / 2 + 0.08, z0 - 0.12, z0, d + 0.08, BAND); w.hood(u, wide + 0.12, z1, 0.05, shade(RED, -14), { thick: 0.22, n: 2, d }); };
  n.box(0, n.long, 5.9, 6.02, 0.1, BAND); n.dentils(0, n.long, 5.78, 5.9, BAND, { step: 0.36, d: 0.07 }); n.box(0, n.long, 3.5, 3.6, 0.05, BAND); barred(n, 0.66, 0.88, 4.2, 5.55); barred(n, 4.54, 0.88, 4.2, 5.6); for (const u of [0.72, 2.6, 4.6]) barred(n, u, 0.44, 2.1, 3.05); n.disc(1.18, 8.72, 0.17, 0.045, "#3a2a26", 6);
  for (const u of [2.4, 6, 9.6, 13.2, 16.8]) barred(t, u, 0.9, 4.2, 5.5); for (const u of [4.2, 11.4]) barred(t, u, 0.9, 1.4, 2.7); t.box(-0.1, t.long, 6.12, 6.26, 0.3, "#8f9294");
  const o2 = c.wall([8.05, 31.6], [10, 14.05]); for (const u of [3, 7, 11, 15]) barred(o2, u, 0.9, 4.2, 5.5);
  return [house23, { id: "w346630617", name: "Building behind Ruggestraße 23", shapeSources: sources(346630617, PHOTO(23)), notes: `${MESH} The gable toward the garden follows the photo. The long sides and the back are estimated.`, sections: settle(c.out, 91.05) }];
}

// The row with the odd numbers, seen in one view of the street. All of them share the grid of number 5, whose zero lies 90.1 m above the sea
const ROW = [441014.338, 5742106.783, 82.94], SEEN = `${MESH} The front follows a view along the street, in which the ground floor is partly hidden by cars and a tree. The back is estimated.`;
const row = (id, number, sections, notes = SEEN) => ({ id: `w${id}`, name: `Ruggestraße ${number}`, shapeSources: sources(id, STREET), notes, sections: settle(sections, 90.1) });

/** Ruggestraße 5: a wide gable of red brick with white windows on a base of washed gravel. */
export function ruggestrasse_5() {
  const b = house(...ROW), { add, wall, pane, chimney } = b, BRICK = "#ad6049", DEEP = "#8d4a39", TILE = "#4a4c50", EDGE = "#766a65", WHITE = "#efeeea", W = 10.64;
  add([[0, 0], [W, 0], [W, 11.6], [0, 11.6]], 0, 8.05, BRICK);
  const r = along(b, { left: [-0.22, 8], right: [W + 0.18, 7.95], top: [5.3, 12.12], front: () => -0.02, back: () => 11.62, wall: BRICK, tile: TILE }); chimney(2.75, 6.8, 0.6, 0.9, 9.6, 12.5, "#9a8a7e"); for (const x of [8.15, 8.75]) pane(x, x + 0.5, 4.9, 6, ([v]) => r.R(v)); pane(1.7, 2.4, 4.6, 5.1, ([v]) => r.L(v));
  const f = wall([0, 0], [W, 0]); f.gable([[-0.2, 8.06], [5.3, 12.2], [W + 0.18, 8]], 1, BRICK, EDGE, { d: 0.03, thick: 0.26 });
  f.box(0, W, 0, 0.95, 0.07, "#aea394"); f.box(0, W, 5.02, 5.16, 0.062, DEEP);
  /** A window deep in the brick, with a white frame and ledge. */
  const window = (u, w, z0, z1, more) => { f.box(u - w / 2 - 0.1, u + w / 2 + 0.1, z0, z1 + 0.06, 0.062, DEEP); f.win(u, w, z0, z1, { cols: 2, frame: WHITE, d: 0.076, ...more }); f.box(u - w / 2 - 0.12, u + w / 2 + 0.14, z0 - 0.07, z0, 0.17, "#dddbd5"); f.box(u - w / 2 - 0.1, u + w / 2 + 0.1, z1 + 0.06, z1 + 0.28, 0.062, shade(BRICK, -12)); };
  window(4.3, 0.76, 8.7, 9.9, { shut: 0.92 }); window(5.85, 0.76, 8.7, 9.9, { shut: 0.4 }); window(1.45, 1.05, 5.36, 6.86); for (const u of [4.05, 5.9, 8.65]) window(u, 0.95, 5.36, 6.86, { shut: u > 8 ? 0 : 0.3 }); window(3.6, 1.15, 1.6, 3.38, { shut: 0.9 }); window(8.65, 1.1, 1.6, 3.38, { shut: 0.34 });
  f.box(0.48, 1.86, 0.2, 3.42, 0.08, DEEP); f.door(1.02, 0.86, 0.26, 2.62, WHITE, { pane: "#8d979c", d: 0.094 }); f.win(1.02, 0.86, 2.7, 3.34, { cols: 1, frame: WHITE, d: 0.094 });
  f.box(6.05, 7.25, 0.55, 3.05, 0.08, DEEP); f.door(6.62, 0.95, 0.58, 2.9, WHITE, { over: 0.45, pane: "#8d979c", d: 0.094 }); f.box(6, 7.3, 0, 0.55, 0.45, "#a89f90"); f.box(5.95, 7.35, 0, 0.36, 0.78, "#a89f90"); f.box(5.9, 7.4, 0, 0.18, 1.1, "#a89f90");
  const k = wall([W, 11.6], [0, 11.6]); for (const u of [1.8, 5.3, 8.8]) for (const z of [1.5, 5.3]) k.win(u, 1.1, z, z + 1.45, { sill: true, sillColor: WHITE }); k.win(5.3, 1, 8.7, 9.9, { sill: true, sillColor: WHITE }); for (const s of [wall([0, 11.6], [0, 0]), wall([W, 0], [W, 11.6])]) s.box(0, s.long, 7.86, 7.98, 0.24, "#8a8f92");
  return row(346630590, 5, b.out);
}

/** Ruggestraße 7: a steep gable of brown brick with an edge of sandstone, over a shop with a canopy of glass. */
export function ruggestrasse_7() {
  const b = house(...ROW), { add, wall, chimney } = b, BRICK = "#96705f", DEEP = "#7c594b", TILE = "#4c4d50", STONE = "#b5a994", CREAM = "#d3cdbd", WHITE = "#eeede8", GRAY = "#6a6f70", X = 10.66, W = 11.1, m = 5.9;
  add([[X, 0], [X + W, 0], [X + W, 11.35], [X, 11.35]], 0, 6.95, BRICK);
  b.roof({ y0: 0.4, y1: 11.4, left: [X - 0.05, 6.5], right: [X + W + 0.05, 6.75], top: [16.55, 11.05], back: { z: 9.75, y: 10 }, wall: BRICK, tile: TILE }); chimney(14.7, 7.4, 0.7, 0.8, 9.4, 11.8, BRICK);
  // The gable stands over the roof and has flat shoulders
  const f = wall([X, 0], [X + W, 0]), edge = [[0, 7.12], [1, 7.12], [m - 0.28, 12.4], [m + 0.28, 12.4], [W - 1, 7.05], [W, 7.05]]; f.shape(edge, 6.8, 0.1, STONE, { back: -0.5 }); f.shape([[0, 6.98], [1.12, 6.98], [m, 12.2], [W - 1.12, 6.9], [W, 6.9]], 3.4, 0.115, BRICK); f.box(0, 0.62, 3.6, 6.85, 0.135, "#4b4e52");
  for (const [u0, u1] of [[1.85, 3.62], [4.95, 6.78], [8.05, 9.7]]) { const u = (u0 + u1) / 2, w = u1 - u0; f.win(u, w - 0.3, 4.12, 5.36, { cols: 3, frame: WHITE, sur: CREAM, st: 0.13, sd: 0.21, top: 0.12, d: 0.13 }); f.box(u0 - 0.03, u1 + 0.03, 4, 4.12, 0.23, CREAM); f.box(u0, u1, 5.5, 5.74, 0.13, DEEP); }
  for (const u of [4.62, 6.95]) { f.box(u - 0.46, u + 0.46, 6.86, 8.1, 0.128, DEEP); f.win(u, 0.74, 6.9, 7.96, { cols: 2, frame: WHITE, d: 0.142 }); f.box(u - 0.5, u + 0.5, 6.74, 6.86, 0.22, "#6e6a62"); f.box(u - 0.48, u + 0.48, 8.1, 8.32, 0.13, shade(DEEP, 8)); }
  f.box(m - 0.2, m + 0.2, 9.4, 10.1, 0.13, "#3c3532"); f.box(m - 0.3, m + 0.3, 9.28, 9.4, 0.2, "#6e6a62");
  // The canopy: glass on thin beams, and the shop under it between gray pillars
  const g = 0.3; f.box(0, W, g, 3.5, 0.125, "#a19f97"); f.box(0, W, 0, g + 0.42, 0.15, "#8f8d86"); f.box(0, W, 3.42, 3.72, 0.17, CREAM); f.cap(0.7, W, 3.24, 3.4, 1.12, "#8f9b9e"); f.box(0.7, W, 3.14, 3.24, 1.14, GRAY, { back: 1.04 }); for (let i = 0; i <= 10; i++) f.box(0.7 + i * 1.035, 0.74 + i * 1.035, 3.12, 3.22, 1.06, GRAY, { back: 0 });
  f.box(0.12, 0.78, g, 2.1, 0.14, "#4d4a46"); f.shop(1.45, 5.35, g + 0.35, 3, { n: 2, frame: GRAY, d: 0.16 }); f.shop(8.3, 10.45, g + 0.35, 3, { n: 1, frame: GRAY, d: 0.16 }); f.box(5.35, 8.3, g, 3.05, 0.14, "#2f3335"); f.door(6.85, 1.1, g + 0.05, 2.75, GRAY, { pane: PANE, over: 0.5, d: 0.155 }); f.box(5.5, 6.1, g + 0.35, 2.9, 0.155, PANE, { windows: "glass" }); f.box(7.55, 8.2, g + 0.35, 2.9, 0.155, PANE, { windows: "glass" }); f.box(6.1, 7.7, 2.62, 3.1, 0.9, "#c9c9c4", { back: 0.7 });
  const k = wall([X + W, 11.35], [X, 11.35]); for (const u of [1.8, 5.4, 9]) for (const z of [1.5, 4.1]) k.win(u, 1.2, z, z + 1.35, { sill: true, sillColor: CREAM }); k.win(5.4, 1, 7.3, 8.6, { sill: true, sillColor: CREAM });
  return row(346630553, 7, b.out);
}

/** Ruggestraße 9: a tall narrow gable of brown brick that ends in a broad block, with a square bay on the right. */
export function ruggestrasse_9() {
  const b = house(...ROW), { add, block, wall, chimney } = b, BRICK = "#9c7263", DARK = "#7d574b", TILE = "#4b4d51", WHITE = "#efeeea", ZINC2 = "#a9b1b5", CREAM = "#d3cdbd", X = 21.77, W = 6.63, m = 3.42;
  add([[X, 0], [28.4, 0.05], [28.7, 11.9], [X + 0.3, 11.9]], 0, 10.6, BRICK);
  b.roof({ y0: 0.35, y1: 11.95, left: [X - 0.05, 10.62], right: [28.6, 11], top: [X + m, 13.85], wall: BRICK, tile: TILE }); chimney(25.8, 9.2, 0.6, 0.6, 12.4, 14.6, DARK); chimney(27.3, 8.6, 0.5, 0.5, 11, 13.2, "#8f9294");
  const f = wall([X, 0], [28.4, 0]); f.shape([[0, 10.78], [0.72, 10.78], [2.62, 13.05], [2.62, 14.1], [4.2, 14.1], [4.2, 13], [6.05, 11.2], [W, 11.2]], 10.2, 0.05, BRICK, { back: -0.5 });
  for (const [u0, z0, u1, z1] of [[0.72, 10.82, 2.62, 13.09], [4.2, 13.04, 6.05, 11.24]]) f.verge([[u0, z0], [u1, z1]], 0.12, z1 > z0 ? ZINC2 : DARK, ZINC2, { thick: 0.14, step: 0.16 }); f.box(-0.05, 0.76, 10.76, 10.86, 0.12, DARK, { back: -0.55 }); f.box(6.02, W + 0.05, 11.18, 11.28, 0.12, DARK, { back: -0.55 }); f.box(2.52, 4.3, 14.08, 14.2, 0.14, DARK, { back: -0.6 });
  /** A white window deep in the brick. */
  const window = (w, u, wide, z0, z1, d, more) => { w.box(u - wide / 2 - 0.1, u + wide / 2 + 0.1, z0, z1 + 0.05, d, DARK); w.win(u, wide, z0, z1, { cols: 2, frame: WHITE, d: d + 0.014, ...more }); w.box(u - wide / 2 - 0.12, u + wide / 2 + 0.12, z0 - 0.08, z0, d + 0.1, "#c9c5bb"); w.box(u - wide / 2 - 0.08, u + wide / 2 + 0.08, z1 + 0.05, z1 + 0.27, d, shade(BRICK, -14)); };
  window(f, 2.1, 0.62, 10, 11.18, 0.02, { cols: 1 }); window(f, 3.5, 0.62, 10, 11.18, 0.02, { cols: 1 }); window(f, 1.3, 1.28, 7.05, 8.45, 0.02); window(f, 1.3, 1.28, 4.22, 5.72, 0.02, { shut: 0.92 });
  // The bay with a flat roof
  const [b0, b1, out] = [25.55, 28.35, 0.72]; block(b0, b1, -out, 0.05, 3.62, 9.05, BRICK); block(b0 - 0.16, b1 + 0.1, -out - 0.18, 0.05, 9.02, 9.2, "#4b4644"); block(b0 - 0.05, b1 + 0.05, -out - 0.06, 0.05, 3.5, 3.66, "#a9a59b");
  const p = wall([b0, -out], [b1, -out]), q = wall([b0, 0], [b0, -out]), o = wall([b1, -out], [b1, 0]); for (const [z0, z1, shut] of [[7.1, 8.55, 0], [4.25, 5.75, 0.92]]) { window(p, 1.62, 1.35, z0, z1, 0.02, { shut }); window(q, 0.36, 0.42, z0, z1, 0.02, { cols: 1, shut }); } for (let z = 3.9; z < 9; z += 0.3) for (const u of [0.02, p.long - 0.12]) p.box(u, u + 0.1, z, z + 0.14, 0.03, DARK); o.box(0, o.long, 3.7, 9, 0.01, DARK);
  // The shop
  const g = 0.45; f.box(0, W, g, 3.45, 0.03, CREAM); f.box(0, W, 0, g + 0.3, 0.05, "#8f8d86"); f.box(0, W, 3.4, 3.6, 0.35, "#8a8c8a"); f.shop(0.35, 1.15, g + 0.2, 2.95, { frame: WHITE, d: 0.045 }); f.door(1.72, 0.96, g, 2.95, WHITE, { pane: PANE, over: 0.5, d: 0.045 }); f.shop(2.35, 6.3, g + 0.3, 2.95, { n: 2, frame: "#9b7a4e", d: 0.045 });
  const k = wall([28.7, 11.9], [X + 0.3, 11.9]); for (const u of [1.7, 4.7]) for (const z of [1.6, 4.4, 7.2]) k.win(u, 1.1, z, z + 1.45, { sill: true, sillColor: CREAM }); k.win(3.2, 0.9, 10.4, 11.6, { sill: true, sillColor: CREAM });
  return row(346630619, 9, b.out);
}

/** Ruggestraße 11 and 13: one modern front with bands of white brick and dark windows, a dark box in the roof of 11 and a steep dark gable on 13. */
export function ruggestrasse_11() {
  const WHITE = "#ddd8cc", LINE = "#c6c0b3", BAND = "#625a56", GLASS = "#424950", GRAY = "#8f9399", SLATE = "#625c59", BOX = "#514f4f", RED = "#bb6b4f", BROWN = "#77584f", FRAME = "#4a4543", SHOP = "#e6e4de";
  const A = [28.4, 0], M = [32.6, -0.31], Z = [41.4, -0.95];
  /** The bands of the front from u0 to u1, with dark windows in the middle band and shop windows between white pillars. */
  const bands = (f, wins, shops, g) => {
    const W = f.long; f.box(0, W, 3.7, 7.4, 0.02, WHITE); for (const [a, c] of [[3.9, 4.9], [6.6, 7.35]]) f.rows(0, W, a, c, 0.16, LINE, { d: 0.033 }); f.box(0, W, 4.9, 6.52, 0.045, BAND); f.box(0, W, 7.36, 7.52, 0.12, BOX);
    for (const [a, c] of wins) { f.box(a, c, 5, 6.42, 0.06, FRAME); const n = Math.max(1, Math.round((c - a) / 0.75)), w = (c - a) / n; for (let i = 0; i < n; i++) f.box(a + i * w + 0.05, a + (i + 1) * w - 0.05, 5.06, 6.36, 0.075, GLASS, { windows: "glass" }); }
    f.box(0, W, 0, 3.2, 0.03, SHOP); f.box(0, W, 0, g + 0.12, 0.05, "#8f8d88"); f.cap(0, W, 3.16, 3.76, 0.85, GRAY); f.box(0, W, 3.08, 3.2, 0.85, "#777b81"); for (const [a, c, door] of shops) door ? f.door((a + c) / 2, c - a, g, 2.95, "#c9c7c1", { pane: PANE, over: 0.4, d: 0.05 }) : f.shop(a, c, g + 0.3, 2.95, { n: Math.max(1, Math.round((c - a) / 1.7)), frame: "#b9b8b3", d: 0.05 });
  };
  const a = house(...ROW), P = [31.2, 5.3, 14.5], Q = [36.4, 5.3, 14.5]; a.add([A, M, [33.2, 10.8], [28.7, 11]], 0, 7.45, "#cfc9bd"); a.add([[28.5, 0.1], [33.4, -0.25], [33.6, 5], [28.6, 5]], 7.4, 10.35, BOX);
  a.facet([[28.45, 0.02, 10.4], [33.5, -0.35, 10.4], [33.9, 5.3, 14.5], P], 10.25, BOX, RED); a.facet([[28.45, 0.02, 10.4], P, [28.7, 10.9, 10.7]], 7.4, BOX, RED); a.facet([P, [33.9, 5.3, 14.5], [33.7, 11.1, 10.2], [28.7, 11.1, 10.2]], 7.4, "#cfc9bd", shade(RED, -26)); a.pane(32, 32.6, 2.4, 3, ([, y]) => 10.4 + (y + 0.2) * 0.76); a.chimney(33.3, 6.1, 0.55, 0.9, 12.6, 14.9, "#b98a72");
  const f = a.wall(A, M), box = a.wall([28.5, 0.1], [33.4, -0.25]); bands(f, [[0.5, 1.9], [2.35, 3.85]], [[0.3, 2.6], [2.95, 3.95, 1]], 0.6); box.box(0, box.long, 7.4, 7.72, 0.2, RED); box.box(0, box.long, 10.18, 10.36, 0.1, "#3d3b3b"); for (let u = 0.6; u < box.long; u += 0.6) box.box(u, u + 0.025, 7.75, 10.18, 0.012, shade(BOX, -12)); for (const u of [1.9, 3.9]) { box.box(u - 0.5, u + 0.5, 8.15, 9.5, 0.03, FRAME); box.box(u - 0.42, u + 0.42, 8.22, 9.42, 0.045, GLASS, { windows: "glass" }); }
  const ak = a.wall([33.2, 10.8], [28.7, 11]); for (const z of [1.6, 4.4]) ak.win(2.2, 1.6, z, z + 1.4, { frame: FRAME });

  const c = house(...ROW), S = 37.15, y0 = line([32.6, -0.31], [41.4, -0.95]); c.add([M, Z, [41.9, 7.3], [42.1, 10], [36.4, 10.4], [33.2, 10.6]], 0, 7.45, "#cfc9bd");
  along(c, { left: [32.85, 7.5], right: [41.55, 7.6], top: [S, 13.1], front: (x) => y0(x), back: (x) => 10.4 - (x - 36.4) * 0.05, wall: SLATE, tile: RED, tileRight: BROWN }); c.facet([[33.55, 0.55, 11.05], [33.9, 5.3, 14.5], Q, [37.15, 3.4, 13.12], [35.55, 0.55, 11.05]], 8, BOX, RED); c.facet([[33.7, 11.1, 10.2], [33.9, 5.3, 14.5], Q, [37.15, 7.2, 13.1], [34.9, 10.9, 10.35]], 7.5, SLATE, shade(RED, -26)); c.facet([Q, [37.15, 3.4, 13.1], [37.15, 7.2, 13.1]], 12, BROWN, BROWN);
  const g = c.wall(M, Z), W = g.long, m = S - 32.6 + 0.02; bands(g, [[1.75, 3.3], [4.2, 5.7], [6.5, 8]], [[0.5, 1.9], [2.35, 4.6], [5.1, 6.2, 1], [6.6, 8.5]], 0.72);
  g.gable([[0.2, 7.62], [m, 13.2], [W + 0.1, 7.62]], 7.5, SLATE, "#cfccc4", { d: 0.03, thick: 0.16 }); for (let z = 7.8; z < 12.7; z += 0.32) { const l = 0.45 + (z - 7.6) * 0.81, q = W - 0.15 - (z - 7.6) * 0.79; if (q - l > 0.4) g.box(l, q, z, z + 0.03, 0.062, shade(SLATE, -12)); }
  for (const u of [m - 0.75, m + 0.95]) { g.box(u - 0.5, u + 0.5, 8.15, 9.42, 0.07, FRAME); g.box(u - 0.42, u + 0.42, 8.22, 9.35, 0.085, GLASS, { windows: "glass" }); } g.box(m - 0.28, m + 0.28, 10.85, 11.3, 0.075, "#37393b");
  const s = c.wall([41.4, -0.95], [41.9, 7.3]), k = c.wall([42.1, 10], [36.4, 10.4]); s.win(4, 1, 5, 6.4, { frame: FRAME }); for (const z of [1.6, 4.6]) k.win(2.8, 1.6, z, z + 1.4, { frame: FRAME });
  return [row(346630585, 11, a.out), row(346630641, 13, c.out)];
}

/** Ruggestraße 4: an old house of rough gray plaster. A steep gable with a hip over a small shop, and a low wing with three narrow windows and a slated dormer. */
export function ruggestrasse_4() {
  const b = house(441021.018, 5742088.74, 177.26), { add, block, wall, facet, pane, chimney, dormer } = b;
  const PLASTER = "#968c7e", TILE = "#a0604e", BOARD = "#4a4644", FRAME = "#aab4bb", LIGHT = "#c9c6bf", STONE = "#b3a996", SLATE = "#6b6f72", X = 8.8, END = 18.28;
  add([[-0.15, -0.3], [X, -0.2], [X, 7.9], [7.7, 12.7], [-0.15, 14.1]], 0, 4.7, PLASTER); add([[X - 0.1, 0.12], [END, 0.5], [18.2, 8.1], [X - 0.1, 7.75]], 0, 4.45, PLASTER);
  // The steep roof ends in a hip over the gable
  const L = line([-0.35, 4.6], [4.15, 10.1]), R = line([4.15, 10.1], [8.95, 4.2]), hip = 8.55, l = 2.92, r = 5.41, y0 = -0.24, back = (x) => 14.2 - x * 0.18;
  facet([[-0.35, y0, 4.6], [l, y0, hip], [4.15, 2.2, 10.1], [4.15, back(4.15), 10.1], [-0.35, 14.25, 4.6]], 4.45, PLASTER, TILE); facet([[8.95, y0, 4.2], [r, y0, hip], [4.15, 2.2, 10.1], [4.15, back(4.15), 10.1], [8.95, 12.6, 4.2]], 4.1, PLASTER, TILE); facet([[l, y0, hip], [r, y0, hip], [4.15, 2.2, 10.1]], hip - 0.12, BOARD, shade(TILE, 10));
  const G = facet([[8.6, -0.36, 4.7], [END, -0.05, 4.7], [END, 4.55, 9.2], [5.1, 3.7, 9.2]], 4.6, PLASTER, TILE); facet([[5.1, 3.7, 9.2], [END, 4.55, 9.2], [END, 8.6, 4.2], [8.6, 8.1, 4.2]], 4.05, PLASTER, TILE); chimney(12.4, 3.45, 0.75, 0.75, 7.6, 10.15, "#5d4a45", "#6e6f70"); pane(1.6, 2.2, 3, 3.8, ([x]) => L(x)); pane(10.2, 10.8, 1.7, 2.5, G);
  const f = wall([-0.15, -0.3], [X, -0.2]), W = f.long, w = wall([X, 0.12], [END, 0.5]);
  // The gable: rough plaster under broad dark boards
  f.gable([[-0.2, 4.64], [l + 0.12, hip + 0.03], [r + 0.02, hip + 0.03], [9.1, 4.15]], 3.9, PLASTER, BOARD, { d: 0.2, thick: 0.26 });
  for (const u of [2.75, 5.75]) { f.win(u, 0.95, 5.1, 6.45, { cols: 2, frame: FRAME, sur: LIGHT, st: 0.08, sd: 0.28, top: 0.08, d: 0.25 }); f.box(u - 0.6, u + 0.6, 5, 5.1, 0.33, LIGHT); }
  // The shop under a plain light board, with its way in between two windows
  f.box(0.5, W - 0.04, 3.14, 3.95, 0.24, LIGHT); f.box(0.46, W, 3.93, 3.99, 0.26, "#8d8a84"); f.box(2.6, 7.25, 0, 3.12, 0.028, "#4b4f54");
  for (const [u0, u1] of [[2.65, 4.3], [5.55, 7.2]]) { f.box(u0, u1, 0.3, 0.98, 0.07, FRAME); for (const z of [0.5, 0.74]) f.box(u0 + 0.08, u1 - 0.08, z, z + 0.03, 0.084, shade(FRAME, -30)); f.box(u0 - 0.04, u1 + 0.04, 0.98, 1.05, 0.14, "#dcdfe0"); f.shop(u0, u1, 1.05, 2.66, { frame: FRAME, d: 0.045 }); f.box(u0, u1, 2.62, 2.72, 0.1, FRAME); f.box(u0, u1, 2.72, 3.12, 0.06, FRAME); f.box(u0 + 0.1, u1 - 0.1, 2.76, 3.02, 0.074, "#4d4642"); f.box(u0 - 0.1, u1 + 0.1, 0, 0.36, 0.16, STONE); }
  f.box(4.3, 4.45, 0.2, 3.12, 0.09, FRAME); f.box(5.4, 5.55, 0.2, 3.12, 0.09, FRAME); f.box(4.45, 5.4, 2.62, 2.72, 0.08, FRAME); f.box(4.52, 5.33, 2.78, 3.04, 0.045, "#4d4642"); f.door(4.92, 0.84, 0.32, 2.6, "#8d979f", { pane: "#30363b", d: 0.05 }); f.box(4.4, 5.45, 0, 0.32, 0.14, STONE);
  f.box(7.86, 8.82, 0.3, 3.05, 0.05, FRAME); f.box(7.98, 8.7, 0.36, 2.92, 0.07, "#8f9ba4"); f.box(8.06, 8.62, 0.5, 1.4, 0.084, shade(FRAME, -14)); f.box(8.06, 8.62, 1.55, 2.3, 0.084, shade(FRAME, -14)); f.box(8.06, 8.62, 2.42, 2.84, 0.084, "#4a5157"); f.box(7.84, 8.84, 0, 0.32, 0.2, STONE);
  // The low wing: three narrow windows, a damp foot, a boxed eave and the gutter
  for (const x of [12.62, 14.84, 17.02]) { const u = x + 0.46 - X; w.win(u, 0.7, 1.48, 3.24, { cols: 1, transom: 0.7, frame: "#d3d8da", sur: FRAME, st: 0.11, sd: 0.07, top: 0.12, d: 0.04 }); w.box(u - 0.54, u + 0.54, 1.38, 1.48, 0.13, "#d3d8da"); }
  w.box(0, w.long, 0, 0.92, 0.02, "#857a6b"); f.box(0, 2.55, 0, 0.9, 0.02, "#857a6b"); f.box(7.35, 7.8, 0, 0.9, 0.02, "#857a6b"); w.box(0.1, w.long + 0.12, 4.42, 4.62, 0.4, "#77736e"); w.box(0.1, w.long + 0.14, 4.6, 4.72, 0.56, "#6d7072", { back: 0.36 }); w.pipe(w.long - 0.1, 0.1, 4.45, "#7e8184", 0.1);
  const q = dormer({ at: (h) => -0.18 + (h - 4.7) * 1.01, x0: 13.4, x1: 15.55, y: 0.55, foot: 4.9, eaves: 6.35, top: 7.3, wall: SLATE, side: SLATE, tile: "#8f9391", out: 0.45, over: 0.22, edge: BOARD }); q.win(1.08, 1, 5.3, 6.4, { cols: 2, frame: "#7d4f38", d: 0.49 }); for (let z = 5.6; z < 6.3; z += 0.2) q.box(0, 0.4, z, z + 0.03, 0.475, shade(SLATE, -16)), q.box(1.76, 2.15, z, z + 0.03, 0.475, shade(SLATE, -16));
  // The gable beside number 2, the left side and the back
  const s = wall([END, 0.5], [18.2, 8.1]); s.gable([[-0.56, 4.72], [4.05, 9.24], [8.1, 4.2]], 4, PLASTER, BOARD, { d: 0.13, thick: 0.22 }); s.box(0, s.long, 0.05, 4.2, 0.15, PLASTER); s.box(0, s.long, 4.5, 4.56, 0.165, shade(PLASTER, -18));
  const t = wall([-0.15, 14.1], [-0.15, -0.3]), k = wall([18.2, 8.1], [X, 7.75]); for (const u of [2, 5.2, 8.4, 11.6]) { t.win(u, 1, 1.5, 2.9, { cols: 2, frame: FRAME, sill: true, sillColor: STONE }); } t.box(0, t.long, 4.5, 4.62, 0.3, "#6d7072"); t.pipe(t.long - 0.2, 0.1, 4.5, "#7e8184", 0.1); for (const u of [1.6, 4.4, 7.4]) k.win(u, 1, 1.5, 2.9, { cols: 2, frame: FRAME, sill: true, sillColor: STONE }); block(X, END, 8.35, 8.5, 4.02, 4.14, "#6d7072");
  return { id: "w346630630", name: "Ruggestraße 4", shapeSources: sources(346630630, STREET2, PHOTO(2)), notes: `${MESH} The low wing, the door and the right half of the shop follow the photos. The left half of the shop, the windows in the gable, the left side and the back are estimated.`, sections: settle(b.out, 89.36) };
}

/** Ruggestraße 3: a large building of red brick between bands of standing seams of zinc. It steps back three times along the bend of the street, and each step has its own steep roof. */
export function ruggestrasse_3() {
  const b = house(441001.499, 5742096.99, -0.06), { add, wall, facet, pane, chimney } = b;
  const BRICK = "#9a5746", SHEET = "#98a4a9", SEAM = "#7f8b90", EDGE = "#b3bcbf", TILE = "#43474d", FRAME = "#3b3533", ROLLER = "#d5d5d0", AWNING = "#b23a3e", STEEL = "#4a4643", WHITE = "#e4e4e0";
  // The ground floor lies a little back under the upper floors, whose stairs stand out as a tower of brick
  add([[-13.8, -0.35], [5.55, -0.35], [5.55, 1.95], [10.2, 1.95], [10.2, 5.6], [12.25, 5.6], [12.33, 9.85], [2.6, 11.1], [-3.5, 15.3], [-13.8, 15.2]], 0, 3.25, BRICK);
  add([[-13.9, -0.7], [5.8, -0.7], [5.8, 1.45], [10.4, 1.45], [10.4, 5.5], [12.35, 5.5], [12.38, 9.85], [2.4, 11.2], [-3.6, 11.9], [-3.6, 15.3], [-13.9, 15.2]], 3.2, 11.4, BRICK); add([[-3.6, 11.8], [1.9, 11.2], [1.8, 15.3], [-3.6, 15.3]], 0, 10.9, BRICK, { roofColor: "#8d9296" }); add([[-2.35, -1.9], [-0.3, -1.9], [-0.3, -0.6], [-2.35, -0.6]], 3.25, 9.85, BRICK);
  add([[-3.45, -1.95], [-0.24, -1.95], [-0.24, -0.6], [-3.45, -0.6]], 9.82, 11.7, SHEET);
  // Roofs: two gables to the street, one to the right, and a lower one over the corner
  along(b, { left: [-14, 11.5], right: [-3.5, 11.75], top: [-8.75, 16.85], front: () => -0.72, back: () => 15.25, wall: BRICK, tile: TILE }); along(b, { left: [-3.6, 11.4], right: [5.92, 11.4], top: [1.15, 16.05], front: () => -0.72, back: line([-3.6, 11.9], [5.92, 10.75]), wall: BRICK, tile: TILE });
  facet([[-3.55, -1.97, 11.45], [-1.55, -1.97, 13.52], [-1.55, 0, 13.52], [-3.55, 0, 11.45]], 11.4, SHEET, TILE); facet([[-1.55, -1.97, 13.52], [-0.16, -1.97, 12.1], [-0.16, 0, 12.1], [-1.55, 0, 13.52]], 11.4, SHEET, TILE);
  across(b, { front: [1.35, 11.35], back: [10.25, 11.45], top: [5.75, 15.85], left: (y) => (y < 5.75 ? 5.92 - (y - 1.35) * 1.06 : 1.4 + (y - 5.75) * 0.7), right: () => 10.42, wall: SHEET, tile: TILE }); across(b, { front: [5.4, 11.45], back: [10, 11.7], top: [7.62, 14], left: () => 10.3, right: () => 12.42, wall: SHEET, tile: TILE });
  // The white housing of the air vents between the roofs, the chimneys and the roof windows
  add([[-5.3, 2.7], [-3.5, 1], [-1.65, 2.7], [-1.65, 7.95], [-5.3, 7.95]], 11.6, 13.5, WHITE); for (let i = 0; i < 5; i++) add([[-4.6, 4.7 + i * 0.32], [-2.9, 4.7 + i * 0.32], [-2.9, 4.88 + i * 0.32], [-4.6, 4.88 + i * 0.32]], 13.4, 13.56, "#6b6e70"); chimney(2.95, 10.6, 1.2, 1, 11.5, 16.6, "#a3a8ab", "#c9cccd"); chimney(-7.3, 13.8, 0.8, 0.8, 14, 16.8, "#a3a8ab", "#c9cccd"); chimney(4.2, 6.3, 0.7, 0.7, 14.5, 16.6, "#a3a8ab", "#c9cccd");
  const L1 = ([x]) => 11.5 + (x + 14) * 1.019, R1 = ([x]) => 11.75 + (-3.5 - x) * 0.971; pane(-11.2, -10.2, 8.8, 10, L1); pane(-9.8, -9, 12.8, 13.6, L1); pane(-4.9, -4.1, 9, 10, R1); for (const y of [9, 10.6, 13.2]) pane(-12.9, -12.6, y - 0.5, y + 0.6, L1); pane(7.6, 8.6, 8.7, 9.6, ([, y]) => 11.45 + (10.25 - y) * 0.977);
  /** A band of zinc sheets with standing seams and a bright edge on top. */
  const band = (w, u0, u1, z0, z1, d = 0.1) => { w.box(u0, u1, z0, z1, d, SHEET); w.box(u0, u1, z0, z0 + 0.07, d + 0.03, shade(SHEET, 12)); w.box(u0, u1, z1 - 0.08, z1, d + 0.05, EDGE); const n = Math.round((u1 - u0) / 0.6); for (let i = 1; i < n; i++) { const u = u0 + ((u1 - u0) * i) / n; w.box(u - 0.018, u + 0.018, z0 + 0.07, z1 - 0.08, d + 0.025, SEAM); } };
  /** A long window with dark frames. `shut` says how far each roller shutter is down. */
  const long = (w, u0, u1, z0, z1, shut, d = 0.02) => { const n = shut.length, s = (u1 - u0) / n; w.box(u0, u1, z0, z1, d, FRAME); shut.forEach((part, i) => { const p = u0 + i * s + 0.07, q = u0 + (i + 1) * s - 0.07, z = z1 - 0.06 - (z1 - z0 - 0.12) * part; if (part) w.box(p, q, z, z1 - 0.05, d + 0.045, ROLLER); if (part < 1) { w.box(p, q, z0 + 0.07, z, d + 0.02, PANE, { windows: "glass" }); } }); };
  /** A balcony behind the zinc: dark, with a white wall at one end. */
  const loggia = (w, u0, u1, z0, z1) => { w.box(u0, u1, z0, z1, 0.02, "#5d5c5a"); w.box(u0, u0 + 0.9, z0, z1, 0.034, "#d7d6d1"); w.box(u0 + 1.1, u1 - 0.15, z0, z1 - 0.3, 0.034, "#3d4246", { windows: "glass" }); };
  const west = wall([-13.9, -0.7], [-3.5, -0.7]), mid = wall([-0.3, -0.7], [5.8, -0.7]), step = wall([5.8, -0.7], [5.8, 1.45]), right = wall([5.8, 1.45], [10.4, 1.45]), side = wall([10.4, 1.45], [10.4, 5.5]), nook = wall([10.4, 5.5], [12.35, 5.5]), east = wall([12.35, 5.5], [12.38, 9.75]), tower = wall([-2.35, -1.9], [-0.3, -1.9]);
  for (const [w, a, c] of [[west, 0, west.long], [mid, 0, mid.long + 0.1], [step, -0.1, step.long - 0.1], [right, 0.1, right.long + 0.1], [side, -0.1, side.long - 0.1], [nook, 0.1, nook.long + 0.1], [east, -0.1, east.long - 0.1]]) { band(w, a, c, 3.22, 4.88); band(w, a, c, 6.62, 8.62); band(w, a, c, 9.85, 11.5); }
  // First and second floor
  long(west, 1.7, 5.1, 4.95, 6.5, [0.14, 0.14, 0.14]); long(west, 5.4, 8.8, 4.95, 6.5, [0.14, 0.14, 0.14]); loggia(west, 1.6, 5.1, 8.66, 9.82); loggia(west, 5.4, 8.9, 8.66, 9.82); long(mid, 0.85, 4.45, 4.95, 6.56, [0.3, 1, 1]); loggia(mid, 0.45, 4.3, 8.66, 9.82); long(right, 0.5, 2.9, 4.95, 6.56, [0.2, 0.2]); loggia(right, 0.5, 2.9, 8.66, 9.82); long(side, 0.6, 2.4, 4.95, 6.56, [0, 0.4]); long(side, 0.6, 2.4, 8.66, 9.8, [0, 0]); long(nook, 0.5, 1.5, 4.95, 6.56, [0]);
  long(east, 0.3, 3.62, 4.92, 6.5, [0, 0, 0]); loggia(east, 0.4, 3.6, 8.66, 9.82);
  const slit = wall([-3.45, -0.7], [-2.35, -0.7]); slit.box(0.05, slit.long, 3.3, 9.8, 0.02, FRAME); for (let z = 3.45; z < 9.6; z += 1.6) slit.box(0.15, slit.long - 0.05, z, z + 1.45, 0.034, PANE, { windows: "glass" }); band(wall([-3.45, -1.95], [-0.24, -1.95]), 0, 3.21, 9.8, 11.7, 0.02); band(wall([-0.24, -1.95], [-0.24, -0.72]), 0, 1.2, 9.8, 11.7, 0.02);
  // The gables: dark balconies under the roof on the left, brick over a row of windows in the middle, zinc on the right
  west.shape([[-0.2, 11.4], [5.15, 16.95], [10.45, 11.8]], 11.3, 0.12, "#c4c8c8", { back: -0.05 }); west.shape([[0.5, 11.5], [5.15, 16.35], [9.75, 11.85]], 11.45, 0.14, "#4a4d50"); west.box(2.6, 7.6, 12.1, 13.5, 0.155, "#2f3438", { windows: "glass" }); for (const [u, z, h] of [[1.7, 11.5, 0.7], [2.5, 11.5, 0.45], [3.6, 11.5, 0.55], [6.6, 11.5, 0.4], [8.1, 11.5, 0.5]]) west.box(u - 0.4, u + 0.4, z, z + h, 0.19, "#6f8048");
  mid.gable([[-3.4, 11.4], [1.45, 16.16], [6.25, 11.35]], 11.3, BRICK, "#8d979b", { d: 0.04, thick: 0.2 }); long(mid, -0.2, 3.1, 11.95, 13.1, [0, 0.3, 0], 0.07); band(mid, -0.1, 6.1, 11.45, 11.9, 0.09);
  side.gable([[-0.12, 11.35], [4.3, 15.95], [4.9, 15.4]], 11.4, SHEET, "#8d979b", { d: 0.04, thick: 0.18 }); for (let u = 0.6; u < 4.2; u += 0.6) side.box(u - 0.018, u + 0.018, 11.5, 11.24 + u * 1.04, 0.085, SEAM); east.gable([[-0.12, 11.45], [2.12, 14.1], [4.4, 11.8]], 11.4, SHEET, "#8d979b", { d: 0.04, thick: 0.18 }); for (let u = 0.4; u < 4; u += 0.6) east.box(u - 0.018, u + 0.018, 11.5, u < 2.12 ? 11.3 + u * 1.18 : 13.75 - (u - 2.12) * 0.95, 0.085, SEAM);
  // Shops: dark glass between steel posts and brick, with awnings and plain boards
  const g0 = wall([-13.8, -0.35], [-2.35, -0.35]), g1 = wall([-0.3, -0.35], [5.55, -0.35]), g2 = wall([5.55, 1.95], [10.2, 1.95]), g3 = wall([10.2, 1.95], [10.2, 5.6]), g4 = wall([12.25, 5.6], [12.33, 9.75]), blind = (w, u0, u1, z, d, h = 0.3) => { w.lean(u0, u1, z - 0.4, z - 0.4 + 0.12, z - 0.4 + 0.12, d + 0.03, AWNING, { back: d }); for (let i = 0; i < 4; i++) w.box(u0, u1, z - 0.1 - i * 0.07, z - i * 0.07, (d * (i + 1)) / 4, AWNING, { back: (d * i) / 4 }); w.box(u0, u1, z - 0.21 - h, z - 0.2, d + 0.03, shade(AWNING, -8), { back: d - 0.01 }); };
  for (const [u0, u1, n] of [[0.6, 3.6, 2], [4.2, 7.2, 2], [7.8, 10.4, 2]]) g0.shop(u0, u1, 0.2, 2.75, { n, frame: STEEL, d: 0.03 }); blind(g0, 0.4, 10.2, 3.1, 1.2); west.box(1.6, 6.6, 3.55, 4.4, 0.22, WHITE);
  const door = wall([-2.35, -0.35], [-0.3, -0.35]); door.box(0, 2.05, 0, 3.2, 0.025, STEEL); door.door(1.35, 0.95, 0.08, 2.5, "#8f989b", { pane: PANE, d: 0.04 }); door.box(0.12, 0.72, 0.2, 2.5, 0.045, PANE, { windows: "glass" }); door.box(0.12, 1.85, 2.6, 3.1, 0.045, PANE, { windows: "glass" });
  g1.box(0, 0.16, 0, 3.22, 0.1, STEEL); g1.shop(2.6, 5.45, 0.12, 2.6, { n: 4, frame: STEEL, d: 0.03 }); g1.box(2.55, 5.5, 2.6, 3.2, 0.03, "#2c2b2b"); blind(g1, 1.1, 5.7, 3.12, 0.9, 0.22); g1.box(5.62, 5.8, 0, 3.22, 0.12, STEEL, { back: -0.08 });
  g2.shop(0.7, 4.3, 0.2, 2.75, { n: 3, frame: STEEL, d: 0.03 }); right.box(0.3, 4.65, 3.26, 3.62, 0.2, WHITE); g3.shop(0.5, 3.3, 0.2, 2.75, { n: 2, frame: STEEL, d: 0.03 });
  // The front beside number 5: gray frames, a door on the left and a board across it
  const GRAY = "#8b9598"; g4.box(0.1, 3.58, 0.1, 3.2, 0.03, GRAY); g4.box(0.2, 1.12, 1.15, 2.25, 0.05, PANE, { windows: "glass" }); g4.box(0.2, 1.12, 0.25, 1, 0.05, PANE, { windows: "glass" }); for (const u of [1.36, 2.5]) { g4.box(u, u + 1, 1.12, 2.45, 0.05, PANE, { windows: "glass" }); g4.box(u, u + 1, 1.02, 1.1, 0.06, "#6d9a45"); } for (const u of [0.2, 1.36, 2.5]) g4.box(u, u + (u < 1 ? 0.92 : 1), 2.62, 3.1, 0.05, PANE, { windows: "glass" });
  east.box(-0.12, 4.05, 3.24, 3.56, 0.2, WHITE); nook.box(0.1, 2.15, 3.24, 3.56, 0.2, WHITE);
  // The left side and the back
  const t = wall([-13.9, 15.2], [-13.9, -0.7]), k = wall([1.8, 15.3], [-13.9, 15.2]); for (const w of [t]) { band(w, 0, w.long, 3.22, 4.88); band(w, 0, w.long, 9.85, 11.5); for (const u of [2.5, 6.2, 9.9, 13.4]) for (const z of [4.95, 8]) long(w, u - 0.8, u + 0.8, z, z + 1.5, [0, 0]); } for (const u of [7, 9.6, 12.2, 14.4]) for (const z of [1.2, 4.95, 8]) long(k, u - 0.6, u + 0.6, z, z + 1.4, [0]);
  return { id: "w346630537", name: "Ruggestraße 3", shapeSources: sources(346630537, STREET2, STREET), notes: `${MESH} The fronts from the tower of brick to the right end follow two views along the street. Both cut off the top, so the gables follow the 3D mesh. The front on the left is only seen from the side, and the left side and the back are estimated.`, sections: settle(b.out, 89.89) };
}

/** Ruggestraße 16: a white gable with dark tiles. The photos only show a narrow strip of it beside number 14. */
export function ruggestrasse_16() {
  const b = house(441029.294, 5742140.21, -28.36), { add, wall, pane, chimney } = b, PLASTER = "#e9e7e1", TILE = "#4a4b4e", SILL = "#8a8a87", FRAME = "#f3f2ee", BOARD = "#5b5a59", GRAY = "#70757a";
  add([[-0.42, -1], [9, -0.75], [8.6, 5.9], [0.28, 6.5]], 0, 6.65, PLASTER);
  const r = across(b, { front: [-1.2, 6.65], back: [6.6, 6.35], top: [2.25, 9.75], left: line([-1, -0.44], [6.5, 0.26]), right: (y) => 9 - max(0, y) * 0.06, wall: PLASTER, tile: TILE }); chimney(5, 2.9, 0.6, 0.6, 8.6, 10.6, "#7d5549", "#6e6f70"); pane(2.2, 2.9, 0.2, 1.1, ([, y]) => r.F(y)); pane(5.6, 6.3, 0.2, 1.1, ([, y]) => r.F(y));
  const f = wall([0.28, 6.5], [-0.42, -1]), W = f.long; f.gable([[-0.1, 6.36], [4.25, 9.83], [7.7, 6.66]], 0.1, PLASTER, BOARD, { d: 0.03, thick: 0.2 });
  for (const u of [1.3, 3.75, 6.2]) { f.win(u, 1.05, 4.05, 5.5, { cols: 2, frame: FRAME, d: 0.065, shut: 0.25 }); f.box(u - 0.62, u + 0.62, 3.95, 4.05, 0.16, SILL); } f.win(4.2, 0.95, 7, 8.2, { cols: 2, frame: FRAME, d: 0.065 }); f.box(3.65, 4.75, 6.9, 7, 0.16, SILL);
  f.box(0, W, 0, 0.62, 0.07, GRAY); f.box(0.3, W - 0.3, 3.1, 3.6, 0.14, "#f4f3f0"); f.shop(0.5, 3, 0.75, 2.95, { n: 2, frame: GRAY, d: 0.065 }); f.shop(4.5, 7, 0.75, 2.95, { n: 2, frame: GRAY, d: 0.065 }); f.box(3.15, 4.35, 0, 2.95, 0.08, GRAY); f.door(3.75, 0.95, 0.42, 2.75, "#8d9498", { pane: PANE, d: 0.095 }); f.box(3.1, 4.4, 0, 0.42, 0.4, "#9b9a96"); f.pipe(0.12, 0.2, 6.3, "#8a8f93", 0.1);
  const s = wall([-0.42, -1], [9, -0.75]); s.box(0, s.long, 6.5, 6.62, 0.2, "#8a8f93"); const k = wall([9, -0.75], [8.6, 5.9]); k.gable([[-0.3, 6.62], [3.05, 9.81], [6.8, 6.6]], 0.1, PLASTER, BOARD, { d: 0.03, thick: 0.2 }); for (const u of [1.6, 4.8]) for (const z of [1.3, 4.1]) { k.win(u, 1, z, z + 1.35, { cols: 2, frame: FRAME, d: 0.065 }); k.box(u - 0.6, u + 0.6, z - 0.1, z, 0.16, SILL); }
  return { id: "w346630560", name: "Ruggestraße 16", shapeSources: sources(346630560, PHOTO(14)), notes: `${MESH} The photo of number 14 shows a narrow strip of the white wall and the dark tiles. All windows and the shop are estimated.`, sections: settle(b.out, 90.49) };
}
