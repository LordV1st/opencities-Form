import * as THREE from "three";
import type { DrawHost, Held, Herd } from "./fauna-draw.ts";
import { homesOf, live, LIVES, restOf, settled, watch, type Beast, type FaunaFile, type Home, type Life, type World } from "./fauna-life.ts";
import { type Ground, leanOf } from "./hills.ts";
import { later } from "./later.ts";

type Host = DrawHost & { file: FaunaFile; ground: Ground; /** Says for a spot how deep someone stands there between the plants of a field, in meters, whenever it is asked. It is null while the fields load. */ hides: (x: number, z: number) => (() => number) | null; /** How large one meter is on the screen from one meter away, in pixels. */ scale: THREE.IUniform<number> };
/** An animal that someone means. It rests at `x` and `z`, or will after what it does right now, `high` is how far over the ground the middle of its body is there, and the rest is as in `restOf` and `Life`. */
export type Animal = { /** Its kind, the number of its home among those of that kind, and its own there. */ id: string; kind: string; x: number; z: number; high: number; size: Life["size"]; view: number };

/** Pixels that an animal is long on the screen when somebody sees it at all, and when a tap can meet it. */
const SEEN = 3, TAPS = 7;
/** Meters from the eye beyond which no animal lives on, and the side of a square of the map in which homes are looked up. */
const FAR = 420, CELL = 120, RINGS = Math.ceil(FAR / CELL);

type Place = { kind: string; life: Life; index: number; home: Home; at: THREE.Vector3; beasts: Beast[] | null; /** What `hides` said about it. */ hides: (() => number) | null };

/** Animals that live on the map. Their homes are made up, and who isn't close to anybody waits where they are. */
export function faunaOf({ file, ground, hides, scale, ...host }: Host) {
  const { uNight, uStorm, uSnow } = host.uniforms;
  const homes = new Map(Object.entries(file.homes).filter(([kind]) => LIVES[kind]).map(([kind, rows]) => [kind, homesOf(rows).map((home, index): Place => ({ kind, life: LIVES[kind], index, home, at: new THREE.Vector3(home.x, ground(home.x, -home.y), -home.y), beasts: null, hides: null }))]));
  const cells = new Map<string, Place[]>();
  for (const p of [...homes.values()].flat()) { const key = `${Math.floor(p.at.x / CELL)},${Math.floor(p.at.z / CELL)}`; (cells.get(key) ?? cells.set(key, []).get(key)!).push(p); }
  /** What draws them. It comes once somebody could see one soon. */
  const drawing = later<Herd>(async () => (await import("./fauna-draw.ts")).herdOf(host), host.wake);
  let shown: { beast: Beast; place: Place; far: number }[] = [], chosen: { id: string; beast: Beast } | null = null, /** The square of the map that the eye is in, and the homes in it and around it. */ cell = "", around: Place[] = [];

  const away = new THREE.Vector3(), ahead = new THREE.Vector3(), none = new Float32Array(12);
  /** Meters from which something so long can still be seen. */
  const reach = (long: number) => (long * 1.6 * scale.value) / SEEN;
  /** The same for a whole home, with the way that its animals go and what they sit on. */
  const reachOf = ({ life: { size, round, on }, home }: Place, herd: Herd | null) => Math.max(reach(size[1]) + home.room + (round?.[0] ?? 0) * 2, on && herd ? reach(herd.long(on)) : 0);
  const beastsOf = (p: Place) => (p.beasts ??= settled(p.kind, p.home, p.index));
  const idOf = (p: Place, b: Beast) => `${p.kind}:${p.index}:${b.nth}`;
  const animalOf = ({ p, b }: { p: Place; b: Beast }): Animal => { const { up, ...spot } = restOf(b), { size } = p.life; return { id: idOf(p, b), kind: p.kind, ...spot, high: up + size[0] / 2, size }; };
  /** Finds an animal by its id. For the id of a home it is one that rests there, if any does. */
  const byId = (id: string) => { const [kind, index, nth] = id.split(":"), p = homes.get(kind)?.[Number(index)], all = p && beastsOf(p), b = nth ? all?.[Number(nth)] : all?.find((b) => b.doing === "rests") ?? all?.[0]; return p && b ? { p, b } : null; };
  return {
    /** Moves everybody near the eye on by `flow` seconds. They keep away from `others`, who are on foot, in the air or on wheels. */
    step(flow: number, eye: THREE.Vector3, look: THREE.Vector3, others: readonly { x: number; y: number; z: number }[]) {
      shown = [];
      const cx = Math.floor(eye.x / CELL), cz = Math.floor(eye.z / CELL), herd = drawing.here;
      if (cell !== `${cx},${cz}`) {
        cell = `${cx},${cz}`; around = [];
        for (let i = -RINGS; i <= RINGS; i++) for (let j = -RINGS; j <= RINGS; j++) around.push(...(cells.get(`${cx + i},${cz + j}`) ?? []));
      }
      const near = around.map((p) => ({ p, far: eye.distanceTo(p.at) })).filter(({ p, far }) => far < Math.min(FAR, reachOf(p, herd) * 1.4));
      if (near.length || chosen) drawing.call();
      if (!herd) return;
      ahead.copy(look).sub(eye).normalize();
      const world: World = { foes: others.map(({ x, y, z }) => ({ x, z, up: Math.max(0, y - ground(x, z)) })), night: uNight.value, snow: uSnow.value, storm: uStorm.value }, behind = (long: number) => away.length() > 3 && away.dot(ahead) < -long;
      const put = (id: string, x: number, y: number, z: number, lift: number, held: Held, pixels: number) => herd.put(id, x, y, z, lift, leanOf(ground, x, z, 0.6), held, pixels);
      let asked = false;
      herd.begin();
      for (const { p, far } of near) {
        const { kind, life: { on, size: [high, long] }, home, at: { x, y, z } } = p;
        if (far > reachOf(p, herd)) continue;
        if (on && far < reach(herd.long(on))) { away.copy(p.at).sub(eye); if (!behind(herd.long(on))) put(on, x, y, z, 0, { turn: Math.PI - home.way, size: 1, open: 0, pitch: 0, roll: 0, show: 1, bends: none }, (herd.long(on) * scale.value) / Math.max(1, far)); }
        // Looking for the field takes a moment, so only one home does it in each picture.
        if (!on && !p.hides && !asked) { asked = true; p.hides = hides(x, z); }
        const deep = p.hides?.() ?? 0;
        for (const beast of beastsOf(p)) {
          live(beast, world, flow);
          if (beast.show < 0.01) continue;
          // Large ones stand in the grass with their feet. Little ones would drown in it, so they stay on top.
          const floor = ground(beast.x, beast.z) + deep, lift = beast.up - Math.min(deep, high * 0.2), d = Math.max(0.3, away.set(beast.x, floor + lift + high / 2, beast.z).sub(eye).length()), pixels = (long * (1 + 2 * beast.open) * scale.value) / d;
          if (pixels < SEEN || behind(long)) continue;
          put(kind, beast.x, floor, beast.z, lift, beast, pixels);
          shown.push({ beast, place: p, far: d });
        }
      }
      herd.end();
    },
    /** The animal at a spot on the screen, in pixels, with so much room for a finger, and how far away it is. */
    under(px: number, py: number, eye: THREE.PerspectiveCamera, width: number, height: number, slack: number): { id: string; far: number } | null {
      let best: { id: string; far: number } | null = null, least = 1;
      for (const { beast, place, far } of shown) {
        const [high, long] = place.life.size, wide = (long * scale.value) / far;
        if (wide < TAPS) continue;
        const v = away.set(beast.x, ground(beast.x, beast.z) + beast.up + high / 2, beast.z).project(eye);
        if (v.z > 1) continue;
        // Little ones need more room than their own size, large ones hardly any.
        const off = Math.hypot((v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py) / (wide / 2 + Math.min(slack, 4 + wide * 0.5));
        if (off < least) { least = off; best = { id: idOf(place, beast), far }; }
      }
      return best;
    },
    /** Every home of some kinds: an id that `find` and `choose` take, and its spot. */
    homes: (kinds: readonly string[]) => kinds.flatMap((kind) => (homes.get(kind) ?? []).map(({ index, at: { x, z } }) => ({ id: `${kind}:${index}`, x, z }))),
    /** One that people know already, by its id. */
    find(id: string) { const found = byId(id); return found && animalOf(found); },
    /** The one that people chose, by its id. It stays where it is until they let it go. */
    get chosen() { return chosen?.id ?? null; },
    choose(id: string | null): Animal | null {
      const found = id === null ? null : byId(id);
      if (chosen) chosen.beast.watched = false;
      chosen = found && { id: idOf(found.p, found.b), beast: found.b };
      if (found) watch(found.b, shown.some(({ beast }) => beast === found.b));
      return found && animalOf(found);
    },
    /** After the graphics chip lost everything. */
    again: drawing.again,
    dispose: drawing.dispose,
  };
}
export type Fauna = ReturnType<typeof faunaOf>;
