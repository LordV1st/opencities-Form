// Parts that the old houses around Oelde's market square share: windows, timber frames, roofs with half hips, shop fronts, dormers and chimneys.
// A house has its own grid: x runs along its front from left to right as seen from the street, and y into the house. So its front is wall([0, 0], [wide, 0]).
import { building, commons } from "./oelde-tools.mjs";

const { abs, ceil, max, min } = Math;
export const SASH = "#f1f1ed", PANE = "#46515b", ZINC = "#6d7174", BOARD = "#5a4238", SHUT = "#dcdcd7";

/** The sources that every one of these houses has besides its photos. */
export const MESH = "https://www.opengeodata.nrw.de/produkte/geobasis/3dg/";
export const sources = (id, ...photos) => [...photos.map((p) => commons(p)), `https://www.openstreetmap.org/way/${id}`, MESH];
export const HEIGHTS = "No published height was found, so none is given as a fact. Heights and the roof are measured in the state's 3D mesh of June 2024 (Geobasis NRW).";

/** A straight line through two spots, as a height at x. */
export const line = ([x0, z0], [x1, z1]) => (x) => z0 + ((x - x0) * (z1 - z0)) / (x1 - x0);

export function house(east, north, turn) {
  const b = building(east, north, turn), { plane: whole, block, add, ring } = b;

  /** A flat sloping roof. A section leans toward a whole number of degrees, which would tilt a long roof by up to 20 centimeters, so a long one is cut into pieces of 4 meters across the slope. The pieces between its two ends have walls in the color of the tiles, so no seam shows. */
  const plane = (spots, base, up, color, tile) => {
    const [x, y] = spots[0], o = up([x, y]), g = [up([x + 1, y]) - o, up([x, y + 1]) - o], steep = Math.hypot(...g), n = spots.length, turns = spots.map(([ax, ay], i) => { const [bx, by] = spots[(i + 1) % n], [cx, cy] = spots[(i + 2) % n]; return (bx - ax) * (cy - by) - (by - ay) * (cx - bx); });
    const t = [-g[1] / steep, g[0] / steep], along = spots.map((p) => p[0] * t[0] + p[1] * t[1]), from = min(...along), to = max(...along);
    if (steep < 0.05 || to - from < 4 || (turns.some((v) => v > 1e-6) && turns.some((v) => v < -1e-6))) return whole(spots, base, up, color, tile);
    const parts = ceil((to - from - 0.6) / 4), cuts = [from, ...Array.from({ length: parts + 1 }, (_, i) => from + 0.3 + ((to - from - 0.6) * i) / parts), to], low = min(...spots.map(up));
    for (let i = 0; i + 1 < cuts.length; i++) {
      let piece = spots;
      for (const [edge, sign] of [[cuts[i], 1], [cuts[i + 1], -1]]) { const inside = (p) => sign * (p[0] * t[0] + p[1] * t[1] - edge); piece = piece.flatMap((p, k) => { const q = piece[(k + 1) % piece.length], [a, c] = [inside(p), inside(q)], cut = a / (a - c); return [...(a >= -1e-9 ? [p] : []), ...(a * c < -1e-9 ? [[p[0] + (q[0] - p[0]) * cut, p[1] + (q[1] - p[1]) * cut]] : [])]; }); }
      const end = !i || i + 2 === cuts.length, size = abs(piece.reduce((sum, [px, py], k) => { const [qx, qy] = piece[(k + 1) % piece.length]; return sum + px * qy - qx * py; }, 0));
      if (size > 0.05) whole(piece, base, end ? (p) => up(p) - 0.02 : up, end || base == null || low - base > 0.5 ? color : tile, tile);
    }
  };

  /** What every wall of these houses can do, on top of what a wall does anyway. */
  const wall = (p, q) => {
    const f = b.wall(p, q);
    /** A window in the middle of `u`. `cols` and `rows` are its panes, and `bar` is how much of its height is over the crossbar. `sur` is a surround that stands out, so the window sits deeper. `shut` is how far its shutter is down. */
    f.win = (u, w, z0, z1, { cols = 2, rows = 1, bar = 0, frame = SASH, pane = PANE, d = 0.02, t = 0.065, sur, st = 0.16, sd = 0.1, top = st, sill, sillColor = sur, shut = 0, shutter = SHUT, arch = 0 } = {}) => {
      if (arch && sur) { f.arch(u, w + 2 * st, z0, z1 - arch, z1 + top, sd, sur, { n: 10 }); d = max(d, sd + 0.012); }
      if (arch) f.arch(u, w, z0, z1 - arch, z1, d, frame, { n: 10 }); else f.box(u - w / 2, u + w / 2, z0, z1, d, frame);
      const cut = z1 - arch * 0.8 - (z1 - z0) * bar, parts = bar ? [[z0 + t, cut - t / 2, rows], [cut + t / 2, z1 - t - arch * 0.55, 1]] : [[z0 + t, z1 - t - arch * 0.55, rows]], down = z1 - (z1 - z0) * shut, wide = (w - t * (cols + 1)) / cols;
      if (shut) f.box(u - w / 2 + t / 2, u + w / 2 - t / 2, down, z1 - 0.02, d + 0.035, shutter);
      for (const [a, c, n] of parts) for (let r = 0; r < n; r++) {
        const h = (c - a - 0.035 * (n - 1)) / n, y0 = a + r * (h + 0.035), y1 = min(y0 + h, down - 0.02);
        if (y1 - y0 > 0.06) for (let i = 0; i < cols; i++) f.box(u - w / 2 + t + i * (wide + t), u - w / 2 + t + i * (wide + t) + wide, y0, y1, d + 0.022, pane, { windows: "glass" });
      }
      if (sur && !arch) {
        for (const s of [-1, 1]) f.box(u + (s * (w + st)) / 2 - st / 2, u + (s * (w + st)) / 2 + st / 2, z0, z1, sd, sur);
        f.box(u - w / 2 - st, u + w / 2 + st, z1, z1 + top, sd, sur);
      }
      if (sill) f.box(u - w / 2 - st - 0.06, u + w / 2 + st + 0.06, z0 - 0.13, z0, sd + 0.09, sillColor);
    };
    /** A shop front: panes from wall to wall in thin frames. */
    f.shop = (u0, u1, z0, z1, { n = 1, frame = "#3b3d3e", pane = "#3d464d", d = 0.02, t = 0.08, over = 0 } = {}) => {
      f.box(u0, u1, z0, z1, d, frame);
      const w = (u1 - u0 - t * (n + 1)) / n;
      for (let i = 0; i < n; i++) for (const [a, c] of over ? [[z0 + t, z1 - over - t / 2], [z1 - over + t / 2, z1 - t]] : [[z0 + t, z1 - t]]) f.box(u0 + t + i * (w + t), u0 + t + i * (w + t) + w, a, c, d + 0.022, pane, { windows: "glass" });
    };
    /** A door with panels. */
    f.door = (u, w, z0, z1, color, { pane, d = 0.03, over = 0, leaves = 1, panel = color } = {}) => {
      f.box(u - w / 2, u + w / 2, z0, z1, d, color);
      if (over) f.box(u - w / 2 + 0.07, u + w / 2 - 0.07, z1 - over, z1 - 0.07, d + 0.022, PANE, { windows: "glass" });
      for (let i = 0; i < leaves; i++) { const a = u - w / 2 + (i * w) / leaves + 0.09, c = u - w / 2 + ((i + 1) * w) / leaves - 0.09, high = z1 - over - 0.1; f.box(a, c, z0 + (high - z0) * 0.45, high - 0.05, d + 0.022, pane ?? panel, pane && { windows: "glass" }); f.box(a, c, z0 + 0.14, z0 + (high - z0) * 0.38, d + 0.022, panel); }
    };
    /** Timber: upright posts as [u, z0, z1], rails as [z, u0, u1] and braces as [u0, z0, u1, z1]. */
    f.timber = ({ posts = [], rails = [], braces = [] }, color, { w = 0.17, h = 0.15, d = 0.03 } = {}) => {
      for (const [u, z0, z1, wide = w] of posts) f.box(u - wide / 2, u + wide / 2, z0, z1, d, color);
      for (const [z, u0, u1, high = h] of rails) f.box(u0, u1, z - high / 2, z + high / 2, d + 0.008, color);
      for (const [u0, z0, u1, z1, thick = 0.14] of braces) f.bar(u0, z0, u1, z1, thick, d - 0.006, color, { step: 0.16 });
    };
    /** The edge of a roof that reaches `out` over a gable, along a line of spots [u, z]: tiles on top, a board at the front, and wood under the part between it and the wall. A section can only slope along its top, so the board's lower edge goes in small steps. */
    f.verge = (spots, out, color, tile, { thick = 0.24, step = 0.1, lift = 0.06, under = color } = {}) => {
      const strip = (u0, z0, u1, z1, near, far, high, jump, c) => {
        const n = max(1, ceil(abs(z1 - z0) / jump)), up = z1 > z0 ? -1 : 1, t = [f.at(1, 0)[0] - f.at(0, 0)[0], f.at(1, 0)[1] - f.at(0, 0)[1]];
        for (let i = 0; i < n; i++) {
          const [p, q] = [u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n], [a, c1] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n], ring4 = [f.at(p, far), f.at(q, far), f.at(q, near), f.at(p, near)];
          add(ring4, min(a, c1) + lift - high, max(a, c1) + lift, c, abs(a - c1) < 0.02 ? { roofColor: tile } : { roof: "slope", rise: abs(a - c1), toward: [t[0] * up, t[1] * up], roofColor: tile });
        }
      };
      for (let i = 0; i + 1 < spots.length; i++) {
        const [[u0, z0], [u1, z1]] = [spots[i], spots[i + 1]];
        if (out > 0.35) { strip(u0, z0, u1, z1, 0, out - 0.08, 0.1, step * 2.4, under); strip(u0, z0, u1, z1, out - 0.08, out, thick, step, color); } else strip(u0, z0, u1, z1, -0.05, out, thick, step, color);
      }
    };
    /** A gable whose wall ends in a smooth edge: the edge's color all over, and the wall's in front of it, `thick` lower. */
    f.gable = (spots, z0, wallColor, edge, { d = 0.05, thick = 0.2, back } = {}) => { const more = back === undefined ? undefined : { back }, low = min(...spots.map((p) => p[1])) - thick; f.shape(spots, low - z0 > 0.1 ? max(z0 + 0.05, low - 0.4) : z0, d, edge, more); f.shape(spots.map(([u, z]) => [u, z - thick]), z0, d + 0.02, wallColor, more); };
    /** The outline of a gable, with a flat top edge over each stretch between two spots. */
    f.shape = (spots, z0, d, color, more) => { for (let i = 0; i + 1 < spots.length; i++) if (spots[i + 1][0] - spots[i][0] > 0.03) f.lean(spots[i][0], spots[i + 1][0], z0, spots[i][1], spots[i + 1][1], d, color, more); };
    /** An awning, highest at the wall. */
    f.awning = (u0, u1, z, out, color, { drop = 0.45, front = 0.18, edge = color } = {}) => { f.cap(u0, u1, z - drop, z, out, color); f.box(u0, u1, z - drop - front, z - drop, out, edge, { back: out - 0.05 }); };
    f.pipe = (u, z0, z1, color = ZINC, d = 0.12) => add(ring(...f.at(u, d), 0.06, 6), z0, z1, color);
    /** Raised letters. Each is drawn in a box one high, from strokes. */
    f.letters = (text, u, z, high, color, { d = 0.05, back, wide = 0.62, thick = high * 0.13 } = {}) => {
      let x = u;
      for (const c of text) { const strokes = LETTERS[c]; for (const [x0, y0, x1, y1] of strokes ?? []) f.bar(x + x0 * high * wide, z + y0 * high, x + x1 * high * wide, z + y1 * high, thick, d, color, { step: 1, back }); x += high * wide * (strokes ? (NARROW.has(c) ? 0.55 : 1.3) : 0.6); }
      return x;
    };
    return f;
  };

  /** A flat face of a roof through corners [x, y, z], where the first three say how it leans. */
  const facet = (spots, base, color, tile) => {
    const [[x0, y0, z0], [x1, y1, z1], [x2, y2, z2]] = spots, e = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0), gx = ((z1 - z0) * (y2 - y0) - (z2 - z0) * (y1 - y0)) / e, gy = ((z2 - z0) * (x1 - x0) - (z1 - z0) * (x2 - x0)) / e, up = ([x, y]) => z0 + (x - x0) * gx + (y - y0) * gy;
    plane(spots.map(([x, y]) => [x, y]), base, up, color, tile);
    return up;
  };
  /** A roof with its ridge along y and gables at `y0` and `y1`. `left` and `right` are its feet as [x, z], and `top` is the ridge. `front` and `back` are half hips, as { z, y }: how high the gable's wall goes, and where the ridge starts. It fills the gable too, in the wall's color. */
  const roof = ({ y0, y1, left, right, top, front, back, wall: color, tile, tileRight = tile, tileHip = tile, base = min(left[1], right[1]) - 0.2 }) => {
    const [m, z] = top, L = line(left, top), R = line(top, right), atL = (h) => left[0] + ((h - left[1]) * (m - left[0])) / (z - left[1]), atR = (h) => right[0] - ((h - right[1]) * (right[0] - m)) / (z - right[1]);
    const ends = [[front, y0], [back, y1]].map(([hip, y]) => (hip ? { l: atL(hip.z), r: atR(hip.z), y, ridge: hip.y, z: hip.z } : { l: m, r: m, y, ridge: y }));
    const side = (foot, k, up, c) => plane([[foot, y0], ...(front ? [[ends[0][k], y0]] : []), [m, ends[0].ridge], [m, ends[1].ridge], ...(back ? [[ends[1][k], y1]] : []), [foot, y1]], base, ([x]) => up(x), color, c);
    side(left[0], "l", L, tile); side(right[0], "r", R, tileRight);
    for (const e of ends) if (e.z) plane([[e.l, e.y], [e.r, e.y], [m, e.ridge]], base, ([, y]) => e.z + ((y - e.y) * (z - e.z)) / (e.ridge - e.y), color, tileHip);
    return { L, R, atL, atR, at: (x) => (x < m ? L(x) : R(x)), ends };
  };
  /** A roof window, lying a little over the tiles. */
  const pane = (x0, x1, y0, y1, up, { frame = "#54595c", glass = "#93a3ae" } = {}) => { plane([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], null, (p) => up(p) + 0.07, frame, frame); plane([[x0 + 0.09, y0 + 0.09], [x1 - 0.09, y0 + 0.09], [x1 - 0.09, y1 - 0.09], [x0 + 0.09, y1 - 0.09]], null, (p) => up(p) + 0.1, frame, glass); };
  const chimney = (x, y, w, d, z0, z1, color, cap = "#55565a") => { block(x - w / 2, x + w / 2, y - d / 2, y + d / 2, z0, z1 - 0.12, color); block(x - w / 2 - 0.06, x + w / 2 + 0.06, y - d / 2 - 0.06, y + d / 2 + 0.06, z1 - 0.18, z1, cap); };
  return { ...b, plane, wall, facet, roof, pane, chimney };
}

const NARROW = new Set(["I", "i", "l", ".", "'"]);
/** Letters as strokes [x0, y0, x1, y1], one high and one wide. */
const LETTERS = {
  A: [[0.08, 0, 0.08, 0.85], [0.92, 0, 0.92, 0.85], [0.18, 0.94, 0.82, 0.94], [0, 0.42, 1, 0.42]], E: [[0.08, 0, 0.08, 1], [0, 0.94, 0.95, 0.94], [0, 0.5, 0.8, 0.5], [0, 0.06, 0.95, 0.06]], K: [[0.08, 0, 0.08, 1], [0.12, 0.45, 0.9, 1], [0.35, 0.6, 0.95, 0]], L: [[0.08, 0, 0.08, 1], [0, 0.06, 0.9, 0.06]],
  M: [[0.08, 0, 0.08, 1], [0.92, 0, 0.92, 1], [0, 0.94, 1, 0.94], [0.5, 0.4, 0.5, 1]], N: [[0.08, 0, 0.08, 1], [0.12, 1, 0.88, 0], [0.92, 0, 0.92, 1]], R: [[0.08, 0, 0.08, 1], [0, 0.94, 0.85, 0.94], [0, 0.5, 0.85, 0.5], [0.87, 0.5, 0.87, 0.98], [0.4, 0.5, 0.95, 0]],
  e: [[0.08, 0.05, 0.08, 0.68], [0.05, 0.64, 0.9, 0.64], [0.05, 0.36, 0.9, 0.36], [0.88, 0.36, 0.88, 0.68], [0.05, 0.05, 0.9, 0.05]], k: [[0.08, 0, 0.08, 1], [0.12, 0.3, 0.8, 0.68], [0.35, 0.42, 0.85, 0]], l: [[0.08, 0, 0.08, 1]], m: [[0.08, 0, 0.08, 0.68], [0.05, 0.62, 0.95, 0.62], [0.5, 0, 0.5, 0.64], [0.92, 0, 0.92, 0.66]],
  o: [[0.08, 0.02, 0.08, 0.68], [0.9, 0.02, 0.9, 0.68], [0.05, 0.05, 0.93, 0.05], [0.05, 0.64, 0.93, 0.64]], v: [[0, 0.68, 0.45, 0], [0.45, 0, 0.9, 0.68]], ".": [[0.05, 0, 0.05, 0.14]],
};
