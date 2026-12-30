// How loud the motorway, the main roads and the railway are around Oelde: the numbers of the official noise maps, and the colors and words for them. Works without the page, so it can be tested.
import { numberAt, once, painted, placeIn, rgb, unpack } from "./raster.js";
import { SIGHTS } from "./ziele.js";

/**
 * What the maps know: the mean of the whole day, in which the evening counts 5 and the night 10 decibels more than they are, and the mean of the night, from 10 to 6 o'clock. Never compare the two.
 * `first` is where the official count of the people begins, in dB(A). The night of the railway begins at 45, so the one of the roads does here too. `colors` holds one for each 5 decibels from there, the last for that much and more.
 */
export const TIMES = [
  { name: "24 Stunden", icon: "i-light", first: 55, colors: ["#f9d057", "#f29e2e", "#dd4a30", "#a81e64", "#54208a"] },
  { name: "Nacht", icon: "i-moon", first: 45, colors: ["#fdf0a4", "#f9d057", "#f29e2e", "#dd4a30", "#a81e64", "#54208a"] },
];
/** How wide a class is, in decibels. */
export const CLASS = 5;
/** The classes of a time, from the quietest up: where each begins, its color, and what it is called, such as "55 bis 59 dB(A)". */
export const classesOf = (time) => { const { first, colors } = TIMES[time]; return colors.map((color, i) => { const from = first + i * CLASS, last = i === colors.length - 1; return { from, color, short: last ? `ab ${from}` : `${from}–${from + CLASS - 1}`, name: last ? `${from} dB(A) und mehr` : `${from} bis ${from + CLASS - 1} dB(A)` }; }); };
/** The class of a number of decibels, or null for less than the first. */
export const classOf = (decibels, time) => classesOf(time).findLast(({ from }) => decibels >= from) ?? null;

/** Whose noise the map shows. */
export const SOURCES = [{ name: "Beides", of: ["road", "rail"] }, { name: "Straße", of: ["road"] }, { name: "Bahn", of: ["rail"] }];
/** The louder one of the sources that count, in decibels, or null where both stay below the first class. */
export const loudest = (levels, source) => SOURCES[source].of.reduce((most, of) => (levels[of] > (most ?? 0) ? levels[of] : most), null);

/** How strongly the color of the first class covers the ground, from 0 to 255, and how much more each louder one does. */
const MUCH = 150, MORE = 18;
/** How many meters the blanket rises for each decibel. */
export const UP = 5;
/** How many decibels lie between two of its waves. */
const WAVES = 3;

/** A file from `laerm.mjs`, ready for the map. In its pictures, 0 means less than the first class, and every other number is one more than the decibels over it. Nothing is worked out before someone needs it. */
export function noiseOf({ box, wide, high, layers, people }) {
  const all = {}, packed = {}, placeOf = placeIn(box, wide, high), idOf = (source, time) => source + (time ? "Night" : "");
  for (const layer of layers) { packed[layer.id] = layer; all[layer.id] = once(() => unpack(layer.text, layer.like && all[layer.like]())); }
  const one = (id, i) => numberAt(packed[id].text, i, packed[id].like && one(packed[id].like, i));
  return {
    /** How many people live with how much noise: `from` so many decibels on, over the whole day and at night, and how many that are at the roads and at the railway. Never add up the two, because someone can hear both. */
    people,
    /** How loud each source is at a spot, in decibels, or null where it stays below the first class. */
    at(at, time) { const i = placeOf(at); return Object.fromEntries(SOURCES[0].of.map((of) => { const v = i < 0 ? 0 : one(idOf(of, time), i); return [of, v ? TIMES[time].first + v - 1 : null]; })); },
    /** What `city.wash` lays over the land: the louder of the sources that count, in the colors of the classes, as a blanket that is higher where it is louder. */
    pictureOf(time, source) {
      const [first, other] = SOURCES[source].of.map((of) => all[idOf(of, time)]()), levels = other ? new Uint8Array(first.length) : first, classes = classesOf(time);
      if (other) for (let i = 0; i < levels.length; i++) levels[i] = first[i] > other[i] ? first[i] : other[i];
      return { box, wide, high, colors: painted(levels, (v) => { const i = Math.min(classes.length - 1, Math.floor((v - 1) / CLASS)); return [...rgb(classes[i].color), MUCH + i * MORE]; }), rise: { heights: levels, up: UP, waves: UP * WAVES } };
    },
  };
}

const sight = (slug, distance) => { const { name, at } = SIGHTS.find((s) => s.slug === slug); return { id: slug, name, at, distance }; };
/** Where it is worth to look and listen, from loud to quiet. Everybody may go there. */
export const SPOTS = [
  { id: "a2", name: "Feld an der A2", at: [51.8129, 8.15], distance: 1500 },
  { id: "bahnhof", name: "Bahnhof", at: [51.82948, 8.1442], distance: 900 },
  sight("klipp-klapp", 1100), sight("haus-nottbeck", 1100), sight("potts-brauerei", 1100),
];
