// Collects what people can search for on Oelde's own page: streets, villages, public places, shops, bus stops, and small things such as letter boxes.
// It reads a downloaded map, and writes orte.json. Run it again when the map of Oelde was built again:
//   node eigene-seite/orte.mjs .cache/oelde/oelde.osm.pbf
// House numbers are left out on purpose.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readExtract } from "../packages/opencities/src/builder/extract.mjs";
import { ringsOf as joined } from "../packages/opencities/src/builder/areas.mjs";
import { drawnIn } from "../packages/opencities/src/builder/drawn.mjs";
import { insideOf, METERS, metersFrom, squareMeters } from "../packages/opencities/src/builder/geo.mjs";
import { onLine } from "../packages/opencities/src/builder/street-things.mjs";
import { added, correct, corrected, listed, moved, notes, renamed } from "./korrigieren.mjs";

const here = dirname(fileURLToPath(import.meta.url)), oelde = join(here, "../places/de/oelde"), extract = process.argv[2];
if (!extract) throw new Error("Say where the downloaded map is: node eigene-seite/orte.mjs .cache/oelde/oelde.osm.pbf");
const json = (name) => JSON.parse(readFileSync(join(oelde, name), "utf8"));
const place = json("place.json"), { center: [LAT, LON], reach, private: homes = [] } = place, drawn = drawnIn(oelde, place), wide = METERS * Math.cos((LAT * Math.PI) / 180);
const flat = metersFrom([LAT, LON]), apart = (a, b) => { const [x, y] = flat(a), [u, v] = flat(b); return Math.hypot(x - u, y - v); };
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

/**
 * What people look for by its kind. The first word is the kind. The second is what one without a name is called, together with its street, and without it only those with a name are taken.
 * `brand` calls one by its chain and its street, because there are several of each. `nameless` leaves out a name that is only a number. `front` puts the word before a name that doesn't say what it is, such as "Hängebrücke" for a playground.
 */
const THINGS = {
  amenity: {
    fuel: ["Tankstelle", "Tankstelle", "brand"], car_wash: ["Waschanlage", "Waschanlage"], parking: ["Parkplatz", "Parkplatz", "front"], bicycle_parking: ["Fahrradständer", "Fahrradständer"],
    doctors: ["Arzt", "Arztpraxis"], dentist: ["Zahnarzt", "Zahnarztpraxis"], veterinary: ["Tierarzt", "Tierarztpraxis"],
    toilets: ["Toilette", "Toilette"], post_box: ["Briefkasten", "Briefkasten"], post_office: ["Post", "Postfiliale"], parcel_locker: ["Paketautomat", "Packstation", "nameless"], recycling: ["Wertstoffe", "Wertstoffcontainer"],
    public_bookcase: ["Bücherschrank", "Bücherschrank"], driving_school: ["Fahrschule"], music_school: ["Musikschule"], prep_school: ["Nachhilfe"], events_venue: ["Veranstaltungen"],
  },
  healthcare: { physiotherapist: ["Physiotherapie"], occupational_therapist: ["Ergotherapie"] },
  emergency: { defibrillator: ["Defibrillator", "Defibrillator"], disaster_response: ["Hilfsdienst"] },
  leisure: { playground: ["Spielplatz", "Spielplatz", "front"], horse_riding: ["Reiten"], golf_course: ["Golf"], miniature_golf: ["Minigolf", "Minigolf"], bowling_alley: ["Bowling"], fitness_centre: ["Fitness", "Fitnessstudio"], fitness_station: ["Fitness", "Fitnessgeräte"] },
  tourism: { artwork: ["Kunstwerk", "Kunstwerk"], guest_house: ["Pension"], hostel: ["Pension"], caravan_site: ["Wohnmobilstellplatz", "Wohnmobilstellplatz"], zoo: ["Tiergehege"] },
  historic: { castle: ["Schloss"], building: ["Historisches Gebäude"], archaeological_site: ["Bodendenkmal"], memorial: ["Denkmal", "Denkmal"] },
  office: { insurance: ["Versicherung"], lawyer: ["Kanzlei"], estate_agent: ["Immobilien"], newspaper: ["Zeitung"], energy_supplier: ["Stadtwerke"], government: ["Amt"], financial_advisor: ["Finanzberatung"], advertising_agency: ["Druckerei"], logistics: ["Firma"], it: ["Firma"], company: ["Firma"] },
  craft: { gardener: ["Gärtnerei"], brewery: ["Brauerei"], distillery: ["Brennerei"], roofer: ["Dachdecker"], electrician: ["Elektriker"], hvac: ["Heizung und Klima"], joiner: ["Tischlerei"], stonemason: ["Steinmetz"], organ_builder: ["Orgelbau"], printer: ["Druckerei"], beekeeper: ["Verein"] },
};
/** Left out by hand: homes and yards of private people. Buildings that the map names after somebody stand in "private" in place.json. */
const PRIVATE = [...homes, "n11273072337", "n3478960003"];
/** Names that say only what something is. They get their street too. */
const BARE = /^(Ehrenmal|Denkmal|Kriegerdenkmal|Gästehaus|Hörinsel)$/;
const all3 = (filter) => ["node", "way", "relation"].map((t) => `${t}${filter}`), of = (table) => Object.entries(table).map(([k, v]) => `["${k}"~"^(${Object.keys(v).join("|")})$"]`);
const kindOf = (table, tags) => Object.entries(table).map(([k, v]) => v[tags[k]]).find(Boolean), idOf = (e) => e.type[0] + e.id;

const [ways, places, sites, things, ...grounds] = readExtract(extract, [
  ['way["highway"]["name"]'],
  ['node["place"~"^(town|village|hamlet|suburb|locality)$"]["name"]'],
  [...of(PUBLIC).flatMap((filter) => all3(`${filter}["name"]`)), 'way["amenity"="townhall"]'],
  of(THINGS).flatMap(all3),
  ['["leisure"="park"]["name"]', '["highway"~"^(services|rest_area)$"]["name"]'].flatMap(all3), all3('["amenity"~"^(kindergarten|school)$"]'), all3('["landuse"~"^(industrial|commercial|farmyard)$"]'),
], box);

const cornersOf = (e) => (e.geometry ?? e.members?.flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((p) => [p.lat, p.lon]);
const center = (points) => [0, 1].map((k) => (Math.min(...points.map((p) => p[k])) + Math.max(...points.map((p) => p[k]))) / 2), closest = (points, at) => points.reduce((a, b) => (apart(a, at) < apart(b, at) ? a : b));
/** The middle of an outline or a node. */
const middle = (e) => {
  if (e.lat !== undefined) return [e.lat, e.lon];
  const corners = cornersOf(e);
  return corners.length ? center(corners) : null;
};
const towns = places.filter((p) => ["town", "village"].includes(p.tags.place)).map((p) => ({ name: p.tags.name, at: [p.lat, p.lon] }));
const near = (at) => towns.reduce((a, b) => (apart(a.at, at) < apart(b.at, at) ? a : b)).name;

// A street is drawn in many pieces. Pieces of one name that are far apart are different streets, such as the main streets of two villages.
const pieces = new Map();
for (const w of ways) { const line = w.geometry.map((p) => [p.lat, p.lon]).filter(inside); if (line.length) pieces.set(w.tags.name, [...(pieces.get(w.tags.name) ?? []), line]); }
const streets = [];
for (const [name, lines] of pieces) {
  const groups = [];
  for (const line of lines) {
    const touching = groups.filter((g) => g.some((l) => l.some((a) => line.some((b) => apart(a, b) < 350))));
    for (const g of touching) groups.splice(groups.indexOf(g), 1);
    groups.push([...touching.flat(), line]);
  }
  const labels = groups.map((g) => near(g[0][0]));
  groups.forEach((g, i) => {
    // The name stands on the street itself, not in the middle of a bend.
    const points = g.flat(), at = closest(points, center(points)), long = Math.max(...points.map((p) => apart(p, at)));
    if (labels.indexOf(labels[i]) === i) streets.push([name, groups.length > 1 ? `Straße, ${labels[i]}` : "Straße", ...round(at), Math.round(Math.min(900, Math.max(220, long * 1.6)))]);
  });
}

const found = [];
/** Leaves out what is there already, such as a school drawn as a building and as its grounds. */
const add = (name, kind, at, far, more) => { if (at && inside(at) && !found.some((f) => same(f[0], name) && apart([f[2], f[3]], at) < 300)) found.push([name, kind, ...round(at), far, ...(more ? [more] : [])]); };
/** Whether two names differ only in their spaces and signs, as in "Reit- und Fahrverein Vornholz e. V.". */
const same = (a, b) => letters(a) === letters(b), letters = (name) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
/** What it is and what it is called, unless the name says so already. */
const titled = (title, name) => (letters(name).includes(letters(title).slice(0, 5)) ? name : `${title} ${name}`);
const { shops } = json("street.json"), said = new Map();
for (const [id, name = ""] of [...[...sites, ...things].map((e) => [idOf(e), e.tags.name]), ...shops.map((s) => [s.id, s.name]), ...Object.entries(json("facts.json")).map(([id, f]) => [id, f.name])]) said.set(id, [...(said.get(id) ?? []), name]);
for (const { id, name } of [...listed, ...renamed]) if (!said.get(id)?.includes(name)) console.log(`The map no longer has ${name || "a place without a name"} (${id}). Take it out of korrekturen.json.`);
const PLACES = { town: "Stadt", village: "Ort", hamlet: "Ortsteil", suburb: "Ortsteil", locality: "Flur" };
for (const p of places) add(p.tags.name, PLACES[p.tags.place], middle(p), p.tags.place === "town" ? 1400 : p.tags.place === "village" ? 800 : 500);
// A place with a notice stays in the list, even once the map has dropped it. It comes first, so its own kind counts.
for (const n of notes) add(n.name, n.kind, n.at, 190);
// Without a name on the map, a building isn't read below, so its new name says itself what it is and where.
for (const m of [...moved, ...renamed.filter((r) => r.at)]) add(m.now, m.kind, m.at, 190);
// The map has the town hall without a name. People look for it all the same. It calls a station only by its town.
for (const e of sites) {
  const now = corrected(idOf(e), e.tags.railway === "station" ? titled("Bahnhof", e.tags.name) : e.tags.name ?? `Rathaus ${near(middle(e))}`);
  if (now && !PRIVATE.includes(idOf(e)) && !moved.some((m) => m.building === idOf(e))) add(now.name, kindOf(PUBLIC, e.tags), middle(e), 190, now.until && { until: now.until });
}
// The map draws these without the name that stands on their signs.
add("Bewegungspark Oelde", "Park", [51.82124, 8.16142], 190);
// Its card also offers a small car. `drive` says where people stand then, on the highest hump, and where they look.
add("Pumptrack Oelde", "Sport", [51.82183, 8.16224], 190, { drive: { walk: [51.821655, 8.162346], at: [51.821724, 8.16227] } });
for (const a of added) add(a.name.replace(/^Kindertagesstätte /, ""), a.kind, a.at, 190);
// OpenStreetMap has this one without its name.
add("Lambertus-Schule Stromberg", "Schule", [51.80162, 8.2078], 190);
// Names that say nothing on their own, or that are no shop at all. A filling station with a shop comes below, as what people look for.
const fuel = new Set(things.filter((e) => e.tags.amenity === "fuel").map(idOf));
for (const s of correct(shops)) if (!["outpost", "yes"].includes(s.kind) && !fuel.has(s.id)) add(s.name, SHOPS[s.kind] ?? "Geschäft", s.at, 130, s.until && { until: s.until });

const ringsOf = (e) => joined(e.members ?? [{ type: "way", geometry: e.geometry }]).map((r) => r.map(([lon, lat]) => flat([lat, lon])));
const within = (list) => { const rings = list.flatMap((e) => ringsOf(e).map((r) => [insideOf(r), e])); return (at) => rings.find(([is]) => is(flat(at)))?.[1]; };
const [parks, yards, works] = grounds.map(within);
/** Square meters. `area` counts in half meters. */
const size = (e) => ringsOf(e).reduce((sum, r) => sum + Math.abs(squareMeters(r)), 0);
/** A path between houses has a name that few people know, so the street beside it counts first, even if it is this much farther away. */
const PATH = /^(footway|path|steps|cycleway|track|service)$/, ASIDE = 60;
const lines = ways.filter((w) => !/^(services|rest_area)$/.test(w.tags.highway)).map((w) => [w.tags.name, w.geometry.filter(Boolean).map((p) => flat([p.lat, p.lon])), PATH.test(w.tags.highway) ? ASIDE : 0]);
/** Where something is, in the words people would use: its park, its street, or another street about as close. Out in the fields it is the nearest street there is. */
const spots = (e, at) => {
  const park = parks(at)?.tags;
  if (park) return [park.highway === "rest_area" ? `Rastplatz ${park.name}` : park.name];
  const close = new Map();
  for (const [name, line, aside] of lines) { const far = (onLine(flat(at), line)?.off ?? Infinity) + aside; if (far < (close.get(name) ?? 800)) close.set(name, far); }
  const sorted = [...close].sort((a, b) => a[1] - b[1]);
  return [...new Set([e.tags["addr:street"], ...sorted.filter(([, far]) => far <= sorted[0][1] + 40).map(([name]) => name)].filter(Boolean))];
};
/** The middle of something, or what lies closest to it when nothing stands in the middle itself, as in a landwehr of several pieces. */
const onIt = (e) => {
  const at = middle(e);
  return !at || e.tags.historic !== "archaeological_site" || within([e])(at) ? at : closest(cornersOf(e), at);
};
/** Whether people may go there, as far as the map says. Many yards of firms and homes are drawn as car parks without a word about who may use them, so those are left out. */
const welcome = (e, at) => {
  const { access, amenity, leisure, parking } = e.tags;
  if (/^(private|no|employees|permit|residents)$/.test(access ?? "")) return false;
  if (amenity === "bicycle_parking") return access !== "customers";
  if (leisure === "playground") return access === "yes" || e.tags.opening_hours === "24/7" || !yards(at);
  if (amenity !== "parking") return true;
  // One in a park without a word about it is for those who work there.
  if (!access && parks(at)) return false;
  return access ? access !== "customers" : !works(at) && (parking === "street_side" || size(e) > 250);
};
/** What a container takes, from the most looked for to the least. */
const taken = (t) => (/yes/.test([t["recycling:glass"], t["recycling:glass_bottles"]].join()) ? ["Altglas", "Altglascontainer"] : t["recycling:clothes"] === "yes" ? ["Altkleider", "Altkleidercontainer"] : null);
const small = things.flatMap((e) => {
  const { access, amenity, brand, emergency, operator } = e.tags, at = onIt(e), [kind, title, how] = taken(e.tags) ?? kindOf(THINGS, e.tags), now = corrected(idOf(e), e.tags.name);
  if (!now || !at || !inside(at) || PRIVATE.includes(idOf(e)) || !welcome(e, at)) return [];
  const name = how === "nameless" ? "" : emergency === "defibrillator" && operator ? `Defibrillator bei ${operator}` : (how === "brand" && brand) || now.name;
  const more = { ...(now.until && { until: now.until }), ...(access === "customers" ? { info: "Nur für Gäste." } : amenity === "parking" && !access && { info: "Ob hier alle parken dürfen, sagt die Karte nicht." }), ...(kind === "Altglas" && e.tags["recycling:clothes"] === "yes" && { also: ["Altkleider"] }) };
  return name || title ? [{ e, at, kind, name, title, how, more: Object.keys(more).length ? more : undefined }] : [];
});
// Those with a name come first, so a nameless one beside them is left out. Then come those that are open to all, so the one that stays is the one that people may use.
const open = ({ e }) => /^(yes|permissive|designated|public)$/.test(e.tags.access ?? "");
const nameless = [];
for (const { e, at, kind, name, title, how, more } of small.sort((a, b) => Number(!a.name) - Number(!b.name) || Number(open(b)) - Number(open(a)))) {
  if (name && how !== "brand" && !BARE.test(name)) { add(how === "front" ? titled(title, name) : name, kind, at, 130, more); continue; }
  // Two of a kind side by side, such as the toilets for women and for men, are one place.
  if (found.some((f) => f[1] === kind && apart([f[2], f[3]], at) < 60)) continue;
  const names = spots(e, at).map((spot) => `${name || title} ${spot}`), free = names.find((n) => !found.some((f) => f[0] === n)) ?? names[0];
  if (free) nameless.push([free, kind, ...round(at), 130, ...(more ? [more] : [])]), found.push(nameless.at(-1));
}
const alike = (list) => [...Map.groupBy(list, (f) => f[0]).values()].filter((same) => same.length > 1);
// Several without a name of their own can stand on one street or in one park. They are told apart by where they lie.
for (const same of alike(nameless)) {
  const long = [2, 3].map((k) => (Math.max(...same.map((f) => f[k])) - Math.min(...same.map((f) => f[k]))) * (k === 2 ? METERS : wide)), k = long[0] > long[1] ? 2 : 3;
  const [first, last] = k === 2 ? ["Nord", "Süd"] : ["Ost", "West"], end = same.length - 1;
  same.sort((a, b) => b[k] - a[k]).forEach((f, i) => { f[0] += ` (${i === 0 ? first : i === end ? last : end === 2 ? "Mitte" : end === 3 ? `Mitte ${i === 1 ? first : last}` : `Mitte ${i}`})`; });
}
/** Says on which street each of those that share a name is, and for those on one street the next one beside them. */
const tellApart = (list) => {
  for (const same of alike(list)) {
    const used = new Set();
    for (const f of same) {
      const at = [f[2], f[3]], known = shops.find((s) => s.name === f[0] && apart(s.at, at) < 5)?.address?.replace(/^\d+ ?[a-z]?(\s*[-–\/,;+]\s*\d+ ?[a-z]?)*\s+/i, ""), street = spots({ tags: { "addr:street": known } }, at).find((s) => !used.has(s));
      if (street) { f[5] = { ...f[5], street }; used.add(street); }
    }
  }
};
tellApart(found.filter((f) => !Object.values(PLACES).includes(f[1])));
// A stop has a pole on each side of the street, or several around a crossing. Two stops of one name in different villages are farther apart than that.
const halts = [], STOP = 1000;
for (const s of json("buses.json").stops) {
  const at = round([LAT + s.at[1] / 10 / METERS, LON + s.at[0] / 10 / wide]);
  if (!halts.some((h) => h[0] === s.name && apart([h[2], h[3]], at) < STOP)) halts.push([s.name, "Haltestelle", ...at, 170]);
}
tellApart(halts);
const by = (a, b) => a[0].localeCompare(b[0], "de"), all = [...found, ...streets.sort(by), ...halts.sort(by)];
writeFileSync(join(here, "orte.json"), `{"source":"OpenStreetMap contributors; DELFI e.V.","license":"ODbL","orte":[\n${all.map((o) => JSON.stringify(o)).join(",\n")}\n]}\n`);
console.log(`${streets.length} streets, ${found.length} places, ${halts.length} bus stops`);
