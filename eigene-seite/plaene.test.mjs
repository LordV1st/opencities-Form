// node --test eigene-seite/plaene.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { named, read, stateOf as worth } from "./plaene.mjs";
import { cardOf, found, here, kinOf, plansOf, stateOf, titleOf } from "./seite/plaene.js";
import { search } from "./seite/suche.js";

const json = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8")), file = json("./plaene.json"), { center } = json("../places/de/oelde/place.json"), around = (far) => plansOf(file, { center, box: [-far, -far, far, far] }), plans = around(6000), wider = around(9000);
const by = (id) => wider.find((p) => p.id === id);

test("a name is taken apart, however the town writes it", () => {
  assert.deepEqual(named('Nr.  98 "östlich des Westrickwegs" _2. vereinfachte Änderung - vorhabenbezogen -'), { nr: "98", name: "Östlich des Westrickwegs", change: "2. vereinfachte Änderung", own: true });
  assert.deepEqual(named('Nr.  87 "Schulze-Sünninghausen" -vorhabenbezogen- 2. vereinfachte Änderung'), { nr: "87", name: "Schulze-Sünninghausen", change: "2. vereinfachte Änderung", own: true });
  assert.deepEqual(named('Stromberg Nr. 10 "Gewerbegebiet West" - 1. Änderung und Ergänzung'), { village: "Stromberg", nr: "10", name: "Gewerbegebiet West", change: "1. Änderung und Ergänzung" });
  assert.deepEqual(named('Nr. 121 "Ehemaliges Molkereigelände'), { nr: "121", name: "Ehemaliges Molkereigelände" });
  assert.deepEqual(named("Nr. 117 Verlängerung der Erich-Kästner-Straße, 1. Bauabschnitt vorhabenbezogen"), { nr: "117", name: "Verlängerung der Erich-Kästner-Straße, 1. Bauabschnitt", own: true });
  assert.deepEqual(named('Nr.  97 "Nachtigällers Kamp" der Stadt Oelde - 2. Änderung'), { nr: "97", name: "Nachtigällers Kamp", change: "2. Änderung" });
  assert.deepEqual(named("Flächennutzungsplan - Berichtigung Nr. 09"), { change: "Berichtigung Nr. 9" });
  for (const p of file.plans) assert.ok((p.name ?? p.change) && !/["_]|  |vorhabenbezogen|^[\s–-]|[\s–-]$/.test(`${p.name ?? ""}${p.change ?? ""}`), titleOf(p));
});

test("a plan counts, is in the making, takes something back or was given up", () => {
  const plan = (step, more) => worth({ name: "", vschrittaktuell: step, stand: "", rechtskraft_datum: "", ...more });
  assert.equal(plan("Rechtskraft gem. § 10 (3) BauGB"), "valid");
  assert.equal(plan("Mitteilung an Behörden", { rechtskraft_datum: "2010-03-30" }), "valid");
  assert.equal(plan("Satzungsbeschluss gem. § 10 (1) BauGB"), "running");
  assert.equal(plan("Aufstellungsbeschluss gem. § 2 (1) BauGB", { stand: "1000" }), "running");
  assert.equal(plan("Aufhebung des Aufstellungsbeschlusses", { stand: "5000" }), null);
  assert.equal(plan("Beschluss zur Einstellung des Verfahrens", { stand: "4000" }), null);
  assert.equal(plan("Rechtskraft gem. § 10 (3) BauGB", { name: 'Nr. 7 "Westring" - 1. Teilaufhebung -', stand: "5000" }), "repeal");
  assert.equal(plan("Aufstellungsbeschluss gem. § 2 (1) BauGB", { name: 'Nr. 7 "Westring" - 2. Teilaufhebung', stand: "1000" }), "running", "it takes nothing back yet");
  assert.equal(plan("Rechtskraft gem. § 10 (3) BauGB", { name: 'Nr. 11a "Am Landhagen" - 9. Änderung und 1. Teilaufhebung' }), "valid");
});

test("the file names nobody at the town hall, and only outlines without holes get in", () => {
  assert.doesNotMatch(JSON.stringify(file), /person|Frau |Herr /);
  const one = (rings) => read({ features: [{ properties: { name: 'Nr. 1 "A"', planid: "DE_1__5", gruppeplanart: "BP_Plan", vschrittaktuell: "Rechtskraft", stand: "4000", rechtskraft_datum: "2001-02-03", person: "Frau Muster" }, geometry: { coordinates: [rings] } }] });
  const box = [[8.14, 51.82], [8.141, 51.82], [8.141, 51.821], [8.14, 51.821], [8.14, 51.82]];
  assert.equal(one([box])[0].hectares, 0.77);
  assert.throws(() => one([box, box]), /hole/);
});

test("the map shows what lies on it, and a larger map shows the villages too", () => {
  assert.ok(plans.length > 240 && wider.length > plans.length);
  assert.equal(wider.length, file.plans.length);
  const has = (list, title) => list.some((p) => p.title === title);
  assert.ok(!has(plans, "Sünninghausen Nr. 2 „Brede“") && has(wider, "Sünninghausen Nr. 2 „Brede“"));
  for (const p of wider.filter((p) => p.at)) assert.ok(p.across > 5 && p.across < 2500 && p.rings.every((r) => r.length > 2), p.title);
  assert.deepEqual(wider.filter((p) => !p.at).map((p) => p.title), ["Flächennutzungsplan, 42. Änderung"]);
  assert.equal(new Set(file.plans.map((p) => p.id)).size, file.plans.length);
  for (const p of file.plans) if (p.twin) assert.equal(by(p.twin).kind, "b");
});

test("where plans lie over each other, the newest comes first and what no longer counts last", () => {
  const [old, repeal, young] = [by(5555), by(5558), by(5622)], at = (...ids) => here(wider.filter((p) => ids.includes(p.id)));
  assert.deepEqual([old, repeal, young].map((p) => p.state), ["valid", "repeal", "valid"]);
  const all = at(5555, 5558, 5622);
  assert.deepEqual(all.map((x) => x.plan.title), ["Nr. 42 „Unterführung Warendorfer Straße“", "Nr. 2 „Warendorfer Straße Ost“"]);
  assert.equal(stateOf(all[1].plan, all[1].gone), "hier aufgehoben seit 20. März 1984");
  assert.equal(at(5555)[0].gone, undefined, "elsewhere the old plan still counts");
  assert.equal(at(5558)[0].plan, repeal);
  assert.equal(at(5555, 91551)[0].plan.state, "running");
});

test("the card says what a plan is, how far it is and that it binds nobody", () => {
  const running = cardOf({ plan: by(18134) }), row = (card, name) => card.rows.find(([label]) => label === name)?.[1];
  assert.equal(running.name, "Nr. 98 „Östlich des Westrickwegs“, 2. vereinfachte Änderung");
  assert.equal(row(running, "Art"), "Vorhabenbezogener Bebauungsplan, Änderung");
  assert.equal(row(running, "Schritt"), "Beteiligung der Öffentlichkeit und Behörden, begonnen am 10. Oktober 2011");
  assert.equal(row(running, "Fläche"), "etwa 690 m²");
  assert.equal(row(cardOf({ plan: by(66943) }), "Stand"), "in Kraft", "the town gives no date for this one");
  const change = cardOf({ plan: by(85866), twin: by(85869) });
  assert.equal(row(change, "Zusammen mit"), "Nr. 164 „Südlich Am Ruthenfeld II“");
  assert.match(change.note, /Ziele/);
  for (const plan of wider) { const card = cardOf({ plan }); assert.match(card.foot, /nicht verbindlich/); assert.ok(card.rows.every(([, value]) => value && !/undefined|NaN/.test(value)), card.name); }
  assert.deepEqual(kinOf(by(5564), wider).map((p) => p.change), ["1. Änderung", "1. Teilaufhebung"]);
});

test("the search finds a plan by its number and its name", () => {
  const list = [{ name: "Heidekamp", kind: "Straße" }, ...found(wider)], first = (text) => search(list, text)[0]?.name;
  assert.equal(first("Bebauungsplan 42"), "Bebauungsplan Nr. 42 „Unterführung Warendorfer Straße“");
  assert.equal(first("bebauungsplan nr. 164"), "Bebauungsplan Nr. 164 „Südlich Am Ruthenfeld II“");
  assert.equal(first("Nr. 42"), "Bebauungsplan Nr. 42 „Unterführung Warendorfer Straße“");
  assert.equal(first("Bebauungsplan Nr. 11a"), "Bebauungsplan Nr. 11a „Am Landhagen Nord – Gewerbegebiet“");
  assert.match(first("Stromberg Nr. 5"), /^Bebauungsplan Stromberg Nr\. 5 /);
  assert.match(search(list, "Bebauungsplan 4", 8, (p) => (/Nr\. 4 /.test(p.name) ? 9000 : 0))[0].name, /Nr\. 4 /, "however far away it is");
  assert.equal(first("Heidekamp"), "Heidekamp", "a street comes before the plan that is named after it");
  assert.equal(first("SØR"), undefined, "a shop that closed isn't the \"Versorgungsfläche\"");
  assert.equal(first("sudlich am ruthenfeld"), "Bebauungsplan Nr. 133 „Südlich Am Ruthenfeld“");
  assert.equal(first("Moorwiese"), "Bebauungsplan Nr. 94 „Moorwiese“");
});
