import * as THREE from "three";
import { fastest, type Piece } from "./fastest.ts";
import type { Ground } from "./hills.ts";
import { aimAt, heightsOf, shapeOf, sidesOf, type Point, type Strip } from "./ribbon.ts";
import { roadHeight } from "./road-height.ts";
import { lightFragment, lightVertex, roadFragment, roadVertex } from "./stream-shaders.ts";

type Spot = [lat: number, lon: number];
/** A road between two junctions, which are numbers from 0 on, with the seconds it takes and its line from the first to the second. */
export type Road = Piece & { line: Spot[] };
/** Some of the lights of a stream, all with the same color. `ends` are junctions in the city, one for each light, and the light starts or ends there. `into` says that they go into the city. */
export type Flow = { color: string; into: boolean; ends: number[] };
/** Lights that go to and fro between the city and a place around it, one for each person or whatever else they count. */
export type Stream = { id: string; /** The junction where its lights leave the place and get there. */ end: number; /** What to write over the place. */ name: string; /** Such as numbers, to write below the name, each behind a dot of its color. */ notes?: { color: string; text: string }[]; at: Spot; flows: Flow[] };
export type Streams = ReturnType<typeof streamsOf>;
type Tag = { node: HTMLElement; at: THREE.Vector3; from?: number; fame?: number; whole?: boolean };
type Host = {
  list: Stream[]; roads: Road[]; ground: Ground; /** The roads on bridges, as in `roadHeight`. */ decks: readonly (readonly number[])[]; /** How far the map reaches from its middle, in meters. */ reach: number;
  scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; scale: THREE.IUniform<number>; /** Pixels of the screen for each pixel of the page. */ dense: () => number;
  /** From latitude and longitude to meters east and south of the middle of the map. */ spot: (at: Spot) => [x: number, z: number]; still: boolean; wake: () => void;
  /** Writes a name on the map that people can tap, and takes it away again. */
  tag: (stream: Stream, at: THREE.Vector3, tap: () => void) => Tag; untag: (tag: Tag) => void; tap: (id: string) => void;
};

/** Everybody sets out once within so many seconds of the time on the road: two and a half hours. */
const ROUND = 9000;
/** That time goes faster the farther away the view is, by its meters for each second, so lights are as fast on the screen from everywhere. Up close it is the real one. */
const PACE = 300;
/** A light shows where it was so many seconds ago, up to the end of its tail, and it takes that long to come up and to go out. */
const TAIL = 0.16, RISE = 0.5;
/** Lights start somewhere on the first part of their way out of a place, so many seconds at most, because people live all over it. */
const SPREAD = 90;
/** How long they take to show up, to go and to turn around, and to give way to the chosen stream, in seconds. */
const FADE = 0.7;
/** How much the others show while a stream is chosen. */
const DIM = 0.1;
/** A tap means a stream from so many meters away. Whoever is closer looks at the houses, with the lights all around. */
const CLOSEST = 2500;
/** The names of the places show from so many meters away, which is everywhere, and never to someone that close. */
const NAMED = 90_000;
/** Meters between the points of a road, on the map and beyond it, so that it follows the ground. */
const STEP = [25, 250];
/** Half the width of a line in pixels, for so many people. */
const halfOf = (people: number) => 0.6 + 0.045 * Math.sqrt(people);
/** Pixels between two lines beside each other, and between them and the middle of the road. */
const GAP = 0.6;
/** How many numbers the shader gets for each light. */
const SIZE = 15;

/** Numbers from 0 to 1 that are the same each time. */
const chance = () => { let s = 7; return () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; };
/** Goes from one number toward another, by so much at most. */
const toward = (from: number, to: number, by: number) => from + THREE.MathUtils.clamp(to - from, -by, by);

/** The light with its tail, and the glow around it, once for each light in `data`. */
function lightShape(data: THREE.InstancedInterleavedBuffer) {
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1], 3)).setIndex([0, 1, 3, 0, 3, 2, 4, 5, 6, 4, 6, 7]);
  for (const [name, size, from] of [["aHead", 4, 0], ["aTail", 4, 4], ["aSides", 4, 8], ["aInk", 3, 12]] as const) shape.setAttribute(name, new THREE.InterleavedBufferAttribute(data, size, from));
  return shape;
}

/** Streams of lights on the roads between the city and the places around it, for a page that shows how many go there and how many come. Each light takes the fastest way, and each road has a line that is wider the more of them take it. */
export function streamsOf({ list, roads, ground, decks, reach, scene, uniforms, scale, dense, spot, still, wake, tag, untag, tap }: Host) {
  const random = chance(), high = roadHeight(ground, decks), junctions = roads.reduce((n, r) => Math.max(n, r.from + 1, r.to + 1), 0);
  /** Each road with points close enough to follow the ground: where they are, which way is right there, and after how many seconds people pass them. */
  const paths = roads.map(({ line, time }) => {
    const rough = line.map((at): Point => { const [x, z] = spot(at); return [x, -z]; }), points = rough.flatMap((p, i) => {
      if (!i) return [p];
      const q = rough[i - 1], n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / STEP[Number(Math.max(Math.abs(p[0]), Math.abs(p[1])) > reach)]) || 1;
      return Array.from({ length: n }, (_, k): Point => [q[0] + ((p[0] - q[0]) * (k + 1)) / n, q[1] + ((p[1] - q[1]) * (k + 1)) / n]);
    }), side = sidesOf(points), at = [0];
    for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const long = at[at.length - 1] || 1;
    return { line: points, side, up: heightsOf(points, side, high), at: at.map((m) => (m / long) * time) };
  });

  /** One stream with the fastest ways from its place to the whole city, and back from there. */
  const all = list.map((stream) => {
    const [x, z] = spot(stream.at), at = new THREE.Vector3(x, ground(x, z), z);
    const sign: Tag = Object.assign(tag(stream, at.clone().setY(at.y + 60), () => tap(stream.id)), { from: NAMED, whole: true });
    return { ...stream, there: fastest(junctions, roads, stream.end), home: fastest(junctions, roads, stream.end, true), sign, /** How much it shows beside the others, from 0 to 1. */ seen: 1 };
  });
  type One = (typeof all)[number];
  /** The way of a light: the pieces of road as `fastest` counts them, and when it gets onto each. */
  const wayOf = ({ there, home }: One, end: number, into: boolean) => {
    const pieces: number[] = [];
    for (let n = end, by = into ? there.by : home.by; by[n] >= 0; ) { const step = by[n], road = roads[step >> 1]; pieces.push(step); n = (step & 1) === Number(into) ? road.to : road.from; }
    if (into) pieces.reverse();
    let time = 0;
    return { pieces, starts: pieces.map((step) => { const now = time; time += roads[step >> 1].time; return now; }) };
  };

  const many = list.reduce((n, s) => n + s.flows.reduce((m, f) => m + f.ends.length, 0), 0), color = new THREE.Color();
  // They start one after another, so a stream never has large gaps, and only by chance a little earlier or later.
  const lights = all.flatMap((of) => of.flows.flatMap(({ color: ink, into, ends }) => { const rgb = color.setStyle(ink, THREE.LinearSRGBColorSpace).toArray(); return ends.map((end, j) => ({ of, end, into, ink, rgb, start: ((j + random()) / ends.length) * ROUND, skips: random(), way: null as ReturnType<typeof wayOf> | null, /** The piece that it is on. */ on: 0 })); }));

  /** How many people take each road, for each color and direction, as `fastest` counts the pieces. */
  const usedBy = (streams: One[], back: boolean) => {
    const used = new Map<string, Float64Array>();
    for (const s of streams) for (const { color: ink, into, ends } of s.flows) {
      const { by, time } = into !== back ? s.there : s.home, on = new Float64Array(junctions), sum = used.get(ink) ?? used.set(ink, new Float64Array(roads.length * 2)).get(ink)!;
      for (const end of ends) on[end]++;
      // From the far ends inward, each junction hands on all who come through it.
      for (const n of Array.from(time.keys()).filter((n) => by[n] >= 0).sort((a, b) => time[b] - time[a])) if (on[n]) { const step = by[n], { from, to } = roads[step >> 1]; sum[step] += on[n]; on[from === n ? to : from] += on[n]; }
    }
    return used;
  };
  type Used = ReturnType<typeof usedBy>;
  /** How many pixels beside the road each color has its line, on the right of those who drive there. Where two colors go the same way, one lies beside the other. */
  const lanesOf = (used: Used) => {
    const taken = new Float64Array(roads.length * 2);
    return new Map([...used].map(([ink, sum]) => [ink, sum.map((people, step) => { if (!people) return 0; const half = halfOf(people), at = taken[step] + GAP + half; taken[step] = at + half; return at; })]));
  };
  /** The lines of these streams together. */
  const linesOf = (used: Used, lanes: Used) => shapeOf([...used].flatMap(([ink, sum], of) => paths.flatMap(({ line, side, up }, i) => [0, 1].flatMap((turned): Strip[] => {
    const step = i * 2 + turned, people = sum[step], beside = lanes.get(ink)![step];
    return people ? [{ line, side: turned ? side.map(([x, y]): Point => [-x, -y]) : side, up, shift: line.map(() => beside), wide: halfOf(people), color: ink, of }] : [];
  }))));

  let used: Used = new Map(), lanes: Used = new Map();
  const own = { uScale: scale, uDense: { value: 1 }, uNight: uniforms.uNight, uFar: uniforms.uFar }, look = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const group = new THREE.Group();
  scene.add(group);
  /** Draws a shape twice, so that some of it shows through houses and trees too. */
  const drawn = (shape: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, sees: [through: number, open: number], renderOrder: number) => {
    const meshes = sees.map((see, i) => Object.assign(new THREE.Mesh(shape, new THREE.ShaderMaterial({ ...look, depthTest: Boolean(i), vertexShader, fragmentShader, uniforms: { ...own, uSee: { value: see } } })), { frustumCulled: false, renderOrder: renderOrder + i / 10 }));
    group.add(...meshes);
    return {
      /** How much of it shows, from 0 to 1. */
      show(part: number) { meshes.forEach((mesh, i) => { mesh.material.uniforms.uSee.value = sees[i] * part; mesh.visible = part > 0.004; }); },
      dispose() { group.remove(...meshes); shape.dispose(); for (const { material } of meshes) material.dispose(); },
    };
  };
  const roadsFor = (streams: One[], back: boolean) => drawn(linesOf(usedBy(streams, back), lanes), roadVertex, roadFragment, [0.16, 0.42], 22);
  let /** The lines of all, for the way they go right now. */ base: ReturnType<typeof drawn> | null = null, /** Those of the chosen one alone. */ lone: (ReturnType<typeof drawn> & { of: One }) | null = null, /** Which way both go. */ way: boolean | null = null;

  const data = new THREE.InstancedInterleavedBuffer(new Float32Array(many * SIZE), SIZE).setUsage(THREE.DynamicDrawUsage), shape = lightShape(data);
  const swarm = drawn(shape, lightVertex, lightFragment, [0.25, 1], 23);

  let chosen: string | null = null, time = 0, /** How far all of them have come into sight, below 0 on their way back, and where that should end: at 1, at -1, or at 0 for good. So they fade before they turn around. */ shown = 0, goal = 1;
  /** When there isn't room for every name, the chosen one comes first, and then those at the front of the list. */
  const rank = () => all.forEach((s, i) => { s.sign.fame = s.id === chosen ? 98 : 96 - i / 10; });
  rank();
  /** Writes where a light is after so many seconds on its way: three numbers for the spot, from `o` on, and two for its right side, from `s` on. */
  const write = ({ way }: (typeof lights)[number], now: number, piece: number, o: number, s: number) => {
    const { pieces, starts } = way!;
    while (piece && starts[piece] > now) piece--;
    const step = pieces[piece], turned = step & 1, { line, side, up, at } = paths[step >> 1], gone = Math.max(0, now - starts[piece]), t = turned ? at[at.length - 1] - gone : gone, to = data.array as Float32Array;
    let lo = 0, hi = at.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (at[mid] > t) hi = mid; else lo = mid; }
    const k = THREE.MathUtils.clamp((t - at[lo]) / (at[hi] - at[lo] || 1), 0, 1), mix = (a: number, b: number) => a + (b - a) * k, right = turned ? -1 : 1;
    to[o] = mix(line[lo][0], line[hi][0]); to[o + 1] = mix(up[lo], up[hi]); to[o + 2] = -mix(line[lo][1], line[hi][1]);
    to[s] = right * mix(side[lo][0], side[hi][0]); to[s + 1] = -right * mix(side[lo][1], side[hi][1]);
    return step;
  };
  return {
    get chosen() { return chosen; },
    /** Lets a stream stand out, by its id, and gives the id. With null all show alike again. */
    choose<T extends string | null>(id: T): T { chosen = id; rank(); wake(); return id; },
    /** Lets every light go the way it came. */
    turn(back: boolean) { goal = back ? -1 : 1; wake(); },
    /** Lets them fade. */
    leave() { if (!goal) return; goal = 0; for (const s of all) untag(s.sign); wake(); },
    /** `flow` is 0 while someone holds the city still, and `distance` how far away the view is. It gives false once they are gone, and then nothing of this is needed. */
    step(dt: number, flow: number, distance: number) {
      const by = still ? Infinity : dt / FADE, pace = Math.max(1, distance / PACE);
      shown = toward(shown, goal, by); time = (time + flow * pace) % ROUND;
      let moves = shown !== goal;
      for (const s of all) { const should = chosen === null || chosen === s.id ? 1 : DIM; if (s.seen !== should) { s.seen = toward(s.seen, should, by); moves = true; } s.sign.from = distance > CLOSEST ? NAMED : 1; }
      const back = shown < 0, see = Math.abs(shown);
      if (way !== back) {
        base?.dispose(); lone?.dispose(); lone = null; way = back;
        used = usedBy(all, back); lanes = lanesOf(used); base = roadsFor(all, back);
        for (const light of lights) light.way = null;
      }
      const one = all.find((s) => s.id === chosen), others = Math.min(...all.map((s) => s.seen));
      if (one && lone?.of !== one) { lone?.dispose(); lone = { ...roadsFor([one], back), of: one }; }
      // Its own lines stand out as much as those of the others give way, also while they come back.
      base!.show(see * others); lone?.show(see * lone.of.seen * (1 - others));

      let o = 0;
      for (const light of lights) {
        const { of, end, into: goesIn, ink, rgb, start, skips } = light, into = goesIn !== back, gone = (time - start + ROUND) % ROUND, takes = (into ? of.there : of.home).time[end], skip = skips * Math.min(SPREAD, takes / 4), from = into ? skip : 0, till = into ? takes : takes - skip;
        if (gone >= till || gone < from || takes === Infinity) { light.way = null; continue; }
        if (!light.way) { light.way = wayOf(of, end, into); light.on = 0; }
        const { pieces, starts } = light.way;
        while (light.on < pieces.length - 1 && starts[light.on + 1] <= gone) light.on++;
        const step = write(light, gone, light.on, o, o + 8), rise = RISE * pace, to = data.array as Float32Array;
        write(light, Math.max(from, gone - TAIL * pace), light.on, o + 4, o + 10);
        to[o + 3] = lanes.get(ink)![step];
        to[o + 7] = see * of.seen * Math.min(1, (gone - from) / rise, (till - gone) / rise);
        to[o + 12] = rgb[0]; to[o + 13] = rgb[1]; to[o + 14] = rgb[2];
        o += SIZE;
      }
      shape.instanceCount = o / SIZE; data.clearUpdateRanges(); data.addUpdateRange(0, o); data.needsUpdate = true;
      own.uDense.value = dense();
      if (moves) wake();
      return goal !== 0 || shown !== 0;
    },
    /** The stream at a spot on the screen, in pixels from the top left, and how far away it is there. A road that a tap misses by less than `slack` pixels counts too. Where several share it, it is the one with the most people there. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number) {
      if (!goal) return null;
      const aim = aimAt(px, py, camera, width, height), wide = { uWide: { value: 3 }, uLeast: { value: 0 }, uLift: { value: 0 } };
      let best: { step: number; far: number } | null = null, least = 1;
      paths.forEach((path, i) => {
        if (![...used.values()].some((sum) => sum[i * 2] || sum[i * 2 + 1])) return;
        const hit = aim.strip(path, wide, slack);
        if (hit && hit.far > CLOSEST && hit.off < least) { least = hit.off; best = { step: i, far: hit.far }; }
      });
      if (!best) return null;
      const { step, far } = best as { step: number; far: number };
      const counted = all.map((s) => { let n = 0; for (const sum of usedBy([s], goal < 0).values()) n += sum[step * 2] + sum[step * 2 + 1]; return { id: s.id, n }; }).sort((a, b) => b.n - a.n);
      return { id: counted[0].id, far };
    },
    /** For pictures and tests: how many lights there are and how many are on their way, how far each stream shows, and which way they go. */
    status: () => ({ chosen, back: shown < 0, lights: many, going: shape.instanceCount, time, all: all.map(({ id, seen }) => ({ id, seen: seen * Math.abs(shown) })) }),
    dispose() { if (goal) for (const s of all) untag(s.sign); base?.dispose(); lone?.dispose(); swarm.dispose(); group.removeFromParent(); },
  };
}
