import * as THREE from "three";
import { dotsOf } from "./dots.ts";
import type { Ground } from "./hills.ts";
import { barsOf, bundled, halfAt, hanging, hooksOf, kindOf, type LineKind, type PowerFile, type PowerLine, type Pylon, pullOf, pulls, type PylonType, thickOf, wiresOf } from "./power-shapes.ts";
import { barFragment, barShadowFragment, barShadowVertex, barVertex, routeFragment, routeVertex, wireFragment, wireVertex } from "./power-shaders.ts";

export type { PowerFile, Pylon } from "./power-shapes.ts";
/** A line with its kind, the color it has while people look at the lines, and how long it is on the map in meters. */
export type Line = PowerLine & { kind: LineKind; color: string; long: number };
/** A pylon that someone asks about. `pulls` says whether its wires end at it, and `next` holds the pylons that its wires lead to, with the way there in meters. `head` is the part with its arms: how high over the ground its middle is, how tall it is and how far it reaches to each side. */
export type PylonFacts = Omit<Pylon, "lines" | "on"> & { lines: Line[]; pulls: boolean; next: { id: string; far: number }[]; head: { high: number; tall: number; wide: number } };
export type Power = ReturnType<typeof powerOf>;
type Host = {
  file: PowerFile; /** How high above the sea the map's zero is. */ low: number; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; scale: THREE.IUniform<number>; dense: () => number;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  still: boolean; wake: () => void;
};

/** One color for each kind of line. The shaders know a kind by its place here. */
const PAINTS: [LineKind, string][] = [["long", "#cc1754"], ["region", "#126be6"], ["rail", "#ed8005"]];
const paintOf = (kind: LineKind) => PAINTS.findIndex(([k]) => k === kind);
/** Within this many meters a pylon has every bar, a wire its insulators, and a pylon its shadow. */
const FINE = 750, CLOSE = 520, SHADE = 1600;
/** How far the camera moves before the pylons around it are sorted again, in meters. */
const MOVE = 30;
/** Half the thickness of the wires, in meters, and half the way between the four that carry 380 kilovolts together. */
const WIRE = 0.012, TOP = 0.009, APART = 0.2;
/** How far the legs go into the ground, which isn't level around them, in meters. */
const DEEP = 0.5;
/** How many times its own height someone is away from the chosen pylon when it and the wires around it begin to show their own colors, and when they show nothing else. */
const MARKED = [1.8, 3] as const;
/** How many pieces a wire is drawn in. */
const PIECES = 16;
/** And in how many a tap looks for one. */
const PARTS = 8;

/** `host` is the pylon that arms are fixed to, and for all others the pylon itself. That is the one that people count and choose. */
type Standing = { pylon: Pylon; type: PylonType; paint: number; x: number; /** Its lowest arm. */ y: number; z: number; foot: number; matrix: THREE.Matrix4; hooks: [number, number, number][]; /** How the ground rises east and south of it, along its shadow. */ lean: [number, number]; host: Standing };
/** A wire or a part of one: from where to where, how far it hangs through, the part of its way that is drawn, half its thickness, its color, and 1 for an insulator. */
type Cord = [from: number[], to: number[], sag: number, start: number, end: number, half: number, paint: number, string: number];

/** The power lines of a place: each pylon with the shape that a laser scan saw, and the wires between them. */
export function powerOf({ file, low, ground, scene, uniforms, scale, dense, spot, still, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; }, v = new THREE.Vector3();
  scene.add(group);
  const uDense = { value: 1 }, uAsked = { value: 0 }, uMarked = { value: 1 }, paint = { ...uniforms, uScale: scale, uDense, uAsked, uMarked, uReach: { value: SHADE }, uPaints: { value: PAINTS.map(([, c]) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)) } };

  const all: Standing[] = file.pylons.map((pylon) => {
    const [x, z] = spot(pylon.at), y = pylon.arm - low, type = file.types[pylon.type], t = (pylon.turn * Math.PI) / 180;
    const matrix = new THREE.Matrix4().makeBasis(new THREE.Vector3(Math.cos(t), 0, Math.sin(t)), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.sin(t), 0, Math.cos(t))).setPosition(x, y, z);
    return { pylon, type, paint: Math.min(...pylon.lines.map((l) => paintOf(kindOf(file.lines[l])))), x, y, z, foot: ground(x, z), matrix, hooks: hooksOf(type, [x, y, z], pylon.turn), lean: [0, 0] } as unknown as Standing;
  });
  for (const s of all) s.host = s.pylon.on === undefined ? s : all[s.pylon.on];
  const every = all.filter((s) => s.host === s);

  /** All bars of a kind of pylon as one shape, two triangles for each. */
  const shapeOf = (type: PylonType, fine: boolean, down: number) => {
    const bars = barsOf(type, fine, down), g = keep(new THREE.BufferGeometry()), corners = [[-1, 0], [1, 0], [-1, 1], [1, 1]];
    g.setAttribute("position", new THREE.Float32BufferAttribute(bars.flatMap(({ a }) => corners.flatMap(() => a)), 3));
    g.setAttribute("aTo", new THREE.Float32BufferAttribute(bars.flatMap(({ b }) => corners.flatMap(() => b)), 3));
    g.setAttribute("aBar", new THREE.Float32BufferAttribute(bars.flatMap(({ half, kind }) => corners.flatMap(([edge, end]) => [edge, end, half, kind])), 4));
    g.setIndex(bars.flatMap((_, i) => [0, 1, 2, 2, 1, 3].map((k) => i * 4 + k)));
    return g;
  };
  const steel = keep(new THREE.ShaderMaterial({ vertexShader: barVertex, fragmentShader: barFragment, uniforms: paint, transparent: true, side: THREE.DoubleSide }));
  // The stencil is the one of the other shadows, so ground that lies in two of them isn't darker.
  const shade = keep(new THREE.ShaderMaterial({ vertexShader: barShadowVertex, fragmentShader: barShadowFragment, uniforms: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
  /** Tells the graphics card about the first numbers of a list, and not about what is behind them. */
  const send = (list: THREE.BufferAttribute[], many: number) => { if (many) for (const a of list) { a.clearUpdateRanges(); a.addUpdateRange(0, many * a.itemSize); a.needsUpdate = true; } };
  /** Some pylons of one kind, which change with what is around the camera. `told` is what its shader wants to know about each, under `name`. */
  const crowd = (shape: THREE.BufferGeometry, material: THREE.ShaderMaterial, most: number, order: number, name: string, size: number, told: (s: Standing) => number[]) => {
    const own = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size), g = keep(new THREE.BufferGeometry());
    // The shape itself is shared, and only what tells the pylons apart is each crowd's own.
    for (const [n, a] of Object.entries(shape.attributes)) g.setAttribute(n, a);
    g.setIndex(shape.index); g.setAttribute(name, own);
    const mesh = new THREE.InstancedMesh(g, material, most), parts = [mesh.instanceMatrix, own];
    for (const a of parts) a.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false; mesh.renderOrder = order; trash.push(mesh); group.add(mesh);
    let last: Standing[] | null = null;
    return (list: Standing[], anew: boolean) => {
      if (!anew && last?.length === list.length && list.every((s, i) => s === last![i])) return;
      last = list;
      list.forEach((s, i) => { mesh.setMatrixAt(i, s.matrix); own.set(told(s), i * size); });
      mesh.count = list.length; mesh.visible = list.length > 0;
      send(parts, list.length);
    };
  };
  let chosen: Standing | null = null;
  const kinds = Object.entries(file.types).map(([name, type]) => {
    const list = all.filter((s) => s.pylon.type === name), down = Math.min(...list.map((s) => s.foot - s.y)) - DEEP, far = shapeOf(type, false, down), standing = (shape: THREE.BufferGeometry) => crowd(shape, steel, list.length, 11, "aLook", 2, (s) => [s.paint, Number(s.host === chosen)]);
    return { list, fine: standing(shapeOf(type, true, down)), far: standing(far), shade: crowd(far, shade, list.length, 6.1, "aFoot", 3, (s) => [s.foot, ...s.lean]) };
  });

  // The wires. What only shows up close is written anew for the spans around the camera.
  const strip = Array.from({ length: PIECES + 1 }, (_, i) => [i / PIECES, -1, 0, i / PIECES, 1, 0]).flat(), pieces = Array.from({ length: PIECES }, (_, i) => [0, 1, 2, 2, 1, 3].map((k) => i * 2 + k)).flat();
  const cords = (material: THREE.ShaderMaterial, most: number, order: number) => {
    const g = keep(new THREE.InstancedBufferGeometry()), parts = ([["aFrom", 3], ["aTo", 3], ["aForm", 4], ["aKind", 2]] as const).map(([name, n]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * n), n); g.setAttribute(name, a); return a; });
    g.setAttribute("position", new THREE.Float32BufferAttribute(strip, 3)); g.setIndex(pieces);
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = false; mesh.renderOrder = order; group.add(mesh);
    return { mesh, lay(list: Cord[]) {
      list.forEach(([from, to, sag, start, end, half, paint, string], i) => { parts[0].set(from, i * 3); parts[1].set(to, i * 3); parts[2].set([sag, start, end, half], i * 4); parts[3].set([paint, string], i * 2); });
      g.instanceCount = list.length; mesh.visible = list.length > 0;
      send(parts, list.length);
    } };
  };
  const spans = file.spans.map((span) => {
    const [a, b, line] = [all[span[0]], all[span[1]], file.lines[span[2]]], own = kindOf(line), [dx, dz] = [b.x - a.x, b.z - a.z], long = Math.hypot(dx, dz);
    // The region's wires on the pylons of a bigger line keep their own color.
    const wires = wiresOf(a, b, span).map((w) => ({ ...w, paint: paintOf(own === "long" && w.kv && !bundled(w.kv) ? "region" : own) }));
    const middle = (s: Standing) => [s.x, s.y + Math.max(0, ...s.type.arms.map(([h]) => h)) / 2, s.z];
    return { a, b, line, long, wires, side: [-dz / long, dx / long], paint: paintOf(own), from: middle(a), to: middle(b), sag: span[3] };
  });
  type Wire = (typeof spans)[number]["wires"][number];
  /** A wire, so many meters beside its middle and above it. */
  const strand = ({ side: [sx, sz] }: (typeof spans)[number], { from, to, sag, paint }: Wire, x: number, y: number, half: number, part: [number, number] = [0, 1], string = 0): Cord => {
    const moved = (p: number[]) => [p[0] + sx * x, p[1] + y, p[2] + sz * x];
    return [moved(from), moved(to), sag, ...part, half, paint, string];
  };
  const wirePaint = keep(new THREE.ShaderMaterial({ vertexShader: wireVertex, fragmentShader: wireFragment, uniforms: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  const long = spans.flatMap((s) => s.wires.map((w) => (bundled(w.kv) ? strand(s, w, -APART, -APART, WIRE) : strand(s, w, 0, 0, w.kv ? WIRE : TOP)))), thick = cords(wirePaint, long.length, 11.5);
  thick.lay(long);
  /** Where a pylon pulls a wire, and what kind it is, by the pylon and the place of its hook. */
  const pulled = new Map<string, { at: Standing; w: Wire; spots: number[][] }>();
  /** What a span has besides: the other three wires where four hang together, and the insulators at pylons that pull. */
  const extras = spans.map((s) => s.wires.flatMap((w): Cord[] => {
    const out = bundled(w.kv) ? [[1, -1], [1, 1], [-1, 1]].map(([x, y]) => strand(s, w, x * APART, y * APART, WIRE)) : [], reach = Math.min(0.3, pullOf(w.kv) / s.long);
    for (const end of [0, 1]) if (w.held[end] === "pull") {
      for (const x of bundled(w.kv) ? [-APART, APART] : [0]) out.push(strand(s, w, x, 0, thickOf(w.kv), end ? [1 - reach, 1] : [0, reach], 1));
      const at = end ? s.b : s.a, key = `${at.pylon.id} ${w.at[end]}`, hook = pulled.get(key) ?? { at, w, spots: [] };
      hook.spots.push(hanging(w.from, w.to, w.sag, end ? 1 - reach : reach)); pulled.set(key, hook);
    }
    return out;
  }));
  /** Where a wire is pulled from two sides or more, the current goes around the pylon in a loop below the arm. */
  const loops = [...pulled.values()].flatMap(({ at, w, spots: [from, ...others] }) => others.map((to) => ({ at, cord: [from, to, bundled(w.kv) ? 3.4 : 1.9, 0, 1, WIRE, w.paint, 0] as Cord })));
  const fineCords = cords(wirePaint, extras.reduce((sum, l) => sum + l.length, loops.length), 11.5);

  // The routes and a dot over each pylon, while people look at them.
  const route = cords(keep(new THREE.ShaderMaterial({ vertexShader: routeVertex, fragmentShader: routeFragment, uniforms: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide })), spans.length, 21);
  route.lay(spans.map((s) => [s.from, s.to, s.sag, 0, 1, 1, s.paint, 0]));
  route.mesh.visible = false;
  const dots = keep(dotsOf({ dots: every.map((s) => ({ at: new THREE.Vector3(s.x, s.foot + (s.pylon.tall ?? 0) + 5, s.z), wide: s.paint ? 9 : 11, planned: false, ink: PAINTS[s.paint][1] })), from: [450, 900], dense: uDense, asked: uAsked, show: { value: 1 } }));
  group.add(dots.points);

  const eye = new THREE.Vector3(Infinity, 0, 0), sun = new THREE.Vector3(), farFrom = (s: Standing, p: THREE.Vector3) => Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z);
  let near: Standing[] | null = null;
  /** Sorts the pylons and wires by how far they are from the camera. Only what changes sides is written again, or everything if `anew`. */
  const sort = (anew = false) => {
    for (const { list, fine, far, shade } of kinds) { const off = list.map((s) => farFrom(s, eye)); fine(list.filter((_, i) => off[i] < FINE), anew); far(list.filter((_, i) => off[i] >= FINE), anew); shade(list.filter((_, i) => off[i] < SHADE), anew); }
    const now = all.filter((s) => farFrom(s, eye) < CLOSE);
    if (now.length === near?.length && now.every((s, i) => s === near![i])) return;
    near = now;
    fineCords.lay([...spans.flatMap((s, k) => (now.includes(s.a) || now.includes(s.b) ? extras[k] : [])), ...loops.flatMap(({ at, cord }) => (now.includes(at) ? [cord] : []))]);
  };
  /** How far the tip of a pylon is above its lowest arm. */
  const headOf = ({ type }: Standing) => type.shaft[type.shaft.length - 1][0];
  /** The spot of a pylon that someone at `eye` sees so many meters above its lowest arm. It isn't in the middle of its shaft, so nobody ends up among the bars. */
  const skin = ({ type, x, y, z }: Standing, eye: THREE.Vector3, high: number) => new THREE.Vector3(eye.x - x, 0, eye.z - z).normalize().multiplyScalar(halfAt(type.shaft, high)).add(v.set(x, y + high, z));
  const lines: Line[] = file.lines.map((line) => { const kind = kindOf(line); return { ...line, kind, color: PAINTS[paintOf(kind)][1], long: spans.reduce((sum, s) => sum + (s.line === line ? s.long : 0), 0) }; });
  const told = every.map((s): PylonFacts => ({
    ...s.pylon, lines: s.pylon.lines.map((l) => lines[l]), pulls: pulls(s.type),
    head: { high: s.y + headOf(s) / 2 - s.foot, tall: headOf(s), wide: Math.max(...all.flatMap((a) => (a.host === s ? a.type.arms.map(([, reach]) => reach) : []))) },
    next: spans.flatMap(({ a, b, long }) => (a.host === s ? [{ id: b.host.pylon.id, far: long }] : b.host === s ? [{ id: a.host.pylon.id, far: long }] : [])),
  }));
  let asked = false;
  return {
    get chosen() { return chosen?.pylon.id ?? null; },
    /** The middle of the chosen pylon's head, as someone at `eye` sees it. */
    middle(eye: THREE.Vector3) { return chosen && skin(chosen, eye, headOf(chosen) / 2); },
    choose(id: string | null) { chosen = every.find((s) => s.pylon.id === id) ?? null; dots.choose(chosen ? every.indexOf(chosen) : -1); sort(true); wake(); return chosen && told[every.indexOf(chosen)]; },
    /** Colors the lines by their kind and puts a dot over each pylon, while people look at them. The chosen one is let go with them. */
    show(next: boolean) { asked = next; if (!asked && chosen) this.choose(null); if (still) uAsked.value = Number(asked); wake(); },
    get on() { return asked; },
    all: () => told,
    lines: () => lines,
    step(dt: number, camera: THREE.Vector3) {
      uDense.value = dense();
      uAsked.value += Math.sign(Number(asked) - uAsked.value) * Math.min(dt * 3, Math.abs(Number(asked) - uAsked.value));
      dots.points.visible = route.mesh.visible = uAsked.value > 0.01;
      const turned = sun.distanceToSquared(uniforms.uSun.value) > 1e-6;
      if (turned) {
        sun.copy(uniforms.uSun.value);
        const flat = Math.max(0.08, sun.y), level = Math.hypot(sun.x, sun.z) || 1, dx = -sun.x / level, dz = -sun.z / level;
        for (const s of all) { const far = ((s.pylon.tall ?? 30) * level) / flat, up = (ground(s.x + dx * far, s.z + dz * far) - s.foot) / far; s.lean = [dx * up, dz * up]; }
      }
      uMarked.value = chosen ? THREE.MathUtils.smoothstep(farFrom(chosen, camera) / (chosen.pylon.tall ?? 30), ...MARKED) : 1;
      if (!turned && eye.distanceToSquared(camera) < MOVE * MOVE) return;
      eye.copy(camera); sort(turned);
    },
    /** The pylon at a spot on the screen, in pixels from the top left, and how far away it is. While people look at the lines, a tap on one gives the pylon that is nearer to it. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): { id: string; far: number; /** What its dot stands for, when that is what is there. */ dot?: THREE.Vector3; /** Otherwise the spot of the pylon that is closest to there, if it isn't a line. */ spot?: THREE.Vector3; /** How far off that the tap was, from 0 for right on it to 1 for just close enough. */ off?: number } | null {
      const dot = dots.under(camera, [px, py, width, height]);
      if (dot) { const s = every[dot.i]; return { id: s.pylon.id, far: dot.far, dot: skin(s, camera.position, headOf(s) / 2) }; }
      const onScreen = (x: number, y: number, z: number) => { v.set(x, y, z).project(camera); return v.z > 1 ? null : ([(v.x * 0.5 + 0.5) * width, (0.5 - v.y * 0.5) * height] as const); }, per = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
      /** How far the spot is from a line on the screen, in pixels, and how far along it. */
      const offLine = (a: readonly [number, number], b: readonly [number, number]) => { const [dx, dy] = [b[0] - a[0], b[1] - a[1]], t = Math.min(1, Math.max(0, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(a[0] + dx * t - px, a[1] + dy * t - py), t] as const; };
      let best: { id: string; far: number; spot?: THREE.Vector3; off?: number } | null = null, near = 1;
      for (const s of every) {
        const far = camera.position.distanceTo(v.set(s.x, s.y, s.z)), top = onScreen(s.x, s.foot + (s.pylon.tall ?? 0), s.z), foot = onScreen(s.x, s.foot, s.z);
        // From far away it is only a few pixels tall, and people mean what is behind it.
        if (!top || !foot || Math.hypot(top[0] - foot[0], top[1] - foot[1]) < 14) continue;
        const [beside, down] = offLine(top, foot), off = beside / ((1.6 * per) / far + slack);
        if (off < near) { near = off; best = { id: s.pylon.id, far, spot: skin(s, camera.position, THREE.MathUtils.lerp(headOf(s), s.foot - s.y, down)), off }; }
      }
      if (best || uAsked.value < 0.5) return best;
      for (const s of spans) {
        const route = Array.from({ length: PARTS + 1 }, (_, i) => onScreen(...hanging(s.from, s.to, s.sag, i / PARTS)));
        for (let i = 0; i < PARTS; i++) {
          const [a, b] = [route[i], route[i + 1]];
          if (!a || !b) continue;
          const [off, t] = offLine(a, b), one = off / (3 + slack);
          if (one >= near) continue;
          const part = (i + t) / PARTS;
          near = one; best = { id: (part < 0.5 ? s.a : s.b).host.pylon.id, far: camera.position.distanceTo(v.set(...hanging(s.from, s.to, s.sag, part))) };
        }
      }
      return best;
    },
    dispose() { group.removeFromParent(); for (const t of trash) t.dispose(); },
  };
}
