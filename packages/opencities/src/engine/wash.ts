import * as THREE from "three";
import { COAT, coatsOver } from "./coat.ts";
import { flatVertex } from "./shaders.ts";
import { washFragment } from "./wash-shaders.ts";

/** Air that moves over the ground. In `flow`, four bytes stand for each spot: how far it goes to the east and to the south, both with 128 for not at all, how much of it there is, and one that nothing reads. */
export type Drift = { wide: number; high: number; flow: Uint8Array; /** Such as "#cfeaff". */ color: string };
/** Something that changes from spot to spot over the whole land, such as how hot it gets, as a picture of colors. Its rows go from north to south. */
export type Wash = {
  /** The edges of the picture. */ box: [south: number, west: number, north: number, east: number];
  wide: number; high: number;
  /** Red, green, blue and how strongly the color covers the ground, one byte each. */ colors: Uint8Array;
  drift?: Drift;
};
type Host = {
  scene: THREE.Scene; /** The ground as it is drawn, whose shapes the colors borrow. */ terrain: { mesh: THREE.Object3D; material: THREE.Material };
  defines: Record<string, number>; uniforms: Record<string, THREE.IUniform>;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  still: boolean; wake: () => void;
};

/** After everything solid in the city, and before the names and the lines over it. */
const ORDER = 21;
/** How long one picture takes to turn into the next, in seconds. */
const TURN = 1.4;
/** Below this height of the eye over the ground, in meters, people look at houses and trees from the side, and those keep their own colors. */
const LOW = 4;
/** How strongly the colors cover the ground that people see, and what stands in front of it, such as houses and trees. */
const SEE = [[THREE.LessEqualDepth, 1], [THREE.GreaterDepth, 0.62]] as const;
/** How many spots wide the noise is that the air is drawn with. */
const NOISE = 256;

const sheetOf = (bytes: Uint8Array, wide: number, high: number) => Object.assign(new THREE.DataTexture(bytes, wide, high), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
/** The same noise every time, so that two pictures of the same view are alike. */
const noise = () => {
  const bytes = new Uint8Array(NOISE * NOISE);
  let n = 7;
  for (let i = 0; i < bytes.length; i++) { n = (n * 16807) % 2147483647; bytes[i] = n >> 11; }
  return Object.assign(new THREE.DataTexture(bytes, NOISE, NOISE, THREE.RedFormat), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true });
};

/**
 * A wash of color over the land, for something that has a value at every spot and not one for each area. It is one more coat over the shapes of
 * the ground, as in flood.ts. Houses and trees in front of the ground take on some of its color, as long as people look down on them.
 */
export function washOf({ scene, terrain, defines, uniforms, spot, still, wake }: Host) {
  const nothing = () => sheetOf(new Uint8Array(4), 1, 1);
  const own = { uFrom: { value: nothing() }, uTo: { value: nothing() }, uTurn: { value: 1 }, uFromBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uToBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uDrift: { value: nothing() }, uDriftBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uMist: { value: new THREE.Color() }, uBlows: { value: 0 }, uMark: { value: new THREE.Vector3() }, uNoise: { value: noise() }, uTime: { value: 0 } };
  const paints = SEE.map(([depthFunc, see]) => new THREE.ShaderMaterial({
    defines, vertexShader: flatVertex, fragmentShader: washFragment, uniforms: { ...uniforms, ...own, uSee: { value: see }, uBehind: { value: depthFunc === THREE.GreaterDepth ? 1 : 0 } },
    ...COAT, depthFunc,
    // Laid over what is there. The picture itself stays solid, or the page would shine through.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  })), { group, dress } = coatsOver(terrain, paints, ORDER);
  scene.add(group);
  let shown: Wash | null = null, flowing: Drift | null = null, chosen: [lat: number, lon: number] | null = null;

  /** Where a picture lies, in the scene: its corner in the northwest, and one divided by its width and by its depth. */
  const frame = (box: Wash["box"], to: THREE.Vector4) => { const [w, n] = spot([box[2], box[1]]), [e, s] = spot([box[0], box[3]]); to.set(w, n, 1 / (e - w), 1 / (s - n)); };
  return {
    get on() { return shown !== null; },
    get chosen() { return chosen; },
    /** Marks a spot with a ring on the ground around the pixel that lies there, or none. */
    choose(at: [lat: number, lon: number] | null) { chosen = at; const [x, z] = at ? spot(at) : [0, 0]; own.uMark.value.set(x, z, at && shown ? 0.56 / (own.uToBox.value.z * shown.wide) : 0); wake(); },
    /** Lets these colors take the place of the ones before, or lets them fade away with null. */
    show(next: Wash | null) {
      if (next === shown) return;
      own.uFrom.value.dispose();
      // In the middle of a turn, the picture that people see most of goes on.
      if (own.uTurn.value > 0.5) { own.uFrom.value = own.uTo.value; own.uFromBox.value.copy(own.uToBox.value); } else own.uTo.value.dispose();
      // Colors count as much as they cover, so that nothing dark shows between a color and a spot without any.
      own.uTo.value = next ? Object.assign(sheetOf(next.colors, next.wide, next.high), { premultiplyAlpha: true }) : nothing();
      if (next) frame(next.box, own.uToBox.value);
      if (next?.drift && next.drift !== flowing) {
        flowing = next.drift;
        own.uDrift.value.dispose();
        own.uDrift.value = sheetOf(flowing.flow, flowing.wide, flowing.high);
        own.uMist.value.setStyle(flowing.color, THREE.LinearSRGBColorSpace);
        frame(next.box, own.uDriftBox.value);
      }
      own.uTurn.value = still ? 1 : 0;
      shown = next;
      wake();
    },
    /** `dt` runs always, and `flow` only while the city moves. `away` is how far the eye is from the ground, in meters. It gives false once nothing is to be seen any more, and then nothing of this is needed. */
    step(dt: number, flow: number, away: number) {
      const step = still ? 1 : dt / TURN, blows = shown?.drift ? 1 : 0, { uBlows, uTurn, uTime } = own;
      uTurn.value = Math.min(1, uTurn.value + step);
      uBlows.value += Math.sign(blows - uBlows.value) * Math.min(Math.abs(blows - uBlows.value), step);
      uTime.value += flow;
      // The picture before takes a lot of memory, and nothing reads it any more.
      if (uTurn.value === 1 && own.uFrom.value.image.width > 1) { own.uFrom.value.dispose(); own.uFrom.value = nothing(); }
      paints[1].visible = away > LOW;
      const seen = shown !== null || uTurn.value < 1 || uBlows.value > 0;
      if (seen) dress();
      return seen;
    },
    status: () => ({ on: shown !== null, turned: own.uTurn.value, blows: own.uBlows.value }),
    dispose() { group.removeFromParent(); for (const paint of paints) paint.dispose(); for (const { value } of [own.uFrom, own.uTo, own.uDrift, own.uNoise]) value.dispose(); },
  };
}
export type Washed = ReturnType<typeof washOf>;
