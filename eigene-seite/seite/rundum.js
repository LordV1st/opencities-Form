// A listed monument on its own, to turn around and look at from all sides. This file and the model load only when someone opens it.
//
// Meanwhile the map rests, so a phone never draws both. When people close it, everything it needed is given back.
import { ACESFilmicToneMapping, CircleGeometry, Color, DirectionalLight, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, ShadowMaterial, Sphere, Box3, Vector3, WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { $ } from "./bau.js";
import { buttons } from "./blatt.js";

const { PI, max, min } = Math, STEP = PI / 6;
/** One turn takes 24 seconds. */
const TURN = (2 * PI) / 24;

/** Everything on the stage while a monument is shown, or null. */
let shown = null;

/** Sets a model on the stage and gives back what the buttons do. */
function stage(box, model, calm) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true }), scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.05, 100), canvas = renderer.domElement;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const room = new RoomEnvironment(), light = new PMREMGenerator(renderer), around = light.fromScene(room, 0.04).texture;
  scene.environment = around;
  scene.environmentIntensity = 0.55;
  room.dispose(); light.dispose();
  // The model stands on z = 0 in Blender, so its ground is at 0 here too, whatever lies below it.
  const size = new Box3().setFromObject(model), { center, radius } = size.getBoundingSphere(new Sphere()), middle = new Vector3(0, (max(0, size.min.y) + size.max.y) / 2, 0);
  model.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const sun = new DirectionalLight(new Color("#fff0dc"), 3.2);
  sun.position.set(-0.62, 0.85, 1).multiplyScalar(radius * 2).add(center);
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: 0.1, far: radius * 4 });
  sun.shadow.radius = 3;
  sun.shadow.normalBias = radius * 0.004;
  const floor = new Mesh(new CircleGeometry(radius * 1.5, 64).rotateX(-PI / 2), new ShadowMaterial({ opacity: 0.28 })), disc = new Mesh(new CircleGeometry(max(0.55, max(size.max.x, size.max.z) * 0.95), 72).rotateX(-PI / 2), new MeshStandardMaterial({ color: "#cdbf9f", roughness: 1 }));
  floor.position.y = 0.002; disc.position.y = 0.001;
  floor.receiveShadow = disc.receiveShadow = true;
  scene.add(model, sun, sun.target, disc, floor);

  const steer = new OrbitControls(camera, canvas), far = () => { const tall = size.max.y - max(0, size.min.y), wide = max(size.max.x - size.min.x, size.max.z - size.min.z), half = Math.tan((camera.fov * PI) / 360); return max(tall / 2 / half, wide / 2 / half / camera.aspect) * 1.18; };
  steer.target.copy(middle);
  steer.enablePan = false;
  steer.enableDamping = !calm;
  steer.maxPolarAngle = PI * 0.53;
  steer.minPolarAngle = PI * 0.12;
  let frame = 0, turning = false, last = 0, /** What a button still has to turn, and how much closer it still has to come. */ left = 0, nearer = 1, fresh = true;
  const wake = () => { frame ||= requestAnimationFrame(draw); };
  const spin = (angle) => { camera.position.sub(steer.target).applyAxisAngle(new Vector3(0, 1, 0), angle).add(steer.target); };
  const zoom = (by) => { const way = camera.position.clone().sub(steer.target); camera.position.copy(steer.target).add(way.setLength(min(steer.maxDistance, max(steer.minDistance, way.length() * by)))); };
  function draw(now) {
    frame = 0;
    const dt = min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (turning) spin(TURN * dt);
    if (left) { const part = calm || Math.abs(left) < 0.004 ? left : left * min(1, dt * 7); spin(part); left -= part; }
    if (nearer !== 1) { const part = calm || Math.abs(Math.log(nearer)) < 0.004 ? nearer : nearer ** min(1, dt * 7); zoom(part); nearer /= part; }
    const moved = steer.update();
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
    camera.updateProjectionMatrix();
    const d = far();
    steer.minDistance = max(0.35, d * 0.12); steer.maxDistance = d * 1.5;
    if (fresh) { camera.position.set(0.32, 0.10, 1).setLength(d).add(middle); fresh = false; }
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
    lift(by) { const y = min(size.max.y, max(0, steer.target.y + by * camera.position.distanceTo(steer.target))) - steer.target.y; steer.target.y += y; camera.position.y += y; wake(); },
    end() {
      cancelAnimationFrame(frame); watch.disconnect(); steer.dispose(); around.dispose(); sun.shadow.dispose();
      scene.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const part of [o.material.map, o.material.normalMap, o.material]) part?.dispose(); });
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    },
  };
}

/** Opens the window with a monument. `file` is its model, `note` says what is estimated, `city` is the map behind it, and `calm` is true for people who want nothing to move by itself. */
export async function lookAround({ name, file, note, city, calm = false }) {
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
  try { ({ scene: model } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(file)); } catch (error) {
    console.error(error);
    if (shown === mine) $("round-told").textContent = "Das Modell konnte nicht geladen werden. Bitte das Fenster schließen und noch einmal öffnen.";
    return;
  }
  // Someone may have closed the window meanwhile.
  if (shown !== mine) return;
  $("round-told").textContent = "Ziehen dreht das Modell. Zwei Finger oder das Mausrad holen es näher heran.";
  const play = mine.play = stage(box, model, calm), { canvas } = play;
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
  ]), turns = row.children[1];
  play.hear((on) => turns.setAttribute("aria-pressed", on));
  $("round-does").replaceChildren(...row.children);
  play.turn(!calm);
}
$("round-shut").onclick = () => $("round").close();
$("round").onclick = (e) => { if (e.target === $("round")) $("round").close(); };
