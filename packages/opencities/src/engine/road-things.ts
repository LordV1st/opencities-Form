import type { Part, Shape, Things } from "./rail-parts.ts";
import type { Route } from "./routes.ts";
import { ahead, beaconsOf, EDGE, type RoadEvent, rowsOf, type Stretch } from "./road-events.ts";

/** What stands on the road at roadworks: beacons along the closed lanes, yellow lines, and signs. Which lanes are closed is known, but not where each beacon stands, so they stand as they usually do.
 *
 * Every shape is written for someone who drives toward +x, in the form of rail-parts.ts. */
const PAINTS = ["#c8161d", "#f4f4f1", "#17181a", "#f2c21a", "#3b3d3f", "#9aa0a4", "#1c58a5", "#ffb01f lamp"], [RED, WHITE, BLACK, YELLOW, FOOT, STEEL, BLUE, LAMP] = PAINTS.keys();
type Flat = [across: number, up: number][];
const { PI, cos, sin, round } = Math;
/** A flat shape that faces the drivers. `near` puts one in front of another. */
const plate = (paint: number, flat: Flat, near = 0): Part => [paint, 2, ...flat.flatMap(([a, z]) => [-near, -a, z])];
const ring = (r: number, up: number, n = 20): Flat => Array.from({ length: n }, (_, i) => [cos((2 * PI * i) / n) * r, up + sin((2 * PI * i) / n) * r]);
/** What is left of a shape between two heights. */
function between(flat: Flat, low: number, high: number): Flat {
  const cut = (p: Flat, at: number, keep: 1 | -1): Flat => p.flatMap((a, i) => { const b = p[(i + 1) % p.length], ia = (a[1] - at) * keep >= 0, ib = (b[1] - at) * keep >= 0, t = (at - a[1]) / (b[1] - a[1] || 1), on: Flat[number] = [a[0] + (b[0] - a[0]) * t, at]; return [...(ia ? [a] : []), ...(ia !== ib ? [on] : [])]; });
  return cut(cut(flat, low, 1), high, -1);
}
/** Slanting red stripes on a white board. They run down to the side where people drive past. */
function stripes(wide: number, low: number, high: number, open: "left" | "right", every: number): Part[] {
  const w = wide / 2, up = open === "left" ? wide : -wide, out: Part[] = [plate(WHITE, [[-w, low], [w, low], [w, high], [-w, high]])];
  for (let z = low - wide; z < high + wide; z += every) { const s = between([[-w, z], [w, z + up], [w, z + up + every / 2], [-w, z + every / 2]], low, high); if (s.length > 2) out.push(plate(RED, s, 1)); }
  return out;
}
const beacon = (open: "left" | "right", lit: boolean): Part[] => [
  [FOOT, 1, 0, 11, -40, -20, 40, -20, 40, 20, -40, 20], [STEEL, 0, 0, 0, 10, 0, 0, 30, 5, 5],
  ...stripes(25, 25, 125, open, 36), plate(STEEL, [[-12.5, 25], [12.5, 25], [12.5, 125], [-12.5, 125]], -2),
  ...(lit ? [[LAMP, 3, -5, 0, 136, 5, 0, 136, 9, 9, 12], [FOOT, 0, 0, 0, 122, 0, 0, 130, 8, 14]] : []),
];
const posts = (apart: number, top: number): Part[] => (apart ? [-1, 1] : [0]).map((s) => [STEEL, 3, 5, (s * apart) / 2, 0, 5, (s * apart) / 2, top, 4, 4, 8]);
/** The triangle that warns of works, with a person who digs. */
const digging: Part[] = [
  ...posts(70, 290),
  plate(RED, [[-63, 200], [63, 200], [0, 309]]), plate(WHITE, [[-47, 209.5], [47, 209.5], [0, 291]], 2), plate(STEEL, [[-63, 200], [63, 200], [0, 309]], -3),
  plate(BLACK, ring(6.2, 268, 12).map(([a, z]) => [a + 2, z] as Flat[number]), 4),
  plate(BLACK, [[-2, 262], [6, 260], [13, 238], [4, 236]], 4), plate(BLACK, [[-3, 258], [1, 254], [-8, 243], [-13, 246]], 4),
  plate(BLACK, [[4, 239], [13, 238], [19, 213], [12, 213]], 4), plate(BLACK, [[4, 240], [9, 236], [-1, 213], [-8, 213]], 4),
  plate(BLACK, [[-2, 253], [0, 251], [-23, 220], [-26, 222]], 4), plate(BLACK, [[-39, 213], [-15, 213], [-26, 226]], 4),
];
const limit = (word: number): Part[] => [...posts(60, 300), plate(RED, ring(50, 250, 28)), plate(WHITE, ring(38, 250, 28), 2), plate(STEEL, ring(50, 250, 28), -3), [WHITE, 6, word, ...[[-26, 226], [26, 226], [26, 274], [-26, 274]].flatMap(([a, z]) => [-4, -a, z])]];
const closed: Part[] = [...posts(60, 300), plate(RED, ring(50, 250, 28)), plate(WHITE, ring(36, 250, 28), 2), plate(STEEL, ring(50, 250, 28), -3)];
/** The board at the point where a lane has ended, with an arrow to the side where people drive on. */
const board = (open: "left" | "right"): Part[] => {
  const s = open === "left" ? -1 : 1, turn = (p: Flat): Flat => p.map(([a, z]) => { const x = (a * 0.7 - z * 0.7) * s, y = 215 + (a * -0.7 - z * 0.7); return [x, y]; });
  return [[FOOT, 1, 20, 45, 0, -90, 240, -90, 240, 90, 0, 90], ...[-1, 1].map((k) => [FOOT, 3, 130, k * 95, 32, 130, k * 115, 32, 32, 32, 14]), ...stripes(200, 60, 330, open, 90), plate(STEEL, [[-100, 60], [100, 60], [100, 330], [-100, 330]], -3),
    plate(WHITE, ring(58, 215, 28), 3), plate(BLUE, ring(54, 215, 28), 5), plate(WHITE, turn([[-34, -7], [8, -7], [8, 7], [-34, 7]]), 7), plate(WHITE, turn([[6, -25], [36, 0], [6, 25]]), 7),
    ...[-80, 80].map((a) => [LAMP, 3, -8, -a, 345, 8, -a, 345, 13, 13, 14])];
};

type Laid = { event: RoadEvent; stretch: Stretch };
/** Everything that stands along the stretches of roadworks and closed lanes, or null when there is nothing. */
export function thingsOn(laid: Laid[], routes: Route[], high: (x: number, y: number, h: number) => number): Things | null {
  const shapes: Record<string, Shape> = {}, at: Record<string, [x: number, y: number, z: number, turn: number][]> = {}, words: NonNullable<Things["words"]> = [], paint: Part[] = [];
  const put = (name: string, parts: () => Part[], to: number, r: Route, stretch: Stretch, s: number, side: number) => {
    const past = r.way < 0 ? stretch.to - s : stretch.from + s;
    if (past < 0 || past > r.total) return;
    shapes[name] ??= { parts: parts(), to };
    const p = ahead(r, stretch, s, side);
    (at[name] ??= []).push([p.x, p.y, high(p.x, p.y, p.h), (Math.atan2(p.dy, p.dx) * 1800) / PI]);
  };
  const sign = (word: string) => { const i = words.findIndex((w) => w.text === word); return i < 0 ? words.push({ text: word, size: [1, 1], paint: "#17181a", back: "#f4f4f1", painted: true }) - 1 : i; };
  for (const { event, stretch } of laid) {
    const r = routes[stretch.route], long = stretch.to - stretch.from;
    if (event.planned || (event.kind !== "works" && event.kind !== "closed") || !r.way) continue;
    const beside = EDGE + 4.2;
    if (event.kind === "closed") { put("closed", () => closed, 700, r, stretch, 0, beside); continue; }
    put("digging", () => digging, 700, r, stretch, -400, beside);
    if (event.limit) for (let s = -200; s < long - 200; s += 1000) put(`limit ${event.limit}`, () => limit(sign(String(event.limit))), 700, r, stretch, s, beside);
    for (const row of rowsOf(event)) {
      const spots = beaconsOf(row, long), out = row.open === "left" ? 1 : -1;
      for (const b of spots) put(`beacon ${row.open}${b.slants ? " lit" : ""}`, () => beacon(row.open, b.slants), 900, r, stretch, b.s, b.side + out * 0.35);
      const ended = spots.find((b) => b.side === row.side && !b.slants);
      if (row.shut.length && ended && long > 150) put(`board ${row.open}`, () => board(row.open), 900, r, stretch, ended.s + 12, row.side + out * 1.9);
      // A yellow line beside the beacons counts instead of the white ones.
      const line: number[] = [];
      for (let s = 0, k = 0; s <= long; s = Math.min(s + 10, s < long ? long : long + 1)) {
        while (k + 1 < spots.length && spots[k + 1].s <= s) k++;
        const a = spots[k], b = spots[k + 1] ?? a, side = a.side + (b.side - a.side) * ((s - a.s) / (b.s - a.s || 1)), p = ahead(r, stretch, s, side - out * 0.25);
        line.push(p.x, p.y, high(p.x, p.y, p.h));
      }
      for (let i = 0; i + 3 < line.length; i += 90) paint.push([YELLOW, 4, 8, -8, 5, ...line.slice(i, i + 93).map((v) => round(v * 100))]);
    }
  }
  if (paint.length) {
    // The lines are drawn from the middle of the works, so that nothing has to be far from its own spot.
    paint.forEach((part, i) => { const [x, y, z] = part.slice(5, 8), name = `line ${i}`; shapes[name] = { parts: [part.map((v, k) => (k < 5 ? v : v - [x, y, z][(k - 5) % 3]))], to: 600 }; at[name] = [[x / 100, y / 100, z / 100, 0]]; });
  }
  if (!Object.keys(at).length) return null;
  const things = Object.fromEntries(Object.entries(at).map(([name, list]) => { let was = [0, 0, 0]; return [name, list.flatMap(([x, y, z, turn]) => { const now = [x, y, z].map((v) => round(v * 100)), by = now.map((v, i) => v - was[i]); was = now; return [...by, round(turn)]; })]; }));
  return { paints: PAINTS, shapes, things, words };
}
