import { PART } from "./bus-shapes.ts";

const is = (part: number) => `abs(vPart - ${part.toFixed(1)}) < 0.5`;
/** Buses, poles, shelters and platforms. `aOwn` is the row of text, the paint (1 is white and red), a number of its own, and how much of it shows. */
export const busVertex = /* glsl */ `
  attribute vec3 aColor; attribute float aPart; attribute vec4 aOwn;
  varying vec3 vColor; varying vec3 vOut; varying vec3 vAt; varying vec3 vWorld; varying vec2 vUv; varying float vPart; varying vec4 vOwn; varying float vDist;
  void main() {
    vColor = aColor; vPart = aPart; vOwn = aOwn; vUv = uv; vAt = position;
    vec4 world = instanceMatrix * vec4(position, 1.0);
    vWorld = world.xyz; vOut = mat3(instanceMatrix) * normal;
    vec4 mv = modelViewMatrix * world;
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
export const busFragment = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uNight, uStorm, uSnow, uFar; uniform sampler2D uText; uniform vec2 uGrid;
  varying vec3 vColor; varying vec3 vOut; varying vec3 vAt; varying vec3 vWorld; varying vec2 vUv; varying float vPart; varying vec4 vOwn; varying float vDist;
  vec3 textAt() { return texture2D(uText, (vec2(mod(vOwn.x, uGrid.x), uGrid.y - 1.0 - floor(vOwn.x / uGrid.x)) + clamp(vUv, 0.004, 0.996)) / uGrid).rgb; }
  void main() {
    if (vOwn.w < 0.99 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > vOwn.w) discard;
    vec3 n = normalize(vOut), toEye = normalize(cameraPosition - vWorld), c = vColor;
    if (dot(n, toEye) < 0.0) n = -n;
    vec3 light = uShade * 0.8 + uBeam * 0.4 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    if (${is(PART.paint)}) {
      // Red from the front to the middle, cut at a slant, as on the buses of this region.
      if (vOwn.y > 0.5 && vAt.y < 2.64 && vAt.z > 1.35 - (vAt.y - 0.4) * 0.75) c = vec3(0.80, 0.09, 0.11);
    } else if (${is(PART.paving)}) {
      vec2 p = vWorld.xz * vec2(5.0, 10.0); p.x += 0.5 * mod(floor(p.y), 2.0);
      vec2 g = abs(fract(p) - 0.5), id = floor(p);
      float near = 1.0 - smoothstep(14.0, 45.0, vDist);
      c *= 1.0 - 0.16 * near * step(0.44, max(g.x, g.y * 0.94)) + 0.07 * near * (fract(sin(dot(id, vec2(41.3, 289.1))) * 921.7) - 0.5);
    }
    // The lamps of the street after dark.
    c *= light + uNight * vec3(0.22, 0.17, 0.10);
    if (${is(PART.glass)}) {
      float glance = pow(1.0 - abs(dot(n, toEye)), 3.0);
      c = c * 0.75 + mix(uHorizon, uShade, 0.35) * (0.10 + 0.55 * glance) * (1.0 - 0.6 * uNight);
      // Lit inside after dark, with the backs of the seats in front of the light.
      float seat = step(vAt.y, 1.72) * step(0.24, fract(vAt.z * 1.25)) * step(0.5, abs(n.x));
      c = mix(c, vec3(1.0, 0.90, 0.70) * (0.92 - 0.5 * seat), uNight * 0.85);
    } else if (${is(PART.front)}) c = mix(c, vec3(1.0, 0.96, 0.86), max(uNight, 0.35));
    else if (${is(PART.back)}) c = mix(c, vec3(0.92, 0.12, 0.07), uNight * 0.9);
    else if (${is(PART.lamp)}) c = mix(c, vec3(1.0, 0.94, 0.78), uNight);
    else if (${is(PART.display)}) c = mix(vec3(0.03), textAt(), 1.0 - smoothstep(90.0, 260.0, vDist) * 0.5);
    else if (${is(PART.sign)}) {
      float r = length(vUv);
      if (r > 1.0) discard;
      vec2 h = abs(vUv);
      bool green = r > 0.84 || (h.y < 0.56 && h.x < 0.42 && (h.x > 0.23 || h.y < 0.10));
      // It reflects headlights, so it stays easy to see at night.
      c = (green ? vec3(0.05, 0.46, 0.25) : vec3(0.98, 0.82, 0.10)) * max(light, vec3(0.45));
    } else if (${is(PART.text)} && vOwn.x > -0.5) c = textAt() * max(light, vec3(0.5) * uNight);
    c = mix(c, vec3(0.90, 0.92, 0.95) * light, uSnow * 0.8 * smoothstep(0.6, 0.9, n.y) * step(0.01, vAt.y));
    gl_FragColor = vec4(mix(c, uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, vDist)), 1.0);
  }`;

/** Panes that let the street through. */
export const paneFragment = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uNight, uFar;
  varying vec3 vColor; varying vec3 vOut; varying vec3 vWorld; varying float vDist;
  void main() {
    vec3 n = normalize(vOut), toEye = normalize(cameraPosition - vWorld);
    float glance = pow(1.0 - abs(dot(n, toEye)), 3.0);
    vec3 c = mix(vColor * uShade, vec3(1.0, 0.92, 0.74), uNight * 0.35);
    gl_FragColor = vec4(mix(c, uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, vDist)), 0.20 + 0.45 * glance);
  }`;

/** A soft shadow under a bus, and the light in front of it and under a shelter after dark. */
export const poolVertex = /* glsl */ `
  attribute vec4 aOwn; varying vec2 vUv; varying vec4 vOwn; varying float vDist;
  void main() { vUv = uv; vOwn = aOwn; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
export const shadowFragment = /* glsl */ `
  uniform float uFar, uNight; varying vec2 vUv; varying vec4 vOwn; varying float vDist;
  void main() { vec2 e = smoothstep(vec2(0.0), vec2(0.28, 0.10), 0.5 - abs(vUv - 0.5)); gl_FragColor = vec4(0.05, 0.06, 0.08, 0.55 * e.x * e.y * vOwn.w * (1.0 - 0.4 * uNight) * (1.0 - smoothstep(uFar * 0.3, uFar, vDist))); }`;
export const beamFragment = /* glsl */ `
  uniform float uFar, uNight; varying vec2 vUv; varying vec4 vOwn; varying float vDist;
  void main() { float far = vUv.y, side = abs(vUv.x - 0.5) * 2.0 / (0.35 + 0.65 * far); gl_FragColor = vec4(vec3(1.0, 0.92, 0.72) * uNight * 0.42 * vOwn.w * smoothstep(1.0, 0.2, side) * smoothstep(0.0, 0.12, far) * pow(1.0 - far, 1.4) * (1.0 - smoothstep(uFar * 0.3, uFar, vDist)), 1.0); }`;

/** The round sign that marks a stop on the map. It keeps its size on the screen and shrinks with distance. */
export const markVertex = /* glsl */ `
  attribute float aBig; uniform float uDense, uShow; varying float vShow; varying float vBig;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = -mv.z;
    vBig = aBig; vShow = uShow * smoothstep(3200.0 + 2400.0 * aBig, 2200.0 + 2000.0 * aBig, d);
    gl_Position = projectionMatrix * mv; gl_PointSize = uDense * (1.0 + 0.45 * aBig) * mix(23.0, 9.0, smoothstep(250.0, 2600.0, d));
    if (vShow < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
export const markFragment = /* glsl */ `
  varying float vShow; varying float vBig;
  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0; float r = length(p);
    if (r > 1.0) discard;
    vec2 h = abs(p);
    float green = max(smoothstep(0.76, 0.82, r), step(h.y, 0.54) * step(h.x, 0.42) * max(step(0.20, h.x), step(h.y, 0.11)));
    gl_FragColor = vec4(mix(vec3(0.99, 0.84, 0.13), vec3(0.03, 0.44, 0.24), green), vShow * (1.0 - smoothstep(0.93, 1.0, r)));
  }`;

/** The way a line drives, as wide on the screen from everywhere, with a gentle pulse in the direction the buses go. */
export const lineVertex = /* glsl */ `
  attribute vec2 aSide; attribute float aAlong; attribute vec3 aColor; uniform float uScale, uDense, uWide; varying float vAlong; varying vec3 vColor; varying float vEdge; varying float vDist;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float wide = max(1.1, uWide * uDense * max(1.0, -mv.z) / uScale);
    vAlong = aAlong; vColor = aColor; vEdge = sign(aSide.x + aSide.y * 0.37); vDist = -mv.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(aSide.x, 0.0, aSide.y) * wide, 1.0);
  }`;
export const lineFragment = /* glsl */ `
  uniform float uTime, uSee; varying float vAlong; varying vec3 vColor; varying float vDist;
  void main() {
    float every = clamp(vDist * 0.16, 40.0, 400.0), wave = fract(vAlong / every - uTime * 0.45);
    gl_FragColor = vec4(mix(vColor, vec3(1.0), 0.55 * smoothstep(0.78, 0.97, wave) * step(wave, 0.985)), uSee);
  }`;
