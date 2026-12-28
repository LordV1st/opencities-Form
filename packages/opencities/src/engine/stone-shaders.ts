import { noise3 } from "./near-shaders.ts";
import { fog, sunlight } from "./shaders.ts";
import { DEEP, EVEN, PLATE } from "./stone-plates.ts";
import { KIND } from "./stone-shapes.ts";

const real = (n: number) => n.toFixed(Math.abs(n) < 0.01 ? 6 : 3), is = (kind: keyof typeof KIND) => `kind == ${KIND[kind]}`;

/** Memorial stones and the paving around them. Everything is worked out in meters from the middle of the group, because the numbers of the whole map are too coarse for tenths of a millimeter. */
export const stoneVertex = /* glsl */ `
  attribute vec3 aTone; attribute vec2 aMade; // its color, and what it is made of with a number that makes each stone different
  varying vec3 vOwn; varying vec3 vOut; varying vec3 vEye; varying vec3 vPos; varying vec2 vSheet; varying float vDist; flat varying vec3 vTone; flat varying vec2 vMade;
  void main() {
    vOwn = position; vOut = normal; vTone = aTone; vMade = aMade; vSheet = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // The way to the eye, as the group sees it.
    vEye = -(transpose(mat3(modelViewMatrix)) * mv.xyz);
    vPos = (modelMatrix * vec4(position, 1.0)).xyz;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;

export const stoneFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform vec3 uSky; uniform vec3 uMid; uniform float uStorm;
  uniform sampler2D uPlates; uniform vec2 uGrid; // how many plates lie side by side, and how many pixels one is wide
  uniform mat3 uTurn; uniform vec3 uBrass; uniform float uFrom; uniform float uShow; uniform vec2 uReach; uniform vec3 uMark; // which way the group faces, its brass and where it is worn bright, how far its paving goes in meters, and where the chosen stone is
  varying vec3 vOwn; varying vec3 vOut; varying vec3 vEye; varying vec3 vPos; varying vec2 vSheet; varying float vDist; flat varying vec3 vTone; flat varying vec2 vMade;
  ${noise3}
  /** Noise in spots of so many millimeters. Spots smaller than a pixel turn into an even gray, or they would flicker. */
  float px;
  float spots(vec3 p, float wide) { float seen = 1.0 - smoothstep(0.35, 0.9, px / wide); return seen > 0.0 ? mix(0.5, noise(p / wide), seen) : 0.5; }
  /** Uneven like stone: large spots with smaller ones in them, each turned so that no grid shows. */
  float rough(vec3 p, float wide) { vec3 t = vec3(p.x * 0.8 - p.z * 0.6, p.y, p.x * 0.6 + p.z * 0.8); return spots(p, wide) * 0.5 + spots(t + 71.0, wide * 0.47) * 0.3 + spots(p.zyx + 133.0, wide * 0.21) * 0.2; }
  /** Small round grains, one in each cell of so many millimeters: how much of this spot one covers, and a number that makes each different. */
  vec2 grains(vec3 p, float wide) {
    vec2 t = mat2(0.88, -0.47, 0.47, 0.88) * p.xz / wide; t.x += hash(vec3(floor(t.y), wide, 4.0)); vec2 cell = floor(t); vec3 h = vec3(hash(vec3(cell, 1.0)), hash(vec3(cell, 2.0)), hash(vec3(cell, 3.0))); float r = 0.10 + 0.32 * h.z;
    return vec2(smoothstep(r, r * 0.65, length((t - cell - mix(vec2(r), vec2(1.0 - r), h.xy)) * vec2(1.0, 0.75 + 0.5 * h.x))) * (1.0 - smoothstep(0.3, 0.8, px / wide)), h.y);
  }
  /** The same direction on a surface that isn't even, where h says how high each spot is in meters. */
  vec3 bumped(vec3 n, float h) {
    vec3 sx = dFdx(vOwn), sy = dFdy(vOwn), rx = cross(sy, n), ry = cross(n, sx); float det = dot(sx, rx);
    return normalize(abs(det) * n - sign(det) * (dFdx(h) * rx + dFdy(h) * ry) + n * 1e-12);
  }
  /** What a mirror shows in this direction: the sky, the house behind the stones, and what stands across the street. */
  vec3 mirrored(vec3 r, float blur) {
    vec3 sky = mix(mix(uHorizon, uMid, smoothstep(0.0, 0.4, r.y)), uSky, smoothstep(0.35, 0.95, r.y) * (1.0 - uStorm) * 0.7);
    vec3 house = (uShade * vec3(0.50, 0.46, 0.42) + uBeam * 0.10) * (0.8 + 0.2 * r.y);
    float front = smoothstep(0.62 + blur, 0.42 - blur, r.y) * smoothstep(-0.1, 0.5, -r.z), across = smoothstep(0.34 + blur, 0.14 - blur, r.y);
    return mix(sky, house, max(front, across) * 0.85);
  }
  void main() {
    int kind = int(vMade.x + 0.5); float seed = vMade.y; bool brass = ${is("brass")};
    vec3 q = vOwn * 1000.0, n = normalize(vOut), eye = normalize(vEye), paint = vTone, s = q + seed * 911.0, sheen = vec3(0.9);
    px = max(length(dFdx(q)), length(dFdy(q)));
    float wet = uWet * (1.0 - uSnow), shine = 0.0, sharp = 24.0;
    // Dirt in broad patches, and moss that grows where water stays.
    bool stone = !brass && kind != ${KIND.leaf}, joint = kind >= ${KIND.sand} && kind <= ${KIND.soil};
    float broad = stone ? spots(q, 90.0) : 0.0, deep = stone ? smoothstep(-0.0008, -0.007, vOwn.y) : 0.0, damp = 0.0, moss = 0.0, tuft = 0.0; vec3 green = vec3(0.0);
    if (joint || deep > 0.0) {
      damp = rough(q + 40.0, 60.0); moss = smoothstep(0.46, 0.62, damp); tuft = rough(q + 11.0, 5.0);
      green = mix(vec3(0.17, 0.19, 0.09), vec3(0.43, 0.44, 0.21), smoothstep(0.25, 0.75, tuft)) * (0.85 + 0.3 * broad);
    }
    if (brass) {
      vec2 on = fract(vSheet * uGrid.x), wide = vec2(max(1.0, px * uGrid.y / ${real(PLATE * 1000)} * 0.75) / (uGrid.x * uGrid.y), 0.0);
      float up = texture2D(uPlates, vSheet).r, hx = texture2D(uPlates, vSheet + wide.xy).r - texture2D(uPlates, vSheet - wide.xy).r, hy = texture2D(uPlates, vSheet + wide.yx).r - texture2D(uPlates, vSheet - wide.yx).r;
      float slope = ${real(DEEP)} / (2.0 * wide.x * uGrid.x * ${real(PLATE)}) * ${real(255 / EVEN)}, close = 1.0 - smoothstep(0.4, 1.4, px);
      vec3 at = vec3(on.x * 96.0, seed * 7000.0, on.y * 96.0);
      // Feet keep it bright in some places, and it tarnishes in others. Between them it only gets a little browner.
      vec3 flow = at + 9.0 * (vec3(spots(at + 500.0, 17.0), 0.5, spots(at + 700.0, 17.0)) - 0.5) + 2.4 * (vec3(spots(at + 40.0, 4.0), 0.5, spots(at + 60.0, 4.0)) - 0.5);
      float cloud = rough(flow, 30.0), fleck = rough(at + 300.0, 5.0), speck = spots(at + 800.0, 1.1), worn = smoothstep(uFrom - 0.17, uFrom + 0.15, cloud + (fleck - 0.5) * 0.30 + (speck - 0.5) * 0.12);
      vec2 rim2 = 48.0 - abs(on * 96.0 - 48.0); float rim = 1.0 - smoothstep(0.4, 5.0, min(rim2.x, rim2.y) - 1.5 * spots(at, 6.0));
      worn = max(worn, rim * 0.9);
      // Fine scratches in two directions, never quite straight.
      float lines = 0.0; vec2 sway = at.xz + 2.0 * noise(at / 25.0);
      if (close > 0.0) for (int i = 0; i < 2; i++) { float a = seed * 40.0 + float(i) * 1.3, c = cos(a), d = sin(a); vec2 along = mat2(c, -d, d, c) * sway; lines += smoothstep(0.72, 0.98, noise(vec3(along.x * 0.035, along.y * 2.4, seed * 90.0 + float(i) * 9.0))) * smoothstep(0.35, 0.8, noise(vec3(along * 0.06, seed * 70.0 + float(i)))); }
      lines *= close;
      // The plate was hammered on by hand, so it is never quite even and mirrors the sky in soft waves.
      n = normalize(n - vec3(hx * slope, 0.0, hy * slope) * (1.0 - smoothstep(1.5, 6.0, px)) + (vec3(noise(at / 21.0), 0.5, noise(at / 21.0 + 50.0)) - 0.5) * 0.16 + (vec3(fleck, 0.5, spots(at + 90.0, 3.0)) - 0.5) * 0.05);
      paint = uBrass * mix(vec3(0.80, 0.70, 0.58), vec3(1.16, 1.11, 0.95), worn) * (0.84 + 0.24 * fleck + 0.08 * speck) + lines * uBrass * 0.35;
      shine = mix(0.38, 0.62, worn); sharp = mix(22.0, 60.0, worn); sheen = uBrass * mix(vec3(1.12, 1.02, 0.88), vec3(1.62, 1.53, 1.28), worn) + lines * 0.12;
      // Dirt stays in the letters, so they can be read in every light.
      float ink = 1.0 - smoothstep(0.24, ${real(EVEN / 255 - 0.02)}, up);
      paint = mix(paint, vec3(0.105, 0.080, 0.058), ink * 0.96); shine *= 1.0 - ink;
      wet *= 0.35;
    } else if (${is("clinker")}) {
      // Fired unevenly, with small dark pores.
      vec2 pore = grains(s, 5.0); float bake = rough(s + 20.0, 5.0);
      paint *= 0.74 + 0.30 * spots(s, 58.0) + 0.40 * (bake - 0.3); paint *= 1.0 - 0.45 * pore.x * step(0.72, pore.y);
      n = bumped(n, (rough(s, 7.0) * 0.6 + spots(s, 32.0) * 0.9) * 0.001); shine = 0.10; sharp = 18.0;
    } else if (${is("concrete")} || ${is("asphalt")}) {
      // Small stones show where feet and wheels have worn the surface.
      bool road = ${is("asphalt")};
      vec2 chip = grains(s, road ? 9.0 : 5.0), crumb = grains(vec3(s.x * 0.8 - s.z * 0.6, 0.0, s.x * 0.6 + s.z * 0.8), road ? 5.0 : 3.0); float grain = rough(s, 3.0);
      paint *= (0.86 + 0.28 * spots(s, 80.0)) * (0.66 + 0.68 * grain);
      paint = mix(paint, paint * mix(0.75, 1.55, chip.y) + 0.03, chip.x * (road ? 0.8 : 0.6)); paint = mix(paint, paint * mix(0.7, 1.4, crumb.y), crumb.x * 0.6);
      n = bumped(n, (grain * 0.7 + chip.x * 0.3 + crumb.x * 0.2) * (road ? 0.0014 : 0.0008)); shine = 0.03;
    } else if (${is("cobble")}) {
      // Split stone: broad hollows, and a fine grain in them.
      float hollow = rough(s, 30.0), grain = rough(s + 60.0, 4.0);
      paint *= (0.62 + 0.6 * hollow) * (0.74 + 0.52 * grain); paint = mix(paint, paint * vec3(1.22, 1.02, 0.86), smoothstep(0.42, 0.80, spots(s + 30.0, 40.0)) * 0.7);
      n = bumped(n, (hollow * 5.0 + grain * 0.8) * 0.001); shine = 0.12; sharp = 16.0;
    } else if (${is("granite")}) {
      vec2 pale = grains(s, 4.0), dark = grains(vec3(s.x * 0.8 - s.z * 0.6, 0.0, s.x * 0.6 + s.z * 0.8), 3.4); float hollow = rough(s, 22.0), grain = rough(s, 3.0);
      paint *= (0.74 + 0.3 * hollow) * (0.8 + 0.4 * grain) * (1.0 + 0.14 * pale.x - 0.45 * dark.x * step(0.45, dark.y));
      n = bumped(n, (hollow * 3.6 + grain * 0.5) * 0.001); shine = 0.07;
    } else if (${is("sandstone")}) {
      float grain = rough(s, 3.2), hollow = rough(s + 30.0, 40.0);
      paint *= (0.74 + 0.42 * hollow) * (0.82 + 0.36 * grain);
      n = bumped(n, (grain * 0.5 + hollow * 2.2) * 0.001); shine = 0.03;
    } else if (${is("leaf")}) { paint *= 0.55 + 0.5 * smoothstep(-0.004, 0.03, vOwn.y); shine = 0.05; }
    else {
      float grit = rough(q, 3.0), lump = rough(q + 30.0, 14.0);
      paint = ${is("mortar")} ? mix(vec3(0.40, 0.38, 0.34), vec3(0.56, 0.53, 0.48), lump) : ${is("sand")} ? mix(vec3(0.17, 0.16, 0.155), vec3(0.30, 0.28, 0.26), lump) : mix(vec3(0.16, 0.135, 0.11), vec3(0.32, 0.275, 0.22), lump);
      paint *= 0.55 + 0.9 * grit;
      float grows = ${is("moss")} ? smoothstep(0.32, 0.50, damp + (tuft - 0.5) * 0.25) : moss * (${is("sand")} ? 0.15 : ${is("mortar")} ? 0.4 : 0.55);
      paint = mix(paint, green, grows); n = bumped(n, (grit * 0.6 + lump * 2.0 + grows * 3.0 * tuft) * 0.001);
    }
    if (stone) {
      // The edges of the stones are green where moss grows, and dirt darkens some of them.
      paint = mix(paint, green, deep * moss * 0.6); paint *= 0.88 + 0.22 * broad;
      paint *= mix(1.0, 0.66, wet); shine = max(shine, wet * 0.34); sharp = mix(sharp, 60.0, wet);
    }
    // Little light gets down between the stones.
    float open = mix(1.0, 0.42, smoothstep(-0.0005, -0.0095, vOwn.y));
    if (uSnow > 0.0) paint = mix(paint, vec3(0.94, 0.96, 1.0), uSnow * smoothstep(0.5, 0.9, n.y) * smoothstep(0.30, 0.55, rough(q + 90.0, 50.0) + (brass ? -0.30 : 0.18)));
    vec3 out_ = uTurn * n, r = reflect(-eye, n), beam = uTurn * r;
    float sun = max(dot(out_, uSun), 0.0) * (1.0 - uStorm * 0.75);
    #ifdef PHOTO
    if (sun > 0.0) sun *= reached(vPos, vec3(0.0, 1.0, 0.0));
    #endif
    // Open sky lights what lies on the ground even in the shadow of a house.
    vec3 ambient = uShade * mix(vec3(0.62, 0.64, 0.68), vec3(0.76, 0.80, 0.86), 0.5 + 0.5 * out_.y);
    if (brass) ambient = mix(ambient, vec3(dot(ambient, vec3(0.36, 0.46, 0.18))) * vec3(1.08, 1.0, 0.90), 0.75);
    vec3 lit = paint * (ambient + uBeam * sun * 0.56) * open;
    float graze = pow(1.0 - max(dot(n, eye), 0.0), 4.0);
    if (brass) { vec3 seen = mirrored(r, 0.12); lit = mix(lit, mix(seen, vec3(dot(seen, vec3(0.36, 0.46, 0.18))) * vec3(1.05, 1.0, 0.94), 0.6) * sheen, shine); }
    else lit = mix(lit, mirrored(r, 0.2) * 0.8, clamp(shine * (0.35 + 1.6 * graze), 0.0, 0.7) * open);
    lit += uGlare * sheen * pow(max(dot(beam, normalize(uDisc)), 0.0), sharp) * step(0.001, sun) * shine * (1.0 - uStorm);
    // After dark the light of the street reaches them, so nobody has to guess what they say.
    lit += paint * (brass ? vec3(0.62, 0.53, 0.40) : vec3(0.50, 0.39, 0.25)) * uNight * (0.55 + 0.45 * n.y) * open;
    // A thin line around the chosen stone.
    if (uMark.z > 0.0) { vec2 to = abs(vOwn.xz - uMark.xy) - ${real(PLATE / 2 - 0.006)}; float off = length(max(to, 0.0)) + min(max(to.x, to.y), 0.0) - 0.006, w = fwidth(off); lit = mix(lit, vec3(1.0, 0.93, 0.74), uMark.z * smoothstep(0.0012 - w, 0.0012 + w, off) * (1.0 - smoothstep(0.0040 - w, 0.0040 + w, off))); }
    // The paving fades into the ground of the map.
    vec2 edge = abs(vOwn.xz) - uReach + 0.34;
    float past = length(max(edge, 0.0)) / 0.34; if (past > 0.15) past += (rough(q, 50.0) - 0.5) * 0.4;
    float whole = uShow * (1.0 - smoothstep(0.35, 0.95, past));
    if (whole < 0.01) discard;
    gl_FragColor = vec4(haze(lit, vDist), whole);
  }`;
