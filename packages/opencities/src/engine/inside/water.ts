import * as THREE from "three";

/** What a meter of deep sea water takes out of the light, for red, green and blue. Red goes first, so whatever is far away looks blue-green, also in the light of a lamp. */
const TAKES = [0.30, 0.080, 0.070] as const;
/** At how many spots along a line of sight the light in the water is added up. */
const STEPS = { small: 7, large: 14 };
/** How many flakes drift around the eye, and how large the box is that they fill, in meters. */
const FLAKES = { small: 1800, large: 5200 }, BOX = 6;
/** How bright a flake is in the light of the lamp. */
const PALE = 0.34;

/**
 * Light in dark water. One lamp shines, and three things happen to its light: it gets weaker and bluer on the way out and back, it lights up the water itself, and it falls on flakes that sink.
 * The way red goes first, and the drifting flakes, follow "Great White" by Mike Higgins (MIT, github.com/alaric-visi/great-white). The light along the beam is worked out here.
 */
export function waterOf({ small }: { small: boolean }) {
  const u = <T>(value: T) => ({ value });
  const uniforms = {
    uTime: u(0), uTakes: u(new THREE.Vector3(...TAKES)),
    /** Where the lamp is, where it shines, the cosines of the edge and the full light of its cone, and how strong it is. */
    uLamp: u(new THREE.Vector3()), uLampWay: u(new THREE.Vector3(0, 0, -1)), uLampCone: u(new THREE.Vector2(0.8, 0.95)), uLampLight: u(new THREE.Color()),
    /** How much of the light the water throws back in each meter, and what is left of the day above and below. */
    uHaze: u(new THREE.Vector3(0.0021, 0.0030, 0.0034)), uAbove: u(new THREE.Color()), uBelow: u(new THREE.Color()),
    /** Pixels for something one meter wide, one meter away. */ uScale: u(900), uNoise: u(noiseOf(128)),
  };
  /** The same for every material under water. */
  const glsl = /* glsl */ `
    uniform float uTime; uniform vec3 uTakes, uLamp, uLampWay, uLampLight, uHaze, uAbove, uBelow; uniform vec2 uLampCone; uniform sampler2D uNoise;
    float cone(vec3 p) { vec3 d = p - uLamp; return smoothstep(uLampCone.x, uLampCone.y, dot(d / max(length(d), 0.02), uLampWay)); }
    vec3 dusk(vec3 way) { float h = way.y * 0.5 + 0.5; return mix(uBelow, uAbove, h * h * h); }
    float grainAt(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    // The light of the lamp that the water itself throws back, from the eye to something so far away. The spots along the way lie closest where the lamp is nearest, and there its light grows with the square, so each spot counts the same.
    vec3 beam(vec3 from, vec3 way, float far) {
      vec3 d = uLamp - from;
      float mid = dot(d, way), off = max(length(d - way * mid), 0.10), a = atan(-mid / off), step_ = (atan((far - mid) / off) - a) / float(BEAM_STEPS), first = grainAt(gl_FragCoord.xy + fract(uTime) * 61.0);
      vec3 sum = vec3(0.0);
      for (int i = 0; i < BEAM_STEPS; i++) {
        float t = mid + off * tan(a + (float(i) + first) * step_);
        vec3 p = from + way * t;
        // Clouds of fine mud drift through.
        float mud = 0.55 + 0.9 * texture2D(uNoise, p.xz * 0.11 + vec2(p.y * 0.13, uTime * 0.004)).r * texture2D(uNoise, p.xy * 0.23 - vec2(uTime * 0.006, p.z * 0.17)).g * 2.0;
        sum += cone(p) * mud * exp(-(t + length(p - uLamp)) * uTakes);
      }
      return sum * uLampLight * uHaze * step_ / off;
    }
    // What is left of a color after its way to the eye, which also loses what fine mud throws aside, and what the water adds.
    vec3 through(vec3 color, vec3 at) {
      vec3 way = at - cameraPosition; float far = length(way); way /= far;
      return color * exp(-far * (uTakes + 0.09)) + beam(cameraPosition, way, far) + dusk(way) * (1.0 - exp(-far * 0.35));
    }`;
  const defines = { BEAM_STEPS: STEPS[small ? "small" : "large"] };

  const backdrop = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.ShaderMaterial({
    defines, uniforms, side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }",
    fragmentShader: `varying vec3 vWay; ${glsl} void main() { vec3 way = normalize(vWay); gl_FragColor = vec4(beam(cameraPosition, way, 30.0) + dusk(way), 1.0); }`,
  }));
  // It comes after everything else, so nothing behind a shark is worked out twice.
  backdrop.frustumCulled = false; backdrop.renderOrder = 1;

  return {
    uniforms, glsl, backdrop,
    /** Puts one of three's materials under water. */
    wet<T extends THREE.MeshStandardMaterial>(material: T, { key, more = {}, vertex = "", bend = "", fragment = "", paint = "#include <map_fragment>", skin = "", shine = "" }: Wet): T {
      material.defines = { ...material.defines, ...defines };
      material.customProgramCacheKey = () => `wet-${key}-${small}`;
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms, more);
        shader.vertexShader = swapped(shader.vertexShader, [
          ["#include <common>", `#include <common>\nvarying vec3 vAt, vRest;\n${vertex}`],
          ["#include <beginnormal_vertex>", `vec3 p = position, objectNormal = normal;\n#ifdef USE_TANGENT\nvec3 objectTangent = tangent.xyz;\n#endif\nvRest = position;\n${bend}`],
          ["#include <begin_vertex>", "vec3 transformed = p;"],
          ["#include <project_vertex>", "#include <project_vertex>\nvec4 inWorld = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\ninWorld = instanceMatrix * inWorld;\n#endif\nvAt = (modelMatrix * inWorld).xyz;"],
        ]);
        shader.fragmentShader = swapped(shader.fragmentShader, [
          ["void main() {", `varying vec3 vAt, vRest;\n${glsl}\n${fragment}\nvoid main() {`],
          ["#include <map_fragment>", paint],
          ["#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${skin}`],
          ["#include <lights_fragment_end>", `#include <lights_fragment_end>\nvec3 left_ = exp(-distance(vAt, uLamp) * uTakes);\nreflectedLight.directDiffuse *= left_; reflectedLight.directSpecular *= left_;\n${shine}`],
          ["#include <opaque_fragment>", "outgoingLight = through(outgoingLight, vAt);\n#include <opaque_fragment>"],
        ]);
      };
      return material;
    },
    /** Marine snow: flakes of what has died far above, which sink for weeks. They fill a box around the eye, and whoever leaves it on one side comes back on the other. */
    snow() {
      const many = FLAKES[small ? "small" : "large"], at = new Float32Array(many * 3), kind = new Float32Array(many * 2);
      for (let i = 0; i < many; i++) { at.set([Math.random() * BOX, Math.random() * BOX, Math.random() * BOX], i * 3); kind.set([0.0006 + 0.0030 * Math.random() ** 4, Math.random()], i * 2); }
      const flakes = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(at, 3)).setAttribute("aKind", new THREE.BufferAttribute(kind, 2)), new THREE.ShaderMaterial({
        uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        vertexShader: /* glsl */ `
          attribute vec2 aKind; uniform float uScale; uniform vec3 uTakes, uLamp, uLampWay, uLampLight; uniform vec2 uLampCone; uniform float uTime; varying vec3 vLight; varying float vSeed, vSoft;
          void main() {
            float n = aKind.y * 6.28;
            vec3 p = position + vec3(uTime * 0.018 + sin(uTime * 0.21 + n) * 0.05, -uTime * (0.006 + 0.010 * aKind.y), cos(uTime * 0.17 + n * 3.0) * 0.05);
            p = mod(p - cameraPosition, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)} + cameraPosition;
            vec4 seen = viewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * seen;
            vec3 d = p - uLamp; float l = length(d), far = max(-seen.z, 0.05), lit = smoothstep(uLampCone.x, uLampCone.y, dot(d / l, uLampWay));
            // Close to the glass a flake is a soft disk, because the eye looks past it.
            float wide = aKind.x * 2.0 * uScale / far, soft = 0.0022 * uScale * max(1.0 / far - 1.0 / 1.2, 0.0), size = wide + soft;
            gl_PointSize = clamp(size, 1.6, 90.0);
            vSoft = clamp(soft / size, 0.0, 1.0); vSeed = aKind.y * 91.0;
            float part = min(1.0, wide / gl_PointSize);
            vLight = min(vec3(1.5), uLampLight * lit * ${PALE.toFixed(2)} / (l * l + 0.12)) * exp(-(l + length(seen.xyz)) * uTakes) * part * smoothstep(0.10, 0.35, far) * smoothstep(${(BOX / 2).toFixed(1)}, ${(BOX / 2 - 0.8).toFixed(1)}, max(max(abs(p.x - cameraPosition.x), abs(p.y - cameraPosition.y)), abs(p.z - cameraPosition.z)));
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vLight; varying float vSeed, vSoft;
          void main() {
            vec2 p = gl_PointCoord * 2.0 - 1.0; float a = atan(p.y, p.x), r = length(p);
            // Frayed, and each one in another way.
            float edge = mix(0.62 + 0.20 * sin(a * 3.0 + vSeed) + 0.14 * sin(a * 7.0 - vSeed * 2.0), 0.92, vSoft);
            float much = mix(smoothstep(edge, edge * 0.2, r), smoothstep(edge, edge * 0.82, r) * 0.55, vSoft);
            if (much < 0.004) discard;
            gl_FragColor = vec4(vLight * much, 1.0);
          }`,
      }));
      flakes.frustumCulled = false; flakes.renderOrder = 5;
      flakes.onBeforeRender = (renderer, _, camera) => { uniforms.uScale.value = camera.projectionMatrix.elements[5] * (renderer.getRenderTarget()?.height ?? renderer.domElement.height) / 2; };
      return flakes;
    },
  };
}
export type Water = ReturnType<typeof waterOf>;
/** What is special about a material under water. `bend` moves `p` and `objectNormal` in the vertex shader, `paint` sets `diffuseColor`, `skin` may change `normal` and `roughnessFactor`, and `shine` adds to `totalEmissiveRadiance`, which the lamp doesn't light. */
export type Wet = { /** Names the program. */ key: string; more?: Record<string, THREE.IUniform>; vertex?: string; bend?: string; fragment?: string; paint?: string; skin?: string; shine?: string };

/** Changes some places of a shader, and says so when three has moved one of them. */
export function swapped(shader: string, places: [string, string][]) {
  for (const [from, to] of places) { if (!shader.includes(from)) throw new Error(`The shader has no ${from}`); shader = shader.replace(from, () => to); }
  return shader;
}

/** Soft noise that repeats: two kinds of clouds, and how the first one slopes. */
function noiseOf(size: number) {
  const cloud = (cells: number) => { const spots = Array.from({ length: cells * cells }, () => Math.random()), smooth = (t: number) => t * t * (3 - 2 * t); return (x: number, y: number) => { const i = Math.floor(x * cells), j = Math.floor(y * cells), s = smooth(x * cells - i), t = smooth(y * cells - j), at = (a: number, b: number) => spots[((b + cells) % cells) * cells + ((a + cells) % cells)]; return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t; }; };
  const layers = () => { const all = [4, 8, 16, 32].map(cloud); return (x: number, y: number) => all.reduce((sum, one, i) => sum + one(x, y) / 2 ** (i + 1), 0) / 0.9375; }, first = layers(), second = layers(), data = new Uint8Array(size * size * 4), step = 1 / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [s, t] = [x / size, y / size], byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
    data.set([byte(first(s, t)), byte(second(s, t)), byte(0.5 + (first((s + step) % 1, t) - first(s, t)) * 4), byte(0.5 + (first(s, (t + step) % 1) - first(s, t)) * 4)], (y * size + x) * 4);
  }
  return Object.assign(new THREE.DataTexture(data, size, size), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
}
