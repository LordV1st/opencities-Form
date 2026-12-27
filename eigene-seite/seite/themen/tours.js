// Routes for cycling and walking: a line for each one in the panel, the card of a route or a numbered junction, and their
// entries in the search. It works without the page, so it can be tested.
import { number } from "../bau.js";

const km = (n, digits = 1) => `${number(n, digits)}\u00a0km`;
const KINDS = [["bike", "Rad"], ["foot", "Wandern"]];

/** What a route is called: "X22 Münster–Lippstadt". */
export const nameOf = (t) => (t.ref ? `${t.ref} ${t.name}` : t.name);
/** What kind of route it is, in the words of the search. */
const kindOf = (t) => (t.kind === "bike" ? "Radroute" : t.kind === "net" ? "Radwege" : t.whole ? "Rundwanderweg" : t.ref ? "Fernwanderweg" : "Wanderweg");
/** How long a route is. Most go on beyond the map, and only the part on it is known. */
export const lengthOf = (t) => (t.whole ? `${km(t.km)} lang` : `${km(t.km, 0)} auf dieser Karte`);

/** The card of a route or a junction. */
export function card(t, routes) {
  if (t.next) return { name: `Knotenpunkt ${t.ref}`, note: "Nummeriertes Schild im Radnetz. So weit ist es zu den nächsten:", rows: t.next.map(([ref, far, town]) => [`Nummer ${ref}${town === "Oelde" ? "" : ` in ${town}`}`, km(far)]) };
  if (t.kind === "net") return { name: t.name, note: "Mit roten Pfeilen beschildert", rows: [["Länge", lengthOf(t)]] };
  const along = t.beside.map((id) => nameOf(routes.find((r) => r.id === id)));
  return { name: nameOf(t), rows: [["Art", kindOf(t)], ["Länge", lengthOf(t)], ...(along.length ? [["Hier auch", along.join(", ")]] : [])] };
}

/** What the search finds. Each entry has the id that the map knows it by. */
export const found = ({ routes, nodes }) => [
  ...routes.filter((t) => t.kind !== "net").map((t) => ({ name: nameOf(t), kind: kindOf(t), inside: t.id })),
  ...nodes.map((n) => ({ name: `Knotenpunkt ${n.ref}`, kind: "Radnetz", inside: n.ref })),
];

const PART = "Die Längen gelten für diese Karte, viele Routen gehen weiter.";
let kind = "bike";
export const tours = {
  id: "tours", name: "Rad und Wandern", short: "Touren", group: "unterwegs", icon: "i-tour", color: "#2e7d32",
  line: "Routen und Knotenpunkte", words: ["Radwege", "Radtour", "Fahrrad", "Radweg", "Wanderwege", "Wanderweg", "Wandern", "Knotenpunkte", "Spaziergang"], layer: "trails", taps: "onTrail",
  on: (city) => city.trails({ show: kind }),
  off: (city) => city.trails({ show: null }),
  // People can go along a route on foot.
  stays: true,
  near: ({ count, distance }, city) => (distance > 500 ? count(city.trails().nodes, Math.max(600, distance * 0.45)) * 0.6 : 0),
  /** Houses hide the ground from the side, so the view rises over the same spot. */
  over: ({ at, distance, rise, angle }) => (rise < 0.8 ? { at, facing: (-angle * 180) / Math.PI, distance: Math.max(1500, distance), rise: 0.95, lift: 5 } : null),
  panel(city, { refresh, visit }) {
    const { routes, nodes, chosen } = city.trails();
    return {
      choices: KINDS.map(([key, name]) => ({ name, pressed: key === kind, press: () => { kind = key; city.trails({ show: kind, choose: null }); refresh(); } })),
      legend: routes.filter((t) => (kind === "foot") === (t.kind === "foot")).map((t) => ({ color: t.color, name: nameOf(t), value: km(t.km, t.whole ? 1 : 0), press: () => visit(t.id), pressed: t.id === chosen })),
      note: kind === "bike" ? `${PART} Die roten Schilder sind die ${nodes.length} Knotenpunkte des Radnetzes.` : PART,
    };
  },
  card: (t, city) => card(t, city.trails().routes),
  entries: (city) => found(city.trails()),
  /** All of a route, or a junction, lifted out from the others. */
  visit(city, id) {
    const { routes, nodes } = city.trails(), t = routes.find((r) => r.id === id), n = nodes.find((x) => x.ref === id);
    kind = t?.kind === "foot" ? "foot" : "bike";
    city.trails({ show: kind });
    return { pose: n ? { at: n.at, facing: 0, distance: 420, rise: 0.8, lift: 5 } : { at: t.at, facing: 0, distance: Math.max(1200, t.across * (globalThis.innerWidth < globalThis.innerHeight ? 1.75 : 1.15)), rise: 1.05, lift: 5 }, choose: () => city.trails({ choose: id }) };
  },
};
