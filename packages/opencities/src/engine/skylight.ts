import * as THREE from "three";
import { aside, early } from "./aside.ts";
import { CROWN, crownAt } from "./closer.ts";
import type { Ground } from "./hills.ts";
import type { Deep } from "./light.ts";
import { HEIGHTS, LEVELS, SHADE, WIDER } from "./skylight-shader.ts";
import { shapeIn, tallOf } from "./tree-shapes.mjs";
import { bareOn, type Gap, nameOf, type Year } from "./trees.ts";

/** One place more than are in use, so new light is made while the old one still shows. */
const SLOTS = LEVELS + 1;
/** Half the width of the finest square, in meters, from the street and from far above. */
const LEAST = 160, MOST = 1280;
/** From this many meters away on, the light between the houses fades, and at the second number it is gone. A yard is a few pixels wide then, and the chip saves reading all of it. */
const FADES = [1100, 1900] as const;
/** How far the sun moves on until its light is worked out again, half a degree. That takes it two minutes. */
const TURN = Math.PI / 360;
/** The graphics chip works on this many rows of a square in one picture, so nobody sees it stop. */
const ROWS = 128;

/** From how high over the ground light is gathered that comes back, in meters. */
const EYE = "3.0", levels = `vec3(${HEIGHTS.map((h) => h.toFixed(1)).join(", ")})`;

const whole = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
/** Turns the pattern of directions from pixel to pixel, so that 4 by 4 of them together have looked everywhere. */
const turned = /* glsl */ `
  float turned(ivec2 at) { int x = at.x & 3, y = at.y & 3, v = x ^ y; return (float(((v & 1) << 3) | ((y & 1) << 2) | (v & 2) | ((y & 2) >> 1)) + 0.5) / 16.0; }
`;

/** Whether the sun reaches a spot, with one look at the finer picture of its shadows, or at the wide one where that ends. `reached` in shaders.ts takes four for a smooth edge, which nobody would see here. */
const reached = /* glsl */ `
  uniform sampler2DShadow uSunMap, uWideMap; uniform mat4 uSunView, uWideView; uniform float uSlack;
  bool within(vec3 s) { return max(abs(s.x - 0.5), abs(s.y - 0.5)) < 0.495; }
  float reached(vec3 p) {
    vec3 s = (uSunView * vec4(p, 1.0)).xyz * 0.5 + 0.5;
    if (within(s)) return textureLod(uSunMap, vec3(s.xy, min(s.z, 1.0) - 2.0 * uSlack), 0.0);
    s = (uWideView * vec4(p, 1.0)).xyz * 0.5 + 0.5;
    return within(s) ? textureLod(uWideMap, vec3(s.xy, min(s.z, 1.0) - 0.0002), 0.0) : 1.0;
  }
`;
/** The square that is worked out: its middle, half its width and how much of it one pixel is. */
const area = /* glsl */ `uniform vec4 uBox; uniform float uLow; float cell() { return 2.0 * uBox.z * uBox.w; }`;

/** Follows lines over the roofs and trees from every spot, and sees how high something stands in the way. */
const openFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uTops; out vec4 found;
  ${area}
  ${turned}
  const int WAYS = 12, STEPS = 10;
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy), last = textureSize(uTops, 0) - 1;
    vec4 here = texelFetch(uTops, at, 0), from = vec4(here.b + ${levels}, here.r + 0.4), open = vec4(0.0);
    float own = turned(at), start = turned(at.yx + 1);
    for (int i = 0; i < WAYS; i++) {
      float a = (float(i) + own) * 6.2831853 / float(WAYS); vec2 way = vec2(cos(a), sin(a));
      vec4 walls = vec4(0.0), leaves = vec4(0.0);
      for (int k = 0; k < STEPS; k++) {
        float far = pow(1.68, float(k) + start); ivec2 q = at + ivec2(round(way * far));
        if (any(lessThan(q, ivec2(0))) || any(greaterThan(q, last))) break;
        vec4 t = texelFetch(uTops, q, 0); float m = 1.0 / (far * cell());
        walls = max(walls, (t.r - from) * m);
        if (t.g > 0.5) leaves = max(leaves, (t.b + t.g - from) * m);
      }
      leaves = max(leaves, walls);
      walls *= walls; leaves *= leaves;
      vec4 behind = walls / (1.0 + walls);
      open += 1.0 - behind - (leaves / (1.0 + leaves) - behind) * 0.62;
    }
    open /= float(WAYS);
    // Leaves right above let some light through.
    if (here.g > 0.5) open *= 1.0 - 0.5 * smoothstep(0.0, 0.5 * here.g, here.b + here.g * 0.85 - from);
    found = open;
  }
`;

/** The color of the ground and the roofs from above, where the sun reaches them, and how high the shadows of trees lie over a spot. */
const sunnyFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uTops, uPhotoFar; uniform vec3 uWidth, uSun; out vec4 found;
  ${area} ${reached}
  void main() {
    ivec2 size = textureSize(uTops, 0); vec2 at = gl_FragCoord.xy * 2.0 / vec2(size); vec4 t = textureLod(uTops, at, 0.0);
    vec2 spot = uBox.xy + (at * 2.0 - 1.0) * uBox.z;
    vec3 photo = textureLod(uPhotoFar, vec2(spot.x, -spot.y) / (2.0 * uWidth.z) + 0.5, 0.0).rgb;
    float sunny = reached(vec3(spot.x, uLow + t.r + 0.8, spot.y));
    // Little sun gets through a crown.
    if (t.g > 0.5) { sunny *= 0.25; photo = vec3(0.17, 0.22, 0.10); }
    // On the way to the sun, a tree shades everything below the line from its top.
    vec2 way = uSun.xz / max(length(uSun.xz), 0.001); float fall = uSun.y / max(length(uSun.xz), 0.001), shade = 0.0;
    for (int k = 0; k < 48; k++) {
      float n = float(k), far = 1.0 + n * (0.9 + n * 0.03); vec2 q = at + way * far / (2.0 * uBox.z);
      if (min(q.x, q.y) < 0.0 || max(q.x, q.y) > 1.0) break;
      vec4 h = textureLod(uTops, q, 0.0);
      if (h.g > 0.5) shade = max(shade, h.b + h.g - far * fall - t.b);
    }
    found = vec4(photo * sunny * uSun.y, shade / ${SHADE}.0);
  }
`;

/** Gathers what those spots throw back, and what sunny walls do. */
const backFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uTops, uSunny; uniform vec3 uSun; uniform float uPart; out vec4 found;
  ${area} ${reached} ${turned}
  const int WAYS = 8, STEPS = 9;
  void main() {
    ivec2 small = ivec2(gl_FragCoord.xy), size = textureSize(uTops, 0), at = small * 2 + 1;
    vec4 here = texelFetch(uTops, at, 0); float eye = max(here.b + ${EYE}, 0.0), own = turned(small), start = turned(small.yx + 1); vec3 back = vec3(0.0);
    for (int i = 0; i < WAYS; i++) {
      float a = (float(i) + own) * 6.2831853 / float(WAYS), rim = -1.0, before = here.b; vec2 way = vec2(cos(a), sin(a));
      for (int k = 0; k < STEPS; k++) {
        float far = pow(1.75, float(k) + start); vec2 q = vec2(at) + way * far;
        if (min(q.x, q.y) < 0.0 || q.x >= float(size.x) || q.y >= float(size.y)) break;
        vec4 t = texelFetch(uTops, ivec2(q), 0); float m = far * cell(), up = (t.r - eye) / length(vec2(m, t.r - eye));
        if (up > rim) {
          vec2 where = uBox.xy + (q / vec2(size) * 2.0 - 1.0) * uBox.z;
          bool wall = t.r - before > 1.8 || t.r > eye + 1.0;
          // A wall faces back to where the line came from.
          float facing = max(-dot(way, uSun.xz), 0.0);
          vec3 light = wall ? vec3(0.50, 0.41, 0.34) * facing * (facing > 0.0 ? reached(vec3(where - way * cell() * 1.5, uLow + mix(max(before, t.b), t.r, 0.6)).xzy) : 0.0) : textureLod(uSunny, q / vec2(size), 0.0).rgb;
          float from = rim, to = up;
          if (uPart < 1.5) { from = min(from, 0.0); to = min(to, 0.0); back += light * (to - from); }
          else { from = max(from, 0.0); to = max(to, 0.0); back += light * (to * to - from * from); }
          rim = up;
        }
        before = t.r;
      }
    }
    found = vec4(back / float(WAYS), 1.0);
  }
`;

/**
 * Evens out the pattern of the directions, from what is no house at that height. Along its edge, a house takes what is known right outside, so a wall finds the same light a little closer or
 * farther away. `uPart` is 0 for the sky, 1 for light from below and 2 for light from walls. Both lights have half as many pixels each way.
 */
const smoothFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uRaw, uTops, uSunny; uniform float uPart, uSpan; out vec4 found;
  void main() {
    int coarse = uPart > 0.5 ? 2 : 1; ivec2 at = ivec2(gl_FragCoord.xy), last = textureSize(uTops, 0) - 1; vec4 here = texelFetch(uTops, at, 0), sum = vec4(0.0), all = vec4(0.0001);
    vec3 levels = uPart > 0.5 ? vec3(${EYE}) : ${levels};
    for (int i = -2; i < 2; i++) for (int j = -2; j < 2; j++) {
      ivec2 q = clamp(at + ivec2(i, j) * coarse, ivec2(0), last); vec4 t = texelFetch(uTops, q, 0), counts = vec4(step(t.r - t.b - 0.6, levels), step(abs(t.r - here.r), 3.0));
      sum += counts * texelFetch(uRaw, q / coarse, 0); all += counts;
    }
    found = sum / all;
    // Walls that rise from a roof, such as a dormer, see what the roof sees. Farther below one, as in a carport or the porch of a church, some light comes in from the side.
    if (uPart < 0.5) found.rgb = mix(found.rgb, found.a * vec3(0.3, here.r - here.b < levels.z ? 1.0 : 0.3, 1.0), lessThan(all.rgb, vec3(0.5)));
    if (uPart > 1.5) found.a = textureLod(uSunny, gl_FragCoord.xy / vec2(last + 1), 0.0).a;
    else if (uPart > 0.5) found.a = clamp(here.b / uSpan, 0.0, 1.0);
  }
`;

/** With darker corners, a stronger sun keeps the whole picture as bright as before. The shade and the light on the ground make up for it only where it is known how dark they are. */
const DEEP = { sun: 1.1, shade: 0.95, ground: 1.04, dark: 1.25 };
/** The same under a low sun with exact shadows, where nearly all ground lies in the shade and walls get the sun straight on. It comes on top of `USED` and `CLEAR` in light.ts. */
const LOW_SUN: typeof DEEP = { sun: 0.92, shade: 1.05, ground: 1.22, dark: 0.85 };
/** Under gray clouds and after sunset no sun makes up for the darker corners, so the light from the sky does it alone. */
const NO_SUN = { shade: 1.12, ground: 1.1 };
/** How strong each light is made. Both numbers are from 0 to 1: how much eyes have got `used` to a low sun, and how much light comes `straight` from the sun or the moon. */
export function gainsAt(used: number, straight: number) {
  const { lerp } = THREE.MathUtils, sunny = (name: keyof typeof DEEP) => lerp(DEEP[name], LOW_SUN[name], used);
  return { sun: sunny("sun"), dark: sunny("dark"), shade: lerp(NO_SUN.shade, sunny("shade"), straight), ground: lerp(NO_SUN.ground, sunny("ground"), straight) };
}

type Square = { x: number; z: number; half: number };
type Host = { /** Whether the photos and trees are there. Before that, all of it would be done twice. */ ready: () => boolean; /** Everything that stands: houses, bridges and roofs. */ blocks: () => THREE.BufferGeometry[]; /** Trees as they come in trees.bin. */ trees: () => Int16Array | null; /** Whether a tree isn't drawn at a spot. */ skips: (x: number, z: number) => boolean; /** Where the ground is open, and its trees are gone. */ gap: () => Gap | null; /** The day of the year that shows, when trees may have no leaves. */ year: () => Year | null; /** Pines and firs instead of trees with round crowns. */ conifers?: boolean; ground: Ground; small: boolean; uniforms: Record<string, THREE.IUniform>; /** The uniforms of `buildLight`. */ light: Record<string, THREE.IUniform> };

/** The square that a level should show when people look at `x` and `z` from `distance` away. It moves in steps of whole pixels, so that what is worked out again looks the same, and keeps the width that it `was` for a little longer, or a small zoom back and forth would make all of it again. */
export function squareFor(level: number, x: number, z: number, distance: number, size: number, was = 0): Square {
  const need = distance * 0.75 * WIDER ** level, half = need > was * 0.4 && need < was * 1.1 ? was : Math.min(MOST, LEAST * 2 ** Math.max(0, Math.ceil(Math.log2((distance * 0.75) / LEAST)))) * WIDER ** level, unit = ((2 * half) / size) * 16;
  return { x: Math.round(x / unit) * unit, z: Math.round(z / unit) * unit, half };
}

/** Works out the light between the houses, whenever people look at another part of the city, and again when the sun moves on. */
export function buildSkylight({ ready, blocks, trees, skips, gap, year, conifers, ground, small, uniforms: city, light }: Host) {
  const sun: THREE.IUniform<THREE.Vector3> = light.uSun;
  const size = small ? 512 : 1024, rows = small ? ROWS / 2 : ROWS;
  // First the sky of every square, then two layers of light for each. The sky stays when only the sun moves.
  const around = new THREE.WebGLArrayRenderTarget(size, size, SLOTS * 3, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), lightLayer = (slot: number) => SLOTS + slot * 2;
  const plain = { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const;
  const tops = new THREE.WebGLRenderTarget(size, size, { ...plain, type: THREE.HalfFloatType }), raw = new THREE.WebGLRenderTarget(size, size, plain), sunny = new THREE.WebGLRenderTarget(size / 2, size / 2, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const boxes = Array.from({ length: LEVELS }, () => new THREE.Vector4(0, 0, 0, 0)), layers = Array.from({ length: LEVELS }, (_, level) => new THREE.Vector2(level, lightLayer(level))), spare = new THREE.Vector2(LEVELS, lightLayer(LEVELS)), on = new THREE.Vector2(0, 1), gain = new THREE.Vector2();
  /** The lowest ground of each square and how much higher the highest is, because a pixel only has 256 steps for that. */
  const lows = boxes.map(() => new THREE.Vector2());
  const uniforms: Record<string, THREE.IUniform> = { uAround: { value: around.texture }, uAroundBox: { value: boxes }, uAroundSlot: { value: layers }, uAroundLow: { value: lows }, uAroundOn: { value: on }, uGain: { value: gain } };

  const triangle = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), screen = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(triangle), page = new THREE.Scene(), eye = new THREE.Camera();
  screen.frustumCulled = false; page.add(screen);
  const box = { value: new THREE.Vector4() }, part = { value: 0 }, shared = { uTops: { value: tops.texture }, uBox: box, uLow: { value: 0 }, uSpan: { value: 1 }, uPart: part, uRaw: { value: raw.texture }, uSunny: { value: sunny.texture }, uSun: sun, uSunMap: city.uSunMap, uSunView: city.uSunView, uSlack: city.uSlack, uWideMap: city.uWideMap, uWideView: city.uWideView, uPhotoFar: city.uPhotoFar, uWidth: city.uWidth };
  const pass = (fragmentShader: string) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: whole, fragmentShader, uniforms: shared, depthTest: false, depthWrite: false });
  const passes = { open: pass(openFragment), sunny: pass(sunnyFragment), back: pass(backFragment), smooth: pass(smoothFragment) };

  // Heights from straight above, as the top of what is solid, the height of a crown over the ground, and the ground. The highest one counts, so nothing needs sorting.
  const most = { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true } as const;
  const above = (color: string, more: THREE.ShaderMaterialParameters = {}, vertex = "vUp = position.y - uLow; gl_Position = above(position.xz);") => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: shared, vertexShader: `${area} varying float vUp; vec4 above(vec2 at) { return vec4((at - uBox.xy) / uBox.z, 0.0, 1.0); } attribute vec2 aCrown; void main() { ${vertex} }`, fragmentShader: `varying float vUp; void main() { ${color} }`, ...more });
  const earth = above("gl_FragColor = vec4(vUp, -900.0, vUp, 1.0);"), solid = above("gl_FragColor = vec4(vUp, -900.0, -900.0, 1.0);", most);
  const crowns = above(`vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; gl_FragColor = vec4(-900.0, vUp * (${CROWN.middle} + ${CROWN.high} * sqrt(1.0 - r)), -900.0, 1.0);`, most, "vUp = aCrown.x; gl_Position = above(position.xy); gl_PointSize = clamp(aCrown.y / (uBox.z * uBox.w), 1.0, 255.0);");
  const GRID = 192, field = new THREE.PlaneGeometry(2, 2, GRID, GRID).deleteAttribute("normal").deleteAttribute("uv"), stage = new THREE.Scene();
  let forest: THREE.Points | null = null, leafless = "";
  /** Which trees shade nothing now, in one word. */
  const missing = () => `${bareOn(year())}${gap() ? " open" : ""}`;
  const plant = function* () {
    const list = trees(), bare = bareOn(year()), hole = gap(), without = missing();
    if (!list || (forest && without === leafless)) return;
    const at: number[] = [], crown: number[] = [], flat = () => 0;
    for (let i = 0; i < list.length; i += 3) {
      if (i % 30000 === 29997) yield;
      // Without leaves, a tree takes little of the sun and the sky.
      const tall = tallOf(list[i + 2]) / 10, name = bare.length ? nameOf(shapeIn(list[i + 2]), tall, conifers) : null;
      if (name && bare.includes(name)) continue;
      const c = crownAt(list, i, flat);
      if (skips(c.x, c.z) || (hole && Math.max(Math.abs(c.x - hole.x), Math.abs(c.z - hole.z)) < hole.half + tall * 0.35)) continue;
      at.push(c.x, c.z, 0); crown.push(tall, c.wide);
    }
    forest?.geometry.dispose();
    leafless = without;
    forest = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("aCrown", new THREE.Float32BufferAttribute(crown, 2)), crowns);
    forest.frustumCulled = false;
  };

  const drawTo = (renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, layer: number, draw: () => void, strip?: [number, number]) => {
    const before = renderer.getRenderTarget(), auto = renderer.autoClear;
    renderer.autoClear = false;
    target.scissorTest = Boolean(strip);
    if (strip) target.scissor.set(0, strip[0], target.width, strip[1]);
    renderer.setRenderTarget(target, layer);
    aside(renderer, draw);
    target.scissorTest = false;
    renderer.setRenderTarget(before);
    renderer.autoClear = auto;
  };
  const standing = ({ x, z, half }: Square) => blocks().filter(({ boundingBox: b }) => !b || (b.max.x > x - half && b.min.x < x + half && b.max.z > z - half && b.min.z < z + half));
  /** The heights of a square. */
  const measure = function* (renderer: THREE.WebGLRenderer, square: Square) {
    const { x, z, half } = square, at = field.getAttribute("position") as THREE.BufferAttribute, row = GRID + 1;
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < row; i++) {
      for (let j = 0; j < row; j++) { const px = x + (j / GRID * 2 - 1) * half, pz = z + (i / GRID * 2 - 1) * half, y = ground(px, pz); at.setXYZ(i * row + j, px, y, pz); low = Math.min(low, y); high = Math.max(high, y); }
      if (i % 24 === 23) yield;
    }
    at.needsUpdate = true;
    shared.uLow.value = low; shared.uSpan.value = Math.max(1, high - low);
    const things: THREE.Object3D[] = [new THREE.Mesh(field, earth), ...standing(square).map((g) => new THREE.Mesh(g, solid)), ...(forest ? [forest] : [])];
    things.forEach((o, i) => { o.renderOrder = i; o.frustumCulled = false; });
    stage.add(...things);
    drawTo(renderer, tops, 0, () => renderer.render(stage, eye));
    stage.remove(...things);
  };
  /** Draws a pass strip by strip, one in each step. */
  const strips = function* (renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, material: THREE.Material, layer = 0, high = target.height) {
    for (let y = 0; y < high; y += rows) yield drawTo(renderer, target, layer, () => { screen.material = material; renderer.render(page, eye); }, [y, Math.min(rows, high - y)]);
  };
  /** Works out one square in steps, all of it or only what the sun does there. */
  const work = function* (renderer: THREE.WebGLRenderer, square: Square, sky: boolean) {
    yield* plant();
    box.value.set(square.x, square.z, square.half, 1 / size);
    yield* measure(renderer, square);
    yield;
    if (sky) { part.value = 0; yield* strips(renderer, raw, passes.open); yield* strips(renderer, around, passes.smooth, spare.x); }
    yield* strips(renderer, sunny, passes.sunny);
    for (const k of [1, 2]) { part.value = k; yield* strips(renderer, raw, passes.back, 0, size / 2); yield* strips(renderer, around, passes.smooth, spare.y + k - 1); }
  };

  /** What each level shows: the square, and which houses, trees and sun it was made with. */
  const shown: { square: Square; shape: string; lit: THREE.Vector3 }[] = [], dirty = new Set<number>();
  let cloudy = 0, job: { steps: Generator<unknown>; done: () => void; /** The sun that it began with, and whether it has moved on since. */ lit: THREE.Vector3; moved: boolean } | null = null, gone = false, wanted = true, hurry = false, turn = 0, warm = 0, /** How much of the light has come in, and from how far away people look. */ grown = 0, away = 0;
  /** Whether the graphics chip knows the passes. The first call asks for that, and nobody waits. */
  const warmed = (renderer: THREE.WebGLRenderer) => {
    if (!warm) {
      warm = 1;
      const before = renderer.getRenderTarget(), all = new THREE.Group().add(...[...Object.values(passes), earth, solid, crowns].map((m) => new THREE.Mesh(triangle, m)));
      renderer.setRenderTarget(raw);
      early(renderer, all, page).catch(() => {}).then(() => { warm = 2; });
      renderer.setRenderTarget(before);
    }
    return warm > 1;
  };
  /** The next square that needs work, or null when all of them are fine. */
  const next = (renderer: THREE.WebGLRenderer, x: number, z: number, distance: number) => {
    for (let k = 0; k < LEVELS; k++) {
      const level = (turn + k) % LEVELS, now = shown[level], wish = squareFor(level, x, z, distance, size, now?.square.half), stays = now && now.square.half === wish.half && Math.max(Math.abs(now.square.x - wish.x), Math.abs(now.square.z - wish.z)) < wish.half * 0.22;
      if (stays && !dirty.has(level)) continue;
      dirty.delete(level);
      const square = stays ? now.square : wish, list = standing(square), shape = `${list.length} ${list.reduce((sum, g) => sum + g.id, 0)} ${missing()}`, lit = sun.value.clone(), sky = !stays || now.shape !== shape;
      if (!sky && now.lit.angleTo(lit) < TURN) continue;
      turn = level + 1;
      const done = () => {
        const was = layers[level].clone();
        if (sky) { layers[level].x = spare.x; spare.x = was.x; }
        layers[level].y = spare.y; spare.y = was.y;
        // Drawn under two suns, it is made again, even if the first one is back.
        shown[level] = { square, shape, lit: job!.moved ? new THREE.Vector3() : lit }; boxes[level].set(square.x, square.z, square.half, 1 / size); lows[level].set(shared.uLow.value, shared.uSpan.value);
      };
      return { steps: work(renderer, square, sky), done, lit, moved: false };
    }
    return null;
  };
  /** Houses or the day of the year may have changed, or the sun has moved on. */
  const changed = () => { for (let level = 0; level < LEVELS; level++) dirty.add(level); };
  return {
    uniforms,
    changed,
    /** Turns it on or off, to compare. With `now` it doesn't take its time. */
    set(next: boolean, now = false) { wanted = next; hurry = now; if (!next) { job = null; changed(); } },
    growing: () => (wanted ? ready() && away < FADES[1] && (Boolean(job) || dirty.size > 0 || grown < 1) : grown > 0),
    settle(step: number, storm: number) {
      const goal = wanted && boxes.every((b) => b.w) ? 1 : 0;
      grown += (goal - grown) * (hurry ? 1 : step);
      if (Math.abs(grown - goal) < 0.004) grown = goal;
      on.x = grown * (1 - THREE.MathUtils.smoothstep(away, ...FADES)); on.y = 1 - 0.8 * storm; cloudy = storm;
    },
    /** Does the next step of the work. `x` and `z` is the spot people look at, from `distance` away. */
    follow(renderer: THREE.WebGLRenderer, x: number, z: number, distance: number) {
      away = distance;
      // What was begun belongs to a spot that people may never come back to.
      if (away >= FADES[1]) { hurry = false; if (job) { job = null; changed(); } return; }
      if (gone || !wanted || !ready() || !warmed(renderer)) return;
      do {
        job ??= next(renderer, x, z, distance);
        if (!job) { if (grown === 1) hurry = false; return; }
        if (job.lit.angleTo(sun.value) > TURN) job.moved = true;
        // The other square may be waiting, and without a job nobody would ask for another picture.
        if (job.steps.next().done) { job.done(); job = next(renderer, x, z, distance); }
      } while (hurry);
    },
    /** Makes up for darker corners, whenever `settle` in light.ts asks. The shaders do the rest. */
    deep(): Deep {
      const { sun, dark, shade, ground } = gainsAt(light.uUsed.value, light.uStraight.value * (1 - cloudy)), { lerp } = THREE.MathUtils;
      gain.set(shade, ground);
      return { sun: lerp(1, sun, on.x), dark: lerp(1, dark, on.x) };
    },
    /** How far it is, for tests. */
    status: () => ({ on: grown, busy: Boolean(job) || (wanted && hurry), squares: shown.map(({ square }) => square) }),
    /** Makes all of it again, because the graphics chip has lost it. */
    again() { job = null; shown.length = 0; grown = on.x = 0; for (const b of boxes) b.w = 0; },
    dispose() { gone = true; for (const one of [around, tops, raw, sunny, ...Object.values(passes), solid, earth, crowns, triangle, field, forest?.geometry]) one?.dispose(); },
  };
}
