import assert from "node:assert/strict";
import test from "node:test";
import { heightFor, restOf, speedOf, stepAt, timeFor } from "./seite/ziehen.js";

/** The stops of a theme on a phone, and of a list that has no low one. */
const THEME = [0, 248, 482], LIST = [0, 600];
const rest = (stops, from, high, speed = 0) => restOf({ stops, from, high, speed });

test("a sheet that a finger lets go of slowly rests where it was pulled to", () => {
  // A third of the way is enough, up and down.
  assert.equal(rest(THEME, 248, 320), 248);
  assert.equal(rest(THEME, 248, 330), 482);
  assert.equal(rest(THEME, 482, 410), 482);
  assert.equal(rest(THEME, 482, 400), 248);
  assert.equal(rest(THEME, 248, 170), 248);
  assert.equal(rest(THEME, 248, 160), 0);
  // Never more than 90 pixels, however high it is.
  assert.equal(rest(LIST, 600, 520), 600);
  assert.equal(rest(LIST, 600, 500), 0);
});
test("a long pull takes the sheet past a stop", () => {
  assert.equal(rest(THEME, 482, 240), 248);
  assert.equal(rest(THEME, 482, 100), 0);
  assert.equal(rest(THEME, 482, 0), 0);
});
test("a long throw doesn't skip the first lines unless it goes far beyond them", () => {
  assert.equal(rest(THEME, 482, 240, -0.6), 248);
  assert.equal(rest(THEME, 482, 100, -0.6), 0);
});
test("a throw takes the sheet to the next stop, however short it is", () => {
  assert.equal(rest(THEME, 248, 260, 0.6), 482);
  assert.equal(rest(THEME, 482, 470, -0.6), 248);
  assert.equal(rest(THEME, 248, 240, -0.6), 0);
  // Whoever changes their mind throws it back.
  assert.equal(rest(THEME, 248, 460, -0.6), 248);
});
test("above its highest stop the sheet gives way a little and comes back", () => {
  assert.equal(heightFor(482, 482), 482);
  assert.ok(heightFor(500, 482) > 485 && heightFor(500, 482) < 490);
  assert.ok(heightFor(5000, 482) < 482 + 32);
  assert.equal(heightFor(-20, 482), 0);
  for (const speed of [0, 1, -1]) assert.equal(rest(THEME, 482, 500, speed), 482);
});
test("only the end of the way says how fast a finger was", () => {
  const spots = [0, 20, 40, 60].map((at) => ({ y: 600 - at, at }));
  assert.equal(speedOf(spots, 65), 1);
  assert.ok(speedOf([{ y: 600, at: -900 }, ...spots], 65) > 0.6);
  // Holding still before letting go is no throw.
  assert.equal(speedOf(spots, 300), 0);
  assert.equal(speedOf([{ y: 1, at: 5 }, { y: 9, at: 5 }], 6), 0);
  assert.equal(speedOf([], 6), 0);
});
test("a busy phone that reports only a few spots still notices a throw", () => {
  assert.equal(speedOf([{ y: 600, at: 0 }, { y: 520, at: 140 }], 145), 80 / 95);
  assert.equal(speedOf([{ y: 600, at: 0 }, { y: 540, at: 120 }, { y: 500, at: 230 }, { y: 500, at: 232 }], 232), 0.4);
  // Whoever rests on the bar first throws it all the same.
  assert.equal(speedOf([{ y: 600, at: 0 }, { y: 540, at: 440 }, { y: 540, at: 450 }], 450), 0.6);
});
test("a slider goes where the finger is, and its thumb stays on it", () => {
  const box = { width: 330, thumb: 30, last: 95 };
  assert.deepEqual([-20, 0, 15, 165, 315, 330, 400].map((x) => stepAt(x, box)), [0, 0, 0, 48, 95, 95, 95]);
});
test("the glide never takes long, and a throw makes it faster", () => {
  assert.equal(timeFor(234), 320);
  assert.equal(timeFor(-234, -2), 234 * 2.25 / 2);
  assert.equal(timeFor(234, 20), 160);
  assert.equal(timeFor(234, 0.3), 320);
});
