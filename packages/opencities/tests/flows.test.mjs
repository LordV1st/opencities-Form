import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { flowOf, streetsOf, usual } from "../src/builder/traffic.mjs";
import { checkTraffic } from "../src/check.mjs";
import { trafficOf } from "../src/engine/cars.ts";
import { countedOf } from "../src/engine/counted.ts";
import { flowsOf, partsAt, streetFinder, usualSpeed } from "../src/engine/flows.ts";
import { stretchesOf } from "../src/engine/road-events.ts";
import { on, routesOf } from "../src/engine/routes.ts";

// A road from west to east: 600 vehicles an hour by day in its western half, and a third of that in the east. A second one runs north, and nobody counted there.
const hours = (day, share) => [[day * (1 - share), day / 2 * (1 - share), day / 10 * (1 - share)], [day * share / 2, day * share / 4, day * share / 20], [day * share / 2, day * share / 4, day * share / 20]];
const daily = (flow) => Math.round(flow.reduce((s, [d, e, n]) => s + d * 12 + e * 4 + n * 8, 0)), count = (day, share, more) => ({ day: daily(hours(day, share)), year: 2021, flow: hours(day, share), ...more });
const file = () => ({ source: "Example Roads", license: "CC0", url: "https://example.org/counts", read: "2026-12-27", timeZone: "Europe/Berlin", counts: [count(600, 0.1, { road: "L 1" }), count(200, 0.1, { url: "https://example.org/report" }), count(60, 0.05, { guess: true, year: undefined })], names: ["", "Main Street"], streets: [[0, 1, 50, -4000, 0, 0, 0], [1, 1, 50, 0, 0, 4000, 0], [2, 0, 0, 0, 0, 0, 4000]] });
const roads = [[9, -4000, 0, 0, 0, 4000, 0], [9, 0, 0, 0, 4000]];
const city = (f = file(), more = {}) => { const t = trafficOf({ streets: roads, further: [], decks: [], ground: () => 0, left: false, scene: new THREE.Scene(), uniforms: { uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) } }, scale: { value: 1000 }, defines: {}, small: false, flows: (routes) => flowsOf(f, routes), ...more }); t.follow(new THREE.Vector3(0, 900, 0), new THREE.Vector3(), 900); return t; };
const near = (a, b, off, text) => assert.ok(Math.abs(a - b) <= off, `${text}: ${a}, not ${b}`);

test("a day goes over into the evening and the night, and always adds up", () => {
  assert.deepEqual(partsAt(12 * 3600), [1, 0, 0]); assert.deepEqual(partsAt(20 * 3600), [0, 1, 0]); assert.deepEqual(partsAt(3 * 3600), [0, 0, 1]); assert.deepEqual(partsAt(27 * 3600), [0, 0, 1]);
  assert.deepEqual(partsAt(18 * 3600), [0.5, 0.5, 0]);
  for (let h = 0; h < 24; h += 0.1) { const parts = partsAt(h * 3600); near(parts.reduce((a, b) => a + b, 0), 1, 1e-9, `${h}`); assert.ok(parts.every((v) => v >= -1e-9 && v <= 1)); }
});
test("people drive a little slower than the sign, and much slower on a country road", () => { near(usualSpeed(50) * 3.6, 47.5, 0.1, "in town"); near(usualSpeed(100) * 3.6, 86, 0.1, "out of town"); });
test("each stretch gets its own count, and a street that isn't in the file the estimate", () => {
  const f = file(), routes = routesOf([...roads, [9, 0, -500, 3000, -500]], []), { laid } = flowsOf(f, routes), at = (r, x, y) => { let best = 0, far = Infinity; for (let s = 0; s < r.total; s += 10) { const p = on(r, s), d = Math.hypot(p.x - x, p.y - y); if (d < far) { far = d; best = s; } } return best / 20; };
  const main = routes.findIndex((r) => r.total > 3000);
  assert.equal(laid[main].count[Math.round(at(routes[main], -1000, 0))], 0); assert.equal(laid[main].count[Math.round(at(routes[main], 1000, 0))], 1);
  routes.forEach((r, i) => { if (i !== main) assert.equal(laid[i].count[5], 2); });
});
test("as many vehicles pass as were counted, by day and by night", () => {
  for (const [hour, west, east] of [[12, 600, 200], [3, 60, 20]]) {
    const t = city(), route = t.routes.findIndex((r) => r.total > 3000), r = t.routes[route], gates = [[-1000, west], [1000, east]].map(([x, want]) => { let best = 0, far = Infinity; for (let s = 0; s < r.total; s += 1) { const d = Math.abs(on(r, s).x - x); if (d < far) { far = d; best = s; } } return { at: best, want, n: 0 }; });
    t.clock(hour * 3600); t.drive(0.05);
    const mine = t.cars.filter((c) => c.route === route), before = mine.map((c) => c.at), long = hour === 12 ? 1800 : 7200;
    for (let k = 0; k < long * 4; k++) { t.drive(0.25); mine.forEach((c, i) => { for (const g of gates) if (c.seen && Math.abs(c.at - before[i]) < 30 && (before[i] < g.at) !== (c.at < g.at)) g.n++; before[i] = c.at; }); }
    for (const g of gates) near(g.n * 3600 / long, g.want, g.want * 0.2 + 6, `${hour}:00, vehicles an hour`);
  }
});
test("the share of trucks is the counted one", () => {
  const t = city(); t.clock(12 * 3600); t.drive(0.05);
  const seen = t.cars.map((c, i) => ({ c, tall: t.solid[i].tall })).filter(({ c }) => c.seen && t.routes[c.route].total > 3000), heavy = seen.filter(({ tall }) => tall > 2.8).length;
  near(heavy / seen.length, 0.1, 0.05, `${heavy} trucks among ${seen.length}`);
});
test("nobody appears or vanishes in front of someone close by", () => {
  const t = city(); t.clock(12 * 3600); t.drive(0.05); t.close(true); t.follow(new THREE.Vector3(0, 2, 0), new THREE.Vector3(30, 2, 0), 30);
  const was = new Map(t.cars.map((c) => [c, c.seen]));
  let changes = 0;
  for (let k = 0; k < 4000; k++) { t.drive(0.1); for (const c of t.cars) if (c.seen !== was.get(c)) { const p = on(t.routes[c.route], c.at); changes++; assert.ok(Math.hypot(p.x, p.y) > 140, `${Math.hypot(p.x, p.y)} m away`); was.set(c, c.seen); } }
  assert.ok(changes > 20, `${changes}`);
});
test("who isn't there can't be bumped into, and holds nobody up", () => {
  const t = city(); t.clock(3 * 3600); t.drive(0.05);
  const gone = t.cars.filter((c) => !c.seen); assert.ok(gone.length > t.cars.length * 0.7);
  t.cars.forEach((c, i) => { if (!c.seen) assert.equal(t.solid[i].y, -999); });
  for (let k = 0; k < 600; k++) t.drive(0.1);
  // At night the few who are out drive at their own speed, right through the places of those who aren't.
  for (const c of t.cars) if (c.seen) assert.ok(c.now > 9, `${c.now}`);
});
test("the next picture of the same map keeps who is out", () => { const a = city(), b = city(); a.clock(12 * 3600); b.clock(12 * 3600); a.drive(0.05); for (let k = 0; k < 50; k++) a.drive(0.1); b.resume(a.cars); assert.deepEqual(b.cars.map((c) => [c.at, c.seen]), a.cars.map((c) => [c.at, c.seen])); });
test("a jam that moves on to another road fills up there too, and the next picture of the map takes that over", () => {
  const east = [16, 0, -1000, 8000, -1000], west = [16, 8000, -940, 0, -940], more = { further: [east, west], oneWay: new Set([east, west]) }, a = city(file(), more), b = city(file(), more);
  const jam = (line) => stretchesOf(line, a.routes).map((stretch) => ({ event: { id: "j", kind: "jam", speed: 10, line: [] }, stretch })), stands = ([{ stretch }]) => a.cars.filter((c) => c.seen && c.route === stretch.route && c.at > stretch.from && c.at < stretch.to).length;
  const first = jam([[1500, -500], [2500, -500]]), then = jam([[2500, -470], [1500, -470]]);
  assert.notEqual(first[0].stretch.route, then[0].stretch.route);
  a.drive(0.05);
  for (const now of [first, then]) { a.heed(now); assert.ok(stands(now) > 100, `${stands(now)} cars stand there`); }
  b.drive(0.05); b.resume(a.cars);
  assert.deepEqual(b.cars.map((c) => [c.route, c.total]), a.cars.map((c) => [c.route, c.total]));
  // The last digit depends on the time of day, at which the traffic of the test begins.
  b.cars.forEach((c, i) => near(c.at, a.cars[i].at, 1e-6, "spot"));
});
test("places without counts keep their even traffic", () => { const t = city(undefined, { flows: undefined }); assert.equal(t.clock(), null); t.drive(0.1); assert.ok(t.cars.length > 50 && t.solid.every((b) => b.y > -900)); });
test("a tap finds the counted street beside it, and marks all of its stretch", () => {
  const scene = new THREE.Scene(), counted = countedOf({ file: file(), ground: () => 7, scene });
  assert.equal(counted.at(-500, 4, 6), 0); assert.equal(counted.at(-500, 20, 6), null); assert.equal(counted.at(2, -900, 6), null, "nobody counted there");
  assert.deepEqual(counted.choose(0), { day: file().counts[0].day, year: 2021, road: "L 1", name: "Main Street", url: "https://example.org/counts" });
  assert.equal(scene.children.length, 1); assert.equal(counted.chosen, 0);
  const xyz = scene.children[0].geometry.getAttribute("position"); for (let i = 0; i < xyz.count; i++) { assert.ok(xyz.getX(i) <= 0.01 && Math.abs(xyz.getZ(i)) <= 5.01); near(xyz.getY(i), 7.35, 1e-4, "height"); }
  assert.equal(counted.choose(1).url, "https://example.org/report"); assert.equal(scene.children.length, 1);
  assert.equal(counted.choose(null), null); assert.equal(scene.children.length, 0);
});
test("the builder cuts a street where the count changes, and keeps no scraps", () => {
  const scene = { roads: [[9, -400, 0, 400, 0], [6, 0, 10, 400, 10], [11, 400, 0, 800, 0]], decks: [[9, 0, 100, 20, 400, 100, 20]] }, facts = { names: ["", "A", "B"], kinds: [{}, { kmh: 50 }, { mph: 30 }], roads: { name: [1, 2, 1], kind: [1, 1, 2] }, decks: { name: [2], kind: [0] } };
  const laid = streetsOf(scene, facts, [{ count: 0, line: [[-500, 8], [0, 8]] }, { count: 1, line: [[900, -6], [0, -6]] }, { count: 2, line: [[100, -40], [100, 40]] }], 3).sort((a, b) => a.count - b.count);
  assert.deepEqual(laid.map(({ count, name, kmh }) => [count, name, kmh]), [[0, 1, 50], [1, 1, 50], [1, 1, 48], [3, 2, 0]]);
  const ends = (l) => [...l.line].sort((a, b) => a[0] - b[0]);
  assert.deepEqual(ends(laid[0]), [[-400, 0], [0, 0]]); assert.deepEqual(ends(laid[1]), [[0, 0], [400, 0]]);
});
test("a count without hours gets what is usual at the others", () => {
  const counts = [{ road: "L 1", hours: { light: [90, 45, 9], lorry: [6, 3, 0.6], tractor: [4, 2, 0.4] } }, { road: "A 2", hours: { light: [1, 1, 1], lorry: [900, 900, 900], tractor: [900, 900, 900] } }], flow = flowOf({ day: 10_000, heavy: 500 }, usual(counts));
  near(daily(flow), 10_000, 5, "a day"); near(daily([flow[1], flow[2], [0, 0, 0]]), 500, 3, "heavy"); near(flow[0][0] / flow[0][1], 2, 0.01, "day to evening"); near(flow[1][0] / flow[2][0], 1.5, 0.01, "without and with a trailer");
  assert.deepEqual(flowOf(counts[0], usual(counts)), [[90, 45, 9], [6, 3, 0.6], [4, 2, 0.4]]);
});
test("the check finds what is wrong with the counts", () => {
  const about = { reach: 2000, sources: [{ name: "Example Roads", license: "CC0" }] }, says = (change) => { const f = file(); change(f); return checkTraffic(f, about).join("\n"); };
  assert.equal(says(() => {}), "");
  for (const [what, change] of [[/credit it/, (f) => { f.source = "Someone"; }], [/hours add up/, (f) => { f.counts[0].day *= 2; }], [/last count/, (f) => { delete f.counts[2].guess; f.counts[2].year = 2021; }], [/"year"/, (f) => { delete f.counts[0].year; }], [/on this map/, (f) => { f.streets[0][3] = -9000; }], [/time ?zone/i, (f) => { f.timeZone = "Mars"; }], [/on this map/, (f) => { f.streets[1][0] = 9; }]]) assert.match(says(change), what);
});
test("Oelde's counts are the published ones", () => {
  const { counts, streets, names } = JSON.parse(readFileSync(new URL("../../../places/de/oelde/traffic.json", import.meta.url))), find = streetFinder({ counts, streets, names });
  // The middle of In der Geist, the motorway west of its exit, and Warendorfer Straße in the north.
  for (const [x, y, road, day, name] of [[-736, -1625, "L 793", 11391, "In der Geist"], [-2807, -2731, "A 2", 67209, ""], [69, 1018, undefined, 11610, "Warendorfer Straße"]]) { const hit = find(x, y, 40); assert.ok(hit, name); const s = streets[hit.street]; assert.equal(counts[s[0]].road, road); assert.equal(counts[s[0]].day, day); assert.equal(names[s[1]], name); }
});
