import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { instrumentFragment, instrumentVertex } from "./instrument-shaders.ts";
import { cupPace, type Device, deviceOf, type Kind, PLATE, REACH, vaneTurn } from "./instrument-shapes.ts";
import { shadowPaint } from "./pillar-shaders.ts";
import { postUnder } from "./posts.ts";

/** A device that measures something, with a plate for what it says. */
export type Instrument = {
  id: string; kind: Kind; at: [lat: number, lon: number]; /** The compass direction in degrees that its front looks at. The back of the plate has the same words. */ facing: number; /** How many meters above the ground it stands, for one on a flat roof. */ up?: number;
  /** In meters. Only the post gets longer with it, and not what hangs on it. */ tall: number;
  /** What to write over it while it is marked. */ name?: string;
  /** The number, as large as the plate allows, such as "2,1 °C". */ text: string; /** A line below it, such as what the number is. */ below?: string; /** A smaller one at the foot, such as from when it is. */ note?: string;
  /** For the cups and the vane of a weather station: how many kilometers an hour it blows, and from which compass direction in degrees. Without it the cups stand still, and the vane stays where it was. */ wind?: { speed: number; from: number } | null;
  /** How full the tank is, from 0 to 1. Without it there is no water in the glass. */ filled?: number | null;
};
export type Instruments = ReturnType<typeof instrumentsOf>;
type Host = { list: Instrument[]; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>; defines?: Record<string, unknown>; /** From latitude and longitude to meters east and south of the middle of the map. */ spot: (at: [lat: number, lon: number]) => [x: number, z: number]; still: boolean; wake: () => void };

/** How long they take to come out of the ground and to sink again, in seconds, and how long the vane and the water take for most of their way to a new number. */
const RISE = 1.4, SINK = 0.5, EASE = 0.8;
/** The cups turn only for an eye within so many meters. */
const SEEN = 120;
/** The picture of a plate in pixels, and its lines: where the middle of each is, and how tall its letters are, as shares of the height. Without a note the other two get its room. */
const PIXELS = [512, Math.round((512 * PLATE.high) / PLATE.wide)] as const, LINES = { text: [0.4, 0.46], below: [0.79, 0.19] } as const, NOTED = { text: [0.33, 0.41], below: [0.65, 0.17], note: [0.86, 0.15] } as const;

/** The words of a plate, white on black. */
function wordsOf({ text, below, note }: Instrument) {
  const canvas = typeof document === "undefined" ? null : document.createElement("canvas"), g = canvas?.getContext("2d");
  if (!canvas || !g) return { texture: Object.assign(new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat), { needsUpdate: true }), again() {} };
  const [wide, high] = PIXELS, { text: first, below: second } = note ? NOTED : LINES, draw = () => {
    Object.assign(canvas, { width: wide, height: high });
    g.fillRect(0, 0, wide, high); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    for (const [words, [middle, size], weight] of [[text, first, 700], [below, second, 600], [note, NOTED.note, 600]] as const) if (words) { g.font = `${weight} ${high * size}px "Avenir Next", "Segoe UI", Roboto, Arial, sans-serif`; g.fillText(words, wide / 2, high * middle, wide * 0.92); }
  };
  draw();
  // One number for each spot is enough. The graphics chip has a copy of its own, so the canvas lets go of its pixels.
  const texture = Object.assign(new THREE.CanvasTexture(canvas), { format: THREE.RedFormat, anisotropy: 8, onUpdate: () => { canvas.width = canvas.height = 0; } });
  return { texture, /** Draws the words once more, after the graphics chip lost its copy. */ again() { draw(); texture.needsUpdate = true; } };
}

/** Devices that measure something, such as a weather station, where they stand in the city. They take taps and get marked as pillars do. */
export function instrumentsOf({ list, ground, scene, uniforms, defines = {}, spot, still, wake }: Host) {
  const sheer = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
  const dark = shadowPaint(uniforms);
  const all = list.map((it) => {
    const [x, z] = spot(it.at), y = ground(x, z) + (it.up ?? 0), turn = Math.PI - (it.facing * Math.PI) / 180, device: Device = deviceOf(it.kind, it.tall), words = wordsOf(it), group = new THREE.Group(), own = { ...uniforms, uWords: { value: words.texture as THREE.Texture }, uMarked: { value: 0 }, uFoot: { value: y } };
    const skin = (clear?: number) => new THREE.ShaderMaterial({ defines: { ...defines, ...(clear && { CLEAR: clear.toFixed(2) }) }, vertexShader: instrumentVertex, fragmentShader: instrumentFragment, uniforms: own, side: THREE.DoubleSide, ...(clear && sheer) });
    const solid = skin(), put = (shape: THREE.BufferGeometry | undefined, skin: THREE.Material, order: number) => { if (!shape) return null; const mesh = Object.assign(new THREE.Mesh(shape, skin), { renderOrder: order }); group.add(mesh); return mesh; };
    put(device.body, solid, 11);
    const cups = put(device.cups, solid, 11), vane = put(device.vane, solid, 11), water = put(device.water, skin(0.8), 11.1), glass = put(device.glass, skin(0.2), 11.2), shadow = Object.assign(new THREE.Mesh(device.body, dark), { renderOrder: 6.1, frustumCulled: false });
    for (const part of [cups, vane]) part?.position.set(...device.top!);
    if (water) water.position.y = device.bottom!;
    group.position.set(x, y, z); shadow.position.set(x, y, z); group.rotation.y = shadow.rotation.y = turn;
    scene.add(group, shadow);
    return { it, x, y, z, turn, device, words, own, group, shadow, cups, vane, water, skins: [solid, water?.material, glass?.material] };
  });
  let marked: string | null = null, /** The one that someone tapped. */ chosen: string | null = null, up = true, /** How far they are out of the ground, from 0 to 1. */ far = 0;
  const v = new THREE.Vector3(), find = (id: string | null) => all.find(({ it }) => it.id === id), mark = (id: string | null) => { marked = id; for (const { it, own } of all) own.uMarked.value = Number(it.id === id); wake(); };
  /** Takes the vane and the water on their way to what was measured, as far as `share`. */
  const settle = (share: number) => { for (const { it: { wind, filled }, turn, device, vane, water } of all) {
    if (vane && wind) { const way = vaneTurn(wind.from, turn) - vane.rotation.y; vane.rotation.y += Math.atan2(Math.sin(way), Math.cos(way)) * share; }
    if (water) { const to = THREE.MathUtils.clamp(filled ?? 0, 0, 1) * device.room!; water.visible = to > 0; water.scale.y = Math.max(0.0001, water.scale.y + (to - water.scale.y) * share); }
  } };
  const place = () => { const out = THREE.MathUtils.smoothstep(far, 0, 1); for (const { it, y, group, shadow } of all) { group.position.y = y - (1 - out) * (it.tall + 0.6); shadow.scale.y = Math.max(0.001, out); } };
  for (const { water } of all) if (water) water.scale.y = 0.0001;
  settle(1); place();
  return {
    kind: "instruments" as const,
    /** Where they stand, in the scene's meters. */
    feet: all.map(({ x, y, z, turn }) => ({ x, y, z, turn })),
    get chosen() { return chosen; },
    /** Makes one stand out, or none. */
    mark,
    /** Marks the one that someone tapped, by its id, and gives its id. With null it is let go, but still stands out. */
    choose<T extends string | null>(id: T): T { chosen = id; if (id !== null) mark(id); return id; },
    /** The middle of the chosen one. */
    get middle() { const one = find(chosen); return one ? new THREE.Vector3(one.x, one.y + one.it.tall / 2, one.z) : null; },
    /** What stands over the marked one, and where. */
    get title() { const one = up ? find(marked) : undefined; return one?.it.name ? { name: one.it.name, at: v.set(one.x, one.group.position.y + one.it.tall + 0.3, one.z) } : null; },
    /** Lets the same devices say something else. It gives false, and changes nothing, when the list has others, when one has another place or size, or when they are sinking. */
    say(next: Instrument[]) {
      const stands = (some: Instrument[]) => JSON.stringify(some.map(({ id, kind, at, facing, up, tall }) => [id, kind, at, facing, up, tall]));
      if (!up || stands(next) !== stands(all.map(({ it }) => it))) return false;
      next.forEach((it, i) => {
        const one = all[i], was = one.it; one.it = it;
        if (it.text === was.text && it.below === was.below && it.note === was.note) return;
        one.words.texture.dispose(); one.words = wordsOf(it); one.own.uWords.value = one.words.texture;
      });
      wake();
      return true;
    },
    /** Lets them sink into the ground. */
    sink() { up = false; wake(); },
    /** `eye` is where people look from, and `flow` how much time went by for what moves by itself, in seconds. It gives false once the last one is gone, and then nothing of this is needed. */
    step(dt: number, eye?: THREE.Vector3, flow = dt) {
      const to = up ? 1 : 0;
      if (far !== to) { far = still ? to : up ? Math.min(1, far + dt / RISE) : Math.max(0, far - dt / SINK); place(); wake(); }
      settle(still ? 1 : 1 - Math.exp(-dt / EASE));
      if (!still && flow > 0) for (const { it, x, y, z, cups } of all) if (cups && it.wind && it.wind.speed >= 1 && (!eye || eye.distanceTo(v.set(x, y, z)) < SEEN)) { cups.rotation.y = (cups.rotation.y - cupPace(it.wind.speed) * flow) % (Math.PI * 2); }
      return up || far > 0;
    },
    /** The device at a spot on the screen, in pixels from the top left, and how far away it is. One that a tap misses by less than `slack` pixels counts too. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): { id: string; far: number } | null {
      if (!up) return null;
      const caster = new THREE.Raycaster(); caster.setFromCamera(new THREE.Vector2((px / width) * 2 - 1, 1 - (py / height) * 2), camera);
      const hit = postUnder(caster.ray, all.map(({ it, x, y, z }) => ({ x, z, low: y, tall: it.tall, wide: REACH[it.kind] })), (slack * 2 * Math.tan((camera.fov * Math.PI) / 360)) / height);
      return hit && { id: all[hit.i].it.id, far: hit.far };
    },
    /** For pictures and tests: how far they are out of the ground, where each stands, and what moves on it. */
    status: () => ({ marked, risen: far, all: all.map(({ it, x, y, z, turn, cups, vane, water }) => ({ id: it.id, tall: it.tall, x, y, z, turn, ...(cups && { cups: cups.rotation.y }), ...(vane && { vane: vane.rotation.y }), ...(water && { water: water.scale.y }) })) }),
    /** Draws the words again after the graphics chip lost them, because their canvases are empty by then. */
    again() { for (const { words } of all) words.again(); },
    dispose() {
      for (const { group, shadow, device, words, skins } of all) { group.removeFromParent(); shadow.removeFromParent(); for (const it of [device.body, device.cups, device.vane, device.water, device.glass, words.texture, ...skins]) it?.dispose(); }
      dark.dispose();
    },
  };
}
