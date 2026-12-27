import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { BODIES } from "../src/engine/bus-shapes.ts";
import { CARS } from "../src/engine/car-shapes.ts";
import { trafficOf } from "../src/engine/cars.ts";
import { MADE } from "../src/engine/coachwork.ts";
import { fleetOf } from "../src/engine/fleet.ts";
import { limitAt, on, routesOf, stopsOn } from "../src/engine/routes.ts";
import { lanesOf, moveCars } from "../src/engine/traffic.ts";
import { TRUCKS } from "../src/engine/truck-shapes.ts";

const all = { ...CARS, ...TRUCKS, ...Object.fromEntries(Object.entries(BODIES).map(([k, b]) => [k, { ...b, wide: b.wide / 2 }])) };
const uniforms = () => ({ uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) } });

test("every vehicle has the size it says, in every shape, and stands on its wheels", () => {
  for (const [name, m] of Object.entries(all)) for (const detail of [0, 1, 2]) {
    const g = m.shape(detail).build(); g.computeBoundingBox();
    const { min, max } = g.boundingBox, at = g.getAttribute("position").array;
    assert.ok(at.every(Number.isFinite), `${name} ${detail}`);
    // Mirrors reach a little further than the body, and a tractor's spoiler stands above its cab.
    assert.ok(Math.abs(min.y) < 0.02, `${name} ${detail} stands at ${min.y}`);
    assert.ok(Math.abs(max.z - min.z - m.long) < 0.55, `${name} ${detail} is ${(max.z - min.z).toFixed(2)} m long, not ${m.long}`);
    assert.ok(max.x >= m.wide * 0.9 && max.x < m.wide + 0.42, `${name} ${detail} is ${max.x.toFixed(2)} m wide on each side, not ${m.wide}`);
    assert.ok(Math.abs(max.y - m.tall) < 0.16, `${name} ${detail} is ${max.y.toFixed(2)} m tall, not ${m.tall}`);
  }
});
test("a vehicle gets plainer with every step away", () => {
  for (const [name, m] of Object.entries(all)) {
    const [far, mid, near] = [0, 1, 2].map((d) => m.shape(d).triangles);
    assert.ok(far < 1000 && mid < 4500 && near < 14000 && far < mid && mid < near, `${name}: ${far}, ${mid} and ${near} triangles`);
  }
});
test("wheels know their axle, and only a bus has doors that open", () => {
  for (const [name, m] of Object.entries(all)) {
    const g = m.shape(2).build(), move = g.getAttribute("aMove"), skin = g.getAttribute("aSkin"), at = g.getAttribute("position");
    let wheels = 0, doors = 0;
    for (let i = 0; i < move.count; i++) {
      if (skin.getW(i) === MADE.display) continue;
      if (move.getY(i) > 0) { wheels++; assert.ok(Math.abs(move.getY(i) - m.wheel) < 1e-5, name); assert.ok(Math.hypot(at.getY(i) - m.wheel, at.getZ(i) - move.getX(i)) < m.wheel + 0.01, `${name}: a part of a wheel is outside of it`); }
      if (move.getY(i) < 0) { doors++; assert.ok(at.getX(i) < 0, `${name}: the doors are on the right`); }
    }
    assert.ok(wheels > 100, name); assert.equal(doors > 0, name === "bus" || (name === "small" && doors > 0 && m.long > 6), name);
  }
});

const straight = (width, y, from = -2000, to = 2000) => [width, from, y, to, y];
test("each side of a motorway belongs to one direction", () => {
  // The upper one is 20 m north of the lower one. On the right-hand side of the road, people drive east on the lower one.
  const [low, high] = routesOf([straight(16, 0), straight(16, 40)], []);
  assert.deepEqual([low.way, high.way, low.lanes.length], [1, -1, 3]);
  assert.deepEqual(routesOf([straight(16, 0), straight(16, 40)], [], true).map((r) => r.way), [-1, 1]);
  assert.deepEqual(routesOf([straight(16, 0), straight(16, 400)], []).map((r) => r.way), [0, 0]);
});
test("a one-way street only has traffic the way its line runs, whatever lies beside it", () => {
  const east = straight(9, 0), west = [9, 2000, 30, -2000, 30], both = straight(9, 300), bridge = [12, 2000, 0, 0, 2400, 0, 12], beside = [straight(16, 800), straight(16, 840)], one = new Set([east, west, bridge]);
  const routes = routesOf([east, west, both, ...beside], [bridge], false, one), long = routes.find((r) => r.total > 2100);
  // The bridge goes on where the first street ends.
  assert.ok(Math.abs(long.total - 2200) < 0.5 && long.way * on(long, 1000).dx > 0.99);
  assert.deepEqual(routes.filter((r) => r !== long).map((r) => r.way * on(r, 1000).dx), [-1, 0, 0, 0]);
  const t = city([east, west, both], { oneWay: new Set([east, west]) });
  t.drive(0.1);
  t.cars.forEach((c, i) => { const north = -t.solid[i].z; if (north < 100) assert.ok(north > 8 ? t.solid[i].sin < -0.99 : t.solid[i].sin > 0.99, "against the traffic"); });
  assert.ok([1, -1].every((way) => t.cars.some((c, i) => -t.solid[i].z > 100 && Math.sign(c.speed) === way)), "the last one goes both ways");
});
test("a two-way street doesn't go on into a one-way street", () => {
  const two = [9, 0, 0, 400, 0], one = [9, 400, 0, 800, 0];
  assert.equal(routesOf([two, one], [], false, new Set([one])).length, 2);
  assert.equal(routesOf([two, one], []).length, 1);
});
test("traffic goes around a square without a seam, and nobody circles in a small roundabout", () => {
  const around = (size) => [9, 0, 0, size, 0, size, size, 0, size, 0, 0], square = around(400), [r] = routesOf([square], [], false, new Set([square]));
  assert.ok(r.round && r.way === 1);
  let turn = 0;
  for (let s = -20; s < r.total + 20; s += 0.5) { const a = on(r, s), b = on(r, s + 0.5); assert.ok(Math.hypot(b.x - a.x, b.y - a.y) < 0.6, `a jump at ${s}`); turn = Math.max(turn, Math.abs(Math.atan2(a.dx * b.dy - a.dy * b.dx, a.dx * b.dx + a.dy * b.dy))); }
  assert.ok(turn < 0.2, `turns ${turn} at once`);
  const small = around(80); assert.equal(city([small], { oneWay: new Set([small]) }).cars.length, 0);
  assert.ok(city([square], { oneWay: new Set([square]) }).cars.length > 10);
});
test("a corner becomes a bend, and cars slow down for it", () => {
  const [r] = routesOf([[9, 0, 0, 400, 0, 400, 400]], []);
  let most = 0;
  for (let s = 1; s < r.total - 1; s += 0.5) { const a = on(r, s), b = on(r, s + 0.5); most = Math.max(most, Math.abs(Math.atan2(a.dx * b.dy - a.dy * b.dx, a.dx * b.dx + a.dy * b.dy))); assert.ok(Math.hypot(b.x - a.x, b.y - a.y) < 0.6); }
  assert.ok(most < 0.2, `turns ${most} at once`);
  assert.ok(limitAt(r, 20, 1) > 15 && limitAt(r, r.total / 2, 1) < 7 && limitAt(r, r.total / 2 - 20, 1) < 12);
  // Cars that go forward are on the right of the line, 2 m from its middle.
  const p = on(r, 50, 2.1); assert.ok(Math.abs(p.y + 2.1) < 0.01 && Math.abs(p.x - 50) < 0.1);
});
test("a bridge and its roads are one way, although they overlap", () => {
  const [r, ...rest] = routesOf([[16, 0, 0, 400, 0], [16, 800, 0, 1200, 0]], [[15.5, 360, 0, 12, 600, 0, 20, 840, 0, 12]]);
  assert.equal(rest.length, 0); assert.ok(Math.abs(r.total - 600) < 0.5, `${r.total}`);
  const heights = [100, 300, 500].map((s) => on(r, s).h);
  assert.ok(Number.isNaN(heights[0]) && heights[1] > 9 && Number.isNaN(heights[2]), heights.join());
});
test("the lights of a street also hold on the longer route", () => {
  const streets = [[16, 0, 0, 400, 0]], routes = routesOf(streets, [[15.5, -400, 0, 12, 0, 0, 12]]);
  const [stops] = stopsOn(routes, streets, [[{ at: 50, way: 1, first: true }]]);
  const p = on(routes[0], stops[0].at); assert.ok(Math.abs(p.x - 50) < 0.5 && p.dx * stops[0].way > 0.99);
});
test("cars in one lane never touch, also when they are drawn larger", () => {
  for (const size of [1, 2]) {
    const cars = Array.from({ length: 30 }, (_, i) => ({ points: [], total: 900, at: i * 30, speed: 9 + ((i * 7) % 6), now: 9, route: 0, front: i % 9 ? 2.2 : 3, back: i % 9 ? 2.2 : 13.7 })), lanes = lanesOf(cars);
    for (let i = 0; i < 90 * 30; i++) moveCars(cars, 1 / 30, null, lanes, undefined, size);
    const order = lanes[0];
    order.forEach((c, i) => { const next = order[(i + 1) % order.length], gap = (((next.at - c.at) % 900) + 900) % 900; assert.ok(gap > (c.front + next.back) * size + 0.3, `${gap.toFixed(1)} m between two cars`); });
    assert.ok(cars.every((c) => c.now > 1), "the lane keeps moving");
  }
});
test("brake lights come on when a car slows down, and go out again", () => {
  const car = { points: [], total: 400, at: 0, speed: 14, now: 14, route: 0 };
  car.clear = 8; for (let i = 0; i < 20; i++) moveCars([car], 1 / 60, null, []);
  assert.ok(car.brakes > 0.9);
  car.clear = undefined; for (let i = 0; i < 60; i++) moveCars([car], 1 / 60, null, []);
  assert.equal(car.brakes, 0);
});

const city = (roads, more = {}) => trafficOf({ streets: roads, further: [], decks: [], ground: () => 0, left: false, scene: new THREE.Scene(), uniforms: uniforms(), scale: { value: 1000 }, defines: {}, small: false, ...more });
test("traffic follows its lanes, and a trailer hangs on its truck", () => {
  const t = city([straight(16, 0, -5000, 5000), straight(16, 40, -5000, 5000)]);
  t.close(true); t.follow(new THREE.Vector3(0, 2, 0), new THREE.Vector3(60, 2, 0), 60);
  for (let i = 0; i < 40; i++) t.drive(1 / 20);
  assert.ok(t.cars.length > 100);
  t.cars.forEach((c, i) => { const b = t.solid[i], south = -b.z < 10; assert.ok(south ? b.sin > 0.99 : b.sin < -0.99, "against the traffic"); });
  const trailers = t.solid.slice(t.cars.length);
  assert.ok(trailers.length > 3);
  for (const b of trailers) { const near = Math.min(...t.cars.map((_, i) => Math.hypot(t.solid[i].x - b.x, t.solid[i].z - b.z))); assert.ok(near < 7.2, `a trailer is ${near.toFixed(1)} m from its truck`); }
  const drawn = t.drawn(); assert.ok(drawn.some((s) => s[0]), "the closest cars have every detail"); assert.ok(drawn.flat().reduce((a, b) => a + b, 0) < t.cars.length, "nobody draws what is behind the eye");
});
test("cars are twice their size from high above, and only there", () => {
  const seen = (distance, street) => { const scene = new THREE.Scene(), t = city([straight(9, 0)], { scene }); t.close(street); t.follow(new THREE.Vector3(0, distance, 0.1), new THREE.Vector3(), distance); t.drive(0.01); t.drive(0.01); const m = new THREE.Matrix4(); let size = 0; scene.traverse((o) => { if (o.isInstancedMesh && o.count && o.geometry.getAttribute("aTint")) { o.getMatrixAt(0, m); size = m.getMaxScaleOnAxis(); } }); return size; };
  assert.ok(Math.abs(seen(900, false) - 2) < 1e-6); assert.ok(seen(60, false) === 1); assert.ok(Math.abs(seen(900, true) - 1) < 1e-6);
});
test("a full street never asks for more copies than there is room for", () => {
  const group = new THREE.Group(), fleet = fleetOf([CARS.compact], { group, uniforms: uniforms(), defines: {}, counts: [300], small: false }), pose = { x: 0, y: 0, z: -20, turn: 0, pitch: 0, size: 1, tint: [1, 1, 1], roll: 0, steer: 0, brake: 0, door: 0, blink: 0, seed: 0.5, show: 1 };
  for (let k = 0; k < 6; k++) { fleet.begin(new THREE.Vector3(), new THREE.Vector3(0, 0, -1), 1000, 0.1); for (let i = 0; i < 300; i++) fleet.put(0, pose); fleet.end(); }
  const [near, mid, far, speck] = fleet.drawn()[0];
  assert.equal(near + mid + far + speck, 300); assert.ok(near === 14 && mid === 120, `${near} ${mid} ${far} ${speck}`);
});
test("nobody reads the screens of a bus in a mirror", () => {
  for (const kind of ["bus", "small", "van"]) for (const detail of [0, 1, 2]) {
    const g = BODIES[kind].shape(detail).build(), at = g.getAttribute("position"), out = g.getAttribute("normal"), word = g.getAttribute("aMove"), skin = g.getAttribute("aSkin"), index = g.getIndex();
    let screens = 0;
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => index.getX(i + k));
      if (skin.getW(a) !== MADE.display) continue;
      // For someone who looks at the screen, u grows to the right and v up.
      const n = new THREE.Vector3().fromBufferAttribute(out, a), right = new THREE.Vector3(0, 1, 0).cross(n), p = [a, b, c].map((k) => new THREE.Vector3().fromBufferAttribute(at, k)), u = [a, b, c].map((k) => word.getX(k)), v = [a, b, c].map((k) => word.getY(k));
      for (const [k, l] of [[0, 1], [1, 2], [0, 2]]) { if (Math.abs(u[k] - u[l]) > 1e-3 && Math.abs(v[k] - v[l]) < 1e-3) assert.ok((u[k] - u[l]) * right.dot(p[k].clone().sub(p[l])) > 0, `${kind} ${detail}: mirrored`); if (Math.abs(v[k] - v[l]) > 1e-3) assert.ok((v[k] - v[l]) * (p[k].y - p[l].y) > 0); }
      screens++;
    }
    assert.ok(screens > 1, `${kind} has no screen`);
  }
});
