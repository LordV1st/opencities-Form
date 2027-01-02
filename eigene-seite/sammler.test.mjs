// node --test eigene-seite/sammler.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import program, { keyOf, take } from "./sammler/sammler.js";

const NOW = Date.UTC(2027, 0, 2, 10), PASSWORD = "ein langes Pässwort für den Sammler";
const SCHEMA = readFileSync(new URL("sammler/schema.sql", import.meta.url), "utf8");
/** A real database with the real table, which answers in the form of Cloudflare's D1. */
function store() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  return { prepare: (sql) => ({ bind: (...values) => ({ run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...values).changes) } }) }) }), all: () => db.prepare("SELECT * FROM messung ORDER BY sensor, zeit").all().map((line) => ({ ...line })) };
}
/** A message as The Things Network sends it, with much that nobody should keep. */
const message = ({ id = "meteowind-002", at = NOW, ...up } = {}) => ({
  end_device_ids: { device_id: id, dev_eui: "0004A30B001C0530", join_eui: "70B3D57ED0000000" }, received_at: new Date(at + 200).toISOString(),
  uplink_message: { f_port: 1, f_cnt: 412, frm_payload: "AQIDBAUGBwgJCgsM", decoded_payload: { wind: 161 }, received_at: new Date(at).toISOString(), rx_metadata: [{ gateway_ids: { gateway_id: "secret-gateway" }, location: { latitude: 51.8, longitude: 8.1 } }], ...up },
});
function service(more = {}) {
  const env = { VERLAUF: store(), SAMMLER_PASSWORT: PASSWORD, ...more };
  const send = async (body, { now = NOW, password = PASSWORD, method = "POST", headers = {} } = {}) => {
    const answer = await take(new Request("https://example.org/", { method, ...(method === "POST" && { body: typeof body === "string" ? body : JSON.stringify(body) }), headers: { Authorization: keyOf(password), ...headers } }), env, { now, wait: async () => {} });
    return { status: answer.status, ...(await answer.json()) };
  };
  return { env, send, all: () => env.VERLAUF.all() };
}
const quiet = (t) => t.mock.method(console, "warn", () => {});

test("a message stays with its bytes and its time, and nothing says who received it or where", async () => {
  const { send, all } = service();
  assert.deepEqual(await send(message()), { status: 200, taken: true });
  assert.deepEqual(all(), [{ sensor: "meteowind-002", zeit: NOW, zaehler: 412, port: 1, roh: "AQIDBAUGBwgJCgsM", gelesen: '{"wind":161}' }]);
});

test("every message stays, however close to the last one, and one that comes twice stays once", async () => {
  const { send, all } = service();
  for (const at of [NOW - 90 * 864e5, NOW - 1000, NOW]) await send(message({ at }));
  assert.deepEqual(await send(message()), { status: 200, taken: false, why: "already there" });
  await send(message({ id: "other" }));
  assert.deepEqual(all().map(({ sensor, zeit }) => [sensor, zeit]), [["meteowind-002", NOW - 90 * 864e5], ["meteowind-002", NOW - 1000], ["meteowind-002", NOW], ["other", NOW]]);
});

test("the count of 0 that the network leaves out is a 0, and bytes alone or a decoder alone are enough", async () => {
  const { send, all } = service();
  await send(message({ id: "a", f_cnt: undefined, decoded_payload: undefined }));
  await send(message({ id: "b", frm_payload: undefined, f_port: undefined }));
  await send(message({ id: "c", decoded_payload: { long: "x".repeat(6000) } }));
  assert.deepEqual(all().map(({ zaehler, port, roh, gelesen }) => [zaehler, port, Boolean(roh), gelesen]), [[0, 1, true, null], [412, null, false, '{"wind":161}'], [412, 1, true, null]]);
});

test("a time that is missing or lies in the future becomes the time of now", async () => {
  const { send, all } = service();
  await send(message({ id: "a", at: NOW + 36e5 })); await send({ end_device_ids: { device_id: "b" }, uplink_message: { frm_payload: "AQ==" } });
  assert.deepEqual(all().map(({ zeit }) => zeit), [NOW, NOW]);
});

test("only the network with its password may send, and only once everything is set up", async (t) => {
  quiet(t);
  const { send, all } = service();
  assert.equal((await send(message(), { password: "falsch" })).status, 401);
  assert.equal((await send(message(), { headers: { Authorization: "" } })).status, 401);
  assert.equal((await send(null, { method: "GET" })).status, 405);
  assert.deepEqual(all(), []);
  for (const env of [{ SAMMLER_PASSWORT: undefined }, { SAMMLER_PASSWORT: "zu kurz" }, { VERLAUF: undefined }]) assert.equal((await service(env).send(message(), { password: env.SAMMLER_PASSWORT })).status, 503);
});

test("a password with umlauts counts in both ways that programs write them", async () => {
  const { send } = service();
  assert.equal((await send(message(), { headers: { Authorization: `Basic ${Buffer.from(`sammler:${PASSWORD}`, "latin1").toString("base64")}` } })).taken, true);
});

test("the log says what is wrong with a password, and never holds it", async (t) => {
  const log = quiet(t), { send } = service(), basic = (text) => `Basic ${Buffer.from(text).toString("base64")}`;
  for (const [key, why] of [["", /no name and password/], ["Basic abcde", /no name and password/], [basic(`Sammler:${PASSWORD}`), /right but for spaces or capitals, the password right/], [basic(`pegel:${PASSWORD}`), /name is wrong, the password right$/], [basic(`sammler:${PASSWORD} `), /name is right, the password right but for spaces/], [basic("sammler:"), /password empty/], [basic("sammler:geheimes Wort"), /not as long/], [basic(`sammler:${"x".repeat(PASSWORD.length)}`), /only one sign/], [basic(`sammler:${PASSWORD.toUpperCase()}`), /but for capitals/], [basic(`sammler:${PASSWORD.replace("langes", "kurzes")}`), /with 4 of 35 signs different/]]) {
    const { status, error } = await send(message(), { headers: { Authorization: key } });
    assert.deepEqual([status, error], [401, "Wrong password"]);
    const said = log.mock.calls.at(-1).arguments[0];
    assert.match(said, why); assert.doesNotMatch(said, /geheimes|langes|kurzes/);
  }
});

test("what holds no measurement is left out without an error, or the network would stop sending", async (t) => {
  quiet(t);
  const { send, all } = service();
  for (const it of ["no json", "null", {}, { end_device_ids: { device_id: "a" }, join_accept: {} }, message({ id: "" }), message({ frm_payload: "", decoded_payload: null }), message({ frm_payload: "A".repeat(60_000) })]) {
    const { status, taken } = await send(it);
    assert.deepEqual([status, taken], [200, false], JSON.stringify(it).slice(0, 80));
  }
  assert.deepEqual(all(), []);
});

test("a database that fails once is asked again, and one that stays away is no error for the network", async (t) => {
  quiet(t);
  const { env, send, all } = service(), { prepare } = env.VERLAUF;
  let fails = 1;
  env.VERLAUF.prepare = (sql) => (fails-- > 0 ? { bind: () => ({ run: async () => { throw new Error("D1 is busy"); } }) } : prepare(sql));
  assert.equal((await send(message())).taken, true); assert.equal(all().length, 1);
  fails = 2;
  assert.deepEqual(await send(message({ at: NOW - 1 })), { status: 200, taken: false, why: "meteowind-002: D1 is busy" });
});

test("the program at Cloudflare takes a message by itself", async () => {
  const env = { VERLAUF: store(), SAMMLER_PASSWORT: PASSWORD };
  const answer = await program.fetch(new Request("https://example.org/", { method: "POST", body: JSON.stringify(message()), headers: { Authorization: keyOf(PASSWORD) } }), env, {});
  assert.deepEqual(await answer.json(), { taken: true });
});
