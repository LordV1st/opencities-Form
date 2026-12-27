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
  /** Arrows on lanes: where their middle is, the compass direction they are driven in, and where they point (1 left, 2 straight on, 4 right, added up). */
  arrows?: number[][];
};
/** The part of a canvas that is needed here. */
export type Pen = Pick<CanvasRenderingContext2D, "beginPath" | "moveTo" | "lineTo" | "closePath" | "stroke" | "fill" | "setLineDash" | "lineWidth" | "strokeStyle" | "fillStyle" | "lineCap" | "lineJoin">;
/** A square of ground: its west and north edge in meters east and south of the center, and how many meters a pixel is wide. */
export type Spot = { west: number; north: number; size: number };
type Shape = { rings: number[][]; wide: number; dash: number[]; kind: number };

/** Meters along one side of the squares that say what lies where. */
const CELL = 200;
/** The most that is drawn beyond a shape's own edge, in meters: the seam of a main road seen from far away. */
const EDGE = 3;
const PATH = 0, TRACK = 1, SERVICE = 2, STREET = 3, MOTORWAY = 5;
/** Close to what the photo shows in daylight, so that streets lie in the picture and not on top of it. */
const COLORS = ["#c6bca8", "#b7a688", "#a3a3a2", "#8f9092", "#84868a", "#85878a"];
const PAINT = "#f7f6f1";

/** An arrow on a lane, as strokes and triangles in meters: to the right of its middle, and ahead of it. It is 5 m long, as in a town. */
export function arrowShape(turns: number): { strokes: number[][]; heads: number[][] } {
  const strokes: number[][] = [], heads: number[][] = [];
  if (turns & 2) { strokes.push([0, -2.5, 0, 1.4]); heads.push([-0.45, 1.2, 0.45, 1.2, 0, 2.5]); }
  for (const [bit, way] of [[1, -1], [4, 1]]) if (turns & bit) {
    // A turn leaves the shaft further back when there is also a way straight on.
    const y = turns & 2 ? -0.6 : 0.4;
    strokes.push([0, -2.5, 0, y - 0.5, way * 0.25, y + 0.25, way * 0.6, y + 0.7]);
    heads.push([way * 0.28, y + 1, way * 0.95, y + 0.4, way * 1.15, y + 1.45]);
  }
  return { strokes, heads };
}

/** The painter of a place's streets. `on` lists what to paint over a square of ground, from the bottom to the top. Each layer is drawn solid and then laid over the photo with its strength, so crossings aren't darker than the streets. */
export function pavingOf(file: PavingFile) {
  const cells = new Map<string, Set<Shape>>(), order = new Map<Shape, number>();
  const points = (d: number[], from = 0) => { const out: number[] = []; let x = 0, y = 0; for (let i = from; i + 1 < d.length; i += 2) out.push((x += d[i]) / 10, -(y += d[i + 1]) / 10); return out; };
  const put = (s: Shape) => {
    order.set(s, order.size);
    const [outer] = s.rings, room = s.wide / 2 + EDGE;
    // A long road is only in the squares it passes, not in all of the box around it.
    const area = s.kind < 0, step = area ? outer.length : 2;
    for (let i = 0; i + (area ? 0 : 3) < outer.length; i += step) {
      const xs = area ? outer.filter((_, k) => k % 2 === 0) : [outer[i], outer[i + 2]], zs = area ? outer.filter((_, k) => k % 2) : [outer[i + 1], outer[i + 3]];
      for (let a = Math.floor((Math.min(...xs) - room) / CELL); a <= Math.floor((Math.max(...xs) + room) / CELL); a++) for (let b = Math.floor((Math.min(...zs) - room) / CELL); b <= Math.floor((Math.max(...zs) + room) / CELL); b++) { const k = `${a},${b}`, l = cells.get(k); if (l) l.add(s); else cells.set(k, new Set([s])); }
    }
  };
  const PLOT = -1, ISLAND = -2, HEAD = -3, MARK = 9, SHAFT = 10;
  for (const rings of file.plots) put({ rings: rings.map((r) => points(r)), wide: 0, dash: [], kind: PLOT });
  for (const l of file.lines) put({ rings: [points(l, 2)], wide: l[1] / 10, dash: [], kind: l[0] });
  for (const l of file.islands) put({ rings: [points(l)], wide: 0, dash: [], kind: ISLAND });
  for (const l of file.marks) put({ rings: [points(l, 3)], wide: l[0] / 100, dash: l[1] ? [l[1] / 100, l[2] / 100] : [], kind: MARK });
  for (const [x, y, angle, turns] of file.arrows ?? []) {
    const { strokes, heads } = arrowShape(turns), a = (angle * Math.PI) / 180, [sin, cos] = [Math.sin(a), Math.cos(a)];
    const lay = (l: number[]) => l.flatMap((_, i) => (i % 2 ? [] : [x / 10 + l[i] * cos + l[i + 1] * sin, -y / 10 + l[i] * sin - l[i + 1] * cos]));
    for (const l of strokes) put({ rings: [lay(l)], wide: 0.2, dash: [], kind: SHAFT });
    for (const l of heads) put({ rings: [lay(l)], wide: 0, dash: [], kind: HEAD });
  }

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
      /** Paint is a little wider than in the street, or it would be lost from above. */
      const paint = (list: Shape[], least: number) => (g: Pen) => { g.lineCap = "butt"; g.lineJoin = "round"; g.strokeStyle = PAINT; for (const s of list) { g.setLineDash(s.dash.map((d) => d / size)); g.lineWidth = Math.max(least, (s.wide < 0.3 ? s.wide * 1.5 : s.wide) / size); g.beginPath(); trace(g, s.rings[0]); g.stroke(); } g.setLineDash([]); };
      const layers = [
        { strength: wide ? 0.25 : 0.38, list: of((k) => k === PLOT), draw: areas(of((k) => k === PLOT), "#bcb7ad") },
        { strength: wide ? 0.35 : 0.5, list: of((k) => k === PATH || k === TRACK), draw: lines(of((k) => k === PATH || k === TRACK), own, 1) },
        { strength: close ? 0.35 : 0.45, list: of((k) => k === SERVICE), draw: lines(of((k) => k === SERVICE), own, 1.2) },
        // A faint seam on both sides, and the asphalt over it. Streets run into each other without an edge, and some of the photo shows through.
        { strength: wide ? 0.3 : 0.32, list: wide ? main : roads, draw: lines(wide ? main : roads, () => "#c9c5bb", 2, close ? 0.5 : wide ? 5 : 0.9) },
        { strength: close ? 0.66 : 0.7, list: roads, draw: (g: Pen) => { lines(wide ? roads.filter((s) => s.kind === STREET) : roads, own, 1.6)(g); if (wide) lines(main, own, 2)(g); } },
        { strength: 0.6, list: close ? of((k) => k === ISLAND) : [], draw: areas(of((k) => k === ISLAND), "#cbc6bb") },
        { strength: close ? 0.9 : 0.75, list: wide ? [] : of((k) => k === MARK), draw: paint(of((k) => k === MARK), close ? 1.8 : 1) },
        { strength: close ? 0.9 : 0.6, list: wide ? [] : of((k) => k === SHAFT || k === HEAD), draw: (g: Pen) => { paint(of((k) => k === SHAFT), 1)(g); areas(of((k) => k === HEAD), PAINT)(g); } },
      ];
      return layers.filter((l) => l.list.length).map(({ strength, draw }) => ({ strength, draw }));
    },
  };
}
export type Paving = ReturnType<typeof pavingOf>;
