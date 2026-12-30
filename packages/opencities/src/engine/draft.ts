import * as THREE from "three";
import { type Draft, type DraftHouse, groundOfDraft, housesOf } from "./draft-shapes.ts";
import { draftFragment, draftVertex, stemFragment, stemVertex } from "./draft-shaders.ts";
import { HEDGES } from "./hedge-kinds.ts";
import { hedgesOf } from "./hedges.ts";
import type { Ground } from "./hills.ts";
import type { Part } from "./parts.ts";

type Host = {
  draft: Draft; /** The ground with its streets, as people see it. */ ground: Ground; scene: THREE.Scene;
  uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; small: boolean;
  /** From latitude and longitude to meters east and south of the middle of the map. */ spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  /** Stands sections up in the look of the city, and gives a way to take them down again. */ stand: (parts: Part[], fresh: boolean) => () => void;
  /** Draws the shadows of the houses again. */ shade: () => void;
  /** Lets the page answer in between. */ rest: () => Promise<void>;
  still: boolean; wake: () => void;
};
/** How many houses are made in one step, how many seconds the ground takes to fade in, and from how many meters hedges and small trees show. */
const STEP = 8, FADE = 0.7, HEDGE = 420;
/** Walls that stop someone who walks: at least so many square meters, and starting below so many meters. */
const WALL = 1.2, HEAD = 2;

/** How many square meters a section covers. */
const areaOf = (p: Part) => { const ring = p.slice(10) as number[]; let sum = 0; for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length; sum += ring[i] * ring[j + 1] - ring[j] * ring[i + 1]; } return Math.abs(sum) / 8; };

/**
 * Houses with their gardens that a page stands on the map although nobody has built them, such as what a plan would allow. They look like the rest of the city and throw shadows as it does, and the real map lies under them unchanged.
 */
export function draftOf({ draft, ground, scene, uniforms, defines, small, spot, stand, shade, rest, still, wake }: Host) {
  const from = spot(draft.at), group = new THREE.Group(), uShown = { value: still ? 1 : 0 };
  scene.add(group);
  const paint = new THREE.ShaderMaterial({ defines, vertexShader: draftVertex, fragmentShader: draftFragment, uniforms: { ...uniforms, uShown }, transparent: true, depthWrite: false, side: THREE.DoubleSide }), shape = groundOfDraft(draft.floors, from, ground);
  // Over the photo and the painted streets, and under the shadows on the ground.
  group.add(Object.assign(new THREE.Mesh(shape, paint), { renderOrder: 5.6 }));
  const spots = (flat: readonly number[]) => { const out: [number, number][] = []; for (let i = 0; i < flat.length; i += 2) out.push([from[0] + flat[i], from[1] - flat[i + 1]]); return out; }, kindOf = (name: string) => Object.keys(HEDGES).indexOf(name);
  const green = hedgesOf({
    hedges: draft.hedges.map(({ kind, wide, tall, line }) => ({ kind: kindOf(kind), wide, tall, line: spots(line) })),
    bushes: draft.trees.map(({ kind, at, wide, tall, foot }) => { const [[x, z]] = spots(at); return { kind: kindOf(kind), x, z, wide, tall, foot }; }),
    ground, group, uniforms, defines, small, far: HEDGE, wake,
  });
  // The kit for hedges draws the crowns, and leaves the stems to whoever plants them.
  const stem = new THREE.CylinderGeometry(0.05, 0.075, 1, 7, 1, true).translate(0, 0.5, 0), bark = new THREE.ShaderMaterial({ defines, vertexShader: stemVertex, fragmentShader: stemFragment, uniforms });
  const stems = new THREE.InstancedMesh(stem, bark, draft.trees.length), m = new THREE.Matrix4();
  draft.trees.forEach(({ at, foot, tall }, i) => { const [[x, z]] = spots(at); stems.setMatrixAt(i, m.makeScale(1, foot + tall * 0.4 + 0.2, 1).setPosition(x, ground(x, z) - 0.2, z)); });
  stems.renderOrder = 11; stems.frustumCulled = false; group.add(stems);

  let up: (() => void)[] = [], round = 0, standing = 0, wanted = draft.houses.length, walls: Part[] = [];
  const own = {
    draft,
    /** What stops a walk and a tap: the walls of the houses, without windows and everything else that is small. */
    get walls() { return walls; },
    /** Stands these houses up a few at a time, so that nothing stutters. Each of them takes the place of those that stood there before. */
    async build(houses: DraftHouse[]) {
      const mine = ++round, old = up, first = !old.length, all = housesOf({ kinds: draft.kinds, houses }, from), next: (() => void)[] = [];
      up = next; standing = 0; wanted = all.length; walls = all.flatMap((parts) => parts.filter((p) => p[1] < HEAD * 2 && areaOf(p) > WALL));
      for (let i = 0; i < all.length; i += STEP) {
        next.push(stand(all.slice(i, i + STEP).flat(), first && !still)); old.shift()?.();
        standing = Math.min(all.length, i + STEP); wake(); await rest();
        if (mine !== round) { for (const down of old.splice(0)) down(); return; }
      }
      for (const down of old.splice(0)) down();
      shade(); wake();
    },
    step(dt: number, x: number, z: number, eye: THREE.Vector3, sunUp: boolean) {
      if (uShown.value < 1) { uShown.value = Math.min(1, uShown.value + dt / FADE); wake(); }
      green.step(x, z, eye, sunUp);
    },
    again() { green.again(); },
    /** How many houses stand so far, out of how many, and how much of the ground shows, from 0 to 1. */
    status: () => ({ houses: standing, of: wanted, shown: uShown.value }),
    dispose() { round++; for (const down of up.splice(0)) down(); green.dispose(); group.removeFromParent(); for (const it of [shape, paint, stem, bark, stems]) it.dispose(); shade(); wake(); },
  };
  return own;
}
export type Drafted = ReturnType<typeof draftOf>;
