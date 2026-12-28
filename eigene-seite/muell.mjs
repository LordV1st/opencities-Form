// Lays the streets of the waste calendar on the map and plans a tour of the dustcart through each district. Nobody publishes the real
// tours, so these are only one good way to pass every house once. It reads muell-kalender.json (from muell-lesen.mjs) and a downloaded
// map with the whole town, and writes muell.json and, with the tours, muell-fahrten.json in about a minute:
//   node eigene-seite/muell.mjs <Kartenauszug>.osm.pbf
// Run it again with a new calendar, or when streets or houses were added. It says which streets it doesn't find.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { along, passing } from "../packages/opencities/src/builder/buses.mjs";
import { readExtract } from "../packages/opencities/src/builder/extract.mjs";
import { boxOf, insideOf, metersFrom, simplify } from "../packages/opencities/src/builder/geo.mjs";
import { deltas } from "../packages/opencities/src/builder/paving.mjs";
import { flowOf } from "../packages/opencities/src/builder/roads.mjs";
import { covers, DISTRICTS } from "./seite/muell.js";
import { plain } from "./seite/suche.js";

const here = dirname(fileURLToPath(import.meta.url)), oelde = join(here, "../places/de/oelde"), extract = process.argv[2];
if (!extract) throw new Error("Say where the downloaded map is: node eigene-seite/muell.mjs stadtgebiet.osm.pbf");
const json = (file) => JSON.parse(readFileSync(file, "utf8")), calendar = json(join(here, "muell-kalender.json")), { center } = json(join(oelde, "place.json")), flat = metersFrom(center);
const rings = json(join(oelde, "border.json")).rings, town = rings.map((ring) => insideOf(ring.map(flat))), inTown = (p) => town.some((holds) => holds(p));
const box = boxOf(rings.flat()).map((v, k) => v + (k < 2 ? -0.01 : 0.01));

/** Names that the calendar shortens or writes in another way, as the map has them. */
const WHOLE = { "Müseler Straße": "Müselerstraße", "Friedrich-Wilh.-Weber-Str.": "Friedrich-Wilhelm-Weber-Straße", "G.-Stresemann-Straße": "Gustav-Stresemann-Straße", "J.-H.-Schwarze-Platz": "Joan-Herman-Schwarze-Platz", "J.-H.-Schwarze-Straße": "Joan-Herman-Schwarze-Straße" };
const rules = new Map();
for (const [district, name, numbers] of calendar.streets) { const key = plain(WHOLE[name] ?? name), list = rules.get(key) ?? []; list.push({ district: DISTRICTS.indexOf(district), numbers }); rules.set(key, list); }
/** The district of a house, or -1 if its street isn't in the calendar. A number that the calendar forgot goes with the closest one. */
const forgotten = new Set();
const districtOf = (key, number) => {
  const list = rules.get(key);
  if (!list) return -1;
  const own = list.find((r) => r.numbers && covers(r.numbers, number)) ?? list.find((r) => !r.numbers);
  if (own) return own.district;
  forgotten.add(`${key} ${number}`);
  const n = parseInt(number, 10), off = (r) => Math.min(...r.numbers.match(/\d+/g).map((v) => Math.abs(v - n)));
  return [...list].sort((a, b) => off(a) - off(b))[0].district;
};

// The streets that a dustcart can use, cut wherever two of them meet. `pace` is how fast it drives there on its way to the next house, in meters a second, and `room` is about how far from the middle the bins stand.
const KINDS = { primary: [14, 4.6], primary_link: [9, 4], secondary: [14, 4.4], tertiary: [12, 4], tertiary_link: [9, 4], unclassified: [10, 3.2], residential: [7, 3.4], living_street: [4, 3], pedestrian: [3, 3], service: [3.5, 2.8], track: [3.5, 2.6] };
/** On these it collects each side by itself, because nobody pulls bins across them. */
const BUSY = /^(primary|secondary|tertiary)$/;
const [ways, nodes, houses] = readExtract(extract, [['way["highway"]'], ['node["addr:housenumber"]["addr:street"]'], ['way["addr:housenumber"]["addr:street"]', 'relation["addr:housenumber"]["addr:street"]']], box);
// A street that is still being built, such as one of a new quarter, counts as the kind that it will be.
for (const { tags } of ways) if (tags.highway === "construction" && tags.name) tags.highway = tags.construction;
// Streets of the calendar are always open to it. Of all others it takes only those that everybody may drive on, and no unpaved tracks.
const shut = /^(no|private|agricultural|forestry)$/, paved = (t) => t.tracktype === "grade1" || /^(asphalt|concrete|paved|paving_stones)$/.test(t.surface ?? "");
const usable = ways.filter(({ tags: t }) => KINDS[t.highway] && (rules.has(plain(t.name ?? "")) || !(shut.test(t.access) || shut.test(t.motor_vehicle) || /^(parking_aisle|driveway|emergency_access)$/.test(t.service) || t.highway === "pedestrian" || (t.highway === "track" && !paved(t)))));
const uses = new Map();
for (const { nodes: l } of usable) l.forEach((n, i) => uses.set(n, (uses.get(n) ?? 0) + (i && i < l.length - 1 ? 1 : 2)));
const links = [], corners = new Map(), cornerOf = (n) => corners.get(n) ?? corners.set(n, corners.size).get(n);
const cut = [];
for (const { nodes: ids, geometry, tags } of usable) {
  const name = tags.name ?? "", way = flowOf(tags);
  let part = [0];
  ids.forEach((n, i) => { if (!i) return; part.push(i); if (uses.get(n) > 1) { cut.push({ ids: part.map((k) => ids[k]), line: part.map((k) => flat([geometry[k].lat, geometry[k].lon])), name, kind: tags.highway, way }); part = [i]; } });
}
// Pieces that only follow each other become one again.
const ends = new Map();
for (const c of cut) for (const n of [c.ids[0], c.ids.at(-1)]) ends.set(n, [...(ends.get(n) ?? []), c]);
for (const [n, both] of ends) {
  if (both.length !== 2 || both[0] === both[1]) continue;
  let [a, b] = both;
  if (a.name !== b.name || a.kind !== b.kind || a.way !== b.way) continue;
  if (a.ids.at(-1) !== n) { if (a.way && b.ids.at(-1) === n) [a, b] = [b, a]; else if (a.way) continue; else { a.ids.reverse(); a.line.reverse(); } }
  if (b.ids[0] !== n) { if (b.way) continue; b.ids.reverse(); b.line.reverse(); }
  a.ids.push(...b.ids.slice(1)); a.line.push(...b.line.slice(1)); b.gone = true;
  const far = ends.get(a.ids.at(-1)), at = far.indexOf(b);
  if (at >= 0) far[at] = a;
}
for (const c of cut) if (!c.gone) { const at = along(c.line); links.push({ ...c, key: plain(c.name), a: cornerOf(c.ids[0]), b: cornerOf(c.ids.at(-1)), at, long: at.at(-1), stops: [] }); }

// Every house puts its bin on the closest spot of its own street, or, where that is too narrow for a dustcart, of the closest one beside it.
const arcs = links.flatMap((link) => [{ link, from: link.a, to: link.b, on: link.way >= 0 }, { link, from: link.b, to: link.a, on: link.way <= 0 }]), outOf = new Map(), into = new Map();
arcs.forEach((arc, n) => { if (arc.on) for (const [map, corner] of [[outOf, arc.from], [into, arc.to]]) map.set(corner, [...(map.get(corner) ?? []), n]); });
/** The corners that a dustcart can get to from the busiest one, and from which it gets back there. Some streets lead only out of the town's map. */
const reached = (map, end) => { const start = [...outOf].sort((a, b) => b[1].length - a[1].length)[0][0], found = new Set([start]); for (const c of found) for (const n of map.get(c) ?? []) found.add(arcs[n][end]); return found; };
const there = reached(outOf, "to"), back = reached(into, "from");
for (const l of links) l.open = [l.a, l.b].every((c) => there.has(c) && back.has(c));

const byName = new Map();
for (const l of links) if (l.key) byName.set(l.key, [...(byName.get(l.key) ?? []), l]);
/** The closest of these streets to a spot, how far away it is, how far along it that is, and on which side. */
const nearest = (list, p) => list.reduce((best, link) => { const hit = passing(link.line, link.at, p); return hit && hit.far < (best?.far ?? Infinity) ? { link, ...hit } : best; }, null);
const spots = [...nodes, ...houses].flatMap((e) => {
  const corner = e.geometry ?? e.members?.find((m) => m.geometry?.length)?.geometry, at = e.lat !== undefined ? [e.lat, e.lon] : corner && [0, 1].map((k) => corner.reduce((s, p) => s + (k ? p.lon : p.lat), 0) / corner.length), p = at && flat(at);
  return p && inTown(p) ? [{ p, key: plain(e.tags["addr:street"]), number: e.tags["addr:housenumber"] }] : [];
});
const seen = new Set(), strange = new Map(), named = links.filter((l) => rules.has(l.key)), open = links.filter((l) => l.open), far = [];
for (const { p, key, number } of spots) {
  // A house with shops has its address more than once.
  const once = `${key} ${number}`;
  if (seen.has(once)) continue;
  seen.add(once);
  const district = districtOf(key, number);
  if (district < 0) { strange.set(key, (strange.get(key) ?? 0) + 1); continue; }
  // Farms far from the street that they are named after put their bins on the closest road.
  const own = nearest(byName.get(key)?.filter((l) => l.open) ?? [], p), hit = own?.far < 400 ? own : nearest(open, p);
  if (hit.far > 400) { far.push(once); continue; }
  hit.link.stops.push({ district, along: Math.min(hit.link.long - 0.5, Math.max(0.5, hit.s)), right: hit.right > 0 });
}

// Which district a piece of street belongs to: where most of its houses do. One without houses goes with the closest piece of the same street.
const most = (stops) => { const n = new Map(); for (const s of stops) n.set(s.district, (n.get(s.district) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1])[0]?.[0]; };
const mid = (l) => l.line[l.line.length >> 1];
/** The bins that say so. Farms from elsewhere put theirs here too, but where the calendar names the street itself, its word counts. */
const ownOf = (l) => (rules.has(l.key) ? l.stops.filter((s) => rules.get(l.key).some((r) => r.district === s.district)) : l.stops);
for (const l of links) l.district = most(ownOf(l));
for (const l of named) if (l.district === undefined && inTown(mid(l))) {
  const with_ = byName.get(l.key).filter((o) => ownOf(o).length), list = rules.get(l.key);
  l.district = with_.length ? with_.sort((a, b) => Math.hypot(mid(a)[0] - mid(l)[0], mid(a)[1] - mid(l)[1]) - Math.hypot(mid(b)[0] - mid(l)[0], mid(b)[1] - mid(l)[1]))[0].district : list[0].district;
  // The calendar has a street that the map has no houses on, so the dustcart passes all of it.
  if (!with_.length && l.open) l.bare = true;
}

// The tours. A task is a piece of street to collect on: both sides at once, or on a busy street each side by itself.
const TURN = 25, BACK = 70, CORNER = 4;
const drive = (arc) => arc.link.long / KINDS[arc.link.kind][0];
/** What it costs to go from one street into the next, in seconds. Dustcarts turn at the end of a street, but hardly in the middle of the road. */
const bend = (n, m) => (m === (n ^ 1) ? (outOf.get(arcs[n].to).length < 2 ? TURN : BACK) : CORNER);
/** The quickest way from the end of one arc to every other. */
function waysFrom(start) {
  const cost = new Float64Array(arcs.length).fill(Infinity), before = new Int32Array(arcs.length).fill(-1), heap = [];
  const push = (v, n) => { let i = heap.push([v, n]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= v) break; heap[i] = heap[p]; i = p; } heap[i] = [v, n]; };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; } heap[i] = last; } return top; };
  // `cost` is counted up to where an arc begins.
  for (const m of outOf.get(arcs[start].to) ?? []) { const v = bend(start, m); if (v < cost[m]) { cost[m] = v; push(v, m); } }
  while (heap.length) {
    const [v, n] = pop();
    if (v > cost[n]) continue;
    const then = v + drive(arcs[n]);
    for (const m of outOf.get(arcs[n].to) ?? []) { const w = then + bend(n, m); if (w < cost[m]) { cost[m] = w; before[m] = n; push(w, m); } }
  }
  return { cost, before };
}
/** The same numbers every time, so that the file only changes when the streets do. */
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function tourOf(district) {
  const tasks = [];
  links.forEach((link, i) => {
    const mine = link.stops.filter((s) => s.district === district);
    if (!mine.length && !(link.bare && link.district === district)) return;
    const [there, back] = [2 * i, 2 * i + 1];
    if (BUSY.test(link.kind) && !link.way) { if (mine.some((s) => s.right)) tasks.push({ arcs: [there], sides: 1 }); if (mine.some((s) => !s.right)) tasks.push({ arcs: [back], sides: 1 }); if (!mine.length) tasks.push({ arcs: [there, back], sides: 3 }); }
    else tasks.push({ arcs: [there, back].filter((n) => arcs[n].on), sides: 3 });
  });
  const known = new Map(), from = (n) => known.get(n) ?? known.set(n, waysFrom(n)).get(n);
  // Every way to do a task is a state: which task, and in which direction.
  const states = tasks.flatMap((t, task) => t.arcs.map((arc) => ({ task, arc }))), of = tasks.map((_, t) => states.flatMap((s, i) => (s.task === t ? [i] : []))), n = states.length;
  const cost = new Float32Array(n * n);
  states.forEach((s, i) => { const { cost: c } = from(s.arc); states.forEach((t, j) => { cost[i * n + j] = Number.isFinite(c[t.arc]) ? c[t.arc] : 1e5; }); });
  const step = (a, b) => (a === undefined || b === undefined ? 0 : cost[a * n + b]);
  // Begin with the closest next task, and then move and turn pieces of the tour as long as it gets shorter.
  const random = dice(district + 1), left = new Set(tasks.keys());
  let order = [];
  left.delete(0); order.push(of[0][0]);
  while (left.size) { const last = order.at(-1); let best = -1; for (const t of left) for (const s of of[t]) if (best < 0 || step(last, s) < step(last, best)) best = s; order.push(best); left.delete(states[best].task); }
  const total = (o) => o.reduce((sum, s, i) => sum + (i ? step(o[i - 1], s) : 0), 0), flip = (s) => { const o = of[states[s].task]; return o.length > 1 ? (o[0] === s ? o[1] : o[0]) : s; };
  let now = total(order), best = now, kept = [...order];
  const ROUNDS = 2_500_000, WARM = 60, COLD = 0.4;
  for (let round = 0; round < ROUNDS && order.length > 2; round++) {
    const heat = WARM * (COLD / WARM) ** (round / ROUNDS), m = order.length, i = Math.floor(random() * m), many = Math.min(m - i, 1 + Math.floor(random() ** 3 * 30)), j = i + many, a = order[i - 1], d = order[j];
    const turned = random() < 0.5, piece = order.slice(i, j), next = turned ? piece.reverse().map(flip) : piece;
    const inner = (list) => { let sum = 0; for (let k = 1; k < list.length; k++) sum += step(list[k - 1], list[k]); return sum; };
    const old = inner(order.slice(i, j)), fresh = turned ? inner(next) : old;
    let change, to = i;
    if (random() < 0.35) change = step(a, next[0]) + fresh + step(next.at(-1), d) - step(a, order[i]) - old - step(order[j - 1], d);
    else {
      to = Math.floor(random() * (m - many + 1));
      const at = (k) => (k < i ? order[k] : order[k + many]), p = to ? at(to - 1) : undefined, q = to < m - many ? at(to) : undefined;
      change = -step(a, order[i]) - old - step(order[j - 1], d) + step(a, d) - step(p, q) + step(p, next[0]) + fresh + step(next.at(-1), q);
    }
    if (change < 0 || random() < Math.exp(-change / heat)) { order.splice(i, many); order.splice(to, 0, ...next); now += change; if (now < best - 0.01) { best = now; kept = [...order]; } }
  }
  // The tour as a list of arcs, and which sides of each it collects.
  const route = [];
  kept.forEach((s, i) => {
    const { arc, task } = states[s];
    if (i) { const { before } = from(states[kept[i - 1]].arc), between = []; for (let k = before[arc]; k >= 0; k = before[k]) between.push(k); route.push(...between.reverse().map((k) => ({ arc: k, sides: 0 }))); }
    route.push({ arc, sides: tasks[task].sides });
  });
  if (total(kept) > 9e4) throw new Error(`District ${DISTRICTS[district]} has streets that can't be reached.`);
  return route;
}

const tours = DISTRICTS.map((_, d) => tourOf(d));
// Only the streets that something happens on go into the file: a name, a district, how far the bins stand from the middle, and the line in decimeters, each point as the change from the one before.
const wanted = new Set([...tours.flat().map(({ arc }) => arc >> 1), ...links.flatMap((l, i) => (l.district === undefined || !l.key || !rules.has(l.key) ? [] : [i]))]), number = new Map([...wanted].sort((a, b) => a - b).map((i, k) => [i, k]));
const names = [...new Set([...wanted].map((i) => links[i].name))].sort((a, b) => a.localeCompare(b, "de"));
const streets = [...number.keys()].map((i) => { const l = links[i]; return [names.indexOf(l.name), l.district ?? -1, Math.round(KINDS[l.kind][1] * 10), ...deltas(simplify(l.line, 0.3))]; });
/** The bins of a district on a piece of street: how far along it they stand, in decimeters, and below 0 for the left side. */
const bins = [...number.keys()].flatMap((i, k) => [...new Set(links[i].stops.map((s) => s.district))].map((d) => { const list = links[i].stops.filter((s) => s.district === d).sort((a, b) => a.along - b.along); return [k, d, ...list.map((s) => (s.right ? 1 : -1) * Math.max(1, Math.round(s.along * 10)))]; }));
/** What the page's search and cards need of each street that the calendar names, without the lines: its name, the middle of its longest piece in meters east and north, how far it reaches, and its districts. A few houses stand on a way without a name. */
const places = [...byName.values()].flatMap((all) => {
  const own = all.filter((l) => l.district !== undefined);
  if (!own.length) return [];
  const [w, s, e, n] = boxOf(own.flatMap((l) => l.line)), at = mid(own.reduce((a, b) => (b.long > a.long ? b : a)));
  return [[own[0].name, ...at.map(Math.round), Math.round(Math.hypot(e - w, n - s)), ...[...new Set(own.map((l) => l.district))].sort((a, b) => a - b)]];
}).sort(([a], [b]) => a.localeCompare(b, "de"));
/** The streets whose houses belong to several districts, or only some of them to any, each with its districts and the numbers that the calendar gives, or without numbers for all others. */
const split = [...rules].filter(([, list]) => list.length > 1 || list[0].numbers).flatMap(([key, list]) => { const name = names.find((n) => plain(n) === key); return name === undefined ? [] : [[name, ...list.map(({ district, numbers = "" }) => [district, numbers])]]; });
const known = new Set([...links.filter((l) => l.district !== undefined).map((l) => l.key)]), missing = [...new Set(calendar.streets.map(([, name]) => name))].filter((name) => !known.has(plain(WHOLE[name] ?? name)));
const { year, source, read, toxic, days } = calendar, write = (file, what) => writeFileSync(join(here, file), `${JSON.stringify(what)}\n`);
write("muell.json", { year, source, read, toxic, days, missing, split, places });
write("muell-fahrten.json", { names, streets, bins, tours: tours.map((t) => t.map(({ arc, sides }) => number.get(arc >> 1) * 8 + (arc & 1) * 4 + sides)) });

console.log(`Not on the map: ${missing.join(", ") || "nothing"}.`);
console.log(`Houses on streets that the calendar doesn't name: ${[...strange].map(([k, n]) => `${k} (${n})`).join(", ") || "none"}. Numbers that it leaves out: ${[...forgotten].join(", ") || "none"}. Too far from any street: ${far.join(", ") || "none"}.`);
tours.forEach((t, d) => { const long = t.reduce((s, { arc }) => s + arcs[arc].link.long, 0), empty = t.reduce((s, { arc, sides }) => s + (sides ? 0 : arcs[arc].link.long), 0); console.log(`${DISTRICTS[d].padEnd(3)} ${links.reduce((s, l) => s + l.stops.filter((x) => x.district === d).length, 0)} houses, ${(long / 1000).toFixed(1)} km, of which ${(empty / 1000).toFixed(1)} km without collecting, ${t.length} pieces`); });
