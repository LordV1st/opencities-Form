import { lazy, number, TAP, upright } from "../bau.js";
import { dateOf } from "../laden.js";
import { dayOver, hoursOf, minutesAt, momentOf, STEP, sunAt, timeOf } from "../licht.js";
import { DAYS, noonOn } from "../sonnenbahn.js";
import { countOf, isSunny, KINDS, leavesOn, LIGHTS, lightOf, LOW, nextOf, partOf, shareOf, spotsOf, sunnyOn, sunsOf, timesOf } from "../sonnenplaetze.js";
import { nearest } from "./naechste.js";

/** How many spots the list shows. */
const MOST = 8;
let /** The spots, once the file is here. */ all = [], /** The trees and fields of the last year, as `../natur.js` draws them, and the first day of each month. */ nature = null, FIRST = [], /** The slider over a day, for the photo mode. */ hours = null, on = false, kind = "platz", chosen = DAYS[0], minutes = 0, page = null, /** What lies on the map, and the day of its trees, so that the same isn't drawn again. */ laid = "", grown = 0;
/** The squares of Oelde and Stromberg, for the view while the file is still on its way. */
const MIDDLES = [[51.8257, 8.1434], [51.8236, 8.1429], [51.8017, 8.2039], [51.8004, 8.2034]];
const seen = nearest();
// `bauen.mjs` puts the map's center into KARTE.
const wanted = lazy(async () => {
  const [{ default: file }, { default: calendar }, natur, knob] = await Promise.all([import("../../sonnenplaetze.json", { with: { type: "json" } }), import("../../naturkalender.json", { with: { type: "json" } }), import("../natur.js"), import("../wetterknopf.js")]);
  all = spotsOf(file); FIRST = natur.FIRST; hours = knob.hours; nature = natur.drawnIn(calendar, 1);
});
/** Every day that people chose so far, by its noon: the sun over it, and whether trees have their leaves. */
const days = new Map();
const dayAt = (noon) => {
  if (!days.has(noon)) { const date = new Date(noon), day = FIRST[date.getUTCMonth()] - 1 + date.getUTCDate(); days.set(noon, { noon, day, leaves: leavesOn(day, nature.trees.oak), suns: sunsOf(KARTE.center, momentOf(0, noon)), ...dayOver(KARTE.center, noon), sunny: new Map() }); }
  return days.get(noon);
};
const today = () => dayAt(noonOn(chosen));
const sunnyAt = (spot, day = today()) => { if (!day.sunny.has(spot)) day.sunny.set(spot, sunnyOn(spot, day.suns, day.leaves)); return day.sunny.get(spot); };
const ofKind = () => all.filter((s) => s.kind === kind), shareNow = (spot) => shareOf(spot, today().suns[minutes / STEP], today().leaves), sunnyNow = () => ofKind().filter((s) => isSunny(shareNow(s)));
/** The time in words, such as "Am 21. Juni um 15:00 Uhr". */
const timeNow = () => `${chosen.on ? `Am ${dateOf(today().noon, today().noon)}` : "Heute"} um ${timeOf(minutes)} Uhr`;

const paint = (city) => {
  const list = ofKind().map((s) => ({ s, light: lightOf(shareNow(s)) })), now = `${kind} ${list.map(({ light }) => light.id)}`;
  if (now === laid) return;
  laid = now;
  void city.areas({ list: list.map(({ s, light }) => ({ ring: s.ring, color: light.color, much: 0.5, line: light.line, outlined: true, dot: 15 })) });
};
/** Brings the chosen moment to the map: the light with shadows as long as they really are, and trees as they look on that day. */
const show = (city) => {
  const when = momentOf(minutes, today().noon);
  page?.sky({ when, exact: true, air: { clouds: 0 }, name: `${dateOf(when, when)} · ${timeOf(minutes)} Uhr`, icon: "i-light", light: () => hours(sliderOf(city)), taken: () => page.sky(null) });
  if (grown !== today().day) { grown = today().day; void city.calendar({ day: grown, ...nature }); }
  paint(city);
};
/** What changes the time, in the sheet and in the photo mode. */
const sliderOf = (city) => ({ day: today(), minutes, change: (to) => { minutes = to; show(city); page.refresh(); } });
/** Right now, or after noon while the sun is down. */
const start = () => { const now = Math.floor(minutesAt(Date.now()) / STEP) * STEP; chosen = DAYS[0]; minutes = sunAt(KARTE.center, momentOf(now, today().noon)).up >= LOW ? now : today().Tag; };

/** Which squares, outdoor tables and playgrounds have sun at any time of a day, by the houses and trees of this map. */
export const sonnenplaetze = {
  id: "sonnenplaetze", name: "Sonnenplätze", group: "alltag", icon: "i-parasol", color: "#a85400",
  line: "Welcher Platz gerade Sonne hat", words: ["Sonnenplatz", "Platz an der Sonne", "Draußen sitzen", "Außengastronomie", "Terrasse", "Biergarten", "Schattenplatz", "Schattiger Spielplatz"], layer: "city", taps: "onArea",
  async on(city) { on = true; await wanted(); if (on) { start(); show(city); } },
  off(city) { on = false; laid = ""; grown = 0; kind = "platz"; days.clear(); void city.areas({ list: null }); void city.calendar(null); },
  near: ({ count, distance }) => (distance > 100 && distance < 1500 && count(all.length ? all.filter((s) => s.kind !== "spiel") : MIDDLES.map((at) => ({ at })), 400) ? 0.6 : 0),
  // Only two squares, or whoever looks at Stromberg would see Oelde too, from far above.
  over: ({ near }) => near(all.length ? ofKind().map((s) => s.at) : MIDDLES, 420, kind === "platz" ? 2 : 4),
  panel(city, helpers) {
    page = helpers;
    // The sheet fills for the first time before the file is here, and again once it is.
    if (!grown) return { text: "Die Sonnenplätze werden geladen …" };
    const change = (set) => { set(); city.select(null); show(city); page.refresh(); };
    const spots = ofKind();
    const next = spots.map((s) => ({ s, ...nextOf(sunnyAt(s), minutes) })).filter((n) => n.line).sort((a, b) => a.at - b.at), now = next.filter((n) => n.lit).reverse().slice(0, MOST), later = next.filter((n) => !n.lit).slice(0, MOST - now.length);
    const lines = (list) => list.map(({ s, line }) => ({ color: lightOf(shareNow(s)).color, name: s.name, line, press: () => page.visit(s.id) }));
    return {
      slider: hoursOf(sliderOf(city)),
      swatches: LIGHTS.map(({ name, color }) => ({ name, color })),
      text: countOf(kind, sunnyNow().length, spots.length, timeNow()),
      pick: { label: "Tag", names: DAYS.map(({ name, on: day }) => (day ? `21. ${name}` : name)), at: DAYS.indexOf(chosen), change: (i) => change(() => { chosen = DAYS[i]; }) },
      choices: Object.entries(KINDS).map(([id, { name, icon }]) => ({ name, icon, pressed: id === kind, press: () => { if (id === kind) return; change(() => { kind = id; }); page.look(); } })),
      items: [...(now.length ? [{ head: "In der Sonne" }, ...lines(now)] : []), ...(later.length ? [{ head: "Bekommt noch Sonne" }, ...lines(later)] : [])],
      note: `Berechnet für klaren Himmel, mit den Häusern und Bäumen dieser Karte. Für die Zeiten eine Fläche ${TAP}.`,
    };
  },
  /** A photo outlives the day, so it names the date even for today. */
  onPhoto: () => (grown ? { theme: `${sonnenplaetze.name} am ${dateOf(today().noon, today().noon)} um ${timeOf(minutes)} Uhr` } : { theme: sonnenplaetze.name }),
  find: async (i) => { await wanted(); return ofKind()[i]; },
  card(spot) {
    const { spans, minutes: sun } = sunnyAt(spot), seasons = DAYS.slice(1);
    return {
      name: spot.name, note: `${timeNow()}: ${partOf(shareNow(spot))}.`,
      rows: [["Sonne an diesem Tag", sun ? `etwa ${number(sun / 60, 1)} Stunden` : "keine"], ...(sun ? [["Zeiten", timesOf({ spans })]] : [])],
      lines: spot.info ? [spot.info] : [],
      table: { caption: "Stunden mit Sonne am 21.", head: seasons.map(({ name }) => name), lines: [{ name: "bei klarem Himmel", cells: seasons.map((day) => ({ label: number(sunnyAt(spot, dayAt(noonOn(day))).minutes / 60, 1) })) }] },
      foot: `${spot.kind === "tische" ? "Wo die Tische stehen, weiß die Karte nicht. Berechnet ist die Fläche vor dem Haus. " : ""}Sonne heißt, dass sie mindestens die halbe Fläche erreicht.`,
    };
  },
  visit(city, id) {
    const spot = all.find((s) => s.id === id);
    if (spot.kind !== kind) { kind = spot.kind; paint(city); page?.refresh(); }
    return { pose: { at: spot.at, facing: 0, distance: Math.max(95, spot.across * (upright() ? 3.6 : 2.4)), rise: 0.95, lift: 5, down: 0.3 }, choose: () => { if (on) void city.areas({ choose: ofKind().indexOf(spot) }); } };
  },
  more: "Nächster Sonnenplatz", mine: true,
  /** Only those that have sun, unless none has. */
  next(city, from) { if (!grown) return null; const lit = sunnyNow(); return this.visit(city, seen(lit.length ? lit : ofKind(), from).id); },
};
