// node --test eigene-seite/warnung.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { warned, warnung } from "./live/warnung.js";
import { gustsOf, inkOn, lasting, rowsOf, spanOf } from "./seite/warnung.js";

const now = Date.parse("2026-12-29T23:20:00Z"), at = (text) => Date.parse(text);
/** What the Deutscher Wetterdienst answered for Oelde on December 29, 2026, with changes. */
const one = (change = {}) => ({
  properties: {
    SENT: "2026-12-29T16:57:00Z", STATUS: "Actual", MSGTYPE: "Alert", RESPONSETYPE: "Prepare", SEVERITY: "Minor", EC_GROUP: "WIND", EC_AREA_COLOR: "255 235 59",
    EFFECTIVE: "2026-12-29T16:57:00Z", ONSET: "2026-12-29T23:00:00Z", EXPIRES: "2026-12-30T07:00:00Z", HEADLINE: "Amtliche WARNUNG vor WINDBÖEN",
    DESCRIPTION: "Es treten Windböen mit Geschwindigkeiten um 55 km/h (15 m/s, 30 kn, Bft 7) aus südwestlicher Richtung auf.", INSTRUCTION: "Hinweis auf: umherfliegende leichte Gegenstände. \nHandlungsempfehlungen: \nlose Gegenstände sichern; z.B. Zelte und Abdeckungen befestigen",
    PARAMETERNAME: "wind direction;gusts", PARAMETERVALUE: "south-west;~55 [km/h]", ...change,
  },
});
const list = (...changes) => warned({ features: changes.map(one) });

test("a warning keeps its own words, and the question is only about Oelde", async () => {
  const [w] = list({});
  assert.deepEqual([w.head, w.text, w.advice], [one().properties.HEADLINE, one().properties.DESCRIPTION, one().properties.INSTRUCTION]);
  assert.deepEqual([w.from, w.until, w.sent, w.level, w.color, w.gusts], [at("2026-12-29T23:00Z"), at("2026-12-30T07:00Z"), at("2026-12-29T16:57Z"), 1, "#ffeb3b", 55]);
  const asked = [];
  assert.deepEqual(await warnung.load(async (url) => { asked.push(url); return { features: [] }; }), []);
  assert.equal(asked.length, 1); assert.match(asked[0], /^https:\/\/maps\.dwd\.de\/.*CQL_FILTER=WARNCELLID%3D805570028$/); assert.doesNotMatch(asked[0], /THE_GEOM/, "the outline of the town would only cost time");
});

test("what isn't a list of warnings is a failure, and never no warning", () => {
  for (const answer of [{}, { features: null }, { exceptions: [] }]) assert.throws(() => warned(answer), /no list/);
});

test("tests, warnings that were called off and those that are over don't show", () => {
  assert.deepEqual(list({ STATUS: "Test" }, { MSGTYPE: "Cancel" }, { RESPONSETYPE: "AllClear" }, { HEADLINE: null }), []);
  assert.deepEqual(lasting(list({ EXPIRES: "2026-12-29T23:20:00Z" }, { HEADLINE: "a" }, { HEADLINE: "b", EXPIRES: null }), now).map((w) => w.head), ["a", "b"]);
  assert.equal(list({ MSGTYPE: "Update" }).length, 1); assert.equal(list({ EXPIRES: null })[0].until, null);
});

test("the strongest comes first, and then the one that starts first", () => {
  const all = list({ HEADLINE: "b", ONSET: "2026-12-30T03:00:00Z" }, { HEADLINE: "a" }, { HEADLINE: "c", SEVERITY: "Severe" }, { HEADLINE: "d", SEVERITY: "Unknown" });
  assert.deepEqual(all.map((w) => [w.head, w.level]), [["c", 3], ["a", 1], ["d", 1], ["b", 1]]);
});

test("a color is the one of the Deutscher Wetterdienst, or the usual one of its level", () => {
  assert.deepEqual(list({ EC_AREA_COLOR: "204 153 255" }).map((w) => w.color), ["#cc99ff"]);
  for (const odd of [null, "", "red", "1 2", "300 0 0", "1 2 3;x"]) assert.equal(list({ EC_AREA_COLOR: odd, SEVERITY: "Extreme" })[0].color, "#880e4f");
  assert.deepEqual(["#ffeb3b", "#fb8c00", "#e53935", "#880e4f", "#cc99ff", "#ff8080"].map(inkOn), ["#2a1310", "#2a1310", "#fff", "#fff", "#2a1310", "#2a1310"]);
});

test("gusts count when a warning is about wind and holds already", () => {
  const gusts = (change) => list(change)[0].gusts;
  assert.equal(gusts({ PARAMETERNAME: "gusts;exposed gusts;wind direction", PARAMETERVALUE: "60-70 [km/h];<80 [km/h];south-west" }), 70);
  assert.equal(gusts({ PARAMETERNAME: "wind direction;subsequent wind direction;wind direction;wind direction;gusts;exposed gusts", PARAMETERVALUE: "north-west;south-west;north-west;south-west;~55 [km/h];~65 [km/h]" }), 55);
  assert.equal(gusts({ EC_GROUP: "THUNDERSTORM;WIND" }), null, "a storm that comes and goes with a thunderstorm");
  assert.equal(gusts({ EC_GROUP: "RAIN", PARAMETERNAME: "precipitation", PARAMETERVALUE: "30-45 [l/m²]" }), null);
  for (const odd of [{ PARAMETERNAME: null }, { PARAMETERVALUE: null }, { PARAMETERVALUE: "south-west" }, { PARAMETERVALUE: "south-west;~15 [m/s]" }, { PARAMETERVALUE: "south-west;[km/h]" }]) assert.equal(gusts(odd), null, JSON.stringify(odd));
  const both = list({}, { ONSET: "2026-12-30T03:00:00Z", PARAMETERVALUE: "south-west;~90 [km/h]" });
  assert.equal(gustsOf(both, now), 55); assert.equal(gustsOf(both, at("2026-12-30T04:00Z")), 90); assert.equal(gustsOf([], now), 0);
  assert.equal(gustsOf(lasting(both, at("2026-12-30T07:00Z")), at("2026-12-30T07:00Z")), 0);
});

test("the words say until when, by the clock and the day in Oelde", () => {
  const span = (from, until, when = now) => spanOf({ from: at(from), until: until && at(until) }, when);
  assert.equal(span("2026-12-29T23:00Z", "2026-12-30T07:00Z"), "bis heute, 08:00 Uhr", "it is past midnight already");
  assert.equal(span("2026-12-29T17:00Z", "2026-12-30T07:00Z", at("2026-12-29T18:00Z")), "bis morgen, 08:00 Uhr");
  assert.equal(span("2026-12-30T17:00Z", "2026-12-31T07:00Z"), "ab heute, 18:00 Uhr"); assert.equal(span("2027-01-01T17:00Z", null), "ab 1. Januar 2027, 18:00 Uhr");
  assert.equal(span("2026-12-29T17:00Z", null), "bis auf Weiteres");
  // The clocks go forward on this Sunday, so 24 hours after Saturday evening it is already Monday.
  const eve = at("2027-03-27T22:30Z");
  assert.equal(span("2027-03-27T17:00Z", "2027-03-28T04:00Z", eve), "bis morgen, 06:00 Uhr"); assert.equal(span("2027-03-27T17:00Z", "2027-03-29T04:00Z", eve), "bis 29. März, 06:00 Uhr");
  assert.deepEqual(rowsOf(list({})[0], now), [["Stufe", "1 von 4"], ["Gilt ab", "heute, 00:00 Uhr"], ["Gilt bis", "heute, 08:00 Uhr"], ["Ausgegeben", "gestern, 17:57 Uhr"]]);
});
