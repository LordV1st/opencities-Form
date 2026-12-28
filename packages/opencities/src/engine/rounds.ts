import * as THREE from "three";
import { COMB, GRIP, JOINTS, ROUND } from "./dustcart-shapes.ts";
import { fleetOf, type Pose } from "./fleet.ts";
import { swing } from "./here.ts";
import type { Ground } from "./hills.ts";
import { aimAt, far, finer, heightsOf, inksOf, shapeOf, sidesOf, timesOf, unevenOn, type Point } from "./ribbon.ts";
import { roadHeight } from "./road-height.ts";
import { BASE, cartAt, emptied, planOf, streetsOf, type Job, type Plan, type RoundFile, type Spot } from "./round-plan.ts";
import type { Body } from "./traffic.ts";

/** What a page wants to see: the streets of each district in a color, or null for those that stay out of sight, the districts that a cart drives through, and the color of the bins that it takes. The file stays the same until the tours are gone again. */
export type Rounds = { file: RoundFile; colors: (string | null)[]; run: number[]; bin: string };
/** What someone tapped: a street in a district, or the cart of one. */
export type RoundTap = { street: string; district: number } | { cart: number };
export type RoundsShown = ReturnType<typeof roundsOf>;
type Host = {
  file: RoundFile; scene: THREE.Scene; ground: Ground; /** Roads on bridges, in half meters. */ decks: number[][]; /** The city's light, haze, weather and shadows. */ uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>;
  small: boolean; scale: THREE.IUniform<number>; dense: () => number; /** Every cart that is out now, for cars that brake for it. */ bodies: Body[]; /** Gives the page a moment between two pieces of work. */ rest: () => Promise<void>; still: boolean; wake: () => void;
};

const KINDS = Object.keys(ROUND) as (keyof typeof ROUND)[], kindOf = Object.fromEntries(KINDS.map((k, i) => [k, i])) as Record<keyof typeof ROUND, number>;
/** Meters from the eye within which the crew works and the bins stand at the curb. */
const CREW = 260, CURB = { small: 320, large: 560 };
/** How long the tours take when people see them all from above, in seconds. Within `from` meters they go on as fast as in life, and up to `to` meters they get faster. */
const LASTS = 90, PACE = { from: 90, to: 1800 };
/** How long the page works on the tours without a pause, in milliseconds, so that nobody feels it. */
const PIECE = 40;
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
const ease = (t: number) => { const k = min(1, max(0, t)); return k * k * (3 - 2 * k); }, mix = (a: number, b: number, t: number) => a + (b - a) * t, toward = (a: number, b: number, t: number) => a + swing(a, b) * t;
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
export function roundsOf({ file, scene, ground, decks, uniforms, defines, small, scale, dense, bodies, rest, still, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; };
  scene.add(group);
  const road = roadHeight(ground, decks), onRoad = new THREE.Group(), fleet = keep(fleetOf(Object.values(ROUND), { group: onRoad, uniforms, defines, counts: KINDS.map((k) => ({ cart: 12, bin: 1200, leg: 48, arm: 48 } as Partial<Record<typeof k, number>>)[k] ?? 24), small }));
  group.add(onRoad);
  const uDense = { value: 1 }, uWide = { value: 3 }, uLeast = { value: 1.4 }, uLift = { value: 1.2 }, uChosen = { value: -1 }, uShow = { value: still ? 1 : 0 }, uNow = { value: 0 }, uDone = { value: new THREE.Color(1, 1, 1) };
  const inks = inksOf({ uFar: uniforms.uFar, uScale: scale, uDense, uWide, uLeast, uLift, uChosen, uShow, uNow, uDone }, true).map(keep), lines = inks.map((ink, i) => { const mesh = new THREE.Mesh(new THREE.BufferGeometry(), ink); mesh.frustumCulled = false; mesh.renderOrder = 20 + i; group.add(mesh); return mesh; });
  const spots = new THREE.BufferAttribute(new Float32Array(12 * 3), 3).setUsage(THREE.DynamicDrawUsage), dots = new THREE.Points(keep(new THREE.BufferGeometry().setAttribute("position", spots)), keep(new THREE.ShaderMaterial({ vertexShader: dotVertex, fragmentShader: dotFragment, uniforms: { uDense, uShow, uDone, uFrom: { value: new THREE.Vector2(...DOT) }, uSign: { value: keep(signOf()) } }, transparent: true, depthWrite: false, depthTest: false })));
  dots.frustumCulled = false; dots.renderOrder = 26; group.add(dots);

  let shown: Rounds | null = null, /** Counts what the page asked for, since the last one wins. */ asked = 0, wanted = false, clock = 0, playing = false, rate = 0, chosen: RoundTap | null = null, tint = PLAIN;
  const streets = streetsOf(file), names = (street: number) => file.names[streets[street].name], idOf = (street: number) => { const { name, district } = streets[street]; return name * 16 + district; };
  const memo = <T>(make: (key: number) => T) => { const known = new Map<number, T>(); return (key: number) => known.get(key) ?? known.set(key, make(key)).get(key)!; };
  /** The tour of a district, with the height of the ground below each of its bins. */
  const plan = memo((district): Plan & { feet: Float32Array } => { const made = planOf(file, streets, district); return { ...made, feet: Float32Array.from(made.bins, (b) => ground(b.x, -b.y)) }; });
  /** A street on the ground, and how far along it each point is, as a share of its corners. */
  const uneven = unevenOn(ground), ribbon = memo((street) => {
    const { line: raw } = streets[street], line = finer(raw, uneven), side = sidesOf(line), share: number[] = [];
    let i = 1;
    for (const p of line) { while (i < raw.length - 1 && far(raw[i - 1], p) > far(raw[i - 1], raw[i]) + 0.01) i++; share.push(i - 1 + min(1, far(raw[i - 1], p) / (far(raw[i - 1], raw[i]) || 1))); }
    return { line, side, share, up: heightsOf(line, side, road), of: idOf(street) };
  });
  /** The streets that show, as their places in the list. */
  let strips: number[] = [];
  const stripsOf = ({ colors }: Rounds) => streets.flatMap(({ district }, street) => (district >= 0 && colors[district] ? [street] : []));
  /** When the carts pass each point of these streets. */
  const passing = ({ run }: Rounds) => timesOf(strips.map((street) => { const { line, share } = ribbon(street), { district } = streets[street], times = run.includes(district) ? plan(district).passed.get(street) : undefined; return { line, at: times && share.map((q) => { const i = min(times.length - 2, Math.floor(q)); return mix(times[i], times[i + 1], q - i); }) }; }));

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
  const turned = (kind: number, at: Place, up: number, pitch: number, dy: number, dz: number, more: Partial<Pose> = {}, shade = false) => {
    const lift = up - dy * cos(pitch) + dz * sin(pitch), ahead = -dy * sin(pitch) - dz * cos(pitch);
    fleet.put(kind, poseAt(at.x + sin(at.turn) * ahead, lift, at.y + cos(at.turn) * ahead, at.turn, { pitch, ...more }), false, 0, shade);
  };
  /** One of the crew. `arms` is how far both arms reach ahead, and `step` how far the legs swing. */
  const person = (at: Place, up: number, who: number, arms: number, step: number, show = 1) => {
    fleet.put(kindOf.torso, poseAt(at.x, up, at.y, at.turn, { tint: CAPS[who], show }), false);
    for (const e of [1, -1]) for (const [kind, [off, high], pitch] of [[kindOf.leg, JOINTS.hip, e * step], [kindOf.arm, JOINTS.shoulder, -arms - e * step * 0.7 * (arms > 0.5 ? 0 : 1)]] as const) turned(kind, { x: at.x - cos(at.turn) * e * off, y: at.y + sin(at.turn) * e * off, turn: at.turn }, up + high, pitch, high, 0, { show });
  };
  const behind = ({ x, y, turn }: Place, by: number): Place => ({ x: x - sin(turn) * by, y: y - cos(turn) * by, turn }), between = (a: Place, b: Place, t: number): Place => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), turn: toward(a.turn, b.turn, t) });
  const stride = (a: Place, b: Place, t: number) => { const l = hypot(b.x - a.x, b.y - a.y); return l < 0.2 || t <= 0 || t >= 1 ? 0 : 0.5 * sin(((l * t) / 0.72) * PI); };

  /** Draws the combs and whoever works at a halt, and says which bins aren't at the curb meanwhile. */
  const work = ({ bins }: Plan, cart: Seat, busy: Set<number>) => {
    const { halt, before, turning } = cart.spot, bottom = (p: Place) => ground(p.x, -p.y);
    for (const who of [0, 1]) {
      const e = who ? -1 : 1, jobs: Job[] = halt?.crew[who] ?? [], step = beside(cart, e * 0.97, -4.5), onStep = cart.up + 0.46 + 4.5 * sin(cart.pitch);
      let rest = liftAt(0);
      const job = jobs.find((j) => clock < j.end), lifts = job && clock >= job.lift && clock < job.bring;
      if (lifts) rest = liftAt((clock - job.lift) / (job.bring - job.lift));
      const comb = beside(cart, e * COMB.side, rest.back), level = cart.up + 4.6 * sin(cart.pitch);
      turned(kindOf.comb, comb, level + rest.up, rest.turn + cart.pitch, GRIP, 0);
      const last = jobs[jobs.length - 1];
      if (!halt || !job) {
        // On the way to the next bins they stand on the steps, one hand on the rail, or sit in the cab.
        const back = halt && last ? min(1, (clock - last.end) / 1.4) : 1, rides = halt ? halt.rides : Boolean(before?.rides);
        if (turning) continue;
        if (back < 1) { const b = bins[last!.bin], from = behind({ ...b, turn: b.turn + PI }, 0.72), at = { ...between(from, step, back), turn: atan2(step.x - from.x, step.y - from.y) }; person(at, mix(bottom(at), onStep, ease((back - 0.75) / 0.25)), who, 0, stride(from, step, back)); }
        else if (rides) person(step, onStep, who, 1.25, 0);
        else if (halt) person(step, onStep, who, 1.25, 0, min(1, max(0, (halt.go - clock) / 0.4)));
        continue;
      }
      const index = jobs.indexOf(job), bin = bins[job.bin], old = index ? bins[jobs[index - 1].bin] : null, start = old ? behind({ ...old, turn: old.turn + PI }, 0.72) : step, stands: Place = bin, docked = beside(cart, e * COMB.side, COMB.back - 0.36), set: Place = { ...bin, turn: bin.turn + PI };
      if (clock < job.pull) {
        const to = behind(stands, 0.72), t = max(0, (clock - job.walk) / (job.pull - job.walk)), way = between(start, to, t), at = { ...way, turn: t < 0.85 ? toward(start.turn, atan2(to.x - start.x, to.y - start.y), min(1, t * 6)) : to.turn };
        person(at, old ? bottom(at) : mix(onStep, bottom(at), ease(t * 5)), who, 0.1, stride(start, to, t), old || before?.rides ? 1 : min(1, (clock - halt.come) / 0.4));
        continue;
      }
      busy.add(job.bin);
      if (lifts) {
        turned(kindOf.bin, comb, level + rest.up, rest.turn + cart.pitch, COMB.up, 0.36, { tint, roll: rest.lid });
        const t = clock - job.lift, wait = beside(cart, e * 1.45, -5.35), from = behind(docked, 0.72), k = min(1, t / 0.9, (job.bring - clock) / 0.9), at = between(from, { ...wait, turn: wait.turn + e * 0.5 }, ease(k));
        person(at, bottom(at), who, k >= 1 ? 0.9 : 0.2, k >= 1 ? 0 : stride(from, wait, k));
        continue;
      }
      // The bin leans back on its wheels while it is pushed.
      const out = clock >= job.bring, t = out ? (clock - job.bring) / (job.end - job.bring) : (clock - job.pull) / (job.lift - job.pull), [a, b] = out ? [docked, set] : [stands, docked], at = between(a, b, ease(t)), lean = -0.42 * min(1, t * 6, (1 - t) * 6), who_ = behind(at, 0.78);
      turned(kindOf.bin, behind(at, 0.27), bottom(at) + 0.1, lean, 0.1, -0.27, { tint }, true);
      person(who_, bottom(who_), who, 0.85, stride(a, b, t));
    }
  };

  const goAll = (dt: number, eye: THREE.Vector3, look: THREE.Vector3, distance: number, street: boolean) => {
    // From above, a cart is larger than life, like the other vehicles.
    const size = street ? 1 : 1 + min(1, max(0, (distance - 110) / 700)) + 0.4 * min(1, max(0, (distance - 800) / 1700)), near = small ? CURB.small : CURB.large;
    fleet.begin(eye, look, scale.value, dt);
    bodies.length = 0;
    let many = 0;
    for (const district of shown!.run) {
      const now = plan(district), t = min(clock, now.long), spot = cartAt(now, t), cart = seat(spot, size), works = spot.halt || spot.turning || (spot.before?.rides && spot.next), away = hypot(cart.x - eye.x, cart.up - eye.y, -cart.y - eye.z), busy = new Set<number>();
      fleet.put(kindOf.cart, poseAt(cart.x, cart.up, cart.y, spot.turn, { pitch: cart.pitch, size, tint, roll: spot.roll, steer: spot.steer, brake: spot.halt || spot.speed < 0.2 ? 1 : 0, blink: works ? 2 : 0 }));
      spots.setXYZ(many++, cart.x, cart.up + 4, -cart.y);
      if (away < CREW && size < 1.25 && t < now.long) work(now, cart, busy);
      if (rate <= 2) for (const a of [-3.6, -1.2, 1.2, 3.6]) { const p = beside(cart, 0, a); bodies.push({ x: p.x, y: cart.up, z: -p.y, r: 1.25 }); }
      // There are hundreds of bins, so those too far away are left out before anything else is worked out.
      const over = (eye.y - cart.up) ** 2;
      for (let i = 0; i < now.bins.length && over < near * near; i++) {
        const b = now.bins[i], off = (b.x - eye.x) ** 2 + (b.y + eye.z) ** 2 + over;
        if (off > near * near || busy.has(i)) continue;
        const empty = b.done <= t, show = min(1, (near - Math.sqrt(off)) / (near * 0.15)) * (empty ? 1 - ease((t - b.done - GONE * 0.7) / (GONE * 0.3)) : 1);
        if (show > 0.01) fleet.put(kindOf.bin, poseAt(b.x, now.feet[i], b.y, b.turn + (empty ? PI : 0), { tint, show, size: min(1.7, size) }), false);
      }
    }
    if (fleet.end()) wake();
    spots.needsUpdate = true; dots.geometry.setDrawRange(0, many);
  };
  const longest = () => (shown ? shown.run.reduce((m, d) => max(m, plan(d).long), 0) : 0);
  return {
    get chosen() { return chosen; },
    /** Shows districts and their tours, or with null nothing any more. A tour that already runs goes on. A whole town takes a phone a second or two, so it is laid in pieces, and what showed before stays until then. */
    async show(next: Rounds | null) {
      const mine = ++asked;
      wanted = Boolean(next);
      if (!next) { playing = false; bodies.length = 0; if (still) uShow.value = 0; return wake(); }
      const redrawn = String(shown?.colors) !== String(next.colors), again = !redrawn && String(shown?.run) === String(next.run), list = redrawn ? stripsOf(next) : strips;
      let since = performance.now();
      for (const [make, keys] of [[plan, next.run], [ribbon, list]] as const) for (const key of keys) { make(key); if (performance.now() - since > PIECE) { await rest(); if (mine !== asked) return; since = performance.now(); } }
      shown = next; strips = list; uDone.value.copy(rgb(next.bin)); tint = uDone.value.toArray() as Triple;
      if (redrawn) { lines[0].geometry.dispose(); const shape = shapeOf(strips.map((street) => ({ ...ribbon(street), color: next.colors[streets[street].district]! }))); for (const mesh of lines) mesh.geometry = shape; }
      if (!again) {
        clock = 0;
        const shape = lines[0].geometry, times = passing(next);
        if (redrawn) shape.setAttribute("aAt", new THREE.BufferAttribute(times, 1)); else { const had = shape.getAttribute("aAt") as THREE.BufferAttribute; had.copyArray(times); had.needsUpdate = true; }
      }
      if (still) uShow.value = 1;
      wake();
    },
    /** Sets the clock of the tours, in seconds from their start, and whether it runs. */
    set({ at, play }: { at?: number; play?: boolean }) {
      if (at !== undefined) clock = max(0, min(at, longest()));
      if (play !== undefined) playing = play && !still;
      wake();
    },
    /** When someone best joins the cart of a district: shortly before its next halt, or before its first one on the street `along`. Null when it isn't out. */
    meets(district: number, along?: string) {
      if (!shown?.run.includes(district)) return null;
      const { legs, bins } = plan(district), halts = legs.flatMap((l) => l.halts), there = along === undefined ? undefined : halts.find((h) => h.crew.some((jobs) => jobs.some((j) => names(bins[j.bin].street) === along))), next = there ?? halts.find((h) => h.go > clock) ?? halts[0];
      return next && (there || next.come < clock - 60 || next.come > clock + 2 * JOINS) ? max(0, next.come - JOINS) : clock;
    },
    /** Where the cart of a district is, now or at another moment of its tour, in the scene's meters, and which way it looks. Null when it isn't out. */
    cart(district: number, at = clock) {
      if (!shown?.run.includes(district)) return null;
      const now = plan(district), { x, y, spot: { turn } } = seat(cartAt(now, min(at, now.long)), 1);
      return { x, z: -y, turn };
    },
    /** Draws them, and says whether anything still shows or soon will. */
    step(dt: number, flow: number, eye: THREE.Vector3, look: THREE.Vector3, distance: number, street: boolean) {
      const out = wanted && Boolean(shown), to = Number(out);
      if (!still) uShow.value += Math.sign(to - uShow.value) * min(dt * 3, Math.abs(to - uShow.value));
      group.visible = uShow.value > 0.01; onRoad.visible = out;
      if (!group.visible) return wanted;
      const long = longest();
      rate = playing ? (long / LASTS) ** min(1, max(0, Math.log(distance / PACE.from) / Math.log(PACE.to / PACE.from))) : 0;
      if (playing) { clock = min(long, clock + flow * rate); playing = clock < long; }
      uNow.value = clock; uDense.value = dense();
      // Close by, the line gets as thin as the ones that are painted on a road.
      const near = street ? 0 : min(1, max(0, (distance - 50) / 350));
      uLift.value = mix(0.16, 1.2, near); uLeast.value = mix(0.2, 1.4, near); uWide.value = mix(0.8, 3 - 0.8 * min(1, max(0, (distance - 1500) / 6000)), near);
      lines[0].visible = near > 0.2; // Close by it would shine through the cart.
      if (out) goAll(dt, eye, look, distance, street);
      return true;
    },
    /** What is at a spot on the screen, in pixels from the top left, and how far away. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): { tap: RoundTap; far: number; dot?: true } | null {
      if (!wanted || !shown) return null;
      const aim = aimAt(px, py, camera, width, height);
      let best: { tap: RoundTap; far: number; dot?: true } | null = null, near = 1;
      shown.run.forEach((cart, i) => { const s = aim.spot(spots.getX(i), spots.getY(i) - 2, spots.getZ(i)), off = s ? hypot(s[0], s[1]) / (max(18, (height * 4) / s[2]) + slack) : 1; if (off < near) { near = off; best = { tap: { cart }, far: s![2], dot: true }; } });
      if (best) return best;
      for (const street of strips) { const hit = aim.strip(ribbon(street), { uWide, uLeast, uLift }, slack); if (hit && hit.off < near) { near = hit.off; best = { tap: { street: names(street), district: streets[street].district }, far: hit.far }; } }
      return best;
    },
    /** Lifts a street out, or lets it go with null. */
    choose(next: RoundTap | null) {
      chosen = next;
      const strip = next && "street" in next ? strips.find((street) => names(street) === next.street && streets[street].district === next.district) : undefined;
      uChosen.value = strip === undefined ? -1 : idOf(strip);
      wake();
      return next;
    },
    /** How far the tours are: the time, how long the longest takes, how many seconds of it go by in one, and for each cart where it is and how many of its bins are empty. */
    status: () => (wanted && shown ? { at: clock, long: longest(), playing, pace: rate, carts: shown.run.map((district) => { const now = plan(district), t = min(clock, now.long), { x, y } = cartAt(now, t); return { district, at: [x, -y] as [number, number], bins: now.bins.length, emptied: emptied(now, t) }; }) } : null),
    dispose() { group.removeFromParent(); lines[0].geometry.dispose(); bodies.length = 0; for (const t of trash) t.dispose(); },
  };
}
