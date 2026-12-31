// The branches of trees without leaves, as lines that grow thinner. scripts/art/trees/wood.py wrote down the larger ones, and the twigs at their ends grow here. It draws nothing, so it also loads without a browser.
import { bytesOf } from "./pictures.ts";
import { TALL, THICKEST, WOOD } from "./trees/wood.ts";

/** A spot of a branch: where it is, for a tree that is 1 tall, and how thick the branch is there, from its middle to its bark. */
export type Spot = [x: number, y: number, z: number, thick: number];
/** A line of wood. The lower its `rank`, from 0 to 1, the longer it stays when a tree is too small on the screen for all of its twigs. Branches always stay. */
export type Line = { spots: Spot[]; rank: number };
/** How the twigs of a kind grow: how long one is, how far its side twigs and its own steps turn away in radians, how far it hangs or, below 0, rises, how many side twigs it has, and how many twigs with them a tree has. */
type Habit = { long: number; side: number; zigzag: number; hangs: number; shoots: number; many: number };
const HABITS: Partial<Record<keyof typeof WOOD, Habit>> = {
  oak: { long: 0.042, side: 0.95, zigzag: 0.42, hangs: 0, shoots: 4, many: 700 },
  lime: { long: 0.052, side: 0.9, zigzag: 0.3, hangs: -0.25, shoots: 3, many: 640 },
  maple: { long: 0.05, side: 0.85, zigzag: 0.14, hangs: -0.3, shoots: 4, many: 640 },
  young: { long: 0.085, side: 0.8, zigzag: 0.16, hangs: -0.35, shoots: 4, many: 260 },
  beech: { long: 0.054, side: 0.9, zigzag: 0.26, hangs: 0.05, shoots: 4, many: 700 },
  birch: { long: 0.075, side: 0.6, zigzag: 0.12, hangs: 1.5, shoots: 3, many: 560 },
  alder: { long: 0.042, side: 0.9, zigzag: 0.2, hangs: -0.15, shoots: 3, many: 560 },
  poplar: { long: 0.05, side: 0.65, zigzag: 0.15, hangs: -0.5, shoots: 3, many: 560 },
};
/** How thick a twig is where it begins and at its tip. */
const TWIG = 0.0006, TIP = 0.00015;

/** In a cube as wide as `ROOM` no more than so many twigs grow, or the top of a slim tree would look like a feather duster. */
const ROOM = 0.05, MOST = 2;

/** The rank of the twigs that stay longest. Whatever is lower is a branch. */
export const FIRST = 0.03;
/** Numbers from 0 to 1 that look random and are always the same. */
const diceOf = () => { let seed = 7; return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }; };

type Way = readonly [number, number, number];
const unit = ([x, y, z]: Way): Way => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const cross = ([a, b, c]: Way, [x, y, z]: Way): Way => [b * z - c * y, c * x - a * z, a * y - b * x];
/** `way` turned by `angle` toward `to`, which stands upright on it. */
const turned = (way: Way, to: Way, angle: number): Way => { const c = Math.cos(angle), s = Math.sin(angle); return [way[0] * c + to[0] * s, way[1] * c + to[1] * s, way[2] * c + to[2] * s]; };

/** Grows twigs out of the thin ends of branches. The same tree always gets the same ones. */
async function twigsOf(branches: readonly Spot[][], { long, side, zigzag, hangs, shoots, many }: Habit, pause: () => Promise<void>) {
  const twigs: Line[] = [], dice = diceOf();
  const grow = (from: Spot, first: Way, length: number, steps: number, thick: number, children: number, rank: number) => {
    const spots: Spot[] = [[from[0], from[1], from[2], thick]], around = unit(cross(first, unit([dice() - 0.5, dice() - 0.5, dice() - 0.5])));
    let way = first;
    for (let i = 1; i <= steps; i++) {
      way = turned(way, unit(cross(around, way)), (i % 2 ? 1 : -1) * zigzag * (0.6 + 0.8 * dice()) * (i > 1 ? 1 : 0.5));
      way = unit([way[0] + 0.12 * (dice() - 0.5), way[1] - (hangs * i) / steps / 2, way[2] + 0.12 * (dice() - 0.5)]);
      const [x, y, z] = spots[i - 1], far = length / steps;
      spots.push([x + way[0] * far, y + way[1] * far, z + way[2] * far, thick + (TIP - thick) * (i / steps)]);
      if (i <= children) {
        const out = unit(cross(cross(way, around), way)), sign = i % 2 ? 1 : -1;
        grow(spots[i], turned(way, unit([out[0] * sign + 0.6 * (dice() - 0.5), out[1] * sign, out[2] * sign + 0.6 * (dice() - 0.5)]), side * (0.75 + 0.5 * dice())), length * (0.75 - (0.4 * i) / steps) * (0.7 + 0.6 * dice()), 1, Math.max(TIP, spots[i][3] * 0.8), 0, rank + 0.3 * dice());
      }
    }
    twigs.push({ spots, rank });
  };
  // Every end of a branch gets twigs, and the rest stand along the thin branches.
  const ends = branches.map((b) => b.length - 1), spots = branches.flatMap((b, k) => b.flatMap((s, i) => (i > 0 && s[3] < TWIG * 3 ? [[k, i] as const] : [])));
  const places = [...branches.flatMap((_, k) => (branches[k][ends[k]][3] < TWIG * 3 ? [[k, ends[k]] as const, [k, ends[k]] as const] : [])), ...spots.map((s) => [dice(), s] as const).sort((a, b) => a[0] - b[0]).map(([, s]) => s)];
  const crowd = new Map<string, number>();
  let grown = 0;
  for (const [k, i] of places) {
    const at = branches[k][i], here = [at[0], at[1], at[2]].map((n) => Math.round(n / ROOM)).join(), others = crowd.get(here) ?? 0;
    if (others === MOST || grown === many) continue;
    crowd.set(here, others + 1); grown++;
    if (grown % 40 === 0) await pause();
    const before = branches[k][i - 1], along = unit([at[0] - before[0], at[1] - before[1], at[2] - before[2]]), middle = unit([at[0], (at[1] - 0.5) * 0.8, at[2]]);
    const way = unit([along[0] + middle[0] * 0.5 + (dice() - 0.5) * 1.6, along[1] + middle[1] * 0.5 + (dice() - 0.5) * 1.6, along[2] + middle[2] * 0.5 + (dice() - 0.5) * 1.6]);
    grow(at, way, long * (0.7 + 0.6 * dice()), 4, Math.min(TWIG * 1.2, at[3] * 0.8), Math.round(shoots * (0.6 + 0.6 * dice())), FIRST + (0.7 - FIRST) * dice());
  }
  // A side twig never outlasts the twig that it stands on.
  return twigs.sort((a, b) => a.rank - b.rank);
}

/** The branches of a tree, the thickest first, and then its twigs by their rank. `pause` lets the page answer meanwhile. */
export async function woodOf(name: keyof typeof WOOD, pause = async () => {}): Promise<Line[]> {
  const bytes = bytesOf(WOOD[name]), view = new DataView(bytes.buffer), many = bytes.length / 9, up = (k: number) => view.getUint16(many * 6 + k * 2, true), at = (i: number) => view.getInt16(i * 2, true) / TALL;
  const spots = Array.from({ length: many }, (_, k): Spot => [at(k * 3), at(k * 3 + 1), at(k * 3 + 2), (bytes[many * 8 + k] / 255) ** 2 * THICKEST]), children: number[][] = spots.map(() => []);
  for (let k = 1; k < many; k++) children[up(k)].push(k);
  for (const c of children) c.sort((a, b) => spots[b][3] - spots[a][3]);
  const branches: Line[] = [], starts: [number, number][] = [[0, children[0][0]]], habit = HABITS[name], dice = diceOf(), ranks: number[] = spots.map(() => 0);
  for (const [foot, first] of starts) {
    const [x, y, z, thick] = spots[foot], line: Spot[] = [[x, y, z, foot ? Math.min(thick, spots[first][3] * 1.35) : thick]];
    for (let k = first; k !== undefined; k = children[k][0]) { line.push(spots[k]); for (const c of children[k].slice(1)) starts.push([k, c]); }
    // A larch has short twigs instead of others, and some of those have a few of their own, which must not outlast them.
    const rank = habit || line.length > 3 ? 0 : Math.max(FIRST, ranks[foot] + (1 - ranks[foot]) * dice());
    for (let k = first; k !== undefined; k = children[k][0]) ranks[k] = rank;
    branches.push({ spots: line, rank });
  }
  await pause();
  branches.sort((a, b) => a.rank - b.rank || b.spots[1][3] - a.spots[1][3]);
  return habit ? [...branches, ...(await twigsOf(branches.map(({ spots }) => spots), habit, pause))] : branches;
}
