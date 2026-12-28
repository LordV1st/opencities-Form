// Reads how much solar power the roofs of Oelde could give, from the state's register of roofs, and writes dachsonne.json. `bauen.mjs` colors the roofs of the map with it.
//   node eigene-seite/dachsonne.mjs <folder with the .shp and .dbf of the file for Oelde, 05570028>
// The folder comes from Solarkataster-Potentiale-Photovoltaik_05570028_Oelde_EPSG25832_Shape.zip at https://www.opengeodata.nrw.de/produkte/umwelt_klima/energie/solarkataster/photovoltaik/
// The state's server refuses connections from many data centers, so load it at home.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readRoofs } from "./daecher.mjs";

const here = dirname(fileURLToPath(import.meta.url)), folder = process.argv[2];
if (!folder) { console.error("Name the folder that holds the .shp and .dbf of the state's file."); process.exit(1); }
const open = (end) => { const name = readdirSync(folder).find((f) => f.toLowerCase().endsWith(end)); if (!name) throw new Error(`There is no ${end} in ${folder}.`); return readFileSync(join(folder, name)); };
const { center } = JSON.parse(readFileSync(join(here, "../places/de/oelde/place.json"), "utf8"));
const houses = readRoofs(open(".shp"), open(".dbf"), center), roofs = houses.flat();
const file = { source: "Landesamt für Natur, Umwelt und Klima Nordrhein-Westfalen, Solarkataster NRW, Potenziale Photovoltaik", license: "dl-de/zero-2-0", edition: "2024-09", scanned: 2019, center, houses: "HOUSES" };
writeFileSync(join(here, "dachsonne.json"), JSON.stringify(file, null, 1).replace('"HOUSES"', `[\n${houses.map((h) => JSON.stringify(h)).join(",\n")}\n]`) + "\n");
console.log(`${roofs.length} roofs on ${houses.length} houses, ${roofs.reduce((n, r) => n + r.slice(5).reduce((k, ring) => k + ring.length / 2, 0), 0)} corners.`);
