import { Vector2 } from "three";
import type { Road, Stop } from "./traffic.ts";

/** A road on a bridge, in half meters: its width, then east, north and height of each point. */
type Deck = readonly number[];
/** A way through the city that cars follow from one end to the other, with soft bends. */
export type Route = {
  /** How wide the map draws the road, in meters. */ width: number;
  /** Its corners before the bends were made, to tell two routes apart. */ points: Vector2[]; heights: number[];
  /** East, north, and the height on a bridge or NaN on the ground, for each point of the smooth line. `nx` and `ny` point to its right. */
  x: Float32Array; y: Float32Array; h: Float32Array; nx: Float32Array; ny: Float32Array; at: Float32Array; total: number;
  /** How fast a car can take each point, going forward and going back. */ fast: Float32Array; slow: Float32Array;
  /** 1 or -1 when all cars drive the same way, and 0 when they drive both ways. */ way: -1 | 0 | 1; /** Whether it ends where it starts, as the street around a square does. */ round: boolean;
  /** How far to the right of the line the middle of each lane is, from the right one to the left one. */ lanes: number[];
  /** Which streets it is made of, by their number. */ streets: Set<number>;
};
type Piece = { width: number; line: [x: number, y: number, h: number][]; street: number; /** The way of the traffic along the line, or 0 for both ways. */ way: -1 | 0 | 1 };

const { abs, hypot, max, min, sqrt } = Math, SIDEWAYS = 2.6, BRAKE = 2.2;
const turned = (p: Piece): Piece => ({ ...p, line: [...p.line].reverse(), way: (p.way && -p.way) as Piece["way"] });
/** Where a line passes closest to a spot: how far away that is, and between which corners. */
function closest(line: Piece["line"], [x, y]: readonly number[]) {
  let best = { far: Infinity, i: 1, t: 0 };
  for (let i = 1; i < line.length; i++) { const [ax, ay] = line[i - 1], dx = line[i][0] - ax, dy = line[i][1] - ay, t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), far = hypot(x - ax - dx * t, y - ay - dy * t); if (far < best.far) best = { far, i, t }; }
  return best;
}
const longOf = (line: Piece["line"]) => line.slice(1).reduce((s, p, i) => s + hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
/** Where a line heads at its end. */
const heads = (line: Piece["line"]) => { const [a, b] = line.slice(-2), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

/** Joins bridges to the roads that lead onto them. A bridge often starts a little before its road ends, so that part of the road is left out. */
function chain(pieces: Piece[]): Piece[][] {
  const used = new Set<Piece>(), cells = new Map<string, Piece[]>(), CELL = 60, key = (x: number, y: number) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
  for (const p of pieces) for (const e of [p.line[0], p.line[p.line.length - 1]]) { const k = key(e[0], e[1]), l = cells.get(k); if (l) l.push(p); else cells.set(k, [p]); }
  const near = ([x, y]: readonly number[]) => { const out = new Set<Piece>(); for (const dx of [-CELL, 0, CELL]) for (const dy of [-CELL, 0, CELL]) for (const p of cells.get(key(x + dx, y + dy)) ?? []) out.add(p); return out; };
  /** What goes on from the end of a piece, and the piece itself if it has to end sooner. */
  const next = (p: Piece): [Piece, Piece] | null => {
    const end = p.line[p.line.length - 1], deck = p.street < 0, [ux, uy] = heads(p.line);
    let best: [Piece, Piece] | null = null, least = 50;
    for (const other of near(end)) for (const q of used.has(other) || other === p || abs(other.width - p.width) > 4.5 ? [] : [other, turned(other)]) {
      if (q.way !== p.way) continue;
      // From a bridge to a road, the bridge's end lies on the road. From a road to a bridge it is the other way around.
      const start = q.line[0], onto = deck ? closest(q.line, end) : closest(p.line, start), line = deck ? q.line : p.line, i = onto.i, [a, b] = [line[i - 1], line[i]], cos = (() => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, [vx, vy] = deck ? [ux, uy] : heads([q.line[0], q.line[1]]); return ((b[0] - a[0]) * vx + (b[1] - a[1]) * vy) / l; })();
      // Two roads only go on where one ends exactly at the start of the other.
      const exact = !deck && other.street >= 0;
      if (onto.far > (exact ? 0.3 : 1.6) || cos < 0.9 || (exact && hypot(end[0] - start[0], end[1] - start[1]) > 0.3)) continue;
      const cut: Piece["line"][number] = [a[0] + (b[0] - a[0]) * onto.t, a[1] + (b[1] - a[1]) * onto.t, line === q.line ? q.line[0][2] : NaN], rest = (1 - cos) * 100 + (deck ? longOf([...q.line.slice(0, i), cut]) : longOf([cut, ...p.line.slice(i)]));
      if (rest > least) continue;
      least = rest;
      best = deck ? [p, { ...q, line: q.line.slice(onto.t > 0.999 ? i + 1 : i) }] : [{ ...p, line: p.line.slice(0, onto.t < 0.001 ? i - 1 : i) }, q];
      if (best[0].line.length < 1 || best[1].line.length < 1 || best[0].line.length + best[1].line.length < 3) best = null;
      else used.add(other), used.delete(other);
    }
    return best;
  };
  const grow = (list: Piece[]) => { for (let k = 0; k < 40; k++) { const last = list[list.length - 1]; if (last.line.length < 2) return list; const found = next(last); if (!found) return list; const from = pieces.find((p) => p.street === found[1].street && !used.has(p)); if (!from) return list; used.add(from); list[list.length - 1] = found[0]; list.push(found[1]); } return list; };
  return pieces.flatMap((p) => { if (used.has(p)) return []; used.add(p); const whole = (list: Piece[]) => list.map(turned).reverse(); return [whole(grow(whole(grow([p]))))]; });
}

/** Whether a one-way street ends where it starts, as the one around a square does. */
const isRound = (line: Piece["line"]) => line.length > 3 && hypot(line[line.length - 1][0] - line[0][0], line[line.length - 1][1] - line[0][1]) < 0.3;
/** Lets a round street start in the middle of its longest side, so that every corner becomes a bend. */
function straightStart(line: Piece["line"]): Piece["line"] {
  let i = 1, most = 0;
  for (let k = 1; k < line.length; k++) { const l = hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]); if (l > most) { most = l; i = k; } }
  const middle = line[i].map((v, k) => (v + line[i - 1][k]) / 2) as Piece["line"][number];
  return [middle, ...line.slice(i), ...line.slice(1, i), middle];
}

/** Rounds every corner, and works out the way to the right and how fast a car can go at each point. */
function soften(line: Piece["line"], width: number, most: number) {
  const x: number[] = [], y: number[] = [], h: number[] = [], put = (a: number, b: number, c: number) => { const n = x.length; if (n && hypot(a - x[n - 1], b - y[n - 1]) < 0.05) return; x.push(a); y.push(b); h.push(c); };
  line.forEach((p, i) => {
    const a = line[i - 1], b = line[i + 1];
    if (!a || !b) return put(...p);
    const la = hypot(p[0] - a[0], p[1] - a[1]), lb = hypot(b[0] - p[0], b[1] - p[1]), ua = [(p[0] - a[0]) / (la || 1), (p[1] - a[1]) / (la || 1)], ub = [(b[0] - p[0]) / (lb || 1), (b[1] - p[1]) / (lb || 1)], bend = Math.acos(max(-1, min(1, ua[0] * ub[0] + ua[1] * ub[1])));
    if (bend < 0.03 || la < 0.2 || lb < 0.2) return put(...p);
    // A sharp corner is as tight as the street allows, and a slight one stretches further.
    const d = min(la * 0.48, lb * 0.48, bend > 0.7 ? width * 0.8 + 2 : 18), n = Math.max(2, Math.ceil(bend / 0.14)), high = (u: number) => (u <= 0.5 ? (Number.isNaN(a[2]) || Number.isNaN(p[2]) ? p[2] : p[2] + ((a[2] - p[2]) * d * (1 - 2 * u)) / la) : Number.isNaN(b[2]) || Number.isNaN(p[2]) ? p[2] : p[2] + ((b[2] - p[2]) * d * (2 * u - 1)) / lb);
    for (let k = 0; k <= n; k++) { const u = k / n, v = 1 - u; put(p[0] - ua[0] * d * v * v + ub[0] * d * u * u, p[1] - ua[1] * d * v * v + ub[1] * d * u * u, high(u)); }
  });
  const n = x.length, at = new Float32Array(n), nx = new Float32Array(n), ny = new Float32Array(n), fast = new Float32Array(n).fill(most);
  for (let i = 1; i < n; i++) at[i] = at[i - 1] + hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
  for (let i = 0; i < n; i++) {
    const a = max(0, i - 1), b = min(n - 1, i + 1), la = hypot(x[i] - x[a], y[i] - y[a]) || 1, lb = hypot(x[b] - x[i], y[b] - y[i]) || 1, ax = (x[i] - x[a]) / la, ay = (y[i] - y[a]) / la, bx = (x[b] - x[i]) / lb, by = (y[b] - y[i]) / lb, dx = ax + bx, dy = ay + by, l = hypot(dx, dy) || 1;
    nx[i] = dy / l; ny[i] = -dx / l;
    if (i && i < n - 1) { const turn = abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) / ((la + lb) / 2); fast[i] = max(3.5, min(most, sqrt(SIDEWAYS / max(turn, 1e-5)))); }
  }
  // Slow down in time for each bend.
  const slow = fast.slice();
  for (let i = n - 2; i >= 0; i--) fast[i] = min(fast[i], sqrt(fast[i + 1] ** 2 + 2 * BRAKE * (at[i + 1] - at[i])));
  for (let i = 1; i < n; i++) slow[i] = min(slow[i], sqrt(slow[i - 1] ** 2 + 2 * BRAKE * (at[i] - at[i - 1])));
  return { x: Float32Array.from(x), y: Float32Array.from(y), h: Float32Array.from(h), nx, ny, at, fast, slow, total: at[n - 1] ?? 0 };
}

const FAST_LANE = 3.75;
/** All routes, from the streets as `joined` gives them and the bridges. `oneWay` holds those of them whose traffic all goes the way the line runs. Where the map doesn't say that and two roads of the same kind run side by side, each belongs to one direction. */
export function routesOf(streets: Road[], decks: readonly Deck[], left = false, oneWay?: ReadonlySet<readonly number[]>): Route[] {
  const wayOf = (line: readonly number[]) => (oneWay?.has(line) ? 1 : 0);
  const pieces: Piece[] = streets.map((road, street) => { const [width, ...l] = road; return { width, street, way: wayOf(road), line: Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2] / 2, l[i * 2 + 1] / 2, NaN]) }; });
  decks.forEach((deck, i) => { const [width, ...l] = deck; pieces.push({ width, street: -1 - i, way: wayOf(deck), line: Array.from({ length: l.length / 3 }, (_, k) => [l[k * 3] / 2, l[k * 3 + 1] / 2, l[k * 3 + 2] / 2]) }); });
  const routes = chain(pieces.filter((p) => p.line.length > 1)).flatMap((list): Route[] => {
    const whole = list.flatMap((p) => p.line), way = list[0].way, round = way !== 0 && isRound(whole), line = round ? straightStart(whole) : whole, width = max(...list.map((p) => p.width)), s = soften(line, width, width >= 15 ? 60 : 30);
    return s.total < 12 || !line.some((p) => p[0] !== line[0][0] || p[1] !== line[0][1]) ? [] : [{ width, points: line.map(([x, y]) => new Vector2(x, y)), heights: line.map((p) => p[2]), ...s, way, round, lanes: [], streets: new Set(list.map((p) => p.street).filter((v) => v >= 0)) }];
  });
  // Every 40 m, look for a road of the same kind beside this one.
  const cells = new Map<string, { r: Route; x: number; y: number; dx: number; dy: number }[]>(), CELL = 50, wide = (r: Route) => !oneWay && r.width >= 11, along = (r: Route) => Array.from({ length: Math.max(1, Math.floor(r.total / 40)) }, (_, i) => { const { x, y, dx, dy } = on(r, (i + 0.5) * min(40, r.total)); return { r, x, y, dx, dy }; });
  for (const r of routes) if (wide(r)) for (const p of along(r)) { const k = `${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)}`, l = cells.get(k); if (l) l.push(p); else cells.set(k, [p]); }
  for (const r of routes) {
    const reach = r.width >= 15 ? 45 : 22, votes = [0, 0], spots = wide(r) ? along(r) : [];
    for (const p of spots) {
      let side = 0, best = reach;
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const q of cells.get(`${Math.floor(p.x / CELL) + a},${Math.floor(p.y / CELL) + b}`) ?? []) {
        if (q.r === r || abs(q.r.width - r.width) > 1.5 || abs(q.dx * p.dx + q.dy * p.dy) < 0.94) continue;
        const ox = q.x - p.x, oy = q.y - p.y, right = ox * p.dy - oy * p.dx;
        if (abs(ox * p.dx + oy * p.dy) < 24 && abs(right) > 6 && abs(right) < best) { best = abs(right); side = Math.sign(right); }
      }
      if (side) votes[side > 0 ? 1 : 0]++;
    }
    // The other direction is on the left of someone who drives on the right.
    const [l, rr] = votes;
    if (spots.length && max(l, rr) > spots.length * 0.55) r.way = (l > rr ? 1 : -1) * (left ? -1 : 1) as 1 | -1;
    const w = r.width;
    r.lanes = r.way ? (w >= 15 ? [FAST_LANE, 0, -FAST_LANE] : w >= 12 ? [w * 0.16, w * -0.16] : [0]) : w >= 13 ? [w * 0.36, w * 0.135] : [max(1.8, w * 0.235)];
  }
  return routes;
}

export type Spot = { x: number; y: number; /** Its height on a bridge, or NaN on the ground. */ h: number; dx: number; dy: number };
/** The spot this far along a route, `side` meters to the right of its line. Past the ends it goes straight on, or around once more. */
export function on(r: Route, s: number, side = 0, out: Spot = { x: 0, y: 0, h: 0, dx: 0, dy: 0 }): Spot {
  const { at, x, y, h, nx, ny } = r, n = at.length;
  if (r.round) s = ((s % r.total) + r.total) % r.total;
  let a = 1, b = n - 1;
  while (a < b) { const m = (a + b) >> 1; if (at[m] < s) a = m + 1; else b = m; }
  const i = a, long = at[i] - at[i - 1] || 1, t = (s - at[i - 1]) / long, k = max(0, min(1, t)), rx = nx[i - 1] + (nx[i] - nx[i - 1]) * k, ry = ny[i - 1] + (ny[i] - ny[i - 1]) * k;
  out.dx = (x[i] - x[i - 1]) / long; out.dy = (y[i] - y[i - 1]) / long;
  out.x = x[i - 1] + (x[i] - x[i - 1]) * t + rx * side; out.y = y[i - 1] + (y[i] - y[i - 1]) * t + ry * side;
  out.h = Number.isNaN(h[i - 1]) || Number.isNaN(h[i]) ? NaN : h[i - 1] + (h[i] - h[i - 1]) * k;
  return out;
}
/** How fast a car can go at a spot because of the bends ahead. */
export function limitAt(r: Route, s: number, way: number) {
  const { at } = r;
  let a = 1, b = at.length - 1;
  while (a < b) { const m = (a + b) >> 1; if (at[m] < s) a = m + 1; else b = m; }
  const list = way > 0 ? r.fast : r.slow, t = max(0, min(1, (s - at[a - 1]) / (at[a] - at[a - 1] || 1)));
  return list[a - 1] + (list[a] - list[a - 1]) * t;
}
/** Where cars wait on each route, from where they wait on each street. */
export function stopsOn(routes: Route[], streets: Road[], stops: Stop[][]): Stop[][] {
  return routes.map((r) => [...r.streets].flatMap((i) => {
    const [, ...l] = streets[i] ?? [0], line = Array.from({ length: l.length / 2 }, (_, k): [number, number, number] => [l[k * 2] / 2, l[k * 2 + 1] / 2, 0]);
    return (stops[i] ?? []).flatMap((s): Stop[] => {
      let rest = s.at, k = 1;
      while (k < line.length - 1) { const d = hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]); if (rest <= d) break; rest -= d; k++; }
      if (!line[k]) return [];
      const [ax, ay] = line[k - 1], [bx, by] = line[k], d = hypot(bx - ax, by - ay) || 1, p = [ax + ((bx - ax) * rest) / d, ay + ((by - ay) * rest) / d], smooth = Array.from(r.x, (x, j): [number, number, number] => [x, r.y[j], 0]), c = closest(smooth, p);
      if (c.far > 6) return [];
      const ahead = (r.x[c.i] - r.x[c.i - 1]) * (bx - ax) + (r.y[c.i] - r.y[c.i - 1]) * (by - ay) > 0 ? 1 : -1;
      return [{ at: r.at[c.i - 1] + (r.at[c.i] - r.at[c.i - 1]) * c.t, way: (s.way * ahead) as 1 | -1, first: s.first }];
    });
  }));
}
