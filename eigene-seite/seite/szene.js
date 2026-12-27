// One place up close: a capture made of soft points (Gaussian splats), with ordinary 3D models for what people can move.
// It has its own canvas over the map, and gives all of its memory back when people leave. Loaded only for that.
import * as THREE from "three";
import { SparkRenderer, SplatFileType, SplatMesh } from "@sparkjsdev/spark";
import { swing } from "./schaukel.js";

const EYE = 1.6, HIGH = 21, STEEP = 1.08, NEAR = 0.35, PAGE = 65536, HAZE = "#c3d6e8", ENOUGH = 200_000;
const ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Opens a scene inside `box`. It resolves as soon as its first rough points are there, and the finer ones follow.
 * Spots are [x, z] in meters around the middle of the scene, and `folder` holds its files.
 */
export async function open(box, scene, { folder, onLost, onTempo } = {}) {
  const canvas = document.createElement("canvas");
  box.replaceChildren(canvas);
  // The map paints colors as they are, for every scene of this page, so this one does too.
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true;
  const world = Object.assign(new THREE.Scene(), { background: new THREE.Color(HAZE), fog: new THREE.Fog(HAZE, 22, 95) }), camera = new THREE.PerspectiveCamera(60, 1, 0.08, 400), rest = [];
  let gone = false, frame = 0;
  const close = () => {
    if (gone) return;
    gone = true;
    cancelAnimationFrame(frame);
    sizes.disconnect();
    canvas.removeEventListener("webglcontextlost", lost);
    world.remove(splats, spark);
    splats.dispose();
    spark.dispose();
    world.traverse((o) => { if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose?.(); } });
    for (const thing of rest) thing.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
  const lost = (e) => { e.preventDefault(); if (!gone) onLost?.(); };
  canvas.addEventListener("webglcontextlost", lost);

  // The capture. Its files stay small enough for a phone, and only the ones that are needed load.
  const spark = new SparkRenderer({ renderer, maxPagedSplats: 40 * PAGE, lodRaycast: 0, onDirty: () => { fresh = true; } });
  const splats = new SplatMesh({ url: `${folder}/szene-lod.bin`, fileType: SplatFileType.RAD, paged: true });
  world.add(spark, splats);
  // Its colors are ready for the screen, like the map's. Spark would convert them once more for this kind of picture.
  const prepare = spark.onBeforeRender.bind(spark);
  spark.onBeforeRender = (...all) => { prepare(...all); spark.uniforms.encodeLinear.value = false; };

  // What a capture never holds: the sky, and the ground where nobody took pictures.
  const picture = (name) => new Promise((ready, failed) => new THREE.TextureLoader().load(`${folder}/${name}`, ready, undefined, () => failed(new Error(`${name} did not load.`))));
  const sun = new THREE.DirectionalLight("#fff3dd", 2.1);
  const [middleX, middleZ] = scene.middle;

  const size = { w: 1, h: 1 };
  let ratio = Math.min(devicePixelRatio, 1.5), fresh = true;
  const resize = () => {
    size.w = Math.max(1, box.clientWidth);
    size.h = Math.max(1, box.clientHeight);
    renderer.setPixelRatio(ratio);
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h;
    camera.fov = camera.aspect < 0.8 ? 66 : camera.aspect < 1.3 ? 58 : 50;
    camera.updateProjectionMatrix();
    fresh = true;
  };
  const sizes = new ResizeObserver(resize);

  // Where people stand, and where they look.
  const [sx, sz] = scene.start.at, me = { x: sx, z: sz, yaw: Math.atan2(scene.start.toward[0] - sx, scene.start.toward[1] - sz), pitch: -0.04, speed: [0, 0] };
  const home = me.yaw, held = new Set(), [x0, x1, z0, z1] = scene.room;
  let stick = [0, 0], high = 1, step = 0, bob = 0;
  const free = (x, z) => !scene.blocks.some(([a, b, c, d]) => x > a - NEAR && x < b + NEAR && z > c - NEAR && z < d + NEAR);
  const walk = (dt) => {
    const across = Math.max(-1, Math.min(1, stick[0] + held.has("right") - held.has("left"))), on = Math.max(-1, Math.min(1, stick[1] + held.has("up") - held.has("down")));
    const fast = held.has("fast") ? 3.4 : 1.9, k = 1 - Math.exp(-dt * 9), sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), long = Math.max(1, Math.hypot(across, on));
    me.speed[0] += (((sin * on - cos * across) / long) * fast - me.speed[0]) * k;
    me.speed[1] += (((cos * on + sin * across) / long) * fast - me.speed[1]) * k;
    const pace = Math.hypot(...me.speed);
    if (pace < 0.01) return (me.speed = [0, 0]), false;
    // Along a wall people slide on instead of getting stuck.
    const x = Math.max(x0, Math.min(x1, me.x + me.speed[0] * dt)), z = Math.max(z0, Math.min(z1, me.z + me.speed[1] * dt));
    if (free(x, me.z)) me.x = x;
    if (free(me.x, z)) me.z = z;
    step += pace * dt * 4.6;
    bob = calm ? 0 : Math.sin(step) * 0.018 * Math.min(1, pace);
    return true;
  };
  /** Between high above the scene, looking down the way the map did, and the first step in it. */
  const place = () => {
    const t = ease(high), yaw = mix(me.yaw, home, t), back = HIGH / Math.tan(STEEP), pitch = mix(me.pitch, -STEEP, Math.min(1, t * 1.25));
    camera.position.set(mix(me.x, middleX - Math.sin(home) * back, t), mix(EYE + bob, HIGH, t), mix(me.z, middleZ - Math.cos(home) * back, t));
    camera.lookAt(camera.position.x + Math.sin(yaw) * Math.cos(pitch), camera.position.y + Math.sin(pitch), camera.position.z + Math.cos(yaw) * Math.cos(pitch));
    camera.updateMatrixWorld();
  };

  // Phones differ a lot. Whoever is too slow gets fewer pixels and fewer points, until it runs smoothly.
  let before = 0, until = 0, spent = [], calmed = 0, toys = [];
  const measure = (ms, now) => {
    if (ms < 250) spent.push(ms);
    if (spent.length < 50) return;
    const mean = spent.reduce((a, b) => a + b, 0) / spent.length;
    spent = [];
    onTempo?.({ frames: Math.round(1000 / mean), points: spark.activeSplats, ratio });
    if (mean < 30 || now < calmed) return;
    calmed = now + 1500;
    if (ratio > 0.8) { ratio = Math.max(0.75, ratio * 0.82); resize(); }
    if (spark.lodSplatScale > 0.35) spark.lodSplatScale *= 0.8;
  };
  const draw = (now) => {
    if (gone) return;
    frame = requestAnimationFrame(draw);
    // While it waits under the map, now and then is enough to load, and the flight there stays smooth.
    if (high === 1 && now - before < 150) return;
    const ms = now - before, dt = Math.min(0.05, ms / 1000);
    before = now;
    const moved = walk(dt), swung = toys.map((toy) => toy.step(dt)).some(Boolean), pager = spark.pager;
    if (moved || swung || fresh || pager?.isPending()) until = now + 600;
    fresh = false;
    // Nothing moves and everything has loaded: the picture stays, and the battery too.
    if (now > until) { spent = []; return; }
    place();
    renderer.render(world, camera);
    if (!high) measure(ms, now);
  };

  try {
    const [grass, sky] = await Promise.all([picture("rasen.jpg"), picture("himmel.jpg"), splats.initialized]);
    if (gone) throw new Error("Closed.");
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
    grass.repeat.set(50, 50);
    grass.anisotropy = 8;
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(100, 48), new THREE.MeshBasicMaterial({ map: grass }));
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(middleX, -0.05, middleZ);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, depthWrite: false, fog: false }));
    dome.renderOrder = -2;
      dome.rotation.y = scene.sky ?? 0;
    world.add(dome, lawn, new THREE.HemisphereLight("#dcecff", "#6f7d45", 1.7));
    if (scene.swing) {
      const toy = swing(), [x, z] = scene.swing.at;
      toy.group.position.set(x, 0, z);
      toy.group.rotation.y = (scene.swing.turn * Math.PI) / 180;
      sun.position.set(x - 4, 9, z - 4.5);
      sun.target.position.set(x, 0, z);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 2, far: 18 });
      sun.shadow.radius = 4;
      const shade = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShadowMaterial({ opacity: 0.38 }));
      shade.rotation.x = -Math.PI / 2;
      shade.position.set(x, -0.04, z);
      shade.receiveShadow = true;
      world.add(toy.group, shade);
      rest.push(sun.shadow);
      toys = [toy];
    }
    world.add(sun, sun.target);
    resize();
    sizes.observe(box);
    place();
    renderer.render(world, camera);
    frame = requestAnimationFrame((now) => { before = now; frame = requestAnimationFrame(draw); });
  } catch (error) { close(); throw error; }

  const ray = new THREE.Raycaster();
  const under = (x, y) => { ray.setFromCamera(new THREE.Vector2(x, y), camera); return toys.map((toy) => toy.under(ray)).find(Boolean); };
  return {
    held,
    /** The stick: to the right and forward, each from -1 to 1. */
    push: (x, y) => { stick = [x, y]; },
    look(dx, dy) { me.yaw -= dx * 0.0052; me.pitch = Math.max(-1.1, Math.min(0.9, me.pitch - dy * 0.0042)); fresh = true; },
    /** Pushes what is at a spot on the screen, from -1 to 1 each way. */
    tap(x, y) { const hit = under(x, y); hit?.push(camera.position); return Boolean(hit); },
    has: (x, y) => Boolean(under(x, y)),
    /** Pushes the nearest swing, for whoever uses keys or a button. */
    jump() { toys[0]?.seats.find((seat) => seat.still())?.push(camera.position) ?? toys[0]?.seats[0].push(camera.position); },
    hover() {}, dive() {},
    /** 1 is high above the scene, and 0 on the ground. */
    fall(to) { if (!high) me.yaw = home + Math.atan2(Math.sin(me.yaw - home), Math.cos(me.yaw - home)); high = to; fresh = true; },
    /** Whether this view has enough points to be shown. The rest may still come in. */
    ready: (waited) => spark.activeSplats > (waited > 8000 ? ENOUGH / 10 : ENOUGH) || (spark.activeSplats > 0 && spark.pager !== undefined && !spark.pager.isPending()) || waited > 40_000,
    where: () => ({ x: me.x, z: me.z, yaw: me.yaw, swings: toys.flatMap((toy) => toy.seats.map((seat) => seat.angle())), points: spark.activeSplats }),
    /** Where a seat is on the screen, from -1 to 1 each way. */
    seat(i) { const v = toys[0].seats[i].at().project(camera); return [v.x, v.y]; },
    close,
  };
}
