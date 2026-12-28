// The listed monuments of Oelde, and the words for them. It works without the page, so it can be tested.
import { beyondOf, inWords, number, ringOf, spanOf, TAP } from "./bau.js";

/** How each kind looks. `glow` is light that rises from its outline, in meters, `yields` says that light and color give way to whoever comes close, `holds` that something small stands in it, and `dot` a dot in pixels, for what is too small to see from afar. Graves have neither: they are no attraction. */
export const LOOKS = {
  haus: { name: "Häuser, Kirchen und Höfe", color: "#f5a623", much: 0.4, line: "#9a5b00", glow: 12, dot: 11, yields: true },
  klein: { name: "Kleine Schätze am Weg", color: "#0fb8b2", much: 0.6, line: "#00706e", glow: 20, dot: 12, yields: true, holds: true },
  wall: { name: "Landwehr, die alte Grenze", color: "#ff6a1f", much: 0.3, line: "#e04a00", glow: 34, dot: 13 },
  boden: { name: "Anderes im Boden, ungefähr", color: "#8a5bd6", much: 0.12, line: "#5b2fa8" },
  grab: { name: "Friedhöfe und Gräber", color: "#5f7386", much: 0.42, line: "#3f5060" },
};
/** What people can choose to see: its button, the button to the next one, what the panel says about so many of them, and where to begin. */
export const CHOICES = {
  alle: { name: "Alle", more: "Nächstes Denkmal", text: (n) => `${n} geschützte Denkmäler, von der Burg bis zur letzten Straßenpumpe. Für seine Geschichte eins ${TAP}.`, first: ["71", "84", "91", "96", "B004a"] },
  klein: { name: "Kleine Schätze", more: "Nächster kleiner Schatz", text: () => `Wegekreuze, Bildstöcke, Kapellen, Pumpen und eine Höhenmarke, die nur 13 Zentimeter groß ist. Für mehr eins ${TAP}.`, first: ["71", "84", "33", "25", "131"] },
  wall: { name: "Landwehr", more: "Nächstes Stück Landwehr", text: (n) => `Mit Wällen und Gräben schützte das Fürstbistum Münster seit dem 14. Jahrhundert seine Grenze im Osten. In Oelde sind ${n} Stücke davon geschützt, die meisten im Wald.`, first: ["B001", "B004a", "B002", "B009"] },
};
/** What lies on top where they lie over each other. */
const ORDER = ["klein", "grab", "haus", "wall", "boden"];

/** Reads denkmale.json for a map: what lies on it, with its outlines, its middle and its size in meters. */
export function monumentsOf({ all }, { center, box }) {
  const beyond = beyondOf({ center, box });
  return all.flatMap(({ rings, group = "haus", beside, ...m }) => {
    const drawn = rings.map((steps) => ringOf(steps, center)).filter((ring) => ring.every((at) => beyond(at) <= 0));
    return drawn.length ? [{ ...m, group, rings: drawn, ...(beside && { beside: ringOf(beside, center) }), ...spanOf(drawn.flat()) }] : [];
  }).sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group));
}

/** What lies on the map for these monuments: one area for each part, and with `of` the place of the monument among `all`. Where a model stands beside the state's outline, an area that nobody sees takes the taps, before those of what lies in the ground there. */
export function areasOf(shown, all) {
  const seen = shown.flatMap((m) => m.rings.map((ring) => ({ ring, ...LOOKS[m.group], of: all.indexOf(m) }))), only = shown.filter((m) => m.beside).map((m) => ({ ring: m.beside, color: LOOKS[m.group].color, much: 0, of: all.indexOf(m) })), below = ({ of }) => ["wall", "boden"].includes(all[of].group);
  return [...seen.filter((a) => !below(a)), ...only, ...seen.filter(below)];
}
/** What the search finds and "the next one" leads to: nothing where people live, and no graves. */
export const open = (m) => !m.home && m.group !== "grab";
/** Several pieces of the old border have the same name, and what is `known` is in the search already. */
export const found = (monuments) => [...new Map(monuments.filter((m) => open(m) && !m.known).sort((a, b) => a.across - b.across).map((m) => [m.name, m])).values()].map((m) => ({ name: m.name, kind: m.id.startsWith("B") ? "Bodendenkmal" : "Denkmal", inside: m.id, lat: m.at[0], lon: m.at[1] }));

const WALL = "Teil der alten Grenze des Fürstbistums Münster, seit dem 14. Jahrhundert mit Wällen und Gräben geschützt.";
const FOOT = { wall: "Nur ungefähr eingezeichnet. Graben und Suchen mit Metalldetektoren sind ohne Erlaubnis verboten.", grab: "Ein Ort der Ruhe und des Gedenkens." };
FOOT.boden = FOOT.wall;
/** The card of a monument. */
export const cardOf = (m) => ({
  name: m.name, note: m.text ?? WALL,
  rows: [
    ["Art", `${m.id.startsWith("B") ? "Bodendenkmal" : "Baudenkmal"} Nr. ${m.id.replace(/^B0*/, "")}`], ["Geschützt", `seit ${inWords(m.since)}`],
    ...(m.long ? [["Länge", `etwa ${number(m.long)} m`]] : []),
    ...(m.tall ? [["Heute", m.tall < 1 ? `nur noch etwa ${number(Math.round(m.tall * 10) * 10)} cm hoch` : `etwa ${number(m.tall, 1)} m über dem Graben`]] : []),
  ],
  foot: [FOOT[m.group], m.home && "Privates Grundstück, bitte nicht betreten.", "Es gilt die Denkmalliste der Stadt Oelde."].filter(Boolean).join(" "),
});
/** One line for lists: how long a piece of the border is, or where the story of a monument begins. */
export const lineOf = (m) => (m.long ? `etwa ${number(m.long)} m lang` : m.text.match(/^((?:St\. |.)*?(?:[a-zäöüß)“]|\d{4}))(?:[.:] |\.$|$)/)[1]);

/** How far below a monument a phone looks, as a share of the distance, so that it stands in the middle of what the sheet leaves free. */
const down = 0.26;
/** How to look at a model up close: at its front and a little from the side, from as far away as it needs to fit. `lift` counts from the ground right below it. */
export const closeOf = ({ faces, size: [wide, tall], up = 0 }, at, high) => ({ at, facing: (faces + 155) % 360, distance: Math.max(2.5, tall * 2.6, wide * (high ? 2.6 : 1.8)), rise: high ? 0.36 : 0.26, lift: up + tall / 2, down: 0.3 });
/** How to look at one from farther away. A wall is seen from its side, or along it on a phone held upright, where there is no room from side to side. */
export function poseOf({ group, rings: [ring], at, across }, high) {
  if (group === "wall") {
    const [a, b] = [ring[0], ring[ring.length / 2 - 1]], way = (Math.atan2((b[1] - a[1]) * Math.cos((a[0] * Math.PI) / 180), b[0] - a[0]) * 180) / Math.PI;
    return { at, facing: Math.round(way + (high ? 0 : 90) + 360) % 360, distance: Math.max(280, across * (high ? 1.8 : 1.5)), rise: high ? 0.65 : 0.55, lift: 5, down: 0.5 };
  }
  if (group === "boden") return { at, facing: 0, distance: Math.max(260, across * (high ? 3.2 : 1.9)), rise: 0.95, lift: 5, down: 0.36 };
  if (group === "haus" && across < 500) return { at, facing: 0, distance: Math.max(70, across * (high ? 2.7 : 2.2)), rise: 0.55, lift: 5, down };
  return { at, facing: 0, distance: Math.max(110, across * (high ? 3.4 : 2)), rise: across > 500 ? 1 : 0.8, lift: 5, down };
}
