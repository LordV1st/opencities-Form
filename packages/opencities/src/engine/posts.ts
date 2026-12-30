import type { Ray } from "three";

/** Something small that stands upright, such as a wayside cross: its middle in meters east and south, its foot, how tall it is, and how far it reaches from its middle. */
export type Post = { x: number; z: number; low: number; tall: number; wide: number };

/** Which one a ray meets first, by its place in the list, and how far away. `slack` is how far beside it still counts, in meters for each meter of distance, because a finger is wider than a cross. What is smaller than `least`, in the same measure, nobody sees from there, so a tap doesn't mean it. */
export function postUnder({ origin: o, direction: d }: Pick<Ray, "origin" | "direction">, posts: Post[], slack = 0, least = 0) {
  let first: { i: number; far: number } | null = null;
  posts.forEach(({ x, z, low, tall, wide }, i) => {
    const [ex, ez] = [o.x - x, o.z - z], away = Math.hypot(ex, ez, o.y - low - tall / 2), room = slack * away, a = d.x * d.x + d.z * d.z || 1e-12, b = ex * d.x + ez * d.z, c = ex * ex + ez * ez - (wide + room) ** 2, root = b * b - a * c;
    if (root < 0 || Math.max(tall, wide * 2) < least * away) return;
    // Where the ray is beside its middle, and where it is as high as the post.
    const beside = [(-b - Math.sqrt(root)) / a, (-b + Math.sqrt(root)) / a], fall = d.y || 1e-12, level = [low - room, low + tall + room].map((y) => (y - o.y) / fall).sort((p, q) => p - q);
    const far = Math.max(0, beside[0], level[0]);
    if (far <= Math.min(beside[1], level[1]) && far < (first?.far ?? Infinity)) first = { i, far };
  });
  return first as { i: number; far: number } | null;
}
