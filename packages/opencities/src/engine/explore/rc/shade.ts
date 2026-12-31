import * as THREE from "three";
import { fog, sunlight } from "../../shaders.ts";
import type { Skin } from "../streets.ts";
import { BUILD } from "./physics.ts";
import type { Feel, Under } from "./ground.ts";

/** What throws the shadow: the shell, the cabin, the wing and the wheels, each as a box with its middle and half its size, from the middle of the car's weight. */
const { base, track, wheel, middle } = BUILD, LOW = wheel - middle;
const BOXES: [at: number[], half: number[]][] = [[[0, 0.02, 0.015], [0.088, 0.045, 0.245]], [[0, 0.09, -0.03], [0.058, 0.035, 0.1]], [[0, 0.13, -0.255], [0.1, 0.006, 0.036]], ...[1, -1].flatMap((s) => [1, -1].map((f): [number[], number[]] => [[(s * track) / 2, LOW, (f * base) / 2], [0.036, wheel * 0.86, wheel * 0.86]]))];
/** How many squares the sheet has along each side, and how long it is in meters. */
const MANY = 12, WIDE = 1.3;
const vec = (v: number[]) => `vec3(${v.map((n) => n.toFixed(4)).join(", ")})`;

/** The shadow of the car, on a sheet that follows every wave of the ground. For each spot it looks from there toward the sun, and sees whether the car is in the way. */
export function shadeOf({ defines, uniforms }: Skin, feel: Feel) {
  const shape = new THREE.PlaneGeometry(WIDE, WIDE, MANY, MANY).rotateX(-Math.PI / 2), at = shape.getAttribute("position") as THREE.BufferAttribute, flat = Float32Array.from(at.array), under: Under = { high: 0, east: 0, south: 0, hard: true };
  at.setUsage(THREE.DynamicDrawUsage);
  const own = { uInto: { value: new THREE.Matrix4() }, uHigh: { value: 0 } }, sun: THREE.Vector3 = uniforms.uSun.value;
  const paint = new THREE.ShaderMaterial({
    defines, uniforms: { ...uniforms, ...own }, transparent: true, depthWrite: false,
    // The ground bends a little within each square of the sheet, so in depth the sheet counts as 5 cm closer to the eye. Then no wave cuts through it.
    vertexShader: "varying vec3 vWorld; varying float vDist; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vec4 p = viewMatrix * w; vDist = -p.z; gl_Position = projectionMatrix * p; vec4 closer = projectionMatrix * vec4(p.xyz * (1.0 - 0.05 / max(vDist, 0.3)), 1.0); gl_Position.z = closer.z / closer.w * gl_Position.w; }",
    fragmentShader: /* glsl */ `
      ${fog}
      ${sunlight}
      uniform float uStorm, uHigh; uniform mat4 uInto; varying vec3 vWorld; varying float vDist;
      // How far the way toward the sun leads through a box. Its edge is softer the higher the box is.
      float hides(vec3 from, vec3 way, vec3 at, vec3 half_, float soft) {
        vec3 near = (at - from) / way, wide = abs(half_ / way), a = near - wide, b = near + wide;
        return smoothstep(-soft, soft * 1.5, min(min(b.x, b.y), b.z) - max(max(a.x, a.y), max(a.z, 0.0)));
      }
      void main() {
        vec3 from = (uInto * vec4(vWorld, 1.0)).xyz, way = mat3(uInto) * normalize(vec3(uSun.x, max(uSun.y, 0.25), uSun.z));
        way += vec3(lessThan(abs(way), vec3(1e-3))) * 2e-3;
        float soft = 0.022 + 0.1 * uHigh, dark = 0.0;
        ${BOXES.map(([at, half]) => `dark = max(dark, hides(from, way, ${vec(at)}, ${vec(half)}, soft));`).join("\n        ")}
        float sun = dark * uDark * 1.25 * (1.0 - uStorm * 0.85);
        #ifdef PHOTO
        if (sun > 0.0) sun *= unblocked(vWorld, vec3(0.0, 1.0, 0.0));
        #endif
        // Right below it is dark without any sun too, and darkest where the tires meet the ground.
        vec2 off = abs(from.xz) - vec2(0.13, 0.19), tire = abs(abs(from.xz) - vec2(${(track / 2).toFixed(3)}, ${(base / 2).toFixed(3)})) - vec2(0.034, 0.03);
        float below = (1.0 - smoothstep(-0.09, 0.11, max(off.x, off.y))) * exp(-uHigh * 9.0) * 0.66, print = (1.0 - smoothstep(0.0, 0.055, length(max(tire, 0.0)))) * exp(-uHigh * 30.0) * 0.72, close = 1.0 - (1.0 - below) * (1.0 - print), edge = 1.0 - smoothstep(${(WIDE * 0.42).toFixed(3)}, ${(WIDE * 0.5).toFixed(3)}, max(abs(from.x), abs(from.z)));
        gl_FragColor = vec4(vec3(0.03, 0.035, 0.05), (1.0 - (1.0 - close) * (1.0 - min(0.6, sun))) * (1.0 - 0.35 * uNight) * max(edge, step(0.05, uHigh)));
      }`,
  });
  const mesh = new THREE.Mesh(shape, paint);
  mesh.frustumCulled = false;
  mesh.renderOrder = 9;
  return {
    mesh,
    /** Lays it where the shadow of the car falls, which is not below it while it flies. `high` is how far the car is over the ground. */
    lay(car: THREE.Object3D, high: number) {
      const k = Math.max(0, high) / Math.max(sun.y, 0.25), { x, y, z } = car.position;
      mesh.position.set(x - sun.x * k, 0, z - sun.z * k);
      for (let i = 0; i < at.count; i++) at.setXYZ(i, flat[i * 3], feel(mesh.position.x + flat[i * 3], y, mesh.position.z + flat[i * 3 + 2], under).high + 0.006, flat[i * 3 + 2]);
      at.needsUpdate = true;
      own.uInto.value.copy(car.matrixWorld).invert(); own.uHigh.value = high;
    },
    dispose() { mesh.removeFromParent(); shape.dispose(); paint.dispose(); },
  };
}
