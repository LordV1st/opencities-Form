import type { Vector2 } from "three";

export type Road = [width: number, ...line: number[]];
/** A place a car stops when the light is red: how far along its route, for cars going forward (1) or back (-1). */
export type Stop = { at: number; way: 1 | -1; first: boolean };
export type Rules = { stops: Stop[][]; /** Seconds into the round of the lights. */ round: { value: number }; /** Who is in the street right now. */ who?: Body[] };
export type Car = { points: Vector2[]; /** Set on a bridge, whose road leaves the ground. */ heights?: number[]; total: number; at: number; /** The usual speed. Below zero goes back along the line. */ speed: number; /** The speed right now, never below zero. */ now: number; route: number; /** Free meters in front of it, up to someone in its lane. */ clear?: number; /** Which lane it stays in, counted from the outside. */ lane?: number; /** How far it reaches in front of its middle and behind it. */ front?: number; back?: number; /** Whether it is slowing down, from 0 to 1. */ brakes?: number; /** Its usual lane, while that one is closed, and how many meters it still is to the right of the lane it moves into. */ home?: number; shift?: number; /** Whether it is on the street right now, where the traffic follows public counts, and how much of it has faded in. */ seen?: boolean; show?: number };
/** Someone cars brake for: the middle of a round body, in the scene's meters. */
export type Body = { x: number; y: number; z: number; r: number };

/** Seconds of green, then yellow until the second number, and all of it. The other street has the second half. */
export const GREEN = 11, YELLOW = 14, ROUND = 28;
/** Whether a street has green, yellow or red. */
export const lightAt = (round: number, first: boolean) => { const t = (round + (first ? 0 : ROUND / 2)) % ROUND; return t < GREEN ? "green" : t < YELLOW ? "yellow" : "red"; };

/** The countries that drive on the left, by the code a place's id starts with. */
const LEFT = new Set("ag ai au bb bd bm bn bs bt bw cc ck cx cy dm fj fk gb gd gg gy hk id ie im in jm je jp ke ki kn ky lc lk ls mo ms mt mu mv mw my mz na nf np nr nu nz pg pk pn sb sc sg sh sr sz tc th tk tl to tt tv tz ug vc vg vi ws za zm zw".split(" "));
export const drivesLeft = (id: string) => LEFT.has(id.split("/")[0]);

/** Joins pieces of the same street end to end, so cars can follow it. The map often splits a street at every crossing. One-way streets keep their direction, so they only join one that goes on the same way. After that they also follow the traffic around corners, such as those of a square. */
export const joined = (roads: Road[], oneWay = false): Road[] => (oneWay ? join(join(roads, 0.8, true), -0.2, true) : join(roads, 0.8, false));
/** `least` is how straight on the next piece has to go: 1 is dead ahead, and 0 a right angle. */
function join(roads: Road[], least: number, oneWay: boolean): Road[] {
  const ends = new Map<string, number[]>(), used = new Set<number>(), out: Road[] = [];
  roads.forEach(([, ...l], i) => { for (const k of [`${l[0]},${l[1]}`, `${l[l.length - 2]},${l[l.length - 1]}`]) { const e = ends.get(k); if (e) e.push(i); else ends.set(k, [i]); } });
  const back = (l: number[]) => { const r: number[] = []; for (let i = l.length - 2; i >= 0; i -= 2) r.push(l[i], l[i + 1]); return r; };
  /** Adds the straightest next piece to the end, as long as there is one. `against` says that the line runs against the traffic. */
  const grow = (line: number[], width: number, against = false) => {
    for (;;) {
      const n = line.length, x = line[n - 2], y = line[n - 1], dx = x - line[n - 4], dy = y - line[n - 3];
      let best: number[] | null = null, which = -1, straight = least;
      for (const i of ends.get(`${x},${y}`) ?? []) {
        if (used.has(i) || roads[i][0] !== width) continue;
        const l = roads[i].slice(1), on = (oneWay ? !against : l[0] === x && l[1] === y) ? l : back(l);
        if (on[0] !== x || on[1] !== y) continue;
        const ex = on[2] - x, ey = on[3] - y, k = (dx * ex + dy * ey) / (Math.hypot(dx, dy) * Math.hypot(ex, ey) || 1);
        if (k > straight) { straight = k; best = on; which = i; }
      }
      if (!best) return line;
      used.add(which);
      for (let i = 2; i < best.length; i++) line.push(best[i]);
    }
  };
  roads.forEach(([width, ...line], i) => { if (used.has(i)) return; used.add(i); const whole = grow(back(grow(line, width)), width, true); out.push([width, ...(oneWay ? back(whole) : whole)]); });
  return out;
}

/** Where cars wait on one route, from its crossings. Crossings close together count as one, so nobody waits in the middle. */
export function stopsOf(crossings: { at: number; half: number; first: boolean }[], total: number): Stop[] {
  const groups: { from: number; to: number; first: boolean; last: boolean }[] = [];
  for (const c of [...crossings].sort((a, b) => a.at - b.at)) {
    const g = groups[groups.length - 1];
    if (g && c.at - c.half - g.to < 14) { g.to = Math.max(g.to, c.at + c.half); g.last = c.first; } else groups.push({ from: c.at - c.half, to: c.at + c.half, first: c.first, last: c.first });
  }
  // The front of a car stays behind the stop line, which is 5 meters before the crossing.
  return groups.flatMap((g): Stop[] => [{ at: g.from - 8, way: 1, first: g.first }, { at: g.to + 8, way: -1, first: g.last }]).filter((s) => s.at > 0 && s.at < total);
}

/** How far a car can go before it reaches someone in its lane. The car is at x, y, z and goes toward sin, cos. */
export function clearAhead(who: Body[], x: number, y: number, z: number, sin: number, cos: number, front = 2.2) {
  let free = Infinity;
  for (const b of who) {
    const dx = b.x - x, dz = b.z - z, along = dx * sin + dz * cos, side = Math.abs(dx * cos - dz * sin);
    // Someone right beside the car, or far above it, isn't in its way.
    if (along > 0.5 && along < 45 && side < 1.2 + b.r && Math.abs(b.y - y) < 2.5) free = Math.min(free, Math.max(0, along - front - b.r - 1.2));
  }
  return free;
}

/** Each build of the same city puts cars on the same routes in the same order.
 * Check the roads before moving any car, in case the two views loaded different surveys.
 * The last ones, as many as `spare` says, stand wherever a jam needed them, so they take over its road too. */
export function copyTraffic(cars: Car[], previous: Car[], spare = 0) {
  if (cars.length !== previous.length) return false;
  const own = cars.length - spare;
  for (const [i, car] of cars.slice(0, own).entries()) {
    const old = previous[i];
    if (old.route !== car.route || old.speed !== car.speed || (old.home ?? old.lane) !== (car.home ?? car.lane) || old.total !== car.total || old.points.length !== car.points.length) return false;
    if (car.points.some((p, j) => p.x !== old.points[j].x || p.y !== old.points[j].y || (car.heights?.[j] !== old.heights?.[j] && !(Number.isNaN(car.heights?.[j]) && Number.isNaN(old.heights?.[j]))))) return false;
  }
  cars.forEach((car, i) => { const { at, now, seen, show, lane, home, shift, route, points, heights, total, speed } = previous[i]; Object.assign(car, { at, now }, i >= own && { route, points, heights, total, speed, lane }, seen !== undefined && { seen, show }, (home !== undefined || shift) && { lane, home, shift }); });
  return true;
}

const FASTER = 2.6, BRAKE = 3.2, HARD = 9, ROOM = 2, HALF = 2.25;
/** Cars that go the same way in the same lane of a route, in order. */
export function lanesOf(cars: Car[]) {
  const lanes = new Map<string, Car[]>();
  for (const c of cars) { const k = `${c.route}${c.speed > 0 ? "+" : "-"}${c.lane ?? ""}`, l = lanes.get(k); if (l) l.push(c); else lanes.set(k, [c]); }
  for (const l of lanes.values()) l.sort((a, b) => a.at * Math.sign(a.speed) - b.at * Math.sign(b.speed));
  return [...lanes.values()];
}
/** How fast a car can still go when so many meters are free ahead of it. */
const safe = (free = Infinity) => (free < 0.2 ? 0 : Math.sqrt(2 * BRAKE * free));
/** The speed of a car after `dt` seconds, when it would like to go `most`. Its brake lights follow. */
function pace(c: Car, most: number, dt: number) {
  const next = Math.max(most, c.now - HARD * 1.5 * dt, 0), slows = dt > 0 && (c.now - next > 0.9 * dt || next < 0.3);
  c.now = next;
  if (dt > 0) c.brakes = Math.max(0, Math.min(1, (c.brakes ?? 0) + (slows ? 9 : -5) * dt));
}
/** Moves every car. In lanes they keep apart, and with rules they also stop at red lights. `limit` is how fast a bend allows, and `size` how much larger than life the cars are drawn. */
export function moveCars(cars: Car[], dt: number, rules: Rules | null, lanes: Car[][], limit: (c: Car) => number = () => Infinity, size = 1) {
  const wish = (c: Car) => Math.min(Math.abs(c.speed), c.now + FASTER * dt, safe(c.clear), limit(c));
  // Without lanes, cars brake only for a bus in front of them.
  if (!lanes.length) for (const c of cars) pace(c, wish(c), dt);
  else for (const lane of lanes) {
    const { total, route } = lane[0], way = Math.sign(lane[0].speed), stops = rules?.stops[route];
    // Too full to keep apart, on a very short street.
    const follow = lane.length > 1 && lane.reduce((s, c) => s + ((c.front ?? HALF) + (c.back ?? HALF)) * size + ROOM + 2.5, 0) < total;
    lane.forEach((c, i) => {
      let most = wish(c);
      if (stops) for (const s of stops) {
        // Cars start their route again at its end, so they also look past it. A long one stops with its front at the same line.
        const d = ((((s.at - c.at) * way) % total) + total) % total - ((c.front ?? HALF) - HALF);
        if (s.way !== way || d > 60 || d < 0 || lightAt(rules!.round.value, s.first) === "green") continue;
        // Too late to stop, so it drives on.
        if ((c.now * c.now) / (2 * HARD) > d) continue;
        most = Math.min(most, d < 0.3 ? 0 : Math.sqrt(2 * BRAKE * d));
      }
      if (follow) {
        const next = lane[(i + 1) % lane.length], gap = ((((next.at - c.at) * way) % total) + total) % total, near = ((next.back ?? HALF) + (c.front ?? HALF)) * size + ROOM, space = near + 0.7 * c.now;
        // A second behind the next one, a little slower than it when closer.
        most = Math.min(most, gap > space ? Math.sqrt(next.now * next.now + 2 * BRAKE * (gap - space)) : next.now * Math.max(0, Math.min(1, (gap - near * 0.9) / (space - near * 0.9))) ** 0.5);
      }
      pace(c, most, dt);
    });
  }
  for (const c of cars) c.at = (((c.at + Math.sign(c.speed) * c.now * dt) % c.total) + c.total) % c.total;
}
