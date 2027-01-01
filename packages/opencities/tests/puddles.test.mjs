import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { blockOf, solidsOf } from "../src/engine/pick.ts";
import { puddlesOf, rooftops } from "../src/engine/puddles.ts";
import { surfaceFragment } from "../src/engine/water-shaders.ts";
import { terrainFragment } from "../src/engine/shaders.ts";

/** A building as `pick.ts` has it: corners in meters east and north, its height, and the box around it. */
const house = (corners, high, { low = 0, ...more } = {}) => ({ ...blockOf("w1", corners.map(([x, y]) => new THREE.Vector2(x, y)), low, high), ...more });
const square = (x, z, half) => [[x - half, -z - half], [x + half, -z - half], [x + half, -z + half], [x - half, -z + half]];
const flat = () => 0;
/** How high the roofs are at a spot, in a picture around the center. */
const at = (high, x, z) => high[(Math.floor(z / 3) + 64) * 128 + Math.floor(x / 3) + 64], around = (...solids) => rooftops(solids, -64, -64, flat);

test("the picture of the roofs knows where houses stand, and how high", () => {
  const high = around(house(square(30, -60, 12), 9), house(square(36, -60, 6), 15), house(square(900, 0, 20), 50), house(square(-60, 0, 9), 8, { open: true }));
  assert.equal(at(high, 22, -60), 9);
  assert.equal(at(high, 36, -60), 15, "the higher of two roofs counts");
  assert.equal(at(high, 30, 60), -500, "north and south aren't mixed up");
  assert.equal(at(high, -60, 0), -500, "a bridge that people walk on is no wall");
  assert.equal(Math.max(...high), 15, "a house out of reach isn't there");
  // A house around a courtyard.
  const yard = around(house([[-30, -30], [30, -30], [30, 30], [-30, 30], [-30, 3], [-15, 3], [-15, 15], [15, 15], [15, -15], [-15, -15], [-15, -3], [-30, -3]], 8));
  assert.equal(at(yard, 0, 0), -500);
  assert.equal(at(yard, 24, 0), 8);
});

test("a tile roof climbs to its ridge, and a tower stands on its foot", () => {
  const roof = around(house(square(0, 0, 9), 5, { ridge: 4 }));
  assert.equal(at(roof, 1, 1), 9);
  assert(at(roof, 7, 1) > 5 && at(roof, 7, 1) < 7);
  const tower = around(house(square(0, 0, 9), 120, { low: 80 }), house(square(0, 0, 15), 80), house(square(60, 0, 9), 7, { low: 5 }));
  assert.equal(at(tower, 0, 0), 120, "the upper part rests on the lower one, in whichever order they come");
  assert.equal(at(tower, 12, 0), 80);
  assert.equal(at(tower, 60, 0), -500, "people see through under a roof on posts");
});

test("a church is as high as its own shape, not as the box around it", () => {
  // A nave 40 m long and 10 m high, with a spire at its west end.
  const points = [[-20, -6, 10], [20, -6, 10], [20, 6, 10], [-20, 6, 10], [-20, 0, 42]], faces = { at: points.map(([x, y]) => new THREE.Vector2(x, y)), ups: points.map(([, , up]) => up), list: [["#cdc3b1", "stone", 0, 1, 2, 0, 2, 3]] };
  faces.list[0].push(0, 3, 4);
  const church = around({ ...house(square(0, 0, 20), 42), rough: true, faces });
  assert.equal(at(church, 10, 0), 10);
  assert.equal(at(church, -20, 0), 42);
  assert.equal(at(church, 10, 15), -500);
  // The viewer hands such a shape over with every model that stops people.
  const [solid] = solidsOf({ buildings: [], models: [{ id: "w1", foot: 0, corners: [0, 0, 0, 100, 0, 0, 0, 90, 100], faces: [["#cdc3b1", "stone", 0, 1, 2]] }] }, flat, true);
  assert.deepEqual(solid.faces.ups, [0, 0, 9]);
});

test("puddles look around again only after some steps, or once the map has changed", () => {
  const puddles = puddlesOf(), { uMirrorAt, uMirrorRoofs } = puddles.uniforms;
  let asked = 0;
  const solids = () => { asked++; return [house(square(40, 0, 10), 12)]; }, roof = () => THREE.DataUtils.fromHalfFloat(uMirrorRoofs.value.image.data[64 * 128 + 64 + 13]);
  puddles.around({ x: 0, z: 0 }, 1, solids, flat);
  assert.equal(roof(), 12);
  assert.equal(puddles.uniforms.uMirrorTop.value, 12);
  puddles.around({ x: 8, z: 8 }, 1, solids, flat);
  assert.equal(asked, 1);
  puddles.around({ x: 8, z: 8 }, 2, solids, flat);
  assert.equal(asked, 2);
  puddles.around({ x: 30, z: 8 }, 2, solids, flat);
  assert.equal(asked, 3);
  assert.deepEqual(uMirrorAt.value.toArray(), [30, 9]);
  puddles.dispose();
});

test("the ten nearest lamps shine in puddles, and each city has its own", () => {
  const one = puddlesOf(), other = puddlesOf(), none = () => [];
  one.around({ x: 0, z: 0 }, 1, none, flat);
  assert.equal(one.uniforms.uMirrorCount.value, 0);
  // They come later than the ground, so the next look finds them without a step.
  one.lamps(Array.from({ length: 30 }, (_, i) => [(30 - i) * 5, 6, 0]));
  one.around({ x: 0, z: 0 }, 1, none, flat);
  other.around({ x: 0, z: 0 }, 1, none, flat);
  assert.equal(one.uniforms.uMirrorCount.value, 10);
  assert.deepEqual(one.uniforms.uMirrorLamps.value.map((l) => l.x), [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
  assert.equal(other.uniforms.uMirrorCount.value, 0);
  one.around({ x: 400, z: 0 }, 1, none, flat);
  assert.equal(one.uniforms.uMirrorCount.value, 0, "lamps far away don't count");
  one.dispose(); other.dispose();
});

test("ground and water mirror the same sky, each with it once", () => {
  for (const shader of [terrainFragment, surfaceFragment]) assert.equal(shader.split("vec3 heaven(vec3 d)").length, 2);
  for (const name of ["uStorm", "uTime", "uSky"]) assert.equal(terrainFragment.match(new RegExp(`uniform float[^;]*${name}\\b|uniform vec3[^;]*${name}\\b`, "g")).length, 1, name);
});
