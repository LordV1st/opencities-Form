// Who commutes between Oelde and the places around it, from pendler.json, and where each light starts and ends in the city. Works without the page, so it can be tested.
import { apart, toward } from "../live/erde.js";
import { dice, number, sideOf } from "./bau.js";
import { cornersOf } from "./gitter.js";

/** Those who come to work in Oelde and those who leave for work: the color of their lights, and where they go to work. People who can't tell red from green still see the difference. */
export const WAYS = {
  in: { color: "#ff9124", short: "nach Oelde" },
  out: { color: "#3fa0ff", short: "aus Oelde" },
};
/** The two times of the day, on a Tuesday in November, when it is dawn at one and dusk at the other. The atlas doesn't know when anybody sets out. `says` is what the page tells about each, and `do` what everybody does then. */
export const TIMES = [
  { name: "Morgens um 7", icon: "i-dawn", when: Date.UTC(2024, 10, 5, 6), do: { in: "kommen herein", out: "fahren hinaus" }, back: false, says: "Jedes Licht ist ein Mensch auf dem Weg zur Arbeit. Ein Drittel der Menschen aus Oelde fährt hinaus, und fast genauso viele kommen herein." },
  { name: "Abends um 5", icon: "i-moon", when: Date.UTC(2024, 10, 5, 16), do: { in: "fahren heim", out: "kommen zurück" }, back: true, says: "Jedes Licht ist ein Mensch auf dem Weg nach Hause. Wer morgens kam, fährt wieder hinaus, und wer hinausfuhr, kommt zurück." },
];
/** Lights spread so many meters around the middle of a place. */
const WIDE = 900;
/** A view to a place shows the way up to so many meters. */
const FAR = 16_000;

/** The ways that the atlas has a number for, of a place. */
const waysOf = (p) => Object.keys(WAYS).filter((way) => p[way]);
const sum = (list, value) => list.reduce((all, it) => all + value(it), 0);
/** How many people the atlas names a place for, in both ways together. The others go to places with fewer commuters, or come from there. */
export const shownOf = ({ places }) => sum(places, (p) => p.in + p.out);
/** `count` spots in these squares, more where a square counts more. It is by chance, but the same each time. */
export function spotsIn(squares, corner, count, seed) {
  const random = dice(seed), all = sum(squares, ([, , n]) => n), spots = [];
  // Every so many people or meters, one light. So each square gets its share, and not only by luck.
  let past = 0, next = (random() * all) / count;
  for (const [i, j, n] of squares) { past += n; while (next < past && spots.length < count) { spots.push(corner(i + random(), j + random())); next += all / count; } }
  // Mixed up, because the lights start in this order.
  for (let k = spots.length - 1; k > 0; k--) { const other = Math.floor(random() * (k + 1)); [spots[k], spots[other]] = [spots[other], spots[k]]; }
  return spots;
}
/** The streams for `city.streams`, the largest first: in the morning, those who come end at work, and those who leave start at home. */
export function streamsOf({ places, grid, homes, work }) {
  const corner = cornersOf(grid);
  return places.map(({ name, at, ...p }, i) => ({
    id: name, at, name, wide: WIDE,
    flows: waysOf(p).map((way, k) => ({ color: WAYS[way].color, into: way === "in", spots: spotsIn(way === "in" ? work : homes, corner, p[way], i * 2 + k) })),
  }));
}

/** What so many of 100 do, such as "kommen 14" or "kommt einer". */
const does = (part, all, one, more) => { const n = Math.round((part / all) * 100); return n > 1 ? `${more} ${n}` : `${one} ${n ? "einer" : "weniger als einer"}`; };
/** Both numbers of a place in one line for the list. */
export const lineOf = (p) => waysOf(p).map((way) => `${number(p[way])} ${WAYS[way].short}`).join(", ");
/** What the card of a place says. `center` is the middle of Oelde. */
export function wordsOf(file, p, center) {
  const unknown = p.in === null ? "von hier nach Oelde kommen" : p.out === null ? "aus Oelde hierher fahren" : null;
  return {
    name: p.name, note: `Rund ${p.km} km ${sideOf(toward(center, p.at))} von Oelde, Luftlinie. So viele pendeln zur Arbeit:`,
    bars: waysOf(p).map((way) => ({ name: WAYS[way].short, value: p[way], color: WAYS[way].color })),
    foot: [
      unknown && `Wie viele ${unknown}, nennt der Pendleratlas nicht. Es sind höchstens ${number(file.most[p.in === null ? "in" : "out"])}. `,
      p.in && `Von 100 Menschen, die nach Oelde pendeln, ${does(p.in, file.in, "kommt", "kommen")} aus ${p.name}. `, p.out && `Von 100, die Oelde zur Arbeit verlassen, ${does(p.out, file.out, "arbeitet", "arbeiten")} hier. `,
      `Zahlen von ${file.year} aus dem Pendleratlas. Wie oft jemand wirklich fährt, sagt er nicht.`,
    ].filter(Boolean).join(""),
  };
}
/** Looks from Oelde to a place, a little from the side, so that people see the arch between them. A place far away stands on the horizon. */
export function viewTo(center, at, upright) {
  const far = apart(center, at) * 1000, long = Math.min(FAR, far);
  return { at: center.map((from, k) => from + ((at[k] - from) * long * 0.45) / far), facing: (toward(center, at) + (upright ? 345 : 320)) % 360, distance: long * (upright ? 2 : 1.45), rise: 0.55, lift: 5 };
}
