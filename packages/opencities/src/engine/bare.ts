// Trees without their leaves, on a day of the year: real branches up close, and pictures of the same branches for everything farther away. trees.ts loads this with the first day that a page shows.
import * as THREE from "three";
import { aside } from "./aside.ts";
import { bakeFragment, bakeVertex, bareFragment, bareVertex, FAR, THICK } from "./bare-shaders.ts";
import { type Line, woodOf } from "./bare-wood.ts";
import { SOFT_EDGES } from "./soft-edges.ts";
import { VIEWS } from "./tree-shaders.ts";
import type { Found } from "./trees.ts";

type Uniforms = Record<string, THREE.IUniform>;
/** What trees.ts knows of the trees on one sheet: which picture each kind has, and which of them lose their leaves. */
export type Leafy = { name: string; names: readonly (string | null)[]; kinds: readonly { picture: number }[]; side: number; own: Uniforms };
/** How many pixels wide a picture of a bare tree is. A phone gets smaller ones, because all of them together take 14 MB there. */
const SIDE = { large: 192, small: 128 };
/** Branches that are at most this share of their trunk start inside the wood that a tree always has, which ends in stumps. */
const STUMP = 0.45;

/** The corners of all lines of a tree, two for each spot, and where the ones begin that only a bare tree has. */
export function ribbonsOf(lines: readonly Line[]) {
  const many = lines.reduce((n, { spots }) => n + spots.length, 0), spot = new Int16Array(many * 8), way = new Int8Array(many * 8), own: number[] = [], rest: number[] = [], trunk = lines[0].spots[1][3];
  let v = 0;
  for (const { spots, rank } of lines) spots.forEach(([x, y, z, thick], i) => {
    const [a, b] = [spots[Math.max(i - 1, 0)], spots[Math.min(i + 1, spots.length - 1)]], long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
    for (const side of [-1, 1]) {
      spot.set([x / FAR, y / FAR, z / FAR, thick / THICK].map((n) => Math.round(Math.max(-1, Math.min(1, n)) * 32767)), v * 4);
      way.set([(b[0] - a[0]) / long, (b[1] - a[1]) / long, (b[2] - a[2]) / long, side * Math.max(0.008, Math.min(1, rank))].map((n) => Math.round(n * 127)), v * 4);
      v++;
    }
    if (i < spots.length - 1) (thick < trunk * STUMP ? own : rest).push(v - 2, v - 1, v, v, v - 1, v + 1);
  });
  return { spot, way, index: Uint16Array.from([...rest, ...own]), own: rest.length };
}

/** Everything about bare trees. `most` is how many trees may stand close by. */
export function bareOf({ crowns, defines, small, most, blank }: { crowns: THREE.Object3D; defines: Record<string, unknown>; small: boolean; most: number; /** What trees read instead of their pictures without any. */ blank: THREE.Texture }) {
  const all = new THREE.Group(), side = small ? SIDE.small : SIDE.large, eye = new THREE.Camera();
  type Near = { g: THREE.InstancedBufferGeometry; m: THREE.Mesh; tree: THREE.InstancedBufferAttribute; ground: THREE.InstancedBufferAttribute };
  const families: { own: Uniforms; near: (Near | null)[]; paint: THREE.ShaderMaterial; sheet: THREE.WebGLRenderTarget; trees: { shape: number; g: THREE.InstancedBufferGeometry }[]; /** How many of them have their pictures. */ done: number }[] = [];
  const brush = new THREE.ShaderMaterial({
    vertexShader: bakeVertex, fragmentShader: bakeFragment, uniforms: { uSheet: { value: new THREE.Vector2() }, uShape: { value: 0 }, uPixel: { value: 0 } }, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    // Two twigs in the same pixel cover more of it than one, but never more than all.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
  });
  crowns.add(all);
  return {
    /** How many sheets it knows. */
    many: () => families.length,
    /** Takes in the trees of one sheet. */
    join({ name, names, kinds, own }: Leafy) {
      const wood = woodOf(name as Parameters<typeof woodOf>[0]), shapes = new Map<number, { spot: THREE.BufferAttribute; way: THREE.BufferAttribute; index: THREE.BufferAttribute; own: number }>();
      kinds.forEach(({ picture }, i) => {
        const lines = names[i] && !shapes.has(picture) ? wood[picture] : null;
        if (!lines) return;
        const { spot, way, index, own } = ribbonsOf(lines);
        shapes.set(picture, { spot: new THREE.BufferAttribute(spot, 4, true), way: new THREE.BufferAttribute(way, 4, true), index: new THREE.BufferAttribute(index, 1), own });
      });
      const shape = (picture: number) => { const { spot, way, index } = shapes.get(picture)!, g = new THREE.InstancedBufferGeometry(); g.setAttribute("aSpot", spot); g.setAttribute("aWay", way); g.setIndex(index); return g; };
      const paint = new THREE.ShaderMaterial({ defines: { ...defines, YEAR: 1 }, vertexShader: bareVertex, fragmentShader: bareFragment, uniforms: own, side: THREE.DoubleSide, ...SOFT_EDGES }), across = own.uSheet.value.x as number, down = own.uSheet.value.y as number;
      const near = kinds.map(({ picture }, i) => {
        if (!names[i] || !shapes.has(picture)) return null;
        const g = shape(picture), [tree, ground] = [0, 1].map(() => new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute), m = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(g, paint);
        g.setAttribute("aTree", tree); g.setAttribute("aGround", ground); g.setDrawRange(shapes.get(picture)!.own, Infinity); g.instanceCount = 0;
        m.frustumCulled = false; m.visible = false; m.renderOrder = 11;
        all.add(m);
        return { g, m, tree, ground };
      });
      const sheet = new THREE.WebGLRenderTarget(across * VIEWS * side, down * VIEWS * side, { format: THREE.RedFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
      own.uBare.value = sheet.texture; own.uFiner.value = Math.log2((own.uSide.value as number) / side);
      families.push({ own, near, paint, sheet, trees: [...shapes.keys()].map((picture) => { const g = shape(picture); g.instanceCount = VIEWS * VIEWS; return { shape: picture, g }; }), done: 0 });
    },
    /** Takes the pictures of the next tree that has none, and says whether there was one. */
    shoot(renderer: THREE.WebGLRenderer) {
      const next = families.find(({ trees, done }) => done < trees.length);
      if (!next) return false;
      const { shape, g } = next.trees[next.done], before = renderer.getRenderTarget(), { autoClear } = renderer, color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), m = new THREE.Mesh(g, brush);
      m.frustumCulled = false; brush.uniforms.uSheet.value.copy(next.own.uSheet.value); brush.uniforms.uShape.value = shape; brush.uniforms.uPixel.value = 1.12 / side;
      renderer.setRenderTarget(next.sheet);
      if (!next.done) { renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.setClearColor(color, alpha); }
      renderer.autoClear = false;
      aside(renderer, () => renderer.render(m, eye));
      renderer.autoClear = autoClear; renderer.setRenderTarget(before);
      next.done++;
      return true;
    },
    /** After the graphics chip lost everything. */
    again() { for (const f of families) f.done = 0; },
    /** Puts branches on the trees in the picture, given with the nearest first. */
    from(trees: readonly Found[]) {
      for (const { near } of families) for (const n of near) if (n) n.g.instanceCount = 0;
      for (const [, { family, spots, under }, k] of trees) {
        const n = families[family]?.near[under[k * 4 + 3]];
        if (!n) continue;
        const to = n.g.instanceCount++ * 4;
        for (let i = 0; i < 4; i++) { n.tree.array[to + i] = spots[k * 4 + i]; n.ground.array[to + i] = under[k * 4 + i]; }
      }
      for (const { near } of families) for (const n of near) if (n) { n.m.visible = n.g.instanceCount > 0; if (n.m.visible) for (const a of [n.tree, n.ground]) { a.clearUpdateRanges(); a.addUpdateRange(0, n.g.instanceCount * 4); a.needsUpdate = true; } }
    },
    /** One mesh, so that its shader can be built ahead. */
    sample: () => { const n = families[0]?.near.find(Boolean); return n ? new THREE.Mesh(n.g, n.m.material) : new THREE.Group(); },
    dispose() {
      all.removeFromParent(); brush.dispose();
      for (const { own, near, paint, sheet, trees } of families) { own.uBare.value = blank; for (const o of [paint, sheet, ...trees.map(({ g }) => g), ...near.flatMap((n) => (n ? [n.g] : []))]) o.dispose(); }
    },
  };
}
