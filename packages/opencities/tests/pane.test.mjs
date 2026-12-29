import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { AMONG, climbed, HIGHEST, LOWEST, standAt, windowOf } from "../src/engine/pane.ts";
import { blockOf } from "../src/engine/pick.ts";

const near = (a, b) => assert.ok(Math.hypot(...a.map((n, i) => n - b[i])) < 1e-9, `${a} instead of ${b}`);
const sees = ({ turn }, way) => new THREE.Vector3(...way).applyQuaternion(turn).toArray();
/** A house of 20 by 10 meters, whose middle is 100 m east and 50 m north of the center. */
const house = (id, x = 100, y = 50) => blockOf(id, [[-10, -5], [10, -5], [10, 5], [-10, 5]].map(([dx, dy]) => new THREE.Vector2(x + dx, y + dy)), 0, 8);

test("a camera looks where the phone points, and leans with it", () => {
  const north = windowOf({ ahead: [0, 1, 0], up: [0, 0, 1] }), side = windowOf({ ahead: [1, 0, 0], up: [0, 1, 0] }), over = windowOf({ ahead: [0, 0, 1], up: [0, -1, 0] });
  near(sees(north, [0, 0, -1]), [0, 0, -1]);
  near(sees(north, [0, 1, 0]), [0, 1, 0]);
  // To the east, with the phone on its side.
  near(sees(side, [0, 0, -1]), [1, 0, 0]);
  near(sees(side, [0, 1, 0]), [0, 0, -1]);
  // Straight up.
  near(sees(over, [0, 0, -1]), [0, 1, 0]);
});

test("someone over a house looks from above its roof, or from beside it", () => {
  const top = (s) => s.high, free = standAt(0, 0, [house("w1")], top);
  assert.deepEqual(free, { roof: -Infinity, beside: null });
  // Three meters from the wall in the north, which is toward a smaller z.
  const { roof, beside } = standAt(100, -52, [house("w1")], top);
  assert.equal(roof, 11);
  near([beside.x, beside.z], [100, -56.5]);
  // With a neighbor on that side, the way out is another one.
  const walls = [house("w1"), house("w2", 100, 60)], out = standAt(100, -52, walls, top).beside;
  assert.ok(!(Math.abs(out.x - 100) < 10 && out.z < -45), `${out.x}, ${out.z} is in a house`);
});

test("the height goes up and down by steps, from the eyes to over the town", () => {
  assert.equal(climbed(28), 28);
  assert.equal(climbed(28, 1.5), 42);
  assert.equal(climbed(300, 1.5), HIGHEST);
  assert.equal(climbed(2, 1 / 1.5), LOWEST);
  // From a roof that is higher than that: on up from there, and down beside the house.
  assert.equal(climbed(28, 1.5, 40), 60);
  assert.ok(climbed(28, 1 / 1.5, 40) < AMONG);
  assert.equal(climbed(28, 1, 40), 28);
});
