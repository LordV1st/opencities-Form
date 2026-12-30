import * as THREE from "three";
import { type Coated, coatsOver } from "./coat.ts";
import { draftFragment, draftVertex } from "./draft-shaders.ts";
import { AMONG_NEW, BESIDE_HOUSES, NEW_LAND, NEW_MARK } from "./turns.ts";

/** How far from its new ground the real one is still looked at, in meters. */
const ROOM = 30;

type Host = { /** From `groundOfDraft`. */ shape: THREE.BufferGeometry; group: THREE.Group; /** The real ground, where it has hills. */ terrain: Coated | null; defines: Record<string, unknown>; /** `uShown` is how much of the new ground shows, from 0 to 1. */ uniforms: Record<string, THREE.IUniform> };

/**
 * The ground of a draft, which lies over the real one: over the photo, the painted streets and what grows on the fields, and before all that stands on it, so it can't cover anybody's feet.
 *
 * Once it has faded in, most of it is drawn before the real ground, which the graphics chip then skips there. That takes four steps, because it is drawn as if a little nearer, and nothing that stands on it may notice:
 * its nearer depth, its colors where they are in front of everything else of it, so that a rise hides what lies behind it, and once the real ground and its crops are through, that depth is cleared again and the one of the real ground takes its place. At its usual turn it fills in what is left: the pieces close to water, which have to wait for it as houses do, and the foot of a house, where the real ground hides the part of the wall that goes into it.
 */
export function soilOf({ shape, group, terrain, defines, uniforms }: Host) {
  const owned: { dispose: () => void }[] = [shape], all = new THREE.Group(), first = new THREE.Group();
  const add = (to: THREE.Group, order: number, g: THREE.BufferGeometry, m: THREE.ShaderMaterial | THREE.ShaderMaterial[]) => { const mesh = new THREE.Mesh(g, m); mesh.renderOrder = order; to.add(mesh); owned.push(...[m].flat()); };
  const skin = (more: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({ defines, vertexShader: draftVertex, fragmentShader: draftFragment, uniforms, depthWrite: false, side: THREE.DoubleSide, ...BESIDE_HOUSES, ...more });
  shape.computeBoundingBox(); shape.boundingSphere = shape.boundingBox!.getBoundingSphere(new THREE.Sphere());
  // Among the solid things, so it isn't `transparent`. It leaves the mark of open water, so the real streets, which are drawn for whoever walks, stay out of the new ones. See `DRY` in streets.ts.
  add(all, NEW_LAND.usual, shape, skin({ transparent: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, stencilRef: 2, stencilWriteMask: 2, stencilZPass: THREE.ReplaceStencilOp }));
  let follow = () => {};
  if (terrain && shape.groups[0].count) {
    /** Changes the depth, and no color. */
    const unseen = (vertexShader: string, more?: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({ vertexShader, fragmentShader: "void main() { gl_FragColor = vec4(0.0); }", colorWrite: false, side: THREE.DoubleSide, ...AMONG_NEW, ...more });
    // A list of paints draws only the groups of a shape, which here are the pieces away from water.
    add(first, NEW_LAND.first[0], shape, [unseen(draftVertex, NEW_MARK)]);
    add(first, NEW_LAND.first[1], shape, [skin({ defines: { ...defines, COLORED: 1 }, ...AMONG_NEW })]);
    // As far away as can be, over the whole picture. It is left out with the new ground, whose place it shares for that. Beside another map, `teach` in beside.ts looks for "void main()" and would leave out what is as far away as this, which is no spot of either map. So it is written in another way.
    const sky = new THREE.PlaneGeometry(2, 2); sky.boundingSphere = shape.boundingSphere; owned.push(sky);
    add(first, NEW_LAND.first[2], sky, unseen("void main() { gl_Position = vec4(position.xy, 0.9999999, 1.0); }", { fragmentShader: "#define clear main\nvoid clear() { gl_FragColor = vec4(0.0); }", depthFunc: THREE.AlwaysDepth, stencilWriteMask: 2, stencilZPass: THREE.ReplaceStencilOp }));
    const real = coatsOver({ mesh: terrain.mesh, material: terrain.material }, [unseen("void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }")], NEW_LAND.first[3], shape.boundingBox!.clone().expandByScalar(ROOM));
    // Once now, so that its shader is built together with the others.
    real.dress(); first.add(real.group); owned.push(real); follow = real.dress;
  }
  first.visible = all.visible = false; all.add(first); group.add(all);
  return {
    get visible() { return all.visible; },
    set visible(on: boolean) { all.visible = on; },
    /** Has to follow the real ground, whose shapes change when someone comes closer. */
    step() { first.visible = uniforms.uShown.value >= 1; if (first.visible) follow(); },
    dispose() { all.removeFromParent(); for (const it of owned) it.dispose(); },
  };
}
