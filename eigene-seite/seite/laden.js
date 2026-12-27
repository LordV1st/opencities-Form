// Says in words what `live/laden.js` heard about each charging point. Works without the page, so it can be tested.
// A report is only as good as it is new, so every one of them comes with its age, and an old one never makes a point green or red.

const DAY = 86_400_000;
/** Only what still counts, as the map wants it. `reports` is a map from a point's number to its last report. */
export const statesOf = (reports) => new Map([...reports].filter(([, r]) => !r.old).map(([id, r]) => [id, r.said]));

const WORDS = { free: "frei", busy: "belegt", off: "außer Betrieb" };
const zone = { timeZone: "Europe/Berlin" }, dayOf = (t) => new Intl.DateTimeFormat("sv-SE", zone).format(t);
export const clock = (t) => new Intl.DateTimeFormat("de-DE", { ...zone, hour: "2-digit", minute: "2-digit" }).format(t);
/** "von 16:24 Uhr", "von gestern, 17:29 Uhr" or "vom 23. Dezember". */
export function age(t, now = Date.now()) {
  if (dayOf(t) === dayOf(now)) return `von ${clock(t)} Uhr`;
  if (dayOf(t) === dayOf(now - DAY)) return `von gestern, ${clock(t)} Uhr`;
  return `vom ${new Intl.DateTimeFormat("de-DE", { ...zone, day: "numeric", month: "long", ...(dayOf(t).slice(0, 4) !== dayOf(now).slice(0, 4) && { year: "numeric" }) }).format(t)}`;
}

const power = (kw) => `${kw.toLocaleString("de-DE", { maximumFractionDigits: 1 })} kW`;
const plugsOf = (p) => `${p.plugs.join(" oder ")} mit ${power(p.kw)}`;
/** The points of a station in a few lines, those that are alike together. `state` is null without live data. */
export function rowsOf(points, reports, now = Date.now()) {
  const rows = new Map();
  for (const p of points) {
    const report = reports?.get(p.live), state = !reports ? null : report && !report.old ? report.said : "silent", what = plugsOf(p), why = report?.old ?? "", key = [what, state, why, why && report.said].join("|"), row = rows.get(key) ?? { what, state, why, said: report?.said, live: Boolean(p.live), many: 0, times: [] };
    row.many++;
    if (report) row.times.push(report.at);
    row.live ||= Boolean(p.live);
    rows.set(key, row);
  }
  const order = { free: 0, busy: 1, off: 2, silent: 3 };
  return [...rows.values()].sort((a, b) => (order[a.state] ?? 0) - (order[b.state] ?? 0)).map(({ what, state, why, said, live, many, times }) => {
    const first = Math.min(...times), last = Math.max(...times), alike = times.length < 2 || age(first, now) === age(last, now);
    const when = !times.length ? "" : alike ? `Meldung ${age(last, now)}` : dayOf(first) === dayOf(last) && dayOf(last) === dayOf(now) ? `Meldungen ${clock(first)} bis ${clock(last)} Uhr` : `Meldungen ${age(first, now)} und ${age(last, now)}`.replace(" und ", many > 2 ? " bis " : " und ");
    const note = state === null ? "" : why === "feed" ? `Der Betreiber liefert gerade nichts Neues. Zuletzt ${WORDS[said]}, ${when}` : why === "point" ? `Zuletzt ${WORDS[said]}, ${when}` : state === "silent" ? (live ? "Meldet ihren Zustand gerade nicht" : "Ohne Live-Daten") : when;
    return { state, text: `${many} × ${what}`, word: state === null ? "" : state === "silent" ? "unbekannt" : WORDS[state], note };
  });
}

/** What people need to know besides the plugs: their own cable, and less power when both sides are taken. */
export function hintOf({ posts, loose = [] }) {
  const points = [...posts.flatMap((p) => p.points), ...loose], out = [];
  if (points.length && points.every((p) => p.socket)) out.push("Eigenes Ladekabel nötig.");
  if (posts.length === 1 && !loose.length && posts[0].kw && points.length > 1 && points.reduce((sum, p) => sum + p.kw, 0) > posts[0].kw + 1) out.push(`Zusammen höchstens ${power(posts[0].kw)}.`);
  return out.join(" ");
}

/** Which make the posts are, and how sure that is: "Modell: ABL eMH3." or "Modell vermutlich: Compleo DUO." */
export function makeOf({ posts }) {
  const known = posts.map((p) => p.device).filter(Boolean), names = (likely) => [...new Set(known.filter((d) => Boolean(d.likely) === likely).map((d) => d.name))].join(" und ");
  return [names(false) && `Modell: ${names(false)}.`, names(true) && `Modell vermutlich: ${names(true)}.`, known.length < posts.length && "Modell unbekannt, das Aussehen ist typisch."].filter(Boolean).join(" ");
}
