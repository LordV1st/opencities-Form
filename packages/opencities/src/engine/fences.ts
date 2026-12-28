/** The kinds of fences that `street-things.json` can have, in the order of their numbers there, how long one panel is in meters, and whether its posts have dark paint too. Never move one, because the files count on the order. */
export const FENCES: Record<string, { panel: number; dark?: true }> = {
  /** Steel mats of thin bars, as around most schools and sports grounds. */
  wires: { panel: 2.5 },
  /** Upright boards of wood with gaps. */
  boards: { panel: 2 },
  /** Two rails of wood between posts, as around a meadow. */
  rails: { panel: 2.5 },
  /** Steel mats as in `wires`, with dark gray paint on them and their posts, as around many gardens. */
  darkWires: { panel: 2.5, dark: true },
};
