import { BLANK_EDGE } from "./sharp-format.mjs";

/** Mixes the levels over the wide photo. `c` is the color so far. */
export const sharpShader = (from: string) => /* glsl */ `
  #ifdef SHARP_GROUND
  uniform float uSharpOn; uniform float uSharpWide[SHARP_GROUND]; uniform vec4 uSharpBox[SHARP_GROUND];
  uniform sampler2D uSharp0; uniform sampler2D uSharp1; uniform sampler2D uSharp2;
  vec3 sharper(sampler2D level, float wide, vec4 box, vec2 at, vec3 c) {
    vec4 t = texture2D(level, at / wide);
    vec2 inside = min(at - box.xy, box.zw - at);
    return mix(c, t.rgb / max(t.a, 0.01), smoothstep(0.0, ${BLANK_EDGE.toFixed(3)} * wide, min(inside.x, inside.y)) * smoothstep(0.5, 0.98, t.a));
  }
  vec3 ${from}(vec2 at, vec3 c) {
    c = sharper(uSharp2, uSharpWide[2], uSharpBox[2], at, c);
    c = sharper(uSharp1, uSharpWide[1], uSharpBox[1], at, c);
    return sharper(uSharp0, uSharpWide[0], uSharpBox[0], at, c);
  }
  #endif
`;
