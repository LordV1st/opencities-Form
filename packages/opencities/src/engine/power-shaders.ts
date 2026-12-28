// How pylons and wires look. Bars and wires are ribbons that always turn toward the camera, so each takes only two triangles or a few more.

/** What both kinds of ribbons need to know: how wide something thin has to be, so it neither flickers nor vanishes. */
const thin = /* glsl */ `
  uniform float uScale, uDense;
  float leastAt(float d) { return 0.5 * uDense * max(1.0, d) / uScale; }`;

const light = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uNight, uStorm, uFar, uAsked; uniform vec3 uPaints[3];
  vec3 lit(vec3 c, vec3 n) { return c * (uShade * 0.74 + uBeam * 0.42 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75)) * (0.94 + 0.06 * n.y); }
  vec3 hazed(vec3 c, float d) { return mix(c, uHorizon, 0.92 * smoothstep(uFar * 0.4, uFar * 1.5, d)); }`;

/** Where the two ends of a bar are. `position` is one end and `aTo` the other. */
const bar = /* glsl */ `
  attribute vec3 aTo; attribute vec4 aBar; // -1 or 1 for its two edges, 0 or 1 for its ends, half its thickness, 1 for an insulator
  attribute vec3 aLook; // the kind of line, 1 when chosen, and the height of the ground
  ${thin}`;

export const barVertex = /* glsl */ `
  ${bar}
  varying vec3 vAcross, vToEye; varying vec4 vForm; varying vec2 vKind; varying float vDist;
  void main() {
    vec3 a = (instanceMatrix * vec4(position, 1.0)).xyz, b = (instanceMatrix * vec4(aTo, 1.0)).xyz, along = normalize(b - a), p = mix(a, b, aBar.y);
    vToEye = cameraPosition - p; vAcross = normalize(cross(along, vToEye));
    float d = -(viewMatrix * vec4(p, 1.0)).z, half_ = max(aBar.z, leastAt(d));
    // What is thinner than a pixel is drawn as wide as one, and lets as much through as it should.
    vForm = vec4(aBar.x, aBar.z / half_, aBar.y * distance(a, b), aBar.w); vKind = aLook.xy; vDist = d;
    p += vAcross * aBar.x * half_ + along * (aBar.y * 2.0 - 1.0) * aBar.z * 0.5;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }`;
export const barFragment = /* glsl */ `
  ${light}
  varying vec3 vAcross, vToEye; varying vec4 vForm; varying vec2 vKind; varying float vDist;
  void main() {
    // Steel bars are bent to a right angle, so one half is lit in another way than the other. An insulator is round, with a rib every few centimeters.
    vec3 toEye = normalize(vToEye), n = vForm.w > 0.5 ? normalize(toEye * sqrt(max(0.0, 1.0 - vForm.x * vForm.x)) + vAcross * vForm.x) : normalize(toEye + vAcross * sign(vForm.x));
    vec3 c = vForm.w > 0.5 ? vec3(0.27, 0.27, 0.28) * (1.0 + 0.5 * (1.0 - smoothstep(20.0, 90.0, vDist)) * (abs(fract(vForm.z * 7.0) - 0.5) * 2.0 - 0.5)) : vec3(0.60, 0.63, 0.61);
    c = lit(c, n);
    c = mix(c, uPaints[int(vKind.x + 0.5)] * (0.62 + 0.38 * dot(n, toEye)), uAsked * 0.55 * smoothstep(60.0, 260.0, vDist) * (1.0 - vForm.w));
    c = mix(c, vec3(1.0, 0.76, 0.16) * (0.6 + 0.4 * dot(n, toEye)), vKind.y * 0.75);
    gl_FragColor = vec4(hazed(c, vDist), max(vKind.y * 0.8, sqrt(vForm.y)));
  }`;

/** The shadow of a pylon, laid on the ground as if it were flat around it. `aLean` is how the ground rises east and south. */
export const barShadowVertex = /* glsl */ `
  ${bar}
  attribute vec2 aLean; uniform vec3 uSun; varying float vDist; varying vec2 vShade;
  vec3 onGround(vec3 p) { vec3 foot = instanceMatrix[3].xyz; return p - uSun * ((p.y - aLook.z - dot(aLean, p.xz - foot.xz)) / max(0.08, uSun.y - dot(aLean, uSun.xz))); }
  void main() {
    vec3 a = (instanceMatrix * vec4(position, 1.0)).xyz, b = (instanceMatrix * vec4(aTo, 1.0)).xyz, high = mix(a, b, aBar.y);
    vShade.y = high.y - aLook.z;
    a = onGround(a); b = onGround(b);
    vec3 p = mix(a, b, aBar.y); p.y += 0.25;
    float d = -(viewMatrix * vec4(p, 1.0)).z, half_ = max(aBar.z, leastAt(d));
    vShade.x = aBar.z / half_; vDist = d;
    p += normalize(cross(normalize(b - a + vec3(0.0, 0.0, 1e-4)), cameraPosition - p)) * aBar.x * half_;
    vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
    vec4 nearer = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.35, 10.0 / max(1.0, length(mv.xyz)))), 1.0);
    if (nearer.w > 0.0) gl_Position.z = nearer.z / nearer.w * gl_Position.w;
  }`;
export const barShadowFragment = /* glsl */ `
  uniform float uStorm, uDark, uReach; uniform vec3 uGround; varying float vDist; varying vec2 vShade;
  void main() {
    // The bars go on below the ground, because it isn't as high at every pylon.
    if (vShade.y < 0.0) discard;
    gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, sqrt(vShade.x) * uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(uReach * 0.6, uReach, vDist)));
  }`;

/** A wire that hangs from one spot to another. `position` is how far along it is, from 0 to 1, and which edge. */
const cord = /* glsl */ `
  attribute vec3 aFrom, aTo; attribute vec4 aForm; // how far it hangs through in the middle, where it begins and ends on its way, and half its thickness
  ${thin}
  vec3 cordAt(float s) { vec3 p = mix(aFrom, aTo, s); p.y -= 4.0 * aForm.x * s * (1.0 - s); return p; }
  vec3 wayAt(float s) { vec3 d = aTo - aFrom; d.y -= 4.0 * aForm.x * (1.0 - 2.0 * s); return normalize(d); }`;
export const wireVertex = /* glsl */ `
  ${cord}
  attribute vec2 aKind; // the kind of line, and 1 for an insulator
  varying vec4 vForm; varying vec3 vAcross, vToEye; varying float vDist, vPaint;
  void main() {
    float s = mix(aForm.y, aForm.z, position.x); vec3 p = cordAt(s);
    vToEye = cameraPosition - p; vAcross = normalize(cross(wayAt(s), vToEye));
    float d = -(viewMatrix * vec4(p, 1.0)).z, half_ = max(aForm.w, leastAt(d));
    vForm = vec4(position.y, aForm.w / half_, position.x * (aForm.z - aForm.y) * distance(aFrom, aTo), aKind.y); vPaint = aKind.x; vDist = d;
    gl_Position = projectionMatrix * viewMatrix * vec4(p + vAcross * position.y * half_, 1.0);
  }`;
export const wireFragment = /* glsl */ `
  ${light}
  varying vec4 vForm; varying vec3 vAcross, vToEye; varying float vDist, vPaint;
  void main() {
    vec3 toEye = normalize(vToEye), n = normalize(toEye * sqrt(max(0.0, 1.0 - vForm.x * vForm.x)) + vAcross * vForm.x);
    // Against the sky a wire looks dark, and from above it shines a little.
    vec3 c = vForm.w > 0.5 ? vec3(0.27, 0.27, 0.28) * (1.0 + 0.5 * (1.0 - smoothstep(20.0, 90.0, vDist)) * (abs(fract(vForm.z * 7.0) - 0.5) * 2.0 - 0.5)) : mix(vec3(0.24, 0.26, 0.27), vec3(0.62, 0.64, 0.65), smoothstep(-0.05, 0.35, toEye.y));
    c = mix(lit(c, n), uPaints[int(vPaint + 0.5)], uAsked * 0.8 * (1.0 - vForm.w));
    // Thinner than a pixel, a wire would soon be gone, so it stays a little stronger than it should.
    float see = max(sqrt(vForm.y), mix(mix(0.42, 0.10, smoothstep(500.0, 3500.0, vDist)), 0.8, uAsked * (1.0 - smoothstep(700.0, 2500.0, vDist))));
    gl_FragColor = vec4(hazed(c, vDist), see);
  }`;

/** Where the lines run, in one color for each kind, while someone asks for them. Up close the wires show it themselves. */
export const routeVertex = /* glsl */ `
  ${cord}
  attribute vec2 aKind; uniform float uAsked; varying float vSide, vPaint, vShow;
  void main() {
    float s = position.x; vec3 p = cordAt(s);
    vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z, wide = mix(3.4, 2.6, smoothstep(2500.0, 9000.0, d));
    vShow = uAsked * smoothstep(260.0, 620.0, d); vSide = position.y; vPaint = aKind.x;
    p += normalize(cross(wayAt(s), cameraPosition - p)) * position.y * wide * uDense * max(1.0, d) / uScale;
    mv = viewMatrix * vec4(p, 1.0);
    // Drawn as if a little nearer, so that trees and roofs below don't cut it.
    mv.xyz *= 1.0 - min(0.4, (30.0 + 0.02 * d) / max(1.0, length(mv.xyz)));
    gl_Position = vShow < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
  }`;
export const routeFragment = /* glsl */ `
  uniform vec3 uPaints[3]; varying float vSide, vPaint, vShow;
  void main() { float r = abs(vSide), w = fwidth(r); gl_FragColor = vec4(mix(uPaints[int(vPaint + 0.5)], vec3(1.0), smoothstep(0.62 - w, 0.62 + w, r)), vShow * (1.0 - smoothstep(1.0 - w, 1.0, r))); }`;
