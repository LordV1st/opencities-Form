import { CLASS_STEP, DEPTHS, FLOOD_COLORS, FLOOD_SIZE, LIFT_STEP, TYPICAL } from "./flood-format.mjs";
import { fog, opened, photo, sunlight } from "./shaders.ts";
import { heaven, noise } from "./water-shaders.ts";

const color = (hex: string) => `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(", ")})`;
const list = (type: string, all: (number | string)[]) => `${type}[${all.length}](${all.map((n) => (typeof n === "number" ? n.toFixed(3) : n)).join(", ")})`;

/** Between the two rains, `uNow` goes from 1 to 2, and the water of the one turns into that of the other. On the way from dry ground to the first, from 0 to 1, it comes up from the deepest spots. What it gives is a class, and the water starts at 0.5, as the maps do. */
const rising = /* glsl */ `
  uniform float uNow;
  const float SHADES = ${(255 / CLASS_STEP).toFixed(4)};
  float risen(vec2 rains) { return uNow < 1.0 ? rains.x - (1.0 - uNow) * ${(DEPTHS.length - 0.5).toFixed(1)} : mix(rains.x, rains.y, min(1.0, uNow - 1.0)); }
`;

/** Small waves that the wind pushes over still water, in three sizes. `waves` says how much there is of each, because one that is smaller than a dot of the picture has to fade. */
const ripples = /* glsl */ `
  vec3 waves;
  float lake(vec2 p) {
    float h = 0.5 * waves.x * soft2(p * 0.55 + vec2(uTime * 0.32, uTime * 0.18));
    if (waves.y > 0.0) h += 0.3 * waves.y * soft2(p * vec2(1.5, 1.1) - vec2(uTime * 0.30, -uTime * 0.42));
    if (waves.z > 0.0) h += 0.2 * waves.z * soft2(p * 3.4 + vec2(-uTime * 0.7, uTime * 0.5));
    return h;
  }
`;

export const floodVertex = /* glsl */ `
  uniform sampler2D uWhole; uniform sampler2D uLift; uniform float uReach;
  varying vec3 vPos; varying float vDist;
  ${rising}
  /** About how deep the water of a class is, in meters. */
  float deepOf(float c) {
    const float typical[${TYPICAL.length}] = ${list("float", TYPICAL)};
    c = clamp(c, 0.0, ${(TYPICAL.length - 1.001).toFixed(3)});
    return mix(typical[int(c)], typical[int(c) + 1], fract(c));
  }
  void main() {
    vec2 at = position.xz / (2.0 * uReach) + 0.5, rains = textureLod(uWhole, at, 0.0).rg * SHADES;
    // The picture has the height for the heavier rain. With less of it the surface is lower.
    float high = textureLod(uLift, at, 0.0).r * ${(255 * LIFT_STEP).toFixed(3)} * clamp(deepOf(risen(rains)) / max(0.1, deepOf(rains.y)), 0.0, 1.0);
    vPos = position + vec3(0.0, max(0.05, high), 0.0);
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const floodFragment = /* glsl */ `
  ${fog}
  ${photo}
  ${sunlight}
  ${heaven}
  ${noise}
  ${ripples}
  ${rising}
  ${opened}
  uniform sampler2D uWhole; uniform sampler2D uNear; uniform float uReach; uniform float uWide; uniform vec4 uBox;
  /** Meters for each pixel of the near picture. */
  const float PIXEL = ${FLOOD_SIZE.toFixed(1)};
  varying vec3 vPos; varying float vDist;
  /** Four looks beside each other round off the corners of the pixels. */
  vec2 soft(sampler2D from, vec2 at, vec2 by) { vec2 other = vec2(by.x, -by.y); return 0.25 * (texture2D(from, at + by).rg + texture2D(from, at - by).rg + texture2D(from, at + other).rg + texture2D(from, at - other).rg); }
  /** The span is how many meters of the ground one dot of the picture covers. */
  vec2 rainsAt(vec2 at, float span) {
    // From far away the picture of the whole map is enough, and it doesn't flicker.
    vec2 inside = min(at - uBox.xy, uBox.zw - at);
    float far = max(1.0 - smoothstep(0.0, 60.0, min(inside.x, inside.y)), smoothstep(PIXEL * 1.5, PIXEL * 2.5, span));
    vec2 rains = vec2(0.0);
    if (far > 0.0) rains += far * soft(uWhole, at / (2.0 * uReach) + 0.5, 0.5 / vec2(textureSize(uWhole, 0)));
    if (far < 1.0) rains += (1.0 - far) * soft(uNear, at / uWide, vec2(max(0.5 * PIXEL, 0.35 * span) / uWide));
    return rains * SHADES;
  }
  void main() {
    #ifdef PITS
    if (inPit(vPos.xz)) discard;
    #endif
    float c = risen(rainsAt(vPos.xz, max(length(dFdx(vPos)), length(dFdy(vPos))))), blur = clamp(fwidth(c) * 0.75, 0.03, 0.45), there = smoothstep(-blur, blur, c - 0.5);
    if (there < 0.01) discard;
    const vec3 tones[${FLOOD_COLORS.length}] = ${list("vec3", FLOOD_COLORS.map(color))};
    vec3 tone = tones[0];
    for (int k = 1; k < ${FLOOD_COLORS.length}; k++) tone = mix(tone, tones[k], smoothstep(-blur, blur, c - float(k) - 0.5));
    vec3 eye = normalize(cameraPosition - vPos);
    float seen = 1.0 - smoothstep(120.0, 700.0, vDist);
    waves = vec3(1.0, vec2(1.0 - smoothstep(30.0, 160.0, vDist)));
    vec2 slope = vec2(0.0);
    if (seen > 0.01) {
      const float e = 0.12;
      float h = lake(vPos.xz);
      slope = vec2(lake(vPos.xz + vec2(e, 0.0)) - h, lake(vPos.xz + vec2(0.0, e)) - h) / e * 0.09 * seen * (1.0 + uStorm) * sqrt(uSway);
    }
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y)), to = reflect(-eye, n);
    to.y = abs(to.y) + 0.004;
    float glance = 0.03 + 0.97 * pow(1.0 - max(dot(n, eye), 0.0), 4.2), lit = vDist < 1600.0 ? mix(unblocked(vPos + vec3(0.0, 0.4, 0.0), vec3(0.0, 1.0, 0.0)), 1.0, smoothstep(1200.0, 1600.0, vDist)) : 1.0;
    vec3 light = uGround * mix(0.72, 1.0, mix(1.0, lit, 1.0 - uStorm * 0.7));
    // The colors of the maps have to stay readable, so the sky lies over them only where someone looks along the water.
    vec3 body = mix(tone, vec3(0.62, 0.72, 0.80) * tone + vec3(0.02, 0.04, 0.07), 0.35 * seen) * light;
    body *= 1.0 + 0.35 * slope.x * seen;
    vec3 sheen = mix(body, heaven(normalize(to)), clamp(glance * 0.8, 0.0, 0.8) * (0.35 + 0.65 * seen));
    sheen += uGlare * pow(max(dot(normalize(to), normalize(uDisc)), 0.0), 70.0) * 0.5 * lit * (1.0 - uStorm) * seen;
    // The waterline.
    float rim = (1.0 - smoothstep(0.0, max(0.16, blur * 1.4), c - 0.5)) * (1.0 - smoothstep(500.0, 2500.0, vDist));
    sheen = mix(sheen, vec3(0.97, 0.99, 1.0) * light, 0.55 * rim);
    float solid = mix(0.70, 0.90, smoothstep(0.5, 4.0, c));
    gl_FragColor = vec4(haze(sheen, vDist), there * max(solid, clamp(glance * 1.3, 0.0, 1.0)));
  }
`;
