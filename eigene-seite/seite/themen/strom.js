import { farOf, number, TAP, upright } from "../bau.js";
import { nearest } from "./naechste.js";

const seen = nearest(), and = (list) => list.join(", ").replace(/, ([^,]*)$/, " und $1");
/** Voltages in one breath, such as "380 und 110 Kilovolt". */
const volts = (list) => `${and([...new Set(list)].sort((a, b) => b - a).map((v) => number(v)))} Kilovolt`;
/** The kinds of lines, by the color that the map gives them. The current of the railway has a voltage that others have too, so its users tell it apart. */
const USERS = [["Bahn", (l) => l.rail], ["Fernnetz und Region", (l) => l.kv[0] > 200], ["Region", () => true]];
const userOf = (line) => USERS.find(([, fits]) => fits(line))[0];
export const strom = {
  id: "strom", name: "Hochspannung", short: "Leitungen", group: "energie", icon: "i-pylon", color: "#b5341c",
  line: "Masten, Leitungen und Betreiber", words: ["Strommast", "Strommasten", "Hochspannungsmast", "Hochspannungsmasten", "Hochspannungsleitung", "Stromleitung", "Freileitung", "Überlandleitung", "Stromtrasse", "Stromnetz", "Strom", "Energie"], layer: "power", taps: "onPylon",
  on: (city) => city.power({ on: true }),
  off: (city) => city.power({ on: false }),
  near: ({ count, distance }, city) => (distance > 200 ? count(city.power().all, Math.max(600, distance * 0.7)) / 6 : 0),
  over: ({ near }, city) => near(city.power().all.map((p) => p.at), 2400, 16),
  panel(city) {
    const { all, lines } = city.power(), kinds = new Map(), top = Math.max(...all.map((p) => p.tall));
    for (const l of lines) { const k = kinds.get(l.color) ?? { user: userOf(l), kv: [], long: 0 }; k.kv.push(...l.kv); k.long += l.long; kinds.set(l.color, k); }
    return {
      text: `${number(all.length)} Masten tragen ${number(lines.reduce((sum, l) => sum + l.long, 0) / 1000)} km Hochspannungsleitung über die Karte. Der höchste misst ${number(top)} m.`,
      legend: [...kinds].map(([color, { user, kv, long }]) => ({ color, name: `${user}, ${volts(kv)}`, value: farOf(long) })),
      note: `Für Höhe, Spannung und Betreiber einen Mast oder eine Leitung ${TAP}.`,
    };
  },
  card(p) {
    const runs = [...new Set(p.lines.flatMap((l) => l.runs.map((r) => r.name)))], next = p.next.map((n) => n.far).sort((a, b) => a - b), owners = [...new Set(p.lines.flatMap((l) => l.by))];
    return {
      name: p.number ? `Mast ${p.number}` : "Strommast",
      rows: [["Höhe", `${number(p.tall)} m`], ["Leitung", `${and([...new Set(p.lines.map(userOf))])}, ${volts(p.lines.flatMap((l) => l.kv))}`], ...(owners.length ? [["Betreiber", and(owners)]] : []), ...(runs.length ? [["Verbindung", runs.join(", ")]] : []),
        ["Bauart", p.pulls ? "Abspannmast, hält den Zug der Seile" : "Tragmast, trägt nur ihr Gewicht"], ...(next.length ? [["Abstand", `${and(next.map((n) => number(n)))} m zum nächsten`]] : [])],
    };
  },
  more: "Nächster Mast",
  /** From one pylon to the nearest that hasn't been shown yet, seen from beside its line. On a phone it has to fit above its card. */
  next(city, from) {
    const p = seen(city.power().all, from), look = upright() ? { distance: p.tall * 5.4, rise: 0.42, down: 0.3 } : { distance: p.tall * 3.2, rise: 0.24 };
    return { pose: { at: p.at, facing: (p.turn + 60) % 360, lift: p.tall * 0.5, ...look }, choose: () => city.power({ choose: p.id }) };
  },
};
