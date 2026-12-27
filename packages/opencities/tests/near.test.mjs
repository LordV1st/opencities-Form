import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync, gzipSync } from "node:zlib";
import * as THREE from "three";
import { checkNear } from "../src/check.mjs";
import { nearby, readNear } from "../src/engine/near.ts";

const file = (f) => readFileSync(new URL(`../../../places/gb/london/near/${f}`, import.meta.url));
const buffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

test("a detailed landmark unpacks to its real size", () => {
  const n = readNear(buffer(gunzipSync(file("elizabeth-tower.bin")))), box = new THREE.Box3();
  for (let i = 0; i < n.head.corners; i++) box.expandByPoint(new THREE.Vector3(...[0, 1, 2].map((j) => n.head.low[j] + n.place[i * 4 + j] * n.head.step)));
  assert.ok(Math.abs(box.max.y - 96) < 2, `${box.max.y} m tall`);
  assert.ok(n.index.every((v) => v < n.head.corners));
  assert.equal(String.fromCharCode(...n.image.slice(8, 12)), "WEBP");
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
