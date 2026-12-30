/** The weather over a city, as a page knows it, such as from a weather station nearby. Whatever is left out stays as usual. */
export type Air = {
  /** How much of the sky is cloud, from 0 to 1. */ clouds?: number;
  /** Millimeters of water in an hour that fall as rain and as snow. */ rain?: number; snow?: number;
  /** Whether snow lies on the ground. */ white?: boolean;
  /** How far people can see, in meters. */ sight?: number;
  /** Where the wind comes from, as a compass direction in degrees, how fast it is 10 meters above the ground and how fast its gusts are, in meters a second. */
  wind?: { from: number; speed: number; gusts?: number };
};
/** What someone can choose: rain or snow as in a picture book, the real weather, or none. */
export type Weather = "rain" | "snow" | Air | null;
/** What the parts of a city need to know about the weather. All of it is from 0 to 1, unless it says otherwise. */
export type Effects = {
  /** How much the clouds hide the sun. */ storm: number;
  /** How far they spread its light, so that shadows fade away. */ soft: number;
  /** How bright closed clouds are, from thick ones with heavy rain to thin ones. */ glow: number;
  /** How gray and empty the sky gets with it, instead of showing its clouds. */ plain: number;
  /** How much of the sky is cloud, or null for a few fair ones. */ clouds: number | null;
  /** Snow on the ground, and wet streets with rings on the water. */ snow: number; wet: number;
  /** How clearly the falling rain and snow show, and what share of it falls. */ streaks: number; flakes: number; share: number;
  /** How far rain and snow drift to the east and the south on each meter that they fall, or null as usual. */ rainLean: [number, number] | null; snowLean: [number, number] | null;
  /** How far away the haze sits, where 1 is as usual. */ clear: number;
  /** The way the air moves, in meters a second to the east and the south, or null as usual. */ wind: [number, number] | null;
  /** How much plants sway, where 1 is a usual breeze. */ sway: number;
  /** How far gusts bend whole trees to the east and the south: together 0 below a strong wind, and 1 in the worst storm. */ bow: [number, number];
};

const CALM: Effects = { storm: 0, soft: 0, glow: 0, plain: 1, clouds: null, snow: 0, wet: 0, streaks: 0, flakes: 0, share: 1, rainLean: null, snowLean: null, clear: 1, wind: null, sway: 1, bow: [0, 0] };
const ramp = (from: number, to: number, x: number) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t); };
/** Drops fall at about 6 meters a second and flakes at about 1.5. Flakes in a gale would fly level, which looks like a fault. */
const DROP = 6, FLAKE = 1.5, SLANT = 1.4;

export function effectsOf(weather: Weather): Effects {
  if (!weather) return CALM;
  if (weather === "rain") return { ...CALM, storm: 1, wet: 1, streaks: 0.4 };
  if (weather === "snow") return { ...CALM, storm: 1, snow: 1, flakes: 0.95 };
  const { clouds, rain = 0, snow = 0, white = false, sight = Infinity, wind } = weather, falls = rain + snow, /* From 11 meters a second large branches move, and from about 25 trees fall. */ bends = ramp(11, 29, wind?.gusts ?? 0), cover = clouds === undefined ? (falls > 0 ? 1 : null) : Math.min(1, Math.max(0, clouds));
  const turn = ((wind?.from ?? 0) * Math.PI) / 180, moves: [number, number] | null = wind ? [-Math.sin(turn) * wind.speed, Math.cos(turn) * wind.speed] : null;
  const lean = (fall: number): [number, number] | null => { if (!moves) return null; const k = Math.min(1 / fall, SLANT / Math.max(0.01, Math.hypot(...moves))); return [moves[0] * k, moves[1] * k]; };
  // The sun comes through until most of the sky is closed, and rain falls from thicker clouds than gray weather has.
  const storm = Math.max(0.86 * ramp(0.6, 0.98, cover ?? 0), falls > 0 ? 0.94 : 0, sight < 1000 ? 0.9 : 0);
  return {
    storm, soft: storm,
    glow: 1 - 0.7 * ramp(0, 6, falls) - (falls > 0 ? 0.2 : 0), plain: 0, clouds: cover, snow: white ? 1 : 0, wet: rain > 0 ? 0.35 + 0.65 * ramp(0, 4, rain) : 0,
    // A drizzle is thin and faint, and a cloudburst dense.
    streaks: rain > 0 ? 0.2 + 0.24 * ramp(0, 8, rain) : 0, flakes: snow > 0 ? 0.95 : 0, share: 0.22 + 0.78 * ramp(0, 6, rain + snow * 3),
    rainLean: lean(DROP), snowLean: lean(FLAKE),
    // Real fog would hide the city from above, so it only comes closer.
    clear: 0.22 + 0.78 * ramp(0, 5000, sight),
    wind: moves, sway: wind ? Math.min(2.6, 0.25 + wind.speed / 5) : 1,
    bow: [-Math.sin(turn) * bends, Math.cos(turn) * bends],
  };
}

/** How fast rotors turn compared to a usual breeze. Up at the hub the wind is stronger than at the 10 meters where it is measured: below about 3 meters a second they stand, and above 25 they are stopped. */
export function rotorPace(speed: number, hub: number) {
  const up = speed * (Math.max(10, hub) / 10) ** 0.2;
  return up < 3 || up > 25 ? 0 : 0.35 + 1.05 * ramp(3, 12, up);
}
