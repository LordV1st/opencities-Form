// node --test eigene-seite/hitze.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { classOf, colorAt, COOL, DATE, DAYS, heatOf, MARKET, SCALES, TIMES } from "./seite/hitze.js";
import { pack, unpack } from "./seite/raster.js";
import { sunAt } from "./seite/licht.js";
import { clock } from "./seite/laden.js";
import { hitze } from "./seite/themen/hitze.js";

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8")), file = read("./hitze.json"), heat = heatOf(file), [DAY, NIGHT] = [0, 1], [TYPICAL, EXTREME] = [0, 1];
const hex = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));

test("packed numbers come back as they were, alone and beside a picture like them", () => {
  let n = 7;
  const some = (many) => Uint8Array.from({ length: many }, () => (n = (n * 16807) % 2147483647) % 91), one = some(600), other = some(600);
  assert.deepEqual(unpack(pack(one)), one);
  assert.deepEqual(unpack(pack(other, one), one), other);
  assert.doesNotMatch(pack(one) + pack(other, one), /["\\]/, "a letter that JSON would write as two");
});

test("the file covers the whole map, and gives the values of the state", () => {
  const { center: [lat, lon], reach } = read("../places/de/oelde/place.json"), [south, west, north, east] = file.box, up = reach / 111320;
  for (const [edge, is] of [[south, lat - up], [north, lat + up], [(west + east) / 2, lon]]) assert.ok(Math.abs(edge - is) < 1e-5);
  for (const { text } of file.layers) assert.equal(text.length, file.wide * file.high);
  for (const text of [file.air.strength, file.air.ways]) assert.equal(text.length, file.air.wide * file.air.high);
  // Read from the map of the state for the same field, rounded to half and to fifths of a degree.
  assert.deepEqual([[DAY, TYPICAL], [DAY, EXTREME], [NIGHT, TYPICAL], [NIGHT, EXTREME]].map(([time, day]) => heat.degreesAt(MARKET, time, day).toFixed(1)), ["41.0", "45.0", "18.2", "22.4"]);
  assert.equal(heat.degreesAt([lat + 2 * up, lon], DAY, TYPICAL), null, "outside of the map");
});

test("a cool place is one on both days, also some steps to each side", () => {
  for (const { name, at } of COOL) for (const day of [TYPICAL, EXTREME]) for (const [n, e] of [[0, 0], [25, 0], [-25, 0], [0, 25], [0, -25]]) {
    const here = heat.degreesAt([at[0] + n / 111320, at[1] + e / 68800], DAY, day);
    assert.ok(here <= heat.degreesAt(MARKET, DAY, day) - 10, `${name}: ${here}`);
  }
  assert.equal(new Set(COOL.map((p) => p.id)).size, COOL.length);
});

test("both moments are those of the model, in summer time", () => {
  assert.deepEqual(TIMES.map(({ when }) => clock(when)), ["15:00", "05:00"]);
  assert.deepEqual(TIMES.map(({ name }) => name), ["15 Uhr", "5 Uhr"]);
  for (const { when } of TIMES) assert.equal(new Date(when).toLocaleDateString("de-DE", { day: "numeric", month: "long", timeZone: "Europe/Berlin" }), DATE);
  assert.ok(sunAt(MARKET, TIMES[NIGHT].when).up < 0, "the sun is not up yet when the night was coolest");
});

test("a class has the color of the legend in its middle, and the colors change evenly", () => {
  for (const [time, scale] of SCALES.entries()) {
    const wide = scale[1].to - scale[0].to;
    for (const [i, { to, color, name }] of scale.entries()) {
      const middle = (to === Infinity ? scale[i - 1].to + wide : to) - wide / 2;
      assert.deepEqual([classOf(middle, time).name, colorAt(middle, time)], [name, hex(color)]);
      if (to !== Infinity) assert.deepEqual([classOf(to, time), classOf(to + 0.1, time)], [scale[i], scale[i + 1]], "the edge still belongs to the cooler one");
    }
    assert.deepEqual([colorAt(-50, time), colorAt(90, time)], [hex(scale[0].color), hex(scale.at(-1).color)]);
    // The sheet shows five colors in a row, or six.
    assert.ok([5, 6].includes(scale.filter(({ short }) => short).length));
  }
});

test("a picture is clear where the model says nothing, and cold air flows only at night", () => {
  const [day, night] = [DAY, NIGHT].map((time) => heat.pictureOf(time, TYPICAL)), share = ({ colors }) => { let many = 0; for (let i = 3; i < colors.length; i += 4) many += colors[i] > 0; return many / (colors.length / 4); };
  assert.equal(share(day), 1);
  // At night there are only numbers where people live and work.
  assert.ok(share(night) > 0.05 && share(night) < 0.3, String(share(night)));
  assert.ok(!day.drift && night.drift);
  assert.equal(heat.pictureOf(NIGHT, EXTREME).drift, night.drift, "the air goes on when the day changes");
  // Cold air runs off the Mackenberg to all sides: away from its top in the north and in the south.
  const wayAt = ([lat, lon]) => { const { wide, high, flow } = night.drift, [south, west, north, east] = file.box, i = (Math.floor(((north - lat) / (north - south)) * high) * wide + Math.floor(((lon - west) / (east - west)) * wide)) * 4; return [flow[i] - 128, flow[i + 1] - 128]; };
  assert.ok(wayAt([51.7785, 8.1241])[1] < 0 && wayAt([51.7705, 8.1241])[1] > 0, `${wayAt([51.7785, 8.1241])} and ${wayAt([51.7705, 8.1241])}`);
});

test("the theme shows how it feels by day and the air at night, and takes everything back", async () => {
  const pictures = [], skies = [], city = { select() {}, wash: async (next) => { pictures.push(next); } };
  let drawn = 0;
  const helpers = { refresh: () => drawn++, sky: (next) => skies.push(next), visit() {} }, panel = () => hitze.panel(city, helpers);
  assert.match(panel().text, /geladen/);
  await hitze.on(city);
  assert.equal(pictures.at(-1).picture.drift, undefined);
  assert.match(panel().text, /fühlt es sich um 15 Uhr an wie 41 Grad, am Mühlensee wie 27 Grad/);
  assert.equal(panel().items.length, COOL.length + 1);
  assert.equal(skies.at(-1).name, "21. Juni · 15:00 Uhr");
  // Each number says by its words which of the two it is.
  assert.equal(hitze.card(await hitze.find(MARKET)).name, "Fühlt sich an wie 41 Grad");
  panel().choices[NIGHT].press();
  await new Promise((done) => setTimeout(done, 200));
  assert.match(panel().text, /am Marktplatz noch 18 Grad/);
  assert.match(panel().note, /nicht vergleichen/);
  assert.equal(panel().items.length, 0, "how cool a park stays at night, the state doesn't say");
  assert.ok(pictures.at(-1).picture.drift && drawn === 1);
  const card = hitze.card(await hitze.find(MARKET));
  assert.equal(card.name, "18 Grad um 5 Uhr früh");
  assert.deepEqual(card.table.lines.map(({ name, cells }) => [name, cells.map((c) => c.label)]), [["15 Uhr, gefühlt", ["41°", "45°"]], ["5 Uhr, Luft", ["18°", "22°"]]]);
  assert.match(hitze.card(await hitze.find(COOL[1].at)).note, /nur dort berechnet, wo/);
  // Nobody taps on exactly the same spot.
  assert.deepEqual((await Promise.all([10, 60].map((far) => hitze.find([COOL[1].at[0] + far / 111320, COOL[1].at[1]])))).map((f) => f.place?.name), ["Bergeler Wald", undefined]);
  // Both days have the same light, so another one that someone chose stays.
  panel().pick.change(EXTREME);
  assert.match(panel().text, /noch 22 Grad/);
  assert.equal(skies.filter((s) => s === null).length, 0);
  skies.at(-1).taken();
  panel().pick.change(TYPICAL);
  assert.equal(skies.at(-1), null);
  panel().pick.change(EXTREME);
  // A cool place is about the afternoon, so the way there leads back to it.
  assert.equal(hitze.visit(city, COOL[1].id).pose.at, COOL[1].at);
  assert.match(panel().text, /15 Uhr/);
  // Whoever chooses other light gets it, and the clock doesn't go on.
  skies.at(-1).taken();
  const many = skies.length;
  await new Promise((done) => setTimeout(done, 350));
  assert.deepEqual([skies.length, skies.at(-1)], [many, null]);
  hitze.off(city);
  assert.deepEqual(pictures.at(-1), { picture: null });
  assert.match(panel().text, /geladen/, "what the model says takes some megabytes and goes with the theme");
  await hitze.on(city);
  assert.match(panel().text, /41 Grad/, "it opens again with a typical afternoon");
  hitze.off(city);
});

test("a cool place that someone wants before the file is there gets its ring a little later", async () => {
  const asked = [], city = { wash: async (next) => { asked.push(Object.keys(next)[0]); } };
  hitze.panel(city, { sky() {}, refresh() {} });
  const on = hitze.on(city), { choose } = hitze.next(city, () => 0);
  await choose();
  assert.deepEqual(asked, ["picture", "choose"]);
  await on;
  hitze.off(city);
});

test("a theme that is off again before its file is there shows nothing", async () => {
  const asked = [], city = { wash: async (next) => { asked.push(next); } }, on = hitze.on(city);
  hitze.off(city);
  await on;
  assert.deepEqual(asked, [{ picture: null }]);
});
