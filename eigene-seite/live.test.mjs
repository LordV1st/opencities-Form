// node --test eigene-seite/live.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { follow, LIVE, notice } from "./seite/live.js";

const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
/** A browser that answers with whatever `reply` gives, and counts the questions. */
const browser = (t, reply) => {
  const asked = [], heard = [], doc = Object.assign(new EventTarget(), { hidden: false });
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  t.mock.method(console, "warn", () => {});
  globalThis.document = doc;
  globalThis.fetch = async (url, options) => { asked.push({ url, options }); const body = await reply(asked.length, options); return { ok: body !== null, status: body === null ? 503 : 200, json: async () => body }; };
  const live = follow({ address: "https://example.org", every: 5 }, ["/a", "/b"], { read: (a, b) => [a, b], onChange: (s) => heard.push({ ...s }) });
  return { live, asked, heard, look: (hidden) => { doc.hidden = hidden; doc.dispatchEvent(new Event("visibilitychange")); } };
};

test("nothing is asked before someone agrees, and nothing about them is sent along", async (t) => {
  const { live, asked } = browser(t, () => ({}));
  t.mock.timers.tick(3_600_000); await settle();
  assert.equal(asked.length, 0);
  assert.equal(live.state.agreed, false);
  live.start(); await settle();
  assert.deepEqual(asked.map((a) => a.url), ["https://example.org/a", "https://example.org/b"]);
  for (const { options } of asked) { assert.equal(options.credentials, "omit"); assert.equal(options.referrerPolicy, "no-referrer"); }
});

test("it asks again after five minutes, and stops when it is turned off", async (t) => {
  const { live, asked, heard } = browser(t, (n) => ({ n }));
  live.start(); await settle();
  assert.deepEqual(heard.map((h) => [h.loading, Boolean(h.data)]), [[true, false], [false, true]]);
  t.mock.timers.tick(299_000); await settle();
  assert.equal(asked.length, 2);
  t.mock.timers.tick(1000); await settle();
  assert.equal(asked.length, 4);
  live.stop();
  t.mock.timers.tick(3_600_000); await settle();
  assert.equal(asked.length, 4);
});

test("turned on again soon, it uses the answer that it has", async (t) => {
  const { live, asked } = browser(t, (n) => ({ n }));
  live.start(); await settle(); live.stop();
  t.mock.timers.tick(60_000); live.start(); await settle();
  assert.equal(asked.length, 2);
  t.mock.timers.tick(240_000); await settle();
  assert.equal(asked.length, 4);
});

test("a page in the background asks nothing until someone looks at it", async (t) => {
  const { live, asked, look } = browser(t, (n) => ({ n }));
  live.start(); await settle(); look(true);
  t.mock.timers.tick(3_600_000); await settle();
  assert.equal(asked.length, 2);
  look(false); await settle();
  assert.equal(asked.length, 4);
});

test("without an answer the older one stays, and it tries again after a minute", async (t) => {
  let works = true;
  const { live, asked } = browser(t, (n) => (works ? { n } : null));
  live.start(); await settle();
  const { data } = live.state;
  works = false; t.mock.timers.tick(300_000); await settle();
  assert.equal(live.state.failed, true);
  assert.equal(live.state.data, data);
  works = true; t.mock.timers.tick(60_000); await settle();
  assert.equal(live.state.failed, false);
  assert.equal(asked.length, 6);
});

test("an answer that comes after it was turned off changes nothing", async (t) => {
  let send;
  const { live } = browser(t, () => new Promise((r) => { send = r; }));
  live.start(); await settle(); live.stop(); send({}); await settle();
  assert.equal(live.state.data, null);
  assert.equal(live.state.loading, false);
});

test("every provider has a safe address and says who gets the visitor's address", () => {
  for (const p of Object.values(LIVE)) { assert.match(p.address, /^https:\/\/[a-z0-9.-]+$/); assert.ok(notice(p).includes(p.who) && notice(p).includes("IP-Adresse")); assert.ok(p.every >= 1); }
});
