// The land as old maps and photos show it, one year at a time. The map knows the years, and this file what to say about them.
/** What each picture is. `day` is when the photos of the town center were taken, as the state's server tells. `gaps` says what is missing, and `credit` who has to be named on a photo of the map. */
const PICTURES = {
  1840: { name: "um 1840", text: "Preußische Uraufnahme, von Hand gezeichnet zwischen 1836 und 1850" },
  1900: { name: "um 1900", text: "Preußische Neuaufnahme, gezeichnet zwischen 1891 und 1912" },
  1962: { day: "Juni 1962", credit: "Luftbild von 1962: Hansa Luftbild AG (Urheber), Landesarchiv NRW (Eigentümer), Bestand RW 0230", gaps: "Vom Norden mit Lette und vom Osten gibt es aus diesem Jahr kein Bild." },
  1980: { day: "August 1980", gaps: "Den Nordosten zeigt ein Bild von 1978. Östlich von Stromberg fehlt ein Stück." },
  1986: { day: "Juni 1986", gaps: "Den Nordosten zeigt ein Bild von 1984." },
  1992: { day: "August 1992", gaps: "Den Nordosten zeigt ein Bild von 1990." },
  2000: { day: "Juni 2000" }, 2005: { day: "Mai 2005" }, 2008: { day: "Mai 2008" }, 2011: { day: "März 2011" }, 2014: { day: "Juli 2014" }, 2017: { day: "März 2017" }, 2020: { day: "Mai 2020" }, 2022: { day: "März 2022" }, 2024: { day: "Juni 2024" },
};
const TODAY = { id: null, name: "Heute", text: "Die Karte, wie sie immer ist" };
/** The ones named below the slider. More of them wouldn't fit on a phone. */
const MARKED = ["1840", "1962", "2000", null];
/** The steps of the slider for the years that the map has, from the oldest to today. */
export const stepsOf = (years) => [...years.map((id) => ({ id, name: PICTURES[id]?.name ?? id, text: PICTURES[id]?.text ?? `Luftbild${PICTURES[id]?.day ? ` vom ${PICTURES[id].day}` : ""}` })), TODAY];

/** People who pull the slider past ten years want only the last one, so the map waits this long, in milliseconds. */
const PAUSE = 160;
/** Longer than this, and the page says that it is loading. */
const SLOW = 700;
let steps = [TODAY], /** The step that people chose. The map may still be on its way there. */ at = 0, /** The year that the map shows, or null for today. */ shown = null, houses = false, waiting = false, failed = false, turn = 0, fresh = () => {};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** Brings the chosen year to the map. */
const show = async (city) => {
  const mine = ++turn, late = setTimeout(() => { if (mine === turn) { waiting = true; fresh(); } }, PAUSE + SLOW);
  waiting = failed = false;
  await pause(PAUSE);
  try { if (mine === turn) shown = (await city.past({ year: steps[at].id }))?.year ?? null; } catch (error) { if (mine === turn) { failed = true; console.error(error); } }
  clearTimeout(late);
  if (mine === turn && (waiting || failed)) { waiting = false; fresh(); }
};
const go = (city, to) => { at = to; void show(city); fresh(); };

export const zeit = {
  id: "zeit", name: "Zeitreise", short: "Früher", group: "stadt", icon: "i-past", color: "#6d4a2f",
  line: "Alte Karten und Luftbilder seit 1840", words: ["Früher", "Geschichte", "Historisch", "Alte Karten", "Alte Luftbilder", "Luftbild", "Vergangenheit", "Uraufnahme", "Damals"], layer: "past",
  async on(city) {
    const mine = ++turn, { years } = await city.past();
    if (mine !== turn) return;
    steps = stepsOf(years); houses = false;
    // It opens with the oldest map, and everything after that is a pull to the right.
    go(city, 0);
  },
  off(city) { turn++; void city.past({ year: null, houses: false }); },
  near: ({ within, distance }) => (distance > 400 && distance < 5000 ? within("Straße") / 40 : 0),
  /** The year on the button below the search. */
  now: () => steps[at].name,
  /** What a photo of the map has to say: the year on it, which isn't the chosen one while that loads, and who made its picture. */
  onPhoto: () => ({ theme: steps.find((s) => s.id === shown).name, credit: PICTURES[shown]?.credit }),
  /** From the side, a picture on the ground is hard to read, so the view rises over the same spot. North is up, as the letters on the old maps are. */
  over: ({ at: spot, distance, rise }) => (rise < 0.9 ? { at: spot, facing: 0, distance: Math.min(3200, Math.max(1300, distance)), rise: 1.05, lift: 5 } : null),
  panel(city, { refresh }) {
    fresh = refresh;
    const { id, text } = steps[at], gaps = PICTURES[id]?.gaps;
    return {
      slider: { label: "Jahr", steps, at, change: (to) => go(city, to), marks: steps.flatMap(({ id: year }, i) => (MARKED.includes(year) ? [{ at: i, name: year ?? TODAY.name }] : [])) },
      text: failed ? "Dieses Bild konnte nicht geladen werden. Bitte noch einmal versuchen." : waiting ? "Das Bild wird geladen …" : text,
      choices: id === null ? undefined : [{ name: "Häuser von heute", pressed: houses, press: () => { houses = !houses; void city.past({ houses }); refresh(); } }],
      note: gaps ?? "",
    };
  },
};
