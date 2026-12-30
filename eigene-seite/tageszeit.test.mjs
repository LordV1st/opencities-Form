// Checks what the slider for the time of day, the button for the light and the themes do to each other.
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { moonOver } from "./seite/gestirne.js";
import { sunAt } from "./seite/licht.js";

const OELDE = [51.8262, 8.1437], MINUTE = 60_000;
globalThis.KARTE = { center: OELDE };
/** What the map is told: where the sun stands, and the moon, which lights the night. */
const lightAt = (when) => ({ ...sunAt(OELDE, when), moon: moonOver(OELDE, when) });
let copies = 0;
/** The time on a map of its own that opens at this moment, and every sun that the map was told. */
async function opened(at) {
  mock.timers.reset();
  mock.timers.enable({ apis: ["Date", "setTimeout"], now: Date.parse(at) });
  const { daytime } = await import(`./seite/tageszeit.js?${copies++}`), suns = [], heard = [], first = daytime.sun;
  daytime.mount({ time: (sun) => suns.push(sun) }, () => heard.push(daytime.word));
  return { daytime, first, suns, heard, later: (minutes) => { mock.timers.tick(minutes * MINUTE); daytime.tick(); } };
}

test("the map opens with the sun of now and follows the clock until someone chooses a time", async () => {
  const { daytime, first, suns, heard, later } = await opened("2026-12-28T12:15:40+01:00");
  assert.deepEqual(first, lightAt(Date.now()));
  assert.ok(daytime.live); assert.equal(daytime.minutes, 735); assert.equal(daytime.word, "Tag"); assert.equal(heard.length, 1);
  later(1);
  assert.equal(suns.length, 1); assert.equal(heard.length, 2); assert.equal(daytime.minutes, 736);
  later(59);
  daytime.choose(22 * 60);
  mock.timers.tick(200);
  assert.ok(!daytime.live); assert.equal(daytime.word, "Nacht");
  later(300);
  assert.equal(suns.length, 3); assert.equal(daytime.minutes, 22 * 60);
  daytime.choose(null);
  assert.ok(daytime.live); assert.equal(daytime.minutes, 18 * 60 + 15);
  assert.deepEqual(suns.at(-1), lightAt(Date.now())); assert.equal(daytime.when, Date.now());
});

test("someone who pulls the slider gets a new sun a few times a second, and the last one in the end", async () => {
  const { daytime, suns, heard } = await opened("2026-12-28T12:15:00+01:00");
  for (let minutes = 750; minutes <= 1350; minutes += 15) { daytime.choose(minutes); mock.timers.tick(20); }
  assert.equal(heard.length, 42);
  assert.ok(suns.length > 4 && suns.length < 8, `${suns.length} suns in 0.8 seconds`);
  mock.timers.tick(200);
  assert.deepEqual(suns.at(-1), daytime.sun);
  const many = suns.length;
  mock.timers.tick(2000);
  assert.equal(suns.length, many);
});

test("the button for the light goes through day, evening and night, from any time", async () => {
  const { daytime } = await opened("2026-06-21T14:00:00+02:00");
  const seen = Array.from({ length: 4 }, () => { const { next } = daytime; daytime.turn(); assert.equal(daytime.word, next); return next; });
  assert.deepEqual(seen, ["Abend", "Nacht", "Tag", "Abend"]);
  daytime.choose(5 * 60 + 15);
  assert.equal(daytime.word, "Morgen"); assert.equal(daytime.next, "Tag");
});

test("a theme brings the day along, but not when someone chose the time", async () => {
  const dark = await opened("2026-12-28T19:00:00+01:00");
  dark.daytime.brighten();
  assert.equal(dark.daytime.word, "Tag"); assert.ok(!dark.daytime.live);
  dark.daytime.choose(22 * 60); dark.daytime.brighten();
  assert.equal(dark.daytime.word, "Nacht");
  const noon = await opened("2026-12-28T12:15:00+01:00");
  noon.daytime.brighten();
  assert.ok(noon.daytime.live);
});

test("while the map stands still, so does its clock", async () => {
  const { daytime, suns } = await opened("2026-12-28T07:00:00+01:00");
  // Nobody tells it about the clock for hours. The map is dark, so a theme still brings the day along.
  mock.timers.tick(165 * MINUTE);
  assert.equal(daytime.word, "Nacht"); assert.equal(daytime.minutes, 7 * 60);
  daytime.brighten();
  assert.equal(daytime.word, "Tag"); assert.equal(suns.length, 1);
  daytime.choose(null);
  assert.equal(daytime.minutes, 9 * 60 + 45);
});

test("a theme shows the light of another day, and the time comes back when someone chooses one", async () => {
  const { daytime, suns, heard, later } = await opened("2026-12-28T12:15:00+01:00"), day = { when: Date.parse("2015-08-10T19:50:00+02:00"), taken: () => daytime.lend(null) };
  daytime.lend(day);
  assert.deepEqual([daytime.live, daytime.minutes, daytime.word], [false, 19 * 60 + 50, "Tag"]);
  const many = suns.length;
  later(1);
  assert.equal(suns.length, many);
  daytime.choose(22 * 60);
  assert.deepEqual([daytime.minutes, daytime.word, heard.at(-1)], [22 * 60, "Nacht", "Nacht"]);
  daytime.lend(day); daytime.lend(null);
  assert.equal(daytime.minutes, 22 * 60);
});

test("a theme that comes while another day shows brings the day along for later, and only if the map lies in the dark", async () => {
  for (const [now, lent, after] of [["2026-12-28T22:00:00+01:00", "2026-06-21T17:00:00+02:00", "Tag"], ["2026-12-28T12:15:00+01:00", "2026-06-21T23:00:00+02:00", null]]) {
    const { daytime } = await opened(now);
    daytime.lend({ when: Date.parse(lent), taken() {} }); daytime.brighten(); daytime.lend(null);
    assert.deepEqual([daytime.live, daytime.word], [!after, "Tag"]);
  }
});
