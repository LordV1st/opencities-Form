import * as THREE from "three";
import { spotAt, wayOf, type Way } from "./bus-times.ts";
import { crowdLater } from "./crowd.ts";
import { rollOf } from "./facades.ts";
import type { Ground } from "./hills.ts";
import type { Figure } from "./people-pose.ts";
import type { PeopleHost } from "./people.ts";
import type { Body } from "./traffic.ts";

/** The file `strolls.json`: lines through pedestrian streets and squares, from one shop to another. Each is a list of tenths of a meter east and north, first of its start and then from each point to the next. */
export type StrollsFile = { source: string; license: string; read: string; ways: number[][] };
export type Passers = ReturnType<typeof passersOf>;
type Host = Omit<PeopleHost, "group" | "most"> & { file: StrollsFile; scene: THREE.Scene; ground: Ground };
type Triple = [number, number, number];
/** Those who take a way together, one beside the other, and how: when they set out, how fast they walk, how long they stay inside, and from which share of the usual crowd on they are out. */
export type Party = { way: Way; who: { figure: number; beside: number; size: number; seed: number; child: boolean; top: Triple; legs: Triple; hair?: Triple }[]; starts: number; speed: number; stays: number; rank: number };

/** Meters from the eye within which people are drawn, and within which they are loaded. */
const FAR = 330, LOADS = 420;
/** Who walks together, by the names of the figures. The ways take these in turn. */
const TOGETHER = [["karin"], ["jan"], ["anna", "mia"], ["willi"], ["helga", "willi"], ["anna"], ["helga"], ["jan", "karin"], ["karin"], ["jan"], ["willi"], ["helga", "karin"]];
/** Someone keeps this far to the right of their line, and two people this far apart. */
const RIGHT = 0.3, APART = 0.62;
/** Meters that people need on each side of a line, there and back, for the builder that lays it. */
export const NEEDS = RIGHT + APART + 0.25;
/** Meters over which someone turns up at a door, and over which their direction is taken. */
const DOOR = 0.9, AHEAD = 0.7;
/** Meters ahead from which they step aside for someone in their way, and how far away they stay from the edge of that one. */
const SEES = 3, ROOM = 0.5;
const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace).toArray() as Triple;
const TOPS = ["#33475c", "#7c2f33", "#5d5f4a", "#2f4a3d", "#8a8f94", "#c9b48e", "#3b3d42", "#a9553f", "#5b6f86", "#6b4f63", "#d5d2ca", "#2b3447"].map(rgb), LEGS = ["#34435c", "#2b2d33", "#54524e", "#46597a", "#6d6354", "#3a3a40"].map(rgb), KID = ["#c0584a", "#3f7f93", "#d0a23c"].map(rgb);
const pick = <T>(list: readonly T[], n: number) => list[Math.floor(rollOf(n, 9) * list.length)], { sin, cos, min, max, abs } = Math;

/** Who walks where. */
export const partiesOf = (ways: Way[], figures: readonly Pick<Figure, "name" | "pace" | "hairs" | "child">[]): Party[] => ways.map((way, i) => {
  const list = TOGETHER[i % TOGETHER.length].map((name) => figures.findIndex((f) => f.name === name));
  return {
    way, rank: rollOf(i, 1), starts: rollOf(i, 2), stays: 12 + 50 * rollOf(i, 3),
    // Nobody leaves the slower one behind.
    speed: min(...list.map((f) => figures[f].pace ?? 1.3)) + 0.14 * rollOf(i, 4),
    who: list.map((figure, k) => { const { child = false, hairs } = figures[figure], n = i * 2 + k; return { figure, child, beside: RIGHT + k * APART, size: child ? 0.92 + 0.14 * rollOf(n, 5) : 0.965 + 0.07 * rollOf(n, 5), seed: rollOf(n, 6), top: pick(child ? KID : TOPS, n), legs: pick(LEGS, n + 100), hair: hairs && rgb(pick(hairs, n + 200)) }; }),
  };
});
/** Where a party is after some seconds: the spot in the scene's meters, which way they walk, how far they have come, and how much of them shows. Null while they are inside. They go there and back again. */
export function partyAt({ way, starts, speed, stays }: Party, clock: number) {
  const takes = way.long / speed, whole = 2 * (takes + stays), t = (((clock + starts * whole) % whole) + whole) % whole, back = t >= takes + stays, s = (back ? t - takes - stays : t) * speed;
  if (s >= way.long) return null;
  const e = back ? -1 : 1, here = back ? way.long - s : s, [x, y] = spotAt(way, here), [ax, ay] = spotAt(way, here - e * AHEAD), [bx, by] = spotAt(way, here + e * AHEAD);
  return { x, z: -y, turn: Math.atan2(bx - ax, ay - by), gone: s, show: min(1, s / DOOR, (way.long - s) / DOOR) };
}
/** Meters that `many` people step to the right, or to the left if less than 0, for others in their way. Each of those is so far ahead, so far to the right, and so wide from its middle. `side` is where they went a moment ago, or 0. */
export function asideOf(many: number, others: readonly (readonly [ahead: number, right: number, r: number])[], side: number): [by: number, side: number] {
  const near = others.filter(([ahead, right, r]) => abs(ahead) < SEES + r && abs(right) < SEES + r);
  if (!near.length) return [0, 0];
  const ways = near.map(([ahead, right, r]) => { const k = min(1, (SEES + r - abs(ahead)) / (SEES - ROOM)); return [right - r - ROOM - RIGHT - (many - 1) * APART, right + r + ROOM - RIGHT, k * k * (3 - 2 * k)]; });
  const left = min(0, ...ways.map((w) => w[0])), right = max(0, ...ways.map((w) => w[1])), to = side || (-left < right ? -1 : 1);
  return [to < 0 ? min(0, ...ways.map((w) => w[0] * w[2])) : max(0, ...ways.map((w) => w[1] * w[2])), to];
}

/** People who stroll through the pedestrian streets. They are made up, and their shapes come only when someone looks at such a street from close by. */
export function passersOf({ file, scene, ground, ...host }: Host) {
  const group = new THREE.Group(), ways = file.ways.map(wayOf), { uNight, uStorm } = host.uniforms, /** Who goes out at all right now. That is settled while they are inside. */ out: boolean[] = [], /** Which way they step aside. */ sides: number[] = [];
  /** How far a spot is from each way, at most. */
  const boxes = ways.map(({ x, y }) => new THREE.Box3(new THREE.Vector3(min(...x), 0, -max(...y)), new THREE.Vector3(max(...x), 0, -min(...y))));
  const later = crowdLater({ shapes: () => import("./people/passers.ts"), close: () => import("./people/passers-close.ts"), sheets: () => (host.small ? import("./people/passers-small.ts") : import("./people/passers-large.ts")) }, { ...host, group, most: ways.length * 2 });
  let clock = 0, parties: Party[] | null = null;
  scene.add(group);
  return {
    /** Moves everybody on by `flow` seconds, seen from `eye` toward `look`. They step aside for `others` in the street. */
    step(flow: number, eye: THREE.Vector3, look: THREE.Vector3, others: readonly Body[]) {
      clock += flow;
      const away = boxes.map((b) => b.distanceToPoint(eye)), near = min(...away), { crowd } = later;
      group.visible = near < FAR;
      if (near < LOADS) later.call();
      if (!crowd || !group.visible) return;
      parties ??= partiesOf(ways, crowd.figures);
      // In the dark and in bad weather most people stay at home.
      const usual = (1 - 0.8 * uNight.value) * (1 - 0.6 * uStorm.value);
      crowd.begin(eye, look);
      parties.forEach((p, i) => {
        const now = partyAt(p, clock);
        if (!now) { out[i] = p.rank < usual; return; }
        if (!(out[i] ??= p.rank < usual) || away[i] > FAR) return;
        const c = cos(now.turn), s = sin(now.turn), y = ground(now.x, now.z);
        const [by, side] = asideOf(p.who.length, others.filter((o) => abs(o.y - y) < 2.5).map((o) => { const dx = o.x - now.x, dz = o.z - now.z; return [dx * s + dz * c, dz * s - dx * c, o.r]; }), sides[i] ?? 0);
        sides[i] = side;
        p.who.forEach(({ figure, beside, size, seed, child, top, legs, hair }, k) => {
          // To the right of someone who looks along z is -x. Two people turn to each other now and then.
          const x = now.x - c * (beside + by), z = now.z + s * (beside + by), talks = p.who.length > 1 ? 0.55 * max(0, sin(clock * 0.23 + p.starts * 40 + k * 1.3)) * (k ? 1 : -1) : 0.3 * sin(clock * 0.31 + seed * 30) ** 3;
          crowd.put({ who: figure, x, y: ground(x, z), z, turn: now.turn, size, show: now.show, gone: now.gone / size, walk: 1, look: [talks, child && talks ? 0.2 : 0], time: clock, seed, top, legs, hair });
        });
      });
      crowd.end();
    },
    /** After the graphics chip lost everything. */
    again: later.again,
    dispose() { later.dispose(); group.removeFromParent(); },
  };
}
