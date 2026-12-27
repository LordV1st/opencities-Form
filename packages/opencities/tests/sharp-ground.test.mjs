import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { FINE_PIECE, finePieces, layOver, plantsOf, relight } from "../src/builder/sharp-ground.mjs";
import { GREEN, packTiles, SHARP_LEVELS, SHARP_TILE, tilesAround, unpackTiles } from "../src/engine/sharp-format.mjs";

const [fine, middle, wide] = SHARP_LEVELS;

test("the levels fit into each other, so one piece of ground is the same spot in all of them", () => {
  assert.equal(SHARP_LEVELS.length, 3);
  assert.ok(Math.abs(fine.size * fine.across * 4 - middle.size * middle.across) < 1e-9);
  // One tile of the wide level is one file of the middle one.
  assert.ok(Math.abs(wide.size - middle.size * middle.across) < 1e-9);
});

test("a file gives back the tiles that went in, also where one is missing", async () => {
  const file = packTiles([Buffer.from("north"), null, Buffer.from("south"), Buffer.from("!")]);
  const tiles = unpackTiles(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  assert.deepEqual(await Promise.all(tiles.map((t) => t.text())), ["north", "", "south", "!"]);
});

test("a file can hold a hundred tiles, for a host that allows only a few files", () => {
  const file = packTiles(Array.from({ length: 100 }, (_, i) => Buffer.from(String(i))));
  assert.equal(unpackTiles(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)).length, 100);
});

test("a file that was cut short is refused", () => {
  const file = packTiles([Buffer.from("north"), Buffer.from("south")]), part = (n) => file.buffer.slice(file.byteOffset, file.byteOffset + n);
  assert.throws(() => unpackTiles(part(file.length - 1)), /Incomplete/);
  assert.throws(() => unpackTiles(part(7)), /Incomplete/);
  assert.throws(() => unpackTiles(part(0)), /Incomplete/);
});

test("the window keeps the spot near its middle and doesn't flutter at an edge", () => {
  const step = fine.size * SHARP_TILE;
  for (const at of [-3000, -step / 2, 0, 12.3, 51.2, 777]) {
    const { x } = tilesAround({ x: at, z: 0 }, fine, 4);
    assert.ok(at - x * step >= 1.5 * step - 1e-6 && (x + 4) * step - at >= 1.5 * step - 1e-6, `${at} is too close to an edge`);
  }
  const before = tilesAround({ x: 0, z: 0 }, fine, 4);
  assert.deepEqual(tilesAround({ x: step * 0.6, z: -step * 0.6 }, fine, 4, before), before);
  assert.equal(tilesAround({ x: step * 0.7, z: 0 }, fine, 4, before).x, before.x + 1);
});

test("villages and the park between their houses get the finest photos, and a lone farm doesn't", () => {
  // Coordinates in a scene are half meters.
  const house = (x, y, i) => [`w${x}_${y}_${i}`, 8, (x + 0.5) * FINE_PIECE * 2, (y + 0.5) * FINE_PIECE * 2], buildings = [];
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) if (x !== 1 || y !== 1) for (let i = 0; i < 12; i++) buildings.push(house(x, y, i));
  for (let i = 0; i < 12; i++) buildings.push(house(10, 10, i));
  for (let i = 0; i < 3; i++) buildings.push(house(-9, 4, i));
  const on = finePieces({ buildings, parts: [] });
  assert.ok(on.has("0_0") && on.has("1_1"));
  assert.ok(!on.has("10_10") && !on.has("-9_4"));
  // A sight in the fields gets them too.
  assert.ok(finePieces({ buildings, parts: [] }, [[-8.5 * FINE_PIECE, 4.5 * FINE_PIECE]]).has("-9_4"));
});

test("shade gets lighter and loses its blue, and grass in the sun keeps its color", async () => {
  const tone = async (rgb) => { const photo = await sharp({ create: { width: 32, height: 32, channels: 3, background: { r: rgb[0], g: rgb[1], b: rgb[2] } } }).png().toBuffer(), { data } = await (await relight(photo, 1)).raw().toBuffer({ resolveWithObject: true }); return [...data.subarray(0, 3)]; };
  // Asphalt in the shade and grass in the sun, as measured in a photo of Oelde.
  const [r, , b] = await tone([55, 74, 96]), grass = await tone([77, 88, 79]);
  assert.ok(r > 85 && b / r < 1.25, `${r} ${b}`);
  assert.ok(grass.every((v, i) => Math.abs(v - [77, 88, 79][i]) < 12), grass.join());
});

test("a better picture of a square covers the photo, and the photo stays where it is clear", async () => {
  const folder = mkdtempSync(join(tmpdir(), "ground-")), file = join(folder, "m_0_0.png"), photo = () => sharp({ create: { width: 2, height: 1, channels: 3, background: "#204060" } }).png().toBuffer().then((b) => sharp(b));
  try {
    const colors = async (image) => { const { data, info } = await image.raw().toBuffer({ resolveWithObject: true }); assert.equal(info.channels, 3); return [...data]; };
    assert.deepEqual(await colors(layOver(await photo(), file)), [32, 64, 96, 32, 64, 96]);
    assert.deepEqual(await colors(layOver(await photo(), undefined)), [32, 64, 96, 32, 64, 96]);
    await sharp(Buffer.from([200, 100, 50, 255, 9, 9, 9, 0]), { raw: { width: 2, height: 1, channels: 4 } }).png().toFile(file);
    assert.deepEqual(await colors(layOver(await photo(), file)), [200, 100, 50, 32, 64, 96]);
  } finally { rmSync(folder, { recursive: true, force: true }); }
});

test("infrared tells a lawn from a street, also in the shade", async () => {
  assert.ok(Math.abs(GREEN.size * GREEN.side * GREEN.across - middle.size * SHARP_TILE * middle.across) < 1e-9 && GREEN.across === SHARP_LEVELS[GREEN.level].across, "its tiles cover what the middle level's do");
  // Infrared, red and green light of a lawn and of asphalt, each in the sun and in the shade, as measured in Oelde.
  const colors = [[176, 98, 118], [128, 134, 140], [62, 30, 44], [40, 44, 60]], strips = colors.map(([r, g, b], i) => ({ input: { create: { width: 512, height: 2048, channels: 3, background: { r, g, b } } }, left: i * 512, top: 0 }));
  const tiles = await plantsOf(await sharp({ create: { width: 2048, height: 2048, channels: 3, background: "#000" } }).composite(strips).png().toBuffer());
  assert.equal(tiles.length, GREEN.across ** 2);
  const middles = await Promise.all(tiles.slice(0, 4).map(async (t) => { const { data, info } = await sharp(t).extractChannel(0).raw().toBuffer({ resolveWithObject: true }); assert.equal(info.width, GREEN.side); return data[(info.height / 2) * info.width + info.width / 2]; }));
  assert.deepEqual(middles.map((v) => v > GREEN.lawn), [true, false, true, false]);
});
