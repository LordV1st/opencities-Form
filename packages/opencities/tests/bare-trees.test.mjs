import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { bareOf, ribbonsOf } from "../src/engine/bare.ts";
import { FAR, THICK } from "../src/engine/bare-shaders.ts";
import { woodOf } from "../src/engine/bare-wood.ts";
import { VIEWS } from "../src/engine/tree-shaders.ts";

const FAMILIES = { broadleaf: ["oak", "lime", "maple", "young"], woods: ["beech", "birch", "alder", "poplar", null, "larch"] };
const TREES = Object.entries(FAMILIES).flatMap(([family, names]) => woodOf(family).flatMap((lines, i) => (lines ? [[names[i], lines]] : [])));

test("every tree that loses its leaves has branches and twigs, and a pine has none", () => {
  for (const [family, names] of Object.entries(FAMILIES)) assert.deepEqual(woodOf(family).map(Boolean), names.map(Boolean), family);
  for (const [name, lines] of TREES) {
    const twigs = lines.filter(({ rank }) => rank > 0), corners = lines.reduce((n, { spots }) => n + spots.length * 2, 0);
    assert.ok(name === "larch" ? !twigs.length : twigs.length > 1000, `${name} has ${twigs.length} twigs`);
    assert.ok(corners < 65536, `${name} has ${corners} corners`);
    // The shaders can only say so much, and a tree is about 1 tall.
    for (const { spots, rank } of lines) {
      assert.ok(spots.length > 1 && rank >= 0 && rank <= 1);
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
      if (rank > 0) assert.ok(there.has(spot(spots[0])), `a twig of ${name} hangs in the air`);
      for (const s of spots) there.add(spot(s));
    }
  }
});

test("the same tree gets the same twigs every time", () => assert.deepEqual(woodOf("broadleaf")[0], TREES[0][1]));

test("a branch has two corners at each spot, and the thick ones come first", () => {
  const lines = [{ rank: 0, spots: [[0, 0, 0, 0.04], [0, 0.4, 0, 0.03], [0, 0.8, 0, 0.001], [0, 1, 0, 0.001]] }, { rank: 0.5, spots: [[0, 1, 0, 0.0005], [0.1, 1, 0, 0.0002]] }], { spot, way, index, own } = ribbonsOf(lines);
  assert.equal(index.length, 4 * 6); assert.equal(own, 2 * 6, "only what starts thick is wood that a tree always has");
  assert.deepEqual([...index.slice(0, 6)], [0, 1, 2, 2, 1, 3]);
  for (const v of [0, 1]) assert.ok(Math.abs((spot[(10 + v) * 4] / 32767) * FAR - 0.1) < 1e-4 && way[(10 + v) * 4] === 127);
  assert.deepEqual([way[3], way[7], way[35], way[39]], [-1, 1, -64 + 1, 64], "the side, and how soon it may go");
});

test("branches stand on the nearest trees, and their pictures are taken one tree at a time", () => {
  const crowns = new THREE.Group(), blank = new THREE.Texture(), small = true, most = 5, bare = bareOf({ crowns, defines: {}, small, most, blank });
  const own = { uSheet: { value: new THREE.Vector2(2, 2) }, uSide: { value: 256 }, uBare: { value: blank }, uFiner: { value: 0 } }, kinds = [0, 1, 1, 2].map((picture) => ({ picture }));
  bare.join({ name: "broadleaf", names: ["oak", "lime", null, "maple"], kinds, side: 256, own });
  assert.equal(bare.many(), 1); assert.ok(own.uBare.value !== blank && own.uFiner.value === 1 && own.uBare.value.image.width === 2 * VIEWS * 128);
  const meshes = crowns.children[0].children, tree = (kind, k) => [0, { family: 0, spots: Float32Array.of(k, k, k, k), under: Float32Array.of(0, 0, 0, kind) }, 0];
  assert.equal(meshes.length, 3, "nothing for a kind that stays green");
  bare.from([...Array.from({ length: 4 }, (_, k) => tree(1, k + 1)), tree(2, 9)]);
  assert.deepEqual(meshes.map((m) => [m.visible, m.geometry.instanceCount]), [[false, 0], [true, 4], [false, 0]]);
  assert.deepEqual([...meshes[1].geometry.getAttribute("aTree").array.slice(4, 8)], [2, 2, 2, 2]);
  const drawn = [], renderer = { xr: { enabled: false }, autoClear: true, getRenderTarget: () => null, setRenderTarget() {}, getClearColor: (c) => c, getClearAlpha: () => 1, setClearColor() {}, clear: () => drawn.push("clear"), render: ({ geometry, material }) => drawn.push([material.uniforms.uShape.value, geometry.instanceCount]) }, all = ["clear", [0, VIEWS ** 2], [1, VIEWS ** 2], [2, VIEWS ** 2]];
  while (bare.shoot(renderer)) assert.ok(drawn.length < 9);
  assert.deepEqual(drawn, all); assert.ok(renderer.autoClear);
  bare.again(); while (bare.shoot(renderer)); assert.deepEqual(drawn, [...all, ...all], "again after the graphics chip lost them");
  bare.dispose(); assert.ok(own.uBare.value === blank && !crowns.children.length);
});
