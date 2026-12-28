// node --test eigene-seite/blick.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { above, around, closest, nearer, whole } from "./seite/blick.js";
import { dayOver, minutesAt, momentOf, STEP, sunAt, timeOf, wordOf } from "./seite/licht.js";
import { streetsOf } from "./seite/strasse.js";
import { hourOf } from "../packages/opencities/src/engine/light.ts";

const OELDE = [51.8252, 8.1445], METERS = 111320, WIDE = METERS * Math.cos((OELDE[0] * Math.PI) / 180);
const spot = (east, north) => [OELDE[0] + north / METERS, OELDE[1] + east / WIDE], from = (at) => Math.hypot((at[0] - OELDE[0]) * METERS, (at[1] - OELDE[1]) * WIDE);

test("a view from the side rises over the same spot, and one from above stays", () => {
  const goal = { at: OELDE, distance: 270, rise: 0.2, angle: -Math.PI / 2 };
  assert.deepEqual(above(goal, 1500), { at: OELDE, facing: 90, distance: 1500, rise: 0.95, lift: 5 });
  assert.equal(above({ ...goal, distance: 4000 }, 1500).distance, 4000);
  assert.equal(above({ ...goal, distance: 420, rise: 1.2 }, 1500), null);
  assert.deepEqual(above({ ...goal, rise: 1.2 }, 1500), { at: OELDE, facing: 90, distance: 1500, rise: 1.2, lift: 5 });
  assert.equal(above({ ...goal, distance: 29_000, rise: 1.2 }, 1500).distance, 4500);
});

test("the nearest spots belong together, without the one that lies far out", () => {
  const near = [spot(200, 0), spot(0, 300), spot(-400, 0), spot(0, -700)], out = spot(9000, 0);
  assert.deepEqual(closest([out, ...near], from), near);
  assert.deepEqual(closest([out, ...near], from, 2), near.slice(0, 2));
  // Out in the fields the nearest ones are far away too.
  assert.deepEqual(closest([out], from), [out]);
  assert.deepEqual(closest([], from), []);
});

test("all the spots fit into the part of the map that nothing covers", () => {
  const spots = [spot(-900, 0), spot(900, 0), spot(0, 700), spot(0, -700)], tall = { wide: 0.55, up: 54, free: 0.45 }, view = around(spots, tall);
  assert.ok(from(view.at) < 1);
  const half = view.distance * Math.tan((tall.up * Math.PI) / 360);
  assert.ok(half * tall.wide > 900 && half * tall.free > 700 * Math.sin(view.rise));
  assert.ok(around(spots, { wide: 1.6, up: 38, free: 0.8 }).distance < view.distance);
  assert.equal(around([OELDE], tall, 700).distance, 700);
});

const HOUR = 3_600_000, NEW_YEAR = Date.UTC(2026, 11, 28, 7, 30), SUMMER = Date.UTC(2026, 5, 21, 7, 30);
const near = (a, b, far, what) => assert.ok(Math.abs(a - b) <= far, `${what}: ${a} instead of ${b}`);

test("the sun over Oelde stands where the almanac has it", () => {
  // Solar noon at the solstices: 90° minus the latitude, plus and minus 23.4°, and always in the south.
  const summer = sunAt(OELDE, Date.UTC(2026, 5, 21, 11, 29)), winter = sunAt(OELDE, Date.UTC(2026, 11, 21, 11, 26));
  near(summer.up, 61.6, 0.5, "the height in summer"); near(winter.up, 14.7, 0.5, "the height in winter");
  near(summer.toward, 180, 1, "the direction in summer"); near(winter.toward, 180, 0.5, "the direction in winter");
  // On the longest day it rises in the northeast, on the shortest one in the southeast.
  near(sunAt(OELDE, Date.UTC(2026, 5, 21, 3, 7)).toward, 48, 2, "sunrise in summer"); near(sunAt(OELDE, Date.UTC(2026, 11, 28, 7, 37)).toward, 129, 2, "sunrise in winter");
  for (const [word, ...when] of [["Tag", 11, 28, 11], ["Abend", 11, 28, 15, 25], ["Nacht", 11, 28, 0], ["Morgen", 11, 28, 7, 40], ["Tag", 5, 21, 18]]) assert.equal(wordOf(sunAt(OELDE, Date.UTC(2026, ...when))), word);
});

test("something large fits into the free part of the map, from side to side and from top to bottom", () => {
  const church = { at: [51.8018, 8.2141], across: 32, tall: 29 }, computer = { wide: 1.4, up: 50, free: 0.8 }, phone = { wide: 0.5, up: 50, free: 0.5 }, sees = (d) => d * 2 * Math.tan((25 * Math.PI) / 180);
  for (const room of [computer, phone]) {
    const { distance: d, rise, lift } = whole(church, room);
    assert.ok(sees(d) * room.wide >= 32, "from side to side"); assert.ok(sees(d) * room.free >= 32 * Math.sin(rise) + 29 * Math.cos(rise), "from top to bottom"); assert.equal(lift, 14.5);
  }
  assert.ok(whole(church, computer).distance < whole(church, phone).distance);
  assert.ok(whole(church, computer).distance < 70, "closer than the search leads");
  assert.equal(whole({ ...church, across: 3, tall: 3 }, computer).distance, 18, "but not into a chapel");
});

test("the button on a card never leads farther away, and always a good step closer", () => {
  const to = (now) => Math.round(nearer({ distance: 80 }, now).distance);
  assert.equal(to(300), 80); assert.equal(to(101), 80);
  // Whoever sees all of it already comes closer, down to half of that.
  assert.equal(to(90), 63); assert.equal(to(60), 42); assert.equal(to(50), 40); assert.equal(to(40), 40); assert.equal(to(12), 12);
});

test("the slider goes by the clocks of Oelde", () => {
  assert.equal(minutesAt(NEW_YEAR), 8 * 60 + 30); assert.equal(minutesAt(SUMMER), 9 * 60 + 30); assert.equal(minutesAt(Date.UTC(2026, 11, 27, 23, 5)), 5);
  assert.equal(momentOf(minutesAt(NEW_YEAR), NEW_YEAR), NEW_YEAR); assert.equal(momentOf(0, NEW_YEAR), NEW_YEAR - 8.5 * HOUR); assert.equal(momentOf(18 * 60, SUMMER), SUMMER + 8.5 * HOUR);
  assert.equal(timeOf(485), "08:05"); assert.equal(timeOf(0), "00:00");
});

test("each day has its own sunrise and sunset, and the button finds a time for every light", () => {
  // What sunrise-sunset.org says for the middle of the town.
  for (const [now, rise, set] of [[NEW_YEAR, 8 * 60 + 34, 16 * 60 + 23], [SUMMER, 5 * 60 + 8, 21 * 60 + 50]]) {
    const day = dayOver(OELDE, now);
    near(day.rise, rise, 2, "sunrise"); near(day.set, set, 2, "sunset");
    for (const word of ["Tag", "Abend", "Nacht"]) { assert.equal(day[word] % STEP, 0); assert.equal(wordOf(sunAt(OELDE, momentOf(day[word], now))), word); }
    // The map has the same idea of day and night.
    assert.equal(hourOf(sunAt(OELDE, momentOf(day.Nacht, now))).night, 1); assert.equal(hourOf(sunAt(OELDE, momentOf(day.Tag, now))).night, 0);
  }
});

test("someone on foot is on the nearest street that has a name", () => {
  // The map's own lines: in half meters, the width first, and bridges with a height for each point.
  const facts = { roads: [[10, 0, 0, 400, 0], [4, 200, -40, 200, -160], [5, 0, 20, 400, 20]], decks: [[8, 0, 300, 9, 400, 300, 9]], road: (i) => [{ name: "Lange Straße" }, { name: "Gasse" }, {}][i], deck: () => ({ name: "Brücke" }) };
  const streetAt = streetsOf(facts);
  assert.equal(streetAt({ x: 50, z: -8 }), "Lange Straße");
  assert.equal(streetAt({ x: 104, z: 60 }), "Gasse");
  assert.equal(streetAt({ x: 90, z: -148 }), "Brücke");
  assert.equal(streetAt({ x: 50, z: -60 }), "");
});
