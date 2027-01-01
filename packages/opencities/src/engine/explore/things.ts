import type { Vector3 } from "three";
import { type Crown, crownAt } from "../closer.ts";
import type { Ground } from "../hills.ts";
import { type Post as Upright, postUnder } from "../posts.ts";
import { girthOf, OPEN, shapeIn, PALM, SPREADING, tallOf } from "../tree-shapes.mjs";
import type { Roads } from "./roads.ts";

/** An upright post: a trunk, a lamp or a traffic light, or a low wall that runs from there `to` another spot. `tree` is where the numbers of a trunk start in the list of trees, if its crown can begin low. */
export type Post = { x: number; z: number; r: number; tall: number; tree?: number; to?: { x: number; z: number } };
/** A car in traffic. `sin` and `cos` point where it goes. */
export type Block = { x: number; y: number; z: number; sin: number; cos: number; /** For a bus: half its width and length, and its height. */ wide?: number; long?: number; tall?: number };
type Spot = { x: number; y: number; z: number };
const CELL = 16;
/** Half as wide as the widest crown, in meters. */
const WIDEST = 20;
/** Half of a traffic car's width and length, and its height, in meters. */
export const CAR = { wide: 0.95, long: 2.2, tall: 1.4 };

/** The things in the street that stop people and cars, besides buildings. */
export function thingsOf(ground: Ground, roads: Roads, /** Whether a tree of this height and shape has no leaves now. */ bare: (size: number) => boolean = () => false) {
  const trees = new Map<number, Post[]>(), posts = new Map<number, Post[]>(), fixed = new Map<number, Post[]>(), onRoad = new Map<Post, boolean>();
  let crownOf: (i: number) => Crown, leafless: (i: number) => boolean, cars: Block[] = [], /** How far around someone to look, so that the widest bush in the next square counts too. */ around = 2;
  /** One number for each square. Text took twice as long, and Warsaw has 178,000 trees to sort when someone starts to walk. */
  const middleOf = ({ x, z, to }: Post) => (to ? { x: (x + to.x) / 2, z: (z + to.z) / 2 } : { x, z }), longOf = ({ x, z, to }: Post) => (to ? Math.hypot(to.x - x, to.z - z) : 0);
  /** The spot of a wall that is closest to another one, and a post's own. */
  const closest = (t: Post, x: number, z: number) => { if (!t.to) return t; const dx = t.to.x - t.x, dz = t.to.z - t.z, k = Math.max(0, Math.min(1, ((x - t.x) * dx + (z - t.z) * dz) / (dx * dx + dz * dz || 1))); return { x: t.x + dx * k, z: t.z + dz * k }; };
  const square = (i: number, j: number) => i * 65536 + j, key = (x: number, z: number) => square(Math.floor(x / CELL), Math.floor(z / CELL));
  const put = (into: Map<number, Post[]>, p: Post) => { const m = middleOf(p), k = key(m.x, m.z), l = into.get(k); if (l) l.push(p); else into.set(k, [p]); };
  /** A few recorded trees stand in the drawn road, where they would only be in the way. */
  const skip = (p: Post) => { let is = onRoad.get(p); if (is === undefined) onRoad.set(p, (is = roads.edge(p.x, p.z) < 0)); return is; };
  /** Goes through whatever stands in the squares around a spot. Someone who is moved meanwhile stays in the squares they came from. */
  const within = ({ x, z }: { x: number; z: number }, reach: number, lists: Map<number, Post[]>[], each: (t: Post, list: Map<number, Post[]>) => void) => {
    const [west, east, north, south] = [x - reach, x + reach, z - reach, z + reach].map((v) => Math.floor(v / CELL));
    for (let i = west; i <= east; i++) for (let j = north; j <= south; j++) for (const list of lists) for (const t of list.get(square(i, j)) ?? []) each(t, list);
  };
  return {
    /** The place's trees, three numbers each: east and north in half meters, and height in tenths of a meter with the shape of the crown. The numbers match how trees are drawn. */
    plant(list: Int16Array | null, streamed = false) {
      trees.clear();
      onRoad.clear();
      if (!list) return;
      crownOf = (i) => crownAt(list, i, ground, streamed);
      leafless = (i) => bare(list[i + 2]);
      for (let i = 0; i < list.length; i += 3) {
        if (!list[i + 2]) continue;
        const east = list[i], north = list[i + 1], height = tallOf(list[i + 2]) / 10, shape = shapeIn(list[i + 2]);
        const radius = height * (shape === PALM ? 0.019 : 0.028) * girthOf(list, i, streamed);
        const free = shape === PALM ? 0.87 : shape === SPREADING || shape === OPEN ? 0.56 : 0;
        put(trees, { x: east / 2, z: -north / 2, r: radius, tall: height * (free || 0.45), tree: free ? undefined : i });
      }
    },
    /** The lamps and traffic lights that stand now. */
    stand(list: Post[]) { posts.clear(); for (const p of list) put(posts, p); },
    /** Things that never change, such as the poles and shelters of bus stops. */
    fix(list: Post[]) { fixed.clear(); around = 2; for (const p of list) { put(fixed, p); around = Math.max(around, p.r + 2 + longOf(p) / 2); } },
    /** The traffic close enough to touch. */
    drive(list: Block[]) { cars = list; },
    /** Moves a round body out of anything it is in. Returns whether it touched something. */
    push(p: Spot, radius: number, tall: number) {
      let touched = false;
      within(p, around, [trees, posts, fixed], (t, from) => {
        const at = closest(t, p.x, p.z), dx = p.x - at.x, dz = p.z - at.z, room = radius + t.r;
        if (dx * dx + dz * dz >= room * room) return;
        const base = ground(at.x, at.z);
        if (p.y > base + t.tall || p.y + tall < base || (from === trees && skip(t))) return;
        const far = Math.hypot(dx, dz), k = far > 1e-6 ? room / far : 0;
        p.x = k ? at.x + dx * k : at.x + room; p.z = k ? at.z + dz * k : at.z;
        touched = true;
      });
      for (const c of cars) {
        const wide = c.wide ?? CAR.wide, long = c.long ?? CAR.long;
        if (p.y > c.y + (c.tall ?? CAR.tall) || p.y + tall < c.y) continue;
        const dx = p.x - c.x, dz = p.z - c.z, along = dx * c.sin + dz * c.cos, side = dx * c.cos - dz * c.sin;
        const a = Math.max(-long, Math.min(long, along)), s = Math.max(-wide, Math.min(wide, side)), off = Math.hypot(along - a, side - s);
        if (off >= radius) continue;
        let toA = along, toS = side;
        // Inside a car, the way out is over the nearest side.
        if (off < 1e-6) { if (wide - Math.abs(side) < long - Math.abs(along)) toS = (side < 0 ? -1 : 1) * (wide + radius); else toA = (along < 0 ? -1 : 1) * (long + radius); }
        else { toA = a + ((along - a) / off) * radius; toS = s + ((side - s) / off) * radius; }
        p.x = c.x + toA * c.sin + toS * c.cos; p.z = c.z + toA * c.cos - toS * c.sin;
        touched = true;
      }
      return touched;
    },
    /** The crowns with leaves that come within some meters of a spot. */
    crowns(from: Spot, reach: number) {
      const near: Crown[] = [];
      // No crown is more than 1.6 times as wide to each side as its trunk is tall.
      within(from, reach + WIDEST, [trees], ({ x, z, tall, tree }) => { if (tree !== undefined && Math.hypot(x - from.x, z - from.z) < reach + tall * 1.6 && !leafless(tree)) near.push(crownOf(tree)); });
      return near;
    },
    /** How far a view can go back from a spot before it is in a hedge, a fence, a trunk or anything else that is dense. Whatever is thin, such as a lamp, only passes by. */
    behind(from: Vector3, back: Vector3, far: number) {
      const dense: Upright[] = [];
      const dot = (x: number, z: number, t: Post) => {
        const dx = x - from.x, dz = z - from.z;
        // What the view moves away from can't stop it, even if it begins right beside it.
        if (dx * back.x + dz * back.z <= 0 || Math.hypot(dx, dz) > far + t.r) return;
        dense.push({ x, z, low: ground(x, z), tall: t.tall, wide: t.r + 0.1 });
      };
      within(from, far + around, [trees, fixed], (t, list) => {
        if (t.r < 0.15 || (list === trees && skip(t))) return;
        // A wall counts as posts that stand close to each other.
        for (let k = 0, n = Math.ceil(longOf(t) / 0.3); k <= n; k++) { const s = n && k / n; dot(t.x + (t.to ? (t.to.x - t.x) * s : 0), t.z + (t.to ? (t.to.z - t.z) * s : 0), t); }
      });
      const first = postUnder({ origin: from, direction: back }, dense);
      // Never none at all, or a view from there would have no direction left.
      return first ? Math.min(far, Math.max(0.15, first.far)) : far;
    },
  };
}
