import * as THREE from "three";
import { bytesLater } from "./later.ts";
import { bodyOf, holdOf, poseOf, type Act, type Figure, type Held } from "./people-pose.ts";
import { CROWN, shadePaint, sheetFor } from "./people-shade.ts";
import { CASTS, COLUMNS, EVEN, personFragment, personVertex, SPOTS, WIDE } from "./people-shaders.ts";
import { bytesOf, handOver } from "./pictures.ts";
import { drawerOf, sizeOf, skinOf } from "./skins.ts";

type Triple = readonly [number, number, number];
/** People made by `site/scripts/art/people`: their shapes, all but the most detailed ones, and a picture of the skin and clothes of each. */
export type People = { FIGURES: readonly Figure[]; BYTES: string; SHEETS: readonly string[] };
/** Someone on the map, in the scene's meters. `y` is what they stand on, and `turn` the way they look, as for vehicles. */
export type Person = (Act | { /** How they hold themselves, instead of what they do. It is asked only of someone who is in the picture. */ held: () => Held }) & {
  /** Their place in the list of figures. */ who: number; x: number; y: number; z: number; turn: number; size: number; /** How much of them shows. */ show: number;
  /** The colors of tops, trousers and hair. Work clothes keep their own. */ top?: Triple; legs?: Triple; hair?: Triple;
  /** Whoever stands on something throws no shadow on the ground. */ shade?: boolean;
};
export type PeopleHost = { renderer: THREE.WebGLRenderer; group: THREE.Object3D; /** The city's light, haze, weather and shadows. */ uniforms: Record<string, THREE.IUniform>; defines: Record<string, unknown>; /** A phone shows less detail. */ small: boolean; /** How large one meter is on the screen from one meter away, in pixels. */ scale: THREE.IUniform<number>; /** How many people there can be at once. */ most: number; wake: () => void };

/** Pixels that someone is tall on the screen for each shape, from the most detailed to the plainest. Below `GONE` nobody would see them. */
const PIXELS = [230, 64], GONE = 2.5;
/** Pixels that someone is tall who still throws a shadow. */
const SHADE = 28;
const GRAY: Triple = [EVEN, EVEN, EVEN];

/** Draws people. Each frame they are put in again, as with vehicles, and each gets the shape that fits their size on the screen. `close` fetches the most detailed shapes, once someone is that near. */
export function peopleOf({ FIGURES, BYTES, SHEETS }: People, { renderer, group, uniforms, defines, small, scale, most, wake }: PeopleHost, close: () => Promise<Pick<People, "BYTES">>) {
  const drawer = drawerOf({ group, columns: WIDE, most, wake }), { rows, keep } = drawer, eye = new THREE.Vector3(), ahead = new THREE.Vector3(), mine = { ...uniforms, uPeople: { value: drawer.table } };
  /** The most detailed shapes are in a file of their own. */
  const near = bytesLater(async () => bytesOf((await close()).BYTES), wake), others = bytesOf(BYTES), ends = [0, 0];
  let gone = false;
  const figures = FIGURES.map((f, i) => {
    const paint = keep(new THREE.ShaderMaterial({ vertexShader: personVertex, fragmentShader: personFragment, defines: f.bands ? { ...defines, BANDS: 1 } : defines, side: THREE.DoubleSide, uniforms: { ...mine, uSheet: { value: null as THREE.Texture | null } } }));
    const levels = f.shapes.map((size, level) => { const file = Math.min(1, level), from = ends[file]; ends[file] += sizeOf(size); return { size, from, file: file ? () => others : near }; });
    const ready = skinOf(SHEETS[i]).then((t) => {
      if (gone) return t.dispose();
      handOver(renderer, keep(t)); paint.uniforms.uSheet.value = t;
    });
    return { body: bodyOf(f), ready, /** Their shape for a level. */ at: drawer.shapes(levels, paint) };
  });
  const shadows = drawer.add(sheetFor(new THREE.InstancedBufferGeometry()), keep(shadePaint(defines, mine)), 10);
  return {
    /** When everybody's picture is here. */
    ready: Promise.all(figures.map((f) => f.ready)),
    figures: FIGURES,
    /** What stays the same in every pose of each of them. */
    bodies: figures.map((f) => f.body),
    /** Starts a new picture, seen from `at` toward `to`. */
    begin(at: THREE.Vector3, to: THREE.Vector3) { eye.copy(at); ahead.copy(to).sub(at).normalize(); drawer.begin(); },
    put(p: Person) {
      const f = figures[p.who], dx = p.x - eye.x, dy = p.y + 1 - eye.y, dz = p.z - eye.z, far = Math.max(0.5, Math.hypot(dx, dy, dz)), tall = (f.body.tall * p.size * scale.value) / far;
      // Nobody fills the whole picture when they walk past the eye.
      const show = p.show * Math.min(1, (far - 0.8) / 0.5);
      if (show <= 0.01 || tall < GONE || (far > 6 && dx * ahead.x + dy * ahead.y + dz * ahead.z < 0)) return;
      const row = drawer.next();
      if (row < 0) return;
      const at = row * WIDE * 4, set = (column: number, a: number, b: number, c: number, d = 0) => { const i = at + column * 4; rows[i] = a; rows[i + 1] = b; rows[i + 2] = c; rows[i + 3] = d; }, sin = Math.sin(p.turn), cos = Math.cos(p.turn);
      const spots = "held" in p ? holdOf(f.body, p.held(), rows, at) : poseOf(f.body, p, rows, at);
      set(COLUMNS, p.x, p.y, p.z, p.turn); set(COLUMNS + 1, p.size, show, 0);
      for (const [i, color] of [p.top, p.legs, p.hair].entries()) set(COLUMNS + 2 + i, ...(color ?? GRAY));
      const seen = tall * (small ? 0.6 : 1), level = seen > PIXELS[0] ? 0 : seen > PIXELS[1] ? 1 : 2;
      drawer.put(f.at(level), row);
      if (p.shade === false || seen < SHADE) return;
      CASTS.forEach((j, i) => { const [x, y, z] = spots[j]; set(SPOTS + i, p.x + (x * cos + z * sin) * p.size, p.y + (y + (i ? 0 : CROWN)) * p.size, p.z + (z * cos - x * sin) * p.size); });
      drawer.put(shadows, row);
    },
    /** Shows everybody who was put in. */
    end: drawer.end,
    dispose() { gone = true; drawer.dispose(); },
  };
}
export type Crowd = ReturnType<typeof peopleOf>;
