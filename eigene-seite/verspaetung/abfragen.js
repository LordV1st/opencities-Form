// Works out how late the trains and buses of Oelde are, out of the open data of gtfs.de, for a history of it. It reads both files as
// live/gtfs.js does for the map, and it knows nothing of the database, so it can run on any server and at Cloudflare too.
//
// The feed goes on naming the stops that a trip has passed, seen for six hours on 2 January 2027. So the last that it says
// about a stop comes from after the train was there, and a short gap in asking loses nothing.
import { dayOf, delaysOf, midnight } from "../live/gtfs.js";

const DELAYS = "https://realtime.gtfs.de/realtime-free.pb";
/** The trips of each day, which GitHub puts there every night. See tagesplan.mjs. */
const PLANS = "https://raw.githubusercontent.com/LordV1st/opencities-form/tagesplan/";
const MINUTE = 60_000, HOUR = 60 * MINUTE;
/** Which calls matter, before and after now by the timetable: as long as the feed still says something new about them. */
const PAST = 6 * HOUR, SOON = HOUR;
/** A feed older than this stands still, and its delays say nothing about now. */
const STALE = 15 * MINUTE;
/** Says that a program asks, and nothing about who runs it. */
const AGENT = "live-map-history/1.0";

/** What is known about a call: seconds late at its arrival and departure, and whether the feed named this very call. */
function lateOf(trip, seq) {
  const call = trip?.known.findLast((c) => c.seq <= seq);
  // Before the first call that the feed names nothing is known: it has forgotten these, and a later delay doesn't hold for them.
  if (!call) return { come: null, go: null, exact: null };
  if (call.seq === seq) return { come: call.come ?? null, go: call.go ?? null, exact: 1 };
  const late = call.go ?? call.come;
  return { come: late, go: late, exact: 0 };
}

/** The lines of the table `halt` for the trips of some days, as `[day, trips]`, and the numbers for `abruf`. `delays` is what delaysOf found and `stand` how new it is. */
export function linesOf(days, delays, stand, now) {
  const lines = [], due = new Set(), known = new Set();
  for (const [day, trips] of days) {
    const start = midnight(day), met = new Map(), at = (seconds) => (seconds === null ? null : start + seconds * 1000);
    for (const [id, line, to, calls] of trips) {
      const key = `${id}/${day}`, trip = delays.get(key);
      for (const [station, seq, come, go] of calls) {
        const plan = at(go ?? come), same = [line, to, station, plan].join("|"), nr = met.get(same) ?? 0;
        // Counted before anything is left out, so that a trip keeps its number.
        met.set(same, nr + 1);
        if (plan < now - PAST || plan > now + SOON) continue;
        due.add(key);
        if (trip) known.add(key);
        const late = lateOf(trip, seq), gone = Boolean(trip && (trip.gone || trip.calls.some((c) => c.seq === seq && c.skipped)));
        lines.push({ tag: day, linie: line, ziel: to, ort: station, plan, nr, plan_an: at(come), plan_ab: at(go),
          spaet_an: come === null ? null : late.come, spaet_ab: go === null ? null : late.go, genau: late.exact, entfaellt: gone ? 1 : 0, gemeldet: trip ? stand : null });
      }
    }
  }
  return { lines, fahrten: due.size, gemeldet: known.size };
}

/** Asks once. `plans` is a Map that keeps the timetables between two questions. */
export async function ask({ plans, now = Date.now(), fetch: get = fetch }) {
  const load = async (url, patience) => {
    const answer = await get(url, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(patience) });
    if (!answer.ok) { await answer.body?.cancel(); throw new Error(`${answer.status} from ${new URL(url).host}`); }
    return answer;
  };
  const planOf = async (day) => {
    const kept = plans.get(day);
    if (kept?.until > now) return kept.trips;
    try {
      const trips = await (await load(`${PLANS}${day}.json`, 15_000)).json();
      plans.set(day, { trips, until: now + HOUR });
      return trips;
    } catch (error) {
      if (kept) return kept.trips;
      // A new timetable begins with its own day, so yesterday is gone from then on. Only today has to be there.
      if (day !== dayOf(now)) return [];
      throw new Error(`No timetable for ${day}: ${error.message}`);
    }
  };
  const names = [...new Set([dayOf(now - 12 * HOUR), dayOf(now), dayOf(now + SOON)])];
  for (const day of plans.keys()) if (!names.includes(day)) plans.delete(day);
  const [answer, ...read] = await Promise.all([load(DELAYS, 30_000), ...names.map(planOf)]);
  const said = Date.parse(answer.headers.get("Last-Modified")), stand = Number.isFinite(said) ? Math.min(said, now) : now;
  if (now - stand > STALE) { await answer.body?.cancel(); throw new Error(`The feed stands still since ${new Date(stand).toISOString()}`); }
  const days = names.map((day, i) => [day, read[i]]), wanted = new Set(days.flatMap(([day, trips]) => trips.map(([id]) => `${id}/${day}`)));
  return { stand, ...linesOf(days, delaysOf(new Uint8Array(await answer.arrayBuffer()), wanted), stand, now) };
}
