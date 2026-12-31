import * as THREE from "three";
import { FLOOD_FLOW, FLOOD_SIZE, FLOOD_TILE, pixelsAt, waterOf, wholeBlock } from "./flood-format.mjs";
import { floodFragment, floodVertex } from "./flood-shaders.ts";
import { COAT, type Coated, coatsOver } from "./coat.ts";
import { noisePicture } from "./noise-picture.ts";
import { bitmapOf, handOver } from "./pictures.ts";
import { tilesAround, wrap } from "./sharp-format.mjs";

/** The maps of heavy rain: the folder they are in, how far the pictures of the whole map reach from the center, in meters, and how many tiles there are each way from there. The site adds this to `place.json` when a place has a `flood.json`. */
export type FloodMaps = { made: string; reach: number; tiles: number };
/** What the maps say about the water at one spot, in their classes. They give no speed for shallow water. */
export type Water = { depth: number; speed: number | null };
type Uniforms = Record<string, THREE.IUniform>;
type Host = {
  maps: FloodMaps; /** The folder with the pictures. */ base: string; renderer: THREE.WebGLRenderer; scene: THREE.Scene;
  /** The ground as it is drawn, whose shapes the water borrows. */ terrain: Coated;
  defines: Record<string, number>; uniforms: Uniforms; /** On a phone. */ small: boolean; still: boolean; /** Dots of the picture for each pixel of the page. */ dense: () => number; wake: () => void;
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
 * Foam on it goes the way that the water does, about as fast. It is one more coat over the shapes of the ground, lifted to the surface of the water, so it needs no shapes of its own and follows them when they get finer.
 */
export async function floodOf({ maps: { reach, tiles }, base, renderer, scene, terrain, defines, uniforms, small, still, dense, wake }: Host) {
  const stop = new AbortController(), wide = WIDE[small ? 0 : 1], step = FLOOD_TILE * FLOOD_SIZE;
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
  /** Room for one part of the tiles around here, which bring the pixels. The number is how many of them each tile has along one side. */
  const room = (tile: number, format: THREE.PixelFormat) => {
    const t = Object.assign(new THREE.DataTexture(null, wide * tile, wide * tile, format), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
    t.source.dataReady = false;
    return t;
  };
  const near = room(FLOOD_TILE, THREE.RGFormat), flows = room(FLOOD_FLOW.tile, THREE.RGBAFormat), noise = noisePicture();
  const uNow = { value: 0 }, uTime = { value: 0 }, uDense = { value: 1 }, uWhole = { value: first }, uLift = { value: height }, box = new THREE.Vector4(...NOWHERE);
  const paint = new THREE.ShaderMaterial({
    defines, vertexShader: floodVertex, fragmentShader: floodFragment, ...COAT,
    uniforms: { ...uniforms, uNow, uTime, uDense, uWhole, uLift, uNear: { value: near }, uFlows: { value: flows }, uNoise: { value: noise }, uReach: { value: reach }, uWide: { value: wide * step }, uBox: { value: box } },
    // Laid over what is there. The picture itself stays solid, or the page would shine through the water.
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  }), { group, dress, dispose } = coatsOver(terrain, [paint], ORDER);
  group.visible = false;
  scene.add(group);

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
        const slot = slotOf(x, z), from = Object.assign(new THREE.Texture(image), { flipY: false, generateMipmaps: false });
        /** Copies a square of the tile, which begins that many rows down in it. */
        const copy = (to: THREE.Texture, top: number, side: number) => renderer.copyTextureToTexture(from, to, new THREE.Box2(new THREE.Vector2(0, top), new THREE.Vector2(side, top + side)), new THREE.Vector2((slot % wide) * side, Math.floor(slot / wide) * side));
        copy(near, 0, FLOOD_TILE);
        copy(flows, FLOOD_TILE, FLOOD_FLOW.tile);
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
    /** The water at a spot with the rain that people chose: the class of its depth, from 0 for less than 10 centimeters to 6, and that of its speed, from 0 for less than 0.2 m/s to 4, or null below 10 centimeters. */
    async at({ x, z }: { x: number; z: number }): Promise<Water> {
      const tile = [Math.floor(x / step), Math.floor(z / step)], rain = goal;
      if (!rain || !exists(tile[0], tile[1])) return { depth: 0, speed: null };
      const image = await get(tile.join("_")), two = Object.assign(document.createElement("canvas"), { width: 2, height: 1 }).getContext("2d")!;
      pixelsAt(x - tile[0] * step, z - tile[1] * step).forEach(([px, pz], i) => two.drawImage(image, px, pz, 1, 1, i, 0, 1, 1));
      image.close();
      const said = two.getImageData(0, 0, 2, 1).data;
      return waterOf(said, said.subarray(4), rain);
    },
    /** `dt` runs always, and `flow` only while the city moves. `x` and `z` are where people look. It gives false once the ground is dry again, and then nothing of this is needed any more. */
    step(dt: number, flow: number, x: number, z: number) {
      const now = uNow.value;
      uNow.value += Math.sign(goal - now) * Math.min(Math.abs(goal - now), dt / RISE);
      uTime.value += flow;
      uDense.value = dense();
      group.visible = uNow.value > 0;
      if (group.visible) { follow({ x, z }); dress(); }
      return group.visible || goal > 0;
    },
    /** Gets everything again after the graphics chip lost it. Without a connection it tries until there is one, because the map looks dry meanwhile. */
    async again() {
      slots.fill(null);
      full = false;
      measure();
      for (const t of [near, flows, noise]) t.needsUpdate = true;
      for (let wait = AGAIN[0]; !stop.signal.aborted; wait = Math.min(AGAIN[1], wait * 2)) try {
        const [next, lift] = await sheets();
        uWhole.value.dispose(); uLift.value.dispose();
        uWhole.value = next; uLift.value = lift;
        return wake();
      } catch { await new Promise((done) => setTimeout(done, wait)); }
    },
    status: () => ({ now: uNow.value, tiles: slots.filter(Boolean).length, full }),
    dispose() { stop.abort(); dispose(); near.dispose(); flows.dispose(); noise.dispose(); uWhole.value.dispose(); uLift.value.dispose(); },
  };
}
export type Flood = Awaited<ReturnType<typeof floodOf>>;
