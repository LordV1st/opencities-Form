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

/** All modules of a place in one shape. `aCell` counts them along both sides of a sheet, and `aLook` holds how they look, 1 where they lie flat on a roof, 1 when chosen, and 1 for metal. `aLow` is the ground under each corner. */
export function panelsOf(owners: { owner: Owner; look: number }[], spot: (at: [number, number]) => [x: number, z: number], ground: Ground | null) {
  const position: number[] = [], normal: number[] = [], cell: number[] = [], look: number[] = [], low: number[] = [], index: number[] = [], ranges: [from: number, to: number][] = [];
  const n = new THREE.Vector3(), e = new THREE.Vector3();
  for (const { owner, look: style } of owners) {
    const from = position.length / 3, frames = new Map<SolarArea, ReturnType<typeof framed>>();
    for (const [area, piece] of owner.pieces) {
      let place = frames.get(area);
      if (!place) frames.set(area, (place = framed(area, spot)));
      for (const { corners: [p, q, r, s], cells: [m, k] } of sheetsOf(area, piece, place)) {
        const first = position.length / 3;
        n.subVectors(q, p).cross(e.subVectors(s, p)).normalize();
        [p, q, r, s].forEach((c, i) => { position.push(c.x, c.y, c.z); normal.push(n.x, n.y, n.z); cell.push(i === 1 || i === 2 ? m : 0, i > 1 ? k : 0); look.push(style, area.mount === "flush" ? 1 : 0, 0, m ? 0 : 1); if (ground) low.push(ground(c.x, c.z)); });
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
  if (ground) g.setAttribute("aLow", new THREE.Float32BufferAttribute(low, 1));
  g.setIndex(index);
  return { geometry: g, ranges };
}

/** The posts under tables and car park roofs: where each stands, and how high it is. */
export function postsOf(area: SolarArea, spot: (at: [number, number]) => [x: number, z: number], ground: Ground) {
  const place = framed(area, spot), out: { x: number; y: number; z: number; high: number }[] = [], tall = area.mount === "carport";
  for (const [a, b, c, d, z, du, dv] of area.pieces) {
    const [u0, v0, u1, v1] = [a / 10, b / 10, c / 10, d / 10], n = Math.max(1, Math.round((u1 - u0) / (tall ? 5 : 4)));
    for (let i = 0; i < n; i++) for (const t of tall ? [0.1, 0.9] : [0.22, 0.8]) {
      const u = u0 + ((i + 0.5) / n) * (u1 - u0), top = place(u, v0 + t * (v1 - v0), (z + (du * (i + 0.5)) / n + dv * t) / 100), y = ground(top.x, top.z) - 0.3;
      out.push({ x: top.x, y, z: top.z, high: top.y - y });
    }
  }
  return out;
}
