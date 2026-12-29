import assert from "node:assert/strict";
import { test } from "node:test";
import { aheadOf } from "../src/engine/ahead.ts";

const VIEW = { angle: 0, rise: 0.8, distance: 400, x: 0, z: 0 };
/** Sixty pictures a second, from one second of the clock to another. */
const run = (heading, from, to, goal) => { for (let i = Math.round(from * 60); i <= Math.round(to * 60); i++) heading.step(goal(i / 60), i / 60); };

test("a press of a button moves the view to its goal and no farther", () => {
  const heading = aheadOf(), goal = { ...VIEW, distance: 280 };
  run(heading, 1, 2, () => VIEW);
  assert.equal(heading.view(VIEW, VIEW), null, "it stands");
  for (let i = 1; i < 20; i++) { heading.step(goal, 2 + i / 60); assert.ok(Math.abs(heading.view(VIEW, goal).distance - 280) < 1e-6); }
  assert.equal(heading.view({ ...goal, x: 0.1 }, goal), null, "it has arrived");
});

test("a view that moves on and on is a second farther, and zooms by shares", () => {
  const heading = aheadOf(), at = (t) => ({ ...VIEW, x: 100 * t, distance: 400 * 2 ** t });
  run(heading, 0, 1, at);
  const { x, distance } = heading.view(at(1), at(1));
  assert.ok(Math.abs(x - 200) < 3 && Math.abs(distance - 1600) < 20, `${x} ${distance}`);
  run(heading, 1, 1.2, () => at(1));
  assert.equal(heading.view(at(1), at(1)), null, "it ended");
});

test("views that jump every now and then, without pictures in between, don't move on", () => {
  const heading = aheadOf(), at = (n) => ({ ...VIEW, x: 500 * n });
  for (let n = 0; n < 5; n++) { heading.step(at(n), n * 3); assert.equal(heading.view(at(n), at(n)), null); }
});
