// node --test eigene-seite/suche.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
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

test("nonsense finds nothing", () => {
  assert.deepEqual(search(all, "xyzxyz"), []);
  assert.deepEqual(search(all, "   "), []);
});
