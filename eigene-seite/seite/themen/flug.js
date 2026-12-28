// The aircraft in the sky around Oelde, as volunteers with antennas hear them right now. Only flights of airlines have a name
// here, see live/flug.js. On the map all of them fly at a fifth of their height, so that they fit into the picture.
import { apart, MIDDLE, toward } from "../../live/erde.js";
import { link, number, upright, wayOf } from "../bau.js";
import { clock } from "../laden.js";
import { follow } from "../live.js";
import { nearest } from "./naechste.js";

/** So many kilometers from the middle of the town, an aircraft counts as right above it. */
const ABOVE = 3, DEGREE = 111.32, WIDE = DEGREE * Math.cos((MIDDLE[0] * Math.PI) / 180);
/** The spot so many kilometers away in one direction. Good enough around the town. */
const moved = ([lat, lon], facing, far) => { const way = (facing * Math.PI) / 180; return [lat + (Math.cos(way) * far) / DEGREE, lon + (Math.sin(way) * far) / WIDE]; };

/** What the map writes over an aircraft. */
export const signOf = (p) => (p.call ? `${p.call}${p.to ? ` nach ${p.to.name}` : ""}` : p.name);
/** What the map needs to draw one. */
export const drawnOf = (p, here) => ({ id: p.id, at: p.at, high: p.high, way: p.way, speed: p.speed / 3.6, climb: p.climb, since: here - p.ago * 1000, kind: p.shape, name: signOf(p) });
export const titleOf = (p) => (p.call ? [p.line, p.call].join(" ") : p.name);
/** Nobody can hear the height to the meter, so it is rounded, and more so far up. */
const highOf = (high) => `${number(high >= 1000 ? Math.round(high / 100) * 100 : Math.round(high / 10) * 10)} m`;
const climbs = ({ climb }) => (climb > 1.5 ? ", steigt" : climb < -1.5 ? ", sinkt" : "");
const POINTS = { Nord: "nördlich", Nordost: "nordöstlich", Ost: "östlich", Südost: "südöstlich", Süd: "südlich", Südwest: "südwestlich", West: "westlich", Nordwest: "nordwestlich" };
/** Where it is, seen from the town. */
export const whereOf = (at) => { const far = apart(MIDDLE, at); return far < ABOVE ? "über Oelde" : `${number(far)} km ${POINTS[wayOf(toward(MIDDLE, at))]} von Oelde`; };
/** How high it flies, and where from and to, each in one line for someone who holds the phone up. */
export const flightOf = (p) => `${highOf(p.high)} hoch${climbs(p)}`;
export const tripOf = (p) => [p.from && `von ${p.from.name}`, p.to ? `nach ${p.to.name}` : p.call && "Ziel nicht bekannt"].filter(Boolean).join(" ").replace(/^./, (c) => c.toUpperCase());
/** What the card says, one under the other. `at` is where it is right now. */
export function factsOf(p, at) {
  const left = p.to && apart(at, p.to.at);
  return [
    ["Von", p.from && `${p.from.name} (${p.from.code})`], ["Nach", p.to ? `${p.to.name} (${p.to.code}), noch etwa ${number(left > 100 ? Math.round(left / 10) * 10 : Math.max(5, Math.round(left / 5) * 5))} km` : p.call && "Ziel nicht bekannt"],
    ["Höhe", `etwa ${highOf(p.high)}${climbs(p)}`], ["Tempo", p.speed && `${number(Math.round(p.speed / 10) * 10)} km/h`], ["Richtung", p.speed > 40 && wayOf(p.way)], ["Gerade", whereOf(at)], ["Flugzeug", p.type],
  ].filter(([, value]) => value);
}

/** Looks over the town toward an aircraft, from a little below it, so that it stands before the sky. One right above the town is seen from behind. `high` is how many meters over the ground the map draws it. */
export function poseOf({ at, way }, high) {
  // How far the camera looks down, and how far over the middle of the picture the aircraft should be, in radians. On a phone held upright the sheet covers the lower half, so everything has to be higher up there.
  const [distance, rise, up] = upright() ? [5200, 0.28, 0.34] : [4200, 0.16, 0.23];
  const close = apart(MIDDLE, at) < ABOVE, facing = close ? way : toward(MIDDLE, at), over = close ? at : moved(MIDDLE, facing, 1.5);
  const eye = high - (distance * Math.cos(rise) + apart(over, at) * 1000) * Math.tan(up - rise);
  return { at: over, facing, distance, rise, lift: Math.max(5, eye - distance * Math.sin(rise)), down: 0 };
}
/** The one with the most others around it in the same direction, so that a view of it shows as many as it can. */
const best = (planes) => planes.map((p) => [planes.filter((o) => Math.cos(((toward(MIDDLE, p.at) - toward(MIDDLE, o.at)) * Math.PI) / 180) > 0.92).length, p]).sort(([a], [b]) => b - a)[0]?.[1];

const credit = () => ["Flugdaten: ", link("adsb.lol", "https://www.adsb.lol/"), ", ", link("ODbL 1.0", "https://opendatacommons.org/licenses/odbl/1-0/")];
const seen = nearest();
/** At most so many of each kind are in the list. The map shows all of them. */
const LISTED = 8;
let live = null, /** What the map got last. */ told = null, /** Whether the first view had to guess where aircraft are. */ early = false, /** The aircraft whose card is open, and what was known of it last. */ open = null;
/** Whether anybody knows what flies there right now. The map needs a moment longer than this page. */
const known = (city) => live.state.on && live.state.fresh && city.planeStatus() !== null;
/** What is in the sky right now, each where the map draws it, the nearest first. */
export const planes = (city) => {
  if (!known(city)) return [];
  const drawn = new Map(city.planeStatus().all.map((d) => [d.id, d]));
  return live.state.data.filter((p) => drawn.has(p.id)).map((p) => { const { at, y } = drawn.get(p.id); return { ...p, at, y }; }).sort((a, b) => apart(MIDDLE, a.at) - apart(MIDDLE, b.at));
};
/** Why there are none. */
export const noneOf = (city) => (known(city) ? "Im Umkreis von 60 km ist gerade kein Flugzeug zu hören." : live.state.loading || live.state.fresh ? "Flugzeuge werden gesucht …" : "Die Flugzeuge lassen sich gerade nicht abrufen.");
/** Some of them for the list, under a heading of their own. */
const listed = (head, list, visit) => {
  const rest = list.length - LISTED;
  return list.length ? [{ head: rest > 0 ? `${head}, die nächsten ${LISTED} von ${number(list.length)}` : head }, ...list.slice(0, LISTED).map((p) => ({ color: flug.color, faint: !p.call, name: p.call ? `${p.line}${p.to ? ` nach ${p.to.name}` : ""}` : p.name, line: `${flightOf(p)}, ${whereOf(p.at)}`, press: () => visit(p.id) }))] : [];
};
/** The view of one on the map. It flies on while the camera is on its way, so the view waits for it where it will be then. */
const poseIn = (p) => poseOf({ ...p, at: moved(p.at, p.way, (p.speed / 3600) * 3) }, p.y);

export const flug = {
  id: "flug", name: "Flugzeuge", short: "Flugzeuge", group: "unterwegs", icon: "i-plane", color: "#45557a",
  line: "Was gerade über Oelde fliegt", words: ["Flugzeug", "Flieger", "Flug", "Flüge", "Flugverkehr", "Flugradar", "Hubschrauber", "Himmel"], layer: "city", taps: "onPlane", live: "flug",
  start(city, refresh, relook) {
    live = follow("flug", async ({ on, fresh, data, here }) => {
      const now = on && fresh ? data : null;
      if (now !== told) { told = now; await city.planes({ list: now && now.map((p) => drawnOf(p, here)) }); }
      refresh();
      if (early && now) { early = false; if (now.length) relook(); }
    });
  },
  on() { live.start(); },
  off() { early = false; live.stop(); },
  onPhoto: () => ({ theme: flug.name, credit: "Flugdaten: adsb.lol (ODbL)" }),
  // Whoever walks sees them up in the sky.
  stays: true,
  near: ({ distance }) => (distance > 9000 ? 0.5 : 0),
  over(_, city) {
    early = !known(city);
    const p = best(planes(city));
    return p ? poseIn(p) : poseOf({ at: moved(MIDDLE, 0, 20), way: 0 }, 1500);
  },
  panel(city, { visit }) {
    const { loading, fresh, at } = live.state, busy = loading || fresh;
    if (!known(city)) return { none: true, text: noneOf(city), buttons: busy ? [] : [{ name: "Noch einmal versuchen", press: () => live.again() }] };
    const all = planes(city);
    return {
      none: !all.length,
      text: `${all.length ? `${all.length === 1 ? "Ein Flugzeug" : `${number(all.length)} Flugzeuge`} im Umkreis von 60 km.` : noneOf(city)} Stand ${clock(at)} Uhr.`,
      items: [...listed("Fluggesellschaften", all.filter((p) => p.call), visit), ...listed("Kleine und private Flugzeuge", all.filter((p) => !p.call), visit)],
      note: credit(),
    };
  },
  card(id, city) {
    open = planes(city).find((p) => p.id === id) ?? open;
    const p = open;
    return {
      name: titleOf(p), rows: factsOf(p, p.at),
      foot: [p.call ? `${p.call} ist das Rufzeichen im Funk. Die Flugnummer auf dem Ticket ist oft eine andere. ${p.to ? "Start und Ziel stammen aus einem offenen Verzeichnis und können veraltet sein. " : ""}` : "Wer hier fliegt und wohin, zeigt die Karte bei kleinen und privaten Flugzeugen nicht. ", ...credit()],
    };
  },
  raise: { all: "Handy zum Himmel halten", one: "Am Himmel finden" },
  more: "Nächstes Flugzeug",
  next(city, from) { const all = planes(city); return this.visit(city, all.length ? seen(all, from).id : null); },
  // One that has flown out of reach since the list was made leaves only the view of the sky.
  visit(city, id) { const p = planes(city).find((one) => one.id === id); return p ? { pose: poseIn(p), choose: () => void city.planes({ choose: id }) } : { pose: this.over(null, city), choose() {} }; },
};
