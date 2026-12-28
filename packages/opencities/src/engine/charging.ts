import * as THREE from "three";
import { wordSheet } from "./charging-kit.ts";
import { type ChargingFile, type ChargingStation, lookOf, type PointState, pointsOf, stateOf, type StationState } from "./charging-shapes.ts";
import { postFragment, postShadowFragment, postShadowVertex, postVertex } from "./charging-shaders.ts";
import { dotsOf } from "./dots.ts";
import type { Ground } from "./hills.ts";

export type { ChargingFile, ChargingStation, PointState, StationState } from "./charging-shapes.ts";
/** A station that someone asks about, with what it says right now. */
export type ChargingFacts = ChargingStation & { state: StationState };
export type Charging = ReturnType<typeof chargingOf>;
type Host = {
  file: ChargingFile; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; dense: () => number;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  still: boolean; wake: () => void;
};
/** The shaders know the states by their place in this list. */
export const SAYS: StationState[] = ["idle", "free", "busy", "silent"];
/** From this far away a post is about a pixel wide, so it goes. Meters. */
const GONE = 420;

/** How wide the dot of a station is on the screen, in pixels. It holds a sign, so even the smallest is easy to see. */
const dotOf = (kw: number) => Math.min(30, 21 + Math.sqrt(kw) * 0.35);

/** The charging stations of a place, each post at its real spot. Their lights and dots show what `states` last heard. */
export function chargingOf({ file, ground, scene, uniforms, dense, spot, still, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; };
  scene.add(group);
  const uDense = { value: 1 }, uAsked = { value: 0 }, seat = new THREE.Object3D(), v = new THREE.Vector3(), { stations } = file;

  const posts = stations.flatMap((s, station) => s.posts.map((post) => {
    const [x, z] = spot(post.at), h = (post.facing * Math.PI) / 180, look = lookOf(post), many = Math.min(4, post.points.length), [w, d, tall] = look.size;
    // On a slope the plinth reaches down to the lowest corner.
    const y = Math.max(...[[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ground(x + (a * w) / 2, z + (b * d) / 2)));
    seat.position.set(x, y, z); seat.rotation.set(0, Math.atan2(Math.sin(h), -Math.cos(h)), 0); seat.updateMatrix();
    return { post, station, x, y, z, w, tall, many, look, matrix: seat.matrix.clone() };
  }));
  type Standing = (typeof posts)[number];
  // Lettering has soft edges. The canvas itself stays solid there, so the page never shines through.
  const solid = keep(new THREE.ShaderMaterial({ vertexShader: postVertex, fragmentShader: postFragment, uniforms: { ...uniforms, uWords: { value: keep(wordSheet()) } }, side: THREE.DoubleSide, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  // The stencil is the one of the other shadows, so ground that lies in two of them isn't darker.
  const dark = keep(new THREE.ShaderMaterial({ vertexShader: postShadowVertex, fragmentShader: postShadowFragment, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
  /** Shapes every post of one make. A make waits until someone comes near a post of it, because all of them at once hold up a phone while the map opens. */
  const madeOf = (of: Standing[]) => {
    const shape = keep(of[0].look.shape()), says = new THREE.InstancedBufferAttribute(new Float32Array(of.length * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(of.length * 3), 3);
    shape.setAttribute("aSays", says).setAttribute("aHow", how);
    const mesh = keep(new THREE.InstancedMesh(shape, solid, of.length)), shadow = keep(new THREE.InstancedMesh(shape, dark, of.length));
    shadow.instanceMatrix = mesh.instanceMatrix; mesh.renderOrder = 11; shadow.renderOrder = 6.1;
    for (const m of [mesh, shadow]) { m.frustumCulled = false; m.visible = false; group.add(m); }
    return { mesh, shadow, says, how };
  };
  const sets = [...new Set(posts.map((p) => p.look.key))].map((key) => ({ of: posts.filter((p) => p.look.key === key), made: null as ReturnType<typeof madeOf> | null }));

  /** A station's dot stands over the middle of its posts. */
  const middles = stations.map((_, i) => { const own = posts.filter((p) => p.station === i), n = own.length; return new THREE.Vector3(own.reduce((s, p) => s + p.x, 0) / n, Math.max(...own.map((p) => p.y + p.tall)) + 2.5, own.reduce((s, p) => s + p.z, 0) / n); });
  const dots = keep(dotsOf({ dots: stations.map((s, i) => ({ at: middles[i], wide: dotOf(Math.max(...pointsOf(s).map((p) => p.kw))), planned: false, says: 0 })), from: [25, 60], dense: uDense, asked: uAsked, show: { value: 0 } }));
  group.add(dots.points);

  let chosen: number | null = null, asked = false, states: ReadonlyMap<string, PointState> | null = null, filled = false;
  const eye = new THREE.Vector3(), facts = (i: number): ChargingFacts => ({ ...stations[i], state: stateOf(stations[i], states) });
  const says = (live?: string) => (states ? SAYS.indexOf({ free: "free", busy: "busy", off: "silent" }[states.get(live ?? "") ?? "off"] as StationState) : 0);
  /** Draws only the posts near the eye. At most one new make is shaped in a frame. */
  const fill = () => {
    let shaped = 0, later = false;
    for (const set of sets) {
      const near = set.of.map((p) => ({ p, far: Math.hypot(eye.x - p.x, eye.y - p.y, eye.z - p.z) })).filter(({ far }) => far <= GONE);
      if (!set.made && (!near.length || shaped++)) { later ||= near.length > 0; continue; }
      const { mesh, shadow, says: said, how } = (set.made ??= madeOf(set.of));
      let n = 0;
      for (const { p, far } of near) {
        const four = [0, 1, 2, 3].map((k) => says(p.post.points[k]?.live)) as [number, number, number, number];
        said.setXYZW(n, ...four); how.setXYZ(n, p.many, p.station === chosen ? 1 : 0, Math.min(1, (GONE - far) / 90)); mesh.setMatrixAt(n++, p.matrix);
      }
      mesh.count = shadow.count = n; mesh.visible = shadow.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = said.needsUpdate = how.needsUpdate = true;
    }
    filled = !later;
    if (later) wake();
  };
  const again = () => { filled = false; wake(); };
  return {
    get chosen() { return chosen === null ? null : stations[chosen].id; },
    get on() { return asked; },
    choose(id: string | null) { const i = stations.findIndex((s) => s.id === id); chosen = i < 0 ? null : i; dots.choose(i); again(); return chosen === null ? null : facts(chosen); },
    /** Puts a dot over each station, while people look at them. The chosen one is let go with them. */
    show(next: boolean) { asked = next; if (!asked && chosen !== null) this.choose(null); if (still) uAsked.value = Number(asked); wake(); },
    /** What each point last said, by its number, or null as long as nobody asked for live data. */
    hear(next: ReadonlyMap<string, PointState> | null) { states = next; stations.forEach((s, i) => dots.say(i, SAYS.indexOf(stateOf(s, states)))); again(); },
    all: () => stations.map((_, i) => facts(i)),
    step(dt: number, at: THREE.Vector3) {
      uDense.value = dense();
      uAsked.value += Math.sign(Number(asked) - uAsked.value) * Math.min(dt * 3, Math.abs(Number(asked) - uAsked.value)); dots.points.visible = uAsked.value > 0.01;
      if (!filled || eye.distanceToSquared(at) > 4) { eye.copy(at); fill(); }
    },
    /** The station at a spot on the screen, in pixels from the top left, and how far away it is. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): { id: string; far: number; /** What its dot stands for, when that is what is there. */ dot?: THREE.Vector3 } | null {
      // A dot lies over everything else, so a tap on it is meant for its station.
      const dot = dots.under(camera, [px, py, width, height]);
      if (dot) return { id: stations[dot.i].id, far: dot.far, dot: this.middle(stations[dot.i].id, camera.position)! };
      let best: { id: string; far: number } | null = null, near = 1;
      const per = height / (2 * Math.tan((camera.fov * Math.PI) / 360)), onScreen = (x: number, y: number, z: number) => { v.set(x, y, z).project(camera); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py] as const; };
      for (const { station, x, y, z, w, tall } of posts) {
        const far = camera.position.distanceTo(v.set(x, y + tall / 2, z)), top = onScreen(x, y + tall, z), foot = onScreen(x, y, z);
        // A post that is only a few pixels tall is too small to be meant.
        if (!top || !foot || (tall * per) / far < 14) continue;
        const dx = foot[0] - top[0], dy = foot[1] - top[1], t = Math.min(1, Math.max(0, -(top[0] * dx + top[1] * dy) / (dx * dx + dy * dy || 1))), off = Math.hypot(top[0] + dx * t, top[1] + dy * t) / ((w * 0.6 * per) / far + slack);
        if (off < near) { near = off; best = { id: stations[station].id, far }; }
      }
      return best;
    },
    /** The middle of a station's post, the one closest to a spot. */
    middle(id: string, near: THREE.Vector3) {
      const [post] = posts.filter((p) => stations[p.station].id === id).map((p) => new THREE.Vector3(p.x, p.y + p.tall * 0.55, p.z)).sort((a, b) => a.distanceTo(near) - b.distanceTo(near));
      return post ?? null;
    },
    /** For pictures and tests: where each post stands, and how many are drawn. */
    status: () => ({ posts: posts.map(({ station, x, y, z, look, many }) => ({ id: stations[station].id, x, y, z, look: look.key, many })), drawn: sets.reduce((n, s) => n + (s.made?.mesh.count ?? 0), 0) }),
    dispose() { group.removeFromParent(); for (const t of trash) t.dispose(); },
  };
}
