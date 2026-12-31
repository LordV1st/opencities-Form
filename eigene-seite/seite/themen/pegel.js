// What our own sensors measure right now: how high the water stands, what the weather is like and how wet the soil is. The numbers come only
// while someone looks at the theme.
import { link, number } from "../bau.js";
import { standing } from "../blick.js";
import { age, clock } from "../laden.js";
import { centimeters, degreesIn, GAUGES, mainIn, mainOf, millimeters, percentOf, signOf, SPAN, STALE, trendOf, windIn } from "../pegel.js";
import { BLUE, sensors, valueOf } from "../sensoren.js";

/** How tall and how wide the sign of a place is, in meters, and how often the end of the line moves on, in milliseconds. */
const TALL = 2.2, WIDE = 0.8, STEP = 300_000, EXAMPLE = "Beispielwerte, nicht gemessen.", GAPS = "Zeitweise konnte der Sensor nichts messen.", { readings } = sensors;
/** Hears new numbers while the theme is on. */
let tell = () => {};

/** What stands on a sign: the number that matters most there. */
const onSign = ({ reading, example }) => {
  const main = reading && mainOf(reading);
  if (!main) return { text: "–" };
  const words = reading.rose ? mainIn(reading) : `${main[1]} ${reading.word ?? ""}`.trim();
  return { ...(!reading.rose && { number: Math.round(main[0]) }), text: example ? `${words}, Beispiel` : words };
};
/** The small signs that keep their size, and the ones beside each place with its number while it is a current one. They stand there before the first answer, so that whoever comes to one can open its card. */
const paint = (city) => { sensors.signs(city, "theme", true); return city.pillars({ list: readings().map((one) => ({ id: one.id, ...signOf(one), tall: TALL, wide: WIDE, color: BLUE, name: one.name, ...onSign(one) })) }); };

/** The last day as a line, for the page and the card: the water, the soil or the wind. Nothing when a place has no number for it. */
function curve({ kind, reading, example, now, full, stale = STALE }) {
  const { wind, unit } = reading, shown = mainIn(reading) ?? "–", frame = { now, to: Math.ceil(now / STEP) * STEP, span: SPAN, gap: stale, color: BLUE }, title = (old, words) => (example ? EXAMPLE : old ? "Kein aktueller Wert" : words);
  if (reading.filled !== undefined) return { ...frame, title: title(reading.old, reading.word), shown, unit: "%", scale: [0, 100], points: reading.day.map(([t, n]) => [t, n === null ? null : percentOf(n, full)]) };
  if (reading.level !== undefined) return { ...frame, title: title(reading.old, kind === "soil" ? "Wasser im Boden" : reading.rose ? reading.word : trendOf(reading)), shown, unit, points: reading.day };
  return wind && { ...frame, title: title(wind.old, `Wind, Böen bis ${number(wind.gust)} km/h`), shown, unit: "km/h", points: wind.day };
}
/** Between which heights the water stood, or at which one. */
const between = ({ low, high }) => { const [from, to] = [low, high].map(centimeters); return from === to ? `bei ${from}` : `zwischen ${from} und ${to}`; };
const silent = ({ never }) => (sensors.state.loading ? "Die Messwerte werden abgefragt …" : sensors.state.failed ? "Die Messwerte lassen sich gerade nicht abrufen." : never ? "Noch kein Messwert." : "Seit einem Tag gibt es keinen brauchbaren Messwert.");
/** What stands below the numbers wherever they show. */
const warning = ({ kind }) => ({
  stream: () => ["Der Wert gilt nur für diese Stelle und ist keine Hochwasserwarnung. Amtliche Pegel und Warnungen: ", link("hochwasserportal.nrw", "https://www.hochwasserportal.nrw/")],
  tank: () => ["Der Wert gilt nur für diese Zisterne. Geprüft hat ihn niemand."],
  soil: () => ["Der Wert gilt nur für den Boden an diesem Sensor. Geprüft hat ihn niemand."],
  weather: () => ["Die Werte gelten nur für diese Stelle und sind keine Wetterwarnung. Geprüft hat sie niemand."],
})[kind]();
/** The numbers of a place in rows, for its card. */
function rowsOf({ reading }) {
  const { air, rain, wind } = reading, inUnit = (n) => `${number(n)} ${reading.unit}`;
  if (reading.rose) return [["Schwankung", `${centimeters(reading.high - reading.low)} in dieser Zeit`], ["Wassertiefe", "nicht gemessen, die Zahl sagt nur, wie das Wasser gestiegen oder gefallen ist"], ...(reading.gaps ? [["Lücken", GAPS]] : [])];
  if (reading.level !== undefined) return [...(reading.filled !== undefined && !reading.old ? [["Wasser", `${centimeters(reading.level)} hoch, rund ${number(reading.liters)} Liter`]] : []), ["Niedrigster", inUnit(reading.low)], ["Höchster", inUnit(reading.high)], ...(reading.gaps ? [["Lücken", GAPS]] : [])];
  const known = (name, n, words) => (n === null ? [] : [[name, words]]);
  // Rain of a day that isn't whole yet says since when it was counted.
  return [...(!air ? [] : air.old ? [["Luft", "kein aktueller Wert"]] : [...known("Temperatur", air.degrees, degreesIn(air)), ...known("Luftfeuchte", air.humidity, `${number(air.humidity)} %`), ...known("Luftdruck", air.pressure, `${number(air.pressure)} hPa auf dieser Höhe`), ...known("Sonne", air.sun, `${number(air.sun)} Watt je Quadratmeter`)]), ...(wind ? [["Wind", wind.old ? "kein aktueller Wert" : windIn(wind)], ["Stärkste Bö", `${number(wind.most)} km/h in 24 Stunden`]] : []), ...(rain ? [["Regen", `${rain.old ? "kein aktueller Wert" : rain.hour === null ? "letzte Stunde unbekannt" : `${millimeters(rain.hour)} in der letzten Stunde`}, ${millimeters(rain.day)} ${rain.since ? `seit ${clock(rain.since)} Uhr` : "in 24 Stunden"}`]] : [])];
}

export const pegel = {
  id: "pegel", name: "Messstellen", group: "natur", icon: "i-gauge", color: BLUE,
  line: "Wasserstand, Wetter und Bodenfeuchte", words: ["Wasserstand", "Pegel", "Pegelstand", "Pegelsensor", "Sensor", "Sensoren", "Messstelle", "Mühlenteich", "Axtbach", "Bach", "Hochwasser", "Zisterne", "Füllstand", "Regenwasser", "Temperatur", "Luftdruck", "Luftfeuchte", "Regen", "Regenmesser", "Niederschlag", "Wind", "Windmesser", "Wetterstation", "Feuerwehr", "Bodenfeuchte", "Klimabäume", "Bäume gießen"], layer: "city", taps: ["onPillar", "onReading"], live: "pegel", stays: true,
  start(city, refresh) { tell = () => { void paint(city); refresh(); }; },
  on(city) { sensors.use(tell); return paint(city); },
  off(city) { sensors.leave(tell); sensors.signs(city, "theme", false); void city.pillars({ list: null }); },
  near: ({ count, distance }) => (distance < 400 && count(Object.values(GAUGES), 120) ? 0.7 : 0),
  // The page begins with the first one, so the map shows that one too.
  over: ({ near }) => ({ ...near([Object.values(GAUGES)[0].at], 45, 1, 0.5), lift: 2 }),
  panel(city, { visit }) {
    const all = readings(), [one] = all, { name, reading, example, now } = one, { loading, failed } = sensors.state;
    const rest = { items: [{ head: "Alle Messstellen" }, ...all.map((o) => ({ color: BLUE, name: o.name, line: o.never ? "Noch kein Messwert" : valueOf(o), press: () => visit(o.id) }))], note: ["Jeder Wert gilt nur für seine Stelle. Geprüft hat ihn niemand."] };
    // The list says by itself which place has no number.
    if (!reading) return { text: loading || failed ? silent(one) : "", ...rest };
    return {
      curve: curve(one),
      text: `${example ? `${EXAMPLE} So könnte ${name} aussehen.` : `${name}. Messung ${age(reading.at, now)}.`} In den letzten 24 Stunden stand das Wasser ${between(reading)}.${reading.gaps ? ` ${GAPS}` : ""}`,
      buttons: [{ name: "Zur Messstelle", press: () => visit(one.id) }],
      ...rest,
    };
  },
  card(id, city, { visit }) {
    const one = readings().find((r) => r.id === id), { name, place, reading, example, now } = one;
    return {
      name, low: true, note: reading ? "" : silent(one), curve: reading && curve(one),
      rows: [["Ort", place], ...(reading ? [["Messung", example ? "erfunden, nur als Beispiel" : age(reading.at, now)], ...rowsOf(one)] : [])],
      // Whoever tapped the sign over the map may still be far away.
      more: city.gaze().goal.distance > 40 ? [{ name: "Heranzoomen", press: () => visit(id) }] : [],
      foot: ["Das Schild steht nur auf der Karte. ", ...warning(one)],
    };
  },
  entries: () => Object.entries(GAUGES).map(([id, { name, kind, at: [lat, lon] }]) => ({ name: kind === "stream" ? `Pegel ${name}` : name, kind: "Messstelle", inside: id, lat, lon })),
  visit: (city, id, room) => { const sign = signOf(GAUGES[id]); return { pose: standing({ ...sign, facing: (sign.facing + 180) % 360, high: TALL, ground: city.knoll(sign.at) + sign.up }, room(), 9), choose: () => city.pillars({ choose: id }) }; },
  onPhoto: () => ({ theme: "Messstellen", credit: readings()[0].example ? EXAMPLE : "Eigene Sensoren" }),
};
