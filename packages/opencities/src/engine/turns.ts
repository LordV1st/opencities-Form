import * as THREE from "three";

/**
 * When a house is drawn. The ground has 5. A house comes `first`, so the graphics chip never works out ground that nobody sees behind it, which is much of a street. Close to water it keeps its `usual` turn, because water opens the ground and forgets what is in front of it.
 */
export const HOUSES = { first: 4.5, usual: 10 };

/** The bit in the stencil that says a house shows there. Shadows, water and blades of grass use the lower ones, and the shaft the higher ones. */
const HOUSE = 0x20;
/** The bit that says new ground shows there, which is drawn before the real one under it. */
const NEW = 0x10;
/** The mark that water.ts leaves where it opens the ground. */
const WATER = 2;
/** Leaves the mark. */
export const HOUSE_MARK = { stencilWrite: true, stencilRef: HOUSE, stencilWriteMask: HOUSE, stencilZPass: THREE.ReplaceStencilOp } as const;
/** For the ground and whatever else is solid and covers it, which takes the marks away where it hides a house or new ground. */
export const HOUSE_GONE = { ...HOUSE_MARK, stencilRef: 0, stencilWriteMask: HOUSE | NEW } as const;
/** For what is laid on the real ground without a depth of its own and drawn as if a little nearer, such as fields. From far away that can be many meters, so without this it would cover the houses in front of it, and new ground too. */
export const BESIDE_HOUSES = { stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilFuncMask: HOUSE | NEW, stencilWriteMask: 0 } as const;
/** The same for what comes after `NEW_LAND.usual` and may lie on new ground. */
export const LATE_BESIDE_HOUSES = { ...BESIDE_HOUSES, stencilFuncMask: HOUSE } as const;
/** The same for what lies on dry ground only. */
export const DRY_BESIDE_HOUSES = { ...BESIDE_HOUSES, stencilFuncMask: HOUSE | NEW | WATER } as const;

/** When leaves are drawn that lie under the trees: after the ground and open water, and before standing crops in fields.ts, which have 5.65. */
export const LITTER = 5.62;
/** When the new ground of a draft is drawn: at its `usual` turn, or in the four steps of `soilOf` in soil.ts, two before the real ground, its depth and then its colors, and two after what grows on it. */
export const NEW_LAND = { first: [4.6, 4.7, 5.69, 5.691], usual: 5.7 };
/** For new ground that comes before the real one. It keeps clear of the houses, and leaves its mark. */
export const NEW_MARK = { ...LATE_BESIDE_HOUSES, stencilRef: NEW, stencilWriteMask: NEW, stencilZPass: THREE.ReplaceStencilOp } as const;
/** For what changes the depth only where new ground shows. It can leave the mark of open water. */
export const AMONG_NEW = { stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: NEW | WATER, stencilFuncMask: NEW, stencilWriteMask: 0 } as const;
