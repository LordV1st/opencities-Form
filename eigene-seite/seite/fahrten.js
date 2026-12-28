// What people can ride in: the next trains and buses from the station, and cars on the motorway. Works without the page, so it
// can be tested. The map knows when what leaves, and this file how people say it.

/** Between the platforms and the bus station. Everything within so many meters leaves "ab Bahnhof". */
export const BAHNHOF = [51.82905, 8.1433];
const REACH = 150, /** So many buses are enough of a choice, out of one for each line. */ BUSES = 6;
/** On the motorway, the nearest towns that its signs name. */
const TOWNS = { east: "Hannover", west: "Dortmund" };
const KINDS = {
  train: { color: "#9b1c31", over: "Der Zug hat den Rand der Karte erreicht.", foot: "Beispielfahrplan, keine Echtzeit" },
  bus: { over: "Hier endet die Fahrt.", foot: "Beispielfahrplan, keine Echtzeit" },
  car: { color: "#1d4fa0", over: "Das Auto hat den Rand der Karte erreicht." },
};

/** A time of the timetable, such as "6:48 Uhr". After midnight its seconds go on. */
const clock = (at) => { const minutes = Math.floor(at / 60) % 1440; return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")} Uhr`; };
/** Where a line goes. One of them only drives a round through the town and comes back. */
const nameOf = (line, to) => (to === "Oelde, Bahnhof" ? `${line}, eine Runde durch Oelde` : `${line} nach ${tidy(to)}`);
/** "Hamm(Westf)Hbf" and "HC-Clarholz, Bahnhof" are written for a computer. */
const tidy = (to) => to.replace(/^HC-/, "").replace(/\s*\(/g, " (").replace(/\)(?=\w)/g, ") ").trim();

/** One thing to ride in. `what` is how the map calls it, and `id` how the page does. */
const ride = (kind, own, what, more) => ({ kind, id: `${kind}|${own}`, what, ...KINDS[kind], ...more });
/** All that people can get into, with what leaves first at the top of its kind. */
export const ridesOf = (city) => {
  const { trains, buses, cars } = city.rides(BAHNHOF, REACH);
  return [
    ...trains.map(({ trip, name, at }) => { const [, line, to] = /^(\S+ \d+) (.+)$/.exec(name) ?? [, "Zug", name]; return ride("train", trip, { train: trip }, { name: `${line} nach ${tidy(to)}`, short: line, line: `Abfahrt ${clock(at)}` }); }),
    ...buses.slice(0, BUSES).map(({ trip, line, to, at, color }) => ride("bus", trip, { bus: trip }, { name: nameOf(line, to), short: `Bus ${line}`, line: `Abfahrt ${clock(at)}`, color })),
    ...cars.map(({ route, heading }) => { const to = TOWNS[heading < 180 ? "east" : "west"]; return ride("car", route, { car: route }, { name: `A2 Richtung ${to}`, short: "Auto", line: "Simulierter Verkehr" }); }),
  ];
};
/** The bus that someone tapped, which is out right now and doesn't wait at the station. */
export const busNow = (city, trip) => { const { line, to } = city.buses().buses.find((b) => b.key === trip) ?? {}; return line ? ride("bus", trip, { bus: trip }, { name: `${line} nach ${tidy(to)}`, short: `Bus ${line}`, line: "Unterwegs", now: true }) : null; };
/** Gets into one of them. The answer says from where to look at it, and lets people ride along. */
export const board = (city, { what, now }, ended) => city.board(what, now ? undefined : BAHNHOF, ended);
