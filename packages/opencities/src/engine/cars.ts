import * as THREE from "three";
import { CARS, type Model } from "./car-shapes.ts";
import { fleetOf, type Pose } from "./fleet.ts";
import type { Ground } from "./hills.ts";
import type { RoadEvent, Stretch } from "./road-events.ts";
import { changeLanes, gather, shownAt, slowsOf, type Slows, speedAt } from "./road-traffic.ts";
import { limitAt, on, type Route, routesOf, type Spot, stopsOn } from "./routes.ts";
import { type Body, type Car, clearAhead, copyTraffic, lanesOf, moveCars, type Road, type Rules } from "./traffic.ts";
import { TRUCKS } from "./truck-shapes.ts";

/** A vehicle on the street, for people who bump into it. `sin` and `cos` point where it goes. */
export type CarBlock = { x: number; y: number; z: number; sin: number; cos: number; /** Half its width and length, and its height. */ wide: number; long: number; tall: number };
type Host = { streets: Road[]; /** The motorways further out, which are seen from far away. */ further: Road[]; decks: number[][]; /** Those of them whose traffic all goes the way the line runs, where the map says that. */ oneWay?: ReadonlySet<readonly number[]>; ground: Ground; left: boolean; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; /** How large one meter is on the screen from one meter away. */ scale: THREE.IUniform<number>; defines: Record<string, unknown>; small: boolean };

const KINDS = ["small", "compact", "estate", "sedan", "suv", "family", "van", "lorry", "tractor", "trailer"] as const, MODELS: Model[] = [...KINDS.slice(0, 7).map((k) => CARS[k as keyof typeof CARS]), TRUCKS.lorry, TRUCKS.tractor, TRUCKS.trailer], TRACTOR = 8, TRAILER = 9;
/** How often each kind is seen: in town, and on a motorway. */
const SHARES = { town: [15, 26, 15, 9, 17, 8, 7, 2.4, 0.6], fast: [6, 20, 18, 14, 15, 5, 7, 4, 11] };
/** Paints as they are usually shared out: most cars are gray, black or white. */
const PAINTS: [share: number, color: string][] = [[13, "#101214"], [9, "#1c1f24"], [12, "#4b5056"], [11, "#7b8188"], [9, "#b9bdc0"], [21, "#e9eae8"], [5, "#1c2f55"], [4, "#2b5a94"], [3, "#5d86ad"], [4, "#8e1518"], [2.5, "#b8231f"], [1.2, "#5a1a22"], [1.4, "#2f4a35"], [0.9, "#6c7752"], [1.3, "#6a5747"], [0.7, "#c96f1f"], [0.6, "#d8b021"], [0.6, "#4d9aa5"]];
const VANS: typeof PAINTS = [[62, "#eceded"], [12, "#aab0b4"], [8, "#4b5056"], [6, "#1c2f55"], [4, "#23262a"], [4, "#a3231f"], [4, "#2b5a94"]], CABS: typeof PAINTS = [[45, "#eceded"], [15, "#22488a"], [12, "#a3231f"], [10, "#8b9196"], [8, "#23262a"], [5, "#2f5a3a"], [5, "#cf7a22"]], CURTAINS: typeof PAINTS = [[34, "#e6e7e4"], [18, "#27508f"], [12, "#8f959a"], [11, "#a82a24"], [9, "#2f6a45"], [8, "#d9b33a"], [8, "#3b4046"]];

/** Traffic on the main roads: how it moves, and how it looks from the street and from high above. */
export function trafficOf({ streets, further, decks, oneWay, ground, left, scene, uniforms, scale, defines, small }: Host) {
  const all = [...streets, ...further], routes = routesOf(all, decks.filter(([w, x, y]) => w >= 9 && Math.hypot(x, y) <= 12_000), left, oneWay);
  let random = 7;
  const rand = () => (random = (random * 16807) % 2147483647) / 2147483647, pick = (list: number[]) => { let k = rand() * list.reduce((a, b) => a + b, 0), i = 0; while (i < list.length - 1 && k > list[i]) k -= list[i++]; return i; }, paintOf = (list: typeof PAINTS): [number, number, number] => new THREE.Color().setStyle(list[pick(list.map((p) => p[0]))][1], THREE.LinearSRGBColorSpace).toArray() as [number, number, number];
  const cars: Car[] = [], looks: { kind: number; tint: [number, number, number]; load: [number, number, number]; seed: number }[] = [], fast = (r: Route) => r.width >= 15;
  // The town and the motorways each get their own, so a long motorway doesn't empty the streets.
  // A car starts its route again at the end. On a short one-way piece it would come by again and again, and around a small roundabout forever.
  const share = (own: boolean, most: number) => { const lengths = routes.map((r) => (fast(r) === own && !(oneWay && r.way && r.total < (r.round ? 250 : 100)) ? r.total : 0)); return { lengths, many: Math.min(most, Math.round(lengths.reduce((a, b) => a + b, 0) / 38)) }; }, town = share(false, 900), out = share(true, small ? 200 : 450);
  while (cars.length < town.many + out.many) {
    const route = pick((cars.length < town.many ? town : out).lengths), r = routes[route], motorway = fast(r), kind = pick(motorway ? SHARES.fast : SHARES.town), m = MODELS[kind], heavy = kind >= 7, way = r.way || (rand() > 0.5 ? 1 : -1);
    // The right lane of a motorway is for trucks and people with time.
    const lane = heavy ? 0 : r.lanes.length > 2 ? pick([24, 48, 28]) : Math.floor(rand() * r.lanes.length), speed = motorway ? (heavy ? 22 + rand() * 2.5 : [25, 30, 35][lane] + rand() * 5) : (heavy ? 10 : 11) + rand() * 5;
    cars.push({ points: r.points, heights: r.heights, total: r.total, at: rand() * r.total, speed: way * speed, now: speed * 0.8, route, lane, front: m.long / 2, back: kind === TRACTOR ? TRUCKS.tractor.pin + TRUCKS.trailer.pin + TRUCKS.trailer.long / 2 : m.long / 2, brakes: 0 });
    looks.push({ kind, tint: paintOf(kind < 6 ? PAINTS : kind === 6 ? VANS : CABS), load: paintOf(CURTAINS), seed: rand() });
  }
  const counts = MODELS.map((_, k) => looks.filter((l) => l.kind === (k === TRAILER ? TRACTOR : k)).length), group = new THREE.Group(), fleet = fleetOf(MODELS, { group, uniforms, defines, counts, small });
  if (cars.length) scene.add(group);

  let rules: Rules | null = null, lanes = lanesOf(cars), buses: Body[] = [], real = false, distance = 1000, everywhere = false, chased: { x: number; y: number; z: number } | null = null, slows: Slows = new Map(), clock = 0, strays = false;
  /** How fast cars may go that wait for a gap, or let someone in. */
  const waits = new Map<Car, number>();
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
  const drive = (dt: number) => {
    const size = sizeNow(), who = buses.length ? [...buses, ...(rules?.who ?? [])] : (rules?.who ?? []);
    clock += dt;
    if (dt && (slows.size || strays)) { if (changeLanes(cars, routes, slows, dt, size, waits)) lanes = lanesOf(cars); strays = cars.some((c) => c.home !== undefined || c.shift); }
    moveCars(cars, dt, rules, lanes, (c) => { const s = slows.get(c.route); return Math.min(limitAt(routes[c.route], c.at, Math.sign(c.speed)), s ? speedAt(s, c.at, clock) : Infinity, waits.get(c) ?? Infinity); }, size);
    fleet.begin(eye, look, scale.value, dt, everywhere);
    let trailers = cars.length;
    cars.forEach((c, i) => {
      const { kind, tint, load, seed } = looks[i], m = MODELS[kind], r = routes[c.route], way = Math.sign(c.speed), [fore, aft] = m.axles, lane = r.lanes[c.lane ?? 0] + (c.shift ?? 0), news = slows.get(c.route), side = way * (left ? -1 : 1) * (r.way ? lane : Math.max(lane, r.lanes.length > 1 ? 0 : m.wide * size + 0.15));
      on(r, c.at + way * fore * size, side, a); on(r, c.at - way * aft * size, side, b);
      const fh = high(a), bh = high(b), [sin, cos] = lay(a.x, a.y, fh, b.x, b.y, bh, fore * size, (fore + aft) * size), block = solid[i];
      block.x = pose.x; block.y = pose.y; block.z = pose.z; block.sin = sin; block.cos = cos;
      c.clear = who.length ? clearAhead(who, pose.x, pose.y, pose.z, sin, cos, c.front) : undefined;
      // The front wheels point along the street where they are.
      const bend = Math.atan2(sin * -a.dy * way - cos * a.dx * way, sin * a.dx * way + cos * -a.dy * way);
      pose.size = size; pose.tint = tint; pose.roll = ((way * c.at) / m.wheel / size) % (Math.PI * 2); pose.steer = Math.max(-0.6, Math.min(0.6, -bend * 1.4)); pose.brake = c.brakes ?? 0; pose.blink = c.shift ? Math.sign(c.shift) * (left ? -1 : 1) : 0; pose.seed = seed;
      // At the ends of a route a car fades, instead of jumping away.
      const inWay = chased && Math.abs(pose.y - chased.y) < 4 && Math.hypot(pose.x - chased.x, pose.z - chased.z) < 5 + m.long;
      pose.show = inWay ? 0 : r.round ? 1 : Math.min(news ? shownAt(news, c.at) : 1, Math.max(0, (Math.min(c.at, c.total - c.at) - 1) / 9));
      fleet.put(kind, pose);
      if (kind !== TRACTOR) return;
      const { pin } = TRUCKS.tractor, { pin: neck, axles: [, behind] } = TRUCKS.trailer, px = pose.x - sin * pin * size, pz = pose.z - cos * pin * size, ph = pose.y + (bh - fh) * (pin / (fore + aft)), its = solid[trailers++];
      on(r, c.at - way * (pin + neck + behind) * size, side, t);
      const [ts, tc] = lay(px, -pz, ph, t.x, t.y, high(t), neck * size, (neck + behind) * size);
      its.x = pose.x; its.y = pose.show ? pose.y : -999; its.z = pose.z; its.sin = ts; its.cos = tc;
      pose.tint = load; pose.steer = 0;
      fleet.put(TRAILER, pose, false);
    });
    return fleet.end();
  };
  return {
    routes, cars, solid, drive,
    /** Where people look from. */
    follow(from: THREE.Vector3, to: THREE.Vector3, far: number, around = false) { eye.copy(from); look.copy(to); distance = far; everywhere = around; },
    /** Draws things at their real size, for someone standing in the street. */
    close(is: boolean) { real = is; },
    resume(previous: Car[]) { if (!copyTraffic(cars, previous)) return; lanes = lanesOf(cars); drive(0); },
    /** Makes traffic stop at red lights and for people, or not. The stops belong to the streets. */
    obey(next: Rules | null) { rules = next && { ...next, stops: stopsOn(routes, all, next.stops.slice(0, streets.length)) }; lanes = lanesOf(cars); },
    share(list: Body[]) { buses = list; },
    /** Lets cars slow down in roadworks and jams, and keep out of lanes that are closed. */
    heed(parts: { event: RoadEvent; stretch: Stretch }[]) {
      const before = new Set([...slows.values()].flat().map((s) => s.id));
      slows = slowsOf(parts, routes); waits.clear(); strays = true;
      gather(cars, slows, (id) => !before.has(id));
      lanes = lanesOf(cars);
    },
    /** Leaves out the cars around someone who drives here in a car of their own. */
    avoid(spot: { x: number; y: number; z: number } | null) { chased = spot; },
    drawn: fleet.drawn,
    dispose: fleet.dispose,
  };
}
