import { number, powerOf, runs, TAP, upright } from "../bau.js";
import { nearest } from "./naechste.js";

const seen = nearest();
export const solar = {
  id: "solar", name: "Solaranlagen", short: "Solar", group: "energie", icon: "i-sun", color: "#a86a00",
  line: "Große Anlagen auf Dächern und Feldern", words: ["Photovoltaik", "PV", "Solarpark", "Sonnenenergie", "Strom", "Energie"], layer: "solar", taps: "onSolar",
  on: (city) => city.solar({ on: true }),
  off: (city) => city.solar({ on: false }),
  near: ({ count, distance }, city) => count(city.solar().all.filter((p) => p.since), distance * 0.6 + 80) / 2,
  over: ({ near }, city) => near(city.solar().all.filter((p) => p.since).map((p) => p.at), 900),
  panel(city, { refresh }) {
    const { all, planned } = city.solar(), built = all.filter((p) => p.since), ground = built.filter((p) => p.ground).length, coming = all.length - built.length;
    return {
      text: `${built.length} größere Anlagen sind eingezeichnet, zusammen ${powerOf(built.reduce((sum, p) => sum + p.kw, 0))}. ${ground} davon stehen auf freiem Feld, die anderen auf Dächern.${coming ? ` Weitere ${coming} sind geplant.` : ""}`,
      legend: [{ color: "#126be6", name: "Punkt über jeder Anlage" }, ...(planned ? [{ color: "#8fccff", name: "Geplant, blau und durchsichtig" }] : [])],
      buttons: coming ? [{ name: planned ? "Geplante ausblenden" : "Geplante zeigen", pressed: planned, press: () => { city.solar({ planned: !planned }); refresh(); } }] : [],
      note: `Für Leistung und Alter einen Punkt oder die Module ${TAP}. Kleinere Anlagen fehlen, weil das Register ihren Ort nicht nennt.`,
    };
  },
  card(p) {
    const all = [p, ...p.shared];
    return {
      name: p.ground ? "Solarpark" : "Solaranlage",
      rows: [["Leistung", powerOf(p.kw)], ...(p.modules ? [["Module", number(p.modules)]] : []), ["In Betrieb", runs(p)], ...(p.shared.length ? [["Zusammen", `${all.length} Anlagen nebeneinander, ${powerOf(all.reduce((sum, s) => sum + s.kw, 0))}`]] : [])],
      note: p.guess ? "Lage auf dem Dach geschätzt" : "",
    };
  },
  close: () => "Heranzoomen", more: "Nächste Anlage",
  /** Some of its modules, from the side they look to. */
  visit(city, id) {
    const { at, high, facing } = city.solar().all.find((p) => p.id === id).sample;
    return { pose: city.clear({ at, facing: (facing + 200) % 360, distance: upright() ? 17 : 14, rise: 0.6, lift: city.knoll(at) + high }), choose: () => city.solar({ choose: id }) };
  },
  /** The nearest plant that hasn't been shown yet, seen from the south, where its modules face. */
  next(city, from) {
    const { all, planned } = city.solar(), p = seen(all.filter((p) => planned || p.since), from);
    return { pose: { at: p.at, facing: 12, distance: Math.min(900, 110 + Math.sqrt(p.kw) * 6), rise: 0.72, lift: 5 }, choose: () => city.solar({ choose: p.id }) };
  },
};
