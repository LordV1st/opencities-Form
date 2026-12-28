// Where Oelde's small monuments stand, which way they face as a compass direction, and what they look like from far away.
// `light` lists plain blocks: [color, left, right, front, back, low, high, height where a roof begins], in meters, seen from the front. The front has negative numbers.
// `up` hangs something on a wall, that many meters over the ground.
const OSM = "https://www.openstreetmap.org/copyright", ATH = "https://commons.wikimedia.org/wiki/Category:Cultural_heritage_monuments_in_Oelde";

/** A chapel from far away: its front with a gable, the walls and the roof behind it, and the bright room in its arch. Widths are given from the middle, as in Blender. */
const chapel = (half, eaves, ridge, deep, wall, roof, [w, low, high, room = "#d6d3c9"], thick = 0.4) => [
  [wall, -half, half, 0, thick, 0, ridge, eaves], [wall, -half, half, thick, deep, 0, eaves], [roof, -half, half, thick, deep, eaves, ridge - 0.2, eaves + 0.1], [room, -w, w, -0.1, 0, low, high],
];

/** A chapel of the Way of the Cross in Stromberg. `more` says what is estimated there besides its size. */
const station = (nr, at, faces, more, ...shape) => ({
  id: `kreuzweg-${nr}`, name: `Kreuzweg Stromberg, Station ${nr}`, at, faces, source: ATH, light: chapel(...shape),
  notes: `Built in Blender after photos by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the photos, and so ${more}.`,
});

const BRICK = "#8a4334", SLATE = "#43474c", TILE = "#8d4b36";

export const MONUMENTS = [
  {
    id: "kruzifix-haus-geist-weg", name: "Kruzifix am Haus-Geist-Weg", at: [51.82721, 8.10986], faces: 166, source: OSM,
    light: [["#4a3a30", -0.1, 0.1, -0.1, 0.1, 0, 2.2], ["#4a3a30", -0.5, 0.5, -0.1, 0.1, 1.7, 1.8], ["#7d9186", -0.7, 0.7, -0.2, 0.2, 1.6, 2.4, 1.7], ["#d9cdb8", -0.1, 0.1, -0.2, -0.1, 1, 1.7]],
    notes: "Built in Blender after a photo by LordV1st of December 2026. All heights and widths were measured in it. Estimated: the back, the sides, and that the roof is 0.36 m deep.",
  },
  {
    id: "wegekreuz-ennigerloher-strasse", name: "Wegekreuz an der Ennigerloher Straße", at: [51.82345, 8.110404], faces: 344, source: ATH,
    light: [["#3a2621", -0.1, 0.1, 0, 0.1, 0, 3.2], ["#3a2621", -0.6, 0.6, 0, 0.1, 2.2, 2.4], ["#2f3436", -1, 1, -0.3, 0.3, 2.1, 3.3, 2.2], ["#d9dcd8", -0.1, 0.1, -0.2, 0, 1.2, 2.4]],
    notes: "Built in Blender after a photo by Ath (CC0) on Wikimedia Commons. Its height of 3.3 m, the back and the depth of the roof are estimated. It stands between the road and the hedge that the aerial photo shows, and its exact spot is estimated.",
  },
  {
    id: "wegekreuz-gresshoffweg", name: "Wegekreuz am Gresshoffweg", at: [51.79129, 8.122362], faces: 335, source: ATH,
    light: [["#7a564b", -0.5, 0.5, -0.4, 0.4, 0, 1.1], ["#7a564b", -0.1, 0.1, -0.1, 0.1, 1.1, 3.2], ["#7a564b", -0.5, 0.5, -0.1, 0.1, 2.6, 2.8], ["#d5d1c6", -0.1, 0.1, -0.2, -0.1, 1.8, 2.8]],
    notes: "Built in Blender after photos by Ath (CC0) on Wikimedia Commons. Its height of 3.2 m and all other sizes are estimated from the photos. The writing on its plinth is only hinted at, because it holds the names of private people.",
  },
  {
    id: "bildstock-b-61", name: "Bildstock an der B 61", at: [51.803935, 8.217536], faces: 180, source: ATH,
    light: [["#a5a79c", -0.5, 0.5, -0.3, 0.3, 0, 2], ["#8f9186", -0.7, 0.7, -0.4, 0.4, 2, 2.2], ["#a5a79c", -0.5, 0.5, -0.3, 0.3, 2.2, 2.8], ["#7d7f73", -0.1, 0.1, -0.1, 0.1, 2.8, 3.1]],
    notes: "Built in Blender after photos by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the photos, and so is the back.",
  },
  {
    id: "strassenpumpe-estinghauserhof", name: "Straßenpumpe am Estinghauserhof", at: [51.823021, 8.14344], faces: 165, source: ATH,
    light: [["#57483b", -0.2, 0.2, -0.1, 0.2, 0, 1.7], ["#57483b", -0.2, 0.1, -0.4, -0.1, 0, 1.1], ["#3f4345", -0.3, 0.4, -0.3, 0.3, 1.7, 1.8]],
    notes: "Built in Blender after photos by GeorgDerReisende (CC BY-SA 4.0) on Wikimedia Commons. All sizes are estimated from the paving stones and the car beside it.",
  },
  {
    id: "strassenpumpe-muensterstrasse", name: "Straßenpumpe an der Münsterstraße", at: [51.802399, 8.203061], faces: 225, source: ATH,
    light: [["#7d5d41", -0.2, 0.2, -0.1, 0.1, 0, 2.1], ["#d9dad6", -1.2, 1.2, 0.1, 0.3, 0, 1.3], ["#8b897e", -0.9, -0.2, -0.4, 0, 0, 0.5]],
    notes: "Built in Blender after photos by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the wall and the paving beside it.",
  },
  {
    id: "wegekreuz-stromberger-strasse", name: "Wegekreuz an der Stromberger Straße", at: [51.810856, 8.161696], faces: 46, source: ATH,
    light: [["#40291f", -0.1, 0.1, 0, 0.1, 0, 2.6], ["#40291f", -0.6, 0.6, 0, 0.1, 2.6, 2.7], ["#33211b", -0.8, 0.8, -0.2, 0.2, 2.4, 3.3, 2.5]],
    notes: "Built in Blender after a photo by Ath (CC0) on Wikimedia Commons. Its height of 3.3 m and all other sizes are estimated from the photo. The spot is that of the wayside cross in OpenStreetMap. The point in the district's list is 116 m away.",
  },
  {
    id: "wegekreuz-rhedaer-strasse", name: "Wegekreuz an der Rhedaer Straße", at: [51.836438, 8.178431], faces: 170, source: ATH,
    light: [["#77786c", -0.5, 0.5, -0.2, 0.2, 0, 0.8], ["#33251f", -0.1, 0.1, 0, 0.1, 0.8, 2.4], ["#2f2622", -0.8, 0.8, -0.2, 0.2, 2.2, 3, 2.3]],
    notes: "Built in Blender after a photo by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the photo, and so is the back.",
  },
  {
    id: "wegekreuz-forthbachweg", name: "Wegekreuz am Forthbachweg", at: [51.777596, 8.153804], faces: 340, source: ATH,
    light: [["#6f3a26", -0.1, 0.1, 0, 0.1, 0, 2.3], ["#6f3a26", -0.5, 0.5, 0, 0.1, 1.9, 2.1], ["#59402f", -0.8, 0.8, -0.2, 0.2, 1.8, 2.5, 1.9], ["#777a70", -0.3, 0.3, -0.2, 0.2, 0, 0.4]],
    notes: "Built in Blender after a photo by Ath (CC0) on Wikimedia Commons. All sizes and the back are estimated from the photo. The spot is where the state's aerial photo shows a paved path and the corner of a white fence, as behind the cross in the photo. The point in the district's list is 850 m away, at a farm.",
  },
  {
    id: "hohes-wegekreuz-forthbachweg", name: "Hohes Wegekreuz am Forthbachweg", at: [51.777089, 8.159314], faces: 197, source: ATH,
    light: [["#d8d8d2", -0.5, 0.5, -0.4, 0.4, 0, 1.4], ["#d8d8d2", -0.3, 0.3, -0.2, 0.2, 1.4, 2], ["#e2e2dd", -0.1, 0.1, -0.1, 0.1, 2, 4], ["#e2e2dd", -0.5, 0.5, -0.1, 0.1, 3.3, 3.5]],
    notes: "Built in Blender after a photo by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the photo, and so are the back and the exact spot beside the road. The writing on the plinth is only hinted at, because it holds the names of private people.",
  },
  {
    id: "wegekreuz-bergelerweg", name: "Wegekreuz am Bergelerweg", at: [51.826766, 8.187756], faces: 152, source: ATH,
    light: [["#c9c4ba", -0.8, 0.8, -0.6, 0.6, 0, 0.6], ["#cfcac0", -0.5, 0.5, -0.4, 0.4, 0.6, 2.2], ["#d6d2c8", -0.1, 0.1, -0.1, 0.1, 2.2, 4.2], ["#d6d2c8", -0.5, 0.5, -0.1, 0.1, 3.5, 3.8]],
    notes: "Built in Blender after a photo by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the photo, and so are the back and the exact spot beside the road. The names of private people on it are only hinted at.",
  },
  {
    id: "wegekreuz-wiedenbruecker-strasse", name: "Wegekreuz an der Wiedenbrücker Straße", at: [51.835848, 8.200326], faces: 168, source: ATH,
    light: [["#4c4038", -0.1, 0.1, 0, 0.1, 0, 2.2], ["#4c4038", -0.6, 0.6, 0, 0.1, 1.7, 1.8], ["#54504c", -0.9, 0.9, -0.3, 0.3, 1.6, 2.4, 1.7]],
    notes: "Built in Blender after photos by Ath and Creosoph (both CC0) on Wikimedia Commons. All sizes are estimated from the photos.",
  },
  {
    id: "hofkreuz-zum-himmelreich", name: "Hofkreuz Zum Himmelreich", at: [51.861791, 8.148769], faces: 186, source: ATH,
    light: [["#b5ab98", -0.4, 0.4, -0.3, 0.3, 0, 0.9], ["#c2b9a6", -0.1, 0.1, -0.1, 0.1, 0.9, 3], ["#c2b9a6", -0.6, 0.6, -0.1, 0.1, 2.3, 2.5]],
    notes: "Built in Blender after photos by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the photos. The names of private people on it are only hinted at.",
  },
  {
    id: "bildstock-overbergstrasse", name: "Bildstock an der Overbergstraße", at: [51.82345, 8.140549], faces: 170, source: ATH,
    light: [["#b5b1a4", -0.7, 0.7, -0.3, 0.3, 0, 2], ["#4f5456", -0.7, 0.7, -0.4, 0.3, 2, 2.1], ["#c0a982", -0.4, 0.4, -0.4, -0.3, 0.8, 1.9], ["#8f8c7c", -2.6, 2.6, -0.1, 0.1, 0, 0.3], ["#8f8c7c", -2.9, -2.6, -0.1, 0.3, 0, 1.2], ["#8f8c7c", 2.6, 2.9, -0.1, 0.3, 0, 1.2]],
    notes: "Built in Blender after photos by Ath (CC0) and GeorgDerReisende (CC BY-SA 4.0) on Wikimedia Commons, with the low wall and its railing. All sizes are estimated from the photos.",
  },
  {
    id: "bildstock-stromberger-strasse", name: "Bildstock an der Stromberger Straße", at: [51.817935, 8.152825], faces: 220, source: ATH,
    light: [["#b8ab90", -0.6, 0.6, -0.5, 0.5, 0, 0.6], ["#ab9f85", -0.5, 0.5, -0.4, 0.4, 0.6, 1.9], ["#53565a", -0.3, 0.3, -0.5, -0.4, 0.7, 1.6], ["#a59a82", -0.8, 0.8, -0.6, 0.6, 1.8, 2.4, 1.9]],
    notes: "Built in Blender after photos by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the photos, and so are the back and the direction it faces.",
  },
  {
    id: "doppelbildstock-suenninghausen", name: "Doppelbildstock in Sünninghausen", at: [51.769729, 8.147182], faces: 176, source: ATH,
    light: [["#7f8570", -0.4, 0.4, -0.2, 0.2, 0, 0.1], ["#87907a", -0.3, 0.3, -0.1, 0.1, 0.1, 1.3]],
    notes: "Built in Blender after a photo by Ath (CC0) on Wikimedia Commons, which shows one side. All sizes, the other side, the exact spot and the direction it faces are estimated.",
  },
  {
    id: "marienstatue-lette", name: "Marienstatue in Lette", at: [51.88483, 8.15823], faces: 217, source: ATH,
    light: [["#a5a592", -0.3, 0.3, -0.3, 0.3, 0, 0.6], ["#b7ad97", -0.2, 0.2, -0.2, 0.2, 0.6, 1.8], ["#b7ad97", -0.1, 0.1, -0.1, 0.1, 1.8, 2.4]],
    notes: "Built in Blender after a photo by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the photo, and so are the back, the exact spot and the direction it faces.",
  },
  {
    id: "doppelbildstock-ernstingweg", name: "Doppelbildstock am Ernstingweg", at: [51.862511, 8.198618], faces: 10, source: ATH,
    light: [["#7f8069", -0.5, 0.5, -0.3, 0.3, 0, 1.6], ["#8a8b72", -0.6, 0.6, -0.4, 0.4, 1.6, 1.9], ["#7f8069", -0.3, 0.3, -0.1, 0.1, 1.9, 2.4]],
    notes: "Built in Blender after photos by Ath (CC0) on Wikimedia Commons, which show both sides. All sizes are estimated from the photos, and so is which side faces the road.",
  },
  {
    id: "gedaechtniskapelle-lueringsweg", name: "Gedächtniskapelle am Lüringsweg", at: [51.802202, 8.123822], faces: 118, source: ATH,
    light: [["#a09c8c", -0.9, 0.9, -0.6, 0.7, 0, 2.2], ["#a09c8c", -0.7, 0.7, -0.6, 0.7, 2.2, 3, 2.4], ["#5f5c51", -0.6, 0.6, -0.7, -0.6, 0.1, 2.1]],
    notes: "Built in Blender after a photo by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the photo, and so are the back and the direction it faces. The names of private people on it are only hinted at.",
  },
  {
    id: "kriegerehrenmal-oelde", name: "Kriegerehrenmal am Hermann-Johenning-Platz", at: [51.82322, 8.14251], faces: 200, source: ATH,
    light: [["#6a6158", -1.4, 1.4, -1.4, 1.4, 0, 0.2], ["#6a6158", -0.8, 0.8, -0.8, 0.8, 0.2, 1.2], ["#8f7467", -0.6, 0.6, -0.6, 0.6, 1.2, 2.5], ["#6a6158", -0.7, 0.7, -0.7, 0.7, 2.5, 2.8], ["#81705a", -0.4, 0.4, -0.3, 0.3, 2.8, 3.6], ["#81705a", -0.3, 0.1, 0, 0.3, 3.6, 4.5]],
    notes: "Built in Blender after photos by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the photos, and so is the direction it faces. The names of the fallen on its sides are only hinted at.",
  },
  {
    id: "burgbrunnen-stromberg", name: "Burgbrunnen Stromberg", at: [51.800354, 8.203237], faces: 180, source: ATH,
    light: [["#8b8a80", -1.6, 1.6, -0.9, 0.9, 0, 0.9], ["#8b8a80", -0.9, 0.9, -1.6, 1.6, 0, 0.9], ["#8b8a80", -1.3, 1.3, -1.3, 1.3, 0, 0.9]],
    notes: "Built in Blender after a photo by Ath (CC0) on Wikimedia Commons. It is 3.3 m wide on the map. Its height of 0.95 m and the side behind are estimated.",
  },
  {
    id: "hoehenmarke-kreuzkirche", name: "Höhenmarke an der Kreuzkirche", at: [51.7997952, 8.2031441], faces: 4, up: 0.75, source: ATH,
    light: [["#5b4b45", -0.1, 0.1, -0.1, 0, 0.1, 0.3]],
    notes: "Built in Blender after a photo by W.Strickling (CC BY-SA 4.0) on Wikimedia Commons. The list of monuments gives its width of 13 cm. Where it hangs on the north wall, and that it is 0.95 m over the ground, is estimated.",
  },
  {
    id: "wegekapelle-suenninghausen", name: "Wegekapelle in Sünninghausen", at: [51.768454, 8.154673], faces: 115, source: ATH,
    light: chapel(1.2, 3, 4.1, 2.3, "#dcdedd", "#33353a", [0.7, 0.1, 2.1, "#cdb791"]),
    notes: "Built in Blender after photos by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the photos.",
  },
  {
    id: "wegekapelle-zum-maibach", name: "Wegekapelle Zum Maibach", at: [51.866802, 8.174313], faces: 180, source: ATH,
    light: chapel(0.9, 2, 2.9, 1.6, BRICK, "#a69a80", [0.4, 0.2, 2, "#4a5a48"]),
    notes: "Built in Blender after photos by Ath (CC0) on Wikimedia Commons. All sizes are estimated from the photos, and so is the back. The name of a private person on its plaque is only hinted at.",
  },
  station(1, [51.806001, 8.199002], 60, "are the back and the direction it faces", 1.25, 2.7, 4, 2.4, BRICK, SLATE, [0.7, 1, 2.8]),
  station(2, [51.809931, 8.200413], 320, "are the back and which of its ends is the front. The state's aerial photo shows where it stands and how it is turned", 1.1, 1.5, 2.6, 1.7, "#8f4a37", TILE, [0.6, 0.4, 1.7]),
  station(3, [51.81933, 8.21723], 344, "is the back", 1.2, 3, 4.3, 2.6, BRICK, SLATE, [0.8, 1.2, 3.2]),
  station(4, [51.815724, 8.222054], 85, "is the back", 1.25, 2.8, 4.2, 2, BRICK, SLATE, [0.7, 1.3, 3.1]),
  station(5, [51.81034, 8.218115], 160, "is the back", 1.1, 2.6, 3.6, 1.9, BRICK, TILE, [0.7, 1, 2.6]),
  station(6, [51.804648, 8.214868], 95, "is the back", 1.2, 2.9, 4.1, 1.9, BRICK, TILE, [0.7, 1.1, 2.8]),
  station(7, [51.801612, 8.214454], 270, "is the back", 1.2, 3, 4.2, 2.1, BRICK, SLATE, [0.8, 1.1, 2.9]),
  station(8, [51.800408, 8.208848], 48, "is the back", 1.2, 3.6, 4.7, 2.1, "#7d3832", SLATE, [0.7, 1.4, 3.1]),
  station(9, [51.79489, 8.205068], 150, "is the back", 1.3, 2.9, 4, 2.1, BRICK, TILE, [0.8, 0.9, 2.9]),
  station(10, [51.792558, 8.201526], 175, "is the back", 1.3, 3, 5.3, 2.3, BRICK, SLATE, [0.8, 1, 3.2]),
  station(11, [51.796026, 8.200683], 140, "is the back. The state's aerial photo shows where it stands", 1.2, 3, 4.1, 1.9, BRICK, TILE, [0.6, 0.9, 2.4]),
  station(12, [51.797712, 8.201462], 142, "is the back. The state's aerial photo shows where it stands and that it faces the road", 1.4, 3.2, 4.8, 2.2, "#8f4632", TILE, [0.8, 0.7, 3]),
  station(13, [51.800997, 8.201721], 300, "is the back", 1.3, 2.9, 4.1, 2, BRICK, TILE, [0.8, 0.7, 2.8]),
  station(14, [51.803115, 8.202057], 95, "is the back", 1.4, 2.9, 4.3, 2.1, BRICK, TILE, [0.6, 0.9, 2.7]),
];
