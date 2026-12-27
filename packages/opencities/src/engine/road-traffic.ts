import type { Route } from "./routes.ts";
import type { Car } from "./traffic.ts";
import { laneAt, type RoadEvent, type Stretch } from "./road-events.ts";

/** What drivers know about a part of their route: how fast they go there, in m/s, and which lanes are closed, counted from the right one. */
export type Slow = { id: string; from: number; to: number; way: -1 | 1; speed: number; shut: Set<number>; /** Nobody drives there at all. */ empty: boolean; jam: boolean };
export type Slows = Map<number, Slow[]>;
const { abs, max, min, sign, sin, sqrt } = Math, SOFT = 1.6, BRAKE = 3.2, HALF = 2.25;
/** How far ahead people see that their lane ends. */
const SEEN = 600;

/** What the events mean for the cars of each route. */
export function slowsOf(parts: { event: RoadEvent; stretch: Stretch }[], routes: Route[]): Slows {
  const out: Slows = new Map();
  for (const { event, stretch: { route, from, to } } of parts) {
    const r = routes[route], lanes = event.lanes ?? [], n = lanes.length;
    if (!r.way || event.planned) continue;
    // An event counts its lanes from the left, and a route from the right.
    const shut = new Set(lanes.some(Boolean) ? r.lanes.flatMap((side, k) => (lanes.some((open, i) => !open && abs(laneAt(i, n) - side) < 0.1) ? [k] : [])) : []);
    // A map with fewer lanes than the road keeps one open.
    if (shut.size === r.lanes.length) shut.clear();
    const speed = min(event.limit ? event.limit / 3.6 : Infinity, event.speed ? max(1.4, event.speed / 3.6) : event.kind === "jam" ? 5 : Infinity);
    const own: Slow = { id: event.id, from, to, way: r.way, speed, shut, empty: event.kind === "closed", jam: event.kind === "jam" };
    if (own.empty || shut.size || speed < Infinity) out.set(route, [...(out.get(route) ?? []), own]);
  }
  return out;
}
/** How many meters it is to the start of a part, below zero for someone who is in it, and null for someone who has passed it. */
const until = (s: Slow, at: number) => { const d = s.way > 0 ? s.from - at : at - s.to; return d < s.from - s.to ? null : d; };

/** The speed that fits a spot. People slow down in good time, and in a jam they go and stop in waves that wander backward. */
export function speedAt(slows: Slow[], at: number, now: number) {
  let most = Infinity;
  for (const s of slows) {
    const d = until(s, at);
    if (d === null || d > 900) continue;
    const v = s.jam && d < 0 ? s.speed * max(0.12, 1 + 1.1 * sin((s.way * at) / 38 + now * 0.16)) : s.speed;
    most = min(most, d > 0 ? sqrt(v * v + 2 * SOFT * d) : v);
  }
  return most;
}
/** How much of a car shows, from 0 to 1. On a closed road there is none. */
export function shownAt(slows: Slow[], at: number) {
  let show = 1;
  for (const s of slows) if (s.empty) show = min(show, max(0, min(1, max(s.from - at, at - s.to) / 30)));
  return show;
}

/** Lets cars leave the lanes that are closed ahead, and go back to their own one afterward. `limits` gets the speed of those who have to wait for a gap, or who let someone in. It says whether any car changed its lane. */
export function changeLanes(cars: Car[], routes: Route[], slows: Slows, dt: number, size: number, limits: Map<Car, number>) {
  let moved = false;
  limits.clear();
  const byRoute = new Map<number, Car[]>(), strays: Car[] = [];
  for (const c of cars) {
    if (c.shift) { const by = dt * min(1.5, c.now * 0.35); c.shift = abs(c.shift) <= by ? 0 : c.shift - sign(c.shift) * by; }
    if (slows.has(c.route)) { const l = byRoute.get(c.route); if (l) l.push(c); else byRoute.set(c.route, [c]); }
    else if (c.home !== undefined) strays.push(c);
  }
  const go = (c: Car, to: number) => { const { lanes } = routes[c.route]; c.home ??= c.lane; c.shift = (c.shift ?? 0) + lanes[c.lane ?? 0] - lanes[to]; c.lane = to; if (c.home === to) c.home = undefined; moved = true; };
  const reach = (c: Car, end: "front" | "back") => (c[end] ?? HALF) * size;
  /** Who is beside a car in another lane, and whether there is room for it. */
  const look = (c: Car, lane: number, all: Car[]) => {
    const way = sign(c.speed);
    let room = true, behind: Car | null = null, gap = Infinity;
    for (const o of all) {
      if (o === c || o.lane !== lane || sign(o.speed) !== way) continue;
      const d = (o.at - c.at) * way;
      if (d >= 0 ? d < reach(c, "front") + reach(o, "back") + 2 + 0.35 * max(0, c.now - o.now) + 0.25 * c.now : -d < reach(c, "back") + reach(o, "front") + 2 + 0.35 * max(0, o.now - c.now) + 0.25 * o.now) room = false;
      if (d < 0 && -d < gap) { gap = -d; behind = o; }
    }
    return { room, behind, gap };
  };
  const slower = (c: Car, to: number) => limits.set(c, min(limits.get(c) ?? Infinity, to)), home = (c: Car, all: Car[]) => { if (c.home === undefined || c.lane === undefined || c.shift) return; const next = c.lane + sign(c.home - c.lane); if (look(c, next, all).room) go(c, next); };
  for (const c of strays) home(c, cars.filter((o) => o.route === c.route));
  for (const [route, all] of byRoute) {
    const works = slows.get(route)!.filter((s) => s.shut.size), first = new Map<string, Car>();
    for (const c of all) {
      if (c.lane === undefined) continue;
      const s = works.map((w) => ({ w, d: until(w, c.at) })).filter(({ d }) => d !== null && d < SEEN).sort((a, b) => a.d! - b.d!)[0];
      if (!s) { home(c, all); continue; }
      if (!s.w.shut.has(c.lane) || abs(c.shift ?? 0) > 1.5) continue;
      const open = routes[route].lanes.map((_, k) => k).filter((k) => !s.w.shut.has(k)).sort((a, b) => abs(a - c.lane!) - abs(b - c.lane!))[0];
      if (open === undefined) continue;
      const next = c.lane + sign(open - c.lane), { room } = look(c, next, all), d = s.d!;
      // Who stands behind the beacons already, because the news came just now, gets out at once.
      if (room || d < -20) { go(c, next); continue; }
      const ahead = d - reach(c, "front");
      if (ahead < 260) { slower(c, ahead < 0.5 ? 0 : sqrt(2 * BRAKE * 0.7 * ahead)); const key = `${s.w.id} ${c.lane}`, was = first.get(key); if (!was || (c.at - was.at) * s.w.way > 0) first.set(key, c); }
    }
    // One car after the other: whoever comes next in the open lane lets in the first one that waits.
    for (const c of first.values()) {
      const w = works.find((k) => k.shut.has(c.lane!))!, open = routes[route].lanes.map((_, k) => k).filter((k) => !w.shut.has(k)).sort((a, b) => abs(a - c.lane!) - abs(b - c.lane!))[0], next = c.lane! + sign(open - c.lane!), { behind, gap } = look(c, next, all);
      if (behind && gap < 60) { const free = gap - reach(c, "back") - reach(behind, "front") - 3; slower(behind, free < 0.3 ? 0 : sqrt(2 * BRAKE * free)); }
    }
  }
  return moved;
}

/** Lines up cars where a jam is already there when people arrive. Cars from the rest of the same route fill it. */
export function gather(cars: Car[], slows: Slows, only: (id: string) => boolean) {
  for (const [route, list] of slows) for (const s of list) {
    if (!s.jam || !only(s.id)) continue;
    const lanes = new Set(cars.filter((c) => c.route === route).map((c) => c.lane ?? 0)), long = s.to - s.from;
    for (const lane of lanes) {
      const own = cars.filter((c) => c.route === route && (c.lane ?? 0) === lane && !s.shut.has(lane)), room = own.map((c) => (c.front ?? HALF) + (c.back ?? HALF) + 3 + s.speed * 1.3), each = room.reduce((a, b) => a + b, 0) / (own.length || 1), away = (c: Car) => max(0, s.from - c.at, c.at - s.to), inside = own.filter((c) => !away(c)).length, most = min(Math.floor(long / each), Math.floor(own.length * 0.65));
      if (most <= inside) continue;
      own.sort((a, b) => away(a) - away(b)).slice(0, most).sort((a, b) => a.at - b.at).forEach((c, i) => { c.at = s.from + ((i + 0.5) * long) / most; c.now = min(c.now, s.speed); });
    }
  }
}
