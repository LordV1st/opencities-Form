import assert from "node:assert/strict";
import test from "node:test";
import { groundFrom } from "../src/builder/bridges.mjs";
import { cutsOf, reliefFrom } from "../src/builder/relief.mjs";
import { checkRelief } from "../src/check.mjs";
import { buildHills, eachGround, groundOf, leanOf } from "../src/engine/hills.ts";
import { patchShaper } from "../src/engine/relief-patches.ts";
import { numbersOf, written } from "../src/engine/heights.ts";
import { middlesIn, PARTS, reliefNow, reliefOf, settle, stampOf } from "../src/engine/relief.ts";

// 41 by 41 corners, 16 m apart, on flat land 20 m up. A dam 4 m high crosses it, with a wavy way and steep sides, and the coarse corners miss most of it.
const across = 41, half = 320, wide = (across - 1) * PARTS + 1, step = (2 * half) / (wide - 1), hills = { half, across, low: 0, steps: [200, ...Array(across ** 2 - 1).fill(0)] };
const land = (x, z) => 20 + 4 * Math.max(0, Math.min(1, 3 - Math.abs(x - 40 * Math.sin(z / 70)) / 6)), room = (n) => Float32Array.from({ length: n ** 2 }, () => 0.14);
const scanOf = (f) => Float32Array.from({ length: wide * wide }, (_, k) => f((k % wide) * step - half, Math.floor(k / wide) * step - half));
const { file, relief } = reliefFrom(scanOf(land), hills, room(across)), read = () => reliefNow(hills, JSON.parse(JSON.stringify(file)));

test("numbers survive being written as text, also large ones", () => {
  const all = [0, 1, -1, 4, -4, 5, -5, 0, 11, 12, -12, 44, -44, 45, -45, 600, -600, 3000, -3000, 0, 2];
  for (const list of [all, all.slice(1), all.slice(0, -2), [7], [0], []]) assert.deepEqual([...numbersOf(written(list))], list);
  assert.equal(written([0, 0, 1, -1]).length, 2, "small ones share a letter");
  assert.ok(!/["\\]/.test(written(Array.from({ length: 89 }, (_, i) => i - 44))), "JSON has nothing to escape");
});

test("the viewer reads the same ground that was written", async () => {
  const back = read();
  assert.deepEqual(back.fine, relief.fine);
  assert.deepEqual(back.up, relief.up);
  let rests = 0;
  assert.deepEqual((await reliefOf(hills, file, async () => { rests++; })).fine, relief.fine);
});

test("a dam gets its real shape, and flat land stays as it is", () => {
  const ground = groundOf({ ...hills, relief: read() }), was = groundOf(hills);
  let off = 0, before = 0;
  for (let z = -300; z < 300; z += 7) for (let x = -300; x < 300; x += 3) { off = Math.max(off, Math.abs(ground(x, z) - land(x, z))); before = Math.max(before, Math.abs(was(x, z) - land(x, z))); }
  assert.ok(before > 3.9 && off < 0.6, `${before.toFixed(2)} m off before, ${off.toFixed(2)} m now`);
  assert.equal(relief.cuts[across * 5 + 2], 0);
  assert.equal(ground(-250, 100), 20);
  assert.equal(groundFrom({ ...hills, relief })([40, -60]), ground(20, 30), "the builder reads the same ground");
});

test("ground that was made by hand stays", () => {
  // One square with a hole 6 m deep, as under a railway bridge, which the scan doesn't show.
  const at = 20 * across + 30, own = Array.from({ length: PARTS ** 2 }, (_, i) => { const a = i % PARTS, b = Math.floor(i / PARTS); return a > 1 && b > 1 ? 140 : 200; });
  const dug = { ...hills, fine: { across: PARTS, squares: [at], steps: own.map((v, i) => v - (i ? own[i - 1] : 0)) } }, made = reliefFrom(scanOf(land), dug, room(across)), a = groundOf(dug), b = groundOf({ ...dug, relief: reliefNow(dug, made.file) });
  const x0 = 160, z0 = 0;
  for (let z = 1; z < 15; z += 1.7) for (let x = 1; x < 15; x += 1.7) assert.ok(Math.abs(a(x0 + x, z0 + z) - b(x0 + x, z0 + z)) < 0.02, `at ${x}, ${z}`);
  // A later change by hand must not shift how the rest of the file is read.
  const far = groundOf({ ...dug, relief: reliefNow(dug, file) }), usual = groundOf({ ...hills, relief });
  for (let z = -300; z < -40; z += 11) for (let x = -300; x < 300; x += 7) assert.equal(far(x, z), usual(x, z));
});

test("patches leave no gap, and lie where things stand", () => {
  const shape = patchShaper(relief), ground = groundOf({ ...hills, relief }), C = 32;
  /** Sides that only one triangle has: the rim of the shape, which must lie on the patch's border. */
  const rim = (box, full, loose) => {
    const g = shape(box, full, loose), p = g.getAttribute("position").array, index = g.getIndex().array, sides = new Map();
    for (let i = 0; i < p.length; i += 3) assert.ok(Math.abs(p[i + 1] - ground(p[i], p[i + 2])) < 0.011, "a corner is on the ground");
    const name = (k) => `${p[k * 3].toFixed(2)},${p[k * 3 + 1].toFixed(3)},${p[k * 3 + 2].toFixed(2)}`;
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i], index[i + 1], index[i + 2]], up = (p[b * 3 + 2] - p[a * 3 + 2]) * (p[c * 3] - p[a * 3]) - (p[b * 3] - p[a * 3]) * (p[c * 3 + 2] - p[a * 3 + 2]);
      assert.ok(up > 0, "every triangle has some size and faces up");
      for (const [q, r] of [[a, b], [b, c], [c, a]]) { const back = `${name(r)}|${name(q)}`; if (!sides.delete(back)) sides.set(`${name(q)}|${name(r)}`, [q, r].map((k) => [p[k * 3], p[k * 3 + 2]])); }
    }
    const [x0, z0, x1, z1] = box.map((v) => (v * 2 * half) / (across - 1) - half), on = ([x, z]) => [x - x0, z - z0, x - x1, z - z1].some((d) => Math.abs(d) < 1e-3);
    for (const ends of sides.values()) assert.ok(ends.every(on), "nothing is open inside");
    return new Set([...sides.keys()].map((k) => k.split("|").sort().join("|")));
  };
  const west = [0, 0, C, C], east = [C, 0, across - 1, C], line = ((C * 2 * half) / (across - 1) - half).toFixed(2), shared = (s) => [...s].filter((k) => k.split("|").every((c) => c.startsWith(`${line},`))).sort();
  const [a, ...others] = [[west, true], [west, false], [west, false, true], [east, true], [east, false], [east, false, true]].map((p) => shared(rim(...p)));
  assert.ok(a.length >= C);
  for (const other of others) assert.deepEqual(other, a);
  assert.ok(shape(west, false, true).index.count < shape(west, false).index.count / 2, "a loose one has far fewer triangles");
});

test("the ground starts loose, gets its squares after the first view, and stays simple where nothing is drawn", () => {
  // The dam crosses the west of a wide map. East of it, the ground has only every fourth height, and nothing to add.
  const n = 129, big = { half: 1024, across: n, low: 0 }, side = (n - 1) * PARTS + 1, up = Array.from({ length: n * n }, (_, k) => 200 + (k % n < 72 ? 0 : (k % n) - 72)), own = { ...big, steps: up.map((v, k) => v - (k ? up[k - 1] : 0)) };
  const scan = Float32Array.from({ length: side * side }, (_, k) => land((k % side) * 2 - 1024 + 600, Math.floor(k / side) * 2 - 1024)), room = Float32Array.from({ length: n * n }, (_, k) => (k % n < 64 ? 0.14 : Infinity)), made = reliefFrom(scan, own, room).relief;
  assert.ok(made.cuts.every((c, k) => !c || k % n < 64) && made.cuts.some(Boolean));
  assert.equal(made.up[80], Math.fround(20.8), "outside, the ground keeps its height");
  const ground = buildHills({ ...own, relief: made }, [], {}), at = { x: -600, z: 0 }, corners = () => ground.mesh.children.reduce((sum, c) => sum + c.geometry.attributes.position.count, 0), first = corners(), pieces = ground.mesh.children.length;
  assert.equal(pieces, 1 + 4 + 2, "four patches with the dam in one piece, four beside them with nothing to add, and two larger pieces in the east");
  // How much land the triangles that are drawn cover, seen from above.
  const covered = () => ground.mesh.children.reduce((sum, { geometry: g, material }) => {
    const p = g.attributes.position.array, index = g.index.array;
    for (const { start, count } of Array.isArray(material) ? g.groups : [{ start: 0, count: index.length }]) for (let i = start; i < start + count; i += 3) { const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]; sum += ((p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2])) / 2; }
    return sum;
  }, 0), whole = 2048 ** 2, piece = ground.mesh.children.find((c) => Array.isArray(c.material));
  assert.ok(Math.abs(covered() - whole) < 1);
  assert.ok(ground.growing());
  for (let i = 0; i < 50 && ground.growing(); i++) ground.follow(at, at, 1500);
  assert.ok(!ground.growing() && ground.status().fine > 0 && corners() > first * 2);
  assert.equal(ground.mesh.children.length, pieces + ground.status().fine);
  assert.ok(Math.abs(covered() - whole) < 1, "a patch with every height takes the place of the one in the piece");
  ground.follow(at, at, 9000);
  assert.equal(ground.status().fine, 0);
  assert.equal(ground.mesh.children.length, pieces);
  assert.ok(Math.abs(covered() - whole) < 1);
  assert.deepEqual(piece.geometry.groups, [{ start: 0, count: piece.geometry.index.count, materialIndex: 0 }], "all of it is drawn in one go again");
  assert.ok(piece.geometry.attributes.position.count >= 4 * 33 * 33);
  ground.dispose();
});

test("only the patches around the eye have streets in their shader, and only once those have come", () => {
  const uniforms = { uSharpWide: { value: [1] }, uFloorOn: { value: 0 } }, ground = buildHills({ ...hills, relief }, [], uniforms), drawn = () => { const all = []; eachGround(ground.mesh, (o) => all.push(o)); return all; };
  const look = (x) => { for (let i = 0; i < 50; i++) ground.follow({ x, y: 30, z: 0 }, { x, y: 30, z: 0 }, 60); return drawn().filter((o) => [o.material].flat()[0].defines.FLOORED); };
  assert.ok(ground.material.defines.FLOORED, "whatever else wears the ground, such as a bank, has them");
  assert.equal(look(0).length, 0);
  uniforms.uFloorOn.value = 1;
  const close = look(0);
  assert.ok(close.length > 0 && close.every((o) => o.material === ground.material));
  assert.equal(drawn().length, ground.mesh.children.length, "whoever goes through the ground finds these too");
  assert.equal(look(5000).length, 0);
  ground.dispose();
});

test("the shader with streets is built for a shape like the ground's, in the light of its scene, and after a neighbor taught it", async () => {
  const ground = buildHills({ ...hills, relief }, [], { uSharpWide: { value: [1] }, uFloorOn: { value: 0 } }), taught = [], built = [], scene = { userData: { teach: (o) => taught.push(o.material) } };
  await ground.floor({ async compileAsync(o, _, where) { assert.equal(taught.length, 1); built.push([o.material, Object.keys(o.geometry.attributes).sort(), where]); } }, scene);
  const [{ geometry }] = ground.mesh.children;
  assert.deepEqual(taught, [ground.material]);
  assert.equal(built.length, 1); assert.equal(built[0][0], ground.material); assert.equal(built[0][2], scene);
  assert.deepEqual(built[0][1], Object.keys(geometry.attributes).sort());
  assert.ok(built[0][1].includes("normal") && built[0][1].includes("position"));
  ground.dispose();
});

test("a raised road that the finer ground would bury comes up", () => {
  const ground = (x) => (x > 20 && x < 40 ? 6 : 0), decks = [[8, 0, 0, 4, 200, 0, 4], [8, 0, 200, 20, 200, 200, 20], [0.4, 0, 0, 0, 200, 0, 0]], free = structuredClone(decks);
  settle(decks, ground);
  const [, ...line] = decks[0];
  for (let i = 0; i < line.length; i += 3) assert.ok(line[i + 2] / 2 >= ground(line[i] / 2));
  assert.deepEqual([line.slice(0, 3), line.slice(-3)], [[0, 0, 4], [200, 0, 4]], "its ends stay");
  assert.deepEqual(decks.slice(1), free.slice(1), "a high road and a cable stay as they are");
  const once = structuredClone(decks);
  settle(decks, ground);
  assert.deepEqual(decks, once, "a second time changes nothing");
});

test("the check knows a file for other ground, and one that is cut short", () => {
  assert.deepEqual(checkRelief(file, hills), []);
  assert.deepEqual(middlesIn(across, relief.cuts), file.middles.map((t) => numbersOf(t).length));
  assert.match(checkRelief(file, { ...hills, steps: hills.steps.with(3, 1) })[0], /other ground/);
  assert.notEqual(stampOf(hills), stampOf({ ...hills, fine: { across: PARTS, squares: [4], steps: [] } }));
  assert.match(checkRelief({ ...file, middles: [file.middles[0], file.middles[1], file.middles[2].slice(1)] }, hills)[0], /cut short/);
  assert.match(checkRelief({ ...file, cuts: written([9]) }, hills)[0], /cuts/);
  assert.match(checkRelief(file, undefined)[0], /ground heights/);
  assert.equal(reliefNow({ ...hills, across: 40 }, file), null, "the viewer leaves it out");
});

test("away from streets and houses, only large shapes count", () => {
  const near = cutsOf(scanOf(land), across, room(across)).reduce((n, c) => n + (c > 0), 0), far = cutsOf(scanOf((x, z) => 20 + (land(x, z) - 20) / 8), across, new Float32Array(across ** 2).fill(1)).reduce((n, c) => n + (c > 0), 0);
  assert.ok(near > 40);
  assert.equal(far, 0);
});

test("a tree's shadow leans with the land around it, not with a ditch beside the tree", () => {
  const [east, south] = leanOf((x, z) => 7 + x * 0.1 - z * 0.2, 30, -12, 15);
  assert.ok(Math.abs(east - 0.1) < 1e-9 && Math.abs(south + 0.2) < 1e-9, "on an even slope it is that slope");
  const ditch = (x) => (Math.abs(x - 8) < 2 ? 18 : 20), before = Math.abs(ditch(8) - ditch(-8)) / 16;
  assert.ok(before > 0.1 && Math.hypot(...leanOf(ditch, 0, 0, 15)) < 0.02);
});
