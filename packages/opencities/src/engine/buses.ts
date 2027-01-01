import * as THREE from "three";
import type { Boarded } from "./aboard.ts";
import { alongAt, departuresAt, leavingAt, NO_PICKUP, platformGroups, rideOf, secondsIn, serviceOf, shownAt, spotAt, tripsAt, wayOf, type BusFile, type Ride, type Trip, type Way } from "./bus-times.ts";
import { lineFragment, lineVertex, markFragment, markVertex, paneFragment, standFragment, standVertex } from "./bus-shaders.ts";
import { benchShape, binShape, BODIES, onlyBusesShape, platformShape, poleShape, shelterShape, type Body as Shape } from "./bus-shapes.ts";
import { yardOf } from "./bus-yard.ts";
import { fleetOf } from "./fleet.ts";
import { holds } from "./pit.ts";
import { clearAhead, lightAt, type Body } from "./traffic.ts";
import { roadHeight } from "./road-height.ts";
import type { Ground } from "./hills.ts";

/** A bus on the street, for whoever bumps into it. `sin` and `cos` point where it goes. */
export type BusBlock = { x: number; y: number; z: number; sin: number; cos: number; wide: number; long: number; tall: number };
/** What a card is about. A bus goes by the key of its trip. */
export type What = { stop: number } | { bus: string };
export type Signal = { x: number; z: number; turn: number; first: boolean };
/** Someone roaming, whom buses brake for, and the traffic lights around them. */
export type Street = { at: { x: number; y: number; z: number }; signals: Signal[]; round: number; /** They look out of something that drives, so no bus brakes for them. */ inside?: boolean };
type Host = {
  file: BusFile; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; /** What the city's shadows need. */ defines?: Record<string, unknown>; small?: boolean; scale: THREE.IUniform<number>; /** The same with all pixels, see build.ts. */ sees: { readonly value: number }; dense: () => number;
  /** Roads on bridges, in half meters: width, then east, north and height of each point. */
  decks: number[][]; cars: () => { x: number; y: number; z: number }[];
  /** Marks the stops only while someone chose the lines that show, and not from the start. */
  stopsWithLines?: boolean;
};
type Moving = { key: string; route: number; start: number; cell: number; /** Seconds behind the timetable, because something was in the way. */ late: number; rate: number; ride: Ride; way: Way; shape: Shape; kind: number; /** 0 is white, and the others count from 1 in `PAINTED`. */ paint: number; x: number; y: number; z: number; turn: number; pitch: number; show: number; size: number; blocks: Body[]; /** The steering, the brake lights, the doors and the indicators, and how far its wheels have turned. */ steer: number; brake: number; door: number; blink: number; roll: number; /** When it stands at each stop, in seconds after its start. */ stands: [come: number, go: number][] };

export const LINE_COLORS = ["#e34948", "#2a78d6", "#1baa62", "#eda100", "#8a5bd6", "#e8569c", "#12a5a5", "#eb6834"];
/** The color of a line on the map. Two lines can share one, so the number always stands beside it, in black, which is easy to read on all of them. */
export const colorOf = (line: number) => LINE_COLORS[line % LINE_COLORS.length];
const NEAR = 650, AGAIN = 90, /** Whoever gets in does so this many seconds before the bus leaves, while its doors are open. */ EARLY = 12, HEIGHT = 0.14, CELLS = 24, KINDS = ["bus", "small", "van"] as const;
/** Companies whose city buses wear colors of their own, which vehicle-shaders.ts paints. */
/** From so many pixels on the screen from its middle to its ends, a bus is large enough to be meant by a tap. From high over the whole city nobody sees one. */
const SEEN = 2.5;
const PAINTED = [/Regionalverkehr Münsterland/];
const FONT = "\"Arial Narrow\", \"Roboto Condensed\", system-ui, sans-serif";

const canvasOf = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
/** Writes one line of text, smaller if it wouldn't fit. */
function write(g: CanvasRenderingContext2D, text: string, x: number, y: number, room: number, size: number, weight = 600) {
  g.font = `${weight} ${size}px ${FONT}`;
  const wide = g.measureText(text).width;
  if (wide > room) g.font = `${weight} ${Math.max(9, (size * room) / wide)}px ${FONT}`;
  g.fillText(text, x, y, room);
}

export function busesOf({ file, ground, scene, uniforms, defines = {}, small = false, scale, sees, dense, decks, cars, stopsWithLines = false }: Host) {
  const group = new THREE.Group(), { lines, stops, routes } = file, service = serviceOf(file);
  scene.add(group);
  const seat = new THREE.Object3D(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; };
  const at = ([x, y]: readonly [number, number]): [number, number] => [x / 10, -y / 10], time = { value: 0 };

  // What the buses show in front: the line and where they go.
  const said = new Map<string, number>(), cellOf = routes.map((r) => { const k = `${r.line} ${r.to}`; if (!said.has(k)) said.set(k, said.size); return said.get(k)!; });
  const rows = Math.max(1, Math.ceil(said.size / 2)), shown = canvasOf(1024, rows * 72), pen = shown.getContext("2d")!;
  pen.fillStyle = "#0b0b0a"; pen.fillRect(0, 0, shown.width, shown.height); pen.fillStyle = "#ffb534"; pen.textBaseline = "middle";
  for (const [k, i] of said) {
    const [line, ...to] = k.split(" "), x = (i % 2) * 512, y = Math.floor(i / 2) * 72 + 38;
    pen.textAlign = "center"; write(pen, lines[Number(line)].ref, x + 70, y, 120, 58, 700);
    pen.textAlign = "left"; write(pen, to.join(" "), x + 146, y, 356, 44);
  }
  const screen = keep(new THREE.CanvasTexture(shown));
  screen.anisotropy = 4;
  const signs = canvasOf(256 * 6, 384 * (CELLS / 6)), sheet = keep(new THREE.CanvasTexture(signs));
  sheet.anisotropy = 8;
  const onStreet = keep(new THREE.ShaderMaterial({ vertexShader: standVertex, fragmentShader: standFragment, uniforms: { ...uniforms, uText: { value: sheet }, uGrid: { value: new THREE.Vector2(6, CELLS / 6) } }, side: THREE.DoubleSide }));
  const pane = keep(new THREE.ShaderMaterial({ vertexShader: standVertex, fragmentShader: paneFragment, uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false }));

  /** Many copies of one shape. Each has four numbers of its own. */
  const copies = (shape: THREE.BufferGeometry, material: THREE.Material, most: number, order = 11) => {
    const own = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), m = new THREE.InstancedMesh(shape.setAttribute("aOwn", own), material, most);
    m.frustumCulled = false; m.count = 0; m.renderOrder = order;
    group.add(m); keep(m); keep(shape);
    return {
      mesh: m, clear() { m.count = 0; },
      put(cell: number, livery: number, seed: number, show: number) { if (m.count >= most) return; own.setXYZW(m.count, cell, livery, seed, show); m.setMatrixAt(m.count++, seat.matrix); },
      done() { m.instanceMatrix.needsUpdate = true; own.needsUpdate = true; },
    };
  };
  const place = (x: number, y: number, z: number, turn: number, pitch = 0, size = 1) => { seat.position.set(x, y, z); seat.rotation.set(pitch, turn, 0, "YXZ"); seat.scale.setScalar(size); seat.updateMatrix(); };

  // The stops. A pole looks toward the bus that comes, and a shelter opens toward the road, which is on the left of the way the buses drive.
  type Pole = { stop: number; x: number; z: number; turn: number };
  const poles: Pole[] = [], shelters: { x: number; z: number; turn: number; kind: number }[] = [], benches: { x: number; z: number; turn: number }[] = [], bins: { x: number; z: number }[] = [], solid: { x: number; z: number; r: number; tall: number }[] = [];
  const floors: { ring: [number, number][]; high: number }[] = [], sizes: { w: number; d: number }[] = [{ w: 4, d: 1.5 }];
  const middle = (ring: [number, number][]) => ring.reduce((m, p) => [m[0] + p[0] / ring.length, m[1] + p[1] / ring.length] as [number, number], [0, 0] as [number, number]);
  const nearest = (line: [number, number][], [x, z]: readonly [number, number]) => {
    let best: [number, number] = line[0], near = Infinity;
    for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), p: [number, number] = [a[0] + dx * t, a[1] + dz * t], d = Math.hypot(p[0] - x, p[1] - z); if (d < near) { near = d; best = p; } }
    return { p: best, far: near };
  };
  stops.forEach((s, stop) => {
    const [x, z] = at(s.at), h = (s.turn * Math.PI) / 180, ahead = [Math.sin(h), -Math.cos(h)], right = [Math.cos(h), Math.sin(h)], turn = Math.atan2(-ahead[0], -ahead[1]);
    if (s.platform) {
      const ring = s.platform.map(at), lane = s.lane?.map(at), mid = middle(ring);
      // The side of the platform where the buses stand.
      const sides = ring.map((p, i) => { const q = ring[(i + 1) % ring.length], m: [number, number] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return { p, q, long: Math.hypot(q[0] - p[0], q[1] - p[1]), far: lane ? nearest(lane, m).far : Math.hypot(m[0] - x, m[1] - z) }; }).filter((e) => e.long > 6), side = sides.sort((a, b) => a.far - b.far || b.long - a.long)[0];
      let edge: [number, number][] = side ? [side.p, side.q] : [];
      if (side && (side.q[1] - side.p[1]) * (mid[0] - side.p[0]) - (side.q[0] - side.p[0]) * (mid[1] - side.p[1]) < 0) edge = [side.q, side.p];
      const m = copies(platformShape(ring, edge, ground, HEIGHT), onStreet, 1, 9);
      place(0, 0, 0, 0); m.put(-1, 0, 0, 1); m.done();
      floors.push({ ring, high: HEIGHT });
      if (!side) return;
      // One pole where the first bus stands, and one where the last does.
      const front = (side.q[0] - side.p[0]) * ahead[0] + (side.q[1] - side.p[1]) * ahead[1] > 0 ? [side.q, side.p] : [side.p, side.q], inward = [mid[0] - (side.p[0] + side.q[0]) / 2, mid[1] - (side.p[1] + side.q[1]) / 2], il = Math.hypot(inward[0], inward[1]) || 1;
      for (const along of [1.6, Math.max(1.6, side.long - 13)]) { const t = along / side.long; poles.push({ stop, x: front[0][0] + (front[1][0] - front[0][0]) * t + (inward[0] / il) * 0.75, z: front[0][1] + (front[1][1] - front[0][1]) * t + (inward[1] / il) * 0.75, turn }); }
      return;
    }
    poles.push({ stop, x, z, turn });
    if (s.shelter) shelters.push({ x: x + right[0] * 1.35 - ahead[0] * 3.4, z: z + right[1] * 1.35 - ahead[1] * 3.4, turn: Math.atan2(-right[0], -right[1]), kind: 0 });
    else if (s.bench) benches.push({ x: x + right[0] * 0.9 - ahead[0] * 1.8, z: z + right[1] * 0.9 - ahead[1] * 1.8, turn: Math.atan2(-right[0], -right[1]) });
    if (s.bin) bins.push({ x: x + right[0] * 0.5 - ahead[0] * 0.7, z: z + right[1] * 0.5 - ahead[1] * 0.7 });
  });
  const poleNear = (x: number, z: number) => poles.reduce<Pole | undefined>((a, b) => (a && Math.hypot(a.x - x, a.z - z) <= Math.hypot(b.x - x, b.z - z) ? a : b), undefined);
  for (const outline of file.shelters) {
    const ring = outline.map(at), mid = middle(ring), sides = ring.map((p, i) => { const q = ring[(i + 1) % ring.length]; return { dx: q[0] - p[0], dz: q[1] - p[1], long: Math.hypot(q[0] - p[0], q[1] - p[1]) }; }), wide = [...sides].sort((a, b) => b.long - a.long)[0];
    const dx = wide.dx / wide.long, dz = wide.dz / wide.long, over = (ax: number, az: number) => { const v = ring.map(([x, z]) => x * ax + z * az); return Math.max(...v) - Math.min(...v); }, w = Math.max(2, Math.round(over(dx, dz) * 2) / 2), d = Math.max(1.2, Math.round(over(-dz, dx) * 5) / 5);
    // Open toward the lane, or toward the nearest pole.
    const lanes = stops.flatMap((s) => (s.lane ? [nearest(s.lane.map(at), mid)] : [])).sort((a, b) => a.far - b.far)[0], pole = poleNear(...mid)!, to = lanes?.far < 20 ? lanes.p : [pole.x, pole.z], sign = (to[0] - mid[0]) * -dz + (to[1] - mid[1]) * dx > 0 ? 1 : -1;
    let kind = sizes.findIndex((s) => s.w === w && s.d === d);
    if (kind < 0) kind = sizes.push({ w, d }) - 1;
    shelters.push({ x: mid[0], z: mid[1], turn: Math.atan2(-dz * sign, dx * sign), kind });
    // A bin in front of every shelter at the station, as in photos of it.
    if (lanes?.far < 20) bins.push({ x: mid[0] + dx * (w / 2 + 0.7) - dz * sign * (d / 2 - 0.4), z: mid[1] + dz * (w / 2 + 0.7) + dx * sign * (d / 2 - 0.4) });
  }
  /** A shelter shows the timetable of the pole beside it. */
  const stopOf = new Map(shelters.map((s) => [s, poleNear(s.x, s.z)?.stop]));
  const lift = (x: number, z: number) => floors.find((f) => holds(f.ring, x, z))?.high ?? 0;
  for (const p of poles) solid.push({ x: p.x, z: p.z, r: 0.06, tall: 3 });
  for (const b of bins) solid.push({ x: b.x, z: b.z, r: 0.2, tall: 0.9 });
  for (const b of benches) for (const o of [-0.6, 0, 0.6]) solid.push({ x: b.x + Math.cos(b.turn) * o, z: b.z - Math.sin(b.turn) * o, r: 0.25, tall: 0.5 });
  for (const s of shelters) {
    const { w, d } = sizes[s.kind], cos = Math.cos(s.turn), sin = Math.sin(s.turn), put = (px: number, pz: number, r: number) => solid.push({ x: s.x + px * cos + pz * sin, z: s.z - px * sin + pz * cos, r, tall: 2.4 });
    for (let px = -w / 2 + 0.06; px <= w / 2; px += 0.3) put(px, -d / 2 + 0.08, 0.17);
    for (let pz = -d / 2 + 0.3; pz <= d / 2; pz += 0.3) { put(-w / 2 + 0.06, pz, 0.15); put(w / 2 - 0.06, pz, 0.15); }
  }
  let yard: ReturnType<typeof yardOf> | null = null;
  if (file.yard) {
    // Over the sidewalks that roaming draws, and under its streets.
    yard = keep(yardOf(file.yard, ground, uniforms, defines, 5.15));
    const only = copies(onlyBusesShape(), onStreet, yard.signs.length || 1);
    group.add(yard.mesh);
    for (const g of yard.signs) { place(g.x, ground(g.x, g.z), g.z, g.turn); only.put(-1, 0, 0, 1); solid.push({ x: g.x, z: g.z, r: 0.06, tall: 2.7 }); }
    only.done();
  }
  const pole = copies(poleShape(), onStreet, poles.length || 1), bench = copies(benchShape(), onStreet, benches.length || 1), bin = copies(binShape(), onStreet, bins.length || 1);
  const roofs = sizes.map(({ w, d }, kind) => { const { solid, glass } = shelterShape(w, d, w > 5 ? 2.7 : 2.45), most = shelters.filter((s) => s.kind === kind).length || 1; return { solid: copies(solid, onStreet, most), glass: copies(glass, pane, most, 13) }; });
  const standing = [pole, bench, bin, ...roofs.flatMap((r) => [r.solid, r.glass])];
  let cx = Infinity, cz = Infinity, wasClose: boolean | null = null;

  /** The place of each stop's board on the sheet. */
  const cellAt = new Map<number, number>();
  /** Prints the boards and timetables of stops that have just come close enough to read. */
  const print = (list: number[]) => {
    const g = signs.getContext("2d")!;
    for (const stop of list) {
      const i = cellAt.get(stop)!, x = (i % 6) * 256, y = Math.floor(i / 6) * 384, s = stops[stop], all = departuresAt(file, stop, file.rolling ? Date.now() / 1000 : 0, 2000), kinds = new Map<string, number[]>();
      for (const d of all) { const k = `${d.line} ${d.to}`, l = kinds.get(k); if (l) l.push(d.at); else kinds.set(k, [d.at]); }
      g.fillStyle = "#f7f7f3"; g.fillRect(x, y, 256, 384); g.textBaseline = "alphabetic"; g.textAlign = "left";
      // The board: the name of the stop, then every line.
      g.fillStyle = "#0f7a43"; g.fillRect(x, y, 256, 44); g.fillStyle = "#ffffff"; write(g, s.letter ? `${s.name}  ${s.letter}` : s.name, x + 10, y + 32, 236, 28, 700);
      s.lines.slice(0, 12).forEach((l, n) => { const px = x + 10 + (n % 4) * 60, py = y + 52 + Math.floor(n / 4) * 25; g.fillStyle = "#20292d"; g.fillRect(px, py, 55, 22); g.fillStyle = "#ffffff"; g.textAlign = "center"; write(g, lines[l].ref, px + 27.5, py + 17, 50, 18, 700); });
      // The timetable of the day, as much as fits.
      g.textAlign = "left"; g.fillStyle = "#dfe6e2"; g.fillRect(x, y + 138, 256, 26); g.fillStyle = "#17211c"; write(g, `${s.name}   ${file.rolling ? "" : file.day.split("-").reverse().join(".")}`, x + 8, y + 156, 240, 15, 700);
      let py = y + 180;
      for (const [k, times] of [...kinds].slice(0, 9)) {
        const [line, ...to] = k.split(" ");
        g.fillStyle = "#17211c"; write(g, `${lines[Number(line)].ref}  ${to.join(" ")}`, x + 8, py, 240, 13, 700);
        const text = times.sort((a, b) => a - b).map(t => file.rolling ? secondsIn(file.timeZone, new Date(t * 1000)) : t).map((t) => `${Math.floor(t / 3600)}.${String(Math.floor(t / 60) % 60).padStart(2, "0")}`), fit = Math.max(1, Math.floor((9 - kinds.size) / Math.max(1, kinds.size)) + 1);
        g.fillStyle = "#3c4742";
        for (let n = 0; n < fit && n * 8 < text.length; n++) { py += 13; g.font = `500 11px ${FONT}`; text.slice(n * 8, n * 8 + 8).forEach((t, c) => g.fillText(t, x + 8 + c * 30, py)); }
        py += 16;
        if (py > y + 380) break;
      }
    }
    sheet.needsUpdate = true;
  };
  /** Stands the poles and shelters near a spot. The rest are too far away to see. */
  const stand = (x: number, z: number, close: boolean) => {
    if (Math.hypot(x - cx, z - cz) < (close ? 12 : AGAIN) && close === wasClose) return;
    cx = x; cz = z; wasClose = close;
    const near = <T extends { x: number; z: number }>(list: T[]) => list.filter((p) => Math.hypot(p.x - x, p.z - z) < NEAR);
    if (close) {
      const read = [...new Set(near(poles).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).map((p) => p.stop))].slice(0, CELLS), fresh = read.filter((s) => !cellAt.has(s)), gone = [...cellAt].filter(([s]) => !read.includes(s));
      // A board that stands stays as it is. A new one takes the place of one that is out of reach.
      for (const s of fresh) { let cell = cellAt.size; if (cell === CELLS) { const [old, its] = gone.shift()!; cellAt.delete(old); cell = its; } cellAt.set(s, cell); }
      if (fresh.length) print(fresh);
    }
    for (const c of standing) c.clear();
    for (const p of near(poles)) { place(p.x, ground(p.x, p.z) + lift(p.x, p.z), p.z, p.turn); pole.put(cellAt.get(p.stop) ?? -1, 0, 0, 1); }
    for (const b of near(benches)) { place(b.x, ground(b.x, b.z), b.z, b.turn); bench.put(-1, 0, 0, 1); }
    for (const b of near(bins)) { place(b.x, ground(b.x, b.z) + lift(b.x, b.z), b.z, 0); bin.put(-1, 0, 0, 1); }
    for (const s of near(shelters)) { place(s.x, ground(s.x, s.z) + lift(s.x, s.z), s.z, s.turn); roofs[s.kind].solid.put(cellAt.get(stopOf.get(s) ?? -1) ?? -1, 0, 0, 1); roofs[s.kind].glass.put(-1, 0, 0, 1); }
    for (const c of standing) c.done();
  };

  // The marks on the map. The bus station gets one large mark for all its platforms.
  const groups = platformGroups(stops);
  const marks = groups.flatMap((group, stop) => group[0] === stop
    ? [{ stop, at: middle(group.map((i) => at(stops[i].at))), big: stops[stop].letter ? 1 : 0 }]
    : []);
  const stationAt = stops.filter((s) => s.letter).map((s) => at(s.at));
  const points = keep(new THREE.BufferGeometry()), show = { value: 1 }, uDense = { value: 1 };
  points.setAttribute("position", new THREE.Float32BufferAttribute(marks.flatMap(({ at: [x, z] }) => [x, ground(x, z) + 5, z]), 3));
  points.setAttribute("aBig", new THREE.Float32BufferAttribute(marks.map((m) => m.big), 1));
  const dots = new THREE.Points(points, keep(new THREE.ShaderMaterial({ vertexShader: markVertex, fragmentShader: markFragment, uniforms: { uDense, uShow: show }, transparent: true, depthWrite: false, depthTest: false })));
  dots.frustumCulled = false; dots.renderOrder = 26; dots.visible = !stopsWithLines;
  group.add(dots);

  // The buses. As many as are ever on the map at once.
  let most = 1;
  for (let t = service[0]; t < service[1]; t += 60) most = Math.max(most, tripsAt(file, t).length + 3);
  const onRoad = new THREE.Group(), fleet = fleetOf(KINDS.map((k) => ({ ...BODIES[k], wide: BODIES[k].wide / 2 })), { group: onRoad, uniforms, defines, counts: KINDS.map((k) => (lines.some((l) => l.kind === k) ? most : 0)), small, words: { uText: { value: screen }, uGrid: { value: new THREE.Vector2(2, rows) } } });
  group.add(onRoad);
  const rides = new Map<number, Ride>(), ways = new Map<number, Way>(), moving = new Map<string, Moving>();
  const wayTo = (path: number) => ways.get(path) ?? ways.set(path, wayOf(file.paths[path])).get(path)!, rideTo = (r: number) => rides.get(r) ?? rides.set(r, rideOf(routes[r], wayTo(routes[r].path))).get(r)!;
  let rolling = false, revision = 0, ids = new Map<string, string>();
  /** A bus that runs later than expected has a new key with the next forecast. Its id stays. */
  const keyOfId = (id: string) => [...ids].find(([, value]) => value === id)?.[0];
  // Only a preview runs ahead of the live clock. Keep it across timetable updates.
  let previewBus: (Trip & { key: string; shift: number; id?: string }) | undefined;
  const timeFor = (key: string) => clock + (previewBus?.key === key ? previewBus.shift : 0);
  let clock = shownAt(secondsIn(file.timeZone), service), looked = -Infinity, set = false, speed = 1;
  const road = roadHeight(ground, decks);
  const bodies: Body[] = [], blocks: BusBlock[] = [];
  /** Where a bus is on its way: the axles stay on the line, so the back cuts the corner a little, as it really does. */
  const seatOn = ({ way, shape: { axles: [a, b], long } }: Moving, s: number) => {
    const [px, py] = spotAt(way, s - a), [qx, qy] = spotAt(way, s - b), dx = px - qx, dz = -(py - qy), l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l, up = road(px, -py, fx, fz), down = road(qx, -qy, fx, fz), t = (long / 2 - a) / (b - a);
    return { x: px - fx * (long / 2 - a), y: up + (down - up) * t, z: -py - fz * (long / 2 - a), fx, fz, pitch: -Math.atan2(up - down, b - a) };
  };
  const steer = (m: Moving, s: number) => {
    const { x, y, z, fx, fz, pitch } = seatOn(m, s), [a] = m.shape.axles;
    m.x = x; m.y = y; m.z = z; m.turn = Math.atan2(fx, fz); m.pitch = pitch; m.roll = (s / m.shape.wheel) % (Math.PI * 2);
    // The front wheels point along the way where they are.
    const [ux, uy] = spotAt(m.way, s - a - 1.2), [vx, vy] = spotAt(m.way, s - a + 1.2), wx = vx - ux, wz = -(vy - uy), bend = Math.atan2(wx * fz - wz * fx, wx * fx + wz * fz);
    m.steer += (Math.max(-0.7, Math.min(0.7, bend * 1.15)) - m.steer) * 0.25;
  };
  /** The bus's doors open once it stands, and close before it leaves. It shows that it stops, and then that it goes on. */
  const attend = (m: Moving, now: number, v: number, before: number, dt: number) => {
    let door = 0, blink = 0;
    for (const [come, go] of m.stands) {
      if (now > come - 6 && now < come + 0.5) blink = -1;
      if (now > go - 2.5 && now < go + 3) blink = 1;
      // A bus that only touches the stop keeps its doors closed.
      if (go - come >= 6 && m.rate > 0.5) door = Math.max(door, Math.min((now - come - 0.7) / 1.7, (go - 0.9 - now) / 1.7));
    }
    m.door = Math.min(1, Math.max(0, door)); m.blink = blink;
    const slows = v < 0.15 || v < before - 0.2 || m.rate < 0.6;
    if (dt > 0) m.brake = Math.min(1, Math.max(0, m.brake + (slows ? 8 : -5) * dt));
  };
  const keyOf = (t: Trip) => `${t.route}:${t.start}`;
  /** Puts the bus of a trip on the street. */
  const setOut = (t: Trip) => {
    const key = keyOf(t), r = routes[t.route], line = lines[r.line], kind = KINDS.indexOf(line.kind), m: Moving = { key, ...t, cell: cellOf[t.route], late: 0, rate: 1, ride: rideTo(t.route), way: wayTo(r.path), shape: BODIES[KINDS[kind]], kind, paint: kind === 0 ? PAINTED.findIndex((p) => p.test(line.by ?? "")) + 1 : 0, x: 0, y: 0, z: 0, turn: 0, pitch: 0, show: 1, size: 1, blocks: [], steer: 0, brake: 0, door: 0, blink: 0, roll: 0, stands: r.calls.map(([, , come, go]) => [come, go]) };
    moving.set(key, m);
    return m;
  };
  const step = (dt: number, look: THREE.Vector3, distance: number, street: Street | null, eye = look) => {
    time.value += dt; clock += dt * speed;
    // A tab that slept for a while catches up at once. For people who prefer less motion the buses stand still, and move on once half a minute has passed. Whoever held the city still sees them catch up as soon as it goes on.
    if (!set && (!dt || Math.abs(clock - looked) > 5)) { const now = rolling ? Date.now() / 1000 : shownAt(secondsIn(file.timeZone), service); if (Math.abs(now - clock) > (dt ? 4 : 30)) { clock = now; moving.clear(); } looked = dt ? clock : -Infinity; }
    if (!rolling && clock > service[1]) clock = shownAt(clock, service);
    let live = tripsAt(file, clock);
    if (previewBus) {
      const current = previewBus;
      live = live.filter(t => keyOf(t) !== current.key && (!current.id || ids.get(keyOf(t)) !== current.id));
      live.push({ route: current.route, start: current.start });
    }
    const keys = new Set(live.map(keyOf)), all = cars();
    for (const t of live) if (!moving.has(keyOf(t))) setOut(t);
    for (const m of moving.values()) if (!keys.has(m.key) && !(!rolling && m.late > 0.5 && clock - m.start - m.late < routes[m.route].long && clock >= m.start)) moving.delete(m.key);
    // From above, buses are larger than life, like the cars, but never so large that they touch in the station.
    const far = street ? 1 : 1 + Math.min(1, Math.max(0, (distance - 90) / 700)) + 0.4 * Math.min(1, Math.max(0, (distance - 800) / 1700));
    for (const m of moving.values()) {
      const now = timeFor(m.key) - m.start - m.late, s = alongAt(m.ride, now), ahead = alongAt(m.ride, now + 0.5), v = (ahead - s) * 2, sin = Math.sin(m.turn), cos = Math.cos(m.turn);
      let goal = m.late > 0.4 ? 1.25 : 1;
      if (dt > 0 && v > 0.3 && m.x && m.late < 45) {
        const half = m.shape.long / 2, hx = m.x + sin * (half - 2.2), hz = m.z + cos * (half - 2.2);
        const who: Body[] = street && !street.inside ? [{ ...street.at, r: 0.4 }] : [];
        for (const c of all) if (Math.abs(c.x - hx) < 45 && Math.abs(c.z - hz) < 45) who.push({ x: c.x, y: c.y, z: c.z, r: 1 });
        for (const o of moving.values()) if (o !== m) who.push(...o.blocks);
        let free = clearAhead(who, hx, m.y, hz, sin, cos);
        // A red light stands to the right of the lane and faces the bus.
        for (const l of street?.signals ?? []) { const dx = l.x - hx, dz = l.z - hz, along = dx * sin + dz * cos, side = -(dx * cos - dz * sin); if (along > 1 && along < 45 && side > 0 && side < 8 && Math.sin(l.turn) * sin + Math.cos(l.turn) * cos < -0.75 && lightAt(street!.round, l.first) !== "green") free = Math.min(free, Math.max(0, along - 4)); }
        if (free < 45) goal = Math.min(goal, free < 0.6 ? 0 : Math.sqrt(2 * 1.4 * free) / Math.max(1, v));
      }
      m.rate += Math.max(-3 * dt, Math.min(1.2 * dt, goal - m.rate));
      if (goal === 0 && m.rate < 0.08) m.rate = 0;
      m.late = Math.max(0, m.late + (1 - m.rate) * dt * speed);
      const gone = timeFor(m.key) - m.start - m.late;
      steer(m, alongAt(m.ride, gone));
      attend(m, gone, v, (s - alongAt(m.ride, now - 0.5)) * 2, dt);
      const r = routes[m.route], inStation = stationAt.length ? Math.min(...stationAt.map(([x, z]) => Math.hypot(x - m.x, z - m.z))) : Infinity;
      m.show = Math.min(1, Math.max(0, gone / 1.2), Math.max(0, (r.long - gone) / 1.2));
      m.size = 1 + (far - 1) * Math.min(1, Math.max(0.1, (inStation - 45) / 60));
      m.blocks.length = 0;
      const n = m.shape.long > 9 ? 4 : 2, fx = Math.sin(m.turn), fz = Math.cos(m.turn);
      for (let i = 0; i < n; i++) { const o = (i / (n - 1) - 0.5) * (m.shape.long - m.shape.wide); m.blocks.push({ x: m.x + fx * o, y: m.y, z: m.z + fz * o, r: m.shape.wide / 2 }); }
    }
    bodies.length = 0; blocks.length = 0;
    fleet.begin(eye, look, sees.value, dt, eye === look);
    for (const m of moving.values()) {
      bodies.push(...m.blocks);
      blocks.push({ x: m.x, y: m.y, z: m.z, sin: Math.sin(m.turn), cos: Math.cos(m.turn), wide: m.shape.wide / 2, long: m.shape.long / 2, tall: m.shape.tall });
      fleet.put(m.kind, { x: m.x, y: m.y, z: m.z, turn: m.turn, pitch: m.pitch, size: m.size, tint: [m.cell, m.paint, 0], roll: m.roll, steer: m.steer, brake: m.brake, door: m.door, blink: m.blink, seed: (m.start % 97) / 97, show: m.show });
    }
    const fresh = fleet.end();
    const close = Boolean(street) || distance < 220, focus = street ? street.at : look;
    const small = street || distance < 1500;
    if (yard) { yard.roam(Boolean(street)); yard.mesh.visible = distance < 9000; }
    for (const c of standing) c.mesh.visible = Boolean(small);
    if (small) stand(focus.x, focus.z, close);
    uDense.value = dense(); show.value = street ? 0 : Math.min(1, Math.max(0, (distance - 110) / 60));
    uWide.value = street ? 0 : picked.size > 3 ? 1.7 : 2.4;
    // True when a shape was made just now, which shows in the next picture.
    return fresh;
  };

  // The way of a line, laid over the map.
  const uWide = { value: 2 };
  let drawn: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [], picked = new Set<number>(), laid = "", /** The lines that show while no card is open. */ usual: number[] = [];
  const wipe = () => { for (const m of drawn) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } drawn = []; };
  const showLines = (which = usual, only?: (route: number) => boolean) => {
    // Asking again for lines that are there already costs nothing.
    const same = only ? "" : which.join();
    if (same && same === laid) return;
    wipe(); laid = same; picked = new Set(which);
    if (!which.length) return;
    const xyz: number[] = [], side: number[] = [], along: number[] = [], color: number[] = [], index: number[] = [], done = new Set<string>();
    routes.forEach((r, i) => {
      if (!picked.has(r.line) || (only && !only(i)) || done.has(`${r.line} ${r.path}`)) return;
      done.add(`${r.line} ${r.path}`);
      const way = wayTo(r.path), rgb = new THREE.Color().setStyle(colorOf(r.line), THREE.LinearSRGBColorSpace).toArray(), n = Math.max(2, Math.ceil(way.long / 12)), first = xyz.length / 3;
      for (let k = 0; k <= n; k++) {
        const s = (way.long * k) / n, [x, y] = spotAt(way, s), [ax, ay] = spotAt(way, Math.max(0, s - 3)), [bx, by] = spotAt(way, Math.min(way.long, s + 3)), l = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / l, dz = -(by - ay) / l, up = road(x, -y, dx, dz) + 1.2;
        for (const e of [-1, 1]) { xyz.push(x, up, -y); side.push(-dz * e, dx * e); along.push(s); color.push(...rgb); }
        if (k) { const o = first + k * 2; index.push(o - 2, o - 1, o, o - 1, o + 1, o); }
      }
    });
    const geometry = new THREE.BufferGeometry();
    for (const [name, list, n] of [["position", xyz, 3], ["aSide", side, 2], ["aAlong", along, 1], ["aColor", color, 3]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    geometry.setIndex(index);
    const look = (depthTest: boolean, see: number) => new THREE.ShaderMaterial({ vertexShader: lineVertex, fragmentShader: lineFragment, uniforms: { uScale: scale, uDense, uTime: time, uWide, uSee: { value: see } }, transparent: true, depthWrite: false, depthTest, side: THREE.DoubleSide });
    // Behind houses and trees the line still shows, but faintly.
    drawn = [look(false, 0.35), look(true, 0.95)].map((m, i) => { const mesh = new THREE.Mesh(geometry, m); mesh.frustumCulled = false; mesh.renderOrder = 24 + i; group.add(mesh); return mesh; });
  };

  const farFrom = (stop: number, { x, z }: { x: number; z: number }) => { const [sx, sz] = at(stops[stop].at); return Math.hypot(sx - x, sz - z); };
  const stopsNear = (x: number, z: number, reach: number) => new Set(stops.flatMap((_, i) => (farFrom(i, { x, z }) <= reach ? [i] : [])));
  const spot = new THREE.Vector3();
  return {
    file, step, showLines, solid,
    /** Chooses the lines that show while no card is open. */
    always(which: number[]) { usual = which; dots.visible = !stopsWithLines || which.length > 0; showLines(); },
    /** How far the pavement of a platform is above the ground at a spot. */
    lift,
    /** Every bus that is out now, as bodies that cars brake for, and as blocks that people bump into. */
    bodies, blocks,
    /** The moment of the timetable that is shown, in seconds after midnight. With a number, the clock is set to it, for pictures and tests. */
    get revision() { return revision; },
    schedule(starts: number[][], nextIds = new Map<string, string>()) {
      revision++;
      ids = nextIds;
      cellAt.clear();
      cx = Infinity;
      if (!rolling) { clock = Date.now() / 1000; moving.clear(); }
      rolling = true;
      routes.forEach((route, i) => { route.starts = starts[i] ?? []; });
      if (!set) looked = -Infinity;
    },
    clock(to?: number, pace = 1) { if (to !== undefined) { clock = to; set = true; speed = pace; moving.clear(); } return clock; },
    /** The bus or stop at a spot on the screen, in pixels from the top left. `clear` says how far people see there before a building stands in the way. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number, street: boolean, clear: () => number): What | null {
      let best: What | null = null, near = 1, wall: number | null = null;
      const per = height / (2 * Math.tan((camera.fov * Math.PI) / 360)), tryAt = (x: number, y: number, z: number, meters: number, least: number, found: What) => {
        const far = camera.position.distanceTo(spot.set(x, y, z)), wide = (meters * per) / far;
        spot.project(camera);
        if (spot.z > 1 || ("bus" in found && wide < SEEN)) return;
        const off = Math.hypot((spot.x * 0.5 + 0.5) * width - px, (0.5 - spot.y * 0.5) * height - py) / (Math.max(least, wide) + slack);
        if (off < near && !("bus" in found && far > (wall ??= clear()) + 3)) { near = off; best = found; }
      };
      for (const m of moving.values()) if (!street || Math.hypot(m.x - camera.position.x, m.z - camera.position.z) < 160) tryAt(m.x, m.y + 1.6 * m.size, m.z, m.shape.long * 0.4 * m.size, 6, { bus: m.key });
      // Without its mark, a stop still has its pole, which people see and tap from close by.
      if (street || !dots.visible) { for (const p of poles) if (camera.position.distanceTo(spot.set(p.x, ground(p.x, p.z), p.z)) < (street ? 60 : 160)) tryAt(p.x, ground(p.x, p.z) + 2.2, p.z, 0.6, 8, { stop: p.stop }); }
      else for (const m of marks) if (camera.position.distanceTo(spot.set(m.at[0], ground(...m.at), m.at[1])) < 3400 + 2200 * m.big) tryAt(m.at[0], ground(...m.at) + 5, m.at[1], 1, m.big ? 15 : 10, { stop: m.stop });
      return best;
    },
    /** Where a stop's or a bus's card belongs. A bus that has gone gives null. */
    anchor(what: What, street: boolean): THREE.Vector3 | null {
      if ("bus" in what) { const m = moving.get(what.bus); return m ? new THREE.Vector3(m.x, m.y + 3.6 * m.size, m.z) : null; }
      const [x, z] = street ? at(stops[what.stop].at) : marks.find((k) => k.stop === groups[what.stop][0])!.at;
      return new THREE.Vector3(x, ground(x, z) + (street ? 3.4 : 8), z);
    },
    /** What stays the same about a bus while its forecasts change, and the key that it has by the newest one. */
    idOf: (key: string) => ids.get(key),
    keyOfId,
    /** Which trip a bus is on, and how late it runs. */
    trip(key: string) { const m = moving.get(key); return m ? { route: m.route, start: m.start, late: m.late } : null; },
    /** The next bus of each line from the stops around a spot: its trip, its line, where it goes, and the minute that the timetable prints. */
    leaving(x: number, z: number, reach: number) { return leavingAt(file, stopsNear(x, z, reach), rolling ? Date.now() / 1000 : secondsIn(file.timeZone)).map(({ trip, line, to, at }) => ({ trip, line: lines[line].ref, color: colorOf(line), to, at: rolling ? secondsIn(file.timeZone, new Date(at * 1000)) : at })); },
    /** Lets someone get into the bus of a trip at its stop closest to a spot. For that, all buses go to that moment of the timetable, and `leave` brings them back to the real one. A bus that is on its way right now takes them where it is, when there is no spot. */
    board(trip: string, from?: { x: number; z: number }, departure?: number): Boarded | null {
      const [route, start] = trip.split(":").map(Number), r = routes[route];
      if (!r?.starts.includes(start)) return null;
      const id = ids.get(trip);
      const preview = departure !== undefined && (clock < start || clock >= start + r.long - 1.5);
      let version = revision, current = route, when = start;
      if (departure !== undefined) {
        if (preview) previewBus = { route, start, key: trip, id, shift: start + Math.max(1, departure - EARLY) - clock };
      } else if (from) {
        const [stop] = r.calls.filter(([, , , , due]) => due !== NO_PICKUP).sort((a, b) => farFrom(a[0], from) - farFrom(b[0], from));
        if (!stop) return null;
        clock = start + Math.max(1, stop[3] - EARLY); set = true; speed = 1; moving.clear();
      }
      return {
        preview: departure === undefined ? undefined : preview,
        seat(ahead = 0) {
          if (id && !preview && version !== revision) {
            const key = keyOfId(id);
            if (!key) return null;
            trip = key;
            [current, when] = trip.split(":").map(Number);
            version = revision;
          }
          const m = moving.get(trip) ?? setOut({ route: current, start: when });
          const now = timeFor(trip) + ahead * m.rate - when - m.late;
          if (now < 0 || now > routes[current].long - 1.5) return null;
          const { x, y, z, fx, fz, pitch } = seatOn(m, alongAt(m.ride, now));
          return { x, y, z, heading: Math.atan2(fx, -fz), slope: -pitch, front: m.shape.long / 2, eyes: 2 };
        },
        leave() {
          if (previewBus?.key === trip) { previewBus = undefined; moving.delete(trip); }
          if (from) { set = false; looked = -Infinity; }
        },
      };
    },
    /** Every line with its color on the map and where its buses go. */
    lines: () => lines.map(({ ref }, i) => ({ ref, color: colorOf(i), to: [...new Set(routes.filter((r) => r.line === i).map((r) => r.to))] })),
    /** All platforms of the station that a stop belongs to, or the stop alone. */
    together: (stop: number) => groups[stop],
    buses: () => [...moving.values()].map((m) => ({ key: m.key, x: m.x, y: m.y, z: m.z, turn: m.turn, line: lines[routes[m.route].line].ref, to: routes[m.route].to, late: m.late })),
    drawn: fleet.drawn,
    dispose() { wipe(); fleet.dispose(); group.removeFromParent(); for (const t of trash) t.dispose(); },
  };
}
export type Buses = ReturnType<typeof busesOf>;
