import * as THREE from "three";
import { bodyOf, poseOf, type Act, type Body, type Figure } from "./people-pose.ts";
import { COLUMNS, personFragment, personVertex, shadowFragment, shadowVertex, SPOTS, WIDE } from "./people-shaders.ts";
import { bytesOf, picture } from "./pictures.ts";

type Triple = readonly [number, number, number];
/** People made by `site/scripts/art/people`: their shapes, and a picture of the skin and clothes of each. */
export type People = { FIGURES: readonly Figure[]; BYTES: string; SHEETS: readonly string[] };
/** Someone on the map, in the scene's meters. `y` is what they stand on, and `turn` the way they look, as for vehicles. */
export type Person = Act & {
  /** Their place in the list of figures. */ who: number; x: number; y: number; z: number; turn: number; size: number; /** How much of them shows. */ show: number;
  /** The colors of tops, trousers and hair. Work clothes keep their own. */ top?: Triple; legs?: Triple; hair?: Triple;
  /** Whoever stands on something throws no shadow on the ground. */ shade?: boolean;
};
type Host = { group: THREE.Object3D; /** The city's light, haze, weather and shadows. */ uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; /** A phone shows less detail. */ small: boolean; /** How many people there can be at once. */ most: number };

/** Pixels that someone is tall on the screen for each shape, from the most detailed to the plainest. Below `GONE` nobody would see them. */
const PIXELS = [230, 64], GONE = 2.5;
/** The joints whose spots make the shadow: head, chest, hips, shoulders, elbows, wrists, knees, ankles and toes. */
const CASTS = [5, 3, 0, 7, 12, 8, 13, 9, 14, 17, 21, 18, 22, 19, 23], HEAD = 5;
const GRAY: Triple = [0.62, 0.62, 0.62];

/** Reads the corners of one shape. Lists of the same kind lie together in the file. */
function shapeOf(bytes: Uint8Array, from: number, [corners, index]: readonly [number, number]) {
  let at = from;
  const take = (n: number) => bytes.slice(at, (at += n)).buffer, g = new THREE.InstancedBufferGeometry();
  g.setAttribute("aAt", new THREE.BufferAttribute(new Int16Array(take(corners * 8)), 4)).setAttribute("aOut", new THREE.BufferAttribute(new Int8Array(take(corners * 4)), 4, true)).setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(take(corners * 4)), 2, true));
  g.setAttribute("aJoints", new THREE.BufferAttribute(new Uint8Array(take(corners * 4)), 4)).setAttribute("aHold", new THREE.BufferAttribute(new Uint8Array(take(corners * 4)), 4, true)).setIndex(new THREE.BufferAttribute(new Uint16Array(take(index * 2)), 1));
  return g;
}
/** Bytes that a shape takes in the file. */
const sizeOf = ([corners, index]: readonly [number, number]) => corners * 24 + index * 2;

/** Draws people. Each frame they are put in again, as with vehicles, and each gets the shape that fits their size on the screen. */
export function peopleOf({ FIGURES, BYTES, SHEETS }: People, { group, uniforms, defines, small, most }: Host) {
  const bytes = bytesOf(BYTES), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; };
  const rows = new Float32Array(WIDE * most * 4), all = keep(new THREE.DataTexture(rows, WIDE, most, THREE.RGBAFormat, THREE.FloatType)), eye = new THREE.Vector3(), ahead = new THREE.Vector3();
  const mine = { ...uniforms, uPeople: { value: all } };
  /** Which rows a mesh draws. */
  const listOf = () => new THREE.InstancedBufferAttribute(new Float32Array(most), 1).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
  const add = (shape: THREE.InstancedBufferGeometry, paint: THREE.Material, order: number) => { const list = listOf(), mesh = new THREE.Mesh(keep(shape.setAttribute("aWho", list) as THREE.InstancedBufferGeometry), paint); shape.instanceCount = 0; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = order; group.add(mesh); return { mesh, shape, list }; };
  let from = 0, gone = false;
  const figures = FIGURES.map((f, i) => {
    const paint = keep(new THREE.ShaderMaterial({ vertexShader: personVertex, fragmentShader: personFragment, defines, side: THREE.DoubleSide, uniforms: { ...mine, uSheet: { value: null as THREE.Texture | null } } }));
    const starts = f.shapes.map((s) => (from += sizeOf(s)) - sizeOf(s)), shapes: (ReturnType<typeof add> | null)[] = f.shapes.map(() => null), body: Body = bodyOf(f);
    // Nobody shows before their picture is here.
    const ready = picture(SHEETS[i]).then((t) => { if (gone) return t.dispose(); keep(t); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; paint.uniforms.uSheet.value = t; });
    return { body, tall: f.tall, paint, ready, at: (level: number) => (shapes[level] ??= add(shapeOf(bytes, starts[level], f.shapes[level]), paint, 12)), shapes };
  });
  const quad = new THREE.InstancedBufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 0, 1, -1, 0, 1], 3)).setIndex([0, 1, 2, 0, 2, 3]) as THREE.InstancedBufferGeometry;
  const shadows = add(quad, keep(new THREE.ShaderMaterial({ vertexShader: shadowVertex, fragmentShader: shadowFragment, defines, uniforms: mine, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })), 10);
  const meshes = () => [...figures.flatMap((f) => f.shapes.filter((s) => s !== null)), shadows], put = ({ shape, list }: typeof shadows, row: number) => { list.array[shape.instanceCount++] = row; };
  let scale = 1, many = 0;
  return {
    /** When everybody's picture is here. */
    ready: Promise.all(figures.map((f) => f.ready)),
    /** Starts a new picture, seen from `at` toward `to`. `pixels` is how large one meter is on the screen from one meter away. */
    begin(at: THREE.Vector3, to: THREE.Vector3, pixels: number) { eye.copy(at); ahead.copy(to).sub(at).normalize(); scale = pixels; many = 0; for (const m of meshes()) m.shape.instanceCount = 0; },
    put(p: Person) {
      const f = figures[p.who], dx = p.x - eye.x, dy = p.y + 1 - eye.y, dz = p.z - eye.z, far = Math.max(0.5, Math.hypot(dx, dy, dz)), tall = (f.tall * p.size * scale) / far;
      if (p.show <= 0.01 || many >= most || tall < GONE || !f.paint.uniforms.uSheet.value || (far > 6 && dx * ahead.x + dy * ahead.y + dz * ahead.z < 0)) return;
      const row = many++, at = row * WIDE * 4, set = (column: number, a: number, b: number, c: number, d = 0) => { const i = at + column * 4; rows[i] = a; rows[i + 1] = b; rows[i + 2] = c; rows[i + 3] = d; }, sin = Math.sin(p.turn), cos = Math.cos(p.turn);
      const spots = poseOf(f.body, p, rows, at);
      set(COLUMNS, p.x, p.y, p.z, p.turn); set(COLUMNS + 1, p.size, p.show, p.seed, p.shade === false ? 0 : 1);
      for (const [i, color] of [p.top, p.legs, p.hair].entries()) set(COLUMNS + 2 + i, ...(color ?? GRAY));
      const seen = tall * (small ? 0.6 : 1), level = seen > PIXELS[0] ? 0 : seen > PIXELS[1] ? 1 : 2;
      put(f.at(level), row);
      if (p.shade === false || level > 1) return;
      CASTS.forEach((j, i) => { const [x, y, z] = spots[j], up = y + (j === HEAD ? 0.09 : 0); set(SPOTS + i, p.x + (x * cos + z * sin) * p.size, p.y + up * p.size, p.z + (z * cos - x * sin) * p.size); });
      put(shadows, row);
    },
    /** Shows everybody who was put in. */
    end() {
      for (const { mesh, shape, list } of meshes()) { const n = shape.instanceCount; mesh.visible = n > 0; if (n) { list.clearUpdateRanges(); list.addUpdateRange(0, n); list.needsUpdate = true; } }
      if (many) all.needsUpdate = true;
    },
    /** How many people were drawn. */
    get drawn() { return many; },
    dispose() { gone = true; for (const t of trash) t.dispose(); for (const { mesh } of meshes()) mesh.removeFromParent(); },
  };
}
export type Crowd = ReturnType<typeof peopleOf>;
