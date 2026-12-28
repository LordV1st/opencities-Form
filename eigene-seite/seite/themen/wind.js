import { number, powerOf, runs, TAP, upright } from "../bau.js";
import { nearest } from "./naechste.js";

const seen = nearest();
let /** The turbine whose house the view came close to last. From there its button leads down to the door. */ up = null, /** What `up` becomes with the next card. The old one goes first. */ soon = null;
/** The house on top of the tower, from behind its blades, so that they never sweep past in front of it, and from the side that gets more sun. */
const houseOf = (city, { at, hub, house }, facing) => ({ at, facing: (facing + (facing < 180 ? 295 : 65)) % 360, distance: (12 + house * 2.4) * (upright() ? 1.3 : 1), rise: 0.16, lift: city.knoll(at) + hub });
/** The foot of the tower with its door. */
const footOf = (city, { at, foot }, door) => ({ at, facing: (door + 160) % 360, distance: (10 + foot * 4) * (upright() ? 1.3 : 1), rise: 0.2, lift: city.knoll(at) + 3 });
export const wind = {
  id: "wind", name: "Windräder", short: "Wind", group: "energie", icon: "i-wind", color: "#2470ad",
  line: "Höhe, Leistung und Alter", words: ["Windkraft", "Windkraftanlage", "Windenergie", "Windpark", "Strom", "Energie"], layer: "turbines", taps: "onTurbine",
  on: (city) => city.turbines({ on: true }),
  off: (city) => city.turbines({ on: false }),
  near: ({ count, distance }, city) => (distance > 250 ? count(city.turbines().all.filter((t) => t.since), Math.max(700, distance * 0.8)) : 0),
  over: ({ near }, city) => near(city.turbines().all.filter((t) => t.since).map((t) => t.at), 1500, 5),
  panel(city, { refresh }) {
    const { all, planned } = city.turbines(), built = all.filter((t) => t.since), power = built.reduce((sum, t) => sum + t.kw, 0), coming = all.length - built.length;
    return {
      text: `${built.length} Windräder stehen auf der Karte, zusammen ${powerOf(power)}.${coming ? ` Weitere ${coming} sind geplant.` : ""}`,
      legend: [{ color: "#126be6", name: "Punkt über jedem Windrad" }, ...(planned ? [{ color: "#8fccff", name: "Geplant, blau und durchsichtig" }] : [])],
      buttons: coming ? [{ name: planned ? "Geplante ausblenden" : "Geplante zeigen", pressed: planned, press: () => { city.turbines({ planned: !planned }); refresh(); } }] : [],
      note: `Für Höhe, Leistung und Alter ein Windrad oder seinen Punkt ${TAP}.`,
    };
  },
  card: (t) => ({
    name: `Windrad ${t.model ?? ""}`.trim(),
    rows: [["Höhe", `${number(t.tip)} m bis zur Flügelspitze`], ["Rotor", `${number(t.rotor)} m Durchmesser`], ["Leistung", powerOf(t.kw)], ["In Betrieb", runs(t)]],
  }),
  closed() { up = soon; soon = null; },
  close: ({ id }) => (up === id ? "Zum Turmfuß" : "Heranzoomen"), more: "Nächstes Windrad",
  visit(city, id) {
    const { all, facing, door } = city.turbines(), t = all.find((t) => t.id === id), down = up === id;
    return { pose: down ? footOf(city, t, door) : houseOf(city, t, facing), choose() { soon = down ? null : id; city.turbines({ choose: id }); } };
  },
  /** From one turbine to the nearest that hasn't been shown yet. The view looks at the front of its rotor. */
  next(city, from) {
    const { all, planned } = city.turbines(), t = seen(all.filter((t) => planned || t.since), from);
    return { pose: { at: t.at, facing: (city.turbines().facing + 158) % 360, distance: t.tip * 2.6, rise: 0.16, lift: t.tip * 0.5 }, choose: () => city.turbines({ choose: t.id }) };
  },
};
