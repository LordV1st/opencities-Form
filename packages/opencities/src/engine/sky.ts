import * as THREE from "three";
import { effectsOf, type Effects } from "./air.ts";
import type { Hour } from "./light.ts";

/** The picture of the sky in a direction: its color, and how much of what is behind the clouds shines through them. */
export const painted = /* glsl */ `
  uniform sampler2D uDome, uNextDome;
  uniform float uBlend, uDrawn;
  vec4 painted(vec3 d) {
    vec2 at = vec2(atan(d.z, d.x) * .15915494 + .5, sqrt(asin(clamp(d.y, 0., 1.)) * .63661977));
    return mix(textureLod(uDome, at, 0.), textureLod(uNextDome, at, 0.), uBlend);
  }`;

export const dome = /* glsl */ `
  ${painted}
  uniform float uPlain, uReal;
  uniform mat3 uEquator;
  vec3 film(vec3 x) {
    vec3 c = clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.);
    return mix(12.92 * c, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  }
  float grain(vec2 p) {
    vec3 q = fract(p.xyx * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float mist(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f *= f * (3. - 2. * f);
    return mix(mix(grain(i), grain(i + vec2(1, 0)), f.x),
               mix(grain(i + vec2(0, 1)), grain(i + 1.), f.x), f.y);
  }
  vec3 drawnSky(vec3 d, vec3 gradient, vec3 stars, float sun, float dusk) {
    vec4 sky = painted(d);
    float veil = sky.a;
    if (sun > .9) {
      float a = degrees(acos(min(sun, 1.)));
      float disc = 1. - smoothstep(.34, .42, a);
      float halo = .04 / (a * a + .5) * (1. - smoothstep(5., 30., a));
      sky.rgb += uGlare * (1. - uNight) * 100. * veil * (disc + halo);
    }
    vec3 c = mix(gradient, film(sky.rgb * .74), .84);
    if (dusk > 0.) {
      vec3 p = uEquator * d;
      float band = exp(-9. * abs(dot(p, vec3(-.867666, -.198076, .455984))));
      vec2 q = (p.xy + p.z * vec2(.4, .8)) * 11.;
      float m = .55 * mist(q) + .3 * mist(q * 2.) + .15 * mist(q * 4.);
      c += (stars + vec3(.55, .6, .8) * band * m * m * .22 * dusk * smoothstep(.04, .28, d.y)) * veil;
      c += uGlare * pow(sun, 180.) * .45 * veil;
      c = mix(c, vec3(.93, .94, .90), smoothstep(.99972, .9998, sun) * dusk * veil * (1. - uReal));
    }
    return c;
  }
  /** Puts the drawn sky over c, which has only the colors of the gradient, or what storm left of it. */
  vec3 clouded(vec3 c, vec3 d, vec3 gradient, vec3 stars, float sun, float dusk, float storm) {
    float drawn = uDrawn * (1. - storm * uPlain);
    return drawn > 0. ? mix(c, mix(gradient, drawnSky(d, gradient, stars, sun, dusk), smoothstep(.0, .055, d.y)), drawn) : c;
  }
`;

/** Width in meters of the repeating slice through the low clouds. */
export const CLOUD_SPAN = 16384;

export function skyUniforms() {
  return {
    /** Density in the low clouds, the offset to look it up at, the threshold for cloud and the most light it can take. */
    uCloudMap: { value: null as THREE.Texture | null }, uCloudShade: { value: new THREE.Vector4(0, 0, 0, 0) },
    uDome: { value: null as THREE.Texture | null }, uNextDome: { value: null as THREE.Texture | null },
    uBlend: { value: 0 }, uDrawn: { value: 0 },
    uEquator: { value: new THREE.Matrix3() },
    /** 1 once the page has brought the real stars and the real moon, see firmament.ts. Until then the sky has some of its own. */
    uReal: { value: 0 },
    /** How much bad weather empties the sky, instead of filling it with clouds. */
    uPlain: { value: 1 },
  };
}

/** Only the main view paints the dome. Adjacent cities borrow its uniforms. */
export function skyPictures() {
  const uniforms = skyUniforms();
  let hour: Hour | undefined, started = false, closed = false, weather = effectsOf(null);
  let pictures: ReturnType<typeof import("./heaven.ts").heaven> | undefined;
  function reset() {
    pictures?.dispose();
    pictures = undefined;
    started = false;
    uniforms.uCloudMap.value = null;
    uniforms.uCloudShade.value.set(0, 0, 0, 0);
    uniforms.uDrawn.value = 0;
    uniforms.uDome.value = uniforms.uNextDome.value = null;
  }
  return {
    uniforms,
    set(next: Hour) { hour = next; },
    /** Fills the sky with as much cloud as there really is, and lets the wind move it. */
    air(next: Effects) { weather = next; uniforms.uPlain.value = next.plain; },
    update(renderer: THREE.WebGLRenderer, dt: number, latitude: number, still: boolean, wake: () => void, flow = dt) {
      if (pictures) return pictures.update(hour, dt, latitude, weather, flow);
      if (started || closed) return;
      started = true;
      if (!renderer.extensions.has("EXT_color_buffer_float") && !renderer.extensions.has("EXT_color_buffer_half_float")) return;
      renderer.domElement.addEventListener("webglcontextrestored", reset);
      void import("./heaven.ts").then(({ heaven }) => {
        if (closed || pictures) return;
        pictures = heaven(renderer, uniforms, still, wake);
      }).catch((error) => console.warn("Could not load the sky; keeping the gradient.", error));
    },
    dispose(renderer: THREE.WebGLRenderer) {
      closed = true;
      renderer.domElement.removeEventListener("webglcontextrestored", reset);
      reset();
    },
  };
}
