import * as THREE from "three";
import type { SceneData } from "./build.ts";
import { cornersOf } from "./corners.ts";
import { areaOf, BAY, facadeOf, pairs, rollOf } from "./facades.ts";
import { footing, type Ground } from "./hills.ts";
import { modelGeometry } from "./models.ts";
import { type Front, openingsOf, type Part, partGeometry, sideOf } from "./parts.ts";
import { FACADE } from "./shaders.ts";
import { numbersOf, type Rows } from "./squares.ts";

const UP = [0, 1, 0];
/** Whether a stadium stands around its field. The others are only the field. */
export const isBowl = ([height]: number[]) => height > 15;
export const fieldOf = (ring: THREE.Vector2[]) => {
  const middle = ring.reduce((m, p) => m.add(p), new THREE.Vector2()).divideScalar(ring.length);
  return ring.map((p) => p.clone().lerp(middle, 0.4));
};

const holds = (ring: THREE.Vector2[], x: number, y: number) => {
  let inside = false;
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside; });
  return inside;
};
/** Small rooftop units are drawn only this close to the center, in meters. */
const UNITS_WITHIN = 1600;

export type Known = (id: string | 0) => number;
/** Walls whose windows are known, by map id. */
export type Real = Record<string, Front[]>;

export function buildingGeometry(data: Pick<SceneData, "buildings" | "stadiums" | "gone" | "joinedFrom">, ground: Ground, known: Known, glass?: number, numbers = numbersOf(data.buildings.length, data.gone), localRoofs = false, fronts: Real = {}) {
  let foot = 0;
  const all = cornersOf({ position: 3, normal: 3, aWall: 2, aBuild: 4 });
  type About = readonly [seed: number, kind: number, facade: number, height: number];
  const put = (x: number, y: number, z: number, n: readonly number[], u: number, v: number, about: About, back?: number) => all.put(x, y + foot, z, n[0], n[1], n[2], u, v, about, undefined, back);
  /** An upright wall between two corners, as two triangles. */
  const wall = (ax: number, az: number, bx: number, bz: number, low: number, high: number, nx: number, nz: number, from: number, to: number, down: number, up: number, about: About) => {
    low += foot;
    high += foot;
    const first = all.put(ax, low, az, nx, 0, nz, from, down, about);
    all.put(bx, low, bz, nx, 0, nz, to, down, about);
    const across = all.put(bx, high, bz, nx, 0, nz, to, up, about);
    all.again(first);
    all.again(across);
    all.put(ax, high, az, nx, 0, nz, from, up, about);
  };
  /** A box on a roof, turned to line up with the building. */
  const box = (cx: number, cy: number, along: THREE.Vector2, long: number, deep: number, from: number, high: number, about: About) => {
    const corner = (i: number, j: number) => [cx + (along.x * i * long - along.y * j * deep) / 2, cy + (along.y * i * long + along.x * j * deep) / 2];
    const c = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    c.forEach((a, i) => {
      const b = c[(i + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      wall(a[0], -a[1], b[0], -b[1], from, from + high, (b[1] - a[1]) / len, (b[0] - a[0]) / len, 0, len, 0, high, about);
    });
    for (const i of [0, 1, 2, 0, 2, 3]) put(c[i][0], from + high, -c[i][1], [0, 1, 0], 0, -1, about);
  };
  data.buildings.forEach(([id, height, ...flat], nth) => {
    const index = numbers[nth];
    const ring = pairs(flat);
    const under = footing(ground, ring), h = height / 2 + under.rise;
    foot = under.foot;
    const k = known(id);
    const s = (index * 7.31) % 97;
    const area = areaOf(ring), facade = facadeOf(height / 2, area, rollOf(index, 1), glass), about = [s, k, facade, h] as const;
    // Each long wall holds a whole number of windows. Short pieces of a curve share them.
    let bays = 0;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      const len = a.distanceTo(b);
      const whole = len > BAY[facade] * 1.5, from = whole ? Math.ceil(bays) : bays;
      const to = from + (whole ? Math.round(len / BAY[facade]) : len / BAY[facade]);
      // A wall whose windows are known is drawn without any, and each of them stands on it on its own.
      const n = [(b.y - a.y) / len, (b.x - a.x) / len], real = fronts[id]?.find((f) => sideOf(flat, f) === i);
      wall(a.x, -a.y, b.x, -b.y, 0, h, n[0], n[1], from, to, 0, h, real ? [s, k + 4 * real[4], FACADE.punched, h] : about);
      if (real) for (const face of openingsOf(real, a, b, about, under, ground, () => h)) for (const [x, y, up, u] of face.corners) put(x, up, -y, face.n, u, Math.max(0, up), face.about);
      bays = to;
    });
    // Most flat roofs sit a little below the top of the wall.
    const deck = h > 7 ? h - 1 : h;
    all.cover(THREE.ShapeUtils.triangulateShape(ring, []), (i) => put(ring[i].x, deck, -ring[i].y, UP, 0, -1, about, ring.length));

    // Lift housings and air handlers, sized to the roof and kept inside its edge.
    if (h <= 7 || area < 260 || index >= (data.joinedFrom ?? Infinity)) return;
    let along = new THREE.Vector2(1, 0), longest = 0;
    ring.forEach((a, i) => { const d = ring[(i + 1) % ring.length].clone().sub(a); if (d.length() > longest) { longest = d.length(); along = d.normalize(); } });
    const xs = ring.map((p) => p.x), ys = ring.map((p) => p.y), left = Math.min(...xs), low = Math.min(...ys), wide = Math.max(...xs) - left, deep = Math.max(...ys) - low;
    const fits = (x: number, y: number, a: number, b: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]].every(([i, j]) => holds(ring, x + (along.x * i * a - along.y * j * b) / 2, y + (along.y * i * a + along.x * j * b) / 2));
    const plant = [s, k, FACADE.plant, h] as const;
    const size = Math.sqrt(area), cx = ring.reduce((n, p) => n + p.x, 0) / ring.length, cy = ring.reduce((n, p) => n + p.y, 0) / ring.length;
    const main = [Math.min(34, size * (0.34 + 0.2 * rollOf(index, 2))), Math.min(20, size * (0.2 + 0.14 * rollOf(index, 3)))];
    const housed = fits(cx, cy, main[0] + 3, main[1] + 3);
    if (housed) box(cx, cy, along, main[0], main[1], deck, h > 60 ? 5.5 : 3.6, plant);
    if (!localRoofs && Math.hypot(cx, cy) > UNITS_WITHIN) return;
    const units = Math.min(9, Math.round(area / 260));
    for (let i = 0; i < units; i++) {
      const x = left + wide * rollOf(index, 10 + i), y = low + deep * rollOf(index, 30 + i), a = 2.4 + 3 * rollOf(index, 50 + i), b = 2 + 1.6 * rollOf(index, 70 + i);
      if (fits(x, y, a + 2.4, b + 2.4) && !(housed && Math.hypot(x - cx, y - cy) < (main[0] + a) / 2 + 1)) box(x, y, along, a, b, deck, 1.3 + rollOf(index, 90 + i), plant);
    }
  });
  // Stands: an outside wall, then seating that slopes down to the field.
  for (const [tall, ...flat] of data.stadiums.filter(isBowl)) {
    const ring = pairs(flat), under = footing(ground, ring), height = tall + under.rise;
    foot = under.foot;
    const inner = fieldOf(ring);
    ring.forEach((a, i) => {
      const j = (i + 1) % ring.length;
      const b = ring[j], len = a.distanceTo(b);
      if (len < 0.01) return;
      const out = [(b.y - a.y) / len, 0, (b.x - a.x) / len];
      const slope = [-out[0] * 0.4, 0.9, -out[2] * 0.4];
      for (const [p, y, u] of [[a, 0, 0], [b, 0, len], [b, height, len], [a, 0, 0], [b, height, len], [a, height, 0]] as const) put(p.x, y, -p.y, out, u / BAY[FACADE.piers], y, [11, 0, FACADE.piers, height]);
      for (const [p, y] of [[a, height], [b, height], [inner[j], 2 + under.rise], [a, height], [inner[j], 2 + under.rise], [inner[i], 2 + under.rise]] as const) put(p.x, y, -p.y, slope, 0, -1, [11, 0, FACADE.piers, height]);
    });
  }
  return all.done();
}

/** What the paint of a shape has to know: whether it brings its own colors, whether it is a landmark's own model, and whether its bricks and tiles come from a picture. */
export type Defines = { PAINT?: number; MODEL?: number; LAID?: number; /** Its front doors are known, so their shader draws them. */ DOORS?: number };
/** Some of what stands on a square: how to make its shape, and which landmark it is, where it is one. */
export type House = { make: () => THREE.BufferGeometry; defines: Defines; model?: number; /** No water is close to any of them. */ dry?: boolean };
/** What all houses of a map share. */
export type Town = { ground: Ground; /** The share of tall buildings with a front of glass. */ glass?: number; joinedFrom?: number; /** Its squares come and go with the view. */ stream?: boolean };

/** A square full of detailed houses is built a few houses at a time, so a slow phone doesn't freeze. A house stays whole, because its sections share its footing. */
const inTurn = (parts: Part[]) => {
  const out: Part[][] = [];
  for (let from = 0, to = 0; from < parts.length; from = to) {
    to = Math.min(from + 1500, parts.length);
    while (to < parts.length && parts[to][8] === parts[to - 1][8]) to++;
    out.push(parts.slice(from, to));
  }
  return out;
};
const knownIn = ({ k = {} }: Plain): Known => (id) => k[id] ?? 0;

/** Puts houses close to water in a list of their own, because they are drawn later than the others: see turns.ts. `from` is where the outline starts in a row, and rows of the same house stay together. */
const byWater = <T extends (Rows["b"] | Part[])[number]>(rows: T[], from: number, houseOf: (row: T) => number, { wet }: Ground) => {
  if (!wet) return [{ some: rows, dry: false }];
  const damp = new Set(rows.filter((r) => {
    let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
    for (let i = from; i < r.length; i += 2) { const x = r[i] as number, y = r[i + 1] as number; west = Math.min(west, x); east = Math.max(east, x); south = Math.min(south, y); north = Math.max(north, y); }
    return wet(west / 2, -north / 2, east / 2, -south / 2);
  }).map(houseOf));
  return [true, false].map((dry) => ({ some: rows.filter((r) => damp.has(houseOf(r)) !== dry), dry }));
};
const groupOf = (part: Part) => part[8];

/** The ordinary houses of a square. The detailed ones stand alone. */
export type Plain = Pick<Rows, "b" | "p" | "t" | "k">;
export const plainIn = ({ b, p, t, x = [], k }: Rows): Plain => { const heavy = new Set(x.map(([group]) => group)); return { b, p: p.filter((r) => !heavy.has(r[8])), t, k }; };
/** The shapes of ordinary houses. `real` gives the walls whose windows are known. */
export function plainOn(rows: Plain, { ground, glass, joinedFrom, stream }: Town, real = (): Real | undefined => undefined): House[] {
  const { b, p, t } = rows, known = knownIn(rows);
  const blocksOf = (some: Rows["b"]) => ({ stadiums: [], joinedFrom, buildings: some.map(([, ...rest]) => rest as SceneData["buildings"][number]) });
  return [
    ...byWater(b, 3, ([n]) => n, ground).filter(({ some }) => some.length).map(({ some, dry }) => ({ make: () => buildingGeometry(blocksOf(some), ground, known, glass, some.map(([n]) => n), stream, real()), defines: {}, dry })),
    ...byWater([...p, ...t], 10, groupOf, ground).flatMap(({ some, dry }) => inTurn(some).map((few) => ({ make: () => partGeometry(few, known, ground, glass, [], real()), defines: { PAINT: 1 }, dry }))),
  ];
}
/** Everything on a square but its raised roads, in shapes that take a moment each, the ordinary houses first. The same rows always give the same list, so the page and its helper know which shape is which by its place in there. See helper.ts. */
export function housesOn(rows: Rows, town: Town): House[] {
  const { p, m = [], x = [], f, w } = rows, { ground, glass } = town, known = knownIn(rows), PAINT = 1;
  return [
    ...plainOn(plainIn(rows), town, () => f).map((house) => (f || w ? { ...house, defines: { ...house.defines, DOORS: 1 } } : house)),
    // These stand alone, so their detailed version can take their place.
    ...x.map(([model]) => { const simple = p.filter((r) => r[8] === model); return { make: () => partGeometry(simple, known, ground, glass), defines: { PAINT }, model }; }),
    ...m.map(([index, model]) => ({ make: () => modelGeometry([model], known, [index]), defines: { PAINT, MODEL: 1 }, model: index })),
  ];
}
/** The small pieces of a square that come after the first view. `rows` is what stands there already. */
export function piecesOn(rows: Rows, small: Rows, { ground, glass }: Town): House[] {
  const known = knownIn(rows);
  return byWater(small.p, 10, groupOf, ground).flatMap(({ some, dry }) => inTurn(some).map((few) => { const own = new Set(few.map(groupOf)), beside = rows.p.filter((p) => own.has(groupOf(p))); return { make: () => partGeometry(few, known, ground, glass, beside), defines: { PAINT: 1 }, dry }; }));
}
