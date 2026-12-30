import * as THREE from "three";
import type { Parking } from "./parking.ts";
import type { Paving } from "./paving.ts";
import { FLOORS } from "./floors/kinds.mjs";
import { GREEN, SHARP_TILE, tilesAround, wrap } from "./sharp-format.mjs";

type Point = { x: number; z: number };
/** What the ground is made of is drawn this fine, in meters for each pixel, in square pieces of this many pixels. */
export const FLOOR_PIXEL = 0.05, FLOOR_TILE = 256;
/** From how far away the ground is only the photo again, in meters from the camera. */
export const FLOOR_FAR = 85;
/** Someone farther from what they look at than this sees nothing of it. */
const CLOSE = 110;
/** How much blue a pixel has where plants grow. */
export const LEAFY = 70;
/** The longest that drawing may hold up a picture, in milliseconds. */
const BUDGET = 5;
const STEP = FLOOR_PIXEL * FLOOR_TILE;
/** How many pieces fit along a tile of `GREEN`, how many of its pixels one piece is wide, how many tiles are kept, and how often to ask for one that didn't come. */
const PIECES = Math.round((GREEN.size * GREEN.side) / STEP), LEAVES = STEP / GREEN.size, KEPT = 9, TIMES = 3;

/** The pixels of a picture. */
async function pixelsOf(from: string) {
  const image = new Image();
  image.src = from;
  await image.decode();
  const sheet = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }), g = sheet.getContext("2d", { willReadFrequently: true });
  if (!g) throw new Error("No room for the ground");
  g.drawImage(image, 0, 0);
  const { data, width, height } = g.getImageData(0, 0, image.width, image.height);
  // A phone keeps the memory of a canvas until it is empty.
  sheet.width = 0;
  return { data, width, height };
}
const stack = (data: Uint8Array, side: number, format: THREE.PixelFormat) => Object.assign(new THREE.DataArrayTexture(data, side, side, Object.keys(FLOORS).length), { format, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, unpackAlignment: 1, needsUpdate: true });
/** What stands in for a texture until someone comes close, so nobody else needs room for it. */
const EMPTY = () => new THREE.DataArrayTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1);

/**
 * The ground right around someone, as it looks from the height of their eyes: asphalt, paving stones, gravel and grass from scans, with sharp curbs and lines.
 * What lies where is drawn from `paving.json` into one texture that wraps around, as the sharp photos do it. Nothing of this is loaded or drawn until someone comes close to the ground.
 */
export function floorsOf(small: boolean) {
  const wide = small ? 8 : 12, size = wide * FLOOR_TILE, map = new THREE.DataTexture(null, size, size);
  Object.assign(map, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
  // Only room for it. The pieces bring the pixels.
  map.source.dataReady = false;
  map.needsUpdate = true;
  const box = new THREE.Vector4(1e9, 1e9, -1e9, -1e9), uniforms = { uFloor: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) as THREE.Texture }, uFloorOn: { value: 0 }, /** Whether an infrared photo tells where plants grow. */ uFloorGreen: { value: 0 }, uFloorWide: { value: size * FLOOR_PIXEL }, uFloorBox: { value: box }, uFloorDetail: { value: EMPTY() }, uFloorShape: { value: EMPTY() } };
  /** Where plants grow, by tile. It is undefined while a tile is on its way, null when there is none, and false when it didn't come. */
  const plants = new Map<string, Uint8Array | null | false | undefined>();
  let tile: ((x: number, z: number) => Promise<Blob | undefined>) | null = null, floor: (() => Promise<void>) | null = null;
  const grow = async (x: number, z: number, key: string, times = 0): Promise<void> => {
    let url = "";
    try {
      const blob = await tile!(x, z);
      if (!blob?.size) plants.set(key, null);
      else { url = URL.createObjectURL(blob); const { data } = await pixelsOf(url), flat = new Uint8Array(GREEN.side ** 2); for (let i = 0; i < flat.length; i++) flat[i] = data[i * 4]; plants.set(key, flat); }
    } catch {
      if (times < TIMES && !gone) { await new Promise((r) => setTimeout(r, 1500 * 2 ** times)); return plants.has(key) ? grow(x, z, key, times + 1) : undefined; }
      plants.set(key, false);
    } finally { if (url) URL.revokeObjectURL(url); }
    work();
  };
  /** Where plants grow around one piece. */
  const plantsAt = (x: number, z: number) => {
    const a = Math.floor(x / PIECES), b = Math.floor(z / PIECES), key = `${a}_${b}`;
    if (!plants.has(key)) {
      plants.set(key, undefined);
      for (const old of plants.keys()) { if (plants.size <= KEPT) break; plants.delete(old); }
      void grow(a, b, key);
    }
    return plants.get(key);
  };
  const slots: (string | null)[] = Array(wide * wide).fill(null), empty = new Uint8Array(FLOOR_TILE * FLOOR_TILE * 4), pens: CanvasRenderingContext2D[] = [];
  let renderer: THREE.WebGLRenderer | null = null, notify: () => void = () => {}, paving: Paving | null = null, parking: Parking | null = null, here: Point | null = null, focus: Point | null = null, due: ReturnType<typeof setTimeout> | undefined, asked = false, lost = false, gone = false;
  /** The slots that were drawn without their plants, because those didn't come. */
  const plain = new Set<number>();

  const put = (slot: number, data: Uint8Array, last: boolean) => {
    const from = new THREE.DataTexture(data, FLOOR_TILE, FLOOR_TILE);
    map.mipmapsAutoUpdate = last;
    renderer!.copyTextureToTexture(from, map, null, new THREE.Vector2((slot % wide) * FLOOR_TILE, Math.floor(slot / wide) * FLOOR_TILE));
    from.dispose();
  };
  /** Draws one piece: what it is made of in red, green and blue, and how stones are laid in the fourth number. */
  const draw = (x: number, z: number, leaves: Uint8Array | null | false) => {
    const spot = { west: x * STEP, north: z * STEP, size: FLOOR_PIXEL }, layers = [paving!.floor(spot, FLOOR_TILE), parking?.floor(spot, FLOOR_TILE)].flatMap((l) => l ?? []);
    let made = empty, laid = empty;
    if (layers.length) {
      while (pens.length < 2) { const g = Object.assign(document.createElement("canvas"), { width: FLOOR_TILE, height: FLOOR_TILE }).getContext("2d", { willReadFrequently: true }); if (!g) return empty; pens.push(g); }
      [made, laid] = (["made", "laid"] as const).map((part, i) => {
        const g = pens[i];
        g.globalCompositeOperation = "source-over";
        g.fillStyle = "#000";
        g.fillRect(0, 0, FLOOR_TILE, FLOOR_TILE);
        for (const l of layers) l[part](g);
        return new Uint8Array(g.getImageData(0, 0, FLOOR_TILE, FLOOR_TILE).data.buffer);
      });
    } else if (!tile || leaves === false) return empty;
    else made = new Uint8Array(empty.length);
    const left = wrap(x, PIECES) * LEAVES, top = wrap(z, PIECES) * LEAVES, last = GREEN.side - 1, step = LEAVES / FLOOR_TILE;
    for (let j = 0, i = 0; j < FLOOR_TILE; j++) {
      const v = Math.min(last, Math.max(0, top + (j + 0.5) * step - 0.5)), v0 = Math.floor(v), v1 = Math.min(last, v0 + 1), fv = v - v0;
      for (let k = 0; k < FLOOR_TILE; k++, i += 4) {
        made[i + 3] = laid[i];
        // Plants win over what is only likely, such as the stones of a sidewalk.
        if (!tile || leaves === false || laid[i + 1] > 127) continue;
        let leafy = 1;
        if (leaves) {
          const u = Math.min(last, Math.max(0, left + (k + 0.5) * step - 0.5)), u0 = Math.floor(u), u1 = Math.min(last, u0 + 1), fu = u - u0, a = v0 * GREEN.side, b = v1 * GREEN.side;
          leafy = Math.min(1, Math.max(0, ((leaves[a + u0] * (1 - fu) + leaves[a + u1] * fu) * (1 - fv) + (leaves[b + u0] * (1 - fu) + leaves[b + u1] * fu) * fv - GREEN.lawn) / 20 + 0.5));
        } else if (made[i] + made[i + 1] > 127) continue;
        if (leafy) { made[i] *= 1 - leafy; made[i + 1] *= 1 - leafy; made[i + 2] += (LEAFY - made[i + 2]) * leafy; }
      }
    }
    return made;
  };
  /** Draws the pieces that are missing, the closest first, and leaves room for pictures in between. */
  const work = () => {
    clearTimeout(due);
    if (gone || !renderer || !paving || !here || !focus) return;
    const missing: { x: number; z: number; slot: number; away: number }[] = [];
    for (let z = here.z; z < here.z + wide; z++) for (let x = here.x; x < here.x + wide; x++) { const slot = wrap(z, wide) * wide + wrap(x, wide); if (slots[slot] !== `${x}_${z}`) missing.push({ x, z, slot, away: Math.hypot((x + 0.5) * STEP - focus.x, (z + 0.5) * STEP - focus.z) }); }
    missing.sort((a, b) => a.away - b.away);
    // Those whose plants are still on their way come later.
    const ready = missing.flatMap((m) => { const leaves = tile ? plantsAt(m.x, m.z) : null; return leaves === undefined ? [] : [{ ...m, leaves }]; }), since = performance.now();
    let drawn = 0;
    for (const { x, z, slot, leaves } of ready) {
      // The smaller copies of the picture, for the ground farther off, are made once, after the last piece.
      put(slot, draw(x, z, leaves), ++drawn === ready.length);
      slots[slot] = `${x}_${z}`;
      if (leaves === false) plain.add(slot); else plain.delete(slot);
      if (performance.now() - since > BUDGET) break;
    }
    if (drawn < ready.length) due = setTimeout(work, 12);
    // Until all of them are there, some still show the ground from the other side of the texture.
    if (drawn === missing.length) box.set(here.x * STEP, here.z * STEP, (here.x + wide) * STEP, (here.z + wide) * STEP);
    if (drawn) notify();
  };
  const clear = () => { slots.fill(null); box.set(1e9, 1e9, -1e9, -1e9); };
  const load = async () => {
    asked = true;
    const { DETAIL, SHAPE } = await (small ? import("./floors/small.ts") : import("./floors/large.ts")), [detail, shape] = [await pixelsOf(DETAIL), await pixelsOf(SHAPE)];
    await floor?.();
    if (gone) return;
    uniforms.uFloor.value.dispose();
    uniforms.uFloor.value = map;
    const side = detail.width, low = shape.width / 2, layers = Object.keys(FLOORS).length, slopes = new Uint8Array(low * low * layers * 2);
    // The two slopes lie side by side in the picture, and together in the texture.
    for (let y = 0; y < low * layers; y++) for (let x = 0; x < low; x++) for (const k of [0, 1]) slopes[(y * low + x) * 2 + k] = shape.data[(y * low * 2 + k * low + x) * 4];
    const made = [stack(new Uint8Array(detail.data.buffer), side, THREE.RGBAFormat), stack(slopes, low, THREE.RGFormat)];
    for (const [i, u] of [uniforms.uFloorDetail, uniforms.uFloorShape].entries()) { made[i].anisotropy = map.anisotropy; u.value.dispose(); u.value = made[i]; }
    uniforms.uFloorOn.value = 1;
    notify();
  };

  return {
    uniforms,
    /** Whether the streets are here, so the drawn ones aren't needed. */
    ready: () => uniforms.uFloorOn.value > 0,
    /** `leaves` brings a tile that tells where plants grow, or null when the place has none. The floors show once `compiled` is through. */
    start(on: THREE.WebGLRenderer, done: () => void, leaves: typeof tile, compiled: typeof floor = null) { renderer = on; notify = done; tile = leaves; floor = compiled; uniforms.uFloorGreen.value = leaves ? 1 : 0; map.anisotropy = Math.min(8, on.capabilities.getMaxAnisotropy()); },
    /** The streets have come, and the lines between parked cars, if the place has them. */
    lay(next: Paving, lines: Parking | null = null) { paving = next; parking = lines; clear(); work(); },
    /** `at` is the spot people look at from `away` meters. */
    follow(at: Point, away: number) {
      if (away > CLOSE || !renderer || !paving || gone) return;
      // Without the scans the photo stays.
      if (!asked) load().catch(() => { lost = true; });
      focus = at;
      const next = tilesAround(at, { size: STEP / SHARP_TILE }, wide, here);
      if (here && next.x === here.x && next.z === here.z) return;
      here = next;
      box.set(Math.max(box.x, next.x * STEP), Math.max(box.y, next.z * STEP), Math.min(box.z, (next.x + wide) * STEP), Math.min(box.w, (next.z + wide) * STEP));
      work();
    },
    /** The connection is back, so what didn't come is asked for again. */
    retry() {
      if (lost) lost = asked = false;
      for (const [key, leaves] of plants) if (leaves === false) plants.delete(key);
      for (const slot of plain) slots[slot] = null;
      plain.clear();
      work();
    },
    /** The graphics chip lost everything. */
    restore() { clear(); map.needsUpdate = true; for (const u of [uniforms.uFloorDetail, uniforms.uFloorShape]) u.value.needsUpdate = true; work(); },
    status: () => ({ on: uniforms.uFloorOn.value > 0, whole: here !== null && box.x === here.x * STEP && box.z === (here.x + wide) * STEP && box.y === here.z * STEP && box.w === (here.z + wide) * STEP, drawn: slots.filter(Boolean).length, of: slots.length }),
    dispose() { gone = true; clearTimeout(due); map.dispose(); uniforms.uFloor.value.dispose(); uniforms.uFloorDetail.value.dispose(); uniforms.uFloorShape.value.dispose(); for (const g of pens) g.canvas.width = 0; },
  };
}
