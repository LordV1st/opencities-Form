// node --test eigene-seite/klima.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { deflateRawSync, gzipSync } from "node:zlib";
import { meanOf as meanOfSquares, squaresIn, textOf } from "./klima.mjs";
import { against, colorOf, degrees, GROUND, MARKET, meanOf, pillarsOf, placeOf, RADIUS, specialOf, yearsOf } from "./seite/klima.js";
import { klima } from "./seite/themen/klima.js";

const file = JSON.parse(readFileSync(new URL("./klima.json", import.meta.url), "utf8")), years = yearsOf(file), pillars = pillarsOf(years), LAST = years.length - 1;
const apart = ([a, b], [c, d]) => Math.hypot((a - c) * 111320, (b - d) * 111320 * Math.cos((MARKET[0] * Math.PI) / 180));
const helpers = { refresh() {}, visit() {} };
/** A map that only notes what the theme asks of it. */
const noting = () => { const asked = []; return { asked, async pillars(next) { asked.push(next); } }; };

test("a grid of the weather service gives the squares inside the border, packed either way", () => {
  // Three rows of three squares of 10 m, from the north down.
  const grid = "NCOLS 3\nNROWS 3\nXLLCORNER 100\nYLLCORNER 200\nCELLSIZE 10\nNODATA_VALUE -999\n1 2 3\n4 5 6\n7 8 -999\n", ring = (w, s, e, n) => [[w, s], [e, s], [e, n], [w, n]];
  // A zip with one file, as small as one can be.
  const packed = deflateRawSync(grid), name = Buffer.from("grid.asc"), local = Buffer.alloc(30), entry = Buffer.alloc(46), end = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50); local.writeUInt16LE(name.length, 26);
  entry.writeUInt32LE(0x02014b50); entry.writeUInt16LE(8, 10); entry.writeUInt32LE(packed.length, 20); entry.writeUInt16LE(name.length, 28);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(1, 10); end.writeUInt32LE(30 + name.length + packed.length, 16);
  for (const bytes of [gzipSync(grid), Buffer.concat([local, name, packed, entry, name, end])]) assert.equal(textOf(bytes), grid);
  assert.deepEqual(squaresIn(grid, [ring(101, 211, 119, 229)]), [1, 2, 4, 5]);
  assert.deepEqual(squaresIn(grid, [ring(101, 201, 109, 209), ring(121, 221, 129, 229)]), [3, 7], "a city in two parts");
  assert.throws(() => squaresIn(grid, [ring(101, 201, 129, 209)]), /no value/);
  assert.throws(() => squaresIn(grid.replace("7 8 -999\n", ""), [ring(101, 211, 119, 229)]), /broken/);
  // Some grids name the middle of the corner square and not its corner.
  assert.deepEqual(squaresIn(grid.replace("XLLCORNER 100", "XLLCENTER 105").replace("YLLCORNER 200", "YLLCENTER 205"), [ring(101, 211, 119, 229)]), [1, 2, 4, 5]);
  assert.equal(meanOfSquares([81, 82, 84], 0.1, 2), 8.23);
});

test("every year has its mean and its rain, and its days from 1951 on", () => {
  assert.deepEqual([years[0].year, years[LAST].year, years.length], [file.first, file.last, file.last - file.first + 1]);
  for (const y of years) {
    assert.ok(y.mean > 6.5 && y.mean < 13 && y.rain > 300 && y.rain < 1300, JSON.stringify(y));
    for (const kind of ["hot", "frost", "snow"]) assert.equal(y[kind] === null, y.year < 1951, `${kind} in ${y.year}`);
  }
  // The state shows the same grids as stripes for each town, and there Oelde has these.
  assert.deepEqual([[1881, 1910], [1961, 1990], [1991, 2020], [2016, 2025]].map((span) => degrees(meanOf(years, "mean", ...span))), ["8,7", "9,1", "10,2", "11,0"]);
});

test("one pillar for each year stands around the fountain, with room to walk through", () => {
  assert.equal(pillars.length, years.length);
  for (const [i, p] of pillars.entries()) {
    assert.ok(Math.abs(apart(p.at, MARKET) - RADIUS) < 0.01);
    assert.ok(Math.abs(p.tall - (years[i].mean - GROUND)) < 1e-9 && p.tall > 1, "even the coldest year is taller than a child");
    // Its front looks at the fountain.
    assert.ok(Math.abs(((((p.facing - p.way) % 360) + 360) % 360) - 180) < 1e-6);
  }
  const gaps = pillars.slice(1).map((p, i) => apart(p.at, pillars[i].at) - p.wide), doors = gaps.filter((_, i) => years[i + 1].year % 10 === 0);
  assert.ok(Math.min(...gaps) > 0.05, `two pillars touch: ${Math.min(...gaps)}`);
  assert.ok(Math.min(...doors) > 0.6, `nobody fits through at a decade: ${Math.min(...doors)}`);
  // It still fits when some more years have passed.
  const later = pillarsOf([...years, ...Array.from({ length: 15 }, (_, i) => ({ ...years[LAST], year: file.last + 1 + i }))]);
  assert.ok(Math.min(...later.slice(1).map((p, i) => apart(p.at, later[i].at) - p.wide)) > 0.02);
});

test("a warmer year never has a cooler color", () => {
  const light = (color) => Number(`0x${color.slice(1)}`), all = Array.from({ length: 61 }, (_, i) => colorOf(6 + i / 10)), seen = all.filter((c, i) => c !== all[i - 1]);
  assert.equal(new Set(seen).size, seen.length, "a color comes back");
  assert.equal(seen.length, 16);
  assert.ok(light(seen[0]) < light(seen[7]), "cold is dark blue");
  assert.notEqual(colorOf(8), colorOf(9)); assert.notEqual(colorOf(10), colorOf(11));
});

test("the words fit the numbers that people read", () => {
  assert.deepEqual([[10.96, 8.67], [7.59, 8.67], [8.72, 8.67], [8.64, 8.67]].map(([a, b]) => against(a, b)), ["2,3 Grad wärmer als", "1,1 Grad kälter als", "so warm wie", "0,1 Grad kälter als"]);
  const of = (year) => placeOf(years, years.find((y) => y.year === year));
  assert.deepEqual([of(1940), of(2024)], [{ place: 1, warm: false }, { place: 1, warm: true }]);
  assert.deepEqual(specialOf(years).map(({ year, name }) => `${year} ${name}`), ["1940 Das kälteste Jahr", "1959 Das trockenste Jahr", "1963 Der meiste Schnee", "2022 Die meisten heißen Tage", "2023 Das nasseste Jahr", "2024 Das wärmste Jahr"]);
});

test("the theme puts up the pillars, follows the slider and takes everything back", async () => {
  const city = noting(), { asked } = city, panel = () => klima.panel(city, helpers);
  assert.match(panel().text, /geladen/);
  assert.equal(klima.now(), null);
  await klima.on(city);
  assert.equal(asked[0].list.length, years.length);
  assert.deepEqual(asked[1], { mark: String(file.last) }, "it opens with the last year");
  assert.equal(klima.now(), `Klima ${file.last}`);
  const { slider, items, note } = panel();
  assert.deepEqual([slider.at, slider.steps.length, slider.track.length], [LAST, years.length, years.length]);
  assert.deepEqual(slider.marks.map(({ at, name }) => slider.steps[at].name.startsWith(`${name} · `)), [true, true, true, true]);
  assert.equal(items.length, 7);
  assert.match(note, /nicht in Oelde gemessen/);
  slider.change(1940 - 1881);
  assert.deepEqual([asked.at(-1), slider.steps[1940 - 1881].name], [{ mark: "1940" }, "1940 · 7,6 Grad"]);
  assert.match(panel().text, /^1940 war 1,1 Grad kälter als das Mittel von 1881 bis 1910\. Damals waren 8,7 Grad üblich, von 20\d\d bis 20\d\d waren es 1\d,\d\.$/);
  // Whoever taps a pillar finds its year on the slider afterwards.
  const card = klima.card(klima.find("1971"));
  assert.equal(panel().slider.at, 1971 - 1881);
  assert.deepEqual([card.name, card.table.head.length, card.table.lines.length], ["1971 · 9,2 Grad", 3, 5]);
  assert.doesNotMatch(card.foot, /1951/);
  const early = klima.card(klima.find("1900"));
  assert.match(early.foot, /erst ab 1951/);
  assert.deepEqual(early.table.lines.map((l) => l.cells[0] === null), [false, true, true, true, false]);
  assert.match(klima.card(klima.find("1986")).note, /^So warm wie das Mittel/);
  await klima.visit(city, "2024").choose();
  assert.deepEqual(asked.at(-1), { choose: "2024" });
  klima.off(city);
  assert.deepEqual(asked.at(-1), { list: null });
});

test("a theme that is off again before its file is there shows nothing", async () => {
  const city = noting(), on = klima.on(city);
  klima.off(city);
  await on;
  assert.deepEqual(city.asked, [{ list: null }]);
});
