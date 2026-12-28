// Parts for the houses of Oelde's newer residential streets, on top of those in oelde-strassen.mjs: flush windows with roller shutters, pyramid roofs with wide eaves, solar panels and flat garages.
// A house has its own grid: x runs along its front from left to right as seen from the street, and y into the house. Heights count from its floor.
import { house, LOD2, shade, ZINC } from "./oelde-strassen.mjs";

const { abs, ceil, max, min } = Math;

export const ANTHRACITE = "#3d4145", ROOF = "#42444a", WHITE = "#eceae4", STEEL = "#b9bdc0";
/** The state's aerial photo of March 2026, which shows the roofs with their panels and the gardens. */
export const AERIAL = "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0";
export const sources = (id) => [`https://www.openstreetmap.org/way/${id}`, LOD2, AERIAL];
/** What the notes of every one of these houses say, and then what is estimated at this one. */
export const notes = (estimated) => `Outline from OpenStreetMap. The roof and its height follow the state's 3D model LoD2, and chimneys, roof windows and solar panels its aerial photo of March 2026 (Geobasis NRW). No published height was found, so none is given as a fact. The walls follow a private recording from the street in December 2026, which isn't published: windows and doors are right to about 20 cm. Estimated: ${estimated}.`;

/** A height on a sloping face, moved `by` meters up. */
export const over = (up, by) => (p) => up(p) + by;

export function home(east, north, turn) {
  const b = house(east, north, turn), { block, chimney, facet, pane, plane, saddle } = b;

  const wall = (p, q) => {
    const f = b.wall(p, q), { verge } = f;
    /** The same edge of a roof, in steps so small that they don't show from the sidewalk. */
    f.verge = (spots, out, color, tile, more) => verge(spots, out, color, tile, { step: 0.05, ...more });
    /** A window from `u0` to `u1` in a dark frame, with a thin ledge. */
    f.glass = (u0, u1, z0, z1, { ledge = shade(ANTHRACITE, -8), ...o } = {}) => { f.win((u0 + u1) / 2, u1 - u0, z0, z1, { cols: 1, frame: ANTHRACITE, t: 0.07, ...o }); if (ledge) f.box(u0 - 0.05, u1 + 0.05, z0 - 0.05, z0, 0.09, ledge); };
    /** A window whose roller shutter is down. */
    f.shut = (u0, u1, z0, z1, color, { frame = shade(color, -70), ledge = frame } = {}) => { f.box(u0, u1, z0, z1, 0.02, frame); f.box(u0 + 0.04, u1 - 0.04, z0, z1 - 0.04, 0.04, color); f.rows(u0 + 0.04, u1 - 0.04, z0, z1 - 0.04, 0.3, shade(color, -16), { d: 0.048, high: 0.03 }); if (ledge) f.box(u0 - 0.05, u1 + 0.05, z0 - 0.06, z0, 0.09, ledge); };
    /** A plain leaf with a long handle, as on newer front doors. */
    f.entry = (u0, u1, z0, z1, color, { handle = u0 + 0.16 } = {}) => { f.box(u0, u1, z0, z1, 0.03, shade(color, -18)); f.box(u0 + 0.06, u1 - 0.06, z0 + 0.02, z1 - 0.06, 0.05, color); f.box(handle - 0.02, handle + 0.02, z0 + 0.35, z1 - 0.35, 0.11, STEEL); };
    /** A dish for television. */
    f.dish = (u, z, r = 0.42, d = 0) => { f.disc(u, z, r, d + 0.05, "#a9adaf", 6); f.box(u - 0.03, u + 0.03, z - r - 0.5, z, d, ZINC); };
    return f;
  };

  /**
   * A pyramid roof with wide eaves. `low` is the height of its edge, `out` how far that stands out over the walls and `top` the tip as [x, y, z]. The walls end at `under`.
   * Returns the height over each side by its letter: `S` is the side at x0, `E` the front at y0, `N` the side at x1 and `W` the back.
   */
  const pyramid = ({ x0, x1, y0, y1, out, low, under, top, tile = ROOF, soffit = WHITE, fascia = "#5b5f63", gutter = "#7d8285" }) => {
    const [a, c, d, e] = [x0 - out, x1 + out, y0 - out, y1 + out], base = under + 0.05, face = (p, q) => facet([[...p, low], [...q, low], top], base, fascia, tile);
    block(a + 0.03, c - 0.03, d + 0.03, e - 0.03, under, base + 0.03, soffit);
    for (const [g, h, i, j] of [[a - 0.1, a, d - 0.1, e + 0.1], [c, c + 0.1, d - 0.1, e + 0.1], [a, c, d - 0.1, d], [a, c, e, e + 0.1]]) block(g, h, i, j, low - 0.12, low - 0.01, gutter);
    return { S: face([a, e], [a, d]), E: face([a, d], [c, d]), N: face([c, d], [c, e]), W: face([c, e], [a, e]) };
  };

  /**
   * Rows of solar panels on a sloping face. The viewer draws rows of tiles on any slope that rises by more than 0.7 m, so a panel is made of pieces that rise less. `along` is the axis that a row runs along, "x" or "y". Each row is [from, to, foot, head, count]: where it starts and ends along that axis, where it lies across it, and how many panels it has.
   */
  const panels = (up, along, rows, { color = "#3a4047", lift = 0.12, gap = 0.03 } = {}) => {
    const spot = (u, v) => (along === "x" ? [u, v] : [v, u]);
    for (const [from, to, foot, head, count] of rows) {
      const parts = max(1, ceil(abs(up(spot(from, head)) - up(spot(from, foot))) / 0.65)), cut = (k) => foot + ((head - foot) * k) / parts;
      for (let i = 0; i < count; i++) for (let k = 0; k < parts; k++) { const [p, q] = [from + ((to - from) * i) / count + gap, from + ((to - from) * (i + 1)) / count - gap]; plane([spot(p, cut(k)), spot(q, cut(k)), spot(q, cut(k + 1)), spot(p, cut(k + 1))], null, over(up, lift), "#23272c", color); }
    }
  };

  /** A flat building, such as a garage, with a thin edge around its roof. */
  const flat = (x0, x1, y0, y1, z0, z1, color, { edge = ANTHRACITE, band = 0.12, roof = "#8b8a86", out = 0.03 } = {}) => { block(x0, x1, y0, y1, z0, z1 - band, color); block(x0 - out, x1 + out, y0 - out, y1 + out, z1 - band, z1, edge, { roofColor: roof }); };

  /** A roof with its ridge along x and plain gables, whose edges stand out by `over`, with the eaves at both feet standing out by `eaves`. Returns the same as `saddle`. */
  const ridge = ({ edge = ANTHRACITE, over: out = 0.06, eaves = 0.12, gutter = "#7d8285", ...o }) => {
    const r = saddle(o), { x0, x1, front, back, top, tile } = o;
    for (const [y, up, s] of [[front[0], r.F, -1], [back[0], r.B, 1]]) {
      const [near, far] = [min(y, y + s * eaves), max(y, y + s * eaves)], z = up(y + s * eaves), at = s < 0 ? near - 0.11 : far;
      plane([[x0, near], [x1, near], [x1, far], [x0, far]], null, ([, v]) => up(v), edge, tile); block(x0 - out, x1 + out, at, at + 0.11, z - 0.18, z - 0.06, gutter);
    }
    const spots = [[front[0] - eaves, r.F(front[0] - eaves)], top, [back[0] + eaves, r.B(back[0] + eaves)]];
    wall([x1, 0], [x1, 1]).verge(spots, out, edge, tile); wall([x0, 0], [x0, -1]).verge(spots.map(([y, z]) => [-y, z]).reverse(), out, edge, tile);
    return r;
  };
  return { ...b, wall, pyramid, panels, flat, ridge, chimney, pane };
}
