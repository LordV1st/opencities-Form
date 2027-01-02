import * as THREE from "three";
import { LIGHT, SUN } from "./shaders.ts";

export type Time = "sunrise" | "noon" | "afternoon" | "sunset" | "night";
/** Where the sun stands at some moment, in degrees: how high, which is below 0 once it has set, and in which direction of the compass. */
export type Sun = { up: number; toward: number; /** Where the moon stands, counted the same way, and how much of it shines, from 0 to 1. Without it, a full moon hangs in the same spot all night. */ moon?: { up: number; toward: number; lit: number }; /** Shadows as long as they really are and clear to see, for whoever plans with them. Otherwise they are shorter and faint, so that streets stay bright. */ exact?: boolean };
/** One of the lights with a name, or the light of any moment of a day. */
export type Daylight = Time | Sun;
type Spot = readonly [east: number, up: number, south: number];
export type Hour = {
  /** How high the sun is, in degrees, also at night, when the disc in the sky is the moon. */
  height: number;
  /** Whether it is still on its way up, which gives a low sun other colors, and whether the moon shines instead. */
  morning: boolean; moon: boolean;
  /** Whether shadows are as long as they really are. The map draws them finer then, around what people look at. */
  exact: boolean;
  /** How much people's eyes have got used to a low sun, from 0 to 1. Only for exact shadows. */
  used: number;
  /** Whether light comes straight from the sun or the moon, from 0 to 1. After sunset, all of it comes from the sky. */
  straight: number;
  /** A closed sky, in linear units. At night it holds the light of the town. */
  pale: Spot;
  /** How bright the sun makes the clouds, and how much of its color spreads over the whole sky. */
  clouds: readonly [bright: number, spread: number];
  sky: string; mid: string; horizon: string; storm: string;
  /** Where the light comes from, which sets every shadow. Never very low, or shadows would cross the whole city. */
  sun: Spot;
  /** Where the sun or moon hangs in the sky, which can be lower than the light. */
  disc: Spot;
  /** The light's color, and how much of the sky's own light is left. */
  beam: Spot; shade: Spot;
  /** Tints the ground, whose photos were taken at midday. */
  ground: Spot;
  glare: Spot;
  /** How dark shadows are, and how many lights are on. */
  dark: number; night: number;
};

type Light = Omit<Hour, "height" | "morning" | "moon" | "exact" | "used" | "straight">;
/** Every place starts in the afternoon. */
const LIGHTS: Record<Time, Light> = {
  sunrise: { pale: [0.35, 0.335, 0.36], clouds: [0.8, 0.76], sky: "#6b8fbd", mid: "#d9b7bd", horizon: "#f7cfa6", storm: "#8f929d", sun: [0.8, 0.42, 0.28], disc: [0.9, 0.1, 0.32], beam: [1.0, 0.76, 0.52], shade: [0.84, 0.82, 0.92], ground: [0.92, 0.82, 0.78], glare: [1.0, 0.72, 0.42], dark: 0.3, night: 0.12 },
  noon: { pale: [0.67, 0.695, 0.73], clouds: [0.8, 0.16], sky: "#2f78c0", mid: "#8fc0e2", horizon: "#dbe8ef", storm: "#aab2ba", sun: [-0.12, 0.92, 0.42], disc: [-0.12, 0.92, 0.42], beam: [1.0, 0.97, 0.9], shade: [1.02, 1.03, 1.05], ground: [1.06, 1.06, 1.06], glare: [1.0, 0.97, 0.88], dark: 0.4, night: 0 },
  afternoon: { pale: [0.57, 0.595, 0.63], clouds: [1.25, 0.16], sky: LIGHT.sky, mid: LIGHT.mid, horizon: LIGHT.horizon, storm: LIGHT.storm, sun: SUN, disc: [-0.62, 0.3, 0.5], beam: [1.0, 0.91, 0.76], shade: [1, 1, 1], ground: [1, 1, 1], glare: [1.0, 0.85, 0.6], dark: 0.36, night: 0 },
  sunset: { pale: [0.24, 0.215, 0.235], clouds: [0.8, 0.76], sky: "#39507f", mid: "#c08791", horizon: "#f3a265", storm: "#7a7480", sun: [-0.84, 0.4, 0.24], disc: [-0.94, 0.07, 0.27], beam: [1.0, 0.6, 0.32], shade: [0.72, 0.64, 0.76], ground: [0.86, 0.68, 0.62], glare: [1.0, 0.58, 0.26], dark: 0.32, night: 0.22 },
  night: { pale: [0.027, 0.031, 0.044], clouds: [0.08, 0.35], sky: "#050a17", mid: "#0c1630", horizon: "#1d2943", storm: "#151a26", sun: [-0.5, 0.7, 0.5], disc: [-0.62, 0.42, 0.5], beam: [0.13, 0.17, 0.27], shade: [0.2, 0.25, 0.4], ground: [0.17, 0.21, 0.32], glare: [0.3, 0.37, 0.5], dark: 0.25, night: 1 },
};

/** The blue between sunset and night. It has no name of its own, only moments pass through it. The sun has gone and the moon isn't up yet, so there is no beam and no shadow. */
const DUSK: Light & Pick<Hour, "straight"> = { straight: 0, ...LIGHTS.sunset, pale: [0.09, 0.098, 0.14], clouds: [0.31, 0.48], sky: "#1b2c56", mid: "#465079", horizon: "#97808c", storm: "#3f4456", beam: [0, 0, 0], shade: [0.42, 0.45, 0.62], ground: [0.42, 0.42, 0.54], glare: [0, 0, 0], dark: 0, night: 0.72 };

const at = (v: Spot) => new THREE.Vector3(...v), color = (c: string) => new THREE.Color(c), { degToRad, lerp, radToDeg, smoothstep } = THREE.MathUtils;
/** With the sun this far below the horizon, in degrees, the light is that of dusk, where the moon takes over, and then that of the night. */
const BLUE = -4.5;
export const NIGHT = -9;
export const HOURS = Object.fromEntries(Object.entries(LIGHTS).map(([name, light]) => { const moon = name === "night"; return [name, { ...light, height: moon ? NIGHT : radToDeg(Math.asin(at(light.disc).normalize().y)), morning: name === "sunrise", moon, exact: false, used: 0, straight: 1 }]; })) as Record<Time, Hour>;

/** A direction with length 1, from its height and its direction of the compass in degrees. */
export const directionOf = (up: number, toward: number): Spot => { const [a, b] = [up, toward].map(degToRad); return [Math.sin(b) * Math.cos(a), Math.sin(a), -Math.cos(b) * Math.cos(a)]; };

/** Where the light comes from under a sun or a moon this high. Never very low, or shadows would cross the whole city. */
const over = (up: number, toward: number) => directionOf(Math.max(up, 25 + 0.45 * Math.max(0, up)), toward);
/** The night under the real moon. A thin or a low one lights less, and once it has set there is no beam and no shadow. The sky makes up for some of that, so that people still find their way. */
function moonlit(night: Hour, { up, toward, lit }: NonNullable<Sun["moon"]>): Hour {
  const much = smoothstep(up, 0, 10) * (0.4 + 0.6 * lit), some = (v: Spot, by: number): Spot => [v[0] * by, v[1] * by, v[2] * by];
  // All shadows are drawn anew when it moves on, so they do that by whole degrees, and not at all without a moon.
  return { ...night, straight: much, sun: much ? over(Math.round(up), Math.round(toward)) : night.sun, disc: directionOf(up, toward), beam: some(night.beam, much), glare: some(night.glare, much), dark: night.dark * much, shade: some(night.shade, 1 + 0.3 * (1 - much)) };
}

/** The lowest sun whose shadows can be exact, in degrees. They are 14 times as long as what throws them then. */
const LOWEST = 4;
/** How much darker exact shadows are under a low sun and under a high one. A low one hardly lights the ground more than the sky does, and it leaves whole streets in the shade. */
const CLEAR = [1.2, 1.7] as const;
/** With exact shadows people look at a garden at some hour, where their eyes would have got used to a low sun. So the light of the afternoon, which the sun has from 12 degrees up, holds down to 5, and that of the evening down to the horizon. */
const seenAs = (up: number) => (up < 0 ? BLUE + (up / BLUE - 1) * (BLUE - 3) : Math.max(up, Math.min(12, 3 + 1.8 * up)));
/** How much brighter the shade is then too, because nearly everything lies in it. */
const USED = 1.35;
/** How much higher the sun seems to stand than it does, in degrees, because the air bends its light: half a degree at the horizon, which is why it still shows for a few minutes after it has set. After Saemundsson. Nobody sees it farther down, so there it is where it is. */
const lifted = (up: number) => { const h = Math.max(up, -1); return (smoothstep(up, -3, -1) * 1.02) / 60 / Math.tan(degToRad(h + 10.3 / (h + 5.11))); };
/** The direction in which people see a sun that stands there. */
export const seenAt = (up: number, toward: number) => directionOf(up + lifted(up), toward);
/** The light of a moment, between the two lights above whose sun is a little lower and a little higher. */
export function hourOf(time: Daylight): Hour {
  if (typeof time === "string") return HOURS[time];
  const { up, toward } = time, { afternoon, noon } = HOURS, night = time.moon ? moonlit(HOURS.night, time.moon) : HOURS.night, morning = toward < 180, moon = up < BLUE, exact = !moon && Boolean(time.exact), low = morning ? HOURS.sunrise : HOURS.sunset, h = exact ? seenAs(up) : up;
  const [from, to, start, end] = moon ? [night, DUSK, NIGHT, BLUE] as const : h < 3 ? [DUSK, low, BLUE, 3] as const : h < 12 ? [low, afternoon, 3, 12] as const : [afternoon, noon, 12, 50] as const, k = smoothstep(h, start, end);
  const spot = (a: Spot, b: Spot): Spot => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], hue = (a: string, b: string) => `#${color(a).lerp(color(b), k).getHexString()}`;
  const used = exact ? smoothstep(up, BLUE, 3) * (1 - smoothstep(up, 8, 25)) : 0, more = lerp(1, USED, used), lit = (v: Spot): Spot => [v[0] * more, v[1] * more, v[2] * more];
  return {
    height: Math.max(NIGHT, up), morning, moon, exact, used, straight: lerp(from.straight, to.straight, k), pale: spot(from.pale, to.pale), clouds: [lerp(from.clouds[0], to.clouds[0], k), lerp(from.clouds[1], to.clouds[1], k)],
    sky: hue(from.sky, to.sky), mid: hue(from.mid, to.mid), horizon: hue(from.horizon, to.horizon), storm: hue(from.storm, to.storm),
    sun: moon ? night.sun : exact ? directionOf(Math.max(up, LOWEST), toward) : over(up, toward), disc: moon ? night.disc : seenAt(up, toward),
    beam: spot(from.beam, to.beam), shade: lit(spot(from.shade, to.shade)), ground: lit(spot(from.ground, to.ground)), glare: spot(from.glare, to.glare),
    dark: lerp(from.dark, to.dark, k) * (exact ? lerp(1, lerp(...CLEAR, smoothstep(up, 5, 20)), smoothstep(up, BLUE, 3)) : 1), night: lerp(from.night, to.night, k),
  };
}

/** How far the sun moves from one light to another, in degrees. Without the real moon, all of the night is one light. */
export const wayOf = (a: Hour, b: Hour) => Math.max(Math.abs(a.height - b.height), radToDeg(at(a.disc).angleTo(at(b.disc))));
/** After a longer way than this, in degrees, the sun fades out and in again. On a shorter one it takes its shadows and the sky along. */
export const JUMP = 15;
/** Drawing all shadows again is a lot of work, so while the sun moves on, it waits for this much of a full step in between, which is about 0.15 seconds. */
const APART = 0.4;

/** How many times as strong the sun and the shadows on the ground are. */
export type Deep = { sun: number; dark: number };
/** One city's light. Every material shares these uniforms, so a new time of day reaches all of them at once. */
export function buildLight() {
  const start = HOURS.afternoon;
  const uniforms = {
    uSky: { value: color(start.sky) }, uMid: { value: color(start.mid) }, uHorizon: { value: color(start.horizon) },
    uSun: { value: at(start.sun).normalize() }, uDisc: { value: at(start.disc).normalize() },
    uBeam: { value: at(start.beam) }, uShade: { value: at(start.shade) }, uGround: { value: at(start.ground) }, uGlare: { value: at(start.glare) },
    uDark: { value: start.dark }, uNight: { value: start.night },
    // No shader reads these two. skylight.ts makes up for darker corners with them.
    uUsed: { value: start.used }, uStraight: { value: start.straight },
  };
  const clear = color(start.horizon), stormy = color(start.storm), beam = at(start.beam), glare = at(start.glare);
  let hour = start, /** The hour whose sun shines. */ shines = start, up = 1, dark = start.dark, waited = APART;
  return {
    uniforms,
    set: (time: Daylight) => (hour = hourOf(time)),
    /** Moves the light a step toward the chosen time. `lift` is how much light gray clouds scatter into the shade, and `soft` how far shadows fade with it. `deep` says how many times as strong the sun and the shadows on the ground are, once `uUsed` and `uStraight` have moved. `turn` runs once, when the light has moved to its new place, and hears whether its shadows should be exact. */
    settle(step: number, storm: number, turn: (exact: boolean) => void, lift = 0, soft = 0, deep: () => Deep = () => ({ sun: 1, dark: 1 })) {
      const u = uniforms;
      u.uUsed.value += (hour.used - u.uUsed.value) * step; u.uStraight.value += (hour.straight - u.uStraight.value) * step;
      const more = deep();
      const waits = shines !== hour, far = waits && wayOf(shines, hour) > JUMP;
      waited += step;
      // After a long way the sun fades out, moves while nobody can see it, and fades back in, so shadows never jump.
      if (far) up = Math.max(0, up - step);
      if (waits && (far ? up <= 0 : waited >= APART)) {
        if (far) { beam.set(...hour.beam); glare.set(...hour.glare); dark = hour.dark * (1 - soft); }
        const other = shines.exact !== hour.exact;
        shines = hour;
        u.uDisc.value.set(...hour.disc).normalize();
        const sun = at(hour.sun).normalize();
        // Without the real moon nothing moves all night, and shadows stay as they are.
        if (other || !sun.equals(u.uSun.value)) { u.uSun.value.copy(sun); waited = 0; turn(hour.exact); }
      }
      if (!far || shines === hour) up = Math.min(1, up + step);
      beam.lerp(at(shines.beam), step); glare.lerp(at(shines.glare), step); dark += (shines.dark * (1 - soft) - dark) * step;
      u.uBeam.value.copy(beam).multiplyScalar(up * more.sun); u.uGlare.value.copy(glare).multiplyScalar(up); u.uDark.value = Math.min(1, dark * up * more.dark);
      u.uSky.value.lerp(color(hour.sky), step); u.uMid.value.lerp(color(hour.mid), step);
      clear.lerp(color(hour.horizon), step); stormy.lerp(color(hour.storm), step);
      u.uHorizon.value.copy(clear).lerp(stormy, storm);
      u.uShade.value.lerp(at(hour.shade).multiplyScalar(1 + 0.16 * lift), step); u.uGround.value.lerp(at(hour.ground), step);
      u.uNight.value += (hour.night - u.uNight.value) * step;
    },
  };
}
