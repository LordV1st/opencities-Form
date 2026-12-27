// Collects what people can search for on Oelde's own page: streets, villages, public places, shops and bus stops.
// It reads a downloaded map, and writes orte.json. Run it again when the map of Oelde was built again:
//   node eigene-seite/orte.mjs .cache/oelde/oelde.osm.pbf
// House numbers are left out on purpose.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readExtract } from "../packages/opencities/src/builder/extract.mjs";
import { drawnIn } from "../packages/opencities/src/builder/drawn.mjs";
import { METERS } from "../packages/opencities/src/builder/geo.mjs";
import { added, correct, moved, named, notes } from "./korrigieren.mjs";

const here = dirname(fileURLToPath(import.meta.url)), oelde = join(here, "../places/de/oelde"), extract = process.argv[2];
if (!extract) throw new Error("Say where the downloaded map is: node eigene-seite/orte.mjs .cache/oelde/oelde.osm.pbf");
const json = (name) => JSON.parse(readFileSync(join(oelde, name), "utf8"));
const place = json("place.json"), { center: [LAT, LON], reach } = place, drawn = drawnIn(oelde, place), wide = METERS * Math.cos((LAT * Math.PI) / 180);
const flat = ([lat, lon]) => [(lon - LON) * wide, (lat - LAT) * METERS], apart = (a, b) => { const [x, y] = flat(a), [u, v] = flat(b); return Math.hypot(x - u, y - v); };
const round = (at) => at.map((v) => Math.round(v * 1e5) / 1e5), inside = (at) => { const [x, y] = flat(at); return drawn ? drawn.on([x, y]) : Math.max(Math.abs(x), Math.abs(y)) < reach - 60; };
const box = [LAT - reach / METERS, LON - reach / wide, LAT + reach / METERS, LON + reach / wide];

/** Which named things on the map people can look for, and what they are called here. */
const PUBLIC = {
  amenity: { townhall: "Rathaus", library: "Bücherei", school: "Schule", kindergarten: "Kita", hospital: "Krankenhaus", place_of_worship: "Kirche", community_centre: "Treffpunkt", theatre: "Bühne", cinema: "Kino", police: "Polizei", fire_station: "Feuerwehr", post_office: "Post", social_facility: "Soziales", arts_centre: "Kultur" },
  leisure: { park: "Park", sports_centre: "Sport", swimming_pool: "Schwimmbad", water_park: "Schwimmbad", stadium: "Sport", nature_reserve: "Naturschutzgebiet" },
  tourism: { museum: "Museum", attraction: "Sehenswürdigkeit", viewpoint: "Aussicht", hotel: "Hotel" },
  railway: { station: "Bahnhof" },
  landuse: { cemetery: "Friedhof" },
};
const SHOPS = { bakery: "Bäckerei", bank: "Bank", bar: "Bar", beverages: "Getränkemarkt", bicycle: "Fahrräder", butcher: "Fleischerei", cafe: "Café", car: "Autohaus", car_repair: "Werkstatt", chemist: "Drogerie", cinema: "Kino", clothes: "Mode", doityourself: "Baumarkt", electronics: "Elektronik", fast_food: "Imbiss", florist: "Blumen", furniture: "Möbel", garden_centre: "Gartenmarkt", hairdresser: "Friseur", jewelry: "Juwelier", kiosk: "Kiosk", optician: "Optiker", perfumery: "Parfümerie", pet: "Tierbedarf", pharmacy: "Apotheke", pub: "Gaststätte", restaurant: "Restaurant", shoes: "Schuhe", sports: "Sport", stationery: "Schreibwaren", supermarket: "Supermarkt", theatre: "Bühne", toys: "Spielwaren", travel_agency: "Reisebüro" };

const [ways, places, sites] = readExtract(extract, [
  ['way["highway"]["name"]'],
  ['node["place"~"^(town|village|hamlet|suburb|locality)$"]["name"]'],
  [...Object.entries(PUBLIC).flatMap(([k, v]) => ["node", "way", "relation"].map((t) => `${t}["${k}"~"^(${Object.keys(v).join("|")})$"]["name"]`)), 'way["amenity"="townhall"]'],
], box);

/** The middle of an outline or a node. */
const middle = (e) => {
  if (e.lat !== undefined) return [e.lat, e.lon];
  const g = e.geometry ?? e.members?.flatMap((m) => m.geometry ?? []) ?? [];
  if (!g.length) return null;
  const lat = g.map((p) => p.lat), lon = g.map((p) => p.lon);
  return [(Math.min(...lat) + Math.max(...lat)) / 2, (Math.min(...lon) + Math.max(...lon)) / 2];
};
const towns = places.filter((p) => ["town", "village"].includes(p.tags.place)).map((p) => ({ name: p.tags.name, at: [p.lat, p.lon] }));
const near = (at) => towns.reduce((a, b) => (apart(a.at, at) < apart(b.at, at) ? a : b)).name;

// A street is drawn in many pieces. Pieces of one name that are far apart are different streets, such as the main streets of two villages.
const named = new Map();
for (const w of ways) { const line = w.geometry.map((p) => [p.lat, p.lon]).filter(inside); if (line.length) named.set(w.tags.name, [...(named.get(w.tags.name) ?? []), line]); }
const streets = [];
for (const [name, lines] of named) {
  const groups = [];
  for (const line of lines) {
    const touching = groups.filter((g) => g.some((l) => l.some((a) => line.some((b) => apart(a, b) < 350))));
    for (const g of touching) groups.splice(groups.indexOf(g), 1);
    groups.push([...touching.flat(), line]);
  }
  const labels = groups.map((g) => near(g[0][0]));
  groups.forEach((g, i) => {
    const points = g.flat(), mid = [0, 1].map((k) => (Math.min(...points.map((p) => p[k])) + Math.max(...points.map((p) => p[k]))) / 2);
    // The name stands on the street itself, not in the middle of a bend.
    const at = points.reduce((a, b) => (apart(a, mid) < apart(b, mid) ? a : b)), long = Math.max(...points.map((p) => apart(p, at)));
    if (labels.indexOf(labels[i]) === i) streets.push([name, groups.length > 1 ? `Straße, ${labels[i]}` : "Straße", ...round(at), Math.round(Math.min(900, Math.max(220, long * 1.6)))]);
  });
}

const found = [];
/** Leaves out what is there already, such as a school drawn as a building and as its grounds. */
const add = (name, kind, at, far) => { if (at && inside(at) && !found.some((f) => f[0] === name && apart([f[2], f[3]], at) < 300)) found.push([name, kind, ...round(at), far]); };
const PLACES = { town: "Stadt", village: "Ort", hamlet: "Ortsteil", suburb: "Ortsteil", locality: "Flur" };
for (const p of places) add(p.tags.name, PLACES[p.tags.place], middle(p), p.tags.place === "town" ? 1400 : p.tags.place === "village" ? 800 : 500);
// A place with a notice stays in the list, even once the map has dropped it. It comes first, so its own kind counts.
for (const n of notes) add(n.name, n.kind, n.at, 190);
for (const m of moved) add(m.now, m.kind, m.at, 190);
for (const n of named) add(n.name, n.kind, n.at, 190);
// The map has the town hall without a name. People look for it all the same.
for (const e of sites) { if (moved.some((m) => m.building === e.type[0] + e.id)) continue; if (!e.tags.name) e.tags.name = `Rathaus ${near(middle(e))}`; const kind = Object.entries(PUBLIC).map(([k, v]) => v[e.tags[k]]).find(Boolean); add(e.tags.name, kind, middle(e), 190); }
// The map draws these without the name that stands on their signs.
add("Bewegungspark Oelde", "Park", [51.82124, 8.16142], 190);
add("Pumptrack Oelde", "Sport", [51.82183, 8.16224], 190);
for (const a of added) add(a.name.replace(/^Kindertagesstätte /, ""), a.kind, a.at, 190);
// OpenStreetMap has this one without its name.
add("Lambertus-Schule Stromberg", "Schule", [51.80162, 8.2078], 190);
// Names that say nothing on their own, or that are no shop at all.
for (const s of correct(json("street.json").shops)) if (!["outpost", "yes"].includes(s.kind)) add(s.name, SHOPS[s.kind] ?? "Geschäft", s.at, 130);
const { stops } = json("buses.json"), seen = new Set();
const halts = stops.flatMap((s) => {
  if (seen.has(s.name)) return [];
  seen.add(s.name);
  return [[s.name, "Haltestelle", ...round([LAT + s.at[1] / 10 / METERS, LON + s.at[0] / 10 / wide]), 170]];
});
const by = (a, b) => a[0].localeCompare(b[0], "de"), all = [...found, ...streets.sort(by), ...halts.sort(by)];
writeFileSync(join(here, "orte.json"), `{"source":"OpenStreetMap contributors; DELFI e.V.","license":"ODbL","orte":[\n${all.map((o) => JSON.stringify(o)).join(",\n")}\n]}\n`);
console.log(`${streets.length} streets, ${found.length} places, ${halts.length} bus stops`);
