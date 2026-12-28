import assert from "node:assert/strict";
import { test } from "node:test";
import { edgeOf, photoOf, PIXELS, sizeOf, tilesOf } from "../src/engine/photo.ts";

test("a photo keeps its shape and has as many pixels as asked for", () => {
  for (const [width, height] of [[390, 706], [1200, 750], [375, 211]]) {
    const size = sizeOf({ x: 0, y: 0, width, height });
    assert.ok(Math.abs((size.width * size.height) / PIXELS - 1) < 0.001);
    assert.ok(Math.abs(size.width / size.height - width / height) < 0.002);
  }
  assert.deepEqual(sizeOf({ x: 0, y: 0, width: 100, height: 100 }, 40_000), { scale: 2, width: 200, height: 200 });
});

test("the tiles of a photo meet without a gap and stay inside what is drawn", () => {
  for (const tile of [300, 640, 780, 1688, 2560]) for (const size of [1, 299, 640, 641, 2141, 3840, 3875]) {
    let next = 0;
    for (const { at, from, size: kept } of tilesOf(size, tile, edgeOf(4))) {
      assert.equal(at + from, next, `${size} in ${tile}`);
      assert.ok(kept > 0 && from >= 0 && from + kept <= tile);
      next += kept;
    }
    assert.equal(next, size);
  }
  // Between two tiles, a light may be cut off nowhere: each is drawn whole past what is kept.
  for (const scale of [2, 5.5, 10]) {
    const edge = edgeOf(scale), [first, second] = tilesOf(3840, 1200, edge);
    assert.ok(edge >= 130 && edge >= 24 * scale);
    assert.ok(first.from >= edge && 1200 - first.from - first.size >= edge && second.from >= edge);
  }
});

test("the camera sees the photo piece by piece, and then what it saw before", (t) => {
  const drawn = [], seen = [];
  globalThis.document = { createElement: () => ({ getContext: () => ({ drawImage: (...how) => drawn.push(how) }) }) };
  t.after(() => { delete globalThis.document; });
  const camera = { view: { enabled: true, fullWidth: 400, fullHeight: 300, offsetX: 0, offsetY: -30, width: 400, height: 300 }, setViewOffset(...how) { seen.push(how); }, clearViewOffset() { seen.push(null); } };
  const canvas = { width: 800, height: 600 }, renderer = { domElement: canvas, getContext: () => ({ isContextLost: () => false }) };
  const photo = photoOf(renderer, camera, { width: 400, height: 300 }, { x: 100, y: 50, width: 200, height: 200 }, 640_000);
  let painted = 0;
  photo.take(() => painted++);
  assert.equal(photo.scale, 4);
  assert.deepEqual([photo.sheet.width, photo.sheet.height], [800, 800]);
  assert.equal(painted, drawn.length);
  // The first tile begins where the part does: 100 pixels in, and 50 down from where the camera's own offset starts.
  const [full, high, left, top, wide, tall] = seen[0], [, x, y] = drawn[0];
  assert.deepEqual([full, high, wide, tall], [1600, 1200, 800, 600]);
  assert.deepEqual([left + x, top + y], [400, 80]);
  assert.deepEqual(seen.at(-1), [400, 300, 0, -30, 400, 300]);
  // Someone on foot has no offset, before or after.
  camera.view = null;
  photoOf(renderer, camera, { width: 400, height: 300 }, { x: 0, y: 0, width: 400, height: 300 }, 480_000).take(() => {});
  assert.equal(seen.at(-1), null);
});

test("a photo that the chip lost is an error, and the camera is as before", () => {
  globalThis.document = { createElement: () => ({ getContext: () => ({ drawImage() {} }) }) };
  const seen = [], camera = { view: null, setViewOffset() {}, clearViewOffset() { seen.push("clear"); } }, part = { x: 0, y: 0, width: 10, height: 10 };
  const lost = photoOf({ domElement: { width: 100, height: 100 }, getContext: () => ({ isContextLost: () => true }) }, camera, part, part, 100);
  assert.throws(() => lost.take(() => {}), /lost/);
  assert.equal(lost.sheet.width, 0, "the room for a photo that failed is free again");
  assert.throws(() => lost.take(() => { throw new Error("no"); }), /no/);
  assert.deepEqual(seen, ["clear", "clear"]);
  delete globalThis.document;
});
