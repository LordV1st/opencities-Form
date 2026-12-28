// The waste calendar of the town: its districts, bins and dates in words. Works without the page, so it can be tested.
// muell-lesen.mjs reads the calendar, and muell.mjs plans the tours.

/** The districts of the calendar, by the names it gives them. */
export const DISTRICTS = ["1", "1A", "2", "2A", "3", "4", "4A", "5", "6", "7", "8", "9"];
/** Where they are, in our own words, because the calendar only has numbers, and their colors on the map. Neighbors differ clearly, and none looks like a bin. */
export const PARTS = [["Mitte und Osten", "#d7263d"], ["Nordosten", "#ff9a3c"], ["Westen", "#8e3bd1"], ["Südwesten", "#ff6fb5"], ["Süden", "#00a7a0"], ["Norden", "#b8336a"], ["Nordwesten", "#c9a6ff"], ["Sünninghausen und Moorwiese", "#e8703a"], ["Lette und Norden", "#5b4be0"], ["Stromberg, Umland", "#0c7c74"], ["Stromberg, Osten", "#f0567c"], ["Stromberg, Westen", "#a65e2e"]].map(([where, color]) => ({ where, color }));
/** The four bins: their names, a short one for small buttons, and their colors on the map. */
export const BINS = {
  rest: { name: "Restmüll", short: "Rest", color: "#4a5058" },
  bio: { name: "Biomüll", short: "Bio", color: "#6b9a2a" },
  papier: { name: "Papier", short: "Papier", color: "#2c86c9" },
  gelb: { name: "Gelbe Tonne", short: "Gelb", color: "#f5c518" },
};

const spoken = (long) => { const words = new Intl.DateTimeFormat("de-DE", { weekday: long ? "long" : "short", day: "numeric", month: "long", ...(long && { year: "numeric" }), timeZone: "UTC" }); return (date) => words.format(new Date(`${date}T12:00:00Z`)); };
/** A date as people say it, such as "Sa., 2. Januar", and with everything, such as "Samstag, 2. Januar 2027". */
export const day = spoken(false), wholeDay = spoken(true);
/** The dates from `today` on when a kind of bin is emptied, in order, each with the districts that have their turn. With a district, only its own. */
export const datesOf = ({ days }, bin, today, district = null) => Object.entries(days).filter(([date, bins]) => date >= today && bins[bin] && (district === null || bins[bin].includes(district))).map(([date, bins]) => ({ date, districts: bins[bin] }));
/** The next two dates of a district for one kind of bin, in words. */
export const soon = (file, bin, today, district) => datesOf(file, bin, today, district).slice(0, 2).map(({ date }) => day(date)).join(" · ") || `${file.year} kein Termin mehr`;
/** The districts of a street whose houses belong to several, each with the house numbers that the calendar gives, or without for all others. */
export const rulesOf = ({ split }, street) => (split.find(([name]) => name === street)?.slice(1) ?? []).map(([district, numbers]) => ({ district, numbers: numbers.startsWith("ab ") && numbers.includes(",") ? `ab ${parseInt(numbers.slice(3), 10)}, nur ${parseInt(numbers.slice(3), 10) % 2 ? "ungerade" : "gerade"}` : numbers.replace(/-/g, "–").replace(/,(?=\S)/g, ", ") }));

/** Whether a house number is one of those that the calendar names, such as "1-20,23,25-47", "1-12,12a,14" or "ab 15,17,19,21", which goes on with every second number. */
export function covers(rule, number) {
  const n = parseInt(number, 10), exact = number.toLowerCase().replace(/\s/g, "");
  if (rule.startsWith("ab ")) { const list = rule.slice(3).split(",").map(Number); return n >= list[0] && (list.length < 2 || (n - list[0]) % 2 === 0); }
  return rule.toLowerCase().split(",").some((part) => { const [from, to] = part.split("-"); return to ? n >= parseInt(from, 10) && n <= parseInt(to, 10) : exact === part || (exact.startsWith(part) && !/^\d/.test(exact.slice(part.length)) && !rule.toLowerCase().includes(exact)); });
}
