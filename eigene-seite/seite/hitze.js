// How hot a summer day gets in Oelde: what the climate model of the state says for every 25 meters, and the colors and words for it. Works without the page, so it can be tested.

/** The two days of the model: the word to choose, how a sentence names it, and the place in the lists below. */
export const DAYS = [["Typisch", "typischen"], ["Extrem", "extremen"]].map(([name, one]) => ({ name, one }));
/** The date of both days, and the two moments that the model knows. The state says 14 and 4 o'clock, without summer time. */
export const DATE = "21. Juni", TIMES = [
  { name: "15 Uhr", icon: "i-light", when: Date.UTC(2026, 5, 21, 13), layers: ["day", "hotDay"] },
  { name: "5 Uhr", icon: "i-moon", when: Date.UTC(2026, 5, 21, 3), layers: ["night", "hotNight"] },
];
const COLORS = [["#2c7fb8", "#8fd0c4", "#ffe28a", "#f4793b", "#a3123a"], ["#2b5fa8", "#5fa9cf", "#c4e0b4", "#ffd873", "#ef6a3a", "#a3123a", "#6d0b2c"]];
/**
 * What the colors mean. By day it is how hot it feels in the sun, in the classes of VDI 3787, and at night the temperature of the air, in the classes of the state. Never compare the two.
 * `to` is where a class ends in degrees, `short` what fits below its color, and `name` what the class is called. One without `short` is rare and stays out of the legend.
 */
export const SCALES = [
  [[23, "bis 23°", "Keine Wärmebelastung"], [29, "ab 23°", "Leichte Wärmebelastung"], [35, "ab 29°", "Mäßige Wärmebelastung"], [41, "ab 35°", "Starke Wärmebelastung"], [Infinity, "ab 41°", "Extreme Wärmebelastung"]],
  // The state also splits the coolest class at 14 degrees.
  [[15.5, "bis 15,5", "Niedrige Temperatur in der Nacht"], [17, "ab 15,5", "Keine Überwärmung in der Nacht"], [18.5, "ab 17", "Schwache Überwärmung in der Nacht"], [20, "ab 18,5", "Mäßige Überwärmung in der Nacht"], [21.5, "ab 20", "Starke Überwärmung in der Nacht"], [23, "ab 21,5", "Sehr starke Überwärmung in der Nacht"], [Infinity, null, "Extreme Überwärmung in der Nacht"]],
].map((list, time) => list.map(([to, short, name], i) => ({ to, short, name, color: COLORS[time][i] })));
export const classOf = (degrees, time) => SCALES[time].find((c) => degrees <= c.to);

/** How strongly the colors cover the ground, from 0 to 255. */
const MUCH = 212;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** The color for a temperature. In the middle of a class it is the one of the legend, and between two of them it changes evenly. */
export function colorAt(degrees, time) {
  const scale = SCALES[time], step = scale[1].to - scale[0].to, at = Math.min(scale.length - 1, Math.max(0, (degrees - scale[0].to) / step + 0.5)), i = Math.min(scale.length - 2, Math.floor(at)), [a, b] = [scale[i], scale[i + 1]].map((c) => rgb(c.color));
  return a.map((c, k) => Math.round(c + (b[k] - c) * (at - i)));
}

/** Two numbers of a picture beside each other are mostly alike, so a file keeps only by how much each one differs from what its neighbors let expect, as one letter. That packs well. `like` is a picture that changes in the same way. */
const LETTERS = 91, FIRST = 35, BACKSLASH = 92;
const letter = (n) => { const code = FIRST + n; return String.fromCharCode(code < BACKSLASH ? code : code + 1); };
const valueOf = (code) => code - FIRST - (code > BACKSLASH ? 1 : 0);
/** What the neighbors to the west and north let expect. */
const guess = (all, i, wide) => { const w = i % wide ? all[i - 1] : 0, n = i >= wide ? all[i - wide] : 0; return w && n ? (w + n) >> 1 : w || n; };
const expected = (all, i, wide, like) => guess(all, i, wide) + (like ? like[i] - guess(like, i, wide) : 0);
const wrap = (n) => ((n % LETTERS) + LETTERS) % LETTERS;
export const pack = (all, wide, like) => Array.from(all, (v, i) => letter(wrap(v - expected(all, i, wide, like)))).join("");
export function unpack(text, wide, like) {
  const all = new Uint8Array(text.length);
  for (let i = 0; i < all.length; i++) all[i] = wrap(valueOf(text.charCodeAt(i)) + expected(all, i, wide, like));
  return all;
}

/** A file from `hitze.mjs`, ready for the map. In a picture, 0 means that the model says nothing there, and every other number is a temperature. */
export function heatOf({ box, wide, high, layers, air }) {
  const [south, west, north, east] = box, all = {};
  for (const { id, like, from, step, text } of layers) all[id] = { from, step, values: unpack(text, wide, all[like]?.values) };
  const [strength, ways] = [air.strength, air.ways].map((text) => unpack(text, air.wide)), flow = new Uint8Array(strength.length * 4), pictures = {};
  for (let i = 0; i < strength.length; i++) {
    const way = (ways[i] / air.points) * 2 * Math.PI;
    flow.set(strength[i] ? [128 + 127 * Math.sin(way), 128 - 127 * Math.cos(way), (strength[i] / air.most) * 255, 255] : [128, 128, 0, 0], i * 4);
  }
  const drift = { wide: air.wide, high: air.high, flow, color: "#cfeaff" };
  /** The place of a spot in the pictures, or -1 outside of them. */
  const placeOf = ([lat, lon], across, down) => { const x = Math.floor(((lon - west) / (east - west)) * across), y = Math.floor(((north - lat) / (north - south)) * down); return x < 0 || y < 0 || x >= across || y >= down ? -1 : y * across + x; };
  const degreesAt = (at, time, day) => { const { from, step, values } = all[TIMES[time].layers[day]], v = values[placeOf(at, wide, high)]; return v ? from + (v - 1) * step : null; };
  return {
    degreesAt,
    /** Whether cold air flows over a spot at night. */
    airAt: (at) => { const v = strength[placeOf(at, air.wide, air.high)] ?? 0; return v / air.most; },
    /** What `city.wash` lays over the land. Only at night, cold air drifts over it. */
    pictureOf(time, day) {
      const id = TIMES[time].layers[day];
      if (!pictures[id]) {
        const { from, step, values } = all[id], colors = new Uint8Array(values.length * 4), of = Array.from({ length: LETTERS }, (_, v) => (v ? [...colorAt(from + (v - 1) * step, time), MUCH] : [0, 0, 0, 0]));
        values.forEach((v, i) => colors.set(of[v], i * 4));
        pictures[id] = { box, wide, high, colors, ...(time && { drift }) };
      }
      return pictures[id];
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
export const MARKET = [51.825687, 8.143786];
