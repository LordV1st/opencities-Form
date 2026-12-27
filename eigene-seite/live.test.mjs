// node --test eigene-seite/live.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { SOURCES } from "./live/quellen.js";
import { answer } from "./live/worker.js";
import { follow } from "./seite/live.js";

const settle = async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); };
const kept = () => { const all = new Map(); return { all, match: async (key) => all.get(key)?.clone(), put: async (key, value) => { all.set(key, value); } }; };
const from = (path, options) => new Request(`https://example.org${path}`, options);

/** The part at Cloudflare, with a provider that gives whatever `reply` says. */
const service = (reply) => {
  const asked = [], keep = kept(), sources = { a: { every: 60, keep: 600, load: async (get, now) => ({ value: await get("https://provider.example/a"), now }) } };
  const ask = async (url, options) => { asked.push({ url, options }); const body = reply(asked.length); return body === null ? new Response("no", { status: 503 }) : Response.json(body); };
  return { asked, keep, at: async (now, request = from("/live/a")) => { const r = await answer(request, { sources, keep, ask, now }); return { status: r.status, headers: r.headers, ...(await r.json()) }; } };
};

test("the provider is asked once for everyone, until the answer is old", async (t) => {
  t.mock.method(console, "warn", () => {});
  const { asked, at } = service((n) => n);
  assert.deepEqual((({ status, at, now, next, failed, data }) => ({ status, at, now, next, failed, data }))(await at(1e12)), { status: 200, at: 1e12, now: 1e12, next: 60, failed: false, data: { value: 1, now: 1e12 } });
  const again = await at(1e12 + 45_000, from("/live/a?x=1"));
  assert.deepEqual([again.at, again.next, again.data.value, asked.length], [1e12, 15, 1, 1], "also when someone adds something to the address");
  assert.equal(again.headers.get("cache-control"), "no-store");
  assert.equal((await at(1e12 + 60_000)).data.value, 2);
});

test("while the provider thinks about it, others get the last answer", async () => {
  let done;
  const { asked, at } = service((n) => n), slow = { every: 60, keep: 600, load: () => new Promise((r) => { done = r; }) }, keep = kept(), ask = (now, load) => answer(from("/live/a"), { sources: { a: { ...slow, ...(load && { load }) } }, keep, now }).then((r) => r.json());
  await at(1e12); assert.equal(asked.length, 1);
  assert.equal((await ask(1e12, async () => 1)).data, 1);
  const first = ask(1e12 + 61_000);
  await settle();
  const second = await ask(1e12 + 62_000, () => assert.fail("asked twice"));
  assert.deepEqual([second.data, second.at, second.next, second.failed], [1, 1e12, 19, false]);
  done(2);
  assert.equal((await first).data, 2);
  assert.equal((await ask(1e12 + 63_000, () => assert.fail("asked again"))).data, 2);
});

test("nothing about a visitor reaches the provider", async () => {
  const { asked, at } = service(() => 1);
  await at(1e12, from("/live/a?me=1", { headers: { "CF-Connecting-IP": "203.0.113.7", "X-Real-IP": "203.0.113.7", Cookie: "a=b", Referer: "https://example.org/#blick", "User-Agent": "A phone", "Accept-Language": "de" } }));
  assert.deepEqual(Object.keys(asked[0].options.headers), ["User-Agent"]); assert.doesNotMatch(JSON.stringify(asked[0]), /203\.0|phone|blick|me=1/);
});

test("without an answer the last one goes out with its old time, and the provider gets a break", async (t) => {
  t.mock.method(console, "warn", () => {});
  let works = false;
  const { asked, at } = service((n) => (works ? n : null)), first = await at(1e12);
  assert.deepEqual([first.status, first.failed, first.data], [200, true, null], "a failure is an answer too, not an error of this page");
  await at(1e12 + 30_000); assert.equal(asked.length, 1);
  works = true; assert.equal((await at(1e12 + 61_000)).data.value, 2);
  works = false; const later = await at(1e12 + 200_000);
  assert.deepEqual([later.failed, later.at, later.data.value], [true, 1e12 + 61_000, 2]);
});

test("only known names, and only for this page", async () => {
  const { asked, at } = service(() => 1);
  assert.equal((await at(1e12, from("/live/b"))).status, 404); assert.equal((await at(1e12, from("/live/constructor"))).status, 404); assert.equal((await at(1e12, from("/live/a", { method: "POST" }))).status, 405);
  assert.equal((await at(1e12, from("/live/a", { headers: { "Sec-Fetch-Site": "cross-site" } }))).status, 403); assert.equal(asked.length, 0);
  assert.equal((await at(1e12, from("/live/a", { headers: { "Sec-Fetch-Site": "same-origin" } }))).status, 200);
});

test("every source is complete and leaves the free plan room", () => {
  for (const [name, s] of Object.entries(SOURCES)) { assert.match(name, /^[a-z0-9]+$/); assert.ok(s.every >= 60 && s.keep >= s.every && typeof s.load === "function", name); assert.ok(s.about.length > 20 && !/\{\{/.test(s.about), `${name} needs its words for the privacy page`); }
});

/** A browser that answers with whatever `reply` gives, and counts the questions. */
const browser = (t, reply) => {
  const asked = [], heard = [], doc = Object.assign(new EventTarget(), { hidden: false });
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1e12 });
  t.mock.method(console, "warn", () => {}); t.mock.method(Math, "random", () => 0);
  globalThis.document = doc;
  t.mock.method(globalThis, "fetch", async (url, options) => { asked.push({ url, options }); const body = await reply(asked.length, options); return { ok: body !== null, status: body === null ? 500 : 200, json: async () => ({ at: 5000, now: 5000, next: 60, keep: 300, failed: false, ...body }) }; });
  const live = follow("a", (s) => heard.push({ ...s })), pass = async (seconds) => { for (let i = 0; i < seconds; i++) { t.mock.timers.tick(1000); await settle(); } };
  return { live, asked, heard, pass, look: (hidden) => { doc.hidden = hidden; doc.dispatchEvent(new Event("visibilitychange")); } };
};

test("the page asks its own address, a moment after the cache is old, and stops when it is turned off", async (t) => {
  const { live, asked, heard, pass } = browser(t, (n) => ({ data: n }));
  await pass(100); assert.equal(asked.length, 0);
  live.start(); await pass(1);
  assert.deepEqual(asked.map((a) => a.url), ["./live/a"]);
  assert.deepEqual(heard.map((h) => [h.loading, h.fresh, h.data]), [[true, false, null], [false, true, 1]]);
  await pass(58); assert.equal(asked.length, 1); await pass(4); assert.equal(asked.length, 2);
  live.stop(); await pass(3600); assert.equal(asked.length, 2);
});

test("turned on again soon, it uses the answer that it has", async (t) => {
  const { live, asked, heard, pass } = browser(t, (n) => ({ data: n }));
  live.start(); await pass(1); live.stop(); await pass(30); live.start(); await pass(1);
  assert.equal(asked.length, 1); assert.equal(heard.at(-1).fresh, true);
  await pass(40); assert.equal(asked.length, 2);
});

test("a page in the background asks nothing until someone looks at it", async (t) => {
  const { live, asked, look, pass } = browser(t, (n) => ({ data: n }));
  live.start(); await pass(1); look(true); await pass(3600);
  assert.equal(asked.length, 1);
  look(false); await pass(1); assert.equal(asked.length, 2);
});

test("data that got too old is no longer fresh, whether the provider or the page has no answer", async (t) => {
  let how = "works";
  const { live, heard, pass } = browser(t, (n) => (how === "page" ? null : how === "provider" ? { failed: true, at: 5000, now: 5000 + 290_000, data: 1 } : { data: n }));
  live.start(); await pass(1); how = "page"; await pass(120);
  assert.deepEqual([heard.at(-1).failed, heard.at(-1).fresh, heard.at(-1).data], [true, true, 1]);
  await pass(250); assert.equal(heard.at(-1).fresh, false);
  how = "works"; await pass(64); assert.deepEqual([heard.at(-1).failed, heard.at(-1).fresh], [false, true]);
  how = "provider"; await pass(64); assert.equal(heard.at(-1).fresh, true, "ten seconds are left"); await pass(15); how = "page"; await pass(60); assert.equal(heard.at(-1).fresh, false);
});

test("an answer that comes after it was turned off changes nothing", async (t) => {
  let send;
  const { live, pass } = browser(t, () => new Promise((r) => { send = r; }));
  live.start(); await pass(1); live.stop(); send({ data: 1 }); await settle();
  assert.equal(live.state.data, null); assert.equal(live.state.loading, false);
});
