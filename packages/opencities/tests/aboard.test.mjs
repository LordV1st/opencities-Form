import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { BEHIND, windshield } from "../src/engine/aboard.ts";
import { leavingAt } from "../src/engine/bus-times.ts";
import { trafficOf } from "../src/engine/cars.ts";
import { timeline } from "../src/engine/timetable.ts";

const near = (a, b, off, text) => assert.ok(Math.abs(a - b) <= off, `${text}: ${a}, not ${b}`);
const seat = { x: 10, y: 3, z: 20, heading: Math.PI / 2, slope: 0, front: 6, eyes: 2 };

test("the driver's eyes are in front of the vehicle, and look where it goes", () => {
  const { eye, look } = windshield().frame(seat, 0.05);
  near(eye[0], 16.25, 1e-9, "east"); near(eye[1], 5, 1e-9, "up"); near(eye[2], 20, 1e-9, "south");
  assert.ok(look[0] - eye[0] > 11.9 && look[1] < eye[1], "ahead, and a little down");
  near(look[2], eye[2], 1e-9, "not to the side");
});
test("someone turns their head to the left and to the right, but not all the way round", () => {
  const view = windshield();
  view.look(-200, 0);
  let { eye, look } = view.frame(seat, 0.05);
  assert.ok(look[2] > eye[2] + 5, "whoever drives east sees the south after a pull to the left");
  view.look(9999, 9999);
  ({ eye, look } = view.frame(seat, 0.05));
  const turned = Math.atan2(look[0] - eye[0], -(look[2] - eye[2])) - seat.heading;
  assert.ok(turned < -2 && turned > -2.7);
  assert.ok(look[1] < eye[1] + 12 * Math.sin(0.5), "nobody looks straight up");
});
test("a car swallows a bump of the ground, and still follows a hill", () => {
  const view = windshield();
  view.frame(seat, 0.05);
  assert.ok(view.frame({ ...seat, y: 3.2 }, 0.02).eye[1] < 5.05);
  let last; for (let i = 0; i < 100; i++) last = view.frame({ ...seat, y: 3.2 }, 0.05);
  near(last.eye[1], 5.2, 0.01, "after five seconds");
  near(view.frame({ ...seat, y: 40 }, 0.02).eye[1], 42, 1e-9, "at another spot it doesn't lag behind");
});
test("everything that people ride in has a view from behind", () => { for (const { distance, rise } of Object.values(BEHIND)) assert.ok(distance >= 15 && rise > 0.07 && rise < 1.45); });

test("a train says when it leaves each stop", () => {
  const { leaves } = timeline({ long: 6000, stops: [[2000, 60, 1], [4000, 30, 1]], speed: 30 }, 100, 40);
  assert.equal(leaves.length, 2);
  assert.ok(leaves[0] > 2000 / 30 + 60 && leaves[1] > leaves[0] + 2000 / 30 + 30, String(leaves));
});

// Two ways of line 0 and one of line 1. Stop 0 is the station.
const file = { routes: [
  { line: 0, to: "East", starts: [6 * 3600, 22 * 3600], calls: [[0, 0, 0, 0, 0], [1, 1, 0, 300, 300]] },
  { line: 0, to: "West", starts: [8 * 3600], calls: [[1, 0, 0, 0, 0], [0, 1, 0, 320, 300], [2, 2, 0, 600, 600]] },
  { line: 1, to: "Station", starts: [7 * 3600], calls: [[2, 0, 0, 0, 0], [0, 1, 0, 200, -1]] },
] };
test("each line has the bus that leaves next, and none that only ends there", () => {
  assert.deepEqual(leavingAt(file, new Set([0]), 7 * 3600), [{ trip: `1:${8 * 3600}`, line: 0, to: "West", at: 8 * 3600 + 300 }]);
  assert.equal(leavingAt(file, new Set([0]), 23 * 3600)[0].trip, `0:${6 * 3600}`, "at night the first one of the next day");
  assert.deepEqual(leavingAt(file, new Set([2]), 6 * 3600).map((d) => d.line), [1, 0], "what leaves first is at the top");
});

// A motorway from west to east, and one back beside it, as two streets that each go one way. The third one is a short piece, and the last one a country road.
const lanes = [[32, -8000, 0, 8000, 0], [32, 8000, 60, -8000, 60], [32, 0, -300, 1500, -300], [14, -8000, 900, 8000, 900]];
const city = () => trafficOf({ streets: [], further: lanes, oneWay: new Set(lanes), decks: [], ground: () => 0, left: false, scene: new THREE.Scene(), uniforms: { uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) } }, scale: { value: 1000 } });
test("a car on the motorway is there to get in, some way before the spot, and drives past it", () => {
  const t = city(), all = t.motorways(0, 0, 500);
  assert.deepEqual(all.map(({ heading }) => Math.round(heading)).sort((a, b) => a - b), [90, 270]);
  assert.deepEqual(t.motorways(0, 9000, 500), [], "too far away");
  for (const { route, heading } of all) {
    const way = heading < 180 ? 1 : -1, boarded = t.board(route, 0, 0), first = boarded.seat();
    near((first.heading * 180) / Math.PI, heading > 180 ? heading - 360 : heading, 1, "the seat looks along the motorway");
    assert.ok(first.x * way < -200 && first.x * way > -4000, `the car starts at ${first.x}`);
    assert.ok(Math.abs(first.z + (way > 0 ? 0 : 30)) < 12, `it is on its own side, at ${first.z}`);
    assert.ok((boarded.seat(2).x - first.x) * way > 20, "where it will be in two seconds");
    for (let i = 0; i < 200; i++) t.drive(0.1);
    const later = boarded.seat();
    assert.ok((later.x - first.x) * way > 300 && (later.x - first.x) * way < 1000, `after 20 seconds it is ${later.x - first.x} m further`);
    let last = later; for (let i = 0; i < 6000 && last; i++) { t.drive(0.1); last = boarded.seat(); }
    assert.equal(last, null, "the ride ends where the map does");
  }
});
test("whoever gets into another car leaves the one before", () => {
  const t = city(), [a, b] = t.motorways(0, 0, 500), one = t.board(a.route, 0, 0), two = t.board(b.route, 0, 0);
  assert.equal(one.seat(), null); assert.ok(two.seat());
  one.leave(); assert.ok(two.seat(), "an old ride doesn't end the new one");
  two.leave(); assert.equal(two.seat(), null);
  assert.equal(t.board(999, 0, 0), null);
});
