/** What `skylight.ts` hands to every shader, and how a surface reads it. It stands apart, because the shaders are also read without a browser. */

/** Two squares around the spot people look at, the second one with coarser pixels and this many times as wide. */
export const LEVELS = 2, WIDER = 4;
/** The heights above the ground, in meters, where walls look up the sky. */
export const HEIGHTS = [1.2, 5, 12] as const;

/** The highest a shadow of a tree can lie over the ground, in meters. */
export const SHADE = 40;

const num = (n: number) => n.toFixed(1), [LOW, MIDDLE, HIGH] = HEIGHTS;
/** Runs `body` for each square that knows something about the spot `where`, from the finest on. `here` is how much a square counts, and `rest` what is left for the coarser ones. */
const each = (where: string, body: string) => `float rest = 1.0;
    for (int i = 0; i < ${LEVELS}; i++) {
      vec4 box = uAroundBox[i]; vec2 at = (${where} - box.xy) / box.z;
      float here = box.w > 0.0 ? rest * (1.0 - smoothstep(0.84, 0.98, max(abs(at.x), abs(at.y)))) : 0.0;
      if (here <= 0.0) continue;
      at = at * 0.5 + 0.5;
      ${body}
      rest -= here;
      if (rest < 0.01) break;
    }`;

/**
 * Light that doesn't come straight from the sun, and the shadows of trees. `skylit` takes the even light that a surface would get in an open field, and gives what is left of it between
 * houses and trees, with the light that sunny ground and walls throw back. `onGround` lights the ground, where `sunny` says how much of the sun reaches it, and `storm` how much of the sun the clouds take. `leafy` says how much sun
 * gets past the trees. Without `SKYLIGHT` nothing is known about houses and trees, and everything gets the light of an open field.
 *
 * For each square, `sky` keeps how much of the sky is open at three heights and right above the ground or a roof. `low` is the light that comes back from below, with the height of the ground,
 * and `high` the light that comes back from walls, with how high the shadows of trees lie.
 */
export const skylight = /* glsl */ `
  #ifdef SKYLIGHT
  uniform mediump sampler2DArray uAround; uniform vec4 uAroundBox[${LEVELS}]; uniform vec2 uAroundSlot[${LEVELS}]; uniform vec2 uAroundLow[${LEVELS}]; uniform vec2 uAroundOn;
  vec4 skyIn(int i, vec2 at) { return textureLod(uAround, vec3(at, uAroundSlot[i].x), 0.0); }
  vec4 lowIn(int i, vec2 at) { return textureLod(uAround, vec3(at, uAroundSlot[i].y), 0.0); }
  vec4 highIn(int i, vec2 at) { return textureLod(uAround, vec3(at, uAroundSlot[i].y + 1.0), 0.0); }
  float overGround(int i, vec3 p, vec4 low) { return p.y - uAroundLow[i].x - low.a * uAroundLow[i].y; }
  /** How much of the sky is open at a height over the ground. Far above, it is the last number. */
  float rising(vec4 sky, float over, float top) {
    if (over < ${num(MIDDLE)}) return mix(sky.r, sky.g, clamp((over - ${num(LOW)}) / ${num(MIDDLE - LOW)}, 0.0, 1.0));
    return over < ${num(HIGH)} ? mix(sky.g, sky.b, (over - ${num(MIDDLE)}) / ${num(HIGH - MIDDLE)}) : mix(sky.b, top, smoothstep(${num(HIGH)}, 40.0, over));
  }
  /** How much of the sky a spot sees, where 1 is all that its side can see, and the light that comes back to it. */
  float skyAt(vec3 p, vec3 n, out vec3 back) {
    float seen = 0.0, up = smoothstep(0.25, 0.65, n.y); back = vec3(0.0);
    // A little way out from a wall, or its own house would shade it.
    ${each("p.xz + n.xz * box.z * box.w * 3.2", `vec4 sky = skyIn(i, at), low = lowIn(i, at), high = highIn(i, at); float over = overGround(i, p, low), roof = smoothstep(1.0, 2.6, over);
      // A wall can see no more than half of the sky.
      seen += here * mix(min(1.0, rising(sky, over, 0.5) * 2.0), mix(sky.r, sky.a, roof), up);
      back += here * mix(low.rgb * (1.0 - smoothstep(6.0, 30.0, over)) + high.rgb * 1.4, high.rgb * (1.0 - roof), up);`)}
    return seen + rest * 0.92;
  }
  /** For a surface that knows some of this itself: how it was lit without this, and how much of the sky its own shape leaves open. */
  vec3 skylit(vec3 ambient, vec3 before, float own, vec3 p, vec3 n) {
    if (uAroundOn.x <= 0.0) return before;
    vec3 back; float sky = pow(min(skyAt(p, n, back), own), 1.2);
    return mix(before, ambient * mix(0.12, 0.88, sky) + uBeam * back * uAroundOn.y * 0.4, uAroundOn.x);
  }
  vec3 skylit(vec3 ambient, vec3 p, vec3 n) { return skylit(ambient, ambient, 1.0, p, n); }
  /** The same for ground, whose light is one number: the sun is most of it where it shines, and the sky is all of it in the shade. */
  vec3 grounded(vec3 c, vec3 p, float sunny) {
    if (uAroundOn.x <= 0.0) return c;
    vec3 back; float sky = pow(skyAt(p, vec3(0.0, 1.0, 0.0), back), 1.2);
    return c * mix(vec3(1.0), mix(mix(0.18, 0.62, sunny), 1.04, sky) + uBeam * back * uAroundOn.y * 0.8, uAroundOn.x);
  }
  /** How dark something is close to the street, where nothing better is known than how high it is. */
  float footed(float guess) { return mix(guess, 1.0, 0.8 * uAroundOn.x); }
  /** How much of the sky the leaves of a tree see at a spot. */
  float crowned(vec3 p) {
    if (uAroundOn.x <= 0.0) return 1.0;
    float seen = 0.0;
    ${each("p.xz", "seen += here * rising(skyIn(i, at), overGround(i, p, lowIn(i, at)), 1.0);")}
    return mix(1.0, mix(0.45, 1.08, seen + rest * 0.8), uAroundOn.x);
  }
  /** How much of the sun gets past the trees. Right above the ground it is 1, because trees lay their shadows there themselves. */
  float leafy(vec3 p) {
    if (uAroundOn.x <= 0.0) return 1.0;
    float sun = 0.0;
    ${each("p.xz", `float over = overGround(i, p, lowIn(i, at)), top = highIn(i, at).a * ${num(SHADE)};
      sun += here * mix(1.0, smoothstep(top - 1.0, top + 0.6, over), smoothstep(0.3, 1.3, over) * smoothstep(0.2, 1.2, top));`)}
    return mix(1.0, sun + rest, 0.95 * uAroundOn.x);
  }
  #else
  vec3 skylit(vec3 ambient, vec3 before, float own, vec3 p, vec3 n) { return before; }
  vec3 skylit(vec3 ambient, vec3 p, vec3 n) { return ambient; }
  vec3 grounded(vec3 c, vec3 p, float sunny) { return c; }
  float footed(float guess) { return guess; }
  float crowned(vec3 p) { return 1.0; }
  float leafy(vec3 p) { return 1.0; }
  #endif
  vec3 onGround(vec3 c, vec3 p, float sunny, float storm) { return grounded(mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - storm * 0.8) * (1.0 - sunny)) * uGround, p, sunny * (1.0 - storm)); }
`;
