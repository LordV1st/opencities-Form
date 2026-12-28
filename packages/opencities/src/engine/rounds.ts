import * as THREE from "three";
import { COMB, GRIP, JOINTS, ROUND } from "./dustcart-shapes.ts";
import { fleetOf, type Pose } from "./fleet.ts";
import type { Ground } from "./hills.ts";
import { far, finer, inksOf, shapeOf, sidesOf, unevenOn, type Point } from "./ribbon.ts";
import { roadHeight } from "./road-height.ts";
import { BASE, cartAt, emptied, planOf, streetsOf, type Halt, type Job, type Plan, type RoundFile, type Spot } from "./round-plan.ts";
import { haze } from "./trail-shaders.ts";
import type { Body } from "./traffic.ts";

export type { RoundFile } from "./round-plan.ts";
/** What a page wants to see: the streets of each district in a color, or null for those that stay out of sight, the districts that a cart drives through, and the color of the bins that it takes. */
export type Rounds = { file: RoundFile; colors: (string | null)[]; run: number[]; bin: string };
/** What someone tapped: a street in a district, or the cart of one. */
export type RoundTap = { street: string; district: number } | { cart: number };
export type RoundsShown = ReturnType<typeof roundsOf>;
type Host = {
  scene: THREE.Scene; ground: Ground; /** Roads on bridges, in half meters. */ decks: number[][]; /** The city's light, haze, weather and shadows. */ uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>;
  small: boolean; scale: THREE.IUniform<number>; dense: () => number; /** Every cart that is out now, for cars that brake for it. */ bodies: Body[]; still: boolean; wake: () => void;
};

const KINDS = Object.keys(ROUND) as (keyof typeof ROUND)[], kindOf = Object.fromEntries(KINDS.map((k, i) => [k, i])) as Record<keyof typeof ROUND, number>;
/** Meters from the eye within which the crew works and the bins stand at the curb. */
const CREW = 260, CURB = { small: 320, large: 560 };
/** How long the tours take when people see them all from above, in seconds. Within `from` meters they go on as fast as in life, and up to `to` meters they get faster. */
const LASTS = 90, PACE = { from: 90, to: 1800 };
/** Seconds before a halt at which someone joins a cart. */
const JOINS = 6;
/** From how far on the dot over a cart shows, in meters. */
const DOT = [90, 170] as const;
/** The middle of the cart is this far ahead of the middle between its back axles. */
const MIDDLE = BASE - ROUND.cart.axles[0];
/** How far the combs climb and turn to empty a bin, and seconds after which an empty bin is gone from the curb. */
const TIP = { up: 1.07, ahead: 0.32, turn: 2.35 }, GONE = 45;

/** A round mark with a bin on it, which keeps its size on the screen. */
const dotVertex = /* glsl */ `
  uniform float uDense, uShow; uniform vec2 uFrom; varying float vShow;
  ${haze}
  void main() {
    vec4 mv = viewMatrix * vec4(position, 1.0); float d = length(mv.xyz);
    vShow = uShow * smoothstep(uFrom.x, uFrom.y, d);
    gl_Position = projectionMatrix * mv; gl_PointSize = uDense * mix(36.0, 28.0, smoothstep(1500.0, 9000.0, d));
    if (vShow < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const dotFragment = /* glsl */ `
  uniform sampler2D uSign; uniform vec3 uDone; varying float vShow;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0, w = fwidth(r), ink = texture2D(uSign, vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y)).r;
    // The sign is dark on a light color, such as the yellow of the bins for packaging.
    vec3 c = mix(uDone, mix(vec3(1.0), vec3(0.12, 0.13, 0.15), step(0.55, dot(uDone, vec3(0.30, 0.59, 0.11)))), ink);
    gl_FragColor = vec4(mix(c, vec3(1.0), smoothstep(0.84 - w, 0.84 + w, r)), vShow * (1.0 - smoothstep(1.0 - 2.0 * w, 1.0, r)));
  }`;
function signOf() {
  const canvas = Object.assign(document.createElement("canvas"), { width: 128, height: 128 }), g = canvas.getContext("2d")!;
  g.fillStyle = "#000000"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#ffffff";
  g.beginPath(); g.moveTo(43, 50); g.lineTo(85, 50); g.lineTo(80, 96); g.lineTo(48, 96); g.fill();
  g.beginPath(); g.moveTo(37, 45); g.lineTo(43, 34); g.lineTo(86, 38); g.lineTo(91, 45); g.fill();
  g.beginPath(); g.arc(79, 96, 8, 0, 2 * Math.PI); g.fill();
  return new THREE.CanvasTexture(canvas);
}

const { sin, cos, PI, min, max, hypot, atan2 } = Math;
const ease = (t: number) => { const k = min(1, max(0, t)); return k * k * (3 - 2 * k); }, mix = (a: number, b: number, t: number) => a + (b - a) * t, swing = (a: number, b: number, t: number) => a + atan2(sin(b - a), cos(b - a)) * t;
const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
type Triple = [number, number, number];
const PLAIN: Triple = [1, 1, 1], CAPS: [Triple, Triple] = [rgb("#e2691c").toArray() as Triple, rgb("#2f3b52").toArray() as Triple];
/** Someone or something on the ground: east, north, and which way it looks, from north to the east. */
type Place = { x: number; y: number; turn: number };

/** How the lift stands, from 0 when it takes a bin to 1 when it sets it down: it climbs, turns the bin over, shakes it twice, and comes back. */
export function liftAt(u: number) {
  const k = u < 0.36 ? ease(u / 0.36) : u < 0.64 ? 1 : 1 - ease((u - 0.64) / 0.36), shake = u > 0.4 && u < 0.62 ? 0.07 * sin(((u - 0.4) / 0.22) * 4 * PI) : 0;
  return { up: COMB.up + TIP.up * ease(k * 1.5), back: COMB.back + TIP.ahead * k, turn: TIP.turn * ease((k - 0.18) / 0.82) + shake, lid: 1.45 * ease((k - 0.45) / 0.45) };
}

/** The tours of the dustcarts through their districts. A street turns into the color of the bins once they have been emptied there. */
export function roundsOf({ scene, ground, decks, uniforms, defines, small, scale, dense, bodies, still, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; }, v = new THREE.Vector3();
  scene.add(group);
  const road = roadHeight(ground, decks), onRoad = new THREE.Group(), fleet = keep(fleetOf(Object.values(ROUND), { group: onRoad, uniforms, defines, counts: KINDS.map((k) => ({ cart: 12, bin: 1200, leg: 48, arm: 48 } as Partial<Record<typeof k, number>>)[k] ?? 24), small }));
  group.add(onRoad);
  const uDense = { value: 1 }, uWide = { value: 3 }, uLeast = { value: 1.4 }, uLift = { value: 1.2 }, uChosen = { value: -1 }, uShow = { value: still ? 1 : 0 }, uNow = { value: 0 }, uDone = { value: new THREE.Color(1, 1, 1) };
  const inks = inksOf({ uFar: uniforms.uFar, uScale: scale, uDense, uWide, uLeast, uLift, uChosen, uShow, uNow, uDone }, true).map(keep), lines = inks.map((ink, i) => { const mesh = new THREE.Mesh(new THREE.BufferGeometry(), ink); mesh.frustumCulled = false; mesh.renderOrder = 20 + i; group.add(mesh); return mesh; });
  const spots = new THREE.BufferAttribute(new Float32Array(12 * 3), 3).setUsage(THREE.DynamicDrawUsage), dots = new THREE.Points(keep(new THREE.BufferGeometry().setAttribute("position", spots)), keep(new THREE.ShaderMaterial({ vertexShader: dotVertex, fragmentShader: dotFragment, uniforms: { uFar: uniforms.uFar, uDense, uShow, uDone, uFrom: { value: new THREE.Vector2(...DOT) }, uSign: { value: keep(signOf()) } }, transparent: true, depthWrite: false, depthTest: false })));
  dots.frustumCulled = false; dots.renderOrder = 26; group.add(dots);

  let shown: Rounds | null = null, wanted = false, clock = 0, playing = false, rate = 0, chosen: RoundTap | null = null, tint = PLAIN;
  /** Everything about one file: its streets, their lines on the ground, and the plans that were asked for. */
  let book: { file: RoundFile; streets: ReturnType<typeof streetsOf>; ribbons: Map<number, { line: Point[]; side: Point[]; up: number[]; share: number[] }>; plans: Map<number, Plan>; feet: Map<number, Float32Array> } | null = null, strips: { street: number; of: number }[] = [];
  const names = (street: number) => book!.file.names[book!.streets[street].name], idOf = (street: number) => { const { name, district } = book!.streets[street]; return name * 16 + district; };
  const plan = (district: number) => book!.plans.get(district) ?? book!.plans.set(district, planOf(book!.file, book!.streets, district)).get(district)!;
  /** The height of the ground below each bin of a tour. */
  const feet = (district: number) => book!.feet.get(district) ?? book!.feet.set(district, Float32Array.from(plan(district).bins, (b) => ground(b.x, -b.y))).get(district)!;
  /** A street on the ground, and how far along it each point is, as a share of its corners. */
  const ribbon = (street: number) => {
    const had = book!.ribbons.get(street);
    if (had) return had;
    const { line: raw } = book!.streets[street], line = finer(raw, unevenOn(ground)), side = sidesOf(line), share: number[] = [];
    let i = 1;
    for (const p of line) { while (i < raw.length - 1 && far(raw[i - 1], p) > far(raw[i - 1], raw[i]) + 0.01) i++; share.push(i - 1 + min(1, far(raw[i - 1], p) / (far(raw[i - 1], raw[i]) || 1))); }
    const made = { line, side, share, up: line.map(([x, y], n) => { const [a, b] = side[n], l = hypot(a, b) || 1; return road(x, -y, -b / l, -a / l); }) };
    book!.ribbons.set(street, made);
    return made;
  };
  const draw = () => {
    const { colors, run } = shown!, { streets } = book!;
    strips = streets.flatMap(({ district }, street) => (district >= 0 && colors[district] ? [{ street, of: idOf(street) }] : []));
    const shape = shapeOf(strips.map(({ street, of }) => { const { district } = streets[street], { line, side, up, share } = ribbon(street), times = run.includes(district) ? plan(district).passed.get(street) : undefined; return { line, side, up, color: colors[district]!, of, ...(times && { at: share.map((q) => { const i = min(times.length - 2, Math.floor(q)); return mix(times[i], times[i + 1], q - i); }) }) }; }), true);
    lines[0].geometry.dispose();
    for (const mesh of lines) mesh.geometry = shape;
  };

  /** A pose in the scene. A place on the map counts to the north, and the scene to the south, so an angle from north to the east turns around. */
  const poseAt = (x: number, up: number, y: number, turn: number, more: Partial<Pose> = {}): Pose => ({ x, y: up, z: -y, turn: PI - turn, pitch: 0, size: 1, tint: PLAIN, roll: 0, steer: 0, brake: -1, door: 0, blink: 0, seed: 0.37, show: 1, ...more });
  /** Everything that belongs to one cart at this moment. */
  type Seat = { spot: Spot; up: number; pitch: number; size: number; /** The middle of the cart, on the ground. */ x: number; y: number };
  const seat = (spot: Spot, size: number): Seat => {
    const fx = sin(spot.turn), fy = cos(spot.turn), high = road(spot.x + fx * BASE, -(spot.y + fy * BASE), fx, -fy), low = road(spot.x, -spot.y, fx, -fy);
    return { spot, size, x: spot.x + fx * MIDDLE, y: spot.y + fy * MIDDLE, up: low + ((high - low) * MIDDLE) / BASE, pitch: -atan2(high - low, BASE) };
  };
  /** A spot that is counted from the middle of the cart: to its left, and ahead. */
  const beside = ({ x, y, spot: { turn } }: Seat, left: number, ahead: number): Place => ({ x: x + sin(turn) * ahead - cos(turn) * left, y: y + cos(turn) * ahead + sin(turn) * left, turn });
  /** Puts something in that turns around a line across it, `dy` above and `dz` ahead of its own foot. */
  const turned = (kind: number, at: Place, up: number, pitch: number, dy: number, dz: number, more: Partial<Pose> = {}) => {
    const lift = up - dy * cos(pitch) + dz * sin(pitch), ahead = -dy * sin(pitch) - dz * cos(pitch);
    fleet.put(kind, poseAt(at.x + sin(at.turn) * ahead, lift, at.y + cos(at.turn) * ahead, at.turn, { pitch, ...more }), false);
  };
  /** One of the crew. `arms` is how far both arms reach ahead, and `step` how far the legs swing. */
  const person = (at: Place, up: number, who: number, arms: number, step: number, show = 1) => {
    fleet.put(kindOf.torso, poseAt(at.x, up, at.y, at.turn, { tint: CAPS[who], show }), false);
    for (const e of [1, -1]) for (const [kind, [off, high], pitch] of [[kindOf.leg, JOINTS.hip, e * step], [kindOf.arm, JOINTS.shoulder, -arms - e * step * 0.7 * (arms > 0.5 ? 0 : 1)]] as const) turned(kind, { x: at.x - cos(at.turn) * e * off, y: at.y + sin(at.turn) * e * off, turn: at.turn }, up + high, pitch, high, 0, { show });
  };
  const behind = ({ x, y, turn }: Place, by: number): Place => ({ x: x - sin(turn) * by, y: y - cos(turn) * by, turn }), between = (a: Place, b: Place, t: number): Place => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), turn: swing(a.turn, b.turn, t) });
  const stride = (a: Place, b: Place, t: number) => { const l = hypot(b.x - a.x, b.y - a.y); return l < 0.2 || t <= 0 || t >= 1 ? 0 : 0.5 * sin(((l * t) / 0.72) * PI); };

  /** Draws the combs and whoever works at a halt, and says which bins aren't at the curb meanwhile. */
  const work = (now: Plan, cart: Seat, halt: Halt | null, before: Halt | null, busy: Set<number>) => {
    const { spot } = cart, bottom = (p: Place) => ground(p.x, -p.y);
    for (const who of [0, 1]) {
      const e = who ? -1 : 1, jobs: Job[] = halt?.crew[who] ?? [], step = { ...beside(cart, e * 0.97, -4.5) }, onStep = cart.up + 0.46 + 4.5 * sin(cart.pitch);
      let rest = liftAt(0);
      const job = jobs.find((j) => clock < j.end), lifts = job && clock >= job.lift && clock < job.bring;
      if (lifts) rest = liftAt((clock - job.lift) / (job.bring - job.lift));
      const comb = beside(cart, e * COMB.side, rest.back), level = cart.up + 4.6 * sin(cart.pitch);
      turned(kindOf.comb, comb, level + rest.up, rest.turn + cart.pitch, GRIP, 0);
      const last = jobs[jobs.length - 1];
      if (!halt || !job) {
        // On the way to the next bins they stand on the steps, one hand on the rail, or sit in the cab.
        const back = halt && last ? min(1, (clock - last.end) / 1.4) : 1, rides = halt ? halt.rides : Boolean(before?.rides);
        if (spot.turning) continue;
        if (back < 1) { const b = now.bins[last!.bin], from = behind({ ...b, turn: b.turn + PI }, 0.72), at = { ...between(from, step, back), turn: atan2(step.x - from.x, step.y - from.y) }; person(at, mix(bottom(at), onStep, ease((back - 0.75) / 0.25)), who, 0, stride(from, step, back)); }
        else if (rides) person(step, onStep, who, 1.25, 0);
        else if (halt) person(step, onStep, who, 1.25, 0, min(1, max(0, (halt.go - clock) / 0.4)));
        continue;
      }
      const index = jobs.indexOf(job), bin = now.bins[job.bin], old = index ? now.bins[jobs[index - 1].bin] : null, start = old ? behind({ ...old, turn: old.turn + PI }, 0.72) : step, stands: Place = bin, docked = beside(cart, e * COMB.side, COMB.back - 0.36), set: Place = { ...bin, turn: bin.turn + PI };
      if (clock < job.pull) {
        const to = behind(stands, 0.72), t = max(0, (clock - job.walk) / (job.pull - job.walk)), way = between(start, to, t), at = { ...way, turn: t < 0.85 ? swing(start.turn, atan2(to.x - start.x, to.y - start.y), min(1, t * 6)) : to.turn };
        person(at, old ? bottom(at) : mix(onStep, bottom(at), ease(t * 5)), who, 0.1, stride(start, to, t), old || before?.rides ? 1 : min(1, (clock - halt.come) / 0.4));
        continue;
      }
      busy.add(job.bin);
      if (lifts) {
        turned(kindOf.lifted, comb, level + rest.up, rest.turn + cart.pitch, COMB.up, 0.36, { tint, roll: rest.lid });
        const t = clock - job.lift, wait = beside(cart, e * 1.45, -5.35), from = behind(docked, 0.72), k = min(1, t / 0.9, (job.bring - clock) / 0.9), at = between(from, { ...wait, turn: wait.turn + e * 0.5 }, ease(k));
        person(at, bottom(at), who, k >= 1 ? 0.9 : 0.2, k >= 1 ? 0 : stride(from, wait, k));
        continue;
      }
      // The bin leans back on its wheels while it is pushed.
      const out = clock >= job.bring, t = out ? (clock - job.bring) / (job.end - job.bring) : (clock - job.pull) / (job.lift - job.pull), [a, b] = out ? [docked, set] : [stands, docked], at = between(a, b, ease(t)), lean = -0.42 * min(1, t * 6, (1 - t) * 6), who_ = behind(at, 0.78);
      turned(kindOf.bin, behind(at, 0.27), bottom(at) + 0.1, lean, 0.1, -0.27, { tint });
      person(who_, bottom(who_), who, 0.85, stride(a, b, t));
    }
  };

  let lead: number | null = null, /** Which way the cart in front looked last. */ way = 0, /** How far it has turned since. */ bend = 0;
  const last = new THREE.Vector3();
  const goAll = (dt: number, eye: THREE.Vector3, look: THREE.Vector3, distance: number, street: boolean) => {
    // From above, a cart is larger than life, like the other vehicles.
    const size = street ? 1 : 1 + min(1, max(0, (distance - 110) / 700)) + 0.4 * min(1, max(0, (distance - 800) / 1700)), near = small ? CURB.small : CURB.large;
    fleet.begin(eye, look, scale.value, dt);
    bodies.length = 0;
    let many = 0;
    for (const district of shown!.run) {
      const now = plan(district), t = min(clock, now.long), spot = cartAt(now, t), cart = seat(spot, size), { halts } = now.legs[spot.leg], next = halts.find((h) => h.come > t), before = halts.filter((h) => h.go <= t).pop() ?? null, works = Boolean(spot.halt) || spot.turning || Boolean(before?.rides && next), away = hypot(cart.x - eye.x, cart.up - eye.y, -cart.y - eye.z), busy = new Set<number>();
      fleet.put(kindOf.cart, poseAt(cart.x, cart.up, cart.y, spot.turn, { pitch: cart.pitch, size, tint, roll: spot.roll, steer: spot.steer, brake: spot.halt || spot.speed < 0.2 ? 1 : 0, blink: works ? 2 : 0 }));
      spots.setXYZ(many++, cart.x, cart.up + 4, -cart.y);
      if (district === lead) { last.set(cart.x, cart.up, -cart.y); bend = swing(way, spot.turn, 1) - way; way = spot.turn; }
      if (away < CREW && size < 1.25 && t < now.long) work(now, cart, spot.halt, before, busy);
      if (rate <= 2) for (const a of [-3.6, -1.2, 1.2, 3.6]) { const p = beside(cart, 0, a); bodies.push({ x: p.x, y: cart.up, z: -p.y, r: 1.25 }); }
      const foot = feet(district);
      now.bins.forEach((b, i) => {
        const dx = b.x - eye.x, dz = -b.y - eye.z, off = hypot(dx, dz);
        if (off > near || busy.has(i)) return;
        const empty = b.done <= t, show = min(1, (near - off) / (near * 0.15)) * (empty ? 1 - ease((t - b.done - GONE * 0.7) / (GONE * 0.3)) : 1);
        if (show > 0.01) fleet.put(kindOf.bin, poseAt(b.x, foot[i], b.y, b.turn + (empty ? PI : 0), { tint, show, size: min(1.7, size) }), false);
      });
    }
    if (fleet.end()) wake();
    spots.needsUpdate = true; dots.geometry.setDrawRange(0, many);
  };
  const longest = () => (shown ? shown.run.reduce((m, d) => max(m, plan(d).long), 0) : 0);
  return {
    get on() { return wanted; },
    get chosen() { return chosen; },
    /** Shows districts and their tours, or with null nothing any more. A tour that already runs goes on. */
    show(next: Rounds | null) {
      wanted = Boolean(next);
      if (!next) { playing = false; lead = null; bodies.length = 0; if (still) uShow.value = 0; return wake(); }
      if (book?.file !== next.file) book = { file: next.file, streets: streetsOf(next.file), ribbons: new Map(), plans: new Map(), feet: new Map() };
      const same = shown && String(shown.run) === String(next.run) && String(shown.colors) === String(next.colors);
      shown = next; uDone.value.copy(rgb(next.bin)); tint = uDone.value.toArray() as Triple;
      if (!same) { clock = 0; if (lead !== null && !next.run.includes(lead)) lead = null; draw(); }
      if (still) uShow.value = 1;
      wake();
    },
    /** Sets the clock of the tours, in seconds from their start, and whether it runs. Someone who joins a cart comes to its next halt, or to its first one on a street. */
    set({ at, play, ride, along }: { at?: number; play?: boolean; /** The district whose cart the view stays with. */ ride?: number | null; along?: string }) {
      if (at !== undefined) clock = max(0, min(at, longest()));
      if (play !== undefined) playing = play && !still;
      if (ride !== undefined) lead = shown?.run.includes(ride ?? -1) ? ride : null;
      if (ride !== undefined && lead !== null) {
        const now = plan(lead), halts = now.legs.flatMap((l) => l.halts), there = along === undefined ? undefined : halts.find((h) => h.crew.some((jobs) => jobs.some((j) => names(now.bins[j.bin].street) === along))), next = there ?? halts.find((h) => h.go > clock) ?? halts[0];
        if (next && (there || next.come < clock - 60 || next.come > clock + 2 * JOINS)) clock = max(0, next.come - JOINS);
      }
      if (lead !== null) { const { x, y, up, spot: { turn } } = seat(cartAt(plan(lead), min(clock, plan(lead).long)), 1); last.set(x, up, -y); way = turn; wake(); return { x, z: -y, turn }; }
      wake();
      return null;
    },
    /** Where the cart is that the view stays with, in the scene's meters. */
    ride: () => (lead === null ? null : last),
    /** Draws them, and says how far the cart that the view stays with has turned, or null once nothing shows any more. */
    step(dt: number, flow: number, eye: THREE.Vector3, look: THREE.Vector3, distance: number, street: boolean) {
      bend = 0;
      const to = wanted ? 1 : 0;
      if (!still) uShow.value += Math.sign(to - uShow.value) * min(dt * 3, Math.abs(to - uShow.value));
      group.visible = uShow.value > 0.01; onRoad.visible = wanted;
      if (!group.visible) return wanted ? 0 : null;
      const long = longest();
      rate = playing ? (long / LASTS) ** min(1, max(0, Math.log(distance / PACE.from) / Math.log(PACE.to / PACE.from))) : 0;
      if (playing) { clock = min(long, clock + flow * rate); playing = clock < long; }
      uNow.value = clock; uDense.value = dense();
      // Close by, the line gets as thin as the ones that are painted on a road.
      const near = street ? 0 : min(1, max(0, (distance - 50) / 350));
      uLift.value = mix(0.16, 1.2, near); uLeast.value = mix(0.2, 1.4, near); uWide.value = mix(0.8, 3 - 0.8 * min(1, max(0, (distance - 1500) / 6000)), near);
      lines[0].visible = near > 0.2; // Close by it would shine through the cart.
      if (wanted) goAll(dt, eye, look, distance, street);
      return bend;
    },
    /** What is at a spot on the screen, in pixels from the top left, and how far away. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): { tap: RoundTap; far: number; dot?: true } | null {
      if (!wanted || !shown) return null;
      const seen = (x: number, y: number, z: number): [number, number, number] | null => { v.set(x, y, z); const away = v.distanceTo(camera.position); v.project(camera); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py, away]; };
      let best: { tap: RoundTap; far: number; dot?: true } | null = null, near = 1;
      shown.run.forEach((cart, i) => { const s = seen(spots.getX(i), spots.getY(i) - 2, spots.getZ(i)), off = s ? hypot(s[0], s[1]) / (max(18, (height * 4) / s[2]) + slack) : 1; if (off < near) { near = off; best = { tap: { cart }, far: s![2], dot: true }; } });
      if (best) return best;
      const per = height / (2 * Math.tan((camera.fov * PI) / 360));
      for (const { street } of strips) {
        const { line, up } = ribbon(street);
        let old: [number, number, number] | null = null;
        for (let i = 0; i < line.length; i++) {
          const now = seen(line[i][0], up[i] + uLift.value, -line[i][1]);
          if (now && old) { const dx = now[0] - old[0], dy = now[1] - old[1], t = min(1, max(0, -(old[0] * dx + old[1] * dy) / (dx * dx + dy * dy || 1))), off = hypot(old[0] + dx * t, old[1] + dy * t) / (max(uWide.value, (uLeast.value * per) / now[2]) + slack); if (off < near) { near = off; best = { tap: { street: names(street), district: book!.streets[street].district }, far: mix(old[2], now[2], t) }; } }
          old = now;
        }
      }
      return best;
    },
    /** Lifts a street out, or lets it go with null. */
    choose(next: RoundTap | null) {
      chosen = next;
      const strip = next && "street" in next ? strips.find(({ street }) => names(street) === next.street && book!.streets[street].district === next.district) : undefined;
      uChosen.value = strip?.of ?? -1;
      wake();
      return next;
    },
    /** How far the tours are: the time, how long the longest takes, and for each cart what it has done. */
    status: () => (wanted && shown ? { at: clock, long: longest(), playing, pace: rate, ride: lead, carts: shown.run.map((district) => { const now = plan(district), t = min(clock, now.long), { x, y, halt, turning } = cartAt(now, t); return { district, at: [x, -y] as [number, number], bins: now.bins.length, emptied: emptied(now, t), long: now.long, far: now.far, halts: Boolean(halt), turning }; }), drawn: fleet.drawn() } : null),
    dispose() { group.removeFromParent(); lines[0].geometry.dispose(); bodies.length = 0; for (const t of trash) t.dispose(); },
  };
}
