import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { puddlesOf, rooftops } from "../src/engine/puddles.ts";
import { surfaceFragment } from "../src/engine/water-shaders.ts";
import { terrainFragment } from "../src/engine/shaders.ts";

/** A building as `pick.ts` has it: corners in meters east and north, its height, and the box around it. */
const house = (corners, high) => {
  const ring = corners.map(([x, y]) => new THREE.Vector2(x, y)), box = new THREE.Box3();
  for (const { x, y } of ring) box.expandByPoint(new THREE.Vector3(x, 0, -y)).expandByPoint(new THREE.Vector3(x, high, -y));
  return { ring, high, box };
};
/** How high the roofs are at a spot, in a picture around `x`, `z`. */
const at = (high, x, z, east, south) => high[Math.floor((south - z + 192) / 3) * 128 + Math.floor((east - x + 192) / 3)];
const square = (x, z, half) => [[x - half, -z - half], [x + half, -z - half], [x + half, -z + half], [x - half, -z + half]];

test("the picture of the roofs knows where houses stand, and how high", () => {
  const high = rooftops([house(square(30, -60, 12), 9), house(square(36, -60, 6), 15), house(square(900, 0, 20), 50)], 0, 0);
  assert.equal(at(high, 0, 0, 22, -60), 9);
  assert.equal(at(high, 0, 0, 36, -60), 15, "the higher of two roofs counts");
  assert.equal(at(high, 0, 0, 30, 60), -500, "north and south aren't mixed up");
  assert(Math.max(...high) === 15, "a house out of reach isn't there");
  // A house around a courtyard.
  const yard = rooftops([house([[-30, -30], [30, -30], [30, 30], [-30, 30], [-30, 3], [-15, 3], [-15, 15], [15, 15], [15, -15], [-15, -15], [-15, -3], [-30, -3]], 8)], 0, 0);
  assert.equal(at(yard, 0, 0, 0, 0), -500);
  assert.equal(at(yard, 0, 0, 24, 0), 8);
});

test("puddles look around again only after some steps, or once the map has changed", () => {
  const puddles = puddlesOf(), { uMirrorAt, uMirrorRoofs } = puddles.uniforms;
  let asked = 0;
  const solids = () => { asked++; return [house(square(40, 0, 10), 12)]; }, roof = () => THREE.DataUtils.fromHalfFloat(uMirrorRoofs.value.image.data[64 * 128 + 64 + 13]);
  puddles.around({ x: 0, z: 0 }, 1, solids);
  assert.equal(roof(), 12);
  puddles.around({ x: 8, z: 8 }, 1, solids);
  assert.equal(asked, 1);
  puddles.around({ x: 8, z: 8 }, 2, solids);
  assert.equal(asked, 2);
  puddles.around({ x: 30, z: 8 }, 2, solids);
  assert.equal(asked, 3);
  assert.deepEqual(uMirrorAt.value.toArray(), [30, 8]);
  puddles.dispose();
});

test("the ten nearest lamps shine in puddles, and each city has its own", () => {
  const one = puddlesOf(), other = puddlesOf(), none = () => [];
  one.around({ x: 0, z: 0 }, 1, none);
  assert.equal(one.uniforms.uMirrorCount.value, 0);
  // They come later than the ground, so the next look finds them without a step.
  one.lamps(Array.from({ length: 30 }, (_, i) => [(30 - i) * 5, 6, 0]));
  one.around({ x: 0, z: 0 }, 1, none);
  other.around({ x: 0, z: 0 }, 1, none);
  assert.equal(one.uniforms.uMirrorCount.value, 10);
  assert.deepEqual(one.uniforms.uMirrorLamps.value.map((l) => l.x), [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
  assert.equal(other.uniforms.uMirrorCount.value, 0);
  one.around({ x: 400, z: 0 }, 1, none);
  assert.equal(one.uniforms.uMirrorCount.value, 0, "lamps far away don't count");
  one.dispose(); other.dispose();
});

test("ground and water mirror the same sky, each with it once", () => {
  for (const shader of [terrainFragment, surfaceFragment]) assert.equal(shader.split("vec3 heaven(vec3 d)").length, 2);
  for (const name of ["uStorm", "uTime", "uSky"]) assert.equal(terrainFragment.match(new RegExp(`uniform float[^;]*${name}\\b|uniform vec3[^;]*${name}\\b`, "g")).length, 1, name);
});
