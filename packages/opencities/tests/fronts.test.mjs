import assert from "node:assert/strict";
import { test } from "node:test";
import { checkFronts } from "../src/check.mjs";
import { compact } from "../src/engine/corners.ts";
import { partGeometry } from "../src/engine/parts.ts";
import { FACADE } from "../src/engine/shaders.ts";
import { cut } from "../src/engine/squares.ts";

// 10 m from west to east and 14 m from south to north, 10 m high with a ridge along the middle and gutters at 6 m, or flat.
const house = (id = "w1", roof = 3, base = 0) => [20, base, roof, roof && 8, 0, 4, "#cdc3b1", "#8a4836", 1, id, 0, 0, 20, 0, 20, 28, 0, 28];
/** The south wall: a window at 1 m, a door at 4 m and a shop window at 6 m. It is made of brick. */
const south = [0, 0, 20, 0, 1, "#7d4a3a", 10, 30, 12, 15, 0, 40, 0, 10, 21, 1, 60, 1, 30, 25, 2];
/** Every corner of the drawn house: where it is, which bay it is in, and what the shader hears about it. */
const read = (g) => { const [p, w, b, c] = ["position", "aWall", "aBuild", "aPaint"].map((k) => g.attributes[k].array); return Array.from({ length: p.length / 3 }, (_, i) => ({ x: p[i * 3], up: p[i * 3 + 1], y: -p[i * 3 + 2], u: w[i * 2], v: w[i * 2 + 1], code: Math.floor(b[i * 4 + 1] / 4), kind: b[i * 4 + 1] % 4, facade: b[i * 4 + 2], red: c[i * 3] })); };
const draw = (fronts, parts = [house()], ground = () => 0) => read(partGeometry(parts, () => 2, ground, undefined, [], fronts));
const panes = (list) => list.filter((c) => c.code > 0 && c.facade === FACADE.glass), span = (list, k) => [Math.min(...list.map((c) => c[k])), Math.max(...list.map((c) => c[k]))].map((v) => Math.round(v * 100) / 100);

test("a known wall shows its own windows, doors and shop windows, each where it is", () => {
  const all = draw({ w1: [south] }), on = panes(all).filter((c) => c.y < 0);
  const [window, door, shop] = [15, 121, 225].map((code) => on.filter((c) => c.code === code));
  assert.deepEqual([span(window, "x"), span(window, "up")], [[1, 2.2], [2.94, 4.5]], "a window has a sill under it");
  assert.deepEqual([span(door, "x"), span(door, "up")], [[4, 5], [0, 2.1]]);
  assert.deepEqual([span(shop, "x"), span(shop, "up")], [[6, 9], [0.04, 2.6]]);
  assert.ok(on.every((c) => c.kind === 2), "what is known about the building stays");
});

test("the wall itself says what it is made of, and the other walls keep their likely windows", () => {
  const walls = (fronts) => draw(fronts).filter((c) => c.v >= 0 && c.facade === FACADE.punched), known = walls({ w1: [south] }).filter((c) => c.code);
  assert.ok(known.length && known.every((c) => c.y === 0 && c.code === 1));
  // Up to the ridge, where the wall is cut in two.
  assert.deepEqual([span(known, "x"), span(known, "up")], [[0, 10], [0, 10]]);
  assert.ok(known.every((c) => c.red < 0.4) && walls({}).every((c) => c.red > 0.5), "and has its own color");
  const others = (list) => list.filter((c) => !c.code && c.y > 0);
  assert.deepEqual(others(walls({ w1: [south] })), others(walls({})));
});

test("a wall that changed since, and a section that doesn't stand on the ground, are drawn as before", () => {
  const plain = draw({});
  assert.deepEqual(draw({ w1: [[0, 0, 21, 0, ...south.slice(4)]], w2: [south] }), plain);
  const high = [house("w1", 0, 4)];
  assert.deepEqual(draw({ w1: [south] }, high), draw({}, high));
});

test("a window never reaches over the gutter", () => {
  const east = [20, 0, 20, 28, 2, "", 10, 50, 10, 20, 0, 60, 58, 10, 20, 0], drawn = panes(draw({ w1: [east] }, [house("w1", 0)]));
  assert.deepEqual(span(drawn, "up"), [4.94, 7.8], "a flat roof has room for both");
  const under = panes(draw({ w1: [east] })).filter((c) => c.x > 10);
  assert.deepEqual([span(under, "up"), under.every((c) => c.code === 9)], [[4.94, 5.9], true], "under the gutter the first is shorter, and the second has no room");
});

test("on a slope a door and a shop window reach down to the ground, and the windows stay where they are", () => {
  // A meter lower in the south than in the north, so the foot of the building is half a meter above the ground there.
  const drawn = panes(draw({ w1: [south] }, [house()], (x, z) => (z < -7 ? 1 : 0))).filter((c) => c.y < 0), [window, door, shop] = [[1, 2.2], [4, 5], [6, 9]].map(([from, to]) => span(drawn.filter((c) => c.x > from - 0.1 && c.x < to + 0.1), "up"));
  assert.deepEqual([window, door, shop], [[3.44, 5], [0, 2.6], [0.04, 3.1]]);
});

test("what the shader hears survives being packed", () => {
  const all = [15, 99, 121, 225, 299], g = partGeometry([house("w1", 0)], () => 3, () => 0, undefined, [], { w1: [[0, 0, 20, 0, 1, "", ...all.flatMap((c, i) => [i * 15, 0, 10, c % 100, Math.floor(c / 100)])]] });
  const codes = (of) => [...new Set(of)].sort((a, b) => a - b), before = codes(read(g).filter((c) => c.code > 3).map((c) => c.code));
  compact(g);
  const turn = g.attributes.aTurn.array, packed = Array.from({ length: turn.length / 4 }, (_, i) => Math.floor((turn[i * 4 + 3] >> 3) / 4));
  assert.deepEqual(before, all);
  assert.deepEqual(codes(packed.filter((c) => c > 3)), before);
});

test("a known wall goes with the square of its house, and not with what everybody loads first", () => {
  const { base, rows } = cut({ buildings: [], parts: [house(), house("w2")], models: [], fronts: { w1: [south] } }, [51.8, 8.1]);
  assert.equal(base.fronts, undefined);
  assert.deepEqual([...rows.values()].map((r) => r.f).filter(Boolean), [{ w1: [south] }]);
});

test("the check names walls that aren't on the map, and windows that don't fit", () => {
  const about = { sources: [{ name: "Photos", license: "CC0-1.0" }] }, file = (...walls) => ({ source: "Photos", license: "CC0-1.0", read: "2026-12-30", walls: { w1: walls } });
  const said = (...walls) => checkFronts(file(...walls), about, [house()]).join("\n");
  assert.equal(said(south), "");
  assert.match(said([0, 0, 21, 0, ...south.slice(4)]), /wall 1 of w1 isn't on the map/);
  assert.match(said([0, 0, 20, 0, 1, "", 95, 10, 10, 10, 0]), /window 1 on wall 1 of w1 doesn't fit/);
  assert.match(said([0, 0, 20, 0, 1, "", 10, 10, 10, 10]), /five numbers/);
  assert.match(said([0, 0, 20, 0, 4, "red"]), /made of/);
  assert.match(checkFronts({ ...file(south), source: "Others" }, about, [house()]).join(), /credit it/);
  assert.match(checkFronts(file(south), about, [house("w1", 3, 4)]).join(), /isn't on the map/, "a section above the ground has none");
  const before = [20, 0, 3, 8, 0, 4, "", "", 1, "w1", 0, 0, 0, -2, 20, -2, 20, 0];
  assert.match(checkFronts(file(south), about, [house(), before]).join(), /window 1 on wall 1 of w1 is hidden/);
  assert.deepEqual(checkFronts(file(south), about, [house(), [4, ...before.slice(1)]]).filter((l) => l.includes("window 1 ")), [], "a low section in front hides only what is as low");
});
