// Parts for the houses of Oelde's newer residential streets, on top of those in oelde-strassen.mjs: flush windows with roller shutters, pyramid roofs with wide eaves, solar panels and flat garages.
// A house has its own grid: x runs along its front from left to right as seen from the street, and y into the house. Heights count from its floor.
import { house, shade, sources, ZINC } from "./oelde-strassen.mjs";
import { rect } from "./oelde-tools.mjs";

const { abs, ceil, max, min } = Math;

export const ANTHRACITE = "#3d4145", ROOF = "#42444a", STEEL = "#b9bdc0";
const GUTTER = "#7d8285";
/** The state's aerial photo of March 2026, which shows the roofs with their panels and the gardens. */
const AERIAL = "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0";

/**
 * The homes of one street. `plan` has the grid of each by its number: the corner it starts at on the state's grid, the turn of its x axis, and its floor in meters above the sea. `walls` is the sentence for the notes that says what the walls are drawn after.
 * Returns a function that starts the house with a number, and `done` at its end gives what its file in buildings/ says. They are private homes, so they are only called "Haus" and "Garage".
 */
export const street = (plan, walls) => (n) => {
  const [east, north, turn, zero] = plan[n], b = home(east, north, turn);
  const said = (estimated) => `Outline from OpenStreetMap. The roof and its height follow the state's 3D model LoD2, and chimneys, roof windows and solar panels its aerial photo of March 2026 (Geobasis NRW). No published height was found, so none is given as a fact. ${walls} Estimated: ${estimated}.`;
  return { ...b, done: (id, estimated, name = "Haus") => ({ id: `w${id}`, zero, name, shapeSources: [...sources(id), AERIAL], notes: said(estimated), sections: b.out }) };
};

function home(east, north, turn) {
  const b = house(east, north, turn), { add, block, plane, roof, saddle } = b;

  const wall = (p, q) => {
    const f = b.wall(p, q), { verge } = f;
    /** The same edge of a roof, in steps so small that they don't show from the sidewalk. */
    f.verge = (spots, out, color, tile, { step = 0.05, ...more } = {}) => verge(spots, out, color, tile, { step, ...more });
    /** A window from `u0` to `u1` in a dark frame, with a thin ledge. */
    f.glass = (u0, u1, z0, z1, { ledge = shade(ANTHRACITE, -8), ...o } = {}) => { f.win((u0 + u1) / 2, u1 - u0, z0, z1, { cols: 1, frame: ANTHRACITE, t: 0.07, ...o }); if (ledge) f.box(u0 - 0.05, u1 + 0.05, z0 - 0.05, z0, 0.09, ledge); };
    /** The same window at several places, each `w` wide. */
    f.each = (us, w, z0, z1, o) => { for (const u of us) f.glass(u, u + w, z0, z1, o); };
    /** A long window with `panes` of any width, as [from, to], such as one that runs around a corner. */
    f.band = (u0, u1, z0, z1, { panes = [[u0 + 0.07, u1 - 0.07]], glass = "#59636b", ledge = ANTHRACITE } = {}) => { f.box(u0, u1, z0, z1, 0.03, ANTHRACITE); for (const [p, q] of panes) f.box(p, q, z0 + 0.07, z1 - 0.07, 0.05, glass, { windows: "glass" }); if (ledge) f.box(u0 - 0.06, u1 + 0.06, z0 - 0.08, z0, 0.1, ledge); };
    /** A window whose roller shutter is down. */
    f.shut = (u0, u1, z0, z1, color, { frame = shade(color, -70), ledge = frame } = {}) => { f.box(u0, u1, z0, z1, 0.02, frame); f.box(u0 + 0.04, u1 - 0.04, z0, z1 - 0.04, 0.04, color); f.rows(u0 + 0.04, u1 - 0.04, z0, z1 - 0.04, 0.3, shade(color, -16), { d: 0.048, high: 0.03 }); if (ledge) f.box(u0 - 0.05, u1 + 0.05, z0 - 0.06, z0, 0.09, ledge); };
    /** A plain leaf with a long handle, as on newer front doors. */
    f.entry = (u0, u1, z0, z1, color, { handle = u0 + 0.16 } = {}) => { f.box(u0, u1, z0, z1, 0.03, shade(color, -18)); f.box(u0 + 0.06, u1 - 0.06, z0 + 0.02, z1 - 0.06, 0.05, color); f.box(handle - 0.02, handle + 0.02, z0 + 0.35, z1 - 0.35, 0.11, STEEL); };
    /** A dish for television. */
    f.dish = (u, z, r = 0.42, d = 0) => { f.disc(u, z, r, d + 0.05, "#a9adaf", 6); f.box(u - 0.03, u + 0.03, z - r - 0.5, z, d, ZINC); };
    return f;
  };
  /** The four walls around a block: the front, the right one, the back and the left one. */
  const sides = (x0, x1, y0, y1) => rect(x0, x1, y0, y1).map((p, i, all) => wall(p, all[(i + 1) % 4]));

  /** Something smooth on a slope, such as glass. The viewer draws rows of tiles on a slope that rises by more than 0.7 m (`below + above` in engine/shaders.ts), so this is made of pieces that rise less. */
  const smooth = (x0, x1, y0, y1, up, side, top) => {
    const o = up([x0, y0]), [dx, dy] = [abs(up([x1, y0]) - o), abs(up([x0, y1]) - o)], n = max(1, ceil(max(dx, dy) / 0.65)), cuts = (a, c) => Array.from({ length: n }, (_, k) => [a + ((c - a) * k) / n, a + ((c - a) * (k + 1)) / n]);
    for (const [p, q] of dx > dy ? cuts(x0, x1) : cuts(y0, y1)) plane(dx > dy ? rect(p, q, y0, y1) : rect(x0, x1, p, q), null, up, side, top);
  };
  /** A roof window, lying a little over the tiles. */
  const pane = (x0, x1, y0, y1, up, { frame = "#54595c", glass = "#93a3ae" } = {}) => { smooth(x0, x1, y0, y1, (p) => up(p) + 0.07, frame, frame); smooth(x0 + 0.09, x1 - 0.09, y0 + 0.09, y1 - 0.09, (p) => up(p) + 0.1, frame, glass); };
  /**
   * Rows of solar panels on a sloping face. `along` is the axis that a row runs along, "x" or "y". Each row is [from, to, foot, head, count]: where it starts and ends along that axis, where it lies across it, and how many panels it has.
   */
  const panels = (up, along, rows, { color = "#3a4047", lift = 0.12, gap = 0.03 } = {}) => {
    for (const [from, to, foot, head, count] of rows) for (let i = 0; i < count; i++) {
      const [p, q] = [from + ((to - from) * i) / count + gap, from + ((to - from) * (i + 1)) / count - gap];
      smooth(...(along === "x" ? [p, q, foot, head] : [foot, head, p, q]), (s) => up(s) + lift, "#23272c", color);
    }
  };

  /** The part of a roof that stands `out` past the wall at `foot`, with its gutter. `out` is negative toward smaller numbers. The wall runs along `axis` from `from` to `to`, and `up` is the roof's height across it. */
  const eave = (axis, [from, to], foot, out, up, edge, tile, { gutter = GUTTER, ends = [from, to] } = {}) => {
    const end = foot + out, turned = (a, c, p, q) => (axis === "x" ? [a, c, p, q] : [p, q, a, c]), g = out < 0 ? end - 0.11 : end;
    plane(rect(...turned(from, to, min(foot, end), max(foot, end))), null, (p) => up(p[axis === "x" ? 1 : 0]), edge, tile);
    if (gutter) block(...turned(...ends, g, g + 0.11), up(end) - 0.17, up(end) - 0.05, gutter);
  };
  /** A roof with its ridge along x and plain gables, whose edges stand out by `over`, with the eaves at both feet standing out by `eaves`. Its walls go down to `base`. Returns the same as `saddle`. */
  const ridge = ({ x0, x1, front, back, top, base = min(front[1], back[1]) - 0.2, wall: color, tile, edge = ANTHRACITE, over = 0.06, eaves = 0.12, step }) => {
    // An edge that hardly stands out is a smooth band on the gable, with the wall in front of it. A wider one goes in small steps.
    const slim = over < 0.1, deep = slim ? 0.07 : 0, r = saddle({ x0: x0 + deep, x1: x1 - deep, front, back, top, wall: color, tile, base });
    eave("x", [x0, x1], front[0], -eaves, r.F, edge, tile, { ends: [x0 - over, x1 + over] }); eave("x", [x0, x1], back[0], eaves, r.B, edge, tile, { ends: [x0 - over, x1 + over] });
    const spots = slim ? [front, top, back] : [[front[0] - eaves, r.F(front[0] - eaves)], top, [back[0] + eaves, r.B(back[0] + eaves)]];
    for (const [f, line] of [[wall([x1 - deep, 0], [x1 - deep, 1]), spots], [wall([x0 + deep, 0], [x0 + deep, -1]), spots.map(([y, z]) => [-y, z]).reverse()]]) if (slim) f.gable(line, base, color, edge, { thick: 0.16 }); else f.verge(line, over, edge, tile, { step });
    return r;
  };
  /** A roof with its ridge along y and gables at `y0` and `y1`, whose edges and eaves stand out in the same way. Returns the same as `roof`. */
  const gabled = ({ y0, y1, left, right, top, wall: color, tile, edge = ANTHRACITE, over, eaves, gutter, under }) => {
    const r = roof({ y0, y1, left, right, top, wall: color, tile }), spots = [[left[0] - eaves, r.L(left[0] - eaves)], top, [right[0] + eaves, r.R(right[0] + eaves)]], ends = [y0 - over, y1 + over];
    eave("y", [y0, y1], left[0], -eaves, r.L, edge, tile, { gutter, ends }); eave("y", [y0, y1], right[0], eaves, r.R, edge, tile, { gutter, ends });
    // Nobody sees the back from the street, so larger steps do there.
    wall([0, y0], [1, y0]).verge(spots, over, edge, tile, { under }); wall([0, y1], [-1, y1]).verge(spots.map(([x, z]) => [-x, z]).reverse(), over, edge, tile, { under, step: 0.1 });
    return r;
  };
  /**
   * A pyramid roof with wide eaves over the walls between x0 and x1 and y0 and y1. `low` is the height of its edge, `out` how far that stands out and `top` the height of its tip. The walls end at `under`.
   * Returns the height over each side, at a spot [x, y]: `L` is the side at x0, `F` the front at y0, `R` the side at x1 and `B` the back.
   */
  const pyramid = ({ x0, x1, y0, y1, out, low, under, top, tile = ROOF, soffit = "#eceae4", fascia = "#5b5f63" }) => {
    const [a, c, d, e] = [x0 - out, x1 + out, y0 - out, y1 + out], from = (at, half) => (v) => low + ((top - low) * abs(v - at)) / half, [across, deep] = [(c - a) / 2, (e - d) / 2], [L, R, F, B] = [from(a, across), from(c, across), from(d, deep), from(e, deep)];
    block(a + 0.03, c - 0.03, d + 0.03, e - 0.03, under, under + 0.08, soffit); add(rect(a, c, d, e), under + 0.05, top, fascia, { roof: "pointed", rise: top - low, roofColor: tile });
    for (const [g, h, i, j] of [[a - 0.1, a, d - 0.1, e + 0.1], [c, c + 0.1, d - 0.1, e + 0.1], [a, c, d - 0.1, d], [a, c, e, e + 0.1]]) block(g, h, i, j, low - 0.12, low - 0.01, GUTTER);
    return { L: ([x]) => L(x), R: ([x]) => R(x), F: ([, y]) => F(y), B: ([, y]) => B(y) };
  };

  /** A flat building, such as a garage, with a thin edge around its roof. */
  const flat = (x0, x1, y0, y1, z0, z1, color, { edge = ANTHRACITE, band = 0.12, roof = "#8b8a86", out = 0.03 } = {}) => { block(x0, x1, y0, y1, z0, z1 - band, color); block(x0 - out, x1 + out, y0 - out, y1 + out, z1 - band, z1, edge, { roofColor: roof }); };
  return { ...b, wall, sides, pane, panels, eave, ridge, gabled, pyramid, flat };
}
