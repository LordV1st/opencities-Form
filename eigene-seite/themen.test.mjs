// node --test eigene-seite/themen.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { mock } from "node:test";

globalThis.AUSBLICK = true;
const { GROUPS, MENU, THEMES, answering, fitting } = await import("./seite/themen.js");
const { nearest } = await import("./seite/themen/naechste.js");
const { entriesOf } = await import("./seite/orte.js");
const { search } = await import("./seite/suche.js");
const { LINE_COLORS } = await import("../packages/opencities/src/engine/buses.ts");
const html = readFileSync(new URL("./seite/index.html", import.meta.url), "utf8");

const shortOf = (theme) => theme.short ?? theme.name;

test("every theme has what the menu needs", () => {
  assert.equal(new Set(MENU.map((t) => t.id)).size, MENU.length);
  assert.equal(new Set(MENU.map((t) => t.color)).size, MENU.length);
  for (const t of MENU) {
    assert.ok(t.name && GROUPS.some(([id]) => id === t.group), t.id);
    assert.ok(html.includes(`<symbol id="${t.icon}"`), `${t.id} has no icon`);
  }
  for (const t of THEMES) {
    assert.ok(t.line && t.layer && t.words.length, t.id);
    // The button below the search says what the tile says, or a word of it.
    assert.ok(shortOf(t).length <= 15 && ` ${t.name} `.includes(` ${shortOf(t)} `), `${t.id}: ${shortOf(t)}`);
    for (const what of ["on", "off", "near", "over", "panel"]) assert.equal(typeof t[what], "function", `${t.id}: ${what}`);
    assert.equal(Boolean(t.next), Boolean(t.more), t.id);
    if (t.close) assert.ok(t.visit, t.id);
    assert.equal(Boolean(t.card), Boolean(t.taps), `${t.id}: a card needs to know which tap opens it`);
    assert.ok(html.includes(`<template id="about-${t.id}">`), `${t.id} doesn't say where its data comes from`);
  }
});

/** How light a color is, as in the rules for accessible pages. */
const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
test("whoever searches for the short name of a theme gets no other theme first", () => {
  const list = entriesOf(THEMES).filter((entry) => entry.theme);
  for (const theme of THEMES) { const [first] = search(list, shortOf(theme)); assert.ok(first?.theme === theme, `${shortOf(theme)} leads to ${first?.name}`); }
});

test("the names that themes had on their buttons still find them", () => {
  const list = entriesOf(THEMES);
  for (const [word, id] of [["Dächer", "dach"], ["Touren", "tours"], ["Leitungen", "strom"], ["Baupläne", "bplan"], ["Einwohner", "einwohner"], ["Pendler", "pendler"], ["Berufsverkehr", "pendler"], ["Früher", "zeit"], ["Tiefe", "tiefe"], ["Grenze", "grenze"], ["Müll", "muell"], ["Wind", "wind"], ["Natur", "natur"], ["Solar", "solar"]]) assert.ok(search(list, word).slice(0, 2).some((entry) => entry.theme?.id === id), `${word}: ${search(list, word).map((e) => e.name)}`);
});

test("the white icon is easy to see on the color of its theme", () => {
  for (const { id, color } of MENU) assert.ok(1.05 / (light(color) + 0.05) >= 4, `${id}: ${(1.05 / (light(color) + 0.05)).toFixed(1)}`);
});

test("the black number is easy to read on the color of its bus line", () => {
  for (const color of LINE_COLORS) assert.ok((light(color) + 0.05) / 0.05 >= 4.5, color);
});

test("only themes that fit are suggested, in the order of the menu", () => {
  const theme = (id, fits) => ({ id, near: () => fits }), all = [theme("a", 0.6), theme("b", 0.2), theme("c", 5), theme("d", 0.9), theme("e", 0.7), { id: "f" }];
  assert.deepEqual(fitting(all, {}, null, 3).map((t) => t.id), ["c", "d", "e"]);
  assert.deepEqual(fitting(all, {}, null, 9).map((t) => t.id), ["a", "c", "d", "e"]);
});

test("a tap is answered by the theme that is on, and without one by the first that listens", () => {
  const [felder, natur, wind] = ["felder", "natur", "wind"].map((id) => THEMES.find((t) => t.id === id));
  assert.deepEqual([null, wind, felder, natur].map((active) => answering("onField", active).id), ["felder", "felder", "felder", "natur"]);
});

test("the next one is the nearest that nobody has seen yet", () => {
  const next = nearest(), list = [{ id: 1, at: 5 }, { id: 2, at: 1, shared: [{ id: 3 }] }, { id: 3, at: 2 }], from = (at) => at;
  assert.deepEqual([1, 2, 3].map(() => next(list, from).id), [2, 1, 2]);
});

test("a pylon is seen from close by with the sun behind and its arms in sight, whatever way its wires go", () => {
  const { visit } = THEMES.find((t) => t.id === "strom");
  for (const turn of [0, 47, 90, 200, 299.1]) for (const head of [{ high: 24, tall: 5, wide: 6.2 }, { high: 40, tall: 32, wide: 14.7 }]) {
    const { pose } = visit({ power: () => ({ all: [{ id: "n1", at: [51.8, 8.1], turn, head }] }), knoll: () => 0 }, "n1");
    assert.ok(Math.cos((pose.facing * Math.PI) / 180) > 0.55, `${turn}: ${pose.facing}`); assert.ok(pose.distance > head.wide * 1.5 && pose.distance <= 90, "close enough to look for a free side");
  }
});

test("whoever turns on what is only planned sees its color explained", () => {
  const theme = THEMES.find((t) => t.id === "solar"), panel = (planned, all) => theme.panel({ solar: () => ({ all, planned }) }, { refresh() {}, next() {} }), built = { kw: 900, since: "2020-05-01" }, plans = [{ kw: 50, planned: true }, { kw: 60, planned: "2027-05-01" }];
  assert.match(panel(false, [built, ...plans]).text, /Weitere 2 sind geplant/);
  assert.deepEqual([false, true].map((planned) => panel(planned, [built, ...plans]).legend.length), [1, 2]);
  assert.doesNotMatch(panel(false, [built]).text, /geplant/);
  assert.deepEqual([[built], [built, ...plans]].map((all) => panel(false, all).buttons.length), [0, 1]);
});

test("the slider of the wind turbines goes from today over those with a permit to those that somebody only applied for", async () => {
  const { CHURCH, stepsOf, wind } = await import("./seite/themen/wind.js"), one = (id, kw, more) => ({ id, kw, at: [51.8, 8.1], hub: 100, rotor: 100, tip: 150, ...more }), built = one("1", 900, { since: "2020-05-01" });
  const plans = [one("2", 5000, { planned: "2027-05-01", permit: "2024-10-01" }), one("3", 6000, { planned: "2028-04-01", permit: "2025-04-01", tip: 261 }), one("4", 7000, { planned: true, asked: "2026-04-30", replaces: true }), one("5", 7000, { planned: "2030-11-01", asked: "2025-06-30" })];
  const steps = stepsOf([built, ...plans]);
  assert.deepEqual(steps.map((s) => [s.name, s.mark, s.list.map((t) => t.id).join(), s.fresh.map((t) => t.id).join()]), [["Heute", "Heute", "", ""], ["Bis Ende 2027", "2027", "2", "2"], ["Bis Ende 2028", "2028", "2,3", "3"], ["Mit Anträgen", "Anträge", "2,3,4,5", "4,5"]]);
  assert.deepEqual(stepsOf([built]).map((s) => s.name), ["Heute"]);
  globalThis.document = { createElement: () => ({}) };
  let shown = null, looks = 0; const city = { turbines: (what) => { if (what?.planned) shown = what.planned; return { all: [built, ...plans] }; } }, panel = () => wind.panel(city, { refresh() {}, look() { looks++; } }), to = (i) => { panel().slider.change(i); return panel(); };
  wind.on(city); assert.deepEqual(shown, []); assert.match(panel().text, /^1 Windrad steht/); assert.equal(panel().legend.length, 1); assert.equal(wind.now(), "Windräder"); assert.deepEqual(wind.onPhoto(), { theme: "Windräder" });
  assert.match(to(1).text, /Bis Ende 2027 soll ein Windrad dazukommen, zusammen 5 Megawatt\. Es ist genehmigt/); assert.equal(panel().legend.length, 2); assert.deepEqual(shown, ["2"]);
  assert.match(to(2).text, /Bis Ende 2028 sollen 2 Windräder dazukommen, zusammen 11 Megawatt\. Alle sind genehmigt/);
  const last = to(3); assert.match(last.text, /2 geplante Windräder sind genehmigt, 2 noch nicht, zusammen 25 Megawatt\. .*ist offen/); assert.equal(last.legend.length, 3); assert.match(last.note, /Genehmigt heißt nicht gebaut/); assert.equal(looks, 1, "the view moves once and then stays"); assert.match(wind.onPhoto().theme, /geplant/);
  // What a card says about each kind. No card may claim that something is certain.
  const [allowed, , asked, dated] = plans.map((t) => wind.card(t, city));
  assert.equal(allowed.notice, "Genehmigt im Oktober 2024."); assert.equal(allowed.note, "Laut Register geplant für Mai 2027."); assert.equal(allowed.bars.length, 3);
  assert.equal(asked.notice, "Beantragt im April 2026, noch nicht genehmigt."); assert.equal(asked.note, ""); assert.match(asked.foot, /ältere Windräder ersetzen/); assert.match(allowed.foot, /kann sich ändern/); assert.match(dated.note, /November 2030/);
  assert.equal(wind.stays, true, "whoever walks still sees them"); delete globalThis.document;
  assert.equal(wind.card(built, city).bars, undefined); wind.off(city); assert.equal(wind.stays, false); assert.deepEqual(shown, []); assert.equal(wind.now(), "Windräder");
  assert.equal(CHURCH, Number(JSON.parse(readFileSync(new URL("../places/de/oelde/buildings/w37421696.json", import.meta.url), "utf8")).facts.height.value.toFixed(1)));
});

test("the journey through time names every picture that the map has, and ends today", async () => {
  const { stepsOf, zeit } = await import("./seite/themen/zeit.js"), { years } = JSON.parse(readFileSync(new URL("../places/de/oelde/past-years.json", import.meta.url), "utf8")), steps = stepsOf(years.map((y) => y.id));
  assert.equal(steps.length, years.length + 1);
  assert.deepEqual([steps[0].name, steps.at(-1).name, steps.at(-1).id], ["um 1840", "Heute", null]);
  // A photo without its day has nothing to say but "Luftbild".
  for (const { name, text } of steps) assert.ok(name && text && text !== "Luftbild", name);
  // Where another year fills a hole, the panel says so.
  const asked = [], city = { past: async (what) => { if (what) asked.push(what); return { years: years.map((y) => y.id) }; } };
  await zeit.on(city);
  assert.equal(zeit.now(), "um 1840");
  for (const [i, { id, fill }] of years.entries()) {
    zeit.panel(city, { refresh() {} }).slider.change(i);
    const { note, slider } = zeit.panel(city, { refresh() {} });
    assert.equal(slider.at, i);
    if (fill) assert.ok(note.includes(fill), `${id} doesn't say that a part of it is from ${fill}`);
  }
  // Only the picture that people stop at is loaded.
  await new Promise((r) => setTimeout(r, 400));
  assert.deepEqual(asked, [{ year: years.at(-1).id }]);
  zeit.off(city);
  assert.deepEqual(asked.at(-1), { year: null, houses: false });
});

test("the legend of the water has the colors and the depths of the map", async () => {
  const { DEPTHS, FLOOD_COLORS, SPEEDS } = await import("../packages/opencities/src/engine/flood-format.mjs"), { regen } = await import("./seite/themen/regen.js"), { swatches } = regen.panel({}, {});
  assert.deepEqual(swatches.map((s) => s.color), FLOOD_COLORS);
  assert.deepEqual(swatches.map((s) => s.name), DEPTHS.map((m) => `ab ${m < 1 ? `${m * 100} cm` : `${m} m`}`));
  // Every depth has its words, from less than the map shows to the deepest.
  assert.deepEqual([0, 1, DEPTHS.length].map((depth) => regen.card({ depth, speed: 0, rain: 1 }).name), ["Wasser unter 10 cm hoch", "Wasser 10 bis 30 cm hoch", "Wasser über 4 m hoch"]);
  // So has every speed, and shallow water has none.
  assert.deepEqual([0, ...SPEEDS].map((_, speed) => regen.card({ depth: 1, speed, rain: 1 }).rows.at(-1)[1].split(" m/s")[0]), ["unter 0,2", "0,2 bis 0,5", "0,5 bis 1", "1 bis 2", "über 2"]);
  assert.deepEqual(regen.card({ depth: 0, speed: null, rain: 1 }).rows, [["Regen", "Jahrhundertregen"]]);
});

test("without the maps of the water the slider goes back to dry ground and says why, and a depth stays with its rain", async () => {
  const { regen } = await import("./seite/themen/regen.js"), city = { flood: async () => {} }, panel = () => regen.panel(city, { refresh() {}, sky() {}, pour() {} }), real = console.error, turn = () => new Promise((done) => setTimeout(done));
  console.error = () => {};
  try {
    await regen.on(city);
    const later = regen.find({ water: new Promise((done) => setTimeout(done, 5, { depth: 3, speed: 2 })) });
    panel().slider.change(2);
    assert.deepEqual(regen.card(await later).rows, [["Regen", "Jahrhundertregen"], ["Tempo", "0,5 bis 1 m/s, also 2 bis 4 km/h"]]);
    assert.match(regen.card(await regen.find({ water: Promise.reject(new Error("no connection")) })).name, /unbekannt/);
    city.flood = async ({ level }) => { if (level) throw new Error("no connection"); };
    panel().slider.change(1);
    await turn();
    assert.equal(panel().slider.at, 0);
    assert.match(panel().text, /konnte nicht geladen werden/);
    // Someone who turns the theme off before the answer comes hears nothing of it.
    panel().slider.change(2); regen.off(city);
    await turn();
    assert.doesNotMatch(panel().text, /konnte nicht/);
  } finally { console.error = real; }
});

test("the evening of 2015 runs through in 40 seconds, and then gives the light and the water back", async () => {
  const { eveningAt, EVENING, regen } = await import("./seite/themen/regen.js"), levels = [], skies = [], glasses = [];
  const [first, last] = [0, EVENING.town.length].map(eveningAt);
  assert.deepEqual([first.clock, last.clock, first.town, last.town.toFixed(1), last.north.toFixed(1), last.air.rain], ["19:50", "23:50", 0, "86.4", "112.2", 0]);
  assert.equal(EVENING.north.length, EVENING.town.length);
  const city = { flood: async ({ level }) => { levels.push(level); } }, page = { refresh() {}, pour: (now) => glasses.push(now.shown), sky: (day) => skies.push(day) }, panel = () => regen.panel(city, page), press = () => panel().gauge.button.press();
  globalThis.document = { hidden: false };
  mock.timers.enable({ apis: ["setInterval"] });
  const pass = (seconds) => { for (let i = 0; i < seconds * 1000; i++) mock.timers.tick(1); };
  try {
    await regen.on(city);
    panel().slider.change(2);
    panel().buttons[0].press();
    assert.equal(levels.at(-1), 0);
    pass(20.1);
    assert.equal(glasses.at(-1), "21:50");
    // It waits while someone holds it, and while nobody sees the page.
    press(); pass(20); press();
    globalThis.document.hidden = true; pass(20); globalThis.document.hidden = false;
    assert.equal(glasses.at(-1), "21:50");
    pass(21);
    assert.equal(glasses.at(-1), "23:50");
    assert.match(panel().text, /86 Liter .* 112 Liter/);
    panel().buttons[0].press();
    assert.deepEqual([levels.at(-1), skies.at(-1), panel().slider.at], [2, null, 2]);
    // Whoever chooses another time of day, or another theme, ends it too.
    panel().buttons[0].press(); pass(3);
    skies.at(-1).taken();
    assert.deepEqual([levels.at(-1), skies.at(-1)], [2, null]);
    panel().buttons[0].press(); pass(3);
    regen.off(city);
    const heard = skies.length; pass(5);
    assert.deepEqual([levels.at(-1), skies.length], [0, heard]);
  } finally { mock.timers.reset(); delete globalThis.document; }
});
