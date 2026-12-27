// How many vehicles are on each stretch of road at a moment of the day, from public traffic counts. Nothing here draws.
// It loads only in places with a traffic.json. In all others, cars are spread evenly over the main streets.
import { secondsIn } from "./bus-times.ts";
import { on, type Route, type Spot } from "./routes.ts";

/** Vehicles in an hour, both ways together: on average from 6 to 18, from 18 to 22, and from 22 to 6. */
type Hours = [day: number, evening: number, night: number];
/** What was counted on a stretch of road, in vehicles a day on average over a year. */
export type Count = { /** Its number, such as L 793. */ road?: string; day: number; /** On working days, on Sundays and holidays, and how many of all are trucks and buses. */ week?: number; sunday?: number; heavy?: number; year?: number; /** Where it is published, if not where most of them are. */ url?: string; /** Nobody counted here. */ guess?: true; /** Cars and vans, trucks, and trucks with a trailer. Buses are left out, because they follow their own timetable. */ flow: [light: Hours, lorry: Hours, tractor: Hours] };
/** `streets` are lines in half meters east and north of the middle, after the number of the count, of the name and the speed limit in km/h, or 0. */
export type TrafficFile = { source: string; license: string; url: string; read: string; timeZone: string; counts: Count[]; names: string[]; streets: number[][] };

const { abs, floor, hypot, max, min, round, sqrt } = Math, CELL = 100, STEP = 20, SLOWS = 1.4, HOUR = 3600, DAY = 24 * HOUR;
/** The usual speed on a street with this limit, in meters a second. Out of town few people drive as fast as they may. */
export const usualSpeed = (kmh: number) => min(0.95 * kmh, 66.5 + (kmh - 70) * 0.65) / 3.6;
/** The fastest that trucks go. */
const TRUCKS = 22.5;
/** The usual speed of cars on a motorway without a limit. Those in the right lane are often behind a truck. */
const MOTORWAY = 28.5;

/** How much a moment belongs to the day, the evening and the night. One goes over into the next within an hour. */
export function partsAt(seconds: number): Hours {
  const h = (((seconds / HOUR) % 24) + 24) % 24, past = (at: number) => max(0, min(1, h - at + 0.5)), day = past(6) - past(18), evening = past(18) - past(22);
  return [day, evening, 1 - day - evening];
}

type Hit = { street: number; far: number };
/** Finds the street of the file at a spot, in meters. With a direction, only streets that run along it count. */
export function streetFinder({ streets }: TrafficFile) {
  const cells = new Map<string, number[]>(), pieces: number[][] = [];
  streets.forEach(([, , , ...line], street) => {
    for (let i = 2; i < line.length; i += 2) {
      const [ax, ay, bx, by] = [line[i - 2] / 2, line[i - 1] / 2, line[i] / 2, line[i + 1] / 2], n = pieces.push([street, ax, ay, bx, by]) - 1;
      for (let x = floor(min(ax, bx) / CELL); x <= floor(max(ax, bx) / CELL); x++) for (let y = floor(min(ay, by) / CELL); y <= floor(max(ay, by) / CELL); y++) { const k = `${x},${y}`, l = cells.get(k); if (l) l.push(n); else cells.set(k, [n]); }
    }
  });
  return (x: number, y: number, reach: number, dx = 0, dy = 0): Hit | null => {
    let best: Hit | null = null;
    for (let i = floor((x - reach) / CELL); i <= floor((x + reach) / CELL); i++) for (let j = floor((y - reach) / CELL); j <= floor((y + reach) / CELL); j++) for (const n of cells.get(`${i},${j}`) ?? []) {
      const [street, ax, ay, bx, by] = pieces[n], ux = bx - ax, uy = by - ay, long = hypot(ux, uy) || 1;
      if ((dx || dy) && abs(ux * dx + uy * dy) < 0.8 * long) continue;
      const t = max(0, min(1, ((x - ax) * ux + (y - ay) * uy) / (long * long))), far = hypot(x - ax - ux * t, y - ay - uy * t);
      if (far < (best?.far ?? reach)) best = { street, far };
    }
    return best;
  };
}

type Laid = { /** Every 20 m along the route: which count holds there. */ count: Uint16Array; /** The usual speed there, and the same with time to brake for the next stretch, going forward and going back. */ speed: Float32Array; fore: Float32Array; back: Float32Array; /** Vehicles on each meter where and when there are the most of them, one way, for each class. */ most: [number, number, number] };
/** Lays the counts on the routes that cars follow. */
export function flowsOf(file: TrafficFile, routes: Route[]) {
  const find = streetFinder(file), /* The last count is for streets that nobody counted. */ rest = file.counts.length - 1, spot: Spot = { x: 0, y: 0, h: 0, dx: 0, dy: 0 };
  /** Vehicles on a meter of road, one way, when so many pass in an hour both ways. */
  const thick = (hourly: number, speed: number, kind: number) => hourly / 2 / HOUR / (kind ? min(speed, TRUCKS) : speed);
  const laid = routes.map((r): Laid => {
    const n = max(2, floor(r.total / STEP) + 1), count = new Uint16Array(n), speed = new Float32Array(n), most: Laid["most"] = [0, 0, 0];
    let last: number[] | null = null;
    for (let i = 0; i < n; i++) {
      on(r, min(r.total, i * STEP), 0, spot);
      const hit = find(spot.x, spot.y, 14, spot.dx, spot.dy), street: number[] | null = hit ? file.streets[hit.street] : last, kmh = street?.[2] ?? 0;
      last = street;
      count[i] = street?.[0] ?? rest;
      // The map names no limit for most of a motorway, and for some ramps and short streets.
      speed[i] = kmh ? usualSpeed(kmh) : r.width > 15.8 ? MOTORWAY : usualSpeed(r.width >= 12 ? 70 : 50);
      file.counts[count[i]].flow.forEach((hours, kind) => { most[kind] = max(most[kind], ...hours.map((v) => thick(v, speed[i], kind))); });
    }
    const fore = speed.slice(), back = speed.slice();
    for (let i = n - 2; i >= 0; i--) fore[i] = min(fore[i], sqrt(fore[i + 1] ** 2 + 2 * SLOWS * STEP));
    for (let i = 1; i < n; i++) back[i] = min(back[i], sqrt(back[i - 1] ** 2 + 2 * SLOWS * STEP));
    return { count, speed, fore, back, most };
  });
  /** What passes in an hour right now, for each class of each count. */
  const now = new Float32Array(file.counts.length * 3);
  let clock = NaN, checked = 0, set = false, moved = false;
  const show = (t: number) => { clock = ((t % DAY) + DAY) % DAY; const parts = partsAt(clock); file.counts.forEach(({ flow }, i) => flow.forEach((hours, kind) => { now[i * 3 + kind] = hours.reduce((s, v, k) => s + v * parts[k], 0); })); };
  const place = (l: Laid, at: number) => max(0, min(l.count.length - 1, round(at / STEP)));
  return {
    laid, motorway: MOTORWAY,
    /** How many vehicles of a class belong on a stretch at a spot, as a share of the most that the route ever has. */
    share(route: number, at: number, kind: number) { const l = laid[route], i = place(l, at); return thick(now[l.count[i] * 3 + kind], l.speed[i], kind) / (l.most[kind] || 1); },
    /** The usual speed at a spot, for someone going forward (1) or back (-1). */
    speed(route: number, at: number, way: number) { const l = laid[route]; return (way > 0 ? l.fore : l.back)[place(l, at)]; },
    /** Lets the time go on by `dt` seconds, along with the clock on the wall there. True when it jumped, so that all vehicles have to be sorted anew. */
    step(dt: number) {
      const first = Number.isNaN(clock), before = clock;
      if (!set && (first || !dt || (checked += dt) > 5)) { checked = 0; show(secondsIn(file.timeZone)); } else if (!set) show(clock + dt);
      const jumped = moved || first || abs(clock - before) > 60;
      moved = false;
      return jumped;
    },
    /** Seconds after midnight that the traffic is shown for. With a number, it stays at that time from now on, for pictures and tests. */
    clock(to?: number) { if (to !== undefined) { set = moved = true; show(to); } return clock; },
  };
}
export type Flows = ReturnType<typeof flowsOf>;
