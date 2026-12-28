// node --test eigene-seite/denkmale.test.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { inside, metersFrom, squareMeters } from "../packages/opencities/src/builder/geo.mjs";
import { around, dayOf, modelSpots, numberOf, partsOf, read, strip } from "./denkmale.mjs";
import { streetsOf } from "./haeuser.mjs";
import { beyondOf, ringOf, spanOf } from "./seite/bau.js";
import { plain, search } from "./seite/suche.js";
import { SIGHTS } from "./seite/ziele.js";

const json = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8")), file = json("./denkmale.json"), { texts } = json("./denkmal-texte.json"), { center } = json("../places/de/oelde/place.json");
// The page is bundled, and there a JSON file needs no more than its name.
registerHooks({ resolve: (name, context, next) => ({ ...next(name, context), ...(name.endsWith(".json") && { importAttributes: { type: "json" } }) }) });
globalThis.KARTE = { center, box: [-9000, -9000, 9000, 9000] };
const { areasOf, cardOf, CHOICES, found, lineOf, LOOKS, monumentsOf, open, poseOf } = await import("./seite/denkmale.js"), { denkmal } = await import("./seite/themen/denkmal.js");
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
  for (const nr of Object.keys(texts)) assert.ok(Object.keys(texts[nr]).every((k) => ["name", "building", "model", "home", "text", "group", "since", "tall", "weg", "known"].includes(k)), nr);
});

test("a monument has all its buildings, without courtyards and slivers", () => {
  const square = (x, size) => [[x, 0], [x + size, 0], [x + size, size], [x, size]], hall = square(0, 5), house = square(5, 30), yard = [[10, 5], [20, 5], [20, 15], [10, 15]];
  assert.deepEqual(partsOf([square(-9, 0.4), hall, house, yard]), [hall, house]);
  // The state's outlines of a house, of a school with its gym and its toilets, and of two walls side by side.
  for (const [id, parts, across] of [["55", 1, 15], ["135", 3, 60], ["B004", 2, 200]]) assert.ok(by(id).rings.length === parts && by(id).across > across, id);
  assert.match(lineOf(by("89")), /^Früheres Pfarrhaus von St\. /);
});

test("a model takes the place of the state's spot, and an old station without one stays", () => {
  const ways = (points, models) => read({ features: [feature("DE_5570028_28", { type: "MultiPoint", coordinates: points.map(([lat, lon]) => [lon, lat]) })] }, { 28: { name: "Kreuz", group: "klein" } }, undefined, models)[0].rings.map((steps) => spanOf(ringOf(steps, center)).at.map((n) => Math.round(n * 1e4) / 1e4));
  assert.deepEqual(ways([[51.7761, 8.1661]]), [[51.7761, 8.1661]]);
  assert.deepEqual(ways([[51.7761, 8.1661]], { 28: [[51.7776, 8.1538]] }), [[51.7776, 8.1538]]);
  assert.deepEqual(ways([[51.8, 8.2], [51.805, 8.2], [51.81, 8.2]], { 28: [[51.8101, 8.2], [51.8001, 8.2]] }), [[51.8101, 8.2], [51.8001, 8.2], [51.805, 8.2]]);
});

test("the ring of a monument lies around its model", () => {
  for (const [id, spots] of Object.entries(modelSpots())) {
    const rings = by(id).rings;
    // Only the big Way of the Cross has an old station that is empty today.
    assert.equal(rings.length, spots.length + (id === "131"), id);
    spots.forEach((at, i) => { const [x, y] = metersFrom(at)(spanOf(rings[i]).at); assert.ok(Math.hypot(x, y) < 1, `${id}: run denkmale.mjs again, a model has moved`); });
  }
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
  const asked = [], city = { areas: async (what) => { asked.push(what); }, select() {}, knoll: () => 0 }, looked = [];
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

test("a model opens its card and leads up close, also while the theme is off", async () => {
  const asked = [], city = { areas: async (what) => { asked.push(what); }, knoll: () => 0.5, things: (list) => { city.bodies = list; } }, use = { visit() {}, lookAround(model) { city.turned = model; } };
  denkmal.start(city);
  await denkmal.on(city); denkmal.off(city); asked.length = 0;
  assert.equal(denkmal.things.length, city.bodies.length);
  const cross = denkmal.things.find(({ m }) => m.id === "16"), card = denkmal.card(denkmal.find(cross), city, use);
  assert.deepEqual(card.more.map((b) => b.name), ["Rundum ansehen"]);
  assert.equal(denkmal.close(cross), "Heranzoomen");
  const { pose, choose } = denkmal.visit(city, cross.id);
  assert.ok(pose.distance < 10 && pose.lift > 1 && pose.lift < 2.5, "it fills the view");
  choose();
  assert.deepEqual(asked, [], "no colors without the theme");
});

test("a station of the Way of the Cross has a card of its own, and all of them one together", async () => {
  const asked = [], city = { areas: async (what) => { asked.push(what); }, knoll: () => 0 }, use = { visit() {}, lookAround(model) { city.turned = model; } };
  await denkmal.on(city);
  const list = asked.at(-1).list, first = list.findIndex((a) => all[a.of].id === "131"), { stations } = json("./rundum.json")["131"];
  stations.forEach(({ at, name, model }, n) => {
    const thing = denkmal.find(first + n, [first + n]), card = denkmal.card(thing, city, use);
    assert.ok(beyondOf({ center: at, box: [0, 0, 0, 0] })(spanOf(list[first + n].ring).at) < 1, `the ring of station ${n + 1} lies elsewhere`);
    assert.equal(card.note, `Station ${n + 1}: ${name}.`);
    card.more[0].press();
    assert.equal(city.turned.model, model);
  });
  denkmal.visit(city, "131:4").choose();
  assert.equal(denkmal.find(asked.at(-1).choose).n, 4);
  denkmal.visit(city, "131").choose();
  const whole = denkmal.find(asked.at(-1).choose);
  assert.equal(denkmal.card(whole, city, use).items.length, stations.length + 1);
  assert.equal(denkmal.close(whole), "Zu Station 1");
  // The old station is empty today, so there is nothing to turn around.
  assert.deepEqual(denkmal.card(denkmal.find(first + stations.length, [first + stations.length]), city, use).more, []);
  denkmal.off(city);
});

test("a model beside the state's outline takes the taps before what lies in the ground there", () => {
  const areas = areasOf(all, all), of = (id) => all.findIndex((m) => m.id === id), only = areas.filter((a) => !a.much);
  assert.deepEqual(only.map((a) => all[a.of].id).sort(), ["7", "78"]);
  assert.ok(only.every((a) => !a.line && !a.glow && !a.dot), "nobody sees them");
  for (const [id, below] of [["7", "B012"], ["78", "B010"]]) {
    const [own, taps, ground] = [areas.findIndex((a) => a.of === of(id)), areas.findLastIndex((a) => a.of === of(id)), areas.findIndex((a) => a.of === of(below))];
    assert.ok(own < taps && taps < ground, id);
  }
  // The castle wall is no building on the map, so it takes taps in pieces while the theme is off.
  const pieces = denkmal.things.filter(({ m }) => m.id === "78"), spots = pieces.map((p) => metersFrom(p.at)(pieces[0].at)).map(([x, y]) => Math.hypot(x, y));
  assert.ok(pieces.length > 20 && spots.at(-1) > 85 && spots.every((far, i) => !i || far - spots[i - 1] < 5), "from one end to the other");
  assert.equal(denkmal.close(denkmal.find(pieces[3])), "Heranzoomen");
  assert.equal(denkmal.large(pieces[3]).tall, 5);
});

test("the search leads to the rebuilt castle and not to its place on the map, and homes stay far away", () => {
  const { at: [lat, lon] } = by("7");
  assert.equal(denkmal.same({ name: "Haus Geist", lat, lon }).id, "7");
  assert.equal(denkmal.same({ name: "Haus Geist", lat: lat - 0.002, lon }), undefined, "the bus stop");
  assert.equal(denkmal.same({ name: "Rathaus" }), undefined);
  assert.equal(denkmal.large({ m: all.find((m) => m.home && !m.building) }), null);
});

test("a rebuilt church is known as a monument, whichever model stands there", () => {
  const models = readdirSync(new URL("../places/de/oelde/models/", import.meta.url)).map((f) => json(`../places/de/oelde/models/${f}`).building);
  for (const { id, building } of all.filter((m) => m.building)) {
    assert.ok(models.includes(building), `${id}: no model stands for ${building}`);
    assert.equal(denkmal.house(building).m.id, id);
  }
  assert.equal(denkmal.house("w1"), undefined);
  assert.equal(denkmal.house(undefined), undefined);
});
