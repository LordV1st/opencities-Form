import { fog, photo, sunlight } from "./shaders.ts";

export const noise = /* glsl */ `
  float dots2(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float soft2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dots2(i), dots2(i + vec2(1.0, 0.0)), f.x), mix(dots2(i + vec2(0.0, 1.0)), dots2(i + vec2(1.0, 1.0)), f.x), f.y); }
`;

/** Marks where the ground opens over water. The ground there bends a little differently, so the mark is compared from closer to the eye, at the same place in the picture. With FAR it clears the depth behind the marks, so beds can lie below the ground. */
export const holeVertex = /* glsl */ `
  uniform float uLift;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    #ifdef FAR
    gl_Position = projectionMatrix * mv;
    gl_Position.z = gl_Position.w * 0.9999999;
    #else
    float d = length(mv.xyz);
    mv.xyz *= 1.0 - min(0.45, uLift / d + 0.0015);
    gl_Position = projectionMatrix * mv;
    #endif
  }
`;
export const holeFragment = /* glsl */ `void main() { gl_FragColor = vec4(1.0); }`;

export const surfaceVertex = /* glsl */ `
  attribute vec4 aFlow; attribute vec3 aWay; attribute vec4 aTint;
  varying vec4 vFlow; varying vec3 vWay; varying vec4 vTint; varying vec3 vPos; varying float vDist;
  void main() {
    vFlow = aFlow; vWay = aWay; vTint = aTint; vPos = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

/** The sky in a direction, the same as the one overhead but without its stars. */
export const heaven = /* glsl */ `
  uniform vec3 uSky; uniform vec3 uMid; uniform float uStorm; uniform float uSway; uniform float uTime;
  vec3 heaven(vec3 d) {
    vec3 c = mix(uHorizon, mix(uMid, uHorizon * 0.88, uStorm), smoothstep(-0.01, 0.12, d.y));
    return mix(c, mix(uSky, uHorizon * 0.68, uStorm), smoothstep(0.08, 0.4, d.y));
  }
`;

/** Small waves that the wind pushes over still water, in three sizes. `waves` says how much there is of each, because one that is smaller than a dot of the picture has to fade. */
export const ripples = /* glsl */ `
  vec3 waves;
  float lake(vec2 p) {
    float h = 0.5 * waves.x * soft2(p * 0.55 + vec2(uTime * 0.32, uTime * 0.18));
    if (waves.y > 0.0) h += 0.3 * waves.y * soft2(p * vec2(1.5, 1.1) - vec2(uTime * 0.30, -uTime * 0.42));
    if (waves.z > 0.0) h += 0.2 * waves.z * soft2(p * 3.4 + vec2(-uTime * 0.7, uTime * 0.5));
    return h;
  }
`;

/** The surface of water. `vFlow` is how far along the waves of a stream, how far from its middle, how fast it runs (0 in a lake) and how far the shore is, in meters. In a stream that last one counts from the middle. `vWay` is the way the water runs, east and south, and the pace of its waves. The pace is the same along a whole stream: see `currentOf`. The fourth number of `vTint` is how high the shore stands around it, in tens of meters. */
export const surfaceFragment = /* glsl */ `
  ${fog}
  ${photo}
  ${sunlight}
  ${heaven}
  ${noise}
  varying vec4 vFlow; varying vec3 vWay; varying vec4 vTint; varying vec3 vPos; varying float vDist;
  ${ripples}
  /** How far the waves of a stream have moved by now. Anything that runs along with the water counts from this. */
  float gone;
  /** In a stream the waves run along and stretch. */
  float brook(vec2 p) { return 0.55 * waves.y * soft2(vec2(p.x * 0.7 - gone * 0.9, p.y * 1.9)) + 0.45 * waves.z * soft2(vec2(p.x * 1.9 - gone * 2.1, p.y * 4.2 + 7.0)); }
  void main() {
    gone = uTime * vWay.z;
    float runs = step(0.001, vFlow.z), shore = max(0.0, vFlow.w - abs(vFlow.y) * runs), tall = vTint.a * 10.0;
    vec3 eye = normalize(cameraPosition - vPos);
    // Waves are too small to see from far away, where they only blur what is mirrored.
    float seen = 1.0 - smoothstep(90.0, 620.0, vDist);
    waves = 1.0 - smoothstep(vec3(200.0, 70.0, 25.0), vec3(700.0, 280.0, 120.0), vec3(vDist));
    vec2 slope = vec2(0.0), at = mix(vPos.xz, vFlow.xy, runs);
    float gust = smoothstep(0.32, 0.72, soft2(vPos.xz * 0.017 + vec2(uTime * 0.025, 0.0)) * 0.7 + 0.3 * soft2(vPos.xz * 0.061 - uTime * 0.03)), h = 0.5;
    if (seen > 0.01) {
      const float e = 0.12;
      if (runs > 0.5) {
        h = brook(at);
        vec2 g = vec2(brook(at + vec2(e, 0.0)) - h, brook(at + vec2(0.0, e)) - h) / e;
        slope = (vWay.xy * g.x + vec2(vWay.y, -vWay.x) * g.y) * (0.07 + 0.09 * min(vFlow.z, 2.0));
      } else {
        h = lake(at);
        slope = vec2(lake(at + vec2(e, 0.0)) - h, lake(at + vec2(0.0, e)) - h) / e * (0.045 + 0.17 * gust) * smoothstep(0.0, 3.0, shore);
      }
      slope *= seen * (1.0 + uStorm) * mix(sqrt(uSway), 1.0, runs);
    }
    // Rings of raindrops.
    if (uWet > 0.05 && vDist < 160.0) {
      for (int k = 0; k < 2; k++) {
        vec2 p = vPos.xz * 1.6 + float(k) * 13.7, cell = floor(p);
        float born = dots2(cell + float(k) * 31.0), age = fract(uTime * 0.9 + born);
        vec2 off = fract(p) - 0.5 - 0.3 * (vec2(dots2(cell + 3.0), dots2(cell + 7.0)) - 0.5);
        float r = length(off), ring = sin((r - age * 0.45) * 46.0) * smoothstep(0.07, 0.0, abs(r - age * 0.45)) * (1.0 - age);
        slope += off / max(r, 0.01) * ring * 0.5 * uWet * (1.0 - smoothstep(60.0, 160.0, vDist));
      }
    }
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    float facing = max(dot(n, eye), 0.0), glance = 0.045 + 0.955 * pow(1.0 - facing, 4.2);
    vec3 to = reflect(-eye, n);
    to.y = abs(to.y) + 0.004;
    float lit = reached(vPos + vec3(0.0, 0.4, 0.0), vec3(0.0, 1.0, 0.0));

    // What the water mirrors: the sky, and low down the bank on the other side, in the colors that the photo has there.
    vec3 mirror = heaven(normalize(to));
    float flatly = max(length(to.xz), 0.001), rise = to.y / flatly;
    vec2 across = vPos.xz + to.xz / flatly * (shore * 1.25 + 1.0);
    #ifdef PHOTO
    vec3 bank = mix(vec3(0.24, 0.27, 0.17), fromAbove(across), 0.55 * uPhoto) * 0.62 * uGround;
    #else
    vec3 bank = vec3(0.24, 0.27, 0.17) * 0.62 * uGround;
    #endif
    // How far the mirrored look goes until it meets a bank. Along a stream it finds none for a long way.
    float open = mix(shore * 1.5 + 0.7, (shore + abs(vFlow.y) + 0.5) / max(0.12, abs(dot(to.xz / flatly, vec2(vWay.y, -vWay.x)))), runs);
    float hidden = 1.0 - smoothstep(0.55, 1.25, rise * open / max(tall, 0.3) + (h - 0.5) * 0.7);
    mirror = mix(mirror, bank, 0.86 * hidden);

    // What shines up through it: the bed near the shore, and its own color where it is deep.
    vec3 own = vTint.rgb, bed = mix(mix(vec3(0.40, 0.34, 0.24), vec3(0.27, 0.23, 0.16), runs), own, 0.35);
    float deep = 1.0 - exp(-shore * mix(0.42, 0.95, runs));
    vec3 c = mix(bed, own, deep);
    // Clouds of silt and weed, so a lake is not one flat color.
    float cloud = soft2(vPos.xz * 0.045 + 3.0) * 0.6 + soft2(vPos.xz * 0.16) * 0.4;
    c *= mix(1.0, 0.80 + 0.42 * cloud, mix(1.0, 0.4, runs));
    c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - lit)) * uGround;
    // Light that waves gather on a shallow bed.
    float net = pow(1.0 - abs(2.0 * soft2(at * vec2(3.1, 3.7) + slope * 3.0 + mix(vec2(uTime * 0.35), vec2(-gone * 3.7, 0.0), runs)) - 1.0), 6.0);
    c += vec3(0.08, 0.075, 0.05) * net * (1.0 - deep) * (1.0 - deep) * lit * (1.0 - smoothstep(12.0, 45.0, vDist)) * uBeam * (1.0 - uStorm);

    c = mix(c, mirror, clamp(glance * mix(0.92, 0.75, uStorm) + 0.05 * gust * (1.0 - runs), 0.0, 1.0));
    // The sun on the waves: a broad path, and single sparks close up.
    float sun = max(dot(normalize(to), normalize(uDisc)), 0.0);
    c += uGlare * (pow(sun, 90.0) * 0.55 + pow(sun, 14.0) * 0.07) * lit * (1.0 - uStorm) * (1.0 - 0.8 * hidden);
    c += uGlare * step(0.985, dots2(floor(at * 7.0) + floor(uTime * 5.0))) * pow(sun, 9.0) * 0.6 * gust * lit * (1.0 - uStorm) * (1.0 - smoothstep(20.0, 140.0, vDist)) * (1.0 - runs);

    // White water where a stream drops, and lines of foam along the current.
    float fast = smoothstep(0.9, 2.2, vFlow.z) * runs, line = soft2(vec2(vFlow.x * 0.55 - gone * 0.9, vFlow.y * 5.5));
    float foam = fast * smoothstep(0.58, 0.86, line * 0.75 + 0.35 * h) + 0.22 * runs * smoothstep(0.74, 0.9, line) * smoothstep(0.35, 0.9, vFlow.z);
    c = mix(c, vec3(0.86, 0.88, 0.86) * uGround * mix(0.7, 1.0, lit), foam * 0.75 * seen);
    // Ice along the shore when it snows.
    float ice = uSnow * smoothstep(5.0, 1.0, shore + 3.0 * cloud) * (1.0 - runs);
    c = mix(c, vec3(0.80, 0.86, 0.90) * uGround, 0.75 * ice);

    float solid = mix(smoothstep(0.0, 1.5, shore + 0.25) * 0.75 + 0.25, 0.62 + 0.38 * smoothstep(0.1, 1.6, shore), runs);
    // From far away nobody sees the bed, and a narrow stream should still read as water.
    solid = mix(1.0, solid, 1.0 - smoothstep(120.0, 500.0, vDist));
    solid = max(solid, max(foam, ice));
    solid = max(solid, clamp(glance * 1.6, 0.0, 1.0));
    gl_FragColor = vec4(haze(c, vDist), solid);
  }
`;

/** Trees on the shore, upside down in the water. Each is a flat shape that turns toward the eye. `aTree` is its place, the water's height and how high it reaches above that. */
export const mirrorVertex = /* glsl */ `
  attribute vec4 aTree; attribute vec2 aLook;
  varying vec2 vAt; varying vec3 vPos; varying float vDist; varying float vSeed; varying float vTall;
  void main() {
    float wide = aLook.x;
    vec2 away = normalize(aTree.xy - cameraPosition.xz), side = vec2(-away.y, away.x);
    vAt = vec2(position.x * wide * 1.15, position.y * aTree.w); vSeed = aLook.y; vTall = aTree.w;
    vec3 p = vec3(aTree.x + side.x * vAt.x, aTree.z - vAt.y, aTree.y + side.y * vAt.x);
    vPos = p; vAt.x /= wide;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const mirrorFragment = /* glsl */ `
  ${fog}
  ${heaven}
  ${noise}
  varying vec2 vAt; varying vec3 vPos; varying float vDist; varying float vSeed; varying float vTall;
  void main() {
    vec3 eye = normalize(cameraPosition - vPos);
    // Where the look through this point meets the water, which is where the waves bend it.
    float near = 1.0 - smoothstep(150.0, 900.0, vDist);
    vec2 wave = vec2(soft2(vec2(vPos.x * 0.7 + uTime * 0.5, vPos.y * 2.6 + uTime * 0.9)), soft2(vec2(vPos.z * 0.7 - uTime * 0.4, vPos.y * 3.1))) - 0.5;
    vec2 p = vec2(vAt.x + wave.x * 0.5 * near * (0.4 + vAt.y / vTall), vAt.y + wave.y * 0.5 * near);
    float up = p.y / vTall, crown = length(vec2(p.x, (up - 0.64) / 0.36));
    crown += 0.36 * (soft2(vec2(p.x * 3.2, up * 5.0) + vSeed * 40.0) - 0.5) + 0.2 * (soft2(vec2(p.x * 8.0, up * 13.0) + vSeed * 11.0) - 0.5);
    float leaf = 1.0 - smoothstep(0.86, 1.04, crown), trunk = (1.0 - smoothstep(0.05, 0.09, abs(p.x))) * step(up, 0.5);
    float there = max(leaf, trunk * 0.9);
    if (there < 0.02) discard;
    vec3 c = mix(vec3(0.17, 0.14, 0.10), mix(vec3(0.17, 0.25, 0.10), vec3(0.28, 0.36, 0.15), soft2(vec2(p.x * 4.0, up * 7.0) + vSeed * 17.0)), leaf);
    c *= (0.62 * uShade + 0.38 * uBeam * smoothstep(-0.8, 0.9, up - p.x * 0.5 - 0.2)) * mix(vec3(1.0), uGround, 0.5);
    // The same share of the light comes back from the water as for the sky.
    float glance = 0.045 + 0.955 * pow(1.0 - clamp(eye.y, 0.0, 1.0), 4.2);
    gl_FragColor = vec4(haze(c, vDist), there * clamp(glance * 1.15 + 0.10, 0.0, 0.86) * (1.0 - 0.45 * uStorm));
  }
`;

/** Reeds, tufts, lily pads and stones: many of one shape. `aSpot` is the place and size, `aKind` how it leans, its turn and its color. */
export const plantVertex = /* glsl */ `
  attribute vec4 aSpot; attribute vec4 aKind; attribute vec3 aColor;
  uniform float uTime; uniform float uStorm; uniform float uSway; uniform float uReach;
  varying vec3 vColor; varying vec3 vPos; varying vec3 vNormal2; varying float vDist;
  void main() {
    float c = cos(aKind.y * 6.2832), s = sin(aKind.y * 6.2832);
    vec3 p = position * vec3(aSpot.w, aSpot.w * aKind.z, aSpot.w);
    p.xz = mat2(c, s, -s, c) * p.xz;
    float bend = position.y * position.y * aKind.x;
    p.x += bend * aSpot.w * (0.10 + uSway * ((0.10 + 0.2 * uStorm) * sin(uTime * 1.6 + aSpot.x * 0.35 + aSpot.z * 0.21) + 0.04 * sin(uTime * 3.7 + aSpot.z)));
    p.z += bend * aSpot.w * 0.08 * uSway * sin(uTime * 1.3 + aSpot.z * 0.4);
    vec4 far = modelViewMatrix * vec4(aSpot.xyz, 1.0);
    // Plants sink away at the edge of what is drawn, so none pops up.
    p.y *= 1.0 - smoothstep(uReach * 0.72, uReach, length(far.xyz));
    vColor = aColor * mix(0.78, 1.18, aKind.w); vNormal2 = normalize(vec3(c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z));
    vPos = aSpot.xyz + p;
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const plantFragment = /* glsl */ `
  ${fog}
  ${photo}
  ${sunlight}
  varying vec3 vColor; varying vec3 vPos; varying vec3 vNormal2; varying float vDist;
  void main() {
    float lit = reached(vPos, vec3(0.0, 1.0, 0.0));
    vec3 light = uShade * 0.62 + uBeam * 0.52 * lit * (0.55 + 0.45 * abs(dot(normalize(vNormal2), uSun)));
    vec3 c = mix(vColor, vec3(0.88, 0.90, 0.93), uSnow * 0.55 * smoothstep(0.3, 0.9, vNormal2.y));
    gl_FragColor = vec4(haze(c * light, vDist), 1.0);
  }
`;

/** Concrete, wood and steel of small bridges and pipes. */
export const solidVertex = /* glsl */ `
  attribute vec3 aColor;
  varying vec3 vColor; varying vec3 vPos; varying vec3 vNormal2; varying float vDist;
  void main() {
    vColor = aColor; vPos = position; vNormal2 = normal;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const solidFragment = /* glsl */ `
  ${fog}
  ${photo}
  ${sunlight}
  ${noise}
  varying vec3 vColor; varying vec3 vPos; varying vec3 vNormal2; varying float vDist;
  void main() {
    vec3 n = normalize(vNormal2);
    float lit = max(dot(n, uSun), 0.0) * reached(vPos, n), stain = soft2(vec2(vPos.x + vPos.z, vPos.y * 0.6) * 2.3) * 0.6 + soft2(vec2(vPos.x + vPos.z, vPos.y) * 7.0) * 0.4;
    vec3 light = uShade * mix(vec3(0.46, 0.50, 0.56), vec3(0.64, 0.68, 0.75), 0.5 + 0.5 * n.y) + uBeam * lit * 0.62;
    gl_FragColor = vec4(haze(vColor * (0.84 + 0.3 * stain) * light, vDist), 1.0);
  }
`;
