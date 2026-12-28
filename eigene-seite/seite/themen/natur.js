import { number, TAP } from "../bau.js";
import { around, DAYS, drawnOn, FIRST, fieldOf, leadOf, signsOf, wordsOf } from "../natur.js";

/** It opens on the day that differs most: in 2026 rape is in bloom and the woods are green, and in 1976 neither was so far. */
const OPENS = 115;
const MARKS = [[0, "Januar"], [3, "April"], [6, "Juli"], [9, "Oktober"]].map(([month, name]) => ({ at: FIRST[month] - 1, name }));
let file = null, /** Which of the two years. */ y = 1, day = OPENS, on = false;
const wanted = async () => (file ??= (await import("../../naturkalender.json", { with: { type: "json" } }).catch(() => { throw new Error("Der Naturkalender konnte nicht geladen werden."); })).default);
const show = (city) => city.calendar(drawnOn(file, y, day));
/** A sign with its day in the other year, such as "6. April, 1976 am 20. Mai". */
const told = ({ day: at, other }) => `${wordsOf(at)}, ${file.years[1 - y]} ${other === null ? "nicht notiert" : other === at ? "am selben Tag" : `am ${wordsOf(other)}`}`;

/** Trees and fields through the year, as observers around Stromberg wrote it down in 1976 and in 2026. */
export const natur = {
  id: "natur", name: "Naturkalender", short: "Natur", group: "energie", icon: "i-leaf", color: "#4a7a1e",
  line: "Wann es blüht und grünt, 1976 und 2026", words: ["Jahreszeiten", "Frühling", "Sommer", "Herbst", "Winter", "Blüte", "Rapsblüte", "Laub", "Herbstfarben", "Klima", "Phänologie", "Stromberg", "1976"], layer: "fields", taps: "onField",
  async on(city) {
    on = true;
    await wanted();
    if (on) await show(city);
  },
  off(city) { on = false; void city.calendar(null); },
  near: ({ sample, distance }, city) => (distance > 120 ? sample(city.fields().at) : 0),
  // From here both the woods and the fields around a spot are in sight.
  over: ({ above }) => above(2200),
  /** The day on the button below the search. */
  now: () => (file ? `${wordsOf(day)} ${file.years[y]}` : null),
  panel(city, { refresh }) {
    if (!file) return { text: "Der Kalender wird geladen …" };
    const go = (to) => { day = to; void show(city); refresh(); }, { before, next } = around(signsOf(file, y), day, 3), lead = leadOf(file, day), [then, now] = file.years, [old, late] = file.signs["hazel.bloom"].slice(2);
    const list = (signs, faint) => signs.map((s) => ({ color: s.color, faint, name: s.name, line: told(s), press: () => go(s.day) }));
    return {
      slider: { label: "Tag im Jahr", steps: Array.from({ length: DAYS }, (_, i) => ({ name: `${wordsOf(i + 1)} ${file.years[y]}` })), at: day - 1, change: (i) => go(i + 1), marks: MARKS },
      choices: file.years.map((year, i) => ({ name: String(year), pressed: i === y, press: () => { y = i; void show(city); refresh(); } })),
      text: lead === null ? `Die Hasel blüht um Stromberg heute im Mittel ${old - late} Tage früher als bis 1990.` : Math.abs(lead) < 2 ? `Um diese Zeit war die Natur ${now} etwa so weit wie ${then}.` : `Um diese Zeit war die Natur ${now} etwa ${number(Math.abs(lead))} Tage ${lead > 0 ? "früher" : "später"} dran als ${then}.`,
      items: [...(before.length ? [{ head: "Zuletzt" }, ...list(before, false)] : []), ...(next.length ? [{ head: "Als Nächstes" }, ...list(next, true)] : [])],
      note: `Ein Feld ${TAP}, um seine Termine in beiden Jahren zu sehen.`,
    };
  },
  card(f) {
    const known = file && fieldOf(file, f.kind), size = ["Größe", `${number(f.area, 1)} Hektar`];
    if (!known) return { name: f.crop, rows: [size], foot: "Für diese Pflanze gibt es in Stromberg keine Beobachtungen. Die Karte zeigt sie so, wie es zur Jahreszeit üblich ist." };
    const said = (at, year) => `${year} ${at === null ? "nicht notiert" : `am ${wordsOf(at)}`}`;
    return {
      name: f.crop, rows: [size, ...known.moments.map(([label, days]) => [label, days.map((at, i) => said(at, file.years[i])).join(", ")])],
      foot: `Die Termine gelten für ${known.name} in der Gegend um Stromberg, nicht für dieses Feld. Was hier ${file.years[0]} wuchs, ist nicht bekannt.`,
    };
  },
};
