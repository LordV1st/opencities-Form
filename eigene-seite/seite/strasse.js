// Which street someone stands on, for whoever walks through the city. Works without the page, so it can be tested.
import { streetFinder } from "opencities/flows";

/** Says the name of the nearest street at a spot, in meters east and south of the middle, up to so many meters from the middle of the street, or "". `facts` is what `city.roadFacts()` gives: lines in half meters, bridges with a height too. */
export function streetsOf(facts, most = 35) {
  const of = (lines, about, step) => lines.flatMap(([, ...line], i) => { const name = about(i)?.name; return name ? [[name, line.filter((_, k) => k % step < 2)]] : []; });
  const all = [...of(facts.roads, facts.road, 2), ...of(facts.decks, facts.deck, 3)], find = streetFinder({ streets: all.map(([, line]) => [0, 0, 0, ...line]) });
  return ({ x, z }) => all[find(x, -z, most)?.street]?.[0] ?? "";
}
