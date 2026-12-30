import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { LEAP } from "../people-pose.ts";
import { avatarVertex, personFragment } from "../people-shaders.ts";
import { gearOf } from "./gear/index.ts";
import { GROUND, hurryOf, stridesOf } from "./gait.ts";
import type { Worn } from "./kit.ts";
import { poseOf } from "./gear/pose.ts";
import { jetsOf } from "./jets.ts";
import { type Floor, shadeOf } from "./shade.ts";
import type { Skin } from "./streets.ts";

/** What someone does. "steps" is standing, walking and running at the speed of people, on pages that let them. */
type Doing = "idle" | "run" | "jump" | "steps";
/** The clips that every avatar has, and those that "steps" needs too. */
const CLIPS = ["idle", "run", "jump"] as const, STEPS = ["walk", "sprint", "dash"] as const;
type Clip = (typeof CLIPS | typeof STEPS)[number];
/** What turns toward where someone is heading before the rest of the body does, and how much of the way. */
const LOOKS: [bone: string, share: number][] = [["Spine", 0.2], ["neck", 0.35], ["Head", 0.45]];
/** How high the hips are, in meters. */
const HIPS = 0.9, UP = new THREE.Vector3(0, 1, 0), STILL = { speed: 0, asks: 0, spin: 0 }, { clamp } = THREE.MathUtils;
/** How many meters away others see its shadow as it is, and not only as a spot. */
const SHAPED = 70;

/** Puts a person's head on the skeleton of an outfit, so both move as one. */
function wear(outfit: THREE.Object3D, head: THREE.Object3D) {
  const skin = (o: THREE.Object3D) => { let found: THREE.SkinnedMesh | null = null; o.traverse((x) => { if (x instanceof THREE.SkinnedMesh) found = x; }); return found as THREE.SkinnedMesh | null; };
  const clothes = skin(outfit), face = skin(head);
  if (!clothes || !face) throw new Error("This avatar has no skeleton.");
  const bones = new Map(clothes.skeleton.bones.map((b) => [b.name, b]));
  clothes.parent!.add(face);
  face.bind(new THREE.Skeleton(face.skeleton.bones.map((b) => bones.get(b.name)!), face.skeleton.boneInverses), face.bindMatrix);
}

/** A person, about 1.7 meters tall. Every avatar has the same skeleton, so one set of movements fits all of them. A name such as "a+astronaut" puts person "a" in another outfit. They get the same light as the other people on the map, from `skin`, and what they ride or wear gets it from `lampOf`. `shelf` holds files that several people share. With `walks`, they also have clips for walking and for running fast, and `go` works. */
export async function loadAvatar(folder: string, name: string, renderer: THREE.WebGLRenderer, skin: Skin, shelf?: { get(url: string): Promise<{ scene: THREE.Object3D; animations: THREE.AnimationClip[] }> }, walks = false) {
  const moves: readonly Clip[] = walks ? [...CLIPS, ...STEPS] : CLIPS, loader = new GLTFLoader(), read = (url: string) => shelf?.get(url) ?? loader.loadAsync(url), [person, outfit] = name.split("+");
  const [{ scene: body }, head, ...clips] = await Promise.all([read(`${folder}/${outfit ? `outfits/${outfit}` : person}.glb`), outfit ? read(`${folder}/heads/${person}.glb`) : null, ...moves.map((c) => read(`${folder}/clips/${c}.glb`))]);
  if (head) wear(body, head.scene);
  const group = new THREE.Group(), owned: { dispose: () => void }[] = [];
  body.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const old = o.material as THREE.MeshStandardMaterial;
    // The city works in screen colors, so the picture is used as it is.
    if (old.map && old.map.colorSpace !== THREE.NoColorSpace) { old.map.colorSpace = THREE.NoColorSpace; old.map.anisotropy = 4; old.map.needsUpdate = true; }
    // Hair can be cut out of its picture, and a jacket seen from inside.
    o.material = new THREE.ShaderMaterial({ vertexShader: avatarVertex, fragmentShader: personFragment, defines: skin.defines, uniforms: { ...skin.uniforms, uSheet: { value: old.map }, uCut: { value: old.alphaTest > 0 ? 1 : 0 } }, side: old.side });
    o.frustumCulled = false;
    o.renderOrder = 12;
    owned.push(o.material);
    if (!shelf) { owned.push(o.geometry); if (old.map) owned.push(old.map); old.dispose(); }
  });
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uShow: { value: 1 } }, vertexShader: "varying vec2 v; void main() { v = position.xz / 0.42; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 v; uniform float uShow; void main() { gl_FragColor = vec4(0.05, 0.06, 0.1, 0.5 * uShow * smoothstep(1.0, 0.1, length(v))); }", transparent: true, depthWrite: false }));
  dot.position.y = 0.04;
  dot.renderOrder = 11;
  owned.push(dot.geometry, dot.material);
  // Somersaults turn around the hips, and whoever goes on foot leans around the feet.
  const middle = new THREE.Group(), feet = new THREE.Group();
  middle.position.y = HIPS;
  body.updateMatrixWorld(true);
  // How the body rests, because new gear is fitted to it.
  const bones: THREE.Object3D[] = [];
  body.traverse((o) => { if (o instanceof THREE.Bone) bones.push(o); });
  const hold = () => bones.map((b) => [b.position.clone(), b.quaternion.clone(), b.scale.clone()] as const), put = (h: ReturnType<typeof hold>) => { bones.forEach((b, i) => { b.position.copy(h[i][0]); b.quaternion.copy(h[i][1]); b.scale.copy(h[i][2]); }); body.updateMatrixWorld(true); }, rest = hold();
  const seats = seatsOf(body);
  let gear: Worn = "jetpack", jetpack = gearOf(gear, body), jets = jetsOf(renderer, skin.uniforms.uNight, jetpack.trail?.color);
  body.position.y -= HIPS;
  middle.add(body);
  // Leaning into a turn comes after leaning forward.
  middle.rotation.order = feet.rotation.order = "ZXY";
  feet.add(middle);
  const shade = shadeOf(body, skin);
  group.add(feet, dot, shade.mesh);
  const mixer = new THREE.AnimationMixer(body), actions = Object.fromEntries(moves.map((c, i) => [c, mixer.clipAction(clips[i].animations[0])])) as Record<Clip, THREE.AnimationAction>;
  /** The clips of someone on foot, which their steps move along, with how many seconds each takes. */
  const paces = walks ? (Object.keys(GROUND) as (keyof typeof GROUND)[]).map((c) => ({ c, action: actions[c], long: actions[c].getClip().duration })) : [], strides = walks ? stridesOf(Object.fromEntries(paces.map(({ c, long }) => [c, long])) as typeof GROUND) : null;
  const looks = (walks ? LOOKS : []).map(([name, share]) => ({ bone: body.getObjectByName(name), share }));
  /** How much each of the things someone does shows. The newest one comes in while the others fade. */
  const shows: Record<Doing, number> = { idle: 1, run: 0, jump: 0, steps: 0 };
  let now: Doing = "idle", landing = 0, left = 0, open = 0, tilt = 0, hovering = false, wearing = false, worn = 0, power = 0, burn = 0, nose = 0, tip = 0, lean = 0, bend = 0, bent = 0, seat: Seat | null = null, owed = 0, up = 0, pace = 0, foot = STILL, last = 0, press = 0, roll = 0, gaze = 0;
  for (const c of moves) actions[c].setEffectiveWeight(Number(c === now)).play();
  for (const { action } of paces) action.timeScale = 0;
  const change = (to: Doing) => {
    if (to === now) return;
    if (to !== "steps" && !shows[to]) actions[to].time = 0;
    now = to;
  };
  /** Shows as much of every clip as is due after a moment. */
  const blend = (dt: number, speed: number, asks: number) => {
    const by = dt / (now === "jump" ? 0.08 : 0.2), steps = strides?.(dt, speed, asks);
    shows[now] = 1;
    for (const d of Object.keys(shows) as Doing[]) if (d !== now) shows[now] -= shows[d] = Math.max(0, shows[d] - by);
    for (const c of moves) actions[c].setEffectiveWeight(((shows as Partial<Record<Clip, number>>)[c] ?? 0) + shows.steps * (steps?.[c as keyof typeof steps] ?? 0));
    if (steps) for (const { action, long } of paces) action.time = steps.round * long;
  };
  /** Begins something on the ground. `hurry` is how hard they run, from 0 to 1, and `forward` leans the whole body, in radians. */
  const begin = (to: Doing, stands: boolean, hurry: number, forward: number) => {
    const glides = wearing && jetpack.glide !== undefined;
    pace = hurry;
    bend = glides ? pace * 0.12 : forward;
    // Someone who stands still after a jump straightens up first.
    if ((stands || glides) && landing > 0) return;
    landing = 0;
    // What glides carries them, so their legs rest.
    change(glides ? "idle" : to);
  };
  return {
    group,
    /** Its trail, which stays behind in the city. */
    get jets() { return jets.points; },
    /** Changes what holds them up, at any moment. The new one grows in as if just put on. */
    wear(name: Worn) {
      if (name === gear) return;
      gear = name;
      const scene = jets.points.parent;
      for (const s of Object.values(seats)) s.before();
      jetpack.before();
      const moving = hold();
      jetpack.dispose(); jets.dispose();
      // Fitted away from wherever the person is, because it measures the body where it stands.
      const place = body.position.clone();
      body.removeFromParent();
      body.position.y += HIPS;
      put(rest);
      jetpack = gearOf(name, body); jets = jetsOf(renderer, skin.uniforms.uNight, jetpack.trail?.color);
      body.position.copy(place);
      middle.add(body);
      put(moving);
      jetpack.after(0, 0, 0, 0);
      worn = owed = 0;
      scene?.add(jets.points);
    },
    /** Stands, or runs at so many times the speed of the clip. `forward` leans the whole body, in radians. */
    play(clip: "idle" | "run", speed = 1, forward = 0) {
      actions[clip].timeScale = speed;
      begin(clip, clip === "idle", clip === "run" ? Math.min(1, speed / 1.8) : 0, forward);
    },
    /** On foot, at so many meters per second, on the way to the speed that someone `asks` for: walking when that is slow, running otherwise, and standing when it is 0. `spin` is how fast they turn, in radians a second. */
    go(speed: number, asks: number, spin: number) {
      foot = { speed, asks, spin };
      begin("steps", !asks, hurryOf(speed, asks), 0);
    },
    /** In the air. `rise` goes from 1 at the start of a jump to 0 at the top, and `high` is how far below the ground is. */
    fly(rise: number, high: number) {
      bend = 0;
      landing = 0;
      change("jump");
      // The shadow stays on the ground, and shows where someone will land.
      dot.position.y = 0.04 - high;
      dot.scale.setScalar(Math.min(8, 1 + high / 12));
      actions.jump.timeScale = 0;
      actions.jump.time = rise > 0 ? LEAP.top - (LEAP.top - LEAP.off) * Math.min(1, rise) : LEAP.down - (LEAP.down - LEAP.top) * Math.min(1, high / 5);
    },
    land() { landing = (LEAP.up - LEAP.down) / 1.3; change("jump"); actions.jump.time = LEAP.down; actions.jump.timeScale = 1.3; },
    /** `on` while the gear holds someone up, and `pack` while they have it with them, on the ground too. `turn` leans from -1 to 1, `ahead` is how fast they fly, up to 1, and `push` is how hard it burns. */
    hover(on: boolean, pack: boolean, turn: number, ahead: number, push: number) { hovering = on; wearing = pack; lean = turn; nose = ahead; power = push; },
    /** Sits down on something to ride, or stands up again with null. Whoever carries them moves the whole group. */
    sit(how: Seat | null) { seat = how; if (how) { left = press = roll = gaze = 0; change("idle"); } },
    /** A somersault. Quick jumps add up to more turns. */
    flip() { left += Math.PI * 2; },
    /** `away` is how far someone else is from the person at this screen, in meters. */
    step(dt: number, floor: Floor, away = 0) {
      const trail = jetpack.trail ?? { big: 0.34, fast: 15, many: 1 }, far = jetpack.lean ?? 0.8;
      landing = Math.max(0, landing - dt);
      const glide = jetpack.glide, aloft = now === "jump" && !landing && !seat;
      up += (Number(aloft) - up) * Math.min(1, dt * 7);
      if (aloft) pace = 0;
      if (now !== "jump" || landing) { dot.position.y = 0.04; dot.scale.setScalar(1); }
      left = Math.max(0, left - dt * (4 + left * 1.2));
      open += (Number(hovering) - open) * Math.min(1, dt * 7);
      if (!hovering && open < 0.01) open = 0;
      worn += (Number(wearing) - worn) * Math.min(1, dt * 9);
      if (!wearing && worn < 0.01) worn = 0;
      burn += ((!wearing ? 0 : aloft ? power : glide === undefined ? 0 : pace * 0.5) - burn) * Math.min(1, dt * 10);
      tip += (nose - tip) * Math.min(1, dt * 5);
      tilt += ((hovering ? lean : 0) - tilt) * Math.min(1, dt * 4);
      bent += (bend - bent) * Math.min(1, dt * 8);
      middle.position.y = HIPS + (seat ? 0 : (glide ?? 0) * worn);
      middle.rotation.x = seat ? 0 : -left + open * (0.06 + far * tip) + bent;
      middle.rotation.z = seat ? 0 : tilt * 0.6;
      // On foot people lean ahead when they speed up, back when they stop, and into a turn. There they look first where they are going.
      const { speed, asks, spin } = now === "steps" ? foot : STILL, soon = Math.min(1, dt * 9);
      press += ((dt > 0 ? clamp(((speed - last) / dt) * 0.01, -0.1, 0.2) : 0) + clamp((speed - 5) * 0.012, 0, 0.09) - press) * soon;
      roll += (clamp(-spin * speed * 0.02, -0.2, 0.2) - roll) * soon;
      gaze += (clamp(spin * 0.25, -0.6, 0.6) - gaze) * soon;
      last = speed;
      feet.rotation.set(press, 0, roll);
      for (const s of Object.values(seats)) s.before();
      jetpack.before();
      blend(dt, speed, asks);
      mixer.update(dt);
      jetpack.after(seat ? 0 : glide === undefined ? open : Math.max(open, worn), seat ? 0 : worn, burn, dt, { up, pace });
      // Only the way someone sits now is laid over, so the others let the movement through.
      for (const [how, s] of Object.entries(seats).reverse()) s.after(how === seat ? 1 : 0);
      for (const { bone, share } of looks) bone?.rotateOnWorldAxis(UP, gaze * share);
      if (typeof seat === "function") seat(body, group);
      // Close to the ground their shadow has their shape. High up, far away or on uneven ground it is only a spot that shows where they are.
      const high = 0.04 - dot.position.y, shape = shade.lay(group.position, group.position.y - high, group.scale.x, seat || away > SHAPED ? 0 : Math.max(0, 1 - high / 2.5), floor, dt);
      dot.visible = !seat && shape < 1;
      dot.material.uniforms.uShow.value = 1 - shape;
      jets.follow(group.position, dt);
      // Slow trails, such as wisps and feathers, come less than once a step.
      owed = burn > 0.15 && worn > 0.5 && !seat ? owed + trail.many * (burn > 0.8 ? 2 : 1) : 0;
      for (; owed >= 1; owed--) jetpack.nozzles((at, way) => jets.puff(at, way, trail.big, trail.fast));
      jets.step(dt, group.position, high);
    },
    dispose() { mixer.stopAllAction(); group.removeFromParent(); body.traverse((o) => { if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose(); }); jetpack.dispose(); jets.dispose(); shade.dispose(); owned.forEach((o) => o.dispose()); },
  };
}

/** The ways to sit on something. */
export type Seat = "cross" | "astride" | "bench" | "chair" | ((body: THREE.Object3D, group: THREE.Object3D) => void);
function seatsOf(body: THREE.Object3D) {
  return {
    // Legs folded, hands on the knees.
    cross: poseOf(body, (aim, side) => side((name, s) => {
      aim(`${name}UpLeg`, `${name}Leg`, s * 0.85, -0.12, 0.55);
      aim(`${name}Leg`, `${name}Foot`, -s * 0.9, -0.1, 0.35);
      aim(`${name}Arm`, `${name}ForeArm`, s * 0.45, -0.85, 0.3);
      aim(`${name}ForeArm`, `${name}Hand`, s * 0.2, -0.55, 0.8);
    })),
    // A leg on each side, hands forward.
    astride: poseOf(body, (aim, side) => side((name, s) => {
      aim(`${name}UpLeg`, `${name}Leg`, s * 0.62, -0.5, 0.6);
      aim(`${name}Leg`, `${name}Foot`, s * 0.1, -0.95, -0.2);
      aim(`${name}Arm`, `${name}ForeArm`, s * 0.25, -0.8, 0.5);
      aim(`${name}ForeArm`, `${name}Hand`, -s * 0.2, -0.45, 0.85);
    })),
    // As on a chair with the legs out in front, hands on the sides.
    bench: poseOf(body, (aim, side) => side((name, s) => {
      aim(`${name}UpLeg`, `${name}Leg`, s * 0.16, -0.05, 1);
      aim(`${name}Leg`, `${name}Foot`, s * 0.04, -0.22, 1);
      aim(`${name}Arm`, `${name}ForeArm`, s * 0.55, -0.75, 0.3);
      aim(`${name}ForeArm`, `${name}Hand`, s * 0.25, -0.35, 0.85);
    })),
    // As in a car: low, with the feet out in front on the floor, and the hands on the lap.
    chair: poseOf(body, (aim, side) => side((name, s) => {
      aim(`${name}UpLeg`, `${name}Leg`, s * 0.1, -0.12, 1);
      aim(`${name}Leg`, `${name}Foot`, s * 0.02, -0.45, 1);
      aim(`${name}Arm`, `${name}ForeArm`, s * 0.3, -0.85, 0.35);
      aim(`${name}ForeArm`, `${name}Hand`, -s * 0.15, -0.4, 0.9);
    })),
  };
}
