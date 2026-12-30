import * as THREE from "three";
import { into } from "./aside.ts";
import { pairs } from "./facades.ts";
import { GRASS } from "./hedges.ts";
import type { Ground } from "./hills.ts";
import { bladeFragment, bladeVertex, LAWN, plotFragment, plotVertex, VERGE } from "./lawn-shaders.ts";
import type { Part } from "./parts.ts";

type Host = {
  /** The ground with its lawns, as `groundOfDraft` makes it. */ soil: THREE.BufferGeometry; /** What `growsOf` found in it. */ grows: (x: number, z: number, side: number) => boolean; ground: Ground; group: THREE.Group; renderer: THREE.WebGLRenderer; camera: THREE.PerspectiveCamera;
  uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; small: boolean;
};
/** Blades come in squares with this many along each side. */
const SIDE = 16;
/** Three circles around the eye that lie on each other: how far apart blades stand, how far they reach, both in meters, and how often a blade is bent. Close by all three grow, and farther out only the thinner ones. */
const CIRCLES = [{ apart: 0.055, reach: 9, bends: 4 }, { apart: 0.11, reach: 21, bends: 3 }, { apart: 0.22, reach: 48, bends: 2 }];
/** A phone gets about a third of the blades. */
const FEWER = { apart: 1.35, reach: 0.75 };
/** How far blades grow from the eye, in meters. */
export const reachOf = (small: boolean) => CIRCLES[CIRCLES.length - 1].reach * (small ? FEWER.reach : 1);
/** The map of what grows where: how many pixels it has along a side, and after how many meters of a walk it is drawn again. */
const PIXELS = 1024, STRIDE = 6;
/** How far a blade may reach out of its square, in meters. */
const LEAN = 0.3;
/** The squares, in meters, that are known to have a lawn or not. */
const PLOT = 4;

/** One square of blades. Each corner knows its blade, how far up it is and on which side. */
function bladesOf(bends: number) {
  const blade: number[] = [], index: number[] = [];
  for (let i = 0; i < SIDE * SIDE; i++) {
    const first = blade.length / 4, at = [i % SIDE, Math.floor(i / SIDE)];
    for (let k = 0; k < bends; k++) blade.push(...at, k / bends, -1, ...at, k / bends, 1);
    blade.push(...at, 1, 0);
    for (let k = 0; k < bends; k++) { const n = first + 2 * k; if (k < bends - 1) index.push(n, n + 1, n + 3, n, n + 3, n + 2); else index.push(n, n + 1, n + 2); }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("aBlade", new THREE.Float32BufferAttribute(blade, 4)); g.setIndex(index);
  return g;
}

const key = (i: number, j: number) => (i + 32768) * 65536 + j + 32768;
/** How many triangles are looked at before the page may answer in between. */
const STEP = 6000;
/** Whether anything grows in a square of the scene, from the triangles of the ground. */
export async function growsOf(soil: THREE.BufferGeometry, rest?: () => Promise<void>) {
  const at = soil.getAttribute("position"), what = soil.getAttribute("aFloor"), index = soil.getIndex()!, has = new Set<number>();
  for (let i = 0; i < index.count; i += 3) {
    if (i && i % (3 * STEP) === 0) await rest?.();
    const kind = what.getX(index.getX(i));
    if (kind !== LAWN && kind !== VERGE) continue;
    const k = [0, 1, 2].map((n) => index.getX(i + n)), xs = k.map((n) => at.getX(n)), zs = k.map((n) => at.getZ(n));
    for (let x = Math.floor(Math.min(...xs) / PLOT); x <= Math.max(...xs) / PLOT; x++) for (let z = Math.floor(Math.min(...zs) / PLOT); z <= Math.max(...zs) / PLOT; z++) has.add(key(x, z));
  }
  return (x: number, z: number, side: number) => { for (let i = Math.floor(x / PLOT); i <= (x + side) / PLOT; i++) for (let j = Math.floor(z / PLOT); j <= (z + side) / PLOT; j++) if (has.has(key(i, j))) return true; return false; };
}

/**
 * Blades of grass on the lawns of a draft, which bend in the wind. They only grow around the eye, and the ground looks like a lawn by itself beyond them.
 * How they thin out with the distance and get wider instead follows Grass Lab by Faanzir (https://github.com/toplevelai/grass-lab, MIT).
 */
export function lawnOf({ soil, grows, ground, group, renderer, camera, uniforms, defines, small }: Host) {
  const circles = CIRCLES.map(({ apart, reach, bends }) => ({ apart: apart * (small ? FEWER.apart : 1), reach: reach * (small ? FEWER.reach : 1), bends })), far = reachOf(small), wide = 2 * (far + STRIDE);
  const map = new THREE.WebGLRenderTarget(PIXELS, PIXELS, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  soil.computeBoundingBox();
  const { min, max } = soil.boundingBox!, plot = new THREE.Vector4(0, 0, wide, min.y - 1), own = { uPlot: { value: plot }, uPlotMap: { value: map.texture }, uPixel: { value: 0 } };
  const above = new THREE.ShaderMaterial({ vertexShader: plotVertex, fragmentShader: plotFragment, uniforms: { uPlot: own.uPlot }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, side: THREE.DoubleSide }), only = new THREE.Scene(), lens = new THREE.Camera(), /** Where walls stand, drawn over the lawns. */ floors = new THREE.Mesh(new THREE.BufferGeometry(), above);
  for (const [i, mesh] of [new THREE.Mesh(soil, above), floors].entries()) { mesh.frustumCulled = false; mesh.renderOrder = i; only.add(mesh); }
  const rings = circles.map(({ apart, reach, bends }) => {
    const shape = bladesOf(bends), across = Math.ceil((2 * reach) / (apart * SIDE)) + 1, at = new THREE.InstancedBufferAttribute(new Float32Array(across * across * 2), 2).setUsage(THREE.DynamicDrawUsage);
    shape.setAttribute("aAt", at); shape.instanceCount = 0;
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({ defines, vertexShader: bladeVertex, fragmentShader: bladeFragment, uniforms: { ...uniforms, ...own, uApart: { value: apart }, uReach: { value: reach } }, side: THREE.DoubleSide, stencilWrite: true, stencilRef: GRASS, stencilWriteMask: GRASS, stencilZPass: THREE.ReplaceStencilOp }));
    // The last of the solid things, so a mark in the stencil means that the blade shows.
    mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 19; group.add(mesh);
    return { mesh, shape, at, side: apart * SIDE, reach };
  });
  let /** Where the map of the lawns was drawn, or null when it has to be drawn anew. */ drawn: { x: number; z: number } | null = null;
  const seen = new THREE.Matrix4(), last = new THREE.Matrix4(), frustum = new THREE.Frustum(), box = new THREE.Box3(), size = new THREE.Vector2();
  const draw = (x: number, z: number) => {
    drawn = { x, z }; plot.x = x - wide / 2; plot.y = z - wide / 2;
    into(renderer, map, () => renderer.render(only, lens));
  };
  return {
    /** Takes the grass away under the walls and roofs that stand on the ground, or it would grow through them. */
    built(parts: Part[]) {
      const position: number[] = [], index: number[] = [];
      for (const [, base, , , , , , , , , ...flat] of parts) if (base < 1) {
        const ring = pairs(flat), first = position.length / 3;
        for (const { x, y } of ring) position.push(x, 0, -y);
        for (const t of THREE.ShapeUtils.triangulateShape(ring, [])) index.push(...t.map((k) => first + k));
      }
      floors.geometry.dispose(); floors.geometry = new THREE.BufferGeometry().setIndex(index);
      floors.geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3)); floors.geometry.setAttribute("aFloor", new THREE.Float32BufferAttribute(new Array(position.length).fill(-1), 3));
      drawn = null;
    },
    /** Lets the blades grow around the eye. */
    step() {
      const { x, y, z } = camera.position, over = y - ground(x, z);
      if (over > far || x < min.x - far || x > max.x + far || z < min.z - far || z > max.z + far) { for (const r of rings) r.mesh.visible = false; last.identity(); return; }
      if (!drawn || Math.hypot(x - drawn.x, z - drawn.z) > STRIDE) draw(x, z);
      camera.updateMatrixWorld();
      seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (seen.equals(last)) return;
      last.copy(seen); frustum.setFromProjectionMatrix(seen);
      own.uPixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, renderer.getDrawingBufferSize(size).y);
      for (const { mesh, shape, at, side, reach } of rings) {
        // Blades are hardly there any more before the end of their circle.
        const list = at.array as Float32Array, seen = 0.92 * reach, round = over < seen ? Math.sqrt(seen * seen - over * over) : 0;
        let many = 0;
        if (round) for (let j = Math.floor((z - round) / side); j <= (z + round) / side; j++) for (let i = Math.floor((x - round) / side); i <= (x + round) / side; i++) {
          const west = i * side, north = j * side;
          if (many * 2 >= list.length || Math.hypot(west + side / 2 - x, north + side / 2 - z) > round + side * Math.SQRT1_2 || !grows(west, north, side)) continue;
          // A blade leans out of its square, and the ground isn't flat.
          box.min.set(west - LEAN, min.y, north - LEAN); box.max.set(west + side + LEAN, max.y + LEAN, north + side + LEAN);
          if (!frustum.intersectsBox(box)) continue;
          list[many * 2] = i * SIDE; list[many * 2 + 1] = j * SIDE; many++;
        }
        shape.instanceCount = many; mesh.visible = many > 0; at.clearUpdateRanges(); at.addUpdateRange(0, many * 2); at.needsUpdate = true;
      }
    },
    /** The graphics chip lost the map. */
    again() { drawn = null; },
    /** How many blades are drawn right now. */
    status: () => rings.reduce((sum, { mesh, shape }) => sum + (mesh.visible ? shape.instanceCount * SIDE * SIDE : 0), 0),
    dispose() { map.dispose(); above.dispose(); floors.geometry.dispose(); for (const { mesh, shape } of rings) { mesh.removeFromParent(); mesh.material.dispose(); shape.dispose(); } },
  };
}
