// node --test eigene-seite/ortung.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { directionIn, facingOf } from "./seite/ortung.js";

const near = (is, should, text) => assert.ok(Math.abs(((is - should + 540) % 360) - 180) < 0.01, `${text}: ${is} instead of ${should}`);

test("a phone that lies flat points where its top points", () => {
  for (const [alpha, should] of [[0, 0], [90, 270], [180, 180], [270, 90]]) near(facingOf(alpha, 0, 0), should, `alpha ${alpha}`);
});

test("tilting the phone up in the hand doesn't change the direction", () => {
  for (const beta of [0, 30, 60, 89, 90, 100]) near(facingOf(300, beta, 0), 60, `beta ${beta}`);
});

test("held sideways, the direction is that of the picture", () => {
  // The top of the phone points west, so its right side points north.
  near(facingOf(90, 0, 0, 90), 0, "turned to the left, flat");
  near(facingOf(270, 0, 0, 270), 0, "turned to the right, flat");
  near(facingOf(90, 0, -60, 90), 0, "turned to the left, tilted up");
  near(facingOf(270, 0, 60, 270), 0, "turned to the right, tilted up");
});

test("a phone without a front has no direction", () => assert.equal(facingOf(0, 135, 0), null));

test("the direction is measured from true north", () => {
  near(directionIn({ webkitCompassHeading: 90, webkitCompassAccuracy: 10 }, 0), 93.7, "iPhone");
  near(directionIn({ webkitCompassHeading: 270, webkitCompassAccuracy: 10 }, 90), 3.7, "iPhone held sideways");
  near(directionIn({ absolute: true, alpha: 270, beta: 0, gamma: 0 }, 0), 93.7, "Android");
});

test("a reading without a north counts for nothing", () => {
  assert.equal(directionIn({ absolute: false, alpha: 90, beta: 0, gamma: 0 }, 0), null);
  assert.equal(directionIn({ absolute: true, alpha: null, beta: null, gamma: null }, 0), null);
  assert.equal(directionIn({ webkitCompassHeading: 0, webkitCompassAccuracy: -1, alpha: 5, beta: 0, gamma: 0 }, 0), null);
});
