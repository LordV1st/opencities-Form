import * as THREE from "three";
import type { Model } from "./car-shapes.ts";
import { Coachwork } from "./coachwork.ts";
import { beamFragment, beamVertex, glowFragment, glowVertex, underFragment, underVertex, vehicleFragment, vehicleVertex } from "./vehicle-shaders.ts";

/** One vehicle on the street, in the scene's meters. `x`, `y` and `z` are the street below its middle. */
export type Pose = {
  x: number; y: number; z: number; turn: number; pitch: number;
  /** How much larger than life it is, on a map that shows it from far away. */ size: number;
  /** Its paint. For a bus, the row of its text and its livery. */ tint: readonly [number, number, number];
  /** How far the wheels have turned, in radians, and the steering. */ roll: number; steer: number;
  /** 1 while it brakes, and -1 when it is parked: nobody is inside and its lamps are off. */ brake: number; door: number; /** -1 is right, 1 left, and 2 both. */ blink: number;
  /** A number of its own between 0 and 1, and how much of it shows. */ seed: number; show: number;
};
type Shaped = Pick<Model, "long" | "wide" | "tall" | "tail" | "wheel" | "room" | "shape"> & { /** It isn't a vehicle, so from far away it keeps its own plainest shape. */ thing?: true };
/** Pixels a car of 4.5 meters needs on the screen for each shape, from the most detailed to the plainest. */
const PIXELS = [150, 42, 13], /** At most this many of each kind in each shape. */ MOST = [14, 120, 420, 1200], GONE = 1.6;

/** A handful of flat sides, for a vehicle that is a few pixels long. */
function speck({ long, wide, tall }: Shaped) {
  const k = new Coachwork(0), f = long / 2, box = tall > 2.2, y = box ? tall : 0.98, [a, b] = [f * 0.42, -f * 0.86];
  k.paint("#ffffff", "paint");
  for (const e of [1, -1]) k.flat([e * wide, 0.25, -f], [e * wide, 0.25, f], [e * wide, y, f], [e * wide, y, -f], [e, 0, 0]);
  k.flat([-wide, 0.3, f], [wide, 0.3, f], [wide, y * 0.92, f], [-wide, y * 0.92, f], [0, 0, 1]).flat([-wide, 0.3, -f], [wide, 0.3, -f], [wide, y, -f], [-wide, y, -f], [0, 0, -1]).flat([-wide, y, -f], [wide, y, -f], [wide, y, f], [-wide, y, f], [0, 1, 0]);
  if (!box) {
    const w = wide * 0.76, t = tall - 0.02;
    k.flat([-w, t, b * 0.86], [w, t, b * 0.86], [w, t, a * 0.3], [-w, t, a * 0.3], [0, 1, 0]).paint("#20272c", "lens");
    k.flat([-wide * 0.9, y, a + 0.35], [wide * 0.9, y, a + 0.35], [w, t, a * 0.3], [-w, t, a * 0.3], [0, 1, 1]).flat([-wide * 0.9, y, b], [wide * 0.9, y, b], [w, t, b * 0.86], [-w, t, b * 0.86], [0, 1, -1]);
    for (const e of [1, -1]) k.flat([e * wide * 0.95, y, b], [e * wide * 0.95, y, a + 0.35], [e * w, t, a * 0.3], [e * w, t, b * 0.86], [e, 0.3, 0]);
  } else { k.paint("#20272c", "lens").flat([-wide * 0.9, tall * 0.52, f + 0.02], [wide * 0.9, tall * 0.52, f + 0.02], [wide * 0.86, tall * 0.8, f + 0.02], [-wide * 0.86, tall * 0.8, f + 0.02], [0, 0, 1]); }
  for (const e of [1, -1]) { k.paint("#e8ebec", "head").flat([e * wide * 0.55, 0.55, f + 0.03], [e * wide * 0.95, 0.55, f + 0.03], [e * wide * 0.95, 0.8, f + 0.03], [e * wide * 0.55, 0.8, f + 0.03], [0, 0, 1]); k.paint("#8f1712", "tail").flat([e * wide * 0.55, 0.65, -f - 0.03], [e * wide * 0.95, 0.65, -f - 0.03], [e * wide * 0.95, 0.9, -f - 0.03], [e * wide * 0.55, 0.9, -f - 0.03], [0, 0, -1]); }
  return k;
}

type Host = {
  group: THREE.Object3D; /** The city's light, haze, weather and shadows. */ uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>;
  /** How many of each kind there can be. */ counts: number[]; /** A phone shows less detail. */ small: boolean;
  /** How many shadows there can be, also under the plainest shape. Without it, only the more detailed ones have a shadow. */ shades?: number;
  /** The texts that a bus shows, and how they are laid out. */ words?: { uText: THREE.IUniform<THREE.Texture>; uGrid: THREE.IUniform<THREE.Vector2> };
};
/** Four small squares, one for each lamp. */
function lampSquares() {
  const at: number[] = [], which: number[] = [], index: number[] = [];
  for (const y of [1, -1]) for (const x of [1, -1]) { const n = at.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(a, b, 0); which.push(x, y); } index.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("aLamp", new THREE.Float32BufferAttribute(which, 2)).setIndex(index);
}
/** Draws many vehicles of a few kinds. Each frame they are put in again, and each gets the shape that fits its size on the screen. */
export function fleetOf(models: Shaped[], { group, uniforms, defines, counts, small, shades, words }: Host) {
  const blink = { value: 0 }, trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; }, seat = new THREE.Object3D();
  const paints = models.map(({ room: r }) => keep(new THREE.ShaderMaterial({
    vertexShader: vehicleVertex, fragmentShader: vehicleFragment, defines: { ...defines, ...(words ? { WORDS: 1 } : {}) }, side: THREE.DoubleSide,
    uniforms: { ...uniforms, ...words, uBlink: blink, uRoom: { value: new THREE.Vector4(r.half, r.low, r.high, r.back) }, uSeats: { value: new THREE.Vector4(...r.seats, r.front) } },
  })));
  const changing = (n: number, size: number) => new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
  /** Sends only the part of a list that is used. */
  const send = (a: THREE.BufferAttribute, n: number) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
  type Copies = { mesh: THREE.InstancedMesh; tint: THREE.InstancedBufferAttribute; drive: THREE.InstancedBufferAttribute; self: THREE.InstancedBufferAttribute; most: number };
  const shapes: (Copies | null)[][] = models.map(() => [null, null, null, null]), wanted = new Set<string>();
  /** `level` is 0 for the most detailed shape and 3 for the plainest. */
  const make = (kind: number, level: number): Copies => {
    const most = Math.max(1, Math.min(MOST[level], counts[kind])), shape = keep((level === 3 && !models[kind].thing ? speck(models[kind]) : models[kind].shape(Math.max(0, 2 - level) as 0 | 1 | 2)).build()), tint = changing(most, 3), drive = changing(most, 4), self = changing(most, 3);
    shape.setAttribute("aTint", tint).setAttribute("aDrive", drive).setAttribute("aSelf", self);
    const mesh = keep(new THREE.InstancedMesh(shape, paints[kind], most));
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.renderOrder = 12;
    group.add(mesh);
    return (shapes[kind][level] = { mesh, tint, drive, self, most });
  };
  models.forEach((_, i) => { if (counts[i]) make(i, 3); });
  const total = Math.max(1, counts.reduce((a, b) => a + b, 0)), flat = (geometry: THREE.BufferGeometry, material: THREE.ShaderMaterialParameters, order: number, most = Math.min(total, 700)) => {
    const boxes = changing(most, 4), mesh = keep(new THREE.InstancedMesh(keep(geometry).setAttribute("aBox", boxes), keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, ...material })), most));
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; mesh.renderOrder = order;
    group.add(mesh);
    return { mesh, boxes, most, put(m: THREE.Matrix4, a: number, b: number, c: number, d: number) { if (mesh.count >= most) return; boxes.setXYZW(mesh.count, a, b, c, d); mesh.setMatrixAt(mesh.count++, m); } };
  };
  const under = flat(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), { vertexShader: underVertex, fragmentShader: underFragment, uniforms, defines, side: THREE.DoubleSide }, 10, shades && Math.min(total, shades));
  const beam = flat(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateX(Math.PI / 2).scale(-1, 1, 1), { vertexShader: beamVertex, fragmentShader: beamFragment, uniforms, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, 11);
  const tails = changing(total, 3), glow = flat(lampSquares().setAttribute("aTail", tails), { vertexShader: glowVertex, fragmentShader: glowFragment, uniforms, blending: THREE.AdditiveBlending, polygonOffset: false }, 13, total);
  const eye = new THREE.Vector3(), ahead = new THREE.Vector3();
  let scale = 1, sharp = 1, time = 0;
  return {
    /** Starts a new picture, seen from `from` toward `to`. `pixels` is how large one meter is on the screen from one meter away. */
    begin(from: THREE.Vector3, to: THREE.Vector3, pixels: number, dt: number, everywhere = false) {
      eye.copy(from); ahead.copy(to).sub(from).normalize(); if (everywhere) ahead.set(0, 0, 0);
      scale = pixels; sharp = small ? 0.55 : 1; time = (time + dt) % 60; blink.value = time * 1.5 % 1 < 0.5 ? 1 : 0;
      for (const s of shapes) for (const c of s) if (c) c.mesh.count = 0;
      under.mesh.count = beam.mesh.count = glow.mesh.count = 0;
    },
    put(kind: number, p: Pose, /** A trailer has no lamps in front. */ lamps = true, /** The most detailed shape it may have: 0 for all of it. */ from = 0, /** What hangs in the air or on something else throws no shadow of its own. */ shade = true) {
      if (p.show <= 0.01) return;
      const m = models[kind], dx = p.x - eye.x, dy = p.y - eye.y, dz = p.z - eye.z, far = Math.max(2, Math.hypot(dx, dy, dz) - (m.long / 2) * p.size), wide = (4.5 * p.size * scale) / far;
      if (wide < GONE || (far > 40 && dx * ahead.x + dy * ahead.y + dz * ahead.z < 0)) return;
      let level = Math.max(from, wide * sharp > PIXELS[0] ? 0 : wide * sharp > PIXELS[1] ? 1 : wide * sharp > PIXELS[2] ? 2 : 3);
      // A shape that isn't there yet is made soon, and a plainer one stands in for it.
      while (level < 3) { const c = shapes[kind][level]; if (c && c.mesh.count < c.most) break; if (!c) wanted.add(`${kind},${level}`); level++; }
      const c = shapes[kind][level];
      if (!c || c.mesh.count >= c.most) return;
      const i = c.mesh.count++;
      seat.position.set(p.x, p.y + 0.02, p.z); seat.rotation.set(p.pitch, p.turn, 0, "YXZ"); seat.scale.setScalar(p.size); seat.updateMatrix();
      c.mesh.setMatrixAt(i, seat.matrix); c.tint.setXYZ(i, ...p.tint); c.drive.setXYZW(i, p.roll, p.steer, p.brake, p.door); c.self.setXYZ(i, p.seed, p.show, p.blink);
      // Nobody is in a parked car, so its lamps are off.
      const night = p.brake >= 0 && uniforms.uNight.value > 0.05;
      if (night) { tails.setXYZ(glow.mesh.count, ...(m.tail ?? [m.wide * 0.76, m.tall > 2.2 ? 1.05 : 0.86, m.long / 2] as const)); glow.put(seat.matrix, m.wide, m.long / 2, lamps ? 1 : 0, p.show + (p.brake > 0.5 ? 2 : 0)); }
      if (!shade || (level > 2 && !shades)) return;
      seat.position.y = p.y + 0.06; seat.scale.setScalar(1); seat.updateMatrix();
      under.put(seat.matrix, m.wide * p.size, (m.long / 2) * p.size, m.tall * p.size, p.show);
      if (!lamps || !night) return;
      const f = (m.long / 2) * p.size;
      seat.position.set(p.x + Math.sin(p.turn) * f, p.y + 0.1 - Math.sin(p.pitch) * f, p.z + Math.cos(p.turn) * f); seat.scale.set(9 * p.size, 1, 26 * p.size);
      // A little uphill, or a bend in the road hides the far end.
      seat.rotation.x = p.pitch - 0.02; seat.updateMatrix();
      beam.put(seat.matrix, 0, 0, 0, p.show);
    },
    /** Shows what was put in. At most one new shape is made for each picture, so nothing stutters. */
    end() {
      for (const s of shapes) for (const c of s) if (c) { const n = c.mesh.count; c.mesh.visible = n > 0; if (n) { send(c.mesh.instanceMatrix, n); send(c.tint, n); send(c.drive, n); send(c.self, n); } }
      for (const g of [under, beam, glow]) { const n = g.mesh.count; g.mesh.visible = n > 0; if (n) { send(g.mesh.instanceMatrix, n); send(g.boxes, n); if (g === glow) send(tails, n); } }
      // The plainest one first, because it is the quickest.
      const next = [...wanted].sort((a, b) => Number(b.split(",")[1]) - Number(a.split(",")[1]))[0];
      wanted.clear();
      if (next) { const [kind, level] = next.split(",").map(Number); make(kind, level); }
      return Boolean(next);
    },
    /** How many vehicles were drawn in each shape, for tests and measurements. */
    drawn: () => shapes.map((s) => s.map((c) => c?.mesh.count ?? 0)),
    dispose() { for (const t of trash) t.dispose(); group.removeFromParent(); },
  };
}
export type Fleet = ReturnType<typeof fleetOf>;
