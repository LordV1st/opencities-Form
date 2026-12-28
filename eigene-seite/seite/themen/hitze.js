import { number, TAP } from "../bau.js";
import { classOf, COOL, DATE, DAYS, heatOf, MARKET, SCALES, TIMES } from "../hitze.js";
import { clock } from "../laden.js";
import { PAUSE } from "../licht.js";
import { nearest } from "./naechste.js";

/** With each step of the light, the clock goes on by half an hour. */
const HALF = 1_800_000;

let /** What the model says, once the file is here. It takes some megabytes, so it goes with the theme. The browser keeps the file. */ heat = null, on = false, /** The places in TIMES and DAYS of what the map shows. */ time = 0, day = 0, /** What moves the light on, or 0 while it stands still. */ timer = 0, page = null;
const wanted = () => import("../../hitze.json", { with: { type: "json" } }).then(({ default: file }) => { if (on) heat ??= heatOf(file); }), seen = nearest();
const about = (degrees) => `${number(degrees)} Grad`, feels = (at) => about(heat.degreesAt(at, 0, day));
/** Is done once the colors that someone chose last are on the map. */
let laid = null;
const lay = (city) => (laid = wanted().then(() => { if (on) return city.wash({ picture: heat.pictureOf(time, day) }); }));

const halt = () => { clearInterval(timer); timer = 0; };
const shine = (when) => page.sky({ when, air: { clouds: 0 }, name: `${DATE} · ${clock(when)} Uhr`, icon: when === TIMES[1].when ? "i-moon" : "i-light", taken: () => { halt(); page.sky(null); } });
/** Brings the light of the chosen time. With `from`, the clock runs on from there, past the evening or the morning, because the model knows nothing in between. */
const turn = (from) => {
  halt();
  const { when } = TIMES[time];
  if (from === undefined || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return shine(when);
  // The clock only goes forward, so it may have to end on another day. The sun is the same there.
  const ends = when < from ? when + 24 * 2 * HALF : when;
  // A slow phone skips steps, so that the way takes equally long everywhere.
  const began = performance.now();
  timer = setInterval(() => { const now = from + Math.ceil((performance.now() - began) / PAUSE) * HALF; if (now >= ends) halt(); shine(now >= ends ? when : now); }, PAUSE);
};

/** How hot a summer day feels and how far the night cools the town, from the climate model of the state. It holds for fields of 25 meters and never for a single house. */
export const hitze = {
  id: "hitze", name: "Hitzetag", short: "Hitzetag", group: "energie", icon: "i-heat", color: "#b0213f",
  line: "Wo es heiß wird und wo kühl bleibt", words: ["Hitze", "Sommertag", "Sommer", "Klima", "Klimaanalyse", "Temperatur", "Schatten", "Abkühlung", "Kühle Orte", "Kaltluft", "Tropennacht", "Wärme"], layer: "city", taps: "onWash",
  async on(city) { on = true; await lay(city); if (on) turn(); },
  off(city) { on = false; time = day = 0; heat = null; halt(); void city.wash({ picture: null }); },
  // People look for shade in parks and at playgrounds.
  near: ({ within, distance }) => (distance > 300 && distance < 5000 ? Math.min(0.7, within("Park") * 0.3 + within("Spielplatz") * 0.1) : 0),
  over: ({ above }) => above(2600),
  panel(city, helpers) {
    page = helpers;
    // Both days have the same light, so whoever chose another light keeps it when the day changes.
    const show = (at, by) => { if (at === time && by === day) return; const from = TIMES[time].when, turns = at !== time; time = at; day = by; city.select(null); void lay(city); if (heat && turns) turn(from); page.refresh(); };
    return {
      text: !heat ? "Die Temperaturen werden geladen …"
        : time ? `Um 5 Uhr früh sind es am Marktplatz noch ${about(heat.degreesAt(MARKET, 1, day))}. Helle Schleier sind kühle Luft.`
        : `Am Marktplatz fühlt es sich um 15 Uhr an wie ${feels(MARKET)}, am ${COOL[0].name} wie ${feels(COOL[0].at)}.`,
      pick: { label: "Sommertag", names: DAYS.map(({ name }) => name), at: day, change: (by) => show(time, by) },
      choices: TIMES.map(({ name, icon }, at) => ({ name, icon, pressed: at === time, press: () => show(at, day) })),
      swatches: SCALES[time].filter(({ short }) => short).map(({ short, name, color }) => ({ color, name: short, title: name })),
      items: heat && !time ? [{ head: "Kühle Orte in Oelde" }, ...COOL.map(({ id, name, at }) => ({ color: classOf(heat.degreesAt(at, 0, day), 0).color, name, line: `Fühlt sich an wie ${feels(at)}`, press: () => page.visit(id) }))] : [],
      note: `${time ? "Die Nacht zeigt die Temperatur der Luft, der Nachmittag die gefühlte. Beide lassen sich nicht vergleichen. " : ""}Für den Wert an einer Stelle die Karte ${TAP}. Er ist berechnet und nicht gemessen. Über ein einzelnes Haus oder Grundstück sagt er nichts.`,
    };
  },
  onPhoto: () => ({ theme: time ? "Hitzetag, Luft um 5 Uhr früh" : "Hitzetag, gefühlt um 15 Uhr", credit: "Berechnete Hitze: LANUK NRW, Klimaanalyse NRW 2026, keine Messung" }),
  // Whoever taps right beside a cool place gets its name too, because the number holds for the whole field.
  find: async (at) => { await wanted(); return heat && { at, place: COOL.find((p) => Math.hypot((p.at[0] - at[0]) * 111320, (p.at[1] - at[1]) * 68800) < 25) }; },
  card({ at, place }) {
    const now = heat.degreesAt(at, time, day), said = now === null ? null : time ? `${about(now)} um 5 Uhr früh` : `Fühlt sich an wie ${about(now)}`, { one } = DAYS[day];
    return {
      name: place?.name ?? said ?? (time && heat.airAt(at) ? "Hier strömt kühle Luft" : "Keine Angabe"),
      note: said ? `${place ? `${said}. ` : ""}${classOf(now, time).name} an einem ${one} Sommertag.` : time ? "Eine Temperatur für die Nacht hat das Land nur dort berechnet, wo Häuser oder Betriebe stehen." : "Für diese Stelle hat das Land nichts berechnet.",
      table: { caption: "Sommertag im Modell", head: DAYS.map(({ name }) => name), lines: ["15 Uhr, gefühlt", "5 Uhr, Luft"].map((name, t) => ({ name, cells: DAYS.map((_, by) => { const n = heat.degreesAt(at, t, by); return n === null ? null : { label: `${number(n)}°`, color: classOf(n, t).color }; }) })) },
      foot: "Das gilt für ein Feld von 25 mal 25 Metern und nicht für ein einzelnes Haus oder Grundstück.",
    };
  },
  visit(city, id) {
    const place = COOL.find((p) => p.id === id);
    // How cool it stays there, the model only says for the afternoon.
    if (time) { time = 0; void lay(city); turn(); page.refresh(); }
    return { pose: { at: place.at, facing: 0, distance: place.distance, rise: 0.8, lift: 5 }, // The file may still be on its way.
      choose: async () => { await laid; if (on) await city.wash({ choose: place.at }); } };
  },
  more: "Nächster kühler Ort", mine: true,
  next(city, from) { return this.visit(city, seen(COOL, from).id); },
};
