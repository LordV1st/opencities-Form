// Finds room on the screen for signs that all have to show, such as those of `readings`. Works without a browser, so it can be tested. All numbers are pixels, down from the top.

export type Box = { left: number; right: number; top: number; bottom: number };
/** A sign that belongs over the spot `x`, `y`, with its lower edge there. The spot can lie beside the picture, and even behind the camera when only the direction counts. One that goes `aside` never stands over its place, but leaves that to whatever people look at. */
export type Sign = { x: number; y: number; wide: number; tall: number; aside?: boolean; /** How wide it is with everything that it can say. It grows to that where it hides nothing, and `grown` says that it already has, so that it doesn't change its mind with every step of the map. */ long?: number; grown?: boolean };
/** Where the middle of its lower edge goes. `small` means that its place is out of sight or that it goes `aside`, so only a round mark waits at the edge. `turn` degrees clockwise from up is where the place lies. */
export type Put = { x: number; y: number; small: boolean; turn: number; /** Whether it has room for everything that it can say. */ long?: boolean };

/** Room between two signs, how far from its place a sign may stand, and how much room the arrow of a round mark needs at the edge. */
const GAP = 6, FAR = 170, ARROW = 10, /** So much room more than it needs has to be there before a sign grows. */ SPARE = 24;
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
    const far = Math.hypot(cx - x, cy - y), b = boxAt(cx, cy, wide, tall);
    if (far >= least || b.left < room.left - 0.01 || b.right > room.right + 0.01 || b.top < room.top - 0.01 || b.bottom > room.bottom + 0.01) continue;
    // Half a pixel less than the gap, or a sign would be in the way of the one that it touches.
    if (taken.some((t) => b.left < t.right + GAP - 0.5 && b.right > t.left - GAP + 0.5 && b.top < t.bottom + GAP - 0.5 && b.bottom > t.top - GAP + 0.5)) continue;
    best = [cx, cy]; least = far;
  }
  return best;
}

/** Puts up all signs so that none hides another or lies below what is `taken`, each as near to its place as it can be. One that nobody finds any room for is null. */
export function spread(signs: Sign[], room: Box, taken: Box[]): (Put | null)[] {
  const used = [...taken], boxes: Box[] = [], out: (Put | null)[] = signs.map(() => null), put = (i: number, at: [number, number], wide: number, tall: number, small: boolean) => {
    const { x, y } = signs[i], [cx, cy] = at;
    boxes[i] = boxAt(cx, cy, wide, tall); used.push(boxes[i]);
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
  // Only once all of them have a spot, some say more, so that none has to go for it.
  for (const [i, { x, y, long, grown, tall }] of signs.entries()) {
    const now = out[i];
    if (!long || !now || now.small) continue;
    const others = used.filter((b) => b !== boxes[i]), wide = long + (grown ? 0 : SPARE), at = nearest(x, y, wide, tall, room, others);
    if (!at || Math.hypot(at[0] - now.x, at[1] - now.y) > wide / 2) continue;
    used.splice(used.indexOf(boxes[i]), 1, boxAt(at[0], at[1], long, tall)); out[i] = { ...now, x: at[0], y: at[1], long: true };
  }
  return out;
}
