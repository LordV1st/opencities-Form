// node --test eigene-seite/einwohner.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { drawnIn } from "../packages/opencities/src/builder/drawn.mjs";
import { inside } from "../packages/opencities/src/builder/geo.mjs";
import { lightnessOf } from "./hell.mjs";
import { FEW, squaresOf, STEPS, wordsOf } from "./seite/einwohner.js";

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8")), file = read("./einwohner.json"), place = read("../places/de/oelde/place.json"), { center } = place, { box } = drawnIn(fileURLToPath(new URL("../places/de/oelde", import.meta.url)), place), squares = squaresOf(file, { center, box });

test("a square with few people never gives their number away, neither in the file nor on the page", () => {
  assert.equal(file.few, FEW, "Read the numbers again after a change to FEW");
  assert.ok(file.cells.every((c) => c.length === 3 && (c[2] === 0 || c[2] > FEW)));
  const few = squares.filter((s) => !s.people);
  assert.ok(few.length > 900, `${few.length}`);
  assert.equal(new Set(few.map((s) => s.tall)).size, 1, "All of them look the same");
  const said = new Set(few.map((s) => JSON.stringify(wordsOf(s))));
  assert.equal(said.size, 1);
  assert.match([...said][0], /Höchstens 10 Menschen/);
});

test("every column is as tall as the people are many, and has the color of its step", () => {
  assert.ok(squares.length > 1700 && squares.length === file.cells.length, `${squares.length} of ${file.cells.length}`);
  const sorted = squares.filter((s) => s.people).sort((a, b) => a.people - b.people);
  sorted.slice(1).forEach((s, i) => assert.ok(s.tall >= sorted[i].tall && s.below >= sorted[i].below));
  for (const { people, tall, color } of sorted) {
    assert.equal(tall / people, sorted[0].tall / sorted[0].people);
    const k = STEPS.findIndex((s) => s.color === color);
    assert.ok(people <= STEPS[k].most && people > STEPS[k - 1].most, `${people} in ${STEPS[k].label}`);
  }
  assert.ok(squares.find((s) => !s.people).tall < sorted[0].tall);
});

test("the town is full and the woods are empty, so the squares lie where they belong", () => {
  const at = (spot) => squares.find(({ ring }) => inside(spot, ring));
  // By the market square, and in the Bergeler Wald.
  assert.ok(at([51.8262, 8.1437]).people > FEW);
  assert.equal(at([51.80953, 8.16544]), undefined);
  assert.ok(file.half > 2 && file.half < 4, `Half of the people live on ${file.half} % of the land`);
});

test("the card compares a square with the others and says that its number is not exact", () => {
  const [most] = [...squares].sort((a, b) => b.people - a.people), { name, rows, foot } = wordsOf(most);
  assert.equal(name, `Etwa ${most.people} Menschen`);
  assert.deepEqual(rows, [["Im Vergleich", "mehr als in 99 von 100 bewohnten Feldern"]]);
  assert.match(foot, /leicht verändert/);
});

test("the colors only get darker from few people to many", () => {
  const light = STEPS.map(({ color }) => lightnessOf(color));
  light.slice(1).forEach((l, i) => assert.ok(light[i] - l > 0.05, `${STEPS[i].label} and ${STEPS[i + 1].label}: ${(light[i] - l).toFixed(3)}`));
});
