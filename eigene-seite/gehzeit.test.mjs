// node --test eigene-seite/gehzeit.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { drawnIn } from "../packages/opencities/src/builder/drawn.mjs";
import { lightnessOf } from "./hell.mjs";
import { GOALS, nearOf, sentenceOf, SPANS } from "./seite/gehzeit.js";
import { fieldsOf } from "./seite/gitter.js";

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8")), file = read("./gehzeit.json"), { center } = read("../places/de/oelde/place.json"), { box } = drawnIn(fileURLToPath(new URL("../places/de/oelde", import.meta.url)), read("../places/de/oelde/place.json")), walks = fieldsOf(file, { center, box });
/** The square around a spot. */
const at = ([lat, lon]) => walks.find(({ ring }) => ring[0][0] <= lat && ring[2][0] >= lat && ring[0][1] <= lon && ring[2][1] >= lon);
const { orte } = read("./orte.json");

test("every square says how long each walk takes", () => {
  assert.ok(walks.length > 1700 && walks.length === file.cells.length, `${walks.length} of ${file.cells.length}`);
  assert.equal(new Set(file.cells.map(([i, j]) => `${i},${j}`)).size, file.cells.length);
  for (const { values } of walks) assert.ok(values.length === GOALS.length && values.every((k) => SPANS[k]), values.join());
});

test("next to a shop the walk is short, so the squares lie where they belong", () => {
  for (const [goal, kind] of ["Supermarkt", "Apotheke", "Drogerie"].entries()) {
    // The state doesn't count the village shop in Diestedde.
    const near = orte.filter(([name, k, lat, lon]) => k === kind && name !== "Frischemarkt" && at([lat, lon])).map(([name, , lat, lon]) => [name, at([lat, lon]).values[goal]]);
    assert.ok(near.length, kind);
    for (const [name, span] of near) assert.equal(span, 0, `${kind} ${name}: ${SPANS[span].name}`);
  }
});

test("the shares count everyone in the city", () => {
  assert.equal(file.people.length, GOALS.length);
  // The census found 29,651 people in Oelde. Their parts are rounded.
  for (const counts of file.people) assert.ok(counts.length === SPANS.length && Math.abs(counts.reduce((a, b) => a + b) - 29651) < 5, counts.join());
  assert.equal(nearOf([1, 1, 1, 0, 1]), 50);
  assert.equal(sentenceOf(GOALS[0], file.people[0]), "Etwa 55 von 100 Menschen erreichen einen Supermarkt in 10 Minuten zu Fuß.");
});

test("the colors only get darker the longer the walk", () => {
  const light = SPANS.map(({ color }) => lightnessOf(color));
  light.slice(1).forEach((l, i) => assert.ok(light[i] - l > 0.05, `${SPANS[i].label} and ${SPANS[i + 1].label}: ${(light[i] - l).toFixed(3)}`));
});
