import * as THREE from "three";
import { handOver, picture } from "./pictures.ts";
import { fog, terrainVertex } from "./shaders.ts";
import { sharpShader } from "./sharp-shader.ts";

/** Old maps and photos of a place: the folder they are in, the names of its years from the oldest on, and how far each year's picture of the whole map reaches from the center, in meters. The site adds this to `place.json` when a place has a `past` folder. */
export type Past = { made: string; years: string[]; reach: number };
/** What it needs from the city: the ground to dress anew, `other`, which brings the sharp tiles of another folder, and `rough`, which says that the ground is still a blur without them. */
type Host = { scene: THREE.Scene; terrain: { mesh: THREE.Object3D; material: THREE.ShaderMaterial }; other: (folder: string | null) => Promise<() => void>; rough: () => boolean; small: boolean };

/** The picture as it is. It has the light and the shadows of its own day, so the hills only add a little shade. */
const pastFragment = /* glsl */ `
  ${fog}
  ${sharpShader}
  uniform sampler2D uPast; uniform float uPastWide;
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist;
  void main() {
    vec3 c = sharpest(vPos.xz, texture2D(uPast, vec2(vPos.x, -vPos.z) / uPastWide + 0.5).rgb);
    c *= mix(1.0, clamp(dot(normalize(vNormal2), uSun) / uSun.y, 0.45, 1.4), 0.4) * uGround;
    gl_FragColor = vec4(haze(c, vDist), 1.0);
  }
`;

/**
 * The land as an old map or photo shows it. The old pictures use the textures of the sharp ground, so a phone needs hardly any more memory for them.
 * Everything in the scene that isn't marked with `userData.stays` belongs to today and isn't drawn meanwhile.
 */
export function pastOf({ scene, terrain: { mesh, material }, other, rough, small }: Host, base: string, { made, reach }: Past, renderer: THREE.WebGLRenderer, still: boolean) {
  const whole = { value: null as THREE.Texture | null };
  const old = new THREE.ShaderMaterial({ defines: { SHARP_GROUND: material.defines.SHARP_GROUND }, vertexShader: terrainVertex, fragmentShader: pastFragment, uniforms: { ...material.uniforms, uPast: whole, uPastWide: { value: 2 * reach } }, side: THREE.DoubleSide });
  /** For ground that is drawn in patches, which takes its material as a list. */
  const olds = [old];
  const folderOf = (of: string) => `past/${made}/${of}`;
  /** The picture of the whole map in a year. */
  const wholeOf = async (of: string) => { const sheet = await picture(`${base}/${folderOf(of)}/whole${small ? "-small" : ""}.webp`); sheet.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return sheet; };
  let year: string | null = null, asked = 0, gone = false, veil: ReturnType<typeof veilOver> | null = null;
  const eye = new THREE.Vector3();
  return {
    /** The year that shows, or null for today. */
    get year() { return year; },
    /** Whether today's houses stand on the old ground. */
    houses: false,
    /** Loads a year, or today with null. What it gives puts that on the ground. It gives null when that year shows already, or when someone has asked for another one since. */
    async load(next: string | null) {
      const turn = ++asked;
      if (next === year) return null;
      const [swap, sheet] = await Promise.all([other(next === null ? null : folderOf(next)), next === null ? null : wholeOf(next)]);
      if (turn !== asked || gone) { sheet?.dispose(); return null; }
      if (sheet) handOver(renderer, sheet);
      return () => { swap(); whole.value?.dispose(); whole.value = sheet; year = next; };
    },
    /** Gets the picture of the whole map again after the graphics chip lost it. The sharp tiles come again by themselves. */
    async again() {
      if (year === null) return;
      const mine = year, sheet = await wholeOf(mine);
      if (year !== mine || gone) return sheet.dispose();
      handOver(renderer, sheet);
      whole.value?.dispose();
      whole.value = sheet;
    },
    /** Draws the land of that year. `paint` draws the scene. */
    draw(paint: () => void) {
      if (year === null) return paint();
      const dressed: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [], away: THREE.Object3D[] = [];
      mesh.traverse((o) => { if (o instanceof THREE.Mesh && (o.material === material || (Array.isArray(o.material) && o.material[0] === material))) { dressed.push([o, o.material]); o.material = Array.isArray(o.material) ? olds : old; } });
      for (const o of scene.children) if (o.visible && !o.userData.stays && !(this.houses && o.userData.house)) { o.visible = false; away.push(o); }
      paint();
      for (const [o, own] of dressed) o.material = own;
      for (const o of away) o.visible = true;
    },
    /** Puts a still copy of the view over the map before the ground changes. `paint` draws the view, because a browser forgets the last picture. */
    cover(paint: () => void, from: THREE.Vector3) {
      if (still) return;
      paint();
      veil?.remove();
      veil = veilOver(renderer.domElement);
      eye.copy(from);
    },
    /** Lets the copy fade out once the new picture is more than a blur, after a while at the latest, and at once when the view moves. */
    step(at: THREE.Vector3, distance: number) {
      if (!veil) return;
      const moved = eye.distanceTo(at) > distance * 0.01;
      if (!moved && veil.age() < PATIENCE && rough()) return;
      veil.lift(moved ? 120 : 450);
      veil = null;
    },
    dispose() { gone = true; veil?.remove(); whole.value?.dispose(); old.dispose(); },
  };
}

/** How long the old view stays while the new tiles are on their way, in milliseconds. After that they turn sharp in plain sight. */
const PATIENCE = 2500;

/** A still copy of the view, which lies over the map while the ground below it changes. */
function veilOver(view: HTMLCanvasElement) {
  const copy = document.createElement("canvas"), since = performance.now();
  Object.assign(copy, { width: view.width, height: view.height });
  copy.getContext("2d")?.drawImage(view, 0, 0);
  copy.setAttribute("aria-hidden", "true");
  Object.assign(copy.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
  view.after(copy);
  // An empty canvas gives its memory back right away.
  const remove = () => { copy.remove(); copy.width = 0; };
  return {
    /** How long it has been there, in milliseconds. */
    age: () => performance.now() - since,
    lift(time: number) { copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: time, easing: "ease-out", fill: "forwards" }).finished.then(remove, remove); },
    remove,
  };
}
