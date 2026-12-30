import { about, spanOf, TAP } from "../bau.js";
import { classesOf, classOf, loudest, noiseOf, SOURCES, SPOTS, TIMES } from "../laerm.js";
import { play } from "../rauschen.js";
import { nearest } from "./naechste.js";

/** Midnight in winter, for the light of the night. */
const MIDNIGHT = Date.UTC(2026, 11, 21, 23);
/** How often the sound asks where the ring is, in milliseconds. */
const LISTEN = 200;

let /** What the noise maps say, once the file is here. It takes a lot of memory, so it goes with the theme. Browsers keep the file. */ noise = null, on = false, /** The places in TIMES and SOURCES of what the map shows. */ time = 0, source = 0, /** The sound while it plays. */ sound = null, timer = 0, /** Shows the page of the theme and the card again. */ again = () => {}, page = null;
const wanted = async () => {
  if (noise) return;
  const r = await fetch(new URL((await import("oelde:laerm")).default, import.meta.url));
  if (!r.ok) throw new Error(`The noise could not be loaded (${r.status}).`);
  const file = await r.json();
  if (on) noise ??= noiseOf(file);
};
const seen = nearest();
const lay = (city) => wanted().then(() => { if (on) return city.wash({ picture: noise.pictureOf(time, source) }); });
/** What someone reads about the noise at a spot: the class of what counts there, and `whose` noise it is if the map shows only that. */
const said = (decibels, whose = "") => { const words = classOf(decibels, time)?.name ?? `unter ${TIMES[time].first} dB(A)`; return whose ? `${whose} ${words}` : words[0].toUpperCase() + words.slice(1); };

/** The light goes along with the time, unless someone has chosen another one. */
const shine = () => page.sky(time ? { when: MIDNIGHT, air: { clouds: 0 }, name: "Nacht, 22 bis 6 Uhr", icon: "i-moon", taken: () => page.sky(null) } : null);
const hush = () => { clearInterval(timer); sound?.stop(); sound = null; page?.ear(false); };
/** What someone who listens has to know: where the sound comes from, and why there may be none. */
const HELP = {
  ring: (quiet) => (quiet ? "Zu hören ist die Stelle im weißen Ring, sobald dort eine Farbe liegt. Die Karte dafür verschieben." : "Zu hören ist die Stelle im weißen Ring. Wer die Karte verschiebt, hört eine andere."),
  place: (quiet) => (quiet ? "Für diese Stelle ist kein Lärm berechnet, darum bleibt es still." : "Zu hören ist die gewählte Stelle, bis ihre Karte geschlossen wird."),
  afoot: () => "Näher an der A2, an einer großen Straße oder an der Bahn wird es lauter.",
};
/** What counts at a spot now, by the time and the source that the map shows, or null where it shows nothing. */
const heardAt = (at) => loudest(noise.at(at, time), source);
/** Plays what the numbers of a spot say: where people walk, or else the one that they chose, or the middle of the map. If there is nothing in that middle, the map goes on to a place where there is. */
const listen = (city) => {
  const { at, afoot } = page.ear(true), lost = !afoot && !city.washStatus()?.chosen && (!at || heardAt(at) === null);
  // On the way there, nobody has to read how to find one.
  let told = lost ? "ring" : null;
  sound = play();
  const go = () => {
    const chosen = city.washStatus()?.chosen ?? null, { at, afoot, covered } = page.ear(!chosen), spot = afoot ? at : chosen ?? at, levels = spot && noise && !covered ? noise.at(spot, time) : {}, now = afoot ? "afoot" : chosen ? "place" : "ring";
    sound.set(Object.fromEntries(SOURCES[source].of.map((of) => [of, levels[of] ?? null])));
    // Something that fills the screen, such as the frame of a photo, hides the button that ends the sound. So it waits.
    if (covered) return;
    if (now !== told) page.hint(HELP[now](loudest(levels, source) === null));
    told = now;
  };
  go();
  timer = setInterval(go, LISTEN);
  if (lost) page.next("loud");
};
/** The button for that, on the page, on the card, beside whoever walks, and above the map while something plays. */
const button = (city) => ({ name: sound ? "Ton aus" : "Anhören", icon: "i-sound", on: Boolean(sound), press() { if (sound) hush(); else listen(city); again(); } });

/** How loud the motorway, the main roads and the railway are, from the official noise maps. It holds for a spot outside and never for a single house. */
export const laerm = {
  id: "laerm", name: "Lärm", group: "natur", icon: "i-sound", color: "#a0205f",
  line: "Wie laut A2, Landesstraßen und Bahn sind", words: ["Krach", "Autobahnlärm", "Bahnlärm", "Straßenlärm", "Verkehrslärm", "Lautstärke", "Schall", "Dezibel", "Lärmkarte", "Umgebungslärm", "Ruhe", "Geräusche"], layer: "city", taps: "onWash",
  // Whoever walks hears how it gets louder toward the motorway.
  stays: true,
  async on(city) { on = true; await lay(city); },
  off(city) { on = false; time = source = 0; noise = null; hush(); void city.wash({ picture: null }); },
  near: ({ count, distance }) => (distance < 6000 && count(SPOTS.slice(0, 2), 900) ? 0.55 : 0),
  // The motorway and the railway both belong into the picture, seen from the side, so that the blanket rises.
  over: ({ near }) => ({ ...near(SPOTS.slice(0, 2).map((s) => s.at), 5200, 2, 0.6), facing: 14 }),
  sound: (city) => (noise ? button(city) : null),
  start(_, fresh) { again = fresh; },
  panel(city, helpers) {
    page = helpers;
    const show = (at, by) => { if (at === time && by === source) return; const turns = at !== time; time = at; source = by; city.select(null); void lay(city); if (turns) shine(); page.refresh(); };
    const people = noise && SOURCES[source].of.map((of) => `${of === "road" ? "an großen Straßen" : "an der Bahn"} ${about(noise.people[of][time])}`).join(", ");
    return {
      pick: { label: "Woher der Lärm kommt", names: SOURCES.map(({ name }) => name), at: source, change: (by) => show(time, by) },
      choices: TIMES.map(({ name, icon }, at) => ({ name, icon, pressed: at === time, press: () => show(at, source) })),
      swatches: classesOf(time).map(({ short, name, color }) => ({ color, name: short, title: name })),
      text: noise ? `Je höher der Teppich, desto lauter ist es. So viele Menschen in Oelde leben mit ${noise.people.from[time]} dB(A) oder mehr${time ? " in der Nacht" : ""}: ${people}.` : "Der Lärm wird geladen …",
      buttons: noise ? [button(city)] : [],
      items: noise ? [{ head: "Zum Ansehen und Hinhören" }, ...SPOTS.map(({ id, name, at }) => { const most = heardAt(at); return { color: classOf(most, time)?.color ?? "#fff", name, line: said(most, source ? SOURCES[source].name : ""), press: () => page.visit(id) }; })] : [],
      note: `Für den Wert an einer Stelle die Karte ${TAP}. Alle Werte sind berechnet und nicht gemessen. Sie sind ein Mittel für ein ganzes Jahr, ein einzelner Zug ist viel lauter. Kleinere Straßen sind nicht dabei.`,
    };
  },
  onPhoto: () => ({ theme: `Lärm ${time ? "in der Nacht" : "über 24 Stunden"}`, credit: "Berechneter Lärm: Land NRW, © Eisenbahn-Bundesamt, dl-de/by-2-0" }),
  // Whoever taps right beside one of the places gets its name too.
  find: async (at) => { await wanted(); return noise && { at, place: SPOTS.find((p) => spanOf([p.at, at]).across < 15) }; },
  card({ at, place }, city) {
    const levels = [0, 1].map((t) => noise.at(at, t)), { road, rail } = levels[time], /** The card always tells about both, also while the map shows only one. */ most = loudest(levels[time], 0), /** Two that are about as loud make each other louder. */ both = road !== null && rail !== null && Math.abs(road - rail) < 10;
    const cell = (of, t) => { const c = classOf(levels[t][of], t); return c ? { label: c.short, color: c.color } : { label: `unter ${TIMES[t].first}` }; };
    return {
      name: place?.name ?? said(most),
      note: `${place ? `${said(most)}. ` : ""}${most === null ? "Das gilt für große Straßen und die Bahn. Kleinere Straßen sind nicht berechnet." : `${time ? "Im Mittel einer Nacht" : "Im Mittel über 24 Stunden"}, vor allem von der ${road === most ? "Straße" : "Bahn"}.`}${both ? " Straße und Bahn zusammen sind etwas lauter." : ""}`,
      table: { caption: "Lärm in dB(A)", head: TIMES.map(({ name }) => name), lines: SOURCES.slice(1).map(({ name, of: [of] }) => ({ name, cells: TIMES.map((_, t) => cell(of, t)) })) },
      foot: "Berechnet für draußen in einem Feld von 15 mal 15 Metern, nicht für ein einzelnes Haus.",
      more: [button(city)],
    };
  },
  visit(city, id) { const place = SPOTS.find((p) => p.id === id); return { pose: { at: place.at, facing: 0, distance: place.distance, rise: 0.7, lift: 5 }, choose: async () => { await wanted(); if (on) await city.wash({ choose: place.at }); } }; },
  more: "Nächster Ort", mine: true,
  next(city, from, loud) { return this.visit(city, seen(loud ? SPOTS.filter(({ at }) => heardAt(at) !== null) : SPOTS, from).id); },
};
