import * as THREE from "three";
import type { Pit } from "../pit.ts";
import { CLEARANCE, type Tunnel, tunnelAt, tunnelLevel, WALL_HALF } from "../tunnel.ts";
import { early } from "../aside.ts";
import { addTraveler } from "../beside.ts";
import type { buildCity } from "../build.ts";
import type { Deck, DeckPaths } from "../hills.ts";
import { type Pane, steady, windowOf } from "../pane.ts";
import { swing } from "../here.ts";
import { holds, pick, type Solid } from "../pick.ts";
import { type Body, stopsOf } from "../traffic.ts";
import { loadAvatar } from "./avatar.ts";
import { type BumpsFile, bumpsOf } from "./bumps.ts";
import { aboveHead, bubbleOf, fits, labelOf } from "./bubble.ts";
import { lampOf } from "./lamp.ts";
import { type Host, type Other, othersOf } from "./others.ts";
import { isGear, isRide, type PaintName, type RideName, type SoloName, type Way } from "./kit.ts";
import { loadRide, type Ride } from "./rides/index.ts";
import { pavedOn, worldOf } from "./collide.ts";
import { roofsNear } from "./roofs.ts";
import { driveOf } from "./drive.ts";
import { airPace, footOf, footPace, keyShare, LEAST, MOST, soft, STRAIGHT } from "./gait.ts";
import { ceilingOf, diveOf, FALL, hoverOf, launch, liftOf } from "./jump.ts";
import { backOf } from "../closer.ts";
import { clearSight, easeTo, underLeaves } from "./sight.ts";
import { postsOf } from "./posts.ts";
import { FLYING, heldFor, ON_FOOT, rushOf, gearOf } from "./rush.ts";
import type { Rc } from "./rc/index.ts";
import { roadsOf } from "./roads.ts";
import { type ShopFile, shopsOf } from "./shops.ts";
import { thingsOf } from "./things.ts";
import { streetNear } from "./street-near.ts";
import { streetsOf } from "./streets.ts";
import { PACE, type Roam, strideOf, turned } from "./headset.ts";

export type StreetLoading = {
  /** Prepare the whole neighborhood at a snapped destination before moving there. */
  prepare(x: number, z: number): Promise<boolean>;
  ready(x: number, z: number): boolean;
  solids(x: number, z: number): Solid[];
  placed(): void;
};
type Setting = { /** The buses and their stops, once they have loaded. */ buses?: () => import("../buses.ts").Buses | null; /** The lamps, benches and signs of the place, once they have loaded. */ stands?: () => import("../street-things.ts").StreetThings | null; /** The parked cars, once they have loaded. */ parked?: () => import("../parked-cars.ts").ParkedCars | null; tunnels?: Tunnel[]; pits?: Pit[]; street?: StreetLoading; cancelled?: () => boolean; city: Awaited<ReturnType<typeof buildCity>>; solids: Solid[]; decks: Deck[]; floors?: Deck[]; deckPaths?: DeckPaths; renderer: THREE.WebGLRenderer; green: number[][]; roads: [width: number, ...line: number[]][]; reach: number; /** The highest ground on the map, in meters. */ highest: number; /** People drive on the left here. */ left: boolean; /** The place's shops, and where a latitude and longitude are in the scene. */ shops: Promise<ShopFile | null>; spot: (at: [number, number]) => readonly [x: number, z: number]; /** People go at the speed of people. See `gentle` in view.ts. */ gentle?: boolean; /** The place's finer ground, loaded when it is first asked for. */ bumps?: () => Promise<BumpsFile | null>; /** The fields of the place, once they have loaded. */ crops?: () => Pick<import("../fields.ts").Fields, "at"> | null };
/** Where someone starts, in the scene's meters. */
export type Start = { x: number; z: number; facing: number; /** Stands right there, instead of beside the nearest street. */ exact?: boolean; /** How far they look down at first. */ rise?: number; /** Starts hovering in the air at this height, instead of on the ground. */ high?: number; /** At exactly that height, where someone else was, and on the ground if that is where it is. */ hold?: boolean };
/** Where a flight to a landmark goes: first to a spot with a clear view of it, then toward its middle, `cx` and `cz`, until `left` meters are gone. `cy` is the height of its middle. `over` is the height that clears the buildings on the way, and `peak` the hills. */
export type Route = { x: number; z: number; high: number; cx: number; cz: number; cy: number; over: number; peak: number; left: number };
/** Where someone with a headset can put themselves down. */
export type Landing = { x: number; y: number; z: number };
const UP = new THREE.Vector3(0, 1, 0), RADIUS = 0.35, TALL = 1.8, WALK = 16, RUN = 45, HAND = 1.5;
/** How much gas a key gives the small car. The key to run gives all of it, as a thumb stick does. */
const CRUISE = 0.5;
/** How far up the view turns, from behind the person and from their own eyes. */
const UPWARD = -0.5, SKYWARD = -1.3;
/** How high up the camera behind someone looks, and how close it can come before they would fill the view and aren't drawn, in meters. */
const EYES = 1.5, SEEN = 1.5;
/** How far the camera stands behind someone on foot, in meters, and how much it looks down, before they change it. */
const BACK = 4.6, LEVEL = 0.12;
/** What someone is doing, for the buttons on the screen. */
export type Doing = { driving: boolean; hovering: boolean; /** Well above the ground. */ high: boolean; /** Coming down fast. */ diving: boolean; /** They stand still and drive a small car with a remote control. */ remote: boolean };

/** Everything about someone on the move, so another map can take over in the middle of a step. */
export type Passing = { x: number; y: number; z: number; held: string[]; way: Way; coat: PaintName; /** Which raised road they are on, counted from the lowest, and how many are there. */ deck: { level: number; of: number } | null } & Record<"yaw" | "pitch" | "turn" | "away" | "duck" | "rising" | "above" | "close" | "jumps" | "from" | "speed" | "sideways" | "forward" | "pace" | "onward" | "ahead", number> & Record<"air" | "soaring" | "high" | "diving" | "pack", boolean>;

/** Someone in the city, on foot or on something to ride, seen from behind. */
export async function explorer({ tunnels = [], pits, city, renderer, solids, decks, floors, deckPaths, green, roads, reach, highest, shops: file, spot, left, street, buses = () => null, stands = () => null, parked = () => null, cancelled = () => false, gentle = false, bumps: rough = async () => null, crops = () => null }: Setting, folder: string, name: string, start: Start) {
  const motorDecks = deckPaths ? decks.filter((_, i) => !deckPaths[i] || deckPaths[i] === "lanes") : decks;
  let walk: number[][] | undefined;
  void file.then((f) => { walk = f?.paths?.walk; });
  /** Whether a spot is on the map, and its walls are there already. */
  const known = (x: number, z: number) => Math.abs(x) < reach && Math.abs(z) < reach && (!street || street.ready(x, z));
  // The ground they walk on is as uneven as it is drawn, which few places have a file for.
  const [avatar, rows] = await Promise.all([loadAvatar(folder, name, renderer, city.skin, undefined, gentle), rough()]);
  if (cancelled()) { avatar.dispose(); return null; }
  const fine = rows && bumpsOf(rows, city.closeUp.small), paved = pavedOn(city.ground, floors), laid = (x: number, z: number) => Math.max(paved(x, z), stands()?.tread(x, z) ?? -Infinity), ground = fine ? (x: number, z: number) => Math.max(laid(x, z), fine.high(x, z)) : laid, walls = worldOf(solids, ground, decks, roofsNear(street ? [] : city.pieces()), tunnels, pits, deckPaths), streetsNow = city.streets(), net = roadsOf(streetsNow), things = thingsOf(ground, net, city.leafless);
  /** Buildings, and also trees, posts and cars, and the platforms of a bus station. */
  const world = { ...walls, floor(x: number, y: number, z: number) { const up = Math.max(walls.floor(x, y, z), city.rails()?.floor(x, y, z) ?? -Infinity), high = buses()?.lift(x, z); return high && up - walls.ground(x, z) < high ? walls.ground(x, z) + high : up; }, push(p: { x: number; y: number; z: number }, radius: number, tall: number) { const a = things.push(p, radius, tall), b = walls.push(p, radius, tall); return a || b; } };
  const at = new THREE.Vector3(start.x, 0, start.z), held = new Set<string>(), eye = new THREE.Vector3(), aim = new THREE.Vector3(), ray = new THREE.Ray();
  /** Whether the view is the person's own. */
  let own = false;
  /** Someone holds up their phone like a window: which way it is turned, which way the picture is, which glides after it, the angle of that over the ground, and by how much more a ride on the ground has turned the view. */
  let phone: { turn: THREE.Quaternion; now: THREE.Quaternion; facing: number; veer: number } | null = null;
  const swerve = (by: number) => { if (phone) yaw = phone.facing + (phone.veer += by); };
  /** Whoever looks through their phone looks out of the front of a ride first, wherever the phone points. */
  const face = () => { if (phone) swerve(swing(phone.facing + phone.veer, turn - Math.PI)); };
  let yaw = start.facing, pitch = LEVEL, turn = 0, away = BACK, /** How much less than usual the camera looks down, to see from under a crown. */ duck = 0, rising = 0, air = false, soaring = false, above = 0, close = 0, jumps = 0, from = 0, speed = 1, sideways = 0, forward = 0;
  /** `pack` is on from the first jump, or from when someone asks to hover, until they land or turn it off. `carry` is on while they have flying gear with them, on the ground too. */
  /** `high` is on from well above the ground until landing. `diving` is on while someone asks to come down. */
  let high = false, diving = false;
  /** The speed while hovering, and on foot with `gentle`. It starts from how fast someone was already going, and changes gently. `spin` is how fast they turn on foot then. */
  let pace = 0, spin = 0;
  /** How long someone has been going forward, which builds up speed. */
  let onward = 0;
  /** How fast they really get ahead, in meters per second, so the map can load far enough in front of them. */
  let swift = 0;
  let pack = false, carry = false, driving = false, car: Ride | null = null, ride: RideName | null = null, coat: PaintName = "red", now: Way = "walk", asked = 0, gone = false, alone = 0, tell: (d: Doing) => void = () => {};
  /** Someone with a headset, who sees through the person's own eyes. */
  let roam: Roam | null = null;
  /** Whose ride this person is on, and in which seat, while someone else takes them along. */
  let aboard: { id: string; seat: number } | null = null;
  /** The light on everybody, what this person says, and the other people here, once there are any. */
  const lamp = lampOf(city.light), bubble = bubbleOf(), label = labelOf(), head = new THREE.Vector3();
  let others: ReturnType<typeof othersOf> | null = null;
  let drive = driveOf(world);
  /** The small car that this person drives with a remote control. The view and `at` go with it, while they stand where they were. */
  let rc: Rc | null = null;
  /** Whether something else decides where they are, so nothing here may move them. */
  const led = () => Boolean(roam || aboard || rc);
  const say = () => tell({ driving, hovering: pack, high, diving, remote: Boolean(rc) });
  const closed = () => gone || cancelled();
  const ready = () => !closed() && (!street || street.ready(at.x, at.z));
  let planted: Int16Array | null = null, contact = solids, moving = 0;
  const refresh = (x: number, z: number) => {
    const next = street?.solids(x, z);
    if (next && next !== contact) { contact = next; walls.setSolids(next, roofsNear(city.pieces())); }
    const list = city.trees();
    if (list !== planted) { things.plant(list, city.streamTrees); planted = list; }
  };
  /** How far the camera can go back from `from` before a wall is in the way. */
  const roomBehind = (from: THREE.Vector3, back: THREE.Vector3, far: number) => {
    ray.set(from, back);
    // Someone between the buttresses of a church is within its outline and still outdoors, so that outline doesn't stop the camera. `behind` finds the walls.
    const wall = pick(ray, world.between(from.x, from.z, from.x + back.x * (far + 0.5), from.z + back.z * (far + 0.5)).filter((s) => !s.rough || !holds(s.ring, from.x, -from.z)));
    let room = far;
    if (wall) { const d = distanceTo(ray, wall); if (d < room + 0.4) room = Math.max(0.15, d - 0.4); }
    return world.behind(from, back, room);
  };
  /** What the camera has to stay over: the ground, and the floors and roofs at the height of `from`. */
  const under = (from: THREE.Vector3) => (x: number, z: number) => Math.max(world.floor(x, from.y, z), city.surface(x, z));
  /** Where the camera behind someone on foot sees them, with neither walls nor leaves in between, and how far it could go back if there were only the walls. */
  const behind = (from: THREE.Vector3, way: number, down: number, far: number) => { const walls = roomBehind(from, backOf({ angle: way, rise: down }), far); return { ...underLeaves(from, way, down, walls, things.crowns(from, far), under(from)), walls }; };
  /** Whether someone on foot who looks `way` can be seen. With a wall or a tree right behind them, the camera would be too close. */
  const shows = (way: number) => own || behind(at.clone().setY(at.y + EYES), way, LEVEL, BACK).far > SEEN;
  /** Puts the person beside the nearest street or on the nearest bridge, never inside a building. */
  const placeAt = (px: number, pz: number, side: ReturnType<typeof streetNear>) => {
    refresh(side?.x ?? px, side?.z ?? pz);
    const facing = yaw;
    if (side) { at.set(side.x, side.y ?? world.ground(side.x, side.z), side.z); yaw = Math.cos(side.along - facing) < 0 ? side.along + Math.PI : side.along; }
    else at.set(px, world.ground(px, pz), pz);
    if (!driving) world.push(at, RADIUS, TALL);
    // Looking down the street, whichever way is closer to where they looked before, or the other way if only that shows them.
    if (side && !driving && !shows(yaw) && shows(yaw + Math.PI)) yaw += Math.PI;
    pitch = LEVEL; turn = yaw + Math.PI; away = driving ? 8 : BACK; rising = 0; above = 0; pace = 0; air = false;
    drive.set(0, turn);
    if (driving) { drive.settle(at, turn); face(); }
    if (pack) { pack = false; say(); }
  };
  /** Puts the small car on the ground in front of whoever drives it, the way they look. */
  const setDown = (toy: Rc) => { turn = yaw + Math.PI; toy.place(at, turn); at.copy(toy.at); pitch = 0.26; away = 1; };
  /** Puts it away again, and is back with whoever drove it. */
  const putAway = () => { if (!rc) return; rc.dispose(); at.copy(rc.stands.at); turn = rc.stands.turn; rc = null; yaw = turn - Math.PI; pitch = LEVEL; away = 1; say(); };
  const go = async (px: number, pz: number, exact = false) => {
    if (closed()) return false;
    finish(false);
    const move = ++moving;
    const side = exact ? null : streetNear(roads, driving ? motorDecks : decks, px, pz, driving ? { left, facing: yaw } : undefined, walk);
    if (street && !await street.prepare(side?.x ?? px, side?.z ?? pz)) return false;
    if (closed() || move !== moving) return false;
    placeAt(px, pz, side);
    street?.placed();
    if (rc) setDown(rc);
    return true;
  };
  /** Keeps whoever just arrived in the air, facing one way. */
  const aloft = (y: number, facing: number, hold = false) => {
    from = at.y;
    at.y = hold ? Math.max(y, world.floor(at.x, y + 1, at.z)) : Math.max(y, world.floor(at.x, 1e5, at.z) + 25);
    yaw = facing; turn = yaw + Math.PI; pitch = -0.02; pace = onward = rising = 0; jumps = speed = 1;
    drive.set(0, turn);
    air = pack = soaring = high = true; diving = false;
    say();
  };
  /** The flight to a landmark that is under way. Any control ends it. */
  let trip: { look: () => Route | null; end: (there: boolean) => void; last: boolean; long: number } | null = null;
  const finish = (there: boolean) => { const t = trip; if (!t) return; trip = null; onward = 0; pace = there ? 0 : Math.min(pace, 170); t.end(there); };
  /** One step of that flight: one arc up, over everything in between, and down to the landmark. */
  const glide = (dt: number) => {
    const to = trip!.look();
    if (!to) return finish(false);
    const back = [to.x - to.cx, to.z - to.cz], far = Math.hypot(back[0], back[1]), mid = Math.hypot(at.x - to.cx, at.z - to.cz);
    // Someone already on the side with the clear view flies straight in.
    trip!.last ||= Math.hypot(to.x - at.x, to.z - at.z) < 40 || (mid <= far + 30 && ((at.x - to.cx) * back[0] + (at.z - to.cz) * back[1]) / (mid * far || 1) > 0.5);
    const last = trip!.last;
    if (last && (to.left <= 0 || (mid < 20 && at.y - to.high < 40))) return finish(true);
    const dx = (last ? to.cx : to.x) - at.x, dz = (last ? to.cz : to.z) - at.z, d = Math.hypot(dx, dz) || 1, left = last ? to.left : d + far;
    trip!.long ||= left;
    // It ends a little to one side, so nobody stands in front of what they came to see. A narrow screen has less room for that.
    const beside = last ? 0.18 * Math.min(1, (lens?.aspect ?? 1) / 1.6) * Math.max(0, 1 - left / 200) : 0;
    const way = Math.atan2(-dx, -dz) + beside, off = Math.atan2(Math.sin(way - yaw), Math.cos(way - yaw));
    yaw += off * Math.min(1, dt * 3); turn = yaw + Math.PI;
    // On the way down, the view tilts to keep the landmark in the middle.
    const tilt = last || d < 500 ? Math.max(-0.35, Math.min(0.6, Math.atan2(at.y - to.cy, mid) * 0.85 - above * 0.12)) : -0.02;
    pitch += (tilt - pitch) * Math.min(1, dt * 2);
    const down = last ? 0 : Math.min(1, Math.max(0, (d - 100) / Math.min(trip!.long * 0.6, Math.max(900, (Math.max(to.peak, to.over) - to.high) * 1.5)))), arc = down * down * (3 - 2 * down), over = (y: number) => to.high + (Math.max(to.high, y) - to.high) * arc;
    // `least` is what it must clear before it speeds up, and `need` the whole arc.
    let least = over(to.over);
    const need = Math.max(least, over(Math.max(to.peak, world.ground(at.x, at.z) + Math.min(420, 60 + trip!.long * 0.12))));
    const ahead = Math.min(last ? d / 2 : d, 40 + pace * 1.5);
    for (let k = 1; k <= 10; k++) least = Math.max(least, world.ground(at.x + (dx / d) * ahead * k / 10, at.z + (dz / d) * ahead * k / 10) + 40);
    // Close to the landmark, coming down goes before going on.
    const most = Math.max(140, pace, trip!.long / 30);
    at.y = Math.max(at.y + Math.max(-most, Math.min(most, (Math.max(need, least) - at.y) * 2.2)) * dt, world.ground(at.x, at.z) + 3);
    // Longer trips fly faster, so even the longest one takes seconds.
    const free = Math.max(0, Math.min(1, 1 - (least - at.y - 20) / (60 + trip!.long * 0.01))) * Math.max(0, Math.cos(off)) * (d < 700 ? Math.max(0, Math.min(1, 1.3 - (at.y - Math.max(need, least)) / 150)) : 1);
    pace += (Math.min(Math.max(170, trip!.long / 6), 25 + left * 0.9) * free - pace) * Math.min(1, dt * 2.5);
    const go = Math.min(pace * dt, d);
    at.x = Math.max(-reach, Math.min(reach, at.x + (dx / d) * go)); at.z = Math.max(-reach, Math.min(reach, at.z + (dz / d) * go));
    if (driving) drive.set(pace, turn);
  };
  /** It says whether they left the ground or went higher, which they can't while the map moves them. */
  const jump = () => {
    if (rc) rc.upright();
    if (led() || !ready()) return false;
    finish(false);
    if (!air) { from = at.y; jumps = 0; }
    jumps++;
    diving = false;
    // The first jump turns hovering on, so nobody drops back down at the top. Turned off in the air, it stays off until the next first jump.
    if (jumps === 1 && !pack) { pack = true; say(); }
    rising = speed = launch(at.y - from, jumps, ceilingOf(highest, from));
    air = true;
    if (driving) car!.jump(jumps > 1 ? 1 : 0);
    else if (jumps > 1) avatar.flip();
    return true;
  };
  const hover = (on: boolean) => {
    if (led()) return;
    finish(false);
    if (on === pack || (on && !ready())) return;
    pack = on;
    if (pack && at.y - world.floor(at.x, at.y, at.z) < 6) jump();
    say();
  };
  /** Gets on what was chosen, or off it. On an open ride, the person is seen sitting on it. */
  const mount = (on: boolean) => {
    putAway();
    const already = driving === on;
    driving = on;
    if (car) car.group.visible = car.jets.visible = on;
    avatar.group.visible = !on || Boolean(car!.seat);
    avatar.sit(on ? car!.sit ?? null : null);
    if (on) {
      car!.group.position.copy(at);
      car!.group.rotation.y = turn;
    }
    if (already) return;
    // On foot, the phone points where it really does.
    if (!on) swerve(-(phone?.veer ?? 0));
    const safe = ready();
    if (safe) refresh(at.x, at.z);
    if (on) {
      const side = drive.cycling || air || !safe ? null : streetNear(roads, motorDecks, at.x, at.z, { left, facing: turn - Math.PI });
      // From the sidewalk, it starts on the road beside it.
      const lane = side && side.far < 14 && Math.abs((side.y ?? world.ground(side.x, side.z)) - at.y) < 3
        ? streetNear(roads, motorDecks, at.x, at.z, { left, facing: yaw }) : null;
      if (lane && (!street || street.ready(lane.x, lane.z))) placeAt(at.x, at.z, lane);
      else { drive.set(air ? WALK : 0, turn); if (safe) drive.settle(at, turn); }
    } else {
      // Their last flight may have been long ago and fast, so its speed doesn't count anymore.
      if (!soaring) pace = air ? drive.along(turn) : 0;
      if (safe) world.push(at, RADIUS, TALL);
    }
    if (on) { car!.group.position.copy(at); face(); }
    say();
  };
  // Whoever comes to someone else arrives a step to their right, so they see each other.
  const step = start.hold ? 1.6 : 0;
  if (!await go(start.x + Math.cos(start.facing) * step, start.z - Math.sin(start.facing) * step, start.exact)) { avatar.dispose(); return null; }
  pitch = start.rise ?? pitch;
  if (start.hold) {
    // On the ground they stand where the other person walked, and look the same way.
    if (start.high !== undefined && start.high - at.y > 2) aloft(start.high, start.facing, true);
    else { yaw = start.facing; turn = yaw + Math.PI; drive.set(0, turn); }
  } else if (start.high !== undefined) aloft(start.high, start.facing);
  avatar.group.position.copy(at);
  addTraveler(city.scene, avatar.group, avatar.jets, lamp.group, bubble.sprite, label.sprite);
  const streets = streetsOf(city.scene, roads, green, city.surface, city.skin, city.country, pits, city.rough, city.paved), posts = postsOf(city.scene, net, walls, city.skin.uniforms, city.spots, city.dim, left, things.stand, city.country, stands);
  const who: Body[] = [];
  let standing = 0;
  // Traffic follows the same lights that people see.
  const met = net.crossings(net.pieces), long = new Map(net.pieces.map((p) => [p.road, p.from + p.long]));
  city.obey({ stops: streetsNow.map((_, i) => (met.has(i) && !city.country ? stopsOf(met.get(i)!, long.get(i)!) : [])), round: posts.round, who });
  let shops: ReturnType<typeof shopsOf> | null = null, lens: THREE.PerspectiveCamera | null = null;
  // Signs go up when the list arrives. Without it, the streets work as before.
  void file.then((f) => {
    if (!f || closed()) return;
    if (f.paths) {
      streets.paths(f.paths);
      posts.keepClear(roadsOf([...f.paths.cycles, ...f.paths.blue, ...f.paths.walk]));
    }
    shops = shopsOf(city.scene, walls, net, f, spot, city.skin.uniforms, city.closeUp.small);
  });
  const caster = new THREE.Raycaster();
  const poseCar = (dt: number, floor: number, hovering: boolean, boost: boolean, wheel: number, pedaling = false) => {
    const ground = (o: number) => world.floor(at.x + Math.sin(turn) * o, at.y, at.z + Math.cos(turn) * o), rise = ground(drive.half) - ground(-drive.half);
    car!.pose(dt, { x: at.x, y: at.y, z: at.z, heading: turn, speed: drive.along(turn), wheel, pedaling, slope: Math.abs(rise) > 1.6 ? 0 : Math.atan(rise / (2 * drive.half)), high: at.y - floor, air, hovering, boost, rising });
  };
  /** One step with a headset: a calm pace, straight where they look, and up or down only when they ask. */
  const tread = (dt: number, asks: Roam) => {
    yaw = asks.facing; turn = yaw + Math.PI;
    const [dx, dz] = strideOf(asks, pack, dt), n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25));
    asks.step[0] = asks.step[1] = 0;
    for (let i = 0; i < n; i++) { at.x += dx / n; at.z += dz / n; world.push(at, RADIUS, TALL); }
    at.x = Math.max(-reach, Math.min(reach, at.x)); at.z = Math.max(-reach, Math.min(reach, at.z));
    const floor = world.floor(at.x, at.y, at.z), was = pack, wasHigh = high;
    if (asks.lift > 0 && !pack) { pack = air = soaring = true; from = at.y; }
    if (pack) {
      rising = 0;
      at.y = Math.min(Math.max(floor, at.y + asks.lift * (asks.fast ? PACE.climb : PACE.lift) * dt), highest + 1500);
      if (asks.lift <= 0 && at.y <= floor + 0.01) pack = air = soaring = false;
    } else if (air || at.y > floor + 0.7) {
      air = true;
      rising -= 9.8 * dt;
      at.y = Math.max(floor, at.y + rising * dt);
      if (at.y <= floor) { air = false; rising = 0; }
    } else at.y += (floor - at.y) * Math.min(1, dt * 12);
    // Under a hill, the roof of the tunnel stops them.
    const bore = tunnels.length ? tunnelLevel(tunnels, at.x, at.y, at.z, 0) : null;
    if (bore !== null && at.y > bore + CLEARANCE - TALL) at.y = bore + CLEARANCE - TALL;
    high = pack && at.y - floor > 8;
    if (pack !== was || high !== wasHigh) say();
    // Cars see them too.
    who.length = 0;
    who.push({ x: at.x, y: at.y, z: at.z, r: RADIUS });
  };
  /** Nobody sees themselves through their own eyes. */
  const unseen = () => { avatar.group.visible = bubble.sprite.visible = label.sprite.visible = false; };
  /** The camera is where it should be, and shows nothing that is closer than `near`. */
  const focus = (camera: THREE.PerspectiveCamera, near: number) => { camera.near = near; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
  /** Back to the view from behind, unless something still shows their own. */
  const outward = () => {
    if (own || phone) return;
    pitch = Math.max(UPWARD, pitch);
    avatar.jets.visible = true;
    if (car) car.jets.visible = driving;
    if (rc) rc.group.visible = true;
  };
  const poseAvatar = (dt: number) => {
    if (driving && car!.seat) { car!.seat.getWorldPosition(avatar.group.position); car!.seat.getWorldQuaternion(avatar.group.quaternion); }
    else { const stands = rc?.stands ?? { at, turn }; avatar.group.position.copy(stands.at); avatar.group.rotation.set(0, stands.turn, 0); }
    avatar.step(dt, (x, z) => world.floor(x, avatar.group.position.y, z));
  };

  return {
    at, held, go,
    /** Where they stand while the small car takes `at` along, or null. */
    driver: () => rc?.stands.at ?? null,
    /** Walls and roofs changed, as when a building shows its detail. */
    resurface(next: Solid[]) { contact = next; walls.setSolids(next, roofsNear(city.pieces())); },
    /** Flies to a landmark by itself, on foot or on a ride, from the ground or the air. It gives true once there, and false if someone takes over. */
    fly(look: () => Route | null) {
      if (led()) return Promise.resolve(false);
      finish(false);
      from = at.y; air = pack = soaring = high = true; diving = false; rising = jumps = onward = 0; speed = 1;
      return new Promise<boolean>((end) => { trip = { look, end, last: false, long: 0 }; say(); });
    },
    /** Goes to a spot in the air and hovers there. */
    async soar(to: { x: number; z: number; high: number; facing: number }) { if (led() || !await go(to.x, to.z, true)) return false; aloft(to.high, to.facing); return true; },
    /** A free spot so many meters from something small on the ground, with nothing in between: no wall, no tree and no stream. It is on the side from which people look at it that way (`facing`, in radians clockwise from north), or as close to there as it can be. Null where there is none. */
    beside(x: number, z: number, far: number, facing: number) {
      const high = world.ground(x, z), steps = Math.max(4, Math.ceil(far));
      for (const turned of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) {
        const way = facing + (turned * Math.PI) / 6, dx = -Math.sin(way) * far, dz = Math.cos(way) * far, up = world.ground(x + dx, z + dz);
        // Where the ground dips by more than a step, there is a stream or a pond.
        if (known(x + dx, z + dz) && up > high - 1 && Array.from({ length: steps }, (_, i) => (i + 1) / steps).every((t) => {
          const p = { x: x + dx * t, y: world.ground(x + dx * t, z + dz * t), z: z + dz * t };
          return p.y > high + (up - high) * t - 0.35 && !world.push(p, RADIUS, TALL);
        })) return [x + dx, z + dz] as const;
      }
      return null;
    },
    /** Where the person looks: 0 is north, and it grows toward the west. */
    facing: () => yaw,
    shows,
    /** The traffic lights nearby, and how many seconds into their round they are. */
    lights: () => ({ signals: posts.signals(), round: posts.round.value }),
    /** How fast they really move over the ground, in meters per second. */
    speed: () => swift,
    /** A thumb stick, from -1 to 1 each way. */
    push(x: number, y: number) { sideways = x; forward = y; },
    /** Again and again without landing, on the way up, falling or hovering. The first one turns hovering on. */
    jump,
    /** Starts or stops hovering. From the ground it jumps first, and it lasts until landing. */
    hover() { hover(!pack); },
    /** Comes down fast for as long as it is on, falling or hovering. It does nothing on the ground, so holding the key to run doesn't cut a jump short. */
    dive(on: boolean) { if (led()) return; if (on) finish(false); const to = on && air; if (to !== diving) { diving = to; say(); } },
    /** Changes how someone gets around, right where they are: on foot, on something to ride, with something to fly with, or with a small car (`rc`) that they drive from where they stand. Nothing takes off by itself, and whoever is in the air stays there. A ride is loaded when it is chosen. If that fails, everything stays as it was. */
    async use(way: Way | SoloName | "rc", paint: PaintName, url: string) {
      if (closed() || roam) return;
      finish(false);
      const request = ++asked;
      // On someone else's ride, the choice waits until they get off.
      if (aboard) { if (way !== "rc" && !isRide(way)) { now = way as Way; carry = isGear(way); } return; }
      if (way === "rc") {
        // Chosen once more, it comes back to where it started.
        if (rc) return rc.home();
        const { rcOf } = await import("./rc/index.ts");
        const late = () => request !== asked || closed();
        if (late()) return;
        const toy = rcOf({ renderer, light: city.light, skin: city.skin, world, size: fine?.size, reach,
          hard: (x, z) => fine?.hard(x, z) ?? (net.edge(x, z) < 0.4 || !(streets.grass(x, z) || crops()?.at(x, z))) });
        // Its paint is ready before anyone sees it, so nothing stands still meanwhile.
        await early(renderer, toy.group, city.scene).catch(() => {});
        // Nobody drives a car on the ground from up in the air, where they may have jumped meanwhile.
        if (late() || (air && !await go(at.x, at.z, true)) || late()) return toy.dispose();
        mount(false);
        // For other people and the next map, whoever drives it is on foot.
        now = "walk"; carry = false;
        avatar.wear("rc");
        air = pack = soaring = high = diving = false; rising = 0;
        rc = toy;
        addTraveler(city.scene, rc.group);
        setDown(rc);
        say();
      } else if (isRide(way)) {
        if (way !== ride || paint !== coat) {
          const made = await loadRide(way, paint, url, renderer, city.light, city.scene, () => request !== asked || closed()).catch((e) => { if (request === asked && !closed()) throw e; });
          // Something else was chosen while it loaded, or the city was left.
          if (!made) return;
          if (request !== asked || closed()) return made.dispose();
          car?.dispose();
          if (drive.cycling || way === "bike") {
            const speed = drive.along(turn);
            drive = driveOf(world, way);
            drive.set(speed, turn);
            if (driving && ready()) drive.settle(at, turn);
          }
          car = made; ride = way; coat = paint;
          addTraveler(city.scene, car.group, car.jets);
        }
        carry = false;
        now = way;
        mount(true);
      } else {
        mount(false);
        // Nobody else hears of flying gear for one, because only a page of its own offers it.
        now = way as Way;
        carry = isGear(way);
        avatar.wear(isGear(way) ? way : "jetpack");
        if (!carry) hover(false);
      }
    },
    /** What they are doing right now, for the next map. */
    pass: (): Passing => {
      const decks = air ? [] : world.levels(at.x, at.z), level = decks.findIndex((d) => Math.abs(d - at.y) < 1.5);
      return { deck: level < 0 ? null : { level, of: decks.length }, x: at.x, y: at.y, z: at.z, held: [...held], way: now, coat, yaw, pitch, turn, away, duck, rising, above, close, jumps, from, speed, sideways, forward, pace, onward, ahead: drive.along(turn), air, soaring, high, diving, pack };
    },
    /** Goes on from where someone was in another map, without losing speed. They should already be on the same ride. */
    take(p: Passing) {
      finish(false);
      moving++;
      refresh(p.x, p.z);
      at.set(p.x, p.air ? p.y : Math.max(p.y, world.ground(p.x, p.z)), p.z);
      held.clear();
      for (const k of p.held) held.add(k);
      ({ yaw, pitch, turn, away, duck, rising, above, close, jumps, from, speed, sideways, forward, pace, onward, air, soaring, high, diving, pack } = p);
      drive.set(p.ahead, turn);
      // The same bridge can be a few meters higher or lower on the next map, so they stay on the same deck.
      const decks = p.deck ? world.levels(p.x, p.z) : [];
      if (p.deck && decks.length) {
        const road = decks.length === p.deck.of ? decks[p.deck.level] : decks.reduce((a, b) => (Math.abs(b - p.y) < Math.abs(a - p.y) ? b : a));
        // Maps project longitude at different latitudes. Keep the exact height
        // when they agree to a tenth of a millimeter on the same slope.
        at.y = Math.abs(road - p.y) < 0.0001 ? p.y : road;
      }
      // The two maps can differ a little, and nobody may arrive inside a wall.
      if (driving) drive.settle(at, turn); else world.push(at, RADIUS, TALL);
      say();
    },
    /** Tells someone each time driving or hovering starts or stops. */
    watch(f: (d: Doing) => void) { tell = f; say(); },
    /** Another person is here, or has moved. `car` is the file of the car. */
    meet(id: string, who: string, step: Other, car: string, name = "") { if (!closed()) (others ??= othersOf({ scene: city.scene, light: city.light, skin: city.skin, renderer, ground: world.ground, folder, car })).set(id, who, step, name); },
    /** They left. Without an id, everybody did. */
    part(id?: string) { if (id === undefined) others?.clear(); else others?.remove(id); },
    /** Someone got on another person's ride, or on this person's with `ME`, or off with null. */
    seat(id: string, on: string | null, seat = 0) { others?.ride(id, on, seat); },
    /** Everybody within so many meters, nearest first, with what they ride. */
    nearby: (reach: number) => others?.near(reach) ?? [],
    /** Gets on someone's ride, who takes this person along from then on, or off it with null: on the ground where they are, or hovering in the air. */
    board(on: { id: string; seat: number } | null) {
      if (roam || closed() || Boolean(on) === Boolean(aboard)) { if (on && aboard) aboard = on; return; }
      finish(false);
      held.clear(); sideways = forward = pace = onward = rising = 0; diving = false;
      if (on) { asked++; mount(false); aboard = on; pack = air = soaring = high = false; say(); return; }
      // Off to the side, each from their own seat, so nobody ends up standing inside the ride.
      const out = [2.4, -2.4, 3.6][(aboard!.seat - 1) % 3] ?? 2.4;
      at.x += Math.cos(turn) * out; at.z -= Math.sin(turn) * out;
      aboard = null;
      avatar.sit(null);
      avatar.wear(isGear(now) ? now : "jetpack");
      const floor = world.floor(at.x, at.y, at.z);
      if (at.y - floor > 2) { from = floor; air = pack = soaring = high = true; jumps = speed = 1; }
      else { at.y = floor; world.push(at, RADIUS, TALL); }
      drive.set(0, turn);
      if (isRide(now) && car) mount(true);
      say();
    },
    /** A name over this person. */
    name: label.name,
    /** An emoji over someone's head, or over this person's own. */
    say(emoji: string, id?: string) { if (id === undefined) bubble.say(emoji); else others?.say(id, emoji); },
    /** The shop whose sign is at a spot on the screen, from -1 to 1 each way. */
    shop(x: number, y: number) {
      if (!shops || !lens) return null;
      caster.setFromCamera(new THREE.Vector2(x, y), lens);
      const r = caster.ray, o = r.origin, d = r.direction;
      return shops.under(r, (far) => { const wall = pick(r, world.between(o.x, o.z, o.x + d.x * far, o.z + d.z * far)); return Boolean(wall) && distanceTo(r, wall!) < far; });
    },
    /** Hands the person to someone with a headset, or back to the keys. They go on foot, and whoever is in the air stays there. */
    embody(asks: Roam | null) {
      if (roam === asks) return;
      finish(false);
      held.clear();
      sideways = forward = pace = onward = rising = 0; diving = false;
      if (asks) { asked++; mount(false); now = "walk"; carry = false; avatar.hover(false, false, 0, 0, 0); }
      else { pitch = LEVEL; away = 1; }
      roam = asks;
      say();
    },
    /** Follows something thrown from a hand to where it lands. There is no spot when a wall is in the way, or nobody could stand there. */
    throw(start: THREE.Vector3, way: THREE.Vector3): { line: THREE.Vector3[]; spot: Landing | null } {
      const line: THREE.Vector3[] = [], p = start.clone(), v = way.clone().multiplyScalar(11);
      for (let i = 0; i < 48; i++) {
        const before = p.y;
        p.addScaledVector(v, 0.05); v.y -= 9.8 * 0.05;
        const floor = world.floor(p.x, before, p.z);
        if (p.y <= floor) {
          const spot = { x: p.x, y: floor, z: p.z };
          world.push(spot, RADIUS, TALL);
          const fits = Math.hypot(spot.x - p.x, spot.z - p.z) < 1 && known(spot.x, spot.z);
          line.push(new THREE.Vector3(spot.x, floor, spot.z));
          return { line, spot: fits ? { ...spot, y: world.floor(spot.x, floor, spot.z) } : null };
        }
        if (walls.push({ x: p.x, y: p.y, z: p.z }, 0.05, 0.05)) break;
        line.push(p.clone());
      }
      return { line, spot: null };
    },
    /** Puts someone with a headset down where they pointed. */
    land(spot: Landing) { if (!ready()) return; at.set(spot.x, spot.y, spot.z); pack = air = soaring = high = false; rising = 0; say(); },
    look(dx: number, dy: number) { if (phone) return; alone = HAND; yaw -= dx * 0.005; pitch = Math.max(own ? SKYWARD : UPWARD, Math.min(1.2, pitch + dy * 0.004)); },
    /** Shows the city as the person sees it, without them or their ride in the picture, such as for a photo. Then they can look up a tower too. */
    eyes(on: boolean) { own = on; outward(); },
    /**
     * Shows the city through a phone that someone holds up like a window while they walk or fly, with their own eyes. They go where it points, and
     * left and right are steps to the side in the air too. With null, `look` turns the view again, from where the phone pointed last.
     */
    hold(next: Pane | null) {
      if (!next) { phone = null; return outward(); }
      const { ahead, up, turn } = windowOf(next), first = !phone;
      // Straight up or down it points nowhere over the ground, and its upper edge says where people look.
      phone = { turn, now: phone?.now ?? turn.clone(), facing: Math.atan2(ahead.y * up.x - ahead.x, ahead.y * up.z - ahead.z), veer: phone?.veer ?? 0 };
      if (first && driving && !pack) face(); else swerve(0);
      pitch = -Math.asin(Math.max(-1, Math.min(1, ahead.y)));
    },
    /** Moves the person one step, and puts the camera behind them. `flow` is the time for what moves by itself, 0 while the city is held still. */
    step(dt: number, camera: THREE.PerspectiveCamera, flow = dt) {
      const safe = ready(), before = at.y, { x: wasX, z: wasZ } = at;
      if (safe) refresh(at.x, at.z);
      // Only traffic that could be reached in this step.
      const transit = buses();
      const fixed = [transit?.solid, stands()?.solid].filter((l) => l !== undefined);
      if (fixed.length > standing) { standing = fixed.length; things.fix(fixed.flat()); }
      things.drive([...[...city.cars, ...(transit?.blocks ?? [])].filter((c) => Math.abs(c.x - at.x) < 18 && Math.abs(c.z - at.z) < 18), ...(parked()?.blocks(at.x, at.z) ?? [])]);
      const hovering = air && pack && rising < 3 && (soaring || at.y - world.floor(at.x, at.y, at.z) > 4), careful = gentle && !driving && !rc, hurry = held.has("fast") && !diving;
      // A key is either down or not, so on foot it only walks until someone asks to run, also while the same key brings them down from a step. In the air it pushes all the way.
      const fore = Number(held.has("up")) - Number(held.has("down")), aside = Number(held.has("right")) - Number(held.has("left")), share = careful && !hovering && !high ? keyShare(fore, aside, held.has("fast")) : 1;
      const ahead = fore * share + forward, side = aside * share + sideways, push = Math.hypot(ahead, side), going = !hovering && !driving && push > LEAST;
      const fast = careful ? footPace(push) : hurry || Math.hypot(sideways, forward) > MOST ? RUN : WALK;
      let floor = at.y;
      if (trip && push > LEAST) finish(false);
      if (roam) { if (safe && dt > 0) tread(dt, roam); }
      else if (aboard) {
        // Whoever drives decides where it goes, and which way everybody looks.
        const h = others?.host(aboard.id);
        if (h) {
          at.set(h.x, h.y, h.z); turn = h.turn;
          alone = Math.max(0, alone - dt);
          if (!phone && !alone) yaw += swing(yaw, turn - Math.PI) * Math.min(1, dt * 3.5);
        }
        floor = world.floor(at.x, at.y, at.z);
        who.length = 0;
      }
      else if (rc && safe && dt > 0) {
        rc.step(dt, fore * (held.has("fast") ? 1 : CRUISE) + forward, side);
        at.copy(rc.at); turn = rc.facing();
        // The view swings behind it, but not while it flies or backs up, and it doesn't shake with every wave.
        alone = Math.max(0, alone - dt);
        if (!phone && !alone && !rc.flown() && rc.pace() > 0.5) yaw += swing(yaw, turn - Math.PI) * Math.min(1, dt * 3);
        floor = world.floor(at.x, at.y, at.z);
        avatar.hover(false, true, 0, 0, 0);
        avatar.play("idle");
        poseAvatar(dt);
        who.length = 0;
        who.push({ x: at.x, y: at.y, z: at.z, r: 0.3 }, { ...rc.stands.at, r: RADIUS });
      }
      else if (trip && dt > 0) {
        glide(dt);
        floor = world.floor(at.x, at.y, at.z);
        avatar.hover(!driving, !driving, 0, Math.min(1, pace / 85), 1);
        if (driving) poseCar(dt, floor, true, false, 0); else avatar.fly(0, at.y - floor);
        poseAvatar(dt);
        who.length = 0;
      } else if (safe && dt > 0) {
        // A ride that a wall has stopped builds up its speed again.
        onward = heldFor(driving && !hovering && drive.along(turn) < 5 ? Math.min(onward, 0.5) : onward, ahead > (careful ? STRAIGHT : 0.5), dt);
        const rush = rushOf(onward), gear = gearOf(onward);
        const way = Math.atan2(-Math.sin(yaw) * ahead + Math.cos(yaw) * side, -Math.cos(yaw) * ahead - Math.sin(yaw) * side), walks = careful && !hovering && !air;
        // Everybody starts from a standstill, and stops after a step or two.
        if (walks) ({ pace, turn, spin } = footOf({ pace, turn, spin }, going ? { pace: fast * gear, way } : null, dt));
        else {
          spin = 0;
          if (going) turn += swing(turn, way) * Math.min(1, dt * 12);
          // In the air they stop right away. Jumping higher in the middle of a flight doesn't slow it down, but all of that speed only goes ahead, never to the side or back.
          if (careful && !hovering) pace = !going ? 0 : rising <= 0 || ahead < Math.abs(side) || pace < fast * gear ? Math.max(0, pace + (fast * gear - pace) * Math.min(1, dt * 5)) : pace;
        }
        const run = careful ? pace : fast * (1 + (ON_FOOT - 1) * rush) * gear;
        if (going || (walks && pace)) {
          // On foot they go where their body points.
          const to = walks ? turn : way;
          // Small steps, so nobody runs through a wall when the computer is slow.
          const n = Math.ceil((run * dt) / 0.25);
          for (let i = 0; i < n; i++) { at.x += (Math.sin(to) * run * dt) / n; at.z += (Math.cos(to) * run * dt) / n; world.push(at, RADIUS, TALL); }
          at.x = Math.max(-reach, Math.min(reach, at.x)); at.z = Math.max(-reach, Math.min(reach, at.z));
        }
        const boost = driving && !hovering && !diving && held.has("fast") && ahead > 0;
        if (driving && !hovering) { const was = turn; turn = drive.step(at, turn, dt, { gas: Math.max(-1, Math.min(1, ahead)), steer: Math.max(-1, Math.min(1, side)), boost, air, rush, gear }); swerve(turn - was); }
        if (hovering && !soaring) pace = driving ? drive.along(turn) : push > LEAST ? run : 0;
        soaring = hovering;
        if (hovering) {
          // Left and right turn, forward flies, and with neither it stays where it is.
          const { ahead: to, sink } = hoverOf(careful ? soft(ahead) : Math.max(-1, Math.min(1, ahead))), boost = (1 + (FLYING - 1) * rush) * gearOf(onward, true);
          pace += ((careful ? airPace(to, at.y - world.ground(at.x, at.z), boost) : to * boost) - pace) * Math.min(1, dt * (careful && !ahead ? 5 : 2.5));
          const across = phone ? side * fast * dt : 0;
          if (!phone) yaw -= (careful ? soft(side) : side) * 1.1 * dt;
          const off = yaw + Math.PI - turn, [dx, dz] = turned(across, -pace * dt, yaw), n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25));
          turn += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 6);
          if (!diving) rising += (-sink - rising) * Math.min(1, dt * 5);
          for (let i = 0; i < n; i++) { at.x += dx / n; at.z += dz / n; if (driving) drive.settle(at, turn); else world.push(at, RADIUS, TALL); }
          // The car keeps this speed when it stops hovering.
          if (driving) drive.set(pace, turn);
          at.x = Math.max(-reach, Math.min(reach, at.x)); at.z = Math.max(-reach, Math.min(reach, at.z));
        }
        // A car can leave the edge of the map only as far as people can.
        if (driving) { at.x = Math.max(-reach, Math.min(reach, at.x)); at.z = Math.max(-reach, Math.min(reach, at.z)); }
        // Rising takes the most power, and coming down fast almost none.
        avatar.hover(hovering && !driving, (carry || (pack && air)) && !driving, side, Math.min(1, pace / 85), !pack ? 0 : diving ? 0.2 : rising > 3 ? 1.2 : 0.7 + 0.3 * Math.min(1, Math.abs(pace) / 85));
        floor = driving ? drive.floor(at, turn) : world.floor(at.x, at.y, at.z);
        // Small drops, such as a slope, are walked down instead of fallen.
        if (!air && at.y > floor + 0.5) { air = true; from = at.y; jumps = 0; speed = 1; }
        if (air) { if (diving) rising = diveOf(rising, dt, ceilingOf(highest, from)); else if (!hovering) rising -= FALL * dt; at.y = liftOf(at.y, rising, floor, dt); if (rising <= 0 && at.y <= floor) { at.y = floor; air = false; if (driving) car!.land(-rising); else if (!going) avatar.land(); if (pack) { pack = false; say(); } } } else at.y = floor;
        if (!air) rising = 0;
        // Under a hill, the roof of the tunnel stops them.
        const bore = tunnels.length ? tunnelLevel(tunnels, at.x, before, at.z, 0) : null;
        if (bore !== null && at.y > bore + CLEARANCE - TALL) { at.y = bore + CLEARANCE - TALL; rising = Math.min(0, rising); }
        const up = air && (high || at.y - floor > 8);
        if (up !== high || (diving && !air)) { high = up; diving &&= air; say(); }
        if (driving) {
          poseCar(dt, floor, hovering, boost, hovering ? -side * 0.4 : drive.wheel, ahead > 0);
          // The view swings behind the car, unless someone has just looked around.
          alone = Math.max(0, alone - dt);
          if (!phone && !hovering && !alone && drive.along(turn) > 3) yaw += swing(yaw, turn - Math.PI) * Math.min(1, dt * 3.5);
        } else if (air) avatar.fly(rising / speed, at.y - floor);
        // A wall that holds them up slows their steps down too, and someone who lands while flying backward takes none.
        else if (careful) avatar.go(Math.min(Math.max(0, pace), Math.hypot(at.x - wasX, at.z - wasZ) / dt), going ? fast : 0, spin);
        else if (going) avatar.play("run", (fast === RUN ? 1.8 : 1.1) + 0.7 * rush, (fast === RUN ? 0.16 : -0.1) + 0.12 * rush);
        else avatar.play("idle");
        poseAvatar(dt);
        // Cars see the person, or the whole length of the car.
        who.length = 0;
        for (const o of driving ? drive.ends : [0]) who.push({ x: at.x + Math.sin(turn) * o, y: at.y, z: at.z + Math.cos(turn) * o, r: driving ? drive.radius : RADIUS });
        // A car that comes too close pushes, and nobody stands inside one.
        if (!going && !driving) world.push(at, RADIUS, TALL);
        else if (driving && Math.abs(drive.along(turn)) < 0.5) drive.settle(at, turn);
      } else {
        // A newly transferred frame must place the ride without simulating
        // another collision or a step down onto the receiving deck.
        if (driving) poseCar(0, drive.floor(at, turn), hovering, false, drive.wheel);
        poseAvatar(0);
      }
      if (dt > 0) swift += (Math.min(1000, Math.hypot(at.x - wasX, at.z - wasZ) / dt) - swift) * Math.min(1, dt * 4);
      streets.follow(at.x, at.z);
      posts.follow(at.x, at.z, flow);
      shops?.follow(renderer, at.x, at.z, street ? contact : undefined);
      lens = camera;
      lamp.step((driving && !car!.seat) || Boolean(rc));
      if (roam) {
        unseen();
        others?.step(dt, at, camera);
        return aim.set(at.x, at.y + EYES, at.z);
      }

      const sitting = driving || Boolean(aboard);
      /** What this person takes others along on, and their own body while someone takes them along. */
      const mine: Host = { x: at.x, y: at.y, z: at.z, turn, air, speed: swift, seats: driving ? car!.seats : undefined, sit: driving ? car!.along ?? car!.sit : undefined }, guest = aboard && { body: avatar, on: aboard.id, seat: aboard.seat };
      if (rc) rc.look(aim);
      else aim.set(at.x, at.y + (sitting ? (driving && drive.cycling ? 1.02 : 1.3) : EYES), at.z);
      // High up, the camera moves back and looks down a little, to show the city.
      above += (Math.min(3, Math.max(0, at.y - floor) / 25) - above) * Math.min(1, dt * 5);
      if (own || phone) {
        unseen();
        // Nor do they see what they ride, and the air or the sparks that it leaves behind.
        avatar.jets.visible = false;
        if (car) car.group.visible = car.jets.visible = false;
        // Whoever drives the small car sees with the eyes they have, and not with those of the car.
        if (rc) { rc.group.visible = false; aim.copy(rc.stands.at).y += EYES; }
        camera.position.copy(aim);
        // Straight on from the camera that stands behind them, or as the phone is held, which may lie on its side.
        if (phone) camera.quaternion.setFromAxisAngle(UP, phone.veer).multiply(phone.now.slerp(phone.turn, steady(dt)));
        else camera.quaternion.setFromEuler(new THREE.Euler(-pitch, yaw, 0, "YXZ"));
        aim.add(eye.set(0, 0, -5).applyQuaternion(camera.quaternion));
        // A wall can be right in front of their eyes, however high up they are.
        focus(camera, world.near(at.x, at.z, 4).length ? 0.25 : Math.min(2, Math.max(0.25, (at.y - floor) * 0.3)));
        others?.step(dt, at, camera, mine, guest);
        return aim;
      }
      close += (Number(hovering) - close) * Math.min(1, dt * 2);
      const far = rc?.far() ?? ((driving && drive.cycling ? 6.2 : sitting ? 7.4 + (driving ? Math.max(0, drive.along(turn)) * 0.022 : 0) : BACK) + 5 * Math.sqrt(above)) * (1 - 0.4 * close), usual = Math.min(1.2, pitch + above * 0.12);
      // Crowns that begin low would fill the picture of someone on foot. Whoever drives or flies is past them at once.
      const leaves = sitting || rc || soaring ? null : behind(aim, yaw, usual, far);
      duck += ((leaves?.duck ?? 0) - duck) * Math.min(1, dt * 6);
      const ducks = duck > 0.01, back = backOf({ angle: yaw, rise: usual - duck });
      let walls = !leaves || ducks ? roomBehind(aim, back, far) : leaves.walls;
      // The view of someone on foot is high enough to look over most hedges, unless it ducks. Behind the small car, one would fill the picture.
      const least = rc?.closest ?? 0;
      if (least) walls = things.behind(aim, back, walls);
      let room = Math.min(walls, leaves?.far ?? far, ducks ? things.behind(aim, back, walls) : far);
      // The camera stops at the inside of a tunnel wall unless the ray goes out a portal.
      const tunnel = tunnels.length ? tunnelAt(tunnels, aim.x, aim.y, aim.z, 0) : null;
      if (tunnel) {
        const across = back.x * tunnel.dz - back.z * tunnel.dx;
        if (Math.abs(across) > 1e-9) {
          const distance = (Math.sign(across) * (tunnel.half - WALL_HALF) - tunnel.side) / across;
          const along = tunnel.along + distance * (back.x * tunnel.dx + back.z * tunnel.dz);
          if (distance >= 0 && along >= 0 && along <= tunnel.length) {
            const inside = Math.max(0.05, distance - 0.35);
            room = Math.min(room, inside); walls = Math.min(walls, inside);
            away = Math.min(away, inside);
          }
        }
      }
      away = easeTo(away, room, walls, dt);
      // With no room behind, the person would fill the view.
      avatar.group.visible = rc ? Math.hypot(at.x + back.x * away - rc.stands.at.x, at.z + back.z * away - rc.stands.at.z) > 0.7 : (!driving || Boolean(car?.seat)) && away > SEEN;
      if (car) car.group.visible = driving && away > (drive.cycling ? 1.5 : 3);
      eye.copy(aim).addScaledVector(back, away);
      // Where there is no room to go back, it goes up instead and looks down.
      if (away < least) eye.y += Math.sqrt(least ** 2 - away ** 2);
      const level = tunnels.length ? tunnelLevel(tunnels, eye.x, at.y, eye.z) : null;
      // Out of tunnels, hills and roofs stay out of the way.
      let near = Math.max(0.3, (away - 5) * 0.5);
      if (level === null) near = clearSight(aim, eye, under(aim), near);
      else eye.y = Math.max(level + 0.3, Math.min(eye.y, level + CLEARANCE - 0.3));
      camera.position.copy(eye);
      camera.lookAt(aim);
      // High up nothing is close, and distant buildings would flicker.
      focus(camera, near);
      others?.step(dt, at, camera, mine, guest);
      head.set(at.x, at.y + aboveHead(now), at.z);
      head.y += label.step(head, eye, away > SEEN, fits(camera));
      bubble.step(dt, head, eye);
      return aim;
    },
    leave() { if (gone) return; finish(false); gone = true; moving++; asked++; city.obey(null); others?.dispose(); bubble.dispose(); label.dispose(); lamp.dispose(); avatar.dispose(); car?.dispose(); rc?.dispose(); streets.dispose(); posts.dispose(); shops?.dispose(); },
  };
}

/** How far along a ray a building's nearest wall is. */
function distanceTo(ray: THREE.Ray, s: Solid) {
  const { origin: o, direction: d } = ray;
  let near = Infinity;
  s.ring.forEach((a, i) => {
    const b = s.ring[(i + 1) % s.ring.length], ex = b.x - a.x, ez = a.y - b.y, det = d.x * ez - d.z * ex;
    if (Math.abs(det) < 1e-9) return;
    const wx = a.x - o.x, wz = -a.y - o.z, k = (wx * ez - wz * ex) / det, along = (wx * d.z - wz * d.x) / det;
    if (k > 0 && along >= 0 && along <= 1) near = Math.min(near, k);
  });
  return near;
}
