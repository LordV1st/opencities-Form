import { number, TAP } from "../bau.js";

const SEASONS = [["spring", "Mai"], ["summer", "Juli"], [null, "Luftbild"]];
const CROPS = { wheat: "Weizen", barley: "Gerste", rye: "Roggen und Triticale", oats: "Hafer", maize: "Mais", rape: "Raps", beet: "Rüben", potato: "Kartoffeln", bean: "Bohnen und Erbsen", ley: "Ackergras und Klee", meadow: "Wiesen und Weiden", flowers: "Blühflächen", fallow: "Brache und Randstreifen", vegetable: "Gemüse und Erdbeeren", asparagus: "Spargel", orchard: "Obstbäume", berries: "Beeren", nursery: "Baumschulen", firs: "Weihnachtsbäume", coppice: "Schnellwachsende Hölzer" };

export const felder = {
  id: "felder", name: "Felder", short: "Felder", group: "energie", icon: "i-field", color: "#6b7a12",
  line: "Was wo wächst, im Mai und im Juli", words: ["Landwirtschaft", "Acker", "Getreide", "Ernte", ...Object.values(CROPS).flatMap((c) => c.split(" und "))], layer: "fields", taps: "onField",
  // The fields belong to the ground and are always there. The theme says what their colors mean.
  on() {}, off() {},
  near: ({ sample, distance }, city) => (distance > 120 ? sample(city.fields().at) * 2 : 0),
  // There are none in town, so the view goes up until those around it are in the picture.
  over: (goal, city, { above }) => above(3600),
  panel(city, { refresh }) {
    const { year, crops, season } = city.fields(), sums = new Map();
    for (const { kind, area, color } of crops) if (CROPS[kind]) sums.set(kind, { area: (sums.get(kind)?.area ?? 0) + area, color });
    return {
      choices: SEASONS.map(([key, name]) => ({ name, pressed: key === season, press: () => { city.fields(key); refresh(); } })),
      legend: season ? [...sums].sort((a, b) => b[1].area - a[1].area).map(([kind, { area, color }]) => ({ color, name: CROPS[kind], value: area < 1 ? "unter 1 ha" : `${number(area)} ha` })) : [],
      note: `Gemeldet für ${year}. Ein Feld ${TAP}, um zu sehen, was dort wächst und wie groß es ist.`,
    };
  },
  card(f) {
    // One football pitch has 0.714 hectares.
    const pitches = f.area / 0.714;
    return { name: f.crop, rows: [["Größe", `${number(f.area, 1)} Hektar${pitches >= 1.5 ? `, etwa ${number(pitches)} Fußballfelder` : ""}`], ["Gemeldet", `für ${f.year}`]] };
  },
};
