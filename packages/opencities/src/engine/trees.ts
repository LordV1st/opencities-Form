import * as THREE from "three";
import { aside } from "./aside.ts";
import { BYTES, LEAVES, SHAPES } from "./tree-shapes.ts";
import { cardFragment, cardShadowFragment, cardShadowVertex, cardVertex, closeTreeFragment, closeTreeVertex, HALF, layFragment, layVertex, snapFragment, snapVertex, VIEWS } from "./tree-shaders.ts";

type Uniforms = Record<string, THREE.IUniform>;
/** Trees of one square, sorted into smaller squares so the ones near a person are found quickly. */
type Stand = { spots: Float32Array; under: Float32Array; /** Where each smaller square starts in the list. */ starts: Uint32Array; west: number; north: number; middle: THREE.Vector3; cards: THREE.Mesh; shadow: THREE.Mesh };
export type Planted = { numbers: number[]; cx: number; cz: number };

/** Shapes of a place's trees: round crowns, or pines and firs. */
const ROUND = [0, 1, 2, 3], NEEDLES = [4, 5];
const FINE = 16;
/** How far the camera may move before the nearest trees are looked up again, in meters. */
const SLACK = 5;

/** The branches and leaves of one shape, unpacked. A card of leaves is a flat square with a bunch of leaves on it. */
function unpack() {
  const bytes = Uint8Array.from(atob(BYTES), (c) => c.charCodeAt(0)), view = new DataView(bytes.buffer), n = new THREE.Vector3(), c = new THREE.Vector3();
  let from = 0;
  const short = (at: number) => view.getInt16(at, true) / 25000, tiny = (at: number) => view.getInt8(at) / 127;
  return SHAPES.map(({ leaf, cards, corners, index }) => {
    const position: number[] = [], normal: number[] = [], sheet: number[] = [], faces: number[] = [];
    for (let i = 0; i < cards; i++, from += 16) {
      const foot = [0, 2, 4].map((o) => short(from + o)), side = [6, 7, 8].map((o) => tiny(from + o) / 4), up = [9, 10, 11].map((o) => tiny(from + o) / 4), out = [12, 13, 14].map((o) => tiny(from + o)), open = view.getUint8(from + 15) / 255, first = position.length / 3;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const off = [0, 1, 2].map((k) => side[k] * (u - 0.5) + up[k] * (v - 0.5));
        position.push(...[0, 1, 2].map((k) => foot[k] + off[k] + up[k] * 0.5));
        // Light bends around each card as around a small ball, so a crown looks full and not like paper.
        n.set(out[0], out[1], out[2]).add(c.set(off[0], off[1], off[2]).multiplyScalar(6)).normalize();
        normal.push(n.x, n.y, n.z);
        sheet.push((leaf + 0.01 + u * 0.98) / 3, 0.01 + v * 0.98, open, 1);
      }
      faces.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    const base = position.length / 3;
    for (let i = 0; i < corners; i++) {
      const at = from + i * 9, y = short(at + 2);
      position.push(short(at), y, short(at + 4));
      normal.push(tiny(at + 6), tiny(at + 7), tiny(at + 8));
      sheet.push(0, 0, 0.95 - 0.5 * Math.min(1, Math.max(0, (y - 0.2) / 0.4)), 0);
    }
    from += corners * 9;
    for (let i = 0; i < index; i++) faces.push(base + view.getUint16(from + i * 2, true));
    from += index * 2;
    return { position: new THREE.Float32BufferAttribute(position, 3), normal: new THREE.Float32BufferAttribute(normal, 3), aLeaf: new THREE.Float32BufferAttribute(sheet, 4), index: new THREE.Uint16BufferAttribute(faces, 1) };
  });
}

/** Trees that show their branches and leaves up close, and a picture of the same shape from farther away. Each picture is two triangles, so a whole forest costs less than one detailed landmark. */
export async function treeKit({ scene, light, uniforms, defines, grown, conifers = false, small, scale, shadowOf }: { scene: THREE.Scene; light: Uniforms; uniforms: Uniforms; defines: Record<string, number>; grown: THREE.IUniform<number>; conifers?: boolean; small: boolean; /** How many pixels something 1 m wide takes from 1 m away. */ scale: THREE.IUniform<number>; shadowOf: (vertexShader: string, geometry: THREE.BufferGeometry, fragmentShader?: string, uniforms?: Uniforms) => THREE.Mesh }) {
  const image = new Image();
  image.src = LEAVES;
  await image.decode();
  const leaves = new THREE.Texture(image);
  Object.assign(leaves, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4, premultiplyAlpha: false, colorSpace: THREE.NoColorSpace, needsUpdate: true });

  const kinds = conifers ? NEEDLES : ROUND, all = unpack(), shapes = kinds.map((k) => all[k]), wide = [...kinds.map((k) => Math.min(HALF, SHAPES[k].wide + 0.09)), 0, 0, 0, 0].slice(0, 6);
  // A trial: pictures made in Blender instead of the viewer's own.
  const trial = (globalThis as { treePictures?: { folder: string; side: number; wide: number[]; tint: number[] } }).treePictures;
  const load = async (name: string) => { const i = new Image(); i.src = `${trial!.folder}/${name}.webp`; await i.decode(); const t = new THREE.Texture(i); Object.assign(t, { flipY: true, premultiplyAlpha: false, colorSpace: THREE.NoColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, needsUpdate: true }); return t; };
  const painted = trial ? await Promise.all([load("farbe"), load("licht")]) : null;
  if (trial) wide.splice(0, 4, ...trial.wide);
  const side = trial?.side ?? (small ? 128 : 192), across = Math.min(2, kinds.length), down = Math.ceil(kinds.length / 2), size = side * VIEWS;
  const sheet = new THREE.WebGLRenderTarget(size * across, size * down, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const close = { value: 0 }, own: Uniforms = { ...light, ...uniforms, uGrown: grown, uClose: close, uScale: scale, uSide: { value: side }, uTrees: { value: painted?.[0] ?? sheet.texture }, uLit: { value: painted?.[1] ?? null }, uTint: { value: new THREE.Vector4(...(trial?.tint ?? [1, 1, 1, 1])) }, uLeaves: { value: leaves }, uSheet: { value: new THREE.Vector2(across, down) }, uWide: { value: wide } };
  // Edges of leaves are shared out over a pixel's samples. The picture itself stays opaque.
  const solid = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
  const cardPaint = new THREE.ShaderMaterial({ defines: trial ? { ...defines, PAINTED: 1 } : defines, vertexShader: cardVertex, fragmentShader: cardFragment, uniforms: own, ...solid });
  const closePaint = new THREE.ShaderMaterial({ defines, vertexShader: closeTreeVertex, fragmentShader: closeTreeFragment, uniforms: own, side: THREE.DoubleSide, ...solid });
  const card = new THREE.PlaneGeometry(2, 2);

  /** Up close: at most this many trees with real leaves, shared by all shapes. */
  const most = trial ? 0 : small ? 150 : 420, stands = new Set<Stand>();
  const near = shapes.map((shape) => {
    const g = new THREE.InstancedBufferGeometry(), tree = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), ground = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
    for (const name of ["position", "normal", "aLeaf"] as const) g.setAttribute(name, shape[name]);
    g.setIndex(shape.index);
    for (const a of [tree, ground]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("aTree", tree); g.setAttribute("aGround", ground);
    g.instanceCount = 0;
    const m = new THREE.Mesh(g, closePaint);
    m.frustumCulled = false; m.visible = false; m.renderOrder = 11;
    scene.add(m);
    return { g, m, tree, ground };
  });

  let taken = false;
  /** Takes the pictures. This runs once, and again after the graphics chip lost them. */
  const snap = (renderer: THREE.WebGLRenderer) => {
    if (trial) { taken = true; return; }
    const big = new THREE.WebGLRenderTarget(size * 2, size * 2, { depthBuffer: true }), eye = new THREE.Camera(), before = renderer.getRenderTarget(), color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), auto = renderer.autoClear;
    const paint = new THREE.ShaderMaterial({ vertexShader: snapVertex, fragmentShader: snapFragment, uniforms: { uLeaves: own.uLeaves, uSheet: own.uSheet }, side: THREE.DoubleSide });
    const lay = new THREE.ShaderMaterial({ vertexShader: layVertex, fragmentShader: layFragment, uniforms: { uBig: { value: big.texture }, uSpot: { value: new THREE.Vector4(0, 0, across, down) } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const cells = new THREE.InstancedBufferAttribute(Float32Array.from({ length: VIEWS * VIEWS * 2 }, (_, i) => (i % 2 ? Math.floor(i / 2 / VIEWS) : (i >> 1) % VIEWS)), 2), page = new THREE.PlaneGeometry(1, 1);
    aside(renderer, () => {
      renderer.autoClear = false;
      renderer.setClearColor(0x000000, 0);
      shapes.forEach((shape, k) => {
        const g = new THREE.InstancedBufferGeometry(), views = new THREE.Scene(), flat = new THREE.Scene();
        for (const name of ["position", "normal", "aLeaf"] as const) g.setAttribute(name, shape[name]);
        g.setIndex(shape.index); g.setAttribute("aCell", cells); g.instanceCount = VIEWS * VIEWS;
        const m = new THREE.Mesh(g, paint), q = new THREE.Mesh(page, lay);
        m.frustumCulled = q.frustumCulled = false;
        views.add(m); flat.add(q);
        renderer.setRenderTarget(big); renderer.clear(); renderer.render(views, eye);
        lay.uniforms.uSpot.value.set(k % across, Math.floor(k / across), across, down);
        // The smaller copies are made when the last one lies on the sheet.
        sheet.texture.generateMipmaps = k === shapes.length - 1;
        renderer.setRenderTarget(sheet); renderer.render(flat, eye);
      });
    });
    renderer.setRenderTarget(before); renderer.setClearColor(color, alpha); renderer.autoClear = auto;
    for (const o of [big, paint, lay, page]) o.dispose();
    taken = true;
  };

  /** A tree's shape. Small ones are young trees with leaves almost to the ground. */
  const shapeOf = (tall: number, variation: number) => {
    const pick = (variation * 7.77) % 1;
    if (conifers) return pick < 0.7 ? 0 : 1;
    return tall < 5.5 ? 3 : pick < 0.42 ? 0 : pick < 0.74 ? 1 : 2;
  };

  const plant = ({ numbers, cx, cz }: Planted, cell: number, radius: number, middle: number, feet: (x: number, z: number) => [number, number, number]) => {
    const count = numbers.length / 4, west = cx - cell / 2, north = cz - cell / 2, step = cell / FINE, inOf = (v: number, from: number) => Math.min(FINE - 1, Math.max(0, Math.floor((v - from) / step)));
    const where = Uint16Array.from({ length: count }, (_, i) => inOf(numbers[i * 4 + 1], north) * FINE + inOf(numbers[i * 4], west)), order = Uint32Array.from({ length: count }, (_, i) => i).sort((a, b) => where[a] - where[b]);
    const spots = new Float32Array(count * 4), under = new Float32Array(count * 4), starts = new Uint32Array(FINE * FINE + 1);
    order.forEach((i, k) => {
      const [x, z, tall, variation] = numbers.slice(i * 4, i * 4 + 4);
      spots.set([x, z, tall, variation], k * 4);
      under.set([...feet(x, z), shapeOf(tall, variation)], k * 4);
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
  let lastMost = 0;
  /** Finds the trees that get real leaves, whenever the camera has moved a few steps. */
  const gather = (eye: THREE.Vector3, limit: number) => {
    if (limit === lastMost && last.distanceTo(eye) < SLACK) return;
    last.copy(eye); lastMost = limit;
    // A picture may be drawn up to 1.6 times larger than it was taken. Closer than that, a tree needs its leaves.
    const want = Math.min(small ? 9 : 11, scale.value / (side * 1.6)), reach = want * 40 + SLACK, found: [number, Stand, number][] = [];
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
    close.value = trial ? 0 : found.length > limit ? found[limit][0] : want;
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
    snap,
    plant,
    /** How many trees have real leaves now. */
    status: () => ({ close: near.reduce((n, { g }) => n + g.instanceCount, 0), squares: stands.size }),
    follow(eye: THREE.Vector3, far: number, shade: number, worn: boolean) {
      if (!taken) return;
      gather(eye, worn ? 60 : most);
      for (const s of stands) { const away = eye.distanceTo(s.middle); s.cards.visible = away < far; s.shadow.visible = away < shade; }
    },
    dispose() {
      for (const o of [leaves, sheet, cardPaint, closePaint, card, ...near.map(({ g }) => g)]) o.dispose();
    },
  };
}
