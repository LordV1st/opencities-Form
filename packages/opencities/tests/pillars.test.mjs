import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { pillarsOf, risen } from "../src/engine/pillars.ts";

const LIST = ["a", "b", "c"].map((id, i) => ({ id, at: [0, i * 4], facing: 180, tall: 2 + i, wide: 0.4, deep: 0.3, color: "#2171b5", number: 1900 + i, ...(id === "b" && { name: "B" }) }));
/** Three pillars, 4 m apart from west to east, on ground that rises by a tenth to the east. */
const made = (still) => { const scene = new THREE.Scene(); return { scene, pillars: pillarsOf({ list: LIST, ground: (x) => x / 10, scene, uniforms: {}, spot: ([lat, lon]) => [lon, -lat], still, wake() {} }) }; };
/** Looks north at the one in the middle from 20 m away. */
const camera = new THREE.PerspectiveCamera(40, 2, 0.1, 100);
camera.position.set(4, 2, 20); camera.lookAt(4, 1.5, 0); camera.updateMatrixWorld();
const at = (x, y) => { const v = new THREE.Vector3(x, y, 0).project(camera); return [(v.x * 0.5 + 0.5) * 800, (0.5 - v.y * 0.5) * 400]; };
const sizes = (scene) => { const matrix = new THREE.Matrix4(), size = new THREE.Vector3(); return LIST.map((_, i) => { scene.children[0].getMatrixAt(i, matrix); size.setFromMatrixScale(matrix); return [size.x, size.y, size.z].map((n) => Math.round(n * 1000) / 1000); }); };

test("they rise one after another and sink all at once", () => {
  assert.deepEqual([risen(0, 0, 3), risen(0, 2, 3), risen(1, 0, 3), risen(1, 2, 3)], [0, 0, 1, 1]);
  assert.ok(risen(0.3, 0, 3) === 1 && risen(0.3, 2, 3) === 0);
  assert.equal(risen(1, 0, 1), 1, "also when there is only one");
  const { pillars, scene } = made(false);
  assert.deepEqual(sizes(scene).map((s) => s[1]), [0.001, 0.001, 0.001]);
  assert.equal(pillars.step(1), true);
  assert.ok(sizes(scene)[0][1] === 2 && sizes(scene)[2][1] < 0.01);
  pillars.step(9);
  assert.deepEqual(sizes(scene).map((s) => s[1]), [2, 3, 4]);
  pillars.sink();
  assert.equal(pillars.step(0.3), true, "it is still on its way down");
  assert.equal(pillars.step(9), false);
  pillars.dispose();
  assert.equal(scene.children.length, 0);
});

test("without movement they stand at once, and are gone at once", () => {
  const { pillars, scene } = made(true);
  pillars.step(0);
  assert.deepEqual(sizes(scene).map((s) => s[1]), [2, 3, 4]);
  // On a slope the foot is at the lowest corner.
  assert.deepEqual(pillars.status().all.map(({ y }) => Math.round(y * 100) / 100), [-0.02, 0.38, 0.78]);
  pillars.sink();
  assert.equal(pillars.step(0), false);
});

test("the marked one is wider, and only one is marked", () => {
  const { pillars, scene } = made(true), wide = () => sizes(scene).map((s) => s[0]);
  pillars.mark("b");
  assert.deepEqual([pillars.status().marked, wide()], ["b", [0.4, 0.6, 0.4]]);
  pillars.mark("c");
  assert.deepEqual([pillars.status().marked, wide()], ["c", [0.4, 0.4, 0.6]]);
  pillars.mark(null);
  assert.deepEqual([pillars.status().marked, wide()], [null, [0.4, 0.4, 0.4]]);
});

test("a tapped one stays marked after it is let go", () => {
  const { pillars } = made(true), marked = () => [pillars.chosen, pillars.status().marked];
  assert.equal(pillars.choose("b"), "b");
  assert.deepEqual([marked(), pillars.middle.toArray().map((n) => Math.round(n * 100) / 100 + 0)], [["b", "b"], [4, 1.88, 0]]);
  pillars.mark("c");
  assert.deepEqual(marked(), ["b", "c"], "a page that marks another one doesn't choose it");
  pillars.choose(null);
  assert.deepEqual([marked(), pillars.middle], [[null, "c"], null]);
});

test("the name of the marked one stands right above it, also on the way up", () => {
  const { pillars } = made(false), high = () => Math.round((pillars.title.at.y - 0.38) * 100) / 100;
  assert.equal(pillars.title, null);
  pillars.mark("b");
  assert.deepEqual([pillars.title.name, high()], ["B", 0.3]);
  pillars.step(9);
  assert.equal(high(), 3.3);
  pillars.mark("a");
  assert.equal(pillars.title, null, "this one has no name");
  pillars.mark("b"); pillars.sink();
  assert.equal(pillars.title, null);
});

test("a tap finds the pillar under the finger, or the closest one beside it", () => {
  const { pillars } = made(true), under = (x, y, slack = 9) => pillars.under(...at(x, y), camera, 800, 400, slack);
  pillars.step(0);
  const hit = under(4, 1.5);
  assert.equal(hit.id, "b");
  assert.ok(Math.abs(hit.far - 19.85) < 0.1, `its front is ${hit.far} m away`);
  assert.equal(under(0, 1)?.id, "a");
  assert.equal(under(4.4, 1.5)?.id, "b", "a finger is wider than a pillar");
  assert.equal(under(4.4, 1.5, 1), null);
  assert.equal(under(6, 1.5), null, "between two of them there is nothing");
  assert.equal(under(4, 5), null, "nor above");
  pillars.sink();
  assert.equal(under(4, 1.5), null, "nobody means one that is on its way down");
});
