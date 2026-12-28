// Reads how hot a summer day gets in Oelde from the climate model of the state, and writes hitze.json.
//   node eigene-seite/hitze.mjs <folder with raster.json> 2026-12-28
// The day is the one on which the files were read. They come from https://www.opengeodata.nrw.de/produkte/umwelt_klima/klima/klimaanalyse/, where each of them covers the whole state.
// raster.json says for each of the PICTURES where its cut-out lies: `west` and `north` in meters (EPSG:25832), `cell`, `wide`, `high` and `nothing`, the number that stands for no value.
// Beside it, <name>.f32 holds the values from north to south as 32-bit floats. `hitze-lesen.js` cuts both out of the state's files, in a browser.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { toGrid } from "../packages/opencities/src/builder/nrw.mjs";
import { classOf, COOL, DAYS, heatOf, MARKET, pack, TIMES } from "./seite/hitze.js";

const here = dirname(fileURLToPath(import.meta.url)), [folder, read] = process.argv.slice(2);
if (!folder || !/^\d{4}-\d\d-\d\d$/.test(read ?? "")) { console.error("Name the folder with raster.json, and the day on which its files were read, such as 2026-12-28."); process.exit(1); }
const { center: [lat0, lon0], reach } = JSON.parse(readFileSync(join(here, "../places/de/oelde/place.json"), "utf8"));
/** What the page calls each picture, the state's name for it, its smallest value and how far two numbers are apart, in degrees. The pictures of the extreme day are packed by how they differ from the typical one. */
const PICTURES = [["day", "PL_KY_TAG_TYP", 15, 0.5], ["hotDay", "PL_KY_TAG_EXT", 15, 0.5, "day"], ["night", "PL_KY_NACHT_LT_TYP", 9, 0.2], ["hotNight", "PL_KY_NACHT_LT_EXT", 9, 0.2, "night"]];
/** How much cold air flows, in m³ per second over each meter, and where to. It hardly differs between the two days, so the typical one is enough. */
const FLOW = "PL_KY_NACHT_KVSD_TYP", WAYS = "PL_KY_NACHT_Stroemungsrichtung_100m_TYP";
/** The sizes of the fields in meters, for the heat and for the air. */
const FIELD = 25, AIR = 50;
/** Directions are kept as points of the compass, and the air in as many steps, the last for this much and more. */
const POINTS = 32, STEPS = 12, MOST = 50;

const rasters = JSON.parse(readFileSync(join(folder, "raster.json"), "utf8"));
/** Gives the value of the field in which a spot lies, or null. */
const open = (name) => {
  const about = rasters[name], bytes = readFileSync(join(folder, `${name}.f32`)), all = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4), { west, north, cell, wide, high, nothing } = about;
  if (all.length !== wide * high) throw new Error(`${name}: ${all.length} values instead of ${wide} by ${high}.`);
  return ([x, y]) => { const i = Math.floor((x - west) / cell), j = Math.floor((north - y) / cell); if (i < 0 || j < 0 || i >= wide || j >= high) throw new Error(`${name} ends before the map does, at ${x}, ${y}.`); const v = all[j * wide + i]; return v === nothing || Number.isNaN(v) ? null : v; };
};
const up = reach / 111320, across = up / Math.cos((lat0 * Math.PI) / 180), box = [lat0 - up, lon0 - across, lat0 + up, lon0 + across].map((v) => Number(v.toFixed(6)));
/** Goes through the fields of the page, from north to south. Each takes the value at its middle, and none is mixed from several. */
const fields = (size, value) => { const n = Math.round((2 * reach) / size), out = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out[j * n + i] = value(toGrid([box[1] + ((i + 0.5) / n) * (box[3] - box[1]), box[2] - ((j + 0.5) / n) * (box[2] - box[0])])); return { n, out }; };

const packed = {}, layers = PICTURES.map(([id, name, from, step, like]) => {
  const at = open(name), { n, out } = fields(FIELD, (spot) => { const v = at(spot); if (v === null) return 0; const k = 1 + Math.round((v - from) / step); if (k < 1 || k > 90) throw new Error(`${name}: ${v} degrees don't fit. Change its row in PICTURES.`); return k; });
  packed[id] = out;
  return { id, ...(like && { like }), from, step, text: pack(out, n, packed[like]) };
});
const flow = open(FLOW), way = open(WAYS);
const strength = fields(AIR, (spot) => { const v = flow(spot); return v === null ? 0 : Math.min(STEPS, Math.round(Math.sqrt(v / MOST) * STEPS)); }), ways = fields(AIR, (spot) => { const v = way(spot); return v === null ? 0 : (((Math.round((v / 360) * POINTS) % POINTS) + POINTS) % POINTS); });
const side = Math.round((2 * reach) / FIELD), file = {
  source: "Landesamt für Natur, Umwelt und Klima Nordrhein-Westfalen (LANUK), Klimaanalyse NRW 2026", url: "https://www.opengeodata.nrw.de/produkte/umwelt_klima/klima/klimaanalyse/", license: "Datenlizenz Deutschland Zero 2.0", read,
  /** How warm the air is at nightfall on the two days, in degrees. The model starts from it. */ evening: [20.4, 24.6],
  box, wide: side, high: side, layers, air: { wide: strength.n, high: strength.n, points: POINTS, most: STEPS, strength: pack(strength.out, strength.n), ways: pack(ways.out, ways.n) },
};
writeFileSync(join(here, "hitze.json"), JSON.stringify(file, null, 1) + "\n");

const heat = heatOf(file);
for (const { name, at } of [{ name: "Marktplatz", at: MARKET }, ...COOL]) console.log(`${name}: ${TIMES.map((t, time) => `${t.name} ${DAYS.map((_, day) => { const v = heat.degreesAt(at, time, day); return v === null ? "–" : `${v.toFixed(1)} (${classOf(v, time).name})`; }).join(" / ")}`).join(", ")}`);
