/** What `skylight.ts` hands to every shader, and how a surface reads it. It stands apart, because the shaders are also read without a browser. */

/** Two squares around the spot people look at, the second one with coarser pixels and this many times as wide. `lookAround` names them one by one, because a loop made every shader slower. */
export const LEVELS = 2, WIDER = 4;
/** The heights above the ground, in meters, where walls look up the sky. */
export const HEIGHTS = [1.2, 5, 12] as const;

/** With darker corners, a stronger sun keeps the whole picture as bright as before. The shade and the light on the ground make up for it only where it is known how dark they are. */
export const DEEP = { sun: 1.1, shade: 0.95, ground: 1.04, dark: 1.25 };
/** The same under a low sun with exact shadows, where nearly all ground lies in the shade and walls get the sun straight on. It comes on top of `USED` and `CLEAR` in light.ts. */
export const LOW_SUN: typeof DEEP = { sun: 0.92, shade: 1.05, ground: 1.22, dark: 0.85 };

/** The highest a shadow of a tree can lie over the ground, in meters. */
export const SHADE = 40;

const num = (n: number) => n.toFixed(1), num2 = (n: number) => n.toFixed(2), [LOW, MIDDLE, HIGH] = HEIGHTS;

/**
 * Light that doesn't come straight from the sun, and the shadows of trees. `lookAround` finds out what is known about a spot, once for each pixel or corner, and the others only work with that. Without
 * `SKYLIGHT`, everything gets the light of an open field. `skylit` takes the even light that a surface would get there, and gives what is left of it between houses and trees,
 * with the light that sunny ground and walls throw back. `leafy` says how much sun gets past the trees. `onGround` looks by itself and lights the ground, and `lying` what may lie on a bridge instead. For both, `sunny` says how much of the sun
 * reaches it, `storm` how much of the sun the clouds take, and `lamps` what street lamps give it.
 *
 * For each square, `sky` keeps how much of the sky is open at three heights and right above the ground or a roof. `below` is the light that comes back from below, with the height of the ground,
 * and `beside` the light that comes back from walls, with how high the shadows of trees lie.
 */
export const skylight = /* glsl */ `
  #ifdef SKYLIGHT
  uniform mediump sampler2DArray uAround; uniform vec4 uAroundBox[${LEVELS}]; uniform vec2 uAroundSlot[${LEVELS}]; uniform vec2 uAroundLow[${LEVELS}]; uniform vec2 uAroundOn; uniform float uUsed;
  // What the last look found: these three, how far the spot is over the ground, how high the spot is where shadows of trees are read, and how much of all this counts, from 0 to 1.
  vec4 hereSky, hereBeside; vec3 hereBelow; float hereOver, hereToSun, hereKnown;
  float inShade() { return mix(${num2(DEEP.shade)}, ${num2(LOW_SUN.shade)}, uUsed); }
  /** How much a square counts for a spot. It ends softly. */
  float covers(vec4 box, vec2 p) { vec2 at = abs(p - box.xy); return box.w > 0.0 ? 1.0 - smoothstep(0.84, 0.98, max(at.x, at.y) / box.z) : 0.0; }
  /** Reads one square. The sky is read a little way out from a wall, or its own house would shade it. Whatever knows how high it is over the ground saves one of three pictures. */
  void readAround(int i, vec3 p, vec3 n, vec3 q, float part, bool known) {
    vec4 box = uAroundBox[i]; vec2 at = (p.xz - box.xy) / box.z * 0.5 + 0.5 + n.xz * box.w * 1.6, on = (q.xz - box.xy) / box.z * 0.5 + 0.5;
    hereSky += part * textureLod(uAround, vec3(at, uAroundSlot[i].x), 0.0); hereBeside += part * textureLod(uAround, vec3(on, uAroundSlot[i].y + 1.0), 0.0);
    if (known) return;
    vec4 below = textureLod(uAround, vec3(at, uAroundSlot[i].y), 0.0);
    hereBelow += part * below.rgb; hereOver += part * (p.y - uAroundLow[i].x - below.a * uAroundLow[i].y);
  }
  void lookAround(vec3 p, vec3 n, vec3 q, float over, bool known) {
    hereSky = hereBeside = vec4(0.0); hereBelow = vec3(0.0); hereOver = over; hereToSun = hereKnown = 0.0;
    if (uAroundOn.x <= 0.0) return;
    float fine = covers(uAroundBox[0], p.xz), coarse = (1.0 - fine) * covers(uAroundBox[1], p.xz), all = fine + coarse;
    if (all <= 0.0) return;
    if (fine > 0.0) readAround(0, p, n, q, fine / all, known);
    if (coarse > 0.0) readAround(1, p, n, q, coarse / all, known);
    hereToSun = hereOver + q.y - p.y; hereKnown = all * uAroundOn.x;
  }
  /** Finds out what is known about a spot \`p\` that faces \`n\`. */
  void lookAround(vec3 p, vec3 n) { lookAround(p, n, p, 0.0, false); }
  /** The same for the ground and for plants, which know how high they are \`over\` it. Trees read their shadows at another spot \`q\`, on the way to the sun, or each would shade itself. */
  void lookAround(vec3 p, vec3 q, float over) { lookAround(p, vec3(0.0), q, over, true); }
  /** How much of the sky is open to a wall or a tree, up to \`top\` far above. */
  float rising(float top) {
    return hereOver < ${num(MIDDLE)} ? mix(hereSky.r, hereSky.g, clamp((hereOver - ${num(LOW)}) / ${num(MIDDLE - LOW)}, 0.0, 1.0)) : mix(mix(hereSky.g, hereSky.b, min((hereOver - ${num(MIDDLE)}) / ${num(HIGH - MIDDLE)}, 1.0)), top, smoothstep(${num(HIGH)}, 40.0, hereOver));
  }
  /** The same for what faces up: the ground, or a roof. */
  float overhead() { return mix(hereSky.r, hereSky.a, smoothstep(1.0, 2.6, hereOver)); }
  /** For a surface that knows some of this itself: how it was lit without this, and how much of the sky its own shape leaves open. */
  vec3 skylit(vec3 ambient, vec3 before, float own, vec3 n) {
    if (hereKnown <= 0.0) return before;
    float up = smoothstep(0.25, 0.65, n.y);
    // A wall can see no more than half of the sky, so that is all of it here.
    float sky = min(mix(min(1.0, rising(0.5) * 2.0), overhead(), up), own);
    vec3 back = mix(hereBelow * (1.0 - smoothstep(6.0, 30.0, hereOver)) + hereBeside.rgb * 1.4, hereBeside.rgb * (1.0 - smoothstep(1.0, 2.6, hereOver)), up);
    return mix(before, ambient * inShade() * mix(mix(0.2, 0.36, up), 0.88, sky) + uBeam * back * uAroundOn.y * 0.4, hereKnown);
  }
  vec3 skylit(vec3 ambient, vec3 n) { return skylit(ambient, ambient, 1.0, n); }
  /** The same for ground, as a share of \`uGround\`: the sun is most of it where it shines, and the sky is all of it in the shade. */
  vec3 grounded(float sunny) { return mix(vec3(1.0), mix(${num2(DEEP.ground)}, ${num2(LOW_SUN.ground)}, uUsed) * (mix(mix(0.32, 0.66, sunny), 1.04, overhead()) + uBeam * hereBeside.rgb * uAroundOn.y * 0.8), hereKnown); }
  /** How dark something is close to the street, where nothing better is known than how high it is. */
  float footed(float guess) { return mix(guess, 1.0, 0.8 * hereKnown); }
  /** How much of the sky the leaves of a tree see. */
  float crowned() { return mix(1.0, inShade() * mix(0.45, 1.08, rising(1.0)), hereKnown); }
  /** How much of the sun gets past the trees. A fifth of it does, or a roof beside a lit one would look black. Right above the ground it is 1, because trees lay their shadows there themselves. */
  float leafy() {
    float top = hereBeside.a * ${num(SHADE)};
    return mix(1.0, smoothstep(top - 1.0, top + 0.6, hereToSun), smoothstep(0.3, 1.3, hereToSun) * smoothstep(0.2, 1.2, top) * 0.8 * hereKnown);
  }
  #else
  void lookAround(vec3 p, vec3 n) {}
  void lookAround(vec3 p, vec3 q, float over) {}
  vec3 skylit(vec3 ambient, vec3 before, float own, vec3 n) { return before; }
  vec3 skylit(vec3 ambient, vec3 n) { return ambient; }
  vec3 grounded(float sunny) { return vec3(1.0); }
  float footed(float guess) { return guess; }
  float crowned() { return 1.0; }
  float leafy() { return 1.0; }
  #endif
  /** Lights what lies on the ground and may lie on a bridge instead. Call \`lookAround\` first. */
  vec3 lying(vec3 c, float sunny, float storm, vec3 lamps) { return mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - storm * 0.8) * (1.0 - sunny)) * (uGround * grounded(sunny * (1.0 - storm)) + lamps); }
  /** Lights the ground itself. */
  vec3 onGround(vec3 c, vec3 p, float sunny, float storm, vec3 lamps) { lookAround(p, p, 0.0); return lying(c, sunny, storm, lamps); }
`;
