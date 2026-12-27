import * as THREE from "three";
import { cardFragment, cardShadowFragment, cardShadowVertex, cardVertex, closeTreeFragment, closeTreeVertex, HALF } from "./tree-shaders.ts";

type Uniforms = Record<string, THREE.IUniform>;
/** Trees of one square, sorted into smaller squares so the ones near a person are found quickly. */
type Stand = { spots: Float32Array; under: Float32Array; /** Where each smaller square starts in the list. */ starts: Uint32Array; west: number; north: number; middle: THREE.Vector3; cards: THREE.Mesh; shadow: THREE.Mesh };
export type Planted = { numbers: number[]; cx: number; cz: number };

/** What scripts/art/trees made: the shapes for up close, and pictures of the same trees for everything farther away. A phone gets smaller pictures. */
const made = (conifers: boolean, small: boolean) => Promise.all(conifers
  ? [import("./trees/conifers.ts"), small ? import("./trees/conifers-small.ts") : import("./trees/conifers-large.ts")] as const
  : [import("./trees/broadleaf.ts"), small ? import("./trees/broadleaf-small.ts") : import("./trees/broadleaf-large.ts")] as const);
type Shape = { cards: number; corners: number; index: number; bark: readonly number[]; wide: number };

const painting = async (url: string, wrap: THREE.Wrapping = THREE.ClampToEdgeWrapping) => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return Object.assign(new THREE.Texture(image), { wrapS: wrap, wrapT: wrap, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, premultiplyAlpha: false, colorSpace: THREE.NoColorSpace, needsUpdate: true });
};
const FINE = 16;
/** How far the camera may move before the nearest trees are looked up again, in meters. */
const SLACK = 5;

/** How many spots in each direction know how much light reaches them, inside a tree that is 1 tall. */
const LIT = 16;

/** The branches and leaves of every shape, unpacked, and the light inside the crowns. A card is a flat square with a picture of a bough on it. */
function unpack(shapes: readonly Shape[], text: string) {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0)), view = new DataView(bytes.buffer), inside = new Uint8Array(shapes.length * LIT ** 3 * 4);
  let from = 0;
  const short = (at: number) => view.getInt16(at, true) / 25000, tiny = (at: number) => view.getInt8(at) / 127;
  const trees = shapes.map(({ cards, corners, index }, kind) => {
    const position: number[] = [], normal: number[] = [], sheet: number[] = [], feet: number[] = [], faces: number[] = [];
    for (let i = 0; i < cards; i++, from += 12) {
      const foot = [0, 2, 4].map((o) => short(from + o)), side = [6, 7, 8].map((o) => tiny(from + o) / 4), up = [9, 10, 11].map((o) => tiny(from + o) / 4), first = position.length / 3;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        position.push(...foot.map((p, k) => p + side[k] * (u - 0.5) + up[k] * v));
        normal.push(0, 1, 0);
        sheet.push((kind + 0.005 + u * 0.99) / shapes.length, ((i % 2) + 0.005 + v * 0.99) / 2, 1 + ((i * 0.618) % 1));
        feet.push(...foot);
      }
      faces.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    const base = position.length / 3;
    for (let i = 0; i < corners; i++, from += 9) {
      position.push(short(from), short(from + 2), short(from + 4));
      normal.push(tiny(from + 6), tiny(from + 7), tiny(from + 8));
      sheet.push(0, 0, 0);
      feet.push(...position.slice(-3));
    }
    for (let i = 0; i < index; i++, from += 2) faces.push(base + view.getUint16(from, true));
    inside.set(bytes.subarray(from, (from += LIT ** 3 * 4)), kind * LIT ** 3 * 4);
    return { position: new THREE.Float32BufferAttribute(position, 3), normal: new THREE.Float32BufferAttribute(normal, 3), aLeaf: new THREE.Float32BufferAttribute(sheet, 3), aFoot: new THREE.Float32BufferAttribute(feet, 3), index: new THREE.Uint16BufferAttribute(faces, 1) };
  });
  // The grids of all shapes stand one above the other.
  return { trees, inside: Object.assign(new THREE.Data3DTexture(inside, LIT, LIT, LIT * shapes.length), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true }) };
}

/** Trees that show their branches and leaves up close, and a picture of the same tree from farther away. Each picture is two triangles, so a whole forest costs less than one detailed landmark. */
export async function treeKit({ scene, light, uniforms, defines, grown, conifers = false, small, scale, shadowOf }: { scene: THREE.Scene; light: Uniforms; uniforms: Uniforms; defines: Record<string, number>; grown: THREE.IUniform<number>; conifers?: boolean; small: boolean; /** How many pixels something 1 m wide takes from 1 m away. */ scale: THREE.IUniform<number>; shadowOf: (vertexShader: string, geometry: THREE.BufferGeometry, fragmentShader?: string, uniforms?: Uniforms) => THREE.Mesh }) {
  const [{ SHAPES, BYTES, BOUGHS, BARK }, { SIDE: side, COLOR, LIGHT }] = await made(conifers, small);
  const { trees: shapes, inside } = unpack(SHAPES, BYTES), [boughs, bark, trees, lit] = await Promise.all([painting(BOUGHS), painting(BARK, THREE.RepeatWrapping), painting(COLOR), painting(LIGHT)]), pictures = [boughs, bark, trees, lit, inside];
  boughs.anisotropy = 4;
  const fill = <T,>(list: T[], count: number, rest: T) => Array.from({ length: count }, (_, i) => list[i] ?? rest);
  const close = { value: 0 }, own: Uniforms = {
    ...light, ...uniforms, uGrown: grown, uClose: close, uScale: scale, uSide: { value: side }, uTrees: { value: trees }, uLit: { value: lit }, uBoughs: { value: boughs }, uBarkPicture: { value: bark }, uInside: { value: inside }, uKinds: { value: SHAPES.length },
    uSheet: { value: new THREE.Vector2(2, Math.ceil(shapes.length / 2)) }, uWide: { value: fill(SHAPES.map((s) => s.wide), 4, 0) }, uBark: { value: fill(SHAPES.map((s) => new THREE.Vector3(...s.bark)), 4, new THREE.Vector3()) },
  };
  // Edges of leaves are shared out over a pixel's samples. The picture itself stays opaque.
  const solid = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
  const cardPaint = new THREE.ShaderMaterial({ defines, vertexShader: cardVertex, fragmentShader: cardFragment, uniforms: own, ...solid });
  const closePaint = new THREE.ShaderMaterial({ defines, vertexShader: closeTreeVertex, fragmentShader: closeTreeFragment, uniforms: own, side: THREE.DoubleSide, ...solid });
  const card = new THREE.PlaneGeometry(2, 2);

  /** Up close: at most this many trees with real leaves, shared by all shapes. */
  const most = small ? 220 : 420, stands = new Set<Stand>();
  const near = shapes.map((shape) => {
    const g = new THREE.InstancedBufferGeometry(), tree = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), ground = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
    for (const name of ["position", "normal", "aLeaf", "aFoot"] as const) g.setAttribute(name, shape[name]);
    g.setIndex(shape.index);
    for (const a of [tree, ground]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("aTree", tree); g.setAttribute("aGround", ground);
    g.instanceCount = 0;
    const m = new THREE.Mesh(g, closePaint);
    m.frustumCulled = false; m.visible = false; m.renderOrder = 11;
    scene.add(m);
    return { g, m, tree, ground };
  });

  /** A tree's shape. Small ones are young trees with leaves almost to the ground. */
  const shapeOf = (tall: number, variation: number) => {
    const pick = (variation * 7.77) % 1;
    if (conifers) return pick < 0.7 ? 0 : 1;
    return tall < 5.5 ? 3 : pick < 0.42 ? 0 : pick < 0.74 ? 1 : 2;
  };

  const plant = ({ numbers, cx, cz }: Planted, cell: number, radius: number, middle: number, feet: (x: number, z: number, tall: number) => [number, number, number]) => {
    const count = numbers.length / 4, west = cx - cell / 2, north = cz - cell / 2, step = cell / FINE, inOf = (v: number, from: number) => Math.min(FINE - 1, Math.max(0, Math.floor((v - from) / step)));
    const where = Uint16Array.from({ length: count }, (_, i) => inOf(numbers[i * 4 + 1], north) * FINE + inOf(numbers[i * 4], west)), order = Uint32Array.from({ length: count }, (_, i) => i).sort((a, b) => where[a] - where[b]);
    const spots = new Float32Array(count * 4), under = new Float32Array(count * 4), starts = new Uint32Array(FINE * FINE + 1);
    order.forEach((i, k) => {
      const [x, z, tall, variation] = numbers.slice(i * 4, i * 4 + 4);
      spots.set([x, z, tall, variation], k * 4);
      under.set([...feet(x, z, tall), shapeOf(tall, variation)], k * 4);
      starts[where[i] + 1] = k + 1;
    });
    for (let i = 1; i < starts.length; i++) starts[i] = Math.max(starts[i], starts[i - 1]);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", card.attributes.position); g.setIndex(card.index);
    g.setAttribute("aTree", new THREE.InstancedBufferAttribute(spots, 4)); g.setAttribute("aGround", new THREE.InstancedBufferAttribute(under, 4));
    g.instanceCount = count;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, middle, cz), radius);
    const cards = new THREE.Mesh(g, cardPaint), shadow = shadowOf(cardShadowVertex, g, cardShadowFragment, { uTrees: own.uTrees, uSheet: own.uSheet, uWide: own.uWide });
    cards.renderOrder = 11;
    scene.add(cards);
    const stand: Stand = { spots, under, starts, west, north, middle: new THREE.Vector3(cx, middle, cz), cards, shadow };
    stands.add(stand);
    last.set(NaN, NaN, NaN);
    return () => { stands.delete(stand); scene.remove(cards, shadow); g.dispose(); for (const m of [shadow.material].flat()) m.dispose(); last.set(NaN, NaN, NaN); };
  };

  const last = new THREE.Vector3(NaN, NaN, NaN);
  let lastMost = 0, goal = 0, end = 0, then = 0;
  /** Finds the trees that get real leaves, whenever the camera has moved a few steps. */
  const gather = (eye: THREE.Vector3, limit: number) => {
    if (limit === lastMost && last.distanceTo(eye) < SLACK) return;
    last.copy(eye); lastMost = limit;
    // A picture may be drawn a little larger than it was taken. Closer than that, a tree needs its leaves.
    const want = Math.min(small ? 11 : 12, scale.value / (side * 0.95)), reach = want * 40 + SLACK, found: [number, Stand, number][] = [];
    for (const s of stands) {
      const step = (s.middle.x - s.west) * 2 / FINE;
      if (eye.x < s.west - reach || eye.z < s.north - reach || eye.x > s.west + step * FINE + reach || eye.z > s.north + step * FINE + reach) continue;
      for (let j = Math.max(0, Math.floor((eye.z - reach - s.north) / step)); j <= Math.min(FINE - 1, Math.floor((eye.z + reach - s.north) / step)); j++) for (let i = Math.max(0, Math.floor((eye.x - reach - s.west) / step)); i <= Math.min(FINE - 1, Math.floor((eye.x + reach - s.west) / step)); i++) {
        for (let k = s.starts[j * FINE + i]; k < s.starts[j * FINE + i + 1]; k++) {
          const tall = s.spots[k * 4 + 2], away = Math.hypot(s.spots[k * 4] - eye.x, s.under[k * 4] + tall / 2 - eye.y, s.spots[k * 4 + 1] - eye.z), times = Math.max(0, away - SLACK) / tall;
          if (times < want) found.push([times, s, k]);
        }
      }
    }
    found.sort((a, b) => a[0] - b[0]);
    // In a wood, more or fewer trees fit in from step to step. The border between leaves and pictures follows slowly, and never beyond the last tree that has leaves.
    end = found.length > limit ? found[limit][0] : want; goal = found.length > limit * 0.85 ? Math.min(end, found[Math.floor(limit * 0.85)][0]) : want;
    const counts = near.map(() => 0);
    for (const [, s, k] of found.slice(0, limit)) {
      const kind = s.under[k * 4 + 3], to = counts[kind]++ * 4;
      near[kind].tree.array.set(s.spots.subarray(k * 4, k * 4 + 4), to);
      near[kind].ground.array.set(s.under.subarray(k * 4, k * 4 + 4), to);
    }
    near.forEach(({ g, m, tree, ground }, i) => {
      g.instanceCount = counts[i]; m.visible = counts[i] > 0;
      for (const a of [tree, ground]) { a.clearUpdateRanges(); a.addUpdateRange(0, counts[i] * 4); a.needsUpdate = true; }
    });
  };

  return {
    /** Hands the pictures to the graphics chip before the first tree is drawn. */
    ready: (renderer: THREE.WebGLRenderer) => pictures.forEach((p) => renderer.initTexture(p)),
    plant,
    /** How many trees have real leaves now. */
    status: () => ({ close: near.reduce((n, { g }) => n + g.instanceCount, 0), squares: stands.size }),
    follow(eye: THREE.Vector3, far: number, shade: number, worn: boolean) {
      gather(eye, worn ? 60 : most);
      const now = performance.now(), passed = Math.min(now - then, 100); then = now;
      close.value = Math.min(end, close.value ? close.value + (goal - close.value) * (1 - Math.exp(-passed / 500)) : goal);
      for (const s of stands) { const away = eye.distanceTo(s.middle); s.cards.visible = away < far; s.shadow.visible = away < shade; }
    },
    dispose() {
      for (const o of [...pictures, cardPaint, closePaint, card, ...near.map(({ g }) => g)]) o.dispose();
    },
  };
}
