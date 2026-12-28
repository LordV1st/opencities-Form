import * as THREE from "three";
import type { Ground } from "./hills.ts";
import type { Crowd } from "./people.ts";

/** The file `strolls.json`: lines through pedestrian streets and squares, from one shop to another. Each is a list of tenths of a meter east and north, first of its start and then from each point to the next. */
export type StrollsFile = { source: string; license: string; read: string; ways: number[][] };
export type Passers = ReturnType<typeof passersOf>;
type Host = { file: StrollsFile; scene: THREE.Scene; ground: Ground; /** The city's light, haze, weather and shadows. */ uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; small: boolean; scale: THREE.IUniform<number>; wake: () => void };
type Triple = [number, number, number];
/** A way with its points in the scene's meters, and how far along it each of them is. */
export type Stroll = { line: [x: number, z: number][]; along: number[]; long: number };
/** Those who take a way together, one behind the other in the list of figures, and how: when they set out, how fast they walk, how long they stay inside, and from which share of the usual crowd on they are out. */
export type Party = { way: Stroll; who: { figure: number; beside: number; size: number; seed: number; top: Triple; legs: Triple; hair: Triple }[]; starts: number; speed: number; stays: number; rank: number };

/** Meters from the eye within which people are drawn, and within which they are loaded. */
const FAR = 330, LOADS = 420;
/** Who walks together, as places in the list of figures: Anna, Helga, Karin, Willi, Jan and Mia. */
const TOGETHER = [[2], [4], [0, 5], [3], [1, 3], [0], [1], [4, 2], [2], [4], [3], [1, 2]];
/** Someone keeps this far to the right of their line, and two people this far apart. */
const RIGHT = 0.3, APART = 0.62;
/** Meters over which someone turns up at a door, and over which their direction is taken. */
const DOOR = 0.9, AHEAD = 0.7;
/** Meters ahead from which they step aside for a visitor who walks there, and how far away they stay. */
const SEES = 3, ROOM = 0.8;
const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace).toArray() as Triple;
const TOPS = ["#33475c", "#7c2f33", "#5d5f4a", "#2f4a3d", "#8a8f94", "#c9b48e", "#3b3d42", "#a9553f", "#5b6f86", "#6b4f63", "#d5d2ca", "#2b3447"].map(rgb), LEGS = ["#34435c", "#2b2d33", "#54524e", "#46597a", "#6d6354", "#3a3a40"].map(rgb), KID = ["#c0584a", "#3f7f93", "#d0a23c"].map(rgb);
/** Colors of hair that suit each figure. */
const HAIR = [["#7a5636", "#b08a55", "#3b2a20"], ["#d3d1cc", "#a9a6a0", "#8d8078"], ["#3b2a20", "#5e4630", "#553226"], ["#8d8078"], ["#5e4630", "#2b2320", "#a07c4f"], ["#b08a55", "#7a5636", "#4a3527"]].map((l) => l.map(rgb));

/** A number between 0 and 1 that is always the same for `n`. */
const chance = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const pick = <T>(list: readonly T[], n: number) => list[Math.floor(chance(n) * list.length)];

/** The ways of the file, in the scene's meters. */
export const strollsIn = ({ ways }: Pick<StrollsFile, "ways">): Stroll[] => ways.map((d) => {
  let [x, z, long] = [0, 0, 0];
  const line: Stroll["line"] = [], along: number[] = [];
  for (let i = 0; i + 1 < d.length; i += 2) { const [dx, dz] = [d[i] / 10, -d[i + 1] / 10]; x += dx; z += dz; if (i) long += Math.hypot(dx, dz); line.push([x, z]); along.push(long); }
  return { line, along, long };
});
/** Who walks where. */
export const partiesOf = (ways: Stroll[]): Party[] => ways.map((way, i) => {
  const list = TOGETHER[i % TOGETHER.length];
  return {
    way, rank: chance(i + 0.3), starts: chance(i + 0.6), stays: 12 + 50 * chance(i + 0.9),
    // Children and old people are slower, and nobody leaves the other one behind.
    speed: (list.includes(5) ? 1.02 : list.includes(1) || list.includes(3) ? 1.08 : 1.3) + 0.14 * chance(i + 0.4),
    who: list.map((figure, k) => ({ figure, beside: RIGHT + k * APART, size: figure === 5 ? 0.92 + 0.14 * chance(i + 0.7) : 0.965 + 0.07 * chance(i + k * 0.1 + 0.7), seed: chance(i * 3 + k + 0.2), top: pick(figure === 5 ? KID : TOPS, i * 5 + k), legs: pick(LEGS, i * 7 + k), hair: pick(HAIR[figure], i * 11 + k) })),
  };
});
/** A spot `s` meters along a way. */
const spotAt = ({ line, along, long }: Stroll, s: number): [number, number] => {
  const at = Math.min(long, Math.max(0, s));
  let [a, b] = [0, along.length - 1];
  while (b - a > 1) { const m = (a + b) >> 1; if (along[m] <= at) a = m; else b = m; }
  const t = (at - along[a]) / (along[b] - along[a] || 1);
  return [line[a][0] + (line[b][0] - line[a][0]) * t, line[a][1] + (line[b][1] - line[a][1]) * t];
};
/** Where a party is after some seconds: the spot, which way they walk, how far they have come, and how much of them shows. Null while they are inside. They go there and back again. */
export function partyAt({ way, starts, speed, stays }: Party, clock: number) {
  const takes = way.long / speed, whole = 2 * (takes + stays), t = (((clock + starts * whole) % whole) + whole) % whole, back = t >= takes + stays, s = (back ? t - takes - stays : t) * speed;
  if (s >= way.long) return null;
  const e = back ? -1 : 1, here = back ? way.long - s : s, [x, z] = spotAt(way, here), [ax, az] = spotAt(way, here - e * AHEAD), [bx, bz] = spotAt(way, here + e * AHEAD);
  return { x, z, turn: Math.atan2(bx - ax, bz - az), gone: s, show: Math.min(1, s / DOOR, (way.long - s) / DOOR) };
}
/** Meters that `many` people step to the right, or to the left if less than 0, for someone who is `ahead` of them and that far to their `right`. `side` is where they went a moment ago, or 0. */
export function asideOf(many: number, ahead: number, right: number, side: number): [by: number, side: number] {
  if (Math.abs(ahead) > SEES || Math.abs(right) > SEES) return [0, 0];
  const ways = [Math.min(0, right - ROOM - RIGHT - (many - 1) * APART), Math.max(0, right + ROOM - RIGHT)], to = side || (-ways[0] < ways[1] ? -1 : 1), near = Math.min(1, (SEES - Math.abs(ahead)) / (SEES - ROOM));
  return [ways[to < 0 ? 0 : 1] * near * near * (3 - 2 * near), to];
}

/** People who stroll through the pedestrian streets. They are made up, and their shapes come only when someone looks at such a street from close by. */
export function passersOf({ file, scene, ground, uniforms, defines, small, scale, wake }: Host) {
  const group = new THREE.Group(), parties = partiesOf(strollsIn(file)), box = new THREE.Box3(), /** Who goes out at all right now. That is settled while they are inside. */ out: boolean[] = [], /** Which way they step aside. */ sides: number[] = [];
  for (const { way } of parties) for (const [x, z] of way.line) box.expandByPoint(new THREE.Vector3(x, 0, z));
  scene.add(group);
  let crowd: Crowd | null = null, called = false, gone = false, clock = 0;
  const call = async () => {
    called = true;
    const [{ peopleOf }, shapes, sheets] = await Promise.all([import("./people.ts"), import("./people/passers.ts"), small ? import("./people/passers-small.ts") : import("./people/passers-large.ts")]);
    if (gone) return;
    const made = peopleOf({ ...shapes, ...sheets }, { group, uniforms, defines, small, most: parties.reduce((n, p) => n + p.who.length, 0) });
    crowd = made;
    await made.ready;
    wake();
  };
  return {
    /** Moves everybody on by `flow` seconds, seen from `eye` toward `look`. They step aside for a `visitor` who walks there. */
    step(flow: number, eye: THREE.Vector3, look: THREE.Vector3, visitor?: THREE.Vector3) {
      clock += flow;
      const near = box.distanceToPoint(eye);
      group.visible = near < FAR;
      if (near < LOADS && !called) call().catch(() => {});
      if (!crowd || !group.visible) return;
      // In the dark and in bad weather most people stay at home.
      const usual = (1 - 0.8 * uniforms.uNight.value) * (1 - 0.6 * uniforms.uStorm.value);
      crowd.begin(eye, look, scale.value);
      parties.forEach((p, i) => {
        const now = partyAt(p, clock);
        if (!now) { out[i] = p.rank < usual; return; }
        if (!(out[i] ??= p.rank < usual)) return;
        const c = Math.cos(now.turn), s = Math.sin(now.turn), [dx, dz] = visitor ? [visitor.x - now.x, visitor.z - now.z] : [0, 0], [by, side] = visitor ? asideOf(p.who.length, dx * s + dz * c, dz * s - dx * c, sides[i] ?? 0) : [0, 0];
        sides[i] = side;
        p.who.forEach(({ figure, beside, size, seed, top, legs, hair }, k) => {
          // To the right of someone who looks along z is -x. Two people turn to each other now and then.
          const x = now.x - c * (beside + by), z = now.z + s * (beside + by), talks = p.who.length > 1 ? 0.55 * Math.max(0, Math.sin(clock * 0.23 + p.starts * 40 + k * 1.3)) * (k ? 1 : -1) : 0.3 * Math.sin(clock * 0.31 + seed * 30) ** 3;
          crowd!.put({ who: figure, x, y: ground(x, z), z, turn: now.turn, size, show: now.show, gone: now.gone / size, walk: 1, look: [talks, figure === 5 && talks ? 0.2 : 0], time: clock, seed, top, legs, hair });
        });
      });
      crowd.end();
    },
    /** How many people are on the picture. */
    get drawn() { return crowd && group.visible ? crowd.drawn : 0; },
    dispose() { gone = true; crowd?.dispose(); group.removeFromParent(); },
  };
}
