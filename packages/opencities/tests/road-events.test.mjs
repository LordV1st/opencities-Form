import assert from "node:assert/strict";
import { test } from "node:test";
import { routesOf } from "../src/engine/routes.ts";
import { ahead, beaconsOf, rowsOf, stretchesOf } from "../src/engine/road-events.ts";
import { thingsOn } from "../src/engine/road-things.ts";
import { changeLanes, fill, jammed, openLane, shownAt, slowsOf, speedAt } from "../src/engine/road-traffic.ts";
import { copyTraffic, lanesOf, moveCars } from "../src/engine/traffic.ts";

// Two sides of a motorway, 30 m apart. One goes east and the other one west, in half meters.
const east = [16, 0, 0, 4000, 0, 8000, 400], west = [16, 8000, 460, 4000, 60, 0, 60], street = [9, 0, 20, 8000, 20];
const routes = routesOf([east, west, street], [], false, new Set([east, west]));
const works = (more = {}) => ({ id: "a", kind: "works", line: [], limit: 80, lanes: [true, true, false], ...more });

test("finds the side of the motorway that people drive on, and not the other one or a street beside it", () => {
  const [s, ...rest] = stretchesOf([[500, 6], [900, 8]], routes);
  assert.equal(rest.length, 0);
  assert.equal(routes[s.route].width, 16);
  assert.ok(Math.abs(s.from - 500) < 2 && Math.abs(s.to - 900) < 2);
  const [back] = stretchesOf([[900, 18], [500, 18]], routes), p = ahead(routes[back.route], back, 0, 0);
  assert.notEqual(back.route, s.route);
  assert.ok(Math.abs(p.x - 900) < 3 && p.dx < -0.99);
  assert.deepEqual(stretchesOf([[500, 200], [900, 200]], routes), []);
});

test("puts the beacons between the open and the closed lanes", () => {
  assert.deepEqual(rowsOf({ lanes: [true, true, false] }).map((r) => [r.side, r.open, r.shut]), [[1.875, "left", [2]]]);
  assert.deepEqual(rowsOf({ lanes: [false, true, true], noShoulder: true }).map((r) => [r.side, r.open]), [[-1.875, "right"], [6.025, "left"]]);
  assert.deepEqual(rowsOf({ lanes: [false, false, false] }), []);
  assert.deepEqual(rowsOf({}), []);
  const row = rowsOf({ lanes: [true, true, false] })[0], spots = beaconsOf(row, 1000);
  assert.equal(spots[0].side, 5.625);
  assert.ok(spots.slice(1).every((b, i) => b.s - spots[i].s <= 20) && spots.some((b) => b.side === 1.875));
});

test("builds signs and beacons only where works are going on, right of the way people drive", () => {
  const stretch = stretchesOf([[900, 30], [500, 30]], routes)[0], made = thingsOn([{ event: works(), stretch }], routes, () => 80);
  assert.ok(made.things["digging"] && made.things["limit 80"] && made.things["beacon left"] && made.things["board left"]);
  assert.equal(made.words[0].text, "80");
  // People drive west here, so their right is in the north.
  const [x, y, up, turn] = made.things["digging"];
  assert.ok(Math.abs(x / 100 - 1300) < 5 && y / 100 > 30 + 9 && up === 8000 && Math.abs(Math.abs(turn) - 1800) < 5);
  for (const shape of Object.values(made.shapes)) for (const part of shape.parts) assert.ok(part.every(Number.isFinite));
  assert.equal(thingsOn([{ event: works({ planned: true }), stretch }], routes, () => 80), null);
  assert.equal(thingsOn([{ event: works({ kind: "jam" }), stretch }], routes, () => 80), null);
});

/** Traffic on one side, for so many seconds. */
function drive(event, { seconds = 400, many = 90 } = {}) {
  const line = [[1500, 0], [2500, 50]], stretch = stretchesOf(line, routes)[0], slows = slowsOf([{ event, stretch }], routes), r = routes[stretch.route], limits = new Map(), worst = { overlap: 0, shut: 0 };
  let k = 3;
  const rand = () => (k = (k * 16807) % 2147483647) / 2147483647;
  const cars = Array.from({ length: many }, (_, i) => { const lane = i % 3; return { points: r.points, total: r.total, at: (i / many) * r.total, speed: 25 + lane * 4 + rand() * 4, now: 20, route: stretch.route, lane, front: 2.2, back: lane ? 2.2 : 8, brakes: 0 }; });
  let lanes = lanesOf(cars), passed = 0;
  for (let t = 0; t < seconds; t += 0.05) {
    const was = cars.map((c) => c.at);
    if (changeLanes(cars, routes, slows, 0.05, 1, limits)) lanes = lanesOf(cars);
    moveCars(cars, 0.05, null, lanes, (c) => Math.min(speedAt(slows.get(c.route), c.at, t), limits.get(c) ?? Infinity));
    cars.forEach((c, i) => { if (was[i] < stretch.to && c.at >= stretch.to) passed++; });
    if (t < 60) continue;
    const inside = cars.filter((c) => c.at > stretch.from + 5 && c.at < stretch.to - 5);
    worst.shut = Math.max(worst.shut, inside.filter((c) => slows.get(c.route)[0].shut.has(c.lane)).length);
    for (const lane of lanes) lane.forEach((c, i) => { const next = lane[(i + 1) % lane.length]; if (next !== c) worst.overlap = Math.max(worst.overlap, c.front + next.back - (((next.at - c.at) % r.total) + r.total) % r.total); });
  }
  const inside = cars.filter((c) => c.at > stretch.from + 100 && c.at < stretch.to - 50);
  return { cars, passed, worst, slows, stretch, r, fastest: Math.max(...inside.map((c) => c.now)) };
}

test("cars leave a closed lane one after the other, keep to the limit, and go back to their lane", () => {
  const { cars, passed, worst, slows, fastest } = drive(works());
  assert.deepEqual([...slows.values()][0][0].shut, new Set([0]));
  assert.equal(worst.shut, 0);
  assert.ok(worst.overlap < 0.5, `two cars overlap by ${worst.overlap} m`);
  assert.ok(passed > 60, `only ${passed} came through`);
  assert.ok(fastest < 80 / 3.6 + 0.5);
  assert.ok(cars.some((c) => c.lane === 0), "somebody is back in the right lane");
});

test("two closed lanes leave one, and nobody gets stuck", () => {
  const { passed, worst } = drive(works({ lanes: [false, false, true], limit: 60 }));
  assert.equal(worst.shut, 0);
  assert.ok(worst.overlap < 0.5, `two cars overlap by ${worst.overlap} m`);
  assert.ok(passed > 40, `only ${passed} came through`);
});

test("a jam slows cars down and is there right away, and a closed road is empty", () => {
  const stretch = stretchesOf([[1500, 0], [2500, 50]], routes)[0], jam = slowsOf([{ event: works({ kind: "jam", lanes: undefined, limit: undefined, speed: 15 }), stretch }], routes), list = jam.get(stretch.route), r = routes[stretch.route];
  assert.equal(speedAt(list, stretch.to + 10, 0), Infinity);
  assert.ok(speedAt(list, stretch.from - 100, 0) < 20 && speedAt(list, stretch.from + 100, 0) < 10);
  const cars = Array.from({ length: 90 }, (_, i) => ({ total: r.total, at: (i / 90) * r.total, speed: 30, now: 25, route: stretch.route, lane: i % 3 })), spare = Array.from({ length: 80 }, () => ({ total: 9, at: 0, speed: 30, now: 25, route: 0, lane: 0 })), inside = () => cars.filter((c) => c.at > stretch.from && c.at < stretch.to).length, before = inside();
  fill(cars, [], jam, routes);
  assert.ok(inside() > before * 1.8, `${before} cars became ${inside()}`);
  const all = fill([...cars, ...spare], spare, jam, routes);
  assert.ok(all.length > 100 && all.every((c) => jammed(jam, c) && c.route === stretch.route && c.speed * r.way > 0 && c.total === r.total), `${all.length} cars stand there`);
  for (const lane of lanesOf(all)) lane.forEach((c, i) => { if (i) assert.ok(c.at - lane[i - 1].at > 5, "nobody stands in somebody else"); });
  const shut = slowsOf([{ event: { id: "c", kind: "closed", line: [] }, stretch }], routes).get(stretch.route);
  assert.equal(shownAt(shut, stretch.from + 300), 0);
  assert.equal(shownAt(shut, stretch.from - 60), 1);
  assert.equal(slowsOf([{ event: works({ planned: true }), stretch }], routes).size, 0);
});

test("a car that nobody sees is in an open lane when it appears, and gets its own back", () => {
  const stretch = stretchesOf([[1500, 0], [2500, 50]], routes)[0], slows = slowsOf([{ event: works(), stretch }], routes), car = { route: stretch.route, at: stretch.from + 20, lane: 0, speed: 20 };
  openLane(car, routes, slows);
  assert.deepEqual([car.lane, car.home], [1, 0]);
  car.at = stretch.to + 20;
  openLane(car, routes, slows);
  assert.deepEqual([car.lane, car.home], [0, undefined]);
});

test("a new picture of the same map takes over who changed lanes", () => {
  const car = (more) => ({ points: [], total: 100, at: 0, speed: 10, now: 0, route: 0, lane: 0, ...more }), mine = car();
  assert.ok(copyTraffic([mine], [car({ at: 40, lane: 1, home: 0, shift: 2 })]));
  assert.deepEqual([mine.at, mine.lane, mine.home, mine.shift], [40, 1, 0, 2]);
});
