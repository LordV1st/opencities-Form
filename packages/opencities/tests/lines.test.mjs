import assert from "node:assert/strict";
import { test } from "node:test";
import { metersFrom } from "../src/builder/geo.mjs";
import { cutOf, freeOf, kindOf, LOOKS, mappedOn, packed, unpacked } from "../src/builder/lines.mjs";
import { thingsWith } from "../src/builder/extras.mjs";
import { checkLines } from "../src/check.mjs";
import { thingsOf } from "../src/engine/explore/things.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { FENCES } from "../src/engine/fences.ts";
import { HEDGES } from "../src/engine/hedge-kinds.ts";
import { hedgeShell } from "../src/engine/hedge-shapes.ts";
import { flightOf } from "../src/engine/steps.ts";

const CENTER = [51.8256, 8.1443], KX = 111320 * Math.cos((CENTER[0] * Math.PI) / 180), earth = (x, y) => [CENTER[0] + y / 111320, CENTER[1] + x / KX];
const line = (id, kind, tall, ...spots) => [id, kind, tall, ...packed(spots.map(([x, y]) => earth(x, y)))];
const file = (...lines) => ({ source: "OpenStreetMap contributors", license: "ODbL-1.0", read: "2027-01-01", skip: {}, lines });
const bare = { scene: { buildings: [], parts: [], models: [] }, paving: null, extras: [], center: CENTER };
const spotsOf = (t) => t.line.map((p) => metersFrom(CENTER)(p).map(Math.round));

test("every kind of line can be drawn", () => {
  for (const [name, { list, kind }] of Object.entries(LOOKS)) assert.ok(list === "steps" || Object.hasOwn(list === "fences" ? FENCES : HEDGES, kind), name);
  assert.deepEqual([{ highway: "steps" }, { highway: "steps", tunnel: "yes" }, { barrier: "guard_rail" }, { barrier: "fence", sport: "equestrian" }].map((tags) => kindOf({ id: 1, tags }, false)), ["steps", null, "guard", "paddock"]);
  assert.deepEqual([{ layer: "1" }, { bridge: "yes" }, { layer: "-1" }, { bridge: "no" }].map((more) => kindOf({ id: 1, tags: { barrier: "wall", wall: "noise_barrier", ...more } }, false)), [null, null, "noise", "noise"], "a wall on a bridge would climb down to the ground below");
  const fence = (more, open = false) => kindOf({ id: 1, tags: { barrier: "fence", ...more } }, open);
  assert.deepEqual([fence({ fence_type: "chain_link", material: "metal" }), fence({ fence_type: "barbed_wire", material: "metal" }), fence({ fence_type: "wood" }), fence({ material: "wood" }, true), fence({ fence_type: "railing" }), fence({ landuse: "meadow" }), fence({})], ["fence", "pasture", "boards", "paddock", "railing", "pasture", "fence"]);
});
test("lines keep their spots when they are packed", () => {
  const spots = [[51.825601, 8.1443], [51.8257, 8.144123], [51.82, 8.15]];
  assert.deepEqual(unpacked(packed(spots)), spots);
});
test("a line stays out of houses, of what somebody drew by hand, and of what skip names", () => {
  const fence = line("w1", "fence", 12, [-40, 0], [40, 0]), house = { ...bare.scene, buildings: [["w9", 20, -20, -20, 20, -20, 20, 20, -20, 20]] };
  const split = mappedOn(file(fence), { ...bare, scene: house }).fences.map(spotsOf);
  assert.equal(split.length, 2);
  assert.ok(split.flat().every(([x]) => Math.abs(x) >= 9), JSON.stringify(split));
  const hand = [{ fences: [{ line: [earth(-40, 1), earth(40, 1)] }] }];
  assert.equal(mappedOn(file(fence), { ...bare, extras: hand }).fences.length, 0);
  assert.equal(mappedOn({ ...file(fence), skip: { w1: "A model draws it." } }, bare).fences.length, 0);
  assert.deepEqual(mappedOn(file(fence), bare).fences.map((f) => [f.kind, f.tall]), [[LOOKS.fence.kind, 1.2]]);
});
test("a flight of steps is drawn whole or not at all", () => {
  const house = { ...bare.scene, buildings: [["w9", 20, -20, -20, 20, -20, 20, 20, -20, 20]] }, steps = line("w2", "steps", 0, [-20, 0], [-5, 0]);
  assert.equal(mappedOn(file(steps), { ...bare, scene: house }).steps.length, 0);
  assert.equal(mappedOn(file(steps), bare).steps.length, 1);
  assert.equal(mappedOn(file(line("w2", "steps", 0, [-30, 0], [30, 0])), { ...bare, scene: house }).steps.length, 0, "both ends are free, and a house is in between");
  assert.equal(mappedOn(file(steps), { ...bare, extras: [{ steps: [{ line: [earth(-20, 1), earth(-5, 1)], wide: 4 }] }] }).steps.length, 0, "somebody measured it");
});
test("an outline that clears old things takes the lines in it away too", () => {
  const made = mappedOn(file(line("w1", "fence", 0, [-40, 0], [40, 0])), { ...bare, extras: [{ clear: { things: [[earth(-10, -5), earth(10, -5), earth(10, 5), earth(-10, 5)]] } }] }).fences.map(spotsOf);
  assert.deepEqual(made.map((l) => l.map(([x]) => x)), [[-40, -10], [10, 40]]);
});
test("mapped lines join those that were added by hand", () => {
  const made = thingsWith({ signs: [] }, [mappedOn(file(line("w1", "pasture", 0, [0, 0], [10, 0]), line("w2", "steps", 0, [0, 5], [9, 5]), line("w3", "thicket", 0, [0, 20], [90, 20])), bare)], CENTER);
  assert.deepEqual(made.fences, [[Object.keys(FENCES).indexOf("strands"), LOOKS.pasture.tall * 10, 0, 0, 100, 0]]);
  assert.deepEqual(made.steps, [[LOOKS.steps.wide * 10, 0, 50, 90, 50]]);
  assert.equal(made.shrubs.length, 3, "a long thicket is cut, so that only the near ones are made");
});
test("pieces of a long line reach into each other, and none gets lost at a corner", () => {
  const pieces = cutOf([[0, 0], [50, 0], [50, 45]], 40, 1);
  assert.ok(pieces.every((p, i) => !i || Math.hypot(p[0][0] - pieces[i - 1].at(-1)[0], p[0][1] - pieces[i - 1].at(-1)[1]) < 2.01));
  assert.deepEqual([pieces[0][0], pieces.at(-1).at(-1)], [[0, 0], [50, 45]]);
  assert.deepEqual([...freeOf([[0, 0], [30, 0]], () => true)], [[[0, 0], [30, 0]]]);
});
test("a file with a slip in it is refused", () => {
  const about = { center: CENTER, reach: 500, sources: [{ name: "OpenStreetMap contributors", license: "ODbL-1.0" }] }, good = line("w1", "fence", 12, [0, 0], [10, 0]);
  assert.deepEqual(checkLines(file(good), about), []);
  for (const bad of [[...good.slice(0, 1), "moat", ...good.slice(2)], line("w1", "fence", 12, [0, 0], [9000, 0]), ["a", ...good.slice(1)], good.slice(0, 5), null]) assert.equal(checkLines(file(bad), about).length, 1, JSON.stringify(bad));
  assert.equal(checkLines({ ...file(good), skip: { w1: "" } }, about).length, 1);
});

test("steps climb with the ground, end on top of it, and no ground shows through them", () => {
  // Level for 2 m, then up 3 m over 6 m, and with a slope to one side.
  const ground = (x, z) => Math.min(3, Math.max(0, (x - 2) / 2)) + z * 0.2, up = flightOf([[0, 0], [10, 0]], 2, ground), down = flightOf([[10, 0], [0, 0]], 2, ground);
  assert.equal(up.length, 18);
  assert.ok(up.every((t, i) => !i || (t.top > up[i - 1].top && t.x > up[i - 1].x)));
  for (const t of up) for (const a of [-0.45, 0, 0.45]) for (const b of [-0.5, 0.5]) assert.ok(t.top > ground(t.x + t.deep * a, t.z + t.wide * b) - 0.03, JSON.stringify(t));
  assert.deepEqual(down.map((t) => t.top.toFixed(3)).sort(), up.map((t) => t.top.toFixed(3)).sort(), "the same from its other end");
  const over = (x) => (x < 6 ? x / 2 : 3 - (x - 6) * 0.43), both = flightOf([[0, 0], [12, 0]], 2, over);
  for (const t of both) assert.ok(t.top - over(t.x) < 0.5, `over a bank: ${JSON.stringify(t)}`);
  assert.ok(both.length > 30);
  assert.ok(flightOf([[0, 0], [4, 0], [12, 0]], 2, (x) => -over(x)).every((t) => t.top + over(t.x) < 0.5), "through a hollow");
  assert.deepEqual(flightOf([[0, 0], [10, 0]], 2, () => 4), [], "flat ground has no steps");
});
test("people can't walk through a fence, also far from its ends, and get over a low one with a jump", () => {
  const things = thingsOf(() => 0, roadsOf([]));
  things.fix([{ x: -4, z: 0, r: 0.15, tall: 1.2, to: { x: 4, z: 0 } }]);
  for (const x of [-3.9, 0, 2.5]) { const at = { x, y: 0, z: -2 }; for (let i = 0; i < 60; i++) { at.z += 0.1; things.push(at, 0.35, 1.8); } assert.ok(at.z < 0, `${x}: ${at.z}`); }
  assert.equal(things.push({ x: 0, y: 1.3, z: 0 }, 0.35, 1.8), false);
  const past = { x: 4.6, y: 0, z: 0 }; assert.equal(things.push(past, 0.35, 1.8), false);
});
test("tall thickets have a coarser skin, without a hole or a corner that isn't a number", () => {
  const kind = HEDGES.wild, skin = (tall, long) => hedgeShell({ kind: 0, wide: 2.4, tall, loose: true, line: [[0, 0], [long, long / 3]] }, kind, () => 0);
  assert.ok(skin(2.6, 40).feet.length < skin(1.5, 40).feet.length * 1.1);
  for (let long = 1; long < 40; long += 0.37) assert.ok(skin(2.6, long).spots.every(Number.isFinite), `${long}`);
});
