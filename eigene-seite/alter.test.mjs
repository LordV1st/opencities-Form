// node --test eigene-seite/alter.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { drawnIn } from "../packages/opencities/src/builder/drawn.mjs";
import { squaresOf, TIMES, titleOf } from "./seite/alter.js";

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8")), file = read("./baualter.json"), { center } = read("../places/de/oelde/place.json"), box = drawnIn(fileURLToPath(new URL("../places/de/oelde", import.meta.url)), read("../places/de/oelde/place.json")).box, map = { center, box }, squares = squaresOf(file, map);
const wide = 111320 * Math.cos((center[0] * Math.PI) / 180), one = (...counts) => squaresOf({ grid: file.grid, cells: [[0, 0, 9, ...counts]] }, map)[0];

test("every square is 100 meters wide, less its gap, and lies on the map", () => {
  for (const { ring } of squares) {
    ring.forEach((a, k) => { const b = ring[(k + 1) % 4], long = Math.hypot((b[0] - a[0]) * 111320, (b[1] - a[1]) * wide); assert.ok(Math.abs(long - 98) < 0.6, `${long} m`); });
    const [lat, lon] = [0, 1].map((k) => ring.reduce((sum, p) => sum + p[k], 0) / 4);
    const x = (lon - center[1]) * wide, y = (lat - center[0]) * 111320;
    assert.ok(x > box[0] - 1 && y > box[1] - 1 && x < box[2] + 1 && y < box[3] + 1);
  }
  assert.equal(new Set(file.cells.map(([i, j]) => `${i},${j}`)).size, file.cells.length);
  const small = squaresOf(file, { center, box: [-6000, -6000, 6000, 6000] });
  assert.ok(small.length > 900 && squares.length === file.cells.length, `${small.length} and ${squares.length} of ${file.cells.length}`);
});

test("the time that most homes are from gives the color", () => {
  assert.equal(one(0, 0, 3, 6, 0, 0, 0, 0, 0, 0).time, 3);
  assert.equal(one(0, 0, 0, 0, 4, 0, 0, 0, 3, 3).time, 8, "the two youngest times count together");
  assert.equal(one(0, 0, 0, 0, 0, 0, 0, 0, 0, 0).time, -1);
});

test("in a tie, the time nearest to the middle gives the color, and the card names both", () => {
  const tie = one(3, 0, 0, 4, 4, 0, 0, 0, 0, 0);
  assert.equal(tie.time, 3);
  assert.equal(titleOf(tie), "Meist 1960er und 1970er Jahre");
  assert.equal(titleOf(one(3, 0, 0, 3, 0, 0, 0, 0, 0, 0)), "Meist vor 1919 und 1960er Jahre");
  assert.equal(titleOf(one(3, 0, 0, 3, 0, 3, 0, 0, 0, 0)), "Aus vielen Zeiten");
  assert.equal(titleOf(one(0, 0, 0, 0, 0, 0, 0, 0, 0, 0)), "Alter nicht veröffentlicht");
});

test("the colors only get lighter from old to new", () => {
  const light = TIMES.map(({ color }) => [1, 3, 5].map((k) => { const c = parseInt(color.slice(k, k + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; })).map(([r, g, b]) => Math.cbrt(0.2126 * r + 0.7152 * g + 0.0722 * b));
  light.slice(1).forEach((l, i) => assert.ok(l - light[i] > 0.05, `${TIMES[i].short} and ${TIMES[i + 1].short}: ${(l - light[i]).toFixed(3)}`));
});
