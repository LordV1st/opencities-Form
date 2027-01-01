import assert from "node:assert/strict";
import { test } from "node:test";
import { HEDGES } from "../src/engine/hedge-kinds.ts";
import { bumps, bushShell, hedgeShell, SHOOT_NUMBERS, shootsOn } from "../src/engine/hedge-shapes.ts";
import { chanceOf } from "../src/engine/hedge-pictures.ts";
import { LAMPS, lampBy } from "../src/engine/lamp-kinds.ts";
import { PART, SHAPES } from "../src/engine/street-thing-shapes.ts";
import { inShrubs } from "../src/engine/street-things.ts";

const slope = (x, z) => 80 + 0.08 * x - 0.03 * z, bend = { wide: 0.8, tall: 1.6, line: [[0, 0], [9, 1], [10, 8]] }, kinds = Object.entries(HEDGES);
/** What a skin encloses, in cubic meters. It is only positive when its triangles look outward. */
const holds = ({ spots, index }) => { let v = 0; for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => spots.slice(index[i + k] * 3, index[i + k] * 3 + 3)); v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } return v / 6; };
const cornersIn = ({ spots, index, feet, outs, uvs }, name) => {
  assert.ok(spots.every(Number.isFinite) && outs.every(Number.isFinite) && uvs.every(Number.isFinite), name);
  assert.ok(spots.length === feet.length * 3 && outs.length === spots.length && uvs.length === feet.length * 2 && Math.max(...index) < feet.length, name);
};

test("every hedge is a closed skin of the size it should have", () => {
  for (const [name, kind] of kinds) for (const loose of [false, true]) {
    const shell = hedgeShell({ ...bend, kind: 0, loose }, kind, () => 0), tops = shell.spots.filter((_, i) => i % 3 === 1), long = Math.hypot(9, 1) + Math.hypot(1, 7);
    cornersIn(shell, name);
    // What nobody clips is a mound, whose height goes up and down.
    assert.ok(Math.abs(Math.max(...tops) - 1.6) < (loose ? 0.8 : 0.12), `${name} is ${Math.max(...tops)} m tall`);
    // It reaches 25 cm into the ground, and that part is open below, as nobody sees it.
    assert.ok(holds(shell) > (loose ? 0.5 : 0.7) * 0.8 * 1.6 * long && holds(shell) < 1.35 * 0.8 * 1.85 * long, `${name} holds ${holds(shell)}`);
    assert.ok(shell.index.length / 3 / long < 200, `${name} takes ${shell.index.length / 3 / long} triangles for each meter`);
  }
});
test("a hedge goes down a slope without a step", () => {
  const { spots, feet } = hedgeShell({ kind: 0, wide: 0.8, tall: 1.6, line: [[0, 0], [40, 0]] }, HEDGES.beech, slope), top = new Map();
  feet.forEach((f, i) => { const x = Math.round(spots[i * 3] * 5) / 5; assert.ok(Math.abs(f - slope(spots[i * 3], 0)) < 0.03); top.set(x, Math.max(top.get(x) ?? 0, spots[i * 3 + 1])); });
  const heights = [...top].sort(([a], [b]) => a - b).filter(([x]) => x > 0.5 && x < 39.5).map(([x, y]) => y - slope(x, 0));
  assert.ok(heights.length > 60 && heights.every((h) => Math.abs(h - 1.6) < 0.1), `${Math.min(...heights)} to ${Math.max(...heights)}`);
});
test("shrubs that nobody clips follow a bank to both sides, and end low", () => {
  const { spots, feet } = hedgeShell({ kind: 0, wide: 3.6, tall: 0.8, loose: true, line: [[0, 0], [30, 0]] }, HEDGES.cotoneaster, (x, z) => 80 + 0.4 * z);
  feet.forEach((f, i) => assert.ok(Math.abs(f - (80 + 0.4 * spots[i * 3 + 2])) < 0.4, `${f} at ${spots[i * 3 + 2]}`));
  const over = (from, to) => Math.max(...feet.flatMap((f, i) => (spots[i * 3] > from && spots[i * 3] < to ? spots[i * 3 + 1] - f : [])));
  assert.ok(over(10, 20) > 0.7 && over(-1, 0.3) < 0.6, `${over(10, 20)} in the middle and ${over(-1, 0.3)} at its end`);
});
test("a spot that comes twice in a line, or a line that turns right back, leaves no hole", () => {
  const made = (line) => hedgeShell({ kind: 0, wide: 0.8, tall: 1.6, line }, HEDGES.beech, slope);
  assert.deepEqual(made([[0, 0], [0, 0], [9, 1], [9, 1], [10, 8]]), made([[0, 0], [9, 1], [10, 8]]));
  cornersIn(made([[0, 0], [5, 0], [2, 0]]), "back");
  assert.equal(made([[3, 3], [3, 3]]).index.length, 0);
});
test("two hedges that meet fit together", () => {
  assert.equal(bumps(3.2, 1.1, -4.7), bumps(3.2, 1.1, -4.7));
  assert.ok(Math.abs(bumps(2.999999, 0.5, 0.5) - bumps(3.000001, 0.5, 0.5)) < 1e-3, "no seam where one cell ends");
});
test("a bush is round and closed, and one on a stem starts above the ground", () => {
  for (const [name, kind] of kinds) for (const [wide, tall, foot] of [[1, 1, 0], [0.8, 2.6, 0], [2.4, 0.6, 0], [1.2, 1.1, 1.6]]) {
    const shell = bushShell({ kind: 0, x: 5, z: -3, wide, tall, foot }, kind, slope), ups = shell.spots.filter((_, i) => i % 3 === 1).map((y) => y - slope(5, -3));
    // Kinds that nobody clips go in and out more.
    const free = Math.max(0.15, kind.rough * 1.4);
    cornersIn(shell, name); assert.ok(holds(shell) > 0.4 * wide * wide * tall, `${name} ${wide} ${tall} holds ${holds(shell)}`);
    assert.ok(Math.abs(Math.max(...ups) - foot - tall) < free && (foot ? Math.min(...ups) > foot - free : Math.min(...ups) < 0.02), `${name} from ${Math.min(...ups)} to ${Math.max(...ups)}`);
  }
});
test("shoots stand on the skin, and the same ones every time", () => {
  for (const [name, kind] of kinds) {
    const shell = hedgeShell({ ...bend, kind: 0 }, kind, slope), list = shootsOn(shell, kind, 12, chanceOf(3)), n = list.length / SHOOT_NUMBERS;
    assert.ok(Number.isInteger(n) && n > 200 && list.every(Number.isFinite), `${name} has ${n}`);
    for (let i = 0; i < n; i++) { const [x, y, z, size, a, b, c] = list.subarray(i * SHOOT_NUMBERS); assert.ok(y > slope(x, z) - 0.1 && y < slope(x, z) + 1.9 && size < kind.shoot * 1.2 && Math.abs(Math.hypot(a, b, c) - 1) < 0.01, `${name} ${i}`); }
    assert.deepEqual(list, shootsOn(shell, kind, 12, chanceOf(3)));
  }
});
test("every kind of lamp has a shape, and one without a kind looks as before", () => {
  for (const [name, { shape, head, out }] of Object.entries(LAMPS)) {
    // The post of a shape is 1 meter high, and the light hangs where the lamp or its glass is.
    const { position: at, aPart } = SHAPES[shape]().attributes, all = Array.from({ length: at.count }, (_, i) => i), lit = all.filter((i) => aPart.getX(i) === PART.lamp || aPart.getX(i) === PART.glass).map((i) => at.getZ(i));
    assert.ok(Math.abs(Math.max(...all.map((i) => at.getY(i))) - 1 - head) < 0.02, `${name} reaches ${Math.max(...all.map((i) => at.getY(i))) - 1} m over its post`);
    assert.ok(Math.abs((Math.min(...lit) + Math.max(...lit)) / 2 - out) < 0.1, `the light of ${name} is ${(Math.min(...lit) + Math.max(...lit)) / 2} m out`);
  }
  assert.deepEqual([4, 5.4, 5.5, 9].map((tall) => Object.values(LAMPS)[lampBy(tall)].shape), ["postLamp", "postLamp", "armLamp", "armLamp"]);
});

/** How far a spot is from the middle of a round post, or of a low wall. */
const apart = ({ x: ax, z: az, to = { x: ax, z: az } }, x, z) => { const dx = to.x - ax, dz = to.z - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * k - x, az + dz * k - z); };
test("people walk past the low ends of shrubs that nobody clips, and not through their middle", () => {
  const rounds = inShrubs({ kind: 8, tall: 0.8, wide: 3, loose: true, line: [[0, 0], [6, 0], [6, 0], [6, 6]] }), in_ = (x, z, room = 0.25) => rounds.some((r) => apart(r, x, z) < r.r + room);
  assert.ok(rounds.length < 40, `${rounds.length} rounds and walls`);
  for (const [x, z] of [[3, 0], [3, 1], [3, -1], [6, 3], [4.7, 1.3]]) assert.ok(in_(x, z), `${x}, ${z}`);
  for (const [x, z] of [[-0.3, 0], [0.1, 1.4], [3, 1.8], [3, -1.8], [6, 6.3]]) assert.ok(!in_(x, z), `${x}, ${z}`);
  assert.ok(rounds.every((r) => r.r <= 0.5 && r.tall > 0 && r.tall <= 0.8));
  assert.ok(rounds.find((r) => r.to && apart(r, 3, 0) < 0.1).tall > 0.7);
  assert.deepEqual(inShrubs({ kind: 8, tall: 0.8, wide: 0, loose: true, line: [[1, 1], [1, 1]] }), []);
});
