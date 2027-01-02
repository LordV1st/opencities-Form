/*! Jetpack City sky, Copyright (c) 2026 dannomayernotabot; Cloud Lab lighting, Copyright (c) 2026 Lovis Odin;
 * Holo sky blending and Milky Way, Copyright (c) 2026 andyszy. MIT, see DATA-LICENSE.md. */
import * as THREE from "three";
import { aside } from "./aside.ts";
import { effectsOf, type Effects } from "./air.ts";
import { type Hour, HOURS, JUMP, NIGHT, wayOf } from "./light.ts";
import { CLOUD_SPAN, type skyUniforms } from "./sky.ts";

/** Heights in meters in the sky model. Sample the soft base of the low clouds for their shadow. */
const EYE = 80, BASE = 1100, SLICE = 230;
/** How many times smaller the patches of shade are than the banks in the sky, and how many pixels their picture has on each side. */
const FINER = 4, SHADE = 1024;

const NOISE3 = /* glsl */ `
float h31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float f3(vec3 p, int n) { float a = .5, s = 0.; for (int i = 0; i < 6; i++) { if (i >= n) break; s += a * n3(p); p = p * 2.07 + 11.3; a *= .5; } return s; }`;

const SKY = /* glsl */ `
varying vec2 vUv; uniform vec3 uSun, uLight, uTop, uLow; uniform vec4 uAir, uCloud, uMore; uniform vec4 uPale; uniform vec2 uMoved; uniform int uFine;
${NOISE3}
const float R = 6360e3, TOP = 6440e3;
/** Height over the ground t metres along d. The way over the middle of the earth would be too coarse for 32 bits. */
float highAt(float t, vec3 d) { return ${EYE}. + t * d.y + t * t * (1. - d.y * d.y) / (2. * R); }
float outOf(vec3 o, vec3 d, float r) { float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c; return h < 0. ? -1. : -b + sqrt(h); }
/** How much air, haze and ozone lies at a height. */
vec3 airAt(float h) { return vec3(exp(-h / 8000.), exp(-h / 1300.) * uAir.y, max(0., 1. - abs(h - 25000.) / 15000.)); }
const vec3 BLUE = vec3(5.8e-6, 13.5e-6, 33.1e-6), OZONE = vec3(.65e-6, 1.88e-6, .085e-6); const float DUST = 6e-6;
vec3 lost(vec3 a) { return exp(-(BLUE * a.x + DUST * 1.1 * a.y + OZONE * a.z)); }
vec3 toSun(vec3 p) {
  // The earth is in the way after sunset.
  float b = dot(p, uSun), c = dot(p, p) - R * R; if (b < 0. && b * b > c) return vec3(0.);
  float L = outOf(p, uSun, TOP) / 6.; vec3 a = vec3(0.); for (int i = 0; i < 6; i++) a += airAt(length(p + uSun * (float(i) + .5) * L) - R) * L; return lost(a);
}
float hg(float m, float g) { float k = 1. + g * g - 2. * g * m; return (1. - g * g) / (12.566 * k * sqrt(k)); }
vec3 air(vec3 d) {
  vec3 o = vec3(0., R + ${EYE}., 0.); float L = outOf(o, d, TOP), was = 0., m = dot(d, uSun); vec3 sum = vec3(0.), many = vec3(0.), a = vec3(0.);
  float ray = .0596831 * (1. + m * m), mie = mix(hg(m, .76), hg(m, -.1), .25);
  for (int i = 0; i < 18; i++) { // short steps near the ground, where most of the air is
    float t = L * pow((float(i) + 1.) / 18., 2.2), s = t - was; vec3 p = o + d * (was + s * .5), q = airAt(length(p) - R) * s; a += q * .5; vec3 sun = toSun(p), here = lost(a); a += q * .5; was = t;
    sum += here * sun * (BLUE * q.x * ray + DUST * q.y * mie); many += here * (sun + .02) * (BLUE * q.x + DUST * q.y) * .055; // light that is scattered more than once comes from everywhere
  }
  vec3 c = (sum + many) * uAir.x; return mix(c, vec3(dot(c, vec3(.3, .59, .11))), uAir.z);
}
/** Broad shapes shared by the sky and its shadows. */
float bank(vec2 p) {
  return f3(vec3(p / 5200., 3.7), 3) * 1.14 + smoothstep(.25, .8, n3(vec3(p / 21000., 9.1))) * (.16 * .82);
}
float detailAt(vec3 w, int n) { return (f3(w / vec3(900., 700., 900.) + 5., n) - .47) * .5; }
/** One soft slice above the base. Blend across the last kilometer to join opposite edges. The banks in the sky are kilometers wide, so a whole town lay in the shade of one and nobody saw an edge. Those on the ground are smaller. */
float sliceAt(vec2 p) { p *= ${FINER}.; return bank(p) + detailAt(vec3(p.x, ${SLICE}., p.y), 3); }
const float SPAN = ${CLOUD_SPAN}.;
float rowAt(vec2 p, float f) { return f == 0. ? sliceAt(p) : mix(sliceAt(p), sliceAt(p - vec2(SPAN, 0.)), f); }
float density(vec2 p) {
  vec2 f = smoothstep(vec2(SPAN * .5 - 1000.), vec2(SPAN * .5), p);
  return f.y == 0. ? rowAt(p, f.x) : mix(rowAt(p, f.x), rowAt(p - vec2(0., SPAN), f.x), f.y);
}
/** How thick the cloud is at a point. h: height in the layer from 0 to 1. */
float cloud(vec3 p, float h, int detail) {
  vec3 w = p + vec3(uMoved.x, 0., uMoved.y);
  // Flat below, heaped above: the higher up, the more is needed to be cloud.
  float need = 1. - uCloud.x + h * h * .3 * (1. - uCloud.x * .6), d = bank(w.xz) - need * .82; if (d < -.12) return 0.;
  d += detailAt(w, detail > 3 ? 4 : 3); if (d <= 0.) return 0.;
  if (detail > 3) { float puff = 1. - abs(2. * f3(w / 230. + 2., 4) * 1.07 - 1.); d -= puff * puff * .2 * (1. - smoothstep(.08, .4, d)); }
  return smoothstep(0., uMore.z, d) * smoothstep(0., .09, h) * (1. - smoothstep(.82, 1., h));
}
void main() {
  if (uFine < 0) { gl_FragColor = vec4(density((vUv - .5) * SPAN)); return; }
  float up = vUv.y * vUv.y * 1.5707963, a = (vUv.x - .5) * 6.2831853; vec3 d = vec3(cos(a) * cos(up), sin(up), sin(a) * cos(up));
  vec3 sky = air(d), o = vec3(0., R + ${EYE}., 0.); float m = dot(d, uSun), veil = 1.; vec3 c = sky, above = air(normalize(vec3(.2, 1., .1))) * 3.;
  // Keep the low sun's colour in the air and in the light bounced onto the cloud bases.
  vec3 tint = mix(uTop, uLow, exp(-up * 6.));
  sky = mix(sky, tint, uMore.w);
  above = mix(above, uTop * 3., uMore.w);
  c = sky;
  // After sunset the sun still shines on whatever is high enough.
  float rise = degrees(asin(uSun.y)); vec3 high = mix(uLight, vec3(dot(uLight, vec3(.3, .59, .11))), .3) * uMore.x, sunny = high * smoothstep(-1.8, -.6, rise), iced = high * smoothstep(-4.8, -2.4, rise);
  // Ice clouds: long threads that the wind has drawn out.
  if (uCloud.w > 0. && up > .015) {
    float t = outOf(o, d, R + 9000.); vec2 p = (d * t).xz / 9000.; p = mat2(.82, .57, -.57, .82) * p; vec2 q = p + (vec2(f3(vec3(p * .7, 1.), 4), f3(vec3(p * .7, 8.), 4)) - .5) * .4;
    float thread = f3(vec3(q * vec2(.5, 4.2), 2.), 6) * .72 + f3(vec3(p * 5.5, 4.), 4) * .28, k = smoothstep(.5, .95, thread + .24 * f3(vec3(q * .33, 5.), 3) * 1.1) * smoothstep(.34, .62, f3(vec3(p * .28, 15.), 3) + .1) * uCloud.w;
    k *= .6 * smoothstep(.015, .16, up); c = mix(c, iced * (.13 + .5 * hg(m, .62)) + sky * .6, k); veil *= 1. - k * .75;
  }
  float t0 = outOf(o, d, R + uMore.y), t1 = outOf(o, d, R + uMore.y + uCloud.y);
  // A closed sky has no heaps, only a gray sheet with folds. uPale: its color, and how closed it is.
  vec3 sheet = uPale.rgb;
  if (uPale.a > 0.) {
    vec2 p = ((d * t0).xz + uMoved) / 2600.; p += (vec2(n3(vec3(p * .6, 2.)), n3(vec3(p * .6, 7.))) - .5) * 1.4;
    sheet *= 1. + ((f3(vec3(p * vec2(.55, 1.), 4.), 5) - .47) * 1.5 + (f3(vec3(p * 2.6, 11.), 4) - .47) * .35) * exp(-t0 / 17000.) * .62;
    sky = mix(sky, sheet, uPale.a); c = mix(c, sheet, uPale.a); veil *= 1. - uPale.a;
  }
  // The clouds below them, step by step from here to there.
  if (uCloud.x > 0. && uPale.a < 1. && t0 < 95000.) {
    int n = uFine > 0 ? 72 : 20; t1 = min(t1, t0 + uCloud.y * 9.); float s = (t1 - t0) / float(n), t = t0 + s * h31(vec3(gl_FragCoord.xy, 3.)), T = 1., deep = 0., weight = 0.; vec3 sum = vec3(0.);
    float lobe0 = mix(hg(m, .78), hg(m, -.2), .3), lobe1 = mix(hg(m, .5), hg(m, -.1), .4), lobe2 = .0796;
    for (int i = 0; i < 72; i++) {
      if (i >= n || T < .012) break;
      vec3 p = d * t; float h = clamp((highAt(t, d) - uMore.y) / uCloud.y, 0., 1.); p.y = h * uCloud.y; float k = cloud(p, h, uFine > 0 ? 4 : 3);
      if (k > .002) {
        float shade = 0., l = 70.; vec3 q = p;
        for (int j = 0; j < 6; j++) { q += uSun * l; float g = q.y / uCloud.y; if (g > 1. || (g < 0. && uSun.y < 0.)) break; shade += cloud(q, clamp(g, 0., 1.), 3) * l; l *= 1.75; }
        // Light that bounces around in the cloud gets deeper into it than light that comes straight from the sun.
        float o_ = shade * uCloud.z, sun = exp(-o_) * lobe0 + .55 * exp(-o_ * .28) * lobe1 + .55 * exp(-o_ * .09) * lobe2, take = 1. - exp(-k * uCloud.z * s);
        vec3 light = sunny * sun * 3.1 + above * (.07 + .17 * h) + uAir.w * vec3(1., .72, .46) * (1. - h) * .5 + sky * .12;
        sum += T * take * light; deep += T * take * t; weight += T * take; T *= 1. - take;
      }
      t += s;
    }
    if (weight > .001) { float far_ = exp(-pow(deep / weight / 42000., 1.3)); vec3 body = sum / weight; body = mix(mix(vec3(dot(body, vec3(.3, .59, .11))), body, 1. - uAir.z * .6), sheet, uPale.a); float k = weight * smoothstep(.0, .03, up); c = mix(c, mix(sky, body, far_), k); veil *= pow(max(0., 1. - k), 3.); }
  }
  c += uAir.w * vec3(1., .62, .34) * .22 * exp(-up * 7.);
  gl_FragColor = vec4(max(c, 0.), veil);
}`;

// Cloud Lab's zenith, horizon and direct light in linear units.
const rigs = {
  alpine: [[.006, .062, .215], [.52, .89, 1.32], [2.68, 2.53, 2.32]],
  dawn: [[.049, .135, .38], [1.35, .77, .62], [3.45, 1.49, .93]],
  gold: [[.009, .061, .185], [.96, .69, .49], [4.84, 2.27, .89]],
  ember: [[.012, .015, .056], [1.17, .228, .071], [5.85, 1.04, .25]],
  moon: [[.002, .004, .016], [.037, .08, .16], [.292, .51, .84]],
};

export function skyLight(elevation: number, morning: boolean) {
  const low = morning ? rigs.dawn : rigs.ember;
  const [from, to, start, end] = elevation >= 12 ? [rigs.gold, rigs.alpine, 12, 40] as const
    : elevation >= 2 ? [low, rigs.gold, 2, 12] as const : [rigs.moon, low, NIGHT, 2] as const;
  const mix = THREE.MathUtils.smoothstep(elevation, start, end);
  return from.map((v, i) => new THREE.Vector3().fromArray(v).lerp(new THREE.Vector3().fromArray(to[i]), mix));
}

/** Local east, up and south in equatorial coordinates, at a fixed sidereal time. */
export function equator(latitude: number, out: THREE.Matrix3) {
  const angle = THREE.MathUtils.degToRad(latitude), a = Math.cos(angle), b = Math.sin(angle);
  return out.set(0, a, b, 1, 0, 0, 0, b, -a);
}

/** The number that makes the clouds cover this much of the sky. It was measured: 0.2 covers 14 of 100 parts, 0.38 about half and 0.65 almost all. */
export const shareOf = (clouds: Effects["clouds"], night: boolean) => clouds === null ? (night ? .26 : .38) : clouds < .01 ? 0 : Math.min(.78, Math.max(.08, .375 + .095 * Math.log(clouds / Math.max(.004, 1 - clouds))));

/** How long one picture turns into the next while the clouds only drift, in seconds. */
const DRIFT = 25;
/** The red of a low sun is gone from the sky this many times sooner after sunset than the rest of the light. */
const AFTERGLOW = 1.7;
/** While someone pulls the sun along, the sky gets a quick picture this often, in seconds. */
const QUICK = .12;
/** Without motion, a new sun gets a fine picture at once, unless the last one came less than this long ago, in milliseconds. */
const CALM = 400;

/** Each dome keeps its own shadow until the next picture has fully replaced it. */
function shadeOf({ clouds, storm }: Effects) {
  const { smoothstep } = THREE.MathUtils, amount = clouds ?? 0;
  const strength = .95 * smoothstep(amount, .03, .4) * (1 - smoothstep(amount, .62, .96)) * (1 - smoothstep(storm, .4, .9));
  return { strength, threshold: (1 - shareOf(amount, false)) * .82 + .04 };
}

export function heaven(renderer: THREE.WebGLRenderer, sky: ReturnType<typeof skyUniforms>, still: boolean, wake: () => void) {
  const width = matchMedia("(pointer: coarse)").matches ? 1024 : 2048;
  const target = () => new THREE.WebGLRenderTarget(512, 128, {
    type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping,
  });
  let front = target(), back = target(), shade: THREE.WebGLRenderTarget | undefined;
  const u = {
    uSun: { value: new THREE.Vector3() }, uLight: { value: new THREE.Vector3() },
    uTop: { value: new THREE.Vector3() }, uLow: { value: new THREE.Vector3() },
    uAir: { value: new THREE.Vector4() }, uCloud: { value: new THREE.Vector4() }, uMore: { value: new THREE.Vector4() }, uPale: { value: new THREE.Vector4() },
    uMoved: { value: new THREE.Vector2(2700, 1200) }, uFine: { value: 0 },
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: SKY, uniforms: u, depthWrite: false, depthTest: false, blending: THREE.NoBlending,
  }));
  quad.frustumCulled = false;
  const camera = new THREE.Camera(), scene = new THREE.Scene();
  scene.add(quad);
  let ready = false, closed = false;
  function paint(to: THREE.WebGLRenderTarget, warm = false) {
    const old = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), level = renderer.getActiveMipmapLevel(), clear = renderer.autoClear;
    aside(renderer, () => {
      try {
        renderer.autoClear = false;
        renderer.setRenderTarget(to);
        if (warm) {
          const gl = renderer.getContext();
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
            console.warn("Half-float sky target unavailable; keeping the gradient.");
            return;
          }
          void renderer.compileAsync(scene, camera).then(() => {
            if (!closed) { ready = true; wake(); }
          }).catch((error) => console.warn("Could not prepare the sky.", error));
        } else renderer.render(scene, camera);
      } finally {
        renderer.setRenderTarget(old, face, level);
        renderer.autoClear = clear;
      }
    });
  }
  paint(front, true);
  let hour = HOURS.afternoon, started = false, piece = 0, rest = 0, fade = .6, since = 0;
  /** How far the clouds have come, in meters, and how much of the sky they cover in the pictures. */
  const moved = u.uMoved.value.clone();
  let weather = effectsOf(null), visible = shadeOf(weather), upcoming = visible;
  const projection = new THREE.Vector2();
  /** Draw the density once. Follow a ray from the ground to the slice, then slide it with the very same wind as the sky. */
  function shadows(dt: number) {
    const { smoothstep, lerp } = THREE.MathUtils, at = sky.uCloudShade.value, blend = sky.uBlend.value;
    // A clear picture has no threshold to contribute. In particular, clear turning to overcast never passes through scattered clouds.
    const from = (1 - blend) * visible.strength, to = blend * upcoming.strength;
    const strength = (from + to) * smoothstep(hour.height, 3, 14) * sky.uDrawn.value;
    if (!strength) { at.w = 0; return; }
    if (!shade) {
      shade = new THREE.WebGLRenderTarget(SHADE, SHADE, { format: THREE.RedFormat, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
      const fine = u.uFine.value;
      u.uFine.value = -1;
      paint(shade);
      u.uFine.value = fine;
      sky.uCloudMap.value = shade.texture;
    }
    const [east, up, south] = hour.disc, distance = (BASE + SLICE - EYE) / Math.max(.05, up);
    // Ease only the sun's offset between clock ticks. Wind and pause must take effect at once.
    const step = still || !at.w ? 1 : 1 - Math.exp(-dt * 2);
    projection.x = lerp(projection.x, east * distance, step);
    projection.y = lerp(projection.y, south * distance, step);
    at.set(moved.x + projection.x, moved.y + projection.y, lerp(visible.threshold, upcoming.threshold, to / (from + to)), strength);
  }
  /** Sets the light and the clouds for the next pictures. */
  function fill() {
    const { clouds: cover, glow } = weather;
    upcoming = shadeOf(weather);
    const { height, morning, moon, pale, clouds, disc } = hour, bright = .4 + .6 * glow, { smoothstep, lerp } = THREE.MathUtils;
    const night = 1 - smoothstep(height, NIGHT, 3), [top, low, beam] = skyLight(Math.min(height, 2 + (height - 2) * AFTERGLOW), morning);
    u.uSun.value.set(...disc).normalize();
    u.uTop.value.copy(top);
    u.uLow.value.copy(low);
    u.uLight.value.copy(beam);
    u.uAir.value.set(moon ? .16 : 13, lerp(1, 1.2, night), .03, .018 * night);
    u.uPale.value.set(pale[0] * bright, pale[1] * bright, pale[2] * bright, smoothstep(cover ?? 0, .8, 1));
    u.uCloud.value.set(shareOf(cover, moon), lerp(1100, 900, night), .016, lerp(.45, .25, night) * (cover === null ? 1 : Math.min(1, cover * 3)));
    u.uMore.value.set(clouds[0], BASE, .2, clouds[1]);
  }
  /** Shows a new picture at once, a quick or a fine one. */
  function show(quick: boolean) {
    fill();
    u.uMoved.value.copy(moved);
    u.uFine.value = quick ? 0 : 1;
    const size = quick ? 512 : width;
    front.setSize(size, size / 4);
    front.scissorTest = false;
    paint(front);
    visible = upcoming;
    sky.uDome.value = sky.uNextDome.value = front.texture;
    sky.uBlend.value = piece = since = 0;
    // Someone who still pulls the sun along never sees a fine picture, so it waits.
    rest = QUICK;
    fade = .6;
  }
  let painted = -Infinity, calm: ReturnType<typeof setTimeout> | undefined;
  /** Shows a new sky at once. A fine picture follows a quick one, by itself or, without motion, when no more suns come. */
  function first() {
    const quick = !still || performance.now() - painted < CALM;
    show(quick);
    painted = performance.now();
    clearTimeout(calm);
    if (still && quick) calm = setTimeout(() => { show(false); wake(); }, CALM);
  }
  /** Prepare the back picture in tiles, then blend it over the front one. */
  function advance(dt: number) {
    if (rest > 0) { rest -= dt; return; }
    const columns = width / 64, count = columns * columns / 4;
    if (piece < count) {
      if (!piece) {
        back.setSize(width, width / 4);
        back.scissorTest = true;
        u.uMoved.value.copy(moved);
        u.uFine.value = 1;
      }
      const tiles = fade < 1 ? 4 : 1;
      back.scissor.set(piece % columns * 64, Math.floor(piece / columns) * 64, tiles * 64, 64);
      paint(back);
      piece += tiles;
      return;
    }
    sky.uNextDome.value = back.texture;
    sky.uBlend.value = Math.min(1, sky.uBlend.value + dt / fade);
    if (sky.uBlend.value < 1) return;
    visible = upcoming;
    [front, back] = [back, front];
    sky.uDome.value = sky.uNextDome.value = front.texture;
    sky.uBlend.value = piece = 0;
    rest = 40;
    fade = DRIFT;
  }
  return {
    update(next: Hour = HOURS.afternoon, dt: number, latitude: number, air: Effects = effectsOf(null), flow = dt) {
      if (!ready) return;
      if (!sky.uReal.value) equator(latitude, sky.uEquator.value);
      since += dt;
      const way = !started ? Infinity : hour === next ? 0 : wayOf(hour, next), far = still || way > JUMP;
      /** Whether the sun moved on so little that the fine picture can turn into the next one. */
      const little = !far && way < 2;
      // From one hour of the night to another, nothing changes.
      if (way < .01) hour = next;
      else if (far || (!little && since >= QUICK)) {
        // Hide the old disc and its cloud lighting before the shadows turn.
        if (far) sky.uDrawn.value = still ? 0 : Math.max(0, sky.uDrawn.value - dt * 3);
        if (far && sky.uDrawn.value > 0) {
          sky.uCloudShade.value.w = Math.min(sky.uCloudShade.value.w, sky.uDrawn.value);
          return;
        }
        if (far) sky.uCloudShade.value.w = 0;
        hour = next; started = true;
        weather = air;
        first();
      }
      const moves = little && hour !== next, newWeather = air.clouds !== weather.clouds || air.glow !== weather.glow || air.storm !== weather.storm;
      const changed = moves || newWeather;
      // Finish a slow drift promptly when new weather is waiting.
      if (newWeather && sky.uBlend.value && fade === DRIFT) fade = .6;
      // Nobody sees the picture that is on its way, so it can start again with the new sun or the new clouds.
      if (changed && !sky.uBlend.value) {
        if (moves) hour = next;
        weather = air;
        if (still) first();
        else { fill(); rest = piece = 0; fade = 3; }
      }
      sky.uDrawn.value = still ? 1 : Math.min(1, sky.uDrawn.value + dt * 2);
      // Up there the wind is faster than at the ground. Finishing a picture during pause must not move its shadow.
      const { wind } = air;
      if (!still) {
        moved.x += (wind ? -wind[0] * 1.6 : 9) * flow;
        moved.y += (wind ? -wind[1] * 1.6 : 4) * flow;
      }
      // Held still, only the first picture and new weather finish. The next one would just show the clouds farther on.
      if (!still && (flow || fade !== DRIFT || changed)) advance(dt);
      shadows(dt);
    },
    dispose() {
      closed = true;
      clearTimeout(calm);
      front.dispose();
      back.dispose();
      shade?.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
    },
  };
}
