// The charging stations, and whether they are free right now. The live status runs only while someone looks at it, with the
// theme on or the card of a station open.
import { make, monthOf } from "../bau.js";
import { clock, hintOf, makeOf, rowsOf, statesOf } from "../laden.js";
import { follow } from "../live.js";
import { nearest } from "./naechste.js";

/** What the dots over the stations say, with the sign in each of them, so that nobody needs the colors. */
const DOTS = { free: "Etwas frei", busy: "Alles belegt", silent: "Defekt oder unbekannt" };
const CREDIT = ["Live-Status: ", ["MobiData BW", "https://mobidata-bw.de/dataset/e-ladesaulen"], " mit Daten von Eco-Movement und EnBW, ", ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/deed.de"]];
const credit = () => CREDIT.map((c) => (Array.isArray(c) ? make("a", c[0], { href: c[1], target: "_blank", rel: "noopener" }) : c));
const dot = (state) => { const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), use = document.createElementNS("http://www.w3.org/2000/svg", "use"); use.setAttribute("href", `#d-${state}`); svg.setAttribute("aria-hidden", "true"); svg.append(use); return svg; };

const seen = nearest();
let live = null, on = false, /** The station whose card is open. */ open = null;
/** The last report of each charging point by its number, or null while there is nothing current. */
const heard = () => (live.state.on && live.state.fresh ? new Map(Object.entries(live.state.data)) : null);
const tune = () => { if (on || open) live.start(); else live.stop(); };
const status = () => (live.state.fresh ? `Stand ${clock(live.state.at)} Uhr` : live.state.loading ? "Live-Status wird abgefragt …" : "Zurzeit gibt es keine aktuellen Daten.");
/** On a phone the card is taller than the post, so the view comes from a bit higher and leaves more room for the card. The side with the plugs of a station's first post, or the one where nothing stands in front of it. */
const poseOf = (city, { posts: [{ at, facing }], view = facing - 28 }) => ({ at, facing: (view + 180) % 360, distance: 7, rise: globalThis.innerWidth < globalThis.innerHeight ? 0.42 : 0.3, lift: city.knoll(at) + 0.6, down: 0.26 });

export const charge = {
  id: "charge", name: "Ladesäulen", short: "Laden", group: "unterwegs", icon: "i-plug", color: "#00797a",
  line: "Wo gerade etwas frei ist", words: ["Ladestation", "Ladestationen", "Ladepunkte", "Elektroauto", "E-Auto", "Tankstelle", "Strom"], layer: "charging",
  start(city, refresh) {
    live = follow("laden", (now) => { city.charging({ states: !now.on || (now.loading && !now.fresh) ? null : now.fresh ? statesOf(heard()) : new Map() }); refresh(); });
  },
  on(city) { on = true; city.charging({ on }); tune(); },
  off(city) { on = false; city.charging({ on }); tune(); },
  closed() { open = null; tune(); },
  near: ({ count, distance }, city) => (distance < 2500 ? count(city.charging().all.map((s) => s.posts[0]), Math.max(200, distance * 0.5)) * 0.3 : 0),
  panel(city, { next }) {
    const { all } = city.charging(), points = all.reduce((sum, s) => sum + s.posts.reduce((n, p) => n + p.points.length, 0) + (s.loose?.length ?? 0), 0);
    return {
      text: `${all.length} Stationen mit ${points} Ladepunkten. ${status()}`,
      legend: live.state.fresh ? Object.entries(DOTS).map(([state, name]) => ({ mark: dot(state), name, value: String(all.filter((s) => s.state === state).length) })) : [],
      buttons: [{ name: "Nächste ansehen", press: () => next() }, { name: "Nächste freie", press: () => next((s) => s.state === "free"), disabled: !all.some((s) => s.state === "free") }],
      note: credit(),
    };
  },
  card(station) {
    open = station;
    tune();
    const { posts, loose = [], street, town, operator, since, always } = station;
    return {
      name: `Ladesäule ${station.name}`,
      states: rowsOf([...posts.flatMap((p) => p.points), ...loose], heard()).map(({ state, text, word, note }) => ({ mark: dot(state === "off" ? "silent" : state ?? "idle"), text, note, word })),
      rows: [["Adresse", [street, town].filter(Boolean).join(", ")], ["Betreiber", operator], ["Geöffnet", always && "rund um die Uhr"], ["In Betrieb", since && `seit ${monthOf(since)}`], ["Modell", makeOf(station)]].filter(([, value]) => value),
      note: live.state.fresh ? "" : status(),
      foot: [[hintOf(station), posts.some((p) => p.guess) && "Der genaue Platz ist geschätzt."].filter(Boolean).join(" "), " ", ...credit()],
    };
  },
  more: "Nächste ansehen",
  // Counts from where the visitor is, once they share that.
  mine: true,
  next(city, from, wanted = () => true) {
    const { id } = seen(city.charging().all.filter(wanted).map((s) => ({ id: s.id, at: s.posts[0].at })), from);
    return this.visit(city, id);
  },
  entries: (city) => city.charging().all.map(({ id, name, posts: [{ at: [lat, lon] }] }) => ({ name: `Ladesäule ${name}`, kind: "Ladesäule", inside: id, lat, lon })),
  visit: (city, id) => ({ pose: poseOf(city, city.charging().all.find((s) => s.id === id)), choose: () => city.charging({ choose: id }) }),
};
