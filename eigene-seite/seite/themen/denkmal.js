import { beyondOf, inWords, lazy, spanOf, upright } from "../bau.js";
import { cardOf, CHOICES, found, lineOf, LOOKS, monumentsOf, open, poseOf } from "../denkmale.js";
import { nearest } from "./naechste.js";

let /** All monuments on this map, once they are here. */ all = [], on = false, /** What people chose to see, from CHOICES. */ kind = "alle", read = "";
const seen = nearest(), by = (id) => all.find((m) => m.id === id), shown = () => (kind === "alle" ? all : all.filter((m) => m.group === kind));
/** What lies on the map for each choice: one area for each part of a monument, and with `of` the monument's place in the list. */
const laid = {}, areas = () => (laid[kind] ??= shown().flatMap((m) => m.rings.map((ring) => ({ ring, ...LOOKS[m.group], of: all.indexOf(m) }))));
// `bauen.mjs` puts the map's center and what it draws into KARTE.
const wanted = lazy(() => import("../../denkmale.json").then(({ default: file }) => { read = file.read; return (all = monumentsOf(file, KARTE)); }));
/** Which monuments people can turn around on their own: the model of each, by its number. The search doesn't need them. */
let rounds = {};
const turning = lazy(() => import("../../rundum.json").then(({ default: models }) => { rounds = models; }));
/** The station of a Way of the Cross that belongs to the area around `at`. The official areas lie up to 90 m beside them, and one has none, because that old station is empty today. */
const stationAt = (stations, at) => { const off = beyondOf({ center: at, box: [0, 0, 0, 0] }); return stations.filter((s) => off(s.at) < 120).sort((a, b) => off(a.at) - off(b.at))[0]; };
const lay = async (city) => { if (all.length) await city.areas({ list: areas(), choose: null }); };
const line = (m, visit) => ({ color: LOOKS[m.group].color, name: m.name, line: lineOf(m), press: () => visit(m.id) });

/** The town's listed monuments, and what is left of the old border wall in its woods. */
export const denkmal = {
  id: "denkmal", name: "Denkmäler", short: "Denkmäler", group: "stadt", icon: "i-monument", color: "#8a4a0b",
  line: "Geschützte Häuser und die alte Landwehr", words: ["Denkmal", "Denkmalschutz", "Baudenkmal", "Bodendenkmal", "Landwehr", "Landhagen", "Wegekreuz", "Bildstock", "Fachwerk", "Geschichte", "Sehenswürdigkeiten"], layer: "city", taps: "onArea",
  async on(city) { on = true; await Promise.all([wanted(), turning()]); if (on) await lay(city); },
  off(city) { on = false; kind = "alle"; void city.areas({ list: null }); },
  // The old towns of Oelde and Stromberg are full of them.
  near: ({ count, distance }) => (distance > 150 && distance < 2500 && count([{ at: [51.8245, 8.1438] }, { at: [51.8005, 8.2035] }], 600) ? 0.7 : 0),
  over({ above, near }) {
    // The walls stand up from the ground, so they are looked at from farther down.
    const spots = shown().map((m) => m.at);
    return kind === "wall" ? near(spots, 900, 4, 0.55) : kind === "klein" ? near(spots, 900, 8) : above(900);
  },
  panel(city, { refresh, visit, look }) {
    const count = (group) => all.filter((m) => m.group === group).length, { text, first } = CHOICES[kind];
    return {
      text: all.length ? text(shown().length) : "Die Denkmäler werden geladen …",
      choices: Object.entries(CHOICES).map(([key, { name }]) => ({ name, pressed: key === kind, press: () => { if (key === kind || !all.length) return; kind = key; city.select(null); void lay(city); refresh(); look(); } })),
      legend: kind === "alle" ? Object.entries(LOOKS).filter(([group]) => count(group)).map(([group, { name, color }]) => ({ color, name, value: String(count(group)) })) : [],
      items: all.length ? [{ head: "Zum Entdecken" }, ...first.map(by).filter(Boolean).map((m) => line(m, visit))] : [],
      note: all.length ? `Stand ${inWords(read)}. Viele Denkmäler sind privat, bitte nur von außen ansehen. An der Landwehr und anderen Bodendenkmälern darf niemand ohne Erlaubnis graben.` : undefined,
    };
  },
  /** The map says which areas lie at the spot that people tapped. One that they chose from a list comes alone. */
  find(i, list = [i]) { const [m, ...beside] = new Set(list.map((k) => all[areas()[k].of])); return { m, beside, at: spanOf(areas()[i].ring).at }; },
  card({ m, beside, at }, city, { visit, lookAround }) {
    const { stations = [], ...round } = rounds[m.id] ?? {}, turn = (one) => lookAround({ ...round, ...one }), here = stationAt(stations, at);
    const more = stations.length ? here && { name: `Station ${stations.indexOf(here) + 1} rundum ansehen`, of: here } : round.model && { name: "Rundum ansehen", of: { name: m.name } };
    return {
      ...cardOf(m), more: more ? [{ name: more.name, icon: "i-turn", press: () => turn(more.of) }] : [],
      items: [
        ...(stations.length ? [{ head: "Die Stationen rundum ansehen" }, ...stations.map((s, i) => ({ color: LOOKS[m.group].color, name: `Station ${i + 1}`, line: s.name, press: () => turn(s) }))] : []),
        ...(beside.length ? [{ head: "Hier liegt auch" }, ...beside.map((x) => line(x, visit))] : []),
      ],
    };
  },
  entries: async () => found(await wanted()),
  visit(city, id) {
    const m = by(id);
    if (kind !== "alle" && kind !== m.group) { kind = "alle"; void lay(city); }
    return { pose: poseOf(m, upright()), choose: () => city.areas({ choose: areas().findIndex((a) => all[a.of] === m) }) };
  },
  get more() { return CHOICES[kind].more; },
  next(city, from) { return this.visit(city, seen(shown().filter(open), from).id); },
};
