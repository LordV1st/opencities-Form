// A lift into the ground: the map opens over the deepest borehole of the town, and a cabin rides down through its real layers.
import { lazy, number, upright } from "../bau.js";

/** Where the borehole is. The page needs to know it before the map has loaded its layers. */
const AT = [51.835094, 8.169825], [KY, KX] = [111320, 68790];
/** The corners of what has to be in sight: the hole, its open doors and the tower. */
const AROUND = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([n, e]) => [AT[0] + (n * 34) / KY, AT[1] + (e * 30) / KX]);
/** Below the slider, by the depth in meters. */
const MARKS = [[0, "Heute"], [580, "Kreidezeit"], [1410, "Karbon"], [1735, "Devon"]].map(([at, name]) => ({ at, name }));
/** Body heat, in degrees, and the end of the thermometer. Its line then runs below the words, as with the rain. */
const BODY = 37, MOST = 77;
/** A cabin that moves this many meters between two pictures passes the layers too fast to read. */
const FAST = 25;
/** With less motion the lift goes to the next stop at once, and no further by itself. */
const calm = Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

const words = lazy(() => import("../tiefe.js"));
let ride = { depth: 0, riding: false }, bore = null, story = null, page = null, told = "", asked = 0;

const steps = Array.from({ length: 1736 }, (_, m) => ({ name: `${number(m)} Meter` }));
const layer = () => { const i = bore.layers.findIndex(([to]) => ride.depth < to); return i < 0 ? bore.layers.length - 1 : i; };
/** The depth as the slider shows it. */
const place = () => ({ at: Math.min(steps.length - 1, Math.round(ride.depth)), shown: `${number(Math.round(ride.depth))} m` });
/** The colors of the layers, as they lie below each other. */
const track = () => bore.layers.flatMap(([to, , color], i) => [{ at: bore.layers[i - 1]?.[0] ?? 0, color }, { at: to, color }]);
const next = (way) => (way > 0 ? story.STOPS.find((s) => s > ride.depth + 0.5) : story.STOPS.findLast((s) => s < ride.depth - 0.5) ?? (ride.depth > 0.5 ? 0 : undefined));
/** Sends the cabin somewhere, by a depth or a ride. The view goes along, so it ends whatever flight it was on. */
const send = (city, where) => { page.land(); void city.shaft({ ...where, middle: page.middle() }); };
const go = (city, depth) => send(city, { depth: Math.min(depth, bore.deep) });

const glass = () => {
  const { name, age } = story.partAt(ride.depth);
  return { shown: name, title: age, foot: `${place().shown} tief`, unit: "°C", columns: [{ name: "laut Modell", value: Math.round(story.between(bore.heat, ride.depth)) }], most: MOST, tint: "#b5341c", line: { at: BODY, name: "Körpertemperatur" } };
};
const button = (city) => {
  const left = story.STOPS.filter((s) => s > ride.depth + 0.5);
  if (ride.riding) return { label: "Anhalten", icon: "i-pause", press: () => send(city, { ride: null }) };
  if (!left.length) return { label: "Nach oben", icon: "i-up", press: () => go(city, 0) };
  return { label: calm ? "Zum nächsten Halt" : ride.depth > 0.5 ? "Weiterfahren" : "Nach unten fahren", icon: calm ? "i-down" : "i-play", press: () => send(city, { ride: left }) };
};

export const tiefe = {
  id: "tiefe", name: "Fahrstuhl in die Tiefe", short: "Tiefe", group: "energie", icon: "i-lift", color: "#4b4f5a", roomy: true,
  line: "1.735 Meter durch echtes Gestein", words: ["Bohrung", "Geologie", "Untergrund", "Erdgeschichte", "Erdschichten", "Gestein", "Fossilien", "Kreidezeit", "Karbon", "Aufzug", "Schacht", "Eiszeit"], layer: "city",
  async on(city) {
    const mine = ++asked;
    ride = { depth: 0, riding: false }; told = "";
    const [texts, shaft] = await Promise.all([words(), city.shaft({ on: true })]);
    if (mine === asked) { story = texts; bore = shaft.bore; }
  },
  off(city) { asked++; bore = null; void city.shaft({ on: false }).catch(() => {}); },
  near: ({ count, distance }) => (distance < 2500 && count([{ at: AT }], 900) ? 0.7 : 0),
  /** From the side without trees, so that people see the tower and look into the hole. */
  over: ({ near }) => ({ ...near(AROUND, 95, 4, upright() ? 0.95 : 0.66), at: AT, facing: 205, lift: 3 }),
  /** The cabin has moved. While it goes on only the numbers change, and the words with the next layer. */
  moved(now) {
    const far = Math.abs(now.depth - ride.depth);
    ride = now;
    if (!bore || !page) return;
    const key = [layer(), story.partAt(ride.depth).from, ride.riding, ride.depth > 0.5, ride.depth > bore.deep - 0.5].join();
    if (key === told || (far > FAST && !calm)) return page.pour(glass(), place());
    told = key;
    page.refresh();
  },
  onPhoto: () => ({ theme: `Fahrstuhl in die Tiefe, ${place().shown}`, credit: "Schacht und Fahrstuhl sind erfunden. Schichten: © Geowissenschaftliche Daten: Bohrungen NRW @ Geologischer Dienst NRW, 2026" }),
  panel(city, helpers) {
    page = helpers;
    if (!bore) return { text: "Der Boden öffnet sich gleich …" };
    const i = layer(), [to, , , record] = bore.layers[i], from = bore.layers[i - 1]?.[0] ?? 0, way = (sign, icon, label) => { const at = next(sign); return { name: "", icon, label: at === undefined ? label : `${label} bis ${number(at)} Meter`, disabled: at === undefined, press: () => go(city, next(sign) ?? ride.depth) }; };
    return {
      slider: { label: "Tiefe", below: true, steps, ...place(), change: (depth) => go(city, depth), marks: MARKS, track: track(), sides: [way(-1, "i-up", "Höher"), way(1, "i-down", "Tiefer")] },
      gauge: { ...glass(), button: button(city) },
      text: story.partAt(ride.depth).text,
      note: `Schicht ${i + 1} von ${bore.layers.length}, ${number(from, 1)} bis ${number(to, 1)} Meter. Im Bohrbericht: „${record}“.`,
    };
  },
};
