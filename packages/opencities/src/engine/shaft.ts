import * as THREE from "three";
import { SCANS } from "./rocks/scans.ts";
import { ROCKS } from "./rocks/kinds.mjs";
import { FIND_LOOKS, reliefOf } from "./shaft-finds.ts";
import { builtFragment, builtVertex, findFragment, findVertex, glassFragment, HOLE, markFragment, markVertex, rulerFragment, rulerVertex, skyFragment, wallFragment, wallVertex, wipeFragment, wipeVertex } from "./shaft-shaders.ts";
import { type Bore, CABIN, cabinShape, DIGITS, fittings, type Find, glassShape, HALF, layerAt, leafShape, RIM, rimShape, rulerShape, towerShape, wallShape, WHEEL, wheelShape } from "./shaft-shapes.ts";
import type { Gap } from "./trees.ts";
import { veilOver } from "./veil.ts";

export type { Bore } from "./shaft-shapes.ts";
type Uniforms = Record<string, THREE.IUniform>;
/** Where the cabin is, in meters below the ground, whether it rides by itself, and whether it waits at a stop meanwhile. */
export type Ride = { depth: number; riding: boolean; waits: boolean };
type Host = {
  bore: Bore; /** The middle of the hole, x east and z south. */ at: { x: number; z: number }; ground: (x: number, z: number) => number;
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; uniforms: Uniforms; still: boolean; /** Whether someone holds the city still. Then a ride only goes to its next stop, at once. */ held: () => boolean; /** Whether the view is higher than wide, so that a find stands on the other side, away from the buttons of a phone. */ tall: boolean; wake: () => void; /** Lets the trees sink where the ground opens. */ sink: (gap: Gap) => void; /** Hears about every move of the cabin. */ moved: (ride: Ride) => void;
};

/** After everything else in the city, because the hole goes through whatever is on the ground. */
const ORDER = 60;
/** How long the ground takes to open, and the camera to fly in, in seconds. First the trees sink, which takes the first part of it, and then the leaves rise. */
const OPENS = 4, DIVES = 3, SINKS = 0.3;
/** The longest and shortest ride between two stops, in seconds, how fast the cabin goes in between, in meters a second, and how long it waits. */
const RIDE = { least: 2.6, most: 9.5, speed: 48, waits: 7 };
/** How far below the ground the cabin has to be before the view goes along. */
const STARTS = 0.4;
/** Pixels along one side of a scan, and of the picture of a find. */
const SCAN = 512, RELIEF = 256;
/** How much of a wall a find covers, from its middle to its edge, and how far it hangs over the floor of the cabin. */
const FIND = { size: 2.9, high: 2.2 };
/** From how far away the view flies in, in meters. From farther away it is there at once. */
const NEAR = 1500;
const { clamp, degToRad, lerp, smoothstep, radToDeg } = THREE.MathUtils;

/** The scans of rock, for the graphics chip. */
async function rocks() {
  const image = new Image();
  image.src = SCANS;
  await image.decode();
  const many = Object.keys(ROCKS).length, sheet = Object.assign(document.createElement("canvas"), { width: SCAN * 3, height: SCAN * many }), g = sheet.getContext("2d", { willReadFrequently: true });
  if (!g) throw new Error("No room for the rock");
  g.drawImage(image, 0, 0);
  const { data } = g.getImageData(0, 0, sheet.width, sheet.height), out = new Uint8Array(SCAN * SCAN * many * 4);
  // A phone keeps the memory of a canvas until it is empty.
  sheet.width = 0;
  for (let i = 0; i < SCAN * SCAN * many; i++) { const from = (Math.floor(i / SCAN) * 3 * SCAN + (i % SCAN)) * 4; for (const k of [0, 1, 2]) out[i * 4 + k] = data[from + k * SCAN * 4]; out[i * 4 + 3] = 255; }
  return Object.assign(new THREE.DataArrayTexture(out, SCAN, SCAN, many), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
}
/** The numbers of the depth, one letter beside the other. */
function digits() {
  const high = 96, wide = 60, sheet = Object.assign(document.createElement("canvas"), { width: wide * DIGITS.length, height: high }), g = sheet.getContext("2d");
  if (!g) throw new Error("No room for the numbers");
  Object.assign(g, { font: `700 ${high * 0.94}px system-ui, sans-serif`, textAlign: "center", textBaseline: "alphabetic", fillStyle: "#fff" });
  [...DIGITS].forEach((c, i) => g.fillText(c, (i + 0.5) * wide, high * 0.86, wide * 0.96));
  return Object.assign(new THREE.CanvasTexture(sheet), { anisotropy: 4 });
}

/**
 * A shaft through the real layers below a place, with a cabin that rides down. The ground opens like the doors of a cellar.
 * The hole needs nothing from the city: the stencil finds what lies inside a box around it, and that is wiped away before the shaft is drawn. Once the view is below the ground, nothing else of the city is drawn.
 */
export async function shaftOf({ bore, at, ground, renderer, scene, uniforms, still, held, tall, wake, sink, moved }: Host) {
  const scans = await rocks(), trash: { dispose(): void }[] = [scans], keep = <T extends { dispose(): void }>(o: T) => { trash.push(o); return o; };
  const around = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((z) => ground(at.x + x * HALF, at.z + z * HALF)));
  // The rim stands on the highest ground around the hole and reaches down to the lowest.
  const base = new THREE.Vector3(at.x, Math.max(...around) - 0.25, at.z), low = Math.min(...around) - base.y - 0.8;
  const uCabin = { value: 0 }, uRush = { value: 0 }, shared: Uniforms = { ...uniforms, uBase: { value: base }, uCabin, uRush, uRock: { value: scans } };
  const inHole = { stencilWrite: true, stencilRef: HOLE, stencilFuncMask: HOLE, stencilWriteMask: HOLE, stencilFunc: THREE.EqualStencilFunc };
  const group = new THREE.Group();
  group.userData.stays = true;
  let order = ORDER;
  const add = <T extends THREE.BufferGeometry>(g: T, m: THREE.Material, to: THREE.Object3D = group) => { const mesh = new THREE.Mesh(keep(g), m); mesh.frustumCulled = false; mesh.renderOrder = order++; to.add(mesh); return mesh; };
  const material = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}, own: Uniforms = {}) => keep(new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...own }, transparent: true, ...more }));

  // The hole. A spot of the ground lies in the box when only the far side of the box is hidden behind it.
  const box = new THREE.BoxGeometry(2 * HALF, 1, 2 * HALF).scale(1, 7 - low, 1).translate(0, (low - 1 + 6) / 2, 0), mark = (side: THREE.Side) => add(box, material(markVertex, markFragment, { side, colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: HOLE, stencilWriteMask: HOLE, stencilFunc: THREE.AlwaysStencilFunc, stencilZFail: THREE.InvertStencilOp }));
  const hole = [mark(THREE.BackSide), mark(THREE.FrontSide), add(new THREE.PlaneGeometry(2, 2), material(wipeVertex, wipeFragment, { depthFunc: THREE.AlwaysDepth, ...inHole }))];
  // What is below the ground shows only through the hole, or everywhere once the city isn't drawn.
  const below = [add(wallShape(bore), material(wallVertex, wallFragment, { side: THREE.DoubleSide, ...inHole }))];
  const built = material(builtVertex, builtFragment), sunk = material(builtVertex, builtFragment, inHole), place = <T extends THREE.Object3D>(o: T) => { o.position.copy(base); return o; };
  below.push(place(add(fittings(bore.deep), sunk)), add(rulerShape(bore.deep), material(rulerVertex, rulerFragment, { depthWrite: false, ...inHole }, { uDigits: { value: keep(digits()) } })));

  // One square for each wall, which moves to the nearest find.
  const uSpot = { value: new THREE.Vector3() }, spots = [[0, -1], [1, 0], [0, 1], [-1, 0]], picture = new THREE.BufferGeometry();
  {
    const list = { position: [] as number[], normal: [] as number[], uv: [] as number[], aAcross: [] as number[] };
    for (const [x, z] of spots) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { list.position.push(x * (HALF - 0.09), 0, z * (HALF - 0.09)); list.normal.push(-x, 0, -z); list.aAcross.push(-z, 0, x); list.uv.push(u, v); }
    for (const [name, values] of Object.entries(list)) picture.setAttribute(name, new THREE.Float32BufferAttribute(values, name === "uv" ? 2 : 3));
  }
  const look: Uniforms = { uSpot, uSize: { value: FIND.size }, uRelief: { value: null }, uRockColor: { value: new THREE.Color() }, uFirst: { value: new THREE.Color() }, uSecond: { value: new THREE.Color() }, uKind: { value: 0 }, uShine: { value: 0 } };
  const find = add(picture, material(findVertex, findFragment, { depthWrite: false, side: THREE.DoubleSide, ...inHole }, look)), reliefs = new Map<Find, THREE.DataTexture>();
  let shown = -1;
  /** Puts the nearest find on the walls. Its picture is made the first time that someone comes close. */
  const showFind = (depth: number) => {
    const i = bore.finds.reduce((best, [d], k) => (Math.abs(d - depth) < Math.abs(bore.finds[best][0] - depth) ? k : best), 0), [deep, what] = bore.finds[i];
    find.visible = Math.abs(deep - depth) < 60;
    if (!find.visible || i === shown) return;
    shown = i;
    let relief = reliefs.get(what);
    if (!relief) {
      relief = keep(Object.assign(new THREE.DataTexture(reliefOf(what, RELIEF), RELIEF, RELIEF), { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true }));
      reliefs.set(what, relief);
    }
    const [, kind, color] = bore.layers[layerAt(bore, deep)], { paints, shine } = FIND_LOOKS[what], paint = (c: string, to: string) => (look[to].value as THREE.Color).setStyle(c, THREE.LinearSRGBColorSpace);
    look.uRelief.value = relief; look.uKind.value = Math.max(0, Object.keys(ROCKS).indexOf(kind)); look.uShine.value = shine;
    paint(color, "uRockColor"); paint(paints[0], "uFirst"); paint(paints[1], "uSecond");
    // All of it lies below the ground.
    uSpot.value.y = Math.min(FIND.high - deep, -FIND.size - 0.3);
  };

  // What stands over the ground, and the cabin.
  place(add(rimShape(low), built)); place(add(towerShape(low), built));
  const leaves = [1, -1].map((s) => { const leaf = place(add(leafShape(), built)); leaf.position.y += RIM + 0.02; leaf.position.z -= s * HALF; leaf.rotation.order = "YXZ"; leaf.rotation.y = s > 0 ? 0 : Math.PI; return { leaf, end: ground(at.x, at.z - s * 2 * HALF) - leaf.position.y }; });
  const wheels = [-1, 1].map((s) => { const w = place(add(wheelShape(), built)); w.position.y += WHEEL.high; w.position.z += s * 0.42; w.position.x -= s * WHEEL.round; return w; });
  const cabin = add(cabinShape(), built), rope = add(new THREE.BoxGeometry(0.09, 1, 0.09).translate(0, 0.5, 0), keep(new THREE.MeshBasicMaterial({ color: "#24282b", transparent: true }))), glass = add(glassShape(), material(builtVertex, glassFragment, { depthWrite: false, side: THREE.DoubleSide }));
  // The light that comes in from the top.
  const sky = add(new THREE.PlaneGeometry(2 * HALF, 2 * HALF).rotateX(Math.PI / 2), material(markVertex, skyFragment));
  sky.geometry.translate(0, WHEEL.high + 6, 0);
  scene.add(group);

  /** How far the leaves are open and how much the view is in the shaft, both from 0 to 1. */
  let open = 0, inside = 0, wanted = true, depth = 0, goal = 0, speed = 0, told = -1, stops: number[] | null = null, leg: { from: number; to: number; time: number; long: number } | null = null, waits = 0, veil: ReturnType<typeof veilOver> | null = null;
  /** How the camera stands around the cabin: from which side, how steeply it looks down and how far away it is. */
  /** `middle` is where it sees the cabin, from the top of the view to the bottom. */
  const cam = { turn: 0, rise: 0, distance: 0, middle: 0.5 }, to = { ...cam }, eye = new THREE.Vector3(), aim = new THREE.Vector3(), fromEye = new THREE.Vector3(), fromLook = new THREE.Vector3();
  const floorY = () => RIM * Math.max(0, 1 - depth / 3) - depth;
  /** Looks at the cabin from the side that the map's camera comes from, a little beside the middle of a wall, so that a find stands next to the cabin. The footbridge in the east would stand in the way. */
  const face = (from: THREE.Vector3) => {
    const way = Math.atan2(from.x - base.x, from.z - base.z), off = (turn: number) => Math.cos(turn - way), side = tall ? -0.4 : 0.4;
    const turn = [0, 2, 3].map((k) => (k * Math.PI) / 2 + side).reduce((a, b) => (off(b) > off(a) ? b : a));
    Object.assign(to, { turn, rise: 0.16, distance: 15.5 }); Object.assign(cam, to);
  };
  /** The camera never leaves the shaft. */
  const farthest = (turn: number, rise: number) => (HALF - 1.3) / Math.max(Math.abs(Math.sin(turn)), Math.abs(Math.cos(turn))) / Math.cos(rise);
  const set = (next: number) => { speed = 0; depth = goal = clamp(next, 0, bore.deep); };
  const say = () => { const ride = { depth, riding: Boolean(stops), waits: waits > 0 }, key = Math.round(depth * 10) + (ride.riding ? 0.25 : 0) + (ride.waits ? 0.5 : 0); if (key !== told) { told = key; moved(ride); } };
  const down = () => wanted && Math.max(goal, depth, stops?.[0] ?? 0) > STARTS;
  const next = () => {
    const at = stops?.shift();
    if (at === undefined) { stops = null; return; }
    if (still || held()) { set(at); stops = null; return; }
    leg = { from: depth, to: at, time: 0, long: clamp(Math.abs(at - depth) / RIDE.speed, RIDE.least, RIDE.most) };
  };

  return {
    bore,
    get depth() { return depth; },
    /** Whether the ground is open, or opens right now. */
    get wanted() { return wanted; },
    get riding() { return Boolean(stops); },
    /** Whether people look into the shaft and no longer at the city. */
    get inside() { return inside > 0; },
    /** Whether the city can be left out of the picture. */
    get alone() { return inside > 0 && eye.y < base.y + RIM - 0.5; },
    /** Goes to a depth right away, and ends a ride. */
    go(to: number) { stops = leg = null; waits = 0; goal = clamp(to, 0, bore.deep); if (still) set(goal); wake(); },
    /** Rides down from stop to stop and waits at each. With null it stays where it is. */
    ride(at: number[] | null) {
      leg = null; waits = 0;
      stops = at && at.length ? [...at] : null;
      if (stops) next(); else goal = depth;
      say(); wake();
    },
    /** Where the cabin stands in the view, from 0 at the top to 1 at the bottom. */
    place(middle: number) { to.middle = middle; wake(); },
    /** Opens the ground, or closes it again. The cabin comes up first. `paint` draws the view as it is. */
    open(on: boolean, paint: () => void) {
      wanted = on;
      if (!on) { stops = leg = null; waits = 0; if (inside > 0) this.up(paint); set(0); }
      wake();
    },
    /** Back over the ground at once, while a copy of the view fades. */
    up(paint: () => void) {
      if (inside > 0 && !still) { paint(); veil?.remove(); veil = veilOver(renderer.domElement); }
      stops = leg = null; waits = 0; inside = 0;
      set(0); say(); wake();
    },
    turn(across: number, along: number) { to.turn -= across; to.rise = clamp(to.rise + along, -1.1, 1.25); wake(); },
    /** Looks more steeply down, and then from below. */
    tilt() { to.rise = to.rise > 0.9 ? -0.5 : to.rise > 0.4 ? 1.15 : to.rise < 0 ? 0.16 : 0.6; wake(); },
    zoom(by: number) { to.distance = clamp(to.distance * by, 5.5, farthest(to.turn, to.rise)); wake(); },
    /** Moves everything on. `dt` runs always, and `flow` only while the city moves. `from` is where the map's own camera is. It gives false once the ground is closed again, and then nothing of this is needed any more. */
    step(dt: number, flow: number, from: THREE.Vector3) {
      const before = depth;
      const was = open;
      open = still ? Number(wanted) : clamp(open + (wanted ? dt : -dt) / OPENS, 0, 1);
      // The tower needs some room beside the hole too.
      if (Math.min(open, was) < SINKS && open !== was) sink({ x: at.x, z: at.z, half: HALF + 6, by: smoothstep(open, 0, SINKS) });
      if (held() && stops) { stops = leg = null; waits = 0; goal = depth; }
      if (leg) {
        leg.time += flow;
        const t = clamp(leg.time / leg.long, 0, 1);
        depth = goal = lerp(leg.from, leg.to, t * t * t * (t * (6 * t - 15) + 10));
        if (t === 1) { leg = null; if (stops?.length) waits = RIDE.waits; else stops = null; }
      } else if (waits > 0) { waits -= flow; if (waits <= 0) next(); }
      else if (depth !== goal) { depth += (goal - depth) * (1 - Math.exp(-dt * 4.5)); if (Math.abs(goal - depth) < 0.02) depth = goal; }
      speed = dt > 0 ? lerp(speed, Math.abs(depth - before) / dt, Math.min(1, dt * 10)) : 0;
      uRush.value = smoothstep(speed, 25, 260);
      const deep = down();
      if (deep && !inside) face(from);
      if (deep && !inside && (still || from.distanceTo(base) > NEAR)) inside = 1;
      else inside = still ? Number(deep) : clamp(inside + (deep ? dt : -dt) / DIVES, 0, 1);
      for (const k of ["turn", "rise", "distance", "middle"] as const) cam[k] += (to[k] - cam[k]) * (still ? 1 : Math.min(1, dt * 9));
      cam.distance = Math.min(cam.distance, farthest(cam.turn, cam.rise));
      const y = floorY();
      uCabin.value = y;
      cabin.position.set(base.x, base.y + y, base.z); glass.position.copy(cabin.position);
      rope.position.set(base.x, base.y + y + CABIN.tall + 1.1, base.z); rope.scale.y = WHEEL.high - 0.2 - y - CABIN.tall - 1.1;
      wheels.forEach((w, i) => { w.rotation.z = ((i ? 1 : -1) * depth) / WHEEL.round; });
      const e = smoothstep(open, SINKS * 0.8, 1);
      for (const { leaf, end } of leaves) leaf.rotation.x = -e * (Math.PI - Math.asin(clamp((end + 0.35) / HALF, -0.3, 0.3)));
      group.visible = open > 0;
      showFind(depth);
      veil?.lift(450); veil = null;
      say();
      return wanted || open > 0;
    },
    /** Takes the camera over while people are in the shaft. Before, it looks at the map. */
    camera(camera: THREE.PerspectiveCamera, lookAt: THREE.Vector3, width: number, height: number) {
      if (!inside) return;
      const y = base.y + floorY() + CABIN.tall * 0.55, flat = cam.distance * Math.cos(cam.rise);
      aim.set(base.x, y, base.z);
      eye.set(base.x + Math.sin(cam.turn) * flat, y + cam.distance * Math.sin(cam.rise), base.z + Math.cos(cam.turn) * flat);
      // First over the hole, and then down into it, so the view never goes through the ground.
      fromEye.copy(camera.position); fromLook.copy(lookAt);
      const t = inside, over = smoothstep(t, 0, 0.62), dive = smoothstep(t, 0.48, 1), high = lerp(fromEye.y, base.y + 44, over);
      camera.position.set(lerp(fromEye.x, eye.x, over), lerp(high, eye.y, dive), lerp(fromEye.z, eye.z, over));
      lookAt.lerp(aim, smoothstep(t, 0, 0.6));
      const wide = degToRad(37), tall = Math.max(degToRad(46), Math.min(degToRad(72), 2 * Math.atan(Math.tan(wide / 2) / (width / height)))), fov = lerp(camera.fov, radToDeg(tall), smoothstep(t, 0.3, 1));
      camera.fov = fov;
      camera.near = lerp(camera.near, 0.4, smoothstep(t, 0.2, 0.7));
      camera.setViewOffset(width, height, 0, height * lerp(-0.1, 0.5 - cam.middle, smoothstep(t, 0.3, 1)), width, height);
      camera.lookAt(lookAt);
      camera.updateMatrixWorld();
      eye.copy(camera.position);
    },
    /** Draws the city with the shaft, or only the shaft once people are in it. `paint` draws the scene. */
    draw(paint: () => void) {
      const alone = this.alone, away: THREE.Object3D[] = [];
      if (alone) for (const o of scene.children) if (o.visible && o !== group) { o.visible = false; away.push(o); }
      for (const o of hole) o.visible = !alone;
      for (const o of [...below, find]) (o.material as THREE.Material).stencilFunc = alone ? THREE.AlwaysStencilFunc : THREE.EqualStencilFunc;
      const seen = find.visible; find.visible = seen && uRush.value < 0.95;
      sky.visible = alone;
      try { paint(); } finally { for (const o of away) o.visible = true; find.visible = seen; }
    },
    dispose() { scene.remove(group); veil?.remove(); for (const o of trash) o.dispose(); },
  };
}
export type Shaft = Awaited<ReturnType<typeof shaftOf>>;
