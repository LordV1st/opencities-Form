// node --test eigene-seite/pendler.test.mjs
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { metersFrom } from "../packages/opencities/src/builder/geo.mjs";
import { waysOn } from "../packages/opencities/src/engine/fastest.ts";
import { cornersOf } from "./seite/gitter.js";
import { endsIn, lineOf, shownOf, streamsOf, TIMES, viewTo, wordsOf } from "./seite/pendler.js";
import { toward } from "./live/erde.js";
import { minutesAt, sunAt } from "./seite/licht.js";

const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")), file = json("./pendler.json"), net = json("./pendlerwege.json"), { roads, list: streams } = streamsOf(file, net), { center } = json("../places/de/oelde/place.json"), place = (name) => file.places.find((p) => p.name === name), said = (name) => wordsOf(file, place(name), center);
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
  assert.equal(streams.reduce((all, s) => all + s.flows.reduce((n, f) => n + f.ends.length, 0), 0), shownOf(file));
  for (const s of streams) for (const f of s.flows) { assert.equal(f.ends.length, place(s.id)[f.into ? "in" : "out"], s.id); const all = new Set(f.into ? net.work : net.homes); assert.ok(f.ends.every((end) => all.has(end)), s.id); }
  assert.deepEqual(streams[1].flows.map((f) => f.note), ["1.433", "1.135"]);
  assert.equal(streams.find((s) => s.id === "Hamm").flows.length, 1, "no number for those the atlas doesn't name");
  assert.deepEqual(streamsOf(file, net).list, streams, "and the same ones each time");
});

test("lights spread over the squares by their numbers, and none starts where only few people live", () => {
  const ends = endsIn([[0, 0, 10], [5, 5, 30], [9, 9, 60]], [7, 8, 7], 50, 3), count = (end) => ends.filter((e) => e === end).length;
  assert.equal(ends.length, 50);
  assert.ok(Math.abs(count(8) - 15) <= 1 && Math.abs(count(7) - 35) <= 1, "two squares may share a junction");
  assert.ok(file.homes.every(([, , people]) => people > json("./einwohner.json").few));
});

test("the roads fit the squares and the places, and everybody gets there and back", () => {
  assert.equal(net.squares, createHash("sha256").update(JSON.stringify([file.homes, file.work, file.places.map((p) => p.at)])).digest("hex").slice(0, 8), "run pendlerwege.mjs again");
  assert.deepEqual([net.places.length, net.homes.length, net.work.length], [file.places.length, file.homes.length, file.work.length]);
  const away = metersFrom(center), corner = cornersOf(file.grid), waysFrom = waysOn(net.spots, roads), at = [], far = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
  for (const { from, to, line, time } of roads) {
    for (const [end, spot] of [[from, line[0]], [to, line.at(-1)]]) { at[end] ??= away(spot); assert.ok(far(at[end], away(spot)) < 2, `junction ${end} is one spot`); }
    const long = line.slice(1).reduce((n, p, i) => n + far(away(p), away(line[i])), 0);
    assert.ok(long / time < 125 / 3.6 + 1, `${Math.round((long / time) * 3.6)} km/h`);
  }
  const off = [[file.homes, net.homes], [file.work, net.work]].flatMap(([squares, ends]) => squares.map(([i, j], k) => far(away(corner(i + 0.5, j + 0.5)), at[ends[k]]))).sort((a, b) => a - b);
  assert.ok(off[off.length >> 1] < 60 && off.at(-1) < 900, `${off[off.length >> 1]} and ${off.at(-1)} m from the middle of a square`);
  file.places.forEach((p, i) => {
    assert.ok(far(at[net.places[i]], away(p.at)) < 1200, `${p.name}: ${far(at[net.places[i]], away(p.at))}`);
    for (const home of [false, true]) {
      const { time } = waysFrom(net.places[i], home), minutes = [...net.homes, ...net.work].map((n) => time[n] / 60);
      assert.ok(Math.min(...minutes) > p.km * 0.3 && Math.max(...minutes) < 12 + p.km * 1.4, `${p.name}: ${Math.min(...minutes)} to ${Math.max(...minutes)} minutes`);
    }
  });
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
