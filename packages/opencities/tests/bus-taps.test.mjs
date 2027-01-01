import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { busesOf } from "../src/engine/buses.ts";
import { clearFor } from "../src/engine/pick.ts";

// The boards at the stops are drawn on a canvas, which only a browser has.
const pen = new Proxy({}, { get: (_, name) => (name === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) };

/** A straight road of 600 meters to the east with a bus every minute of the day, and a second line that nobody chose. */
const file = () => ({
  source: ["Example Transit"], license: "CC-BY-4.0", read: "2026-12-26", day: "2027-01-12", timeZone: "UTC",
  lines: [{ ref: "7", kind: "bus" }, { ref: "8", kind: "bus" }], shelters: [], paths: [[0, 0, 6000, 0]],
  stops: [{ id: "n1", name: "Market", at: [0, -30], turn: 90, lines: [0] }, { id: "n2", name: "Station", at: [6000, -30], turn: 90, lines: [0] }],
  routes: [0, 1].map((line) => ({ line, to: "Station", path: 0, long: 160, ends: [1, 1], calls: [[0, 0, 0, 60, 60], [1, 600, 130, 160, -1]], starts: line ? [43200] : Array.from({ length: 1440 }, (_, i) => i * 60) })),
});
const city = (more) => {
  const scene = new THREE.Scene(), one = { value: 1 }, buses = busesOf({ sees: one, file: file(), ground: () => 0, scene, uniforms: { uNight: one }, scale: one, dense: () => 1, decks: [], cars: () => [], ...more });
  return { buses, scene, step: (dt) => buses.step(dt, new THREE.Vector3(), 300, null) };
};

test("a tap reaches a bus, but not through a building in front of it", () => {
  const { buses, step } = city();
  buses.clock(30_000, 0);
  step(0.05);
  const bus = buses.buses()[0], camera = new THREE.PerspectiveCamera(38, 1, 1, 2000);
  camera.position.set(bus.x, 40, 100); camera.lookAt(bus.x, 1.6, bus.z); camera.updateMatrixWorld();
  const house = (z) => [{ id: "", low: 0, high: 60, ring: [[-9, -4], [9, -4], [9, 4], [-9, 4]].map(([x, y]) => new THREE.Vector2(bus.x + x, -z + y)), box: new THREE.Box3(new THREE.Vector3(bus.x - 9, 0, z - 4), new THREE.Vector3(bus.x + 9, 60, z + 4)) }];
  const tap = (solids) => { const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(0, 0), camera); return buses.under(300, 300, camera, 600, 600, 3, false, () => clearFor(ray.ray, solids)); };
  assert.ok("bus" in tap([]));
  assert.ok("bus" in tap(house(-30)), "a house behind the bus changes nothing");
  assert.equal(tap(house(40)), null, "nobody sees the bus through this house");
});

test("a bus that is too far away to be seen doesn't take a tap", () => {
  const { buses } = city(), camera = new THREE.PerspectiveCamera(38, 1, 1, 40_000);
  buses.clock(30_000, 0);
  const tap = (far) => { buses.step(0.05, new THREE.Vector3(), far, null); const bus = buses.buses()[0]; camera.position.set(bus.x, bus.y + far * 0.8, bus.z + far * 0.6); camera.lookAt(bus.x, bus.y + 4, bus.z); camera.updateMatrixWorld(); return buses.under(400, 400, camera, 800, 800, 3, false, () => Infinity); };
  assert.ok("bus" in tap(3000)); assert.equal(tap(12_000), null);
});

test("where nothing moves, the buses and their times still keep up with the clock", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 0, 12, 8) });
  const { buses, step } = city();
  step(0);
  assert.equal(buses.clock(), 8 * 3600);
  t.mock.timers.setTime(Date.UTC(2027, 0, 12, 8, 0, 20)); step(0);
  assert.equal(buses.clock(), 8 * 3600, "they don't jump at every picture");
  t.mock.timers.setTime(Date.UTC(2027, 0, 12, 8, 30)); step(0);
  assert.equal(buses.clock(), 8.5 * 3600);
  assert.ok(buses.buses().length);
  t.mock.timers.setTime(Date.UTC(2027, 0, 12, 8, 30, 20)); step(0); step(0.05);
  assert.equal(buses.clock(), 8.5 * 3600 + 20, "once the city goes on, they catch up at once instead of a few seconds later");
});

test("the lines someone chose come back after the card of a stop closes", () => {
  const { buses, scene } = city(), laid = () => { const all = []; scene.traverse((o) => { if (o.geometry?.attributes.aSide) all.push(o.geometry.attributes.position.count); }); return all; };
  buses.always([0, 1]);
  const both = laid();
  assert.equal(both.length, 2);
  buses.showLines([0], (route) => route === 0);
  assert.ok(laid()[0] < both[0], "the card shows its own line");
  buses.showLines();
  assert.deepEqual(laid(), both);
  buses.always([]);
  assert.deepEqual(laid(), []);
});

test("a page can keep the marks of the stops off the map until someone chooses lines", () => {
  const { buses, scene, step } = city({ stopsWithLines: true }), camera = new THREE.PerspectiveCamera(38, 1, 1, 9000), marked = (all) => { let on = null; all.traverse((o) => { if (o.isPoints) on = o.visible; }); return on; };
  buses.clock(3, 0); step(0.05);
  /** What a tap finds at the second stop, so many meters over the ground and from so far away. */
  const tap = (up, far) => { camera.position.set(600, up + far * 0.6, 3 + far * 0.8); camera.lookAt(600, up, 3); camera.updateMatrixWorld(); return buses.under(300, 300, camera, 600, 600, 3, false, () => Infinity); };
  assert.equal(marked(scene), false);
  assert.equal(tap(5, 400), null, "nothing is there to tap");
  assert.deepEqual(tap(2.2, 100), { stop: 1 }, "from close by, people see the pole");
  buses.showLines([0]);
  assert.equal(marked(scene), false, "the card of one bus doesn't bring them all");
  buses.always([0, 1]);
  assert.equal(marked(scene), true); assert.deepEqual(tap(5, 400), { stop: 1 });
  buses.always([]);
  assert.equal(marked(scene), false);
  assert.equal(marked(city().scene), true, "everywhere else they always show");
});

test("previewing one bus keeps the real clock and other live trips updating", (t) => {
  const now = Date.UTC(2027,0,12,23,59,59)/1000;
  t.mock.timers.enable({ apis:["Date"], now:now*1000 });
  const { buses, step } = city({file:{...file(),rolling:true}});
  const later = now+1800;
  buses.schedule([[later],[now-10]]);
  const preview = buses.board("0:"+later,{x:0,z:0},60);
  assert.ok(preview.preview && preview.seat());
  step(0);
  assert.equal(buses.buses().length,2);
  buses.schedule([[later],[]]);
  t.mock.timers.tick(2000);
  step(2);
  assert.equal(buses.clock(),now+2);
  assert.deepEqual(buses.buses().map(b=>b.line),["7"]);
  preview.leave();
  step(0);
  assert.equal(buses.buses().length,0);
});

test("a bus whose forecast changes is still the same bus", (t) => {
  const now = Date.UTC(2027,0,12,10)/1000;
  t.mock.timers.enable({ apis:["Date"], now:now*1000 });
  const { buses, step } = city({file:{...file(),rolling:true}});
  const first = `0:${now-20}`, later = `0:${now-10}`;
  buses.schedule([[now-20],[]], new Map([[first,"a"]]));
  step(0);
  const id = buses.idOf(first);
  buses.schedule([[now-10],[]], new Map([[later,"a"]]));
  step(0);
  assert.equal(buses.keyOfId(id), later);
  assert.ok(buses.trip(later));
  buses.schedule([[],[]], new Map());
  assert.equal(buses.keyOfId(id), undefined);
  step(0);
  assert.equal(buses.trip(later), null);
});
