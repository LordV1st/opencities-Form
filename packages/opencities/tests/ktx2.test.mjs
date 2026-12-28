import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import * as THREE from "three";
import { halved, packedLandmarks, rough } from "../src/builder/ktx2.mjs";
import { checkNear } from "../src/check.mjs";
import { isKtx2, ktx2 } from "../src/engine/ktx2.ts";
import { nearby, readNear } from "../src/engine/near.ts";
import { picture } from "../src/engine/pictures.ts";
import * as broadleaf from "../src/engine/trees/broadleaf-astc.ts";
import * as broadleafSmall from "../src/engine/trees/broadleaf-small.ts";
import * as conifers from "../src/engine/trees/conifers-astc.ts";
import * as conifersSmall from "../src/engine/trees/conifers-small.ts";
import * as woods from "../src/engine/trees/woods-astc.ts";
import * as woodsSmall from "../src/engine/trees/woods-small.ts";

const near = fileURLToPath(new URL("../../../places/de/oelde/near", import.meta.url)), sign = "bewegungspark-oelde-streetball";
const buffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
/** A packed picture is whole when every size of it has all of its blocks, down to a single pixel. */
const whole = (t, side) => {
  const { width, height } = t.image;
  assert.equal(t.mipmaps.length, Math.floor(Math.log2(Math.max(width, height))) + 1);
  t.mipmaps.forEach((m, i) => assert.equal(m.data.length, Math.ceil(Math.max(1, width >> i) / side) * Math.ceil(Math.max(1, height >> i) / side) * 16, `size ${i}`));
};

test("each pixel of a smaller copy is the average of those it covers, also when a side is odd", () => {
  const gray = (width, height, values) => ({ width, height, pixels: Uint8Array.from(values.flatMap((v) => [v, v, v, 255])) });
  assert.deepEqual(halved(gray(2, 2, [10, 20, 30, 40])), gray(1, 1, [25]));
  assert.deepEqual(halved(gray(3, 1, [0, 30, 60])), gray(1, 1, [30]));
  assert.deepEqual(halved(gray(4, 1, [0, 10, 100, 200])), gray(2, 1, [5, 150]));
});

test("where a cutout is empty, each block keeps one rough color, and every other block stays as it is", () => {
  const spot = (v, a) => [v, v, v, a], picture = (...spots) => ({ width: 5, height: 1, pixels: Uint8Array.from(spots.flat()) });
  assert.deepEqual(rough(picture(spot(97, 0), spot(101, 0), spot(33, 0), spot(35, 9), spot(254, 0)), 2), picture(spot(96, 0), spot(96, 0), spot(33, 0), spot(35, 9), spot(255, 0)));
});

test("a packed picture comes with all its smaller copies, and in blocks", async () => {
  const file = readFileSync(join(near, `${sign}-small.ktx2`)), t = await ktx2(file);
  assert.ok(isKtx2(file));
  assert.equal(t.format, THREE.RGBA_ASTC_6x6_Format);
  whole(t, 6);
});

test("a picture that is packed in another way is refused, and so is one that is cut short", async () => {
  const file = readFileSync(join(near, `${sign}-small.ktx2`)), other = Buffer.from(file);
  other.writeUInt32LE(37, 12);
  await assert.rejects(ktx2(other), /packed in another way/);
  await assert.rejects(ktx2(file.subarray(0, file.length - 40)));
});

for (const [family, packed, small] of [["broadleaf", broadleaf, broadleafSmall], ["conifers", conifers, conifersSmall], ["woods", woods, woodsSmall]]) test(`${family}: the packed trees are as large as the others, and not much more to download`, async () => {
  assert.equal(packed.SIDE, small.SIDE);
  const [color, light] = await Promise.all([picture(packed.COLOR), picture(packed.LIGHT)]);
  assert.equal(color.format, THREE.RGBA_ASTC_6x6_Format);
  assert.equal(light.format, THREE.RGBA_ASTC_8x8_Format);
  whole(color, 6); whole(light, 8);
  // As in the small sheet, a picture for light is half as fine.
  assert.deepEqual([light.image.width * 2, light.image.height * 2], [color.image.width, color.image.height]);
  assert.ok((packed.COLOR.length + packed.LIGHT.length) * 0.75 < 2.6 * 1024 * 1024);
  // A leaf up close reaches past the picture that it takes its color from. Such a block starts with the same nine bits, and its color is in the last eight bytes.
  let empty = 0, black = 0;
  for (const { data } of color.mipmaps.slice(0, 3)) for (let at = 0; at < data.length; at += 16) if (data[at] === 0xfc && data[at + 1] & 1 && !data[at + 15]) { empty++; black += !data[at + 9] && !data[at + 11] && !data[at + 13]; }
  assert.ok(empty > 5000 && !black, `${black} of ${empty} empty blocks are black`);
});

test("a phone gets the landmark with its packed picture, and one that changed since keeps its ordinary picture", () => {
  const folder = mkdtempSync(join(tmpdir(), "pack-"));
  try {
    mkdirSync(join(folder, "near"));
    const names = readdirSync(near).filter((f) => f.endsWith(".ktx2")).slice(0, 2).map((f) => f.slice(0, -11)), [fresh, stale] = names;
    for (const n of names) for (const end of ["small.bin", "small.ktx2"]) copyFileSync(join(near, `${n}-${end}`), join(folder, "near", `${n}-${end}`));
    // The second landmark's packed file is empty, cut off, or shows what it looked like before someone changed it.
    const file = readFileSync(join(near, `${fresh}-small.ktx2`));
    for (const damaged of [file.subarray(0, 0), file.subarray(0, 3000), file]) {
      writeFileSync(join(folder, "near", `${stale}-small.ktx2`), damaged);
      const { files, old } = packedLandmarks(folder);
      assert.deepEqual([files.map(([n]) => n), old], [[fresh], [stale]]);
    }
    const { files } = packedLandmarks(folder);
    const packed = readNear(buffer(gunzipSync(files[0][1]))), usual = readNear(buffer(gunzipSync(readFileSync(join(near, `${fresh}-small.bin`)))));
    assert.ok(isKtx2(packed.image));
    for (const k of ["index", "place", "normal", "color", "picture"]) assert.deepEqual(packed[k], usual[k], k);
  } finally { rmSync(folder, { recursive: true, force: true }); }
});

test("a landmark whose packed picture doesn't arrive opens with the ordinary one", async () => {
  const camera = new THREE.PerspectiveCamera(), spots = [{ index: 0, name: "a", at: new THREE.Vector3(20, 0, 0), box: new THREE.Box3(new THREE.Vector3(20, 0, 0), new THREE.Vector3(30, 10, 10)) }];
  const host = { small: true, skin: { defines: {}, uniforms: { uSun: { value: new THREE.Vector3(0, 1, 0) } } }, swap() {}, shade() {} }, asked = [], before = globalThis.fetch;
  globalThis.fetch = async (url) => { asked.push(url); return new Response(null, { status: 404 }); };
  const show = nearby(spots, "near", host, () => {}, new Set(["a"]));
  try { for (let i = 0; i < 6; i++) { show.step(null, camera); await new Promise((done) => setTimeout(done)); } } finally { globalThis.fetch = before; show.dispose(); }
  assert.deepEqual(asked, ["near/a-astc.bin", "near/a-small.bin"]);
});

test("a packed picture has to belong to a landmark", () => {
  const read = (f) => readFileSync(join(near, `${sign}${f.slice(1)}`));
  assert.deepEqual(checkNear(["a"], ["a.bin", "a-small.bin", "a-small.ktx2"], read), []);
  assert.deepEqual(checkNear(["a"], ["a.bin", "a-small.bin", "b-small.ktx2"], read), ['b-small.ktx2 belongs to no model with "near": true']);
});
