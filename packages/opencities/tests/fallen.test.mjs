import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { FLYING, LONGEST, RINGS, RISE, ROUND } from "../src/engine/fallen-shaders.ts";
import { fallenOf, fallingOn, lyingOn } from "../src/engine/fallen.ts";
import { leavesOn } from "../src/engine/seasons.ts";
import { KINDS } from "../src/engine/tree-shaders.ts";
import { branches, twigs } from "../src/engine/bare.ts";
import { HALF, TWIGS } from "../src/engine/tree-shaders.ts";
import { LITTER } from "../src/engine/turns.ts";

const NAMES = ["oak", "lime", "maple", "young", "beech", "birch", "alder", "poplar", "larch"], on = (day) => leavesOn({ day });
const kit = (small = false, heights) => {
  const crowns = new THREE.Group(), fallen = fallenOf({ crowns, defines: {}, small, heights }), own = { uBreeze: { value: new THREE.Vector2(0.1, 0) }, uSway: { value: 2 } };
  return { crowns, fallen, own, air: crowns.children[0], join: (...names) => fallen.join({ own, names }) };
};
/** So many trees of one family, all of one kind, the nearest first. */
const trees = (family, many, kind = 0) => { const tree = { family, spots: Float32Array.from({ length: many * 4 }, (_, i) => i), under: Float32Array.from({ length: many * 4 }, (_, i) => (i % 4 === 3 ? kind : -i)) }; return Array.from({ length: many }, (_, k) => [k, tree, k]); };

test("leaves fall in autumn and lie until spring, also after New Year, and never in summer", () => {
  for (const day of [305, 320, 365, 1, 30, 80]) assert.ok(lyingOn(on(day)), `day ${day}`);
  for (const day of [130, 180, 210, 240]) assert.ok(!lyingOn(on(day)), `day ${day}`);
  for (const day of [305, 320]) assert.ok(fallingOn(on(day)), `day ${day}`);
  for (const day of [1, 80, 200, 365]) assert.ok(!fallingOn(on(day)), `day ${day}`);
});

test("every kind of tree that turns in autumn has a leaf of its own", () => {
  assert.deepEqual(Object.keys(on(300).trees).sort(), [...NAMES].sort());
  const { air, join } = kit();
  for (const name of NAMES) join(name, null);
  assert.equal(air.children.length, NAMES.length);
  for (const [i, { material }] of air.children.entries()) {
    const forms = material.uniforms.uForm.value;
    assert.equal(forms.length, KINDS);
    assert.ok(forms[0].x > 0 && forms[0].x <= 1 && forms[0].y >= 0 && forms[0].y < 1, NAMES[i]);
  }
});

test("leaves fall from the nearest trees that drop some, and only on days when they do", () => {
  const { crowns, fallen, air, join } = kit(true);
  join("oak", null); join(null);
  const [oaks, firs] = air.children.map((m) => m.geometry), most = oaks.getAttribute("aTree").count;
  fallen.from([...trees(0, 3, 1), ...trees(0, 2), ...trees(1, 4)]);
  assert.deepEqual([oaks.instanceCount, firs.instanceCount], [2, 0]);
  assert.deepEqual([...oaks.getAttribute("aTree").array.slice(4, 8)], [4, 5, 6, 7], "with its own spot");
  fallen.from(trees(0, most + 9));
  assert.equal(oaks.instanceCount, most, "never more than fit");
  assert.equal(oaks.index.count, FLYING * 6);
  for (const [day, falls] of [[310, true], [20, false], [200, false]]) { fallen.show(on(day)); assert.equal(air.visible, falls, `day ${day}`); }
  fallen.show(on(310)); fallen.show(null); assert.ok(!air.visible);
  fallen.dispose(); assert.equal(crowns.children.length, 0);
});

test("a leaf keeps the wind that it started with", () => {
  const { fallen, own, air, join } = kit(), time = (own.uTime = { value: 100 });
  join("oak"); fallen.show(on(310)); fallen.blow();
  const { uDrift: { value: [before, since] }, uTurned } = air.children[0].material.uniforms, turn = (x, y) => { own.uBreeze.value.set(x, y); fallen.blow(); };
  assert.ok(since.x > 0.5 && since.y === 0, "the first wind holds at once");
  time.value += LONGEST; turn(0, 0.1);
  assert.ok(before.x > 0.5 && since.y > 0.5 && uTurned.value === time.value);
  time.value += LONGEST / 2; turn(-0.1, 0);
  assert.ok(before.x > 0.5 && since.y > 0.5, "some leaves still have the first wind");
  time.value += LONGEST; turn(-0.1, 0);
  assert.ok(before.y > 0.5 && since.x < -0.5);
  time.value = 0; turn(0.1, 0);
  assert.ok(since.x > 0.5 && uTurned.value === 0, "also when the time starts again");
});

test("leaves on the ground belong to the shadows of their square, and show only while some lie there", () => {
  const { fallen, join } = kit(), oaks = new THREE.Mesh(new THREE.InstancedBufferGeometry()), firs = new THREE.Mesh();
  join("oak"); join(null);
  fallen.under(0, oaks); fallen.under(1, firs);
  const [litter] = oaks.children;
  assert.ok(litter.geometry === oaks.geometry && !litter.material.visible && !firs.children.length);
  fallen.show(on(320)); assert.ok(litter.material.visible);
  fallen.show(on(200)); assert.ok(!litter.material.visible);
  assert.ok(litter.renderOrder === LITTER && LITTER > 5.5 && LITTER < 5.65, "after the ground and water, before standing crops, and new ground, which has 5.7");
});

test("up close the leaves on the ground follow it, a few trees in each picture", () => {
  const slope = (x, z) => 40 + 0.1 * x + (z > 0 ? 2 : 0), { fallen, join } = kit(false, slope), square = new THREE.InstancedBufferGeometry(), many = 200, shadow = new THREE.Mesh(square), scene = new THREE.Scene().add(shadow);
  square.setAttribute("aTree", new THREE.InstancedBufferAttribute(Float32Array.from({ length: many * 4 }, (_, i) => [i / 4, -5, 10, 0.5][i % 4]), 4)); square.setAttribute("aGround", new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4));
  square.instanceCount = many; square.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 500);
  join("oak"); fallen.show(on(320)); fallen.under(0, shadow);
  const [litter] = shadow.children, near = new THREE.Vector3(0, 60, 0), far = new THREE.Vector3(0, 60, 2000), afar = litter.material;
  assert.ok(!fallen.lay(far) && litter.geometry === square, "nothing is worked out for what is far away");
  let pictures = 0; while (fallen.lay(near)) { pictures++; assert.ok(pictures < 9); }
  assert.ok(pictures > 1 && litter.geometry !== square && litter.material !== afar);
  const { aRise, aTree, position } = litter.geometry.attributes;
  assert.ok(aTree === square.attributes.aTree && position.count === RINGS.length + 1 && aRise.count === many);
  for (const k of [0, many - 1]) RINGS.forEach(([east, south], i) => assert.ok(Math.abs(aRise.array[k * 16 + i] / RISE - (0.1 * east * 10 * ROUND + (-5 + south * 10 * ROUND > 0 ? 2 : 0))) <= 0.5 / RISE + 1e-6));
  assert.ok(!fallen.lay(far) && litter.geometry === square && litter.material === afar);
  fallen.show(on(200)); assert.ok(!fallen.lay(near), "in summer there is nothing to do");
  fallen.show(on(320)); fallen.lay(near); assert.ok(litter.geometry !== square, "what was worked out stays");
  let freed = 0; litter.geometry.addEventListener("dispose", () => freed++);
  scene.remove(shadow); fallen.show(null); assert.ok(!fallen.lay(near) && freed === 1, "until its trees are gone");
});

test("bare branches fan out from one spot and end before the next drawing", async () => {
  const { ACROSS, DOWN, SIDE, WIDE, LEFT, LOW } = TWIGS, picture = await twigs(), { data, width, height } = picture.image;
  assert.deepEqual([width, height, data.length], [ACROSS * SIDE, DOWN * SIDE, ACROSS * DOWN * SIDE * SIDE]);
  for (let n = 0; n < ACROSS * DOWN; n++) {
    let sum = 0;
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) sum += data[(Math.floor(n / ACROSS) * SIDE + j) * width + (n % ACROSS) * SIDE + i] / 255;
    const share = sum / SIDE ** 2;
    assert.ok(share > 0.05 && share < 0.4, `drawing ${n} is covered to ${share}`);
  }
  // Every spot that the shaders ask for is inside its drawing: a card up close from -0.45 to 0.45 and up to 0.9, and the picture of a tree, whose branches begin 0.26 below its middle from the side and in it from above.
  assert.ok(LEFT > HALF && WIDE - LEFT > HALF && LOW > HALF && WIDE - LOW > Math.max(0.9, HALF + 0.26));
  assert.ok(branches(0, 1.2, 0.3, 0.005) === 0 && [0.1, 0.4, 0.8].every((y) => { const b = branches(0.1, y, 0.3, 0.005); return b >= 0 && b <= 1; }));
});
