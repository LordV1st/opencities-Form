// Reads when plants bloomed, turned green and were harvested around Stromberg, from the observers of the weather service, and writes naturkalender.json.
//   node eigene-seite/naturkalender.mjs <number of the station> [folder]
// The number is in PH_Beschreibung_Phaenologie_Stationen_Jahresmelder.txt at https://opendata.dwd.de/climate_environment/CDC/help/, as "Stromberg". A volunteer watches
// there, so neither the number nor the spot belongs into this folder or onto the page. The files hold all of Germany, about 1.5 GB. The folder keeps the few lines of the
// station, and a second run reads them from there. Behind a proxy, Node needs NODE_USE_ENV_PROXY=1.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

const SERVICE = "https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters";
/** The two years that the page compares, and the years whose means it does. Before 1955 nobody watched here. */
export const YEARS = [1976, 2026], SPANS = [[1955, 1990], [2011, 2026]];
/** A mean needs at least this many years. */
const ENOUGH = 10;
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

/** The day of a year without a leap day, from 1 for the first of January. The page counts the same way, so that a day has the same number in every year. */
export const dayIn = (month, day) => Math.round((Date.UTC(2001, month - 1, month === 2 && day === 29 ? 28 : day) - Date.UTC(2001, 0, 0)) / 864e5);

/** One line of the service, or null for its head and for what the service itself calls wrong: `Stations_id; Referenzjahr; Qualitaetsniveau; Objekt_id; Phase_id; Eintrittsdatum; Eintrittsdatum_QB; Jultag`. */
export function entryOf(line) {
  const [station, year, , , phase, date, doubt] = line.split(";").map(Number);
  if (!station || !year || doubt === 7 || doubt === 8) return null;
  const [on, month, day] = [Math.floor(date / 10000), Math.floor(date / 100) % 100, date % 100];
  if (!(month >= 1 && month <= 12 && day >= 1 && day <= 31)) throw new Error(`Not a day: ${line}`);
  // Hazel that blooms before New Year's Eve belongs to the year after, as a day below 1.
  return { year, phase, day: dayIn(month, day) + (on - year) * 365 };
}

/** The days in the two years, and the means of the two spans, each as null where there is too little. */
export function daysOf(entries) {
  const all = new Map(entries.map(({ year, day }) => [year, day]));
  return [
    ...YEARS.map((year) => all.get(year) ?? null),
    ...SPANS.map(([from, to]) => { const some = [...all].flatMap(([year, day]) => (year >= from && year <= to ? [day] : [])); return some.length < ENOUGH ? null : Math.round(some.reduce((sum, day) => sum + day, 0) / some.length); }),
  ];
}

const run = async () => {
  const here = dirname(fileURLToPath(import.meta.url)), station = Number(process.argv[2]), folder = process.argv[3] ?? join(here, "../.cache/naturkalender");
  if (!station) { console.error("Name the number of the station. The first lines of this file say where it is."); process.exit(1); }
  mkdirSync(folder, { recursive: true });
  const ask = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };
  /** Every file of the service, by the name of its plant. */
  const files = new Map();
  await Promise.all(["wild", "crops", "fruit"].flatMap((group) => ["recent", "historical"].map(async (age) => {
    const at = `${SERVICE}/${group}/${age}/`;
    for (const [, name, plant] of (await (await ask(at)).text()).matchAll(/href="(PH_Jahresmelder_(?:Wildwachsende_Pflanze|Landwirtschaft_Kulturpflanze|Obst)_(.+?)_(?:\d{4}_\d{4}_hist|akt)\.txt)"/g)) files.set(plant, [...(files.get(plant) ?? []), at + name]);
  })));
  const names = PLANTS.flatMap(([, name]) => name), missing = names.filter((name) => !files.has(name));
  if (missing.length) throw new Error(`The service has no file for ${missing.join(", ")}`);
  const wanted = names.flatMap((name) => files.get(name).map((url) => ({ name, url }))), found = new Map(names.map((name) => [name, []]));
  let done = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let next; (next = wanted.pop()); ) {
      const { name, url } = next, kept = join(folder, url.split("/").slice(-1)[0]);
      if (!existsSync(kept)) {
        const mine = [];
        for await (const line of createInterface({ input: Readable.fromWeb((await ask(url)).body), crlfDelay: Infinity })) if (Number(line.slice(0, line.indexOf(";"))) === station) mine.push(line.trim());
        writeFileSync(kept, mine.join("\n"));
        if (++done % 20 === 0) console.log(`${done} files read, ${wanted.length} to go`);
      }
      // Newer files correct older ones, and the service names both by their years.
      found.get(name).push([url, readFileSync(kept, "utf8").split("\n").flatMap((line) => entryOf(line) ?? [])]);
    }
  }));
  const signs = {};
  for (const [id, name, moments] of PLANTS) {
    const entries = [name].flat().flatMap((plant) => found.get(plant).sort(([a], [b]) => (a < b ? -1 : 1)).flatMap(([, list]) => list));
    for (const [moment, phase] of Object.entries(moments)) {
      const days = daysOf(entries.filter((e) => e.phase === phase));
      if (days.every((d) => d === null)) throw new Error(`Nobody saw ${id}.${moment}`);
      signs[`${id}.${moment}`] = days;
    }
  }
  const file = { source: "Deutscher Wetterdienst, Phänologische Beobachtungen der Jahresmelder, Stromberg", license: "CC-BY-4.0", read: new Date().toISOString().slice(0, 10), years: YEARS, spans: SPANS, signs: "SIGNS" };
  writeFileSync(join(here, "naturkalender.json"), JSON.stringify(file, null, 1).replace(/\[[\s\d,[\]]+\](?=,\n "s)/g, (list) => list.replace(/\s/g, "")).replace('"SIGNS"', `{\n${Object.entries(signs).map(([id, days]) => `  ${JSON.stringify(id)}: ${JSON.stringify(days)}`).join(",\n")}\n }`) + "\n");
  console.log(`${Object.keys(signs).length} signs, ${Object.values(signs).filter(([a, b]) => a !== null && b !== null).length} of them seen in both years.`);
};
if (process.argv[1] === fileURLToPath(import.meta.url)) await run();
