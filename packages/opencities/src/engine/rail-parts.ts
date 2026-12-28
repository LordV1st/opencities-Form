import * as THREE from "three";
import { partFragment, partVertex } from "./rail-shaders.ts";

/** What stands beside the tracks, such as masts, signals, bridges, roofs over platforms and stairs. It is written as a few kinds of parts, so that a script can draw anything with them and the file stays small.
 *
 * Every number is in centimeters: x along the thing, y to the left of that, z up. The first number of a part says which of `paints` it has, and the second its kind:
 * - 0, a straight bar: both ends, then how wide and how high it is
 * - 1, a block over an outline: its lower and upper height, then the corners
 * - 2, a flat face: its corners
 * - 3, a round bar: both ends, its radius at each, and how many sides it has
 * - 4, a strip that lies along a line: how far left its two edges are and how high it lies above the line, then the line
 * - 5, a wall that stands along a line: how far left, its lower and upper edge above the line, then the line
 * - 6, a sign: which of `words` it shows, then its lower left, lower right, upper right and upper left corner
 * - 7, a bent skin, such as the nose of a train: how many corners each row has, then the rows of corners. Light goes softly over it, and over the edges where two skins of a shape meet */
export type Part = number[];
export type Shape = {
  parts: Part[];
  /** Shown from so many meters away and up to so many. */
  from?: number; to?: number;
  /** Whether it casts a shadow. */
  shade?: boolean;
};
/** What a sign says. `size` is how wide and high it is, in any unit. An empty `text` leaves it plain. One that is `painted` shows only its letters, on whatever is behind them. */
export type Word = { text: string; size: [number, number]; paint: string; back: string; round?: boolean; line?: string; painted?: boolean };
export type Things = {
  /** Colors, each with how the surface looks: "#cdc3b1 slabs". See LOOKS. */
  paints?: string[];
  shapes?: Record<string, Shape>;
  /** Where each shape stands: [east, north, up] in centimeters, each written as the change from the one before, then which way it is turned, in tenths of a degree from east toward north. */
  things?: Record<string, number[]>;
  words?: Word[];
};
/** How a surface looks. Panes are drawn apart, because the light goes through them. `indoor` is lit from inside after dark, `gloss` is lacquer, `dark` is glass that nobody can look through, and `tinted` is the darker pane of a train. */
export const LOOKS = { plain: 0, lamp: 1, slabs: 2, ribs: 3, hatch: 4, grooves: 5, stones: 6, railing: 7, word: 8, brick: 9, plants: 10, mesh: 11, blocks: 12, red: 13, indoor: 14, gloss: 15, dark: 16, pane: 20, tinted: 21 } as const;
export type Look = keyof typeof LOOKS;
const PER_ROW = 8, CLOSE = 700;

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Turns the light softly round corners that several triangles share, but not over a sharp edge. `from` and `to` pick which corners. */
export function soften(position: ArrayLike<number>, normal: { [i: number]: number }, picks: [from: number, to: number][]) {
  const near = new Map<string, number[]>(), key = (i: number) => [0, 1, 2].map((k) => Math.round(position[i * 3 + k] * 1000)).join(), out: [number, V][] = [];
  for (const [from, to] of picks) for (let i = from; i < to; i++) { const k = key(i), list = near.get(k); if (list) list.push(i); else near.set(k, [i]); }
  for (const list of near.values()) for (const i of list) {
    const sum: V = [0, 0, 0], own: V = [normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]];
    // Two sides of one surface may be written the other way round, so the sign doesn't count.
    for (const j of list) { const d = own[0] * normal[j * 3] + own[1] * normal[j * 3 + 1] + own[2] * normal[j * 3 + 2]; if (Math.abs(d) > 0.82) for (let k = 0; k < 3; k++) sum[k] += Math.sign(d) * normal[j * 3 + k]; }
    out.push([i, unit(sum)]);
  }
  for (const [i, n] of out) for (let k = 0; k < 3; k++) normal[i * 3 + k] = n[k];
}

/** The triangles of a shape. The scene has up as y and north as -z, so a corner's y becomes -z here. */
export function shapeOf(parts: Part[], paints: string[], panes = false) {
  const position: number[] = [], normal: number[] = [], color: number[] = [], about: number[] = [], tint = new THREE.Color();
  const looks = paints.map((p) => { const [hex, look = "plain"] = p.split(" "); return { rgb: tint.setStyle(hex, THREE.LinearSRGBColorSpace).toArray(), look: LOOKS[look as Look] ?? 0 }; });
  const skins: [number, number][] = [];
  let paint = looks[0], word = -1;
  const corner = (p: V, n: V, u: number, v: number) => { position.push(p[0], p[2], -p[1]); normal.push(n[0], n[2], -n[1]); color.push(...paint.rgb); about.push(u, v, word >= 0 ? 100 + word : paint.look); };
  const quad = (a: V, b: V, c: V, d: V, uv: number[], out = unit(cross(sub(b, a), sub(c, a)))) => { const q = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) corner(q[i], out, uv[i * 2], uv[i * 2 + 1]); };
  /** Four corners of a side, `u` along and `v` up, in meters. */
  const side = (a: V, b: V, c: V, d: V) => { const l = Math.hypot(...sub(b, a)), h = Math.hypot(...sub(d, a)); quad(a, b, c, d, [0, 0, l, 0, l, h, 0, h]); };
  for (const part of parts) {
    const [which, kind, ...cm] = part, m = cm.map((v) => v / 100);
    paint = looks[which] ?? looks[0]; word = -1;
    if ((paint.look >= LOOKS.pane) !== panes) continue;
    if (kind === 0 || kind === 3) {
      const a: V = [m[0], m[1], m[2]], b: V = [m[3], m[4], m[5]], way = unit(sub(b, a)), across = unit(Math.abs(way[2]) > 0.99 ? [0, 1, 0] : [-way[1], way[0], 0]), over = cross(way, across);
      const ring = (p: V, end: number): V[] => {
        const spots = kind === 0 ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [(i * m[6]) / 2, (j * m[7]) / 2]) : Array.from({ length: Math.max(3, Math.round(cm[8])) }, (_, i, l = Math.max(3, Math.round(cm[8]))) => { const t = (2 * Math.PI * i) / l; return [Math.cos(t) * m[6 + end], Math.sin(t) * m[6 + end]]; });
        return spots.map(([i, j]) => [0, 1, 2].map((k) => p[k] + across[k] * i + over[k] * j) as V);
      };
      const p = ring(a, 0), q = ring(b, 1), n = p.length;
      for (let i = 0; i < n; i++) side(q[i], p[i], p[(i + 1) % n], q[(i + 1) % n]);
      for (let i = 1; i + 1 < n; i++) { for (const [r, s] of [[p, 1], [q, -1]] as const) for (const k of s > 0 ? [0, i, i + 1] : [0, i + 1, i]) corner(r[k], [-way[0] * s, -way[1] * s, -way[2] * s], 0, 0); }
    } else if (kind === 1) {
      const [low, high, ...flat] = m, ring: [number, number][] = [];
      for (let i = 0; i + 1 < flat.length; i += 2) ring.push([flat[i], flat[i + 1]]);
      const flatRing = ring.map(([x, y]) => new THREE.Vector2(x, y)), left = THREE.ShapeUtils.area(flatRing) > 0;
      if (!left) { ring.reverse(); flatRing.reverse(); }
      for (const t of THREE.ShapeUtils.triangulateShape(flatRing, [])) { for (const i of t) corner([...ring[i], high] as V, [0, 0, 1], ring[i][0], ring[i][1]); for (const i of [...t].reverse()) corner([...ring[i], low] as V, [0, 0, -1], ring[i][0], ring[i][1]); }
      ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; side([...a, low], [...b, low], [...b, high], [...a, high]); });
    } else if (kind === 2) {
      const p: V[] = []; for (let i = 0; i + 2 < m.length; i += 3) p.push([m[i], m[i + 1], m[i + 2]]);
      const n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))), steep = Math.abs(n[2]) < 0.5, u = steep ? unit([-n[1], n[0], 0]) : ([1, 0, 0] as V), v = steep ? ([0, 0, 1] as V) : ([0, 1, 0] as V), at = (q: V, w: V) => q[0] * w[0] + q[1] * w[1] + q[2] * w[2];
      for (let i = 1; i + 1 < p.length; i++) for (const k of [0, i, i + 1]) corner(p[k], n, at(p[k], u), at(p[k], v));
    } else if (kind === 4 || kind === 5) {
      const line: V[] = []; for (let i = 3; i + 2 < m.length; i += 3) line.push([m[i], m[i + 1], m[i + 2]]);
      const sides = line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
      const spot = (i: number, off: number, up: number): V => [line[i][0] + sides[i][0] * off, line[i][1] + sides[i][1] * off, line[i][2] + up];
      for (let i = 0, gone = 0; i + 1 < line.length; i++) {
        const far = gone + Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
        if (kind === 4) quad(spot(i, m[0], m[2]), spot(i, m[1], m[2]), spot(i + 1, m[1], m[2]), spot(i + 1, m[0], m[2]), [m[0], gone, m[1], gone, m[1], far, m[0], far], [0, 0, 1]);
        else quad(spot(i, m[0], m[1]), spot(i + 1, m[0], m[1]), spot(i + 1, m[0], m[2]), spot(i, m[0], m[2]), [gone, m[1], far, m[1], far, m[2], gone, m[2]]);
        gone = far;
      }
    } else if (kind === 6) {
      word = cm[0];
      const p = [0, 1, 2, 3].map((i): V => [m[1 + i * 3], m[2 + i * 3], m[3 + i * 3]]);
      quad(p[0], p[1], p[2], p[3], [0, 0, 1, 0, 1, 1, 0, 1]);
    } else if (kind === 7) {
      const n = cm[0], first = position.length / 3, spot = (row: number, k: number): V => { const at = 1 + (row * n + k) * 3; return [m[at], m[at + 1], m[at + 2]]; }, tri = (...p: V[]) => {
        const out = cross(sub(p[1], p[0]), sub(p[2], p[0]));
        // Where a skin runs together in a point, one of the two triangles has no size.
        if (Math.hypot(...out) > 1e-7) { const l = unit(out); for (const q of p) corner(q, l, q[0], q[2]); }
      };
      for (let row = 0; (row + 2) * n * 3 < m.length; row++) for (let k = 0; k + 1 < n; k++) { const [a, b, c, d] = [spot(row, k), spot(row, k + 1), spot(row + 1, k + 1), spot(row + 1, k)]; tri(a, b, c); tri(a, c, d); }
      skins.push([first, position.length / 3]);
    }
  }
  if (skins.length) soften(position, normal, skins);
  const g = new THREE.BufferGeometry();
  for (const [name, list] of [["position", position], ["normal", normal], ["aColor", color], ["aAbout", about]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  return g;
}

/** Writes every sign into one picture. */
function wordsOf(words: Word[]) {
  const rows = Math.max(1, Math.ceil(words.length / PER_ROW)), W = 256, H = 128;
  const canvas = typeof document === "undefined" ? null : document.createElement("canvas"), g = canvas?.getContext("2d");
  if (canvas && g) {
    canvas.width = PER_ROW * W; canvas.height = rows * H;
    words.forEach(({ text, size: [w, h], paint, back, line, painted }, i) => {
      // Letters are drawn at the sign's own proportions, and then stretched to fill their square.
      const x = (i % PER_ROW) * W, y = Math.floor(i / PER_ROW) * H, tall = 100, wide = (tall * w) / h;
      g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip();
      if (!painted) { g.fillStyle = back; g.fillRect(x, y, W, H); }
      g.translate(x, y); g.scale(W / wide, H / tall);
      if (line) { g.strokeStyle = line; g.lineWidth = 5; g.strokeRect(5, 5, wide - 10, tall - 10); }
      g.fillStyle = paint; g.textAlign = "center"; g.textBaseline = "middle";
      const rowsOf = text.split("\n"), each = (tall * 0.86) / rowsOf.length;
      rowsOf.forEach((t, k) => { g.font = `600 ${each * 0.82}px "Helvetica Neue", Arial, system-ui, sans-serif`; g.fillText(t, wide / 2, tall * 0.07 + each * (k + 0.55), wide * 0.9); });
      g.restore();
    });
  }
  const t = canvas ? new THREE.CanvasTexture(canvas) : new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.anisotropy = 4; t.needsUpdate = true;
  return { texture: t, grid: new THREE.Vector2(PER_ROW, rows) };
}

/** What is wide enough to cast a shadow. One dot of the shadows is about half a meter wide, so thin bars would only leave specks, and a railing or a net would cast the shadow of a wall. */
const castsOf = (parts: Part[], paints: string[]) => parts.filter(([which, kind, ...cm]) => !/ (railing|mesh)$/.test(paints[which] ?? "") && kind !== 6 && !(kind === 0 && Math.max(cm[6], cm[7]) < 20) && !(kind === 3 && Math.max(cm[6], cm[7]) < 10));
type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> };
/** Lets the page answer after every 12 ms of work, through `rest`. */
export function pacer(rest: () => Promise<void>) {
  let since = performance.now();
  return async () => { if (performance.now() - since > 12) { await rest(); since = performance.now(); } };
}
/** Puts every thing where it stands. Those far from each other are drawn apart, so only what is near costs anything. */
export async function buildThings({ paints = [], shapes = {}, things = {}, words = [] }: Things, skin: Skin, rest: () => Promise<void>) {
  const pause = pacer(rest);
  const group = new THREE.Group(), owned: { dispose(): void }[] = [], stands: { mesh: THREE.InstancedMesh; x: number; z: number; wide: number; from: number; to: number }[] = [], shades: { corners: ArrayLike<number>; at: THREE.Matrix4 }[] = [];
  const { texture, grid } = wordsOf(words), uniforms = { ...skin.uniforms, uWords: { value: texture }, uGrid: { value: grid } };
  const solid = new THREE.ShaderMaterial({ defines: skin.defines, vertexShader: partVertex, fragmentShader: partFragment, uniforms, side: THREE.DoubleSide, alphaToCoverage: true });
  const pane = new THREE.ShaderMaterial({ defines: { ...skin.defines, PANE: 1 }, vertexShader: partVertex, fragmentShader: partFragment, uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false });
  owned.push(texture, solid, pane);
  group.matrixAutoUpdate = false;
  const seat = new THREE.Object3D();
  for (const [name, flat] of Object.entries(things)) {
    const shape = shapes[name], cells = new Map<string, THREE.Matrix4[]>();
    if (!shape) continue;
    await pause();
    for (let i = 0, x = 0, y = 0, z = 0; i + 3 < flat.length; i += 4) {
      seat.position.set((x += flat[i]) / 100, (z += flat[i + 2]) / 100, -(y += flat[i + 1]) / 100); seat.rotation.set(0, (flat[i + 3] * Math.PI) / 1800, 0); seat.updateMatrix();
      const key = `${Math.floor(seat.position.x / CLOSE)},${Math.floor(seat.position.z / CLOSE)}`, list = cells.get(key);
      if (list) list.push(seat.matrix.clone()); else cells.set(key, [seat.matrix.clone()]);
    }
    for (const panes of [false, true]) {
      const g = shapeOf(shape.parts, paints, panes);
      if (!g.attributes.position.count) { g.dispose(); continue; }
      owned.push(g);
      for (const list of cells.values()) {
        const mesh = new THREE.InstancedMesh(g, panes ? pane : solid, list.length);
        list.forEach((m, i) => mesh.setMatrixAt(i, m));
        mesh.renderOrder = panes ? 13 : 11;
        mesh.matrixAutoUpdate = false;
        mesh.computeBoundingSphere();
        const { center, radius } = mesh.boundingSphere!;
        stands.push({ mesh, x: center.x, z: center.z, wide: radius, from: shape.from ?? 0, to: shape.to ?? 1600 });
        group.add(mesh); owned.push(mesh);
      }
    }
    if (shape.shade) { const g = shapeOf(castsOf(shape.parts, paints), paints), corners = g.attributes.position.array; g.dispose(); if (corners.length) for (const list of cells.values()) for (const at of list) shades.push({ corners, at }); }
  }
  // All shadows come from one list of corners, so they are drawn in one go.
  const casts: THREE.BufferGeometry[] = [];
  if (shades.length) {
    const all = new Float32Array(shades.reduce((n, s) => n + s.corners.length, 0)), p = new THREE.Vector3();
    let n = 0;
    for (const { corners, at } of shades) { for (let i = 0; i < corners.length; i += 3, n += 3) p.fromArray(corners as number[], i).applyMatrix4(at).toArray(all, n); await pause(); }
    casts.push(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(all, 3)));
    owned.push(casts[0]);
  }
  return {
    group, casts,
    /** Draws up to `most` of a shape that moves, such as a car of a train. Its x is where it drives, so it is turned to face +z. */
    movers(name: string, most: number) {
      const meshes = [false, true].flatMap((panes) => {
        const g = shapeOf(shapes[name].parts, paints, panes).rotateY(-Math.PI / 2);
        owned.push(g);
        if (!g.attributes.position.count) return [];
        const mesh = new THREE.InstancedMesh(g, panes ? pane : solid, most);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.renderOrder = panes ? 13 : 11; mesh.count = 0; mesh.visible = false;
        group.add(mesh); owned.push(mesh);
        return [mesh];
      });
      let n = 0;
      return { clear() { n = 0; }, add(at: THREE.Matrix4) { for (const m of meshes) m.setMatrixAt(n, at); n++; }, done() { for (const m of meshes) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } };
    },
    /** Shows only what is close enough to the camera to be seen. */
    follow(eye: THREE.Vector3) { for (const s of stands) { const away = Math.max(0, Math.hypot(eye.x - s.x, eye.z - s.z, eye.y * 0.8) - s.wide); s.mesh.visible = away >= s.from && away < s.to; } },
    dispose() { for (const o of owned) o.dispose(); },
  };
}
