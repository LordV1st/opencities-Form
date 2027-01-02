// Checks the way of the sun that the page "Sonnenstand" shows, and what it says about it. The times of its rise and set in Oelde are
// those of the usual formulas, right to a minute or two.
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { moonOver } from "./seite/gestirne.js";
import { dayOver, momentOf, sunAt, timeOf } from "./seite/licht.js";
import { onDay, wayOver, wordsOn } from "./seite/sonnenbahn.js";

const OELDE = [51.8262, 8.1437], NOW = Date.parse("2026-12-30T19:11:00+01:00");

test("a time on another day of the year is the one that the clocks in Oelde show then, in summer time too", () => {
  assert.equal(onDay([6, 21], 17 * 60, NOW), Date.parse("2026-06-21T17:00:00+02:00"));
  assert.equal(onDay([12, 21], 9 * 60, NOW), Date.parse("2026-12-21T09:00:00+01:00"));
  assert.equal(onDay([3, 21], 30, NOW), Date.parse("2026-03-21T00:30:00+01:00"));
});

test("the sun stands where an ephemeris says, in winter and in summer", () => {
  // From PyEphem, without the air that lifts it a little.
  for (const [when, up, toward] of [["2026-12-30T14:15Z", 6.791, 217.641], ["2026-03-21T06:45Z", 10.974, 103.835], ["2026-06-21T11:28Z", 61.61, 179.403], ["2026-06-21T19:30Z", 1.584, 307.487]]) {
    const sun = sunAt(OELDE, Date.parse(when));
    assert.ok(Math.abs(sun.up - up) < 0.05 && Math.abs(sun.toward - toward) < 0.05, `${when}: ${sun.up}, ${sun.toward}`);
  }
});

test("the way of a day goes from rise to set, between those of the longest and the shortest day", () => {
  const noon = onDay([9, 21], 720, NOW), { path, hours, year: [longest, shortest], winds } = wayOver(OELDE, noon, dayOver(OELDE, noon));
  assert.equal(path.length, longest.length); assert.equal(path.length, shortest.length);
  for (const end of [path[0], path.at(-1)]) assert.ok(Math.abs(end.up) < 1.1, `${end.up}`);
  const high = (way) => Math.max(...way.map((s) => s.up));
  assert.ok(high(shortest) < high(path) && high(path) < high(longest));
  // 90 degrees less how far north Oelde is, and the 23.4 degrees by which the earth leans.
  assert.ok(Math.abs(high(longest) - 61.6) < 0.3 && Math.abs(high(shortest) - 14.7) < 0.3, `${high(longest)} and ${high(shortest)}`);
  // Around the days when it is as long bright as dark, it rises in the east and sets in the west.
  assert.ok(Math.abs(path[0].toward - 90) < 3 && Math.abs(path.at(-1).toward - 270) < 3);
  assert.deepEqual(winds, ["N", "O", "S", "W"]);
  const names = hours.map((h) => h.name);
  assert.match(names[0], /^07:1\d$/); assert.match(names.at(-1), /^19:2\d$/);
  // Names close to the rise or the set would lie over them.
  assert.deepEqual(names.slice(1, -1).filter(Boolean), ["9", "12", "15", "18"]);
  assert.equal(hours.length, 2 + 12);
});

test("the page says where the sun stands and how long shadows are, also before its rise and after its set", () => {
  const words = (day, clock) => wordsOn(OELDE, onDay(day, clock * 60, NOW), dayOver(OELDE, onDay(day, 720, NOW))).replaceAll("\u00a0", " ");
  assert.equal(words([6, 21], 17), "Am 21. Juni um 17:00 Uhr steht die Sonne im Westen, 41 Grad hoch. Ein 8 m hohes Haus wirft einen 9 m langen Schatten.");
  assert.match(words([12, 21], 12), /^Am 21\. Dezember um 12:00 Uhr steht die Sonne im Süden, 1[45] Grad hoch\. Ein 8 m hohes Haus wirft einen 3\d m langen Schatten\.$/);
  assert.match(words([12, 21], 7), /^Am 21\. Dezember geht die Sonne um 08:3\d Uhr im Südosten auf\.$/);
  assert.match(words([12, 21], 17), /^Am 21\. Dezember geht die Sonne um 16:1\d Uhr im Südwesten unter\.$/);
  const { rise } = dayOver(OELDE, onDay([6, 21], 720, NOW));
  assert.match(words([6, 21], rise / 60), new RegExp(`um ${timeOf(rise)} Uhr steht die Sonne im Nordosten, knapp über dem Horizont\\. .* über 100 m`));
});

test("the map can show the day that people look at the sun on, with shadows as long as they are", async () => {
  mock.timers.enable({ apis: ["Date", "setTimeout"], now: NOW });
  globalThis.KARTE = { center: OELDE };
  const { daytime } = await import("./seite/tageszeit.js"), suns = [];
  daytime.mount({ time: (sun) => suns.push(sun) }, () => {});
  assert.equal(daytime.when, NOW);
  const when = onDay([6, 21], 1020, NOW);
  daytime.lend({ when, exact: true, taken: () => daytime.lend(null) });
  mock.timers.tick(200);
  assert.equal(daytime.when, when); assert.equal(daytime.minutes, 1020); assert.ok(!daytime.live);
  assert.deepEqual(suns.at(-1), { ...sunAt(OELDE, when), moon: moonOver(OELDE, when), exact: true });
  // Whoever chooses another time gets today back, and the usual shadows.
  daytime.choose(720); mock.timers.tick(200);
  assert.equal(daytime.when, momentOf(720, NOW)); assert.ok(!("exact" in suns.at(-1)));
  mock.timers.reset();
});
