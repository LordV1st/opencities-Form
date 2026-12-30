// Makes what the night sky over Oelde needs: the stars that people can see there without a telescope, the lines of the
// constellations and a picture of the moon. Only sterne.json and mond.webp go into the page. Where everything stands at some
// moment is worked out in the browser, by seite/gestirne.js.
//   node eigene-seite/sterne.mjs
// The sky doesn't change, so this only has to run again when something here changes. In a cloud container it may need NODE_USE_ENV_PROXY=1.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { cells } from "../packages/opencities/src/builder/buses.mjs";
import { getBytes, getJson } from "../packages/opencities/src/builder/net.mjs";
import { arrowOf } from "./seite/gestirne.js";

const here = dirname(fileURLToPath(import.meta.url)), RAD = Math.PI / 180;
/** From Oelde, whatever is farther south than this never gets over the houses, in degrees. */
const SOUTH = -36;
/** The faintest star that people see from a small town, as a magnitude. A smaller number is brighter. */
const FAINT = 5.5;
/** How many degrees two spots are apart. */
const apart = (a, b) => 2 * Math.asin(Math.min(1, Math.hypot(...arrowOf(...a).map((v, i) => v - arrowOf(...b)[i])) / 2)) / RAD;

// ---- The stars, from Wikidata. ESA's own catalog may not be used for everything, and nobody says what holds for Yale's.
const QUERY = `PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX p: <http://www.wikidata.org/prop/> PREFIX ps: <http://www.wikidata.org/prop/statement/> PREFIX pq: <http://www.wikidata.org/prop/qualifier/>
SELECT DISTINCT ?mag ?ra ?dec ?kind ?band ?name WHERE { ?s p:P1215 ?st . ?st ps:P1215 ?mag . FILTER(?mag < ${FAINT}) OPTIONAL { ?st pq:P1227 ?band } FILTER(!BOUND(?band) || ?band = wd:Q4892529)
?s wdt:P6257 ?ra ; wdt:P6258 ?dec ; wdt:P215 ?kind . OPTIONAL { ?s p:P528 ?name . ?name pq:P972 wd:Q537199 } }`;
/** The colors of stars, from the hottest to the coolest. Astronomers write them as letters, some with another one for metals before it. */
const COLORS = "OBAFGKM";
const colorOf = (kind) => { const letter = /^[khg(]*([OBAFGKMWCS])/.exec(kind)?.[1]; return letter ? COLORS.indexOf({ W: "O", C: "M", S: "M" }[letter] ?? letter) : -1; };
const [, ...rows] = (await getBytes(`https://qlever.dev/api/wikidata?action=csv_export&query=${encodeURIComponent(QUERY)}`)).toString().trim().split(/\r?\n/).map(cells);
/** One has the same number for both directions, which is a mistake. */
const real = ([ra, dec]) => dec > SOUTH && ra !== dec;
// Some say how bright a star is without the word for the light that people see. That only counts where nothing better is known.
// Bright ones have to be in the catalog of the Hipparcos satellite too, or stars that exploded centuries ago would shine again.
const found = rows.map(([mag, ra, dec, kind, band, listed]) => ({ at: [Number(ra), Number(dec)], mag: Number(mag), color: colorOf(kind), sure: Boolean(band), listed })).filter((s) => s.color >= 0 && real(s.at) && (s.listed || s.mag > 2.9)).sort((a, b) => b.sure - a.sure || a.mag - b.mag);
/** These are as bright as their entry says only for some days or weeks: a nova that comes back about every 80 years, and stars that swell and fade over a year. Mostly nobody sees them without a telescope. */
const SELDOM = { "T Coronae Borealis": [239.88, 25.92], Mira: [34.84, -2.98], "Chi Cygni": [297.64, 32.91], "R Hydrae": [202.43, -23.28], "R Cassiopeiae": [359.6, 51.39], "U Orionis": [88.95, 20.18] };
/** Without the parts of double stars, which people see as one. */
const stars = [];
for (const star of found) if (![...stars.map((s) => s.at), ...Object.values(SELDOM)].some((at) => apart(at, star.at) < 0.05)) stars.push(star);
stars.sort((a, b) => a.mag - b.mag);
if (stars.length < 1800) throw new Error(`Only ${stars.length} stars. Has the answer changed?`);

/** The stars that people know by name, with the constellation each belongs to and about where it is. */
const NAMED = [
  ["Sirius", "CMa", 101.29, -16.72], ["Arktur", "Boo", 213.92, 19.18], ["Wega", "Lyr", 279.23, 38.78], ["Kapella", "Aur", 79.17, 46], ["Rigel", "Ori", 78.63, -8.2], ["Prokyon", "CMi", 114.83, 5.22], ["Beteigeuze", "Ori", 88.79, 7.41],
  ["Atair", "Aql", 297.7, 8.87], ["Aldebaran", "Tau", 68.98, 16.51], ["Spica", "Vir", 201.3, -11.16], ["Antares", "Sco", 247.35, -26.43], ["Pollux", "Gem", 116.33, 28.03], ["Kastor", "Gem", 113.65, 31.89], ["Deneb", "Cyg", 310.36, 45.28],
  ["Regulus", "Leo", 152.09, 11.97], ["Polarstern", "UMi", 37.95, 89.26], ["Fomalhaut", "PsA", 344.41, -29.62], ["Algol", "Per", 47.04, 40.96], ["Mirfak", "Per", 51.08, 49.86], ["Mizar", "UMa", 200.98, 54.93], ["Dubhe", "UMa", 165.93, 61.75],
  ["Bellatrix", "Ori", 81.28, 6.35], ["Alphard", "Hya", 141.9, -8.66], ["Hamal", "Ari", 31.79, 23.46], ["Denebola", "Leo", 177.26, 14.57], ["Albireo", "Cyg", 292.68, 27.96],
];
const named = NAMED.map(([name, part, ra, dec]) => { const i = stars.findIndex((s) => s.mag < 3.3 && apart(s.at, [ra, dec]) < 0.1); if (i < 0) throw new Error(`${name} is not where it should be`); return [name, part, i]; });

// ---- The lines of the constellations, from the package d3-celestial by Olaf Frohn.
const LINES = "https://cdn.jsdelivr.net/npm/d3-celestial@0.7.35/data/constellations.lines.json";
const GERMAN = { And: "Andromeda", Aql: "Adler", Aqr: "Wassermann", Ari: "Widder", Aur: "Fuhrmann", Boo: "Bärenhüter", Cam: "Giraffe", Cap: "Steinbock", Cas: "Kassiopeia", Cep: "Kepheus", Cet: "Walfisch", CMa: "Großer Hund", CMi: "Kleiner Hund", Cnc: "Krebs", Col: "Taube", Com: "Haar der Berenike", CrA: "Südliche Krone", CrB: "Nördliche Krone", Crt: "Becher", Crv: "Rabe", CVn: "Jagdhunde", Cyg: "Schwan", Del: "Delfin", Dra: "Drache", Equ: "Füllen", Eri: "Eridanus", For: "Chemischer Ofen", Gem: "Zwillinge", Her: "Herkules", Hya: "Wasserschlange", Lac: "Eidechse", Leo: "Löwe", Lep: "Hase", Lib: "Waage", LMi: "Kleiner Löwe", Lyn: "Luchs", Lyr: "Leier", Mon: "Einhorn", Oph: "Schlangenträger", Ori: "Orion", Peg: "Pegasus", Per: "Perseus", PsA: "Südlicher Fisch", Psc: "Fische", Pup: "Achterdeck des Schiffs", Pyx: "Schiffskompass", Scl: "Bildhauer", Sco: "Skorpion", Sct: "Schild", Ser: "Schlange", Sex: "Sextant", Sge: "Pfeil", Sgr: "Schütze", Tau: "Stier", Tri: "Dreieck", UMa: "Großer Bär", UMi: "Kleiner Bär", Vir: "Jungfrau", Vul: "Füchschen", Ant: "Luftpumpe" };
/** Those that nobody finds without a chart. They have their lines, but no name in the picture. */
const PLAIN = new Set(["Cam", "Lyn", "Lac", "Sex", "LMi", "Vul", "Equ", "Sct", "Scl", "For", "Pyx", "Ant", "Mon", "CVn", "Crt", "Com", "CrA", "Col", "Pup", "PsA", "Sge", "Tri"]);
const whole = (v) => Math.round(v * 100), middle = (spots) => { const [x, y, z] = [0, 1, 2].map((i) => spots.reduce((sum, s) => sum + arrowOf(...s)[i], 0)); return [((Math.atan2(y, x) / RAD + 360) % 360), Math.atan2(z, Math.hypot(x, y)) / RAD].map(whole); };
const parts = new Map();
for (const { id, geometry } of (await getJson(LINES)).features) {
  const lines = geometry.coordinates.map((line) => line.map(([ra, dec]) => [(ra + 360) % 360, dec]));
  if (lines.flat().every(([, dec]) => dec < SOUTH)) continue;
  // The snake comes in two halves, on both sides of the man who holds it.
  parts.set(id, [...(parts.get(id) ?? []), ...lines]);
}
const figures = [...parts].map(([id, lines]) => {
  const name = GERMAN[id];
  if (!name && lines.flat().some(([, dec]) => dec > -30)) throw new Error(`No German name for ${id}`);
  return { id, ...(name && { name }), ...(!PLAIN.has(id) && name && { at: middle(lines.flat()) }), lines: lines.map((line) => line.flatMap((s) => s.map(whole))) };
});
// What everybody finds first is only a part of a constellation.
const WAGON = [[165.93, 61.75], [165.46, 56.38], [178.46, 53.69], [183.86, 57.03], [193.51, 55.96], [200.98, 54.93], [206.89, 49.31]];
figures.push({ id: "wagen", name: "Großer Wagen", part: "UMa", at: middle(WAGON), lines: [WAGON, [WAGON[3], WAGON[0]]].map((line) => line.flatMap((s) => s.map(whole))) });

writeFileSync(join(here, "sterne.json"), `${JSON.stringify({
  about: "Stars as [right ascension, declination, magnitude, color], in hundredths of a degree for J2000, tenths of a magnitude and a place in OBAFGKM. Lines as pairs of the same hundredths",
  sources: { stars: "https://www.wikidata.org/ (CC0-1.0)", lines: `${LINES} (BSD-3-Clause, Copyright (c) 2015, Olaf Frohn)` },
  stars: stars.map(({ at, mag, color }) => [...at.map(whole), Math.round(mag * 10), color]), named, figures,
}).replaceAll("],[", "],\n[").replaceAll("},{", "},\n{")}\n`);

// ---- The side of the moon that we see, from NASA's map of the whole moon. North is up, and the Sea of Crises on the right.
const MOON = "https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_poles_1k.jpg", SIZE = 192;
const { data, info: { width, height, channels } } = await sharp(await getBytes(MOON)).raw().toBuffer({ resolveWithObject: true }), out = Buffer.alloc(SIZE * SIZE);
for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
  // A little of the edge goes around, so that no black shows there.
  let x = ((i + 0.5) / SIZE) * 2 - 1, y = 1 - ((j + 0.5) / SIZE) * 2; const r = Math.hypot(x, y); if (r > 0.995) { x *= 0.995 / r; y *= 0.995 / r; }
  const lat = Math.asin(y), lon = Math.atan2(x, Math.sqrt(Math.max(0, 1 - x * x - y * y))), u = Math.floor((lon / (2 * Math.PI) + 0.5) * width) % width, v = Math.min(height - 1, Math.floor((0.5 - lat / Math.PI) * height));
  out[j * SIZE + i] = data[(v * width + u) * channels];
}
await sharp(out, { raw: { width: SIZE, height: SIZE, channels: 1 } }).normalise().webp({ quality: 82 }).toFile(join(here, "seite/mond.webp"));
console.log(`${stars.length} stars, ${named.length} with a name, ${figures.length} constellations`);
