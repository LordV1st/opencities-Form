/** What there is to ride. The coupe is the car, and comes in each of the paints. */
export const RIDES = ["coupe", "bike", "carpet", "duck", "tub"] as const;
export type RideName = (typeof RIDES)[number];
export const PAINTS = { red: "#a5160f", blue: "#12408f", yellow: "#d8a50d", green: "#1d6b3a", white: "#e6e6e3", black: "#16171a" } as const;
export type PaintName = keyof typeof PAINTS;
/** What someone can choose to fly with. Without it they fly with the jetpack, which is no choice: it shows by itself in the air. */
export const GEAR = ["cloud"] as const;
/** Flying gear for one person alone. opencities.dev doesn't offer it, because everything there takes someone along, but a page of its own can. */
export const SOLO = ["balloons", "bird", "broom"] as const;
export type SoloName = (typeof SOLO)[number];
export type GearName = (typeof GEAR)[number] | SoloName;
/** What a body can have on. `rc` is the remote control of a small car, which a page of its own can offer too. */
export type Worn = GearName | "jetpack" | "rc";
/** How many people fit, with whoever drives. Everything that can be chosen takes someone along. */
export const SEATS = { coupe: 4, bike: 2, carpet: 2, duck: 2, tub: 2, cloud: 2 } as const;
/** The person at this screen, as the one who takes others along. */
export const ME = "me";
/** Whether others can come along on it. */
export const shared = (way: unknown): way is keyof typeof SEATS => typeof way === "string" && Object.hasOwn(SEATS, way);
/** Every way to get around, in one list. */
export const WAYS = ["walk", ...RIDES, ...GEAR] as const;
export type Way = (typeof WAYS)[number];

export const isRide = (way: Way | SoloName): way is RideName => (RIDES as readonly string[]).includes(way);
/** A way that this version knows, or on foot for one from an older or newer version. */
export const wayOf = (way: unknown): Way => ((WAYS as readonly unknown[]).includes(way) ? (way as Way) : "walk");
export const isGear = (way: Way | SoloName): way is GearName => ([...GEAR, ...SOLO] as readonly string[]).includes(way);
