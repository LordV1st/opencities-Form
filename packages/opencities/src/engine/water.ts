import * as THREE from "three";
import type { Ask } from "./helper.ts";
import type { Deck, Ground } from "./hills.ts";
import { terrainFragment, terrainVertex } from "./shaders.ts";
import { holeFragment, holeVertex, mirrorFragment, mirrorVertex, plantFragment, plantVertex, solidFragment, solidVertex, surfaceFragment, surfaceVertex } from "./water-shaders.ts";
import { FAR, type Grid, type Growth, luck, mirroredTrees, shape, type Shape, type Sheet, type Sown, waterPieces, type WaterSquare, WIDE } from "./water-pieces.ts";
import { LEVEL, WAVES, wavePicture } from "./water-waves.ts";
import { dug, readWater, type sentWater, type WaterFile, waterFrom } from "./water-shapes.ts";
export { mended, type WaterFile } from "./water-shapes.ts";

type Uniforms = Record<string, THREE.IUniform>;
/** How long new pieces may hold up one picture, in milliseconds, and the first one. */
const PAUSE = 4, START = 70;
/** How many pieces the helper is asked for at a time. More would only get old while people move on. */
const ASKED = 4;
/** The order in which it is drawn, right after the ground. */
const ORDER = 5;

/** One plant or stone of each kind, a meter high or wide. */
function growth(): Record<Growth, THREE.BufferGeometry> {
  const reed = shape({ position: 3, normal: 3 }), pad = shape({ position: 3, normal: 3 }), stone = new THREE.IcosahedronGeometry(1, 1), tuft = shape({ position: 3, normal: 3 });
  const blade = (out: Shape, x: number, z: number, high: number, wide: number, turn: number, lean: number) => {
    const c = Math.cos(turn), s = Math.sin(turn), n = [s, 0.35, -c], at = (u: number, y: number) => [x + c * u + s * lean * y * y, y * high, z + s * u - c * lean * y * y];
    const k = out.add({ position: at(-wide, 0), normal: n });
    for (const q of [at(wide, 0), at(-wide * 0.8, 0.55), at(wide * 0.8, 0.55), at(0, 1)]) out.add({ position: q, normal: n });
    out.index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4);
  };
  for (let i = 0; i < 11; i++) { const t = i * 2.4, r = 0.05 + 0.030 * i; blade(reed, Math.cos(t) * r, Math.sin(t) * r, 0.62 + 0.38 * luck(i, 3), 0.014 + 0.006 * luck(i, 5), t * 1.7, 0.16 * (luck(i, 7) - 0.3)); }
  for (let i = 0; i < 9; i++) { const t = i * 2.4; blade(tuft, Math.cos(t) * 0.08 * (i % 3), Math.sin(t) * 0.08 * (i % 3), 0.6 + 0.4 * luck(i, 9), 0.03, t, 0.55 + 0.3 * luck(i, 11)); }
  const mid = pad.add({ position: [0, 0.02, 0], normal: [0, 1, 0] });
  for (let i = 0; i <= 11; i++) { const t = 0.28 + (i / 11) * (Math.PI * 2 - 0.56); pad.add({ position: [Math.cos(t), 0.02 + 0.02 * (i % 2), Math.sin(t)], normal: [0, 1, 0] }); if (i) pad.index.push(mid, mid + i + 1, mid + i); }
  const flower = shape({ position: 3, normal: 3 });
  for (const [count, far, up, off] of [[8, 1, 0.45, 0], [7, 0.66, 0.8, 0.4]]) for (let i = 0; i < count; i++) { const t = off + (i / count) * Math.PI * 2, at = (u: number, r: number, y: number) => [Math.cos(t + u) * r, y, Math.sin(t + u) * r], n = [Math.cos(t) * 0.3, 0.95, Math.sin(t) * 0.3], k = flower.add({ position: at(0, 0.08, 0.1), normal: n }); for (const q of [at(0.32, far * 0.6, up * 0.55), at(0, far, up), at(-0.32, far * 0.6, up * 0.55)]) flower.add({ position: q, normal: n }); flower.index.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  stone.scale(1, 0.55, 0.8);
  return { reed: reed.done()!, tuft: tuft.done()!, pad: pad.done()!, flower: flower.done()!, stone };
}
/** What the page's helper made of the water, the squares of its `waterPieces`, and how to ask it for what is on them. */
export type WaterHelp = { ask: Ask; water: ReturnType<typeof sentWater>; squares: WaterSquare[] };

/** Streams, ponds and lakes with real beds. They need ground that isn't flat. `paint` is the material of the ground, which the banks wear too. */
export function buildWater({ file, land, grid, decks, uniforms, defines, paint, small, time, help }: { file: WaterFile; land: Ground; grid: Grid; decks: Deck[]; uniforms: Uniforms; defines: Record<string, number>; /** The material of the hills, once there is one. */ paint: () => THREE.ShaderMaterial; small: boolean; time: { value: number }; help?: WaterHelp | null }) {
  let ask = help?.ask ?? null;
  const water = help ? waterFrom(help.water) : readWater(file, land), ground = dug(land, water), group = new THREE.Group();
  group.matrixAutoUpdate = false;

  const stencil = (ref: number, func: THREE.StencilFunc, pass: THREE.StencilOp, mask = 0xff) => ({ stencilWrite: true, stencilRef: ref, stencilFunc: func, stencilZPass: pass, stencilFuncMask: mask });
  const hole = (lift: number, more: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({ vertexShader: holeVertex, fragmentShader: holeFragment, uniforms: { uLift: { value: lift } }, colorWrite: false, depthWrite: false, side: THREE.DoubleSide, ...more });
  const waves = Object.assign(new THREE.DataTexture(Uint8Array.from({ length: WAVES * WAVES * 4 }, (_, i) => LEVEL[i % 4]), WAVES, WAVES), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: small ? 2 : 8, needsUpdate: true });
  const skin = { ...uniforms, uTime: time, uWaves: { value: waves } };
  // Laid over what is there. The picture itself stays solid, or the page would shine through the water.
  const sheer = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
  const materials = {
    mark: hole(2.5, stencil(2, THREE.AlwaysStencilFunc, THREE.ReplaceStencilOp)),
    keep: hole(4, stencil(0, THREE.AlwaysStencilFunc, THREE.ReplaceStencilOp)),
    far: hole(0, { ...stencil(2, THREE.EqualStencilFunc, THREE.KeepStencilOp), defines: { FAR: 1 }, depthWrite: true, depthFunc: THREE.AlwaysDepth }),
    solid: new THREE.ShaderMaterial({ defines, vertexShader: solidVertex, fragmentShader: solidFragment, uniforms: skin, side: THREE.DoubleSide, ...stencil(2, THREE.EqualStencilFunc, THREE.KeepStencilOp) }),
    rail: new THREE.ShaderMaterial({ defines, vertexShader: solidVertex, fragmentShader: solidFragment, uniforms: skin, side: THREE.DoubleSide }),
    // The surface marks itself with a 3, where trees can be mirrored.
    surface: new THREE.ShaderMaterial({ defines: { ...defines, ...(small && { SMALL: 1 }) }, vertexShader: surfaceVertex, fragmentShader: surfaceFragment, uniforms: skin, side: THREE.DoubleSide, ...sheer, ...stencil(3, THREE.EqualStencilFunc, THREE.ReplaceStencilOp, 2) }),
    mirror: new THREE.ShaderMaterial({ defines: { SMALL: 1 }, vertexShader: mirrorVertex, fragmentShader: mirrorFragment, uniforms: skin, side: THREE.DoubleSide, depthTest: false, depthWrite: false, ...sheer, ...stencil(3, THREE.EqualStencilFunc, THREE.KeepStencilOp) }),
    plant: new THREE.ShaderMaterial({ defines, vertexShader: plantVertex, fragmentShader: plantFragment, uniforms: { ...skin, uReach: { value: FAR.plants[small ? 1 : 0] } }, side: THREE.DoubleSide }),
  };
  let bank: THREE.ShaderMaterial | null = null;
  const bankOf = () => (bank ??= (() => { const p = paint(); return new THREE.ShaderMaterial({ defines: { ...p.defines, BANK: 1 }, vertexShader: terrainVertex, fragmentShader: terrainFragment, uniforms: p.uniforms, side: THREE.DoubleSide, ...stencil(2, THREE.EqualStencilFunc, THREE.KeepStencilOp) }); })());
  const owned: { dispose: () => void }[] = [waves, ...Object.values(materials)];
  const show = (geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial, order: number) => {
    const m = new THREE.Mesh(geometry, material);
    m.renderOrder = ORDER + order;
    m.matrixAutoUpdate = false;
    group.add(m);
    owned.push(geometry);
    return m;
  };
  const wear = ({ shape, coats }: Sheet) => coats.map(([coat, order]) => show(shape, coat === "bank" ? bankOf() : materials[coat], order));
  let seeds: ReturnType<typeof growth> | null = null;
  const plant = ({ what, spots, kinds, colors }: Sown, { x, z, size }: { x: number; z: number; size: number }) => {
    if (!seeds) { seeds = growth(); owned.push(...Object.values(seeds)); }
    const g = new THREE.InstancedBufferGeometry(), s = seeds[what];
    g.setIndex(s.index);
    for (const n of ["position", "normal"]) g.setAttribute(n, s.attributes[n]);
    g.setAttribute("aSpot", new THREE.InstancedBufferAttribute(spots, 4));
    g.setAttribute("aKind", new THREE.InstancedBufferAttribute(kinds, 4));
    g.setAttribute("aColor", new THREE.InstancedBufferAttribute(colors, 3));
    g.instanceCount = spots.length / 4;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, land(x, z), z), size * 0.85);
    return show(g, materials.plant, 5.5);
  };

  let own: ReturnType<typeof waterPieces> | null = null;
  /** The pieces as the page makes them. With a helper, it does so only when that fails. */
  const ours = () => (own ??= waterPieces({ water, land, ground, grid, decks, small }));
  const pieces = (help?.squares ?? ours()).map(({ x, z, size, reach }, nth) => ({ x, z, size, reach, nth, made: null as THREE.Object3D[] | null }));
  type Piece = (typeof pieces)[number];
  const put = (piece: Piece, all: (Sheet | Sown)[]) => { piece.made = all.flatMap((one) => ("what" in one ? [plant(one, piece)] : wear(one))); };
  let mirrored = false, mirroring = false, waving = true, growing = false, first = true, closed = false;
  const wave = async () => {
    const picture = (ask && (await ask("waves"))) ?? wavePicture();
    waving = false;
    if (closed) return;
    waves.image.data = picture;
    waves.needsUpdate = true;
  };
  void wave();
  const asked = new Set<Piece>();
  /** Asks the helper. Without an answer, the page makes everything from here on, and what still comes is too late. */
  const fetched = async (piece: Piece) => {
    asked.add(piece);
    const all = await ask!("water", piece.nth);
    asked.delete(piece);
    if (closed || !ask) return;
    if (all) put(piece, all); else ask = null;
  };
  const reflect = async (trees: Int16Array) => {
    const all = (ask && (await ask("mirrored", trees))) ?? mirroredTrees(water.lakes, ground, trees);
    mirroring = false;
    if (closed) return;
    const quad = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0);
    owned.push(quad);
    for (const { x, z, tree, look } of all) {
      const g = new THREE.InstancedBufferGeometry();
      g.setIndex(quad.index); g.setAttribute("position", quad.attributes.position);
      g.setAttribute("aTree", new THREE.InstancedBufferAttribute(tree, 4)); g.setAttribute("aLook", new THREE.InstancedBufferAttribute(look, 2));
      g.instanceCount = look.length / 2;
      show(g, materials.mirror, 0.7);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, land(x, z), z), WIDE * 0.8);
    }
  };
  return {
    group, ground,
    /** Shows what is near enough. What is missing is made nearest first, a little in each picture. */
    follow(eye: THREE.Vector3) {
      const missing: { away: number; piece: Piece }[] = [];
      for (const piece of pieces) {
        const { x, z, size, reach, made } = piece, away = Math.hypot(Math.max(0, Math.abs(eye.x - x) - size / 2), Math.max(0, Math.abs(eye.z - z) - size / 2), Math.max(0, eye.y - land(x, z))), on = away < reach;
        if (on && !made) missing.push({ away, piece });
        else for (const m of made ?? []) m.visible = on;
      }
      missing.sort((a, b) => a.away - b.away);
      if (ask) { for (const { piece } of missing) if (asked.size < ASKED && !asked.has(piece)) void fetched(piece); growing = missing.length > 0; return; }
      const start = performance.now(), may = first ? START : PAUSE;
      let n = 0;
      while (n < missing.length && (n === 0 || performance.now() - start < may)) { const { piece } = missing[n++]; put(piece, ours()[piece.nth].make()); }
      growing = n < missing.length;
      first = false;
    },
    /** Whether something close by is still to be made. */
    growing: () => growing || mirroring || waving,
    /** Mirrors the trees on the shores, once they have loaded: east and north in half meters, and their height in decimeters. */
    mirror(trees: Int16Array) {
      if (mirrored) return;
      mirrored = mirroring = true;
      void reflect(trees);
    },
    dispose() { closed = true; for (const o of owned) o.dispose(); bank?.dispose(); group.clear(); },
  };
}
export type WaterView = ReturnType<typeof buildWater>;
