// Trees without their leaves, on a day of the year: real branches up close, and pictures of the same branches for everything farther away. trees.ts loads this with the first day on which a tree has lost some.
import * as THREE from "three";
import { into } from "./aside.ts";
import { bakeFragment, bakeVertex, bareFragment, bareVertex, FAR, THICK } from "./bare-shaders.ts";
import { type Line, woodOf } from "./bare-wood.ts";
import { pacer } from "./later.ts";
import { SOFT_EDGES } from "./soft-edges.ts";
import { BARKED, HALF, THIN, VIEWS } from "./tree-shaders.ts";
import { crownOn, type Found, type TreeName, type Year } from "./trees.ts";
import { treesNear } from "./trees-near.ts";

type Uniforms = Record<string, THREE.IUniform>;
/** What trees.ts knows of the trees on one sheet: what each kind is called, or null when it stays green, and which picture it has. */
export type Sheet = { names: readonly (TreeName | null)[]; kinds: readonly { picture: number }[]; own: Uniforms };
/** How many pixels wide a picture of a bare tree is. A phone gets smaller ones, because all of them together take 14 MB there. */
const SIDE = { large: 192, small: 128 };
/** Branches that are at most this share of their trunk are drawn here. Every tree up close has the thicker ones anyway, down to a third of its trunk at most. */
const STUMP = 0.45;

/** The corners of all lines of a tree, two for each spot, the triangles between them, where those begin that only a bare tree has, and how much of what people see of its crown has the color of bark. */
export function ribbonsOf(lines: readonly Line[]) {
  const many = lines.reduce((n, { spots }) => n + spots.length, 0), spot = new Int16Array(many * 8), way = new Int8Array(many * 8), index = new Uint16Array((many - lines.length) * 6), trunk = lines[0].spots[1][3], most = trunk * STUMP;
  const inTrunk = (thick: number) => thick >= most, short = (n: number, all: number) => Math.round(Math.max(-1, Math.min(1, n / all)) * 32767);
  let v = 0, own = 0, seen = 0, barked = 0;
  for (const { spots } of lines) for (let i = 0; i < spots.length - 1; i++) if (inTrunk(spots[i][3])) own += 6;
  let thick = 0, thin = own;
  for (const { spots, rank } of lines) for (let i = 0; i < spots.length; i++) {
    const [x, y, z, wide] = spots[i], a = spots[Math.max(i - 1, 0)], b = spots[Math.min(i + 1, spots.length - 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
    for (let side = -1; side < 2; side += 2, v++) {
      spot[v * 4] = short(x, FAR); spot[v * 4 + 1] = short(y, FAR); spot[v * 4 + 2] = short(z, FAR); spot[v * 4 + 3] = short(wide, THICK);
      for (let k = 0; k < 3; k++) way[v * 4 + k] = Math.round(((b[k] - a[k]) / long) * 127);
      way[v * 4 + 3] = side * Math.max(1, Math.round(rank * 127));
    }
    if (i === spots.length - 1) continue;
    // The last corner of each is the right one of the spot where the piece begins. See `vSunny` in bare-shaders.ts.
    const q = v - 2, to = inTrunk(wide) ? (thick += 6) : (thin += 6);
    index[to - 6] = q + 2; index[to - 5] = q; index[to - 4] = q + 1; index[to - 3] = q + 3; index[to - 2] = q + 2; index[to - 1] = q + 1;
    if (!inTrunk(wide)) { const area = wide * long, t = Math.max(0, Math.min(1, (wide - THIN) / (BARKED - THIN))); seen += area; barked += area * t * t * (3 - 2 * t); }
  }
  return { spot, way, index, own, barked: barked / (seen || 1) };
}

/** Everything about bare trees. `sheets` may still grow, `most` is how many trees may stand close by, and `wake` asks for a new picture once there is more to see. */
export function bareOf({ crowns, defines, small, most, blank, sheets, wake }: { crowns: THREE.Object3D; defines: Record<string, unknown>; small: boolean; most: number; /** What trees read instead of their pictures without any. */ blank: THREE.Texture; sheets: readonly Sheet[]; wake: () => void }) {
  type Near = ReturnType<typeof treesNear>;
  type Family = Sheet & { /** The trees up close, by kind, as they grow. */ near: (Near | null)[]; paint: THREE.ShaderMaterial; pictures: THREE.WebGLRenderTarget; fresh: boolean };
  const all = new THREE.Group(), side = small ? SIDE.small : SIDE.large, eye = new THREE.Camera(), families: Family[] = [], shapes: THREE.BufferGeometry[] = [], /** The trees that wait for their pictures. */ waiting: { family: Family; picture: number; g: THREE.InstancedBufferGeometry }[] = [];
  const brush = new THREE.ShaderMaterial({
    vertexShader: bakeVertex, fragmentShader: bakeFragment, uniforms: { uSheet: { value: new THREE.Vector2() }, uShape: { value: 0 }, uPixel: { value: (2 * HALF) / side } }, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    // Two twigs in the same pixel cover more of it than one, but never more than all.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
  });
  const pause = pacer(() => new Promise((go) => setTimeout(go)));
  let gone = false, busy = false;
  crowns.add(all);
  /** Makes room for the sheets that came since. */
  const meet = () => {
    for (const { names, kinds, own } of sheets.slice(families.length)) {
      const { x, y } = own.uSheet.value as THREE.Vector2, pictures = new THREE.WebGLRenderTarget(x * VIEWS * side, y * VIEWS * side, { format: THREE.RedFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
      families.push({ names, kinds, own, near: kinds.map(() => null), paint: new THREE.ShaderMaterial({ defines: { ...defines, YEAR: 1 }, vertexShader: bareVertex, fragmentShader: bareFragment, uniforms: own, side: THREE.DoubleSide, ...SOFT_EDGES }), pictures, fresh: true });
    }
  };
  meet();
  /** Grows the trees of all sheets, with pauses, because all at once they would hold up a phone for more than half a second. */
  const grow = async () => {
    busy = true;
    for (const family of families) for (const [i, name] of family.names.entries()) {
      if (!name || family.near[i]) continue;
      const lines = await woodOf(name, pause);
      if (gone) return;
      const { spot, way, index, own, barked } = ribbonsOf(lines), aSpot = new THREE.BufferAttribute(spot, 4, true), aWay = new THREE.BufferAttribute(way, 4, true), triangles = new THREE.BufferAttribute(index, 1);
      const [g, close] = [0, 1].map(() => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute("aSpot", aSpot); g.setAttribute("aWay", aWay); g.setIndex(triangles); shapes.push(g); return g; }), near = treesNear(close, family.paint, most);
      g.instanceCount = VIEWS * VIEWS; close.setDrawRange(own, Infinity);
      // A tree with dark red leaves is a maple in another color, so both have the same name, branches and pictures.
      for (const [k, other] of family.names.entries()) if (other === name) { family.near[k] = near; family.own.uBarked.value[k] = barked; }
      all.add(near.m); waiting.push({ family, picture: family.kinds[i].picture, g });
      wake(); await pause();
      if (gone) return;
    }
    busy = false;
  };
  return {
    /** Takes the pictures of the next tree that has none, and says whether there was one. */
    shoot(renderer: THREE.WebGLRenderer) {
      if (families.length < sheets.length) meet();
      if (!busy && families.some(({ names, near }) => names.some((name, i) => name && !near[i]))) void grow();
      const next = waiting.shift();
      if (!next) return false;
      const { family: { own, pictures, fresh }, picture, g } = next, m = new THREE.Mesh(g, brush);
      m.frustumCulled = false; brush.uniforms.uSheet.value.copy(own.uSheet.value); brush.uniforms.uShape.value = picture;
      into(renderer, pictures, () => renderer.render(m, eye), fresh);
      if (fresh) { next.family.fresh = false; own.uBare.value = pictures.texture; own.uFiner.value = Math.log2((own.uSide.value as number) / side); }
      return true;
    },
    /** Puts branches on the trees in the picture, given with the nearest first, that have lost some of their leaves. */
    from(trees: readonly Found[], { day, trees: dates }: Year) {
      const near = new Set(families.flatMap((f) => f.near.filter((n) => n !== null)));
      for (const n of near) n.clear();
      for (const [, stand, k] of trees) {
        const kind = stand.under[k * 4 + 3], name = families[stand.family]?.names[kind];
        if (name && crownOn(day, dates[name]) !== "full") families[stand.family].near[kind]?.put(stand, k);
      }
      for (const n of near) n.send();
    },
    /** One mesh, so that its shader can be built ahead. */
    sample: () => new THREE.Mesh(new THREE.BufferGeometry(), families[0]?.paint),
    dispose() {
      gone = true; all.removeFromParent(); brush.dispose();
      for (const { own, paint, pictures } of families) { own.uBare.value = blank; paint.dispose(); pictures.dispose(); }
      for (const g of shapes) g.dispose();
    },
  };
}
