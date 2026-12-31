import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { ACROSS, DOWN, KINDS, SIDE } from "../src/engine/laid/kinds.mjs";
import { DETAIL } from "../src/engine/laid/pictures.ts";
import { stoneOf } from "../src/engine/laid-shader.ts";

test("the picture of stones fits its kinds and leaves the colors to the houses", async () => {
  const { data, info } = await sharp(Buffer.from(DETAIL.split(",")[1], "base64")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [SIDE, SIDE * KINDS.length]);
  assert.deepEqual([SIDE % ACROSS, SIDE % DOWN], [0, 0]);
  KINDS.forEach((name, i) => {
    const layer = data.subarray(i * SIDE * SIDE * 3, (i + 1) * SIDE * SIDE * 3);
    for (const k of [0, 1, 2]) {
      let sum = 0;
      for (let p = k; p < layer.length; p += 3) sum += layer[p];
      // Half means as bright as all stones together.
      assert.ok(Math.abs((sum * 3) / layer.length - 127.5) < 4, `${name} changes the color of what it lies on`);
    }
  });
});

test("the shader finds every kind", () => {
  assert.deepEqual(KINDS.map(stoneOf), ["0.0", "1.0"]);
});
