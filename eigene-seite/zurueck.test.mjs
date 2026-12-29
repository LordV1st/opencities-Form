import assert from "node:assert/strict";
import test from "node:test";
import { wayBack } from "./seite/zurueck.js";

/** A browser with nothing but a history. As in a real one, going back takes a moment, and `press` is the button of the browser. */
const browser = (first = "") => {
  const hears = {}, entries = [{ state: null, hash: first }];
  let at = 0;
  const say = (what) => hears[what]?.(), go = (to) => { if (to < 0 || to >= entries.length) { on.left = to < 0; return; } const was = entries[at].hash; at = to; say("popstate"); if (entries[at].hash !== was) say("hashchange"); };
  const hashOf = (url) => (url === undefined ? entries[at].hash : url.startsWith("#") ? url : "");
  const on = {
    left: false, entries, navigator: { userActivation: { hasBeenActive: true } },
    addEventListener: (what, then) => { hears[what] = then; },
    location: { get hash() { return entries[at].hash; }, set hash(to) { on.follow(to); }, pathname: "/", search: "" },
    history: { get state() { return entries[at].state; }, replaceState: (state, _, url) => { entries[at] = { state, hash: hashOf(url) }; }, pushState: (state, _, url) => { const hash = hashOf(url); entries.splice(++at, Infinity, { state, hash }); }, go: (by) => setTimeout(go, 5, at + by) },
    press: () => go(at - 1), follow: (hash, busy = () => {}) => { entries.splice(++at, Infinity, { state: null, hash }); say("popstate"); busy(); say("hashchange"); }, get at() { return at; },
  };
  return on;
};
/** A page on which things open and close. */
const pageOn = (t, on, address = () => null) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const open = [], visits = [], later = wayBack({ layers: () => open.map((name) => [name, () => open.splice(open.indexOf(name), 1)]), address, visit: () => visits.push(on.location.hash) }, on);
  const wait = (ms = 20) => { for (let i = 0; i < ms; i += 5) t.mock.timers.tick(5); };
  return { open, visits, wait, later, change(...names) { open.splice(0, Infinity, ...names); later(); wait(); } };
};
test("the way back closes one thing after the other, and then leaves the page", (t) => {
  const on = browser(), page = pageOn(t, on);
  page.change("theme"); page.change("theme", "card");
  assert.equal(on.at, 2);
  on.press(); page.wait();
  assert.deepEqual([page.open, on.at, on.left], [["theme"], 1, false]);
  on.press(); page.wait();
  assert.deepEqual([page.open, on.at, on.left], [[], 0, false]);
  on.press();
  assert.ok(on.left);
});
test("what people close with its own button needs no way back any more", (t) => {
  const on = browser(), page = pageOn(t, on);
  page.change("theme", "card"); page.change();
  assert.deepEqual([page.open, on.at], [[], 0]);
  // Something else opens before the browser has gone back.
  page.change("card"); page.open.length = 0; page.change("theme");
  assert.deepEqual([page.open, on.at], [["theme"], 1]);
});
test("a link keeps its address until the page has read it, however busy the phone is", (t) => {
  const on = browser(), page = pageOn(t, on, () => "blick=1");
  page.change("card"); page.wait(3000);
  on.follow("#burg", () => page.wait(1000));
  assert.deepEqual(page.visits, ["#burg"]);
  page.wait(2000);
  assert.equal(on.location.hash, "#blick=1");
  // Without the second event, the page counts on by itself.
  on.entries[on.at].state = null; page.wait(4000); page.change("card", "theme");
  assert.equal(on.entries[on.at].state.depth, 2);
});
test("a link counts even when the page is just on its way back", (t) => {
  const on = browser(), page = pageOn(t, on);
  page.change("theme"); page.open.length = 0; page.later();
  // The page asks at once, and the browser goes back 5 ms later.
  t.mock.timers.tick(1);
  on.follow("#thema=solar");
  page.wait();
  assert.equal(on.location.hash, "#thema=solar");
  assert.equal(page.visits.at(-1), "#thema=solar");
  page.change("solar");
  assert.equal(on.entries[on.at].state.depth, 1);
});
test("what opened last closes first, whatever the page names first", (t) => {
  const on = browser(), page = pageOn(t, on);
  page.change("stop"); page.change("theme", "stop");
  on.press(); page.wait();
  assert.deepEqual(page.open, ["stop"]);
});
test("a card in place of another one is no further step", (t) => {
  const on = browser(), page = pageOn(t, on);
  page.change("card"); page.change("other card");
  assert.equal(on.entries.length, 2);
});
test("the page adds nothing to the history before anyone has touched it", (t) => {
  const on = browser("#thema=wind"), page = pageOn(t, on);
  on.navigator.userActivation.hasBeenActive = false;
  page.change("theme");
  assert.equal(on.entries.length, 1);
  on.navigator.userActivation.hasBeenActive = true;
  page.change("theme", "card");
  assert.equal(on.at, 2);
});
test("the address follows once the view rests, and the way back doesn't fly to an older one", (t) => {
  let view = "blick=1";
  const on = browser(), page = pageOn(t, on, () => view);
  page.wait(1000); assert.equal(on.location.hash, "");
  page.wait(1000); assert.equal(on.location.hash, "#blick=1");
  page.change("theme"); view = "blick=2"; page.wait(2000);
  assert.equal(on.location.hash, "#blick=2");
  on.press(); page.wait(2000);
  assert.deepEqual([page.open, page.visits, on.location.hash], [[], [], "#blick=2"]);
  view = ""; page.wait(2000);
  assert.equal(on.location.hash, "");
});
test("a reload keeps the address, although what was open isn't yet", (t) => {
  const on = browser(), page = pageOn(t, on);
  page.change("theme");
  on.history.replaceState(on.history.state, "", "#blick=2&thema=wind");
  on.navigator.userActivation.hasBeenActive = false;
  // The page starts anew in the same history.
  wayBack({ layers: () => [], address: () => null, visit: () => page.visits.push("again") }, on);
  page.wait();
  assert.deepEqual([on.at, on.location.hash, page.visits], [0, "#blick=2&thema=wind", []]);
});
test("a link behind the # opens, and so does the one before it on the way back", (t) => {
  const on = browser("#rathaus"), page = pageOn(t, on);
  page.change("card");
  on.follow("#thema=wind"); page.wait();
  assert.deepEqual(page.visits, ["#thema=wind"]);
  page.wait(1000);
  on.press(); page.wait();
  on.press(); page.wait();
  assert.deepEqual(page.visits, ["#thema=wind", "#rathaus"]);
});
