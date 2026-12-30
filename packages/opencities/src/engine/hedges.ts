import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { HEDGES, type HedgeKind } from "./hedge-kinds.ts";
import { chanceOf, matOf, shootsOf } from "./hedge-pictures.ts";
import { hedgeFragment, hedgeShadowFragment, hedgeShadowVertex, hedgeVertex, shootFragment, shootVertex } from "./hedge-shaders.ts";
import { type Bush, bushShell, type Hedge, hedgeShell, SHOOT_NUMBERS, type Shell, shootsOn } from "./hedge-shapes.ts";

type Host = { hedges: Hedge[]; bushes: Bush[]; ground: Ground; group: THREE.Group; uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; small: boolean; far: number; /** Whether blades of grass stand around them, which mark their pixels with `GRASS`. */ blades?: boolean; wake: () => void };
/** The bit in the stencil that says a blade of grass shows there. */
export const GRASS = 4;
/** Meters along one side of the squares that hedges are made in, and how far someone moves before the shoots around them are chosen again. */
const CELL = 48, AGAIN = 4;
/** From how far single shoots show, how many stand on a square meter, how many of a kind there can be at once, and how many pixels the pictures of its leaves and of its shoots have. */
const BEST = { small: { reach: 24, many: 9, most: 2500, mat: 512, shoots: 256 }, large: { reach: 44, many: 17, most: 8000, mat: 1024, shoots: 512 } };

export type Hedges = ReturnType<typeof hedgesOf>;
/** Everything of one kind in one square: its skin, its shadow and the numbers of its shoots. */
type Patch = { x: number; z: number; r: number; kind: number; things: (Hedge | Bush)[]; made?: { skin: THREE.Mesh; shadows: THREE.Mesh[]; shoots: Float32Array } };

/** Hedges and round bushes: a skin with leaves painted on it, and single shoots around the eye. */
export function hedgesOf({ hedges, bushes, ground, group, uniforms, defines, small, far, blades = false, wake }: Host) {
  const best = BEST[small ? "small" : "large"], kinds = Object.values(HEDGES), patches = new Map<string, Patch>(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; };
  const add = (thing: Hedge | Bush, x: number, z: number, r: number) => {
    const [i, j] = [x, z].map((v) => Math.floor(v / CELL)), key = `${i},${j},${thing.kind}`, p = patches.get(key) ?? { x: (i + 0.5) * CELL, z: (j + 0.5) * CELL, r: 0, kind: thing.kind, things: [] };
    p.r = Math.max(p.r, Math.hypot(x - p.x, z - p.z) + r); p.things.push(thing); patches.set(key, p);
  };
  for (const h of hedges) { const [xs, zs] = [0, 1].map((k) => h.line.map((p) => p[k])), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; add(h, (x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + h.wide); }
  for (const b of bushes) add(b, b.x, b.z, b.wide);

  // Drawn after the shadows on the ground, so those can't cover the foot of a hedge. Edges of leaves are shared out over a pixel's samples, and the picture itself stays opaque.
  const solid = { defines, transparent: true, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
  const shared = { ...uniforms, uReach: { value: best.reach }, uEnd: { value: far } };
  const shadeOn = (more: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({ vertexShader: hedgeShadowVertex, fragmentShader: hedgeShadowFragment, uniforms: shared, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, ...more });
  // A shadow lies on the ground, so blades of grass stand out of it. A second one darkens just them.
  const shades = [shadeOn({ stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }), ...(blades ? [shadeOn({ depthTest: false, stencilRef: GRASS, stencilFuncMask: GRASS, stencilWriteMask: GRASS, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.ZeroStencilOp })] : [])];
  /** The pictures of a kind and the shoots around the eye, once something of that kind is close. They are drawn in short steps. */
  const dressOf = function* (kind: HedgeKind) {
    // The graphics chip has a copy of its own, so the canvas lets go of its pixels.
    const picture = (c: HTMLCanvasElement, wrap: boolean) => { const t = keep(new THREE.CanvasTexture(c)); t.onUpdate = () => { c.width = c.height = 0; }; t.anisotropy = small ? 4 : 8; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; else t.premultiplyAlpha = true; return { value: t }; };
    const skin = keep(new THREE.ShaderMaterial({ ...solid, vertexShader: hedgeVertex, fragmentShader: hedgeFragment, uniforms: { ...shared, uMat: picture(yield* matOf(kind, best.mat), true) } }));
    const g = keep(new THREE.InstancedBufferGeometry()), quad = new THREE.PlaneGeometry(1, 1, 1, 2).translate(0, 0.5, 0), numbers = new THREE.InstancedInterleavedBuffer(new Float32Array(best.most * SHOOT_NUMBERS), SHOOT_NUMBERS);
    g.index = quad.index; g.setAttribute("position", quad.attributes.position); g.setAttribute("uv", quad.attributes.uv);
    for (const [i, name] of ["aSpot", "aUp", "aSide"].entries()) g.setAttribute(name, new THREE.InterleavedBufferAttribute(numbers, 4, i * 4));
    g.instanceCount = 0;
    const shoots = new THREE.Mesh(g, keep(new THREE.ShaderMaterial({ ...solid, vertexShader: shootVertex, fragmentShader: shootFragment, uniforms: { ...shared, uShoots: picture(yield* shootsOf(kind, best.shoots), false) }, side: THREE.DoubleSide })));
    shoots.frustumCulled = false; shoots.renderOrder = 11; group.add(shoots);
    return { skin, shoots, geometry: g, numbers };
  };
  type Dress = ReturnType<typeof dressOf> extends Generator<unknown, infer D> ? D : never;
  const dresses = new Map<number, Dress>();
  /** The one that is being drawn now. */
  let drawing: { kind: number; steps: ReturnType<typeof dressOf> } | null = null;
  const make = (p: Patch) => {
    const kind = kinds[p.kind], shell: Shell = { spots: [], outs: [], uvs: [], feet: [], index: [] }, g = new THREE.BufferGeometry();
    for (const t of p.things) if ("line" in t) hedgeShell(t, kind, ground, shell); else bushShell(t, kind, ground, shell);
    for (const [name, list, size] of [["position", shell.spots, 3], ["uv", shell.uvs, 2], ["aFoot", shell.feet, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    g.setIndex(shell.index); g.computeVertexNormals(); g.computeBoundingSphere();
    const skin = new THREE.Mesh(g, dresses.get(p.kind)!.skin), shadows = shades.map((m, i) => { const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 6.1 + i * 0.01; return mesh; });
    skin.renderOrder = 11; group.add(skin, ...shadows);
    // A shadow reaches as far as the shader lays it, which is more than eight times the height of the hedge.
    const { center, radius } = g.boundingSphere!, reach = new THREE.Sphere(center, radius + 8.4 * Math.max(...p.things.map((t) => t.tall + ("foot" in t ? t.foot : 0)))); for (const s of shadows) Object.assign(s, { boundingSphere: reach });
    // Long shoots cover more of the skin, so fewer of them are enough.
    p.made = { skin, shadows, shoots: shootsOn(shell, kind, best.many * Math.min(1, (0.26 / kind.shoot) ** 2), chanceOf(Math.round(p.x * 7 + p.z * 13) + p.kind)) };
  };
  const drop = (p: Patch) => { if (!p.made) return; p.made.skin.geometry.dispose(); group.remove(p.made.skin, ...p.made.shadows); p.made = undefined; };

  let ex = Infinity, ey = 0, ez = 0;
  /** Puts the shoots around the eye into the lists of their kinds. The closest patches come first, if there are too many. */
  const choose = (eye: THREE.Vector3) => {
    [ex, ey, ez] = eye.toArray();
    for (const [k, { geometry, numbers }] of dresses) {
      let n = 0;
      const close = [...patches.values()].filter((p) => p.kind === k && p.made).map((p) => ({ p, d: Math.hypot(p.x - ex, p.z - ez) - p.r })).filter(({ d }) => d < best.reach + AGAIN).sort((a, b) => a.d - b.d);
      for (const { p } of close) for (let i = 0, l = p.made!.shoots; i < l.length && n < best.most; i += SHOOT_NUMBERS) if (Math.hypot(l[i] - ex, l[i + 1] - ey, l[i + 2] - ez) < best.reach + AGAIN) numbers.array.set(l.subarray(i, i + SHOOT_NUMBERS), n++ * SHOOT_NUMBERS);
      geometry.instanceCount = n;
      if (n) { numbers.clearUpdateRanges(); numbers.addUpdateRange(0, n * SHOOT_NUMBERS); numbers.needsUpdate = true; }
    }
  };
  const clear = () => { for (const p of patches.values()) drop(p); for (const { shoots } of dresses.values()) group.remove(shoots); dresses.clear(); drawing = null; for (const t of trash.splice(0)) t.dispose(); ex = Infinity; };
  return {
    /** `x` and `z` are where people look, or where they stand. Pictures and patches are made one at a time, so nothing stutters. */
    step(x: number, z: number, eye: THREE.Vector3, sunUp: boolean) {
      let made = false;
      for (const p of patches.values()) {
        const d = Math.hypot(p.x - x, p.z - z) - p.r;
        if (p.made) { if (d > far * 1.3) drop(p); else for (const s of p.made.shadows) s.visible = sunUp; }
        else if (d < far && !made) {
          made = true;
          if (dresses.has(p.kind)) { make(p); continue; }
          drawing ??= { kind: p.kind, steps: dressOf(kinds[p.kind]) };
          const { done, value } = drawing.steps.next();
          if (done) { dresses.set(drawing.kind, value); drawing = null; }
        }
      }
      if (made || Math.hypot(eye.x - ex, eye.y - ey, eye.z - ez) > AGAIN) choose(eye);
      if (made) wake();
    },
    /** Makes everything again after the graphics chip lost it, because the canvases of the pictures are empty by then. */
    again() { clear(); wake(); },
    dispose() { clear(); for (const m of shades) m.dispose(); },
  };
}
