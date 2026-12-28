import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { checkBore } from "../src/check.mjs";
import { ROCKS } from "../src/engine/rocks/kinds.mjs";
import { FIND_LOOKS, reliefOf } from "../src/engine/shaft-finds.ts";
import { cabinShape, DIGITS, FINDS, fittings, HALF, layerAt, leafShape, rimShape, rulerShape, towerShape, valueAt, wallShape, wheelShape } from "../src/engine/shaft-shapes.ts";

const about = { center: [51, 8], reach: 1000 };
/** Young strata that lie nearly flat over old ones that lean, with a stretch where no rock came up. */
const bore = { at: [51.001, 8.001], year: 1938, deep: 60, heat: [[0, 10], [100, 14]], gap: 30, dips: [[0, 0], [30, 6], [30, 30], [60, 30]], layers: [[2, "soil", "#a07b4c", "Sand"], [30, "marl", "#97958b", "Mergelstein"], [40, "shale", "#6d6e6b", "Schieferton, gebändert"], [50, "lost", "#6d6e6b", "Kernverlust"], [60, "massive", "#bbb8ab", "Quarzit"]], finds: [[1.5, "boulder"], [35, "plant"]] };
const spots = (g) => { const { array } = g.getAttribute("position"); return Array.from({ length: array.length / 3 }, (_, i) => array.slice(i * 3, i * 3 + 3)); };

test("the record of a borehole is checked line by line", () => {
  assert.deepEqual(checkBore(bore, about), []);
  const wrong = (change) => checkBore({ ...bore, ...change }, about).join("; ");
  assert.match(wrong({ at: [51.0088, 8] }), /off the map/);
  assert.match(wrong({ layers: [...bore.layers.slice(0, 4), [59, "massive", "#bbb8ab", "Quarzit"]] }), /last layer must end/);
  assert.match(wrong({ layers: [[2, "sand", "#a07b4c", "Sand"], ...bore.layers.slice(1)] }), /layer 1 needs/);
  assert.match(wrong({ gap: 31 }), /"gap" must be/);
  assert.match(wrong({ heat: [[0, 10], [50, 14]] }), /"heat" needs/);
  assert.match(wrong({ dips: [[0, 0], [60, 30]] }), /"dips" needs/);
  assert.match(wrong({ finds: [[35, "shark"]] }), /"finds" can only be/);
  assert.match(wrong({ deep: undefined }), /needs where/);
});

test("between two depths a value follows a straight line, and below the last layer nothing else begins", () => {
  assert.deepEqual([0, 50, 100, 200].map((d) => valueAt(bore.heat, d)), [10, 12, 14, 14]);
  assert.deepEqual([0, 2, 29.9, 30, 60, 99].map((d) => layerAt(bore, d)), [0, 1, 1, 2, 4, 4]);
});

test("the walls reach from the ground to the end, and old strata lean more than young ones", () => {
  const g = wallShape(bore), seam = g.getAttribute("aSeam").array, all = spots(g), heights = all.map(([, y]) => y);
  assert.ok(all.every((p) => p.every(Number.isFinite) && Math.max(Math.abs(p[0]), Math.abs(p[2])) <= HALF + 1e-6));
  assert.ok(Math.max(...heights) >= 0 && Math.min(...heights) <= -bore.deep);
  // How much the height of one seam changes from corner to corner.
  const lean = (depth) => { const ys = all.flatMap(([, y], i) => (Math.abs(seam[i * 3 + 1] - depth) < 1e-4 ? [y] : [])); return Math.max(...ys) - Math.min(...ys); };
  assert.ok(lean(40) > 3 * lean(30) && lean(30) > 0, `${lean(30)} and ${lean(40)}`);
  assert.ok(seam.some((v, i) => i % 3 === 2 && v > 0), "the old strata end at the gap");
});

test("every part of the shaft is light enough for a phone and has no broken corner", () => {
  const parts = [wallShape(bore), rulerShape(1800), rimShape(-2), towerShape(-2), wheelShape(), leafShape(), cabinShape(), fittings(1800)];
  assert.ok(parts.every((g) => spots(g).flatMap((p) => [...p]).every(Number.isFinite)));
  assert.ok(parts.reduce((n, g) => n + (g.index?.count ?? g.getAttribute("position").count) / 3, 0) < 45_000);
  assert.ok([..."0123456789m"].every((c) => DIGITS.includes(c)));
});

test("every find has a relief of its own that ends before the edge of its picture", () => {
  assert.deepEqual(Object.keys(FIND_LOOKS).sort(), [...FINDS].sort());
  const seen = new Set();
  for (const find of FINDS) {
    const side = 32, data = reliefOf(find, side);
    assert.equal(data.length, side * side * 4);
    assert.ok(data.some((v, i) => i % 4 === 2 && v > 128), `${find} shows nothing`);
    seen.add(data.join());
  }
  assert.equal(seen.size, FINDS.length);
});

test("in Oelde the ground opens to the record of 1938", { skip: !existsSync(new URL("../../../places/de/oelde/bore.json", import.meta.url)) }, () => {
  const read = (name) => JSON.parse(readFileSync(new URL(`../../../places/de/oelde/${name}`, import.meta.url), "utf8")), oelde = read("bore.json"), { center, reach, sources } = read("place.json");
  assert.deepEqual(checkBore(oelde, { center, reach }), []);
  assert.equal(oelde.layers.length, 70);
  assert.ok(Object.keys(ROCKS).every((kind) => oelde.layers.some(([, k]) => k === kind)), "a scan that no layer uses would only cost time");
  assert.ok(["Bohrungen NRW", "ISGK50", "Geothermie"].every((name) => sources.some((s) => s.name.includes(name))));
});
