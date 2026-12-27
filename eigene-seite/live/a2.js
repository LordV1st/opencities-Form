/** Roadworks, closures and jams on the A2 around Oelde, from the open interface of Die Autobahn GmbH des Bundes. It lists the whole motorway, so everything far away is left out here.
 *
 * What it says is written for people, so the times, lengths and speeds are read out of its sentences. Whatever doesn't fit is left out, and never guessed. */
const FROM = "https://verkehr.autobahn.de/o/autobahn/A2/services/", MIDDLE = [51.8256, 8.1443];
/** Up to here something is near, and up to here it may be on the map, in kilometers. */
const NEAR = 40, MAP = 9;

const KM = 111.2, WIDE = KM * Math.cos((MIDDLE[0] * Math.PI) / 180), away = (lat, lon) => Math.hypot((lat - MIDDLE[0]) * KM, (lon - MIDDLE[1]) * WIDE);
const longOf = (line) => line.slice(1).reduce((sum, [lat, lon], i) => sum + Math.hypot(lat - line[i][0], (lon - line[i][1]) * Math.cos((lat * Math.PI) / 180)) * 111_200, 0);
/** "28.12.26" and "09:00" become "2026-12-28T09:00", which is easy to compare. The interface writes times as clocks in Germany show them. */
const when = (day, time) => { const [d, m, y] = day.split("."); return `20${y}-${m}-${d}T${time}`; };
/** The time in Germany. Summer time runs from the last Sunday in March to the last one in October, each at 1:00 UTC. `Intl` would know it too, but takes more computing time than Cloudflare gives for free. */
export function clock(now) {
  const t = new Date(now), last = (month) => { const d = new Date(Date.UTC(t.getUTCFullYear(), month + 1, 0, 1)); return d.setUTCDate(d.getUTCDate() - d.getUTCDay()); }, summer = t >= last(2) && t < last(9);
  return new Date(+t + (summer ? 2 : 1) * 3_600_000).toISOString().slice(0, 16);
}

/** Which lanes are open. The signs run from left to right as people drive: first the other direction, then our own lanes after the last divider, then the hard shoulder. */
export function lanesOf(symbols = []) {
  const last = symbols.lastIndexOf("SEPARATE");
  if (last < 0) return {};
  const [own, side = []] = symbols.slice(last + 1).join(" ").split("BORDER_RIGHT").map((s) => s.split(" ").filter(Boolean)), lanes = own.filter((s) => s === "ARROW_UP" || s === "CLOSED").map((s) => s === "ARROW_UP");
  if (!lanes.length) return {};
  const over = symbols.slice(0, last).filter((s) => s === "ARROW_UP").length, shoulder = side.includes("ARROW_UP");
  return { lanes, free: lanes.filter(Boolean).length + over + (shoulder ? 1 : 0), ...(over && { over }), ...(shoulder && { shoulder }), ...(side.includes("CLOSED") && { noShoulder: true }) };
}

/** One message in our own words, or null when it is far away or over. `here` is the time in Germany, as `clock` gives it. */
export function messageOf(raw, here) {
  const spots = raw.geometry?.type === "LineString" ? raw.geometry.coordinates : [], far = spots.reduce((least, [lon, lat]) => Math.min(least, away(lat, lon)), Infinity);
  // A spot without numbers gives no distance, so such a message is left out here too.
  if (!(far <= NEAR)) return null;
  const line = spots.map(([lon, lat]) => [+lat.toFixed(5), +lon.toFixed(5)]);
  const lines = (raw.description ?? []).map((l) => String(l).trim()).filter(Boolean), text = lines.join("\n"), find = (r) => text.match(r), number = (r) => { const m = find(r); return m ? Number(m[1].replace(",", ".")) : undefined; };
  const begin = find(/^Beginn: (\d\d\.\d\d\.\d\d) um (\d\d:\d\d)/m), end = find(/^Ende: (\d\d\.\d\d\.\d\d) um (\d\d:\d\d)/m);
  // Short works name each time at which they go on, as "28.12.26 von 09:00 bis 15:00 Uhr" or "05.01.27 22:00 bis zum 06.01.27 06:00 Uhr".
  const every = [...text.matchAll(/^(\d\d\.\d\d\.\d\d) (?:von )?(\d\d:\d\d)(?: Uhr)? bis (?:zum )?(?:(\d\d\.\d\d\.\d\d) )?(\d\d:\d\d) Uhr/gm)].map(([, day, from, other, to]) => [when(day, from), when(other ?? day, to)]), times = every.filter(([, to]) => to > here);
  const since = begin ? when(begin[1], begin[2]) : times[0]?.[0], until = end ? when(end[1], end[2]) : times.at(-1)?.[1];
  if ((until && until <= here) || (every.length && !times.length)) return null;
  const planned = times.length ? times[0][0] > here : since ? since > here : raw.future === true;
  const notes = lines.filter((l) => l.startsWith("- ")).map((l) => l.slice(2)), said = (r) => notes.some((n) => r.test(n)), type = raw.display_type ?? "", [, toward] = String(raw.subtitle ?? "").match(/-> (.+)$/) ?? [], aside = type === "CLOSURE_ENTRY_EXIT" || !toward;
  const delay = Number(raw.delayTimeValue) || number(/Reisezeitverlust: (\d+) Minute/), speed = Number(raw.averageSpeed) || number(/Durchschnittsgeschwindigkeit: (\d+) km\/h/);
  const kind = type.startsWith("CLOSURE") || raw.isBlocked === "true" || said(/^Vollsperrung/) ? "closed" : /ROADWORKS/.test(type) ? "works" : /QUEUING|SLOW|STATIONARY/.test(raw.abnormalTrafficType ?? "") || said(/Stau|Stockender Verkehr|Im Stillstand/) ? "jam" : "warning";
  const [, from, to] = String(raw.title ?? "").match(/\| (.+?) - (.+)$/) ?? [], ramp = aside ? String(raw.subtitle ?? "").match(/A[SKD] (.+?)(?: \(|$)/)?.[1] ?? String(raw.title ?? "").match(/A[SKD] (.+?)(?: FR |$)/)?.[1] : undefined;
  const km = number(/^Länge: ([\d.,]+) km/m), long = Math.round(km ? km * 1000 : longOf(line)), limit = number(/Max\. (\d+) km\/h/);
  // The last line of roadworks says what they are for, between a road and a file number.
  const why = kind !== "jam" && kind !== "warning" && !notes.length ? (lines.at(-1) ?? "").replace(/^A ?2\s*[-,:]?\s*/, "").replace(/\s*-\s*A[a-z]?[A-Z] ?\d+\s*$/, "").trim() : "";
  const { lanes, ...rest } = kind === "works" || type === "CLOSURE" ? lanesOf(raw.impact?.symbols ?? []) : {};
  const own = {
    id: String(raw.identifier ?? `${raw.title} ${raw.subtitle}`), kind, planned, aside, from, to, toward: toward?.trim(), ramp, km: Math.round(far), long: aside ? undefined : long, since, until: raw.abnormalTrafficType ? undefined : until, times: times.length > 1 ? times.slice(0, 3) : undefined,
    limit, delay, speed, lanes, ...rest, still: said(/Im Stillstand/) || undefined,
    notes: notes.filter((n) => !/^(Im Stillstand|Reisezeitverlust|Durchschnittsgeschwindigkeit|Stockender Verkehr)/.test(n)).slice(0, 4), why: why && !/^(Länge|\(Ende|Ende|Beginn)/.test(why) ? why : undefined,
    line: far <= MAP ? line : undefined,
  };
  if (!own.notes.length) delete own.notes;
  return Object.fromEntries(Object.entries(own).filter(([, v]) => v !== undefined && v !== false && v !== ""));
}

/** All messages near Oelde, what holds people up first and then by how far away it is. One that can't be read is left out, so that the others still show. */
export const messagesOf = (lists, now, here = clock(now)) => lists.flatMap(([name, list]) => { if (!Array.isArray(list?.[name])) throw new Error(`Autobahn: no ${name}`); return list[name]; }).flatMap((raw) => { try { return messageOf(raw, here) ?? []; } catch (error) { console.warn(`Autobahn: ${error.message}`); return []; } }).sort((a, b) => Number(Boolean(a.planned)) - Number(Boolean(b.planned)) || a.km - b.km);

export const a2 = {
  every: 300, keep: 900, optional: true,
  about: `Baustellen, Sperrungen und Staus auf der A2: <a href="https://www.autobahn.de/datenschutz" rel="noopener">Die Autobahn GmbH des Bundes</a>, Heidestraße 15, 10557 Berlin`,
  credit: { name: "Die Autobahn GmbH des Bundes, Daten der Autobahn App", url: "https://mobilithek.info/offers/573189053963235328", license: "GeoNutzV", used: "Baustellen, Sperrungen und Staus auf der A2, etwa alle 5 Minuten neu, auf die Umgebung von Oelde gekürzt und vereinfacht. Baken und Schilder sind typisch aufgestellt, nicht vermessen" },
  async load(get, now) {
    const names = ["roadworks", "warning", "closure"];
    return messagesOf((await Promise.all(names.map((name) => get(FROM + name)))).map((list, i) => [names[i], list]), now);
  },
};
