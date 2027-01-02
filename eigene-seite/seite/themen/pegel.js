// What our own sensors measure right now: how high the water stands, what the weather is like and how wet the soil is. The numbers come only
// while someone looks at the theme.
import { link, make, number, signed } from "../bau.js";
import { apart, standing } from "../blick.js";
import { age, clock } from "../laden.js";
import { centimeters, degreesIn, fromWhen, GAUGES, mainIn, millimeters, percentOf, signOf, SOURCE, SPAN, STALE, trendOf, valuesOf, windFrom } from "../pegel.js";
import { BLUE, iconOf, sensors, valueOf } from "../sensoren.js";

/** How often the end of the line moves on, in milliseconds. */
const STEP = 300_000, EXAMPLE = "Beispielwerte, nicht gemessen.", GAPS = "Zeitweise konnte der Sensor nichts messen.", { readings } = sensors;
/** Hears new numbers while the theme is on. */
let tell = () => {};

/** How tall the device of each kind is on the map, in meters. Most are a little larger than in reality, so that people can tell what they are. On a roof the mast is shorter. The one in the pond stands on its bed. */
const TALL = { tank: 2.1, stream: 2.7, weather: 2.9, soil: 1.9 }, tallOf = ({ kind, up }) => (up > 0 ? 2.2 : TALL[kind]);
/** What stands on the plate of a device: the number that matters most there, below it what it is, or the wind at a weather station, and from when it is once that was a while ago. The plate has room for one time only, so a wind from another time stays off it. */
const onPlate = ({ reading, example }) => {
  const [first, ...more] = reading && !reading.old ? valuesOf(reading) : [], wind = more.find(({ what, from }) => what === "Wind" && from === first.from);
  if (!first) return { text: "–", below: "kein Wert" };
  return { text: reading.level === undefined ? first.text : mainIn(reading), below: reading.level === undefined ? (wind ? `Wind ${wind.text}` : first.what) : reading.word, note: example ? "Beispiel" : first.from };
};
/** What moves on a device: the cups and the vane with the wind, and the water in the glass over the cistern. */
const moved = ({ reading }) => (reading?.wind && !reading.wind.old ? { wind: reading.wind } : reading?.filled !== undefined && !reading.old ? { filled: reading.filled / 100 } : {});
/** The small signs that keep their size, and the device at each place with its number. They stand there before the first answer, so that whoever comes to one can open its card. */
const paint = (city) => { sensors.draw(city); return city.pillars({ instruments: readings().map((one) => ({ id: one.id, kind: one.kind, ...signOf(one), tall: tallOf(one), name: one.name, ...onPlate(one), ...moved(one) })) }); };

/** What every line of a place has: its end, how far it goes back and over which silence it goes on. */
const frameOf = ({ now, stale = STALE }) => ({ now, to: Math.ceil(now / STEP) * STEP, span: SPAN, gap: stale, color: BLUE });
/** Over which time the numbers go: a whole day, or since the first of them. */
const overTime = ({ since }) => (since ? `seit ${clock(since)} Uhr` : "in 24 Stunden");
/** The words beside the number over a line. */
const titled = ({ example }, old, ...words) => (example ? EXAMPLE : old ? "Kein aktueller Wert" : words.filter(Boolean).join(", "));
/** The last day of the water or the soil as a line, for the page and the card. */
function curve(one) {
  const { kind, reading, full } = one, { unit, old, day } = reading, line = { ...frameOf(one), shown: mainIn(reading) ?? "–" };
  if (reading.filled !== undefined) return { ...line, title: titled(one, old, reading.word, fromWhen(reading)), unit: "%", scale: [0, 100], points: day.map(([t, n]) => [t, n === null ? null : percentOf(n, full)]) };
  return { ...line, title: titled(one, old, reading.word || trendOf(reading), fromWhen(reading)), unit, points: day };
}
/** The ends of a scale around some numbers, for lines that would look flat otherwise. Its middle is a whole number too. */
const around = (points, step) => { const all = points.map(([, n]) => n), from = Math.floor(Math.min(...all) / step) * step; return [from, from + Math.max(1, Math.ceil((Math.max(...all) - from) / (2 * step))) * 2 * step]; };
/** Everything that a weather station measures, what matters most first. Each has a `name`, its number as `value` with its `unit`, a `note` and its last day as `curve`. */
function measured(one) {
  const { air, rain, wind } = one.reading, frame = frameOf(one);
  const it = (id, name, { old }, value, note, line) => ({ id, name, ...(old || value === null ? { value: "–" } : { value, unit: line.unit }), note: old ? "kein Wert" : note, curve: { ...frame, shown: old ? "–" : `${value} ${line.unit}`, ...line, title: titled(one, old, line.title) } });
  const ofAir = (id, name, place, unit, { digits = 0, where = "", ...line } = {}) => {
    const points = (air?.day ?? []).map(([t, all]) => [t, all[place]]).filter(([, n]) => n !== null), all = points.map(([, n]) => n), last = air?.day.at(-1)[1][place] ?? null, words = (n) => signed(n, digits);
    // One that the last message left out has no number of right now.
    return points.length ? [it(id, name, { old: air.old || last === null }, words(last), fromWhen(air), { title: `${where}${[...new Set([Math.min(...all), Math.max(...all)].map(words))].join(" bis ")} ${unit} ${overTime(air)}`, unit, digits, points, ...line, ...(line.step && { scale: around(points, line.step) }) })] : [];
  };
  return [
    ...ofAir("temperature", "Temperatur", 0, "°C", { digits: 1, step: 5 }),
    ...(rain ? [it("rain", "Regen", rain, rain.hour === null ? null : number(rain.hour, 1), rain.late ? `Stunde bis ${fromWhen(rain)}` : "letzte Stunde", { shown: millimeters(rain.day), title: overTime(rain), unit: "mm", digits: 1, bars: 3_600_000, scale: [0, around([[0, 0], ...rain.hours], 1)[1]], points: rain.hours })] : []),
    ...(wind ? [{ ...it("wind", "Wind", wind, number(wind.speed), [windFrom(wind), fromWhen(wind)].filter(Boolean).join(", "), { title: `Böen bis ${number(wind.gust)}, stärkste ${wind.since ? overTime(wind) : "des Tages"} ${number(wind.most)} km/h`, unit: "km/h", points: wind.day }), ...(!wind.old && wind.speed >= 1 && { heading: wind.from + 180 }) }] : []),
    ...ofAir("humidity", "Luftfeuchte", 1, "%", { scale: [0, 100] }),
    ...ofAir("pressure", "Luftdruck", 2, "hPa", { where: "auf dieser Höhe, ", step: 5 }),
    ...ofAir("sun", "Sonne", 3, "W/m²"),
  ];
}
/** Which of them people look at. It stays for the next station, so that they can compare the two. */
let looked = "temperature";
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
/** Who is to be thanked for the numbers, on a line of its own, unless they are made up. */
const sourced = ({ example }) => (example ? [] : [make("br"), `${SOURCE}.`]);
/** The numbers of a place in rows, for its card. */
function rowsOf({ reading }) {
  const inUnit = (n) => `${number(n)} ${reading.unit}`, gaps = reading.gaps ? [["Lücken", GAPS]] : [];
  if (reading.level === undefined) return [];
  if (reading.rose) return [["Schwankung", `${centimeters(reading.high - reading.low)} in dieser Zeit`], ["Wassertiefe", "nicht gemessen, die Zahl sagt nur, wie das Wasser gestiegen oder gefallen ist"], ...gaps];
  return [...(reading.filled !== undefined && !reading.old ? [["Wasser", `${centimeters(reading.level)} hoch, rund ${number(reading.liters)} Liter`]] : []), ["Niedrigster", inUnit(reading.low)], ["Höchster", inUnit(reading.high)], ...(reading.since ? [["Verlauf", `erst ${overTime(reading)}`]] : []), ...gaps];
}

export const pegel = {
  id: "pegel", name: "Sensoren", group: "natur", icon: "i-gauge", color: BLUE,
  line: "Wasserstand, Wetter und Bodenfeuchte", words: ["Wasserstand", "Pegel", "Pegelstand", "Pegelsensor", "Sensor", "Messstelle", "Messstellen", "Mühlenteich", "Axtbach", "Bach", "Hochwasser", "Zisterne", "Füllstand", "Regenwasser", "Temperatur", "Luftdruck", "Luftfeuchte", "Regen", "Regenmesser", "Niederschlag", "Wind", "Windmesser", "Wetterstation", "Feuerwehr", "Bodenfeuchte", "Klimabäume", "Bäume gießen"], layer: "city", taps: ["onPillar", "onReading"], live: "pegel", stays: true,
  start(city, refresh) { tell = () => { void paint(city); refresh(); }; },
  on(city) { sensors.use(tell); sensors.want(city, "theme", true); return paint(city); },
  off(city) { sensors.leave(tell); sensors.want(city, "theme", false); void city.pillars({ list: null }); },
  near: ({ count, distance }) => (distance < 400 && count(Object.values(GAUGES), 120) ? 0.7 : 0),
  // The page begins with the first one, so the map shows that one too.
  over: ({ near }) => ({ ...near([Object.values(GAUGES)[0].at], 45, 1, 0.5), lift: 2 }),
  panel(city, { visit }) {
    const all = readings(), [one] = all, { name, reading, example, now } = one, { loading, failed } = sensors.state;
    const rest = { items: [{ head: "Alle Sensoren" }, ...all.map((o) => ({ color: BLUE, name: o.name, line: o.never ? "Noch kein Messwert" : valueOf(o), press: () => visit(o.id) }))], note: ["Jeder Wert gilt nur für seine Stelle. Geprüft hat ihn niemand.", ...sourced(one)] };
    // The list says by itself which place has no number.
    if (!reading) return { text: loading || failed ? silent(one) : "", ...rest };
    return {
      curve: curve(one),
      text: `${example ? `${EXAMPLE} So könnte ${name} aussehen.` : `${name}. Messung ${age(reading.at, now)}.`} ${reading.since ? `Seit ${clock(reading.since)} Uhr` : "In den letzten 24 Stunden"} stand das Wasser ${between(reading)}.${reading.gaps ? ` ${GAPS}` : ""}`,
      buttons: [{ name: "Zum Sensor", press: () => visit(one.id) }],
      ...rest,
    };
  },
  card(id, city, { visit, refresh }) {
    const one = readings().find((r) => r.id === id), { name, place, reading, example, now } = one, all = reading && reading.level === undefined ? measured(one) : [], shown = all.find((it) => it.id === looked) ?? all[0];
    const { at, distance } = city.gaze().goal, leads = distance > 40 ? "Heranzoomen" : apart(at, one.at) > 20 ? "Zum Sensor" : null;
    return {
      name, icon: iconOf(one), low: true, note: reading ? "" : silent(one), values: all.map((it) => ({ ...it, pressed: it === shown, press: () => { looked = it.id; refresh(); } })), curve: shown?.curve ?? (reading?.level === undefined ? undefined : curve(one)),
      rows: [["Ort", place], ...(reading ? [["Messung", example ? "erfunden, nur als Beispiel" : age(reading.at, now)], ...rowsOf(one)] : [])],
      // Whoever tapped the sign over the map may still be far away, or close to another sensor.
      more: leads ? [{ name: leads, press: () => visit(id) }] : [],
      foot: ["Das Gerät ist für die Karte nachgebaut und etwas größer als in echt. ", ...warning(one), ...sourced(one)],
    };
  },
  entries: () => Object.entries(GAUGES).map(([id, { name, kind, at: [lat, lon] }]) => ({ name: kind === "stream" ? `Pegel ${name}` : name, kind: "Sensor", inside: id, lat, lon })),
  // Of the one in the pond, people look at what is above the edge of the water. They look down a little more, because from close above the water the map cuts off what is nearest.
  visit: (city, id, room) => { const sign = signOf(GAUGES[id]); return { pose: { ...standing({ ...sign, facing: (sign.facing + 180) % 360, high: tallOf(GAUGES[id]) + Math.min(0, sign.up), ground: city.knoll(sign.at) + Math.max(0, sign.up) }, room(), 9), ...(sign.up < 0 && { rise: 0.3 }) }, choose: () => city.pillars({ choose: id }) }; },
  onPhoto: () => ({ theme: "Sensoren", credit: readings()[0].example ? EXAMPLE : SOURCE }),
};
