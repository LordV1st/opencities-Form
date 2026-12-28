// The shapes of trees the map can draw, and how trees.bin keeps them.
// Each tree there is three numbers: east and north in half meters, and its height in tenths of a meter plus 1000 for each step down this list.
// So a file without shapes, as every place had at first, holds only the first one, and takes the same room. Three zeros are a gap where no tree stands.

import { treeVariation } from "./scenery-format.mjs";

/** Most of what tells two trees apart comes from their number in the list, and it starts over after so many: 0.137 for each of the three numbers of 1000 trees is a whole number. */
export const LOOKS = 1000;
/** How much wider or slimmer than others of its kind the tree at `i` in a list is drawn. Streamed trees go by where they stand, and the numbers are those of `sizeOf` in `tree-shaders.ts`. */
export const girthOf = (list, i, streamed = false) => 0.85 + 0.4 * ((streamed ? Math.fround(treeVariation(list[i], list[i + 1]) * Math.fround(17.3)) : ((i * 0.137) % 1) * 17.3) % 1);

/** `usual` is what the place's style says: round crowns, or `conifers`. Never move one, because the files count on the order. */
export const SHAPES = ["usual", "round", "cone", "palm", "column", "slender", "spreading", "oval", "layered", "open", "red", "oak", "beech", "hardwood", "softwood", "poplar", "pine", "larch", "spruce"];
const STEP = 1000;
export const USUAL = 0, ROUND = 1, CONE = 2, PALM = 3, COLUMN = 4, SLENDER = 5, SPREADING = 6, OVAL = 7, LAYERED = 8, OPEN = 9, RED = 10;
/** The kinds of trees in a wood, where a map of the state's woods knows them (see `builder/woods.mjs`). They come as pictures, and `plain` says what stands in for each without those. Hardwood is ash, maple, hornbeam and lime, and softwood is birch, alder and willow. */
export const OAK = 11, BEECH = 12, HARDWOOD = 13, SOFTWOOD = 14, POPLAR = 15, PINE = 16, LARCH = 17, SPRUCE = 18;
const PLAIN = { [OAK]: ROUND, [BEECH]: OVAL, [HARDWOOD]: ROUND, [SOFTWOOD]: ROUND, [POPLAR]: OVAL, [PINE]: ROUND, [LARCH]: CONE, [SPRUCE]: CONE };
/** The drawn shape that is closest to a shape. */
export const plain = (shape) => PLAIN[shape] ?? shape;

/** A tree's third number, from its height in tenths of a meter. */
export const withShape = (tall, shape = USUAL) => Math.min(STEP - 1, tall) + STEP * shape;
/** A tree's height in tenths of a meter, from its third number. */
export const tallOf = (n) => n % STEP;
export const shapeIn = (n) => Math.floor(n / STEP);

const CONIFERS = /^(abies|agathis|araucaria|calocedrus|callitris|cedrus|chamaecyparis|cryptomeria|cunninghamia|cupress\w*|hesperotropsis|juniperus|larix|metasequoia|picea|pinus|podocarpus|pseudolarix|pseudotsuga|sciadopitys|sequoia|sequoiadendron|taxodium|thuja|thujopsis|tsuga|xanthocyparis)$/;
const PALMS = /^(adonidia|archontophoenix|areca|arecaceae|arenga|bismarckia|borassus|brahea|butia|carpentaria|caryota|chamaerops|coccothrinax|cocos|copernicia|corypha|dypsis|elaeis|howea|hyophorbe|jubaea|latania|licuala|livistona|palm|phoenix|pritchardia|ptychosperma|rhapis|roystonea|sabal|syagrus|thrinax|trachycarpus|veitchia|washingtonia|wodyetia)$/;

/** Limes, hornbeams, horse chestnuts, pears and others whose dense crown is taller than wide and starts low. */
const OVALS = /^(aesculus|carpinus|corylus|fagus|ginkgo|liquidambar|liriodendron|ostrya|pyrus|tilia)$/;
/** Honey locusts, pagoda trees, jacarandas and others with small leaves in thin, spreading layers. */
const AIRIES = /^(ailanthus|albizia|delonix|gleditsia|gymnocladus|jacaranda|robinia|samanea|sophora|styphnolobium|tipuana)$/;
const GUMS = /^(angophora|corymbia|eucalyptus|melaleuca)$/;
/** Garden forms whose leaves are dark red all summer. The cherry plums planted in streets nearly always are. */
const RED_LEAVES = /atropurpurea|atropunicea|cerasifera|crimson king|forest pansy|pissardii|purpurea|royal red/;

/** The shape for a botanical name, such as "Platanus x acerifolia" or "Populus nigra 'Italica'". A name with no shape of its own is a round tree, and no name at all is the usual one. */
export function shapeOf(name) {
  const all = (name ?? "").toLowerCase().replace(/×/g, " x ").replace(/\s+/g, " ").trim().replace(/^x /, ""), genus = all.match(/^[a-z]+/)?.[0];
  if (!genus || /^(unknown|other|non|not|vacant|tree|n)$/.test(genus)) return USUAL;
  if (PALMS.test(genus)) return PALM;
  if ((genus === "cupressus" && /sempervirens/.test(all)) || (genus === "populus" && /italica|pyramidalis/.test(all)) || (genus === "quercus" && /fastigiat/.test(all))) return COLUMN;
  // Stone pines spread like an umbrella.
  if (genus === "pinus" && /pinea/.test(all)) return ROUND;
  if (CONIFERS.test(genus)) return CONE;
  // The river birch has brown bark.
  if (genus === "betula") return /nigra/.test(all) ? ROUND : SLENDER;
  if (/^(acer|cercis|fagus|prunus)$/.test(genus) && RED_LEAVES.test(all)) return RED;
  if (OVALS.test(genus)) return OVAL;
  if (AIRIES.test(genus)) return LAYERED;
  if (GUMS.test(genus)) return OPEN;
  return genus === "platanus" ? SPREADING : ROUND;
}

const LEAVES = { needleleaved: CONE, broadleaved: ROUND, palm: PALM, palms: PALM };
/** The shape of a tree on OpenStreetMap, from its species, or else from its leaves. */
export const shapeFrom = (tags) => shapeOf([tags.species ?? tags.taxon ?? tags.genus, tags["taxon:cultivar"] ?? tags.cultivar].filter(Boolean).join(" ")) || (LEAVES[tags.leaf_type] ?? USUAL);
