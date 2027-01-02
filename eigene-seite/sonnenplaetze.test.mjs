// node --test eigene-seite/sonnenplaetze.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { momentOf } from "./seite/licht.js";
import { onDay } from "./seite/sonnenbahn.js";
import { BANDS, countOf, HIGHEST, KINDS, leavesOn, LIGHTS, lightOf, LOW, nextOf, partOf, PARTS, shareOf, spotsOf, sunnyOn, sunsOf, timesOf, WAYS } from "./seite/sonnenplaetze.js";
import { closed, renamed } from "./korrigieren.mjs";
import { rightOf } from "./sonnenplaetze.mjs";

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8")), file = read("./sonnenplaetze.json"), { center } = read("../places/de/oelde/place.json"), spots = spotsOf(file), now = Date.UTC(2026, 5, 1, 12);
const sunsIn = (month) => sunsOf(center, momentOf(0, onDay([month, 21], 720, now)));
/** A spot with one point, that `hides` in each direction. */
const spotWith = (hides) => ({ sky: Uint8Array.from(Array.from({ length: WAYS }, (_, i) => hides((i * 360) / WAYS)).flat()) });

test("the file holds every kind of spot, each with all its points", () => {
  for (const kind of Object.keys(KINDS)) assert.ok(spots.some((s) => s.kind === kind), kind);
  assert.equal(new Set(spots.map((s) => s.id)).size, spots.length);
  for (const s of spots) {
    const points = s.sky.length / WAYS / PARTS;
    assert.ok(Number.isInteger(points) && points >= 1 && points <= 12, s.name);
    assert.ok(s.sky.every((n) => n < HIGHEST) && s.ring.length > 3 && s.across < 400, s.name);
  }
});

test("places to eat that closed or have another name are right here too", () => {
  for (const { sky: _, ...s } of file.spots) assert.deepEqual(rightOf(s), s, `Run node eigene-seite/sonnenplaetze.mjs, because korrekturen.json says something else about ${s.name}`);
  const shop = (id, name) => ({ id: `t${id.slice(1)}`, name, kind: "tische" });
  assert.equal(rightOf(shop(closed[0].id, closed[0].name)), null);
  assert.equal(rightOf(shop(renamed[0].id, renamed[0].name)).name, renamed[0].now);
  const ends = { spots: [{ ...file.spots[0], until: "2026-12-30" }] };
  assert.deepEqual(["2026-12-30", "2026-12-31"].map((day) => spotsOf(ends, day).length), [1, 0]);
});

test("a wall hides the sun up to its height, and a tree only where its leaves are and while it has them", () => {
  const leaves = Array(PARTS - 1).fill(0); leaves[Math.floor((30 * BANDS) / HIGHEST / 6)] = 63;
  const spot = spotWith((way) => (way < 180 ? [40, ...leaves.map(() => 0)] : [0, ...leaves]));
  assert.deepEqual([39, 41].map((up) => shareOf(spot, { up, toward: 90 }, true)), [0, 1]);
  assert.deepEqual([10, 30, 50].map((up) => shareOf(spot, { up, toward: 250 }, true)), [1, 0, 1]);
  assert.equal(shareOf(spot, { up: 30, toward: 250 }, false), 1);
  assert.equal(shareOf(spotWith(() => Array(PARTS).fill(0)), { up: LOW - 0.1, toward: 180 }, false), 0);
  assert.equal(shareOf(spotWith(() => Array(PARTS).fill(0)), { up: 20, toward: 359.9 }, false), 1, "the last direction is the first again");
});

test("without houses the sun shines nearly all day, and longer in June than in December", () => {
  const open = spotWith(() => Array(PARTS).fill(0)), [june, december] = [6, 12].map((m) => sunnyOn(open, sunsIn(m), true));
  assert.ok(june.spans.length === 1 && june.minutes > 15 * 60 && june.minutes < 16.5 * 60, `${june.minutes}`);
  assert.ok(december.spans.length === 1 && december.minutes > 6 * 60 && december.minutes < 7.5 * 60, `${december.minutes}`);
  for (const s of spots) assert.ok(sunnyOn(s, sunsIn(6), true).minutes <= june.minutes, s.name);
});

test("the market square has sun around noon in June, and the one of Stromberg until the evening", () => {
  const until = (id) => nextOf(sunnyOn(spots.find((s) => s.id === id), sunsIn(6), true), 15 * 60);
  for (const id of ["marktplatz", "markt-stromberg"]) assert.ok(until(id).lit, id);
  assert.ok(until("markt-stromberg").at > 18 * 60);
});

test("trees have leaves from spring to autumn", () => {
  const oak = { leaf: 107, fall: 321 };
  assert.deepEqual([20, 106, 107, 200, 321, 330].map((day) => leavesOn(day, oak)), [false, false, true, true, true, false]);
});

test("the words say what holds", () => {
  const day = { spans: [[600, 615], [660, 720], [900, 960]], minutes: 135 };
  assert.equal(timesOf(day), "11:00 bis 12:00 Uhr, 15:00 bis 16:00 Uhr");
  assert.equal(timesOf({ spans: [[600, 615]] }), "10:00 bis 10:15 Uhr");
  assert.equal(timesOf({ spans: [] }), "keine");
  assert.deepEqual([660, 720, 960].map((m) => nextOf(day, m)?.line), ["Sonne bis 12:00 Uhr", "Sonne ab 15:00 Uhr", undefined]);
  assert.equal(countOf("platz", 1, 7, "Heute um 12:00 Uhr"), "Heute um 12:00 Uhr liegt 1 von 7 Plätzen in der Sonne.");
  assert.equal(countOf("tische", 0, 8, "Heute um 12:00 Uhr"), "Heute um 12:00 Uhr liegt keines der Lokale mit Tischen draußen in der Sonne.");
  assert.deepEqual([0, 0.05, 0.5, 1].map(partOf), ["Liegt im Schatten", "Ein kleiner Teil liegt in der Sonne", "Etwa die Hälfte liegt in der Sonne", "Alles liegt in der Sonne"]);
  assert.deepEqual([0, 0.25, 0.5].map((share) => lightOf(share).id), ["schatten", "teils", "sonne"]);
  assert.equal(new Set(LIGHTS.map((l) => l.color)).size, LIGHTS.length);
});
