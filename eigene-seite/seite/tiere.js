// What the page says about the animals of tiere.json, and how often tiermeldungen.json has them reported. It draws nothing, so the tests can read it.
import { inWords, link, make, number, together } from "./bau.js";
import { fieldsOf } from "./gitter.js";

/** What people can choose from, by the `kind` of an animal. */
export const KINDS = { alle: "Alle", "Säugetier": "Säugetiere", Vogel: "Vögel", Insekt: "Insekten" };
/** The colors of a square, from few to many: the least number for each, and what it is called. They only get darker, so the order shows without color vision too. */
export const STEPS = [[1, "#ffe9a8", "1"], [2, "#ffc04d", "2 bis 4"], [5, "#f07f1a", "5 bis 9"], [10, "#a83a08", "ab 10"]].map(([least, color, name]) => ({ least, color, name }));
const colorOf = (n) => STEPS.findLast(({ least }) => n >= least).color;

/** The squares of 1 by 1 km that lie on the map, each with how often every animal was reported in it. */
export const squaresOf = (file, map) => fieldsOf(file, map).map(({ values, ring }) => ({ ring, counts: Object.fromEntries(file.squares.map((id, i) => [id, values[i]])) }));
/** The areas for `city.areas`. For one animal, the color says how often it was reported, and for several, how many of them were. It gives way to whoever comes close, so that the animals on the map keep their own colors. */
export const areasOf = (squares, animals) => squares.flatMap((square) => {
  const counts = animals.map(({ id }) => square.counts[id] ?? 0), n = counts.length > 1 ? counts.filter(Boolean).length : counts[0];
  return n ? [{ ring: square.ring, color: colorOf(n), much: 0.5, line: colorOf(n), yields: true, square }] : [];
});

const times = (n) => (n === 1 ? "1 Meldung" : `${number(n)} Meldungen`);
/** Why the map keeps a place to itself. */
const HIDDEN = "Wo genau, sagt die Karte nicht. So sucht niemand die Nester oder alten Bäume auf und stört die Tiere.";
/** Nobody should take an animal on the map for one that somebody saw there. */
const MADE = "Wo auf der Karte Tiere leben und wie viele, ist ausgedacht.", MADE_HIDDEN = `${MADE} Wo es sie wirklich gibt, bleibt geheim, damit niemand sie stört.`;
/** What the card of an animal says, or of one that lives on the map (`here`). The first of its facts is always how large it is. */
export const cardOf = ({ name, latin, hidden, known, facts: [size], count, last }, here) => ({
  name, note: known.text,
  rows: [["In Oelde", `${times(count)}, zuletzt ${last}`], ...(hidden ? [["Fundort", "nur „im Stadtgebiet“"]] : []), size, ["Wissenschaftlich", latin]],
  foot: here ? (hidden ? MADE_HIDDEN : MADE) : hidden ? HIDDEN : undefined,
});
/** How to look at one that lives on the map: from the front and a little from the side, and close enough to see even an insect. `ground` is how far the ground there lies over the ground around it, in meters, and `upright` says that the map is higher than wide. */
export const closeOf = ({ at, high, size: [, long], faces }, ground, upright) => ({ at, facing: (faces + 145 + 360) % 360, distance: Math.max(0.6, long * (upright ? 4.2 : 3)), rise: 0.24, lift: ground + high, down: 0.3 });
/** What was reported in a square, most often first. `one` is the animal that people have chosen. */
export const inSquare = ({ counts }, animals, one) => {
  const all = animals.filter(({ id }) => counts[id]).map((animal) => ({ animal, n: counts[animal.id] })).sort((a, b) => b.n - a.n), others = all.filter(({ animal }) => animal !== one);
  return {
    name: one ? `${one.name}: ${times(counts[one.id])}` : all.length === 1 ? "Eine Tierart gemeldet" : `${all.length} Tierarten gemeldet`,
    note: "In diesem Feld von einem Kilometer Länge und Breite.",
    others: others.map(({ animal, n }) => ({ animal, color: colorOf(n), name: animal.name, line: times(n) })),
  };
};
/** Who collected the reports, in short, by the start of what the collection is called at GBIF, where that isn't short already. */
const FROM = { EOD: "eBird", Found: "Deutscher Jagdverband" };
export const collections = ({ from }) => together(from.map(({ title }) => Object.entries(FROM).find(([start]) => title.startsWith(start))?.[1] ?? title));
/** What stands below the pictures. */
export const noteOf = ({ read, ...file }) => `Gezählt sind freie Meldungen bei GBIF bis zum ${inWords(read)}, gesammelt von ${collections(file)}. Viele Meldungen heißen vor allem, dass dort viele Leute hinschauen. Ein leeres Feld heißt nicht, dass das Tier dort fehlt.`;

/** How the model of an animal was made and where the words about it come from, folded up so that the animal itself has the room. If its shape comes from a scan, or from a model that someone `made` by hand, whoever that was stands first, as the license asks. */
export const aboutModel = ({ note, scan, sources }) => {
  const box = make("details"), list = make("ul");
  for (const source of Object.values(sources)) { const line = make("li"); line.append(link(source.name, source.link)); list.append(line); }
  box.append(make("summary", "Modell und Quellen"), make("p", note));
  if (scan) { const by = make("p", scan.made ? "3D-Modell: " : "3D-Scan: "); by.append(link(scan.name, scan.link), `, ${scan.license}, bearbeitet.`); box.append(by); }
  box.append(make("p", "Quellen der Texte:"), list);
  return box;
};
