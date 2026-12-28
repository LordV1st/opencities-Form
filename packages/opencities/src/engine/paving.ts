import { boxOf } from "./islets.ts";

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
  /** What each of the lines is made of: 1 asphalt, 2 paving stones, 3 gravel, 4 stones that grass grows through, 5 setts, and 0 where only the photo knows. 10 more for a street with a curb on both sides. */
  made?: number[];
  /** For each of the plots, 1 where there are sidewalks beside the street, and 0 where there are verges. */
  town?: number[];
  /** Squares and pedestrian zones: what they are made of, by the same numbers, and their rings, the outer one first. */
  squares?: [made: number, ...rings: number[][]][];
  /** Arrows on lanes: where their middle is, the compass direction they are driven in, and where they point (1 left, 2 straight on, 4 right, added up). */
  arrows?: number[][];
};
/** The part of a canvas that is needed here. */
export type Pen = Pick<CanvasRenderingContext2D, "save" | "restore" | "globalAlpha" | "beginPath" | "moveTo" | "lineTo" | "closePath" | "stroke" | "fill" | "setLineDash" | "lineWidth" | "strokeStyle" | "fillStyle" | "lineCap" | "lineJoin" | "globalCompositeOperation">;
/** A square of ground: its west and north edge in meters east and south of the center, and how many meters a pixel is wide. */
export type Spot = { west: number; north: number; size: number };
type Shape = { rings: number[][]; wide: number; dash: number[]; kind: number; /** What it is made of, and whether it has curbs. */ made: number; curb: boolean };

/** Meters along one side of the squares that say what lies where. */
const CELL = 200;
/** The most that is drawn beyond a shape's own edge, in meters: the seam of a main road seen from far away. */
const EDGE = 3;
const PATH = 0, TRACK = 1, SERVICE = 2, STREET = 3, MOTORWAY = 5;
/** Close to what the photo shows in daylight, so that streets lie in the picture and not on top of it. */
const COLORS = ["#c6bca8", "#b7a688", "#a3a3a2", "#8f9092", "#84868a", "#85878a"];
const PAINT = "#f7f6f1";
/** How many ways stones can be laid in half a turn. From `PATTERN` on, they are setts of natural stone. */
export const LAID = 60, PATTERN = 64;
/** What floor-shader.ts reads: asphalt is red, stones are green, and gravel is both. Blue is what is painted white, and less of it a curb. */
const FLOOR = ["", "#f00", "#0f0", "#ff0", "#0f0", "#0f0"], STONES = 2, SETTS = 5, WHITE = "#00f", KERB = "#00ffa0";
/** How wide a curb is, and how far to both sides of a street its sidewalks follow it, in meters. */
const CURB = 0.14, BESIDE = 9;
/** Beside a curb there is at least this much of a sidewalk, also where it lies on someone's own land. */
const WALK = 1.9;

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
    let last = "";
    const note = (x0: number, z0: number, x1: number, z1: number) => {
      for (let a = Math.floor((x0 - room) / CELL); a <= Math.floor((x1 + room) / CELL); a++) for (let b = Math.floor((z0 - room) / CELL); b <= Math.floor((z1 + room) / CELL); b++) {
        const k = `${a},${b}`;
        if (k === last) continue;
        last = k;
        const l = cells.get(k);
        if (l) l.add(s); else cells.set(k, new Set([s]));
      }
    };
    if (s.kind < 0) note(...boxOf(outer));
    // A long road is only in the squares it passes, not in all of the box around it.
    else for (let i = 0; i + 3 < outer.length; i += 2) note(Math.min(outer[i], outer[i + 2]), Math.min(outer[i + 1], outer[i + 3]), Math.max(outer[i], outer[i + 2]), Math.max(outer[i + 1], outer[i + 3]));
  };
  const PLOT = -1, ISLAND = -2, HEAD = -3, SQUARE = -4, MARK = 9, SHAFT = 10, plain = { wide: 0, dash: [], made: 0, curb: false };
  file.plots.forEach((rings, i) => put({ ...plain, rings: rings.map((r) => points(r)), kind: PLOT, made: file.town?.[i] ? STONES : 0 }));
  for (const [made, ...rings] of file.squares ?? []) put({ ...plain, rings: rings.map((r) => points(r)), kind: SQUARE, made });
  file.lines.forEach((l, i) => put({ ...plain, rings: [points(l, 2)], wide: l[1] / 10, kind: l[0], made: (file.made?.[i] ?? 0) % 10, curb: (file.made?.[i] ?? 0) > 9 }));
  for (const l of file.islands) put({ ...plain, rings: [points(l)], kind: ISLAND, made: STONES });
  for (const l of file.marks) put({ ...plain, rings: [points(l, 3)], wide: l[0] / 100, dash: l[1] ? [l[1] / 100, l[2] / 100] : [], kind: MARK });
  for (const [x, y, angle, turns] of file.arrows ?? []) {
    const { strokes, heads } = arrowShape(turns), a = (angle * Math.PI) / 180, [sin, cos] = [Math.sin(a), Math.cos(a)];
    const lay = (l: number[]) => l.flatMap((_, i) => (i % 2 ? [] : [x / 10 + l[i] * cos + l[i + 1] * sin, -y / 10 + l[i] * sin - l[i + 1] * cos]));
    for (const l of strokes) put({ ...plain, rings: [lay(l)], wide: 0.2, kind: SHAFT });
    for (const l of heads) put({ ...plain, rings: [lay(l)], kind: HEAD });
  }

  /** Everything on a square of ground, from the first to the last, and what draws a ring on it. */
  const within = ({ west, north, size }: Spot, pixels: number) => {
    const across = pixels * size, found = new Set<Shape>();
    for (let a = Math.floor(west / CELL); a <= Math.floor((west + across) / CELL); a++) for (let b = Math.floor(north / CELL); b <= Math.floor((north + across) / CELL); b++) for (const s of cells.get(`${a},${b}`) ?? []) found.add(s);
    const all = [...found].sort((a, b) => order.get(a)! - order.get(b)!);
    return {
      all, of: (test: (kind: number) => boolean) => all.filter((s) => test(s.kind)),
      trace: (g: Pen, ring: number[]) => { for (let i = 0; i < ring.length; i += 2) { const x = (ring[i] - west) / size, y = (ring[i + 1] - north) / size; if (i) g.lineTo(x, y); else g.moveTo(x, y); } },
    };
  };

  return {
    /** Whether the file says what streets are made of, which `floor` needs. */
    solid: file.made !== undefined,
    on({ west, north, size }: Spot, pixels: number): { strength: number; draw: (g: Pen) => void }[] {
      const { all, of, trace } = within({ west, north, size }, pixels);
      if (!all.length) return [];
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
    /** What a square of ground is made of, for someone who stands on it. `made` draws it in the colors of `FLOOR`, and `laid` which way its stones lie, in red, and in green where the map is sure of what lies there. Null where only the photo knows. */
    floor(spot: Spot, pixels: number): { made: (g: Pen) => void; laid: (g: Pen) => void } | null {
      const { all, of, trace } = within(spot, pixels), { west, north, size } = spot, across = pixels * size;
      if (!all.length) return null;
      const areas = (g: Pen, list: Shape[], color: (s: Shape) => string) => { for (const s of list) { g.fillStyle = color(s); g.beginPath(); for (const r of s.rings) { trace(g, r); g.closePath(); } g.fill("evenodd"); } };
      const lines = (g: Pen, list: Shape[], color: (s: Shape) => string, more = 0) => { g.lineCap = g.lineJoin = "round"; for (const s of list) { g.strokeStyle = color(s); g.lineWidth = (s.wide + more) / size; g.beginPath(); trace(g, s.rings[0]); g.stroke(); } };
      const color = (s: Shape) => FLOOR[s.made], known = (kind: (k: number) => boolean) => of(kind).filter((s) => s.made), squares = known((k) => k === SQUARE), ways = known((k) => k >= PATH && k <= SERVICE), streets = known((k) => k >= STREET && k <= MOTORWAY);
      /** The way a line runs, as one of `LAID` numbers for half a turn. */
      const way = (dx: number, dz: number) => ((Math.round((Math.atan2(dz, dx) / Math.PI) * LAID) % LAID) + LAID) % LAID, sure = (n: number, is = true) => `rgb(${n},${is ? 255 : 0},0)`;
      const along = (g: Pen, list: Shape[], more: number, is = true) => {
        g.lineCap = "round";
        for (const s of list) for (let i = 2, [r] = s.rings; i < r.length; i += 2) {
          const room = s.wide / 2 + more, [ax, az, bx, bz] = [r[i - 2], r[i - 1], r[i], r[i + 1]];
          if (Math.max(ax, bx) < west - room || Math.min(ax, bx) > west + across + room || Math.max(az, bz) < north - room || Math.min(az, bz) > north + across + room) continue;
          g.strokeStyle = sure(way(bx - ax, bz - az) + (is && s.made === SETTS ? PATTERN : 0), is); g.lineWidth = (2 * room) / size; g.beginPath(); trace(g, [ax, az, bx, bz]); g.stroke();
        }
      };
      return {
        made(g) {
          const curbed = streets.filter((s) => s.curb);
          lines(g, curbed, () => FLOOR[STONES], 2 * WALK);
          areas(g, known((k) => k === PLOT), color);
          areas(g, squares, color);
          lines(g, ways, color);
          // The curbs lie under the streets, so none runs across a junction.
          lines(g, curbed, () => KERB, 2 * CURB);
          lines(g, streets, color);
          areas(g, of((k) => k === ISLAND), () => KERB);
          // Paint keeps what it is on.
          g.globalCompositeOperation = "lighter";
          g.lineCap = "butt"; g.strokeStyle = WHITE;
          for (const s of of((k) => k === MARK || k === SHAFT)) { g.setLineDash(s.dash.map((d) => d / size)); g.lineWidth = Math.max(1.8, s.wide / size); g.beginPath(); trace(g, s.rings[0]); g.stroke(); }
          g.setLineDash([]);
          areas(g, of((k) => k === HEAD), () => WHITE);
          g.globalCompositeOperation = "source-over";
        },
        laid(g) {
          // Sidewalks follow their street, and stones on a square its longest side.
          along(g, streets, BESIDE, false);
          areas(g, squares, (s) => { const [r] = s.rings; let far = 0, n = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, d = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]); if (d > far) { far = d; n = way(r[j] - r[i], r[j + 1] - r[i + 1]); } } return sure(n + (s.made === SETTS ? PATTERN : 0)); });
          along(g, ways, 0.1);
          along(g, streets, CURB + 0.1);
          areas(g, of((k) => k === ISLAND), () => sure(0));
        },
      };
    },
  };
}
export type Paving = ReturnType<typeof pavingOf>;
