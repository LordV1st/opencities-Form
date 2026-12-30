import assert from "node:assert/strict";
import { test } from "node:test";
import { Ray, Vector3 } from "three";
import { postUnder } from "../src/engine/posts.ts";

const cross = { x: 0, z: 0, low: 60, tall: 4, wide: 1 };
/** A look from one spot at another. */
const look = (from, at) => new Ray(new Vector3(...from), new Vector3(...at).sub(new Vector3(...from)).normalize());

test("a ray finds a cross from the side, from above and from inside", () => {
  const side = postUnder(look([0, 62, 50], [0, 62, 0]), [cross]);
  assert.equal(side.i, 0);
  assert.ok(Math.abs(side.far - 49) < 0.01);
  assert.ok(Math.abs(postUnder(look([0, 164, 0], [0, 60, 0]), [cross]).far - 100) < 0.01);
  assert.equal(postUnder(look([0, 62, 0.5], [0, 62, -9]), [cross]).far, 0);
});

test("a ray over it, below it, beside it or away from it finds nothing", () => {
  assert.equal(postUnder(look([0, 70, 50], [0, 70, 0]), [cross]), null);
  assert.equal(postUnder(look([0, 50, 50], [0, 50, 0]), [cross]), null);
  assert.equal(postUnder(look([3, 62, 50], [3, 62, 0]), [cross]), null);
  assert.equal(postUnder(look([0, 62, 50], [0, 62, 90]), [cross]), null);
  // It meets the ground behind the cross, and has passed high above it.
  assert.equal(postUnder(look([0, 90, 50], [0, 60, -20]), [cross]), null);
});

test("a finger may miss it by more the farther away it is, and the first one counts", () => {
  const past = [look([4, 62, 50], [4, 62, 0]), look([4, 62, 400], [4, 62, 0])];
  assert.deepEqual(past.map((ray) => postUnder(ray, [cross], 0.02)?.i), [undefined, 0]);
  assert.equal(postUnder(look([0, 62, 50], [0, 62, 0]), [{ ...cross, z: -20 }, cross]).i, 1);
});

test("what is too small to be seen from there doesn't take a tap", () => {
  const from = (far) => postUnder(look([0, 62, far], [0, 62, 0]), [cross], 0.01, 0.002);
  assert.equal(from(500)?.i, 0); assert.equal(from(20_000), null);
});
