// node --test eigene-seite/peilen.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { bearing, poseOf, turnedBy } from "./seite/ortung.js";
import { aimedAt, awayOf, closestOf, HIT, lookOf, sighted, wayTo } from "./seite/peilen.js";

const EYE = { x: 100, y: 80, z: -50 }, rad = (d) => (d * Math.PI) / 180, near = (is, should, text) => assert.ok(Math.abs(is - should) < 0.01, `${text}: ${is} instead of ${should}`);
/** An aircraft in a direction, so many degrees over the horizon and so many meters away. */
const plane = (id, facing, rise, far = 20_000) => ({ id, x: EYE.x + Math.sin(rad(facing)) * Math.cos(rad(rise)) * far, y: EYE.y + Math.sin(rad(rise)) * far, z: EYE.z - Math.cos(rad(facing)) * Math.cos(rad(rise)) * far });
/** An upright phone that looks in a direction, so many degrees over the horizon. */
const phone = (facing, rise) => turnedBy(poseOf(0, 90 + rise, 0), facing);
const one = (pose, ...where) => sighted(EYE, pose, [plane("a", ...where)])[0];

test("an aircraft in the middle of the picture is right ahead", () => {
  for (const [facing, rise] of [[0, 0], [128, 27], [310, 60], [200, 88]]) { const p = one(phone(facing, rise), facing, rise); near(p.off, 0, `${facing}, ${rise}`); near(p.far, 20_000, "distance"); }
});

test("the arrow shows the way on the picture", () => {
  near(one(phone(90, 20), 90, 30).arrow, 0, "above"); near(Math.abs(one(phone(90, 20), 90, 5).arrow), 180, "below");
  near(one(phone(90, 0), 100, 0).arrow, 90, "to the right"); near(one(phone(90, 0), 80, 0).arrow, -90, "to the left");
  // A phone on its side, whose upper edge of the picture points to the sky.
  const side = poseOf(0, 0, -90, 90);
  near(one(side, bearing(side.ahead), 10).arrow, 0, "sideways, above");
});

test("the words say how to turn and to lift the phone", () => {
  const words = (pose, ...where) => wayTo(one(pose, ...where));
  assert.equal(words(phone(350, 10), 30, 40), "Nach rechts drehen und höher halten");
  assert.equal(words(phone(30, 60), 350, 58), "Nach links drehen");
  assert.equal(words(phone(0, 10), 170, 12), "Umdrehen");
  assert.equal(words(phone(0, 70), 2, 20), "Tiefer halten");
  // Leaned back over the zenith, someone still looks the same way.
  near(one(phone(40, 89.9), 40, 30).side, 0, "straight up");
  near(one(phone(40, 60), 60, 20).side, 20, "to the right");
});

test("the one closest to the middle counts, and stays while two are about as close", () => {
  const all = (a, b) => sighted(EYE, phone(100, 30), [plane("a", 100, 30 + a), plane("b", 100, 30 - b)]);
  assert.equal(aimedAt(all(3, 5), null).id, "a"); assert.equal(aimedAt(all(5, 3), null).id, "b");
  assert.equal(aimedAt(all(5, 3), "a").id, "a", "it stays"); assert.equal(aimedAt(all(9, 3), "a").id, "b", "until the other is much closer");
  assert.equal(aimedAt(all(HIT + 1, HIT + 2), null), null, "too far out"); assert.equal(aimedAt(all(HIT + 1, HIT + 2), "a").id, "a"); assert.equal(aimedAt(all(HIT + 9, HIT + 9), "a"), null);
  assert.equal(aimedAt([], null), null);
});

test("without aircraft, the words say where someone looks", () => {
  assert.deepEqual([[128, 27], [350, 0], [181, -40], [90, 89]].map((way) => lookOf(phone(...way))), ["Blick nach Südosten, 27 Grad hoch", "Blick nach Norden", "Blick nach Süden, nach unten", "Blick nach Osten, 89 Grad hoch"]);
});

test("without one in the middle, the closest in the sky is the goal", () => {
  assert.equal(closestOf(sighted(EYE, phone(0, 0), [plane("far", 0, 10, 50_000), plane("close", 180, 40, 9000)])).id, "close");
  assert.equal(closestOf([]), null);
  assert.deepEqual([2940, 9949, 24_600].map(awayOf), ["2,9 km entfernt", "9,9 km entfernt", "25 km entfernt"]);
});

test("what is as far away as a star has an arrow, and counts from its own angle", () => {
  const to = (facing, rise) => [Math.sin(rad(facing)) * Math.cos(rad(rise)), Math.cos(rad(facing)) * Math.cos(rad(rise)), Math.sin(rad(rise))], pose = phone(100, 30);
  const sky = (...list) => sighted(EYE, pose, list.map(([id, off, reach]) => ({ id, to: to(100, 30 + off), reach })));
  near(sky(["a", 20, 4])[0].off, 20, "off"); near(sky(["a", 20, 4])[0].arrow, 0, "above");
  assert.equal(aimedAt(sky(["star", 3, 4]), null).id, "star"); assert.equal(aimedAt(sky(["star", 5, 4]), null), null, "a star counts only close to the middle");
  assert.equal(aimedAt(sky(["star", 1, 4], ["figure", 4, 12]), null).id, "star"); assert.equal(aimedAt(sky(["star", 3, 4], ["figure", 4, 12]), null).id, "figure");
  assert.equal(aimedAt(sky(["star", 5, 4]), "star").id, "star", "it stays a little"); assert.equal(aimedAt(sky(["star", 5.5, 4]), "star"), null);
});
