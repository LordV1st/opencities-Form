// node --test eigene-seite/a2.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { a2, clock, lanesOf, messagesOf } from "./live/a2.js";
import { eventOf, factsOf, nearby, titleOf } from "./seite/themen/a2.js";

const NOW = Date.UTC(2026, 11, 27, 17), geometry = (...line) => ({ type: "LineString", coordinates: line.map(([lat, lon]) => [lon, lat]) });
const HERE = geometry([51.8056, 8.1252], [51.8083, 8.1359], [51.8107, 8.1448]), FAR = geometry([52.2, 10.4], [52.2, 10.5]);
// As the interface wrote them on 27 December 2026, moved to Oelde.
const works = { identifier: "w", title: "A2 | Beckum - Oelde", subtitle: " Dortmund -> Hannover", display_type: "ROADWORKS", isBlocked: "false", future: false, startTimestamp: "2026-11-04T05:00:00+01:00", geometry: HERE, impact: { symbols: ["ARROW_DOWN", "BORDER_LEFT", "ARROW_DOWN", "ARROW_DOWN", "SEPARATE", "ARROW_UP", "ARROW_UP", "CLOSED", "BORDER_RIGHT", "CLOSED"] },
  description: ["Zeitraum dieser Bauphase:", "Beginn: 04.11.26 um 05:00 Uhr", "Ende: 29.01.27 um 20:00 Uhr", "(Ende der Gesamtmaßnahme: 05.07.27)", "", "A2: Dortmund -> Hannover, zwischen 1.4 km hinter AS Beckum und 0.2 km vor AS Oelde", "", "Länge: 1.18 km | Max. 80 km/h | Maximale Durchfahrtsbreite: 6.25 m", "", "A2 - Sanierung Fahrbahnübergänge - AlD 43900"] };
const short = { ...works, identifier: "s", display_type: "SHORT_TERM_ROADWORKS", future: true, startTimestamp: undefined, description: ["Die Baustelle ist zu folgenden Zeiträumen gültig:", "26.12.26 von 09:00 bis 15:00 Uhr", "28.12.26 von 09:00 bis 15:00 Uhr", "05.01.27 22:00 bis zum 06.01.27 06:00 Uhr.", "", "Länge: 7.84 km | Max. 60 km/h", "", "A2 - Wanderbaustelle - AkD 65362"] };
const jam = { identifier: "j", title: "A2 | Herzebrock-Clarholz - Oelde", subtitle: " Hannover -> Dortmund", display_type: "WARNING", isBlocked: "false", future: false, abnormalTrafficType: "QUEUING_TRAFFIC", delayTimeValue: "18", geometry: HERE, description: ["Beginn: 27.12.26 um 16:28 Uhr", "", "Angespannte Verkehrslage, seit 27.12.2026, 15:28", "", "Ereignismeldung:", "- Im Stillstand", "- Reisezeitverlust: 18 Minuten (zunehmend)"] };
const shut = { ...jam, identifier: "c", display_type: "CLOSURE", abnormalTrafficType: undefined, delayTimeValue: undefined, description: ["Beginn: 27.12.26 um 16:06 Uhr", "", "Ereignismeldung:", "- Vollsperrung", "- Unfall", "- Einsatzfahrzeuge"] };
const ramp = { identifier: "r", title: "A2 AS Oelde FR Dortmund", subtitle: " AS Oelde (aus Richtung Beckum)", display_type: "CLOSURE_ENTRY_EXIT", future: false, geometry: HERE, impact: { symbols: ["SEPARATE", "CLOSED"] }, description: ["Zeitraum dieser Bauphase:", "Beginn: 12.04.26 um 05:00 Uhr", "Ende: 30.04.27 um 19:00 Uhr", "", "Länge: konnte nicht ermittelt werden", "", "A2 AS Oelde FR Dortmund"] };
const all = (list, now = NOW) => messagesOf([["roadworks", { roadworks: list }]], now), one = (raw, now) => all([raw], now)[0];

test("reads roadworks: when, how long, how fast and which lanes", () => {
  const m = one(works);
  assert.deepEqual([m.kind, m.from, m.to, m.toward, m.long, m.limit, m.until, m.lanes, m.free, m.noShoulder, m.planned], ["works", "Beckum", "Oelde", "Hannover", 1180, 80, "2027-01-29T20:00", [true, true, false], 2, true, undefined]);
  assert.equal(m.why, "Sanierung Fahrbahnübergänge");
  assert.deepEqual(m.line[0], [51.8056, 8.1252]);
  assert.deepEqual(factsOf(m).slice(0, 5), [["Richtung", "Hannover"], ["Länge", "1,2 km"], ["Fahrstreifen", "2 frei"], ["Tempo", "höchstens 80 km/h"], ["Zeit", "bis 29. Januar 2027"]]);
});

test("the lanes of our own direction come after the last divider", () => {
  assert.deepEqual(lanesOf(["ARROW_DOWN", "SEPARATE", "ARROW_UP", "ARROW_UP", "SEPARATE", "CLOSED", "CLOSED", "BORDER_RIGHT", "CLOSED"]), { lanes: [false, false], free: 2, over: 2, noShoulder: true });
  assert.deepEqual(lanesOf(["SEPARATE", "CLOSED", "ARROW_UP", "ARROW_UP", "BORDER_RIGHT", "ARROW_UP"]), { lanes: [false, true, true], free: 3, shoulder: true });
  assert.deepEqual(lanesOf([]), {});
  assert.deepEqual(lanesOf(["ARROW_UP"]), {});
});

test("short works count only at their own times, and what is over goes away", () => {
  const soon = one(short);
  assert.equal(soon.planned, true);
  assert.deepEqual(soon.times, [["2026-12-28T09:00", "2026-12-28T15:00"], ["2027-01-05T22:00", "2027-01-06T06:00"]]);
  assert.equal(titleOf(soon), "Baustelle geplant");
  assert.equal(one(short, Date.UTC(2026, 11, 28, 9)).planned, undefined, "at ten in the morning in Germany");
  assert.equal(one(short, Date.UTC(2027, 0, 6, 6)), undefined);
  assert.equal(one(works, Date.UTC(2027, 0, 29, 19, 1)), undefined);
});

test("reads jams, full closures and closed ramps", () => {
  const j = one(jam);
  assert.deepEqual([j.kind, j.delay, j.still, j.since, j.until], ["jam", 18, true, "2026-12-27T16:28", undefined]);
  assert.equal(titleOf(j), "Stau, 18 Minuten länger");
  assert.ok(j.long > 1300 && j.long < 1600, "measured along its line");
  const e = eventOf(j);
  assert.ok(e.speed >= 5 && e.speed < 8, "as slow as the delay says");
  const c = one(shut), r = one(ramp);
  assert.deepEqual([c.kind, titleOf(c), c.notes], ["closed", "Fahrbahn gesperrt", ["Vollsperrung", "Unfall", "Einsatzfahrzeuge"]]);
  assert.deepEqual([r.kind, r.aside, r.ramp, titleOf(r)], ["closed", true, "Oelde", "Auf- oder Abfahrt gesperrt: Oelde"]);
  assert.equal(eventOf(r).aside, true);
});

test("one message that says little or nothing doesn't take the others away", (t) => {
  t.mock.method(console, "warn", () => {});
  const m = one({ ...works, description: [], impact: { symbols: null } });
  assert.deepEqual([m.kind, m.why, m.lanes], ["works", undefined, undefined]);
  assert.ok(titleOf(m) && Array.isArray(factsOf(m)));
  assert.equal(all([null, { ...works, geometry: { type: "LineString", coordinates: null } }, works]).length, 1);
});

test("leaves out what is far away, and survives what it doesn't know", () => {
  assert.deepEqual(all([{ ...works, geometry: FAR }, {}, { geometry: { type: "LineString", coordinates: [["a", null]] } }, { geometry: { type: "Point", coordinates: [8.1, 51.8] } }]), []);
  const bare = one({ geometry: HERE });
  assert.ok(titleOf(bare) && Array.isArray(factsOf(bare)));
  assert.equal(all([{ ...works, geometry: geometry([51.9, 8.35], [51.91, 8.36]) }])[0].line, undefined, "near, but not on the map");
  assert.throws(() => messagesOf([["roadworks", { error: "x" }]], NOW));
});

test("roadworks on both sides become one line in the list", () => {
  const list = all([works, { ...works, identifier: "w2", title: "A2 | Oelde - Beckum", subtitle: " Hannover -> Dortmund" }, jam]), rows = nearby(list);
  assert.equal(rows.length, 2);
  assert.equal(rows.find((r) => r.kind === "works").text, "Beckum bis Oelde · beide Richtungen · 1,2 km · bis 29. Januar 2027");
});

test("knows the time in Germany, in summer and in winter", () => {
  for (const t of ["2026-03-29T00:59Z", "2026-03-29T01:00Z", "2026-07-01T12:00Z", "2026-10-25T00:59Z", "2026-10-25T01:00Z", "2026-12-31T23:30Z", "2027-03-28T01:00Z"]) assert.equal(clock(Date.parse(t)).replace("T", " "), new Date(t).toLocaleString("sv-SE", { timeZone: "Europe/Berlin" }).slice(0, 16), t);
});

test("asks for the three lists of the A2 and nothing else", async () => {
  const asked = [], get = async (url) => { asked.push(url); return { [url.split("/").pop()]: [works] }; };
  assert.equal((await a2.load(get, NOW)).length, 3);
  assert.deepEqual(asked, ["roadworks", "warning", "closure"].map((n) => `https://verkehr.autobahn.de/o/autobahn/A2/services/${n}`));
});
