// The memorial stones for people whom the Nazis persecuted, drove out or murdered. A quiet round without numbers to collect: no sounds, no glow, and nothing about who lives there today.
import { inWords, lazy, make, TAP, upright } from "../bau.js";
import { cardOfPlace, cardOfStone, found, lineOf, placesOf, poseOf } from "../stolpersteine.js";
import { nearest } from "./naechste.js";

const BRASS = "#8a6516";
/** Two corners around the eight places in the middle of Oelde, and around the two in Stromberg. They are known before the file is here. */
export const AROUND = [[51.8230, 8.1408], [51.8289, 8.1486], [51.8010, 8.2036], [51.8017, 8.2060]];
let /** The file, and its places once they are here. */ file = null, places = [], on = false;
const wanted = lazy(() => import("../../stolpersteine.json").then(({ default: read }) => { file = read; return (places = placesOf(read)); }));
const seen = nearest(), list = () => ({ begins: file.begins, ink: "#a9781f", places });
/** A place, or someone's stone there, by an id such as "eickhoff" or "eickhoff/3". */
const find = (id) => { const place = places.find((p) => p.id === id.split("/")[0]); return { id, place, person: place.people.find((p) => p.id === id) }; };
const people = (all, visit) => all.map(({ id, name, line }) => ({ color: BRASS, name, line, press: () => visit(id) }));

/** The Stolpersteine of Oelde and Stromberg, at their places in the paving. */
export const stolper = {
  id: "stolper", name: "Stolpersteine", short: "Gedenken", group: "stadt", icon: "i-stone", color: BRASS,
  line: "Ein stiller Rundgang zum Gedenken", words: ["Stolperstein", "Gedenkstein", "Gedenken", "Erinnerung", "Mahnmal", "Nationalsozialismus", "NS-Zeit", "Holocaust", "Shoah", "Juden", "Jüdische Geschichte", "Gunter Demnig"], layer: "city", taps: "onStone",
  // Whoever walks from place to place finds the stones there too. The writing is small, so people can come closer than elsewhere.
  stays: true, closest: 0.5,
  async on(city) { on = true; await wanted(); if (on) await city.stones({ list: list() }); },
  off(city) { on = false; void city.stones({ list: null }); },
  near: ({ count, distance }) => (distance < 900 && count(AROUND.map((at) => ({ at })), 500) > 1 ? 0.55 : 0),
  over: ({ near }) => near(AROUND, 300, 2),
  panel(city, { visit }) {
    if (!places.length) return { text: "Die Stolpersteine werden geladen …" };
    const line = (p) => ({ color: BRASS, name: p.street, line: lineOf(p), press: () => visit(p.id) }), [oelde, stromberg] = ["Oelde", "Stromberg"].map((town) => places.filter((p) => p.town === town).map(line));
    return {
      text: `${places.reduce((sum, p) => sum + p.people.length, 0)} kleine Gedenksteine im Pflaster, an zehn Stellen. Jeder steht für einen Menschen, der dort gewohnt hat und in der Zeit des Nationalsozialismus verfolgt, vertrieben oder ermordet wurde. Zum Lesen eine Stelle ${TAP}.`,
      items: [{ head: "In Oelde" }, ...oelde, { head: "In Stromberg" }, ...stromberg],
      note: `Verlegt am ${inWords(file.laid)} von dem Künstler Gunter Demnig, auf Anregung der Gruppe „Wir Christen in Oelde“.`,
    };
  },
  find,
  card({ place, person }, city, { visit, lookAround }) {
    if (!person) return { ...cardOfPlace(place, file.laid), low: true, items: people(place.people, visit) };
    const { text, ...card } = cardOfStone(person, place, file.begins), beside = place.people.filter((p) => p !== person), { stone, group } = person;
    return {
      ...card, low: true, note: make("span", text, { className: "plate" }),
      items: beside.length ? [{ head: "An derselben Stelle" }, ...people(beside, visit)] : [],
      more: [{ name: "Stein ansehen", icon: "i-turn", press: () => lookAround({ name: person.name, note: "Die Schrift ist nach Fotos nachgezeichnet. Kratzer und Flecken auf dem Messing sind nur ungefähr so.", look: 0.09, from: [0.1, 1, 0.8], turns: false, make: async () => (await import("opencities/stone")).stoneAlone(stone, { begins: file.begins, ...group }) }) }],
    };
  },
  close: ({ person }) => (person ? "Zum Stein" : "Zu den Steinen"), more: "Nächste Stelle",
  entries: async () => found(await wanted()),
  visit(city, id) {
    const pose = poseOf(find(id), upright());
    return { pose: { ...pose, lift: city.knoll(pose.at) }, choose: () => city.stones({ choose: id }) };
  },
  next(city, from) { return this.visit(city, seen(places, from).id); },
};
