import assert from "node:assert/strict";
import { after, test } from "node:test";
import { Worker } from "node:worker_threads";
import { ColorManagement, Vector3 } from "three";
import { reliefFrom } from "../src/builder/relief.mjs";
import { paced, packed as writtenWater } from "../src/builder/water.mjs";
import { buildCity } from "../src/engine/build.ts";
import { helperOf } from "../src/engine/helper.ts";
import { groundOf } from "../src/engine/hills.ts";
import { pack, packRows, unpack } from "../src/engine/pack.ts";
import { PARTS, reliefNow } from "../src/engine/relief.ts";
import { STYLES } from "../src/engine/styles.ts";
import { mirroredTrees } from "../src/engine/water-pieces.ts";
import { dug, mended, readWater } from "../src/engine/water-shapes.ts";

globalThis.matchMedia = () => ({ matches: false });
globalThis.innerWidth = 1200;
// As the viewer sets it before it builds anything.
ColorManagement.enabled = false;

// 41 by 41 corners, 16 m apart, 20 m up. A winding dam crosses the land, and north of it lies a pond with an island and a stream.
const across = 41, half = 320, wide = (across - 1) * PARTS + 1, step = (2 * half) / (wide - 1), hills = { half, across, low: 0, steps: [200, ...Array(across ** 2 - 1).fill(0)] };
const land = (x, z) => 20 + 4 * Math.max(0, Math.min(1, 3 - Math.abs(z - 160 - 40 * Math.sin(x / 70)) / 6));
const { file: relief } = reliefFrom(Float32Array.from({ length: wide ** 2 }, (_, k) => land((k % wide) * step - half, Math.floor(k / wide) * step - half)), hills, Float32Array.from({ length: across ** 2 }, () => 0.14));
const square = (y, r) => paced([[-r, y - r], [r, y - r], [r, y + r], [-r, y + r]], 4, true);
const water = writtenWater({
  streams: [{ name: "Test Brook", kind: 1, ends: [1, 0], cut: Array.from({ length: 51 }, (_, i) => ({ at: [-100 + i * 4, 3], n: [0, 1], level: 18.5 - i * 0.01, wl: 1, wr: 1, tl: 4, tr: 4, hl: 20, hr: 20 })) }],
  lakes: [{ id: "w1", name: "Test Pond", level: 19, size: 6400, high: square(200, 42).map(() => 20), ring: square(200, 40), top: square(200, 42), inner: [square(200, 12)] }],
  bridges: [{ at: [20, 3], turn: Math.PI / 2, half: 2, long: [6, 6], path: true }],
}, hills);
const map = () => ({ reach: 300, buildings: [], stadiums: [], roads: [[8, -500, 60, 500, 60]], green: [[-400, -400, 0, -400, 0, 0]], water: [], land: [], piers: [], islands: [], decks: [[10, 60, 100, 40, 200, 100, 40]], posts: [[100, 100, 40, 0, 10]], hills });
const ring = (x, y, side) => [x, y, x + side, y, x + side, y + side, x, y + side], colors = ["#804030", "#735b48"];
const rows = () => ({
  b: [[4, "w1", 42, ...ring(0, 40, 100)], [5, 0, 12, ...ring(150, 40, 30)]],
  p: [[30, 0, 0, 0, 0, 0, colors[0], "", 50, "w2", ...ring(160, -80, 40)], [12, 0, 0, 0, 0, 0, colors[1], "", 7, "w4", ...ring(-160, -90, 30)]],
  t: [[28, 0, 1, 6, 0, 0, "", colors[1], 100_012, "w3", ...ring(220, 40, 20)]],
  m: [[0, { at: [-60, -60], corners: [-50, 0, -50, 100, 0, 0, 0, 0, 100, -100, 0, 0, 50, 200, -50], faces: [[colors[0], "stone", 0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]], ground: 20 }]],
  x: [[7, 40, 60]], k: { w1: 1 }, s: 1,
});
const small = () => ({ b: [], p: [[33, 30, 0, 0, 0, 0, colors[1], "", 50, "w2", ...ring(170, -70, 10)]], t: [] });
const trees = Int16Array.from([0, 2 * 155, 120, 0, -900, 120]), spot = { key: "13_1_1", box: [-200, -100, 300, 160], high: 28, d: [0], o: [0] };

/** The helper itself in a thread of its own. Node's workers only differ from a browser's in how they listen. */
const running = new Set();
after(() => Promise.all(Array.from(running, (w) => w.terminate())));
const inThread = () => {
  const code = `const { parentPort: page } = require("node:worker_threads"); globalThis.self = { postMessage: (m, moved) => page.postMessage(m, moved) }; import(${JSON.stringify(new URL("../src/engine/workshop.ts", import.meta.url).href)}).then(() => page.on("message", (data) => self.onmessage({ data })));`;
  const thread = new Worker(code, { eval: true }), own = { postMessage: (m) => thread.postMessage(m), terminate: () => thread.terminate() };
  thread.on("message", (data) => own.onmessage({ data })).on("error", (e) => own.onerror(e));
  running.add(thread);
  return own;
};
const ground = (helper, { hills, heights, decks }) => helper.start({ hills, heights, relief, water, decks, small: false, glass: STYLES.city.glass });
const plain = (g) => ({ corners: Object.fromEntries(Object.entries(g.attributes).map(([name, a]) => [name, [a.constructor.name.startsWith("Instanced"), a.itemSize, a.normalized, a.array]])), index: g.index?.array, groups: g.groups, box: g.boundingBox, ball: g.boundingSphere });
/** Builds the city, lets everything near its middle grow, and lists all of its shapes. */
async function shapesOf(beside, data = map(), made = () => undefined, real) {
  let glazed = !real;
  const city = await buildCity(data, STYLES.city, { base: "", photos: null, relief, water: { file: water, code: await import("../src/engine/water.ts") }, beside, windows: async () => JSON.stringify(real), wake: () => { glazed = true; } }, async () => {}), own = { ...rows(), w: real && true, made: made("square", rows()) }, more = { ...small(), made: made("small", small()) }, eye = new Vector3(0, 60, 0);
  for (const step of [...city.square(spot, own, false), ...city.small(own, more, false)]) await step();
  city.scale.value = 1000;
  for (let i = 0; i < 3000 && (!i || !glazed || city.growing()); i++) { city.follow(eye, eye, 80); await new Promise((r) => setTimeout(r)); }
  assert.ok(glazed && !city.growing());
  const out = [], heights = [[0, 0], [0, -200], [20, -3], [40, 160]].map(([x, z]) => city.surface(x, z));
  city.scene.traverse((o) => { if (o.geometry) out.push({ order: o.renderOrder, seen: o.visible, ...plain(o.geometry) }); });
  city.dispose();
  // Shapes from the helper may come in another order.
  const name = (s) => `${s.order} ${Object.entries(s.corners).map(([n, [, , , a]]) => `${n} ${a.length} ${a.slice(0, 12).join()}`)}`;
  return { heights, shapes: out.sort((a, b) => (name(a) < name(b) ? -1 : 1)) };
}

test("a city that the helper makes is the same as the page's own, to the last number", async () => {
  const helper = helperOf(undefined, inThread), data = unpack(JSON.parse(JSON.stringify(pack(map(), true))), true);
  assert.ok(data.heights && !data.hills.steps.length, "the helper gets the heights as they were written");
  let asked = 0;
  const beside = ground(helper, data), theirs = await shapesOf(beside, data, (job, own) => { asked++; return helper.ask(job, spot.key, JSON.stringify(packRows(own))); }), ours = await shapesOf(null);
  assert.equal(asked, 2);
  assert.ok(ours.shapes.length > 30, `${ours.shapes.length} shapes`);
  assert.deepEqual(theirs, ours);
  const bare = groundOf({ ...hills, relief: reliefNow(mended(hills, water), relief) }), all = readWater(water, bare), mirrored = await helper.ask("mirrored", trees);
  assert.equal(mirrored.length, 1, "one of the two trees stands on the shore");
  assert.deepEqual(mirrored, mirroredTrees(all.lakes, dug(bare, all), trees));
  helper.end();
});

test("the page makes what the helper can't, and the city is the same", async () => {
  const ours = await shapesOf(null);
  // It gives up right after the ground, in the middle of the first houses, and later.
  for (const most of [2, 3, 6, 12]) {
    let left = most;
    const helper = helperOf(undefined, () => { const own = inThread(), page = { postMessage: (m) => { if (left-- > 0) own.postMessage(m); else page.onerror(); }, terminate: own.terminate }; own.onmessage = (m) => page.onmessage(m); own.onerror = (e) => page.onerror(e); return page; });
    const theirs = await shapesOf(ground(helper, map()), map(), (job, own) => helper.ask(job, spot.key, JSON.stringify(own)));
    assert.ok(left < 0, `it was asked more than ${most} times`);
    assert.deepEqual(theirs, ours);
  }
});

test("real windows take the place of the guessed ones, whether the helper or the page makes them", async () => {
  // The south walls of a block and of a house with sections, with a window and a door in each.
  const wall = (x, y, side) => [x, y, x + side, y, 2, "", 20, 10, 12, 14, 0, 60, 0, 10, 21, 1], real = { w1: [wall(0, 40, 100)], w4: [wall(-160, -90, 30)] };
  const helper = helperOf(undefined, inThread), beside = ground(helper, map()), without = await shapesOf(null), ours = await shapesOf(null, map(), undefined, real), theirs = await shapesOf(beside, map(), undefined, real);
  helper.end();
  assert.deepEqual(theirs, ours);
  assert.notDeepEqual(ours, without);
  assert.equal(ours.shapes.length, without.shapes.length, "nothing stands twice");
});

test("answers that come after a job failed change nothing", async () => {
  const ours = await shapesOf(null);
  // The job with this number fails, and the ones after it still get done.
  for (const lost of [5, 6, 7, 8, 9, 12, 14]) {
    let failed = false;
    const helper = helperOf(undefined, () => { const own = inThread(), page = { postMessage: own.postMessage, terminate: own.terminate }; own.onmessage = ({ data: [id, value] }) => { failed ||= id === lost; page.onmessage({ data: [id, id === lost ? null : value] }); }; own.onerror = (e) => page.onerror(e); return page; });
    const theirs = await shapesOf(ground(helper, map()), map(), (job, own) => helper.ask(job, spot.key, JSON.stringify(own)));
    assert.ok(failed);
    assert.deepEqual(theirs, ours, `job ${lost}`);
    helper.end();
  }
});

test("a helper that never starts, breaks or falls silent holds nothing up", async (t) => {
  assert.equal(helperOf(undefined, () => { throw new Error("The page's rules forbid it."); }), null);
  assert.equal(helperOf(), null, "there are no workers here");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const open = () => { const page = { sent: [], ended: 0, postMessage: (m) => page.sent.push(m), terminate: () => page.ended++ }; return page; };
  const start = () => { const page = open(); return { page, helper: helperOf(undefined, () => page) }; };
  const late = start(), first = late.helper.ask("laid");
  t.mock.timers.tick(5000);
  assert.equal(await first, null);
  assert.deepEqual([late.page.ended, await late.helper.ask("laid"), late.page.sent.length], [1, null, 1], "from then on nobody asks it");
  const { page, helper } = start(), [one, two] = [helper.ask("water", 1), helper.ask("water", 2)];
  page.onmessage({ data: [0] });
  t.mock.timers.tick(11_000);
  page.onmessage({ data: [1, null] });
  assert.equal(await one, null, "a job that failed");
  t.mock.timers.tick(11_000);
  page.onmessage({ data: [2, [3]] });
  assert.deepEqual(await two, [3], "the others go on");
  t.mock.timers.tick(60_000);
  assert.equal(page.ended, 0, "without work it may be silent");
  const three = helper.ask("water", 3);
  t.mock.timers.tick(12_000);
  assert.deepEqual([await three, page.ended], [null, 1]);
  const life = new AbortController(), closed = open(), asked = helperOf(life.signal, () => closed).ask("laid");
  life.abort();
  assert.deepEqual([await asked, closed.ended, helperOf(life.signal, () => assert.fail("nobody needs it"))], [null, 1, null], "it goes with the map");
});
