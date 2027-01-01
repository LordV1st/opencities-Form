import * as THREE from "three";
import { early } from "./aside.ts";
import type { Ground } from "./hills.ts";
import { later } from "./later.ts";
import { bytesOf, handOver, picture } from "./pictures.ts";
import { SOFT_EDGES } from "./soft-edges.ts";
import { cardFragment, cardShadowFragment, cardShadowVertex, cardVertex, closeTreeFragment, closeTreeVertex, FALLS, GROWN, HALF, KINDS, OPENS, SPREAD } from "./tree-shaders.ts";
import { treesNear } from "./trees-near.ts";
import { BEECH, CONE, HARDWOOD, LARCH, OAK, OVAL, PINE, POPLAR, plain, RED, ROUND, shapeIn, SOFTWOOD, SPREADING, SPRUCE, tallOf, USUAL } from "./tree-shapes.mjs";

type Uniforms = Record<string, THREE.IUniform>;
/** Trees of one square, sorted into smaller squares so the ones near a person are found quickly. */
type Stand = { family: number; spots: Float32Array; under: Float32Array; /** Where each smaller square starts in the list. */ starts: Uint32Array; west: number; north: number; middle: THREE.Vector3; cards: THREE.Mesh; shadow: THREE.Mesh; /** The trees where the ground opens, with the height of their feet. */ sinks?: [k: number, foot: number][] };
/** A tree close by: how many times its own height it is away, and where it stands. */
export type Found = [times: number, stand: Stand, k: number];
/** Where the ground opens, how far that reaches to each side, and how far the trees there have sunk into it, from 0 to 1. */
export type Gap = { x: number; z: number; half: number; by: number };
/** `numbers` holds five for each tree: east, south, how tall it is, a number that varies it, and its shape in tree-shapes.mjs. */
export type Planted = { numbers: number[]; cx: number; cz: number };

/** What scripts/art/trees made: the shapes for up close, and pictures of the same trees for everything farther away. A phone gets the small pictures, or the same ones in a form that stays packed on its graphics chip. */
const SHEETS = {
  broadleaf: { shapes: () => import("./trees/broadleaf.ts"), large: () => import("./trees/broadleaf-large.ts"), small: () => import("./trees/broadleaf-small.ts"), astc: () => import("./trees/broadleaf-astc.ts") },
  conifers: { shapes: () => import("./trees/conifers.ts"), large: () => import("./trees/conifers-large.ts"), small: () => import("./trees/conifers-small.ts"), astc: () => import("./trees/conifers-astc.ts") },
  woods: { shapes: () => import("./trees/woods.ts"), large: () => import("./trees/woods-large.ts"), small: () => import("./trees/woods-small.ts"), astc: () => import("./trees/woods-astc.ts") },
};
type Kind = { /** Its number on the sheet of pictures. */ picture: number; /** What the colors of its leaves are multiplied with. */ tint?: readonly [number, number, number] };
/** The kinds of trees on each sheet. A larch has the build of a spruce, with much paler needles, and a tree with dark red leaves is a maple in another color. */
const FAMILIES: Record<keyof typeof SHEETS, readonly Kind[]> = {
  broadleaf: [...[0, 1, 2, 3].map((picture) => ({ picture })), { picture: 2, tint: [0.82, 0.37, 0.56] }],
  conifers: [0, 1].map((picture) => ({ picture })),
  woods: [...[0, 1, 2, 3, 4, 5].map((picture) => ({ picture })), { picture: 5, tint: [1.75, 1.75, 1.15] }],
};
const [ACORN, LIME, MAPLE, YOUNG, COPPER] = [0, 1, 2, 3, 4], [FAGUS, BIRCH, ALDER, ASPEN, SCOTS, FIR, LARIX] = [0, 1, 2, 3, 4, 5, 6];
/** Trees that have their own dates in the year. Small ones may be any tree, and go with the others that are young. */
export type TreeName = "oak" | "lime" | "maple" | "young" | "beech" | "birch" | "alder" | "poplar" | "larch";
/** Days of the year: when the first leaves are open, when half of them have turned, and when half have fallen. */
export type Leafing = { leaf: number; color: number; fall: number };
export type Year = { day: number; trees: Record<TreeName, Leafing> };
/** What each kind of tree is called in a year, and the color its leaves turn to, as many times their own brightness. Nobody measured the colors. A name that is missing stays green all year. */
const TURNS: Record<keyof typeof SHEETS, readonly ([name: TreeName, color: readonly [number, number, number]] | null)[]> = {
  broadleaf: [["oak", [1.75, 1.22, 0.62]], ["lime", [1.95, 1.62, 0.55]], ["maple", [2.2, 1.6, 0.5]], ["young", [1.7, 1.36, 0.62]], ["maple", [1.8, 0.82, 0.66]]],
  conifers: [null, null],
  // An alder drops its leaves while they are green.
  woods: [["beech", [1.95, 1.16, 0.55]], ["birch", [2.1, 1.7, 0.52]], ["alder", [1.1, 1.05, 0.62]], ["poplar", [2.0, 1.65, 0.54]], null, null, ["larch", [1.9, 1.45, 0.55]]],
};
/** Leaves that were always there and never turn. */
const EVERGREEN: Leafing = { leaf: -1e4, color: 1e4, fall: 1e4 };
/** What the usual tree of a shape is called in a year, or null when it stays green, as every shape without a picture does. */
export function nameOf(shape: number, tall: number, conifers = false): TreeName | null {
  if (!conifers && ![shape, plain(shape)].some((s) => LEAFED.has(s))) return null;
  const [family, kind] = kindOf(shape, tall, 0, conifers);
  return TURNS[family ? "woods" : conifers ? "conifers" : "broadleaf"][kind]?.[0] ?? null;
}
/** The trees that have few leaves or none on a day. */
export const bareOn = (year: Year | null): TreeName[] => (year ? (Object.keys(year.trees) as TreeName[]).filter((name) => year.day < year.trees[name].leaf + 10 || year.day > year.trees[name].fall) : []);
/** Whether on a day all trees with these dates still have every leaf, or none has any left. `season` in tree-shaders.ts says how many each of them has. */
export const crownOn = (day: number, { leaf, fall }: Leafing) => (day - SPREAD >= leaf + OPENS[1] && day + SPREAD <= fall + FALLS[0] ? "full" : day + SPREAD <= leaf + OPENS[0] || day - SPREAD >= fall + FALLS[1] ? "bare" : "some");
/** The shapes that every place has pictures for, and the ones that need the pictures of a wood. */
export const PICTURED = { broadleaf: [USUAL, ROUND, SPREADING, OVAL, RED], conifers: [USUAL, CONE], woods: [OAK, BEECH, HARDWOOD, SOFTWOOD, POPLAR, PINE, LARCH, SPRUCE] } as const;
const LEAFED = new Set<number>([...PICTURED.broadleaf, ...PICTURED.woods]);

/** Which family a tree belongs to, 0 for the place's own and 1 for the woods, and which kind of it. Small ones are young trees with leaves almost to the ground. */
export function kindOf(shape: number, tall: number, variation: number, conifers = false): [family: number, kind: number] {
  const pick = (variation * 7.77) % 1;
  if (conifers) return [0, pick < 0.7 ? 0 : 1];
  if (shape === PINE) return [1, SCOTS];
  if (shape === SPRUCE) return [1, FIR];
  if (shape === LARCH) return [1, LARIX];
  if (shape === RED) return [0, COPPER];
  if (tall < 5.5) return [0, YOUNG];
  if (shape === OAK) return [0, ACORN];
  if (shape === BEECH) return [1, FAGUS];
  if (shape === POPLAR) return [1, ASPEN];
  // The state's map names these two only as groups, so their most common trees take turns.
  if (shape === HARDWOOD) return [0, pick < 0.65 ? MAPLE : LIME];
  if (shape === SOFTWOOD) return [1, pick < 0.45 ? BIRCH : ALDER];
  return [0, pick < 0.42 ? ACORN : pick < 0.74 ? LIME : MAPLE];
}
type Shape = { cards: number; corners: number; index: number; bark: readonly number[]; wide: number };

/** Unpacked on the page itself, the pictures of all trees froze a phone twice, for about half a second each time. */
const painting = async (url: string, wrap: THREE.Wrapping = THREE.ClampToEdgeWrapping) => Object.assign(await picture(url), { wrapS: wrap, wrapT: wrap, minFilter: THREE.LinearMipmapLinearFilter, premultiplyAlpha: false, colorSpace: THREE.NoColorSpace, needsUpdate: true, userData: { url } });
const FINE = 16;
/** How far the camera may move before the nearest trees are looked up again, in meters. */
const SLACK = 5;

/** How far the camera may move and turn before it is looked up again which of them are in the picture, in meters and radians. */
const STEP = 1, TURN = 0.05;
/** Whether trees have grown in. Each frame adds a share of what is missing, so they never get to exactly 1. */
export const fullSize = (grown: number) => grown > 0.99;
/** How far a tree reaches from its middle, in its own height, also while a gust bends it. */
const REACH = 1.15;

/** How many spots in each direction know how much light reaches them, inside a tree that is 1 tall. */
const LIT = 16;

/** The branches and leaves of every shape, unpacked, and the light inside the crowns. A card is a flat square with a picture of a bough on it. */
function unpack(shapes: readonly Shape[], text: string) {
  const bytes = bytesOf(text), view = new DataView(bytes.buffer), inside = new Uint8Array(shapes.length * LIT ** 3 * 4);
  let from = 0;
  const short = (at: number) => view.getInt16(at, true) / 25000, tiny = (at: number) => view.getInt8(at) / 127;
  // Plain numbers in lists of their final size, because a wood has hundreds of thousands of them and a phone would stutter.
  const trees = shapes.map(({ cards, corners, index }, kind) => {
    const n = (cards * 4 + corners) * 3, position = new Float32Array(n), normal = new Float32Array(n), sheet = new Float32Array(n), feet = new Float32Array(n), faces = new Uint16Array(cards * 6 + index);
    let v = 0, f = 0;
    for (let i = 0; i < cards; i++, from += 12) {
      const first = v / 3;
      for (let c = 0; c < 4; c++, v += 3) {
        const across = c === 1 || c === 2 ? 1 : 0, up = c > 1 ? 1 : 0;
        for (let k = 0; k < 3; k++) { const foot = short(from + k * 2); feet[v + k] = foot; position[v + k] = foot + (tiny(from + 6 + k) / 4) * (across - 0.5) + (tiny(from + 9 + k) / 4) * up; }
        normal[v + 1] = 1;
        sheet[v] = (kind + 0.005 + across * 0.99) / shapes.length; sheet[v + 1] = ((i % 2) + 0.005 + up * 0.99) / 2; sheet[v + 2] = 1 + ((i * 0.618) % 1);
      }
      for (const o of [0, 1, 2, 0, 2, 3]) faces[f++] = first + o;
    }
    const base = v / 3;
    for (let i = 0; i < corners; i++, from += 9, v += 3) for (let k = 0; k < 3; k++) { position[v + k] = feet[v + k] = short(from + k * 2); normal[v + k] = tiny(from + 6 + k); }
    for (let i = 0; i < index; i++, from += 2) faces[f++] = base + view.getUint16(from, true);
    inside.set(bytes.subarray(from, (from += LIT ** 3 * 4)), kind * LIT ** 3 * 4);
    return { position: new THREE.BufferAttribute(position, 3), normal: new THREE.BufferAttribute(normal, 3), aLeaf: new THREE.BufferAttribute(sheet, 3), aFoot: new THREE.BufferAttribute(feet, 3), index: new THREE.BufferAttribute(faces, 1), /** Where its wood starts in the list. The leaves come before. */ wood: cards * 6 };
  });
  // The grids of all shapes stand one above the other.
  return { trees, inside: Object.assign(new THREE.Data3DTexture(inside, LIT, LIT, LIT * shapes.length), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true }) };
}

/** Trees that show their branches and leaves up close, and a picture of the same tree from farther away. Each picture is two triangles, so a whole forest costs less than one detailed landmark. `grown` is how far they have grown in, from 0 to 1. */
export async function treeKit({ scene, light, uniforms, defines, grown, conifers = false, small, astc, scale, sees, shadowOf, heights, wake }: { scene: THREE.Scene; light: Uniforms; uniforms: Uniforms; defines: Record<string, number>; grown: THREE.IUniform<number>; conifers?: boolean; small: boolean; /** Whether the graphics chip `readsAstc`. */ astc: boolean; /** How many pixels something 1 m wide takes from 1 m away. */ scale: THREE.IUniform<number>; /** The same with all pixels, see build.ts. */ sees: { readonly value: number }; shadowOf: (vertexShader: string, geometry: THREE.BufferGeometry, fragmentShader?: string, uniforms?: Uniforms) => THREE.Mesh; /** How high the ground is at a spot, or nothing where all of it is flat. */ heights?: Ground; /** Asks for a new picture when something arrived late. */ wake: () => void }) {
  const fill = <T,>(list: T[], rest: T) => Array.from({ length: KINDS }, (_, i) => list[i] ?? rest), close = { value: 0 };
  const card = new THREE.PlaneGeometry(2, 2), day = { value: 0 }, /** What a texture is read as before it is there. */ blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  blank.needsUpdate = true;
  let year: Year | null = null, /** Whether any tree has lost some of its leaves. */ thinning = false, warmed: Promise<unknown> | null = null;
  const spares: THREE.Material[] = [];
  /** Compiles a tree's shader with the year or without. In a place that shows no year it costs nothing. */
  const dated = (m: THREE.Material | THREE.Material[]) => { for (const one of [m].flat() as THREE.ShaderMaterial[]) { const { YEAR, ...rest } = one.defines ?? {}; one.defines = year ? { ...rest, YEAR: 1 } : rest; one.needsUpdate = true; } };
  const turn = ({ name, own, near }: { name: keyof typeof SHEETS; own: Uniforms; near: { g: THREE.BufferGeometry; wood: number }[][] }) => TURNS[name].forEach((t, i) => {
    const dates = (t && year?.trees[t[0]]) || EVERGREEN;
    (own.uLeafing.value as THREE.Vector3[])[i].set(dates.leaf, dates.color, dates.fall);
    // The leaves come before the wood, and without any nothing is worked out for them.
    for (const { g, wood } of near[i]) g.setDrawRange(year && crownOn(year.day, dates) === "bare" ? wood : 0, Infinity);
  });
  /** Up close: at most this many trees with real leaves, shared by all kinds. */
  const most = small ? 220 : 420, stands = new Set<Stand>();

  /** Everything that trees on one sheet of pictures share. */
  const family = async (name: keyof typeof SHEETS, grown: THREE.IUniform<number>) => {
    const [{ SHAPES, BYTES, BOUGHS, BARK }, { SIDE: side, COLOR, LIGHT }] = await Promise.all([SHEETS[name].shapes(), SHEETS[name][!small ? "large" : astc ? "astc" : "small"]()]), kinds = FAMILIES[name], of = <T,>(what: (shape: Shape) => T) => kinds.map(({ picture }) => what(SHAPES[picture]));
    const { trees: shapes, inside } = unpack(SHAPES, BYTES), [boughs, bark, trees, lit] = await Promise.all([painting(BOUGHS), painting(BARK, THREE.RepeatWrapping), painting(COLOR), painting(LIGHT)]), pictures = [boughs, bark, trees, lit, inside];
    boughs.anisotropy = 4;
    const own: Uniforms = {
      ...light, ...uniforms, uGrown: grown, uClose: close, uScale: scale, uSide: { value: side }, uTrees: { value: trees }, uLit: { value: lit }, uBoughs: { value: boughs }, uBarkPicture: { value: bark }, uInside: { value: inside }, uKinds: { value: SHAPES.length },
      uSheet: { value: new THREE.Vector2(2, Math.ceil(shapes.length / 2)) }, uPicture: { value: fill(kinds.map((k) => k.picture), 0) }, uTint: { value: fill(kinds.map((k) => new THREE.Vector3(...(k.tint ?? [1, 1, 1]))), new THREE.Vector3(1, 1, 1)) },
      uDay: day, uBare: { value: blank }, uFiner: { value: 0 }, uBarked: { value: fill([], 0) }, uLeafing: { value: Array.from({ length: KINDS }, () => new THREE.Vector3()) }, uAutumn: { value: fill(TURNS[name].map((t) => new THREE.Vector3(...(t?.[1] ?? [1, 1, 1]))), new THREE.Vector3(1, 1, 1)) },
      uWide: { value: fill(of((s) => s.wide), 0) }, uBark: { value: fill(of((s) => new THREE.Vector3(...s.bark)), new THREE.Vector3()) },
    };
    // What people see first of a tree is drawn first, so that most of what it hides is skipped.
    const paint = (more: Record<string, unknown>, edges = true) => new THREE.ShaderMaterial({ defines: { ...defines, ...more }, vertexShader: closeTreeVertex, fragmentShader: closeTreeFragment, uniforms: own, side: THREE.DoubleSide, ...(edges && SOFT_EDGES) });
    const woodPaint = paint({ GROWN: 1, LEAF: "false" }, false), leafPaint = paint({ GROWN: 1, LEAF: "true" }), growingPaint = paint({ LEAF: "vLeaf.z > 0.5" });
    const cardPaint = new THREE.ShaderMaterial({ defines, vertexShader: cardVertex, fragmentShader: cardFragment, uniforms: own, ...SOFT_EDGES });
    /** Trees of one kind up close: those with all of their own leaves, and those that still get them. */
    const near = kinds.map(({ picture }) => [[woodPaint, leafPaint], growingPaint].map((paint) => {
      const shape = shapes[picture], g = new THREE.InstancedBufferGeometry();
      for (const name of ["position", "normal", "aLeaf", "aFoot"] as const) g.setAttribute(name, shape[name]);
      g.setIndex(shape.index);
      if (Array.isArray(paint)) { g.addGroup(shape.wood, shape.index.count - shape.wood, 0); g.addGroup(0, shape.wood, 1); }
      return { ...treesNear(g, paint, most), wood: shape.wood };
    }));
    return { name, /** What each kind is called in a year, or null when it stays green. */ names: TURNS[name].map((t) => t?.[0] ?? null), kinds, side, own, pictures, cardPaint, paints: [woodPaint, leafPaint, growingPaint, cardPaint], near, meshes: near.flat() };
  };
  const families: Awaited<ReturnType<typeof family>>[] = [], shapes = new Set<number>(), /** The trees up close. Whoever hides what belongs to today hides this group. Which of them show is decided inside it. */ crowns = new THREE.Group();
  scene.add(crowns);
  let side = Infinity;
  const add = async (name: keyof typeof SHEETS, grown: THREE.IUniform<number>) => {
    const made = await family(name, grown);
    families.push(made);
    fallen.here?.join(made);
    if (year) { turn(made); dated(made.paints); }
    crowns.add(...made.meshes.map(({ m }) => m));
    side = Math.min(side, made.side);
    for (const shape of PICTURED[name]) shapes.add(shape);
    return made.pictures;
  };
  let painter: THREE.WebGLRenderer | null = null;
  const anew = () => { drawn.from.setX(NaN); wake(); };
  /** The branches of trees that have lost leaves, which only some days of the year need, and the leaves on the ground and in the air. */
  const bare = later(async () => {
    const kit = (await import("./bare.ts")).bareOf({ crowns, defines, small, most, blank, sheets: families, wake: anew });
    if (painter) await early(painter, kit.sample(), scene).catch(() => {});
    return kit;
  }, anew);
  const fallen = later(async () => (await import("./fallen.ts")).fallenOf({ crowns, defines, small, heights }), () => {
    for (const f of families) fallen.here!.join(f);
    for (const { family, shadow } of stands) fallen.here!.under(family, shadow);
    fallen.here!.show(year); anew();
  });
  const everywhere = await add(conifers ? "conifers" : "broadleaf", grown);

  let gap: Gap | null = null;
  /** A place opens the ground at one spot only, so its trees are looked up once. */
  const sinkIn = (s: Stand, { x, z, half, by }: Gap) => {
    const reach = half + 20, wide = 2 * (s.middle.x - s.west), long = 2 * (s.middle.z - s.north);
    if (x < s.west - reach || z < s.north - reach || x > s.west + wide + reach || z > s.north + long + reach) return;
    s.sinks ??= Array.from({ length: s.under.length / 4 }, (_, k): [number, number] => [k, s.under[k * 4]]).filter(([k]) => Math.max(Math.abs(s.spots[k * 4] - x), Math.abs(s.spots[k * 4 + 1] - z)) < half + s.spots[k * 4 + 2] * 0.35);
    for (const [k, foot] of s.sinks) s.under[k * 4] = foot - by * (s.spots[k * 4 + 2] + 2);
    s.cards.geometry.getAttribute("aGround").needsUpdate = true;
  };

  const plant = ({ numbers, cx, cz }: Planted, cell: number, radius: number, middle: number, feet: (x: number, z: number, tall: number) => [number, number, number]) => {
    const count = numbers.length / 5, west = cx - cell / 2, north = cz - cell / 2, step = cell / FINE, inOf = (v: number, from: number) => Math.min(FINE - 1, Math.max(0, Math.floor((v - from) / step)));
    const where = Uint16Array.from({ length: count }, (_, i) => inOf(numbers[i * 5 + 1], north) * FINE + inOf(numbers[i * 5], west)), kinds = Array.from({ length: count }, (_, i) => kindOf(numbers[i * 5 + 4], numbers[i * 5 + 2], numbers[i * 5 + 3], conifers));
    const clear = families.map(({ own, cardPaint }, family) => {
      const order = Uint32Array.from(kinds.flatMap(([f], i) => (f === family ? [i] : []))).sort((a, b) => where[a] - where[b]);
      if (!order.length) return () => {};
      const spots = new Float32Array(order.length * 4), under = new Float32Array(order.length * 4), starts = new Uint32Array(FINE * FINE + 1);
      order.forEach((i, k) => {
        const [x, z, tall, variation] = numbers.slice(i * 5, i * 5 + 4);
        spots.set([x, z, tall, variation], k * 4);
        under.set([...feet(x, z, tall), kinds[i][1]], k * 4);
        starts[where[i] + 1] = k + 1;
      });
      for (let i = 1; i < starts.length; i++) starts[i] = Math.max(starts[i], starts[i - 1]);
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute("position", card.attributes.position); g.setIndex(card.index);
      g.setAttribute("aTree", new THREE.InstancedBufferAttribute(spots, 4)); g.setAttribute("aGround", new THREE.InstancedBufferAttribute(under, 4));
      g.instanceCount = order.length;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, middle, cz), radius);
      const cards = new THREE.Mesh(g, cardPaint), shadow = shadowOf(cardShadowVertex, g, cardShadowFragment, { uTrees: own.uTrees, uSheet: own.uSheet, uWide: own.uWide, uPicture: own.uPicture, uGrown: own.uGrown, uGale: own.uGale, uTime: own.uTime, uDay: day, uLeafing: own.uLeafing, uBare: own.uBare });
      cards.renderOrder = 11;
      cards.matrixAutoUpdate = false;
      scene.add(cards);
      if (year) dated(shadow.material);
      const stand: Stand = { family, spots, under, starts, west, north, middle: new THREE.Vector3(cx, middle, cz), cards, shadow };
      fallen.here?.under(family, shadow);
      stands.add(stand);
      if (gap) sinkIn(stand, gap);
      return () => { stands.delete(stand); scene.remove(cards, shadow); g.dispose(); for (const m of [shadow.material].flat()) m.dispose(); };
    });
    last.set(NaN, NaN, NaN);
    return () => { for (const c of clear) c(); last.set(NaN, NaN, NaN); };
  };

  const last = new THREE.Vector3(NaN, NaN, NaN), view = new THREE.Frustum(), sight = new THREE.Matrix4(), from = new THREE.Vector3(), way = new THREE.Quaternion(), ball = new THREE.Sphere();
  /** What the close trees were last put in for: where the camera stood, which way it looked and through which lens, how far leaves reach, and which families have grown up. */
  const drawn = { from: new THREE.Vector3(NaN, NaN, NaN), way: new THREE.Quaternion(), lens: new THREE.Matrix4(), close: 0, grown: 0 };
  let /** The trees with real leaves, the nearest first, as `gather` finds them. */ chosen: Found[] = [];
  let lastMost = 0, goal = 0, end = 0, then = 0, /** How often the pictures were lost, and the last time that they came back. */ lost = 0, back = 0;
  /** Finds the trees that get real leaves, whenever the camera has moved a few steps. */
  const gather = (eye: THREE.Vector3, limit: number) => {
    if (limit === lastMost && last.distanceTo(eye) < SLACK) return;
    last.copy(eye); lastMost = limit;
    // A picture may be drawn a little larger than it was taken. Closer than that, a tree needs its leaves.
    const want = Math.min(small ? 11 : 12, sees.value / (side * 0.95)), reach = want * 40 + SLACK, found: Found[] = [];
    for (const s of stands) {
      const step = (s.middle.x - s.west) * 2 / FINE;
      if (eye.x < s.west - reach || eye.z < s.north - reach || eye.x > s.west + step * FINE + reach || eye.z > s.north + step * FINE + reach) continue;
      for (let j = Math.max(0, Math.floor((eye.z - reach - s.north) / step)); j <= Math.min(FINE - 1, Math.floor((eye.z + reach - s.north) / step)); j++) for (let i = Math.max(0, Math.floor((eye.x - reach - s.west) / step)); i <= Math.min(FINE - 1, Math.floor((eye.x + reach - s.west) / step)); i++) {
        for (let k = s.starts[j * FINE + i]; k < s.starts[j * FINE + i + 1]; k++) {
          const tall = s.spots[k * 4 + 2], away = Math.hypot(s.spots[k * 4] - eye.x, s.under[k * 4] + tall / 2 - eye.y, s.spots[k * 4 + 1] - eye.z), times = Math.max(0, away - SLACK) / tall;
          if (times < want) found.push([times, s, k]);
        }
      }
    }
    found.sort((a, b) => a[0] - b[0]);
    // In a wood, more or fewer trees fit in from step to step. The border between leaves and pictures follows slowly, and never beyond the last tree that has leaves.
    end = found.length > limit ? found[limit][0] : want; goal = found.length > limit * 0.85 ? Math.min(end, found[Math.floor(limit * 0.85)][0]) : want;
    chosen = found.slice(0, limit);
    drawn.from.setX(NaN);
  };
  /** The trees with real leaves that are in the picture, and a few beside it, so that a small move changes nothing. It runs before each picture, because a photo is drawn in tiles, and two cities beside each other are seen by different cameras. */
  const show = (camera: THREE.Camera) => {
    if (back < lost) return;
    const grown = families.reduce((n, { own }, i) => n + (fullSize(own.uGrown.value) ? 1 << i : 0), 0);
    from.setFromMatrixPosition(camera.matrixWorld); way.setFromRotationMatrix(camera.matrixWorld);
    if (from.distanceTo(drawn.from) < STEP && way.angleTo(drawn.way) < TURN && camera.projectionMatrix.equals(drawn.lens) && Math.abs(close.value - drawn.close) < 0.01 * drawn.close && grown === drawn.grown) return;
    drawn.from.copy(from); drawn.way.copy(way); drawn.lens.copy(camera.projectionMatrix); drawn.close = close.value; drawn.grown = grown;
    view.setFromProjectionMatrix(sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const { meshes } of families) for (const m of meshes) m.clear();
    const seen = chosen.filter(([, stand, k]) => {
      const { family, spots, under } = stand, tall = spots[k * 4 + 2], away = from.distanceTo(ball.center.set(spots[k * 4], under[k * 4] + tall / 2, spots[k * 4 + 1]));
      ball.radius = tall * REACH + STEP + away * TURN;
      if (away > tall * (close.value + 1) + STEP || !view.intersectsSphere(ball)) return false;
      // A little earlier than the shader would, because it knows the spot only roughly. Until then a tree looks the same with either.
      families[family].near[under[k * 4 + 3]][grown >> family & 1 && away + STEP < tall * close.value * GROWN * 0.98 ? 0 : 1].put(stand, k);
      return true;
    });
    fallen.here?.from(seen); if (year) bare.here?.from(seen, year);
    for (const { meshes } of families) for (const m of meshes) m.send();
  };
  scene.onBeforeRender = (_, __, camera) => show(camera);

  return {
    /** Hands the pictures to the graphics chip before the first tree is drawn, and builds the shaders. */
    ready(renderer: THREE.WebGLRenderer) {
      painter = renderer;
      everywhere.forEach((p) => handOver(renderer, p));
      // Trees with all of their leaves come only once someone is close, and the map must not stand still then.
      void early(renderer, crowns, scene).catch(() => {});
    },
    /** Gets the pictures again after the graphics chip lost them. Until then no tree is drawn, because without its picture each one is a black square. */
    async again(renderer: THREE.WebGLRenderer) {
      const time = ++lost;
      // Branches take their own pictures again once the trees are back, and would hang in the air until then.
      bare.again();
      for (const p of families.flatMap(({ pictures }) => pictures)) if (p.userData.url) {
        const { image, mipmaps } = await picture(p.userData.url);
        // three.js already tried the empty picture and would write into room that it never got, so it starts over.
        p.dispose();
        p.image = image; p.mipmaps = mipmaps; p.needsUpdate = true;
        handOver(renderer, p);
      }
      back = Math.max(back, time);
      last.set(NaN, NaN, NaN);
    },
    /** Gets the pictures of the trees that stand only in woods, with a pause after each one, because the large ones take the page a moment. */
    async addWoods(renderer: THREE.WebGLRenderer, grown: THREE.IUniform<number>, rest: () => Promise<void>) {
      for (const p of await add("woods", grown)) { await rest(); handOver(renderer, p); }
    },
    /** Builds the shaders for a day of the year while people still see the trees as they always are, so that the map doesn't stand still when the first day shows. */
    warm: (renderer: THREE.WebGLRenderer) => (warmed ??= (() => {
      const all = new THREE.Group(), [stand] = stands, [family] = families;
      // With the shapes that they paint, because three.js builds other shaders for shapes with other data.
      if (family && stand) for (const [m, shape] of [[family.cardPaint, stand.cards.geometry], ...[stand.shadow.material].flat().map((m) => [m, stand.shadow.geometry]), ...family.meshes.slice(0, 2).flatMap(({ g, m }) => [m.material].flat().map((paint) => [paint, g]))] as [THREE.ShaderMaterial, THREE.BufferGeometry][]) {
        const spare = new THREE.ShaderMaterial({ vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, defines: { ...m.defines, YEAR: 1 } });
        THREE.Material.prototype.copy.call(spare, m);
        // three.js throws a shader away with the last material that uses it, so these stay as long as the trees do.
        spares.push(spare); all.add(new THREE.Mesh(shape, spare));
      }
      const leaves = fallen.call().then(() => fallen.here && stand && early(renderer, fallen.here.sample(stand.cards.geometry), scene));
      return Promise.all([early(renderer, all, scene), leaves]).catch(() => {});
    })()),
    /** Shows the trees as they are on a day of the year, or with null in full leaf. */
    year(next: Year | null) {
      const other = !next !== !year;
      year = next;
      thinning = Boolean(next && Object.values(next.trees).some((dates) => crownOn(next.day, dates) !== "full"));
      if (next) day.value = next.day;
      // Branches and their pictures come back within a moment, and a phone needs the room meanwhile.
      else bare.again();
      drawn.from.setX(NaN);
      families.forEach(turn);
      fallen.here?.show(next);
      if (other) { for (const { paints } of families) dated(paints); for (const { shadow } of stands) dated(shadow.material); }
    },
    /** Whether a tree has few leaves or none on that day, by its height and shape as in the list of trees. */
    leafless(size: number) { const bare = bareOn(year), name = bare.length ? nameOf(shapeIn(size), tallOf(size) / 10, conifers) : null; return name !== null && bare.includes(name); },
    /** Lets the trees sink where the ground opens, or come back with `by` at 0. */
    sink(next: Gap) { gap = next; for (const s of stands) sinkIn(s, next); last.set(NaN, NaN, NaN); },
    /** Whether a tree waits for the pictures of the woods. */
    inWoods: (shape: number, tall: number, variation: number) => kindOf(shape, tall, variation, conifers)[0] === 1,
    /** The shapes that have pictures. */
    shapes,
    plant,
    /** How many trees have real leaves now. */
    status: () => ({ close: chosen.length, squares: stands.size }),
    follow(eye: THREE.Vector3, far: number, shade: number, worn: boolean) {
      if (back < lost) {
        for (const { cards, shadow } of stands) cards.visible = shadow.visible = false;
        for (const { meshes } of families) for (const { m } of meshes) m.visible = false;
        return;
      }
      gather(eye, worn ? 60 : most);
      const now = performance.now(), passed = Math.min(now - then, 100); then = now;
      close.value = Math.min(end, close.value ? close.value + (goal - close.value) * (1 - Math.exp(-passed / 500)) : goal);
      for (const s of stands) { const away = eye.distanceTo(s.middle); s.cards.visible = away < far; s.shadow.visible = away < shade; }
      // Nobody waits for the branches: they come in a moment later.
      if (year) { void fallen.call(); if (thinning) void bare.call(); }
      if (fallen.here?.lay(eye) || (thinning && painter && bare.here?.shoot(painter))) wake();
      fallen.here?.blow();
    },
    dispose() {
      crowns.removeFromParent();
      fallen.dispose(); bare.dispose();
      for (const { pictures, paints, meshes } of families) for (const o of [...pictures, ...paints, ...meshes.map(({ g }) => g)]) o.dispose();
      card.dispose();
      for (const m of spares) m.dispose();
    },
  };
}
