import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { horizonOf } from "./horizon.ts";
import type { Solid } from "./pick.ts";
import type { RoadFacts } from "./road-facts.ts";
import { roadHeight } from "./road-height.ts";
import { CELL, PAINT, nameFragment, nameVertex } from "./street-name-shaders.ts";

/** Meters east and south of the middle of the map. */
type Spot = [x: number, z: number];
/** One street with a name, from one end to the other: its middle line, how far each point is from the start, and its width, all in meters. */
export type Street = { name: string; wide: number; line: Spot[]; at: number[]; long: number };
type Facts = { roads: readonly (readonly number[])[]; decks: readonly (readonly number[])[]; road: (i: number) => RoadFacts | undefined; deck: (i: number) => RoadFacts | undefined };
export type StreetNames = ReturnType<typeof streetNamesOf>;
/** What of the page lies over the map, such as a button. */
export type Cover = { left: number; top: number; right: number; bottom: number };
/** After the colors of areas and the lines of buses and trails, so that people can read where they are, and before the dots. */
const ORDER = 25.5;
type Host = {
  facts: Facts; /** The ground with the finer heights near people. */ ground: Ground; scene: THREE.Scene;
  /** The light, the shadows and the weather that everything on the ground shares. */
  uniforms: Record<string, THREE.IUniform>; defines: Record<string, number>;
  /** Pixels of the screen for a meter at a distance of one meter, and pixels of the screen for each pixel of the page. */
  scale: THREE.IUniform<number>; dense: () => number;
  /** The houses and the trees of the map, which can hide a name. Both are other lists once more of the map is there. */
  walls: () => Solid[]; trees: () => Int16Array | null; streamed: boolean;
  /** Without movement: names come and go at once. */
  still: boolean;
  /** Asks for another picture. */
  wake: () => void;
};

const far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Puts the pieces of each street together. The map cuts a street wherever something about it changes, and a name needs the whole. Where several pieces of one street meet, the two that go straight on belong together. */
export function streetsOf({ roads, decks, road, deck }: Facts): Street[] {
  type Piece = { name: string; wide: number; line: Spot[]; next: [End | null, End | null]; used: boolean };
  type End = { piece: Piece; end: 0 | 1 };
  const pieces: Piece[] = [], ends = new Map<string, End[]>();
  const add = (name: string | undefined, [width, ...flat]: readonly number[], n: number) => {
    if (!name) return;
    const line: Spot[] = [];
    for (let i = 0; i + 1 < flat.length; i += n) { const p: Spot = [flat[i] / 2, -flat[i + 1] / 2]; if (!line.length || far(line[line.length - 1], p) > 0.2) line.push(p); }
    if (line.length < 2) return;
    const piece: Piece = { name, wide: width, line, next: [null, null], used: false };
    pieces.push(piece);
    for (const end of [0, 1] as const) { const [x, z] = line[end ? line.length - 1 : 0], key = `${name} ${Math.round(x * 2)} ${Math.round(z * 2)}`, there = ends.get(key); if (there) there.push({ piece, end }); else ends.set(key, [{ piece, end }]); }
  };
  roads.forEach((r, i) => add(road(i)?.name, r, 2));
  decks.forEach((d, i) => add(deck(i)?.name, d, 3));
  /** Which way a piece leaves the spot where it ends. */
  const leaves = ({ piece: { line }, end }: End): Spot => { const [a, b] = end ? [line[line.length - 1], line[line.length - 2]] : [line[0], line[1]], l = far(a, b); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (const here of ends.values()) {
    const ways = here.map(leaves), pairs = here.flatMap((a, i) => here.slice(0, i).map((b, k) => ({ a, b, bend: ways[i][0] * ways[k][0] + ways[i][1] * ways[k][1] }))).sort((a, b) => a.bend - b.bend);
    for (const { a, b, bend } of pairs) {
      if (bend > 0.5 || a.piece.next[a.end] || b.piece.next[b.end]) continue;
      a.piece.next[a.end] = b; b.piece.next[b.end] = a;
    }
  }
  return pieces.flatMap((first) => {
    if (first.used) return [];
    // Back to where the street begins, or around once where it is a ring.
    let start: End = { piece: first, end: 0 };
    for (let back = first.next[0]; back && back.piece !== first; back = start.piece.next[start.end]) start = { piece: back.piece, end: back.end ? 0 : 1 };
    const line: Spot[] = [];
    let wide = 0, now: End | null = start;
    while (now && !now.piece.used) {
      const { piece, end }: End = now, part = end ? [...piece.line].reverse() : piece.line, l = part.reduce((s, p, i) => s + (i ? far(p, part[i - 1]) : 0), 0);
      piece.used = true; wide += piece.wide * l; line.push(...(line.length ? part.slice(1) : part));
      now = piece.next[end ? 0 : 1];
    }
    const at = [0];
    for (let i = 1; i < line.length; i++) at.push(at[i - 1] + far(line[i], line[i - 1]));
    const long = at[at.length - 1];
    return [{ name: first.name, wide: wide / long, line, at, long }];
  });
}

/** The spot that is `s` meters from the start of a street. */
export function spotAt({ line, at }: Street, s: number): Spot {
  let low = 0, high = at.length - 1;
  while (high - low > 1) { const mid = (low + high) >> 1; if (at[mid] > s) high = mid; else low = mid; }
  const t = Math.min(1, Math.max(0, (s - at[low]) / (at[high] - at[low] || 1))), [a, b] = [line[low], line[high]];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/** Where each letter of a name stands along it, from its middle, and how long the name is, all in letter sizes. A gap has no letter. */
export type Word = { long: number; letters: { char: string; at: number }[] };
export type Letter = { char: string; x: number; z: number; /** The way people read. */ dx: number; dz: number };
/** Letters turn against each other by at most this much, and a whole name by at most that much. */
const BEND = 0.38, TURN = 1.5;
/** Lays a name along a street, letter by letter, around the spot `s`. `size` is the size of the letters in meters, and `turned` reads it from the street's end. Null where the street is too short or bends too sharply. */
export function lay(street: Street, word: Word, s: number, size: number, turned: boolean): Letter[] | null {
  const half = (word.long * size) / 2, way = turned ? -1 : 1, reach = size * 0.55;
  if (s - half < 0 || s + half > street.long) return null;
  const out: Letter[] = [];
  let first = 0, last = 0;
  for (const { char, at } of word.letters) {
    const here = s + way * at * size, a = spotAt(street, here - reach), m = spotAt(street, here), b = spotAt(street, here + reach), l = far(a, b);
    if (l < reach) return null;
    const dx = ((b[0] - a[0]) / l) * way, dz = ((b[1] - a[1]) / l) * way, angle = Math.atan2(dz, dx);
    if (out.length) {
      const by = Math.atan2(Math.sin(angle - last), Math.cos(angle - last));
      first += by;
      if (Math.abs(by) > BEND || Math.abs(first) > TURN) return null;
    }
    last = angle;
    // Between its neighbors, so that a kink in the map becomes a bend.
    out.push({ char, x: (a[0] + 2 * m[0] + b[0]) / 4, z: (a[1] + 2 * m[1] + b[1]) / 4, dx, dz });
  }
  return out;
}

/** Sizes go up in steps, so that a name stays as it was painted while people come closer, until a smaller one takes its place. */
export const sizeOf = (step: number) => 2 ** (step / 2);
/** The smallest letters fit between the curbs, and the largest ones stay close enough to the street to belong to it. In meters, for a street of this width. */
export const limitsOf = (wide: number): [least: number, most: number] => [Math.max(2.4, wide * 0.6), wide < 8 ? wide * 2.8 : wide * 4.2];
/** The step for a spot, and with `had` the one it has already, which it keeps until another one fits much better, and for `loose` steps longer. Null where the letters would be too large for the street. */
export function stepFor(ideal: number, wide: number, had?: number, loose = 0): number | null {
  const [least, most] = limitsOf(wide), want = 2 * Math.log2(Math.max(least, ideal)), step = had !== undefined && Math.abs(want - had) < 0.75 + loose ? had : Math.round(want);
  return sizeOf(step) > most * (had === undefined ? 1 : 1.1) ? null : step;
}

/** How large the letters are on the screen, in pixels of the page, and how many of them lie between two places with the same name. */
const SIZE = 13, AGAIN = 44;
/** How much room each letter keeps free around it for other names, in letter sizes. */
const ROOM = 0.75;
/** Meters between the spots where a name can be, how far away the last ones are, and how many letters are shown at once. */
const PACE = 12, RANGE = 3600, MOST = 3000;
/** Milliseconds between two looks at which names fit, until houses and trees that have just loaded count too, and that a new name stays in any case. Seconds until a name has come or gone. */
const EVERY = 250, LATER = 1500, HOLD = 1000, FADE = 0.45;
/** The smallest letters up close, in meters, and how much smaller than they should be letters get for a short street, before a name comes and until it goes. */
const TINY = 1.6, SMALL = [0.7, 0.6];
/** Letters are larger where people see them from the side, up to so many times. */
const FLAT = 0.5;
/** From how many sides people look at a spot, for what hides it. How much of the street has to be in sight below a name, where it is paint and from far away, in meters, and how much less is enough for one that is there already. */
const SIDES = 36, CLEAR = [0.85, 0.3], AFAR = [400, 1600], STAYS = 0.75;
/** How steeply people have to look down at a name to read it, as the sine of the angle, before it comes and until it goes. */
const LEVEL = [0.24, 0.19];
/** From where on a spot counts as in the picture, whose edge is at 1. */
const EDGE = 0.99;
/** Meters between the spots of a street where that is worked out. */
const CLOSE = 5;

/** A name at a spot of a street, with its letters, its middle, and how far it reaches to each side, in meters. */
type Place = { street: number; s: number; step: number; turned: boolean; letters: Letter[]; mid: Spot; half: number };
/** One that is on the map: what the graphics card needs for its letters, where they are in its list, how much of it shows, and when it came. */
type Name = Place & { marks: Float32Array; first: number; seen: number; stays: boolean; since: number };
/** The numbers for each letter, as `nameVertex` names them, and how many they are together. */
const MARKS = [["aSpot", 3], ["aRun", 3], ["aLean", 1], ["aCell", 4], ["aWide", 1]] as const, EACH = 12;

/** The letters on one picture: in red the letter, and in green the dark edge around it. */
function sheetOf(names: string[]) {
  const chars = [...new Set(names.join(""))].filter((c) => c !== " ").sort(), HIGH = 96, em = HIGH / CELL, PAD = 9, WIDE = 1024, font = `700 ${em}px "DIN Alternate", Bahnschrift, "Avenir Next", "Segoe UI", Roboto, Arial, sans-serif`;
  const canvas = typeof document === "undefined" ? null : document.createElement("canvas"), g = canvas?.getContext("2d");
  if (g) g.font = font;
  const width = (text: string) => (g ? g.measureText(text).width : text.length * em * 0.56);
  const cells = new Map<string, { cell: [number, number, number, number]; wide: number }>(), places: [char: string, x: number, y: number, wide: number][] = [];
  let x = 0, y = 0;
  for (const c of chars) { const w = Math.ceil(width(c)) + 2 * PAD; if (x + w > WIDE) { x = 0; y += HIGH; } places.push([c, x, y, w]); x += w; }
  const high = THREE.MathUtils.ceilPowerOfTwo(y + HIGH);
  for (const [c, u, v, w] of places) cells.set(c, { cell: [u / WIDE, 1 - (v + HIGH) / high, (u + w) / WIDE, 1 - v / high], wide: w / em });
  let texture: THREE.Texture;
  if (canvas && g) {
    Object.assign(canvas, { width: WIDE, height: high });
    g.fillStyle = "#000"; g.fillRect(0, 0, WIDE, high);
    Object.assign(g, { font, textBaseline: "alphabetic", lineJoin: "round", globalCompositeOperation: "lighter" });
    for (const [c, u, v] of places) {
      const at = [u + PAD, v + HIGH / 2 + em * 0.355] as const;
      // Its edge gets lighter outward.
      g.strokeStyle = "rgb(0 64 0)";
      for (const w of [16, 12, 8, 4]) { g.lineWidth = w; g.strokeText(c, ...at); }
      g.fillStyle = "rgb(255 0 0)"; g.fillText(c, ...at);
    }
    texture = Object.assign(new THREE.CanvasTexture(canvas), { anisotropy: 8 });
  } else texture = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  /** With a little more room between the letters, as on any map. */
  const wordOf = (name: string): Word => {
    const letters: Word["letters"] = [], room = 0.05;
    [...name].forEach((char, i, all) => { if (char !== " ") letters.push({ char, at: (width(all.slice(0, i + 1).join("")) - width(char) / 2) / em + i * room }); });
    const long = width(name) / em + (name.length - 1) * room;
    for (const l of letters) l.at -= long / 2;
    return { long, letters };
  };
  return { texture, cells, wordOf };
}

/** The names of the streets, painted onto them. They follow every curve and slope, take the light and the shadows of the ground, and go below whatever stands or drives there. */
export function streetNamesOf({ facts, ground, scene, uniforms, defines, scale, dense, walls, trees, streamed, still, wake }: Host) {
  const streets = streetsOf(facts), { texture, cells, wordOf } = sheetOf(streets.map((s) => s.name)), words = new Map<string, Word>(), road = roadHeight(ground, facts.decks);
  const wordFor = (name: string) => words.get(name) ?? words.set(name, wordOf(name)).get(name)!;
  /** Where names can be on each street, from its middle to both sides, and a ball around all of it. */
  const slots = streets.map((street) => {
    const n = Math.floor(street.long / 2 / PACE), spots = Array.from({ length: 2 * n + 1 }, (_, k) => { const s = street.long / 2 + (k - n) * PACE, [x, z] = spotAt(street, s); return { s, x, y: ground(x, z), z }; });
    return { spots, ball: new THREE.Sphere().setFromPoints(spots as unknown as THREE.Vector3[]) };
  });

  const quad = new THREE.PlaneGeometry(1, 1), shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute("position", quad.attributes.position); shape.setIndex(quad.index);
  const rows = new THREE.InstancedInterleavedBuffer(new Float32Array(MOST * EACH), EACH).setUsage(THREE.DynamicDrawUsage), aShow = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1).setUsage(THREE.DynamicDrawUsage);
  MARKS.reduce((from, [name, n]) => { shape.setAttribute(name, new THREE.InterleavedBufferAttribute(rows, n, from)); return from + n; }, 0);
  shape.setAttribute("aShow", aShow);
  const ink = new THREE.ShaderMaterial({ vertexShader: nameVertex, fragmentShader: nameFragment, defines, uniforms: { ...uniforms, uSheet: { value: texture } }, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(shape, ink);
  mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = ORDER;
  scene.add(mesh);

  let on = false, names: Name[] = [], looked = -EVERY, asked = -LATER, due = Infinity, moved = true;
  let again: ReturnType<typeof setTimeout> | undefined;
  const seenFrom = new THREE.Matrix4(), view = new THREE.Matrix4(), side = new THREE.Vector3(), p = new THREE.Vector4(), picture = new THREE.Frustum();
  const later = new THREE.Matrix4();
  /** What of the page lies over the picture, from -1 to 1. */
  let over: Cover[] = [];

  /** What hides each spot of the streets from each side, which is worked out when someone first looks from there. */
  const steep = new Map<number, [houses: number, all: number]>();
  let known: { walls: Solid[]; trees: Int16Array | null; horizon: ReturnType<typeof horizonOf> } | null = null;
  const inSight = (street: number, k: number, eye: THREE.Vector3, leaves: number) => {
    const [x, z] = spotAt(streets[street], k * CLOSE), y = ground(x, z), dx = eye.x - x, dz = eye.z - z, turn = Math.round((Math.atan2(dz, dx) / Math.PI / 2 + 1) * SIDES) % SIDES, at = (k * streets.length + street) * SIDES + turn;
    let need = steep.get(at);
    if (!need) {
      const angle = (turn / SIDES) * Math.PI * 2, [ax, az] = [Math.cos(angle), Math.sin(angle)];
      // The lower half of the letters is the first that a house hides.
      need = known!.horizon(x + ax * 1.5, y + 0.3, z + az * 1.5, ax, az);
      steep.set(at, need);
    }
    return eye.y - y > need[leaves] * Math.hypot(dx, dz);
  };
  /** How much of a name is in sight, from 0 to 1. */
  const clearOf = (street: number, s: number, half: number, eye: THREE.Vector3, leaves: number) => {
    const from = Math.ceil((s - half) / CLOSE), to = Math.max(from, Math.floor((s + half) / CLOSE));
    let clear = 0;
    for (let k = from; k <= to; k++) clear += Number(inSight(street, k, eye, leaves));
    return clear / (to - from + 1);
  };

  /** Which names fit into the picture, and where. `soon` is the camera in a moment. A new name has to fit then too, so that none flashes by, and whoever zooms fast sees a name grow or shrink as paint does. */
  const choose = (camera: THREE.PerspectiveCamera, soon: THREE.PerspectiveCamera, now: number): Place[] => {
    const eye = camera.position, per = scale.value / dense();
    side.setFromMatrixColumn(camera.matrixWorld, 0); picture.setFromProjectionMatrix(view); later.multiplyMatrices(soon.projectionMatrix, soon.matrixWorldInverse);
    /** How far a spot is from the middle of the picture, now or in a moment. At 1 it is at the edge. */
    const offOf = (x: number, y: number, z: number, when = view) => { p.set(x, y, z, 1).applyMatrix4(when); return p.w > 1 ? Math.max(Math.abs(p.x), Math.abs(p.y)) / p.w : Infinity; };
    const { elements } = camera.projectionMatrix, across = elements[0], up = elements[5];
    /** Whether something of the page lies closer than `room` meters to a spot that is in the picture, now or in a moment. */
    const covered = (x: number, y: number, z: number, room: number, when: THREE.Matrix4) => offOf(x, y, z, when) < EDGE && over.some((c) => Math.max(c.left * p.w - p.x, p.x - c.right * p.w) < room * across && Math.max(c.bottom * p.w - p.y, p.y - c.top * p.w) < room * up);
    /** Whether something of the page touches one of these letters. */
    const below = (letters: Letter[], size: number, when = view) => over.length > 0 && letters.some((l) => covered(l.x, ground(l.x, l.z), l.z, size / 2, when));
    /** Whether a name has to be read from the street's end. One that is there turns around only once it clearly hangs upside down. */
    const turns = (street: number, s: number, size: number, had?: Name) => { const a = spotAt(streets[street], s - size), b = spotAt(streets[street], s + size), right = ((b[0] - a[0]) * side.x + (b[1] - a[1]) * side.z) / (far(a, b) || 1); return had && Math.abs(right) < 0.17 ? had.turned : right < 0; };
    type Choice = { street: number; s: number; away: number; step: number; had?: Name; worth: number };
    const choices: Choice[] = [];
    const weigh = (street: number, s: number, x: number, y: number, z: number, had?: Name) => {
      const away = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
      if (away > RANGE * (had ? 1.05 : 1) || eye.y - y < away * LEVEL[Number(Boolean(had))]) return;
      const off = offOf(x, y, z);
      if (off > EDGE) return;
      // Seen from the side, flat letters are low, so they are a little larger there. A new name fits half the way ahead.
      const then = Math.hypot(x - soon.position.x, y - soon.position.y, z - soon.position.z), { wide, long, name } = streets[street], ideal = (SIZE * (had ? away : Math.sqrt(away * then))) / per / (FLAT + ((1 - FLAT) * (eye.y - y)) / away), step = stepFor(ideal, wide, had?.step, had && Math.min(1.25, 2 * Math.abs(Math.log2(then / away))));
      if (step === null || (!had && (then > RANGE || soon.position.y - y < then * LEVEL[1] || offOf(x, y, z, later) > EDGE))) return;
      // A short street gets smaller letters rather than none, and so does a name that hardly fits into the picture, as long as people can read them.
      const word = wordFor(name), least = Math.max(TINY, ideal * SMALL[Number(Boolean(had))]);
      for (const less of [0, 1, 2]) {
        const size = sizeOf(step - less), half = (word.long * size) / 2;
        if (less && size < least) break;
        if (s - half < 0 || s + half > long) continue;
        choices.push({ street, s, away, step: step - less, had, worth: 1.6 * Math.log2(wide) - 0.6 * Math.log2(away) - 0.7 * off * off - 0.3 * less - 0.4 * Math.abs(s / long - 0.5) + (had ? 1.2 : 0) });
        if (half * across < away / 2) break;
      }
    };
    const chosen: Place[] = [], where = new Map<string, Spot[]>();
    let left = MOST / 2;
    const take = (place: Place) => {
      const { name } = streets[place.street], twins = where.get(name);
      if (twins) twins.push(place.mid); else where.set(name, [place.mid]);
      left -= place.letters.length;
      chosen.push(place);
    };
    for (const n of names) if (n.stays) {
      const size = sizeOf(n.step);
      // A name that has just come stays, whatever would fit better now. Otherwise names flash by on a way between houses.
      if (now - n.since < HOLD && !below(n.letters, size) && turns(n.street, n.s, size, n) === n.turned) take(n);
      else weigh(n.street, n.s, n.mid[0], ground(...n.mid), n.mid[1], n);
    }
    slots.forEach(({ spots, ball }, street) => { if (picture.intersectsSphere(ball)) for (const { s, x, y, z } of spots) weigh(street, s, x, y, z); });
    choices.sort((a, b) => b.worth - a.worth);
    for (const choice of choices) {
      const { street, s, step, away, had } = choice, size = sizeOf(step), there = streets[street], word = wordFor(there.name), half = (word.long * size) / 2;
      if (word.letters.length > left) continue;
      const mid = spotAt(there, s), twins = where.get(there.name);
      const enough = THREE.MathUtils.lerp(CLEAR[0], CLEAR[1], THREE.MathUtils.smoothstep(away, AFAR[0], AFAR[1])) * (had ? STAYS : 1);
      const leaves = Number(away < (PAINT[0] + PAINT[1]) / 2);
      if (twins?.some((t) => far(t, mid) < AGAIN * size) || clearOf(street, s, half, eye, leaves) < enough || (!had && soon !== camera && clearOf(street, s, half, soon.position, leaves) < enough * STAYS)) continue;
      const turned = turns(street, s, size, had), letters = lay(there, word, s, size, turned), keeps = had?.step === step && had.turned === turned;
      if (!letters) continue;
      const ends = [letters[0], letters[letters.length - 1]];
      if (!keeps && ends.some((l) => offOf(l.x, ground(l.x, l.z), l.z) > EDGE)) continue;
      if (below(letters, size) || (!keeps && below(letters, size, later))) continue;
      // Nothing may touch the letters of another name.
      if (chosen.some((c) => { const room = (sizeOf(c.step) + size) * ROOM; return far(c.mid, mid) < c.half + half + 2 * room && c.letters.some((o) => letters.some((l) => Math.hypot(o.x - l.x, o.z - l.z) < room)); })) continue;
      take({ street, s, step, turned, letters, mid, half });
    }
    return chosen;
  };

  /** What the graphics card needs for a name. */
  const marksOf = ({ letters, step }: Place) => {
    const size = sizeOf(step), half = size / 2;
    return Float32Array.from(letters.flatMap(({ char, x, z, dx, dz }) => {
      const { cell, wide } = cells.get(char)!, high = (u: number, v: number) => road(x + u, z + v, dx, dz);
      return [x, high(0, 0), z, dx * size, high(dx * half, dz * half) - high(-dx * half, -dz * half), dz * size, high(dz * half, -dx * half) - high(-dz * half, dx * half), ...cell, wide];
    }));
  };
  /** Puts the letters of all names into the list of the graphics card. */
  const write = () => {
    let many = 0;
    names = names.filter((n) => { if (many + n.letters.length > MOST) return false; n.first = many; rows.array.set(n.marks, many * EACH); many += n.letters.length; return true; });
    shape.instanceCount = many;
    rows.clearUpdateRanges(); rows.addUpdateRange(0, many * EACH); rows.needsUpdate = true;
  };
  const same = (a: Place, b: Place) => a.street === b.street && a.s === b.s && a.step === b.step && a.turned === b.turned;

  return {
    show(next: boolean) { on = next; moved = true; looked = -EVERY; },
    /** What of the page lies over the picture, from -1 to 1. No name stays below it. */
    cover(next: Cover[]) { over = next; moved = true; },
    /** Comes with every picture. `soon` gives the camera in a moment, and null while the map stands. True while something still changes. */
    step(dt: number, camera: THREE.PerspectiveCamera, soon: () => THREE.PerspectiveCamera | null = () => null) {
      if (!on && !names.length) return false;
      const now = performance.now();
      // The rest of the map comes in while names are there already.
      let waits = on && (known?.walls !== walls() || known.trees !== trees());
      if (waits && now - asked >= LATER) { waits = false; known = { walls: walls(), trees: trees(), horizon: horizonOf(walls(), trees(), ground, streamed) }; steep.clear(); asked = now; moved = true; }
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (!view.equals(seenFrom)) { seenFrom.copy(view); moved = true; }
      let others = false, fading = false;
      if ((moved && still) || ((moved || now >= due) && now - looked >= EVERY)) {
        // Once the map stands, one more look finds what didn't fit on the way, and another one what a new name kept away.
        const then = soon(), next = on ? choose(camera, then ?? camera, now) : [], fresh = next.filter((c) => !names.some((n) => same(n, c)));
        moved = then !== null; looked = now;
        others = fresh.length > 0;
        for (const n of names) { const stays = next.some((c) => same(n, c)); if (stays && !n.stays) n.since = now; n.stays = stays; }
        names.push(...fresh.map((c) => ({ ...c, marks: marksOf(c), first: 0, seen: 0, stays: true, since: now })));
        due = Math.min(...names.map((n) => n.since + HOLD).filter((t) => t > now));
        clearTimeout(again);
        if (due < Infinity) again = setTimeout(wake, Math.max(due - now, EVERY) + 20);
      }
      for (const n of names) { const to = Number(n.stays); if (n.seen !== to) { n.seen = still ? to : Math.max(0, Math.min(1, n.seen + Math.sign(to - n.seen) * (dt / FADE))); fading = true; } }
      if (names.some((n) => !n.stays && !n.seen)) { names = names.filter((n) => n.stays || n.seen); others = true; }
      if (others) write();
      if (fading) { for (const { first, letters, seen } of names) aShow.array.fill(seen * seen * (3 - 2 * seen), first, first + letters.length); aShow.needsUpdate = true; }
      mesh.visible = names.length > 0;
      // What hides the streets takes some megabytes, and is worked out again within a moment.
      if (!on && !names.length) { known = null; asked = -LATER; steep.clear(); }
      return fading || moved || waits;
    },
    /** The names in the picture, for tests and pictures. */
    shown: () => names.filter((n) => n.stays).map(({ street, step }) => ({ name: streets[street].name, size: sizeOf(step) })),
    dispose() { clearTimeout(again); mesh.removeFromParent(); for (const t of [quad, shape, ink, texture]) t.dispose(); },
  };
}
