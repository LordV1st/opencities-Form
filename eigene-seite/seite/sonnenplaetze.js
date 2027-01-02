// Which squares, outdoor tables and playgrounds have sun at a moment, from sonnenplaetze.json. Works without the page, so it can be tested.
import { dayOf, spanOf } from "./bau.js";
import { STEP, sunAt, timeOf } from "./licht.js";
import { unpack } from "./raster.js";

/** In how many directions of the compass the file says what hides the sun, and up to how many degrees. Over Oelde the sun never stands higher than 62. */
export const WAYS = 90, HIGHEST = 64;
/** For each direction the file has `PARTS` numbers: up to how many degrees houses, hills and evergreens reach, and then which of `BANDS` bands between the horizon and `HIGHEST` are full of leaves, with `EACH` bits in a number. */
export const BANDS = 24, EACH = 6, PARTS = 1 + BANDS / EACH;
/** A sun below so many degrees doesn't count. Houses and woods that are too far away for the file hide it nearly everywhere. */
export const LOW = 3;

/** How much of a spot has to lie in the sun for each word, and its color. */
export const LIGHTS = [
  { id: "sonne", from: 0.5, name: "Sonne", color: "#ffb300", line: "#8a5a00" },
  { id: "teils", from: 0.25, name: "Teils", color: "#f6dd8c", line: "#7a6a33" },
  { id: "schatten", from: 0, name: "Schatten", color: "#4a6285", line: "#26364f" },
];
export const lightOf = (share) => LIGHTS.find(({ from }) => share >= from);
export const isSunny = (share) => share >= LIGHTS[0].from;
/** What people can choose to see, with the words for how many of them have sun. */
export const KINDS = {
  platz: { name: "Plätze", icon: "i-pin", of: "Plätzen", none: "keiner der Plätze" },
  tische: { name: "Tische", icon: "i-parasol", of: "Lokalen mit Tischen draußen", none: "keines der Lokale mit Tischen draußen" },
  spiel: { name: "Spielen", icon: "i-swing", of: "Spielplätzen", none: "keiner der Spielplätze" },
};

/** The spots of the file with their middle and their size in meters, without those whose last day, `until`, was before `day`. */
export const spotsOf = ({ spots }, day = dayOf(Date.now())) => spots.filter(({ until }) => !until || until >= day).map(({ sky, ...s }) => ({ ...s, sky: unpack(sky), ...spanOf(s.ring) }));

/** Which part of a spot the sun shines on, from 0 to 1. With `leaves`, the trees that lose them in winter give shade too. */
export function shareOf({ sky }, { up, toward }, leaves) {
  if (up < LOW) return 0;
  const way = (Math.round((toward * WAYS) / 360) % WAYS) * PARTS, band = Math.floor((up * BANDS) / HIGHEST), points = sky.length / (WAYS * PARTS);
  let sunny = 0;
  for (let i = way; i < sky.length; i += WAYS * PARTS) if (up > sky[i] && !(leaves && sky[i + 1 + Math.floor(band / EACH)] & (1 << band % EACH))) sunny++;
  return sunny / points;
}

/** Whether most trees have leaves on a day of the year, from the days of the oak in the calendar of nature. Other trees are up to two weeks ahead of it. */
export const leavesOn = (day, { leaf, fall }) => day >= leaf && day <= fall;

/** The sun over a day in steps of a quarter of an hour, from the moment of its midnight. */
export const sunsOf = (at, midnight) => Array.from({ length: 1440 / STEP }, (_, i) => sunAt(at, midnight + i * STEP * 60_000));
/** When a spot is in the sun on a day: for each stretch its first minute and its last, and how many minutes together. */
export function sunnyOn(spot, suns, leaves) {
  const on = suns.map((sun) => isSunny(shareOf(spot, sun, leaves))), spans = [];
  on.forEach((lit, i) => { if (!lit) return; if (on[i - 1]) spans.at(-1)[1] = (i + 1) * STEP; else spans.push([i * STEP, (i + 1) * STEP]); });
  return { spans, minutes: on.filter(Boolean).length * STEP };
}

/** How much of a spot has sun, in words. */
const PARTS_OF = ["Ein kleiner Teil", "Etwa ein Viertel", "Etwa die Hälfte", "Etwa drei Viertel", "Alles"];
export const partOf = (share) => (share ? `${PARTS_OF[Math.round(share * 4)]} liegt in der Sonne` : "Liegt im Schatten");
const span = ([from, to]) => `${timeOf(from)} bis ${timeOf(to)} Uhr`;
/** The times with sun on a card. A ray that comes through for a quarter of an hour counts only if there is nothing longer. */
export const timesOf = ({ spans }) => { const long = spans.filter(([from, to]) => to - from > STEP); return (long.length ? long : spans).map(span).join(", ") || "keine"; };
/** How long the sun stays at a spot, or when it comes next. `at` is that minute. Null when it is over for the day. */
export function nextOf({ spans }, minutes) {
  const now = spans.find(([from, to]) => from <= minutes && minutes < to), later = spans.find(([from]) => from > minutes);
  return now ? { lit: true, at: now[1], line: `Sonne bis ${timeOf(now[1])} Uhr` } : later ? { lit: false, at: later[0], line: `Sonne ab ${timeOf(later[0])} Uhr` } : null;
}
/** How many of a kind have sun at a time of a day, as a sentence. */
export const countOf = (kind, lit, all, time) => (lit ? `${time} ${lit === 1 ? "liegt" : "liegen"} ${lit} von ${all} ${KINDS[kind].of} in der Sonne.` : `${time} liegt ${KINDS[kind].none} in der Sonne.`);
