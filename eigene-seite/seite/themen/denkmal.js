import { inWords, lazy, spanOf, upright } from "../bau.js";
import { areasOf, cardOf, CHOICES, closeOf, found, lineOf, LOOKS, monumentsOf, open, poseOf } from "../denkmale.js";
import { nearest } from "./naechste.js";

let /** All monuments on this map, once they are here. */ all = [], on = false, /** What people chose to see, from CHOICES. */ kind = "alle", read = "", /** Which part of a monument the page itself chose, or nothing for all of it. */ part;
const seen = nearest(), by = (id) => all.find((m) => m.id === id), shown = () => (kind === "alle" ? all : all.filter((m) => m.group === kind));
/** What lies on the map for each choice. */
const laid = {}, areas = () => (laid[kind] ??= areasOf(shown(), all));
// `bauen.mjs` puts the map's center and what it draws into KARTE.
const wanted = lazy(() => import("../../denkmale.json").then(({ default: file }) => { read = file.read; return (all = monumentsOf(file, KARTE)); }));
/** Which monuments people can turn around on their own: the model of each, by its number. The search doesn't need them. */
let rounds = {};
const turning = lazy(() => import("../../rundum.json").then(({ default: models }) => { rounds = models; }));
/** The models of a monument, in the order of its outlines: one for each station of a Way of the Cross. The old station that is empty today comes last and has none. */
const modelsOf = ({ id, name }) => { const { stations, ...round } = rounds[id] ?? {}; return stations?.map((s) => ({ ...round, ...s })) ?? (round.model ? [{ name, ...round }] : []); };
/** What a card is about: a monument, which of its parts people chose, and what else lies there. */
const thingOf = (m, n, beside = []) => ({ m, n, beside, id: `${m.id}:${n ?? 0}` });
const lay = async (city) => { if (all.length) await city.areas({ list: areas(), choose: null }); };
/** Something long, such as a wall, takes taps in pieces of so many meters. */
const PIECE = 3, piecesOf = ({ ends: [a, b] }) => { const n = Math.ceil(spanOf([a, b]).across / PIECE); return Array.from({ length: n + 1 }, (_, i) => [0, 1].map((k) => a[k] + ((b[k] - a[k]) * i) / n)); };
/** What stands on the map as a model of its own, so that people can tap it while the theme is off. */
const built = () => all.flatMap((m) => [...modelsOf(m).map((_, n) => thingOf(m, n)), ...(m.ends ? piecesOf(m).map((at) => ({ ...thingOf(m, 0), at })) : [])]);
/** Where and how large that is for a tap. */
const bodyOf = ({ m, n, at }) => {
  if (at) return { at, tall: m.high, wide: PIECE / 2 };
  const { size: [wide, tall], up = 0 } = modelsOf(m)[n]; return { at: spanOf(m.rings[n]).at, tall: up + tall, wide: wide / 2 };
};
const line = (m, visit) => ({ color: LOOKS[m.group].color, name: m.name, line: lineOf(m), press: () => visit(m.id) });

/** The town's listed monuments, and what is left of the old border wall in its woods. */
export const denkmal = {
  id: "denkmal", name: "Denkmäler", short: "Denkmäler", group: "stadt", icon: "i-monument", color: "#8a4a0b",
  line: "Geschützte Häuser und die alte Landwehr", words: ["Denkmal", "Denkmalschutz", "Baudenkmal", "Bodendenkmal", "Landwehr", "Landhagen", "Wegekreuz", "Bildstock", "Fachwerk", "Geschichte", "Sehenswürdigkeiten"], layer: "city", taps: "onArea",
  things: [],
  start(city) { Promise.all([wanted(), turning()]).then(() => { this.things = built(); city.things(this.things.map(bodyOf)); }).catch(console.error); },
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
  /** The map says which areas lie at the spot that people tapped, or which of the `things`. One that they chose from a list comes alone. */
  find(i, list) { if (i.m) return i; const { of } = areas()[i], [m, ...beside] = new Set((list ?? [i]).map((k) => all[areas()[k].of])); return thingOf(m, list ? i - areas().findIndex((a) => a.of === of) : part, beside); },
  card({ m, n, beside }, city, { visit, lookAround }) {
    const models = modelsOf(m), several = models.length > 1, one = models[several ? n : 0];
    return {
      ...cardOf(m), ...(several && one && { note: `Station ${n + 1}: ${one.name}.` }),
      more: one ? [{ name: "Rundum ansehen", icon: "i-turn", press: () => lookAround(one) }, ...(several ? [{ name: "Alle Stationen", press: () => visit(m.id) }] : [])] : [],
      items: [
        ...(several && !one ? [{ head: "Die Stationen rundum ansehen" }, ...models.map((s, i) => ({ color: LOOKS[m.group].color, name: `Station ${i + 1}`, line: s.name, press: () => lookAround(s) }))] : []),
        ...(beside.length ? [{ head: "Hier liegt auch" }, ...beside.map((x) => line(x, visit))] : []),
      ],
    };
  },
  entries: async () => found(await wanted()),
  close: ({ m, n }) => (n === undefined && modelsOf(m).length > 1 ? "Zu Station 1" : ["wall", "boden"].includes(m.group) ? "Ganz zeigen" : "Heranzoomen"),
  /** A church or a castle fills the map once people come closer, but nobody's home does, unless it is a landmark that we rebuilt. Most are about as tall as they are wide. */
  large: ({ m }) => (m.group === "haus" && (!m.home || m.building) ? { at: m.at, across: m.across, tall: m.high ?? Math.min(35, m.across * 0.9) } : null),
  /** The monument that people tapped as a building while the theme is off. */
  house(id) { const m = id && all.find((m) => m.building === id); return m && thingOf(m, 0); },
  /** The rebuilt monument that the search also has as a place of its own. */
  same: ({ name, lat, lon }) => all.find((m) => m.known && m.building && m.name === name && spanOf([m.at, [lat, lon]]).across < 100),
  /** `id` is the number of a monument, or `131:4` for the fifth part of number 131. */
  visit(city, id) {
    const [nr, k] = id.split(":"), m = by(nr), n = k ? Number(k) : m.rings.length > 1 ? undefined : 0, own = n === undefined ? m : { ...m, rings: [m.rings[n]], ...spanOf(m.rings[n]) }, model = modelsOf(m)[n], near = model && closeOf(model, own.at, upright());
    if (kind !== "alle" && kind !== m.group) { kind = "alle"; void lay(city); }
    // A card that came from a tap while the theme is off stays as it is.
    return { pose: near ? { ...near, lift: city.knoll(near.at) + near.lift } : poseOf(own, upright()), choose: () => { part = n; if (on) void city.areas({ choose: areas().findIndex((a) => all[a.of] === m) + (n ?? 0) }); } };
  },
  get more() { return CHOICES[kind].more; },
  next(city, from) { return this.visit(city, seen(shown().filter(open), from).id); },
};
