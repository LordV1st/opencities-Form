import { farOf, number, TAP, together, upright } from "../bau.js";
import { nearest } from "./naechste.js";

const seen = nearest();
/** Voltages in one breath, such as "380 und 110 Kilovolt". */
const volts = (list) => `${together([...new Set(list)].sort((a, b) => b - a).map((v) => number(v)))} Kilovolt`;
/** Who the current of each kind of line is for. The railway's has a voltage that others have too, so its users tell it apart. */
const USERS = { long: "Fernnetz und Region", region: "Region", rail: "Bahn" };
export const strom = {
  id: "strom", name: "Hochspannung", short: "Leitungen", group: "energie", icon: "i-pylon", color: "#b5341c",
  line: "Masten, Leitungen und Betreiber", words: ["Strommast", "Strommasten", "Hochspannungsmast", "Hochspannungsmasten", "Hochspannungsleitung", "Stromleitung", "Freileitung", "Überlandleitung", "Stromtrasse", "Stromnetz", "Strom", "Energie"], layer: "power", taps: "onPylon",
  on: (city) => city.power({ on: true }),
  off: (city) => city.power({ on: false }),
  near: ({ count, distance }, city) => (distance > 200 ? count(city.power().all, Math.max(600, distance * 0.7)) / 6 : 0),
  over: ({ near }, city) => near(city.power().all.map((p) => p.at), 2400, 16),
  panel(city) {
    const { all, lines } = city.power(), kinds = Object.keys(USERS).map((kind) => lines.filter((l) => l.kind === kind)).filter((own) => own.length), long = (own) => own.reduce((sum, l) => sum + l.long, 0), top = Math.max(...all.map((p) => p.tall));
    return {
      text: `${number(all.length)} Masten tragen ${number(long(lines) / 1000)} km Hochspannungsleitung über die Karte. Der höchste misst ${number(top)} m.`,
      legend: kinds.map((own) => ({ color: own[0].color, name: `${USERS[own[0].kind]}, ${volts(own.flatMap((l) => l.kv))}`, value: farOf(long(own)) })),
      note: `Für Höhe, Spannung und Betreiber einen Mast oder eine Leitung ${TAP}.`,
    };
  },
  card(p) {
    const runs = [...new Set(p.lines.flatMap((l) => l.runs.map((r) => r.name)))], next = p.next.map((n) => n.far).sort((a, b) => a - b), owners = [...new Set(p.lines.flatMap((l) => l.by))];
    return {
      name: p.number ? `Mast ${p.number}` : "Strommast",
      rows: [["Höhe", `${number(p.tall)} m`], ["Leitung", `${together([...new Set(p.lines.map((l) => USERS[l.kind]))])}, ${volts(p.lines.flatMap((l) => l.kv))}`], ...(owners.length ? [["Betreiber", together(owners)]] : []), ...(runs.length ? [["Verbindung", runs.join(", ")]] : []),
        ["Bauart", p.pulls ? "Abspannmast, hält den Zug der Seile" : "Tragmast, trägt nur die Seile"], ...(next.length ? [["Abstand", `${together(next.map((n) => number(n)))} m zum nächsten`]] : [])],
    };
  },
  close: () => "Heranzoomen", more: "Nächster Mast",
  /** The arms of a pylon with its insulators, a little from the side of its wires and with the sun behind whoever looks. On a phone they have to fit above its card. */
  visit(city, id) {
    const { at, turn, head: { high, tall, wide } } = city.power().all.find((p) => p.id === id), north = (deg) => Math.cos((deg * Math.PI) / 180);
    const look = upright() ? { distance: Math.min(88, 6 + Math.max(wide * 3, tall * 2.8)), down: 0.33 } : { distance: 6 + Math.max(wide * 1.6, tall * 1.5) };
    return { pose: { at, facing: [35, 145, 215, 325].map((side) => (turn + side) % 360).sort((a, b) => north(b) - north(a))[0], rise: 0.12, lift: city.knoll(at) + high, ...look }, choose: () => city.power({ choose: id }) };
  },
  /** From one pylon to the nearest that hasn't been shown yet, seen from beside its line. On a phone it has to fit above its card. */
  next(city, from) {
    const p = seen(city.power().all, from), look = upright() ? { distance: p.tall * 5.4, rise: 0.42, down: 0.3 } : { distance: p.tall * 3.2, rise: 0.24 };
    return { pose: { at: p.at, facing: (p.turn + 60) % 360, lift: p.tall * 0.5, ...look }, choose: () => city.power({ choose: p.id }) };
  },
};
