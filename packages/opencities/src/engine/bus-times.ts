// Where every bus is at a moment of the day, worked out from the timetable. Nothing here draws.

export type BusLine = { /** What the bus shows in front, such as 473. */ ref: string; kind: "bus" | "small" | "van"; /** The company that drives it. */ by?: string };
/** `at`, `platform` and `lane` are decimeters east and north of the map's center. `turn` is the way buses drive past, in compass degrees. */
export type BusStop = { id: string; name: string; at: [number, number]; turn: number; shelter?: true; bench?: true; bin?: true; tactile?: true; guessed?: true; letter?: string; platform?: [number, number][]; lane?: [number, number][]; lines: number[] };
export const NO_PICKUP = -1;
/**
 * Which stop, how many meters along the way, and when the bus comes and leaves, in seconds after its start. `due` is
 * the printed departure in seconds relative to map entry. Negative offsets are valid except -1 (no boarding). A bus leaves a little later than that, so it can drive evenly.
 */
export type BusCall = [stop: number, along: number, come: number, go: number, due: number];
export type BusRoute = { line: number; to: string; path: number; long: number; /** Whether the trip really starts and ends here, or goes on past the edge of the map. */ ends: [number, number]; calls: BusCall[]; /** Seconds after midnight. */ starts: number[] };
/** Rolling timetables store Unix seconds in starts. Example timetables use local day seconds. */
export type BusFile = { rolling?: boolean; source: string[]; license: string; read: string; day: string; timeZone: string; lines: BusLine[]; stops: BusStop[]; shelters: [number, number][][]; /** The ground of the bus station. `signs` are the posts that say that only buses may drive in, with the way they drive. */ yard?: { lanes: [number, number][][]; fills: [number, number][][]; crossings: { line: [number, number][]; dashed?: true; red?: true }[]; signs: [number, number, number][]; /** Streets, squares and more around it. `wide` is in meters. */ beside: { kind: "street" | "path" | "square" | "parking" | "green"; line: [number, number][]; wide?: number; red?: true }[] }; paths: number[][]; routes: BusRoute[] };

export type Way = { /** East, in meters. */ x: Float32Array; /** North, in meters. */ y: Float32Array; at: Float32Array; long: number };
/** The way through some spots, each in meters east and north. */
export function wayThrough(spots: readonly (readonly [east: number, north: number])[]): Way {
  const n = spots.length, x = new Float32Array(n), y = new Float32Array(n), at = new Float32Array(n);
  spots.forEach(([e, s], i) => { x[i] = e; y[i] = s; if (i) at[i] = at[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]); });
  return { x, y, at, long: at[n - 1] };
}
/** The same from tenths of a meter, each counted from the spot before it. */
export function wayOf(path: number[]): Way {
  let e = 0, s = 0;
  return wayThrough(Array.from({ length: path.length / 2 }, (_, i) => [(e += path[i * 2]) / 10, (s += path[i * 2 + 1]) / 10] as const));
}
/** The first place in a sorted list that is above a value. */
const above = (list: ArrayLike<number>, v: number) => { let a = 0, b = list.length; while (a < b) { const m = (a + b) >> 1; if (list[m] <= v) a = m + 1; else b = m; } return a; };
/** The spot this far along a way. Before its start and past its end the way goes straight on, so a bus never folds up there. */
export function spotAt(way: Way, s: number): [x: number, y: number] {
  const n = way.x.length, i = Math.min(n - 1, Math.max(1, above(way.at, s))), long = way.at[i] - way.at[i - 1] || 1, t = (s - way.at[i - 1]) / long;
  return [way.x[i - 1] + (way.x[i] - way.x[i - 1]) * t, way.y[i - 1] + (way.y[i] - way.y[i - 1]) * t];
}

const FASTEST = 27, SPEED_UP = 1, SLOW_DOWN = 1.1, STEP = 4, SIDEWAYS = 1.5;
/** How fast a bus can take the way at each step, so people don't fall over in the bends. */
function limits(way: Way, spots: number[]) {
  const headed = (s: number) => { const [x, y] = spotAt(way, Math.max(0, s - 5)), [u, v] = spotAt(way, Math.min(way.long, s + 5)); return Math.atan2(u - x, v - y); };
  return spots.map((s) => { const a = headed(s - 5), b = headed(s + 5), turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) / 10; return Math.min(FASTEST, Math.max(2.4, Math.sqrt(SIDEWAYS / Math.max(turn, 1e-4)))); });
}
/** Seconds needed to pass each step, starting and ending slowly where the bus stands, and never faster than `most`. */
function paced(spots: number[], limit: number[], most: number, from: boolean, to: boolean) {
  const n = spots.length, v = limit.map((l) => Math.min(l, most));
  if (from) v[0] = 0;
  if (to) v[n - 1] = 0;
  for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * SPEED_UP * (spots[i] - spots[i - 1])));
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * SLOW_DOWN * (spots[i + 1] - spots[i])));
  const t = [0];
  for (let i = 1; i < n; i++) t.push(t[i - 1] + (2 * (spots[i] - spots[i - 1])) / Math.max(0.5, v[i] + v[i - 1]));
  return t;
}

const legOf = (from: number, to: number) => { const n = Math.max(1, Math.ceil((to - from) / STEP)); return Array.from({ length: n + 1 }, (_, k) => from + ((to - from) * k) / n); };
/** The seconds a bus needs at least from one spot on its way to another, never faster than `most` meters a second. */
export function needed(way: Way, from: number, to: number, fromStop: boolean, toStop: boolean, most = 21) {
  const spots = legOf(from, to);
  return paced(spots, limits(way, spots), most, fromStop, toStop)[spots.length - 1];
}

export type Ride = { /** Seconds after the start. */ t: Float32Array; /** Meters along the way. */ s: Float32Array };
/**
 * How one trip moves: it speeds up after each stop, slows down for bends and for the next stop, and drives between them
 * just fast enough to be on time.
 */
export function rideOf(route: Pick<BusRoute, "calls" | "long">, way: Way): Ride {
  const t: number[] = [], s: number[] = [], add = (at: number, spot: number) => { if (t.length && at <= t[t.length - 1]) at = t[t.length - 1] + 0.01; t.push(at); s.push(spot); };
  const legs: { at: number; come: number; go: number; stands: boolean }[] = route.calls.map(([, at, come, go]) => ({ at, come, go, stands: true }));
  if (!legs.length || (legs[0].at > 0.5 && legs[0].come > 0)) legs.unshift({ at: 0, come: 0, go: 0, stands: false });
  if (legs[legs.length - 1].at < way.long - 0.5) legs.push({ at: way.long, come: route.long, go: route.long, stands: false });
  legs.forEach((b, i) => {
    const a = legs[i - 1];
    if (a) {
      const spots = legOf(a.at, b.at), n = spots.length - 1, limit = limits(way, spots), need = Math.max(0.5, b.come - a.go);
      let low = 5, high = FASTEST, times = paced(spots, limit, high, a.stands, b.stands);
      if (times[n] < need - 1e-3) {
        for (let k = 0; k < 12; k++) { const mid = (low + high) / 2; if (paced(spots, limit, mid, a.stands, b.stands)[n] > need) low = mid; else high = mid; }
        times = paced(spots, limit, high, a.stands, b.stands);
      }
      // Too little time for these bends, so it takes them faster. With time left over, it waits at the stop.
      const squeeze = Math.min(1, need / times[n]);
      for (let k = 1; k <= n; k++) add(a.go + times[k] * squeeze, spots[k]);
    } else add(b.come, b.at);
    if (b.go > b.come) add(b.go, b.at);
  });
  return { t: Float32Array.from(t), s: Float32Array.from(s) };
}
/** How far along its way a trip is, this many seconds after its start. */
export function alongAt(ride: Ride, t: number) {
  const i = Math.min(ride.t.length - 1, Math.max(1, above(ride.t, t))), a = ride.t[i - 1], b = ride.t[i];
  return ride.t.length < 2 ? ride.s[0] : ride.s[i - 1] + (ride.s[i] - ride.s[i - 1]) * Math.min(1, Math.max(0, (t - a) / (b - a || 1)));
}

/** One clock for each time zone. Making a new one each time takes long, and while the city is held still, buses, trains and cars look at it for every picture. */
const CLOCKS = new Map<string, Intl.DateTimeFormat>();
/** Seconds after midnight in a time zone. */
export function secondsIn(timeZone: string, now = new Date()) {
  let clock = CLOCKS.get(timeZone);
  if (!clock) CLOCKS.set(timeZone, clock = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }));
  const [h, m, s] = clock.format(now).split(":").map(Number);
  return h * 3600 + m * 60 + s + now.getMilliseconds() / 1000;
}
const DAY = 86400;
/** Seconds from one moment to the next time that the clock shows another. A timetable can start over sooner than after a `day`. */
export const until = (at: number, now: number, day = DAY) => (((at - now) % day) + day) % day;
/** The first and last moment that a bus is on this map. */
export const serviceOf = (file: BusFile): [number, number] => file.routes.reduce(([a, b], r) => [Math.min(a, r.starts[0]), Math.max(b, r.starts[r.starts.length - 1] + r.long)], [Infinity, -Infinity]);
/** The moment of the timetable to show. When no bus runs, it is the one twelve hours away, where the hands of a clock look the same. */
export function shownAt(t: number, [first, last]: [number, number]) {
  const inside = (v: number) => v >= first && v <= last;
  for (const v of [t, t + DAY, t - DAY / 2, t + DAY / 2]) if (inside(v)) return v;
  return first + ((((t - first) % (last - first)) + (last - first)) % (last - first));
}

export type Trip = { route: number; start: number };
/** Every trip that is on the map at a moment. */
export function tripsAt(file: BusFile, t: number) {
  const out: Trip[] = [];
  file.routes.forEach((r, route) => { for (const start of r.starts) if (t >= start && t <= start + r.long) out.push({ route, start }); });
  return out;
}
export type Departure = { trip: string; line: number; to: string; at: number };
/** The next buses that people can get on at a stop. The day starts over at its end. */
export function departuresAt(file: BusFile, stop: number, t: number, most: number): Departure[] {
  const all: Departure[] = [];
  file.routes.forEach((r, route) => {
    for (const [at, , , go, due] of r.calls) {
      if (at !== stop || due === NO_PICKUP) continue;
      for (const start of r.starts) {
        const departure = start + (file.rolling ? go : due);
        if (!file.rolling || departure >= t) all.push({ trip: `${route}:${start}`, line: r.line, to: r.to, at: departure });
      }
    }
  });
  const seen = new Set<string>();
  return all.sort((a, b) => until(a.at, t) - until(b.at, t) || a.line - b.line).filter((d) => {
    const key = JSON.stringify([d.line, d.to, d.at]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, most);
}
/** The next bus of each line that people can get on at one of these stops, what leaves first at the top: its trip, where it goes, and the minute that the timetable prints. */
export const leavingAt = (file: BusFile, stops: ReadonlySet<number>, t: number) => [...stops].flatMap((stop) => departuresAt(file, stop, t, Infinity)).sort((a, b) => until(a.at, t) - until(b.at, t)).filter((d, i, l) => l.findIndex((o) => o.line === d.line) === i);
/** A time as the timetable prints it. */
export const clockOf = (t: number) => { const m = Math.floor(until(t, 0) / 60); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };

/** The name of a stop without its town and the ways to write a street, because maps and timetables write it differently. */
export const plainName = (name: string) => name.toLowerCase().replace(/^[^,]*, */, "").replace(/str(\.|aße)/g, "str").replace(/[^a-z0-9äöüß]/g, "");

/** Lettered platforms share one marker and one departure board per station. The next town can have a station of the same name, so they must also be within 300 meters of its first platform. */
export function platformGroups(stops: BusStop[]) {
  const stations: number[][] = [];
  return stops.map((s, i) => {
    if (!s.letter) return [i];
    let group = stations.find(([first]) => plainName(stops[first].name) === plainName(s.name) && Math.hypot(stops[first].at[0] - s.at[0], stops[first].at[1] - s.at[1]) <= 3000);
    if (!group) stations.push(group = []);
    group.push(i);
    return group;
  });
}
