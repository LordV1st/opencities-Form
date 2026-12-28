// Heavy rain: how deep the water would stand on the ground, from the federal maps, and one evening of real rain, from the radar.
import { TAP, number } from "../bau.js";
import { timeOf } from "../licht.js";

/** The rains that the maps were calculated for, from none to the heaviest. The place in the list is the level for `city.flood`. */
const RAINS = [
  { name: "Trocken", text: "Der Regler lässt es regnen. Dann steht das Wasser dort, wo es nach den Karten des Bundes zusammenläuft." },
  { name: "Jahrhundertregen", text: "So viel Regen in einer Stunde, wie hier rechnerisch nur einmal in hundert Jahren fällt." },
  { name: "90 mm pro Stunde", short: "90 mm", text: "90 Liter auf jeden Quadratmeter in einer Stunde, etwa doppelt so viel wie beim Jahrhundertregen." },
];
/** The classes of the maps, from the shallowest that they show, in the colors of the maps. */
const DEEP = [["#ccecff", "ab 10 cm"], ["#99ccff", "ab 30 cm"], ["#6e99ff", "ab 50 cm"], ["#3d66ff", "ab 1 m"], ["#0033cc", "ab 2 m"], ["#08306b", "ab 4 m"]];
const STANDS = ["unter 10 cm", "10 bis 30 cm", "30 bis 50 cm", "50 cm bis 1 m", "1 bis 2 m", "2 bis 4 m", "über 4 m"];

/**
 * The evening of 10 August 2015, by the radar of the Deutscher Wetterdienst (RADKLIM 2017.002, YW): how much fell in every five minutes, in
 * millimeters, in the middle of the town and where most of it fell, about four kilometers north of there. Both are one square kilometer.
 */
export const EVENING = {
  from: Date.UTC(2015, 7, 10, 17, 50), minutes: 5,
  town: [0, 0.12, 1.38, 2.97, 0.48, 0.7, 2.61, 2.12, 2.48, 2.85, 5.22, 3.51, 4.25, 3.67, 4.7, 1.9, 3.64, 3.99, 0.94, 1.53, 2.05, 0.46, 1.68, 1.83, 3.69, 2.91, 1.09, 3.13, 1.59, 0.42, 0.9, 4.07, 4.43, 2.31, 1.54, 0.86, 0.63, 0.71, 0.4, 0.26, 0.26, 0.34, 0.32, 0.27, 0.34, 0.25, 0.2, 0.37],
  north: [0, 0, 0.02, 5.57, 2.64, 0.52, 0.78, 1.43, 1.82, 1.8, 7.53, 3.75, 3.51, 1.49, 3.94, 6.21, 1.98, 0.74, 7.01, 4.17, 4.37, 1.59, 3.91, 6.4, 3.55, 2.8, 9.24, 2.88, 0.58, 2.15, 2.79, 1.46, 2.65, 4.19, 2.31, 1.95, 0.67, 0.38, 0.66, 0.72, 0.22, 0.24, 0.46, 0.26, 0.13, 0.25, 0.18, 0.27],
};
/** What falls here in four hours once in a hundred years, in millimeters, from the tables of the Deutscher Wetterdienst (KOSTRA-DWD-2020). */
const CENTURY = 58;
/** How long the evening takes on the map, in milliseconds. */
const LASTS = 40_000, LAST = EVENING.town.length;
/** 19:50 in summer, when it began. */
const BEGAN = 19 * 60 + 50;
const sum = (list, many) => list.slice(0, many).reduce((a, b) => a + b, 0);

/** The evening after so many steps: the time, what fell until then in millimeters, and the sky for `sky`. */
export function eveningAt(step) {
  const rate = (EVENING.town[Math.min(step, LAST - 1)] * 60) / EVENING.minutes;
  return {
    clock: timeOf(BEGAN + step * EVENING.minutes), town: sum(EVENING.town, step), north: sum(EVENING.north, step),
    when: EVENING.from + step * EVENING.minutes * 60_000,
    // How cloudy it was, nobody knows any more, so the sky is closed as it is in every rain.
    air: { clouds: 1, rain: step < LAST ? rate : 0 },
  };
}

let level = 1, /** How far the evening is, or null when it isn't on. */ step = null, runs = false, timer = 0, page = null;
/** During the evening the ground stays dry. Without its files there is no water, and then the page says so as soon as someone turns the theme on. */
const soak = (city) => { page?.refresh(); city.flood({ level: step === null ? level : 0 }).catch(() => {}); };
/** What the sheet shows about the evening. */
const glass = () => { const { clock, town, north } = eveningAt(step); return { title: "10. August 2015", shown: clock, line: { at: CENTURY, name: "Jahrhundertregen in vier Stunden" }, most: 120, columns: [{ name: "Innenstadt", value: town }, { name: "Bei Lette", value: north }] }; };
const paint = (city) => { const { when, air, clock } = eveningAt(step); page.sky({ when, air, name: `10. August 2015 · ${clock} Uhr`, taken: () => stop(city) }); page.pour(glass()); };
const tick = (city) => {
  // Nobody misses the rain while they look at another page.
  if (!document.hidden) { step++; paint(city); }
  if (step >= LAST) { runs = false; page.refresh(); return; }
  timer = setTimeout(tick, LASTS / LAST, city);
};
const play = (city, from) => { clearTimeout(timer); step = from; runs = true; soak(city); paint(city); timer = setTimeout(tick, LASTS / LAST, city); };
const hold = () => { clearTimeout(timer); runs = false; page.refresh(); };
/** Gives the light and the weather back, and the water of the slider. */
const end = () => { clearTimeout(timer); runs = false; if (step === null) return; step = null; page.sky(null); };
const stop = (city) => { end(); soak(city); };

const evening = (city) => {
  const over = step >= LAST, { town, north } = eveningAt(step);
  return {
    gauge: { ...glass(), button: over ? { label: "Noch einmal", icon: "i-turn", press: () => play(city, 0) } : runs ? { label: "Anhalten", icon: "i-pause", press: hold } : { label: "Weiter", icon: "i-play", press: () => play(city, step) } },
    buttons: [{ name: "Zurück zum Regler", press: () => stop(city) }],
    text: over
      ? `Laut Radar fielen in vier Stunden ${number(town)} Liter auf jeden Quadratmeter der Innenstadt und ${number(north)} Liter bei Lette. Einmal in hundert Jahren sind es hier rechnerisch ${CENTURY}.`
      : "",
    note: `${over ? "" : "So viel Regen fiel laut Radar an diesem Abend. Vier Stunden dauern hier 40 Sekunden. "}Wo damals Wasser stand, ist uns nicht bekannt. Deshalb zeigt die Karte nur den Regen.`,
  };
};

export const regen = {
  id: "regen", name: "Starkregen", short: "Starkregen", group: "energie", icon: "i-flood", color: "#2b5fb3",
  line: "Wo sich das Wasser sammelt", words: ["Überschwemmung", "Überflutung", "Hochwasser", "Unwetter", "Wolkenbruch", "Jahrhundertregen", "Regen", "Wassertiefe", "2015"], layer: "city", taps: "onFlood", stays: true,
  on(city) { level = 1; step = null; return city.flood({ level }); },
  off(city) { end(); void city.flood({ level: 0 }).catch(() => {}); },
  near: ({ within, distance }) => (distance > 250 && distance < 3500 ? within("Straße") / 45 : 0),
  over: ({ above }) => above(1100),
  panel(city, helpers) {
    page = helpers;
    if (step !== null) return evening(city);
    return {
      slider: { label: "Regen", ways: ["Weniger Regen", "Mehr Regen"], steps: RAINS, at: level, change: (to) => { level = to; soak(city); }, marks: RAINS.map(({ name, short = name }, at) => ({ at, name: short })) },
      text: RAINS[level].text,
      swatches: DEEP.map(([color, name]) => ({ color, name })),
      buttons: [{ name: "10. August 2015 ablaufen lassen", icon: "i-rain", press: () => play(city, 0) }],
      note: level ? `Zum Nachsehen die Stelle ${TAP}. Berechnet ist das Wasser ohne Kanalisation. Es ist eine erste Orientierung und sagt nichts über ein einzelnes Haus oder Grundstück.` : "",
    };
  },
  /** How deep it is comes from one of the pictures, which may still be loading. */
  find: async ({ depth }) => ({ depth: await depth.catch(() => null) }),
  card: ({ depth }) => ({
    name: depth === null ? "Wassertiefe unbekannt" : `Wasser ${STANDS[depth]} hoch`, note: depth === null ? "Sie konnte nicht geladen werden. Bitte noch einmal versuchen." : depth ? "Höchster berechneter Stand an dieser Stelle." : "Die Karte zeigt Wasser erst ab 10 cm.",
    rows: [["Regen", RAINS[level].name]],
    foot: "Eine erste Orientierung ohne Kanalisation. Für ein einzelnes Haus oder Grundstück reicht sie nicht aus.",
  }),
};
