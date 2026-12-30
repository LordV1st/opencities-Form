import { fog, sunlight } from "./shaders.ts";

export const nearVertex = /* glsl */ `
  attribute vec4 aColor; attribute vec2 aPicture; attribute float aKind;
  varying vec3 vPos; varying vec3 vNear; varying vec3 vNormal2; varying vec4 vColor2; varying vec2 vPicture; varying float vDist; flat varying int vKind; flat varying int vSpot;
  void main() {
    vec4 at = modelMatrix * vec4(position, 1.0);
    vPos = at.xyz; vNear = position * modelMatrix[0][0]; vNormal2 = normal; vColor2 = aColor; vPicture = aPicture * 32.0;
    int kind = int(aKind + 0.5);
    vKind = kind & 15; vSpot = kind >> 4;
    vec4 mv = viewMatrix * at;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

/**
 * A room behind a window, found by following the look through the glass to the first thing it meets. So shelves, lamps and curtains move against each other as people walk past, without a single triangle.
 * `at` is where the glass is in the room, in meters from its left wall and its ceiling, and `ray` points right, down and in. `kind` is the room: 0 a library with books, 1 the same with red curtains, 2 an office with blinds, 3 an attic, 4 a hall with stairs, 5 a gym.
 * `own` comes from the model: where the middle of the window is, how far curtains or a blind are closed, and a number that makes each room different.
 */
const rooms = /* glsl */ `
  vec3 spines(vec2 q, float seed, float fine) {
    // Rows of books on boards, 33 cm apart. Some lean out of their row, and some boards are half empty.
    float row = floor(q.y / 0.33), up = 0.33 - mod(q.y, 0.33), bay = floor(q.x / 0.92), n = floor(q.x / 0.032), one = hash(vec3(n, row, seed)), tall = 0.19 + 0.085 * hash(vec3(floor(n / 3.0), row, seed + 3.0));
    float full = step(fract(q.x / 0.92), 0.45 + 0.6 * hash(vec3(bay, row, seed + 9.0))), edge = fract(q.x / 0.032);
    vec3 dye = one < 0.2 ? vec3(0.55, 0.16, 0.12) : one < 0.36 ? vec3(0.14, 0.25, 0.42) : one < 0.5 ? vec3(0.78, 0.72, 0.58) : one < 0.62 ? vec3(0.2, 0.36, 0.24) : one < 0.74 ? vec3(0.8, 0.55, 0.16) : one < 0.88 ? vec3(0.84, 0.84, 0.82) : vec3(0.16, 0.15, 0.17);
    dye *= 0.8 + 0.4 * hash(vec3(n, row, seed + 5.0));
    float light = 1.0 - 0.45 * smoothstep(0.3, 0.0, 0.5 - abs(edge - 0.5));
    vec3 book = mix(vec3(0.42, 0.37, 0.32), mix(dye * light, dye + 0.35, 0.7 * step(abs(up - tall * 0.7), 0.012)), fine), gap = vec3(0.13, 0.11, 0.095), board = vec3(0.72, 0.68, 0.6);
    vec3 c = up < 0.025 ? board : up - 0.025 < tall && full > 0.5 ? book : gap;
    return abs(fract(q.x / 0.92) - 0.5) > 0.485 ? board * 0.9 : c;
  }
  vec3 roomBehind(vec2 at, vec3 ray, int kind, vec3 own, float px, out float glow) {
    float seed = own.b * 255.0, share = own.g * 255.0, middle = own.r * 12.75; glow = 0.0;
    ray.z = max(ray.z, 0.02);
    vec3 size = kind == 3 ? vec3(6.0, 2.7, 4.2) : kind == 4 ? vec3(4.8, 4.6, 6.5) : kind == 5 ? vec3(9.0, 3.35, 8.0) : vec3(5.4, 3.35, 5.6);
    // Curtains and blinds hang right behind the glass.
    if (share > 0.5) {
      vec2 q = at + ray.xy * (0.14 / ray.z); float off = abs(q.x - middle);
      if (share < 100.0) {
        float open = 0.62 * (1.0 - share / 100.0) - 0.04 * sin(q.y * 1.7 + seed);
        if (off > open) { float fold = 0.5 + 0.5 * sin((off * 46.0 + sin(q.y * 1.3 + seed) * 0.8)); glow = 0.35; return vec3(0.5, 0.07, 0.055) * (0.45 + 0.6 * fold); }
      } else if (off < 0.66 && q.y < (share - 100.0) * 0.028) { float slat = fract(q.y / 0.05), fine = 1.0 - smoothstep(0.012, 0.035, px); glow = 0.5; return vec3(0.79, 0.77, 0.7) * mix(0.82, 0.62 + 0.4 * smoothstep(0.0, 0.7, slat), fine); }
    }
    vec3 wall = (step(0.0, ray) * size - vec3(at, 0.0)) / (abs(ray) + 1e-5) * sign(ray + 1e-6);
    float t = min(wall.x, min(wall.y, wall.z)), fine = 1.0 - smoothstep(0.008, 0.026, px * 1.6);
    vec3 q = vec3(at, 0.0) + ray * t, c;
    // Shelves that stand in the room, as high as a person can reach.
    float row = 1.5 + 0.5 * hash(vec3(seed, 2.0, 7.0)), low = size.y - 1.62; bool found = false;
    if (kind < 2) for (int i = 0; i < 2; i++) {
      float d = (row + float(i) * 1.75) / ray.z; vec2 p = at + ray.xy * d; float side = p.x - 0.5 - 0.6 * float(i);
      if (!found && d < t && p.y > low && side > 0.0 && side < 3.4) { found = true; t = d; c = p.y < low + 0.03 ? vec3(0.75, 0.7, 0.62) : spines(vec2(p.x, p.y - low + 0.03), seed + float(i), fine); }
    }
    if (kind == 2) { // A desk with a screen.
      float d = 1.3 / ray.z; vec2 p = at + ray.xy * d; float x = p.x - size.x * 0.5;
      if (d < t && abs(x) < 0.85 && p.y > size.y - 0.74 && p.y < size.y - 0.7) { found = true; t = d; c = vec3(0.6, 0.48, 0.34); }
      else if (d < t && abs(x - 0.2) < 0.27 && p.y > size.y - 1.2 && p.y < size.y - 0.86) { found = true; t = d; c = vec3(0.07, 0.08, 0.1); }
    }
    if (kind == 4) { // Stairs that climb to the back, with a rail.
      float d = 3.2 / ray.z; vec2 p = at + ray.xy * d; float up = size.y - p.y, climb = (p.x - 0.9) * 0.62;
      if (d < t && p.x > 0.9 && p.x < 4.4) { float stepped = floor((p.x - 0.9) / 0.28 + 1.0) * 0.174; if (up < stepped) { found = true; t = d; c = vec3(0.5, 0.38, 0.27) * (up > stepped - 0.03 ? 1.4 : 0.8); } else if (abs(up - climb - 1.05) < 0.03 || (up < climb + 1.05 && abs(fract((p.x - 0.9) / 0.14) - 0.5) < 0.09)) { found = true; t = d; c = vec3(0.32, 0.22, 0.15); } }
    }
    if (kind == 5) for (int i = 0; i < 2; i++) { // Two rows of machines: a frame with a bar across its top, a stack of weights, and a padded seat with a back.
      float d = (1.5 + 2.2 * float(i)) / ray.z; vec2 p = at + ray.xy * d; float one = hash(vec3(floor(p.x / 1.7), float(i), seed)), x = fract(p.x / 1.7) * 1.7 - 0.85, up = size.y - p.y, tall = 1.5 + 0.65 * one;
      if (found || d > t || one > 0.86 || up > tall) continue;
      bool steel = abs(abs(x) - 0.42) < 0.035 || (abs(x) < 0.45 && up > tall - 0.08) || (abs(x) < 0.5 && up < 0.07), stack = abs(x - 0.27) < 0.11 && up < 0.62 + 0.4 * one, pad = (abs(x + 0.12) < 0.2 && abs(up - 0.5) < 0.05) || (abs(x + 0.27) < 0.06 && up > 0.5 && up < 1.2);
      if (steel || stack || pad) { found = true; t = d; c = pad ? vec3(0.1, 0.1, 0.11) + step(0.6, one) * vec3(0.45, 0.08, 0.03) : steel ? vec3(0.3, 0.31, 0.33) : vec3(0.12, 0.125, 0.135) * (1.0 + 0.7 * step(fract(up / 0.06), 0.16) * fine); }
    }
    if (!found) {
      if (t == wall.y) {
        if (ray.y > 0.0) { c = kind == 5 ? vec3(0.17, 0.175, 0.185) : kind < 2 ? vec3(0.42, 0.4, 0.37) : vec3(0.48, 0.35, 0.23) * (1.0 - 0.25 * step(fract(q.x / 0.18), 0.05) * fine); }
        else {
          c = vec3(0.86, 0.85, 0.81);
          // Two rows of long lamps on the ceiling.
          vec2 lamp = vec2(abs(fract(q.x / 2.2) - 0.5) * 2.2, abs(fract(q.z / 1.9) - 0.5) * 1.9);
          if (kind == 3) c = vec3(0.4, 0.3, 0.21) * (0.7 + 0.5 * step(0.14, fract(q.x / 0.8))); else if ((kind < 3 || kind == 5) && lamp.x < 0.08 && lamp.y < 0.6) { glow = 1.0; return vec3(1.0, 0.98, 0.92); }
        }
      } else {
        vec2 p = t == wall.x ? vec2(q.z, q.y) : q.xy; float high = size.y - p.y;
        c = kind == 3 ? vec3(0.62, 0.57, 0.5) : vec3(0.83, 0.8, 0.73);
        if (kind < 2 && high < 2.25) c = spines(vec2(p.x, p.y - size.y + 2.25), seed + (t == wall.x ? 21.0 : 33.0), fine);
        else if (kind == 2 && high < 2.0 && t == wall.z) c = spines(vec2(p.x, p.y - size.y + 2.0), seed + 41.0, fine);
        else if (kind == 3 && high < 1.1 + 0.4 * hash(vec3(floor(p.x / 0.6), seed, 1.0))) c = vec3(0.5, 0.39, 0.27) * (0.6 + 0.5 * hash(vec3(floor(p.x / 0.6), floor(high / 0.35), seed)));
        else if (kind == 5) c = mix(vec3(0.21, 0.205, 0.2), vec3(0.33, 0.33, 0.32), step(0.4, high) * step(high, 2.4) * step(0.03, fract(p.x / 1.5))); // Mirrors along the walls.
        else if (kind != 3 && t == wall.z && abs(high - 1.85) < 0.35 && abs(p.x - size.x * 0.6) < 0.3) c = mix(vec3(0.2, 0.34, 0.45), vec3(0.75, 0.55, 0.3), hash(vec3(seed, floor(p.x * 5.0), floor(high * 5.0))));
      }
    }
    // Daylight reaches only so far in.
    return c * (0.3 + 0.7 * exp(-max(0.0, t * ray.z) * 0.42));
  }
`;

/** 0 stone blocks, 1 smooth stone, 2 brick, 3 slate and lead, 4 paint, 5 metal, 6 gold, 7 dull things, 8 glass, 9 lamps, 10 a picture that is lit after dark, 11 any other picture, 12 a picture with relief, 13 the same on sheet metal, 14 a picture behind a pane of glass, such as a window with its curtains, 15 a window with a real room behind it. */
export const nearFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform vec3 uTone[4]; uniform float uHelp; uniform float uStorm; uniform vec3 uSky; uniform vec3 uMid;
  uniform sampler2D uSheet; uniform sampler2D uMeans; uniform sampler2D uOwnMap; uniform mat4 uOwnView; uniform float uOwnCell; uniform float uFoot;
  varying vec3 vPos; varying vec3 vNear; varying vec3 vNormal2; varying vec4 vColor2; varying vec2 vPicture; varying float vDist; flat varying int vKind; flat varying int vSpot;
  uniform vec4 uSpots[16]; uniform float uShine[16];
  float hash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  ${rooms}
  float own(vec3 p, vec3 n) {
    vec3 s = (uOwnView * vec4(p + n * uOwnCell * 1.6, 1.0)).xyz * 0.5 + 0.5;
    // Paving can reach far beyond the light shape that the shadow picture covers. Nothing there is in the landmark's own shadow.
    if (max(abs(s.x - 0.5), abs(s.y - 0.5)) > 0.495 || s.z > 1.0) return 1.0;
    vec2 size = vec2(textureSize(uOwnMap, 0)), at = s.xy * size - 0.5, f = fract(at);
    float open = 0.0;
    for (int i = -1; i <= 2; i++) for (int j = -1; j <= 2; j++) open += (i == -1 ? 1.0 - f.x : i == 2 ? f.x : 1.0) * (j == -1 ? 1.0 - f.y : j == 2 ? f.y : 1.0) * step(s.z - 0.0006, texture2D(uOwnMap, (floor(at) + 0.5 + vec2(float(i), float(j))) / size).r);
    return open / 9.0;
  }
  void main() {
    vec3 n = normalize(vNormal2), eye = normalize(cameraPosition - vPos), paint = vColor2.rgb;
    // Which way the triangle itself faces decides which side is seen.
    vec3 flat2 = normalize(cross(dFdx(vPos), dFdy(vPos)));
    if (dot(flat2, eye) < 0.0) flat2 = -flat2;
    if (dot(n, flat2) < 0.0) n = -n;
    float open = clamp(vColor2.a * 255.0 / 248.0, 0.0, 1.0), px = max(length(dFdx(vNear)), length(dFdy(vNear))), rough = 0.9, shine = 0.0, lamp = 0.0, cover = 1.0;
    bool wall = abs(n.y) < 0.6;
    vec2 along = normalize(vec2(-n.z, n.x) + 1e-5), at = vec2(dot(vNear.xz, along), vNear.y);
    if (vKind == 15) {
      // The look, bent a little by the glass: right, down and in, as seen from outside.
      vec3 ray = vec3(-(eye.x * n.z - eye.z * n.x) / max(length(n.xz), 0.01), eye.y, dot(eye, n));
      float glow; paint = roomBehind(vPicture, ray, vSpot, vColor2.rgb, px / max(ray.z, 0.2), glow);
      lamp = step(0.45, hash(vec3(vColor2.b * 255.0, float(vSpot), 3.0))); paint *= mix(0.62, 1.0, glow); rough = 0.05; shine = 0.13;
    } else if (vKind >= 10) {
      // A picture can repeat. From far away it stays inside its own spot on the sheet.
      vec4 spot = uSpots[vSpot]; vec2 dx = dFdx(vPicture), dy = dFdy(vPicture); float wide = max(1.0, 8.0 * max(length(dx), length(dy)));
      // Smaller than that, a pattern would shimmer, so it fades to its average.
      float blur = smoothstep(1.0, 3.0, wide); vec2 here = spot.xy + fract(vPicture) * spot.zw;
      vec4 c = textureGrad(uSheet, here, dx * spot.zw / wide, dy * spot.zw / wide);
      if (blur > 0.0) c = mix(c, texelFetch(uMeans, ivec2(vSpot, 0), 0), blur);
      // Up close the edge of a cutout is sharp. Far away a mesh lets part of the light through.
      if (vKind < 12) {
        cover = mix(clamp((c.a - 0.5) / max(fwidth(c.a), 0.001) + 0.5, 0.0, 1.0), c.a, max(blur, smoothstep(0.02, 0.1, max(length(dx), length(dy)))));
        if (cover < 0.05) discard;
      }
      paint *= c.rgb; rough = 0.5; lamp = 0.9;
      if (vKind == 14) { rough = 0.06; shine = 0.3; vec3 room = floor(vColor2.rgb * 255.0 + 0.5); lamp = step(0.42, hash(room)) * (0.5 + 0.5 * hash(room + 7.0)); }
      else if (vKind >= 12) {
        // The picture's alpha is how far each spot stands out, up to 5 cm. It bends the light, as joints, seams and the round heads of cobbles do.
        float close = (1.0 - blur) * (1.0 - smoothstep(0.02, 0.07, px));
        if (close > 0.0) {
          vec3 sx = dFdx(vNear), sy = dFdy(vNear), rx = cross(sy, n), ry = cross(n, sx); float det = dot(sx, rx);
          vec2 gx = dx * spot.zw, gy = dy * spot.zw;
          float hx = textureGrad(uSheet, here + gx, gx, gy).a - c.a, hy = textureGrad(uSheet, here + gy, gx, gy).a - c.a;
          vec3 bent = normalize(abs(det) * n - sign(det) * 0.05 * (hx * rx + hy * ry));
          n = normalize(mix(n, bent, close));
        }
        rough = 0.9;
        if (vKind == 13) { rough = 0.6; shine = 0.09; }
        if (wall) paint *= 1.0 - 0.07 * smoothstep(0.5, 0.9, noise(vNear * vec3(1.1, 0.1, 1.1)));
        paint *= (0.94 + 0.12 * noise(vNear * 0.35)) * mix(vec3(0.9, 0.88, 0.85), vec3(1.0), smoothstep(0.05, 0.5, open));
      }
    } else if (vKind <= 3 || vKind == 7) {
      // Weather: broad patches, streaks under ledges, and a fine grain up close.
      float broad = noise(vNear * 0.21) * 0.6 + noise(vNear * 0.9) * 0.4, grain = 1.0 - smoothstep(0.03, 0.12, px);
      paint *= 0.95 + 0.2 * broad;
      // Limestone is warmer than the open sky makes it look.
      if (vKind < 2) paint = pow(paint, vec3(0.86)) * vec3(1.03, 1.0, 0.94);
      if (wall) paint *= 1.0 - 0.12 * smoothstep(0.55, 0.85, noise(vNear * vec3(1.1, 0.1, 1.1)));
      if (grain > 0.0) paint *= 1.0 + (noise(vNear * 11.0) - 0.5) * 0.16 * grain;
      if (wall && (vKind == 0 || vKind == 2)) {
        vec2 block = vKind == 0 ? vec2(1.1, 0.42) : vec2(0.225, 0.075);
        float row = floor(at.y / block.y), sharp = 1.0 - smoothstep(block.y * 0.16, block.y * 0.5, px);
        if (sharp > 0.0) {
          vec2 q = vec2(at.x / block.x + mod(row, 2.0) * 0.5, at.y / block.y), f = fract(q), gap = min(f, 1.0 - f) * block;
          float joint = 1.0 - smoothstep(0.0, max(block.y * 0.06, px * 1.2), min(gap.x, gap.y)), one = hash(vec3(floor(q.x), row, 5.0));
          paint *= 1.0 + (one - 0.5) * (vKind == 0 ? 0.13 : 0.36) * sharp;
          paint *= 1.0 - joint * 0.26 * sharp;
        }
      }
      if (vKind == 3) {
        float seam = fract(at.x / 0.6), sharp = 1.0 - smoothstep(0.08, 0.3, px);
        paint *= 1.0 - 0.2 * sharp * (1.0 - smoothstep(0.03, 0.09, min(seam, 1.0 - seam)));
        rough = 0.6; shine = 0.12;
      }
      // Rain washes what it reaches and leaves soot where it doesn't.
      paint *= mix(vec3(0.88, 0.86, 0.82), vec3(1.0), smoothstep(0.05, 0.5, open));
    } else if (vKind == 4) { rough = 0.35; shine = 0.14; paint *= 0.95 + 0.1 * noise(vNear * 0.8); }
    else if (vKind == 5) { rough = 0.4; shine = 0.4; }
    else if (vKind == 6) { rough = 0.3; shine = 0.55; paint *= 0.9 + 0.2 * noise(vNear * 1.3); }
    else if (vKind == 8) { rough = 0.08; shine = 0.5; vec3 room = floor(vNear * vec3(0.62, 0.3, 0.62) + n * 0.01); lamp = step(0.55, hash(room)) * (0.4 + 0.6 * hash(room + 7.0)); }
    else lamp = 1.0;
    paint = mix(paint, vec3(dot(paint, vec3(0.3, 0.59, 0.11))), 0.12);
    if (n.y > 0.35) paint = mix(paint, vec3(1.1), uSnow * 0.9 * open * smoothstep(0.35, 0.7, n.y));

    vec3 tone = uTone[3];
    paint = mix(paint, tone, uHelp * 0.6);

    lookAround(vPos, n, vPos);
    float facing = max(dot(n, uSun), 0.0), sun = facing * (1.0 - uStorm * 0.75);
    if (sun > 0.0) {
      sun *= own(vPos, flat2);
      #ifdef PHOTO
      // Other buildings' shadows, looked up a little way out so the plain shape doesn't shade the detailed one.
      if (sun > 0.0) sun *= reached(vPos + uSun * 6.0, n);
      #endif
    }
    float bare = sqrt(open);
    vec3 ambient = uShade * overcast(mix(vec3(0.50, 0.52, 0.57), vec3(0.62, 0.67, 0.76), 0.5 + 0.5 * n.y), uStorm);
    ambient = skylit(ambient * 1.24, ambient * mix(0.5, 1.24, bare), bare, n);
    // Light the ground sends back up warms the underside of ledges.
    ambient += uBeam * vec3(0.10, 0.085, 0.06) * (0.5 - 0.5 * n.y) * open;
    vec3 lit = paint * (ambient + uBeam * sun * 0.68);
    // Pale stone in full sun keeps its joints and carving instead of turning white.
    lit = mix(lit, 0.72 + 0.3 * (1.0 - exp(-(lit - 0.72) / 0.3)), step(0.72, lit));
    if (shine > 0.0) {
      vec3 r = reflect(-eye, n), seen = r.y > 0.0 ? mix(mix(uHorizon, uMid, smoothstep(0.0, 0.3, r.y)), uSky, smoothstep(0.25, 0.8, r.y) * (1.0 - uStorm)) : mix(uHorizon, uGround * 0.35, smoothstep(0.0, 0.25, -r.y));
      float graze = pow(1.0 - max(dot(n, eye), 0.0), 4.0), much = clamp(shine + (1.0 - shine) * graze * (1.0 - rough), 0.0, 1.0) * mix(0.4, 1.0, open);
      bool metal = vKind == 5 || vKind == 6;
      lit = mix(lit, seen * (metal ? paint * 1.35 : vec3(0.85)), much * (metal ? 0.8 : 0.7));
      lit += uGlare * (metal ? paint : vec3(1.0)) * pow(max(dot(r, normalize(uDisc)), 0.0), mix(160.0, 12.0, rough)) * step(0.001, sun) * shine * 1.3 * (1.0 - uStorm);
    }
    float over = vPos.y - uFoot;
    lit *= footed(mix(0.82, 1.0, smoothstep(0.0, 8.0, over)));
    // After dark: lit windows and lamps, and floodlights from below.
    if (uNight > 0.0) {
      vec3 warm = vec3(1.0, 0.76, 0.46);
      if (vKind == 10) lit = mix(lit, min(paint * vec3(1.0, 0.95, 0.82) * uShine[vSpot], 1.0), uNight * lamp);
      else if (vKind == 9) lit = mix(lit, mix(paint, warm, 0.42) * (0.78 + 0.37 * abs(n.x * 0.8 + n.z * 0.6)), uNight);
      else if (vKind == 8) lit += warm * lamp * uNight * 0.7;
      else if (vKind == 14) lit = mix(lit, paint * warm * 1.25, uNight * lamp);
      else if (vKind == 15) lit = mix(lit, paint * mix(warm, vec3(1.0), 0.35) * 1.5, uNight * lamp * 0.9);
      else lit += paint * vec3(1.0, 0.72, 0.42) * uNight * (0.22 + 0.5 * exp(-max(over, 0.0) / 22.0)) * mix(0.35, 1.0, open) * (0.65 - 0.35 * n.y);
    }
    gl_FragColor = vec4(haze(lit, vDist), cover);
  }
`;

/** The average of each picture on the sheet, one pixel for each. Worked out once, because on a small pattern far away every pixel needs it. */
export const nearMeans = /* glsl */ `
  uniform sampler2D uSheet; uniform vec4 uSpots[16];
  void main() {
    vec4 spot = uSpots[int(gl_FragCoord.x)], all = vec4(0.0);
    for (int i = 0; i < 16; i++) { vec4 one = textureGrad(uSheet, spot.xy + (vec2(float(i % 4), float(i / 4)) + 0.5) * 0.25 * spot.zw, vec2(spot.z * 0.125, 0.0), vec2(0.0, spot.w * 0.125)); all += vec4(one.rgb * one.a, one.a); }
    gl_FragColor = vec4(all.rgb / max(all.a, 0.001), all.a / 16.0);
  }
`;

/** The landmark's shadow on itself. Light falls through the holes in a picture, such as between blades of grass or the wires of a fence. */
export const nearShade = /* glsl */ `
  uniform sampler2D uSheet; uniform vec4 uSpots[16];
  varying vec2 vPicture; flat varying int vKind; flat varying int vSpot;
  void main() {
    if (vKind == 10 || vKind == 11) {
      vec4 spot = uSpots[vSpot]; vec2 dx = dFdx(vPicture), dy = dFdy(vPicture); float wide = max(1.0, 8.0 * max(length(dx), length(dy)));
      if (textureGrad(uSheet, spot.xy + fract(vPicture) * spot.zw, dx * spot.zw / wide, dy * spot.zw / wide).a < 0.5) discard;
    }
    gl_FragColor = vec4(1.0);
  }
`;
