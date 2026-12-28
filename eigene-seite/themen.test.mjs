// node --test eigene-seite/themen.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

globalThis.AUSBLICK = true;
const { GROUPS, MENU, THEMES, answering, fitting } = await import("./seite/themen.js");
const { nearest } = await import("./seite/themen/naechste.js");
const { LINE_COLORS } = await import("../packages/opencities/src/engine/buses.ts");
const html = readFileSync(new URL("./seite/index.html", import.meta.url), "utf8");

test("every theme has what the menu needs", () => {
  assert.equal(new Set(MENU.map((t) => t.id)).size, MENU.length);
  assert.equal(new Set(MENU.map((t) => t.color)).size, MENU.length);
  for (const t of MENU) {
    assert.ok(t.name && GROUPS.some(([id]) => id === t.group), t.id);
    assert.ok(html.includes(`<symbol id="${t.icon}"`), `${t.id} has no icon`);
  }
  for (const t of THEMES) {
    assert.ok(t.line && t.layer && t.words.length && t.short.length <= 10, t.id);
    for (const what of ["on", "off", "near", "over", "panel"]) assert.equal(typeof t[what], "function", `${t.id}: ${what}`);
    assert.equal(Boolean(t.next), Boolean(t.more), t.id);
    assert.equal(Boolean(t.card), Boolean(t.taps), `${t.id}: a card needs to know which tap opens it`);
    assert.ok(html.includes(`<template id="about-${t.id}">`), `${t.id} doesn't say where its data comes from`);
  }
});

/** How light a color is, as in the rules for accessible pages. */
const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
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

test("whoever turns on what is only planned sees its color explained", () => {
  for (const [id, layer] of [["solar", "solar"], ["wind", "turbines"]]) {
    const theme = THEMES.find((t) => t.id === id), panel = (planned, all) => theme.panel({ [layer]: () => ({ all, planned }) }, { refresh() {}, next() {} }), built = { kw: 900, since: "2020-05-01" }, plans = [{ kw: 50, planned: true }, { kw: 60, planned: "2027-05-01" }];
    assert.match(panel(false, [built, ...plans]).text, /Weitere 2 sind geplant/);
    assert.deepEqual([false, true].map((planned) => panel(planned, [built, ...plans]).legend.length), [1, 2], id);
    assert.doesNotMatch(panel(false, [built]).text, /geplant/);
    assert.deepEqual([[built], [built, ...plans]].map((all) => panel(false, all).buttons.length), [0, 1]);
  }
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
