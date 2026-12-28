import * as THREE from "three";
import type { Ground } from "./hills.ts";
import type { Part } from "./parts.ts";

/** One solar plant in `solar.json`: its spot, its power in kilowatts, how many modules it has, and the day it started or should start. `guess` says that its place on the roof is estimated. */
export type SolarPlant = { id: string; at: [lat: number, lon: number]; kw: number; modules?: number; since?: string; planned?: string | true; ground?: true; guess?: true };
/** A rectangle of modules in decimeters around the spot of its area, how high its first corner is in centimeters over the map's zero, and how much higher the end along u and the side along v are. */
export type SolarPiece = [u0: number, v0: number, u1: number, v1: number, up: number, along: number, across: number];
/** Modules that lie the same way. `plants` are places in the list of plants, more than one where they share a field. `turn` is in degrees counterclockwise. */
export type SolarArea = { plants: number[]; at: [lat: number, lon: number]; turn: number; /** Flat on the roof, in tents of two rows back to back, in tilted rows, on tables in a field, or as the roof of a car park. */ mount: "flush" | "tent" | "row" | "table" | "carport"; /** Which way the ridges of the tents run. */ ridge?: "u" | "v"; tilt?: number; /** The size of one module in meters. */ module: [wide: number, long: number]; pieces: SolarPiece[] };
export type SolarFile = { source: string; license: string; read: string; photo: { source: string; license: string; flown: string }; plants: SolarPlant[]; /** Buildings that carry modules and that the map doesn't have. */ halls: Part[]; areas: SolarArea[] };

/** How far tents lie apart, from ridge to ridge, and how far their halves tilt. Both are typical, and nobody measured them. */
export const TENT = { pitch: 2.35, tilt: Math.tan((10 * Math.PI) / 180) };
/** How far modules stand off a roof, in meters. */
const OFF = 0.1;

/** How many modules fit along both sides of a rectangle, whichever way around fits better. */
export function modulesIn(long: number, deep: number, [wide, tall]: [number, number]): [number, number] {
  const fit = (size: number) => { const n = Math.max(1, Math.round(deep / size)); return [n, Math.abs(deep / (n * size) - 1)]; }, [up, upOff] = fit(tall), [flat, flatOff] = fit(wide);
  return upOff <= flatOff + 0.02 ? [Math.max(1, Math.round(long / wide)), up] : [Math.max(1, Math.round(long / tall)), flat];
}
/** Which plants an area belongs to, as one number for each combination. */
export type Owner = { plants: number[]; pieces: [SolarArea, SolarPiece][] };
export function ownersOf(file: SolarFile): Owner[] {
  const all = new Map<string, Owner>();
  for (const a of file.areas) { const key = a.plants.join(), own = all.get(key) ?? { plants: a.plants, pieces: [] }; own.pieces.push(...a.pieces.map((p): [SolarArea, SolarPiece] => [a, p])); all.set(key, own); }
  return [...all.values()];
}

/** Turns spots in an area, in meters along u and v and up, into meters east, up and south of the middle of the map. */
export function framed({ at, turn }: SolarArea, spot: (at: [number, number]) => [x: number, z: number]) {
  const [x, z] = spot(at), a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return (u: number, v: number, up: number) => new THREE.Vector3(x + u * c - v * s, up, z - u * s - v * c);
}
/** Until about 2012 most modules were blue with silver frames, then darker, and since about 2019 black all over. Nobody recorded which ones a plant has. In a field that several plants share, the oldest one counts, and the list starts with those. */
export const lookOf = ({ since }: SolarPlant) => (!since ? 2 : since < "2013" ? 0 : since < "2019" ? 1 : 2);

/** On flat roofs and in fields, the aerial photo shows silver frames around black modules too. */
const styleOf = (look: number, { mount }: SolarArea) => (look === 2 && mount !== "flush" ? 3 : look);

type Quad = { corners: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]; cells: [number, number] };
/** The sheets of modules in one piece. Their corners go around from the start of the low edge. Metal behind a row has no cells. */
export function sheetsOf(area: SolarArea, [a, b, c, d, z, du, dv]: SolarPiece, place: ReturnType<typeof framed>): Quad[] {
  const [u0, v0, u1, v1, up, along, across] = [a / 10, b / 10, c / 10, d / 10, z / 100, du / 100, dv / 100], long = u1 - u0, deep = v1 - v0, off = area.mount === "table" || area.mount === "carport" ? 0 : OFF;
  const base = (u: number, v: number) => up + (along * (u - u0)) / long + (across * (v - v0)) / deep + off, at = (u: number, v: number, more = 0) => place(u, v, base(u, v) + more);
  const quad = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3, s: THREE.Vector3, cells: [number, number]): Quad => ({ corners: [p, q, r, s], cells });
  if (area.mount === "row") {
    const rise = Math.tan(((area.tilt ?? 15) * Math.PI) / 180) * deep;
    return [quad(at(u0, v0), at(u1, v0), at(u1, v1, rise), at(u0, v1, rise), modulesIn(long, deep * 1.04, area.module)), quad(at(u1, v1, -off), at(u0, v1, -off), at(u0, v1, rise), at(u1, v1, rise), [0, 0])];
  }
  if (area.mount === "tent") {
    const over = area.ridge === "v", span = over ? long : deep, run = over ? deep : long, n = Math.max(1, Math.round(span / TENT.pitch)), step = span / n, half = step / 2, high = half * TENT.tilt, out: Quad[] = [];
    const cells: [number, number] = [Math.max(1, Math.round(run / area.module[1])), 1];
    for (let i = 0; i < n; i++) {
      const low = i * step + 0.03, top = i * step + half, gap = 0.04;
      // Both halves rise toward the ridge, with a slit along it.
      if (over) out.push(quad(at(u0 + low, v1), at(u0 + low, v0), at(u0 + top - gap, v0, high), at(u0 + top - gap, v1, high), cells), quad(at(u0 + low + step - 0.06, v0), at(u0 + low + step - 0.06, v1), at(u0 + top + gap, v1, high), at(u0 + top + gap, v0, high), cells));
      else out.push(quad(at(u0, v0 + low), at(u1, v0 + low), at(u1, v0 + top - gap, high), at(u0, v0 + top - gap, high), cells), quad(at(u1, v0 + low + step - 0.06), at(u0, v0 + low + step - 0.06), at(u0, v0 + top + gap, high), at(u1, v0 + top + gap, high), cells));
    }
    return out;
  }
  return [quad(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), modulesIn(long, Math.hypot(deep, across), area.module))];
}

/** The middle of the modules in a piece, and which way they look, as a compass direction in degrees. Of tents the side closer to south counts, and modules that lie flat are seen from the south. */
export function middleOf(area: SolarArea, piece: SolarPiece, spot: (at: [number, number]) => [x: number, z: number]) {
  const sheets = sheetsOf(area, piece, framed(area, spot)).filter(({ cells }) => cells[0]), half = sheets.length >> 1;
  const [{ middle, out }] = sheets.slice(Math.max(0, half - 1), half + 1).map(({ corners: [p, q, r, s] }) => ({ middle: p.clone().lerp(r, 0.5), out: q.clone().sub(p).cross(s.clone().sub(p)).normalize() })).sort((a, b) => b.out.z - a.out.z);
  return { middle, facing: Math.hypot(out.x, out.z) < 0.03 ? 180 : ((Math.atan2(out.x, -out.z) * 180) / Math.PI + 360) % 360 };
}

/** All modules of a place in one shape. `aCell` counts them along both sides of a sheet. `aLook` holds how they look, 1 where they lie flat on a roof, 1 when chosen, and 1 for metal. `aSize` is how large one module is along both sides, in steps of 2 centimeters, and a number of its own for each sheet. */
export function panelsOf(owners: { owner: Owner; look: number }[], spot: (at: [number, number]) => [x: number, z: number]) {
  const position: number[] = [], normal: number[] = [], cell: number[] = [], look: number[] = [], size: number[] = [], index: number[] = [], ranges: [from: number, to: number][] = [];
  const n = new THREE.Vector3(), e = new THREE.Vector3();
  for (const { owner, look: style } of owners) {
    const from = position.length / 3, frames = new Map<SolarArea, ReturnType<typeof framed>>();
    for (const [area, piece] of owner.pieces) {
      let place = frames.get(area);
      if (!place) frames.set(area, (place = framed(area, spot)));
      for (const { corners: [p, q, r, s], cells: [m, k] } of sheetsOf(area, piece, place)) {
        const first = position.length / 3, wide = Math.round((p.distanceTo(q) / Math.max(1, m)) * 50), long = Math.round((p.distanceTo(s) / Math.max(1, k)) * 50);
        n.subVectors(q, p).cross(e.subVectors(s, p)).normalize();
        [p, q, r, s].forEach((c, i) => { position.push(c.x, c.y, c.z); normal.push(n.x, n.y, n.z); cell.push(i === 1 || i === 2 ? m : 0, i > 1 ? k : 0); look.push(styleOf(style, area), area.mount === "flush" ? 1 : 0, 0, m ? 0 : 1); size.push(Math.min(255, wide), Math.min(255, long), (first / 4) % 251); });
        index.push(first, first + 1, first + 2, first, first + 2, first + 3);
      }
    }
    ranges.push([from, position.length / 3]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(normal.map((v) => Math.round(v * 127))), 3, true));
  g.setAttribute("aCell", new THREE.Float32BufferAttribute(cell, 2));
  g.setAttribute("aLook", new THREE.BufferAttribute(new Uint8Array(look), 4));
  g.setAttribute("aSize", new THREE.BufferAttribute(new Uint8Array(size), 3));
  g.setIndex(index);
  return { geometry: g, ranges };
}

/** How far a shadow stays above the roof or the ground, in meters. */
const LIFT = { roof: 0.03, ground: 0.12 };
/** What throws the shadows of modules: every corner, with the way the roof or the ground below it faces, and how high above that it is. */
export function shadesOf(pieces: [SolarArea, SolarPiece][], spot: (at: [number, number]) => [x: number, z: number], ground: Ground) {
  const position: number[] = [], base: number[] = [], index: number[] = [], n = new THREE.Vector3(), e = new THREE.Vector3(), d = new THREE.Vector3();
  for (const [area, piece] of pieces) {
    const place = framed(area, spot), high = area.mount === "table" || area.mount === "carport", [a, b, c, f, z, du, dv] = piece, foot = place(a / 10, b / 10, z / 100);
    if (high) n.set(0, 1, 0); else n.subVectors(place(c / 10, b / 10, (z + du) / 100), foot).cross(e.subVectors(place(a / 10, f / 10, (z + dv) / 100), foot)).normalize();
    for (const { corners, cells } of sheetsOf(area, piece, place)) {
      if (!cells[0]) continue;
      const first = position.length / 3;
      for (const p of corners) { position.push(p.x, p.y, p.z); base.push(n.x, n.y, n.z, high ? p.y - ground(p.x, p.z) - LIFT.ground : d.subVectors(p, foot).dot(n) - LIFT.roof); }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("aBase", new THREE.Float32BufferAttribute(base, 4));
  g.setIndex(index);
  return g;
}

/** Aluminum, a black frame, concrete, and zinc-coated steel. `BELOW` is added for what is in the shade of the modules. */
const ALU = 0, BLACK = 2, STONE = 4, STEEL = 6, BELOW = 1;
/** What carries some modules, seen only up close: the edges of the frames, rails, clamps, beams, braces and stones that hold them down. How these are built is typical for each kind of mount, and nobody measured them. */
export function fittingsOf(pieces: { area: SolarArea; piece: SolarPiece; look: number }[], spot: (at: [number, number]) => [x: number, z: number], ground: Ground) {
  const position: number[] = [], normal: number[] = [], kinds: number[] = [], index: number[] = [], UP = new THREE.Vector3(0, 1, 0);
  const d = new THREE.Vector3(), side = new THREE.Vector3(), over = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  const face = (corners: THREE.Vector3[], way: THREE.Vector3, kind: number) => {
    const first = position.length / 3;
    for (const p of corners) { position.push(p.x, p.y, p.z); normal.push(way.x * 127, way.y * 127, way.z * 127); kinds.push(kind); }
    for (let i = 2; i < corners.length; i++) index.push(first, first + i - 1, first + i);
  };
  /** A straight bar from one spot to another, so wide and so high. */
  const bar = (from: THREE.Vector3, to: THREE.Vector3, wide: number, high: number, kind: number, up = UP) => {
    d.subVectors(to, from).normalize(); side.crossVectors(d, up).normalize(); over.crossVectors(side, d);
    const at = (end: THREE.Vector3, i: number, j: number) => end.clone().addScaledVector(side, (i * wide) / 2).addScaledVector(over, (j * high) / 2), [a, b, c, f] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [at(from, i, j), at(to, i, j)]);
    face([a[0], b[0], b[1], a[1]], over.clone().negate(), kind); face([b[0], c[0], c[1], b[1]], side, kind);
    face([c[0], f[0], f[1], c[1]], over, kind); face([f[0], a[0], a[1], f[1]], side.clone().negate(), kind);
    face([a[0], f[0], c[0], b[0]], d.clone().negate(), kind); face([a[1], b[1], c[1], f[1]], d, kind);
  };
  for (const { area, piece, look } of pieces) {
    const place = framed(area, spot), [u0, v0, u1, v1] = piece.map((q) => q / 10), [, , , , z, du, dv] = piece, long = u1 - u0, deep = v1 - v0, style = styleOf(look, area), frame = style === 2 ? BLACK : ALU;
    /** A spot over the roof, or for tables over their own surface. */
    const at = (u: number, v: number, more: number) => place(u, v, (z + (du * (u - u0)) / long + (dv * (v - v0)) / deep) / 100 + more), sheets = sheetsOf(area, piece, place).filter((s) => s.cells[0]);
    for (const { corners } of sheets) {
      n.subVectors(corners[1], corners[0]).cross(e.subVectors(corners[3], corners[0])).normalize();
      const low = corners.map((c) => c.clone().addScaledVector(n, -0.035));
      corners.forEach((c, i) => { const j = (i + 1) % 4; face([low[i], low[j], corners[j], c], e.subVectors(corners[j], c).cross(n).normalize(), frame); });
    }
    const [m, k] = sheets[0].cells, wide = long / m, tall = deep / k;
    if (area.mount === "flush") {
      // Two rails under each row, across the long sides of the modules. Only the ends that stick out are drawn, because all else lies hidden so close below the modules that it would flicker through them.
      const out = 0.07, into = 0.02, near = OFF - 0.057;
      if (tall >= wide) for (let j = 0; j < k; j++) for (const t of [0.22, 0.78]) { const v = v0 + (j + t) * tall; bar(at(u0 - out, v, near), at(u0 + into, v, near), 0.04, 0.04, ALU); bar(at(u1 - into, v, near), at(u1 + out, v, near), 0.04, 0.04, ALU); }
      else for (let i = 0; i < m; i++) for (const t of [0.22, 0.78]) { const u = u0 + (i + t) * wide; bar(at(u, v0 - out, near), at(u, v0 + into, near), 0.04, 0.04, ALU); bar(at(u, v1 - into, near), at(u, v1 + out, near), 0.04, 0.04, ALU); }
    } else if (area.mount === "tent") {
      // Rails on the roof from tent to tent, and short posts under both ends of every ridge.
      const across = area.ridge === "v", span = across ? long : deep, run = across ? deep : long, tents = Math.max(1, Math.round(span / TENT.pitch)), step = span / tents, ridge = (step / 2) * TENT.tilt, spotOf = (s: number, r: number, more: number) => (across ? at(u0 + s, v0 + r, more) : at(u0 + r, v0 + s, more));
      for (let i = 0; i <= m * k; i++) { const r = Math.min(run - 0.03, Math.max(0.03, (i * run) / (m * k))); bar(spotOf(-0.12, r, 0.035), spotOf(span + 0.12, r, 0.035), 0.05, 0.045, ALU); }
      for (let i = 0; i < tents; i++) for (const r of [0.03, run - 0.03]) { bar(spotOf((i + 0.5) * step, r, 0.05), spotOf((i + 0.5) * step, r, OFF + ridge - 0.04), 0.04, 0.04, ALU, d.subVectors(at(u1, v0, 0), at(u0, v0, 0)).normalize().clone()); }
      for (let i = 0; i < tents; i++) { const s = i * step; for (const r of [0.45, run - 0.45]) if (i) bar(spotOf(s - 0.1, r, 0.075), spotOf(s + 0.1, r, 0.075), 0.38, 0.06, STONE); }
    } else if (area.mount === "row") {
      const rise = Math.tan(((area.tilt ?? 15) * Math.PI) / 180) * deep, count = Math.max(1, Math.round(long / 1.7));
      for (let i = 0; i <= count; i++) {
        const u = Math.min(u1 - 0.03, Math.max(u0 + 0.03, u0 + (i * long) / count));
        bar(at(u, v0 - 0.08, 0.03), at(u, v1 + 0.45, 0.03), 0.05, 0.05, ALU);
        bar(at(u, v1 + 0.24, 0.10), at(u, v1 + 0.40, 0.10), 0.40, 0.09, STONE);
      }
      // The ends are closed, as the back is.
      for (const [u, way] of [[u0, -1], [u1, 1]]) { const [p, q, r] = [at(u, v0, OFF), at(u, v1, 0.03), at(u, v1, rise + OFF - 0.02)]; face([p, q, r], d.subVectors(place(u1, v0, 0), place(u0, v0, 0)).normalize().multiplyScalar(way), ALU); }
    } else {
      const roof = area.mount === "carport", posts = postsIn(long, roof), rows: number[] = [];
      if (tall >= wide) for (let j = 0; j < k; j++) rows.push((j + 0.22) * tall, (j + 0.78) * tall); else for (let j = 0; j <= k; j++) rows.push(Math.min(deep - 0.08, Math.max(0.08, j * tall)));
      const thick = roof ? 0.12 : 0.07, beam = roof ? 0.24 : 0.11;
      for (const v of rows) bar(at(u0, v0 + v, -0.037 - thick / 2), at(u1, v0 + v, -0.037 - thick / 2), roof ? 0.08 : 0.05, thick, STEEL + BELOW);
      for (let i = 0; i < posts; i++) {
        const u = u0 + ((i + 0.5) / posts) * long, down = -0.037 - thick - beam / 2;
        bar(at(u, v0 + deep * 0.04, down), at(u, v0 + deep * 0.96, down), roof ? 0.16 : 0.07, beam, STEEL + BELOW);
        if (roof) continue;
        const top = at(u, v0 + deep * FEET.table[1], down), foot = top.clone().setY(ground(top.x, top.z));
        bar(foot.lerp(top, 0.45), at(u, v0 + deep * 0.52, down), 0.05, 0.05, STEEL + BELOW);
      }
      // A car park roof has an edge all around.
      if (roof) { const y = -0.15, ends = [at(u0, v0, y), at(u1, v0, y), at(u1, v1, y), at(u0, v1, y)]; ends.forEach((p, i) => bar(p, ends[(i + 1) % 4], 0.05, 0.22, STEEL)); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(Int8Array.from(normal, Math.round), 3, true));
  g.setAttribute("aKind", new THREE.BufferAttribute(new Uint8Array(kinds), 1));
  g.setIndex(index);
  return g;
}

/** Short grass under the tables of a solar park and halfway to the next row, laid on the hills. `aEdge` is how far each corner is from the edges of its piece, in meters. */
export function lawnOf(areas: SolarArea[], spot: (at: [number, number]) => [x: number, z: number], ground: Ground) {
  const position: number[] = [], normal: number[] = [], edge: number[] = [], index: number[] = [], n = new THREE.Vector3(), ACROSS = 4;
  for (const area of areas) {
    const place = framed(area, spot);
    for (const [a, b, c, d] of area.pieces) {
      const deep = (d - b) / 10, more = Math.max(1.5, deep * 0.6), [u0, v0, u1, v1] = [a / 10 - 1.6, b / 10 - more, c / 10 + 1.6, d / 10 + more], along = Math.max(2, Math.round((u1 - u0) / 4)), first = position.length / 3;
      for (let i = 0; i <= along; i++) for (let j = 0; j <= ACROSS; j++) {
        const u = u0 + ((u1 - u0) * i) / along, v = v0 + ((v1 - v0) * j) / ACROSS, p = place(u, v, 0), y = ground(p.x, p.z);
        n.set(ground(p.x - 1, p.z) - ground(p.x + 1, p.z), 2, ground(p.x, p.z - 1) - ground(p.x, p.z + 1)).normalize();
        position.push(p.x, y + 0.05, p.z); normal.push(n.x, n.y, n.z); edge.push(Math.min(u - u0, u1 - u), Math.min(v - v0, v1 - v));
        if (i && j) { const k = first + i * (ACROSS + 1) + j; index.push(k - ACROSS - 2, k - 1, k, k - ACROSS - 2, k, k - ACROSS - 1); }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute("aEdge", new THREE.Float32BufferAttribute(edge, 2));
  g.setIndex(index);
  return g;
}

/** How far up a table or a car park roof its two rows of posts stand, from its low edge. */
const FEET = { table: [0.22, 0.8], carport: [0.1, 0.9] };
/** How many pairs of posts carry a table or a car park roof. */
const postsIn = (long: number, carport: boolean) => Math.max(1, Math.round(long / (carport ? 5 : 4)));
/** The posts under tables and car park roofs: where each stands, and how high it is. */
export function postsOf(area: SolarArea, spot: (at: [number, number]) => [x: number, z: number], ground: Ground) {
  const place = framed(area, spot), out: { x: number; y: number; z: number; high: number }[] = [], carport = area.mount === "carport", beams = carport ? 0.3 : 0.17;
  for (const [a, b, c, d, z, du, dv] of area.pieces) {
    const [u0, v0, u1, v1] = [a / 10, b / 10, c / 10, d / 10], n = postsIn(u1 - u0, carport);
    for (let i = 0; i < n; i++) for (const t of carport ? FEET.carport : FEET.table) {
      const u = u0 + ((i + 0.5) / n) * (u1 - u0), top = place(u, v0 + t * (v1 - v0), (z + (du * (i + 0.5)) / n + dv * t) / 100 - beams), y = ground(top.x, top.z) - 0.3;
      out.push({ x: top.x, y, z: top.z, high: top.y - y });
    }
  }
  return out;
}
