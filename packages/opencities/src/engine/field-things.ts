import * as THREE from "three";
import type { Edges } from "./field-edges.ts";
import { type Field, KIND, KINDS, spansOf } from "./field-shapes.ts";
import { ROWS } from "./field-shaders.ts";
import type { Ground } from "./hills.ts";

/** What stands on a field from much farther away than its plants: trees and bushes in rows, and bales of straw. */
type Thing = "tree" | "bush" | "fir" | "pole" | "bale";
/** For the kinds that grow in rows of their own: their shape, the meters between two in a row, and how tall and wide they are. The plum rows around Stromberg are about five meters apart on the photo of the ground. */
const GROWN: Record<number, [thing: Thing, apart: number, tall: number, wide: number]> = { [KIND.orchard]: ["tree", 3, 3.3, 2.7], [KIND.berries]: ["bush", 1, 1.4, 1.1], [KIND.nursery]: ["pole", 1.1, 2.6, 1], [KIND.firs]: ["fir", 1.3, 1.7, 1.15], [KIND.coppice]: ["pole", 1.2, 5, 1.6] };
/** About 14 bales on each hectare: one for every 18 meters across the rows and 40 along them. */
const BALES = [18, 40];

/** What a corner belongs to: leaves, wood, straw or the shadow on the ground. */
const PART = { leaf: 0, wood: 1, straw: 2, shade: 3 };
function thingOf(thing: Thing, near: boolean) {
  const position: number[] = [], normal: number[] = [], part: number[] = [], index: number[] = [];
  const add = (g: THREE.BufferGeometry, kind: number, [x, y, z]: number[], [w, h, d]: number[], rough = 0) => {
    const p = g.getAttribute("position"), n = g.getAttribute("normal"), from = position.length / 3;
    for (let i = 0; i < p.count; i++) {
      const lump = 1 + rough * Math.sin(p.getX(i) * 5.1 + x * 9) * Math.sin(p.getY(i) * 6.3 + y * 7) * Math.sin(p.getZ(i) * 5.7 + z * 5);
      position.push(x + p.getX(i) * w * lump, y + p.getY(i) * h * lump, z + p.getZ(i) * d * lump);
      const v = new THREE.Vector3(n.getX(i) / w, n.getY(i) / h, n.getZ(i) / d).normalize(); normal.push(v.x, v.y, v.z);
      part.push(kind);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) index.push(from + g.index.getX(i)); else for (let i = 0; i < p.count; i++) index.push(from + i);
    g.dispose();
  };
  const ball = (at: number[], size: number[]) => add(near ? new THREE.SphereGeometry(1, 9, 6) : new THREE.OctahedronGeometry(1, 1), PART.leaf, at, size, near ? 0.22 : 0.1);
  if (thing === "tree") { add(new THREE.CylinderGeometry(0.03, 0.045, 0.5, near ? 6 : 3, 1, true), PART.wood, [0, 0.2, 0], [1, 1, 1]); ball([0, 0.62, 0], [0.36, 0.36, 0.36]); ball([0.16, 0.5, 0.1], [0.27, 0.24, 0.25]); ball([-0.15, 0.52, -0.08], [0.26, 0.25, 0.27]); if (near) ball([0.02, 0.8, -0.05], [0.22, 0.2, 0.22]); }
  else if (thing === "bush") { ball([0, 0.5, 0], [0.46, 0.5, 0.42]); if (near) { ball([0.22, 0.42, 0.14], [0.3, 0.36, 0.3]); ball([-0.2, 0.4, -0.12], [0.3, 0.38, 0.32]); } }
  else if (thing === "fir") for (let i = 0; i < (near ? 5 : 2); i++) { const n = near ? 5 : 2, k = i / n; add(new THREE.ConeGeometry(1, 1, near ? 9 : 5, 1, true), PART.leaf, [0, 0.12 + k * 0.7 + 0.2 / n + 0.12, 0], [0.46 * (1 - k * 0.82), near ? 0.36 : 0.62, 0.46 * (1 - k * 0.82)]); }
  else if (thing === "pole") { add(new THREE.CylinderGeometry(0.012, 0.02, 0.6, near ? 5 : 3, 1, true), PART.wood, [0, 0.3, 0], [1, 1, 1]); ball([0, 0.66, 0], [0.24, 0.34, 0.24]); if (near) ball([0.07, 0.48, 0.05], [0.17, 0.2, 0.17]); }
  else { const g = new THREE.CylinderGeometry(1, 1, 1, near ? 20 : 10, 1); g.rotateX(Math.PI / 2); add(g, PART.straw, [0, 0.5, 0], [0.5, 0.5, 0.86]); }
  // A shadow that lies on the ground, right under the thing. The shader moves it away from the sun.
  const disc = new THREE.CircleGeometry(1, near ? 14 : 8);
  disc.rotateX(-Math.PI / 2);
  add(disc, PART.shade, [0, 0, 0], thing === "bale" ? [0.56, 1, 0.52] : [0.46, 1, 0.46]);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3)).setAttribute("aPart", new THREE.Float32BufferAttribute(part, 1)).setIndex(index);
  return g;
}

const hash = (a: number, b: number) => { const s = Math.sin(a * 269.5 + b * 183.3) * 43758.5453; return s - Math.floor(s); };

/** The trees, bushes and bales of the fields around the spot people look at. `reach` is how many meters around it trees stand, the first number for those with all their detail, and bales go four times as far. `most` is how many of one shape there can be. */
export function thingsOf(fields: Field[], ground: Ground, edges: Edges, material: THREE.Material, reach: [number, number], most: number) {
  const group = new THREE.Group(), mine = fields.filter((f) => f.bales || GROWN[f.look]), beds = new Map<string, { g: THREE.InstancedBufferGeometry; at: THREE.InstancedBufferAttribute; own: THREE.InstancedBufferAttribute; count: number }>();
  const bed = (thing: Thing, near: boolean) => {
    const key = `${thing}${near}`;
    let b = beds.get(key);
    if (b) return b;
    const g = thingOf(thing, near), at = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage), own = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage), mesh = new THREE.Mesh(g, material);
    g.setAttribute("aAt", at).setAttribute("aOwn", own);
    mesh.frustumCulled = false; mesh.renderOrder = 11.6;
    group.add(mesh);
    beds.set(key, (b = { g, at, own, count: 0 }));
    return b;
  };
  let last = { x: Infinity, z: Infinity, bales: false };
  return {
    group,
    /** Sets them up around a spot, once it is far enough from the last one. `bales` says whether the grain is harvested. */
    grow(x: number, z: number, bales: boolean) {
      if (bales === last.bales && Math.hypot(x - last.x, z - last.z) < reach[0] * 0.3) return;
      last = { x, z, bales };
      for (const b of beds.values()) b.count = 0;
      const far = (f: Field) => Math.hypot(Math.max(f.box[0] - x, 0, x - f.box[2]), Math.max(f.box[1] - z, 0, z - f.box[3])), some = mine.map((f) => ({ f, away: far(f) })).filter(({ f, away }) => (f.bales ? bales && away < reach[1] * 4 : away < reach[1])).sort((a, b) => a.away - b.away);
      for (const { f } of some) {
        const ax = Math.cos(f.rows), az = Math.sin(f.rows), [thing, apart, tall, wide] = f.bales ? (["bale", BALES[1], 1.3, 1.4] as const) : GROWN[f.look], rows = f.bales ? BALES[0] : ROWS[KINDS[f.look]][0], out = f.bales ? reach[1] * 4 : reach[1], along = x * ax + z * az, across = z * ax - x * az, inside = f.bales ? 7 : 3.5;
        for (let r = Math.floor((across - out) / rows); r * rows < across + out; r++) {
          const c = (r + 0.5) * rows;
          for (const [from, to] of spansOf(f, c)) for (let s = Math.ceil(Math.max(from, along - out) / apart); s * apart < Math.min(to, along + out); s++) {
            const a = hash(r, s), b = hash(s + 9, r), loose = f.bales ? 0.7 : 0.12, l = (s + (a - 0.5) * loose) * apart, e = c + (b - 0.5) * (f.bales ? 2.5 : 0.25), px = l * ax - e * az, pz = l * az + e * ax, away = Math.hypot(px - x, pz - z);
            // Here and there a tree is missing.
            if (away > out || edges.at(px, pz) < inside || (!f.bales && a * 37 % 1 < 0.03)) continue;
            const k = bed(thing, away < reach[0]);
            if (k.count >= most) continue;
            const grown = f.bales ? 1 : 0.82 + 0.36 * b;
            k.at.setXYZW(k.count, px, ground(px, pz), pz, f.bales ? Math.PI / 2 - f.rows + (b - 0.5) * 0.7 : a * 6.283);
            k.own.setXYZW(k.count++, f.look, a, tall * grown, wide * grown);
          }
        }
      }
      for (const b of beds.values()) { b.g.instanceCount = b.count; if (!b.count) continue; for (const a of [b.at, b.own]) { a.needsUpdate = true; a.clearUpdateRanges(); a.addUpdateRange(0, b.count * 4); } }
    },
    /** Takes all of them away. */
    clear() { last.x = Infinity; for (const b of beds.values()) b.count = b.g.instanceCount = 0; },
    /** Sets them up again at the next chance, because something about the fields changed. */
    stale() { last.x = Infinity; },
    count: () => [...beds.values()].reduce((n, b) => n + b.count, 0),
    triangles: () => [...beds.values()].reduce((n, b) => n + (b.count * b.g.index!.count) / 3, 0),
    dispose() { for (const b of beds.values()) b.g.dispose(); },
  };
}
