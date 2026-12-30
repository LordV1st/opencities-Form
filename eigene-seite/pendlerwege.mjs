// Finds the roads on which people get from the places around Oelde to their work and back, and writes pendlerwege.json. The atlas only counts people, so these are the fastest ways by car, and nobody knows who really takes them.
//   NODE_USE_ENV_PROXY=1 node eigene-seite/pendlerwege.mjs <map of the area, .osm.pbf>
// Run it after pendler.mjs. The map is the same one. It has the streets of the town, and the larger roads from Hamm and Münster to Bielefeld come from OpenStreetMap's query service.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readExtract } from "../packages/opencities/src/builder/extract.mjs";
import { boxOf, metersFrom, simplify } from "../packages/opencities/src/builder/geo.mjs";
import { overpass, RECENT } from "../packages/opencities/src/builder/net.mjs";
import { fastest } from "../packages/opencities/src/engine/fastest.ts";
import { corner } from "./gitter.mjs";

const [map] = process.argv.slice(2);
if (!map) { console.error("Name the map of the area, such as muenster-regbez.osm.pbf."); process.exit(1); }
const here = dirname(fileURLToPath(import.meta.url)), json = (path) => JSON.parse(readFileSync(join(here, path), "utf8"));
const { places, homes, work } = json("pendler.json"), { center, reach } = json("../places/de/oelde/place.json"), away = metersFrom(center);
/** How fast people drive on each kind of road where no sign says it, in km/h, and how much of the speed on a sign they reach. */
const SPEEDS = { motorway: 120, trunk: 90, primary: 80, secondary: 75, tertiary: 65, unclassified: 45, residential: 30, living_street: 8 }, REACHED = 0.85;
/** How far a line may leave its road, in meters: on the map, where people come close, and beyond it. */
const CLOSE = 1.2, BEYOND = 12;

const large = "motorway|trunk|primary|secondary|tertiary", box = (list, more) => { const [s, w, n, e] = boxOf(list); return [s - more, w - more * 1.6, n + more, e + more * 1.6]; };
const [streets] = readExtract(map, [[`way["highway"~"^(unclassified|residential|living_street)$"]`]], box(json("../places/de/oelde/border.json").rings.flat(), 0.005));
const roads = await overpass(`[out:json][timeout:170];way["highway"~"^(${large})(_link)?$"](${box([center, ...places.map((p) => p.at)], 0.03).map((v) => v.toFixed(2)).join()});out body geom;`, { maxAge: RECENT });

// Every spot of a road that OpenStreetMap knows, and how many seconds it takes from each to the next.
const spots = new Map(), numbers = new Map(), steps = [], /** Nobody lives or works on a motorway. */ fast = new Set();
const spot = (id, { lat, lon }) => { let n = numbers.get(id); if (n === undefined) { numbers.set(id, (n = spots.size)); spots.set(n, { at: [lat, lon], xy: away([lat, lon]) }); } return n; };
for (const { tags: t, nodes, geometry } of [...roads, ...streets]) {
  if (/^(no|private)$/.test(t.motor_vehicle ?? t.vehicle ?? t.access ?? "") || t.area === "yes") continue;
  const kind = t.highway.replace("_link", ""), sign = Number(t.maxspeed), speed = Math.min(SPEEDS[kind], sign ? sign * REACHED : Infinity) / (t.highway === kind ? 1 : 1.5) / 3.6, first = t.oneway === "-1";
  const oneWay = first || t.oneway === "yes" || t.junction === "roundabout" || (kind === "motorway" && t.oneway !== "no"), line = nodes.map((id, i) => spot(id, geometry[i]));
  if (first) line.reverse();
  if (kind === "motorway" || kind === "trunk") for (const n of line) fast.add(n);
  line.slice(1).forEach((to, i) => { const from = line[i], [a, b] = [spots.get(from).xy, spots.get(to).xy]; if (from !== to) steps.push({ from, to, time: Math.hypot(a[0] - b[0], a[1] - b[1]) / speed, oneWay }); });
}

// Each square and each place gets the spot on a road that is closest to its middle, if people can get there and away again.
const nearest = (at, some) => { const [x, y] = away(at); let best = -1, least = Infinity; for (const [n, { xy }] of spots) { const far = Math.hypot(xy[0] - x, xy[1] - y); if (far < least && some(n)) { least = far; best = n; } } return best; };
const hub = nearest(center, (n) => !fast.has(n)), out = fastest(spots.size, steps, hub), back = fastest(spots.size, steps, hub, true), joined = (n) => !fast.has(n) && out.time[n] < Infinity && back.time[n] < Infinity;
const ends = { places: places.map((p) => nearest(p.at, joined)), homes: homes.map(([i, j]) => nearest(corner(i + 0.5, j + 0.5), joined)), work: work.map(([i, j]) => nearest(corner(i + 0.5, j + 0.5), joined)) };
const stops = new Set([...ends.homes, ...ends.work, ...ends.places]);

// Only the roads that somebody takes are kept, there or back.
const used = new Map();
for (const place of ends.places) for (const home of [false, true]) {
  const { by } = fastest(spots.size, steps, place, home), seen = new Set();
  for (let n of [...ends.homes, ...ends.work]) while (by[n] >= 0 && !seen.has(n)) { seen.add(n); const s = Math.floor(by[n] / 2); used.set(s, steps[s]); n = steps[s].from === n ? steps[s].to : steps[s].from; }
}
// The pieces between two junctions become one line each.
const meets = new Map();
for (const s of used.values()) for (const n of [s.from, s.to]) meets.set(n, [...(meets.get(n) ?? []), s]);
const plain = (n) => { const m = meets.get(n); return m.length === 2 && m[0] !== m[1] && !stops.has(n) && m[0].oneWay === m[1].oneWay && (!m[0].oneWay || (m[0].to === n) !== (m[1].to === n)); };
const done = new Set(), pieces = [];
for (const [n, around] of meets) if (!plain(n)) for (const first of around) {
  if (done.has(first) || (first.oneWay && first.from !== n)) continue;
  const line = [n]; let time = 0;
  for (let s = first, at = n; ; ) { done.add(s); time += s.time; at = s.from === at ? s.to : s.from; line.push(at); if (!plain(at)) break; s = meets.get(at).find((m) => m !== s); }
  pieces.push({ line, time, oneWay: first.oneWay });
}
if (done.size !== used.size) throw new Error("A road goes around in a circle, and nobody gets there.");

const names = new Map(), nameOf = (n) => { if (!names.has(n)) names.set(n, names.size); return names.get(n); }, whole = (v) => Math.round(v * 1e5);
const written = pieces.map(({ line, time, oneWay }) => {
  const at = line.map((n) => spots.get(n)), near = at.some(({ xy }) => Math.max(Math.abs(xy[0]), Math.abs(xy[1])) < reach), kept = simplify(at.map(({ xy }) => xy), near ? CLOSE : BEYOND), points = [];
  let was = [0, 0];
  for (const { xy, at: [lat, lon] } of at) if (kept.includes(xy)) { const now = [whole(lat), whole(lon)]; points.push(now[0] - was[0], now[1] - was[1]); was = now; }
  return [nameOf(line[0]), nameOf(line.at(-1)), Math.round(time * 10) / 10, Number(oneWay), ...points];
});
const lines = (list) => `[\n${list.map((l) => JSON.stringify(l)).join(",\n")}\n]`, squares = createHash("sha256").update(JSON.stringify([homes, work, places.map((p) => p.at)])).digest("hex").slice(0, 8);
const file = { source: "© OpenStreetMap contributors", license: "ODbL-1.0", checked: new Date().toISOString().slice(0, 10), squares, spots: names.size, places: ends.places.map(nameOf), homes: ends.homes.map(nameOf), work: ends.work.map(nameOf), roads: "ROADS" };
writeFileSync(join(here, "pendlerwege.json"), Object.entries(file).reduce((all, [k, v]) => `${all}${all === "{" ? "" : ","}\n ${JSON.stringify(k)}: ${k === "roads" ? lines(written) : JSON.stringify(v)}`, "{") + "\n}\n");
console.log(`${written.length} pieces of road with ${written.reduce((n, r) => n + (r.length - 4) / 2, 0)} points. To the middle of Oelde it takes ${places.map((p, i) => `${Math.round(back.time[ends.places[i]] / 60)} minutes from ${p.name}`).join(", ")}.`);
