import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera } from "three";
import { motionResolution } from "../src/engine/motion-resolution.ts";

test("the first view is sharp, then a pan and a turn extend the same low-resolution interval", () => {
  const ratio = motionResolution(), camera = new PerspectiveCamera();
  camera.position.set(100, 50, 20);
  assert.equal(ratio(camera, 0, 2), 2);
  camera.position.x += 1;
  assert.equal(ratio(camera, 16, 2), 1);
  camera.rotateY(0.01);
  assert.equal(ratio(camera, 180, 2), 1);
  camera.position.y += 0.001;
  assert.equal(ratio(camera, 379, 2), 1);
  assert.equal(ratio(camera, 380, 2), 2);
});

test("zooming lowers desktop resolution without upscaling low-density displays", () => {
  const ratio = motionResolution(), camera = new PerspectiveCamera();
  assert.equal(ratio(camera, 0, 1), 1);
  camera.position.z += 10;
  assert.equal(ratio(camera, 20, 1), 0.75);
  assert.equal(ratio(camera, 40, 0.5), 0.5);
  assert.equal(ratio(camera, 240, 1.5), 1.5);
});
