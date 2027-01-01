import assert from "node:assert/strict";
import test from "node:test";
import { keep, left, recover, SOON } from "./seite/neustart.js";

/** A page with a map that the browser can take away and bring back. */
const pageOn = (t, { state = { run: 1, depth: 0 }, may = true, online = true, slow = false, before } = {}) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1e12 });
  const hears = {}, told = [], add = (what, then) => { hears[what] = then; };
  const on = { document: { hidden: false, addEventListener: add }, location: { reload() { page.loads++; } }, history: { state, replaceState(next) { this.state = next; } }, setTimeout: (...a) => setTimeout(...a), clearTimeout: (id) => clearTimeout(id) };
  const page = {
    on, told, loads: 0, may, leave: null, answers: [], before: before ?? left(on),
    lose: () => hears.webglcontextlost(), back: () => hears.webglcontextrestored(),
    see(shown) { on.document.hidden = !shown; hears.visibilitychange(); },
    async wait(ms) { t.mock.timers.tick(ms); for (let i = 0; i < 5; i++) await null; },
  };
  recover({ box: { addEventListener: add }, before: page.before, note: () => ({ hash: "blick=1" }), may: () => page.may, load: async (first) => { if (slow) await new Promise((done) => page.answers.push(done)); const goes = online && first() !== false; if (goes) on.location.reload(); return goes; }, tell: (what, leave) => { told.push(what); page.leave = leave; } }, on);
  return page;
};
test("the page starts again at the same spot, and forgets it right after", async (t) => {
  const page = pageOn(t);
  page.lose(); await page.wait(1400);
  assert.equal(page.loads, 0);
  await page.wait(200);
  assert.deepEqual([page.loads, page.told, page.on.history.state], [1, ["soon"], { run: 1, depth: 0, again: { hash: "blick=1", when: 1e12 + 1600 } }]);
  assert.equal(left(page.on).hash, "blick=1");
  // The way back of the browser keeps its numbers.
  assert.deepEqual(page.on.history.state, { run: 1, depth: 0 });
  assert.equal(left(page.on), null);
});
test("when the map doesn't load after that, the next try still knows the spot and when it was", (t) => {
  const { on } = pageOn(t, { state: { run: 1, again: { hash: "blick=1", when: 5 } }, before: {} }), was = left(on);
  assert.deepEqual(on.history.state, { run: 1 });
  keep(was, on);
  assert.deepEqual(left(on), { hash: "blick=1", when: 5 });
});
test("it never starts again and again by itself", async (t) => {
  const page = pageOn(t, { before: { when: 1e12 - 60_000 } });
  page.lose(); await page.wait(2000);
  assert.deepEqual([page.loads, page.told], [0, ["soon", "ask"]]);
  page.leave();
  assert.equal(page.on.history.state.again.hash, "blick=1");
});
test("after ten minutes it may", async (t) => {
  const page = pageOn(t, { before: { when: 1e12 - SOON } });
  page.lose(); await page.wait(2000);
  assert.equal(page.loads, 1);
});
test("without internet and while someone writes, people decide", async (t) => {
  for (const how of [{ online: false }, { may: false }]) {
    const page = pageOn(t, how);
    page.lose(); await page.wait(2000);
    assert.deepEqual([page.loads, page.told, page.on.history.state], [0, ["soon", "ask"], { run: 1, depth: 0 }]);
    // The browser brings the map back after all.
    page.back();
    assert.equal(page.told.at(-1), null);
    t.mock.timers.reset();
  }
});
test("a map that comes back by itself goes on, but only once in a while", async (t) => {
  const page = pageOn(t);
  page.lose(); page.back(); await page.wait(60_000);
  assert.deepEqual([page.loads, page.told], [0, ["soon", null]]);
  page.lose(); page.back(); await page.wait(2000);
  assert.equal(page.loads, 1);
});
test("one that came back goes on when the page must not start again", async (t) => {
  const page = pageOn(t);
  page.lose(); page.back(); page.may = false;
  page.lose(); page.back(); await page.wait(2000);
  assert.deepEqual([page.loads, page.told.at(-1)], [0, null]);
});
test("the page doesn't load again when something changed while it asked whether it can", async (t) => {
  for (const [change, told] of [[(page) => page.back(), ["soon", null]], [(page) => { page.may = false; }, ["soon", "ask"]], [(page) => page.see(false), ["soon"]]]) {
    const page = pageOn(t, { slow: true });
    page.lose(); await page.wait(2000);
    change(page);
    page.answers[0](); await page.wait(0);
    assert.deepEqual([page.loads, page.told, "again" in page.on.history.state], [0, told, false]);
    t.mock.timers.reset();
  }
});
test("nothing happens while nobody sees the page", async (t) => {
  const page = pageOn(t);
  for (let i = 0; i < 3; i++) { page.see(false); page.lose(); await page.wait(60_000); assert.equal(page.loads, 0); page.see(true); page.back(); await page.wait(2000); }
  assert.deepEqual([page.loads, page.told], [0, ["soon", null, "soon", null, "soon", null]]);
  page.see(false); page.lose(); page.see(true); await page.wait(2000);
  assert.equal(page.loads, 1);
});
