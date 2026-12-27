import * as THREE from "three";
import { trailFragment, trailVertex, signFragment, signVertex } from "./trail-shaders.ts";
import { roadHeight } from "./road-height.ts";
import type { Ground } from "./hills.ts";

/** What people do on a route. `net` stands for all signposted ways together, with or without a name. */
export type TrailKind = "bike" | "foot";
export type Trail = { id: string; name: string; kind: TrailKind | "net"; /** What stands on its signs, such as "X22". */ ref?: string; /** How long it is on this map, in kilometers. */ km: number; /** It lies on this map as a whole. */ whole?: true; source: string };
/** A numbered junction, and the next ones: number, kilometers and town. */
export type Junction = { ref: string; at: [lat: number, lon: number]; next: [ref: string, km: number, town: string][]; source: string };
/** What `npm run trails` writes. The line of each way is in decimeters east and north of the center, each point as the change from the one before it. */
export type TrailFile = { read: string; routes: Trail[]; nodes: Junction[]; ways: { of: number[]; line: number[] }[] };
/** A route that someone asks about, with the others that share the street at the spot they tapped, and where all of it lies: its middle, and how many meters it is across. */
export type TrailFacts = Trail & { color: string; beside: string[]; at: [lat: number, lon: number]; across: number };
export type Trails = ReturnType<typeof trailsOf>;
type Host = {
  file: TrailFile; ground: Ground; /** Roads on bridges, in half meters. */ decks: number[][]; scene: THREE.Scene; /** Has `uFar`, how far people see through the haze. */ uniforms: Record<string, THREE.IUniform>; scale: THREE.IUniform<number>; dense: () => number;
  /** From latitude and longitude to meters east and south of the middle of the map, and back. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number]; from: (x: number, z: number) => [lat: number, lon: number];
  still: boolean; wake: () => void;
};
type Point = [x: number, y: number];
/** One route along one way: how far beside the street it lies at each point, counted in its own widths. */
export type Strand = { route: number; way: number; line: Point[]; side: Point[]; shift: number[] };

/** In this order, neighbors stay apart for people who see fewer colors. The name always stands beside the color. */
const COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];
/** The ways without a name are thin and white, with a dark edge. */
const PLAIN = "#ffffff", STEP = 12, /** Meters between two points where the ground is uneven. */ FINE = 3, /** Meters over which a route moves over when another one joins it. */ EASE = 40, THIN = 0.62;

const pointsOf = (d: number[]) => { const out: Point[] = []; let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) out.push([(x += d[i]) / 10, (y += d[i + 1]) / 10]); return out; };
const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The strands of one kind. Routes on the same way lie side by side in the order of the file, and a street of the net is only drawn where no route with a name runs. `uneven` says that the ground between two points isn't straight, so that a strand gets more points there and never dips into the street. */
export function strandsOf({ routes, ways }: Pick<TrailFile, "routes" | "ways">, kind: TrailKind, uneven: (a: Point, b: Point) => boolean = () => false): Strand[] {
  const out: Strand[] = [], ends = new Map<string, { strand: Strand; start: boolean }[]>(), key = (route: number, [x, y]: Point) => `${route} ${Math.round(x * 10)} ${Math.round(y * 10)}`;
  ways.forEach(({ of, line }, way) => {
    const named = of.filter((r) => routes[r].kind === kind), here = named.length || kind === "foot" ? named : of.filter((r) => routes[r].kind === "net");
    if (!here.length) return;
    const split = (q: Point, p: Point, n: number) => Array.from({ length: n }, (_, k): Point => [q[0] + ((p[0] - q[0]) * (k + 1)) / n, q[1] + ((p[1] - q[1]) * (k + 1)) / n]);
    const rough = pointsOf(line), even = rough.flatMap((p, i) => (i ? split(rough[i - 1], p, Math.max(1, Math.ceil(far(p, rough[i - 1]) / STEP))) : [p]));
    const fine = even.flatMap((p, i) => (i && uneven(even[i - 1], p) ? split(even[i - 1], p, Math.max(1, Math.ceil(far(p, even[i - 1]) / FINE))) : [p]));
    // Across the line at each point. At a bend it is a little longer, so the strands stay as far apart.
    const side = fine.map((p, i): Point => {
      const [a, b] = [fine[Math.max(0, i - 1)], fine[Math.min(fine.length - 1, i + 1)]], unit = (u: Point, v: Point): Point => { const l = far(u, v) || 1; return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; };
      const s = i ? unit(a, p) : unit(p, b), t = i < fine.length - 1 ? unit(p, b) : unit(a, p), x = s[0] + t[0], y = s[1] + t[1], l = Math.hypot(x, y);
      if (l < 0.4) return [t[1], -t[0]];
      const longer = Math.min(1.7, 2 / l) / l;
      return [y * longer, -x * longer];
    });
    here.forEach((route, k) => {
      const strand = { route, way, line: fine, side, shift: fine.map(() => k - (here.length - 1) / 2) };
      out.push(strand);
      for (const [p, start] of [[fine[0], true], [fine[fine.length - 1], false]] as const) { const at = key(route, p), l = ends.get(at); if (l) l.push({ strand, start }); else ends.set(at, [{ strand, start }]); }
    });
  });
  // Where another route joins or leaves, a strand moves over little by little.
  const meets: { strand: Strand; start: boolean; to: number }[] = [];
  for (const both of ends.values()) {
    if (both.length !== 2 || both[0].strand === both[1].strand) continue;
    const [a, b] = both, turned = a.start === b.start ? -1 : 1, [p, q] = [a.strand.shift[0], b.strand.shift[0] * turned];
    if (p !== q) meets.push({ ...a, to: (p + q) / 2 }, { ...b, to: ((p + q) / 2) * turned });
  }
  for (const { strand: { line, shift }, start, to } of meets) {
    const usual = shift[shift.length >> 1], whole = line.reduce((s, p, i) => s + (i ? far(p, line[i - 1]) : 0), 0), ease = Math.min(EASE, whole / 2);
    let gone = 0;
    for (let n = 0; n < line.length; n++) {
      const i = start ? n : line.length - 1 - n;
      if (n) gone += far(line[i], line[start ? i - 1 : i + 1]);
      if (gone >= ease) break;
      const t = gone / ease, k = t * t * (3 - 2 * t);
      shift[i] = to + (usual - to) * k;
    }
  }
  return out;
}

/** The signposted routes of a place. Nothing shows until someone asks for the ones to cycle or the ones to walk. */
export function trailsOf({ file, ground, decks, scene, uniforms: { uFar }, scale, dense, spot, from, still, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; }, v = new THREE.Vector3();
  scene.add(group);
  const { routes, nodes } = file, road = roadHeight(ground, decks), turn = { bike: 0, foot: 0 };
  const colors = routes.map((r) => (r.kind === "net" ? PLAIN : COLORS[turn[r.kind]++ % COLORS.length]));
  const uDense = { value: 1 }, uWide = { value: 3 }, uLeast = { value: 1.2 }, uLift = { value: 1.2 }, uChosen = { value: -1 };

  // Each kind gets its shapes when someone asks for it for the first time.
  type Layer = { strands: Strand[]; heights: number[][]; uShow: THREE.IUniform<number>; meshes: THREE.Mesh[] };
  const layers = new Map<TrailKind, Layer>(), rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace).toArray();
  const layerOf = (kind: TrailKind): Layer => {
    const had = layers.get(kind);
    if (had) return had;
    const uneven = (a: Point, b: Point) => { const [p, q] = [ground(a[0], -a[1]), ground(b[0], -b[1])]; return [0.25, 0.5, 0.75].some((t) => Math.abs(ground(a[0] + (b[0] - a[0]) * t, -a[1] - (b[1] - a[1]) * t) - p - (q - p) * t) > 0.05); };
    const strands = strandsOf(file, kind, uneven), known = new Map<number, number[]>(), uShow = { value: 0 };
    const heights = strands.map(({ way, line, side }) => known.get(way) ?? known.set(way, line.map(([x, y], i) => { const [a, b] = side[i], l = Math.hypot(a, b) || 1; return road(x, -y, -b / l, -a / l); })).get(way)!);
    const xyz: number[] = [], across: number[] = [], place: number[] = [], color: number[] = [], edge: number[] = [], of: number[] = [], index: number[] = [];
    strands.forEach(({ route, line, side, shift }, s) => {
      const first = xyz.length / 3, plain = routes[route].kind === "net", c = rgb(colors[route]), e = rgb(plain ? "#33424c" : "#ffffff");
      line.forEach(([x, y], i) => {
        for (const w of [-1, 1]) { xyz.push(x, heights[s][i], -y); across.push(side[i][0], -side[i][1]); place.push(shift[i], w, plain ? THIN : 1); color.push(...c); edge.push(...e); of.push(route); }
        if (i) { const o = first + i * 2; index.push(o - 2, o - 1, o, o - 1, o + 1, o); }
      });
    });
    const shape = keep(new THREE.BufferGeometry());
    for (const [name, list, n] of [["position", xyz, 3], ["aSide", across, 2], ["aPlace", place, 3], ["aColor", color, 3], ["aEdge", edge, 3], ["aRoute", of, 1]] as const) shape.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    shape.setIndex(index);
    // Behind houses and trees a route still shows, but faintly.
    const meshes = [[false, 0.3], [true, 0.95]].map(([depthTest, see], i) => {
      const mesh = new THREE.Mesh(shape, keep(new THREE.ShaderMaterial({ vertexShader: trailVertex, fragmentShader: trailFragment, uniforms: { uFar, uScale: scale, uDense, uWide, uLeast, uLift, uChosen, uShow, uSee: { value: see } }, transparent: true, depthWrite: false, depthTest: Boolean(depthTest), side: THREE.DoubleSide })));
      mesh.frustumCulled = false; mesh.renderOrder = 20 + i; mesh.visible = false;
      group.add(mesh);
      return mesh;
    });
    const layer = { strands, heights, uShow, meshes };
    layers.set(kind, layer);
    return layer;
  };

  // The junctions are for cycling.
  const stand = nodes.map(({ at }) => { const [x, z] = spot(at); return new THREE.Vector3(x, ground(x, z) + 6, z); });
  let signs: { points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>; mark: THREE.BufferAttribute } | null = null;
  const uNear = { value: 1e6 }, uSigns = { value: 0 };
  const signsOf = () => {
    if (signs || !nodes.length) return signs;
    const CELL = 96, columns = Math.ceil(Math.sqrt(nodes.length)), rows = Math.ceil(nodes.length / columns), canvas = Object.assign(document.createElement("canvas"), { width: columns * CELL, height: rows * CELL }), g = canvas.getContext("2d")!;
    g.fillStyle = "#000000"; g.fillRect(0, 0, canvas.width, canvas.height); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 50px system-ui, sans-serif";
    nodes.forEach(({ ref }, i) => g.fillText(ref, ((i % columns) + 0.5) * CELL, (Math.floor(i / columns) + 0.53) * CELL, 58));
    const text = keep(new THREE.CanvasTexture(canvas)), shape = keep(new THREE.BufferGeometry().setFromPoints(stand)), mark = new THREE.BufferAttribute(new Float32Array(nodes.length), 1);
    shape.setAttribute("aCell", new THREE.Float32BufferAttribute(nodes.flatMap((_, i) => [i % columns, rows - 1 - Math.floor(i / columns)]), 2));
    shape.setAttribute("aOn", mark);
    const points = new THREE.Points(shape, keep(new THREE.ShaderMaterial({ vertexShader: signVertex, fragmentShader: signFragment, uniforms: { uFar, uDense, uNear, uShow: uSigns, uText: { value: text }, uGrid: { value: new THREE.Vector2(columns, rows) } }, transparent: true, depthWrite: false, depthTest: false })));
    points.frustumCulled = false; points.renderOrder = 25; points.visible = false;
    group.add(points);
    return (signs = { points, mark });
  };

  let kind: TrailKind | null = null, chosen: string | null = null, onFoot = false;
  const whole = new Map<number, { at: [number, number]; across: number }>(), lies = (route: number) => {
    const had = whole.get(route);
    if (had) return had;
    const all = file.ways.filter((w) => w.of.includes(route)).flatMap((w) => pointsOf(w.line)), [w, e, s, n] = all.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.max(b, x), Math.min(c, y), Math.max(d, y)], [Infinity, -Infinity, Infinity, -Infinity]), box = { at: from((w + e) / 2, -(s + n) / 2), across: Math.max(e - w, n - s) };
    whole.set(route, box);
    return box;
  };
  const facts = (route: number, beside: number[] = []): TrailFacts => ({ ...routes[route], color: colors[route], beside: beside.map((r) => routes[r].id), ...lies(route) });
  const light = () => { uChosen.value = routes.findIndex((r) => r.id === chosen); if (signs) { nodes.forEach((n, i) => signs!.mark.setX(i, n.ref === chosen ? 1 : 0)); signs.mark.needsUpdate = true; } wake(); };
  return {
    get on() { return kind; },
    get chosen() { return chosen; },
    /** Shows the routes to cycle or to walk, or with null none. Whatever was chosen is let go when it goes out of sight. */
    show(next: TrailKind | null) {
      if (next) { layerOf(next); if (next === "bike") signsOf(); }
      if (next !== kind && chosen) this.choose(null);
      kind = next;
      if (still) { for (const [k, { uShow }] of layers) uShow.value = Number(k === kind); uSigns.value = Number(kind === "bike"); }
      wake();
    },
    /** Lifts a route out by its id, or a junction by its number, and tells about it. `way` is the one that someone tapped. */
    choose(id: string | null, way?: number): TrailFacts | Junction | null {
      const route = routes.findIndex((r) => r.id === id), node = nodes.find((n) => n.ref === id);
      chosen = route >= 0 || node ? id : null;
      light();
      if (node) return node;
      return route < 0 ? null : facts(route, way === undefined ? [] : file.ways[way].of.filter((r) => r !== route && routes[r].kind === routes[route].kind));
    },
    all: () => ({ read: file.read, routes: routes.map((_, i) => facts(i)), nodes }),
    /** `distance` is how far the view is from what it looks at, in meters, and `street` is true while someone roams. */
    step(dt: number, distance: number, street: boolean) {
      uDense.value = dense(); onFoot = street;
      // Up close on the street it is a line of paint. Up high it stands over grass and curbs.
      uLift.value = street ? 0.16 : 1.2; uLeast.value = street ? 0.3 : 1.2; uNear.value = street ? 700 : 1e6;
      uWide.value = street ? 0.6 : 3.3 - 0.9 * Math.min(1, Math.max(0, (distance - 1500) / 6000));
      const ease = (u: THREE.IUniform<number>, to: number) => { u.value += Math.sign(to - u.value) * Math.min(dt * 3.5, Math.abs(to - u.value)); return u.value > 0.01; };
      for (const [k, { uShow, meshes }] of layers) { const seen = ease(uShow, Number(k === kind)); meshes[0].visible = seen && !street; meshes[1].visible = seen; }
      if (signs) { signs.points.visible = ease(uSigns, Number(kind === "bike")); if (signs.points.material.depthTest !== street) { signs.points.material.depthTest = street; signs.points.material.needsUpdate = true; } }
    },
    /** The route or junction at a spot on the screen, in pixels from the top left, and how far away it is. `id` fits `choose`. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): { id: string; far: number; way?: number; sign?: true } | null {
      if (!kind) return null;
      const seen = (x: number, y: number, z: number): [x: number, y: number, far: number] | null => { v.set(x, y, z); const away = v.distanceTo(camera.position); v.project(camera); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py, away]; };
      let best: { id: string; far: number; way?: number; sign?: true } | null = null, near = 1;
      if (kind === "bike") stand.forEach((p, i) => { const s = seen(p.x, p.y, p.z), off = s && s[2] < uNear.value ? Math.hypot(s[0], s[1]) / (16 + slack) : 1; if (off < near) { near = off; best = { id: nodes[i].ref, far: s![2], sign: true }; } });
      if (best) return best;
      const per = height / (2 * Math.tan((camera.fov * Math.PI) / 360)), { strands, heights } = layerOf(kind);
      strands.forEach(({ route, way, line, side, shift }, n) => {
        let last: [number, number, number] | null = null;
        for (let i = 0; i < line.length; i++) {
          const x = line[i][0], y = heights[n][i] + uLift.value, z = -line[i][1], away = v.set(x, y, z).distanceTo(camera.position), over = shift[i] * Math.max(uLeast.value, (uWide.value * away) / per) * 2.05;
          const now = seen(x + side[i][0] * over, y, z - side[i][1] * over);
          if (now && last) {
            const dx = now[0] - last[0], dy = now[1] - last[1], t = Math.min(1, Math.max(0, -(last[0] * dx + last[1] * dy) / (dx * dx + dy * dy || 1))), off = Math.hypot(last[0] + dx * t, last[1] + dy * t) / (Math.max(uWide.value, (uLeast.value * per) / away) + slack);
            if (off < near) { near = off; best = { id: routes[route].id, far: last[2] + (now[2] - last[2]) * t, way }; }
          }
          last = now;
        }
      });
      return best;
    },
    /** For tests and pictures. */
    status: () => ({ kind, chosen, onFoot, drawn: [...layers].map(([k, l]) => ({ kind: k, strands: l.strands.length, points: l.strands.reduce((s, { line }) => s + line.length, 0) })) }),
    dispose() { group.removeFromParent(); for (const t of trash) t.dispose(); },
  };
}
