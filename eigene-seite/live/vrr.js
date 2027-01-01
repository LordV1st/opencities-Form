import { clock } from "./a2.js";

// Fixed EFA boards. The server never forwards a visitor's search or position.
const boards = {
  Oelde: "05570:14717", Clarholz: "05754:6101", Hamm: "05915:7756", Bielefeld: "05711:5500", Gütersloh: "05754:5947",
  Kottenstedte: "05570:14724", Olympiahalle: "05570:14737", Unterstromberg: "05570:15112", Ehrenmal: "05570:14768",
  Ostenfelde: "05570:15033", Hüfferstraße: "05570:15111", Bücker: "05570:14848", Brocker: "05754:6106",
  Kohlstette: "05570:15057", Samtholz: "05754:6263", Teckentrup: "05570:14744", Josef: "05570:64897", Raiffeisenstraße: "05570:15092",
};
/** From which moments on to ask for a board. The VRR ends the board of a day that is over at midnight. So in the first hour of a day it takes two questions: one for what is still late from yesterday, and one for today. */
export function asksFrom(now) {
  const read = (at) => clock(at).replace(/[-:]/g, "").split("T"), first = read(now - 65 * 60000), [today] = read(now);
  return first[0] === today ? [first] : [[today, "0000"], first];
}
export function eventOf(x, station, arrival) {
  const t = x.transportation, p = t?.properties, key = arrival ? "arrivalTime" : "departureTime";
  const plan = Date.parse(x[key + "Planned"]), forecast = Date.parse(x[key + "Estimated"]);
  if (!t || !Number.isFinite(plan) || x.realtimeStatus?.some(s => /CANCEL|DELETED|NOT_SERVICED/.test(s))) return null;
  const type = p?.trainType, express = /^(ICE|IC)$/.test(type) && /^\d+$/.test(p.trainNumber);
  const line = express ? type + " " + p.trainNumber : t.disassembledName?.replaceAll(" ", "");
  if (!line || (!express && !/^(RE6|RB69|RB67|[BRT]?\d+)$/.test(line))) return null;
  return { station, arrival, line, plan, at: Number.isFinite(forecast) ? forecast : plan, predicted: Number.isFinite(forecast),
    from: t.origin?.name ?? "", to: t.destination?.name ?? "", id: [t.id, p?.tripCode].join("/") };
}

// Pair the same train on both sides. Use the closest available stop east of Oelde.
// Approximate distances along the Hamm–Bielefeld main line, in km. No GPS positions.
export function passages(events) {
  const result = [];
  for (const a of events.filter(e => e.station === "Hamm" && /^ICE? /.test(e.line))) {
    const east = !a.arrival;
    const matches = events.filter(b => b.line === a.line && b.arrival === east && ["Gütersloh", "Bielefeld"].includes(b.station)
      && (b.plan - a.plan) * (east ? 1 : -1) > 0 && Math.abs(b.plan - a.plan) <= 48 * 60000);
    const b = matches.find(e => e.station === "Gütersloh") ?? matches[0];
    if (!b || events.some(e => e.station === "Oelde" && e.line === a.line)) continue;
    // Line 1700 km 176.4 / 146.2 / 126.9 / 109.5 (Hamm–Minden).
    const fraction = 30.2 / (b.station === "Gütersloh" ? 49.5 : 66.9);
    const plan = Math.round(a.plan + fraction * (b.plan - a.plan));
    const da = a.at - a.plan, db = b.at - b.plan;
    const delay = a.predicted && b.predicted ? da + fraction * (db - da) : da || db;
    const at = plan + Math.round(delay);
    // Two portions of one ICE may share both timings.
    const coupled = result.find(r => r.east === east && r.plan === plan);
    if (coupled) coupled.line += " / " + a.line;
    else result.push({ line: a.line, east, plan, at, predicted: a.predicted || b.predicted });
  }
  return result;
}

export const fahrplan = {
  every: 90, keep: 240, local: true,
  about: "Fahrpläne und Zeitprognosen für Busse und Züge über den VRR OpenService. Der Server fragt feste Haltestellen ab, unabhängig vom Standort der Besucher",
  credit: { name: "VRR OpenService", url: "https://www.opendata-oepnv.de/ht/de/api", license: "VRR", used: "Fahrzeiten und Prognosen, daraus geschätzte Positionen und Durchfahrten" },
  async load(get, now, notes = {}, elapsed = () => performance.now()) {
    // Stay inside both the page timeout (15 s) and the worker lock (20 s).
    const deadline = elapsed() + 12000;
    const cache = notes.boards ??= {};
    const priority = ["Oelde", "Hamm", "Bielefeld", "Gütersloh"];
    const asks = asksFrom(now);
    for (const key of Object.keys(cache)) if (!asks.some(([date]) => key.endsWith(date))) delete cache[key];
    const jobs = asks.flatMap(from => [...priority, ...Object.keys(boards).filter(s => !priority.includes(s))].flatMap(station => [false, true].map(arrival => ({ station, arrival, from }))));
    const found = [], missing = [];
    let succeeded = 0, oldest = now;
    async function read() {
      while (jobs.length) {
        const { station, arrival, from: [date, time] } = jobs.shift();
        const key = station + (arrival ? "Arr" : "Dep") + date;
        if (cache[key]?.emptyUntil > now) continue;
        const params = new URLSearchParams({ outputFormat: "rapidJSON", version: "10.4.18.1", language: "de", type_dm: "stop",
          name_dm: "de:" + boards[station], useRealtime: "1", mode: "direct", limit: "40", itdDate: date, itdTime: time, itdDateTimeDepArr: arrival ? "arr" : "dep" });
        if (["Hamm", "Gütersloh", "Bielefeld"].includes(station)) {
          params.set("includedMeans", "checkbox");
          for (const n of [0, 14, 15, 16]) params.set("inclMOT_" + n, "1");
        }
        try {
          const patience = Math.min(6500, Math.floor(deadline - elapsed()));
          if (patience <= 0) throw Error("Zeitlimit");
          const board = await get("https://openservice.vrr.de/openservice/XML_DM_REQUEST?" + params, { patience });
          if (!board.stopEvents && board.systemMessages?.some(m => [-4050, -4040, -4030].includes(m.code))) {
            succeeded++;
            cache[key] = { emptyUntil: now + 5 * 60000 };
            continue;
          }
          if (!Array.isArray(board.stopEvents)) throw Error("Keine Tafel");
          const fresh = [];
          for (const x of board.stopEvents) {
            const e = eventOf(x, station, arrival);
            if (e && Math.abs(e.at - now) < 100 * 60000) fresh.push(e);
          }
          succeeded++;
          cache[key] = { at: now, fresh };
          found.push(...fresh);
        } catch {
          missing.push(station);
          if (now - cache[key]?.at < 150000 && cache[key].fresh.length) {
            oldest = Math.min(oldest, cache[key].at);
            found.push(...cache[key].fresh);
          }
        }
      }
    }
    await Promise.all(Array.from({ length: 6 }, read));
    if (missing.length && !succeeded) throw Error("VRR nicht erreichbar");
    // Around midnight, both questions can name the same bus.
    const events = [...new Map(found.map(e => [[e.station, e.arrival, e.line, e.id, e.plan].join("|"), e])).values()];
    return { oldest, events: events.filter(e => !["Hamm", "Bielefeld", "Gütersloh"].includes(e.station)), passing: passages(events), missing: [...new Set(missing)] };
  },
};
