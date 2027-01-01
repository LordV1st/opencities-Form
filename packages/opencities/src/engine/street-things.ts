import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { SHAPES, type ShapeName } from "./street-thing-shapes.ts";
import { thingFragment, thingShadowFragment, thingShadowVertex, thingVertex } from "./street-thing-shaders.ts";
import { FENCES } from "./fences.ts";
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
  /** Flights of steps: how wide each is in tenths of a meter, and the line over its middle. */
  steps?: [wide: number, ...line: number[]][];
  hedges?: LongRow[]; shrubs?: LongRow[]; bushes?: [east: number, north: number, kind: number, tall: number, wide: number, foot: number][];
};
type Host = { file: StreetThingsFile; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; small: boolean; dense: () => number; wake: () => void };
export type StreetThings = ReturnType<typeof streetThingsOf>;
/** One copy of a shape: where it stands, which way it looks, and four numbers of its own. Panels of fences, steps and short stems also have a size. `climb` is how much higher the right end of a panel is than its left one. */
type Copy = { shape: ShapeName; x: number; z: number; up: number; turn: number; own: [number, number, number, number]; far: number; size?: [wide: number, tall: number, deep?: number]; climb?: number };
/** Something that people bump into: a round post, or a low wall from its spot to another one. */
export type Obstacle = { x: number; z: number; r: number; tall: number; to?: { x: number; z: number } };
/** One straight stretch of a fence, between two corners of its line. Its panels are only worked out while someone is near, because a place can have a hundred kilometers of them. */
type Stretch = { shape: ShapeName; post: ShapeName | null; ax: number; az: number; dx: number; dz: number; long: number; panels: number; tall: number; /** Whether it begins with a post of its own, which the stretch before it hasn't set. */ first: boolean };

/** How far away things are drawn, how far someone moves before they are chosen again, and how far away the map must be to leave them all out. */
const LIT = 520, REST = 260, AGAIN = 36, HIGH = 900;
/** How many panels or posts of one kind stand at once, and how long one piece of a wall is that stops people. */
const MOST = 2400, BLOCK = 8;
/** Meters along one side of the squares that say which steps are where. */
const CELL = 8;
/** How far a step reaches down from its top in meters, so that no gap shows under it on a slope. */
const STEP = 0.7;
const POSTS: ShapeName[] = [...Object.values(LAMPS).map((l) => l.shape), ...Object.values(FENCES).flatMap((f): ShapeName[] => { const post = f.post ?? "post"; return post === "none" ? [] : [post]; }), "stem"];

/** What people bump into in shrubs that nobody clips, which end low and narrow and follow a bank to both sides: small rounds beside each other, each on the ground at its own spot. */
export function inShrubs({ line, wide, tall }: Hedge) {
  const ways = line.slice(1).map(([x, z], i) => { const [ax, az] = line[i]; return { ax, az, dx: x - ax, dz: z - az, l: Math.hypot(x - ax, z - az) }; }).filter((w) => w.l > 0), all = ways.reduce((s, w) => s + w.l, 0), half = wide / 2, rounds: { x: number; z: number; r: number; tall: number }[] = [];
  let before = 0;
  for (const { ax, az, dx, dz, l } of ways) {
    const n = Math.max(1, Math.ceil(l / 0.8));
    for (let k = 0; k < n; k++) {
      const at = ((k + 0.5) / n) * l, rest = Math.min(before + at, all - before - at), end = Math.min(1, rest / half), out = half * Math.sqrt(end * (2 - end)), r = Math.min(0.5, out, rest), many = Math.ceil((out - r) / 0.8);
      for (let o = -many; o <= many; o++) { const aside = many ? (o / many) * (out - r) : 0, high = tall * (1 - (Math.abs(aside) / half) ** 2.5) ** 0.4; rounds.push({ x: ax + (dx * at - dz * aside) / l, z: az + (dz * at + dx * aside) / l, r, tall: high * (0.05 + 0.95 * (out / half)) }); }
    }
    before += l;
  }
  return rounds;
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
  const upright = (x: number, z: number, tall: number, shape: ShapeName = "post", turn = 0) => { add(shape, x, z, turn, [tall, 0, 0, 0]); solid.push({ x, z, r: 0.05, tall }); };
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
  for (const [high, ...line] of file.barriers ?? []) spotsOf(line).forEach(([x, z], i, all) => {
    const [ax, az] = all[Math.max(0, i - 1)], n = Math.ceil(Math.hypot(x - ax, z - az) / 0.3);
    for (let k = i ? 1 : 0; k <= n; k++) { const t = n ? k / n : 1; solid.push({ x: ax + (x - ax) * t, z: az + (z - az) * t, r: 0.18, tall: high / 10 }); }
  });
  const stretches: Stretch[] = [];
  for (const [kind, high, ...line] of file.fences ?? []) {
    const [shape, { panel, post = "post" }] = Object.entries(FENCES)[kind] as [ShapeName, (typeof FENCES)[string]], tall = high / 10, spots = spotsOf(line);
    for (let i = 1; i < spots.length; i++) {
      const [ax, az] = spots[i - 1], dx = spots[i][0] - ax, dz = spots[i][1] - az, long = Math.hypot(dx, dz), blocks = Math.ceil(long / BLOCK);
      if (!long) continue;
      stretches.push({ shape, post: post === "none" ? null : post, ax, az, dx, dz, long, tall, panels: Math.max(1, Math.round(long / panel)), first: i === 1 });
      for (let k = 0; k < blocks; k++) { const [s, t] = [k / blocks, (k + 1) / blocks]; solid.push({ x: ax + dx * s, z: az + dz * s, r: 0.15, tall, to: { x: ax + dx * t, z: az + dz * t } }); }
    }
  }
  /** The panels and posts of a stretch that stand within `far` meters of a spot. */
  function* standing({ shape, post, ax, az, dx, dz, long, panels, tall, first }: Stretch, x: number, z: number, far: number): Generator<Copy> {
    const along = ((x - ax) * dx + (z - az) * dz) / long, aside = Math.abs((x - ax) * dz - (z - az) * dx) / long, wide = long / panels, turn = -Math.atan2(dz, dx);
    if (aside > far) return;
    const half = Math.sqrt(far * far - aside * aside), from = Math.max(0, Math.floor((along - half) / wide)), to = Math.min(panels, Math.ceil((along + half) / wide)), on = (k: number) => [ax + (dx * k) / panels, az + (dz * k) / panels] as const;
    const upright = ([px, pz]: readonly [number, number]): Copy => ({ shape: post!, x: px, z: pz, up: 0, turn, own: [tall, 0, 0, 0], far: REST });
    if (post && first && !from && to) yield upright(on(0));
    for (let k = from; k < to; k++) {
      const [px, pz] = on(k + 0.5), [low, high] = [ground(...on(k)), ground(...on(k + 1))];
      // A panel follows its ground, so that a fence on a slope has no gaps under it.
      yield { shape, x: px, z: pz, up: (low + high) / 2 - ground(px, pz), turn, own: [1, wide, tall, 0], far: REST, size: [wide, tall], climb: high - low };
      if (post) yield upright(on(k + 1));
    }
  }
  // The steps of a flight, which stand on the ground as it is drawn.
  const flights = (file.steps ?? []).flatMap(([wide, ...line]) => flightOf(spotsOf(line), wide / 10, ground)), treads = new Map<string, Tread[]>(), cellAt = (v: number) => Math.floor(v / CELL);
  for (const t of flights) {
    copies.push({ shape: "step", x: t.x, z: t.z, up: t.top - STEP - ground(t.x, t.z), turn: t.turn, own: [1, 0, 0, 0], far: REST, size: [t.wide, STEP, t.deep] });
    const r = Math.hypot(t.wide, t.deep) / 2;
    for (let i = cellAt(t.x - r); i <= cellAt(t.x + r); i++) for (let j = cellAt(t.z - r); j <= cellAt(t.z + r); j++) { const k = `${i},${j}`, l = treads.get(k); if (l) l.push(t); else treads.set(k, [t]); }
  }

  // People can't walk through a hedge. Its leaves are drawn by a part of their own, which only places with hedges load.
  const rowsOf = (list: LongRow[] = [], loose = false) => list.map(([kind, tall, wide, ...line]): Hedge => ({ kind, tall: tall / 10, wide: wide / 10, loose, line: spotsOf(line) })), hedges = [...rowsOf(file.hedges), ...rowsOf(file.shrubs, true)];
  const bushes = (file.bushes ?? []).map(([e, n, kind, tall, wide, foot]): Bush => { const [x, z] = at(e, n); return { x, z, kind, tall: tall / 10, wide: wide / 10, foot: foot / 10 }; });
  for (const hedge of hedges) if (hedge.loose) solid.push(...inShrubs(hedge));
  for (const { line, wide, tall, loose } of hedges) if (!loose) for (let i = 1; i < line.length; i++) { const [[ax, az], [bx, bz]] = [line[i - 1], line[i]], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (wide * 0.6))); for (let k = 0; k <= n; k++) solid.push({ x: ax + ((bx - ax) * k) / n, z: az + ((bz - az) * k) / n, r: wide / 2, tall }); }
  // Under leaves that start above people's heads, only the stem is in the way. The shape of a stem is a meter high, so a shorter one is pressed down.
  for (const { x, z, wide, tall, foot } of bushes) { solid.push({ x, z, r: foot > 1.9 ? 0.06 : wide * 0.42, tall: foot + tall }); if (foot) { const high = foot + tall * 0.4; copies.push({ shape: "stem", x, z, up: 0, turn: 0, own: [Math.max(1, high), 0, 0, 0], far: REST, size: [1, Math.min(1, high)] }); } }
  let green: import("./hedges.ts").Hedges | null = null, over = false;
  if (hedges.length || bushes.length) void import("./hedges.ts").then(({ hedgesOf }) => { if (!over) { green = hedgesOf({ hedges, bushes, ground, group, uniforms, defines: known, small, far: REST, wake }); wake(); } }, () => {});

  const { canvas, across, down } = sheetOf([...cells.keys()], small ? 160 : 288), faces = keep(new THREE.CanvasTexture(canvas));
  faces.anisotropy = 8; faces.premultiplyAlpha = true;
  const uPixel = { value: 0.001 }, sun = uniforms.uSun, meshes = (Object.keys(SHAPES) as ShapeName[]).filter((s) => copies.some((c) => c.shape === s) || stretches.some((c) => c.shape === s || c.post === s)).map((shape) => {
    const mine = copies.filter((c) => c.shape === shape), far = mine[0]?.far ?? REST, see = FENCES[shape]?.see, most = mine.length + Math.min(MOST, stretches.reduce((n, s) => n + (s.shape === shape ? s.panels : s.post === shape ? s.panels + Number(s.first) : 0), 0)), defines = { ...(shape === "face" && { SIGN: 1 }), ...(see && { WIRES: 1 }), ...(see === "strands" && { STRANDS: 1 }), ...(POSTS.includes(shape) && { POST: 1 }) }, paint = { ...uniforms, uFaces: { value: faces }, uGrid: { value: new THREE.Vector2(across, down) }, uPixel, uEnd: { value: far } };
    const g = keep(SHAPES[shape]()), own = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), foot = new THREE.InstancedBufferAttribute(new Float32Array(most), 1);
    g.setAttribute("aOwn", own); if (shape === "face") g.setAttribute("aFoot", foot);
    const thing = keep(new THREE.InstancedMesh(g, keep(new THREE.ShaderMaterial({ defines, vertexShader: thingVertex, fragmentShader: thingFragment, uniforms: paint, side: THREE.DoubleSide })), most));
    // The stencil is the one of the other shadows, so ground that lies in two of them isn't darker.
    const shadow = keep(new THREE.InstancedMesh(g, keep(new THREE.ShaderMaterial({ defines, vertexShader: thingShadowVertex, fragmentShader: thingShadowFragment, uniforms: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp })), most));
    shadow.instanceMatrix = thing.instanceMatrix;
    thing.renderOrder = 11; shadow.renderOrder = 6.1;
    for (const m of [thing, shadow]) { m.frustumCulled = false; m.count = 0; group.add(m); }
    return { shape, mine, most, far, own, foot, thing, shadow };
  });

  const seat = new THREE.Object3D();
  let cx = Infinity, cz = Infinity;
  /** Chooses what stands around a spot. The rest is too far away to see. */
  const stand = (x: number, z: number) => {
    if (Math.hypot(x - cx, z - cz) < AGAIN) return;
    cx = x; cz = z;
    const near = new Map<ShapeName, Copy[]>();
    for (const s of stretches) for (const c of standing(s, x, z, REST + AGAIN)) { const l = near.get(c.shape); if (l) l.push(c); else near.set(c.shape, [c]); }
    for (const { shape, mine, most, far, own, foot, thing, shadow } of meshes) {
      let n = 0, more = near.get(shape) ?? [];
      // Where there are too many, the farthest ones stay out.
      if (mine.length + more.length > most) more = more.map((c) => ({ c, d: Math.hypot(c.x - x, c.z - z) })).sort((a, b) => a.d - b.d).slice(0, most - mine.length).map(({ c }) => c);
      for (const c of [...mine, ...more]) {
        if (Math.hypot(c.x - x, c.z - z) > far + AGAIN) continue;
        const low = ground(c.x, c.z);
        seat.position.set(c.x, low + c.up, c.z); seat.rotation.y = c.turn; seat.scale.set(c.size?.[0] ?? 1, c.size?.[1] ?? 1, c.size?.[2] ?? 1); seat.updateMatrix(); seat.matrix.elements[1] = c.climb ?? 0;
        own.setXYZW(n, ...c.own); foot.setX(n, low); thing.setMatrixAt(n++, seat.matrix);
      }
      thing.count = n;
      // A step lies so flat that its shadow would only darken its own top.
      shadow.count = shape === "step" ? 0 : n;
      thing.visible = n > 0;
      // Only the part of each list that is used goes to the graphics chip.
      if (n) for (const a of [thing.instanceMatrix, own, foot]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    }
  };
  return {
    /** Where light comes from at night, with its height above the ground and how wide the street under it is taken to be. */
    lights,
    /** What people bump into. */
    solid,
    /** How high the step at a spot is, or minus infinity where there is none. */
    tread: (x: number, z: number) => { let up = -Infinity; if (treads.size) for (const t of treads.get(`${cellAt(x)},${cellAt(z)}`) ?? []) { const s = Math.sin(t.turn), c = Math.cos(t.turn), dx = x - t.x, dz = z - t.z; if (Math.abs(dx * c - dz * s) <= t.wide / 2 && Math.abs(dx * s + dz * c) <= t.deep / 2) up = Math.max(up, t.top); } return up; },
    /** The crossings that have traffic lights, in meters east and south. */
    signals: file.signals.map(([e, n]) => at(e, n)),
    /** `x` and `z` are where people look, or where they stand, and `away` how far the eye is from there. */
    step(x: number, z: number, away: number, camera: THREE.PerspectiveCamera, height: number) {
      group.visible = away < HIGH;
      if (!group.visible) return;
      uPixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, height * dense());
      stand(x, z);
      const shady = sun.value.y > 0.02;
      for (const { shadow } of meshes) shadow.visible = shady && shadow.count > 0;
      if (away < REST) green?.step(x, z, camera.position, shady);
    },
    /** For after the graphics chip lost everything. */
    again() { green?.again(); },
    dispose() { over = true; green?.dispose(); group.removeFromParent(); for (const t of trash) t.dispose(); },
  };
}
