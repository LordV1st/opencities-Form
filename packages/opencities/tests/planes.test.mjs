import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { onward, planesOf } from "../src/engine/planes.ts";
import { planeShape, sizeOf } from "../src/engine/plane-shapes.ts";

const NOW = 1.8e12, KINDS = ["jet", "wide", "four", "prop", "small", "light", "glider", "helicopter", "balloon"];
const plane = (more) => ({ id: "a", at: [0, 0], high: 10_000, way: 90, speed: 200, climb: 0, since: NOW, kind: "jet", name: "ABC123 nach Rom", ...more });
/** A sky over flat land whose zero is 100 m above the sea. A spot is its meters south and east, to keep it simple. */
const sky = (t, { still = false } = {}) => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const camera = new THREE.PerspectiveCamera(38, 1.6, 4, 60_000), tapped = [], names = new Set(), uniforms = { uNight: { value: 0 }, uFar: { value: 9000 } };
  camera.position.set(0, 1500, 6000); camera.lookAt(0, 1500, 0); camera.updateMatrixWorld();
  const planes = planesOf({
    scene: new THREE.Scene(), uniforms, scale: { value: 1000 }, dense: () => 1, ground: () => 0, low: 100, top: 80, spot: ([z, x]) => [x, z], still, wake() {},
    tag: (text, at, tap) => { const tag = { node: { textContent: text, style: {} }, at, press: tap }; names.add(tag); return tag; }, untag: (tag) => names.delete(tag), tap: (id) => tapped.push(id),
  });
  /** Lets some seconds pass, a picture every 50 ms. */
  const pass = (seconds, flow = 0.05, walks = false) => { for (let i = 0; i < seconds * 20; i++) { t.mock.timers.tick(50); planes.step(0.05, flow, camera, walks); } };
  return { planes, camera, names, tapped, uniforms, pass, one: (id = "a") => planes.status().all.find((p) => p.id === id) };
};

test("every kind has a shape about as large as such an aircraft", () => {
  for (const kind of KINDS) {
    const g = planeShape(kind), { long, tip } = sizeOf(g), { position, normal, aPart } = g.attributes;
    assert.ok(long > 6 && long < 80, `${kind}: ${long}`); assert.ok(tip > 0);
    assert.ok([...position.array, ...normal.array].every(Number.isFinite), kind);
    assert.equal(aPart.array.some((p) => p > 0), ["prop", "light", "helicopter"].includes(kind), `${kind}: only what has a propeller turns`);
    // Both sides are alike.
    assert.ok(Math.abs(g.boundingBox.max.x + g.boundingBox.min.x) < 0.7, kind);
  }
});

test("between two messages an aircraft flies straight on, but not forever", () => {
  const p = plane({ way: 180, climb: 5 });
  assert.deepEqual(onward(p, [10, 20], NOW), { x: 10, z: 20, high: 10_000 });
  const later = onward(p, [10, 20], NOW + 30_000);
  assert.ok(Math.abs(later.x - 10) < 1e-6 && Math.abs(later.z - 6020) < 1e-6 && later.high === 10_150);
  assert.deepEqual(onward(p, [10, 20], NOW + 600_000), onward(p, [10, 20], NOW + 120_000));
  assert.deepEqual(onward(p, [10, 20], NOW - 5000), onward(p, [10, 20], NOW), "a clock that is a little off doesn't let it fly backward");
});

test("on the map it flies at a fifth of its height, and over someone who walks where it really is", (t) => {
  const { planes, pass, one } = sky(t);
  planes.set([plane({ speed: 0 })]); pass(1);
  assert.ok(Math.abs(one().y - (80 * 0.8 + 9900 * 0.2)) < 1);
  planes.jump(true); assert.equal(one().y, 9900, "at once, when the view jumps"); planes.jump(false);
  pass(6, 0.05, true);
  assert.ok(Math.abs(one().y - 9900) < 5);
});

test("after a new message it glides to its new spot instead of jumping there", (t) => {
  const { planes, pass, one } = sky(t);
  planes.set([plane({ speed: 0 })]); pass(1);
  planes.set([plane({ speed: 0, at: [0, 1000] })]); pass(0.05);
  assert.ok(one().x > 0 && one().x < 100, String(one().x));
  pass(12); assert.ok(Math.abs(one().x - 1000) < 2);
});

test("one that lands never sinks into the ground, and neither does whoever looks out of it", (t) => {
  const { planes, pass, one } = sky(t), eye = new THREE.Vector3();
  planes.set([plane({ high: 280, climb: -4 })]);
  pass(5, 0.05, true); assert.ok(one().y > 150);
  pass(60, 0.05, true); assert.equal(one().y, 10);
  assert.ok(planes.eye("a", eye)); assert.deepEqual([eye.x, eye.y], [one().x, 10]);
});

test("it waits while someone holds the city still, and catches up afterwards", (t) => {
  const { planes, pass, one } = sky(t);
  planes.set([plane()]); pass(1);
  const { x } = one(); pass(10, 0); assert.equal(one().x, x);
  pass(0.05); assert.ok(one().x - x < 200, "no jump"); pass(12); assert.ok(Math.abs(one().x - 200 * 23.05) < 5, String(one().x));
});

test("someone who asked for less motion sees it where it is, without a way there", (t) => {
  const { planes, pass, one } = sky(t, { still: true });
  planes.set([plane({ speed: 0 })]); pass(0.05, 0); planes.set([plane({ speed: 0, at: [0, 1000] })]); pass(0.05, 0);
  assert.equal(one().x, 1000);
});

test("a tap finds it, also right beside it, and only what is in front of the camera", (t) => {
  const { planes, camera, pass } = sky(t);
  planes.set([plane({ speed: 0, high: 7500 }), plane({ id: "behind", speed: 0, high: 7500, at: [12_000, 0] })]); pass(1);
  const { x, y, z } = planes.status().all[0], v = new THREE.Vector3(x, y, z).project(camera), [px, py] = [(v.x * 0.5 + 0.5) * 1200, (0.5 - v.y * 0.5) * 750];
  assert.equal(planes.under(px, py, camera, 1200, 750, 6)?.id, "a"); assert.equal(planes.under(px + 24, py, camera, 1200, 750, 16)?.id, "a"); assert.equal(planes.under(px, py + 120, camera, 1200, 750, 16), null);
  // One that is farther away than the camera draws anything else.
  planes.set([plane({ speed: 0, high: 7500, at: [-70_000, 0] })]); pass(1);
  assert.equal(planes.under(px, 375, camera, 1200, 750, 16)?.id, "a");
});

test("names follow the list, and a tap on one says which", (t) => {
  const { planes, names, tapped, pass } = sky(t);
  planes.set([plane({ name: "ABC123" }), plane({ id: "b" })]); pass(0.1);
  assert.equal(names.size, 2);
  const [first, second] = names; second.press(); assert.deepEqual(tapped, ["b"]); assert.ok(first.fame > second.fame, "the first of the list keeps its name longest");
  planes.set([plane()]);
  assert.deepEqual([...names].map((n) => n.node.textContent), ["ABC123 nach Rom"]);
});

test("the chosen one is let go when nobody hears it anymore", (t) => {
  const { planes } = sky(t);
  planes.set([plane(), plane({ id: "b" })]); assert.equal(planes.choose("a"), "a");
  assert.equal(planes.set([plane()]), false); assert.equal(planes.chosen, "a");
  assert.equal(planes.set([plane({ id: "b" })]), true); assert.equal(planes.chosen, null);
  planes.dispose(); assert.deepEqual(planes.status().all, []);
});

test("it draws a trail and a line to the ground by day, and lights after dark", (t) => {
  const { planes, uniforms, pass, camera } = sky(t), marks = () => planes.status().marks;
  planes.set([plane({ speed: 0 })]); pass(2);
  assert.equal(marks(), 3); uniforms.uNight.value = 1; pass(0.5); assert.ok(marks() >= 5);
  // Far away nobody sees the line to the ground.
  uniforms.uNight.value = 0; camera.position.z = 40_000; camera.updateMatrixWorld(); pass(0.1); assert.equal(marks(), 1);
});
