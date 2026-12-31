import * as THREE from "three";
import { fog, sunlight } from "../../shaders.ts";
import type { Skin } from "../streets.ts";
import type { Ground } from "./ground.ts";
import { BUILD, LOW } from "./physics.ts";

/** What throws the shadow: the shell, the cabin, the wing and the wheels, each as a box with its middle and half its size, from the middle of the car's weight. */
const { base, track, wheel } = BUILD;
const BOXES: [at: number[], half: number[]][] = [[[0, 0.02, 0.015], [0.088, 0.045, 0.245]], [[0, 0.09, -0.03], [0.058, 0.035, 0.1]], [[0, 0.13, -0.255], [0.1, 0.006, 0.036]], ...[1, -1].flatMap((s) => [1, -1].map((f): [number[], number[]] => [[(s * track) / 2, LOW, (f * base) / 2], [0.036, wheel * 0.86, wheel * 0.86]]))];
/** How long the sheet is at least along each side, in meters. */
const WIDE = 1.3;
const vec = (v: number[]) => `vec3(${v.map((n) => n.toFixed(4)).join(", ")})`;

/** The shadow of the car, on a sheet that lies on the spots of the ground, so it follows every wave. For each spot it looks from there toward the sun, and sees whether the car is in the way. */
export function shadeOf({ defines, uniforms }: Skin, ground: Ground) {
  // One square more than needed, because the car is anywhere within the middle one.
  const many = Math.ceil(WIDE / ground.size) + 1, wide = many * ground.size, shape = new THREE.PlaneGeometry(wide, wide, many, many).rotateX(-Math.PI / 2).translate(wide / 2, 0, wide / 2), at = shape.getAttribute("position") as THREE.BufferAttribute;
  const own = { uInto: { value: new THREE.Matrix4() }, uWay: { value: new THREE.Vector3() }, uHigh: { value: 0 } }, sun: THREE.Vector3 = uniforms.uSun.value;
  let was = "";
  const paint = new THREE.ShaderMaterial({
    defines, uniforms: { ...uniforms, ...own }, transparent: true, depthWrite: false,
    // What is drawn is rounded to the centimeter, so in depth the sheet counts as 5 cm closer to the eye. Then nothing cuts through it.
    vertexShader: "varying vec3 vWorld; varying float vDist; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vec4 p = viewMatrix * w; vDist = -p.z; gl_Position = projectionMatrix * p; vec4 closer = projectionMatrix * vec4(p.xyz * (1.0 - 0.05 / max(vDist, 0.3)), 1.0); gl_Position.z = closer.z / closer.w * gl_Position.w; }",
    fragmentShader: /* glsl */ `
      ${fog}
      ${sunlight}
      uniform float uStorm, uHigh; uniform mat4 uInto; uniform vec3 uWay; varying vec3 vWorld; varying float vDist;
      // How far the way toward the sun leads through a box. Its edge is softer the higher the box is.
      float hides(vec3 from, vec3 way, vec3 at, vec3 half_, float soft) {
        vec3 near = (at - from) / way, wide = abs(half_ / way), a = near - wide, b = near + wide;
        return smoothstep(-soft, soft * 1.5, min(min(b.x, b.y), b.z) - max(max(a.x, a.y), max(a.z, 0.0)));
      }
      void main() {
        vec3 from = (uInto * vec4(vWorld, 1.0)).xyz;
        float soft = 0.022 + 0.1 * uHigh, dark = 0.0, strong = uDark * 1.25 * (1.0 - uStorm * 0.85);
        // Most of the sheet is far from any shadow, so one box around the whole car comes first.
        if (strong > 0.01 && hides(from, uWay, vec3(0.0, 0.02, 0.0), vec3(0.23, 0.13, 0.3), soft) > 0.0) {
          ${BOXES.map(([at, half]) => `dark = max(dark, hides(from, uWay, ${vec(at)}, ${vec(half)}, soft));`).join("\n          ")}
        }
        float sun = dark * strong;
        #ifdef PHOTO
        if (sun > 0.0) sun *= unblocked(vWorld, vec3(0.0, 1.0, 0.0));
        #endif
        // Right below it is dark without any sun too, and darkest where the tires meet the ground.
        vec2 off = abs(from.xz) - vec2(0.13, 0.19), tire = abs(abs(from.xz) - vec2(${(track / 2).toFixed(3)}, ${(base / 2).toFixed(3)})) - vec2(0.034, 0.03);
        float below = (1.0 - smoothstep(-0.09, 0.11, max(off.x, off.y))) * exp(-uHigh * 9.0) * 0.66, print = (1.0 - smoothstep(0.0, 0.055, length(max(tire, 0.0)))) * exp(-uHigh * 30.0) * 0.72, close = 1.0 - (1.0 - below) * (1.0 - print);
        gl_FragColor = vec4(vec3(0.03, 0.035, 0.05), (1.0 - (1.0 - close) * (1.0 - min(0.6, sun))) * (1.0 - 0.35 * uNight));
      }`,
  });
  const mesh = new THREE.Mesh(shape, paint);
  mesh.frustumCulled = false;
  mesh.renderOrder = 9;
  return {
    mesh,
    /** Lays it where the shadow of the car falls, which is not below it while it flies. `high` is how far the car is over the ground. */
    lay(car: THREE.Object3D, high: number) {
      const { size } = ground, k = high / Math.max(sun.y, 0.25), { x, y, z } = car.position, i = Math.floor((x - sun.x * k) / size - (many - 1) / 2), j = Math.floor((z - sun.z * k) / size - (many - 1) / 2), now = `${i},${j},${Math.round(y)}`;
      if (now !== was) {
        was = now;
        mesh.position.set(i * size, 0, j * size);
        for (let n = 0; n < at.count; n++) at.setY(n, ground.spot(i + (n % (many + 1)), j + Math.floor(n / (many + 1)), y));
        at.needsUpdate = true;
      }
      own.uInto.value.copy(car.matrixWorld).invert(); own.uHigh.value = high;
      // The way to the sun as the car sees it. No part of it may be 0, because the shader divides by it.
      const way = own.uWay.value.set(sun.x, Math.max(sun.y, 0.25), sun.z).normalize().transformDirection(own.uInto.value);
      for (const c of ["x", "y", "z"] as const) if (Math.abs(way[c]) < 1e-3) way[c] = 1e-3;
    },
    dispose() { mesh.removeFromParent(); shape.dispose(); paint.dispose(); },
  };
}
