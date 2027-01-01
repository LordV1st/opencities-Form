import test from "node:test";
import assert from "node:assert/strict";
import { delaysOf, eventsOf, gtfs, lateAt, midnight } from "./live/gtfs.js";
import { busyHour } from "./pruefplan.mjs";
import { railTrips } from "./seite/fahrplan.js";
import { callsOf } from "./tagesplan.mjs";

// The form of the file: a field's number and kind, then a number or its length and what is inside.
const number = (n) => { let v = BigInt.asUintN(64, BigInt(n)); const out = []; do { out.push(Number(v & 127n) | (v > 127n ? 128 : 0)); v >>= 7n; } while (v); return out; };
const int = (field, n) => [...number(field << 3), ...number(n)], part = (field, inside) => [...number((field << 3) | 2), ...number(inside.length), ...inside], text = (field, t) => part(field, [...new TextEncoder().encode(t)]);
const call = (seq, come, go, skipped) => part(2, [...int(1, seq), ...(come === null ? [] : part(2, int(1, come))), ...(go === null ? [] : part(3, int(1, go))), ...text(4, "stop"), ...int(5, skipped ? 1 : 0)]);
const entry = (id, day, calls, gone = false) => part(2, [...text(1, `${id}tu`), ...part(3, [...part(1, [...text(1, id), ...text(3, day), ...int(4, gone ? 3 : 0)]), ...calls.flat()])]);
const file = (...entries) => new Uint8Array([...part(1, text(1, "2.0")), ...entries.flat()]);
const DAY = "20270112", start = midnight(DAY), HOUR = 3_600_000, ofDay = (trips) => trips.map((trip) => [DAY, trip]);

test("a day of the timetable begins twelve hours before noon", () => {
  assert.equal(new Date(midnight("20270112")).toISOString(), "2027-01-11T23:00:00.000Z");
  assert.equal(new Date(midnight("20270701")).toISOString(), "2027-06-30T22:00:00.000Z");
  // At the end of March an hour is missing, so this day begins an hour before midnight.
  assert.equal(new Date(midnight("20270328")).toISOString(), "2027-03-27T22:00:00.000Z");
});

test("only the trips that are asked for are read, on their own day", () => {
  const bytes = file(entry("other", DAY, [call(1, 60, 60)]), entry("abc", DAY, [call(0, null, 30), call(3, -120, 300)]), entry("abc", "20270111", [call(0, null, 999)]), entry("x1", DAY, [], true));
  const found = delaysOf(bytes, new Set([`abc/${DAY}`, `x1/${DAY}`, `none/${DAY}`]));
  assert.deepEqual([...found.keys()], [`abc/${DAY}`, `x1/${DAY}`]);
  assert.deepEqual(found.get(`abc/${DAY}`).calls, [{ seq: 0, skipped: false, go: 30 }, { seq: 3, skipped: false, come: -120, go: 300 }]);
  assert.ok(found.get(`x1/${DAY}`).gone);
});

test("a delay holds until the next call that has one", () => {
  const trip = delaysOf(file(entry("a", DAY, [call(5, 30, 120), call(2, 60, 90), call(3, null, null, true)])), new Set([`a/${DAY}`])).get(`a/${DAY}`);
  assert.deepEqual([lateAt(trip, 1, true), lateAt(trip, 2, true), lateAt(trip, 2, false), lateAt(trip, 4, true), lateAt(trip, 5, true), lateAt(trip, 9, false)], [60, 60, 90, 90, 30, 120]);
  assert.equal(lateAt(undefined, 1, true), null);
  assert.equal(lateAt({ known: [] }, 1, true), null);
});

test("the events have the real times, and what is canceled or skipped is left out", () => {
  const at = 10 * 3600, calls = [["Oelde", 4, at, at + 60]], trips = [["a", "RE6", "Minden(Westf)", calls], ["b", "RB69", "Bielefeld Hbf", calls], ["c", "RB69", "Bielefeld Hbf", calls], ["d", "R75", "Ennigerloh, Markt", [["Oelde", 0, null, at]]]];
  const delays = delaysOf(file(entry("a", DAY, [call(4, 120, 180)]), entry("b", DAY, [], true), entry("c", DAY, [call(4, null, null, true)])), new Set(["a", "b", "c", "d"].map((id) => `${id}/${DAY}`)));
  const { events } = eventsOf(ofDay(trips), delays, start + at * 1000);
  assert.deepEqual(events.map((e) => [e.id, e.arrival, (e.at - e.plan) / 1000, e.predicted]), [[`a/${DAY}`, true, 120, true], [`d/${DAY}`, false, 0, false], [`a/${DAY}`, false, 180, true]]);
});

test("a train that stops in Hamm and Gütersloh passes Oelde in between, and its parts are one", () => {
  const at = 10 * 3600, calls = [["Hamm", 3, at, at + 120], ["Gütersloh", 4, at + 1200, at + 1260], ["Bielefeld", 5, at + 1800, null]], other = calls.slice(0, 1).concat([["Bielefeld", 4, at + 1800, null]]);
  const { events, passing } = eventsOf(ofDay([["a", "ICE 10", "Berlin", calls], ["b", "ICE 10", "Berlin", calls], ["c", "IC 77", "Leipzig", other]]), null, start + at * 1000);
  assert.equal(events.length, 0);
  assert.deepEqual(passing.map((p) => [p.line, p.east, p.predicted]), [["ICE 10", true, false], ["IC 77", true, false]]);
  assert.ok(passing[0].at > start + (at + 120) * 1000 && passing[0].at < start + (at + 1200) * 1000);
  const back = eventsOf(ofDay([["a", "ICE 10", "Köln", [["Gütersloh", 1, at, at + 60], ["Hamm", 2, at + 1200, at + 1300]]]]), null, start + at * 1000).passing;
  assert.equal(back[0].east, false);
});

test("a train that skips Oelde today passes through, and one that stops in Clarholz is none of those", () => {
  const at = 10 * 3600, trips = [["a", "RE6", "Minden(Westf)", [["Hamm", 1, at, at + 60], ["Oelde", 2, at + 800, at + 860], ["Gütersloh", 3, at + 1500, at + 1560]]],
    ["b", "RB67", "Rahden(Kr Lübbecke)", [["Clarholz", 5, at, at + 60], ["Gütersloh", 8, at + 1200, at + 1260], ["Bielefeld", 9, at + 1800, at + 1860]]], ["c", "RB67", "Beelen", [["Gütersloh", 1, at - 1200, at - 1140], ["Clarholz", 5, at, at + 60]]]];
  const delays = delaysOf(file(entry("a", DAY, [call(2, null, null, true)])), new Set([`a/${DAY}`]));
  const { events, passing } = eventsOf(ofDay(trips), delays, start + at * 1000);
  assert.deepEqual(passing.map((p) => [p.line, p.east]), [["RE6", true]]);
  const through = { routes: Array.from({ length: 6 }, () => ({ stops: [[0, 60], [0, 60]] })), trips: [[0, "RE 6 Minden", 0], [2, "RE 6 Köln", 0]] };
  assert.deepEqual(railTrips(through, { events: [], passing: [passing[0], { ...passing[0], line: "FLX 30" }, { ...passing[0], line: "ICE 10 / ICE 20" }] }, passing[0].at).trips.map((t) => t.model), ["RE 6 Minden", "IC", "ICE"]);
  assert.deepEqual(events.filter((e) => !e.arrival).map((e) => [e.station, e.to, e.east]), [["Clarholz", "Rahden(Kr Lübbecke)", true], ["Clarholz", "Beelen", false]]);
  const file2 = { routes: Array.from({ length: 6 }, () => ({ stops: [[0, 60], [0, 60]] })), trips: [[4, "RB 67 Bielefeld Hbf", 0], [5, "RB 67 Münster(Westf)Hbf", 0]] };
  assert.deepEqual(railTrips(file2, { events, passing: [] }, start + at * 1000).trips.map((t) => [t.route, t.name]), [[4, "RB 67 Rahden(Kr Lübbecke)"], [5, "RB 67 Beelen"]]);
});

test("the made-up hour of the checks in the browser has all there can be", () => {
  const now = start + 1 * HOUR, { events, passing, by, missing } = busyHour(now), soon = events.filter((e) => !e.arrival && e.at > now && e.at < now + 30 * 60_000);
  assert.deepEqual([by, missing, [...new Set(soon.filter((e) => /^R[EB]/.test(e.line)).map((e) => e.line))].sort()], ["gtfs.de", [], ["RB67", "RB69", "RE6"]]);
  assert.ok(soon.some((e) => e.station === "Oelde" && /^R?\d+$/.test(e.line)) && passing.length > 2 && soon.some((e) => e.at - e.plan === 240_000));
});

test("at night the board still has the next trains and buses, but not all of the day", () => {
  const trips = Array.from({ length: 40 }, (_, i) => [`t${i}`, i % 2 ? "RE6" : "R75", "Minden(Westf)", [["Oelde", 1, null, (5 + i / 10) * 3600]]]);
  const { events } = eventsOf(ofDay(trips), null, start);
  assert.equal(events.length, 20);
});

test("without the delays the timetable is still there, and without a timetable there is nothing", async () => {
  const now = start + 10 * HOUR, asked = [];
  const get = async (url) => { asked.push(url); if (url.startsWith("/tagesplan/")) return [["a", "RE6", "Minden(Westf)", [["Oelde", 4, 36000, 36060]]]]; throw new Error("404"); };
  const { events, missing } = await gtfs.load(get, now);
  assert.deepEqual([missing, events.length > 0, events.every((e) => !e.predicted)], [["Echtzeit"], true, true]);
  await gtfs.load(get, now + 60_000);
  assert.equal(asked.filter((url) => url.endsWith(`${DAY}.json`)).length, 2, "the timetable of a day is asked for only once an hour");
  // GitHub has the newest one. When it fails later, that one is still better than the one of the page.
  const later = now + 48 * HOUR, next = (id) => async (url) => { if (url.startsWith("https://raw") === (id === "new")) return [[id, "RE6", "Minden(Westf)", [["Oelde", 4, 36000, 36060]]]]; throw new Error("404"); };
  await gtfs.load(next("new"), later);
  assert.ok((await gtfs.load(next("old"), later + 2 * HOUR)).events.every((e) => e.id.startsWith("new/")));
  // On the last day of a timetable there is none for tomorrow.
  const last = now + 96 * HOUR, only = async (url) => { if (url.includes(DAY.slice(0, 6) + "16")) return [["a", "RE6", "Minden(Westf)", [["Oelde", 4, 50000, 50060]]]]; throw new Error("404"); };
  assert.equal((await gtfs.load(only, last + 3 * HOUR)).events.length, 2);
  await assert.rejects(gtfs.load(async () => { throw new Error("404"); }, now + 400 * 24 * HOUR));
});

test("a bus is known by its best station and a train by all of its stations", () => {
  const rows = [["", 0], ["Ostenfelde", 1], ["Oelde", 2], ["", 3]].map(([station, seq]) => ({ station: station || undefined, seq, come: seq * 60, go: seq * 60 + 5 }));
  assert.deepEqual(callsOf(rows, ["Oelde", "Ostenfelde"]), [["Oelde", 2, 120, 125]]);
  assert.deepEqual(callsOf(rows), [["Ostenfelde", 1, 60, 65], ["Oelde", 2, 120, 125]]);
  assert.deepEqual(callsOf(rows.slice(0, 3)), [["Ostenfelde", 1, 60, 65], ["Oelde", 2, 120, null]]);
});
