import * as THREE from "three";
import { homesOf, live, LIVES, restOf, settled, type Beast, type FaunaFile, type Home, type Life, type World } from "./fauna-life.ts";
import { beastShadeFragment, beastShadeVertex, beastVertex, COLUMNS, JOINTS, LIMBS, SPOTS } from "./fauna-shaders.ts";
import type { Ground } from "./hills.ts";
import { sheetFor } from "./people-shade.ts";
import { personFragment } from "./people-shaders.ts";
import { bytesOf, handOver, picture } from "./pictures.ts";
import { shapeOf, sizeOf } from "./skins.ts";

/** An animal, or what it sits on, as `site/scripts/art/fauna` writes it: how many meters one step of its corners is, how high and long it is, the spot and the axis of each joint, and the spots and lines of its shadow. */
type Shape = { id: string; unit: number; box: readonly number[]; joints: readonly (readonly number[])[]; spots: readonly (readonly number[])[]; limbs: readonly (readonly number[])[]; shapes: readonly (readonly [number, number])[] };
export type Kinds = { KINDS: readonly Shape[]; BYTES: string };
type Host = { file: FaunaFile; renderer: THREE.WebGLRenderer; scene: THREE.Scene; ground: Ground; /** How deep someone stands between the plants of a field at a spot, in meters. */ hides: (x: number, z: number) => number; /** The city's light, haze, weather and shadows. */ uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; /** A phone shows less detail. */ small: boolean; /** How large one meter is on the screen from one meter away, in pixels. */ scale: THREE.IUniform<number>; wake: () => void };
type Drawn = { mesh: THREE.Mesh; shape: THREE.InstancedBufferGeometry; list: THREE.InstancedBufferAttribute };
/** An animal that someone means. It rests at `x` and `z`, or will after what it does right now, `high` is how far over the ground the middle of its body is there, and the rest is as in `Beast` and `Life`. */
export type Animal = { /** Its kind, the number of its home among those of that kind, and its own there. */ id: string; kind: string; x: number; z: number; high: number; size: Life["size"]; turn: number };

/** Pixels that an animal is long on the screen for each shape, from the most detailed to the plainest. Below `GONE` nobody would see it. */
const PIXELS = [120, 34], GONE = 3;
/** Pixels that it is long when it still throws a shadow, and when a tap can meet it. */
const SHADE = 7, TAPS = 7;
/** Most animals and things at once. */
const MOST = 320;
/** Meters around the eye within which their shapes are fetched, and the side of a square of the map in which homes are looked up. */
const LOADS = 420, CELL = 120;
/** Milliseconds until files that didn't arrive are asked for again. */
const AGAIN = 15_000;

type Place = { kind: string; life: Life; index: number; home: Home; at: THREE.Vector3; beasts: Beast[] | null; /** What `hides` said about it. */ deep: number };

/** Animals that live on the map. Their homes are made up, and who isn't close to anybody waits where they are. */
export function faunaOf({ file, renderer, scene, ground, hides, uniforms, defines, small, scale, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; }, { uNight, uStorm, uSnow } = uniforms;
  const places: Place[] = Object.entries(file.homes).flatMap(([kind, rows]) => (LIVES[kind] ? homesOf(rows).map((home, index) => ({ kind, life: LIVES[kind], index, home, at: new THREE.Vector3(home.x, ground(home.x, -home.y), -home.y), beasts: null, deep: 0 })) : []));
  const cells = new Map<string, Place[]>();
  for (const p of places) { const key = `${Math.floor(p.at.x / CELL)},${Math.floor(p.at.z / CELL)}`; (cells.get(key) ?? cells.set(key, []).get(key)!).push(p); }
  let gone = false, soonest = 0, drawer: ReturnType<typeof drawerOf> | null = null, turn = 0, asks = 0, shown: { beast: Beast; place: Place; far: number }[] = [], chosen: { id: string; beast: Beast } | null = null, /** Homes that someone was led to already. */ met: Place[] = [];
  scene.add(group);
  const load = () => {
    if (performance.now() < soonest) return;
    soonest = Infinity;
    const mine = turn;
    Promise.all([import("./fauna/kinds.ts"), small ? import("./fauna/sheet-small.ts") : import("./fauna/sheet-large.ts")]).then(async ([kinds, { SHEET }]) => {
      const t = await picture(SHEET);
      if (gone || mine !== turn) return t.dispose();
      t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
      handOver(renderer, keep(t));
      drawer = drawerOf(kinds, t);
      wake();
    }).catch(() => { if (mine === turn) soonest = performance.now() + AGAIN; });
  };

  function drawerOf({ KINDS, BYTES }: Kinds, sheet: THREE.Texture) {
    const rows = new Float32Array(COLUMNS * MOST * 4), all = keep(new THREE.DataTexture(rows, COLUMNS, MOST, THREE.RGBAFormat, THREE.FloatType)), drawn: Drawn[] = [], files: [near: Uint8Array | null, others: Uint8Array] = [null, bytesOf(BYTES)], ends = [0, 0];
    let many = 0, asked = 0, made = false, more = false;
    const add = (g: THREE.InstancedBufferGeometry, paint: THREE.Material, order: number, most: number): Drawn => {
      const list = new THREE.InstancedBufferAttribute(new Float32Array(most), 1).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute, shape = keep(g.setAttribute("aWho", list) as THREE.InstancedBufferGeometry), one = { mesh: new THREE.Mesh(shape, paint), shape, list };
      shape.instanceCount = 0; one.mesh.frustumCulled = false; one.mesh.renderOrder = order; one.mesh.visible = false; group.add(one.mesh); drawn.push(one);
      return one;
    };
    const ask = () => { asked = Infinity; import("./fauna/kinds-close.ts").then(({ BYTES: close }) => { if (!gone) { files[0] = bytesOf(close); wake(); } }, () => { asked = performance.now() + AGAIN; }); };
    const vectors = (list: readonly (readonly number[])[], from: number, many: number) => Array.from({ length: many }, (_, i) => new THREE.Vector3(...((list[i]?.slice(from, from + 3) ?? [0, 0, 0]) as [number, number, number])));
    const four = (list: readonly (readonly number[])[], from: number, by: number) => Array.from({ length: SPOTS }, (_, i) => new THREE.Vector4(...([0, 1, 2, 3].map((k) => (list[i]?.[from + k * 1] ?? 0) / by) as [number, number, number, number])));
    const shapes = new Map(KINDS.map((k) => {
      const own = { ...uniforms, uBeasts: { value: all }, uPivot: { value: vectors(k.joints, 0, JOINTS) }, uAxis: { value: vectors(k.joints, 3, JOINTS) }, uHeart: { value: k.box[0] * 0.5 } };
      const paint = keep(new THREE.ShaderMaterial({ vertexShader: beastVertex, fragmentShader: personFragment, defines, side: THREE.DoubleSide, uniforms: { ...own, uSheet: { value: sheet }, uUnit: { value: k.unit }, uTall: { value: k.box[0] } } }));
      // Spots that a kind doesn't need lie where its first one is.
      const spots = Array.from({ length: SPOTS }, (_, i) => k.spots[i] ?? k.spots[0]);
      const shade = keep(new THREE.ShaderMaterial({ vertexShader: beastShadeVertex, fragmentShader: beastShadeFragment, defines, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -4, uniforms: { ...own, uSpot: { value: vectors(spots, 0, SPOTS) }, uSpotJoints: { value: four(spots, 3, 1) }, uSpotHold: { value: four(spots, 7, 255) }, uLimb: { value: vectors(k.limbs, 0, LIMBS) }, uWide: { value: Math.max(...k.limbs.map((l) => Math.abs(l[2]))) } } }));
      const starts = k.shapes.map((s, level) => { const from = Math.min(1, level), start = ends[from]; ends[from] += sizeOf(s); return start; }), levels: (Drawn | null)[] = k.shapes.map(() => null);
      let shadow: Drawn | null = null;
      const at = (level: number): Drawn => {
        const had = levels[level], last = level === k.shapes.length - 1, bytes = files[Math.min(1, level)];
        if (had) return had;
        if (!bytes && performance.now() >= asked) ask();
        if (bytes && made && !last) more = true;
        if (!bytes || (made && !last)) return at(level + 1);
        made = true;
        return (levels[level] = add(shapeOf(bytes, starts[level], k.shapes[level]), paint, 12, MOST));
      };
      return [k.id, { box: k.box, long: Math.max(...k.box), at, shade: () => (shadow ??= add(sheetFor(new THREE.InstancedBufferGeometry()), shade, 10, MOST)) }];
    }));
    const put = ({ shape, list }: Drawn, row: number) => { list.array[shape.instanceCount++] = row; };
    return {
      shapes,
      begin() { many = 0; made = more = false; for (const { shape } of drawn) shape.instanceCount = 0; },
      /** Draws one that is `pixels` long on the screen. */
      put(id: string, x: number, y: number, z: number, lift: number, rise: readonly [number, number], b: Pick<Beast, "turn" | "size" | "open" | "pitch" | "roll" | "show" | "bends">, pixels: number) {
        const kind = shapes.get(id);
        if (!kind || many >= MOST) return;
        const row = many++, at = row * COLUMNS * 4;
        rows.set([x, y + lift, z, b.turn, b.size, b.open, b.pitch, b.roll], at); rows.set(b.bends, at + 8); rows.set([b.show, ...rise, lift], at + 20);
        const seen = pixels * (small ? 0.75 : 1);
        put(kind.at(seen > PIXELS[0] ? 0 : seen > PIXELS[1] ? 1 : 2), row);
        if (seen > SHADE) put(kind.shade(), row);
      },
      end() {
        for (const { mesh, shape, list } of drawn) { const n = shape.instanceCount; mesh.visible = n > 0; if (n) { list.clearUpdateRanges(); list.addUpdateRange(0, n); list.needsUpdate = true; } }
        if (many) all.needsUpdate = true;
        if (more) wake();
      },
    };
  }

  const /** Meters from which something so long can still be seen. */ reach = (long: number) => (long * 1.6 * scale.value) / GONE, away = new THREE.Vector3(), ahead = new THREE.Vector3(), none = new Float32Array(JOINTS);
  /** How the ground rises at a spot, to the east and to the south. */
  const riseAt = (x: number, z: number): [number, number] => [(ground(x + 0.6, z) - ground(x - 0.6, z)) / 1.2, (ground(x, z + 0.6) - ground(x, z - 0.6)) / 1.2];
  const beastsOf = (p: Place) => (p.beasts ??= settled(p.kind, p.home, p.index));
  const animalOf = (p: Place, b: Beast): Animal => {
    const { up, ...spot } = restOf(b), { size } = p.life;
    return { id: `${p.kind}:${p.index}:${b.nth}`, kind: p.kind, ...spot, high: up + size[0] / 2, size };
  };
  /** Finds an animal again by its id. */
  const byId = (id: string) => { const [kind, index, nth] = id.split(":"), p = places.find((p) => p.kind === kind && p.index === Number(index)), beast = p && beastsOf(p)[Number(nth)]; return beast ? { p, beast } : null; };
  return {
    /** Moves everybody near the eye on by `flow` seconds. They keep away from `foes`, who are on foot. */
    step(flow: number, eye: THREE.Vector3, look: THREE.Vector3, foes: World["foes"]) {
      shown = [];
      const near: Place[] = [], cx = Math.floor(eye.x / CELL), cz = Math.floor(eye.z / CELL), rings = Math.ceil(LOADS / CELL);
      if (eye.y - ground(eye.x, eye.z) < LOADS) for (let i = -rings; i <= rings; i++) for (let j = -rings; j <= rings; j++) for (const p of cells.get(`${cx + i},${cz + j}`) ?? []) if (eye.distanceTo(p.at) < LOADS) near.push(p);
      group.visible = near.length > 0;
      if (!near.length) return;
      if (!drawer) return load();
      ahead.copy(look).sub(eye).normalize();
      drawer.begin();
      // The fields load later than the animals and change with the seasons, so one home after the other asks again.
      const one = near[asks++ % near.length];
      one.deep = one.life.on ? 0 : hides(one.at.x, one.at.z);
      const world = { foes, night: uNight.value, snow: uSnow.value, storm: uStorm.value };
      for (const p of near) {
        const { kind, life: { on, size: [high, long], round }, home, at: { x, y, z } } = p, far = eye.distanceTo(p.at), base = on && drawer.shapes.get(on);
        if (base && far < reach(base.long)) drawer.put(on, x, y, z, 0, riseAt(x, z), { turn: Math.PI - home.way, size: 1, open: 0, pitch: 0, roll: 0, show: 1, bends: none }, (base.long * scale.value) / Math.max(1, far));
        if (far > reach(long) + home.room + (round?.[0] ?? 0) * 2) continue;
        for (const beast of beastsOf(p)) {
          live(beast, world, flow);
          if (beast.show < 0.01) continue;
          // Large ones stand in the grass with their feet. Little ones would drown in it, so they stay on top.
          const floor = ground(beast.x, beast.z) + p.deep, lift = beast.up - Math.min(p.deep, high * 0.2), d = Math.max(0.3, away.set(beast.x, floor + lift + high / 2, beast.z).sub(eye).length()), pixels = (long * (1 + 2 * beast.open) * scale.value) / d;
          if (pixels < GONE || (d > 3 && away.dot(ahead) < -long)) continue;
          drawer.put(kind, beast.x, floor, beast.z, lift, riseAt(beast.x, beast.z), beast, pixels);
          shown.push({ beast, place: p, far: d });
        }
      }
      drawer.end();
    },
    /** The animal at a spot on the screen, in pixels, with so much room for a finger, and how far away it is. */
    under(px: number, py: number, eye: THREE.PerspectiveCamera, width: number, height: number, slack: number): { id: string; far: number } | null {
      let best: { id: string; far: number } | null = null, least = 1;
      for (const { beast, place, far } of shown) {
        const [high, long] = place.life.size, wide = (long * scale.value) / far;
        if (wide < TAPS) continue;
        const v = away.set(beast.x, ground(beast.x, beast.z) + beast.up + high / 2, beast.z).project(eye);
        if (v.z > 1) continue;
        // Little ones need more room than their own size, large ones hardly any.
        const off = Math.hypot((v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py) / (wide / 2 + Math.min(slack, 4 + wide * 0.5));
        if (off < least) { least = off; best = { id: animalOf(place, beast).id, far }; }
      }
      return best;
    },
    /** The animal of these kinds whose home is closest to a spot, and each time another one until all had their turn. */
    next(kinds: readonly string[], x: number, z: number): Animal | null {
      const all = places.filter((p) => kinds.includes(p.kind)), far = ({ at }: Place) => Math.hypot(at.x - x, at.z - z);
      if (!all.length) return null;
      let left = all.filter((p) => !met.includes(p));
      if (!left.length) { met = met.filter((p) => !all.includes(p)); left = all; }
      const best = left.reduce((a, b) => (far(b) < far(a) ? b : a)), beasts = beastsOf(best);
      met.push(best);
      return animalOf(best, beasts.find((b) => b.doing === "rests") ?? beasts[0]);
    },
    /** One that people know already, by its id. */
    find(id: string) { const found = byId(id); return found && animalOf(found.p, found.beast); },
    /** The one that people chose, by its id. It stays where it is until they let it go. */
    get chosen() { return chosen?.id ?? null; },
    choose(id: string | null): Animal | null {
      const found = id === null ? null : byId(id);
      if (chosen) chosen.beast.watched = false;
      chosen = found && { id: id!, beast: found.beast };
      if (found) found.beast.watched = true;
      return found && animalOf(found.p, found.beast);
    },
    /** Those in the last picture. */
    get seen(): readonly Beast[] { return shown.map((s) => s.beast); },
    /** After the graphics chip lost everything. */
    again() { turn++; soonest = 0; drawer = null; for (const t of trash.splice(0)) t.dispose(); group.clear(); wake(); },
    dispose() { gone = true; for (const t of trash) t.dispose(); group.removeFromParent(); },
  };
}
export type Fauna = ReturnType<typeof faunaOf>;
