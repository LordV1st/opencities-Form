import assert from "node:assert/strict";
import { test } from "node:test";
import { cells, entryTime, evenly, fillTimes, locateCalls, laneBeside, laneOf, passing, runsOn, simple, spread, standIn, yardAt } from "../src/builder/buses.mjs";
import { checkBuses } from "../src/check.mjs";
import { alongAt, clockOf, departuresAt, needed, platformGroups, rideOf, secondsIn, serviceOf, shownAt, spotAt, tripsAt, wayOf } from "../src/engine/bus-times.ts";

const along = (line) => { const at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); return at; };
/** Two stops on a straight road of 600 meters, with a bus every hour. */
const file = () => ({
  source: ["Example Transit"], license: "CC-BY-4.0", read: "2026-12-26", day: "2027-01-12", timeZone: "Europe/Berlin",
  lines: [{ ref: "7", kind: "bus" }], shelters: [], paths: [[0, 0, 6000, 0]],
  stops: [{ id: "n1", name: "Market", at: [0, -30], turn: 90, lines: [0] }, { id: "n2", name: "Station", at: [6000, -30], turn: 90, lines: [0] }],
  routes: [{ line: 0, to: "Station", path: 0, long: 160, ends: [1, 1], calls: [[0, 0, 0, 60, 60], [1, 600, 130, 160, -1]], starts: [6 * 3600, 7 * 3600] }],
});

test("a timetable is read for one day", () => {
  assert.deepEqual(cells('"Oelde, Bahnhof",8.1,"a ""b""",'), ["Oelde, Bahnhof", "8.1", 'a "b"', ""]);
  const week = { service_id: "work", start_date: "20270101", end_date: "20270131", monday: "1", tuesday: "1", wednesday: "1", thursday: "1", friday: "1", saturday: "0", sunday: "0" };
  assert.deepEqual([...runsOn("2027-01-12", [week], [])], ["work"]);
  assert.deepEqual([...runsOn("2027-01-16", [week], [{ service_id: "extra", date: "20270116", exception_type: "1" }])], ["extra"], "a Saturday with an extra service");
  assert.deepEqual([...runsOn("2027-01-12", [week], [{ service_id: "work", date: "20270112", exception_type: "2" }])], [], "a holiday");
});

test("stops that share a minute are spread out, and no bus leaves early", () => {
  const times = [0, 60, 60, 60, 180], out = spread(times, [0, 500, 900, 1300, 2000]);
  out.forEach((t, i) => { assert.ok(t >= times[i], "never before its minute"); if (i) assert.ok(t > out[i - 1]); });
  const leaves = evenly([0, 60, 60, 120], [0, 160, 160, 220], [0, 40, 40, 40], [0, 0, 0, 0]);
  leaves.forEach((t, i) => assert.ok(t >= [0, 60, 60, 120][i], "a bus never leaves before the timetable says"));
  assert.ok(leaves[2] - leaves[1] >= 28, "there is time to get from one stop to the next");
});

test("buses keep to the right, and a stop knows its side of the road", () => {
  assert.equal(laneOf(6, true), 0); assert.equal(laneOf(6, false), 1.5);
  const road = [[0, 0], [100, 0]], at = along(road);
  assert.ok(passing(road, at, [50, -4]).right > 0, "south of a road that goes east is on its right");
  assert.ok(passing(road, at, [50, 4]).right < 0);
  assert.deepEqual(simple([[0, 0], [50, 0.01], [100, 0]], 0.1), [[0, 0], [100, 0]]);
});

test("no two buses stand in the same bay", () => {
  const visit = (come, go, first = false, last = false) => ({ come, go, first, last }), visits = [visit(100, 100, true), visit(100, 100, true), visit(110, 130), visit(1000, 1000, true)];
  assert.equal(standIn(visits, 3), 0);
  assert.equal(new Set(visits.slice(0, 3).map((v) => v.bay)).size, 3);
  assert.equal(visits[3].go - visits[3].come, 240, "with nobody else around it waits a few minutes");
  assert.equal(standIn([visit(100, 100, true), visit(100, 100, true)], 1), 1, "a full platform is counted");
});

test("a bus station gets its lanes, the ground between them, and a sign at the entrance", () => {
  const node = { a: [0, 0], b: [20, 0], c: [60, 8], d: [60, -8], e: [100, 0], f: [100, -30] }, way = (id, nodes, tags) => ({ id, nodes, tags }), bus = { highway: "service", psv: "yes", motor_vehicle: "no", oneway: "yes" };
  const lanes = [way(1, ["a", "b"], bus), way(2, ["b", "c", "e"], bus), way(3, ["b", "d", "e"], bus), way(4, ["e", "f"], bus)], lineOf = (w) => w.nodes.map((n) => node[n]);
  const yard = yardAt(lanes, [], lineOf, (n) => (n === "a" ? 6 : undefined));
  assert.equal(yard.fills.length, 1); assert.equal(yard.fills[0].length, 4);
  assert.deepEqual(yard.lines[0][0], [3, 0], "the lane starts at the edge of the street");
  assert.equal(yard.signs.length, 2); assert.equal(yard.signs[0].turn, 90);
  const platform = [[40, 11], [60, 13], [60, 16], [40, 14]];
  assert.equal(laneBeside(platform, lanes, lineOf), null, "a platform on the left of a lane isn't served by it");
});

test("a trip is on time, and stands still at its stops", () => {
  const f = file(), way = wayOf(f.paths[0]), ride = rideOf(f.routes[0], way);
  assert.equal(way.long, 600); assert.deepEqual(spotAt(way, 300), [300, 0]);
  assert.equal(alongAt(ride, 30), 0); assert.equal(alongAt(ride, 60), 0);
  assert.ok(alongAt(ride, 95) > 200 && alongAt(ride, 95) < 400);
  assert.ok(Math.abs(alongAt(ride, 131) - 600) < 1); assert.equal(alongAt(ride, 500), 600);
  let last = 0; for (let t = 0; t < 170; t += 0.5) { const s = alongAt(ride, t); assert.ok(s >= last && s - last < 27 * 0.55, "never backward, never too fast"); last = s; }
  assert.ok(needed(way, 0, 600, true, true) > 40);
});

test("the timetable fits the clock on the wall", () => {
  const f = file();
  assert.equal(secondsIn("Europe/Berlin", new Date("2026-12-26T12:14:00Z")), 47640);
  assert.deepEqual(serviceOf(f), [6 * 3600, 7 * 3600 + 160]);
  assert.equal(shownAt(6.5 * 3600, serviceOf(f)), 6.5 * 3600);
  assert.equal(shownAt(18.5 * 3600, serviceOf(f)), 6.5 * 3600, "in the evening it shows the morning, twelve hours away");
  assert.deepEqual(tripsAt(f, 6 * 3600 + 10), [{ route: 0, start: 6 * 3600 }]); assert.deepEqual(tripsAt(f, 6.5 * 3600), []);
  assert.deepEqual(departuresAt(f, 0, 6 * 3600 + 120, 5).map((d) => clockOf(d.at)), ["07:01", "06:01"], "the next one first, and tomorrow's after it");
  assert.deepEqual(departuresAt(f, 1, 0, 5), [], "nobody gets on where the trip ends");
});

test("buses.json must fit together and credit its source", () => {
  const about = { reach: 1000, sources: [{ name: "Example Transit, timetables" }] };
  assert.deepEqual(checkBuses(file(), about), []);
  assert.match(checkBuses(file(), { reach: 1000, sources: [] })[0], /credit it/);
  const lost = file(); lost.routes[0].calls[1][0] = 9; assert.match(checkBuses(lost, about)[0], /isn't there/);
  const back = file(); back.routes[0].calls[1][2] = 10; assert.match(checkBuses(back, about)[0], /back in time/);
  const fast = file(); fast.routes[0].calls[1][2] = 65; assert.match(checkBuses(fast, about)[0], /faster than/);
  const far = file(); far.stops[0].at = [90000, 0]; assert.match(checkBuses(far, about)[0], /spot on the map/);
  assert.match(checkBuses({ ...file(), timeZone: "Oelde" }, about)[0], /timeZone/);
  assert.match(checkBuses({ ...file(), routes: undefined }, about)[0], /routes/);
});

test("boarding just before map entry is distinct from a drop-off-only stop", () => {
  const f = file(), r = f.routes[0];
  r.calls[0][4] = -45;
  r.starts = [26685, 26685];
  assert.deepEqual(departuresAt(f, 0, 0, 5).map((d) => clockOf(d.at)), ["07:24"]);
  assert.deepEqual(departuresAt(f, 1, 0, 5), []);
  assert.equal(entryTime(101, [{ in: true, due: 100 }]), 100);
  assert.equal(entryTime(101, [{ in: false, due: 100 }]), 101);
});

test("only platforms of the same station share a departure board", () => {
  const stops = [{ name: "Central", letter: "A" }, { name: "West", letter: "A" }, { name: "Central", letter: "B" }, { name: "Central" }];
  assert.deepEqual(platformGroups(stops), [[0, 2], [1], [0, 2], [3]]);
});

test("missing GTFS distances and intermediate times use the route and exclude dwell time", () => {
  const line = [[0, 0], [100, 0]], poles = new Map([0, 25, 50, 100].map((x, i) => [i, { at: [x, 2] }]));
  const calls = [0, 1, 2, 3].map((stop) => ({ stop, s: null, come: null, go: null }));
  Object.assign(calls[0], { come: 0, go: 20 });
  Object.assign(calls[3], { come: 100, go: 120 });
  locateCalls(calls, line, along(line), poles);
  fillTimes(calls, "example");
  assert.deepEqual(calls.map((c) => [c.s, c.come, c.go]), [[0, 0, 20], [25, 40, 40], [50, 60, 60], [100, 100, 120]]);
  calls[3].come = 35;
  assert.throws(() => fillTimes(calls, "example"), /example/);
  calls[0].come = null;
  assert.throws(() => fillTimes(calls, "example"), /example/);
});

test("broken timetables are reported before the viewer loads them", () => {
  const about = { reach: 1000, sources: [{ name: "Example Transit" }] };
  for (const change of [
    { day: "2027-02-29" }, { source: [] }, { source: [null] }, { license: "" }, { routes: [] },
    { paths: [null] }, { paths: [[0, 0, 0, 0]] }, { shelters: null }, { shelters: [[]] },
    { stops: [{ ...file().stops[0], lane: [[0, 0], [0, 0]] }, file().stops[1]] },
  ]) assert.ok(checkBuses({ ...file(), ...change }, about).length, JSON.stringify(change));
  for (const change of [
    { long: 0 }, { long: 159 }, { ends: null }, { starts: [] }, { line: "0" },
    { calls: [null] }, { calls: [[0, null, 0, 60, 60]] }, { calls: [[0, 0, 0, 60, null]] },
  ]) {
    const f = file();
    Object.assign(f.routes[0], change);
    assert.ok(checkBuses(f, about).length, JSON.stringify(change));
  }
});
