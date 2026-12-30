import * as THREE from "three";
import { FLOOR_FAR } from "./floors.ts";
import type { Ask } from "./helper.ts";
import type { Ground } from "./hills.ts";
import { DEEPEST, PARTS, type Relief } from "./relief.ts";
import { distanceTo, type Point, type terrainGrid } from "./terrain.ts";

/** How many of the ground's own squares a patch is wide. */
const CELLS = 32, SIDE = CELLS * PARTS;
/** How many of these squares lie along a square of a loose patch. */
const LOOSE = 4;
/** How long new patches may hold up one picture, in milliseconds: the first, and every later one. */
const FIRST = 40, PAUSE = 5;
/** From how long after the last picture on a new one counts as late, in milliseconds. */
const LATE = 25;
/** How far the view moves before the pieces that still wait are put in order again, and how much farther away the finest ground stays than it comes, in meters. */
const MOVED = 20, STAYS = 60;
/** How far the finest ground reaches and how many patches of it there are, on a computer and on a phone. */
const REACH = [1100, 780], MOST = [25, 9];
/** Up to this many meters from the eye a patch can show floors. They end at `FLOOR_FAR`, but that counts straight ahead, and toward the corners of a wide picture the same ground is farther away. */
const FLOORS = 2 * FLOOR_FAR;
/** The widest piece of ground that is drawn at once. */
const LARGEST = 4 * CELLS;
/** Where a patch is, in the ground's own squares. */
export type Box = [x0: number, z0: number, x1: number, z1: number];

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

/** A ball around the box is a little wide, but three.js would look at every corner again to find a tighter one. */
const measured = (g: THREE.BufferGeometry, box?: THREE.Box3) => { if (box) g.boundingBox = box; else g.computeBoundingBox(); g.boundingSphere = g.boundingBox!.getBoundingSphere(new THREE.Sphere()); return g; };
/** Puts the shapes of patches into one, which has a group for the triangles of each. */
function joined(shapes: THREE.BufferGeometry[]) {
  const all = (name: string) => { const lists = shapes.map((g) => g.attributes[name].array), out = new Float32Array(lists.reduce((n, l) => n + l.length, 0)); let n = 0; for (const l of lists) { out.set(l, n); n += l.length; } return new THREE.BufferAttribute(out, 3); };
  const position = all("position"), used = shapes.reduce((n, g) => n + g.index!.count, 0), index = new (position.count < 65536 ? Uint16Array : Uint32Array)(used), g = new THREE.BufferGeometry();
  let first = 0, start = 0;
  for (const { attributes, index: { array } } of shapes as { attributes: THREE.BufferGeometry["attributes"]; index: THREE.BufferAttribute }[]) {
    for (let k = 0; k < array.length; k++) index[start + k] = array[k] + first;
    g.addGroup(start, array.length, 0);
    first += attributes.position.count; start += array.length;
  }
  return g.setAttribute("position", position).setAttribute("normal", all("normal")).setIndex(new THREE.BufferAttribute(index, 1));
}

/** All of the ground as it is first shown: loose pieces of up to 16 patches each, and larger ones where a wide map draws nothing but the ground. */
export type Laid = { pieces: { shape: THREE.BufferGeometry; patches: { at: Box; box: THREE.Box3 }[] }[]; even: THREE.BufferGeometry[] };
/** Makes the shapes of the ground, for the page and for its helper. See helper.ts. */
export function groundShapes(relief: Relief, grid?: ReturnType<typeof terrainGrid>, ground?: Ground) {
  const shape = patchShaper(relief), last = relief.across - 1;
  /** Whether nothing in or beside these squares is cut. */
  const uncut = ([x0, z0, x1, z1]: Box) => { for (let j = Math.max(0, z0 - 1); j <= Math.min(last - 1, z1); j++) for (let i = Math.max(0, x0 - 1); i <= Math.min(last - 1, x1); i++) if (relief.cuts[j * relief.across + i]) return false; return true; };
  return {
    shape,
    all(): Laid {
      const out: Laid = { pieces: [], even: [] };
      const lay = (x: number, z: number, wide: number, into: Laid["pieces"][number]["patches"], shapes: THREE.BufferGeometry[]) => {
        if (x >= last || z >= last) return;
        const at: Box = [x, z, Math.min(last, x + wide), Math.min(last, z + wide)], [x0, z0, x1, z1] = at;
        if (grid && ground && uncut(at) && grid.plain({ x0, z0, x1, z1 })) { out.even.push(measured(grid.coarse({ x0, z0, x1, z1 }, ground))); return; }
        if (wide > CELLS) { const h = wide / 2; for (const [a, b] of [[x, z], [x + h, z], [x, z + h], [x + h, z + h]]) lay(a, b, h, into, shapes); return; }
        const loose = shape(at, false, true);
        loose.computeBoundingBox();
        into.push({ at, box: loose.boundingBox! });
        shapes.push(loose);
      };
      for (let z = 0; z < last; z += LARGEST) for (let x = 0; x < last; x += LARGEST) {
        const patches: Laid["pieces"][number]["patches"] = [], shapes: THREE.BufferGeometry[] = [];
        lay(x, z, LARGEST, patches, shapes);
        if (patches.length) out.pieces.push({ shape: joined(shapes), patches });
      }
      return out;
    },
    /** Patches in one shape, with the ground's own squares. */
    piece: (all: Box[]) => joined(all.map((at) => shape(at, false))),
  };
}
/** A patch in the shape of its piece: where its triangles start there and how many corners of them there are. `full` is its own shape with every height, while it has one. */
type Patch = { at: Box; box: THREE.Box3; start: number; count: number; full: THREE.Mesh | null };
type Piece = { mesh: THREE.Mesh; box: THREE.Box3; patches: Patch[]; /** Its patches with the ground's own squares, as far as the page has made them. */ made: THREE.BufferGeometry[] };
/** How many patches the helper is asked for at a time. More would only get old while people move on. */
const ASKED = 3;

/** The ground in patches of half a kilometer: the ones near the view with every height, the others with the ground's own squares. Those are drawn together, up to 16 of them in a piece, because hundreds of patches would take a phone longer than all that lies on them. They start loose, so the map opens sooner, and those that are looked at get their squares first. Where a wide map draws nothing but the ground, larger pieces of `grid` are enough. */
export function reliefPatches(relief: Relief, material: THREE.ShaderMaterial, small = false, grid?: ReturnType<typeof terrainGrid>, ground?: Ground, /** The ground as it is first shown, from the page's helper, and how to ask it for what comes later. */ laid?: Laid | null, ask?: Ask | null, /** What the patches around the eye wear once there are floors to see. It shares its uniforms with `material`. */ floored?: THREE.ShaderMaterial | null) {
  const mesh = new THREE.Group(), phone = small ? 1 : 0;
  const fine = new Map<Patch, Piece>(), asked = new Set<Patch>();
  let closed = false, close = false, pending = 0, before = -Infinity, sorted: [number, number, number, number] | null = null, /** The patches that should have every height. */ wanted = new Set<Patch>(), /** The helper works on a whole piece. */ busy = false;
  mesh.matrixAutoUpdate = false;
  const add = (geometry: THREE.BufferGeometry, paint: THREE.Material | THREE.Material[] = material) => {
    const one = new THREE.Mesh(geometry, paint);
    one.renderOrder = 5;
    one.matrixAutoUpdate = false;
    mesh.add(one);
    return one;
  };
  /** Draws all patches of a piece but those that have a shape of their own. */
  const share = ({ mesh: { geometry }, patches }: Piece) => {
    geometry.clearGroups();
    let from = 0, to = 0;
    for (const p of patches) {
      if (p.full) { if (to > from) geometry.addGroup(from, to - from, 0); from = p.start + p.count; }
      to = p.start + p.count;
    }
    if (to > from) geometry.addGroup(from, to - from, 0);
  };
  /** Gives a piece another shape, and remembers where each of its patches starts there. */
  const wear = (piece: Piece, shape: THREE.BufferGeometry) => {
    shape.groups.forEach(({ start, count }, i) => Object.assign(piece.patches[i], { start, count }));
    piece.mesh.geometry = measured(shape, piece.box);
    share(piece);
  };
  let own: ReturnType<typeof groundShapes> | null = null;
  /** The shapes as the page makes them. With a helper, it does so only when that fails. */
  const shapes = () => (own ??= groundShapes(relief, grid, ground));
  const { pieces: first, even: wide } = laid ?? shapes().all(), even = wide.map((g) => add(g));
  const pieces = first.map(({ shape, patches }) => {
    const piece: Piece = { mesh: add(shape, [material]), box: patches.reduce((all, { box }) => all.union(box), new THREE.Box3()), patches: patches.map((p) => ({ ...p, start: 0, count: 0, full: null })), made: [] };
    wear(piece, shape);
    return piece;
  });
  const waiting = [...pieces], many = pieces.reduce((n, { patches }) => n + patches.length, 0);
  const meshes = () => [...pieces.map((p) => p.mesh), ...even, ...Array.from(fine.keys(), (p) => p.full!)];
  const drop = (p: Patch) => { mesh.remove(p.full!); p.full!.geometry.dispose(); p.full = null; fine.delete(p); };
  const cover = (p: Patch, piece: Piece, shape: THREE.BufferGeometry) => { p.full = add(measured(shape)); fine.set(p, piece); };
  const settled = (piece: Piece, shape: THREE.BufferGeometry) => { waiting.splice(waiting.indexOf(piece), 1); piece.made = []; piece.mesh.geometry.dispose(); wear(piece, shape); };
  /** Waits for the helper. Without an answer, the page makes everything from here on, and what still comes is too late. */
  const from = async (shape: Promise<THREE.BufferGeometry | null>, use: (shape: THREE.BufferGeometry) => void) => { const own = await shape; if (closed || !ask) return; if (own) use(own); else ask = null; };
  const askPatch = (p: Patch, piece: Piece) => { asked.add(p); void from(ask!("patch", p.at).finally(() => asked.delete(p)), (shape) => { if (!wanted.has(p) || p.full) return; cover(p, piece, shape); share(piece); }); };
  const askPiece = (piece: Piece) => { busy = true; void from(ask!("piece", piece.patches.map(({ at }) => at)).finally(() => { busy = false; }), (shape) => settled(piece, shape)); };
  return {
    mesh,
    follow(eye: Point, target: Point, distance: number) {
      if (closed) return;
      close = distance <= (close ? 2300 : 2000);
      const reach = Math.min(REACH[phone], 360 + distance / 2), away = (box: THREE.Box3) => Math.min(distanceTo(box, target), distanceTo(box, eye) + 160);
      // The ground that is looked at comes first, then what lies around the eye. A patch that is there stays a little longer.
      const near = !close ? [] : pieces.filter(({ box }) => away(box) <= reach + STAYS).flatMap((piece) => piece.patches.map((p) => ({ p, piece, d: away(p.box) - (p.full ? STAYS : 0) }))).filter(({ d }) => d <= reach).sort((a, b) => a.d - b.d).slice(0, MOST[phone]);
      const changed = new Set<Piece>();
      wanted = new Set(near.map(({ p }) => p));
      for (const [p, piece] of fine) if (!wanted.has(p)) { drop(p); changed.add(piece); }
      // While pictures come late, as when a phone opens the map, only one patch gets ready in each.
      const since = performance.now(), pause = before < 0 ? FIRST : since - before > LATE ? 0 : PAUSE;
      before = since;
      pending = 0;
      for (const { p, piece } of near) if (!p.full) {
        if (ask) { pending++; if (asked.size < ASKED && !asked.has(p)) askPatch(p, piece); continue; }
        if (pending || performance.now() - since > PAUSE) { pending++; continue; }
        cover(p, piece, shapes().shape(p.at, true));
        changed.add(piece);
      }
      changed.forEach(share);
      const floors = floored?.uniforms.uFloorOn.value > 0;
      for (const { box, full } of fine.keys()) full!.material = floors && distanceTo(box, eye) < FLOORS ? floored! : material;
      if (!waiting.length) return;
      if (!sorted || Math.hypot(sorted[0] - eye.x, sorted[1] - eye.z) + Math.hypot(sorted[2] - target.x, sorted[3] - target.z) > MOVED) {
        sorted = [eye.x, eye.z, target.x, target.z];
        const far = new Map(waiting.map((p) => [p, Math.min(distanceTo(p.box, target), distanceTo(p.box, eye))]));
        waiting.sort((a, b) => far.get(b)! - far.get(a)!);
      }
      if (ask) { if (!busy) askPiece(waiting.at(-1)!); return; }
      do {
        const piece = waiting.at(-1)!, { made, patches } = piece;
        made.push(shapes().shape(patches[made.length].at, false));
        if (made.length === patches.length) settled(piece, joined(made));
      } while (waiting.length && performance.now() - since < pause);
    },
    status() {
      const bytes = meshes().reduce((sum, { geometry: g }) => sum + g.index!.array.byteLength + g.attributes.position.array.byteLength + g.attributes.normal.array.byteLength, 0);
      return { fine: fine.size, coarse: many + even.length - fine.size, bytes, pending: pending + waiting.length };
    },
    dispose() {
      if (closed) return;
      closed = true;
      for (const { geometry } of meshes()) geometry.dispose();
      pieces.length = even.length = waiting.length = 0;
      fine.clear();
      mesh.clear();
      material.dispose();
    },
  };
}
