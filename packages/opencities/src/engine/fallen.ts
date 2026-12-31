import * as THREE from "three";
import { FALL, FLYING, flyingFragment, flyingVertex, LIE, litterFragment, litterVertex, LONGEST, RINGS, RISE, ROUND } from "./fallen-shaders.ts";
import type { Ground } from "./hills.ts";
import { SOFT_EDGES } from "./soft-edges.ts";
import { KINDS, SPREAD } from "./tree-shaders.ts";
import type { Found, TreeName, Year } from "./trees.ts";
import { DRY_BESIDE_HOUSES, LITTER } from "./turns.ts";

/** One leaf of each kind of tree: how wide it is against its length, how deep its lobes are and how close they follow each other. Young trees may be any kind. */
const FORMS: Record<TreeName, readonly [number, number, number]> = { oak: [0.62, 0.45, 8], lime: [0.82, 0, 0], maple: [1, 0.55, 5], young: [0.6, 0, 0], beech: [0.62, 0, 0], birch: [0.66, 0.12, 14], alder: [0.82, 0, 0], poplar: [0.8, 0, 0], larch: [0.09, 0, 0] };
/** Whether any tree has leaves on the ground on that day, or in the air. After New Year they are the ones of the autumn before. */
const within = ([from, , , until]: typeof LIE | typeof FALL) => ({ day, trees }: Year) => Object.values(trees).some(({ fall }) => [day - fall, day - fall + 365].some((ago) => ago > from - SPREAD && ago < until + SPREAD));
export const lyingOn = within(LIE), fallingOn = within(FALL);

/** How close people come before leaves on the ground show one by one, in meters, and for how many trees in each picture the page looks up the ground around them. */
const CLOSE = 150, STEPS = 150;
/** The spots around a tree where the page knows the ground, with their number: its foot and the two rings. */
const PATCH = { position: new THREE.Float32BufferAttribute([0, 0, 0, ...RINGS.flatMap(([x, y], i) => [x, y, i + 1])], 3), index: RINGS.slice(0, 8).flatMap((_, i) => { const next = (i + 1) % 8; return [0, i + 1, next + 1, i + 1, i + 9, next + 9, i + 1, next + 9, next + 1]; }) };
/** What lies under the trees of one square: the shape for up close, once the page has worked it out, and how many trees it did so far. */
type Bed = { family: number; shadow: THREE.Mesh; mesh: THREE.Mesh; near?: THREE.InstancedBufferGeometry; done: number };

/** Many leaves in one shape, each a square with its number. */
function leaves(many: number) {
  const corner: number[] = [], number: number[] = [], index: number[] = [];
  for (let i = 0; i < many; i++) { corner.push(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0); number.push(i, i, i, i); index.push(...[0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)); }
  return { position: new THREE.Float32BufferAttribute(corner, 3), aNumber: new THREE.Float32BufferAttribute(number, 1), index };
}

/** Leaves that fall in autumn and lie under the trees until spring. It loads with the first day of the year that a page shows. Whatever hides the trees up close hides `crowns`. */
export function fallenOf({ crowns, defines, small, heights }: { crowns: THREE.Object3D; defines: Record<string, number>; small: boolean; /** How high the ground is at a spot, or nothing where all of it is flat. */ heights?: Ground }) {
  // Leaves fall from at most this many trees of a family at once, the nearest ones in the picture.
  const most = small ? 24 : 48, { index, ...shape } = leaves(FLYING), all = { ...defines, YEAR: 1 }, air = new THREE.Group(), drift = { value: [new THREE.Vector2(), new THREE.Vector2()] }, turned = { value: 0 }, wind = new THREE.Vector2();
  /** In the same order as in trees.ts. */
  const families: { names: readonly (TreeName | null)[]; own: Record<string, THREE.IUniform>; /** Its paint from afar and up close. */ litter: readonly THREE.ShaderMaterial[]; g: THREE.InstancedBufferGeometry; tree: THREE.InstancedBufferAttribute; ground: THREE.InstancedBufferAttribute; paint: THREE.ShaderMaterial }[] = [];
  const beds = new Set<Bed>();
  let lies = false;
  air.visible = false; crowns.add(air);
  /** Looks up the ground around a few more trees of a square. */
  const follow = (bed: Bed) => {
    const from = bed.shadow.geometry as THREE.InstancedBufferGeometry, count = from.instanceCount, { aTree, aGround } = from.attributes as Record<string, THREE.InstancedBufferAttribute>;
    if (!bed.near) {
      const g = (bed.near = new THREE.InstancedBufferGeometry());
      g.setAttribute("position", PATCH.position); g.setIndex(PATCH.index); g.setAttribute("aTree", aTree); g.setAttribute("aGround", aGround); g.setAttribute("aRise", new THREE.InstancedBufferAttribute(new Int8Array(count * 16), 16));
      g.instanceCount = count; g.boundingSphere = from.boundingSphere;
      if (!heights) bed.done = count;
    }
    const start = bed.done, end = Math.min(count, start + STEPS), rises = bed.near.attributes.aRise.array;
    for (let k = start; k < end; k++) {
      const x = aTree.getX(k), z = aTree.getY(k), r = aTree.getZ(k) * ROUND, foot = heights!(x, z);
      RINGS.forEach(([east, south], i) => { rises[k * 16 + i] = Math.max(-127, Math.min(127, Math.round((heights!(x + east * r, z + south * r) - foot) * RISE))); });
    }
    bed.done = end;
  };
  return {
    /** Trees that share their pictures, with what their shaders know and what each kind is called, or null for one that stays green. */
    join({ own, names }: { own: Record<string, THREE.IUniform>; names: readonly (TreeName | null)[] }) {
      const uniforms = { ...own, uDrift: drift, uTurned: turned, uForm: { value: Array.from({ length: KINDS }, (_, i) => new THREE.Vector3(...(names[i] ? FORMS[names[i]] : [0, 0, 0]))) } };
      // Mixed with the ground among the solid things, so that whatever stands there covers them.
      const litter = [all, { ...all, CLOSE: 1 }].map((defines) => new THREE.ShaderMaterial({ defines, vertexShader: litterVertex, fragmentShader: litterFragment, uniforms, visible: lies, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...DRY_BESIDE_HOUSES }));
      const g = new THREE.InstancedBufferGeometry(), [tree, ground] = [0, 1].map(() => new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage)), paint = new THREE.ShaderMaterial({ defines: all, vertexShader: flyingVertex, fragmentShader: flyingFragment, uniforms, side: THREE.DoubleSide, ...SOFT_EDGES });
      g.setAttribute("position", shape.position); g.setAttribute("aNumber", shape.aNumber); g.setAttribute("aTree", tree); g.setAttribute("aGround", ground);
      g.setIndex(index); g.instanceCount = 0;
      const flying = new THREE.Mesh(g, paint);
      flying.frustumCulled = false; flying.renderOrder = 11; air.add(flying);
      families.push({ names, own, litter, g, tree, ground, paint });
    },
    /** Lays leaves under the trees of one square. They belong to its shadows, which have the same shape and show just as far. */
    under(family: number, shadow: THREE.Mesh) {
      const { names, litter } = families[family];
      if (!names.some(Boolean)) return;
      const mesh = new THREE.Mesh(shadow.geometry, litter[0]);
      mesh.renderOrder = LITTER; mesh.matrixAutoUpdate = false; shadow.add(mesh);
      beds.add({ family, shadow, mesh, done: 0 });
    },
    /** Lets leaves fall from trees in the picture, given with the nearest first. */
    from(trees: readonly Found[]) {
      for (const { g } of families) g.instanceCount = 0;
      for (const [, { family, spots, under }, k] of trees) {
        const { names, g, tree, ground } = families[family];
        if (g.instanceCount >= most || !names[under[k * 4 + 3]]) continue;
        const to = g.instanceCount++ * 4;
        for (let i = 0; i < 4; i++) { tree.array[to + i] = spots[k * 4 + i]; ground.array[to + i] = under[k * 4 + i]; }
      }
      for (const { tree, ground } of families) tree.needsUpdate = ground.needsUpdate = true;
    },
    /** Shows a day of the year, or with null none. */
    show(year: Year | null) {
      lies = Boolean(year && lyingOn(year)); air.visible = Boolean(year && fallingOn(year));
      for (const m of families.flatMap(({ litter }) => litter)) m.visible = lies;
    },
    /** Lets the leaves on the ground around `eye` follow it and show one by one. It works on the nearest square that isn't done, a few trees in each picture, and says whether there was one. */
    lay(eye: THREE.Vector3) {
      let next: Bed | null = null, away = Infinity;
      for (const bed of beds) {
        const { family, shadow, mesh } = bed, { center, radius } = shadow.geometry.boundingSphere!, far = eye.distanceTo(center);
        // Its trees were taken away.
        if (!shadow.parent) { bed.near?.dispose(); beds.delete(bed); continue; }
        const close = lies && far < radius + CLOSE, ready = close && bed.done === (shadow.geometry as THREE.InstancedBufferGeometry).instanceCount;
        mesh.geometry = ready ? bed.near! : shadow.geometry; mesh.material = families[family].litter[ready ? 1 : 0];
        if (close && !ready && far < away) { next = bed; away = far; }
      }
      if (next) follow(next);
      return Boolean(next);
    },
    /** Takes over the wind that carries the leaves, once all of them have started since it last turned. */
    blow() {
      if (!air.visible) return;
      const { uBreeze, uSway, uTime: { value: now } } = families[0].own, { value: [before, since] } = drift;
      wind.copy(uBreeze.value).setLength(0.55 * uSway.value);
      if (!since.lengthSq()) since.copy(wind);
      if (since.distanceTo(wind) < 0.05 || (now >= turned.value && now < turned.value + LONGEST)) return;
      before.copy(since); since.copy(wind); turned.value = now;
    },
    /** One mesh for each shader, so that they can be built ahead. `trees` is the shape of any square. */
    sample: (trees: THREE.BufferGeometry) => new THREE.Group().add(...families[0].litter.map((m) => new THREE.Mesh(trees, m)), new THREE.Mesh(families[0].g, families[0].paint)),
    dispose() { air.removeFromParent(); for (const { near } of beds) near?.dispose(); for (const { litter, g, paint } of families) for (const o of [g, paint, ...litter]) o.dispose(); },
  };
}
