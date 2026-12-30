import * as THREE from "three";
import { aside, sunPicture } from "./aside.ts";
import { isKtx2, ktx2 } from "./ktx2.ts";
import { SOFT_EDGES } from "./soft-edges.ts";
import type { Part } from "./parts.ts";
import { bitmapOf } from "./pictures.ts";
import { nearFragment, nearMeans, nearShade, nearVertex } from "./near-shaders.ts";
import { HOUSE_MARK, HOUSES } from "./turns.ts";

/** What the city offers a detailed landmark: its light, and a way to put the plain shape away while the detailed one shows. */
export type Host = { scene: THREE.Scene; small: boolean; /** When a house in this box is drawn, as its `renderOrder`. */ turnOf: (box: () => THREE.Box3) => number; skin: { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> }; swap: (index: number, detailed: boolean) => void; /** Shows a building's sections in place of its simple version, and returns how to put that back. */ sections: (index: number, parts: Part[], known: number) => () => void; /** Draws the shadows of the whole city again. */ shade: () => void };
export type Spot = { index: number; name: string; /** Its own spot in the scene. */ at: THREE.Vector3; box: THREE.Box3; /** A building made of sections, which are drawn like the rest of the city. */ sections?: { get: (signal: AbortSignal) => Promise<Part[]>; triangles: number; known: number } };
/** What detail takes on the graphics chip. */
export type Cost = { triangles: number; bytes: number };
type Head = { corners: number; faces: number; low: number[]; step: number; palette: string; drawn: number; picture: number; /** Where each picture is on the sheet. A fifth number says how much brighter than its own paint a lit picture shines after dark. */ spots?: number[][] };
type Shown = { spot: Spot; cost: Cost; away: () => void; own?: Own };
type Own = { mesh: THREE.Mesh; uniforms: Record<string, THREE.IUniform>; shadow: THREE.WebGLRenderTarget; /** The average of each picture on its sheet. */ means: THREE.WebGLRenderTarget; sun: THREE.Vector3 };

/** Meters from a landmark where its detail starts to load, and where it is let go. */
const NEAR = 560, GONE = 1000;
/** Buildings open one after the other, and new shadows take a picture of the whole city from the sun. So they wait until the last one stands, but no longer than this, in milliseconds. */
const SETTLED = 4000;
/** While people turn quickly, nothing closes to make room, or everything would close and open again. The view rests once it has turned less than `TURN`, in radians, for `REST` milliseconds. */
const TURN = 0.09, REST = 350;

/** How much detail may be open at once, on a phone and on a computer. What looks largest gets it first. */
export const ROOM = { small: { triangles: 140_000, bytes: 45e6 }, large: { triangles: 650_000, bytes: 250e6 } };
/** What a landmark takes before its file has said so. Four out of five files for phones take less than this. One that takes more is let go again after it loads, but a higher guess would keep out landmarks that do fit. */
const GUESS = { small: { triangles: 45_000, bytes: 8e6 }, large: { triangles: 120_000, bytes: 50e6 } };
/** How far away a landmark seems for its size, in meters: a church 200 m away looks as large as a house at half of that, and matters more than a shed next to the house. */
export const looks = (far: number, { x, y, z }: { x: number; y: number; z: number }) => (far * 40) / Math.min(80, Math.max(10, (y + Math.max(x, z)) / 2));
/** What is open counts as this many times closer. What is out of the picture counts as `BEHIND` times as far away: over the map, what stands behind the camera is often closer than what people look at, and would take all the room. `BEHIND` has to stay below `STAYS` times `STAYS`, or a house at the edge of the picture could keep trading places with another, and one beside someone on foot would close whenever they turn around. */
const STAYS = 1.5, BEHIND = 2;
/** Which ones get room, what looks largest first. A light one may fit where a heavy one has to wait. One that is open stays until another looks clearly larger, so two never keep taking each other's place. */
export function chosen<T extends { cost: Cost; far: number; open: boolean }>(all: T[], most: Cost): T[] {
  const rank = ({ far, open }: T) => (open ? (far - 60) / STAYS : far);
  let { triangles, bytes } = most;
  return [...all].sort((a, b) => rank(a) - rank(b)).filter(({ cost }) => {
    if (cost.triangles > triangles || cost.bytes > bytes) return false;
    triangles -= cost.triangles; bytes -= cost.bytes;
    return true;
  });
}

/** The files are stored compressed, so they are as small on any host. */
const unpack = (r: Response) => new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();

/** Reads a landmark's file: numbers are stored as changes from the one before, one byte plane at a time, which compresses well. */
export function readNear(file: ArrayBuffer) {
  const size = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as Head, all = new Uint8Array(file);
  const n = head.corners, m = head.faces * 3;
  if (4 + size + m * 3 + n * 15 + head.drawn * 4 + head.picture !== all.length) throw new Error("This landmark's file is cut short.");
  let at = 4 + size;
  const plane = (length: number) => all.subarray(at, (at += length));
  const triple = (length: number) => { const [a, b, c] = [plane(length), plane(length), plane(length)]; return (i: number) => a[i] | (b[i] << 8) | (c[i] << 16); };
  const index = new Uint32Array(m), back = triple(m);
  for (let i = 0, top = 0; i < m; i++) { const v = top - back(i); index[i] = v; if (v === top) top++; }
  // East, up and south from its lowest corner, then the kind of surface.
  const place = new Uint16Array(n * 4), normal = new Int8Array(n * 4), color = new Uint8Array(n * 4), picture = new Uint16Array(n * 2);
  for (const j of [0, 1, 2]) { const change = triple(n); for (let i = 0, v = 0; i < n; i++) { const z = change(i); v += (z >>> 1) ^ -(z & 1); place[i * 4 + j] = v; } }
  for (const j of [0, 1, 2]) { const p = plane(n); for (let i = 0; i < n; i++) normal[i * 4 + j] = ((p[i] << 24) >> 24) * 4; }
  const kind = plane(n), paint = plane(n), open = plane(n), colors = Array.from({ length: head.palette.length / 6 }, (_, i) => parseInt(head.palette.slice(i * 6, i * 6 + 6), 16)), spots = plane(head.drawn * 4);
  for (let i = 0, d = 0; i < n; i++) {
    const c = colors[paint[i]];
    color.set([c >> 16, (c >> 8) & 255, c & 255, open[i] * 8], i * 4);
    place[i * 4 + 3] = kind[i];
    if ((kind[i] & 15) >= 10) { picture[i * 2] = spots[d] | (spots[d + 1] << 8); picture[i * 2 + 1] = spots[d + 2] | (spots[d + 3] << 8); d += 4; }
  }
  return { head, index, place, normal, color, picture, image: head.picture ? all.slice(at) : null };
}

/** The parts that the shader of a landmark is compiled in, by kinds of surface. One that knows every kind takes the graphics chip far longer for each spot. Those with cutouts are drawn by themselves and after everything else, because the chip can't skip what they hide, and would work out every wall behind another one. */
const SKINS = ["PLAIN", "PICTURES", "ROOMS", "CUTOUTS"], skinFor = (kind: number) => (kind < 10 ? 0 : kind < 12 ? 3 : kind < 15 ? 1 : 2);
/** For the parts that another mesh with the same shape draws. */
const NOTHING = new THREE.MeshBasicMaterial({ visible: false });
/** Puts the triangles of each part together, and says where in the list each part is. */
export function bySkin(index: Uint32Array, place: Uint16Array) {
  // A triangle has the kind of its last corner, as on the graphics chip.
  const skins = new Uint8Array(index.length / 3), many = SKINS.map(() => 0);
  for (let i = 0; i < skins.length; i++) many[(skins[i] = skinFor(place[index[i * 3 + 2] * 4 + 3] & 15))] += 3;
  let end = 0;
  const starts = many.map((count) => (end += count) - count), groups = SKINS.flatMap((skin, k) => (many[k] ? [{ start: starts[k], count: many[k], skin }] : []));
  if (groups.length < 2) return { index, groups };
  const out = new Uint32Array(index.length);
  for (let i = 0; i < skins.length; i++) { const to = starts[skins[i]]; starts[skins[i]] += 3; for (let c = 0; c < 3; c++) out[to + c] = index[i * 3 + c]; }
  return { index: out, groups };
}

/** Swaps a landmark's plain shape for its detailed one while the view is close, one download at a time. `spots` may grow as more of the map arrives. `astc` names the landmarks whose picture this phone gets packed. */
export function nearby(spots: Spot[], folder: string, host: Host, wake: () => void, astc = new Set<string>()) {
  const shown = new Map<number, Shown>(), failed = new Set<number>(), eye = new THREE.Vector3(), device = host.small ? "small" : "large", costs = new Map<number, Cost>(), view = new THREE.Frustum(), size = new THREE.Vector3(), sight = new THREE.Matrix4(), /** Where the last look around found nothing more to load. */ calm = new THREE.Vector3(NaN, NaN, NaN), /** Which way the view went when it last turned. */ facing = new THREE.Quaternion();
  let loading: { spot: Spot; stop: AbortController } | null = null, gone = false, stale = 0, known = 0, /** How far the picture reached to the side. Turning the phone upright changes that. */ lens = 0, /** Runs while the view turns. */ turning: ReturnType<typeof setTimeout> | undefined;
  const away = (s: Spot) => s.box.distanceToPoint(eye);
  // A long building fills more of the screen, so its detail shows from farther away.
  const longest = (s: Spot) => Math.max(...s.box.getSize(size).toArray()), reach = (s: Spot) => NEAR + longest(s) * 0.25;
  const seems = (s: Spot) => looks(away(s), s.box.getSize(size)) * (view.intersectsBox(s.box) ? 1 : BEHIND);

  const drop = (s: Shown) => {
    s.away();
    shown.delete(s.spot.index);
    calm.setX(NaN);
    if (!s.own) stale ||= performance.now();
  };

  const costOf = (s: Spot): Cost => costs.get(s.index) ?? (s.sections ? { triangles: s.sections.triangles, bytes: s.sections.triangles * 130 } : GUESS[device]);
  /** Which landmarks get room among those that are open, on their way or close. While the view turns, what is open comes first, so the others only get what is left. */
  const worth = () => chosen(spots.filter((s) => shown.has(s.index) || s === loading?.spot || (!failed.has(s.index) && away(s) < reach(s))).map((spot) => ({ spot, cost: costOf(spot), far: turning && shown.has(spot.index) ? 0 : seems(spot), open: shown.has(spot.index) })), ROOM[device]);
  /** Whether this one fits only if others close. */
  const crowded = (spot: Spot) => (["triangles", "bytes"] as const).some((k) => [...shown.values()].reduce((n, s) => n + s.cost[k], costOf(spot)[k]) > ROOM[device][k]);
  /** Closes what has no room beside this one, what looks smallest first. False when this one itself has none, which shows only once its file says what it takes. */
  const fits = (spot: Spot, all = worth()) => {
    // Room was made before it loaded, so it opens even if someone has turned away since.
    if (!crowded(spot)) return true;
    const stays = new Set(all.map((o) => o.spot)), out = [...shown.values()].filter((s) => !stays.has(s.spot)).sort((a, b) => seems(a.spot) - seems(b.spot));
    if (!stays.has(spot)) return false;
    while (out.length && crowded(spot)) drop(out.pop()!);
    return true;
  };

  const load = async (spot: Spot, renderer: THREE.WebGLRenderer) => {
    const stop = new AbortController();
    loading = { spot, stop };
    try {
      if (spot.sections) {
        const parts = await spot.sections.get(stop.signal);
        if (gone || stop.signal.aborted || !fits(spot)) return;
        shown.set(spot.index, { spot, cost: costOf(spot), away: host.sections(spot.index, parts, spot.sections.known) });
        stale ||= performance.now();
        return;
      }
      const r = await fetch(`${folder}/${spot.name}${astc.has(spot.name) ? "-astc" : host.small ? "-small" : ""}.bin`, { signal: stop.signal });
      if (!r.ok) throw new Error(`${spot.name}: ${r.status}`);
      const { head, index: all, place, normal, color, picture, image } = readNear(await unpack(r)), { index, groups } = bySkin(all, place), packed = !!image && isKtx2(image), g = new THREE.BufferGeometry(), blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
      let sheet: THREE.Texture = blank;
      blank.needsUpdate = true;
      if (image) {
        // A picture with relief keeps its heights where others say how solid they are, so they must not darken its colors.
        sheet = packed ? await ktx2(image) : Object.assign(new THREE.Texture(await bitmapOf(new Blob([image], { type: "image/webp" }))), { flipY: false, needsUpdate: true });
        // Eight samples along a slanted surface cost a phone a third of its picture up close, and there two look the same.
        sheet.anisotropy = host.small ? 2 : 8;
      }
      // The shadow of something small, such as a wayside cross, is just as sharp with half as many dots, or a few of them would take all the room of a phone.
      const side = (host.small ? 1024 : 2048) / (longest(spot) < 6 ? 2 : 1), { width, height } = sheet.image as { width: number; height: number }, drawn = width * height * (packed ? 0.6 : 5.4);
      // Corners, pictures with their smaller copies, and the landmark's own shadow. Its depth has 16 bits, which is 3 mm on a building of 200 m.
      costs.set(spot.index, { triangles: head.faces, bytes: index.byteLength + place.byteLength + normal.byteLength + color.byteLength + picture.byteLength + drawn + side * side * 3 });
      if (gone || stop.signal.aborted || !fits(spot)) { sheet.dispose(); blank.dispose(); return; }
      g.setIndex(new THREE.BufferAttribute(index, 1));
      const spread = new THREE.InterleavedBuffer(place, 4);
      g.setAttribute("position", new THREE.InterleavedBufferAttribute(spread, 3, 0));
      g.setAttribute("aKind", new THREE.InterleavedBufferAttribute(spread, 1, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(normal, 4, true));
      g.setAttribute("aColor", new THREE.BufferAttribute(color, 4, true));
      g.setAttribute("aPicture", new THREE.BufferAttribute(picture, 2, true));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(32768, 32768, 32768), 57000);
      const shadow = sunPicture(side, THREE.UnsignedShortType), means = new THREE.WebGLRenderTarget(16, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
      const uniforms: Record<string, THREE.IUniform> = { ...host.skin.uniforms, uSheet: { value: sheet }, uMeans: { value: means.texture }, uSpots: { value: Array.from({ length: 16 }, (_, i) => new THREE.Vector4(...(head.spots?.[i] ?? [0, 0, 1, 1]))) }, uShine: { value: Array.from({ length: 16 }, (_, i) => head.spots?.[i]?.[4] ?? 1) }, uOwnMap: { value: shadow.depthTexture }, uOwnView: { value: new THREE.Matrix4() }, uOwnCell: { value: 1 }, uFoot: { value: spot.at.y } };
      const materials = groups.map(({ start, count, skin }, i) => {
        g.addGroup(start, count, i);
        return new THREE.ShaderMaterial({ defines: { ...host.skin.defines, [skin]: 1 }, vertexShader: nearVertex, fragmentShader: nearFragment, side: THREE.DoubleSide, uniforms, ...HOUSE_MARK, ...(skin === "CUTOUTS" && SOFT_EDGES) });
      });
      const wear = (cut: boolean) => materials.map((m, i) => ((groups[i].skin === "CUTOUTS") === cut ? m : NOTHING)), mesh = new THREE.Mesh(g, wear(false)), close = () => { host.scene.remove(mesh); for (const o of [g, ...materials, sheet, blank, shadow, means]) o.dispose(); };
      mesh.position.set(spot.at.x + head.low[0], spot.at.y + head.low[1], spot.at.z + head.low[2]);
      mesh.scale.setScalar(head.step);
      mesh.userData.house = true;
      // Its paving and its plants can reach farther than the light shape.
      mesh.renderOrder = host.turnOf(() => new THREE.Box3().setFromObject(mesh));
      if (groups.some(({ skin }) => skin === "CUTOUTS")) mesh.add(Object.assign(new THREE.Mesh(g, wear(true)), { renderOrder: HOUSES.usual }));
      // Until its shaders are ready the light shape stays, or the map would stand still.
      await renderer.compileAsync(mesh, new THREE.PerspectiveCamera(), host.scene);
      if (gone || stop.signal.aborted) return close();
      host.scene.add(mesh);
      shown.set(spot.index, { spot, cost: costOf(spot), own: { mesh, uniforms, shadow, means, sun: new THREE.Vector3() }, away() { host.swap(spot.index, false); close(); } });
      host.swap(spot.index, true);
    } catch {
      // The plain shape stays, unless the picture that didn't open has an ordinary version.
      if (!stop.signal.aborted && !astc.delete(spot.name)) failed.add(spot.index);
    } finally {
      if (loading?.stop === stop) loading = null;
      calm.setX(NaN);
      if (!gone) wake();
    }
  };

  const shade = new THREE.ShaderMaterial({ vertexShader: nearVertex, fragmentShader: nearShade, side: THREE.DoubleSide, uniforms: { uSheet: { value: null }, uSpots: { value: [] } } });
  const page = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: nearMeans, blending: THREE.NoBlending, depthTest: false, depthWrite: false, uniforms: { uSheet: { value: null }, uSpots: { value: [] } } }));
  page.frustumCulled = false;
  /** Works out the average of each picture of a landmark. */
  const average = (renderer: THREE.WebGLRenderer, { uniforms: { uSheet, uSpots }, means }: Own) => {
    const before = renderer.getRenderTarget();
    page.material.uniforms.uSheet.value = uSheet.value; page.material.uniforms.uSpots.value = uSpots.value;
    renderer.setRenderTarget(means);
    aside(renderer, () => renderer.render(page, new THREE.Camera()));
    renderer.setRenderTarget(before);
  };
  /** A sharp shadow of the landmark on itself. It is drawn again only when the sun moves. */
  const cast = (renderer: THREE.WebGLRenderer, spot: Spot, s: Own, sun: THREE.Vector3) => {
    // Without a sun yet, it is new, or the graphics chip lost it.
    if (!s.sun.lengthSq()) average(renderer, s);
    const ball = spot.box.getBoundingSphere(new THREE.Sphere()), r = ball.radius * 1.03, camera = new THREE.OrthographicCamera(-r, r, r, -r, 1, r * 2 + 2), only = new THREE.Scene(), { uSheet, uSpots, uOwnView, uOwnCell } = s.uniforms;
    camera.position.copy(ball.center).addScaledVector(sun, r + 1);
    camera.lookAt(ball.center);
    camera.updateMatrixWorld();
    shade.uniforms.uSheet.value = uSheet.value; shade.uniforms.uSpots.value = uSpots.value;
    const m = new THREE.Mesh(s.mesh.geometry, shade);
    m.position.copy(s.mesh.position); m.scale.copy(s.mesh.scale); m.frustumCulled = false;
    only.add(m);
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(s.shadow);
    renderer.clear();
    aside(renderer, () => renderer.render(only, camera));
    renderer.setRenderTarget(before);
    uOwnView.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    uOwnCell.value = (2 * r) / s.shadow.width;
    s.sun.copy(sun);
  };

  return {
    /** Looks at what is close, before each picture is drawn. */
    step(renderer: THREE.WebGLRenderer, camera: THREE.Camera) {
      eye.copy(camera.position);
      camera.updateMatrixWorld();
      view.setFromProjectionMatrix(sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const s of [...shown.values()]) if (away(s.spot) > GONE) drop(s);
      if (loading && away(loading.spot) > GONE) { loading.stop.abort(); loading = null; }
      if (facing.angleTo(camera.quaternion) > TURN) {
        facing.copy(camera.quaternion);
        calm.setX(NaN);
        clearTimeout(turning);
        // The picture may stand still by then, so this asks for another one.
        turning = setTimeout(() => { turning = undefined; calm.setX(NaN); wake(); }, REST);
      }
      const [side] = camera.projectionMatrix.elements;
      if (lens !== side) { lens = side; calm.setX(NaN); }
      // While nothing changes, a look around every two meters is enough.
      if (!loading && !(calm.distanceTo(eye) < 2 && known === spots.length)) {
        // Of those that will stay, the ones on the screen come first.
        const all = worth(), wait = all.filter((o) => !o.open), next = wait.find(({ spot }) => view.intersectsBox(spot.box)) ?? wait[0];
        if (next && fits(next.spot, all)) void load(next.spot, renderer);
        else { calm.copy(eye); known = spots.length; }
      }
      if (stale && (!loading || performance.now() - stale > SETTLED)) { stale = 0; host.shade(); }
      const sun = host.skin.uniforms.uSun.value as THREE.Vector3;
      for (const { spot, own } of shown.values()) if (own && !own.sun.equals(sun)) cast(renderer, spot, own, sun);
    },
    /** Which landmarks show their detail now, and what each of them takes. */
    status: () => [...shown.values()].map(({ spot, cost }) => ({ name: spot.name, away: away(spot), ...cost })),
    /** Draws each landmark's own shadow and its averages again after the graphics chip lost them. Without the shadow, all of its walls stand in the shade. */
    restore() { for (const { own } of shown.values()) own?.sun.set(0, 0, 0); },
    dispose() { gone = true; clearTimeout(turning); loading?.stop.abort(); for (const s of [...shown.values()]) drop(s); shade.dispose(); page.geometry.dispose(); page.material.dispose(); },
  };
}
