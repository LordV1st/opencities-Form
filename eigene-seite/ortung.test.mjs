// node --test eigene-seite/ortung.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { directionIn, facingOf, follow } from "./seite/ortung.js";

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

/** Follows a phone that this test makes up. `reads` hands out a spot or an error, and `turns` an event with a direction. */
const phone = (patience) => {
  const heard = [], listeners = new Map(), phone = { heard, cleared: false };
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { geolocation: { watchPosition: (spot, error) => { phone.reads = spot; phone.fails = (code) => error({ code }); return 1; }, clearWatch: () => { phone.cleared = true; } } } });
  globalThis.addEventListener = (name, what) => listeners.set(name, what);
  globalThis.removeEventListener = (name) => listeners.delete(name);
  phone.turns = (heading) => listeners.get("deviceorientation")?.({ webkitCompassHeading: heading, webkitCompassAccuracy: 5 });
  phone.stop = follow({ onSpot: ({ at, course }) => heard.push([...at, course]), onFacing: (facing) => heard.push(Math.round(facing * 10) / 10), onError: (what) => heard.push(what), patience });
  return phone;
};
const spot = (more = {}) => ({ coords: { latitude: 51.8, longitude: 8.1, accuracy: 9, speed: null, heading: null, ...more } });
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

test("an error counts only when no spot follows", async () => {
  const patient = phone(20);
  patient.fails(2); patient.reads(spot());
  await wait(40);
  patient.fails(2); patient.fails(3);
  await wait(40);
  assert.deepEqual(patient.heard, [[51.8, 8.1, null]]);
  const lost = phone(20);
  lost.fails(2);
  assert.deepEqual(lost.heard, []);
  await wait(40);
  assert.deepEqual(lost.heard, ["missing"]);
  const refused = phone(20);
  refused.fails(1);
  assert.deepEqual(refused.heard, ["denied"]);
});

test("nothing comes after switching it off", async () => {
  const off = phone(20);
  off.fails(2); off.stop(); off.turns(90);
  await wait(40);
  assert.deepEqual([off.heard, off.cleared], [[], true]);
});

test("a trembling needle and someone who stands still turn nothing", () => {
  const held = phone();
  for (const heading of [90, 90.4, 89.6, 92, 359.9, 0.3]) held.turns(heading);
  held.reads(spot({ speed: 0.2, heading: 120 })); held.reads(spot({ speed: 1.4, heading: 120 }));
  assert.deepEqual(held.heard, [93.7, 95.7, 3.6, [51.8, 8.1, null], [51.8, 8.1, 120]]);
  held.stop();
});
