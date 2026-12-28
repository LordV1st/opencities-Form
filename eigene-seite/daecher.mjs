// How much solar power each roof could give, from the state's register of roofs (Solarkataster NRW). `readRoofs` reads the state's file for dachsonne.mjs, and `layRoofs` lays its outlines on the roofs of the map when the page is built. So they always fit the houses that the map has by then.
import { insideOf } from "../packages/opencities/src/builder/about.mjs";
import { area, boxOf, inside, METERS, simplify } from "../packages/opencities/src/builder/geo.mjs";
import { readShapes, readTable } from "../packages/opencities/src/builder/lazio.mjs";
import { fromGrid } from "../packages/opencities/src/builder/nrw.mjs";
import { deltas } from "../packages/opencities/src/builder/paving.mjs";
import { flatten } from "../packages/opencities/src/engine/data.ts";
import { ringOf } from "./seite/dach.js";

/** The state looked at every roof in cells this wide, in meters, so its outlines are full of steps. The roofs of the map are looked at in the same cells. */
const CELL = 0.5;
/** Corners that stand out less than this many meters go. */
const STEP = 0.6;
/** Two spots are on the same piece of roof when its heights fit within this, in meters, and its slopes within that. */
const LEVEL = 0.2, SLOPE = 0.05;
/** A smaller piece than this is left out, in square meters. */
const LEAST = 2;

/** A closed outline without the corners that stand out less than `off`. */
const thin = (ring, off) => {
  const far = ring.reduce((b, [x, y], i) => (Math.hypot(x - ring[0][0], y - ring[0][1]) > Math.hypot(ring[b][0] - ring[0][0], ring[b][1] - ring[0][1]) ? i : b), 0), r = [...ring.slice(far), ...ring.slice(0, far)];
  return simplify([...r, r[0]], off).slice(0, -1);
};
// `area` counts in half meters.
const size = (ring) => area(ring) * 4;
/** Whether a spot is inside the outlines and outside their holes. */
const within = (rings, x, y) => rings.reduce((on, r) => on !== inside([x, y], r), false);
/** The corners of a list of x, y, x, y and so on. */
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]);
/** Outlines sorted into pieces, each with its holes behind it. Holes run the other way round than what they are in. */
const sorted = (rings) => {
  const way = Math.sign(size(rings.reduce((a, b) => (Math.abs(size(b)) > Math.abs(size(a)) ? b : a)))), outer = rings.filter((r) => size(r) * way >= LEAST).map((r) => [r]);
  for (const hole of rings) if (size(hole) * way <= -LEAST) outer.find(([r]) => inside([(hole[0][0] + hole[1][0]) / 2, (hole[0][1] + hole[1][1]) / 2], r))?.push(hole);
  return outer;
};

/** The outlines around the cells that `on` names, with the cells to the left of each line. */
function around(on, wide, high) {
  const from = new Map(), put = (a, b, c, d) => { const k = b * (wide + 1) + a; (from.get(k) ?? from.set(k, []).get(k)).push([c, d]); }, rings = [];
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
    if (!on(i, j)) continue;
    if (!on(i, j - 1)) put(i, j, i + 1, j);
    if (!on(i + 1, j)) put(i + 1, j, i + 1, j + 1);
    if (!on(i, j + 1)) put(i + 1, j + 1, i, j + 1);
    if (!on(i - 1, j)) put(i, j + 1, i, j);
  }
  for (const [k] of from) while (from.get(k)?.length) {
    const ring = [];
    let at = [k % (wide + 1), Math.floor(k / (wide + 1))], way = [0, 0];
    do {
      const ways = from.get(at[1] * (wide + 1) + at[0]);
      // Where two cells only touch at a corner, the line turns left and stays with its own cell.
      const next = ways.length > 1 ? ways.findIndex(([x, y]) => way[0] * (y - at[1]) - way[1] * (x - at[0]) > 0) : 0, [to] = ways.splice(Math.max(0, next), 1);
      ring.push(at);
      way = [to[0] - at[0], to[1] - at[1]];
      at = to;
    } while (at[0] !== ring[0][0] || at[1] !== ring[0][1]);
    rings.push(ring);
  }
  return rings;
}

/** Which cells of a grid have their middle inside the outlines, row by row: 1 or 0. */
function filled(rings, x0, y0, cell, wide, high) {
  const on = new Uint8Array(wide * high), cuts = Array.from({ length: high }, () => []);
  // Every line crosses some rows, and the cells between each pair of crossings in a row are inside.
  for (const r of rings) r.forEach(([ax, ay], i) => {
    const [bx, by] = r[(i + 1) % r.length], [low, top] = ay < by ? [ay, by] : [by, ay];
    for (let j = Math.max(0, Math.ceil((low - y0) / cell - 0.5)); j < high && y0 + (j + 0.5) * cell < top; j++) cuts[j].push(ax + ((bx - ax) * (y0 + (j + 0.5) * cell - ay)) / (by - ay));
  });
  cuts.forEach((row, j) => { row.sort((a, b) => a - b); for (let k = 0; k + 1 < row.length; k += 2) for (let i = Math.max(0, Math.ceil((row[k] - x0) / cell - 0.5)); i < wide && x0 + (i + 0.5) * cell < row[k + 1]; i++) on[j * wide + i] = 1; });
  return on;
}
/** The cells of a round spot that is five cells wide, and of a square of two by two. */
const ROUND = [-2, -1, 0, 1, 2].flatMap((a) => [-2, -1, 0, 1, 2].map((b) => [a, b])).filter(([a, b]) => Math.abs(a) + Math.abs(b) < 4), SQUARE = [[0, 0], [1, 0], [0, 1], [1, 1]];
/** Takes the noise of single cells out of outlines: notches and holes up to two meters wide are filled, and what is only one cell wide goes. A roof with nothing wider stays as it is. */
export function calm(rings) {
  // The rim leaves room to grow, so no cell ever asks for one outside the grid.
  const rim = 5, [x0, y0, x1, y1] = boxOf(rings.flat()).map((v, k) => (k < 2 ? Math.floor(v / CELL) - rim : Math.ceil(v / CELL) + rim)), wide = x1 - x0, high = y1 - y0;
  /** Whether at least one of the cells `by` around each one is on, or with `every` all of them. */
  const look = (on, by, every) => { const steps = by.map(([a, b]) => b * wide + a); return on.map((_, at) => Number(every ? steps.every((s) => on[at + s]) : steps.some((s) => on[at + s]))); };
  const full = look(look(filled(rings, x0 * CELL, y0 * CELL, CELL, wide, high), ROUND, false), ROUND, true), smooth = look(look(full, SQUARE, true), SQUARE.map(([a, b]) => [-a, -b]), false), lines = around((i, j) => smooth[j * wide + i] === 1, wide, high);
  return lines.length ? lines.map((r) => r.map(([i, j]) => [(x0 + i) * CELL, (y0 + j) * CELL])) : rings;
}

/** The roofs in the state's file, house by house: which way each faces as a compass direction, or -1 when it is flat, its slope in degrees, its size along that slope in square meters, how many modules fit, their power in kilowatts, what they give in a year in kilowatt hours, and its outlines in decimeters from `center`, each corner as a step from the one before. The numbers of houses in the land register stay out. */
export function readRoofs(shp, dbf, center) {
  const field = readTable(dbf), to = flatten(center), houses = new Map();
  for (const [row, parts] of readShapes(shp)) {
    const number = (name) => { const v = Number(field(row, name)); if (!Number.isFinite(v)) throw new Error(`${name} isn't a number in row ${row + 1}: ${field(row, name)}`); return v; };
    const plan = Math.abs(parts.reduce((sum, r) => sum + size(r), 0)), rings = calm(parts.map((r) => r.slice(0, -1))).map((r) => thin(r, STEP).map(([e, n]) => { const [lon, lat] = fromGrid(e, n); return to([lat, lon]).map((v) => v / 2); })).filter((r) => r.length > 2 && Math.abs(size(r)) >= LEAST).map(deltas);
    if (!rings.length || !(number("kw") > 0)) continue;
    const house = field(row, "geb_id"), slope = Math.round(number("neigung")), wide = plan / Math.cos((slope * Math.PI) / 180);
    const roof = [number("richtung") < 0 ? -1 : Math.round(number("richtung")) % 360, slope, Math.round(wide), number("anzahl"), Math.round(number("kw") * 10) / 10, Math.round(number("str")), ...rings];
    if (houses.has(house)) houses.get(house).push(roof); else houses.set(house, [roof]);
  }
  // From west to east in rows, so that neighbors stand next to each other and the file gets small.
  const spot = ([roof]) => [Math.floor(roof[6][1] / 2000), roof[6][0]];
  return [...houses.values()].sort((a, b) => { const [r, x] = spot(a), [s, y] = spot(b); return r - s || x - y; });
}

const same = (a, b, x, y) => Math.abs(a.up - b.up + (a.east - b.east) * x + (a.north - b.north) * y) < LEVEL && Math.abs(a.east - b.east) < SLOPE && Math.abs(a.north - b.north) < SLOPE;
/** Lays the outlines of one roof, in meters, on the roofs of the map: one piece for each side of a roof that is under them, with how high it is. What has no roof below is left out. */
export function layOn(rings, roof) {
  const all = rings.flat(), [x0, y0, x1, y1] = boxOf(all), whole = rings.reduce((sum, r) => sum + size(r), 0);
  const near = (x, y) => [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([i, j]) => roof(x + i, y + j));
  // Most roofs lie on one side of a roof of the map as a whole.
  const wide = Math.max(1, Math.sqrt(Math.abs(whole)) / 7);
  let one = null, fits = all.every(([x, y]) => near(x, y));
  for (let y = y0 + wide / 2; fits && y < y1; y += wide) for (let x = x0 + wide / 2; fits && x < x1; x += wide) if (within(rings, x, y)) { const p = roof(x, y); fits = Boolean(p) && same((one ??= p), p, x, y); }
  if (fits && one) return sorted(rings).map((r) => ({ ...one, rings: r }));
  // The others are looked at in small cells, and each side of the roof gets the ones that lie on it.
  const cell = Math.abs(whole) > 400 ? CELL * 2 : CELL, w = Math.ceil((x1 - x0) / cell), h = Math.ceil((y1 - y0) / cell), own = new Int16Array(w * h).fill(-1), /** Every side with how many cells it has. */ sides = [];
  filled(rings, x0, y0, cell, w, h).forEach((on, at) => {
    const i = at % w, j = Math.floor(at / w), x = x0 + (i + 0.5) * cell, y = y0 + (j + 0.5) * cell, p = on && roof(x, y);
    if (!p) return;
    let k = sides.findIndex((s) => same(s.side, p, x, y));
    if (k < 0) k = sides.push({ side: p, cells: 0 }) - 1;
    own[at] = k;
    sides[k].cells++;
  });
  return sides.flatMap(({ side, cells }, k) => {
    if (cells < 9) return [];
    const on = (i, j) => i >= 0 && j >= 0 && i < w && j < h && own[j * w + i] === k;
    // A strip along a ridge or beside a wall only means that the two outlines don't fit exactly.
    let core = false;
    for (let j = 1; j < h - 1 && !core; j++) for (let i = 1; i < w - 1 && !core; i++) core = on(i, j) && [-1, 0, 1].every((a) => [-1, 0, 1].every((b) => on(i + a, j + b)));
    if (!core) return [];
    const lines = around(on, w, h).map((r) => thin(r.map(([i, j]) => [x0 + i * cell, y0 + j * cell]), cell === CELL ? STEP : cell)).filter((r) => r.length > 2 && Math.abs(size(r)) >= LEAST);
    return lines.length ? sorted(lines).map((r) => ({ ...side, rings: r })) : [];
  });
}

/** The plants of `solar.json` that already work, by the building they are on: their power together, the first day of the first one, and true if one of them lies on other buildings too. The register only has the power of a whole plant. */
export function plantsOn({ plants, areas }, { scene, center }) {
  const long = METERS * Math.cos((center[0] * Math.PI) / 180);
  const spots = areas.filter(({ mount }) => mount !== "table" && mount !== "carport").flatMap(({ plants: own, at: [lat, lon], turn, pieces }) => {
    const t = (turn * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), built = own.map((i) => plants[i]).filter((p) => p.since);
    return pieces.flatMap(([a, b, d, e]) => { const u = (a + d) / 20, v = (b + e) / 20, at = [lat + (u * s + v * c) / METERS, lon + (u * c - v * s) / long]; return built.map((plant) => ({ at, plant })); });
  });
  const on = [...insideOf(scene, center, spots)].map(([id, found]) => [id, [...new Set(found.map(({ plant }) => plant))]]), many = new Map();
  for (const [, own] of on) for (const p of own) many.set(p, (many.get(p) ?? 0) + 1);
  return Object.fromEntries(on.map(([id, own]) => [id, [Math.round(own.reduce((sum, p) => sum + p.kw, 0) * 10) / 10, own.map((p) => p.since).sort()[0], ...(own.some((p) => many.get(p) > 1) ? [true] : [])]]));
}

/** Everything the page needs, as `openRoofs` in seite/dach.js reads it: the houses of `file` that the map has a roof for. Those at the spots `without` stay out, and `missed` has the spots where the file has no roof, so that nobody believes a house is gone that is still there. */
export function layRoofs({ file, center, reach, roof, without = [], plants = {} }) {
  const [dx, dy] = flatten(file.center)(center).map((v) => v / 2), stretch = Math.cos((center[0] * Math.PI) / 180) / Math.cos((file.center[0] * Math.PI) / 180), kept = without.map(flatten(center)).map((c) => c.map((v) => v / 2));
  const out = { scanned: file.scanned, /** How many roofs each house has. */ houses: [], facts: [], /** The pieces of each roof. One without any has no roof on the map, but still counts for its house. */ pieces: [], plants };
  const met = new Set();
  let lost = 0;
  for (const roofs of file.houses) {
    const outlines = roofs.map((r) => r.slice(6).map((steps) => pairs(ringOf(steps)).map(([x, y]) => [(x - dx) * stretch, y - dy])));
    const asked = kept.flatMap(([x, y], i) => (outlines.some((rings) => within(rings, x, y)) ? [i] : []));
    for (const i of asked) met.add(i);
    if (asked.length || outlines.flat(2).every(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) > reach * 1.05)) continue;
    const laid = outlines.map((rings) => layOn(rings, roof));
    lost += laid.filter((own) => !own.length).length;
    if (!laid.some((own) => own.length)) continue;
    out.houses.push(roofs.length);
    out.facts.push(...roofs.map((r) => r.slice(0, 6)));
    // The height is the one over the first corner, in centimeters, and the slopes are in thousandths.
    out.pieces.push(...laid.map((own) => own.map(({ up, east, north, rings }) => { const steps = rings.map(deltas), [x, y] = steps[0]; return [Math.round((up + (east * x + north * y) / 10) * 100), Math.round(east * 1000), Math.round(north * 1000), ...steps]; })));
  }
  return { file: out, lost, missed: without.filter((_, i) => !met.has(i)) };
}
