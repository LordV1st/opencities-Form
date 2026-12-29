import * as THREE from "three";
import type { Beast } from "./fauna-life.ts";
import { beastShadeFragment, beastShadeVertex, beastVertex, COLUMNS, JOINTS, LIMBS, SPOTS } from "./fauna-shaders.ts";
import { CLOSE, KINDS, BYTES } from "./fauna/kinds.ts";
import { bytesLater } from "./later.ts";
import { sheetFor } from "./people-shade.ts";
import { personFragment } from "./people-shaders.ts";
import { bytesOf, handOver } from "./pictures.ts";
import { drawerOf, type Drawn, sizeOf, skinOf } from "./skins.ts";

/** An animal, or what it sits on, as `site/scripts/art/fauna` writes it: how many meters one step of its corners is, how high and long it is, the spot and the axis of each joint, and the spots and lines of its shadow. */
type Shape = { id: string; unit: number; box: readonly [high: number, long: number]; joints: Rows; spots: Rows; limbs: Rows; shapes: readonly (readonly [number, number])[] };
type Rows = readonly (readonly number[])[];
export type DrawHost = { renderer: THREE.WebGLRenderer; scene: THREE.Scene; /** The city's light, haze, weather and shadows. */ uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; /** A phone shows less detail. */ small: boolean; wake: () => void };
/** How one holds itself, as in `Beast`. */
export type Held = Pick<Beast, "turn" | "size" | "open" | "pitch" | "roll" | "show" | "bends">;

/** Pixels that an animal is long on the screen for each shape, from the most detailed to the plainest, and when it still throws a shadow. */
const PIXELS = [120, 34], SHADE = 7;
/** Most animals and things at once. */
const MOST = 320;

const vectors = (list: Rows, from: number, many: number) => Array.from({ length: many }, (_, i) => new THREE.Vector3(...((list[i]?.slice(from, from + 3) ?? [0, 0, 0]) as [number, number, number])));
const fours = (list: Rows, from: number, by: number) => list.map((l) => new THREE.Vector4(...([0, 1, 2, 3].map((k) => l[from + k] / by) as [number, number, number, number])));

/** Draws animals and what they sit on, once their shapes and their picture are here. Each frame they are put in again, as with people, and each gets the shape that fits its size on the screen. */
export async function herdOf({ renderer, scene, uniforms, defines, small, wake }: DrawHost) {
  const { SHEET } = await (small ? import("./fauna/sheet-small.ts") : import("./fauna/sheet-large.ts")), sheet = await skinOf(SHEET), group = new THREE.Group(), drawer = drawerOf({ group, columns: COLUMNS, most: MOST, wake }), { rows, keep } = drawer, others = bytesOf(BYTES);
  handOver(renderer, keep(sheet));
  let end = 0;
  const kinds = new Map((KINDS as readonly Shape[]).map((k) => {
    const [high, long] = k.box, own = { ...uniforms, uBeasts: { value: drawer.table }, uPivot: { value: vectors(k.joints, 0, JOINTS) }, uAxis: { value: vectors(k.joints, 3, JOINTS) }, uHeart: { value: high / 2 } };
    const paint = keep(new THREE.ShaderMaterial({ vertexShader: beastVertex, fragmentShader: personFragment, defines, side: THREE.DoubleSide, uniforms: { ...own, uSheet: { value: sheet }, uUnit: { value: k.unit } } }));
    /** The most detailed shape of each kind is in a file of its own. */
    const close = bytesLater(async () => bytesOf((await CLOSE[k.id as keyof typeof CLOSE]()).BYTES), wake), at = drawer.shapes(k.shapes.map((size, level) => { if (!level) return { size, from: 0, file: close }; const from = end; end += sizeOf(size); return { size, from, file: () => others }; }), paint);
    let shadow: Drawn | null = null;
    const shade = () => {
      if (shadow) return shadow;
      // Spots that a kind doesn't need lie where its first one is.
      const spots = Array.from({ length: SPOTS }, (_, i) => k.spots[i] ?? k.spots[0]);
      return (shadow = drawer.add(sheetFor(new THREE.InstancedBufferGeometry()), keep(new THREE.ShaderMaterial({ vertexShader: beastShadeVertex, fragmentShader: beastShadeFragment, defines, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -4, uniforms: { ...own, uSpot: { value: vectors(spots, 0, SPOTS) }, uSpotJoints: { value: fours(spots, 3, 1) }, uSpotHold: { value: fours(spots, 7, 255) }, uLimb: { value: vectors(k.limbs, 0, LIMBS) }, uWide: { value: Math.max(...k.limbs.map((l) => Math.abs(l[2]))) } } })), 10));
    };
    return [k.id, { long: Math.max(high, long), at, shade }];
  }));
  // All kinds share their two shaders, so they are ready before the first animal shows once those of one kind are.
  const { at, shade } = kinds.get(KINDS[0].id)!;
  drawer.begin(); at(KINDS[0].shapes.length - 1); shade();
  await renderer.compileAsync(group, new THREE.PerspectiveCamera(), scene).catch(() => {});
  scene.add(group);
  return {
    /** How many meters a kind measures at most. */
    long: (id: string) => kinds.get(id)?.long ?? 0,
    begin: drawer.begin,
    /** Draws one that is `pixels` long on the screen, `lift` meters over the ground at a spot, which rises to the east and south by `rise`. */
    put(id: string, x: number, y: number, z: number, lift: number, rise: readonly [number, number], b: Held, pixels: number) {
      const kind = kinds.get(id), row = kind ? drawer.next() : -1, at = row * COLUMNS * 4;
      if (!kind || row < 0) return;
      rows.set([x, y + lift, z, b.turn, b.size, b.open, b.pitch, b.roll], at); rows.set(b.bends, at + 8); rows.set([b.show, ...rise, lift], at + 20);
      const seen = pixels * (small ? 0.75 : 1);
      drawer.put(kind.at(seen > PIXELS[0] ? 0 : seen > PIXELS[1] ? 1 : 2), row);
      if (seen > SHADE) drawer.put(kind.shade(), row);
    },
    end: drawer.end,
    dispose() { drawer.dispose(); group.removeFromParent(); },
  };
}
export type Herd = Awaited<ReturnType<typeof herdOf>>;
