import assert from "node:assert/strict";
import { test } from "node:test";
import { fileOf, frameOf, SHAPES, sign, wordsOf } from "./seite/bild.js";
import { setTimeout as wait } from "node:timers/promises";
import { age } from "./seite/themen/age.js";
import { regen } from "./seite/themen/regen.js";
import { wege } from "./seite/themen/wege.js";
import { zeit } from "./seite/themen/zeit.js";

test("the frame has its shape, fits into the map and stands in its middle", () => {
  for (const [width, height] of [[390, 706], [860, 750], [586, 390], [320, 120]]) for (const shape of SHAPES) {
    const f = frameOf(shape, width, height);
    assert.ok(f.width <= width && f.height <= height && f.x >= 0 && f.y >= 0, shape.name);
    assert.ok(f.width === width || f.height === height, `${shape.name} could be larger`);
    if (shape.ratio) assert.ok(Math.abs(f.width / f.height / shape.ratio - 1) < 0.02, shape.name);
    assert.ok(Math.abs(width - f.width - 2 * f.x) <= 1 && Math.abs(height - f.height - 2 * f.y) <= 1);
  }
});

/** Writes on a picture that only remembers what it is told. Each letter is as wide as half its height. */
const write = (width, height, words) => {
  const lines = [];
  sign({ font: "", createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, measureText(text) { return { width: text.length * parseFloat(this.font.split(" ")[1]) * 0.5 }; }, fillText(text, x, y) { lines.push({ text, x, y, wide: this.measureText(text).width }); } }, width, height, words);
  return lines;
};

test("every photo names its sources, and all of the words are on it", () => {
  const words = wordsOf({ host: "oelde.example", theme: "1962", credit: "Luftbild von 1962: Hansa Luftbild AG (Urheber), Landesarchiv NRW (Eigentümer), Bestand RW 0230" });
  for (const [width, height] of [[2141, 3875], [3840, 2160], [2880, 2880], [390, 706], [390, 219]]) {
    const lines = write(width, height, words), all = lines.map((l) => l.text).join(" ").replaceAll("\u00a0", " ");
    for (const part of ["Oelde erkunden · 1962", "© OpenStreetMap-Mitwirkende", "OpenCities", "Geobasis NRW", "Hansa Luftbild AG", "oelde.example/quellen"]) assert.ok(all.includes(part), `${part} is missing at ${width} x ${height}`);
    for (const { text, x, y, wide } of lines) assert.ok(x > 0 && x + wide <= width && y > 0 && y < height, `„${text}“ leaves the picture at ${width} x ${height}`);
    assert.equal(new Set(lines.map((l) => l.y)).size, lines.length, "two lines lie over each other");
  }
});

test("a long title stays on a tall photo, in letters larger than those of the sources", () => {
  for (const [width, height] of [[219, 390], [397, 706], [2160, 3840]]) {
    const lines = write(width, height, wordsOf({ host: "oelde.example", theme: "Bäume und Felder wie am 28. September 2026" })), title = lines.at(-1);
    assert.ok(title.x + title.wide <= width - title.x + 0.01, `The title is ${title.wide} of ${width} wide`);
    assert.ok(title.wide / title.text.length > lines[0].wide / lines[0].text.length);
  }
});

test("the words on the frame break where those on the photo do", () => {
  const words = wordsOf({ host: "oelde.example" });
  assert.deepEqual(write(390, 706, words).map((l) => l.text), write(390 * 5, 706 * 5, words).map((l) => l.text));
});

test("only the photo of 1962 needs a credit of its own", async (t) => {
  let there = null, broken = false;
  const city = { past: async ({ year } = {}) => { if (broken) throw new Error("offline"); if (year !== undefined) there = year; return { years: ["1840", "1962", "1980"], year: there }; } };
  const pull = async (to) => { zeit.panel(city, { refresh() {} }).slider.change(to); await wait(220); return zeit.onPhoto(); };
  assert.deepEqual(zeit.onPhoto(), { theme: "Heute", credit: undefined });
  await zeit.on(city);
  assert.match((await pull(1)).credit, /Hansa Luftbild AG.*Landesarchiv NRW.*RW 0230/);
  // The photo names what lies on the map, and not what someone chose that never came.
  t.mock.method(console, "error", () => {});
  broken = true;
  assert.equal((await pull(2)).theme, "1962");
  assert.ok(zeit.onPhoto().credit);
  broken = false;
  assert.deepEqual(await pull(2), { theme: "1980", credit: undefined });
  assert.deepEqual(await pull(3), { theme: "Heute", credit: undefined });
  zeit.off(city);
  assert.equal(wordsOf({ host: "x", credit: "" }).credits.length, 3);
});

test("a photo of the water of heavy rain says what it is, and whose", async () => {
  const city = { flood: async () => ({}) }, helpers = { refresh() {}, sky() {}, pour() {} }, press = (name) => regen.panel(city, helpers).buttons.find((b) => b.name.startsWith(name)).press();
  await regen.on(city);
  const water = regen.onPhoto(), { slider } = regen.panel(city, helpers);
  assert.match(water.theme, /^Starkregen, Jahrhundertregen$/);
  assert.match(water.credit, /© BKG \(\d{4}\) dl-de\/by-2-0.*Orientierung/);
  // Dry ground is the map as always.
  slider.change(0);
  assert.deepEqual(regen.onPhoto(), {});
  press("10. August");
  assert.match(regen.onPhoto().theme, /^10\. August 2015, 19:50 Uhr$/);
  assert.match(regen.onPhoto().credit, /Deutscher Wetterdienst/);
  press("Zurück");
  regen.off(city);
});

test("a photo of colored fields says what the colors are about, and whose numbers they are", () => {
  assert.deepEqual(wege.onPhoto(), { theme: "Wege: Supermarkt zu Fuß", credit: "Wege: © IT.NRW, dl-de/by-2-0" });
  assert.match(age.onPhoto().credit, /Zensus 2022.*dl-de\/by-2-0/);
});

test("a photo is called by the time in Oelde", () => assert.equal(fileOf(Date.parse("2026-12-28T10:05:54Z")), "oelde-2026-12-28-11-05-54.jpg"));
