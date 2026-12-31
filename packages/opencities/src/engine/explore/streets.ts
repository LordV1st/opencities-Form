import * as THREE from "three";
import { pairs } from "../facades.ts";
import type { Ground } from "../hills.ts";
import { inPit, type Pit } from "../pit.ts";
import { streetFragment, streetVertex } from "../shaders.ts";

type Road = [width: number, ...line: number[]];
export type Paths = { walk: Road[]; plazas: number[][]; cycles: Road[]; blue: Road[] };
export type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> };
/** How far streets are drawn in detail, how far someone walks before they are drawn again, and how long each piece is. */
const REACH = 280, AGAIN = 70, STEP = 3;

/** Real streets around a person: asphalt, sidewalks, lines and crossings. The map alone has only a picture of the ground. The widths come from the map, and the markings are typical. Where the ground is `painted` with its own streets, it draws nothing. */
export function streetsOf(scene: THREE.Scene, roads: Road[], green: number[][], ground: Ground, skin: Skin, country = false, pits: Pit[] = [], rough = false, painted?: () => boolean) {
  const cut = inPit(pits);
  // Where three or more arms meet is a crossing. A street that only changes its name isn't.
  const arms = new Map<string, { n: number; half: number }>(), key = (x: number, y: number) => `${x},${y}`;
  for (const [w, ...l] of roads) for (let i = 0; i < l.length; i += 2) {
    const k = key(l[i], l[i + 1]), a = arms.get(k) ?? { n: 0, half: 0 };
    a.n += i === 0 || i === l.length - 2 ? 1 : 2; a.half = Math.max(a.half, w / 2);
    arms.set(k, a);
  }
  // The map cuts a street in two at a bridge, or where its name changes. Both parts turn halfway there, or a bend would leave a gap between them.
  const ends = new Map<string, THREE.Vector2[]>();
  for (const [, ...l] of roads) for (const [i, j] of [[0, 2], [l.length - 2, l.length - 4]]) { const k = key(l[i], l[i + 1]), away = new THREE.Vector2(l[j] - l[i], l[j + 1] - l[i + 1]).normalize(); ends.set(k, [...(ends.get(k) ?? []), away]); }
  /** The way on from the end of a street into the only other one there, unless it turns back sharply. `own` points from that end into the street. */
  const goesOn = (k: string, own: THREE.Vector2) => { const both = arms.get(k)?.n === 2 ? ends.get(k) : undefined, other = both?.length === 2 && both.find((e) => e.distanceTo(own) > 1e-6); return other && other.dot(own) < 0 ? other : undefined; };
  const parks = green.map((g) => { const ring = pairs(g); return { ring, box: new THREE.Box2().setFromPoints(ring) }; });
  const inPark = (p: THREE.Vector2) => parks.some(({ ring, box }) => { if (!box.containsPoint(p)) return false; let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) is = !is; } return is; });
  // Where the ground opens over a stream or a lake, there is no street. See water.ts.
  const DRY = { stencilWrite: true, stencilRef: 2, stencilFunc: THREE.NotEqualStencilFunc, stencilFuncMask: 2, stencilWriteMask: 0 };
  const mesh = (order: number, walk: number) => {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ defines: skin.defines, vertexShader: streetVertex, fragmentShader: streetFragment, uniforms: { ...skin.uniforms, uWalk: { value: walk } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, ...DRY }));
    m.renderOrder = order; m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const sides = mesh(5.1, 1), asphalt = mesh(5.2, 0);
  const layers = [sides, asphalt];
  let paths: Paths | undefined;
  let cx = Infinity, cz = Infinity;

  const build = () => {
    const sets = layers.map(() => ({ position: [] as number[], road: [] as number[], index: [] as number[], /** The corners at the ends of its streets, by where they are. */ ends: new Map<string, number>() }));
    const draw = (lines: Road[], layer: number) => {
      for (const [w, ...flat] of lines) {
        // Reject distant paths before allocating vectors for their bends.
        let near = false;
        for (let i = 0; i + 3 < flat.length; i += 2) {
          const x = flat[i] / 2 - cx, z = -flat[i + 1] / 2 - cz, dx = (flat[i + 2] - flat[i]) / 2, dz = (flat[i + 1] - flat[i + 3]) / 2;
          const t = Math.max(0, Math.min(1, -(x * dx + z * dz) / (dx * dx + dz * dz || 1)));
          if (Math.hypot(x + dx * t, z + dz * t) < REACH) { near = true; break; }
        }
        if (!near) continue;
        const line = pairs(flat);
        const meets: [number, number][] = [], points: { p: THREE.Vector2; side: THREE.Vector2; s: number }[] = [];
        let s = 0;
        line.forEach((p, i) => {
          const a = layer === 1 && arms.get(key(flat[i * 2], flat[i * 2 + 1]));
          if (a && a.n > 2 && a.half >= 3 && !country) meets.push([s, a.half]);
          const next = line[i + 1], prev = line[i - 1], d = (next ?? p).clone().sub(prev ?? p), one = next ? next.clone().sub(p) : p.clone().sub(prev);
          if (layer === 1 && (!next || !prev)) { const own = one.clone().normalize().multiplyScalar(next ? 1 : -1), on = goesOn(key(flat[i * 2], flat[i * 2 + 1]), own); if (on) d.copy(next ? own.sub(on) : on.clone().sub(own)); }
          // Corners are widened, so a bend keeps its width.
          const turn = Math.max(0.5, Math.abs(d.clone().normalize().dot(one.clone().normalize()))), side = new THREE.Vector2(-d.y, d.x).normalize().divideScalar(turn);
          points.push({ p, side, s });
          if (!next) return;
          const long = one.length(), n = Math.floor(long / STEP), square = new THREE.Vector2(-one.y, one.x).normalize();
          for (let k = 1; k <= n; k++) { const t = (k * STEP) / long; if (t < 0.98) points.push({ p: p.clone().lerp(next, t), side: square, s: s + k * STEP }); }
          s += long;
        });
        // A sidewalk ends where a bank or a wall starts, such as beside a street under a railway.
        const room = (half: number, way: number) => points.map(({ p, side }) => {
          if (Math.hypot(p.x - cx, -p.y - cz) > REACH + 20) return half;
          const high = (d: number) => ground(p.x + side.x * way * d, -(p.y + side.y * way * d)), edge = high(w / 2);
          let d = w / 2 + 0.5;
          while (d < half && Math.abs(high(Math.min(half, d + 0.5)) - edge) < 0.3 + (d + 0.5 - w / 2) * 0.3) d += 0.5;
          return Math.min(half, d);
        }).map((d, i, all) => Math.min(d, all[i - 1] ?? d, all[i + 1] ?? d));
        const strip = (into: (typeof sets)[number], half: number, side0?: number[], side1?: number[]) => {
          const across = Math.max(2, Math.ceil(half / 3)) * 2;
          let before = -1;
          const { position } = into, first = position.length / 3, raise = new Map<number, number>();
          for (const [i, { p, side, s: at }] of points.entries()) {
            if (Math.hypot(p.x - cx, -p.y - cz) > REACH + 20) { before = -1; continue; }
            const free = meets.reduce((m, [j, h]) => Math.min(m, Math.abs(at - j) - h), 99), start = into.position.length / 3;
            for (let k = 0; k <= across; k++) { const u = (k / across) * 2 - 1, d = u * ((u < 0 ? side0 : side1)?.[i] ?? half), x = p.x + side.x * d, z = -(p.y + side.y * d); into.position.push(x, ground(x, z) + 0.03, z); into.road.push(d, free, w / 2, at); }
            // A street isn't draped down the walls of a pit, whose own floor is drawn.
            const open = (...corners: number[]) => !pits.length || !corners.some((c) => cut(into.position[c * 3], into.position[c * 3 + 2]));
            if (before >= 0) for (let k = 0; k < across; k++) if (open(before + k, before + k + 1, start + k, start + k + 1)) {
              const corners = [before + k, before + k + 1, start + k, start + k + 1], [a, b, c, d] = corners;
              into.index.push(a, b, c, c, b, d);
              // Where the ground has finer squares than a street has corners, it could come through between them, so the street rises to it.
              if (rough && Math.hypot(p.x - cx, -p.y - cz) < 120) {
                const [A, B, C, D] = corners.map((v) => new THREE.Vector3().fromArray(position, v * 3));
                let over = 0;
                for (let n = 1; n < 24; n++) {
                  const u = (n % 5) / 4, t = Math.floor(n / 5) / 4, [from, x, y] = u + t <= 1 ? [A, B, C] : [D, C, B], [f, g] = u + t <= 1 ? [u, t] : [1 - u, 1 - t], mix = (k: "x" | "y" | "z") => from[k] + (x[k] - from[k]) * f + (y[k] - from[k]) * g;
                  over = Math.max(over, ground(mix("x"), mix("z")) + 0.03 - mix("y"));
                }
                if (over > 0.005) for (const v of corners) raise.set(v, Math.max(raise.get(v) ?? 0, Math.min(over, 0.25)));
              }
            }
            before = start;
          }
          for (const [v, over] of raise) position[v * 3 + 1] += over;
          // Two streets that meet end at one height, or a line of what lies below would show between them.
          if (position.length / 3 > first) for (const row of new Set([first, position.length / 3 - across - 1])) for (let v = Math.max(first, row); v <= row + across; v++) {
            const at = `${Math.round(position[v * 3] * 100)},${Math.round(position[v * 3 + 2] * 100)}`, twin = into.ends.get(at);
            if (twin === undefined) into.ends.set(at, v);
            else position[v * 3 + 1] = position[twin * 3 + 1] = Math.max(position[v * 3 + 1], position[twin * 3 + 1]);
          }
        };
        strip(sets[layer], w / 2);
        if (layer === 1 && !country && !inPark(line[line.length >> 1])) { const half = w / 2 + (w >= 9 ? 7 : 4); strip(sets[0], half, room(half, -1), room(half, 1)); }
      }
    };
    draw(roads, 1);
    if (paths) {
      draw(paths.walk, 2);
      draw(paths.cycles, 3);
      draw(paths.blue, 4);
      // A mapped pedestrian area covers its interior, not just its perimeter.
      const fill = sets[2];
      for (const flat of paths.plazas) {
        const ring = pairs(flat);
        if (!ring.some((v) => Math.hypot(v.x - cx, v.y + cz) < REACH)) continue;
        const triangles = THREE.ShapeUtils.triangulateShape(ring, []), before = fill.position.length / 3;
        for (const { x, y } of ring) {
          fill.position.push(x, ground(x, -y) + 0.03, -y);
          fill.road.push(x, 0, 0, y);
        }
        for (const [a, b, c] of triangles) fill.index.push(before + a, before + b, before + c);
      }
    }
    layers.forEach((m, i) => {
      m.geometry.dispose();
      m.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(sets[i].position, 3)).setAttribute("aRoad", new THREE.Float32BufferAttribute(sets[i].road, 4)).setIndex(sets[i].index);
    });
  };
  return {
    /** Whether a spot lies in a park or on a lawn, so far east and south of the center in meters. */
    grass: (x: number, z: number) => inPark(new THREE.Vector2(x, -z)),
    paths(data: Paths) {
      if (!paths) layers.push(mesh(5.15, 2), mesh(5.25, 3), mesh(5.3, 4));
      paths = data;
      cx = Infinity;
    },
    follow(x: number, z: number) {
      const drawn = !painted?.();
      if (drawn !== layers[0].visible) { for (const m of layers) m.visible = drawn; cx = Infinity; }
      if (!drawn || Math.hypot(x - cx, z - cz) < AGAIN) return;
      cx = x; cz = z;
      build();
    },
    dispose() { for (const m of layers) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } },
  };
}
