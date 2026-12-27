import * as THREE from "three";
import { pavingOf, type Paving, type PavingFile } from "./paving.ts";
import { SHARP_TILE, tilesAround, unpackTiles, type SharpLevel } from "./sharp-format.mjs";

/** The sharp photos of a place: the folder they are in, and its levels from the finest to the coarsest. The site adds this to `place.json` when a place has a `ground` folder. */
export type SharpGround = { made: string; levels: SharpLevel[] };
type Point = { x: number; z: number };
type Picture = ImageBitmap | HTMLImageElement | HTMLCanvasElement;
type Level = SharpLevel & {
  /** How many tiles the texture is wide. */
  wide: number; texture: THREE.DataTexture; box: THREE.Vector4;
  /** What each place in the texture holds, or is waiting for. */
  slots: (string | null)[]; ready: Set<string>; here: { x: number; z: number } | null; files: Set<string>;
};

/** Levels are drawn only while someone is close enough to see them, in meters from the camera for each meter of a pixel. */
const USEFUL = 4200;
/** Downloads at once, tiles put on the ground together, and how many files are kept so that turning back costs nothing. */
const AT_ONCE = 4, TOGETHER = 4, KEPT = 28;
/** Gives back a picture's memory. A phone keeps that of a canvas until it is empty. */
const free = (p?: Picture | null) => { if (!p) return; if ("close" in p) p.close(); else if (p instanceof HTMLCanvasElement) p.width = 0; };
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * The ground around the spot people look at, from photos far sharper than one picture of the whole map could be.
 * With `paved`, the streets of `paving.json` are painted over the photo of each tile when it arrives, as sharp as the tile is.
 * Each level is one texture that wraps around: a tile that comes into reach takes the place of the one that left on the other side, so nothing else is loaded or moved.
 */
export function sharpGround(base: string, { made, levels: plan }: SharpGround, small: boolean, paved = false) {
  const folder = `${base}/ground/${made}`, stop = new AbortController();
  const levels = plan.map((l, k): Level => {
    // A phone keeps 2048 pixels of each level, and a computer twice as many of the finer ones.
    const wide = small || k === plan.length - 1 ? 4 : 8, size = wide * SHARP_TILE, texture = new THREE.DataTexture(null, size, size);
    Object.assign(texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
    // Only room for it. The tiles bring the pixels.
    texture.source.dataReady = false;
    texture.needsUpdate = true;
    return { ...l, wide, texture, box: new THREE.Vector4(1e9, 1e9, -1e9, -1e9), slots: Array(wide * wide).fill(null), ready: new Set(), here: null, files: new Set() };
  });
  const on = { value: 0 }, uniforms = {
    uSharpOn: on, uSharpWide: { value: levels.map((l) => l.wide * SHARP_TILE * l.size) }, uSharpBox: { value: levels.map((l) => l.box) },
    ...Object.fromEntries(levels.map((l, k) => [`uSharp${k}`, { value: l.texture }])),
  };
  let renderer: THREE.WebGLRenderer | null = null, notify: () => void = () => {}, gone = false, busy = false, last: { focus: Point; away: number } | null = null, blank: THREE.DataTexture | null = null;
  let area = "", paving: Paving | null = null, layer: HTMLCanvasElement | null = null;
  const files = new Map<string, Promise<Blob[]>>(), missing = new Set<string>();

  const file = (name: string) => {
    let got = files.get(name);
    if (got) files.delete(name);
    else {
      got = fetch(`${folder}/${name}.bin`, { signal: stop.signal }).then(async (r) => { if (!r.ok) throw new Error(`Ground: ${r.status}`); return unpackTiles(await r.arrayBuffer()); });
      got.catch(() => { files.delete(name); });
    }
    files.set(name, got);
    for (const old of files.keys()) { if (files.size <= KEPT) break; files.delete(old); }
    return got;
  };
  /** Puts pixels in one place of a level's texture. */
  const put = (l: Level, slot: number, from: THREE.Texture, sharpen = true) => {
    l.texture.mipmapsAutoUpdate = sharpen;
    renderer!.copyTextureToTexture(from, l.texture, new THREE.Box2(new THREE.Vector2(0, 0), new THREE.Vector2(SHARP_TILE, SHARP_TILE)), new THREE.Vector2((slot % l.wide) * SHARP_TILE, Math.floor(slot / l.wide) * SHARP_TILE));
  };
  const slotOf = (l: Level, x: number, z: number) => { const w = (n: number) => ((n % l.wide) + l.wide) % l.wide; return w(z) * l.wide + w(x); };

  /** Moves a level's window over the spot, and empties the places of the tiles that left. */
  const move = (l: Level, focus: Point) => {
    const next = tilesAround(focus, l, l.wide, l.here);
    if (l.here && next.x === l.here.x && next.z === l.here.z) return;
    l.here = next;
    const step = l.size * SHARP_TILE;
    l.box.set(next.x * step, next.z * step, (next.x + l.wide) * step, (next.z + l.wide) * step);
    const stale: number[] = [];
    for (let z = next.z; z < next.z + l.wide; z++) for (let x = next.x; x < next.x + l.wide; x++) {
      const slot = slotOf(l, x, z), key = `${x}_${z}`;
      if (l.slots[slot] === key) continue;
      if (l.slots[slot] && l.ready.delete(l.slots[slot]!)) stale.push(slot);
      l.slots[slot] = key;
    }
    blank ??= new THREE.DataTexture(new Uint8Array(SHARP_TILE * SHARP_TILE * 4), SHARP_TILE, SHARP_TILE);
    stale.forEach((slot, i) => put(l, slot, blank!, i === stale.length - 1));
  };

  /** The coarsest level always helps. */
  const useful = (l: Level, away: number) => l === levels[levels.length - 1] || away <= l.size * USEFUL;
  /** The tiles still to load, the ones that help most first. */
  const wanted = () => {
    if (!last) return [];
    const list: { l: Level; k: number; x: number; z: number; key: string; name: string; rank: number }[] = [];
    levels.forEach((l, k) => {
      if (!l.here || !useful(l, last!.away)) return;
      for (let z = l.here.z; z < l.here.z + l.wide; z++) for (let x = l.here.x; x < l.here.x + l.wide; x++) {
        const key = `${x}_${z}`, name = `${k}_${Math.floor(x / l.across)}_${Math.floor(z / l.across)}`;
        if (l.ready.has(key) || !l.files.has(name) || missing.has(name)) continue;
        const step = l.size * SHARP_TILE, off = Math.hypot((x + 0.5) * step - last!.focus.x, (z + 0.5) * step - last!.focus.z) / step;
        // The middle of every level comes before the edges of any.
        list.push({ l, k, x, z, key, name, rank: off + (levels.length - 1 - k) * 0.8 });
      }
    });
    return list.sort((a, b) => a.rank - b.rank);
  };

  type Want = ReturnType<typeof wanted>[number];
  const canvas = () => Object.assign(document.createElement("canvas"), { width: SHARP_TILE, height: SHARP_TILE });
  /** Paints the streets over the photo of one tile. */
  const pave = (t: Want, photo: ImageBitmap | HTMLImageElement): Picture => {
    const step = t.l.size * SHARP_TILE, layers = paving?.on({ west: t.x * step, north: t.z * step, size: t.l.size }, SHARP_TILE) ?? [];
    if (!layers.length) return photo;
    const sheet = canvas(), g = sheet.getContext("2d")!, over = (layer ??= canvas()).getContext("2d")!;
    g.drawImage(photo, 0, 0);
    free(photo);
    for (const { strength, draw } of layers) {
      over.clearRect(0, 0, SHARP_TILE, SHARP_TILE);
      draw(over);
      g.globalAlpha = strength;
      g.drawImage(layer, 0, 0);
    }
    return sheet;
  };
  /** The picture of one tile, `null` where the photos have a hole, or `undefined` when it has to be asked for again. */
  const picture = async (t: Want): Promise<Picture | null | undefined> => {
    try {
      const blob = (await file(t.name))[(((t.z % t.l.across) + t.l.across) % t.l.across) * t.l.across + (((t.x % t.l.across) + t.l.across) % t.l.across)];
      return blob?.size ? pave(t, await unpacked(blob)) : null;
    } catch { return undefined; }
  };

  const work = async () => {
    if (busy || gone || !renderer) return;
    busy = true;
    try {
      for (let next = wanted(); next.length && !gone; next = wanted()) {
        // The files after these start on their way too.
        for (const name of [...new Set(next.map((n) => n.name))].slice(0, AT_ONCE)) void file(name).catch(() => {});
        const now = next.slice(0, TOGETHER), pictures = await Promise.all(now.map(picture));
        if (gone) { pictures.forEach(free); return; }
        const failed = new Set<string>(), filled = new Map<Level, [number, Picture][]>();
        now.forEach((t, i) => {
          const p = pictures[i], slot = slotOf(t.l, t.x, t.z);
          if (p === undefined) { failed.add(t.name); return; }
          // The view may have moved on while it loaded.
          if (t.l.slots[slot] !== t.key) return;
          if (p && p.width === SHARP_TILE && p.height === SHARP_TILE) filled.set(t.l, [...(filled.get(t.l) ?? []), [slot, p]]);
          t.l.ready.add(t.key);
        });
        // The smaller versions of a level are made once for all of its new tiles.
        for (const [l, tiles] of filled) tiles.forEach(([slot, p], i) => {
          const from = new THREE.Texture(p as HTMLImageElement);
          put(l, slot, from, i === tiles.length - 1);
          from.dispose();
        });
        pictures.forEach(free);
        if (levels[levels.length - 1].ready.size) on.value = 1;
        notify();
        // One more try, and then the wider photo stays there.
        for (const name of failed) if (missing.has(`${name}?`)) missing.add(name); else missing.add(`${name}?`);
        // A short rest, so that a flight stays smooth.
        await pause(failed.size ? 1200 : 8);
      }
    } finally { busy = false; }
  };

  return {
    uniforms,
    defines: { SHARP_GROUND: levels.length } as Record<string, number>,
    /** Reads which files there are. Without that list the place keeps its ordinary photos. */
    async start(on: THREE.WebGLRenderer, done: () => void) {
      // Without its streets the ground is a plain photo.
      const streets = paved ? fetch(`${base}/paving.json`, { signal: stop.signal }).then((r) => (r.ok ? (r.json() as Promise<PavingFile>) : null)).catch(() => null) : null;
      const r = await fetch(`${folder}/index.json`, { signal: stop.signal });
      if (!r.ok) throw new Error(`Ground: ${r.status}`);
      const { files: names } = (await r.json()) as { files: string[] };
      for (const n of names) levels[Number(n.split("_")[0])]?.files.add(n);
      const file = await streets;
      if (gone) return;
      paving = file && pavingOf(file);
      for (const l of levels) l.texture.anisotropy = Math.min(8, on.capabilities.getMaxAnisotropy());
      renderer = on;
      notify = done;
      if (last) this.follow(last.focus, last.focus, last.away);
    },
    /** `eye` and `target` are where the camera is and what it looks at, both on the ground, and `away` how far apart they are. */
    follow(eye: Point, target: Point, away: number) {
      // People see the ground in front of the spot in the middle of the picture from closer by than the spot itself.
      const reach = Math.min(1, 260 / Math.max(1, Math.hypot(eye.x - target.x, eye.z - target.z)));
      const focus = { x: target.x + (eye.x - target.x) * 0.35 * reach, z: target.z + (eye.z - target.z) * 0.35 * reach };
      last = { focus, away };
      if (!renderer || gone) return;
      for (const l of levels) if (useful(l, away)) move(l, focus);
      const now = levels.map((l) => `${l.here?.x},${l.here?.z},${useful(l, away)}`).join();
      if (now === area) return;
      area = now;
      void work();
    },
    /** The graphics chip lost everything, so all tiles come again. */
    restore() { area = ""; for (const l of levels) { l.slots.fill(null); l.ready.clear(); l.here = null; l.box.set(1e9, 1e9, -1e9, -1e9); l.texture.needsUpdate = true; } on.value = 0; if (last) this.follow(last.focus, last.focus, last.away); },
    status: () => ({ ready: levels.map((l) => l.ready.size), waiting: wanted().length }),
    dispose() { gone = true; stop.abort(); for (const l of levels) l.texture.dispose(); blank?.dispose(); },
  };
}

/** Unpacked away from the page's own work where the browser can. The first row is the northern edge. */
async function unpacked(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") return createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }).catch(() => createImageBitmap(blob));
  const url = URL.createObjectURL(blob), image = new Image();
  try { image.src = url; await image.decode(); return image; } finally { URL.revokeObjectURL(url); }
}
