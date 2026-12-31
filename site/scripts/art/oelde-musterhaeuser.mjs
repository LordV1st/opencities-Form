// Model houses for two new quarters in Oelde, as their zoning plans allow them: Weitkamp II (Bebauungsplan Nr. 143) and the Hammelmann site (Nr. 137). Nobody lives in them and no real house was drawn after: they show what the rules look like when they are built.
// A house has its own grid: x runs along its front from left to right as seen from the street, and y into the house. Heights count from the finished street, as in the plan, so the floor is at FLOOR.
// `node eigene-seite/bauland.mjs` puts them on the plots, and eigene-seite/bauland.test.mjs holds each of them against the rules of its zone.
import { ANTHRACITE, home, STEEL } from "./oelde-siedlung.mjs";
import { LIMITS, PAINT } from "../../../eigene-seite/seite/bauland.js";
import { inset, squareMeters } from "../../../packages/opencities/src/builder/geo.mjs";

/** How high the ground floor is above the street, within `LIMITS.floor`. */
export const FLOOR = 0.3;
/** Grass, moss and stonecrop on a flat roof, and the gravel around it. */
const GREEN = "#7f8a5c", GRAVEL = "#b3aea3", FRAME = "#4a4f54", LIGHT = "#e9e9e6", GLASS = { frame: FRAME, pane: "#55626c", t: 0.06 }, CELL = "#2f3a48", WOOD = "#8b6b4c";
const { wall: WALL, accent: ACCENT, tile: TILE, door: DOOR } = PAINT, { atan2, max, min, PI, round, tan } = Math, slope = (degrees) => tan((degrees * PI) / 180);

/** What a house is made of, in meters on its own grid: [top, base, roof, height of the roof, way it slopes, kind of wall, color, color of the roof, ...corners]. The way is an angle in degrees, counted from the y axis toward the x axis. `ahead` is how far the house stands out before the wall that it is drawn from. */
function made(draw, ahead = 0) {
  // Any place on the state's grid does, because only the shape counts.
  const b = home(442650, 5742280, 0), mm = (v) => round(v * 1000) / 1000; draw(b);
  return b.out.map(({ ring, toward: [x, y] = [0, 1], base = 0, top, roof = "flat", roofHeight = 0, ridge, wall, roofColor, windows }) => {
    const corners = squareMeters(ring) < 0 ? [...ring].reverse() : ring;
    return [top, base, roof, roofHeight, roof === "gable" ? Number(ridge === "short") : (round((atan2(x, y) * 180) / PI) + 360) % 360, windows, wall, roofColor, ...corners.flatMap(([x, y]) => [mm(x), mm(y + ahead)])];
  });
}

/** A flat roof with plants on it, behind a low edge, over any outline. */
const greened = ({ add }, ring, top, edge = ANTHRACITE) => { for (const [by, from, to, roofColor] of [[0, -0.3, 0, edge], [0.16, -0.2, 0.02, GRAVEL], [0.5, -0.1, 0.06, GREEN]]) add(inset(ring, ring.map(() => by)), top + from, top + to, edge, { roofColor }); };
/** The same over a rectangle. `racks` stand on it with solar panels, which don't count for the height (`LIMITS.panels`). */
const planted = (b, x0, x1, y0, y1, top, { edge = ANTHRACITE, racks = 0 } = {}) => {
  greened(b, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], top, edge);
  racked(b, x0, x1, y0, y1, top, racks);
};
/** Solar panels on a flat roof, in pairs of rows back to back, one looking left and the other right, as on most flat roofs now. `on` puts them on a wing that runs another way than the grid of the house. */
const racked = ({ plane }, x0, x1, y0, y1, top, many, { on = (p) => p, back = (p) => p } = {}) => {
  for (let i = 0; i < many; i++) {
    const w = 1.1, m = x0 + ((x1 - x0) * (i + 0.5)) / many, foot = top + 0.16;
    for (const s of [-1, 1]) plane([[m + s * 0.05, y0 + 1.1], [m + s * (w + 0.05), y0 + 1.1], [m + s * (w + 0.05), y1 - 1.1], [m + s * 0.05, y1 - 1.1]].map(on), foot, (p) => foot + 0.05 + (w + 0.05 - s * (back(p)[0] - m)) * 0.19, STEEL, CELL);
  }
};
/** A window with one leaf or more, its middle at u. */
const window = (f, u, w, z0, z1, more) => { f.win(u, w, z0, z1, { cols: w > 2.6 ? 3 : w > 1.35 ? 2 : 1, ...GLASS, ...more }); f.box(u - w / 2 - 0.05, u + w / 2 + 0.05, z0 - 0.06, z0, 0.1, FRAME); };
/** A glass door to the garden, and the plain step before it. */
const patio = (f, u, w) => f.win(u, w, FLOOR + 0.02, FLOOR + 2.3, { cols: w > 2.6 ? 3 : 2, ...GLASS });
/** The front door with a pane beside it, a small roof over it and two steps. */
const entry = (f, u, { roof = true } = {}) => {
  f.box(u - 0.55, u + 0.5, FLOOR, FLOOR + 2.2, 0.03, FRAME); f.box(u - 0.48, u + 0.43, FLOOR + 0.02, FLOOR + 2.13, 0.06, DOOR); f.box(u - 0.4, u - 0.36, FLOOR + 0.5, FLOOR + 1.7, 0.12, STEEL);
  f.win(u + 0.76, 0.5, FLOOR, FLOOR + 2.2, { cols: 1, ...GLASS });
  if (roof) f.box(u - 0.95, u + 1.35, FLOOR + 2.4, FLOOR + 2.52, 1.2, ANTHRACITE);
  f.box(u - 0.85, u + 1.2, 0, 0.15, 1.5, "#b5b1a8", { back: 0 }); f.box(u - 0.85, u + 1.2, 0, FLOOR, 1.15, "#b5b1a8", { back: 0 });
};
/** Solar panels on one face of a roof, in `rows` of `many`. `up` is the height of the face, `along` the way a row runs. */
const cells = ({ panels }, up, along, [from, to], [foot, head], rows, many) => panels(up, along, Array.from({ length: rows }, (_, i) => { const [p, q] = [i, i + 1].map((k) => foot + ((head - foot) * k) / rows); return [from, to, min(p, q) + 0.02, max(p, q) - 0.02, many]; }), { color: CELL });

/** How far a second gable stands out before the wall, which is a little more than the eaves and their gutter do. */
const OUT = 0.6;
/**
 * A house with its ridge along the street. The wall ends at `eaves` and the roof rises by `pitch` degrees. `gable` gives it a second gable toward the street, whose walls stand higher, `tall` stands for two full storeys under a low roof without a dormer, `ends` leaves out the windows of a side that another house touches, and `sun` puts the panels to the front or to the back.
 */
const saddle = ({ wide, deep, eaves, pitch, gable, tall = false, ends = [true, true], over = 0.3 }) => {
  const top = [deep / 2, eaves + (deep / 2) * slope(pitch)], door = gable ? (gable[0] + gable[1]) / 2 - 0.2 : wide * 0.36;
  // The dormer takes nearly as much of the roof as the plan allows, and keeps away from its end. Its own eaves count too.
  const dormerTo = wide - LIMITS.verge - 0.15, dormerFrom = dormerTo - min(3, wide * LIMITS.gable - 0.3);
  const draw = (b) => {
    const { block, eave, ridge, roof, sides, wall, shed, pane } = b;
    block(0, wide, 0, deep, 0, eaves - 0.1, WALL);
    const r = ridge({ x0: 0, x1: wide, front: [0, eaves], back: [deep, eaves], top, wall: WALL, tile: TILE, over, eaves: 0.45 }), [front, right, back, left] = sides(0, wide, 0, deep);
    if (!gable) entry(front, door);
    window(front, wide * 0.14, 0.9, 1.3, 2.4); window(front, wide * 0.8, 1.7, 1.2, 2.4);
    patio(back, wide * 0.3, 3); patio(back, wide * 0.72, 1.9);
    for (const [f, on] of [[right, ends[1]], [left, ends[0]]]) if (on) { window(f, deep * 0.28, 1.2, 1.2, 2.4); window(f, deep * 0.72, 1.2, 1.2, 2.4); window(f, deep * 0.36, 1.1, 3.9, 5.2); window(f, deep * 0.64, 1.1, 3.9, 5.2); }
    if (gable) {
      // How wide the second gable may be and how much higher its walls are in `LIMITS`. It stands out as far as the eaves, so these end at it.
      const [x0, x1, high, m] = [...gable, (gable[0] + gable[1]) / 2], peak = min(top[1] - 0.25, high + ((x1 - x0) / 2) * slope(pitch));
      block(x0, x1, -OUT, 2.4, 0, high - 0.1, WALL); const g = roof({ y0: -OUT, y1: r.atF(peak) + 0.1, left: [x0, high], right: [x1, high], top: [m, peak], wall: WALL, tile: TILE });
      const f = wall([x0, -OUT], [x1, -OUT]), w = x1 - x0, at = (u) => high + (w / 2 - Math.abs(u - w / 2)) * slope(pitch);
      f.verge([[-0.25, at(-0.25)], [w / 2, peak], [w + 0.25, at(w + 0.25)]], 0.3, ANTHRACITE, TILE);
      eave("y", [-OUT, 2.2], x0, -0.25, g.L, ANTHRACITE, TILE, { gutter: null }); eave("y", [-OUT, 2.2], x1, 0.25, g.R, ANTHRACITE, TILE, { gutter: null });
      window(f, w / 2, 2.3, 3.6, 5.6); entry(f, door - x0);
    } else if (tall) { for (const u of [0.2, 0.76]) window(front, wide * u, 1.6, 3.95, 5.3); window(back, wide * 0.28, 1.9, 3.7, 5.3); window(back, wide * 0.72, 1.9, 3.7, 5.3); } else { const f = shed({ at: r.atF, x0: dormerFrom, x1: dormerTo, y: 1.1, eaves: eaves + 2.1, top: eaves + 2.45, wall: ACCENT, tile: ANTHRACITE }); window(f, f.long / 2, f.long - 0.7, eaves + 0.95, eaves + 1.95); pane(wide * 0.22, wide * 0.22 + 0.8, 1.5, 2.6, ([, y]) => r.F(y)); }
    pane(wide * 0.12, wide * 0.12 + 0.8, deep - 2.6, deep - 1.5, ([, y]) => r.B(y)); pane(wide * 0.88 - 0.8, wide * 0.88, deep - 2.6, deep - 1.5, ([, y]) => r.B(y));
    b.add(b.ring(wide * 0.7, deep / 2 + 0.7, 0.16, 8), top[1] - 0.8, top[1] + 0.55, STEEL);
  };
  const run = deep / 2, high = (y) => (y < run ? eaves + y * slope(pitch) : eaves + (deep - y) * slope(pitch)), rows = 3;
  // Beside a second gable there is room for upright panels only.
  const solar = (front) => (b) => { for (const [from, to] of !front ? [[wide * 0.22, wide * 0.78]] : gable ? [[0.4, gable[0] - 0.5], [gable[1] + 0.5, wide - 0.4]] : [[0.4, tall ? wide - 0.4 : dormerFrom - 0.3]]) cells(b, ([, y]) => high(y), "x", [from, to], front ? [run - 0.35 - rows, run - 0.35] : [run + 0.35, run + 0.35 + rows], front && gable ? 2 : rows, front ? round((to - from) / 1.65) : 4); };
  return { wide, deep: deep + (gable ? OUT : 0), ahead: gable ? OUT : 0, door, eaves, top: top[1], pitch, storeys: 2, draw, extras: { front: solar(true), back: solar(false) } };
};

/** A house with its gable to the street, which has a tall window. */
const gabled = ({ wide, deep, eaves, pitch }) => {
  const top = [wide / 2, eaves + (wide / 2) * slope(pitch)], run = wide / 2, high = (x) => (x < run ? eaves + x * slope(pitch) : eaves + (wide - x) * slope(pitch));
  const draw = (b) => {
    const { block, gabled: roofed, sides, pane } = b;
    block(0, wide, 0, deep, 0, eaves - 0.1, WALL);
    roofed({ y0: 0, y1: deep, left: [0, eaves], right: [wide, eaves], top, wall: WALL, tile: TILE, edge: ANTHRACITE, over: 0.12, eaves: 0.2 });
    const [front, right, back, left] = sides(0, wide, 0, deep);
    entry(front, wide * 0.26); window(front, wide * 0.72, 1.9, 1.2, 2.45); window(front, wide / 2, 2.4, 3.7, 5.9, { bar: 0.3 });
    patio(back, wide * 0.5, 4); window(back, wide * 0.32, 1.2, 3.8, 5.3); window(back, wide * 0.68, 1.2, 3.8, 5.3);
    for (const f of [right, left]) { window(f, deep * 0.24, 1.2, 1.2, 2.4); window(f, deep * 0.72, 2.2, 1.2, 2.4); }
    for (const y of [2.4, deep - 3.4]) for (const x of [run - 2.8, run + 1.9]) pane(x, x + 0.9, y, y + 1.1, ([v]) => high(v));
    b.add(b.ring(run + 0.6, deep * 0.55, 0.16, 8), top[1] - 0.8, top[1] + 0.5, STEEL);
  };
  const solar = (left) => (b) => cells(b, ([x]) => high(x), "y", [deep * 0.33, deep * 0.67], left ? [run - 3.3, run - 0.3] : [run + 0.3, run + 3.3], 3, 2);
  return { wide, deep, door: wide * 0.26, eaves, top: top[1], pitch, storeys: 2, draw, extras: { left: solar(true), right: solar(false) } };
};

/** Two full storeys under a low pyramid. */
const villa = ({ wide, deep, wall: high, pitch }) => {
  const out = 0.6, low = high - out * slope(pitch), half = min(wide, deep) / 2 + out, top = low + half * slope(pitch);
  const draw = (b) => {
    const { block, pyramid, sides: around } = b;
    block(0, wide, 0, deep, 0, high - 0.35, WALL);
    pyramid({ x0: 0, x1: wide, y0: 0, y1: deep, out, low, under: high - 0.4, top, tile: TILE });
    const [front, right, back, left] = around(0, wide, 0, deep);
    front.box(wide * 0.34, wide * 0.66, 3.2, high - 0.45, 0.02, ACCENT);
    entry(front, wide / 2 - 0.15); for (const u of [0.17, 0.83]) { window(front, wide * u, 1.4, 1.2, 2.45); window(front, wide * u, 1.4, 3.95, 5.25); } window(front, wide / 2, 1.5, 3.6, 5.3);
    patio(back, wide * 0.3, 3.2); patio(back, wide * 0.76, 1.9); for (const u of [0.2, 0.5, 0.8]) window(back, wide * u, 1.4, 3.95, 5.25);
    for (const f of [right, left]) for (const u of [0.28, 0.72]) { window(f, deep * u, 1.2, 1.2, 2.45); window(f, deep * u, 1.2, 3.95, 5.25); }
    b.add(b.ring(wide * 0.6, deep * 0.6, 0.16, 8), top - 0.9, top + 0.4, STEEL);
  };
  // A triangular face has room for fewer panels toward its tip.
  const face = (name) => (b) => {
    const [across, deepness] = name === "front" || name === "back" ? [wide, deep] : [deep, wide], near = name === "front" || name === "left", up = (s) => low + ((near ? s : deepness - s) + out) * slope(pitch);
    for (const [i, many] of [4, 3, 2].entries()) { const [p, q] = [0.35 + i * 1.12, 0.35 + (i + 1) * 1.12], [foot, head] = near ? [p, q] : [deepness - q, deepness - p], half = many * 0.86; b.panels(name === "front" || name === "back" ? ([, y]) => up(y) : ([x]) => up(x), name === "front" || name === "back" ? "x" : "y", [[across / 2 - half, across / 2 + half, foot + 0.02, head - 0.02, many]], { color: CELL }); }
  };
  return { wide, deep, door: wide / 2 - 0.15, eaves: high, top, pitch, storeys: 2, draw, extras: Object.fromEntries(["front", "right", "back", "left"].map((n) => [n, face(n)])) };
};

/** Two storeys as a plain block with plants and panels on its flat roof. */
const cube = ({ wide, deep, top }) => ({
  wide, deep, door: wide * 0.2, eaves: top, top, pitch: 0, storeys: 2, extras: {},
  draw(b) {
    const { block, sides } = b, step = 1.1;
    // The upper floor stands out over the door.
    block(0, wide, step, deep, 0, 3.2, WALL); block(wide * 0.45, wide, 0, step + 0.1, 0, 3.2, ACCENT); block(0, wide, 0, deep, 3.2, top - 0.25, WALL);
    planted(b, -0.04, wide + 0.04, -0.04, deep + 0.04, top, { racks: 3 });
    const [front, right, back, left] = sides(0, wide, 0, deep), porch = b.wall([0, step], [wide * 0.45, step]);
    entry(porch, wide * 0.2, { roof: false }); window(front, wide * 0.73, 2.4, 1.2, 2.45); window(front, wide * 0.22, 1.6, 3.9, 5.3); window(front, wide * 0.7, 3.2, 3.9, 5.3);
    front.box(0, wide, 3.12, 3.26, 0.03, ANTHRACITE);
    patio(back, wide * 0.32, 4.2); patio(back, wide * 0.8, 1.9); window(back, wide * 0.25, 2.2, 3.5, 5.3); window(back, wide * 0.72, 2.2, 3.5, 5.3); back.box(wide * 0.02, wide * 0.6, 2.75, 2.95, 1.6, ANTHRACITE); for (const u of [0.04, 0.58]) back.box(wide * u - 0.05, wide * u + 0.05, 0, 2.75, 1.55, ANTHRACITE, { back: 1.45 });
    for (const f of [right, left]) { window(f, deep * 0.3, 1.2, 3.9, 5.3); window(f, deep * 0.72, 1.2, 3.9, 5.3); window(f, deep * 0.6, 1.8, 1.2, 2.45); }
  },
});

/** A roof that leans one way over the whole house, lowest at the front. `low` is the wall there, and `sides` how far it reaches past the house to the left and right. */
const leaning = (b, x0, x1, y0, y1, low, pitch, sides) => {
  const out = 0.35, up = (y) => low + (y - y0) * slope(pitch), [a, c, d, e] = [x0 - sides[0], x1 + sides[1], y0 - out, y1 + out];
  b.plane([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], low - 0.35, ([, y]) => up(y) - 0.16, WALL, WALL);
  // One smooth sheet of metal in pieces that rise too little to get rows of tiles.
  const n = Math.ceil(((e - d) * slope(pitch)) / 0.6); for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map((k) => d + ((e - d) * k) / n); b.add([[a, p], [c, p], [c, q], [a, q]], up(p) - 0.16, up(q), ANTHRACITE, { roof: "board", rise: (q - p) * slope(pitch), toward: [0, -1], roofColor: TILE }); }
};
/** Two storeys under one slope. */
const shedRoof = ({ wide, deep, low, pitch, ends = [true, true], slim = false }) => ({
  wide, deep, door: slim ? 1.3 : wide * 0.42, eaves: low, top: low + deep * slope(pitch), pitch, storeys: 2,
  draw(b) {
    const { block, sides } = b;
    block(0, wide, 0, deep, 0, low - 0.3, WALL);
    leaning(b, 0, wide, 0, deep, low, pitch, ends.map((free) => (free ? 0.35 : 0)));
    const [front, right, back, left] = sides(0, wide, 0, deep);
    if (slim) {
      // The living room looks to the street, because behind these houses runs the loud road.
      entry(front, 1.3, { roof: wide > 6 }); patio(front, wide * 0.7, wide > 6 ? 3 : 1.9); window(front, wide * 0.27, 1.2, 3.85, 5.15); window(front, wide * 0.72, 1.6, 3.85, 5.15);
      for (const u of [0.28, 0.72]) { window(back, wide * u, 1.4, 1.3, 2.45); window(back, wide * u, 1.4, 3.85, 5.15); } window(back, wide * 0.5, 3, 5.85, 6.45);
      front.box(0.1, wide - 0.1, 3.05, 3.55, 0.03, ACCENT);
    } else {
      front.box(wide * 0.3, wide * 0.62, 0, low - 0.4, 0.02, ACCENT);
      entry(front, wide * 0.42); window(front, wide * 0.15, 1.2, 1.2, 2.45); window(front, wide * 0.8, 2.2, 1.2, 2.45); for (const [u, w] of [[0.15, 1.2], [0.46, 1.4], [0.8, 2.2]]) window(front, wide * u, w, 3.85, 5.15);
      patio(back, wide * 0.3, 3.4); patio(back, wide * 0.78, 2); window(back, wide * 0.25, 2.2, 3.6, 5.3); window(back, wide * 0.75, 2.2, 3.6, 5.3); window(back, wide * 0.5, wide * 0.7, 6.3, 7);
    }
    for (const [f, on] of [[right, ends[1]], [left, ends[0]]]) if (on) for (const u of [0.3, 0.7]) { window(f, deep * u, 1.2, 1.2, 2.45); window(f, deep * u, 1.2, 3.85, 5.15); }
  },
  extras: { front: (b) => cells(b, ([, y]) => low + y * slope(pitch) + 0.02, "x", [wide * 0.12, wide * 0.88], [deep * 0.2, deep * 0.2 + 5.1], 3, slim ? 2 : 4) },
});

/** How deep the garage between two houses of a chain is. */
const BETWEEN = 6.4;
/** One link of a chain of houses: a single floor under a low slope, and the garage that joins it to the next house. */
const chain = ({ wide, deep, low, pitch, garage: [gap, back] }) => ({
  wide: wide + gap, deep, door: 1.4, eaves: low, top: low + deep * slope(pitch) * 0.62, pitch, storeys: 1, garage: { x0: wide, y: back, deep: BETWEEN },
  draw(b) {
    const { block, sides, wall } = b, deepRoof = deep * 0.62, end = back + BETWEEN;
    // The living room has the high roof, and the rooms behind it a flat one with plants.
    block(0, wide, 0, deepRoof, 0, low - 0.3, WALL); leaning(b, 0, wide, 0, deepRoof, low, pitch, [0.2, 0.1]); block(0, wide, deepRoof, deep, 0, 3, ACCENT); planted(b, 0, wide, deepRoof + 0.02, deep, 3.2);
    const [front, , , left] = sides(0, wide, 0, deep), rear = wall([wide, deep], [0, deep]);
    entry(front, 1.4); window(front, wide * 0.7, 2.3, 1.1, 2.4); window(left, deep * 0.62, 1.4, 1.2, 2.4); window(left, deep * 0.2, 1.2, 1.2, 2.4); patio(rear, wide * 0.5, 4); wall([wide, deepRoof], [0, deepRoof]).box(0.6, wide - 0.6, 3.3, 3.75, 0.05, GLASS.pane, { windows: "glass" });
    block(wide, wide + gap, back, end, 0, 2.6, ACCENT); planted(b, wide, wide + gap, back, end, 2.75); gate(wall([wide, back], [wide + gap, back]), gap);
  },
  extras: { front: (b) => cells(b, ([, y]) => low + y * slope(pitch) + 0.02, "x", [0.6, wide - 0.6], [1.2, 4.6], 2, 3) },
});

/** The door of a garage, in wide panels. */
const gate = (f, wide) => { f.box(0.3, wide - 0.3, 0.06, 2.2, 0.03, "#8d9296"); for (let i = 1; i < 4; i++) f.box(0.3, wide - 0.3, 0.06 + i * 0.53, 0.09 + i * 0.53, 0.045, "#747a7f"); };
const garage = { wide: 3.2, deep: 6.5, storeys: 0, extras: {}, draw(b) { const { block, wall } = b; block(0, 3.2, 0, 6.5, 0, 2.6, WALL); planted(b, -0.03, 3.23, -0.03, 6.53, 2.75); gate(wall([0, 0], [3.2, 0]), 3.2); const back = wall([3.2, 6.5], [0, 6.5]); back.box(1, 1.95, 0.06, 2.1, 0.03, "#8d9296"); } };
/** Posts of wood under a planted roof, with a shed at the back. */
const carport = { wide: 3.2, deep: 6.5, storeys: 0, extras: {}, draw(b) { const { block } = b; for (const [x, y] of [[0.08, 0.3], [3.12, 0.3], [0.08, 2.6], [3.12, 2.6]]) block(x - 0.08, x + 0.08, y - 0.08, y + 0.08, 0, 2.35, WOOD); block(0, 3.2, 4.7, 6.5, 0, 2.35, WOOD); planted(b, -0.1, 3.3, -0.1, 6.6, 2.6, { edge: WOOD }); } };

/** An apartment house: two floors, and with `third` one more that stands back from its walls by a meter, and by two on one side. The roof is a low saddle or a low pyramid. */
const flats = ({ wide, deep, pitch, hipped, third = true }) => {
  const second = 6.3, high = third ? 9.4 : second, [x0, x1, y0, y1] = third ? [1, wide - 1, 2, deep - 1] : [0, wide, 0, deep], out = 0.5, half = (y1 - y0) / 2, top = high + half * slope(pitch);
  return {
    wide, deep, door: wide / 2 - 0.15, eaves: high, top, pitch, ...(third ? { storeys: 3, setBack: [x0, wide - x1, y0, deep - y1] } : { storeys: 2 }), extras: { back: (b) => cells(b, ([, y]) => high + (y1 - y) * slope(pitch) + 0.02, "x", hipped ? [wide * 0.32, wide * 0.68] : [x0 + 0.8, x1 - 0.8], [y1 - 3.4, y1 - 0.2], 2, hipped ? 3 : 6), front: (b) => cells(b, ([, y]) => high + (y - y0) * slope(pitch) + 0.02, "x", hipped ? [wide * 0.32, wide * 0.68] : [x0 + 0.8, x1 - 0.8], [y0 + 0.2, y0 + 3.4], 2, hipped ? 3 : 6) },
    draw(b) {
      const { block, ridge, sides } = b;
      block(0, wide, 0, deep, 0, second - 0.1, WALL);
      if (third) { block(-0.06, wide + 0.06, -0.06, deep + 0.06, second - 0.12, second + 0.1, ANTHRACITE, { roofColor: "#a8a59d" }); block(x0, x1, y0, y1, second, high - 0.3, ACCENT); }
      if (hipped) {
        // Its ridge runs along the longer side.
        const low = high - out * slope(pitch); block(x0 - out, x1 + out, y0 - out, y1 + out, low - 0.2, low + 0.02, ANTHRACITE);
        b.add([[x0 - out, y0 - out], [x1 + out, y0 - out], [x1 + out, y1 + out], [x0 - out, y1 + out]], low, low + (half + out) * slope(pitch), ANTHRACITE, { roof: "pointed", rise: (half + out) * slope(pitch) - 0.001, roofColor: TILE });
      } else ridge({ x0, x1, front: [y0, high], back: [y1, high], top: [(y0 + y1) / 2, top], wall: third ? ACCENT : WALL, tile: TILE, over: 0.4, eaves: out });
      const [front, right, back, left] = sides(0, wide, 0, deep), [f3, r3, b3, l3] = sides(x0, x1, y0, y1);
      front.box(wide * 0.43, wide * 0.57, 0, second - 0.2, 0.02, ACCENT); entry(front, wide / 2 - 0.15); window(front, wide / 2, 1.4, 3.9, 5.4);
      for (const u of [0.12, 0.3, 0.7, 0.88]) { window(front, wide * u, 1.5, 1.2, 2.5); window(front, wide * u, 1.5, 4, 5.4); }
      for (const f of [right, left]) for (const u of [0.25, 0.6]) { window(f, deep * u, 1.2, 1.2, 2.5); window(f, deep * u, 1.2, 4, 5.4); }
      // Terraces, balconies over them, and a railing around the terrace on the roof.
      for (const u of [0.24, 0.76]) { patio(back, wide * u, 3.4); back.win(wide * u, 3.4, 3.35, 5.5, { cols: 3, ...GLASS }); back.box(wide * u - 2, wide * u + 2, 3.05, 3.25, 1.7, "#c9c6be", { back: 0 }); back.box(wide * u - 2, wide * u + 2, 3.25, 4.25, 1.7, FRAME, { back: 1.64 }); for (const s of [-1, 1]) back.box(wide * u + s * 1.97 - 0.04, wide * u + s * 1.97 + 0.04, 0, 4.25, 1.7, FRAME, { back: 1.6 }); }
      if (!third) return;
      front.box(0.1, wide - 0.1, second + 0.95, second + 1.02, 0, FRAME, { back: -0.08 }); for (let i = 0; i <= 8; i++) front.box(0.1 + ((wide - 0.28) * i) / 8, 0.18 + ((wide - 0.28) * i) / 8, second, second + 0.98, 0, FRAME, { back: -0.08 });
      for (const u of [0.2, 0.5, 0.8]) { f3.win((x1 - x0) * u, 2.2, second + 0.12, second + 2.35, { cols: 2, ...GLASS }); window(b3, (x1 - x0) * u, 1.6, second + 0.95, second + 2.35); } for (const f of [r3, l3]) window(f, (y1 - y0) / 2, 1.4, second + 0.95, second + 2.35);
    },
  };
};

/** One house of a terrace: two storeys under a flat roof with plants and panels. `ends` says on which sides nobody else lives. */
const town = ({ wide, deep, top, ends }) => ({
  wide, deep, door: 1.35, eaves: top, top, pitch: 0, storeys: 2, extras: {},
  draw(b) {
    const { block, sides } = b, [left, right] = ends.map((free) => (free ? 0.04 : 0));
    block(0, wide, 0, deep, 0, top - 0.25, WALL); planted(b, -left, wide + right, -0.04, deep + 0.04, top, { racks: 2 });
    const [front, east, back, west] = sides(0, wide, 0, deep);
    front.box(0.5, 2.4, 3.05, top - 0.4, 0.02, ACCENT); entry(front, 1.35); window(front, wide * 0.72, 1.9, 1.2, 2.45); window(front, 1.45, 1.1, 3.95, 5.3); window(front, wide * 0.72, 2.2, 3.5, 5.3);
    patio(back, wide * 0.38, 3.2); window(back, wide * 0.82, 1, 1.2, 2.45); for (const u of [0.28, 0.72]) window(back, wide * u, 1.7, 3.5, 5.3);
    // The gutter pipe hides the joint to the next house.
    for (const f of [front, back]) f.box(0.02, 0.12, 0.1, top - 0.3, 0.1, STEEL);
    for (const [f, free] of [[east, ends[1]], [west, ends[0]]]) if (free) for (const u of [0.3, 0.7]) { window(f, deep * u, 1.1, 1.2, 2.45); window(f, deep * u, 1.1, 3.95, 5.3); }
  },
});

/** How high the shops on the ground floor are, and each floor above them. */
const SHOP = 3.9, FLAT = 3.1, PART = 9.8;
/**
 * Shops or offices on the ground floor and homes above, with a last floor that stands back under a flat roof. `ring` is the outline against the clock and starts at the left end of the front, and `looks` says what each wall is: "shop" has large panes, "yard" balconies and "side" only windows. A front that is longer than the plan allows gets parts that differ, `PART` meters wide at most.
 */
const shops = ({ ring, looks, full, setBack, wings }) => {
  const second = SHOP + FLAT * (full - 1), top = second + 3.4, xs = ring.map(([x]) => x), ys = ring.map(([, y]) => y), upper = inset(ring, setBack);
  return {
    wide: max(...xs), deep: max(...ys), ring, door: 2, eaves: top, top, pitch: 0, storeys: full + 1, setBack, extras: {},
    draw(b) {
      const { add, wall } = b, spread = (list, by) => inset(list, list.map(() => by));
      add(ring, 0, second - 0.1, WALL); add(spread(ring, -0.06), second - 0.12, second + 0.1, ANTHRACITE, { roofColor: "#a8a59d" });
      add(upper, second, top - 0.3, ACCENT); greened(b, spread(upper, -0.25), top);
      for (const wing of wings) racked(b, ...wing.box, top, wing.racks, wing);
      const edges = (list) => list.map((p, i) => { const q = list[(i + 1) % list.length]; return [wall(p, q), Math.hypot(q[0] - p[0], q[1] - p[1])]; }), floors = Array.from({ length: full - 1 }, (_, i) => SHOP + FLAT * i);
      for (const [i, [f, long]] of edges(ring).entries()) {
        const look = looks[i], bays = max(1, round(long / 3.4)), bay = long / bays, parts = Math.ceil(long / PART), middle = (k) => bay * (k + 0.5);
        if (look !== "yard" && parts > 1) for (let k = 1; k < parts; k += 2) f.box((long * k) / parts, (long * (k + 1)) / parts, SHOP, second - 0.12, 0.16, ACCENT);
        if (look === "shop") { f.box(0.25, long - 0.25, SHOP - 0.62, SHOP - 0.16, 0.12, ANTHRACITE); f.box(0, long, SHOP - 0.08, SHOP + 0.06, 0.18, "#c9c6be"); }
        for (let k = 0; k < bays; k++) {
          const u = middle(k), over = look !== "yard" && parts > 1 && Math.floor((u / long) * parts) % 2 ? 0.16 : 0;
          if (look === "shop") f.win(u, bay - 0.5, 0.12, SHOP - 0.7, { cols: k === bays >> 1 ? 2 : 1, ...GLASS }); else if (look === "yard") window(f, u, 1.5, 1.1, 2.7); else if (k % 2 === 0) window(f, u, 1.2, 1.6, 2.7);
          for (const z of floors) {
            if (look !== "yard" || bay < 2.6) { window(f, u, look === "side" ? 1.2 : 1.9, z + (look === "side" ? 0.9 : 0.35), z + 2.4, { d: over }); continue; }
            f.win(u, 2.4, z + 0.1, z + 2.35, { cols: 2, ...GLASS });
            if (k % 2 === 0) { f.box(u - 1.5, u + 1.5, z - 0.12, z + 0.06, 1.7, "#c9c6be", { back: 0 }); f.box(u - 1.5, u + 1.5, z + 0.06, z + 1.05, 1.7, FRAME, { back: 1.64 }); for (const s of [-1, 1]) f.box(u + s * 1.47 - 0.03, u + s * 1.47 + 0.03, z + 0.06, z + 1.05, 1.7, FRAME, { back: 0 }); }
          }
        }
      }
      for (const [f, long] of edges(upper)) { const bays = max(1, round(long / 3.6)); for (let k = 0; k < bays; k++) if (long > 2.6) f.win((long * (k + 0.5)) / bays, 1.9, second + 0.12, second + 2.4, { cols: 2, ...GLASS }); }
      // A railing around the terraces on the roof.
      for (const [f, long] of edges(spread(ring, 0.1))) { f.box(0, long, second + 1, second + 1.06, 0.03, FRAME); const n = round(long / 1.6); for (let k = 0; k < n; k++) f.box((long * k) / n, (long * k) / n + 0.06, second, second + 1, 0.03, FRAME); }
    },
  };
};
/** The same as a plain block along the street. */
const store = ({ wide, deep, full }) => shops({ ring: [[0, 0], [wide, 0], [wide, deep], [0, deep]], looks: ["shop", "side", "yard", "side"], full, setBack: [2, 1, 1, 1], wings: [{ box: [1.2, wide - 1.2, 2.2, deep - 1.2], racks: round(wide / 4.4) }] });
/** The house at a crossing, with a wing along each street. They meet at `angle` degrees, and the corner between them is cut off for the way in. */
const corner = ({ first, second, deep, angle, cut, full }) => {
  const a = PI - (angle * PI) / 180, w = [Math.cos(a), Math.sin(a)], n = [-w[1], w[0]], from = [first, 0], at = (s, t) => [from[0] + w[0] * s + n[0] * t, from[1] + w[1] * s + n[1] * t], inner = (deep - at(0, deep)[1]) / w[1];
  const ring = [[0, 0], [first - cut, 0], at(cut, 0), at(second, 0), at(second, deep), at(inner, deep), [0, deep]];
  const back = ([x, y]) => [(x - from[0]) * w[0] + (y - from[1]) * w[1], (x - from[0]) * n[0] + (y - from[1]) * n[1]], end = ring[5][0];
  return shops({ ring, looks: ["shop", "shop", "shop", "side", "yard", "yard", "side"], full, setBack: [1, 1, 1, 1, 2, 1, 1], wings: [{ box: [1.2, end - 1, 1.2, deep - 1.2], racks: round(end / 5) }, { box: [inner + 1, second - 1.2, 1.2, deep - 2.2], racks: round((second - inner) / 5), on: ([s, t]) => at(s, t), back }] });
};
/** A bench of wood, for the small square. */
const bench = { wide: 1.8, deep: 0.55, storeys: 0, extras: {}, draw({ block }) { for (const x of [0.2, 1.45]) block(x, x + 0.15, 0.08, 0.5, 0, 0.4, FRAME); for (let i = 0; i < 4; i++) block(0, 1.8, 0.04 + i * 0.13, 0.14 + i * 0.13, 0.4, 0.45, WOOD); for (const z of [0.55, 0.7]) block(0, 1.8, 0.5, 0.55, z, z + 0.11, WOOD); } };

/** Every kind of house: which zone of the plan it is for, its size, its measures as the plan counts them, and how it is drawn. `extras` are what isn't on every one of them: panels, by the side of the house that they look to. */
export const KINDS = {
  sattel: { zones: [1], roof: "Satteldach", ...saddle({ wide: 11, deep: 9.4, eaves: 4.5, pitch: 38 }) },
  zwerch: { zones: [1], roof: "Satteldach", ...saddle({ wide: 11, deep: 9.2, eaves: 4.4, pitch: 38, gable: [3.7, 7.3, 6.2] }) },
  giebel: { zones: [1], roof: "Satteldach", ...gabled({ wide: 8.6, deep: 12, eaves: 4.6, pitch: 40 }) },
  doppel: { zones: [1], roof: "Satteldach", ...saddle({ wide: 6.9, deep: 11, eaves: 4.5, pitch: 38, ends: [true, false], over: 0.12 }) },
  villa: { zones: [2], roof: "Zeltdach", ...villa({ wide: 10.4, deep: 10.4, wall: 6.35, pitch: 22 }) },
  kubus: { zones: [2], roof: "Flachdach", ...cube({ wide: 11, deep: 9.6, top: 6.5 }) },
  klein: { zones: [2], roof: "Flachdach", ...cube({ wide: 9.6, deep: 8.8, top: 6.5 }) },
  pult: { zones: [2], roof: "Pultdach", ...shedRoof({ wide: 10.8, deep: 9.4, low: 6.1, pitch: 10 }) },
  reihe: { zones: [3], roof: "Pultdach", ...shedRoof({ wide: 7.5, deep: 9, low: 5.75, pitch: 8, slim: true, ends: [false, false] }) },
  reiheEnde: { zones: [3], roof: "Pultdach", ...shedRoof({ wide: 5, deep: 9, low: 5.75, pitch: 8, slim: true, ends: [true, false] }) },
  kette: { zones: [4], roof: "Pultdach", ...chain({ wide: 9.6, deep: 10.2, low: 3.3, pitch: 12, garage: [3.4, 2.2] }) },
  mfhSattel: { zones: [5, 6], roof: "Satteldach", ...flats({ wide: 14.8, deep: 13, pitch: 15 }) },
  // Its longer sides are flatter than `pitch`, and the viewer lays rows of tiles only from 13 degrees on.
  mfhZelt: { zones: [5, 6, "wa2"], roof: "Zeltdach", ...flats({ wide: 14.8, deep: 13, pitch: 16.5, hipped: true }) },
  stadt: { zones: ["wa1"], roof: "Flachdach", ...town({ wide: 6, deep: 10.5, top: 6.6, ends: [false, false] }) },
  stadtEnde: { zones: ["wa1"], roof: "Flachdach", ...town({ wide: 6, deep: 10.5, top: 6.6, ends: [true, false] }) },
  halb: { zones: ["wa3"], roof: "Satteldach", ...saddle({ wide: 6.9, deep: 11, eaves: 6, pitch: 22, tall: true, ends: [true, false], over: 0.12 }) },
  breit: { zones: ["wa3"], roof: "Satteldach", ...saddle({ wide: 10.6, deep: 9.6, eaves: 6, pitch: 24, tall: true }) },
  stadtvilla: { zones: ["wa2", "wa3"], roof: "Zeltdach", ...villa({ wide: 10.8, deep: 10.8, wall: 6.35, pitch: 18 }) },
  mfhSteil: { zones: ["wa2", "wa5"], roof: "Satteldach", ...flats({ wide: 14.8, deep: 13, pitch: 22 }) },
  mfhZwei: { zones: ["wa4"], roof: "Satteldach", ...flats({ wide: 14.8, deep: 12, pitch: 22, third: false }) },
  laden: { zones: ["mu2"], roof: "Flachdach", ...store({ wide: 14.6, deep: 13.2, full: 2 }) },
  ladenBreit: { zones: ["mu2"], roof: "Flachdach", ...store({ wide: 19.6, deep: 13.2, full: 2 }) },
  ecke: { zones: ["mu3"], roof: "Flachdach", ...corner({ first: 35, second: 34, deep: 13, angle: 102, cut: 3.6, full: 3 }) },
  garage, carport, bank: bench,
};
/** What each kind is made of, as rows for the map, and each of its extras under the kind's name and a colon. With `names`, only those. */
export const partsOf = (names) => Object.fromEntries(Object.entries(KINDS).flatMap(([name, { draw, extras, ahead }]) => [[name, draw], ...Object.entries(extras).map(([extra, draw]) => [`${name}:${extra}`, draw])].filter(([name]) => !names || names.has(name)).map(([name, draw]) => [name, made(draw, ahead)])));
