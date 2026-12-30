// node --test eigene-seite/wetter.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { measured, wetter } from "./live/wetter.js";
import { airOf, gusty, symbolOf, wordsOf } from "./seite/wetter.js";

const at = Date.parse("2026-12-27T17:00:00Z"), minutes = 60_000;
/** What Bright Sky answered on December 27, 2026, with changes. */
const reply = (change = {}) => ({
  weather: {
    source_id: 9274, timestamp: "2026-12-27T17:00:00+00:00", cloud_cover: 100, condition: "dry", precipitation_10: 0, precipitation_30: 0, precipitation_60: 0, relative_humidity: 82, visibility: 45829,
    wind_direction_10: 220, wind_direction_30: 215, wind_direction_60: 216, wind_speed_10: 14.8, wind_speed_30: 15.1, wind_speed_60: 15.5, wind_gust_speed_10: 22, wind_gust_speed_30: 23.4, wind_gust_speed_60: 25.2, temperature: 5.4,
    fallback_source_ids: { wind_speed_10: 9483, wind_speed_30: 9483, wind_direction_10: 9483, condition: 11742, cloud_cover: 11742, visibility: 11742 }, ...change,
  },
  sources: [{ id: 9274, dwd_station_id: "01246", station_name: "Ennigerloh-Ostenfeld", distance: 6026 }, { id: 9483, dwd_station_id: "13693", station_name: "Guetersloh/Ems", distance: 15993 }, { id: 11742, dwd_station_id: "05480", station_name: "Werl", distance: 32900 }],
});
const now = (change) => measured(reply(change), at + 8 * minutes);

test("a report becomes a few values with their time and stations", async () => {
  assert.deepEqual(now(), {
    at, temperature: 5.4, humidity: 82, clouds: 100, sight: 45829, fall: 0, kind: "dry", wind: 14.8, gusts: 22, direction: 220,
    from: { temperature: { name: "Ennigerloh-Ostenfelde", far: 6 }, fall: { name: "Ennigerloh-Ostenfelde", far: 6 }, wind: { name: "Gütersloh", far: 16 }, clouds: { name: "Werl", far: 33 } },
  });
  const asked = [];
  await wetter.load(async (url) => { asked.push(url); return reply(); }, at);
  assert.deepEqual(asked, ["https://api.brightsky.dev/current_weather?lat=51.8256&lon=8.1443"]);
});

test("an old report or one without a temperature counts as none", () => {
  assert.throws(() => measured(reply(), at + 76 * minutes), /no new report/);
  assert.throws(() => now({ temperature: null }), /no new report/); assert.throws(() => now({ timestamp: null }), /no new report/); assert.throws(() => measured({ weather: null, sources: [] }, at), /no new report/);
});

test("the words name the time of the measurement, in Oelde's time", () => {
  const w = wordsOf(now());
  assert.equal(w.short, "5 °C, Wind 15 km/h"); assert.equal(w.title, "Wetter um 18:00 Uhr");
  assert.deepEqual(w.rows, [["Temperatur", "5,4 °C"], ["Himmel", "bedeckt"], ["Niederschlag", "keiner"], ["Wind", "15 km/h aus Südwest, Böen 22"], ["Luftfeuchte", "82 %"]]);
  assert.equal(w.stations, "Gemessen in Ennigerloh-Ostenfelde (Temperatur, Niederschlag, 6 km), Gütersloh (Wind, 16 km) und Werl (Himmel, 33 km).");
  assert.equal(wordsOf(now({ temperature: -0.3 })).short, "0 °C, Wind 15 km/h"); assert.equal(wordsOf(now({ temperature: -3.6 })).short, "−4 °C, Wind 15 km/h");
  assert.match(wordsOf(now({ visibility: 430, condition: "fog" })).rows.join(), /Himmel,neblig.*Sicht,450 m/);
});

test("the map gets the weather in its own units", () => {
  assert.deepEqual(airOf(now({ wind_speed_10: 36, wind_gust_speed_10: 54 })), { clouds: 1, sight: 45829, wind: { from: 220, speed: 10, gusts: 15 } });
  assert.deepEqual(airOf(now({ precipitation_10: 0.5, condition: "rain", cloud_cover: 75 })), { clouds: 0.75, sight: 45829, rain: 3, snow: 0, white: false, wind: { from: 220, speed: 14.8 / 3.6, gusts: 22 / 3.6 } });
});

test("the gusts of a warning count when they are stronger, and without a station too", () => {
  const air = airOf(now({ wind_gust_speed_10: 54 }));
  assert.deepEqual(gusty(air, 90), { ...air, wind: { ...air.wind, gusts: 25 } }); assert.deepEqual(gusty(air, 36), air, "it blows harder already");
  assert.equal(gusty(air, 0), air); assert.equal(gusty(null, 0), null);
  assert.deepEqual(gusty(null, 72), { wind: { from: 225, speed: 10, gusts: 20 } }); assert.deepEqual(gusty({ clouds: 1 }, 72), { clouds: 1, wind: { from: 225, speed: 10, gusts: 20 } });
});

test("the gauge close by says whether it falls, and the word or the cold what it is", () => {
  const rows = (change) => Object.fromEntries(wordsOf(now(change)).rows).Niederschlag;
  assert.equal(rows({ condition: "rain" }), "keiner", "it rains in Werl, but not here"); assert.equal(symbolOf(now({ condition: "rain" })), "i-cloud");
  assert.equal(rows({ precipitation_10: 0.1 }), "leichter Regen"); assert.equal(rows({ precipitation_10: 2, condition: "thunderstorm" }), "starker Regen mit Gewitter");
  assert.equal(rows({ precipitation_10: 0.1, temperature: -2 }), "leichter Schnee"); assert.equal(airOf(now({ precipitation_10: 0.1, temperature: -2 })).white, true); assert.equal(symbolOf(now({ precipitation_10: 0.1, temperature: -2 })), "i-snow");
  assert.equal(airOf(now({ precipitation_10: 0.1, temperature: 1.5, condition: "snow" })).white, false, "too warm to settle");
  assert.equal(rows({ precipitation_10: null, precipitation_30: null, precipitation_60: null }), undefined); assert.equal(rows({ precipitation_10: null, precipitation_30: null, precipitation_60: null, condition: "rain" }), "leichter Regen");
});

test("what a station doesn't say is left out", () => {
  const few = now({ cloud_cover: null, wind_speed_10: null, wind_speed_30: null, wind_speed_60: null, relative_humidity: null, visibility: null, precipitation_10: null, precipitation_30: null, precipitation_60: null, condition: null });
  assert.deepEqual(airOf(few), {}); assert.equal(wordsOf(few).short, "5 °C"); assert.deepEqual(wordsOf(few).rows, [["Temperatur", "5,4 °C"]]);
  assert.equal(now({ wind_speed_10: null }).wind, 15.1);
  assert.equal(symbolOf(now({ cloud_cover: 0 })), "i-light"); assert.equal(symbolOf(now({ cloud_cover: 50 })), "i-fair");
});
