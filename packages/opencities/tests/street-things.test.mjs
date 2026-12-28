import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { FENCES } from "../src/engine/fences.ts";
import { townsIn } from "../src/builder/records.mjs";
import { compass, lotsOf, onLine, thingsOf } from "../src/builder/street-things.mjs";
import { checkParking, checkStreetThings } from "../src/check.mjs";
import { parkingOf } from "../src/engine/parking.ts";
import { faceOf, SIGNS } from "../src/engine/street-signs.ts";
import { SHAPES } from "../src/engine/street-thing-shapes.ts";

const road = (id, line, tags = {}) => ({ id, tags: { highway: "residential", ...tags }, line, nodes: line.map((_, i) => id * 100 + i) });
const node = (id, at, tags) => ({ id, at, tags });
/** A street from west to east, 5.5 m wide. */
const east = (tags) => road(1, [[-300, 0], [0, 0], [300, 0]], tags);
const home = (x, y) => [[x, y], [x + 8, y], [x + 8, y + 8], [x, y + 8]];
const homes = [-200, -150, -100, -50, 0, 50, 100, 150, 200].flatMap((x) => [home(x, 12), home(x, -20)]);
const signsOf = (more) => thingsOf({ roads: [east()], nodes: [], ...more }).signs;

test("a direction is a compass direction", () => {
  assert.deepEqual([[0, 1], [1, 0], [0, -1], [-1, 0]].map(compass), [0, 90, 180, 270]);
  assert.deepEqual(onLine([10, 4], [[0, 0], [20, 0]]), { off: 4, at: [10, 0], way: [1, 0], s: 10 });
});

test("a lamp keeps its spot and points at its street", () => {
  const { lamps, usual } = thingsOf({ roads: [east({ lit: "yes", name: "A" })], nodes: [node(1, [0, 5], { highway: "street_lamp" })], homes, heights: { n1: 5.2 } });
  assert.deepEqual(lamps, [[0, 5, 180, 5]]);
  assert.ok(usual.length > 5 && usual.every(([x]) => Math.abs(x) >= 47), "usual lamps stay away from a real one");
  assert.ok(usual.every(([, y, turn]) => Math.abs(y) > 2.75 && (y > 0 ? turn === 180 : turn === 0)), "they stand beside the street and look at it");
});

test("a street without light, or out in the fields, gets no lamps", () => {
  assert.equal(thingsOf({ roads: [east({ lit: "no" })], nodes: [], homes }).usual.length, 0);
  assert.equal(thingsOf({ roads: [east()], nodes: [] }).usual.length, 0);
  assert.ok(thingsOf({ roads: [east({ lit: "yes" })], nodes: [] }).usual.length > 5);
});

test("a sign beside the street looks at those who have it on their right", () => {
  // Traffic to the east has the south on its right, so a sign there looks west.
  assert.deepEqual(signsOf({ nodes: [node(1, [20, -4], { traffic_sign: "DE:274-70" })] }), [[20, -4, 270, "274-70"]]);
  assert.deepEqual(signsOf({ nodes: [node(1, [20, 4], { traffic_sign: "maxspeed", maxspeed: "50" })] }), [[20, 4, 90, "274-50"]]);
  assert.deepEqual(signsOf({ nodes: [node(1, [20, 4], { traffic_sign: "DE:250,1020-30", direction: "200" })] }), [[20, 4, 200, "250", "1020-30"]]);
});

test("a sign that can't be drawn, or whose side nobody knows, is left out", () => {
  assert.deepEqual(signsOf({ nodes: [node(1, [20, 4], { traffic_sign: "DE:252" }), node(2, [30, 4], { traffic_sign: "city_limit" }), node(3, [40, 4], { traffic_sign: "DE:310" })] }), []);
  assert.deepEqual(signsOf({ nodes: [node(101, [0, 0], { traffic_sign: "DE:274-70" })] }), []);
});

test("give way and stop move from the middle of the street to its right edge", () => {
  const side = road(2, [[0, -80], [0, -10], [0, 0]]), roads = [east(), side];
  const [sign] = thingsOf({ roads, nodes: [node(201, [0, -10], { highway: "give_way", direction: "forward" })] }).signs;
  assert.deepEqual(sign.slice(2), [180, "205"]); assert.ok(Math.abs(sign[0] - 3.45) < 0.01 && sign[1] <= -10);
  const [stop] = thingsOf({ roads, nodes: [node(201, [0, -10], { highway: "stop" })] }).signs;
  assert.equal(stop[3], "206");
});

test("a town sign on the street speaks to those who drive in", () => {
  const [sign] = thingsOf({ roads: [east()], homes: homes.filter(([[x]]) => x > 20), nodes: [node(101, [0, 0], { traffic_sign: "city_limit", name: "Oelde" })], towns: townsIn([51.8256, 8.1443]) }).signs;
  assert.deepEqual(sign.slice(2), [270, "310|Oelde|Kreis Warendorf"]); assert.ok(sign[1] < 0);
  assert.deepEqual(signsOf({ nodes: [node(1, [20, 4], { traffic_sign: "DE:310", name: "Ahlen" })] }).map((s) => s[3]), ["310|Ahlen"]);
});

test("every way into a roundabout has its two signs", () => {
  const ring = { id: 9, tags: { highway: "tertiary", junction: "roundabout" }, line: [[15, 0], [0, 15], [-15, 0], [0, -15], [15, 0]], nodes: [1, 2, 3, 4, 1] }, arm = { id: 8, tags: { highway: "tertiary" }, line: [[100, 0], [15, 0]], nodes: [7, 1] }, out = { id: 7, tags: { highway: "tertiary", oneway: "yes" }, line: [[-15, 0], [-100, 0]], nodes: [3, 6] };
  const { signs } = thingsOf({ roads: [ring, arm, out], nodes: [] });
  assert.equal(signs.length, 1, "nobody drives in where the way is one-way out"); assert.deepEqual(signs[0].slice(2), [90, "205", "215"]);
  assert.ok(signs[0][0] > 20 && signs[0][1] > 3, "on the right of those who drive west");
});

test("a crossing with stripes has a sign on both sides", () => {
  const signs = signsOf({ zebras: [[[0, -2.7], [0, 2.7]]] });
  assert.deepEqual(signs.map((s) => s.slice(2)).sort(), [[270, "350"], [90, "350"]]);
  assert.ok(signs.every(([x, y, turn]) => (turn === 270 ? y < 0 && x < 0 : y > 0 && x > 0)), "each before the stripes, on the right");
});

test("benches look at the path, and those of a bus stop are left to the stop", () => {
  const path = road(3, [[-50, 40], [50, 40]], { highway: "footway" }), nodes = [node(1, [0, 43], { amenity: "bench", backrest: "yes" }), node(2, [30, 43], { amenity: "bench", direction: "NW", backrest: "no" }), node(3, [-40, 43], { amenity: "bench" })];
  assert.deepEqual(thingsOf({ roads: [path], nodes, stops: [{ at: [-42, 41], bench: true }] }).benches, [[0, 43, 180, 1], [30, 43, 315, 0]]);
  assert.equal(thingsOf({ roads: [path], nodes, skip: { n1: "drawn in a model" } }).benches.length, 2);
});

test("lots below the ground stay out, and the others say what they are paved with", () => {
  const line = [[0, 0], [10, 0], [10, 10], [0, 0]], lots = lotsOf([{ line, tags: { surface: "asphalt" } }, { line, tags: { parking: "underground" } }, { line, tags: { surface: "grass_paver" } }, { line, tags: {} }]);
  assert.deepEqual(lots.map((l) => l.surface), [1, 4, 0]);
});

test("the lines between cars are painted where they lie, and only up close", () => {
  const p = parkingOf({ rows: [[12, 1000, -1000, 0, 50, 25, -50, 0, 50]] }), calls = [], pen = new Proxy({}, { get: (_, k) => (...a) => calls.push([k, ...a]), set: (_, k, v) => (calls.push([k, v]), true) });
  const [layer] = p.on({ west: 90, north: 90, size: 0.1 }, 512);
  layer.draw(pen);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`), moves = calls.filter(([k]) => k === "moveTo" || k === "lineTo");
  assert.equal(moves.length, 4); [[100, 100], [100, 50], [125, 100], [125, 50]].forEach(([x, y], i) => { near(moves[i][1], x); near(moves[i][2], y); });
  assert.deepEqual(p.on({ west: 90, north: 90, size: 1.6 }, 512), []); assert.deepEqual(p.on({ west: 900, north: 90, size: 0.1 }, 512), []);
});

test("lines between parked cars also lie under someone's feet, and nothing grows over them", () => {
  const { floor } = parkingOf({ rows: [[12, 1000, -1000, 0, 50, 25, -50, 0, 50]] }), strokes = [], pen = { beginPath() {}, moveTo() {}, lineTo() {}, setLineDash() {}, stroke() { strokes.push([this.strokeStyle, this.lineWidth, this.globalCompositeOperation]); } };
  assert.equal(floor({ west: 500, north: 500, size: 0.05 }, 256), null);
  const { made, laid } = floor({ west: 96, north: 92, size: 0.05 }, 256);
  made(pen); laid(pen);
  // They are added to what the ground is made of, so asphalt stays asphalt.
  assert.deepEqual(strokes.map(([color, , how]) => [color, how]), [["#fff", "lighter"], ["#fff", "lighter"], ["#0f0", "lighter"], ["#0f0", "lighter"]]);
  assert.ok(strokes.every(([, wide]) => Math.abs(wide - 2.4) < 1e-9));
  assert.equal(pen.globalCompositeOperation, "source-over");
  // Where the photo hides part of a line, only the walker sees all of it.
  const both = parkingOf({ rows: [[12, 1000, -1000, 0, 20]], whole: [[12, 1000, -1000, 0, 50, 25, -50, 0, 50]] }), count = (draw) => { let n = 0; draw({ ...pen, stroke() { n++; } }); return n; };
  assert.deepEqual([count(both.on({ west: 90, north: 90, size: 0.1 }, 512)[0].draw), count(both.floor({ west: 90, north: 90, size: 0.05 }, 512).made)], [1, 2]);
});

test("a speed limit keeps its number and a town sign its words", () => {
  assert.deepEqual(faceOf("274-70"), ["274", ["70"]]); assert.deepEqual(faceOf("274.1"), ["274.1", []]); assert.deepEqual(faceOf("310|Oelde|Kreis Warendorf"), ["310", ["Oelde", "Kreis Warendorf"]]);
  assert.ok(Object.values(SIGNS).every(({ size: [w, h] }) => w > 0 && h > 0));
});

test("every shape is light, stands on the ground and has what the shader needs", () => {
  for (const [name, make] of Object.entries(SHAPES)) {
    const g = make(), n = g.attributes.position.count;
    assert.ok(n / 3 < 900, `${name} has ${n / 3} triangles`);
    for (const [k, size] of [["aColor", 3], ["aPart", 1], ["aLift", 1], ["uv", 2], ["normal", 3]]) { assert.equal(g.attributes[k]?.count, n, `${name} ${k}`); assert.equal(g.attributes[k].itemSize, size); }
    g.computeBoundingBox();
    // Signs and the panels of fences hang on posts of their own.
    if (name !== "face" && !FENCES[name]) assert.ok(g.boundingBox.min.y <= 0.02 && g.boundingBox.min.y > -0.5, `${name} starts at ${g.boundingBox.min.y}`);
  }
  const lamp = SHAPES.armLamp(); lamp.computeBoundingBox();
  assert.ok(lamp.boundingBox.max.z > 1.2 && lamp.boundingBox.max.z < 1.6 && lamp instanceof THREE.BufferGeometry);
});

test("the checks find what is wrong", () => {
  const about = { reach: 6000, sources: [{ name: "Map", license: "ODbL-1.0" }] }, head = { source: "Map", license: "ODbL-1.0", read: "2026-12-27" }, lists = Object.fromEntries(["lamps", "usual", "benches", "tables", "bins", "letters", "bollards", "guides", "boards", "signs", "signals"].map((k) => [k, []]));
  const good = { ...head, skip: { n1: "drawn in a model" }, ...lists, lamps: [[10, 20, 90, 4.5]], signs: [[10, 20, 0, "205", "215"]] };
  assert.deepEqual(checkStreetThings(good, about), []);
  for (const [more, says] of [[{ source: "Other" }, /credit/], [{ lamps: [[10, 20, 360, 4.5]] }, /direction/], [{ lamps: [[10, 90000, 0, 4.5]] }, /off the map/], [{ lamps: [[10, 20, 0, 40]] }, /40 m/], [{ signs: [[1, 2, 0, "999"]] }, /can't be drawn/], [{ skip: { n1: "" } }, /skip/], [{ bins: undefined }, /lists/], [{ lamps: [[10, 20, 90, 4.5, 9]] }, /lamp of a kind/], [{ hedges: [[99, 10, 8, 0, 0, 10, 10]] }, /hedges/], [{ fences: [[0, 10, 0, 0, 10]] }, /fences/], [{ barriers: [[10, 0, 0, 10]] }, /barriers/], [{ bushes: [[1, 2, 99, 10, 10, 0]] }, /bushes/]]) assert.match(checkStreetThings({ ...good, ...more }, about)[0], says);
  const parking = { ...head, lots: [[1, 0, 0, 10, 0, 0, 10]], rows: [[12, 0, 0, 0, 50, 25, -50, 0, 50]] };
  assert.deepEqual(checkParking(parking, about), []);
  for (const [more, says] of [[{ lots: [[7, 0, 0, 10, 0, 0, 10]] }, /paving/], [{ rows: [[12, 0, 0, 0, 50]] }, /two lines/], [{ rows: [[12, 90000, 0, 0, 50, 25, -50, 0, 50]] }, /rows/]]) assert.match(checkParking({ ...parking, ...more }, about)[0], says);
});
