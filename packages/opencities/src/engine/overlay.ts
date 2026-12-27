import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { apart } from "./pick.ts";

/** Something that holds for a whole area and not for one building in it, such as a number from a census. The color lies over everything there: ground, roofs, walls and trees. */
export type Area = { /** Its outline. */ ring: [lat: number, lon: number][]; /** Such as "#8c2981". */ color: string; /** How strongly the color covers the city, from 0 to 1. With 0 nobody sees the area, and a tap still finds it. */ much: number };
export type Overlay = ReturnType<typeof overlayOf>;
type Host = {
  ground: Ground; scene: THREE.Scene; /** With `uFar`, `uNight` and the others that every picture of the city uses. */ uniforms: Record<string, THREE.IUniform>;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  still: boolean; wake: () => void;
};
/** How far a column reaches below and above the ground of its area, in meters, so it holds stream beds, trees and church towers. */
const BELOW = 25, ABOVE = 90;
/** How wide the white frame of the chosen area is, and how far it reaches above the ground, in meters. Houses stand on it instead of turning white. */
const FRAME = 4.5, RAISED = 1.2;
/** How far beside an area a tap still counts for it, in meters. */
const GAP = 3;
/** After everything that stands in the city, and before the names, dots and lines over it. */
const ORDER = 21.5;

const vertexShader = /* glsl */ `
  attribute vec3 aMiddle; varying float vAway;
  void main() { vAway = distance(cameraPosition, aMiddle); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
const fragmentShader = /* glsl */ `
  uniform vec3 uColor; uniform float uMuch, uOn, uFar, uNight; varying float vAway;
  void main() { gl_FragColor = vec4(uColor * mix(1.0, 0.62, uNight), uMuch * uOn * (1.0 - 0.75 * smoothstep(uFar * 0.32, uFar * 1.25, vAway))); }`;

type Flat = { x: number; z: number };
/** The walls, the floor and the lid of an upright column, with every side facing out. The outline has to bulge outward everywhere. */
function column(ring: Flat[], low: number, high: number, middle: [number, number, number], into: { at: number[]; middle: number[] }) {
  const turn = ring.reduce((sum, a, i) => { const b = ring[(i + 1) % ring.length]; return sum + a.x * b.z - b.x * a.z; }, 0), r = turn > 0 ? [...ring].reverse() : ring;
  const put = (...corners: [Flat, number][]) => { for (const [p, y] of corners) { into.at.push(p.x, y, p.z); into.middle.push(...middle); } };
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length];
    put([a, low], [b, low], [b, high], [a, low], [b, high], [a, high]);
    if (i > 0 && i < r.length - 1) put([r[0], high], [a, high], [b, high], [r[0], low], [b, low], [a, low]);
  });
}

/** Lays colored areas over the whole city. Each one is an upright column, and the stencil finds what stands inside: it counts the far sides of the columns that are hidden behind the city, and takes away the near sides that are hidden too. So it needs nothing from the ground, the houses or the trees. */
export function overlayOf({ ground, scene, uniforms, spot, still, wake }: Host) {
  const group = new THREE.Group(), uOn = { value: 0 }, { uFar, uNight } = uniforms;
  scene.add(group);
  const count = (side: THREE.Side, op: THREE.StencilOp) => new THREE.ShaderMaterial({ vertexShader, fragmentShader: "void main() { gl_FragColor = vec4(0.0); }", side, transparent: true, colorWrite: false, depthWrite: false, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilZFail: op });
  const add = count(THREE.BackSide, THREE.IncrementWrapStencilOp), take = count(THREE.FrontSide, THREE.DecrementWrapStencilOp);
  const paint = (color: string, much: number) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { uColor: { value: new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace) }, uMuch: { value: much }, uOn, uFar, uNight }, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ZeroStencilOp });

  type Own = Area & { flat: Flat[]; low: number; high: number; middle: [number, number, number] };
  let areas: Own[] = [], chosen: number | null = null, on = false, frame: THREE.Object3D | null = null;
  /** One color over any number of columns, in three steps that have to follow each other. */
  const layer = (columns: (into: { at: number[]; middle: number[] }) => void, color: string, much: number, order: number) => {
    const into = { at: [] as number[], middle: [] as number[] }, g = new THREE.BufferGeometry(), whole = new THREE.Group();
    columns(into);
    g.setAttribute("position", new THREE.Float32BufferAttribute(into.at, 3));
    g.setAttribute("aMiddle", new THREE.Float32BufferAttribute(into.middle, 3));
    [add, take, paint(color, much)].forEach((m, i) => { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order + i * 0.001; whole.add(mesh); });
    // Shadows and water leave their own marks in the stencil.
    whole.children[0].onBeforeRender = (renderer) => renderer.clearStencil();
    group.add(whole);
    return whole;
  };
  const drop = (o: THREE.Object3D | null) => { if (!o) return; o.removeFromParent(); const [first, , last] = o.children as THREE.Mesh[]; first.geometry.dispose(); (last.material as THREE.Material).dispose(); };
  const choose = (i: number | null) => {
    drop(frame);
    const a = i === null ? undefined : areas[i];
    chosen = a ? i : null;
    frame = a ? layer((into) => {
      const [mx, , mz] = a.middle;
      a.flat.forEach((p, k) => {
        const q = a.flat[(k + 1) % a.flat.length], off = Math.abs((q.x - p.x) * (p.z - mz) - (p.x - mx) * (q.z - p.z)) / (Math.hypot(q.x - p.x, q.z - p.z) || 1), t = Math.min(0.5, FRAME / (off || 1)), inner = (c: Flat) => ({ x: c.x + (mx - c.x) * t, z: c.z + (mz - c.z) * t });
        // In short pieces, because the ground may rise along the way.
        const step = (t: number) => ({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t }), [r, s] = [inner(p), inner(q)], along = (t: number) => ({ x: r.x + (s.x - r.x) * t, z: r.z + (s.z - r.z) * t }), n = Math.max(1, Math.round(Math.hypot(q.x - p.x, q.z - p.z) / 12));
        for (let i = 0; i < n; i++) { const piece = [step(i / n), step((i + 1) / n), along((i + 1) / n), along(i / n)], ups = piece.map((c) => ground(c.x, c.z)); column(piece, Math.min(...ups) - RAISED, Math.max(...ups) + RAISED, a.middle, into); }
      });
    }, "#ffffff", 0.95, ORDER + 0.4) : null;
    wake();
  };
  return {
    get on() { return on; },
    get chosen() { return chosen; },
    /** Lays these areas over the city instead of the ones before, or takes them all off with null. */
    show(next: Area[] | null) {
      on = Boolean(next);
      if (next) {
        for (const o of [...group.children]) drop(o);
        frame = null;
        const known = new Map(areas.map((a) => [a.ring, a]));
        areas = next.map((a) => {
          const old = known.get(a.ring);
          if (old) return { ...old, ...a };
          const flat = a.ring.map((at) => { const [x, z] = spot(at); return { x, z }; }), mx = flat.reduce((n, p) => n + p.x, 0) / flat.length, mz = flat.reduce((n, p) => n + p.z, 0) / flat.length;
          const ups = [[mx, mz], ...flat.flatMap((p, i) => { const q = flat[(i + 1) % flat.length]; return [[p.x, p.z], [(p.x + q.x) / 2, (p.z + q.z) / 2], [(p.x + mx) / 2, (p.z + mz) / 2]]; })].map(([x, z]) => ground(x, z));
          return { ...a, flat, low: Math.min(...ups) - BELOW, high: Math.max(...ups) + ABOVE, middle: [mx, ups[0], mz] };
        });
        const looks = new Map<string, Own[]>();
        for (const a of areas) if (a.much > 0) looks.set(`${a.color} ${a.much}`, [...(looks.get(`${a.color} ${a.much}`) ?? []), a]);
        [...looks.values()].forEach((same, i) => layer((into) => { for (const a of same) column(a.flat, a.low, a.high, a.middle, into); }, same[0].color, same[0].much, ORDER + i * 0.01));
        choose(chosen);
      } else if (chosen !== null) choose(null);
      if (still) uOn.value = Number(on);
      wake();
    },
    choose,
    /** The number of the area at a spot in meters east and south of the middle, or null. A tap into the gap between two areas counts for the nearer one. */
    at(x: number, z: number) { let near = GAP, best: number | null = null; areas.forEach((a, i) => { const far = apart(a.flat.map((p) => ({ x: p.x, y: -p.z })), x, -z); if (far < near) [near, best] = [far, i]; }); return best; },
    step(dt: number) { uOn.value += Math.sign(Number(on) - uOn.value) * Math.min(dt * 3, Math.abs(Number(on) - uOn.value)); group.visible = uOn.value > 0.01; },
    /** For tests: how many areas there are, in how many layers, and how much of them shows. */
    status: () => ({ areas: areas.length, layers: group.children.length, on: uOn.value }),
    dispose() { for (const o of [...group.children]) drop(o); add.dispose(); take.dispose(); group.removeFromParent(); },
  };
}
