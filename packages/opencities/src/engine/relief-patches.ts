import * as THREE from "three";
import { DEEPEST, PARTS, type Relief } from "./relief.ts";

/** How many of the ground's own squares a patch is wide. */
const CELLS = 32, SIDE = CELLS * PARTS;
/** How long new patches may hold up one picture, in milliseconds. */
const PAUSE = 5;
/** How far the finest ground reaches and how many patches of it there are, on a computer and on a phone. */
const REACH = [1100, 780], MOST = [25, 9];
type Point = { x: number; z: number };
type Box = [x0: number, z0: number, x1: number, z1: number];

/**
 * The shape of one patch. The `full` one has every height, and the plain one only the corners of the ground's own squares. Both have every height along the patch's border, so no gap opens where they meet.
 */
export function patchShaper({ half, across, up, cuts, at }: Relief) {
  const small = (2 * half) / (across - 1) / PARTS, last = (across - 1) * PARTS;
  // One list for all patches. `seen` holds the number of the corner at each spot.
  const seen = new Int32Array((SIDE + 1) ** 2), position = new Float32Array(seen.length * 3), normal = new Float32Array(position.length), index = new Uint32Array(SIDE * SIDE * 6);
  const deep = (i: number, j: number) => (i < 0 || j < 0 || i > across - 2 || j > across - 2 ? 0 : cuts[j * across + i]);
  return ([x0, z0, x1, z1]: Box, full: boolean) => {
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
    for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) {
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

/** The ground in patches of half a kilometer: the ones near the view with every height, the others with the ground's own squares. */
export function reliefPatches(relief: Relief, material: THREE.ShaderMaterial, small = false) {
  const mesh = new THREE.Group(), shape = patchShaper(relief), last = relief.across - 1, phone = small ? 1 : 0;
  const patches: { at: Box; box: THREE.Box3; mesh: THREE.Mesh; plain: THREE.BufferGeometry; full: THREE.BufferGeometry | null }[] = [];
  let closed = false, close = false, pending = 0;
  for (let z = 0; z < last; z += CELLS) for (let x = 0; x < last; x += CELLS) {
    const at: Box = [x, z, Math.min(last, x + CELLS), Math.min(last, z + CELLS)], plain = shape(at, false), one = new THREE.Mesh(plain, material);
    plain.computeBoundingBox();
    plain.computeBoundingSphere();
    // The finest ground can stand out a little from the plain one.
    plain.boundingSphere!.radius += 8;
    one.renderOrder = 5;
    one.matrixAutoUpdate = false;
    mesh.add(one);
    patches.push({ at, box: plain.boundingBox!, mesh: one, plain, full: null });
  }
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
    },
    status() {
      let fine = 0, bytes = 0;
      const sizeOf = (g: THREE.BufferGeometry) => g.index!.array.byteLength + g.attributes.position.array.byteLength + g.attributes.normal.array.byteLength;
      for (const p of patches) { fine += Number(Boolean(p.full)); bytes += sizeOf(p.plain) + (p.full ? sizeOf(p.full) : 0); }
      return { fine, coarse: patches.length - fine, bytes, pending };
    },
    dispose() {
      if (closed) return;
      closed = true;
      for (const p of patches) { p.full?.dispose(); p.plain.dispose(); }
      patches.length = 0;
      mesh.clear();
      material.dispose();
    },
  };
}
