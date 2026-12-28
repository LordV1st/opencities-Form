import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { checkBore } from "../src/check.mjs";
import { filesOf, kindOf, layerAt, rideAt, SCANS, valueAt } from "../src/engine/inside/bore.ts";
import { CABIN, cabinShape, HALF, leafShape, liningShape, RIM, rimShape, ROUND, towerShape, wheelShape } from "../src/engine/shaft-shapes.ts";

const about = { center: [51, 8], reach: 1000 };
/** Young strata that lie nearly flat over old ones that lean, with a stretch where no rock came up. */
const bore = { at: [51.001, 8.001], year: 1938, deep: 60, heat: [[0, 10], [100, 14]], gap: 30, toward: 338, dips: [[0, 0], [30, 6], [30, 30], [60, 30]], layers: [[2, "soil", "#a07b4c", "Sand"], [30, "marl", "#97958b", "Mergelstein"], [40, "shale", "#6d6e6b", "Schieferton, gebändert", 1], [50, "lost", "#6d6e6b", "Kernverlust"], [60, "massive", "#bbb8ab", "Quarzit"]], finds: [{ at: 1.5, items: [{ model: "flint", wide: 0.8 }] }, { at: 31, items: [], facing: 248 }, { at: 35, items: [{ model: "fern", wide: 0.6, x: -0.4 }, { model: "bark", wide: 0.7, turn: [0, 90, 0], x: 0.4 }] }] };
const spots = (g) => { const { array } = g.getAttribute("position"); return Array.from({ length: array.length / 3 }, (_, i) => array.slice(i * 3, i * 3 + 3)); };

test("the record of a borehole is checked line by line", () => {
  const files = filesOf(bore), wrong = (change, names = files) => checkBore({ ...bore, ...change }, about, names).join("; ");
  assert.equal(wrong({}), "");
  assert.match(wrong({ at: [51.0089, 8] }), /off the map/);
  assert.match(wrong({ layers: [...bore.layers.slice(0, 4), [59, "massive", "#bbb8ab", "Quarzit"]] }), /last layer must end/);
  assert.match(wrong({ layers: [[2, "sand", "#a07b4c", "Sand"], ...bore.layers.slice(1)] }), /layer 1 needs/);
  assert.match(wrong({ gap: 31 }), /"gap" must be/);
  assert.match(wrong({ heat: [[0, 10], [50, 14]] }), /"heat" needs/);
  assert.match(wrong({ dips: [[0, 0], [60, 30]] }), /"dips" needs/);
  assert.match(wrong({ toward: undefined }), /"toward" needs/);
  for (const finds of [undefined, [[35, "fern"]], [{ at: 61, items: [] }], [{ at: 35, items: [] }, { at: 2, items: [] }], [{ at: 2, items: [{ model: "../fern", wide: 1 }] }], [{ at: 2, items: [{ model: "fern" }] }]]) assert.match(wrong({ finds }), /"finds" needs/);
  assert.match(wrong({ deep: undefined }), /needs where/);
  assert.match(wrong({}, files.slice(1)), /1 files are missing in shaft\/, such as kit\.glb/);
  assert.match(wrong({}, [...files, "find-shark.glb"]), /nothing uses, such as find-shark\.glb/);
});

test("between two depths a value follows a straight line, and below the last layer nothing else begins", () => {
  assert.deepEqual([0, 50, 100, 200].map((d) => valueAt(bore.heat, d)), [10, 12, 14, 14]);
  assert.deepEqual([0, 2, 29.9, 30, 60, 99].map((d) => layerAt(bore, d)), [0, 1, 1, 2, 4, 4]);
  assert.ok(kindOf("lost") in SCANS && kindOf("marl") === "marl");
});

test("what stands over the hole is light enough for a phone, and the cabin fits through it", () => {
  const parts = [rimShape(-2), liningShape(), towerShape(-2), wheelShape(), leafShape(), cabinShape()];
  assert.ok(parts.every((g) => spots(g).flatMap((p) => [...p]).every(Number.isFinite)));
  assert.ok(parts.reduce((n, g) => n + (g.index?.count ?? g.getAttribute("position").count) / 3, 0) < 45_000);
  assert.ok(spots(cabinShape()).every(([x, , z]) => Math.hypot(x, z) < ROUND) && CABIN.wide < ROUND && ROUND < HALF);
  // Nothing of the slab hangs into the opening, or a view from the cabin would go through it.
  assert.ok(spots(rimShape(-2)).every(([x, y, z]) => Math.hypot(x, z) > ROUND - 0.05 || x > CABIN.wide && Math.abs(z) < 0.75 || y > RIM + 3), "something reaches into the opening");
  // The wall of the shaft faces the people in it.
  const wall = liningShape(), at = wall.getAttribute("position"), way = wall.getAttribute("normal");
  assert.ok(at.getX(0) * way.getX(0) + at.getZ(0) * way.getZ(0) < 0);
});

test("a cabin knows what stands in front of it, and what else is in sight", () => {
  const items = [{ model: "a", wide: 1 }], record = { layers: [[100, "marl", "#aaaaaa", "Rock"]], heat: [[0, 10], [100, 14]], finds: [{ at: 50, items }] };
  assert.deepEqual(rideAt(record, 50, true), { depth: 50, riding: true, layer: 0, degrees: 12, finds: items, seen: items });
  assert.deepEqual([52, 70].map((d) => { const { finds, seen } = rideAt(record, d, false); return [finds.length, seen.length]; }), [[0, 1], [0, 0]]);
});

const folder = new URL("../../../places/de/oelde/", import.meta.url);
test("in Oelde the ground opens to the record of 1938", { skip: !existsSync(new URL("bore.json", folder)) }, () => {
  const read = (name) => JSON.parse(readFileSync(new URL(name, folder), "utf8")), oelde = read("bore.json"), { center, reach, sources } = read("place.json");
  assert.deepEqual(checkBore(oelde, { center, reach }, readdirSync(new URL("shaft/", folder))), []);
  assert.equal(oelde.layers.length, 70);
  assert.ok(Object.keys(SCANS).every((kind) => oelde.layers.some(([, k]) => k === kind)), "a scan that no layer uses would only cost time");
  assert.ok(["Bohrungen NRW", "ISGK50", "Geothermie", "Poly Haven", "Sketchfab"].every((name) => sources.some((s) => s.name.includes(name))));
});
