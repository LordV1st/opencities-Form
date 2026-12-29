// How warm each year was in Oelde since 1881, from klima.json, and where its pillar stands on the market square. Works without the page, so it can be tested.
import { number } from "./bau.js";

const round = (n) => Math.round(n * 10) / 10;
/** The middle of the ring of pillars: the fountain on the market square. */
export const MARKET = [51.825657, 8.143315];
/** How far the pillars stand from there, in meters, so that they pass between the fountain and the trees. */
export const RADIUS = 14.5;
/** The first year stands in the south, and the others follow against the clock, in degrees of the compass. From the south, the low pillars of the cold years never hide the tall ones behind them. The west stays open. */
const FROM = 200, ROUND = 227;
/** How much more room there is before the first year of each decade, as a share of the way from one pillar to the next. People get through there. */
const GAP = 1.6;
const WIDE = 0.27;
/** A pillar is one meter taller for each degree. The ground stands for this many, so that the years differ enough to see. */
export const GROUND = 6;

const METERS = 111320, EAST = METERS * Math.cos((MARKET[0] * Math.PI) / 180);
/** A spot on the ring, `way` degrees of the compass from its middle. */
export const spotOf = (way, far = RADIUS) => { const a = (way * Math.PI) / 180; return [MARKET[0] + (Math.cos(a) * far) / METERS, MARKET[1] + (Math.sin(a) * far) / EAST]; };

/** Someone on foot starts this many meters before a pillar. They read the one closest to a spot some meters ahead of them, if it isn't too far away or behind them. */
const BEFORE = 4.2, AHEAD = 3, READS = 6;
export const frontOf = ({ way }) => spotOf(way, RADIUS - BEFORE);
/** The place in the row of the pillar that someone on foot reads, or -1. */
export function readAt(pillars, { at, facing }) {
  const a = (facing * Math.PI) / 180, from = (p) => [(p.at[0] - at[0]) * METERS, (p.at[1] - at[1]) * EAST], ways = pillars.map((p) => { const [north, east] = from(p); return Math.hypot(north - Math.cos(a) * AHEAD, east - Math.sin(a) * AHEAD); });
  const i = ways.indexOf(Math.min(...ways)), [north, east] = from(pillars[i]);
  return Math.hypot(north, east) < READS && north * Math.cos(a) + east * Math.sin(a) > 0 ? i : -1;
}

/** The tones of the well-known climate stripes, from the coldest to the warmest. They stay apart for people who can't tell red from green. */
const TONES = ["#08306b", "#08519c", "#2171b5", "#4292c6", "#6baed6", "#9ecae1", "#c6dbef", "#deebf7", "#fee0d2", "#fcbba1", "#fc9272", "#fb6a4a", "#ef3b2c", "#cb181d", "#a50f15", "#67000d"];
/** What the palest tones stand for, in degrees: about the mean from 1961 to 1990. The darkest ones are this much colder and warmer. */
const MIDDLE = 9.1;
export const REACH = 2.5;
const toneOf = (share) => TONES[Math.min(TONES.length - 1, Math.max(0, Math.floor((share / 2 + 0.5) * TONES.length)))];
export const colorOf = (degrees) => toneOf((degrees - MIDDLE) / REACH);
/** Single months differ more than whole years. The darkest tones stand for this many degrees colder or warmer than usual. */
export const SWING = 6;

export const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
/** The thirty years that the weather service calls usual. */
export const USUAL = [1961, 1990];
/** Every year with what is known about it: its mean in degrees, its rain in millimeters and its hot, frosty and snowy days, or null for what nobody has worked out for that year. Each month has its `mean`, its `rain`, how much warmer than `usual` it was (`off`), and its color. */
export function yearsOf(file) {
  const { months } = file, usual = Object.fromEntries(["mean", "rain"].map((kind) => { const rows = months[kind].map((values, i) => ({ year: file.first + i, ...values })); return [kind, MONTHS.map((_, m) => meanOf(rows, m, ...USUAL))]; }));
  return Array.from({ length: file.last - file.first + 1 }, (_, i) => {
    const year = file.first + i;
    return {
      year, ...Object.fromEntries(["mean", "rain", "hot", "frost", "snow"].map((kind) => [kind, file[kind].values[year - file[kind].from] ?? null])),
      months: MONTHS.map((name, m) => { const mean = months.mean[i][m], off = round(mean - round(usual.mean[m])); return { name, mean, rain: months.rain[i][m], usual: round(usual.mean[m]), wet: Math.round(usual.rain[m]), off, color: toneOf(off / SWING) }; }),
    };
  });
}
/** The mean of some years, both ends included. */
export const meanOf = (years, kind, from, to) => { const all = years.filter(({ year }) => year >= from && year <= to).map((y) => y[kind]); return all.reduce((sum, n) => sum + n, 0) / all.length; };
/** How thick the snow on a pillar is for each day with snow, in meters. */
export const SNOW = 0.004;
/** The pillars, one for each year, with its name, its twelve months, its rain as deep as it would stand, its snow and a stud for each hot day. The years that stand out have a frame of brass. More years only move them closer together. */
export function pillarsOf(years) {
  const special = new Set(specialOf(years).map((s) => s.year)), steps = years.map(({ year }, i) => (i ? 1 + (year % 10 ? 0 : GAP) : 0)), all = steps.reduce((sum, n) => sum + n, 0);
  let gone = 0;
  return years.map(({ year, mean, months, rain, snow, hot }, i) => {
    const way = FROM - ((gone += steps[i]) / all) * ROUND;
    return {
      id: String(year), at: spotOf(way), way, facing: (way + 540) % 360, tall: mean - GROUND, wide: WIDE, color: colorOf(mean), number: year, text: `${degrees(mean)} °C`, below: `${number(rain)} mm`, name: `${year} · ${degrees(mean)} Grad`, brass: special.has(year),
      layers: months.map((m) => ({ color: m.color, name: m.name.slice(0, 3), value: `${degrees(m.mean)}°` })), water: rain / 1000, snow: (snow ?? 0) * SNOW, dots: Math.round(hot ?? 0),
    };
  });
}
/** The decades, as numbers in the paving inside the ring, each before the middle of its years. All of them stand upright for whoever looks from outside in the direction of the first view, `from`. */
export function decadesOf(pillars, from) {
  // Ten years take the same room everywhere, also for a decade that isn't over yet.
  const half = (pillars[0].way - pillars[1].way) * 4.5;
  return [...new Set(pillars.map((p) => Math.floor(p.number / 10) * 10))].map((decade) => {
    const way = pillars.find((p) => p.number >= decade).way - half;
    return { text: String(decade), at: spotOf(way, RADIUS - 2), up: Math.cos(((way - from) * Math.PI) / 180) >= 0 ? way : way + 180, tall: 0.8 };
  });
}

/** A temperature with one digit after the comma, so that 11,0 and 11,2 look alike. */
const ONE = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const degrees = (n) => ONE.format(round(n)).replace("-", "−");
/** How a year compares with a mean. It goes by the numbers that people read, so that they can check it. */
export const against = (mean, usual) => { const d = round(round(mean) - round(usual)); return d ? `${degrees(Math.abs(d))} Grad ${d > 0 ? "wärmer" : "kälter"} als` : "so warm wie"; };
/** Which place a year takes among the warmest or the coldest, whichever is closer. */
export const placeOf = (years, { mean }) => { const warmer = years.filter((y) => y.mean > mean).length + 1, colder = years.filter((y) => y.mean < mean).length + 1; return warmer <= colder ? { place: warmer, warm: true } : { place: colder, warm: false }; };
/** What no other year went beyond: the kind of number, which way it goes, how people call it, and how they read it. */
const BESTS = [["mean", -1, "kälter", (n) => `${degrees(n)} Grad`], ["mean", 1, "wärmer", (n) => `${degrees(n)} Grad`], ["rain", -1, "trockener", (n) => `${n} mm Regen`], ["rain", 1, "nasser", (n) => `${n} mm Regen`]];
/** What was special about the months of a year, as whole sentences: the ones that no other year went beyond, or else the one farthest from what is usual. */
export function tellingOf(years, { months }) {
  const best = months.flatMap((month, m) => BESTS.filter(([kind, way]) => years.every((y) => (y.months[m][kind] - month[kind]) * way <= 0)).map(([kind, , word, say]) => `Kein ${month.name} seit ${years[0].year} war ${word}: ${say(month[kind])}, üblich sind ${kind === "mean" ? degrees(month.usual) : month.wet}.`));
  if (best.length) return best;
  const { name, mean, usual } = months.reduce((a, b) => (Math.abs(b.off) > Math.abs(a.off) ? b : a));
  return [`Am auffälligsten war der ${name}: ${against(mean, usual)} üblich.`];
}
/** The years that stand out, in the order of the calendar: which one, why, and its number. */
export function specialOf(years) {
  const best = (kind, more) => years.filter((y) => y[kind] !== null).reduce((a, b) => ((more ? b[kind] > a[kind] : b[kind] < a[kind]) ? b : a)), mean = (y) => `${degrees(y.mean)} Grad im Mittel`, rain = (y) => `${number(y.rain)} mm Regen`;
  return [
    [best("mean", false), "Das kälteste Jahr", mean], [best("mean", true), "Das wärmste Jahr", mean],
    [best("snow", true), "Der meiste Schnee", ({ snow }) => `An ${number(snow)} Tagen lag Schnee`], [best("hot", true), "Die meisten heißen Tage", ({ hot }) => `${number(hot)} Tage mit 30 Grad oder mehr`],
    [best("rain", false), "Das trockenste Jahr", rain], [best("rain", true), "Das nasseste Jahr", rain],
  ].map(([y, name, line]) => ({ year: y.year, name, line: line(y), color: colorOf(y.mean) })).sort((a, b) => a.year - b.year);
}
