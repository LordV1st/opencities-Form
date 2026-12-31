// How high the water stands right now, from our own gauges. The numbers come only while someone looks at the theme.
import { link } from "../bau.js";
import { standing } from "../blick.js";
import { age } from "../laden.js";
import { follow } from "../live.js";
import { centimeters, exampleAt, GAUGES, readingOf, SPAN, STALE, trendOf } from "../pegel.js";

/** How tall and how wide the sign beside the water is, in meters, and how often the end of the line moves on, in milliseconds. */
const TALL = 2.2, WIDE = 0.8, STEP = 300_000, BLUE = "#1f5f8b", EXAMPLE = "Beispielwerte, nicht gemessen.";
let live = null;

/** What each gauge says. Only a draft shows made-up numbers, and only as long as there are no real ones. Then `example` is true, and whatever shows them has to say so. */
const readings = () => {
  const now = live.now(), { fresh, loading, data } = live.state, real = fresh && Object.values(data).some((list) => list.length), example = AUSBLICK && !loading && !real;
  return Object.entries(GAUGES).map(([id, gauge]) => ({ id, ...gauge, example, now, reading: readingOf(example ? exampleAt(now) : fresh ? data[id] : null, now) }));
};

/** The signs beside the water, with the number of each gauge while it is a current one. They stand there before the first answer, so that whoever comes to one can open its card. */
const paint = async (city) => {
  if (live.state.on) await city.pillars({ list: readings().map(({ id, name, sign, example, reading }) => ({ id, ...sign, tall: TALL, wide: WIDE, color: BLUE, name, ...(reading && !reading.old ? { number: Math.round(reading.level), text: example ? "cm, Beispiel" : "cm" } : { text: "–" }) })) });
};

/** The last day as a line, for the page and the card. */
const curve = ({ reading, example, now }) => ({ title: example ? EXAMPLE : reading.old ? "Kein aktueller Wert" : trendOf(reading), shown: reading.old ? "–" : centimeters(reading.level), unit: "cm", points: reading.day, now, to: Math.ceil(now / STEP) * STEP, span: SPAN, gap: STALE, color: BLUE });
const silent = () => (live.state.loading ? "Der Wasserstand wird abgefragt …" : live.state.failed ? "Der Wasserstand lässt sich gerade nicht abrufen." : "Der Sensor hat seit einem Tag nichts gemeldet.");
/** What stands below the numbers wherever they show. */
const warning = () => ["Der Wert gilt nur für diese Stelle und ist keine Hochwasserwarnung. Amtliche Pegel und Warnungen: ", link("hochwasserportal.nrw", "https://www.hochwasserportal.nrw/")];

export const pegel = {
  id: "pegel", name: "Wasserstand", group: "natur", icon: "i-gauge", color: BLUE,
  line: "Wie hoch der Axtbach steht", words: ["Pegel", "Pegelstand", "Pegelsensor", "Sensor", "Sensoren", "Messstelle", "Axtbach", "Bach", "Hochwasser"], layer: "city", taps: "onPillar", live: "pegel", stays: true,
  start(city, refresh) { live = follow("pegel", () => { void paint(city); refresh(); }); },
  on(city) { live.start(); return paint(city); },
  off(city) { live.stop(); void city.pillars({ list: null }); },
  near: ({ count, distance }) => (distance < 400 && count(Object.values(GAUGES), 120) ? 0.7 : 0),
  over: ({ near }) => ({ ...near(Object.values(GAUGES).map((g) => g.at), 45, 4, 0.5), lift: 2 }),
  panel(city, { visit }) {
    const [one] = readings(), { name, reading, example, now } = one;
    if (!reading) return { text: silent(), note: warning() };
    return {
      curve: curve(one),
      text: `${example ? `${EXAMPLE} So könnte ${name} aussehen.` : `${name}. Messung ${age(reading.at, now)}.`} In den letzten 24 Stunden stand das Wasser zwischen ${centimeters(reading.low)} und ${centimeters(reading.high)}.`,
      buttons: [{ name: "Zur Messstelle", press: () => visit(one.id) }],
      note: warning(),
    };
  },
  card(id) {
    const one = readings().find((r) => r.id === id), { name, place, reading, example, now } = one;
    return {
      name, low: true, note: reading ? "" : silent(), curve: reading && curve(one),
      rows: [["Ort", place], ...(reading ? [["Messung", example ? "erfunden, nur als Beispiel" : age(reading.at, now)], ["Niedrigster", centimeters(reading.low)], ["Höchster", centimeters(reading.high)]] : [])],
      foot: ["Das Schild steht nur auf der Karte. ", ...warning()],
    };
  },
  entries: () => Object.entries(GAUGES).map(([id, { name, at: [lat, lon] }]) => ({ name: `Pegel ${name}`, kind: "Messstelle", inside: id, lat, lon })),
  visit: (city, id, room) => { const { sign } = GAUGES[id]; return { pose: standing({ ...sign, facing: (sign.facing + 180) % 360, high: TALL, ground: city.knoll(sign.at) }, room(), 9), choose: () => city.pillars({ choose: id }) }; },
  onPhoto: () => ({ theme: "Wasserstand", credit: readings()[0].example ? EXAMPLE : "Eigener Sensor" }),
};
