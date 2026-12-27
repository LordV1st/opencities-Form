import assert from "node:assert/strict";
import { test } from "node:test";
import { edgeLines, paintAlong, ZEBRA } from "../src/builder/markings.mjs";
import { carried, edgesOf, madeIn, madeOf, part, pave, together, widthOf } from "../src/builder/paving.mjs";
import { LAID, PATTERN, pavingOf } from "../src/engine/paving.ts";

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

test("a bridge that the city doesn't raise, such as one over a pipe, is painted like the street it belongs to", () => {
  const ways = [way({ highway: "primary", bridge: "yes" }, [[0, 0], [50, 0]], [1, 2])], decks = [[12, -20, 2, 9, 120, 2, 9]];
  assert.equal(pave({ ways, raised: (line) => carried(decks, line) }).lines.length, 0);
  assert.equal(pave({ ways, raised: (line) => carried([], line) }).lines.length, 1);
  // One that crosses it, or carries only a part of it, is another bridge.
  assert.equal(carried([[12, 50, -60, 9, 50, 60, 9]], ways[0].line), false);
  assert.equal(carried([[12, -20, 2, 9, 40, 2, 9]], ways[0].line), false);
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

test("arrows lie in front of the line where people wait, on the lanes they belong to", () => {
  const road = way({ highway: "secondary", lanes: "3", "turn:lanes:forward": "left|through;right" }, [[0, -100], [0, -10], [0, 0]], [1, 2, 3]), cross = way({ highway: "secondary" }, [[-50, 0], [0, 0], [50, 0]], [4, 3, 5]);
  const { arrows } = pave({ ways: [road, cross], nodes: [{ id: 2, at: [0, -10], tags: { highway: "traffic_signals" } }] });
  assert.ok(arrows.length >= 2 && arrows.every(([, y, angle]) => y < -10 && Math.abs(angle) < 1e-9));
  // Of three lanes, the one that comes toward us is on the left, and it has none.
  assert.deepEqual([...new Set(arrows.map(([x, , , turns]) => `${Math.round(x)}:${turns}`))].sort(), ["0:1", "3:6"]);
});

test("where a photo shows the lines of a road, those are painted, and a road without any gets none", () => {
  const road = way({ highway: "secondary", lanes: "2", maxspeed: "50" }, [[0, 0], [100, 0]], [1, 2]);
  const shown = { seen: 1, zebras: [], lines: [{ from: 10, to: 40, off: 0.4, line: [[10, -0.4], [40, -0.4]] }, { from: 5, to: 90, off: 3.2, line: [[5, -3.2], [90, -3.2]] }] };
  const { marks } = pave({ ways: [road], paint: () => shown });
  // The curb is left out, and trees hide the rest of the middle line, so it goes on with the usual dashes.
  assert.deepEqual(marks[0], [12, 0, 0, [[10, -0.4], [40, -0.4]]]);
  assert.equal(marks.length, 2);
  assert.ok(marks[1][1] === 300 && marks[1][3][0][0] === 46);
  assert.equal(pave({ ways: [road], paint: () => ({ seen: 1, zebras: [], lines: [] }) }).marks.length, 0);
});

/** A road that runs north, 7 m wide and gray, with `paint` on it, for each spot in meters to the right and along. */
const photo = (paint) => (x, y) => (paint(x, y) ? 235 : 150);

test("dashes in a photo are read where they are, and a lone speck isn't paint", () => {
  const { lines, seen, zebras } = paintAlong([[0, 0], [0, 60]], 3.5, photo((x, y) => (Math.abs(x - 0.5) < 0.08 && y % 9 < 3) || (Math.abs(x + 2) < 0.08 && y > 20 && y < 21)), 3);
  assert.equal(seen, 1);
  assert.equal(zebras.length, 0);
  assert.ok(lines.length >= 6 && lines.every((l) => Math.abs(l.off - 0.5) < 0.1));
  assert.ok(lines.slice(1, 5).every((l) => Math.abs(l.to - l.from - 3) < 0.7));
});

test("a zebra crossing in a photo is found, and the shade of a tree isn't one", () => {
  const { zebras: [[at, sure]] } = paintAlong([[0, 0], [0, 60]], 3.8, photo((x, y) => y > 28 && y < 32 && (((x % 1) + 1) % 1) < 0.5), 3);
  assert.ok(Math.abs(at - 30) < 0.5 && sure > ZEBRA);
  const shade = paintAlong([[0, 0], [0, 60]], 3.8, (x, y) => (y > 28 && y < 32 ? 150 + 25 * Math.sin(x * 1.9 + y * 3) + 25 * Math.sin(x * 12 - y * 5) : 150), 3).zebras;
  assert.ok(shade.every(([, s]) => s < ZEBRA));
});

test("a coarse photo still tells how far out the edge lines of a country road are", () => {
  const blurred = (x) => (Math.abs(x) > 3.4 ? 110 : 150 + 12 * Math.exp(-(((Math.abs(x) - 2.9) / 0.3) ** 2)));
  const [left, right] = edgeLines([[0, 0], [0, 300]], 3.25, blurred);
  assert.ok(Math.abs(left - 2.9) < 0.25 && Math.abs(right - 2.9) < 0.25);
  assert.equal(edgeLines([[0, 0], [0, 300]], 3.25, (x) => (Math.abs(x) > 3.4 ? 110 : 150)), null);
});

test("the pale strip between the tracks of the wheels isn't a line, and neither is light between branches", () => {
  // Paint is 12 cm wide. The strips in the middle of both lanes are half a meter wide and softer.
  const road = (x, y) => 150 + (Math.abs(x) < 0.06 && y % 9 < 3 ? 80 : 0) + [-1.6, 1.6].reduce((n, o) => n + 28 * Math.exp(-(((x - o) / 0.25) ** 2)), 0);
  const { lines } = paintAlong([[0, 0], [0, 60]], 4, road, 3, (off) => Math.abs(off) < 0.7);
  assert.ok(lines.length >= 6 && lines.every((l) => Math.abs(l.off) < 0.1));
  // Away from where lines are usual, one has to stand out from what is beside it.
  const line = (x, y) => (Math.abs(x - 1.6) < 0.06 && y % 9 < 3 ? 60 : 0), shade = (x, y) => 25 * Math.sin(y * 2.3 + Math.sin(x * 4) * 3);
  const read = (bright) => paintAlong([[0, 0], [0, 60]], 4, bright, 3, () => false).lines.length;
  assert.ok(read((x, y) => 150 + line(x, y)) >= 6);
  assert.equal(read((x, y) => 120 + line(x, y) / 3 + shade(x, y)), 0);
});

test("a gap in a line gets typical dashes only when it is short, and never beside another line", () => {
  const at = (from, to, off) => ({ from, to, off, line: [[off, from], [off, to]] }), road = { tags: { highway: "secondary", lanes: "2", maxspeed: "50" }, line: [[0, 0], [0, 300]], nodes: [1, 2] };
  const dashes = (lines) => pave({ ways: [road], paint: () => ({ seen: 1, zebras: [], lines }) }).marks.filter(([, dash]) => dash).map(([, , , l]) => [l[0][1], l[l.length - 1][1]]);
  // From 100 to 140 m the line is hidden. After 180 m there is none.
  assert.deepEqual(dashes([at(0, 100, 0), at(140, 180, 0)]), [[106, 134]]);
  // There the road splits around an area closed to cars.
  assert.deepEqual(dashes([at(0, 100, 0), at(98, 142, 1.8), at(98, 142, -1.8), at(140, 180, 0)]), []);
});

test("arrows belong to the last line where people wait, not to one on the way there", () => {
  const road = { tags: { highway: "secondary", lanes: "3", "lanes:forward": "2", maxspeed: "50", "turn:lanes:forward": "left|through" }, line: [[0, 0], [0, 10], [0, 200], [0, 205]], nodes: [1, 2, 3, 4] };
  const { arrows } = pave({ ways: [road], nodes: [{ id: 2, tags: { highway: "traffic_signals" }, at: [0, 10] }, { id: 3, tags: { highway: "traffic_signals" }, at: [0, 200] }] });
  assert.ok(arrows.length >= 4 && Math.max(...arrows.map((a) => a[1])) === 192.5);
});

test("a crossing gets stripes only when the map or the photo says so, and nothing is painted under a bridge", () => {
  const street = { tags: { highway: "residential" }, line: [[0, 0], [0, 50], [0, 100]], nodes: [1, 2, 3] };
  const zebras = (tags, sure, way = {}) => pave({ ways: [{ ...street, tags: { ...street.tags, ...way } }], nodes: [{ id: 2, tags: { highway: "crossing", ...tags }, at: [0, 50] }], paint: () => sure === undefined ? undefined : { lines: [], zebras: [], crossings: new Map([[2, sure]]) } }).marks.filter(([wide]) => wide === 400).length;
  assert.equal(zebras({ crossing: "zebra" }), 1);
  assert.equal(zebras({ crossing: "uncontrolled", "crossing:markings": "zebra" }), 1);
  // "Uncontrolled" and "marked" can be just a spot to cross.
  for (const tags of [{ crossing: "uncontrolled" }, { crossing: "marked" }, { "crossing:markings": "yes" }]) assert.deepEqual([zebras(tags), zebras(tags, 0.1), zebras(tags, 0.5)], [0, 0, 1]);
  assert.equal(zebras({ crossing: "zebra" }, undefined, { bridge: "yes" }), 0);
});

test("a zebra crossing with an island in its middle is found, and the bright gaps in a shade aren't one", () => {
  const stripes = (a) => (((a % 1) + 1) % 1) < 0.5, road = [[0, 0], [0, 100]];
  const island = paintAlong(road, 5, photo((a, b) => b > 50 && b < 54 && Math.abs(a) > 1.2 && stripes(a)), 4.2);
  assert.ok(island.zebras.some(([s, sure]) => Math.abs(s - 52) < 0.5 && sure > ZEBRA));
  // The road lies in the sun up to 50 m, and light falls through the branches behind.
  const shade = paintAlong(road, 3.8, (x, y) => (y < 50 ? 190 : y < 54 && stripes(x) ? 165 : 130), 3);
  assert.deepEqual(shade.zebras, []);
});

test("the lines of a motorway lie around the lanes that go on, and an exit lane is to their right", () => {
  const offs = (tags) => [...new Set(pave({ ways: [way({ highway: "motorway", oneway: "yes", ...tags }, [[0, 0], [0, 500]], [1, 2])] }).marks.map(([, , , l]) => Math.round(l[0][0] * 100) / 100))].sort((a, b) => a - b);
  assert.deepEqual(offs({ lanes: "3" }), [-5.62, -1.87, 1.88, 5.63]);
  assert.deepEqual(offs({ lanes: "4", "turn:lanes": "none|none|none|merge_to_left" }), [-5.62, -1.87, 1.88, 5.63, 9.38]);
});

test("the lines of a ramp start where it leaves the asphalt of the motorway", () => {
  const { marks } = pave({ ways: [way({ highway: "motorway", oneway: "yes", lanes: "3" }, [[0, 0], [0, 200], [0, 400]], [1, 2, 3]), way({ highway: "motorway_link", oneway: "yes" }, [[0, 200], [20, 300], [80, 400]], [2, 4])] });
  const ramp = marks.filter(([, , , l]) => l.some(([x]) => x > 15));
  assert.equal(ramp.length, 2);
  assert.ok(ramp.every(([, , , l]) => l[0][0] > 7.5 && l[0][0] < 12));
});

test("a street on the border of two maps is taken from the one that holds more of it", () => {
  const p = { lat: 1, lon: 1 }, west = [{ id: 1, geometry: [p, p, null] }, { id: 2, geometry: [p, p] }], east = [{ id: 1, geometry: [p, p, p] }, { id: 3, geometry: [null, p] }];
  assert.deepEqual(together([west, east]).map((w) => [w.id, w.geometry.filter(Boolean).length]), [[1, 3], [2, 2], [3, 1]]);
});

test("a width in feet isn't read as meters", () => {
  assert.ok(Math.abs(widthOf({ highway: "residential", width: "20'" }, null) - 6.1) < 0.01);
  assert.equal(widthOf({ highway: "residential", width: "5,5 m" }, null), 5.5);
});

test("a zebra crossing is found right before the photo ends", () => {
  const { zebras } = paintAlong([[0, 0], [0, 60]], 3.8, (x, y) => (y > 57 ? Number.NaN : photo((a, b) => b > 50 && b < 54 && (((a % 1) + 1) % 1) < 0.5)(x, y)), 3);
  assert.ok(zebras.length === 1 && Math.abs(zebras[0][0] - 52) < 0.5);
});

test("what a street is made of comes from the map, and otherwise from what is usual in the place", () => {
  assert.deepEqual([{ surface: "asphalt" }, { surface: "paving_stones" }, { surface: "sett" }, { surface: "fine_gravel" }, { surface: "grass" }].map(madeOf), [1, 2, 5, 3, 0]);
  assert.deepEqual([madeOf({ highway: "residential", surface: "paved" }), madeOf({ highway: "footway", surface: "paved" }), madeOf({ highway: "track", tracktype: "grade2" }), madeOf({ highway: "footway" })], [1, 2, 3, null]);
  const at = (x, tags) => ({ tags, line: [[x - 10, 0], [x, 0], [x + 10, 0]] }), many = (highway, surface, n) => Array.from({ length: n }, () => at(0, { highway, surface }));
  const made = madeIn([...many("path", "gravel", 9), ...many("path", "asphalt", 3), ...many("cycleway", "gravel", 2), ...many("primary", "sett", 20), at(3000, { highway: "path", surface: "asphalt" }), at(3000, { highway: "residential", surface: "paving_stones" })]);
  // Far from every other path it is what most of them are. Two cycleways are too few to tell, and a street that says nothing is asphalt.
  assert.deepEqual(["path", "cycleway", "residential"].map((highway) => made(at(1500, { highway }))), [3, 2, 1]);
  // Close to one of the same kind it is like that one, but a main road is always asphalt.
  assert.deepEqual([made(at(2900, { highway: "path" })), made(at(3100, { highway: "residential" })), made(at(3000, { highway: "footway" })), made(at(0, { highway: "primary" }))], [1, 2, 2, 1]);
});

test("streets in a town have curbs and sidewalks, and country roads have verges", () => {
  const { lines, town } = pave({ ways: [way({ highway: "residential" }, [[0, 0], [100, 0]], [1, 2]), way({ highway: "secondary", maxspeed: "100", lanes: "2" }, [[0, 500], [100, 500]], [3, 4]), way({ highway: "footway", surface: "fine_gravel" }, [[0, 50], [100, 50]], [5, 6])], plots: [[[-5, -8], [105, -8], [105, 8], [-5, 8]], [[-5, 490], [105, 490], [105, 510], [-5, 510]]].map((r) => [r]) });
  assert.deepEqual(town, [1, 0]);
  assert.deepEqual(lines.map(([kind, , , made]) => [kind, made]).sort((a, b) => a[1] - b[1]), [[4, 1], [0, 3], [3, 11]].sort((a, b) => a[1] - b[1]));
});

test("someone who stands on the ground sees curbs under the streets, and lines on top of them", () => {
  const file = { plots: [[deltas([[0, 0], [60, 0], [60, 20], [0, 20]])]], town: [1], squares: [[5, deltas([[0, 30], [10, 30], [10, 50], [0, 50]])]], lines: [[3, 60, ...deltas([[0, 10], [60, 10]])], [0, 20, ...deltas([[30, 20], [30, 50]])], [0, 20, ...deltas([[50, 20], [50, 50]])]], made: [11, 3, 0], islands: [], marks: [[12, 300, 600, ...deltas([[0, 10], [60, 10]])]], arrows: [] };
  const { floor } = pavingOf(file), spot = { west: 0, north: -51.2, size: 0.1 }, g = pen(), way = pen();
  assert.equal(floor({ west: 500, north: 500, size: 0.1 }, 512), null);
  const { made, laid } = floor(spot, 512);
  made(g);
  const at = (color) => g.calls.findIndex((c) => c.color === color), [curb, street, paint] = [at("#00ffa0"), at("#f00"), at("#00f")];
  assert.ok(curb > at("#0f0") && street > curb && paint > street);
  assert.ok(Math.abs(g.calls[curb].wide - g.calls[street].wide - 2.8) < 1e-6);
  // The path that only the photo knows isn't drawn.
  assert.equal(g.calls.filter((c) => c.color === "#ff0").length, 1);
  laid(way);
  const numbers = way.calls.map((c) => c.color.match(/\d+/g).map(Number));
  assert.ok(numbers.every(([n]) => n < LAID || (n >= PATTERN && n < PATTERN + LAID)));
  // The street runs east, its sidewalks are only likely, and the setts lie along the longer side of their square.
  assert.deepEqual([numbers[0], numbers.at(-1)], [[0, 0, 0], [0, 255, 0]]);
  assert.ok(numbers.some(([n, sure]) => n === PATTERN + LAID / 2 && sure === 255));
});

test("a file that doesn't say what streets are made of leaves the ground as it was", () => {
  assert.equal(pavingOf(file).solid, false);
  assert.equal(pavingOf({ ...file, made: [3, 11] }).solid, true);
});
