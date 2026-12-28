import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { checkPastYears } from "../src/check.mjs";
import { holesIn, patched, trimmed } from "../src/builder/past.mjs";
import { pastOf } from "../src/engine/past.ts";

const SIDE = 128, paint = (color) => Buffer.from(Array.from({ length: SIDE * SIDE }, (_, i) => color(i % SIDE, Math.floor(i / SIDE))).flat());
const at = (data, x, y) => [...data.subarray((y * SIDE + x) * 3, (y * SIDE + x) * 3 + 3)];
const WHITE = [255, 255, 255], PAPER = [226, 217, 197];

test("a photo with a hole is filled from the next flight, and with paper where that has none either", () => {
  const half = () => paint((x) => (x < 64 ? [90, 90, 90] : WHITE)), right = (x) => x >= 60, below = (_, y) => y >= 60;
  const alone = half();
  assert.equal(patched(alone, SIDE, right), 0.5);
  assert.deepEqual([at(alone, 10, 10), at(alone, 100, 10)], [[90, 90, 90], PAPER]);
  const both = half();
  assert.equal(patched(both, SIDE, right, paint((x, y) => (y < 64 ? [50, 60, 70] : WHITE)), below), 0.25);
  assert.deepEqual([at(both, 10, 100), at(both, 100, 10), at(both, 100, 100)], [[90, 90, 90], [50, 60, 70], PAPER]);
});

test("a yard that is white in the sun isn't a hole", () => {
  const across = 40, blank = new Uint8Array(across * across), fill = (x0, z0, x1, z1) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) blank[z * across + x] = 1; };
  fill(2, 2, 6, 6); fill(20, 0, 40, 10);
  const holes = holesIn(blank, across), has = (x, z) => holes[z * across + x];
  assert.deepEqual([has(3, 3), has(30, 5), has(19, 5), has(18, 5), has(30, 10), has(30, 11)], [0, 1, 1, 0, 1, 0]);
});

test("the white wedge along the edge of a scanned map closes, and its paper stays", () => {
  const map = trimmed(paint((x, y) => (y >= SIDE - 6 + x / 20 ? WHITE : x > 40 && x < 80 && y > 40 && y < 80 ? WHITE : [y, 80, 60])), SIDE);
  for (const x of [0, 50, 127]) assert.notDeepEqual(at(map, x, SIDE - 1), WHITE, `${x}`);
  assert.deepEqual(at(map, 60, 60), WHITE);
});

test("the list of years is checked before anything is made of it", () => {
  assert.deepEqual(checkPastYears(JSON.parse(readFileSync(new URL("../../../places/de/oelde/past-years.json", import.meta.url), "utf8"))), []);
  const [year, order, map, fill] = [[{ id: 1962 }], [{ id: "1980" }, { id: "1962" }], [{ id: "1900", map: "google" }], [{ id: "1980", fill: "1978" }]].map((years) => checkPastYears({ years }));
  assert.match(year[0], /1962/); assert.match(order[0], /from the oldest on/); assert.match(map[0], /uraufnahme/); assert.match(fill[0], /"fill"/);
  assert.equal(checkPastYears({}).length, 1);
});

test("only the land of another year is drawn, and everything of today is back afterwards", async () => {
  const scene = new THREE.Scene(), ground = new THREE.ShaderMaterial({ defines: { SHARP_GROUND: 3 } }), box = new THREE.BufferGeometry(), mesh = new THREE.Group(), patch = new THREE.Mesh(box, ground);
  const [sky, house, car, hidden] = ["stays", "house", "", "house"].map((what) => Object.assign(new THREE.Object3D(), { userData: what ? { [what]: true } : {} }));
  mesh.add(patch); mesh.userData.stays = true; hidden.visible = false;
  scene.add(sky, mesh, house, car, hidden);
  const asked = [], host = { scene, terrain: { mesh, material: ground }, small: false, rough: () => false, other: async (folder) => { asked.push(folder); return () => {}; } };
  const old = pastOf(host, "places/x", { made: "m", years: ["1962"], reach: 9000 }, { initTexture() {}, capabilities: { getMaxAnisotropy: () => 1 } }, true), seen = () => { let all; old.draw(() => { all = [sky, mesh, house, car, hidden].map((o) => o.visible).concat(patch.material === ground); }); return all; };
  assert.deepEqual(seen(), [true, true, true, true, false, true]);
  let loads = 0;
  THREE.TextureLoader.prototype.loadAsync = async () => { loads++; return new THREE.Texture(); };
  Object.defineProperty(globalThis, "navigator", { value: { userAgent: "Firefox/90" }, configurable: true });
  // Whoever asks for another year in the meantime gets only that one.
  const [first, second] = await Promise.all([old.load("1962"), old.load("1980")]);
  assert.equal(first, null);
  second();
  assert.deepEqual([old.year, asked], ["1980", ["past/m/1962", "past/m/1980"]]);
  assert.deepEqual(seen(), [true, true, false, false, false, false]);
  old.houses = true;
  assert.deepEqual(seen(), [true, true, true, false, false, false]);
  assert.deepEqual([house, car, hidden].map((o) => o.visible), [true, true, false]);
  assert.equal(patch.material, ground);
  // The picture of the whole map comes again when the graphics chip lost it, but not for today.
  loads = 0;
  await old.again();
  assert.equal(loads, 1);
  (await old.load(null))();
  await old.again();
  assert.deepEqual([old.year, loads], [null, 1]);
});
