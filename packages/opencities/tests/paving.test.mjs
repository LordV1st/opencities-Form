import assert from "node:assert/strict";
import { test } from "node:test";
import { edgesOf, part, pave, widthOf } from "../src/builder/paving.mjs";
import { pavingOf } from "../src/engine/paving.ts";

const way = (tags, line, nodes) => ({ tags, line, nodes });
const deltas = (line) => { let [x, y] = [0, 0]; return line.flatMap(([a, b]) => { const d = [a * 10 - x, b * 10 - y]; [x, y] = [a * 10, b * 10]; return d; }); };
/** Notes what would be painted. */
const pen = () => { const calls = [], g = { calls, dash: [], beginPath() { g.at = []; }, moveTo(x, y) { g.at.push([x, y]); }, lineTo(x, y) { g.at.push([x, y]); }, closePath() {}, setLineDash(d) { g.dash = d; }, stroke() { calls.push({ color: g.strokeStyle, wide: g.lineWidth, dash: g.dash, at: g.at }); }, fill() { calls.push({ color: g.fillStyle, at: g.at }); } }; return g; };

test("a street's own width comes first, then the land register, then what is typical", () => {
  assert.equal(widthOf({ highway: "residential", width: "4.5" }, 9), 4.5);
  assert.equal(widthOf({ highway: "residential" }, 9), 5.5);
  // A narrow lane has no room for sidewalks.
  assert.equal(widthOf({ highway: "residential" }, 4.2), 4.2);
  // Outside a town the register draws the asphalt of a main road, and in a town the sidewalks too.
  assert.equal(widthOf({ highway: "secondary", lanes: "2" }, 7.1), 7.1);
  assert.equal(widthOf({ highway: "secondary", lanes: "2" }, 14), 6.5);
  assert.equal(widthOf({ highway: "track" }, null), 2.8);
});

test("the register's edges are found on both sides of a street, also past a hole", () => {
  const edges = edgesOf([[[[0, 0], [100, 0], [100, 8], [0, 8]]]]);
  assert.deepEqual(edges([50, 3], [1, 0]).map((n) => Math.round(n * 10) / 10), [5, 3]);
  assert.equal(edges([50, 40], [1, 0]), null);
});

test("a part of a line can lie beside it", () => {
  assert.deepEqual(part([[0, 0], [100, 0]], 10, 30, 2), [[10, -2], [30, -2]]);
  assert.deepEqual(part([[0, 0], [100, 0]], 10, 10.2), []);
});

test("the middle line of a main road stops where main roads meet, and streets without lines get none", () => {
  const main = { highway: "secondary", lanes: "2", maxspeed: "50" };
  const { marks } = pave({ ways: [way(main, [[0, 0], [50, 0], [100, 0]], [1, 2, 3]), way(main, [[50, 0], [50, 60]], [2, 4]), way({ highway: "residential" }, [[0, 30], [100, 30]], [5, 6]), way({ ...main, lane_markings: "no" }, [[0, 90], [100, 90]], [7, 8])] });
  assert.equal(marks.length, 3);
  assert.ok(marks.every(([wide, dash, gap]) => wide === 12 && dash === 300 && gap === 600));
  assert.ok(marks[0][3][1][0] < 46 && marks[1][3][0][0] > 54);
});

test("a zebra crossing is painted across the road, and one without paint is left out", () => {
  const road = way({ highway: "residential" }, [[0, 0], [20, 0], [40, 0]], [1, 2, 3]), at = [20, 0];
  const [[wide, dash, gap, line]] = pave({ ways: [road], nodes: [{ id: 2, at, tags: { highway: "crossing", crossing: "zebra" } }] }).marks;
  assert.deepEqual([wide, dash, gap], [400, 50, 50]);
  assert.ok(line.every(([x]) => Math.abs(x - 20) < 1e-9) && Math.abs(line[0][1] - line[1][1]) === 5);
  assert.equal(pave({ ways: [road], nodes: [{ id: 2, at, tags: { highway: "crossing", crossing: "uncontrolled", "crossing:markings": "no" } }] }).marks.length, 0);
});

test("whoever has to give way waits on the right, before the junction", () => {
  const side = way({ highway: "residential" }, [[0, -50], [0, -8], [0, 0]], [1, 2, 3]), main = way({ highway: "tertiary", lane_markings: "no" }, [[-50, 0], [0, 0], [50, 0]], [4, 3, 5]);
  const [[, dash, , line]] = pave({ ways: [side, main], nodes: [{ id: 2, at: [0, -8], tags: { highway: "give_way" } }] }).marks;
  assert.equal(dash, 50);
  // Someone who drives north has the east on the right.
  assert.ok(line.every(([x, y]) => x > 0 && y === -8));
});

test("a bridge is left out, because it is drawn as a road in the air", () => {
  assert.equal(pave({ ways: [way({ highway: "primary", bridge: "yes" }, [[0, 0], [50, 0]], [1, 2])] }).lines.length, 0);
});

const file = { plots: [], islands: [], lines: [[0, 18, ...deltas([[0, 40], [90, 40]])], [4, 65, ...deltas([[-300, 0], [300, 0]])]], marks: [[12, 300, 600, ...deltas([[-300, 0], [300, 0]])]] };

test("a tile gets the streets that cross it, in their real width, and north is up", () => {
  const { on } = pavingOf(file), layers = on({ west: 0, north: -51.2, size: 0.1 }, 512), g = pen();
  assert.deepEqual(on({ west: 1000, north: 1000, size: 0.1 }, 512), []);
  for (const l of layers) l.draw(g);
  const path = g.calls[0], line = g.calls.at(-1);
  assert.ok(Math.abs(path.wide - 18) < 1e-9 && Math.abs(path.at[0][1] - 112) < 1e-6);
  assert.deepEqual(line.dash, [30, 60]);
  assert.ok(g.calls.some((c) => Math.abs(c.wide - 65) < 1e-9 && Math.abs(c.at[0][1] - 512) < 1e-6));
});

test("from far away a road stays wide enough to see, and its paint is left out", () => {
  const g = pen();
  for (const l of pavingOf(file).on({ west: -400, north: -400, size: 1.6 }, 512)) l.draw(g);
  assert.ok(g.calls.every((c) => c.wide >= 1 && !c.dash.length));
});
