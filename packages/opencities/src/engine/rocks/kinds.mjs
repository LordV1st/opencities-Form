/** The scans of real rock, in the order in which they lie in `scans.ts`: their name at Poly Haven, how strongly their light and dark is kept, and how many meters of the wall one covers before it repeats. They are drawn larger than they are, because people see the wall from across the shaft. */
export const ROCKS = {
  soil: { scan: "coast_sand_03", contrast: 0.9, wide: 5 },
  marl: { scan: "quarry_wall_02", contrast: 1.1, wide: 7 },
  beds: { scan: "cliff_side", contrast: 1, wide: 9 },
  shale: { scan: "dark_rock_02", contrast: 1.1, wide: 8 },
  massive: { scan: "rock_face_03", contrast: 1, wide: 10 },
};
