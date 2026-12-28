// How much solar power each roof could give, from the state's register of roofs (Solarkataster NRW). `readRoofs` reads the state's file for dachsonne.mjs, and `layRoofs` colors the roofs of the map with it when the page is built. So they always fit the houses that the map has by then.
import { insideOf } from "../packages/opencities/src/builder/about.mjs";
import { boxOf, inside, METERS, simplify, squareMeters as size } from "../packages/opencities/src/builder/geo.mjs";
import { readShapes, readTable } from "../packages/opencities/src/builder/lazio.mjs";
import { fromGrid } from "../packages/opencities/src/builder/nrw.mjs";
import { deltas } from "../packages/opencities/src/builder/paving.mjs";
import { gridOf } from "../packages/opencities/src/builder/water.mjs";
import { flatten } from "../packages/opencities/src/engine/data.ts";
import { partsOf } from "./dachseiten.mjs";
import { kindOf, MODULE, ringOf } from "./seite/dach.js";

/** The state looked at every roof in cells of half a meter, so its outlines are full of steps. Corners that stand out less than this many meters go, which makes the file a third of the size. */
const STEP = 0.6;
/** A smaller piece than this is left out, in square meters. */
const LEAST = 2;

/** A closed outline without the corners that hardly stand out. */
const thin = (ring) => {
  const far = ring.reduce((b, [x, y], i) => (Math.hypot(x - ring[0][0], y - ring[0][1]) > Math.hypot(ring[b][0] - ring[0][0], ring[b][1] - ring[0][1]) ? i : b), 0), r = [...ring.slice(far), ...ring.slice(0, far)];
  return simplify([...r, r[0]], STEP).slice(0, -1);
};
/** Whether a spot is inside the outlines and outside their holes. */
const within = (rings, x, y) => rings.reduce((on, r) => on !== inside([x, y], r), false);
/** The corners of a list of x, y, x, y and so on. */
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]);

/** The roofs in the state's file, house by house: which way each faces as a compass direction, or -1 when it is flat, its slope in degrees, its size along that slope in square meters, how many modules fit, what they give in a year in kilowatt hours, and its outlines in decimeters from `center`, each corner as a step from the one before. The numbers of houses in the land register stay out. */
export function readRoofs(shp, dbf, center) {
  const field = readTable(dbf), to = flatten(center), houses = new Map();
  for (const [row, parts] of readShapes(shp)) {
    const number = (name) => { const v = Number(field(row, name)); if (!Number.isFinite(v)) throw new Error(`${name} isn't a number in row ${row + 1}: ${field(row, name)}`); return v; };
    const plan = Math.abs(parts.reduce((sum, r) => sum + size(r), 0)), rings = parts.map((r) => thin(r.slice(0, -1)).map(([e, n]) => { const [lon, lat] = fromGrid(e, n); return to([lat, lon]).map((v) => v / 2); })).filter((r) => r.length > 2 && Math.abs(size(r)) >= LEAST).map(deltas);
    if (!rings.length || !(number("kw") > 0)) continue;
    if (Math.abs(number("kw") - number("anzahl") * MODULE) > 0.3) throw new Error(`Row ${row + 1} reckons with other modules: ${number("anzahl")} have ${number("kw")} kW.`);
    const house = field(row, "geb_id"), slope = Math.round(number("neigung")), wide = plan / Math.cos((slope * Math.PI) / 180);
    const roof = [number("richtung") < 0 ? -1 : Math.round(number("richtung")) % 360, slope, Math.round(wide), number("anzahl"), Math.round(number("str")), ...rings];
    if (houses.has(house)) houses.get(house).push(roof); else houses.set(house, [roof]);
  }
  // From west to east in rows, so that neighbors stand next to each other and the file gets small.
  const spot = ([roof]) => [Math.floor(roof[5][1] / 2000), roof[5][0]];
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
  // Every part goes with the roof that fills most of it, and every roof with the part that has most of it.
  const most = (shares) => [...shares].reduce((a, b) => (b[1] > a[1] ? b : a))[0], shares = new Map();
  for (const p of parts) { join(p, most(p.roofs)); for (const [r, much] of p.roofs) (shares.get(r) ?? shares.set(r, new Map()).get(r)).set(p, much); }
  for (const [r, own] of shares) join(r, most(own));
  const laid = Map.groupBy(parts, find);
  return [...Map.groupBy(roofs, find)].map(([key, own]) => {
    const facts = own.map((r) => r.facts), sum = (k) => facts.reduce((n, f) => n + f[k], 0), [direction, slope] = facts.reduce((a, b) => (b[2] > a[2] ? b : a));
    return { facts: [direction, slope, sum(2), sum(3), sum(4)], parts: laid.get(key) ?? [] };
  });
}

/** Everything the page needs, as `openRoofs` in seite/dach.js reads it: the houses of `file` that the map has a roof for. `roof` is what `roofsOf` in engine/roof-planes.ts gives. The houses at the spots `without` stay out, also where a neighbor's color would cover them, and `missed` has the spots where the file has no roof, so that nobody believes a house is gone that is still there. */
export function layRoofs({ file, center, reach, roof, without = [], plants = {} }) {
  const [dx, dy] = flatten(file.center)(center).map((v) => v / 2), stretch = Math.cos((center[0] * Math.PI) / 180) / Math.cos((file.center[0] * Math.PI) / 180), kept = without.map(flatten(center)).map((c) => c.map((v) => v / 2));
  const met = new Set(), houses = [], laid = [];
  for (const all of file.houses) {
    const outlines = all.map((r) => r.slice(5).map((steps) => pairs(ringOf(steps)).map(([x, y]) => [(x - dx) * stretch, y - dy])));
    const asked = kept.flatMap(([x, y], i) => (outlines.some((rings) => within(rings, x, y)) ? [i] : []));
    for (const i of asked) met.add(i);
    if (outlines.flat(2).every(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) > reach * 1.05)) continue;
    // The roofs of a house that have the same color and face the same way get the same `kind`, which knows the parts of its house.
    const parts = [], kinds = new Map(), kindAt = (r) => { const key = `${kindOf(r)} ${r[0] < 0 ? "flat" : Math.round(r[0] / 90) % 4}`; return kinds.get(key) ?? kinds.set(key, { parts }).get(key); };
    const roofs = all.map((r, i) => ({ facts: r.slice(0, 5), rings: outlines[i], box: boxOf(outlines[i].flat()), kind: asked.length ? null : kindAt(r) }));
    laid.push(...roofs);
    if (!asked.length) houses.push({ roofs, parts });
  }
  const near = gridOf(laid, (r) => r.box);
  for (const face of roof.faces) {
    const { min, max } = face.box, over = [...near([min.x, min.y, max.x, max.y])].filter(({ box: [a, b, c, d] }) => a < max.x && c > min.x && b < max.y && d > min.y);
    if (over.length) for (const p of partsOf(face, over, (x, y) => roof(x, y) === face)) p.kind.parts.push({ ...p, face });
  }
  const out = { scanned: file.scanned, /** How many roofs each house has. */ houses: [], facts: [], /** The pieces of each roof. One without any is too small for a color or has no roof on the map, but still counts for its house. */ pieces: [], plants };
  let lost = 0;
  for (const { roofs, parts } of houses) {
    const own = joined(roofs, parts);
    lost += own.filter((r) => !r.parts.length).length;
    if (!parts.length) continue;
    out.houses.push(own.length);
    out.facts.push(...own.map((r) => r.facts));
    // The height is the one over the first corner, in centimeters, and the slopes are in thousandths.
    out.pieces.push(...own.map((r) => r.parts.flatMap(({ rings, face: { up, east, north } }) => rings.map((ring) => { const steps = deltas(ring), [x, y] = steps; return [Math.round((up + (east * x + north * y) / 10) * 100), Math.round(east * 1000), Math.round(north * 1000), ...steps]; }))));
  }
  return { file: out, lost, missed: without.filter((_, i) => !met.has(i)) };
}
