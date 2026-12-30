import { FLOOR_FAR } from "./floors.ts";
import { patches, scanOf, scans } from "./floor-shader.ts";
import { FLOORS } from "./draft-shapes.ts";
import { lamplight } from "./lamplight.ts";
import { turf } from "./lawn-shaders.ts";
import { fog, sunlight } from "./shaders.ts";
import { nearer } from "./solar-shaders.ts";
import { weathered } from "./weathered.ts";

export const draftVertex = /* glsl */ `
  attribute vec3 aFloor; flat varying vec3 vFloor; varying vec3 vPos; varying float vDist;
  ${nearer}
  void main() {
    vFloor = aFloor; vPos = position;
    vec4 mv = viewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    #ifdef COLORED
    // Its own depth is there already, and is drawn as if nearer too. So its colors come twice as far, and pieces that overlap don't flicker.
    pull(mv, 0.5 + 0.006 * vDist);
    #else
    pull(mv, 0.25 + 0.003 * vDist);
    #endif
  }`;
const is = (...names: (typeof FLOORS)[number][]) => names.map((name) => `kind == ${FLOORS.indexOf(name)}`).join(" || ");
type Color = [red: number, green: number, blue: number];
/** What each kind of stones looks like: its color, the color of the joints, the size of a stone and the width of a joint in meters, how far every second row is shifted, or -1 for stones that lie across each other like the bones of a fish, and how much one stone differs from the next. */
const STONES: Partial<Record<(typeof FLOORS)[number], [color: Color, gap: Color, size: [number, number], wide: number, shift: number, differ: number]>> = {
  stones: [[0.600, 0.585, 0.560], [0.400, 0.430, 0.320], [0.2, 0.1], 0.014, 0.5, 0.20],
  slabs: [[0.735, 0.715, 0.680], [0.460, 0.445, 0.420], [0.6, 0.6], 0.010, 0, 0.10],
  walk: [[0.640, 0.630, 0.610], [0.420, 0.410, 0.390], [0.2, 0.1], 0.006, 0.5, 0.18],
  paved: [[0.560, 0.470, 0.420], [0.360, 0.310, 0.280], [0.2, 0.1], 0.006, -1, 0.26],
  cycle: [[0.590, 0.395, 0.345], [0.380, 0.270, 0.240], [0.2, 0.1], 0.006, 0.5, 0.20],
  gutter: [[0.665, 0.655, 0.635], [0.420, 0.410, 0.390], [0.16, 0.16], 0.010, 0, 0.10],
};
const vec = (...n: number[]) => `vec${n.length}(${n.map((v) => v.toFixed(3)).join()})`;
/** Gardens and streets. A lawn has something fine to show from every height, and the joints between stones turn into their average color before they are finer than a pixel. */
export const draftFragment = /* glsl */ `
  ${fog}
  ${lamplight}
  ${sunlight}
  uniform float uShown, uSway, uBlades; flat varying vec3 vFloor; varying vec3 vPos; varying float vDist;
  ${turf}
  ${weathered}
  /** Light and dark grains from -1 to 1, always about as fine as a pixel of this many meters can show, and up to four times as large. So the ground is as crisp from a plane as from a window, and nothing jumps while someone comes closer. */
  float grain(vec2 p, float px) {
    float fine = clamp(-log2(px * 1.8), -3.0, 7.0), whole = floor(fine), part = fine - whole, sum = 0.0;
    for (int i = 0; i < 3; i++) { float old = float(i) + part; sum += (cloud(p * exp2(whole + 1.0 - float(i)) + float(i) * 17.0) - 0.5) * min(old, 1.0) * (1.0 - smoothstep(0.6, 3.0, old)); }
    return sum * 1.35;
  }
  /** Stones of this size with joints this wide, in the color c, as STONES lists them. */
  vec3 stones(vec2 p, vec2 w, vec3 c, vec3 gap, vec2 size, float wide, float shift, float differ) {
    float seen = 1.0 - smoothstep(0.25, 0.7, max(w.x / size.x, w.y / size.y)), mean = wide / size.x + wide / size.y;
    c = mix(c, gap, mean * (1.0 - seen));
    if (seen <= 0.0) return c;
    vec2 cell, off;
    if (shift < 0.0) {
      vec2 q = p / size.y, one = floor(q); float k = mod(one.x - one.y, 4.0);
      bool lies = k < 1.5; cell = k < 0.5 || k > 2.5 ? one : k < 1.5 ? one - vec2(1.0, 0.0) : one - vec2(0.0, 1.0);
      vec2 side = lies ? vec2(2.0, 1.0) : vec2(1.0, 2.0); off = (0.5 * side - abs(q - cell - 0.5 * side)) * size.y; cell += lies ? 0.0 : 0.37;
    } else { p.x += shift * size.x * mod(floor(p.y / size.y), 2.0); cell = floor(p / size); off = (0.5 - abs(fract(p / size) - 0.5)) * size; }
    w = max(w, vec2(0.001));
    vec2 line = (1.0 - smoothstep(0.5 * wide - 0.5 * w, 0.5 * wide + 0.7 * w, off)) * min(vec2(1.0), 1.4 * wide / w);
    return mix(c * (1.0 + differ * (speck(cell) - 0.5) * seen), gap, max(line.x, line.y) * seen);
  }
  #ifdef SHARP_GROUND
  ${scans}
  ${patches}
  /** The light and dark of a scan of real ground, */
  vec3 real(vec2 p, vec2 dx, vec2 dy, vec2 scan) {
    mat2 turned = mat2(TURNED.x, -TURNED.y, TURNED.y, TURNED.x) / (scan.y * SMALLER);
    return mix(scanAt(vec3(p / scan.y, scan.x), dx / scan.y, dy / scan.y), scanAt(vec3(turned * p, scan.x), turned * dx, turned * dy), patchAt(p, scan, 0.0));
  }
  #endif
  void main() {
    int kind = int(vFloor.x + 0.5); float turn = vFloor.y, own = vFloor.z;
    vec2 at = vPos.xz, p = vec2(cos(turn) * at.x - sin(turn) * at.y, -sin(turn) * at.x - cos(turn) * at.y), w = fwidth(p), dx = dFdx(at), dy = dFdy(at);
    // Seen from the side, a pixel is much longer than it is wide.
    float px = max(0.0005, sqrt(length(dx) * length(dy)) * 0.6 + max(length(dx), length(dy)) * 0.4), g = grain(at, px), much = 0.0; vec2 from = ${scanOf("asphalt")};
    vec3 c; bool soft = ${is("lawn", "verge", "bed")};
    if (${is("lawn", "verge")}) {
      float wild = ${is("verge")} ? 1.0 : 0.0, away = distance(cameraPosition, vPos);
      c = turf(at, own, strip(at, turn, own) * (1.0 - smoothstep(0.12, 0.5, px)), wild) * (1.0 + mix(0.46, 0.13, smoothstep(0.008, 0.2, px)) * (1.0 + 0.4 * wild) * g);
      // Lighter grains are a little yellow, as tips of grass are.
      c = mix(c, c * vec3(1.07, 1.02, 0.86), clamp(g, 0.0, 1.0));
      // Blades take the light from the ground between them. Farther out, only a gust shows that grass moves.
      c *= 1.0 - 0.18 * (1.0 - smoothstep(uBlades * 0.2, uBlades, away)) * (1.0 - uSnow);
      if (vDist < 320.0) c *= 1.0 + 0.16 * (gust(at) - 0.45) * min(uSway, 2.0) * (1.0 - smoothstep(90.0, 320.0, vDist));
      from = ${scanOf("grass")}; much = 0.75;
    }
    else if (${is("bed")}) { float leaves = smoothstep(0.2, 0.5, cloud(at * 1.9)); c = mix(vec3(0.275, 0.230, 0.185), vec3(0.265, 0.345, 0.195), leaves) * (1.0 + 0.45 * g); }
    else if (${is("asphalt")}) { c = vec3(0.415, 0.418, 0.424) * (0.97 + 0.06 * cloud(at * 0.9)) * (1.0 + mix(0.16, 0.06, smoothstep(0.01, 0.12, px)) * g); much = 1.0; }
    else if (${is("gravel")}) { c = vec3(0.640, 0.595, 0.505) * (0.93 + 0.14 * cloud(at * 0.9)) * (1.0 + mix(0.30, 0.10, smoothstep(0.01, 0.15, px)) * g); from = ${scanOf("gravel")}; much = 0.85; }
    else {
      // A kerb is one long stone.
      c = vec3(0.735, 0.728, 0.705); vec3 gap = c, laid = vec3(0.0); vec2 size = vec2(1.0);
      ${Object.entries(STONES).map(([name, [color, gap, size, ...laid]]) => `if (${is(name as keyof typeof STONES)}) { c = ${vec(...color)}; gap = ${vec(...gap)}; size = ${vec(...size)}; laid = ${vec(...laid)}; }`).join("\n      else ")}
      if (laid.x > 0.0) c = stones(p, w, c, gap, size, laid.x, laid.y, laid.z);
      c *= (0.96 + 0.08 * cloud(at * 0.9)) * (1.0 + mix(0.12, 0.05, smoothstep(0.01, 0.12, px)) * g); much = 0.45;
    }
    #ifdef SHARP_GROUND
    // Close by, scans of real ground take the place of the grains.
    float close = uFloorOn * much * (1.0 - smoothstep(${(FLOOR_FAR * 0.3).toFixed(1)}, ${(FLOOR_FAR * 0.9).toFixed(1)}, vDist));
    if (close > 0.0) c *= mix(vec3(1.0), real(at, dx, dy, from), close);
    #endif
    c = weathered(c, vPos, vDist, soft ? 0.85 : 0.6);
    gl_FragColor = vec4(haze(c, vDist), uShown);
  }`;

/** The stems of small trees. */
export const stemVertex = /* glsl */ `
  varying vec3 vOut; varying float vDist;
  void main() { vOut = normal; vec4 mv = viewMatrix * instanceMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
export const stemFragment = /* glsl */ `
  ${fog}
  varying vec3 vOut; varying float vDist;
  void main() { gl_FragColor = vec4(haze(vec3(0.40, 0.33, 0.27) * (0.72 + 0.28 * dot(normalize(vOut), normalize(vec3(-0.62, 0.6, 0.5)))) * uGround, vDist), 1.0); }`;
