import * as THREE from "three";
import { swapped, type Water } from "./water.ts";

/** How a shark moves its tail. `beats` a second and `wide`, as a share of its length to each side, belong to its usual pace in meters a second. */
export type Stroke = { pace: number; beats: number; wide: number };
/** A shark's way: spots that it passes again and again, x east, y up, z south, in meters from the eye. */
export type Lane = { spots: [number, number, number][]; stroke: Stroke; /** Where on its way it begins, from 0 to 1. */ from: number };

/** Where along its body a shark turns, from its nose, and how many waves run along it. */
const PIVOT = 0.36, WAVES = 0.92;
/** The body at rest lies along x with its nose ahead. A wave runs back along it and grows toward the tail, as in sharks that live near the bottom, and in a turn the whole body lies along the arc. The idea of bending each corner around the spine is from "Great White" by Mike Higgins (MIT). */
const bend = /* glsl */ `
  {
    float s = 0.5 - p.x / uLong, grows = 0.012 + 0.115 * s * s, slope = 0.23 * s, phase = uSwim.x - s * ${(WAVES * Math.PI * 2).toFixed(4)}, off = s - ${PIVOT};
    float aside = uSwim.y * grows * sin(phase) + 0.5 * uSwim.z * uLong * off * off;
    float leans = -(uSwim.y * (slope * sin(phase) - grows * ${(WAVES * Math.PI * 2).toFixed(4)} * cos(phase)) + uSwim.z * uLong * off);
    float c = inversesqrt(1.0 + leans * leans), k = leans * c, z = p.z;
    // The fins beside the body steer: they tilt a little, against each other in a turn.
    float out_ = smoothstep(0.045, 0.14, abs(z) / uLong) * smoothstep(0.42, 0.34, s);
    p.y += out_ * uLong * (0.020 * sin(uSwim.x * 0.5) + 0.05 * uSwim.w * sign(z)) * abs(z) / uLong * 7.0;
    // It breathes.
    p.z += sign(z) * uLong * 0.0022 * sin(uTime * 2.1) * smoothstep(0.12, 0.17, s) * smoothstep(0.25, 0.20, s) * step(abs(z) / uLong, 0.08);
    z = p.z;
    p = vec3(p.x - z * k, p.y, aside * uLong + z * c);
    objectNormal = vec3(objectNormal.x * c - objectNormal.z * k, objectNormal.y, objectNormal.x * k + objectNormal.z * c);
  }`;

/** A shark that swims. `model` is a file of `site/scripts/blender/tier_hai.py`: one mesh for its skin, two for its eyes, and perhaps its spines. */
export function swimmerOf(model: THREE.Group, long: number, { spots, stroke, from }: Lane, water: Water, still: boolean) {
  const group = new THREE.Group(), uSwim = { value: new THREE.Vector4(0, 1, 0, 0) }, uLong = { value: long }, uGlow = { value: 0 }, own = { uSwim, uLong, uGlow }, head = "uniform vec4 uSwim; uniform float uLong;";
  const shade = new THREE.MeshDepthMaterial();
  shade.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own, { uTime: water.uniforms.uTime });
    shader.vertexShader = swapped(shader.vertexShader, [["#include <common>", `#include <common>\n${head} uniform float uTime;`], ["#include <begin_vertex>", `vec3 p = position, objectNormal = vec3(0.0, 1.0, 0.0);\n${bend}\nvec3 transformed = p;`]]);
  };
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.MeshStandardMaterial, eye = m.name.startsWith("auge"), skin = m.name.startsWith("haut");
    o.frustumCulled = false; o.customDepthMaterial = shade;
    m.emissive.setRGB(...(skin && m.emissiveMap ? ([0.05, 0.42, 1] as const) : ([0, 0, 0] as const)));
    m.roughness = eye ? 0.12 : skin ? 0.55 : 0.4;
    water.wet(m, {
      key: `shark-${eye ? "eye" : skin ? "skin" : "spine"}-${Boolean(m.emissiveMap)}`, more: own, vertex: `${head} uniform float uTime;`, bend, fragment: "uniform float uGlow; uniform float uLong;",
      // Skin of tiny teeth: a fine grain that glitters a little, the same everywhere on the body.
      skin: skin ? /* glsl */ `
        { vec3 q = vRest * 34.0; vec2 a = texture2D(uNoise, q.xy).ba + texture2D(uNoise, q.xy * 3.1).ba - 1.0, b = texture2D(uNoise, q.xz).ba + texture2D(uNoise, q.xz * 3.1).ba - 1.0;
          normal = normalize(normal + mat3(viewMatrix) * vec3(a.x + b.x, a.y, b.y) * 0.16);
          roughnessFactor = clamp(roughnessFactor + (texture2D(uNoise, q.xy * 0.4).g - 0.5) * 0.5, 0.25, 1.0); }` : "",
      // Behind the eye of a shark lies a mirror that throws light back the way it came, so it shines green to whoever holds the lamp. The glow of the skin fades in when the lamp goes out.
      shine: eye ? /* glsl */ `
        { vec3 toEye = normalize(cameraPosition - vAt), toLamp = normalize(uLamp - vAt), n = inverseTransformDirection(normal, viewMatrix); float l = distance(uLamp, vAt), r = length(vMapUv - 0.5) / 0.49;
          totalEmissiveRadiance += vec3(0.10, 0.85, 0.42) * uLampLight * 0.12 / (l * l) * cone(vAt) * exp(-l * uTakes) * smoothstep(0.72, 0.42, r) * (0.55 + 0.75 * r * r + 0.5 * (texture2D(uNoise, vMapUv * 0.7).r - 0.5)) * pow(max(dot(toEye, toLamp), 0.0), 9.0) * smoothstep(0.15, 0.75, dot(n, toEye)) + (uAbove + uLampLight * vec3(0.0012, 0.0022, 0.0024)) * pow(1.0 - max(dot(n, toEye), 0.0), 2.0); }` : skin ? "totalEmissiveRadiance *= uGlow;" : "",
    });
  });
  // Its nose leads, and it turns around the spot behind its head.
  model.position.x = (PIVOT - 0.5) * long; group.add(model); group.rotation.order = "YZX";

  const way = new THREE.CatmullRomCurve3(spots.map((p) => new THREE.Vector3(...p)), true, "centripetal"), round = way.getLength(), at = new THREE.Vector3(), ahead = new THREE.Vector3(), later = new THREE.Vector3(), side = new THREE.Vector3();
  way.arcLengthDivisions = 400; way.updateArcLengths();
  let gone = from, phase = from * 40, arc = 0;
  const settle = (dt: number) => {
    way.getPointAt(gone % 1, at); way.getTangentAt(gone % 1, ahead); way.getTangentAt((gone + (0.35 * long) / round) % 1, later);
    // How sharply it turns to its left, in 1 / meters.
    const turn = side.crossVectors(ahead, later).y / (0.35 * long);
    arc += (turn - arc) * (dt ? 1 - Math.exp(-dt * 1.6) : 1);
    group.position.copy(at);
    group.rotation.set(-arc * 0.16, Math.atan2(-ahead.z, ahead.x), Math.asin(ahead.y));
    uSwim.value.set(phase, stroke.wide / 0.115, -arc, THREE.MathUtils.clamp(arc * 0.8, -1, 1));
  };
  settle(0);
  return {
    group, long,
    /** Lets its skin glow, from 0 to 1 and more. */
    glow(much: number) { uGlow.value = much; },
    /** Swims on. Whoever wants less motion sees it hang in the water. */
    step(dt: number) {
      if (still) return;
      // It pushes, glides a little, and pushes again.
      const push = 1 + 0.18 * Math.sin(phase * 0.23) + 0.10 * Math.sin(phase * 0.071 + 2);
      gone = (gone + (stroke.pace * push * dt) / round) % 1; phase += Math.PI * 2 * stroke.beats * push * dt;
      settle(dt);
    },
    /** Goes to a spot of its way, from 0 to 1. */
    to(where: number) { gone = where; phase = where * 40; settle(0); },
    dispose() { shade.dispose(); },
  };
}
export type Swimmer = ReturnType<typeof swimmerOf>;
