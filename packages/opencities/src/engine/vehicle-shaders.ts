import { MADE } from "./coachwork.ts";
import { fog, sunlight } from "./shaders.ts";

const is = (...made: (keyof typeof MADE)[]) => made.map((m) => `abs(vMade - ${MADE[m].toFixed(1)}) < 0.5`).join(" || ");

/** Everything on wheels. `aTint` is the paint, or the row of text and the livery of a bus. `aDrive` is how far the wheels have turned, the steering, the brake lights and how far the doors are open. Brake lights below 0 mean that it is parked: nobody is inside, and its lamps are off. `aSelf` is a number of its own, how much of it shows, and its indicators: -1 is right, 1 left and 2 both. */
export const vehicleVertex = /* glsl */ `
  attribute vec4 aSkin; attribute vec3 aMove; attribute vec3 aTint; attribute vec4 aDrive; attribute vec3 aSelf;
  varying vec3 vColor; varying float vMade; varying vec3 vAt; varying vec3 vEye; varying vec3 vOut; varying vec3 vWorld; varying vec2 vWord; varying vec3 vTint; varying vec3 vSelf; varying float vBrake; varying float vDist; varying float vSpin;
  void main() {
    vColor = aSkin.rgb / 255.0; vMade = aSkin.a; vTint = aTint; vSelf = aSelf; vBrake = aDrive.z; vWord = aMove.xy; vSpin = 0.0;
    vec3 p = position, n = normal;
    if (vMade < ${(MADE.display - 0.5).toFixed(1)} || vMade > ${(MADE.display + 0.5).toFixed(1)}) {
      if (aMove.y > 0.0) {
        // A wheel rolls around its axle, and one in front also turns with the steering.
        float c = cos(aDrive.x), s = sin(aDrive.x); vec2 q = p.yz - aMove.yx;
        q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c);
        if (aMove.z > 0.0) {
          float pivot = sign(p.x) * aMove.z, a = p.x - pivot; c = cos(aDrive.y); s = sin(aDrive.y);
          p.x = pivot + a * c + q.y * s; q.y = q.y * c - a * s; n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
        }
        p.yz = q + aMove.yx; vSpin = step(0.0, aMove.z); // A lid doesn't spin, so snow stays on it.
      } else if (aMove.y < -0.5) {
        // A door comes out first, and then slides away.
        p.x -= aMove.z * smoothstep(0.0, 0.3, aDrive.w); p.z += aMove.x * smoothstep(0.2, 1.0, aDrive.w);
      }
    }
    vec4 world = instanceMatrix * vec4(p, 1.0); float size = length(instanceMatrix[1].xyz);
    vAt = p; vWorld = world.xyz; vOut = mat3(instanceMatrix) * n;
    vEye = transpose(mat3(instanceMatrix)) * (cameraPosition - instanceMatrix[3].xyz) / (size * size);
    vec4 mv = modelViewMatrix * world; vDist = -mv.z; gl_Position = projectionMatrix * mv;
    // Windows, lamps and seams lie on the body like stickers, so they win from a few centimeters behind it.
    float lift = vMade == ${MADE.paint}.0 || vMade == ${MADE.coat}.0 || vMade == ${MADE.rubber}.0 || vMade == ${MADE.hollow}.0 ? 0.0 : vMade == ${MADE.glass}.0 ? 0.018 : vMade == ${MADE.open}.0 ? 0.014 : vMade == ${MADE.plain}.0 || vMade == ${MADE.rim}.0 || vMade == ${MADE.metal}.0 || vMade == ${MADE.lens}.0 ? 0.012 : 0.024;
    vec4 up = projectionMatrix * vec4(mv.xyz * (1.0 - lift * size / max(0.5, length(mv.xyz))), 1.0);
    gl_Position.z = up.z / up.w * gl_Position.w;
  }`;

export const vehicleFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform vec3 uSky, uMid; uniform float uStorm, uBlink; uniform vec4 uRoom, uSeats;
  #ifdef WORDS
  uniform sampler2D uText; uniform vec2 uGrid;
  #endif
  varying vec3 vColor; varying float vMade; varying vec3 vAt; varying vec3 vEye; varying vec3 vOut; varying vec3 vWorld; varying vec2 vWord; varying vec3 vTint; varying vec3 vSelf; varying float vBrake; varying float vDist; varying float vSpin;
  // The seed is rounded, because the chip blends it a tiny bit differently for each pixel.
  float hash(float a) { return fract(sin(a * 91.7 + floor(vSelf.x * 997.0 + 0.5) * 3.17) * 4375.85453); }
  /** What a clean surface mirrors: the sky, houses along the street as a dark band, and the road. */
  vec3 around(vec3 r, float rough) {
    vec3 sky = mix(mix(uHorizon, uMid, smoothstep(0.0, 0.35, r.y)), uSky, smoothstep(0.25, 0.85, r.y) * (1.0 - uStorm));
    float a = atan(r.x, r.z) * 6.0, roofs = 0.10 + 0.05 * sin(a) + 0.04 * sin(a * 2.7 + 1.3);
    vec3 street = uShade * vec3(0.30, 0.30, 0.29), town = mix(uShade * vec3(0.42, 0.42, 0.40), vec3(0.95, 0.72, 0.42), uNight * 0.16);
    return mix(street, mix(town, sky, smoothstep(roofs - 0.03 - rough, roofs + 0.03 + rough, r.y)), smoothstep(-0.05 - rough, 0.02 + rough, r.y));
  }
  /** The view through a window: seats, people, the floor, and daylight from the windows on the other side. */
  vec3 inside(vec3 from, vec3 ray, float lamp) {
    float half_ = uRoom.x, low = uRoom.y, high = uRoom.z, back = uRoom.w, front = uSeats.w;
    vec3 stepTo = (mix(vec3(-half_, low - 0.75, back), vec3(half_, high, front), step(0.0, ray)) - from) / (ray + vec3(1e-5) * (step(0.0, ray) * 2.0 - 1.0));
    float end = max(0.0, min(stepTo.x, min(stepTo.y, stepTo.z)));
    vec3 hit = from + ray * end, light = uShade * 0.20 + vec3(1.0, 0.88, 0.68) * lamp, c;
    if (end == stepTo.x || (end == stepTo.z && hit.y > low)) c = hit.y > low + 0.03 && hit.y < high - 0.12 ? mix(around(ray, 0.1) * 0.62, vec3(0.05, 0.06, 0.08), uNight * 0.7) : light * vec3(0.45, 0.46, 0.48);
    else c = light * (ray.y > 0.0 ? vec3(0.95, 0.94, 0.90) : vec3(0.22, 0.23, 0.25));
    // Rows of seats, as boards that stand across the car. The nearest one in front of the end wins.
    float best = end;
    for (float i = 0.0; i < 12.0; i += 1.0) {
      if (i >= uSeats.z) break;
      float z = uSeats.x - i * uSeats.y, t = (z - from.z) / (abs(ray.z) < 1e-4 ? 1e-4 : ray.z);
      vec3 q = from + ray * t; float side = q.x > 0.0 ? 1.0 : -1.0, x = abs(q.x) - half_ * 0.5, who = hash(i * 2.0 + side + 7.0);
      if (t > 0.0 && t < best && abs(x) < 0.24 && q.y < low + 0.30 - 6.0 * max(0.0, abs(x) - 0.13) * step(low + 0.12, q.y)) { best = t; c = light * (uRoom.z > 2.2 ? vec3(0.22, 0.34, 0.62) : vec3(0.30, 0.31, 0.34)) * (0.75 + 0.5 * step(low + 0.12, q.y)); }
      // The driver sits on the left, or where the wheel is, and some seats are taken.
      bool taken = vBrake > -0.5 && (i < 0.5 ? side > 0.0 || who > 0.72 : who > 0.66);
      float ahead = z + 0.16; t = (ahead - from.z) / (abs(ray.z) < 1e-4 ? 1e-4 : ray.z); q = from + ray * t; x = abs(q.x) - half_ * 0.5;
      if (taken && t > 0.0 && t < best) {
        float head = length(vec2(x, (q.y - low - 0.27) * 0.8)), body = abs(x) - 0.19 + 0.5 * max(0.0, q.y - low - 0.02);
        if (head < 0.095) { best = t; c = light * mix(vec3(0.85, 0.66, 0.54), vec3(0.42, 0.29, 0.22), step(0.8, hash(i + side * 3.0))) * (q.y > low + 0.30 ? 0.35 : 1.25); }
        else if (body < 0.0 && q.y < low + 0.17) { best = t; float dye = hash(i + 11.0 + side); c = light * (0.16 + 0.62 * hash(i + 21.0 + side)) * mix(vec3(1.0), dye < 0.3 ? vec3(0.45, 0.62, 1.1) : dye < 0.5 ? vec3(1.2, 0.5, 0.45) : dye < 0.65 ? vec3(0.6, 0.85, 0.6) : vec3(1.1, 0.95, 0.75), 0.75); }
      }
    }
    return c;
  }
  void main() {
    if (vSelf.y < 0.99 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > vSelf.y) discard;
    vec3 n = normalize(vOut), eye = normalize(cameraPosition - vWorld), c = vColor, glow = vec3(0.0);
    if (dot(n, eye) < 0.0) n = -n;
    float awake = step(-0.5, vBrake);
    lookAround(vWorld, n, vWorld);
    float sun = max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.8);
    #ifdef PHOTO
    if (sun > 0.0 && vDist < 1600.0) sun *= reached(vWorld, n);
    #endif
    vec3 light = skylit(uShade * overcast(mix(vec3(0.42, 0.43, 0.46), vec3(0.66, 0.70, 0.77), 0.5 + 0.5 * n.y), uStorm), n) + uBeam * sun * 0.62 + uNight * vec3(0.17, 0.13, 0.08) * (0.6 + 0.4 * n.y);
    // Close to the street it is darker, and the wheels stand in the shadow of the body.
    light *= mix(0.62, 1.0, smoothstep(0.0, 0.75, vAt.y));
    vec3 r = reflect(-eye, n); float facing = max(dot(n, eye), 0.0), edge = pow(1.0 - facing, 5.0), spark = pow(max(dot(r, uDisc), 0.0), 220.0) * step(0.001, sun);
    bool blinks = uBlink > 0.5 && (vSelf.z > 1.5 || (vSelf.z > 0.5 && vAt.x > 0.0) || (vSelf.z < -0.5 && vAt.x < 0.0));
    if (${is("paint", "coat")}) {
      #ifdef WORDS
      // Red from the front to the middle, cut at a slant, as on the buses of this region.
      if (vTint.y > 0.5 && vAt.y < 2.68 && vAt.z > 1.35 - (vAt.y - 0.4) * 0.75) c *= vec3(0.80, 0.09, 0.11);
      #else
      if (${is("paint")}) c *= vTint;
      #endif
      // Clear coat over the paint, with some dust along the bottom.
      c = mix(c, vec3(0.36, 0.34, 0.31), 0.22 * (0.4 + hash(3.0)) * (1.0 - smoothstep(0.2, 0.75, vAt.y)));
      float coat = 0.045 + 0.75 * edge;
      c = c * light * (1.0 - coat) + around(r, 0.06) * coat + uGlare * spark * 0.9 + uGlare * c * pow(max(dot(r, uDisc), 0.0), 14.0) * 0.22 * step(0.001, sun);
    } else if (${is("glass")}) {
      vec3 ray = normalize(vAt - vEye); float coat = 0.07 + 0.80 * edge;
      float lamp = uNight * (uRoom.z > 2.2 && uSeats.z > 2.5 ? 0.85 : 0.05) * awake;
      c = vDist < 160.0 ? mix(inside(vAt, ray, lamp) * vec3(0.72, 0.78, 0.78), vColor * light + lamp * vec3(0.8, 0.70, 0.52), smoothstep(90.0, 160.0, vDist)) : vColor * light + lamp * vec3(0.8, 0.70, 0.52);
      c = c * (1.0 - coat) + around(r, 0.0) * coat + uGlare * spark * 1.6;
    } else if (${is("open")}) c = inside(vAt, normalize(vAt - vEye), 0.35 + uNight * 0.5);
    else if (${is("metal", "rim")}) {
      c = c * light * 0.72 + around(r, 0.25) * c * 0.55 + uGlare * spark * 0.4;
      if (${is("rim")}) { float a = atan(vAt.y - 0.33, vAt.z); c *= vDist < 90.0 ? 0.8 : 0.9; }
    } else if (${is("head")}) glow = mix(vec3(0.55) * light, vec3(1.0, 0.95, 0.84) * mix(0.30, 1.0, uNight), awake);
    else if (${is("tail")}) glow = vec3(0.95, 0.07, 0.04) * max(uNight * 0.62 * awake, vBrake);
    else if (${is("amber")}) { if (blinks) glow = vec3(1.0, 0.52, 0.06); else glow = vec3(0.5, 0.22, 0.02) * uNight * 0.5 * awake; }
    else if (${is("display")}) {
      #ifdef WORDS
      c = mix(vec3(0.03), texture2D(uText, (vec2(mod(vTint.x, uGrid.x), uGrid.y - 1.0 - floor(vTint.x / uGrid.x)) + clamp(vWord, 0.004, 0.996)) / uGrid).rgb, 1.0 - smoothstep(90.0, 260.0, vDist) * 0.5);
      glow = c; c = vec3(0.0);
      #endif
    } else if (${is("plate", "white")}) c = c * light + uNight * vec3(0.10, 0.10, 0.09);
    if (${is("lens")}) { float coat = 0.06 + 0.8 * edge; c = c * light * (1.0 - coat) + around(r, 0.02) * coat + uGlare * spark; }
    else if (!(${is("paint", "coat", "glass", "open", "metal", "rim", "display", "plate", "white")})) c *= light;
    c = max(c, vec3(0.0)) + glow;
    if (vSpin < 0.5) c = mix(c, vec3(0.90, 0.92, 0.95) * light, uSnow * 0.75 * smoothstep(0.62, 0.92, n.y));
    gl_FragColor = vec4(haze(c, vDist), 1.0);
  }`;

/** The ground under a vehicle: the dark below it, and the shadow it throws. `aBox` is half its width and length, its height, and how much of it shows. */
export const underVertex = /* glsl */ `
  uniform vec3 uSun; attribute vec4 aBox; varying vec2 vAt; varying vec4 vBox; varying vec2 vCast; varying vec3 vWorld; varying float vDist;
  void main() {
    // The way of the sun, seen from the vehicle.
    vec3 x = normalize(instanceMatrix[0].xyz), z = normalize(instanceMatrix[2].xyz), sun = uSun / max(uSun.y, 0.25);
    vBox = aBox; vCast = -vec2(dot(sun, x), dot(sun, z)) * aBox.z * 0.82;
    vec2 low = min(vec2(0.0), vCast) - aBox.xy - 0.7, high = max(vec2(0.0), vCast) + aBox.xy + 0.7;
    vAt = mix(low, high, position.xz + 0.5);
    vec4 world = instanceMatrix * vec4(vAt.x, 0.0, vAt.y, 1.0), mv = modelViewMatrix * world;
    vWorld = world.xyz; vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
export const underFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm; varying vec2 vAt; varying vec4 vBox; varying vec2 vCast; varying vec3 vWorld; varying float vDist;
  float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  void main() {
    float below = 1.0 - smoothstep(-0.55, 0.42, box(vAt, vBox.xy, 0.4)), thrown = 1e3;
    // The roof is narrower than the body, so the far end of the shadow is too.
    for (float i = 0.0; i < 7.0; i += 1.0) { float t = i / 6.0; thrown = min(thrown, box(vAt - vCast * t, vBox.xy * (1.0 - 0.16 * t * step(vBox.z, 2.2)), 0.3)); }
    float sun = uDark * 1.25 * (1.0 - uStorm * 0.85) * (1.0 - smoothstep(-0.10, 0.14, thrown));
    #ifdef PHOTO
    if (sun > 0.0) sun *= unblocked(vWorld, vec3(0.0, 1.0, 0.0));
    #endif
    float a = 1.0 - (1.0 - 0.62 * below * below) * (1.0 - min(0.6, sun));
    gl_FragColor = vec4(vec3(0.03, 0.035, 0.05), a * vBox.w * (1.0 - 0.35 * uNight) * (1.0 - smoothstep(uFar * 0.25, uFar * 0.8, vDist)));
  }`;

/** The light of the headlamps on the road after dark. */
export const beamVertex = /* glsl */ `
  attribute vec4 aBox; varying vec2 vUv; varying float vShow; varying float vDist;
  void main() { vUv = uv; vShow = aBox.w; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
export const beamFragment = /* glsl */ `
  uniform float uFar, uNight; varying vec2 vUv; varying float vShow; varying float vDist;
  void main() {
    // Two cones, which join a few meters ahead and end softly.
    float far = vUv.y, x = (vUv.x - 0.5) * 2.0, wide = 0.12 + 0.44 * pow(far, 0.7), a = (x - 0.15) / wide, b = (x + 0.15) / wide;
    float one = max(exp(-a * a * 2.2), exp(-b * b * 2.2)) * (1.0 - smoothstep(0.75, 1.0, abs(x)));
    gl_FragColor = vec4(vec3(1.0, 0.93, 0.78) * uNight * 0.36 * vShow * one * smoothstep(0.0, 0.14, far) * pow(1.0 - far, 1.7) * (1.0 - smoothstep(uFar * 0.25, uFar * 0.8, vDist)), 1.0);
  }`;

/** The glow around the lamps after dark, seen from the side they shine to. `position` is the corner of a glow, and `aLamp` says which lamp: left or right, front or back. `aBox` is half the width and length of the vehicle, 0 when it has no lamps in front, and how much of it shows, plus 2 when it brakes. `aTail` is where its red lamps are: to the side, up and back. */
export const glowVertex = /* glsl */ `
  uniform float uNight, uFar; attribute vec4 aBox; attribute vec3 aTail; attribute vec2 aLamp; varying vec2 vUv; varying vec3 vGlow;
  void main() {
    float front = step(0.0, aLamp.y), brakes = step(1.5, aBox.w), size = mix(0.34 + 0.16 * brakes, 0.5, front);
    vec3 lamp = mix(aTail, vec3(aBox.x * 0.76, 0.70, aBox.y), front);
    vec4 world = instanceMatrix * vec4(aLamp.x * lamp.x, lamp.y, aLamp.y * (lamp.z + 0.04), 1.0), mv = modelViewMatrix * world;
    vec3 way = normalize((modelViewMatrix * vec4(normalize(instanceMatrix[2].xyz) * aLamp.y, 0.0)).xyz);
    float dist = length(mv.xyz), seen = smoothstep(0.05, 0.85, dot(way, -mv.xyz / dist)) * (1.0 - smoothstep(uFar * 0.45, uFar * 0.9, dist));
    vUv = position.xy;
    vGlow = mix(vec3(1.0, 0.08, 0.05) * (0.45 + 0.55 * brakes), vec3(1.0, 0.94, 0.82) * 0.85, front) * seen * min(1.0, aBox.w - 2.0 * brakes) * uNight * (1.0 - front * step(aBox.z, 0.5));
    // From far away it stays a dot.
    mv.xyz += vec3(position.xy * max(size, dist * 0.0021), 0.0) - mv.xyz / dist * 0.3;
    gl_Position = projectionMatrix * mv;
  }`;
export const glowFragment = /* glsl */ `
  varying vec2 vUv; varying vec3 vGlow;
  void main() { float r = length(vUv), a = max(0.0, 1.0 - r); gl_FragColor = vec4(vGlow * (a * a * a * 0.55 + smoothstep(0.26, 0.10, r) * 0.6), 1.0); }`;
