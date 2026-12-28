// node --test eigene-seite/tv.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { poseOf, wayTo } from "./seite/blick.js";
import { STEP } from "./seite/licht.js";
import { DAY, flightOf, lightOf, PROGRAM, pullsOf, viewsOf } from "./seite/programm.js";
import { stepsOf } from "./seite/themen/zeit.js";

globalThis.AUSBLICK = true;
const { THEMES } = await import("./seite/themen.js");
const place = new URL("../places/de/oelde/", import.meta.url), html = readFileSync(new URL("./seite/index.html", import.meta.url), "utf8");
const near = (a, b, far, what) => assert.ok(Math.abs(a - b) <= far, `${what}: ${a} instead of ${b}`);

test("every stop has words, a view for both ways to hold a screen, and time to read", () => {
  for (const stop of PROGRAM) {
    const theme = THEMES.find((t) => t.id === stop.theme);
    assert.ok(stop.name && (stop.line || theme), stop.name);
    if (stop.theme) assert.ok(theme, `${stop.name}: no theme ${stop.theme}`);
    // The words of a theme may come with its data, so they aren't here yet.
    if (stop.line) assert.ok(stop.line.length / 15 < stop.long, `${stop.name}: too short to read`);
    for (const view of [stop.view, stop.tall]) {
      assert.ok(view.length >= 5 && view.every(Number.isFinite), stop.name);
      const [lat, lon, , distance, rise] = view;
      near(lat, 51.825, 0.09, stop.name); near(lon, 8.15, 0.1, stop.name);
      assert.ok(distance >= 40 && rise > 0.07 && rise < 1.45, stop.name);
    }
  }
  assert.equal(new Set(PROGRAM.map((s) => s.name)).size, PROGRAM.length);
});

test("the years of the time travel are those that the map has, and end with today", () => {
  const { years } = JSON.parse(readFileSync(new URL("past-years.json", place))), steps = stepsOf(years.map((y) => String(y.id ?? y.year))), { pull } = PROGRAM.find((s) => s.theme === "zeit"), pulls = pullsOf(pull, steps);
  assert.equal(pulls.length, pull.length);
  assert.deepEqual(pulls, pulls.toSorted((a, b) => a - b));
  assert.equal(steps[pulls.at(-1)].id, null);
});

test("the days of the calendar go through the year at an even pace", () => {
  const { pull } = PROGRAM.find((s) => s.theme === "natur"), pulls = pullsOf(pull);
  assert.equal(pulls[0], pull.from);
  assert.ok(pulls.at(-1) <= pull.to && pulls.at(-1) > pull.to - pull.by && pull.to <= 365);
  assert.ok(pulls.every((day, i) => !i || day - pulls[i - 1] === pull.by));
});

test("the view turns around the middle of a stop and comes closer", () => {
  const stop = { view: [51.8, 8.1, 100, 200, 0.4, 7], tall: [51.81, 8.1, 90, 300, 0.5], sweep: 40, closer: 0.8 }, [first, then] = viewsOf(stop, false);
  assert.deepEqual(first, { at: [51.8, 8.1], facing: 80, distance: 200, rise: 0.4, lift: 7 });
  assert.deepEqual(then, { at: [51.8, 8.1], facing: 120, distance: 160, rise: 0.4, lift: 7 });
  assert.equal(viewsOf(stop, true)[0].distance, 300);
});

test("a way sets out and arrives softly, turns the short way round and rises when it is long", () => {
  const from = poseOf([51.82, 8.14, 350, 100, 0.4, 8]), to = poseOf([51.85, 8.14, 20, 150, 0.3, 6]), { far, at } = wayTo(from, to);
  near(far, 3340, 5, "far");
  for (const [what, value] of Object.entries(from)) near(...(what === "at" ? [at(0).at[0], value[0]] : [at(0)[what], value]), 1e-9, `${what} at first`);
  const end = at(1);
  near(end.facing, 380, 1e-9, "facing"); near(end.distance, 150, 1e-6, "distance"); near(end.rise, 0.3, 1e-9, "rise"); near(end.at[0], 51.85, 1e-9, "at");
  assert.ok(at(0.5).distance > 1200, "nobody sees where it goes");
  // Next door, it stays low.
  assert.ok(wayTo(from, { ...from, at: [51.8203, 8.14] }).at(0.5).distance < 101);
  assert.ok(at(0.01).at[0] - 51.82 < 0.03 * 0.001);
  // Something that drives is followed, and when it turns on, the view doesn't whip round to the other side.
  const ahead = { ...from, facing: 0 }, bus = { ...from, facing: 179 }, after = wayTo(ahead, () => bus);
  near(after.at(0.5).facing, 89.5, 1e-9, "half of the turn");
  bus.facing = 181;
  near(after.at(0.5).facing, 90.5, 1e-9, "half of the longer turn");
  near(after.at(1).facing, 181, 1e-9, "the whole turn");
});

test("a flight takes longer the farther it goes, but never long", () => {
  assert.ok(flightOf(0) >= 3000 && flightOf(1000) > flightOf(0) && flightOf(1e6) <= 9000);
});

test("the light goes through one day from the first stop to the last", () => {
  const lights = PROGRAM.flatMap((stop) => [lightOf(stop, 0), lightOf(stop, 1)]);
  assert.equal(lights[0], Math.round((DAY.from * 60) / STEP) * STEP);
  assert.deepEqual(lights, lights.toSorted((a, b) => a - b));
  assert.ok(lights.every((m) => m % STEP === 0));
  // The lamps go on while people watch the last stop.
  assert.ok(lights.at(-1) > lights.at(-2) + 120);
});

test("the page has the icons and the words of the TV mode", () => {
  for (const id of ["i-tv", "i-full", "i-back", "i-next", "i-play", "i-pause", "i-close"]) assert.ok(html.includes(`<symbol id="${id}"`), id);
  assert.ok(html.includes("#tv"));
});
