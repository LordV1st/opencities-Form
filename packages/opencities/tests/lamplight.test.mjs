import assert from "node:assert/strict";
import { test } from "node:test";
import { dice } from "../src/builder/geo.mjs";
import { buildLamps, CELL, sortLamps } from "../src/engine/lamplight.ts";

/** The lamps that the ground at a spot asks, in the way the shader finds them. */
const asked = ({ pairs, box: [west, north, across, down] }, x, z) => {
  const i = Math.floor((x - west) / CELL), j = Math.floor((z - north) / CELL);
  if (i < 0 || j < 0 || i >= across || j >= down) return [];
  const pair = (at) => pairs.subarray(2 * at, 2 * at + 2), [first, count] = pair(j * across + i);
  return Array.from({ length: count }, (_, k) => { const [a, b] = pair(first + 2 * k), [y, tall] = pair(first + 2 * k + 1); return [a, y, b, tall]; });
};

test("every spot on the ground finds all lamps whose light reaches it", () => {
  const random = dice(7), around = () => Math.round((random() - 0.5) * 1200);
  const lamps = Array.from({ length: 400 }, () => { const tall = 3 + Math.round(random() * 6); return [around(), 80 + tall, around(), tall]; }), sorted = sortLamps(lamps);
  let lit = 0;
  for (let n = 0; n < 4000; n++) {
    const x = around() * 1.2, z = around() * 1.2, near = lamps.filter(([a, , b, tall]) => Math.hypot(a - x, b - z) < tall * 4.4), found = new Set(asked(sorted, x, z).map(String));
    for (const lamp of near) assert(found.has(String(lamp)), `${x}, ${z} misses the lamp ${lamp}`);
    if (near.length) lit++;
  }
  assert(lit > 500 && lit < 3900, `${lit} spots are lit`);
});

test("without lamps nothing is lit, and new ones take the place of the old", () => {
  const { uniforms: { uLamps, uLampBox }, shine, dispose } = buildLamps(), at = (x, z) => asked({ pairs: uLamps.value.image.data, box: uLampBox.value.toArray() }, x, z);
  let gone = 0;
  assert.equal(uLamps.value, null);
  assert.deepEqual(uLampBox.value.toArray(), [0, 0, 0, 0]);
  shine([[500, 6, 0, 6]]);
  uLamps.value.addEventListener("dispose", () => gone++);
  shine([[10, 6, -20, 6]]);
  assert.equal(gone, 1);
  const { data, width, height } = uLamps.value.image;
  assert.equal(data.length, width * height * 2);
  assert.equal(width, uLampBox.value.z, "The shader takes the squares across for the width of the picture");
  assert.deepEqual(at(12, -18), [[10, 6, -20, 6]]);
  assert.deepEqual(at(500, 0), []);
  dispose();
  assert.equal(uLamps.value, null);
});
