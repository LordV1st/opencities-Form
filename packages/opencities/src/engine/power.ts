import * as THREE from "three";
import { dotsOf } from "./dots.ts";
import type { Ground } from "./hills.ts";
import { barsOf, hooksOf, pairsOf, type PowerFile, type PowerLine, type Pylon, pullOf, pulls, type PylonType } from "./power-shapes.ts";
import { barFragment, barShadowFragment, barShadowVertex, barVertex, routeFragment, routeVertex, wireFragment, wireVertex } from "./power-shaders.ts";

export type { PowerFile, PowerLine, Pylon } from "./power-shapes.ts";
/** A pylon that someone asks about. `pulls` says whether its wires end at it, and `next` holds the pylons that its wires lead to, with the way there in meters. */
export type PylonFacts = Omit<Pylon, "lines" | "on"> & { lines: PowerLine[]; pulls: boolean; next: { id: string; far: number }[] };
export type Power = ReturnType<typeof powerOf>;
type Host = {
  file: PowerFile; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; scale: THREE.IUniform<number>; dense: () => number;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  still: boolean; wake: () => void;
};

/** One color for each kind of line: 380 kilovolts, 110 kilovolts, and the railway's own. */
export const PAINTS: [number, number, number][] = [[0.80, 0.09, 0.33], [0.07, 0.42, 0.90], [0.93, 0.50, 0.02]];
/** The same colors for a legend. */
const HEX = PAINTS.map((c) => `#${c.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`);
const kindOf = (line: PowerLine) => (line.rail ? 2 : line.kv[0] > 200 ? 0 : 1);
/** Within this many meters a pylon has every bar, a wire its insulators, and a pylon its shadow. */
const FINE = 750, CLOSE = 520, SHADE = 1600;
/** How far the camera moves before the pylons around it are sorted again, in meters. */
const MOVE = 30;
/** Half the thickness of the wires, in meters, and half the way between the four that carry 380 kilovolts together. */
const WIRE = 0.012, TOP = 0.009, APART = 0.2;
/** How many pieces a wire is drawn in. */
const PIECES = 24;
/** And in how many a tap looks for one. */
const PARTS = 8;

/** A spot on a wire, from 0 at its beginning to 1 at its end. */
const hanging = (from: number[], to: number[], sag: number, t: number) => [0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * t - (k === 1 ? 4 * sag * t * (1 - t) : 0)) as [number, number, number];

type Standing = { pylon: Pylon; type: PylonType; kind: number; x: number; z: number; foot: number; matrix: THREE.Matrix4; hooks: [number, number, number][]; lean: [number, number] };
/** A wire or a part of one: from where to where, how far it hangs through, the part of its way that is drawn, half its thickness, its kind, and 1 for an insulator. */
type Cord = [from: number[], to: number[], sag: number, start: number, end: number, half: number, kind: number, string: number];

/** The power lines of a place: each pylon with the shape that a laser scan saw, and the wires between them. */
export function powerOf({ file, ground, scene, uniforms, scale, dense, spot, still, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; }, v = new THREE.Vector3();
  scene.add(group);
  const uDense = { value: 1 }, uAsked = { value: 0 }, paint = { ...uniforms, uScale: scale, uDense, uAsked, uReach: { value: SHADE }, uPaints: { value: PAINTS.map((c) => new THREE.Vector3(...c)) } };

  const all: Standing[] = file.pylons.map((pylon) => {
    const [x, z] = spot(pylon.at), type = file.types[pylon.type], t = (pylon.turn * Math.PI) / 180;
    const matrix = new THREE.Matrix4().makeBasis(new THREE.Vector3(Math.cos(t), 0, Math.sin(t)), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.sin(t), 0, Math.cos(t))).setPosition(x, pylon.arm, z);
    return { pylon, type, kind: Math.min(...pylon.lines.map((l) => kindOf(file.lines[l]))), x, z, foot: ground(x, z), matrix, hooks: hooksOf(type, [x, pylon.arm, z], pylon.turn), lean: [0, 0] };
  });
  /** The ones that stand by themselves, which are the ones that people count and choose. */
  const every = all.filter((s) => s.pylon.on === undefined), hostOf = (i: number) => all[all[i].pylon.on ?? i];

  /** All bars of a kind of pylon as one shape, two triangles for each. */
  const shapeOf = (type: PylonType, fine: boolean) => {
    const bars = barsOf(type, fine), g = keep(new THREE.BufferGeometry()), corners = [[-1, 0], [1, 0], [-1, 1], [1, 1]];
    g.setAttribute("position", new THREE.Float32BufferAttribute(bars.flatMap(({ a }) => corners.flatMap(() => a)), 3));
    g.setAttribute("aTo", new THREE.Float32BufferAttribute(bars.flatMap(({ b }) => corners.flatMap(() => b)), 3));
    g.setAttribute("aBar", new THREE.Float32BufferAttribute(bars.flatMap(({ half, kind }) => corners.flatMap(([edge, end]) => [edge, end, half, kind])), 4));
    g.setIndex(bars.flatMap((_, i) => [0, 1, 2, 2, 1, 3].map((k) => i * 4 + k)));
    return g;
  };
  const steel = keep(new THREE.ShaderMaterial({ vertexShader: barVertex, fragmentShader: barFragment, uniforms: paint, transparent: true, side: THREE.DoubleSide }));
  // The stencil is the one of the other shadows, so ground that lies in two of them isn't darker.
  const shade = keep(new THREE.ShaderMaterial({ vertexShader: barShadowVertex, fragmentShader: barShadowFragment, uniforms: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
  /** Some pylons of one kind, which change with what is around the camera. */
  const crowd = (shape: THREE.BufferGeometry, material: THREE.ShaderMaterial, most: number, order: number) => {
    const look = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3), lean = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2), g = keep(new THREE.BufferGeometry());
    // The shape itself is shared, and only what tells the pylons apart is each crowd's own.
    for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
    g.setIndex(shape.index); g.setAttribute("aLook", look); g.setAttribute("aLean", lean);
    const mesh = new THREE.InstancedMesh(g, material, most);
    for (const a of [mesh.instanceMatrix, look, lean]) a.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false; mesh.renderOrder = order; mesh.count = 0; trash.push(mesh); group.add(mesh);
    return (list: Standing[]) => {
      list.forEach((s, i) => { mesh.setMatrixAt(i, s.matrix); look.setXYZ(i, s.kind, chosen === s ? 1 : 0, s.foot); lean.setXY(i, ...s.lean); });
      mesh.count = list.length; mesh.visible = list.length > 0;
      for (const a of [mesh.instanceMatrix, look, lean]) a.needsUpdate = true;
    };
  };
  let chosen: Standing | null = null;
  const kinds = Object.entries(file.types).map(([name, type]) => {
    const list = all.filter((s) => s.pylon.type === name), far = shapeOf(type, false);
    return { list, fine: crowd(shapeOf(type, true), steel, list.length, 11), far: crowd(far, steel, list.length, 11), shade: crowd(far, shade, list.length, 6.1) };
  }).filter((k) => k.list.length);

  // The wires. What only shows up close is written anew for the spans around the camera.
  const strip = Array.from({ length: PIECES + 1 }, (_, i) => [i / PIECES, -1, 0, i / PIECES, 1, 0]).flat(), pieces = Array.from({ length: PIECES }, (_, i) => [0, 1, 2, 2, 1, 3].map((k) => i * 2 + k)).flat();
  const cords = (material: THREE.ShaderMaterial, most: number, order: number) => {
    const g = keep(new THREE.InstancedBufferGeometry()), parts = ([["aFrom", 3], ["aTo", 3], ["aForm", 4], ["aKind", 2]] as const).map(([name, n]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * n), n); g.setAttribute(name, a); return a; });
    g.setAttribute("position", new THREE.Float32BufferAttribute(strip, 3)); g.setIndex(pieces);
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = false; mesh.renderOrder = order; group.add(mesh);
    return { mesh, lay(list: Cord[]) {
      list.slice(0, most).forEach(([from, to, sag, start, end, half, kind, string], i) => { parts[0].set(from, i * 3); parts[1].set(to, i * 3); parts[2].set([sag, start, end, half], i * 4); parts[3].set([kind, string], i * 2); });
      g.instanceCount = Math.min(most, list.length); mesh.visible = list.length > 0;
      for (const a of parts) a.needsUpdate = true;
    } };
  };
  const spans = file.spans.map(([i, j, l, sag, topSag, together]) => {
    const [a, b] = [all[i], all[j]], line = file.lines[l], own = kindOf(line), [dx, dz] = [b.x - a.x, b.z - a.z], long = Math.hypot(dx, dz);
    const wires = pairsOf(a.type, b.type, together).map(([p, q]) => ({ kv: a.type.wires[p][2], from: a.hooks[p], to: b.hooks[q], held: [a.type.wires[p][3], b.type.wires[q][3]], at: [p, q], sag: a.type.wires[p][3] === "fixed" && p === 0 ? topSag : sag }));
    const middle = (s: Standing) => [s.x, s.pylon.arm + Math.max(0, ...s.type.arms.map(([h]) => h)) / 2, s.z];
    return { a, b, i, j, line, own, long, wires, side: [-dz / long, dx / long], kindOf: (kv: number) => (own === 2 || !kv ? own : kv > 200 ? 0 : 1), middle: [middle(a), middle(b)], sag };
  });
  const cordOf = (from: number[], to: number[], sag: number, half: number, kind: number, part: [number, number] = [0, 1], string = 0): Cord => [from, to, sag, ...part, half, kind, string];
  const moved = (p: number[], [sx, sz]: number[], across: number, up: number) => [p[0] + sx * across, p[1] + up, p[2] + sz * across];
  const wirePaint = keep(new THREE.ShaderMaterial({ vertexShader: wireVertex, fragmentShader: wireFragment, uniforms: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  const long = spans.flatMap((s) => s.wires.map((w) => (w.kv > 200 ? cordOf(moved(w.from, s.side, -APART, -APART), moved(w.to, s.side, -APART, -APART), w.sag, WIRE, 0) : cordOf(w.from, w.to, w.sag, w.kv ? WIRE : TOP, s.kindOf(w.kv)))));
  const thick = cords(wirePaint, long.length, 11.5);
  thick.lay(long);
  /** What a span has besides: the other three wires of 380 kilovolts, and the insulators and loops at pylons that pull. */
  const detail = (s: (typeof spans)[number]) => s.wires.flatMap((w): Cord[] => {
    const kind = s.kindOf(w.kv), out: Cord[] = [];
    if (w.kv > 200) for (const [x, y] of [[1, -1], [1, 1], [-1, 1]]) out.push(cordOf(moved(w.from, s.side, x * APART, y * APART), moved(w.to, s.side, x * APART, y * APART), w.sag, WIRE, kind));
    if (!w.kv) return out;
    const reach = Math.min(0.3, pullOf(w.kv) / s.long);
    for (const [end, part] of [[0, [0, reach]], [1, [1 - reach, 1]]] as [0 | 1, [number, number]][]) if (w.held[end] === "pull") for (const x of w.kv > 200 ? [-APART, APART] : [0]) out.push(cordOf(moved(w.from, s.side, x, 0), moved(w.to, s.side, x, 0), w.sag, w.kv > 200 ? 0.1 : 0.085, kind, part, 1));
    return out;
  });
  /** Where a wire is pulled from both sides, the current goes around the pylon in a loop below the arm. */
  const loops = all.flatMap((s, i) => s.type.wires.flatMap(([, , kv, hold], k): { i: number; cord: Cord }[] => {
    if (hold !== "pull") return [];
    const ends = spans.flatMap((q) => q.wires.flatMap((w) => [0, 1].flatMap((end) => ([q.i, q.j][end] === i && w.at[end] === k ? [{ q, spot: hanging(w.from, w.to, w.sag, end ? 1 - pullOf(kv) / q.long : pullOf(kv) / q.long) }] : []))));
    return ends.length === 2 ? [{ i, cord: cordOf(ends[0].spot, ends[1].spot, kv > 200 ? 3.4 : 1.9, WIRE, ends[0].q.kindOf(kv)) }] : [];
  }));
  const extras = spans.map(detail), most = Math.max(1, extras.reduce((sum, l) => sum + l.length, 0) + loops.length), fineCords = cords(wirePaint, most, 11.5);
  fineCords.lay([]);

  // The routes and a dot over each pylon, while people look at them.
  const route = cords(keep(new THREE.ShaderMaterial({ vertexShader: routeVertex, fragmentShader: routeFragment, uniforms: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide })), spans.length, 21);
  route.lay(spans.map((s) => cordOf(s.middle[0], s.middle[1], s.sag, 1, s.own)));
  route.mesh.visible = false;
  const dots = keep(dotsOf({ dots: every.map((s) => ({ at: new THREE.Vector3(s.x, s.foot + (s.pylon.tall ?? 0) + 5, s.z), wide: s.kind ? 9 : 11, planned: false, paint: PAINTS[s.kind] })), from: [450, 900], dense: uDense, asked: uAsked, show: { value: 1 } }));
  group.add(dots.points);

  const eye = new THREE.Vector3(Infinity, 0, 0), sun = new THREE.Vector3(), farFrom = (s: Standing, p: THREE.Vector3) => Math.hypot(s.x - p.x, s.pylon.arm - p.y, s.z - p.z);
  /** Sorts the pylons and wires by how far they are from the camera. */
  const sort = () => {
    for (const { list, fine, far, shade } of kinds) { const near = list.map((s) => farFrom(s, eye)); fine(list.filter((_, i) => near[i] < FINE)); far(list.filter((_, i) => near[i] >= FINE)); shade(list.filter((_, i) => near[i] < SHADE)); }
    const close = (i: number) => farFrom(all[i], eye) < CLOSE;
    fineCords.lay([...spans.flatMap((s, k) => (close(s.i) || close(s.j) ? extras[k] : [])), ...loops.flatMap(({ i, cord }) => (close(i) ? [cord] : []))]);
  };
  const facts = ({ pylon: { on: _, lines, ...pylon }, type }: Standing): PylonFacts => ({
    ...pylon, lines: [...new Set(all.filter((s) => s.pylon.id === pylon.id || (s.pylon.on !== undefined && all[s.pylon.on].pylon.id === pylon.id)).flatMap((s) => s.pylon.lines).concat(lines))].map((l) => file.lines[l]), pulls: pulls(type),
    next: spans.flatMap((s) => { const [a, b] = [hostOf(s.i), hostOf(s.j)]; return a.pylon.id === pylon.id ? [{ id: b.pylon.id, far: s.long }] : b.pylon.id === pylon.id ? [{ id: a.pylon.id, far: s.long }] : []; }),
  });
  const told = every.map(facts);
  let asked = false;
  return {
    get chosen() { return chosen?.pylon.id ?? null; },
    choose(id: string | null) { chosen = every.find((s) => s.pylon.id === id) ?? null; dots.choose(chosen ? every.indexOf(chosen) : -1); sort(); wake(); return chosen && told[every.indexOf(chosen)]; },
    /** Colors the lines by their kind and puts a dot over each pylon, while people look at them. The chosen one is let go with them. */
    show(next: boolean) { asked = next; if (!asked && chosen) this.choose(null); if (still) uAsked.value = Number(asked); wake(); },
    get on() { return asked; },
    all: () => told,
    /** The lines, how long each is on the map in meters, and the color it has while people look at them. */
    lines: () => file.lines.map((line) => ({ ...line, color: HEX[kindOf(line)], long: spans.reduce((sum, s) => sum + (s.line === line ? s.long : 0), 0) })),
    step(dt: number, camera: THREE.Vector3) {
      uDense.value = dense();
      uAsked.value += Math.sign(Number(asked) - uAsked.value) * Math.min(dt * 3, Math.abs(Number(asked) - uAsked.value));
      dots.points.visible = route.mesh.visible = uAsked.value > 0.01;
      const turned = sun.distanceToSquared(uniforms.uSun.value) > 1e-6;
      if (turned) {
        sun.copy(uniforms.uSun.value);
        const flat = Math.max(0.08, sun.y), level = Math.hypot(sun.x, sun.z) || 1, dx = -sun.x / level, dz = -sun.z / level;
        // How the ground rises along the shadow and across it.
        for (const s of all) { const far = ((s.pylon.tall ?? 30) * level) / flat, up = (ground(s.x + dx * far, s.z + dz * far) - s.foot) / far; s.lean = [dx * up, dz * up]; }
      }
      if (!turned && eye.distanceToSquared(camera) < MOVE * MOVE) return;
      eye.copy(camera); sort();
    },
    /** The pylon at a spot on the screen, in pixels from the top left, and how far away it is. While people look at the lines, a tap on one gives the pylon that is nearer to it. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): { id: string; far: number; /** What its dot stands for, when that is what is there. */ dot?: THREE.Vector3 } | null {
      const dot = dots.under(camera, [px, py, width, height]);
      if (dot) { const s = every[dot.i]; return { id: s.pylon.id, far: dot.far, dot: new THREE.Vector3(s.x, s.pylon.arm, s.z) }; }
      const onScreen = (x: number, y: number, z: number) => { v.set(x, y, z).project(camera); return v.z > 1 ? null : ([(v.x * 0.5 + 0.5) * width, (0.5 - v.y * 0.5) * height] as const); }, per = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
      /** How far the spot is from a line on the screen, in pixels, and how far along it. */
      const offLine = (a: readonly [number, number], b: readonly [number, number]) => { const [dx, dy] = [b[0] - a[0], b[1] - a[1]], t = Math.min(1, Math.max(0, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(a[0] + dx * t - px, a[1] + dy * t - py), t] as const; };
      let best: { id: string; far: number } | null = null, near = 1;
      for (const s of every) {
        const far = camera.position.distanceTo(v.set(s.x, s.pylon.arm, s.z)), top = onScreen(s.x, s.foot + (s.pylon.tall ?? 0), s.z), foot = onScreen(s.x, s.foot, s.z);
        // From far away it is only a few pixels tall, and people mean what is behind it.
        if (!top || !foot || Math.hypot(top[0] - foot[0], top[1] - foot[1]) < 14) continue;
        const off = offLine(top, foot)[0] / ((1.6 * per) / far + slack);
        if (off < near) { near = off; best = { id: s.pylon.id, far }; }
      }
      if (best || uAsked.value < 0.5) return best;
      for (const s of spans) {
        const route = Array.from({ length: PARTS + 1 }, (_, i) => onScreen(...hanging(s.middle[0], s.middle[1], s.sag, i / PARTS)));
        for (let i = 0; i < PARTS; i++) {
          const [a, b] = [route[i], route[i + 1]];
          if (!a || !b) continue;
          const [off, t] = offLine(a, b), one = off / (3 + slack);
          if (one >= near) continue;
          const host = hostOf((i + t) / PARTS < 0.5 ? s.i : s.j);
          near = one; best = { id: host.pylon.id, far: camera.position.distanceTo(v.set(host.x, host.pylon.arm, host.z)) };
        }
      }
      return best;
    },
    /** For pictures and tests: where each pylon stands. */
    status: () => every.map((s) => ({ id: s.pylon.id, x: s.x, y: s.foot, z: s.z })),
    dispose() { group.removeFromParent(); for (const t of trash) t.dispose(); },
  };
}
