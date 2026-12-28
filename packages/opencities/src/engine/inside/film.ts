import * as THREE from "three";

/** How a camera would see the light of a room: bright lamps bloom, dark corners keep their color, and nothing burns out. A room is drawn into numbers without a limit first, and this makes the picture for the screen out of them. */
const vertex = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }";
const shrink = /* glsl */ `
varying vec2 vUv; uniform sampler2D uFrom; uniform vec2 uStep; uniform float uFirst;
vec3 at(vec2 o) { return min(texture2D(uFrom, vUv + o * uStep).rgb, 40.0); }
void main() {
  // One very bright pixel would flicker as it moves, so it counts for less than its neighbors.
  vec3 a = at(vec2(-0.5)), b = at(vec2(0.5, -0.5)), c = at(vec2(-0.5, 0.5)), d = at(vec2(0.5)), m = at(vec2(0.0));
  vec4 w = uFirst > 0.5 ? 1.0 / (1.0 + vec4(dot(a, vec3(0.33)), dot(b, vec3(0.33)), dot(c, vec3(0.33)), dot(d, vec3(0.33)))) : vec4(1.0);
  vec3 s = (a * w.x + b * w.y + c * w.z + d * w.w) / dot(w, vec4(1.0));
  if (uFirst > 0.5) { float l = max(s.r, max(s.g, s.b)); s *= max(l - 1.6, 0.0) / max(l, 0.001) * 0.7; } else s = mix(s, m, 0.3);
  gl_FragColor = vec4(s, 1.0);
}`;
const grow = /* glsl */ `
varying vec2 vUv; uniform sampler2D uFrom; uniform vec2 uStep;
void main() {
  vec3 s = vec3(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture2D(uFrom, vUv + vec2(float(x), float(y)) * uStep).rgb * float((2 - abs(x)) * (2 - abs(y)));
  gl_FragColor = vec4(s / 16.0 * 0.72, 1.0);
}`;
const develop = /* glsl */ `
varying vec2 vUv; uniform sampler2D uRoom, uGlow; uniform float uTime, uGrain, uAspect; uniform vec4 uPart;
float hash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// The curve of film for the cinema, after Stephen Hill's fit.
vec3 film(vec3 c) {
  c = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.432951) + 0.238081);
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
}
void main() {
  vec3 c = texture2D(uRoom, vUv).rgb + texture2D(uGlow, vUv).rgb;
  // Darker toward the edges of the whole view, also on a tile of a photo.
  vec2 p = (uPart.xy + vUv * uPart.zw - 0.5) * vec2(min(uAspect, 1.5), min(1.0 / uAspect, 1.5));
  c *= 1.0 - smoothstep(0.25, 1.05, length(p)) * 0.55;
  c = film(c);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  // Grain keeps soft shadows from breaking into steps.
  c += (hash(gl_FragCoord.xy + fract(uTime) * 917.0) - 0.5) * uGrain * (1.0 - 0.6 * c.g);
  gl_FragColor = vec4(c, 1.0);
}`;

/** Turns the light of a room into the picture on the screen. */
export function filmOf(renderer: THREE.WebGLRenderer, { small, still }: { small: boolean; still: boolean }) {
  const steps = small ? 4 : 5, light = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const;
  const room = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, /* Nobody reads the depth afterwards. */ resolveDepthBuffer: false, storeMultisampledDepthBuffer: false });
  const glows = Array.from({ length: steps }, () => new THREE.WebGLRenderTarget(1, 1, light));
  const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...more });
  const down = pass(shrink, { uFrom: { value: null }, uStep: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
  const up = pass(grow, { uFrom: { value: null }, uStep: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
  const last = pass(develop, { uRoom: { value: room.texture }, uGlow: { value: glows[0].texture }, uTime: { value: 0 }, uGrain: { value: still ? 0.012 : 0.03 }, uAspect: { value: 1 }, uPart: { value: new THREE.Vector4(0, 0, 1, 1) } });
  const triangle = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const screen = new THREE.Mesh(triangle, down), flat = new THREE.Camera();
  screen.frustumCulled = false;
  const paint = (material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { screen.material = material; renderer.setRenderTarget(to); renderer.render(screen, flat); };
  return {
    size(w: number, h: number) {
      room.setSize(w, h);
      glows.forEach((g, i) => g.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))));
    },
    /** Makes the programs, so the first picture doesn't stall. */
    ready() {
      const before = renderer.getRenderTarget(), made = ([[down, glows[0]], [up, glows[0]], [last, null]] as const).map(([m, to]) => { const one = new THREE.Mesh(triangle, m); renderer.setRenderTarget(to); return renderer.compileAsync(one, flat); });
      renderer.setRenderTarget(before);
      return Promise.all(made);
    },
    /** Draws a room onto the screen. It leaves `autoClear` off. */
    draw(scene: THREE.Scene, camera: THREE.PerspectiveCamera, time: number) {
      renderer.setRenderTarget(room);
      renderer.render(scene, camera);
      renderer.autoClear = false;
      let from: THREE.WebGLRenderTarget = room;
      for (const [i, to] of glows.entries()) { down.uniforms.uFrom.value = from.texture; down.uniforms.uStep.value.set(1 / from.width, 1 / from.height).multiplyScalar(i ? 2 : 1); down.uniforms.uFirst.value = i ? 0 : 1; paint(down, to); from = to; }
      for (let i = steps - 1; i > 0; i--) { up.uniforms.uFrom.value = glows[i].texture; up.uniforms.uStep.value.set(1 / glows[i].width, 1 / glows[i].height); paint(up, glows[i - 1]); }
      last.uniforms.uTime.value = still ? 0 : time;
      const { fullWidth: w, fullHeight: h, offsetX: x, offsetY: y, width, height } = camera.view!;
      last.uniforms.uAspect.value = w / h;
      last.uniforms.uPart.value.set(x / w, 1 - (y + height) / h, width / w, height / h);
      paint(last, null);
    },
    dispose() { room.dispose(); for (const o of [...glows, down, up, last, triangle]) o.dispose(); },
  };
}
