// The charging stations: their button, panel, cards and hits in the search, and whether they are free right now.
// The live status runs only while someone looks at it, with the button on or a card open.
import { follow } from "../live.js";
import { clock, hintOf, makeOf, rowsOf, statesOf } from "../laden.js";

/** What the dots over the stations say, with the sign in each of them, so that nobody needs the colors. */
const DOTS = { free: "Etwas frei", busy: "Alles belegt", silent: "Defekt oder unbekannt" };
const CREDIT = ["Live-Status: ", ["MobiData BW", "https://mobidata-bw.de/dataset/e-ladesaulen"], " mit Daten von Eco-Movement und EnBW, ", ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/deed.de"]];

/**
 * `city` gives the map, `from` the spot that "the next one" counts from, and `alone` closes what else is open. The rest are the
 * helpers of the page.
 */
export function charging({ $, make, put, monthOf, city, from, alone, inform, quiet, hint, glide, mark }) {
  /** Whether the dots are on, and the station whose card is open. */
  let on = false, open = null, seen = [];
  const panel = $("plugs"), button = $("charge"), all = () => city()?.charging()?.all ?? [];
  const sign = (state) => { const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), use = document.createElementNS("http://www.w3.org/2000/svg", "use"); use.setAttribute("href", `#d-${state}`); svg.append(use); return svg; };
  const credit = () => CREDIT.map((c) => (Array.isArray(c) ? make("a", c[0], { href: c[1], target: "_blank", rel: "noopener" }) : c));

  const live = follow("laden", (now) => {
    city()?.charging({ states: !now.on || (now.loading && !now.fresh) ? null : now.fresh ? statesOf(heard()) : new Map() });
    if (!panel.hidden) fill();
    if (open && !$("info").hidden) detail();
  });
  /** The last report of each charging point by its number, or null while there is nothing current. */
  const heard = () => (live.state.on && live.state.fresh ? new Map(Object.entries(live.state.data)) : null);
  const tune = () => { if (on || open) live.start(); else live.stop(); };
  const status = () => (live.state.fresh ? `Stand ${clock(live.state.at)} Uhr` : live.state.loading ? "Live-Status wird abgefragt …" : "Zurzeit gibt es keine aktuellen Daten.");

  const fill = () => {
    const stations = all(), points = stations.reduce((sum, s) => sum + s.posts.reduce((n, p) => n + p.points.length, 0) + (s.loose?.length ?? 0), 0);
    put(panel.querySelector("p"), `${stations.length} Stationen mit ${points} Ladepunkten. ${status()}`);
    put(panel.querySelector("ul"), ...(live.state.fresh ? Object.entries(DOTS).map(([state, word]) => { const li = make("li"); li.append(sign(state), make("span", word), make("small", String(stations.filter((s) => s.state === state).length))); return li; }) : []));
    $("free").disabled = !stations.some((s) => s.state === "free");
  };
  const leave = () => { panel.hidden = true; button.setAttribute("aria-expanded", "false"); };
  const show = () => {
    alone(); quiet();
    on = true; city().charging({ on });
    tune(); fill();
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-pressed", true);
    hint();
  };
  const dim = () => { leave(); on = false; city()?.charging({ on }); tune(); button.setAttribute("aria-pressed", false); };

  /** The card of a station. It fills in what is free as soon as the answer is there. */
  const detail = () => {
    const { posts, loose = [], street, town, operator, since, always } = open, rows = rowsOf([...posts.flatMap((p) => p.points), ...loose], heard());
    inform({
      name: `Ladesäule ${open.name}`, what: [[street, town].filter(Boolean).join(", "), operator, always && "rund um die Uhr offen"].filter(Boolean).join(" · "),
      rows: rows.map(({ state, text, word, note }) => { const li = make("li"), what = make("span", text); if (note) what.append(make("small", note)); li.append(sign(state === "off" ? "silent" : state ?? "idle"), what, make("b", word)); return li; }),
      more: [[live.state.fresh ? "" : status(), hintOf(open), makeOf(open), since && `In Betrieb seit ${monthOf(since)}.`, posts.some((p) => p.guess) && "Der genaue Platz ist geschätzt."].filter(Boolean).join(" "), " ", ...credit()],
    });
  };
  /** Someone tapped a station, or let go of it. */
  const chosen = (station) => {
    if (!station) { if (open) { open = null; quiet(); tune(); } return; }
    open = station;
    tune(); detail();
  };
  /** Flies to a station, to the side with the plugs of its first post, or to where nothing stands in front of it. */
  const visit = (id) => {
    const { posts: [{ at, facing }], view = facing - 28 } = all().find((s) => s.id === id);
    if (!seen.includes(id)) seen.push(id);
    // On a phone the card covers the lower half, so the post stands above the middle.
    glide({ at, facing: (view + 180) % 360, distance: 9, rise: 0.22, lift: city().knoll(at) + (innerWidth < 640 ? -0.4 : 0.9) });
    mark(-1);
    city().charging({ choose: id });
  };
  const nearest = (stations) => { const [lat, lon] = from(), off = ({ posts: [{ at }] }) => Math.hypot(at[0] - lat, (at[1] - lon) * Math.cos((lat * Math.PI) / 180)); return [...stations].sort((a, b) => off(a) - off(b)); };
  const next = (wanted) => {
    const there = all().filter(wanted);
    if (there.every((s) => seen.includes(s.id))) seen = [];
    const [first] = nearest(there.filter((s) => !seen.includes(s.id)));
    if (first) visit(first.id);
  };
  button.onclick = () => { if (panel.hidden && $("info").hidden) return show(); if (on) { quiet(); city().select(null); dim(); } else show(); };
  panel.querySelector("#plugs > button").onclick = leave;
  panel.querySelector(".credit").append(...credit());
  $("plug").onclick = () => next(() => true);
  $("free").onclick = () => next((s) => s.state === "free");

  return {
    show, leave, dim, chosen, visit,
    /** What the search finds: all of them at once, and each by its name, the nearest first. */
    entries: () => (all().length ? [{ name: "Ladesäulen", kind: "Alle zeigen", charge: true }, ...nearest(all()).map(({ id, name }, order) => ({ name: `Ladesäule ${name}`, kind: "Ladesäule", charge: id, order }))] : []),
  };
}
