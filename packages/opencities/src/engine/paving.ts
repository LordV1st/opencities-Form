/** What `npm run paving` writes: lines and areas in decimeters east and north of the center. Each point is the change from the one before it. */
export type PavingFile = {
  /** Streets as the land register has them, with their sidewalks: rings, the outer one first. */
  plots: number[][][];
  /** Streets and paths: the kind, the width in decimeters, then the middle line. */
  lines: number[][];
  /** Traffic islands. */
  islands: number[][];
  /** Paint on the road: how wide, how long each dash and gap is in centimeters (0 for a solid line), then the line. */
  marks: number[][];
};
/** The part of a canvas that is needed here. */
export type Pen = Pick<CanvasRenderingContext2D, "beginPath" | "moveTo" | "lineTo" | "closePath" | "stroke" | "fill" | "setLineDash" | "lineWidth" | "strokeStyle" | "fillStyle" | "lineCap" | "lineJoin">;
/** A square of ground: its west and north edge in meters east and south of the center, and how many meters a pixel is wide. */
export type Spot = { west: number; north: number; size: number };
type Shape = { rings: number[][]; wide: number; dash: number[]; kind: number };

/** Meters along one side of the squares that say what lies where. */
const CELL = 200;
const PATH = 0, TRACK = 1, SERVICE = 2, STREET = 3, MOTORWAY = 5;
const COLORS = ["#c6bca8", "#b7a688", "#96979a", "#707277", "#62646a", "#66686d"];

/** The painter of a place's streets. `on` lists what to paint over a square of ground, from the bottom to the top. Each layer is drawn solid and then laid over the photo with its strength, so crossings aren't darker than the streets. */
export function pavingOf(file: PavingFile) {
  const cells = new Map<string, Set<Shape>>(), order = new Map<Shape, number>();
  const points = (d: number[], from = 0) => { const out: number[] = []; let x = 0, y = 0; for (let i = from; i + 1 < d.length; i += 2) out.push((x += d[i]) / 10, -(y += d[i + 1]) / 10); return out; };
  const put = (s: Shape) => {
    order.set(s, order.size);
    const [outer] = s.rings, room = s.wide / 2 + 1;
    // A long road is only in the squares it passes, not in all of the box around it.
    const area = s.kind < 0, step = area ? outer.length : 2;
    for (let i = 0; i + (area ? 0 : 3) < outer.length; i += step) {
      const xs = area ? outer.filter((_, k) => k % 2 === 0) : [outer[i], outer[i + 2]], zs = area ? outer.filter((_, k) => k % 2) : [outer[i + 1], outer[i + 3]];
      for (let a = Math.floor((Math.min(...xs) - room) / CELL); a <= Math.floor((Math.max(...xs) + room) / CELL); a++) for (let b = Math.floor((Math.min(...zs) - room) / CELL); b <= Math.floor((Math.max(...zs) + room) / CELL); b++) { const k = `${a},${b}`, l = cells.get(k); if (l) l.add(s); else cells.set(k, new Set([s])); }
    }
  };
  const PLOT = -1, ISLAND = -2, MARK = 9;
  for (const rings of file.plots) put({ rings: rings.map((r) => points(r)), wide: 0, dash: [], kind: PLOT });
  for (const l of file.lines) put({ rings: [points(l, 2)], wide: l[1] / 10, dash: [], kind: l[0] });
  for (const l of file.islands) put({ rings: [points(l)], wide: 0, dash: [], kind: ISLAND });
  for (const l of file.marks) put({ rings: [points(l, 3)], wide: l[0] / 100, dash: l[1] ? [l[1] / 100, l[2] / 100] : [], kind: MARK });

  return {
    on({ west, north, size }: Spot, pixels: number): { strength: number; draw: (g: Pen) => void }[] {
      const across = pixels * size, found = new Set<Shape>();
      for (let a = Math.floor(west / CELL); a <= Math.floor((west + across) / CELL); a++) for (let b = Math.floor(north / CELL); b <= Math.floor((north + across) / CELL); b++) for (const s of cells.get(`${a},${b}`) ?? []) found.add(s);
      if (!found.size) return [];
      const all = [...found].sort((a, b) => order.get(a)! - order.get(b)!), of = (test: (kind: number) => boolean) => all.filter((s) => test(s.kind));
      const trace = (g: Pen, ring: number[]) => { for (let i = 0; i < ring.length; i += 2) { const x = (ring[i] - west) / size, y = (ring[i + 1] - north) / size; if (i) g.lineTo(x, y); else g.moveTo(x, y); } };
      const areas = (list: Shape[], color: string) => (g: Pen) => { g.fillStyle = color; for (const s of list) { g.beginPath(); for (const r of s.rings) { trace(g, r); g.closePath(); } g.fill("evenodd"); } };
      /** Lines, `more` meters wider than they are, and at least `least` pixels wide, so they stay in sight from far away. */
      const lines = (list: Shape[], color: (kind: number) => string, least: number, more = 0) => (g: Pen) => { g.lineCap = g.lineJoin = "round"; for (const s of list) { g.strokeStyle = color(s.kind); g.lineWidth = Math.max(least, (s.wide + more) / size); g.beginPath(); trace(g, s.rings[0]); g.stroke(); } };
      const own = (kind: number) => COLORS[kind], roads = of((k) => k >= STREET && k <= MOTORWAY), main = roads.filter((s) => s.kind > STREET), close = size < 0.25, wide = size > 1;
      const layers = [
        { strength: wide ? 0.35 : 0.6, list: of((k) => k === PLOT), draw: areas(of((k) => k === PLOT), "#bcb7ad") },
        { strength: wide ? 0.4 : 0.7, list: of((k) => k === PATH || k === TRACK), draw: lines(of((k) => k === PATH || k === TRACK), own, 1) },
        { strength: close ? 0.45 : 0.6, list: of((k) => k === SERVICE), draw: lines(of((k) => k === SERVICE), own, 1.2) },
        // A curb on both sides, and the asphalt over it, so that streets run into each other without an edge.
        { strength: 0.92, list: roads, draw: (g: Pen) => { lines(wide ? main : roads.filter((s) => s.kind < MOTORWAY), () => "#d3cfc5", 2, close ? 0.36 : wide ? 5 : 0.8)(g); lines(wide ? roads.filter((s) => s.kind === STREET) : roads, own, 1.6)(g); if (wide) lines(main, own, 2)(g); } },
        { strength: 0.95, list: close ? of((k) => k === ISLAND) : [], draw: areas(of((k) => k === ISLAND), "#cbc6bb") },
        { strength: close ? 0.92 : 0.6, list: wide ? [] : of((k) => k === MARK), draw: (g: Pen) => { g.lineCap = "butt"; g.lineJoin = "round"; g.strokeStyle = "#f3f2ec"; for (const s of of((k) => k === MARK)) { g.setLineDash(s.dash.map((d) => d / size)); g.lineWidth = Math.max(close ? 1.2 : 0.7, s.wide / size); g.beginPath(); trace(g, s.rings[0]); g.stroke(); } g.setLineDash([]); } },
      ];
      return layers.filter((l) => l.list.length).map(({ strength, draw }) => ({ strength, draw }));
    },
  };
}
export type Paving = ReturnType<typeof pavingOf>;
