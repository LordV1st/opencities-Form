import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { overlayOf } from "../src/engine/overlay.ts";

const uniforms = { uFar: { value: 5000 }, uNight: { value: 0 } };
const laid = (scene = new THREE.Scene(), ground = (x) => x / 10) => overlayOf({ ground, scene, uniforms, spot: ([lat, lon]) => [lon, -lat], still: true, wake: () => {} });
/** A square whose south-west corner is this far north and east. */
const square = (lat, lon, wide = 98) => [[lat, lon], [lat, lon + wide], [lat + wide, lon + wide], [lat + wide, lon]];
const volume = (g) => { const p = g.getAttribute("position"), [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()); let sum = 0; for (let i = 0; i < p.count; i += 3) sum += a.fromBufferAttribute(p, i).dot(b.fromBufferAttribute(p, i + 1).cross(c.fromBufferAttribute(p, i + 2))) / 6; return sum; };
const layers = (scene) => scene.children[0].children.map((whole) => whole.children);

test("a column faces out on every side, whichever way its outline runs", () => {
  for (const ring of [square(0, 0), square(0, 0).reverse()]) {
    const scene = new THREE.Scene();
    laid(scene, () => 50).show([{ ring, color: "#8c2981", much: 0.6 }]);
    const [[mesh]] = layers(scene);
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox;
    // Seen from the front, the corners of a triangle run counterclockwise, so a closed shape has all of its volume above zero.
    assert.ok(Math.abs(volume(mesh.geometry) - 98 * 98 * (max.y - min.y)) < 1, `${volume(mesh.geometry)}`);
    assert.ok(min.y < 50 && max.y > 100, "it holds the streams and the church towers");
  }
});

test("areas of one color are drawn together, and the three steps follow each other", () => {
  const scene = new THREE.Scene(), sheet = laid(scene);
  sheet.show([{ ring: square(0, 0), color: "#8c2981", much: 0.6 }, { ring: square(0, 100), color: "#fcfdbf", much: 0.6 }, { ring: square(100, 0), color: "#8c2981", much: 0.6 }, { ring: square(100, 100), color: "#fcfdbf", much: 0 }]);
  assert.equal(sheet.status().layers, 2);
  const orders = layers(scene).flat().map((m) => m.renderOrder);
  assert.deepEqual(orders, [...orders].sort((a, b) => a - b));
  assert.equal(new Set(orders).size, orders.length);
});

test("a tap finds the area, also in the gap beside it and when nobody sees it", () => {
  const sheet = laid();
  sheet.show([{ ring: square(0, 0), color: "#8c2981", much: 0.6 }, { ring: square(0, 100), color: "#8c2981", much: 0 }]);
  assert.equal(sheet.at(50, -50), 0);
  assert.equal(sheet.at(150, -50), 1);
  assert.equal(sheet.at(98.5, -50), 0);
  assert.equal(sheet.at(99.5, -50), 1);
  assert.equal(sheet.at(50, 50), null);
});

test("a frame stands around the chosen area until it is let go or the areas are gone", () => {
  const scene = new THREE.Scene(), sheet = laid(scene), list = [{ ring: square(0, 0), color: "#8c2981", much: 0.6 }];
  sheet.show(list);
  sheet.choose(0);
  assert.equal(sheet.status().layers, 2);
  const frame = layers(scene)[1][0].geometry;
  frame.computeBoundingBox();
  assert.ok(volume(frame) > 0);
  assert.ok(frame.boundingBox.max.y < 98 / 10 + 2, "houses stand on the frame");
  sheet.show(list.map((a) => ({ ...a, much: 0.3 })));
  assert.equal(sheet.chosen, 0);
  sheet.choose(null);
  assert.equal(sheet.status().layers, 1);
  sheet.choose(0);
  sheet.show(null);
  sheet.step(0);
  assert.equal(sheet.chosen, null);
  assert.equal(scene.children[0].visible, false);
  sheet.dispose();
  assert.equal(scene.children.length, 0);
});
