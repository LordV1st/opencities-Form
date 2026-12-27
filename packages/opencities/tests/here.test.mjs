import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { hereOf, swing } from "../src/engine/here.ts";

const near = (is, should, off = 1e-6) => assert.ok(Math.abs(is - should) < off, `${is} instead of ${should}`);
const markIn = (scene, still = false) => hereOf({ ground: (x) => x / 10, scene, spot: ([lat, lon]) => [lon, -lat], dense: () => 2, still });

test("a turn takes the shorter way around", () => {
  near(swing(0.1, -0.1), -0.2);
  near(swing(3, -3), 2 * Math.PI - 6);
  near(swing(-3 + 8 * Math.PI, 3), 6 - 2 * Math.PI);
});

test("the mark starts at the first spot, glides to the next and stands on the ground", () => {
  const scene = new THREE.Scene(), mark = markIn(scene);
  mark.step(0.02, 300);
  assert.equal(scene.children.length, 0);
  mark.set({ at: [50, 100], accuracy: 12, facing: null });
  mark.step(0.02, 300);
  assert.deepEqual(mark.now, { x: 100, z: -50, facing: null });
  near(scene.children[0].position.y, 10.5);
  mark.set({ at: [50, 200], accuracy: 12, facing: null });
  mark.step(0.02, 300);
  assert.ok(mark.now.x > 100 && mark.now.x < 110);
  for (let i = 0; i < 300; i++) mark.step(0.05, 300);
  near(mark.now.x, 200, 0.01);
  mark.remove();
  assert.equal(scene.children.length, 0);
});

test("the direction appears at once and then turns past north the short way", () => {
  const mark = markIn(new THREE.Scene()), degrees = () => (mark.now.facing * 180) / Math.PI;
  mark.set({ at: [0, 0], accuracy: 5, facing: 350 });
  mark.step(0.02, 300);
  near(degrees(), 350);
  mark.set({ at: [0, 0], accuracy: 5, facing: 10 });
  for (let i = 0; i < 20; i++) { mark.step(0.02, 300); assert.ok(degrees() >= 350 && degrees() <= 370); }
  for (let i = 0; i < 300; i++) mark.step(0.05, 300);
  near(degrees(), 370, 0.01);
});

test("without motion the mark jumps", () => {
  const mark = markIn(new THREE.Scene(), true);
  mark.set({ at: [0, 0], accuracy: 5, facing: 0 });
  mark.set({ at: [0, 80], accuracy: 5, facing: 90 });
  mark.step(0.02, 300);
  near(mark.now.x, 80);
  near(mark.now.facing, Math.PI / 2);
});
