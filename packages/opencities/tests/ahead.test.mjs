import assert from "node:assert/strict";
import { test } from "node:test";
import { aheadOf } from "../src/engine/ahead.ts";

const VIEW = { angle: 0, rise: 0.8, distance: 400, x: 0, z: 0 };
/** Sixty pictures a second, for so many seconds. */
const run = (heading, seconds, goal) => { for (let i = 1; i <= seconds * 60; i++) heading.step(goal(i / 60), 1 / 60); };

test("a press of a button moves the view to its goal and no farther", () => {
  const heading = aheadOf(), goal = { ...VIEW, distance: 280 };
  run(heading, 1, () => VIEW);
  assert.equal(heading.view(VIEW, VIEW), null, "it stands");
  for (let i = 0; i < 20; i++) { heading.step(goal, 1 / 60); assert.ok(Math.abs(heading.view(VIEW, goal).distance - 280) < 1e-6); }
  assert.equal(heading.view({ ...goal, x: 0.1 }, goal), null, "it has arrived");
});

test("a view that moves on and on is a second farther, and zooms by shares", () => {
  const heading = aheadOf(), at = (t) => ({ ...VIEW, x: 100 * t, distance: 400 * 2 ** t });
  run(heading, 1, at);
  const { x, distance } = heading.view(at(1), at(1));
  assert.ok(Math.abs(x - 200) < 3 && Math.abs(distance - 1600) < 20, `${x} ${distance}`);
  run(heading, 0.2, () => at(1));
  assert.equal(heading.view(at(1), at(1)), null, "it ended");
});

test("the first picture and one that comes right after another say nothing", () => {
  const heading = aheadOf();
  heading.step(VIEW, 0); heading.step({ ...VIEW, x: 500 }, 0);
  assert.equal(heading.view({ ...VIEW, x: 500 }, { ...VIEW, x: 500 }), null);
});
