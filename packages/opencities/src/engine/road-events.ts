import { on, type Route } from "./routes.ts";

/** Something that a page knows about a stretch of motorway right now, such as roadworks or a traffic jam. */
export type RoadEvent = {
  id: string;
  kind: "works" | "jam" | "closed" | "warning";
  /** Where it is, in the direction that people drive. */
  line: [lat: number, lon: number][];
  /** It hasn't begun yet, so it changes nothing on the road. */
  planned?: boolean;
  /** On a ramp, not on the motorway itself. */
  aside?: boolean;
  /** Whether each lane is open, from the left one to the right one, where that is known. */
  lanes?: boolean[];
  /** Whether nobody may use the hard shoulder. */
  noShoulder?: boolean;
  /** The speed limit there, and how fast people really drive, both in km/h. */
  limit?: number; speed?: number;
};
/** A part of a route, in meters along its line. `from` is less than `to`, whichever way people drive. */
export type Stretch = { route: number; from: number; to: number };

const { abs, ceil, hypot, max, min } = Math;
/** Roads this wide are motorways. */
export const MOTORWAY = 15;
/** A spot on a line, every `step` meters, with the way the line goes there. */
export function walked(line: readonly (readonly [x: number, y: number])[], step: number) {
  const out: { x: number; y: number; dx: number; dy: number }[] = [];
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], long = hypot(bx - ax, by - ay), n = max(1, ceil(long / step));
    if (long < 0.01) continue;
    for (let k = i > 1 ? 1 : 0; k <= n; k++) out.push({ x: ax + ((bx - ax) * k) / n, y: ay + ((by - ay) * k) / n, dx: (bx - ax) / long, dy: (by - ay) / long });
  }
  return out;
}

/** Finds the lanes that a line from somewhere else runs along. Two maps never agree to the meter, and the other direction is close by, so the line also has to go the way of the traffic. */
export function stretchesOf(line: readonly (readonly [x: number, y: number])[], routes: Route[], off = 30): Stretch[] {
  const found = new Map<number, Stretch>();
  for (const p of walked(line, 25)) {
    let best: { route: number; at: number } | null = null, least = off;
    routes.forEach((r, route) => {
      if (r.width < MOTORWAY) return;
      for (let i = 1; i < r.at.length; i++) {
        const ax = r.x[i - 1], ay = r.y[i - 1], ex = r.x[i] - ax, ey = r.y[i] - ay, long = hypot(ex, ey) || 1, t = max(0, min(1, ((p.x - ax) * ex + (p.y - ay) * ey) / (long * long))), far = hypot(p.x - ax - ex * t, p.y - ay - ey * t);
        const along = (ex * p.dx + ey * p.dy) / long;
        if (far < least && (r.way ? along * r.way : abs(along)) > 0.7) { least = far; best = { route, at: r.at[i - 1] + long * t }; }
      }
    });
    if (!best) continue;
    const { route, at } = best as { route: number; at: number }, s = found.get(route);
    if (s) { s.from = min(s.from, at); s.to = max(s.to, at); } else found.set(route, { route, from: at, to: at });
  }
  return [...found.values()].filter((s) => s.to - s.from > 5);
}

/** A spot on a stretch as a driver sees it: `s` meters after its start, and `side` meters to the right of the middle lane. `dx` and `dy` point ahead. */
export function ahead(r: Route, { from, to }: Stretch, s: number, side: number) {
  const back = r.way < 0, p = on(r, back ? to - s : from + s, back ? -side : side);
  return { x: p.x, y: p.y, h: p.h, dx: back ? -p.dx : p.dx, dy: back ? -p.dy : p.dy };
}

/** How wide a lane is, and how far the right edge of the lanes is from the middle one. */
export const LANE = 3.75, EDGE = LANE * 1.5;
/** How far to the right of the middle lane one of `n` lanes is, counted from the left. The right one of three is always in the same spot, and a fourth is where people drive off or on. */
export const laneAt = (i: number, n: number) => (i - n + 2 + max(0, n - 3)) * LANE;
/** One row of beacons: how far to the right it starts and where it then stays, and on which side of it people drive. */
export type Row = { start: number; side: number; open: "left" | "right"; /** Which lanes are closed behind it, counted from the left. */ shut: number[] };
/** Where beacons stand, from which lanes are open. Lanes are only closed off from the outside in, because one in the middle that is closed alone is a mistake in the report. Nothing is closed off when nobody could drive any more, since the traffic then uses the other side. */
export function rowsOf({ lanes, noShoulder }: Pick<RoadEvent, "lanes" | "noShoulder">): Row[] {
  if (!lanes?.length) return [];
  const first = lanes.indexOf(true), last = lanes.lastIndexOf(true), edge = (i: number) => laneAt(i, lanes.length);
  if (first < 0) return [];
  const rows: Row[] = [], all = lanes.map((_, i) => i);
  // A lane's left edge is half a lane left of its middle.
  if (first > 0) rows.push({ start: edge(0) - LANE / 2, side: edge(first) - LANE / 2, open: "right", shut: all.slice(0, first) });
  if (last < lanes.length - 1) rows.push({ start: edge(lanes.length - 1) + LANE / 2, side: edge(last) + LANE / 2, open: "left", shut: all.slice(last + 1) });
  else if (noShoulder) rows.push({ start: edge(last) + LANE / 2 + 0.4, side: edge(last) + LANE / 2 + 0.4, open: "left", shut: [] });
  return rows;
}
/** Where the beacons of a row stand on a stretch of this length: one every 20 meters, closer together where a lane ends or begins. */
export function beaconsOf({ start, side }: Row, long: number) {
  const out: { s: number; side: number; slants: boolean }[] = [], shift = abs(side - start), narrows = min(shift * 20, long * 0.4), widens = min(shift * 8, long * 0.2);
  for (let s = 0; s <= long; ) {
    const slants = s < narrows || s > long - widens, k = s < narrows ? s / narrows : s > long - widens ? (long - s) / widens : 1;
    out.push({ s, side: start + (side - start) * k, slants: shift > 0 && slants });
    s += shift > 0 && slants ? 9 : 20;
  }
  return out;
}
