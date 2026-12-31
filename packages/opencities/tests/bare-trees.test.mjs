import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { bareOf, ribbonsOf } from "../src/engine/bare.ts";
import { FAR, THICK } from "../src/engine/bare-shaders.ts";
import { FIRST, woodOf } from "../src/engine/bare-wood.ts";
import { leavesOn } from "../src/engine/seasons.ts";
import { VIEWS } from "../src/engine/tree-shaders.ts";
import { crownOn } from "../src/engine/trees.ts";

const NAMES = Object.keys(leavesOn({ day: 1 }).trees), TREES = await Promise.all(NAMES.map(async (name) => [name, await woodOf(name)]));

test("every tree that loses its leaves has branches and twigs that the shaders can draw", () => {
  for (const [name, lines] of TREES) {
    const twigs = lines.filter(({ rank }) => rank >= FIRST), corners = lines.reduce((n, { spots }) => n + spots.length * 2, 0);
    assert.ok(twigs.length > 1000 && lines.length - twigs.length > 150 && corners < 65536, `${name}: ${twigs.length} twigs of ${lines.length} lines, ${corners} corners`);
    for (const { spots, rank } of lines) {
      assert.ok(spots.length > 1 && (rank === 0 || (rank >= FIRST && rank <= 1)));
      // A tree is about 1 tall.
      for (const [x, y, z, thick] of spots) assert.ok([x, y, z].every((n) => Math.abs(n) < FAR) && y > -0.05 && y < 1.15 && thick > 0 && thick < THICK, `${name}: ${[x, y, z, thick]}`);
    }
  }
});

test("every twig grows out of wood that stays at least as long as itself", () => {
  for (const [name, lines] of TREES) {
    const spot = ([x, y, z]) => `${x} ${y} ${z}`, there = new Set([spot(lines[0].spots[0])]);
    let last = 0;
    for (const { spots, rank } of lines) {
      assert.ok(rank >= last, name); last = rank;
      if (rank) assert.ok(there.has(spot(spots[0])), `a twig of ${name} hangs in the air`);
      for (const s of spots) there.add(spot(s));
    }
  }
});

test("the same tree grows the same way every time, and the page can answer meanwhile", async () => {
  let pauses = 0;
  assert.deepEqual(await woodOf("oak", async () => { pauses++; }), TREES[0][1]);
  assert.ok(pauses > 5);
});

test("a branch has two corners at each spot, and the thick ones come first", () => {
  const lines = [{ rank: 0, spots: [[0, 0, 0, 0.04], [0, 0.4, 0, 0.03], [0, 0.8, 0, 0.001], [0, 1, 0, 0.001]] }, { rank: 0.5, spots: [[0, 1, 0, 0.0005], [0.1, 1, 0, 0.0002]] }], { spot, way, index, own, barked } = ribbonsOf(lines);
  assert.equal(index.length, 4 * 6); assert.equal(own, 2 * 6, "only what starts thick is wood that a tree always has");
  assert.deepEqual([...index], [[0, 1, 2, 3], [2, 3, 4, 5], [4, 5, 6, 7], [8, 9, 10, 11]].flatMap(([a, b, c, d]) => [c, a, b, d, c, b]));
  for (const v of [0, 1]) assert.ok(Math.abs((spot[(10 + v) * 4] / 32767) * FAR - 0.1) < 1e-4 && way[(10 + v) * 4] === 127);
  assert.deepEqual([way[3], way[7], way[35], way[39]], [-1, 1, -64, 64], "the side, and how soon it may go");
  assert.ok(barked > 0 && barked < 0.1, "nearly all of it is as thin as a twig");
});

test("the last corner of every triangle is on the right, and its spot shows whenever the other one does", () => {
  for (const [name, lines] of TREES) {
    const { way, spot, index } = ribbonsOf(lines);
    for (let i = 0; i < index.length; i += 3) { const [a, b, c] = index.slice(i, i + 3); assert.ok(way[c * 4 + 3] > 0 && spot[c * 4 + 3] >= Math.max(spot[a * 4 + 3], spot[b * 4 + 3]) * 0.85, name); }
  }
});

test("a tree is only drawn without leaves when all of its kind have lost them", () => {
  const dates = { leaf: 110, color: 280, fall: 300 };
  assert.deepEqual([20, 95, 110, 142, 200, 274, 285, 300, 330, 360].map((day) => crownOn(day, dates)), ["bare", "bare", "some", "full", "full", "full", "some", "some", "bare", "bare"]);
});

test("branches grow one tree after the other, stand on the nearest trees, and get their pictures", async () => {
  const crowns = new THREE.Group(), blank = new THREE.Texture(), own = { uSheet: { value: new THREE.Vector2(2, 2) }, uSide: { value: 256 }, uBare: { value: blank }, uFiner: { value: 0 }, uBarked: { value: [0, 0, 0, 0] } };
  const sheets = [], drawn = [], bare = bareOf({ crowns, defines: {}, small: true, most: 5, blank, sheets, wake() {} });
  const renderer = { xr: { enabled: false }, autoClear: true, getRenderTarget: () => null, setRenderTarget() {}, getClearColor: (c) => c, getClearAlpha: () => 1, setClearColor() {}, clear: () => drawn.push("clear"), render: ({ geometry, material }) => drawn.push([material.uniforms.uShape.value, geometry.instanceCount]) };
  assert.ok(!bare.shoot(renderer));
  // This sheet came later.
  sheets.push({ names: ["young", null, "birch", "birch"], kinds: [0, 1, 2, 2].map((picture) => ({ picture })), own });
  for (let i = 0; i < 400 && drawn.length < 3; i++) { bare.shoot(renderer); await new Promise((go) => setTimeout(go, 5)); }
  assert.deepEqual(drawn, ["clear", [0, VIEWS ** 2], [2, VIEWS ** 2]], "one tree for each name, and nothing for a kind that stays green");
  assert.ok(renderer.autoClear && own.uBare.value.image.width === 2 * VIEWS * 128 && own.uFiner.value === 1);
  assert.ok(own.uBarked.value[0] > 0 && own.uBarked.value[1] === 0 && own.uBarked.value[2] === own.uBarked.value[3]);
  const meshes = crowns.children[0].children, tree = (kind, k) => [0, { family: 0, spots: Float32Array.of(k, k, k, k), under: Float32Array.of(0, 0, 0, kind) }, 0], many = () => meshes.map((m) => [m.visible, m.geometry.instanceCount]);
  bare.from([tree(0, 1), tree(1, 2), tree(2, 3), tree(3, 4)], leavesOn({ day: 20 }));
  assert.deepEqual(many(), [[true, 1], [true, 2]]);
  assert.deepEqual([...meshes[1].geometry.getAttribute("aTree").array.slice(4, 8)], [4, 4, 4, 4]);
  bare.from(Array.from({ length: 9 }, () => tree(0, 1)), leavesOn({ day: 20 })); assert.deepEqual(many(), [[true, 5], [false, 0]], "never more than fit");
  bare.from([tree(0, 1), tree(2, 3)], leavesOn({ day: 200 })); assert.deepEqual(many(), [[false, 0], [false, 0]], "none in summer");
  bare.dispose(); assert.ok(own.uBare.value === blank && !crowns.children.length);
});
