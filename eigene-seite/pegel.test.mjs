// node --test eigene-seite/pegel.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import * as gauge from "./live/pegel.js";
import program, { answer } from "./live/worker.js";
import { exampleAt, GAUGES, readingOf, SPAN, STALE, trendOf } from "./seite/pegel.js";
import { box, cache } from "./zeigen.mjs";

const { APART, DEVICES, keyOf, levelOf, pegel } = gauge;
const NOW = Date.UTC(2026, 11, 31, 10, 0), PASSWORD = "ein langes Pässwort für Pegel", MINUTE = 60_000;
const ID = "klipp-klapp", GAUGE = DEVICES[ID], { device } = GAUGE;
/** A message as The Things Network sends it, with much that the page never needs. */
const message = (level, at = NOW, more = {}) => ({ end_device_ids: { device_id: device, dev_eui: "0004A30B001C0530" }, received_at: new Date(at).toISOString(), uplink_message: { decoded_payload: { Water_deep_cm: level, Bat_V: 3.54 }, received_at: new Date(at).toISOString(), rx_metadata: [{ gateway_ids: { gateway_id: "secret-gateway" }, location: { latitude: 51.8, longitude: 8.1 } }] }, ...more });
const service = (env = {}) => {
  const all = { BRIEFKASTEN: box(), PEGEL_PASSWORT: PASSWORD, ...env };
  const send = async (body, { now = NOW, password = PASSWORD, method = "POST" } = {}) => {
    const r = await pegel.take(new Request("https://example.org/post/pegel", { method, ...(method === "POST" && { body: typeof body === "string" ? body : JSON.stringify(body) }), headers: { Authorization: keyOf(password) } }), { env: all, now });
    return { status: r.status, ...(await r.json()) };
  };
  return { env: all, send, list: async () => (await pegel.load(null, NOW, {}, (id) => all.BRIEFKASTEN.get(`pegel-${id}`, "json")))[ID] };
};
const quiet = (t) => t.mock.method(console, "warn", () => {});

test("a message of the sensor becomes a number on the page, and nothing else of it stays", async () => {
  const { send, list, env } = service();
  assert.deepEqual(await send(message(38.24)), { status: 200, taken: true });
  assert.deepEqual(await list(), [[NOW, 38.2]]);
  assert.doesNotMatch(JSON.stringify(await env.BRIEFKASTEN.get(`pegel-${ID}`, "json")), /gateway|0004A3|51\.8/);
  const live = await answer(new Request("https://example.org/live/pegel"), { env, keep: cache(), now: NOW });
  assert.deepEqual((await live.json()).data[ID], [[NOW, 38.2]]);
});

test("the program at Cloudflare hands a message to the gauges and everything else to the letters", async (t) => {
  globalThis.caches ??= { default: cache() };
  const { env } = service(), post = (path, key) => program.fetch(new Request(`https://example.org/post/${path}`, { method: "POST", body: JSON.stringify(message(38, Date.now())), headers: { Authorization: key } }), env, { waitUntil() {} });
  assert.equal((await post("pegel", keyOf(PASSWORD))).status, 200); assert.equal((await post("pegel", "Basic x")).status, 401);
  assert.notEqual((await post("laden", keyOf(PASSWORD))).status, 200);
  assert.equal((await env.BRIEFKASTEN.get(`pegel-${ID}`, "json")).length, 1);
});

test("only the network with its password may send, and only once everything is set up", async () => {
  const { send, list } = service();
  assert.equal((await send(message(38), { password: "falsch" })).status, 401);
  assert.equal((await send(null, { method: "GET" })).status, 405);
  assert.deepEqual(await list(), []);
  for (const env of [{ PEGEL_PASSWORT: undefined }, { PEGEL_PASSWORT: "zu kurz" }, { BRIEFKASTEN: undefined }]) assert.equal((await service(env).send(message(38), { password: env.PEGEL_PASSWORT })).status, 503);
});

test("what the map can't use is left out without an error, or the network would stop sending", async (t) => {
  quiet(t);
  const { send, list } = service(), bad = [message("38"), message(null), message(38, NOW, { uplink_message: undefined }), message(38, NOW, { end_device_ids: { device_id: "other" } }), message(38, NOW, { end_device_ids: { device_id: "constructor" } }), {}, "no json", "null"];
  for (const it of bad) assert.deepEqual((({ status, taken }) => ({ status, taken }))(await send(it)), { status: 200, taken: false }, JSON.stringify(it));
  assert.deepEqual(await list(), []);
  // So does a storage that has nothing left for today.
  const full = service({ BRIEFKASTEN: { ...box(), put: async () => { throw new Error("limit"); } } });
  assert.deepEqual(await full.send(message(38)), { status: 200, taken: false, why: "limit" });
});

test("it keeps a day, in order, and leaves the free storage room", async () => {
  const { send, list } = service(), at = (minutes) => NOW + minutes * MINUTE;
  for (const m of [-26 * 60, -23 * 60, -5, -3, 0]) await send(message(30, at(m)), { now: at(m) });
  assert.deepEqual((await list()).map(([t]) => (t - NOW) / MINUTE), [-23 * 60, -5, 0]);
  await send(message(50, at(-60))); assert.equal((await list()).length, 3, "an old one that comes late");
  await send(message(31, at(600)), { now: at(10) }); assert.equal((await list()).at(-1)[0], at(10), "none comes from the future");
  assert.ok((Object.keys(DEVICES).length * 86_400_000) / APART < 700, "a thousand a day are free, and the letters need some");
});

test("a sensor that hangs over the water measures down to it", () => {
  const over = { read: (up) => up.mm / 10, hangs: 180, range: [0, 180] };
  assert.equal(levelOf(over, { mm: 1420 }), 38);
  assert.equal(levelOf(over, { mm: 1900 }), null);
});

test("the real messages of 31 December say how deep the probe lies, and one that lies dry says nothing", async () => {
  const { send, list } = service(), real = (hour, cm, mA) => ({ end_device_ids: { device_id: "oelde-dragino-ps-01" }, received_at: `2026-12-31T${hour}:03:04.595749606Z`, uplink_message: { f_port: 2, decoded_payload: { Bat_V: 3.54, IDC_intput_mA: mA, Node_type: "PS-LB", Probe_range_m: 5, Water_deep_cm: cm, Water_deep_m: cm / 100 }, received_at: `2026-12-31T${hour}:03:04.379527977Z` } });
  const at = (hour) => Date.parse(`2026-12-31T${hour}:03:05Z`), said = async (hour, ...more) => (await send(real(hour, ...more), { now: at(hour) })).taken, now = async (hour) => { const { level, old, gaps, low } = readingOf(await list(), at(hour)); return [level, old, gaps, low]; };
  for (const [hour, cm] of [["07", 136.4], ["08", 136.1], ["10", 136.3]]) assert.equal(await said(hour, cm), true);
  assert.deepEqual((await list()).map(([, cm]) => cm), [136.4, 136.1, 136.3]);
  assert.deepEqual(await now("13"), [136.3, false, false, 136.1]);
  // Without water over it, the probe sends 0 again and again. Then the last number no longer holds, and once is enough for the storage.
  assert.equal(await said("14", 0.3, 4.01), true); assert.equal(await said("15", 0, 4), false);
  assert.deepEqual(await now("15"), [136.3, true, true, 136.1]);
  assert.equal(readingOf((await list()).slice(-1), at("15")), null);
  await said("16", 120); assert.deepEqual(await now("16"), [120, false, true, 120]);
  assert.equal(levelOf(GAUGE, { decoded_payload: { Water_deep_cm: 500 } }), null); assert.equal(levelOf(GAUGE, {}), undefined); assert.equal(levelOf(GAUGE), undefined);
});

test("the cistern: its real message says 304 mm, and no height comes out before somebody has measured how high the sensor hangs", () => {
  const { zisterne } = DEVICES, real = { f_port: 1, frm_payload: "ERHODWiQAAEwAAEwAA==", decoded_payload: { distance: 12288, signal_quality: 304, temperature: 16 } };
  const with9 = (status) => btoa(String.fromCharCode(...[...atob(real.frm_payload)].map((c, i) => (i === 9 ? status : c.charCodeAt(0)))));
  assert.equal(gauge.apollon(real), 30.4); assert.equal(levelOf({ ...zisterne, hangs: 250 }, real), 219.6);
  assert.equal(levelOf({ ...zisterne, hangs: null }, real), undefined, "nothing is kept");
  assert.equal(gauge.apollon({ frm_payload: with9(2) }), null, "the sensor itself says that it saw nothing");
  for (const bad of [undefined, 5, "", "?", "ERHO", "ERHODWiQAAEwAAEwA"]) assert.equal(gauge.apollon({ frm_payload: bad }), undefined, bad);
  if (Object.values(DEVICES).some((d) => d.hangs === null)) assert.ok(pegel.unconfirmed, "and so the page can't go public");
});

test("every gauge that sends has a place on the map, and the other way round", () => {
  assert.deepEqual(Object.keys(DEVICES), Object.keys(GAUGES));
  assert.equal(gauge.SPAN, SPAN, "and both speak of the same day");
});

test("the page says how the water changes, and when nobody knows it any more", () => {
  const list = [[NOW - 70 * MINUTE, 30], [NOW - 62 * MINUTE, 31], [NOW - 10 * MINUTE, 34], [NOW, 36]], now = NOW + 5 * MINUTE, it = readingOf(list, now);
  assert.deepEqual([it.level, it.change, it.low, it.high, it.old], [36, 5, 30, 36, false]);
  assert.equal(trendOf(it), "5 cm mehr als vor einer Stunde");
  assert.equal(trendOf({ change: -4 }), "4 cm weniger als vor einer Stunde"); assert.equal(trendOf({ change: 1 }), "etwa gleich seit einer Stunde"); assert.equal(trendOf(readingOf([[NOW, 3]], now)), "");
  assert.equal(readingOf(list, NOW + STALE + 1).old, true);
  for (const none of [undefined, [], [[NOW - SPAN - 1, 3]]]) assert.equal(readingOf(none, NOW), null);
});

test("the made-up numbers of a draft fill a day", () => {
  const it = readingOf(exampleAt(NOW), NOW);
  assert.equal(it.day.length, 144); assert.ok(it.low > 130 && it.high < 170 && !it.old);
});
