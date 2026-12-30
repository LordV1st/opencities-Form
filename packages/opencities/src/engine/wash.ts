import * as THREE from "three";
import { COAT, type Coated, coatsOver } from "./coat.ts";
import { washFragment, washVertex } from "./wash-shaders.ts";

/** Air that moves over the ground. In `flow`, four bytes stand for each spot: how far it goes to the east and to the south, both with 128 for not at all, how much of it there is, and one that nothing reads. */
export type Drift = { wide: number; high: number; flow: Uint8Array; /** Such as "#cfeaff". */ color: string };
/** Lets the colors rise over the ground like a blanket, the higher the more there is of something. For whoever comes close it lies flat on the ground. */
export type Rise = { /** One number for each pixel of the colors. 0 lies on the ground. The blanket rounds them off, so that no pixel shows as a step. */ heights: Uint8Array; /** How many meters 1 in `heights` stands for. */ up: number; /** How many meters lie in height between two of the waves that run down the blanket. */ waves: number };
/** Something that changes from spot to spot over the whole land, such as how hot it gets, as a picture of colors. Its rows go from north to south. */
export type Wash = {
  /** The edges of the picture. */ box: [south: number, west: number, north: number, east: number];
  wide: number; high: number;
  /** Red, green, blue and how strongly the color covers the ground, one byte each. */ colors: Uint8Array;
  drift?: Drift; rise?: Rise;
};
type Host = {
  scene: THREE.Scene; /** The ground as it is drawn, whose shapes the colors borrow. */ terrain: Coated;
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
/** From how far away, in meters, a blanket lies flat on the ground, and from where on it has all of its height. */
const FLAT = 300, FULL = 2200;
/** How strongly the colors cover the ground that people see, and what stands in front of it, such as houses and trees. */
const SEE = [[THREE.LessEqualDepth, 1], [THREE.GreaterDepth, 0.62]] as const;
/** How many spots wide the noise is that the air is drawn with. */
const NOISE = 256;

const sheetOf = (bytes: Uint8Array, wide: number, high: number, format: THREE.PixelFormat = THREE.RGBAFormat) => Object.assign(new THREE.DataTexture(bytes, wide, high, format), { unpackAlignment: 1, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
/** Rounds off the heights of a blanket: each becomes the mean of five by five of them. `most` is the largest of them all, which becomes 255, so that its slopes have as many steps as they can. */
const rounded = ({ heights: from }: Rise, wide: number, high: number) => {
  const rows = new Uint16Array(from.length), bytes = new Uint8Array(from.length), last = (high - 1) * wide, most = from.reduce((a, b) => Math.max(a, b), 1), fine = 255 / (25 * most);
  for (let y = 0, i = 0; y < high; y++) for (let x = 0; x < wide; x++, i++) rows[i] = from[i] + (x > 0 ? from[i - 1] : 0) + (x > 1 ? from[i - 2] : 0) + (x < wide - 1 ? from[i + 1] : 0) + (x < wide - 2 ? from[i + 2] : 0);
  for (let i = 0; i < bytes.length; i++) bytes[i] = Math.round((rows[i] + (i >= wide ? rows[i - wide] : 0) + (i >= 2 * wide ? rows[i - 2 * wide] : 0) + (i < last ? rows[i + wide] : 0) + (i < last - wide ? rows[i + 2 * wide] : 0)) * fine);
  return { bytes, most };
};
/** The same noise every time, so that two pictures of the same view are alike. */
const noise = () => {
  const bytes = new Uint8Array(NOISE * NOISE);
  let n = 7;
  for (let i = 0; i < bytes.length; i++) { n = (n * 16807) % 2147483647; bytes[i] = n >> 11; }
  return Object.assign(new THREE.DataTexture(bytes, NOISE, NOISE, THREE.RedFormat), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true });
};

/**
 * A wash of color over the land, for something that has a value at every spot and not one for each area. It is one more coat over the shapes of
 * the ground, as in flood.ts, and it can rise over them. Houses and trees in front of the ground take on some of its color, as long as people look down on them.
 */
export function washOf({ scene, terrain, defines, uniforms, spot, still, wake }: Host) {
  const nothing = () => sheetOf(new Uint8Array(4), 1, 1);
  const own = { uFrom: { value: nothing() }, uTo: { value: nothing() }, uTurn: { value: 1 }, uFromBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uToBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uDrift: { value: nothing() }, uDriftBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uMist: { value: new THREE.Color() }, uBlows: { value: 0 }, uMark: { value: new THREE.Vector3() }, uFromRise: { value: nothing() }, uToRise: { value: nothing() }, uUp: { value: new THREE.Vector3() }, uLifted: { value: 0 }, uStep: { value: 1 }, uNoise: { value: noise() }, uTime: { value: 0 } };
  const paints = SEE.map(([depthFunc, see]) => new THREE.ShaderMaterial({
    defines, vertexShader: washVertex, fragmentShader: washFragment, uniforms: { ...uniforms, ...own, uSee: { value: see }, uBehind: { value: depthFunc === THREE.GreaterDepth ? 1 : 0 } },
    ...COAT, depthFunc,
    // Laid over what is there. The picture itself stays solid, or the page would shine through.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  })), { group, dress, dispose } = coatsOver(terrain, paints, ORDER);
  scene.add(group);
  let shown: Wash | null = null, flowing: Drift | null = null, chosen: [lat: number, lon: number] | null = null, /** The heights of the blanket as it is drawn, from 0 to 255. */ soft: Uint8Array | null = null;
  /** What changes from one picture to the next: how it was, and how it will be. */
  const turns = [[own.uFrom, own.uTo], [own.uFromRise, own.uToRise]];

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
      // In the middle of a turn, the picture that people see most of goes on.
      const late = own.uTurn.value > 0.5;
      for (const [from, to] of turns) { (late ? from : to).value.dispose(); if (late) from.value = to.value; }
      if (late) { own.uFromBox.value.copy(own.uToBox.value); own.uUp.value.x = own.uUp.value.y; }
      // Colors count as much as they cover, so that nothing dark shows between a color and a spot without any.
      own.uTo.value = next ? Object.assign(sheetOf(next.colors, next.wide, next.high), { premultiplyAlpha: true }) : nothing();
      if (next) frame(next.box, own.uToBox.value);
      if (next?.rise) {
        const { bytes, most } = rounded(next.rise, next.wide, next.high);
        soft = bytes;
        own.uToRise.value = sheetOf(bytes, next.wide, next.high, THREE.RedFormat);
        own.uUp.value.set(own.uUp.value.x, most * next.rise.up, next.rise.waves);
        own.uStep.value = 1 / (own.uToBox.value.z * next.wide);
      } else { soft = null; own.uToRise.value = nothing(); own.uUp.value.y = 0; }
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
      if (uTurn.value === 1 && own.uFrom.value.image.width > 1) { for (const [from] of turns) { from.value.dispose(); from.value = nothing(); } own.uUp.value.x = 0; }
      own.uLifted.value = own.uUp.value.x || own.uUp.value.y ? THREE.MathUtils.smoothstep(away, FLAT, FULL) : 0;
      paints[1].visible = away > LOW;
      const seen = shown !== null || uTurn.value < 1 || uBlows.value > 0;
      if (seen) dress();
      return seen;
    },
    /** How many meters the colors lie over the ground right now, at a spot in the scene. */
    over(x: number, z: number) {
      if (!shown || !soft || !own.uLifted.value) return 0;
      const { x: w, y: n, z: across, w: down } = own.uToBox.value, i = Math.floor((x - w) * across * shown.wide), j = Math.floor((z - n) * down * shown.high);
      return i < 0 || j < 0 || i >= shown.wide || j >= shown.high ? 0 : (own.uLifted.value * own.uUp.value.y * soft[j * shown.wide + i]) / 255;
    },
    status: () => ({ on: shown !== null, chosen, turned: own.uTurn.value, blows: own.uBlows.value }),
    dispose() { dispose(); for (const { value } of [...turns.flat(), own.uDrift, own.uNoise]) value.dispose(); },
  };
}
export type Washed = ReturnType<typeof washOf>;
