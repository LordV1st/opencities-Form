import * as THREE from "three";
import type { Ground } from "./hills.ts";

/** `fields.json`: a crop is its name, the number of its kind, and 1 when it is usually harvested before the middle of July. A field is its crop, its hundredths of a hectare, its rings with the outer one first, and the way it is worked where the photo of the ground shows it. A ring is steps east and north of the center, each as the change from the corner before it. The way is in degrees: 0 is east to west, and it goes on clockwise as seen from above. */
export type FieldFile = { year: number; /** Meters for each step. */ step: number; crops: [name: string, kind: number, early?: number][]; fields: [crop: number, area: number, rings: number[][], way?: number][] };
export type Point = [x: number, z: number];
export type Field = { index: number; crop: number; kind: number; /** What it is drawn as: its kind, or a harvested field. */ look: number; /** Whether its straw lies in bales already. */ bales: boolean; /** Hectares. */ area: number; rings: Point[][]; box: [west: number, north: number, east: number, south: number]; /** The way its rows run: as measured on the photo of the ground, or along its long sides. */ rows: number; seed: number };

/** The fields in meters east and south of the center, which is how the scene counts. */
export function readFields(file: FieldFile): Field[] {
  return file.fields.map(([crop, area, list, way], index) => {
    const rings = list.map((r) => { let x = 0, y = 0; return Array.from({ length: r.length / 2 }, (_, i): Point => [(x += r[i * 2]) * file.step, -(y += r[i * 2 + 1]) * file.step]); });
    const box: Field["box"] = [Infinity, Infinity, -Infinity, -Infinity];
    let sin = 0, cos = 0;
    rings[0].forEach(([x, z], i) => {
      box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], z); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], z);
      const [a, b] = rings[0][(i + 1) % rings[0].length], dx = a - x, dz = b - z, long = Math.hypot(dx, dz), turn = 2 * Math.atan2(dz, dx);
      // Twice the angle, so that both ways along a side count as one. Long sides count far more than short ones.
      sin += long * long * Math.sin(turn); cos += long * long * Math.cos(turn);
    });
    const [, kind, early] = file.crops[crop], seed = (index * 0.61803) % 1, look = early && seed > UNCUT ? CUT : kind;
    return { index, crop, kind, look, bales: look === CUT && (seed * 7) % 1 > 0.4, area: area / 100, rings, box, rows: way === undefined ? Math.atan2(sin, cos) / 2 : (way * Math.PI) / 180, seed };
  });
}

const within = ([x, z]: Point, r: Point[]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** Whether a spot is in a field and not in a hole of it. */
export const holds = (f: Field, x: number, z: number) => x > f.box[0] && x < f.box[2] && z > f.box[1] && z < f.box[3] && within([x, z], f.rings[0]) && !f.rings.slice(1).some((r) => within([x, z], r));

/** The parts of a line along the rows that lie in a field, as pairs of meters along it. The line is this many meters across the rows from the center. */
export function spansOf({ rings, rows }: Field, across: number) {
  const c = Math.cos(rows), s = Math.sin(rows), at: number[] = [], out: [from: number, to: number][] = [];
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[j][1] * c - r[j][0] * s - across, b = r[i][1] * c - r[i][0] * s - across;
    if (a > 0 !== b > 0) { const k = a / (a - b); at.push((r[j][0] + (r[i][0] - r[j][0]) * k) * c + (r[j][1] + (r[i][1] - r[j][1]) * k) * s); }
  }
  at.sort((a, b) => a - b);
  for (let i = 0; i + 1 < at.length; i += 2) out.push([at[i], at[i + 1]]);
  return out;
}
/** Every side of a field: where it starts, which way it runs, which way is into the field, and how long it is. */
export const inwards = ({ rings }: Field) => rings.flatMap((r, n) => {
  const turns = r.reduce((sum, [x, z], i) => { const [a, b] = r[(i + 1) % r.length]; return sum + x * b - a * z; }, 0) > 0 === (n === 0) ? 1 : -1;
  return r.map(([x, z], i) => { const [a, b] = r[(i + 1) % r.length], long = Math.hypot(a - x, b - z) || 1, ux = (a - x) / long, uz = (b - z) / long; return [x, z, ux, uz, -uz * turns, ux * turns, long]; });
});

/** The kinds of crop, as numbered in `fields.json`. */
export const KIND = { other: 0, wheat: 1, barley: 2, rye: 3, oats: 4, maize: 5, rape: 6, beet: 7, potato: 8, bean: 9, ley: 10, meadow: 11, flowers: 12, vegetable: 13, orchard: 14, berries: 15, nursery: 16, firs: 17, coppice: 18, fallow: 19, asparagus: 20 } as const;
/** What fields can look like: every kind of crop, and at the end a field whose grain is harvested in summer. */
export const KINDS = [...(Object.keys(KIND) as (keyof typeof KIND)[]), "cut"] as const;
export const CUT = KINDS.length - 1;
/** Crops with trunks and branches. They stand one by one, on grass, and are drawn from much farther away than other plants. */
export const WOODY = [KIND.orchard, KIND.berries, KIND.nursery, KIND.firs, KIND.coppice] as number[];
/** Crops that leave stubble behind when they are harvested. */
export const STUBBLED = [KIND.wheat, KIND.barley, KIND.rye, KIND.oats, KIND.rape, CUT] as number[];
/** The share of early grain that still stands in the middle of July. */
const UNCUT = 0.3;

/** The part of a flat convex shape on one side of a line, where `side` is 0 or more. */
function cut(shape: number[], side: (x: number, z: number) => number) {
  const out: number[] = [];
  for (let i = 0, n = shape.length; i < n; i += 2) {
    const x = shape[i], z = shape[i + 1], a = shape[(i + 2) % n], b = shape[(i + 3) % n], here = side(x, z), next = side(a, b);
    if (here >= 0) out.push(x, z);
    if (here >= 0 !== next >= 0) { const t = here / (here - next); out.push(x + (a - x) * t, z + (b - z) * t); }
  }
  return out;
}

/** The squares that the ground is made of: from the western and northern edge, `cell` meters wide. `cuts` says how often one of them is cut in half on each side, by its place from the west and the north. */
export type Weave = { edge: number; cell: number; cuts?: (i: number, j: number) => number };
/** Collects shapes laid over the ground. `up` is 1 for a corner that rises with the crop, and 0 for one that stays on the ground. */
export class Cloth {
  position: number[] = []; look: number[] = []; slope: number[] = []; index: number[] = [];
  private seen = new Map<number, number>();
  private ground: Ground;
  constructor(ground: Ground) { this.ground = ground; }
  private corner(x: number, z: number, look: number[]) {
    // Whole centimeters, so that shapes beside each other share their corners.
    const key = Math.round((x + 20_000) * 100) * 4_000_000 + Math.round((z + 20_000) * 100), had = this.seen.get(key);
    if (had !== undefined) return had;
    const next = this.position.length / 3;
    this.position.push(x, this.ground(x, z), z);
    this.look.push(...look);
    this.tilt(x, z);
    this.seen.set(key, next);
    return next;
  }
  /** Which way the ground leans, in 127ths, so that a slope toward the sun is brighter. */
  private tilt(x: number, z: number) {
    const e = this.ground(x - 12, z) - this.ground(x + 12, z), s = this.ground(x, z - 12) - this.ground(x, z + 12), long = Math.hypot(e, 24, s);
    this.slope.push(Math.round((e / long) * 127), Math.round((s / long) * 127), 0, 0);
  }
  /** Lays a field over the ground's own triangles. `halves` keeps to both triangles of every square, which only matters up close. */
  lay(f: Field, { edge, cell, cuts }: Weave, halves: boolean) {
    this.seen.clear();
    /** Lays what is in one square, or in each quarter of it where the ground is finer. */
    const put = (piece: number[], x0: number, z0: number, wide: number, deep: number) => {
      if (piece.length < 6) return;
      if (deep) {
        const half = wide / 2, x1 = x0 + half, z1 = z0 + half;
        for (const [side, z] of [[cut(piece, (_, z) => z1 - z), z0], [cut(piece, (_, z) => z - z1), z1]] as const) { put(cut(side, (x) => x1 - x), x0, z, half, deep - 1); put(cut(side, (x) => x - x1), x1, z, half, deep - 1); }
        return;
      }
      for (const s of halves ? [cut(piece, (x, z) => wide - (x - x0) - (z - z0)), cut(piece, (x, z) => x - x0 + z - z0 - wide)] : [piece]) {
        if (s.length < 6) continue;
        const at: number[] = [];
        for (let k = 0; k < s.length; k += 2) { const c = this.corner(s[k], s[k + 1], look); if (at.at(-1) !== c && at[0] !== c) at.push(c); }
        for (let k = 2; k < at.length; k++) this.index.push(at[0], at[k], at[k - 1]);
      }
    };
    const look = lookOf(f, 1, 0), [outer, ...holes] = f.rings.map((r) => r.map(([x, z]) => new THREE.Vector2(x, z))), all = [outer, ...holes].flat();
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outer, holes)) {
      const t = [all[a].x, all[a].y, all[b].x, all[b].y, all[c].x, all[c].y], z1 = Math.max(t[1], t[3], t[5]);
      for (let j = Math.floor((Math.min(t[1], t[3], t[5]) - edge) / cell); edge + j * cell < z1; j++) {
        const north = edge + j * cell, band = cut(cut(t, (_, z) => z - north), (_, z) => north + cell - z);
        if (band.length < 6) continue;
        let west = Infinity, east = -Infinity;
        for (let i = 0; i < band.length; i += 2) { west = Math.min(west, band[i]); east = Math.max(east, band[i]); }
        for (let i = Math.floor((west - edge) / cell); edge + i * cell < east; i++) {
          const x0 = edge + i * cell;
          put(cut(cut(band, (x) => x - x0), (x) => x0 + cell - x), x0, north, cell, cuts?.(i, j) ?? 0);
        }
      }
    }
  }
  /** Stands walls along a field's edge, from the ground to the top of the crop, for whoever looks at it from the side. `step` is how far apart their corners may be. */
  wall(f: Field, step: number) {
    for (const ring of f.rings) ring.forEach(([x, z], i) => {
      const [a, b] = ring[(i + 1) % ring.length], long = Math.hypot(a - x, b - z), parts = Math.max(1, Math.ceil(long / step));
      if (!long) return;
      for (let k = 0; k <= parts; k++) {
        const px = x + ((a - x) * k) / parts, pz = z + ((b - z) * k) / parts, y = this.ground(px, pz), n = this.position.length / 3;
        this.position.push(px, y, pz, px, y, pz);
        this.look.push(...lookOf(f, 0, 1), ...lookOf(f, 1, 1));
        this.tilt(px, pz); this.tilt(px, pz);
        if (k < parts) this.index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
      }
    });
  }
  geometry() {
    const p = new Float32Array(this.position), g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("aLook", new THREE.BufferAttribute(new Uint8Array(this.look), 4));
    g.setAttribute("aSlope", new THREE.BufferAttribute(new Int8Array(this.slope), 4, true));
    g.setIndex(new THREE.BufferAttribute(p.length / 3 > 65535 ? new Uint32Array(this.index) : new Uint16Array(this.index), 1));
    g.computeBoundingSphere();
    return g;
  }
}
/** What the shader reads for a corner: what the field looks like with whether it rises and whether it belongs to a wall, the field's own number for its tint, and the way of its rows in 65,536ths of half a turn. */
const lookOf = (f: Field, up: number, wall: number) => { const way = Math.round(((((f.rows / Math.PI) % 1) + 1) % 1) * 65535); return [f.look + 64 * up + 128 * wall, Math.floor(f.seed * 127) + (f.bales ? 128 : 0), way >> 8, way & 255]; };
