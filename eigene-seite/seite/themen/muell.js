import { dayOf, lazy, number, spanOf, TAP, together, upright } from "../bau.js";
import { BINS, datesOf, DISTRICTS, PARTS, rulesOf, soon, wholeDay } from "../muell.js";

let /** The calendar with its streets, and the tours, once they are here. */ file = null, tours = null, streets = [], on = false, /** The place of a district in DISTRICTS, or null for all. */ district = null, bin = "rest", /** How many dates further than the next one. */ later = 0, /** What looks at the tours while they go on. */ timer = 0, /** Counts the flights to a cart. */ flights = 0, page = null;
// `bauen.mjs` puts the map's center into KARTE.
const wanted = lazy(() => import("../../muell.json", { with: { type: "json" } }).then(({ default: it }) => { file = it; const [lat, lon] = KARTE.center; streets = file.places.map(([name, x, y, long, ...districts]) => ({ name, districts, long, at: [lat + y / 111320, lon + x / (111320 * Math.cos((lat * Math.PI) / 180))] })); }));
/** The tours are ten times as large, so whoever only searches never loads them. */
const driven = lazy(() => import("../../muell-fahrten.json", { with: { type: "json" } }).then(({ default: it }) => { tours = it; }));
const calm = () => Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches), today = () => dayOf(Date.now()), called = (d) => `Bezirk ${DISTRICTS[d]}`;
/** The date that the tours stand for, or nothing once the year of the calendar is over. */
const dates = () => datesOf(file, bin, today(), district === null ? null : DISTRICTS[district]), now = () => dates()[later];
/** The districts whose carts are out: the chosen one, or everyone who has their turn on that day. */
const out = () => (district !== null ? [district] : now()?.districts.map((d) => DISTRICTS.indexOf(d)) ?? DISTRICTS.map((_, d) => d));
/** Streets that still wait are white in a district of its own, and in the color of their district among the others. */
const lay = (city) => city.rounds({ show: { file: tours, bin: BINS[bin].color, run: out(), colors: PARTS.map(({ color }, d) => (district === null ? color : d === district ? "#ffffff" : null)) } });
const sums = ({ carts }) => carts.reduce(([a, b], c) => [a + c.emptied, b + c.bins], [0, 0]);
/** The panel only changes with every percent, and close by one of them takes minutes. */
const watch = (city) => {
  let last = "";
  clearInterval(timer);
  timer = setInterval(() => {
    const at = city.roundStatus();
    if (!at || document.hidden) return;
    const [done, all] = sums(at), now = [at.playing, Math.floor((at.at / at.long) * 100), Math.floor((done / all) * 100)].join();
    if (now !== last) page?.refresh();
    last = now;
    if (!at.playing) clearInterval(timer);
  }, 400);
};
const play = async (city, more = {}) => { await city.rounds({ play: true, ...more }); if (on) { watch(city); page?.refresh(); } };
/** Shows other tours from their start. */
const show = async (city, next) => { ({ district = district, bin = bin, later = 0 } = next); city.select(null); await lay(city); await city.rounds({ at: 0 }); page?.refresh(); if (!calm()) await play(city); };
/** With several carts out, the one closest to what people look at. */
const closest = (city) => { const { at } = city.gaze().goal, off = (c) => Math.hypot(c.at[0] - at[0], (c.at[1] - at[1]) * Math.cos((at[0] * Math.PI) / 180)); return city.roundStatus().carts.reduce((a, b) => (off(b) < off(a) ? b : a)); };
/** A place in the search and on the cards: a district, and a street in it if there is one. A cart that someone rides with begins with a star. */
const read = (id) => { const [d, street = ""] = id.replace("*", "").split("|"); return { ride: id.startsWith("*"), district: Number(d), street }; };
const STEPS = Array.from({ length: 101 }, (_, i) => ({ name: `${i} Prozent der Fahrt` }));

/** When which bin is emptied, from the calendar of the town, and dustcarts on tours that this page made up, because nobody publishes the real ones. */
export const muell = {
  id: "muell", name: "Müllabfuhr", short: "Müll", group: "stadt", icon: "i-dustcart", color: "#4b5563",
  line: "Welche Tonne wann geleert wird", words: ["Müll", "Müllauto", "Müllwagen", "Abfall", "Abfallkalender", "Entsorgungskalender", "Tonne", "Restmüll", "Biotonne", "Biomüll", "Papiertonne", "Altpapier", "Gelbe Tonne", "Gelber Sack", "Leerung"], layer: "city", taps: "onRound", stays: true,
  async on(city) { on = true; await Promise.all([wanted(), driven()]); if (!on) return; await lay(city); if (on && !calm()) await play(city); },
  off(city) { on = false; district = null; bin = "rest"; later = 0; clearInterval(timer); void city.rounds({ show: null }); },
  // It fits wherever people live, so what belongs to the spot itself goes first.
  near: ({ within, distance }) => (distance > 200 && distance < 4000 ? Math.min(0.6, within("Straße") / 50) : 0),
  over({ above }) {
    const own = district === null ? [] : streets.filter((s) => s.districts.includes(district));
    if (!own.length) return above(6500);
    const { at, across } = spanOf(own.map((s) => s.at));
    return { at, facing: 0, distance: Math.max(1500, across * (upright() ? 1.9 : 1.5)), rise: 1.15, lift: 0 };
  },
  panel(city, helpers) {
    page = helpers;
    const at = file && city.roundStatus();
    if (!at) return { text: "Der Kalender wird geladen …" };
    const date = now(), [done, all] = sums(at), over = at.at >= at.long, names = out().map((d) => DISTRICTS[d]), start = over ? { at: 0 } : {}, choose = (next) => { void show(city, next).then(() => { if ("district" in next) helpers.look(); }); };
    return {
      slider: {
        label: "Verlauf der Fahrt", steps: STEPS, at: (at.at / at.long) * 100, shown: `${Math.floor((done / all) * 100)} % geleert`, marks: [{ at: 0, name: "Start" }, { at: 100, name: "Ende" }],
        // The slider stays the same one when other tours show, which take another time.
        change: (to) => { void city.rounds({ at: (to / 100) * (city.roundStatus()?.long ?? 0) }).then(() => page.refresh()); },
        sides: [at.playing ? { label: "Anhalten", icon: "i-pause", press: () => void city.rounds({ play: false }).then(() => page.refresh()) } : { label: over ? "Noch einmal" : "Abspielen", icon: over ? "i-turn" : "i-play", disabled: calm(), press: () => void play(city, start) }, { label: "Zurück zum Start", icon: "i-back", disabled: !at.at, press: () => void city.rounds({ at: 0 }).then(() => page.refresh()) }],
      },
      text: `${date ? `${wholeDay(date.date)}: ${BINS[bin].name} in ${names.length > 1 ? `den Bezirken ${together(names)}` : `Bezirk ${names[0]}`}, ${number(all)} Tonnen.` : `Der Kalender ${file.year} nennt für ${BINS[bin].name} keinen Termin mehr.`} Die Fahrt ist simuliert.`,
      pick: { label: "Bezirk", names: ["Alle Bezirke", ...PARTS.map(({ where }, d) => `${DISTRICTS[d]} · ${where}`)], at: district === null ? 0 : district + 1, change: (to) => choose({ district: to ? to - 1 : null }) },
      swatches: Object.entries(BINS).map(([key, { name, short, color }]) => ({ name: short, title: name, color, pressed: key === bin, press: () => { if (key !== bin) choose({ bin: key }); } })),
      buttons: [{ name: "Mitfahren", icon: "i-dustcart", press: () => helpers.visit(`*${closest(city).district}`) }, { name: "Nächster Termin", disabled: dates().length < 2, press: () => choose({ later: (later + 1) % dates().length }) }],
      items: district === null
        ? [{ head: `Nächste Termine: ${BINS[bin].name}` }, ...PARTS.map(({ where, color }, d) => ({ color, name: `${called(d)} · ${where}`, line: soon(file, bin, today(), DISTRICTS[d]), press: () => choose({ district: d }) }))]
        : [{ head: `Nächste Termine in ${called(district)}` }, ...Object.entries(BINS).map(([key, { name, color }]) => ({ color, name, line: soon(file, key, today(), DISTRICTS[district]), press: () => choose({ bin: key }) }))],
      note: `Für die Termine einer Straße die Linie ${TAP}. Die Tonnen müssen bis 6.30 Uhr draußen stehen. Wann der Wagen kommt und welchen Weg er nimmt, ist nicht veröffentlicht. Aus der Nähe läuft die Zeit wie in echt, von oben schneller.`,
    };
  },
  onPhoto: () => ({ theme: `Müllabfuhr: ${BINS[bin].name}${district === null ? "" : `, ${called(district)}`}`, credit: `Simulierte Fahrt. Termine: Stadt Oelde, Entsorgungskalender ${file?.year ?? ""}`.trim() }),
  card(tap, city, { visit }) {
    const d = "cart" in tap ? tap.cart : tap.district, dated = (at) => Object.entries(BINS).map(([key, { name }]) => [name, soon(file, key, today(), DISTRICTS[at])]), more = [{ name: "Hier mitfahren", icon: "i-dustcart", press: () => visit(`*${d}|${tap.street ?? ""}`) }];
    if ("cart" in tap) {
      const { emptied, bins } = city.roundStatus()?.carts.find((c) => c.district === d) ?? { emptied: 0, bins: 0 };
      return { name: `Müllwagen in ${called(d)}`, note: `${BINS[bin].name}: ${number(emptied)} von ${number(bins)} Tonnen sind leer.`, rows: dated(d), foot: "Die Fahrt ist simuliert. Der echte Wagen kann einen anderen Weg nehmen.", more };
    }
    const rules = rulesOf(file, tap.street);
    return {
      name: tap.street || "Weg ohne Namen", note: `Müllabfuhr ${called(d)} · ${PARTS[d].where}`, rows: dated(d),
      items: rules.length > 1 ? [{ head: "Diese Straße ist geteilt" }, ...rules.map(({ district: r, numbers }) => ({ color: PARTS[r].color, name: called(r), line: numbers ? `Hausnummern ${numbers}` : "Alle anderen Hausnummern" }))] : [],
      link: file.source, linked: "Entsorgungskalender der Stadt (PDF)", foot: "Verbindlich ist der Kalender der Stadt.", more,
    };
  },
  entries: async () => { await wanted(); return [...DISTRICTS.map((_, d) => ({ name: `Müllabfuhr ${called(d)}`, kind: "Abfuhrtermine", inside: `${d}` })), ...streets.map(({ name, districts, at: [lat, lon] }) => ({ name: `Müllabfuhr ${name}`, kind: "Abfuhrtermine", inside: `${districts[0]}|${name}`, lat, lon }))]; },
  async visit(city, id) {
    const { ride, district: d, street } = read(id), own = streets.find((s) => s.name === street);
    // Not every district has its turn on the day that shows. Then its own next one does.
    if (ride ? !out().includes(d) : district !== d) await show(city, { district: d });
    const met = ride && city.meetRound(d, street || undefined);
    if (met) { const mine = ++flights; await city.rounds({ at: met.at, play: false }); return { pose: met.pose, landed: (there) => { if (mine === flights) void play(city, there ? { ride: d } : {}); } }; }
    if (!own) return { pose: this.over({}) };
    return { pose: { at: own.at, facing: 0, distance: Math.min(1400, Math.max(320, own.long * 1.3)), rise: 0.95, lift: 5 }, choose: () => void city.rounds({ choose: { street, district: d } }) };
  },
};
