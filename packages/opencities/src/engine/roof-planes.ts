import * as THREE from "three";
import type { SceneData } from "./build.ts";
import { CONTRIBUTED } from "./data.ts";
import { pairs } from "./facades.ts";
import { footing, type Ground } from "./hills.ts";
import type { Part } from "./parts.ts";

/** A flat piece of a roof: how high it is over a spot, as `up + east * x + north * y`, in meters. */
export type Plane = { up: number; east: number; north: number };
/** One side of a roof on the map, with the outline of the section it belongs to. */
export type Face = Plane & { ring: THREE.Vector2[]; box: THREE.Box2; /** The side of the ring that this piece covers, if not all of it. */ side?: THREE.Vector2[] };
const CELL = 40, SLOPES = { point: 1, gable: 3, slope: 4 };

const inside = (x: number, y: number, ring: THREE.Vector2[]) => { let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) on = !on; } return on; };
const level = (up: number): Plane => ({ up, east: 0, north: 0 });
/** The plane through three spots, or null where they lie in a line. */
function through(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3): Plane | null {
  const n = b.clone().sub(a).cross(c.clone().sub(a));
  return Math.abs(n.z) < 1e-6 ? null : { east: -n.x / n.z, north: -n.y / n.z, up: a.z + (n.x * a.x + n.y * a.y) / n.z };
}

/** The roof of one section as `partGeometry` draws it, piece by piece. A dome or a mansard has no flat side to put something on, so it gives none. */
function facesOf([top2, base2, roof, rise2, turn, look, , , , , ...flat]: Part, foot: number, lift: number): (Plane & { side?: THREE.Vector2[] })[] {
  const ring = pairs(flat), top = top2 / 2 + lift + foot, base = base2 ? base2 / 2 + lift + foot : foot, rise = rise2 / 2, eaves = top - rise;
  let along = new THREE.Vector2(1, 0), longest = 0;
  ring.forEach((a, i) => { const d = ring[(i + 1) % ring.length].clone().sub(a), l = d.length(); if (l > longest) [longest, along] = [l, d.divideScalar(l)]; });
  const reach = (axis: THREE.Vector2) => { const at = ring.map((p) => p.dot(axis)); return [Math.min(...at), Math.max(...at)]; };
  let across = new THREE.Vector2(-along.y, along.x);
  if ((reach(across)[1] - reach(across)[0] > reach(along)[1] - reach(along)[0]) !== (turn === 1 && roof === SLOPES.gable)) [along, across] = [across, along];
  // Without windows, a flat roof ends at the top of its wall. Any other wide one lies a little below it.
  if (!roof) return [level(top - base > 6 && longest > 9 && look !== 3 ? top - 1 : top)];
  if (roof === SLOPES.slope) {
    const bearing = (turn * Math.PI) / 180, down = new THREE.Vector2(Math.sin(bearing), Math.cos(bearing)), [low, high] = reach(down), k = rise / (high - low || 1);
    return [{ up: eaves + high * k, east: -down.x * k, north: -down.y * k }];
  }
  if (roof === SLOPES.gable) {
    const [low, high] = reach(across), ridge = (low + high) / 2, k = rise / ((high - low) / 2 || 1), far = 1e4;
    return [1, -1].map((s) => {
      const m = across.clone().multiplyScalar(ridge), o = across.clone().multiplyScalar(s * far), l = along.clone().multiplyScalar(far);
      return { up: top + ridge * k * s, east: -across.x * k * s, north: -across.y * k * s, side: [m.clone().sub(l), m.clone().add(l), m.clone().add(l).add(o), m.clone().sub(l).add(o)] };
    });
  }
  if (roof === SLOPES.point) {
    const [l0, l1] = reach(along), [w0, w1] = reach(across), long = (l1 - l0) / 2, ridge = long > ((w1 - w0) / 2) * 1.4 ? long - (w1 - w0) / 2 : 0, c = ring.reduce((m, p) => m.add(p), new THREE.Vector2()).divideScalar(ring.length);
    const tip = (p: THREE.Vector2) => (ridge ? along.clone().multiplyScalar((l0 + l1) / 2 + Math.max(-ridge, Math.min(ridge, p.dot(along) - (l0 + l1) / 2))).add(across.clone().multiplyScalar((w0 + w1) / 2)) : c.clone());
    return ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], t = tip(p), s = tip(q), plane = through(new THREE.Vector3(p.x, p.y, eaves), new THREE.Vector3(q.x, q.y, eaves), new THREE.Vector3(t.x, t.y, top)); return plane ? [{ ...plane, side: s.distanceTo(t) > 0.01 ? [p, q, s, t] : [p, q, t] }] : []; });
  }
  return [];
}

/** The roof over any spot, in meters east and north of the middle of the map: the highest piece there, as the viewer draws it. Null where there is none. `faces` has every piece, and `face` says which of them is over a spot. */
export function roofsOf(data: Pick<SceneData, "buildings" | "parts">, ground: Ground) {
  const grid = new Map<string, Face[]>(), faces: Face[] = [], parts = data.parts ?? [], outlines = new Map<number, THREE.Vector2[]>(), feet = new Map<number, ReturnType<typeof footing>>();
  const put = (plane: Plane & { side?: THREE.Vector2[] }, ring: THREE.Vector2[]) => {
    const box = new THREE.Box2().setFromPoints(ring), face = { ...plane, ring, box };
    faces.push(face);
    for (let i = Math.floor(box.min.x / CELL); i <= Math.floor(box.max.x / CELL); i++) for (let j = Math.floor(box.min.y / CELL); j <= Math.floor(box.max.y / CELL); j++) { const key = `${i},${j}`, at = grid.get(key); if (at) at.push(face); else grid.set(key, [face]); }
  };
  // Sections share the footing of their building, as in `partGeometry`.
  for (const p of parts) if (p[8] < CONTRIBUTED || !p[1]) { const at = outlines.get(p[8]), ring = pairs(p.slice(10) as number[]); if (at) at.push(...ring); else outlines.set(p[8], ring); }
  for (const p of parts) if (!outlines.has(p[8])) outlines.set(p[8], pairs(p.slice(10) as number[]));
  for (const [group, ring] of outlines) feet.set(group, footing(ground, ring));
  for (const p of parts) { const { foot, rise } = feet.get(p[8])!, ring = pairs(p.slice(10) as number[]); for (const face of facesOf(p, foot, rise)) put(face, ring); }
  for (const [, height, ...flat] of data.buildings) { const ring = pairs(flat), { foot, rise } = footing(ground, ring), h = height / 2 + rise; put(level(foot + (h > 7 ? h - 1 : h)), ring); }
  const at = new THREE.Vector2();
  const face = (x: number, y: number): Face | null => {
    let best: Face | null = null, high = -Infinity;
    for (const f of grid.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? []) {
      const up = f.up + f.east * x + f.north * y;
      if (up <= high || !f.box.containsPoint(at.set(x, y)) || !inside(x, y, f.ring) || (f.side && !inside(x, y, f.side))) continue;
      best = f; high = up;
    }
    return best;
  };
  return Object.assign((x: number, y: number): Plane | null => { const f = face(x, y); return f && { up: f.up, east: f.east, north: f.north }; }, { face, faces });
}
