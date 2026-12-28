// node --test eigene-seite/tiefe.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { agoOf, eraAt, placeAt, rockAt, SPANS } from "./seite/erdzeit.js";
import { rideAt } from "../packages/opencities/src/engine/inside/bore.ts";
import { AGES, FINDS, PARTS, partAt, STOPS } from "./seite/tiefe.js";
import { tiefe } from "./seite/themen/tiefe.js";

const bore = JSON.parse(readFileSync(new URL("../places/de/oelde/bore.json", import.meta.url), "utf8"));
const layer = (depth) => bore.layers.find(([to]) => depth < to) ?? bore.layers.at(-1);

test("the parts of the story lie below each other, and each stop is in its own", () => {
  assert.equal(PARTS[0].from, 0);
  assert.ok(PARTS.every((p, i) => !i || p.from > PARTS[i - 1].from));
  for (const p of PARTS) if (p.stop !== undefined) assert.equal(partAt(p.stop), p, p.name);
  assert.equal(STOPS.at(-1), bore.deep);
});

test("the words fit beside the button, and the text into the low sheet of a phone", () => {
  for (const { name, age, text } of PARTS) assert.ok(name.length <= 15 && age.length <= 25 && text.length <= 155, `${name}: ${name.length}, ${age.length}, ${text.length}`);
});

test("the story says what the record says at that depth", () => {
  for (const [depth, word] of [[1, /humos/], [2.5, /Geschiebe/], [110, /[Mm]ergel/], [600, /[Mm]ergel/], [905, /Inoceram/], [1158, /glaukonit/], [1161.7, /Schieferton/], [1240, /Pflanzen/], [1470, /Pyrit|pyrit/], [1532, /Kohle/], [1585, /Zinkblende.*kalkspat/], [1605, /Goniatit/], [1644, /viel Fossilien/], [1706, /gebändert/], [1734.6, /Quarzit, hellgrau/]]) {
    assert.ok(STOPS.includes(depth) || depth === 1, `${depth} is no stop`);
    assert.match(layer(depth)[3], word, `${depth} m`);
  }
  // A new age of the earth begins where a layer does.
  for (const { from, name } of PARTS.slice(1)) if (from !== 400) assert.ok(bore.layers.some(([to]) => to === from), `${name} begins at ${from} m, in the middle of a layer`);
  assert.ok(partAt(1160.05).name !== partAt(bore.gap).name, "the gap has a part of its own");
});

test("every find on the wall hangs where the cabin stops", () => {
  for (const { at, items } of bore.finds) assert.ok(STOPS.includes(at), `${items.map((i) => i.model)} at ${at} m`);
});

test("every find says what it is, where its scan comes from and what it has to do with the borehole", () => {
  assert.deepEqual(Object.keys(FINDS).sort(), bore.finds.flatMap((s) => s.items.map((i) => i.model)).sort());
  for (const [id, { short, name, facts, why, by, license, link }] of Object.entries(FINDS)) {
    assert.ok(short.length <= 12 && name && facts.length && facts.length <= 4, id);
    assert.match(why, /Bohr|Oelde/, id);
    assert.ok(by && ["CC BY 4.0", "gemeinfrei"].includes(license), id);
    assert.match(link, /^https:\/\/sketchfab\.com\/3d-models\/[a-z0-9-]+-[0-9a-f]{32}$/, id);
  }
  const quoted = Object.values(FINDS).flatMap(({ why }) => [...why.matchAll(/„([^“]+)“/g)].map((m) => m[1])), record = bore.layers.map(([, , , text]) => text).join("\n").toLowerCase();
  for (const words of quoted) assert.ok(record.includes(words.toLowerCase()), `the record doesn't say "${words}"`);
});

test("the list of all layers has every age, and each begins where a layer does", () => {
  assert.equal(AGES.at(-1)[0], bore.deep);
  for (const [to] of AGES) assert.ok(bore.layers.some(([end]) => end === to), `${to} m`);
  assert.ok(AGES.some(([to]) => to === bore.gap));
});

test("the globe knows Oelde's way, and says the same as the shaft", () => {
  const { way, step, wide, high, across } = JSON.parse(readFileSync(new URL("./erdzeit.json", import.meta.url), "utf8")), oldest = (way.length - 1) * step;
  assert.ok(existsSync(new URL("./seite/erdzeit.webp", import.meta.url)) && wide * across <= 4096 && Math.ceil(way.length / across) * high <= 4096);
  assert.ok(Math.abs(way[0][0] - bore.at[0]) < 0.1 && way.every(([lat]) => Math.abs(lat) < 60));
  for (const { ago, name } of PARTS) assert.ok(ago % step === 0 && ago <= oldest, name);
  // Rock of every part lies there, and none from the gap.
  for (const { ago, name } of PARTS) assert.equal(rockAt(ago) === "kein Gestein aus dieser Zeit", name === "Die große Lücke", name);
  assert.equal(SPANS[0].from, oldest);
  assert.deepEqual([0, 90, 210, 320, 360].map(eraAt), ["Eiszeitalter und Gegenwart", "Kreidezeit", "Triaszeit", "Karbonzeit", "Devonzeit"]);
  assert.deepEqual([agoOf(0), agoOf(320)], ["heute", "vor 320 Mio. Jahren"]);
  assert.equal(placeAt(-1.3), "1 Grad südlich des Äquators, so wie heute Nairobi in Kenia");
  assert.match(placeAt(0.2), /^am Äquator/); assert.match(placeAt(51.8), /heute liegt/);
});

test("the thermometer never shows more than it can hold", () => {
  assert.deepEqual([0, 460.5, 921].map((d) => rideAt(bore, d).degrees), [10, 23.8, 37.6]);
  assert.ok(Math.abs(rideAt(bore, bore.deep).degrees - 62) < 0.5);
});

test("the sheet follows the cabin, and the button says what comes next", async () => {
  const moved = (depth, riding) => tiefe.moved(rideAt(bore, depth, riding)), asked = [], poured = [], city = { shaft: async (next) => { asked.push(next); return { ...rideAt(bore, 0, false), bore, scan: (name) => `scan/${name}` }; } }, page = { hint: (text) => asked.push(text), lookAround: (what) => asked.push(what), globe: (ago) => asked.push(ago), refresh: () => asked.push("refresh"), pour: (...now) => poured.push(now), middle: () => 0.3, land: () => asked.push("land") };
  assert.ok(!tiefe.panel(city, page).slider, "nothing to pull before the ground opens");
  await tiefe.on(city);
  assert.deepEqual(asked.splice(0), [{ on: true }]);
  let { gauge, slider, text, note } = tiefe.panel(city, page);
  assert.equal(gauge.button.label, "Nach unten fahren");
  assert.ok(slider.sides[0].disabled && !slider.sides[1].disabled);
  assert.match(text, /Humus/); assert.match(note, /^Schicht 1 von 70, 0 bis 1,5 Meter/);
  gauge.button.press();
  assert.deepEqual(asked.splice(0), ["land", { ride: STOPS, middle: 0.3 }]);
  // The words change with the parts of the story, and only the numbers and the small print in between.
  moved(0.3, true); assert.deepEqual(asked.splice(0), ["refresh"]);
  assert.equal(tiefe.panel(city, page).gauge.button.label, "Anhalten");
  moved(0.4, true); assert.deepEqual([asked.length, poured.length, poured.at(-1)[1].shown], [0, 1, "0 m"]);
  moved(4, true); assert.deepEqual(asked.splice(0), ["refresh"]); moved(5, true); assert.equal(asked.length, 0); assert.match(poured.at(-1)[2], /^Schicht 4 von 70/);
  // Whoever pulls the slider passes hundreds of meters at once, and reads the words when the cabin is there.
  moved(900, false); assert.equal(asked.length, 0);
  moved(905, false); assert.equal(asked.shift(), "refresh"); assert.match(asked.shift(), /^Muschel an(tippen|klicken)/); assert.equal(asked.length, 0);
  // The hint goes with the cabin.
  moved(1000, false); assert.deepEqual(asked.splice(0), [undefined]); moved(905, false); assert.equal(asked.length, 0);
  let choices, more;
  ({ gauge, slider, choices, buttons: more } = tiefe.panel(city, page));
  assert.deepEqual(choices.map((c) => c.name), ["Muschel ansehen"]);
  more[0].press(); assert.equal(asked.shift(), 90);
  assert.deepEqual([gauge.shown, gauge.columns[0].value, gauge.foot, gauge.button.label], ["Muscheln", 37, "905 m tief", "Weiterfahren"]);
  assert.ok(slider.sides[1].label.includes("1.158")); slider.sides[0].press(); assert.deepEqual(asked.splice(0), ["land", { depth: 600, middle: 0.3 }]);
  slider.change(1735); assert.equal(asked.at(-1).depth, bore.deep);
  moved(bore.deep, false); moved(bore.deep, true); moved(bore.deep, false);
  assert.equal(tiefe.panel(city, page).gauge.button.label, "Nach oben");
  assert.match(tiefe.onPhoto().credit, /Geologischer Dienst NRW/);
  // A find that is in sight between two stops can be opened too, and a photo names who made its scan.
  moved(602, false); assert.match(tiefe.onPhoto().credit, /Ammonit: Museo \[UV\] Historia Natural, CC BY 4\.0/); assert.deepEqual(tiefe.panel(city, page).choices, []);
  tiefe.off(city); assert.deepEqual(asked.at(-1), { on: false });
});

test("the view goes to where the borehole is", () => {
  const { at } = tiefe.over({ near: (spots, least) => ({ at: spots[0], distance: least }) });
  assert.deepEqual(at, bore.at);
});
