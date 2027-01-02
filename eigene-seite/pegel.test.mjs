// node --test eigene-seite/pegel.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as gauge from "./live/pegel.js";
import program, { answer } from "./live/worker.js";
import { keyOf, take } from "./sammler/sammler.js";
import { exampleAt, GAUGES, briefly, readingOf, sensorsOf, shortly, SOURCE, SPAN, trendOf, valuesOf, windFrom } from "./seite/pegel.js";
import { box, cache, ledger } from "./zeigen.mjs";

const { DEVICES, measured, pegel } = gauge;
const NOW = Date.UTC(2026, 11, 31, 10, 0), SAMMLER_PASSWORT = "ein langes Pässwort für den Sammler", MINUTE = 60_000;
const ID = "arena", GAUGE = DEVICES[ID], { device } = GAUGE;
/** A message as The Things Network sends it, with much that the page never needs. */
const message = (level, at = NOW, more = {}) => ({ end_device_ids: { device_id: device, dev_eui: "0004A30B001C0530" }, received_at: new Date(at).toISOString(), uplink_message: { decoded_payload: { Water_deep_cm: level, Bat_V: 3.54 }, received_at: new Date(at).toISOString(), rx_metadata: [{ gateway_ids: { gateway_id: "secret-gateway" }, location: { latitude: 51.8, longitude: 8.1 } }], ...more.up }, ...more });
/** The whole way of a message: the program that keeps it, a real database with the real table, and what the page gets from there. */
const service = () => {
  const env = { VERLAUF: ledger(), SAMMLER_PASSWORT };
  const send = async (body, now = NOW) => (await take(new Request("https://example.org/", { method: "POST", body: JSON.stringify(body), headers: { Authorization: keyOf(SAMMLER_PASSWORT) } }), env, { now, wait: async () => {} })).json();
  const all = (now = NOW) => pegel.load(null, now, {}, env);
  return { env, send, all, list: async (now) => (await all(now))[ID] };
};

test("a message of the sensor becomes a number on the page, and nothing else of it goes out", async () => {
  const { send, list, env } = service();
  assert.deepEqual(await send(message(38.24)), { taken: true });
  assert.deepEqual(await list(), [[NOW, 38.2]]);
  const live = await answer(new Request("https://example.org/live/pegel"), { env, keep: cache(), now: NOW }), { data, failed } = await live.json();
  assert.deepEqual([failed, data[ID], Object.keys(data)], [false, [[NOW, 38.2]], Object.keys(DEVICES)]);
  assert.doesNotMatch(JSON.stringify(data), /gateway|0004A3|51\.8|dragino|Bat_V/);
});

test("without the database the page hears that there is no answer, and the last one stays", async (t) => {
  t.mock.method(console, "warn", () => {});
  const keep = cache(), { env, send } = service(), ask = async (env, now) => (await answer(new Request("https://example.org/live/pegel"), { env, keep, now })).json();
  const { failed, data } = await ask({}, NOW); assert.deepEqual([failed, data], [true, null]);
  await send(message(38)); assert.equal((await ask(env, NOW + 10 * MINUTE)).failed, false);
  const broken = await ask({ VERLAUF: { prepare() { throw new Error("limit"); } } }, NOW + 20 * MINUTE);
  assert.deepEqual([broken.failed, broken.data[ID], broken.at], [true, [[NOW, 38]], NOW + 10 * MINUTE]);
});

test("the page itself takes no messages of sensors any more", async () => {
  globalThis.caches ??= { default: cache() };
  const { env } = service(), { status } = await program.fetch(new Request("https://example.org/post/pegel", { method: "POST", body: JSON.stringify(message(38)) }), { ...env, BRIEFKASTEN: box() }, { waitUntil() {} });
  assert.notEqual(status, 200);
  assert.deepEqual((await env.VERLAUF.prepare("SELECT * FROM messung").all()).results, []);
});

test("what the map can't use is left out, and the numbers around it stay", async () => {
  const { send, all } = service(), at = (minutes) => NOW + minutes * MINUTE;
  await send(message(30, at(-60)));
  for (const [i, bad] of ["38", null].entries()) assert.equal((await send(message(bad, at(-50 + i)))).taken, true, "the history keeps it");
  await send(message(38, at(-30), { up: { decoded_payload: undefined, frm_payload: "AQ==" } }));
  await send(message(38, at(-20), { end_device_ids: { device_id: "other" } }));
  await send(message(31));
  const said = await all();
  assert.deepEqual(said[ID], [[at(-60), 30], [NOW, 31]]);
  assert.deepEqual(Object.keys(said), Object.keys(DEVICES)); assert.deepEqual(said.wehr, []);
});

test("the page gets every message of a day in order, and of a silent sensor the last one for a week", async () => {
  const { send, list, all } = service(), at = (minutes) => NOW + minutes * MINUTE, DAY = 24 * 60;
  // One comes late, and they don't come in order.
  for (const m of [-3 * DAY, -23 * 60, 0, -8, -60]) await send(message(30, at(m)));
  assert.deepEqual((await list()).map(([t]) => (t - NOW) / MINUTE), [-23 * 60, -60, -8, 0]);
  // One sensor that fell silent takes nothing from the others.
  await send({ end_device_ids: { device_id: DEVICES["regen-1"].device }, received_at: new Date(at(2 * DAY)).toISOString(), uplink_message: { frm_payload: "DOY4AAMQ" } }, at(2 * DAY));
  const later = await all(at(2 * DAY));
  assert.deepEqual([later[ID].map(([t]) => t), later["regen-1"]], [[NOW], [[at(2 * DAY), 3271]]]);
  assert.equal(readingOf(ID, later, at(2 * DAY)), null, "it is no number of right now");
  assert.equal((await list(at(6.9 * DAY))).length, 1); assert.deepEqual(await list(at(7.1 * DAY)), []);
});

test("the database reads only what the page needs, however long the history is", async () => {
  // Without the key of the table, every question would read everything, and the free plan counts each line.
  let asked; const { env } = service();
  await pegel.load(null, NOW, {}, { VERLAUF: { prepare: (sql) => { asked = sql; return env.VERLAUF.prepare(sql); } } });
  const plan = (await env.VERLAUF.prepare(`EXPLAIN QUERY PLAN ${asked}`).bind("[]", 0, 0, "[]").all()).results.map(({ detail }) => detail).join("\n");
  assert.match(plan, /SEARCH m USING PRIMARY KEY \(sensor=\? AND zeit>\?\)/); assert.doesNotMatch(plan, /SCAN (m|messung)/);
});

test("a sensor that hangs over the water says how much it rose, and how high it stands once somebody has measured where it hangs", (t) => {
  const list = [[NOW - 5 * 60 * MINUTE, 139.2], [NOW - 70 * MINUTE, 138.4], [NOW - 40 * MINUTE, null], [NOW - MINUTE, 136.5]], said = () => readingOf("wehr", { wehr: list }, NOW), known = GAUGES.wehr.hangs;
  t.after(() => { GAUGES.wehr.hangs = known; });
  GAUGES.wehr.hangs = null;
  assert.deepEqual([said().level, said().low, said().high, said().gaps, briefly(said()), shortly(said())], [2.7, 0, 2.7, true, "+3 cm in 5 Stunden", "+3 cm"]);
  assert.equal(briefly(readingOf("wehr", { wehr: list.slice(-1) }, NOW)), "0 cm Änderung");
  assert.equal(briefly(readingOf("wehr", { wehr: [[NOW - 20 * 60 * MINUTE, null], [NOW - 60 * MINUTE, 136.5], [NOW, 136.8]] }, NOW)), "0 cm in 1 Stunde", "it counts from the first number, and there is no -0");
  assert.equal(readingOf("wehr", { wehr: [[NOW, null]] }, NOW), null); assert.equal(readingOf("wehr", {}, NOW), null);
  GAUGES.wehr.hangs = 180;
  assert.deepEqual([said().level, said().low, briefly(said())], [43.5, 40.8, "44 cm"]);
  GAUGES.wehr.hangs = 137; assert.equal(said().low, 0, "nothing stands below the bed");
});

test("one echo from something else is no water, but a quick rise is", () => {
  const list = (...all) => all.map((n, i) => [NOW - (all.length - 1 - i) * 30 * MINUTE, n]), said = (...all) => readingOf("wehr", { wehr: list(...all) }, NOW), { low, high, level } = said(142.1, 141.9, 148.6, 140.9, 140.5);
  // The real numbers of 2 January 2027, in the middle of the day and as its first.
  assert.deepEqual([low, high, level], [0, 1.6, 1.6]); assert.deepEqual([said(148.6, 140.9, 140.5).level, said(148.6, 140.9, 140.5).day.length], [0.4, 2]);
  // The newest number stays, and so do water that keeps rising, two numbers alone, and one with a long silence beside it.
  assert.equal(said(141, 141, 130).level, 11); assert.equal(said(141, 135, 129, 123).day.length, 4); assert.equal(said(148.6, 140.9).day.length, 2);
  assert.equal(readingOf("wehr", { wehr: [[NOW - 300 * MINUTE, 141], [NOW - 150 * MINUTE, 130], [NOW, 141]] }, NOW).high, 11);
  assert.equal(readingOf(ID, { [ID]: list(50, 60, 50) }, NOW).high, 60, "a probe in the water hears no echo");
});

test("a number from a while ago and a day that isn't whole say so", () => {
  const at = (hours) => NOW - hours * 60 * MINUTE, tank = (...all) => readingOf(ID, { [ID]: all.map((h) => [at(h), 100]) }, NOW);
  assert.deepEqual([tank(23, 3).late, tank(23, 3).old, tank(23, 2).late], [true, false, false]);
  assert.deepEqual([tank(23, 1).since, tank(9, 1).since], [null, at(9)]);
  const [id, { air, wind }] = Object.entries(GAUGES).find(([, g]) => g.kind === "weather"), it = readingOf(id, { [air]: [[at(9), [3, 90, 988, 0]], [NOW, [3, 90, 988, 0]]], [wind]: [[at(23), [2, 4, 268]], [NOW, [2, 4, 268]]] }, NOW);
  assert.deepEqual([it.air.since, it.wind.since], [at(9), null]);
});

test("the real messages of 31 December say how deep the probe lies, and one that lies dry says nothing", async () => {
  const { send, list } = service(), real = (hour, cm, mA) => ({ end_device_ids: { device_id: "oelde-dragino-ps-01" }, received_at: `2026-12-31T${hour}:03:04.595749606Z`, uplink_message: { f_port: 2, decoded_payload: { Bat_V: 3.54, IDC_intput_mA: mA, Node_type: "PS-LB", Probe_range_m: 5, Water_deep_cm: cm, Water_deep_m: cm / 100 }, received_at: `2026-12-31T${hour}:03:04.379527977Z` } });
  const at = (hour) => Date.parse(`2026-12-31T${hour}:03:05Z`), said = async (hour, ...more) => (await send(real(hour, ...more), at(hour))).taken, now = async (hour) => { const { level, old, gaps, low } = readingOf(ID, { [ID]: await list(at(hour)) }, at(hour)); return [level, old, gaps, low]; };
  for (const [hour, cm] of [["07", 136.4], ["08", 136.1], ["10", 136.3]]) assert.equal(await said(hour, cm), true);
  assert.deepEqual((await list(at("10"))).map(([, cm]) => cm), [136.4, 136.1, 136.3]);
  assert.deepEqual(await now("13"), [136.3, false, false, 136.1]);
  // Without water over it, the probe sends 0 again and again. Then the last number no longer holds, and the page needs to hear that only once.
  assert.equal(await said("14", 0.3, 4.01), true); assert.equal(await said("15", 0, 4), true); assert.equal((await list(at("15"))).filter(([, cm]) => cm === null).length, 1);
  assert.deepEqual(await now("15"), [136.3, true, true, 136.1]);
  assert.equal(readingOf(ID, { [ID]: (await list(at("15"))).slice(-1) }, at("15")), null);
  await said("16", 120); assert.deepEqual(await now("16"), [120, false, true, 120]);
  assert.equal(measured(GAUGE, { decoded_payload: { Water_deep_cm: 500 } }), null); assert.equal(measured(GAUGE, {}), undefined); assert.equal(measured(GAUGE), undefined);
});

test("the Apollon-Q: its real message says 304 mm", () => {
  const real = "ERHODWiQAAEwAAEwAA==", with9 = (status) => btoa(String.fromCharCode(...[...atob(real)].map((c, i) => (i === 9 ? status : c.charCodeAt(0)))));
  assert.equal(gauge.apollon({ frm_payload: real }), 30.4); assert.equal(gauge.apollon({ frm_payload: with9(2) }), null, "the sensor itself says that it saw nothing");
  for (const bad of [undefined, 5, "", "?", "ERHO", "ERHODWiQAAEwAAEwA"]) assert.equal(gauge.apollon({ frm_payload: bad }), undefined, bad);
});

test("every gauge that sends has a place on the map, and the other way round", () => {
  assert.deepEqual(Object.keys(DEVICES), Object.keys(GAUGES).flatMap(sensorsOf));
  assert.equal(gauge.SPAN, SPAN, "and both speak of the same day");
});

/** What the real rain and wind sensors sent on 31 December 2026. */
const RAIN = [["DOY4AAMQ", 3271], ["DeZALAMQ", 3272], ["D+ZILgMQ", 3273], ["erdgNgCw", 1772], ["fbdoAACw", 1773]];
const WIND = [["9cc0c0501c4190b54f10", [1.2, 2.2, 200]], ["9fc1209848459ece5234", [1.8, 3.7, 207]], ["09838048000e0f118b0a1700", [1.7, 2.9, 273]], ["0a832850000e0f0e898c2e00", [1.6, 2.9, 270]], ["0b83e8580c0e111a788aca00", [1.9, 3.4, 282]]];
const inBase64 = (hex) => Buffer.from(hex, "hex").toString("base64");

test("the real messages of the rain and wind sensors are read from their bytes", async () => {
  for (const [raw, tips] of RAIN) assert.equal(gauge.meteorain({ frm_payload: raw }), tips);
  for (const [hex, wind] of WIND) assert.deepEqual(gauge.meteowind({ frm_payload: inBase64(hex) }), wind, hex);
  // Where the wind varied by more than 100 degrees, its mean from 253, 131 and 235 degrees says nothing, and the strongest gust came from much the same direction as before.
  assert.deepEqual(["9dc110882c41fac2fef8", "9ec100a0284106aeff44", "a0c0f0503c41d6d5e410"].map((hex) => gauge.meteowind({ frm_payload: inBase64(hex) }).at(-1)), [194, 174, 213]);
  // The example of 14 bytes in the maker's guide says 0,78 turns a second from 86 degrees.
  assert.deepEqual(gauge.meteowind({ frm_payload: inBase64("0a0138401c000c56410a9594eddf") }).at(-1), 86);
  for (const bad of [undefined, "", "?", "DOY4", inBase64("0983804800")]) { assert.equal(gauge.meteorain({ frm_payload: bad === inBase64("0983804800") ? "DOY4" : bad }), undefined); assert.equal(gauge.meteowind({ frm_payload: bad }), undefined); }
  const { all, send } = service();
  assert.equal((await send({ end_device_ids: { device_id: "meteowind-002" }, received_at: new Date(NOW).toISOString(), uplink_message: { frm_payload: inBase64(WIND[2][0]) } })).taken, true);
  assert.deepEqual((await all())["wind-2"], [[NOW, [1.7, 2.9, 273]]]);
});

test("the LDDS75 at the weir looks down to the water", () => {
  const up = (hex, port = 2) => ({ f_port: port, frm_payload: inBase64(hex) });
  // Real messages of 31 December 2026, over which the water rose by 2.7 cm.
  assert.deepEqual(["0c96057000000001", "0c9c056d00000001", "0c96055500000001"].map((hex) => gauge.ldds(up(hex))), [139.2, 138.9, 136.5]);
  for (const none of ["0c96001400000001", "0c96000000000001", "0c961f4000000001"]) assert.equal(gauge.ldds(up(none)), null);
  for (const bad of [up("0c96"), up("0c96055500000001", 5), {}]) assert.equal(gauge.ldds(bad), undefined);
});

test("the MeteoHelix says what the air is like", () => {
  // Real messages of 31 December 2026, and what the decoder in The Things Network made of them.
  assert.deepEqual(gauge.helix({ frm_payload: "bwrAA5Mw6AAAAP8=" }), [6.7, 91.4, 987.9, 0]); assert.deepEqual(gauge.helix({ frm_payload: "bwpAA9UxEAAAAP8=" }), [6.5, 98, 988.1, 0]);
  // A number whose bits are all 1 is none, and another type of message is about something else.
  assert.deepEqual(gauge.helix({ frm_payload: inBase64(`7f${"ff".repeat(10)}`) }), [null, null, null, null]);
  for (const bad of [undefined, "bwrA", inBase64("ff".repeat(11))]) assert.equal(gauge.helix({ frm_payload: bad }), undefined);
  const [id, { air, wind }] = Object.entries(GAUGES).find(([, g]) => g.kind === "weather"), now = (degrees, ago = 1) => briefly(readingOf(id, { [air]: [[NOW - ago * MINUTE, [degrees, 90, 988, 0]]], [wind]: [[NOW, [2, 4, 268]]] }, NOW));
  assert.deepEqual([now(6.7), now(-0.4), now(null), now(6.7, 200)], ["6,7 °C · 7 km/h", "−0,4 °C · 7 km/h", "7 km/h", "6,7 °C, 07:40 Uhr · 7 km/h"]);
});

test("the soil sensor of a tree says how wet its ground is", () => {
  // The example of the maker's guide: 15 %.
  const up = (port, wet) => ({ f_port: port, frm_payload: inBase64(`0b45010505dc010500c800`.replace("05dc", wet)) });
  assert.equal(gauge.soil(up(2, "05dc")), 15); assert.equal(gauge.soil(up(2, "0000")), null);
  // Real ones of 31 December 2026. The last sensor has lost its probe.
  for (const [raw, wet] of [["EDIMzAvNAuEAUBA=", 30.2], ["ECwMzBQXAvMA7hA=", 51.4], ["EFAMzBHkAxcAjxA=", 45.8], ["DiJ//wAAAP////8=", null]]) assert.equal(gauge.soil({ f_port: 2, frm_payload: raw }), wet);
  assert.equal(briefly(readingOf("moorwiese", { moorwiese: [[NOW - 300 * MINUTE, 45.8]] }, NOW)), "46 % Wasser im Boden, 06:00 Uhr");
  for (const bad of [up(5, "05dc"), up(2, "ffff"), { f_port: 2, frm_payload: "ERHO" }, {}]) assert.equal(gauge.soil(bad), undefined);
});

test("the page says how full the cistern is", () => {
  const now = (n) => readingOf(ID, { [ID]: [[NOW - MINUTE, n]] }, NOW), { full, liters } = GAUGES[ID];
  assert.deepEqual([briefly(now(full)), now(full).liters, now(full).level], ["100 % voll", liters, full]);
  // One that says 100 % holds all of it, also when the sensor measures in whole centimeters.
  assert.deepEqual([now(136).filled, now(136).liters], [100, liters]);
  assert.deepEqual([now(full / 2).filled, now(full / 2).liters, now(full + 20).filled, now(0.4).filled], [50, liters / 2, 100, 0]);
});

test("the page counts rain by its tips and says how the wind blows", () => {
  const [id, { rain, wind, tip }] = Object.entries(GAUGES).find(([, g]) => g.kind === "weather"), at = (minutes) => NOW + minutes * MINUTE;
  const lists = { [rain]: [[at(-120), 4090], [at(-70), 4095], [at(-40), 4], [at(-1), 9]], [wind]: [[at(-120), [5, 12, 90]], [at(-1), [2, 4, 268]]] }, it = readingOf(id, lists, NOW);
  assert.deepEqual([it.rain.hour, it.rain.day, it.rain.since, it.old], [Math.round(10 * tip * 10) / 10, Math.round(15 * tip * 10) / 10, at(-120), false]);
  assert.deepEqual([`${it.wind.speed} km/h ${windFrom(it.wind)}`, it.wind.gust, it.wind.most], ["7 km/h aus West", 14, 43]);
  assert.equal(briefly(it), "2 mm/h · 7 km/h"); assert.equal(valuesOf(it).at(-1).heading, 88, "the arrow points to where the wind blows");
  // Each hour of the clock has its rain, and together they are the rain of the day.
  assert.equal(Math.round(it.rain.hours.reduce((all, [, mm]) => all + mm, 0) * 10) / 10, it.rain.day); assert.ok(it.rain.hours.every(([t]) => t % 3_600_000 === 1_800_000));
  // It speaks every half hour. One message that got lost hides nothing, and without rain no silence does.
  const after = (...list) => readingOf(id, { [rain]: list.map(([m, n]) => [at(m), n]) }, NOW).rain.hour;
  assert.equal(after([-124, 10], [-94, 10], [-54, 15], [-24, 15]), Math.round(5 * tip * 10) / 10); assert.equal(after([-124, 1776], [-94, 1776], [-54, 1776], [-24, 1776]), 0); assert.equal(after([-400, 10], [-1, 10]), 0); assert.equal(after([-400, 10], [-70, 10]), 0); assert.equal(after([-100, 10], [-70, 15]), Math.round(5 * tip * 10) / 10);
  // After a longer silence with rain, or once the counter began anew, nobody knows.
  assert.equal(after([-115, 10], [-1, 60]), null); assert.equal(after([-400, 1776], [-1, 0]), null);
  // What fell while the sensor was silent for hours is no rain of the last hour.
  const late = readingOf(id, { [rain]: [[at(-400), 10], [at(-1), 60]] }, NOW).rain;
  assert.deepEqual([late.hour, late.day], [null, Math.round(50 * tip * 10) / 10]);
  // A counter that begins again after a new battery is no cloudburst, and one of the two may be silent.
  assert.equal(readingOf(id, { [rain]: [[at(-20), 1500], [at(-1), 3]] }, NOW).rain.day, 0);
  // Nor is one that stood high before, while one that came around in the rain still counts.
  const high = readingOf(id, { [rain]: [[at(-30), 3800], [at(-1), 0]] }, NOW).rain; assert.deepEqual([high.hour, high.day], [null, 0]);
  assert.equal(readingOf(id, { [rain]: [[at(-30), 4050], [at(-1), 20]] }, NOW).rain.day, Math.round(66 * tip * 10) / 10);
  assert.equal(briefly(readingOf(id, { ...lists, [rain]: [] }, NOW)), "7 km/h"); assert.equal(readingOf(id, {}, NOW), null); assert.equal(shortly(it), "2 mm/h"); assert.equal(shortly(readingOf(id, { [rain]: [[at(-400), 10], [at(-1), 60]] }, NOW)), "");
  // After a silence the last numbers still count for half a day, each with its time.
  const silent = (minutes) => readingOf(id, lists, at(minutes));
  assert.deepEqual([silent(180).old, silent(180).wind.late, silent(180).rain.hour, silent(13 * 60).old], [false, true, it.rain.hour, true]);
  assert.match(briefly(silent(180)), /^2 mm\/h, \d\d:\d\d Uhr · 7 km\/h, \d\d:\d\d Uhr$/); assert.equal(briefly(silent(13 * 60)), "");
});

test("the page says how the water changes, and when nobody knows it any more", () => {
  const list = [[NOW - 70 * MINUTE, 30], [NOW - 62 * MINUTE, 31], [NOW - 10 * MINUTE, 34], [NOW, 36]], now = NOW + 5 * MINUTE, it = readingOf(ID, { [ID]: list }, now);
  assert.deepEqual([it.level, it.change, it.low, it.high, it.old], [36, 5, 30, 36, false]);
  assert.equal(trendOf(it), "5 cm mehr als vor einer Stunde");
  assert.equal(trendOf({ change: -4 }), "4 cm weniger als vor einer Stunde"); assert.equal(trendOf({ change: 1 }), "etwa gleich seit einer Stunde"); assert.equal(trendOf(readingOf(ID, { [ID]: [[NOW, 3]] }, now)), "");
  assert.equal(readingOf(ID, { [ID]: list }, NOW + 12 * 60 * MINUTE + 1).old, true);
  assert.equal(readingOf(ID, { [ID]: list }, NOW + 11 * 60 * MINUTE).old, false);
  for (const none of [undefined, [], [[NOW - SPAN - 1, 3]]]) assert.equal(readingOf(ID, { [ID]: none }, NOW), null);
});

test("the made-up numbers of a draft fill a day", () => {
  const all = exampleAt(NOW), it = readingOf(ID, all, NOW), weather = readingOf(Object.keys(GAUGES).find((id) => GAUGES[id].kind === "weather"), all, NOW);
  assert.equal(it.day.length, 144); assert.ok(it.low > 100 && it.high === GAUGES[ID].full && !it.old);
  assert.equal(weather.rain.day, 8); assert.ok(weather.wind.most < 60 && !weather.old);
});

test("the page, a photo and the list of sources thank the city in the same words", () => {
  assert.equal(SOURCE, `Quelle: ${gauge.pegel.credit.courtesy}`);
  assert.ok(readFileSync(new URL("seite/index.html", import.meta.url), "utf8").includes(`${SOURCE}.`));
});
