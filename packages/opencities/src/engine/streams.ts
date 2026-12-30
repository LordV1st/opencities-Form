import * as THREE from "three";
import { beyond, type Piece, type Ways, waysOn } from "./fastest.ts";
import type { Ground } from "./hills.ts";
import { aimAt, far, heightsOf, shapeOf, sidesOf, split, type Point, type Strip } from "./ribbon.ts";
import { roadHeight } from "./road-height.ts";
import { lightFragment, lightVertex, roadFragment, roadVertex } from "./stream-shaders.ts";

type Spot = [lat: number, lon: number];
/** A road between two junctions, which are numbers from 0 on, with the seconds it takes and its line from the first to the second. */
export type Road = Piece & { line: Spot[] };
/** Some of the lights of a stream, all with the same color. `ends` are junctions in the city, one for each light, and the light starts or ends there. `into` says that they go into the city. `note` stands below the name of the place, behind a dot of that color, such as how many they are. */
export type Flow = { color: string; into: boolean; ends: number[]; note?: string };
/** Lights that go to and fro between the city and a place around it, one for each person or whatever else they count. */
export type Stream = { id: string; /** The junction where its lights leave the place and get there. */ end: number; /** What to write over the place. */ name: string; at: Spot; flows: Flow[] };
export type Streams = ReturnType<typeof streamsOf>;
type Tag = { node: HTMLElement; at: THREE.Vector3; from?: number; beyond?: number; fame?: number; whole?: boolean };
export type Host = {
  list: Stream[]; roads: Road[]; /** Whether people drive on the left here. */ left: boolean; ground: Ground; /** The roads on bridges, as in `roadHeight`. */ decks: readonly (readonly number[])[]; /** How far the map reaches from its middle, in meters. */ reach: number;
  scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; scale: THREE.IUniform<number>; /** Pixels of the screen for each pixel of the page. */ dense: () => number;
  /** From latitude and longitude to meters east and south of the middle of the map. */ spot: (at: Spot) => [x: number, z: number]; still: boolean; wake: () => void;
  /** Writes a name on the map that people can tap, and takes it away again. */
  tag: (text: string, at: THREE.Vector3, tap: () => void) => Tag; untag: (tag: Tag) => void; tap: (id: string) => void;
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
/** Meters between the points of a road, on the map and outside of it, so that it follows the ground. */
const STEP = 25, OUTSIDE = 250;
/** Half the width of a line in pixels, for so many people. */
const halfOf = (people: number) => 0.6 + 0.045 * Math.sqrt(people);
/** Pixels between two lines beside each other, and between them and the middle of the road. */
const GAP = 0.6;
/** How many numbers the shader gets for each light, and how many a road keeps for each of its points: after how many seconds people pass it, where it is, and which way is right there, east and south. */
const SIZE = 15, POINT = 6;

/** Numbers from 0 to 1 that are the same each time. */
const chance = () => { let s = 7; return () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; };
/** The number of the last of these that isn't more than `most`, where they rise and each stands `size` places after the one before. */
const lastOf = (list: ArrayLike<number>, most: number, size = 1) => { let lo = 0, hi = list.length / size; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (list[mid * size] > most) hi = mid; else lo = mid; } return lo; };
/** Goes from one number toward another, by so much at most. */
const toward = (from: number, to: number, by: number) => from + THREE.MathUtils.clamp(to - from, -by, by);

/** The light with its tail, and the glow around it, once for each light in `data`. */
function lightShape(data: THREE.InstancedInterleavedBuffer) {
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1], 3)).setIndex([0, 1, 3, 0, 3, 2, 4, 5, 6, 4, 6, 7]);
  for (const [name, size, from] of [["aHead", 4, 0], ["aTail", 4, 4], ["aSides", 4, 8], ["aInk", 3, 12]] as const) shape.setAttribute(name, new THREE.InterleavedBufferAttribute(data, size, from));
  return shape;
}

/** Writes how many go each way below the name of a place, in small, behind dots of their colors. */
function noted(tag: Tag, flows: Flow[]) {
  const notes = flows.filter((f) => f.note).map(({ color, note }) => {
    const text = document.createElement("span"), dot = document.createElement("span");
    dot.style.cssText = `display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px;background:${color}`;
    text.append(dot, note!);
    return text;
  });
  if (!notes.length) return;
  const row = document.createElement("span");
  row.style.cssText = "display:flex;gap:8px;justify-content:center;font-weight:500;font-size:12px";
  row.append(...notes); tag.node.append(row);
}

/** Streams of lights on the roads between the city and the places around it, for a page that shows how many go there and how many come. Each light takes the fastest way, and each road has a line that is wider the more of them take it. */
export function streamsOf({ list, roads, left, ground, decks, reach, scene, uniforms, scale, dense, spot, still, wake, tag, untag, tap }: Host) {
  const random = chance(), high = roadHeight(ground, decks), junctions = roads.reduce((n, r) => Math.max(n, r.from + 1, r.to + 1), 0), waysFrom = waysOn(junctions, roads);
  /** Each road with points close enough to follow the ground, as lines are drawn and as POINT says. Where people drive on the left, right is left. */
  const paths = roads.map(({ line: spots, time }) => {
    const rough = spots.map((at): Point => { const [x, z] = spot(at); return [x, -z]; }), line = rough.flatMap((p, i) => (i ? split(rough[i - 1], p, Math.ceil(far(p, rough[i - 1]) / (Math.max(Math.abs(p[0]), Math.abs(p[1])) > reach ? OUTSIDE : STEP)) || 1) : [p]));
    const side = left ? sidesOf(line).map(([x, y]): Point => [-x, -y]) : sidesOf(line), up = heightsOf(line, side, high), points = new Float32Array(line.length * POINT);
    let long = 0;
    line.forEach(([x, y], i) => { if (i) long += far(line[i - 1], line[i]); points.set([long, x, up[i], -y, side[i][0], -side[i][1]], i * POINT); });
    for (let i = 0; i < points.length; i += POINT) points[i] *= time / (long || 1);
    return { line, side, up, points };
  });

  /** Each stream with the fastest ways from its place to the whole city, and back from there. */
  const all = list.map((stream) => {
    const [x, z] = spot(stream.at), at = new THREE.Vector3(x, ground(x, z), z);
    const sign: Tag = Object.assign(tag(stream.name, at.clone().setY(at.y + 60), () => tap(stream.id)), { from: NAMED, beyond: CLOSEST, whole: true });
    noted(sign, stream.flows);
    return { ...stream, there: waysFrom(stream.end), home: waysFrom(stream.end, true), sign, /** How much it shows beside the others, from 0 to 1. */ seen: 1 };
  });
  type One = (typeof all)[number];
  /** The pieces of road between a place and a junction in the city, as `by` counts them, and after how many seconds a light gets onto each. */
  const wayOf = ({ by, time }: Ways, end: number, into: boolean) => {
    const pieces: number[] = [], starts: number[] = [];
    for (let n = end; by[n] >= 0; ) { const next = beyond(roads[by[n] >> 1], n); pieces.push(by[n]); starts.push(into ? time[next] : time[end] - time[n]); n = next; }
    return into ? { pieces: pieces.reverse(), starts: starts.reverse() } : { pieces, starts };
  };

  // They start one after another, so a stream never has large gaps, and only by chance a little earlier or later.
  const lights = all.flatMap((of) => of.flows.flatMap(({ color, into, ends }) => { const rgb = new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace).toArray(); return ends.map((end, j) => ({ of, end, into, color, rgb, start: ((j + random()) / ends.length) * ROUND, skips: random(), /** Between these two seconds of its way it can be seen. */ from: 0, till: 0, /** While it is on its way. */ way: null as ReturnType<typeof wayOf> | null })); }));

  /** How many people take each road, for each color and direction, as `by` counts the pieces. */
  type Used = Map<string, Float64Array>;
  const usedBy = (streams: One[], back: boolean) => {
    const used: Used = new Map();
    for (const s of streams) for (const { color, into, ends } of s.flows) {
      const { by, order } = into !== back ? s.there : s.home, on = new Float64Array(junctions), sum = used.get(color) ?? used.set(color, new Float64Array(roads.length * 2)).get(color)!;
      for (const end of ends) on[end]++;
      // From the far ends inward, each junction hands on all who come through it.
      for (let i = order.length - 1; i > 0; i--) { const n = order[i], step = by[n]; if (on[n]) { sum[step] += on[n]; on[beyond(roads[step >> 1], n)] += on[n]; } }
    }
    return used;
  };
  /** How many people take a road, in both directions. */
  const peopleOn = (used: Used, road: number) => { let n = 0; for (const sum of used.values()) n += sum[road * 2] + sum[road * 2 + 1]; return n; };
  let used: Used = new Map(), /** How many pixels beside the road each color has its line, on the right of those who drive there. */ lanes: Used = new Map(), /** How many pixels beside the road the last of these lines ends. */ edges = new Float64Array(roads.length * 2);
  /** Gives each color its lane. Where two colors go the same way, one lies beside the other. */
  const share = () => {
    edges = new Float64Array(roads.length * 2);
    lanes = new Map([...used].map(([color, sum]) => [color, sum.map((people, step) => { if (!people) return 0; const half = halfOf(people), at = edges[step] + GAP + half; edges[step] = at + half; return at; })]));
  };

  const own = { uScale: scale, uDense: { value: 1 }, uNight: uniforms.uNight, uFar: uniforms.uFar }, group = new THREE.Group();
  scene.add(group);
  /** Draws a shape, and from far away fainter where it lies behind houses and trees, too. Another one can take its place, so the shaders are made only once. */
  const layer = (vertexShader: string, fragmentShader: string, sees: [open: number, behind: number], renderOrder: number) => {
    const meshes = sees.map((see, i) => Object.assign(new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(undefined, new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms: { ...own, uSee: { value: see } }, transparent: true, depthWrite: false, depthFunc: i ? THREE.GreaterDepth : THREE.LessEqualDepth, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    })), { frustumCulled: false, renderOrder }));
    group.add(...meshes);
    return {
      fill(shape: THREE.BufferGeometry) { meshes[0].geometry.dispose(); for (const mesh of meshes) mesh.geometry = shape; },
      /** How much of it shows, from 0 to 1, and how much of that behind something else. */
      show(part: number, through: number) { meshes.forEach((mesh, i) => { const much = i ? part * through : part; mesh.material.uniforms.uSee.value = sees[i] * much; mesh.visible = much > 0.004; }); },
      dispose() { for (const { geometry, material } of meshes) { geometry.dispose(); material.dispose(); } },
    };
  };
  /** The lines of some streams together. */
  const linesOf = (used: Used) => shapeOf([...used].flatMap(([color, sum]) => paths.flatMap(({ line, side, up }, i) => [0, 1].flatMap((turned): Strip[] => {
    const step = i * 2 + turned, beside = lanes.get(color)![step];
    return sum[step] ? [{ line, side: turned ? side.map(([x, y]): Point => [-x, -y]) : side, up, shift: line.map(() => beside), wide: halfOf(sum[step]), color, of: 0 }] : [];
  })))).deleteAttribute("aEdge").deleteAttribute("aRoute");
  const base = layer(roadVertex, roadFragment, [0.5, 0.16], 22), lone = layer(roadVertex, roadFragment, [0.5, 0.16], 22), swarm = layer(lightVertex, lightFragment, [1, 0.25], 23);
  let /** Which way the lights and the lines of all are ready to go. */ faces: boolean | null = null, /** The chosen one, whose lines are drawn once more. */ alone: One | null = null;

  const data = new THREE.InstancedInterleavedBuffer(new Float32Array(lights.length * SIZE), SIZE).setUsage(THREE.DynamicDrawUsage), to = data.array as Float32Array, shape = lightShape(data);
  swarm.fill(shape);

  let chosen: string | null = null, time = 0, /** How far all of them have come into sight, below 0 on their way back, and where that should end: at 1, at -1, or at 0 for good. So they fade before they turn around. */ shown = 0, goal = 1;
  /** When there isn't room for every name, the chosen one comes first, and then those at the front of the list. */
  const rank = () => all.forEach((s, i) => { s.sign.fame = s.id === chosen ? 98 : 96 - i / 10; });
  rank();
  /** Writes where a light is after so many seconds on its way, from `o` on, and which way is right there, from `s` on. It gives the piece of road. */
  const write = ({ pieces, starts }: ReturnType<typeof wayOf>, now: number, o: number, s: number) => {
    const piece = lastOf(starts, now), step = pieces[piece], turned = step & 1, { points } = paths[step >> 1], gone = Math.max(0, now - starts[piece]), t = turned ? points[points.length - POINT] - gone : gone;
    const a = Math.min(lastOf(points, t, POINT) * POINT, points.length - 2 * POINT), b = a + POINT, k = THREE.MathUtils.clamp((t - points[a]) / (points[b] - points[a] || 1), 0, 1), right = turned ? -1 : 1;
    for (let i = 0; i < 3; i++) to[o + i] = points[a + 1 + i] + (points[b + 1 + i] - points[a + 1 + i]) * k;
    for (let i = 0; i < 2; i++) to[s + i] = right * (points[a + 4 + i] + (points[b + 4 + i] - points[a + 4 + i]) * k);
    return step;
  };
  /** Gets the lights and the lines ready for one of the two ways. */
  const face = (back: boolean) => {
    used = usedBy(all, back); share();
    for (const light of lights) {
      const into = light.into !== back, takes = (into ? light.of.there : light.of.home).time[light.end], skip = light.skips * Math.min(SPREAD, takes / 4);
      light.way = null; light.from = into ? skip : 0;
      // Nobody gets to a junction without a road.
      light.till = takes === Infinity ? 0 : into ? takes : takes - skip;
    }
    base.fill(linesOf(used)); faces = back; alone = null;
  };
  return {
    get chosen() { return chosen; },
    /** Lets a stream stand out, by its id, and gives the id. With null all show alike again. */
    choose<T extends string | null>(id: T): T { chosen = id; rank(); wake(); return id; },
    /** Lets every light go the way it came. */
    turn(back: boolean) { goal = back ? -1 : 1; wake(); },
    /** Lets them fade. */
    leave() { if (!goal) return; goal = 0; for (const s of all) untag(s.sign); wake(); },
    /** `flow` is 0 while someone holds the city still, and `away` how far away the view is, or over the ground when someone roams. It gives false once they are gone, and then nothing of this is needed. */
    step(dt: number, flow: number, away: number) {
      const by = still ? Infinity : dt / FADE, pace = Math.max(1, away / PACE), rise = RISE * pace;
      shown = toward(shown, goal, by); time = (time + flow * pace) % ROUND;
      let moves = shown !== goal;
      for (const s of all) { const should = chosen === null || chosen === s.id ? 1 : DIM; if (s.seen !== should) { s.seen = toward(s.seen, should, by); moves = true; } }
      const back = shown < 0, see = Math.abs(shown), one = all.find((s) => s.id === chosen), others = Math.min(...all.map((s) => s.seen)), /** Whoever looks at houses sees no road through their roofs. */ through = THREE.MathUtils.smoothstep(away, CLOSEST, CLOSEST * 2);
      if (faces !== back) face(back);
      if (one && alone !== one) { lone.fill(linesOf(usedBy([one], back))); alone = one; }
      // Its own lines stand out as much as those of the others give way, also while they come back.
      base.show(see * others, through); lone.show(alone ? see * alone.seen * (1 - others) : 0, through); swarm.show(1, through);

      let o = 0;
      for (const light of lights) {
        const { from, till } = light, gone = time < light.start ? time - light.start + ROUND : time - light.start;
        if (gone >= till || gone < from) { light.way = null; continue; }
        const { of, color, rgb } = light, into = light.into !== back, way = (light.way ??= wayOf(into ? of.there : of.home, light.end, into)), step = write(way, gone, o, o + 8);
        write(way, Math.max(from, gone - TAIL * pace), o + 4, o + 10);
        to[o + 3] = lanes.get(color)![step];
        to[o + 7] = see * of.seen * Math.min(1, (gone - from) / rise, (till - gone) / rise);
        to[o + 12] = rgb[0]; to[o + 13] = rgb[1]; to[o + 14] = rgb[2];
        o += SIZE;
      }
      shape.instanceCount = o / SIZE; data.clearUpdateRanges(); data.addUpdateRange(0, o); data.needsUpdate = true;
      own.uDense.value = dense();
      if (moves) wake();
      return goal !== 0 || shown !== 0;
    },
    /** The stream at a spot on the screen, in pixels from the top left, and how far away it is there. A road whose lines a tap misses by less than `slack` pixels counts too. Where several share it, it is the one with the most people there. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number) {
      if (!goal || faces === null) return null;
      const aim = aimAt(px, py, camera, width, height);
      let best: { road: number; off: number; far: number } | null = null;
      for (const [road, path] of paths.entries()) {
        const edge = Math.max(edges[road * 2], edges[road * 2 + 1]), hit = edge ? aim.strip(path, { uWide: { value: edge }, uLeast: { value: 0 }, uLift: { value: 0 } }, slack) : null;
        if (hit && hit.far > CLOSEST && hit.off < (best?.off ?? 1)) best = { road, ...hit };
      }
      if (!best) return null;
      const { road, far } = best, back = faces, people = all.map((s) => peopleOn(usedBy([s], back), road));
      return { id: all[people.indexOf(Math.max(...people))].id, far };
    },
    /** For pictures and tests: how many lights there are and how many are on their way, how far each stream shows, and which way they go. */
    status: () => ({ chosen, back: shown < 0, lights: lights.length, going: shape.instanceCount, time, all: all.map(({ id, seen }) => ({ id, seen: seen * Math.abs(shown) })) }),
    dispose() { if (goal) for (const s of all) untag(s.sign); for (const it of [base, lone, swarm]) it.dispose(); group.removeFromParent(); },
  };
}
