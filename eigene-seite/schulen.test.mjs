// node --test eigene-seite/schulen.test.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { schoolsOf, SITES } from "./schulen.mjs";
import { number } from "./seite/bau.js";
import { LISTS } from "./seite/listen.js";

const json = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8")), file = json("schulen.json"), orte = json("orte.json");
const { houses, places, total } = schoolsOf(file);
/** The same file with other numbers for some schools. */
const having = (changed) => ({ ...file, pupils: { ...file.pupils, ...changed } });
const says = (place, changed = file) => schoolsOf(changed).places[place].lines[0];

test("every site has a number for each school year, the oldest first", () => {
  assert.deepEqual(file.years, file.years.toSorted());
  for (const [place, counts] of Object.entries(file.pupils)) assert.ok(counts.length === file.years.length && counts.every((n) => n > 0 && n % 5 === 0), place);
  assert.deepEqual(Object.keys(file.pupils), SITES.filter((s) => !s.beside).map((s) => s.place));
});

test("the list of schools says how many learn in Oelde, without those beyond the border", () => {
  assert.equal(LISTS.find((l) => l.id === "schulen").hint, total, "Put this sentence into seite/listen.js");
  const own = SITES.filter((s) => !s.beside && !s.outside).reduce((sum, { place }) => sum + file.pupils[place].at(-1), 0);
  assert.ok(total.includes(`etwa ${number(own)} Kinder`));
});

test("the search knows every school, and says how many learn there", () => {
  assert.deepEqual(orte.orte.filter(([, kind]) => kind === "Schule").map(([name]) => name).toSorted(), Object.keys(places).toSorted());
});

test("a tap on any house of a school says how many learn there", () => {
  const folder = new URL("../places/de/oelde/buildings/", import.meta.url);
  for (const f of readdirSync(folder)) {
    const { id, name } = JSON.parse(readFileSync(new URL(f, folder), "utf8"));
    if (/schule|gymnasium/i.test(name) && !/^(Volkshoch|Musik|Fahr)schule/.test(name)) assert.ok(houses[id], `${name} (${id}) is missing in SITES`);
  }
  const all = SITES.flatMap((s) => s.houses);
  assert.equal(new Set(all).size, all.length);
});

test("numbers that the state rounds are never taken for exact ones", () => {
  const at = "Thomas-Morus-Gymnasium", of = (...counts) => says(at, having({ [at]: counts }));
  assert.equal(of(865, 870, 900), "Im Schuljahr 2025/26 lernten an dieser Schule etwa 900 Kinder und Jugendliche, rund 30 mehr als im Jahr davor.");
  assert.match(of(865, 900, 890), /rund 10 weniger als/);
  for (const before of [895, 900, 905]) assert.match(of(865, before, 900), /900 Kinder und Jugendliche, etwa so viele wie im Jahr davor\.$/);
});

test("a school with two sites says how many learn at each of them, and together", () => {
  const two = having({ "Gesamtschule Oelde (Standort 2)": [610, 560, 590], "Gesamtschule Oelde (Standort 1)": [425, 475, 470] });
  assert.equal(says("Gesamtschule Oelde (Standort 2)", two), "Im Schuljahr 2025/26 lernten an diesem Standort etwa 590 Kinder und Jugendliche, rund 30 mehr als im Jahr davor. Zusammen mit dem Standort Düdingsweg waren es etwa 1.060.");
  assert.equal(says("Gesamtschule Oelde (Ganztagszentrum)", two), "Das Ganztagszentrum gehört zur Gesamtschule Oelde. Im Schuljahr 2025/26 lernten an ihren Standorten Bultstraße und Düdingsweg zusammen etwa 1.060 Kinder und Jugendliche, rund 25 mehr als im Jahr davor.");
  // Its pupils already count at the other two, so the list doesn't say them again.
  assert.equal(places["Gesamtschule Oelde (Ganztagszentrum)"].short, undefined);
  // The other site of this one lies beyond the map.
  assert.doesNotMatch(says("Mosaikschule Ennigerloh, Standort Ostenfelde"), /Zusammen/);
});

test("at a primary school only children learn", () => {
  for (const { place, young } of SITES) assert.equal(!/Jugendliche/.test(says(place)), Boolean(young), place);
});
