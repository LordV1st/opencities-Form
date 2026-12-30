import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { PIECES, streamFragment, streamVertex, TAIL } from "./stream-shaders.ts";

type Spot = [lat: number, lon: number];
/** Some of the lights of a stream, all with the same color. `spots` are in the city, one for each light, and the light starts or ends there. `into` says that they go into the city. */
export type Flow = { color: string; into: boolean; spots: Spot[] };
/** Lights that go to and fro between the city and a place around it, one for each person or whatever else they count. Around the place they spread over `wide` meters to each side. */
export type Stream = { id: string; at: Spot; wide: number; /** What to write over the place. */ name: string; flows: Flow[] };
export type Streams = ReturnType<typeof streamsOf>;
type Tag = { node: HTMLElement; at: THREE.Vector3; from?: number; fame?: number; whole?: boolean };
type Host = {
  list: Stream[]; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; scale: THREE.IUniform<number>; /** Pixels of the screen for each pixel of the page. */ dense: () => number;
  /** From latitude and longitude to meters east and south of the middle of the map. */ spot: (at: Spot) => [x: number, z: number]; still: boolean; wake: () => void;
  /** Writes a name on the map that people can tap, and takes it away again. */
  tag: (text: string, at: THREE.Vector3, tap: () => void) => Tag; untag: (tag: Tag) => void; tap: (id: string) => void;
};

/** After so many seconds, each light has gone its way once. */
const ROUND = 60;
/** A light takes this long for its way, in seconds: a little longer to places farther away, but not as much longer as they are farther. */
const TRIP = [5, 0.05];
/** How long the lights take to show up, to go and to turn around, and to give way to the chosen stream, in seconds. */
const FADE = 0.7;
/** How much the others show while a stream is chosen. */
const DIM = 0.12;
/** How many meters a stream keeps to the right of the straight line, and how wide it is to each side for the root of its number of lights. */
const ASIDE = 90, SPREAD = 5;
/** A tap means a stream from so many meters away. Whoever is closer looks at the houses, with the lights all around. */
const CLOSEST = 2500;
/** How high the arch of a stream is for its length, in meters. The long ones are flatter, or they would leave the picture. */
const archOf = (long: number) => Math.min(long * 0.12, 900 + long * 0.05);

/** Numbers from 0 to 1 that are the same each time. */
const chance = () => { let s = 7; return () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; };
const countOf = ({ flows }: Stream) => flows.reduce((n, f) => n + f.spots.length, 0);
/** Goes from one number toward another, by so much at most. */
const toward = (from: number, to: number, by: number) => from + THREE.MathUtils.clamp(to - from, -by, by);

/** The head of a light with its tail, and the glow around the head. */
function lightShape() {
  const at: number[] = [], index: number[] = [];
  for (let i = 0; i <= PIECES; i++) { at.push(i / PIECES, -1, 0, i / PIECES, 1, 0); if (i) { const k = i * 2; index.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); } }
  const k = at.length / 3;
  at.push(-1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1); index.push(k, k + 1, k + 2, k, k + 2, k + 3);
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setIndex(index);
  return shape;
}

/** Streams of lights between the city and the places around it, for a page that shows how many go there and how many come. They fly through the air, because nobody knows which way each of them takes. */
export function streamsOf({ list, ground, scene, uniforms, scale, dense, spot, still, wake, tag, untag, tap }: Host) {
  const many = list.reduce((all, s) => all + countOf(s), 0), random = chance();
  const shape = lightShape(), attribute = (name: string, size: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(many * size), size); shape.setAttribute(name, a); return a; };
  const cities = attribute("aCity", 3), ends = attribute("aPlace", 3), inks = attribute("aInk", 3), lanes = attribute("aLane", 2), trips = attribute("aTrip", 4);
  const middle = new THREE.Vector3(0, ground(0, 0), 0), color = new THREE.Color();
  let next = 0;
  const all = list.map((stream, i) => {
    const [x, z] = spot(stream.at), at = new THREE.Vector3(x, ground(x, z), z), long = Math.hypot(x, z), trip = (TRIP[0] + TRIP[1] * Math.sqrt(long)) / ROUND, half = SPREAD * Math.sqrt(countOf(stream));
    for (const { color: ink, into, spots } of stream.flows) { color.setStyle(ink, THREE.LinearSRGBColorSpace); for (const [j, city] of spots.entries()) {
      const [cx, cz] = spot(city), turn = random() * 2 * Math.PI, far = Math.sqrt(random()) * stream.wide, ex = x + Math.cos(turn) * far, ez = z + Math.sin(turn) * far;
      cities.setXYZ(next, cx, ground(cx, cz) + 4, cz); ends.setXYZ(next, ex, ground(ex, ez) + 4, ez); color.toArray(inks.array, next * 3);
      // Two throws of the dice together land in the middle more often.
      const aside = random() + random() - 1, above = random() + random() - 1;
      lanes.setXY(next, ASIDE + half * (1 + aside), archOf(long) + half * above * 0.7);
      // They start one after another, so a stream never has gaps, and only by chance a little earlier or later.
      trips.setXYZW(next, (j + random()) / spots.length, trip, i, Number(into)); next++;
    } }
    const sign: Tag = Object.assign(tag(stream.name, at.clone().setY(at.y + 60), () => tap(stream.id)), { from: 90_000, whole: true });
    return { id: stream.id, at, long, half, sign, /** How much it shows beside the others, from 0 to 1. */ seen: 1 };
  });
  shape.instanceCount = many;
  const places = all.map(({ at }) => new THREE.Vector4(at.x, at.y, at.z, 0)), own = { uPlaces: { value: places }, uCity: { value: middle }, uScale: scale, uDense: { value: 1 }, uClock: { value: 0 }, uBack: { value: 0 } };
  const paint = new THREE.ShaderMaterial({ defines: { PLACES: Math.max(1, all.length), TAIL: TAIL.toFixed(1) }, vertexShader: streamVertex, fragmentShader: streamFragment, uniforms: { ...own, uNight: uniforms.uNight }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const mesh = Object.assign(new THREE.Mesh(shape, paint), { frustumCulled: false, renderOrder: 23 });
  scene.add(mesh);

  let chosen: string | null = null, time = 0, /** How far all of them have come into sight, below 0 on their way back, and where that should end: at 1, at -1, or at 0 for good. So they fade before they turn around. */ shown = 0, goal = 1;
  /** When there isn't room for every name, the chosen one comes first, and then those at the front of the list. */
  const rank = () => all.forEach((s, i) => { s.sign.fame = s.id === chosen ? 98 : 96 - i / 10; });
  rank();
  const v = new THREE.Vector3(), here = new THREE.Vector3();
  /** A spot on the middle of a stream, for lights that come into the city or for those that leave it. The shader does the same. */
  const onWay = ({ at, long, half }: (typeof all)[number], t: number, into: boolean) => {
    const [from, till] = into ? [at, middle] : [middle, at], mid = 4 * t * (1 - t), aside = ((ASIDE + half) * mid * (2 - mid)) / (long || 1);
    return here.lerpVectors(from, till, t).add(v.set((from.z - till.z) * aside, archOf(long) * mid, (till.x - from.x) * aside));
  };
  return {
    get chosen() { return chosen; },
    /** Lets a stream stand out, by its id, and gives the id. With null all show alike again. */
    choose<T extends string | null>(id: T): T { chosen = id; rank(); wake(); return id; },
    /** Lets every light go the way it came. */
    turn(back: boolean) { goal = back ? -1 : 1; wake(); },
    /** Lets them fade. */
    leave() { if (!goal) return; goal = 0; for (const s of all) untag(s.sign); wake(); },
    /** `flow` is 0 while someone holds the city still. It gives false once they are gone, and then nothing of this is needed. */
    step(dt: number, flow: number) {
      const by = still ? Infinity : dt / FADE;
      shown = toward(shown, goal, by); time = (time + flow) % ROUND;
      let moves = shown !== goal;
      all.forEach((s, i) => {
        const should = chosen === null || chosen === s.id ? 1 : DIM;
        if (s.seen !== should) { s.seen = toward(s.seen, should, by); moves = true; }
        places[i].w = s.seen * Math.abs(shown);
      });
      own.uClock.value = time / ROUND; own.uBack.value = Number(shown < 0); own.uDense.value = dense();
      if (moves) wake();
      return goal !== 0 || shown !== 0;
    },
    /** The stream at a spot on the screen, in pixels from the top left, and how far away it is there. One that a tap misses by less than `slack` pixels counts too. All of them meet in the city, so near their ends none counts, and people can still choose a house there. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number) {
      if (!goal) return null;
      const per = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
      let best: { id: string; far: number } | null = null, least = 1;
      for (const s of all) for (const into of [true, false]) {
        let was: [number, number] | null = null;
        for (let i = 3; i <= 21; i++) {
          onWay(s, i / 24, into);
          const far = camera.position.distanceTo(here), ahead = v.copy(here).applyMatrix4(camera.matrixWorldInverse).z < 0, mid = (i * (24 - i)) / 144;
          here.project(camera);
          const now: [number, number] | null = ahead && far > CLOSEST ? [(here.x * 0.5 + 0.5) * width - px, (0.5 - here.y * 0.5) * height - py] : null;
          if (now && was) {
            const dx = now[0] - was[0], dy = now[1] - was[1], t = Math.min(1, Math.max(0, -(was[0] * dx + was[1] * dy) / (dx * dx + dy * dy || 1))), off = Math.hypot(was[0] + dx * t, was[1] + dy * t) / ((s.half * 0.8 * mid * per) / far + slack);
            if (off < least) { least = off; best = { id: s.id, far }; }
          }
          was = now;
        }
      }
      return best;
    },
    /** For pictures and tests: how many lights there are, how far each stream shows, and which way they go. */
    status: () => ({ chosen, back: shown < 0, lights: many, time, all: all.map(({ id, seen }) => ({ id, seen: seen * Math.abs(shown) })) }),
    dispose() { if (goal) for (const s of all) untag(s.sign); mesh.removeFromParent(); shape.dispose(); paint.dispose(); },
  };
}
