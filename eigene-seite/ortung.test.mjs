// node --test eigene-seite/ortung.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { compass, follow, frontOf, level, poseOf, swing, turnedBy } from "./seite/ortung.js";

const facingOf = (...held) => frontOf(poseOf(...held));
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

/** Follows a phone that this test makes up. `reads` hands out a spot or an error, and `turns` an event with a direction. */
const phone = (patience) => {
  const heard = [], listeners = new Map(), phone = { heard, cleared: false };
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { geolocation: { watchPosition: (spot, error) => { phone.reads = spot; phone.fails = (code) => error({ code }); return 1; }, clearWatch: () => { phone.cleared = true; } } } });
  globalThis.addEventListener = (name, what) => listeners.set(name, what);
  globalThis.removeEventListener = (name) => listeners.delete(name);
  phone.leans = (e) => listeners.get("deviceorientation")?.({ webkitCompassAccuracy: 5, ...e });
  /** Someone comes back to the page. */
  phone.returns = () => listeners.get("visibilitychange")?.();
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
  off.fails(2); off.stop(); off.leans({ alpha: 0, beta: 45, gamma: 0, webkitCompassHeading: 90 });
  await wait(40);
  assert.deepEqual([off.heard, off.cleared], [[], true]);
});

/**
 * An iPhone as someone holds it: `held` says at every second which way they look, and how the phone leans. Its needle is slow,
 * trembles, moves in steps of a degree, and is measured from `way`. `needle` can say what else is wrong with it. The answer is
 * how far the map is from the truth at every reading after `from` seconds, and 180 as long as it doesn't know anything.
 */
const iphone = (held, { way = ({ top }) => top, needle = () => ({}), lag = 0.35, long = 14, from = 0 } = {}) => {
  const { stop, heard, leans } = phone(), wrong = [];
  let slow = null, told = 0, seed = 7;
  const tremble = (by) => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * by;
  for (let i = 0; i < long * 60; i++) {
    const t = i / 60, { facing, beta = 45, gamma = 0, turned = 0 } = held(t), { off = 0, works = true } = needle(t);
    const pose = poseOf(turned - facing, beta + tremble(0.5), gamma + tremble(0.5), turned), arrow = way(pose);
    const raw = flat(arrow) - 3.7 + off + tremble(3) / Math.max(0.1, level(arrow));
    slow = slow === null ? raw : slow + swing(slow, raw) * (1 - Math.exp(-1 / 60 / lag));
    if (!i || Math.abs(swing(told, slow)) >= 1) told = (slow + 720) % 360;
    globalThis.orientation = turned;
    leans({ alpha: (turned - facing + 133 + 720) % 360, beta, gamma, webkitCompassHeading: told, webkitCompassAccuracy: works ? 12 : -1, timeStamp: t * 1000 });
    if (t >= from) wrong.push(heard.length ? Math.abs(swing(frontOf(pose), heard.at(-1))) : 180);
  }
  delete globalThis.orientation;
  stop();
  return { most: Math.max(...wrong), last: wrong.at(-1) };
};
/** What an iPhone's needle may be measured from. Apple doesn't say. */
const WAYS = { "the upper end": ({ top }) => top, "the upper edge of the picture": ({ up }) => up, "the back once it stands steeply": ({ top, ahead }) => (level(top) < 0.7 ? ahead : top) };
const ease = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Whatever its needle is measured from, the map is never more than `most` degrees off. */
const each = (held, { most = 8, ...options } = {}) => { for (const [name, way] of Object.entries(WAYS)) { const is = iphone(held, { ...options, way }); assert.ok(is.most < most, `measured from ${name}, the map is ${is.most.toFixed()} degrees off`); } };

test("the map turns with an iPhone at once, although its needle is slow", () => {
  each((t) => ({ facing: 40 + 90 * ease(t, 6, 7) - 150 * ease(t, 9, 10) }));
  // Several quick turns, one after the other, with a needle that takes a second and more to follow. The map isn't off afterwards either.
  each((t) => ({ facing: 40 + 90 * (ease(t, 6, 6.5) + ease(t, 8, 8.5) + ease(t, 10, 10.5) + ease(t, 12, 12.5)) }), { lag: 1, long: 24 });
  // Someone who turns around slowly, with a needle that is slower still.
  each((t) => ({ facing: 40 + 360 * ease(t, 4, 12) }), { lag: 0.8 });
  // Someone who walks sways the phone.
  each((t) => ({ facing: 40 + 90 * ease(t, 6, 8) + 6 * Math.sin(t * 9), beta: 50 + 5 * Math.sin(t * 9) }));
});

test("the map stays right when an iPhone is lifted past upright, and turns meanwhile", () => {
  each((t) => ({ facing: 40 + 90 * ease(t, 9, 10), beta: 40 + 50 * ease(t, 4, 5) + 5 * Math.sin(t * 2) }));
  each((t) => ({ facing: 40, beta: 40 + 80 * ease(t, 4, 7) }));
  // Lowered from there to read while they turn around, it is sure at a moment when the needle still lags behind. That comes right soon.
  each((t) => ({ facing: 40 + 90 * ease(t, 4, 5), beta: 95 - 45 * ease(t, 4, 5) }), { lag: 0.5, from: 7.5 });
  // Whoever holds it steeply from the start gets a map that turns with them too.
  each((t) => ({ facing: 40 + 90 * ease(t, 6, 7), beta: 85 }), { from: 1, most: 12 });
});

test("the map stays right when an iPhone is laid on its side", () => {
  each((t) => (t < 6 ? { facing: 40 } : { facing: 40 + 90 * ease(t, 9, 10), beta: 0, gamma: -50, turned: 90 }));
});

test("the map goes on turning while an iPhone's needle doesn't work", () => {
  each((t) => ({ facing: 40 + 90 * ease(t, 6, 7) }), { needle: (t) => ({ works: t < 5 || t > 10 }) });
  // Without any needle nobody knows north, and as soon as it works, the map does.
  each((t) => ({ facing: 40 + 90 * ease(t, 6, 7) }), { needle: (t) => ({ works: t > 5 }), from: 5.1 });
});

test("a needle that was wrong at first comes right within seconds", () => {
  const { most, last } = iphone(() => ({ facing: 40 }), { needle: (t) => ({ off: 70 * (1 - ease(t, 2, 3)) }), long: 9 });
  assert.ok(most > 60 && last < 8, `${most} and then ${last}`);
  // On its side from the start, nobody can be sure, but it still learns.
  const lying = iphone(() => ({ facing: 40, beta: 0, gamma: -50, turned: 90 }), { needle: (t) => ({ off: 70 * (1 - ease(t, 2, 3)) }), long: 9 });
  assert.ok(lying.last < 8, `${lying.last}`);
});

test("after a while in another app, an iPhone counts from somewhere else, and the map doesn't", () => {
  const back = phone(), held = (alpha, heading, now) => back.leans({ alpha, beta: 45, gamma: 0, webkitCompassHeading: heading, timeStamp: now });
  for (let i = 0; i < 300; i++) held(10, 90, i * 16);
  back.returns();
  held(200, 90, 60_000);
  assert.deepEqual(back.heard, [93.7]);
  back.stop();
});

test("a trembling hand and someone who stands still turn nothing", () => {
  const still = phone(), held = (facing) => still.leans({ absolute: true, alpha: 360 - facing, beta: 45, gamma: 0 });
  for (const facing of [90, 90.4, 89.6, 92, 359.9, 0.3]) held(facing);
  still.reads(spot({ speed: 0.2, heading: 120 })); still.reads(spot({ speed: 1.4, heading: 120 }));
  assert.deepEqual(still.heard, [93.7, 95.7, 3.6, [51.8, 8.1, null], [51.8, 8.1, 120]]);
  still.stop();
});

test("a reading without a north counts for nothing", () => {
  const lost = phone();
  lost.leans({ absolute: false, alpha: 90, beta: 0, gamma: 0 });
  lost.leans({ absolute: true, alpha: null, beta: null, gamma: null });
  lost.leans({ webkitCompassHeading: 0, webkitCompassAccuracy: -1, alpha: 5, beta: 0, gamma: 0 });
  assert.deepEqual(lost.heard, []);
  lost.stop();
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
  near(flat(compass()({ absolute: true, alpha: 270, beta: 120, gamma: 0 }, 0, 0).pose.ahead), 93.7, "ahead");
  assert.equal(compass()({ absolute: false, alpha: 270, beta: 120, gamma: 0 }, 0, 0), null);
});

test("an iPhone keeps its direction on the way up to the sky, whatever its needle is measured from", () => {
  // It looks east of magnetic north by 200 degrees, and counts its own angle from anywhere.
  for (const [text, needle] of [["upper end", (beta) => (beta > 90 ? 20 : 200)], ["back when upright", () => 200]]) {
    const read = compass();
    let pose;
    for (let i = 0; i <= 300; i++) { const beta = 40 + Math.min(90, i * 0.5); ({ pose } = read({ webkitCompassHeading: needle(beta), webkitCompassAccuracy: 10, alpha: 77, beta, gamma: 0 }, 0, i * 16)); }
    near(flat(pose.ahead), 203.7, text); assert.ok(Math.abs(tilt(pose.ahead) - 40) < 1e-9, text);
  }
});

test("an iPhone that is held up already says that it is unsure, until it is held like someone who reads", () => {
  const read = compass(), at = (beta, gamma, turned, now) => read({ webkitCompassHeading: 200, webkitCompassAccuracy: 10, alpha: 77, beta, gamma }, turned, now);
  assert.equal(at(120, 0, 0, 0).doubt, "unsure", "leaned back to the sky"); assert.equal(at(90, 0, 0, 16).doubt, "unsure", "upright"); assert.equal(at(0, -60, 90, 32).doubt, "unsure", "sideways");
  assert.equal(at(50, 0, 0, 48).doubt, null, "held to read");
  near(flat(at(50, 0, 0, 64).pose.ahead), 203.7, "held to read"); near(flat(at(0, 0, 0, 80).pose.up), 203.7, "flat");
});

test("a needle that jumps while the phone was upright counts no more than any other", () => {
  const read = compass(), at = (beta, heading, now) => flat(read({ webkitCompassHeading: heading, webkitCompassAccuracy: 10, alpha: 0, beta, gamma: 0 }, 0, now).pose.ahead);
  for (let i = 0; i < 300; i++) at(50, 30, i * 16);
  for (let i = 300; i < 1200; i++) near(at(90, 65, i * 16), 33.7, "upright");
  const now = at(76, 65, 1200 * 16);
  assert.ok(Math.abs(now - 33.7) < 1, `${now}`);
});

test("an iPhone turns with its own angle at once, and a needle that was wrong comes right in a while", () => {
  const read = compass(), at = (alpha, heading, now, accuracy = 10) => flat(read({ webkitCompassHeading: heading, webkitCompassAccuracy: accuracy, alpha, beta: 70, gamma: 0 }, 0, now).pose.ahead);
  assert.equal(read({ webkitCompassHeading: 0, webkitCompassAccuracy: -1, alpha: 0, beta: 70, gamma: 0 }, 0, 0).doubt, "weak", "without a needle nobody knows north");
  near(at(0, 30, 16), 33.7, "at first");
  for (let i = 2; i < 400; i++) at(0, 30, i * 16);
  // It turns to the right by 50 degrees, and the needle lags behind.
  const now = (at(310, 30, 400 * 16) + 360) % 360;
  assert.ok(Math.abs(now - 83.7) < 1, `${now}`);
  near(at(310, 200, 401 * 16, -1), now, "a needle that is unsure changes nothing");
  let last; for (let i = 402; i < 402 + 1500; i++) last = at(310, 100, i * 16);
  assert.ok(Math.abs(((last + 360) % 360) - 103.7) < 1, `${last}`);
});
