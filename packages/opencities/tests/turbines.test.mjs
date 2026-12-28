import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { modelOf, turbinesOf as listOf } from "../src/builder/turbines.mjs";
import { checkTurbines } from "../src/check.mjs";
import { bladeShape, boxShape, capShape, dropShape, sizesOf, towerShape } from "../src/engine/turbine-shapes.ts";
import { turbinesOf } from "../src/engine/turbines.ts";

const center = [51.8256, 8.1443];
const unit = (id, more = {}) => ({ MaStRNummer: id, EinheitName: "Windrad Muster", AnlagenbetreiberName: "Erika Muster", BetriebsStatusName: "In Betrieb", Breitengrad: 51.83, Laengengrad: 8.15, NabenhoeheWindenergieanlage: 100, RotordurchmesserWindenergieanlage: 80, HerstellerWindenergieanlageBezeichnung: "Vestas Deutschland GmbH", Typenbezeichnung: "V80 / 2.000 kW", Nettonennleistung: 2000, InbetriebnahmeDatum: "/Date(1075334400000)/", GeplantesInbetriebsnahmeDatum: null, ...more });
const units = [
  unit("SEE2", { BetriebsStatusName: "In Planung", InbetriebnahmeDatum: null, GeplantesInbetriebsnahmeDatum: "/Date(1815523200000)/", Breitengrad: 51.82, NabenhoeheWindenergieanlage: 164, RotordurchmesserWindenergieanlage: 163, HerstellerWindenergieanlageBezeichnung: "ENERCON GmbH", Typenbezeichnung: "E-160 EP5 E3 R1" }),
  unit("SEE1"), unit("SEE3", { Breitengrad: 51.4, Laengengrad: 8.1 }), unit("SEE4", { BetriebsStatusName: "Endgültig stillgelegt" }), unit("SEE5", { NabenhoeheWindenergieanlage: 8, RotordurchmesserWindenergieanlage: 2 }), unit("SEE6", { Breitengrad: 52.5 }),
];
const moved = { SEE3: { at: [51.81, 8.14], why: "Whole minutes only", source: "https://www.openstreetmap.org/node/1", checked: "2026-12-27" } };
const file = () => ({ source: "Example Register", license: "CC0", read: "2026-12-27", moved, turbines: listOf(units, moved, center, 6000) });
const about = { center, reach: 6000, sources: [{ name: "Example Register", license: "CC0" }] };

test("a type gets its everyday name", () => {
  for (const [maker, type, name] of [["Vestas Deutschland GmbH", "V80 / 2.000 kW", "Vestas V80"], ["Nordex Energy GmbH", "N149/4.0-4.5 NH164", "Nordex N149"], ["Nordex Germany GmbH", "N163/6.8/TCS164", "Nordex N163"], ["Nordex SE", "N-163 6.X", "Nordex N163"], ["Nordex Energy GmbH", "Nordex N 117", "Nordex N117"], ["Nordex Energy GmbH", "Südwind S46/600KW", "Südwind S46"], ["ENERCON GmbH", "E-82 E2", "Enercon E-82 E2"], ["ENERCON GmbH", "Enercon-58", "Enercon E-58"], ["GE Renewable Germany GmbH", "GE 6.0-164", "GE 6.0-164"], ["GE Wind Energy GmbH", "TW 1.5 sl", "Tacke TW 1.5 sl"], ["HSW Husumer Schiffswerft GmbH & Co. KG", "HSW 1000", "HSW 1000"]]) assert.equal(modelOf(maker, type), name);
});

test("the register becomes a list without names of people", () => {
  const { turbines } = file();
  assert.deepEqual(turbines.map((t) => t.id), ["SEE1", "SEE3", "SEE2"], "without the one taken down, the toy and the one off the map, and planned ones last");
  assert.deepEqual(turbines[0], { id: "SEE1", at: [51.83, 8.15], hub: 100, rotor: 80, model: "Vestas V80", kw: 2000, since: "2004-01-29" });
  assert.deepEqual(turbines[1].at, [51.81, 8.14], "a spot that was put right");
  assert.equal(turbines[2].planned, "2027-07-14"); assert.ok(!("since" in turbines[2]));
  assert.doesNotMatch(JSON.stringify(turbines), /Muster/);
});

test("a turbine without a type or a maker still stands on the map", () => {
  const [t] = listOf([unit("SEE7", { HerstellerWindenergieanlageBezeichnung: null, Typenbezeichnung: null })], {}, center, 6000), f = { ...file(), moved: {}, turbines: [t] };
  assert.ok(!("model" in t)); assert.deepEqual(checkTurbines(f, about), []); assert.equal(sizesOf(t).drop, false);
  assert.equal(modelOf("ENERCON GmbH", null), "Enercon"); assert.equal(modelOf(null, "E-82 E2"), "E-82 E2");
  assert.match(checkTurbines({ ...f, turbines: [{ ...t, model: "" }] }, about)[0], /"model"/);
});

test("every part has its measured size", () => {
  const box = (g) => { g.computeBoundingBox(); return g.boundingBox; }, blade = box(bladeShape());
  assert.ok(Math.abs(blade.max.y - 1) < 1e-6 && blade.min.y >= 0, "a blade is 1 long");
  assert.ok(blade.max.x - blade.min.x > 3.5 && blade.max.x - blade.min.x < 5.5, "and about 4 meters wide");
  assert.ok(blade.max.z > 2, "its tip leans into the wind");
  assert.equal(box(towerShape()).max.y, 1); assert.ok(Math.abs(box(boxShape()).max.z - 0.281) < 1e-6); assert.ok(box(dropShape()).max.x <= 1.0001); assert.ok(box(capShape()).max.x < 1.1);
  for (const g of [bladeShape(), boxShape(), capShape(), dropShape()]) { const n = g.getAttribute("normal"), p = g.getAttribute("position"), c = g.getAttribute("aCore"); let out = 0; for (let i = 0; i < p.count; i++) out += Math.sign((p.getX(i) - c.getX(i)) * n.getX(i) + (p.getY(i) - c.getY(i)) * n.getY(i) + (p.getZ(i) - c.getZ(i)) * n.getZ(i)); assert.ok(out > 0, "it faces outward"); }
  for (const t of file().turbines) { const s = sizesOf(t); assert.ok(s.ahead > s.neck + 0.8, "the blades pass in front of the tower"); assert.ok(s.foot > s.neck); }
});

const stand = (still = false) => {
  const uniforms = { uSun: { value: new THREE.Vector3(-0.6, 0.6, 0.5).normalize() }, uNight: { value: 0 } }, spot = ([lat, lon]) => [(lon - center[1]) * 68800, -(lat - center[0]) * 111320];
  return turbinesOf({ file: file(), ground: (x) => x * 0.01, scene: new THREE.Scene(), uniforms, scale: { value: 900 }, dense: () => 1, spot, still, wake() {} });
};

test("rotors turn, small ones faster, and stand still for people who prefer less motion", () => {
  const t = stand(), before = t.status(); t.step(0.04); const after = t.status();
  assert.ok(after[0].angle > before[0].angle);
  assert.ok(sizesOf({ hub: 60, rotor: 46, model: "" }).turns > 2 * sizesOf({ hub: 164, rotor: 163, model: "" }).turns);
  t.step(0); assert.deepEqual(t.status(), after);
});

test("planned turbines show only when someone asks", () => {
  const t = stand(), camera = new THREE.PerspectiveCamera(50, 1, 4, 20_000), [, , plan] = t.status();
  camera.position.set(plan.x, plan.y + 164, plan.z + 700); camera.lookAt(plan.x, plan.y + 164, plan.z); camera.updateMatrixWorld();
  assert.equal(t.under(400, 400, camera, 800, 800, 4), null);
  t.plan(true); assert.equal(t.under(400, 400, camera, 800, 800, 4)?.id, "SEE2"); assert.equal(t.under(700, 100, camera, 800, 800, 4), null);
  assert.equal(t.choose("SEE2").tip, 164 + 81.5); t.plan(false); assert.equal(t.chosen, null);
  assert.equal(t.choose("SEE2").id, "SEE2"); assert.equal(t.planned, true, "choosing one shows it");
  t.dispose();
});

test("while people look at the turbines, a dot over each one takes the tap from far away", () => {
  const t = stand(), camera = new THREE.PerspectiveCamera(50, 1, 4, 40_000), [first] = t.status(), all = file().turbines, high = first.y + all[0].hub + all[0].rotor / 2 + 12, tap = () => t.under(400, 400, camera, 800, 800, 4);
  camera.position.set(first.x, high, first.z + 9000); camera.lookAt(first.x, high, first.z); camera.updateMatrixWorld();
  assert.equal(tap()?.dot, undefined, "no dot without the layer"); assert.equal(t.on, false);
  const before = t.status(); t.show(true); for (let i = 0; i < 20; i++) t.step(0.1, 0); assert.deepEqual(t.status(), before, "the dots come while the rotors are held still"); assert.equal(t.on, true); assert.equal(tap()?.id, all[0].id); assert.equal(tap().dot.y, t.status().find((s) => s.id === all[0].id).y + all[0].hub, "it stands for the hub");
  t.choose(all[0].id); t.show(false); assert.equal(t.chosen, null, "it is let go with the layer"); for (let i = 0; i < 40; i++) t.step(0.1); assert.equal(tap()?.dot, undefined); t.dispose();
});

test("the check names what is wrong with a place's turbines", () => {
  const wrong = (change) => { const f = file(); change(f); return checkTurbines(f, about)[0] ?? ""; };
  assert.equal(wrong(() => {}), "");
  assert.match(checkTurbines(file(), { ...about, sources: [] })[0], /credit it/);
  assert.match(wrong((f) => { f.turbines[0].rotor = 300; }), /can't have a hub/);
  assert.match(wrong((f) => { f.turbines[0].at = [51.4, 8.1]; }), /off the map/);
  assert.match(wrong((f) => { f.turbines[0].planned = true; }), /either the day it started/);
  assert.match(wrong((f) => { f.turbines[1].id = "SEE1"; }), /isn't in the list|number of its own/);
  assert.match(wrong((f) => { f.moved = { SEE1: { at: [51.83, 8.15] } }; }), /"why"/);
});
