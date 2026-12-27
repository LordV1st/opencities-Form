// The old houses on the castle hill in Stromberg and along Münsterstraße.
// The hill is steep, and the viewer counts the heights of a building from the average ground under it. So every house here says how high above the sea its own zero lies, and `onHill` moves it to that height on the map's ground.
import { readFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { chance, house as street, shade, sources, ZINC } from "./oelde-strassen.mjs";

const { max, min } = Math, read = (f) => JSON.parse(readFileSync(new URL(`../../../places/de/oelde/${f}`, import.meta.url), "utf8")), { hills } = read("scene.json"), [LAT, LON] = read("place.json").center, METERS = 111320;
const ground = groundOf(hills), seaLevel = ([lat, lon]) => (hills.low ?? 0) + ground((lon - LON) * METERS * Math.cos((LAT * Math.PI) / 180), -(lat - LAT) * METERS);
const HEIGHTS = "No published height was found, so none is given as a fact. The height of the roof follows the state's 3D model LoD2 (Geobasis NRW), the walls are measured in the photo, and the house stands on the map's own ground, which slopes here.";

/** Moves sections, whose heights count from `zero` meters above the sea, to where the viewer draws them: above the average ground under everything that stands on the ground. Those without a base reach down to the lowest ground. */
const onHill = (sections, zero) => {
  const under = sections.filter((s) => !s.base).flatMap((s) => s.outline).map(seaLevel), up = zero - under.reduce((a, b) => a + b, 0) / under.length, cm = (v) => Math.round(v * 100) / 100;
  return sections.map((s) => { const top = max(0.1, cm(s.top + up)), base = s.base && min(top - 0.05, max(0.01, cm(s.base + up))), room = top - (base ?? 0), fit = cm(room) > room ? cm(room - 0.01) : cm(room); return { ...s, ...(base && { base }), top, ...(s.roofHeight && { roofHeight: min(s.roofHeight, fit) }) }; });
};

function house(east, north, turn) {
  const b = street(east, north, turn), { add, plane } = b;
  /** A roof whose two sides may bend, as old roofs do near the eaves. `left` and `right` are spots [u, z] from the foot to the ridge, across the roof, and it runs from `v0` to `v1`. With `along` "y" u is x, and with "x" u is y. `hip0` and `hip1` are hips at its ends, as { z, v }: how high the wall goes there, and where the ridge starts. The walls under it are filled down to `base0` and `base1`, each side its own. */
  const bent = ({ along = "y", left, right, v0, v1, hip0, hip1, wall, tile, tileRight = tile, tileHip = tile, baseLeft = left[0][1] - 0.06, baseRight = right[0][1] - 0.06 }) => {
    const spot = (u, v) => (along === "y" ? [u, v] : [v, u]), [m, top] = left.at(-1), k0 = hip0 && (top - hip0.z) / (hip0.v - v0), k1 = hip1 && (top - hip1.z) / (v1 - hip1.v);
    const from = (z) => (hip0 && z > hip0.z ? v0 + (z - hip0.z) / k0 : v0), to = (z) => (hip1 && z > hip1.z ? v1 - (z - hip1.z) / k1 : v1);
    const at = (side, z) => { for (let i = 0; i + 1 < side.length; i++) { const [[u0, z0], [u1, z1]] = [side[i], side[i + 1]]; if (z <= z1 + 1e-9) return u0 + ((z - z0) * (u1 - u0)) / (z1 - z0); } return m; };
    const over = (side, u) => { for (let i = 0; i + 1 < side.length; i++) { const [[u0, z0], [u1, z1]] = [side[i], side[i + 1]]; if ((u - u0) * (u - u1) <= 1e-9) return z0 + ((u - u0) * (z1 - z0)) / (u1 - u0); } return side[0][1]; };
    for (const [side, base, c] of [[left, baseLeft, tile], [right, baseRight, tileRight]]) for (let i = 0; i + 1 < side.length; i++) {
      const [[u0, z0], [u1, z1]] = [side[i], side[i + 1]], up = (p) => { const u = along === "y" ? p[0] : p[1]; return z0 + ((u - u0) * (z1 - z0)) / (u1 - u0); }, zs = (h) => [z0, ...(h && h.z > z0 + 0.03 && h.z < z1 - 0.03 ? [h.z] : []), z1];
      const ring = [...zs(hip0).map((z) => spot(at(side, z), from(z))), ...zs(hip1).reverse().map((z) => spot(at(side, z), to(z)))].filter((p, j, all) => { const q = all[(j + 1) % all.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; });
      plane(ring, base, up, wall, c);
    }
    for (const [hip, v, k] of [[hip0, v0, k0], [hip1, v1, -k1]]) if (hip) {
      // A hip under a bend has its corners there too.
      const bends = [...left.slice(1, -1), ...right.slice(1, -1)].map((p) => p[1]).filter((z, i, all) => z > hip.z + 0.05 && all.indexOf(z) === i).sort((a, b) => a - b), depth = (z) => v + (z - hip.z) / k;
      plane([spot(at(left, hip.z), v), spot(at(right, hip.z), v), ...bends.map((z) => spot(at(right, z), depth(z))), spot(m, hip.v), ...bends.reverse().map((z) => spot(at(left, z), depth(z)))], min(hip.z, max(baseLeft, baseRight)) - 0.2, (p) => hip.z + ((along === "y" ? p[1] : p[0]) - v) * k, wall, tileHip);
      // The narrow ends of that face can be too small to be drawn, so a thin wall stands behind it.
      const deep = v + Math.sign(k) * 0.12; add([spot(at(left, hip.z), v), spot(at(right, hip.z), v), spot(at(right, hip.z), deep), spot(at(left, hip.z), deep)], min(hip.z, max(baseLeft, baseRight)) - 0.2, hip.z - 0.02, wall);
    }
    return { left: (z) => at(left, z), right: (z) => at(right, z), overLeft: (u) => over(left, u), overRight: (u) => over(right, u) };
  };
  const wall = (p, q) => {
    const f = b.wall(p, q);
    /** Upright boards, each a little different. `top` gives the wall's height at u. */
    f.boards = (u0, u1, z0, top, color, { wide = 0.24, d = 0.03, vary = 14 } = {}) => { const n = max(1, Math.round((u1 - u0) / wide)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const [p, q] = [u0 + i * w, u0 + (i + 1) * w], zl = top(p), zr = top(q); if (max(zl, zr) > z0 + 0.05) f.lean(p + 0.008, q - 0.008, z0, max(z0 + 0.03, zl), max(z0 + 0.03, zr), d + 0.012 * chance(i, z0), shade(color, Math.round((chance(i * 3, u0 + 5) - 0.5) * vary * 2))); } };
    /** A window of many small panes: two sashes, thin bars across them, and a transom at `cross` of its height. It takes far fewer sections than panes drawn one by one. */
    f.sash = (u, w, z0, z1, { cols = 4, rows = 4, over = 0.28, tops = 1, d = 0.02, t = 0.07, thin = 0.035, frame = "#f3f2ee", pane = "#4d5962" } = {}) => {
      const cut = over ? z1 - (z1 - z0) * over : z1, [l, r] = [u - w / 2, u + w / 2]; f.box(l, r, z0, z1, d, frame); f.box(l + t, r - t, z0 + t, z1 - t, d + 0.02, pane, { windows: "glass" }); if (cols % 2 === 0) f.box(u - t * 0.6, u + t * 0.6, z0, z1, d + 0.04, frame); if (over) f.box(l, r, cut - t * 0.6, cut + t * 0.6, d + 0.052, frame);
      for (const [a, c, n] of over ? [[z0 + t, cut, rows], [cut, z1 - t, tops]] : [[z0 + t, z1 - t, rows]]) for (let i = 1; i < n; i++) f.box(l + t / 2, r - t / 2, a + ((c - a) * i) / n - thin / 2, a + ((c - a) * i) / n + thin / 2, d + 0.032, frame);
      for (let i = 1; i < cols; i++) if (i * 2 !== cols) f.box(l + (w * i) / cols - thin / 2, l + (w * i) / cols + thin / 2, z0 + t / 2, z1 - t / 2, d + 0.032, frame);
    };
    /** Timber as in the old town, but with finer steps on steep braces. */
    const plain = f.timber; f.timber = ({ braces = [], ...rest }, color, more = {}) => { plain(rest, color, more); for (const [u0, z0, u1, z1, thick = 0.16] of braces) f.bar(u0, z0, u1, z1, thick, (more.d ?? 0.03) - 0.006, color, { step: 0.1 }); };
    /** The end of a beam or a curved bracket under the eaves. */
    f.bracket = (u, z, color, { w = 0.2, high = 0.5, out = 0.32 } = {}) => { for (let i = 0; i < 3; i++) f.box(u - w / 2, u + w / 2, z - high * (1 - i / 3), z - high * (1 - (i + 1) / 3) + 0.01, out * [0.35, 0.7, 1][i], color); };
    return f;
  };
  return { ...b, wall, bent };
}

const WHITE = "#ecebe6", OAK = "#3f332d", FRAME = "#f3f2ee";

/** Burgstraße 7: a timber-framed gable with grey boards over it, and the wide white door of a farmhouse. */
export function burgstrasse_7() {
  const b = house(445080.074, 5739200.341, -100.44), { add, block, pane } = b, TILE = "#8f4a3c", GREY = "#96928b", BEAM = "#443832", STONE = "#b9a68f";
  add([[0, 0], [9.71, 0], [10.05, 1.95], [9.68, 7.1], [0.2, 7.15]], 0, 4.05, WHITE); add([[5.1, 0], [9.6, 0], [9.72, 1.95], [9.6, 7.1], [5.1, 7.1]], 3.9, 4.45, WHITE); add([[3.75, 7], [9.68, 7], [9.4, 10.93], [3.84, 11.09]], 0, 4.6, WHITE); add([[3.75, 7], [6, 7], [6, 11], [3.84, 11.05]], 4.5, 5.05, WHITE);
  const r = b.bent({ left: [[-0.38, 4.0], [0.65, 4.86], [5.1, 9.9]], right: [[10.1, 4.24], [5.1, 9.9]], v0: -0.02, v1: 7.2, wall: GREY, tile: TILE }), back = b.bent({ left: [[3.5, 5.0], [6.4, 8.3]], right: [[9.75, 4.5], [6.4, 8.3]], v0: 7.1, v1: 11.2, wall: WHITE, tile: TILE });
  pane(6.3, 7.0, 3.6, 4.5, ([x]) => r.overRight(x)); block(3.62, 4.32, 3.78, 4.6, 7.9, 9.72, "#3a3d42"); block(3.52, 4.42, 3.68, 4.7, 9.72, 9.84, "#2f3236");
  for (const [x, y, z] of [[2.2, 2.85, 6.5], [4.0, 3.6, 8.5], [4.2, 3.3, 8.7]]) add(b.ring(x, y, 0.09, 6), z, z + 0.42, "#a98a63");
  const f = b.wall([0, 0], [9.71, 0]);
  f.box(0.1, 6.95, 0, 0.27, 0.05, STONE);
  // The gable: old boards that reach over the timber frame, and white boxes round its two windows
  f.boards(-0.02, 9.76, 3.72, (u) => (u < 5.1 ? r.overLeft(u) : r.overRight(u)) - 0.12, GREY, { d: 0.1, wide: 0.27 }); f.box(-0.02, 9.74, 3.66, 3.76, 0.13, shade(GREY, -40));
  f.verge([[-0.38, 4.0], [0.65, 4.86], [5.1, 9.9]], 0.3, FRAME, TILE); f.verge([[5.1, 9.9], [10.1, 4.24]], 0.3, FRAME, TILE);
  for (const u of [4.8, 6.13]) f.win(u, 0.92, 6.5, 7.42, { cols: 2, rows: 3, t: 0.045, frame: FRAME, d: 0.13, sur: WHITE, st: 0.1, sd: 0.17, sill: true, sillColor: "#5c5752" });
  f.timber({
    posts: [[0.1, 0.25, 3.7, 0.24], [1.66, 0.25, 3.7], [3.25, 0.25, 3.7], [4.0, 0.25, 3.7], [5.05, 0.25, 3.7], [6.3, 0.25, 3.7], [6.94, 0.1, 3.7, 0.26], [9.6, 0.1, 3.7, 0.3]],
    rails: [[2.62, 0, 3.25, 0.13], [2.13, 0, 3.25, 0.13], [0.72, 0, 3.25, 0.15], [2.94, 3.25, 6.94, 0.13], [2.0, 3.25, 4.0, 0.13], [0.9, 3.25, 4.0, 0.13], [2.36, 4.0, 6.3, 0.14], [2.0, 6.3, 6.94, 0.13], [1.05, 5.05, 6.94, 0.13], [3.6, 0, 9.71, 0.16]],
  }, BEAM, { w: 0.15 });
  for (const [u, w, z0, z1] of [[1.06, 0.98, 0.84, 2.03], [2.42, 1.0, 0.84, 2.03], [1.1, 0.86, 2.74, 3.6], [2.2, 0.86, 2.74, 3.6], [5.72, 1.0, 1.18, 2.26]]) f.win(u, w, z0, z1, { cols: 2, rows: 3, t: 0.055, frame: FRAME, d: 0.05, sur: WHITE, st: 0.08, sd: 0.075 });
  // The front door with its round-topped pane
  f.box(4.08, 4.97, 0.2, 2.28, 0.05, FRAME); f.box(4.14, 4.9, 0.27, 2.2, 0.075, "#e4e3de"); f.arch(4.52, 0.52, 1.1, 1.72, 2.02, 0.09, "#5b6a70", { windows: "glass" }); f.box(4.5, 4.54, 1.1, 2.0, 0.11, FRAME); f.box(4.26, 4.78, 1.5, 1.54, 0.11, FRAME); f.box(4.24, 4.8, 0.36, 0.95, 0.09, shade(FRAME, -16)); f.box(4.0, 5.05, 0, 0.2, 0.4, "#a9a298");
  f.box(3.62, 3.78, 2.2, 2.5, 0.2, "#c9ccc9");
  // The great door
  f.arch(8.27, 2.72, 0.12, 2.6, 3.68, 0.05, BEAM, { n: 12 }); f.box(6.94, 9.6, 0.1, 2.6, 0.045, BEAM); f.triangle(7.08, 7.09, 3, 3.1, 0.05, WHITE); f.lean(7.08, 7.5, 3.05, 3.46, 3.46, 0.052, WHITE); f.lean(9.08, 9.44, 3.05, 3.46, 3.46, 0.052, WHITE);
  f.arch(8.27, 2.4, 0.15, 2.58, 3.5, 0.075, "#dfe1df", { n: 12 });
  for (const [u0, u1] of [[7.18, 8.12], [8.42, 9.36]]) { f.box(u0, u1, 0.28, 1.1, 0.092, "#cfd2d1"); f.shop(u0, (u0 + u1) / 2 - 0.02, 1.3, 2.3, { n: 2, frame: FRAME, pane: "#58646b", d: 0.09, t: 0.05 }); f.shop((u0 + u1) / 2 + 0.02, u1, 1.3, 2.3, { n: 2, frame: FRAME, pane: "#58646b", d: 0.09, t: 0.05 }); for (const z of [1.62, 1.96]) f.box(u0, u1, z, z + 0.035, 0.125, FRAME); f.box(u0 - 0.05, u1 + 0.05, 2.36, 2.46, 0.1, FRAME); f.box(u0 - 0.05, u1 + 0.05, 2.52, 2.6, 0.1, FRAME); }
  f.arch(8.27, 2.16, 2.66, 2.68, 3.4, 0.09, "#4a555c", { n: 12, windows: "glass" }); for (const a of [0.3, 0.75, 1.15, 1.99, 2.39, 2.84]) f.bar(8.27 + 0.2 * Math.cos(a), 2.68 + 0.12 * Math.sin(a), 8.27 + 1.12 * Math.cos(a), 2.68 + 0.76 * Math.sin(a), 0.045, 0.12, FRAME, { step: 0.5 }); f.box(8.14, 8.4, 0.15, 3.46, 0.14, "#e6e8e6");
  // The side to the lane
  const s = b.wall([0.2, 7.15], [0, 0]); s.box(0, 7.15, 0, 0.25, 0.05, STONE);
  s.timber({ posts: [[0.12, 0.2, 4.0, 0.22], [1.72, 0.2, 4.0, 0.22], [3.4, 0.2, 4.0, 0.26], [5.33, 0.2, 4.0, 0.24], [7.02, 0.2, 4.0, 0.26]], rails: [[3.02, 0, 7.1, 0.19], [1.9, 0, 7.1, 0.19], [0.87, 0, 1.7], [0.7, 1.7, 3.4], [0.87, 3.4, 7.1]], braces: [[5.7, 0.25, 7.0, 3.0, 0.2], [0.2, 2.8, 0.62, 1.95, 0.16]] }, BEAM);
  s.win(2.42, 1.05, 0.78, 1.78, { cols: 2, rows: 3, t: 0.055, frame: FRAME, d: 0.05, sur: WHITE, st: 0.09, sd: 0.075 }); s.win(6.55, 0.48, 3.12, 3.88, { rows: 2, cols: 1, d: 0.05, sur: WHITE, st: 0.08, sd: 0.07 }); for (const u of [1.72, 3.4, 5.33]) s.bracket(u, 4.0, BEAM); s.box(-0.1, 7.2, 3.96, 4.1, 0.34, "#4c2f2a");
  // Plain other sides
  const e = b.wall([10.05, 1.95], [9.68, 7.1]); for (const u of [1.4, 3.7]) e.win(u, 0.95, 1.3, 2.5, { rows: 2 }); const g = b.wall([9.4, 10.93], [3.84, 11.09]); for (const u of [1.6, 3.9]) g.win(u, 0.95, 1.3, 2.5, { rows: 2 }); g.win(2.8, 0.9, 5.3, 6.4, { rows: 2 }); g.verge([[-0.35, 4.5], [3.0, 8.3], [5.9, 5.0]], 0.2, FRAME, TILE);
  return {
    id: "w751516094", name: "Burgstraße 7", shapeSources: sources(751516094, "Oelde-Stromberg Monument 042 Burgstr 7 2019-03-21.jpg"),
    notes: `${HEIGHTS} The gable and the side to the lane follow the photo, timber by timber. The lower part behind, its windows and the other sides are estimated.`, sections: onHill(b.out, 148.15),
  };
}

/** Burgstraße 8: a timber-framed house under a steep red roof, whose gable stands on a wall of natural stone. */
export function burgstrasse_8() {
  const b = house(445064.825, 5739185.669, 81.58), { add, plane, gutter } = b, TILE = "#96503f", BEAM = "#3a3a3c", PALE = "#e9e9e8", BOARD = "#5a6068", STONES = ["#b19c80", "#a28d72", "#bda98d", "#96836b"];
  add([[0, 0], [9.13, 0], [9.16, 10.01], [0.02, 10.06]], 0, 4.9, PALE); add([[0.02, 10], [2.71, 10], [2.66, 10.8], [0.02, 10.87]], 0, 4.1, PALE);
  const r = b.bent({ along: "x", left: [[-0.38, 4.55], [5, 11.43]], right: [[10.38, 4.55], [5, 11.43]], v0: -0.02, v1: 9.17, wall: PALE, tile: TILE }); plane([[-0.02, 10.3], [2.75, 10.3], [2.75, 11.2], [-0.02, 11.2]], 3.6, ([, y]) => r.overRight(10.3) - (y - 10.3) * 0.75, PALE, TILE);
  const f = b.wall([0, 0], [9.13, 0]), PLINTH = "#8d5a45";
  f.box(0, 9.13, 0, 2.2, 0.06, PLINTH); gutter(-0.2, 9.35, -0.42, 4.55, "#34363a"); f.box(-0.1, 9.2, 4.5, 4.7, 0.2, BEAM); b.pane(3.15, 3.95, 1.45, 2.2, ([, y]) => 4.55 + (y + 0.38) * 1.279); for (const x of [4.6, 4.8]) add(b.ring(x, 5.05, 0.08, 6), 11.2, 11.95, "#3a3c40");
  f.timber({
    posts: [[0.11, 2.2, 4.8, 0.22], [1.43, 2.2, 4.8], [2.58, 2.2, 4.8], [3.92, 2.2, 4.8, 0.32], [5.27, 2.2, 4.8, 0.18], [6.6, 2.2, 4.8, 0.2], [7.78, 2.2, 4.8], [9.04, 2.2, 4.8, 0.18]],
    rails: [[2.27, 0, 4, 0.14], [2.27, 5.2, 9.13, 0.14], [4.74, 0, 9.13, 0.2], [3.85, 0.2, 1.4, 0.13], [3.86, 2.6, 3.8, 0.13], [3.87, 5.3, 6.6, 0.13], [3.9, 7.8, 9.05, 0.13], [3.02, 0, 3.8, 0.13], [3.02, 5.3, 9.13, 0.13], [4.36, 1.4, 2.6, 0.13], [4.38, 6.6, 7.8, 0.13]],
    braces: [[1.18, 4.65, 0.42, 2.3, 0.15], [7.98, 4.65, 8.95, 2.3, 0.18]],
  }, BEAM);
  for (const u of [2.0, 7.2]) { f.box(u - 0.52, u + 0.52, 3.05, 4.3, 0.04, "#2e2f31"); f.win(u, 0.84, 3.1, 4.22, { cols: 2, rows: 3, t: 0.05, frame: FRAME, d: 0.055 }); f.box(u - 0.62, u + 0.62, 2.96, 3.14, 0.26, "#4a4038"); f.box(u - 0.58, u + 0.58, 3.1, 3.22, 0.22, "#5a7040"); }
  f.box(4.05, 5.2, 2.15, 4.62, 0.045, FRAME); f.shop(4.32, 5.05, 3.05, 4.4, { n: 2, frame: FRAME, pane: "#6d757a", d: 0.06, t: 0.06 }); f.box(4.32, 5.05, 3.7, 3.76, 0.095, FRAME); f.box(4.34, 5.03, 2.3, 2.95, 0.075, "#e2e1dc"); f.box(3.95, 5.3, 0, 2.15, 0.5, "#8b8478");
  f.box(5.66, 5.86, 4.22, 4.56, 0.32, "#2d2e30", { back: 0.12 }); f.box(5.73, 5.79, 4.2, 4.26, 0.2, "#2d2e30");
  // The gable, timber by timber, on its stone foot
  const g = b.wall([9.13, 0], [9.16, 10.01]);
  g.box(0, 10.01, 0, 0.4, 0.03, STONES[1]); g.stones(0, 10.01, 0.2, 2.15, STONES, { high: 0.24, long: 0.62, d: 0.03 }); g.shape([[-0.2, 4.78], [5, 11.35], [10.21, 4.78]], 4.7, 0.012, PALE);
  g.timber({
    posts: [[0.09, 2.2, 4.8, 0.2], [1.08, 2.2, 4.8], [2.43, 2.2, 4.8, 0.14], [3.1, 2.2, 4.8, 0.14], [4.44, 2.2, 4.8, 0.14], [5.23, 2.2, 4.8, 0.14], [6.8, 2.2, 4.8, 0.15], [8.35, 2.2, 4.8, 0.14], [9.92, 2.2, 4.8, 0.16], [2.0, 5, 6.95, 0.14], [3.42, 5, 8.05], [4.9, 5, 8.05, 0.13], [5.93, 5, 8.05, 0.14], [7.38, 5, 8.05], [8.75, 5, 6.7, 0.13]],
    rails: [[2.22, 0, 10.01, 0.16], [3.06, 0, 10.01, 0.13], [3.9, 0.1, 1.08, 0.12], [3.9, 2.43, 3.1, 0.12], [3.9, 4.44, 6.8, 0.12], [3.9, 8.35, 9.92, 0.12], [4.36, 1.08, 2.43, 0.13], [4.35, 3.1, 4.44, 0.13], [4.35, 6.8, 8.35, 0.13], [4.87, -0.1, 10.1, 0.24], [5.94, 0.75, 9.25, 0.13], [6.93, 1.5, 3.42, 0.13], [6.93, 4.9, 5.93, 0.13], [6.93, 7.38, 8.5, 0.13], [7.5, 3.42, 4.9, 0.13], [7.48, 5.93, 7.38, 0.13], [8.05, 2.4, 7.6, 0.12]],
    braces: [[0.92, 4.75, 0.35, 2.3, 0.14], [9.02, 4.7, 9.6, 2.3, 0.14]],
  }, BEAM);
  g.boards(2.3, 7.7, 8.08, (u) => min(4.78 + (u + 0.2) * 1.263, 4.78 + (10.21 - u) * 1.263), BOARD, { d: 0.06, wide: 0.26 });
  for (const [u, w, z0, z1] of [[3.8, 1.18, 3.13, 4.28], [4.18, 1.28, 6.02, 7.43], [6.66, 1.24, 6.02, 7.41]]) { g.box(u - w / 2, u + w / 2, z0, z1, 0.05, "#46494b"); g.win(u, w - 0.2, z0 + 0.06, z1 - 0.1, { cols: 2, rows: 3, t: 0.055, frame: FRAME, d: 0.062 }); g.box(u - w / 2 - 0.05, u + w / 2 + 0.05, z0 - 0.06, z0 + 0.04, 0.12, BEAM); }
  for (const w of [g, b.wall([0.02, 10.87], [0, 0])]) { const e = w === g ? 0 : 0.86; w.verge([[-0.38 + e, 4.55], [5 + e, 11.43], [10.38 + e, 4.55]], 0.28, "#d9dbdc", TILE, { step: 0.08 }); }
  // Plain other sides
  const h = b.wall([0.02, 10.87], [0, 0]); h.timber({ posts: [[0.1, 2.2, 4.0], [2.8, 2.2, 4.8], [5.6, 2.2, 4.8], [8.2, 2.2, 4.8], [10.75, 2.2, 4.8]], rails: [[2.22, 0, 10.87], [3.5, 0, 10.87], [4.87, 0.95, 10.87, 0.22]] }, BEAM); h.boards(1.4, 10.3, 5.0, (u) => min(4.7 + (u - 0.6) * 1.263, 4.7 + (11.1 - u) * 1.263), BOARD, { d: 0.05, wide: 0.45 }); for (const u of [4.2, 7]) h.win(u, 0.9, 2.95, 4.2);
  const k = b.wall([9.16, 10.01], [2.71, 10.06]); k.timber({ posts: [[0.1, 2.2, 4.8], [2.1, 2.2, 4.8], [4.2, 2.2, 4.8], [6.3, 2.2, 4.8]], rails: [[2.22, 0, 6.4], [3.5, 0, 6.4]] }, BEAM); for (const u of [1.1, 3.2]) k.win(u, 0.9, 2.95, 4.2);
  return {
    id: "w193031467", name: "Burgstraße 8", shapeSources: sources(193031467, "Oelde-Stromberg Monument 086 Burgstr. 8 2019-03-21.jpg"),
    notes: `${HEIGHTS} The front and the gable follow the photo, timber by timber. The other two sides are estimated.`, sections: onHill(b.out, 146.67),
  };
}

/** Burgplatz 1: a long brick house on a foot of natural stone, with green shutters and a small gable over the door. */
export function burgplatz_1() {
  const b = house(445085.352, 5739136.849, -80.17), { add, chimney, dormer, gutter } = b, BRICK = "#7c594d", JOINT = "#8d6c60", TILE = "#ad6a55", GREEN = "#1f4b45", BARGE = "#38383b", STONES = ["#b9b3a4", "#aca596", "#c4beb0", "#a29b8c"], L = 15.96, D = 10.42;
  add([[0, 0], [L, 0], [15.92, 10.4], [0.04, 10.46]], 0, 7.55, BRICK);
  const r = b.bent({ along: "x", left: [[-0.35, 7.28], [5.22, 12.74]], right: [[10.79, 7.28], [5.22, 12.74]], v0: -0.02, v1: 15.98, wall: BRICK, tile: TILE }); chimney(3.85, 5.15, 0.8, 0.7, 12, 13.2, "#5b626a", "#54585d"); chimney(12.5, 6.5, 0.75, 0.75, 11, 13.0, "#8a8f94");
  gutter(-0.2, 5, -0.36, 7.36, "#7b7f83"); gutter(10.6, L + 0.2, -0.36, 7.36, "#7b7f83"); gutter(-0.2, L + 0.2, 10.8, 7.36, "#7b7f83");
  const f = b.wall([0, 0], [L, 0]); f.box(5.0, 10.55, 0.85, 7.4, 0.1, BRICK); f.rows(0.5, 5.0, 0.9, 7.1, 0.25, JOINT, { high: 0.024 }); f.rows(10.55, L - 0.5, 0.9, 7.1, 0.25, JOINT, { high: 0.024 }); f.rows(5.0, 10.55, 0.9, 7.1, 0.25, JOINT, { d: 0.112, high: 0.024 });
  for (const [u0, u1] of [[0, 0.5], [L - 0.5, L]]) f.box(u0, u1, 0.85, 7.0, 0.07, shade(BRICK, -8));
  const face = dormer({ at: r.left, x0: 5.0, x1: 10.55, y: -0.1, foot: 7.1, eaves: 7.42, top: 9.42, wall: BRICK, tile: TILE, out: 0.04, over: 0.22, edge: BARGE });
  face.verge([[-0.26, 7.28], [2.775, 9.4], [5.81, 7.28]], 0.36, BARGE, TILE, { thick: 0.26 }); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const u = 2.775 + s * (0.35 + i * 0.27), z = 9.4 - Math.abs(u - 2.775) * 0.7 - 0.42; if (z > 7.45) face.box(u - 0.07, u + 0.07, z - 0.12, z, 0.24, shade(BRICK, -16)); }
  face.box(2.2, 3.28, 7.3, 8.48, 0.2, "#d6cfb4"); face.box(2.12, 3.36, 8.46, 8.6, 0.28, "#dcd5bd"); face.disc(2.74, 7.95, 0.3, 0.23, "#c5bea2", 8); face.box(0, 5.55, 7.16, 7.3, 0.2, shade(BRICK, -14));
  // The stone foot, the steps and the door
  f.box(0, L, 0, 0.86, 0.035, STONES[1]); f.stones(0, L, 0, 0.88, STONES, { high: 0.29, long: 0.8, d: 0.05 });
  for (const [z, out, wide] of [[0.88, 0.75, 1.35], [0.66, 1.05, 1.65], [0.44, 1.35, 1.95], [0.22, 1.65, 2.25]]) f.box(7.75 - wide, 7.75 + wide, 0, z, out, "#aeaaa4");
  f.box(7.0, 8.5, 0.88, 3.62, 0.115, "#d9d2bf"); f.door(7.75, 1.16, 0.88, 3.45, "#e9e9e6", { over: 0.55, d: 0.13, leaves: 1, pane: "#6a747a" });
  const window = (u, z0, z1, d) => {
    f.box(u - 0.52, u + 0.52, z0, z1, d + 0.012, "#4b3830"); f.sash(u, 0.96, z0 + 0.02, z1 - 0.02, { cols: 2, rows: 2, over: 0.36, frame: FRAME, d: d + 0.022, t: 0.08 }); f.box(u - 0.68, u + 0.68, z0 - 0.17, z0 + 0.01, d + 0.14, "#dcd9d0"); f.box(u - 0.62, u + 0.62, z1, z1 + 0.27, d + 0.02, shade(BRICK, -18));
    for (const s of [-1, 1]) f.louvre(min(u + s * 0.54, u + s * 1.04), max(u + s * 0.54, u + s * 1.04), z0 - 0.02, z1 + 0.05, GREEN, { d: d + 0.07, slat: shade(GREEN, -20), step: 0.29 });
  };
  for (const u of [1.55, 3.6, 11.4, 14.15]) { window(u, 5.02, 6.62, 0); window(u, 1.7, 3.42, 0); f.box(u - 0.6, u + 0.6, 3.78, 3.88, 0.09, shade(BRICK, -24)); }
  for (const u of [5.95, 9.35]) { window(u, 5.02, 6.62, 0.1); window(u, 1.7, 3.42, 0.1); } window(7.65, 5.02, 6.62, 0.1);
  f.dentils(0.2, 4.9, 6.98, 7.14, shade(BRICK, -14), { step: 0.3, d: 0.1 }); f.dentils(10.65, L - 0.2, 6.98, 7.14, shade(BRICK, -14), { step: 0.3, d: 0.1 }); f.pipe(L + 0.02, 0, 7.2, "#6c7178"); f.pipe(-0.02, 0, 7.2, "#6c7178");
  // The ends: brick right up, with one window over the other
  for (const [w, side] of [[b.wall([L, 0], [15.92, 10.4]), 1], [b.wall([0.04, 10.46], [0, 0]), -1]]) {
    w.rows(0.4, D - 0.4, 0.9, 7.4, 0.25, JOINT, { high: 0.024 }); for (let z = 7.65; z < 12.2; z += 0.25) { const half = (12.6 - z) * 1.02; w.box(5.21 - half, 5.21 + half, z, z + 0.024, 0.036, JOINT); }
    for (const u of [0.22, D - 0.22]) w.box(u - 0.22, u + 0.22, 0.85, 7.2, 0.06, shade(BRICK, -8)); w.box(0, D, 0, 0.86, 0.06, "#b3ac9e");
    for (const [z0, z1] of [[5.02, 6.55], [1.72, 3.42]]) { w.box(4.86, 5.86, z0, z1, 0.02, "#4b3830"); w.win(5.36, 0.92, z0 + 0.02, z1 - 0.02, { cols: 2, rows: 2, bar: 0.36, d: 0.03, frame: FRAME, t: 0.06 }); w.box(4.72, 6.0, z0 - 0.16, z0, 0.14, "#c9c1b2"); } w.box(4.82, 5.9, 3.95, 4.75, 0.02, "#c1b3a2"); w.box(4.78, 5.94, 3.72, 3.86, 0.1, shade(BRICK, -30));
    w.win(3.7, 0.8, 8.2, 9.5, { cols: 2, rows: 2 }); w.win(6.8, 0.8, 8.2, 9.5, { cols: 2, rows: 2 }); w.verge([[-0.36, 7.28], [5.21, 12.74], [10.78, 7.28]], 0.2, side > 0 ? "#8b8d90" : "#8b8d90", TILE, { step: side > 0 ? 0.13 : 0.3 });
  }
  const g = b.wall([15.92, 10.4], [0.04, 10.46]); for (const z of [1.7, 5.0]) for (const u of [2, 5, 8, 11, 14]) g.sash(u, 0.96, z, z + 1.65, { cols: 2, rows: 1, over: 0.36 });
  return {
    id: "w751516089", name: "Burgplatz 1", shapeSources: sources(751516089, "Stromberg - Burgplatz 1.jpg"),
    notes: `${HEIGHTS} The front and the right end follow the photo. A tree hides the middle of the front, so the door and the windows beside it are partly estimated, and so are the other two sides.`, sections: onHill(b.out, 149.35),
  };
}

/** The barn of the Burgmannenhof: brick between dark timber, a round-topped gate that is now a window, and old boards in the gable. */
export function burgmannenhof_scheune() {
  const b = house(445088.096, 5739116.586, -79.19), { add, plane, chimney, gutter, wall } = b, BRICK = "#a65c47", JOINT = "#bd8573", TILE = "#8a5f50", BEAM = "#2e2d2f", BOARD = "#7a7f88", FOOT = "#b9a291", SHUTTER = "#29282a", A = [-1.04, 9.86], GL = 9.915;
  add([[0, 0], [12.83, 0], [11.88, 9.75], A], 0, 4.6, BRICK);
  // The gables aren't square to the front, so the roof isn't either
  const edge = (y) => -0.02 - y * 0.1055, far = (y) => 12.85 - y * 0.0974, up = (y) => 4.3 + (y + 0.4) * 1.311;
  plane([[edge(-0.4), -0.4], [far(-0.4) + 0.15, -0.4], [far(4.9), 4.9], [edge(4.9), 4.9]], 4.1, ([, y]) => up(y), BRICK, TILE); plane([[far(4.9), 4.9], [far(10.2), 10.2], [edge(10.2), 10.2], [edge(4.9), 4.9]], 4.1, ([, y]) => up(9.8 - y), BRICK, TILE); chimney(2.4, 5.9, 0.6, 0.6, 9, 11.5, "#8d8f92");
  const f = wall([0, 0], [12.83, 0]); gutter(-0.05, 13.1, -0.42, 4.36, "#8c9094");
  f.rows(0, 12.83, 0.7, 4.3, 0.2, JOINT, { high: 0.022 }); f.box(-0.12, 5.0, 0, 0.66, 0.14, FOOT); f.box(8.55, 12.95, 0, 0.66, 0.14, FOOT);
  f.timber({
    posts: [[0.06, 0.66, 4.35, 0.32], [1.84, 0.66, 4.35, 0.22], [3.55, 0.66, 4.35, 0.23], [4.88, 0.5, 4.35, 0.26], [8.35, 0.5, 4.35, 0.4], [9.77, 0.66, 4.35, 0.22], [11.2, 0.66, 4.35, 0.2], [12.55, 0.66, 4.35, 0.28]],
    rails: [[3.18, 0, 4.9, 0.15], [2.3, 0, 4.9, 0.17], [1.43, 0, 4.9, 0.15], [0.72, 0, 4.9, 0.14], [3.2, 8.4, 12.7, 0.14], [2.32, 8.4, 12.7, 0.17], [1.42, 8.4, 12.7, 0.14], [0.72, 8.4, 12.7, 0.12], [4.33, -0.1, 12.83, 0.12], [3.98, 4.8, 8.5, 0.2]],
    braces: [[0.52, 0.72, 1.76, 3.4, 0.22], [11.25, 3.85, 12.45, 0.8, 0.18]],
  }, BEAM); for (const u of [5.6, 6.72, 8.0]) f.box(u - 0.09, u + 0.09, 4.05, 4.32, 0.12, BEAM);
  /** A small window with many panes between two board shutters. */
  const window = (w, u0, u1, z0, z1, cols, left, right) => { w.win((u0 + u1) / 2, u1 - u0, z0, z1, { cols, rows: 3, t: 0.045, frame: "#efefec", d: 0.045 }); w.box(u0 - 0.03, u1 + 0.03, z0 - 0.06, z0 + 0.02, 0.1, "#e4e3df"); for (const [p, q] of [left, right]) { w.box(p, q, z0 - 0.06, z1 + 0.06, 0.075, SHUTTER); w.box(p + 0.05, q - 0.05, z0 + 0.1, z0 + 0.16, 0.09, "#1f1e20"); w.box(p + 0.05, q - 0.05, z1 - 0.16, z1 - 0.1, 0.09, "#1f1e20"); } };
  window(f, 2.0, 3.28, 1.56, 2.2, 8, [1.12, 1.94], [3.32, 4.22]); window(f, 9.95, 10.9, 1.56, 2.2, 6, [9.22, 9.88], [10.96, 11.86]);
  // The old gate, glazed, with flowers along its foot
  f.box(4.75, 8.55, 0.3, 4.05, 0.035, BEAM); f.arch(6.6, 3.2, 0.62, 2.55, 3.76, 0.05, "#59666a", { n: 14, windows: "glass" }); f.box(6.49, 6.71, 0.3, 4.0, 0.1, BEAM); f.box(5.0, 8.2, 1.72, 1.82, 0.09, BEAM);
  f.box(5.0, 8.55, 0, 0.55, 0.36, "#a99a8a"); for (let i = 0; i < 12; i++) f.box(5.1 + i * 0.28, 5.36 + i * 0.28, 0.55, 0.72 + 0.12 * chance(i, 3), 0.3, chance(i, 8) > 0.45 ? "#a02c3a" : "#56703c", { back: 0.08 }); f.pipe(0.2, 0.1, 3.9, "#a4a8ab"); f.box(12.27, 12.47, 1.55, 1.85, 0.09, "#dfe0df");
  // The gable to the lane: the upper floor reaches out on carved brackets
  const g = wall(A, [0, 0]), foot = (u) => min(4.3 + (u + 0.4) * 1.302, 4.3 + (10.32 - u) * 1.302), POSTS = [0.35, 1.45, 2.7, 3.88, 5.1, 6.12, 7.22, 8.6, 9.78];
  g.box(0, GL, 0, 0.56, 0.12, FOOT); g.rows(0, GL, 0.7, 4.3, 0.2, JOINT, { high: 0.022 }); g.shape([[0.05, foot(0.05) - 0.2], [2.2, foot(2.2) - 0.2], [2.2, 7.46], [7.72, 7.46], [7.72, foot(7.72) - 0.2], [9.87, foot(9.87) - 0.2]].filter((p, i, all) => !i || p[0] > all[i - 1][0]), 4.42, 0.14, BRICK); g.box(2.2, 7.72, 4.42, 7.46, 0.14, BRICK);
  for (let z = 4.7; z < 7.4; z += 0.2) { const half = min(4.9, (foot(4.96) - z) / 1.302 - 0.15); g.box(4.96 - half, 4.96 + half, z, z + 0.022, 0.152, JOINT); }
  g.timber({ posts: POSTS.map((u) => [u, 0.62, 4.4, u > 9.5 ? 0.28 : 0.2]), rails: [[0.62, 0, GL, 0.16], [3.28, 0, GL, 0.16], [2.42, 0, GL, 0.15], [1.55, 0, GL, 0.13]], braces: [[7.1, 3.6, 6.28, 0.75, 0.16]] }, BEAM); for (const u of POSTS) g.bracket(u, 4.36, BEAM, { w: 0.18, high: 0.62, out: 0.2 });
  g.timber({ posts: [[1.08, 4.5, 5.6, 0.13], [2.28, 4.5, 7.2, 0.16], [3.55, 4.5, 7.46, 0.16], [4.75, 4.5, 7.46, 0.16], [5.95, 4.5, 7.46, 0.16], [7.12, 4.5, 7.46, 0.2], [8.3, 4.5, 6.1, 0.14]], rails: [[4.43, -0.05, GL, 0.18], [5.5, 0.95, 9.0, 0.14], [6.48, 1.75, 8.15, 0.14]] }, BEAM, { d: 0.17 });
  g.boards(2.1, 7.82, 7.46, (u) => foot(u) - 0.05, BOARD, { d: 0.21, wide: 0.19, vary: 10 }); g.box(2.0, 7.92, 7.4, 7.5, 0.25, shade(BOARD, -40)); g.verge([[-0.4, 4.3], [4.96, 11.27], [10.32, 4.3]], 0.34, "#5d6168", TILE, { step: 0.08 });
  window(g, 1.98, 2.58, 1.62, 2.26, 3, [1.52, 1.93], [2.8, 3.16]); window(g, 4.25, 4.85, 1.62, 2.26, 3, [3.98, 4.2], [5.18, 5.5]); window(g, 7.72, 8.46, 1.62, 2.26, 4, [6.95, 7.66], [8.7, 9.1]);
  // The wing behind, brick as well, and the end toward the castle gate
  add([[7.72, 9.7], [11.88, 9.75], [13.4, 9.98], [11.94, 19.16], [6.32, 18.24]], 0, 4.4, BRICK); const ORANGE = "#b8694c";
  b.facet([[11.6, 7.0, 8.55], [9.4, 18.75, 8.55], [6.1, 18.2, 4.3], [7.8, 7.2, 4.3]], 4.2, BRICK, TILE); b.facet([[9.4, 18.75, 8.55], [11.6, 7.0, 8.55], [13.6, 9.98, 4.35], [12.15, 19.2, 4.35]], 4.2, BRICK, ORANGE);
  const e = wall([12.83, 0], [11.88, 9.75]); e.timber({ posts: [[0.12, 0.5, 4.5], [3.2, 0.5, 4.5], [6.4, 0.5, 4.5], [9.6, 0.5, 4.5]], rails: [[4.5, 0, 9.8], [2.4, 0, 9.8]] }, BEAM); e.boards(0.2, 9.5, 4.62, (u) => min(4.7 + u * 1.302, 4.7 + (9.8 - u) * 1.302) - 0.1, BOARD, { d: 0.24, wide: 0.45 }); e.verge([[-0.4, 4.3], [4.92, 11.25], [10.2, 4.3]], 0.2, "#5d6168", TILE, { step: 0.09 });
  const k = wall([11.94, 19.16], [6.32, 18.24]); for (const u of [1.7, 4.0]) k.win(u, 0.95, 1.5, 2.7); const m = wall([13.4, 9.98], [11.94, 19.16]); for (const u of [2, 4.6, 7.2]) m.win(u, 0.95, 1.5, 2.7); const n = wall([6.32, 18.24], [7.72, 9.7]); for (const u of [2, 5]) n.win(u, 0.95, 1.5, 2.7);
  return {
    id: "w751516088", name: "Burgmannenhof, Scheune", shapeSources: sources(751516088, "Stromberg - Scheune des Burgmannenhofes.jpg"),
    notes: `${HEIGHTS} The front and the gable to the lane follow the photo, timber by timber. The wing behind has the shape of the state's model and plain estimated walls.`, sections: onHill(b.out, 149.69),
  };
}

/** The parsonage on the Burgplatz: red brick with white joints, cream stone around every window, and a roof with half hips that bends at its feet. */
export function pastorat() {
  const b = house(445035.623, 5739133.644, 74.70), { add, block, chimney, gutter, wall } = b, BRICK = "#a24d47", JOINT = "#c99c92", CREAM = "#e6d8b4", TILE = "#ad5a42", L = 18.51, D = 10.52, EDGE = "#efe9da";
  add([[0, 0], [L, 0], [18.53, 10.48], [0, 10.55]], 0, 8.4, BRICK);
  const front = [[-0.45, 8.36], [0.75, 9.32], [5.27, 15.04]], back = front.map(([y, z]) => [10.52 - y, z]), r = b.bent({ along: "x", left: front, right: back, v0: -0.02, v1: 18.55, hip0: { z: 12.1, v: 2.7 }, hip1: { z: 11.9, v: 15.7 }, wall: BRICK, tile: TILE });
  gutter(-0.35, L + 0.35, -0.46, 8.42, "#85898c"); gutter(-0.35, L + 0.35, 11.03, 8.42, "#85898c"); block(14.2, 15.3, 4.95, 5.6, 14, 16.2, "#a8674f"); block(14.12, 15.38, 4.87, 5.68, 16.2, 16.32, "#8d8a86"); for (const [x, y] of [[11.4, 4], [12, 4], [12.45, 4], [5, 2.3], [5.25, 2.3]]) add(b.ring(x, y, 0.09, 6), r.overLeft(y) - 0.1, r.overLeft(y) + 0.35, "#9a5442");
  /** A window in its cream surround, with small panes. */
  const window = (w, u, wide, z0, z1, more = {}) => { w.box(u - wide / 2 - 0.27, u + wide / 2 + 0.27, z0 - 0.22, z1 + 0.24, 0.045, CREAM); w.box(u - wide / 2, u + wide / 2, z0, z1, 0.055, shade(CREAM, -40)); w.sash(u, wide - 0.08, z0 + 0.02, z1 - 0.03, { rows: 3, tops: 2, over: 0.3, d: 0.065, ...more }); w.box(u - wide / 2 - 0.3, u + wide / 2 + 0.3, z0 - 0.1, z0 - 0.02, 0.1, shade(CREAM, 8)); };
  const pilaster = (w, u0, u1) => { w.box(u0, u1, 0, 7.8, 0.06, CREAM); for (let z = 0.95; z < 7.6; z += 0.52) w.box(u0, u1, z, z + 0.03, 0.068, shade(CREAM, -45)); };
  const f = wall([0, 0], [L, 0]), g = wall([18.53, 10.48], [0, 10.55]), l = wall([0, 10.55], [0, 0]), e = wall([L, 0], [18.53, 10.48]);
  for (const w of [f, g, l, e]) { w.rows(0, w.long, 0.6, 7.6, w === f || w === l ? 0.25 : 0.5, JOINT, { high: 0.026 }); w.box(0, w.long, 0, 0.52, 0.07, shade(CREAM, -14)); w.box(0, w.long, 7.72, 8.02, 0.07, CREAM); w.box(-0.08, w.long + 0.08, 8.02, 8.22, 0.17, CREAM); w.box(-0.2, w.long + 0.2, 8.22, 8.4, 0.3, shade(CREAM, 8)); w.box(-0.05, w.long + 0.05, 7.98, 8.04, 0.12, shade(CREAM, -40)); }
  for (const [u0, u1] of [[0, 0.52], [7.05, 7.55], [L - 7.55, L - 7.05], [L - 0.52, L]]) { pilaster(f, u0, u1); g.box(u0, u1, 0, 7.8, 0.06, CREAM); } for (const w of [l, e]) for (const [u0, u1] of [[0, 0.4], [D - 0.4, D]]) w === l ? pilaster(w, u0, u1) : w.box(u0, u1, 0, 7.8, 0.06, CREAM);
  for (const u of [1.55, 3.65, 5.9, 8.3, 10.4, 12.75, 15.0, 17.0]) { window(f, u, 1.06, 5.42, 7.48); if (u !== 12.75) window(f, u, 1.06, 1.42, 3.72); }
  // The door under a pane of glass, with two steps
  f.box(12.0, 13.5, 0.5, 4.0, 0.045, CREAM); f.door(12.75, 1.05, 0.5, 3.72, "#c9d0cd", { over: 0.75, leaves: 2, d: 0.06, pane: "#59666b", panel: "#b4bdb9" }); f.box(11.75, 13.75, 0, 0.5, 0.75, "#aaa59b"); f.box(11.55, 13.95, 0, 0.32, 1.1, "#a09b91"); f.box(14.0, 14.24, 2.75, 3.2, 0.42, "#2c2e2f", { back: 0.2 }); f.box(14.08, 14.16, 2.6, 2.78, 0.35, "#2c2e2f"); f.pipe(-0.04, 0.2, 8.2, "#eceae4"); f.pipe(L + 0.04, 0.2, 8.2, "#eceae4");
  for (const u of [1.5, 3.5, 5.75, 8.1, 10.4, 12.75, 15, 17]) { window(g, u, 1.06, 5.42, 7.48, { cols: 2, rows: 1, tops: 1 }); window(g, u, 1.06, 1.42, 3.72, { cols: 2, rows: 1, tops: 1 }); }
  // The two ends, with three small windows in the gable under the hip
  for (const w of [l, e]) {
    for (let z = 8.7; z < 12; z += w === l ? 0.25 : 0.5) { const half = (z < 9.32 ? 4.52 + (9.32 - z) * 1.25 : (15.04 - z) / 1.2655) - 0.15; w.box(5.26 - half, 5.26 + half, z, z + 0.026, 0.02, JOINT); }
    for (const u of [3.62, 6.9]) { window(w, u, 1.02, 5.42, 7.48, { cols: w === l ? 4 : 2, rows: w === l ? 3 : 1, tops: w === l ? 2 : 1 }); window(w, u, 1.02, 1.42, 3.72, { cols: w === l ? 4 : 2, rows: w === l ? 3 : 1, tops: w === l ? 2 : 1 }); } for (const u of [2.7, 5.26, 7.82]) window(w, u, 0.86, 9.52, 10.7, { over: 0, rows: 4 });
    const zh = w === l ? 12.1 : 11.9, uh = (z) => 5.26 - (15.04 - z) / 1.2655; w.box(uh(zh) - 0.1, 2 * 5.26 - uh(zh) + 0.1, zh - 0.32, zh - 0.05, 0.12, CREAM); w.box(uh(zh) - 0.15, 2 * 5.26 - uh(zh) + 0.15, zh - 0.1, zh + 0.06, 0.32, TILE);
    w.verge([[-0.45, 8.36], [0.75, 9.32], [uh(zh), zh]], 0.24, EDGE, TILE, { step: w === l ? 0.12 : 0.3, thick: 0.3 }); w.verge([[2 * 5.26 - uh(zh), zh], [9.77, 9.32], [10.97, 8.36]], 0.24, EDGE, TILE, { step: w === l ? 0.12 : 0.3, thick: 0.3 });
  }
  return {
    id: "w751516095", name: "Pastorat Stromberg", shapeSources: sources(751516095, "Stromberg - Pastorat.jpg"),
    notes: `${HEIGHTS} The front and the end to the left follow the photo. A tree hides the right part of the front, which is drawn like the left. The back and the other end are estimated.`, sections: onHill(b.out, 148.38),
  };
}

/** The Mallinckrodthaus: a tall hall of natural stone with red and white shutters, between two lower wings. */
export function mallinckrodthaus() {
  const b = house(445017.273, 5739089.553, 83.42), { add, block, plane, dormer, gutter, pane, wall } = b, STONE = "#cbc3b1", STONES = ["#cfc7b5", "#c9c0ad", "#d5cdbc", "#c4b9a3", "#cdc1a6", "#d1c9ba"], PLASTER = "#d3cec3", RUBBLE = "#8f8778", TILE = "#b4553a", WEATHERED = "#a3513c", CUT = "#d9d2c2", RED = "#a92a30", BROWN = "#4b3531", PANE = "#262d30", GUTTER = "#54524f";
  // Left wing, hall and right wing
  add([[0, 0], [10.8, 0], [10.85, 11.0], [0.42, 11.12]], 0, 6.75, PLASTER); add([[10.8, 0], [24.8, 0], [24.86, 10.69], [10.85, 11.0]], 0, 9.95, STONE); add([[24.8, 0], [35.49, 0], [36.75, 6.9], [24.8, 6.9]], 0, 6.2, STONE); add([[24.8, 6.5], [36.68, 6.5], [36.8, 7.17], [24.8, 9.6]], 0, 5.45, STONE);
  const low = b.bent({ along: "x", left: [[-0.35, 6.33], [5.65, 13.28]], right: [[11.6, 6.33], [5.65, 13.28]], v0: -0.05, v1: 10.95, wall: PLASTER, tile: WEATHERED }), high = b.bent({ along: "x", left: [[-0.35, 9.42], [5.5, 18.39]], right: [[11.3, 9.42], [5.5, 18.39]], v0: 10.72, v1: 24.93, wall: RUBBLE, tile: TILE });
  const R = 1.04, right = (y) => 6.25 + (y + 0.35) * R; plane([[24.85, -0.35], [35.75, -0.35], [36.5, 4.3], [24.85, 4.3]], 6.18, ([, y]) => right(y), STONE, WEATHERED); plane([[24.85, 4.3], [36.5, 4.3], [37.05, 7.14], [24.85, 9.6]], 5.3, ([, y]) => right(8.6 - y), STONE, WEATHERED);
  for (const [x0, x1, y, z] of [[-0.1, 10.7, -0.42, 6.32], [10.6, 25.05, -0.42, 9.42], [25.0, 35.85, -0.42, 6.24]]) gutter(x0, x1, y, z, GUTTER);
  for (const [x0, x1, z] of [[10.82, 11.62, 20.1], [23.95, 24.75, 19.9]]) { block(x0, x1, 5.05, 6.0, 17, z, "#96604c"); block(x0 - 0.05, x1 + 0.05, 5.0, 6.05, z - 0.5, z - 0.38, "#7f5140"); block(x0 - 0.05, x1 + 0.05, 5.0, 6.05, z, z + 0.1, "#6d5a50"); }
  pane(1.4, 2.2, 1.05, 1.75, ([, y]) => low.overLeft(y)); pane(7.75, 9.0, 1.05, 1.75, ([, y]) => low.overLeft(y));
  const f = wall([0, 0], [35.49, 0]);
  f.stones(10.82, 24.78, 1.9, 9.2, STONES, { high: 0.4, long: 1.25, d: 0.03 }); f.stones(24.85, 35.45, 1.9, 6.1, STONES, { high: 0.46, long: 1.5, d: 0.03 }); f.stones(0.05, 10.75, 1.9, 6.1, ["#d5d0c5", "#d0cbc0", "#d9d4ca"], { high: 0.85, long: 3, d: 0.02 }); f.box(10.8, 24.8, 9.1, 9.4, 0.08, shade(STONE, -14)); f.pipe(24.86, 2, 9.2, "#7d8185");
  /** Dark leaded glass, in a frame of cut stone. */
  const leaded = (u0, u1, z0, z1, { edge = 0.14, cols = 4, rows = 5, color = CUT } = {}) => { if (edge) f.box(u0 - edge, u1 + edge, z0 - edge, z1 + edge, 0.075, color); f.box(u0, u1, z0, z1, 0.09, PANE, { windows: "glass" }); for (let i = 1; i < cols; i++) f.box(u0 + ((u1 - u0) * i) / cols - 0.012, u0 + ((u1 - u0) * i) / cols + 0.012, z0, z1, 0.1, "#23282b"); for (let i = 1; i < rows; i++) f.box(u0, u1, z0 + ((z1 - z0) * i) / rows - 0.012, z0 + ((z1 - z0) * i) / rows + 0.012, 0.1, "#23282b"); };
  /** A shutter in red and white: an hourglass of red. */
  const shutter = (u0, u1, z0, z1) => { const m = (u0 + u1) / 2, c = (z0 + z1) / 2, d = 0.13; f.box(u0, u1, c, z1, d, RED); f.box(u0, u1, z0, c, d, "#eceae4"); for (const [a, e, zl, zr] of [[u0, m, z1, c], [m, u1, c, z1]]) f.lean(a, e, c, zl, zr, d + 0.014, "#eceae4"); for (const [a, e, zl, zr] of [[u0, m, z0, c], [m, u1, c, z0]]) f.lean(a, e, z0, zl, zr, d + 0.014, RED); };
  for (const [u0, u1, s0, s1] of [[12.45, 13.2, 11.2, 12.05], [16.85, 17.6, 15.95, 16.75], [19.35, 20.05, 20.15, 20.95], [22.0, 22.65, 22.75, 23.55]]) { leaded(u0, u1, 7.5, 8.52, { edge: 0.12 }); shutter(s0, s1, 7.42, 8.6); }
  for (const [u0, u1] of [[12.3, 13.36], [21.45, 22.5]]) {
    const m = (u0 + u1) / 2, k = 0.07; f.box(u0 - 0.17, u1 + 0.17, 2.72, 5.45, 0.07, CUT); for (const [a, c] of [[u0, m - k], [m + k, u1]]) { leaded(a, c, 4.32, 5.28, { edge: 0, cols: 3, rows: 5 }); leaded(a, c, 2.88, 4.18, { edge: 0, cols: 3, rows: 6 }); }
    f.dentils(u0 - 0.25, u1 + 0.25, 5.47, 5.85, shade(CUT, -8), { step: 0.2, w: 0.17, d: 0.07 }); shutter(u0 - 0.6, u0 - 0.06, 2.8, 4.25); shutter(u1 + 0.06, u1 + 0.6, 2.8, 4.25);
  }
  // The round-topped door behind its railing
  for (let i = 0; i < 9; i++) { const a = (Math.PI * (i + 0.5)) / 9; f.bar(18.8 - 0.5 * Math.cos(a), 4.35 + 0.5 * Math.sin(a), 18.8 - 0.78 * Math.cos(a), 4.35 + 0.78 * Math.sin(a), 0.2, 0.08, i % 2 ? CUT : shade(CUT, -16), { step: 0.5 }); }
  f.arch(18.8, 1.02, 0, 4.35, 4.86, 0.085, "#2d2a28"); f.box(18.36, 19.24, 2.35, 4.3, 0.1, "#a98545"); for (let i = 1; i < 6; i++) f.box(18.36 + i * 0.147 - 0.01, 18.36 + i * 0.147 + 0.01, 2.35, 4.3, 0.11, "#8c6c36");
  const rail = wall([15.4, -1.25], [20.7, -1.25]), side = wall([15.4, 0], [15.4, -1.25]); for (const w of [rail, side]) { w.box(0, w.long, 3.12, 3.17, 0.03, "#8a8d8c", { back: -0.03 }); w.box(0, w.long, 2.42, 2.46, 0.03, "#8a8d8c", { back: -0.03 }); for (let u = 0.02; u < w.long; u += 0.42) w.box(u, u + 0.04, 2.0, 3.14, 0.03, "#8a8d8c", { back: -0.03 }); } f.box(15.4, 20.7, 0, 2.3, 1.2, "#aaa498");
  // Left wing: small square windows, a small door and the great arch
  for (const u of [1.95, 4.6]) leaded(u - 0.43, u + 0.43, 4.3, 5.12, { edge: 0.05, cols: 3, rows: 4, color: shade(PLASTER, -20) }); f.arch(3.3, 1.16, 0, 3.75, 4.32, 0.07, "#2b2523"); f.box(3.0, 3.6, 2.05, 3.6, 0.082, "#3a302c"); f.box(4.05, 4.2, 3.65, 4.05, 0.24, "#585b5a");
  f.arch(8.45, 3.5, 0, 3.8, 5.52, 0.06, shade(PLASTER, 10), { n: 14 }); f.arch(8.45, 3.24, 0, 3.8, 5.38, 0.075, "#31302f", { n: 14 }); f.box(6.9, 10.0, 4.1, 4.2, 0.12, BROWN); f.box(6.9, 10.0, 2.3, 2.62, 0.12, BROWN); for (const u of [6.92, 7.8, 8.42, 9.08, 9.86]) f.box(u, u + 0.12, 2.3, 4.2, 0.12, BROWN); for (const [a, c] of [[7.05, 7.8], [7.93, 8.42], [8.55, 9.08], [9.21, 9.86]]) f.box(a, c, 2.62, 4.1, 0.1, "#48534f", { windows: "glass" });
  // Right wing: a row of small windows and a door in a frame of cut stone
  for (const u of [26.45, 28.35, 32.4, 34.3]) leaded(u - 0.4, u + 0.4, 4.6, 5.35, { cols: 3, rows: 4 }); f.box(29.68, 31.08, 0, 4.6, 0.07, CUT); f.box(29.95, 30.82, 0, 4.42, 0.09, "#40332e"); for (let z = 2.6; z < 4.3; z += 0.28) f.box(29.97, 30.8, z, z + 0.03, 0.1, "#2d2422"); leaded(29.93, 30.84, 4.68, 5.36, { edge: 0.12 }); f.box(29.1, 29.24, 4.35, 4.75, 0.22, "#c8c9c6"); for (const u of [29.4, 31.6]) { f.box(u - 0.3, u + 0.3, 0, 2.58, 0.75, "#7f868c", { back: 0.25 }); f.box(u - 0.33, u + 0.33, 2.58, 2.95, 0.8, "#6b6a3c", { back: 0.2 }); for (const v of [-0.2, 0, 0.2]) f.box(u + v - 0.07, u + v + 0.07, 2.85, 3.02, 0.84, "#b3353b", { back: 0.2 }); }
  // Dormers of dark boards, each with a white gable edge
  for (const [m, w, foot, eaves, top, at, glazed] of [[5.65, 1.36, 6.6, 9.1, 10.3, low.left, true], [17.1, 1.26, 9.8, 11.5, 12.85, high.left], [30.35, 1.3, 6.5, 8.35, 9.7, (z) => (z - 6.25) / R - 0.35]]) {
    const d = dormer({ at, x0: m - w / 2, x1: m + w / 2, y: 0.02, foot, eaves, top, wall: BROWN, tile: glazed ? WEATHERED : TILE, out: 0.02, over: 0.2, edge: BROWN }); d.verge([[-0.24, eaves - 0.12], [w / 2, top], [w + 0.24, eaves - 0.12]], 0.34, "#eeece7", TILE, { thick: 0.2, step: 0.08 });
    if (glazed) { d.box(0.3, w - 0.3, foot + 0.15, eaves - 0.25, 0.055, "#262322"); d.box(0.36, w - 0.36, foot + 0.4, eaves - 0.35, 0.07, "#333a3c", { windows: "glass" }); for (let u = 0.32; u < w - 0.3; u += 0.14) d.box(u, u + 0.036, foot + 0.2, foot + 1.35, 0.12, "#241f1e"); d.box(0.28, w - 0.28, foot + 1.33, foot + 1.4, 0.13, "#241f1e"); } else { d.box(0.14, w - 0.14, foot + 0.1, eaves - 0.05, 0.06, shade(BROWN, 10)); for (let u = 0.34; u < w - 0.2; u += 0.2) d.box(u, u + 0.025, foot + 0.1, eaves - 0.05, 0.07, shade(BROWN, -16)); }
  }
  // The free parts of the hall's gables are dark rubble, with slits
  for (const [p, q] of [[[10.85, 11.0], [10.72, 0]], [[24.93, 0], [24.93, 10.7]]]) { const w = wall(p, q); for (const [u, z] of [[4.2, 14.4], [6.4, 14.4], [5.5, 16.2]]) w.box(u - 0.12, u + 0.12, z, z + 0.7, 0.03, "#2f2c29"); for (let i = 0; i < 26; i++) { const u = 0.8 + chance(i, 4) * 9.2, z = 9.6 + chance(i, 9) * 8, room = 5.4 - (z - 9.9) / 1.535; if (Math.abs(u - 5.45) < room - 0.7) w.box(u - 0.3, u + 0.3, z, z + 0.25, 0.012 + 0.03 * chance(i, 2), shade(RUBBLE, Math.round((chance(i, 6) - 0.5) * 34))); } w.verge([[-0.35, 9.42], [w.long / 2, 18.39], [w.long + 0.35, 9.42]], 0.1, shade(TILE, -34), TILE, { thick: 0.2, step: 0.3 }); }
  // Plain sides and back
  const g = wall([24.86, 10.69], [0.42, 11.12]); for (const u of [2, 5.5, 9, 12.4]) { g.win(u, 0.8, 7.5, 8.5); g.win(u, 0.95, 3.4, 5); } for (const u of [16, 19, 22]) g.win(u, 0.85, 4.2, 5.1); const e = wall([35.49, 0], [36.8, 7.17]); for (const u of [2.2, 5]) e.win(u, 0.8, 4.4, 5.2); const l = wall([0.42, 11.12], [0, 0]); for (const u of [3, 7.8]) l.win(u, 0.85, 4.2, 5.1); l.win(5.4, 0.9, 8, 9.3); const back = wall([36.8, 7.17], [24.8, 9.6]); for (const u of [2, 5, 8]) back.win(u, 0.8, 4.2, 5.0); back.lean(0, 12.2, 5, 8.0, 5.45, 0.02, STONE); e.shape([[0, 6.2], [4.36, 10.95], [7.29, 7.95]], 5.25, 0.29, STONE);
  return {
    id: "w193031468", name: "Mallinckrodthaus", shapeSources: sources(193031468, "Stromberg - Mallinckrodthaus - 1.jpg", "Stromberg - Mallinckrodthaus - 2.jpg"),
    notes: `${HEIGHTS} The whole front follows two photos. The back and the outer ends are estimated.`, sections: onHill(b.out, 145.84),
  };
}

/** The Alte Vikarie: a white house with a timber-framed upper floor under a tall roof with half hips, and a long low wing beside it. */
export function alte_vikarie() {
  const b = house(444935.952, 5739498.745, 62.28), { add, block, gutter, wall } = b, PLASTER = "#efeeea", TILE = "#b95f45", BEAM = "#40362f", SAND = "#cdb684", BOARD = "#3b322d", EDGE = "#e4e4e0";
  add([[0, 0], [9.99, 0], [10.04, 13.4], [0.11, 13.46]], 0, 8.95, PLASTER); add([[10, 2.11], [20.94, 2.04], [20.99, 12.21], [10, 12.21]], 0, 6.4, PLASTER);
  const main = b.bent({ along: "x", left: [[-0.42, 8.55], [6.95, 17.35]], right: [[13.85, 8.75], [6.95, 17.35]], v0: -0.02, v1: 10.02, hip0: { z: 12.15, v: 2.2 }, hip1: { z: 12.15, v: 7.6 }, wall: "#e6e2dc", tile: TILE }), wing = b.bent({ along: "x", left: [[1.62, 5.95], [7.2, 13.4]], right: [[12.68, 5.95], [7.2, 13.4]], v0: 9, v1: 20.97, wall: BOARD, tile: TILE });
  block(12.3, 13.05, 6.35, 7.0, 12, 14.1, "#955c49"); block(12.22, 13.13, 6.27, 7.08, 13.95, 14.12, "#7f5142"); gutter(-0.2, 10.2, -0.46, 8.58, "#5a4c44"); gutter(10.1, 21.2, 1.58, 5.98, "#4d4744");
  const f = wall([0, 0], [9.99, 0]), s = wall([10.0, 0], [10.04, 13.4]);
  // Upper floor on its two beams, with the ends of the joists between them
  f.box(0, 0.9, 0, 1.6, 0.03, "#c9c5ba"); f.box(0, 2.6, 0, 1.45, 0.028, "#c9c5ba");
  f.timber({ posts: [[0.24, 5.35, 8.75, 0.34], [1.85, 5.62, 8.75, 0.2], [3.27, 5.62, 8.75, 0.2], [4.82, 5.62, 8.75, 0.2], [6.2, 5.62, 8.75, 0.2], [7.75, 5.62, 8.75, 0.2], [9.18, 5.62, 8.75, 0.19], [9.87, 5.3, 8.75, 0.24], ...[2.15, 3.5, 4.9, 6.3, 7.6].map((u) => [u, 5.32, 5.6, 0.18])], rails: [[5.62, 0.1, 9.99, 0.14], [5.31, 0.1, 9.99, 0.09], [6.63, 0.4, 9.99, 0.12], [7.7, 0.4, 1.8, 0.1], [7.7, 3.3, 4.75, 0.1], [7.7, 6.2, 7.7, 0.1], [7.64, 9.2, 9.8, 0.1], [8.66, 0, 9.99, 0.14]], braces: [[0.5, 7.7, 1.48, 5.7, 0.16], [7.6, 7.75, 6.6, 5.7, 0.17]] }, BEAM);
  for (const u of [2.58, 5.55, 8.5]) { f.box(u - 0.58, u + 0.58, 6.7, 8.62, 0.045, "#f6f5f1"); f.sash(u, 0.98, 6.76, 8.52, { cols: 2, rows: 3, over: 0.27, d: 0.055 }); }
  for (const u of [2.6, 5.57]) { f.box(u - 0.72, u + 0.72, 2.58, 4.38, 0.05, SAND); f.box(u - 0.8, u + 0.8, 2.44, 2.62, 0.1, SAND); f.box(u - 0.54, u + 0.54, 2.66, 4.22, 0.06, shade(SAND, -50)); f.sash(u, 1.04, 2.68, 4.2, { cols: 2, rows: 3, over: 0.27, d: 0.07 }); }
  // The door with its boards laid slantwise
  f.box(7.78, 9.24, 0, 4.84, 0.05, SAND); f.box(7.92, 9.1, 0, 4.7, 0.06, "#f6f5f1"); f.sash(8.53, 0.94, 3.66, 4.58, { cols: 2, rows: 3, over: 0, d: 0.072 }); f.box(8.05, 9.0, 1.5, 3.55, 0.08, "#f4f3ef"); for (let i = 0; i < 6; i++) for (const k of [-1, 1]) f.bar(8.525, 1.6 + i * 0.32, 8.525 + k * 0.44, 1.88 + i * 0.32, 0.025, 0.09, "#d9d7d0", { step: 0.15 }); f.triangle(8.4, 8.66, 3.05, 3.18, 0.1, "#3a4044"); f.lean(8.4, 8.53, 2.92, 3.06, 2.93, 0.1, "#3a4044"); f.lean(8.53, 8.66, 2.92, 2.93, 3.06, 0.1, "#3a4044"); f.box(9.28, 9.44, 3.4, 3.72, 0.2, "#5b5e60"); f.box(7.42, 7.6, 2.6, 2.78, 0.05, "#4a4d4f"); f.box(7.7, 9.3, 0, 1.5, 0.5, "#a9907f");
  // The side over the wing's roof
  s.timber({ posts: [[0.17, 5.35, 8.8, 0.26], [1.62, 5.4, 10.6, 0.19], [3.06, 7.8, 12.1, 0.17], [4.5, 9.7, 12.1, 0.17], [8.6, 10.2, 12.1, 0.17]], rails: [[5.4, 0, 2.3, 0.2], [6.42, 0, 2.2, 0.13], [7.45, 0, 3.0, 0.13], [8.62, 0, 4.1, 0.16], [9.83, 1.0, 5.2, 0.13], [10.97, 2.05, 6.0, 0.13]], braces: [[0.32, 7.6, 1.48, 5.5, 0.18]] }, BEAM); s.box(3.12, 3.85, 9.92, 10.8, 0.05, "#f6f5f1"); s.sash(3.45, 0.5, 10.0, 10.66, { cols: 1, rows: 2, over: 0, d: 0.06, pane: "#7a5148" });
  // Half hips and white edges on both ends
  const l = wall([0.11, 13.46], [0, 0]); for (const [w, u] of [[s, (y) => y], [l, (y) => l.long - y]]) { const y0 = main.left(12.15), y1 = main.right(12.15), a = [[-0.42, 8.55], [y0, 12.15]].map(([y, z]) => [u(y), z]), c = [[y1, 12.15], [13.85, 8.75]].map(([y, z]) => [u(y), z]); for (const e of [a, c]) w.verge(e[0][0] < e[1][0] ? e : e.reverse(), 0.28, EDGE, w === s ? EDGE : TILE, { step: w === s ? 0.12 : 0.24 }); w.box(min(u(y0), u(y1)) - 0.12, max(u(y0), u(y1)) + 0.12, 12.02, 12.2, 0.34, shade(TILE, -14)); }
  l.timber({ posts: [0.17, 2.4, 4.8, 7.2, 9.6, 11.9, 13.3].map((u) => [u, 5.4, 8.7]), rails: [[5.4, 0, 13.4, 0.2], [6.6, 0, 13.4], [8.7, 0, 13.4]] }, BEAM); for (const u of [3.6, 8.4]) { l.sash(u, 0.95, 6.8, 8.3, { cols: 2, d: 0.05 }); l.sash(u, 0.95, 2.8, 4.2, { cols: 2, d: 0.05 }); }
  // The long side of the wing
  const g = wall([10.02, 2.08], [20.94, 2.04]);
  g.timber({ posts: [[0.05, 1.5, 4.95, 0.1], [1.5, 1.5, 6.05, 0.24], [3.05, 1.5, 6.05, 0.2], [4.63, 1.5, 6.05, 0.25], [6.7, 1.5, 6.05, 0.24], [8.76, 1.5, 6.05, 0.25], [10.78, 1.5, 6.05, 0.22]], rails: [[4.95, 0, 10.9, 0.13], [3.9, 1.5, 3.05, 0.12], [3.87, 4.63, 6.7, 0.12], [3.82, 6.7, 10.8, 0.12], [2.75, 0, 10.9, 0.13], [6.0, 0, 10.9, 0.1]], braces: [[4.8, 4.8, 6.25, 1.65, 0.2], [10.65, 4.75, 9.5, 1.9, 0.2]] }, BEAM); for (const u of [1.5, 3.05, 4.63, 6.7, 8.76]) g.bracket(u, 6.0, BEAM, { w: 0.24, high: 0.35, out: 0.34 });
  for (const [u, w] of [[0.8, 1.1], [3.85, 1.16]]) { g.box(u - w / 2 - 0.06, u + w / 2 + 0.06, 2.83, 4.88, 0.045, "#f6f5f1"); g.sash(u, w - 0.2, 2.93, 4.78, { cols: 2, rows: 3, over: 0.3, d: 0.055 }); } for (const [u, z0, z1] of [[6.28, 5.03, 5.95], [6.28, 2.84, 3.74], [8.3, 2.8, 3.7]]) { g.box(u - 0.34, u + 0.34, z0, z1, 0.045, "#f6f5f1"); g.sash(u, 0.48, z0 + 0.1, z1 - 0.1, { cols: 1, rows: 2, over: 0, d: 0.055 }); } g.pipe(10.95, 1.8, 5.9, "#4a4644");
  // The gable of the wing: dark boards over the timber
  const e = wall([20.94, 2.04], [20.99, 12.21]), up = (u) => min(5.95 + (u + 0.42) * 1.335, 5.95 + (10.64 - u) * 1.335) - 0.08; e.boards(-0.3, 10.5, 5.68, up, BOARD, { d: 0.12, wide: 0.42, vary: 8 }); e.box(-0.3, 10.45, 5.62, 5.72, 0.16, shade(BOARD, -12)); e.verge([[-0.42, 5.95], [5.13, 13.42], [10.64, 5.95]], 0.32, EDGE, EDGE, { step: 0.12 });
  e.timber({ posts: [[0.12, 1.5, 5.7, 0.22], [1.55, 1.5, 5.7], [3.0, 1.5, 5.7, 0.24], [4.75, 1.5, 5.7], [6.45, 1.5, 5.7], [7.08, 1.5, 5.7, 0.2], [8.58, 1.5, 5.7, 0.2], [10.02, 1.5, 5.7, 0.2]], rails: [[4.36, 0, 10.17, 0.14], [3.57, 0, 10.17, 0.13], [2.2, 0, 4.75, 0.14], [2.2, 6.45, 10.17, 0.14], [1.6, 0, 10.17, 0.16]], braces: [[2.35, 3.4, 1.85, 2.3, 0.17]] }, BEAM);
  for (const [u, z0, z1] of [[9.3, 4.48, 5.6], [7.85, 4.48, 5.6], [9.3, 2.3, 3.48], [7.85, 2.3, 3.48], [0.85, 4.48, 5.6], [2.25, 4.48, 5.6]]) { e.box(u - 0.57, u + 0.57, z0, z1, 0.045, "#f6f5f1"); e.sash(u, 0.92, z0 + 0.06, z1 - 0.08, { cols: 2, rows: 3, over: 0, d: 0.055 }); } e.box(4.84, 6.36, 0, 3.45, 0.05, "#3a322d"); for (const [a, c] of [[4.95, 5.55], [5.65, 6.25]]) e.shop(a, c, 1.75, 3.35, { n: 2, frame: "#3a322d", pane: "#6f7f86", d: 0.06, t: 0.05 });
  const h = wall([10.04, 13.4], [0.11, 13.46]); for (const u of [2, 5, 8]) { h.sash(u, 1, 6.8, 8.3, { cols: 2 }); h.sash(u, 1, 2.8, 4.3, { cols: 2 }); } const k = wall([20.99, 12.21], [10.04, 12.21]); k.timber({ posts: [0.15, 2.3, 4.5, 6.7, 8.8, 10.8].map((u) => [u, 1.5, 5.9]), rails: [[2.75, 0, 10.9], [4.5, 0, 10.9]] }, BEAM); for (const u of [1.2, 3.4, 7.75]) k.sash(u, 1, 2.9, 4.4, { cols: 2 });
  return {
    id: "w550802289", name: "Alte Vikarie", shapeSources: sources(550802289, "Stromberg - Alte Vikarie - 1.jpg", "Stromberg - Alte Vikarie - 2.jpg"),
    notes: `${HEIGHTS} The front, the gable of the wing and the side between them follow two photos. A tree hides the left part of that gable, so its timber there is estimated, and so are the back and the left end.`, sections: onHill(b.out, 136.27),
  };
}

/** Burgstraße 1: a brown brick gable, and a flat shop from the sixties before it whose white canopy runs round the corner. Its glass cases stand round a deep porch. */
export function burgstrasse_1() {
  const b = house(445091.163, 5739251.496, -101.04), { add, block, facet, gutter, pane, wall } = b, BRICK = "#5b4a45", JOINT = "#6a5a53", TILE = "#8d5c4c", PALE = "#cfc8b8", FASCIA = "#efeeea", DARK = "#2f2826", SILL = "#8d8a86", METAL = "#a9a59d", GLASS = "#66737a", RED = "#8a5343";
  // The house, its lower left side under the long roof, the wing behind it and the flat end of that wing
  add([[10.1, 0], [19.45, 0], [18.72, 10.18], [10.1, 10.05]], 0, 6.25, BRICK); add([[10.1, 0], [14.4, 0], [14.4, 2], [10.1, 2]], 0, 6.95, BRICK); add([[7.6, 1.85], [10.2, 1.85], [10.2, 10.05], [7.74, 10.05]], 0, 4.1, BRICK); add([[12.55, 10.05], [18.9, 10.2], [17.95, 21.6], [11.36, 21.6]], 0, 4.6, "#6b5750"); add([[11.32, 21.6], [18.05, 21.6], [17.86, 23.49], [12.14, 22.88]], 0, 3.1, "#6b5750", { roofColor: "#77797a" });
  const T = 14.4, right = [[19.62, 6.15], [T, 11.94]]; b.bent({ left: [[9.95, 6.92], [T, 11.94]], right, v0: -0.16, v1: 2.0, wall: BRICK, tile: TILE, baseLeft: 6.6 }); const r = b.bent({ left: [[7.35, 4.02], [T, 11.94]], right, v0: 1.83, v1: 10.3, wall: BRICK, tile: TILE });
  facet([[11.9, 9.9, 4.62], [15.75, 9.9, 8.04], [14.65, 21.75, 8.04], [10.95, 21.75, 4.62]], 4.4, "#6b5750", TILE); facet([[19.3, 9.9, 4.62], [18.2, 21.75, 4.62], [14.65, 21.75, 8.04], [15.75, 9.9, 8.04]], 4.4, "#6b5750", TILE);
  pane(10.05, 11.0, 2.35, 3.7, ([x]) => r.overLeft(x)); pane(10.3, 10.95, 6.7, 7.5, ([x]) => r.overLeft(x)); pane(12.55, 12.95, 6.6, 7.1, ([x]) => r.overLeft(x)); block(13.95, 14.85, 8.05, 9.15, 11, 12.4, "#4a4a4d"); block(13.8, 15.0, 7.9, 9.3, 12.48, 12.56, "#3a3b3d"); block(14.05, 14.75, 8.15, 9.05, 12.38, 12.5, "#2c2d2e"); add(b.ring(10.9, 9.2, 0.08, 6), 8.0, 8.55, "#8f9294"); gutter(9.9, 9.96, 0, 6.9, SILL);
  for (let y = 0; y < 1.85; y += 0.62) block(9.86, 9.98, y, y + 0.63, 6.8, 6.92, SILL);
  const f = wall([0, 0], [19.45, 0]);
  f.rows(11.05, 19.45, 0.3, 6.3, 0.25, JOINT, { high: 0.022 }); f.rows(10.1, 11.05, 4.1, 6.3, 0.25, JOINT, { high: 0.022 }); for (let z = 6.75; z < 11.6; z += 0.25) f.box(T - (11.8 - z) / 1.128, T + (11.8 - z) / 1.109, z, z + 0.022, 0.172, JOINT); f.box(10.1, 19.5, 6.28, 6.52, 0.2, shade(BRICK, -16)); f.box(10.05, 19.55, 6.52, 6.58, 0.24, shade(BRICK, 14));
  f.verge([[9.95, 6.92], [T, 11.94], [19.62, 6.15]], 0.24, "#a19c95", TILE, { thick: 0.12, step: 0.12 });
  /** A white window over a grey sill; `shut` is how far its shutter is down. */
  const window = (u, w, z0, z1, shut = 0, d = 0) => { f.win(u, w, z0, z1, { cols: 1, frame: FRAME, pane: GLASS, d: d + 0.02, t: 0.08 }); if (shut) { const z = z1 - (z1 - z0) * shut; f.box(u - w / 2 + 0.03, u + w / 2 - 0.03, z, z1 - 0.03, d + 0.05, "#f1f1ee"); for (let y = z + 0.12; y < z1 - 0.05; y += 0.2) f.box(u - w / 2 + 0.03, u + w / 2 - 0.03, y, y + 0.025, d + 0.06, "#c9c9c5"); } f.box(u - w / 2 - 0.1, u + w / 2 + 0.1, z0 - 0.09, z0, d + 0.11, SILL); };
  for (const [u, w, s] of [[11.6, 1.18, 0.97], [13.15, 1.18, 0.97], [15.0, 0.85, 0], [17.0, 0.95, 0.5], [18.4, 0.95, 0.5]]) window(u, w, 4.68, 6.2, s); for (const u of [14.0, 15.15]) window(u, 0.95, 7.52, 8.95, 0, 0.16); window(14.55, 0.6, 10.1, 11.0, 0, 0.16); for (const u of [17.05, 18.5]) window(u, 0.9, 1.6, 3.12);
  // The porch of the front door, and the pale window beside the shop
  f.box(12.05, 13.35, 1.33, 3.36, 0.02, METAL); f.box(12.13, 13.27, 1.42, 2.92, 0.035, "#b9c0c3", { windows: "glass" }); f.box(12.13, 13.27, 2.92, 3.28, 0.04, "#e4e2dc"); f.box(14.62, 15.98, 0, 3.2, 0.04, "#a79f92"); f.door(15.3, 1.06, 0.78, 3.08, "#8d8069", { over: 0.4, d: 0.05, pane: "#59605f" }); f.box(14.5, 16.1, 3.2, 3.32, 0.55, "#55504c"); f.box(14.68, 15.92, 0, 0.78, 0.35, "#b3ab9c");
  // The balcony on the flat roof
  const s = wall([10.1, 1.85], [10.1, 0]); s.rows(0, 1.85, 4.1, 6.6, 0.25, JOINT, { high: 0.022 }); s.box(0.32, 1.32, 4.1, 6.2, 0.03, "#d9d6cf"); s.box(0.38, 1.26, 4.1, 6.12, 0.045, "#8a8886"); for (let z = 4.3; z < 6.1; z += 0.16) s.box(0.38, 1.26, z, z + 0.025, 0.055, "#6f6d6b"); for (const w of [wall([8.95, 0.08], [10.1, 0.08]), wall([8.95, 1.85], [8.95, 0.08])]) { w.box(0, w.long, 4.98, 5.03, 0.03, "#7f8285", { back: -0.02 }); w.box(0, w.long, 4.2, 4.24, 0.03, "#7f8285", { back: -0.02 }); for (let u = 0.02; u < w.long; u += 0.16) w.box(u, u + 0.025, 4.1, 5.0, 0.025, "#7f8285", { back: 0 }); }
  // The shop: a flat box with a porch cut out of its corner, a pier of red brick and a floor of flagstones
  const CAP = { roofColor: "#8b8a86" }; add([[3.48, 0], [10.1, 0], [10.1, 1.85], [7.74, 1.85], [7.74, 10.05], [4.54, 7.18], [0.55, 4.96], [0.5, 3.6], [2.75, 1.55]], 0, 3.6, DARK, CAP); add([[-2.46, 3.4], [-2.25, 2.7], [0.55, 3.6], [0.56, 4.96], [-1.6, 3.76]], 0, 3.6, DARK, CAP); add([[-2.47, 3.42], [-1.55, 3.93], [-1.88, 4.52], [-2.8, 4.0]], 0, 3.6, RED, CAP);
  add([[-3.4, 3.5], [-1.26, -1.18], [12.9, -1.1], [12.9, 0], [10.1, 0], [10.1, 1.85], [7.74, 1.85], [7.74, 10.05], [4.54, 7.18]], 3.58, 4.02, FASCIA, { roofColor: "#a3a29d" }); add([[-3.45, 3.55], [-1.29, -1.23], [12.95, -1.15], [12.95, 0], [10.1, 0], [10.1, 0.05], [-0.6, 0], [-2.6, 3.9]], 4.02, 4.1, "#8f8c87", { roofColor: "#a3a29d" });
  add([[-2.1, 2.79], [-0.29, -0.28], [3.47, -0.05], [2.8, 1.6], [0.5, 3.7]], 0, 0.32, "#c9bfa5", { roofColor: "#b8a883" });
  /** One side of the shop: a foot of pale brick, large panes, and a white blind over them. */
  const side = (p, q, n, { z0 = 0, foot = 0.95 } = {}) => { const w = wall(p, q), L = w.long; if (foot > z0 + 0.3) { w.box(0, L, z0, foot, 0.03, PALE); w.rows(0, L, z0, foot, 0.13, shade(PALE, -22), { d: 0.038, high: 0.018 }); } w.box(-0.03, L + 0.03, foot, foot + 0.06, 0.08, METAL); w.box(0, L, foot + 0.06, 3.08, 0.03, "#6e7b80", { windows: "glass" }); w.box(0, L, 2.74, 3.06, 0.045, "#eeece6"); w.box(-0.03, L + 0.03, 3.06, 3.14, 0.09, METAL); for (let i = 0; i <= n; i++) w.box((L * i) / n - 0.03, (L * i) / n + 0.03, foot, 3.1, 0.06, METAL); return w; };
  side([3.48, 0], [11.02, 0], 1); f.box(8.1, 8.16, 1, 3.1, 0.06, METAL); side([2.8, 1.5], [3.48, 0], 1); side([-2.46, 3.4], [-2.25, 2.7], 1); side([-2.25, 2.7], [0.55, 3.6], 1);
  const back = wall([0.55, 3.55], [2.75, 1.55]); back.box(0, back.long, 0.3, 3.2, 0.02, PALE); back.rows(0, back.long, 0.3, 3.2, 0.13, shade(PALE, -22), { d: 0.028, high: 0.018 }); back.box(0.5, 2.2, 0.3, 0.6, 0.35, "#c9bfa5"); back.box(0.62, 1.8, 0.6, 3.12, 0.04, FRAME); back.box(0.74, 1.68, 0.78, 2.62, 0.055, "#77858a", { windows: "glass" }); back.box(0.74, 1.68, 2.74, 3.02, 0.055, "#77858a", { windows: "glass" });
  // The glass case on its one foot
  const CASE = [[-1.18, 0.99], [-0.33, -0.26], [1.36, -0.16], [1.55, 0.75], [0.1, 1.6]], grow = (by) => CASE.map(([x, y]) => [0.35 + (x - 0.35) * by, 0.55 + (y - 0.55) * by]); add([[-0.2, 0.35], [0.36, 0.35], [0.36, 0.91], [-0.2, 0.91]], 0.3, 0.85, "#e9e7e1"); add(grow(1.05), 0.82, 0.96, "#f1f0ec"); add(CASE, 0.95, 3.1, "#6e7b80", { windows: "glass" }); for (let i = 0; i < 5; i++) { const w = wall(CASE[i], CASE[(i + 1) % 5]); w.box(0, w.long, 2.74, 3.06, 0.02, "#eeece6"); w.box(-0.03, 0.03, 0.95, 3.1, 0.03, METAL); } add(grow(1.04), 3.06, 3.16, METAL);
  // Rolled awnings under the canopy, with a dark beam behind them
  for (const w of [wall([-3.2, 3.3], [-1.16, -1.08]), wall([-1.16, -1.08], [12.7, -1.0])]) { w.box(0.15, w.long - 0.15, 3.38, 3.52, 0.04, "#c4c1b9", { back: -0.08 }); } const p = wall([-2.8, 4.0], [-2.46, 3.4]); p.rows(0, p.long, 0, 3.58, 0.14, "#a98577", { high: 0.018 });
  const l = wall([4.54, 7.18], [-1.6, 3.76]); l.box(0, l.long, 0, 3.58, 0.03, "#8a5244"); for (const u of [1.6, 4.4]) l.win(u, 1.0, 1.6, 2.8); { const w = wall([7.74, 10.05], [4.54, 7.18]); w.box(0, w.long, 0, 3.58, 0.03, "#8a5244"); }
  // Plain sides and back
  const g = wall([18.72, 10.18], [10.1, 10.05]); g.win(4.4, 1.0, 8.3, 9.5, { cols: 2 }); const e = wall([19.45, 0], [18.72, 10.18]); for (const u of [2, 5, 8]) { e.win(u, 1.0, 4.5, 5.8, { cols: 2, sill: true, sillColor: SILL }); e.win(u, 1.0, 1.6, 3.0, { cols: 2, sill: true, sillColor: SILL }); } const h = wall([18.9, 10.2], [17.95, 21.6]); for (const u of [2, 5.5, 9]) h.win(u, 1.1, 1.7, 3.0, { cols: 2 }); const k = wall([11.36, 21.6], [12.55, 10.05]); for (const [u, w] of [[2.5, 2.4], [5.6, 2.4]]) k.louvre(u - w / 2, u + w / 2, 0.4, 2.7, "#5d5e5d", { step: 0.3, d: 0.03 });
  return {
    id: "w361073156", name: "Burgstraße 1", shapeSources: sources(361073156, "Burgstraße 1, 1, Stromberg, Oelde, Landkreis Warendorf.jpg", "Burgstraße 1, 2, Stromberg, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The gable, the shop and the roof follow two photos. The sign over the shop is left blank. The side to the right and the back are estimated.`, sections: onHill(b.out, 146.04),
  };
}

/** Münsterstraße 18: a brick house with a hipped roof that flattens at its eaves, windows framed in green stone, and a low wing with cut corners behind. */
export function muensterstrasse_18() {
  const b = house(444993.575, 5739544.987, 10.02), { add, block, facet, gutter, pane, wall } = b, BRICK = "#94695a", JOINT = "#b08a7b", DEEP = "#7d574b", TILE = "#a55c47", GREEN = "#6c7566", SLATE = "#6d7276", RED = "#8f3b3d", WOOD = "#3b3634";
  add([[0, 0], [14.81, 0], [14.72, 12.69], [0.16, 12.76]], 0, 6.42, BRICK); add([[7.16, 12.6], [14.72, 12.6], [14.7, 13.65], [12.37, 14.31], [7.16, 14.33]], 0, 5.95, DEEP);
  const front = [[-0.45, 6.36], [0.9, 7.35], [6.35, 12.12]], r = b.bent({ along: "x", left: front, right: front.map(([y, z]) => [12.75 - y, z]), v0: -0.45, v1: 14.85, hip0: { z: 6.36, v: 5.25 }, wall: BRICK, tile: TILE }), slope = ([, y]) => 5.85 + (14.75 - y) * 0.7;
  b.plane([[6.75, 9.4], [14.85, 9.4], [15.0, 13.95], [12.5, 14.75], [6.75, 14.75]], 5.8, slope, TILE, TILE); add([[6.8, 12.6], [14.95, 12.6], [14.95, 13.92], [12.48, 14.7], [6.8, 14.7]], 5.72, 5.86, WOOD);
  gutter(-0.45, 14.95, -0.5, 6.34, "#a5a7a6"); gutter(6.7, 12.5, 14.8, 5.8, "#5c5e5f"); gutter(-0.45, 6.8, 13.25, 6.34, "#a5a7a6"); block(-0.56, -0.44, -0.5, 13.2, 6.26, 6.38, "#a5a7a6"); for (const [x0, x1, y0, y1] of [[-0.42, 14.9, -0.42, 0.02], [-0.42, 0.02, 0, 13.15], [-0.42, 7.1, 12.7, 13.15]]) block(x0, x1, y0, y1, 6.2, 6.32, WOOD);
  // Hip tiles, a slate chimney and roof windows
  for (const side of [r.left, r.right]) for (const [z0, z1] of [[6.4, 7.35], [7.35, 9.7], [9.7, 12.1]]) { const at = (z) => [-0.45 + (z - 6.36) * 0.9896, side(z)], [p, q] = [at(z0), at(z1)], n = Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.13, [nx, ny] = [-(q[1] - p[1]) / n, (q[0] - p[0]) / n], k = ny * nx > 0 ? -1 : 1; b.facet([[p[0] - nx, p[1] - ny, z0 + 0.08], [q[0] - nx, q[1] - ny, z1 + 0.08], [q[0] + nx, q[1] + ny, z1 + 0.08], [p[0] + nx, p[1] + ny, z0 + 0.08]], null, "#b87a62", "#b87a62"); }
  block(6.3, 7.0, 3.25, 4.9, 9, 12.3, "#5e6165"); block(6.2, 7.1, 3.15, 5.0, 12.3, 12.42, "#46484b"); block(4.7, 5.25, 6.0, 6.6, 11.6, 12.5, "#8a6457"); pane(4.0, 4.65, 1.35, 2.3, ([, y]) => r.overLeft(y)); for (const [x0, x1, y0, y1] of [[9.5, 9.95, 8.55, 9.0], [9.55, 10.0, 11.6, 12.1], [11.2, 11.75, 11.6, 12.3]]) pane(x0, x1, y0, y1, slope, { frame: "#8b8f90" }); pane(5.6, 6.7, 10.0, 11.6, ([, y]) => r.overRight(y), { glass: "#6b7074" });
  /** A window in its frame of rough green stone; `shut` is how far its shutter is down. */
  const window = (f, u0, u1, z0, z1, { shut = 0, leaves = 1, edge = 0.14 } = {}) => {
    if (edge) { f.box(u0 - edge, u1 + edge, z0 - edge, z1 + edge, 0.07, GREEN); for (let i = 0; i < 5; i++) f.box(u0 - edge + ((u1 - u0 + 2 * edge) * i) / 5, u0 - edge + ((u1 - u0 + 2 * edge) * (i + 0.6)) / 5, z0 - edge, z0 - 0.01, 0.1, shade(GREEN, i % 2 ? 16 : -14)); } else { f.box(u0 - 0.05, u1 + 0.05, z1, z1 + 0.3, 0.02, "#6d4238"); f.box(u0 - 0.1, u1 + 0.1, z0 - 0.12, z0, 0.12, "#5f463d"); }
    f.box(u0, u1, z0, z1, 0.08, FRAME); for (let i = 0; i < leaves; i++) { const w = (u1 - u0) / leaves; f.box(u0 + i * w + 0.08, u0 + (i + 1) * w - 0.08, z0 + 0.08, z1 - 0.08, 0.095, "#68757c", { windows: "glass" }); } if (shut) { const z = z1 - (z1 - z0) * shut; f.box(u0 + 0.05, u1 - 0.05, z, z1 - 0.03, 0.115, "#eceae4"); for (let y = z + 0.14; y < z1 - 0.06; y += 0.22) f.box(u0 + 0.05, u1 - 0.05, y, y + 0.022, 0.125, "#c6c5bf"); }
  };
  const f = wall([0, 0], [14.81, 0]), l = wall([0.16, 12.76], [0, 0]), g = wall([12.37, 14.31], [7.16, 14.33]), a = wall([14.7, 13.65], [12.37, 14.31]), e = wall([7.16, 14.33], [7.16, 12.69]), h = wall([7.16, 12.7], [0.16, 12.76]);
  for (const w of [f, l]) w.rows(0, w.long, 0.3, 6.2, 0.25, JOINT, { high: 0.022 }); for (const w of [g, a, e, h]) w.rows(0, w.long, 0.3, 5.8, 0.25, shade(DEEP, 18), { high: 0.022 });
  window(f, 1.62, 2.62, 4.35, 5.68, { shut: 0.15 }); window(f, 5.98, 6.42, 4.75, 5.68, { shut: 0.6 }); window(f, 8.12, 10.18, 4.35, 5.68, { leaves: 2 }); window(f, 12.22, 13.18, 4.35, 5.68, { shut: 0.88 }); window(f, 1.62, 2.62, 1.35, 2.7, { shut: 0.3 }); window(f, 5.98, 6.42, 1.9, 2.8); window(f, 8.12, 10.18, 1.35, 2.7, { leaves: 2 }); window(f, 12.22, 13.18, 1.35, 2.7);
  window(l, 8.45, 9.95, 4.2, 5.45, { leaves: 1 }); window(l, 8.45, 9.95, 1.35, 2.65, { shut: 0.5 }); window(l, 3.3, 4.8, 4.2, 5.45); window(l, 3.3, 4.8, 1.35, 2.65); f.pipe(14.86, 0, 6.0, "#8a8d8c"); e.pipe(1.56, 0, 5.7, "#66706c");
  window(g, 0.06, 0.5, 4.3, 5.4, { edge: 0 }); window(g, 0.06, 0.5, 1.5, 2.6, { edge: 0, shut: 0.95 }); for (const w of [[4.15, 5.5], [1.15, 2.6]]) { window(e, 0.34, 1.16, ...w, { edge: 0, shut: 0.97 }); window(h, 0.4, 1.4, ...w, { edge: 0, shut: 0.97 }); window(h, 3.1, 4.1, ...w, { edge: 0 }); window(h, 5.4, 6.2, ...w, { edge: 0 }); }
  // Two wide dormers: red boards between white shutters to the south, slate cheeks to the west
  block(7.2, 12.4, 1.2, 3.0, 7.2, 8.9, SLATE); block(6.98, 12.62, 0.95, 3.35, 8.88, 9.06, "#4b4d4f"); block(6.9, 12.7, 0.88, 3.4, 9.04, 9.1, "#8d8f8e"); const d = wall([7.2, 1.2], [12.4, 1.2]); d.box(0.08, 5.12, 7.42, 8.8, 0.03, RED); d.box(-0.02, 5.22, 7.34, 7.44, 0.12, "#dcdcd6"); for (const u of [0.22, 1.54, 2.86, 4.18]) { d.box(u, u + 0.96, 7.5, 8.62, 0.05, FRAME); d.box(u + 0.05, u + 0.91, 7.55, 8.56, 0.065, "#e4e3dc"); for (let z = 7.72; z < 8.5; z += 0.2) d.box(u + 0.05, u + 0.91, z, z + 0.022, 0.075, "#c4c3bc"); }
  block(0.8, 2.4, 4.95, 8.0, 7.1, 8.62, SLATE); block(0.5, 2.7, 4.72, 8.23, 8.6, 8.76, "#4b4d4f"); const w = wall([0.8, 8.0], [0.8, 4.95]); w.box(0.06, 2.99, 7.3, 8.55, 0.03, RED); for (const u of [0.25, 1.65]) { w.box(u, u + 1.15, 7.36, 8.45, 0.05, FRAME); w.box(u + 0.08, u + 1.07, 7.44, 8.37, 0.065, "#dfdfd9"); }
  return {
    id: "w550802655", name: "Münsterstraße 18", shapeSources: sources(550802655, "Stromberg - Münsterstraße 18.jpg", "Münsterstraße 18, 5, Stromberg, Oelde, Landkreis Warendorf.jpg", "Münsterstraße 18, 4, Stromberg, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The south front, the west end and the wing to the north follow three photos. Hedges and trees hide most of the ground floor, whose windows are partly estimated.`, sections: onHill(b.out, 140.48),
  };
}

/** The long brick hall behind Münsterstraße 18: flat pillars between tall round-topped windows, a white part with red pillars, and a narrow gable to the garden. */
export function muensterstrasse_18_halle() {
  const b = house(445019.923, 5739551.928, 10.00), { add, block, gutter, pane, wall } = b, BRICK = "#99634e", DEEP = "#815346", TILE = "#8f5a47", DARK = "#5c382d", GREY = "#8d857a", IRON = "#b9bab4", GLASS = "#3e484d", PIPE = "#7f8588", PATCH = "#b4877a", RED = "#94403a";
  add([[-12.4, 0], [9.05, 0], [9.0, 9.85], [-12.41, 10.14]], 0, 8.32, BRICK); add([[-3.51, -4.53], [0, -4.53], [0, 0.1], [-3.51, 0.1]], 0, 8.3, BRICK);
  const r = b.bent({ along: "x", left: [[-0.38, 8.02], [4.98, 12.3]], right: [[10.42, 8.0], [4.98, 12.3]], v0: -12.42, v1: 9.42, wall: DEEP, tile: TILE }), s = b.bent({ left: [[-3.82, 8.08], [-1.75, 10.02]], right: [[0.31, 8.08], [-1.75, 10.02]], v0: -4.9, v1: 2.15, wall: DARK, tile: "#9a6048" });
  gutter(-12.4, -3.9, -0.45, 8.0, PIPE); gutter(0.35, 9.4, -0.45, 8.0, PIPE); gutter(-12.4, 9.4, 10.5, 7.98, PIPE); for (const x of [-3.88, 0.37]) block(x - 0.05, x + 0.05, -4.8, -0.4, 7.96, 8.08, PIPE);
  for (const x of [1.15, 3.1, 5.03, 6.95]) pane(x, x + 0.56, 1.35, 2.02, ([, y]) => r.overLeft(y), { frame: "#8a8a85", glass: "#c3cdd2" }); pane(-0.62, -0.25, 1.48, 1.88, ([, y]) => r.overLeft(y), { frame: "#b9bdb9", glass: "#c3cdd2" }); for (const x of [-2.0, -6.2]) pane(x, x + 0.6, 7.9, 8.6, ([, y]) => r.overRight(y), { frame: "#5d5b57", glass: "#7f8a8e" });
  block(8.35, 9.25, 4.55, 5.4, 11.4, 13.0, "#8a5747"); for (const z of [12.5, 12.8]) block(8.28, 9.32, 4.48, 5.47, z, z + 0.1, "#77493b"); block(8.2, 9.4, 4.42, 5.53, 12.98, 13.1, GREY); wall([-12.41, 10.14], [-12.41, 0]).verge([[-0.28, 8.0], [5.16, 12.3], [8.6, 9.55]], 0.08, GREY, GREY, { step: 0.2, thick: 0.22, lift: 0.1 });
  const f = wall([0, 0], [9.05, 0]), p = wall([-12.34, 0], [-3.51, 0]), a = wall([-3.51, -4.53], [0, -4.53]), al = wall([-3.51, 0], [-3.51, -4.53]), ar = wall([0, -4.53], [0, 0]), e = wall([9.05, 0], [9.0, 9.85]), g = wall([9.0, 9.85], [-12.41, 10.14]);
  for (const [w, n] of [[f, 0.375], [a, 0.375], [al, 0.5], [ar, 0.75], [e, 0.375], [g, 0.375]]) w.rows(0, w.long, 0.4, 8.0, n, w === g ? shade(DEEP, 14) : shade(BRICK, 14), { high: 0.03 }); g.box(0, g.long, 0, 8.05, 0.006, DEEP); for (let z = 8.35; z < 11.9; z += 0.375) { const half = (12.2 - z) * 1.25; e.box(4.98 - half, 4.98 + half, z, z + 0.03, 0.012, shade(BRICK, 14)); }
  /** A round-topped window with thin iron bars, over a sill of brick. */
  const arched = (w, u, wide, z0, z1, { cols = 3, rows = 4, pane = GLASS, sill = true, high = wide / 2 } = {}) => { const n = wide < 0.5 ? 4 : 6; w.arch(u, wide + 0.3, z0, z1 - high, z1 + 0.15, 0.02, DARK, { n }); w.arch(u, wide, z0, z1 - high, z1, 0.03, pane, { n }); for (let i = 1; i < cols; i++) w.box(u - wide / 2 + (wide * i) / cols - 0.016, u - wide / 2 + (wide * i) / cols + 0.016, z0, z1 - high + 0.1, 0.045, IRON); for (let i = 1; i <= rows; i++) w.box(u - wide / 2, u + wide / 2, z0 + ((z1 - high - z0) * i) / rows - 0.016, z0 + ((z1 - high - z0) * i) / rows + 0.016, 0.045, IRON); if (sill) w.box(u - wide / 2 - 0.12, u + wide / 2 + 0.12, z0 - 0.12, z0, 0.1, DARK); };
  for (const u of [1.65, 4.6, 7.52]) { arched(f, u, 0.92, 4.15, 6.1); arched(f, u - 0.02, 0.36, 6.82, 7.6, { cols: 2, rows: 2 }); arched(f, u, 0.95, 1.2, 2.75, { rows: 1, cols: 2 }); } for (const u of [3.12, 6.16]) f.box(u - 0.17, u + 0.17, 0, 7.9, 0.1, shade(BRICK, -14)); f.pipe(8.8, 0, 7.7, PIPE);
  // The white part behind a terrace, with red pillars and grey shutters
  p.box(0, 8.83, 3.2, 8.02, 0.03, "#eceae5"); for (const u of [3.0, 6.15]) p.box(u - 0.2, u + 0.2, 3.2, 8.02, 0.12, RED); for (const [u0, u1, z1] of [[1.9, 2.75, 5.85], [4.2, 5.05, 5.9], [6.38, 7.95, 5.85]]) { p.box(u0 - 0.05, u1 + 0.05, 3.3, z1 + 0.05, 0.045, "#d6d5d0"); p.box(u0, u1, 3.3, z1, 0.055, "#a2a7aa"); for (let z = 4.7; z < z1 - 0.05; z += 0.2) p.box(u0, u1, z, z + 0.025, 0.065, "#83888b"); }
  block(-12.3, -3.51, -1.65, 0, 0, 3.3, DEEP, { roofColor: "#7a7c7b" }); const t = wall([-12.3, -1.65], [-3.51, -1.65]); t.box(0, t.long, 3.2, 4.42, 0.05, "#4d5666", { back: -0.01 }); for (const z of [3.7, 3.95, 4.2]) t.box(0, t.long, z, z + 0.02, 0.06, "#3d4553"); t.box(0, t.long, 4.5, 4.55, 0.05, "#5a5f66", { back: 0 }); for (let u = 0.6; u < 8.7; u += 1.3) t.box(u, u + 0.05, 4.4, 4.52, 0.05, "#5a5f66", { back: 0 }); p.disc(3.15, 7.5, 0.42, 0.5, "#8c9194", 10);
  // The narrow gable: boarded shutters over a tall window
  a.arch(1.77, 1.35, 7.02, 8.35, 9.05, 0.03, DARK, { n: 8 }); for (const k of [-1, 1]) { a.box(1.77 + k * 0.31 - 0.28, 1.77 + k * 0.31 + 0.28, 7.12, 8.5, 0.06, "#9a968e"); for (let z = 7.25; z < 8.45; z += 0.16) a.box(1.77 + k * 0.31 - 0.26, 1.77 + k * 0.31 + 0.26, z, z + 0.03, 0.075, "#6f6b64"); } a.box(1.5, 2.04, 8.5, 8.85, 0.06, "#8d8981"); arched(a, 1.77, 0.98, 4.35, 6.42, { pane: "#5f6d75", rows: 5 }); arched(a, 1.8, 1.05, 1.9, 3.35, { rows: 1, cols: 2 });
  a.verge([[-0.31, 8.08], [1.76, 10.02], [3.82, 8.08]], 0.42, "#dcdad4", TILE, { step: 0.12, thick: 0.28 }); arched(al, 2.35, 0.4, 7.12, 7.9, { cols: 2, rows: 2 }); arched(al, 2.35, 0.75, 4.3, 6.25); arched(ar, 2.2, 0.4, 7.12, 7.9, { cols: 2, rows: 2 }); arched(ar, 2.2, 0.75, 4.3, 6.25); al.pipe(4.3, 0, 7.8, PIPE);
  // The east gable, with two of its windows boarded up
  e.verge([[-0.38, 8.02], [4.98, 12.3], [10.42, 8.0]], 0.4, GREY, TILE, { step: 0.14, thick: 0.26 }); arched(e, 2.75, 1.0, 4.15, 6.1, { pane: "#c9cbc1", cols: 1, rows: 0 }); arched(e, 7.5, 0.9, 4.3, 5.95, { pane: "#b3b7a6", cols: 1, rows: 0 }); arched(e, 5.15, 0.9, 4.2, 5.95); for (const u of [2.75, 7.4]) arched(e, u, 0.42, 7.2, 8.35, { cols: 2, rows: 3 }); arched(e, 4.98, 0.7, 9.3, 10.6, { pane: DARK, cols: 1, rows: 0, sill: false });
  // The north side: pillars, small arches under the eaves, and four newer windows in patched brick
  for (const u of [3.1, 6.2, 9.3, 12.35, 15.55, 18.65]) { g.box(u - 0.2, u + 0.2, 0, 7.7, 0.13, shade(DEEP, -8)); g.box(u - 0.28, u + 0.28, 7.55, 7.85, 0.16, shade(DEEP, -14)); } for (const u of [1.5, 4.6, 7.62, 10.78, 13.78, 16.92, 20.05]) arched(g, u, 0.42, 6.55, 7.32, { cols: 2, rows: 3 }); for (const u of [1.6, 4.8, 8.0, 11.0]) { arched(g, u, 0.92, 3.68, 5.72, { rows: 3 }); arched(g, u + 0.12, 1.05, 1.3, 2.72, { rows: 1, cols: 2 }); }
  for (const u of [13.98, 17.35]) { for (const [u0, u1, z0, z1] of [[-0.95, 0.85, 5.3, 5.85], [-0.6, 0.6, 5.85, 6.15], [-0.95, 0.85, 3.6, 4.1], [-0.95, -0.5, 4.1, 5.3], [0.5, 0.75, 4.1, 5.3]]) { g.box(u + u0, u + u1, z0, z1, 0.018, PATCH); for (let z = z0 + 0.12; z < z1 - 0.03; z += 0.24) g.box(u + u0, u + u1, z, z + 0.022, 0.026, shade(PATCH, 34)); } g.box(u - 0.6, u + 0.6, 5.42, 5.72, 0.04, "#8d5347"); g.box(u - 0.58, u + 0.6, 4.08, 5.44, 0.04, FRAME); g.box(u - 0.42, u + 0.52, 4.18, 4.62, 0.055, "#59666c", { windows: "glass" }); g.box(u - 0.42, u + 0.52, 4.62, 5.4, 0.06, "#e9e8e2"); for (let z = 4.8; z < 5.36; z += 0.18) g.box(u - 0.42, u + 0.52, z, z + 0.022, 0.07, "#c4c3bd"); g.box(u - 0.68, u + 0.68, 4.0, 4.08, 0.12, "#55504c"); }
  for (const u of [14.15, 17.35]) { g.box(u - 0.72, u + 0.72, 2.66, 2.98, 0.03, "#7d3f36"); g.box(u - 0.62, u + 0.62, 1.15, 2.66, 0.02, DARK); g.box(u - 0.35, u + 0.55, 1.2, 2.55, 0.04, FRAME); g.box(u - 0.25, u + 0.45, 1.3, 2.45, 0.055, "#7a868a", { windows: "glass" }); } g.box(19.55, 20.4, 0.2, 2.6, 0.02, DARK); g.pipe(21.1, 5.5, 7.8, "#b9bab6");
  return {
    id: "w779535469", name: "Münsterstraße 18, Halle", shapeSources: sources(779535469, "Münsterstraße 18, 4, Stromberg, Oelde, Landkreis Warendorf.jpg", "Münsterstraße 18, 5, Stromberg, Oelde, Landkreis Warendorf.jpg", "Stromberg - Münsterstraße 18.jpg"),
    notes: `${HEIGHTS} Both long sides, the gable to the garden and the east gable follow three photos. What hedges hide near the ground is estimated.`, sections: onHill(b.out, 140.49),
  };
}

/** Burgstraße 3: a brick gable with a deep recess behind its zinc edge, next to a second, narrower gable that stands farther back, with a flat roof between the two. */
export function burgstrasse_3() {
  const b = house(445086.787, 5739229.087, -100.13), { add, block, gutter, plane, pane, wall } = b, BRICK = "#7d5d53", PALE = "#a07060", JOINT = "#b69a8d", GREY = "#8d8880", STONE = "#a39c90", TILE = "#b9663f", ZINC2 = "#d3d8db", WOOD = "#3b2c27", BROWN = "#5f4c46";
  add([[0, 0], [7.14, 0], [7.18, 13.72], [1.47, 13.94], [1.15, 5.51], [0.07, 5.56]], 0, 6.42, BRICK); add([[7.1, 1.07], [10.12, 0.93], [10.24, 3.11], [12.19, 3.03], [12.23, 13.05], [12.13, 15.44], [7.26, 15.65]], 0, 6.75, BRICK); block(10.05, 12.2, 1.1, 3.2, 2.75, 6.75, BRICK); block(11.9, 12.2, 1.1, 1.4, 0, 2.8, BRICK);
  const M = 3.55, l = b.bent({ left: [[-0.18, 6.35], [M, 10.62]], right: [[7.2, 6.45], [M, 10.62]], v0: 0.68, v1: 5.6, wall: GREY, tile: TILE }), l2 = b.bent({ left: [[1.0, 7.7], [M, 10.62]], right: [[7.2, 6.45], [M, 10.62]], v0: 5.55, v1: 13.95, wall: PALE, tile: TILE }), r = b.bent({ left: [[7.0, 6.6], [9.68, 9.95]], right: [[12.4, 6.6], [9.68, 9.95]], v0: 1.0, v1: 15.7, wall: BRICK, tile: TILE });
  add([[1.15, 5.55], [2, 5.55], [2, 13.9], [1.47, 13.9]], 6.3, 7.9, BRICK); plane([[5.05, 3.5], [8.8, 3.5], [8.8, 11.5], [5.05, 11.5]], 6.5, () => 8.8, "#6f7672", "#75807a"); for (const [y0, y1] of [[1.0, 3.55], [13.9, 11.45]]) plane([[7.1, y0], [8.85, y1], [5.0, y1]].map(([x, y]) => [x, y]), 6.3, ([, y]) => 6.5 + ((y - y0) / (y1 - y0)) * 2.3, TILE, TILE);
  gutter(-0.26, -0.18, 0, 6.3, ZINC2); for (let y = 0.75; y < 5.5; y += 1.6) block(-0.28, -0.14, y, min(y + 1.62, 5.6), 6.26, 6.38, "#8d9194"); block(12.36, 12.48, 1.0, 15.7, 6.52, 6.64, "#8d9194"); pane(10.6, 11.3, 5.6, 6.4, ([x]) => r.overRight(x)); block(10.9, 12.2, 8.3, 9.4, 7.2, 9.2, "#8f8a84", { roofColor: "#5d5c5b" }); add(b.ring(4.2, 5.3, 0.12, 6), 9.6, 10.6, "#7c4a3a");
  const f = wall([0, 0], [7.14, 0]), n = wall([0.07, 5.56], [0, 0]), deep = wall([0, 0.68], [7.14, 0.68]);
  // The front of the big gable: a wall of brick, a grey beam, and the recess between two broad zinc edges
  f.rows(0, 7.14, 3.1, 6.2, 0.25, shade(BRICK, 22), { high: 0.024 }); add([[0.3, 0], [6.7, 0], [6.7, 0.72], [0.3, 0.72]], 6.3, 7.0, GREY); block(0, 7.14, 0, 0.72, 6.3, 6.5, GREY); f.box(0, 7.14, 6.25, 6.32, 0.03, shade(GREY, -24)); f.box(0.55, 6.6, 7.0, 7.09, 0.06, "#bdbab3"); deep.shape([[0.62, 7.05], [M, 10.3], [6.5, 7.05]], 7.0, 0.02, "#6e6a65"); deep.shape([[0.85, 7.12], [2.45, 8.95]], 7.08, 0.04, "#2e3133"); deep.box(2.45, 2.55, 7.08, 9.0, 0.07, "#4a4644"); deep.verge([[-0.18, 6.45], [M, 10.72], [7.3, 6.45]], 0.8, "#87837c", ZINC2, { thick: 0.62, step: 0.14, under: "#77736d" });
  for (const u of [1.45, 3.65, 5.9]) { f.box(u - 0.72, u + 0.72, 3.98, 5.68, 0.06, STONE); f.box(u - 0.58, u + 0.58, 4.14, 5.55, 0.07, "#2b2422"); f.box(u - 0.5, u + 0.5, 4.2, 5.48, 0.085, WOOD); for (const k of [-1, 1]) f.box(u + k * 0.235 - 0.19, u + k * 0.235 + 0.19, 4.28, 5.4, 0.1, "#5a666b", { windows: "glass" }); f.box(u - 0.78, u + 0.78, 3.9, 3.99, 0.13, shade(STONE, -18)); }
  f.box(0, 7.14, 2.78, 3.02, 0.08, STONE); f.rows(0, 7.14, 0.3, 2.75, 0.25, shade(BRICK, 22), { high: 0.024 }); f.box(0, 7.14, 0, 0.26, 0.1, shade(STONE, -22)); for (const [u, w, door] of [[1.6, 1.35, false], [4.15, 1.45, true], [6.2, 1.35, false]]) { f.box(u - w / 2, u + w / 2, door ? 0.2 : 0.3, 2.76, 0.03, "#2b2422"); if (door) f.door(u, w - 0.2, 0.2, 2.68, WOOD, { over: 0.5, leaves: 1, d: 0.045, pane: "#56625f" }); else f.shop(u - w / 2 + 0.08, u + w / 2 - 0.08, 0.38, 2.7, { n: 2, frame: WOOD, pane: "#5a666b", d: 0.045, over: 0.5 }); }
  // The side to the north: light brick over a white band and a shop window
  n.box(0, n.long, 3.0, 6.3, 0.012, PALE); n.rows(0, n.long, 3.0, 6.25, 0.25, JOINT, { d: 0.024, high: 0.024 }); n.box(0, n.long, 0, 2.45, 0.02, BROWN); n.box(0, n.long + 0.03, 2.45, 2.95, 0.12, "#eceae5"); n.box(0, n.long + 0.05, 2.95, 3.02, 0.18, "#a7abad"); n.box(3.2, 5.36, 0.55, 2.12, 0.035, FRAME); for (const [u0, u1] of [[3.3, 4.23], [4.33, 5.26]]) n.box(u0, u1, 0.65, 2.02, 0.05, "#66737a", { windows: "glass" }); n.box(3.1, 5.5, 0.45, 0.55, 0.1, "#6a5a54");
  // The gable farther back, and plain other sides
  const s = wall([7.18, 1.07], [10.12, 0.93]); s.win(1.4, 1.1, 4.2, 5.5, { cols: 2, frame: WOOD }); s.win(1.4, 1.1, 1.1, 2.4, { cols: 2, frame: WOOD }); const g = wall([7.2, 0.98], [12.3, 0.98]); g.verge([[-0.2, 6.6], [2.48, 9.95], [5.2, 6.6]], 0.2, "#d9dcdc", ZINC2, { step: 0.14 }); g.win(2.48, 0.9, 7.4, 8.5, { cols: 2, frame: WOOD }); wall([10.05, 1.1], [12.2, 1.1]).win(1.1, 1.0, 4.2, 5.5, { cols: 2, frame: WOOD });
  const e = wall([12.19, 3.03], [12.23, 13.05]); for (const u of [1.6, 5, 8.4]) for (const z of [1.2, 4.2]) e.win(u, 1.0, z, z + 1.3, { cols: 2 }); const back = wall([12.13, 15.44], [7.26, 15.65]); for (const z of [1.2, 4.2]) back.win(2.4, 1.2, z, z + 1.3, { cols: 2 }); back.win(2.45, 0.9, 7.3, 8.4, { cols: 2 }); const c = wall([7.18, 13.72], [1.47, 13.94]); for (const z of [1.2, 4.2]) c.win(2.8, 1.2, z, z + 1.3, { cols: 2 }); const k = wall([1.47, 13.94], [1.15, 5.51]); for (const u of [2, 5.8]) k.win(u, 1.0, 4.3, 5.6, { cols: 2 });
  return {
    id: "w361073165", name: "Burgstraße 3", shapeSources: sources(361073165, "Burgstraße, 1, Stromberg, Oelde, Landkreis Warendorf.jpg", "Burgstraße 1, 1, Stromberg, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The gable to the street and the side to the north follow two street views that show them at a slant. A tree hides part of the ground floor. The second gable, the south side and the back are estimated.`, sections: onHill(b.out, 147.05),
  };
}

/** Burgstraße 4: a dark brick gable to the street, a side wall painted dark red, and a roof of weathered tiles. */
export function burgstrasse_4() {
  const b = house(445074.330, 5739217.421, 82.06), { add, block, gutter, pane, wall } = b, BRICK = "#59463f", JOINT = "#6f5a52", RED = "#7d3630", TILE = "#756a5f", STONE = "#80776d", L = 9.76, D = 14.0;
  add([[0, 0], [L, 0], [L, D], [0, D]], 0, 6.45, BRICK);
  const r = b.bent({ left: [[-0.35, 6.12], [4.9, 10.65]], right: [[10.12, 6.12], [4.9, 10.65]], v0: -0.35, v1: D + 0.15, wall: BRICK, tile: TILE }); for (const x of [-0.42, 10.19]) block(x - 0.06, x + 0.06, -0.3, D + 0.1, 6.0, 6.14, "#6c7073"); block(5.25, 6.35, 2.45, 3.6, 9, 11.4, "#4c4d50"); block(5.15, 6.45, 2.35, 3.7, 11.4, 11.5, "#38393c");
  pane(7.6, 8.2, 7.3, 7.95, ([x]) => r.overRight(x)); pane(5.9, 6.6, 4.3, 5.0, ([x]) => r.overRight(x)); for (let i = 0; i < 4; i++) pane(1.75, 3.5, 6.35 + i * 1.0, 7.33 + i * 1.0, ([x]) => r.overLeft(x), { frame: "#8b9097", glass: "#2f3a4b" }); pane(2.0, 2.9, 11.9, 12.7, ([x]) => r.overLeft(x));
  const f = wall([0, 0], [L, 0]), n = wall([L, 0], [L, D]), s = wall([0, D], [0, 0]), g = wall([L, D], [0, D]);
  f.rows(0, L, 0.6, 6.4, 0.25, JOINT, { high: 0.024 }); for (let z = 6.6; z < 10.3; z += 0.25) { const h = (10.5 - z) * 1.14; f.box(4.9 - h, 4.9 + h, z, z + 0.024, 0.012, JOINT); } f.box(0, L, 0, 0.5, 0.05, shade(STONE, -14)); f.verge([[-0.35, 6.12], [4.9, 10.65], [10.12, 6.12]], 0.37, "#4e4742", TILE, { step: 0.14, thick: 0.2 });
  /** A white window over a stone sill. */
  const window = (w, u, wide, z0, z1) => { w.win(u, wide, z0, z1, { cols: 2, bar: 0.28, frame: FRAME, d: 0.03, t: 0.07 }); w.box(u - wide / 2 - 0.1, u + wide / 2 + 0.1, z0 - 0.12, z0, 0.12, STONE); w.box(u - wide / 2 - 0.05, u + wide / 2 + 0.05, z1, z1 + 0.2, 0.02, shade(BRICK, -12)); };
  for (const u of [1.45, 3.2, 7.0]) window(f, u, u > 6 ? 1.5 : 1.05, 1.3, 2.75); for (const u of [1.9, 4.45, 7.0]) window(f, u, 1.15, 4.3, 5.6); window(f, 4.55, 1.0, 7.1, 8.2); f.box(4.05, 5.5, 0, 2.95, 0.07, STONE); f.door(4.78, 1.05, 0.5, 2.78, "#4d4541", { over: 0.45, d: 0.08, pane: "#5d686c" }); f.box(3.95, 5.6, 0, 0.5, 0.5, shade(STONE, 10));
  n.box(0, D, 0, 6.05, 0.02, RED); n.box(0, D, 5.85, 6.12, 0.2, "#77726c"); s.box(0, D, 5.85, 6.12, 0.2, "#77726c"); f.box(L - 0.02, L + 0.02, 0, 6.0, 0.02, shade(BRICK, -10)); n.pipe(0.12, 0, 6.0, "#74787b");
  for (const u of [2.5, 6.5, 10.5]) for (const z of [1.3, 4.2]) window(s, u, 1.1, z, z + 1.35); for (const u of [2.2, 4.9, 7.6]) for (const z of [1.3, 4.2]) window(g, u, 1.15, z, z + 1.35); window(g, 4.9, 1.0, 7.2, 8.3);
  return {
    id: "w443632116", name: "Burgstraße 4", shapeSources: sources(443632116, "Burgstraße, 1, Stromberg, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The gable and the red side follow one street view, in which trees hide the upper windows. The other two sides are estimated. On the aerial photo of 2024 the house ends 5 meters before its outline does, with a garden behind it, so it is drawn shorter.`, sections: onHill(b.out, 146.8),
  };
}

/** Burgstraße 2: a long brick house along the street, with a dark bay window under a curved copper roof. */
export function burgstrasse_2() {
  const b = house(445078.407, 5739238.388, 80.43), { add, block, chimney, gutter, pane, plane, wall } = b, BRICK = "#99695a", JOINT = "#c0a092", TILE = "#5a5452", STONE = "#87857b", COPPER = "#76a08d", DARK = "#2e2927", GREY = "#7d8285", L = 15.21;
  add([[0, 0], [L, 0], [15.18, 7.86], [14.97, 8.63], [9.94, 8.62], [9.93, 11.27], [0.56, 11.26], [0.57, 8.62], [-0.04, 8.61]], 0, 6.85, BRICK);
  const up = (y) => 6.84 + (y + 0.45) * 0.86; plane([[-0.2, -0.45], [L + 0.2, -0.45], [L + 0.2, 4.2], [-0.2, 4.2]], 6.75, ([, y]) => up(y), BRICK, TILE); plane([[9.95, 4.2], [L + 0.2, 4.2], [L + 0.2, 9.0], [9.95, 9.0]], 6.7, ([, y]) => up(4.2) - (y - 4.2) * 0.84, BRICK, TILE); plane([[-0.04, 4.2], [9.95, 4.2], [9.95, 11.27], [-0.04, 11.27]].map(([x, y]) => [y > 10 ? max(x, 0.56) : x, y]), 6.7, ([, y]) => 9.7 - (y - 4.2) * 0.17, BRICK, "#7d8780");
  block(-0.2, L + 0.2, -0.45, 0, 6.6, 6.78, "#3f3a38"); gutter(-0.25, L + 0.25, -0.53, 6.76, "#4b4d4e"); for (const x of [1.7, 6.2, 9.1, 13.1]) pane(x - 0.35, x + 0.35, 1.3, 2.1, ([, y]) => up(y), { frame: "#8d9294" }); chimney(5.7, 7.2, 1.4, 0.8, 8.8, 10.7, "#6b6966"); chimney(11.6, 4.0, 0.8, 0.7, 10, 11.6, "#7a5a50");
  const f = wall([0, 0], [L, 0]); f.rows(0, L, 0.4, 6.5, 0.25, JOINT, { high: 0.022 }); f.box(0, L, 0, 0.36, 0.05, "#6b5a52"); f.pipe(0.02, 0, 6.6, GREY); f.pipe(L - 0.02, 0, 6.6, GREY);
  /** A dark window deep in a frame of grey stone. */
  const window = (w, u, wide, z0, z1) => { w.box(u - wide / 2 - 0.13, u + wide / 2 + 0.13, z0 - 0.05, z1 + 0.13, 0.05, STONE); w.box(u - wide / 2, u + wide / 2, z0, z1, 0.06, DARK); for (const k of [-1, 1]) w.box(u + (k * wide) / 4 - wide / 4 + 0.06, u + (k * wide) / 4 + wide / 4 - 0.06, z0 + 0.07, z1 - 0.07, 0.075, "#4c565b", { windows: "glass" }); w.box(u - wide / 2 - 0.2, u + wide / 2 + 0.2, z0 - 0.15, z0 - 0.03, 0.14, STONE); };
  for (const u of [1.98, 5.2, 8.4, 11.6, 13.9]) window(f, u, 1.1, 5.05, 6.32); for (const u of [5.2, 8.4, 11.6]) window(f, u, 1.3, 1.6, 2.95);
  // The bay: three dark panes under copper that curves outward
  { const m = 2.0;
    f.box(m - 1.15, m + 1.15, 1.95, 3.78, 0.42, DARK); f.box(m - 1.25, m + 1.25, 1.82, 1.98, 0.52, "#3d3633"); for (const k of [-0.85, 0, 0.85]) f.box(m + k - 0.09, m + k + 0.09, 1.6, 1.84, 0.4, "#3d3633"); for (const k of [-0.72, 0, 0.72]) { f.box(m + k - 0.24, m + k + 0.24, 2.12, 3.42, 0.44, "#49524f", { windows: "glass" }); f.triangle(m + k - 0.24, m + k + 0.24, 3.42, 3.66, 0.44, "#49524f"); f.box(m + k - 0.015, m + k + 0.015, 2.12, 3.6, 0.455, DARK); }
    for (const [out, z0, z1, wide] of [[0.92, 3.76, 3.86, 1.72], [0.72, 3.86, 3.96, 1.55], [0.5, 3.96, 4.1, 1.38], [0.3, 4.1, 4.26, 1.24], [0.14, 4.26, 4.42, 1.14]]) f.cap(m - wide, m + wide, z0, z1, out, COPPER); f.box(m - 1.16, m + 1.16, 4.4, 4.46, 0.06, "#c9b3a4");
  }
  f.box(13.05, 14.75, 0, 2.95, 0.05, STONE); f.door(13.9, 1.2, 0.3, 2.75, "#4a3a33", { over: 0.5, d: 0.06, pane: "#5d686c" }); f.box(13.0, 14.8, 0, 0.3, 0.5, "#9a948a");
  const s = wall([-0.04, 8.61], [0, 0]), g = wall([9.93, 11.27], [0.56, 11.26]), h = wall([14.97, 8.63], [9.94, 8.62]), n = wall([L, 0], [15.18, 7.86]); for (const u of [2.4, 5.8]) for (const z of [1.6, 5.05]) { window(s, u, 1.0, z, z + 1.27); window(n, u, 1.0, z, z + 1.27); } for (const u of [1.8, 4.7, 7.6]) for (const z of [1.6, 5.05]) window(g, u, 1.1, z, z + 1.27); for (const z of [1.6, 5.05]) window(h, 2.5, 1.1, z, z + 1.27);
  return {
    id: "w361073264", name: "Burgstraße 2", shapeSources: sources(361073264, "Burgstraße, 1, Stromberg, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The street view shows only the south end of the front: its brick, one upper window and a bay under copper. The rest of the front repeats that window, and the door, the other sides and the chimneys are estimated.`, sections: onHill(b.out, 146.13),
  };
}

/** Münsterstraße 8a: a long plastered house whose gable to the south is hung with old boards. The old village pump stands at its corner, between two rough white posts. */
export function muensterstrasse_8a() {
  const b = house(445038.378, 5739381.155, -66.24), { add, block, gutter, plane, pane, wall } = b, CREAM = "#e6d7ad", TILE = "#7d6257", BOARD = "#6b5443", ROUGH = "#dedfdf", CAP = "#33302f", OLD = "#7b6a55", WOOD = "#3a2c28", STONE = "#b7b1a4";
  add([[0, 0], [14.54, 0], [14.56, 1.2], [0.05, 1.2]], 0, 4.5, CREAM); add([[0.05, 1.1], [14.5, 1.1], [14.5, 0.76], [19.05, 0.77], [19.03, 9.06], [0.45, 9.1]], 0, 5.4, CREAM); add([[0.6, 9], [12.0, 9], [12.0, 24.05], [1.57, 24.75]], 0, 4.7, CREAM);
  b.bent({ along: "x", left: [[-0.35, 4.32], [4.9, 10.07]], right: [[9.35, 5.2], [4.9, 10.07]], v0: -0.05, v1: 14.6, wall: CREAM, tile: TILE }); b.bent({ along: "x", left: [[0.45, 5.2], [4.9, 10.07]], right: [[9.35, 5.2], [4.9, 10.07]], v0: 14.55, v1: 19.4, wall: BOARD, tile: TILE });
  b.bent({ left: [[0.45, 4.4], [8.2, 8.4]], right: [[12.3, 5.3], [8.2, 8.4]], v0: 7.4, v1: 24.4, wall: CREAM, tile: "#8a5b4a", tileRight: "#b9744f" }); plane([[12.3, 9.2], [19.4, 9.2], [19.4, 12.4], [12.3, 12.4]], null, ([, y]) => 5.32 - (y - 9.2) * 0.45, TILE, TILE); for (const x of [12.6, 16, 19.1]) block(x - 0.09, x + 0.09, 12.05, 12.23, 0, 4.0, WOOD);
  gutter(-0.1, 14.6, -0.42, 4.3, "#7a7d7e"); gutter(14.7, 19.4, 0.38, 5.18, "#7a7d7e"); for (const x of [4, 9.5]) pane(x, x + 0.7, 1.6, 2.5, ([, y]) => 4.32 + (y + 0.35) * 1.095);
  const f = wall([0, 0], [14.54, 0]), f2 = wall([14.56, 0.76], [19.05, 0.77]), s = wall([19.05, 0.77], [19.03, 9.06]);
  for (const w of [f, f2, s]) w.box(0, w.long, 0, 0.42, 0.03, "#cfcabd");
  // The gable: old boards from a dark drip edge up to the ridge, and one small arched window
  const up = (u) => min(5.2 + (u + 0.32) * 1.094, 5.2 + (8.58 - u) * 1.094) - 0.12; s.boards(0.02, 8.4, 4.12, up, BOARD, { d: 0.37, wide: 0.42, vary: 16 }); s.box(0, 8.42, 4.02, 4.14, 0.42, "#38302b"); s.box(0, 8.4, 4.1, 4.35, 0.35, BOARD); block(19.03, 19.4, 9.06, 12.3, 3.55, 3.85, BOARD); wall([19.05, 9.06], [19.05, 12.3]).boards(0, 3.2, 3.6, (u) => 5.2 - u * 0.45, shade(BOARD, -12), { d: 0.33, wide: 0.45 }); s.verge([[-0.32, 5.2], [4.13, 10.07], [8.58, 5.2], [11.6, 3.85]], 0.44, "#5e5751", TILE, { step: 0.14, thick: 0.2 });
  s.arch(4.75, 1.02, 3.1, 3.62, 3.85, 0.015, shade(CREAM, -26), { n: 8 }); s.arch(4.62, 0.76, 3.12, 3.58, 3.78, 0.025, "#4b555a", { n: 6 }); for (const u of [4.43, 4.62, 4.81]) s.box(u - 0.014, u + 0.014, 3.12, 3.72, 0.04, "#2c2e2f"); s.box(4.24, 5.0, 3.42, 3.45, 0.04, "#2c2e2f"); s.box(4.12, 5.36, 3.0, 3.1, 0.12, STONE);
  // Two rough posts with dark caps, a low wall and the pump on its board, with a stone trough at its foot
  const P = [19.3, 0.98], t = [0.64, 0.77], n = [0.77, -0.64], at = (u, d) => [P[0] + t[0] * u + n[0] * d, P[1] + t[1] * u + n[1] * d], box = (u0, u1, d0, d1, z0, z1, c, more) => add([at(u0, d1), at(u1, d1), at(u1, d0), at(u0, d0)], z0, z1, c, more);
  for (const u of [-0.12, 1.66]) { box(u, u + 0.46, -0.3, 0.2, 0, 1.88, ROUGH); box(u - 0.05, u + 0.51, -0.35, 0.25, 1.88, 1.96, CAP); } box(0.34, 1.68, -0.3, -0.08, 0, 1.6, ROUGH); box(0.32, 1.7, -0.35, -0.03, 1.6, 1.68, CAP);
  box(0.84, 1.18, -0.06, 0.12, 0, 2.46, OLD); box(0.88, 1.14, -0.06, 0.12, 2.46, 2.56, OLD); box(0.94, 1.08, -0.06, 0.12, 2.56, 2.61, OLD); box(0.68, 0.98, 0.12, 0.34, 0, 1.3, shade(OLD, -10)); for (const [d0, d1, z] of [[0.08, 0.26, 1.36], [0.22, 0.42, 1.3]]) box(0.62, 1.02, d0, d1, z - 0.04, z, "#5a403a");
  // Thin things reach deep into the board and the wall behind it, because very small sections are drawn larger
  box(0.9, 0.945, -0.3, 0.15, 1.36, 2.2, "#35312f"); box(1.03, 1.09, -0.2, 0.16, 2.0, 2.42, "#35312f"); box(0.9, 1.09, 0, 0.15, 2.16, 2.21, "#35312f"); for (let i = 0; i < 5; i++) box(1.05 + i * 0.024, 1.095 + i * 0.024, -0.29, 0.17, 2.05 - (i + 1) * 0.25, 2.06 - i * 0.25, "#35312f"); box(1.15, 1.23, -0.09, 0.19, 0.72, 0.8, "#35312f"); box(0.78, 0.84, 0.1, 0.46, 1.0, 1.05, "#8b8f90"); box(0.95, 1.12, 0, 0.14, 1.5, 1.82, "#5b3532");
  box(0.42, 0.98, 0.36, 0.72, 0, 0.44, "#c9bda9"); box(0.38, 1.02, 0.32, 0.76, 0.44, 0.76, "#7f7f6d", { roofColor: "#4b5140" });
  // A gate of dark palings beside it
  for (let i = 0; i < 7; i++) box(2.24 + i * 0.27, 2.38 + i * 0.27, -0.1, 0.05, 0.2, 1.7 - (i % 2) * 0.03, WOOD); for (const z of [0.55, 1.35]) box(2.12, 4.1, -0.14, -0.1, z, z + 0.08, "#8c8f90"); box(2.14, 2.42, 0.02, 0.26, 0, 0.5, "#6f7168");
  // The front to the street and the other sides, with plain windows
  const window = (w, u, wide, z0, z1) => { w.win(u, wide, z0, z1, { cols: 2, frame: FRAME, d: 0.03 }); w.box(u - wide / 2 - 0.08, u + wide / 2 + 0.08, z0 - 0.09, z0, 0.1, STONE); };
  for (const u of [1.8, 4.3, 9.6, 12.4]) window(f, u, 1.15, 1.2, 2.55); f.door(7.0, 1.1, 0.2, 2.5, "#5a463a", { over: 0.4, pane: "#5d686c" }); f.box(6.3, 7.7, 0, 0.2, 0.4, STONE); window(f2, 1.4, 1.0, 1.3, 2.5); const g = wall([12, 24.05], [1.57, 24.75]); for (const u of [2.5, 7.5]) window(g, u, 1.1, 1.4, 2.6); const e = wall([12, 9.1], [12, 24.05]); for (const u of [2.6, 10.5]) { e.box(u - 1.3, u + 1.3, 0, 2.7, 0.03, "#8d9295"); for (let z = 0.3; z < 2.6; z += 0.3) e.box(u - 1.3, u + 1.3, z, z + 0.03, 0.045, "#767b7e"); } window(e, 6.6, 1.2, 1.4, 2.6);
  return {
    id: "w361073249", name: "Münsterstraße 8a", shapeSources: sources(361073249, "Münsterstraße 6, 4, Stromberg, Oelde, Landkreis Warendorf.jpg"),
    notes: `${HEIGHTS} The photo shows the south gable and the pump beside it. The front to the street, the wing behind and the roof between them follow the aerial photo and the official 3D model, with plain windows that are estimated.`, sections: onHill(b.out, 143.35),
  };
}
