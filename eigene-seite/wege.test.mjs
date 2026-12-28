// node --test eigene-seite/wege.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { drawnIn } from "../packages/opencities/src/builder/drawn.mjs";
import { lightnessOf } from "./hell.mjs";
import { fieldsOf } from "./seite/gitter.js";
import { GOALS, nearOf, placeOf, sentenceOf, SPANS, WAYS } from "./seite/wege.js";

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8")), file = read("./wege.json"), { center } = read("../places/de/oelde/place.json"), { box } = drawnIn(fileURLToPath(new URL("../places/de/oelde", import.meta.url)), read("../places/de/oelde/place.json")), squares = fieldsOf(file, { center, box });
/** The square around a spot. */
const at = ([lat, lon]) => squares.find(({ ring }) => ring[0][0] <= lat && ring[2][0] >= lat && ring[0][1] <= lon && ring[2][1] >= lon);
const { orte } = read("./orte.json"), goalOf = (name) => GOALS.findIndex((g) => g.name === name), wayOf = (name) => WAYS.findIndex((w) => w.name === name);
const counted = GOALS.flatMap(({ ways }, goal) => WAYS.slice(0, ways).map((_, way) => placeOf(goal, way)));

test("every square says how long each way takes, without a gap in the lists", () => {
  assert.deepEqual(counted, counted.map((_, i) => i));
  assert.ok(squares.length > 1700 && squares.length === file.cells.length, `${squares.length} of ${file.cells.length}`);
  assert.equal(new Set(file.cells.map(([i, j]) => `${i},${j}`)).size, file.cells.length);
  for (const { values } of squares) assert.ok(values.length === counted.length && values.every((k) => SPANS[k]), values.join());
});

test("next to a shop or a practice the walk is short, so the squares lie where they belong", () => {
  // The state doesn't count the village shop in Diestedde. Most of the doctors on the map are specialists, whom it doesn't count either.
  for (const [goal, those] of [["Supermarkt", ([name, kind]) => kind === "Supermarkt" && name !== "Frischemarkt"], ["Apotheke", ([, kind]) => kind === "Apotheke"], ["Drogerie", ([, kind]) => kind === "Drogerie"], ["Hausarzt", ([name]) => /^Hausarzt/.test(name)]]) {
    const near = orte.filter((o) => those(o) && at(o.slice(2, 4))).map(([name, , lat, lon]) => [name, at([lat, lon]).values[placeOf(goalOf(goal), wayOf("Fuß"))]]);
    assert.ok(near.length, goal);
    for (const [name, span] of near) assert.ok(span <= 1, `${goal} ${name}: ${SPANS[span].name}`);
  }
});

test("nobody is faster on foot than by bike, or by bike than by car", () => {
  for (const [slow, fast] of [["Fuß", "Rad"], ["Rad", "Auto"], ["Bus", "Auto"]]) for (const [goal, { name, ways }] of GOALS.entries()) {
    if (Math.max(wayOf(slow), wayOf(fast)) >= ways) continue;
    const wrong = squares.filter(({ values }) => values[placeOf(goal, wayOf(fast))] > values[placeOf(goal, wayOf(slow))]).length;
    // The state rounds the edges of its areas, so a few squares may say otherwise.
    assert.ok(wrong <= 5, `${name}: ${wrong} squares where ${slow} is faster than ${fast}`);
  }
});

test("the shares count everyone in the city", () => {
  assert.equal(file.people.length, counted.length);
  // The census found 29,651 people in Oelde. Their parts are rounded.
  for (const counts of file.people) assert.ok(counts.length === SPANS.length && Math.abs(counts.reduce((a, b) => a + b) - 29651) < 5, counts.join());
  assert.equal(nearOf([1, 0, 1, 1, 0, 1]), 50);
  const say = (goal, way) => sentenceOf(GOALS[goalOf(goal)], WAYS[wayOf(way)], file.people[placeOf(goalOf(goal), wayOf(way))]);
  assert.equal(say("Supermarkt", "Fuß"), "Etwa 55 von 100 Menschen erreichen einen Supermarkt in 10 Minuten zu Fuß.");
  assert.equal(say("Hausarzt", "Bus"), "Etwa 58 von 100 Menschen erreichen eine Hausarztpraxis in 10 Minuten mit Bus oder Bahn.");
  assert.equal(say("Haltestelle", "Rad"), "Fast alle erreichen eine Haltestelle in 10 Minuten mit dem Rad.");
  assert.equal(say("Drogerie", "Auto"), "Alle erreichen eine Drogerie in 10 Minuten mit dem Auto.");
});

test("the colors only get darker the longer it takes", () => {
  const light = SPANS.map(({ color }) => lightnessOf(color));
  light.slice(1).forEach((l, i) => assert.ok(light[i] - l > 0.05, `${SPANS[i].label} and ${SPANS[i + 1].label}: ${(light[i] - l).toFixed(3)}`));
});
