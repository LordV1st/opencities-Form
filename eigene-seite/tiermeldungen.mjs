// Counts how often the animals of tiere.json were reported in Oelde, from the open reports at GBIF, and writes tiermeldungen.json.
//   NODE_USE_ENV_PROXY=1 node eigene-seite/tiermeldungen.mjs
// Only reports that anybody may use count (CC0 or CC BY), and their data set has to say the same. The file holds sums for squares of 1 by 1 km. It never says who reported something or on which day, and for an animal with `hidden` not even a square.
import { readFileSync } from "node:fs";
import { inside } from "../packages/opencities/src/builder/geo.mjs";
import { kilometerOf, save } from "./gitter.mjs";

const json = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8")), { all } = json("./tiere.json"), [ring] = json("../places/de/oelde/border.json").rings;
const FREE = /\/(?:licenses\/by\/4\.0|publicdomain\/zero\/1\.0)\//;
/** A report that may lie more than so many meters away from its spot belongs to no square. */
const SURE = 500;
const ask = async (what, query = []) => {
  const url = `https://api.gbif.org/v1/${what}?${new URLSearchParams(query)}`, answer = await fetch(url);
  if (!answer.ok) throw new Error(`GBIF answers ${answer.status} for ${url.slice(0, 120)}`);
  return answer.json();
};

// The service gets the box around the city, and the border is applied here. A border with all its corners would be too long for an address.
const [[south, north], [west, east]] = [0, 1].map((k) => [Math.min, Math.max].map((pick) => ring.reduce((m, at) => pick(m, at[k]), ring[0][k])));
const around = `POLYGON((${west} ${south},${east} ${south},${east} ${north},${west} ${north},${west} ${south}))`;

const sets = new Map(), animals = {}, squares = new Map(), shown = all.filter((a) => !a.hidden);
/** What GBIF knows about a data set: its name, its address, whether everybody may use it, and how many of its reports count here. */
const setOf = async (key) => { if (!sets.has(key)) { const { title, doi, license } = await ask(`dataset/${key}`); sets.set(key, { title, link: `https://doi.org/${doi}`, free: FREE.test(license), license: license.includes("zero") ? "CC0-1.0" : "CC-BY-4.0", count: 0 }); } return sets.get(key); };
for (const { id, gbif, hidden } of all) {
  const years = [];
  // One page after the other, as the service asks for.
  for (let offset = 0, last = false; !last; offset += 100) {
    const { results, endOfRecords } = await ask("occurrence/search", [["taxonKey", gbif], ["geometry", around], ["license", "CC0_1_0"], ["license", "CC_BY_4_0"], ["occurrenceStatus", "PRESENT"], ["limit", 100], ["offset", offset]]);
    for (const { decimalLatitude: lat, decimalLongitude: lon, coordinateUncertaintyInMeters: off = 0, year, license, datasetKey } of results) {
      if (!inside([lat, lon], ring) || !FREE.test(license)) continue;
      const set = await setOf(datasetKey);
      if (!set.free) continue;
      set.count++; years.push(year);
      if (hidden || off > SURE) continue;
      const cell = kilometerOf([lat, lon]), key = cell.join(), counts = squares.get(key)?.counts ?? shown.map(() => 0);
      counts[shown.findIndex((a) => a.id === id)]++;
      squares.set(key, { cell, counts });
    }
    last = endOfRecords;
  }
  animals[id] = { count: years.length, last: Math.max(...years.filter(Boolean)) };
  console.log(`${id}: ${years.length} reports, the last one from ${animals[id].last}`);
}
const cells = [...squares.values()].sort((a, b) => b.cell[1] - a.cell[1] || a.cell[0] - b.cell[0]).map(({ cell, counts }) => [...cell, ...counts]);
const from = [...sets.values()].filter((s) => s.count).sort((a, b) => b.count - a.count).map(({ title, link, license, count }) => ({ title, link, license, count }));
save("tiermeldungen.json", { read: new Date().toISOString().slice(0, 10), from, animals, squares: shown.map((a) => a.id) }, cells);
console.log(`${cells.length} squares`);
