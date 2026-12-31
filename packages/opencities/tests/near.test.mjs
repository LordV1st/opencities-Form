import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync, gzipSync } from "node:zlib";
import * as THREE from "three";
import { packNear } from "../src/builder/detail.mjs";
import { checkNear } from "../src/check.mjs";
import { bySkin, nearby, readNear } from "../src/engine/near.ts";

const file = (f) => readFileSync(new URL(`../../../places/gb/london/near/${f}`, import.meta.url));
const buffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

test("a detailed landmark unpacks to its real size", () => {
  const n = readNear(buffer(gunzipSync(file("elizabeth-tower.bin")))), box = new THREE.Box3();
  for (let i = 0; i < n.head.corners; i++) box.expandByPoint(new THREE.Vector3(...[0, 1, 2].map((j) => n.head.low[j] + n.place[i * 4 + j] * n.head.step)));
  assert.ok(Math.abs(box.max.y - 96) < 2, `${box.max.y} m tall`);
  assert.ok(n.index.every((v) => v < n.head.corners));
  assert.equal(String.fromCharCode(...n.image.slice(8, 12)), "WEBP");
});
test("the parts of a landmark hold each triangle once, and those with holes come last", () => {
  const { index, place } = readNear(buffer(gunzipSync(file("elizabeth-tower.bin")))), parts = bySkin(index, place), kindAt = (i) => place[parts.index[i + 2] * 4 + 3] & 15;
  const triangles = (list) => Array.from({ length: list.length / 3 }, (_, i) => list.subarray(i * 3, i * 3 + 3).join()).sort();
  assert.deepEqual(triangles(parts.index), triangles(index));
  assert.equal(parts.groups.reduce((end, { start, count }) => { assert.equal(start, end); assert.ok(count > 0); return end + count; }, 0), index.length, "nothing between them, and no empty one");
  for (const { start, count, skin } of parts.groups) for (let i = start; i < start + count; i += 3) assert.equal(kindAt(i) === 10 || kindAt(i) === 11, skin === "CUTOUTS");
  assert.ok(parts.groups.slice(0, -1).every(({ skin }) => skin !== "CUTOUTS"));
});
test("a file that is cut short is refused", () => {
  const b = gunzipSync(file("elizabeth-tower-small.bin")).subarray(0, 90_000);
  assert.throws(() => readNear(buffer(b)), /cut short/);
  assert.match(checkNear(["a"], ["a.bin", "a-small.bin"], () => gzipSync(b)).join(), /cut short/);
});
test("each detailed landmark needs a full file and a small one, and nothing else", () => {
  assert.match(checkNear(["a"], ["a.bin", "b.bin"], () => file("tower-bridge.bin")).join(), /b\.bin belongs to no model.*a-small\.bin is missing/);
});

test("buildings that open one after the other get new shadows once, and again when they close", async () => {
  const seen = [], camera = new THREE.PerspectiveCamera(), at = (x) => new THREE.Box3(new THREE.Vector3(x, 0, 0), new THREE.Vector3(x + 10, 10, 10));
  const spots = [20, 60, 90].map((x, index) => ({ index, name: String(index), at: new THREE.Vector3(x, 0, 0), box: at(x), sections: { get: async () => [], triangles: 500, known: 0 } }));
  const host = { small: true, skin: { defines: {}, uniforms: { uSun: { value: new THREE.Vector3(0, 1, 0) } } }, swap() {}, sections: (i) => { seen.push(`open ${i}`); return () => seen.push(`close ${i}`); }, shade: () => seen.push("shadows") };
  let woken = 0;
  const near = nearby(spots, "", host, () => woken++), look = async (x) => { camera.position.set(x, 0, 0); for (let i = 0; i < 6; i++) { near.step(null, camera); await new Promise((done) => setTimeout(done)); } };
  await look(0);
  assert.deepEqual(seen, ["open 0", "open 1", "open 2", "shadows"]);
  // Each one asks for another picture, so the next can open while nothing moves.
  assert.equal(woken, 3);
  await look(5000);
  assert.deepEqual(seen.slice(4), ["close 0", "close 1", "close 2", "shadows"]);
  near.dispose();
});

/** A phone among buildings of 80,000 triangles, so only one of them has room for its detail. Each is [number, east, south, how wide, how tall]. */
function phone(t, buildings) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let woken = 0;
  const camera = new THREE.PerspectiveCamera(55, 1.5, 0.3, 2000), open = new Set(), loads = [], size = (w, h) => new THREE.Vector3(w, h, 10);
  const spots = buildings.map(([index, x, z, w, h]) => { const at = new THREE.Vector3(x, 0, z); return { index, name: String(index), at, box: new THREE.Box3().setFromCenterAndSize(at, size(w, h)), sections: { get: async () => { loads.push(index); return []; }, triangles: 80_000, known: 0 } }; });
  const near = nearby(spots, "", { small: true, skin: { defines: {}, uniforms: { uSun: { value: new THREE.Vector3(0, 1, 0) } } }, swap() {}, sections: (i) => { open.add(i); return () => open.delete(i); }, shade() {} }, () => woken++);
  t.after(() => near.dispose());
  /** Draws a picture so many milliseconds later, facing so many degrees to the left of north. */
  const look = async (degrees, ms) => { camera.rotation.y = (degrees * Math.PI) / 180; t.mock.timers.tick(ms); near.step(null, camera); await new Promise((done) => setImmediate(done)); };
  return { spots, camera, open, loads, look, woken: () => woken };
}
const ahead = [1, 0, -200, 60, 40], behind = [2, 0, 140, 60, 40];
test("what people look at gets room before something closer behind them", async (t) => {
  const { open, look } = phone(t, [behind, ahead]);
  await look(0, 0);
  assert.deepEqual([...open], [1]);
});
test("a house beside someone stays open when they turn around", async (t) => {
  const { loads, look } = phone(t, [[3, 0, -20, 20, 10], behind]);
  for (const degrees of [0, 180, 180, 0, 0]) await look(degrees, 1000);
  assert.deepEqual(loads, [3]);
});
test("nothing makes room while people turn quickly, and a map that stands still afterwards is drawn again", async (t) => {
  const { loads, look, woken, open } = phone(t, [ahead, [2, 0, 200, 60, 40]]);
  await look(0, 0);
  for (let i = 1; i <= 78; i++) await look(i * 30, 100);
  assert.deepEqual(loads, [1]);
  const before = woken();
  await look(78 * 30, 350);
  assert.deepEqual([...open], [2]);
  assert.ok(woken() > before);
});
test("a small house beside someone who turns quickly doesn't wait for a large one that has no room yet", async (t) => {
  const { spots, loads, look } = phone(t, [ahead, [2, 0, 200, 60, 40], [3, 0, 260, 60, 40]]);
  spots[2].sections.triangles = 20_000;
  await look(0, 0);
  for (let i = 0; i < 4; i++) await look(180 + (i % 2) * 10, 100);
  assert.deepEqual(loads, [1, 3]);
});
test("what was on its way opens, even if someone has turned away when it arrives", async (t) => {
  const { spots, open, loads, look } = phone(t, [ahead, [2, 0, 200, 60, 40]]);
  let arrive;
  spots[1].sections.get = () => { loads.push(2); return new Promise((done) => { arrive = done; }); };
  await look(0, 0);
  await look(180, 100);
  await look(180, 350);
  assert.deepEqual([...open], []);
  await look(0, 100);
  arrive([]);
  await look(0, 100);
  assert.deepEqual([...open], [2]);
  for (const ms of [100, 350, 350]) await look(180, ms);
  assert.deepEqual(loads, [1, 2]);
});
test("a file that turns out to need more room closes nothing while people turn", async (t) => {
  const { spots, open, look, woken } = phone(t, [ahead]), at = new THREE.Vector3(0, 0, -50);
  spots[0].sections.triangles = 90_000;
  await look(0, 0);
  t.mock.method(globalThis, "fetch", async () => new Response(file("county-hall-small.bin")));
  spots.push({ index: 2, name: "county-hall", at, box: new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3(60, 40, 10)) });
  await look(0, 350);
  const before = woken();
  await look(20, 100);
  while (woken() === before) await new Promise((done) => setImmediate(done));
  assert.deepEqual([...open], [1]);
});
test("someone who turns slowly sees detail without having to stop", async (t) => {
  const { open, look } = phone(t, [ahead, [2, 0, 200, 60, 40]]);
  for (let i = 0; i <= 180; i++) await look(i, 100);
  assert.deepEqual([...open], [2]);
});
test("turning the phone gives room to what comes into the picture, even if nothing moves", async (t) => {
  // One stands 35 degrees to the right, out of an upright picture and inside a wide one, and the other is behind.
  const { camera, open, look } = phone(t, [[1, 138, -197, 20, 60], [2, 0, 280, 60, 40]]), hold = (aspect) => { camera.aspect = aspect; camera.updateProjectionMatrix(); };
  hold(0.5);
  await look(0, 0);
  await look(0, 1000);
  assert.deepEqual([...open], [2]);
  hold(2);
  for (let i = 0; i < 3; i++) await look(0, 1000);
  assert.deepEqual([...open], [1]);
});
test("a building that comes and goes at the edge of the picture doesn't keep trading places with another", async (t) => {
  // One stands 30 degrees to the right, and the other 20 degrees to the left, at all kinds of distances.
  const { loads, look, spots } = phone(t, [[1, 50, -87, 60, 40], [2, 0, 0, 60, 40]]), size = new THREE.Vector3(60, 40, 10);
  for (let far = 100; far <= 500; far += 20) {
    spots[1].box.setFromCenterAndSize(new THREE.Vector3(far * -0.34, 0, far * -0.94), size);
    loads.length = 0;
    for (let i = 0; i < 24; i++) await look(i % 4 < 2 ? 0 : 40, 1000);
    assert.ok(loads.length <= 1, `${far} m: ${loads}`);
  }
});

test("a window with a room behind it needs no picture and keeps the number of its room, on phones too", async () => {
  // A wall of 4 by 3 meters, and a pane 1 cm in front of it that shows room 2.
  const s = { position: [], normal: [], uv: [], color: [], kind: [], picture: [], flat: [], under: [] };
  const quad = (w, h, z, kind, picture) => { for (const three of [[[0, 0], [w, 0], [w, h]], [[0, 0], [w, h], [0, h]]]) { for (const [x, y] of three) { s.position.push(x, y, z); s.normal.push(0, 0, 1); s.uv.push(x, 3 - y); s.color.push(0x336600); } s.kind.push(kind); s.picture.push(picture); s.flat.push(0x39454c); s.under.push(8); } };
  quad(4, 3, 0, 1, 0); quad(1.2, 1.5, 0.01, 15, 2);
  const { full, small } = await packNear(s, { sheet: null, spots: [] });
  for (const file of [full, small]) {
    const { place, picture } = readNear(buffer(gunzipSync(file))), kinds = Array.from({ length: place.length / 4 }, (_, i) => place[i * 4 + 3]);
    assert.deepEqual([...new Set(kinds.map((k) => `${k & 15}/${k >> 4}`))].sort(), ["1/0", "15/2"]);
    assert.ok(picture.some((v) => v > 0), "the pane says where in the room it is");
  }
});
