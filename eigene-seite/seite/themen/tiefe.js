// A lift into the ground: the map opens over the deepest borehole of the town, and a cabin rides down through its real layers.
import { lazy, make, number, TAP, upright } from "../bau.js";

/** Where the borehole is. The page needs to know it before the map has loaded its layers. */
const AT = [51.835094, 8.169825], [KY, KX] = [111320, 68790];
/** The corners of what has to be in sight: the hole, its open doors and the tower. */
const AROUND = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([n, e]) => [AT[0] + (n * 16) / KY, AT[1] + (e * 15) / KX]);
/** Below the slider, by the depth in meters. */
const MARKS = [[0, "Heute"], [580, "Kreidezeit"], [1410, "Karbon"], [1735, "Devon"]].map(([at, name]) => ({ at, name }));
/** Body heat, in degrees, and the end of the thermometer. Its line then runs below the words, as with the rain. */
const BODY = 37, MOST = 77;
/** A cabin that moves this many meters between two pictures passes the parts of the story too fast to read. */
const FAST = 25;
/** With less motion the lift goes to the next stop at once, and no further by itself. */
const calm = Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

const words = lazy(() => import("../tiefe.js"));
const ABOVE = { depth: 0, riding: false, layer: 0, degrees: 0, finds: [], seen: [] };
let ride = ABOVE, bore = null, story = null, page = null, told = "", asked = 0, /** The finds in front of the cabin that people know about. */ seen = [], /** Where the scan of a find is loaded from. */ scan = null;

const steps = Array.from({ length: 1736 }, (_, m) => ({ get name() { return `${number(m)} Meter`; } }));
/** The depth as the slider shows it. */
const place = () => ({ at: Math.min(steps.length - 1, Math.round(ride.depth)), shown: `${number(Math.round(ride.depth))} m` });
/** The colors of the layers, as they lie below each other. */
const track = () => bore.layers.flatMap(([to, , color], i) => [{ at: bore.layers[i - 1]?.[0] ?? 0, color }, { at: to, color }]);
const next = (way) => (way > 0 ? story.STOPS.find((s) => s > ride.depth + 0.5) : story.STOPS.findLast((s) => s < ride.depth - 0.5) ?? (ride.depth > 0.5 ? 0 : undefined));
/** Sends the cabin somewhere, by a depth or a ride. The view goes along, so it ends whatever flight it was on. */
const send = (city, where) => { page.land(); city.shaft({ ...where, middle: page.middle() }).catch((error) => { console.error(error); page.toast("Der Schacht konnte nicht geladen werden. Bitte noch einmal versuchen."); }); };
const go = (city, depth) => send(city, { depth: Math.min(depth, bore.deep) });

/** Puts a find into people's hands: a window with the scan alone, and what it is. */
const hold = ({ model, turn = [0, 0, 0] }) => {
  const { name, facts, why, by, license, link } = story.FINDS[model], from = make("a", by, { href: link, target: "_blank", rel: "noopener" });
  void page.lookAround({ name, file: scan(model), turn, facts, note: [`${why} Scan: `, from, ` (${license}), verkleinert. Nicht aus der Oelder Bohrung.`] });
};
/** Says what can be done with the finds in front of the cabin, in one line, because on a phone they stand right below it. The hint goes when the cabin goes on. */
const tell = (finds) => {
  if (finds === seen) return;
  if (finds.length) page.hint(`${finds.length > 1 ? "Einen Fund" : story.FINDS[finds[0].model].short} ${TAP} und drehen`); else if (seen.length) page.hint();
  seen = finds;
};
/** All layers in one list, from the top down. A tap sends the cabin there. */
const layers = (city) => ({ id: "tiefe-schichten", title: `Alle ${bore.layers.length} Schichten`, note: "Wörtlich aus dem Bohrbericht. Ein Tipp auf eine Schicht fährt dorthin.", items: () => {
  const list = [];
  let age = -1, from = 0;
  bore.layers.forEach(([to, , color, text], i) => {
    if (age < 0 || from >= story.AGES[age][0]) list.push({ head: story.AGES[++age][1] });
    const top = from, middle = (from + to) / 2;
    list.push({ color, name: text.split(/, (?=Bemerkung)/)[0], line: `${number(top, 1)} bis ${number(to, 1)} Meter${i === ride.layer ? ", hier steht der Korb" : ""}`, press: () => { page.back(); go(city, middle); } });
    from = to;
  });
  return list;
} });

const glass = () => {
  const { name, age } = story.partAt(ride.depth);
  return { shown: name, title: age, foot: `${place().shown} tief`, unit: "°C", columns: [{ name: "laut Modell", value: Math.round(ride.degrees) }], most: MOST, tint: "#b5341c", line: { at: BODY, name: "Körpertemperatur" } };
};
/** What the record says about the layer around the cabin. */
const record = () => { const [to, , , text] = bore.layers[ride.layer]; return `Schicht ${ride.layer + 1} von ${bore.layers.length}, ${number(bore.layers[ride.layer - 1]?.[0] ?? 0, 1)} bis ${number(to, 1)} Meter. Im Bohrbericht: „${text}“.`; };
const button = (city) => {
  const left = story.STOPS.filter((s) => s > ride.depth + 0.5);
  if (ride.riding) return { label: "Anhalten", icon: "i-pause", press: () => send(city, { ride: null }) };
  if (!left.length) return { label: "Nach oben", icon: "i-up", press: () => go(city, 0) };
  return { label: calm ? "Zum nächsten Halt" : ride.depth > 0.5 ? "Weiterfahren" : "Nach unten fahren", icon: calm ? "i-down" : "i-play", press: () => send(city, { ride: left }) };
};

export const tiefe = {
  id: "tiefe", name: "Fahrstuhl in die Tiefe", short: "Fahrstuhl", group: "erleben", icon: "i-lift", color: "#4b4f5a", roomy: true,
  line: "1.735 Meter durch echtes Gestein", words: ["Tiefe", "Bohrung", "Geologie", "Untergrund", "Erdgeschichte", "Erdschichten", "Gestein", "Fossilien", "Kreidezeit", "Karbon", "Aufzug", "Schacht", "Eiszeit"], layer: "city",
  async on(city) {
    const mine = ++asked;
    ride = ABOVE; told = "";
    const [texts, shaft] = await Promise.all([words(), city.shaft({ on: true })]);
    if (mine === asked) { story = texts; ride = shaft; ({ bore, scan } = shaft); }
  },
  off(city) { asked++; bore = null; seen = []; void city.shaft({ on: false }).catch(() => {}); },
  near: ({ count, distance }) => (distance < 2500 && count([{ at: AT }], 900) ? 0.7 : 0),
  /** From the side without trees, so that people see the tower and look into the hole. */
  over: ({ near }) => ({ ...near(AROUND, 45, 4, upright() ? 0.8 : 0.5), at: AT, facing: 25, lift: 3 }),
  /** The cabin has moved. While it goes on only the numbers and the small print change, and the words with the next part of the story. */
  moved(now) {
    const far = Math.abs(now.depth - ride.depth);
    ride = now;
    if (!bore || !page) return;
    const { finds } = ride, fast = far > FAST && !calm, key = [story.partAt(ride.depth).from, finds.length, ride.riding, ride.depth > 0.5, ride.depth > bore.deep - 0.5].join();
    if (fast) tell([]);
    if (key === told || fast) return page.pour(glass(), place(), record());
    told = key;
    page.refresh();
    tell(finds);
  },
  /** Someone tapped a find in the wall. The cabin may still be on its way there. */
  grab(model) { const find = ride.seen.find((f) => f.model === model); if (find) hold(find); },
  onPhoto: () => ({ theme: `Fahrstuhl in die Tiefe, ${place().shown}`, credit: `Schacht und Fahrstuhl sind erfunden. ${ride.seen.map(({ model }) => story.FINDS[model]).map(({ short, by, license }) => `${short}: ${by}, ${license}. `).join("")}Schichten: © Geowissenschaftliche Daten: Bohrungen NRW @ Geologischer Dienst NRW, 2026` }),
  panel(city, helpers) {
    page = helpers;
    if (!bore) return { text: "Der Boden öffnet sich gleich …" };
    const way = (sign, icon, label) => { const at = next(sign); return { name: "", icon, label: at === undefined ? label : `${label} bis ${number(at)} Meter`, disabled: at === undefined, press: () => go(city, next(sign) ?? ride.depth) }; };
    return {
      slider: { label: "Tiefe", below: true, steps, ...place(), change: (depth) => go(city, depth), marks: MARKS, track: track(), sides: [way(-1, "i-up", "Höher"), way(1, "i-down", "Tiefer")] },
      gauge: { ...glass(), button: button(city) },
      text: story.partAt(ride.depth).text,
      choices: ride.finds.map((find) => ({ name: `${story.FINDS[find.model].short} ansehen`, icon: "i-turn", press: () => hold(find) })),
      buttons: [{ name: "Wo lag Oelde damals?", icon: "i-globe", press: () => page.globe(story.partAt(ride.depth).ago) }, { name: "Alle Schichten", icon: "i-layers", press: () => page.open(layers(city)) }],
      note: record(),
    };
  },
};
