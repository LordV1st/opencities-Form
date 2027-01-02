import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { ACROSS, CELL, LAMPS, SHINES } from "./puddle-shader.ts";
import { cornersOf, holds, sides, type Solid } from "./pick.ts";

// Puddles and damp streets in the rain, after explore/puddles.ts of the original, pull request 396.

/** Where nothing stands. What begins more than `LIFTED` meters over the ground needs something below it, or people see through under it. */
const NOTHING = -500, LIFTED = 3;

/** Where a lamp hangs in the scene, in meters, and whatever else is known about it. */
type Lamp = readonly [x: number, y: number, z: number, ...rest: number[]];

/** The cells that a building covers: how many of them east and south of the center, and how high it is there. Worked out once for each. */
const known = new WeakMap<Solid, Float32Array>();
function cellsOf(solid: Solid) {
  const old = known.get(solid);
  if (old) return old;
  const { ring, box, high, ridge = 0, model } = solid, tops = new Map<string, [i: number, j: number, top: number]>();
  const add = (i: number, j: number, top: number) => { const key = `${i}_${j}`, was = tops.get(key); if (!was) tops.set(key, [i, j, top]); else if (top > was[2]) was[2] = top; };
  const over = (x0: number, x1: number, z0: number, z1: number, see: (i: number, j: number, x: number, z: number) => void) => {
    for (let j = Math.ceil(z0 / CELL - 0.5); (j + 0.5) * CELL <= z1; j++) for (let i = Math.ceil(x0 / CELL - 0.5); (i + 0.5) * CELL <= x1; i++) see(i, j, (i + 0.5) * CELL, (j + 0.5) * CELL);
  };
  if (model) {
    // A model is as high as its own triangles. Those that fall between the middles of all cells still count with their corners.
    const { points, ups } = cornersOf(model);
    for (const [, , ...c] of model.faces) for (let k = 0; k < c.length; k += 3) {
      const [a, b, d] = [c[k], c[k + 1], c[k + 2]], A = points[a], B = points[b], D = points[d], area = (B.x - A.x) * (D.y - A.y) - (D.x - A.x) * (B.y - A.y);
      for (const v of [a, b, d]) add(Math.floor(points[v].x / CELL), Math.floor(-points[v].y / CELL), ups[v]);
      if (Math.abs(area) > 1) over(Math.min(A.x, B.x, D.x), Math.max(A.x, B.x, D.x), -Math.max(A.y, B.y, D.y), -Math.min(A.y, B.y, D.y), (i, j, x, z) => {
        const v = ((x - A.x) * (D.y - A.y) - (D.x - A.x) * (-z - A.y)) / area, w = ((B.x - A.x) * (-z - A.y) - (x - A.x) * (B.y - A.y)) / area;
        if (v >= 0 && w >= 0 && v + w <= 1) add(i, j, ups[a] + v * (ups[b] - ups[a]) + w * (ups[d] - ups[a]));
      });
    }
  } else {
    over(box.min.x, box.max.x, box.min.z, box.max.z, (i, j, x, z) => { if (holds(ring, x, -z)) add(i, j, ridge ? Math.min(...sides(ring, x, -z).map((s) => s.far)) : high); });
    // A tile roof climbs from the walls to its ridge.
    if (ridge) { const list = [...tops.values()], most = Math.max(...list.map((c) => c[2])); for (const c of list) c[2] = high + (ridge * c[2]) / most; }
  }
  const out = Float32Array.from([...tops.values()].flat());
  known.set(solid, out);
  return out;
}

/** How high the buildings stand in each cell, row by row from the north. `i0` and `j0` name the first cell. */
export function rooftops(solids: readonly Solid[], i0: number, j0: number, ground: Ground) {
  const tops = new Float32Array(ACROSS * ACROSS).fill(NOTHING), far = ACROSS * CELL, x0 = i0 * CELL, z0 = j0 * CELL;
  const near = solids.filter(({ open, box: { min, max } }) => !open && max.x > x0 && min.x < x0 + far && max.z > z0 && min.z < z0 + far).sort((a, b) => a.low - b.low);
  for (const solid of near) {
    const { low, box: { min, max } } = solid, lifted = low > ground((min.x + max.x) / 2, (min.z + max.z) / 2) + LIFTED, cells = cellsOf(solid);
    for (let k = 0; k < cells.length; k += 3) {
      const i = cells[k] - i0, j = cells[k + 1] - j0, at = j * ACROSS + i;
      if (i >= 0 && i < ACROSS && j >= 0 && j < ACROSS && cells[k + 2] > tops[at] && !(lifted && tops[at] < low - 1)) tops[at] = cells[k + 2];
    }
  }
  return tops;
}

/** What the puddles of one city mirror. */
export function puddlesOf() {
  const data = new Uint16Array(ACROSS * ACROSS).fill(THREE.DataUtils.toHalfFloat(NOTHING)), roofs = new THREE.DataTexture(data, ACROSS, ACROSS, THREE.RedFormat, THREE.HalfFloatType);
  roofs.minFilter = roofs.magFilter = THREE.LinearFilter;
  roofs.needsUpdate = true;
  const where = new THREE.Vector2(), highest = { value: NOTHING }, near = Array.from({ length: LAMPS }, () => new THREE.Vector3()), count = { value: 0 };
  let all: readonly Lamp[] = [], last = { x: Infinity, z: Infinity, map: -1 };
  return {
    uniforms: { uMirrorRoofs: { value: roofs }, uMirrorAt: { value: where }, uMirrorLamps: { value: near }, uMirrorCount: count, uMirrorTop: highest },
    /** Which lamps there are. */
    lamps(list: readonly Lamp[]) { all = list; last.x = Infinity; },
    /** Looks around the eye again once it has moved, or once the map has changed, which `map` counts. `solids` is only asked for then, because collecting them takes time. */
    around({ x, z }: { x: number; z: number }, map: number, solids: () => readonly Solid[], ground: Ground) {
      if (Math.hypot(x - last.x, z - last.z) < 12 && map === last.map) return;
      last = { x, z, map };
      // The picture moves by whole cells, so that no roof changes its shape on the way.
      const i = Math.round(x / CELL), j = Math.round(z / CELL);
      where.set(i * CELL, j * CELL);
      highest.value = NOTHING;
      rooftops(solids(), i - ACROSS / 2, j - ACROSS / 2, ground).forEach((h, k) => { data[k] = THREE.DataUtils.toHalfFloat(h); highest.value = Math.max(highest.value, h); });
      roofs.needsUpdate = true;
      const away = (l: Lamp) => Math.hypot(l[0] - x, l[2] - z), close = all.filter((l) => away(l) < SHINES).sort((a, b) => away(a) - away(b)).slice(0, LAMPS);
      count.value = close.length;
      close.forEach(([lx, ly, lz], i) => near[i].set(lx, ly, lz));
    },
    dispose() { roofs.dispose(); },
  };
}
