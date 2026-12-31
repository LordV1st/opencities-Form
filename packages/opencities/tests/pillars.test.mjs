import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { DEEP, LID, NOMINAL, PART, pillarShape, TUBE, wordsOf } from "../src/engine/pillar-shapes.ts";
import { pillarsOf, risen } from "../src/engine/pillars.ts";

const LIST = ["a", "b", "c"].map((id, i) => ({ id, at: [0, i * 4], facing: 180, tall: 2 + i, wide: 0.4, color: "#2171b5", number: 1900 + i, ...(id === "b" && { name: "B" }) }));
/** Three pillars, 4 m apart from west to east, on ground that rises by a tenth to the east. */
const made = (still, more = {}) => { const scene = new THREE.Scene(); return { scene, pillars: pillarsOf({ list: LIST, ...more, ground: (x) => x / 10, scene, uniforms: {}, spot: ([lat, lon]) => [lon, -lat], still, wake() {} }) }; };
/** Looks north at the one in the middle from 20 m away. */
const camera = new THREE.PerspectiveCamera(40, 2, 0.1, 100);
camera.position.set(4, 2, 20); camera.lookAt(4, 1.5, 0); camera.updateMatrixWorld();
const at = (x, y) => { const v = new THREE.Vector3(x, y, 0).project(camera); return [(v.x * 0.5 + 0.5) * 800, (0.5 - v.y * 0.5) * 400]; };
/** The plain blocks that cast the shadows and that a tap finds. */
const blocksIn = (scene) => scene.children.find((m) => m.isInstancedMesh);
const sizes = (scene) => { const matrix = new THREE.Matrix4(), size = new THREE.Vector3(); return LIST.map((_, i) => { blocksIn(scene).getMatrixAt(i, matrix); size.setFromMatrixScale(matrix); return [size.x, size.y, size.z].map((n) => Math.round(n * 1000) / 1000); }); };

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

test("the same pillars say something else without rising again, and the chosen one stays chosen", () => {
  const { pillars, scene } = made(true);
  pillars.step(0); pillars.choose("b"); pillars.step(1);
  const says = () => [...scene.children[0].geometry.getAttribute("aSays").array].filter((_, i) => i % 4 === 0), before = sizes(scene);
  assert.equal(pillars.say(LIST.map((p) => ({ ...p, number: 7, name: "neu" }))), true);
  assert.deepEqual(says(), [7, 7, 7]);
  assert.equal(pillars.chosen, "b"); assert.equal(pillars.title.name, "neu"); assert.deepEqual(sizes(scene), before);
  for (const other of [LIST.slice(1), [...LIST].reverse(), LIST.map((p) => ({ ...p, tall: 9 }))]) assert.equal(pillars.say(other), false);
  assert.deepEqual(says(), [7, 7, 7]);
  pillars.sink(); assert.equal(pillars.say(LIST), false, "those that sink rise anew");
  pillars.dispose();
});

test("without movement they stand at once, and are gone at once", () => {
  const { pillars, scene } = made(true);
  pillars.step(0);
  assert.deepEqual(sizes(scene).map((s) => s[1]), [2, 3, 4]);
  // The foot stands on the ground at its middle, and the plinth goes on below.
  assert.deepEqual(pillars.status().all.map(({ y }) => Math.round(y * 100) / 100), [0, 0.4, 0.8]);
  pillars.sink();
  assert.equal(pillars.step(0), false);
});

test("the marked one is wider and steps toward whoever looks at it, and only one is marked", () => {
  const { pillars, scene } = made(true), wide = (eye) => { pillars.step(0, eye); return sizes(scene).map((s) => Math.round(s[0] * 100) / 100); }, matrix = new THREE.Matrix4(), ahead = () => LIST.map((_, i) => { blocksIn(scene).getMatrixAt(i, matrix); return Math.round(matrix.elements[14] * 100) / 100 + 0; });
  pillars.mark("b");
  // They look south, which is where z grows.
  assert.deepEqual([pillars.status().marked, wide(), ahead()], ["b", [0.4, 0.68, 0.4], [0, 0.5, 0]]);
  // From behind, it steps the other way, and someone right beside it changes nothing.
  assert.deepEqual([wide(new THREE.Vector3(0, 2, -9)), ahead()], [[0.4, 0.68, 0.4], [0, -0.5, 0]]);
  assert.deepEqual([wide(new THREE.Vector3(0, 2, 0.5)), ahead()], [[0.4, 0.68, 0.4], [0, -0.5, 0]]);
  pillars.mark("c");
  assert.deepEqual([pillars.status().marked, wide()], ["c", [0.4, 0.4, 0.68]]);
  pillars.mark(null);
  assert.deepEqual([pillars.status().marked, wide(), ahead()], [null, [0.4, 0.4, 0.4], [0, 0, 0]]);
});

test("the taller the marked one is, the wider it gets, so its layers have room for larger letters", () => {
  const { pillars, scene } = made(true, { list: [2, 4, 9].map((tall, i) => ({ ...LIST[i], tall, wide: 0.3 })) });
  assert.deepEqual(["a", "b", "c"].map((id, i) => { pillars.mark(id); pillars.step(0); return Math.round(sizes(scene)[i][0] * 100) / 100; }), [0.51, 0.6, 0.9]);
});

test("with movement the marked one takes a moment, also when the row has long been standing", () => {
  const { pillars, scene } = made(false), wide = () => sizes(scene).map((s) => s[0]);
  pillars.step(9);
  pillars.mark("a");
  assert.equal(wide()[0], 0.4);
  pillars.step(0.1);
  assert.ok(wide()[0] > 0.4 && wide()[0] < 0.68, `it jumps to ${wide()[0]}`);
  pillars.mark("b");
  pillars.step(1);
  assert.deepEqual(wide(), [0.4, 0.68, 0.4]);
});

test("a tapped one stays marked after it is let go", () => {
  const { pillars } = made(true), marked = () => [pillars.chosen, pillars.status().marked];
  assert.equal(pillars.choose("b"), "b");
  assert.deepEqual([marked(), pillars.middle.toArray().map((n) => Math.round(n * 100) / 100 + 0)], [["b", "b"], [4, 1.9, 0]]);
  pillars.mark("c");
  assert.deepEqual(marked(), ["b", "c"], "a page that marks another one doesn't choose it");
  pillars.choose(null);
  assert.deepEqual([marked(), pillars.middle], [[null, "c"], null]);
});

test("the name of the marked one stands right above it, also on the way up", () => {
  const { pillars } = made(false), high = () => Math.round((pillars.title.at.y - 0.4) * 100) / 100;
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

test("the ground carries words that follow its slope, and they go with the pillars", () => {
  const { pillars, scene } = made(true, { inlays: [{ text: "1900", at: [0, 4], up: 0, tall: 1 }] }), words = scene.children.find((m) => m.geometry.getAttribute("uv") && !m.isInstancedMesh), at = words.geometry.getAttribute("position");
  assert.equal(scene.children.length, 3);
  for (let i = 0; i < at.count; i++) assert.ok(Math.abs(at.getY(i) - at.getX(i) / 10 - 0.03) < 1e-6);
  pillars.dispose();
  assert.equal(scene.children.length, 0);
});

test("every piece of a pillar looks outward and has its place", () => {
  const shape = pillarShape(), [at, normal, up, part, real] = ["position", "normal", "aUp", "aPart", "aTrue"].map((name) => shape.getAttribute(name)), index = shape.index.array;
  // As tall as a pillar of 2 m.
  const spot = (i) => new THREE.Vector3(at.getX(i), at.getY(i) + up.getX(i) * 2, at.getZ(i)), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < index.length; i += 3) {
    const [p, q, r] = [index[i], index[i + 1], index[i + 2]], face = a.subVectors(spot(q), spot(p)).cross(b.subVectors(spot(r), spot(p)));
    if (face.length() < 1e-9) continue;
    const n = new THREE.Vector3(normal.getX(p), normal.getY(p), normal.getZ(p));
    // The snow gets its thickness only in the shader, and its normals their length.
    assert.ok(part.getX(p) === PART.snow || Math.abs(n.length() - 1) < 0.02, `a normal of part ${part.getX(p)} is ${n.length()} long`);
    assert.ok(face.normalize().dot(n.normalize()) > 0.3, `a face of part ${part.getX(p)} looks inward`);
  }
  const of = (kind) => Array.from({ length: at.count }, (_, i) => i).filter((i) => part.getX(i) === PART[kind]);
  assert.ok(of("body").every((i) => Math.abs(at.getX(i)) <= NOMINAL / 2 + 1e-6 && Math.abs(at.getZ(i)) <= DEEP / 2 + 1e-6));
  assert.ok(Math.abs(Math.max(...of("body").map((i) => spot(i).y)) - (2 - LID)) < 1e-6);
  assert.ok(of("glass").every((i) => real.getX(i) === 1 && at.getY(i) <= TUBE.to + 1e-6), "the tube keeps its height on every pillar");
  assert.ok(Math.min(...of("stone").map((i) => at.getY(i))) < -0.2, "the plinth goes on below the ground");
});

test("every word has a cell of its own, and the same word only one", () => {
  const words = wordsOf();
  assert.deepEqual([["Jan", "left"], ["1,2°", "right"], ["Jan", "left"], ["Jan"], [undefined], [""]].map((w) => words.cell(...w)), [0, 1, 0, 2, -1, -1]);
  for (let i = 0; i < 600; i++) words.cell(`${i} mm`);
  // A phone can't take a picture that is larger than 4,096 on a side.
  const { grid } = words.picture();
  assert.ok(grid.x * grid.y >= 603 && grid.x * 128 < 4096 && grid.y * 44 < 4096, `${grid.x} by ${grid.y} cells`);
});
