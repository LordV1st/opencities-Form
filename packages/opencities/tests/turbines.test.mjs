import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { modelOf, towersOf, turbinesOf as listOf, withPermits } from "../src/builder/turbines.mjs";
import { checkPermits, checkTurbines } from "../src/check.mjs";
import { MAKES } from "../src/engine/turbine-makes.ts";
import { houseShape, rotorShape, towerShape as closeTower } from "../src/engine/turbine-models.ts";
import { bladeShape, boxShape, capShape, dropShape, latticeShape, PAINT, radiusAt, sizesOf, towerShape } from "../src/engine/turbine-shapes.ts";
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
  for (const [maker, type, name] of [["Vestas Deutschland GmbH", "V80 / 2.000 kW", "Vestas V80"], ["HSW Husumer Schiffswerft GmbH & Co. KG", "HSW1000", "HSW 1000"], ["Nordex Energy GmbH", "N149/4.0-4.5 NH164", "Nordex N149"], ["Nordex Germany GmbH", "N163/6.8/TCS164", "Nordex N163"], ["Nordex SE", "N-163 6.X", "Nordex N163"], ["Nordex Energy GmbH", "Nordex N 117", "Nordex N117"], ["Nordex Energy GmbH", "Südwind S46/600KW", "Südwind S46"], ["ENERCON GmbH", "E-82 E2", "Enercon E-82 E2"], ["ENERCON GmbH", "Enercon-58", "Enercon E-58"], ["GE Renewable Germany GmbH", "GE 6.0-164", "GE 6.0-164"], ["GE Wind Energy GmbH", "TW 1.5 sl", "Tacke TW 1.5 sl"], ["HSW Husumer Schiffswerft GmbH & Co. KG", "HSW 1000", "HSW 1000"]]) assert.equal(modelOf(maker, type), name);
});

test("the register becomes a list without names of people", () => {
  const { turbines } = file();
  assert.deepEqual(turbines.map((t) => t.id), ["SEE1", "SEE3", "SEE2"], "without the one taken down, the toy and the one off the map, and planned ones last");
  assert.deepEqual(turbines[0], { id: "SEE1", at: [51.83, 8.15], hub: 100, rotor: 80, model: "Vestas V80", kw: 2000, since: "2004-01-29" });
  assert.deepEqual(turbines[1].at, [51.81, 8.14], "a spot that was put right");
  assert.equal(turbines[2].planned, "2027-07-14"); assert.ok(!("since" in turbines[2]));
  assert.doesNotMatch(JSON.stringify(turbines), /Muster/);
});

test("a hub and a rotor that the register has wrong are put right, and the check asks why", () => {
  const right = { SEE1: { hub: 70, rotor: 60, why: "Swapped", source: "https://example.org/sheet", checked: "2026-12-28" } }, [t] = listOf([unit("SEE1", { NabenhoeheWindenergieanlage: 62, RotordurchmesserWindenergieanlage: 70 })], right, center, 6000), f = { ...file(), moved: right, turbines: [t] };
  assert.deepEqual([t.at, t.hub, t.rotor], [[51.83, 8.15], 70, 60]); assert.deepEqual(checkTurbines(f, about), []);
  for (const wrong of [{ hub: "70" }, { hub: undefined, rotor: undefined }, { rotor: -1 }]) assert.match(checkTurbines({ ...f, moved: { SEE1: { ...right.SEE1, ...wrong } } }, about)[0], /"moved"/);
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

const measured = (g) => { g.computeBoundingBox(); return g.boundingBox; };
/** One turbine of every type that has its own shape, and two that have none, built and tall enough to warn pilots or not. */
const types = [...Object.entries(MAKES).map(([model, make]) => ({ model, hub: /N1[467]|V172|GE|E-1/.test(model) ? 164 : 74, rotor: Number(model.match(/-(1\d\d)$/)?.[1] ?? model.match(/[NV-](\d{2,3})(?!\d)/)?.[1] ?? 60), make })), { model: "Enercon E-70 E4", hub: 98, rotor: 71 }, { hub: 100, rotor: 90 }];

test("every type is as large up close as from far away", () => {
  for (const t of types) {
    const size = sizesOf(t), name = t.model ?? "without a type", house = measured(houseShape(size)), rotor = measured(rotorShape(size)), tower = measured(closeTower(size));
    assert.ok(Math.abs(rotor.max.y - t.rotor / 2) < 0.02, `${name}: a blade ends where its rotor does`);
    assert.ok(rotor.min.y > -t.rotor / 2 && rotor.max.z < size.nose + 2.5, `${name}: nothing stands in front of its nose`);
    assert.ok(house.min.z > size.back - 1 && house.max.z <= size.front + 0.7, `${name}: its house is as long as in the list`);
    assert.ok(Math.abs(house.max.x - (size.ring ?? size.wide / 2)) < 0.75 && house.max.y < size.high + 6, `${name}: and as wide`);
    assert.ok(tower.max.y < t.hub && tower.max.y > t.hub + size.low - 0.6 && tower.min.y < 0, `${name}: its tower reaches from the ground into the house`);
    assert.ok(size.ahead - 0.024 * size.blade > size.neck, `${name}: its blades pass in front of the tower`);
  }
});

/** Whether a piece of a shape has the red that warns pilots. */
const isRed = ({ attributes: { aColor } }) => { const { r, g, b } = new THREE.Color().setStyle(PAINT.red, THREE.LinearSRGBColorSpace); for (let i = 0; i < aColor.count; i++) if (Math.hypot(aColor.getX(i) - r, aColor.getY(i) - g, aColor.getZ(i) - b) < 0.001) return true; return false; };
test("a house has red sides up close when it has them from far away", () => {
  for (const t of types) { const size = sizesOf(t); assert.equal(isRed(houseShape(size)), size.red || size.warns > 1, t.model); }
});

test("a type is found with its rotor behind it, and one that nobody measured gets typical sizes", () => {
  const like = (model) => sizesOf({ model, hub: 70, rotor: 60 });
  assert.deepEqual(like("NEG Micon NM 1000/60"), like("NEG Micon NM 1000")); assert.equal(like("AN 1,3 MW/62").look, "bonus"); assert.equal(like("Nordex N131").look, "plain"); assert.equal(like(undefined).look, "plain");
  const round = like("Enercon E-101"); assert.deepEqual([round.look, round.green, round.label], ["drop", true, undefined]);
});

test("no tree stands in the tower of a turbine that was built", () => {
  const at = [51.83, 8.15], [ring, ...more] = towersOf([{ at, hub: 74, rotor: 53, model: "Enercon E-53", since: "2017-08-22" }, { at, hub: 164, rotor: 163, planned: true }]);
  assert.equal(more.length, 0); for (const [lat, lon] of ring) assert.ok(Math.abs(Math.hypot((lat - at[0]) * 111320, (lon - at[1]) * 111320 * Math.cos((lat * Math.PI) / 180)) - 3.05) < 0.02);
});

test("a tower gets thinner all the way up", () => {
  for (const t of types) { const size = sizesOf(t); let last = Infinity; for (let y = 0; y <= t.hub; y += 2) { const r = radiusAt(size, y); assert.ok(r <= last + 1e-9 && r > 0.5, `${t.model} at ${y} m`); last = r; } assert.ok(Math.abs(radiusAt(size, 0) - size.foot) < 1e-9); }
});

test("a tower of struts stands on four legs", () => {
  const { foot, neck } = sizesOf({ model: "Nordex N43", hub: 78, rotor: 43 }), box = measured(latticeShape(foot, neck, 76));
  assert.ok(Math.abs(box.max.x - foot) < 0.3 && Math.abs(box.max.y - 76) < 0.2, "as wide as in the aerial photo");
});

const stand = (still = false, scene = new THREE.Scene(), list = file()) => {
  const uniforms = { uSun: { value: new THREE.Vector3(-0.6, 0.6, 0.5).normalize() }, uNight: { value: 0 } }, spot = ([lat, lon]) => [(lon - center[1]) * 68800, -(lat - center[0]) * 111320];
  return turbinesOf({ file: list, ground: (x) => x * 0.01, scene, uniforms, scale: { value: 900 }, dense: () => 1, spot, still, wake() {} });
};

test("rotors turn, small ones faster, and stand still for people who prefer less motion", () => {
  const t = stand(), before = t.status(); t.step(0.04); const after = t.status();
  assert.ok(after[0].angle > before[0].angle);
  assert.ok(sizesOf({ hub: 60, rotor: 46, model: "" }).turns > 2 * sizesOf({ hub: 164, rotor: 163, model: "" }).turns);
  t.step(0); assert.deepEqual(t.status(), after);
});

test("up close a turbine shows every part, one new type in a frame, and its plain shape from far away", () => {
  const t = stand(true), [a, , plan] = t.status(), near = (p) => t.step(0, 0, new THREE.Vector3(p.x, p.y + 20, p.z + 300)), close = () => t.status().filter((s) => s.close).map((s) => s.id);
  assert.deepEqual(close(), []); near(a); assert.ok(close().includes("SEE1"));
  near(plan); assert.ok(!close().includes("SEE2"), "one that is only planned waits until someone asks"); t.plan(true); t.step(1, 0); near(plan); assert.ok(close().includes("SEE2"));
  t.step(0, 0, new THREE.Vector3(0, 9000, 0)); assert.deepEqual(close(), []); t.dispose();
});

test("blades stay on their hub when the wind turns while nobody sees them", () => {
  const scene = new THREE.Scene(), t = stand(false, scene), blades = [], at = new THREE.Vector3(), [, , plan] = t.status();
  scene.traverse((o) => { if (o.isInstancedMesh && o.material.defines?.BLADES && o.material.defines.GHOST) blades.push(o); });
  const before = t.facing; t.step(0.04); t.blow([0, 8]); for (let i = 0; i < 700; i++) t.step(0.05);
  assert.ok(Math.abs(t.facing - before) > 90); t.plan(true); t.step(0.05, 0);
  const m = new THREE.Matrix4(); blades[0].getMatrixAt(0, m); at.setFromMatrixPosition(m);
  const ahead = sizesOf({ model: "Enercon E-160", hub: 164, rotor: 163 }).ahead, a = (t.facing * Math.PI) / 180;
  assert.ok(Math.hypot(at.x - plan.x - Math.sin(a) * ahead, at.z - plan.z + Math.cos(a) * ahead) < 0.05); t.dispose();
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

test("a finger beside a thin tower still means the turbine, at the height where it is", () => {
  const t = stand(), camera = new THREE.PerspectiveCamera(50, 1, 4, 20_000), [first] = t.status(), { hub } = file().turbines[0], look = (up) => t.under(405, up, camera, 800, 800, 12)?.spot;
  camera.position.set(first.x, first.y + hub / 2, first.z + 900); camera.lookAt(first.x, first.y + hub / 2, first.z); camera.updateMatrixWorld();
  assert.ok(Math.abs(look(400).y - first.y - hub / 2) < 1 && look(400).z > first.z + 0.8 && look(400).z < first.z + 4, "halfway up, on the side of the tower that looks here"); assert.equal(t.under(470, 400, camera, 800, 800, 12), null);
  assert.equal(t.middle(camera.position), null); const { house, foot } = t.choose(first.id), side = t.middle(camera.position); assert.equal(side.y, first.y + hub); assert.ok(side.z - first.z > house / 2, "in front of the house and not in it"); assert.ok(house > 3 && house < 20 && foot > 1 && foot < 8); t.dispose();
});

test("the chosen turbine is golden from far away and has its own colors up close", () => {
  const scene = new THREE.Scene(), t = stand(false, scene), [first] = t.status(), gold = () => { let value; scene.traverse((o) => { value ??= o.material?.uniforms?.uGold?.value; }); return value; };
  t.choose(first.id); t.step(0.1, 0.1, new THREE.Vector3(first.x + 400, first.y + 50, first.z)); assert.equal(gold(), 1);
  t.step(0.1, 0.1, new THREE.Vector3(first.x + 40, first.y + 50, first.z)); assert.equal(gold(), 0); t.dispose();
});

test("each planned turbine shows only when it is in the list, and one that somebody only applied for stays paler", () => {
  const f = file(), plan = f.turbines[2]; plan.permit = "2024-10-01"; f.turbines.push({ ...plan, id: "WEA1", at: [51.815, 8.15], permit: undefined, asked: "2026-04-30" });
  const scene = new THREE.Scene(), t = stand(false, scene, f), looks = () => { for (let i = 0; i < 20; i++) t.step(0.1, 0); return t.status().map((s) => s.shows); };
  assert.deepEqual(looks(), [1, 1, 0, 0]); assert.equal(t.planned, false);
  t.plan(["WEA1"]); assert.deepEqual(looks(), [1, 1, 0, 1]); assert.equal(t.planned, true);
  t.plan(["SEE2", "WEA1"]); assert.deepEqual(looks(), [1, 1, 1, 1]);
  const faint = new Set(); scene.traverse((o) => { const a = o.material?.defines?.GHOST && o.geometry.getAttribute("aLook"); for (let i = 0; i < (a?.count ?? 0); i++) faint.add(a.getW(i)); }); assert.deepEqual([...faint].sort(), [0.5, 1]);
  assert.equal(t.choose("WEA1").id, "WEA1"); t.plan(["SEE2"]); assert.equal(t.chosen, null, "one that goes away is let go"); assert.deepEqual(looks(), [1, 1, 1, 0]);
  t.plan([]); t.choose("WEA1"); assert.deepEqual(looks(), [1, 1, 0, 1], "choosing one shows just that one");
  t.plan([]); assert.deepEqual(looks(), [1, 1, 0, 0]); t.dispose();
});

test("while people look at the turbines, a dot over each one takes the tap from far away", () => {
  const t = stand(), camera = new THREE.PerspectiveCamera(50, 1, 4, 40_000), [first] = t.status(), all = file().turbines, high = first.y + all[0].hub + all[0].rotor / 2 + 12, tap = () => t.under(400, 400, camera, 800, 800, 4);
  camera.position.set(first.x, high, first.z + 9000); camera.lookAt(first.x, high, first.z); camera.updateMatrixWorld();
  assert.equal(tap()?.dot, undefined, "no dot without the layer"); assert.equal(t.on, false);
  const before = t.status(); t.show(true); for (let i = 0; i < 20; i++) t.step(0.1, 0); assert.deepEqual(t.status(), before, "the dots come while the rotors are held still"); assert.equal(t.on, true); assert.equal(tap()?.id, all[0].id); assert.equal(tap().dot.y, t.status().find((s) => s.id === all[0].id).y + all[0].hub, "it stands for the hub");
  const dotFrom = (far) => { camera.position.setZ(first.z + far); camera.updateMatrixWorld(); return Boolean(tap()?.dot); };
  assert.ok(dotFrom(420), "it still takes a tap while it fades"); assert.ok(!dotFrom(340), "it is gone up close");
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

test("a permit says where a planned turbine will stand and how high, and what somebody applied for joins the list", () => {
  // This spot is 51.82, 8.15 in the coordinates of the authorities.
  const [, , plan] = file().turbines, utm = [441413.8, 5741360], row = (more) => ({ id: "WEA1", asked: "2024-05-01", permit: "2024-10-01", kw: 5560, hub: 166.6, rotor: 160, type: "Enercon E-160", utm, ...more });
  const with_ = (rows, own = moved) => withPermits(file().turbines, rows, own);
  const [, , known] = with_([row()]); assert.deepEqual([known.id, known.hub, known.rotor, known.permit, known.asked, known.planned], ["SEE2", 166.6, 160, "2024-10-01", undefined, plan.planned]); assert.ok(Math.hypot(known.at[0] - 51.82, known.at[1] - 8.15) < 0.0002);
  assert.deepEqual(with_([row()]).length, 3, "the one that the register has too comes once"); assert.equal(with_([row()], { ...moved, SEE2: { hub: 160 } })[2].hub, 160, "what someone put right stays");
  const old = with_([row({ utm: [utm[0] + 5000, utm[1]], permit: null, replaces: true })]).find((t) => t.id === "WEA1"); assert.deepEqual([old.planned, old.asked, old.replaces, old.permit], [true, "2024-05-01", true, undefined]);
  assert.equal(with_([row({ utm: [utm[0] + 5000, utm[1]] })], { ...moved, WEA1: { hub: 140 } }).find((t) => t.id === "WEA1").hub, 140, "also for one that only the authorities know");
  const built = file().turbines[0], over = withPermits([built], [row({ utm: [441426.8, 5742472.2], rotor: 80, hub: 100 })], {}); assert.deepEqual(over, [built], "one that runs has nothing to wait for");
  assert.equal(withPermits([built], [row({ utm: [441426.8, 5742472.2], permit: null })], {}).length, 2, "a larger one on the spot of an old one is new");
  assert.equal(with_([row({ replaces: true })])[2].replaces, true, "also with a permit");
  const wish = row({ id: "WEA2", permit: null, asked: "2026-01-01", rotor: 175 }); for (const rows of [[row(), wish], [wish, row()]]) { const list = with_(rows); assert.deepEqual([list.length, list[2].rotor, list[2].permit, list[2].asked], [3, 160, "2024-10-01", undefined], "a permit counts more than a later wish for the same spot"); }
  const near = { ...plan, id: "SEE7", at: [51.8206, 8.15] }, [a, b] = withPermits([plan, near], [row({ id: "W2", utm: [utm[0], utm[1] + 66], hub: 120 }), row()], {}).sort((x, y) => x.id.localeCompare(y.id)); assert.deepEqual([a.hub, b.hub], [166.6, 120], "each of two neighbors gets its own permit");
  const [, , bare] = with_([row({ hub: null, rotor: null, kw: null, type: null })]); assert.deepEqual([bare.hub, bare.rotor, bare.kw, bare.model, bare.permit], [plan.hub, plan.rotor, plan.kw, plan.model, "2024-10-01"], "what the list leaves empty stays as the register has it");
  assert.equal(with_([row({ utm: [utm[0] + 5000, utm[1]], hub: null })]).length, 3, "nobody can draw one without its size");
});

test("the check names what is wrong with the list of permits", () => {
  const list = () => ({ source: "Example Register", license: "CC0", read: "2026-12-27", state: "2026-10-23", permits: [{ id: "WEA1", type: "Enercon E-160", kw: 5560, hub: 166.6, rotor: 160, asked: "2024-05-01", permit: null, utm: [441414, 5741360] }] });
  const wrong = (change) => { const f = list(); change(f); return checkPermits(f, about)[0] ?? ""; };
  assert.equal(wrong(() => {}), ""); assert.match(wrong((f) => { f.state = "soon"; }), /"state"/); assert.match(wrong((f) => { f.permits = []; }), /"permits"/);
  assert.match(wrong((f) => { f.permits[0].asked = null; }), /WEA1 needs/); assert.equal(wrong((f) => { f.permits[0].hub = null; }), ""); assert.match(wrong((f) => { f.permits[0].utm = [441421]; }), /"utm"/);
  const both = (change) => { const f = file(); change(f.turbines[2]); return checkTurbines(f, about)[0] ?? ""; };
  assert.equal(both((t) => { t.permit = "2024-10-01"; }), ""); assert.match(both((t) => { t.permit = "2024-10-01"; t.asked = "2024-05-01"; }), /"permit"/);
});
