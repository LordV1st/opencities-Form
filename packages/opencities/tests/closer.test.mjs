import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { clearFor } from "../src/engine/pick.ts";
import { around, closerOf, crownsNear, eyeOf, hiddenFrom, leave, raised, sideAt, thingsAt, wayOut } from "../src/engine/closer.ts";

const flat = () => 0, vec = (x, y, z) => new THREE.Vector3(x, y, z), near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
/** Where a spot is on the screen of a view, across and up, each by its distance. */
const onScreen = (v, spot) => {
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 9000);
  camera.position.copy(eyeOf(v)); camera.lookAt(v.x, v.y, v.z); camera.updateMatrixWorld();
  const { x, y } = spot.clone().project(camera);
  return [x, y];
};
/** A house from one corner to the other, `high` meters tall. */
const house = (x, z, wide, high) => {
  const ring = [[x, -z], [x + wide, -z], [x + wide, -z - wide], [x, -z - wide]].map(([a, b]) => new THREE.Vector2(a, b));
  return { id: "w1", ring, low: 0, high, box: new THREE.Box3(vec(x, 0, z), vec(x + wide, high, z + wide)) };
};
const view = { x: 0, y: 1, z: 0, angle: 0, rise: 0.3, distance: 7 };

test("what people point at stays where it is while they zoom", () => {
  const from = { x: 10, y: 40, z: -5, angle: 0.7, rise: 0.5, distance: 300 }, spot = vec(60, 2, 30), before = onScreen(from, spot);
  for (const by of [0.5, 0.1, 1.8]) {
    const to = around(from, spot, by);
    onScreen(to, spot).forEach((n, i) => near(n, before[i], 1e-5));
    near(eyeOf(to).distanceTo(spot), eyeOf(from).distanceTo(spot) * by, 1e-6);
  }
});

test("the view looks at something near the ground, and the camera doesn't notice", () => {
  const from = { x: 0, y: 40, z: 0, angle: 0, rise: 0.4, distance: 200 }, spot = vec(3, 1, -40), free = around(from, spot, 0.1), kept = around(from, spot, 0.1, from, () => [0.3, 5]);
  assert.ok(kept.y <= 5.0001 && kept.y >= 0.2999);
  assert.ok(eyeOf(free).distanceTo(eyeOf(kept)) < 1e-6);
});

test("a camera that would be too low goes straight up", () => {
  const up = raised(view, 12), was = eyeOf(view), is = eyeOf(up);
  near(is.y, 12); near(is.x, was.x); near(is.z, was.z);
  assert.equal(raised(view, 1), view);
});

test("houses, hills and leaves hide a spot, but not its own house or tree", () => {
  const spot = vec(0, 1, 0), side = { angle: 0, rise: 0.3 }, bare = { solids: [], crowns: [], ground: flat, seen: vec(0, 0, 1) };
  assert.equal(hiddenFrom(spot, side, 100, bare), 0);
  assert.equal(hiddenFrom(spot, side, 100, { ...bare, solids: [house(-5, 20, 10, 15)] }), 1000);
  assert.equal(hiddenFrom(spot, side, 15, { ...bare, solids: [house(-5, 20, 10, 15)] }), 0);
  assert.equal(hiddenFrom(spot, side, 100, { ...bare, ground: (x, z) => (z > 30 ? 40 : 0) }), 1000);
  const trees = Int16Array.from([0, -40, 120]), [crown] = crownsNear(trees, flat, 0, 0, 160);
  near(crown.z, 20); near(crown.y, 7.2);
  const leaves = hiddenFrom(spot, side, 100, { ...bare, crowns: [crown] });
  assert.ok(leaves > 1 && leaves < 15, `${leaves} m`);
  const own = thingsAt(vec(0, 6, 20), [house(-5, 15, 10, 15)], trees, flat);
  assert.equal(own.solids.length + own.crowns.length, 0);
});

test("crowns are as wide as the map draws them, and a station under a tree only has its leaves above it", () => {
  // The same tree twice. Its place in the list makes it wider or slimmer.
  const trees = Int16Array.from([0, 0, 112, 0, 0, 112, 0, 0, 0]), wide = crownsNear(trees, flat, 0, 0, 160).map((c) => (c.wide - 0.8) / (11.2 * 0.56));
  assert.equal(wide.length, 2);
  wide.forEach((w, k) => near(w, 0.85 + 0.4 * ((((k * 3 * 0.137) % 1) * 17.3) % 1)));
  const post = vec(0, 1.2, 1.9), what = thingsAt(post, [], trees.slice(0, 3), flat);
  assert.equal(what.crowns.length, 1);
  assert.equal(hiddenFrom(post, { angle: 0, rise: 0.4 }, 100, what), 0);
  assert.ok(hiddenFrom(post, { angle: Math.PI, rise: 0.8 }, 100, what) > 2);
});

test("the way out is free, and no steeper or farther around than it has to be", () => {
  const spot = vec(0, 1, 0), side = { angle: 0, rise: 0.3 };
  assert.deepEqual(wayOut(spot, side, thingsAt(spot, [], null, flat)), side);
  const what = thingsAt(spot, [house(-5, 20, 10, 15)], null, flat), way = leave(spot, side, 7, what);
  assert.equal(hiddenFrom(spot, way.to, 160, what), 0);
  assert.ok(way.to.rise < 0.9 && Math.abs(way.to.angle) < 1.1);
  for (let far = 7; far < 200; far *= 1.1) assert.equal(hiddenFrom(spot, sideAt(way, far), far, what), 0, `hidden from ${far} m`);
  assert.deepEqual(sideAt(way, 7), side); assert.deepEqual(sideAt(way, 500), way.to);
  assert.deepEqual(wayOut(spot, side, what, 15), side, "from in front of the house nothing is in the way"); assert.notDeepEqual(wayOut(spot, side, what, 60), side);
});

const spotNow = (spot) => (typeof spot === "function" ? spot() : spot)?.clone() ?? null;
/** A map that only knows its view. What it finds can change, as a function. */
const mapOf = (start, { solids = [], found = null, chosen = null, closest = 2 } = {}) => {
  let now = { ...start };
  const asked = [], map = { closest, farthest: 9000, up: 40, ground: flat, stance: () => ({ ...now }), go: (to) => { now = { ...to, distance: Math.max(0.5, to.distance) }; }, found: (at) => { asked.push(at); return spotNow(found); }, chosen: () => spotNow(chosen), things: () => ({ walls: solids, trees: null }) };
  return { asked, zoom: closerOf(map), get now() { return now; }, move: (to) => { now = { ...now, ...to }; } };
};

test("zooming in ends 2 meters from what people point at, and out again it is still there", () => {
  const spot = vec(20, 1, 10), m = mapOf({ x: 0, y: 40, z: 0, angle: 0, rise: 0.6, distance: 400 }, { found: spot }), at = [100, 100];
  for (let i = 0; i < 60; i++) m.zoom.zoom(0.8, at);
  assert.equal(m.asked.length, 1);
  near(eyeOf(m.now).distanceTo(spot), 2, 1e-6);
  for (let i = 0; i < 30; i++) m.zoom.zoom(1.25);
  onScreen(m.now, spot).forEach((n) => assert.ok(Math.abs(n) < 1));
  assert.ok(m.now.distance > 250 && m.now.y > 5);
});

test("people can read what lies on the ground, where a page lets them come half a meter close", () => {
  const spot = vec(0, 0.04, 0);
  for (const distance of [0.5, 1.4, 6]) {
    const m = mapOf({ x: 0, y: 0.04, z: 0, angle: 1, rise: 1.25, distance }, { chosen: spot, closest: 0.5 });
    let last = Infinity;
    for (let i = 0; i < 20; i++) { m.zoom.zoom(0.8); const far = eyeOf(m.now).distanceTo(spot); assert.ok(far <= Math.max(last, 0.58), `${far} m after ${last} m`); last = far; }
    near(last, 0.5, 0.08);
  }
});

test("moving away from a charging station goes around the house in between, and back the same way", () => {
  // The post stands a little above the middle of the view.
  const post = vec(0, 1.8, 0), m = mapOf(view, { solids: [house(-5, 20, 10, 15)], chosen: post }), what = thingsAt(post, [house(-5, 20, 10, 15)], null, flat);
  for (let i = 0; i < 12; i++) {
    m.zoom.zoom(1.4);
    const to = eyeOf(m.now).sub(post);
    assert.equal(clearFor(new THREE.Ray(post, to.clone().normalize()), what.solids) > to.length(), true, `hidden from ${to.length()} m`);
    onScreen(m.now, post).forEach((n) => assert.ok(Math.abs(n) < 0.4));
  }
  for (let i = 0; i < 12; i++) m.zoom.zoom(1 / 1.4);
  near(m.now.rise, view.rise, 0.01); near(m.now.angle, view.angle, 0.01);
  assert.equal(m.asked.length, 0);
});

test("after a drag, people look at something else", () => {
  const m = mapOf({ ...view, distance: 30 }, { found: vec(1, 0, 1) });
  m.zoom.zoom(0.8, [1, 1]); m.zoom.zoom(0.8, [1, 1]);
  assert.equal(m.asked.length, 1);
  m.move({ x: 50 }); m.zoom.zoom(0.8, [1, 1]);
  assert.equal(m.asked.length, 2);
  // Fingers that pull the map along still hold the same spot.
  m.zoom.along(() => m.move({ x: 51 })); m.zoom.zoom(0.8, [1, 1]);
  assert.equal(m.asked.length, 2);
  m.zoom.begin(); m.zoom.zoom(0.9, [5, 5]);
  assert.equal(m.asked.length, 3);
});

test("far off, only the direction counts", () => {
  const m = mapOf({ ...view, distance: 100 }, { found: vec(0, 0, -6000) }), was = eyeOf(m.now);
  m.zoom.zoom(0.8, [1, 1]);
  assert.ok(eyeOf(m.now).distanceTo(was) < 70);
});

test("a tile roof hides what is behind it, and nothing that lies on it", () => {
  const low = { ...house(-5, 20, 10, 5), ridge: 3 }, side = { angle: 0, rise: 0.3 }, behind = vec(0, 1, 0), on = vec(0, 6.5, 25);
  // Over the eaves the way would be free, and the ridge is still in between.
  assert.ok(wayOut(behind, side, thingsAt(behind, [low], null, flat)).rise > wayOut(behind, side, thingsAt(behind, [house(-5, 20, 10, 5)], null, flat)).rise);
  assert.deepEqual(wayOut(on, side, thingsAt(on, [low], null, flat)), side);
});

test("up close, people come to what is beside the first thing too, and to what they just chose", () => {
  let found = vec(0, 1, 0), chosen = null;
  const m = mapOf({ ...view, distance: 5 }, { found: () => found, chosen: () => chosen });
  m.zoom.zoom(0.9, [1, 1]); found = vec(1.8, 1, 0); m.zoom.begin();
  for (let i = 0; i < 20; i++) m.zoom.zoom(0.8, [1, 1]);
  near(eyeOf(m.now).distanceTo(found), 2, 1e-6);
  chosen = vec(-3, 1, 0); m.zoom.forget();
  for (let i = 0; i < 20; i++) m.zoom.zoom(0.8);
  near(eyeOf(m.now).distanceTo(chosen), 2, 1e-6);
});
