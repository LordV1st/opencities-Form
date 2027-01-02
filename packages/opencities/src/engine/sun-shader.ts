import { through } from "./sky.ts";

/** Half the width of the sun in degrees. It is nearly three times as wide as in the real sky, where a screen would show only a dot, and still half as wide as the moon in firmament.ts. Its middle is right where the real one is. */
export const WIDE = 0.75;

/** The sun as a disc with its glow, laid over the finished colors of the sky. `seen` is how much of it the weather leaves, the same as of its light on the ground. Clouds in the picture of the sky hide it too, but for someone who looks for it with `uNames`, as for the stars, it shines through both. At night `uDisc` is the moon, so nothing is drawn then. */
export const sunDisc = /* glsl */ `
  ${through}
  vec3 sunlit(vec3 c, vec3 d, float seen) {
    // The glare is gone while the sun jumps to another time, and once it has set.
    float there = smoothstep(0.0, 0.3, uGlare.r) * (1.0 - smoothstep(0.55, 0.72, uNight));
    float off = degrees(length(d - uDisc)), soft = max(0.02, fwidth(off));
    if (there * max(seen, uNames) < 0.004 || off > 30.0) return c;
    // Only now, because reading the picture takes more than all the rest.
    seen = there * through(d, seen);
    // Near the horizon the light comes a long way through the air, which takes its blue first and then its green.
    float high = degrees(asin(clamp(uDisc.y, -1.0, 1.0)));
    vec3 tint = mix(mix(vec3(1.0, 0.46, 0.15), vec3(1.0, 0.70, 0.32), smoothstep(-0.5, 6.0, high)), vec3(1.0, 0.93, 0.74), smoothstep(6.0, 24.0, high));
    vec3 middle = mix(vec3(1.0, 0.86, 0.48), vec3(1.0, 0.99, 0.93), smoothstep(-0.5, 10.0, high));
    float far = max(0.0, off - ${WIDE});
    // Around a high sun the glow adds light to the blue. A low one stands in air that is bright already and would drown in it, so there the glow is its color instead, and the disc stays the brightest spot.
    vec3 bright = mix(c, max(c, vec3(1.0)), tint * seen * (0.75 * exp(-far * 1.1) + 0.3 * exp(-far * 0.25)));
    c = mix(mix(c, tint, seen * (0.5 * exp(-far * 0.7) + 0.38 * exp(-far * 0.16))), bright, smoothstep(10.0, 24.0, high));
    float disc = 1.0 - smoothstep(${WIDE} - soft, ${WIDE} + soft, off);
    return mix(c, max(c, middle), disc * smoothstep(0.02, 0.5, seen));
  }
`;
