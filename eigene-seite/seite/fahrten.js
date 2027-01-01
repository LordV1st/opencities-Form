// What people can ride in: the next trains and buses from the station, and cars on the motorway. Works without the page, so it
// can be tested. The map knows when what leaves, and this file how people say it.

import { transitNote } from "./fahrplan.js";
import { timeOf } from "./licht.js";

/** Between the platforms and the bus station. Everything within so many meters leaves "ab Bahnhof". */
export const BAHNHOF = [51.82905, 8.1433];
const REACH = 150, /** So many buses are enough of a choice, out of one for each line. */ BUSES = 6;
/** Where the A2 comes closest to the town. A car gets there some kilometers after someone got in. */
export const A2 = [51.8142, 8.1528];
/** On the motorway, the nearest towns that its signs name. */
const TOWNS = { east: "Hannover", west: "Dortmund" };
/** `waits` is how many seconds it still stands at the stop when someone gets in, as `EARLY` in the engine's `rails.ts` and `buses.ts` says. */
const KINDS = {
  train: { color: "#9b1c31", over: "Der Zug hat den Rand der Karte erreicht.", foot: transitNote, waits: 14 },
  bus: { over: "Hier endet die Fahrt.", foot: transitNote, waits: 12 },
  car: { color: "#1d4fa0", over: "Das Auto hat den Rand der Karte erreicht." },
};

/** A time of the timetable, such as "06:48 Uhr". After midnight its seconds go on. */
const clock = (at) => `${timeOf(Math.floor(at / 60) % 1440)} Uhr`;
/** Where a line goes. One of them only drives a round through the town and comes back. */
const nameOf = (line, to) => (to === "Oelde, Bahnhof" ? `${line}, eine Runde durch Oelde` : `${line} nach ${tidy(to)}`);
/** "Hamm(Westf)Hbf" and "HC-Clarholz, Bahnhof" are written for a computer. */
const tidy = (to) => to.replace(/^HC-/, "").replace(/\s*\(/g, " (").replace(/\)(?=\w)/g, ") ").trim();

/** Where something goes, for a list with the line beside it. */
export const whither = (to) => (to === "Oelde, Bahnhof" ? "Runde durch Oelde" : tidy(to));

/** One thing to ride in. `what` is how the map calls it. */
const ride = (kind, own, more) => ({ kind, what: { [kind]: own }, ...KINDS[kind], ...more });
/** All that people can get into, with what leaves first at the top of its kind. */
export const ridesOf = (city) => {
  const { trains, buses } = city.rides(BAHNHOF, REACH), { cars } = city.rides(A2, REACH);
  return [
    ...trains.map(({ trip, name, at }) => { const [, line, to] = /^(\S+ \d+) (.+)$/.exec(name) ?? [, "Zug", name]; return ride("train", trip, { name: `${line} nach ${tidy(to)}`, short: line, line: `Abfahrt ${clock(at)}` }); }),
    ...buses.slice(0, BUSES).map(({ trip, line, to, at, color }) => ride("bus", trip, { name: nameOf(line, to), short: `Bus ${line}`, line: `Abfahrt ${clock(at)}`, color })),
    ...cars.map(({ route, heading }) => { const to = TOWNS[heading < 180 ? "east" : "west"]; return ride("car", route, { name: `A2 Richtung ${to}`, short: "Auto", line: "Simulierter Verkehr" }); }),
  ];
};
/** The bus that someone tapped, which is out right now and doesn't wait at the station. */
export const busNow = (city, trip) => { const { line, to } = city.buses().buses.find((b) => b.key === trip) ?? {}; return line ? ride("bus", trip, { name: `${line} nach ${tidy(to)}`, short: `Bus ${line}`, line: "Unterwegs", now: true, waits: 0 }) : null; };
/** Gets into one of them. The answer says from where to look at it, and lets people ride along. It is null if that isn't possible, such as without a connection, because the code for it only comes with the first ride. */
export const board = (city, { kind, what, now }, ended) => city.board(what, now ? undefined : kind === "car" ? A2 : BAHNHOF, ended).catch((error) => { console.error(error); return null; });
