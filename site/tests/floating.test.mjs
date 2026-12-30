import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { glb, rect, shape } from "../scripts/art/tools.mjs";
import { floating, gapOf, loosePieces, sayFloating, Shape } from "../scripts/floating.mjs";

/** The triangles of a box, `low` to `high`. */
function box([x0, y0, z0], [x1, y1, z1]) {
  const c = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
  return [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].flatMap(([a, b, d, e]) => [a, b, d, a, d, e].flatMap(c));
}
/** How many pieces hang in the air over flat ground. */
const loose = (...boxes) => loosePieces(new Shape(boxes.flatMap(([low, high]) => box(low, high)), 0.05), () => 0).length;

test("triangles that touch, cross or lie apart", () => {
  const flat = [[0, 0, 0], [1, 0, 0], [0, 0, 1]];
  assert.equal(gapOf(flat, [[0.2, -1, 0.2], [0.2, 1, 0.2], [0.3, 1, 0.3]]), 0);
  assert.ok(Math.abs(gapOf(flat, [[0.2, 0.3, 0.2], [0.2, 1, 0.2], [0.3, 1, 0.3]]) - 0.3) < 1e-9, "a corner over the middle");
  assert.ok(Math.abs(gapOf(flat, [[0.5, 0.2, -1], [0.5, 0.2, -0.1], [0.5, 1, -1]]) - Math.hypot(0.2, 0.1)) < 1e-9, "past the edge");
  assert.ok(Math.abs(gapOf(flat, [[-1, 0.4, -0.5], [1, 0.4, -0.5], [0, 2, -0.5]]) - Math.hypot(0.4, 0.5)) < 1e-9, "edge to edge");
});

test("a piece hangs in the air when nothing leads from it to the ground", () => {
  const house = [[0, 0, 0], [4, 3, 4]];
  assert.equal(loose(house), 0);
  assert.equal(loose(house, [[1, 3, 1], [2, 4, 2]]), 0, "a chimney on the roof");
  assert.equal(loose(house, [[1, 3.2, 1], [2, 4, 2]]), 1, "a chimney over the roof");
  assert.equal(loose(house, [[1, 3.04, 1], [2, 4, 2]]), 0, "too close to see");
  assert.equal(loose(house, [[4.3, 2, 1], [4.4, 2.5, 2]]), 1, "a sign beside the wall");
  assert.equal(loose(house, [[4.3, 2, 1], [4.4, 2.5, 2]], [[4, 2.2, 1.4], [4.3, 2.3, 1.5]]), 0, "a sign on its arm");
  assert.equal(loose(house, [[4.3, 2, 1], [4.4, 2.5, 2]], [[4.4, 2.2, 1.4], [4.6, 2.3, 1.5]]), 1, "two pieces that hold only each other");
  assert.equal(loose([[0, -1, 0], [1, 0.5, 1]], [[8, 0.3, 0], [9, 1, 1]]), 1, "a bench over the ground");
});

test("a model that isn't on the map yet", async () => {
  const folder = await mkdtemp(join(tmpdir(), "opencities-floating-")), file = join(folder, "box.glb"), wall = "paint #b0a898", s = shape();
  try {
    s.skin(wall, [0, 2].map((y) => rect(0, 0, 2, 2, y)), { cap: true, base: true });
    s.box(wall, 0, 0, 0.5, 0.5, 2.5, 2.8);
    s.box(wall, 0, 0, 0.1, 0.1, 3.5, 3.6);
    await writeFile(file, glb(s));
    const found = await floating(file);
    assert.equal(found.length, 1, "a pebble doesn't count");
    assert.match(sayFloating(found[0]), /^box\.glb: a piece of 0\.50 by 0\.30 by 0\.50 m is 50 cm away from everything, in the model at x 0\.00, y 2\.65, z 0\.00$/);
  } finally { await rm(folder, { recursive: true }); }
});

test("a sign beside a house of a place", async () => {
  const folder = await mkdtemp(join(tmpdir(), "opencities-floating-")), outline = (east, wide) => [[0, east], [0, east + wide], [1e-4, east + wide], [1e-4, east]].map(([a, b]) => [51.82 + a, 8.14 + b]);
  const house = (...sections) => writeFile(join(folder, "buildings", "w1.json"), JSON.stringify({ id: "w1", name: "House", sections: [{ outline: outline(0, 2e-4), top: 6 }, ...sections] })), sign = { outline: outline(2.1e-4, 1e-6), base: 3, top: 4 };
  try {
    await mkdir(join(folder, "buildings"));
    await writeFile(join(folder, "place.json"), JSON.stringify({ center: [51.82, 8.14] }));
    await writeFile(join(folder, "scene.json"), JSON.stringify({ buildings: [], parts: [], models: [] }));
    await house(sign);
    const found = await floating(folder);
    assert.deepEqual(found.map((f) => [f.name, f.sections]), [["w1", [1]]]);
    assert.match(sayFloating(found[0]), /^w1 \(House\): a piece of .* m is 69 cm away from everything, 3\.00 m above the ground, at 51\.8200\d+, 8\.1402\d+, number 1 in sections$/);
    await house(sign, { outline: outline(1.9e-4, 0.3e-4), base: 3.4, top: 3.5 });
    assert.deepEqual(await floating(folder), []);
    await assert.rejects(floating(folder, ["w0"]), /w0 is neither/);
  } finally { await rm(folder, { recursive: true }); }
});
