import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkStrolls } from "../src/check.mjs";
import { roomAlong, roomOf, strollsOf, waysOut } from "../src/builder/strolls.mjs";
import { wayOf } from "../src/engine/bus-times.ts";
import { asideOf, barred, partiesOf, partyAt, STRAIGHT } from "../src/engine/passers.ts";
import { bodyOf, CARRIES, NUMBERS, poseOf } from "../src/engine/people-pose.ts";
import { bytesOf } from "../src/engine/pictures.ts";
import { shapeOf, sizeOf } from "../src/engine/skins.ts";
import { BYTES as ATHLETES_CLOSE } from "../src/engine/people/athletes-close.ts";
import * as athletes from "../src/engine/people/athletes.ts";
import { BYTES as CREW_CLOSE } from "../src/engine/people/crew-close.ts";
import * as crew from "../src/engine/people/crew.ts";
import { BYTES as PASSERS_CLOSE } from "../src/engine/people/passers-close.ts";
import * as passers from "../src/engine/people/passers.ts";

const figures = [...crew.FIGURES, ...passers.FIGURES, ...athletes.FIGURES], TOES = [19, 23], WRISTS = [9, 14];
const still = { gone: 0, walk: 0, time: 0, seed: 0.3 }, far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test("each figure unpacks into three whole shapes that stand on the ground", () => {
  for (const [{ FIGURES, BYTES }, close] of [[crew, CREW_CLOSE], [passers, PASSERS_CLOSE], [athletes, ATHLETES_CLOSE]]) {
    // The most detailed shapes are in a file of their own.
    const files = [close, BYTES].map(bytesOf), ends = [0, 0];
    for (const { name, tall, shapes, joints } of FIGURES) {
      assert.deepEqual([joints.length, shapes.length], [CARRIES.length, 3], name);
      shapes.forEach((size, i) => {
        const file = Math.min(1, i), g = shapeOf(files[file], ends[file], size), at = g.getAttribute("aAt").array, hold = g.getAttribute("aHold").array, joint = g.getAttribute("aJoints").array;
        ends[file] += sizeOf(size);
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
    assert.deepEqual(ends, files.map((f) => f.length), "each file ends with its last shape");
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

test("no coat tears open below an arm that reaches up to the buttons of the lift", () => {
  const file = bytesOf(CREW_CLOSE);
  let from = 0;
  for (const f of crew.FIGURES) {
    const g = shapeOf(file, from, f.shapes[0]), [at, joint, hold] = ["aAt", "aJoints", "aHold"].map((n) => g.getAttribute(n).array), index = g.index.array, body = bodyOf(f), out = new Float32Array(NUMBERS);
    from += sizeOf(f.shapes[0]);
    /** How long the edges of the triangles are in a pose, in meters. */
    const edges = (act) => {
      poseOf(body, { ...still, ...act }, out);
      const spots = Array.from({ length: at.length / 4 }, (_, i) => [0, 4, 8].map((row) => [0, 1, 2, 3].reduce((sum, k) => { const m = joint[i * 4 + k] * 12 + row; return sum + (hold[i * 4 + k] / 255) * ((out[m] * at[i * 4] + out[m + 1] * at[i * 4 + 1] + out[m + 2] * at[i * 4 + 2]) / 1e4 + out[m + 3]); }, 0)));
      return Array.from(index, (a, i) => far(spots[a], spots[index[i % 3 === 2 ? i - 2 : i + 1]]));
    };
    const rest = edges(), up = { much: 1, point: [0, 0.35, 1], palm: [0, -1, 0.3] }, now = edges({ left: { ...up, at: [0.145, 1.85, 0.53] }, right: { ...up, at: [-0.145, 1.85, 0.53] } });
    const torn = now.filter((long, i) => rest[i] > 0.004 && long > 5 * rest[i]).length, most = now.reduce((most, long, i) => Math.max(most, long - rest[i]), 0);
    assert.ok(torn < 10 && most < 0.09, `${f.name}: ${torn} edges get more than five times as long, and one ${(most * 100).toFixed(1)} cm longer`);
  }
});

const ways = [[0, 0, 300, 0, 0, 400], [100, 100, 600, 50], [0, 0, 500, 0]].map(wayOf);

test("passers walk from door to door and back, and never jump", () => {
  const parties = partiesOf(ways, ways.map((w) => Array(w.at.length - 1).fill(30)), passers.FIGURES);
  assert.deepEqual(parties.map((p) => p.who.map((w) => passers.FIGURES[w.figure].name)), [["karin"], ["jan"], ["anna", "mia"]]);
  assert.deepEqual(parties[2].who.map((w) => w.child), [false, true]);
  assert.ok(parties[2].speed < 1.17, "a child sets the pace");
  for (const p of parties) {
    let [last, inside, walks] = [null, 0, 0];
    for (let t = 0; t < 400; t += 0.25) {
      const now = partyAt(p, t);
      if (!now) inside++; else walks++;
      if (now && last) assert.ok(Math.hypot(now.x - last.x, now.z - last.z) <= p.speed * 0.25 + 1e-4);
      if (Boolean(now) !== Boolean(last) && t) assert.ok((now ?? last).show < 0.45, "someone turns up in the middle of the street");
      last = now;
    }
    assert.ok(inside && walks);
    assert.deepEqual(partyAt(p, 0), partyAt(p, 0));
  }
});

/** Lets a visitor or a cart meet some passers, and says how close they came and how fast they stepped aside. `spot` is where that one is after some seconds, ahead of where the passers set out and to the right, and `free` the room beside them on their way. */
function meet({ many, r, spot, free = () => 4, seconds = 14 }) {
  let step = STRAIGHT, gone = 0, near = Infinity, fast = 0, wide = [0, 0];
  for (let t = 0; t < seconds; t += 1 / 30) {
    const [ahead, right] = spot(t), last = step;
    step = asideOf(many, [[ahead - gone, right, r]], free(gone), step, 1 / 30);
    gone += (1.3 * step.pace) / 30;
    fast = Math.max(fast, Math.abs(step.by - last.by) * 30);
    const at = Array.from({ length: many }, (_, k) => 0.3 + k * 0.62 + step.by);
    near = Math.min(near, ...at.map((x) => Math.hypot(ahead - gone, right - x) - r));
    wide = [Math.min(wide[0], ...at), Math.max(wide[1], ...at)];
  }
  return { step, gone, near, fast, wide };
}
test("passers step aside for a visitor or a cart, and go on afterwards", () => {
  for (const many of [1, 2]) for (const r of [0.3, 1.25]) for (const right of [-0.6, 0, 0.3, 0.7, 2]) for (const comes of [0, 1.3]) {
    const { step, gone, near, fast } = meet({ many, r, spot: (t) => [8 - comes * t, right] }), what = `${many} people, ${right} m to the right`;
    assert.ok(near > 0.35, `${what}: ${near.toFixed(2)} m away`);
    assert.ok(fast < 1.2, `${what}: they jump`);
    assert.ok(gone > 16 && Math.abs(step.by) < 0.05, `${what}: they don't go on`);
  }
});
test("passers let someone cross, and aren't pushed along", () => {
  for (const many of [1, 2]) for (const start of [-3, 3]) for (const speed of [0.7, 1.4]) {
    const { fast, wide, gone } = meet({ many, r: 0.3, spot: (t) => [5, start - Math.sign(start) * speed * t] });
    assert.ok(fast < 1.2 && wide[0] > -2.2 && wide[1] < 3.2, JSON.stringify({ many, start, speed, fast, wide }));
    assert.ok(gone > 12);
  }
});
test("passers wait instead of walking into a wall, and use the side that has room", () => {
  const { gone, near, wide } = meet({ many: 2, r: 0.3, spot: () => [8, 0.5], free: () => 1 });
  assert.ok(gone < 7.6 && near > 0.35 && wide[1] < 1 && wide[0] > -0.8, `they wait: ${JSON.stringify({ gone, near, wide })}`);
  // The side that they chose ends at a wall, so they take the other one.
  const tight = meet({ many: 1, r: 0.3, spot: () => [6, 0.2], free: (gone) => (gone > 3.2 ? 1.2 : 4) });
  assert.ok(tight.near > 0.35 && tight.wide[1] < 1 && tight.wide[0] < -0.5 && tight.gone > 14, JSON.stringify(tight));
});

test("nobody walks through what a page puts up in the street", () => {
  const across = wayOf([0, 0, 100, 0, 0, 100]), beside = wayOf([0, 50, 100, 0]);
  assert.deepEqual(barred([across, beside], [{ x: 10.5, z: -8 }]), [true, false]);
  assert.deepEqual(barred([across, beside], [{ x: 5, z: -2.5 }]), [false, false]);
});

test("ways lead around walls and things, and stay on the square", () => {
  const ring = [[0, 0], [90, 0], [90, 14], [0, 14]], wall = [[40, -1], [50, -1], [50, 8], [40, 8]], tree = [70, 7], doors = [[2, 13], [88, 1], [3, 1], [86, 13]];
  const free = roomOf({ walls: [wall], things: [tree] }), lines = strollsOf({ ring, free, doors, most: 6, seed: 3 });
  assert.equal(lines.length, 6);
  for (const line of lines) for (let i = 1; i < line.length; i++) for (let t = 0; t < 1; t += 0.1) {
    const [x, y] = [0, 1].map((k) => line[i - 1][k] + (line[i][k] - line[i - 1][k]) * t);
    assert.ok(x > -0.3 && x < 90.3 && y > -0.3 && y < 14.3, `${x}, ${y} is off the square`);
    assert.ok(!(x > 39.1 && x < 50.9 && y < 8.9), "a way leads too close to the wall");
    assert.ok(Math.hypot(x - tree[0], y - tree[1]) > 1, "a way leads through the tree");
  }
  assert.deepEqual(strollsOf({ ring, free, doors: [[2, 13]] }), []);
  assert.deepEqual([[45, 4], [45, 9], [70, 9.2], [20, 7]].map((p) => Math.round(free(p) * 10)), [0, 10, 20, 40]);
  assert.deepEqual(roomAlong([[60, 7], [70, 9.2], [80, 7]], free).map((v) => v > 1.8 && v < 2), [true, true]);
  assert.deepEqual(waysOut(ring, [[[20, 7], [20, 27]], [[10, 20], [80, 20]]]).map((p) => p.map(Math.round)), [[20, 14]]);
});

test("the check finds ways that aren't any", () => {
  const good = JSON.parse(readFileSync(new URL("../../../places/de/oelde/strolls.json", import.meta.url), "utf8")), place = { reach: 6000, sources: [{ name: good.source }] };
  const bad = checkStrolls(good, place).length;
  assert.ok(checkStrolls({ ...good, ways: [[1, 2]] }, place).length > bad);
  assert.ok(checkStrolls({ ...good, ways: [[0, 0, 1e6, 0]] }, place).length > bad);
  assert.ok(checkStrolls({ ...good, ways: [] }, place).length > bad);
  assert.ok(checkStrolls({ ...good, room: good.room.slice(1) }, place).length > bad);
});
