// node --test eigene-seite/fahrten.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { A2, BAHNHOF, board, busNow, ridesOf } from "./seite/fahrten.js";
import { PROGRAM } from "./seite/programm.js";

const place = new URL("../places/de/oelde/", import.meta.url), read = (name) => JSON.parse(readFileSync(new URL(name, place), "utf8")), rails = read("rails.json"), buses = read("buses.json");
const none = { trains: [], buses: [], cars: [] };
/** A map that leaves everything at once. */
const city = (own) => ({ rides: () => ({ ...none, ...own }), buses: () => ({ buses: [{ key: "7:3600", line: "R75", to: "Ennigerloh, Markt" }] }), board: async (...given) => given });

test("each train of the timetable has a line and a place that people can read", () => {
  const all = ridesOf(city({ trains: rails.trips.map(([route, name, start]) => ({ trip: `${route}:${start}`, name, at: start })) }));
  assert.equal(all.length, rails.trips.length);
  for (const { name, short, line, kind } of all) { assert.match(name, /^(RE|RB) \d+ nach [A-ZÄÖÜ][^_]+$/); assert.ok(!/\S\(|\)\S/.test(name), name); assert.match(short, /^(RE|RB) \d+$/); assert.match(line, /^Abfahrt \d\d:\d\d Uhr$/); assert.equal(kind, "train"); }
  assert.equal(new Set(all.map((r) => JSON.stringify(r.what))).size, all.length);
});
test("each bus says where it goes, and the one that comes back that it drives a round", () => {
  const names = buses.routes.map((r) => ridesOf(city({ buses: [{ trip: "0:0", line: buses.lines[r.line].ref, to: r.to, at: 0, color: "#fff" }] }))[0].name);
  assert.ok(names.includes("471, eine Runde durch Oelde") && !names.some((n) => /nach Oelde, Bahnhof$|HC-|undefined/.test(n)), names.join("\n"));
});
test("the bar says how long a train or a bus still stands, as the map does it", () => {
  const early = (file) => Number(/EARLY = (\d+)/.exec(readFileSync(new URL(`../packages/opencities/src/engine/${file}.ts`, import.meta.url), "utf8"))[1]);
  const [train, bus, car] = ridesOf(city({ trains: [{ trip: "0:60", name: "RE 6 Minden(Westf)", at: 60 }], buses: [{ trip: "0:0", line: "1", to: "Lette", at: 0, color: "#fff" }], cars: [{ route: 42, heading: 68 }] }));
  assert.deepEqual([train.waits, bus.waits, car.waits], [early("rails"), early("buses"), undefined]);
  assert.equal(busNow(city({}), "7:3600").waits, 0);
});
test("times are those of a clock, also after midnight", () => {
  const at = (s) => ridesOf(city({ buses: [{ trip: "0:0", line: "1", to: "Lette", at: s, color: "#fff" }] }))[0].line;
  assert.equal(at(5 * 3600 + 24 * 60), "Abfahrt 05:24 Uhr");
  assert.equal(at(24 * 3600 + 300), "Abfahrt 00:05 Uhr");
});
test("the list stays short, and a car knows the next large town of its direction", () => {
  const all = ridesOf(city({ buses: Array.from({ length: 11 }, (_, i) => ({ trip: `${i}:0`, line: String(i), to: "Lette", at: i, color: "#fff" })), cars: [{ route: 42, heading: 68 }, { route: 44, heading: 248 }] }));
  assert.equal(all.filter((r) => r.kind === "bus").length, 6);
  assert.deepEqual(all.filter((r) => r.kind === "car").map((r) => [r.name, r.what]), [["A2 Richtung Hannover", { car: 42 }], ["A2 Richtung Dortmund", { car: 44 }]]);
});
test("whoever gets in waits at the station or somewhat before the town, and a bus that is out takes them where it is", async () => {
  const map = city({ trains: [{ trip: "0:60", name: "RE 6 Minden(Westf)", at: 60 }], cars: [{ route: 42, heading: 68 }] }), [train, car] = ridesOf(map);
  assert.deepEqual((await board(map, train)).slice(0, 2), [{ train: "0:60" }, BAHNHOF]);
  assert.deepEqual((await board(map, car)).slice(0, 2), [{ car: 42 }, A2]);
  const now = busNow(map, "7:3600");
  assert.equal(now.name, "R75 nach Ennigerloh, Markt");
  assert.deepEqual((await board(map, now)).slice(0, 2), [{ bus: "7:3600" }, undefined]);
  assert.equal(busNow(map, "1:1"), null);
});
test("a ride in the TV mode is one that the list has, looks to the front after a while and lasts long enough", () => {
  const rides = PROGRAM.filter((s) => s.ride);
  assert.deepEqual(rides.map((s) => s.ride), ["train", "car"]);
  for (const { theme, front, long } of rides) assert.ok(theme === "mit" && front > 0.2 && front < 0.8 && long >= 30);
});
