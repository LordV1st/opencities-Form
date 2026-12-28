import * as THREE from "three";
import { type Effects, rotorPace } from "./air.ts";
import { bladeShape, boxShape, capShape, dropShape, sizesOf, towerShape, type Turbine, type TurbineFile } from "./turbine-shapes.ts";
import { lampFragment, lampVertex, turbineFragment, turbineShadowFragment, turbineShadowVertex, turbineVertex } from "./turbine-shaders.ts";
import { dotsOf } from "./dots.ts";
import type { Ground } from "./hills.ts";

export type { Turbine, TurbineFile } from "./turbine-shapes.ts";
/** A turbine that someone asks about. `tip` is the highest point its blades reach, in meters. */
export type TurbineFacts = Turbine & { tip: number };
export type Turbines = ReturnType<typeof turbinesOf>;
type Host = {
  file: TurbineFile; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; scale: THREE.IUniform<number>; dense: () => number;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  still: boolean; wake: () => void;
};
type Standing = { turbine: Turbine; size: ReturnType<typeof sizesOf>; x: number; y: number; z: number; angle: number; /** The middle of its blades, turned into the wind. */ front: THREE.Matrix4 };

/** Unless someone knows better, the wind comes from the west-southwest, as on most days in Central Europe. */
const WIND = (240 * Math.PI) / 180, TILT = 0.07;
/** How fast a turbine turns into the wind, in radians a second. Real ones take minutes. */
const YAW = 0.12;

/** How wide the dot of a turbine is on the screen, in pixels, as for a solar plant of the same power. */
const dotOf = (kw: number) => Math.min(26, 9 + Math.sqrt(kw) * 0.26);

/** The wind turbines of a place, each at its real spot and size. They turn, and the ones that are only planned show on request. */
export function turbinesOf({ file, ground, scene, uniforms, scale, dense, spot, still, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; };
  scene.add(group);
  const uDense = { value: 1 }, uOn = { value: 1 }, seat = new THREE.Object3D(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  /** Where the wind comes from, where the turbines face by now, and the wind that someone measured. */
  let from = WIND, facing = WIND, wind: Effects["wind"] = null;
  const turnInto = (s: { x: number; y: number; z: number; turbine: Turbine; size: ReturnType<typeof sizesOf>; front: THREE.Matrix4 }) => {
    seat.position.set(s.x, s.y + s.turbine.hub, s.z); seat.rotation.set(-TILT, Math.atan2(Math.sin(facing), -Math.cos(facing)), 0, "YXZ"); seat.scale.setScalar(1); seat.updateMatrix();
    s.front.copy(seat.matrix).multiply(m.makeTranslation(0, 0, s.size.ahead));
  };
  const shapes = { tower: keep(towerShape()), blade: keep(bladeShape()), box: keep(boxShape()), cap: keep(capShape()), drop: keep(dropShape()) };

  const every: Standing[] = file.turbines.map((turbine, i) => {
    const [x, z] = spot(turbine.at), size = sizesOf(turbine), y = Math.min(ground(x, z), ...[0, 1, 2, 3].map((k) => ground(x + Math.cos((k * Math.PI) / 2) * size.foot, z + Math.sin((k * Math.PI) / 2) * size.foot)));
    const s = { turbine, size, x, y, z, angle: (i * 2.399) % (2 * Math.PI), front: new THREE.Matrix4() };
    turnInto(s);
    return s;
  });

  /** All parts of some turbines, with their shadows. */
  const park = (list: Standing[], planned: boolean) => {
    const uShow = { value: planned ? 0 : 1 }, whole = new THREE.Group(), paint = { ...uniforms, uScale: scale, uDense, uShow }, looks: THREE.InstancedBufferAttribute[] = [], leans: { foot: THREE.InstancedBufferAttribute; lean: THREE.InstancedBufferAttribute; of: Standing[] }[] = [];
    whole.visible = !planned;
    group.add(whole);
    const part = (shape: THREE.BufferGeometry, of: Standing[], defines: Record<string, number>) => {
      const g = keep(shape.clone()), own = (name: string, n: number, fill: (s: Standing) => number[]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(of.flatMap(fill)), n); g.setAttribute(name, a); return a; };
      const look = own("aLook", 4, ({ size, turbine }) => [size.drop ? 1 : 0, size.warns, 0, turbine.hub]);
      looks.push(look); look.setUsage(THREE.DynamicDrawUsage);
      if (defines.TOWER) own("aSize", 4, ({ size, turbine }) => [size.foot, size.neck, turbine.hub, size.concrete ? 1 : 0]);
      leans.push({ foot: own("aFoot", 3, ({ x, y, z }) => [x, y, z]), lean: own("aLean", 2, () => [0, 0]), of });
      const solid = new THREE.InstancedMesh(g, keep(new THREE.ShaderMaterial({ defines: { ...defines, ...(planned && { GHOST: 1 }) }, vertexShader: turbineVertex, fragmentShader: turbineFragment, uniforms: paint, transparent: planned, side: THREE.DoubleSide })), of.length);
      // The stencil is the one of the other shadows, so ground that lies in two of them isn't darker.
      const shadow = new THREE.InstancedMesh(g, keep(new THREE.ShaderMaterial({ defines, vertexShader: turbineShadowVertex, fragmentShader: turbineShadowFragment, uniforms: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp })), of.length);
      shadow.instanceMatrix = solid.instanceMatrix;
      solid.renderOrder = planned ? 12 : 11; shadow.renderOrder = 6.1;
      for (const mesh of [solid, shadow]) { mesh.frustumCulled = false; whole.add(mesh); }
      return solid;
    };
    const each = (mesh: THREE.InstancedMesh, of: Standing[], at: (s: Standing) => THREE.Matrix4) => { of.forEach((s, i) => mesh.setMatrixAt(i, at(s))); mesh.instanceMatrix.needsUpdate = true; };
    const boxes = list.filter((s) => !s.size.drop), drops = list.filter((s) => s.size.drop), sized = (x: number, y: number, z: number) => new THREE.Matrix4().makeScale(x, y, z);
    each(part(shapes.tower, list, { TOWER: 1 }), list, ({ x, y, z }) => m.makeTranslation(x, y, z));
    const house = boxes.length ? part(shapes.box, boxes, { HOUSE: 1 }) : null, cap = boxes.length ? part(shapes.cap, boxes, {}) : null, drop = drops.length ? part(shapes.drop, drops, {}) : null;
    /** Everything on top of the towers, facing the wind. */
    const turn = () => {
      if (house) each(house, boxes, ({ front, size }) => m.copy(front).multiply(new THREE.Matrix4().makeTranslation(0, 0, -size.ahead)).multiply(sized(size.high, size.high, size.long)));
      if (cap) each(cap, boxes, ({ front, size }) => m.copy(front).multiply(sized(size.cap, size.cap, size.cap)));
      if (drop) each(drop, drops, ({ front, size }) => m.copy(front).multiply(new THREE.Matrix4().makeTranslation(0, 0, -size.ahead)).multiply(sized(size.head, size.head, size.head)));
    };
    turn();
    const threes = list.flatMap((s) => [s, s, s]), blades = part(shapes.blade, threes, { BLADES: 1 });
    blades.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const turned = new THREE.Matrix4(), swing = () => {
      // Seen from the wind, every rotor turns clockwise.
      list.forEach(({ front, size, angle }, i) => { for (let k = 0; k < 3; k++) blades.setMatrixAt(i * 3 + k, m.copy(front).multiply(turned.makeRotationZ(-angle - (k * 2 * Math.PI) / 3)).multiply(turned.makeScale(size.wide, size.blade, size.wide))); });
      blades.instanceMatrix.needsUpdate = true;
    };
    swing();
    return {
      list, whole, uShow, swing, turn,
      /** Lays the shadows on the ground where the sun puts them now. */
      lay(sun: THREE.Vector3) {
        const flat = Math.max(0.08, sun.y);
        for (const { lean, of } of leans) {
          of.forEach(({ turbine, x, y, z }, i) => {
            const long = (turbine.hub * Math.hypot(sun.x, sun.z)) / flat, dx = -sun.x / Math.hypot(sun.x, sun.z), dz = -sun.z / Math.hypot(sun.x, sun.z), along = (ground(x + dx * long, z + dz * long) - y) / long, side = turbine.rotor / 2, across = (ground(x + dx * long - dz * side, z + dz * long + dx * side) - ground(x + dx * long + dz * side, z + dz * long - dx * side)) / (2 * side);
            lean.setXY(i, dx * along - dz * across, dz * along + dx * across);
          });
          lean.needsUpdate = true;
        }
      },
      mark(chosen: Turbine | null) { for (const [i, look] of looks.entries()) { leans[i].of.forEach((s, k) => look.setZ(k, s.turbine === chosen ? 1 : 0)); look.needsUpdate = true; } },
    };
  };
  const built = park(every.filter((s) => s.turbine.since), false), plan = every.filter((s) => !s.turbine.since), planned = plan.length ? park(plan, true) : null, parks = planned ? [built, planned] : [built];

  // Two red lights on the house, and more halfway up a very tall tower.
  const lit = built.list.filter((s) => s.size.warns).flatMap(({ x, y, z, turbine, size }) => { const top = y + turbine.hub + (size.drop ? size.head : size.high * 0.5) + 1, r = size.foot + 0.3; return [[x, top, z], ...(size.warns > 1 ? [0, 1, 2, 3].map((k) => [x + Math.cos((k * Math.PI) / 2) * r, y + turbine.hub * 0.52, z + Math.sin((k * Math.PI) / 2) * r]) : [])]; });
  const lamps = new THREE.Points(keep(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lit.flat(), 3))), keep(new THREE.ShaderMaterial({ vertexShader: lampVertex, fragmentShader: lampFragment, uniforms: { ...uniforms, uScale: scale, uDense, uOn }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  lamps.frustumCulled = false; lamps.renderOrder = 23;
  group.add(lamps);

  // A dot stands over the highest point of each one's blades.
  const uAsked = { value: 0 }, dots = keep(dotsOf({ dots: every.map(({ turbine, x, y, z }) => ({ at: new THREE.Vector3(x, y + turbine.hub + turbine.rotor / 2 + 12, z), wide: dotOf(turbine.kw), planned: !turbine.since })), from: [350, 800], dense: uDense, asked: uAsked, show: planned?.uShow ?? { value: 0 } }));
  group.add(dots.points);

  let chosen: Turbine | null = null, wanted = false, asked = false, time = 0;
  const sun = new THREE.Vector3(), here = () => (wanted ? every : built.list);
  /** Turns every turbine a little further into the wind, at most this far, in radians. */
  const face = (most: number) => {
    const left = Math.atan2(Math.sin(from - facing), Math.cos(from - facing));
    if (Math.abs(left) < 1e-4) return;
    facing += Math.sign(left) * Math.min(most, Math.abs(left));
    every.forEach(turnInto);
    for (const p of parks) { p.turn(); p.swing(); }
  };
  const facts = (t: Turbine): TurbineFacts => ({ ...t, tip: t.hub + t.rotor / 2 });
  return {
    get chosen() { return chosen; },
    choose(id: string | null) { chosen = every.find((s) => s.turbine.id === id)?.turbine ?? null; for (const p of parks) p.mark(chosen); dots.choose(every.findIndex((s) => s.turbine === chosen)); if (chosen && !chosen.since) this.plan(true); wake(); return chosen && facts(chosen); },
    /** Shows or hides the turbines that aren't built yet. */
    plan(show: boolean) { wanted = show && Boolean(planned); if (still && planned) planned.uShow.value = Number(wanted); if (!wanted && chosen && !chosen.since) this.choose(null); wake(); },
    get planned() { return wanted; },
    /** Turns them into the wind and lets them run as fast as it blows, in meters a second to the east and the south. Null is a usual breeze. */
    blow(next: Effects["wind"]) {
      wind = next;
      from = !wind ? WIND : Math.hypot(...wind) > 0.1 ? Math.atan2(-wind[0], wind[1]) : from;
      if (still || !time) face(2 * Math.PI);
      wake();
    },
    get facing() { return ((facing * 180) / Math.PI + 360) % 360; },
    /** Puts a dot over each turbine, while people look at them. The chosen one is let go with them. */
    show(next: boolean) { asked = next; if (!asked && chosen) this.choose(null); if (still) uAsked.value = Number(asked); wake(); },
    get on() { return asked; },
    all: () => every.map((s) => facts(s.turbine)),
    /** `flow` is the time for what turns and blinks, 0 while the city is held still, and `dt` the time for what fades. */
    step(dt: number, flow = dt) {
      uDense.value = dense(); time += flow;
      // One second on, half a second off, one second on, one and a half off. Since 2025 most in Germany stay dark until an aircraft comes near, which the map doesn't know.
      const beat = time % 4; uOn.value = flow === 0 || beat < 1 || (beat >= 1.5 && beat < 2.5) ? 1 : 0.06;
      lamps.visible = uniforms.uNight.value > 0.05;
      if (planned) { planned.uShow.value += Math.sign(Number(wanted) - planned.uShow.value) * Math.min(dt * 2.5, Math.abs(Number(wanted) - planned.uShow.value)); planned.whole.visible = planned.uShow.value > 0.01; }
      uAsked.value += Math.sign(Number(asked) - uAsked.value) * Math.min(dt * 3, Math.abs(Number(asked) - uAsked.value)); dots.points.visible = uAsked.value > 0.01;
      const moved = sun.distanceToSquared(uniforms.uSun.value) > 1e-6;
      if (moved) sun.copy(uniforms.uSun.value);
      if (flow) face(YAW * flow);
      const speed = wind && Math.hypot(...wind);
      for (const p of parks) {
        if (moved) p.lay(sun);
        if (!flow || !p.whole.visible) continue;
        for (const s of p.list) s.angle = (s.angle + flow * 2 * Math.PI * s.size.turns * (speed === null ? 1 : rotorPace(speed, s.turbine.hub))) % (2 * Math.PI);
        p.swing();
      }
    },
    /** The turbine at a spot on the screen, in pixels from the top left, and how far away it is. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): { id: string; far: number; /** What its dot stands for, when that is what is there. */ dot?: THREE.Vector3 } | null {
      // A dot lies over everything else, so a tap on it is meant for its turbine.
      const dot = dots.under(camera, [px, py, width, height]);
      if (dot) { const { turbine, x, y, z } = every[dot.i]; return { id: turbine.id, far: dot.far, dot: new THREE.Vector3(x, y + turbine.hub, z) }; }
      let best: { id: string; far: number } | null = null, near = 1;
      const per = height / (2 * Math.tan((camera.fov * Math.PI) / 360)), onScreen = (x: number, y: number, z: number) => { v.set(x, y, z).project(camera); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py] as const; };
      for (const { turbine, size, x, y, z } of here()) {
        const far = camera.position.distanceTo(v.set(x, y + turbine.hub, z)), top = onScreen(x, y + turbine.hub, z), foot = onScreen(x, y, z);
        if (!top) continue;
        // Anywhere between the blades counts while the rotor is small on the screen, and only its middle up close.
        let off = Math.hypot(...top) / (Math.min(34, (size.blade * per) / far) + slack);
        if (foot) { const dx = foot[0] - top[0], dy = foot[1] - top[1], t = Math.min(1, Math.max(0, -(top[0] * dx + top[1] * dy) / (dx * dx + dy * dy || 1))); off = Math.min(off, Math.hypot(top[0] + dx * t, top[1] + dy * t) / ((size.foot * per) / far + slack)); }
        if (off < near) { near = off; best = { id: turbine.id, far }; }
      }
      return best;
    },
    /** For pictures and tests: how fast a rotor turns, and where each one stands. */
    status: () => every.map(({ turbine, x, y, z, angle }) => ({ id: turbine.id, x, y, z, angle })),
    dispose() { group.removeFromParent(); for (const t of trash) t.dispose(); },
  };
}
