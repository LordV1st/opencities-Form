// Heavy rain: how deep the water would stand on the ground and how fast it would flow, from the federal maps, and one evening of real rain, from the radar.
import { TAP, number } from "../bau.js";
import { clock } from "../laden.js";
import { STEP } from "../licht.js";

/** The rains that the maps were calculated for, from none to the heaviest. The place in the list is the level for `city.flood`. */
const RAINS = [
  { name: "Trocken", text: "Der Regler lässt es regnen. Dann steht das Wasser dort, wo es nach den Karten des Bundes zusammenläuft." },
  { name: "Jahrhundertregen", text: "So viel Regen in einer Stunde, wie hier rechnerisch nur einmal in hundert Jahren fällt." },
  { name: "90 mm pro Stunde", short: "90 mm", text: "90 Liter auf jeden Quadratmeter in einer Stunde, etwa doppelt so viel wie beim Jahrhundertregen." },
];
/** The classes of the maps, from the shallowest that they show, in the colors of the maps. */
const DEEP = [["#ccecff", "ab 10 cm"], ["#99ccff", "ab 30 cm"], ["#6e99ff", "ab 50 cm"], ["#3d66ff", "ab 1 m"], ["#0033cc", "ab 2 m"], ["#08306b", "ab 4 m"]];
const STANDS = ["unter 10 cm", "10 bis 30 cm", "30 bis 50 cm", "50 cm bis 1 m", "1 bis 2 m", "2 bis 4 m", "über 4 m"];
/** The classes of the speed, from the slowest on. */
const FLOWS = ["unter 0,2 m/s", "0,2 bis 0,5 m/s, also 1 bis 2 km/h", "0,5 bis 1 m/s, also 2 bis 4 km/h", "1 bis 2 m/s, also 4 bis 7 km/h", "über 2 m/s, also über 7 km/h"];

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
const sum = (list, many) => list.slice(0, many).reduce((a, b) => a + b, 0);

/** The evening after so many steps: the time, what fell until then in millimeters, and the sky for `sky`. */
export function eveningAt(step) {
  const at = (minutes) => EVENING.from + minutes * 60_000, minutes = step * EVENING.minutes;
  return {
    clock: clock(at(minutes)), town: sum(EVENING.town, step), north: sum(EVENING.north, step),
    // With each new sun the map draws all shadows again, so it moves as far at a time as with the slider for the time of day.
    when: at(Math.floor(minutes / STEP) * STEP),
    // How cloudy it was, nobody knows any more, so the sky is closed as it is in every rain. Its strength is in millimeters an hour.
    air: { clouds: 1, rain: ((EVENING.town[step] ?? 0) * 60) / EVENING.minutes },
  };
}

let level = 1, /** How far the evening is, or null when it isn't on. */ step = null, /** What moves it on, or 0 while it stands still. */ timer = 0, page = null, asked = 0, failed = false;
/** Brings the water of the slider to the map. During the evening the ground stays dry. The files may have to load again, and without them the slider goes back to dry ground, or it would promise water that isn't there. */
const soak = async (city, how) => {
  const mine = ++asked;
  failed = false;
  page?.refresh(how);
  try { await city.flood({ level: step === null ? level : 0 }); } catch (error) { console.error(error); if (mine === asked) { level = 0; failed = true; page.refresh(); } }
};
/** What the sheet shows about the evening. */
const glass = () => { const { clock, town, north } = eveningAt(step); return { title: "10. August 2015", shown: clock, line: { at: CENTURY, name: "Jahrhundertregen in vier Stunden" }, most: 120, columns: [{ name: "Innenstadt", value: town }, { name: "Bei Lette", value: north }] }; };
const paint = (city) => { const { when, air, clock } = eveningAt(step); page.sky({ when, air, icon: "i-rain", name: `10. August 2015 · ${clock} Uhr`, taken: () => stop(city) }); page.pour(glass()); };
const halt = () => { clearInterval(timer); timer = 0; };
const hold = () => { halt(); page.refresh(); };
const tick = (city) => {
  // Nobody misses the rain while they look at another page.
  if (document.hidden) return;
  step++; paint(city);
  if (step >= LAST) hold();
};
const play = (city, from) => { halt(); step = from; timer = setInterval(tick, LASTS / LAST, city); void soak(city, { top: true }); paint(city); };
/** Gives the light and the weather back, and the water of the slider. */
const stop = (city) => { halt(); step = null; page.sky(null); void soak(city, { top: true }); };

const evening = (city) => {
  const over = step >= LAST, { town, north } = eveningAt(step);
  return {
    gauge: { ...glass(), button: over ? { label: "Noch einmal", icon: "i-turn", press: () => play(city, 0) } : timer ? { label: "Anhalten", icon: "i-pause", press: hold } : { label: "Weiter", icon: "i-play", press: () => play(city, step) } },
    buttons: [{ name: "Zurück zum Regler", press: () => stop(city) }],
    text: over
      ? `Laut Radar fielen in vier Stunden ${number(town)} Liter auf jeden Quadratmeter der Innenstadt und ${number(north)} Liter bei Lette. Einmal in hundert Jahren sind es hier rechnerisch ${CENTURY}.`
      : "",
    note: `${over ? "" : "So viel Regen fiel laut Radar an diesem Abend. Vier Stunden dauern hier 40 Sekunden. "}Wo damals Wasser stand, ist uns nicht bekannt. Deshalb zeigt die Karte nur den Regen.`,
  };
};

export const regen = {
  id: "regen", name: "Starkregen", group: "natur", icon: "i-flood", color: "#2b5fb3",
  line: "Wo sich das Wasser sammelt", words: ["Überschwemmung", "Überflutung", "Hochwasser", "Unwetter", "Wolkenbruch", "Jahrhundertregen", "Regen", "Wassertiefe", "Strömung", "Fließgeschwindigkeit", "2015"], layer: "city", taps: "onFlood", stays: true,
  on(city) { asked++; failed = false; level = 1; step = null; return city.flood({ level }); },
  off(city) { asked++; halt(); step = null; void city.flood({ level: 0 }); },
  near: ({ within, distance }) => (distance > 250 && distance < 3500 ? within("Straße") / 45 : 0),
  over: ({ above }) => above(1100),
  /** Whoever gets a photo of the water sees no page beside it, so the photo itself says what the water is, and what it isn't. */
  onPhoto: () => (step !== null ? { theme: `10. August 2015, ${eveningAt(step).clock} Uhr`, credit: "Regen laut Radar: Deutscher Wetterdienst" }
    : level ? { theme: `Starkregen, ${RAINS[level].name}`, credit: "Berechnetes Wasser: © BKG (2026) dl-de/by-2-0, Hinweiskarte Starkregengefahren, vereinfacht, Fließrichtung geschätzt. Eine erste Orientierung, keine Auskunft über einzelne Häuser" } : {}),
  panel(city, helpers) {
    page = helpers;
    if (step !== null) return evening(city);
    return {
      slider: { label: "Regen", ways: ["Weniger Regen", "Mehr Regen"], steps: RAINS, at: level, change: (to) => { level = to; void soak(city); }, marks: RAINS.map(({ name, short = name }, at) => ({ at, name: short })) },
      text: failed ? "Das Wasser konnte nicht geladen werden. Bitte noch einmal versuchen." : `${RAINS[level].text}${level ? " Weiße Streifen treiben mit dem Wasser. Je schneller es fließt, desto mehr sind es." : ""}`,
      // On dry ground there is nothing for the colors to explain.
      swatches: level ? DEEP.map(([color, name]) => ({ color, name })) : undefined,
      buttons: [{ name: "10. August 2015 ablaufen lassen", icon: "i-rain", press: () => play(city, 0) }],
      note: level ? `Für Tiefe und Tempo die Stelle ${TAP}. Berechnet ist das Wasser ohne Kanalisation, und die Fließrichtung ist aus dem Gelände geschätzt. Das ist eine erste Orientierung und sagt nichts über ein einzelnes Haus oder Grundstück.` : "",
    };
  },
  /** How deep and how fast it is comes from one of the pictures, which may still be loading. It holds for the rain of this moment. */
  find: async ({ water }) => { const rain = level; return { rain, ...(await water.catch(() => ({ depth: null, speed: null }))) }; },
  card: ({ rain, depth, speed }) => ({
    name: depth === null ? "Wassertiefe unbekannt" : `Wasser ${STANDS[depth]} hoch`, note: depth === null ? "Sie konnte nicht geladen werden. Bitte noch einmal versuchen." : depth ? "Höchster berechneter Stand und schnellstes Wasser an dieser Stelle." : "Die Karte zeigt Wasser erst ab 10 cm.",
    rows: [["Regen", RAINS[rain].name], ...(speed === null ? [] : [["Tempo", FLOWS[speed]]])],
    foot: "Eine erste Orientierung ohne Kanalisation. Für ein einzelnes Haus oder Grundstück reicht sie nicht aus.",
  }),
};
