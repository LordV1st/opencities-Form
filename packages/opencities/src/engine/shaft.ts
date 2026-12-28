import * as THREE from "three";
import { type Bore, type Ride, rideAt } from "./inside/bore.ts";
import type { Descent } from "./inside/descent.ts";
import { builtFragment, builtVertex, HOLE, markFragment, markVertex, SHADE, shadeFragment, shadeVertex, skyFragment, wipeFragment, wipeVertex } from "./shaft-shaders.ts";
import { BACK, CABIN, cabinShape, CURB, EYE, HALF, LEAF, leafShape, liningShape, RIM, rimShape, ROUND, shadeShape, towerShape, WHEEL, wheelShape } from "./shaft-shapes.ts";
import type { Gap } from "./trees.ts";
import { veilOver } from "./veil.ts";

export type { Bore, Ride } from "./inside/bore.ts";
type Uniforms = Record<string, THREE.IUniform>;
type Host = {
  bore: Bore; /** The middle of the hole, x east and z south. */ at: { x: number; z: number }; ground: (x: number, z: number) => number;
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; uniforms: Uniforms; still: boolean; /** Whether this is a phone. */ small: boolean; /** Reads a file of the shaft. */ file: (name: string) => Promise<Blob>;
  /** Whether someone holds the city still. */ held: () => boolean; wake: () => void; /** Lets the trees sink where the ground opens. */ sink: (gap: Gap) => void; /** Hears about every move of the cabin. */ moved: (ride: Ride) => void;
};

/** After everything else in the city, because the hole goes through whatever is on the ground. */
const ORDER = 60;
/** How long the ground takes to open, and the camera to fly into the cabin, in seconds. First the trees sink, which takes the first part of it, and then the leaves rise. */
const OPENS = 4, DIVES = 3.6, SINKS = 0.3;
/** How far from the hole the ground is measured on each side for the shadow of the tower, in meters. */
const LAND = 20;
/** How far below the ground the cabin has to go before the view goes along, and where its ride goes on in the room below. */
const STARTS = 0.4, BELOW = 2.4;
/** From how far away the view flies in, in meters. From farther away it is there at once. */
const NEAR = 1500;
/** How far the view may fly before the room below is ready: it waits in front of the cabin. */
const WAITS = 0.62;
/** How long one picture fades into the other, in milliseconds. */
const FADES = 600;
const { clamp, lerp, smoothstep, smootherstep } = THREE.MathUtils;

/**
 * A shaft through the real layers below a place, with a cabin that rides down. The ground opens like the doors of a cellar, the view flies into the cabin, and once it is below the ground a room of its own is drawn instead of the city (`inside/descent.ts`).
 * The hole needs nothing from the city: the stencil finds what lies inside a box around it, and that is wiped away before the shaft is drawn.
 */
export async function shaftOf({ bore, at, ground, renderer, scene, uniforms, still, small, file, held, wake, sink, moved }: Host) {
  const trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(o: T) => { trash.push(o); return o; };
  const heights = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((z) => ground(at.x + x * HALF, at.z + z * HALF)));
  // The rim stands on the highest ground around the hole and reaches down to the lowest.
  const base = new THREE.Vector3(at.x, Math.max(...heights) - 0.15, at.z), low = Math.min(...heights) - base.y - 0.8, uCabin = { value: 0 }, shared: Uniforms = { ...uniforms, uBase: { value: base }, uCabin };
  const inHole = { stencilWrite: true, stencilRef: HOLE, stencilFuncMask: HOLE, stencilWriteMask: HOLE, stencilFunc: THREE.EqualStencilFunc };
  const group = new THREE.Group();
  group.userData.stays = true;
  group.position.copy(base);
  let order = ORDER;
  const add = <T extends THREE.BufferGeometry>(g: T, m: THREE.Material) => { const mesh = new THREE.Mesh(keep(g), m); mesh.frustumCulled = false; mesh.renderOrder = order++; group.add(mesh); return mesh; };
  const material = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) => keep(new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: shared, transparent: true, forceSinglePass: true, ...more }));

  // The hole. A spot of the ground lies in the box when only the far side of the box is hidden behind it.
  const box = new THREE.BoxGeometry(2 * HALF, 1, 2 * HALF).scale(1, 7 - low, 1).translate(0, (low - 1 + 6) / 2, 0), mark = (side: THREE.Side) => add(box, material(markVertex, markFragment, { side, colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: HOLE, stencilWriteMask: HOLE, stencilFunc: THREE.AlwaysStencilFunc, stencilZFail: THREE.InvertStencilOp }));
  const hole = [mark(THREE.BackSide), mark(THREE.FrontSide), add(new THREE.PlaneGeometry(2, 2), material(wipeVertex, wipeFragment, { depthFunc: THREE.AlwaysDepth, ...inHole }))];
  // What is below the ground shows only through the hole, or everywhere once the city isn't drawn.
  const lining = add(liningShape(), material(builtVertex, builtFragment, inHole)), built = material(builtVertex, builtFragment);

  // What stands over the ground, and the cabin.
  const fixed = [add(rimShape(low), built), add(towerShape(low), built)];
  const leaves = [1, -1].map((s) => { const leaf = add(leafShape(), built); leaf.position.set(0, RIM + 0.02, -s * HALF); leaf.rotation.order = "YXZ"; leaf.rotation.y = s > 0 ? 0 : Math.PI; return { leaf, /** How steep it lies once it is open. */ lean: Math.asin(clamp((ground(at.x, at.z - s * 2 * HALF) - base.y - leaf.position.y + 0.3) / HALF, -0.3, 0.3)) }; });
  const wheels = [-1, 1].map((s) => { const w = add(wheelShape(), built); w.position.set(-s * WHEEL.round, WHEEL.high, s * 0.38); return w; });
  const cabin = add(cabinShape(), built), rope = add(new THREE.BoxGeometry(0.06, 1, 0.06).translate(0, 0.5, 0), keep(new THREE.MeshBasicMaterial({ color: "#24282b", transparent: true })));
  // The shadow of the tower, once for each flat thing below it. The ground gets the average height and slope of the land that the shadow reaches.
  const uOpen = { value: 0 }, cast = keep(shadeShape([...fixed, ...wheels])), lie = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => ground(at.x + x * LAND, at.z + z * LAND) - base.y);
  const shade = (plane: THREE.Vector3Tuple, on: THREE.Vector4Tuple, more: THREE.ShaderMaterialParameters, uShow: THREE.IUniform = { value: 1 }, near = 0) => add(cast, material(shadeVertex, shadeFragment, {
    depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, ...more,
    uniforms: { ...shared, uPlane: { value: new THREE.Vector3(...plane) }, uOn: { value: new THREE.Vector4(...on) }, uShow, uNearer: { value: near } },
  }));
  const own = { stencilRef: SHADE, stencilFuncMask: SHADE, stencilWriteMask: SHADE }, wide = HALF + CURB, shades = [
    shade([lie.reduce((a, b) => a + b) / 4 + 0.25, (lie[0] - lie[1]) / (2 * LAND), (lie[2] - lie[3]) / (2 * LAND)], [1e3, -1e3, 1e3, 0], { stencilRef: 1 }, undefined, 10),
    shade([RIM + 0.07, 0, 0], [wide, -wide, wide, ROUND], own),
    ...leaves.map(({ lean }, i) => { const s = i ? 1 : -1, far = HALF + HALF * Math.cos(lean) - 0.05, k = Math.tan(lean); return shade([RIM + LEAF + 0.24 - k * HALF, 0, s * k], [HALF - 0.05, i ? HALF : -far, i ? far : -HALF, 0], own, uOpen); }),
  ];
  // The other shadows on the ground come before everything that stands on it.
  shades[0].renderOrder = 6.1;
  // The light that comes in from the top.
  const sky = add(new THREE.PlaneGeometry(40, 40).rotateX(Math.PI / 2), material(markVertex, skyFragment));
  sky.position.y = WHEEL.high + 6;
  // The first picture of the shaft would otherwise stand still until the graphics chip has all of it.
  await renderer.compileAsync(group, new THREE.PerspectiveCamera(), scene).catch(() => {});
  scene.add(group);

  /** How far the leaves are open, how far the view has flown into the cabin, both from 0 to 1, and how far the cabin has gone down here, in meters. */
  let open = 0, dive = 0, depth = 0, wanted = true, gone = false, told = "", veil: ReturnType<typeof veilOver> | null = null;
  /** The room below, once it has loaded, whether it is drawn instead of the city, what the page has asked for until then, and what comes after this picture. */
  let room: Descent | null = null, coming: Promise<Descent> | null = null, within = false, wish: { ride?: number[]; depth?: number } | null = null, rising = false, elapsed = 16;
  let middle = 0.5;
  const eye = new THREE.Vector3(), color = new THREE.Color(), way = new THREE.Vector3();
  const now = (): Ride => (within && room ? room.now() : rideAt(bore, depth, Boolean(wish?.ride)));
  const say = () => { const ride = now(), key = [Math.round(ride.depth * 10), ride.layer, ride.riding].join(); if (key !== told) { told = key; moved(ride); } };
  /** Loads the room below. Without a connection the next ride tries it again. */
  const load = () => (coming ??= import("./inside/descent.ts").then(({ descentOf }) => descentOf({ bore, renderer, small, still, held, file, wake, sky: () => color.copy(uniforms.uSky.value).lerp(uniforms.uHorizon.value, 0.35) })).then((made) => { if (gone) { made.dispose(); throw new Error("The shaft is closed."); } room = made; room.place(middle); wake(); return made; }).catch((error) => { coming = null; throw error; }));
  load().catch(() => {});
  /** Hands the page's wish to the room. */
  const pass = () => { if (!room || !wish) return; if (wish.ride) room.ride(wish.ride); else room.go(wish.depth ?? BELOW); wish = null; };
  /** Waits for the room, while the view flies toward it. When it can't be loaded, the view flies back, and whoever asked hears about it, unless the shaft is closed by then. */
  const reach = async () => {
    const mine = wish;
    say(); wake();
    try { await load(); } catch (error) {
      if (gone || !wanted) return;
      if (wish === mine) { wish = null; say(); wake(); }
      throw error;
    }
  };
  const deep = () => wanted && !rising;
  /** From the room back over the ground. */
  const leave = () => { within = false; room?.sleep(); };

  return {
    bore, now,
    /** Whether the ground is open, or opens right now. */
    get wanted() { return wanted; },
    /** Whether people fly into the cabin or are in it, and no longer look at the map. */
    get inside() { return within || dive > 0; },
    /** Whether the room below is drawn, and nothing of the city. */
    get within() { return within; },
    /** The camera that sees the room. */
    get eye() { return room!.camera; },
    /** Goes to a depth right away, and ends a ride. At 0 it comes up again. */
    async go(to: number) {
      rising = to <= STARTS;
      if (rising) { wish = null; if (within) room!.go(BELOW); wake(); return; }
      wish = { depth: to };
      if (within) pass();
      await reach();
    },
    /** Rides down from stop to stop and waits at each. With null it stays where it is. */
    async ride(to: number[] | null) {
      if (!to?.length) { if (within) room!.ride(null); else if (wish) wish = { depth: BELOW }; say(); wake(); return; }
      rising = false; wish = { ride: [...to] };
      if (within) pass();
      await reach();
    },
    /** Where the middle of what people look at is in the view, from 0 at the top to 1 at the bottom. */
    place(at: number) { middle = at; room?.place(at); wake(); },
    /** Opens the ground, or closes it again. The view comes up first. `paint` draws the view as it is. */
    open(on: boolean, paint: () => void) { wanted = on; if (on) { rising = false; wish = null; wake(); } else this.up(paint); },
    /** Back over the ground at once, while a copy of the view fades. */
    up(paint: () => void) {
      if (this.inside && !still) { paint(); veil?.remove(); veil = veilOver(renderer.domElement); }
      leave(); room?.start(BELOW); dive = depth = 0; wish = null; rising = true; say(); wake();
    },
    /** The page shows something else, so the room gives back what its next picture can take again. */
    rest() { room?.sleep(); },
    /** Looks around in the cabin, in pixels of a view this high. */
    drag(across: number, along: number, high: number) { if (within) room!.drag(across, along, high); wake(); },
    turn(across: number, along: number) { if (within) room!.turn(across, along); wake(); },
    /** Looks down, and then up. */
    tilt() { if (within) room!.tilt(); wake(); },
    zoom(by: number) { if (within) room!.zoom(by); wake(); },
    /** The find at a spot of the view, from -1 to 1 both ways. */
    find: (x: number, y: number) => (within ? room!.find(x, y) : null),
    /** Moves everything on. `ms` is how long the last picture took, `dt` runs always, and `flow` only while the city moves. `from` is where the map's own camera is. It gives false once the ground is closed again, and then nothing of this is needed any more. */
    step(ms: number, dt: number, flow: number, from: THREE.Vector3, width: number, height: number) {
      elapsed = ms;
      veil?.lift(FADES); veil = null;
      if (within && room) {
        room.step(dt, flow); room.aim(width, height); say();
        return true;
      }
      const was = open;
      open = still ? Number(wanted) : clamp(open + (wanted ? dt : -dt) / OPENS, 0, 1);
      // The tower needs some room beside the hole too.
      if (Math.min(open, was) < SINKS && open !== was) sink({ x: at.x, z: at.z, half: HALF + 6, by: smoothstep(open, 0, SINKS) });
      const down = deep() && Boolean(wish), most = room && open > 0.98 ? 1 : WAITS;
      if (down && !dive && from.distanceTo(base) > NEAR) dive = 0.5;
      if (still) dive = Number(down && most === 1); else if (down) dive = Math.max(dive, Math.min(most, dive + dt / DIVES)); else dive = Math.max(0, dive - dt / DIVES);
      const y = RIM - (BELOW + RIM) * smoothstep(dive, 0.78, 1);
      depth = Math.max(0, -y);
      uCabin.value = cabin.position.y = y;
      rope.position.y = y + CABIN.tall + 0.9; rope.scale.y = WHEEL.high - 0.2 - rope.position.y;
      wheels.forEach((w, i) => { w.rotation.z = ((i ? 1 : -1) * depth) / WHEEL.round; });
      const e = smoothstep(open, SINKS * 0.8, 1);
      for (const { leaf, lean } of leaves) leaf.rotation.x = -e * (Math.PI - lean);
      uOpen.value = smoothstep(open, 0.85, 1);
      group.visible = open > 0;
      say();
      return wanted || open > 0;
    },
    /** Takes the camera over while people fly in or out. Before, it looks at the map. */
    camera(camera: THREE.PerspectiveCamera, lookAt: THREE.Vector3, width: number, height: number) {
      if (within || !dive) return;
      // Down in front of the cabin, in through its open side, and there it looks north, as the room below begins.
      const y = base.y + uCabin.value + EYE, t = smootherstep(dive, 0, 1), s = 1 - t, { x, y: high, z } = camera.position;
      eye.set(s * s * s * x + (1 - s * s * s) * base.x, s * s * high + 2 * s * t * (base.y + 7) + t * t * y, s * s * z + 2 * s * t * (base.z + 26) + t * t * (base.z - BACK));
      way.set(base.x, y - 0.5 - 0.2 * t, base.z - 1 - 12 * smoothstep(dive, 0.5, 0.9));
      lookAt.lerp(way, smoothstep(dive, 0, 0.45));
      camera.position.copy(eye);
      if (room) { room.aim(width, height); camera.fov = lerp(camera.fov, room.camera.fov, smoothstep(dive, 0.3, 1)); }
      camera.near = lerp(camera.near, 0.08, smoothstep(dive, 0.3, 0.7));
      camera.setViewOffset(width, height, 0, height * lerp(-0.1, 0.5 - middle, smoothstep(dive, 0.3, 1)), width, height);
      camera.lookAt(lookAt);
      camera.updateMatrixWorld();
    },
    /** Draws the city with the shaft, or the room below. `paint` draws the scene, and `photo` says that this is one, which gets every pixel. */
    draw(paint: () => void, photo: boolean) {
      if (within && room) {
        room.draw(photo ? 0 : elapsed);
        // All the way up: this picture fades, and the next one is the city again.
        if (!photo && rising && room.depth <= BELOW + 0.05) { if (!still) veil = veilOver(renderer.domElement); leave(); dive = still ? 0 : 1; wake(); }
        return;
      }
      const alone = dive > 0 && eye.y < base.y + RIM - 0.4, away: THREE.Object3D[] = [];
      if (alone) for (const o of scene.children) if (o.visible && o !== group) { o.visible = false; away.push(o); }
      for (const o of [...hole, ...shades]) o.visible = !alone;
      lining.material.stencilFunc = alone ? THREE.AlwaysStencilFunc : THREE.EqualStencilFunc;
      sky.visible = alone;
      try { paint(); } finally { for (const o of away) o.visible = true; }
      if (!photo && dive === 1 && room && deep()) { if (!still) veil = veilOver(renderer.domElement); within = true; room.start(BELOW); pass(); wake(); }
    },
    dispose() { gone = true; scene.remove(group); veil?.remove(); room?.dispose(); for (const o of trash) o.dispose(); },
  };
}
export type Shaft = Awaited<ReturnType<typeof shaftOf>>;
