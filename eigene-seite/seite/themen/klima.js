import { number, TAP } from "../bau.js";
import { standing } from "../blick.js";
import { against, colorOf, decadesOf, degrees, GROUND, MARKET, meanOf, pillarsOf, placeOf, RADIUS, specialOf, spotOf, tellingOf, USUAL, yearsOf } from "../klima.js";

/** What people compare a year with, besides the usual years and the last ten: the oldest thirty. */
const EARLY = [1881, 1910];
/** Someone on foot starts this many meters before a pillar, and reads one that is no farther than this, the one closest to a spot some meters ahead of them. */
const BEFORE = 4.2, READS = 6, AHEAD = 3;
/** From here the low pillars of the cold years stand in front, and neither the church nor a house hides any. */
const FACING = 335;
let /** Every year and its pillar, once the file is here. */ years = null, pillars = null, /** The place of the chosen year in both. */ at = 0, on = false;
const wanted = () => import("../../klima.json", { with: { type: "json" } }).then(({ default: file }) => { years ??= yearsOf(file); pillars ??= pillarsOf(years); });
const between = ([from, to]) => `${from} bis ${to}`, late = () => [years.at(-1).year - 9, years.at(-1).year];
/** Marks the pillar of a year, and the year stands over it. */
const show = (city, to) => { at = to; void city.pillars({ mark: pillars[at].id }); };
/** Looks at a pillar from inside the ring, where nothing stands in front of it. All of it fits into the free part of the map. */
const facing = (city, { at: spot, way, tall, snow }, room) => standing({ at: spot, facing: way, high: tall + snow, ground: city.knoll(spot) }, room);

/** How warm each year was since 1881, as pillars on the market square. The numbers come from the grids of the weather service, so they are worked out from stations around and not measured here. */
export const klima = {
  id: "klima", name: "Klima seit 1881", short: "Klima", group: "energie", icon: "i-stripes", color: "#a3341f",
  line: "Für jedes Jahr eine Stele am Marktplatz", words: ["Klima", "Klimastreifen", "Klimawandel", "Erwärmung", "Jahresmittel", "Temperatur", "Wetter früher", "Hitze", "Heiße Tage", "Frost", "Schnee", "Regen", "Stelen"], layer: "city", taps: "onPillar",
  // Whoever starts to walk goes along the pillars.
  stays: true,
  async on(city) {
    on = true;
    await wanted();
    if (!on) return;
    at = years.length - 1;
    await city.pillars({ list: pillars, inlays: decadesOf(pillars, FACING) });
    if (on) show(city, at);
  },
  off(city) { on = false; void city.pillars({ list: null }); },
  near: ({ count, distance }) => (distance < 250 && count([{ at: MARKET }], 60) ? 0.6 : 0),
  over: ({ near }) => ({ ...near([0, 90, 180, 270].map((way) => spotOf(way)), 58, 4, 0.85), facing: FACING, lift: 2 }),
  // Inside the ring, right before the chosen pillar.
  front: () => pillars && { at: spotOf(pillars[at].way, RADIUS - BEFORE), facing: pillars[at].way },
  /** The pillar that a walker looks at steps toward them. */
  reads(city, me) {
    const { x, z } = me.at, way = me.facing(), all = city.pillarStatus()?.all ?? [], far = (p) => Math.hypot(p.x - x + Math.sin(way) * AHEAD, p.z - z + Math.cos(way) * AHEAD);
    const i = all.reduce((best, p, i) => (far(p) < far(all[best]) ? i : best), 0);
    if (!all[i] || Math.hypot(all[i].x - x, all[i].z - z) > READS) return false;
    if (i !== at) show(city, i);
    return true;
  },
  /** The year on the button below the search. */
  now: () => (years ? `Klima ${years[at].year}` : null),
  onPhoto: () => ({ theme: years ? `Klima seit ${years[0].year}: eine Stele je Jahr, blau kühl, rot warm` : "Klima seit 1881", credit: "Daten: Deutscher Wetterdienst, bearbeitet" }),
  panel(city, { refresh, visit }) {
    if (!years) return { text: "Die Jahre werden geladen …" };
    const { year, mean } = years[at], early = meanOf(years, "mean", ...EARLY), now = meanOf(years, "mean", ...late());
    return {
      slider: { label: "Jahr", steps: pillars, at, change: (to) => { show(city, to); refresh(); }, marks: [1881, 1920, 1960, 2000].map((y) => ({ at: y - years[0].year, name: String(y) })), track: pillars.map(({ color }, i) => ({ at: i, color })), ways: ["Ein Jahr früher", "Ein Jahr später"] },
      text: `${year} war ${against(mean, early)} das Mittel von ${between(EARLY)}. Damals waren ${degrees(early)} Grad üblich, von ${between(late())} waren es ${degrees(now)}.`,
      swatches: [8, 9, 10, 11].map((n) => ({ color: colorOf(n), name: `${n} Grad` })),
      // What there is to see on each of them, in the colors it has there.
      legend: [
        { color: colorOf(11), name: "Glasfelder: die zwölf Monate, unten Januar, oben Dezember. Rot war wärmer als üblich, Blau kälter" },
        { color: "#0d5296", name: "Wasser im Rohr: der Regen des Jahres, so hoch, wie er gefallen ist" },
        { color: "#e0a526", name: "Goldene Punkte: Tage ab 30 Grad, seit 1951" },
        { color: "#fff", name: "Schneehaube: je dicker, desto mehr Tage mit Schnee, seit 1951" },
      ],
      buttons: [{ name: `Zur Stele von ${year}`, press: () => visit(String(year)) }],
      items: [{ head: "Besondere Jahre" }, ...specialOf(years).map((s) => ({ color: s.color, name: `${s.year}: ${s.name}`, line: s.line, press: () => visit(String(s.year)) }))],
      note: `Jeder Meter Höhe steht für ein Grad im Jahresmittel, der Boden für ${GROUND} Grad. Für mehr zu einem Jahr seine Stele ${TAP}. „Loslaufen“ führt zu Fuß vor die Stele von ${year} und an allen Jahren entlang. Die Werte sind aus Wetterstationen ringsum berechnet und nicht in Oelde gemessen.`,
    };
  },
  /** The year that someone tapped is the one on the slider too. */
  find: (id) => years[(at = pillars.findIndex((p) => p.id === id))],
  card(one, city, { visit }) {
    const i = years.indexOf(one), { place, warm } = placeOf(years, one), spans = [USUAL, late()];
    const line = (name, kind, words, color) => ({ name, cells: [one[kind], ...spans.map((span) => meanOf(years, kind, ...span))].map((n) => (n === null ? null : { label: words(n), color: color?.(n) })) });
    return {
      name: pillars[i].name, low: true,
      note: `${against(one.mean, meanOf(years, "mean", ...EARLY))} das Mittel von ${between(EARLY)}. Platz ${place} der ${warm ? "wärmsten" : "kältesten"} Jahre.`.replace(/^s/, "S"),
      swings: { caption: `Die Monate, verglichen mit ${between(USUAL)}`, least: 6, list: one.months.map(({ name, mean, usual, off, color }) => ({ name: name[0], value: off, label: degrees(mean), color, says: `${name}: ${degrees(mean)} Grad, ${against(mean, usual)} üblich` })) },
      lines: tellingOf(years, one),
      table: { caption: "Das Jahr im Vergleich", head: [String(one.year), ...spans.map(([from, to]) => `${from}–${to}`)], lines: [
        line("Jahresmittel", "mean", (n) => `${degrees(n)}°`, colorOf), line("Tage ab 30 Grad", "hot", number), line("Tage mit Frost", "frost", number), line("Tage mit Schnee", "snow", number), line("Regen in mm", "rain", number),
      ] },
      foot: `${one.hot === null ? "Die Zahl der Tage ist erst ab 1951 bekannt. " : ""}Aus Wetterstationen ringsum berechnet, nicht in Oelde gemessen.`,
      beside: [years[i - 1], years[i + 1]].map((y) => y && { name: String(y.year), icon: y.year < one.year ? "i-back" : "i-next", press: () => visit(String(y.year)) }),
    };
  },
  visit: (city, id, room) => ({ pose: facing(city, pillars.find((p) => p.id === id), room()), choose: () => city.pillars({ choose: id }) }),
};
