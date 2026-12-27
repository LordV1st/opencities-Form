import * as THREE from "three";
import { join, quad } from "./bus-shapes.ts";
import { block, PART, type Piece } from "./charging-kit.ts";
import { MAKES } from "./charging-models.ts";

/** A charging point: how fast it is at most, what plugs into it, and its number where live data knows it. `socket` means that people bring their own cable. */
export type ChargingPoint = { kw: number; plugs: string[]; socket?: true; live?: string };
/** What a post is: its make as people call it, and `likely` when no source names it. `model` is the shape that the viewer draws for it, and `look` the colors of its operator. */
export type Device = { name: string; likely?: true };
/** One post on the ground. It looks toward `facing`, a compass direction in degrees, and `guess` marks a spot that is estimated. `kw` is what all of its points share. */
export type ChargingPost = { at: [lat: number, lon: number]; facing: number; guess?: true; model?: string; look?: string; device?: Device; kw?: number; points: ChargingPoint[] };
/** The posts of one operator that stand together. `loose` holds points whose spot nobody knows. */
export type ChargingStation = { id: string; name: string; street: string; town?: string; operator?: string; since?: string; always?: true; view?: number; posts: ChargingPost[]; loose?: ChargingPoint[] };
export type ChargingFile = { source: string; license: string; edition: string; live: string; read: string; stations: ChargingStation[] };

/** What someone last heard about a point. A point that isn't listed said nothing that is still true. */
export type PointState = "free" | "busy" | "off";
/** `idle` is before anyone asked for live data, and `silent` when there is none that is still true. */
export type StationState = "idle" | "free" | "busy" | "silent";
export const pointsOf = ({ posts, loose = [] }: ChargingStation) => [...posts.flatMap((p) => p.points), ...loose];
/** One free point is enough for a car, so it makes the station free. */
export function stateOf(station: ChargingStation, states: ReadonlyMap<string, PointState> | null): StationState {
  if (!states) return "idle";
  const said = pointsOf(station).map((p) => p.live && states.get(p.live));
  return said.includes("free") ? "free" : said.includes("busy") ? "busy" : "silent";
}

/** Ordinary posts with sockets, fast ones with cables, and the tall ones of 150 kW and more. */
export type PostKind = "slow" | "fast" | "power";
export const kindOf = ({ points }: ChargingPost): PostKind => { const kw = Math.max(...points.map((p) => p.kw)); return kw >= 100 ? "power" : points.some((p) => p.plugs.some((g) => g !== "Typ 2")) ? "fast" : "slow"; };
/** How wide, deep and tall they are, in meters. These are typical sizes, for posts whose make nobody knows. */
export const SIZE = { slow: [0.38, 0.24, 1.45], fast: [0.62, 0.42, 1.9], power: [0.66, 0.5, 2.4] } as const satisfies Record<PostKind, readonly [number, number, number]>;

const DARK = "#2a3035", LIGHT = "#e6e9e8", GREY = "#9aa1a4", RUBBER = "#17191b";

/** The strip of light around a post. How far a spot is across it says which point it belongs to. */
function strip(w: number, d: number, low: number, high: number, r: number): Piece {
  const g = block(w, d, low, high, r), at = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / w + 0.5, 0.5);
  return [g, "#ffffff", PART.lamp];
}
/** The sign of a flash, on the front. */
function flash(size: number, y: number, z: number): Piece {
  const s = new THREE.Shape([[0.12, 0.5], [-0.3, -0.08], [-0.03, -0.08], [-0.12, -0.5], [0.3, 0.1], [0.03, 0.1]].map(([a, b]) => new THREE.Vector2(a * size, b * size)));
  return [new THREE.ShapeGeometry(s).translate(0, y, z), "#f4f6f5"];
}
const front = (w: number, y0: number, y1: number, z: number, color: string, part?: number): Piece => [quad([-w / 2, y0, z], [w / 2, y0, z], [w / 2, y1, z], [-w / 2, y1, z]), color, part];
/** A thick cable that hangs from the side of a post in a loop, and its plug in a holder. */
function cable(side: number, w: number, d: number, from: number, sag: number, to: number): Piece[] {
  const x = side * (w / 2), out = side * (w / 2 + 0.1), points = [[x, from, 0], [out, from - 0.03, 0.02], [out + side * 0.04, (from + sag) / 2, 0.05], [out, sag + 0.05, 0.1], [out - side * 0.02, sag, 0.17], [x + side * 0.05, sag + 0.12, d / 2 + 0.06], [x + side * 0.045, to - 0.16, d / 2 + 0.05]].map(([a, b, c]) => new THREE.Vector3(a, b, c));
  return [
    [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 22, 0.02, 6), RUBBER],
    [new THREE.BoxGeometry(0.075, 0.22, 0.08).translate(x + side * 0.045, to - 0.06, d / 2 + 0.05), RUBBER], [new THREE.BoxGeometry(0.1, 0.16, 0.13).translate(x + side * 0.03, to + 0.04, d / 2 - 0.03), DARK],
  ];
}

/** A post without the look of any maker, for one that no source names. It looks toward +z, and `many` is how many cables or sockets one sees. */
export function postShape(kind: PostKind, many: number) {
  const [w, d, tall] = SIZE[kind], list: Piece[] = [[block(w + 0.1, d + 0.1, -0.25, 0.05, 0.03), "#a7a49c"]], z = d / 2 + 0.006;
  const sides = many > 1 ? [-1, 1] : [1];
  if (kind === "slow") {
    list.push([block(w, d, 0.05, 1.33, 0.05), LIGHT], strip(w + 0.004, d + 0.004, 1.33, 1.385, 0.05), [block(w, d, 1.385, tall, 0.05), DARK], front(w * 0.72, 0.5, 1.27, z, DARK), front(w * 0.46, 1.1, 1.21, z + 0.004, "#ffffff", PART.screen), flash(0.2, 0.7, z + 0.004));
    // A socket on each side, or a single one in front.
    for (const s of many > 1 ? [-1, 1] : [0]) for (const [r, thick, color] of [[0.062, 0.05, GREY], [0.046, 0.058, RUBBER]] as const) {
      const disc = new THREE.CylinderGeometry(r, r, thick, 16);
      list.push([s ? disc.rotateZ(Math.PI / 2).translate(s * (w / 2), 0.98, 0.01) : disc.rotateX(Math.PI / 2).translate(0, 0.94, z), color]);
    }
  } else if (kind === "fast") {
    list.push([block(w, d, 0.05, 1.76, 0.06), LIGHT], strip(w + 0.004, d + 0.004, 1.76, 1.82, 0.06), [block(w, d, 1.82, tall, 0.06), DARK], front(w * 0.8, 0.72, 1.66, z, DARK), front(w * 0.52, 1.3, 1.56, z + 0.004, "#ffffff", PART.screen), flash(0.28, 0.98, z + 0.004));
    for (const s of sides) list.push(...cable(s, w, d, 1.62, 0.42, 1.05));
    for (const y of [0.22, 0.3, 0.38, 0.46]) list.push(front(w * 0.7, y, y + 0.03, z, GREY));
  } else {
    // The head reaches forward over the screen.
    list.push([block(w, d, 0.05, 2.02, 0.07), DARK], front(w * 0.84, 0.35, 1.92, z, LIGHT), front(w * 0.6, 1.24, 1.66, z + 0.005, "#ffffff", PART.screen), flash(0.34, 0.86, z + 0.005), strip(w + 0.06, d + 0.06, 2.02, 2.1, 0.08), [block(w + 0.06, d + 0.06, 2.1, tall, 0.08), DARK]);
    const [, , ...inner] = Array.from({ length: Math.min(4, many) });
    for (const s of sides) list.push(...cable(s, w, d, 1.94, 0.45, 1.1));
    inner.forEach((_, i) => list.push([new THREE.BoxGeometry(0.075, 0.24, 0.09).translate((i ? 1 : -1) * w * 0.3, 0.9, d / 2 + 0.05), RUBBER]));
  }
  // The flash was drawn with an index, and the other pieces without.
  return join(list);
}

/** The size of a post and its shape: the one of its make, or a typical one. Posts with the same `key` look the same. */
export function lookOf(post: ChargingPost): { key: string; size: readonly [number, number, number]; shape: () => THREE.BufferGeometry } {
  const make = MAKES[post.model ?? ""], points = post.points.slice(0, 4), kind = kindOf(post);
  if (!make) return { key: `${kind}-${points.length}`, size: SIZE[kind], shape: () => postShape(kind, points.length) };
  return { key: [post.model, post.look, ...points.map((p) => (p.socket ? "socket" : p.plugs[0]))].join("-"), size: make.size, shape: () => join(make.build(points, post.look)) };
}
