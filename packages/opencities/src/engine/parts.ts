import * as THREE from "three";
import { cornersOf } from "./corners.ts";
import { CONTRIBUTED, isBare, ROOFS as ROOF } from "./data.ts";
import { areaOf, BAY, facadeOf, pairs, rollOf } from "./facades.ts";
import { footing, type Ground } from "./hills.ts";
import { FACADE, PORCH } from "./shaders.ts";

/** One real section of a building, as OpenStreetMap or a contributor describes it. Heights are half meters. */
export type Part = [top: number, base: number, roof: number, rise: number, turn: number, look: number, wall: string, roofColor: string, group: number, id: string | 0, ...ring: number[]];
/** A wall whose windows are known: its two corners in half meters as its section has them, and what it is made of, where 1 is brick, 2 plaster and 3 unknown. Then its color, where that isn't the one of its building. Then five numbers for each window or door: how far it is from the first corner, how high its lower edge is above the foot of the building, how wide and how high it is, all in decimeters, and what it is: 1 for a front door, 2 for a shop window, 3 for a garage gate, and 4, 5 or 6 for a front door whose leaf is known to be bright, medium or dark. */
export type Front = [ax: number, ay: number, bx: number, by: number, made: number, color: string, ...holes: number[]];
/** Which side of an outline a known wall is, by its first corner, or -1. Outline and wall are both in half meters. */
export const sideOf = (ring: number[], [ax, ay, bx, by]: Front) => { for (let i = 0; i < ring.length; i += 2) if (ring[i] === ax && ring[i + 1] === ay && ring[(i + 2) % ring.length] === bx && ring[(i + 3) % ring.length] === by) return i / 2; return -1; };
type Under = { foot: number; rise: number };
/** Whether an opening of this kind is a front door. */
export const isDoor = (kind: number) => kind === 1 || kind > 3;
/** Every window and door of a known wall from `a` to `b`: where it starts and ends, how high its lower edge is over the foot of the building, how tall it is, its number and its kind. `lift` is how much higher the building starts where the ground slopes, and `upTo` how high the wall goes. */
function* holesOn([, , , , , , ...holes]: Front, a: THREE.Vector2, b: THREE.Vector2, { foot, rise: lift }: Under, ground: Ground, upTo: (p: THREE.Vector2) => number) {
  const len = a.distanceTo(b), at = (m: number) => a.clone().lerp(b, m / len);
  for (let i = 0; i < holes.length; i += 5) {
    const [left, low, wide, high] = holes.slice(i, i + 4).map((v) => v / 10), kind = holes[i + 4], door = isDoor(kind), p = at(Math.max(0.05, left)), q = at(Math.min(len - 0.05, left + wide)), beside = () => [p, q].map((s) => ground(s.x, -s.y) - foot);
    // What starts at the foot of the building goes down to the ground in front of it, where that falls away. A front door keeps its height instead: it stands on the ground, or on a few steps up to the floor of the building. It never reaches into the window above it.
    const usual = door ? Math.min(doorstep(Math.max(...beside()), lift + low, rollOf(holes[i], 7)), lift + lowestOver(holes, i) - high) : lift + low, start = !door && low < 0.3 ? low + Math.min(lift, ...beside()) : usual, room = Math.min(usual + high, upTo(p) - 0.1, upTo(q) - 0.1) - start;
    if (p.distanceTo(q) > 0.3 && room > 0.3) yield [p, q, start, room, i / 5, kind] as const;
  }
}
/** How high there is room over an opening before the next one and its sill, in meters above the foot of the building. */
function lowestOver(holes: number[], i: number) {
  let room = Infinity;
  for (let j = 0; j < holes.length; j += 5) if (holes[j + 1] >= holes[i + 1] + holes[i + 3] && holes[j] < holes[i] + holes[i + 2] && holes[i] < holes[j] + holes[j + 2]) room = Math.min(room, holes[j + 1] / 10 - 0.08);
  return room;
}
/** How high a front door stands: on the floor of its building, if that is a few steps above the ground, and otherwise on the ground itself, every other one with a step before it. */
const doorstep = (ground: number, floor: number, roll: number) => (floor - ground > 0.75 ? ground : Math.max(floor, ground)) + (Math.abs(floor - ground) < 0.08 && roll < 0.5 ? 0.14 : 0);
/** The six corners of one window or door on a wall from `p` to `q`, on its own, and what the shader hears about it. `nz` and `nx` say which way the wall faces. Its height in decimeters goes with what is known about the building, and 200 more makes it a shop window, 300 a garage gate, and 400 or more a front door. It can go up to 999, because `compact` has room for no more. The others have a sill under them. */
function holeOf([nx, nz]: number[], [seed, kind]: readonly number[], p: THREE.Vector2, q: THREE.Vector2, low: number, tall: number, nth: number, door = 0): Face {
  const tenths = Math.min(99, Math.floor(tall * 10 + 1e-6)), edge = low + tenths / 10, foot = door > 2 ? low : low - 0.06, about: About = [seed, kind + 4 * (tenths + 100 * door), FACADE.glass, withParapet(edge)];
  const out = (s: THREE.Vector2) => [s.x + nx * 0.04, s.y - nz * 0.04], [a, b] = [out(p), out(q)];
  return { n: [nx, 0, nz], about, corners: [[...a, foot, nth], [...b, foot, nth + 1], [...b, edge, nth + 1], [...a, foot, nth], [...b, edge, nth + 1], [...a, edge, nth]] };
}
type About = [seed: number, known: number, facade: number, height: number];
/** Corners of triangles that share a side of the building or of something on it: which way it faces, what the shader hears about it, and where each corner is: east, north, up and along the wall. */
type Face = { n: [number, number, number]; about: About; corners: number[][] };
/** Everything that a known wall from `a` to `b` shows, apart from the wall itself: its windows and doors, and what stands out from it at a front door. */
export function* openingsOf(front: Front, a: THREE.Vector2, b: THREE.Vector2, about: readonly number[], under: Under, ground: Ground, upTo: (p: THREE.Vector2) => number): Generator<Face> {
  const len = a.distanceTo(b), n = [(b.y - a.y) / len, (b.x - a.x) / len], all = [...holesOn(front, a, b, under, ground, upTo)];
  for (const [p, q, low, tall, nth, kind] of all) {
    if (!isDoor(kind)) { yield holeOf(n, about, p, q, low, tall, nth, kind); continue; }
    // About two in five of the doors that were seen are bright and one in three is medium, so the others are too.
    const roll = (salt: number) => rollOf(about[0] + nth, salt), leaf = kind > 1 ? kind : roll(4) < 0.4 ? 4 : roll(4) < 0.73 ? 5 : 6, edge = low + tall, from = p.distanceTo(a), to = q.distanceTo(a);
    // Between two doors side by side, what belongs to each ends halfway.
    const past = (most: number, side: 1 | -1) => all.reduce((room, [c, d, , , , other]) => { const gap = side > 0 ? c.distanceTo(a) - to : from - d.distanceTo(a); return isDoor(other) && gap >= 0 ? Math.min(room, gap / 2) : room; }, most), sides = (most: number) => [past(most, -1), past(most, 1)] as const;
    // Nobody knows which doors have a small roof. Every other house has them, all of one color, where it is low and has room for them.
    const roofed = rollOf(about[0], 5) < 0.5 && to - from < 1.9 && Math.min(upTo(p), upTo(q)) > edge + 0.5 && upTo(p) < 12 && !all.some(([c, d, under, high]) => under < edge + 0.4 && under + high > edge && c.distanceTo(a) < to + 0.2 && d.distanceTo(a) > from - 0.2);
    yield holeOf(n, about, p, q, low, tall, nth, leaf + (roofed ? 3 : 0));
    const drop = low + under.foot - Math.min(...[p, q].map((s) => ground(s.x + n[0] * 0.5, -s.y + n[1] * 0.5))), steps = drop > 0.05 ? Math.min(6, Math.ceil(drop / 0.19)) : 0;
    // Each step stands on the one below it, and the lowest reaches into the ground.
    for (let i = 0; i < steps; i++) yield* boxOn(p, q, n, about, 1, sides(0.12), 0.5 + 0.3 * (steps - 1 - i), low - drop + (i ? (drop * i) / steps : -0.2), low - drop + (drop * (i + 1)) / steps);
    if (roofed) yield* boxOn(p, q, n, about, rollOf(about[0], 6) < 0.7 ? 2 : 3, sides(0.22), PORCH.out, edge + PORCH.over, edge + PORCH.over + 0.1, 0.05);
  }
}
/** A box in front of a wall, from `before` in front of `p` to `after` past `q`, and as deep as `out`, where it may lean down. `what` says to the shader what it is. */
function* boxOn(p: THREE.Vector2, q: THREE.Vector2, [nx, nz]: number[], [seed, known]: readonly number[], what: number, [before, after]: readonly [number, number], out: number, low: number, high: number, lean = 0): Generator<Face> {
  const e = q.clone().sub(p).normalize(), about: About = [seed, known + 4 * what, FACADE.plain, 3], at = (s: THREE.Vector2, along: number, off: number) => [s.x + e.x * along + nx * off, s.y + e.y * along - nz * off], [a, b, c, d] = [at(p, -before, out), at(q, after, out), at(q, after, 0), at(p, -before, 0)];
  const face = (n: Face["n"], ...four: number[][]) => ({ n, about, corners: [0, 1, 2, 0, 2, 3].map((i) => [...four[i], 0]) }), up = (s: number[]) => [...s, s === a || s === b ? high - lean : high], down = (s: number[]) => [...s, s === a || s === b ? low - lean : low];
  yield face([nx, 0, nz], down(a), down(b), up(b), up(a));
  yield face([e.x, 0, -e.y], down(b), down(c), up(c), up(b));
  yield face([-e.x, 0, e.y], down(d), down(a), up(a), up(d));
  yield face([0, 1, 0], up(a), up(b), up(c), up(d));
  if (lean) yield face([0, -1, 0], down(d), down(c), down(b), down(a));
}
/** How tall the shader takes a pane to be that stands alone and ends at `edge`, because it takes the parapet off again. */
const withParapet = (edge: number) => edge + (edge > 5.8 ? 1.2 : 0.3);
/** Moves the chosen sides of an outline inward, or outward when `by` is below 0. Null when it is too narrow for that. */
export function setBack(ring: THREE.Vector2[], free: boolean[], by: number) {
  const n = ring.length, sides = ring.map((a, i) => { const d = ring[(i + 1) % n].clone().sub(a).normalize(), k = free[i] ? by : 0; return { d, p: new THREE.Vector2(a.x - d.y * k, a.y + d.x * k) }; });
  const deck = ring.map((a, i) => {
    const s = sides[(i + n - 1) % n], t = sides[i], turn = s.d.cross(t.d);
    // Where two sides run on in one line, the corner just moves with them.
    if (Math.abs(turn) < 0.12) return t.p.clone();
    const k = t.p.clone().sub(s.p).cross(t.d) / turn, q = s.p.clone().addScaledVector(s.d, k);
    return q.distanceTo(a) > Math.abs(by) * 4 ? t.p.clone() : q;
  });
  // A side that turned around means two slopes met, so that corner stays where it was.
  for (let again = 0; again < 3; again++) deck.forEach((q, i) => { const j = (i + 1) % n; if (deck[j].clone().sub(q).dot(sides[i].d) < -0.05) { deck[i] = ring[i].clone(); deck[j] = ring[j].clone(); } });
  return THREE.ShapeUtils.area(deck) < THREE.ShapeUtils.area(ring) * 0.3 ? null : deck;
}
const LOOKS = [null, FACADE.glass, FACADE.ribbon, FACADE.plain, FACADE.punched, FACADE.lit, FACADE.brick];

/** Gives small, simple, low buildings a pitched tile roof. Typical of the place, not recorded for each building. */
export function pitched(buildings: [id: string | 0, height: number, ...ring: number[]][], tiles: string[]) {
  const flat: typeof buildings = [], tiled: Part[] = [];
  buildings.forEach((b, index) => {
    const [id, height, ...numbers] = b, ring = pairs(numbers), area = areaOf(ring);
    let long = 0, along = new THREE.Vector2(1, 0);
    ring.forEach((a, i) => { const d = ring[(i + 1) % ring.length].clone().sub(a), l = d.length(); if (l > long) [long, along] = [l, d.divideScalar(l)]; });
    const span = (axis: THREE.Vector2) => { const at = ring.map((p) => p.dot(axis)); return Math.max(...at) - Math.min(...at); };
    const [l, w] = [span(along), span(new THREE.Vector2(-along.y, along.x))], narrow = Math.min(l, w);
    // A ridge only fits an outline close to a rectangle.
    if (height > 20 || area > 1100 || narrow > 26 || area < l * w * 0.78 || rollOf(index, 7) > 0.85) return void flat.push(b);
    const rise = Math.round(Math.min(3.4, narrow * 0.2) * 2);
    tiled.push([height + rise, 0, ROOF.pointed, rise, 0, 0, "", tiles[Math.floor(rollOf(index, 8) * tiles.length)], 100_000 + index, id, ...numbers]);
  });
  return { flat, tiled };
}

/** Whether a spot lies inside an outline. */
const within = (p: THREE.Vector2, ring: THREE.Vector2[]) => { let on = false; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) on = !on; }); return on; };

type Spot = readonly [x: number, y: number, up: number];

/** Real setbacks, tapers, domes and spires, in their real colors where someone recorded them. */
export function partGeometry(parts: Part[], known: (id: string | 0) => number, ground: Ground, glass?: number, rest: Part[] = [], fronts: Record<string, Front[]> = {}) {
  const all = cornersOf({ position: 3, normal: 3, aWall: 2, aBuild: 4, aPaint: 3 });
  const tops = new Map<number, number>();
  // `rest` holds the rest of the same buildings, when that is already drawn. They share its footing.
  const whole = rest.length ? [...rest, ...parts] : parts;
  for (const p of whole) tops.set(p[8], Math.max(tops.get(p[8]) ?? 0, p[0] / 2));

  // Sections of one building share its footing, or they would step apart on a slope.
  const outlines = new Map<number, THREE.Vector2[]>(), feet = new Map<number, ReturnType<typeof footing>>(), areas = new Map<number, number>();
  // Adds the ground a section stands on to its building, and its square meters.
  const stand = (p: Part) => { const ring = pairs(p.slice(10) as number[]); outlines.set(p[8], [...(outlines.get(p[8]) ?? []), ...ring]); areas.set(p[8], (areas.get(p[8]) ?? 0) + areaOf(ring)); };
  // Contributed towers don't count, so adding one never moves the building.
  for (const p of whole) if (p[8] < CONTRIBUTED || !p[1]) stand(p);
  for (const p of whole) if (!outlines.has(p[8])) stand(p);
  for (const [group, ring] of outlines) feet.set(group, footing(ground, ring));
  // The other sections of a house, where a roof has no room to reach past its wall.
  const beside = new Map<number, { ring: THREE.Vector2[]; top: number }[]>();
  for (const p of whole) if (p[8] < CONTRIBUTED) { const own = { ring: pairs(p.slice(10) as number[]), top: p[0] / 2 }, all = beside.get(p[8]); if (all) all.push(own); else beside.set(p[8], [own]); }

  for (const [top2, base2, roof, rise2, turn, look, wallColor, roofColor, group, id, ...flat] of parts) {
    const { foot, rise: lift } = feet.get(group)!;
    const ring = pairs(flat), top = top2 / 2 + lift, base = base2 ? base2 / 2 + lift : 0, rise = rise2 / 2, eaves = top - rise;
    // Nobody recorded glass, so anything short of a tower, or with a wall color, gets windows in a wall. Pyramid towers have tall piers.
    const guess = facadeOf(tops.get(group)!, areas.get(group)!, rollOf(group, 5), glass), likely = rise > 60 ? FACADE.piers : guess !== FACADE.glass ? guess : tops.get(group)! < 80 ? FACADE.punched : wallColor ? FACADE.piers : guess;
    const facade = LOOKS[look] ?? likely, bare = isBare(look);
    const kind = known(id);
    // A single window pane is glass up to its top edge, and has its own lights after dark instead of sharing them with its whole floor.
    const [x0, x1, y0, y1] = ring.reduce(([a, b, d, e], p) => [Math.min(a, p.x), Math.max(b, p.x), Math.min(d, p.y), Math.max(e, p.y)], [1e9, -1e9, 1e9, -1e9]);
    const single = facade === FACADE.glass && Math.hypot(x1 - x0, y1 - y0) < 2.5 && top - base < 3.5;
    // Floors are counted up to the gutter, because no window fits where a roof cuts through it.
    const pitch = roof === ROOF.pointed || roof === ROOF.gable || roof === ROOF.slope, seed = (group * 7.31) % 97, drawn = [seed, kind, facade, single ? withParapet(top) : pitch && rise <= 12 ? Math.max(eaves, 2) : top];
    const rgb = (c: string) => (c ? new THREE.Color(c).toArray() : [-1, -1, -1]);
    const wallPaint = rgb(wallColor), roofPaint = roofColor ? rgb(roofColor) : roof ? wallPaint : [-1, -1, -1];
    const put = ([x, y, up]: Spot, n: number[], u: number, v: number, color: number[], back?: number, about = drawn) => all.put(x, up + foot, -y, n[0], n[1], n[2], u, v, about, color, back);
    const c = ring.reduce((m, p) => m.add(p), new THREE.Vector2()).divideScalar(ring.length);

    /** A sloping face. A steep one on a tall building is really a wall, so it has windows. `low` and `peak` are where its slope starts and ends, so its tiles lie in rows between a gutter and a ridge. */
    const face = (a: Spot, b: Spot, d: Spot, low = 0, peak = low) => {
      const n = new THREE.Vector3(b[0] - a[0], b[2] - a[2], a[1] - b[1]).cross(new THREE.Vector3(d[0] - a[0], d[2] - a[2], a[1] - d[1]));
      if (n.lengthSq() < 1e-6) return;
      n.normalize();
      const away = n.x * ((a[0] + b[0] + d[0]) / 3 - c.x) - n.z * ((a[1] + b[1] + d[1]) / 3 - c.y);
      if (Math.abs(n.y) > 0.02 ? n.y < 0 : away < 0) n.negate();
      const steep = n.y < 0.5 && rise > 12 && roof !== ROOF.dome && !bare;
      const side = Math.hypot(n.x, n.z) || 1;
      for (const p of [a, b, d]) put(p, [n.x, n.y, n.z], steep ? (p[0] * -n.z - p[1] * n.x) / side / BAY[facade] : peak > low ? peak - p[2] : 0, steep ? p[2] : peak > low ? low - p[2] - 1 : -1, steep ? wallPaint : roofPaint);
    };
    const cover = (points: THREE.Vector2[], up: (p: THREE.Vector2) => number) => {
      if (points.length < 3) return;
      const ups = points.map(up), low = Math.min(...ups), peak = Math.max(...ups);
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(points, [])) face([points[i].x, points[i].y, ups[i]], [points[j].x, points[j].y, ups[j]], [points[k].x, points[k].y, ups[k]], low, peak);
    };

    // The longest wall sets which way a ridge runs.
    let along = new THREE.Vector2(1, 0), longest = 0;
    ring.forEach((a, i) => { const d = ring[(i + 1) % ring.length].clone().sub(a), l = d.length(); if (l > longest) [longest, along] = [l, d.divideScalar(l)]; });
    const reach = (axis: THREE.Vector2) => { const at = ring.map((p) => p.dot(axis)); return [Math.min(...at), Math.max(...at)]; };
    let across = new THREE.Vector2(-along.y, along.x);
    if ((reach(across)[1] - reach(across)[0] > reach(along)[1] - reach(along)[0]) !== (turn === 1 && roof === ROOF.gable)) [along, across] = [across, along];

    // A pitched roof reaches a little past the walls, except where another section of the house goes on. A contributor's own shape stays as it is.
    const by = Math.min(0.4, Math.sqrt(Math.abs(THREE.ShapeUtils.area(ring))) * 0.05), outer = new Set<THREE.Vector2>();
    const reached = (uphill?: THREE.Vector2) => {
      if (group >= CONTRIBUTED || base2 || rise < 0.8 || rise > 12 || eaves > 25) return ring;
      const others = beside.get(group)!, free = ring.map((a, i) => {
        const b = ring[(i + 1) % ring.length], d = b.clone().sub(a).normalize(), out = new THREE.Vector2(d.y, -d.x), q = a.clone().add(b).multiplyScalar(0.5).addScaledVector(out, 0.6);
        return !(uphill && out.dot(uphill) > 0.3) && !others.some((o) => o.top > eaves - 0.3 && within(q, o.ring));
      });
      const wide = free.includes(true) ? setBack(ring, free, -by) : null;
      wide?.forEach((q, i) => { if (q.distanceTo(ring[i]) > 0.02) outer.add(q); });
      return wide ?? ring;
    };
    // A hair lower out there, so it never flickers on the roof of the house next door.
    const sink = (p: THREE.Vector2) => (outer.has(p) ? 0.06 : 0);

    let outline = ring;
    let upTo: (p: THREE.Vector2) => number = () => eaves, from: (p: THREE.Vector2) => number = () => base;
    if (roof === ROOF.slope || roof === ROOF.board) {
      const bearing = (turn * Math.PI) / 180, down = new THREE.Vector2(Math.sin(bearing), Math.cos(bearing)), [low, high] = reach(down);
      upTo = (p) => eaves + (rise * (high - p.dot(down))) / (high - low || 1);
      cover(reached(down.clone().negate()), (p) => upTo(p) - sink(p));
      // A board is as thick everywhere as at its lower end, so its underside slopes too.
      if (roof === ROOF.board) from = (p) => upTo(p) - eaves + base;
    } else if (roof === ROOF.gable) {
      const [low, high] = reach(across), ridge = (low + high) / 2, half = (high - low) / 2 || 1, off = (p: THREE.Vector2) => p.dot(across) - ridge;
      upTo = (p) => eaves + rise * (1 - Math.abs(off(p)) / half);
      // Split the outline where the ridge crosses it, so both slopes stay flat.
      const split = (list: THREE.Vector2[]) => list.flatMap((a, i) => { const b = list[(i + 1) % list.length], p = off(a), q = off(b); if (p * q >= -1e-6) return [a]; const c = a.clone().lerp(b, p / (p - q)); if (outer.has(a) && outer.has(b)) outer.add(c); return [a, c]; });
      outline = split(ring);
      const wide = split(reached());
      for (const s of [1, -1]) cover(wide.filter((p) => off(p) * s > -1e-3), (p) => upTo(p) - sink(p));
    } else if (roof === ROOF.pointed) {
      const [l0, l1] = reach(along), [w0, w1] = reach(across), long = (l1 - l0) / 2, wide = (w1 - w0) / 2, ridge = long > wide * 1.4 ? long - wide : 0;
      const tip = (p: THREE.Vector2): Spot => {
        if (!ridge) return [c.x, c.y, top];
        const q = along.clone().multiplyScalar((l0 + l1) / 2 + Math.max(-ridge, Math.min(ridge, p.dot(along) - (l0 + l1) / 2))).add(across.clone().multiplyScalar((w0 + w1) / 2));
        return [q.x, q.y, top];
      };
      const over = reached(), fall = 0.06 + (by * rise) / (Math.min(long, wide) || 1), low = (p: THREE.Vector2) => (outer.has(p) ? eaves - fall : eaves), least = Math.min(...over.map(low));
      ring.forEach((p, i) => { const j = (i + 1) % ring.length, [a, b] = [over[i], over[j]], ta = tip(p), tb = tip(ring[j]); face([a.x, a.y, low(a)], [b.x, b.y, low(b)], tb, least, top); face([a.x, a.y, low(a)], tb, ta, least, top); });
    } else if (roof === ROOF.mansard) {
      // Steep on the sides that face a street or courtyard, with nearly flat metal above. Walls shared with a neighbor go straight up.
      const free = ring.map((_, i) => Math.floor(turn / 2 ** i) % 2 === 0), deck = setBack(ring, free, rise * 0.45);
      if (deck) {
        upTo = () => eaves;
        ring.forEach((a, i) => {
          const j = (i + 1) % ring.length, b = ring[j], p = deck[i], q = deck[j], len = a.distanceTo(b);
          if (len < 0.01) return;
          const out = [(b.y - a.y) / len, 0, (b.x - a.x) / len], n = free[i] ? [out[0] * 0.9, 0.42, out[2] * 0.9] : out;
          // The lowest attic floor has windows, like the walls under it.
          for (const [s, up, u] of [[a, eaves, 0], [b, eaves, len], [q, top, len], [a, eaves, 0], [q, top, len], [p, top, 0]] as const) put([s.x, s.y, up], n, u / BAY[facade], free[i] ? up : -1, roofPaint);
        });
        for (const t of THREE.ShapeUtils.triangulateShape(deck, [])) for (const i of t) put([deck[i].x, deck[i].y, top], [0, 1, 0], 0, -1, roofPaint, ring.length);
      } else {
        upTo = () => top;
        for (const t of THREE.ShapeUtils.triangulateShape(ring, [])) for (const i of t) put([ring[i].x, ring[i].y, top], [0, 1, 0], 0, -1, roofPaint, ring.length);
      }
    } else if (roof === ROOF.dome) {
      const at = (p: THREE.Vector2, k: number): Spot => { const t = (k / 7) * (Math.PI / 2), q = c.clone().lerp(p, Math.cos(t)); return [q.x, q.y, eaves + rise * Math.sin(t)]; };
      for (let k = 0; k < 7; k++) ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; face(at(a, k), at(b, k), at(b, k + 1)); face(at(a, k), at(b, k + 1), at(a, k + 1)); });
    } else {
      // A flat roof sits a little below the top of a wide wall.
      const deck = top - base > 6 && longest > 9 && !bare ? top - 1 : top;
      all.cover(THREE.ShapeUtils.triangulateShape(ring, []), (i) => all.put(ring[i].x, deck + foot, -ring[i].y, 0, 1, 0, 0, -1, drawn, roofPaint, ring.length));
    }

    // People walk under the floors of an arcade and the boards along a roof, so these have a ceiling.
    if (roof === ROOF.arcade || roof === ROOF.board) for (const t of THREE.ShapeUtils.triangulateShape(ring, [])) for (const i of [t[0], t[2], t[1]]) put([ring[i].x, ring[i].y, from(ring[i])], [0, -1, 0], 0, -1, roof === ROOF.board ? wallPaint : [0.62, 0.6, 0.56]);

    const attic = pitch && group < CONTRIBUTED && !base2 && eaves > 2 && (facade === FACADE.punched || facade === FACADE.ribbon || facade === FACADE.piers);
    const show = ({ n, about, corners }: Face, paint = wallPaint) => { for (const [x, y, up, u] of corners) put([x, y, up], n, u, Math.max(0, up), paint, undefined, about); };
    // Where the windows of a wall are known, each stands on it on its own, and the wall itself is drawn without any.
    const usual = { about: drawn, paint: wallPaint, real: false }, own = new Map<THREE.Vector2, typeof usual>();
    for (const wall of (!base2 && fronts[id]) || []) {
      const [, , , , made, color] = wall, i = sideOf(flat, wall);
      if (i < 0) continue;
      const a = ring[i], b = ring[(i + 1) % ring.length], paint = color ? rgb(color) : wallPaint;
      own.set(a, { about: [seed, kind + 4 * made, FACADE.punched, drawn[3]], paint, real: true });
      for (const face of openingsOf(wall, a, b, drawn, { foot, rise: lift }, ground, upTo)) show(face, paint);
    }
    // A ridge cuts a wall in two, and both halves are the same front.
    let front = usual;
    let bays = single ? Math.floor(Math.abs(x0 * 31 + y0 * 17)) % 97 : 0;
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length], len = a.distanceTo(b);
      if (len < 0.01) return;
      const nx = (b.y - a.y) / len, nz = (b.x - a.x) / len, whole = len > BAY[facade] * 1.5, start = whole ? Math.ceil(bays) : bays;
      const to = start + (whole ? Math.round(len / BAY[facade]) : len / BAY[facade]);
      const ha = upTo(a), hb = upTo(b), la = from(a), lb = from(b);
      if (own.size && ring.includes(a)) front = own.get(a) ?? usual;
      const { about, paint } = front;
      const first = all.put(a.x, la + foot, -a.y, nx, 0, nz, start, la, about, paint);
      all.put(b.x, lb + foot, -b.y, nx, 0, nz, to, lb, about, paint);
      const over = all.put(b.x, hb + foot, -b.y, nx, 0, nz, to, hb, about, paint);
      all.again(first);
      all.again(over);
      all.put(a.x, ha + foot, -a.y, nx, 0, nz, start, ha, about, paint);
      bays = to;
      // Windows under the roof, in a gable that is otherwise a bare wall: on each side of the ridge, and further out and up where a large one has room.
      const [crest, side, up, foot2] = ha > hb ? [a, b, ha, hb] : [b, a, hb, ha], fall = (up - foot2) / len;
      if (!attic || front.real || up - foot2 < 2.6 || len < 2.4) return;
      const at = (d: number) => crest.clone().lerp(side, d / len), room = up - fall * 1.5 - 1.5 - foot2;
      for (let sill = foot2 + Math.min(1.1, room), nth = 0; room >= 0.3 && up - fall * 1.5 >= sill + 1.49; sill += 3) for (let d = 0.6; d + 1.2 < len && up - fall * (d + 0.9) >= sill + 1.49; d += 2.8) show(holeOf([nx, nz], drawn, at(d), at(d + 0.9), sill, 1.2, nth++));
    });
  }
  return all.done();
}
