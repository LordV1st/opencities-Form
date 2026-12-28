// How old the homes are, from the census of 2022. It counts them in squares of 100 by 100 meters and never says anything about a single house.

import { fieldsOf } from "./gitter.js";

/** The times on the map, the oldest first: what fits on a button, their short name, how a title and a sentence name them, and their color. The colors only get lighter, so the order shows without color vision too. */
export const TIMES = [
  ["vor 1919", "vor 1919", "vor 1919", "aus der Zeit vor 1919", "#2f0f4f"], ["bis 1949", "1919–49", "1919 bis 1949", "aus den Jahren 1919 bis 1949", "#5b1470"],
  ...[["50er", "#8c1f78"], ["60er", "#bb2f6b"], ["70er", "#dd4a57"], ["80er", "#f07043"], ["90er", "#f99a3e"]].map(([ten, color]) => [ten, `19${ten}`, `19${ten} Jahre`, `aus den 19${ten} Jahren`, color]),
  ["2000er", "2000er", "2000er Jahre", "aus den 2000er Jahren", "#fcc65a"], ["ab 2010", "ab 2010", "ab 2010", "aus der Zeit ab 2010", "#fbf3a0"],
].map(([label, short, name, from, color]) => ({ label, short, name, from, color }));
/** Where the census only says how many homes there are. */
export const UNKNOWN = "#b9b4ad";

/** Reads the squares of baualter.json that lie on the map. `times` counts the homes of each time, and `most` lists the times that most of them are from, which are several when they tie. `time` is the one that gives the square its color, or -1. */
export function squaresOf(file, map) {
  return fieldsOf(file, map).map(({ values: [homes, ...counts], ring }) => {
    // The two youngest times of the census make one, because both are short.
    const times = [...counts.slice(0, 8), counts[8] + counts[9]], top = Math.max(...times), most = top ? times.flatMap((n, k) => (n === top ? [k] : [])) : [], sum = times.reduce((a, b) => a + b, 0);
    // In a tie, the time closest to the middle of all homes there speaks for the square.
    let seen = 0;
    const middle = times.findIndex((n) => (seen += n) * 2 >= sum), time = most.length ? [...most].sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle) || a - b)[0] : -1;
    return { homes, times, most, time, ring };
  });
}

/** What the card of a square says first. */
export const titleOf = ({ most }) => (!most.length ? "Alter nicht veröffentlicht" : most.length > 2 ? "Aus vielen Zeiten" : `Meist ${most.map((k) => TIMES[k].name).join(" und ").replace(/ Jahre und (?=\d{4}er)/, " und ")}`);
