import { lazy, number, TAP, upright } from "../bau.js";
import { clock } from "../laden.js";
import { lineOf, shownOf, streamsOf, TIMES, viewTo, WAYS, wordsOf } from "../pendler.js";

const wanted = lazy(() => import("../../pendler.json", { with: { type: "json" } }).then((file) => file.default)), roads = lazy(() => import("../../pendlerwege.json", { with: { type: "json" } }).then((file) => file.default));
let /** The numbers, once they are here. */ file = null, on = false, /** Which of TIMES the map shows. */ time = TIMES[0], page = null, /** The place whose card was open last. */ open = null;

/** Brings the light of the chosen time. */
const shine = () => { const { icon, when } = time; page?.sky({ when, air: { clouds: 0.25 }, name: `Novembertag · ${clock(when)} Uhr`, icon, taken: () => page.sky(null) }); };

const placeOf = (name) => file.places.find((p) => p.name === name);

/** Who comes to Oelde for work and who leaves, as one light for each person. The atlas only counts them. It knows no time and no road, so the lights take the fastest one. */
export const pendler = {
  id: "pendler", name: "Morgens um 7", group: "stadt", icon: "i-commute", color: "#8f4a00",
  line: "Wer zur Arbeit kommt und wer hinausfährt", words: ["Pendler", "Pendeln", "Einpendler", "Auspendler", "Berufsverkehr", "Arbeit", "Arbeitsweg", "Arbeitsplätze", "Beschäftigte", "Nachbarorte"], layer: "city", taps: "onStream",
  async on(city) {
    on = true;
    const [people, ways] = await Promise.all([wanted(), roads()]);
    file = people;
    if (!on) return;
    await city.streams({ show: streamsOf(file, ways), back: time.back });
    if (on) shine();
  },
  off(city) { on = false; time = TIMES[0]; open = null; void city.streams({ show: null }); },
  near: ({ distance }) => (distance > 7000 ? 0.55 : 0),
  // The largest streams go east and southwest. So a wide screen has them on both sides, and a phone at the top and at the bottom.
  over: () => (upright() ? { at: [51.815, 8.122], facing: 60, distance: 29_500, rise: 0.68, lift: 5 } : { at: KARTE.center, facing: 332, distance: 25_000, rise: 0.7, lift: 5 }),
  panel(city, helpers) {
    page = helpers;
    if (!file) return { none: true, text: "Die Pendlerzahlen werden geladen …" };
    const show = (next) => { if (next === time) return; time = next; void city.streams({ back: time.back }); shine(); page.refresh(); };
    return {
      choices: TIMES.map((it) => ({ name: it.name, icon: it.icon, pressed: it === time, press: () => show(it) })),
      swatches: Object.keys(WAYS).map((way) => ({ color: WAYS[way].color, name: `${number(file[way])} ${time.do[way]}` })),
      text: `${time.says} Ihre Straßen kennt niemand. Die Lichter nehmen den schnellsten Weg mit dem Auto.`,
      items: [{ head: "Woher und wohin" }, ...file.places.map((p) => ({ color: WAYS.in.color, slice: { color: WAYS.out.color, part: p.out / (p.in + p.out) }, name: p.name, line: lineOf(p), press: () => page.visit(p.name) }))],
      note: `Je breiter eine Linie leuchtet, desto mehr Menschen nehmen sie. Für die Zahlen eines Orts seinen Namen oder die Lichter ${TAP}. Zu sehen sind die ${number(shownOf(file))} Menschen, deren Ort der Pendleratlas nennt. Zahlen von ${file.year}.`,
    };
  },
  onPhoto: () => ({ theme: "Pendler: orange arbeitet in Oelde, blau wohnt hier", credit: "Pendleratlas: Statistische Ämter der Länder, dl-de/by-2-0" }),
  now: () => time.name,
  find: (id) => (open = placeOf(id)),
  card: (p) => ({ ...wordsOf(file, p, KARTE.center), low: true }),
  entries: async () => (await wanted()).places.map(({ name }) => ({ name: `Pendler ${name}`, kind: "Pendler", inside: name })),
  visit: (city, id) => ({ pose: viewTo(KARTE.center, placeOf(id).at, upright()), choose: () => void city.streams({ choose: id }) }),
  more: "Nächster Ort",
  /** From the one with the most people to the one with the fewest. */
  next(city) { if (!file) return null; const { places } = file; return this.visit(city, places[(places.indexOf(open) + 1) % places.length].name); },
};
