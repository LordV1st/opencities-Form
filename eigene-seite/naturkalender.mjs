// Reads when plants bloomed, turned green and were harvested around Oelde, from the observers of the weather service, and writes naturkalender.json.
//   node eigene-seite/naturkalender.mjs [folder]
// Each day is the middle of all stations within 60 km: half of them saw it by then. One station alone won't do. More than a third of the dates of
// the one closest to Oelde lay outside what nine in ten others saw. A volunteer watches at each of them, too, so no number of a station and no spot belongs into this folder or onto the page.
// The files hold all of Germany, about 600 MB. The folder keeps the lines of the stations around, and a second run reads them from there. Behind a proxy, Node needs
// NODE_USE_ENV_PROXY=1.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { DAYS, FIRST } from "./seite/natur.js";

const SERVICE = "https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters", LIST = "https://opendata.dwd.de/climate_environment/CDC/help/PH_Beschreibung_Phaenologie_Stationen_Jahresmelder.txt";
/** How far from the middle of the map a station may be, in kilometers, and how high, in meters. Oelde lies between 70 and 170 m, and higher up spring comes later. */
const REACH = 60, HIGHEST = 250;
/** The two years that the page compares, and the years whose means it does. */
const YEARS = [1976, 2026], SPANS = [[1955, 1990], [2011, 2026]];
/** A day needs at least this many stations, and a mean this many years. */
const FEW = 5, ENOUGH = 10;
/** What the service calls the moments, by the number it gives them. */
const LEAF = 4, BLOOM = 5, OVER = 7, SPROUT = 8, SOWN = 10, UP = 12, SHOOT = 15, EAR = 18, YELLOW = 21, RIPE = 22, CUT = 24, HAY = 25, SILAGE = 26, TURNS = 31, FALLS = 32, NEEDLES = 61, FRUIT = 62, GOLD = 63, SHED = 64, TASSEL = 65, PANICLE = 66, STRETCH = 67;
/** What the page needs: a name of our own, what the service calls the plant, and the moments. Until 1990 it kept one kind of cherry and apple, and since then an early and a late one. */
const PLANTS = [
  ["hazel", "Hasel", { bloom: BLOOM }], ["snowdrop", "Schneegloeckchen", { bloom: BLOOM }], ["forsythia", "Forsythie", { bloom: BLOOM }], ["sloe", "Schlehe", { bloom: BLOOM }], ["anemone", "Busch-Windroeschen", { bloom: BLOOM }], ["dandelion", "Loewenzahn", { bloom: BLOOM }],
  ["birch", "Haenge-Birke", { leaf: LEAF, color: TURNS, fall: FALLS }], ["alder", "Schwarz-Erle", { leaf: LEAF }], ["chestnut", "Rosskastanie", { leaf: LEAF, bloom: BLOOM, fruit: FRUIT, color: TURNS, fall: FALLS }], ["maple", "Spitz-Ahorn", { bloom: BLOOM }],
  ["beech", "Rotbuche", { leaf: LEAF, color: TURNS, fall: FALLS }], ["oak", "Stiel-Eiche", { leaf: LEAF, fruit: FRUIT, color: TURNS, fall: FALLS }], ["ash", "Esche", { leaf: LEAF }], ["lime", "Sommer-Linde", { leaf: LEAF, bloom: BLOOM }],
  ["larch", "Europaeische-Laerche", { leaf: NEEDLES, color: GOLD, fall: SHED }], ["spruce", "Fichte", { sprout: SPROUT }], ["lilac", "Flieder", { bloom: BLOOM }], ["hawthorn", "Zweigriffliger_Weissdorn", { bloom: BLOOM }], ["elder", "Schwarzer_Holunder", { bloom: BLOOM, fruit: FRUIT }],
  ["cherry", ["Suesskirsche", "Suesskirsche_spaete_Reife"], { bloom: BLOOM, over: OVER }],
  ["grass", "Dauergruenland", { green: 1, silage: SILAGE, hay: HAY }], ["rape", "Winterraps", { sown: SOWN, up: UP, shoot: STRETCH, bloom: BLOOM, ripe: RIPE, cut: CUT }],
  ["wheat", "Winterweizen", { sown: SOWN, up: UP, shoot: SHOOT, ear: EAR, ripe: YELLOW, cut: CUT }], ["barley", "Wintergerste", { sown: SOWN, up: UP, shoot: SHOOT, ear: EAR, ripe: YELLOW, cut: CUT }], ["rye", "Winterroggen", { sown: SOWN, up: UP, shoot: SHOOT, ear: EAR, ripe: YELLOW, cut: CUT }],
  ["oats", "Hafer", { sown: SOWN, up: UP, shoot: SHOOT, ear: PANICLE, ripe: YELLOW, cut: CUT }], ["maize", "Mais", { sown: SOWN, up: UP, shoot: STRETCH, ear: TASSEL, ripe: YELLOW, cut: CUT }], ["beet", ["Zucker-Ruebe", "Ruebe"], { sown: SOWN, up: UP, cut: CUT }],
];

/** The day of a year without a leap day, as the page counts it. So a day has the same number in every year. */
export const dayIn = (month, day) => FIRST[month - 1] - 1 + (month === 2 ? Math.min(day, 28) : day);

/** One line of the service, or null for its head and for what the service itself calls wrong: `Stations_id; Referenzjahr; Qualitaetsniveau; Objekt_id; Phase_id; Eintrittsdatum; Eintrittsdatum_QB; Jultag`. */
export function entryOf(line) {
  const [station, year, , , phase, date, doubt] = line.split(";").map(Number);
  if (!station || !year || doubt === 7 || doubt === 8) return null;
  const [on, month, day] = [Math.floor(date / 10000), Math.floor(date / 100) % 100, date % 100];
  if (!(month >= 1 && month <= 12 && day >= 1 && day <= 31)) throw new Error(`Not a day: ${line}`);
  // Hazel that blooms before New Year's Eve belongs to the year after, as a day below 1.
  return { station, year, phase, day: dayIn(month, day) + (on - year) * DAYS };
}

/** The middle of some numbers. */
const middle = (list) => { const by = [...list].sort((a, b) => a - b), half = (by.length - 1) / 2; return (by[Math.floor(half)] + by[Math.ceil(half)]) / 2; };
/** The day by which half of the stations saw something, for the two years, and the means of such days over the two spans. Each is null where there is too little. A later entry corrects an earlier one of the same station. */
export function daysOf(entries) {
  const seen = new Map();
  for (const { station, year, day } of entries) seen.set(year, (seen.get(year) ?? new Map()).set(station, day));
  const all = new Map([...seen].flatMap(([year, days]) => (days.size < FEW ? [] : [[year, middle(days.values())]]))), round = (day) => (day === undefined ? null : Math.round(day));
  return [
    ...YEARS.map((year) => round(all.get(year))),
    ...SPANS.map(([from, to]) => { const some = [...all].flatMap(([year, day]) => (year >= from && year <= to ? [day] : [])); return some.length < ENOUGH ? null : Math.round(some.reduce((sum, day) => sum + day, 0) / some.length); }),
  ];
}
/** The numbers of the stations around a spot, from the list of the service: `Stations_id; Stationsname; geograph.Breite; geograph.Laenge; Stationshoehe; …`. */
export const stationsAround = (list, [lat, lon]) => new Set(list.split("\n").slice(1).flatMap((line) => {
  const [station, , north, east, high] = line.split(";").map(Number);
  return station && high <= HIGHEST && Math.hypot(north - lat, (east - lon) * Math.cos((lat * Math.PI) / 180)) * 111.2 <= REACH ? [station] : [];
}));

const run = async () => {
  const here = dirname(fileURLToPath(import.meta.url)), folder = process.argv[2] ?? join(here, "../.cache/naturkalender"), { center } = JSON.parse(readFileSync(join(here, "../places/de/oelde/place.json"), "utf8"));
  mkdirSync(folder, { recursive: true });
  const ask = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };
  const around = stationsAround(Buffer.from(await (await ask(LIST)).arrayBuffer()).toString("latin1"), center);
  /** For every plant the file with its newest years, and the one with all others. */
  const files = new Map();
  await Promise.all(["wild", "crops", "fruit"].flatMap((group) => ["recent", "historical"].map(async (age) => {
    const at = `${SERVICE}/${group}/${age}/`;
    for (const [, name, plant] of (await (await ask(at)).text()).matchAll(/href="(PH_Jahresmelder_(?:Wildwachsende_Pflanze|Landwirtschaft_Kulturpflanze|Obst)_(.+?)_(?:\d{4}_\d{4}_hist|akt)\.txt)"/g)) files.set(plant, { ...files.get(plant), ...(name > (files.get(plant)?.[age]?.name ?? "") && { [age]: { name, url: at + name } }) });
  })));
  const names = PLANTS.flatMap(([, name]) => name), missing = names.filter((name) => !files.has(name));
  if (missing.length) throw new Error(`The service has no file for ${missing.join(", ")}`);
  const wanted = names.flatMap((name) => Object.entries(files.get(name)).map(([age, file]) => ({ plant: name, age, ...file }))), found = new Map(names.map((name) => [name, { historical: [], recent: [] }]));
  let done = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let next; (next = wanted.pop()); ) {
      const { plant, age, name, url } = next, kept = join(folder, name);
      if (!existsSync(kept)) {
        const mine = [];
        for await (const line of createInterface({ input: Readable.fromWeb((await ask(url)).body), crlfDelay: Infinity })) if (around.has(Number(line.slice(0, line.indexOf(";"))))) mine.push(line.trim());
        writeFileSync(kept, mine.join("\n"));
        if (++done % 10 === 0) console.log(`${done} files read, ${wanted.length} to go`);
      }
      found.get(plant)[age] = readFileSync(kept, "utf8").split("\n").flatMap((line) => entryOf(line) ?? []);
    }
  }));
  const signs = {}, /** For each of the two years, how many stations at most saw the same thing. */ stations = YEARS.map(() => 0);
  for (const [id, name, moments] of PLANTS) {
    const entries = [name].flat().flatMap((plant) => [...found.get(plant).historical, ...found.get(plant).recent]);
    for (const [moment, phase] of Object.entries(moments)) {
      const mine = entries.filter((e) => e.phase === phase), days = daysOf(mine);
      YEARS.forEach((year, y) => { stations[y] = Math.max(stations[y], new Set(mine.filter((e) => e.year === year).map((e) => e.station)).size); });
      if (days.every((d) => d === null)) throw new Error(`Nobody saw ${id}.${moment}`);
      signs[`${id}.${moment}`] = days;
    }
  }
  const file = { source: "Deutscher Wetterdienst, Phänologische Beobachtungen der Jahresmelder", license: "CC-BY-4.0", read: new Date().toISOString().slice(0, 10), reach: REACH, stations, years: YEARS, spans: SPANS };
  // One line for each entry.
  const lines = (all, deep) => Object.entries(all).map(([name, value]) => `${" ".repeat(deep)}${JSON.stringify(name)}: ${JSON.stringify(value)}`).join(",\n");
  writeFileSync(join(here, "naturkalender.json"), `{\n${lines(file, 1)},\n "signs": {\n${lines(signs, 2)}\n }\n}\n`);
  console.log(`${Object.keys(signs).length} signs, ${Object.values(signs).filter(([a, b]) => a !== null && b !== null).length} of them seen in both years, by up to ${stations.join(" and ")} stations.`);
};
if (process.argv[1] === fileURLToPath(import.meta.url)) await run();
