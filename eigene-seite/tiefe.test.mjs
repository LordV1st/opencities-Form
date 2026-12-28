// node --test eigene-seite/tiefe.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { between, PARTS, partAt, STOPS } from "./seite/tiefe.js";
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
  for (const [depth, word] of [[1, /humos/], [2.5, /Geschiebe/], [110, /[Mm]ergel/], [600, /[Mm]ergel/], [905, /Inoceram/], [1158, /glaukonit/], [1240, /Pflanzen/], [1470, /Pyrit|pyrit/], [1532, /Kohle/], [1585, /Zinkblende.*kalkspat/], [1605, /Goniatit/], [1644, /viel Fossilien/], [1706, /gebändert/], [1734.6, /Quarzit, hellgrau/]]) {
    assert.ok(STOPS.includes(depth) || depth === 1, `${depth} is no stop`);
    assert.match(layer(depth)[3], word, `${depth} m`);
  }
  // A new age of the earth begins where a layer does.
  for (const { from, name } of PARTS.slice(1)) if (from !== 400) assert.ok(bore.layers.some(([to]) => to === from), `${name} begins at ${from} m, in the middle of a layer`);
  assert.ok(partAt(1160.05).name !== partAt(bore.gap).name, "the gap has a part of its own");
});

test("every find on the wall hangs where the cabin stops", () => {
  for (const [depth, what] of bore.finds) assert.ok(STOPS.some((s) => Math.abs(s - depth) < 1), `${what} at ${depth} m`);
});

test("the thermometer never shows more than it can hold", () => {
  assert.deepEqual([0, 460.5, 921].map((d) => between(bore.heat, d)), [10, 23.8, 37.6]);
  assert.ok(Math.abs(between(bore.heat, bore.deep) - 62) < 0.5);
});

test("the sheet follows the cabin, and the button says what comes next", async () => {
  const asked = [], poured = [], city = { shaft: async (next) => { asked.push(next); return { bore }; } }, page = { refresh: () => asked.push("refresh"), pour: (...now) => poured.push(now), middle: () => 0.3, land: () => asked.push("land") };
  assert.ok(!tiefe.panel(city, page).slider, "nothing to pull before the ground opens");
  await tiefe.on(city);
  assert.deepEqual(asked.splice(0), [{ on: true }]);
  let { gauge, slider, text, note } = tiefe.panel(city, page);
  assert.equal(gauge.button.label, "Nach unten fahren");
  assert.ok(slider.sides[0].disabled && !slider.sides[1].disabled);
  assert.match(text, /Humus/); assert.match(note, /^Schicht 1 von 70, 0 bis 1,5 Meter/);
  gauge.button.press();
  assert.deepEqual(asked.splice(0), ["land", { ride: STOPS, middle: 0.3 }]);
  // The words change with the layer, and only the numbers in between.
  tiefe.moved({ depth: 0.3, riding: true, waits: false }); assert.deepEqual(asked.splice(0), ["refresh"]);
  assert.equal(tiefe.panel(city, page).gauge.button.label, "Anhalten");
  tiefe.moved({ depth: 0.4, riding: true, waits: false }); assert.deepEqual([asked.length, poured.length, poured.at(-1)[1].shown], [0, 1, "0 m"]);
  // Whoever pulls the slider passes hundreds of meters at once, and reads the words when the cabin is there.
  tiefe.moved({ depth: 900, riding: false, waits: false }); assert.equal(asked.length, 0);
  tiefe.moved({ depth: 905, riding: false, waits: false }); assert.deepEqual(asked.splice(0), ["refresh"]);
  ({ gauge, slider } = tiefe.panel(city, page));
  assert.deepEqual([gauge.shown, gauge.columns[0].value, gauge.foot, gauge.button.label], ["Muscheln", 37, "905 m tief", "Weiterfahren"]);
  assert.ok(slider.sides[1].label.includes("1.158")); slider.sides[0].press(); assert.deepEqual(asked.splice(0), ["land", { depth: 600, middle: 0.3 }]);
  slider.change(1735); assert.equal(asked.at(-1).depth, bore.deep);
  tiefe.moved({ depth: bore.deep, riding: false, waits: false }); tiefe.moved({ depth: bore.deep, riding: true, waits: false }); tiefe.moved({ depth: bore.deep, riding: false, waits: false });
  assert.equal(tiefe.panel(city, page).gauge.button.label, "Nach oben");
  assert.match(tiefe.onPhoto().credit, /Geologischer Dienst NRW/);
  tiefe.off(city); assert.deepEqual(asked.at(-1), { on: false });
});

test("the view goes to where the borehole is", () => {
  const { at } = tiefe.over({ near: (spots, least) => ({ at: spots[0], distance: least }) });
  assert.deepEqual(at, bore.at);
});
