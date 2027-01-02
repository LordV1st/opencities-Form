import * as THREE from "three";
import { directionOf, seenAt, type Sun } from "./light.ts";
import type { Ground } from "./hills.ts";

/** Where the sun stands at a moment, with what to write beside it, such as "15" for three o'clock. */
export type SunHour = Sun & { name?: string };
/** The way of the sun over one day, for people who want to know where it comes from, such as for a terrace. All words come from the page. */
export type SunDay = {
  /** From its rise to its set. */ path: Sun[]; /** Full hours in between, with the rise first and the set last. */ hours: SunHour[];
  /** Its way on the longest and on the shortest day, with as many steps each. It never leaves what lies between them. */ year: [Sun[], Sun[]];
  /** What to call north, east, south and west. */ winds: [string, string, string, string];
};
type Host = {
  scene: THREE.Scene; ground: Ground; still: boolean; wake: () => void;
  /** How many pixels a meter has that is one meter away, as the shaders of the lines use it. */ scale: THREE.IUniform<number>;
  /** Pixels of the picture for each pixel of the page. */ dense: () => number;
};
export type SunPath = ReturnType<typeof sunPathOf>;

/** How far the sun is drawn from whoever walks, in meters, so that houses in between hide it as they hide the real one. */
const AWAY = 1200;
/** How much of the free part of the map the ring fills, and how fast it gets to where the page wants it. */
const FILLS = 0.4, EASE = 6;
/** How much of it shows through what stands in front of it. */
const HIDDEN = 0.32;
/** What is only there on the map, over the ground, and not for whoever walks. */
const RING = 1;
const GOLD = "#ffc22e", PALE = "#ffe9ad", WHITE = "#ffffff";

/** Puts a corner where it belongs: `aHere.w` is 0 for a fixed direction, 1 for a share of the way from the middle to the sun, and 2 for one of the way from the ground up to it. */
const place = /* glsl */ `
  uniform vec3 uAt, uSunAt; uniform float uFar, uScale, uDense, uRoams;
  vec3 spot(vec4 here) { return uAt + uFar * (here.w < 0.5 ? here.xyz : here.w < 1.5 ? uSunAt * here.x : uSunAt * vec3(1.0, here.x, 1.0)); }
  /** Whether this belongs to the ground, where nobody who walks sees it, or to a sun that has set. */
  bool gone(float only, vec4 here) { return (only > 0.5 && uRoams > 0.5) || (here.w > 0.5 && uSunAt.y <= 0.0); }
  const vec4 NOWHERE = vec4(2.0, 2.0, 2.0, 1.0);`;
const lineVertex = /* glsl */ `
  attribute vec4 aHere, aThere; attribute vec4 aInk; attribute vec3 aLook; // which side, how many pixels wide (below 0 at the end, where the line comes from the other way), and whether it is only there on the map
  varying vec4 vInk; varying float vSide;
  ${place}
  void main() {
    vec4 a = viewMatrix * vec4(spot(aHere), 1.0), b = viewMatrix * vec4(spot(aThere), 1.0);
    vInk = aInk; vSide = aLook.x;
    // A line that runs past the eye has no side.
    vec2 way = b.xy / max(0.1, -b.z) - a.xy / max(0.1, -a.z);
    float far = max(0.1, -a.z);
    way = length(way) > 1e-6 ? normalize(way) : vec2(1.0, 0.0);
    a.xy += vec2(-way.y, way.x) * aLook.x * (0.5 * aLook.y + sign(aLook.y)) * uDense * far / uScale;
    gl_Position = gone(aLook.z, aHere) ? NOWHERE : projectionMatrix * a;
  }`;
/** A thin dark edge sets it off from bright ground. */
const lineFragment = /* glsl */ `
  uniform float uSee; varying vec4 vInk; varying float vSide;
  void main() { float off = abs(vSide), core = 1.0 - smoothstep(0.55, 0.8, off); gl_FragColor = vec4(mix(vec3(0.20, 0.13, 0.05), vInk.rgb, core), uSee * vInk.a * mix(0.4 * (1.0 - smoothstep(0.8, 1.0, off)), 1.0, core)); }`;
const bandVertex = /* glsl */ `attribute vec4 aHere; ${place} void main() { gl_Position = projectionMatrix * viewMatrix * vec4(spot(aHere), 1.0); }`;
const bandFragment = /* glsl */ `uniform float uSee; void main() { gl_FragColor = vec4(1.0, 0.80, 0.32, 0.13 * uSee); }`;
/** Dots, words and the sun always face whoever looks, and keep their size on the screen. */
const signVertex = /* glsl */ `
  attribute vec4 aHere; attribute vec4 aSign; attribute vec2 aSize; // which corner, which word (-1 for a dot and -2 for the sun) and whether it is only there on the map, then how wide it is in pixels, and how far it stands off, or below 0 how far under it
  uniform float uAspect; varying vec2 vAt; varying float vWord;
  ${place}
  void main() {
    vec4 mv = viewMatrix * vec4(spot(aHere), 1.0), middle = viewMatrix * vec4(uAt, 1.0);
    float far = max(0.1, -mv.z), px = uDense * far / uScale;
    // A word stands on the outer side of what it belongs to. Around whoever walks, that is above it.
    vec2 out_ = uRoams > 0.5 ? vec2(0.0, 1.0) : mv.xy / far - middle.xy / max(0.1, -middle.z);
    out_ = aSize.y < 0.0 || length(out_) < 1e-6 ? vec2(0.0, 1.0) : normalize(out_);
    vAt = aSign.xy; vWord = aSign.z;
    mv.xy += (out_ * aSize.y + aSign.xy * aSize.x * 0.5 * vec2(1.0, aSign.z > -0.5 ? 1.0 / uAspect : 1.0)) * px;
    gl_Position = gone(aSign.w, aHere) ? NOWHERE : projectionMatrix * mv;
  }`;
const signFragment = /* glsl */ `
  uniform float uSee, uWords, uRoams; uniform sampler2D uText; varying vec2 vAt; varying float vWord;
  void main() {
    float off = length(vAt), soft = fwidth(off);
    if (vWord > -0.5) { vec4 t = texture2D(uText, vec2(vAt.x * 0.5 + 0.5, (vWord + 0.5 - vAt.y * 0.5) / uWords)); gl_FragColor = vec4(t.rgb / max(t.a, 0.001), t.a); }
    else if (vWord > -1.5) gl_FragColor = vec4(mix(vec3(1.0, 0.98, 0.90), vec3(0.36, 0.22, 0.04), smoothstep(0.58 - soft, 0.58 + soft, off)), uSee * (1.0 - smoothstep(1.0 - 2.0 * soft, 1.0, off)));
    else {
      float disc = 1.0 - smoothstep(0.42 - soft, 0.42 + soft, off), halo = pow(max(0.0, 1.0 - off), 2.0);
      // Low over the map it would stand behind houses, and nobody would find it. Whoever walks sees how they hide it.
      gl_FragColor = vec4(mix(vec3(1.0, 0.74, 0.18), mix(vec3(1.0, 0.97, 0.80), vec3(1.0, 0.80, 0.25), smoothstep(0.1, 0.42, off)), disc), mix(1.0, uSee, uRoams) * max(disc, 0.85 * halo));
    }
    if (gl_FragColor.a < 0.004) discard;
  }`;

/** Words below each other on one picture, white with a dark edge. */
function wordPicture(words: string[]) {
  const [wide, high] = [192, 64], canvas = typeof document === "undefined" ? null : document.createElement("canvas"), g = canvas?.getContext("2d");
  if (!canvas || !g) return { texture: Object.assign(new THREE.DataTexture(new Uint8Array(4), 1, 1), { needsUpdate: true }) as THREE.Texture, aspect: wide / high, again() {} };
  const draw = () => {
    Object.assign(canvas, { width: wide, height: high * words.length });
    Object.assign(g, { font: '700 44px "Avenir Next", "Segoe UI", Roboto, Arial, sans-serif', textAlign: "center", lineJoin: "round", lineWidth: 11, strokeStyle: "rgba(32,20,8,.86)", fillStyle: "#fff" });
    words.forEach((word, i) => { const y = (i + 0.5) * high + 15; g.strokeText(word, wide / 2, y, wide - 14); g.fillText(word, wide / 2, y, wide - 14); });
  };
  draw();
  const texture = Object.assign(new THREE.CanvasTexture(canvas), { flipY: false, premultiplyAlpha: true });
  return { texture: texture as THREE.Texture, aspect: wide / high, /** Draws the words once more, after the graphics chip lost its copy. */ again() { draw(); texture.needsUpdate = true; } };
}

type Corner = readonly [x: number, y: number, z: number, kind: number];
const fixed = (at: Sun): Corner => [...seenAt(at.up, at.toward), 0], flat = (toward: number): Corner => [...directionOf(0, toward), 0];
/** Collects corners for one shape, with a few numbers for each. */
function shapeOf(names: Record<string, number>) {
  const lists = Object.fromEntries(Object.keys(names).map((name) => [name, [] as number[]])), index: number[] = [];
  let corners = 0;
  return {
    /** Four corners that make two triangles, in the order left, right, left, right. */
    quad(each: (k: number) => Record<string, readonly number[]>) {
      for (let k = 0; k < 4; k++) for (const [name, numbers] of Object.entries(each(k))) lists[name].push(...numbers);
      index.push(corners, corners + 1, corners + 2, corners + 2, corners + 1, corners + 3);
      corners += 4;
    },
    done() {
      const g = new THREE.BufferGeometry();
      for (const [name, size] of Object.entries(names)) g.setAttribute(name, new THREE.Float32BufferAttribute(lists[name], size));
      return g.setIndex(index);
    },
  };
}

/** The lines, the band of the year and the signs for a day. */
function drawn({ path, hours, year, winds }: SunDay) {
  const lines = shapeOf({ aHere: 4, aThere: 4, aInk: 4, aLook: 3 }), band = shapeOf({ aHere: 4 }), signs = shapeOf({ aHere: 4, aSign: 4, aSize: 2 }), words: string[] = [], ink = new THREE.Color();
  const line = (points: Corner[], color: string, much: number, wide: number, only = 0) => {
    const paint = [...ink.setStyle(color, THREE.LinearSRGBColorSpace).toArray(), much];
    for (let i = 1; i < points.length; i++) lines.quad((k) => {
      const [here, there] = k < 2 ? [points[i - 1], points[i]] : [points[i], points[i - 1]];
      return { aHere: here, aThere: there, aInk: paint, aLook: [k % 2 ? 1 : -1, k < 2 ? wide : -wide, only] };
    });
  };
  const sign = (at: Corner, word: number, size: number, off = 0, only = 0) => signs.quad((k) => ({ aHere: at, aSign: [k % 2 ? 1 : -1, k < 2 ? 1 : -1, word, only], aSize: [size, off] }));
  const wordOf = (name: string) => words.push(name) - 1, [longest, shortest] = year.map((way) => way.map(fixed));
  for (let i = 1; i < longest.length; i++) band.quad((k) => ({ aHere: (k % 2 ? shortest : longest)[i - (k < 2 ? 1 : 0)] }));
  line(Array.from({ length: 97 }, (_, i) => flat(i * 3.75)), WHITE, 0.75, 2, RING);
  for (let i = 0; i < 24; i++) { const long = i % 6 ? 0.965 : 0.93, [x, , z] = flat(i * 15); line([[x, 0, z, 0], [x * long, 0, z * long, 0]], WHITE, 0.75, 2, RING); }
  for (const way of [longest, shortest]) line(way, PALE, 0.7, 1.5);
  // From the ground up to the sun, and from the sun to the middle, where its light arrives.
  line([[0, 0, 0, 2], [1, 0, 0, 2]], PALE, 0.8, 1.5, RING);
  line([[0, 0, 0, 1], [1, 0, 0, 1]], GOLD, 0.95, 2.5, RING);
  line(path.map(fixed), GOLD, 1, 5);
  // Its rise and set stand under their dots, because in spring and fall those are right where east and west are.
  hours.forEach((hour, i) => { sign(fixed(hour), -1, hour.name ? 11 : 7); if (hour.name) sign(fixed(hour), wordOf(hour.name), 54, i % (hours.length - 1) ? 17 : -17); });
  winds.forEach((name, i) => sign(flat(i * 90), wordOf(name), 72, 20));
  sign([1, 0, 0, 1], -2, 74);
  return { lines: lines.done(), band: band.done(), signs: signs.done(), words };
}

/** Draws where the sun goes over a day: over the ground as a dome in the middle of the free part of the map, and for whoever walks at the sky, behind the houses that hide it. */
export function sunPathOf({ scene, ground, still, wake, scale, dense }: Host) {
  const group = new THREE.Group(), shared = { uAt: { value: new THREE.Vector3() }, uSunAt: { value: new THREE.Vector3() }, uFar: { value: 1 }, uScale: scale, uDense: { value: 1 }, uRoams: { value: 0 }, uText: { value: null as THREE.Texture | null }, uWords: { value: 1 }, uAspect: { value: 1 } };
  // First what something hides, faintly, and then what is in plain sight. Words can always be read, and the sun over the map always be found.
  const looks = ([[THREE.GreaterDepth, HIDDEN], [THREE.LessEqualDepth, 1]] as const).map(([depthFunc, see]) => ([[bandVertex, bandFragment], [lineVertex, lineFragment], [signVertex, signFragment]] as const).map(([vertexShader, fragmentShader]) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, uSee: { value: see } }, transparent: true, depthWrite: false, depthFunc, side: THREE.DoubleSide })));
  let day: SunDay | null = null, shapes: ReturnType<typeof drawn> | null = null, picture: ReturnType<typeof wordPicture> | null = null;
  /** The middle of the free part of the map and how much of its height that has, both as shares, and the same as they show right now. */
  const goal = { middle: 0.5, room: 0.8 }, now = { ...goal }, ray = new THREE.Vector3(), at = shared.uAt.value;
  const clear = () => { group.clear(); if (shapes) for (const g of [shapes.lines, shapes.band, shapes.signs]) g.dispose(); picture?.texture.dispose(); shapes = picture = null; };
  // The sun went the same way over the land of an old map or photo.
  group.userData.stays = true;
  scene.add(group);
  /** The direction in which people see this share of the height of the map, and whether there is ground. */
  const sees = (share: number, camera: THREE.PerspectiveCamera) => ray.set(0, 1 - 2 * share, 0.5).unproject(camera).sub(camera.position).normalize().y < -0.04;
  /** The spot on the ground in the middle of the free part of the map, whose ring is so many pixels of the page wide to each side. It is worked out for every picture, so it only comes close: `aimsAt` of the map goes along the ray in hundreds of steps. */
  const aim = (camera: THREE.PerspectiveCamera, look: THREE.Vector3, wide: number, height: number) => {
    at.copy(look);
    if (!sees(now.middle, camera)) {
      // From so low the middle is sky. Then it is around what people look at, or as much farther up as its lower side and the name of the wind there need.
      const flat = (camera.position.y - look.y) / camera.position.distanceTo(look), most = now.middle + now.room / 2 - (wide * flat + 34) / height;
      if (!sees(Math.min(0.5 - ray.copy(look).project(camera).y / 2, most), camera)) return;
    }
    // The ground is uneven, so its height counts where the ray gets to.
    let high = ground(look.x, look.z);
    for (let i = 0; i < 3; i++) { at.copy(camera.position).addScaledVector(ray, (high - camera.position.y) / ray.y); high = ground(at.x, at.z); }
    at.y = high;
  };
  return {
    /** Shows this day with the sun of a moment, and the ring in the free part of the map. */
    show(next: SunDay, sun: Sun, free?: { middle: number; room: number }) {
      shared.uSunAt.value.set(...seenAt(sun.up, sun.toward));
      if (free) { Object.assign(goal, free); if (!day) Object.assign(now, goal); }
      if (next !== day) {
        clear(); day = next; shapes = drawn(next); picture = wordPicture(shapes.words);
        Object.assign(shared.uText, { value: picture.texture }); shared.uWords.value = shapes.words.length; shared.uAspect.value = picture.aspect;
        const parts = [shapes.band, shapes.lines, shapes.signs];
        looks.forEach((look, i) => look.forEach((material, k) => { const mesh = new THREE.Mesh(parts[k], material); mesh.frustumCulled = false; mesh.renderOrder = 24 + i * 0.3 + k * 0.1; group.add(mesh); }));
      }
      wake();
    },
    /** `roams` is for whoever stands on the ground. */
    step(dt: number, camera: THREE.PerspectiveCamera, look: THREE.Vector3, { width, height, roams }: { width: number; height: number; roams: boolean }) {
      const k = still ? 1 : Math.min(1, dt * EASE);
      if (Math.abs(goal.middle - now.middle) + Math.abs(goal.room - now.room) > 0.001) { now.middle += (goal.middle - now.middle) * k; now.room += (goal.room - now.room) * k; wake(); }
      shared.uDense.value = dense(); shared.uRoams.value = roams ? 1 : 0;
      if (roams) { at.copy(camera.position); shared.uFar.value = Math.min(AWAY, camera.far * 0.8); }
      else { const wide = FILLS * Math.min(width, now.room * height); aim(camera, look, wide, height); shared.uFar.value = (wide * dense() * camera.position.distanceTo(at)) / scale.value; }
    },
    again() { picture?.again(); },
    /** For tests: where its middle is and how large it is, both in meters, the direction of the sun, and where the ring shows the four winds, each with how high above the ground. */
    status: () => ({ at: at.toArray(), far: shared.uFar.value, sun: shared.uSunAt.value.toArray(), winds: [0, 90, 180, 270].map((toward) => { const [x, , z] = directionOf(0, toward), east = at.x + x * shared.uFar.value, south = at.z + z * shared.uFar.value; return [east, south, at.y - ground(east, south)] as const; }) }),
    dispose() { clear(); group.removeFromParent(); for (const material of looks.flat()) material.dispose(); wake(); },
  };
}
