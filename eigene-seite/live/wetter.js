// What the weather stations around Oelde measured last. The nearest one has no wind, clouds or sight, so Bright Sky adds those
// from the next stations that do. Everyone asks for the same spot, the middle of the town.

const HOME = "https://api.brightsky.dev/current_weather?lat=51.8256&lon=8.1443";
/** Stations report every half hour. After 75 minutes without a new report, this one has fallen silent. Milliseconds. */
const SILENT = 75 * 60_000;
/** Names as the Deutscher Wetterdienst writes them, or shorter. The reports have no umlauts and cut long names off. */
const NAMES = { "01246": "Ennigerloh-Ostenfelde", 13693: "Gütersloh", "05480": "Werl", "02027": "Harsewinkel", "03031": "Lippstadt", "01046": "Drensteinfurt", 13669: "Ostbevern", "00934": "Delbrück", "04288": "Bad Rothenfelde", "04400": "Bad Sassendorf", "04368": "Salzkotten", "07106": "Bielefeld", "02999": "Lienen", "01766": "Münster/Osnabrück" };

/** The latest mean of a value, over 10 minutes, or over longer where a station doesn't say. */
const latest = (w, name) => w[`${name}_10`] ?? w[`${name}_30`] ?? w[`${name}_60`] ?? null;
/** Millimeters in an hour. */
const falling = (w) => (w.precipitation_10 !== null ? w.precipitation_10 * 6 : w.precipitation_30 !== null ? w.precipitation_30 * 2 : w.precipitation_60);

/** The few values that the page shows. `at` is when they were measured, and `from` names the stations and how far away they are, in kilometers. */
export function measured({ weather: w, sources }, now) {
  const at = Date.parse(w?.timestamp);
  if (!(now - at < SILENT) || typeof w.temperature !== "number") throw new Error("no new report");
  const station = (value) => { const s = sources.find((s) => s.id === (w.fallback_source_ids?.[value] ?? w.source_id)); return s ? { name: NAMES[s.dwd_station_id] ?? s.station_name, far: Math.round(s.distance / 1000) } : null; };
  const span = ["10", "30", "60"].find((m) => w[`wind_speed_${m}`] !== null) ?? "10";
  return {
    at, temperature: w.temperature, humidity: w.relative_humidity ?? null, clouds: w.cloud_cover ?? null, sight: w.visibility ?? null,
    /** What falls, in millimeters an hour, and what kind of weather the station saw. */
    fall: falling(w) ?? null, kind: w.condition ?? null,
    /** In kilometers an hour, and the compass direction it comes from. */
    wind: latest(w, "wind_speed"), gusts: latest(w, "wind_gust_speed"), direction: latest(w, "wind_direction"),
    from: { temperature: station("temperature"), fall: station("precipitation_10"), wind: station(`wind_speed_${span}`), clouds: station("cloud_cover") },
  };
}

export const wetter = {
  every: 600, keep: 2700, optional: true,
  about: `Wetter: Messwerte des <a href="https://www.dwd.de/" rel="noopener">Deutschen Wetterdienstes</a>, abgerufen über den freien Dienst <a href="https://brightsky.dev/" rel="noopener">Bright Sky</a>. Abgefragt wird immer derselbe Ort, die Innenstadt von Oelde, nie Ihr Standort. Das Wetter ist von Anfang an eingeschaltet`,
  credit: { name: "Deutscher Wetterdienst", url: "https://www.dwd.de/", license: "CC-BY-4.0", used: `Messwerte der Wetterstationen für Wolken, Regen, Schnee und Wind auf der Karte, bearbeitet, abgerufen über <a href="https://brightsky.dev/" rel="noopener">Bright Sky</a>` },
  load: async (get, now) => measured(await get(HOME), now),
};
