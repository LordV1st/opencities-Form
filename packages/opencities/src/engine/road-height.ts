import type { Ground } from "./hills.ts";

/** Answers how high the road is over a spot, for something that goes along it in a direction: on a bridge when it crosses it, and not when it passes below. `decks` are the roads on bridges, in half meters: width, then east, north and height of each point. */
export function roadHeight(ground: Ground, decks: readonly (readonly number[])[]) {
  type Span = { ax: number; az: number; ay: number; dx: number; dz: number; dy: number; l: number; w: number };
  const spans = decks.flatMap(([w, ...l]) => { const out: Span[] = []; for (let i = 3; i < l.length; i += 3) { const ax = l[i - 3] / 2, az = -l[i - 2] / 2, dx = l[i] / 2 - ax, dz = -l[i + 1] / 2 - az, len = Math.hypot(dx, dz); if (len > 0.1) out.push({ ax, az, ay: l[i - 1] / 2, dx: dx / len, dz: dz / len, dy: l[i + 2] / 2 - l[i - 1] / 2, l: len, w }); } return out; });
  return (x: number, z: number, fx: number, fz: number) => {
    let high = ground(x, z);
    for (const s of spans) { const ox = x - s.ax, oz = z - s.az, along = ox * s.dx + oz * s.dz; if (along < -0.5 || along > s.l + 0.5 || Math.abs(ox * s.dz - oz * s.dx) > s.w / 2 + 1 || Math.abs(fx * s.dx + fz * s.dz) < 0.85) continue; high = Math.max(high, s.ay + s.dy * (along / s.l)); }
    return high;
  };
}
