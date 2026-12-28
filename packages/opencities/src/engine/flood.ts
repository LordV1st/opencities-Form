import * as THREE from "three";
import { CLASS_STEP, FLOOD_SIZE, FLOOD_TILE, wholeBlock } from "./flood-format.mjs";
import { floodFragment, floodVertex } from "./flood-shaders.ts";
import { eachGround } from "./hills.ts";
import { bitmapOf, handOver } from "./pictures.ts";
import { tilesAround, wrap } from "./sharp-format.mjs";

/** The maps of heavy rain: the folder they are in, how far the pictures of the whole map reach from the center, in meters, and how many tiles there are each way from there. The site adds this to `place.json` when a place has a `flood.json`. */
export type FloodMaps = { made: string; reach: number; tiles: number };
type Uniforms = Record<string, THREE.IUniform>;
type Host = {
  maps: FloodMaps; /** The folder with the pictures. */ base: string; renderer: THREE.WebGLRenderer; scene: THREE.Scene;
  /** The ground as it is drawn, whose shapes the water borrows. */ terrain: { mesh: THREE.Object3D; material: THREE.Material };
  defines: Record<string, number>; uniforms: Uniforms; /** On a phone. */ small: boolean; still: boolean; wake: () => void;
};

/** After everything solid in the city, and before the rain, the names and the lines over it. */
const ORDER = 21;
/** How long the water takes from one rain to the next, in seconds. */
const RISE = 3.2;
/** How many tiles the near picture is wide, on a phone and on a computer, and how many of them load at the same time. */
const WIDE = [4, 6], AT_ONCE = 4;
/** How long to wait after tiles that didn't come, in milliseconds. It gets longer each time, up to the second number. */
const AGAIN = [6000, 60_000];
/** A box that holds nothing. */
const NOWHERE = [1e9, 1e9, -1e9, -1e9] as const;

/**
 * Water on the ground, as deep as the federal maps of heavy rain say. It rises from dry ground to the lighter rain and then to the heavier one.
 * It is one more coat over the shapes of the ground, lifted to the surface of the water, so it needs no shapes of its own and follows them when they get finer.
 */
export async function floodOf({ maps: { reach, tiles }, base, renderer, scene, terrain, defines, uniforms, small, still, wake }: Host) {
  const stop = new AbortController(), wide = WIDE[small ? 0 : 1], step = FLOOD_TILE * FLOOD_SIZE, group = new THREE.Group();
  const get = async (name: string) => {
    const r = await fetch(`${base}/${name}.webp`, { signal: stop.signal });
    if (!r.ok) throw new Error(`Flood: ${r.status}`);
    const image = await bitmapOf(await r.blob());
    if (stop.signal.aborted) { image.close(); throw stop.signal.reason; }
    return image;
  };
  /** One of the pictures of the whole map, on the graphics chip. */
  const sheet = async (name: string, format: THREE.PixelFormat, mipmaps: boolean) => {
    const t = new THREE.Texture(await get(name), undefined, undefined, undefined, THREE.LinearFilter, mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, format);
    Object.assign(t, { flipY: false, generateMipmaps: mipmaps, needsUpdate: true });
    handOver(renderer, t);
    return t;
  };
  const sheets = () => Promise.all([sheet(`whole${small ? "-small" : ""}`, THREE.RGFormat, true), sheet("lift", THREE.RedFormat, false)]);
  const [first, height] = await sheets();
  const near = new THREE.DataTexture(null, wide * FLOOD_TILE, wide * FLOOD_TILE, THREE.RGFormat);
  Object.assign(near, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  // Only room for it. The tiles bring the pixels.
  near.source.dataReady = false;
  near.needsUpdate = true;
  const uNow = { value: 0 }, uTime = { value: 0 }, uWhole = { value: first }, uLift = { value: height }, box = new THREE.Vector4(...NOWHERE);
  const paint = new THREE.ShaderMaterial({
    defines, vertexShader: floodVertex, fragmentShader: floodFragment, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    uniforms: { ...uniforms, uNow, uTime, uWhole, uLift, uNear: { value: near }, uReach: { value: reach }, uWide: { value: wide * step }, uBox: { value: box } },
    // From far away a few centimeters are too thin to tell the water from the ground below it.
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8,
    // Laid over what is there. The picture itself stays solid, or the page would shine through the water.
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  }), paints = [paint];
  group.visible = false;
  group.matrixAutoUpdate = false;
  scene.add(group);

  /** Puts the coat over the shapes that the ground has right now. They change when someone comes closer. */
  const dress = () => {
    let many = 0;
    eachGround(terrain.mesh, terrain.material, (o, list) => {
      let coat = group.children[many++] as THREE.Mesh | undefined;
      if (!coat) { coat = new THREE.Mesh(o.geometry, paint); coat.renderOrder = ORDER; coat.matrixAutoUpdate = false; group.add(coat); }
      coat.geometry = o.geometry; coat.material = list ? paints : paint; coat.visible = o.visible; coat.frustumCulled = o.frustumCulled;
    });
    while (group.children.length > many) group.remove(group.children[group.children.length - 1]);
  };

  /** The tile that each place of the near picture holds. */
  const slots: (string | null)[] = Array(wide * wide).fill(null), loading = new Set<string>();
  let here: { x: number; z: number } | null = null, goal: 0 | 1 | 2 = 0, /** Whether someone chose a spot. */ chosen: true | null = null, /** Whether every tile around here is there. */ full = false, /** No new questions before then, and how long the next pause is. */ rest = 0, pause = AGAIN[0];
  const exists = (x: number, z: number) => Math.min(x, z) >= -tiles && Math.max(x, z) < tiles;
  const slotOf = (x: number, z: number) => wrap(z, wide) * wide + wrap(x, wide), has = (x: number, z: number) => slots[slotOf(x, z)] === `${x}_${z}`;
  const within = (x: number, z: number) => here !== null && x >= here.x && z >= here.z && x < here.x + wide && z < here.z + wide;
  const measure = () => { const all = here && wholeBlock(here, wide, has); box.fromArray(all ? all.map((n) => n * step) : [...NOWHERE]); };
  const fill = async (x: number, z: number) => {
    const key = `${x}_${z}`;
    loading.add(key);
    try {
      const image = await get(key);
      if (within(x, z)) {
        const slot = slotOf(x, z), from = new THREE.Texture(image, undefined, undefined, undefined, undefined, undefined, THREE.RGFormat);
        Object.assign(from, { flipY: false, generateMipmaps: false });
        renderer.copyTextureToTexture(from, near, new THREE.Box2(new THREE.Vector2(0, 0), new THREE.Vector2(FLOOD_TILE, FLOOD_TILE)), new THREE.Vector2((slot % wide) * FLOOD_TILE, Math.floor(slot / wide) * FLOOD_TILE));
        slots[slot] = key;
        measure();
      }
      image.close();
      pause = AGAIN[0];
    } catch {
      if (stop.signal.aborted) return;
      // Those that load at the same time fail together, and that is one pause.
      if (rest < performance.now()) { rest = performance.now() + pause; setTimeout(wake, pause); pause = Math.min(AGAIN[1], pause * 2); }
    }
    loading.delete(key);
    wake();
  };
  /** Loads what is missing around a spot, the nearest first. */
  const follow = (at: { x: number; z: number }) => {
    const next = tilesAround(at, { size: FLOOD_SIZE }, wide, here), free = AT_ONCE - loading.size;
    if (next.x !== here?.x || next.z !== here?.z) { here = next; full = false; measure(); }
    if (full || !free || performance.now() < rest) return;
    const missing = [];
    for (let z = next.z; z < next.z + wide; z++) for (let x = next.x; x < next.x + wide; x++) if (exists(x, z) && !has(x, z) && !loading.has(`${x}_${z}`)) missing.push({ x, z, far: Math.hypot((x + 0.5) * step - at.x, (z + 0.5) * step - at.z) });
    full = !missing.length && !loading.size;
    for (const { x, z } of missing.sort((a, b) => a.far - b.far).slice(0, free)) void fill(x, z);
  };

  return {
    /** What people chose: 0 is dry, 1 the lighter rain and 2 the heavier one. */
    get level() { return goal; },
    rise(to: 0 | 1 | 2) { goal = to; if (still) uNow.value = to; wake(); },
    get chosen() { return chosen; },
    choose(spot: true | null) { chosen = spot; },
    /** The class of the water at a spot with the rain that people chose, from 0 for less than 10 centimeters to 6. */
    async at({ x, z }: { x: number; z: number }) {
      const tile = [Math.floor(x / step), Math.floor(z / step)], rain = goal;
      if (!rain || !exists(tile[0], tile[1])) return 0;
      const image = await get(tile.join("_")), dot = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d")!;
      dot.drawImage(image, -Math.floor((x - tile[0] * step) / FLOOD_SIZE), -Math.floor((z - tile[1] * step) / FLOOD_SIZE));
      image.close();
      return Math.round(dot.getImageData(0, 0, 1, 1).data[rain - 1] / CLASS_STEP);
    },
    /** `dt` runs always, and `flow` only while the city moves. `x` and `z` are where people look. It gives false once the ground is dry again, and then nothing of this is needed any more. */
    step(dt: number, flow: number, x: number, z: number) {
      const now = uNow.value;
      uNow.value += Math.sign(goal - now) * Math.min(Math.abs(goal - now), dt / RISE);
      uTime.value += flow;
      group.visible = uNow.value > 0;
      if (group.visible) { follow({ x, z }); dress(); }
      return group.visible || goal > 0;
    },
    /** Gets everything again after the graphics chip lost it. Without a connection it tries until there is one, because the map looks dry meanwhile. */
    async again() {
      slots.fill(null);
      full = false;
      measure();
      near.needsUpdate = true;
      for (let wait = AGAIN[0]; !stop.signal.aborted; wait = Math.min(AGAIN[1], wait * 2)) try {
        const [next, lift] = await sheets();
        uWhole.value.dispose(); uLift.value.dispose();
        uWhole.value = next; uLift.value = lift;
        return wake();
      } catch { await new Promise((done) => setTimeout(done, wait)); }
    },
    status: () => ({ now: uNow.value, tiles: slots.filter(Boolean).length, full }),
    dispose() { stop.abort(); group.removeFromParent(); paint.dispose(); near.dispose(); uWhole.value.dispose(); uLift.value.dispose(); },
  };
}
export type Flood = Awaited<ReturnType<typeof floodOf>>;
