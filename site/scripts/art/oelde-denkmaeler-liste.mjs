// Where Oelde's small monuments stand, which way they face as a compass direction, and what they look like from far away.
// `light` lists plain blocks: [color, left, right, front, back, low, high, height where a roof begins], in meters, seen from the front. The front has negative numbers.
const OSM = "https://www.openstreetmap.org/";

export const MONUMENTS = [
  {
    id: "kruzifix-haus-geist-weg", name: "Kruzifix am Haus-Geist-Weg", at: [51.82721, 8.10986], faces: 166, source: OSM,
    light: [["#4a3a30", -0.1, 0.1, -0.1, 0.1, 0, 2.2], ["#4a3a30", -0.5, 0.5, -0.1, 0.1, 1.7, 1.8], ["#7d9186", -0.7, 0.7, -0.2, 0.2, 1.6, 2.4, 1.7], ["#d9cdb8", -0.1, 0.1, -0.2, -0.1, 1, 1.7]],
    notes: "Built in Blender after a photo by LordV1st of December 2026. All heights and widths were measured in it. Estimated: the back, the sides, and that the roof is 0.36 m deep.",
  },
];
