import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import sharp from "sharp";
import * as THREE from "three";
import { groundIn } from "../src/builder/apart.mjs";
import { flowOf } from "../src/builder/flood-flow.mjs";
import { classesIn, FAST, fewer, halved, HOUSE, liftOf, toWalls } from "../src/builder/flood.mjs";
import { checkFlood } from "../src/check.mjs";
import { floodOf } from "../src/engine/flood.ts";
import { CLASS_STEP, FLOOD_FLOW, FLOOD_SIZE, FLOOD_TILE, flowShade, pixelsAt, TYPICAL_SPEED, waterOf, wholeBlock } from "../src/engine/flood-format.mjs";
import { groundOf } from "../src/engine/hills.ts";
import { readWater } from "../src/engine/water-shapes.ts";

const oelde = new URL("../../../places/de/oelde/", import.meta.url);

test("a pixel of the maps is a depth, dry ground or a house, and never a color that nobody knows", () => {
  assert.deepEqual([...classesIn(Uint8Array.from([255, 255, 255, 0, 0, 0, 0, 0, 0xcc, 0xec, 0xff, 255, 0x08, 0x30, 0x6b, 255]))], [0, HOUSE, 1, 6]);
  assert.throws(() => classesIn(Uint8Array.from([200, 0, 0, 255])), /200, 0, 0/);
});

test("the maps of the speed have colors of their own", () => {
  assert.deepEqual([...classesIn(Uint8Array.from([0xff, 0xff, 0xb2, 255, 0xe3, 0x1a, 0x1c, 255, 0, 0, 0, 0]), FAST, 0)], [1, 4, 0]);
  assert.throws(() => classesIn(Uint8Array.from([0xcc, 0xec, 0xff, 255]), FAST), /204, 236, 255/);
});

test("water flows down a valley, also past a dam in it, and not where it stands still", () => {
  // Down to the east by one in a hundred, with a dam across that is higher than anything west of it, and a pond on the left without a speed.
  const side = 40, speed = new Float32Array(side * side), wet = new Uint8Array(side * side), at = (x, z) => z * side + x;
  for (let x = 0; x < side; x++) for (let z = 18; z < 22; z++) { wet[at(x, z)] = 1; if (x > 5) speed[at(x, z)] = 0.75; }
  const { east, south } = flowOf(speed, wet, side, (i) => 50 - (i % side) * 0.04 + (i % side === 24 ? 1.5 : 0));
  for (let x = 8; x < side - 2; x++) assert.ok(east[at(x, 20)] > 0.74, `${x}: ${east[at(x, 20)]}`);
  assert.deepEqual([east[at(2, 20)], south[at(2, 20)], east[at(20, 30)]], [0, 0, 0]);
});

test("a tap reads the class that the builder wrote, in whatever direction the water goes", () => {
  assert.deepEqual([flowShade(-2.5), flowShade(0), flowShade(2.5)], [0, FLOOD_FLOW.still, 254]);
  for (const [heavy, fast] of TYPICAL_SPEED.entries()) for (const [light, slower] of TYPICAL_SPEED.slice(0, heavy + 1).entries()) for (let turn = 0; turn < 7; turn++) {
    const flow = [flowShade(Math.cos(turn) * fast), flowShade(Math.sin(turn) * fast), fast ? Math.round((255 * slower) / fast) : 0], depths = [CLASS_STEP, 3 * CLASS_STEP];
    assert.deepEqual([waterOf(depths, flow, 1), waterOf(depths, flow, 2)], [{ depth: 1, speed: light }, { depth: 3, speed: heavy }]);
  }
  assert.deepEqual(waterOf([0, 0], [255, 127, 255], 2), { depth: 0, speed: null });
  // The last spot of a tile, in the picture of the depths and in the smaller one below it.
  const end = FLOOD_TILE * FLOOD_SIZE - 0.1;
  assert.deepEqual(pixelsAt(end, end), [[FLOOD_TILE - 1, FLOOD_TILE - 1], [FLOOD_FLOW.tile - 1, FLOOD_TILE + FLOOD_FLOW.tile - 1]]);
});

test("the water of heavy rain goes the way that the streams go", async () => {
  const folder = decodeURIComponent(oelde.pathname), { streams } = readWater(JSON.parse(readFileSync(`${folder}water.json`, "utf8")), groundOf(groundIn(folder).drawn)), tiles = new Map(), step = FLOOD_TILE * FLOOD_SIZE;
  const tile = (name) => { if (!tiles.has(name)) tiles.set(name, sharp(`${folder}flood/${name}.webp`).removeAlpha().raw().toBuffer()); return tiles.get(name); };
  let right = 0, all = 0;
  for (const { cuts } of streams) for (let i = 2; i + 2 < cuts.length; i += 12) {
    const { x, z } = cuts[i], name = [x, z].map((v) => Math.floor(v / step)), rgb = await tile(name.join("_")), [, [px, pz]] = pixelsAt(x - name[0] * step, z - name[1] * step), at = (pz * FLOOD_TILE + px) * 3, [east, south] = [rgb[at], rgb[at + 1]].map((shade) => shade - FLOOD_FLOW.still);
    if (!east && !south) continue;
    all++;
    if (east * (cuts[i + 2].x - cuts[i - 2].x) + south * (cuts[i + 2].z - cuts[i - 2].z) > 0) right++;
  }
  assert.ok(all > 1000 && right / all > 0.94, `${right} of ${all}`);
});

test("with fewer pixels a house gives way to the water beside it, and thin water stays", () => {
  const H = HOUSE, four = [3, H, 0, 0, 3, H, 0, 1, H, H, 2, 2, H, H, 4, 4];
  assert.deepEqual([...fewer(four, 4, 2)], [3, 0, H, 3]);
  assert.deepEqual([...fewer(four, 4, 2, 0.25)], [3, 1, H, 3]);
});

test("water reaches the walls of a house, but not the rooms", () => {
  const row = (z) => Array.from({ length: 7 }, (_, x) => (x < 2 || z < 1 ? 2 : HOUSE)), walls = toWalls(Uint8Array.from(Array.from({ length: 7 }, (_, z) => row(z)).flat()), 7, 2);
  assert.deepEqual([...walls.subarray(4 * 7, 5 * 7)], [2, 2, 2, 2, 0, 0, 0]);
  assert.ok(!walls.includes(HOUSE));
});

test("the surface of a pond is as good as level, although its ground isn't", () => {
  // A bowl, a meter deep in the middle, whose classes follow from water that stands at exactly one height.
  const side = 24, land = new Float32Array(side * side), classes = new Uint8Array(side * side), top = 10;
  for (let i = 0; i < land.length; i++) { const deep = 1 - Math.hypot((i % side) - 11.5, Math.floor(i / side) - 11.5) / 9; land[i] = top - deep; classes[i] = deep < 0.1 ? 0 : deep < 0.3 ? 1 : deep < 0.5 ? 2 : 3; }
  const lift = liftOf(classes, side, land, new Uint8Array(side * side)), tops = [...lift].flatMap((h, i) => (classes[i] ? [land[i] + h] : []));
  assert.ok(Math.max(...tops) - Math.min(...tops) < 0.12, `${Math.max(...tops) - Math.min(...tops)}`);
  assert.ok(Math.abs(tops.reduce((a, b) => a + b, 0) / tops.length - top) < 0.12);
  assert.ok(lift.every((h, i) => (h > 0) === (classes[i] > 0)));
});

test("dry spots at the shore keep the height of the water, so that it doesn't sink there", () => {
  const lift = new Float32Array(64);
  lift[0] = 0.4; lift[1] = 0.6;
  const small = halved(lift, 8);
  assert.deepEqual([small[0], small[1], small[5], small[2]].map((h) => Math.round(h * 10)), [5, 5, 5, 0]);
});

test("the near picture counts only where all of its tiles are here", () => {
  const block = (holes) => wholeBlock({ x: -2, z: 1 }, 4, (x, z) => !holes.some(([a, b]) => a === x && b === z));
  assert.deepEqual(block([]), [-2, 1, 2, 5]);
  assert.deepEqual(block([[-2, 1]]), [-1, 1, 2, 5]);
  assert.deepEqual(block([[1, 3], [-1, 4]]), [-2, 1, 1, 4]);
  assert.equal(wholeBlock({ x: 0, z: 0 }, 4, () => false), null);
});

test("every picture is there, and the maps are credited", () => {
  const json = (name) => JSON.parse(readFileSync(new URL(name, oelde), "utf8")), { sources } = json("place.json"), { reach } = json("scene.json"), file = json("flood.json"), names = readdirSync(new URL("flood", oelde)), said = (f, own = {}, list = names) => checkFlood({ ...file, ...f }, { reach, sources, ...own }, list, file.ground).join();
  assert.equal(said(), "");
  assert.match(said({}, {}, names.slice(1)), /1 pictures are missing/);
  assert.match(said({}, {}, [...names, "alt.webp"]), /alt\.webp/);
  assert.match(said({ ground: "" }), /other ground/);
  assert.match(said({ tiles: 3 }), /ends before the map/);
  assert.match(said({ tiles: undefined }), /"tiles"/);
  assert.match(said({}, { sources: [] }), /BKG/);
});

test("the water borrows the shapes of the ground, and is gone when it is dry", async () => {
  const asked = [], open = [], real = [globalThis.fetch, globalThis.createImageBitmap, globalThis.ImageBitmap];
  globalThis.ImageBitmap = class { width = FLOOD_TILE; height = FLOOD_TILE + FLOOD_FLOW.tile; close() { open.splice(open.indexOf(this), 1); } };
  globalThis.fetch = async (url) => { asked.push(url.split("/").at(-1)); return { ok: true, blob: async () => ({}) }; };
  globalThis.createImageBitmap = async () => { const image = new ImageBitmap(); open.push(image); return image; };
  try {
    const ground = new THREE.ShaderMaterial(), mesh = new THREE.Group(), [near, far] = [new THREE.BufferGeometry(), new THREE.BufferGeometry()], patch = new THREE.Mesh(near, ground), scene = new THREE.Scene();
    mesh.add(patch, new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial()));
    const flood = await floodOf({ maps: { reach: 2 * FLOOD_TILE * FLOOD_SIZE, tiles: 1 }, base: "flood", renderer: { initTexture() {}, copyTextureToTexture() {} }, scene, terrain: { mesh, material: ground }, defines: {}, uniforms: {}, small: false, still: false, dense: () => 1, wake() {} }), water = scene.children[0];
    const settle = () => new Promise((done) => setTimeout(done, 5));
    assert.equal(flood.step(1, 1, 0, 0), false);
    assert.deepEqual([water.visible, asked.sort()], [false, ["lift.webp", "whole.webp"]]);
    flood.rise(2);
    for (let i = 0; i < 9; i++) assert.equal(flood.step(1, 1, 0, 0), true);
    await settle();
    flood.step(1, 1, 0, 0);
    assert.deepEqual([water.visible, water.children.length, water.children[0].geometry === near, flood.status().now], [true, 1, true, 2]);
    // Beyond the last tile there is nothing to ask for.
    assert.deepEqual(asked.slice(2).sort(), ["-1_-1.webp", "-1_0.webp", "0_-1.webp", "0_0.webp"]);
    assert.deepEqual([flood.status().tiles, flood.status().full], [4, true]);
    // After the graphics chip lost everything, it all comes again.
    const before = asked.length;
    await flood.again();
    flood.step(1, 1, 0, 0);
    await settle();
    flood.step(1, 1, 0, 0);
    assert.deepEqual([asked.length - before, flood.status().tiles, flood.status().full], [6, 4, true]);
    patch.geometry = far;
    flood.step(1, 1, 0, 0);
    assert.ok(water.children[0].geometry === far);
    flood.rise(0);
    assert.equal(flood.step(1, 1, 0, 0), true);
    for (let i = 0; i < 9; i++) flood.step(1, 1, 0, 0);
    // Then the city can throw it away.
    assert.deepEqual([flood.step(1, 1, 0, 0), water.visible, open.length], [false, false, 0]);
    flood.dispose();
    assert.equal(scene.children.length, 0);
  } finally { [globalThis.fetch, globalThis.createImageBitmap, globalThis.ImageBitmap] = real; }
});
