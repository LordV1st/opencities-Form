import * as THREE from "three";
import { floorsOf } from "./floors.ts";
import { clearedOf, type ParkedCarsFile } from "./parked-cars.ts";
import { type Parking, type ParkingFile, parkingOf } from "./parking.ts";
import { pavingOf, type Paving, type PavingFile } from "./paving.ts";
import { GREEN, SHARP_TILE, tilesAround, unpackTiles, type SharpLevel } from "./sharp-format.mjs";

/** The sharp photos of a place: the folder they are in, and its levels from the finest to the coarsest. The site adds this to `place.json` when a place has a `ground` folder. */
export type SharpGround = { made: string; levels: SharpLevel[] };
type Point = { x: number; z: number };
type Picture = ImageBitmap | HTMLImageElement | HTMLCanvasElement;
type Level = SharpLevel & {
  /** How many tiles the texture is wide. */
  wide: number; texture: THREE.DataTexture; box: THREE.Vector4;
  /** What each place in the texture holds, or is waiting for. */
  slots: (string | null)[]; ready: Set<string>; /** The ones of them that are still without their streets. */ bare: Set<string>; here: { x: number; z: number } | null;
};
/** Where tiles come from: a folder, and which files it has for each level. `plain` is a picture that nothing is painted on, such as an old photo. */
type Source = { folder: string; files: Set<string>[]; plain: boolean };

/** Levels are drawn only while someone is close enough to see them, in meters from the camera for each meter of a pixel. */
const USEFUL = 4200;
/** And only while the view would need at least this many seconds to cross one, so a flight doesn't load what it only passes over. */
const STAY = 1.5;
/** Downloads at once, tiles put on the ground together, and how many files are kept so that turning back costs nothing. */
const AT_ONCE = 4, TOGETHER = 4, KEPT = 28;
/** Gives back a picture's memory. A phone keeps that of a canvas until it is empty. */
const free = (p?: Picture | null) => { if (!p) return; if ("close" in p) p.close(); else if (p instanceof HTMLCanvasElement) p.width = 0; };
/** How long to wait before asking again for a file that didn't come, in milliseconds. After the last one it waits until the connection is back. */
const AGAIN = [1200, 5000, 20_000, 60_000, 60_000];
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** The remainder, never below zero. */
const wrap = (n: number, m: number) => ((n % m) + m) % m;

/**
 * The ground around the spot people look at, from photos far sharper than one picture of the whole map could be.
 * With `paved`, the streets of `paving.json` are painted over the photo of each tile when it arrives, as sharp as the tile is. With `parked`, the lines of `parking.json` go over them. With `cleared`, the photographed cars of `parked-cars.json` are taken off the ground first, because real shapes stand there.
 * Each level is one texture that wraps around: a tile that comes into reach takes the place of the one that left on the other side, so nothing else is loaded or moved.
 */
export function sharpGround(base: string, { made, levels: plan }: SharpGround, small: boolean, paved = false, parked = false, cleared = false) {
  const stop = new AbortController(), own: Source = { folder: `${base}/ground/${made}`, files: plan.map(() => new Set()), plain: false };
  /** The folder that the ground shows right now. All of them are cut the same way, so they share the textures. */
  let source = own;
  const levels = plan.map((l, k): Level => {
    // A phone keeps 2048 pixels of each level, and a computer twice as many of the finer ones.
    const wide = small || k === plan.length - 1 ? 4 : 8, size = wide * SHARP_TILE, texture = new THREE.DataTexture(null, size, size);
    Object.assign(texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
    // Only room for it. The tiles bring the pixels.
    texture.source.dataReady = false;
    texture.needsUpdate = true;
    return { ...l, wide, texture, box: new THREE.Vector4(1e9, 1e9, -1e9, -1e9), slots: Array(wide * wide).fill(null), ready: new Set(), bare: new Set(), here: null };
  });
  // Up close, the same streets are drawn once more from scans of real ground.
  const floors = floorsOf(small);
  const on = { value: 0 }, uniforms = {
    ...floors.uniforms,
    uSharpOn: on, uSharpWide: { value: levels.map((l) => l.wide * SHARP_TILE * l.size) }, uSharpBox: { value: levels.map((l) => l.box) },
    ...Object.fromEntries(levels.map((l, k) => [`uSharp${k}`, { value: l.texture }])),
  };
  let renderer: THREE.WebGLRenderer | null = null, notify: () => void = () => {}, gone = false, busy = false, last: { focus: Point; away: number; at: number; /** Meters per second. */ pace: number } | null = null, landing: ReturnType<typeof setTimeout> | undefined, blank: THREE.DataTexture | null = null;
  let area = "", paving: Paving | null = null, lines: ParkingFile | null = null, parking: Parking | null = null, clear: ReturnType<typeof clearedOf> | null = null, layer: HTMLCanvasElement | null = null, /** The streets didn't come and are worth asking for again. */ missing = false;
  const files = new Map<string, Promise<Blob[]>>(), /** Files that didn't come, how often, and when to ask again. */ late = new Map<string, { times: number; at: number }>();
  let asking: ReturnType<typeof setTimeout> | undefined, streetsDue: ReturnType<typeof setTimeout> | undefined;

  /** Which files a folder has. */
  const listed = async (from: Source) => {
    const r = await fetch(`${from.folder}/index.json`, { signal: stop.signal });
    if (!r.ok) throw new Error(`Ground: ${r.status}`);
    const { files: names, plants } = (await r.json()) as { files: string[]; plants?: boolean };
    for (const n of names) from.files[Number(n.split("_")[0])]?.add(n);
    return plants;
  };
  const file = (name: string, { folder } = source) => {
    const url = `${folder}/${name}.bin`;
    let got = files.get(url);
    if (got) files.delete(url);
    else {
      got = fetch(url, { signal: stop.signal }).then(async (r) => { if (!r.ok) throw new Error(`Ground: ${r.status}`); return unpackTiles(await r.arrayBuffer()); });
      got.catch(() => { files.delete(url); });
    }
    files.set(url, got);
    for (const old of files.keys()) { if (files.size <= KEPT) break; files.delete(old); }
    return got;
  };
  /** Puts pixels in one place of a level's texture. */
  const put = (l: Level, slot: number, from: THREE.Texture, sharpen = true) => {
    l.texture.mipmapsAutoUpdate = sharpen;
    renderer!.copyTextureToTexture(from, l.texture, new THREE.Box2(new THREE.Vector2(0, 0), new THREE.Vector2(SHARP_TILE, SHARP_TILE)), new THREE.Vector2((slot % l.wide) * SHARP_TILE, Math.floor(slot / l.wide) * SHARP_TILE));
  };
  /** Empties places of a level's texture. The empty tile is kept on the graphics chip, so this sends it nothing. */
  const wipe = (l: Level, slots: number[]) => {
    if (!blank) { blank = new THREE.DataTexture(new Uint8Array(SHARP_TILE * SHARP_TILE * 4), SHARP_TILE, SHARP_TILE); blank.needsUpdate = true; renderer!.initTexture(blank); }
    slots.forEach((slot, i) => put(l, slot, blank!, i === slots.length - 1));
  };
  /** Forgets what the levels hold, so that all tiles come again. */
  const empty = () => { area = ""; for (const l of levels) { l.slots.fill(null); l.ready.clear(); l.bare.clear(); l.here = null; l.box.set(1e9, 1e9, -1e9, -1e9); } };
  const slotOf = (l: Level, x: number, z: number) => wrap(z, l.wide) * l.wide + wrap(x, l.wide);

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
    wipe(l, stale);
  };

  /** The coarsest level always helps. */
  const useful = (l: Level, { away, pace }: { away: number; pace: number }) => pace * STAY < l.size * SHARP_TILE * l.wide && (l === levels[levels.length - 1] || away <= l.size * USEFUL);
  /** The tiles still to load, the ones that help most first. */
  const wanted = () => {
    if (!last) return [];
    const now = performance.now(), list: { l: Level; x: number; z: number; key: string; name: string; rank: number }[] = [];
    levels.forEach((l, k) => {
      if (!l.here || !useful(l, last!)) return;
      for (let z = l.here.z; z < l.here.z + l.wide; z++) for (let x = l.here.x; x < l.here.x + l.wide; x++) {
        const key = `${x}_${z}`, name = `${k}_${Math.floor(x / l.across)}_${Math.floor(z / l.across)}`;
        if ((l.ready.has(key) && !l.bare.has(key)) || !source.files[k].has(name) || (late.get(`${source.folder}/${name}`)?.at ?? 0) > now) continue;
        const step = l.size * SHARP_TILE, off = Math.hypot((x + 0.5) * step - last!.focus.x, (z + 0.5) * step - last!.focus.z) / step;
        // The middle of every level comes before the edges of any.
        list.push({ l, x, z, key, name, rank: off + (levels.length - 1 - k) * 0.8 });
      }
    });
    return list.sort((a, b) => a.rank - b.rank);
  };

  const read = async <T>(name: string, keep: (file: T) => void) => {
    try {
      const r = await fetch(`${base}/${name}`, { signal: stop.signal });
      if (r.ok) keep((await r.json()) as T);
      return !r.ok && r.status !== 404;
    } catch { return true; }
  };
  /** Reads the streets, the lines between parked cars and the cars to take off the ground. If one of them fails, the others still show. Answers whether to ask again later, because the connection failed. */
  const streets = async () => {
    const again = await Promise.all([
      !paving && read<PavingFile>("paving.json", (file) => { paving = pavingOf(file); }),
      parked && !lines && read<ParkingFile>("parking.json", (file) => { lines = file; }),
      cleared && !clear && read<ParkedCarsFile>("parked-cars.json", (file) => { clear = clearedOf(file); }),
    ]);
    // Without the photographed cars there is room for the whole lines.
    if (lines) parking = parkingOf(lines, Boolean(clear));
    return again.some(Boolean);
  };

  /** Whether everything that is painted over the photos is still what it was then. */
  const same = (then: unknown[]) => [paving, lines, clear].every((part, i) => part === then[i]);

  type Want = ReturnType<typeof wanted>[number];
  const canvas = () => Object.assign(document.createElement("canvas"), { width: SHARP_TILE, height: SHARP_TILE });
  /** Paints the streets over the photo of one tile. */
  const pave = (t: Want, photo: ImageBitmap | HTMLImageElement): Picture => {
    const step = t.l.size * SHARP_TILE, square = { west: t.x * step, north: t.z * step, size: t.l.size }, layers = [...(paving?.on(square, SHARP_TILE) ?? []), ...(parking?.on(square, SHARP_TILE) ?? [])];
    if (!layers.length && !clear) return photo;
    const sheet = canvas(), g = sheet.getContext("2d"), over = (layer ??= canvas()).getContext("2d");
    // A phone short of memory gives no canvas. The photo alone is better than a hole.
    if (!g || !over) return photo;
    g.drawImage(photo, 0, 0);
    free(photo);
    clear?.(g, square, SHARP_TILE);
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
    const { plain } = source;
    try {
      const blob = (await file(t.name))[wrap(t.z, t.l.across) * t.l.across + wrap(t.x, t.l.across)];
      if (!blob?.size) return null;
      const photo = await unpacked(blob);
      return plain ? photo : pave(t, photo);
    } catch { return undefined; }
  };

  const work = async () => {
    if (busy || gone || !renderer) return;
    busy = true;
    try {
      for (let next = wanted(); next.length && !gone; next = wanted()) {
        // The files after these start on their way too.
        for (const name of [...new Set(next.map((n) => n.name))].slice(0, AT_ONCE)) void file(name).catch(() => {});
        const now = next.slice(0, TOGETHER), painted = [paving, lines, clear], from = source, pictures = await Promise.all(now.map(picture));
        if (gone) { pictures.forEach(free); return; }
        // The ground shows another year by now.
        if (from !== source) { pictures.forEach(free); continue; }
        const failed = new Set<string>(), filled = new Map<Level, [number, Picture][]>();
        now.forEach((t, i) => {
          const p = pictures[i], slot = slotOf(t.l, t.x, t.z);
          if (p === undefined) { failed.add(t.name); return; }
          // The view may have moved on while it loaded.
          if (t.l.slots[slot] !== t.key) return;
          if (p && p.width === SHARP_TILE && p.height === SHARP_TILE) filled.set(t.l, [...(filled.get(t.l) ?? []), [slot, p]]);
          t.l.ready.add(t.key);
          if (same(painted)) t.l.bare.delete(t.key); else t.l.bare.add(t.key);
        });
        // The smaller versions of a level are made once for all of its new tiles.
        for (const [l, tiles] of filled) tiles.forEach(([slot, p], i) => {
          const from = new THREE.Texture(p);
          put(l, slot, from, i === tiles.length - 1);
          from.dispose();
        });
        pictures.forEach(free);
        if (levels[levels.length - 1].ready.size) on.value = 1;
        notify();
        // Until it comes, the wider photo stays there.
        for (const name of new Set(now.map((t) => t.name))) { const url = `${from.folder}/${name}`; if (failed.has(name)) { const times = late.get(url)?.times ?? 0; late.set(url, { times: times + 1, at: performance.now() + (AGAIN[times] ?? Infinity) }); } else late.delete(url); }
        // A short rest, so that a flight stays smooth.
        await pause(8);
      }
    } finally { busy = false; }
    const soon = Math.min(...[...late.values()].map(({ at }) => at).filter((at) => at > performance.now()));
    clearTimeout(asking);
    if (soon < Infinity && !gone) asking = setTimeout(() => void work(), soon - performance.now() + 1);
  };

  /** Asks again for streets that didn't come. The ground stays a plain photo until then. */
  const askAgain = (times = 0) => {
    clearTimeout(streetsDue);
    if (gone || times >= AGAIN.length) return;
    streetsDue = setTimeout(async () => {
      const before = [paving, lines, clear];
      missing = await streets();
      if (missing) askAgain(times + 1);
      if (gone || same(before)) return;
      if (paving?.solid) floors.lay(paving, parking);
      for (const l of levels) l.bare = new Set(l.ready);
      void work();
    }, AGAIN[times]);
  };

  return {
    uniforms,
    defines: { SHARP_GROUND: levels.length } as Record<string, number>,
    /** Reads which files there are. Without that list the place keeps its ordinary photos. */
    async start(on: THREE.WebGLRenderer, done: () => void) {
      // Without its streets the ground is a plain photo.
      const reading = paved && streets();
      const plants = await listed(own);
      missing = await reading;
      if (gone) return;
      if (missing) askAgain();
      for (const l of levels) l.texture.anisotropy = Math.min(8, on.capabilities.getMaxAnisotropy());
      renderer = on;
      notify = done;
      floors.start(on, done, plants ? async (x, z) => {
        const { level, across } = GREEN, name = `${level}_${Math.floor(x / across)}_${Math.floor(z / across)}`;
        return own.files[level].has(name) ? (await file(name, own))[across * across + wrap(z, across) * across + wrap(x, across)] : undefined;
      } : null);
      if (paving?.solid) floors.lay(paving, parking);
      if (last) this.follow(last.focus, last.focus, last.away);
    },
    /** `eye` and `target` are where the camera is and what it looks at, both on the ground, and `away` how far apart they are. */
    follow(eye: Point, target: Point, away: number) {
      // People see the ground in front of the spot in the middle of the picture from closer by than the spot itself.
      const reach = Math.min(1, 260 / Math.max(1, Math.hypot(eye.x - target.x, eye.z - target.z)));
      const focus = { x: target.x + (eye.x - target.x) * 0.35 * reach, z: target.z + (eye.z - target.z) * 0.35 * reach };
      const at = performance.now(), pace = last ? Math.hypot(focus.x - last.focus.x, focus.z - last.focus.z) / Math.max(0.008, (at - last.at) / 1000) : 0, view = last = { focus, away, at, pace };
      if (!renderer || gone) return;
      // A map that draws only when something changes may not ask again once a jump is over.
      clearTimeout(landing);
      if (pace) landing = setTimeout(() => this.follow(focus, focus, away), 200);
      if (!source.plain) floors.follow(focus, away);
      for (const l of levels) if (useful(l, view)) move(l, focus);
      const now = levels.map((l) => `${l.here?.x},${l.here?.z},${useful(l, view)}`).join();
      if (now === area) return;
      area = now;
      void work();
    },
    /** The graphics chip lost everything, so all tiles come again. */
    restore() { empty(); for (const l of levels) l.texture.needsUpdate = true; on.value = 0; floors.restore(); if (last) this.follow(last.focus, last.focus, last.away); },
    /** Gets ready to show the pictures of another folder in `base` that is cut the same way, such as an old photo, or the place's own again with null. What it gives puts them on the ground, whose tiles are empty then until they arrive. */
    async other(folder: string | null) {
      const next: Source = folder === null ? own : { folder: `${base}/${folder}`, files: plan.map(() => new Set()), plain: true };
      if (folder !== null) await listed(next);
      return () => {
        if (gone || source === next) return;
        if (renderer) for (const l of levels) wipe(l, l.slots.flatMap((key, slot) => (key && l.ready.has(key) ? [slot] : [])));
        source = next;
        empty();
        if (last) this.follow(last.focus, last.focus, last.away);
      };
    },
    /** Whether tiles of the widest level are still on their way. Without them the ground is a blur. */
    rough: () => wanted().some(({ l }) => l === levels[levels.length - 1]),
    /** The connection is back, so everything that didn't come is asked for again. */
    retry() { late.clear(); void work(); floors.retry(); if (missing) askAgain(); },
    /** Whether the ground shows its own streets to someone who walks there. */
    paved: floors.ready,
    status: () => ({ ready: levels.map((l) => l.ready.size), waiting: wanted().length, ...(paved && { floor: floors.status() }) }),
    dispose() { gone = true; stop.abort(); clearTimeout(landing); clearTimeout(asking); clearTimeout(streetsDue); for (const l of levels) l.texture.dispose(); blank?.dispose(); free(layer); floors.dispose(); },
  };
}

/** Unpacked away from the page's own work where the browser can. The first row is the northern edge. */
const unpacked = (blob: Blob) => createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }).catch(() => createImageBitmap(blob));
