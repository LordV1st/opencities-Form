import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { drawnIn, onlyDrawn } from "../src/builder/drawn.mjs";
import { checkDraws } from "../src/check.mjs";
import { METERS } from "../src/builder/geo.mjs";
import { smoothOutside } from "../src/builder/ground.mjs";
import { packHeights, unpackHeights } from "../src/engine/heights.ts";
import { along } from "../src/engine/border-line.ts";

const center = [50, 8], kx = METERS * Math.cos((50 * Math.PI) / 180), at = ([x, y]) => [50 + y / METERS, 8 + x / kx];
/** A city whose border runs from 500 meters west to 4,000 meters east of the center, with a hole. */
const folder = mkdtempSync(join(tmpdir(), "drawn-"));
writeFileSync(join(folder, "border.json"), JSON.stringify({ source: "test", rings: [[[-500, -500], [4000, -500], [4000, 500], [-500, 500]].map(at), [[3000, -400], [3800, -400], [3800, 400], [3000, 400]].map(at)] }));

test("a place draws its square and the ground up to a little past its border", () => {
  const drawn = drawnIn(folder, { center, reach: 5000, draws: { core: 1000, past: 100 } });
  for (const spot of [[0, 0], [-900, 900], [2000, 0], [2000, 590], [4090, 0]]) assert.ok(drawn.on(spot), `${spot} is drawn`);
  for (const spot of [[-1100, 0], [2000, 620], [4120, 0], [0, 1100]]) assert.ok(!drawn.on(spot), `${spot} is only ground`);
  assert.ok(!drawn.on([3400, 0]), "a hole in the city belongs to somebody else");
  assert.ok(drawn.on([3050, 0]), "but not its edge");
  assert.ok(drawn.at(at([2000, 0])) && !drawn.at(at([2000, 900])));
  assert.deepEqual(drawn.box.map(Math.round), [-1000, -1000, 4100, 1000]);
  assert.deepEqual(drawn.view, [-700, -700, 3800, 700]);
  assert.ok(drawn.share > 1.7 && drawn.share < 2, `${drawn.share}`);
});

test("the check knows what a place may draw", () => {
  assert.deepEqual(checkDraws({ reach: 9000 }, false), []);
  assert.deepEqual(checkDraws({ reach: 9000, draws: { core: 6300, past: 500 }, borderLine: true }, true), []);
  assert.equal(checkDraws({ reach: 6000, draws: { core: 6300, past: 500 } }, true).length, 1);
  assert.equal(checkDraws({ reach: 9000, draws: { core: 6300, past: 500 } }, false).length, 1);
  assert.equal(checkDraws({ reach: 9000, borderLine: "yes" }, true).length, 1);
});

test("a place without it draws everything", () => assert.equal(drawnIn(folder, { center, reach: 5000 }), null));

test("things that touch the drawn ground stay whole", () => {
  const { at: on } = drawnIn(folder, { center, reach: 5000, draws: { core: 1000, past: 100 } }), g = (...spots) => spots.map(at).map(([lat, lon]) => ({ lat, lon }));
  const list = [{ type: "way", id: 1, geometry: g([0, 0], [0, 3000]) }, { type: "way", id: 2, geometry: g([0, 2000], [0, 3000]) }, { type: "node", id: 3, ...g([2000, 0])[0] }, { type: "relation", id: 4, members: [{ geometry: g([0, 4000]) }, { geometry: g([10, 10]) }] }];
  assert.deepEqual(onlyDrawn(list, on).map((e) => e.id), [1, 3, 4]);
});

test("the border line has a point every few meters and ends where it began", () => {
  const line = along([[0, 0], [100, 0], [100, 40]], 15);
  assert.deepEqual(line[0], [0, 0, 0]);
  assert.deepEqual(line.at(-1).slice(0, 2), [0, 0]);
  assert.ok(Math.abs(line.at(-1)[2] - (100 + 40 + Math.hypot(100, 40))) < 1e-9);
  for (let i = 1; i < line.length; i++) { const long = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); assert.ok(long > 0 && long <= 15); assert.ok(Math.abs(line[i][2] - line[i - 1][2] - long) < 1e-9); }
});

test("where only the photo is drawn, the ground is simpler, and the rest stays as it was", () => {
  const across = 17, up = Array.from({ length: across * across }, (_, k) => (k * 7919) % 23), kept = ([x]) => x <= 0, out = smoothOutside(up, across, 80, kept);
  for (let k = 0; k < up.length; k++) { const i = k % across, j = Math.floor(k / across); if (i <= 8 || (i % 4 === 0 && j % 4 === 0)) assert.equal(out[k], up[k]); }
  const at = (i, j) => out[j * across + i];
  assert.equal(at(10, 4), Math.round((at(8, 4) + at(12, 4)) / 2), "halfway between two heights it is halfway up");
  // The viewer gets every height back from fewer numbers, also on a grid whose last squares are narrower.
  for (const wide of [17, 19]) {
    const hill = Array.from({ length: wide * wide }, (_, k) => Math.round(400 * Math.sin((k % wide) / 5) * Math.cos(Math.floor(k / wide) / 7))), steps = smoothOutside(hill, wide, 80, ([x, y]) => x < -10 && y > 5).map((v, k, list) => v - (k ? list[k - 1] : 0) + 0), small = packHeights(steps, wide);
    assert.deepEqual(unpackHeights(JSON.parse(JSON.stringify(small)), wide), steps);
    assert.ok(small.text.length < steps.length * 0.7 && small.even.includes("1") && small.even.includes("0"));
  }
  assert.equal(packHeights([0, 9000, 0, 0], 2), null, "a cliff of 900 meters stays as it is");
});
