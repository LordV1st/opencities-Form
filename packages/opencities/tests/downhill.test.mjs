import assert from "node:assert/strict";
import { test } from "node:test";
import { bedsOf, sortOut } from "../src/builder/water.mjs";
import { strandsOf, turnDownhill } from "../src/builder/downhill.mjs";
import { checkCurrents } from "../src/check.mjs";

/** A line of the map that runs east through these nodes. A node's number is its longitude, a hundred meters for each. */
const way = (id, nodes, tags = {}) => ({ type: "way", id, tags: { waterway: "ditch", ...tags }, nodes, geometry: nodes.map((n) => ({ lat: 0, lon: n / 1113.2 })) });
/** Its bed at eleven spots, by how high it is at a node's longitude. */
const bed = ({ geometry: g }, high) => Array.from({ length: 11 }, (_, i) => [i / 10, high((g[0].lon + (g.at(-1).lon - g[0].lon) * (i / 10)) * 1113.2)]);
const beds = (ways, high) => new Map(ways.map((w) => [w.id, bed(w, high)]));
/** Where each piece begins and ends. */
const runs = ({ ways }) => ways.map((w) => [w.geometry[0], w.geometry.at(-1)].map((p) => Math.round(p.lon * 1113.2 * 10) / 10));

test("a line that was drawn uphill is turned around, and one that runs downhill stays", () => {
  const up = way(1, [0, 1, 2]), down = way(2, [10, 11, 12]), found = turnDownhill([up, down], new Map([...beds([up], (x) => 50 + x), ...beds([down], (x) => 50 - x)]));
  assert.deepEqual(runs(found), [[2, 0], [10, 12]]);
  assert.deepEqual(found.ways[0].nodes, [2, 1, 0]);
  assert.deepEqual([found.turned, found.parted, found.stuck], [1, 0, []]);
});

test("where the bed is level, or nothing is known, the map decides", () => {
  const level = way(1, [0, 1]), closed = way(2, [5, 6], { tunnel: "culvert" });
  assert.deepEqual(runs(turnDownhill([level, closed], beds([level], (x) => 50 + x * 0.1))), [[0, 1], [5, 6]]);
});

test("a line over a hill is cut at its top, and one through a dip runs in from both sides", () => {
  const hill = way(1, [0, 1, 2, 3, 4]), dip = way(2, [10, 11, 12, 13, 14]);
  const found = turnDownhill([hill, dip], new Map([...beds([hill], (x) => 50 - Math.abs(x - 2)), ...beds([dip], (x) => 50 + Math.abs(x - 12))]));
  assert.deepEqual(runs(found), [[2, 0], [2, 4], [10, 12], [14, 12]]);
  assert.equal(found.parted, 2);
  // The new end belongs to both pieces, so what was one line still hangs together.
  assert.equal(found.ways[0].nodes[0], found.ways[1].nodes[0]);
  assert.equal(found.ways[2].nodes.at(-1), found.ways[3].nodes.at(-1));
});

test("a cut lies where another line joins, so the water finds its way out", () => {
  const through = way(1, [0, 1, 2, 3, 4]), out = { ...way(2, [2, 9]), geometry: [{ lat: 0, lon: 2 / 1113.2 }, { lat: -0.002, lon: 2 / 1113.2 }] };
  // The lowest spot seems to lie 5 m past the outlet.
  const found = turnDownhill([through, out], new Map([...beds([through], (x) => 50 + Math.abs(x - 2.05)), [2, [[0, 50], [0.5, 49], [1, 48]]]]));
  assert.deepEqual(found.ways.map((w) => w.nodes), [[0, 1, 2], [4, 3, 2], [2, 9]]);
  assert.deepEqual(found.stuck, []);
});

test("one stream runs one way through all its lines and pipes, however each was drawn", () => {
  const lines = [way(1, [0, 1]), way(2, [2, 1], { tunnel: "culvert" }), way(3, [2, 3]), way(4, [4, 3])], open = lines.filter((w) => !w.tags.tunnel);
  assert.deepEqual(strandsOf(lines).map((s) => s.map(({ way: w, along }) => [w.id, along])), [[[1, true], [2, false], [3, true], [4, false]]]);
  assert.deepEqual(runs(turnDownhill(lines, beds(open, (x) => 50 - x))), [[0, 1], [1, 2], [2, 3], [3, 4]]);
  assert.deepEqual(runs(turnDownhill(lines, beds(open, (x) => 50 + x))), [[1, 0], [2, 1], [3, 2], [4, 3]]);
});

test("a stream keeps its name's way past a ditch that joins it", () => {
  const lines = [way(1, [0, 1], { name: "Brook" }), way(2, [2, 1], { name: "Brook" }), { ...way(3, [7, 1]), geometry: [{ lat: 0.002, lon: 1 / 1113.2 }, { lat: 0, lon: 1 / 1113.2 }] }];
  const found = turnDownhill(lines, new Map([...beds(lines.slice(0, 2), (x) => 50 - x), [3, [[0, 52], [0.5, 51], [1, 49]]]]));
  assert.deepEqual(runs(found).slice(0, 2), [[0, 1], [1, 2]]);
  assert.deepEqual(found.ways[2].nodes, [7, 1]);
  assert.deepEqual(found.stuck, []);
});

test("a wrong height for a few meters turns nothing around", () => {
  const line = way(1, [0, 1, 2]);
  assert.deepEqual(runs(turnDownhill([line], new Map([[1, bed(line, (x) => (x > 0.9 && x < 1.1 ? 53 : 50 - x))]]))), [[0, 2]]);
  const noisy = [50, 49, 50, 51, 50, 49, 48, 47, 46, 45, 44, 43, 42].map((h, i) => [i / 12, h]);
  assert.deepEqual(runs(turnDownhill([line], new Map([[1, noisy]]))), [[0, 2]]);
});

test("place.json can say which way the water runs, and wins over the scan and the map", () => {
  const line = way(1, [0, 1]), high = beds([line], (x) => 50 - x);
  assert.deepEqual(runs(turnDownhill([line], high, [{ id: "w1", toward: 270 }])), [[1, 0]]);
  assert.deepEqual(runs(turnDownhill([line], high, [{ id: "w1", toward: 80 }])), [[0, 1]]);
  const good = { id: "w1", toward: 270, why: "The bed is level.", source: "https://www.openstreetmap.org/way/1", checked: "2026-12-28" };
  assert.deepEqual(checkCurrents([good]), []);
  assert.match(checkCurrents([{ ...good, toward: 400 }])[0], /w1.*"toward"/);
  assert.match(checkCurrents([{ ...good, why: "" }])[0], /"why"/);
  assert.match(checkCurrents([{ ...good, checked: "soon" }])[0], /"checked"/);
  assert.equal(checkCurrents([{}]).length, 5);
});

test("every spot where all the water runs in, and none runs out, is named", () => {
  const lines = [way(1, [0, 1]), way(2, [2, 1]), { ...way(3, [7, 1]), geometry: [{ lat: 0.002, lon: 1 / 1113.2 }, { lat: 0, lon: 1 / 1113.2 }] }], flat = new Map(), spots = (...all) => turnDownhill(...all).stuck.map((s) => s.ways);
  assert.deepEqual(turnDownhill(lines, flat).stuck, [{ at: [0, 1 / 1113.2], ways: ["w1", "w2", "w3"] }]);
  assert.deepEqual(spots(lines, flat, [{ id: "w2", toward: 90 }]), []);
  // The bottom of a dip, between two lines and within one. The top of a hill is nothing to worry about.
  const two = [way(1, [0, 1]), way(2, [1, 2])], one = way(3, [10, 11, 12, 13, 14]), hill = way(4, [20, 21, 22, 23, 24]);
  assert.deepEqual(spots(two, beds(two, (x) => 50 + 2 * Math.abs(x - 1))), [["w1", "w2"]]);
  assert.deepEqual(spots([one, hill], new Map([...beds([one], (x) => 50 + Math.abs(x - 12)), ...beds([hill], (x) => 50 - Math.abs(x - 22))])), [["w3"]]);
});

test("the bed is read only where one is dug", async () => {
  // A ditch 1.5 m deep that falls to the west and ends in a field after 200 m. The scan has a hole beside its lower end.
  const line = way(1, [0, 4]), ground = { along: async () => {}, at: (x, y) => (x < 20 && y > 3 ? null : 50 + (x < 200 ? x / 100 - Math.max(0, 1.5 - Math.abs(y) * 0.75) : 0)) };
  const own = (await bedsOf([line, way(2, [0, 4], { tunnel: "culvert" })], [0, 0], ground)).get(1);
  assert.ok(own.at(-1)[0] > 0.4 && own.at(-1)[0] < 0.6, `the ditch ends halfway, not at ${own.at(-1)[0]}`);
  assert.ok(own[0][0] > 0.04 && own.every(([, high]) => high > 48), "past the edge of the scan nothing is known, instead of a bed at height 0");
  assert.ok(own.at(-1)[1] > own[0][1] + 1);
  const [stream] = sortOut([turnDownhill([line], new Map([[1, own]])).ways, [], []], [0, 0]).streams;
  assert.ok(stream.line[0][0] > stream.line.at(-1)[0], "the builder gets it from its source to its mouth");
});
