import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { layOut, levels } from "../src/builder/roads.mjs";
import { clipLine } from "../src/builder/shapes.mjs";
import { signalsNear } from "../src/engine/explore/posts.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { copyTraffic, drivesLeft, joined, lanesOf, lightAt, moveCars, ROUND, stopsOf } from "../src/engine/traffic.ts";

const car = (at, speed, total = 400) => ({ points: [], lengths: [total], total, at, speed, now: Math.abs(speed), route: 0 });
test("pieces of a street become one, and side streets stay apart", () => {
  const all = joined([[9, 0, 0, 10, 0], [9, 20, 0, 10, 0], [9, 10, 0, 10, 30], [6, 20, 0, 30, 0]]);
  assert.equal(all.length, 3);
  assert.deepEqual([...all[0].slice(1)].filter((_, i) => i % 2 === 0).sort((a, b) => a - b), [0, 10, 20]);
});
test("no street is lost or used twice", () => {
  const roads = JSON.parse(readFileSync(new URL("../../../places/gb/london/scene.json", import.meta.url))).roads.filter((r) => r[0] >= 9), long = (list) => list.reduce((sum, [, ...l]) => { for (let i = 2; i < l.length; i += 2) sum += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return sum; }, 0), all = joined(roads);
  assert.ok(Math.abs(long(all) - long(roads)) < 1); assert.ok(all.length < roads.length * 0.7, `${all.length} of ${roads.length}`);
});
test("one-way pieces join only in the direction of traffic", () => {
  // Written out of order, and the last one comes the other way.
  const all = joined([[9, 10, 0, 20, 0], [9, 0, 0, 10, 0], [9, 20, 0, 30, 0], [9, 40, 0, 30, 0]], true);
  assert.deepEqual(all, [[9, 0, 0, 10, 0, 20, 0, 30, 0], [9, 40, 0, 30, 0]]);
  // The four sides of a square are one round, starting anywhere, and the street that leaves it stays apart.
  const square = joined([[9, 0, 0, 0, 40], [9, 40, 40, 40, 0], [9, 0, 40, 40, 40], [9, 40, 0, 0, 0], [9, 40, 0, 90, 90]], true).map(([, ...l]) => l);
  assert.deepEqual(square.map((l) => l.length), [10, 4]);
  assert.deepEqual(square[0].slice(0, 2), square[0].slice(-2));
  // Both ways, a corner still ends a street.
  assert.equal(joined([[9, 0, 0, 0, 40], [9, 0, 40, 40, 40]]).length, 2);
});
test("the map's one-way tags decide which way a road's line runs", () => {
  const way = (id, y, tags) => ({ tags: { highway: "primary", ...tags }, nodes: [`${id}a`, `${id}b`], geometry: [{ lat: y, lon: 0 }, { lat: y, lon: 100 }] });
  const ways = [way(1, 0, {}), way(2, 100, { oneway: "yes" }), way(3, 200, { oneway: "-1" }), way(4, 300, { junction: "roundabout" }), way(5, 400, { highway: "motorway" }), way(6, 500, { highway: "motorway", oneway: "no" }), way(7, 600, { oneway: "reversible" }), way(8, 700, { highway: "residential", oneway: "yes" }), way(9, 800, { bridge: "yes", oneway: "-1", lanes: "3" })];
  const { roads, decks, oneWay } = layOut(levels(ways, { to: (q) => [q.lon, q.lat], wet: () => true }), { wet: () => true, h: 4200, clip: clipLine, simplify: (l) => l });
  const at = (y) => roads.findIndex((r) => r[2] === y * 2), forward = (y) => roads[at(y)][1] === 0;
  assert.deepEqual(oneWay.roads.filter((i) => roads[i][2] < 1600).sort((a, b) => a - b), [100, 200, 300, 400].map(at).sort((a, b) => a - b), "a small street has no traffic, so it isn't listed");
  assert.ok(forward(100) && !forward(200) && forward(300) && forward(400));
  assert.ok(decks.length === 1 && oneWay.decks[0] === 0 && decks[0][1] > decks[0].at(-3));
});
test("both lanes of a one-way street go the same way, and only follow their own", () => {
  const cars = [{ ...car(100, 14), lane: 1 }, { ...car(110, 9), lane: -1 }];
  assert.equal(lanesOf(cars).length, 2);
  assert.equal(copyTraffic([{ ...car(0, 14), lane: -1 }], [{ ...car(50, 14), lane: 1 }]), false);
});
test("one street waits while the other goes", () => { for (let t = 0; t < ROUND; t += 0.5) assert.ok(lightAt(t, true) === "red" || lightAt(t, false) === "red", `${t}`); });
test("cars stop at red, wait behind each other, and go at green", () => {
  const stops = stopsOf([{ at: 200, half: 6, first: true }], 400), cars = [car(100, 14), car(80, 15)], lanes = lanesOf(cars), rules = { stops: [stops], round: { value: 15 } };
  assert.deepEqual(stops.map((s) => s.at), [186, 214]);
  for (let i = 0; i < 12 * 60; i++) moveCars(cars, 1 / 60, rules, lanes);
  assert.ok(cars[0].at > 180 && cars[0].at <= 186 && cars[0].now < 0.3, `${cars[0].at} ${cars[0].now}`);
  assert.ok(cars[0].at - cars[1].at > 5 && cars[0].at - cars[1].at < 9, `${cars[0].at - cars[1].at}`);
  rules.round.value = 1;
  for (let i = 0; i < 5 * 60; i++) moveCars(cars, 1 / 60, rules, lanes);
  assert.ok(cars[0].at > 215 && cars[1].at > 205, `${cars[0].at} ${cars[1].at}`);
});
test("the other way stops on the other side, also when the computer is slow", () => {
  const cars = [car(300, -14)], rules = { stops: [stopsOf([{ at: 200, half: 6, first: true }], 400)], round: { value: 15 } };
  for (let i = 0; i < 12 * 20; i++) moveCars(cars, 1 / 20, rules, lanesOf(cars));
  assert.ok(cars[0].at >= 214 && cars[0].at < 220, `${cars[0].at}`);
});
test("crossings close together are one", () => assert.equal(stopsOf([{ at: 100, half: 5, first: true }, { at: 116, half: 5, first: true }], 400).length, 2));
test("London drives on the left, with its lights there too", () => {
  assert.ok(drivesLeft("gb/london") && !drivesLeft("us/boston") && !drivesLeft("ca/vancouver"));
  for (const id of ["id/jakarta", "fk/stanley", "mo/macau", "vi/charlotte-amalie"]) assert.ok(drivesLeft(id), id);
  for (const s of signalsNear(roadsOf([[12, -400, 0, 400, 0], [12, 0, -400, 0, 400]]), 0, 0, 100, true)) assert.ok(s.x * Math.cos(s.turn) - s.z * Math.sin(s.turn) < 0);
});

test("another view of the same roads picks up every car, including a stopped one and one going back", () => {
  const source = [{ ...car(175, 14), now: 0 }, { ...car(200, -10), now: 8 }];
  const cars = [car(5, 14), car(25, -10)];
  assert.ok(copyTraffic(cars, source));
  assert.deepEqual(cars, source);
  moveCars(cars, 0.1, null, []);
  assert.ok(cars[0].at > 175 && cars[1].at < 200);
  assert.equal(source[0].at, 175);
  assert.equal(source[1].at, 200);
});

test("a different set of roads never receives half the traffic", () => {
  const cars = [car(0, 14), { ...car(0, 12), points: [{ x: 0, y: 0 }, { x: 0, y: 400 }] }];
  const source = [car(20, 14), { ...car(40, 12), points: [{ x: 0, y: 0 }, { x: 400, y: 0 }] }];
  assert.equal(copyTraffic(cars, source.slice(0, 1)), false);
  assert.equal(copyTraffic(cars, source), false);
  assert.deepEqual(cars.map((c) => c.at), [0, 0]);
});
