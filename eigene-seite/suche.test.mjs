// node --test eigene-seite/suche.test.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { isGear, isRide } from "../packages/opencities/src/engine/explore/kit.ts";
import { closed, correct, moved, named, notes, renamed } from "./korrigieren.mjs";
import { LISTS } from "./seite/listen.js";
import { search } from "./seite/suche.js";
import { SIGHTS } from "./seite/ziele.js";

const { orte } = JSON.parse(readFileSync(new URL("./orte.json", import.meta.url), "utf8")), all = orte.map(([name, kind]) => ({ name, kind }));
const first = (text) => search(all, text)[0]?.name;

test("a charging station is found by every name for it", () => {
  const some = [...all, { name: "Ladesäulen", kind: "Thema" }, ...["Rathaus", "Bahnhof, Park and Ride", "IONITY an der A2"].map((n) => ({ name: `Ladesäule ${n}`, kind: "Ladesäule" }))], best = (text) => search(some, text)[0]?.name;
  for (const text of ["Ladesäule", "ladesäulen", "Ladestation", "Ladestationen", "ladest", "Ladepunkt", "Ladepunkte", "Stromtankstelle", "E-Tankstelle"]) assert.equal(best(text), "Ladesäulen", text);
  assert.equal(best("Ladestation Rathaus"), "Ladesäule Rathaus"); assert.equal(best("Ladesäulen Bahnhof"), "Ladesäule Bahnhof, Park and Ride"); assert.equal(best("ionity"), "Ladesäule IONITY an der A2");
  assert.match(best("Stromberg"), /^Stromberg/); assert.equal(best("Rathaus"), search(all, "Rathaus")[0].name);
});

test("a street is found however people write it", () => {
  for (const text of ["Lange Straße", "lange str.", "Lange Strasse", "LANGE STR", "langestraße"]) assert.equal(first(text), "Lange Straße", text);
  assert.equal(first("Bahnhof Straße"), "Bahnhofstraße");
  assert.equal(first("Wiedenbrucker Str"), "Wiedenbrücker Straße");
});

test("well-known places come first", () => {
  assert.equal(first("Rathaus"), "Rathaus Oelde");
  assert.match(first("Bahnhof"), /Bahnhof/);
});

test("a name is found without its dots", () => {
  assert.match(first("Wiedenbrucker"), /^Wiedenbrücker/);
  assert.equal(first("Overbergstr"), "Overbergstraße");
});

test("a letter from another language doesn't fall out of a name", () => {
  assert.equal(search([{ name: "SØR", kind: "Mode" }], "Sör")[0]?.name, "SØR");
  assert.deepEqual(search([{ name: "Rhedaer Straße", kind: "Straße" }, { name: "Robert-Schuman-Ring", kind: "Straße" }], "SØR"), []);
});

const { shops } = JSON.parse(readFileSync(new URL("../places/de/oelde/street.json", import.meta.url), "utf8"));
/** Whether the search has this name at the spot of a shop on the map. */
const has = (name, id) => { const { at } = shops.find((s) => s.id === id); return orte.some((o) => o[0] === name && Math.abs(o[2] - at[0]) < 2e-5 && Math.abs(o[3] - at[1]) < 2e-5); };

test("shops that closed are gone, and others of the same name stay", () => {
  for (const { id, name } of closed) assert.ok(!has(name, id), name);
  for (const name of ["Oldiges", "Gerds Backstube"]) assert.equal(orte.filter((o) => o[0] === name).length, 1, name);
});

test("a new name takes the place of the old one", () => {
  for (const { id, name, now } of renamed) { assert.ok(has(now, id) && !has(name, id), now); assert.equal(correct(shops).find((s) => s.id === id).name, now); }
  for (const { name, now } of moved) assert.ok(first(now) === now && !all.some((o) => o.name === name), now);
});

test("a place with a notice is found, and says so in the list", () => {
  for (const { name, kind } of notes) assert.equal(search(all, name)[0]?.kind, kind, name);
});

test("both churches called St. Vitus are found, also the one that the map has without its name", () => {
  for (const { name, kind } of named) assert.ok(all.some((o) => o.name === name && o.kind === kind), name);
  for (const asked of ["St. Vitus", "Sankt Vitus", "st vitus"]) assert.deepEqual(search(all, asked).map((o) => o.name).sort(), ["St. Vitus", "St.-Vitus-Kirche", "St.-Vitus-Straße"], asked);
});

test("the page holds nothing that older iPhones refuse to read", () => {
  for (const name of [...readdirSync(new URL("./seite/", import.meta.url)).filter((n) => n.endsWith(".js")), ...readdirSync(new URL("./seite/themen/", import.meta.url)).map((n) => `themen/${n}`)]) assert.doesNotMatch(readFileSync(new URL(`./seite/${name}`, import.meta.url), "utf8"), /\(\?<[=!]/, name);
});

test("the search knows what a place is, the nearest first", () => {
  const found = search(all, "Bäckerei", 20), shops = [["Weit", 900], ["Nah", 20], ["Mittel", 300]].map(([name, far]) => ({ name, far, kind: "Bäckerei" }));
  assert.ok(found.length > 8 && found.every((p) => p.kind === "Bäckerei" || /bäckerei/i.test(p.name)));
  assert.deepEqual(search(shops, "Bäcker", 3, (p) => p.far).map((p) => p.name), ["Nah", "Mittel", "Weit"]);
});

test("another word finds a theme, before the streets that begin with it", () => {
  const theme = { name: "Windräder", kind: "Thema", words: ["Strom", "Windkraft"] };
  assert.equal(search([...all, theme], "Strom")[0], theme);
  assert.equal(search([...all, theme], "Wind")[0], theme);
  assert.equal(search([...all, theme], "Stromberg")[0].name, "Stromberg");
});

test("every list has places, and no kind is in two of them", () => {
  const kinds = LISTS.flatMap((l) => l.kinds);
  assert.equal(new Set(kinds).size, kinds.length);
  for (const { name, kinds: own } of LISTS) assert.ok(all.some((p) => own.includes(p.kind)), name);
});

test("sights of one group stand together", () => {
  const groups = SIGHTS.map((s) => s.group).filter((g, i, list) => g !== list[i - 1]);
  assert.equal(new Set(groups).size, groups.length);
});

test("nonsense finds nothing", () => {
  assert.deepEqual(search(all, "xyzxyz"), []);
  assert.deepEqual(search(all, "   "), []);
});

test("the viewer knows every way to get around that the page offers", () => {
  const ways = readFileSync(new URL("./seite/karte.js", import.meta.url), "utf8").match(/^const WAYS = (.+);$/m)[1], names = JSON.parse(ways).map(([way]) => way);
  assert.ok(names.length > 1);
  for (const way of names) assert.ok(way === "walk" || isRide(way) || isGear(way), way);
});
