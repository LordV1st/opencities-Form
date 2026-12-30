// node --test packages/opencities/tests/streams.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { streamsOf } from "../src/engine/streams.ts";

/** A crossing in the middle of the city with two streets, a place 10 km to the east and one 20 km to the north. Latitude and longitude are meters here. The way back from the east is a road of its own, 30 m to the north. */
const ROADS = [
  { from: 0, to: 1, time: 500, oneWay: true, line: [[0, 0], [0, 10_000]] }, { from: 1, to: 0, time: 500, oneWay: true, line: [[0, 10_000], [30, 9_900], [30, 100], [0, 0]] },
  { from: 2, to: 0, time: 1000, line: [[20_000, 0], [0, 0]] }, { from: 0, to: 3, time: 60, line: [[0, 0], [-400, 0]] }, { from: 0, to: 4, time: 60, line: [[0, 0], [0, -400]] },
], ORANGE = "#ff0000", BLUE = "#0000ff";
const LIST = [
  { id: "near", name: "Near", at: [0, 10_000], end: 1, flows: [{ color: ORANGE, into: true, ends: [3, 3, 4] }, { color: BLUE, into: false, ends: [3, 4] }] },
  { id: "far", name: "Far", at: [20_000, 0], end: 2, flows: [{ color: BLUE, into: false, ends: [3] }] },
];
const made = (still = false, list = LIST, left = false) => {
  const scene = new THREE.Scene(), tags = [], taps = [];
  const streams = streamsOf({ list, roads: ROADS, left, scene, ground: (x) => x / 1000, decks: [], reach: 5000, uniforms: { uNight: { value: 1 }, uFar: { value: 1e6 } }, scale: { value: 800 }, dense: () => 2, spot: ([lat, lon]) => [lon, -lat], still, wake() {}, tag: (text, at, tap) => { const tag = { text, at, tap }; tags.push(tag); return tag; }, untag: (tag) => tags.splice(tags.indexOf(tag), 1), tap: (id) => taps.push(id) });
  const swarm = scene.children[0].children.at(-1).geometry;
  /** The lights on their way: where each is, which way is right there, how much it shows and its color. */
  const going = () => Array.from({ length: swarm.instanceCount }, (_, i) => { const get = (name) => { const a = swarm.getAttribute(name); return Array.from({ length: a.itemSize }, (_, k) => a.getComponent(i, k)); }, [x, y, z, beside] = get("aHead"), [wasX, , wasZ, see] = get("aTail"), [sideX, sideZ] = get("aSides"); return { x, y, z, beside, wasX, wasZ, see, sideX, sideZ, ink: get("aInk")[0] ? ORANGE : BLUE }; });
  return { streams, scene, tags, taps, going, seen: () => streams.status().all.map((s) => Math.round(s.seen * 100) / 100) };
};
/** Lets the time run for so many seconds on the road, seen from up close, where it is the real one. */
const drive = (streams, seconds, each = () => {}) => { for (let i = 0; i < seconds; i++) { streams.step(1, 1, 100); each(); } };

test("each light drives along the roads, on the right side and in its direction", () => {
  const { streams, going } = made(true), all = new Set();
  assert.equal(streams.status().lights, 6);
  drive(streams, 9000, () => {
    for (const { x, y, z, wasX, wasZ, see, sideX, sideZ, ink } of going()) {
      assert.ok(Math.abs(z) < 0.1 || (Math.abs(z + 30) < 0.1 && x > 0) || Math.abs(x) < 0.1 || (z < 0 && z > -30 && (x < 101 || x > 9899)), `on a road at ${x}, ${z}`);
      if (x > 200 && x < 9800) { assert.ok(ink === ORANGE ? x < wasX && z < -29 : x > wasX && z > -1, "those who come take the northern road"); assert.ok(Math.abs(sideX) < 0.01 && sideZ * (x - wasX) > 0.99, "south is right for those who go east"); }
      if (z < -100) assert.ok(z < wasZ && ink === BLUE, "to the north only one goes");
      assert.ok(Math.abs(y - x / 1000) < 0.2, "on the ground");
      assert.ok(see >= 0 && see <= 1); all.add(`${ink} ${Math.sign(Math.round(x / 300))} ${Math.sign(Math.round(z / 300))}`);
    }
  });
  assert.deepEqual([...all].sort(), [`${BLUE} -1 0`, `${BLUE} 0 -1`, `${BLUE} 0 0`, `${BLUE} 0 1`, `${BLUE} 1 0`, `${ORANGE} -1 0`, `${ORANGE} 0 0`, `${ORANGE} 0 1`, `${ORANGE} 1 0`], "and they get to every street");
});

test("in the evening they drive back on the other side", () => {
  const { streams, going } = made(true);
  streams.turn(true);
  let some = 0;
  drive(streams, 9000, () => { for (const { x, wasX, z, ink } of going()) if (x > 200 && x < 9800) { some++; assert.ok(ink === ORANGE ? x > wasX && z > -1 : x < wasX && z < -29); } });
  assert.ok(some > 100);
});

test("two colors that go the same way lie beside each other, farther apart the more people there are", () => {
  /** How many pixels beside the road to the east each color drives there, with so many who come from the north to that end of it. */
  const lanes = (many) => {
    const { streams, going } = made(true, [LIST[0], { ...LIST[1], flows: [{ color: ORANGE, into: true, ends: Array(many).fill(1) }] }]), found = {};
    drive(streams, 9000, () => { for (const { x, wasX, beside, ink } of going()) if (x > 200 && x > wasX) (found[ink] ??= new Set()).add(Math.round(beside * 100) / 100); });
    assert.deepEqual([found[ORANGE].size, found[BLUE].size], [1, 1]);
    return [...found[ORANGE], ...found[BLUE]].sort((a, b) => a - b);
  };
  const [few, more] = [lanes(1), lanes(400)];
  assert.ok(few[1] - few[0] > 1.5, `${few}`);
  assert.ok(more[1] - more[0] > few[1] - few[0] + 0.5, `${more}`);
});

test("time on the road goes faster from farther away, and stands still when the city does", () => {
  const { streams } = made(true), time = () => streams.status().time;
  streams.step(1, 1, 100); assert.equal(time(), 1);
  streams.step(1, 1, 30_000); assert.equal(time(), 101);
  streams.step(1, 0, 30_000); assert.equal(time(), 101);
});

test("they come into sight, and they are gone once they have faded", () => {
  const { streams, scene, tags, seen } = made();
  assert.deepEqual(tags.map((t) => t.text), ["Near", "Far"]);
  assert.equal(streams.step(0.35, 0.35, 9000), true);
  assert.deepEqual(seen(), [0.5, 0.5]);
  streams.step(9, 1, 9000);
  assert.deepEqual(seen(), [1, 1]);
  tags.unshift({ text: "a pin of someone else" });
  streams.leave(); streams.leave();
  assert.deepEqual(tags.map((t) => t.text), ["a pin of someone else"], "their names go at once, and only theirs");
  assert.equal(streams.step(0.1, 0.1, 9000), true);
  assert.equal(streams.step(9, 1, 9000), false);
  streams.dispose();
  assert.equal(scene.children.length, 0);
});

test("the chosen stream stands out, with its name before all others", () => {
  const { streams, tags, taps, seen } = made(), first = () => [...tags].sort((a, b) => b.fame - a.fame)[0].text;
  streams.step(9, 1, 9000);
  assert.equal(first(), "Near", "it has the most lights");
  assert.equal(streams.choose("far"), "far");
  streams.step(9, 1, 9000);
  assert.deepEqual([streams.chosen, seen(), first()], ["far", [0.1, 1], "Far"]);
  streams.choose(null); streams.step(9, 1, 9000);
  assert.deepEqual([streams.chosen, seen(), first()], [null, [1, 1], "Near"]);
  tags[1].tap();
  assert.deepEqual(taps, ["far"]);
});

test("they fade before they turn around", () => {
  const { streams, seen } = made(), back = () => streams.status().back;
  streams.step(9, 1, 9000);
  streams.turn(true); streams.step(0.35, 0.35, 9000);
  assert.deepEqual([back(), seen()], [false, [0.5, 0.5]]);
  streams.step(9, 1, 9000);
  assert.equal(back(), true);
  streams.step(9, 1, 9000);
  assert.deepEqual(seen(), [1, 1]);
});

test("without movement they are there at once and stand still", () => {
  const { streams, seen } = made(true);
  streams.step(0.016, 0, 9000);
  assert.deepEqual([seen(), streams.status().time], [[1, 1], 0]);
  streams.turn(true); streams.step(0.016, 0, 9000); streams.step(0.016, 0, 9000);
  assert.deepEqual([streams.status().back, seen()], [true, [1, 1]]);
});

test("the names of the places show from far away, as a whole, and not to someone close to the city", () => {
  assert.ok(made().tags.every((t) => t.from > 10_000 && t.beyond > 1000 && t.whole));
});

test("roads and lights show through houses only to someone far away", () => {
  const { streams, scene } = made(true), behind = () => scene.children[0].children.filter((mesh) => mesh.material.depthFunc === THREE.GreaterDepth && mesh.visible).length, open = () => scene.children[0].children.filter((mesh) => mesh.material.depthFunc !== THREE.GreaterDepth && mesh.visible).length;
  streams.step(0, 0, 20_000); assert.deepEqual([open(), behind()], [2, 2], "the lines and the lights");
  streams.step(0, 0, 900); assert.deepEqual([open(), behind()], [2, 0]);
});

test("where people drive on the left, so do the lights", () => {
  const { streams, going } = made(true, LIST, true);
  let some = 0;
  drive(streams, 9000, () => { for (const { x, wasX, sideX, sideZ } of going()) if (x > 200 && x < 9800) { some++; assert.ok(Math.abs(sideX) < 0.01 && sideZ * (x - wasX) < -0.99); } });
  assert.ok(some > 100);
});

test("a tap on a road finds the stream with the most people there, but not from close by", () => {
  const { streams } = made(true), camera = new THREE.PerspectiveCamera(50, 2, 1, 100_000);
  streams.step(0, 0, 9000);
  const look = (x, z, high) => { camera.position.set(x, high, z + 1); camera.lookAt(x, 0, z); camera.updateMatrixWorld(); };
  const under = (x, z, slack = 3) => { const v = new THREE.Vector3(x, x / 1000, z).project(camera); return streams.under((v.x * 0.5 + 0.5) * 800, (0.5 - v.y * 0.5) * 400, camera, 800, 400, slack)?.id ?? null; };
  look(5000, 0, 5000);
  assert.deepEqual([under(5000, 0), under(5000, -30), under(5000, 100, 12), under(5000, 400, 12)], ["near", "near", "near", null], "a finger may miss it a little");
  look(0, -9000, 5000);
  assert.equal(under(0, -9000), "far");
  look(0, 100, 5000);
  assert.equal(under(0, 200), "near", "four of the five lights there are its own");
  // Whoever comes close chooses houses.
  look(5000, 0, 2000);
  assert.equal(under(5000, 0), null);
  look(5000, 0, 5000); streams.leave();
  assert.equal(under(5000, 0), null);
});
