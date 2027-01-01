import assert from "node:assert/strict";
import test from "node:test";
import { PAUSE_AFTER, paceFor, saving, SLOW, SLOW_AFTER } from "./seite/ruhe.js";

/** A page whose clock only goes when the test says so. */
const pageOn = (set = {}) => {
  const hears = {}, paces = [], state = { busy: false, goes: false, ...set };
  let time = 0, tick = () => {};
  const on = { performance: { now: () => time }, document: { addEventListener: (what, then) => { hears[what] = then; } }, addEventListener: (what, then) => { hears[what] = then; }, setInterval: (then) => { tick = then; } };
  saving({ busy: () => state.busy, goes: () => state.goes, pace: (fps) => paces.push(fps) }, on);
  return { state, paces, does: (what, e = {}) => hears[what](e), pass(ms) { for (const end = time + ms; time < end;) { time = Math.min(end, time + 1000); tick(); } } };
};
test("a map that nobody touches slows down after a minute and stops after five", () => {
  assert.deepEqual([0, SLOW_AFTER - 1, SLOW_AFTER, PAUSE_AFTER - 1, PAUSE_AFTER].map(paceFor), [Infinity, Infinity, SLOW, SLOW, 0]);
  const page = pageOn();
  page.pass(PAUSE_AFTER * 2);
  assert.deepEqual(page.paces, [SLOW, 0]);
});
test("every kind of touch wakes it at once, and the minute begins anew", () => {
  for (const what of ["pointerdown", "pointerup", "pointercancel", "click", "input", "keydown", "wheel", "visibilitychange"]) {
    const page = pageOn();
    page.pass(PAUSE_AFTER);
    page.does(what, { pointerId: 1 });
    assert.deepEqual(page.paces, [SLOW, 0, Infinity], what);
  }
  const page = pageOn();
  page.pass(50_000); page.does("click"); page.pass(50_000);
  assert.deepEqual(page.paces, []);
});
test("a finger that stays on the map keeps it awake", () => {
  const page = pageOn();
  page.does("pointerdown", { pointerId: 7 });
  page.pass(PAUSE_AFTER * 2);
  assert.deepEqual(page.paces, []);
  page.does("pointerup", { pointerId: 7 });
  page.pass(SLOW_AFTER);
  assert.deepEqual(page.paces, [SLOW]);
});
test("the TV mode goes on at full speed, and a ride only slows down", () => {
  const tv = pageOn({ busy: true }), bus = pageOn({ goes: true });
  tv.pass(PAUSE_AFTER * 3); bus.pass(PAUSE_AFTER * 3);
  assert.deepEqual([tv.paces, bus.paces], [[], [SLOW]]);
  // The bus has reached its last stop. Nobody should find a map that stops at the same moment.
  bus.state.goes = false;
  bus.pass(PAUSE_AFTER - SLOW_AFTER - 2000);
  assert.deepEqual(bus.paces, [SLOW]);
  bus.pass(4000);
  assert.deepEqual(bus.paces, [SLOW, 0]);
});
test("something that opens by itself wakes the map", () => {
  const page = pageOn();
  page.pass(PAUSE_AFTER);
  page.state.busy = true;
  page.pass(1000);
  assert.deepEqual(page.paces, [SLOW, 0, Infinity]);
});
