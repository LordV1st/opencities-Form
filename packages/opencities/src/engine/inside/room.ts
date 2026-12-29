import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { bitmapOf, handOver } from "../pictures.ts";
import { filmOf } from "./film.ts";

const { clamp, degToRad, radToDeg } = THREE.MathUtils;
/** The lamps with a shadow, and how many pixels their shadows have along one side. */
const SHADOW = { small: 1024, large: 2048 };
/** How far people can look up and down. */
const STEEP = 1.42;
/** Whoever draws slower than this, in milliseconds for each picture, gets fewer pixels, and never fewer than this share of them along each side. */
const SLOW = 26, LEAST = 0.55;

/** What a room gets from the page around it. */
export type Host = { renderer: THREE.WebGLRenderer; /** Whether this is a phone. */ small: boolean; still: boolean; /** Reads a file of the room. Phones ask for the one with `-small` in its name. */ file: (name: string) => Promise<Blob> };
/** Where the eye is and how it looks. Angles are in radians, and `yaw` runs clockwise from north. `wide` and `high` are the least that the lens shows, in degrees, across and along. */
export type Eye = { at: THREE.Vector3; yaw: number; pitch: number; wide: number; high: number };

/**
 * A space of its own that is drawn instead of the city: a shaft, a hall, a church. It has real lamps with shadows, surfaces from scans, and the picture is developed like film.
 * What is in it comes from whoever uses it. This part holds what every room needs: models and scans that load when they are wanted, the eye, the lens, and as many pixels as the device can manage.
 */
export function roomOf({ renderer, small, still, file }: Host) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.04, 160), film = filmOf(renderer, { small, still }), trash = new Set<{ dispose(): void }>();
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), size = new THREE.Vector2(), most = renderer.capabilities.getMaxAnisotropy();
  const eye: Eye = { at: new THREE.Vector3(0, 1.6, 0), yaw: 0, pitch: 0, wide: 70, high: 62 }, goal = { yaw: 0, pitch: 0, zoom: 1 };
  let zoom = 1, sharp = 1, width = 0, height = 0, middle = 0.5, time = 0, gone = false, spent: number[] = [], turned = 0;
  const keep = <T extends { dispose(): void }>(o: T) => { trash.add(o); return o; };
  scene.background = new THREE.Color(0, 0, 0);

  const texturesOf = (m: THREE.MeshStandardMaterial) => [m.map, m.normalMap, m.roughnessMap, m.metalnessMap, m.aoMap, m.emissiveMap].filter((t) => t !== null && t !== undefined);
  /** Gives everything in a group back to the graphics chip, except what the room keeps to the end. */
  const drop = (group: THREE.Object3D) => {
    const free = (o: { dispose(): void }) => { if (!trash.has(o)) o.dispose(); };
    group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      free(o.geometry);
      for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) { if (trash.has(m)) continue; texturesOf(m).forEach(free); m.dispose(); }
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
  };

  /** Turns the eye by hand. */
  const turn = (across: number, along: number) => { goal.yaw += across; goal.pitch = clamp(goal.pitch + along, -STEEP, STEEP); turned = performance.now(); };

  return {
    scene, camera, eye, keep, drop, small, still,
    get gone() { return gone; },
    /** How long it has been since someone looked around by hand, in seconds. */
    get rest() { return (performance.now() - turned) / 1000; },
    /** A picture that repeats. Its first row is at the top, as in the file. */
    async picture(name: string, color: boolean) {
      const t = new THREE.Texture(await bitmapOf(await file(`${name}${small ? "-small" : ""}.webp`)));
      Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(most, small ? 4 : 8), colorSpace: color ? THREE.SRGBColorSpace : THREE.NoColorSpace, flipY: false, needsUpdate: true });
      if (gone) t.dispose(); else handOver(renderer, keep(t));
      return t;
    },
    /** Lets go of a picture that is no longer needed. */
    forget(t: THREE.Texture) { trash.delete(t); t.dispose(); },
    /** A 3D model that casts shadows and takes them. The graphics chip has its pictures before anybody sees it. */
    async model(name: string) {
      const { scene: model } = await gltf.parseAsync(await (await file(`${name}${small ? "-small" : ""}.glb`)).arrayBuffer(), "");
      const pictures = new Set<THREE.Texture>();
      model.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = o.receiveShadow = true; for (const t of texturesOf(o.material)) pictures.add(t); } });
      model.updateMatrixWorld(true);
      if (gone) { drop(model); return model; }
      for (const t of pictures) { t.anisotropy = Math.min(most, small ? 4 : 8); renderer.initTexture(t); }
      // Several of them can share one unpacked file, so it goes only after all of them have it.
      for (const t of pictures) handOver(renderer, t);
      return model;
    },
    /** A lamp that throws shadows, from a spot to another. `wide` is half of its cone, in radians. Its shadows are drawn again only when someone sets `needsUpdate` of its shadow, because that takes as long as a picture. */
    lamp(color: [number, number, number], wide: number, far: number) {
      const l = new THREE.SpotLight(0xffffff, 0, far, wide, 1, 2), side = SHADOW[small ? "small" : "large"];
      l.color.setRGB(...color);
      l.castShadow = true;
      l.shadow.mapSize.set(side, side);
      Object.assign(l.shadow, { bias: -0.0015, normalBias: 0.02, radius: small ? 2 : 3, autoUpdate: false, needsUpdate: true });
      l.shadow.camera.near = 0.25;
      scene.add(l, l.target);
      return keep(l);
    },
    /** Light that comes from everywhere, and that metal mirrors, painted from a small scene. */
    mirror(around: THREE.Scene, much: number) { const maker = new THREE.PMREMGenerator(renderer), made = keep(maker.fromScene(around, 0.03)); scene.environment = made.texture; scene.environmentIntensity = much; maker.dispose(); drop(around); },
    /** Turns the eye with a finger or a mouse, so that what is under it stays there. In pixels of a view this high. */
    drag(across: number, along: number, high: number) { const k = degToRad(camera.fov) / high; turn(-across * k, along * k); },
    turn,
    zoom(by: number) { goal.zoom = clamp(goal.zoom * by, 0.45, 1.35); turned = performance.now(); },
    /** Turns the eye toward a direction, the short way around, with the lens as it was before someone zoomed. Whoever wants less motion looks there at once. */
    look(yaw: number, pitch: number) {
      goal.yaw += Math.atan2(Math.sin(yaw - goal.yaw), Math.cos(yaw - goal.yaw)); goal.pitch = pitch; goal.zoom = 1;
      if (still) { eye.yaw = goal.yaw; eye.pitch = pitch; zoom = 1; }
    },
    /** Keeps the eye on something that moves, and leaves the lens to whoever zooms. */
    follow(yaw: number, pitch: number) { goal.yaw += Math.atan2(Math.sin(yaw - goal.yaw), Math.cos(yaw - goal.yaw)); goal.pitch = clamp(pitch, -STEEP, STEEP); },
    /** Where the middle of the picture is, from 0 at the top to 1 at the bottom, for a page that covers a part of it. */
    place(at: number) { middle = at; },
    /** Moves the eye on. Whoever wants less motion sees each view at once. */
    step(dt: number) {
      time += dt;
      const k = still ? 1 : 1 - Math.exp(-dt * 9);
      eye.yaw += (goal.yaw - eye.yaw) * k; eye.pitch += (goal.pitch - eye.pitch) * k; zoom += (goal.zoom - zoom) * k;
    },
    /** Whether a spot of the view, from -1 to 1 both ways, hits something. */
    hit(x: number, y: number, things: THREE.Object3D[]) { const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x, y), camera); return ray.intersectObjects(things, true)[0]?.object ?? null; },
    /** Puts the camera where the eye is. */
    aim(w: number, h: number) {
      // At least this much both ways, but a high screen doesn't become a fish's eye.
      const aspect = w / h, along = radToDeg(2 * Math.atan(Math.tan(degToRad(eye.wide) / 2) / aspect));
      camera.fov = clamp(Math.max(eye.high, Math.min(along, 88)) * zoom, 10, 96);
      camera.aspect = aspect;
      camera.position.copy(eye.at);
      camera.rotation.set(eye.pitch, -eye.yaw, 0, "YXZ");
      camera.setViewOffset(w, h, 0, h * (0.5 - middle), w, h);
      camera.updateMatrixWorld();
    },
    /** Draws the room. `ms` is how long the last picture took, or 0 for a photo, which gets every pixel. */
    draw(ms: number) {
      if (ms > 1 && ms < 200) spent.push(ms);
      if (spent.length >= 40) { const mean = spent.reduce((a, b) => a + b, 0) / spent.length; spent = []; if (mean > SLOW && sharp > LEAST) { sharp = Math.max(LEAST, sharp * 0.85); width = 0; } }
      renderer.getDrawingBufferSize(size);
      const share = ms ? sharp : 1, w = Math.round(size.x * share), h = Math.round(size.y * share), { shadowMap } = renderer, before = { shadows: shadowMap.enabled, kind: shadowMap.type, clear: renderer.autoClear };
      if (w !== width || h !== height) film.size((width = w), (height = h));
      shadowMap.enabled = true; shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = true;
      try { film.draw(scene, camera, time); } finally { shadowMap.enabled = before.shadows; shadowMap.type = before.kind; renderer.autoClear = before.clear; }
    },
    /** Gives back the memory that only pictures need, while nobody looks. The next one takes it again. */
    sleep() { if (width) film.size(1, 1); width = 0; },
    /** Makes the programs for everything in the room, so the first picture doesn't stall. */
    async ready() { const { shadowMap } = renderer, before = shadowMap.enabled; shadowMap.enabled = true; const made = Promise.all([renderer.compileAsync(scene, camera), film.ready()]).catch(() => {}); shadowMap.enabled = before; await made; },
    dispose() {
      gone = true;
      drop(scene); film.dispose();
      for (const o of trash) o.dispose();
      scene.clear();
    },
  };
}
