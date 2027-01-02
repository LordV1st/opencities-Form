import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { cupPace, deviceOf, GLASS, REACH, vaneTurn } from "../src/engine/instrument-shapes.ts";
import { instrumentsOf } from "../src/engine/instruments.ts";

const LIST = [
  { id: "mast", kind: "weather", at: [0, 0], facing: 180, tall: 2.9, name: "Mast", text: "2 °C", wind: { speed: 20, from: 270 } },
  { id: "gauge", kind: "stream", at: [0, 6], facing: 180, tall: 2.7, text: "+2 cm", up: -1 },
  { id: "tank", kind: "tank", at: [0, 12], facing: 180, tall: 2.1, text: "50 %", filled: 0.5 },
  { id: "probe", kind: "soil", at: [0, 18], facing: 180, tall: 1.9, text: "31 %" },
];
const made = (still, list = LIST) => { const scene = new THREE.Scene(); return { scene, all: instrumentsOf({ list, ground: () => 5, scene, uniforms: {}, spot: ([lat, lon]) => [lon, -lat], still, wake() {} }) }; };
const near = (a, b, why) => assert.ok(Math.abs(a - b) < 0.01, `${why}: ${a} instead of ${b}`);
const one = (all, id) => all.status().all.find((it) => it.id === id);

test("each device is as tall as it should be and stands in the ground", () => {
  for (const kind of Object.keys(REACH)) for (const tall of [2.2, 2.9]) {
    const { body, cups, vane, water, glass } = deviceOf(kind, tall); body.computeBoundingBox();
    const { min, max } = body.boundingBox;
    assert.ok(max.y > tall - 0.4 && max.y < tall + 0.2, `${kind} of ${tall} m ends at ${max.y}`);
    assert.ok(min.y < 0 && min.y > -1, `${kind} starts at ${min.y}`);
    const { array } = body.getAttribute("position"); let wide = 0; for (let i = 0; i < array.length; i += 3) wide = Math.max(wide, Math.hypot(array[i], array[i + 2]));
    assert.ok(wide < REACH[kind] + 0.03, `a tap misses what reaches ${wide} m from the foot of ${kind}`);
    assert.ok(body.getAttribute("position").count / 3 < 9000, `${kind} has too many triangles`);
    assert.ok([...body.getAttribute("position").array, ...body.getAttribute("normal").array].every(Number.isFinite));
    assert.deepEqual([Boolean(cups && vane), Boolean(water && glass)], [kind === "weather", kind === "tank"]);
  }
});

test("the arrow of the vane points to where the wind comes from, whichever way the mast looks", () => {
  // East is +x and north is -z, and the arrow points to +x before it turns.
  for (const facing of [180, 195, 20]) for (const [from, x, z] of [[0, 0, -1], [90, 1, 0], [180, 0, 1], [270, -1, 0]]) {
    const turn = Math.PI - (facing * Math.PI) / 180, tip = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), vaneTurn(from, turn) + turn);
    near(tip.x, x, `east, for wind from ${from}`); near(tip.z, z, `south, for wind from ${from}`);
  }
});

test("the arms of the cups reach from the middle to their cups, and the round sides go ahead", () => {
  const { cups } = deviceOf("weather", 2.9), { array } = cups.getAttribute("position"), part = cups.getAttribute("aColor"), spots = Array.from({ length: part.count }, (_, i) => ({ x: array[i * 3], z: array[i * 3 + 2], red: part.getX(i) }));
  const steel = new THREE.Color().setStyle("#b3b9bc", THREE.LinearSRGBColorSpace).r, white = new THREE.Color().setStyle("#f1f3f1", THREE.LinearSRGBColorSpace).r;
  const arms = spots.filter(({ red }) => Math.abs(red - steel) < 0.001), bowls = spots.filter(({ red }) => Math.abs(red - white) < 0.001);
  assert.ok(arms.length && bowls.length);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3, out = ({ x, z }) => x * Math.cos(a) + z * Math.sin(a), ahead = ({ x, z }) => z * Math.cos(a) - x * Math.sin(a), mine = (all) => all.filter((p) => out(p) > 0.5 * Math.hypot(p.x, p.z));
    near(Math.min(...mine(arms).map(out)), 0.016, "where an arm begins"); near(Math.max(...mine(arms).map(out)), 0.216, "where an arm ends");
    for (const p of mine(arms)) assert.ok(Math.abs(ahead(p)) < 0.01, "an arm is straight");
    // They turn from east to south, which is the way that `ahead` counts.
    near(Math.min(...mine(bowls).map(ahead)), 0, "the open side"); near(Math.max(...mine(bowls).map(ahead)), 0.065, "the round side");
  }
});

test("the cups turn faster in more wind, stand still without it, and far away or for whoever wants less motion", () => {
  assert.ok(cupPace(10) < cupPace(20) && cupPace(300) === 14);
  const turned = (still, list, eye) => { const { all } = made(still, list); all.step(2); const was = one(all, "mast").cups; all.step(0.1, eye); return one(all, "mast").cups !== was; }, calm = (wind) => LIST.map((it) => ({ ...it, ...(it.id === "mast" && { wind }) }));
  assert.equal(turned(false, LIST, new THREE.Vector3(0, 7, 10)), true);
  assert.equal(turned(false, LIST, new THREE.Vector3(0, 7, 500)), false);
  assert.equal(turned(true, LIST), false);
  for (const wind of [null, undefined, { speed: 0, from: 90 }]) assert.equal(turned(false, calm(wind)), false);
});

test("the water in the glass stands as high as in the tank, and moves there when that changes", () => {
  const { all } = made(false), room = 2.1 - GLASS.from - GLASS.below, fill = (filled) => LIST.map((it) => ({ ...it, ...(it.id === "tank" && { filled }) }));
  near(one(all, "tank").water, room / 2, "half full");
  assert.equal(all.say(fill(1)), true);
  all.step(0.3); assert.ok(one(all, "tank").water > room * 0.55 && one(all, "tank").water < room * 0.95, "it is on its way");
  for (let i = 0; i < 40; i++) all.step(0.3);
  near(one(all, "tank").water, room, "full");
  for (const [filled, much] of [[3, room], [-1, 0], [null, 0]]) { all.say(fill(filled)); for (let i = 0; i < 40; i++) all.step(0.3); near(one(all, "tank").water, much, `with ${filled}`); }
});

test("they rise, say something else without rising again, and sink", () => {
  const { all, scene } = made(false);
  assert.equal(all.status().risen, 0);
  all.step(0.7); all.step(9); assert.equal(all.status().risen, 1);
  assert.deepEqual(all.status().all.map(({ y }) => y), [5, 4, 5, 5]);
  all.choose("mast"); assert.equal(all.title.name, "Mast"); near(all.middle.y, 6.45, "the middle of the chosen one");
  assert.equal(all.say(LIST.map((it) => ({ ...it, text: "9", name: "Neu" }))), true);
  assert.equal(all.chosen, "mast"); assert.equal(all.title.name, "Neu"); assert.equal(all.status().risen, 1);
  for (const other of [LIST.slice(1), LIST.map((it) => ({ ...it, tall: 4 })), LIST.map((it) => ({ ...it, up: 2 }))]) assert.equal(all.say(other), false);
  all.choose(null); assert.equal(all.chosen, null); assert.equal(all.status().marked, "mast", "it still stands out");
  all.sink(); assert.equal(all.say(LIST), false); assert.equal(all.title, null);
  assert.equal(all.step(0.2), true); assert.equal(all.step(1), false);
  all.dispose(); assert.equal(scene.children.length, 0);
});

test("a tap finds the device in front, and misses between two of them", () => {
  const { all } = made(true); all.step(0);
  const camera = new THREE.PerspectiveCamera(40, 2, 0.1, 100); camera.position.set(9, 7, 25); camera.lookAt(9, 6, 0); camera.updateMatrixWorld();
  const tap = (x, y) => { const v = new THREE.Vector3(x, y, 0).project(camera); return all.under((v.x * 0.5 + 0.5) * 800, (0.5 - v.y * 0.5) * 400, camera, 800, 400, 4)?.id ?? null; };
  assert.deepEqual([tap(0, 6), tap(6, 5), tap(12, 6), tap(18, 6), tap(9, 6), tap(0, 9)], ["mast", "gauge", "tank", "probe", null, null]);
  all.sink(); assert.equal(tap(0, 6), null);
});
