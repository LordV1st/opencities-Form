import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { roofPaintOf } from "../src/engine/roof-paint.ts";

const uniforms = { uFar: { value: 5000 }, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) } };
const painted = (scene = new THREE.Scene(), still = true) => roofPaintOf({ scene, uniforms, still, wake: () => {} });
const box = (x, y, wide, high = wide) => [x, y, x + wide, y, x + wide, y + high, x, y + high];
/** A house with a gable whose ridge runs from west to east, and a flat house with a hole in its roof further east. */
const ROOFS = { houses: [0, 0, 1], colors: ["#fde725", null, "#440154"], pieces: [
  { roof: 0, up: 5, east: 0, north: 1, rings: [box(0, 0, 10, 5)] },
  { roof: 1, up: 15, east: 0, north: -1, rings: [box(0, 5, 10, 5)] },
  { roof: 2, up: 4, east: 0, north: 0, rings: [box(1000, 0, 10), [1004, 4, 1004, 6, 1006, 6, 1006, 4]] },
] };
const solid = (x, y, wide, top) => ({ id: "w1", ring: [[x, y], [x + wide, y], [x + wide, y + wide], [x, y + wide]].map((c) => new THREE.Vector2(...c)), box: new THREE.Box3(new THREE.Vector3(x, 0, -y - wide), new THREE.Vector3(x + wide, top, -y)) });
/** A look straight down at a spot, or from a point toward it. */
const down = (x, y, from = [x, 100, y]) => { const o = new THREE.Vector3(from[0], from[1], -from[2]); return new THREE.Ray(o, new THREE.Vector3(x, 0, -y).sub(o).normalize()); };
const meshes = (scene) => scene.children[0].children;

test("every piece lies on its own side of the roof, and a hole stays open", () => {
  const scene = new THREE.Scene(), paint = painted(scene);
  paint.show(ROOFS);
  while (paint.step(0, 0, 0));
  assert.deepEqual(paint.status(), { pieces: 3, squares: 2, made: 2, on: 1 });
  const [near, far] = meshes(scene).map((m) => m.geometry), at = near.getAttribute("position");
  for (let i = 0; i < at.count; i++) assert.equal(at.getY(i), Math.min(5 - at.getZ(i), 15 + at.getZ(i)), "the corners are on the gable");
  const p = far.getAttribute("position"), index = far.index.array, [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
  let size = 0;
  for (let i = 0; i < index.length; i += 3) size += new THREE.Triangle(a.fromBufferAttribute(p, index[i]), b.fromBufferAttribute(p, index[i + 1]), c.fromBufferAttribute(p, index[i + 2])).getArea();
  assert.ok(Math.abs(size - 96) < 1e-3, `${size}`);
});

test("every shape is made again after the graphics chip lost it", () => {
  const scene = new THREE.Scene(), paint = painted(scene), corners = () => meshes(scene).map((m) => m.geometry.getAttribute("position"));
  paint.show(ROOFS);
  while (paint.step(0, 0, 0));
  // The page lets go of its own copy once the chip has one.
  for (const c of corners()) c.onUploadCallback();
  assert.ok(corners().every((c) => !c.array));
  paint.again();
  while (paint.step(0, 0, 0));
  assert.equal(paint.status().made, 2);
  assert.ok(corners().every((c) => c.array.length));
});

test("the nearest roofs come first", () => {
  const scene = new THREE.Scene(), paint = painted(scene), clock = performance.now;
  paint.show(ROOFS);
  let now = 0;
  performance.now = () => (now += 4);
  try { assert.equal(paint.step(0, 1000, 0), true); } finally { performance.now = clock; }
  meshes(scene)[0].geometry.computeBoundingBox();
  assert.ok(meshes(scene)[0].geometry.boundingBox.min.x >= 1000);
});

test("a tap finds the roof it hits, or the nearest one of the house in front", () => {
  const paint = painted(), house = solid(0, 0, 10, 10);
  paint.show(ROOFS);
  assert.equal(paint.under(down(5, 2), house), 0);
  assert.equal(paint.under(down(5, 8), house), 1);
  assert.equal(paint.under(down(1002, 2), solid(1000, 0, 10, 4)), 2);
  // From the south, the wall is in front.
  assert.equal(paint.under(down(5, 0.1, [5, 2, -50]), house), 0);
  // Another house hides the roof behind it.
  assert.equal(paint.under(down(5, 2, [5, 30, -60]), solid(0, -30, 10, 25)), null);
  assert.equal(paint.under(down(500, 500), solid(495, 495, 10, 5)), null);
});

test("a house without a roof of its own doesn't get the one next door", () => {
  const paint = painted();
  paint.show(ROOFS);
  // A garage that shares a wall with the house, which starts at 0.
  const garage = solid(-4, 0, 4, 3);
  assert.equal(paint.under(down(-2, 2), garage), null);
  assert.equal(paint.under(down(-0.3, 2, [-0.3, 2, -50]), garage), null);
  // A part of a building without a piece of its own takes one from the rest of it.
  assert.equal(paint.under(down(-2, 2), garage, [garage, solid(0, 0, 10, 10)]), 0);
});

test("a roof without a color is out of sight, but a tap still finds it", () => {
  const scene = new THREE.Scene(), paint = painted(scene);
  paint.show(ROOFS);
  while (paint.step(0, 0, 0));
  const shapes = meshes(scene).map((m) => m.geometry);
  const { data } = meshes(scene)[0].material.uniforms.uColors.value.image;
  assert.deepEqual([...data.slice(0, 3)], [0xfd, 0xe7, 0x25]);
  assert.ok(data[3] > 0 && data[7] === 0 && data[11] > 0);
  assert.equal(paint.under(down(5, 8), solid(0, 0, 10, 10)), 1);
  paint.show({ ...ROOFS, colors: ["#ffffff", "#ffffff", null] });
  assert.equal(meshes(scene)[0].material.uniforms.uColors.value.image.data[7] > 0, true);
  assert.deepEqual(meshes(scene).map((m) => m.geometry), shapes, "other colors don't need other shapes");
});

test("no shape gets so big that making it stops the picture, and a tap still finds everything", () => {
  const scene = new THREE.Scene(), paint = painted(scene), many = Array.from({ length: 700 }, (_, i) => ({ roof: i, up: 5, east: 0, north: 0, rings: [box((i % 70) * 11, Math.floor(i / 70) * 11, 10)] }));
  paint.show({ pieces: many, houses: many.map((_, i) => i), colors: many.map(() => "#fde725") });
  while (paint.step(0, 0, 0));
  assert.equal(meshes(scene).length, 3);
  for (const i of [0, 299, 300, 699]) { const [x, y] = many[i].rings[0]; assert.equal(paint.under(down(x + 5, y + 5), solid(x, y, 10, 5)), i); assert.equal(paint.under(down(x + 5, y + 5), null), i); }
});

test("a line stands around the chosen roof and the others of its house, until the roofs go", () => {
  const scene = new THREE.Scene(), paint = painted(scene);
  paint.show(ROOFS);
  while (paint.step(0, 0, 0));
  paint.choose(0);
  assert.equal(paint.chosen, 0);
  const frame = meshes(scene).at(-1).geometry;
  frame.computeBoundingBox();
  assert.ok(frame.boundingBox.min.z < -9.9 && frame.boundingBox.max.x < 11, "both sides of the gable, and not the house next to it");
  paint.choose(2);
  assert.equal(meshes(scene).length, 3, "one line at a time");
  paint.show(null);
  assert.equal(paint.chosen, null);
  assert.equal(paint.under(down(5, 2), null), null);
});

test("the shapes go when nobody sees them, and come back", () => {
  const scene = new THREE.Scene(), paint = painted(scene, false);
  paint.show(ROOFS);
  while (paint.step(0.1, 0, 0));
  for (let i = 0; i < 10; i++) paint.step(0.1, 0, 0);
  assert.deepEqual(paint.status(), { pieces: 3, squares: 2, made: 2, on: 1 });
  let freed = 0;
  for (const m of meshes(scene)) m.geometry.addEventListener("dispose", () => freed++);
  paint.show(null);
  paint.step(0.1, 0, 0);
  assert.equal(freed, 0, "they fade out first");
  for (let i = 0; i < 10; i++) paint.step(0.1, 0, 0);
  assert.equal(freed, 2);
  assert.equal(meshes(scene).length, 0);
  paint.show(ROOFS);
  while (paint.step(0.1, 0, 0));
  assert.equal(paint.status().made, 2);
  paint.dispose();
  assert.equal(scene.children.length, 0);
});
