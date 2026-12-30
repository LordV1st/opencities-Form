// node --test packages/opencities/tests/fastest.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { waysOn } from "../src/engine/fastest.ts";

// From 0 to 2 it is faster over 1 than along the straight road. The road from 2 to 3 is one way, and 4 has no road at all.
const PIECES = [{ from: 0, to: 1, time: 2 }, { from: 2, to: 1, time: 3 }, { from: 0, to: 2, time: 9 }, { from: 2, to: 3, time: 1, oneWay: true }, { from: 3, to: 0, time: 20, oneWay: true }], ways = waysOn(5, PIECES);

test("it finds the fastest way to every spot, and says over which piece it gets there", () => {
  const { time, by, order } = ways(0);
  assert.deepEqual([...time], [0, 2, 5, 6, Infinity]);
  assert.deepEqual([...by], [-1, 0, 3, 6, -1], "the second piece is driven from its end");
  assert.deepEqual(order, [0, 1, 2, 3], "the nearest first, and none that nobody reaches");
});

test("the way home heeds one way streets too", () => {
  const { time, by } = ways(0, true);
  assert.deepEqual([...time], [0, 2, 5, 20, Infinity], "from 3 only the long way leads home");
  assert.deepEqual([...by], [-1, 1, 2, 8, -1], "the first piece on the way");
  assert.deepEqual([...ways(3, true).time], [6, 4, 1, 0, Infinity]);
});
