import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { buildRails, carShape, lineOf } from "../src/engine/rails.ts";
import { LOOKS, shapeOf } from "../src/engine/rail-parts.ts";
import { secondsIn } from "../src/engine/bus-times.ts";
import { timeline } from "../src/engine/timetable.ts";
import { checkRails } from "../src/check.mjs";

const near = (a, b, by = 0.01) => assert.ok(Math.abs(a - b) < by, `${a} isn't ${b}`);
// A straight track 1 km to the east, with a tunnel in its middle and a stop at 300 m.
const small = () => ({
  period: 120, cars: { end: { long: 20, paint: ["#ffffff", "#2b8fd0", "#1f4f9e", "#c9ced2"], nose: 2 } }, trains: { short: { cars: ["end", "-end"], speed: 20 } },
  tracks: [[0, 0, 0, 0, 10000, 0, 0], [2, 0, 500, 100, 1000, 0, 0]], platforms: [[2500, 20, 8, 1000, 0, 0, 0, 40, 0, -1000, 0, 0]], roofs: [[2500, 20, 50, 1000, 0, 0, 0, 40, 0, -1000, 0, 0]], masts: [100, 30, 0, 0],
  routes: [{ name: "a", line: [0, 0, 0, 10000, 0, 0], long: 1000, speed: 20, stops: [[300, 30]], hidden: [[500, 700]] }], trips: [[0, "short", 0]],
});
const build = (data) => buildRails(data, () => 0, { defines: {}, uniforms: {} }, async () => {});

test("a train slows down for its stop, waits there with its middle at the platform's, and leaves the map", () => {
  const { total, at } = timeline({ long: 1000, stops: [[300, 30]] }, 40, 20);
  near(at(0), 0); near(at(total), 1040);
  let still = 0;
  for (let t = 0; t < total; t += 0.5) { const v = (at(t + 0.5) - at(t)) / 0.5; assert.ok(v >= -1e-6 && v <= 20.001); if (v < 1e-6) { still += 0.5; near(at(t), 320); } }
  near(still, 30, 1);
});
test("a train starts and ends at the buffers of a terminus", () => {
  const { total, at } = timeline({ long: 1000, stops: [], starts: true, ends: true }, 40, 20);
  near(at(0), 40); near(at(total), 1000); assert.ok(at(1) - at(0) < 1);
});
test("lines are read as changes in decimeters, with north toward -z", () => assert.deepEqual(lineOf([10, 20, 30, 10, 0, -10]).map(({ x, y, z }) => [x, y, z]), [[1, 3, -2], [2, 2, -2]]));
test("a car has its length, and its nose is in front", () => {
  const p = carShape({ long: 26, nose: 6, paint: [] }).attributes.position.array; let front = 0, back = 0, wide = 0;
  for (let i = 0; i < p.length; i += 3) { front = Math.max(front, p[i + 2]); back = Math.min(back, p[i + 2]); if (p[i + 2] > 12.99) wide = Math.max(wide, p[i]); }
  near(front, 13); near(back, -13); assert.ok(wide < 1);
});
test("trains move with the clock, and nothing shows inside a tunnel", async () => {
  const rails = await build(small()), where = (t) => { rails.clock(t); return rails.trains.map((q) => q.x); }, { at } = timeline(small().routes[0], 41.2, 20);
  near(where(30)[0], at(30) - 30.6);
  for (let t = 0; t < 120; t += 1) for (const x of where(t)) assert.ok(x < 514 || x > 686, `a car shows at ${x} m`);
  assert.deepEqual(where(10), where(10 + 120));
  rails.clock(0); rails.update(5); near(rails.clock(), 5);
  rails.dispose();
});
test("Warsaw's railways pass the check, and mistakes are named", () => {
  const warsaw = JSON.parse(readFileSync(new URL("../../../places/pl/warsaw/rails.json", import.meta.url), "utf8"));
  assert.deepEqual(checkRails(warsaw), []); assert.deepEqual(checkRails(small()), []);
  assert.match(checkRails({ tracks: [[7, 1, 2, 3]] })[0], /tracks must be/);
  assert.match(checkRails({ ...small(), trips: [[4, "short", 0]] })[0], /a trip needs/);
  assert.match(checkRails({ ...small(), trains: { short: { cars: ["none"], speed: 20 } } })[0], /train short/);
});
test("no two trains in Warsaw are ever in the same place", async () => {
  const rails = await build(JSON.parse(readFileSync(new URL("../../../places/pl/warsaw/rails.json", import.meta.url), "utf8")));
  for (let t = 0; t < 420; t += 3) { rails.clock(t); const all = rails.trains; for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { const [a, b] = [all[i], all[j]], d = Math.hypot(a.x - b.x, a.z - b.z); assert.ok(d > 2.5 || Math.abs(a.y - b.y) > 3, `${a.name} and ${b.name} meet at ${t} s, ${a.x}, ${a.z}`); } }
  rails.dispose();
});
/** The same line with a bridge that a shape draws, a mast, a platform to stand on, and trains that keep to a clock. */
const drawn = () => ({
  ...small(), period: 86400, timeZone: "Europe/Berlin", tracks: [[0, 0, 0, 0, 10000, 0, 0], [3, 0, 80, 0, 1000, 0, 0], [4, 10000, 0, 0, 200, 0, 0]], masts: [], wires: [[0, 0, 0, 600, 0, 0, 600, 0, 0]],
  floors: [[[100, 20, 10, 100, 0, 0, 0, 40, 0, -100, 0, 0], [120, 30, 0, 20, 0, 0, 0, 20, 0, -20, 0, 0]]],
  paints: ["#808080", "#cccccc slabs", "#b8ced2 pane"], shapes: { mast: { to: 500, shade: true, parts: [[0, 0, 0, 0, 0, 0, 0, 800, 30, 30], [1, 1, -50, 0, -50, -50, 50, -50, 50, 50, -50, 50]] }, pane: { parts: [[2, 2, 0, 0, 0, 100, 0, 0, 100, 0, 200, 0, 0, 200]] } }, things: { mast: [1000, 300, 0, 0, 6000, 0, 0, 900], pane: [0, 0, 0, 0] }, words: [],
});
test("a shape is measured in centimeters, with north toward -z and its sides facing out", () => {
  const { parts } = drawn().shapes.mast, g = shapeOf(parts, drawn().paints), p = g.attributes.position, n = g.attributes.normal;
  g.computeBoundingBox();
  near(g.boundingBox.max.y, 8); near(g.boundingBox.min.y, -0.5); near(g.boundingBox.max.x, 0.5); near(g.boundingBox.min.z, -0.5);
  for (let i = 0; i < p.count; i++) near(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)), 1);
});
test("the check knows every look that the viewer draws", () => { for (const look of Object.keys(LOOKS)) assert.deepEqual(checkRails({ ...drawn(), paints: ["#808080", `#cccccc ${look}`, "#b8ced2 pane"] }), []); });
test("people stand on a platform, and not over its stairs or far under it", async () => {
  const rails = await build(drawn());
  near(rails.floor(11, 1.2, -2.5), 1); assert.equal(rails.floor(13, 1.2, -4), -Infinity); assert.equal(rails.floor(11, -3, -2.5), -Infinity); assert.equal(rails.floor(300, 1.2, -4), -Infinity);
  near(rails.floor(500, 0.2, 1), -0.15); assert.equal(rails.floor(500, -4, 1), -Infinity);
  assert.ok(rails.casts.length > 0);
  rails.dispose();
});
test("trains with a time zone keep to its clock, until someone sets another time", async () => {
  const rails = await build(drawn()), off = (a, b) => { const d = Math.abs(a - b) % 86400; return Math.min(d, 86400 - d); };
  assert.ok(off(rails.clock(), secondsIn("Europe/Berlin")) < 3);
  rails.update(600); assert.ok(off(rails.clock(), secondsIn("Europe/Berlin")) < 3, "a jump of ten minutes goes back to the real time");
  rails.clock(1000); rails.update(600); near(rails.clock(), 1600);
  rails.dispose();
});
test("Oelde's railway passes the check, and mistakes in shapes are named", () => {
  assert.deepEqual(checkRails(JSON.parse(readFileSync(new URL("../../../places/de/oelde/rails.json", import.meta.url), "utf8"))), []);
  assert.deepEqual(checkRails(drawn()), []);
  assert.match(checkRails({ ...drawn(), shapes: { mast: { parts: [[0, 0, 1, 2]] }, pane: drawn().shapes.pane } })[0], /shape mast/);
  assert.match(checkRails({ ...drawn(), things: { tree: [0, 0, 0, 0] } })[0], /things of tree/);
  assert.match(checkRails({ ...drawn(), paints: ["gray"] })[0], /paints/);
  assert.match(checkRails({ ...drawn(), timeZone: undefined }).join(), /period/);
});
test("only the cars that are out right now are drawn", async () => {
  const rails = await build({ ...small(), period: 86400, timeZone: "Europe/Berlin", trips: Array.from({ length: 40 }, (_, i) => [0, "short", 20000 + i * 1000]) });
  const cars = () => { let n = 0; rails.group.traverse((m) => { if (m.material?.uniforms?.uCar) n += m.count; }); return n; };
  rails.clock(20030); assert.equal(cars(), 2);
  rails.clock(20500); assert.equal(cars(), 0);
  rails.dispose();
});
test("trains keep to the clock for people who prefer less motion, without moving in between", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2027-01-12T09:00:00Z") });
  const rails = await build({ ...small(), period: 86400, timeZone: "Europe/Berlin" });
  near(rails.clock(), 36000);
  t.mock.timers.tick(10_000); rails.update(0); near(rails.clock(), 36000);
  t.mock.timers.tick(3_600_000); rails.update(0); near(rails.clock(), 39610);
  t.mock.timers.tick(20_000); rails.update(0); rails.update(0.05); near(rails.clock(), 39630);
  rails.clock(1000); t.mock.timers.tick(3_600_000); rails.update(0); near(rails.clock(), 1000);
  rails.dispose();
});
test("shadows come from what is wide enough, drawn in one go", async () => {
  const { shapes, ...rest } = drawn(), [thick, block] = shapes.mast.parts;
  const corners = async (parts, paints = rest.paints) => { const rails = await build({ ...rest, paints, shapes: { ...shapes, mast: { shade: true, parts } } }), all = rails.casts.map((g) => g.attributes.position.count); rails.dispose(); return all; };
  // A square post and a block have 36 corners each, and two of each stand here.
  assert.deepEqual(await corners([thick, block]), [144]);
  assert.deepEqual(await corners([block, [0, 0, 0, 0, 0, 0, 0, 800, 6, 6], [0, 3, 0, 0, 0, 0, 0, 800, 5, 5, 8]]), [72]);
  assert.deepEqual(await corners([[1, 5, 0, 0, 100, 0, 0, 0, 500, 0, 0]], ["#808080", "#6c7074 railing", "#b8ced2 pane"]), []);
});
test("the check names cars and signs that can't be drawn", () => {
  const car = (more) => { const d = small(); Object.assign(d.cars.end, more); return checkRails(d); }, sign = (more) => checkRails({ ...drawn(), words: [{ text: "Oelde", size: [2.4, 0.5], paint: "#ffffff", back: "#17295c", ...more }] });
  for (const good of [{}, { decks: 2 }, { bow: true }]) assert.deepEqual(car(good), []);
  for (const bad of [{ decks: 3 }, { bow: "yes" }, { nose: -1 }]) assert.match(car(bad).join(), /car end/);
  assert.deepEqual(sign({}), []);
  for (const bad of [{ size: [2.4] }, { size: [2.4, 0] }, { back: undefined }, { paint: "white" }]) assert.match(sign(bad).join(), /words/);
});
/** The small line with cars that have a detailed shape and a door on each side. */
const detailed = () => ({
  ...drawn(), cars: { end: { ...small().cars.end, near: ["body"], leaves: { left: [0.7, 0.1], right: [0.7, -0.1] } } },
  routes: [{ ...small().routes[0], stops: [[300, 30, -1]], hidden: [] }], trips: [[0, "short", 20000]],
  shapes: { ...drawn().shapes, body: { parts: [[0, 1, 50, 300, -1000, -140, 1000, -140, 1000, 140, -1000, 140]] }, left: { parts: [[0, 1, 60, 200, 0, 140, 100, 140, 100, 141, 0, 141]] }, right: { parts: [[0, 1, 60, 200, 0, -141, 100, -141, 100, -140, 0, -140]] } },
});
/** The instanced meshes that are drawn right now, with the spots of their cars. */
const seen = (rails) => { const out = { plain: [], close: [] }, m = new THREE.Matrix4(); rails.group.traverse((o) => { if (!o.isInstancedMesh || !o.visible || o.instanceMatrix.usage !== THREE.DynamicDrawUsage) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); (o.material.uniforms.uCar ? out.plain : out.close).push(new THREE.Vector3().setFromMatrixPosition(m)); } }); return out; };
test("a train is drawn in detail near the camera, and plainly from far away", async () => {
  const rails = await build(detailed()); rails.clock(20030);
  assert.equal(seen(rails).plain.length, 2); assert.equal(seen(rails).close.length, 0);
  const [{ x, z }] = rails.trains;
  rails.follow(100, new THREE.Vector3(x, 30, z + 60)); assert.equal(seen(rails).plain.length, 0); assert.equal(seen(rails).close.length, 6);
  rails.follow(3000, new THREE.Vector3(x, 3000, z)); assert.equal(seen(rails).plain.length, 2); assert.equal(seen(rails).close.length, 0);
  rails.dispose();
});
test("doors open only at a stop, on the side of its platform, and are closed before the train leaves", async () => {
  const rails = await build(detailed()), { at, total, doors } = timeline(detailed().routes[0], 41.2, 20);
  let open = 0;
  for (let t = 0; t < total; t += 0.25) { const d = doors(t); assert.ok(d <= 0 && d >= -1); if (d) { open += 0.25; near(at(t - 0.25), at(t + 0.25), 1e-6); } }
  near(open, 27, 1);
  // Both cars open the leaf toward the platform in the south, though the second one runs backward.
  const middle = [...Array(total | 0).keys()].find((t) => doors(t) === -1) + 1; rails.follow(50, new THREE.Vector3(300, 5, 20)); rails.clock(20000 + middle);
  const south = seen(rails).close.map((p) => p.z).filter((z) => Math.abs(z) > 0.05); assert.equal(south.length, 2); for (const z of south) near(z, 0.1);
  rails.clock(20001); for (const p of seen(rails).close) near(p.z, 0);
  assert.equal(timeline(small().routes[0], 41.2, 20).doors(middle), 0);
  rails.dispose();
});
test("light goes softly over a bent skin, and over the edge to the next one", () => {
  // A quarter of a pipe in two skins of 15 degrees a step, which meet at 45 degrees.
  const row = (i) => { const a = (i * Math.PI) / 12; return [0, 500].flatMap((x) => [x, Math.round(1000 * Math.sin(a)), Math.round(1000 * Math.cos(a))]); }, skin = (from, to) => [0, 7, 2, ...Array.from({ length: to - from + 1 }, (_, i) => row(from + i)).flat()];
  const g = shapeOf([skin(0, 3), skin(3, 6)], ["#808080"]), p = g.attributes.position, n = g.attributes.normal;
  assert.equal(p.count, 36);
  for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getY(i), p.getZ(i)); if (p.getY(i) < 0.1 || p.getZ(i) > -0.1) continue; near(Math.abs(p.getY(i) * n.getY(i) + p.getZ(i) * n.getZ(i)) / l, 1, 0.003); }
});
test("the check names detailed cars that can't be drawn", () => {
  const car = (more) => { const d = detailed(); Object.assign(d.cars.end, more); return checkRails(d); };
  assert.deepEqual(car({}), []);
  for (const bad of [{ near: ["none"] }, { near: "body" }, { leaves: { none: [0.5, 0.1] } }, { leaves: { left: [0.5] } }, { leaves: { left: [0.5, 0] } }]) assert.match(car(bad).join(), /car end/);
  const skin = (part) => checkRails({ ...detailed(), shapes: { ...detailed().shapes, body: { parts: [part] } } });
  assert.deepEqual(skin([0, 7, 2, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1]), []);
  for (const bad of [[0, 7, 2, 0, 0, 0, 1, 0, 0], [0, 7, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1], [0, 7, 3, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1]]) assert.match(skin(bad).join(), /shape body/);
  const d = detailed(); d.routes[0].stops = [[300, 30, 2]]; assert.match(checkRails(d).join(), /route a/);
});

test("a train preview survives refresh while other trains are cancelled", async t => {
  t.mock.timers.enable({ apis:["Date"], now:Date.UTC(2027,0,12,10) });
  const data = {...small(),period:86400,timeZone:"UTC",trips:[[0,"short",0],[0,"short",1000]]};
  const rails = await build(data);
  const train = { route:0, model:"short", stop:0, dwell:30, at:36010, name:"Now", id:"one" };
  const later = { ...train, at:37800, name:"Later", id:"two" };
  rails.schedule([train,later]);
  const ride = rails.board(later,300,0);
  assert.ok(ride.preview && ride.seat());
  assert.equal(rails.clock(),36000);
  assert.deepEqual(rails.trains.map(t=>t.name).sort(),["Later","Now"]);
  rails.schedule([{ ...later,at:37900 }]);
  assert.deepEqual(rails.trains.map(t=>t.name),["Later"]);
  ride.leave();
  assert.equal(rails.trains.length,0);
});

const TRAIN = { route:0, model:"short", stop:0, dwell:30, at:36010, name:"Now", id:"one" };

test("a new forecast doesn't take a train away from whoever got in", async t => {
  t.mock.timers.enable({ apis:["Date"], now:Date.UTC(2027,0,12,10) });
  const rails = await build({ ...small(), period:86400, timeZone:"UTC", trips:[[0,"short",0],[0,"short",1000]] });
  rails.schedule([TRAIN]);
  const [{ trip }] = rails.leaving(300,0,400), ride = rails.board(trip,300,0), before = ride.seat();
  rails.schedule([{ ...TRAIN, at:36070 }]);
  rails.update(0.001);
  assert.ok(Math.hypot(ride.seat().x - before.x, ride.seat().z - before.z) < 1);
  assert.ok(Math.abs(rails.trains[0].x - before.x) < 25, "the train that is drawn is the one with the seat");
  ride.leave();
  assert.equal(Math.round(rails.leaving(300,0,400)[0].at), 36070);
});

test("a train that doesn't fit any more leaves its cars to the next one", async t => {
  t.mock.timers.enable({ apis:["Date"], now:Date.UTC(2027,0,12,10) });
  const d = small(), [kind] = d.trains.short.cars;
  const rails = await build({ ...d, trains:{ ...d.trains, trio:{ ...d.trains.short, cars:[kind,kind,kind] } }, period:86400, timeZone:"UTC", trips:[[0,"short",0],[0,"trio",1000]] });
  // Five cars in all: three go to the first train, so the second doesn't fit, and the last one needs the two that are left.
  rails.schedule([{ ...TRAIN, model:"trio" }, { ...TRAIN, model:"trio", at:36100, id:"two" }, { ...TRAIN, name:"Last", at:36040, id:"three" }]);
  assert.ok(rails.trains.some(x => x.name === "Last"));
});
