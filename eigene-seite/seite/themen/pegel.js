// How high the water stands right now, from our own gauges. The numbers come only while someone looks at the theme.
import { link } from "../bau.js";
import { standing } from "../blick.js";
import { age } from "../laden.js";
import { centimeters, GAUGES, SPAN, STALE, trendOf } from "../pegel.js";
import { BLUE, sensors, valueOf } from "../sensoren.js";

/** How tall and how wide the sign beside the water is, in meters, and how often the end of the line moves on, in milliseconds. */
const TALL = 2.2, WIDE = 0.8, STEP = 300_000, EXAMPLE = "Beispielwerte, nicht gemessen.", GAPS = "Zeitweise konnte der Sensor nichts messen.", { readings } = sensors;
/** Hears new numbers while the theme is on. */
let tell = () => {};

/** The signs beside the water, with the number of each gauge while it is a current one. They stand there before the first answer, so that whoever comes to one can open its card. */
const paint = (city) => city.pillars({ list: readings().map(({ id, name, sign, example, reading }) => ({ id, ...sign, tall: TALL, wide: WIDE, color: BLUE, name, ...(reading && !reading.old ? { number: Math.round(reading.level), text: example ? "cm, Beispiel" : "cm" } : { text: "–" }) })) });

/** The last day as a line, for the page and the card. */
const curve = ({ reading, example, now }) => ({ title: example ? EXAMPLE : reading.old ? "Kein aktueller Wert" : trendOf(reading), shown: reading.old ? "–" : centimeters(reading.level), unit: "cm", points: reading.day, now, to: Math.ceil(now / STEP) * STEP, span: SPAN, gap: STALE, color: BLUE });
const silent = () => (sensors.state.loading ? "Der Wasserstand wird abgefragt …" : sensors.state.failed ? "Der Wasserstand lässt sich gerade nicht abrufen." : "Seit einem Tag gibt es keinen brauchbaren Messwert.");
/** What stands below the numbers wherever they show. */
const warning = ({ tank }) => tank ? ["Der Wert gilt nur für diese Zisterne. Geprüft hat ihn niemand."] : ["Der Wert gilt nur für diese Stelle und ist keine Hochwasserwarnung. Amtliche Pegel und Warnungen: ", link("hochwasserportal.nrw", "https://www.hochwasserportal.nrw/")];

export const pegel = {
  id: "pegel", name: "Wasserstand", group: "natur", icon: "i-gauge", color: BLUE,
  line: "Axtbach und eine Zisterne", words: ["Pegel", "Pegelstand", "Pegelsensor", "Sensor", "Sensoren", "Messstelle", "Axtbach", "Bach", "Hochwasser", "Zisterne", "Füllstand", "Regenwasser"], layer: "city", taps: ["onPillar", "onReading"], live: "pegel", stays: true,
  start(city, refresh) { tell = () => { void paint(city); refresh(); }; },
  on(city) { sensors.use(tell); return paint(city); },
  off(city) { sensors.leave(tell); void city.pillars({ list: null }); },
  near: ({ count, distance }) => (distance < 400 && count(Object.values(GAUGES), 120) ? 0.7 : 0),
  over: ({ near }) => ({ ...near(Object.values(GAUGES).map((g) => g.at), 45, 1, 0.5), lift: 2 }),
  panel(city, { visit }) {
    const [one, ...others] = readings(), { name, reading, example, now } = one;
    const rest = { items: [{ head: "Weitere Messstellen" }, ...others.map((o) => ({ color: BLUE, name: o.name, line: valueOf(o), press: () => visit(o.id) }))], note: warning(one) };
    if (!reading) return { text: silent(), ...rest };
    return {
      curve: curve(one),
      text: `${example ? `${EXAMPLE} So könnte ${name} aussehen.` : `${name}. Messung ${age(reading.at, now)}.`} In den letzten 24 Stunden stand das Wasser zwischen ${centimeters(reading.low)} und ${centimeters(reading.high)}.${reading.gaps ? ` ${GAPS}` : ""}`,
      buttons: [{ name: "Zur Messstelle", press: () => visit(one.id) }],
      ...rest,
    };
  },
  card(id, city, { visit }) {
    const one = readings().find((r) => r.id === id), { name, place, reading, example, now } = one;
    return {
      name, low: true, note: reading ? "" : silent(), curve: reading && curve(one),
      rows: [["Ort", place], ...(reading ? [["Messung", example ? "erfunden, nur als Beispiel" : age(reading.at, now)], ["Niedrigster", centimeters(reading.low)], ["Höchster", centimeters(reading.high)], ...(reading.gaps ? [["Lücken", GAPS]] : [])] : [])],
      // Whoever tapped the sign over the map may still be far away.
      more: city.gaze().goal.distance > 40 ? [{ name: "Heranzoomen", press: () => visit(id) }] : [],
      foot: ["Das Schild steht nur auf der Karte. ", ...warning(one)],
    };
  },
  entries: () => Object.entries(GAUGES).map(([id, { name, tank, at: [lat, lon] }]) => ({ name: tank ? name : `Pegel ${name}`, kind: "Messstelle", inside: id, lat, lon })),
  visit: (city, id, room) => { const { sign } = GAUGES[id]; return { pose: standing({ ...sign, facing: (sign.facing + 180) % 360, high: TALL, ground: city.knoll(sign.at) }, room(), 9), choose: () => city.pillars({ choose: id }) }; },
  onPhoto: () => ({ theme: "Wasserstand", credit: readings()[0].example ? EXAMPLE : "Eigene Sensoren" }),
};
