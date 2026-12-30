import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { washOf } from "../src/engine/wash.ts";

/** What lies in an opening of the ground, as `buildHills` marks it. */
const pit = () => Object.assign(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial()), { userData: { pit: true } });
/** A flat map of 1 km around 0, 0, where a hundredth of a degree is a kilometer. */
const made = (still) => {
  const ground = new THREE.ShaderMaterial(), mesh = new THREE.Group(), [far, near] = [new THREE.BufferGeometry(), new THREE.BufferGeometry()], patch = new THREE.Mesh(far, ground), scene = new THREE.Scene();
  mesh.add(patch, pit());
  const wash = washOf({ scene, terrain: { mesh, material: ground }, defines: {}, uniforms: {}, spot: ([lat, lon]) => [lon * 100_000, -lat * 100_000], still, wake() {} });
  return { wash, scene, patch, near, coats: scene.children[0].children, own: () => scene.children[0].children[0].material.uniforms };
};
const box = [-0.01, -0.01, 0.01, 0.01], picture = (color, drift) => ({ box, wide: 1, high: 1, colors: Uint8Array.from(color), ...(drift && { drift }) });

test("colors lie on the ground as it is drawn, turn into the next ones and fade away", () => {
  const { wash, patch, near, coats, own } = made(false), one = picture([255, 0, 0, 255]), other = picture([0, 0, 255, 255]);
  assert.equal(wash.step(1, 1, 900), false, "without a picture there is nothing to do");
  wash.show(one);
  assert.equal(wash.step(0.1, 0.1, 900), true);
  // One coat for the ground that people see, and one for what stands in front of it.
  assert.deepEqual(coats.map((o) => o.geometry === patch.geometry), [true, true]);
  assert.deepEqual(own().uToBox.value.toArray(), [-1000, -1000, 1 / 2000, 1 / 2000]);
  patch.geometry = near;
  wash.step(9, 0, 900);
  assert.ok(coats.every((o) => o.geometry === near), "closer by, the ground has another shape");
  assert.deepEqual(wash.status(), { on: true, chosen: null, turned: 1, blows: 0 });
  assert.equal(own().uFrom.value.image.width, 1);
  assert.equal(own().uTo.value.premultiplyAlpha, true, "a color counts as much as it covers");
  const before = own().uTo.value;
  wash.show(other);
  assert.deepEqual([own().uFrom.value, own().uTurn.value], [before, 0]);
  wash.show(other);
  wash.step(0.7, 0, 900);
  assert.ok(wash.status().turned > 0.4 && wash.status().turned < 0.6);
  wash.show(null);
  assert.deepEqual([wash.on, wash.step(0.7, 0, 900)], [false, true], "it still fades");
  assert.equal(wash.step(9, 0, 900), false);
});

test("where the ground is cut open, colors end with it and lie on the floor below", () => {
  const cut = { uPit: { value: [] }, uPitBox: { value: [] }, uPitEnd: { value: [4] } }, ground = new THREE.ShaderMaterial({ defines: { PITS: 4, PIT_BOXES: 1 }, uniforms: cut }), mesh = new THREE.Group(), below = pit(), scene = new THREE.Scene(), defines = {};
  mesh.add(new THREE.Mesh(new THREE.BufferGeometry(), ground), below);
  const wash = washOf({ scene, terrain: { mesh, material: ground, below }, defines, uniforms: {}, spot: () => [0, 0], still: true, wake() {} }), { children: coats } = scene.children[0];
  wash.show(picture([255, 0, 0, 255]));
  wash.step(1, 1, 1.7);
  assert.deepEqual(coats.map((o) => [o.geometry === below.geometry, o.material.defines.PITS, o.material.visible]), [[true, undefined, true], [true, undefined, false], [false, 4, true], [false, 4, false]]);
  assert.ok(coats[0].material.uniforms === coats[2].material.uniforms && coats[2].material.uniforms.uPitEnd === cut.uPitEnd, "both show the same picture");
  assert.deepEqual(defines, {}, "nothing else in the city hears of the cut");
  let gone = 0;
  for (const { material } of coats) material.addEventListener("dispose", () => gone++);
  wash.dispose();
  assert.deepEqual([scene.children.length, gone], [0, 4]);
});

test("air drifts only over a picture that has some, and comes to rest slowly", () => {
  const { wash, own } = made(false), drift = { wide: 1, high: 1, flow: Uint8Array.from([255, 128, 200, 0]), color: "#ffffff" };
  wash.show(picture([0, 0, 255, 255], drift));
  wash.step(9, 2, 900);
  assert.deepEqual([wash.status().blows, own().uTime.value], [1, 2]);
  // While someone holds the city still, the colors may change, but the air stays where it is.
  wash.step(9, 0, 900);
  assert.equal(own().uTime.value, 2);
  wash.show(picture([255, 0, 0, 255]));
  wash.step(0.7, 1, 900);
  assert.ok(wash.status().blows > 0.4 && wash.status().blows < 0.6);
});

test("someone who walks sees houses in their own colors", () => {
  const { wash, coats } = made(false);
  wash.show(picture([255, 0, 0, 255]));
  wash.step(1, 1, 1.7);
  assert.deepEqual(coats.map((o) => o.material.visible), [true, false]);
  wash.step(1, 1, 900);
  assert.deepEqual(coats.map((o) => o.material.visible), [true, true]);
});

test("for people who want no movement, colors are there at once", () => {
  const { wash } = made(true);
  wash.show(picture([255, 0, 0, 255]));
  assert.equal(wash.status().turned, 1);
  wash.show(null);
  assert.equal(wash.step(0.01, 0, 900), false);
});

test("a ring marks the spot that someone chose, and dispose takes everything out of the scene", () => {
  const { wash, scene, own } = made(false);
  wash.show(picture([255, 0, 0, 255]));
  wash.step(1, 1, 900);
  wash.choose([0.001, 0.002]);
  assert.deepEqual([wash.chosen, own().uMark.value.toArray().map(Math.round)], [[0.001, 0.002], [200, -100, 1120]]);
  wash.choose(null);
  assert.deepEqual([wash.chosen, own().uMark.value.z], [null, 0]);
  let gone = 0;
  own().uTo.value.addEventListener("dispose", () => gone++);
  wash.dispose();
  assert.deepEqual([scene.children.length, gone], [0, 1]);
});

test("a picture can rise like a blanket, which lies flat for whoever comes close", () => {
  // Nothing in the west, and 100 in the east.
  const { wash, own } = made(false), blanket = { box, wide: 10, high: 5, colors: new Uint8Array(200).fill(255), rise: { heights: Uint8Array.from({ length: 50 }, (_, i) => (i % 10 > 4 ? 100 : 0)), up: 0.5, waves: 10 } };
  wash.show(blanket);
  wash.step(9, 0, 5000);
  assert.deepEqual([own().uUp.value.toArray(), own().uLifted.value, own().uStep.value], [[0, 50, 10], 1, 200]);
  assert.deepEqual([...own().uToRise.value.image.data.slice(20, 30)], [0, 0, 0, 51, 102, 153, 204, 255, 204, 153], "its edge is a slope, and it ends where the picture does");
  assert.deepEqual([wash.over(-900, 0), wash.over(500, 0), wash.over(5000, 0)], [0, 50, 0], "a tap meets the blanket and not the ground below it");
  wash.step(1, 0, 1000);
  assert.ok(wash.over(500, 0) > 10 && wash.over(500, 0) < 40, String(wash.over(500, 0)));
  wash.step(1, 0, 200);
  assert.equal(wash.over(500, 0), 0);
  // It sinks while its colors fade away, and the next picture lies on the ground.
  wash.show(picture([255, 0, 0, 255]));
  wash.step(0.7, 0, 5000);
  assert.deepEqual([own().uUp.value.x, own().uUp.value.y, wash.over(500, 0)], [50, 0, 0]);
  wash.step(9, 0, 5000);
  wash.step(0.1, 0, 5000);
  assert.deepEqual([own().uUp.value.x, own().uLifted.value, own().uFromRise.value.image.width], [0, 0, 1]);
});
