import * as THREE from "three";
import type { Boarded } from "./aboard.ts";
import { CARS, type Model } from "./car-shapes.ts";
import { fleetOf, type Pose } from "./fleet.ts";
import type { Flows } from "./flows.ts";
import type { Ground } from "./hills.ts";
import type { RoadEvent, Stretch } from "./road-events.ts";
import { changeLanes, fill, jammed, openLane, shownAt, slowsOf, type Slows, speedAt } from "./road-traffic.ts";
import { limitAt, on, type Route, routesOf, type Spot, stopsOn } from "./routes.ts";
import { type Body, type Car, clearAhead, copyTraffic, lanesOf, moveCars, type Road, type Rules } from "./traffic.ts";
import { TRUCKS } from "./truck-shapes.ts";

/** A vehicle on the street, for people who bump into it. `sin` and `cos` point where it goes. */
export type CarBlock = { x: number; y: number; z: number; sin: number; cos: number; /** Half its width and length, and its height. */ wide: number; long: number; tall: number };
type Host = { streets: Road[]; /** The motorways further out, which are seen from far away. */ further: Road[]; decks: number[][]; /** Those of them whose traffic all goes the way the line runs, where the map says that. */ oneWay?: ReadonlySet<readonly number[]>; ground: Ground; left: boolean; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; /** How large one meter is on the screen from one meter away. */ scale: THREE.IUniform<number>; defines: Record<string, unknown>; small: boolean; /** Lays public traffic counts on the routes, in places that have them. */ flows?: (routes: Route[]) => Flows };

/** How far before the spot of `motorways` someone gets into a car, how long a motorway has to be for that, and how close it passes, all in meters. */
const BEFORE = 3000, LONG = 5000, PASSES = 3000;
const KINDS = ["small", "compact", "estate", "sedan", "suv", "family", "van", "lorry", "tractor", "trailer"] as const, MODELS: Model[] = [...KINDS.slice(0, 7).map((k) => CARS[k as keyof typeof CARS]), TRUCKS.lorry, TRUCKS.tractor, TRUCKS.trailer], TRACTOR = 8, TRAILER = 9;
/** How often each kind is seen: in town, and on a motorway. */
const SHARES = { town: [15, 26, 15, 9, 17, 8, 7, 2.4, 0.6], fast: [6, 20, 18, 14, 15, 5, 7, 4, 11] };
/** Paints as they are usually shared out: most cars are gray, black or white. */
const PAINTS: [share: number, color: string][] = [[13, "#101214"], [9, "#1c1f24"], [12, "#4b5056"], [11, "#7b8188"], [9, "#b9bdc0"], [21, "#e9eae8"], [5, "#1c2f55"], [4, "#2b5a94"], [3, "#5d86ad"], [4, "#8e1518"], [2.5, "#b8231f"], [1.2, "#5a1a22"], [1.4, "#2f4a35"], [0.9, "#6c7752"], [1.3, "#6a5747"], [0.7, "#c96f1f"], [0.6, "#d8b021"], [0.6, "#4d9aa5"]];
const VANS: typeof PAINTS = [[62, "#eceded"], [12, "#aab0b4"], [8, "#4b5056"], [6, "#1c2f55"], [4, "#23262a"], [4, "#a3231f"], [4, "#2b5a94"]], CABS: typeof PAINTS = [[45, "#eceded"], [15, "#22488a"], [12, "#a3231f"], [10, "#8b9196"], [8, "#23262a"], [5, "#2f5a3a"], [5, "#cf7a22"]], CURTAINS: typeof PAINTS = [[34, "#e6e7e4"], [18, "#27508f"], [12, "#8f959a"], [11, "#a82a24"], [9, "#2f6a45"], [8, "#d9b33a"], [8, "#3b4046"]];

/** Traffic on the main roads: how it moves, and how it looks from the street and from high above. */
export function trafficOf({ streets, further, decks, oneWay, ground, left, scene, uniforms, scale, defines, small, flows: flowsOn }: Host) {
  const all = [...streets, ...further], routes = routesOf(all, decks.filter(([w, x, y]) => w >= 9 && Math.hypot(x, y) <= 12_000), left, oneWay);
  let random = 7;
  const rand = () => (random = (random * 16807) % 2147483647) / 2147483647, pick = (list: number[]) => { let k = rand() * list.reduce((a, b) => a + b, 0), i = 0; while (i < list.length - 1 && k > list[i]) k -= list[i++]; return i; }, paintOf = (list: typeof PAINTS): [number, number, number] => new THREE.Color().setStyle(list[pick(list.map((p) => p[0]))][1], THREE.LinearSRGBColorSpace).toArray() as [number, number, number];
  const cars: Car[] = [], looks: { kind: number; tint: [number, number, number]; load: [number, number, number]; seed: number }[] = [], fast = (r: Route) => r.width >= 15;
  // The town and the motorways each get their own, so a long motorway doesn't empty the streets.
  // A car starts its route again at the end. On a short one-way piece it would come by again and again, and around a small roundabout forever.
  const again = (r: Route) => Boolean(oneWay && r.way && r.total < (r.round ? 250 : 100));
  const share = (own: boolean, most: number) => { const lengths = routes.map((r) => (fast(r) === own && !again(r) ? r.total : 0)); return { lengths, many: Math.min(most, Math.round(lengths.reduce((a, b) => a + b, 0) / 38)) }; }, town = share(false, 900), out = share(true, small ? 200 : 450);
  const put = (route: number, kind: number, way: number) => {
    const r = routes[route], motorway = fast(r), m = MODELS[kind], heavy = kind >= 7;
    // The right lane of a motorway is for trucks and people with time.
    const lane = heavy ? 0 : r.lanes.length > 2 ? pick([24, 48, 28]) : Math.floor(rand() * r.lanes.length), speed = motorway ? (heavy ? 22 + rand() * 2.5 : [25, 30, 35][lane] + rand() * 5) : (heavy ? 10 : 11) + rand() * 5;
    cars.push({ points: r.points, heights: r.heights, total: r.total, at: rand() * r.total, speed: way * speed, now: speed * 0.8, route, lane, front: m.long / 2, back: kind === TRACTOR ? TRUCKS.tractor.pin + TRUCKS.trailer.pin + TRUCKS.trailer.long / 2 : m.long / 2, brakes: 0 });
    looks.push({ kind, tint: paintOf(kind < 6 ? PAINTS : kind === 6 ? VANS : CABS), load: paintOf(CURTAINS), seed: rand() });
  };
  const flows = flowsOn?.(routes), /** Which counted class each vehicle is in, as in `flow` of a count, how many of its route's vehicles have to be out before it is too, and how fast it goes beside the others. */ places: { kind: number; rank: number; keen: number }[] = [];
  if (flows) {
    // As many vehicles as each route ever has where it is busiest. At any other spot and time, only some of them are there.
    const over = [0, 0, 0];
    routes.forEach((r, route) => { if (!again(r)) for (const way of r.way ? [r.way] : [1, -1]) flows.laid[route].most.forEach((most, kind) => {
      // A part of a vehicle is left over for the next street, so that many short ones together have the right number.
      const many = Math.floor((over[kind] += most * r.total)), light = kind === 0;
      over[kind] -= many;
      for (let i = 0; i < many; i++) {
        put(route, light ? pick((fast(r) ? SHARES.fast : SHARES.town).slice(0, 7)) : kind === 1 ? 7 : TRACTOR, way);
        const c = cars[cars.length - 1], own = Math.abs(c.speed);
        places.push({ kind, rank: (i + rand()) / many, keen: !light ? 1 : fast(r) ? own / flows.motorway : 0.94 + rand() * 0.12 });
        c.speed = way * (light ? 45 : 21.5 + rand() * 2);
      }
    }); });
  } else while (cars.length < town.many + out.many) { const route = pick((cars.length < town.many ? town : out).lengths), kind = pick(fast(routes[route]) ? SHARES.fast : SHARES.town); put(route, kind, routes[route].way || (rand() > 0.5 ? 1 : -1)); }
  // A jam holds far more vehicles than the road ever has while they move. These wait out of sight for one.
  const spare: Car[] = [], longest = routes.reduce((best, r, i) => (fast(r) && r.way && r.total > (routes[best]?.total ?? 0) ? i : best), -1);
  if (flows && longest >= 0) for (let i = small ? 130 : 320; i--; ) { put(longest, pick(SHARES.fast.slice(0, 7)), routes[longest].way); spare.push(cars[cars.length - 1]); places.push({ kind: 0, rank: 2, keen: 1 }); }
  const counts = MODELS.map((_, k) => looks.filter((l) => l.kind === (k === TRAILER ? TRACTOR : k)).length), group = new THREE.Group(), fleet = fleetOf(MODELS, { group, uniforms, defines, counts, small });
  if (cars.length) scene.add(group);

  /** Where the trailer of each truck is in the list of all that is solid. */
  const trailerOf: number[] = [];
  looks.reduce((n, l, i) => (l.kind === TRACTOR ? ((trailerOf[i] = n), n + 1) : n), cars.length);
  let rules: Rules | null = null, /** All vehicles that are on the street right now. */ seen: Car[] = cars, lanes = lanesOf(cars), others: Body[][] = [], real = false, distance = 1000, everywhere = false, chased: { x: number; y: number; z: number } | null = null, slows: Slows = new Map(), clock = 0, strays = false;
  /** How fast cars may go that wait for a gap, or let someone in. */
  const waits = new Map<Car, number>(), waiting = new Set(spare);
  let /** The car that someone rides in. It stays on the street until they get out. */ taken: Car | null = null;
  const eye = new THREE.Vector3(0, 1000, 0), look = new THREE.Vector3();
  /** Where each vehicle is, for people who bump into it. The trailers come after all others. */
  const solid: CarBlock[] = [...looks.map((l) => l.kind), ...looks.flatMap((l) => (l.kind === TRACTOR ? [TRAILER] : []))].map((kind) => ({ x: 0, y: -999, z: 0, sin: 0, cos: 1, wide: MODELS[kind].wide, long: MODELS[kind].long / 2, tall: MODELS[kind].tall }));
  const a: Spot = { x: 0, y: 0, h: 0, dx: 0, dy: 0 }, b: Spot = { ...a }, t: Spot = { ...a }, pose: Pose = { x: 0, y: 0, z: 0, turn: 0, pitch: 0, size: 1, tint: [1, 1, 1], roll: 0, steer: 0, brake: 0, door: 0, blink: 0, seed: 0, show: 1 };
  const high = (s: Spot) => (Number.isNaN(s.h) ? ground(s.x, -s.y) : s.h);
  /** Puts something between two spots on the street: its front axle, and what it turns around behind. */
  const lay = (fx: number, fy: number, fh: number, bx: number, by: number, bh: number, ahead: number, apart: number) => {
    const dx = fx - bx, dy = fy - by, l = Math.hypot(dx, dy) || 1, sin = dx / l, cos = -dy / l, k = ahead / apart;
    pose.x = fx - sin * ahead; pose.z = -fy - cos * ahead; pose.y = fh + (bh - fh) * k; pose.turn = Math.atan2(sin, cos); pose.pitch = -Math.atan2(fh - bh, apart);
    return [sin, cos] as const;
  };
  /** From above, cars are larger than life, so they can be seen from far away. */
  const sizeNow = () => (real ? 1 : 1 + Math.min(1, Math.max(0, (distance - 90) / 700)));
  /** The speed that the street allows a car here, for its bends and its limit. */
  const allowed = (c: Car, i: number) => { const r = routes[c.route], way = Math.sign(c.speed), news = slows.get(c.route), bends = Math.min(limitAt(r, c.at, way), news ? speedAt(news, c.at, clock) : Infinity); return flows ? Math.min(bends, flows.speed(c.route, c.at, way) * places[i].keen) : bends; };
  const numbers = new Map(cars.map((c, i) => [c, i])), AWAY = 150, FADE = 0.9;
  /** Whether nobody else is right where a car would appear. */
  const free = (c: Car) => seen.every((o) => o === c || o.route !== c.route || o.lane !== c.lane || o.speed * c.speed < 0 || Math.abs(o.at - c.at) > 14 + c.now + ((o.back ?? 0) + (c.front ?? 0)));
  /** Lets vehicles turn off and join where the counts change, and with the time of day. That happens out of sight of someone close by, who only sees them drive past. */
  const sort = (dt: number) => {
    if (!flows) return;
    const anew = flows.step(dt);
    let changed = anew;
    cars.forEach((c, i) => {
      const { kind, rank } = places[i], want = c === taken || rank < flows.share(c.route, c.at, kind) || jammed(slows, c);
      if (anew) { c.seen = want; c.show = Number(want); return; }
      if (want !== c.seen) { on(routes[c.route], c.at, 0, t); if (Math.hypot(t.x - eye.x, -t.y - eye.z, high(t) - eye.y) > AWAY && (!want || free(c))) { c.seen = want; changed = true; } }
      c.show = Math.max(0, Math.min(1, (c.show ?? 0) + (c.seen ? dt : -dt) / FADE));
    });
    if (changed) { seen = cars.filter((c) => c.seen); lanes = lanesOf(seen); }
    // The others only keep going, so they are somewhere else when their turn comes.
    if (dt) cars.forEach((c, i) => {
      if (c.seen) return;
      if (slows.size || c.home !== undefined) openLane(c, routes, slows);
      // Whoever left the jam comes back at its end.
      if (waiting.has(c)) { const jam = c.show ? undefined : slows.get(c.route)?.find((s) => s.jam); if (jam) c.at = jam.way > 0 ? jam.from + 1 : jam.to - 1; return; }
      const way = Math.sign(c.speed); c.now = Math.min(Math.abs(c.speed), allowed(c, i)); c.at = (((c.at + way * c.now * dt) % c.total) + c.total) % c.total;
    });
  };
  /** How far to the right of the line a car drives. */
  const besideOf = (c: Car, i: number, size: number) => { const r = routes[c.route], lane = r.lanes[c.lane ?? 0] + (c.shift ?? 0); return Math.sign(c.speed) * (left ? -1 : 1) * (r.way ? lane : Math.max(lane, r.lanes.length > 1 ? 0 : MODELS[looks[i].kind].wide * size + 0.15)); };
  const drive = (dt: number) => {
    sort(dt);
    const size = sizeNow(), who = [...others.flat(), ...(rules?.who ?? [])];
    clock += dt;
    if (dt && (slows.size || strays)) { if (changeLanes(seen, routes, slows, dt, size, waits)) lanes = lanesOf(seen); strays = cars.some((c) => c.home !== undefined || c.shift); }
    moveCars(seen, dt, rules, lanes, (c) => Math.min(allowed(c, numbers.get(c)!), waits.get(c) ?? Infinity), size);
    fleet.begin(eye, look, scale.value, dt, everywhere);
    cars.forEach((c, i) => {
      const { kind, tint, load, seed } = looks[i];
      if (flows && !c.show) { solid[i].y = -999; if (kind === TRACTOR) solid[trailerOf[i]].y = -999; return; }
      const m = MODELS[kind], r = routes[c.route], way = Math.sign(c.speed), [fore, aft] = m.axles, news = slows.get(c.route), side = besideOf(c, i, size);
      on(r, c.at + way * fore * size, side, a); on(r, c.at - way * aft * size, side, b);
      const fh = high(a), bh = high(b), [sin, cos] = lay(a.x, a.y, fh, b.x, b.y, bh, fore * size, (fore + aft) * size), block = solid[i];
      block.x = pose.x; block.y = pose.y; block.z = pose.z; block.sin = sin; block.cos = cos;
      c.clear = who.length ? clearAhead(who, pose.x, pose.y, pose.z, sin, cos, c.front) : undefined;
      // The front wheels point along the street where they are.
      const bend = Math.atan2(sin * -a.dy * way - cos * a.dx * way, sin * a.dx * way + cos * -a.dy * way);
      pose.size = size; pose.tint = tint; pose.roll = ((way * c.at) / m.wheel / size) % (Math.PI * 2); pose.steer = Math.max(-0.6, Math.min(0.6, -bend * 1.4)); pose.brake = c.brakes ?? 0; pose.blink = c.shift ? Math.sign(c.shift) * (left ? -1 : 1) : 0; pose.seed = seed;
      // At the ends of a route a car fades, instead of jumping away.
      const inWay = chased && Math.abs(pose.y - chased.y) < 4 && Math.hypot(pose.x - chased.x, pose.z - chased.z) < 5 + m.long;
      pose.show = (inWay ? 0 : r.round ? 1 : Math.min(1, Math.max(0, (Math.min(c.at, c.total - c.at) - 1) / 9))) * (flows ? c.show! : 1) * (news ? shownAt(news, c.at) : 1);
      fleet.put(kind, pose);
      if (kind !== TRACTOR) return;
      const { pin } = TRUCKS.tractor, { pin: neck, axles: [, behind] } = TRUCKS.trailer, px = pose.x - sin * pin * size, pz = pose.z - cos * pin * size, ph = pose.y + (bh - fh) * (pin / (fore + aft)), its = solid[trailerOf[i]];
      on(r, c.at - way * (pin + neck + behind) * size, side, t);
      const [ts, tc] = lay(px, -pz, ph, t.x, t.y, high(t), neck * size, (neck + behind) * size);
      its.x = pose.x; its.y = pose.show ? pose.y : -999; its.z = pose.z; its.sin = ts; its.cos = tc;
      pose.tint = load; pose.steer = 0;
      fleet.put(TRAILER, pose, false);
    });
    return fleet.end();
  };
  /** How far along a route the spot is that is closest to another one, and how far away that is. */
  const passes = (r: Route, x: number, z: number) => { let best = { at: 0, far: Infinity }; for (let s = 0; s <= r.total; s += 50) { on(r, s, 0, t); const far = Math.hypot(t.x - x, -t.y - z); if (far < best.far) best = { at: s, far }; } return best; };
  return {
    routes, cars, solid, drive,
    /** The motorways that pass a spot, each with the way its cars go there, as a compass direction in degrees. */
    motorways: (x: number, z: number) => routes.flatMap((r, route) => { if (!fast(r) || !r.way || r.total < LONG) return []; const { at, far } = passes(r, x, z); if (far > PASSES) return []; on(r, at, 0, t); return [{ route, heading: ((Math.atan2(t.dx * r.way, t.dy * r.way) * 180) / Math.PI + 360) % 360 }]; }),
    /** Lets someone get into a car on a motorway, some kilometers before it passes a spot. */
    board(route: number, x: number, z: number): Boarded | null {
      const r = routes[route];
      if (!r) return null;
      const from = Math.max(60, Math.min(r.total - 60, passes(r, x, z).at - r.way * BEFORE)), off = (c: Car) => Math.abs(c.at - from), its = cars.filter((c, i) => c.route === route && looks[i].kind < 6 && !waiting.has(c) && c.home === undefined), out = its.filter((c) => c.seen !== false && off(c) < BEFORE);
      const mine = (out.length ? out : its).reduce<Car | null>((a, b) => (a && off(a) <= off(b) ? a : b), null), i = cars.indexOf(mine!), way = Math.sign(mine?.speed ?? 1);
      if (!mine) return null;
      taken = mine;
      // At night there may be none around. Then one of those that wait for the day sets out.
      if (!out.length) { mine.at = from; for (let k = 0; k < 40 && !free(mine); k++) mine.at += way * 30; mine.seen = true; mine.show = 1; if (flows) { seen = cars.filter((c) => c.seen); lanes = lanesOf(seen); } }
      const { axles: [fore, aft], long } = MODELS[looks[i].kind], p: Spot = { ...a }, q: Spot = { ...a };
      return {
        seat(ahead = 0) {
          const s = mine.at + way * mine.now * ahead, side = besideOf(mine, i, 1);
          if (taken !== mine || (way > 0 ? r.total - s : s) < 14) return null;
          on(r, s + way * fore, side, p); on(r, s - way * aft, side, q);
          const ph = high(p), qh = high(q), k = fore / (fore + aft);
          return { x: p.x + (q.x - p.x) * k, y: ph + (qh - ph) * k, z: -(p.y + (q.y - p.y) * k), heading: Math.atan2(p.x - q.x, p.y - q.y), slope: Math.atan2(ph - qh, fore + aft), front: long / 2, eyes: 1.25 };
        },
        leave() { if (taken === mine) taken = null; },
      };
    },
    /** Where people look from. */
    follow(from: THREE.Vector3, to: THREE.Vector3, far: number, around = false) { eye.copy(from); look.copy(to); distance = far; everywhere = around; },
    /** Draws things at their real size, for someone standing in the street. */
    close(is: boolean) { real = is; },
    resume(previous: Car[]) { if (!copyTraffic(cars, previous, spare.length)) return; if (flows) seen = cars.filter((c) => c.seen); lanes = lanesOf(seen); drive(0); },
    /** Makes traffic stop at red lights and for people, or not. The stops belong to the streets. */
    obey(next: Rules | null) { rules = next && { ...next, stops: stopsOn(routes, all, next.stops.slice(0, streets.length)) }; lanes = lanesOf(seen); },
    share(list: Body[]) { others.push(list); },
    /** Lets cars slow down in roadworks and jams, and keep out of lanes that are closed. */
    heed(parts: { event: RoadEvent; stretch: Stretch }[]) {
      const jams = () => [...slows].flatMap(([route, list]) => list.flatMap((s) => (s.jam ? [`${s.id} ${route}`] : []))).sort().join(), before = jams();
      slows = slowsOf(parts, routes); waits.clear(); strays = true;
      // A jam is there right away, and later news about the same one on the same road only move its ends.
      if (jams() !== before) {
        for (const c of spare) c.seen = false;
        for (const c of fill(cars, spare, slows, routes)) if (flows) { c.seen = true; c.show = 1; }
        if (flows) seen = cars.filter((c) => c.seen);
      }
      lanes = lanesOf(seen);
    },
    /** Leaves out the cars around someone who drives here in a car of their own. */
    avoid(spot: { x: number; y: number; z: number } | null) { chased = spot; },
    drawn: fleet.drawn,
    /** The time of day that public counts are shown for, in seconds after midnight, or null where there are none. With a number, it stays there. */
    clock: (to?: number) => flows?.clock(to) ?? null,
    dispose: fleet.dispose,
  };
}
