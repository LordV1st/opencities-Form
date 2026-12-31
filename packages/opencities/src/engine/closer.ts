import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { clearFor, holds, type Solid } from "./pick.ts";
import { COLUMN, CONE, girthOf, PINE, plain, POPLAR, shapeIn, SLENDER, SOFTWOOD, tallOf } from "./tree-shapes.mjs";

/** Where the camera looks at, in meters, from which side, how steeply and from how far away. */
export type Stance = { x: number; y: number; z: number; angle: number; rise: number; distance: number };
/** The side and the steepness of a view, in radians. */
export type Side = Pick<Stance, "angle" | "rise">;

/** The way from what a view looks at to its camera. */
export const backOf = ({ angle, rise }: Side) => new THREE.Vector3(Math.sin(angle) * Math.cos(rise), Math.sin(rise), Math.cos(angle) * Math.cos(rise));
/** How the camera is turned there. */
const turnOf = ({ angle, rise }: Side) => new THREE.Quaternion().setFromEuler(new THREE.Euler(-rise, angle, 0, "YXZ"));
/** The way to a camera on this side from a spot that isn't in the middle of the view. `seen` is that way to its right, up and back, as the camera sees it, so it stays the same while the spot stays where it is on the screen. */
const wayOf = (side: Side, seen: THREE.Vector3) => seen.clone().applyQuaternion(turnOf(side));
const seenFrom = (side: Side, way: THREE.Vector3) => way.clone().applyQuaternion(turnOf(side).invert());
export const eyeOf = (v: Stance) => backOf(v).multiplyScalar(v.distance).add(v as unknown as THREE.Vector3);

/**
 * The view from `by` times as far away from a spot, which stays where it is on the screen. `side` also turns the camera around it.
 * What the camera looks at moves along its middle line, to about as far away as the spot, so the next drag moves the map as fast as the finger.
 * `floor` says how low and how high over the ground's zero that may lie at a spot.
 */
export function around(v: Stance, spot: THREE.Vector3, by: number, side: Side = v, floor?: (x: number, z: number) => [low: number, high: number]): Stance {
  const seen = seenFrom(v, eyeOf(v).sub(spot)).multiplyScalar(by), eye = wayOf(side, seen).add(spot), toBack = backOf(side);
  let distance = Math.max(0.5, by < 1 ? Math.min(v.distance, seen.z) : v.distance * by);
  const look = eye.clone().addScaledVector(toBack, -distance);
  if (floor) {
    const [low, high] = floor(look.x, look.z), off = THREE.MathUtils.clamp(look.y, low, high) - look.y;
    const along = Math.max(-distance * 0.8, Math.min(distance, -off / Math.max(0.05, toBack.y)));
    look.addScaledVector(toBack, -along);
    distance += along;
  }
  return { x: look.x, y: look.y, z: look.z, angle: side.angle, rise: side.rise, distance };
}

/** The same view, but from at least as high up as this, right above where the camera was. */
export function raised(v: Stance, height: number): Stance {
  if (eyeOf(v).y >= height) return v;
  const up = height - v.y, across = Math.cos(v.rise) * v.distance;
  return { ...v, rise: Math.atan2(up, across), distance: Math.hypot(up, across) };
}

/** A tree's crown: where its middle is, and half its width and height, in meters. */
export type Crown = { x: number; y: number; z: number; wide: number; high: number };
/** How wide half a crown is, for a tree that is 1 tall, as in `trees/` with the width that each tree gets there. The others are as wide as an oak. */
const WIDE: Record<number, number> = { [CONE]: 0.25, [COLUMN]: 0.2, [SLENDER]: 0.36, [SOFTWOOD]: 0.38, [POPLAR]: 0.33, [PINE]: 0.33 }, BROAD = 0.56;
/** How far past a crown or the edge of a roof the way should lead, in meters, so that a bough in the wind or a gutter doesn't cover a small thing. */
const SPARE = 0.8;
/** Where the middle of a crown is and half its height, for a tree that is 1 tall. */
export const CROWN = { middle: 0.6, high: 0.42 } as const;
/** A crown as it is drawn. `i` is where the numbers of its tree start in the list of trees that the map draws. */
export function crownAt(trees: Int16Array, i: number, ground: Ground, streamed = false): Crown {
  const x = trees[i] / 2, z = -trees[i + 1] / 2, tall = tallOf(trees[i + 2]) / 10, shape = shapeIn(trees[i + 2]);
  return { x, y: ground(x, z) + tall * CROWN.middle, z, wide: tall * (WIDE[shape] ?? WIDE[plain(shape)] ?? BROAD) * girthOf(trees, i, streamed), high: tall * CROWN.high };
}
/** The crowns within some meters of a spot, with some room around them. */
export function crownsNear(trees: Int16Array | null, ground: Ground, x: number, z: number, within: number, streamed = false): Crown[] {
  const out: Crown[] = [];
  for (let i = 0; trees && i < trees.length; i += 3) {
    if (!trees[i + 2] || Math.abs(trees[i] / 2 - x) > within || Math.abs(-trees[i + 1] / 2 - z) > within) continue;
    const c = crownAt(trees, i, ground, streamed);
    out.push({ ...c, wide: c.wide + SPARE, high: c.high + SPARE });
  }
  return out;
}

/** Where a ray goes into a crown and where it comes out again, in meters along it, or null when it passes by. Less than 0 is behind its start. */
export function spanIn(o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, c: Crown): [enters: number, leaves: number] | null {
  const x = (o.x - c.x) / c.wide, y = (o.y - c.y) / c.high, z = (o.z - c.z) / c.wide, dx = d.x / c.wide, dy = d.y / c.high, dz = d.z / c.wide;
  const a = dx * dx + dy * dy + dz * dz, b = x * dx + y * dy + z * dz, root = b * b - a * (x * x + y * y + z * z - 1);
  return root <= 0 ? null : [(-b - Math.sqrt(root)) / a, (-b + Math.sqrt(root)) / a];
}
/** How many meters of a ray lie inside a crown, up to `far`. */
function through({ origin, direction }: THREE.Ray, c: Crown, far: number) {
  const span = spanIn(origin, direction, c);
  return span ? Math.max(0, Math.min(far, span[1]) - Math.max(0, span[0])) : 0;
}

/** What can stand between a spot and the camera, and where on the screen the spot is, as in `wayOf`. */
export type Around = { solids: Solid[]; crowns: Crown[]; ground: Ground; seen: THREE.Vector3 };
/** How much hides a spot from a camera on this side of it that is `far` meters away: 0 when nothing does, else the meters of leaves, or a lot for a wall or a hill. */
export function hiddenFrom(spot: THREE.Vector3, side: Side, far: number, { solids, crowns, ground, seen }: Around) {
  const ray = new THREE.Ray(spot, wayOf(side, seen)), aside = wayOf(side, new THREE.Vector3(SPARE, 0, 0));
  if ([0, 1, -1].some((k) => clearFor(new THREE.Ray(spot.clone().addScaledVector(aside, k), ray.direction), solids) < far)) return 1000;
  for (let t = 4; t < far; t *= 1.3) if (ground(spot.x + ray.direction.x * t, spot.z + ray.direction.z * t) > spot.y + ray.direction.y * t) return 1000;
  const leaves = crowns.reduce((sum, c) => sum + through(ray, c, far), 0);
  return leaves < 0.5 ? 0 : leaves;
}

/** How high a house reaches, with the ridge of its tile roof. */
export const topOf = (s: Solid) => s.high + (s.ridge ?? 0);
const roofed = (s: Solid): Solid => {
  if (!s.ridge) return s;
  const box = s.box.clone(), high = topOf(s);
  box.max.y = high;
  return { ...s, high, box };
};
/** How far around a spot things are tall enough to hide it. Farther out, the camera is above them. */
export const NEARBY = 160;
/** How far out in a crown a spot is: 1 on its surface, and less inside. */
const outIn = (spot: THREE.Vector3, c: Crown) => Math.hypot((spot.x - c.x) / c.wide, (spot.y - c.y) / c.high, (spot.z - c.z) / c.wide);
/** A crown as it is drawn, without the room that the way leaves around it. */
const bareOf = (c: Crown): Crown => ({ ...c, wide: c.wide - SPARE, high: c.high - SPARE });
/** What stands around a spot. A house or a tree that the spot itself belongs to hides nothing. Something small under a tree, such as a charging station, only has its leaves above it. */
export const thingsAt = (spot: THREE.Vector3, solids: Solid[], trees: Int16Array | null, ground: Ground, seen = new THREE.Vector3(0, 0, 1), streamed = false): Around => ({
  solids: solids.filter((s) => s.box.distanceToPoint(spot) < NEARBY && !(spot.y < topOf(s) + 0.5 && holds(s.ring, spot.x, -spot.z))).map(roofed),
  crowns: crownsNear(trees, ground, spot.x, spot.z, NEARBY, streamed).map((c) => (outIn(spot, c) > 1.2 ? c : bareOf(c))).filter((c) => outIn(spot, c) > 1),
  ground, seen,
});

const STEEPEST = 1.35, STEP = 0.075, TURNS = [0, 1, -1, 2, -2, 3, -3, 4, -4].map((n) => (n * Math.PI) / 12);
/** The side from which a spot stays in sight however far the camera moves away, or up to `far` meters: the one it is on, or else one that is steeper and turned as little as possible. */
export function wayOut(spot: THREE.Vector3, side: Side, what: Around, far = Infinity): Side {
  const tries: { side: Side; cost: number }[] = [];
  for (let rise = side.rise; rise <= Math.max(side.rise, STEEPEST); rise += STEP) for (const turn of TURNS) tries.push({ side: { angle: side.angle + turn, rise }, cost: rise - side.rise + Math.abs(turn) * 0.8 });
  tries.sort((a, b) => a.cost - b.cost);
  let best = side, least = Infinity;
  for (const { side: s, cost } of tries) {
    const hidden = hiddenFrom(spot, s, Math.min(far, NEARBY / Math.cos(s.rise)), what);
    if (!hidden) return s;
    if (hidden + cost * 8 < least) { least = hidden + cost * 8; best = s; }
  }
  return best;
}

/** Someone who looked at a spot from close by moves away from it: from which side and how far away they were, which side they go to, and how far away they get there. */
export type Leaving = { from: Side; to: Side; away: number; until: number };
/** The side from which the camera sees the spot when it is `away` meters from it. It goes over little by little, and the way back is the same. */
export function sideAt({ from, to, away: near, until }: Leaving, away: number): Side {
  const k = THREE.MathUtils.smoothstep(Math.log(away), Math.log(near), Math.log(until));
  return { angle: from.angle + (to.angle - from.angle) * k, rise: from.rise + (to.rise - from.rise) * k };
}
/** The way out from a spot that someone looks at from `away` meters. It turns gently, and sooner where something would come in between. */
export function leave(spot: THREE.Vector3, from: Side, away: number, what: Around): Leaving {
  const way = { from: { angle: from.angle, rise: from.rise }, to: wayOut(spot, from, what), away, until: Math.max(60, away * 4) }, least = hiddenFrom(spot, way.to, NEARBY, what) + 0.5;
  const clear = () => [1, 2, 3, 4, 5, 6, 7].every((n) => { const far = away * (way.until / away) ** (n / 8); return hiddenFrom(spot, sideAt(way, far), far, what) <= least; });
  while (way.until > away * 1.6 && !clear()) way.until = away * Math.max(1.6, (way.until / away) ** 0.7);
  return way;
}

/** What the map lends to someone who looks at things from close by. */
type Map = {
  /** How close the camera may come to a spot, and how far away from it the view may be, in meters. */
  closest: number; farthest: number;
  /** Where the view is going, and a way to send it somewhere else. */
  stance(): Stance; go(to: Stance): void;
  ground: Ground;
  /** How high above the ground the view usually looks. */
  up: number;
  /** What is drawn at a spot of the screen, in pixels, and without one in the middle of the view. */
  found(at?: [px: number, py: number]): THREE.Vector3 | null;
  /** The small thing whose card is open, if it is in view. */
  chosen(): THREE.Vector3 | null;
  /** The houses around a spot, and all trees, with whether those come in squares. */
  things(spot: THREE.Vector3): { walls: Solid[]; trees: Int16Array | null; streamed?: boolean };
};
/** Someone closer than this looks at one thing, which stays in sight when they move away. From farther out, the houses and trees are part of the view. */
export const CLOSE = 90;
/** Zooms toward what people point at and away from it again, so that it stays where it is on the screen and nothing comes in between. */
export function closerOf(map: Map) {
  let held: THREE.Vector3 | null = null, leaving: Leaving | null = null, known: { walls: number; trees: Int16Array | null } | null = null, left: Stance | null = null, fresh = true;
  /** Whether the view is still where the last zoom left it. After a drag, a turn or a flight, people look at something else. */
  const still = () => { const now = map.stance(); return left !== null && (Object.keys(now) as (keyof Stance)[]).every((k) => Math.abs(now[k] - left![k]) < 1e-6); };
  return {
    /** The next zoom toward the pointer looks again at what is under it. */
    begin() { fresh = true; },
    /** Someone chose something else, so they mean that now. */
    forget() { held = leaving = null; },
    /** Moves the view while the fingers hold on to the same spot. */
    along(move: () => void) { const same = still(); move(); if (same) left = map.stance(); },
    /** Goes `by` times as far away, below 1 toward what is at `at` on the screen, and turns by `twist`. */
    zoom(by: number, at?: [px: number, py: number], twist = 0) {
      if (!still()) held = leaving = null;
      const now = map.stance(), eye = eyeOf(now), look = new THREE.Vector3(now.x, now.y, now.z);
      if (by < 1 && (!held || (at && fresh))) {
        const spot = (at ? null : map.chosen()) ?? map.found(at) ?? look, far = eye.distanceTo(spot);
        // Far off, such as at the horizon, only the direction counts.
        if (far > now.distance * 3) spot.sub(eye).multiplyScalar((now.distance * 3) / far).add(eye);
        // Whoever comes back to the same thing goes back the way they left it.
        if (!held || held.distanceTo(spot) > Math.max(0.3, far * 0.08)) { held = spot; leaving = null; }
        fresh = false;
      }
      held ??= map.chosen() ?? look;
      const spot = held, away = eye.distanceTo(spot), k = by < 1 ? Math.max(by, Math.min(1, map.closest / away)) : Math.min(by, Math.max(1, map.farthest / now.distance));
      if (k > 1 && (leaving || away < CLOSE)) {
        const { walls, trees, streamed } = map.things(spot);
        // On a slow phone, some of what is in the way arrives after people have started.
        if (!leaving || known?.walls !== walls.length || known.trees !== trees) {
          known = { walls: walls.length, trees };
          leaving = leave(spot, leaving?.from ?? now, leaving?.away ?? away, thingsAt(spot, walls, trees, map.ground, seenFrom(now, eye.clone().sub(spot).normalize()), streamed));
        }
      }
      if (leaving) for (const side of [leaving.from, leaving.to]) side.angle += twist;
      const to = around(now, spot, k, leaving ? sideAt(leaving, away * k) : { angle: now.angle + twist, rise: now.rise }, (x, z) => { const low = map.ground(x, z); return [low + 0.3, Math.max(low + map.up, spot.y + 1)]; });
      // Farther out, the view looks as high as it does elsewhere.
      if (k > 1 && to.distance > 250) to.y += (map.ground(to.x, to.z) + map.up - to.y) * (1 - Math.max(250, now.distance) / to.distance);
      map.go(to);
      left = map.stance();
    },
  };
}

/** Finds how far away things are at one spot of the screen, by drawing just that spot. So trees, cars, benches and walls all count, exactly as people see them. */
export function probeOf() {
  // Water opens the ground with the help of the stencil, so it has to be here too.
  const SIDE = 3, depthTexture = new THREE.DepthTexture(SIDE, SIDE, THREE.UnsignedInt248Type), scene = new THREE.Scene(), lens = new THREE.Camera(), bytes = new Uint8Array(SIDE * SIDE * 4);
  depthTexture.format = THREE.DepthStencilFormat;
  const seen = new THREE.WebGLRenderTarget(SIDE, SIDE, { stencilBuffer: true, depthTexture }), told = new THREE.WebGLRenderTarget(SIDE, SIDE, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  // The depth is spread over four bytes, because only those can be read everywhere.
  const paint = new THREE.ShaderMaterial({
    uniforms: { uDepth: { value: depthTexture } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `uniform highp sampler2D uDepth;
      void main() { float d = min(texelFetch(uDepth, ivec2(gl_FragCoord.xy), 0).r, 0.9999999); vec4 p = fract(d * vec4(1.0, 255.0, 65025.0, 16581375.0)); gl_FragColor = p - p.yzww * vec4(vec3(1.0 / 255.0), 0.0); }`,
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint);
  sheet.frustumCulled = false;
  scene.add(sheet);
  return {
    /** The closest spot that is drawn at `px` and `py`, in pixels of the page from the top left, or null where only the sky is. */
    at(renderer: THREE.WebGLRenderer, city: THREE.Scene, camera: THREE.PerspectiveCamera, px: number, py: number, width: number, height: number): THREE.Vector3 | null {
      const was = camera.view?.enabled ? { ...camera.view } : null, before = renderer.getRenderTarget(), x = (px / width) * 2 - 1, y = 1 - (py / height) * 2;
      try {
        camera.setViewOffset(width, height, (was?.offsetX ?? 0) + px - SIDE / 2, (was?.offsetY ?? 0) + py - SIDE / 2, SIDE, SIDE);
        renderer.setRenderTarget(seen);
        renderer.clear();
        renderer.render(city, camera);
        renderer.setRenderTarget(told);
        renderer.render(scene, lens);
        renderer.readRenderTargetPixels(told, 0, 0, SIDE, SIDE, bytes);
      } finally {
        renderer.setRenderTarget(before);
        if (was) camera.setViewOffset(was.fullWidth, was.fullHeight, was.offsetX, was.offsetY, was.width, was.height); else camera.clearViewOffset();
      }
      // What is drawn as if it were nearer, such as a shadow, may end up right at the lens, where nothing can be.
      const depth = Math.min(...Array.from({ length: SIDE * SIDE }, (_, i) => bytes[i * 4] / 255 + bytes[i * 4 + 1] / 65025 + bytes[i * 4 + 2] / 16581375 || 1));
      return depth > 0.999999 ? null : new THREE.Vector3(x, y, depth * 2 - 1).unproject(camera);
    },
    dispose() { depthTexture.dispose(); seen.dispose(); told.dispose(); paint.dispose(); sheet.geometry.dispose(); },
  };
}
