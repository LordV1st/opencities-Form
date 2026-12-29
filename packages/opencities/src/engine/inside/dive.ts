import * as THREE from "three";
import { type Host, roomOf } from "./room.ts";
import { type Lane, type Swimmer, swimmerOf } from "./swim.ts";
import { waterOf } from "./water.ts";

/** The sharks of the dive, with their length in meters. Files are called `hai-<name>.glb`. Their ways are ours, and so is their pace, from their cousins of today. */
const SHARKS: Record<string, Lane & { long: number }> = {
  laternenhai: { long: 0.45, from: 0.1, stroke: { pace: 0.2, beats: 0.75, wide: 0.1 }, spots: [[-1.5, -0.12, -1.9], [-0.5, -0.02, -1.45], [0.7, 0.1, -1.5], [1.75, 0.16, -2], [1.5, 0.06, -2.75], [0.2, -0.1, -2.9], [-1.1, -0.2, -2.6]] },
  schlafhai: { long: 1, from: 0.55, stroke: { pace: 0.24, beats: 0.36, wide: 0.095 }, spots: [[2.6, -0.62, -2.8], [1, -0.72, -2.15], [-0.9, -0.74, -2.2], [-2.7, -0.6, -2.9], [-2.4, -0.45, -4.3], [-0.3, -0.5, -4.7], [2, -0.55, -4.1]] },
};
/** How deep the ground lies below the eye, how far it reaches, and after how many meters its picture repeats. */
const GROUND = { under: 1.05, wide: 26, tile: 2 };
/** The lamp of the diver: beside and above the eye, so that its light shows from the side. `half` is half of its cone, in radians. */
const LAMP = { right: 0.7, up: 0.5, back: 0.1, half: 0.6, power: 80, color: [1, 0.95, 0.88] as [number, number, number] };
/** What is left of the day down here, from above and from below. Eyes that are used to the dark see it so many times brighter. */
const DAY = { above: [0.0018, 0.0085, 0.0170], below: [0.00006, 0.00022, 0.00040], used: 9 } as const;
/** How long eyes take to get used to the dark, in seconds. In truth it takes them half an hour. */
const USED = 1.5;
/** How much of the view a shark fills that someone looks at, and the lens, in degrees across and along. */
const FILLS = 0.62, LENS = [64, 50] as const;
/** How the eye looks at first: a little down, to the mud. */
const REST = -0.2;
const { clamp, damp, radToDeg } = THREE.MathUtils;

/** A dive to the ground of the sea that lay over Oelde in the time of the chalk: dark water, a lamp, mud, and sharks that circle in front of whoever looks. */
export async function diveOf({ wake, ...host }: Host & { /** Asks for another picture, once something has loaded. */ wake: () => void }) {
  const room = roomOf(host);
  try { return await filled(room, wake); } catch (error) { room.dispose(); throw error; }
}
async function filled(room: ReturnType<typeof roomOf>, wake: () => void) {
  const { scene, eye, still, small, keep } = room, water = waterOf({ small }), { uniforms } = water, sharks = new Map<string, Swimmer>();
  const lamp = room.lamp(LAMP.color, LAMP.half, 14), day = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), snow = water.snow();
  uniforms.uLampCone.value.set(Math.cos(LAMP.half), 1);
  scene.add(water.backdrop, snow, day);
  for (const o of [uniforms.uNoise.value, snow.geometry, snow.material]) keep(o);

  const [color, normal] = await Promise.all([room.picture("grund-color", true), room.picture("grund-normal", false), ...Object.entries(SHARKS).map(async ([name, { long, ...lane }]) => {
    const shark = swimmerOf(await room.model(`hai-${name}`), long, lane, water, still);
    keep(shark); sharks.set(name, shark); scene.add(shark.group);
  })]) as [THREE.Texture, THREE.Texture];
  scene.add(ground(color, normal));

  /** Mud in soft heaves, with the mounds that animals in it have thrown up. */
  function ground(color: THREE.Texture, normal: THREE.Texture) {
    const steps = small ? 110 : 180, plane = new THREE.PlaneGeometry(GROUND.wide, GROUND.wide, steps, steps).rotateX(-Math.PI / 2), at = plane.getAttribute("position");
    // Corners lie closer together where people look from near by.
    for (let i = 0; i < at.count; i++) { const [x, z] = [at.getX(i), at.getZ(i)].map((v) => { const t = v / GROUND.wide * 2; return Math.sign(t) * Math.abs(t) ** 1.7 * GROUND.wide / 2; }); at.setXYZ(i, x, heave(x, z), z); }
    plane.computeVertexNormals();
    const mesh = new THREE.Mesh(plane, water.wet(new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 }), {
      key: "ground", more: { uColor: { value: color }, uNormal: { value: normal } },
      // Two layings of the same picture, one turned, take turns in patches, so nobody sees it repeat.
      fragment: "uniform sampler2D uColor, uNormal; vec2 oneWay() { return vAt.xz / 2.0; } vec2 otherWay() { return mat2(0.8290, 0.5592, -0.5592, 0.8290) * vAt.xz / 2.0 + 0.37; } float which() { return smoothstep(0.44, 0.56, texture2D(uNoise, vAt.xz * 0.083).r); }",
      paint: "diffuseColor.rgb *= mix(texture2D(uColor, oneWay()).rgb, texture2D(uColor, otherWay()).rgb, which()) * (0.75 + 0.5 * texture2D(uNoise, vAt.xz * 0.21).g);",
      skin: "{ vec3 a = texture2D(uNormal, oneWay()).xyz * 2.0 - 1.0, b = texture2D(uNormal, otherWay()).xyz * 2.0 - 1.0; b.xy = vec2(b.x * 0.8290 - b.y * 0.5592, b.x * 0.5592 + b.y * 0.8290); vec2 n = mix(a.xy, b.xy, which()); normal = normalize(normal + mat3(viewMatrix) * vec3(n.x, 0.0, -n.y) * 0.75); }",
    }));
    mesh.position.y = -GROUND.under; mesh.receiveShadow = true;
    return mesh;
  }

  let shines = true, bright = 1, used = 0, watched: string | null = null, time = 0, close = 0, turned = -Infinity;
  const to = new THREE.Vector3(), way = new THREE.Vector3(), over = new THREE.Vector3(), seen = new THREE.Vector3(), aimed = new THREE.Vector3(0, 0, -1);
  const settle = (dt: number) => {
    const fast = still || !dt;
    // The lamp glows on for a moment, and then eyes get used to the dark. Light blinds them again at once.
    bright = fast ? +shines : damp(bright, +shines, shines ? 14 : 9, dt);
    used = fast ? +!shines : shines ? damp(used, 0, 6, dt) : damp(used, 1, 1 / USED, dt);
    const day_ = 1 + (DAY.used - 1) * used * used;
    uniforms.uAbove.value.setRGB(...DAY.above).multiplyScalar(day_); uniforms.uBelow.value.setRGB(...DAY.below).multiplyScalar(day_);
    day.color.copy(uniforms.uAbove.value).multiplyScalar(3.5); day.groundColor.copy(uniforms.uBelow.value);
    for (const shark of sharks.values()) shark.glow(0.05 + 4.5 * used * used);

    // Whoever floats never hangs quite still.
    const sway = still ? 0 : 1;
    eye.at.set(Math.sin(time * 0.31) * 0.035 * sway, Math.sin(time * 0.47 + 1) * 0.028 * sway, Math.sin(time * 0.23 + 2) * 0.03 * sway);
    let dimmed = 1;
    const shark = watched ? sharks.get(watched) : undefined;
    close = fast ? +Boolean(shark) : damp(close, +Boolean(shark), 2.2, dt);
    if (shark) {
      seen.copy(shark.group.position); way.subVectors(seen, eye.at);
      const far = way.length();
      eye.at.addScaledVector(way, close * 0.35);
      // From close by a full lamp would bleach its skin.
      dimmed = THREE.MathUtils.lerp(1, clamp((far * 0.65 / 2.6) ** 1.15, 0.2, 1), close);
      if (performance.now() - turned > 1500) room.follow(Math.atan2(way.x, -way.z), Math.asin(clamp(way.y / far, -1, 1)));
      const lens = radToDeg(2 * Math.atan((shark.long * 0.5) / FILLS / (far * (1 - close * 0.35))));
      eye.wide = THREE.MathUtils.lerp(eye.wide, lens, fast ? 1 : 1 - Math.exp(-dt * 2.2)); eye.high = THREE.MathUtils.lerp(eye.high, lens * 0.55, fast ? 1 : 1 - Math.exp(-dt * 2.2));
    } else { eye.wide = fast ? LENS[0] : damp(eye.wide, LENS[0], 2.2, dt); eye.high = fast ? LENS[1] : damp(eye.high, LENS[1], 2.2, dt); }

    // The lamp turns with whoever looks, a little late, as an arm does.
    way.set(Math.sin(eye.yaw) * Math.cos(eye.pitch), Math.sin(eye.pitch), -Math.cos(eye.yaw) * Math.cos(eye.pitch)); over.set(Math.cos(eye.yaw), 0, Math.sin(eye.yaw));
    aimed.lerp(way, fast ? 1 : 1 - Math.exp(-dt * 7)).normalize();
    lamp.position.copy(eye.at).addScaledVector(over, LAMP.right).addScaledVector(way, -LAMP.back); lamp.position.y += LAMP.up;
    lamp.target.position.copy(eye.at).addScaledVector(aimed, 2.6);
    // It stays in the scene while it is out, because without it every surface would need another program.
    lamp.intensity = LAMP.power * bright * dimmed; lamp.shadow.needsUpdate = bright > 0.002;
    uniforms.uLamp.value.copy(lamp.position); uniforms.uLampWay.value.subVectors(lamp.target.position, lamp.position).normalize(); uniforms.uLampLight.value.copy(lamp.color).multiplyScalar(lamp.intensity);
    uniforms.uTime.value = time;
  };
  room.eye.pitch = REST; room.look(0, REST); settle(0); room.step(0); room.aim(1, 1);
  await room.ready();
  wake();

  return {
    turn(across: number, along: number) { turned = performance.now(); room.turn(across, along); },
    drag(across: number, along: number, high: number) { turned = performance.now(); room.drag(across, along, high); },
    zoom: room.zoom, place: room.place, sleep: room.sleep, camera: room.camera,
    /** Switches the lamp on or off. */
    lamp(on: boolean) { shines = on; },
    /** Keeps the eye on one of the sharks, or on none. */
    watch(name: string | null) { watched = name && sharks.has(name) ? name : null; turned = -Infinity; room.look(watched ? eye.yaw : 0, watched ? eye.pitch : REST); },
    /** The shark at a spot of the view, from -1 to 1 both ways. It counts as larger than it is, for a finger. */
    find(x: number, y: number) { let best: string | null = null, least = 0.28; for (const [name, { group }] of sharks) { to.copy(group.position).project(room.camera); const off = to.z < 1 ? Math.hypot((to.x - x) * room.camera.aspect, to.y - y) / Math.max(1, room.camera.aspect) : 9; if (off < least) { least = off; best = name; } } return best; },
    /** Puts every shark at a spot of its way, from 0 to 1, for a picture that should look the same again. */
    pose(at: Record<string, number>) { for (const [name, where] of Object.entries(at)) sharks.get(name)?.to(where); },
    /** Moves on. `dt` runs always, and `flow` only while the city moves. */
    step(dt: number, flow: number) { time += still ? 0 : flow; for (const shark of sharks.values()) shark.step(flow); room.step(dt); settle(dt); },
    aim: room.aim, draw: room.draw,
    dispose: room.dispose,
  };
}
export type Dive = Awaited<ReturnType<typeof diveOf>>;

/** How high the mud lies at a spot, in meters: long soft heaves and some mounds, always the same ones. */
function heave(x: number, z: number) {
  let high = 0.05 * Math.sin(x * 0.7 + Math.sin(z * 0.5) * 1.3) * Math.cos(z * 0.55 + 0.4) + 0.018 * Math.sin(x * 1.9 + 2) * Math.sin(z * 2.3 + x * 0.6);
  for (const [mx, mz, wide, tall] of MOUNDS) { const r = Math.hypot(x - mx, z - mz) / wide; if (r < 3) high += tall * (Math.exp(-r * r) - 0.55 * Math.exp(-r * r * 22)); }
  return high;
}
const MOUNDS = [[-0.9, -2.3, 0.17, 0.085], [1.3, -3.1, 0.24, 0.12], [0.45, -1.7, 0.10, 0.045], [-2.3, -4.2, 0.28, 0.13], [2.6, -1.6, 0.16, 0.07], [0.2, -5.4, 0.3, 0.14], [-3.4, -1.2, 0.2, 0.09], [3.6, -4.9, 0.26, 0.12], [-1.4, 1.9, 0.2, 0.1], [1.9, 2.6, 0.22, 0.1], [-4.6, 3.1, 0.3, 0.13], [4.8, 1.2, 0.25, 0.11]];
