// node --test packages/opencities/tests/streams.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { streamsOf } from "../src/engine/streams.ts";

/** Two places, one 10 km to the east and one 20 km to the north, and a few spots in the city. Latitude and longitude are meters here. */
const CITY = [[0, 0], [300, -200], [-400, 100]], LIST = [
  { id: "near", at: [0, 10_000], wide: 500, name: "Near", flows: [{ color: "#ff0000", into: true, spots: CITY }, { color: "#0000ff", into: false, spots: CITY.slice(1) }] },
  { id: "far", at: [20_000, 0], wide: 500, name: "Far", flows: [{ color: "#0000ff", into: false, spots: CITY.slice(0, 1) }] },
];
const made = (still = false) => {
  const scene = new THREE.Scene(), tags = [], taps = [];
  const streams = streamsOf({ list: LIST, scene, ground: (x) => x / 1000, uniforms: { uNight: { value: 1 } }, scale: { value: 800 }, dense: () => 2, spot: ([lat, lon]) => [lon, -lat], still, wake() {}, tag: (text, at, tap) => { const tag = { text, at, tap }; tags.push(tag); return tag; }, untag: (tag) => tags.splice(tags.indexOf(tag), 1), tap: (id) => taps.push(id) });
  return { streams, scene, tags, taps, seen: () => streams.status().all.map((s) => Math.round(s.seen * 100) / 100), get: (name, i) => { const a = scene.children[0].geometry.getAttribute(name); return Array.from({ length: a.itemSize }, (_, k) => Math.round(a.getComponent(i, k) * 100) / 100); } };
};

test("there is one light for each of them, from a spot in the city to one around its place", () => {
  const { streams, scene, get } = made();
  assert.equal(streams.status().lights, 6);
  assert.equal(scene.children[0].geometry.instanceCount, 6);
  assert.deepEqual(get("aCity", 1), [-200, 3.8, -300], "4 m over the ground");
  assert.deepEqual([0, 3, 5].map((i) => get("aInk", i)), [[1, 0, 0], [0, 0, 1], [0, 0, 1]]);
  assert.deepEqual([0, 3, 5].map((i) => get("aTrip", i).slice(2)), [[0, 1], [0, 0], [1, 0]], "the place, and whether it goes into the city");
  for (let i = 0; i < 5; i++) { const [x, , z] = get("aPlace", i); assert.ok(Math.hypot(x - 10_000, z) <= 500, `${i}`); }
  // Three lights share the round, so one starts in each third of it.
  assert.deepEqual([0, 1, 2].map((i) => Math.floor(get("aTrip", i)[0] * 3)), [0, 1, 2]);
  assert.ok(get("aTrip", 5)[1] > get("aTrip", 0)[1], "the way to a place farther away takes longer");
});

test("they come into sight, and they are gone once they have faded", () => {
  const { streams, scene, tags, seen } = made();
  assert.deepEqual(tags.map((t) => t.text), ["Near", "Far"]);
  assert.equal(streams.step(0.35, 0.35), true);
  assert.deepEqual(seen(), [0.5, 0.5]);
  streams.step(9, 1);
  assert.deepEqual(seen(), [1, 1]);
  tags.unshift({ text: "a pin of someone else" });
  streams.leave(); streams.leave();
  assert.deepEqual(tags.map((t) => t.text), ["a pin of someone else"], "their names go at once, and only theirs");
  assert.equal(streams.step(0.1, 0.1), true);
  assert.equal(streams.step(9, 1), false);
  streams.dispose();
  assert.equal(scene.children.length, 0);
});

test("the chosen stream stands out, with its name before all others", () => {
  const { streams, tags, taps, seen } = made(), first = () => [...tags].sort((a, b) => b.fame - a.fame)[0].text;
  streams.step(9, 1);
  assert.equal(first(), "Near", "it has the most lights");
  assert.equal(streams.choose("far"), "far");
  streams.step(9, 1);
  assert.deepEqual([streams.chosen, seen(), first()], ["far", [0.12, 1], "Far"]);
  streams.choose(null); streams.step(9, 1);
  assert.deepEqual([streams.chosen, seen(), first()], [null, [1, 1], "Near"]);
  tags[1].tap();
  assert.deepEqual(taps, ["far"]);
});

test("they fade before they turn around", () => {
  const { streams, seen } = made(), back = () => streams.status().back;
  streams.step(9, 1);
  streams.turn(true); streams.step(0.35, 0.35);
  assert.deepEqual([back(), seen()], [false, [0.5, 0.5]]);
  streams.step(9, 1);
  assert.equal(back(), true);
  streams.step(9, 1);
  assert.deepEqual(seen(), [1, 1]);
});

test("without movement they are there at once and stand still", () => {
  const { streams, seen } = made(true);
  streams.step(0.016, 0);
  assert.deepEqual([seen(), streams.status().time], [[1, 1], 0]);
  streams.turn(true); streams.step(0.016, 0); streams.step(0.016, 0);
  assert.deepEqual([streams.status().back, seen()], [true, [1, 1]]);
});

test("each way keeps to its right, and a tap beside a stream finds it, but not where all of them meet", () => {
  const { streams } = made(true), camera = new THREE.PerspectiveCamera(50, 2, 1, 100_000);
  streams.step(0, 0);
  // From high above the middle of the way to the east, where the arch is 1200 m over the ground.
  camera.position.set(5000, 5000, 1); camera.lookAt(5000, 0, 0); camera.updateMatrixWorld();
  const under = (south, slack = 3) => { const { x, y } = new THREE.Vector3(5000, 1205, south).project(camera); return streams.under((x * 0.5 + 0.5) * 800, (0.5 - y * 0.5) * 400, camera, 800, 400, slack)?.id ?? null; };
  assert.deepEqual([under(101), under(-101)], ["near", "near"], "those who go east to the south, those who come to the north");
  assert.deepEqual([under(0), under(130), under(300)], [null, "near", null], "nothing between them, and a finger may miss them a little");
  // Whoever looks at the houses in the city, or comes close to the lights, chooses houses.
  camera.position.set(0, 5000, 1); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  assert.equal(streams.under(400, 200, camera, 800, 400, 9), null);
  camera.position.set(5000, 2000, 102); camera.lookAt(5000, 0, 101); camera.updateMatrixWorld();
  assert.equal(under(101), null);
  camera.position.set(5000, 5000, 102); camera.updateMatrixWorld();
  assert.equal(under(101), "near");
  streams.leave();
  assert.equal(under(101), null);
});
