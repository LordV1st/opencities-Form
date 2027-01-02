import * as THREE from "three";
import { trafficOf } from "./cars.ts";
import { joined, type Road } from "./traffic.ts";
import { buildLamps } from "./lamplight.ts";
import { buildLight, type Daylight } from "./light.ts";
import { skyPictures } from "./sky.ts";
import { pairs } from "./facades.ts";
import { compactOf, letGo } from "./corners.ts";
import { CONTRIBUTED, flatten } from "./data.ts";
import { buildingGeometry, type Defines, fieldOf, type House, housesOn, isBowl, piecesOn, plainIn, plainOn, type Real } from "./houses.ts";
import { type Front, type Part, partGeometry } from "./parts.ts";
import { buildDetail, type Extras } from "./detail.ts";
import type { Piece } from "./explore/roofs.ts";
import type { Rows, Spot } from "./squares.ts";
import type { Model } from "./models.ts";
import { effectsOf, type Weather } from "./air.ts";
import { type Beam3, landmarkGeometry, type Taper } from "./landmarks.ts";
import { buildFalls, type Fall } from "./falls.ts";
import type { buildRails, Rails } from "./rails.ts";
import { type Beyond, buildBeyond, buildHills, type Deck, type DeckPaths, decksOf, type Ground, groundOf, type Hills, liningOf, type Paint } from "./hills.ts";
import type { Beside } from "./helper.ts";
import { sandOnIslands } from "./islets.ts";
import { FLOOR_FAR } from "./floors.ts";
import type { Solid } from "./pick.ts";
import { puddlesOf } from "./puddles.ts";
import { gridOf, type ReliefFile, reliefFrom, reliefOf, settle } from "./relief.ts";
import { HOUSE_MARK, HOUSES } from "./turns.ts";
import type { WaterFile } from "./water.ts";
import { realWindows } from "./windows.ts";
import { buildingFragment, buildingVertex, fallFragment, fallVertex, flatFragment, flatVertex, LIGHT, lightFragment, lightVertex, type Look, shadowFragment, shadowVertex, skyFragment, skyVertex } from "./shaders.ts";

/** The wind of a usual day, in meters a second to the east and the south. */
const USUAL = [3.2, 2] as const;
/** Bare soil, young crops and lush ones. */
const FIELDS = ["#8a7a5c", "#8b9a55", "#5d8a3a"];

/** Coordinates are half meters: east, then north, from the place's center. */
export type SceneData = {
  /** Meters from the center to the edge of the map. */
  reach: number;
  /** The id is the building's permanent OpenStreetMap id, such as w123, or 0 when it has none. */
  buildings: [id: string | 0, height: number, ...ring: number[]][];
  stadiums: [height: number, ...ring: number[]][];
  /** Real sections of some buildings, which take the place of their plain blocks. */
  parts?: Part[];
  /** Walls whose windows are known, by the map id of their building. */
  fronts?: Record<string, Front[]>;
  roads: [width: number, ...line: number[]][];
  green: number[][];
  /** Plots of farmland, by how green they are: 0 is bare soil, 1 young crops, 2 lush ones. */
  fields?: [shade: number, ...ring: number[]][];
  water: number[][];
  /** Set only where the sea is in view: everything outside it is water. */
  land: number[][];
  piers: number[][];
  /** Sandy beaches. Left out where the map has none. */
  sand?: number[][];
  /** Land inside rivers and lakes. */
  islands: number[][];
  /** Set only where the ground isn't flat. Building heights then count from the ground under each one. */
  hills?: Hills;
  /** The mountains around a park, too far to visit. Heights count from the same zero as the hills. */
  beyond?: Beyond;
  falls?: Fall[];
  /** Named peaks: name, east, north, meters above the sea, and how many Wikipedias know it. */
  peaks?: [name: string, x: number, y: number, up: number, known?: number][];
  /** Bridges and raised freeways, for cities with hills. */
  decks?: Deck[];
  /** Paved ground that a landmark's own model draws, for people to walk on. Written like `decks`. */
  floors?: Deck[];
  /** What each raised path is for, by its place in `decks`. */
  deckPaths?: DeckPaths;
  /** One color for the sides of each deck, or "" for concrete. */
  deckColors?: string[];
  /** Which raised roads are ramps of earth, solid down to the ground. */
  banks?: number[];
  /** Which of the main roads, and of the raised ones, are one-way. Their lines run the way the traffic goes. Places built before this have none. */
  oneWay?: { roads: number[]; decks: number[] };
  /** What holds up the others, each as [east, north, height of the road, direction, width of the road]. */
  posts?: number[][];
  /** Landmarks redrawn from a laser scan. */
  tapers?: Taper[];
  beams?: Beam3[];
  /** Buildings with their true walls and roofs, which take the place of their blocks. */
  models?: Model[];
  /** Where the blocks they replaced stood in the list, so every other block keeps its facade. */
  gone?: number[];
  /** Buildings from this one on are small houses joined into blocks. */
  joinedFrom?: number;
  /** No sea nearby, so the country beyond the map's edge is drawn as land. */
  inland?: boolean;
};

export { buildingGeometry };

export function flatGeometry(rings: THREE.Vector2[][]) {
  const position: number[] = [];
  for (const ring of rings) lay(ring, position);
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
}
const lay = (ring: THREE.Vector2[], position: number[]) => { for (const tri of THREE.ShapeUtils.triangulateShape(ring, [])) for (const i of tri) position.push(ring[i].x, 0, -ring[i].y); };
/** The same shape as `flatGeometry`, in short steps. A park as wide as Exmoor has 12,000 fields and woods, which froze the page for a third of a second. */
async function flatInSteps(rings: number[][], pause: () => Promise<void> | undefined) {
  const position: number[] = [];
  for (const ring of rings) { const wait = pause(); if (wait) await wait; lay(pairs(ring), position); }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
}

export function roadGeometry(roads: SceneData["roads"]) {
  const position: number[] = [];
  for (const [width, ...flat] of roads) {
    const line = pairs(flat);
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]];
      const d = b.clone().sub(a);
      if (d.lengthSq() < 0.01) continue;
      // Run each piece slightly long so bends have no gaps.
      const along = d.clone().normalize().multiplyScalar(width * 0.3);
      const side = new THREE.Vector2(-d.y, d.x).normalize().multiplyScalar(width / 2);
      const [p, q] = [a.clone().sub(along), b.clone().add(along)];
      const [ax, ay, bx, by, cx, cy, dx, dy] = [p.x - side.x, p.y - side.y, q.x - side.x, q.y - side.y, q.x + side.x, q.y + side.y, p.x + side.x, p.y + side.y];
      position.push(ax, 0, -ay, bx, 0, -by, cx, 0, -cy, ax, 0, -ay, cx, 0, -cy, dx, 0, -dy);
    }
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
}

function lights(count: number, scale: THREE.IUniform<number>, level: THREE.IUniform<number>, fade: THREE.IUniform<number> = { value: 1e9 }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(count), 1));
  const m = new THREE.ShaderMaterial({ vertexShader: lightVertex, fragmentShader: lightFragment, uniforms: { uScale: scale, uLevel: level, uFade: fade }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = 20;
  return p;
}

const farmsOf = ({ fields = [] }: SceneData) => FIELDS.map((color, k) => ({ color, rings: fields.filter(([shade]) => shade === k).map(([, ...r]) => r) })).filter(({ rings }) => rings.length);
/** The flat layers that hills wear until their photos arrive, in the order they are painted. With `beds`, the water has its own shapes. */
async function layersOf(data: SceneData, look: Look, beds: boolean, rest: () => Promise<void>) {
  let since = performance.now();
  const pause = () => (performance.now() - since > 25 ? rest().then(() => { since = performance.now(); }) : undefined);
  const layer = async (rings: number[][], color: string, over = false) => ({ geometry: await flatInSteps(rings, pause), color, ...(over && { over }) });
  const shores = async (rings: number[][] = []) => (rings.length ? [await layer(rings, LIGHT.sand, true)] : []);
  const paint: Paint = [await layer(data.land, look.ground), await layer(data.green, look.green, true)];
  for (const { rings, color } of farmsOf(data)) paint.push(await layer(rings, color, true));
  paint.push(...await shores(data.sand), await layer(beds ? [] : data.water, LIGHT.water), await layer(data.islands, look.green), ...await shores(sandOnIslands(data.sand, data.islands)), await layer(data.piers, look.ground), { geometry: roadGeometry(data.roads), color: look.road, over: true }, await layer(data.stadiums.map(([, ...r]) => r), "#5f8746", true));
  return paint;
}

/** The ground, the sky, the streets and the traffic. Buildings, landmarks and raised roads come after, a square at a time. `rest` lets the page answer between the longer steps. */
export async function buildCity(data: SceneData, look: Look, extras: Extras & { stream?: boolean; /** The beds of streams and the shores of lakes, from water.json, with the code that draws them. */ water?: { file: WaterFile; code: typeof import("./water.ts") } | null; /** Finer heights for the ground, from relief.json. */ relief?: ReliefFile | null; /** What the page's helper made of the ground. */ beside?: Promise<Beside | null> | null; /** Fetches the real windows of a square, where they are in a file of their own. */ windows?: (key: string) => Promise<string>; /** Asks for a new picture, once houses got other windows. */ wake?: () => void }, rest: () => Promise<void>) {
  // These don't need to know how high the ground is, so the page makes them while the helper works that out.
  const paint = data.hills && (await layersOf(data, look, Boolean(extras.water && !extras.stream), rest)), beside = await extras.beside;
  if (beside && data.hills) data = { ...data, hills: { ...data.hills, relief: reliefFrom(beside.land.relief) } };
  else {
    if (extras.water && data.hills) data = { ...data, hills: extras.water.code.mended(data.hills, extras.water.file) };
    // It counts from the ground without those holes, so it comes after them.
    if (extras.relief && data.hills) data = { ...data, hills: { ...data.hills, relief: (await reliefOf(data.hills, extras.relief, rest)) ?? undefined } };
  }
  // These are large, and nothing reads them again.
  extras.relief = extras.beside = null;
  if (data.hills?.relief) settle(data.decks ?? [], data.hills.relief.ground);
  const scene = new THREE.Scene();
  // A scene or a group that works its own place out again makes everything in it do the same, in every frame. So those that never move don't.
  scene.matrixAutoUpdate = false;
  const time = { value: 0 }, scale = { value: 1 }, /** How much finer than the page's picture this one is: 1, or more on a photo. */ fine = { value: 1 }, ballpark = { value: 0.04 };
  const light = buildLight(), shining = extras.lamps ? buildLamps() : null;
  const storm = { value: 0 }, snow = { value: 0 }, rainy = { value: 0 }, sway = { value: 1 }, breeze = { value: new THREE.Vector2(0.13, 0.08) }, /** How far gusts bend the trees to the east and south, and how far the wind has carried the gusts there, in meters. */ gale = { value: new THREE.Vector4() }, merry = { value: 0 };
  /** What stands on each square, kept so that Christmas lights can be hung on it. */
  const homes: Rows[] = [];
  const tones = { value: ["#ff7a3d", "#ffc93c", "#5aa9ff", "#2fbf71"].map((c) => new THREE.Color(c)) }, helping = { value: 0 };
  let help = 0;
  const uFar = { value: 6000 };

  const pictures = skyPictures();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(40_000, 32, 16),
    new THREE.ShaderMaterial({ vertexShader: skyVertex, fragmentShader: skyFragment, uniforms: { ...light.uniforms, ...pictures.uniforms, uStorm: storm }, side: THREE.BackSide, depthWrite: false }),
  );
  sky.renderOrder = -10;
  // Marks what stays when the ground shows an old map or photo. See past.ts.
  sky.userData.stays = true;
  scene.add(sky);

  const sun = { ...light.uniforms, ...shining?.uniforms, uFar, uSnow: snow, uWet: rainy, uStorm: storm, uSway: sway, uBreeze: breeze, uGale: gale, uTime: time, ...(extras.christmas && { uFestive: merry, uMiddle: { value: new THREE.Vector3(0, 0, 0) } }) };
  // The stencil lets each patch of ground darken only once, however many shadows cross it.
  const makeShadow = (vertexShader: string, geometry: THREE.BufferGeometry, fragmentShader = shadowFragment, more: Record<string, THREE.IUniform> = {}) => {
    const shadow = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...light.uniforms, uStorm: storm, uFar, uGrown: { value: 1 }, ...more }, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
    shadow.renderOrder = 6;
    // Shadows and buildings never move, and there are hundreds of them, so their place isn't worked out again for every frame.
    shadow.matrixAutoUpdate = false;
    return shadow;
  };
  const shadowOf: Parameters<typeof buildDetail>[6] = (...a) => {
    const shadow = makeShadow(...a);
    scene.add(shadow);
    return shadow;
  };
  /** Everything built: its shape, how to make it again, and what shows it. */
  type Standing = {
    make: () => THREE.BufferGeometry;
    /** The same with its real windows, while it has them. */
    glazed?: () => THREE.BufferGeometry;
    solid: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    shadow?: ReturnType<typeof makeShadow>;
    box: THREE.Box3;
    model?: number;
    arrival?: { show: { value: number }; settled: THREE.ShaderMaterial; turn: number };
    bytes: number;
  };
  const standing = new Set<Standing>(), mounted = new Set<() => void>();
  /** The landmarks whose light shape stands on the map, by their place in the list. */
  const landmarks = new Map<number, Standing["solid"]>(), hidden = new Set<number>();
  let closed = false, rails: Awaited<ReturnType<typeof buildRails>> | null = null;
  const decks = data.decks ?? [], land = groundOf(data.hills), wet = extras.water && data.hills && !extras.stream ? extras.water : null;
  /** What trees, people and houses stand on: the ground with the beds of streams in it. The light, the shadows and the photo come with `buildDetail`, which already needs it. */
  let ground: Ground = land;
  const underfoot: Ground = (x, z) => ground(x, z);
  /** When a house in this box is drawn. */
  const turnOf = (box: () => THREE.Box3) => {
    if (!hills) return HOUSES.usual;
    if (!ground.wet) return HOUSES.first;
    const { min, max } = box();
    return ground.wet(min.x, min.z, max.x, max.z) ? HOUSES.usual : HOUSES.first;
  };
  const detail = buildDetail({ ...extras, town: look.photo, open: look.open, conifers: look.conifers }, scene, () => Array.from(standing, (s) => s.solid.geometry), sun, underfoot, Boolean(data.hills), shadowOf, scale, data.hills?.relief ? land : undefined);
  const { uCloudMap, uCloudShade } = pictures.uniforms;
  Object.assign(detail.uniforms, { uCloudMap, uCloudShade });
  /** What puddles mirror, where the ground is sharp enough to show some. */
  const puddles = detail.defines.SHARP_GROUND ? puddlesOf() : null;
  const extra = { defines: detail.defines, uniforms: { ...detail.uniforms, ...puddles?.uniforms } };

  // Flat layers are painted in order without depth, so they never flicker against each other.
  const flat = (geometry: THREE.BufferGeometry, color: string, order: number, water = 0, lamp = 0, edge?: string) => {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({ defines: { ...extra.defines, ...(edge && { EDGE: edge }), ...(color === LIGHT.sand && { SAND: 1 }), ...(data.hills?.level && { LEVEL: 1 }) }, vertexShader: flatVertex, fragmentShader: flatFragment, uniforms: { ...sun, ...extra.uniforms, uLamp: { value: lamp }, uColor: { value: new THREE.Color(color) }, uWater: { value: water } }, depthWrite: false, side: order ? THREE.DoubleSide : THREE.FrontSide }),
    );
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    // The lowest layer is the land around the map. It shows from above only: it lies at the map's zero, and who stands in a valley below that would see it instead of the sky.
    mesh.userData.stays = order === 0;
    scene.add(mesh);
    return mesh.material;
  };
  const coastal = !data.inland && data.land.length > 0, faded = data.beyond && (look.fades || data.beyond.plain) ? data.beyond.half.toFixed(1) : undefined;
  flat(new THREE.PlaneGeometry(120_000, 120_000).rotateX(-Math.PI / 2), coastal ? LIGHT.water : (data.inland && look.wild) || look.ground, 0, coastal ? 1 : 0, 0, faded);
  const shore = coastal ? flat(flatGeometry(data.land.map(pairs)), look.ground, 1) : null;
  await rest();
  let hills: ReturnType<typeof buildHills> | null = null, water: import("./water.ts").WaterView | null = null;
  if (data.hills && paint) {
    hills = buildHills(data.hills, paint, { ...sun, ...extra.uniforms, uRoadColor: { value: new THREE.Color(look.road) } }, Boolean(data.beyond && !data.beyond.plain), Boolean(look.country), extras.stream, look.rock, detail.small, extras.wide, await beside?.laid, beside?.ask);
    hills.mesh.userData.stays = true;
    scene.add(hills.mesh);
    if (wet) {
      const { material } = hills;
      water = wet.code.buildWater({ file: wet.file, help: beside?.land.water && { ask: beside.ask, water: beside.land.water, squares: beside.land.squares }, land, grid: gridOf(data.hills), decks, uniforms: { ...sun, ...extra.uniforms, ...pictures.uniforms }, defines: extra.defines, paint: () => material, small: detail.small, time });
      ground = water.ground;
      scene.add(water.group);
    }
    // From low down, a rim of the flat land shows between the hills and the water. On a beach it is sand too.
    if (shore && hills.beaches) { shore.defines.SHORE = 1; Object.assign(shore.uniforms, hills.beaches); }
    if (data.hills?.tunnels) scene.add(liningOf(data.hills.tunnels.filter((t) => !t.bare)));
  }
  if (!data.hills || data.hills.level) {
    flat(flatGeometry(data.green.map(pairs)), look.green, 2);
    for (const { rings, color } of farmsOf(data)) flat(flatGeometry(rings.map(pairs)), color, 2.5);
    if (data.sand?.length) flat(flatGeometry(data.sand.map(pairs)), LIGHT.sand, 2.6);
    await rest();
    if (data.water.length) flat(flatGeometry(data.water.map(pairs)), LIGHT.water, 3, 1);
    if (data.islands.length) flat(flatGeometry(data.islands.map(pairs)), look.green, 3.2);
    const islets = sandOnIslands(data.sand, data.islands);
    if (islets.length) flat(flatGeometry(islets.map(pairs)), LIGHT.sand, 3.3);
    if (data.piers.length) flat(flatGeometry(data.piers.map(pairs)), look.ground, 3.5);
    flat(roadGeometry(data.roads), look.road, 4, 0, shining ? 0 : 1);
  }
  await rest();

  // Mountains are the point of a park, so they come with it. The haze hides the fields around a city until people zoom out, so those wait.
  let past: ReturnType<typeof buildBeyond> | null = null, later: (() => void) | null = null;
  const surround = () => { if (!data.beyond || !data.hills) return; past = buildBeyond(data.beyond, data.hills, ground, look.wild ?? look.green, { ...sun, uCloudMap, uCloudShade }, coastal, faded); past.mesh.userData.stays = true; scene.add(past.mesh); };
  if (!data.beyond?.plain) surround();
  if (data.falls?.length) scene.add(buildFalls(data.falls, ground, sun, time, scale));

  const colors = (list: string[]) => ({ value: list.map((c) => new THREE.Color(c)) });
  const uLaid = { value: null as THREE.DataArrayTexture | null }, lit = { ...light.uniforms, uLaid, uFar, uSnow: snow, uWet: rainy, uStorm: storm, uTone: tones, uHelp: helping, uWalls: colors(look.walls), uRoofs: colors(look.roofs) };
  const paintOf = (defines: Defines, show = { value: 1 }) => new THREE.ShaderMaterial({ defines: { ...defines, ...extra.defines }, vertexShader: buildingVertex, fragmentShader: buildingFragment, uniforms: { ...lit, ...extra.uniforms, uShow: show }, side: THREE.DoubleSide, transparent: show.value < 1, ...HOUSE_MARK });
  const skins = new Map<string, THREE.ShaderMaterial>(), paintFor = (defines: Defines) => { const key = Object.keys(defines).join(), p = skins.get(key) ?? paintOf(defines); skins.set(key, p); return p; };
  /** The paint of what is built with the picture of real bricks and tiles, and that picture on its way. */
  const LAID: Defines = { PAINT: 1, LAID: 1 };
  let stones: Promise<boolean> | null = null;
  /** Squares that just arrived, on their way to fully visible. */
  const arriving = new Set<Standing>();
  const makeStanding = ({ make, defines, model, dry }: House, fresh: boolean, measure: boolean, /** The same shape as `make` and `compactOf` give, if the helper made it. */ made?: THREE.BufferGeometry): Standing => {
    const geometry = made ?? make();
    let fade: THREE.ShaderMaterial | undefined;
    try {
      if (!made) compactOf(geometry);
      const bytes = measure ? (geometry.index?.array.byteLength ?? 0)
        + Object.values(geometry.attributes).reduce((total, a) => total + a.array.byteLength, 0) : 0;
      letGo(geometry);
      const show = { value: 0 }, settled = paintFor(defines);
      if (fresh) fade = paintOf(defines, show);
      const solid = new THREE.Mesh(geometry, fade ?? settled), turn = dry ? HOUSES.first : turnOf(() => geometry.boundingBox!);
      // While it fades in, the ground has to be there already.
      solid.renderOrder = fresh ? HOUSES.usual : turn;
      solid.matrixAutoUpdate = false;
      solid.userData.house = true;
      if (model !== undefined) solid.visible = !hidden.has(model);
      const own: Standing = { make, solid, box: geometry.boundingBox!.clone(), model, bytes };
      if (fresh) own.arrival = { show, settled, turn };
      if (!hills) { own.shadow = makeShadow(shadowVertex, geometry); own.shadow.frustumCulled = false; }
      return own;
    } catch (error) {
      fade?.dispose();
      geometry.dispose();
      throw error;
    }
  };
  const putUp = (pieces: Standing[]) => {
    for (const { solid, shadow } of pieces) {
      scene.add(solid);
      if (shadow) scene.add(shadow);
    }
    for (const own of pieces) {
      standing.add(own);
      if (own.arrival) arriving.add(own);
      if (own.model !== undefined) {
        landmarks.set(own.model, own.solid);
        own.solid.visible = !hidden.has(own.model);
      }
    }
  };
  const takeDown = (own: Standing) => {
    standing.delete(own);
    arriving.delete(own);
    if (own.model !== undefined && landmarks.get(own.model) === own.solid) landmarks.delete(own.model);
    own.solid.removeFromParent();
    own.shadow?.removeFromParent();
    own.solid.geometry.dispose();
    own.shadow?.material.dispose();
    if (own.arrival) own.solid.material.dispose();
  };
  const stand = (house: House, fresh = false, made?: THREE.BufferGeometry) => {
    const own = makeStanding(house, fresh, false, made);
    try {
      putUp([own]);
      if (castTo.y) spread(own);
      return own;
    } catch (error) {
      takeDown(own);
      throw error;
    }
  };
  /** Shadows reach past what casts them, so each is skipped only when all of its shadow is out of view. */
  const castTo = new THREE.Vector3();
  const reachShadows = () => {
    const sun = light.uniforms.uSun.value as THREE.Vector3;
    if (hills || castTo.equals(sun)) return;
    castTo.copy(sun);
    for (const s of standing) spread(s);
  };
  const spread = ({ shadow, box }: Standing) => {
    if (!shadow) return;
    const all = box.clone(), k = box.max.y / castTo.y;
    all.min.y = 0;
    for (const x of [box.min.x, box.max.x]) for (const z of [box.min.z, box.max.z]) all.expandByPoint(new THREE.Vector3(x - castTo.x * k, 0, z - castTo.z * k));
    (shadow as THREE.Mesh & { boundingSphere?: THREE.Sphere }).boundingSphere = all.getBoundingSphere(new THREE.Sphere());
    shadow.frustumCulled = castTo.y > 0.01;
  };
  const deckShapes = decks.length ? decksOf(decks, look.road, data.deckColors, { ground, banks: data.banks ?? (data.posts && []), posts: data.posts, paths: data.deckPaths }) : null;

  const town = { ground, glass: look.glass, joinedFrom: data.joinedFrom, stream: extras.stream };
  /** What to build on a square: its houses and its raised roads. */
  const planOf = (spot: Spot, rows: Rows): House[] => {
    if (extras.christmas && !homes.includes(rows)) homes.push(rows);
    return [...housesOn(rows, town), ...(deckShapes && (spot.d || spot.o) ? [{ make: () => deckShapes(spot.d ?? [], spot.o ?? []), defines: { PAINT: 1 } }] : [])];
  };
  /** Steps that put up these houses, a shape in each, and list them in `own`. The helper's shapes come in the same order, and can stand only once. */
  const putting = (houses: House[], rows: Rows, fresh: boolean, own: Standing[] = []) => {
    const { made } = rows;
    rows.made = undefined;
    return houses.map((house, nth) => (made ? async () => { const shapes = await made; if (!closed) own.push(stand(house, fresh, shapes?.[nth])); } : () => void own.push(stand(house, fresh))));
  };
  /** Gives something that stands another shape in the same place. */
  const reshape = ({ solid, shadow }: Standing, geometry: THREE.BufferGeometry) => {
    solid.geometry.dispose();
    solid.geometry = letGo(geometry);
    if (shadow) shadow.geometry = geometry;
  };
  /** Gives the ordinary houses of a square the real windows from this file, or the guessed ones again, all in the same picture. `own` is what stands there, in the order of `housesOn`. */
  const glaze = async (rows: Rows, own: Standing[], text?: string) => {
    let read: Real | undefined;
    const plain = plainIn(rows), ask = (await extras.beside)?.ask, made = ask && await ask("windows", plain, text), houses = plainOn(plain, town, () => (text === undefined ? undefined : read ??= JSON.parse(text) as Real)), shapes: THREE.BufferGeometry[] = [];
    for (const [nth, { make }] of houses.entries()) {
      if (closed) return;
      shapes.push(made?.[nth] ?? compactOf(make()));
      if (!made) await rest();
    }
    if (!closed) houses.forEach(({ make }, nth) => { reshape(own[nth], shapes[nth]); own[nth].glazed = text === undefined ? undefined : make; });
  };
  const windows = extras.windows ? realWindows(extras.windows, ground, extras.wake) : null;

  // Stadiums: an open bowl, a field and floodlights.
  if (data.stadiums.length) {
    if (!hills || data.hills?.level) flat(flatGeometry(data.stadiums.map(([h, ...r]) => (isBowl([h]) ? fieldOf(pairs(r)) : pairs(r)))), "#5f8746", 5);
    const lamps: [number, number, number][] = [];
    for (const [height, ...flatRing] of data.stadiums) {
      const ring = pairs(flatRing);
      const around = ring.reduce((n, a, i) => n + a.distanceTo(ring[(i + 1) % ring.length]), 0);
      let next = 0, walked = 0;
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length];
        const len = a.distanceTo(b);
        for (; next < walked + len; next += around / 9) {
          const p = a.clone().lerp(b, (next - walked) / len);
          lamps.push([p.x, height + 9 + ground(p.x, -p.y), -p.y]);
        }
        walked += len;
      });
    }
    const flood = lights(lamps.length, scale, ballpark);
    lamps.forEach((p, i) => {
      flood.geometry.attributes.position.setXYZ(i, ...p);
      flood.geometry.attributes.aColor.setXYZ(i, 0.92, 0.95, 1);
      flood.geometry.attributes.aSize.setX(i, 46);
    });
    scene.add(flood);
  }

  // Street lamps, which are only drawn after dark.
  type Lamp = [x: number, y: number, z: number, wide: number];
  /** Lamps on both sides of every street, nearest the center first, for a place that doesn't know its own. */
  const usual = () => {
    const spots: Lamp[] = [];
    for (const [wide, ...line] of (look.country ? [] : [...data.roads]).sort((a, b) => Math.hypot(a[1], a[2]) - Math.hypot(b[1], b[2]))) {
      if (spots.length > (detail.small ? 7000 : 20000)) break;
      let next = 20, side = 1;
      for (let i = 0; i + 3 < line.length; i += 2) {
        const [ax, ay, bx, by] = [line[i] / 2, line[i + 1] / 2, line[i + 2] / 2, line[i + 3] / 2], long = Math.hypot(bx - ax, by - ay);
        for (; next < long; next += wide >= 11 ? 26 : 38) {
          const t = next / long, x = ax + (bx - ax) * t - ((by - ay) / long) * side * wide * 0.5, y = ay + (by - ay) * t + ((bx - ax) / long) * side * wide * 0.5;
          spots.push([x, ground(x, -y) + 8, -y, wide]);
          side = -side;
        }
        next -= long;
      }
    }
    return spots;
  };
  // A place that knows its own sends them with `relight`. Until then it is dark, or a motorway would shine for a moment.
  const spots = shining ? [] : usual(), glow = { value: 0 };
  // From the street, a lamp is a lamp, not a glow the size of a house.
  const bulb = { value: 1 };
  let lamps = lights(spots.length, bulb, glow, uFar);
  const hang = () => {
    spots.forEach(([x, y, z, wide], i) => {
      lamps.geometry.attributes.position.setXYZ(i, x, y, z);
      lamps.geometry.attributes.aColor.setXYZ(i, 1, 0.66, 0.32);
      lamps.geometry.attributes.aSize.setX(i, wide >= 11 ? 17 : 13);
    });
    scene.add(lamps);
    puddles?.lamps(spots);
    shining?.shine(spots.map(([x, y, z]) => [x, y, z, Math.max(1, y - ground(x, z))]));
  };
  hang();

  await rest();

  // Christmas lights. Nobody downloads them before the first night with snow.
  let garlands: ReturnType<typeof import("./festive.ts").festive> | null = null, wished = 0;
  const hangUp = async () => {
    const [{ festive }, r] = await Promise.all([import("./festive.ts"), fetch(`${extras.base}/christmas.json`)]);
    if (!r.ok) throw new Error(`Christmas: ${r.status}`);
    const plan = (await r.json()) as import("./festive.ts").Christmas;
    if (closed) return;
    garlands = festive(plan, extras.christmas!, ground, { uFestive: merry, uFar, uTime: time, uScale: scale }, { squares: () => homes, posts: spots, roads: data.roads, small: detail.small });
    if (plan.center) { const [e, n] = flatten(extras.christmas!)(plan.center.at); (sun as Record<string, THREE.IUniform>).uMiddle.value.set(e / 2, -n / 2, plan.center.within); }
    scene.add(garlands.group);
  };

  // Traffic on the main roads, and on the motorways up to the edge of the map. Where vehicles were counted, all main roads have as many as they really do.
  const busy = (r: Road) => r[0] >= 9 && Math.hypot(r[1], r[2]) < 5000, single = new Set(data.oneWay?.roads), singleDecks = new Set(data.oneWay?.decks), main = (which: (r: Road) => boolean, one: boolean) => joined(data.roads.filter((r, i) => which(r) && single.has(i) === one), one), far = (r: Road) => r[0] >= (extras.flows ? 9 : 15) && !busy(r);
  await rest();
  const both = main(busy, false), oneWay = main(busy, true), streets = [...both, ...oneWay], beyond = main(far, true);
  const traffic = trafficOf({ streets, further: [...main(far, false), ...beyond], decks: decks.filter((_, i) => (data.deckPaths?.[i] ?? "lanes") === "lanes"), oneWay: data.oneWay && new Set<readonly number[]>([...oneWay, ...beyond, ...decks.filter((_, i) => singleDecks.has(i))]), ground: land, left: Boolean(extras.left), scene, scale, uniforms: { ...light.uniforms, ...extra.uniforms, ...sun }, defines: extra.defines, small: detail.small, flows: extras.flows });
  let real = false, random = 7;
  const rand = () => (random = (random * 16807) % 2147483647) / 2147483647;

  // Weather: streaks for rain, flakes for snow.
  const fall = (count: number, streak: boolean) => {
    const per = streak ? 2 : 1;
    const xyz = new Float32Array(count * per * 3), end = new Float32Array(count * per);
    for (let i = 0; i < count; i++) {
      const p = [(rand() - 0.5) * 1000, rand() * 320, (rand() - 0.5) * 1000];
      for (let k = 0; k < per; k++) {
        xyz.set(p, (i * per + k) * 3);
        end[i * per + k] = k;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(xyz, 3));
    g.setAttribute("aEnd", new THREE.BufferAttribute(end, 1));
    const level = { value: 0 }, share = { value: 1 }, lean = { value: new THREE.Vector2() };
    const m = new THREE.ShaderMaterial({ vertexShader: fallVertex, fragmentShader: fallFragment, uniforms: { uTime: time, uSpeed: { value: streak ? 260 : 26 }, uLength: { value: streak ? 13 : 0 }, uDrift: { value: streak ? 0 : 9 }, uScale: scale, uFine: fine, uLevel: level, uShare: share, uLean: lean, uRound: { value: streak ? 0 : 1 } }, transparent: true, depthWrite: false });
    const o = streak ? new THREE.LineSegments(g, m) : new THREE.Points(g, m);
    o.frustumCulled = false;
    o.renderOrder = 30;
    o.visible = false;
    o.userData.stays = true;
    scene.add(o);
    return { o, level, share, lean };
  };
  const rain = fall(5000, true), flakes = fall(6000, false);
  let weather = effectsOf(null), sight = 1, /** How much sharper than the screen a picture may soon be. */ finer = 1;

  return {
    scene,
    ground,
    /** The ground as it is drawn, which stays closed over the beds of streams and lakes. A camera has to stay above it. */
    surface: land,
    scale,
    fine,
    ballpark,
    far: uFar,
    light: light.uniforms,
    pictures, sky,
    /** Brings in the photos and trees, where a city has them. */
    async load(renderer: THREE.WebGLRenderer, done: () => void, rest: () => Promise<void>) {
      hills?.draw(renderer, detail.small);
      await rest();
      detail.load(renderer, done, rest);
      const photo = () => { if (!data.beyond?.bare) past?.load(`${extras.base}/beyond${detail.small ? "-small" : ""}.webp`, done); };
      if (data.beyond?.plain) later = () => { surround(); photo(); }; else photo();
    },
    /** Leaves out the buildings that the haze hides anyway, which a headset has no time for. Without an eye, all of them are drawn again. */
    clip(eye: THREE.Vector3 | null, far = Infinity) {
      for (const { solid, shadow, box } of standing) {
        const mask = eye && box.distanceToPoint(eye) > far * 1.25 ? 0 : 1;
        solid.layers.mask = mask;
        if (shadow) shadow.layers.mask = mask;
      }
    },
    /** Whether ground or water close by is still being made, for a page that only draws when something changes. */
    growing: () => Boolean(water?.growing() || hills?.growing() || detail.around?.growing()),
    /** Keeps the sky and weather around the view. */
    follow(eye: THREE.Vector3, target: THREE.Vector3, distance: number, /** With a headset on, how far the haze sits. */ worn = 0) {
      sky.position.copy(eye);
      detail.follow(eye, target, distance, worn);
      hills?.follow?.(eye, target, distance);
      garlands?.follow(eye, target);
      water?.follow(eye);
      windows?.follow(eye, scale.value * finer);
      const size = Math.max(1, distance / 430);
      for (const w of [rain.o, flakes.o]) {
        w.position.set(target.x, ground(target.x, target.z), target.z);
        w.scale.setScalar(size);
      }
      traffic.follow(eye, target, distance, worn > 0);
      rails?.follow(distance, eye);
      if (data.beyond?.plain) {
        const near = uFar.value * 1.25 > data.hills!.half - Math.max(Math.abs(eye.x), Math.abs(eye.z));
        if (near) { later?.(); later = null; }
        if (past) past.mesh.visible = near;
      }
    },
    /** While someone frames a photo, which can be twice as sharp as the screen, real windows load from farther away. */
    framing(on: boolean) { finer = on ? 2 : 1; },
    terrainStatus: () => hills?.status() ?? null,
    /** Adds the tracks and trains of a place that has them. They come after the first view, in a file of their own. */
    async addRails(data: Rails, rest: () => Promise<void>) {
      const { buildRails } = await import("./rails.ts"), made = await buildRails(data, land, this.skin, rest);
      if (closed || rails) return made.dispose();
      rails = made;
      scene.add(made.group);
      if (made.casts.length) detail.shade(made.casts);
    },
    /** The trains that run right now, or null where there are none. */
    rails: () => rails,
    /** Draws things at their real size, for someone standing in the street. */
    close(on: boolean) { real = on; traffic.close(on); },
    /** What a new surface needs to share the city's light, shadows and weather. */
    skin: { defines: extra.defines, uniforms: { ...extra.uniforms, ...sun } },
    /** The ground as it is drawn, or null where it is flat. */
    terrain: hills,
    /** What an old map or photo needs to take the place of today's ground, or null where the ground is flat or has no sharp tiles. */
    bygone: hills && detail.swap ? { scene, terrain: hills, small: detail.small, ...detail.swap } : null,
    /** What a landmark's detailed version needs from the city. */
    closeUp: {
      scene, small: detail.small, turnOf, skin: { defines: extra.defines, uniforms: { ...lit, ...extra.uniforms } },
      swap(index: number, detailed: boolean) { if (closed) return; if (detailed) hidden.add(index); else hidden.delete(index); const m = landmarks.get(index); if (m) m.visible = !detailed; },
      /** Brings the picture of real bricks and tiles, once, gets the graphics chip ready to draw them, and says whether it is here. */
      stones: (renderer: THREE.WebGLRenderer) => (stones ??= (async () => {
        const { pictureOfStones } = await import("./laid.ts"), picture = await pictureOfStones(detail.small);
        if (closed) { picture.dispose(); return false; }
        uLaid.value = picture;
        // One that fades in and one that stands. three.js looks at the shape too, and takes one without corners for another program.
        const both = new THREE.Group(), shape = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3));
        for (const paint of [paintOf(LAID, { value: 0 }), paintFor(LAID)]) both.add(new THREE.Mesh(shape, paint));
        await renderer.compileAsync(both, new THREE.PerspectiveCamera(), scene).catch(() => {});
        return true;
      })().catch(() => { stones = null; return false; })),
      /** Puts up sections that belong to no building of the map, and gives a way to take them down. The shadows follow with `shade`. With `fresh` they fade in, as a new square does. With `pictured` their bricks and tiles come from the picture that `stones` brought. */
      raise(parts: Part[], { known = 0, fresh = false, pictured = false } = {}) {
        const own = stand({ make: () => partGeometry(parts, () => known, ground, look.glass), defines: pictured ? LAID : { PAINT: 1 } }, fresh);
        return () => { if (!closed) takeDown(own); };
      },
      /** Puts up all sections of a building in place of its simple version. */
      sections(index: number, parts: Part[], known: number) {
        const lower = this.raise(parts, { known }), plain = [...standing].filter((s) => s.model === index);
        this.swap(index, true);
        for (const s of plain) if (s.shadow) s.shadow.visible = false;
        return () => { if (closed) return; lower(); this.swap(index, false); for (const s of plain) if (s.shadow) s.shadow.visible = true; };
      },
      shade: () => { if (!closed) detail.shade(); },
    },
    spots,
    country: Boolean(look.country),
    /** Whether some of its ground is cut into finer squares. */
    rough: Boolean(data.hills?.fine || data.hills?.relief),
    /** The ground as it is drawn, with its finer heights. */
    hills: data.hills,
    /** How far the air is clear, where the style says so. */
    clear: look.clear,
    /** The main streets in one piece each, as traffic follows them, and then all other streets. */
    streets: () => [...streets, ...data.roads.filter((r) => !busy(r))],
    /** Where each car is while someone roams, and which way it goes. */
    cars: traffic.solid,
    trafficState: traffic.cars,
    /** The motorways that pass a spot, and a seat in one of their cars. */
    motorways: traffic.motorways, boardCar: traffic.board,
    /** The time of day of the traffic, where it follows public counts. */
    trafficClock: traffic.clock,
    /** Match the last picture of this map, including which cars can be bumped into. */
    resumeTraffic: traffic.resume,
    /** The trees, once they have loaded. */
    trees: detail.trees,
    treesKnown: detail.treesKnown,
    streamTrees: Boolean(extras.scenery),
    treeStatus: detail.treeStatus,
    year: detail.year,
    leafless: detail.leafless,
    sink: detail.sink,
    warmYear: detail.warmYear,
    treesReady: detail.treesReady,
    treesFailed: detail.treesFailed,
    cancelTreesPrep: detail.cancelTreesPrep,
    sceneryStatus: detail.sceneryStatus,
    groundStatus: detail.groundStatus,
    /** Puddles look around an eye close to the ground while it rains. `map` counts the changes to the buildings that `solids` gives. */
    mirror(eye: THREE.Vector3, map: number, solids: () => readonly Solid[]) { if (puddles && weather.wet > 0 && eye.y - ground(eye.x, eye.z) < FLOOR_FAR) puddles.around(eye, map, solids, ground); },
    paved: detail.paved,
    retryScenery: detail.retryScenery,
    /** Makes traffic stop at red lights, behind other cars and for people, or not. */
    obey: traffic.obey,
    /** Lets cars see the buses. The list is read again before every step. */
    share: traffic.share,
    /** Leaves out the traffic around someone who drives here in a car of their own. */
    avoid: traffic.avoid,
    /** The ways that cars follow, and what they do about roadworks and jams on them. */
    routes: traffic.routes, heed: traffic.heed,
    /** How many vehicles were drawn in each shape. */
    drawnCars: traffic.drawn,
    /** Puts lamps where they really stand. Without a list, they stand along every street, because nobody could say where. */
    relight(list = usual()) { const { visible } = lamps; lamps.removeFromParent(); lamps.geometry.dispose(); (lamps.material as THREE.Material).dispose(); spots.splice(0, Infinity, ...list); lamps = lights(spots.length, bulb, glow, uFar); lamps.visible = visible; hang(); },
    /** Hides the lights of the lamps in this list far below the ground, and shows all others. */
    dim(which: Set<number>) { const at = lamps.geometry.attributes.position as THREE.BufferAttribute; spots.forEach(([, y], i) => at.setY(i, which.has(i) ? -900 : y)); at.needsUpdate = true; },
    /** Everything built, in pieces that give their triangle corners when asked. */
    pieces: (): Piece[] => Array.from([...standing].filter((s) => s.model === undefined || s.model < CONTRIBUTED || !hidden.has(s.model)), ({ make, box }) => {
      const { min, max } = box;
      return { x0: min.x, z0: min.z, x1: max.x, z1: max.z, corners: () => {
        const g = make(), at = g.getAttribute("position").array, order = g.index!.array, all = new Float32Array(order.length * 3);
        for (let i = 0; i < order.length; i++) for (let k = 0; k < 3; k++) all[i * 3 + k] = at[order[i] * 3 + k];
        return all;
      } };
    }),
    /** Steps that build what doesn't belong to a square: open stadiums, and towers measured in a laser scan. */
    first(): (() => void)[] {
      return [
        ...(data.stadiums.some(isBowl) ? [() => void stand({ make: () => buildingGeometry({ stadiums: data.stadiums, buildings: [] }, ground, () => 0, look.glass), defines: {} })] : []),
        ...(data.tapers || data.beams ? [() => void stand({ make: () => landmarkGeometry(data.tapers ?? [], data.beams ?? [], ground), defines: { PAINT: 1 } })] : []),
      ];
    },
    /** Steps that build one square. Each is short, so the page can answer in between. */
    square(spot: Spot, rows: Rows, fresh: boolean) {
      const own: Standing[] = [];
      return [...putting(planOf(spot, rows), rows, fresh, own), ...(rows.w && windows ? [() => windows.add(spot, (text) => glaze(rows, own, text))] : [])];
    },
    /** Steps that add a square's small pieces to what `square` built. */
    small: (rows: Rows, small: Rows, fresh: boolean) => putting(piecesOn(rows, small, town), small, fresh),
    /** Mounts all of one square together and lets the caller release it again. */
    mountSquare(spot: Spot, rows: Rows, fresh: boolean) {
      if (closed) throw new Error("The city is closed");
      const pieces: Standing[] = [];
      const dispose = () => {
        mounted.delete(dispose);
        for (const own of pieces.splice(0)) takeDown(own);
      };
      try {
        for (const house of planOf(spot, rows)) pieces.push(makeStanding(house, fresh, true));
        if (castTo.y) for (const own of pieces) spread(own);
        putUp(pieces);
        mounted.add(dispose);
        return { bytes: pieces.reduce((total, own) => total + own.bytes, 0), dispose };
      } catch (error) {
        dispose();
        throw error;
      }
    },
    /** Draws the shadows that buildings cast on each other again, after more of them have arrived. */
    shade: detail.shade,
    /** Makes everything again that the graphics chip lost, as when a phone took its memory back. */
    restore(renderer: THREE.WebGLRenderer, done: () => void) {
      for (const s of standing) reshape(s, compactOf((s.glazed ?? s.make)()));
      hills?.draw(renderer, detail.small);
      detail.shade();
      detail.again(renderer, done);
    },
    /** Tints every building by how much is known about it, for people looking for something to improve. */
    setHelp(on: boolean) {
      help = on ? 1 : 0;
    },
    /** Turns the light between the houses on or off. */
    deepen(on: boolean, now?: boolean) { detail.around?.set(on, now); }, depth: () => detail.around?.status() ?? null,
    setTime(t: Daylight) {
      pictures.set(light.set(t));
    },
    setWeather(w: Weather) {
      weather = effectsOf(w);
      pictures.air(weather);
      const { wind, share, rainLean, snowLean } = weather, fast = wind ? Math.hypot(...wind) : 0;
      // What falls and the grain in the fields can't turn while people watch, so they do at once.
      if (fast > 0.1) breeze.value.set(wind![0], wind![1]).multiplyScalar(0.153 / fast);
      rain.lean.value.set(...(rainLean ?? [-0.12, 0])); flakes.lean.value.set(...(snowLean ?? [0.12, 0]));
      rain.share.value = flakes.share.value = share;
    },
    /** How far away the haze sits in this weather, where 1 is as usual. */
    sight: () => sight,
    /** Moves the light and weather a step toward what was chosen. */
    settle(step: number) {
      const planted = water && detail.trees();
      if (planted) water?.mirror(planted);
      const toward = (u: { value: number }, goal: number) => (u.value += (goal - u.value) * step);
      // The others below work with this one. With reduced motion there may be only one picture, and it has to be right.
      toward(storm, weather.storm);
      detail.settle(step, storm.value);
      past?.settle(step);
      toward(helping, help);
      toward(snow, weather.snow);
      toward(rainy, weather.wet);
      toward(sway, weather.sway);
      gale.value.x += (weather.bow[0] - gale.value.x) * step; gale.value.y += (weather.bow[1] - gale.value.y) * step;
      toward(rain.level, weather.streaks);
      toward(flakes.level, weather.flakes);
      sight += (weather.clear - sight) * step;
      rain.o.visible = rain.level.value > 0.01;
      flakes.o.visible = flakes.level.value > 0.01;
      light.settle(step, storm.value, (exact) => detail.shade(undefined, exact), weather.storm * weather.glow, weather.soft, detail.around?.deep);
      reachShadows();
      for (const own of arriving) {
        const a = own.arrival!;
        if ((a.show.value += 0.02 + step * 0.6) < 1) continue;
        const fade = own.solid.material;
        own.solid.material = a.settled;
        own.solid.renderOrder = a.turn;
        own.arrival = undefined;
        arriving.delete(own);
        fade.dispose();
      }
      const night = light.uniforms.uNight.value;
      ballpark.value = 0.04 + 0.5 * night;
      glow.value = night * 0.85;
      lamps.visible = night > 0.05;
      if (extras.christmas) {
        merry.value = Math.max(0, night * 1.6 - 0.6) * Math.max(0, snow.value * 1.6 - 0.6);
        if (garlands) garlands.glow(merry.value);
        else if (merry.value > 0.05 && !wished) { wished = 1; hangUp().catch(() => setTimeout(() => { wished = 0; }, 10_000)); }
      }
      bulb.value = scale.value * (real ? 0.16 : 1);
    },
    /** Before a picture is drawn: how large it is. */
    before(renderer: THREE.WebGLRenderer) { garlands?.before(renderer); },
    /** After a picture is drawn: the glow that a camera would add around the lights. */
    finish(renderer: THREE.WebGLRenderer) { if (merry.value > 0.02) garlands?.finish(renderer); },
    update(dt: number) {
      time.value += dt;
      const [east, south] = weather.wind ?? USUAL; gale.value.z += east * dt; gale.value.w += south * dt;
      rails?.update(dt);
      // A shape that was made just now shows in the next picture.
      return traffic.drive(dt);
    },
    dispose() {
      if (closed) return;
      closed = true;
      rails?.dispose();
      for (const unload of mounted) unload();
      for (const own of standing) takeDown(own);
      hidden.clear();
      for (const paint of skins.values()) paint.dispose();
      detail.dispose();
      puddles?.dispose();
      shining?.dispose();
      hills?.dispose();
      water?.dispose();
      past?.dispose();
      traffic.dispose();
      garlands?.dispose();
      uLaid.value?.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.LineSegments) {
          o.geometry.dispose();
          for (const m of [o.material].flat()) (m as THREE.Material).dispose();
        }
      });
    },
  };
}
