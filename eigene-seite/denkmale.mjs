// Reads the listed monuments of Oelde from the state's service, puts our own names and words from denkmal-texte.json with them, and writes denkmale.json.
//   node eigene-seite/denkmale.mjs                asks the service itself
//   node eigene-seite/denkmale.mjs monuments.json 2026-12-28    reads its answer of that day from a file, with the features of all three layers in one list
// The service refuses many data centers. Then open one of the addresses in a browser at home and save the answers.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inside, metersFrom, METERS, squareMeters } from "../packages/opencities/src/builder/geo.mjs";
import { getJson } from "../packages/opencities/src/builder/net.mjs";
import { sidesOf } from "../packages/opencities/src/engine/ribbon.ts";
import { stepsOf } from "./seite/bau.js";

const here = dirname(fileURLToPath(import.meta.url)), { center } = JSON.parse(readFileSync(join(here, "../places/de/oelde/place.json"), "utf8"));
const LAYERS = ["denkmal_punkte", "denkmal_flaechen", "denkmal_linien"], TOWN = "5570028";
const asks = (layer) => `https://www.wfs.nrw.de/wfs/denkmal?${new URLSearchParams({ SERVICE: "WFS", VERSION: "2.0.0", REQUEST: "GetFeature", TYPENAMES: layer, OUTPUTFORMAT: "GEOJSON", BBOX: "431000,5732000,451500,5753000,urn:ogc:def:crs:EPSG::25832" })}`;

const wide = METERS * Math.cos((center[0] * Math.PI) / 180), meters = metersFrom(center), degrees = ([x, y]) => [center[0] + y / METERS, center[1] + x / wide];
/** The number on the town's list. What lies in the ground has a list of its own, so it gets a B in front. */
export const numberOf = ({ kategorie, nummer }) => `${kategorie === "Bodendenkmal" ? "B" : ""}${nummer.split("_").pop()}`;
/** "3.7.1986 08:28:22" as "1986-07-03". */
export const dayOf = (text) => { const [, d, m, y] = text.match(/^(\d+)\.(\d+)\.(\d{4})/); return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`; };

/** Which way a long shape runs, as a unit, and how far each of its corners lies along it and to the left of it, in meters. */
function alongOf(ring) {
  const [mx, my] = [0, 1].map((k) => ring.reduce((n, p) => n + p[k], 0) / ring.length), [a, b, c] = ring.reduce(([a, b, c], [x, y]) => [a + (x - mx) ** 2, b + (x - mx) * (y - my), c + (y - my) ** 2], [0, 0, 0]), way = Math.atan2(2 * b, a - c) / 2, u = [Math.cos(way), Math.sin(way)];
  return { back: ([s, t]) => [mx + u[0] * s - u[1] * t, my + u[1] * s + u[0] * t], flat: ring.map(([x, y]) => [(x - mx) * u[0] + (y - my) * u[1], (y - my) * u[0] - (x - mx) * u[1]]) };
}
/** Meters between two cuts through a wall, and how much wider than the real one its strip is on each side. */
const SLICE = 25, ROOM = 5;
/** How many sides a round outline has, and how many meters around a monument in the ground and around a spot it lies. */
const SIDES = 16, WIDE = 10, SMALL = 3, /** How many meters beside a model a tap still counts. */ BESIDE = 2;
/** A long wall as a smooth strip that says about where it runs, and not to the meter. Treasure hunters read maps too. */
export function strip(ring) {
  const { flat, back } = alongOf(ring), from = Math.min(...flat.map((p) => p[0])), long = Math.max(...flat.map((p) => p[0])) - from, n = Math.max(3, Math.round(long / SLICE));
  // What the wall covers from side to side at each cut, where its edges cross it.
  const cuts = Array.from({ length: n + 1 }, (_, i) => { const s = from + (long * Math.min(n - 0.2, Math.max(0.2, i))) / n, hits = flat.flatMap((p, k) => { const q = flat[(k + 1) % flat.length]; return p[0] > s !== q[0] > s ? [p[1] + ((q[1] - p[1]) * (s - p[0])) / (q[0] - p[0])] : []; }); return [Math.min(...hits), Math.max(...hits)]; });
  const soft = cuts.map((_, i) => [0, 1].map((side) => { const near = [cuts[i - 1] ?? cuts[i], cuts[i], cuts[i], cuts[i + 1] ?? cuts[i]]; return near.reduce((sum, c) => sum + c[side], 0) / 4; }));
  const at = (i) => from - ROOM + ((long + 2 * ROOM) * i) / n;
  return { long, ring: [...soft.map(([right], i) => back([at(i), right - ROOM])), ...soft.map(([, left], i) => back([at(i), left + ROOM])).reverse()] };
}
/** Any other shape, or a single spot, as the round outline that holds it with so many meters of room. */
export function around(ring, room) {
  const far = Array.from({ length: SIDES }, (_, i) => { const a = (2 * Math.PI * i) / SIDES, u = [Math.cos(a), Math.sin(a)]; return { u, off: Math.max(...ring.map(([x, y]) => x * u[0] + y * u[1])) + room }; });
  // Where each side meets the next.
  return far.map(({ u, off }, i) => { const { u: v, off: on } = far[(i + 1) % SIDES], det = u[0] * v[1] - u[1] * v[0]; return [(off * v[1] - on * u[1]) / det, (on * u[0] - off * v[0]) / det]; });
}

/** Where our own models of small monuments stand, by number, measured in photos and from the air. */
export function modelSpots() {
  const json = (f) => JSON.parse(readFileSync(join(here, f), "utf8"));
  return Object.fromEntries(Object.entries(json("rundum.json")).map(([nr, { model, stations }]) => [nr, (stations ?? [json(`../places/de/oelde/models/${model}.json`)]).map((s) => s.at)]));
}
/** Where a model stands that isn't a building on the map: an outline around it for taps, and if no building of the same monument takes them, its two ends and how many meters it is high. */
export function standsOf(name, building) {
  const { at, corners } = JSON.parse(readFileSync(join(here, `../places/de/oelde/models/${name}.json`), "utf8")), [x0, y0] = meters(at), flat = [];
  let [x, up, y] = [0, 0, 0], high = 0;
  for (let i = 0; i < corners.length; i += 3) { x += corners[i]; up += corners[i + 1]; y += corners[i + 2]; flat.push([x0 + x / 10, y0 + y / 10]); high = Math.max(high, up / 10); }
  const { flat: along, back } = alongOf(flat), far = along.map(([s]) => s);
  return { beside: stepsOf([...around(flat, BESIDE), around(flat, BESIDE)[0]].map(degrees), center), ...(!building && { ends: [Math.min(...far), Math.max(...far)].map((s) => degrees(back([s, 0])).map((n) => Number(n.toFixed(6)))), high: Math.round(high) }) };
}
/** The state knows only a spot for what is small, and sometimes that is only the farm of the same address. So each model takes the place of the spot nearest to it, and only what we haven't built stays where the state has it. */
const spotsOf = (points, models) => {
  const off = (p) => Math.min(...models.map((m) => Math.hypot(p[0] - m[0], p[1] - m[1])));
  return [...models, ...points.sort((a, b) => off(b) - off(a)).slice(0, Math.max(0, points.length - models.length))];
};

/** Puts the state's outlines and our words together. `warn` hears what someone has to look at, and `models` says where ours stand. */
export function read({ features }, texts, warn = () => {}, models = {}) {
  const once = new Map();
  // The service gives most of them twice.
  for (const f of features) if (f.properties.gkz === TOWN) once.set(numberOf(f.properties), f);
  for (const [nr, { name, weg }] of Object.entries(texts)) if (!weg && !once.has(nr)) warn(`${nr} (${name}) is gone from the service. Look at the town's list, then take it out of denkmal-texte.json.`);
  return [...once].flatMap(([nr, { properties: p, geometry: { type, coordinates } }]) => {
    const words = texts[nr];
    if (!words) { warn(`${nr} (${p.bezeichnung}) is new and has no words in denkmal-texte.json, so it stays off the map.`); return []; }
    const { weg, model, since = dayOf(p.datum), ...own } = words;
    if (weg) return [];
    const one = { id: nr, ...own, since, ...(model && standsOf(model, own.building)) }, drawn = (flats) => [{ ...one, rings: flats.map((flat) => stepsOf([...flat, flat[0]].map(degrees), center)) }];
    if (type === "MultiPoint") { const points = coordinates.map(([lon, lat]) => meters([lat, lon])); return drawn((models[nr] ? spotsOf(points, models[nr].map(meters)) : points).map((p) => around([p], SMALL))); }
    if (type === "MultiLineString") return drawn(coordinates.map(thick));
    const flats = partsOf(coordinates.flat().map((ring) => ring.slice(0, -1).map(([lon, lat]) => meters([lat, lon]))));
    if (!nr.startsWith("B")) return drawn(flats);
    if (own.group !== "wall") return drawn([around(flats.flat(), WIDE)]);
    const walls = flats.map(strip);
    one.long = Math.round(walls.reduce((n, w) => n + w.long, 0) / 10) * 10;
    return drawn(walls.map((w) => w.ring));
  }).sort((a, b) => a.id.startsWith("B") - b.id.startsWith("B") || a.id.localeCompare(b.id, "de", { numeric: true }));
}
/** The service lists every building of a monument as one more ring of a single shape, so only a ring inside another is a courtyard. Slivers left from drawing go too. */
export const partsOf = (flats) => flats.filter((ring) => Math.abs(squareMeters(ring)) > 1 && !flats.some((other) => other !== ring && ring.every((p) => inside(p, other))));
/** The castle wall is only a line in the data, so it gets about its real width of 2 meters. */
function thick(line) {
  const flat = line.map(([lon, lat]) => meters([lat, lon])), sides = sidesOf(flat), edge = (k) => flat.map(([x, y], i) => [x + sides[i][0] * k, y + sides[i][1] * k]);
  return [...edge(-1), ...edge(1).reverse()];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , file, day = new Date().toISOString().slice(0, 10)] = process.argv, { texts } = JSON.parse(readFileSync(join(here, "denkmal-texte.json"), "utf8"));
  const answer = file ? JSON.parse(readFileSync(file, "utf8")) : { features: (await Promise.all(LAYERS.map((layer) => getJson(asks(layer), { maxAge: 0 })))).flatMap((a) => a.features) };
  const all = read(answer, texts, (text) => console.warn(text), modelSpots()), count = (what) => all.filter(what).length;
  if (all.length < 140) throw new Error(`Only ${all.length} monuments. The service may have changed.`);
  const head = { source: "Land NRW, Denkmäler in Nordrhein-Westfalen", license: "dl-de/zero-2-0", url: "https://www.wfs.nrw.de/wfs/denkmal", read: day, all: "ALL" };
  writeFileSync(join(here, "denkmale.json"), JSON.stringify(head, null, 1).replace('"ALL"', `[\n${all.map((m) => JSON.stringify(m)).join(",\n")}\n]`) + "\n");
  console.log(`${count((m) => !m.id.startsWith("B"))} buildings and small monuments, ${count((m) => m.group === "wall")} pieces of the old border wall, ${count((m) => m.group === "boden")} other monuments in the ground.`);
}
