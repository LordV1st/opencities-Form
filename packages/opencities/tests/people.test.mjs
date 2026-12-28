import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkStrolls } from "../src/check.mjs";
import { strollsOf, waysOut } from "../src/builder/strolls.mjs";
import { asideOf, partiesOf, partyAt, strollsIn } from "../src/engine/passers.ts";
import { bodyOf, CARRIES, NUMBERS, poseOf } from "../src/engine/people-pose.ts";
import { bytesOf } from "../src/engine/pictures.ts";
import { shapeOf, sizeOf } from "../src/engine/people.ts";
import * as crew from "../src/engine/people/crew.ts";
import * as passers from "../src/engine/people/passers.ts";

const figures = [...crew.FIGURES, ...passers.FIGURES], TOES = [19, 23], WRISTS = [9, 14];
const still = { gone: 0, walk: 0, time: 0, seed: 0.3 }, far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test("each figure unpacks into three whole shapes that stand on the ground", () => {
  for (const { FIGURES, BYTES } of [crew, passers]) {
    const bytes = bytesOf(BYTES);
    let from = 0;
    for (const { name, tall, shapes, joints, ends } of FIGURES) {
      assert.deepEqual([joints.length, ends.length, shapes.length], [CARRIES.length, 5, 3], name);
      shapes.forEach((size, i) => {
        const g = shapeOf(bytes, from, size), at = g.getAttribute("aAt").array, hold = g.getAttribute("aHold").array, joint = g.getAttribute("aJoints").array;
        from += sizeOf(size);
        assert.ok(i === 0 || size[1] < shapes[i - 1][1], `${name}: each shape is plainer than the one before`);
        assert.equal(new Set(g.index.array).size, size[0], `${name}: every corner is in use`);
        let [low, high] = [Infinity, -Infinity];
        for (let k = 0; k < size[0]; k++) {
          low = Math.min(low, at[k * 4 + 1]); high = Math.max(high, at[k * 4 + 1]);
          assert.ok(Math.abs(hold.slice(k * 4, k * 4 + 4).reduce((a, b) => a + b) - 255) < 4 && joint.slice(k * 4, k * 4 + 4).every((j) => j < CARRIES.length), `${name}: joints hold corner ${k}`);
        }
        const meters = tall / (high - low);
        assert.ok(Math.abs(low * meters) < 0.05, `${name} stands ${(low * meters).toFixed(2)} m off the ground`);
      });
    }
    assert.equal(from, bytes.length, "the file ends with the last shape");
  }
});

test("a foot on the ground stays where it is while someone walks", () => {
  for (const f of figures) {
    const body = bodyOf(f), out = new Float32Array(NUMBERS), stride = 0.8 * f.tall, seen = [];
    // One whole stride, in hundredths. The toes of a foot rest from just after its heel lands until it lifts.
    for (let i = 0; i <= 100; i++) { const gone = (i / 100) * stride, spots = poseOf(body, { gone, walk: 1, time: 0, seed: 0 }, out); assert.ok(out.every(Number.isFinite)); seen.push(TOES.map((j) => [spots[j][1], spots[j][2] + gone])); }
    for (const side of [0, 1]) {
      const rests = Array.from({ length: 42 }, (_, i) => seen[(i + 14 + side * 50) % 100][side]), along = rests.map(([, z], i) => z - ((i + 14 + side * 50) >= 100 ? 0 : stride) * (side ? 1 : 0));
      assert.ok(Math.max(...along) - Math.min(...along) < 0.02, `${f.name}: a foot slides by ${(Math.max(...along) - Math.min(...along)).toFixed(3)} m`);
      assert.ok(Math.max(...rests.map(([y]) => y)) - Math.min(...rests.map(([y]) => y)) < 0.02, `${f.name}: a foot floats`);
    }
  }
});

test("hands reach what they hold, and no arm is longer than it is", () => {
  for (const f of figures) {
    const body = bodyOf(f), out = new Float32Array(NUMBERS), at = [0.25, f.tall * 0.55, 0.35], near = poseOf(body, { ...still, left: { at, much: 1 }, right: { at: [-at[0], at[1], at[2]], much: 1 } }, out);
    WRISTS.forEach((j, i) => assert.ok(far(near[j], [i ? -at[0] : at[0], at[1], at[2]]) < 0.13, `${f.name}: the hand is ${far(near[j], at).toFixed(2)} m away`));
    const bone = (spots, a, b) => far(spots[a], spots[b]), out_ = poseOf(body, { ...still, left: { at: [0.3, 1, 5], much: 1 } }, out);
    for (const spots of [near, out_]) for (const [a, b] of [[7, 8], [8, 9], [17, 18], [18, 19]].filter(([, b]) => b !== 19)) assert.ok(Math.abs(bone(spots, a, b) - far(f.joints[a], f.joints[b])) < 1e-3, `${f.name}: bone ${a} keeps its length`);
  }
});

const file = { ways: [[0, 0, 300, 0, 0, 400], [100, 100, 600, 50]] }, ways = strollsIn(file);

test("passers walk from door to door and back, and never jump", () => {
  assert.deepEqual(ways[0].line.map((p) => p.map((v) => v + 0)), [[0, 0], [30, 0], [30, -40]]);
  assert.equal(ways[0].long, 70);
  for (const p of partiesOf(ways)) {
    let [last, inside, walks] = [null, 0, 0];
    for (let t = 0; t < 400; t += 0.25) {
      const now = partyAt(p, t);
      if (!now) inside++; else walks++;
      if (now && last) assert.ok(Math.hypot(now.x - last.x, now.z - last.z) <= p.speed * 0.25 + 1e-6);
      if (Boolean(now) !== Boolean(last) && t) assert.ok((now ?? last).show < 0.45, "someone turns up in the middle of the street");
      last = now;
    }
    assert.ok(inside && walks);
    assert.deepEqual(partyAt(p, 0), partyAt(p, 0));
  }
});

test("passers step aside for a visitor, and stay on one side", () => {
  for (const many of [1, 2]) for (const right of [-0.6, 0, 0.3, 0.7, 2]) {
    let [side, last] = [0, 0];
    for (let ahead = 4; ahead > -4; ahead -= 0.05) {
      const [by, now] = asideOf(many, ahead, right, side);
      side = now;
      assert.ok(Math.abs(by - last) < 0.12, `they jump by ${Math.abs(by - last).toFixed(2)} m`);
      if (Math.abs(ahead) < 0.7) for (let k = 0; k < many; k++) assert.ok(Math.abs(0.3 + k * 0.62 + by - right) > 0.79, `${many} people, ${right} m to the right`);
      last = by;
    }
    assert.equal(last, 0);
  }
});

test("ways lead around walls and things, and stay on the square", () => {
  const ring = [[0, 0], [90, 0], [90, 14], [0, 14]], wall = [[40, -1], [50, -1], [50, 8], [40, 8]], tree = [70, 7], doors = [[2, 13], [88, 1], [3, 1], [86, 13]];
  const lines = strollsOf({ ring, walls: [wall], things: [tree], doors, most: 6, seed: 3 });
  assert.equal(lines.length, 6);
  for (const line of lines) for (let i = 1; i < line.length; i++) for (let t = 0; t < 1; t += 0.1) {
    const [x, y] = [0, 1].map((k) => line[i - 1][k] + (line[i][k] - line[i - 1][k]) * t);
    assert.ok(x > -0.3 && x < 90.3 && y > -0.3 && y < 14.3, `${x}, ${y} is off the square`);
    assert.ok(!(x > 39.8 && x < 50.2 && y < 8.2), "a way leads through the wall");
    assert.ok(Math.hypot(x - tree[0], y - tree[1]) > 0.45, "a way leads through the tree");
  }
  assert.deepEqual(strollsOf({ ring, walls: [], things: [], doors: [[2, 13]] }), []);
  assert.deepEqual(waysOut(ring, [[[20, 7], [20, 27]], [[10, 20], [80, 20]]]).map((p) => p.map(Math.round)), [[20, 14]]);
});

test("the check finds ways that aren't any", () => {
  const good = JSON.parse(readFileSync(new URL("../../../places/de/oelde/strolls.json", import.meta.url), "utf8")), place = { reach: 6000, sources: [{ name: good.source }] };
  const bad = checkStrolls(good, place).length;
  assert.ok(checkStrolls({ ...good, ways: [[1, 2]] }, place).length > bad);
  assert.ok(checkStrolls({ ...good, ways: [[0, 0, 1e6, 0]] }, place).length > bad);
  assert.ok(checkStrolls({ ...good, ways: [] }, place).length > bad);
});
