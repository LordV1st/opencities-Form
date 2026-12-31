import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { checkFronts, standingOn } from "../src/check.mjs";
import { compact } from "../src/engine/corners.ts";
import { buildingGeometry } from "../src/engine/houses.ts";
import { partGeometry } from "../src/engine/parts.ts";
import { FACADE } from "../src/engine/shaders.ts";
import { cut } from "../src/engine/squares.ts";
import { realWindows } from "../src/engine/windows.ts";

// 10 m from west to east and 14 m from south to north, 10 m high with a ridge along the middle and gutters at 6 m, or flat.
const house = (id = "w1", roof = 3, base = 0) => [20, base, roof, roof && 8, 0, 4, "#cdc3b1", "#8a4836", 1, id, 0, 0, 20, 0, 20, 28, 0, 28];
/** The south wall: a window at 1 m, a door at 4 m and a shop window at 6 m. It is made of brick. */
const south = [0, 0, 20, 0, 1, "#7d4a3a", 10, 30, 12, 15, 0, 40, 0, 10, 21, 1, 60, 1, 30, 25, 2];
/** Every corner of the drawn house: where it is, which bay it is in, and what the shader hears about it. */
const read = (g) => { const [p, w, b, c = []] = ["position", "aWall", "aBuild", "aPaint"].map((k) => g.attributes[k]?.array); return Array.from({ length: p.length / 3 }, (_, i) => ({ x: p[i * 3], up: p[i * 3 + 1], y: -p[i * 3 + 2], u: w[i * 2], v: w[i * 2 + 1], code: Math.floor(b[i * 4 + 1] / 4), kind: b[i * 4 + 1] % 4, facade: b[i * 4 + 2], red: c[i * 3] })); };
const draw = (fronts, parts = [house()], ground = () => 0) => read(partGeometry(parts, () => 2, ground, undefined, [], fronts));
const panes = (list) => list.filter((c) => c.code > 0 && c.facade === FACADE.glass), span = (list, k) => [Math.min(...list.map((c) => c[k])), Math.max(...list.map((c) => c[k]))].map((v) => Math.round(v * 100) / 100);

const isDoor = (c) => c.facade === FACADE.glass && c.code > 399;

test("a known wall shows its own windows, doors and shop windows, each where it is", () => {
  const all = draw({ w1: [south] }), on = panes(all).filter((c) => c.y < 0);
  const [window, door, shop] = [on.filter((c) => c.code === 15), on.filter(isDoor), on.filter((c) => c.code === 225)];
  assert.deepEqual([span(window, "x"), span(window, "up")], [[1, 2.2], [2.94, 4.5]], "a window has a sill under it");
  assert.deepEqual([span(door, "x"), span(door, "up")], [[4, 5], [0.14, 2.24]], "a step above the ground");
  assert.ok(door.every((c) => c.code % 100 === 21), "and it is as tall as it was found");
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

test("on a slope a shop window reaches down to the ground, a door stands on steps, and the windows stay where they are", () => {
  // A meter lower in the south than in the north, so the foot of the building is half a meter above the ground there.
  const drawn = panes(draw({ w1: [south] }, [house()], (x, z) => (z < -7 ? 1 : 0))).filter((c) => c.y < 0), [window, door, shop] = [[1, 2.2], [4, 5], [6, 9]].map(([from, to]) => span(drawn.filter((c) => c.x > from - 0.1 && c.x < to + 0.1), "up"));
  assert.deepEqual([window, door, shop], [[3.44, 5], [0.5, 2.6], [0.04, 3.1]]);
});

test("a front door shows how bright its leaf is, and one that nobody saw gets a likely one", () => {
  const leaf = (kind) => { const [c] = draw({ w1: [south.with(15, kind)] }).filter(isDoor); return 4 + ((Math.floor(c.code / 100) - 4) % 3); };
  assert.deepEqual([4, 5, 6].map(leaf), [4, 5, 6]);
  assert.ok([4, 5, 6].includes(leaf(1)));
});

test("steps lead up to a front door where the ground is lower, and where it falls away too far the door stands down there", () => {
  const stand = (fall) => { const all = draw({ w1: [south] }, [house()], (x, z) => (z < -7 ? 2 * fall : 0)); return { door: span(all.filter(isDoor), "up"), steps: all.filter((c) => c.facade === FACADE.plain && c.code === 1) }; }, { door, steps } = stand(0.5);
  assert.deepEqual([door, [...new Set(steps.map((c) => c.up))].filter((up) => up > 0).map((up) => up.toFixed(2)).sort()], [[0.5, 2.6], ["0.17", "0.33", "0.50"]]);
  const reach = (up) => -Math.min(...steps.filter((c) => Math.abs(c.up - up) < 0.01).map((c) => c.y));
  assert.ok(reach(1 / 6) > reach(1 / 3) && reach(1 / 3) > reach(0.5) && reach(0.5) > 0.4, "the lowest reaches out the farthest");
  assert.deepEqual([stand(1).door, stand(1).steps.length], [[0, 2.1], 0]);
});

test("some front doors have a small roof, but never across a window", () => {
  const roofs = (front) => Array.from({ length: 40 }, (_, group) => { const all = draw({ w1: [front] }, [house().with(8, group + 1)]), over = all.filter((c) => c.facade === FACADE.plain && c.code > 1); assert.equal(over.length > 0, all.find(isDoor).code > 699, "its door knows of it"); return over; }).filter((over) => over.length), some = roofs(south);
  assert.ok(some.length > 8 && some.length < 32);
  assert.ok(some.every((over) => span(over, "up")[0] > 2.24 && span(over, "x")[0] < 4 && span(over, "x")[1] > 5));
  assert.deepEqual(roofs([...south, 42, 24, 8, 12, 0]), []);
});

test("a front door leaves room for the window above it and for the door beside it", () => {
  const above = [0, 0, 20, 0, 1, "", 40, 0, 10, 21, 4, 40, 22, 10, 12, 0], up = (code) => span(draw({ w1: [above] }).filter((c) => c.facade === FACADE.glass && (code ? c.code === 12 : c.code > 399)), "up");
  assert.ok(up(false)[1] < up(true)[0], "it would stand a step higher without the window");
  const pair = [0, 0, 20, 0, 1, "", 30, 0, 10, 21, 4, 43, 0, 10, 21, 5], sets = Array.from({ length: 12 }, (_, group) => draw({ w1: [pair] }, [house().with(8, group + 1)], (x, z) => (z < -7 ? 0.6 : 0)).filter((c) => c.facade === FACADE.plain && c.y < 0));
  assert.ok(sets.some((all) => all.some((c) => c.code > 1)));
  for (const all of sets) assert.ok(new Set(all.filter((c) => c.code > 1).map((c) => c.code)).size < 2, "roofs of one house look the same");
  for (const all of sets) assert.ok(all.filter((c) => c.code > 1 && c.x > 3.9 && c.x < 4.4).every((c) => Math.abs(c.x - 4.15) < 0.01), "they meet halfway");
});

test("a hall with a flat roof shows its own windows too", () => {
  const block = (fronts) => read(buildingGeometry({ stadiums: [], buildings: [["w1", 20, 0, 0, 20, 0, 20, 28, 0, 28]] }, () => 0, () => 2, undefined, undefined, false, fronts)), all = block({ w1: [south] }), on = panes(all);
  assert.deepEqual([(c) => c.code === 15, isDoor, (c) => c.code === 225].map((is) => span(on.filter(is), "x")), [[1, 2.2], [4, 5], [6, 9]]);
  assert.ok(on.every((c) => c.y < 0 && c.kind === 2));
  const walls = (list) => list.filter((c) => c.v >= 0 && c.y >= 0 && c.facade !== FACADE.plain), bare = walls(all).filter((c) => c.code);
  assert.deepEqual([bare.length, span(bare, "x"), span(bare, "y")], [4, [0, 10], [0, 0]], "the wall behind them is drawn without any");
  assert.deepEqual(walls(all).filter((c) => !c.code && c.y > 0), walls(block({})).filter((c) => c.y > 0), "and the others keep theirs");
});

test("what the shader hears survives being packed", () => {
  const all = [15, 99, 225, 299, 325, 399, 421, 590, 690], g = partGeometry([house("w1", 0)], () => 3, () => 0, undefined, [], { w1: [[0, 0, 20, 0, 1, "", ...all.flatMap((c, i) => [i * 11, 0, 8, c % 100, Math.floor(c / 100)])]] });
  const codes = (of) => [...new Set(of)].sort((a, b) => a - b), before = codes(read(g).filter((c) => c.code > 3).map((c) => c.code));
  compact(g);
  const turn = g.attributes.aTurn.array, packed = Array.from({ length: turn.length / 4 }, (_, i) => Math.floor((turn[i * 4 + 3] >> 3) / 4));
  // Front doors under a small roof have a number of their own.
  assert.deepEqual(codes(before.map((c) => (c > 699 ? c - 300 : c))), all);
  assert.deepEqual(codes(packed.filter((c) => c > 3)), before);
});

test("a known wall goes with the square of its house, and not with what everybody loads first", () => {
  const { base, rows } = cut({ buildings: [["w3", 20, 0, 0, 20, 0, 20, 28, 0, 28]], parts: [house(), house("w2")], models: [], fronts: { w1: [south], w3: [south] } }, [51.8, 8.1]);
  assert.equal(base.fronts, undefined);
  assert.deepEqual(Object.assign({}, ...Array.from(rows.values(), (r) => r.f)), { w1: [south], w3: [south] });
});

test("real windows come square by square once someone is close, and those far behind make way again", async () => {
  // Squares of 100 m, 1 km apart along a line to the east, on ground 80 m up.
  const done = [], files = new Set(), windows = realWindows(async (key) => { files.add(key); if (key === broken) throw new Error("offline"); return `file ${key}`; }, () => 80, () => void shown++);
  let broken = null, shown = 0;
  for (let n = 0; n < 20; n++) windows.add({ key: `${n}`, box: [n * 2000, 0, n * 2000 + 200, 200], high: 10 }, async (text) => void done.push([n, text]));
  const look = async (x, up = 85, sharp = 1700) => { for (let i = 0; i < 6; i++) { windows.follow(new Vector3(x, up, -50), sharp); await new Promise((r) => setTimeout(r)); } };
  await look(550);
  assert.deepEqual(done.splice(0), [], "nobody is close");
  await look(50, 600);
  assert.deepEqual(done.splice(0), [], "the way down counts too");
  await look(420, 85, 1000);
  assert.deepEqual(done.splice(0), [], "on a coarse screen single panes show only from closer");
  await look(420);
  assert.deepEqual([done.splice(0), shown], [[[0, "file 0"]], 1], "and the page hears of it");
  await look(420);
  assert.deepEqual(done.splice(0), [], "each square gets them once");
  broken = "1";
  await look(1050);
  broken = null;
  await look(1050);
  assert.deepEqual([done.splice(0), files.has("1")], [[], true], "a file that didn't come leaves the guessed windows, and isn't asked for again at once");
  for (let n = 2; n < 17; n++) await look(n * 1000);
  assert.deepEqual(done.splice(0).map(([n, text]) => [n, Boolean(text)]), Array.from({ length: 15 }, (_, i) => [i + 2, true]), "sixteen may have them");
  await look(17_000);
  assert.deepEqual(done.splice(0), [[17, "file 17"], [0, undefined]], "then the farthest gets the guessed ones back");
  await look(0);
  assert.deepEqual(done.splice(0), [[0, "file 0"], [17, undefined]], "and its own again when somebody returns");
});

test("a file that never comes doesn't hold up the others", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const done = [], windows = realWindows((key) => (key === "0" ? new Promise(() => {}) : Promise.resolve("file")), () => 0), rest = () => new Promise((r) => setImmediate(r));
  for (const key of ["0", "1"]) windows.add({ key, box: [0, 0, 200, 200], high: 10 }, async () => void done.push(key));
  const look = async () => { windows.follow(new Vector3(50, 5, -50), 1700); await rest(); };
  await look();
  await look();
  assert.deepEqual(done, []);
  t.mock.timers.tick(20_000);
  await rest();
  await look();
  assert.deepEqual(done, ["1"]);
});

test("the check names walls that aren't on the map, and windows that don't fit", () => {
  const about = { sources: [{ name: "Photos", license: "CC0-1.0" }] }, file = (...walls) => ({ source: "Photos", license: "CC0-1.0", read: "2026-12-30", walls: { w1: walls } });
  const on = (...parts) => standingOn({ parts }), said = (...walls) => checkFronts(file(...walls), about, on(house())).join("\n");
  assert.equal(said(south), "");
  const block = standingOn({ buildings: [["w1", 20, 0, 0, 20, 0, 20, 28, 0, 28]] }), plain = south.with(5, "");
  assert.deepEqual(checkFronts(file(plain), about, block), [], "a plain block can have them too");
  assert.match(checkFronts(file(south), about, block).join("\n"), /takes its colors from its number/);
  assert.match(said([0, 0, 21, 0, ...south.slice(4)]), /wall 1 of w1 isn't on the map/);
  assert.match(said([0, 0, 20, 0, 1, "", 95, 10, 10, 10, 0]), /window 1 on wall 1 of w1 doesn't fit/);
  assert.match(said([0, 0, 20, 0, 1, "", 10, 10, 10, 10]), /five numbers/);
  assert.match(said([...south, 45, 28, 9, 20, 4]), /window 4 on wall 1 of w1 is a front door above the ground/);
  assert.match(said([...south, 45, 20, 9, 20, 0]), /window 4 on wall 1 of w1 lies over window 2/);
  assert.match(said([0, 0, 20, 0, 4, "red"]), /made of/);
  assert.match(checkFronts({ ...file(south), source: "Others" }, about, on(house())).join(), /credit it/);
  assert.match(checkFronts(file(south), about, on(house("w1", 3, 4))).join(), /isn't on the map/, "a section above the ground has none");
  const before = [20, 0, 3, 8, 0, 4, "", "", 1, "w1", 0, 0, 0, -2, 20, -2, 20, 0];
  assert.match(checkFronts(file(south), about, on(house(), before)).join(), /window 1 on wall 1 of w1 is hidden/);
  assert.deepEqual(checkFronts(file(south), about, on(house(), [4, ...before.slice(1)])).filter((l) => l.includes("window 1 ")), [], "a low section in front hides only what is as low");
});
