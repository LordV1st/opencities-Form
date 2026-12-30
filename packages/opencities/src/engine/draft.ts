import * as THREE from "three";
import { early } from "./aside.ts";
import { type Draft, type DraftHouse, groundOfDraft, housesOf, largeOf } from "./draft-shapes.ts";
import { draftFragment, draftVertex, stemFragment, stemVertex } from "./draft-shaders.ts";
import { HEDGES } from "./hedge-kinds.ts";
import { hedgesOf } from "./hedges.ts";
import type { Ground } from "./hills.ts";
import { growsOf, lawnOf, reachOf } from "./lawn.ts";
import type { Part } from "./parts.ts";
import { BESIDE_HOUSES } from "./turns.ts";

type Host = {
  draft: Draft; /** The ground with its streets, as people see it. */ ground: Ground; scene: THREE.Scene; renderer: THREE.WebGLRenderer; camera: THREE.PerspectiveCamera;
  uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; small: boolean;
  /** From latitude and longitude to meters east and south of the middle of the map. */ spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  /** Stands sections up in the look of the city, and gives a way to take them down again. */ stand: (parts: Part[], fresh: boolean) => () => void;
  /** Draws the shadows of the houses again. */ shade: () => void;
  /** Lets the page answer in between. */ rest: () => Promise<void>;
  still: boolean; /** Whether it takes the place of another draft, so nothing has to fade in. */ over: boolean; wake: () => void;
};
/** How many houses are made in one step, how many seconds the ground takes to fade in, and from how many meters hedges and small trees show. */
const STEP = 8, FADE = 0.7, HEDGE = 420;
/** Where the houses stand, without their colors. */
const placesOf = (houses: DraftHouse[]) => JSON.stringify(houses.map(({ kinds, at, turn, flip }) => [kinds, at, turn, flip]));

/**
 * Houses with their gardens that a page stands on the map although nobody has built them, such as what a plan would allow. They look like the rest of the city and throw shadows as it does, and the real map lies under them unchanged.
 */
export function draftOf({ draft, ground, scene, renderer, camera, uniforms: city, defines, small, spot, stand, shade, rest, still, over, wake }: Host) {
  const from = spot(draft.at), group = new THREE.Group(), uShown = { value: still || over ? 1 : 0 }, uniforms = { ...city, uShown, /** How far blades of grass grow, in meters. */ uBlades: { value: reachOf(small) } };
  scene.add(group);
  const paint = new THREE.ShaderMaterial({ defines, vertexShader: draftVertex, fragmentShader: draftFragment, uniforms, /* Among the solid things and before all that stand on it, so it can't cover anybody's feet. */ transparent: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, depthWrite: false, side: THREE.DoubleSide,
    // Leaves the mark of open water, so the real streets, which are drawn for whoever walks, stay out of the new ones. See `DRY` in streets.ts.
    ...BESIDE_HOUSES, stencilRef: 2, stencilWriteMask: 2, stencilZPass: THREE.ReplaceStencilOp }), soil = new THREE.Mesh(new THREE.BufferGeometry(), paint);
  // Over the photo, the painted streets and what grows on the fields.
  soil.renderOrder = 5.7; soil.visible = false; group.add(soil);
  const spots = (flat: readonly number[]) => { const out: [number, number][] = []; for (let i = 0; i < flat.length; i += 2) out.push([from[0] + flat[i], from[1] - flat[i + 1]]); return out; }, kindOf = (name: string) => Object.keys(HEDGES).indexOf(name);
  const green = hedgesOf({
    hedges: draft.hedges.map(({ kind, wide, tall, line }) => ({ kind: kindOf(kind), wide, tall, line: spots(line) })),
    bushes: draft.trees.map(({ kind, at, wide, tall, foot }) => { const [[x, z]] = spots(at); return { kind: kindOf(kind), x, z, wide, tall, foot }; }),
    ground, group, uniforms, defines, small, far: HEDGE, blades: true, wake,
  });
  // The kit for hedges draws the crowns, and leaves the stems to whoever plants them.
  const stem = new THREE.CylinderGeometry(0.05, 0.075, 1, 7, 1, true).translate(0, 0.5, 0), bark = new THREE.ShaderMaterial({ defines, vertexShader: stemVertex, fragmentShader: stemFragment, uniforms });
  const stems = new THREE.InstancedMesh(stem, bark, draft.trees.length), m = new THREE.Matrix4();
  draft.trees.forEach(({ at, foot, tall }, i) => { const [[x, z]] = spots(at); stems.setMatrixAt(i, m.makeScale(1, foot + tall * 0.4 + 0.2, 1).setPosition(x, ground(x, z) - 0.2, z)); });
  stems.renderOrder = 11; stems.frustumCulled = false; group.add(stems);

  let lawn: ReturnType<typeof lawnOf> | null = null, up: (() => void)[] = [], round = 0, standing = 0, wanted = draft.houses.length, walls: Part[] = [], /** Where the houses of `walls` stand, and where those stand whose shadows are drawn. */ places = "[]", shaded = "[]";
  const own = {
    /** What stops a walk and a tap: the walls and roofs of the houses, without windows and everything else that is small. */
    get walls() { return walls; },
    /** Stands these houses up a few at a time, so that nothing stutters. Each of them takes the place of those that stood there before. */
    async build(houses: DraftHouse[]) {
      const mine = ++round, old = up, first = !old.length, all = housesOf({ kinds: draft.kinds, houses }, from), next: (() => void)[] = [], to = placesOf(houses);
      up = next; standing = 0; wanted = all.length;
      if (to !== places) { places = to; walls = all.flatMap(largeOf); lawn?.built(walls); }
      for (let i = 0; i < all.length; i += STEP) {
        next.push(stand(all.slice(i, i + STEP).flat(), first && !still)); old.shift()?.();
        standing = Math.min(all.length, i + STEP); wake(); await rest();
        if (mine !== round) { for (const down of old.splice(0)) down(); return; }
      }
      for (const down of old.splice(0)) down();
      // Other colors throw the same shadows.
      if (shaded !== places) { shaded = places; shade(); }
      wake();
    },
    /** Lays the ground, a piece at a time. */
    async lay() {
      const shape = await groundOfDraft(draft.floors, from, ground, rest), grows = group.parent && await growsOf(shape, rest);
      if (!grows || !group.parent) return shape.dispose();
      soil.geometry = shape; lawn = lawnOf({ soil: shape, grows, ground, group, renderer, camera, uniforms, defines, small }); lawn.built(walls);
      // The graphics chip learns to draw the blades now, and not in the picture in which someone comes close.
      await early(renderer, group, scene).catch(() => {});
      soil.visible = true; wake();
    },
    step(dt: number, x: number, z: number, sunUp: boolean) {
      if (soil.visible && uShown.value < 1) { uShown.value = Math.min(1, uShown.value + dt / FADE); wake(); }
      green.step(x, z, camera.position, sunUp); if (soil.visible) lawn?.step();
    },
    again() { green.again(); lawn?.again(); },
    /** How many houses stand so far, out of how many, how much of the ground shows, from 0 to 1, and how many blades of grass are drawn. */
    status: () => ({ houses: standing, of: wanted, shown: soil.visible ? uShown.value : 0, blades: lawn?.status() ?? 0 }),
    dispose() {
      // Even houses that were still going up may be in the shadows by now.
      const stood = up.length > 0 || shaded !== "[]";
      round++; for (const down of up.splice(0)) down(); green.dispose(); lawn?.dispose(); group.removeFromParent(); for (const it of [soil.geometry, paint, stem, bark, stems]) it.dispose();
      if (stood) shade();
      wake();
    },
  };
  return own;
}
export type Drafted = ReturnType<typeof draftOf>;
