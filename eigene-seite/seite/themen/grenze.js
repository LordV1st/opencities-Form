import { upright } from "../bau.js";

/** Where the parts of the city are. */
const VIEWS = {
  stromberg: { at: [51.8015, 8.2035], facing: 0, distance: 2600, rise: 0.8, lift: 5 },
  lette: { at: [51.8845, 8.159], facing: 0, distance: 2200, rise: 0.8, lift: 5 },
  suenninghausen: { at: [51.7685, 8.1485], facing: 0, distance: 2200, rise: 0.8, lift: 5 },
};
/** The whole city. A phone held upright shows less from side to side, so there the view is from higher up, and the border ends just above the sheet. */
const whole = () => (upright() ? { at: [51.827, 8.169], facing: 0, distance: 29_000, rise: 1.35, lift: 5, down: 0.2 } : { at: [51.814, 8.167], facing: 0, distance: 27_000, rise: 1.2, lift: 5 });

/** The city's border as a line on the ground. */
export const grenze = {
  id: "grenze", name: "Stadtgrenze", short: "Grenze", group: "stadt", icon: "i-border", color: "#cc145c",
  line: "Bis wohin Oelde reicht", words: ["Stadtgebiet", "Gemeindegrenze", "Verwaltungsgrenze", "Ortsteile", "Ortsteil"], layer: "city",
  on: (city) => city.border({ on: true }),
  off: (city) => city.border({ on: false }),
  near: ({ distance }) => (distance > 7000 ? 0.9 : 0),
  // From close by nobody would see the line, so the view goes up until the whole city is in it.
  over: ({ distance }) => (distance < 6000 ? whole() : null),
  panel: (city, { visit }) => ({
    text: "Zur Stadt Oelde gehören auch Stromberg, Lette und Sünninghausen. Das Stadtgebiet ist rund 103 Quadratkilometer groß.",
    // Two rows, because four names don't fit beside each other.
    choices: [["Ganze Stadt", "whole"], ["Stromberg", "stromberg"]].map(([name, id]) => ({ name, press: () => visit(id) })),
    buttons: [["Lette", "lette"], ["Sünninghausen", "suenninghausen"]].map(([name, id]) => ({ name, press: () => visit(id) })),
    legend: [{ color: "#cc145c", name: "Grenze der Stadt" }],
  }),
  visit: (city, id) => ({ pose: VIEWS[id] ?? whole(), choose() {} }),
};
