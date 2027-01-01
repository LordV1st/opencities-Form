import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera } from "three";
import { pixelsOf } from "../src/engine/fewer-pixels.ts";

/** A device that needs so many milliseconds for a picture with all pixels, and for one with fewer. `turn` is how fast the view turns, in degrees a second. */
const device = (all, fewer, full = 2, always = false) => {
  const costs = { all, fewer }, ask = pixelsOf(always), camera = new PerspectiveCamera();
  let now = 0, ratio = full;
  const draw = (turn = 0) => { const took = ratio === full ? costs.all : costs.fewer; now += took; camera.rotateY((turn * Math.PI * took) / 180_000); return (ratio = ask(camera, 100, now, full)); };
  return { costs, camera, draw, run: (many, turn) => Array.from({ length: many }, () => draw(turn)), wait: (ms) => { const end = now + ms; while (now < end) draw(); } };
};

test("a slow device draws fewer pixels while the view moves, and all of them once it stands still", () => {
  const { run, wait, draw } = device(33, 16.7);
  assert.ok(run(10, 12).every((r) => r === 2), "it judges first");
  assert.equal(run(40, 12).at(-1), 1);
  assert.equal(draw(), 1, "not at the first picture that stands still");
  wait(400);
  assert.equal(draw(), 2);
  // It remembers for the next time.
  assert.equal(run(2, 12).at(-1), 1);
});

test("a fast device always draws all pixels, also with more pictures a second", () => {
  for (const ms of [8.3, 16.7]) assert.ok(device(ms, ms / 2).run(300, 12).every((r) => r === 2));
});

test("it stops when fewer pixels don't help, and tries again a minute later", () => {
  const { run, wait } = device(33, 33), first = run(200, 12);
  assert.ok(first.includes(1));
  assert.ok(first.slice(60).every((r) => r === 2));
  wait(60_000);
  assert.ok(run(60, 12).includes(1));
});

test("how fast the view moves counts, not how far it gets in one picture", () => {
  // 0.9° a second is slow enough to see every pixel. 2° isn't.
  for (const [all, fewer] of [[25, 12], [60, 30]]) {
    assert.ok(device(all, fewer).run(200, 0.9).every((r) => r === 2));
    assert.equal(device(all, fewer).run(200, 2).at(-1), 1);
  }
});

test("a jump to another spot and things that load change nothing", () => {
  const { camera, run, draw } = device(33, 16.7);
  run(40, 12); for (let i = 0; i < 40; i++) draw();
  camera.position.x += 500;
  assert.equal(draw(), 2);
  assert.equal(draw(), 2);
  assert.ok(device(250, 100).run(60, 12).every((r) => r === 2), "pictures that take this long wait for something else");
});

test("an ordinary screen keeps three quarters, and nobody gets more pixels than before", () => {
  assert.equal(device(33, 16.7, 1).run(60, 12).at(-1), 0.75);
  assert.equal(device(33, 16.7, 0.5).run(60, 12).at(-1), 0.5);
});

test("one bad moment after long success costs a minute, not many", () => {
  const { costs, run, wait } = device(33, 16.7);
  for (const minutes of [0, 1, 2, 4]) { wait(minutes * 60_000 + 1000); assert.equal(run(60, 12).at(-1), 1); }
  // Something else holds the page up while it judges again.
  wait(8 * 60_000 + 1000); costs.fewer = 33;
  assert.equal(run(60, 12).at(-1), 2);
  costs.fewer = 16.7; wait(61_000);
  assert.equal(run(60, 12).at(-1), 1);
});

test("to look at them, a fast device gets fewer pixels too, and only while the view moves", () => {
  const { run, wait, draw } = device(8.3, 8.3, 2, true);
  assert.equal(run(3, 12).at(-1), 1);
  wait(400);
  assert.equal(draw(), 2);
});
