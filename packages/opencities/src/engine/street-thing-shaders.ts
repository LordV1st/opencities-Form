import { isPart as is } from "./bus-shapes.ts";
import { PART } from "./street-thing-shapes.ts";

/** `aOwn` holds how tall a post is, and whether a bollard is red and white. For a sign it holds the cells of its front and back, and its size in meters. Thin posts never get thinner than most of a pixel, so they don't flicker from far away. */
const spot = /* glsl */ `
  attribute vec3 aColor; attribute float aPart, aLift; attribute vec4 aOwn; uniform float uPixel;
  vec3 placed(out vec3 foot) {
    vec3 p = position;
    #ifdef SIGN
      p.xy *= aOwn.zw;
    #else
      p.y += aLift * max(0.0, aOwn.x - 1.0);
    #endif
    foot = instanceMatrix[3].xyz;
    vec3 world = (instanceMatrix * vec4(p, 1.0)).xyz;
    #ifdef POST
      world += mat3(instanceMatrix) * vec3(normal.x, 0.0, normal.z) * clamp(length(world - cameraPosition) * uPixel * 0.42 - 0.03, 0.0, 0.16);
    #endif
    return world;
  }`;
export const thingVertex = /* glsl */ `
  ${spot}
  varying vec3 vColor, vOut, vAt, vWorld; varying vec2 vUv; varying float vPart, vDist; varying vec4 vOwn;
  void main() {
    vec3 foot; vWorld = placed(foot); vColor = aColor; vPart = aPart; vOwn = aOwn; vUv = uv; vAt = vWorld - foot; vOut = mat3(instanceMatrix) * normal;
    vec4 mv = viewMatrix * vec4(vWorld, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
/** Which part of the sheet a sign shows, and nothing outside its shape. */
const sheet = /* glsl */ `
  uniform sampler2D uFaces; uniform vec2 uGrid;
  vec4 faceAt(float own, vec2 at) { float cell = floor(own + 0.5); return texture2D(uFaces, (vec2(mod(cell, uGrid.x), uGrid.y - 1.0 - floor(cell / uGrid.x)) + clamp(at, 0.006, 0.994)) / uGrid); }`;
/** How much of a spot the bars of a steel mat cover: upright ones every 5 cm, and level ones every 20 cm. Farther away they blend into a thin veil, and then only the posts are left, as someone sees it. */
const mat = /* glsl */ `
  float bars(float at, float apart, float wide) { float soft = max(fwidth(at), 0.0004), off = abs(fract(at / apart) - 0.5) * apart; return min(1.0, wide / soft) * (1.0 - smoothstep(max(wide, soft) * 0.5, max(wide, soft) * 0.5 + soft, off)); }
  // A pattern of 16 steps without clumps, so the veil doesn't look like dust.
  float evenly(vec2 at) { vec2 a = mod(floor(at), 2.0), b = mod(floor(at / 2.0), 2.0); return (4.0 * (2.0 * abs(a.x - a.y) + a.y) + 2.0 * abs(b.x - b.y) + b.y + 0.5) / 16.0; }
  float matAt(vec2 uv, vec4 own) {
    vec2 at = uv * own.yz;
    #ifdef STRANDS
      // Four level wires, the highest one just under the tip of the stakes.
      return bars(at.y - 0.1, own.z * 0.25, 0.007) * (1.0 - smoothstep(0.03, 0.12, fwidth(at.y)));
    #else
      float up = bars(at.x, 0.05, 0.006), level = bars(at.y, 0.2, 0.012); return max(max(up, level), 0.17 * smoothstep(0.008, 0.03, fwidth(at.x))) * (1.0 - smoothstep(0.03, 0.09, fwidth(at.x)));
    #endif
  }`;
export const thingFragment = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uNight, uStorm, uSnow, uFar, uEnd;
  varying vec3 vColor, vOut, vAt, vWorld; varying vec2 vUv; varying float vPart, vDist; varying vec4 vOwn;
  ${sheet} ${mat}
  void main() {
    // Things at the edge of what is drawn come and go grain by grain.
    float left = 1.0 - smoothstep(uEnd * 0.86, uEnd, length(vWorld - cameraPosition));
    if (left < 0.99 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > left) discard;
    #ifdef WIRES
      if (evenly(gl_FragCoord.xy) >= matAt(vUv, vOwn)) discard;
    #endif
    vec3 n = normalize(vOut), toEye = normalize(cameraPosition - vWorld), c = vColor;
    bool front = dot(n, toEye) > 0.0;
    if (!front) n = -n;
    vec3 light = uShade * 0.8 + uBeam * 0.4 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    #ifdef STONES
      // Rough stones in level courses, each with a tone of its own. From farther away they blend into one color.
      if (abs(n.y) < 0.5) {
        vec2 at = vec2(dot(vWorld.xz, normalize(vec2(-n.z, n.x))), vWorld.y); at += sin(at.yx * vec2(5.3, 3.1)) * vec2(0.03, 0.02); float high = 0.115, row = mod(floor(at.y / high), 289.0), own = fract(sin(row * 12.9898) * 43758.5453), wide = 0.2 + 0.34 * own;
        vec2 cell = vec2(at.x / wide + own * 7.0, at.y / high), off = (0.5 - abs(fract(cell) - 0.5)) * vec2(wide, high);
        float soft = fwidth(at.x) + fwidth(at.y), tone = fract(sin(dot(vec2(mod(floor(cell.x), 289.0), row), vec2(12.9898, 78.233))) * 43758.5453), joint = 1.0 - smoothstep(0.004, 0.014 + soft, min(off.x, off.y));
        c *= mix(vec3(1.0), mix(vec3(0.80, 0.82, 0.86), vec3(1.16, 1.15, 1.12), tone) * (1.0 - 0.24 * joint), 1.0 - smoothstep(0.04, 0.14, soft));
      }
    #endif
    #ifdef SIGN
      vec4 t = faceAt(vOwn.x, vUv);
      if (!front && vOwn.y > -0.5) t = faceAt(vOwn.y, vec2(1.0 - vUv.x, vUv.y));
      if (t.a < 0.5) discard;
      c = t.rgb / t.a;
      if (!front && vOwn.y < -0.5) c = vec3(0.50, 0.53, 0.54);
      // It throws back the light of cars and lamps, so it stays easy to read at night.
      else light = max(light, vec3(0.42) * uNight);
    #else
      if (${is(PART.stripes)}) c = vOwn.y > 0.5 ? (fract(vAt.y * 2.6) < 0.5 ? vec3(0.76, 0.10, 0.09) : vec3(0.93)) : vec3(0.54, 0.57, 0.58);
      // Less sky reaches the foot of a thing, and what looks down.
      light *= mix(0.72, 1.0, smoothstep(0.0, 0.35, vAt.y)) * (0.86 + 0.14 * n.y);
    #endif
    c *= light + uNight * vec3(0.10, 0.075, 0.045);
    // Clear glass: the light source shows in its upper half, and its edges mirror the sky.
    if (${is(PART.glass)}) c = mix(mix(uHorizon * vec3(0.80, 0.84, 0.88), vec3(0.97, 0.96, 0.92) * max(light.g, uNight), smoothstep(0.35, 0.6, vUv.y) * smoothstep(0.35, 0.75, dot(n, toEye))), uHorizon * light, 0.45 * pow(1.0 - max(dot(n, toEye), 0.0), 2.0));
    if (${is(PART.lamp)} || ${is(PART.glass)}) c = mix(c, vec3(1.0, 0.90, 0.68), uNight);
    c = mix(c, vec3(0.90, 0.92, 0.95) * light, uSnow * 0.8 * smoothstep(0.6, 0.9, n.y) * step(0.05, vAt.y));
    gl_FragColor = vec4(mix(c, uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, vDist)), 1.0);
  }`;

/** Lays a spot of a thing on the ground along the sunlight. The ground is level around such a small one, `low` above the map's zero. `show` draws a spot that is on the ground already. */
export const laid = /* glsl */ `
  uniform vec3 uSun; varying float vDist;
  void show(vec3 p) {
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDist = length(mv.xyz); gl_Position = projectionMatrix * mv;
    // Drawn as if a little nearer, so that bumps in the ground don't cover it.
    vec4 nearer = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.12, 0.7 / max(1.0, vDist))), 1.0);
    if (nearer.w > 0.0) gl_Position.z = nearer.z / nearer.w * gl_Position.w;
  }
  void lay(vec3 p, float low) { p -= uSun * (max(0.0, p.y - low) / max(0.12, uSun.y)); show(vec3(p.x, low + 0.04, p.z)); }`;
/** The color of such a shadow, the same for everything beside a street, because they share one stencil. */
export const shaded = /* glsl */ `
  uniform float uStorm, uDark, uEnd; uniform vec3 uGround; varying float vDist;
  vec4 shaded() { return vec4(vec3(0.13, 0.16, 0.24) * uGround, uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(uEnd * 0.4, uEnd * 0.8, vDist))); }`;
export const thingShadowVertex = /* glsl */ `
  ${spot} ${laid}
  varying vec2 vUv; varying vec4 vOwn;
  attribute vec4 aFoot; // how high the ground is there, and for a panel how much it climbs in each meter: along it, and aside of it on both of its sides
  void main() {
    vec3 foot, p = placed(foot); vUv = uv; vOwn = aOwn;
    #ifdef PANEL
      // A wall on a bank throws its shadow down the bank. On level ground it would hang in the air there.
      vec2 way = normalize(instanceMatrix[0].xz), aside = vec2(-way.y, way.x), climb = way * aFoot.y + aside * (dot(uSun.xz, aside) < 0.0 ? aFoot.z : aFoot.w);
      p -= uSun * (max(0.0, p.y - aFoot.x - dot(climb, p.xz - foot.xz)) / max(0.12, uSun.y - dot(climb, uSun.xz)));
      show(vec3(p.x, aFoot.x + dot(climb, p.xz - foot.xz) + 0.04, p.z));
    #else
      lay(p, aFoot.x);
    #endif
  }`;
export const thingShadowFragment = /* glsl */ `
  ${shaded}
  varying vec2 vUv; varying vec4 vOwn;
  ${sheet} ${mat}
  void main() {
    #ifdef WIRES
      if (evenly(gl_FragCoord.xy) >= matAt(vUv, vOwn)) discard;
    #endif
    #ifdef SIGN
      if (faceAt(vOwn.x, vUv).a < 0.5) discard;
    #endif
    gl_FragColor = shaded();
  }`;
