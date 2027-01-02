// Finds room on the screen for signs that all have to show, such as those of `readings`. Works without a browser, so it can be tested. All numbers are pixels, down from the top.

export type Box = { left: number; right: number; top: number; bottom: number };
/** A sign that belongs over the spot `x`, `y`, with its lower edge there. The spot can lie beside the picture, and even behind the camera when only the direction counts. One that goes `aside` never stands over its place, but leaves that to whatever people look at. */
export type Sign = { x: number; y: number; wide: number; tall: number; aside?: boolean };
/** Where the middle of its lower edge goes. `small` means that its place is out of sight or that it goes `aside`, so only a round mark waits at the edge. `turn` degrees clockwise from up is where the place lies. */
export type Put = { x: number; y: number; small: boolean; turn: number };

/** Room between two signs, how far from its place a sign may stand, and how much room the arrow of a round mark needs at the edge. */
const GAP = 6, FAR = 170, ARROW = 10;
/** How large the round mark is, and how high every sign. */
export const MARK = 34;

const boxAt = (x: number, y: number, wide: number, tall: number): Box => ({ left: x - wide / 2, right: x + wide / 2, top: y - tall, bottom: y });
const holds = (b: Box, x: number, y: number) => x > b.left && x < b.right && y > b.top && y < b.bottom;
const clamp = (n: number, least: number, most: number) => Math.min(most, Math.max(least, n));

/** The free spot nearest to `x`, `y`, or null when nothing is free. A sign touches what is in its way, so the edges of all of that are the only spots to look at. */
function nearest(x: number, y: number, wide: number, tall: number, room: Box, taken: Box[]): [x: number, y: number] | null {
  const xs = [clamp(x, room.left + wide / 2, room.right - wide / 2)], ys = [clamp(y, room.top + tall, room.bottom)];
  for (const b of taken) { xs.push(b.left - wide / 2 - GAP, b.right + wide / 2 + GAP); ys.push(b.top - GAP, b.bottom + tall + GAP); }
  let best: [number, number] | null = null, least = Infinity;
  for (const cx of xs) for (const cy of ys) {
    const far = Math.hypot(cx - x, cy - y);
    if (far >= least) continue;
    const b = boxAt(cx, cy, wide, tall);
    if (b.left < room.left - 0.01 || b.right > room.right + 0.01 || b.top < room.top - 0.01 || b.bottom > room.bottom + 0.01) continue;
    // Half a pixel less than the gap, or a sign would be in the way of the one that it touches.
    if (taken.some((t) => b.left < t.right + GAP - 0.5 && b.right > t.left - GAP + 0.5 && b.top < t.bottom + GAP - 0.5 && b.bottom > t.top - GAP + 0.5)) continue;
    best = [cx, cy]; least = far;
    // The first one is the spot itself, and nothing can be nearer.
    if (cx === xs[0] && cy === ys[0]) return best;
  }
  return best;
}

/** Puts up all signs so that none hides another or lies below what is `taken`, each as near to its place as it can be. One that nobody finds any room for is null. */
export function spread(signs: Sign[], room: Box, taken: Box[]): (Put | null)[] {
  const used = [...taken], out: (Put | null)[] = signs.map(() => null), put = (i: number, at: [number, number], wide: number, tall: number, small: boolean) => {
    const { x, y } = signs[i], [cx, cy] = at;
    used.push(boxAt(cx, cy, wide, tall));
    out[i] = { x: cx, y: cy, small, turn: small ? (Math.atan2(x - cx, cy - tall / 2 - y) * 180) / Math.PI : 0 };
  };
  // Those with their place in sight come first, because they say the most.
  for (const [i, { x, y, wide, tall, aside }] of signs.entries()) {
    const at = !aside && holds(room, x, y) && !taken.some((t) => holds(t, x, y)) && nearest(x, y, wide, tall, room, used);
    if (at && Math.hypot(at[0] - x, at[1] - y) < FAR) put(i, at, wide, tall, false);
  }
  const inner = { left: room.left + ARROW, right: room.right - ARROW, top: room.top + ARROW, bottom: room.bottom - ARROW }, midX = (room.left + room.right) / 2, midY = (room.top + room.bottom) / 2;
  for (const [i, { x, y, aside }] of signs.entries()) {
    if (out[i]) continue;
    // The mark waits where the way from the middle of the picture to the place leaves it. One that goes aside does so at its own height, to the nearer side.
    const dx = x - midX, dy = y - midY, along = Math.min(1, (inner.right - midX - MARK / 2) / Math.abs(dx || 1e-9), (inner.bottom - midY - MARK / 2) / Math.abs(dy || 1e-9));
    const at = nearest(aside && along === 1 ? (dx < 0 ? inner.left : inner.right) : midX + dx * along, midY + dy * along + MARK / 2, MARK, MARK, inner, used);
    if (at) put(i, at, MARK, MARK, true);
  }
  return out;
}

/** Where the middle of a sign goes that grows from `wide` to `long` while the mouse is on it: to the right, or to the left where the end of the room or something that is `taken` is in the way. So it stays under the mouse. */
export function widened({ x, y, wide, tall }: Sign, long: number, room: Box, taken: Box[]): number {
  const right = x - wide / 2 + long / 2, left = x + wide / 2 - long / 2, fits = (cx: number) => { const b = boxAt(cx, y, long, tall); return b.left >= room.left && b.right <= room.right && !taken.some((t) => b.left < t.right && b.right > t.left && b.top < t.bottom && b.bottom > t.top); };
  return fits(right) ? right : fits(left) ? left : clamp(right, room.left + long / 2, room.right - long / 2);
}
