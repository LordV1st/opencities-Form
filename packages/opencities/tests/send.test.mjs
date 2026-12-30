import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { letGo } from "../src/engine/corners.ts";
import { sender } from "../src/engine/send.ts";

const page = () => {
  const drawn = [], screen = {}, targets = [screen];
  return { drawn, screen, targets, renderer: {
    xr: { enabled: true }, getRenderTarget: () => targets.at(-1), setRenderTarget: (t) => targets.push(t),
    render(scene) { assert.notEqual(targets.at(-1), screen, "nothing may show on the page"); assert.equal(this.xr.enabled, false); drawn.push(scene.children.map((m) => { assert.equal(m.frustumCulled, false); return upload(m.geometry); })); },
  } };
};
/** As three.js does once a shape is drawn for the first time. */
const upload = (g) => { for (const a of [...Object.values(g.attributes), g.index]) if (a.array) a.onUploadCallback(); return g; };
const house = (megabytes) => letGo(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(megabytes * 0.25e6), 1)).setIndex([0, 1, 2]));

test("each building goes to the graphics chip once, wherever the camera looks", () => {
  const { drawn, screen, targets, renderer } = page(), { send, dispose } = sender(new THREE.MeshBasicMaterial()), [a, b, c] = [2, 2, 4].map(house);
  send(renderer, [a, b]);
  send(renderer, [a, b]);
  send(renderer, [a, b, c]);
  assert.deepEqual(drawn, [[a, b], [c]]);
  assert.equal(targets.at(-1), screen);
  assert.equal(renderer.xr.enabled, true);
  dispose();
});

test("small buildings wait until there are enough of them", () => {
  const { drawn, renderer } = page(), { send, dispose } = sender(new THREE.MeshBasicMaterial()), [a, b] = [2, 2].map(house);
  send(renderer, [a]);
  assert.deepEqual(drawn, []);
  send(renderer, [a, b]);
  assert.deepEqual(drawn, [[a, b]]);
  dispose();
});

test("what the camera or the shadows drew isn't sent again", () => {
  const { drawn, renderer } = page(), { send, dispose } = sender(new THREE.MeshBasicMaterial()), [a, b] = [4, 4].map(house);
  upload(a);
  send(renderer, [a]);
  assert.deepEqual(drawn, []);
  send(renderer, [a, b]);
  assert.deepEqual(drawn, [[b]]);
  dispose();
});
