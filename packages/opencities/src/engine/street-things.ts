import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { SHAPES, type ShapeName } from "./street-thing-shapes.ts";
import { thingFragment, thingShadowFragment, thingShadowVertex, thingVertex } from "./street-thing-shaders.ts";
import { FENCES, halfOf } from "./fences.ts";
import type { Bush, Hedge } from "./hedge-shapes.ts";
import { lampBy, LAMPS } from "./lamp-kinds.ts";
import { flightOf, type Tread } from "./steps.ts";
import { faceOf, sheetOf, SIGNS } from "./street-signs.ts";

/** A spot in tenths of a meter east and north of the middle of the map, and the compass direction that the thing looks. */
type At = [east: number, north: number, turn: number];
type LongRow = [kind: number, tall: number, wide: number, ...line: number[]];
/** The file `street-things.json`. `usual` holds lamps that nobody mapped, at usual distances along lit streets. */
export type StreetThingsFile = {
  source: string; license: string; read: string; skip: Record<string, string>;
  lamps: [...At, tall: number, kind?: number, /** 1 for one that a 3D model draws, so that only its light is needed. */ drawn?: number][]; usual: [...At, tall: number, kind?: number][]; benches: [...At, back: number][]; tables: At[]; bins: [number, number][]; letters: At[]; bollards: [number, number, striped: number][];
  guides: [number, number, bikes: number, ...ways: number[]][]; boards: [...At, name: string][]; signs: [...At, ...plates: string[]][]; signals: [number, number][];
  /** Fences and walls: the place of their kind in `FENCES`, how tall they are in tenths of a meter, and their line. */
  fences?: [kind: number, tall: number, ...line: number[]][];
  /** Where a 3D model that people can walk into draws a railing, a wall or a trunk, which stops nobody by itself: how tall it is in tenths of a meter, and its line. */
  barriers?: [tall: number, ...line: number[]][];
  /** Hedges, shrubs that nobody clips, and round bushes: the place of their kind in `HEDGES`, and their size in tenths of a meter. `foot` is how far the leaves of a bush start above the ground. */
  hedges?: LongRow[]; shrubs?: LongRow[]; bushes?: [east: number, north: number, kind: number, tall: number, wide: number, foot: number][];
  /** Flights of steps: how wide each is in tenths of a meter, and the line over its middle. */
  steps?: [wide: number, ...line: number[]][];
};
type Host = { file: StreetThingsFile; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; small: boolean; dense: () => number; wake: () => void };
export type StreetThings = ReturnType<typeof streetThingsOf>;
/** One copy of a shape: where it stands, which way it looks, and four numbers of its own. Steps and short stems also have a size. */
type Copy = { shape: ShapeName; x: number; z: number; up: number; turn: number; own: [number, number, number, number]; far: number; size?: [wide: number, tall: number, deep?: number] };
/** Something that people bump into: a round post, or a low wall from its spot to another one. */
export type Obstacle = { x: number; z: number; r: number; tall: number; to?: { x: number; z: number } };
/** One straight stretch of a fence, between two corners of its line. Its panels are only worked out while someone is near, because a place can have a hundred kilometers of them. */
type Stretch = { shape: ShapeName; post: ShapeName | null; ax: number; az: number; dx: number; dz: number; long: number; panels: number; tall: number; /** Whether it begins with a post of its own, which the stretch before it hasn't set. */ first: boolean; /** How high the ground is at both ends and in the middle of each panel, and then how much it climbs on both sides of each, as far as anyone has been near. */ lows?: Float32Array };

/** How far away things are drawn, how far someone moves before they are chosen again, and how far away the map must be to leave them all out. */
const LIT = 520, REST = 260, AGAIN = 36, HIGH = 900;
/** So many meters beside a wall its shadow asks how the ground goes on. */
const ASIDE = 2.5;
/** How many panels or posts of one kind stand at once, and how long one piece of a wall is that stops people. */
const MOST = 2400, BLOCK = 8;
/** Meters along one side of the squares that say which steps are where. */
const CELL = 8;
/** How far a step reaches down from its top in meters, so that no gap shows under it on a slope. */
const STEP = 0.7;
const POSTS: ShapeName[] = [...Object.values(LAMPS).map((l) => l.shape), ...Object.values(FENCES).flatMap(({ post }): ShapeName[] => (post === null ? [] : [post ?? "post"])), "stem"];

/** A low wall along a line, in pieces that are short enough to look for. */
export function* wallAlong(line: [x: number, z: number][], r: number, tall: number): Generator<Obstacle> {
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / BLOCK));
    for (let k = 0; k < n; k++) yield { x: ax + (dx * k) / n, z: az + (dz * k) / n, r, tall, to: { x: ax + (dx * (k + 1)) / n, z: az + (dz * (k + 1)) / n } };
  }
}
/** What people bump into in shrubs that nobody clips, which follow a bank to both sides and end low and narrow: low walls side by side, and small rounds at both ends. Each stands on the ground at its own spot. */
export function inShrubs({ line, wide, tall }: Hedge) {
  const ways = line.slice(1).map(([x, z], i) => { const [ax, az] = line[i]; return { ax, az, dx: x - ax, dz: z - az, l: Math.hypot(x - ax, z - az) }; }).filter((w) => w.l > 0), all = ways.reduce((s, w) => s + w.l, 0), half = wide / 2, list: Obstacle[] = [];
  let before = 0;
  for (const { ax, az, dx, dz, l } of ways) {
    const spot = (at: number, aside: number): [x: number, z: number] => [ax + (dx * at - dz * aside) / l, az + (dz * at + dx * aside) / l];
    /** How far to the sides of the line there is something, `out` meters to each side of it and round by `r`, and how tall it is there. */
    const across = function* (out: number, r: number) { const many = Math.ceil((out - r) / 0.8); for (let o = -many; o <= many; o++) { const aside = many ? (o / many) * (out - r) : 0; yield [aside, tall * (1 - (Math.abs(aside) / half) ** 2.5) ** 0.4 * (0.05 + 0.95 * (out / half))]; } };
    const from = Math.min(l, Math.max(0, half - before)), to = Math.max(from, Math.min(l, all - half - before));
    if (to > from) { const r = Math.min(0.5, half); for (const [aside, high] of across(half, r)) list.push(...wallAlong([spot(from, aside), spot(to, aside)], r, high)); }
    for (const [a, b] of [[0, from], [to, l]]) for (let k = 0, n = Math.ceil((b - a) / 0.8); k < n; k++) {
      const at = a + ((k + 0.5) / n) * (b - a), rest = Math.min(before + at, all - before - at), end = Math.min(1, rest / half), out = half * Math.sqrt(end * (2 - end)), r = Math.min(0.5, out, rest);
      for (const [aside, high] of across(out, r)) { const [x, z] = spot(at, aside); list.push({ x, z, r, tall: high }); }
    }
    before += l;
  }
  return list;
}

/** The lamps, benches and signs beside the streets. Only those near the eye are drawn. */
export function streetThingsOf({ file, ground, scene, uniforms, defines: known, small, dense, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; };
  scene.add(group);
  group.visible = false;
  // From a compass direction to a turn around the upright axis, for shapes that look toward +z.
  const at = (east: number, north: number) => [east / 10, -north / 10] as const, facing = (turn: number) => Math.PI - (turn * Math.PI) / 180;
  const spotsOf = (line: number[]) => Array.from({ length: line.length / 2 }, (_, i): [x: number, z: number] => [...at(line[i * 2], line[i * 2 + 1])]);
  const copies: Copy[] = [], solid: Obstacle[] = [], cells = new Map<string, number>(), cellOf = (entry: string) => { if (!cells.has(entry)) cells.set(entry, cells.size); return cells.get(entry)!; };
  const add = (shape: ShapeName, x: number, z: number, turn: number, own: Copy["own"] = [1, 0, 0, 0], up = 0, far = REST) => copies.push({ shape, x, z, up, turn, own, far });

  const lights: [x: number, up: number, z: number, wide: number][] = [];
  for (const [e, n, turn, tall, kind = lampBy(tall), drawn] of [...file.lamps, ...file.usual]) {
    const [x, z] = at(e, n), t = facing(turn), { shape, head, out, wide } = Object.values(LAMPS)[kind];
    if (!drawn) add(shape, x, z, t, [Math.max(0.4, tall - head), 0, 0, 0], 0, LIT);
    lights.push([x + Math.sin(t) * out, tall - 0.1, z + Math.cos(t) * out, wide]);
    solid.push({ x, z, r: 0.09, tall });
  }
  for (const [e, n, turn, back] of file.benches) { const [x, z] = at(e, n), t = facing(turn); add(back ? "bench" : "plainBench", x, z, t); for (const o of [-0.6, 0, 0.6]) solid.push({ x: x + Math.cos(t) * o, z: z - Math.sin(t) * o, r: 0.24, tall: 0.5 }); }
  for (const [e, n, turn] of file.tables) { const [x, z] = at(e, n), t = facing(turn); add("picnic", x, z, t); for (const o of [-0.6, 0, 0.6]) solid.push({ x: x + Math.cos(t) * o, z: z - Math.sin(t) * o, r: 0.75, tall: 0.75 }); }
  for (const [e, n] of file.bins) { const [x, z] = at(e, n); add("bin", x, z, 0); solid.push({ x, z, r: 0.2, tall: 0.95 }); }
  for (const [e, n, turn] of file.letters) { const [x, z] = at(e, n); add("letters", x, z, facing(turn)); solid.push({ x, z, r: 0.27, tall: 1.3 }); }
  for (const [e, n, striped] of file.bollards) { const [x, z] = at(e, n); add("bollard", x, z, 0, [1, striped, 0, 0]); solid.push({ x, z, r: 0.06, tall: 1 }); }
  /** A flat sign a little in front of its post. */
  const plate = (x: number, z: number, t: number, middle: number, entry: string, back: string | null, ahead = 0.045) => { const [wide, high] = SIGNS[faceOf(entry)[0]].size; add("face", x + Math.sin(t) * ahead, z + Math.cos(t) * ahead, t, [cellOf(entry), back === null ? -1 : cellOf(back), wide, high], middle); };
  const upright = (x: number, z: number, tall: number) => { add("post", x, z, 0, [tall, 0, 0, 0]); solid.push({ x, z, r: 0.05, tall }); };
  for (const [e, n, turn, ...plates] of file.signs) {
    const [x, z] = at(e, n), t = facing(turn), first = faceOf(plates[0]), { size: [wide, high], low = 2.1, posts } = SIGNS[first[0]];
    if (posts === 2) {
      // A wide sign hangs between two posts.
      for (const s of [-1, 1]) upright(x + Math.cos(t) * s * wide * 0.36, z - Math.sin(t) * s * wide * 0.36, low + high);
      plate(x, z, t, low + high / 2, plates[0], first[0] === "310" ? `out|${first[1][0]}` : null);
      continue;
    }
    // The lowest one starts well above people's heads, unless it is a kind that stands low.
    let y = Math.min(...plates.map((p) => SIGNS[faceOf(p)[0]].low ?? 2.1));
    for (const p of [...plates].reverse()) { const h = SIGNS[faceOf(p)[0]].size[1]; plate(x, z, t, y + h / 2, p, null); y += h + 0.04; }
    upright(x, z, y);
  }
  for (const [e, n, bikes, ...ways] of file.guides) {
    const [x, z] = at(e, n), kind = bikes ? "bikes" : "walks", [wide, high] = SIGNS[kind].size;
    upright(x, z, 2.35 + ways.length * (high + 0.04));
    // A panel points down its way, so its front looks to the side.
    ways.forEach((way, i) => { const a = (way * Math.PI) / 180, dx = Math.sin(a), dz = -Math.cos(a), o = wide / 2 + 0.05; plate(x + dx * o, z + dz * o, Math.atan2(dx, dz) - Math.PI / 2, 2.35 + (i + 0.5) * (high + 0.04), kind, `${kind}Back`, 0); });
  }
  for (const [e, n, turn, name] of file.boards) { const [x, z] = at(e, n), t = facing(turn), [wide, high] = SIGNS.board.size; for (const s of [-1, 1]) upright(x + Math.cos(t) * s * wide * 0.46, z - Math.sin(t) * s * wide * 0.46, 1 + high); plate(x, z, t, 0.95 + high / 2, name ? `board|${name}` : "board", null, 0.04); }
  const stretches: Stretch[] = [];
  for (const [kind, high, ...line] of file.fences ?? []) {
    const [shape, { panel, post = "post" }] = Object.entries(FENCES)[kind] as [ShapeName, (typeof FENCES)[string]], spots = spotsOf(line);
    spots.slice(1).forEach(([x, z], i) => { const [ax, az] = spots[i], dx = x - ax, dz = z - az, long = Math.hypot(dx, dz); if (long) stretches.push({ shape, post, ax, az, dx, dz, long, tall: high / 10, panels: Math.max(1, Math.round(long / panel)), first: !i }); });
  }
  // The steps of a flight, which stand on the ground as it is drawn.
  const flights = (file.steps ?? []).flatMap(([wide, ...line]) => flightOf(spotsOf(line), wide / 10, ground)), treads = new Map<number, Tread[]>(), cellAt = (v: number) => Math.floor(v / CELL), square = (i: number, j: number) => i * 65536 + j;
  for (const t of flights) {
    copies.push({ shape: "step", x: t.x, z: t.z, up: t.top - STEP - ground(t.x, t.z), turn: t.turn, own: [1, 0, 0, 0], far: REST, size: [t.wide, STEP, t.deep] });
    const r = Math.hypot(t.wide, t.deep) / 2;
    for (let i = cellAt(t.x - r); i <= cellAt(t.x + r); i++) for (let j = cellAt(t.z - r); j <= cellAt(t.z + r); j++) { const k = square(i, j), l = treads.get(k); if (l) l.push(t); else treads.set(k, [t]); }
  }

  // People can't walk through a hedge. Its leaves are drawn by a part of their own, which only places with hedges load.
  const rowsOf = (list: LongRow[] = [], loose = false) => list.map(([kind, tall, wide, ...line]): Hedge => ({ kind, tall: tall / 10, wide: wide / 10, loose, line: spotsOf(line) })), hedges = [...rowsOf(file.hedges), ...rowsOf(file.shrubs, true)];
  const bushes = (file.bushes ?? []).map(([e, n, kind, tall, wide, foot]): Bush => { const [x, z] = at(e, n); return { x, z, kind, tall: tall / 10, wide: wide / 10, foot: foot / 10 }; });
  // Under leaves that start above people's heads, only the stem is in the way. The shape of a stem is a meter high, so a shorter one is pressed down.
  for (const { x, z, wide, tall, foot } of bushes) { solid.push({ x, z, r: foot > 1.9 ? 0.06 : wide * 0.42, tall: foot + tall }); if (foot) { const high = foot + tall * 0.4; copies.push({ shape: "stem", x, z, up: 0, turn: 0, own: [Math.max(1, high), 0, 0, 0], far: REST, size: [1, Math.min(1, high)] }); } }
  let walls: Obstacle[] | null = null;
  /** What stands along a line, worked out when someone starts to walk. Most people only look at the map. */
  const withWalls = () => (walls ??= [
    ...solid,
    ...(file.barriers ?? []).flatMap(([high, ...line]) => [...wallAlong(spotsOf(line), 0.18, high / 10)]),
    ...(file.fences ?? []).flatMap(([kind, high, ...line]) => [...wallAlong(spotsOf(line), halfOf(Object.keys(FENCES)[kind]), high / 10)]),
    ...hedges.flatMap((h) => (h.loose ? inShrubs(h) : [...wallAlong(h.line, h.wide / 2, h.tall)])),
  ]);
  let green: import("./hedges.ts").Hedges | null = null, over = false;
  if (hedges.length || bushes.length) void import("./hedges.ts").then(({ hedgesOf }) => { if (!over) { green = hedgesOf({ hedges, bushes, ground, group, uniforms, defines: known, small, far: REST, wake }); wake(); } }, () => {});

  const { canvas, across, down } = sheetOf([...cells.keys()], small ? 160 : 288), faces = keep(new THREE.CanvasTexture(canvas));
  faces.anisotropy = 8; faces.premultiplyAlpha = true;
  const uPixel = { value: 0.001 }, sun = uniforms.uSun, meshes = (Object.keys(SHAPES) as ShapeName[]).filter((s) => copies.some((c) => c.shape === s) || stretches.some((c) => c.shape === s || c.post === s)).map((shape) => {
    const mine = copies.filter((c) => c.shape === shape), far = mine[0]?.far ?? REST, see = FENCES[shape]?.see, most = mine.length + Math.min(MOST, stretches.reduce((n, s) => n + (s.shape === shape ? s.panels : s.post === shape ? s.panels + Number(s.first) : 0), 0)), defines = { ...(shape === "face" && { SIGN: 1 }), ...(stretches.some((c) => c.shape === shape) && { PANEL: 1 }), ...(see && { WIRES: 1 }), ...(shape === "stone" && { STONES: 1 }), ...(see === "strands" && { STRANDS: 1 }), ...(POSTS.includes(shape) && { POST: 1 }) }, paint = { ...uniforms, uFaces: { value: faces }, uGrid: { value: new THREE.Vector2(across, down) }, uPixel, uEnd: { value: far } };
    const g = keep(SHAPES[shape]()), own = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), foot = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
    g.setAttribute("aOwn", own); g.setAttribute("aFoot", foot);
    const thing = keep(new THREE.InstancedMesh(g, keep(new THREE.ShaderMaterial({ defines, vertexShader: thingVertex, fragmentShader: thingFragment, uniforms: paint, side: THREE.DoubleSide })), most));
    // The stencil is the one of the other shadows, so ground that lies in two of them isn't darker. A step lies so flat that its shadow would only darken its own top.
    const shadow = shape === "step" ? null : keep(new THREE.InstancedMesh(g, keep(new THREE.ShaderMaterial({ defines, vertexShader: thingShadowVertex, fragmentShader: thingShadowFragment, uniforms: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp })), most));
    thing.renderOrder = 11;
    if (shadow) { shadow.instanceMatrix = thing.instanceMatrix; shadow.renderOrder = 6.1; }
    for (const m of [thing, shadow]) if (m) { m.frustumCulled = false; m.count = 0; group.add(m); }
    return { shape, mine, most, far, own, foot, thing, shadow, count: 0 };
  }), meshOf = new Map(meshes.map((m) => [m.shape, m]));

  /** Adds one copy to what is drawn. `low` is the ground under it and `y` its own height, and `climb` is how much higher its right end is than its left one. `aside` is how much the ground climbs in each meter on both sides of a panel. */
  const put = (m: (typeof meshes)[number], x: number, y: number, z: number, low: number, turn: number, own: readonly number[], [wide, tall, deep = 1]: readonly [wide: number, tall: number, deep?: number] = [1, 1], climb = 0, aside: readonly [number, number] = [0, 0]) => {
    if (m.count === m.most) return;
    const s = Math.sin(turn), c = Math.cos(turn), n = m.count++;
    m.thing.instanceMatrix.array.set([c * wide, climb, -s * wide, 0, 0, tall, 0, 0, s * deep, 0, c * deep, 0, x, y, z, 1], n * 16);
    m.own.array.set(own, n * 4); m.foot.array.set([low, climb / wide, ...aside], n * 4);
  };
  /** Draws the panels and posts of a stretch that stand within `far` meters of a spot. A panel follows its ground, so that a fence on a slope has no gaps under it. */
  const putStretch = (f: Stretch, x: number, z: number, far: number) => {
    const { ax, az, dx, dz, long, panels, tall } = f, along = ((x - ax) * dx + (z - az) * dz) / long, aside = Math.abs((x - ax) * dz - (z - az) * dx) / long;
    if (aside > far) return;
    const wide = long / panels, half = Math.sqrt(far * far - aside * aside), from = Math.max(0, Math.floor((along - half) / wide)), to = Math.min(panels, Math.ceil((along + half) / wide));
    if (from >= to) return;
    const turn = -Math.atan2(dz, dx), lows = (f.lows ??= new Float32Array(panels * 4 + 1).fill(NaN)), panel = meshOf.get(f.shape)!, post = f.post && meshOf.get(f.post)!, size = [wide, tall] as const, mine = [1, wide, tall, 0], posts = [tall, 0, 0, 0], short = [1, Math.min(1, tall)] as const;
    const on = (k: number) => [ax + (dx * k) / panels / 2, az + (dz * k) / panels / 2] as const, lowAt = (k: number) => { if (Number.isNaN(lows[k])) lows[k] = ground(...on(k)); return lows[k]; };
    const upright = (k: number) => { if (!post) return; const [px, pz] = on(k), low = lowAt(k); put(post, px, low, pz, low, turn, posts, short); };
    // How the ground goes on beside a panel, where its shadow falls. A bank doesn't go on forever, so a steep one counts less.
    const ox = (-dz / long) * ASIDE, oz = (dx / long) * ASIDE, climbAt = (k: number, side: number) => { const i = panels * 2 + 1 + k + (side + 1) / 2; if (Number.isNaN(lows[i])) { const [px, pz] = on(k + 1); lows[i] = Math.max(-0.7, Math.min(0.7, ((ground(px + ox * side, pz + oz * side) - lowAt(k + 1)) * side) / ASIDE)); } return lows[i]; };
    if (f.first && !from) upright(0);
    for (let k = from * 2; k < to * 2; k += 2) { const [px, pz] = on(k + 1), a = lowAt(k), b = lowAt(k + 2); put(panel, px, (a + b) / 2, pz, lowAt(k + 1), turn, mine, size, b - a, [climbAt(k, 1), climbAt(k, -1)]); upright(k + 2); }
  };
  let cx = Infinity, cz = Infinity;
  /** Chooses what stands around a spot. The rest is too far away to see. */
  const stand = (x: number, z: number) => {
    if (Math.hypot(x - cx, z - cz) < AGAIN) return;
    cx = x; cz = z;
    for (const m of meshes) { m.count = 0; for (const c of m.mine) if (Math.hypot(c.x - x, c.z - z) <= m.far + AGAIN) { const low = ground(c.x, c.z); put(m, c.x, low + c.up, c.z, low, c.turn, c.own, c.size); } }
    for (const f of stretches) putStretch(f, x, z, REST + AGAIN);
    for (const { count, own, foot, thing, shadow } of meshes) {
      thing.count = count; thing.visible = count > 0;
      if (shadow) shadow.count = count;
      // Only the part of each list that is used goes to the graphics chip.
      if (count) for (const a of [thing.instanceMatrix, own, foot]) { a.clearUpdateRanges(); a.addUpdateRange(0, count * a.itemSize); a.needsUpdate = true; }
    }
  };
  return {
    /** Where light comes from at night, with its height above the ground and how wide the street under it is taken to be. */
    lights,
    /** What people bump into. */
    get solid() { return withWalls(); },
    /** How high the step at a spot is, or minus infinity where there is none. */
    tread: (x: number, z: number) => { let up = -Infinity; for (const t of treads.get(square(cellAt(x), cellAt(z))) ?? []) { const s = Math.sin(t.turn), c = Math.cos(t.turn), dx = x - t.x, dz = z - t.z; if (Math.abs(dx * c - dz * s) <= t.wide / 2 && Math.abs(dx * s + dz * c) <= t.deep / 2) up = Math.max(up, t.top); } return up; },
    /** The crossings that have traffic lights, in meters east and south. */
    signals: file.signals.map(([e, n]) => at(e, n)),
    /** `x` and `z` are where people look, or where they stand, and `away` how far the eye is from there. */
    step(x: number, z: number, away: number, camera: THREE.PerspectiveCamera, height: number) {
      group.visible = away < HIGH;
      if (!group.visible) return;
      uPixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, height * dense());
      stand(x, z);
      const shady = sun.value.y > 0.02;
      for (const { shadow } of meshes) if (shadow) shadow.visible = shady && shadow.count > 0;
      if (away < REST) green?.step(x, z, camera.position, shady);
    },
    /** For after the graphics chip lost everything. */
    again() { green?.again(); },
    dispose() { over = true; green?.dispose(); group.removeFromParent(); for (const t of trash) t.dispose(); },
  };
}
