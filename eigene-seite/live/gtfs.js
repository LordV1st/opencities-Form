// Trains and buses by their real timetable and with their delays, from the open data of gtfs.de. Two things come together here:
// the trips of the day, which `tagesplan.mjs` cuts out of the timetable for all of Germany every night, and the delays of all of
// Germany right now. That second file has some 15,000 trips in 3.4 MB, and Cloudflare gives 10 ms of computing time. So only its
// entries for the trips of Oelde are read, and the others skipped.
import { clock } from "./a2.js";
import { AROUND, between, couple, goesEast } from "./strecke.js";

const DELAYS = "https://realtime.gtfs.de/realtime-free.pb";
/** The newest trips, which GitHub puts there every night, and those that were published together with the page, for when GitHub has none. */
const PLANS = ["https://raw.githubusercontent.com/LordV1st/opencities-form/tagesplan/", "/tagesplan/"];
const MINUTE = 60_000, HOUR = 60 * MINUTE;
/** What may be on the map, and how far the page looks ahead for the next trains and buses from Oelde when there are only a few, as at night. */
const PAST = 100 * MINUTE, SOON = 100 * MINUTE, AHEAD = 12 * HOUR, NEXT = 10;

/** Midnight in Germany as a timetable counts: twelve hours before noon, also on the two days when the clocks change. */
export function midnight(day) {
  const noon = Date.UTC(day.slice(0, 4), day.slice(4, 6) - 1, day.slice(6), 12), ahead = Date.parse(`${clock(noon)}Z`) - noon;
  return noon - ahead - 12 * HOUR;
}
export const dayOf = (at) => clock(at).slice(0, 10).replaceAll("-", "");

/** Reads the form of the file (https://protobuf.dev/programming-guides/encoding/): numbers of seven bits for each byte, the lowest first. */
function reader(bytes, p, end) {
  // A delay below zero has ten bytes. The first five hold all of its 32 bits.
  const number = () => { let n = 0, by = 0, b; do { b = bytes[p++]; if (by < 32) n |= (b & 127) << by; by += 7; } while (b > 127); return n; };
  /** Hears about each field: its number, and its value or where it starts and ends. */
  return (hear) => {
    while (p < end) {
      const tag = number(), kind = tag & 7;
      if (kind === 0) hear(tag >> 3, number());
      else if (kind === 2) { const long = number(); hear(tag >> 3, p, p + long); p += long; }
      else p += kind === 1 ? 8 : 4;
    }
  };
}
const hash = (bytes, from, to) => { let h = 0; for (let i = from; i < to; i++) h = (Math.imul(h, 31) + bytes[i]) | 0; return h; };

/** The delays of the trips in `wanted`, a set of "id/day". Each is a list of calls with their place in the trip, or `gone` for a trip that is canceled. */
export function delaysOf(bytes, wanted) {
  const marks = new Set(), found = new Map(), letters = new TextEncoder(), text = (from, to) => String.fromCharCode(...bytes.subarray(from, to));
  // An entry starts with a name of its own, which is the id of the trip with two letters behind it.
  for (const key of wanted) { const name = letters.encode(`${key.slice(0, key.indexOf("/"))}tu`); marks.add(hash(name, 0, name.length)); }
  reader(bytes, 0, bytes.length)((field, p, end) => {
    if (field === 2 && bytes[p] === 0x0a && marks.has(hash(bytes, p + 2, p + 2 + bytes[p + 1]))) reader(bytes, p, end)((field, from, to) => {
      if (field !== 3) return;
      const trip = { id: "", day: "", gone: false, calls: [] };
      reader(bytes, from, to)((field, from, to) => {
        if (field === 1) reader(bytes, from, to)((field, a, b) => { if (field === 1) trip.id = text(a, b); else if (field === 3) trip.day = text(a, b); else if (field === 4) trip.gone = a === 3; });
        if (field !== 2) return;
        const call = { seq: 0, skipped: false };
        reader(bytes, from, to)((field, a, b) => {
          if (field === 1) call.seq = a; else if (field === 5) call.skipped = a === 1;
          else if (field === 2 || field === 3) reader(bytes, a, b)((what, value) => { if (what === 1) call[field === 2 ? "come" : "go"] = value; });
        });
        trip.calls.push(call);
      });
      if (wanted.has(`${trip.id}/${trip.day}`)) found.set(`${trip.id}/${trip.day}`, trip);
    });
  });
  for (const trip of found.values()) trip.known = trip.calls.filter((c) => c.come !== undefined || c.go !== undefined).sort((a, b) => a.seq - b.seq);
  return found;
}
/** How many seconds late a trip is at a call. Between two calls of the file, the one before holds, and before the first one that one. */
export function lateAt(trip, seq, arrival) {
  const known = trip?.known ?? [], call = known.findLast((c) => c.seq <= seq) ?? known[0];
  return !call ? null : call.seq === seq && arrival ? call.come ?? call.go : call.seq > seq ? call.come ?? call.go : call.go ?? call.come;
}

/** Whether a trip can matter now, before anything is known about its delay. No train or bus is later than some hours. */
const LATEST = 3 * HOUR;
const due = (calls, start, now) => calls.some(([station, , come, go]) => { const at = start + (go ?? come) * 1000; return at > now - PAST - LATEST && at < now + (station === "Oelde" ? AHEAD : SOON + HOUR); });
/** What the page shows, out of the trips as `[day, trip]` and their delays by "id/day". */
export function eventsOf(trips, delays, now) {
  const events = [], passing = [];
  for (const [day, [id, line, to, calls]] of trips) {
    const key = `${id}/${day}`, trip = delays?.get(key), start = midnight(day), east = goesEast(calls.map(([station]) => station));
    if (trip?.gone) continue;
    const all = calls.flatMap(([station, seq, come, go]) => (trip?.calls.some((c) => c.seq === seq && c.skipped) ? [] : [[true, come], [false, go]]).flatMap(([arrival, at]) => {
      if (at === null) return [];
      const late = lateAt(trip, seq, arrival), plan = start + at * 1000;
      return [{ id: key, line, to, station, arrival, plan, at: plan + (late ?? 0) * 1000, predicted: late !== null, east }];
    }));
    const through = !all.some((e) => e.station === "Oelde") && between(all);
    if (through) { if (Math.abs(through.at - now) < SOON) couple(passing, through); }
    else events.push(...all.filter((e) => !AROUND.includes(e.station) && e.at > now - PAST && e.at < now + (e.station === "Oelde" ? AHEAD : SOON)));
  }
  // The next ones of each kind are enough of what leaves later.
  const later = { true: new Set(), false: new Set() };
  return { passing, events: events.sort((a, b) => a.plan - b.plan).filter((e) => {
    if (e.at < now + SOON) return true;
    const next = later[/^R[EB]\d+$/.test(e.line)];
    return next.has(e.id) || (next.size < NEXT && Boolean(next.add(e.id)));
  }) };
}

/** The trips of a day stay in memory for an hour, as long as Cloudflare keeps this program running. In `notes` they would be read again for every visitor. */
const plans = new Map();
async function planOf(get, day, now) {
  const kept = plans.get(day);
  if (kept?.until > now) return kept.trips;
  const [fresh, published] = PLANS.map((where) => () => get(`${where}${day}.json`, { patience: 4000 }));
  // What was read an hour ago is newer than what was published together with the page, and only its ids fit the delays.
  const trips = await fresh().catch(() => kept?.trips ?? published().catch(() => null));
  // The last day of a timetable has no next one yet. Only a day that people ask for has to be there.
  if (!trips) { if (day !== dayOf(now)) return []; throw new Error(`No timetable for ${day}`); }
  for (const old of plans.keys()) if (old < dayOf(now - 48 * HOUR)) plans.delete(old);
  plans.set(day, { trips, until: now + HOUR });
  return trips;
}

/** The same in the form that the page gets. */
export const answerOf = (trips, delays, now) => ({ by: "gtfs.de", ...eventsOf(trips, delays, now), missing: delays ? [] : ["Echtzeit"] });

export const gtfs = {
  every: 60, keep: 240,
  about: "Fahrpläne und Verspätungen der Züge und Busse von <a href=\"https://gtfs.de/de/realtime/\" target=\"_blank\" rel=\"noopener\">gtfs.de</a>. Den Fahrplan des Tages holt der Server dafür von GitHub, wo er zugeschnitten auf Oelde liegt",
  credit: { name: "DELFI e. V., Echtzeitdaten über gtfs.de", url: "https://gtfs.de/de/realtime/", license: "CC-BY-SA-4.0", used: "Fahrplan des Tages und Verspätungen der Züge und Busse, daraus geschätzte Positionen und Durchfahrten" },
  async load(get, now) {
    // After midnight the trains of yesterday are still out, and late in the evening the board shows those of tomorrow.
    const names = [...new Set([dayOf(now - 4 * HOUR), dayOf(now), dayOf(now + AHEAD)])];
    const [late, ...read] = await Promise.all([get(DELAYS, { as: "arrayBuffer", patience: 10_000 }).catch((error) => { console.warn(error.message); return null; }), ...names.map((day) => planOf(get, day, now))]);
    const trips = names.flatMap((day, i) => { const start = midnight(day); return read[i].filter(([, , , calls]) => due(calls, start, now)).map((trip) => [day, trip]); });
    return answerOf(trips, late && delaysOf(new Uint8Array(late), new Set(trips.map(([day, [id]]) => `${id}/${day}`))), now);
  },
};
