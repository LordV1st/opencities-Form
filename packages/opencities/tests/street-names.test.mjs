import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { horizonOf } from "../src/engine/horizon.ts";
import { blockOf } from "../src/engine/pick.ts";
import { lay, limitsOf, sizeOf, spotAt, stepFor, streetNamesOf, streetsOf } from "../src/engine/street-names.ts";

/** Streets as `roadFactsOf` gives them: a name, a width in meters, and spots in meters east and north. */
const factsOf = (streets, bridges = []) => ({
  roads: streets.map(([, wide, ...line]) => [wide, ...line.flat().map((v) => v * 2)]), decks: bridges.map(([, wide, ...line]) => [wide, ...line.flat().map((v) => v * 2)]),
  road: (i) => ({ name: streets[i][0] }), deck: (i) => ({ name: bridges[i][0] }),
});
const word = (n) => ({ long: n * 0.6, letters: Array.from({ length: n }, (_, i) => ({ char: "a", at: (i - (n - 1) / 2) * 0.6 })) });

test("the pieces of a street come together, whichever way they run and also over a bridge", () => {
  const streets = streetsOf(factsOf([["Lange Straße", 6, [0, 0], [100, 0]], ["Lange Straße", 8, [300, 0], [200, 0]], ["Am Markt", 6, [100, 0], [100, 80]], [undefined, 6, [0, 0], [0, 50]]], [["Lange Straße", 6, [100, 0, 5], [200, 0, 5]]]));
  assert.deepEqual(streets.map((s) => s.name), ["Lange Straße", "Am Markt"]);
  assert.equal(streets[0].long, 300);
  assert.ok(Math.abs(streets[0].wide - 20 / 3) < 1e-9, "its width is that of most of it");
  assert.deepEqual([spotAt(streets[0], 0), spotAt(streets[0], 150), spotAt(streets[0], 300)].map(([x, z]) => [Math.round(x), Math.abs(z)]), [[0, 0], [150, 0], [300, 0]]);
});

test("where a street splits, the two pieces that go straight on belong together, and a ring ends", () => {
  const split = streetsOf(factsOf([["Ring", 6, [0, 0], [100, 0]], ["Ring", 6, [100, 0], [100, 60]], ["Ring", 6, [100, 0], [200, 5]]]));
  assert.deepEqual(split.map((s) => Math.round(s.long)).sort((a, b) => a - b), [60, 200]);
  const ring = streetsOf(factsOf([["Ring", 6, [0, 0], [50, 40], [100, 0]], ["Ring", 6, [100, 0], [50, -40], [0, 0]]]));
  assert.equal(ring.length, 1);
  assert.equal(Math.round(ring[0].long), 256);
});

test("letters follow the middle of the street, and read the other way when turned", () => {
  const round = Array.from({ length: 31 }, (_, i) => [200 * Math.sin((i / 30) * Math.PI * 0.5), 200 - 200 * Math.cos((i / 30) * Math.PI * 0.5)]), [street] = streetsOf(factsOf([["Bogen", 6, ...round]])), letters = lay(street, word(12), street.long / 2, 8, false);
  assert.equal(letters.length, 12);
  for (const l of letters) assert.ok(Math.abs(Math.hypot(l.x, -l.z - 200) - 200) < 0.6, "none leaves the street");
  assert.ok(letters[11].dz < letters[0].dz - 0.1, "each one is turned a little more to the north");
  const back = lay(street, word(12), street.long / 2, 8, true);
  assert.ok(Math.abs(back[0].x - letters[11].x) < 0.1 && back[0].dx * letters[11].dx < 0);
});

test("a name needs a street that is long enough and doesn't bend like a hairpin", () => {
  const [straight] = streetsOf(factsOf([["Kurz", 6, [0, 0], [50, 0]]]));
  assert.ok(lay(straight, word(8), 25, 8, false));
  assert.equal(lay(straight, word(8), 25, 11, false), null);
  assert.equal(lay(straight, word(8), 10, 8, false), null, "it would begin before the street does");
  const [sharp] = streetsOf(factsOf([["Ecke", 6, [0, 0], [50, 0], [50, 50]]]));
  assert.equal(lay(sharp, word(8), 50, 6, false), null);
});

test("letters keep their size until another one fits better, and never get much larger than the street", () => {
  const step = stepFor(8, 6);
  assert.equal(sizeOf(step), 8);
  assert.equal(stepFor(9.7, 6, step), step);
  assert.notEqual(stepFor(12, 6, step), step);
  assert.equal(stepFor(60, 6), null);
  assert.ok(sizeOf(stepFor(0.5, 6)) >= limitsOf(6)[0] * 0.8, "close by, they stay as they were painted");
});

test("houses hide a spot from their side only, and a crown hides what is below it", () => {
  const house = blockOf("w1", [[10, -5], [20, -5], [20, 5], [10, 5]].map(([x, y]) => new THREE.Vector2(x, y)), 0, 10), horizon = horizonOf([house], Int16Array.from([-60, 0, 90]), () => 0);
  assert.equal(horizon(0, 0, 0, 1, 0)[0], 1, "10 m high and 10 m away");
  assert.equal(horizon(0, 0, 0, 0, 1)[0], 0);
  const [houses, all] = horizon(0, 0, 0, -1, 0);
  assert.equal(houses, 0);
  assert.ok(all > 0.2 && all < 0.6);
  assert.equal(horizon(-30, 0, 1, 0, 1)[1], Infinity);
});

/** A camera that looks at the middle of the map from this far away, this steeply and in this direction in degrees. */
const cameraAt = (distance, rise = 0.9, facing = 0) => {
  const camera = new THREE.PerspectiveCamera(38, 1.5, 4, 60000), a = (-facing * Math.PI) / 180;
  camera.position.set(Math.sin(a) * Math.cos(rise) * distance, Math.sin(rise) * distance, Math.cos(a) * Math.cos(rise) * distance);
  camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  return camera;
};
const TOWN = [["Lange Straße", 9, [-900, 0], [900, 0]], ["Am Markt", 6, [0, 0], [0, 260]], ["Gasse", 6, [40, 30], [52, 30]], ["Lange Straße", 9, [-900, 14], [900, 14]]];
const town = ({ walls = [], streets = TOWN, ...more } = {}) => {
  const scene = new THREE.Scene(), names = streetNamesOf({ facts: factsOf(streets), ground: () => 0, scene, uniforms: {}, defines: {}, scale: { value: 1160 }, dense: () => 1, walls: () => walls, trees: () => null, streamed: false, still: true, ...more });
  return { names, mesh: scene.children[0], scene };
};

test("names come when someone asks for them and go again", () => {
  const { names, mesh, scene } = town(), camera = cameraAt(400);
  names.step(0.02, camera);
  assert.equal(names.shown().length, 0);
  names.show(true); names.step(0.02, camera);
  assert.deepEqual(names.shown().map((n) => n.name).sort(), ["Am Markt", "Lange Straße"], "the alley is too short, and the other side of the street doesn't repeat the name");
  assert.ok(mesh.visible);
  assert.equal(mesh.geometry.instanceCount, "AmMarktLangeStraße".length);
  names.show(false); names.step(0.02, camera);
  assert.equal(names.shown().length, 0);
  assert.ok(!mesh.visible);
  names.dispose();
  assert.equal(scene.children.length, 0);
});

test("nobody reads a name upside down, from whichever side they look", () => {
  const { names, mesh } = town();
  names.show(true);
  for (const facing of [0, 60, 120, 180, 240, 300]) {
    const camera = cameraAt(400, 0.9, facing), right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), run = mesh.geometry.getAttribute("aRun");
    names.step(0.02, camera);
    assert.ok(names.shown().length, `${facing}`);
    for (let i = 0; i < mesh.geometry.instanceCount; i++) assert.ok(right.x * run.getX(i) + right.z * run.getZ(i) > -1e-6, `${facing}`);
  }
});

test("a name lies where nothing hides it, and nowhere for someone who looks from the side", () => {
  const wall = blockOf("w1", [[-200, -30], [60, -30], [60, -8], [-200, -8]].map(([x, y]) => new THREE.Vector2(x, y)), 0, 60), spots = (names, mesh) => { const at = mesh.geometry.getAttribute("aSpot"); return names.shown().some((n) => n.name === "Lange Straße") ? Array.from({ length: mesh.geometry.instanceCount }, (_, i) => [at.getX(i), at.getZ(i)]).filter(([, z]) => z > -15).map(([x]) => x) : []; };
  const open = town(), hidden = town({ walls: [wall] });
  for (const { names } of [open, hidden]) { names.show(true); names.step(0.02, cameraAt(300, 0.7)); }
  assert.ok(spots(open.names, open.mesh).some((x) => x < 40));
  assert.ok(spots(hidden.names, hidden.mesh).every((x) => x > 40), "it moved to the end of the wall");
  open.names.step(0.02, cameraAt(300, 0.15));
  assert.equal(open.names.shown().length, 0);
});

test("a name on a slope leans with it", () => {
  const { names, mesh } = town({ ground: (x) => x / 10 });
  names.show(true); names.step(0.02, cameraAt(400));
  const run = mesh.geometry.getAttribute("aRun"), lean = mesh.geometry.getAttribute("aLean");
  for (let i = 0; i < mesh.geometry.instanceCount; i++) {
    assert.ok(Math.abs(run.getY(i) - run.getX(i) / 10) < 1e-3);
    // The top of a letter points to the left of the way people read.
    assert.ok(Math.abs(lean.getX(i) - run.getZ(i) / 10) < 1e-3);
  }
});

test("while the map moves, no name comes that would be gone a moment later", () => {
  // The street runs across the whole picture, and people go along it: what lies behind them is about to leave.
  const at = (x) => { const camera = cameraAt(400); camera.position.x += x; camera.updateMatrixWorld(); return camera; }, spots = (mesh) => { const spot = mesh.geometry.getAttribute("aSpot"); return Array.from({ length: mesh.geometry.instanceCount }, (_, i) => spot.getX(i)); };
  let now = 1000;
  const clock = performance.now;
  performance.now = () => now;
  try {
    const { names, mesh } = town();
    names.show(true); names.step(0.02, at(-2000));
    assert.equal(names.shown().length, 0, "the street doesn't reach that far");
    now += 250; names.step(0.02, at(-960));
    assert.equal(names.shown().length, 0, "it comes into the picture, and leaves it at this speed within a second");
    now += 250;
    assert.equal(names.step(0.02, at(-960)), true);
    assert.deepEqual(names.shown().map((n) => n.name), ["Lange Straße"], "it comes once the map stands");
    assert.ok(spots(mesh).every((x) => x > -900));
    now += 250;
    assert.equal(names.step(0.02, at(-960)), false, "then nothing is left to do");
  } finally { performance.now = clock; }
});

test("a name grows with the street while people zoom in fast, and fits again when they stop", () => {
  let now = 1000;
  const clock = performance.now;
  performance.now = () => now;
  try {
    const { names } = town(), size = () => names.shown().find((n) => n.name === "Lange Straße").size;
    names.show(true); names.step(0.02, cameraAt(800));
    const first = size();
    for (const distance of [670, 560, 470]) { now += 250; names.step(0.02, cameraAt(distance)); assert.equal(size(), first); }
    now += 250; names.step(0.02, cameraAt(470));
    assert.ok(size() < first);
  } finally { performance.now = clock; }
});

test("no name lies below a button of the page", () => {
  const covers = [{ left: 0, top: 0, right: 600, bottom: 800 }], { names, mesh } = town({ covers: () => covers }), camera = cameraAt(400), spot = mesh.geometry.getAttribute("aSpot"), p = new THREE.Vector3();
  names.show(true); names.step(0.02, camera);
  assert.ok(names.shown().some((n) => n.name === "Lange Straße"));
  // The picture is 1198 pixels wide, so its left half is covered.
  for (let i = 0; i < mesh.geometry.instanceCount; i++) assert.ok(p.set(spot.getX(i), 0, spot.getZ(i)).project(camera).x > 0);
  covers[0].right = 1300; camera.position.x += 1; camera.updateMatrixWorld();
  names.step(0.02, camera); names.step(0.02, camera);
  assert.equal(names.shown().length, 0);
});

test("a short street gets smaller letters, but from far away none rather than tiny ones", () => {
  const at = (distance) => { const { names } = town({ streets: [["Kurze Straße", 9, [-45, 0], [45, 0]]] }); names.show(true); names.step(0.02, cameraAt(distance)); return names.shown().map((n) => (n.size / distance) * 1160); };
  assert.ok(at(600)[0] > at(1200)[0] && at(1200)[0] > 9);
  assert.deepEqual(at(1900), []);
});
