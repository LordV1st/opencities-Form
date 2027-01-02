// node --test eigene-seite/verspaetung.test.mjs
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { midnight } from "./live/gtfs.js";
import { ask, linesOf } from "./verspaetung/abfragen.js";
import { copy, once, open, report, write } from "./verspaetung/sammeln.mjs";

const DAY = "20270104", START = midnight(DAY), HOUR = 3_600_000, at = (h, m = 0) => h * 3600 + m * 60, NOW = START + 10 * HOUR;
const TRAIN = ["t1", "RB69", "Bielefeld Hbf", [["Hamm", 0, null, at(9, 7)], ["Oelde", 4, at(9, 25), at(9, 26)], ["Bielefeld", 9, at(9, 51), null]]];
/** A trip as delaysOf gives it. */
const late = (...calls) => { const all = calls.map(([seq, come, go, skipped = false]) => ({ seq, skipped, ...(come !== null && { come }), ...(go !== null && { go }) })); return { gone: false, calls: all, known: all.filter((c) => "come" in c || "go" in c) }; };
const said = (trip, { trips = [TRAIN], now = NOW, stand = now } = {}) => ({ stand, ...linesOf([[DAY, trips]], new Map(trip ? [[`t1/${DAY}`, trip]] : []), stand, now) });
function folder(t) {
  const path = mkdtempSync(join(tmpdir(), "verspaetung-")), db = open(path);
  t.after(() => { db.close(); rmSync(path, { recursive: true }); });
  return { path, db, calls: () => db.prepare("SELECT ort, spaet_an, spaet_ab, genau, entfaellt FROM halt ORDER BY plan, nr").all().map((r) => Object.values(r)) };
}

test("a call has its plan and what was said, and nothing that isn't known looks like on time", () => {
  const { lines, fahrten, gemeldet } = said(late([0, null, 60], [4, 120, 180]));
  assert.deepEqual([fahrten, gemeldet], [1, 1]);
  assert.deepEqual(lines.map((l) => [l.ort, (l.plan - START) / 1000, l.plan_an, l.spaet_an, l.spaet_ab, l.genau]), [
    ["Hamm", at(9, 7), null, null, 60, 1], ["Oelde", at(9, 26), START + at(9, 25) * 1000, 120, 180, 1], ["Bielefeld", at(9, 51), START + at(9, 51) * 1000, 180, null, 0]]);
  const none = said(null);
  assert.deepEqual([none.gemeldet, none.lines.map((l) => [l.spaet_an, l.spaet_ab, l.genau, l.gemeldet])], [0, Array(3).fill([null, null, null, null])]);
});

test("a later delay doesn't count for calls that the feed has forgotten", () => {
  assert.deepEqual(said(late([9, 600, null])).lines.map((l) => [l.spaet_ab, l.genau]), [[null, null], [null, null], [null, 1]]);
});

test("only calls around now count, also on both sides of midnight", () => {
  const trips = [["a", "70", "Ost", [["Oelde", 1, null, at(1)]]], ["b", "70", "West", [["Oelde", 1, null, at(10, 59)]]], ["c", "70", "Nord", [["Oelde", 1, null, at(11, 1)]]], ["d", "70", "Süd", [["Oelde", 1, null, at(24, 30)]]]];
  assert.deepEqual(said(null, { trips }).lines.map((l) => l.ziel), ["West"]);
  assert.deepEqual(said(null, { trips, now: START + 24.2 * HOUR }).lines.map((l) => l.ziel), ["Süd"]);
});

test("two parts of a train stay two, and a new timetable with other ids goes on with the same lines", (t) => {
  const { db, calls } = folder(t), twin = ["t2", ...TRAIN.slice(1)];
  write(db, said(null, { trips: [TRAIN, twin] }), NOW);
  assert.equal(calls().length, 6);
  write(db, { stand: NOW, ...linesOf([[DAY, [["new", ...TRAIN.slice(1)], twin]]], new Map([[`new/${DAY}`, late([0, null, 60])]]), NOW, NOW) }, NOW + 1);
  assert.equal(calls().length, 6); assert.deepEqual(calls()[0], ["Hamm", null, 60, 1, 0]);
});

test("the last word about a call stays, and neither silence nor a guess replaces it", (t) => {
  const { db, calls } = folder(t), oelde = () => calls()[1].slice(1);
  write(db, said(late([0, null, 60])), NOW); assert.deepEqual(oelde(), [60, 60, 0, 0], "carried on");
  write(db, said(late([4, 120, 180])), NOW + 1); assert.deepEqual(oelde(), [120, 180, 1, 0]);
  write(db, said(late([4, 240, 300])), NOW + 2); assert.deepEqual(oelde(), [240, 300, 1, 0]);
  for (const trip of [late([0, null, 30]), late([9, 30, null]), null]) { write(db, said(trip), NOW + 3); assert.deepEqual(oelde(), [240, 300, 1, 0]); }
});

test("a canceled trip and a call left out are marked, and come back when the feed says so", (t) => {
  const { db, calls } = folder(t), gone = () => calls().map((c) => c[4]);
  write(db, said({ ...late(), gone: true }), NOW); assert.deepEqual(gone(), [1, 1, 1]); assert.equal(calls()[1][3], null); write(db, said({ ...late(), gone: true }), NOW); assert.equal(calls()[1][3], null, "still unknown after the second time");
  write(db, said(late([0, null, 0], [4, null, null, true])), NOW + 1); assert.deepEqual(gone(), [0, 1, 0]);
});

/** The form of the feed: numbers of seven bits, and parts with their length before them. */
const num = (n) => { const out = []; do { out.push((n & 127) | (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n); return out; };
const part = (field, bytes) => [...num(field * 8 + 2), ...num(bytes.length), ...bytes], value = (field, n) => [...num(field * 8), ...num(n)], text = (field, s) => part(field, [...Buffer.from(s)]);
const FEED = new Uint8Array(part(2, [...text(1, "t1tu"), ...part(3, [...part(1, [...text(1, "t1"), ...text(3, DAY)]), ...part(2, [...value(1, 4), ...part(2, value(1, 120)), ...part(3, value(1, 180))])])]));
const web = ({ stand = NOW, plan = [TRAIN], fail = "" } = {}) => async (url) => {
  if (fail && url.includes(fail)) return new Response("", { status: 502 });
  return url.endsWith(".pb") ? new Response(FEED, { headers: { "Last-Modified": new Date(stand).toUTCString() } }) : Response.json(url.includes(DAY) ? plan : []);
};

test("it reads the real form of both files, and asks for a timetable once an hour", async () => {
  const plans = new Map(), asked = [], fetch = (url, more) => { asked.push(url); assert.equal(more.headers["User-Agent"], "live-map-history/1.0"); return web()(url); };
  const { lines, gemeldet } = await ask({ plans, now: NOW, fetch });
  assert.equal(gemeldet, 1); assert.deepEqual([lines[1].spaet_an, lines[1].spaet_ab], [120, 180]);
  await ask({ plans, now: NOW + 300_000, fetch }); assert.equal(asked.filter((url) => url.endsWith(`${DAY}.json`)).length, 1);
  // A timetable that is an hour old is better than none.
  const later = await ask({ plans, now: NOW + 2 * HOUR, fetch: web({ stand: NOW + 2 * HOUR, fail: "githubusercontent" }) });
  assert.equal(later.fahrten, 1);
});

test("a new timetable without yesterday doesn't stop it in the morning, but one without today does", async () => {
  const now = START + 9 * HOUR, only = (day) => async (url) => (url.endsWith(".pb") || url.includes(day) ? web({ stand: now })(url) : new Response("", { status: 404 }));
  assert.equal((await ask({ plans: new Map(), now, fetch: only(DAY) })).gemeldet, 1);
  await assert.rejects(ask({ plans: new Map(), now, fetch: only("20270103") }), /No timetable for 20270104/);
});

test("a failure is written down and costs nothing that is there already", async (t) => {
  t.mock.method(console, "error", () => {});
  const { db, calls } = folder(t), plans = new Map();
  assert.ok(await once(db, { plans, now: NOW, fetch: web() })); const before = calls();
  for (const [i, more] of [{ fail: "gtfs.de" }, { stand: NOW - HOUR }].entries()) assert.equal(await once(db, { plans, now: NOW + i + 1, fetch: web(more) }), null);
  assert.equal(await once(db, { plans: new Map(), now: NOW + 3, fetch: web({ fail: "githubusercontent" }) }), null);
  assert.deepEqual(calls(), before);
  assert.deepEqual(db.prepare("SELECT fehler FROM abruf ORDER BY zeit").all().map((r) => r.fehler?.slice(0, 20) ?? null), [null, "502 from realtime.gt", "The feed stands stil", `No timetable for ${DAY}`.slice(0, 20)]);
});

test("the copy of a day is a whole database, and only the newest seven stay", (t) => {
  const { db, path, calls } = folder(t);
  write(db, said(late([0, null, 60])), NOW);
  const file = copy(db, path, NOW); assert.equal(copy(db, path, NOW + 1), null, "once a day");
  const back = new DatabaseSync(file, { readOnly: true });
  assert.equal(back.prepare("SELECT count(*) n FROM halt").get().n, calls().length); assert.equal(back.prepare("PRAGMA integrity_check").get().integrity_check, "ok"); back.close();
  for (let i = 1; i < 9; i++) copy(db, path, NOW + i * 24 * HOUR);
  assert.deepEqual(readdirSync(join(path, "sicherung")), ["06", "07", "08", "09", "10", "11", "12"].map((d) => `verspaetung-202701${d}.db`));
});

test("the report names gaps and counts what is late", (t) => {
  const { db } = folder(t); assert.equal(report(db), "Noch keine Abfrage.");
  for (const m of [0, 5, 10, 60]) write(db, said(late([0, null, 400])), NOW + m * 60_000);
  const text = report(db, NOW + 61 * 60_000);
  assert.match(text, /4 Abfragen .* 0 ohne Antwort/); assert.match(text, /Lücken[^]*10:10 bis [^]*11:00/); assert.equal(text.match(/ bis /g).length, 1);
  assert.match(text, /20270104: 3 Halte, von 3 ist etwas bekannt, 3 mindestens 6 Minuten zu spät, 0 entfallen/);
  assert.match(report(db, NOW + 2 * HOUR), /11:00 bis [^]*12:00/, "and one that isn't over");
});
