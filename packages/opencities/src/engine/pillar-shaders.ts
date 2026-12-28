/** Where the number of a pillar stands: how high it starts over the ground, unless the pillar is too short for that, how tall its digits are for the width of the pillar, and how wide each is for its height. */
const FOOT = 0.95, DIGIT = 0.72, NARROW = 0.62;

/** A pillar. The matrix holds its size, `aColor` its color, `aMarked` 1 when it is marked, and `aNumber` what it has written on it, or -1. */
export const pillarVertex = /* glsl */ `
  attribute vec3 aColor; attribute float aMarked; attribute float aNumber;
  varying vec3 vOut; varying vec3 vWorld; varying vec3 vFace; varying float vDist; flat varying vec3 vColor; flat varying vec4 vSays;
  void main() {
    vec4 world = instanceMatrix * vec4(position, 1.0);
    vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    // Meters from the middle to the side as people see it, over the ground, and 1 on the two faces that carry the number.
    vFace = vec3(position.x * size.x * sign(normal.z), position.y * size.y, abs(normal.z));
    vWorld = world.xyz; vOut = mat3(instanceMatrix) * normal; vColor = aColor; vSays = vec4(aMarked, aNumber, size.xy);
    vec4 mv = viewMatrix * world;
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
export const pillarFragment = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uNight, uStorm, uSnow, uFar; uniform sampler2D uDigits;
  varying vec3 vOut; varying vec3 vWorld; varying vec3 vFace; varying float vDist; flat varying vec3 vColor; flat varying vec4 vSays;
  void main() {
    vec3 n = normalize(vOut), c = vColor;
    // How many meters a pixel covers here. The number and the lines go before they would flicker.
    float wide = max(fwidth(vFace.x), fwidth(vFace.y)), high = vSays.z * ${DIGIT};
    // Every full meter over the ground has a fine line around the pillar, so that people can count how tall it is.
    float line = abs(fract(vFace.y + 0.5) - 0.5);
    c *= 1.0 - 0.35 * step(0.5, vFace.y) * (1.0 - smoothstep(0.012, 0.012 + wide, line)) * (1.0 - smoothstep(0.02, 0.06, wide)) * step(abs(n.y), 0.5);
    // The number reads from the bottom to the top. On a short pillar it stands in the middle.
    float many = vSays.y < 0.0 ? 0.0 : vSays.y < 10.0 ? 1.0 : vSays.y < 100.0 ? 2.0 : vSays.y < 1000.0 ? 3.0 : 4.0, each = high * ${NARROW};
    vec2 at = vec2((vFace.y - min(${FOOT}, (vSays.w - many * each) * 0.5)) / each, 0.5 - vFace.x / high), slope = vec2(1.0 / 10.0, 1.0);
    vec2 dx = dFdx(at) * slope, dy = dFdy(at) * slope;
    if (vFace.z > 0.5 && at.x > 0.0 && at.x < many && at.y > 0.0 && at.y < 1.0) {
      float digit = mod(floor(vSays.y / pow(10.0, many - 1.0 - floor(at.x)) + 0.0001), 10.0);
      float ink = textureGrad(uDigits, vec2((digit + fract(at.x)) / 10.0, at.y), dx, dy).r * (1.0 - smoothstep(high * 0.1, high * 0.2, wide));
      c = mix(c, dot(vColor, vec3(0.3, 0.59, 0.11)) > 0.5 ? vec3(0.07, 0.09, 0.12) : vec3(1.0), ink);
    }
    vec3 light = uShade * 0.8 + uBeam * 0.4 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    // After dark the pillars glow a little, because their color is all they say.
    vec3 seen = c * (light + uNight * 0.55);
    // The marked one stands on gold.
    seen = mix(seen, vec3(1.0, 0.76, 0.12) * (0.55 + 0.45 * light), vSays.x * step(vFace.y, 0.3));
    seen = mix(seen, vec3(0.90, 0.92, 0.95) * light, uSnow * 0.8 * smoothstep(0.6, 0.9, n.y));
    gl_FragColor = vec4(mix(seen, uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, vDist)), 1.0);
  }`;
/** Its shadow on the ground, which counts as flat there. */
export const pillarShadowVertex = /* glsl */ `
  uniform vec3 uSun; varying float vDist;
  void main() {
    vec3 p = (instanceMatrix * vec4(position, 1.0)).xyz, foot = instanceMatrix[3].xyz;
    p -= uSun * (max(0.0, p.y - foot.y) / max(0.12, uSun.y)); p.y = foot.y + 0.03;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
    // Counts as a little closer than it is, so that no bump of the ground cuts holes into it.
    vec4 nearer = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.2, 0.35 / max(1.0, length(mv.xyz)))), 1.0);
    if (nearer.w > 0.0) gl_Position.z = nearer.z / nearer.w * gl_Position.w;
  }`;
export const pillarShadowFragment = /* glsl */ `
  uniform float uStorm, uDark; uniform vec3 uGround; varying float vDist;
  void main() { gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(120.0, 300.0, vDist))); }`;
