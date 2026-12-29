import assert from "node:assert/strict";
import test from "node:test";
import { airPace, footPace, longer, soft } from "../src/engine/explore/gait.ts";
import { heldFor } from "../src/engine/explore/rush.ts";

test("a stick pushed a little gives slow steps, and pushed all the way a run", () => {
  assert.ok(footPace(0.16, false) < 1.3, `${footPace(0.16, false)}`);
  assert.ok(footPace(0.4, false) < 2.6, `${footPace(0.4, false)}`);
  // A thumb slides over the edge and back, which must not change anything.
  assert.equal(footPace(0.92, false), 7);
  assert.equal(footPace(1.4, false), 7);
  for (let push = 0.2; push < 0.92; push += 0.04) { const step = footPace(push + 0.04, false) / footPace(push, false); assert.ok(step > 1 && step < 1.2, `${push}: ${step}`); }
});
test("the key for running doubles the speed, and so does going straight ahead for long", () => {
  assert.equal(footPace(1, true), 14);
  assert.equal(longer(heldFor(1.9, true, 0.1)), 1);
  assert.equal(longer(60), 2);
});
test("a soft push goes both ways, and a thumb that is a little off does nothing", () => {
  assert.deepEqual([0, 0.1, -0.15, 1, -1].map((push) => soft(push) + 0), [0, 0, 0, 1, -1]);
  assert.equal(soft(-0.5), -soft(0.5));
  assert.ok(soft(0.5) < 0.35, `${soft(0.5)}`);
});
test("close to the ground people fly slowly, and high up as fast as everywhere", () => {
  assert.equal(airPace(1, 10, 1), 17);
  assert.equal(airPace(1, 10, 6), 34);
  assert.equal(airPace(1, 400, 1), 85);
  assert.equal(airPace(1, 400, 6), 510);
  assert.ok(airPace(1, 100, 1) > 25 && airPace(1, 100, 1) < 45, `${airPace(1, 100, 1)}`);
  assert.equal(airPace(-1, 10, 6), -15);
  assert.equal(airPace(0, 400, 6), 0);
});
