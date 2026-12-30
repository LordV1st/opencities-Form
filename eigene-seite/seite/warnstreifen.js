// The strip below the map that shows the strongest official weather warning for Oelde, and the page of the sheet with all of them
// in full. Without a warning there is no strip. The page never says that there is none unless the last answer is recent.
import { $, icon, link, make } from "./bau.js";
import { buttons, details, items, put, rows, sheet } from "./blatt.js";
import { clock } from "./laden.js";
import { follow } from "./live.js";
import { gustsOf, inkOn, lasting, rowsOf, spanOf } from "./warnung.js";

/** A page can be built without the warnings. */
const box = $("warn"), ABOUT = $("about-warning"), HOME = "https://www.dwd.de/DE/wetter/warnungen_gemeinden/warnWetter_node.html?ort=Oelde";
/** How old an answer without a warning may be, in milliseconds, before the page no longer trusts it. */
const RECENT = 30 * 60_000;
let /** Hears when other gusts are expected. */ tell = () => {}, gusts = 0;

const live = follow("warnung", () => show());
/** What time it is by the clock of the page's own address, because that of a device can be wrong. */
const now = () => Date.now() + live.state.at - live.state.here;
const holding = () => (live.state.fresh ? lasting(live.state.data, now()) : []);
/** Whether an empty list means that there is no warning. */
const sure = () => live.state.fresh && now() - live.state.at < RECENT;
const asked = () => `Stand ${clock(live.state.at)} Uhr`;
/** Why the page can't say whether there is a warning. */
const unsure = () => (live.state.failed || live.state.data ? "Die Wetterwarnungen lassen sich gerade nicht abrufen. Ob eine gilt, zeigt die Seite des Wetterdienstes." : "Die Wetterwarnungen werden geladen.");

const said = (w) => {
  const head = make("h3", "", { className: "warns" }), mark = make("i");
  mark.style.backgroundColor = w.color;
  head.append(mark, w.head);
  return [head, ...[w.text, w.advice].filter(Boolean).map((text) => make("p", text, { className: "literal" })), rows(rowsOf(w, now()))];
};
const page = {
  id: "warnung", title: "Wetterwarnung",
  body() {
    const list = holding(), note = make("p", `${asked()}. Quelle: `, { className: "note" });
    note.append(link("Deutscher Wetterdienst", "https://www.dwd.de/"));
    return [...(list.length ? list.flatMap(said) : [make("p", sure() ? "Für Oelde gilt zurzeit keine amtliche Wetterwarnung." : unsure())]), ...(list.length || sure() ? [note] : []), buttons([{ name: "Alle Warnungen beim Wetterdienst", href: HOME }]), details(ABOUT)];
  },
};
/** Fills the strip and the pages anew. A strip that stays the same is left alone, or screen readers would say it again every minute. */
const show = () => {
  const list = holding(), [first, ...more] = list;
  if (!first) put(box);
  else {
    const button = make("button", "", { onclick: () => warning.open() }), mark = make("i"), words = make("span"), text = make("small", spanOf(first, now()));
    mark.append(icon("i-warn"));
    if (more.length) text.append(`, ${more.length === 1 ? "eine weitere Warnung" : `${more.length} weitere Warnungen`}`);
    text.append(make("em", `. ${first.text}`));
    words.append(make("b", first.head), text);
    button.append(mark, words, icon("i-next"));
    box.style.setProperty("--tone", first.color); box.style.setProperty("--on", inkOn(first.color));
    put(box, button);
  }
  sheet.fresh(page.id);
  const was = gusts;
  gusts = gustsOf(list, now());
  if (gusts !== was) tell();
};

export const warning = {
  there: Boolean(box),
  /** `onChange` hears when other gusts are expected. */
  start(onChange) {
    if (!box) return;
    tell = onChange;
    live.start();
    // One may end or begin while nobody asks.
    setInterval(show, 60_000);
  },
  /** The gusts that a warning expects right now, in kilometers an hour, or 0. */
  get gusts() { return gusts; },
  /** What the page about the weather says about the warnings. */
  lines() {
    if (!box) return [];
    const list = holding();
    if (list.length) return [items(list.map((w) => ({ color: w.color, name: w.head, line: spanOf(w, now()), press: warning.open })))];
    return [make("p", sure() ? `Keine amtliche Wetterwarnung für Oelde, ${asked()}.` : unsure(), { className: "note" })];
  },
  open() { if (sheet.page?.id !== page.id) sheet.push({ ...page }, true); },
};
