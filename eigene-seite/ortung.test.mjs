// node --test eigene-seite/ortung.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { compass, directionIn, facingOf, follow, poseOf, turnedBy } from "./seite/ortung.js";

const near = (is, should, text) => assert.ok(Math.abs(((is - should + 540) % 360) - 180) < 0.01, `${text}: ${is} instead of ${should}`);

test("a phone that lies flat points where its top points", () => {
  for (const [alpha, should] of [[0, 0], [90, 270], [180, 180], [270, 90]]) near(facingOf(alpha, 0, 0), should, `alpha ${alpha}`);
});

test("tilting the phone up in the hand doesn't change the direction", () => {
  for (const beta of [0, 30, 60, 89, 90, 100, 135, 180]) near(facingOf(300, beta, 0), 60, `beta ${beta}`);
});

test("held sideways, the direction is that of the picture", () => {
  // The top of the phone points west, so its right side points north.
  near(facingOf(90, 0, 0, 90), 0, "turned to the left, flat");
  near(facingOf(270, 0, 0, 270), 0, "turned to the right, flat");
  near(facingOf(90, 0, -60, 90), 0, "turned to the left, tilted up");
  near(facingOf(270, 0, 60, 270), 0, "turned to the right, tilted up");
});

test("a phone without a front has no direction", () => assert.equal(facingOf(0, 142, 0, 180), null));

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
  phone.leans = (e) => listeners.get("deviceorientation")?.({ webkitCompassAccuracy: 5, ...e });
  phone.turns = (heading) => phone.leans({ webkitCompassHeading: heading });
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

test("an iPhone that leans back to the sky doesn't turn the map around", () => {
  const raised = phone();
  // Its needle is measured from the upper end, which points behind the person then.
  for (let beta = 40; beta <= 130; beta++) raised.leans({ alpha: 77, beta, gamma: 0, webkitCompassHeading: beta > 90 ? 20 : 200, timeStamp: beta * 16 });
  assert.deepEqual(raised.heard, [203.7]);
  raised.stop();
});

test("a trembling needle and someone who stands still turn nothing", () => {
  const held = phone();
  for (const heading of [90, 90.4, 89.6, 92, 359.9, 0.3]) held.turns(heading);
  held.reads(spot({ speed: 0.2, heading: 120 })); held.reads(spot({ speed: 1.4, heading: 120 }));
  assert.deepEqual(held.heard, [93.7, 95.7, 3.6, [51.8, 8.1, null], [51.8, 8.1, 120]]);
  held.stop();
});

const flat = ([east, north]) => (Math.atan2(east, north) * 180) / Math.PI;
const tilt = ([, , up]) => (Math.asin(up) * 180) / Math.PI;

test("a phone held up to the sky says where its back points", () => {
  // Standing upright and then tilted back by 40 degrees, it looks 40 degrees over the horizon, in the direction of its needle.
  const pose = poseOf(300, 130, 0);
  near(flat(pose.ahead), 60, "direction"); assert.ok(Math.abs(tilt(pose.ahead) - 40) < 1e-9);
  // The upper edge of the picture leans back over the head.
  near(flat(pose.up), 240, "upper edge"); assert.ok(Math.abs(tilt(pose.up) - 50) < 1e-9);
  assert.ok(tilt(poseOf(0, 180, 0).ahead) > 89.9, "face down over the head, it looks straight up");
  // Lying on its side, the picture is turned, and its upper edge still points up.
  near(flat(poseOf(90, 0, -90, 90).ahead), 0, "sideways"); assert.ok(tilt(poseOf(90, 0, -90, 90).up) > 89.9);
});

test("turning a pose turns it like a compass", () => { const { ahead, up } = turnedBy(poseOf(0, 120, 0), 90); near(flat(ahead), 90, "ahead"); near(flat(up), 270, "up"); assert.ok(Math.abs(tilt(ahead) - 30) < 1e-9); });

test("Android gives the whole pose from north", () => {
  near(flat(compass()({ absolute: true, alpha: 270, beta: 120, gamma: 0 }, 0, 0).ahead), 93.7, "ahead");
  assert.equal(compass()({ absolute: false, alpha: 270, beta: 120, gamma: 0 }, 0, 0), null);
});

test("an iPhone keeps its direction on the way up to the sky, whatever its needle is measured from", () => {
  // It looks east of magnetic north by 200 degrees, and counts its own angle from anywhere.
  for (const [text, needle] of [["upper end", (beta) => (beta > 90 ? 20 : 200)], ["back when upright", () => 200]]) {
    const read = compass();
    let pose;
    for (let i = 0; i <= 300; i++) { const beta = 40 + Math.min(90, i * 0.5); pose = read({ webkitCompassHeading: needle(beta), webkitCompassAccuracy: 10, alpha: 77, beta, gamma: 0 }, 0, i * 16); }
    near(flat(pose.ahead), 203.7, text); assert.ok(Math.abs(tilt(pose.ahead) - 40) < 1e-9, text);
  }
});

test("an iPhone that is held up already says that it is unsure, until it is held like someone who reads", () => {
  const read = compass(), at = (beta, gamma, turned, now) => read({ webkitCompassHeading: 200, webkitCompassAccuracy: 10, alpha: 77, beta, gamma }, turned, now);
  assert.equal(at(120, 0, 0, 0), "unsure", "leaned back to the sky"); assert.equal(at(90, 0, 0, 16), "unsure", "upright"); assert.equal(at(0, -60, 90, 32), "unsure", "sideways");
  near(flat(at(50, 0, 0, 48).ahead), 203.7, "held to read"); near(flat(at(0, 0, 0, 64).up), 203.7, "flat");
});

test("a needle that jumps while the phone was upright counts no more than any other", () => {
  const read = compass(), at = (beta, heading, now) => flat(read({ webkitCompassHeading: heading, webkitCompassAccuracy: 10, alpha: 0, beta, gamma: 0 }, 0, now).ahead);
  for (let i = 0; i < 300; i++) at(50, 30, i * 16);
  for (let i = 300; i < 1200; i++) near(at(90, 65, i * 16), 33.7, "upright");
  const now = at(76, 65, 1200 * 16);
  assert.ok(Math.abs(now - 33.7) < 1, `${now}`);
});

test("an iPhone turns with its own angle at once, and a needle that was wrong comes right in a while", () => {
  const read = compass(), at = (alpha, heading, now, accuracy = 10) => flat(read({ webkitCompassHeading: heading, webkitCompassAccuracy: accuracy, alpha, beta: 70, gamma: 0 }, 0, now).ahead);
  assert.equal(read({ webkitCompassHeading: 0, webkitCompassAccuracy: -1, alpha: 0, beta: 70, gamma: 0 }, 0, 0), "weak", "without a needle nobody knows north");
  near(at(0, 30, 16), 33.7, "at first");
  for (let i = 2; i < 400; i++) at(0, 30, i * 16);
  // It turns to the right by 50 degrees, and the needle lags behind.
  const now = (at(310, 30, 400 * 16) + 360) % 360;
  assert.ok(Math.abs(now - 83.7) < 1, `${now}`);
  near(at(310, 200, 401 * 16, -1), now, "a needle that is unsure changes nothing");
  let last; for (let i = 402; i < 402 + 1500; i++) last = at(310, 100, i * 16);
  assert.ok(Math.abs(((last + 360) % 360) - 103.7) < 1, `${last}`);
});
