import { number, TAP, upright } from "../bau.js";
import { against, colorOf, degrees, GROUND, MARKET, meanOf, pillarsOf, placeOf, specialOf, spotOf, yearsOf } from "../klima.js";

/** What people compare a year with: the oldest thirty years, the ones that the weather service calls usual, and the last ten. */
const EARLY = [1881, 1910], USUAL = [1961, 1990];
/** From here the low pillars of the cold years stand in front, and neither the church nor a house hides any. */
const FACING = 335;
let /** Every year and its pillar, once the file is here. */ years = null, pillars = null, /** The place of the chosen year in both. */ at = 0, on = false;
const wanted = () => import("../../klima.json", { with: { type: "json" } }).then(({ default: file }) => { years ??= yearsOf(file); pillars ??= pillarsOf(years); });
const between = ([from, to]) => `${from} bis ${to}`, late = () => [years.at(-1).year - 9, years.at(-1).year];
/** Marks the pillar of a year, and the year stands over it. */
const show = (city, to) => { at = to; void city.pillars({ mark: pillars[at].id }); };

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
    await city.pillars({ list: pillars });
    if (on) show(city, at);
  },
  off(city) { on = false; void city.pillars({ list: null }); },
  near: ({ count, distance }) => (distance < 250 && count([{ at: MARKET }], 60) ? 0.6 : 0),
  over: ({ near }) => ({ ...near([0, 90, 180, 270].map(spotOf), 58, 4, 0.85), facing: FACING, lift: 2 }),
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
      buttons: [{ name: `Zur Stele von ${year}`, press: () => visit(String(year)) }],
      items: [{ head: "Besondere Jahre" }, ...specialOf(years).map((s) => ({ color: s.color, name: `${s.year}: ${s.name}`, line: s.line, press: () => visit(String(s.year)) }))],
      note: `Jeder Meter Höhe steht für ein Grad im Jahresmittel, der Boden für ${GROUND} Grad. Für mehr zu einem Jahr seine Stele ${TAP}. „Loslaufen“ führt zu Fuß an allen ${years.length} Jahren entlang. Die Werte sind aus Wetterstationen ringsum berechnet und nicht in Oelde gemessen.`,
    };
  },
  /** The year that someone tapped is the one on the slider too. */
  find: (id) => years[(at = pillars.findIndex((p) => p.id === id))],
  card(one) {
    const { place, warm } = placeOf(years, one), spans = [USUAL, late()];
    const line = (name, kind, words, color) => ({ name, cells: [one[kind], ...spans.map((span) => meanOf(years, kind, ...span))].map((n) => (n === null ? null : { label: words(n), color: color?.(n) })) });
    return {
      name: pillars[years.indexOf(one)].name,
      note: `${against(one.mean, meanOf(years, "mean", ...EARLY))} das Mittel von ${between(EARLY)}. Platz ${place} der ${warm ? "wärmsten" : "kältesten"} Jahre.`.replace(/^s/, "S"),
      table: { caption: "Das Jahr im Vergleich", head: [String(one.year), ...spans.map(([from, to]) => `${from}–${to}`)], lines: [
        line("Jahresmittel", "mean", (n) => `${degrees(n)}°`, colorOf), line("Tage ab 30 Grad", "hot", number), line("Tage mit Frost", "frost", number), line("Tage mit Schnee", "snow", number), line("Regen in mm", "rain", number),
      ] },
      foot: `${one.hot === null ? "Die Zahl der Tage ist erst ab 1951 bekannt. " : ""}Aus Wetterstationen ringsum berechnet, nicht in Oelde gemessen.`,
    };
  },
  visit(city, id) {
    const { at: spot, way } = pillars.find((p) => p.id === id);
    // From inside the ring, where nothing stands in front of it. On a phone the card leaves only the top of the map free, so the view comes from higher up there and aims lower. From farther away, the trees across the square would hide it.
    return { pose: { at: spot, facing: way, lift: 2, ...(upright() ? { distance: 20, rise: 0.8, down: 0.45 } : { distance: 13, rise: 0.22 }) }, choose: () => city.pillars({ choose: id }) };
  },
};
