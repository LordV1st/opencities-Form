// Parts for the houses along Oelde's streets that are drawn after photos, on top of those in oelde-altstadt.mjs: roofs with the ridge along the street, dormers, brickwork, slates, plaster corners and natural stone.
// A house has its own grid: x runs along its front from left to right as seen from the street, and y into the house.
import { house as old, line, ZINC } from "./oelde-altstadt.mjs";
import { commons } from "./oelde-tools.mjs";

export { BOARD, line, PANE, SASH, SHUT, ZINC } from "./oelde-altstadt.mjs";

/** The state's plain 3D model of every building, which heights and roofs of these houses are read from. */
export const LOD2 = "https://www.opengeodata.nrw.de/produkte/geobasis/3dg/lod2_gml/";
export const sources = (id, ...photos) => [...photos.map((p) => commons(p)), `https://www.openstreetmap.org/way/${id}`, LOD2];
export const HEIGHTS = "No published height was found, so none is given as a fact. The height of the roof follows the state's 3D model LoD2 (Geobasis NRW), and the walls are measured in the photo.";

/** A shade of a color, lighter or darker by `by` in 255ths. */
export const shade = (color, by) => `#${[1, 3, 5].map((i) => Math.max(0, Math.min(255, parseInt(color.slice(i, i + 2), 16) + by)).toString(16).padStart(2, "0")).join("")}`;
/** The same number every time for the same spot, from 0 to 1, for stones that differ a little. */
export const chance = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

export function house(east, north, turn) {
  const b = old(east, north, turn), { plane, facet, block } = b;

  const wall = (p, q) => {
    const f = b.wall(p, q);
    /** A shutter with louvres, as one leaf from u0 to u1. */
    f.louvre = (u0, u1, z0, z1, color, { d = 0.05, slat = shade(color, -34), step = 0.11 } = {}) => {
      const t = Math.min(0.07, (u1 - u0) * 0.18), m = z0 + (z1 - z0) * 0.5; f.box(u0, u1, z0, z1, d, color);
      for (const [a, c] of [[z0 + t, m - t / 2], [m + t / 2, z1 - t]]) { const n = Math.max(1, Math.round((c - a) / step)); for (let i = 0; i < n; i++) f.box(u0 + t, u1 - t, a + ((i + 0.55) * (c - a)) / n, a + ((i + 0.98) * (c - a)) / n, d + 0.012, slat); }
    };
    /** Shutters on both sides of a window. */
    f.shutters = (u, w, z0, z1, wide, color, more) => { f.louvre(u - w / 2 - wide, u - w / 2 - 0.02, z0, z1, color, more); f.louvre(u + w / 2 + 0.02, u + w / 2 + wide, z0, z1, color, more); };
    /** Cut stones up a corner, long and short in turn. `side` is 1 when they reach to the right of `u` and -1 when to the left. */
    f.quoins = (u, side, z0, z1, color, { long = 0.5, short = 0.32, high = 0.36, d = 0.05 } = {}) => { const n = Math.max(1, Math.round((z1 - z0) / high)), h = (z1 - z0) / n; for (let i = 0; i < n; i++) { const w = i % 2 ? short : long; f.box(side > 0 ? u : u - w, side > 0 ? u + w : u, z0 + i * h, z0 + (i + 1) * h - 0.02, d, color); } };
    /** A row of small blocks under a ledge. */
    f.dentils = (u0, u1, z0, z1, color, { step = 0.26, w = step * 0.5, d = 0.1 } = {}) => { const n = Math.max(1, Math.round((u1 - u0) / step)); for (let i = 0; i < n; i++) { const u = u0 + ((i + 0.5) * (u1 - u0)) / n; f.box(u - w / 2, u + w / 2, z0, z1, d, color); } };
    /** A brick arch over a window or door: a curved band, with a row of teeth if `teeth` is a color. */
    f.hood = (u, w, z, rise, color, { thick = 0.24, d = 0.045, teeth, n = 8 } = {}) => { for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map((k) => -w / 2 + (k * w) / n), up = (x) => z + rise * (1 - (2 * x / w) ** 2), low = Math.min(up(p), up(q)); f.lean(u + p, u + q, low, up(p) + thick, up(q) + thick, d, color); if (teeth && i % 2 === 0) f.box(u + p + 0.02, u + q - 0.02, low + thick * 0.35, low + thick * 0.75, d + 0.02, teeth); } };
    /** Thin lines across a wall, as between rows of slates or bricks. */
    f.rows = (u0, u1, z0, z1, step, color, { d = 0.012, high = 0.03 } = {}) => { for (let z = z0 + step; z < z1 - 0.02; z += step) f.box(u0, u1, z - high / 2, z + high / 2, d, color); };
    /** Natural stone in rows, each stone a little different. */
    f.stones = (u0, u1, z0, z1, colors, { high = 0.28, long = 0.5, d = 0.03 } = {}) => {
      const n = Math.max(1, Math.round((z1 - z0) / high)), h = (z1 - z0) / n;
      for (let r = 0; r < n; r++) for (let u = u0, i = 0; u < u1 - 0.05; i++) { const w = long * (0.6 + 0.9 * chance(r + u0, i + z0)), end = u1 - u - w < long * 0.4 ? u1 : u + w; f.box(u + 0.012, end - 0.012, z0 + r * h + 0.012, z0 + (r + 1) * h - 0.012, d + 0.025 * chance(i, r + 7), colors[Math.floor(chance(r * 3 + u1, i * 5 + 1) * colors.length)]); u = end; }
    };
    return f;
  };

  /** A roof with its ridge along the street. `front` and `back` are its feet as [y, z], and `top` is the ridge. `hipL` and `hipR` are hips at the ends, as { z, x }: how high the wall goes there, and where the ridge starts. A full hip has the z of the eaves. It fills the gables too, in the wall's color. Returns F and B, the heights over the front and the back, and atF and atB, the y at a height. */
  const saddle = ({ x0, x1, front, back, top, hipL, hipR, wall: color, tile, tileBack = tile, tileHip = tile, base = Math.min(front[1], back[1]) - 0.2 }) => {
    const [m, z] = top, F = line(front, top), B = line(top, back), atF = (h) => front[0] + ((h - front[1]) * (m - front[0])) / (z - front[1]), atB = (h) => back[0] - ((h - back[1]) * (back[0] - m)) / (z - back[1]);
    const side = (foot, at, up, c) => plane([[x0, foot[0]], [x1, foot[0]], ...(hipR && hipR.z > foot[1] + 0.05 ? [[x1, at(hipR.z)]] : []), [hipR ? hipR.x : x1, m], [hipL ? hipL.x : x0, m], ...(hipL && hipL.z > foot[1] + 0.05 ? [[x0, at(hipL.z)]] : [])], base, ([, y]) => up(y), color, c);
    side(front, atF, F, tile); side(back, atB, B, tileBack);
    for (const [hip, x] of [[hipL, x0], [hipR, x1]]) if (hip) plane([[x, atF(hip.z)], [x, atB(hip.z)], [hip.x, m]], base, ([px]) => hip.z + ((px - x) * (z - hip.z)) / (hip.x - x), color, tileHip);
    return { F, B, atF, atB };
  };

  /** A dormer with a gable to the street. `at` says at which y the main roof has a given height, so it is the atF of a saddle. `y` is where its face stands. Returns its face as a wall, with u from its left edge. */
  const dormer = ({ at, x0, x1, y, foot, eaves, top, wall: color, side = color, tile, out = 0.15, over = 0.12, edge = "#5c5a58" }) => {
    const m = (x0 + x1) / 2; block(x0, x1, y, Math.max(y + 0.3, at(eaves)), foot ?? eaves - 2, eaves, side);
    for (const x of [x0 - over, x1 + over]) facet([[x, y - out, eaves - 0.06], [m, y - out, top], [m, at(top) + 0.15, top], [x, at(eaves) + 0.15, eaves - 0.06]], eaves - 0.2, edge, tile);
    const f = wall([x0, y], [x1, y]), w = f.long; f.shape([[0, eaves], [w / 2, top - 0.12], [w, eaves]], foot ?? eaves - 1.4, out + 0.02, color); return f;
  };
  /** A dormer with one flat roof that leans to the street. Returns its face as a wall. */
  const shed = ({ at, x0, x1, y, foot, eaves, top, wall: color, side = color, tile, out = 0.2, over = 0.12 }) => {
    const deep = at(top); block(x0, x1, y, at(eaves) + 0.1, foot ?? eaves - 1.6, eaves, side);
    plane([[x0 - over, y - out], [x1 + over, y - out], [x1 + over, deep], [x0 - over, deep]], eaves - 0.12, ([, v]) => eaves + ((v - y + out) * (top - eaves)) / (deep - y + out), side, tile); return Object.assign(wall([x0, y], [x1, y]), {});
  };
  /** The gutter along the eaves, seen as a thin ledge. */
  const gutter = (x0, x1, y, z, color = ZINC) => block(x0, x1, y - 0.1, y + 0.04, z - 0.1, z + 0.02, color);
  return { ...b, wall, saddle, dormer, shed, gutter };
}
