import * as THREE from "three";
import { bodyOf, poseOf, type Act, type Figure } from "./people-pose.ts";
import { CASTS, COLUMNS, EVEN, personFragment, personVertex, shadowFragment, shadowVertex, SPOTS, WIDE } from "./people-shaders.ts";
import { bytesOf, handOver, picture } from "./pictures.ts";

type Triple = readonly [number, number, number];
/** People made by `site/scripts/art/people`: their shapes, all but the most detailed ones, and a picture of the skin and clothes of each. */
export type People = { FIGURES: readonly Figure[]; BYTES: string; SHEETS: readonly string[] };
/** Someone on the map, in the scene's meters. `y` is what they stand on, and `turn` the way they look, as for vehicles. */
export type Person = Act & {
  /** Their place in the list of figures. */ who: number; x: number; y: number; z: number; turn: number; size: number; /** How much of them shows. */ show: number;
  /** The colors of tops, trousers and hair. Work clothes keep their own. */ top?: Triple; legs?: Triple; hair?: Triple;
  /** Whoever stands on something throws no shadow on the ground. */ shade?: boolean;
};
export type PeopleHost = { renderer: THREE.WebGLRenderer; group: THREE.Object3D; /** The city's light, haze, weather and shadows. */ uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; /** A phone shows less detail. */ small: boolean; /** How large one meter is on the screen from one meter away, in pixels. */ scale: THREE.IUniform<number>; /** How many people there can be at once. */ most: number; wake: () => void };
type Drawn = { mesh: THREE.Mesh; shape: THREE.InstancedBufferGeometry; /** The rows of the people that it draws. */ list: THREE.InstancedBufferAttribute };

/** Pixels that someone is tall on the screen for each shape, from the most detailed to the plainest. Below `GONE` nobody would see them. */
const PIXELS = [230, 64], GONE = 2.5;
/** Pixels that someone is tall who still throws a shadow. */
const SHADE = 28;
/** Milliseconds until files that didn't arrive are asked for again. */
const AGAIN = 15_000;
const GRAY: Triple = [EVEN, EVEN, EVEN];

/** Reads one shape. Its lists are written number by number: the low bytes of all corners, then the high ones, each as the change from the corner before it. */
export function shapeOf(bytes: Uint8Array, from: number, [corners, index]: readonly [number, number]) {
  let at = from;
  const read = <T extends Int16Array | Int8Array | Uint16Array | Uint8Array>(list: T, wide: number, share = false) => {
    const more = list.BYTES_PER_ELEMENT > 1 ? corners : 0;
    for (let j = 0; j < wide; j++) {
      // It starts over beyond its largest number, as the list does by itself.
      for (let i = 0, v = 0; i < corners; i++) { const n = bytes[at + i] | (more && bytes[at + more + i] << 8); v += (n >> 1) ^ -(n & 1); list[i * wide + j] = v; }
      at += corners + more;
    }
    return new THREE.BufferAttribute(list, wide, share);
  };
  const g = new THREE.InstancedBufferGeometry().setAttribute("aAt", read(new Int16Array(corners * 4), 4)).setAttribute("aOut", read(new Int8Array(corners * 4), 4, true)).setAttribute("uv", read(new Uint16Array(corners * 2), 2, true)).setAttribute("aJoints", read(new Uint8Array(corners * 4), 4)).setAttribute("aHold", read(new Uint8Array(corners * 4), 4, true));
  const list = new Uint16Array(index);
  for (let i = 0, next = 0; i < index; i++) { const back = bytes[at + i] | (bytes[at + index + i] << 8); list[i] = next - back; if (!back) next++; }
  return g.setIndex(new THREE.BufferAttribute(list, 1)) as THREE.InstancedBufferGeometry;
}
/** Bytes that a shape takes in the file. */
export const sizeOf = ([corners, index]: readonly [number, number]) => corners * 24 + index * 2;

/** Draws people. Each frame they are put in again, as with vehicles, and each gets the shape that fits their size on the screen. `close` fetches the most detailed shapes, once someone is that near. */
export function peopleOf({ FIGURES, BYTES, SHEETS }: People, { renderer, group, uniforms, defines, small, scale, most, wake }: PeopleHost, close: () => Promise<Pick<People, "BYTES">>) {
  const trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(t: T) => { trash.push(t); return t; }, drawn: Drawn[] = [];
  const rows = new Float32Array(WIDE * most * 4), all = keep(new THREE.DataTexture(rows, WIDE, most, THREE.RGBAFormat, THREE.FloatType)), eye = new THREE.Vector3(), ahead = new THREE.Vector3(), mine = { ...uniforms, uPeople: { value: all } };
  const add = (g: THREE.InstancedBufferGeometry, paint: THREE.Material, order: number): Drawn => {
    const list = new THREE.InstancedBufferAttribute(new Float32Array(most), 1).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute, shape = keep(g.setAttribute("aWho", list) as THREE.InstancedBufferGeometry), mesh = new THREE.Mesh(shape, paint), one = { mesh, shape, list };
    shape.instanceCount = 0; mesh.frustumCulled = false; mesh.renderOrder = order; mesh.visible = false; group.add(mesh); drawn.push(one);
    return one;
  };
  /** The most detailed shapes are in a file of their own. */
  const files: [near: Uint8Array | null, others: Uint8Array] = [null, bytesOf(BYTES)], ends = [0, 0];
  let gone = false, many = 0, /** When that file can be asked for, by the clock of the page. */ soonest = 0, /** Whether a shape was made for this picture. One is enough, because each takes a phone some milliseconds. */ made = false, /** Whether another one waits for the next picture. */ more = false;
  const ask = () => { soonest = Infinity; close().then((file) => { if (!gone) { files[0] = bytesOf(file.BYTES); wake(); } }, () => { soonest = performance.now() + AGAIN; }); };
  const figures = FIGURES.map((f, i) => {
    const paint = keep(new THREE.ShaderMaterial({ vertexShader: personVertex, fragmentShader: personFragment, defines, side: THREE.DoubleSide, uniforms: { ...mine, uSheet: { value: null as THREE.Texture | null } } }));
    const starts = f.shapes.map((s, level) => { const file = Math.min(1, level), start = ends[file]; ends[file] += sizeOf(s); return start; }), shapes: (Drawn | null)[] = f.shapes.map(() => null);
    const ready = picture(SHEETS[i]).then((t) => {
      if (gone) return t.dispose();
      keep(t); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
      handOver(renderer, t); paint.uniforms.uSheet.value = t;
    });
    /** Their shape for a level, or a plainer one while that isn't here. */
    const at = (level: number): Drawn => {
      const had = shapes[level], last = level === f.shapes.length - 1, bytes = files[Math.min(1, level)];
      if (had) return had;
      if (!bytes && performance.now() >= soonest) ask();
      if (bytes && made && !last) more = true;
      if (!bytes || (made && !last)) return at(level + 1);
      made = true;
      const g = shapeOf(bytes, starts[level], f.shapes[level]);
      // The page needs no copy of its own once they are on the graphics chip.
      for (const a of [...Object.values(g.attributes), g.index!] as THREE.BufferAttribute[]) a.onUpload(function (this: THREE.BufferAttribute) { (this as { array: unknown }).array = null; });
      return (shapes[level] = add(g, paint, 12));
    };
    return { body: bodyOf(f), ready, at };
  });
  const quad = new THREE.InstancedBufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 0, 1, -1, 0, 1], 3)).setIndex([0, 1, 2, 0, 2, 3]) as THREE.InstancedBufferGeometry;
  const shadows = add(quad, keep(new THREE.ShaderMaterial({ vertexShader: shadowVertex, fragmentShader: shadowFragment, defines, uniforms: mine, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })), 10);
  const put = ({ shape, list }: Drawn, row: number) => { list.array[shape.instanceCount++] = row; };
  return {
    /** When everybody's picture is here. */
    ready: Promise.all(figures.map((f) => f.ready)),
    figures: FIGURES,
    /** Starts a new picture, seen from `at` toward `to`. */
    begin(at: THREE.Vector3, to: THREE.Vector3) { eye.copy(at); ahead.copy(to).sub(at).normalize(); many = 0; made = more = false; for (const { shape } of drawn) shape.instanceCount = 0; },
    put(p: Person) {
      const f = figures[p.who], dx = p.x - eye.x, dy = p.y + 1 - eye.y, dz = p.z - eye.z, far = Math.max(0.5, Math.hypot(dx, dy, dz)), tall = (f.body.tall * p.size * scale.value) / far;
      // Nobody fills the whole picture when they walk past the eye.
      const show = p.show * Math.min(1, (far - 0.8) / 0.5);
      if (show <= 0.01 || many >= most || tall < GONE || (far > 6 && dx * ahead.x + dy * ahead.y + dz * ahead.z < 0)) return;
      const row = many++, at = row * WIDE * 4, set = (column: number, a: number, b: number, c: number, d = 0) => { const i = at + column * 4; rows[i] = a; rows[i + 1] = b; rows[i + 2] = c; rows[i + 3] = d; }, sin = Math.sin(p.turn), cos = Math.cos(p.turn);
      const spots = poseOf(f.body, p, rows, at);
      set(COLUMNS, p.x, p.y, p.z, p.turn); set(COLUMNS + 1, p.size, show, 0);
      for (const [i, color] of [p.top, p.legs, p.hair].entries()) set(COLUMNS + 2 + i, ...(color ?? GRAY));
      const seen = tall * (small ? 0.6 : 1), level = seen > PIXELS[0] ? 0 : seen > PIXELS[1] ? 1 : 2;
      put(f.at(level), row);
      if (p.shade === false || seen < SHADE) return;
      // The first one is the head, whose middle is above its joint.
      CASTS.forEach((j, i) => { const [x, y, z] = spots[j]; set(SPOTS + i, p.x + (x * cos + z * sin) * p.size, p.y + (y + (i ? 0 : 0.09)) * p.size, p.z + (z * cos - x * sin) * p.size); });
      put(shadows, row);
    },
    /** Shows everybody who was put in. */
    end() {
      for (const { mesh, shape, list } of drawn) { const n = shape.instanceCount; mesh.visible = n > 0; if (n) { list.clearUpdateRanges(); list.addUpdateRange(0, n); list.needsUpdate = true; } }
      if (many) all.needsUpdate = true;
      if (more) wake();
    },
    dispose() { gone = true; for (const t of trash) t.dispose(); for (const { mesh } of drawn) mesh.removeFromParent(); },
  };
}
export type Crowd = ReturnType<typeof peopleOf>;
