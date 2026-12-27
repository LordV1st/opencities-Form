import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { DEEPEST, PARTS, type Relief } from "./relief.ts";
import type { terrainGrid } from "./terrain.ts";

/** How many of the ground's own squares a patch is wide. */
const CELLS = 32, SIDE = CELLS * PARTS;
/** How many of these squares lie along a square of a loose patch. */
const LOOSE = 4;
/** How long new patches may hold up one picture, in milliseconds: the first, and every later one. */
const FIRST = 40, PAUSE = 5;
/** How far the finest ground reaches and how many patches of it there are, on a computer and on a phone. */
const REACH = [1100, 780], MOST = [25, 9];
/** The widest piece of ground that has no more to show. */
const LARGEST = 4 * CELLS;
type Point = { x: number; z: number };
type Box = [x0: number, z0: number, x1: number, z1: number];

/**
 * The shape of one patch. The `full` one has every height, the plain one only the corners of the ground's own squares, and a `loose` one only every fourth of those. All have every height along the patch's border, so no gap opens where they meet.
 */
export function patchShaper({ half, across, up, cuts, at }: Relief) {
  const small = (2 * half) / (across - 1) / PARTS, last = (across - 1) * PARTS;
  // One list for all patches. `seen` holds the number of the corner at each spot.
  const seen = new Int32Array((SIDE + 1) ** 2), position = new Float32Array(seen.length * 3), normal = new Float32Array(position.length), index = new Uint32Array(SIDE * SIDE * 6);
  const deep = (i: number, j: number) => (i < 0 || j < 0 || i > across - 2 || j > across - 2 ? 0 : cuts[j * across + i]);
  return ([x0, z0, x1, z1]: Box, full: boolean, loose = false) => {
    let corners = 0, used = 0;
    seen.fill(-1);
    const right = (x1 - x0) * PARTS, bottom = (z1 - z0) * PARTS;
    const corner = (p: number, q: number) => {
      const place = q * (SIDE + 1) + p;
      if (seen[place] >= 0) return seen[place];
      const P = x0 * PARTS + p, Q = z0 * PARTS + q, k = corners * 3;
      // Light comes from the slope to both sides, over the smallest square that touches the corner.
      let s = PARTS;
      if (full || !p || !q || p === right || q === bottom) { const i = P >> DEEPEST, j = Q >> DEEPEST, w = P % PARTS ? i : i - 1, n = Q % PARTS ? j : j - 1; s >>= Math.max(deep(i, j), deep(w, j), deep(i, n), deep(w, n)); }
      let x: number, z: number, high: number;
      // Most corners are those of the ground's own squares, and need no looking up.
      if (s === PARTS && !(P % PARTS || Q % PARTS)) {
        const c = P >> DEEPEST, r = Q >> DEEPEST, n = r * across + c;
        high = up[n]; x = up[c ? n - 1 : n] - up[c < across - 1 ? n + 1 : n]; z = up[r ? n - across : n] - up[r < across - 1 ? n + across : n];
      } else { high = at(P, Q); x = at(Math.max(0, P - s), Q) - at(Math.min(last, P + s), Q); z = at(P, Math.max(0, Q - s)) - at(P, Math.min(last, Q + s)); }
      const y = 2 * s * small, long = Math.sqrt(x * x + y * y + z * z);
      position[k] = P * small - half; position[k + 1] = high; position[k + 2] = Q * small - half;
      normal[k] = x / long; normal[k + 1] = y / long; normal[k + 2] = z / long;
      return (seen[place] = corners++);
    };
    const triangle = (a: number, b: number, c: number) => { index[used++] = a; index[used++] = b; index[used++] = c; };
    /** Half a square, from its corner at `p`, `q`: `w` finest squares wide to one side and as far to the other. Next to a finer square, its sides have more corners, `u` and `v` apart. */
    const wedge = (p: number, q: number, w: number, u: number, v: number) => {
      const across = corner(p + w, q), down = corner(p, q + w), one = corner(p + u, q);
      for (let t = u, a = one; t !== w; ) { t += u; const b = t === w ? across : corner(p + t, q); triangle(a, down, b); a = b; }
      for (let t = 0, a = corner(p, q); t !== w; ) { t += v; const b = t === w ? down : corner(p, q + t); triangle(a, b, one); a = b; }
    };
    if (loose && !((x1 - x0) % LOOSE || (z1 - z0) % LOOSE)) {
      const w = LOOSE * PARTS;
      /** How far apart the heights are along a side on the patch's border, from the first of its squares and the step to the next. */
      const edge = (border: boolean, i: number, j: number, di: number, dj: number) => {
        let deepest = 0;
        if (!border) return w;
        for (let n = 0; n < LOOSE; n++) deepest = Math.max(deepest, deep(i + n * dj, j + n * di), deep(i + n * dj - di, j + n * di - dj));
        return PARTS >> deepest;
      };
      for (let j = z0; j < z1; j += LOOSE) for (let i = x0; i < x1; i += LOOSE) {
        const p = (i - x0) * PARTS, q = (j - z0) * PARTS;
        wedge(p, q, w, edge(j === z0, i, j, 0, 1), edge(i === x0, i, j, 1, 0));
        wedge(p + w, q + w, -w, -edge(j + LOOSE === z1, i, z1, 0, 1), -edge(i + LOOSE === x1, x1, j, 1, 0));
      }
    } else for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) {
      const own = cuts[j * across + i], w = full ? PARTS >> own : PARTS, p0 = (i - x0) * PARTS, q0 = (j - z0) * PARTS;
      // On the border of a patch both squares count, whatever is drawn beyond it.
      const edge = (border: boolean, beside: number) => (border ? PARTS >> Math.max(own, beside) : full ? Math.min(w, PARTS >> beside) : w);
      const west = edge(i === x0, deep(i - 1, j)), north = edge(j === z0, deep(i, j - 1)), east = edge(i + 1 === x1, deep(i + 1, j)), south = edge(j + 1 === z1, deep(i, j + 1));
      if (w === PARTS && Math.min(west, north, east, south) === PARTS) {
        const one = corner(p0 + PARTS, q0), other = corner(p0, q0 + PARTS);
        triangle(corner(p0, q0), other, one); triangle(corner(p0 + PARTS, q0 + PARTS), one, other);
        continue;
      }
      for (let b = 0; b < PARTS; b += w) for (let a = 0; a < PARTS; a += w) {
        const p = p0 + a, q = q0 + b;
        wedge(p, q, w, b ? w : north, a ? w : west);
        wedge(p + w, q + w, -w, -(b + w < PARTS ? w : south), -(a + w < PARTS ? w : east));
      }
    }
    return new THREE.BufferGeometry()
      .setAttribute("position", new THREE.BufferAttribute(position.slice(0, corners * 3), 3))
      .setAttribute("normal", new THREE.BufferAttribute(normal.slice(0, corners * 3), 3))
      .setIndex(new THREE.BufferAttribute(corners < 65536 ? Uint16Array.from(index.subarray(0, used)) : index.slice(0, used), 1));
  };
}

/** The ground in patches of half a kilometer: the ones near the view with every height, the others with the ground's own squares. They start loose, so the map opens sooner, and those that are looked at get their squares first. Where a wide map draws nothing but the ground, larger pieces of `grid` are enough. */
export function reliefPatches(relief: Relief, material: THREE.ShaderMaterial, small = false, grid?: ReturnType<typeof terrainGrid>, ground?: Ground) {
  const mesh = new THREE.Group(), shape = patchShaper(relief), last = relief.across - 1, phone = small ? 1 : 0;
  const patches: { at: Box; box: THREE.Box3; mesh: THREE.Mesh; plain: THREE.BufferGeometry; full: THREE.BufferGeometry | null }[] = [];
  const even: THREE.Mesh[] = [], waiting: typeof patches = [];
  let closed = false, close = false, pending = 0, pause = FIRST;
  const add = (geometry: THREE.BufferGeometry) => {
    const one = new THREE.Mesh(geometry, material);
    one.renderOrder = 5;
    one.matrixAutoUpdate = false;
    mesh.add(one);
    return one;
  };
  const measured = (g: THREE.BufferGeometry) => {
    g.computeBoundingBox();
    g.computeBoundingSphere();
    // The finest ground can stand out a little from the plain one.
    g.boundingSphere!.radius += 8;
    return g;
  };
  /** Whether nothing in or beside these squares is cut. */
  const uncut = ([x0, z0, x1, z1]: Box) => { for (let j = Math.max(0, z0 - 1); j <= Math.min(last - 1, z1); j++) for (let i = Math.max(0, x0 - 1); i <= Math.min(last - 1, x1); i++) if (relief.cuts[j * relief.across + i]) return false; return true; };
  const lay = (x: number, z: number, wide: number) => {
    if (x >= last || z >= last) return;
    const at: Box = [x, z, Math.min(last, x + wide), Math.min(last, z + wide)], [x0, z0, x1, z1] = at;
    if (grid && ground && uncut(at) && grid.plain({ x0, z0, x1, z1 })) { even.push(add(grid.coarse({ x0, z0, x1, z1 }, ground))); return; }
    if (wide > CELLS) { const h = wide / 2; for (const [a, b] of [[x, z], [x + h, z], [x, z + h], [x + h, z + h]]) lay(a, b, h); return; }
    const plain = measured(shape(at, false, true)), patch = { at, box: plain.boundingBox!, mesh: add(plain), plain, full: null };
    patches.push(patch);
    waiting.push(patch);
  };
  for (let z = 0; z < last; z += LARGEST) for (let x = 0; x < last; x += LARGEST) lay(x, z, LARGEST);
  const away = ({ min, max }: THREE.Box3, { x, z }: Point) => Math.hypot(Math.max(min.x - x, 0, x - max.x), Math.max(min.z - z, 0, z - max.z));
  const drop = (p: (typeof patches)[number]) => { p.full?.dispose(); p.full = null; p.mesh.geometry = p.plain; };
  return {
    mesh,
    follow(eye: Point, target: Point, distance: number) {
      if (closed) return;
      close = distance <= (close ? 2300 : 2000);
      const reach = Math.min(REACH[phone], 360 + distance / 2);
      // The ground that is looked at comes first, then what lies around the eye. A patch that is there stays a little longer.
      const near = !close ? [] : patches.map((p) => ({ p, d: Math.min(away(p.box, target), away(p.box, eye) + 160) - (p.full ? 60 : 0) })).filter(({ d }) => d <= reach).sort((a, b) => a.d - b.d).slice(0, MOST[phone]);
      const wanted = new Set(near.map(({ p }) => p));
      for (const p of patches) if (p.full && !wanted.has(p)) drop(p);
      const since = performance.now();
      pending = 0;
      for (const { p } of near) if (!p.full) {
        if (pending || performance.now() - since > PAUSE) { pending++; continue; }
        p.full = shape(p.at, true);
        p.full.boundingSphere = p.plain.boundingSphere;
        p.mesh.geometry = p.full;
      }
      if (!waiting.length) return;
      const far = (p: (typeof patches)[number]) => Math.min(away(p.box, target), away(p.box, eye));
      waiting.sort((a, b) => far(b) - far(a));
      while (waiting.length && performance.now() - since < pause) {
        const p = waiting.pop()!, plain = measured(shape(p.at, false));
        p.plain.dispose();
        if (!p.full) p.mesh.geometry = plain;
        p.plain = plain;
        p.box = plain.boundingBox!;
      }
      pause = PAUSE;
    },
    status() {
      let fine = 0, bytes = 0;
      const sizeOf = (g: THREE.BufferGeometry) => g.index!.array.byteLength + g.attributes.position.array.byteLength + g.attributes.normal.array.byteLength;
      for (const p of patches) { fine += Number(Boolean(p.full)); bytes += sizeOf(p.plain) + (p.full ? sizeOf(p.full) : 0); }
      for (const { geometry } of even) bytes += sizeOf(geometry);
      return { fine, coarse: patches.length + even.length - fine, bytes, pending: pending + waiting.length };
    },
    dispose() {
      if (closed) return;
      closed = true;
      for (const p of patches) { p.full?.dispose(); p.plain.dispose(); }
      for (const { geometry } of even) geometry.dispose();
      patches.length = even.length = waiting.length = 0;
      mesh.clear();
      material.dispose();
    },
  };
}
