import * as THREE from "three";
import { type Effects, rotorPace } from "./air.ts";
import { BLADE_WIDE, bladeShape, boxShape, capShape, dropShape, latticeShape, PAINT, quarters, radiusAt, type Size, sizesOf, towerShape, type Turbine, type TurbineFile } from "./turbine-shapes.ts";
import { DOOR, houseShape, rotorShape, towerShape as closeTowerShape, wordSheet } from "./turbine-models.ts";
import { closeFragment, closeVertex, lampFragment, lampVertex, turbineFragment, turbineShadowFragment, turbineShadowVertex, turbineVertex } from "./turbine-shaders.ts";
import { dotsOf, PLANNED, type Hit } from "./dots.ts";
import type { Ground } from "./hills.ts";
import { SOFT_EDGES } from "./soft-edges.ts";

export type { Turbine, TurbineFile } from "./turbine-shapes.ts";
/** A turbine that someone asks about, in meters: `tip` is the highest point its blades reach, `house` how long the house behind them is, and `foot` how far its tower reaches from its middle on the ground. */
export type TurbineFacts = Turbine & { tip: number; house: number; foot: number };
export type Turbines = ReturnType<typeof turbinesOf>;
type Host = {
  file: TurbineFile; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; scale: THREE.IUniform<number>; dense: () => number;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  still: boolean; wake: () => void;
};
type Standing = { turbine: Turbine; size: Size; x: number; y: number; z: number; angle: number; /** The middle of its house over the tower, turned into the wind. */ house: THREE.Matrix4; /** The middle of its blades, which look up a little. */ front: THREE.Matrix4; /** Someone is close enough to see it as its maker built it. */ close: boolean; /** Whether people want to see it, and how much of it shows by now, from 0 to 1. */ wanted: boolean; shows: number };

/** Unless someone knows better, the wind comes from the west-southwest, as on most days in Central Europe. */
const WIND = (240 * Math.PI) / 180, TILT = 0.07;
/** How fast a turbine turns into the wind, in radians a second. Real ones take minutes. */
const YAW = 0.12;
/** From here on a turbine shows every part, in meters. It goes back to its plain shape a little farther away. */
const CLOSE = 1000;
/** How much of a planned turbine shows that has no permit so far. One with a permit shows fully. */
const FAINT = 0.5;
const open = ({ since, permit }: Turbine) => !since && !permit, fullOf = (t: Turbine) => (open(t) ? FAINT : 1);
/** The color of the ring over such a one. */
const OPEN = "#3385e0";
/** The chosen one is golden, until someone comes so close that its own colors matter more, in meters. */
const GOLD = [90, 240] as const;

/** How wide the dot of a turbine is on the screen, in pixels, as for a solar plant of the same power. */
const dotOf = (kw: number) => Math.min(26, 9 + Math.sqrt(kw) * 0.26);

/** The wind turbines of a place, each at its real spot and size. They turn, and the ones that are only planned show on request. */
export function turbinesOf({ file, ground, scene, uniforms, scale, dense, spot, still, wake }: Host) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; };
  scene.add(group);
  const uDense = { value: 1 }, uOn = { value: 1 }, uGold = { value: 1 }, m = new THREE.Matrix4(), v = new THREE.Vector3(), leaned = new THREE.Matrix4().makeRotationX(-TILT);
  /** Where the wind comes from, where the turbines face by now, and the wind that someone measured. */
  let from = WIND, facing = WIND, wind: Effects["wind"] = null;
  /** How far away a turbine is, from the closest spot of its tower. */
  const farFrom = (eye: THREE.Vector3, { x, y, z, turbine: { hub } }: Standing) => Math.hypot(eye.x - x, eye.z - z, eye.y - Math.min(y + hub, Math.max(y, eye.y)));
  const turnInto = (s: Pick<Standing, "x" | "y" | "z" | "turbine" | "size" | "house" | "front">) => {
    s.house.makeRotationY(Math.atan2(Math.sin(facing), -Math.cos(facing))).setPosition(s.x, s.y + s.turbine.hub, s.z);
    s.front.copy(s.house).multiply(m.makeTranslation(0, 0, s.size.ahead)).multiply(leaned);
  };
  const shapes = { tower: keep(towerShape()), blade: keep(bladeShape()), box: keep(boxShape()), cap: keep(capShape()), drop: keep(dropShape()) };

  const every: Standing[] = file.turbines.map((turbine, i) => {
    const [x, z] = spot(turbine.at), size = sizesOf(turbine), y = Math.min(ground(x, z), ...[0, 1, 2, 3].map((k) => ground(x + Math.cos((k * Math.PI) / 2) * size.foot, z + Math.sin((k * Math.PI) / 2) * size.foot)));
    const s = { turbine, size, x, y, z, angle: (i * 2.399) % (2 * Math.PI), house: new THREE.Matrix4(), front: new THREE.Matrix4(), close: false, wanted: Boolean(turbine.since), shows: Number(Boolean(turbine.since)) };
    turnInto(s);
    return s;
  });

  // The shadows leave out what a turbine itself covers, so its foot never lies in its own.
  const words = keep(wordSheet()), covers = { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp };
  /** All parts of some turbines, with their shadows. */
  const park = (list: Standing[], planned: boolean) => {
    const whole = new THREE.Group(), paint = { ...uniforms, uScale: scale, uDense, uGold }, parts: { look: THREE.InstancedBufferAttribute; lean: THREE.InstancedBufferAttribute; of: Standing[]; /** It looks the same up close, so it stays. */ stays: boolean }[] = [];
    whole.visible = !planned;
    group.add(whole);
    const part = (shape: THREE.BufferGeometry, of: Standing[], defines: Record<string, number>) => {
      const g = keep(shape.clone()), own = (name: string, n: number, fill: (s: Standing) => number[]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(of.flatMap(fill)), n); g.setAttribute(name, a); return a; };
      const look = own("aLook", 4, ({ turbine, size, shows }) => [Number(defines.TOWER ? size.green : size.red), size.warns, 0, shows * fullOf(turbine)]).setUsage(THREE.DynamicDrawUsage);
      if (defines.TOWER) { own("aSize", 4, ({ size }) => [size.foot, size.neck, size.hub, size.flare]); own("aBase", 3, ({ size }) => [size.share, size.waist, Number(size.skin === 1)]); }
      own("aFoot", 3, ({ x, y, z }) => [x, y, z]);
      parts.push({ look, lean: own("aLean", 2, () => [0, 0]), of, stays: Boolean(defines.BARS) });
      const solid = new THREE.InstancedMesh(g, keep(new THREE.ShaderMaterial({ defines: { ...defines, ...(planned && { GHOST: "0.25" }) }, vertexShader: turbineVertex, fragmentShader: turbineFragment, uniforms: paint, transparent: planned, side: THREE.DoubleSide, ...covers })), of.length);
      // The stencil is the one of the other shadows, so ground that lies in two of them isn't darker.
      const shadow = new THREE.InstancedMesh(g, keep(new THREE.ShaderMaterial({ defines, vertexShader: turbineShadowVertex, fragmentShader: turbineShadowFragment, uniforms: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp })), of.length);
      shadow.instanceMatrix = solid.instanceMatrix;
      solid.renderOrder = planned ? 12 : 11; shadow.renderOrder = 6.1;
      for (const mesh of [solid, shadow]) { mesh.frustumCulled = false; whole.add(mesh); }
      return solid;
    };
    const each = (mesh: THREE.InstancedMesh, of: Standing[], at: (s: Standing) => THREE.Matrix4) => { of.forEach((s, i) => mesh.setMatrixAt(i, at(s))); mesh.instanceMatrix.needsUpdate = true; };
    const boxes = list.filter((s) => !s.size.drop), drops = list.filter((s) => s.size.drop), pipes = list.filter((s) => !s.size.lattice), sized = (x: number, y: number, z: number) => new THREE.Matrix4().makeScale(x, y, z), moved = (y: number, z: number) => new THREE.Matrix4().makeTranslation(0, y, z), standing = ({ x, y, z }: Standing) => m.makeTranslation(x, y, z);
    if (pipes.length) each(part(shapes.tower, pipes, { TOWER: 1 }), pipes, standing);
    // Every tower of struts has its own shape, which is the same from close and from far away.
    for (const s of list) if (s.size.lattice) { const shape = latticeShape(s.size.foot, s.size.neck, s.size.hub + s.size.low - 1.05); each(part(shape, [s], { BARS: 1 }), [s], standing); shape.dispose(); }
    const house = boxes.length ? part(shapes.box, boxes, { HOUSE: 1 }) : null, cap = boxes.length ? part(shapes.cap, boxes, {}) : null, drop = drops.length ? part(shapes.drop, drops, { DROP: 1 }) : null;
    /** Everything on top of the towers, facing the wind. The plain shapes are stretched to the size of each type. */
    const turn = () => {
      if (house) each(house, boxes, ({ house: at, size: { back, front, wide, low, high } }) => m.copy(at).multiply(moved((low + high) / 2, front - 0.281 * (front - back))).multiply(sized(wide, high - low, front - back)));
      if (cap) each(cap, boxes, ({ front, size }) => m.copy(front).multiply(sized(size.thick, size.thick, size.nose / 1.1)));
      if (drop) each(drop, drops, ({ house: at, size: { back, front, thick } }) => { const long = (front - back) / 3.5; return m.copy(at).multiply(moved(0, back + 1.55 * long)).multiply(sized(thick, thick, long)); });
    };
    turn();
    const threes = list.flatMap((s) => [s, s, s]), blades = part(shapes.blade, threes, { BLADES: 1 });
    blades.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const turned = new THREE.Matrix4(), swing = () => {
      // Seen from the wind, every rotor turns clockwise.
      list.forEach(({ front, size, angle }, i) => { for (let k = 0; k < 3; k++) blades.setMatrixAt(i * 3 + k, m.copy(front).multiply(turned.makeRotationZ(-angle - (k * 2 * Math.PI) / 3)).multiply(turned.makeScale(size.chord / BLADE_WIDE, size.blade, size.chord / BLADE_WIDE))); });
      blades.instanceMatrix.needsUpdate = true;
    };
    swing();

    // Turbines of one type and height share their detailed shapes.
    const paper = { ...paint, uWords: { value: words }, uOn }, near = (print: boolean) => keep(new THREE.ShaderMaterial({ defines: { ...(print && { PRINT: 1 }), ...(planned && { GHOST: "0.45" }) }, vertexShader: closeVertex, fragmentShader: closeFragment, uniforms: paper, transparent: planned, side: THREE.DoubleSide, ...covers, ...(print && !planned && SOFT_EDGES) })), bare = near(false), printed = near(true);
    const keyOf = ({ turbine: { model, hub, rotor } }: Standing) => [model, hub, rotor].join();
    const sets = [...new Set(list.map(keyOf))].map((key) => ({ of: list.filter((s) => keyOf(s) === key), made: null as ReturnType<typeof madeOf> | null }));
    const madeOf = (of: Standing[]) => {
      const { size } = of[0], look = new THREE.InstancedBufferAttribute(new Float32Array(of.length * 4), 4);
      const [tower, house, rotor] = ([[closeTowerShape, bare], [houseShape, printed], [rotorShape, bare]] as const).map(([shape, material]) => {
        const mesh = keep(new THREE.InstancedMesh(keep(shape(size)).setAttribute("aLook", look), material, of.length));
        mesh.renderOrder = planned ? 12 : 11; whole.add(mesh);
        return mesh;
      });
      rotor.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      return { tower, house, rotor, look };
    };
    /** Puts the detailed shapes where someone is close, in place of the plain ones. */
    const seat = () => {
      for (const { of, made } of sets) if (made) {
        const here = of.filter((s) => s.close), { tower, house, rotor } = made, { hub, blade } = of[0].size;
        here.forEach((s, i) => tower.setMatrixAt(i, standing(s)));
        // Everything of them lies in one ball, whichever way they turn, so those behind someone's back aren't drawn.
        const ball = new THREE.Sphere().setFromPoints(here.map(({ x, y, z }) => new THREE.Vector3(x, y + hub / 2, z))); ball.radius += hub / 2 + blade;
        for (const mesh of [tower, house, rotor]) { mesh.count = here.length; mesh.visible = here.length > 0; mesh.boundingSphere = ball; }
        tower.instanceMatrix.needsUpdate = true;
      }
      tell(); yaw(); spin();
    };
    /** Tells both shapes of each turbine whether it is chosen and how much of it shows. */
    const tell = () => {
      for (const { of, made } of sets) if (made) { of.filter((s) => s.close).forEach((s, i) => made.look.setXYZW(i, 0, s.size.warns, Number(s === chosen), s.shows * fullOf(s.turbine))); made.look.needsUpdate = true; }
      for (const { look, of, stays } of parts) { of.forEach((s, k) => { look.setZ(k, s.close && !stays ? 2 : Number(s === chosen)); look.setW(k, s.shows * fullOf(s.turbine)); }); look.needsUpdate = true; }
    };
    const yaw = () => { for (const { of, made } of sets) if (made?.house.visible) { of.filter((s) => s.close).forEach((s, i) => made.house.setMatrixAt(i, s.house)); made.house.instanceMatrix.needsUpdate = true; } };
    const spin = () => { for (const { of, made } of sets) if (made?.rotor.visible) { of.filter((s) => s.close).forEach((s, i) => made.rotor.setMatrixAt(i, m.copy(s.front).multiply(turned.makeRotationZ(-s.angle)))); made.rotor.instanceMatrix.needsUpdate = true; } };
    return {
      list, whole, seat, tell,
      swing() { swing(); spin(); },
      turn() { turn(); yaw(); },
      /** Shapes and shows the turbines close to the eye. At most one new type is shaped in a frame, because all of them at once would hold up a phone. Says whether one is still missing. */
      come(eye: THREE.Vector3) {
        let shaped = false, later = false, changed = false;
        for (const set of sets) for (const s of set.of) {
          const close = s.shows > 0.01 && farFrom(eye, s) < CLOSE * (s.close ? 1.08 : 1);
          if (close && !set.made) { if (shaped) { later = true; continue; } shaped = true; set.made = madeOf(set.of); }
          if (close !== s.close) { s.close = close; changed = true; }
        }
        if (changed) seat();
        return later;
      },
      /** Lays the shadows on the ground where the sun puts them now. */
      lay(sun: THREE.Vector3) {
        const flat = Math.max(0.08, sun.y);
        for (const { lean, of } of parts) {
          of.forEach(({ turbine, x, y, z }, i) => {
            const long = (turbine.hub * Math.hypot(sun.x, sun.z)) / flat, dx = -sun.x / Math.hypot(sun.x, sun.z), dz = -sun.z / Math.hypot(sun.x, sun.z), along = (ground(x + dx * long, z + dz * long) - y) / long, side = turbine.rotor / 2, across = (ground(x + dx * long - dz * side, z + dz * long + dx * side) - ground(x + dx * long + dz * side, z + dz * long - dx * side)) / (2 * side);
            lean.setXY(i, dx * along - dz * across, dz * along + dx * across);
          });
          lean.needsUpdate = true;
        }
      },
    };
  };
  const built = park(every.filter((s) => s.turbine.since), false), plan = every.filter((s) => !s.turbine.since), planned = plan.length ? park(plan, true) : null, parks = planned ? [built, planned] : [built];

  // Two red lights on the house, and more halfway up a very tall tower. Those on the house turn with it.
  const warning = built.list.filter((s) => s.size.warns), glows = new THREE.Float32BufferAttribute(warning.flatMap(({ x, y, z, size }) => { const up = size.hub * PAINT.lights, r = radiusAt(size, up) + 0.3; return [0, 0, 0, 0, 0, 0, ...(size.warns > 1 ? quarters().flatMap(([a, b]) => [x + a * r, y + up, z + b * r]) : [])]; }), 3);
  const light = () => { let i = 0; for (const { house, size: { lamps: [beside, z], lampsAt, warns } } of warning) { for (const side of [-1, 1]) { v.set(side * beside, lampsAt + 0.25, z).applyMatrix4(house); glows.setXYZ(i++, v.x, v.y, v.z); } if (warns > 1) i += 4; } glows.needsUpdate = true; };
  light();
  const lamps = new THREE.Points(keep(new THREE.BufferGeometry().setAttribute("position", glows)), keep(new THREE.ShaderMaterial({ vertexShader: lampVertex, fragmentShader: lampFragment, uniforms: { ...uniforms, uScale: scale, uDense, uOn }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  lamps.frustumCulled = false; lamps.renderOrder = 23;
  group.add(lamps);

  // A dot stands over the highest point of each one's blades.
  const uAsked = { value: 0 }, dots = keep(dotsOf({ dots: every.map(({ turbine, x, y, z }) => ({ at: new THREE.Vector3(x, y + turbine.hub + turbine.rotor / 2 + 12, z), wide: dotOf(turbine.kw), ...(!turbine.since && { ink: open(turbine) ? OPEN : PLANNED, ring: open(turbine) }) })), from: [350, 800], dense: uDense, asked: uAsked }));
  group.add(dots.points);
  /** Lets the planned ones come and go, each by itself, by at most this much. */
  const fade = (part: number) => {
    let changed = false;
    every.forEach((s, i) => { const left = Number(s.wanted) - s.shows; if (left) { s.shows += Math.sign(left) * Math.min(part, Math.abs(left)); dots.reveal(i, s.shows); changed = true; } });
    if (changed && planned) { planned.whole.visible = plan.some((s) => s.shows > 0.01); planned.tell(); }
  };
  every.forEach((s, i) => dots.reveal(i, s.shows));

  let chosen: Standing | null = null, asked = false, time = 0;
  const sun = new THREE.Vector3();
  /** Turns every turbine a little further into the wind, at most this far, in radians. Their blades follow with the next `swing`. */
  const face = (most: number) => {
    const left = Math.atan2(Math.sin(from - facing), Math.cos(from - facing));
    if (Math.abs(left) < 1e-4) return;
    facing += Math.sign(left) * Math.min(most, Math.abs(left));
    every.forEach(turnInto);
    for (const p of parks) p.turn();
    light();
  };
  const facts = ({ turbine: t, size }: Standing): TurbineFacts => ({ ...t, tip: t.hub + t.rotor / 2, house: size.front - size.back, foot: size.foot });
  /** The side of its house, or of its tower at some height, that looks to someone. Whoever comes closer ends up in front of it, and not inside. */
  const skin = ({ turbine: { hub }, size, x, y, z }: Standing, eye: THREE.Vector3, high = hub) => new THREE.Vector3(eye.x - x, 0, eye.z - z).normalize().multiplyScalar(high < hub ? radiusAt(size, high) : (size.front - size.back) / 2 + 1).add(v.set(x, y + high, z));
  /** Shows the planned ones that pass, and hides the others. Their blades stand still while nobody sees them, so they first catch up with a wind that has turned. */
  const want = (passes: (s: Standing) => boolean) => { for (const s of plan) s.wanted = passes(s); if (plan.some((s) => s.wanted)) planned!.swing(); if (still) fade(1); };
  return {
    get chosen() { return chosen && chosen.turbine; },
    /** The house of the chosen one, which people mean when they come closer. */
    middle(eye: THREE.Vector3) { return chosen && skin(chosen, eye); },
    choose(id: string | null) { const i = every.findIndex((s) => s.turbine.id === id); chosen = every[i] ?? null; for (const p of parks) p.seat(); dots.choose(i); if (chosen && !chosen.wanted) want((s) => s.wanted || s === chosen); wake(); return chosen && facts(chosen); },
    /** Shows or hides the turbines that aren't built yet, all of them or only the ones in a list of their numbers. */
    plan(show: boolean | string[]) { want((s) => (Array.isArray(show) ? show.includes(s.turbine.id) : show)); if (chosen && !chosen.wanted) this.choose(null); wake(); },
    get planned() { return plan.some((s) => s.wanted); },
    /** Turns them into the wind and lets them run as fast as it blows, in meters a second to the east and the south. Null is a usual breeze. */
    blow(next: Effects["wind"]) {
      wind = next;
      from = !wind ? WIND : Math.hypot(...wind) > 0.1 ? Math.atan2(-wind[0], wind[1]) : from;
      if (still || !time) { face(2 * Math.PI); for (const p of parks) p.swing(); }
      wake();
    },
    get facing() { return ((facing * 180) / Math.PI + 360) % 360; },
    /** On which side of the towers the doors are, as a compass direction in degrees. */
    door: ((DOOR * 180) / Math.PI + 90) % 360,
    /** Puts a dot over each turbine, while people look at them. The chosen one is let go with them. */
    show(next: boolean) { asked = next; if (!asked && chosen) this.choose(null); if (still) uAsked.value = Number(asked); wake(); },
    get on() { return asked; },
    all: () => every.map(facts),
    /** `flow` is the time for what turns and blinks, 0 while the city is held still, and `dt` the time for what fades. `eye` is where someone looks from. */
    step(dt: number, flow = dt, eye?: THREE.Vector3) {
      uDense.value = dense(); time += flow;
      // One second on, half a second off, one second on, one and a half off. Since 2025 most in Germany stay dark until an aircraft comes near, which the map doesn't know.
      const beat = time % 4; uOn.value = flow === 0 || beat < 1 || (beat >= 1.5 && beat < 2.5) ? 1 : 0.06;
      lamps.visible = uniforms.uNight.value > 0.05;
      if (dt) fade(dt * 2.5);
      uAsked.value += Math.sign(Number(asked) - uAsked.value) * Math.min(dt * 3, Math.abs(Number(asked) - uAsked.value)); dots.points.visible = uAsked.value > 0.01;
      const moved = sun.distanceToSquared(uniforms.uSun.value) > 1e-6;
      if (moved) sun.copy(uniforms.uSun.value);
      if (flow) face(YAW * flow);
      if (eye) for (const p of parks) if (p.come(eye)) wake();
      if (eye && chosen) uGold.value = THREE.MathUtils.smoothstep(farFrom(eye, chosen), ...GOLD);
      const speed = wind && Math.hypot(...wind);
      for (const p of parks) {
        if (moved) p.lay(sun);
        if (!flow || !p.whole.visible) continue;
        for (const s of p.list) s.angle = (s.angle + flow * 2 * Math.PI * s.size.turns * (speed === null ? 1 : rotorPace(speed, s.turbine.hub))) % (2 * Math.PI);
        p.swing();
      }
    },
    /** The turbine at a spot on the screen, in pixels from the top left, and how far away it is. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): Hit | null {
      // A dot lies over everything else, so a tap on it is meant for its turbine.
      const dot = dots.under(camera, [px, py, width, height]);
      if (dot) return { id: every[dot.i].turbine.id, far: dot.far, off: 0, dot: skin(every[dot.i], camera.position) };
      let best: Hit | null = null, near = 1;
      const per = height / (2 * Math.tan((camera.fov * Math.PI) / 360)), onScreen = (x: number, y: number, z: number) => { v.set(x, y, z).project(camera); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py] as const; };
      for (const s of every) {
        if (!s.wanted) continue;
        const { turbine, size, x, y, z } = s, far = camera.position.distanceTo(v.set(x, y + turbine.hub, z)), top = onScreen(x, y + turbine.hub, z), foot = onScreen(x, y, z);
        if (!top) continue;
        // Anywhere between the blades counts while the rotor is small on the screen, and only its middle up close.
        let off = Math.hypot(...top) / (Math.min(34, (size.blade * per) / far) + slack), high = turbine.hub;
        if (foot) {
          const dx = foot[0] - top[0], dy = foot[1] - top[1], t = Math.min(1, Math.max(0, -(top[0] * dx + top[1] * dy) / (dx * dx + dy * dy || 1))), beside = Math.hypot(top[0] + dx * t, top[1] + dy * t) / ((size.foot * per) / far + slack);
          if (beside < off) { off = beside; high *= 1 - t; }
        }
        if (off < near) { near = off; best = { id: turbine.id, far, spot: skin(s, camera.position, high), off }; }
      }
      return best;
    },
    /** For pictures and tests: how fast a rotor turns, where each one stands, whether it shows every part, and how much of it shows by now. */
    status: () => every.map(({ turbine, x, y, z, angle, close, shows }) => ({ id: turbine.id, x, y, z, angle, close, shows })),
    dispose() { group.removeFromParent(); for (const t of trash) t.dispose(); },
  };
}
