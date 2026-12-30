// Reads how many people commute between Oelde and the places around it, from the atlas of the statistical offices, and writes pendler.json.
//   NODE_USE_ENV_PROXY=1 node eigene-seite/pendler.mjs <map of the area, .osm.pbf> [year]
// The map comes from https://download.geofabrik.de/europe/germany/nordrhein-westfalen/muenster-regbez.html. It says where the halls and offices are, because the atlas only names the towns. Run pendlerwege.mjs afterwards, with the same map.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ringsOf } from "../packages/opencities/src/builder/areas.mjs";
import { readExtract } from "../packages/opencities/src/builder/extract.mjs";
import { boxOf, EARTH, inside, metersFrom, middle, squareMeters } from "../packages/opencities/src/builder/geo.mjs";
import { getBytes, getJson, RECENT } from "../packages/opencities/src/builder/net.mjs";
import { corner, squareOf } from "./gitter.mjs";

const [map, year = "2024"] = process.argv.slice(2);
if (!map) { console.error("Name the map of the area, such as muenster-regbez.osm.pbf."); process.exit(1); }
const here = dirname(fileURLToPath(import.meta.url)), json = (path) => JSON.parse(readFileSync(join(here, path), "utf8"));
const DATA = "https://pendleratlas.statistikportal.de/data", OELDE = "055700028028", options = { maxAge: RECENT };
/** Reads some columns of a table of the atlas, as one object for each line. */
const table = async (name, columns) => { const [head, ...lines] = Buffer.from(await getBytes(`${DATA}/csv/${year}/${year}_${name}_L05.csv`, options)).toString("utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).map((l) => l.split(";")), lost = columns.filter((c) => !head.includes(c)); if (lost.length) throw new Error(`The table ${name} has no ${lost.join(" and no ")} any more.`); return lines.map((l) => Object.fromEntries(head.map((h, i) => [h, l[i]]))); };
const [totals, streams, { features }] = await Promise.all([table("EZ", ["ARS", "Bev", "AUSP", "EIP", "IOP"]), table("Verfl", ["ARS", "ARS_AO", "AUSP_AO", "ARS_WO", "EIP_WO"]), getJson(`${DATA}/geojson/gemeinden_${year}.json`, options)]);

// The atlas lists the ten places that most people go to, and the ten that most come from. Other towns have Oelde on their own lists, which adds a few more.
const ways = { out: new Map(), in: new Map() }, count = (way, ars, many) => {
  const was = ways[way].get(ars);
  if (was !== undefined && was !== Number(many)) throw new Error(`Two numbers for ${ars}: ${was} and ${many}`);
  ways[way].set(ars, Number(many));
};
for (const s of streams) {
  if (s.ARS === OELDE) { count("out", s.ARS_AO, s.AUSP_AO); count("in", s.ARS_WO, s.EIP_WO); }
  if (s.ARS_WO === OELDE) count("out", s.ARS, s.EIP_WO);
  if (s.ARS_AO === OELDE) count("in", s.ARS, s.AUSP_AO);
}
// Any place that isn't on Oelde's own lists has at most as many as the last one there.
const own = streams.filter((s) => s.ARS === OELDE), most = { in: Math.min(...own.map((s) => s.EIP_WO)), out: Math.min(...own.map((s) => s.AUSP_AO)) };
const all = totals.find((t) => t.ARS === OELDE), named = Object.values(ways).map((m) => [...m.values()].reduce((a, b) => a + b, 0));
if (named[0] > all.AUSP || named[1] > all.EIP) throw new Error("More people have a place than there are.");
const degrees = ({ x, y }) => [Math.atan(Math.sinh(y / EARTH)), x / EARTH].map((n) => (n * 180) / Math.PI).map((n) => Number(n.toFixed(4)));
const away = metersFrom(json("../places/de/oelde/place.json").center);
const places = [...new Set([...ways.out.keys(), ...ways.in.keys()])].map((ars) => {
  const place = features.find((f) => f.ars === ars), at = degrees(place);
  return { name: place.gen, at, km: Math.round(Math.hypot(...away(at)) / 1000), out: ways.out.get(ars) ?? null, in: ways.in.get(ars) ?? null };
}).sort((a, b) => b.out + b.in - a.out - a.in);

// Where people live comes from the census. A square with few people may be a single house, so nobody starts there.
const rings = json("../places/de/oelde/border.json").rings, inCity = (at) => rings.some((ring) => inside(at, ring));
const homes = json("einwohner.json").cells.filter(([i, j, people]) => people && inCity(corner(i + 0.5, j + 0.5)));
// Where they work comes from the ground that halls and offices cover: buildings on land for business, and a few kinds anywhere.
const PLAIN = /^(garages?|carport|house|detached|semidetached_house|tiny_house|shed|greenhouse|farm|farm_auxiliary|barn|stable|no)$/, WORK = /^(commercial|industrial|warehouse|retail|office|hospital|school|kindergarten|fire_station|civic|public|hotel|brewery)$/, SERVES = /^(townhall|hospital|clinic|nursing_home|social_facility|school|kindergarten)$/;
const [land, houses] = readExtract(map, [["way", "relation"].map((kind) => `${kind}["landuse"~"^(industrial|commercial|retail)$"]`), ["way", "relation"].map((kind) => `${kind}["building"]`)], boxOf(rings.flat()));
const outlines = (e) => ringsOf(e.members ?? [e]).map((ring) => ring.map(([lon, lat]) => [lat, lon]));
const business = land.flatMap(outlines), work = new Map();
for (const { tags, ...e } of houses) for (const ring of outlines(e)) {
  const at = middle(ring);
  if (!inCity(at) || PLAIN.test(tags.building) || !(WORK.test(tags.building) || SERVES.test(tags.amenity) || business.some((l) => inside(at, l)))) continue;
  const square = squareOf(at).join();
  work.set(square, (work.get(square) ?? 0) + Math.abs(squareMeters(ring.map(away))));
}
const jobs = [...work].map(([square, ground]) => [...square.split(",").map(Number), Math.round(ground / 100)]).filter(([, , n]) => n).sort((a, b) => b[1] - a[1] || a[0] - b[0]);

const lines = (list) => `[\n${list.map((l) => JSON.stringify(l)).join(",\n")}\n]`;
const file = { source: "Statistische Ämter der Länder, Pendleratlas Deutschland", license: "dl-de/by-2-0", year: Number(year), people: Number(all.Bev), out: Number(all.AUSP), in: Number(all.EIP), stay: Number(all.IOP), most, places: "PLACES", grid: json("einwohner.json").grid, homes: "HOMES", work: "WORK" };
writeFileSync(join(here, "pendler.json"), JSON.stringify(file, null, 1).replace('"PLACES"', lines(places)).replace('"HOMES"', lines(homes)).replace('"WORK"', lines(jobs)) + "\n");
console.log(`${year}: ${all.AUSP} people leave Oelde for work and ${all.EIP} come. The atlas names ${places.length} places for ${named[0]} and ${named[1]} of them. ${homes.length} squares to live in and ${jobs.length} to work in.`);
