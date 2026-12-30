// Turns the last measured weather into what the map shows, and into words.
import { number as plain, wayOf } from "./bau.js";
import { clock } from "./laden.js";

const number = (n, digits) => plain(n, digits).replace(/^-/, "−").replace(/^−0$/, "0");
/** Snow settles when it is about this cold, in degrees. In between, rain and snow fall together. */
const COLD = 0.5, MILD = 2;

/** What falls, in millimeters an hour: the station's own word for it counts, unless it stands far away and is about something else. */
function falls({ fall, kind, temperature }) {
  // Without a gauge, a word is all there is, so it is taken for light rain or snow.
  const much = fall ?? (["rain", "sleet", "snow", "hail", "thunderstorm"].includes(kind) ? 0.6 : 0);
  if (!(much > 0)) return null;
  const what = kind === "thunderstorm" || kind === "hail" ? "rain" : kind === "snow" || kind === "sleet" || kind === "rain" ? kind : temperature <= COLD ? "snow" : temperature <= MILD ? "sleet" : "rain";
  return { much, what };
}

/** For `city.weather`. */
export function airOf(data) {
  const { clouds, sight, wind, gusts, direction, temperature, kind } = data, f = falls(data);
  return {
    ...(clouds !== null && { clouds: clouds / 100 }), ...(sight !== null ? { sight } : kind === "fog" && { sight: 800 }),
    ...(f && { rain: f.what === "snow" ? 0 : f.what === "sleet" ? f.much / 2 : f.much, snow: f.what === "rain" ? 0 : f.what === "sleet" ? f.much / 2 : f.much, white: f.what === "snow" && temperature <= COLD }),
    ...(wind !== null && direction !== null && { wind: { from: direction, speed: wind / 3.6, gusts: (gusts ?? 0) / 3.6 } }),
  };
}
/** The same weather, or none, with the gusts in kilometers an hour that an official warning expects. The station stands some kilometers away and may not have had them yet, so the stronger ones count. If nobody measured a wind, it comes from the southwest, as most storms do, and blows half as fast as its gusts. */
export function gusty(air, warned) {
  if (!warned) return air;
  const gusts = warned / 3.6, wind = air?.wind ?? { from: 225, speed: gusts / 2, gusts };
  return { ...air, wind: { ...wind, gusts: Math.max(wind.gusts, gusts) } };
}

const skyOf = ({ clouds, sight, kind }) => kind === "fog" || (sight !== null && sight < 1000) ? "neblig" : clouds === null ? null : clouds < 13 ? "wolkenlos" : clouds < 38 ? "leicht bewölkt" : clouds < 63 ? "wolkig" : clouds < 88 ? "stark bewölkt" : "bedeckt";
/** The Deutscher Wetterdienst calls rain light below 2.5 millimeters an hour, and heavy from 10. */
const fallOf = (data) => { const f = falls(data); if (!f) return data.fall === null ? null : "keiner"; const name = { rain: "Regen", snow: "Schnee", sleet: "Schneeregen" }[f.what], how = f.much < 2.5 ? "leichter " : f.much >= 10 ? "starker " : ""; return `${how}${name}${data.kind === "thunderstorm" ? " mit Gewitter" : data.kind === "hail" ? " mit Hagel" : ""}`; };

/** The picture on the button: the id of a symbol in index.html. */
export const symbolOf = (data) => { const f = falls(data), sky = skyOf(data); return f ? (f.what === "rain" ? "i-rain" : "i-snow") : sky === "neblig" ? "i-fog" : sky === "wolkenlos" ? "i-light" : sky === "bedeckt" || sky === "stark bewölkt" ? "i-cloud" : "i-fair"; };

/** Everything that the page says about it. `rows` are pairs of what and how much, and `stations` says where it was measured. */
export function wordsOf(data) {
  const { temperature, humidity, wind, gusts, direction, sight, from } = data, sky = skyOf(data), fall = fallOf(data), degrees = `${number(temperature)} °C`, blows = wind === null ? null : wind < 1 ? "windstill" : `${number(wind)} km/h`;
  const way = wind >= 1 && direction !== null ? ` aus ${wayOf(direction)}` : "";
  const places = [["Temperatur", from.temperature], ["Niederschlag", from.fall], ["Wind", from.wind], ["Himmel", from.clouds]].filter(([, s]) => s), names = [...new Set(places.map(([, s]) => s.name))];
  return {
    short: [degrees, blows && (wind < 1 ? blows : `Wind ${blows}`)].filter(Boolean).join(", "),
    title: `Wetter um ${clock(data.at)} Uhr`,
    rows: [["Temperatur", `${number(temperature, 1)} °C`], ["Himmel", sky], ["Niederschlag", fall], ["Wind", blows && `${blows}${way}${gusts > wind + 5 ? `, Böen ${number(gusts)}` : ""}`], ["Luftfeuchte", humidity === null ? null : `${number(humidity)} %`], ["Sicht", sight !== null && sight < 5000 ? (sight < 1000 ? `${number(Math.round(sight / 50) * 50)} m` : `${number(sight / 1000, 1)} km`) : null]].filter(([, v]) => v),
    stations: `Gemessen in ${names.map((name) => { const mine = places.filter(([, s]) => s.name === name); return `${name} (${mine.map(([what]) => what).join(", ")}, ${mine[0][1].far} km)`; }).join(" und ").replace(/ und (?=.* und )/g, ", ")}.`,
  };
}
