// node --test eigene-seite/laden.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { EDGES, laden, reportsOf } from "./live/laden.js";
import { age, hintOf, makeOf, rowsOf, statesOf } from "./seite/laden.js";

const NOW = Date.parse("2026-12-27T17:00:00Z"), at = (text) => `2026-12-${text}:00Z`;
const evse = (evse_id, status, status_last_updated) => ({ evse_id, status, status_last_updated, connectors: [] });
const locations = { items: [
  { source: "fresh", charging_pool: [{ evses: [evse("DE*AB*E1", "AVAILABLE", at("27T15:24")), evse("DE*AB*E2", "CHARGING", at("27T16:56")), evse("DE*AB*E3", "BLOCKED", at("26T10:00")), evse("DE*AB*E4", "OUTOFORDER", at("06T11:10"))] }] },
  { source: "fresh", charging_pool: [{ evses: [evse("deab e5", "AVAILABLE", "2026-10-06T19:44:00Z"), evse("DEABE6", "UNKNOWN", at("27T16:00")), evse("DEABE7", "SOMETHINGNEW", at("27T16:00")), evse("DEABE8", "AVAILABLE", null)] }] },
  { source: "stuck", charging_pool: [{ evses: [evse("DEABE9", "AVAILABLE", at("27T12:00"))] }] },
  { source: "missing", charging_pool: [{ evses: [evse("DEABE10", "AVAILABLE", at("27T16:59"))] }] }, { source: "fresh" },
] };
const sources = { items: [{ uid: "fresh", realtime_data_updated_at: at("27T16:58") }, { uid: "stuck", realtime_data_updated_at: at("27T12:11") }, { uid: "other", realtime_data_updated_at: null }] };
const reports = new Map(Object.entries(reportsOf(locations, sources, NOW))), typ2 = (live, more = {}) => ({ kw: 22, plugs: ["Typ 2"], ...(live && { live }), ...more });

test("it asks only for the map, and for what the feeds say about themselves", async () => {
  const { stations } = JSON.parse(readFileSync(new URL("../places/de/oelde/charging.json", import.meta.url), "utf8"));
  for (const { id, posts } of stations) for (const { at: [lat, lon] } of posts) assert.ok(lat > EDGES.lat_min && lat < EDGES.lat_max && lon > EDGES.lon_min && lon < EDGES.lon_max, `${id} lies outside the question`);
  const asked = [], data = await laden.load(async (url) => { asked.push(url); return url.endsWith("/sources") ? sources : locations; }, NOW);
  assert.equal(asked.length, 2); assert.match(asked[0], /lat_min=51\.7536&lat_max=51\.9042&lon_min=8\.0571&lon_max=8\.2671&limit=400&/);
  assert.deepEqual(data.DEABE1, { said: "free", at: Date.parse(at("27T15:24")) });
});

test("only a report that is still true makes a point green or red", () => {
  assert.deepEqual(Object.fromEntries(statesOf(reports)), { DEABE1: "free", DEABE2: "busy", DEABE3: "busy", DEABE4: "off" });
  assert.equal(reports.get("DEABE5").old, "point", "82 days without a word"); assert.equal(reports.get("DEABE9").old, "feed", "its feed is stuck since noon"); assert.equal(reports.get("DEABE10").old, "feed", "nobody knows when its feed was new");
  assert.ok(!reports.has("DEABE6") && !reports.has("DEABE7") && !reports.has("DEABE8"));
});

test("every report says how old it is, in local time", () => {
  assert.equal(age(Date.parse(at("27T15:24")), NOW), "von 16:24 Uhr"); assert.equal(age(Date.parse(at("26T10:00")), NOW), "von gestern, 11:00 Uhr");
  assert.equal(age(Date.parse(at("26T23:30")), NOW), "von 00:30 Uhr", "after midnight here"); assert.equal(age(Date.parse(at("23T10:00")), NOW), "vom 23. Dezember"); assert.equal(age(Date.parse("2025-12-23T10:00:00Z"), NOW), "vom 23. Dezember 2025");
});

test("points that are alike share a line, the free ones first", () => {
  assert.deepEqual(rowsOf([typ2("DEABE2"), typ2("DEABE1")], reports, NOW), [
    { state: "free", text: "1 × Typ 2 mit 22 kW", word: "frei", note: "Meldung von 16:24 Uhr" }, { state: "busy", text: "1 × Typ 2 mit 22 kW", word: "belegt", note: "Meldung von 17:56 Uhr" }]);
  assert.deepEqual(rowsOf([typ2("DEABE2"), typ2("DEABE3")], reports, NOW).map((r) => [r.text, r.note]), [["2 × Typ 2 mit 22 kW", "Meldungen von gestern, 11:00 Uhr und von 17:56 Uhr"]]);
  assert.deepEqual(rowsOf([typ2("DEABE1"), { kw: 62.5, plugs: ["CCS", "CHAdeMO"] }], null, NOW).map((r) => [r.text, r.state, r.word, r.note]), [["1 × Typ 2 mit 22 kW", null, "", ""], ["1 × CCS oder CHAdeMO mit 62,5 kW", null, "", ""]]);
  const notes = rowsOf([typ2("DEABE5"), typ2("DEABE9"), typ2("DEABE6"), { kw: 50, plugs: ["CCS"] }], reports, NOW);
  assert.ok(notes.every((r) => r.state === "silent" && r.word === "unbekannt"));
  assert.deepEqual(notes.map((r) => r.note), ["Zuletzt frei, Meldung vom 6. Oktober", "Der Betreiber liefert gerade nichts Neues. Zuletzt frei, Meldung von 13:00 Uhr", "Meldet ihren Zustand gerade nicht", "Ohne Live-Daten"]);
});

test("the card says when people need their cable, and when two cars share the power", () => {
  const own = typ2("A", { socket: true });
  assert.equal(hintOf({ posts: [{ kw: 30, points: [own, own] }] }), "Eigenes Ladekabel nötig. Zusammen höchstens 30 kW.");
  assert.equal(hintOf({ posts: [{ kw: 44, points: [own, own] }] }), "Eigenes Ladekabel nötig."); assert.equal(hintOf({ posts: [{ points: [typ2("A")] }] }), "");
});

test("the card names the make, and says when that is only likely", () => {
  const sure = { device: { name: "ABB Terra 53" } }, other = { device: { name: "HYC 300" } }, likely = { device: { name: "Compleo DUO", likely: true } };
  assert.equal(makeOf({ posts: [other, sure, sure] }), "Modell: HYC 300 und ABB Terra 53."); assert.equal(makeOf({ posts: [likely, likely] }), "Modell vermutlich: Compleo DUO.");
  assert.equal(makeOf({ posts: [{}] }), "Modell unbekannt, das Aussehen ist typisch.");
});
