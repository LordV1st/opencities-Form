// A 3D model on its own, such as a listed monument or a fossil, to turn around and look at from all sides. This file and the model load only when
// someone opens it. When people close it, everything it needed is given back.
import { Box3, CircleGeometry, Color, DirectionalLight, Group, Matrix4, Mesh, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, ShadowMaterial, Sphere, Spherical, Vector3 } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import models from "oelde:rundum";
import { buttons } from "./blatt.js";
import { stageIn } from "./buehne.js";
import { grow } from "./fell.js";
import { openWindow } from "./fenster.js";
import { explain } from "./punkte.js";
import { stir } from "./regung.js";

const { abs, atan2, cos, PI, log, max, min, round, sin } = Math, STEP = PI / 6, UP = new Vector3(0, 1, 0);
/** One turn takes 24 seconds. */
const TURN = (2 * PI) / 24;
/** How many seconds the way to another spot takes. */
const FLIGHT = 1.4;

/** How many layers of hair an animal gets, and the fewest that still look like a coat. Phones start with fewer. Whoever still draws too slowly gets fewer again, and so does the next animal. */
let layers = matchMedia("(pointer: coarse)").matches ? 12 : 22;
const FEWEST = 6;

/** Turns a model and sets it on the ground, in the middle. */
const standing = (model, turn) => {
  model.rotation.set(...turn.map((a) => (a * PI) / 180));
  const box = new Box3().setFromObject(model), middle = box.getCenter(new Vector3());
  model.position.sub(new Vector3(middle.x, box.min.y, middle.z));
  return new Group().add(model);
};

/** Sets a model on the stage and gives back what the buttons do. `name` is what it shows, and `look` the most worthwhile part of it: how high it is, in meters, or its spot as [east, up, south]. `stirs` are the movements that regung.js gives it. `seen` hears about the camera before each picture, and where a spot of the model is by then. */
function turntable(box, model, name, calm, look, stirs, seen) {
  const scene = new Scene(), camera = new PerspectiveCamera(30, 1), { renderer, steer, wake, end } = stageIn(box, {
    scene, camera, calm, fit, draw, lighter, says: `${name} als 3D-Modell. Die Pfeiltasten links und rechts drehen es, hoch und runter wandert der Blick, Plus und Minus gehen näher heran und weiter weg.`,
    keys: { ArrowLeft: () => step(-STEP / 2), ArrowRight: () => step(STEP / 2), ArrowUp: () => lift(0.04), ArrowDown: () => lift(-0.04), "+": () => closer(0.8), "-": () => closer(1.25) },
  });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const room = new RoomEnvironment(), light = new PMREMGenerator(renderer), around = light.fromScene(room, 0.04).texture;
  scene.environment = around;
  scene.environmentIntensity = 0.6;
  room.dispose(); light.dispose();
  // The model stands on z = 0 in Blender, so its ground is at 0 here too, whatever lies below it.
  const size = new Box3().setFromObject(model), { center, radius } = size.getBoundingSphere(new Sphere()), tall = size.max.y - max(0, size.min.y), middle = new Vector3(center.x, size.max.y - tall / 2, center.z);
  /** How far the model reaches from its middle to any side, so that no corner turns out of the picture. */
  let reach = 0;
  const corner = new Vector3(), place = new Matrix4(), far = (o) => { const { x, z } = corner.applyMatrix4(o.matrixWorld); reach = max(reach, Math.hypot(x - middle.x, z - middle.z)); };
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    // Of a part that stands there again and again, such as a spine, only the places count.
    if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, place); corner.setFromMatrixPosition(place); far(o); }
    else for (let i = 0, all = o.geometry.attributes.position; i < all.count; i++) { corner.fromBufferAttribute(all, i); far(o); }
  });
  const hair = grow(model, layers);
  /** Takes away layers of hair until only this share of the work is left, and gives back what the picture still has to save. */
  function lighter(share) {
    if (!hair) return share;
    const before = layers;
    hair.cut(layers = max(FEWEST, round(layers * share)));
    return min(1, (share * before) / layers);
  }
  // Only after the hair, which moves along.
  const life = stirs && !calm ? stir(model, stirs) : null;
  // The light stays where the viewer is, as if the model stood on a turntable. So its back isn't dark either.
  const sun = new DirectionalLight(new Color("#fff1e0"), 2.5), sunny = () => sun.position.set(-0.6, 0.85, 1).applyAxisAngle(UP, steer.getAzimuthalAngle()).multiplyScalar(radius * 2).add(center);
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: radius * 0.1, far: radius * 4 });
  sun.shadow.radius = 3;
  sun.shadow.normalBias = radius * 0.004;
  const plate = new CircleGeometry(max(radius * 0.62, reach * 1.2), 72).rotateX(-PI / 2), floor = new Mesh(plate, new ShadowMaterial({ opacity: 0.28 })), disc = new Mesh(plate, new MeshStandardMaterial({ color: "#a8946c", roughness: 1 }));
  floor.position.set(middle.x, radius * 0.001, middle.z); disc.position.set(middle.x, radius * 0.0005, middle.z);
  floor.receiveShadow = disc.receiveShadow = true;
  scene.add(model, sun, sun.target, disc, floor);

  const half = Math.tan((camera.fov * PI) / 360);
  steer.target.copy(middle);
  steer.zoomToCursor = true;
  steer.maxPolarAngle = PI * 0.53;
  steer.minPolarAngle = PI * 0.12;
  // A height alone lies over the middle.
  const best = Array.isArray(look) ? look : [middle.x, look ?? middle.y, middle.z], worth = new Vector3(...best);
  let whole = 1, turning = false, /** What a button still has to turn, and how much closer it still has to come. */ left = 0, nearer = 1, /** The way to another spot, while it lasts. */ flight = null, /** Whether it looks at one part, which holds still then. */ near = false;
  const spin = (angle) => { camera.position.sub(steer.target).applyAxisAngle(UP, angle).add(steer.target); };
  const zoom = (by) => {
    const way = camera.position.clone().sub(steer.target);
    if (by < 1) steer.target.lerp(worth, 1 - by);
    camera.position.copy(steer.target).add(way.setLength(min(steer.maxDistance, max(steer.minDistance, way.length() * by))));
  };
  /** The closer people are, the farther from its middle they can look, so that the model never gets lost. */
  const keep = () => {
    const free = min(1, max(0, 2 - (2 * steer.getDistance()) / whole)), within = (v, most) => min(most, max(-most, v)), { x, y, z } = steer.target;
    steer.target.set(middle.x + within(x - middle.x, reach * free), middle.y + within(y - middle.y, (tall / 2) * free), middle.z + within(z - middle.z, reach * free));
    camera.position.x += steer.target.x - x; camera.position.y += steer.target.y - y; camera.position.z += steer.target.z - z;
  };
  /** Goes on along the way to another spot. Between two spots it swings out, so that nobody ends up inside the model. */
  const fly = (dt) => {
    const { from, start, around, up, far, at } = flight, t = flight.t = calm ? 1 : min(1, flight.t + dt / FLIGHT), part = t * t * (3 - 2 * t), way = new Spherical();
    way.set(from.radius * (far / from.radius) ** part + start.distanceTo(at) * sin(PI * part), from.phi + (up - from.phi) * part, from.theta + around * part);
    // While it turns by itself, it goes on turning.
    if (turning) way.theta = steer.getAzimuthalAngle();
    steer.target.lerpVectors(start, at, part);
    camera.position.setFromSpherical(way).add(steer.target);
    if (t === 1) flight = null;
  };
  function draw(dt) {
    if (flight) fly(dt);
    if (turning) spin(TURN * dt);
    if (left) { const part = calm || abs(left) < 0.004 ? left : left * min(1, dt * 7); spin(part); left -= part; }
    if (nearer !== 1) { const part = calm || abs(log(nearer)) < 0.004 ? nearer : nearer ** min(1, dt * 7); zoom(part); nearer /= part; }
    const moved = steer.update();
    keep(); sunny();
    const alive = life?.on(dt, near);
    seen?.(camera, life?.move);
    return alive || turning || left || nearer !== 1 || moved || Boolean(flight);
  }
  // Nobody should have to follow a model that turns under their finger.
  steer.addEventListener("start", () => { turn(false); flight = null; });
  const said = [], turn = (on) => { if (turning === on) return; turning = on; for (const tell of said) tell(on); wake(); };
  function fit(shape, first) {
    whole = max(tall / 2 / half, reach / half / shape) * 1.18;
    steer.minDistance = whole * 0.12; steer.maxDistance = whole * 1.5;
    camera.near = whole * 0.02; camera.far = whole * 4;
    if (first) camera.position.set(0.32, 0.1, 1).setLength(whole).add(middle);
  }
  const step = (angle) => { turn(false); flight = null; left += angle; wake(); }, closer = (by) => { flight = null; nearer *= by; wake(); };
  /** Goes to a spot of punkte.js, so that `wide` meters around it fill the picture, or back to the whole model. */
  const aim = ({ at, from: [side, up], wide: across } = { from: [0, 6] }) => {
    const from = new Spherical().setFromVector3(camera.position.clone().sub(steer.target)), turned = (side * PI) / 180 - from.theta;
    if (near = Boolean(at)) turn(false);
    worth.set(...(at ?? best));
    left = 0; nearer = 1;
    flight = { t: 0, from, start: steer.target.clone(), at: at ? worth.clone() : middle, around: at ? atan2(sin(turned), cos(turned)) : 0, up: PI / 2 - (up * PI) / 180, far: at ? max(steer.minDistance, across / 2 / half / min(1, camera.aspect)) : whole };
    wake();
  };
  /** Looks at another height, for whoever came close with the keyboard. */
  const lift = (by) => { flight = null; const up = by * steer.getDistance(); steer.target.y += up; camera.position.y += up; wake(); };
  return { turn, step, closer, aim, get turning() { return turning; }, hear: (tell) => said.push(tell), end: () => end(around, sun.shadow, ...(hair ? [hair.picture] : [])) };
}

/** Opens the window with a 3D model. `model` is its name in rundum/, or `file` the address of any .glb, which `turn` sets upright, in degrees around x, y and z. `look` is how high its most worthwhile part is, in meters, or its spot as [east, up, south], `calm` is true for people who want nothing to move by itself, `spots` are what punkte.js explains on the model, and `stirs` how regung.js lets it move. fenster.js says what the rest is. */
export async function lookAround({ model: called, file, turn, look, spots, stirs, calm = false, ...said }) {
  const { name } = said, frame = openWindow({ ...said, told: "Das Modell wird geladen …" });
  if (!frame) return;
  const made = await frame.load("Das Modell", new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(file ?? models[called]));
  if (!made) return;
  frame.tell(spots ? "" : "Ziehen dreht das Modell. Zwei Finger oder das Mausrad holen es näher heran.");
  // Whoever reads about one part has only that before them. The facts about the whole come back with the whole.
  const told = spots && explain(frame, spots, (spot) => { frame.facts(spot ? [] : said.facts ?? []); play.aim(spot); }), play = turntable(frame.box, turn ? standing(made.scene, turn) : made.scene, name, calm, look, stirs, told?.place);
  frame.shut = play.end;
  const row = buttons([
    { label: "Nach links drehen", icon: "i-turn", press: () => play.step(-STEP) },
    { name: "Drehen", press: () => play.turn(!play.turning), pressed: false },
    { label: "Nach rechts drehen", icon: "i-turn", press: () => play.step(STEP) },
    { label: "Weiter weg", icon: "i-minus", press: () => play.closer(1.35) },
    { label: "Näher heran", icon: "i-plus", press: () => play.closer(0.74) },
  ]), turns = row.children[1];
  play.hear((on) => { turns.setAttribute("aria-pressed", on); if (on) told?.rest(); });
  // The sign for turning to the right, the other way round.
  row.firstChild.classList.add("flip");
  // Below a model with numbers, the words about them change their length. So the buttons stand above them and stay in their place.
  if (told) frame.more.prepend(row); else frame.does.replaceChildren(...row.children);
  play.turn(!calm);
}
