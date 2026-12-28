// node --test eigene-seite/natur.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { dayIn, daysOf, entryOf, stationsAround } from "./naturkalender.mjs";
import { around, DAYS, drawnIn, FIRST, fieldOf, leadOf, signsOf, wordsOf } from "./seite/natur.js";
import { natur } from "./seite/themen/natur.js";
import { dressOn, leavesOn } from "../packages/opencities/src/engine/seasons.ts";

const text = readFileSync(new URL("./naturkalender.json", import.meta.url), "utf8"), file = JSON.parse(text);
/** The two days of an entry, in the words of a card. */
const told = (id) => file.signs[id].slice(0, 2).map((day, y) => `${file.years[y]} ${day === null ? "nicht bekannt" : `am ${wordsOf(day)}`}`).join(", ");

test("a line of the weather service becomes a day, and what it calls wrong is left out", () => {
  const line = (year, date, doubt = 1) => `    100;${year};        10;  113;    5;${date};     ${doubt};  97;eor;`;
  assert.deepEqual(entryOf(line(2026, 20260406)), { station: 100, year: 2026, phase: 5, day: 96 });
  assert.deepEqual(entryOf(line(1976, 19760520)), { station: 100, year: 1976, phase: 5, day: 140 }, "a leap day doesn't move the days after it");
  assert.equal(entryOf(line(2020, 20200229)).day, 59);
  assert.equal(entryOf(line(1994, 19931230)).day, -1, "hazel may bloom before New Year");
  assert.equal(entryOf(line(2026, 20260406, 7)), null);
  assert.equal(entryOf(line(2026, 20260406, 8)), null);
  assert.equal(entryOf("Stations_id; Referenzjahr; Qualitaetsniveau; Objekt_id; Phase_id; Eintrittsdatum; Eintrittsdatum_QB; Jultag; eor;"), null);
  assert.throws(() => entryOf(line(2026, 20261301)), /Not a day/);
});

test("a day is the middle of at least five stations, and a mean needs ten such years", () => {
  const year = (at, ...days) => days.map((day, station) => ({ station, year: at, day })), years = (from, many, ...days) => Array.from({ length: many }, (_, i) => year(from + i, ...days)).flat();
  assert.deepEqual(daysOf([...year(1976, 90, 20, 100, 95, 97), ...year(2026, 90, 91, 92, 93)]), [95, null, null, null], "one station that is out of line changes nothing, and four are too few");
  assert.equal(daysOf(year(2026, 90, 92, 94, 98, 99, 200))[1], 96);
  assert.deepEqual(daysOf([...years(1955, 10, 50, 50, 50, 50, 50), ...years(2011, 9, 20, 20, 20, 20, 20)]), [null, null, 50, null]);
  // A later file corrects what an earlier one says about the same station.
  assert.equal(daysOf([...year(1976, 90, 91, 92, 93, 94), ...year(1976, 99, 98)])[0], 94);
});

test("only stations close by count, and none high up", () => {
  const list = ["Stations_id; Stationsname; geograph.Breite; geograph.Laenge; Stationshoehe; Naturraumgruppe_Code", "  1; Close; 51.9; 8.2;  90; 54;", "  2; At the edge; 52.3; 8.4; 100; 54;", "  3; Too far; 52.5; 8.2; 60; 54;", "  4; On a mountain; 51.7; 8.4; 400; 33;", ""].join("\r\n");
  assert.deepEqual([...stationsAround(list, [51.825, 8.143])], [1, 2]);
});

test("days count the same in both years and read as people say them", () => {
  assert.equal(dayIn(1, 1), 1); assert.equal(dayIn(12, 31), DAYS);
  assert.deepEqual([1, 59, 60, 96, 140, 365].map(wordsOf), ["1. Januar", "28. Februar", "1. März", "6. April", "20. Mai", "31. Dezember"]);
  FIRST.forEach((day, month) => assert.equal(day, dayIn(month + 1, 1)));
});

test("the file says what the page promises, and nothing that leads to whoever watches", () => {
  // The page writes these years and spans into its text by hand.
  assert.deepEqual([file.license, file.years, file.spans, file.reach], ["CC-BY-4.0", [1976, 2026], [[1955, 1990], [2011, 2026]], 60]);
  assert.ok(file.stations.length === 2 && file.stations.every((many) => many >= 20));
  const [then, now] = file.signs["rape.bloom"], [, , old, late] = file.signs["hazel.bloom"];
  assert.ok(then - now > 14 && now < 115 && then > 115, "on the day it opens, rape blooms in one year only");
  assert.ok(old - late > 14);
  assert.deepEqual(Object.keys(file), ["source", "license", "read", "reach", "highest", "few", "stations", "years", "spans", "signs"]);
  assert.doesNotMatch(text, /°|Stromberg|\d\d\.\d{2,}|Stations?_id|höhe/i, "no number or name of a station and no spot");
  for (const [id, days] of Object.entries(file.signs)) assert.ok(days.length === 4 && days.every((d) => d === null || (Number.isInteger(d) && d > -40 && d <= DAYS)), id);
});

test("every sign has a name, and a day that too few wrote down is never named", () => {
  for (const y of [0, 1]) {
    const list = signsOf(file, y);
    assert.ok(list.length > 35);
    assert.equal(new Set(list.map((s) => s.name)).size, list.length);
    list.forEach((s, i) => { assert.equal(s.day, file.signs[s.id][y]); assert.equal(s.other, file.signs[s.id][1 - y]); assert.ok(s.day >= 1 && (!i || s.day >= list[i - 1].day)); });
  }
  const list = signsOf(file, 1), { before, next } = around(list, file.signs["rape.bloom"][1], 3);
  assert.equal(before[0].day, file.signs["rape.bloom"][1]);
  assert.ok(next[0].day > before[0].day && before[0].day >= before[2].day);
  assert.deepEqual([around(list, 1, 3).before.length, around(list, DAYS, 3).next.length], [0, 0]);
});

test("the lead of a year counts what grows by itself, and only where enough was watched", () => {
  const signs = Object.fromEntries(Object.keys(file.signs).map((id) => [id, [null, null, null, null]])), of = (more) => leadOf({ signs: { ...signs, ...more } }, 100);
  const four = { "birch.leaf": [110, 100], "lilac.bloom": [112, 100], "forsythia.bloom": [90, 82], "sloe.bloom": [100, 90] };
  assert.equal(of(four), 10);
  assert.equal(of({ ...four, "oats.sown": [100, 10], "elder.fruit": [250, 200] }), 10, "neither sowing nor something far away counts");
  assert.equal(of({ ...four, "sloe.bloom": [100, null] }), null);
  assert.ok(leadOf(file, 115) > 10);
});

test("the map gets a day for everything it draws, in both years", () => {
  for (const y of [0, 1]) {
    const { trees, crops } = drawnIn(file, y), drawn = leavesOn({ day: 200, trees }).trees;
    for (const [name, { leaf, color, fall }] of Object.entries(drawn)) assert.ok(leaf > 60 && leaf < 145 && color > 230 && color < 320 && fall > color && fall < 340, `${name} in ${file.years[y]}: ${[leaf, color, fall]}`);
    for (const [name, stages] of Object.entries(crops)) for (const [stage, at] of Object.entries(stages)) assert.ok(at === undefined || (at >= 1 && at <= DAYS), `${name}.${stage}`);
    assert.deepEqual(Object.keys(drawn).sort(), Object.keys(trees).sort(), "the page and the map call the trees the same");
  }
  // On the twentieth of April rape is yellow in 2026 and still green in 1976, and on the sixteenth of May it is the other way around.
  const rape = (y, day) => dressOn({ day, ...drawnIn(file, y) }).rape, yellow = "#e2cb2a";
  assert.equal(rape(1, 110)[0], yellow); assert.notEqual(rape(0, 110)[0], yellow);
  assert.equal(rape(0, 136)[0], yellow); assert.notEqual(rape(1, 136)[0], yellow);
});

test("the usual dates of trees in the viewer are close to the means of the last years here", () => {
  const usual = leavesOn({ day: 1 }).trees;
  for (const tree of ["beech", "birch", "oak", "larch"]) for (const what of ["leaf", "color", "fall"]) assert.ok(Math.abs(usual[tree][what] - file.signs[`${tree}.${what}`][3]) < 5, `${tree}.${what}`);
});

test("the card of a field names what was watched, with gaps where there are some", () => {
  const { name, moments } = fieldOf(file, "rape");
  assert.equal(name, "Winterraps");
  assert.deepEqual(moments.map(([label]) => label), ["Blüte", "Reife", "Ernte", "Aussaat"]);
  assert.deepEqual(moments[0][1], file.signs["rape.bloom"].slice(0, 2));
  assert.equal(moments[1][1][0], null);
  assert.equal(fieldOf(file, "asparagus"), null);
  for (const kind of ["wheat", "barley", "rye", "oats", "maize", "beet", "meadow", "ley", "orchard"]) assert.ok(fieldOf(file, kind).moments.length, kind);
});

test("the theme opens in April, follows the slider and the years, and takes everything back", async () => {
  const asked = [], city = { calendar: async (next) => { asked.push(next); } };
  let drawn = 0;
  const panel = () => natur.panel(city, { refresh: () => drawn++ });
  assert.equal(natur.now(), null);
  assert.match(panel().text, /geladen/);
  await natur.on(city);
  assert.deepEqual([asked.length, asked[0].day, natur.now()], [1, 115, "25. April 2026"]);
  const { slider, text, items } = panel(), choices = slider.sides;
  assert.deepEqual([slider.at, slider.steps.length, slider.steps[slider.at].name], [114, DAYS, "25. April"]);
  assert.match(text, /^Um diese Zeit war die Natur 2026 etwa \d+ Tage früher dran als 1976\.$/);
  for (const { at, name } of slider.marks) assert.equal(slider.steps[at].name, `1. ${name}`);
  // 1976, and the same day of the year.
  assert.deepEqual(choices.map((c) => [c.name, c.pressed]), [["1976", false], ["2026", true]]);
  choices[0].press();
  assert.deepEqual([natur.now(), asked.at(-1).crops.rape.bloom, drawn], ["25. April 1976", file.signs["rape.bloom"][0], 1]);
  assert.deepEqual(panel().slider.sides.map((c) => c.pressed), [true, false]);
  // Today's houses stand on a photo, so its words name only what follows the calendar.
  assert.deepEqual(natur.onPhoto(), { theme: "Bäume und Felder wie am 25. April 1976", credit: "Termine: Deutscher Wetterdienst, bearbeitet" });
  // Whoever chooses a sign gets to its day.
  const next = items.findIndex((s) => s.head === "Als Nächstes"), later = panel().items.slice(panel().items.findIndex((s) => s.head === "Als Nächstes") + 1);
  assert.ok(next > 0 && later.length === 3 && later.every((s) => /^\d+\. \S+, 2026 (am |nicht bekannt)/.test(s.line)));
  later[0].press();
  assert.ok(later[0].line.startsWith(natur.now().replace(" 1976", ",")));
  // Every day has something to say, in both years.
  for (const year of [0, 1]) { panel().slider.sides[year].press(); for (let i = 0; i < DAYS; i += 5) { panel().slider.change(i); const p = panel(); assert.ok(p.text && p.items.length > 1 && p.items.length <= 8, natur.now()); } }
  natur.off(city);
  assert.equal(asked.at(-1), null);
});

test("a field that someone taps waits for the file", async () => {
  const field = { crop: "Steinobst", kind: "orchard", area: 1 }, found = await natur.find(field);
  assert.equal(found, field);
  assert.deepEqual(natur.card(found).rows.slice(1), [["Blüte", told("cherry.bloom")], ["Ende der Blüte", told("cherry.over")]]);
});

test("someone who leaves before the file is there gets no calendar", async () => {
  const asked = [], city = { calendar: async (next) => { asked.push(next); } }, on = natur.on(city);
  natur.off(city);
  await on;
  assert.deepEqual(asked, [null]);
});

test("a field's card names both years, and says so when the calendar has none for its crop", () => {
  const rape = natur.card({ crop: "Winterraps", kind: "rape", area: 3.2 });
  assert.deepEqual(rape.rows.slice(0, 3), [["Größe", "3,2 Hektar"], ["Blüte", told("rape.bloom")], ["Reife", told("rape.ripe")]]);
  assert.match(rape.foot, /^Die Termine gelten für Winterraps im Umkreis von 60 Kilometern, nicht für dieses Feld/);
  assert.match(natur.card({ crop: "Spargel", kind: "asparagus", area: 1 }).foot, /enthält der Kalender keine Termine/);
});
