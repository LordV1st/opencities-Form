import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { streetsOf } from "../src/engine/explore/streets.ts";

/** The corners of the sidewalks and of the asphalt of one straight street, 6 m wide, on a given ground. */
const drawn = (ground, rough) => {
  const scene = new THREE.Scene();
  streetsOf(scene, [[6, -100, 0, 100, 0]], [], ground, { defines: {}, uniforms: {} }, false, [], rough).follow(0, 0);
  return scene.children.map((m) => { const p = m.geometry.getAttribute("position"); return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]); });
};

test("a sidewalk ends where a bank starts", () => {
  const wide = (corners) => [Math.min(...corners.map((p) => p[2])), Math.max(...corners.map((p) => p[2]))];
  assert.deepEqual(wide(drawn(() => 0)[0]), [-7, 7]);
  // A bank rises steeply 4.5 m north of the middle.
  const [north, south] = wide(drawn((x, z) => Math.max(0, -z - 4.5) * 1.5)[0]);
  assert.ok(north > -5.6 && north < -3.4, `${north}`); assert.equal(south, 7);
});

test("a street rises to finer ground that would come through it", () => {
  // A small hump between the corners of the street.
  const hump = (x, z) => Math.max(0, 0.12 - Math.hypot(x - 1.75, z - 0.75) * 0.1), high = (rough) => Math.max(...drawn(hump, rough)[1].map((p) => p[1]));
  assert.ok(high(true) > high(false) + 0.03);
  assert.ok(high(true) < 0.4);
});
