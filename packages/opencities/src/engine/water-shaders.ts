import { scans } from "./floor-shader.ts";
import { fog, photo, sunlight } from "./shaders.ts";
import { dome } from "./sky.ts";
import { LAKE } from "./water-shapes.ts";
import { NET } from "./water-waves.ts";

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
  attribute vec4 aFlow; attribute vec4 aWay; attribute vec4 aTint;
  varying vec4 vFlow; varying vec4 vWay; varying vec4 vTint; varying vec3 vPos; varying float vDist;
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

/** Waves from the picture that `wavePicture` makes. Every place that draws them needs `heaven` before this. */
const swell = /* glsl */ `
  uniform sampler2D uWaves; uniform vec2 uBreeze;
  /** How far the spot moves from one pixel to the next. It is worked out once, because waves bend a look at the bed, and because no pixel may guess it inside a branch. */
  struct Step { vec2 x; vec2 y; };
  /** at is a spot, moved how far the waves have come by now, way where they run, wide how many meters the picture covers, and much how steep they are. What comes back is how steep the water is to the east and to the south, and how much of that is lost because the waves there are smaller than a pixel, squared. */
  vec3 swell(vec2 at, Step to, vec2 moved, vec2 way, float wide, float much) {
    mat2 turned = mat2(way.x, -way.y, way.y, way.x) / wide;
    vec3 t = textureGrad(uWaves, turned * (at - moved), turned * to.x, turned * to.y).rgb;
    vec2 s = t.rg * 2.0 - 1.0;
    return vec3((way * s.x + vec2(-way.y, way.x) * s.y) * much, max(0.0, t.b - dot(s, s)) * much * much);
  }
  /** The larger waves run with the wind, and smaller ones a little to its side. The light on the bed moves along with those. */
  vec2 wind() { return normalize(uBreeze); }
  vec2 chop() { vec2 w = wind(); return vec2(0.92 * w.x + 0.39 * w.y, 0.92 * w.y - 0.39 * w.x); }
  const float CHOP = 0.36;
  /** Two or three sizes of waves that cross each other never look the same twice. */
  vec3 lake(vec2 at, Step to) {
    vec2 w = wind(), c = chop();
    vec3 waves = swell(at, to, w * uTime * 0.55, w, 6.3, 0.62) + swell(at, to, c * uTime * CHOP, c, 2.1, 0.7);
    #ifndef SMALL
    vec2 roll = vec2(0.81 * w.x - 0.59 * w.y, 0.81 * w.y + 0.59 * w.x);
    waves += swell(at, to, roll * uTime * 0.95, roll, 19.0, 0.4);
    #endif
    return waves;
  }
  /** How much of the light comes back from water, for a look that meets it at this angle. Waves turn toward the eye, so wild water mirrors less along its surface than a level one. */
  float shine(float facing, float wild) { return 0.02 + 0.98 * pow(1.0 - facing, 5.0 * exp(-2.69 * wild)) / (1.0 + 22.7 * wild * sqrt(wild)); }
`;

/**
 * The surface of water. `vFlow` is how far along the waves of a stream, how far from its middle, how fast it runs (0 in a lake) and how far the shore is, in meters. In a stream that last one counts from the middle.
 * `vWay` is the way the water runs, east and south, the pace of its waves, and how deep it is at most. The pace is the same along a whole stream: see `currentOf`. The fourth number of `vTint` is how high the shore stands around it, in tens of meters.
 */
export const surfaceFragment = /* glsl */ `
  ${fog}
  ${photo}
  ${sunlight}
  ${heaven}
  ${noise}
  ${dome}
  ${swell}
  #ifdef SHARP_GROUND
  ${scans}
  #endif
  /** From how many meters away the bed no longer shows. */
  #ifdef SMALL
  const float BED = 60.0;
  #else
  const float BED = 110.0;
  #endif
  varying vec4 vFlow; varying vec4 vWay; varying vec4 vTint; varying vec3 vPos; varying float vDist;
  /** How far the waves of a stream have moved by now. Anything that runs along with the water counts from this. */
  float gone;
  /** The ripples of a stream run along with it and cross, because they start at both banks. */
  vec3 brook(vec2 at, Step to) { return swell(at, to, vec2(gone, 0.0), vec2(0.90, 0.44), 2.3, 0.72) + swell(at, to, vec2(gone * 0.66, 0.0), vec2(0.94, -0.34), 1.3, 0.62); }
  /** Large soft spots in no direction. The picture of the waves can't make them, because its waves mostly run one way, and from above a lake would be full of stripes. */
  float spots(vec2 at) { return 0.6 * soft2(at) + 0.4 * soft2(at * 3.6 + 7.0); }
  /** Small patches from the same picture. at counts in widths of it. */
  float patches(vec2 at) { return textureLod(uWaves, at, 2.5).g; }
  /** How deep a stream is this far from its middle. */
  float bedOf(float side) { side /= vFlow.w; return max(0.0, vWay.w * (1.0 - side * side)); }
  void main() {
    gone = uTime * vWay.z;
    float runs = step(0.001, vFlow.z), shore = max(0.0, vFlow.w - abs(vFlow.y) * runs), tall = vTint.a * 10.0;
    vec3 eye = normalize(cameraPosition - vPos);
    vec2 aside = vec2(vWay.y, -vWay.x), at = mix(vPos.xz, vFlow.xy, runs);
    Step ground = Step(dFdx(vPos.xz), dFdy(vPos.xz)), to = Step(dFdx(at), dFdy(at));
    vec3 waves; float strong;
    if (runs > 0.5) {
      waves = brook(at, to); strong = 0.24 + 0.24 * min(vFlow.z, 2.0);
      waves.xy = vWay.xy * waves.x + aside * waves.y;
    } else {
      // Gusts roughen a lake in patches.
      float gust = smoothstep(0.32, 0.70, spots((vPos.xz - wind() * uTime * 1.25) / 52.0));
      waves = lake(at, to); strong = (0.15 + 0.26 * gust) * (0.25 + 0.75 * smoothstep(0.0, 4.0, shore)) * sqrt(uSway);
    }
    strong *= 1.0 + 0.7 * uStorm;
    vec2 slope = waves.xy * strong;
    float rough = 0.0004 + 0.5 * strong * strong * waves.z;
    // Rings of raindrops.
    if (uWet > 0.05) {
      rough += 0.004 * uWet;
      if (vDist < 160.0) for (int k = 0; k < 2; k++) {
        vec2 p = vPos.xz * 1.6 + float(k) * 13.7, cell = floor(p);
        float born = dots2(cell + float(k) * 31.0), age = fract(uTime * 0.9 + born);
        vec2 off = fract(p) - 0.5 - 0.3 * (vec2(dots2(cell + 3.0), dots2(cell + 7.0)) - 0.5);
        float r = length(off), ring = sin((r - age * 0.45) * 46.0) * smoothstep(0.07, 0.0, abs(r - age * 0.45)) * (1.0 - age);
        slope += off / max(r, 0.01) * ring * 0.5 * uWet * (1.0 - smoothstep(60.0, 160.0, vDist));
      }
    }
    // Where the waves change much from one pixel to the next, they count as rough too. Otherwise a glint is either white or not there, with hard corners.
    vec2 nextX = dFdx(slope), nextY = dFdy(slope);
    rough += min(0.3 * (dot(nextX, nextX) + dot(nextY, nextY)), 0.02);
    float wild = sqrt(rough);
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    // Nobody sees the back of a wave, so it turns until it just faces the eye.
    n = normalize(n + eye * max(0.05 - dot(n, eye), 0.0));
    float glance = shine(max(dot(n, eye), 0.0), wild);
    vec3 up = reflect(-eye, n);
    // A look that goes down meets the next wave and from there the sky. It turns around softly, or every steep wave gets a dark rim.
    up.y = sqrt(up.y * up.y + 0.1 * strong * strong) + wild;
    up = normalize(up);
    float lit = unblocked(vPos + vec3(0.0, 0.4, 0.0), vec3(0.0, 1.0, 0.0)), sunny = lit * (1.0 - uStorm);

    // What the water mirrors: the sky with its clouds, and low down the bank on the other side, in the colors that the photo has there.
    vec3 mirror = heaven(up);
    mirror = clouded(mirror, up, mirror, vec3(0.0), 0.0, 0.0, uStorm);
    float flatly = max(length(up.xz), 0.001), rise = up.y / flatly;
    vec2 across = vPos.xz + up.xz / flatly * (shore * 1.25 + 1.0);
    #ifdef PHOTO
    vec3 bank = mix(vec3(0.24, 0.27, 0.17), fromAbove(across), 0.55 * uPhoto) * 0.62 * uGround;
    #else
    vec3 bank = vec3(0.24, 0.27, 0.17) * 0.62 * uGround;
    #endif
    // How far the mirrored look goes until it meets a bank. Along a stream it finds none for a long way.
    float open = mix(shore * 1.5 + 0.7, (shore + abs(vFlow.y) + 0.5) / max(0.12, abs(dot(up.xz / flatly, aside))), runs);
    float hidden = 1.0 - smoothstep(0.55, 1.25, rise * open / max(tall, 0.3));
    mirror = mix(mirror, bank, mix(0.86, 0.6, runs) * hidden);

    // How deep it is here, and where the look meets the bed, because water bends it.
    float close = 1.0 - smoothstep(BED * 0.5, BED, vDist), deep = runs > 0.5 ? bedOf(vFlow.y) : min(vWay.w, shore * ${LAKE.slope.toFixed(2)});
    vec3 down = refract(-eye, n, 0.75);
    down.y = max(-down.y, 0.4);
    vec2 bent = down.xz / down.y * deep * close;
    if (runs > 0.5) deep = bedOf(vFlow.y + dot(bent, aside));
    // Silt and weed swallow light, blue the most, then red.
    vec3 seen = exp(-vec3(1.65, 1.28, 2.35) * deep * (1.0 / down.y + 1.15)), bed = vec3(0.31, 0.26, 0.18);
    float still = spots(vPos.xz / 24.0 + 3.0);
    if (close > 0.0 && seen.g > 0.06) {
      vec2 spot = vPos.xz + bent;
      vec3 stones = vec3(0.62 + 0.76 * patches(spot / 3.0));
      #ifdef SHARP_GROUND
      // Gravel in patches, with mud between it.
      if (uFloorOn > 0.5) stones *= mix(vec3(1.0), pebbles(spot, ground.x, ground.y), mix(0.35, 0.8, runs) * smoothstep(0.38, 0.6, patches(spot / 19.0 + 0.7)));
      #endif
      // The waves are lenses, and the light they gather on the bed runs along with them. Here and there a flat spot leaves none.
      float sunlit = sunny * (1.0 - uNight) * smoothstep(0.03, 0.2, deep);
      if (sunlit > 0.01) {
        const float WIDE = 5.6;
        // Along and across a stream, or along and across the wind on a lake, so the lines lie across the way they move.
        vec2 over = at + vec2(dot(bent, vWay.xy), dot(bent, aside)) - vec2(gone, 0.0); Step far = to;
        if (runs < 0.5) {
          vec2 way = chop(); mat2 turned = mat2(way.x, -way.y, way.y, way.x);
          over = turned * spot - vec2(uTime * CHOP, 0.0); far = Step(turned * to.x, turned * to.y);
        }
        // Turned away from that a little, or all lines of a stream would lie straight across it.
        const mat2 ONE = mat2(0.90, -0.44, 0.44, 0.90) / WIDE, OTHER = mat2(0.42, 0.91, -0.91, 0.42) * 0.23;
        float net = textureGrad(uWaves, ONE * over, ONE * far.x, ONE * far.y).a;
        #ifndef SMALL
        net = mix(net, min(net, textureGrad(uWaves, OTHER * over + 0.4 + uTime * 0.013, OTHER * far.x, OTHER * far.y).a) * 1.6, 0.6);
        #endif
        stones *= mix(1.0, 0.8 + ${(0.42 * NET).toFixed(2)} * net, sunlit * smoothstep(0.35, 0.62, patches(over / 17.0)));
      }
      bed *= mix(vec3(1.0), stones, close);
    }
    // Between houses and under trees it is as dark as its banks.
    lookAround(vPos, vPos, 0.0);
    vec3 light = uGround * grounded(sunny), c = mix(vTint.rgb * (0.72 + 0.56 * still), bed, seen);
    c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - lit)) * light;

    c = mix(c, mirror, glance * mix(1.0, 0.85, uStorm));
    // The sun on the waves. How many of the little faces mirror it says how bright it is: single sparks close by, and a broad path where they are too small to see.
    if (sunny > 0.0) {
      vec3 between = normalize(normalize(uDisc) + eye);
      vec2 off = between.xz / max(between.y, 0.05) + slope;
      float spread = rough + 0.0016, glint = exp(-dot(off, off) / (2.0 * spread)) / (6.2832 * spread) * shine(max(dot(between, eye), 0.0), 0.0) / (4.0 * pow(max(between.y, 0.3), 4.0) * max(eye.y, 0.12));
      c += uGlare * 1.15 * (1.0 - exp(-0.4 * glint)) * sunny * (1.0 - 0.8 * hidden);
    }

    // White water where a stream drops, and lines of foam along the current.
    float foam = 0.0;
    if (runs > 0.5 && vDist < 620.0) {
      float line = soft2(vec2(vFlow.x * 0.55 - gone * 0.9, vFlow.y * 5.5));
      foam = (smoothstep(0.9, 2.2, vFlow.z) * smoothstep(0.58, 0.86, line * 0.75 + 0.35 * (0.5 + waves.x)) + 0.10 * smoothstep(0.78, 0.92, line) * smoothstep(0.35, 0.9, vFlow.z)) * (1.0 - smoothstep(90.0, 620.0, vDist));
      c = mix(c, vec3(0.86, 0.88, 0.86) * light * mix(0.7, 1.0, lit), foam * 0.75);
    }
    // Ice along the shore when it snows.
    float ice = uSnow * smoothstep(5.0, 1.0, shore + 3.0 * still) * (1.0 - runs);
    c = mix(c, vec3(0.80, 0.86, 0.90) * light, 0.75 * ice);

    // It ends softly on the wet bank, and laps at it. From far away a narrow stream should still read as water.
    float solid = mix(smoothstep(0.0, 0.3, shore + 0.05 * (waves.x + waves.y) * close), 1.0, smoothstep(60.0, 300.0, vDist));
    gl_FragColor = vec4(haze(c, vDist), max(solid, max(foam, ice)));
  }
`;

/** How much wider and taller than the tree the shape is on which it is drawn, so waves can pull its picture apart. */
const MIRROR = [1.5, 1.12];
/** Trees on the shore, upside down in the water. Each is a flat shape that turns toward the eye. `aTree` is its place, the water's height and how high it reaches above that. */
export const mirrorVertex = /* glsl */ `
  attribute vec4 aTree; attribute vec2 aLook;
  varying vec2 vAt; varying vec3 vPos; varying float vDist; varying float vSeed; varying float vTall;
  void main() {
    float wide = aLook.x;
    vec2 away = normalize(aTree.xy - cameraPosition.xz), side = vec2(-away.y, away.x);
    vAt = vec2(position.x * wide * ${MIRROR[0].toFixed(2)}, position.y * aTree.w * ${MIRROR[1].toFixed(2)}); vSeed = aLook.y; vTall = aTree.w;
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
  ${swell}
  varying vec2 vAt; varying vec3 vPos; varying float vDist; varying float vSeed; varying float vTall;
  void main() {
    vec3 eye = normalize(cameraPosition - vPos);
    // Where the look through this point meets the water, which is where the waves bend it.
    vec2 at = mix(vPos.xz, cameraPosition.xz, vAt.y / max(cameraPosition.y - vPos.y, 0.01)), ahead = -normalize(eye.xz + 0.0001);
    Step to = Step(dFdx(at), dFdy(at));
    // Most of the shape is empty around the tree, farther than waves pull it.
    if (length(vec2(vAt.x, (vAt.y / vTall - 0.64) / 0.5)) > 1.3 && (abs(vAt.x) > 0.45 || vAt.y > 0.6 * vTall)) discard;
    vec3 waves = lake(at, to);
    vec2 slope = waves.xy * sqrt(uSway) * min(distance(at, vPos.xz) / vTall, 1.0);
    vec2 p = vec2(vAt.x + dot(slope, vec2(-ahead.y, ahead.x)) * 0.35, vAt.y + dot(slope, ahead) * vTall * 0.2);
    float up = p.y / vTall, crown = length(vec2(p.x, (up - 0.64) / 0.36));
    crown += 0.36 * (soft2(vec2(p.x * 3.2, up * 5.0) + vSeed * 40.0) - 0.5) + 0.2 * (soft2(vec2(p.x * 8.0, up * 13.0) + vSeed * 11.0) - 0.5);
    float leaf = 1.0 - smoothstep(0.82, 1.08, crown), trunk = (1.0 - smoothstep(0.05, 0.09, abs(p.x))) * step(up, 0.5);
    float there = max(leaf, trunk * 0.9) * smoothstep(${MIRROR[0].toFixed(2)}, ${(MIRROR[0] - 0.35).toFixed(2)}, abs(vAt.x));
    if (there < 0.02) discard;
    vec3 c = mix(vec3(0.17, 0.14, 0.10), mix(vec3(0.17, 0.25, 0.10), vec3(0.28, 0.36, 0.15), soft2(vec2(p.x * 4.0, up * 7.0) + vSeed * 17.0)), leaf);
    c *= (0.62 * uShade + 0.38 * uBeam * smoothstep(-0.8, 0.9, up - p.x * 0.5 - 0.2)) * mix(vec3(1.0), uGround, 0.5) * 0.85;
    // Light comes back from the water as it does for the sky, and a little more, or the trees would be too faint to see.
    float glance = shine(clamp(eye.y, 0.0, 1.0), 0.06);
    gl_FragColor = vec4(haze(c, vDist), there * clamp(glance * 1.6 + 0.12, 0.0, 0.86) * (1.0 - 0.45 * uStorm));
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
    lookAround(vPos, vec3(0.0));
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
  uniform float uStorm; varying vec3 vColor; varying vec3 vPos; varying vec3 vNormal2; varying float vDist;
  void main() {
    vec3 n = normalize(vNormal2);
    lookAround(vPos, n);
    float lit = max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75) * reached(vPos, n), stain = soft2(vec2(vPos.x + vPos.z, vPos.y * 0.6) * 2.3) * 0.6 + soft2(vec2(vPos.x + vPos.z, vPos.y) * 7.0) * 0.4;
    vec3 light = skylit(uShade * overcast(mix(vec3(0.46, 0.50, 0.56), vec3(0.64, 0.68, 0.75), 0.5 + 0.5 * n.y), uStorm), n) + uBeam * lit * 0.62;
    gl_FragColor = vec4(haze(vColor * (0.84 + 0.3 * stain) * light, vDist), 1.0);
  }
`;
