// The memorial stones of Oelde and Stromberg, and the words for them. It works without the page, so it can be tested.
import { inWords, number, spanOf, together } from "./bau.js";

const METERS = 111320, rad = (deg) => (deg * Math.PI) / 180;

/** A name as people write it, from the capitals on a stone, such as "Hans-Joachim Hoffmann". */
export const nameOf = ({ name }) => name.join(" ").toLowerCase().replace(/(^|[ -])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase());
/** Where a spot of a group is on the map. The file counts in millimeters to the right and toward the reader. */
const spotOf = ({ at: [lat, lon], facing }, [x, y]) => {
  const [cos, sin] = [Math.cos(rad(facing)), Math.sin(rad(facing))], east = (x * cos - y * sin) / 1000, south = (x * sin + y * cos) / 1000;
  return [lat - south / METERS, lon + east / (METERS * Math.cos(rad(lat)))];
};
/** Which line says when someone was born, below the name. */
const bornAt = ({ then }) => then.findIndex((line) => line.startsWith("JG."));
/** Reads stolpersteine.json: each place with its people, in the order of their stones. A stone gets an id such as "eickhoff/3", and says after which line it parts who someone was from what was done to them. */
export const placesOf = ({ places }) => places.map(({ id, street, town, groups: read }) => {
  let n = 0;
  const groups = read.map((group) => ({ ...group, stones: group.stones.map((stone) => ({ ...stone, id: `${id}/${n++}`, gap: bornAt(stone) + 1 })) }));
  const people = groups.flatMap((group) => group.stones.map((stone) => ({ id: stone.id, name: nameOf(stone), line: stone.then[bornAt(stone)].replace("JG.", "Jahrgang"), said: [...stone.name, ...stone.then], stone, group, spot: spotOf(group, stone.at) })));
  return { id, street: town === "Oelde" ? street : `${street}, ${town}`, town, groups, people, ...spanOf(people.map((p) => p.spot)) };
});
/** The families at a place, by the last word of each name, in the order of the stones. */
const familiesOf = ({ people }) => [...new Set(people.map((p) => p.name.split(" ").at(-1)))];
const stones = (n) => (n === 1 ? "1 Stein" : `${number(n)} Steine`);
export const lineOf = (place) => `${together(familiesOf(place))}, ${stones(place.people.length)}`;

/** The card of a place. */
export const cardOfPlace = (place, laid) => ({
  name: place.street,
  note: `${place.people.length === 1 ? "Ein Stolperstein erinnert an einen Menschen, der" : `${place.people.length} Stolpersteine erinnern an Menschen, die`} hier gewohnt ${place.people.length === 1 ? "hat" : "haben"}.`,
  foot: `Verlegt am ${inWords(laid)} von Gunter Demnig.`,
});
/** The card of a stone: `text` is what it says, line by line and word for word. */
export const cardOfStone = (person, place, begins) => ({
  name: person.name, text: [begins, ...person.said].join("\n"),
  rows: [["Ort", place.street]],
  foot: `So steht es auf dem Stein. „JG.“ heißt Jahrgang.${person.said.includes("???") ? " Die Fragezeichen heißen, dass nicht bekannt ist, was dann geschah." : ""}`,
});

/** How to look at a place or a stone: from where someone stands who reads it, bent over it. On a phone held upright less fits beside each other, and the sheet covers the lower part. */
export function poseOf({ person, place }, high) {
  if (person) return { at: person.spot, facing: person.group.facing, distance: high ? 0.62 : 0.5, rise: 1.25, down: 0.2 };
  return { at: place.at, facing: place.groups[0].facing, distance: Math.max(high ? 1.5 : 1.1, place.across * (high ? 2.8 : 1.6) + 0.6), rise: 1.1, down: 0.24 };
}
/** What the search finds: every place and everyone who has a stone. */
export const found = (places) => places.flatMap((place) => [
  { name: `Stolpersteine ${place.street}`, kind: "Stolpersteine", inside: place.id, lat: place.at[0], lon: place.at[1] },
  ...place.people.map((p) => ({ name: p.name, kind: `Stolperstein, ${place.street}`, inside: p.id, lat: p.spot[0], lon: p.spot[1] })),
]);
