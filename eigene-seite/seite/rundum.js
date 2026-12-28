// A 3D model on its own, such as a listed monument, to turn around and look at from all sides. This file and the model load only when someone opens it.
//
// Meanwhile the map rests, so a phone never draws both. When people close it, everything it needed is given back.
import { Box3, CircleGeometry, Color, DirectionalLight, Mesh, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, ShadowMaterial, Sphere, Vector3, WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import models from "oelde:rundum";
import { $ } from "./bau.js";
import { buttons } from "./blatt.js";

const { abs, PI, log, max, min } = Math, STEP = PI / 6, UP = new Vector3(0, 1, 0);
/** One turn takes 24 seconds. */
const TURN = (2 * PI) / 24;

/** Everything on the stage while a monument is shown, or null. */
let shown = null;

/** Fetches a model from rundum/, and what reads such files, which something that is built here doesn't need. */
async function fetched(called) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/libs/meshopt_decoder.module.js")]);
  return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(models[called])).scene;
}

/** Sets a model on the stage and gives back what the buttons do. `look` is how high the most worthwhile part of it is, in meters, and `from` the direction of the first view, as [right, up, toward the viewer]. */
function stage(box, model, calm, look, from = [0.32, 0.1, 1]) {
  // What is seen from above needs room for its corners when it turns.
  const lies = from[1] > 0.5;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true }), scene = new Scene(), camera = new PerspectiveCamera(30, 1), canvas = renderer.domElement;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const room = new RoomEnvironment(), light = new PMREMGenerator(renderer), around = light.fromScene(room, 0.04).texture;
  scene.environment = around;
  scene.environmentIntensity = 0.6;
  room.dispose(); light.dispose();
  // The model stands on z = 0 in Blender, so its ground is at 0 here too, whatever lies below it.
  const size = new Box3().setFromObject(model), { center, radius } = size.getBoundingSphere(new Sphere()), tall = size.max.y - max(0, size.min.y), wide = max(size.max.x - size.min.x, size.max.z - size.min.z), middle = new Vector3(0, size.max.y - tall / 2, 0);
  model.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  // The light stays where the viewer is, as if the model stood on a turntable. So its back isn't dark either.
  const sun = new DirectionalLight(new Color("#fff1e0"), 2.5), sunny = () => sun.position.set(-0.6, 0.85, 1).applyAxisAngle(UP, steer.getAzimuthalAngle()).multiplyScalar(radius * 2).add(center);
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: radius * 0.1, far: radius * 4 });
  sun.shadow.radius = 3;
  sun.shadow.normalBias = radius * 0.004;
  const base = radius * (lies ? 1.15 : 0.62), floor = new Mesh(new CircleGeometry(base, 72).rotateX(-PI / 2), new ShadowMaterial({ opacity: 0.28 })), disc = new Mesh(new CircleGeometry(base, 72).rotateX(-PI / 2), new MeshStandardMaterial({ color: "#a8946c", roughness: 1 }));
  floor.position.y = radius * 0.001; disc.position.y = radius * 0.0005;
  floor.receiveShadow = disc.receiveShadow = true;
  scene.add(model, sun, sun.target, disc, floor);

  const steer = new OrbitControls(camera, canvas), half = Math.tan((camera.fov * PI) / 360);
  steer.target.copy(middle);
  steer.zoomToCursor = true;
  steer.enableDamping = !calm;
  steer.maxPolarAngle = PI * 0.53;
  steer.minPolarAngle = PI * 0.12;
  let whole = 1, frame = 0, turning = false, last = 0, /** What a button still has to turn, and how much closer it still has to come. */ left = 0, nearer = 1, fresh = true;
  const wake = () => { frame ||= requestAnimationFrame(draw); };
  const spin = (angle) => { camera.position.sub(steer.target).applyAxisAngle(UP, angle).add(steer.target); };
  const zoom = (by) => {
    const way = camera.position.clone().sub(steer.target);
    if (by < 1) steer.target.y += (look - steer.target.y) * (1 - by);
    camera.position.copy(steer.target).add(way.setLength(min(steer.maxDistance, max(steer.minDistance, way.length() * by))));
  };
  /** The closer people are, the farther from its middle they can look, so that the model never gets lost. */
  const keep = () => {
    const free = max(0, 1 - steer.getDistance() / whole), within = (v, most) => min(most, max(-most, v)), { x, y, z } = steer.target;
    steer.target.set(within(x, (wide / 2) * free), middle.y + within(y - middle.y, (tall / 2) * free), within(z, (wide / 2) * free));
    camera.position.x += steer.target.x - x; camera.position.y += steer.target.y - y; camera.position.z += steer.target.z - z;
  };
  function draw(now) {
    frame = 0;
    const dt = min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (turning) spin(TURN * dt);
    if (left) { const part = calm || abs(left) < 0.004 ? left : left * min(1, dt * 7); spin(part); left -= part; }
    if (nearer !== 1) { const part = calm || abs(log(nearer)) < 0.004 ? nearer : nearer ** min(1, dt * 7); zoom(part); nearer /= part; }
    const moved = steer.update();
    keep(); sunny();
    renderer.render(scene, camera);
    if (turning || left || nearer !== 1 || moved) wake();
  }
  // Nobody should have to follow a model that turns under their finger.
  steer.addEventListener("start", () => turn(false));
  steer.addEventListener("change", wake);
  const said = [], turn = (on) => { if (turning === on) return; turning = on; last = performance.now(); for (const tell of said) tell(on); wake(); };
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = box;
    if (!w || !h) return;
    renderer.setPixelRatio(min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    whole = ((lies ? radius / min(1, camera.aspect) : max(tall / 2, wide / 2 / camera.aspect)) / half) * 1.18;
    steer.minDistance = whole * 0.12; steer.maxDistance = whole * 1.5;
    camera.near = whole * 0.02; camera.far = whole * 4;
    camera.updateProjectionMatrix();
    if (fresh) { camera.position.set(...from).setLength(whole).add(middle); fresh = false; }
    draw(performance.now());
  };
  const watch = new ResizeObserver(fit);
  box.append(canvas);
  watch.observe(box);
  return {
    canvas, turn, get turning() { return turning; }, hear: (tell) => said.push(tell),
    step(angle) { turn(false); left += angle; last = performance.now(); wake(); },
    zoom(by) { nearer *= by; last = performance.now(); wake(); },
    /** Looks at another height, for whoever came close with the keyboard. */
    lift(by) { const up = by * steer.getDistance(); steer.target.y += up; camera.position.y += up; wake(); },
    end() {
      cancelAnimationFrame(frame); watch.disconnect(); steer.dispose(); around.dispose(); sun.shadow.dispose();
      scene.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const part of [...Object.values(o.material).filter((v) => v?.isTexture), o.material]) part.dispose(); });
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    },
  };
}

/** Opens the window with a 3D model. `name` stands above it, `model` is its name in rundum/, or `make` builds it, `from` is the direction of the first view, `turns` is false for something that has to be read and shouldn't turn by itself, `note` says what is estimated, `look` is how high its most worthwhile part is, in meters, `city` is the map behind it, and `calm` is true for people who want nothing to move by itself. */
export async function lookAround({ name, model: called, make = () => fetched(called), from, turns = true, note, look, city, calm = false }) {
  if (shown) return;
  const mine = shown = { play: null }, box = $("round-stage"), dialog = $("round");
  $("round-h").textContent = name;
  $("round-note").textContent = note;
  $("round-told").textContent = "Das Modell wird geladen …";
  $("round-does").replaceChildren();
  city.rest(true);
  dialog.addEventListener("close", () => { mine.play?.end(); shown = null; city.rest(false); $("round-does").replaceChildren(); }, { once: true });
  dialog.showModal();
  let model;
  try { model = await make(); } catch (error) {
    console.error(error);
    if (shown === mine) $("round-told").textContent = "Das Modell konnte nicht geladen werden. Bitte das Fenster schließen und noch einmal öffnen.";
    return;
  }
  // Someone may have closed the window meanwhile.
  if (shown !== mine) return;
  $("round-told").textContent = "Ziehen dreht das Modell. Zwei Finger oder das Mausrad holen es näher heran.";
  const play = mine.play = stage(box, model, calm, look, from), { canvas } = play;
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", `${name} als 3D-Modell. Die Pfeiltasten links und rechts drehen es, hoch und runter wandert der Blick, Plus und Minus gehen näher heran und weiter weg.`);
  canvas.onkeydown = (e) => { const does = { ArrowLeft: () => play.step(-STEP / 2), ArrowRight: () => play.step(STEP / 2), ArrowUp: () => play.lift(0.04), ArrowDown: () => play.lift(-0.04), "+": () => play.zoom(0.8), "-": () => play.zoom(1.25) }[e.key]; if (does) { e.preventDefault(); does(); } };
  const row = buttons([
    { label: "Nach links drehen", icon: "i-back", press: () => play.step(-STEP) },
    { name: "Drehen", press: () => play.turn(!play.turning), pressed: false },
    { label: "Nach rechts drehen", icon: "i-next", press: () => play.step(STEP) },
    { label: "Weiter weg", icon: "i-minus", press: () => play.zoom(1.35) },
    { label: "Näher heran", icon: "i-plus", press: () => play.zoom(0.74) },
  ]), spins = row.children[1];
  play.hear((on) => spins.setAttribute("aria-pressed", on));
  $("round-does").replaceChildren(...row.children);
  play.turn(turns && !calm);
}
$("round-shut").onclick = () => $("round").close();
$("round").onclick = (e) => { if (e.target === $("round")) $("round").close(); };
