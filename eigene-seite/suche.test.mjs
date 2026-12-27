// node --test eigene-seite/suche.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { isGear, isRide } from "../packages/opencities/src/engine/explore/kit.ts";
import { search } from "./seite/suche.js";

const { orte } = JSON.parse(readFileSync(new URL("./orte.json", import.meta.url), "utf8")), all = orte.map(([name, kind]) => ({ name, kind }));
const first = (text) => search(all, text)[0]?.name;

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

const { geschlossen, hinweise } = JSON.parse(readFileSync(new URL("./korrekturen.json", import.meta.url), "utf8"));

test("places that closed are gone from the search", () => {
  for (const { name } of geschlossen) assert.ok(!all.some((o) => o.name === name), name);
});

test("a place with a notice is found, and says so in the list", () => {
  for (const { name, kind } of hinweise) assert.equal(search(all, name)[0]?.kind, kind, name);
});

test("the page holds nothing that older iPhones refuse to read", () => {
  for (const name of ["suche.js", "karte.js", "ziele.js", "ortung.js"]) assert.doesNotMatch(readFileSync(new URL(`./seite/${name}`, import.meta.url), "utf8"), /\(\?<[=!]/, name);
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
