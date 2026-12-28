// How warm each year was in Oelde since 1881, from klima.json, and where its pillar stands on the market square. Works without the page, so it can be tested.
import { number } from "./bau.js";

/** The middle of the ring of pillars: the fountain on the market square. */
export const MARKET = [51.825657, 8.143315];
/** How far the pillars stand from there, in meters, so that they pass between the fountain and the trees. */
export const RADIUS = 14.5;
/** The first year stands in the south, and the others follow against the clock, in degrees of the compass. From the south, the low pillars of the cold years never hide the tall ones behind them. The west stays open. */
const FROM = 200, ROUND = 227;
/** How much more room there is before the first year of each decade, as a share of the way from one pillar to the next. People get through there. */
const GAP = 1.6;
const WIDE = 0.27, DEEP = 0.2;
/** A pillar is one meter taller for each degree. The ground stands for this many, so that the years differ enough to see. */
export const GROUND = 6;

const METERS = 111320, EAST = METERS * Math.cos((MARKET[0] * Math.PI) / 180);
/** A spot on the ring, `way` degrees of the compass from its middle. */
export const spotOf = (way) => { const a = (way * Math.PI) / 180; return [MARKET[0] + (Math.cos(a) * RADIUS) / METERS, MARKET[1] + (Math.sin(a) * RADIUS) / EAST]; };

/** The tones of the well-known climate stripes, from the coldest to the warmest. They stay apart for people who can't tell red from green. */
const TONES = ["#08306b", "#08519c", "#2171b5", "#4292c6", "#6baed6", "#9ecae1", "#c6dbef", "#deebf7", "#fee0d2", "#fcbba1", "#fc9272", "#fb6a4a", "#ef3b2c", "#cb181d", "#a50f15", "#67000d"];
/** What the palest tones stand for, in degrees: about the mean from 1961 to 1990. The darkest ones are this much colder and warmer. */
const MIDDLE = 9.1, REACH = 2.5;
export const colorOf = (degrees) => TONES[Math.min(TONES.length - 1, Math.max(0, Math.floor(((degrees - MIDDLE) / REACH / 2 + 0.5) * TONES.length)))];

/** Every year with what is known about it: its mean in degrees, its rain in millimeters and its hot, frosty and snowy days, or null for what nobody has worked out for that year. */
export const yearsOf = (file) => Array.from({ length: file.last - file.first + 1 }, (_, i) => { const year = file.first + i; return { year, ...Object.fromEntries(["mean", "rain", "hot", "frost", "snow"].map((kind) => [kind, file[kind].values[year - file[kind].from] ?? null])) }; });
/** The mean of some years, both ends included. */
export const meanOf = (years, kind, from, to) => { const all = years.filter(({ year }) => year >= from && year <= to).map((y) => y[kind]); return all.reduce((sum, n) => sum + n, 0) / all.length; };
/** The pillars, one for each year, with its name. More years only move them closer together. */
export function pillarsOf(years) {
  const steps = years.map(({ year }, i) => (i ? 1 + (year % 10 ? 0 : GAP) : 0)), all = steps.reduce((sum, n) => sum + n, 0);
  let gone = 0;
  return years.map(({ year, mean }, i) => { const way = FROM - ((gone += steps[i]) / all) * ROUND; return { id: String(year), at: spotOf(way), way, facing: (way + 540) % 360, tall: mean - GROUND, wide: WIDE, deep: DEEP, color: colorOf(mean), number: year, name: `${year} · ${degrees(mean)} Grad` }; });
}

const round = (n) => Math.round(n * 10) / 10;
/** A temperature with one digit after the comma, so that 11,0 and 11,2 look alike. */
export const degrees = (n) => round(n).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** How a year compares with a mean. It goes by the numbers that people read, so that they can check it. */
export const against = (mean, usual) => { const d = round(round(mean) - round(usual)); return d ? `${degrees(Math.abs(d))} Grad ${d > 0 ? "wärmer" : "kälter"} als` : "so warm wie"; };
/** Which place a year takes among the warmest or the coldest, whichever is closer. */
export const placeOf = (years, { mean }) => { const warmer = years.filter((y) => y.mean > mean).length + 1, colder = years.filter((y) => y.mean < mean).length + 1; return warmer <= colder ? { place: warmer, warm: true } : { place: colder, warm: false }; };
/** The years that stand out, in the order of the calendar: which one, why, and its number. */
export function specialOf(years) {
  const best = (kind, more) => years.filter((y) => y[kind] !== null).reduce((a, b) => ((more ? b[kind] > a[kind] : b[kind] < a[kind]) ? b : a)), mean = (y) => `${degrees(y.mean)} Grad im Mittel`, rain = (y) => `${number(y.rain)} mm Regen`;
  return [
    [best("mean", false), "Das kälteste Jahr", mean], [best("mean", true), "Das wärmste Jahr", mean],
    [best("snow", true), "Der meiste Schnee", ({ snow }) => `An ${number(snow)} Tagen lag Schnee`], [best("hot", true), "Die meisten heißen Tage", ({ hot }) => `${number(hot)} Tage mit 30 Grad oder mehr`],
    [best("rain", false), "Das trockenste Jahr", rain], [best("rain", true), "Das nasseste Jahr", rain],
  ].map(([y, name, line]) => ({ year: y.year, name, line: line(y), color: colorOf(y.mean) })).sort((a, b) => a.year - b.year);
}
