import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { MARK, markFragment, markVertex, planeFragment, planeVertex } from "./plane-shaders.ts";
import { planeShape, sizeOf, type PlaneKind } from "./plane-shapes.ts";

/** An aircraft in the sky, as it was heard last. */
export type Plane = {
  id: string; at: [lat: number, lon: number]; /** Meters above the sea. */ high: number;
  /** The compass direction in degrees that it flies in, how fast it goes and how fast it climbs, both in meters a second. */ way: number; speed: number; climb: number;
  /** When it was there, on the clock of this device, in milliseconds. */ since: number;
  kind: PlaneKind; /** What to write over it. */ name: string;
};
export type Planes = ReturnType<typeof planesOf>;
type Tag = { node: HTMLElement; at: THREE.Vector3; wide?: number; from?: number; fame?: number };
type Host = {
  scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; scale: THREE.IUniform<number>; /** Pixels of the screen for each pixel of the page. */ dense: () => number;
  ground: Ground; /** The zero of the map above the sea, and its highest ground above that, in meters. */ low: number; top: number;
  spot: (at: [lat: number, lon: number]) => [x: number, z: number]; still: boolean; wake: () => void;
  /** Writes a name on the map that people can tap, and takes it away again. */
  tag: (text: string, at: THREE.Vector3, tap: () => void) => Tag; untag: (tag: Tag) => void; tap: (id: string) => void;
};

/** On the map every aircraft is this much lower than in the sky, or an airliner would be out of the picture. */
const LOWER = 0.2;
/** An aircraft stays at least so many meters over the ground. One that lands sinks on until the next message, and would end up in the ground. */
const CLEAR = 10;
/** An aircraft flies on by itself for so many seconds, and no farther. By then someone should have heard it again. */
const ALONE = 120;
/** How long it takes to come back to where it really is after a new message, in seconds, and to appear. */
const CATCH = 1.6, GROW = 0.5;
/** Its trail shows where it was so many seconds ago. */
const TRAIL = 40;
/** Pixels of the page that each kind is at least long, so that people see it from any distance. */
const LEAST: Record<PlaneKind, number> = { wide: 56, four: 58, jet: 48, prop: 44, small: 38, light: 36, glider: 38, helicopter: 38, balloon: 30 };
/** The line down to the ground goes when an aircraft is so far away, in meters. */
const NEAR = [14_000, 26_000];
/** How many numbers one line or dot takes: where it starts and ends, its color, its width and what it is. */
const ROW = 12;
const GOLD = [1, 0.76, 0.12], WHITE = [1, 1, 1], RED = [1, 0.16, 0.1], GREEN = [0.15, 1, 0.4];

/** Where an aircraft is at a time, in meters east and south of the middle of the map and above the sea, if it went straight on since it was heard. */
export function onward({ way, speed, climb, since, high }: Plane, [x, z]: [number, number], now: number) {
  const seconds = Math.min(ALONE, Math.max(0, (now - since) / 1000)), far = speed * seconds, turn = (way * Math.PI) / 180;
  // Nobody knows when it stops to climb, so it does soon.
  return { x: x + Math.sin(turn) * far, z: z - Math.cos(turn) * far, high: high + climb * Math.min(seconds, 60) };
}

/** Aircraft over the city and around it. A page gives them again and again, and in between they fly on. */
export function planesOf({ scene, uniforms, scale, dense, ground, low, top, spot, still, wake, tag, untag, tap }: Host) {
  const group = new THREE.Group(), uTurn = { value: 0 }, uDense = { value: 1 };
  const [paint, gilt] = [0, 1].map((gold) => new THREE.ShaderMaterial({ vertexShader: planeVertex, fragmentShader: planeFragment, uniforms: { ...uniforms, uTurn, uGold: { value: gold } }, side: THREE.DoubleSide }));
  const shapes = new Map<PlaneKind, { g: THREE.BufferGeometry; size: ReturnType<typeof sizeOf> }>(), shapeOf = (kind: PlaneKind) => { let s = shapes.get(kind); if (!s) { const g = planeShape(kind); shapes.set(kind, (s = { g, size: sizeOf(g) })); } return s; };
  /** An aircraft on the map: `now` is where people see it, in its real height, and `rank` how much its name counts. */
  type Flying = { plane: Plane; base: [number, number]; mesh: THREE.Mesh; tag: Tag; rank: number; now: THREE.Vector3; grown: number };
  const all = new Map<string, Flying>();
  // Lines and dots. All of them are drawn at once, and there is room for more as soon as more aircraft come.
  const quad = new THREE.InstancedBufferGeometry(), inks = new THREE.ShaderMaterial({ vertexShader: markVertex, fragmentShader: markFragment, uniforms: { uScale: scale, uDense }, transparent: true, depthWrite: false, side: THREE.DoubleSide }), marks = new THREE.Mesh(quad, inks);
  quad.setAttribute("position", new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]);
  marks.frustumCulled = false; marks.renderOrder = 22;
  let rows = new THREE.InstancedInterleavedBuffer(new Float32Array(0), ROW), many = 0;
  const makeRoom = (need: number) => {
    if (need <= rows.count) return;
    quad.dispose(); rows = new THREE.InstancedInterleavedBuffer(new Float32Array(need * ROW), ROW).setUsage(THREE.DynamicDrawUsage) as typeof rows;
    for (const [name, size, first] of [["aFrom", 3, 0], ["aTo", 3, 3], ["aInk", 4, 6], ["aWide", 2, 10]] as const) quad.setAttribute(name, new THREE.InterleavedBufferAttribute(rows, size, first));
  };
  const add = (from: THREE.Vector3, to: THREE.Vector3, ink: readonly number[], see: number, wide: number, kind: number) => { if (see >= 0.01) rows.set([...from, ...to, ...ink, see, wide, kind], ROW * many++); };
  group.add(marks);
  scene.add(group);

  let chosen: string | null = null, /** How much of its height an aircraft has on the map. */ k = LOWER, time = 0, /** When everything was last where `onward` says, apart from what it still has to catch up. */ last = Date.now();
  /** How many meters over the zero of the map one is drawn that is so high over the sea, with this `share` of its height. Low ones stay over the hills. */
  const over = ({ x, y: high, z }: THREE.Vector3, share = k) => Math.max(ground(x, z) + CLEAR, top * (1 - share) + (high - low) * share);
  const shouldBe = ({ plane, base }: Flying, now: number) => { const { x, z, high } = onward(plane, base, now); return new THREE.Vector3(x, high, z); };
  const drop = (id: string) => { const f = all.get(id)!; f.mesh.removeFromParent(); untag(f.tag); all.delete(id); };
  const v = new THREE.Vector3(), end = new THREE.Vector3();
  return {
    get chosen() { return chosen; },
    /** Lets an aircraft stand out, by its id, and gives the id. With null it is let go. */
    choose<T extends string | null>(id: T): T { chosen = id; wake(); return id; },
    /** Takes a new list of aircraft, the most important first. Those that are there already fly on from where people see them. It says whether the chosen one is gone. */
    set(list: Plane[]) {
      const kinds = new Map(list.map((p) => [p.id, p.kind]));
      for (const [id, f] of all) if (kinds.get(id) !== f.plane.kind) drop(id);
      list.forEach((plane, i) => {
        const f = all.get(plane.id), given = { plane, base: spot(plane.at), rank: 97 - i / 100 };
        if (f) { Object.assign(f, given); if (f.tag.node.textContent !== plane.name) { f.tag.node.textContent = plane.name; f.tag.wide = 0; } }
        else {
          const mesh = new THREE.Mesh(shapeOf(plane.kind).g, paint), at = new THREE.Vector3(), made: Flying = { ...given, mesh, tag: Object.assign(tag(plane.name, at, () => tap(plane.id)), { from: 150_000 }), now: new THREE.Vector3(), grown: still ? 1 : 0 };
          mesh.renderOrder = 11; mesh.frustumCulled = false; mesh.rotation.order = "YXZ"; group.add(mesh); all.set(plane.id, made);
          made.now.copy(shouldBe(made, last));
        }
      });
      makeRoom(all.size * 6);
      const lost = chosen !== null && !all.has(chosen);
      if (lost) chosen = null;
      wake();
      return lost;
    },
    /** Puts every aircraft where it should be, at once and at the right height, because the view jumps too. `walks` is that of `step`. */
    jump(walks: boolean) { k = walks ? 1 : LOWER; last = Date.now(); for (const f of all.values()) f.now.copy(shouldBe(f, last)); },
    /** `flow` is 0 while someone holds the city still, and then the aircraft wait too. For people who asked for less motion they only move on when the picture is drawn anew. `walks` says that people look up from the ground, where each stands at its real height. */
    step(dt: number, flow: number, camera: THREE.Camera, walks: boolean, aboard?: string) {
      const now = Date.now(), ease = still ? 1 : 1 - Math.exp(-dt / CATCH);
      k += ((walks ? 1 : LOWER) - k) * (still ? 1 : 1 - Math.exp(-dt * 2));
      time += flow; uTurn.value = (time * 9) % (2 * Math.PI); uDense.value = dense(); many = 0;
      const night = Number(uniforms.uNight.value), blink = time % 1.4 < 0.12 ? 1 : 0;
      for (const [id, f] of all) {
        const { plane: { kind, way, speed, climb }, mesh, now: at } = f, { size } = shapeOf(kind), turn = (way * Math.PI) / 180, pitch = speed > 20 ? Math.atan2(climb, speed) : 0, gold = id === chosen;
        // How far it was from where it should have been shrinks a little each time, whether a message or a pause made it so.
        if (flow > 0 || still) at.sub(shouldBe(f, last)).multiplyScalar(1 - ease).add(shouldBe(f, now));
        f.grown = Math.min(1, f.grown + dt / GROW);
        mesh.position.set(at.x, over(at), at.z);
        mesh.visible = id !== aboard;
        if (!mesh.visible) continue;
        const away = camera.position.distanceTo(mesh.position), big = aboard ? 1 : Math.max(1, (LEAST[kind] * uDense.value * away) / (scale.value * size.long)) * (gold ? 1.3 : 1) * (0.05 + 0.95 * f.grown);
        mesh.material = gold ? gilt : paint; f.tag.fame = gold ? 98 : f.rank;
        mesh.scale.setScalar(big); mesh.rotation.set(pitch, -turn, 0); mesh.updateMatrixWorld();
        // From the cabin there are no enlarged targets, trails or other map markings.
        if (aboard) continue;
        f.tag.at.copy(mesh.position).y += size.top * big + away * 0.004;
        const ink = gold ? GOLD : WHITE;
        // What floats has no trail.
        if (kind !== "balloon") { end.set(at.x - Math.sin(turn) * speed * TRAIL, at.y - climb * TRAIL, at.z + Math.cos(turn) * speed * TRAIL); end.y = over(end); add(v.set(0, 0, size.tail * 0.8).applyMatrix4(mesh.matrixWorld), end, ink, (gold ? 0.95 : 0.6) * f.grown, gold ? 4 : 3, MARK.trail); }
        // On the map, a line shows which spot of the ground it is over.
        const stands = f.grown * (1 - THREE.MathUtils.smoothstep(away, NEAR[0], NEAR[1])) * (1 - THREE.MathUtils.smoothstep(k, LOWER, 0.5));
        end.set(at.x, ground(at.x, at.z), at.z);
        add(mesh.position, end, ink, 0.55 * stands, 1.4, MARK.line); add(end, end, ink, 0.9 * stands, 9, MARK.dot);
        // Red on the left, green on the right, and a white flash.
        if (night > 0.05) for (const [x, color, see] of [[-size.tip, RED, 1], [size.tip, GREEN, 1], [0, WHITE, blink]] as const) { v.set(x, 0, x ? 0 : size.tail).applyMatrix4(mesh.matrixWorld); add(v, v, color, see * night, 9, MARK.dot); }
      }
      quad.instanceCount = many; marks.visible = many > 0;
      rows.needsUpdate = many > 0;
      last = now;
    },
    /** The aircraft at a spot on the screen, in pixels from the top left, and how far away it is. One that a tap misses by less than `slack` pixels counts too. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): { id: string; far: number } | null {
      let best: { id: string; far: number } | null = null, least = slack;
      for (const [id, { mesh, plane: { kind } }] of all) {
        v.copy(mesh.position).project(camera);
        // Behind the camera, and not only farther away than the city goes.
        if (v.z > 1 && end.copy(mesh.position).applyMatrix4(camera.matrixWorldInverse).z > 0) continue;
        const far = camera.position.distanceTo(mesh.position), half = (shapeOf(kind).size.long * mesh.scale.x * height) / (4 * Math.tan((camera.fov * Math.PI) / 360) * far), off = Math.hypot((v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py) - half * 0.8;
        if (off < least) { least = off; best = { id, far }; }
      }
      return best;
    },
    /** The same smoothed track as the model, always at full height above the map datum. */
    eye(id: string, into: THREE.Vector3) {
      const f = all.get(id);
      if (!f) return false;
      into.copy(f.now).y = over(f.now, 1);
      return true;
    },
    /** Where the chosen one is drawn, or null. */
    where: () => { const f = chosen !== null && all.get(chosen); return f ? { x: f.now.x, z: f.now.z } : null; },
    /** Where each is drawn, in meters from the middle and over the zero of the map. `marks` counts the lines and dots. */
    status: () => ({ chosen, marks: many, all: [...all].map(([id, { now }]) => ({ id, x: now.x, y: over(now), z: now.z })) }),
    dispose() { for (const id of [...all.keys()]) drop(id); group.removeFromParent(); for (const { g } of shapes.values()) g.dispose(); quad.dispose(); for (const m of [paint, gilt, inks]) m.dispose(); },
  };
}
