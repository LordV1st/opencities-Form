// node --test eigene-seite/sterne.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { trackOf } from "./live/iss.js";
import { arrowOf, heavenAt, passesOver, phaseOf, spotOf, stationAt, wayOver } from "./seite/gestirne.js";
import { dayOver, momentOf, sunAt } from "./seite/licht.js";
import { skyOf } from "./seite/sternkunde.js";

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8")), chart = read("./sterne.json"), track = read("./iss-probe.json");
const OELDE = [51.8256, 8.1443], NIGHT = Date.parse("2026-12-30T22:27:00Z"), MORNING = Date.parse("2026-12-31T09:00:00Z"), sky = skyOf(chart, OELDE);
/** A day as astronomers count it. */
const day = (julian) => (julian - 2440587.5) * 86_400_000;
/** How many degrees an arrow is beside a spot, given by its direction and its height. */
const beside = (at, [toward, up]) => { const [n, e, u] = arrowOf(toward, up); return (Math.acos(Math.min(1, at[0] * e + at[1] * n + at[2] * u)) * 180) / Math.PI; };

// What the service Horizons of NASA's Jet Propulsion Laboratory says for this spot, without the air that bends the light: the direction and the height.
const KNOWN = {
  2461405.27083333: { sun: [266.407, -27.118], moon: [25.043, -43.397], lit: 49.97, venus: [321.077, -47.845], mars: [43.889, -17.442], jupiter: [54.452, -8.841], saturn: [200.651, 37.39], merkur: [265.96, -29.067] },
  2461405.75: { sun: [110.22, -13.583], moon: [186.282, 27.389], lit: 45.14, venus: [146.258, 16.976], mars: [227.828, 40.114], jupiter: [243.877, 35.461], saturn: [11.521, -36.569], merkur: [111.931, -14.453] },
  2461406.25: { sun: [260.712, -22.389], moon: [0.343, -51.267], lit: 40.11, venus: [311.499, -44.847], mars: [37.596, -20.142], jupiter: [48.888, -11.963], saturn: [192.454, 38.565], merkur: [259.806, -23.976] },
  2461500.5: { sun: [8.703, -31.924], moon: [37.33, -33.941], lit: 4.35, venus: [48.96, -36.593], mars: [254.21, 33.917], jupiter: [257.686, 30.656], saturn: [5.24, -33.312], merkur: [34.039, -38.216] },
  2461700.9: { sun: [154.145, 23.815], moon: [266.018, 31.191], lit: 54.25, venus: [138.697, 11.855], mars: [126.691, -0.183], jupiter: [197.514, 42.42], saturn: [336.53, -28.837], merkur: [159.753, 26.955] },
};
test("the sun, the moon and the planets stand where NASA says", () => {
  for (const [julian, { sun, moon, lit, ...planets }] of Object.entries(KNOWN)) {
    const is = heavenAt(OELDE, day(julian));
    for (const [name, at, should] of [["sun", is.sun, sun], ["moon", is.moon.at, moon], ...is.planets.map((p) => [p.id, p.at, planets[p.id]])]) assert.ok(beside(at, should) < 0.15, `${name} is ${beside(at, should).toFixed(2)} degrees off on day ${julian}`);
    assert.ok(Math.abs(is.moon.lit * 100 - lit) < 0.5, `${is.moon.lit} of the moon shines on day ${julian}`);
  }
});

test("the space station flies where NASA says", () => {
  for (const [julian, should] of [[2461405.5, [233.885, 8.455]], [2461405.27083333, null]]) {
    const is = stationAt(track, OELDE, day(julian));
    if (should) assert.ok(beside(is.at, should) < 0.15, `${beside(is.at, should).toFixed(2)} degrees off`); else assert.equal(is, null, "before the first spot nobody knows");
  }
  assert.equal(stationAt(null, OELDE, NIGHT), null);
});

test("the station comes over some times a day, from the west to the east", () => {
  const all = passesOver(track, OELDE, NIGHT);
  assert.ok(all.length >= 2 && all.every((p) => p.from <= p.top.when && p.top.when <= p.to && p.top.up >= 10 && !p.seen), "in these nights it flies through the shadow of the earth");
  const [, next] = all;
  assert.equal(new Date(next.top.when).toISOString().slice(0, 13), "2026-12-31T00"); assert.equal(Math.round(next.top.up), 48);
  const way = wayOver(track, OELDE, next.top.when);
  assert.ok(way.length > 40 && way.every((at) => at[2] > 0) && way[0][2] < 0.02 && way.at(-1)[2] < 0.02, "from horizon to horizon");
  assert.equal(wayOver(track, OELDE, next.to + 20 * 60_000), null);
  assert.deepEqual(passesOver(null, OELDE, NIGHT), []);
});

test("only the part of NASA's file that the page needs goes on", () => {
  const line = ([s, ...n]) => `${new Date(track.from + s * 1000).toISOString().slice(0, 23)} ${n.map((v, i) => (v / (i < 3 ? 10 : 10_000)).toFixed(6)).join(" ")}`;
  const old = Array.from({ length: 40 }, (_, i) => line([-240 * (400 - i), 1, 2, 3, 4, 5, 6])), file = ["REF_FRAME = EME2000", "TIME_SYSTEM = UTC", "COMMENT made up", ...old, ...track.spots.map(line), ""].join("\n");
  const got = trackOf(file, track.from + 20 * 60_000);
  assert.deepEqual(got.spots.at(-1).slice(1), track.spots.at(-1).slice(1)); assert.ok(got.from >= track.from && got.from < track.from + 60 * 60_000);
  // After a push of the engines the same moment is there twice, and the later one counts.
  const twice = file.replace(`\n${line(track.spots[20])}`, (l) => `${l}\n${line([track.spots[20][0], 7, 7, 7, 7, 7, 7])}`), at = trackOf(twice, track.from + 20 * 60_000);
  assert.equal(at.spots.length, got.spots.length); assert.ok(at.spots.some((s) => s[1] === 7));
  assert.throws(() => trackOf(file.replace("EME2000", "TOD"), track.from)); assert.throws(() => trackOf(file, track.from + 90 * 86_400_000));
});

test("each part of a month has its word", () => {
  assert.deepEqual([0, 356, 45, 90, 135, 180, 225, 270, 315, -90].map(phaseOf), ["Neumond", "Neumond", "Zunehmende Sichel", "Zunehmender Halbmond", "Zunehmender Mond", "Vollmond", "Abnehmender Mond", "Abnehmender Halbmond", "Abnehmende Sichel", "Abnehmender Halbmond"]);
});

test("the list of stars is whole, and the best known ones stand where people know them", () => {
  assert.ok(chart.stars.length > 1500 && chart.stars.every((s) => s.length === 4 && s.every(Number.isFinite)));
  for (const [name, figure, star] of chart.named) assert.ok(chart.stars[star] && chart.figures.some((f) => f.id === figure && f.name), name);
  // A nova that flares up once in 80 years stands beside the Northern Crown, and Mira fades for months.
  for (const [ra, dec] of [[23988, 2592], [3484, -298]]) assert.ok(!chart.stars.some((s) => Math.abs(s[0] - ra) < 10 && Math.abs(s[1] - dec) < 10));
  const is = sky.at(NIGHT), at = (id) => spotOf(sky.things(is).find((t) => t.id === id).to);
  const pole = at("Polarstern"), orion = at("Ori");
  assert.ok(Math.abs(pole.up - OELDE[0]) < 1 && (pole.toward < 1.5 || pole.toward > 358.5), "the pole star stands in the north");
  assert.ok(orion.up > 35 && orion.up < 50 && Math.abs(orion.toward - 180) < 20, "Orion stands in the south");
  assert.ok(sky.things(is).every((t) => spotOf(t.to).up > 0));
});

test("the buttons say what shows now, and when the rest does", () => {
  const finds = sky.finds(NIGHT, track), one = (id, all = finds) => all.find((f) => f.id === id);
  assert.deepEqual(finds.slice(0, 3).map((f) => f.id), ["sonne", "mond", "iss"]);
  assert.ok(!one("mond").now && one("iss").now && one("jupiter").now && !one("venus").now && one("venus").when > NIGHT);
  assert.ok(!one("iss", sky.finds(NIGHT)), "without its way there is no button for the station");
  // What stopped showing a moment ago isn't offered for that time.
  for (let when = Date.parse("2027-01-20T06:00:00Z"); when < Date.parse("2027-01-20T07:30:00Z"); when += 60_000) for (const f of sky.finds(when)) assert.ok(f.when >= when, `${f.name} for ${new Date(f.when).toISOString()} at ${new Date(when).toISOString()}`);
  // By day only the sun and the moon show, and stars have to wait for the evening.
  const day = sky.finds(MORNING, track);
  assert.ok(one("mond", day).now && day.filter((f) => f.now).every((f) => ["sonne", "mond", "iss"].includes(f.id)));
  assert.deepEqual(sky.things(sky.at(MORNING)).map((t) => t.id), ["sonne", "mond"]);
});

test("the sun can be found from its rise to its setting", () => {
  const noon = Date.parse("2027-01-02T11:33:00Z"), is = sky.at(noon), { to } = sky.things(is).find((t) => t.id === "sonne"), real = sunAt(OELDE, noon), at = spotOf(to);
  assert.ok(Math.abs(at.up - real.up) < 0.5 && Math.abs(at.toward - real.toward) < 0.5, "it stands where the light of the map comes from");
  assert.deepEqual(sky.tell("sonne", is), ["Sonne", ["15 Grad hoch im Süden", "Nie ohne Schutz in die echte Sonne schauen"], "Nie ohne Schutz in die echte Sonne schauen"]);
  assert.ok(sky.finds(noon)[0].id === "sonne" && sky.finds(noon)[0].now);
  // It rises and sets when the slider for the time of day says so.
  const { rise, set } = dayOver(OELDE, noon), up = (minutes) => sky.things(sky.at(momentOf(minutes, noon))).some((t) => t.id === "sonne");
  assert.ok(!up(rise - 3) && up(rise + 3) && up(set - 3) && !up(set + 3));
  const night = momentOf(rise - 120, noon), next = sky.later("sonne", night), said = next.title.match(/^Die Sonne geht um (\d\d):(\d\d) Uhr auf$/);
  assert.ok(said && Math.abs(said[1] * 60 + Number(said[2]) - rise) <= 3, next.title); assert.match(next.text, /^Im Südosten\. Ab \d\d:\d\d Uhr steht sie hoch genug über den Häusern\.$/);
  // Its button names the rise too, because from then on it says that the sun is there.
  assert.ok(Math.abs(sky.finds(night)[0].when - momentOf(rise, noon)) <= 180_000);
  assert.ok(spotOf(sky.at(next.when).sun).up >= 6 && !sky.finds(night)[0].now);
  // On every evening of a year there is a next time.
  for (let day = 0; day < 365; day += 7) assert.ok(sky.later("sonne", Date.parse("2027-01-01T22:30:00Z") + day * 86_400_000).when);
});

test("the words fit what is there", () => {
  const is = sky.at(NIGHT, track);
  assert.deepEqual(sky.tell("Ori", is)[1][0], "Sternbild"); assert.match(sky.tell("jupiter", is)[1][0], /^Planet, 69\d Millionen km entfernt$/);
  assert.equal(sky.tell("wagen", is)[1][0], "Sieben Sterne im Sternbild Großer Bär"); assert.match(sky.tell("iss", is)[1].join(), /über der Erde,Im Erdschatten/);
  const moon = sky.later("mond", NIGHT);
  assert.deepEqual([moon.title, moon.text], ["Der Mond zeigt sich ab 02:50 Uhr", "Er geht um 01:17 Uhr im Osten auf, als abnehmender Halbmond."]);
  const pass = sky.later("iss", NIGHT + 50 * 60_000, track), next = pass.pass;
  assert.match(pass.title, /^ISS über Oelde um 01:00 Uhr$/); assert.match(pass.text, /^Von Südwesten nach Osten, bis 48 Grad hoch\. Im Erdschatten/); assert.ok(pass.pass.to > pass.when);
  // For another day nobody knows where the station is, so there is no button and no claim about it.
  const summer = Date.parse("2026-06-21T13:00:00Z");
  assert.ok(!sky.finds(summer, track).some((f) => f.id === "iss")); assert.equal(sky.later("iss", summer, track).title, "Die Bahn der ISS ist nicht bekannt");
  assert.match(sky.later("venus", NIGHT).title, /^Venus: ab 06:10 Uhr$/);
  // Around new moon there is nothing to see, but people still ask for it.
  const thin = Date.parse("2027-01-07T20:00:00Z"), none = sky.finds(thin).find((f) => f.id === "mond");
  assert.ok(none && !none.when && !none.now); assert.equal(sky.later("mond", thin).title, "Heute ist Neumond"); assert.equal(sky.later("mond", Date.parse("2027-02-04T14:00:00Z")).title, "Der Mond ist heute nicht zu sehen");
  assert.equal(sky.later("mond", Date.parse("2027-05-07T10:00:00Z")).text, "Zunehmende Sichel.", "no rise that comes later than the moon itself"); assert.deepEqual(sky.things(sky.at(Date.parse("2027-01-08T10:00:00Z"))).map((t) => t.id), ["sonne"]);
  // In the evening the same pass is called visible in the plan and in the sky, also before the first stars.
  const shift = Date.parse("2027-03-07T17:57:00Z") - next.top.when, dusk = { ...track, from: track.from + shift };
  for (let when = NIGHT + shift; when < NIGHT + shift + 7_200_000; when += 60_000) { const is = sky.at(when, dusk); if (is.station?.lit) assert.equal(/blinkt/.test(sky.tell("iss", is)[1][1]), !is.station.day); }
  // In June they are up only while the sun is.
  for (const id of ["Ori", "Sirius"]) assert.match(sky.later(id, Date.parse("2026-06-15T20:00:00Z")).title, /heute nicht zu sehen$/);
});
