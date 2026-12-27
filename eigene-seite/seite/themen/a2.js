/** What the page tells about the A2: its button, its panel with all messages, and the card of one of them. The messages come from
 * live/a2.js, and `city.road` draws those that are on the map. */

/** Each kind with its name and the color of its band on the map, for the list, which is also the legend. */
export const KINDS = { jam: ["Stau", "#db1a21"], closed: ["Gesperrt", "#730817"], works: ["Baustelle", "#fa8f0d"], warning: ["Verkehrsmeldung", "#fccc1a"] };
const number = (n, digits = 0) => n.toLocaleString("de-DE", { maximumFractionDigits: digits });
/** Times come as clocks in Germany show them, so they are never moved to another time zone. */
const day = (t) => new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${t}:00Z`)), clock = (t) => `${Number(t.slice(11, 13))}:${t.slice(14, 16)}`;
const longOf = (m) => (m >= 950 ? `${number(m / 1000, 1)} km` : `${number(Math.round(m / 50) * 50 || 50)} m`);
const whole = (list) => list.filter(Boolean).join(" · ");

/** What the map needs to know about one message. */
export function eventOf(m) {
  // Without a measured speed, it follows from how much longer people need. They would drive at about 120 km/h.
  const slow = m.speed ?? (m.delay && m.long ? Math.max(5, (m.long / (m.long / 33 + m.delay * 60)) * 3.6) : undefined);
  return { id: m.id, kind: m.kind, line: m.line, planned: Boolean(m.planned), aside: Boolean(m.aside), lanes: m.lanes, noShoulder: Boolean(m.noShoulder), limit: m.limit, speed: slow };
}
/** The title of a message. */
export function titleOf(m) {
  const place = m.ramp ? ` an der Anschlussstelle ${m.ramp}` : "";
  if (m.kind === "jam") return m.delay ? `Stau, ${number(m.delay)} ${m.delay === 1 ? "Minute" : "Minuten"} länger` : m.speed && m.speed > 40 ? "Zähfließender Verkehr" : "Stau";
  if (m.kind === "closed") return m.ramp ? `Auf- oder Abfahrt gesperrt: ${m.ramp}` : m.planned ? "Sperrung geplant" : "Fahrbahn gesperrt";
  if (m.kind === "works") return `Baustelle${m.planned ? " geplant" : ""}${place}`;
  return m.notes?.[0] ?? KINDS.warning[0];
}
/** Up to when it goes on, or when it starts. */
export function timeOf(m) {
  if (m.kind === "jam" || m.kind === "warning") return m.since ? `seit ${clock(m.since)} Uhr` : "";
  if (m.planned && m.times) return `zum ersten Mal am ${day(m.times[0][0])}, ${clock(m.times[0][0])} bis ${clock(m.times[0][1])} Uhr`;
  if (m.planned) return m.since ? (m.until?.slice(0, 10) === m.since.slice(0, 10) ? `am ${day(m.since)}, ${clock(m.since)} bis ${clock(m.until)} Uhr` : `ab ${day(m.since)}`) : "geplant";
  return m.until ? `bis ${day(m.until)}` : "";
}
/** What a message says, as pairs of a name and a value. */
export function factsOf(m) {
  const lanes = m.lanes?.length ?? 0;
  return [
    m.toward && ["Richtung", m.toward],
    m.long && !m.aside && ["Länge", longOf(m.long)],
    m.kind === "works" && lanes && ["Fahrstreifen", m.lanes.some((open) => !open) ? `${m.free} frei${m.over ? `, ${m.over === m.free ? "alle" : m.over} auf der Gegenfahrbahn` : m.shoulder ? ", einer davon auf dem Standstreifen" : ""}` : "alle frei"],
    m.limit && ["Tempo", `höchstens ${m.limit} km/h`],
    m.still ? ["Verkehr", "steht"] : m.speed && ["Im Schnitt", `${m.speed} km/h`],
    timeOf(m) && ["Zeit", timeOf(m)],
    m.why && ["Grund", m.why],
    m.notes?.length && ["Meldung", m.notes.join(", ")],
  ].filter(Boolean);
}
/** What says itself, without its name. */
const WORDS = ["Zeit", "Grund", "Meldung"];
/** Messages far away in one line each. Roadworks on both sides at the same spot become one. */
export function nearby(list) {
  const rows = [];
  for (const m of list) {
    const twin = rows.find((r) => m.kind === "works" && r.m.kind === "works" && m.from && r.m.from === m.to && r.m.to === m.from && r.m.until === m.until && r.m.why === m.why && r.m.planned === m.planned);
    if (twin) twin.both = true; else rows.push({ m, both: false });
  }
  return rows.map(({ m, both }) => ({ id: m.id, kind: m.kind, planned: Boolean(m.planned), title: titleOf(m), text: whole([!m.ramp && m.from && `${m.from} bis ${m.to}`, both ? "beide Richtungen" : m.toward && `Richtung ${m.toward}`, m.long && !m.aside && longOf(m.long), timeOf(m)]) }));
}

export function a2({ $, make, follow, map, inform, quiet, open, glide, spotOf }) {
  const button = $("a2"), panel = $("road"), close = panel.querySelector('[aria-label="Schließen"]'), list = panel.querySelector("ul"), line = panel.querySelector("p"), again = $("again");
  let here = [], shown = null;
  const row = ({ kind, planned, title, text }, onclick) => {
    const li = make("li"), body = onclick ? make("button", "", { onclick }) : make("div"), dot = make("i"), words = make("span", title);
    dot.style.background = KINDS[kind][1];
    if (planned) dot.className = "planned";
    words.append(make("small", text)); body.append(dot, words); li.append(body);
    return li;
  };
  const find = (id) => live.state.data?.find((m) => m.id === id);
  const visit = (id) => {
    const at = here.find((h) => h.id === id);
    if (!at) return;
    glide({ at: spotOf(at.x, at.z), facing: at.facing, distance: Math.min(2600, Math.max(420, at.long * 0.9)), rise: 0.55, lift: 5 });
    void map().road({ choose: id });
  };
  const draw = () => {
    const { loading, failed, fresh, data, at } = live.state, known = fresh && data;
    again.hidden = Boolean(known) || loading;
    if (!known) { line.textContent = loading ? "Meldungen werden geladen …" : failed || data ? "Gerade gibt es keine aktuellen Daten." : ""; list.replaceChildren(); return; }
    line.textContent = `Stand ${new Date(at).toLocaleTimeString("de-DE", { hour: "numeric", minute: "2-digit" })} Uhr, etwa alle 5 Minuten neu`;
    const onMap = data.filter((m) => here.some((h) => h.id === m.id)), rest = nearby(data.filter((m) => !onMap.includes(m)));
    list.replaceChildren(
      ...(onMap.length ? onMap.map((m) => row({ kind: m.kind, planned: m.planned, title: titleOf(m), text: whole([m.toward && `Richtung ${m.toward}`, m.kind === "works" && m.lanes?.some((o) => !o) && `${m.free} Fahrstreifen frei`, m.long && !m.aside && longOf(m.long), timeOf(m)]) }, () => visit(m.id))) : [make("li", "Auf der A2 bei Oelde ist gerade nichts gemeldet.", { className: "none" })]),
      ...(rest.length ? [make("li", "In der Nähe, nicht mehr auf der Karte", { className: "head" }), ...rest.map((r) => row(r))] : []),
    );
  };
  const changed = async () => {
    const { fresh, data, on } = live.state, now = on && fresh && data ? data.filter((m) => m.line) : [], key = JSON.stringify(now);
    if (key !== shown && map()) { shown = key; const found = await map().road({ events: now.map(eventOf) }); if (shown === key) here = found; }
    draw();
  };
  const live = follow("a2", () => void changed());
  const leave = () => { panel.hidden = true; button.setAttribute("aria-expanded", "false"); };
  const theme = {
    /** Turns it on and opens the panel. */
    show() { open(); panel.hidden = false; button.setAttribute("aria-expanded", "true"); button.setAttribute("aria-pressed", "true"); live.start(); draw(); },
    /** Closes the panel. What is on the map stays there. */
    leave,
    /** Takes everything off the map. */
    dim() { leave(); button.setAttribute("aria-pressed", "false"); live.stop(); },
    /** Someone chose a message on the map. */
    onRoad(id) { const m = id && find(id); if (!m) return quiet(); const facts = factsOf(m), plain = ([name]) => WORDS.includes(name); inform({ name: titleOf(m), what: whole(facts.filter(plain).map(([, value]) => value)), rows: facts.filter((f) => !plain(f)).map(([name, value]) => { const li = make("li"); li.append(make("span", name), make("b", value)); return li; }) }); },
    live,
  };
  button.onclick = () => { if (panel.hidden && $("info").hidden) return theme.show(); if (button.getAttribute("aria-pressed") === "true") { quiet(); map().select(null); theme.dim(); } else theme.show(); };
  close.onclick = leave;
  again.onclick = () => { again.hidden = true; line.textContent = "Meldungen werden geladen …"; live.again(); };
  return theme;
}
