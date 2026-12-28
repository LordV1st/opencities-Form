import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { pillarFragment, pillarShadowFragment, pillarShadowVertex, pillarVertex } from "./pillar-shaders.ts";

/** An upright block that says something by its height and its color, such as how warm a year was. All sizes are in meters. */
export type Pillar = {
  id: string; at: [lat: number, lon: number]; /** The compass direction in degrees that its front looks at. The back looks the same. */ facing: number;
  tall: number; wide: number; deep: number; /** Such as "#2171b5". */ color: string;
  /** A whole number that stands on the front and the back, from the bottom to the top, such as a year. At most four digits. */ number?: number;
  /** What to write over it while it is marked. */ name?: string;
};
export type Pillars = ReturnType<typeof pillarsOf>;
type Host = {
  list: Pillar[]; ground: Ground; scene: THREE.Scene; uniforms: Record<string, THREE.IUniform>;
  /** From latitude and longitude to meters east and south of the middle of the map. */
  spot: (at: [lat: number, lon: number]) => [x: number, z: number];
  still: boolean; wake: () => void;
};

/** How long all of them take to rise and to sink again, in seconds, and which part of that a single one takes. */
const RISE = 3.2, SINK = 0.7, ONE = 0.22;
/** How much wider the marked one is than the others. */
const MARKED = 1.5;

/** How much of a pillar is out of the ground, from 0 to 1, when the whole row has come `far`. They follow each other in the order of the list. */
export const risen = (far: number, i: number, many: number) => { const from = many > 1 ? (i / (many - 1)) * (1 - ONE) : 0; return THREE.MathUtils.smoothstep(far, from, from + ONE); };

/** The digits from 0 to 9 beside each other, white on black. */
function digits() {
  const canvas = typeof document === "undefined" ? null : Object.assign(document.createElement("canvas"), { width: 640, height: 96 }), g = canvas?.getContext("2d");
  if (!canvas || !g) return new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  g.fillRect(0, 0, 640, 96);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.font = '700 96px "Avenir Next", "Segoe UI", Roboto, Arial, sans-serif';
  for (let i = 0; i < 10; i++) g.fillText(String(i), i * 64 + 32, 83, 60);
  return Object.assign(new THREE.CanvasTexture(canvas), { anisotropy: 4 });
}

/** Pillars in the city, for a page that compares things by their height and color. They rise out of the ground one after another. */
export function pillarsOf({ list, ground, scene, uniforms, spot, still, wake }: Host) {
  const many = list.length, shape = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), seat = new THREE.Object3D(), color = new THREE.Color(), words = digits();
  const attribute = (size: number) => new THREE.InstancedBufferAttribute(new Float32Array(many * size), size), colors = attribute(3), marks = attribute(1), numbers = attribute(1);
  shape.setAttribute("aColor", colors).setAttribute("aMarked", marks).setAttribute("aNumber", numbers);
  const solid = new THREE.ShaderMaterial({ vertexShader: pillarVertex, fragmentShader: pillarFragment, uniforms: { ...uniforms, uDigits: { value: words } } });
  // The stencil is the one of the other shadows, so ground that lies in two of them isn't darker.
  const dark = new THREE.ShaderMaterial({ vertexShader: pillarShadowVertex, fragmentShader: pillarShadowFragment, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
  const mesh = new THREE.InstancedMesh(shape, solid, many), shadow = new THREE.InstancedMesh(shape, dark, many);
  shadow.instanceMatrix = mesh.instanceMatrix; mesh.renderOrder = 11; shadow.renderOrder = 6.1;
  for (const m of [mesh, shadow]) { m.frustumCulled = false; scene.add(m); }
  // On a slope a pillar reaches down to the lowest corner.
  const feet = list.map(({ at, wide, deep }) => { const [x, z] = spot(at), r = Math.max(wide, deep) / 2; return { x, z, y: Math.min(...[[0, 0], [-r, -r], [r, -r], [-r, r], [r, r]].map(([a, b]) => ground(x + a, z + b))) }; });
  list.forEach((p, i) => { color.setStyle(p.color, THREE.LinearSRGBColorSpace).toArray(colors.array, i * 3); numbers.setX(i, p.number ?? -1); });

  let marked = -1, /** The one that someone tapped. */ chosen: string | null = null, up = true, /** How far the row has come, from 0 to 1. */ far = 0;
  const outOf = (i: number) => (up ? risen(far, i, many) : far);
  const place = () => {
    list.forEach((p, i) => {
      const more = i === marked ? MARKED : 1;
      seat.position.set(feet[i].x, feet[i].y, feet[i].z); seat.rotation.set(0, Math.PI - (p.facing * Math.PI) / 180, 0); seat.scale.set(p.wide * more, Math.max(0.001, p.tall * outOf(i)), p.deep * more); seat.updateMatrix();
      mesh.setMatrixAt(i, seat.matrix); marks.setX(i, i === marked ? 1 : 0);
    });
    mesh.instanceMatrix.needsUpdate = marks.needsUpdate = true;
    // A tap asks for it, and it grew.
    mesh.boundingSphere = null;
  };
  place();
  const v = new THREE.Vector3(), mark = (id: string | null) => { marked = list.findIndex((p) => p.id === id); place(); wake(); };
  return {
    /** Where they stand, in the scene's meters. */
    feet,
    get chosen() { return chosen; },
    /** Makes one stand out, or none. */
    mark,
    /** Marks the one that someone tapped, by its id, and gives its id. With null it is let go, but still stands out. */
    choose<T extends string | null>(id: T): T { chosen = id; if (id !== null) mark(id); return id; },
    /** The middle of the chosen one. */
    get middle() { const i = list.findIndex((p) => p.id === chosen); return i < 0 ? null : new THREE.Vector3(feet[i].x, feet[i].y + list[i].tall / 2, feet[i].z); },
    /** What stands over the marked one, and where: right above its top, also while it rises. */
    get title() { const p = up ? list[marked] : undefined; return p?.name ? { name: p.name, at: v.set(feet[marked].x, feet[marked].y + p.tall * outOf(marked) + 0.3, feet[marked].z) } : null; },
    /** Lets them sink into the ground. */
    sink() { up = false; wake(); },
    /** It gives false once the last one is gone, and then nothing of this is needed. */
    step(dt: number) {
      const to = up ? 1 : 0;
      if (far !== to) { far = still ? to : up ? Math.min(1, far + dt / RISE) : Math.max(0, far - dt / SINK); place(); wake(); }
      return up || far > 0;
    },
    /** The pillar at a spot on the screen, in pixels from the top left, and how far away it is. One that a tap misses by less than `slack` pixels counts too, unless it hits another. */
    under(px: number, py: number, camera: THREE.PerspectiveCamera, width: number, height: number, slack: number): { id: string; far: number } | null {
      if (!up) return null;
      const caster = new THREE.Raycaster(), per = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
      caster.setFromCamera(new THREE.Vector2((px / width) * 2 - 1, 1 - (py / height) * 2), camera);
      const [hit] = caster.intersectObject(mesh, false);
      if (hit) return { id: list[hit.instanceId!].id, far: hit.distance };
      let close: { id: string; far: number } | null = null, near = 1;
      const seen = (x: number, y: number, z: number) => { v.set(x, y, z).project(camera); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * width - px, (0.5 - v.y * 0.5) * height - py] as const; };
      list.forEach(({ id, tall, wide }, i) => {
        const { x, y, z } = feet[i], top = seen(x, y + tall, z), foot = seen(x, y, z), away = camera.position.distanceTo(v.set(x, y + tall / 2, z));
        if (!top || !foot) return;
        const dx = foot[0] - top[0], dy = foot[1] - top[1], t = Math.min(1, Math.max(0, -(top[0] * dx + top[1] * dy) / (dx * dx + dy * dy || 1))), off = Math.hypot(top[0] + dx * t, top[1] + dy * t) / ((wide / 2) * (per / away) + slack);
        if (off < near) { near = off; close = { id, far: away }; }
      });
      return close;
    },
    /** For pictures and tests: how far they have risen, and where each stands. */
    status: () => ({ marked: list[marked]?.id ?? null, risen: far, all: list.map(({ id, tall }, i) => ({ id, tall, ...feet[i] })) }),
    dispose() { mesh.removeFromParent(); shadow.removeFromParent(); mesh.dispose(); shape.dispose(); solid.dispose(); dark.dispose(); words.dispose(); },
  };
}
