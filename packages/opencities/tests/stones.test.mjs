import assert from "node:assert/strict";
import test from "node:test";
import { canWrite, lettersOf, linesOf } from "../src/engine/stone-plates.ts";
import { besides, groundShape, KIND, lay, plateShape, REACH } from "../src/engine/stone-shapes.ts";

const stone = { at: [0, 0], name: ["ERIKA", "MUSTERMANN-BEISPIEL"], then: ["GEB. BEISPIEL", "JG. 1901", "DEPORTIERT 1941", "RIGA", "???"], gap: 2 };
const group = { at: [51.8, 8.1], facing: 90, brass: "#c0964f", patina: 0.4, stones: [{ ...stone, id: "a" }], set: { joint: "sand" }, paving: [{ kind: "clinker", pattern: "half", size: [208, 104], tones: ["#8a463d"], joint: "sand" }] };

test("a plate writes capitals, numbers and the signs on memorial stones, and says what it can't", () => {
  assert.ok(canWrite("GEB. LÖWENSTEIN 25.11.1942 A/B-C ???"));
  assert.ok(!canWrite("Riga"));
  assert.ok(!canWrite("É"));
});

test("every line and every letter stays on the plate, however much a stone says", () => {
  for (const what of [stone, { name: ["A"], then: ["JG. 1901"] }, { name: ["W".repeat(30)], then: Array(8).fill("INTERNIERT IN EINEM WEITEN LAND") }]) {
    const lines = linesOf(what, "HIER WOHNTE"), letters = lettersOf(what, "HIER WOHNTE");
    assert.equal(lines.length, 1 + what.name.length + what.then.length);
    assert.ok(lines.every(({ y }, i) => !i || y > lines[i - 1].y));
    for (const { x, y, tall } of letters) assert.ok(Math.abs(x - 0.5) < 0.46 && y - tall / 2 > 0.03 && y + tall / 2 < 0.97, `${x} ${y}`);
  }
  // The same stone looks the same every time.
  assert.deepEqual(lettersOf(stone, "HIER WOHNTE"), lettersOf(stone, "HIER WOHNTE"));
});

test("the paving leaves the hole of the stones free, and no two pieces of it overlap", () => {
  const hole = [-50, -50, 50, 50], over = ([a, b, c, d], [e, f, g, h]) => Math.min(c, g) - Math.max(a, e) > 0.01 && Math.min(d, h) - Math.max(b, f) > 0.01;
  assert.deepEqual(besides([0, 0, 10, 10], [20, 20, 30, 30]), [[0, 0, 10, 10]]);
  assert.equal(besides([-200, -200, 200, 200], hole).length, 4);
  for (const pattern of ["half", "upright", "herringbone", "mixed", "setts", "none"]) {
    let n = 0;
    const laid = lay({ kind: "clinker", pattern, size: [200, 100], tones: [] }, [-400, -300, 400, 300], [-50, -50], [hole], () => (n = (n * 7 + 3) % 11) / 11);
    assert.ok(laid.length > 3, pattern);
    laid.forEach((a, i) => { assert.ok(!over(a, hole), `${pattern} covers the stones`); for (const b of laid.slice(0, i)) assert.ok(!over(a, b), `${pattern}: two pieces overlap`); });
  }
});

test("a group becomes one shape in meters, with its plates on top", () => {
  const shape = groundShape(group, 1), { position, normal, aMade } = shape.attributes, brass = [];
  for (let i = 0; i < position.count; i++) {
    assert.ok(Math.abs(position.getX(i)) <= REACH[0] / 1000 + 0.01 && Math.abs(position.getZ(i)) <= REACH[1] / 1000 + 0.01 && Math.abs(position.getY(i)) < 0.03);
    assert.ok(Math.abs(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) - 1) < 0.03);
    if (aMade.getX(i) === KIND.brass) brass.push([position.getX(i), position.getZ(i)]);
  }
  assert.ok(brass.length > 100 && brass.every(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) < 0.05), "the plate is 96 mm wide and in the middle");
  const near = groundShape({ ...group, reach: [300, 200] }, 1);
  near.computeBoundingBox();
  assert.ok(near.boundingBox.max.x <= 0.301 && near.boundingBox.max.z <= 0.201);
  assert.ok(plateShape(stone).index.count > 0);
});
