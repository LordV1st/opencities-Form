// node --test eigene-seite/muell.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { planOf, streetsOf } from "../packages/opencities/src/engine/round-plan.ts";
import { BINS, covers, datesOf, day, DISTRICTS, PARTS, rulesOf, soon, wholeDay } from "./seite/muell.js";
import { plain } from "./seite/suche.js";
import { muell } from "./seite/themen/muell.js";

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8")), file = read("./muell.json"), tours = read("./muell-fahrten.json"), calendar = read("./muell-kalender.json"), KEYS = Object.keys(BINS), START = `${file.year}-01-01`;
const apart = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

test("house numbers belong to the district that the calendar names", () => {
  for (const [rule, inside, outside] of [["1-20,23,25-47", ["1", "20", "20a", "23", "47"], ["21", "24", "48"]], ["1-12,12a,14,14a,18", ["12", "12A", "14 a", "18"], ["13", "15"]], ["22,24,26,27,29", ["22", "27"], ["23", "2", "28"]], ["ab 15,17,19,21", ["15", "33"], ["13", "16"]], ["ab 83", ["83", "84", "120"], ["82"]]]) {
    for (const n of inside) assert.ok(covers(rule, n), `${n} in ${rule}`);
    for (const n of outside) assert.ok(!covers(rule, n), `${n} not in ${rule}`);
  }
});

test("every district has its four bins emptied all year, about as often as the town says", () => {
  assert.deepEqual(file.days, calendar.days);
  for (const district of DISTRICTS) for (const [bin, every, many] of [["rest", 14, [26, 27]], ["bio", 14, [26, 27]], ["papier", 28, [13, 14]], ["gelb", 28, [13, 14]]]) {
    const dates = datesOf(file, bin, START, district).map(({ date }) => date);
    assert.ok(many.includes(dates.length), `${district} ${bin}: ${dates.length} dates`);
    // Holidays move a date by a few days.
    dates.slice(1).forEach((d, i) => assert.ok(Math.abs(apart(dates[i], d) - every) <= 3, `${district} ${bin}: ${dates[i]} and ${d}`));
  }
  for (const [date, bins] of Object.entries(file.days)) { assert.ok(date.startsWith(`${file.year}-`) && new Date(date).getUTCDay(), `${date} is a Sunday`); for (const [bin, all] of Object.entries(bins)) assert.ok(KEYS.includes(bin) && all.length && all.every((d) => DISTRICTS.includes(d)), date); }
});

test("dates are written the way people say them, and the year has an end", () => {
  assert.equal(day("2027-01-02"), "Sa., 2. Januar");
  assert.equal(wholeDay("2027-01-02"), "Samstag, 2. Januar 2027");
  // Read from the calendar itself.
  assert.deepEqual(datesOf(file, "rest", "2026-12-28")[0], { date: "2027-01-02", districts: ["4", "4A"] });
  assert.equal(soon(file, "rest", "2027-01-12", "1A"), "Di., 12. Januar · Di., 26. Januar", "today still counts");
  assert.equal(soon(file, "rest", "2028-01-01", "1A"), "2027 kein Termin mehr");
});

test("nearly every street of the calendar is on the map, and a divided one names its house numbers", () => {
  const { places } = file, names = new Set(calendar.streets.map(([, name]) => name));
  assert.ok(places.length + file.missing.length > names.size * 0.97, `${places.length} of ${names.size}`);
  assert.ok(file.missing.length < 6, `Not on the map: ${file.missing}`);
  for (const [name, x, y, long, ...districts] of places) assert.ok(name && districts.length && districts.every((d) => DISTRICTS[d]) && long >= 0 && [x, y].every((m) => Math.abs(m) < 12_000), name);
  // A farm from elsewhere that puts its bins on a street never changes the district that the calendar gives to it.
  const listed = new Map();
  for (const [district, name] of calendar.streets) listed.set(plain(name), [...(listed.get(plain(name)) ?? []), DISTRICTS.indexOf(district)]);
  for (const [name, , , , ...districts] of places) for (const d of districts) assert.ok((listed.get(plain(name)) ?? [d]).includes(d), `${name} isn't in district ${DISTRICTS[d]}`);
  assert.deepEqual(rulesOf(file, "Lange Straße").map(({ district, numbers }) => [DISTRICTS[district], numbers]), [["2", "1–31"], ["3", "32–57"]]);
  assert.deepEqual(rulesOf(file, "Geisbergstraße").map(({ numbers }) => numbers), ["", "ab 15, nur ungerade", "ab 6, nur gerade"]);
  assert.deepEqual(rulesOf(file, "Marktplatz"), []);
});

test("the files have no house numbers beside those of the calendar, and nothing about people", () => {
  assert.deepEqual(Object.keys(file).sort(), ["days", "missing", "places", "read", "source", "split", "toxic", "year"]);
  assert.deepEqual(Object.keys(tours).sort(), ["bins", "names", "streets", "tours"]);
  for (const name of [...tours.names, ...file.places.map(([name]) => name)]) assert.doesNotMatch(name, /\d/, name);
});

test("each tour empties every bin of its district and goes on without a gap", () => {
  const lines = streetsOf(tours);
  DISTRICTS.forEach((name, d) => {
    const own = tours.bins.filter(([, district]) => district === d).reduce((n, [, , ...list]) => n + list.length, 0), { bins, legs, long } = planOf(tours, lines, d), far = legs.reduce((n, l) => n + l.s1 - l.s0, 0);
    assert.equal(bins.length, own, `${name} has ${own} bins`);
    assert.ok(bins.every(({ done }) => done > 0 && done <= long), name);
    assert.ok(long > 3600 && long < 8 * 3600 && far > 5000 && far < 100_000, `${name}: ${(long / 3600).toFixed(1)} hours, ${(far / 1000).toFixed(1)} km`);
    const ends = tours.tours[d].map((code) => { const { line } = lines[code >> 3], way = [line[0], line.at(-1)]; return code & 4 ? way.reverse() : way; });
    ends.slice(1).forEach(([from], i) => assert.ok(Math.hypot(from[0] - ends[i][1][0], from[1] - ends[i][1][1]) < 1, `${name}: a gap after piece ${i}`));
  });
});

test("districts and bins can be told apart, and the theme says that its tours are made up", () => {
  assert.equal(PARTS.length, DISTRICTS.length);
  assert.equal(new Set([...PARTS.map(({ color }) => color), ...KEYS.map((k) => BINS[k].color)]).size, DISTRICTS.length + KEYS.length);
  assert.match(muell.onPhoto().credit, /Simuliert/);
  const about = readFileSync(new URL("./seite/index.html", import.meta.url), "utf8").match(/<template id="about-muell">.*?<\/template>/s)[0];
  for (const says of [/nicht veröffentlicht/, /Verbindlich ist nur der Kalender/, /angenommen/]) assert.match(about, says);
});
