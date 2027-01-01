import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { pacer } from "./later.ts";
import { railFragment, railVertex, trainFragment, trainVertex, wireFragment, wireVertex } from "./rail-shaders.ts";
import { buildThings, soften, type Things } from "./rail-parts.ts";
import type { Boarded } from "./aboard.ts";
import { secondsIn, shownAt, until } from "./bus-times.ts";
import { timeline, type Way } from "./timetable.ts";

/** One car of a train. `long` is its length in meters. `paint` is the color of its sides, of the band over its windows, of its lowest part and of its roof. Its `doors` can have a color of their own, and a line of the color `low` can run along its bottom. The front of a car with a `nose` narrows over that many meters, and can have a color of its own, `front`. */
export type Coach = { long: number; paint: [string, string, string, string]; low?: string; doors?: string; front?: string; nose?: number; look?: "loco" | "wagon"; /** 2 for a car with seats on two floors. */ decks?: 2; /** Whether it carries a bow that reaches the wire. */ bow?: boolean;
  /** The `shapes` that are drawn instead when someone is close, with every window and seat. Their x is where the car drives, 0 is its middle, and their height counts from the top of the rails. */
  near?: string[];
  /** The leaves of its doors, by their shape: how many meters each slides toward the car's front, and how many out to its left, while the train stands at a platform on that side. */
  leaves?: Record<string, [along: number, out: number]> };
/** The railways of a place, in `rails.json`. Lines are [east, north, up] for each point, in decimeters from the place's center and its zero height, each written as the change from the point before. */
/** Time of departure at a stop, or of passage at a distance for a non-stopping train. */
export type ScheduledTrain = { id?: string; route: number; model: string; name: string; at: number; stop?: number; dwell?: number; pass?: number; speed?: number };
export type Rails = Things & {
  /** Seconds after which the timetable repeats. */
  period: number;
  cars: Record<string, Coach>;
  /** The cars of each train from front to back. One written with a minus runs backward. */
  trains: Record<string, { cars: string[]; speed: number }>;
  /** Runs the trains by the clock of this time zone, such as "Europe/Berlin", with the start of each trip in seconds after midnight. Without it, the timetable starts when the city opens. */
  timeZone?: string;
  /** From when to when trains run on such a clock, in seconds after midnight. In the hours between, people see the trains of 12 hours later, as they do with buses. */
  service?: [first: number, last: number];
  /** Tracks: 0 for a main one, 1 for the others, 2 for one on a bridge, 3 for rusty rails that no train uses, 4 for one on a bridge that `things` draws, 5 for one through land that only a photo shows, whose banks are as pale as that photo, then its line. */
  tracks: number[][];
  platforms: number[][];
  /** Flat roofs over platforms. */
  roofs?: number[][];
  /** Wires with a cable above them that sags from post to post. Each is a line of the spots where posts hold it, at the height of the rails. Where a place has some, no others are drawn. */
  wires?: number[][];
  /** What people can walk on besides the ground, such as a platform or a bridge: its outline, then any holes in it. */
  floors?: number[][][];
  /** Posts that hold the wires: [east, north, up] like a line, then which way the track goes, in degrees from the east. */
  masts?: number[];
  /** Ways that trains take. `hidden` lists the stretches in tunnels. */
  routes: (Way & { name: string; line: number[]; hidden: [from: number, to: number][] })[];
  /** A train on a route, and when it sets out. */
  trips: [route: number, train: string, start: number][];
};
type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> };
type Point = { x: number; y: number; z: number };

const GAP = 0.6, HALF = 1.9, SQUARE = 2400;
/** From how many meters away the detailed cars are drawn. */
const CLOSE = 420;
/** How high the wire hangs over the rails, in meters. */
const CONTACT = 5.5;
/** Whoever gets in does so this many seconds before the train leaves, while its doors are open. */
const EARLY = 14;
/** The points of a packed line, as [x, up, z] in the scene. */
export function lineOf(line: number[], from = 0): Point[] {
  const out: Point[] = [];
  let x = 0, y = 0, z = 0;
  for (let i = from; i + 2 < line.length; i += 3) out.push({ x: (x += line[i]) / 10, z: -(y += line[i + 1]) / 10, y: (z += line[i + 2]) / 10 });
  return out;
}

/** Triangles collected for one square of the map. */
class Corners {
  position: number[] = []; normal: number[] = []; about: number[] = [];
  add(p: Point, n: [number, number, number], u: number, v: number, kind: number) { this.position.push(p.x, p.y, p.z); this.normal.push(...n); this.about.push(u, v, kind); }
  quad(a: Point, b: Point, c: Point, d: Point, n: [number, number, number], u: [number, number, number, number], v: [number, number, number, number], kind: number) {
    const q = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) this.add(q[i], n, u[i], v[i], kind);
  }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute("aAbout", new THREE.Float32BufferAttribute(this.about, 3));
    g.computeBoundingSphere();
    return g;
  }
}
/** What a corner belongs to, for the shader. */
const BED = 0, SLOPE = 1, PALE = 1.25, STEEL = 2, STONE = 3, EDGE = 4, LINE = 5, ROOF = 6, RUST = 1;

/** The outline of a car from below one side, over the roof, to below the other: half its width, and meters above the rails. */
const SHELL: [number, number][] = [[1.28, 0.35], [1.38, 0.7], [1.43, 1.3], [1.43, 2.7], [1.36, 3.15], [1.17, 3.53], [0.85, 3.78], [0.4, 3.9]];
/** A car that faces +z, with its middle at 0 and the top of the rails at height 0. */
export function carShape({ long, nose = 0, look, decks, bow }: Coach) {
  const half = long / 2, position: number[] = [];
  const cut = (z: number): [number, number, number][] => {
    // The nose gets lower and narrower toward its tip, slowly at first.
    const left = Math.max(0, Math.min(1, (half - z) / (nose || 1))), t = nose ? 1 - (1 - left) ** 2.2 : 1, deep = nose > 3 ? 0.34 : 0.72, wide = nose > 3 ? 0.42 : 0.86;
    const side = SHELL.map(([w, y]): [number, number, number] => [w * (wide + (1 - wide) * t), look === "wagon" ? Math.min(y, 3.3) : 0.35 + (y - 0.35 + (decks === 2 && y > 2 ? 0.72 : 0)) * (deep + (1 - deep) * t), z]);
    return [...side, ...side.map(([x, y, q]): [number, number, number] => [-x, y, q]).reverse()];
  };
  const at = [-half, ...(nose ? [0, 0.16, 0.32, 0.5, 0.68, 0.84, 0.94, 1].map((t) => half - nose * (1 - t)) : [half])], rings = at.map(cut), n = rings[0].length;
  const tri = (...p: number[][]) => position.push(...p.flat());
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { const m = (k + 1) % n, [a, b, c, d] = [rings[i][k], rings[i][m], rings[i + 1][m], rings[i + 1][k]]; tri(a, b, c); tri(a, c, d); }
  for (const [ring, front] of [[rings[0], false], [rings.at(-1)!, true]] as const) for (let k = 1; k + 1 < n; k++) if (front) tri(ring[0], ring[k], ring[k + 1]); else tri(ring[0], ring[k + 1], ring[k]);
  // Two bogies, so the car doesn't float, and a bow on the roof of a locomotive.
  const box = (w: number, y0: number, y1: number, z: number, d: number) => { const g = new THREE.BoxGeometry(w * 2, y1 - y0, d * 2).translate(0, (y0 + y1) / 2, z).toNonIndexed(); position.push(...g.attributes.position.array); g.dispose(); };
  for (const z of [-1, 1]) box(1.05, 0, 0.5, z * (half - Math.min(4.4, half * 0.42) - nose * 0.25), 1.6);
  if (look === "loco") for (const z of [-1, 1]) { box(0.55, 3.9, 4.15, z * half * 0.5, 0.9); box(0.8, 4.75, 4.82, z * half * 0.5, 0.12); box(0.04, 4.1, 4.8, z * half * 0.5, 0.35); }
  if (bow) { const z = half * 0.1 - 5; box(0.6, 3.88, 4.05, z, 1.3); box(0.05, 4.05, 4.75, z - 0.5, 0.06); box(0.05, 4.72, 4.8, z, 0.5); box(0.05, 4.75, 5.38, z + 0.45, 0.06); box(0.8, 5.38, 5.44, z + 0.45, 0.14); for (const e of [-2.4, 2.4, 4.6]) box(0.5, 3.88, 4.12, z + e, 0.7); }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.computeVertexNormals();
  soften(position, g.attributes.normal.array, [[0, position.length / 3]]);
  return g;
}

/** Builds the tracks, platforms and trains of a place. `rest` lets the page answer between the steps. */
export async function buildRails(data: Rails, ground: Ground, skin: Skin, rest: () => Promise<void>) {
  const group = new THREE.Group(), squares = new Map<string, { bed: Corners; over: Corners }>(), disposable: { dispose(): void }[] = [];
  group.matrixAutoUpdate = false;
  const squareAt = (p: Point) => { const key = `${Math.floor(p.x / SQUARE)},${Math.floor(p.z / SQUARE)}`; let s = squares.get(key); if (!s) squares.set(key, (s = { bed: new Corners(), over: new Corners() })); return s; };
  const box = (c: Corners, p: Point, dx: number, dz: number, along: number, over: number, low: number, high: number, kind: number) => {
    const at = (i: number, j: number, y: number): Point => ({ x: p.x + dx * i * along - dz * j * over, y, z: p.z + dz * i * along + dx * j * over }), round = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    round.forEach(([i, j], k) => { const [m, n] = round[(k + 1) % 4], out: [number, number, number] = [(dx * (i + m) - dz * (j + n)) / 2, 0, (dz * (i + m) + dx * (j + n)) / 2]; c.quad(at(i, j, low), at(m, n, low), at(m, n, high), at(i, j, high), out, [0, 0, 0, 0], [0, 0, 0, 0], kind); });
    c.quad(at(-1, -1, high), at(1, -1, high), at(1, 1, high), at(-1, 1, high), [0, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0], kind);
  };
  const wires: number[] = [];
  let count = 0;
  for (const track of data.tracks) {
    if (++count % 60 === 0) await rest();
    const line = lineOf(track, 1), bridge = track[0] === 2 || track[0] === 4, bare = track[0] === 3, plates = track[0] === 2;
    let gone = 0, post = 9;
    const sides = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; });
    const beside = (i: number, off: number, down: number): Point => ({ x: line[i].x + sides[i][0] * off, y: line[i].y - down, z: line[i].z + sides[i][1] * off });
    /** Where the slope beside the track meets the ground. */
    const foot = (i: number, way: number): Point => { let drop = Math.max(0.3, line[i].y - ground(line[i].x, line[i].z)); for (let k = 0; k < 2; k++) { const p = beside(i, way * (HALF + drop * 1.5), 0); drop = Math.max(0.3, Math.min(14, line[i].y - ground(p.x, p.z) + 0.3)); } return beside(i, way * (HALF + drop * 1.5), drop); };
    const feet = bridge || bare ? [] : line.map((_, i) => [foot(i, -1), foot(i, 1)]);
    for (let i = 0; i + 1 < line.length; i++) {
      const long = Math.hypot(line[i + 1].x - line[i].x, line[i + 1].z - line[i].z), { bed, over } = squareAt(line[i]), v: [number, number, number, number] = [gone, gone, gone + long, gone + long];
      if (!bare) bed.quad(beside(i, -HALF, 0.2), beside(i, HALF, 0.2), beside(i + 1, HALF, 0.2), beside(i + 1, -HALF, 0.2), [0, 1, 0], [-HALF, HALF, HALF, -HALF], v, BED);
      over.quad(beside(i, -1.35, 0), beside(i, 1.35, 0), beside(i + 1, 1.35, 0), beside(i + 1, -1.35, 0), [0, 1, 0], [-1.35, 1.35, 1.35, -1.35], v, bare ? RUST : BED);
      if (!bare && track[0] !== 4) for (const way of [-1, 1]) {
        const out: [number, number, number] = [sides[i][0] * way, 0, sides[i][1] * way];
        if (bridge) {
          const a = beside(i, way * 2.3, -0.1), b = beside(i + 1, way * 2.3, -0.1), c = beside(i + 1, way * 2.3, 1.5), d = beside(i, way * 2.3, 1.5);
          bed.quad(a, b, c, d, out, [0, 0, 1, 1], v, STEEL);
          bed.quad(beside(i, way * HALF, -0.1), beside(i + 1, way * HALF, -0.1), b, a, [0, 1, 0], [0, 0, 0, 0], v, STEEL);
        } else {
          const h = [line[i].y - feet[i][way < 0 ? 0 : 1].y, line[i + 1].y - feet[i + 1][way < 0 ? 0 : 1].y];
          bed.quad(beside(i, way * HALF, 0.2), beside(i + 1, way * HALF, 0.2), feet[i + 1][way < 0 ? 0 : 1], feet[i][way < 0 ? 0 : 1], [out[0] * 0.55, 0.83, out[2] * 0.55], [0, 0, h[1], h[0]], v, track[0] === 5 ? PALE : SLOPE);
        }
      }
      if (plates) {
        bed.quad(beside(i, -2.3, 1.5), beside(i, 2.3, 1.5), beside(i + 1, 2.3, 1.5), beside(i + 1, -2.3, 1.5), [0, -1, 0], [0, 0, 0, 0], v, STEEL);
        for (; post < gone + long; post += 18) { const t = (post - gone) / long, p = { x: line[i].x + (line[i + 1].x - line[i].x) * t, y: line[i].y + (line[i + 1].y - line[i].y) * t, z: line[i].z + (line[i + 1].z - line[i].z) * t }, low = ground(p.x, p.z); if (p.y - low > 6.5 || (p.y - low > 3 && line.length > 2)) box(bed, p, sides[i][1], -sides[i][0], 0.8, 2, low - 1, p.y - 1.5, STONE); }
      }
      if (track[0] !== 1 && !bare && !data.wires) wires.push(line[i].x, line[i].y + 5.7, line[i].z, line[i + 1].x, line[i + 1].y + 5.7, line[i + 1].z);
      gone += long;
    }
  }
  await rest();
  for (const flat of data.platforms) {
    const ring = lineOf(flat), { bed } = squareAt(ring[0]), shape = ring.map((p) => new THREE.Vector2(p.x, p.z)), turned = THREE.ShapeUtils.area(shape) < 0;
    for (const t of THREE.ShapeUtils.triangulateShape(shape, [])) for (const i of t) bed.add(ring[i], [0, 1, 0], 0, 0, EDGE);
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = turned ? -1 : 1; bed.quad(a, b, { ...b, y: b.y - 1.4 }, { ...a, y: a.y - 1.4 }, [((b.z - a.z) / l) * k, 0, (-(b.x - a.x) / l) * k], [0, 0, 1, 1], [0, 0, 0, 0], STONE); });
  }
  // A yellow line a step from every long edge keeps people away from the trains.
  for (const flat of data.platforms) {
    const ring = lineOf(flat), { over } = squareAt(ring[0]), k = THREE.ShapeUtils.area(ring.map((p) => new THREE.Vector2(p.x, p.z))) < 0 ? 1 : -1;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], l = Math.hypot(b.x - a.x, b.z - a.z), nx = ((b.z - a.z) / l) * k, nz = (-(b.x - a.x) / l) * k;
      if (l < 9) return;
      const off = (p: Point, d: number): Point => ({ x: p.x + nx * d, y: p.y + 0.02, z: p.z + nz * d });
      over.quad(off(a, 0.95), off(b, 0.95), off(b, 1.2), off(a, 1.2), [0, 1, 0], [0, 0, 1, 1], [0, 0, 0, 0], LINE);
    });
  }
  for (const flat of data.roofs ?? []) {
    const ring = lineOf(flat), { bed } = squareAt(ring[0]), shape = ring.map((p) => new THREE.Vector2(p.x, p.z)), out = THREE.ShapeUtils.area(shape) < 0 ? -1 : 1, thick = 0.4;
    for (const t of THREE.ShapeUtils.triangulateShape(shape, [])) { for (const i of t) bed.add(ring[i], [0, 1, 0], 0, 0, ROOF); for (const i of t) bed.add({ ...ring[i], y: ring[i].y - thick }, [0, -1, 0], 0, 0, ROOF); }
    let far = 0, a = ring[0], b = ring[0];
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q.x - p.x, q.z - p.z) || 1; if (l > far) { far = l; a = p; b = q; } bed.quad(p, q, { ...q, y: q.y - thick }, { ...p, y: p.y - thick }, [((q.z - p.z) / l) * out, 0, (-(q.x - p.x) / l) * out], [0, 0, 1, 1], [0, 0, 0, 0], ROOF); });
    // Columns stand halfway across, along the longest side.
    const dx = (b.x - a.x) / far, dz = (b.z - a.z) / far, across = ring.map((p) => (p.x - a.x) * -dz + (p.z - a.z) * dx), middle = (Math.min(...across) + Math.max(...across)) / 2, posts = Math.max(1, Math.round(far / 12));
    for (let i = 0; i < posts; i++) { const s = ((i + 0.5) * far) / posts; box(bed, { x: a.x + dx * s - dz * middle, y: 0, z: a.z + dz * s + dx * middle }, dx, dz, 0.16, 0.16, a.y - 4, a.y - thick, STEEL); }
  }
  await rest();
  const uniforms = { ...skin.uniforms }, bedPaint = new THREE.ShaderMaterial({ defines: skin.defines, vertexShader: railVertex, fragmentShader: railFragment, uniforms, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  // Rails and sleepers are painted over the stones. Where tracks cross, neither hides the other.
  const overPaint = new THREE.ShaderMaterial({ defines: { ...skin.defines, OVER: 1 }, vertexShader: railVertex, fragmentShader: railFragment, uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  disposable.push(bedPaint, overPaint);
  for (const { bed, over } of squares.values()) {
    for (const [c, paint, order] of [[bed, bedPaint, 7], [over, overPaint, 8]] as const) { const g = c.done(), mesh = new THREE.Mesh(g, paint); mesh.renderOrder = order; disposable.push(g); group.add(mesh); }
    // The numbers are on the graphics card now, so the lists can go.
    for (const c of [bed, over]) c.position = c.normal = c.about = [];
    await rest();
  }
  squares.clear();

  // A wire hangs level over the rails, from a cable that sags between the posts.
  for (const flat of data.wires ?? []) {
    const line = lineOf(flat);
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1], long = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.round(long / 9)), at = (t: number, up: number) => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + up, a.z + (b.z - a.z) * t], cable = (t: number) => CONTACT + 1.7 - 4 * t * (1 - t) * 1.1;
      wires.push(...at(0, CONTACT), ...at(1, CONTACT));
      for (let k = 0; k < n; k++) { wires.push(...at(k / n, cable(k / n)), ...at((k + 1) / n, cable((k + 1) / n))); if (k) wires.push(...at(k / n, cable(k / n)), ...at(k / n, CONTACT)); }
    }
  }
  // Posts and wires, for people who come close.
  const wire = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wires, 3)), new THREE.ShaderMaterial({ vertexShader: wireVertex, fragmentShader: wireFragment, uniforms, transparent: true, depthWrite: false }));
  wires.length = 0;
  wire.frustumCulled = false; wire.renderOrder = 12;
  disposable.push(wire.geometry, wire.material);
  group.add(wire);
  const mastShape = new Corners(), origin = { x: 0, y: 0, z: 0 };
  // Along +x. The post stands to the right of the track, and its arm reaches back over it.
  box(mastShape, { ...origin, z: 3 }, 1, 0, 0.13, 0.13, -1.5, 7.4, STEEL);
  for (const [y, z, w] of [[6.9, 1.4, 1.6], [6.0, 1.7, 1.3]]) box(mastShape, { ...origin, z }, 1, 0, 0.05, w, y, y + 0.1, STEEL);
  const list = data.masts ?? [], posts = new THREE.InstancedMesh(mastShape.done(), new THREE.ShaderMaterial({ defines: { ...skin.defines, MANY: 1 }, vertexShader: railVertex, fragmentShader: railFragment, uniforms, side: THREE.DoubleSide }), list.length / 4);
  const seat = new THREE.Object3D();
  for (let i = 0, x = 0, y = 0, z = 0; i < list.length; i += 4) { seat.position.set((x += list[i]) / 10, (z += list[i + 2]) / 10, -(y += list[i + 1]) / 10); seat.rotation.set(0, (list[i + 3] * Math.PI) / 180, 0); seat.updateMatrix(); posts.setMatrixAt(i / 4, seat.matrix); }
  posts.frustumCulled = false; posts.renderOrder = 11;
  disposable.push(posts.geometry, posts.material as THREE.Material, posts);
  if (list.length) group.add(posts);
  await rest();

  const beside = data.things ? await buildThings(data, skin, rest) : null, pause = pacer(rest);
  if (beside) { group.add(beside.group); disposable.push(beside); await rest(); }
  const floors = (data.floors ?? []).map((rings) => rings.map((r) => lineOf(r))), holds = (ring: Point[], x: number, z: number) => { let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) is = !is; } return is; };
  // The beds of the tracks, by the squares of 20 m that they touch, so people walk on the stones and not through them.
  const CELL = 20, beds = new Map<string, [Point, Point][]>();
  for (const track of data.tracks) if (track[0] !== 3) { await pause(); const line = lineOf(track, 1); for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], dx = b.x - a.x, dz = b.z - a.z, reach = Math.hypot(dx, dz) * (HALF + CELL * 0.71); for (let c = Math.floor((Math.min(a.x, b.x) - HALF) / CELL); c <= Math.floor((Math.max(a.x, b.x) + HALF) / CELL); c++) for (let r = Math.floor((Math.min(a.z, b.z) - HALF) / CELL); r <= Math.floor((Math.max(a.z, b.z) + HALF) / CELL); r++) { if (Math.abs(dx * ((r + 0.5) * CELL - a.z) - dz * ((c + 0.5) * CELL - a.x)) > reach) continue; const key = `${c},${r}`, list = beds.get(key); if (list) list.push([a, b]); else beds.set(key, [[a, b]]); } } }
  const spans = floors.map(([ring]) => [Math.min(...ring.map((p) => p.x)), Math.min(...ring.map((p) => p.z)), Math.max(...ring.map((p) => p.x)), Math.max(...ring.map((p) => p.z))]);

  // Trains. All cars of one kind are drawn together.
  const ways = data.routes.map((r) => { const line = lineOf(r.line), at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z)); return { ...r, line, at, scale: at[at.length - 1] / r.long }; });
  type Running = { trip?: ScheduledTrain; model: string; label?: string; way: (typeof ways)[number]; cars: { kind: string; behind: number; long: number; back: boolean }[]; time: ReturnType<typeof timeline>; start: number; round: number };
  const running: Running[] = [], many: Record<string, number> = {};
  for (const [route, name, start] of data.trips) {
    let behind = 0;
    const cars = data.trains[name].cars.map((c) => { const back = c.startsWith("-"), kind = back ? c.slice(1) : c, long = data.cars[kind].long, middle = behind + long / 2; behind += long + GAP; return { kind, behind: middle, long, back }; });
    const time = timeline(data.routes[route], behind, data.trains[name].speed), rounds = Math.ceil(time.total / data.period);
    for (let k = 0; k < rounds; k++) { running.push({ model: name, way: ways[route], cars, time, start: start + k * data.period, round: rounds * data.period }); for (const c of cars) many[c.kind] = (many[c.kind] ?? 0) + 1; }
  }
  const meshes: Record<string, THREE.InstancedMesh> = {}, LOOKS = { coach: 0, loco: 1, wagon: 2 };
  for (const [kind, n] of Object.entries(many)) {
    await pause();
    const car = data.cars[kind], shape = carShape(car);
    const paint = new THREE.ShaderMaterial({ defines: skin.defines, vertexShader: trainVertex, fragmentShader: trainFragment, uniforms: { ...skin.uniforms, uPaints: { value: [...car.paint, car.low ?? car.paint[2], car.front ?? car.paint[0], car.doors ?? car.paint[1]].map((c) => new THREE.Color(c)) }, uCar: { value: new THREE.Vector4(car.long / 2, car.nose ?? 0, LOOKS[car.look ?? "coach"], (car.decks === 2 ? 4 : 0) + (car.low ? 1 : 0) + (car.front ? 2 : 0)) } }, side: THREE.DoubleSide });
    const mesh = new THREE.InstancedMesh(shape, paint, n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.renderOrder = 11;
    meshes[kind] = mesh; group.add(mesh); disposable.push(shape, paint, mesh);
  }
  // The same shape can belong to several kinds of cars, such as one with another sign.
  const close: Record<string, ReturnType<NonNullable<typeof beside>["movers"]>> = {}, uses: Record<string, number> = {};
  if (beside) {
    for (const [kind, n] of Object.entries(many)) for (const name of [...(data.cars[kind].near ?? []), ...Object.keys(data.cars[kind].leaves ?? {})]) uses[name] = (uses[name] ?? 0) + n;
    for (const [name, n] of Object.entries(uses)) { close[name] = beside.movers(name, n); await rest(); }
  }
  /** Where the camera was when the trains were last placed. */
  let from: THREE.Vector3 | null = null;
  /** A spot along a way. The trains before and after its ends are out of sight. */
  const spot = (way: Running["way"], s: number, out: THREE.Vector3) => {
    const { at, line } = way, q = s * way.scale;
    let lo = 0, hi = at.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= q) lo = m; else hi = m; }
    const t = (q - at[lo]) / (at[hi] - at[lo] || 1), a = line[lo], b = line[hi];
    return out.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
  };
  const fore = new THREE.Vector3(), aft = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), matrix = new THREE.Matrix4(), slid = new THREE.Matrix4();
  const templates = running.slice();
  let rolling = false;
  const real = () => { const t = secondsIn(data.timeZone!); return !rolling && data.service ? shownAt(t, data.service) : t; };
  let clock = data.timeZone ? real() : 0, looked = clock, set = false;
  /** Where the trains are, by their names, with their middle cars' spots. */
  const seen: { name: string; x: number; y: number; z: number; heading: number }[] = [];
  const place = () => {
    const next: Record<string, number> = {};
    seen.length = 0;
    for (const m of Object.values(close)) m.clear();
    // Only the cars that are out right now are handed to the graphics card. Most of a day's trains aren't.
    for (const r of running) {
      const t = until(clock, r.start, r.round), away = t > r.time.total, front = away ? 0 : r.time.at(t), doors = away ? 0 : r.time.doors(t);
      r.cars.forEach((car, i) => {
        const s = front - car.behind, reach = car.long * 0.34;
        if (away || s - car.long / 2 < -0.7 || s + car.long / 2 > r.way.long + 0.7 || r.way.hidden.some(([a, b]) => s - car.long / 2 > a + 4 && s + car.long / 2 < b - 4)) return;
        spot(r.way, s + reach, fore); spot(r.way, s - reach, aft);
        z.subVectors(fore, aft).normalize();
        if (car.back) z.negate();
        x.crossVectors(up, z).normalize(); y.crossVectors(z, x);
        fore.add(aft).multiplyScalar(0.5);
        fore.y += 0.12;
        matrix.makeBasis(x, y, z).setPosition(fore);
        const { near, leaves = {} } = data.cars[car.kind];
        if (near && beside && from && from.distanceTo(fore) < CLOSE) {
          for (const name of near) close[name].add(matrix);
          // A leaf first comes out of the wall, and then slides along it.
          for (const [name, [along, out]] of Object.entries(leaves)) { const open = Math.max(0, Math.sign(out) * doors * (car.back ? -1 : 1)); close[name].add(open ? slid.makeTranslation(out * Math.min(1, open * 5), 0, along * open).premultiply(matrix) : matrix); }
        } else {
          const n = next[car.kind] ?? 0;
          next[car.kind] = n + 1;
          meshes[car.kind].setMatrixAt(n, matrix);
        }
        if (i === r.cars.length >> 1) seen.push({ name: r.label ?? r.way.name, x: fore.x, y: fore.y, z: fore.z, heading: Math.atan2(z.x, -z.z) });
      });
    }
    for (const [kind, mesh] of Object.entries(meshes)) { mesh.count = next[kind] ?? 0; mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = true; }
    for (const m of Object.values(close)) m.done();
  };
  /** The stop of a way that is closest to a spot, and how far away that is. */
  const stopNear = (way: Running["way"], x: number, z: number) => way.stops.map(([at], stop) => { const p = spot(way, at, fore); return { stop, far: Math.hypot(p.x - x, p.z - z) }; }).reduce((a, b) => (b.far < a.far ? b : a), { stop: -1, far: Infinity });
  let latest: ScheduledTrain[] = [];
  let previewTrain: { trip: ScheduledTrain; start: number } | undefined;
  const applySchedule = (trips: ScheduledTrain[]) => {
    rolling = true;
    running.length = 0;
    let available = { ...many };
    if (previewTrain) {
      const selected = previewTrain.trip;
      trips = [selected, ...trips.filter(t => t !== selected && (!selected.id || t.id !== selected.id))];
    }
    for (const trip of trips) {
      const { route, model, name, at, stop, dwell, pass, speed } = trip;
      const base = templates.find(r => r.way === ways[route] && r.model === model);
      if (!base || !Number.isFinite(at)) continue;
      let time = base.time, offset = time.leaves[stop ?? 0];
      const length = base.cars.reduce((sum, car) => sum + car.long + GAP, 0);
      if (stop !== undefined && dwell && dwell > 0) {
        const stops = base.way.stops.slice();
        stops[stop] = [...stops[stop]];
        stops[stop][1] = dwell;
        time = timeline({ ...base.way, stops }, length, data.trains[model].speed);
        offset = time.leaves[stop];
      } else if (pass !== undefined && speed && speed > 0) {
        time = timeline({ long: base.way.long, stops: [] }, length, speed);
        offset = (pass + length / 2) / speed;
      }
      if (!Number.isFinite(offset)) continue;
      // A train that doesn't fit any more leaves its cars to the next one.
      const left = { ...available };
      for (const car of base.cars) left[car.kind]--;
      if (base.cars.some(car => left[car.kind] < 0)) continue;
      available = left;
      running.push({ ...base, trip, label: name, start: previewTrain?.trip === trip ? previewTrain.start : Math.round(at - offset), time });
    }
    if (!set) { clock = real(); place(); }
  };
  place();
  return {
    group,
    trains: seen,
    schedule(trips: ScheduledTrain[]) {
      latest = trips;
      applySchedule(trips);
    },
    /** Moves every train on. For people who prefer less motion `dt` is 0, and the trains only stand somewhere else when a while has gone by. */
    update(dt: number) {
      if (!dt && (!data.timeZone || set)) return;
      clock += dt;
      // A page that was out of sight, or that draws slowly, falls behind the real clock. Once the city goes on after someone held it still, the trains catch up at once.
      if (data.timeZone && !set && (!dt || Math.abs(clock - looked) > 5)) { const now = real(), late = Math.abs(now - clock) > (dt ? 4 : 30); if (late) clock = now; looked = dt ? clock : -Infinity; if (!dt && !late) return; }
      place();
    },
    /** Seconds since the timetable began. Films set it, so each take shows the same trains. */
    clock: (to?: number) => { if (to !== undefined) { clock = to; set = true; place(); } return clock; },
    /** The next train of each route from the stop closest to a spot, if one is at most `reach` meters away: its trip, where it goes, and when it leaves there, by the clock of the timetable. */
    leaving(x: number, z: number, reach: number) {
      const now = data.timeZone ? secondsIn(data.timeZone) : clock, soonest = (a: { at: number }, b: { at: number }) => until(a.at, now, data.period) - until(b.at, now, data.period);
      return ways.flatMap((way, route) => {
        const { stop, far } = stopNear(way, x, z);
        if (far > reach) return [];
        if (rolling) return running.filter(r => r.way === way && r.time.leaves.length && until(r.start + r.time.leaves[stop], now) < 3 * 3600)
          .map(r => ({ trip: `${route}:${r.start}`, name: r.label!, at: r.start + r.time.leaves[stop] })).sort(soonest).slice(0, 1);
        return data.trips.flatMap(([r, name, start]) => { const its = r === route && running.find((q) => q.way === way && q.start === start); return its ? [{ trip: `${route}:${start}`, name, at: start + its.time.leaves[stop] }] : []; }).sort(soonest).slice(0, 1);
      }).sort(soonest);
    },
    /** Lets someone get into the train of a trip at its stop closest to a spot. For that, all trains go to that moment of the timetable, and `leave` brings them back to the real one. */
    board(trip: string | ScheduledTrain, x: number, z: number): Boarded | null {
      let preview: boolean | undefined;
      // The board can include a passage beyond the normal rendering window.
      if (typeof trip !== "string") applySchedule([trip, ...latest.filter(t => t !== trip && (!trip.id || t.id !== trip.id))]);
      const r = running.find(q => typeof trip === "string" ? `${ways.indexOf(q.way)}:${q.start}` === trip : q.trip === trip);
      if (!r) {
        if (typeof trip !== "string") applySchedule(latest);
        return null;
      }
      const start = r.start, own = r.trip;
      if (typeof trip === "string") {
        const { stop } = stopNear(r.way, x, z);
        if (!Number.isFinite(r.time.leaves[stop])) return null;
        clock = start + r.time.leaves[stop] - EARLY;
        set = true;
        // A new forecast must not move the train away from whoever sits in it.
        if (own) previewTrain = { trip: own, start };
      } else {
        const elapsed = until(clock, start, r.round);
        const front = elapsed < r.time.total ? r.time.at(elapsed) : 0;
        preview = front < r.cars[0].long || front > r.way.long;
        if (preview) {
          const arrival = trip.at - (trip.dwell ?? 0) - start;
          // Short approaches may enter the map less than 30 seconds before arrival.
          r.start = clock - Math.max(arrival / 2, arrival - 30);
          previewTrain = { trip, start: r.start };
        }
      }
      place();
      const [{ long }] = r.cars, { long: end } = r.way, a = new THREE.Vector3(), b = new THREE.Vector3();
      return {
        preview,
        seat(ahead = 0) {
          const current = own ? running.find(q => q.trip === own || (own.id && q.trip?.id === own.id)) : r;
          if (!current || current.way !== r.way) return null;
          const front = current.time.at(until(clock + ahead, current.start, current.round));
          if (front < long || front > end) return null;
          spot(r.way, front - long * 0.16, a); spot(r.way, front - long * 0.84, b);
          return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, heading: Math.atan2(a.x - b.x, b.z - a.z), slope: Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z)), front: long / 2, eyes: 2.75 };
        },
        leave() {
          if (data.timeZone) { clock = real(); set = false; }
          if (own) { previewTrain = undefined; applySchedule(latest); }
          else place();
        },
      };
    },
    /** Leaves out what is too small to see from far away. */
    follow(distance: number, eye?: THREE.Vector3) { posts.visible = wire.visible = distance < 1600; if (eye) { beside?.follow(eye); if (!from || from.distanceTo(eye) > 10) { (from ??= new THREE.Vector3()).copy(eye); place(); } } },
    /** What casts a shadow besides the buildings. */
    casts: beside?.casts ?? [],
    /** The highest platform, bridge or bed of a track at a spot that someone at the height `y` can stand on. */
    floor(x: number, y: number, z: number) {
      let up = -Infinity;
      spans.forEach(([x0, z0, x1, z1], i) => {
        if (x < x0 || x > x1 || z < z0 || z > z1 || !holds(floors[i][0], x, z) || floors[i].slice(1).some((hole) => holds(hole, x, z))) return;
        // The corner that is closest says how high the floor is, blended with the others.
        let sum = 0, all = 0;
        for (const p of floors[i][0]) { const w = 1 / (0.01 + (p.x - x) ** 2 + (p.z - z) ** 2); sum += p.y * w; all += w; }
        if (sum / all <= y + 0.8 && sum / all > up) up = sum / all;
      });
      for (const [a, b] of beds.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []) {
        const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))), high = a.y + (b.y - a.y) * t - 0.15;
        if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < HALF && high <= y + 0.8 && high > up) up = high;
      }
      return up;
    },
    dispose() { group.removeFromParent(); for (const d of disposable) d.dispose(); },
  };
}
