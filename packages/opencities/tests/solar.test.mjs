import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { clearing, hallOf, layOut, middleOf, plantsOf, solarOf as dataOf } from "../src/builder/solar.mjs";
import { checkSolar } from "../src/check.mjs";
import { flatten } from "../src/engine/data.ts";
import { partGeometry } from "../src/engine/parts.ts";
import { roofsOf } from "../src/engine/roof-planes.ts";
import { solarOf } from "../src/engine/solar.ts";
import { fittingsOf, framed, middleOf as middleIn, modulesIn, panelsOf, shadesOf, sheetsOf } from "../src/engine/solar-shapes.ts";

const center = [51.8256, 8.1443], KX = 111320 * Math.cos((center[0] * Math.PI) / 180), at = (x, y) => [center[0] + y / 111320, center[1] + x / KX], to = flatten(center), level = () => 0;
const unit = (id, more = {}) => ({ MaStRNummer: id, EinheitName: "PV Muster", AnlagenbetreiberName: "Erika Muster", BetriebsStatusName: "In Betrieb", Breitengrad: 51.8256, Laengengrad: 8.1443, Bruttoleistung: 99.9, AnzahlSolarModule: 240, InbetriebnahmeDatum: "/Date(1273960800000)/", ...more });
const units = [unit("SEE2", { InbetriebnahmeDatum: "/Date(1711922400000)/" }), unit("SEE1"), unit("SEE3", { BetriebsStatusName: "In Planung", InbetriebnahmeDatum: null, GeplantesInbetriebsnahmeDatum: "/Date(1815523200000)/" }), unit("SEE4", { BetriebsStatusName: "Endgültig stillgelegt" }), unit("SEE5"), unit("SEE6", { Breitengrad: null, Laengengrad: null })];
/** A house with a flat roof, one with a gable, one with a roof like a tent, a sloping board and a flat roof on brick walls, then an open field in the north. */
const box = (x0, y0, x1, y1) => [x0, y0, x1, y0, x1, y1, x0, y1].map((v) => v * 2);
const part = (group, top, roof, rise, turn, ring, look = 3) => [top * 2, 0, roof, rise * 2, turn, look, "#cccccc", "#777777", group, `w${group}`, ...ring];
const parts = [part(1, 8, 0, 0, 0, box(-20, -10, 20, 10)), part(2, 9, 3, 4, 0, box(30, -10, 70, 10)), part(3, 7, 4, 3, 180, box(-70, -10, -30, 10)), part(4, 8, 1, 3, 0, box(-20, -60, 20, -40)), part(5, 9, 0, 0, 0, box(30, -60, 70, -40), 0), part(6, 9, 7, 3, 90, box(-70, -60, -30, -40)), part(7, 9, 0, 0, 0, box(-70, -100, -30, -80), 6)];
const areas = [
  { plants: ["SEE1"], at: at(0, 0), turn: 0, mount: "tent", ridge: "v", module: [1.13, 1.72], strips: [[-15, -8, -5.6, 8]] },
  { plants: ["SEE1"], at: at(0, 0), turn: 0, mount: "row", tilt: 20, module: [1, 1.65], strips: [[2, -4, 15, -3]] },
  { plants: ["SEE2", "SEE1"], at: at(50, 0), turn: 0, mount: "flush", module: [1, 1.65], strips: [[32, -9, 68, 9].map((v, i) => (i % 2 ? v : v - 50))] },
  { plants: ["SEE3"], at: at(-50, 0), turn: 0, mount: "flush", guess: true, module: [1, 1.65], strips: [[-15, -8, 15, 8], [-15, 40, 15, 50]] },
  { plants: ["SEE5"], at: at(0, 200), turn: 10, mount: "table", tilt: 20, module: [1, 1.65], strips: [[-24, 0, 24, 3.3]] },
];
const file = () => ({ source: "Example Register", license: "CC0", read: "2026-12-27", photo: { source: "Example Photo", license: "CC0", flown: "2026-03-04" }, ...dataOf({ units, read: { areas, halls: [{ at: at(0, 100), turn: 0, rect: [-5, -5, 5, 5], height: 6, wall: "#cccccc", roofColor: "#999999" }] }, scene: { buildings: [], parts }, center }) });
const about = { center, reach: 6000, sources: [{ name: "Example Register", license: "CC0" }, { name: "Example Photo", license: "CC0" }] };

test("the register becomes a list without names of people", () => {
  const plants = plantsOf(units, areas, { SEE5: { at: at(0, 200) } });
  assert.deepEqual(plants.map((p) => p.id), ["SEE1", "SEE5", "SEE2", "SEE3"], "the oldest first, planned ones last, without the one taken down and the ones that nobody drew");
  assert.deepEqual(plants[0], { id: "SEE1", at: [51.8256, 8.1443], kw: 99.9, modules: 240, since: "2010-05-16" });
  assert.deepEqual(plants[1].at, at(0, 200).map((v) => Number(v.toFixed(6))), "a spot that was put right"); assert.equal(plants[1].ground, true);
  assert.equal(plants[3].planned, "2027-07-14"); assert.equal(plants[3].guess, true); assert.ok(!("since" in plants[3]));
  assert.doesNotMatch(JSON.stringify(file()), /Muster/);
});

// The viewer sinks the gutters by 6 centimeters.
test("a roof is as high here as the viewer draws it", () => {
  const ground = (x) => 20 + x * 0.01, roof = roofsOf({ buildings: [["w9", 16, ...box(100, -10, 140, 10)]], parts }, ground), ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  const mesh = new THREE.Mesh(partGeometry(parts, () => 0, ground), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  let seen = 0;
  for (const [x0, y0] of [[-20, -10], [30, -10], [-70, -10], [-20, -60], [30, -60], [-70, -60], [-70, -100]]) for (let i = 1; i < 20; i++) for (let j = 1; j < 10; j++) {
    const x = x0 + i * 2 + 0.013, y = y0 + j * 2 + 0.017, p = roof(x, y);
    ray.set(new THREE.Vector3(x, 500, -y), down);
    const top = Math.max(...ray.intersectObject(mesh).map((h) => h.point.y));
    assert.ok(Math.abs(p.up + p.east * x + p.north * y - top) < 0.08, `at ${x}, ${y}: ${p.up + p.east * x + p.north * y} and ${top}`); seen++;
  }
  assert.equal(seen, 7 * 19 * 9);
  assert.ok(roof.faces.includes(roof(50, 5)) && roof(50, 5) !== roof(50, -5), "each side of a gable is a piece of its own");
  assert.equal(roof(0, 30), null); assert.ok(roof(120, 0).up > 27, "a plain block has a roof too");
});

test("modules lie on the roof, on both sides of a ridge, and never in the air", () => {
  const roof = roofsOf({ buildings: [], parts }, level), gable = layOut(areas[2], to, roof, level);
  assert.equal(gable.pieces.length, 2, "one piece on each side"); assert.ok(gable.lost < 1);
  const [south, north] = gable.pieces; assert.ok(south[6] > 300 && north[6] < -300, "one rises to the ridge and one falls from it"); assert.equal(south[5], 0);
  assert.ok(south[4] >= 500 && south[4] < 560, `it starts near the gutter, at ${south[4]} cm`);
  const half = layOut(areas[3], to, roof, level); assert.equal(half.pieces.length, 1); assert.ok(half.lost > 250, "the part beside the house is gone");
  const field = layOut(areas[4], to, roof, (x, z) => 30 - z * 0.05);
  assert.equal(field.pieces.length, 4, "a long table bends with the ground"); for (const p of field.pieces) assert.ok(p[4] > 30 * 100 + 200 * 5, "above the ground");
});

test("a hall that the map lacks carries modules too", () => {
  const hall = hallOf({ at: at(0, 100), turn: 90, rect: [-10, -5, 10, 5], height: 6, rise: 2, roof: "slope", toward: "-v", wall: "#cccccc", roofColor: "#999999" }, 0, to), roof = roofsOf({ buildings: [], parts: [hall] }, level), high = (x, y) => { const p = roof(x, y); return p.up + p.east * x + p.north * y; };
  assert.ok(Math.abs(high(-4.9, 100) - 5.96) < 0.1 && Math.abs(high(4.9, 100) - 4.04) < 0.1, "turned by 90 degrees, south has become east");
  assert.deepEqual([...clearing(Int16Array.from([0, 200, 90, 60, 200, 80]), [hall])], [60, 200, 80], "a tree that stood there is gone");
});

test("modules lie on a contributed model, which draws the hall by itself", () => {
  // The model stands 3 m above the map's zero, on level ground, and its ridge is 7 m above its own foot.
  const hall = { at: at(0, 100), rect: [-10, -20, 10, 20], height: 7, rise: 3, roof: "gable", model: "old-barn" }, plain = { at: at(0, 200), rect: [-5, -5, 5, 5], height: 6, wall: "#cccccc", roofColor: "#999999" };
  const over = [{ plants: ["SEE1"], at: at(0, 100), turn: 0, mount: "flush", module: [1, 1.65], strips: [[-9, -18, -1, 18]] }], lay = (models) => dataOf({ units, read: { areas: over, halls: [hall, plain] }, scene: { buildings: [], parts: [], models }, center });
  const made = lay([{ name: "old-barn", foot: 30, corners: [], faces: [] }]), [u0, , , , up, du] = made.areas[0].pieces[0];
  assert.equal(up / 100, Number((3 + 7 + (u0 / 10) * 0.3).toFixed(2)));
  assert.equal(du / 100, 2.4);
  assert.equal(made.halls.length, 1, "the model draws its own walls");
  assert.equal(made.roofed.length, 2, "trees leave both halls");
  assert.throws(() => lay([]), /old-barn isn't on this map/);
});

test("tents have two halves, rows a back, and modules keep their size", () => {
  const f = file(), place = framed(f.areas[0], (a) => { const [x, y] = to(a); return [x / 2, -y / 2]; }), tent = sheetsOf(f.areas[0], f.areas[0].pieces[0], place), row = sheetsOf(f.areas[1], f.areas[1].pieces[0], place);
  assert.equal(tent.length, 8, "four tents fit"); const n = ({ corners: [p, q, , s] }) => new THREE.Vector3().subVectors(q, p).cross(new THREE.Vector3().subVectors(s, p)).normalize();
  for (const s of tent) assert.ok(n(s).y > 0.95, "they look up"); assert.ok(n(tent[0]).x * n(tent[1]).x < 0, "to both sides");
  assert.ok(n(row[0]).z > 0.3, "a row leans south"); assert.deepEqual(row[1].cells, [0, 0]);
  assert.deepEqual(modulesIn(10, 1.65, [1, 1.65]), [10, 1]); assert.deepEqual(modulesIn(16.5, 2, [1, 1.65]), [10, 2]); assert.deepEqual(modulesIn(10, 3.3, [1, 1.65]), [10, 2]);
});

const stand = () => solarOf({ file: file(), ground: level, scene: new THREE.Scene(), defines: {}, uniforms: {}, dense: () => 1, spot: (a) => { const [x, y] = to(a); return [x / 2, -y / 2]; }, latLon: (x, z) => [x, z], still: false, wake() {} });
const above = (x, y, high = 200) => { const c = new THREE.PerspectiveCamera(50, 1, 1, 20_000); c.position.set(x, high, -y + 0.01); c.lookAt(x, 0, -y); c.updateMatrixWorld(); return [new THREE.Ray(c.position.clone(), new THREE.Vector3(0, -1, 0)), 0, c, [400, 400, 800, 800]]; };

test("a plant's spot is over its own modules, and two in one field stand side by side", () => {
  const { plants, areas: laid } = file(), off = (p, q) => { const [a, b] = [to(p), to(q)]; return Math.hypot(a[0] - b[0], a[1] - b[1]) / 2; }, by = (id) => plants.find((p) => p.id === id).at;
  assert.ok(off(by("SEE5"), at(0, 200)) < 8 && off(by("SEE5"), center) > 190, "the register names the house, 200 meters away");
  assert.ok(off(by("SEE2"), at(50, 0)) < 18, "on its own roof");
  const pair = [{ ...laid[2], plants: [0, 1], pieces: [[-100, 0, -50, 30, 500, 0, 0], [0, 0, 50, 30, 500, 0, 0], [100, 0, 150, 30, 500, 0, 0], [200, 0, 250, 30, 500, 0, 0]] }];
  assert.ok(off(middleOf(0, pair, center), middleOf(1, pair, center)) > 9); assert.equal(middleOf(5, pair, center), null);
});

test("a few modules that slid off their roof are left out, and a lower wing keeps its own", () => {
  const steps = roofsOf({ buildings: [], parts: [part(1, 12, 0, 0, 0, box(-20, -10, 20, 10)), part(2, 5, 0, 0, 0, box(20, -10, 60, 10))] }, level), lay = (strips) => layOut({ ...areas[2], at: at(0, 0), strips }, to, steps, level);
  const over = lay([[-18, -1, 23, 1]]); assert.deepEqual(over.pieces.map((p) => p[4]), [1200], "three meters of modules beside the high roof"); assert.ok(over.lost > 5);
  assert.deepEqual(lay([[-18, -4, 58, 4]]).pieces.map((p) => p[4]), [1200, 500], "half of them on the lower wing");
  assert.equal(layOut(areas[2], to, roofsOf({ buildings: [], parts }, level), level).pieces.length, 2, "a ridge isn't a step");
});

test("what carries the modules stays below them and above the roof or the ground", () => {
  const f = file(), spot = (a) => { const [x, y] = to(a); return [x / 2, -y / 2]; };
  for (const area of f.areas) for (const piece of area.pieces) {
    const top = (g) => { g.computeBoundingBox(); return g.boundingBox; }, held = top(fittingsOf([{ area, piece, look: 2 }], spot, level)), panels = top(panelsOf([{ owner: { plants: area.plants, pieces: [[area, piece]] }, look: 2 }], spot).geometry);
    assert.ok(held.max.y <= panels.max.y + 0.001, `${area.mount}: ${held.max.y} over ${panels.max.y}`);
    assert.ok(held.min.y >= (area.mount === "table" ? 0 : Math.min(piece[4], piece[4] + piece[5], piece[4] + piece[6], piece[4] + piece[5] + piece[6]) / 100 - 0.12), `${area.mount} reaches down to ${held.min.y}`);
    assert.ok(held.max.x - held.min.x < panels.max.x - panels.min.x + 1.2, "and hardly past their edge");
  }
  const table = f.areas.find((a) => a.mount === "table"), shade = shadesOf([[table, table.pieces[0]]], spot, level); shade.computeBoundingBox(); assert.ok(shade.getAttribute("position").count > 0 && Number.isFinite(shade.boundingBox.max.y));
});

test("a tap finds the plant, and the next one in the same field after that", () => {
  const s = stand(); assert.equal(s.under(...above(-10, 0)).id, "SEE1"); assert.equal(s.under(...above(0, 200)).ground, true); assert.equal(s.under(...above(0, 30)), null);
  const first = s.under(...above(50, 3)).id, facts = s.choose(first); assert.equal(first, "SEE2"); assert.deepEqual(facts.shared.map((p) => p.id), ["SEE1"]);
  assert.equal(s.under(...above(50, 3)).id, "SEE1"); assert.equal(s.choose(null), null); s.dispose();
});

test("people who come closer to a plant see the modules nearest to its spot, from the side those look to", () => {
  const f = file(), spot = (a) => { const [x, y] = to(a); return [x / 2, -y / 2]; };
  for (const area of f.areas) for (const piece of area.pieces) for (const turn of [0, 30, -75]) {
    const turned = { ...area, turn }, { middle, facing } = middleIn(turned, piece, spot), straight = middleIn({ ...area, turn: 0 }, piece, spot), box = new THREE.Box3().setFromBufferAttribute(panelsOf([{ owner: { plants: area.plants, pieces: [[turned, piece]] }, look: 2 }], spot).geometry.getAttribute("position"));
    assert.ok(box.containsPoint(middle) && middle.distanceTo(box.getCenter(new THREE.Vector3())) < 1.4, `${area.mount}: the middle`);
    if (area.mount !== "tent" && straight.facing !== 180) assert.ok(Math.abs(((facing + turn - straight.facing + 540) % 360) - 180) < 1, `${area.mount} turned by ${turn}: ${facing}`);
    if (area.mount === "row" || area.mount === "table") assert.ok(Math.abs(straight.facing - 180) < 20, `${area.mount} looks south: ${straight.facing}`);
  }
  const s = stand(), { sample } = s.choose("SEE1"), [x, z] = sample.at; assert.equal(s.middle.y, sample.high); assert.equal(s.middle.x, x);
  assert.ok(s.under(new THREE.Ray(new THREE.Vector3(x, 100, z), new THREE.Vector3(0, -1, 0)), 0, ...above(x, -z).slice(2)), "there are modules"); s.choose(null); assert.equal(s.middle, null); s.dispose();
});

test("planned plants show only when someone asks, and dots only with the layer", () => {
  const s = stand(), eye = new THREE.Vector3(); assert.equal(s.under(...above(-50, 0)), null);
  s.plan(true); assert.equal(s.under(...above(-50, 0)).id, "SEE3"); assert.equal(s.choose("SEE3").guess, true); s.plan(false); assert.equal(s.chosen, null);
  s.choose("SEE3"); assert.equal(s.planned, true, "choosing one shows it");
  assert.equal(s.under(...above(0, 205, 5000)), null); s.show(true); for (let i = 0; i < 20; i++) s.step(0.1, eye);
  assert.ok(s.under(...above(0, 0, 5000))); assert.equal(s.status().on, 1);
  assert.equal(s.chosen, "SEE3"); s.show(false); assert.equal(s.chosen, null, "it is let go with the layer"); s.dispose();
});

test("the check names what is wrong with a place's solar plants", () => {
  const wrong = (change) => { const f = file(); change(f); return checkSolar(f, about)[0] ?? ""; };
  assert.equal(wrong(() => {}), "");
  assert.match(checkSolar(file(), { ...about, sources: [] })[0], /credit it/);
  assert.match(checkSolar(file(), { ...about, sources: about.sources.slice(0, 1) })[0], /photo/);
  assert.match(wrong((f) => { f.plants[0].at = [51.4, 8.1]; }), /off the map/);
  assert.match(wrong((f) => { f.plants[0].kw = 0; }), /"kw"/);
  assert.match(wrong((f) => { f.plants[0].planned = true; }), /either the day it started/);
  assert.match(wrong((f) => { f.plants[1].id = "SEE1"; }), /number of its own/);
  assert.match(wrong((f) => { f.areas[0].plants = [9]; }), /plants from the list/);
  assert.match(wrong((f) => { f.areas[0].mount = "roof"; }), /"mount"/);
  assert.match(wrong((f) => { f.areas[0].pieces[0][2] = f.areas[0].pieces[0][0]; }), /pieces/);
  assert.match(wrong((f) => { f.areas = f.areas.slice(1, 3); }), /no area/);
  assert.match(wrong((f) => { f.halls[0][0] = 0; }), /hall 1/);
  assert.match(wrong((f) => { f.plants[0].operator = "Erika Muster"; }), /never names/);
});
