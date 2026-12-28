/** The kinds of fences that `street-things.json` can have, in the order of their numbers there, how long one panel is in meters, whether light falls through its mesh, and the shape of its posts if they aren't round. Never move one, because the files count on the order. */
export const FENCES: Record<string, { panel: number; mesh?: true; post?: "squarePost" | "darkPost" | "woodPost" | "whitePost" }> = {
  /** Steel mats of thin bars, as around most schools and sports grounds. */
  wires: { panel: 2.5, mesh: true },
  /** Upright boards of wood with gaps. */
  boards: { panel: 2 },
  /** Two rails of wood between posts, as around a meadow. */
  rails: { panel: 2.5 },
  /** The same steel mats in dark gray between square posts, as around many companies. */
  mats: { panel: 2.5, mesh: true, post: "squarePost" },
  /** Steel mats as in `wires`, with dark gray paint on them and their round posts, as around many gardens. */
  darkWires: { panel: 2.5, mesh: true, post: "darkPost" },
  /** One round rail of pine on round posts, as beside many wayside crosses. */
  pole: { panel: 2.1, post: "woodPost" },
  /** Three white rails between square white posts. */
  whiteRails: { panel: 2, post: "whitePost" },
  /** Thin bars of dark iron with pointed tips between square posts, as around graves and chapels. */
  spears: { panel: 1.5, post: "squarePost" },
};
