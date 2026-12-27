// What the Autobahn GmbH reports on the A2 right now. The messages come from live/a2.js, and `city.road` draws those that are on
// the map. The words work without the page, so they can be tested.
import { follow } from "../live.js";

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

/** The A2 from Beckum to Rheda on this map, a spot every few hundred meters, to know when it is in view. */
const ALONG = [[51.7846, 8.0528], [51.7909, 8.0716], [51.8008, 8.1066], [51.8092, 8.1378], [51.8152, 8.1566], [51.8222, 8.182], [51.829, 8.2206]].flatMap((a, i, all) => (all[i + 1] ? [0, 0.25, 0.5, 0.75].map((k) => ({ at: a.map((v, j) => v + (all[i + 1][j] - v) * k) })) : []));

let live = null, /** What is on the map, with its spot. */ here = [], /** What the map was told last. */ told = "[]", /** The message whose card is open. */ open = null;
const find = (id) => live.state.data?.find((m) => m.id === id);
const plain = ([name]) => WORDS.includes(name);
const itemOf = ({ kind, planned, title, text }, press) => ({ color: KINDS[kind][1], faint: planned, name: title, line: text, press });

export const a2 = {
  id: "a2", name: "Autobahn A2", short: "A2", group: "unterwegs", icon: "i-road", color: "#1d4fa0",
  line: "Baustellen und Staus jetzt", words: ["Autobahn", "Stau", "Staus", "Baustelle", "Baustellen", "Sperrung", "Verkehr", "Verkehrslage"], layer: "city",
  start(city, refresh) {
    live = follow("a2", async ({ on, fresh, data }) => {
      const now = on && fresh && data ? data.filter((m) => m.line) : [], key = JSON.stringify(now);
      refresh();
      if (key === told) return;
      told = key;
      const found = await city.road({ events: now.map(eventOf) });
      if (told === key) { here = found; refresh(); }
    });
  },
  on: () => live.start(),
  off: () => live.stop(),
  // What is reported stays on the road for whoever drives there.
  stays: true,
  near: ({ count, distance }) => (distance > 60 && distance < 5000 && count(ALONG, Math.max(350, distance * 0.35)) ? 0.55 : 0),
  panel(city, { visit }) {
    const { loading, fresh, data, at } = live.state;
    if (!fresh || !data) return { text: loading ? "Meldungen werden geladen …" : "Zurzeit gibt es keine aktuellen Daten.", buttons: loading ? [] : [{ name: "Noch einmal versuchen", press: () => live.again() }] };
    const onMap = data.filter((m) => here.some((h) => h.id === m.id)), rest = nearby(data.filter((m) => !onMap.includes(m)));
    return {
      text: `${onMap.length ? "" : "Auf der A2 bei Oelde ist gerade nichts gemeldet. "}Stand ${new Date(at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr.`,
      items: [
        ...onMap.map((m) => itemOf({ kind: m.kind, planned: m.planned, title: titleOf(m), text: whole([m.toward && `Richtung ${m.toward}`, m.kind === "works" && m.lanes?.some((o) => !o) && `${m.free} Fahrstreifen frei`, m.long && !m.aside && longOf(m.long), timeOf(m)]) }, () => visit(m.id))),
        ...(rest.length ? [{ head: "Weiter weg, nicht auf dieser Karte" }, ...rest.map((r) => itemOf(r))] : []),
      ],
    };
  },
  card(id) {
    const m = (open = find(id) ?? open), facts = factsOf(m);
    return { name: titleOf(m), rows: facts.filter((f) => !plain(f)), note: whole(facts.filter(plain).map(([, value]) => value)) };
  },
  visit(city, id) {
    const { x, z, facing, long } = here.find((h) => h.id === id), [lat, lon] = KARTE.center;
    return { pose: { at: [lat - z / 111320, lon + x / (111320 * Math.cos((lat * Math.PI) / 180))], facing, distance: Math.min(2600, Math.max(420, long * 0.9)), rise: 0.55, lift: 5 }, choose: () => void city.road({ choose: id }) };
  },
};
