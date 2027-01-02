import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { sunPathOf } from "../src/engine/sunpath.ts";

/** A day on which the sun goes from east over south to west, 40 degrees high at noon. */
const way = (high) => Array.from({ length: 13 }, (_, i) => ({ up: Math.sin((i / 12) * Math.PI) * high, toward: 90 + i * 15 }));
const DAY = { path: way(40), hours: [{ up: 0, toward: 90, name: "06:00" }, { up: 40, toward: 180, name: "12" }, { up: 28, toward: 225 }, { up: 0, toward: 270, name: "18:00" }], year: [way(61), way(14)], winds: ["N", "E", "S", "W"] };
const SCREEN = { width: 800, height: 400, roams: false };
/** The sun over a plain that lies 5 m high, seen from 100 m away. */
function made() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 2, 0.1, 5000), look = new THREE.Vector3(30, 5, -20);
  camera.position.set(30, 65, 60); camera.lookAt(look); camera.updateMatrixWorld();
  // As the page measures it: how many pixels a meter has that is one meter away.
  const scale = { value: 400 / (2 * Math.tan((20 * Math.PI) / 180)) };
  return { scene, camera, look, scale, sun: sunPathOf({ scene, ground: () => 5, still: true, wake() {}, scale, dense: () => 1 }) };
}

test("on the map it stands on the ground in the middle of the free part, as large as there is room", () => {
  const { sun, camera, look, scale } = made();
  sun.show(DAY, { up: 30, toward: 180 }, { middle: 0.5, room: 0.8 });
  sun.step(0.02, camera, look, SCREEN);
  const { at, far } = sun.status();
  assert.ok(Math.hypot(at[0] - 30, at[1] - 5, at[2] + 20) < 0.01, `${at}`);
  // Its ring takes the same share of the screen from any distance.
  const across = (2 * far * scale.value) / 100;
  assert.ok(across > 200 && across < 320, `${across} pixels`);
  // With a sheet over the lower half, it moves up and gets smaller.
  sun.show(DAY, { up: 30, toward: 180 }, { middle: 0.25, room: 0.4 });
  sun.step(0.02, camera, look, SCREEN);
  assert.ok(sun.status().at[2] < -30, "it moves away from the sheet");
  // From close to the ground the middle of that part is sky. It stays around what people look at, just far enough up for its whole ring.
  camera.position.set(30, 30, 80); camera.lookAt(look); camera.updateMatrixWorld();
  sun.step(0.02, camera, look, SCREEN);
  const low = sun.status(), edge = new THREE.Vector3(low.at[0], low.at[1], low.at[2] + low.far).project(camera);
  assert.ok(low.at[2] < -20 && low.at[2] > -400, `${low.at}`); assert.ok(0.5 - edge.y / 2 < 0.45, `the ring ends at ${0.5 - edge.y / 2}`);
  sun.dispose();
});

test("for whoever walks it is at the sky around them, behind the houses", () => {
  const { sun, camera, look } = made();
  sun.show(DAY, { up: 30, toward: 180 });
  sun.step(0.02, camera, look, { ...SCREEN, roams: true });
  assert.deepEqual(sun.status().at, camera.position.toArray()); assert.ok(sun.status().far > 1000);
  // South is where z grows. The air lifts the sun by less than two minutes of arc here, which is 0.0005 of its way.
  const [x, y, z] = sun.status().sun;
  assert.ok(Math.abs(x) < 1e-9 && y > 0.5 && y - 0.5 < 5e-4 && z > 0.86);
  sun.dispose();
});

test("another time of the same day draws nothing anew, and in the end nothing is left", () => {
  const { sun, scene } = made();
  sun.show(DAY, { up: 30, toward: 180 });
  const [group] = scene.children, shapes = group.children.map((m) => m.geometry);
  assert.equal(shapes.length, 6);
  sun.show(DAY, { up: 20, toward: 230 });
  assert.deepEqual(group.children.map((m) => m.geometry), shapes);
  sun.show({ ...DAY }, { up: 20, toward: 230 });
  assert.equal(group.children.length, 6); assert.notEqual(group.children[0].geometry, shapes[0]);
  for (const { geometry } of group.children) for (const { array } of Object.values(geometry.attributes)) assert.ok(array.every(Number.isFinite));
  sun.dispose();
  assert.equal(scene.children.length, 0);
});
