// How hot a summer day gets in Oelde: what the climate model of the state says for every 25 meters, and the colors and words for it. Works without the page, so it can be tested.

import { SIGHTS } from "./ziele.js";

/** The two days of the model: the word to choose, and how a sentence names it. */
export const DAYS = [{ name: "Typisch", one: "typischen" }, { name: "Extrem", one: "extremen" }];
/** The date of both days, and the two moments that the model knows. The state says 14 and 4 o'clock, without summer time. `layers` names the picture of each day. */
export const DATE = "21. Juni", TIMES = [
  { name: "15 Uhr", icon: "i-light", when: Date.UTC(2026, 5, 21, 13), layers: ["day", "hotDay"] },
  { name: "5 Uhr", icon: "i-moon", when: Date.UTC(2026, 5, 21, 3), layers: ["night", "hotNight"] },
];
/**
 * What the colors mean. By day it is how hot it feels in the sun, in the classes of VDI 3787, and at night the temperature of the air, in the classes of the state. Never compare the two.
 * `to` is where a class ends in degrees, `short` what fits below its color, and `name` what the class is called. One without `short` is rare and stays out of the legend.
 */
export const SCALES = [
  [[23, "#2c7fb8", "bis 23°", "Keine Wärmebelastung"], [29, "#8fd0c4", "ab 23°", "Leichte Wärmebelastung"], [35, "#ffe28a", "ab 29°", "Mäßige Wärmebelastung"], [41, "#f4793b", "ab 35°", "Starke Wärmebelastung"], [Infinity, "#a3123a", "ab 41°", "Extreme Wärmebelastung"]],
  // The state also splits the coolest class at 14 degrees.
  [[15.5, "#2b5fa8", "bis 15,5", "Niedrige Temperatur in der Nacht"], [17, "#5fa9cf", "ab 15,5", "Keine Überwärmung in der Nacht"], [18.5, "#c4e0b4", "ab 17", "Schwache Überwärmung in der Nacht"], [20, "#ffd873", "ab 18,5", "Mäßige Überwärmung in der Nacht"], [21.5, "#ef6a3a", "ab 20", "Starke Überwärmung in der Nacht"], [23, "#a3123a", "ab 21,5", "Sehr starke Überwärmung in der Nacht"], [Infinity, "#6d0b2c", null, "Extreme Überwärmung in der Nacht"]],
].map((list) => list.map(([to, color, short, name]) => ({ to, color, short, name })));
export const classOf = (degrees, time) => SCALES[time].find((c) => degrees <= c.to);

/** How strongly the colors cover the ground, from 0 to 255. */
const MUCH = 212;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** The color for a temperature. In the middle of a class it is the one of the legend, and between two of them it changes evenly. */
export function colorAt(degrees, time) {
  const scale = SCALES[time], step = scale[1].to - scale[0].to, at = Math.min(scale.length - 1, Math.max(0, (degrees - scale[0].to) / step + 0.5)), i = Math.min(scale.length - 2, Math.floor(at)), [a, b] = [scale[i], scale[i + 1]].map((c) => rgb(c.color));
  return a.map((c, k) => Math.round(c + (b[k] - c) * (at - i)));
}

/** In a file, each number of a picture is one letter. For a picture that is much like another one, it only says how much the two differ, which packs better. */
const LETTERS = 91, FIRST = 35, BACKSLASH = 92;
const letter = (n) => { const code = FIRST + n; return String.fromCharCode(code < BACKSLASH ? code : code + 1); };
const valueOf = (code) => code - FIRST - (code > BACKSLASH ? 1 : 0);
export const pack = (all, like) => Array.from(all, (v, i) => letter((v - (like?.[i] ?? 0) + LETTERS) % LETTERS)).join("");
export function unpack(text, like) {
  const all = new Uint8Array(text.length);
  for (let i = 0; i < all.length; i++) all[i] = (valueOf(text.charCodeAt(i)) + (like ? like[i] : 0)) % LETTERS;
  return all;
}

/** Makes something when it is first asked for, and keeps it. */
const once = (make) => { let made; return () => (made ??= make()); };
/** A file from `hitze.mjs`, ready for the map. In a picture, 0 means that the model says nothing there, and every other number is a temperature. Nothing is worked out before someone needs it, so that a phone opens the first picture sooner. */
export function heatOf({ box, wide, high, layers, air }) {
  const [south, west, north, east] = box, all = {};
  for (const { id, like, from, step, text } of layers) all[id] = once(() => ({ from, step, values: unpack(text, like && all[like]().values) }));
  /** How much cold air flows, in steps up to `air.most`. */
  const strength = once(() => unpack(air.strength));
  const drift = once(() => {
    const ways = unpack(air.ways), much = strength(), flow = new Uint8Array(much.length * 4);
    const [toEast, toSouth] = [Math.sin, (way) => -Math.cos(way)].map((part) => Array.from({ length: air.points }, (_, p) => Math.round(128 + 127 * part((p / air.points) * 2 * Math.PI))));
    for (let i = 0; i < much.length; i++) { const w = ways[i], on = much[i] > 0; flow[4 * i] = on ? toEast[w] : 128; flow[4 * i + 1] = on ? toSouth[w] : 128; flow[4 * i + 2] = (much[i] / air.most) * 255; }
    return { wide: air.wide, high: air.high, flow, color: "#cfeaff" };
  });
  /** The place of a spot in the pictures, or -1 outside of them. */
  const placeOf = ([lat, lon], across, down) => { const x = Math.floor(((lon - west) / (east - west)) * across), y = Math.floor(((north - lat) / (north - south)) * down); return x < 0 || y < 0 || x >= across || y >= down ? -1 : y * across + x; };
  return {
    degreesAt(at, time, day) { const { from, step, values } = all[TIMES[time].layers[day]](), v = values[placeOf(at, wide, high)]; return v ? from + (v - 1) * step : null; },
    /** Whether cold air flows over a spot at night. */
    airAt: (at) => Boolean(strength()[placeOf(at, air.wide, air.high)]),
    /** What `city.wash` lays over the land. Only at night, cold air drifts over it. */
    pictureOf(time, day) {
      const { from, step, values } = all[TIMES[time].layers[day]](), tones = new Uint8Array(LETTERS * 4), pixels = new Uint32Array(values.length);
      for (let v = 1; v < LETTERS; v++) tones.set([...colorAt(from + (v - 1) * step, time), MUCH], v * 4);
      // Four bytes at once, because there are half a million pixels.
      const words = new Uint32Array(tones.buffer);
      for (let i = 0; i < values.length; i++) pixels[i] = words[values[i]];
      return { box, wide, high, colors: new Uint8Array(pixels.buffer), ...(time && { drift: drift() }) };
    },
  };
}

/** Where it stays coolest in the afternoon, chosen by hand: by the water or in the shade of a wood, and spread over the city. */
export const COOL = [
  { id: "muehlensee", name: "Mühlensee", at: [51.8157, 8.1412], distance: 420 },
  { id: "bergeler-wald", name: "Bergeler Wald", at: [51.80953, 8.16544], distance: 700 },
  { id: "geisterholz", name: "Geisterholz", at: [51.83576, 8.11033], distance: 900 },
  { id: "kreuzbusch", name: "Kreuzbusch in Stromberg", at: [51.79955, 8.20072], distance: 420 },
  { id: "mackenberg", name: "Mackenberg bei Sünninghausen", at: [51.7727, 8.12229], distance: 700 },
];
/** The middle of the town, to compare them with. */
export const MARKET = SIGHTS.find((s) => s.slug === "innenstadt").at;
