import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { streetsOf } from "../src/engine/explore/streets.ts";

/** The corners of the sidewalks and of the asphalt of one straight street, 6 m wide, on a given ground. */
const drawn = (ground, rough, roads = [[6, -100, 0, 100, 0]]) => {
  const scene = new THREE.Scene();
  streetsOf(scene, roads, [], ground, { defines: {}, uniforms: {} }, false, [], rough).follow(0, 0);
  return scene.children.map((m) => { const p = m.geometry.getAttribute("position"); return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]); });
};

test("a sidewalk ends where a bank starts", () => {
  const wide = (corners) => [Math.min(...corners.map((p) => p[2])), Math.max(...corners.map((p) => p[2]))];
  assert.deepEqual(wide(drawn(() => 0)[0]), [-7, 7]);
  // A bank rises steeply 4.5 m north of the middle.
  const [north, south] = wide(drawn((x, z) => Math.max(0, -z - 4.5) * 1.5)[0]);
  assert.ok(north > -5.6 && north < -3.4, `${north}`); assert.equal(south, 7);
});

test("a street rises to finer ground that would come through it", () => {
  // A small hump between the corners of the street.
  const hump = (x, z) => Math.max(0, 0.12 - Math.hypot(x - 1.75, z - 0.75) * 0.1), high = (rough) => Math.max(...drawn(hump, rough)[1].map((p) => p[1]));
  assert.ok(high(true) > high(false) + 0.03);
  assert.ok(high(true) < 0.4);
});

test("a street that the map cuts in two at a bend has no gap there", () => {
  // The cut is at the middle of the map, and the second part turns away by 37 degrees. Heights don't matter here.
  const first = [6, -50, 0, 0, 0], bend = [6, 0, 0, 40, 30], cornersOf = (roads) => new Set(drawn(() => 0, false, roads)[1].map(([x, , z]) => `${Math.round(x * 1000)},${Math.round(z * 1000)}`));
  /** How many corners the first part has only because of the others there, which is all but the middle when they turn halfway. */
  const turned = (...others) => { const alone = cornersOf([first]), all = cornersOf([first, ...others]); return [...alone].filter((c) => !all.has(c)).length; };
  assert.equal(turned(bend), 4);
  assert.equal(turned([6, 40, 30, 0, 0]), 4, "whichever way the second part is drawn");
  assert.equal(turned(bend, [6, 0, 0, 0, -50]), 0, "at a crossing every street keeps its square end");
  // Both parts end in the same five corners.
  assert.ok(cornersOf([first, bend]).size <= cornersOf([first]).size + cornersOf([bend]).size - 5);
});

test("two parts of a street meet at one height on finer ground", () => {
  // A hump just behind the cut lifts only the second part.
  const hump = (x, z) => Math.max(0, 0.12 - Math.hypot(x - 1.75, z - 0.75) * 0.1), high = new Map();
  for (const [x, y, z] of drawn(hump, true, [[6, -50, 0, 0, 0], [6, 0, 0, 40, 0]])[1]) if (Math.abs(x) < 1e-6) high.set(z, [...(high.get(z) ?? []), y]);
  assert.equal(high.size, 5);
  for (const [a, b] of high.values()) assert.equal(a, b);
  assert.ok(Math.max(...[...high.values()].flat()) > 0.04);
});

test("ground that shows its own streets needs none on top, and gets them until then", () => {
  const scene = new THREE.Scene(), corners = () => scene.children.filter((m) => m.visible).reduce((n, m) => n + (m.geometry.getAttribute("position")?.count ?? 0), 0);
  let painted = false;
  const streets = streetsOf(scene, [[6, -100, 0, 100, 0]], [], () => 0, { defines: {}, uniforms: {} }, false, [], false, () => painted);
  streets.follow(0, 0);
  assert.ok(corners() > 0);
  painted = true;
  streets.follow(1, 0);
  assert.equal(corners(), 0);
  painted = false;
  streets.follow(2, 0);
  assert.ok(corners() > 0);
});
