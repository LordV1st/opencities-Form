import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { numberOf } from "../src/builder/charging-feeds.mjs";
import { pointsOf, registerOf, rowsOf, stationsOf } from "../src/builder/charging.mjs";
import { checkCharging } from "../src/check.mjs";
import { chargingOf } from "../src/engine/charging.ts";
import { PART } from "../src/engine/charging-kit.ts";
import { LOOKS, MAKES } from "../src/engine/charging-models.ts";
import { kindOf, lookOf, postShape, SIZE, stateOf } from "../src/engine/charging-shapes.ts";

const center = [51.8256, 8.1443], HEAD = ["Ladeeinrichtungs-ID", "Betreiber", "Status", "Nennleistung Ladeeinrichtung [kW]", "Inbetriebnahmedatum", "Breitengrad", "Längengrad", "Öffnungszeiten", ...[1, 2, 3, 4, 5, 6].flatMap((n) => [`Steckertypen${n}`, `Nennleistung Stecker${n}`, `EVSE-ID${n}`])];
const row = (id, by, more = {}) => HEAD.map((h) => ({ "Ladeeinrichtungs-ID": id, Betreiber: by, Status: "In Betrieb", "Nennleistung Ladeeinrichtung [kW]": "30", Inbetriebnahmedatum: "04.06.2024", Breitengrad: "51,8268", Längengrad: "8,1423", Öffnungszeiten: "247", Steckertypen1: "AC Typ 2 Steckdose", "Nennleistung Stecker1": "22", "EVSE-ID1": "\"DE*AB*E1\n\"", ...more })[h] ?? "").join(";");
const csv = ["Ladesäulenregister;;", "Letzte Aktualisierung vom: 08.12.2026;;", HEAD.join(";"),
  row("1", "Muster GmbH", { Steckertypen2: "\"DC Fahrzeugkupplung Typ Combo 2 (CCS); DC CHAdeMO\"", "Nennleistung Stecker2": "62,5; 50" }), row("2", "Erika Muster"), row("3", "Fern AG", { Breitengrad: "52,8" })].join("\r\n");
const live = [{ opening_times: { twentyfourseven: true }, charging_pool: [{ evses: [{ evse_id: "DE*AB*E1", connectors: [{ standard: "IEC_62196_T2", max_electric_power: 11000 }] }, { evse_id: "de*ab*e9", connectors: [{ standard: "IEC_62196_T2_COMBO", max_electric_power: 150000 }] }] }] }];
const spots = [
  { id: "hall", name: "Hall", street: "Street 1", operator: "Example", posts: [{ at: [51.8268, 8.1423], facing: 0, points: [{ register: "1.1", live: "DEABE1" }, { register: "1.2" }] }] },
  { id: "fast", name: "Fast", street: "Street 2", posts: [{ at: [51.827, 8.143], facing: 90, guess: true, points: [{ live: "DEABE9" }] }], loose: [{ live: "GONE" }] },
];
const near = ([lat, lon]) => Math.abs(lat - center[0]) < 0.05 && Math.abs(lon - center[1]) < 0.08;
const read = () => { const { edition, devices } = registerOf(csv, near), { stations, lost } = stationsOf(spots, devices, pointsOf(live)); return { edition, devices, lost, file: { source: "Register", license: "CC0", live: "Live", edition, read: "2026-12-27", stations } }; };
const about = { center, reach: 6000, sources: [{ name: "Register", license: "CC0" }, { name: "Live", license: "CC0" }] };

test("a table can hold quotes, line breaks and semicolons in a field", () => {
  assert.deepEqual([...rowsOf('a;"b;c\n""d""";e\r\nf;;\n')], [["a", 'b;c\n"d"', "e"], ["f", "", ""], [""]]);
});

test("the register comes first, and live data fills in what it doesn't have", () => {
  const { edition, devices, lost, file: { stations: [hall, fast] } } = read();
  assert.equal(edition, "2026-12-08"); assert.deepEqual([...devices.keys()], ["1", "2"], "without the one far away");
  assert.deepEqual(hall.posts[0].points, [{ kw: 22, plugs: ["Typ 2"], socket: true, live: "DEABE1" }, { kw: 62.5, plugs: ["CCS", "CHAdeMO"] }]);
  assert.equal(hall.since, "2024-06-04"); assert.equal(hall.always, true); assert.equal(hall.posts[0].kw, 30);
  assert.deepEqual(fast, { id: "fast", name: "Fast", street: "Street 2", always: true, posts: [{ at: [51.827, 8.143], facing: 90, guess: true, points: [{ kw: 150, plugs: ["CCS"], live: "DEABE9" }] }] });
  assert.deepEqual(lost, ["GONE"]);
  assert.equal(numberOf("DE*wln*EP001745 "), "DEWLNEP001745");
});

test("a post names its make with a source, for the whole station or by itself", () => {
  const { devices } = read(), device = (name, more) => ({ name, source: "https://example.org/a", checked: "2026-12-27", ...more }), [hall] = spots, two = { ...hall, model: "duo", device: device("Duo", { likely: "The same operator has it elsewhere" }), posts: [...hall.posts, { ...hall.posts[0], model: "hyc150", look: "mer", device: device("Hyper") }] };
  const [{ posts, ...rest }] = stationsOf([two], devices, pointsOf(live)).stations;
  assert.deepEqual(posts.map(({ model, look, device: d }) => [model, look, d]), [["duo", undefined, { name: "Duo", likely: true }], ["hyc150", "mer", { name: "Hyper" }]]);
  assert.ok(!("model" in rest) && !("device" in rest));
  assert.throws(() => stationsOf([{ ...hall, device: { name: "Duo" } }], devices, pointsOf(live)), /"source"/);
});

test("operators that can be private people are only marked, never kept", () => {
  const { devices, file } = read();
  assert.equal(devices.get("1").company, true); assert.equal(devices.get("2").company, false);
  assert.doesNotMatch(JSON.stringify([...devices]) + JSON.stringify(file), /Muster/);
});

test("the check finds what is wrong", () => {
  const { file } = read(), wrong = (change) => { const f = structuredClone(file); change(f); return checkCharging(f, about).join(" "); };
  assert.deepEqual(checkCharging(file, about), []);
  assert.match(wrong((f) => { f.source = "Other"; }), /credit/);
  assert.match(wrong((f) => { f.live = "Other"; }), /"live"/);
  assert.match(wrong((f) => { f.stations[1].id = "hall"; }), /"id" of its own/);
  assert.match(wrong((f) => { f.stations[0].posts[0].at = [52.9, 8]; }), /posts on the map/);
  assert.match(wrong((f) => { f.stations[0].posts[0].points[0].plugs = ["Plug"]; }), /"plugs"/);
  assert.match(wrong((f) => { f.stations[1].posts[0].points[0].live = "DEABE1"; }), /twice/);
  assert.match(wrong((f) => { Object.assign(f.stations[0].posts[0], { model: "unknown", device: { name: "A" } }); }), /"model"/);
  assert.match(wrong((f) => { f.stations[0].posts[0].model = "duo"; }), /"device"/);
});

test("a free point makes a station free, and one that says nothing never does", () => {
  const { file: { stations: [hall] } } = read(), two = { ...hall, loose: [{ kw: 22, plugs: ["Typ 2"], live: "B" }] }, say = (o) => stateOf(two, new Map(Object.entries(o)));
  assert.equal(stateOf(two, null), "idle"); assert.equal(say({}), "silent"); assert.equal(say({ DEABE1: "off" }), "silent");
  assert.equal(say({ DEABE1: "busy" }), "busy"); assert.equal(say({ DEABE1: "busy", B: "off" }), "busy"); assert.equal(say({ DEABE1: "busy", B: "free" }), "free");
});

test("posts have their size, and the kind that fits their power", () => {
  for (const kind of ["slow", "fast", "power"]) for (const many of [1, 2, 3, 4]) {
    const g = postShape(kind, many); g.computeBoundingBox();
    assert.ok(Math.abs(g.boundingBox.max.y - SIZE[kind][2]) < 1e-6, `${kind} is as tall as it should be`); assert.ok(g.boundingBox.min.y < -0.2, "its plinth reaches into the ground");
    assert.ok(g.attributes.position.count < 6000 && [...g.attributes.position.array].every(Number.isFinite));
  }
  const kinds = [[22, "Typ 2"], [50, "CCS"], [22, "CCS"], [150, "CCS"]].map(([kw, plug]) => kindOf({ points: [{ kw, plugs: [plug] }] }));
  assert.deepEqual(kinds, ["slow", "fast", "fast", "power"]);
});

test("every make has its size, a light for each point, and lettering that lies on it", () => {
  const socket = { kw: 22, plugs: ["Typ 2"], socket: true }, ccs = { kw: 150, plugs: ["CCS"] }, old = { kw: 50, plugs: ["CHAdeMO"] };
  const sets = { hyc150: [[ccs], [ccs, ccs]], hyc300: [[ccs, ccs, old], [ccs, old, ccs, socket]], hyc50: [[ccs, ccs]], ionity: [[ccs]], terra53: [[{ kw: 43, plugs: ["Typ 2"] }, old, ccs]], cito: [[ccs, socket]], chargepost: [[ccs, ccs]] };
  for (const [model, make] of Object.entries(MAKES)) for (const points of sets[model] ?? [[socket], [socket, socket]]) for (const look of [undefined, ...LOOKS]) {
    const { size, shape } = lookOf({ model, look, points }), g = shape(), { position, uv, aPart } = g.attributes, seen = new Set(), name = `${model} ${look} with ${points.length}`; g.computeBoundingBox();
    assert.equal(size, make.size); assert.ok([...position.array, ...g.attributes.normal.array].every(Number.isFinite), name);
    if (!(model === "emh3" && look === "wall") && look !== "westfalen") assert.ok(Math.abs(g.boundingBox.max.y - size[2]) < 0.05, `${name} is ${g.boundingBox.max.y.toFixed(2)} m tall`);
    assert.ok(g.boundingBox.min.y < -0.15, `${name} reaches into the ground`); assert.ok(position.count < 24000, `${name} has ${position.count} corners`);
    for (let i = 0; i < aPart.count; i++) if (aPart.getX(i) === PART.lamp) seen.add(Math.floor(Math.min(0.999, uv.getX(i)) * points.length));
    assert.equal(seen.size, points.length, `${name} has a light for each point`);
  }
});

test("a post without a known make looks typical, and those that are alike share one shape", () => {
  const points = [{ kw: 22, plugs: ["Typ 2"], socket: true }], post = (more) => lookOf({ points, ...more }).key;
  assert.equal(lookOf({ points }).size, SIZE.slow); assert.equal(post({ model: "duo" }), post({ model: "duo", live: "A" })); assert.notEqual(post({ model: "duo" }), post({}));
});

const stand = (wake = () => {}) => {
  const uniforms = { uSun: { value: new THREE.Vector3(-0.6, 0.6, 0.5).normalize() }, uNight: { value: 0 } }, spot = ([lat, lon]) => [(lon - center[1]) * 68800, -(lat - center[0]) * 111320];
  return { spot, city: chargingOf({ file: read().file, ground: () => 7, scene: new THREE.Scene(), uniforms, dense: () => 1, spot, still: true, wake }) };
};

test("only posts near the eye are drawn, and a click finds one of them", () => {
  let asked = 0;
  const { city, spot } = stand(() => { asked++; }), [x, z] = spot([51.8268, 8.1423]);
  city.step(0, new THREE.Vector3(x, 10, z + 3000)); assert.equal(city.status().drawn, 0); assert.equal(asked, 0);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 5000);
  camera.position.set(x, 8, z - 5); camera.lookAt(x, 7.7, z); camera.updateMatrixWorld();
  city.step(0, camera.position); assert.equal(city.status().drawn, 1, "a frame shapes only one new make"); assert.equal(asked, 1, "and asks for the next one");
  city.step(0, camera.position); assert.equal(city.status().drawn, 2); assert.equal(asked, 1);
  assert.equal(city.under(250, 250, camera, 500, 500, 3).id, "hall"); assert.equal(city.under(20, 250, camera, 500, 500, 3), null);
  assert.equal(city.choose("fast").state, "idle"); city.hear(new Map([["DEABE9", "free"], ["DEABE1", "busy"]]));
  assert.deepEqual(city.all().map((s) => s.state), ["busy", "free"]);
  city.show(true); city.show(false); assert.equal(city.chosen, null, "it is let go with the dots");
  city.dispose();
});
