// The street that someone taps, with what was counted there. It loads only in places with a traffic.json.
import * as THREE from "three";
import { type Count, streetFinder, type TrafficFile } from "./flows.ts";
import type { Ground } from "./hills.ts";
import { walked } from "./road-events.ts";
import { LATE_BESIDE_HOUSES } from "./turns.ts";

export type StreetFacts = Omit<Count, "flow" | "guess"> & { name?: string; url: string };
const WIDE = 5, STEP = 8, ABOVE = 0.35;
/** Finds counted streets, and marks the whole stretch that a count holds for. */
export function countedOf({ file, find = streetFinder(file), ground, scene }: { file: TrafficFile; find?: ReturnType<typeof streetFinder>; ground: Ground; scene: THREE.Scene }) {
  const paint = new THREE.MeshBasicMaterial({ color: "#ffd257", /* Mixed with the road among the solid things, so that vehicles come after it and keep their own color. The picture itself stays solid, or the page shines through. */ transparent: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide, ...LATE_BESIDE_HOUSES });
  let mark: THREE.Mesh | null = null, chosen: number | null = null;
  /** A ribbon along all streets of a count, laid on the ground. */
  const ribbon = (count: number) => {
    const xyz: number[] = [], index: number[] = [];
    for (const [c, , , ...l] of file.streets) if (c === count) {
      const points = walked(Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2] / 2, l[i * 2 + 1] / 2] as const), STEP);
      points.forEach(({ x, y }, i) => {
        const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], long = Math.hypot(b.x - a.x, b.y - a.y) || 1, ox = ((b.y - a.y) / long) * WIDE, oy = ((a.x - b.x) / long) * WIDE, at = xyz.length / 3;
        for (const s of [-1, 1]) xyz.push(x + ox * s, ground(x + ox * s, -(y + oy * s)) + ABOVE, -(y + oy * s));
        if (i) index.push(at - 2, at - 1, at, at - 1, at + 1, at);
      });
    }
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3)).setIndex(index);
  };
  const clear = () => { if (!mark) return; scene.remove(mark); mark.geometry.dispose(); mark = null; };
  return {
    /** What was counted on the street at a spot on the ground, or null. `slack` is how far beside its middle a tap may be, in meters. */
    at(x: number, z: number, slack: number) { const hit = find(x, -z, slack); return hit && !file.counts[file.streets[hit.street][0]].guess ? hit.street : null; },
    /** Marks the stretch, or none, and says what was counted there. */
    choose(street: number | null): StreetFacts | null {
      clear();
      chosen = street;
      if (street === null) return null;
      const [count, name] = file.streets[street], { flow: _, guess: __, ...facts } = file.counts[count];
      mark = new THREE.Mesh(ribbon(count), paint);
      mark.renderOrder = 9; mark.frustumCulled = false;
      scene.add(mark);
      return { ...facts, ...(file.names[name] && { name: file.names[name] }), url: facts.url ?? file.url };
    },
    get chosen() { return chosen; },
    dispose() { clear(); paint.dispose(); },
  };
}
export type Counted = ReturnType<typeof countedOf>;
