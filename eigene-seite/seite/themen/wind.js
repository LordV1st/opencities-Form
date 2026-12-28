import { monthOf, number, powerOf } from "../bau.js";
import { nearest } from "./naechste.js";

const seen = nearest();
export const wind = {
  id: "wind", name: "Windräder", short: "Wind", group: "energie", icon: "i-wind", color: "#2470ad",
  line: "Höhe, Leistung und Alter", words: ["Windkraft", "Windkraftanlage", "Windenergie", "Windpark", "Strom", "Energie"], layer: "turbines", taps: "onTurbine",
  on: (city) => city.turbines({ on: true }),
  off: (city) => city.turbines({ on: false }),
  near: ({ count, distance }, city) => (distance > 250 ? count(city.turbines().all.filter((t) => t.since), Math.max(700, distance * 0.8)) : 0),
  over: (goal, city, { near }) => near(city.turbines().all.filter((t) => t.since).map((t) => t.at), 1500, 5),
  panel(city, { refresh, next }) {
    const { all, planned } = city.turbines(), built = all.filter((t) => t.since), power = built.reduce((sum, t) => sum + t.kw, 0), coming = all.length - built.length;
    return {
      text: `${built.length} Windräder stehen auf der Karte, zusammen ${powerOf(power)}.${coming ? ` Weitere ${coming} sind geplant.` : ""}`,
      legend: [{ color: "#126be6", name: "Punkt über jedem Windrad" }, ...(planned ? [{ color: "#8fccff", name: "Geplant, blau und durchsichtig" }] : [])],
      buttons: [{ name: "Eins ansehen", press: next }, ...(coming ? [{ name: planned ? "Geplante ausblenden" : "Geplante zeigen", pressed: planned, press: () => { city.turbines({ planned: !planned }); refresh(); } }] : [])],
      note: "Punkt oder Windrad antippen zeigt Höhe, Leistung und Alter.",
    };
  },
  card: (t) => ({
    name: `Windrad ${t.model ?? ""}`.trim(),
    rows: [["Höhe", `${number(t.tip)} m bis zur Flügelspitze`], ["Rotor", `${number(t.rotor)} m Durchmesser`], ["Leistung", powerOf(t.kw)], t.since ? ["In Betrieb", `seit ${monthOf(t.since)}`] : ["Geplant", t.planned === true ? "noch nicht gebaut" : `Start laut Register ${monthOf(t.planned)}`]],
  }),
  more: "Nächstes Windrad",
  /** From one turbine to the nearest that hasn't been shown yet. The view looks at the front of its rotor. */
  next(city, from) {
    const { all, planned } = city.turbines(), t = seen(all.filter((t) => planned || t.since), from);
    return { pose: { at: t.at, facing: (city.turbines().facing + 158) % 360, distance: t.tip * 2.6, rise: 0.16, lift: t.tip * 0.5 }, choose: () => city.turbines({ choose: t.id }) };
  },
};
