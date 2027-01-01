/** How a kind of fence or wall is made: how long one panel is in meters, and its posts, if they aren't the round ones of steel. */
export type FenceKind = { panel: number; /** What its panels leave open to look through: a mesh of steel bars, or all but a few level wires. */ see?: "mesh" | "strands"; post?: "squarePost" | "darkPost" | "woodPost" | "whitePost" | "stake" | "girder" | /** A wall, or a fence without any. */ null; /** How thick a wall is, in meters. A fence takes less. */ thick?: number };
/** The kinds of fences and walls that `street-things.json` can have, in the order of their numbers there. Never move one, because the files count on the order. */
export const FENCES: Record<string, FenceKind> = {
  /** Steel mats of thin bars, as around most schools and sports grounds. */
  wires: { panel: 2.5, see: "mesh" },
  /** Upright boards of wood with gaps. */
  boards: { panel: 2 },
  /** Two rails of wood between posts, as around a meadow. */
  rails: { panel: 2.5 },
  /** The same steel mats in dark gray between square posts, as around many companies. */
  mats: { panel: 2.5, see: "mesh", post: "squarePost" },
  /** Steel mats as in `wires`, with dark gray paint on them and their round posts, as around many gardens. */
  darkWires: { panel: 2.5, see: "mesh", post: "darkPost" },
  /** One round rail of pine on round posts, as beside many wayside crosses. */
  pole: { panel: 2.1, post: "woodPost" },
  /** Three white rails between square white posts. */
  whiteRails: { panel: 2, post: "whitePost" },
  /** Thin bars of dark iron with pointed tips between square posts, as around graves and chapels. */
  spears: { panel: 1.5, post: "squarePost" },
  /** Four wires between stakes of wood, as around most pastures. */
  strands: { panel: 4, see: "strands", post: "stake" },
  /** A railing of upright bars under a handrail, as on walls and beside steps. */
  bars: { panel: 2, post: "squarePost" },
  /** A guard rail of folded steel beside a road. */
  guard: { panel: 4, post: "girder" },
  /** A wall against noise, of boards between steel girders. */
  noise: { panel: 4, post: "girder", thick: 0.12 },
  /** Walls without posts: bare concrete, plaster, rough stone and brick. */
  concrete: { panel: 3, post: null, thick: 0.2 },
  plaster: { panel: 3, post: null, thick: 0.22 },
  stone: { panel: 2, post: null, thick: 0.4 },
  brick: { panel: 2, post: null, thick: 0.24 },
};
/** How far people and lines stay from the middle of a fence or a wall, in meters. */
export const halfOf = (kind: string) => Math.max(0.3, FENCES[kind].thick ?? 0) / 2;
