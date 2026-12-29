// node --test eigene-seite/pendler.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { inside } from "../packages/opencities/src/builder/geo.mjs";
import { cornersOf } from "./seite/gitter.js";
import { lineOf, shownOf, spotsIn, streamsOf, TIMES, viewTo, wordsOf } from "./seite/pendler.js";
import { toward } from "./live/erde.js";
import { minutesAt, sunAt } from "./seite/licht.js";

const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")), file = json("./pendler.json"), { center } = json("../places/de/oelde/place.json"), place = (name) => file.places.find((p) => p.name === name), said = (name) => wordsOf(file, place(name), center);
const sum = (way) => file.places.reduce((all, p) => all + p[way], 0);

test("the numbers are those of the atlas, and no more people have a place than there are", () => {
  assert.deepEqual([file.year, file.out, file.in, file.stay, file.people], [2024, 10126, 10050, 7708, 30082]);
  assert.deepEqual([place("Beckum").in, place("Beckum").out, place("Rheda-Wiedenbrück").out], [1433, 1135, 1594]);
  assert.ok(sum("out") < file.out && sum("in") < file.in);
  assert.equal(shownOf(file), sum("out") + sum("in"));
  const all = file.places.map((p) => p.in + p.out);
  assert.deepEqual(all, [...all].sort((a, b) => b - a), "the busiest first");
  // What the page says about all of them.
  assert.ok(Math.abs(file.out / file.people - 1 / 3) < 0.02 && Math.abs(file.out - file.in) < 100);
});

test("everybody whose place is known has one light, which starts or ends in Oelde", () => {
  const streams = streamsOf(file), rings = json("../places/de/oelde/border.json").rings;
  assert.equal(streams.reduce((all, s) => all + s.flows.reduce((n, f) => n + f.spots.length, 0), 0), shownOf(file));
  for (const s of streams) for (const f of s.flows) assert.equal(f.spots.length, place(s.id)[f.into ? "in" : "out"], s.id);
  const outside = streams.flatMap((s) => s.flows.flatMap((f) => f.spots)).filter((at) => !rings.some((ring) => inside(at, ring)));
  assert.ok(outside.length < 150, `${outside.length} lights, only from squares that the border cuts`);
  assert.deepEqual(streamsOf(file), streams, "and the same ones each time");
});

test("lights spread over the squares by their numbers, and none starts where only few people live", () => {
  const corner = (i, j) => [i, j], spots = spotsIn([[0, 0, 10], [5, 5, 30], [9, 9, 60]], corner, 50, 3), count = (i) => spots.filter(([a]) => Math.floor(a) === i).length;
  assert.equal(spots.length, 50);
  for (const [i, n] of [[0, 5], [5, 15], [9, 30]]) assert.ok(Math.abs(count(i) - n) <= 1, `${i}: ${count(i)}`);
  assert.ok(file.homes.every(([, , people]) => people > json("./einwohner.json").few));
});

test("lights that come for work land where the halls are", () => {
  const corner = cornersOf(file.grid), at = (list, [lat, lon], far) => list.filter(([i, j]) => { const [a, b] = corner(i + 0.5, j + 0.5); return Math.hypot((a - lat) * 111320, (b - lon) * 68800) < far; }).reduce((n, [, , v]) => n + v, 0), all = file.work.reduce((n, [, , v]) => n + v, 0);
  // Along the railway in the east of the town, and in the business park by the motorway.
  assert.ok(at(file.work, center, 3000) > all * 0.6);
});

test("the card says both numbers, and for a missing one how many it can be at most", () => {
  const { note, bars, foot } = said("Beckum");
  assert.equal(note, "Rund 10 km südwestlich von Oelde, Luftlinie. So viele pendeln zur Arbeit:");
  assert.deepEqual(bars.map((b) => b.value), [1433, 1135]);
  assert.match(foot, /kommen 14 aus Beckum\. .* arbeiten 11 hier\./);
  assert.match(said("Hamm").foot, /aus Oelde hierher fahren.*höchstens 270\./);
  assert.match(said("Münster").foot, /von hier nach Oelde kommen.*höchstens 289\./);
  assert.equal(said("Münster").bars.length, 1);
  assert.match(said("Sendenhorst").foot, /kommt einer aus Sendenhorst\. .* arbeitet weniger als einer hier\./);
  assert.doesNotMatch(file.places.map((p) => JSON.stringify(wordsOf(file, p, center))).join(), /null|NaN|undefined| 0 /);
  assert.equal(lineOf(place("Hamm")), "289 nach Oelde");
  assert.equal(lineOf(place("Beckum")), "1.433 nach Oelde, 1.135 aus Oelde");
});

test("at both times of the day it is dusk over Oelde", () => {
  assert.deepEqual(TIMES.map(({ when }) => minutesAt(when)), [7 * 60, 17 * 60]);
  for (const { when, name } of TIMES) { const { up } = sunAt(center, when); assert.ok(up < -1 && up > -7, `${name}: ${up}`); }
});

test("the view of a place looks toward it, and shows the way there", () => {
  for (const { name, at } of file.places) for (const upright of [false, true]) {
    const { facing, distance, at: middle } = viewTo(center, at, upright), off = Math.abs(((facing - toward(center, at) + 540) % 360) - 180);
    assert.ok(off < 41, name); assert.ok(distance > 10_000 && distance <= 32_000, `${name}: ${distance}`);
    assert.ok(Math.abs(toward(center, middle) - toward(center, at)) < 1, name);
  }
});
