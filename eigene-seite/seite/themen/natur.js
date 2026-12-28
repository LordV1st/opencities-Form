import { number, TAP } from "../bau.js";

/** It opens on the day that differs most: in 2026 rape is in bloom and the woods are green, and in 1976 neither was so far. */
const OPENS = 115;
let loading = null, file = null, /** What `../natur.js` makes of the file. */ code = null, /** For each of the two years what happened in it and what the map draws, and the slider's days. */ years, steps, marks, /** Which of the two years. */ y = 1, day = OPENS, on = false;
const wanted = () => (loading ??= Promise.all([import("../../naturkalender.json", { with: { type: "json" } }), import("../natur.js")]).then(([{ default: read }, natur]) => {
  file = read; code = natur;
  years = file.years.map((_, i) => ({ signs: code.signsOf(file, i), drawn: code.drawnIn(file, i) }));
  steps = Array.from({ length: code.DAYS }, (_, i) => ({ name: code.wordsOf(i + 1) }));
  marks = [[0, "Januar"], [3, "April"], [6, "Juli"], [9, "Oktober"]].map(([month, name]) => ({ at: code.FIRST[month] - 1, name }));
}, (error) => { loading = null; throw error; }));
const show = (city) => city.calendar({ day, ...years[y].drawn });
/** A sign with its day in the other year, such as "8. April, 1976 am 4. Mai". */
const told = ({ day: at, other }) => `${code.wordsOf(at)}, ${file.years[1 - y]} ${other === null ? "nicht bekannt" : other === at ? "am selben Tag" : `am ${code.wordsOf(other)}`}`;

/** Trees and fields through the year, as observers within 60 km of Oelde wrote it down in 1976 and in 2026. */
export const natur = {
  id: "natur", name: "Naturkalender", short: "Natur", group: "energie", icon: "i-leaf", color: "#4a7a1e",
  line: "Wann es blüht und grünt, 1976 und 2026", words: ["Jahreszeiten", "Frühling", "Sommer", "Herbst", "Winter", "Blüte", "Rapsblüte", "Laub", "Herbstfarben", "Klimafolgen", "Phänologie", "1976"], layer: "fields", taps: "onField",
  async on(city) {
    on = true;
    await wanted();
    if (on) await show(city);
  },
  off(city) { on = false; void city.calendar(null); },
  // Over the same land the fields suggest themselves already.
  near: () => 0,
  // From here both the woods and the fields around a spot are in sight.
  over: ({ above }) => above(2200),
  /** The day on the button below the search. */
  now: () => (file ? `${code.wordsOf(day)} ${file.years[y]}` : null),
  /** What a photo says about itself. Only trees and fields follow the calendar, so nobody should take it for a photo from 1976. */
  onPhoto: () => (file ? { theme: `Bäume und Felder wie am ${natur.now()}`, credit: "Termine: Deutscher Wetterdienst, bearbeitet" } : {}),
  panel(city, { refresh }) {
    if (!file) return { text: "Der Kalender wird geladen …" };
    const go = (to) => { day = to; void show(city); refresh(); }, { before, next } = code.around(years[y].signs, day, 3), lead = code.leadOf(file, day), [then, now] = file.years, [, until] = file.spans[0], [old, late] = file.signs["hazel.bloom"].slice(2);
    const list = (signs, faint) => signs.map((s) => ({ color: s.color, faint, name: s.name, line: told(s), press: () => go(s.day) }));
    return {
      slider: { label: "Tag im Jahr", steps, at: day - 1, change: (i) => go(i + 1), marks, sides: file.years.map((year, i) => ({ name: String(year), pressed: i === y, press: () => { y = i; void show(city); refresh(); } })) },
      text: lead === null ? `Die Hasel blüht rund um Oelde heute im Mittel ${old - late} Tage früher als bis ${until}.` : Math.abs(lead) < 2 ? `Um diese Zeit war die Natur ${now} etwa so weit wie ${then}.` : `Um diese Zeit war die Natur ${now} etwa ${number(Math.abs(lead))} Tage ${lead > 0 ? "früher" : "später"} dran als ${then}.`,
      items: [...(before.length ? [{ head: "Zuletzt" }, ...list(before, false)] : []), ...(next.length ? [{ head: "Als Nächstes" }, ...list(next, true)] : [])],
      note: `Die Termine stammen aus dem Umkreis von ${file.reach} Kilometern um Oelde. Ein Feld ${TAP}, um zu sehen, welche für seine Pflanze gelten.`,
    };
  },
  // Someone may tap a field before the calendar is there.
  find: (f) => wanted().then(() => f, () => null),
  card(f) {
    const known = code.fieldOf(file, f.kind), size = ["Größe", `${number(f.area, 1)} Hektar`];
    if (!known) return { name: f.crop, rows: [size], foot: "Für diese Pflanze enthält der Kalender keine Termine. Die Karte zeigt sie so, wie es zur Jahreszeit üblich ist." };
    const said = (at, year) => `${year} ${at === null ? "nicht bekannt" : `am ${code.wordsOf(at)}`}`;
    return {
      name: f.crop, rows: [size, ...known.moments.map(([label, days]) => [label, days.map((at, i) => said(at, file.years[i])).join(", ")])],
      foot: `Die Termine gelten für ${known.name} im Umkreis von ${file.reach} Kilometern, nicht für dieses Feld. Was hier ${file.years[0]} wuchs, ist nicht bekannt.`,
    };
  },
};
