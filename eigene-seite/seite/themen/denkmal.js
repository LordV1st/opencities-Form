import { inWords, TAP, upright } from "../bau.js";
import { cardOf, CHOICES, found, lineOf, LOOKS, monumentsOf, open, poseOf } from "../denkmale.js";
import { nearest } from "./naechste.js";

let file = null, /** All monuments on this map, once they are here. */ all = [], on = false, kind = "alle", read = "";
const seen = nearest(), by = (id) => all.find((m) => m.id === id), shown = () => (kind === "alle" ? all : all.filter((m) => m.group === kind));
/** What lies on the map for each choice: one area for each part of a monument, and the monument it belongs to. */
const laid = {};
const areas = () => (laid[kind] ??= ((parts) => ({ owners: parts.map(([m]) => m), list: parts.map(([m, ring]) => { const { name: _, ...look } = LOOKS[m.group]; return { ring, ...look, of: all.indexOf(m) }; }) }))(shown().flatMap((m) => m.rings.map((ring) => [m, ring]))));
// `bauen.mjs` puts the map's center and what it draws into KARTE.
const wanted = () => (file ??= import("../../denkmale.json").then(({ default: data }) => { read = data.read; return (all = monumentsOf(data, KARTE)); }, (error) => { file = null; throw error; }));
const lay = async (city) => { if (all.length) await city.areas({ list: areas().list, choose: null }); };
const line = (m, visit) => ({ color: LOOKS[m.group].color, name: m.name, line: lineOf(m), press: () => visit(m.id) });

const TEXTS = {
  alle: () => `${all.length} geschützte Denkmäler, von der Burg bis zur letzten Straßenpumpe. Für seine Geschichte eins ${TAP}.`,
  klein: () => `Wegekreuze, Bildstöcke, Kapellen, Pumpen und eine Höhenmarke, die nur 13 Zentimeter groß ist. Für mehr eins ${TAP}.`,
  wall: () => "Mit Wällen und Gräben schützte das Fürstbistum Münster seit dem 14. Jahrhundert seine Grenze im Osten. Sie lief quer durch Oelde. Im Wald sind Stücke davon noch heute zu sehen.",
};
/** Where to begin. */
const FIRST = { alle: ["71", "84", "91", "96", "B004a"], klein: ["71", "84", "33", "25", "131"], wall: ["B001", "B004a", "B002", "B009"] };

/** The town's listed monuments, and what is left of the old border wall in its woods. */
export const denkmal = {
  id: "denkmal", name: "Denkmäler", short: "Denkmäler", group: "stadt", icon: "i-monument", color: "#8a4a0b",
  line: "Geschützte Häuser und die alte Landwehr", words: ["Denkmal", "Denkmalschutz", "Baudenkmal", "Bodendenkmal", "Landwehr", "Landhagen", "Wegekreuz", "Bildstock", "Fachwerk", "Geschichte", "Sehenswürdigkeiten"], layer: "city", taps: "onArea",
  async on(city) { on = true; await wanted(); if (on) await lay(city); },
  off(city) { on = false; kind = "alle"; void city.areas({ list: null }); },
  // The old towns of Oelde and Stromberg are full of them.
  near: ({ count, distance }) => (distance > 150 && distance < 2500 && count([{ at: [51.8245, 8.1438] }, { at: [51.8005, 8.2035] }], 600) ? 0.7 : 0),
  over({ above, near }) {
    // The walls stand up from the ground, so they are looked at from farther down.
    if (kind === "wall") return { ...near(all.filter((m) => m.group === "wall").map((m) => m.at), 900, 4), rise: 0.55 };
    return kind === "klein" ? near(all.filter((m) => m.group === "klein").map((m) => m.at), 900, 8) : above(900);
  },
  panel(city, { refresh, visit, look }) {
    const count = (group) => all.filter((m) => m.group === group).length;
    return {
      text: all.length ? TEXTS[kind]() : "Die Denkmäler werden geladen …",
      choices: Object.entries(CHOICES).map(([key, { name }]) => ({ name, pressed: key === kind, press: () => { if (key === kind || !all.length) return; kind = key; city.select(null); void lay(city); refresh(); look(); } })),
      legend: kind === "alle" ? Object.entries(LOOKS).filter(([group]) => count(group)).map(([group, { name, color }]) => ({ color, name, value: String(count(group)) })) : [],
      items: all.length ? [{ head: "Zum Entdecken" }, ...FIRST[kind].map(by).filter(Boolean).map((m) => line(m, visit))] : [],
      note: all.length ? `Stand ${inWords(read)}. Viele Denkmäler sind privat, bitte nur von außen ansehen. An der Landwehr und anderen Bodendenkmälern darf niemand ohne Erlaubnis graben.` : undefined,
    };
  },
  /** The map says which areas lie at the spot that people tapped. One that they chose from a list comes alone. */
  find(i, list = [i]) { const [m, ...beside] = new Set(list.map((k) => areas().owners[k])); return { m, beside }; },
  card: ({ m, beside }, city, { visit }) => ({ ...cardOf(m), items: beside.length ? [{ head: "Hier liegt auch" }, ...beside.map((x) => line(x, visit))] : [] }),
  entries: async () => found(await wanted()),
  visit(city, id) {
    const m = by(id);
    if (kind !== "alle" && kind !== m.group) { kind = "alle"; void lay(city); }
    return { pose: poseOf(m, upright()), choose: () => city.areas({ choose: areas().owners.indexOf(m) }) };
  },
  get more() { return CHOICES[kind].more; },
  next(city, from) { return this.visit(city, seen(shown().filter(open), from).id); },
};
