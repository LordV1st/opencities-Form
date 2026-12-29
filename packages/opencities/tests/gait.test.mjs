import assert from "node:assert/strict";
import test from "node:test";
import { airPace, footPace, keyShare, soft, STRAIGHT } from "../src/engine/explore/gait.ts";

test("the first half of the way on the stick walks, and all of it runs", () => {
  assert.ok(footPace(0.16) < 1.3, `${footPace(0.16)}`);
  assert.ok(footPace(0.5) <= 1.8, `${footPace(0.5)}`);
  // A thumb slides over the edge and back, which must not change anything.
  assert.equal(footPace(0.92), 7);
  assert.equal(footPace(1.4), 7);
  for (let push = 0.2; push < 0.92; push += 0.04) { const step = footPace(push + 0.04) / footPace(push); assert.ok(step > 1 && step < 1.2, `${push}: ${step}`); }
});
test("a key walks, with the one for running it runs, and two at once aren't faster", () => {
  const paceOf = (up, right, runs) => footPace(Math.hypot(up, right) * keyShare(up, right, runs));
  for (const [up, right] of [[1, 0], [0, -1], [1, 1], [-1, 1]]) {
    assert.ok(Math.abs(paceOf(up, right, false) - 1.8) < 1e-6, `${up}, ${right}: ${paceOf(up, right, false)}`);
    assert.equal(paceOf(up, right, true), 7);
  }
  // Only a run gets into top gear, around a corner too.
  assert.ok(keyShare(1, 0, false) < STRAIGHT && keyShare(1, 1, true) > STRAIGHT);
});
test("a soft push goes both ways, and a thumb that is a little off does nothing", () => {
  assert.deepEqual([0, 0.1, -0.15, 1, -1].map((push) => soft(push) + 0), [0, 0, 0, 1, -1]);
  assert.equal(soft(-0.5), -soft(0.5));
  assert.ok(soft(0.5) < 0.35, `${soft(0.5)}`);
});
test("close to the ground people fly slowly, and high up as fast as everywhere", () => {
  assert.equal(airPace(85, 10, 1), 17);
  assert.equal(airPace(85, 10, 6), 34);
  assert.equal(airPace(85, 400, 1), 85);
  assert.equal(airPace(85, 400, 6), 510);
  assert.ok(airPace(85, 100, 1) > 25 && airPace(85, 100, 1) < 45, `${airPace(85, 100, 1)}`);
  assert.equal(airPace(-15, 10, 6), -15);
  assert.equal(airPace(0, 400, 6), 0);
});
