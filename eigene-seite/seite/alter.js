// How old the homes are, from the census of 2022. It counts them in squares of 100 by 100 meters and never says anything about a single house.

/** Gives the latitude and longitude of a corner. `i` and `j` count the lines between the squares, 100 meters apart, to the east and to the north. */
export const cornersOf = ({ at, east, north, bend: [a, b, c] }) => (i, j) => [0, 1].map((k) => at[k] + i * east[k] + j * north[k] + i * i * a[k] + i * j * b[k] + j * j * c[k]);

/** The times on the map, the oldest first: what fits on a button, their short name, how a title and a sentence name them, and their color. The colors only get lighter, so the order shows without color vision too. */
export const TIMES = [
  ["vor 1919", "vor 1919", "vor 1919", "aus der Zeit vor 1919", "#2f0f4f"], ["bis 1949", "1919–49", "1919 bis 1949", "aus den Jahren 1919 bis 1949", "#5b1470"],
  ...[["50er", "#8c1f78"], ["60er", "#bb2f6b"], ["70er", "#dd4a57"], ["80er", "#f07043"], ["90er", "#f99a3e"]].map(([ten, color]) => [ten, `19${ten}`, `19${ten} Jahre`, `aus den 19${ten} Jahren`, color]),
  ["2000er", "2000er", "2000er Jahre", "aus den 2000er Jahren", "#fcc65a"], ["ab 2010", "ab 2010", "ab 2010", "aus der Zeit ab 2010", "#fbf3a0"],
].map(([label, short, name, from, color]) => ({ label, short, name, from, color }));
/** Where the census only says how many homes there are. */
export const UNKNOWN = "#b9b4ad";

/** Reads the squares of baualter.json that lie in `box`: meters west, south, east and north of the center. `times` counts the homes of each time, and `most` lists the times that most of them are from, which are several when they tie. `time` is the one that gives the square its color, or -1. */
export function squaresOf({ grid, cells }, { center, box }) {
  const corner = cornersOf(grid), wide = Math.cos((center[0] * Math.PI) / 180), on = ([i, j]) => { const [lat, lon] = corner(i + 0.5, j + 0.5); const x = (lon - center[1]) * wide * 111320, y = (lat - center[0]) * 111320; return x >= box[0] && y >= box[1] && x <= box[2] && y <= box[3]; };
  return cells.filter(on).map(([i, j, homes, ...counts]) => {
    // The two youngest times of the census make one, because both are short.
    const times = [...counts.slice(0, 8), counts[8] + counts[9]], top = Math.max(...times), most = top ? times.flatMap((n, k) => (n === top ? [k] : [])) : [], sum = times.reduce((a, b) => a + b, 0);
    // In a tie, the time closest to the middle of all homes there speaks for the square.
    let seen = 0;
    const middle = times.findIndex((n) => (seen += n) * 2 >= sum), time = most.length ? [...most].sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle) || a - b)[0] : -1;
    // A small gap keeps the squares apart, so nobody takes them for the plots of single houses.
    const [w, e, s, n] = [i + 0.01, i + 0.99, j + 0.01, j + 0.99];
    return { homes, times, most, time, ring: [corner(w, s), corner(e, s), corner(e, n), corner(w, n)] };
  });
}

/** What the card of a square says first. */
export const titleOf = ({ most }) => (!most.length ? "Alter nicht veröffentlicht" : most.length > 2 ? "Aus vielen Zeiten" : `Meist ${most.map((k) => TIMES[k].name).join(" und ").replace(/ Jahre und (?=\d{4}er)/, " und ")}`);
