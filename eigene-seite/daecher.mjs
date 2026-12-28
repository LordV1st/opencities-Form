// How much solar power each roof could give, from the state's register of roofs (Solarkataster NRW). `readRoofs` reads the state's file for dachsonne.mjs, and `layRoofs` colors the roofs of the map with it when the page is built. So they always fit the houses that the map has by then.
import { insideOf } from "../packages/opencities/src/builder/about.mjs";
import { boxOf, inside, METERS, simplify } from "../packages/opencities/src/builder/geo.mjs";
import { readShapes, readTable } from "../packages/opencities/src/builder/lazio.mjs";
import { fromGrid } from "../packages/opencities/src/builder/nrw.mjs";
import { deltas } from "../packages/opencities/src/builder/paving.mjs";
import { flatten } from "../packages/opencities/src/engine/data.ts";
import { filled, partsOf, size } from "./dachseiten.mjs";
import { MODULE, ringOf, YIELDS, yieldOf } from "./seite/dach.js";

/** The state looked at every roof in cells this wide, in meters, so its outlines are full of steps. */
const CELL = 0.5;
/** Corners that stand out less than this many meters go. */
const STEP = 0.6;
/** A smaller piece than this is left out, in square meters. */
const LEAST = 2;
/** The map is searched in squares this wide, in meters. */
const TILE = 40;

/** A closed outline without the corners that stand out less than `off`. */
const thin = (ring, off) => {
  const far = ring.reduce((b, [x, y], i) => (Math.hypot(x - ring[0][0], y - ring[0][1]) > Math.hypot(ring[b][0] - ring[0][0], ring[b][1] - ring[0][1]) ? i : b), 0), r = [...ring.slice(far), ...ring.slice(0, far)];
  return simplify([...r, r[0]], off).slice(0, -1);
};
/** Whether a spot is inside the outlines and outside their holes. */
const within = (rings, x, y) => rings.reduce((on, r) => on !== inside([x, y], r), false);
/** The corners of a list of x, y, x, y and so on. */
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]);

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

/** The roofs of one house as the map shows them. Where several of the register share a part of a color, they become one, so the numbers on the card are those of what is outlined. `parts` are the colored ones of the house, as `partsOf` finds them, with the side of the roof that each lies on. */
function joined(roofs, parts) {
  const root = new Map(), find = (a) => { while (root.has(a)) a = root.get(a); return a; }, join = (a, b) => { const [p, q] = [find(a), find(b)]; if (p !== q) root.set(p, q); };
  const main = new Map();
  for (const p of parts) {
    let most = null;
    for (const [r, cells] of p.roofs) { if (most === null || cells > p.roofs.get(most)) most = r; if (cells > (main.get(r)?.cells ?? 0)) main.set(r, { cells, part: p }); }
    join(p, most);
  }
  for (const [r, { part }] of main) join(r, part);
  const groups = new Map(), of = (a) => { const k = find(a); return groups.get(k) ?? groups.set(k, { facts: [], parts: [] }).get(k); };
  for (const r of roofs) of(r).facts.push(r.facts);
  for (const p of parts) of(p).parts.push(p);
  return [...groups.values()].map(({ facts, parts: own }) => {
    const sum = (k) => facts.reduce((n, f) => n + f[k], 0), [direction, slope] = facts.reduce((a, b) => (b[2] > a[2] ? b : a));
    // The state's power is rounded for each roof, so the modules say it better for several.
    return { facts: [direction, slope, sum(2), sum(3), Math.round(sum(3) * MODULE * 10) / 10, sum(5)], parts: own };
  });
}

/** Everything the page needs, as `openRoofs` in seite/dach.js reads it: the houses of `file` that the map has a roof for. `roof` is what `roofsOf` in engine/roof-planes.ts gives. The houses at the spots `without` stay out, and `missed` has the spots where the file has no roof, so that nobody believes a house is gone that is still there. */
export function layRoofs({ file, center, reach, roof, without = [], plants = {} }) {
  const [dx, dy] = flatten(file.center)(center).map((v) => v / 2), stretch = Math.cos((center[0] * Math.PI) / 180) / Math.cos((file.center[0] * Math.PI) / 180), kept = without.map(flatten(center)).map((c) => c.map((v) => v / 2));
  const met = new Set(), houses = [], near = new Map();
  /** The squares of the map that a box touches. */
  const squares = function* ([a, b, c, d]) { for (let i = Math.floor(a / TILE); i <= Math.floor(c / TILE); i++) for (let j = Math.floor(b / TILE); j <= Math.floor(d / TILE); j++) yield `${i},${j}`; };
  for (const all of file.houses) {
    const outlines = all.map((r) => r.slice(6).map((steps) => pairs(ringOf(steps)).map(([x, y]) => [(x - dx) * stretch, y - dy])));
    const asked = kept.flatMap(([x, y], i) => (outlines.some((rings) => within(rings, x, y)) ? [i] : []));
    for (const i of asked) met.add(i);
    if (asked.length || outlines.flat(2).every(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) > reach * 1.05)) continue;
    const roofs = all.map((r, i) => ({ facts: r.slice(0, 6), rings: outlines[i], box: boxOf(outlines[i].flat()), kind: houses.length * YIELDS.length + yieldOf({ kw: r[3] * MODULE, year: r[5] }) }));
    for (const r of roofs) for (const key of squares(r.box)) (near.get(key) ?? near.set(key, []).get(key)).push(r);
    houses.push({ roofs, parts: [] });
  }
  for (const face of roof.faces) {
    const { min, max } = face.box, over = new Set();
    for (const key of squares([min.x, min.y, max.x, max.y])) for (const r of near.get(key) ?? []) if (r.box[0] < max.x && r.box[2] > min.x && r.box[1] < max.y && r.box[3] > min.y) over.add(r);
    if (over.size) for (const p of partsOf(face, [...over], (x, y) => roof.face(x, y) === face)) houses[Math.floor(p.kind / YIELDS.length)].parts.push({ ...p, face });
  }
  const out = { scanned: file.scanned, /** How many roofs each house has. */ houses: [], facts: [], /** The pieces of each roof. One without any is too small for a color or has no roof on the map, but still counts for its house. */ pieces: [], plants };
  let lost = 0;
  for (const { roofs, parts } of houses) {
    if (!parts.length) { lost += roofs.length; continue; }
    const own = joined(roofs, parts);
    out.houses.push(own.length);
    out.facts.push(...own.map((r) => r.facts));
    lost += own.filter((r) => !r.parts.length).length;
    // The height is the one over the first corner, in centimeters, and the slopes are in thousandths.
    out.pieces.push(...own.map((r) => r.parts.flatMap(({ rings, face: { up, east, north } }) => rings.map((ring) => { const steps = deltas(ring), [x, y] = steps; return [Math.round((up + (east * x + north * y) / 10) * 100), Math.round(east * 1000), Math.round(north * 1000), steps]; }))));
  }
  return { file: out, lost, missed: without.filter((_, i) => !met.has(i)) };
}
