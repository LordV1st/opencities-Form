import assert from "node:assert/strict";
import test from "node:test";
import { deflateRawSync } from "node:zlib";
import { BEECH, CONE, HARDWOOD, LARCH, OAK, PINE, plain, RED, SHAPES, SOFTWOOD, SPRUCE, USUAL } from "../src/engine/tree-shapes.mjs";
import { kindOf, PICTURED } from "../src/engine/trees.ts";
import { cutWoods, greenAt, needles, woodAt } from "../src/builder/woods.mjs";

/** A map like the state's: a TIFF of 6 by 5 squares of 10 m in strips of two rows, whose corner lies at 400000, 5750000. */
function mapFile(kinds, { bits = 8, packed = true } = {}) {
  const doubles = (...n) => { const b = Buffer.alloc(n.length * 8); n.forEach((v, i) => b.writeDoubleLE(v, i * 8)); return b; }, tif = Buffer.alloc(400);
  const at = 200, strips = [at, at + 12, at + 24], entries = [[256, 3, 1, 6], [257, 3, 1, 5], [258, 3, 1, bits], [259, 3, 1, 1], [273, 4, 3, 170], [278, 3, 1, 2], [33550, 12, 3, 240], [33922, 12, 6, 270]];
  tif.write("II*\0", "latin1"); tif.writeUInt32LE(8, 4); tif.writeUInt16LE(entries.length, 8);
  entries.forEach(([tag, kind, count, value], i) => { const p = 10 + i * 12; tif.writeUInt16LE(tag, p); tif.writeUInt16LE(kind, p + 2); tif.writeUInt32LE(count, p + 4); if (kind === 3) tif.writeUInt16LE(value, p + 8); else tif.writeUInt32LE(value, p + 8); });
  strips.forEach((s, i) => tif.writeUInt32LE(s, 170 + i * 4));
  Buffer.from(kinds).copy(tif, at); doubles(10, 10, 0).copy(tif, 240); doubles(0, 0, 0, 400000, 5750000, 0).copy(tif, 270);
  const name = "map.tif", data = packed ? deflateRawSync(tif) : tif, local = Buffer.alloc(30 + name.length), entry = Buffer.alloc(46 + name.length), end = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50); local.writeUInt16LE(name.length, 26); local.write(name, 30);
  entry.writeUInt32LE(0x02014b50); entry.writeUInt16LE(packed ? 8 : 0, 10); entry.writeUInt32LE(data.length, 20); entry.writeUInt32LE(tif.length, 24); entry.writeUInt16LE(name.length, 28); entry.write(name, 46);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(1, 10); end.writeUInt32LE(local.length + data.length, 16);
  return Buffer.concat([local, data, entry, end]);
}
const ROWS = Array.from({ length: 30 }, (_, i) => i);

test("a place is cut out of the state's map, with the right squares at the right spot", () => {
  for (const packed of [true, false]) {
    const cut = cutWoods(mapFile(ROWS, { packed }), [400012, 5749971, 400038, 5749989]);
    assert.deepEqual({ ...cut, kinds: [...cut.kinds] }, { west: 400010, north: 5749990, step: 10, across: 3, down: 2, kinds: [7, 8, 9, 13, 14, 15] });
  }
  // At the edge of the state, only what the map has is kept.
  const edge = cutWoods(mapFile(ROWS), [399900, 5749900, 400005, 5749965]);
  assert.deepEqual([edge.west, edge.north, edge.across, edge.down, ...edge.kinds], [400000, 5749970, 1, 2, 18, 24]);
  assert.throws(() => cutWoods(mapFile(ROWS), [500000, 5749900, 500100, 5750000]), /isn't on the state's map/);
  assert.throws(() => cutWoods(mapFile(ROWS, { bits: 16 }), [400012, 5749971, 400038, 5749989]), /can't read/);
  assert.throws(() => cutWoods(Buffer.alloc(50), [0, 0, 1, 1]), /isn't a ZIP/);
});

/** What the map says in the middle of a field of 5 by 5 squares, and how green the photo is there. */
const middle = (kinds, green = 0) => woodAt({ west: 0, north: 50, step: 10, across: 5, down: 5, kinds: Buffer.from(kinds) }).kind(25, 25, () => green), all = (n) => new Array(25).fill(n), one = (n, others = 0) => all(others).with(12, n);

test("trees with leaves take the kind of their square, and a square without a kind says nothing", () => {
  assert.deepEqual([2, 3, 4, 5].map((n) => middle(one(n))), [OAK, BEECH, HARDWOOD, SOFTWOOD]);
  assert.deepEqual([0, 1].map((n) => middle(all(2).with(12, n))), [null, null]);
  assert.equal(woodAt({ west: 0, north: 50, step: 10, across: 5, down: 5, kinds: Buffer.from(all(2)) }).kind(-5, 25, () => 0), null);
});

test("pines and spruces need green in the photo, and more of it where the map is less sure", () => {
  assert.equal(middle(all(9)), null, "a felled wood keeps its spruces");
  assert.equal(middle(all(9), 0.06), SPRUCE);
  assert.equal(middle(all(7), 0.06), PINE);
  assert.equal(middle(all(10), 0.06), SPRUCE);
  assert.equal(middle(one(9), 0.9), null, "a single square at the edge of a field counts");
  const some = all(2).fill(9, 8, 17);
  assert.equal(middle(some, 0.1), null);
  assert.equal(middle(some, 0.25), SPRUCE);
  // Larches are bare in winter, so several squares have to agree instead.
  assert.equal(middle(one(8)), null);
  assert.equal(middle(all(2).fill(8, 11, 16)), LARCH);
});

test("needles are dark and green, unlike meadows, shade, roofs and bare trees", () => {
  assert.ok(needles(40, 62, 58) && needles(52, 78, 72));
  for (const other of [[120, 150, 90], [40, 44, 55], [150, 90, 80], [120, 110, 100], [60, 85, 40]]) assert.ok(!needles(...other), other.join());
  // Four squares of 1.6 m in a row, the second fully green.
  const green = greenAt({ width: 10, west: 0, north: 0, list: [11, 16] });
  assert.equal(green(2.4, 2.4, 2.4), 1 / 9);
  assert.equal(green(7, 7, 2.4), 0);
});

test("every kind of tree in a wood has a picture, and a drawn shape that stands in for it", () => {
  for (let shape = OAK; shape < SHAPES.length; shape++) {
    assert.ok(PICTURED.woods.includes(shape), SHAPES[shape]);
    assert.ok(plain(shape) > USUAL && plain(shape) < OAK, SHAPES[shape]);
    for (const tall of [3, 20]) for (const variation of [0, 0.31, 0.77]) { const [family, kind] = kindOf(shape, tall, variation); assert.ok((family === 0 && kind < 4) || (family === 1 && kind < 7)); }
  }
  assert.equal(plain(SPRUCE), CONE);
  assert.equal(plain(CONE), CONE);
  assert.deepEqual(kindOf(OAK, 20, 0.5), [0, 0]);
  assert.deepEqual(kindOf(BEECH, 20, 0.5), [1, 0]);
  // A small tree looks young, but a small spruce still looks like a spruce.
  assert.deepEqual([kindOf(BEECH, 3, 0.5), kindOf(SPRUCE, 3, 0.5)], [[0, 3], [1, 5]]);
});

test("a tree with dark red leaves is red at every height, and only where broad leaves have pictures", () => {
  assert.ok(PICTURED.broadleaf.includes(RED) && !PICTURED.conifers.includes(RED));
  for (const tall of [3, 20]) assert.deepEqual(kindOf(RED, tall, 0.5), [0, 4]);
});
