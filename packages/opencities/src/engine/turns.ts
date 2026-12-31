import * as THREE from "three";

/**
 * When a house is drawn. The ground has 5. A house comes `first`, so the graphics chip never works out ground that nobody sees behind it, which is much of a street. Close to water it keeps its `usual` turn, because water opens the ground and forgets what is in front of it.
 */
export const HOUSES = { first: 4.5, usual: 10 };

/** The bit in the stencil that says a house shows there. Shadows, water and blades of grass use the lower ones, and the shaft the higher ones. */
const HOUSE = 0x20;
/** The mark that water.ts leaves where it opens the ground. */
const WATER = 2;
/** Leaves the mark. */
export const HOUSE_MARK = { stencilWrite: true, stencilRef: HOUSE, stencilWriteMask: HOUSE, stencilZPass: THREE.ReplaceStencilOp } as const;
/** For the ground and whatever else is solid and covers it, which takes the mark away where it hides a house. */
export const HOUSE_GONE = { ...HOUSE_MARK, stencilRef: 0 } as const;
/** For what is laid on the ground without a depth of its own and drawn as if a little nearer, such as fields. From far away that can be many meters, so without this it would cover the houses in front of it. Whoever leaves a mark of its own too gives it a `stencilRef` without the bit of the houses. */
export const BESIDE_HOUSES = { stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilFuncMask: HOUSE, stencilWriteMask: 0 } as const;
/** The same for what lies on dry ground only. */
export const DRY_BESIDE_HOUSES = { ...BESIDE_HOUSES, stencilFuncMask: HOUSE | WATER } as const;

/** When leaves are drawn that lie under the trees: after the ground and open water, and before standing crops in fields.ts, which have 5.65. */
export const LITTER = 5.62;
