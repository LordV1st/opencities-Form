/** What a tower looks like: how wide it is at its foot and under the house, in meters. */
export type Tower = {
  foot: number; neck: number;
  /** Concrete up to this height, how wide it is there, how much its foot flares, and whether it is painted. */
  concrete?: { to: number; wide: number; flare?: number; painted?: true };
  /** Four legs of steel with struts between them. `foot` is then the distance between two legs. */
  lattice?: true;
  /** Its foot is green, lighter from ring to ring. */
  green?: true;
};
/** The houses that `turbine-models.ts` can draw. `plain` is for types that nobody has measured. */
export type LookName = "delta" | "n117" | "cylinder" | "micon" | "tacke600" | "tacke1500" | "hsw" | "bonus" | "suedwind" | "vestas" | "enventus" | "cypress" | "e160" | "drop" | "plain";
/** One type of turbine as its maker builds it, in meters. `z` runs from the middle of the tower toward the wind, and `y` up from the middle of the rotor. */
export type Make = {
  /** Which house it has up close. A `drop` is also drawn as one from far away, as Enercon built them for a long time. */
  look: LookName;
  /** How far the house reaches behind the tower and in front of it, how wide it is, and its lowest and highest point. An Enercon's reaches to the tip of its nose. */
  house: [back: number, front: number, wide: number, low: number, high: number];
  /** How far the blades turn in front of the tower, how thick the hub is from its middle, and how far its nose reaches beyond the blades. */
  hub: [ahead: number, thick: number, nose: number];
  /** How wide a blade is at its widest, how far out that is, and how wide it is at 90 % of its length. */
  blade: [wide: number, at: number, narrow: number];
  tower: Tower | ((hub: number) => Tower);
  /** How far the cooler on its roof stands above it. */
  rack?: number;
  /** How far the ring of its generator reaches from the middle, when it is larger than the house. */
  ring?: number;
  /** Where its two red lights stand, on the roof or on the cooler: how far beside the middle and how far toward the wind. */
  lamps?: [beside: number, z: number];
  /** What stands on the sides of a drop. */
  label?: string;
  /** The sides of its house are red all over, as a warning for pilots. */
  red?: true;
};

const steel = (foot: number, neck: number): Tower => ({ foot, neck });
/** Bare concrete below and steel above, as Nordex and others stack very tall towers. */
const hybrid = (foot: number, neck: number, to = 100): Tower => ({ foot, neck, concrete: { to, wide: neck * 1.32 } });
/** Rings of painted concrete that flare toward the ground, as Enercon stacks them. */
const rings = (foot: number, neck: number, to: number, flare: number): Tower => ({ foot, neck, green: true, concrete: { to, wide: neck * 1.06, flare, painted: true } });
/** The three newest types of Nordex share one house. */
const delta = (blade: Make["blade"], short: Tower, tall: Tower): Make => ({ look: "delta", house: [-8.3, 4.3, 4.2, -1.75, 1.85], hub: [6.4, 2.75, 2.5], blade, tower: (hub) => (hub >= 140 ? tall : short), rack: 1.17, lamps: [1.45, -7.55], red: true });

/** The same house, sold with blades of two lengths. */
const TW15: Make = { look: "tacke1500", house: [-6.2, 2.2, 2.9, -1.5, 1.75], hub: [3.6, 1.45, 1.5], blade: [2.9, 7, 1.05], tower: steel(4, 2.5) };

/**
 * The types that the viewer draws as they are. All others get the typical sizes of `sizesOf`.
 * Measured by their makers: the houses and blades of Nordex N133, N149 and N163 ("Abmessungen Maschinenhaus und Rotorblätter", E0004289528, 2021), the GE Cypress ("Technische Beschreibung und Daten 5.5-158", 2020) and the blades of the Vestas V52 (General Specification 946506).
 * Read from the official aerial photo of March 2026 (Geobasis NRW, 10 cm): how long and wide the other houses are, and the feet of all towers that are built.
 * The Enercon E-175 has the house of the data sheet D02766490 (2023), with the wider generator of its version E2 as "Windletter" gives it. The Nordex N175 has the house of the N163, as Nordex says. Their towers and the width of their blades are estimated.
 * Estimated from openly licensed photos: how high the older houses are, the necks of their towers, and their blades. The house of the Vestas V172 is estimated altogether.
 */
export const MAKES: Record<string, Make> = {
  "Tacke TW 600 e": { look: "tacke600", house: [-3.9, 1.5, 2.3, -1.15, 1.35], hub: [2.35, 0.95, 0.95], blade: [1.9, 4.5, 0.75], tower: steel(4.1, 2.2) },
  "Tacke TW 1.5 sl": TW15,
  "Tacke TW 1.5s": TW15,
  "Nordex N43": { look: "cylinder", house: [-4.4, 1.5, 1.75, -0.88, 0.88], hub: [2.3, 0.8, 1.35], blade: [1.75, 4.2, 0.7], tower: { foot: 14.4, neck: 1.7, lattice: true } },
  "Nordex N50": { look: "cylinder", house: [-5.2, 1.8, 2.3, -1.15, 1.15], hub: [2.75, 1.05, 1.6], blade: [2.05, 5, 0.8], tower: steel(4, 2.1) },
  "Südwind S46": { look: "suedwind", house: [-5.2, 1.6, 3.1, -1.25, 1.4], hub: [2.5, 0.95, 1.4], blade: [1.9, 4.5, 0.75], tower: steel(3.8, 2.1) },
  "HSW 1000": { look: "hsw", house: [-5.7, 1.8, 2.8, -1.35, 1.45], hub: [3, 1.35, 1.35], blade: [2.35, 5.6, 0.9], tower: steel(5, 2.6) },
  "NEG Micon NM 1000": { look: "micon", house: [-5, 1.6, 2.6, -1.4, 1.25], hub: [2.8, 1.2, 1.9], blade: [2.45, 6, 0.9], tower: steel(4.1, 2.5) },
  "AN 1,3 MW/62": { look: "bonus", house: [-7.4, 2, 2.3, -1.25, 1.45], hub: [3.1, 1.25, 1.35], blade: [2.5, 6, 0.9], tower: steel(4, 2.4) },
  "Vestas V52": { look: "vestas", house: [-4.6, 1.7, 2.05, -1.15, 1.35], hub: [2.8, 1.05, 1.3], blade: [2.3, 5, 0.62], tower: steel(3.9, 2.2) },
  "Vestas V80": { look: "vestas", house: [-7, 2.3, 3.1, -1.6, 1.75], hub: [3.9, 1.5, 1.6], blade: [3.4, 7.5, 0.95], tower: steel(4.25, 2.3), lamps: [1.1, -5.8] },
  "Vestas V172-7.2": { look: "enventus", house: [-10.5, 3.6, 4.2, -1.9, 2], hub: [5.7, 2.2, 2], blade: [4.3, 13, 1.2], tower: (hub) => (hub >= 170 ? hybrid(9.5, 3.6, 110) : hybrid(9, 3.6)), rack: 3.17, lamps: [1.8, -9.4] },
  "Enercon E-48": { look: "drop", house: [-3.1, 5.2, 3.9, -1.95, 1.95], hub: [3, 1.95, 2.2], blade: [2.2, 3.6, 0.8], tower: { ...steel(3.6, 1.7), green: true } },
  "Enercon E-53": { look: "drop", house: [-3.1, 5.2, 3.9, -1.95, 1.95], hub: [3, 1.95, 2.2], blade: [2.35, 3.8, 0.8], tower: { ...steel(4.1, 1.7), green: true } },
  "Enercon E-82 E2": { look: "drop", house: [-3.9, 7.4, 5, -2.5, 2.5], hub: [4.3, 2.5, 3.1], blade: [3.8, 5.2, 1.05], tower: rings(12.6, 2.6, 110, 1.9) },
  "Enercon E-115": { look: "drop", house: [-5.2, 9.5, 5.3, -2.65, 2.65], hub: [6.2, 2.65, 3.3], blade: [4.6, 7.5, 1.3], tower: rings(13.4, 2.9, 124, 2.8), label: "E-115" },
  "Enercon E-160": { look: "e160", house: [-10.2, 3.86, 4.99, -1.85, 1.55], hub: [6, 1.95, 1.9], blade: [4.2, 11, 1.15], tower: rings(9.4, 3.6, 107, 1), red: true, lamps: [1.8, -9.6] },
  "Enercon E-175": { look: "e160", house: [-11.8, 3.86, 4.99, -1.85, 1.55], hub: [6.07, 1.95, 1.98], blade: [4.4, 12.5, 1.2], tower: rings(9.4, 3.6, 85, 1), ring: 5, red: true, lamps: [1.8, -11.2] },
  "Nordex N117": { look: "n117", house: [-8, 2.7, 3.8, -1.75, 1.85], hub: [4.6, 1.6, 1.25], blade: [3.35, 8.5, 1], tower: steel(4.5, 3), red: true, lamps: [1.1, -7.35] },
  "Nordex N133": delta([3.94, 11, 1.14], steel(4.4, 3.3), hybrid(9, 3.3)),
  "Nordex N149": delta([4.2, 9.6, 1.21], steel(4.4, 3.3), hybrid(9, 3.3)),
  "Nordex N163": delta([4.15, 12.2, 1.11], steel(4.5, 3.3), hybrid(8.6, 3.3)),
  "Nordex N175": delta([4.3, 13, 1.15], steel(4.5, 3.3), hybrid(9, 3.3)),
  "GE 5.8-158": { look: "cypress", house: [-10.4, 2.4, 4.2, -1.95, 2.35], hub: [4.17, 1.95, 1.9], blade: [4, 12, 1.35], tower: hybrid(7.9, 3.7, 92), rack: 0.63, lamps: [1.3, -9.1] },
  "GE 6.0-164": { look: "cypress", house: [-10.4, 2.4, 4.2, -1.95, 2.35], hub: [4.17, 1.95, 1.9], blade: [4, 12.5, 1.35], tower: hybrid(8.5, 3.7), rack: 0.63, lamps: [1.3, -9.1] },
};
