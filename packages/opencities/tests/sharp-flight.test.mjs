import assert from "node:assert/strict";
import { test } from "node:test";
import { packTiles, SHARP_LEVELS, SHARP_TILE } from "../src/engine/sharp-format.mjs";
import { sharpGround } from "../src/engine/sharp-ground.ts";

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** A sharp ground over 12 km whose files are made up, and the names of the files it asks for. Nothing arrives while `net.down`. */
async function ground() {
  const asked = [], net = { down: false }, files = SHARP_LEVELS.flatMap(({ size, across }, k) => { const n = Math.ceil(6000 / (size * SHARP_TILE * across)), all = Array.from({ length: 2 * n }, (_, i) => i - n); return all.flatMap((x) => all.map((z) => `${k}_${x}_${z}`)); });
  globalThis.createImageBitmap = async () => ({ width: SHARP_TILE, height: SHARP_TILE, close() {} });
  globalThis.fetch = async (url) => {
    const [folder, name] = String(url).split("/").slice(-2), old = folder !== "m";
    // Old photos have no finest level.
    if (name === "index.json") return Response.json({ files: files.filter((n) => !old || n[0] !== "0") });
    asked.push(`${old ? `${folder}/` : ""}${name.replace(".bin", "")}`);
    if (net.down) throw new TypeError("Failed to fetch");
    const file = packTiles(Array.from({ length: SHARP_LEVELS[Number(name[0])].across ** 2 }, () => Buffer.from("tile")));
    return new Response(file);
  };
  const sharp = sharpGround("places/x", { made: "m", levels: SHARP_LEVELS }, true);
  /** Tiles put on the ground, and places emptied. */
  const put = { tiles: 0, blank: 0 };
  await sharp.start({ capabilities: { getMaxAnisotropy: () => 1 }, copyTextureToTexture(from) { put[from.isDataTexture ? "blank" : "tiles"]++; }, initTexture() {} }, () => {});
  return { sharp, asked, net, put, look: (x) => sharp.follow({ x, z: 60 }, { x, z: 0 }, 60) };
}
const settled = async (sharp) => { for (let i = 0; i < 200 && sharp.status().waiting; i++) await pause(10); return sharp.status(); };

test("a flight doesn't load the finest photos of what it only passes over, and has them all where it lands", async () => {
  const { sharp, asked, look } = await ground();
  look(-4000);
  assert.deepEqual(await settled(sharp), { ready: [16, 16, 16], waiting: 0 });
  asked.length = 0;
  for (let i = 1; i <= 50; i++) { look(-4000 + i * 160); await pause(8); }
  const passed = asked.filter((n) => n[0] === "0").length;
  assert.equal(passed, 0, "nothing fine on the way");
  // A view that draws only when something changes doesn't ask again by itself.
  await pause(260);
  assert.deepEqual(await settled(sharp), { ready: [16, 16, 16], waiting: 0 });
  assert.ok(asked.some((n) => n[0] === "0"), "the finest photos of the goal");
  sharp.dispose();
});

test("photos that a dead connection held back come once it is alive again", async () => {
  const { sharp, asked, net, look } = await ground();
  net.down = true;
  look(-4000);
  await settled(sharp);
  assert.deepEqual(sharp.status(), { ready: [0, 0, 0], waiting: 0 });
  const tries = asked.length;
  await pause(200);
  assert.equal(asked.length, tries, "it doesn't ask all the time");
  net.down = false;
  sharp.retry();
  assert.deepEqual(await settled(sharp), { ready: [16, 16, 16], waiting: 0 });
  sharp.dispose();
});

test("an old photo takes the place of today's tiles, and today comes back whole", async () => {
  const { sharp, asked, put, look } = await ground();
  look(-4000);
  await settled(sharp);
  asked.length = put.tiles = 0;
  const old = await sharp.other("past/p/1962");
  assert.equal(put.blank, 0, "nothing changes before the picture is ready");
  old();
  assert.equal(put.blank, 48, "nothing of today stays on the ground");
  assert.deepEqual(await settled(sharp), { ready: [0, 16, 16], waiting: 0 });
  assert.ok(asked.length && asked.every((n) => n.startsWith("1962/")), asked.join());
  // What is still on its way for one year never lands on another.
  const later = await sharp.other("past/p/1980");
  look(3000);
  await pause(1);
  later();
  await settled(sharp);
  (await sharp.other(null))();
  assert.deepEqual(await settled(sharp), { ready: [16, 16, 16], waiting: 0 });
  sharp.dispose();
});
