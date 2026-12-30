import * as THREE from "three";
import { Cloth, CUT, type Field, type FieldFile, holds, KIND, KINDS, readFields, STUBBLED, type Weave, WOODY } from "./field-shapes.ts";
import { edgesOf } from "./field-edges.ts";
import { plantsOf } from "./field-plants.ts";
import { AMONG, chosenFragment, chosenVertex, COVERS, type Dress, fieldFragment, fieldVertex, plantFragment, plantVertex, ROWS, SEASONS, type Season, thingFragment, thingVertex } from "./field-shaders.ts";
import { thingsOf } from "./field-things.ts";
import type { Ground, Hills } from "./hills.ts";
import { cutsOf, PARTS } from "./relief.ts";
import { BESIDE_HOUSES } from "./turns.ts";

export type { FieldFile } from "./field-shapes.ts";
export type { Dress, Season } from "./field-shaders.ts";
/** A field that someone asks about: what grows there, on how many hectares, and the year of the report. */
export type FieldFacts = { crop: string; kind: keyof typeof KIND; area: number; year: number; /** The color it has on the map right now. */ color: string };
export type Fields = ReturnType<typeof fieldsOf>;
type Options = {
  file: FieldFile; ground: Ground; hills?: Hills; scene: THREE.Scene; /** A phone gets fewer fields with crops that stand up. */ small: boolean;
  /** What a surface needs to share the city's light, shadows, photos and weather. */
  defines: Record<string, number>; uniforms: Record<string, THREE.IUniform>;
  season?: Season | null; wake: () => void;
};

const NAMES = Object.keys(KIND) as (keyof typeof KIND)[];
/** How many squares a side the map is divided into, so that only what is in view is drawn. */
const SHEETS = 8;
/** From this far away, crops don't stand up. */
const FLAT_FROM = 1900;
/** From closer than this, single plants stand around the spot. */
const PLANTS_FROM = 130;
/** From closer than this, orchards have trees, and straw lies in bales. */
const THINGS_FROM = 2600;
const rest = () => new Promise<void>((r) => setTimeout(r));

/** The fields of a place with what grows on them. Around the spot people look at, the crops stand up from the ground. */
export function fieldsOf({ file, ground, hills, scene, small, defines, uniforms, season: first = "summer", wake }: Options) {
  const every = readFields(file), fields = every.filter((f) => f.kind !== KIND.other), group = new THREE.Group();
  const reach = hills?.half ?? Math.max(...fields.map((f) => Math.max(-f.box[0], -f.box[1], f.box[2], f.box[3])));
  const relief = hills?.relief, fine: Weave = { edge: -reach, cell: hills ? (2 * hills.half) / (hills.across - 1) : 2 * reach, cuts: cutsOf(relief) }, wide: Weave = { edge: -reach, cell: fine.cell * 4 };
  const edges = edgesOf(every, small), looksOf = (s: Season | Dress) => KINDS.map((n) => { const [main, other, height, cover, carries, leaf, top, bare = 0] = (typeof s === "string" ? SEASONS[s] : s)[n]; return { main: new THREE.Color(main), other: new THREE.Color(other), leaf: new THREE.Color(leaf), top: new THREE.Color(top), grow: new THREE.Vector4(height, cover, carries, bare) }; });
  let shown: Season | Dress | null = first, aim = looksOf(shown ?? "summer"), gone = false, settled = true;
  const now = looksOf(shown ?? "summer"), stubble = (look: number) => STUBBLED.includes(look) && aim[look].grow.w > 0.5, focus = new THREE.Vector3(0, 0, 1), among = new THREE.Vector3(0, 0, 0), time = { value: 0 }, seen = { value: 0 };
  const own = { ...uniforms, uMain: { value: now.map((l) => l.main) }, uOther: { value: now.map((l) => l.other) }, uLeaf: { value: now.map((l) => l.leaf) }, uTop: { value: now.map((l) => l.top) }, uGrow: { value: now.map((l) => l.grow) }, uRows: { value: KINDS.map((n) => new THREE.Vector3(...ROWS[n])) }, uEdges: edges.picture, uEdgeMap: { value: new THREE.Vector4(...edges.map) }, uFocus: { value: focus }, uStanding: { value: among }, uTime: time };
  const paint = (close: boolean) => new THREE.ShaderMaterial({ defines: { ...defines, ...(close && { CLOSE: 1 }) }, vertexShader: fieldVertex, fragmentShader: fieldFragment, uniforms: own, side: THREE.DoubleSide, depthWrite: close, /* No tree is mirrored in crops that stand before the water. */ ...(close ? { stencilWrite: true, stencilRef: 0, stencilZPass: THREE.ReplaceStencilOp } : BESIDE_HOUSES) });
  const far = paint(false), near = paint(true), light = new THREE.ShaderMaterial({ vertexShader: chosenVertex, fragmentShader: chosenFragment, uniforms: { uSeen: seen }, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const circles = small ? [6, 14, 30] : [9, 22, 46], round = circles[2], leaves = new THREE.ShaderMaterial({ defines, vertexShader: plantVertex, fragmentShader: plantFragment, uniforms: own, side: THREE.DoubleSide }), plants = plantsOf(ground, edges, leaves, circles, small ? [1300, 2800, 5400] : [2800, 6200, 12_000], stubble);
  const bodies = new THREE.ShaderMaterial({ defines, vertexShader: thingVertex, fragmentShader: thingFragment, uniforms: own }), things = thingsOf(fields, ground, edges, bodies, small ? [55, 230] : [90, 420], small ? 2600 : 7000);
  group.add(plants.group, things.group);
  const sheets: THREE.Mesh[] = [], standing = new Map<number, THREE.Mesh>();
  let border: THREE.Mesh | null = null, chosen: Field | null = null;
  group.visible = shown !== null;
  scene.add(group);

  const add = (cloth: Cloth, material: THREE.Material, order: number) => { const m = new THREE.Mesh(cloth.geometry(), material); m.renderOrder = order; m.geometry.boundingSphere!.radius += 3; group.add(m); return m; };
  /** All fields as one thin layer on the ground, a few at a time so that the page stays quick. */
  const ready = (async () => {
    const parts = new Map<number, Field[]>(), at = (v: number) => Math.min(SHEETS - 1, Math.max(0, Math.floor(((v + reach) / (2 * reach)) * SHEETS)));
    for (const f of fields) { const key = at((f.box[1] + f.box[3]) / 2) * SHEETS + at((f.box[0] + f.box[2]) / 2); parts.set(key, [...(parts.get(key) ?? []), f]); }
    // The middle of the map comes first.
    const off = (key: number) => Math.hypot((key % SHEETS) - (SHEETS - 1) / 2, Math.floor(key / SHEETS) - (SHEETS - 1) / 2);
    for (const [, list] of [...parts].sort(([a], [b]) => off(a) - off(b))) {
      const cloth = new Cloth(ground);
      let since = performance.now();
      for (const f of list) {
        cloth.lay(f, wide, false);
        if (performance.now() - since > 6) { await rest(); if (gone) return; since = performance.now(); }
      }
      // After the ground and before water.ts opens it, so a field that reaches over a bank never covers the water.
      sheets.push(add(cloth, far, 5.05));
      wake();
    }
    await edges.ready(() => gone);
    plants.stale(); things.stale();
    wake();
  })();

  const drop = (m: THREE.Mesh) => { group.remove(m); m.geometry.dispose(); };
  /** Stands up the crops around the spot, a few fields in each frame, and gives whether some are still missing. */
  const stand = (x: number, z: number, away: number) => {
    const wanted = away > FLAT_FROM ? 0 : Math.min(small ? 520 : 820, 300 + away * 0.4), off = (f: Field) => Math.hypot(Math.max(f.box[0] - x, 0, x - f.box[2]), Math.max(f.box[1] - z, 0, z - f.box[3]));
    focus.set(x, z, Math.max(1, wanted));
    for (const [i, m] of standing) if (!wanted || off(fields[i]) > wanted * 1.3) { drop(m); standing.delete(i); }
    if (!wanted) return false;
    const missing = fields.map((f, i) => ({ f, i, away: off(f) })).filter(({ f, i, away: d }) => d < wanted && !standing.has(i)).sort((a, b) => a.away - b.away), since = performance.now();
    for (const { f, i } of missing) {
      const cloth = new Cloth(ground);
      cloth.lay(f, fine, true);
      if (!WOODY.includes(f.kind)) cloth.wall(f, fine.cell / (relief ? PARTS : 2));
      standing.set(i, add(cloth, near, 5.65));
      if (performance.now() - since > (small ? 3 : 5)) return missing.at(-1)!.i !== i;
    }
    return false;
  };
  const facts = (f: Field): FieldFacts => ({ crop: file.crops[f.crop][0], kind: NAMES[f.kind], area: f.area, year: file.year, color: `#${aim[f.kind].main.getHexString()}` });
  let last = { x: Infinity, z: Infinity, away: 0, more: true };

  return {
    ready,
    /** The season or the dress that shows now. */
    get shown() { return shown; },
    /** Shows the fields as in that season or in a dress of their own, or with null only the photo of the ground. */
    show(next: Season | Dress | null) {
      shown = next;
      group.visible = next !== null;
      if (next) {
        const was = STUBBLED.map(stubble);
        aim = looksOf(next); settled = false;
        if (STUBBLED.some((look, i) => stubble(look) !== was[i])) plants.stale();
      } else this.choose(null);
      wake();
    },
    /** The field at a spot, in meters east and south of the center. */
    at: (x: number, z: number) => (shown === null ? null : every.find((f) => holds(f, x, z)) ?? null),
    /** Says for a spot how many meters of what stands there disappear between plants, as `fieldVertex` draws them close by, whenever it is asked. */
    hides(x: number, z: number) { const f = every.find((f) => holds(f, x, z)); return () => { if (shown === null || !f) return 0; const { grow } = now[f.look]; return AMONG * grow.x * THREE.MathUtils.smoothstep(grow.y, ...COVERS); }; },
    /** Draws a line of light around a field, or takes it away. */
    choose(f: Field | null) {
      if (border) { drop(border); border = null; }
      chosen = f;
      if (f) {
        const position: number[] = [], top: number[] = [], index: number[] = [];
        for (const ring of f.rings) ring.forEach(([x, z], i) => {
          const [a, b] = ring[(i + 1) % ring.length], parts = Math.max(1, Math.ceil(Math.hypot(a - x, b - z) / (relief ? 3 : 12)));
          for (let k = 0; k <= parts; k++) { const px = x + ((a - x) * k) / parts, pz = z + ((b - z) * k) / parts, y = ground(px, pz), n = position.length / 3; position.push(px, y, pz, px, y, pz); top.push(0, 1); if (k < parts) index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
        });
        const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3)).setAttribute("aTop", new THREE.Float32BufferAttribute(top, 1)).setIndex(index);
        border = new THREE.Mesh(g, light);
        border.renderOrder = 21; border.frustumCulled = false;
        group.add(border);
        seen.value = 0;
      }
      wake();
      return f && facts(f);
    },
    get chosen() { return chosen && facts(chosen); },
    facts,
    /** What grows on the whole map, the most common first: each crop with its hectares. */
    crops() {
      const all = new Map<number, number>();
      for (const f of every) all.set(f.crop, (all.get(f.crop) ?? 0) + f.area);
      return { year: file.year, fields: fields.length, crops: [...all].sort((a, b) => b[1] - a[1]).map(([crop, area]) => { const kind = file.crops[crop][1]; return { crop: file.crops[crop][0], kind: NAMES[kind], area, color: `#${aim[kind].main.getHexString()}` }; }) };
    },
    /** `x` and `z` are the spot people look at, and `away` is how far the camera is from it. */
    step(dt: number, x: number, z: number, away: number) {
      if (!group.visible) return false;
      time.value += dt;
      if (seen.value < 1 && border) seen.value = Math.min(1, dt ? seen.value + dt * 3 : 1);
      if (!settled) {
        const k = dt ? Math.min(1, dt * 2.4) : 1;
        let left = 0;
        now.forEach((l, i) => { left = Math.max(left, Math.abs(l.main.r - aim[i].main.r), Math.abs(l.grow.x - aim[i].grow.x), Math.abs(l.grow.w - aim[i].grow.w)); l.main.lerp(aim[i].main, k); l.other.lerp(aim[i].other, k); l.leaf.lerp(aim[i].leaf, k); l.top.lerp(aim[i].top, k); l.grow.lerp(aim[i].grow, k); });
        settled = left < 0.002;
      }
      const low = away < PLANTS_FROM;
      among.set(x, z, low ? round : 0);
      if (low) plants.grow(() => every.filter((f) => Math.hypot(Math.max(f.box[0] - x, 0, x - f.box[2]), Math.max(f.box[1] - z, 0, z - f.box[3])) < round), x, z); else plants.clear();
      if (away < THINGS_FROM) things.grow(x, z, stubble(CUT)); else things.clear();
      if (last.more || Math.hypot(x - last.x, z - last.z) > 8 || Math.abs(away - last.away) > away * 0.04) last = { x, z, away, more: stand(x, z, away) };
      return last.more || !settled || (border !== null && seen.value < 1);
    },
    status: () => ({ sheets: sheets.length, standing: standing.size, plants: plants.count(), things: things.count(), drawn: plants.triangles() + things.triangles(), corners: [...sheets, ...standing.values()].reduce((n, m) => n + m.geometry.attributes.position.count, 0), triangles: [...sheets, ...standing.values()].reduce((n, m) => n + m.geometry.index!.count / 3, 0) }),
    dispose() { gone = true; for (const m of [...sheets, ...standing.values(), ...(border ? [border] : [])]) m.geometry.dispose(); plants.dispose(); leaves.dispose(); things.dispose(); bodies.dispose(); edges.dispose(); far.dispose(); near.dispose(); light.dispose(); scene.remove(group); },
  };
}
