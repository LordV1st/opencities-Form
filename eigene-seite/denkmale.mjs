// Reads the listed monuments of Oelde from the state's service, puts our own names and words from denkmal-texte.json with them, and writes denkmale.json.
//   node eigene-seite/denkmale.mjs                asks the service itself
//   node eigene-seite/denkmale.mjs monuments.json reads its answer from a file, with the features of all three layers in one list
// The service refuses many data centers. Then open one of the addresses in a browser at home and save the answers.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { metersFrom, METERS } from "../packages/opencities/src/builder/geo.mjs";
import { getJson } from "../packages/opencities/src/builder/net.mjs";
import { steps } from "./plaene.mjs";

const here = dirname(fileURLToPath(import.meta.url)), { center } = JSON.parse(readFileSync(join(here, "../places/de/oelde/place.json"), "utf8"));
const LAYERS = ["denkmal_punkte", "denkmal_flaechen", "denkmal_linien"], TOWN = "5570028";
const asks = (layer) => `https://www.wfs.nrw.de/wfs/denkmal?${new URLSearchParams({ SERVICE: "WFS", VERSION: "2.0.0", REQUEST: "GetFeature", TYPENAMES: layer, OUTPUTFORMAT: "GEOJSON", BBOX: "431000,5732000,451500,5753000,urn:ogc:def:crs:EPSG::25832" })}`;
/** The town took these off its list. The service left them out in December 2026, and they stay out should they come back. */
const DELETED = ["32", "34", "105", "127", "138"];

const wide = METERS * Math.cos((center[0] * Math.PI) / 180), meters = metersFrom(center), degrees = ([x, y]) => [center[1] + x / wide, center[0] + y / METERS];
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
/** A long wall as a smooth strip that says about where it runs, and not to the meter. Treasure hunters read maps too. */
export function strip(ring) {
  const { flat, back } = alongOf(ring), from = Math.min(...flat.map((p) => p[0])), long = Math.max(...flat.map((p) => p[0])) - from, n = Math.max(3, Math.round(long / SLICE));
  // What the wall covers from side to side at each cut, where its edges cross it.
  const cuts = Array.from({ length: n + 1 }, (_, i) => { const s = from + (long * Math.min(n - 0.2, Math.max(0.2, i))) / n, hits = flat.flatMap((p, k) => { const q = flat[(k + 1) % flat.length]; return p[0] > s !== q[0] > s ? [p[1] + ((q[1] - p[1]) * (s - p[0])) / (q[0] - p[0])] : []; }); return [Math.min(...hits), Math.max(...hits)]; });
  const soft = cuts.map((_, i) => [0, 1].map((side) => { const near = [cuts[i - 1] ?? cuts[i], cuts[i], cuts[i], cuts[i + 1] ?? cuts[i]]; return near.reduce((sum, c) => sum + c[side], 0) / 4; }));
  const at = (i) => from - ROOM + ((long + 2 * ROOM) * i) / n;
  return { long, ring: [...soft.map(([right], i) => back([at(i), right - ROOM])), ...soft.map(([, left], i) => back([at(i), left + ROOM])).reverse()] };
}
/** Any other shape as the round outline of 16 sides that holds it, a little larger. */
export function around(ring, room = 10, sides = 16) {
  const far = Array.from({ length: sides }, (_, i) => { const a = (2 * Math.PI * i) / sides, u = [Math.cos(a), Math.sin(a)]; return { u, off: Math.max(...ring.map(([x, y]) => x * u[0] + y * u[1])) + room }; });
  // Where each side meets the next.
  return far.map(({ u, off }, i) => { const { u: v, off: on } = far[(i + 1) % sides], det = u[0] * v[1] - u[1] * v[0]; return [(off * v[1] - on * u[1]) / det, (on * u[0] - off * v[0]) / det]; });
}

/** Puts the state's outlines and our words together. `warn` hears what someone has to look at. */
export function read({ features }, texts, warn = () => {}) {
  const once = new Map();
  // The service gives most of them twice.
  for (const f of features) if (f.properties.gkz === TOWN) once.set(numberOf(f.properties), f);
  for (const nr of Object.keys(texts)) if (!once.has(nr)) warn(`${nr} (${texts[nr].name}) is gone from the service. Look at the town's list, then take it out of denkmal-texte.json.`);
  return [...once].flatMap(([nr, { properties: p, geometry: { type, coordinates } }]) => {
    if (DELETED.includes(nr)) return [];
    const words = texts[nr];
    if (!words) { warn(`${nr} (${p.bezeichnung}) is new and has no words in denkmal-texte.json, so it stays off the map.`); return []; }
    const { weg, since = dayOf(p.datum), ...own } = words;
    if (weg) return [];
    const one = { id: nr, ...own, since }, closed = (ring) => steps([...ring, ring[0]].map(degrees));
    if (type === "MultiPoint") return [{ ...one, spots: coordinates.map(([lon, lat]) => [lat, lon].map((v, k) => Math.round((v - center[k]) * 1e6))) }];
    // Courtyards count as a part of the building around them.
    const rings = type === "MultiLineString" ? coordinates.map((line) => thick(line)) : coordinates.map(([outer]) => outer);
    if (!nr.startsWith("B")) return [{ ...one, rings: rings.map(steps) }];
    const flat = rings.map((ring) => ring.slice(0, -1).map(([lon, lat]) => meters([lat, lon])));
    if (own.group !== "wall") return [{ ...one, rings: [closed(around(flat.flat()))] }];
    const walls = flat.map(strip);
    return [{ ...one, long: Math.round(walls.reduce((n, w) => n + w.long, 0) / 10) * 10, rings: walls.map((w) => closed(w.ring)) }];
  }).sort((a, b) => a.id.startsWith("B") - b.id.startsWith("B") || a.id.localeCompare(b.id, "de", { numeric: true }));
}
/** The castle wall is only a line in the data, so it gets about its real width of 2 meters. */
function thick(line) {
  const flat = line.map(([lon, lat]) => meters([lat, lon])), side = (k) => flat.map(([x, y], i) => { const a = flat[Math.max(0, i - 1)], b = flat[Math.min(flat.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - ((b[1] - a[1]) / l) * k, y + ((b[0] - a[0]) / l) * k]; });
  const ring = [...side(1), ...side(-1).reverse()].map(degrees);
  return [...ring, ring[0]];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , file, day = new Date().toISOString().slice(0, 10)] = process.argv, { texts } = JSON.parse(readFileSync(join(here, "denkmal-texte.json"), "utf8"));
  const answer = file ? JSON.parse(readFileSync(file, "utf8")) : { features: (await Promise.all(LAYERS.map((layer) => getJson(asks(layer), { maxAge: 0 })))).flatMap((a) => a.features) };
  const all = read(answer, texts, (text) => console.warn(text)), count = (what) => all.filter(what).length;
  if (all.length < 140) throw new Error(`Only ${all.length} monuments. The service may have changed.`);
  const head = { source: "Land NRW, Denkmäler in Nordrhein-Westfalen", license: "dl-de/zero-2-0", url: "https://www.wfs.nrw.de/wfs/denkmal", read: day, all: "ALL" };
  writeFileSync(join(here, "denkmale.json"), JSON.stringify(head, null, 1).replace('"ALL"', `[\n${all.map((m) => JSON.stringify(m)).join(",\n")}\n]`) + "\n");
  console.log(`${count((m) => !m.id.startsWith("B"))} buildings and small monuments, ${count((m) => m.group === "wall")} pieces of the old border wall, ${count((m) => m.group === "boden")} other monuments in the ground.`);
}
