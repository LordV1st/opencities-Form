import * as THREE from "three";
import { spotAt, wayOf, type Way } from "./bus-times.ts";
import { crowdLater } from "./crowd.ts";
import { rollOf } from "./facades.ts";
import type { Ground } from "./hills.ts";
import type { Figure } from "./people-pose.ts";
import type { PeopleHost } from "./people.ts";
import type { Body } from "./traffic.ts";

/** The file `strolls.json`: lines through pedestrian streets and squares, from one shop to another. Each is a list of tenths of a meter east and north, first of its start and then from each point to the next. `room` says for each of their pieces how far it is to the next wall or thing, in tenths of a meter too. */
export type StrollsFile = { source: string; license: string; read: string; ways: number[][]; room: number[][] };
export type Passers = ReturnType<typeof passersOf>;
type Host = Omit<PeopleHost, "group" | "most"> & { file: StrollsFile; scene: THREE.Scene; ground: Ground };
type Triple = [number, number, number];
type Stands = readonly { x: number; z: number }[] | null;
/** Those who take a way together, one beside the other, and how: when they set out, how fast they walk, how long they stay inside, and from which share of the usual crowd on they are out. */
export type Party = { way: Way; /** Meters of free ground to each side of every piece of the way. */ room: number[]; who: { figure: number; beside: number; size: number; seed: number; child: boolean; top: Triple; legs: Triple; hair?: Triple }[]; starts: number; speed: number; stays: number; rank: number };

/** Meters from the eye within which people are drawn, and within which they are loaded. */
const FAR = 330, LOADS = 420;
/** Who walks together, by the names of the figures. The ways take these in turn. */
const TOGETHER = [["karin"], ["jan"], ["anna", "mia"], ["willi"], ["helga", "willi"], ["anna"], ["helga"], ["jan", "karin"], ["karin"], ["jan"], ["willi"], ["helga", "karin"]];
/** Someone keeps this far to the right of their line, two people are this far apart, and half of someone is this wide. */
const RIGHT = 0.3, APART = 0.62, HALF = 0.25;
/** Meters that people need on each side of a line, there and back, for the builder that lays it. */
export const NEEDS = RIGHT + APART + HALF;
/** Meters over which someone turns up at a door, and over which their direction is taken. */
const DOOR = 0.9, AHEAD = 0.7;
/** Seconds that people take to go when a page puts something up in their way. */
const FADES = 0.6;
/** Meters ahead from which they step aside for someone in their way, how far away they stay from the edge of that one, how close they come before they wait, and how much shorter the other side must be for them to change their mind. */
const SEES = 3, ROOM = 0.5, WAITS = 0.8, TURNS = 0.5;
/** Meters a second at which they step aside at most, and how far to both sides they look for walls. */
const ASIDE = 1.1, ALONG = 3;
const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace).toArray() as Triple;
const TOPS = ["#33475c", "#7c2f33", "#5d5f4a", "#2f4a3d", "#8a8f94", "#c9b48e", "#3b3d42", "#a9553f", "#5b6f86", "#6b4f63", "#d5d2ca", "#2b3447"].map(rgb), LEGS = ["#34435c", "#2b2d33", "#54524e", "#46597a", "#6d6354", "#3a3a40"].map(rgb), KID = ["#c0584a", "#3f7f93", "#d0a23c"].map(rgb);
const pick = <T>(list: readonly T[], n: number) => list[Math.floor(rollOf(n, 9) * list.length)], { sin, cos, min, max, abs } = Math;

/** Who walks where. */
export const partiesOf = (ways: Way[], room: number[][], figures: readonly Pick<Figure, "name" | "pace" | "hairs" | "child">[]): Party[] => ways.map((way, i) => {
  const list = TOGETHER[i % TOGETHER.length].map((name) => figures.findIndex((f) => f.name === name));
  return {
    way, room: room[i].map((r) => r / 10), rank: rollOf(i, 1), starts: rollOf(i, 2), stays: 12 + 50 * rollOf(i, 3),
    // Nobody leaves the slower one behind.
    speed: min(...list.map((f) => figures[f].pace ?? 1.3)) + 0.14 * rollOf(i, 4),
    who: list.map((figure, k) => { const { child = false, hairs } = figures[figure], n = i * 2 + k; return { figure, child, beside: RIGHT + k * APART, size: child ? 0.92 + 0.14 * rollOf(n, 5) : 0.965 + 0.07 * rollOf(n, 5), seed: rollOf(n, 6), top: pick(child ? KID : TOPS, n), legs: pick(LEGS, n + 100), hair: hairs && rgb(pick(hairs, n + 200)) }; }),
  };
});
/** Where a party is after some seconds: the spot in the scene's meters, which way they walk, how far they have come, how much of them shows, and how much free ground there is beside their line. Null while they are inside. They go there and back again. */
export function partyAt({ way, room, starts, speed, stays }: Party, clock: number) {
  const takes = way.long / speed, whole = 2 * (takes + stays), t = (((clock + starts * whole) % whole) + whole) % whole, back = t >= takes + stays, s = (back ? t - takes - stays : t) * speed;
  if (s >= way.long) return null;
  const e = back ? -1 : 1, here = back ? way.long - s : s, [x, y] = spotAt(way, here), [ax, ay] = spotAt(way, here - e * AHEAD), [bx, by] = spotAt(way, here + e * AHEAD);
  let free = Infinity;
  for (let i = 1; i < way.at.length; i++) if (way.at[i] > here - ALONG && way.at[i - 1] < here + ALONG) free = min(free, room[i - 1]);
  return { x, z: -y, turn: Math.atan2(bx - ax, ay - by), gone: s, show: min(1, s / DOOR, (way.long - s) / DOOR), free };
}
/** How far some people have stepped to the right of where they usually walk, or to the left if less than 0, how fast they do so in meters a second, which side they chose, and how much of their usual pace they walk, from 0 to 1. */
export type Step = { by: number; drift: number; side: number; pace: number };
export const STRAIGHT: Step = { by: 0, drift: 0, side: 0, pace: 1 };
/** Moves a step aside on by `flow` seconds, for others in the way of `many` people with so much `free` ground beside their line. Each of the others is so far ahead, so far to the right, and so wide from the middle. They don't go where a wall could be. If there is no room, or no time, they wait. */
export function asideOf(many: number, others: readonly (readonly [ahead: number, right: number, r: number])[], free: number, { by, drift, side, pace }: Step, flow: number): Step {
  const near = others.filter(([ahead, , r]) => abs(ahead) < SEES + r).map(([ahead, right, r]) => ({ ahead, r, left: right - r - ROOM - RIGHT - (many - 1) * APART, right: right + r + ROOM - RIGHT }));
  /** The first spot on one side where nobody is in the way. */
  const clear = (e: number) => { let to = 0; for (const _ of near) for (const o of near) if (o.left < to && o.right > to) to = e < 0 ? o.left : o.right; return to; };
  const most = [max(0, free + RIGHT - HALF), max(0, free - RIGHT - (many - 1) * APART - HALF)], [left, right] = [-clear(-1), clear(1)], fits = [left <= most[0], right <= most[1]];
  // They keep to the side that they chose, unless there is no room or the other one gets much shorter, as when someone crosses in front of them.
  if (!left || !right) side = 0;
  else if (fits[0] !== fits[1]) side = fits[0] ? -1 : 1;
  else if (!side || abs(left - right) > TURNS) side = left < right ? -1 : 1;
  const to = side < 0 ? -min(left, most[0]) : side ? min(right, most[1]) : 0, blocked = near.some((o) => o.ahead > 0 && o.ahead < o.r + WAITS && o.left + ROOM * 0.6 < by && o.right - ROOM * 0.6 > by);
  const wants = max(-ASIDE, min(ASIDE, (to - by) * 2)), change = 4 * flow, now = drift + max(-change, min(change, wants - drift));
  return { by: by + now * flow, drift: now, side, pace: max(0, min(1, pace + (blocked ? -4 : 2) * flow)) };
}

/** Which ways lead through something that a page put up in the street, so that people would walk through it. */
export const barred = (ways: readonly Way[], stands: readonly { x: number; z: number }[]) => ways.map((w) => stands.some(({ x, z }) => { for (let i = 1; i < w.x.length; i++) { const ax = w.x[i - 1], ay = w.y[i - 1], dx = w.x[i] - ax, dy = w.y[i] - ay, t = max(0, min(1, ((x - ax) * dx + (-z - ay) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(ax + dx * t - x, ay + dy * t + z) < NEEDS) return true; } return false; }));

/** People who stroll through the pedestrian streets. They are made up, and their shapes come only when someone looks at such a street from close by. */
export function passersOf({ file, scene, ground, ...host }: Host) {
  const group = new THREE.Group(), ways = file.ways.map(wayOf), { uNight, uStorm } = host.uniforms, /** Who goes out at all right now. That is settled while they are inside. */ out: boolean[] = [], steps: Step[] = [], /** Seconds that each party has waited for others. */ waited = ways.map(() => 0), /** How much of each party shows. Those in the way of what a page put up are gone until it is away again. */ there = ways.map(() => 1);
  const boxes = ways.map(({ x, y }) => { const high = Array.from(x, (e, i) => ground(e, -y[i])); return new THREE.Box3(new THREE.Vector3(min(...x), min(...high), -max(...y)), new THREE.Vector3(max(...x), max(...high), -min(...y))); });
  const later = crowdLater({ shapes: () => import("./people/passers.ts"), close: () => import("./people/passers-close.ts"), sheets: () => (host.small ? import("./people/passers-small.ts") : import("./people/passers-large.ts")) }, { ...host, group, most: ways.length * 2 });
  let clock = 0, parties: Party[] | null = null, /** What stood in the street last time, and the ways that it bars. */ stood: Stands = null, bars: boolean[] = [];
  scene.add(group);
  return {
    /** Moves everybody on by `flow` seconds, seen from `eye` toward `look`. They step aside for `others` in the street, and nobody takes a way that leads through `stands`. */
    step(flow: number, eye: THREE.Vector3, look: THREE.Vector3, others: readonly Body[], stands: Stands) {
      clock += flow;
      if (stands !== stood) { stood = stands; bars = stands ? barred(ways, stands) : []; }
      there.forEach((n, i) => { there[i] = max(0, min(1, n + (bars[i] ? -1 : 1) * (flow ? flow / FADES : 1))); });
      const away = boxes.map((b) => b.distanceToPoint(eye)), near = min(...away), crowd = later.here;
      group.visible = near < FAR;
      if (near < LOADS) later.call();
      if (!crowd || !group.visible) return;
      parties ??= partiesOf(ways, file.room, crowd.figures);
      // In the dark and in bad weather most people stay at home.
      const usual = (1 - 0.8 * uNight.value) * (1 - 0.6 * uStorm.value);
      crowd.begin(eye, look);
      parties.forEach((p, i) => {
        const now = partyAt(p, clock - waited[i]);
        if (!now) { out[i] = p.rank < usual; steps[i] = STRAIGHT; return; }
        if (!(out[i] ??= p.rank < usual) || away[i] > FAR || !there[i]) return;
        const c = cos(now.turn), s = sin(now.turn), y = ground(now.x, now.z);
        const { by, drift, pace } = (steps[i] = asideOf(p.who.length, others.filter((o) => abs(o.y - y) < 2.5).map((o) => { const dx = o.x - now.x, dz = o.z - now.z; return [dx * s + dz * c, dz * s - dx * c, o.r]; }), now.free, steps[i] ?? STRAIGHT, flow));
        waited[i] += (1 - pace) * flow;
        // They look where they go.
        const turn = now.turn - Math.atan2(drift, p.speed);
        p.who.forEach(({ figure, beside, size, seed, child, top, legs, hair }, k) => {
          // To the right of someone who looks along z is -x. Two people turn to each other now and then.
          const x = now.x - c * (beside + by), z = now.z + s * (beside + by), talks = p.who.length > 1 ? 0.55 * max(0, sin(clock * 0.23 + p.starts * 40 + k * 1.3)) * (k ? 1 : -1) : 0.3 * sin(clock * 0.31 + seed * 30) ** 3;
          crowd.put({ who: figure, x, y: ground(x, z), z, turn, size, show: now.show * there[i], gone: now.gone / size, walk: pace, look: [talks, child && talks ? 0.2 : 0], time: clock, seed, top, legs, hair });
        });
      });
      crowd.end();
    },
    /** After the graphics chip lost everything. */
    again: later.again,
    dispose() { later.dispose(); group.removeFromParent(); },
  };
}
