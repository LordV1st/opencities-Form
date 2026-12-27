import assert from "node:assert/strict";
import test from "node:test";
import { BYTES, LEAVES, SHAPES } from "../src/engine/tree-shapes.ts";

test("the shapes of trees hold exactly the leaves and branches they name", () => {
  const bytes = Buffer.from(BYTES, "base64");
  let from = 0;
  for (const { name, cards, corners, index } of SHAPES) {
    from += cards * 16 + corners * 9;
    for (let i = 0; i < index; i++, from += 2) assert.ok(bytes.readUInt16LE(from) < corners, `${name} points at a corner that isn't there`);
  }
  assert.equal(from, bytes.length);
});

test("a tree up close stays light enough for a phone to draw 150 of them", () => {
  for (const { name, cards, index } of SHAPES) assert.ok(cards * 2 + index / 3 <= 2000, `${name} has too many triangles`);
  assert.ok(LEAVES.length + BYTES.length < 256 * 1024);
});
