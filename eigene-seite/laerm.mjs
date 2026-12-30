// Reads how loud the main roads and the railway are around Oelde from the official noise maps, and writes laerm.json.
//   node eigene-seite/laerm.mjs <file from laerm-lesen.js> <file of the railway> 2026-12-30
// The day is the one on which both were read. The roads come from the state, https://www.opengeodata.nrw.de/produkte/umwelt_klima/laerm/umgebungslaerm2022/, as a number for every 10 meters.
// The railway comes from the federal agency for railways, https://geoinformation.eisenbahn-bundesamt.de/wfs/eba/services/wfs, `Isophonenbaender_ULR` as `application/geo+json`. It holds areas of the same 5 decibels each, and says in
// `isophonenart_id` whether that is the whole day (1) or the night (2) and in `hh_measure` from how many decibels. Its letters are in Windows-1252.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { sceneIn } from "../packages/opencities/src/builder/apart.mjs";
import { inside } from "../packages/opencities/src/builder/geo.mjs";
import { toGrid } from "../packages/opencities/src/builder/nrw.mjs";
import { outlinesOf } from "../packages/opencities/src/check.mjs";
import { fill } from "./dachseiten.mjs";
import { MARKET } from "./seite/hitze.js";
import { CLASS, classOf, noiseOf, SPOTS, TIMES } from "./seite/laerm.js";
import { pack } from "./seite/raster.js";

const here = dirname(fileURLToPath(import.meta.url)), oelde = join(here, "../places/de/oelde"), [roads, rails, read] = process.argv.slice(2);
if (!rails || !/^\d{4}-\d\d-\d\d$/.test(read ?? "")) { console.error("Name the file that laerm-lesen.js gave, the areas of the railway, and the day on which both were read, such as 2026-12-30."); process.exit(1); }
const { center: [lat0, lon0], reach } = JSON.parse(readFileSync(join(oelde, "place.json"), "utf8"));
/** The size of the fields on the page, in meters, and how many of them lie along one side of the map. */
const FIELD = 15, SIDE = Math.round((2 * reach) / FIELD);
const up = reach / 111320, across = up / Math.cos((lat0 * Math.PI) / 180), box = [lat0 - up, lon0 - across, lat0 + up, lon0 + across].map((v) => Number(v.toFixed(6)));
/** Where a spot lies, counted in fields from the corner in the northwest, and the other way around for the middle of a field. */
const fieldAt = ([lon, lat]) => [((lon - box[1]) / (box[3] - box[1])) * SIDE, ((box[2] - lat) / (box[2] - box[0])) * SIDE];
const middleOf = (x, y) => [box[1] + ((x + 0.5) / SIDE) * (box[3] - box[1]), box[2] - ((y + 0.5) / SIDE) * (box[2] - box[0])];

/** The fields that a house stands on, or its wall. The maps say nothing there, because they count what arrives outside. */
const housed = new Uint8Array(SIDE * SIDE);
for (const [, rings] of outlinesOf(sceneIn(oelde))) for (const half of rings) {
  const ring = half.map(([x, y]) => [(x / 2 + reach) / FIELD, (reach - y / 2) / FIELD]), [xs, ys] = [0, 1].map((k) => ring.map((p) => p[k]));
  for (let y = Math.max(0, Math.floor(Math.min(...ys) - 0.5)); y < Math.min(SIDE, Math.max(...ys) + 0.5); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs) - 0.5)); x < Math.min(SIDE, Math.max(...xs) + 0.5); x++)
    if (!housed[y * SIDE + x] && [[0.5, 0.5], [0.17, 0.5], [0.83, 0.5], [0.5, 0.17], [0.5, 0.83]].some(([a, b]) => inside([x + a, y + b], ring))) housed[y * SIDE + x] = 1;
}

/** The noise of the roads, in fields of the page. A field takes the number at its middle, and one with a house what lies around the house. */
function roadsOf(time) {
  const name = ["DEN", "NGT"][time], { first } = TIMES[time], { raster, values } = JSON.parse(readFileSync(roads, "utf8")), { west, north, cell, wide, high, per } = raster[name], bytes = gunzipSync(Buffer.from(values[name], "base64")), all = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2);
  if (all.length !== wide * high) throw new Error(`${name}: ${all.length} values instead of ${wide} by ${high}.`);
  let last = [];
  const decibels = Float32Array.from({ length: SIDE * SIDE }, (_, i) => {
    const [x, y] = toGrid(middleOf(i % SIDE, Math.floor(i / SIDE))), a = Math.floor((x - west) / cell), b = Math.floor((north - y) / cell);
    if (a < 0 || b < 0 || a >= wide || b >= high) throw new Error(`${name} ends before the map does.`);
    const v = all[b * wide + a];
    if (!v && housed[i]) { last.push(i); return NaN; }
    // Quieter than what the state wrote down.
    return v ? v / per : first - CLASS;
  });
  // From the walls of each house to its middle, field by field.
  while (last.length) {
    const found = last.map((i) => { const near = [i - 1, i + 1, i - SIDE, i + SIDE].map((k) => decibels[k]).filter((v) => v >= 0); return near.length ? near.reduce((a, b) => a + b) / near.length : NaN; });
    last.forEach((i, k) => { decibels[i] = found[k]; });
    last = last.filter((_, k) => Number.isNaN(found[k]));
  }
  return decibels;
}

/** How far each field is from the next one that `is` one of those looked for, in fields: first along the rows, then with the best of each column. */
function awayFrom(is) {
  const rows = new Float64Array(SIDE * SIDE), out = new Float32Array(SIDE * SIDE), FAR = 1e9;
  for (let y = 0; y < SIDE; y++) {
    for (let x = 0, d = FAR; x < SIDE; x++) { d = is(y * SIDE + x) ? 0 : d + 1; rows[y * SIDE + x] = d; }
    for (let x = SIDE - 1, d = FAR; x >= 0; x--) { d = is(y * SIDE + x) ? 0 : d + 1; rows[y * SIDE + x] = Math.min(d, rows[y * SIDE + x]); }
  }
  // The lowest of the parabolas that stand over the fields of a column.
  const at = new Int32Array(SIDE), from = new Float64Array(SIDE + 1);
  for (let x = 0; x < SIDE; x++) {
    const f = (y) => rows[y * SIDE + x] ** 2;
    let k = 0;
    at[0] = 0; from[0] = -Infinity; from[1] = Infinity;
    for (let y = 1; y < SIDE; y++) {
      const meet = () => (f(y) + y * y - f(at[k]) - at[k] ** 2) / (2 * y - 2 * at[k]);
      let s = meet();
      while (s <= from[k]) { k--; s = meet(); }
      at[++k] = y; from[k] = s; from[k + 1] = Infinity;
    }
    for (let y = 0, i = 0; y < SIDE; y++) { while (from[i + 1] < y) i++; out[y * SIDE + x] = Math.sqrt((y - at[i]) ** 2 + f(at[i])); }
  }
  return out;
}
/** The noise of the railway, in fields of the page. The agency only says in which 5 decibels a spot lies. In between, the number rises evenly from one line to the next, so that the map has no steps. The class stays right. */
function railsOf(time) {
  const { first, colors } = TIMES[time], classes = new Uint8Array(SIDE * SIDE);
  const areas = JSON.parse(new TextDecoder("windows-1252").decode(readFileSync(rails))).features.filter(({ properties: p }) => p.isophonenart_id === time + 1);
  for (const { properties, geometry } of areas) {
    const number = 1 + (Number(properties.hh_measure) - first) / CLASS;
    if (geometry.type !== "Polygon" || !Number.isInteger(number) || number < 1) throw new Error(`An area of the railway is new: ${geometry.type}, ${properties.hh_measure}.`);
    fill(classes, number, geometry.coordinates.map((ring) => ring.map(fieldAt)), 0, 0, 1, SIDE, SIDE);
  }
  const decibels = new Float32Array(SIDE * SIDE).fill(first - CLASS), top = classes.reduce((a, b) => Math.max(a, b));
  for (let c = 1; c <= top; c++) {
    const out = awayFrom((i) => classes[i] < c), louder = c < top ? awayFrom((i) => classes[i] > c) : null;
    // Over the last line there is no other one, and the rails lie in its middle.
    const most = louder ? 0 : classes.reduce((far, v, i) => (v === c ? Math.max(far, out[i]) : far), 1);
    classes.forEach((v, i) => { if (v === c) decibels[i] = first + CLASS * (c - 1) + Math.min(CLASS - 1, Math.floor(CLASS * (louder ? out[i] / (out[i] + louder[i]) : (out[i] / most) * 0.6))); });
  }
  if (top > colors.length) console.log(`The railway has ${top} classes and the page has colors for ${colors.length}.`);
  return decibels;
}

const packed = {}, layers = [["road", 0, roadsOf], ["rail", 0, railsOf], ["roadNight", 1, roadsOf, "road"], ["railNight", 1, railsOf, "rail"]].map(([id, time, make, like]) => {
  // The offices round to whole decibels before they count, so 54.5 is the first of the class from 55.
  packed[id] = Uint8Array.from(make(time), (v) => Math.max(0, Math.min(89, Math.round(v) - TIMES[time].first + 1)));
  return { id, ...(like && { like }), text: pack(packed[id], packed[like]) };
});
/** How many people in Oelde the two offices counted, over the whole day and at night, from so many decibels on. Type them in again after the next mapping. The roads: 05570028_STR_Statistik.csv, beside the grid in the town's own archive. The railway: `Gemeindestatistik` of the same service, the sums of `ew_lden_majsrc_*` and of `ew_lnight_majsrc_*`. */
const people = { from: [55, 50], road: [2431, 1332], rail: [2180, 1570] };
const file = {
  read, field: FIELD, people,
  road: { source: "Land NRW, LANUK, Umgebungslärmkartierung 2022 (Runde 4)", url: "https://www.opengeodata.nrw.de/produkte/umwelt_klima/laerm/umgebungslaerm2022/", license: "Datenlizenz Deutschland Zero 2.0" },
  rail: { source: "© Eisenbahn-Bundesamt (www.eba.bund.de/), Umgebungslärmkartierung 2022 (Runde 4)", url: "https://geoportal.eisenbahn-bundesamt.de/", license: "Datenlizenz Deutschland Namensnennung 2.0" },
  box, wide: SIDE, high: SIDE, layers,
};
writeFileSync(join(here, "laerm.json"), JSON.stringify(file, null, 1) + "\n");

const noise = noiseOf(file);
for (const { name, at } of [{ name: "Marktplatz", at: MARKET }, ...SPOTS]) console.log(`${name}: ${TIMES.map((t, time) => { const { road, rail } = noise.at(at, time); return `${t.name} Straße ${classOf(road, time)?.name ?? "–"}, Bahn ${classOf(rail, time)?.name ?? "–"}`; }).join("; ")}`);
