// node --test eigene-seite/denkmale.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { inside, metersFrom, squareMeters } from "../packages/opencities/src/builder/geo.mjs";
import { around, dayOf, numberOf, partsOf, read, strip } from "./denkmale.mjs";
import { streetsOf } from "./haeuser.mjs";
import { plain, search } from "./seite/suche.js";
import { SIGHTS } from "./seite/ziele.js";

const json = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8")), file = json("./denkmale.json"), { texts } = json("./denkmal-texte.json"), { center } = json("../places/de/oelde/place.json");
// The page is bundled, and there a JSON file needs no more than its name.
registerHooks({ resolve: (name, context, next) => ({ ...next(name, context), ...(name.endsWith(".json") && { importAttributes: { type: "json" } }) }) });
globalThis.KARTE = { center, box: [-9000, -9000, 9000, 9000] };
const { cardOf, CHOICES, found, lineOf, LOOKS, monumentsOf, open, poseOf } = await import("./seite/denkmale.js"), { denkmal } = await import("./seite/themen/denkmal.js");
const all = monumentsOf(file, KARTE), by = (id) => all.find((m) => m.id === id);
const feature = (nummer, geometry, more = {}) => ({ properties: { gkz: "5570028", kategorie: "Baudenkmal", nummer, bezeichnung: "Haus", datum: "3.7.1986 08:28:22", ...more }, geometry });
const box = [[8.14, 51.82], [8.1402, 51.82], [8.1402, 51.8201], [8.14, 51.8201], [8.14, 51.82]];

test("what the town deleted stays out, and so does whoever objects", () => {
  for (const nr of ["32", "34", "105", "127", "138"]) assert.ok(texts[nr].weg && !file.all.some((m) => m.id === nr), nr);
  const poly = { type: "MultiPolygon", coordinates: [[box]] }, heard = [], ask = (features, texts) => read({ features }, texts, (text) => heard.push(text)).map((m) => m.id);
  assert.deepEqual(ask([feature("DE_1_5", poly), feature("DE_1_5", poly), feature("DE_1_6", poly), feature("DE_1_7", poly, { gkz: "1" })], { 5: { name: "B" }, 6: { name: "C", weg: true }, 8: { weg: true } }), ["5"]);
  assert.deepEqual(heard, []);
  // Someone has to write words for a new one, and take out those of an old one.
  assert.deepEqual(ask([feature("DE_1_5", poly)], { 9: { name: "D" } }), []);
  assert.equal(heard.length, 2);
  assert.equal(numberOf({ kategorie: "Bodendenkmal", nummer: "DE_5570028_004a" }), "B004a");
  assert.equal(dayOf("3.7.1986 08:28:22"), "1986-07-03");
});

test("every monument has words, a day and a place on the map", () => {
  assert.equal(all.length, Object.values(texts).filter((t) => !t.weg).length);
  for (const m of all) {
    assert.ok(LOOKS[m.group] && m.name && /^(19|20)\d\d-\d\d-\d\d$/.test(m.since), m.id);
    assert.ok(m.group === "wall" ? m.long : /^[A-ZÄÖÜ0-9].*[.“]$/.test(m.text), m.id);
    assert.ok(lineOf(m).length > 5 && lineOf(m).length < 170, `${m.id}: ${lineOf(m)}`);
    assert.ok(cardOf(m).foot.includes("Denkmalliste"), m.id);
  }
  for (const nr of Object.keys(texts)) assert.ok(Object.keys(texts[nr]).every((k) => ["name", "home", "text", "group", "since", "tall", "weg", "known", "at"].includes(k)), nr);
});

test("a monument has all its buildings, without courtyards and slivers", () => {
  const square = (x, size) => [[x, 0], [x + size, 0], [x + size, size], [x, size]], hall = square(0, 5), house = square(5, 30), yard = [[10, 5], [20, 5], [20, 15], [10, 15]];
  assert.deepEqual(partsOf([square(-9, 0.4), hall, house, yard]), [hall, house]);
  // The state's outlines of a house, of a school with its gym and its toilets, and of two walls side by side.
  for (const [id, parts, across] of [["55", 1, 15], ["135", 3, 60], ["B004", 2, 200]]) assert.ok(by(id).rings.length === parts && by(id).across > across, id);
  assert.match(lineOf(by("89")), /^Früheres Pfarrhaus von St\. /);
});

test("a spot of our own takes the place of the state's", () => {
  const cross = (at) => read({ features: [{ properties: { gkz: "5570028", kategorie: "Baudenkmal", nummer: "DE_5570028_28", datum: "3.7.1986 08:28:22" }, geometry: { type: "MultiPoint", coordinates: [[8.166063, 51.77611]] } }] }, { 28: { name: "Kreuz", group: "klein", at } });
  const [far] = cross(), [near] = cross([51.777596, 8.153804]);
  assert.ok(near.rings[0][1] < far.rings[0][1] - 12000 && !("at" in near));
});

test("homes keep their address and their street to themselves, and nobody is sent there or to graves", () => {
  const streets = [...new Set([...json("./orte.json").orte.filter(([, kind]) => kind.startsWith("Straße")).map(([name]) => name), ...streetsOf(json("../places/de/oelde/road-facts.json"))])].map((name) => name.toLowerCase());
  const named = (text) => streets.find((street) => text.toLowerCase().includes(street)), touch = (a, b) => a.rings.some((r) => b.rings.some((q) => r.some((p) => inside(p, q)) || q.some((p) => inside(p, r))));
  assert.equal(named("Bürgerhaus am Markt"), "am markt");
  for (const m of all.filter((m) => m.home)) {
    assert.equal(named(`${m.name} ${m.text}`), undefined, m.id);
    // The card also names what else lies at that spot, such as the ground of the castle.
    for (const other of all) if (other !== m && touch(m, other)) assert.equal(named(other.name), undefined, `${m.id} lies on ${other.id}`);
    assert.match(cardOf(m).foot, /Privates Grundstück/);
  }
  const names = found(all);
  assert.ok(names.every((e) => open(by(e.inside))));
  assert.equal(new Set(names.map((e) => e.name)).size, names.length);
  assert.ok(!names.some((e) => /Friedhof|Grab/.test(e.name)));
  for (const kind of ["grab", "boden"]) assert.ok(!LOOKS[kind].glow && !LOOKS[kind].dot);
});

test("the search finds a monument once", () => {
  const known = new Set([...json("./orte.json").orte.map(([name]) => plain(name)), ...SIGHTS.map((s) => plain(s.name))]);
  for (const m of all.filter((m) => found([m]).length || m.known)) assert.equal(known.has(plain(m.name)), Boolean(m.known), `${m.id} ${m.name}: "known" in denkmal-texte.json is out of date`);
  assert.equal(search(found(all), "Straßenpumpe Estinghauserhof")[0].inside, "71");
  assert.equal(search(found(all), "Höhenmarke")[0].inside, "84");
  assert.equal(search(found(all), "Landwehr").length, 4);
});

test("what lies in the ground is only drawn roughly, but in the right place", () => {
  const meters = metersFrom(center), size = (ring) => Math.abs(squareMeters(ring));
  // A bent wall of 200 by 8 meters.
  const wall = [[0, 0], [100, 6], [200, 0], [200, 8], [100, 14], [0, 8]], { ring, long } = strip(wall);
  assert.ok(Math.abs(long - 200) < 2 && wall.every((p) => inside(p, ring)));
  assert.ok(size(ring) > size(wall) * 1.5 && size(ring) < size(wall) * 3.5);
  const round = around([[0, 0], [30, 0], [30, 20], [0, 20]], 10);
  assert.equal(round.length, 16);
  assert.ok([[0, 0], [30, 0], [30, 20], [0, 20]].every((p) => inside(p, round)));
  for (const m of all.filter((m) => m.id.startsWith("B"))) for (const r of m.rings) { const flat = r.map(meters), w = Math.max(...flat.map((p) => p[0])) - Math.min(...flat.map((p) => p[0])); assert.ok(w > 15, m.id); }
  assert.match(cardOf(by("B001")).foot, /ungefähr.*verboten/);
  assert.match(cardOf(by("B001c")).rows.at(-1)[1], /nur noch etwa 40 cm/);
});

test("a wall is seen from its side, and along it on a phone", () => {
  const m = { group: "wall", rings: [[[51.82, 8.14], [51.822, 8.14], [51.822, 8.1402], [51.82, 8.1402]]], at: [51.821, 8.1401], across: 222 };
  assert.equal(poseOf(m, false).facing, 90);
  assert.equal(poseOf(m, true).facing, 0);
});

test("the theme shows what people choose, and goes back to all for anything else", async () => {
  const asked = [], city = { areas: async (what) => { asked.push(what); }, select() {} }, looked = [];
  const press = (key) => denkmal.panel(city, { refresh() {}, visit() {}, look: () => looked.push(key) }).choices[Object.keys(CHOICES).indexOf(key)].press();
  await denkmal.on(city);
  const every = asked.at(-1).list;
  assert.equal(new Set(every.map((a) => a.of)).size, all.length);
  // The big Way of the Cross has 14 stations and an old one, which are chosen together.
  assert.ok(every.length > all.length + 13);
  const walls = every.findIndex((a) => a.glow === LOOKS.wall.glow);
  assert.equal(denkmal.find(walls).m.group, "wall");
  press("wall");
  assert.equal(new Set(asked.at(-1).list.map((a) => a.of)).size, 14);
  assert.deepEqual(looked, ["wall"]);
  assert.equal(denkmal.more, CHOICES.wall.more);
  const from = () => 0, pose = denkmal.next(city, from);
  assert.ok(pose.pose.at);
  const pump = denkmal.visit(city, "71");
  assert.equal(denkmal.more, CHOICES.alle.more);
  pump.choose();
  assert.equal(denkmal.find(asked.at(-1).choose).m.id, "71");
  denkmal.off(city);
  assert.equal(asked.at(-1).list, null);
});
