// Lays model houses on the plots of the new quarters, as their zoning plans allow them, and writes two files for each: one with the plots, such as bauland.json, and one with the houses and gardens on them, such as bauland-haeuser.json. The plots come from the land register of the state, and what only a person can read off a plan is in bauland-plan.json and hammelmann-plan.json. Run it again after a change to any of them, to the model houses or to the rules.
//   node eigene-seite/bauland.mjs
// Behind a proxy, Node needs NODE_USE_ENV_PROXY=1.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { away, dice, inset, inside, metersFrom, simplify, squareMeters, tidy } from "../packages/opencities/src/builder/geo.mjs";
import { getJson, RECENT } from "../packages/opencities/src/builder/net.mjs";
import { fromGrid } from "../packages/opencities/src/builder/nrw.mjs";
import { KINDS, partsOf } from "../site/scripts/art/oelde-musterhaeuser.mjs";
import { ringOf } from "./seite/bau.js";
import { coverOf, DOORS, HOUSES, LIMITS, PLANTS, QUARTERS, TILES, WALLS, ZONES } from "./seite/bauland.js";

const here = dirname(fileURLToPath(import.meta.url)), json = (name) => JSON.parse(readFileSync(join(here, name), "utf8"));
/** The quarters by their id in `QUARTERS` of seite/bauland.js: how their files start, the spot that every meter in them is counted from, where their parcels are in the land register, and what a plot of each zone gets when nothing else is said. The first kinds are the usual ones, and the last one is for small plots. */
const PLACES = {
  weitkamp: { file: "bauland", at: [51.8286, 8.1682], district: "055292111", box: "8.1635,51.8265,8.1742,51.8312", detached: { 1: ["sattel", "zwerch", "giebel"], 2: ["villa", "kubus", "pult", "klein"], 5: ["mfhSattel", "mfhZelt"], 6: ["mfhZelt", "mfhSattel"] }, twin: "doppel" },
  hammelmann: { file: "hammelmann", at: [51.834, 8.1549], district: "055292005", box: "8.1505,51.8318,8.1590,51.8358", detached: { wa3: ["stadtvilla", "breit"] }, twin: "halb" },
};
/** The same with everything that the files say about a quarter: `plan` is what a person read off, `onGrid` turns a spot of the state's grid into meters, and `paved` holds what is paved in its streets, as outlines and their holes. A plan leaves out what its quarter doesn't have. */
export function placeOf(id) {
  const place = PLACES[id], plan = { ends: [], rows: {}, strip: [], funded: [], fill: [], stands: [], lanes: [], bays: [], ways: [], things: [], trees: [], ...json(`${place.file}-plan.json`) }, meters = metersFrom(place.at);
  return { id, ...place, plan, meters, onGrid: ([east, north]) => { const [lon, lat] = fromGrid(east, north); return meters([lat, lon]); }, paved: json(`${place.file}-strassen.json`).streets.filter((f) => !["verge", "lawn", "bed"].includes(f.kind)).map(({ ring, holes = [] }) => [ring, ...holes].map(pairsOf)) };
}
const { abs, atan2, cos, floor, hypot, max, min, PI, round, sin } = Math, tenth = (v) => round(v * 10) / 10, flat = (ring) => ring.flat().map(tenth), pairsOf = (flat) => flat.flatMap((v, i) => (i % 2 ? [] : [[v, flat[i + 1]]]));

/** How close to the line between two plots a house may stand. */
const apartOf = (zone) => (ZONES[zone].flats ? LIMITS.flatsApart : LIMITS.apart);
/** Where a garage starts, seen from the street. */
const GARAGE = KINDS.garage, SET_BACK = LIMITS.garage + 0.1;
/** Hedges beside a street and beside any other public way, a little lower than they may be, and how wide they are. */
export const LOW = LIMITS.hedge - 0.1, HIGH = LIMITS.high - 0.4;
const WIDE = 0.6, /** A parking space, and the bed with a tree beside five of them, in meters. */ SPACE = { wide: 2.5, deep: 5, bed: 2 }, CLIPPED = Object.keys(PLANTS).slice(0, 2);

// ---- Flat geometry in meters. Every outline runs against the clock, so the inside is to the left of each edge.
const sub = ([a, b], [c, d]) => [a - c, b - d], go = ([a, b], [u, v], k) => [a + u * k, b + v * k], dot = ([a, b], [c, d]) => a * c + b * d;
export const edgesOf = (ring) => ring.flatMap((a, i) => { const b = ring[(i + 1) % ring.length], d = sub(b, a), long = hypot(...d), u = [d[0] / long, d[1] / long]; return long < 0.01 ? [] : [{ a, b, u, v: [-u[1], u[0]], long }]; });
const areaOf = (ring) => (ring.length > 2 ? abs(squareMeters(ring)) : 0);
/** The part of an outline to the left of a line. */
const leftOf = (ring, { a, v }) => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], [s, t] = [p, q].map((r) => dot(sub(r, a), v)); return [...(s >= 0 ? [p] : []), ...(s * t < 0 ? [go(p, sub(q, p), s / (s - t))] : [])]; });
/** An outline without the arms that stick out of it, such as the narrow way to a plot in the second row. */
function body(ring) {
  const all = edgesOf(ring), i = all.findIndex((e, k) => dot(all[(k + 1) % all.length].u, e.v) < -0.05);
  return i < 0 ? ring : body([all[i], all[(i + 1) % all.length]].map((e) => leftOf(ring, e)).sort((a, b) => areaOf(b) - areaOf(a))[0]);
}
const isConvex = (ring) => body(ring) === ring;
/** The part of an outline inside another one. The one without dents cuts the other. When both have some, the second one loses what lies behind them. */
const clip = (ring, by) => (isConvex(ring) ? edgesOf(ring).reduce(leftOf, by) : edgesOf(body(by)).reduce(leftOf, ring));
/** How far a spot is from an edge. */
const off = (p, { a, u, long }) => hypot(...sub(p, go(a, u, max(0, min(long, dot(sub(p, a), u))))));
/** How close two outlines come, or an outline and an edge. */
const gap = (ring, edge) => min(...ring.map((p) => off(p, edge)), ...edgesOf(ring).flatMap((e) => [off(edge.a, e), off(edge.b, e)]));
export const within = (ring, all) => ring.every((p) => inside(p, all)) && !all.some((p) => inside(p, ring));
/** An outline without the corners that lie on a straight line between others. */
const straight = (ring) => { const first = ring.reduce((best, p, i) => (p[0] + p[1] < ring[best][0] + ring[best][1] ? i : best), 0), turned = [...ring.slice(first), ...ring.slice(0, first)]; return tidy(simplify([...turned, turned[0]], 0.12).slice(0, -1)); };
/** The grid of a front, with x along the street and y away from it. */
const spotOn = ({ a, u, v }) => (x, y) => go(go(a, u, x), v, y);
const boxOn = (front, x0, x1, y0, y1) => { const at = spotOn(front); return [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)]; };
const spanOn = ({ a, u }, ring) => { const all = ring.map((p) => dot(sub(p, a), u)); return [min(...all), max(...all)]; };
const angleOf = ({ u }) => (atan2(u[1], u[0]) * 180) / PI;

// ---- The plots, and what lies beyond each of their edges.
const USES = { Wohnbaufläche: "plot", Straßenverkehr: "street", Grünanlage: "green" };
/** The outline as the register has it, with the same corners as those of the neighbors, and one without the corners that lie on a straight line. */
const outlines = (outline) => ({ outline, ring: straight(outline) });
async function parcels({ box, district, plan: { plots, streets = [] }, meters }) {
  const { features } = await getJson(`https://ogc-api.nrw.de/lika/v1/collections/flurstueck/items?f=json&limit=1000&bbox=${box}`, { maxAge: RECENT });
  return features.flatMap(({ properties: p, geometry: { type, coordinates } }) => {
    // Some parcels are only a few square centimeters large.
    if (p.flurschl !== district || p.flaeche < 1) return [];
    const [outer] = type === "MultiPolygon" ? coordinates[0] : coordinates, nr = Number(p.flstnrzae);
    // Where houses stand already, the plan names the plots that are still to be built on, and the ways between them.
    return [{ nr, use: plots ? (plots.includes(nr) ? "plot" : streets.includes(nr) ? "street" : "open") : USES[p.tntxt?.split(";")[0]] ?? "open", area: round(p.flaeche), street: p.lagebeztxt?.split(";")[0], ...outlines(outer.slice(0, -1).map(([lon, lat]) => meters([lat, lon]))) }];
  });
}
/** An edge in stretches, by what lies beyond them: `[{ to, nr, from, till }]` in meters along it. */
function beyond(edge, nr, list) {
  const n = max(2, round(edge.long / 0.25)), runs = [];
  for (let i = 0; i < n; i++) {
    const p = go(go(edge.a, edge.u, ((i + 0.5) / n) * edge.long), edge.v, -0.4), other = list.find((q) => q.nr !== nr && inside(p, q.ring)), to = other?.use ?? "open", last = runs.at(-1);
    if (last?.to === to && last.nr === other?.nr) last.till = ((i + 1) / n) * edge.long; else runs.push({ to, nr: other?.nr, from: (i / n) * edge.long, till: ((i + 1) / n) * edge.long });
  }
  return runs;
}
/** Every plot with its part of a building field. */
function plotsOf(list, { id, plan, onGrid }) {
  const [low, high, both] = Object.keys(QUARTERS[id].noise), windows = plan.windows.map(({ zone, ring }) => ({ zone, ring: ring.map(onGrid) })), loud = Object.fromEntries(Object.entries(plan.loud).map(([name, rings]) => [name, rings.map((r) => tidy(r.map(onGrid)))])), rows = [...plan.twins, ...Object.values(plan.rows)], plots = [];
  for (const p of list) {
    if (p.use !== "plot") continue;
    // The corner of a neighboring field may reach in by a few centimeters, because two drawings lie on each other.
    const [{ zone, part, whole }] = windows.map(({ zone, ring }) => ({ zone, whole: ring, part: clip(ring, p.ring) })).sort((a, b) => areaOf(b.part) - areaOf(a.part)), size = areaOf(part);
    if (size < 20) continue;
    const field = straight(part), share = (rings) => rings.reduce((sum, r) => sum + areaOf(clip(r, field)), 0) / size, louder = share(loud.louder);
    plots.push({ ...p, zone, field, whole, noise: louder < 0.02 ? low : louder > 0.98 ? high : both, sixty: share(loud.sixty) > 0.02, row: rows.find((r) => r.includes(p.nr)) ?? [], edges: edgesOf(p.ring).map((e) => ({ ...e, runs: beyond(e, p.nr, list) })) });
  }
  // One plot only touches the street with a corner, so its way in starts there.
  const streets = list.filter((p) => p.use === "street").flatMap((p) => edgesOf(p.ring));
  for (const p of plots) if (!p.edges.some((e) => e.runs.some((r) => r.to === "street"))) {
    const far = (q) => min(...streets.map((s) => off(q, s))), [e, atEnd] = p.edges.flatMap((e) => [[e, false, far(e.a)], [e, true, far(e.b)]]).sort((a, b) => a[2] - b[2] || b[0].long - a[0].long)[0];
    e.runs = [{ ...e.runs[0], to: "street", nr: undefined, from: atEnd ? e.long - 3.5 : 0, till: atEnd ? e.long : 3.5 }, { ...e.runs[0], from: atEnd ? 0 : 3.5, till: atEnd ? e.long - 3.5 : e.long }];
  }
  return plots;
}
/** The outline of the whole quarter: the border of the plan from the open data of the town, up to the lines where the houses end. */
function frameOf({ plan, meters, onGrid }) {
  const { center } = json("../places/de/oelde/place.json"), { rings: [ring] } = json("plaene.json").plans.find((p) => p.kind === "b" && p.nr === String(plan.plan) && !p.change);
  return straight(plan.ends.map((line) => edgesOf(line.map(onGrid))[0]).reduce(leftOf, ringOf(ring, center).map(meters)));
}

// ---- A house on each plot.
/** Where panels look, as [to the right, away from the street]. */
const LOOKS = { front: [0, -1], back: [0, 1], left: [-1, 0], right: [1, 0] };
/** Whether whoever stands behind a house looks at the loud road, in the direction `road`, where it is too loud for a terrace. */
const loudBehind = ({ sixty }, { v }, road) => sixty && v[0] * sin((road * PI) / 180) + v[1] * cos((road * PI) / 180) > 0.5;
/** How far something on the grid of a front looks south, from -1 to 1. */
const south = ({ u, v }, [x, y]) => -(u[1] * x + v[1] * y);
/** The sunniest side for the panels of a kind. */
const sunniest = (kind, front, flip) => Object.keys(KINDS[kind].extras).map((extra) => { const [x, y] = LOOKS[extra]; return { extra, sun: south(front, [flip ? -x : x, y]) }; }).sort((a, b) => b.sun - a.sun)[0];

/** Where a car comes in, as the outline of its way to `y` between x0 and x1, or null when that leaves the plot or cuts through the house. */
function wayIn(front, run, ring, x0, x1, y, house) {
  const wide = min(x1 - x0, run.till - run.from), from = max(run.from, min(run.till - wide, x0)), bend = max(0.8, min(house, y) - 0.8), at = spotOn(front);
  if (wide < 1.5) return null;
  const way = [at(from, 0.05), at(from + wide, 0.05), at(x1, bend), ...(y > bend + 0.01 ? [at(x1, y), at(x0, y)] : []), at(x0, bend)];
  return way.every((p) => away(p, ring) < 0.12) ? { way, bent: abs(from - x0) } : null;
}
/** Whether a spot lies on something that the town paves. */
export const isPaved = ({ paved }, p) => paved.some(([ring, ...holes]) => inside(p, ring) && !holes.some((h) => inside(p, h)));

/** The best spot for one of these kinds on a plot of its own. `twin` is the plot of the other half of the house, and `back` how far that one stands from the street. */
function placed(place, plot, kinds, twin, back) {
  const { ring, field, edges, zone, area } = plot, { flats } = ZONES[zone], apart = apartOf(zone), shared = twin && edges.find((e) => e.runs.some((r) => r.nr === twin && r.till - r.from > 5));
  const ways = edges.flatMap((front) => { const run = front.runs.filter((r) => r.to === "street" && r.till - r.from > 1.5).sort((a, b) => b.till - b.from - a.till + a.from)[0]; return run ? [{ front, run }] : []; }), paved = ways.filter(({ front, run }) => isPaved(place, spotOn(front)((run.from + run.till) / 2, -1.2))), long = (paved.length ? paved : ways).filter(({ front }) => front.long > 8);
  let best = null;
  // Nobody drives in across the green strip beside the road in the east, except to a plot that has no other way. Short edges are the cut corners at a crossing, or the narrow way to a plot in the second row.
  for (const { front, run } of long.length ? long : ways) {
    const [from, to] = spanOn(front, ring), deep = spanOn({ a: front.a, u: front.v }, ring)[1], flip = Boolean(shared) && dot(sub(go(shared.a, shared.u, shared.long / 2), front.a), front.u) < (from + to) / 2, others = edges.filter((e) => e !== front && e !== shared);
    for (const [rank, kind] of kinds.entries()) {
      const { wide, deep: far } = KINDS[kind], sun = 2.2 * south(front, [0, 1]) + 1.6 * max(0, sunniest(kind, front, flip)?.sun ?? 0);
      if (wide * far > ZONES[zone].share * area) continue;
      for (let y = back ?? 3; y <= (back ?? 14); y += 0.25) for (let x = from; x + wide <= to + 0.1; x += twin ? 0.05 : 0.25) {
        const box = boxOn(front, x, x + wide, y, y + far), base = sun - 1.1 * rank - 0.35 * abs(y - 4) + 0.12 * min(12, deep - y - far) + 0.06 * max(x - from, to - x - wide);
        if (best && base + 9.3 < best.score) continue;
        if (!within(box, field.length > 2 ? field : ring) || !within(box, ring) || (shared && gap(box, shared) > 0.12)) continue;
        // Beside a public green the building field alone says how close a house may come.
        if (others.some((e) => gap(box, e) < (e.runs.every((r) => r.to === "street" || r.to === "green") ? 1 : apart))) continue;
        const spots = flats
          ? [[x - 11.1, x - 0.5], [x + wide + 0.5, x + wide + 11.1]].map(([a, b]) => ({ x0: a, x1: b, y: 0.6, long: 20, clear: 0.3 }))
          : [[x - 3.2, 0], [x - 3.8, 0.6], [x + wide, 0], [x + wide + 0.6, 0.6], [from + 0.15, 1], [to - 3.35, 1]].flatMap(([a, room]) => [y + 1, y + 3, SET_BACK].map((b) => ({ x0: a, x1: a + GARAGE.wide, y: max(SET_BACK, b), long: GARAGE.deep, clear: 0.05, room })));
        let car = null;
        for (const s of spots) {
          if (s.x1 > x + 0.01 && s.x0 < x + wide - 0.01) continue;
          const room = boxOn(front, s.x0, s.x1, s.y, s.y + s.long), near = min(...edges.filter((e) => e !== front).map((e) => gap(room, e)));
          if (!within(room, ring) || near < s.clear || (!flats && others.some((e) => e.runs.some((r) => r.to === "street") && gap(room, e) < 1))) continue;
          const way = wayIn(front, run, ring, s.x0, s.x1, flats ? s.y + 1 : s.y, y);
          if (!way) continue;
          const score = (s.room ? 0.4 : 0.8) + (near < 0.5 ? 0.5 : 0) - 0.1 * abs(s.y - y - 1) - 0.12 * way.bent;
          if (!car || score > car.score) car = { ...s, ...way, score };
        }
        const score = base + (car ? 8 + car.score : 0);
        if (!best || score > best.score) best = { score, plot, kind, front, flip, x, y, car };
      }
    }
  }
  if (!best) throw new Error(`No house fits on plot ${plot.nr}.`);
  return best;
}
/** Houses that touch each other stand in one line: terraces wall to wall, and chain houses with a garage in between. */
function rowOf({ plan }, kind, plots) {
  const main = plots[floor(plots.length / 2)].edges.map((e) => ({ e, run: e.runs.find((r) => r.to === "street") })).filter(({ run }) => run).sort((a, b) => b.run.till - b.run.from - a.run.till + a.run.from)[0].e;
  const row = plots.map((plot) => { const [from, to] = spanOn(main, plot.ring.filter((p) => dot(sub(p, main.a), main.v) < 2)); return { plot, from, to }; }).sort((a, b) => a.from - b.from);
  const spots = row.map((r, i) => {
    const last = i === row.length - 1, end = kind === "reihe" && (!i || last), name = end ? `${kind}Ende` : kind, { wide } = KINDS[name];
    // The first and the last house of a terrace keep away from the end of the row. The garage of a chain house ends at the next plot.
    return { ...r, kind: name, flip: end && last, x: end ? (i ? r.from : r.to - wide) : kind === "kette" && !i ? r.to - wide : r.from };
  });
  // The outlines of the register and of the plan differ by a few centimeters where the houses touch.
  const stands = ({ plot, kind: name, x }, y) => { const { wide, deep, garage } = KINDS[name], box = (till) => boxOn(main, x + 0.15, x + till - 0.15, y, y + deep); return within(box(wide), plot.ring) && within(box(garage?.x0 ?? wide), plot.field); };
  // A terrace has one front, while a chain may step back where its street bends. Where the garden behind is loud, the houses leave room for one in front of them.
  const steps = Array.from({ length: 40 }, (_, i) => (plots.some((p) => loudBehind(p, main, plan.road)) ? 8.25 : 3) + i * 0.25), front = (list) => steps.find((y) => list.every((s) => stands(s, y)));
  return spots.map((s) => {
    const y = front(kind === "kette" ? [s] : spots);
    if (y === undefined) throw new Error(`No ${s.kind} fits on plot ${s.plot.nr}.`);
    return { ...s, y, front: main };
  });
}

// ---- Gardens.
const roundTo = (list) => list.map((v) => round(v * 100) / 100);
/** Something that lies on the ground, and a house or a garage with its corner at x and y on the grid of a front, both as the page reads them. */
const floorOf = (kind, turn, ring) => ({ kind, turn: tenth(turn), ring: roundTo(ring.flat()) }), houseOf = (kinds, front, x, y, flip) => ({ kinds, at: roundTo(spotOn(front)(x, y)), turn: round(angleOf(front) * 100) / 100, ...(flip && { flip: true }) });
/** A kind of house with the panels that get the most sun. */
const equipped = (kind, front, flip) => { const sunny = sunniest(kind, front, flip); return [kind, ...(sunny ? [`${kind}:${sunny.extra}`] : [])]; };
/** Where a house may really stand: the building field without what is too close to a neighbor. Houses in a row and the halves of one house may touch the next. */
function roomOf({ zone, ring, field, whole, edges, row }) {
  const apart = apartOf(zone), beside = (e) => e.runs.some((r) => (r.to === "plot" || r.to === "open") && r.till - r.from > 1 && !row.includes(r.nr));
  // A building field without dents can cut a plot that has some. One with dents was cut to the plot before.
  return straight(clip(isConvex(whole) ? whole : field, inset(ring, edges.map((e) => (beside(e) ? apart : 0)))));
}
/** Everything on one plot: the house, where cars and people come in, the terrace and a tree. Later floors cover earlier ones. */
function settled({ plan }, { plot, front, kind, flip = false, x, y, car }, random) {
  const { wide, deep, door, garage } = KINDS[kind], turn = angleOf(front), at = spotOn(front), { ring, zone, edges } = plot, { flats } = ZONES[zone], side = (v) => (flip ? x + wide - v : x + v);
  const floors = [], trees = [], built = [], gaps = [], houses = [], lay = (what, outline) => floors.push(floorOf(what, turn, outline));
  const house = (kinds, x0, y0) => houses.push(houseOf(kinds, front, x0, y0, flip));
  house(equipped(kind, front, flip), flip ? x + wide : x, y);
  lay("lawn", plot.outline);
  built.push(boxOn(front, x, x + (garage?.x0 ?? wide), y, y + deep));
  /** Something flat on the grid of the front, if all of it lies on the plot. */
  const patch = (what, x0, x1, y0, y1) => { const box = boxOn(front, min(x0, x1), max(x0, x1), y0, y1), ok = within(box, ring); if (ok) lay(what, box); return ok; };
  /** The way from the street to a spot. */
  const way = (what, outline) => { lay(what, outline); gaps.push(outline); };
  /** How many square meters may still be built on or paved. */
  const left = () => coverOf(plot)[1] - built.reduce((sum, b) => sum + areaOf(b), 0) - floors.reduce((sum, f) => sum + (f.kind === "stones" || f.kind === "slabs" ? areaOf(pairsOf(f.ring)) : 0), 0);
  const step = side(door), low = y - 0.9;
  let /** The ground below a carport, which is open. */ under = null;
  if (flats) {
    if (car) {
      way("stones", car.way);
      // Eight spaces beside the lane, and a tree in the bed at each end.
      const right = car.x0 > x, [lane, park] = right ? [[car.x0, car.x0 + 5.5], [car.x0 + 5.5, car.x1]] : [[car.x1 - 5.5, car.x1], [car.x0, car.x1 - 5.5]];
      patch("stones", ...lane, 0.6, car.y + car.long); patch("stones", ...park, car.y, car.y + car.long);
      for (let i = 1; i < 8; i++) patch("slabs", ...park, car.y + (car.long * i) / 8 - 0.06, car.y + (car.long * i) / 8 + 0.06);
      const m = (park[0] + park[1]) / 2; for (const [a, b] of [[car.y + car.long, car.y + car.long + 2.4], [car.y - 0.1, car.y + 0.1]]) if (b - a > 1 && patch("bed", ...park, a, b)) for (const t of [m - 1.3, m + 1.3]) trees.push(at(t, (a + b) / 2));
    }
    for (const u of [0.24, 0.76]) patch("slabs", x + wide * u - 1.8, x + wide * u + 1.8, y + deep, y + deep + 2.6);
  } else {
    if (garage) { const [a, b] = [x + garage.x0, x + wide]; way("stones", boxOn(front, a + 0.2, b - 0.2, 0.05, y + garage.y)); built.push(boxOn(front, a, b, y + garage.y, y + garage.y + garage.deep)); }
    else if (car) {
      way("stones", car.way);
      const open = random() < 0.35 ? "carport" : "garage";
      // On the smallest plots the car stands in the open, or nothing would be left for a terrace.
      if (left() > GARAGE.wide * GARAGE.deep + 14) { house([open], flip ? car.x1 : car.x0, car.y); built.push(boxOn(front, car.x0, car.x1, car.y, car.y + car.long)); if (open === "carport") under = built.at(-1); }
    }
    // The middle houses of a terrace have their parking space in front of them.
    else { const [a, b] = flip ? [x + 0.1, x + 2.6] : [x + wide - 2.6, x + wide - 0.1]; way("stones", boxOn(front, a, b, 0.05, LIMITS.garage)); }
  }
  // To the door straight from the street, or from the way of the cars where the street doesn't reach that far.
  const straightOn = boxOn(front, step - 0.6, step + 0.6, 0.05, y), drive = car ?? (garage && { x0: x + garage.x0, x1: x + wide }), own = edges.includes(front), run = own && front.runs.find((r) => r.to === "street" && r.from < step - 0.6 && r.till > step + 0.6);
  if (own ? run : straightOn.every((p) => away(p, ring) < 0.3)) way("slabs", straightOn);
  else { const end = drive.x0 > x ? drive.x0 + 0.1 : drive.x1 - 0.1; patch("slabs", step - 0.6, step + 0.6, low - 0.6, y); patch("slabs", step < end ? step - 0.6 : end, step < end ? end : step + 0.6, low - 0.6, low + 0.6); }
  const loud = loudBehind(plot, front, plan.road), sill = garage?.x0 ?? wide;
  if (!flats) {
    // The terrace takes what the plan leaves for it, up to a usual size.
    const [near, till] = loud ? [door + 0.7, sill - 0.2] : [sill * 0.94, sill * 0.08], room = min(18, left() - 1);
    for (const far of [3.2, 2.2]) { const long = min(abs(till - near), 6.6, room / far); if (long > 2.4 && patch("slabs", side(near), side(near + Math.sign(till - near) * long), ...(loud ? [y - far, y] : [y + deep, y + deep + far]))) break; }
    if (!loud) for (const [a, b] of [[x + 0.1, step - 0.95], [step + 1.1, x + sill - 0.1]]) if (b - a > 1.2) patch("bed", a, b, y - 1, y);
  }
  // One small tree behind the house, where it has room.
  const [from, to] = spanOn(front, ring), corners = [from + 3, to - 3, (from + to) / 2].flatMap((a) => [6.5, 5, 3.6].map((b) => at(a, y + deep + b))).filter((p) => inside(p, ring) && edges.every((e) => off(p, e) > 1.8) && built.every((b) => away(p, b) > 2.4));
  if (zone !== 3 && !plan.strip.includes(plot.nr) && corners.length) trees.push(corners[floor(random() * corners.length)]);
  // Whoever wants to walk here starts in the street, on the way to the door.
  const walk = at(gaps.at(-1) === straightOn ? step : (drive.way ? dot(sub(drive.way[0], front.a), front.u) + 1.5 : (drive.x0 + drive.x1) / 2), -2.5);
  // It counts as built on already, so it isn't laid before the terrace has its size.
  if (under) lay("stones", under);
  return { houses, floors, trees, built, gaps, walk };
}

/** Hedges along every border: low ones to the street, higher ones to other public ways, and one between two gardens now and then. They leave room for doors, garages, whoever drives out and `parked`, where cars drive and stand between the houses. */
function hedgesOf(plots, parked, random) {
  const out = [], streets = plots.flatMap((p) => p.edges.flatMap((e) => e.runs.filter((r) => r.to === "street").map((r) => ({ ...e, a: go(e.a, e.u, r.from), b: go(e.a, e.u, r.till), long: r.till - r.from })))), all = plots.flatMap((p) => p.built);
  for (const p of plots) for (const e of p.edges) for (const r of e.runs) {
    const low = r.to === "street", green = r.to === "green", chance = random();
    // Between two gardens stands one hedge at most, and not everywhere.
    if (!low && !green && ((r.nr && plots.some((q) => q.nr === r.nr) && r.nr < p.nr) || chance > 0.6)) continue;
    const kind = CLIPPED[floor(random() * CLIPPED.length)], inset = low ? 0.55 : 0.45, spots = [];
    const close = () => { if (spots.length > 6) out.push({ kind, wide: WIDE, tall: low ? LOW : HIGH, line: flat([spots[0], spots.at(-1)]) }); spots.length = 0; };
    for (let t = r.from + 0.5; t <= r.till - 0.4; t += 0.25) {
      const q = go(go(e.a, e.u, t), e.v, inset);
      if (all.some((b) => away(q, b) < 0.9) || [...p.gaps, ...parked].some((g) => away(q, g) < 0.65) || p.edges.some((o) => o !== e && off(q, o) < 0.45) || (!low && streets.some((s) => off(q, s) < (green ? 1.2 : 3)))) close(); else spots.push(q);
    }
    close();
  }
  return out;
}

/** What cars and people get on the ground where a person laid it out: the lanes, the parking spaces along them with a tree after five at most, and the ways to the doors. */
function yardsOf({ plan: { lanes, bays, ways }, onGrid }) {
  const alongside = (line) => edgesOf(line.map(onGrid))[0], strip = (front, from, till, low, high) => ({ turn: angleOf(front), ring: boxOn(front, from, till, low, high) }), floors = [], trees = [], add = (kind, { turn, ring }) => { floors.push(floorOf(kind, turn, ring)); return ring; };
  const paths = ways.map(({ nr, line, wide }) => { const front = alongside(line); return { nr, ...strip(front, 0, front.long, -wide / 2, wide / 2) }; });
  const cars = lanes.map(({ line, wide }) => { const front = alongside(line); return add("stones", strip(front, 0, front.long, -wide / 2, wide / 2)); });
  const spaces = [];
  for (const line of bays) {
    const front = alongside(line), at = spotOn(front), groups = max(1, Math.ceil(front.long / (5 * SPACE.wide + SPACE.bed))), each = front.long / groups, many = floor((each - SPACE.bed) / SPACE.wide); spaces.push(strip(front, 0, front.long, 0, SPACE.deep).ring);
    for (let i = 0; i < groups; i++) {
      // The bed with its tree comes first, and takes what the spaces leave.
      const from = i * each, start = from + each - many * SPACE.wide;
      add("bed", strip(front, from, start, 0, SPACE.deep)); trees.push(at((from + start) / 2, SPACE.deep / 2)); add("stones", strip(front, start, from + each, 0, SPACE.deep));
      for (let k = 0; k <= many; k++) add("slabs", strip(front, start + k * SPACE.wide - 0.06, start + k * SPACE.wide + 0.06, 0, SPACE.deep));
    }
  }
  return { floors, trees, paths, cars, spaces };
}
/** The houses on a plot where a person said where they stand, with the ways to their doors, their terraces and some trees. */
function arranged(place, plot, yards) {
  const { plan, onGrid } = place, own = yards.paths.filter((w) => w.nr === plot.nr), outside = (p) => isPaved(place, p) || !inside(p, plot.ring), made = { houses: [], floors: [], trees: [], built: [], gaps: [...own.map((w) => w.ring), ...yards.cars], walk: null, front: null, kind: null }, lay = (kind, front, x0, x1, y0, y1) => made.floors.push(floorOf(kind, angleOf(front), clip(boxOn(front, x0, x1, y0, y1), plot.ring)));
  made.floors.push(floorOf("lawn", 0, plot.outline), ...own.map((w) => floorOf("slabs", w.turn, clip(w.ring, plot.ring))));
  for (const stand of plan.stands.filter((s) => s.nr === plot.nr)) {
    const { row, x = 0, y = 0, look } = stand, side = stand.line ? edgesOf(stand.line.map(onGrid))[0] : edgesOf(plan.windows[stand.window].ring.map(onGrid))[stand.side];
    let from = x;
    for (const [i, kind] of row.entries()) {
      const { wide, deep, door, ring, storeys } = KINDS[kind], flip = stand.flip ?? (kind.endsWith("Ende") && i > 0);
      // Whoever looks along the street sees the front of a house that turns its gable to it.
      const front = look === "left" ? { a: spotOn(side)(from, y + wide), u: side.v.map((v) => -v), v: side.u } : { ...side, a: spotOn(side)(from, y) }, at = spotOn(front), step = flip ? wide - door : door;
      from += wide; made.front ??= front; made.kind ??= kind;
      made.houses.push(houseOf(equipped(kind, front, flip), front, flip ? wide : 0, 0, flip)); made.built.push(ring ? ring.map((p) => at(...p)) : boxOn(front, 0, wide, 0, deep));
      if (!storeys) continue;
      // From the door straight on, until there is a way, a lane or the street.
      const open = (p) => made.gaps.some((g) => inside(p, g)) || outside(p), far = Array.from({ length: 80 }, (_, k) => 0.5 + k * 0.25).find((d) => open(at(step, -d)));
      if (!far) throw new Error(`Nothing leads to the door of the ${kind} on plot ${plot.nr}.`);
      // Only a house with shops has an outline of its own.
      if (ring) { lay("slabs", front, 0.4, ring[1][0] - 0.2, -2.2, 0); for (const u of [door, ring[1][0] * 0.62]) { lay("slabs", front, u - 1.3, u + 1.3, -far - 0.3, 0); made.gaps.push(boxOn(front, u - 1.3, u + 1.3, -far - 0.3, 0)); } }
      else { const wayTo = boxOn(front, step - 0.65, step + 0.65, -far - 0.1, 0); lay("slabs", front, step - 0.65, step + 0.65, -far - 0.1, 0); made.gaps.push(wayTo); }
      made.walk ??= at(step, -max(far, 2));
      if (row.length === 1 && wide < 12) lay("slabs", front, 1, 6.4, deep, deep + 3);
      else if (row.length > 1) { lay("slabs", front, wide * 0.08, wide * 0.82, deep, deep + 3); if (i % 2) made.trees.push(at(wide / 2, deep + 6.4)); lay("bed", front, step + 0.9, wide - 0.2, -0.9, 0); }
      else if (!ring) for (const u of [0.24, 0.76]) lay("slabs", front, wide * u - 1.8, wide * u + 1.8, deep, deep + 2.6);
    }
  }
  made.also = [...new Set(plan.stands.filter((s) => s.nr === plot.nr).flatMap((s) => s.row))].filter((kind) => KINDS[kind].storeys && HOUSES[kind] !== HOUSES[made.kind]);
  if (!made.front) throw new Error(`Nothing stands on plot ${plot.nr}.`);
  // Garages have no door, so a walk to them starts where the cars drive in.
  made.walk ??= plan.lanes.map(({ line }) => line.map(onGrid)).find(([, end]) => inside(end, plot.ring))[0];
  return made;
}

/** The whole quarter for the page: its plots, and what stands and lies on them. */
function quarter(place, list) {
  const { plan, at, detached, twin } = place, plots = plotsOf(list, place), byNr = new Map(plots.map((p) => [p.nr, p])), spots = new Map(), looks = new Map(), look = (nr, random) => ({ wall: floor(random() * WALLS.length), tile: random() < 0.55 ? 0 : 1 + floor(random() * (TILES.length - 1)), door: floor(random() * DOORS.length) });
  const byHand = new Set(plan.stands.map((s) => s.nr));
  for (const [kind, nrs] of Object.entries(plan.rows)) { const same = look(nrs[0], dice(nrs[0])); for (const s of rowOf(place, kind, nrs.map((nr) => byNr.get(nr)))) { spots.set(s.plot.nr, s); looks.set(s.plot.nr, same); } }
  // The two halves of a house stand in one line and look the same, as the plan asks.
  for (const [a, b] of plan.twins) {
    const same = look(a, dice(a)); looks.set(a, same); looks.set(b, same);
    if (byHand.has(a)) continue;
    const one = placed(place, byNr.get(a), [twin], b); spots.set(a, one); spots.set(b, placed(place, byNr.get(b), [twin], a, one.y));
  }
  for (const [i, plot] of plots.entries()) {
    if (!looks.has(plot.nr)) looks.set(plot.nr, look(plot.nr, dice(plot.nr * 7 + 1)));
    if (byHand.has(plot.nr) || spots.has(plot.nr)) continue;
    const usual = detached[plot.zone], many = min(3, usual.length), turned = [...usual.slice(0, many).map((_, k) => usual[(k + i) % many]), ...usual.slice(many)];
    spots.set(plot.nr, placed(place, plot, turned));
  }
  const houses = [], floors = [], trees = [], random = dice(plan.plan), yards = yardsOf(place), planted = (at, k = 1) => ({ kind: CLIPPED[0], at: at.map(tenth), wide: tenth(2.2 * k), tall: tenth(2.4 * k), foot: tenth(1.7 * k) });
  for (const plot of plots) {
    const spot = spots.get(plot.nr), made = spot ? { ...spot, ...settled(place, spot, random) } : arranged(place, plot, yards);
    // Whoever looks at a plot stands in its street.
    Object.assign(plot, { built: made.built, gaps: made.gaps, walk: made.walk, kind: made.kind, also: made.also, facing: (round(-angleOf(made.front)) + 360) % 360 });
    houses.push(...made.houses.map((h) => ({ nr: plot.nr, ...h, ...looks.get(plot.nr) }))); floors.push(...made.floors);
    trees.push(...made.trees.map((at) => planted(at)));
  }
  trees.push(...[...yards.trees, ...plan.trees.map(place.onGrid)].map((at) => planted(at, 1.5)));
  for (const { kind, at, turn } of plan.things) houses.push({ kinds: [kind], at: roundTo(place.onGrid(at)), turn, wall: 0, tile: 0, door: 0 });
  const free = plan.free?.plots ?? {}, fill = new Map(plan.fill.flatMap(({ by, plots }) => plots.map((nr) => [nr, by])));
  return {
    plots: { read: plan.read, ...(plan.free && { free: plan.free.day }), at, frame: flat(frameOf(place)), plots: plots.map(({ nr, street, zone, area, noise, sixty, kind, also, facing, walk, ring, field, whole, edges, row }) => ({ nr, street, zone, area, noise, ...(sixty && { sixty }), ...(free[nr] && { euro: free[nr] }), ...(fill.has(nr) && { fill: fill.get(nr) }), ...(plan.strip.includes(nr) && { strip: true }), ...(plan.funded.includes(nr) && { funded: true }), kind, ...(also?.length && { also }), facing, walk: walk.map(tenth), ring: flat(ring), room: flat(roomOf({ zone, ring, field, whole, edges, row })) })) },
    built: { at, kinds: partsOf(new Set(houses.flatMap((h) => h.kinds))), houses, floors, yards: yards.floors, hedges: hedgesOf(plots, [...yards.cars, ...yards.spaces], random), trees },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const line = (v) => (Array.isArray(v) && typeof v[0] === "object" ? `[\n${v.map((o) => JSON.stringify(o)).join(",\n")}\n]` : JSON.stringify(v));
  for (const id of Object.keys(PLACES)) {
    const place = placeOf(id), { plots, built } = quarter(place, await parcels(place));
    for (const [name, all] of [[place.file, plots], [`${place.file}-haeuser`, built]]) writeFileSync(join(here, `${name}.json`), `{\n${Object.entries(all).map(([k, v]) => `${JSON.stringify(k)}: ${line(v)}`).join(",\n")}\n}\n`);
    const kinds = {}; for (const { kind } of plots.plots) kinds[kind] = (kinds[kind] ?? 0) + 1;
    console.log(`${QUARTERS[id].name}: ${plots.plots.length} plots, ${built.houses.length} houses and garages, ${built.hedges.length} hedges, ${built.trees.length} trees. ${Object.entries(kinds).map(([k, n]) => `${n} ${k}`).join(", ")}.`);
  }
}
