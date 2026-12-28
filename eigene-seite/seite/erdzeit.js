// What the globe says about a time, in words. It draws nothing, so the tests can read it.

export const agoOf = (ago) => (ago ? `vor ${ago} Mio. Jahren` : "heute");
/** When each age of the earth began, in millions of years ago, after the International Chronostratigraphic Chart of the International Commission on Stratigraphy, rounded. */
const ERAS = [[2.6, "Eiszeitalter und Gegenwart"], [23, "Neogen"], [66, "Paläogen"], [145, "Kreidezeit"], [201, "Jurazeit"], [252, "Triaszeit"], [299, "Permzeit"], [359, "Karbonzeit"], [419, "Devonzeit"]];
export const eraAt = (ago) => ERAS.find(([from]) => ago < from)[1];

/** Cities on many latitudes, for a comparison that people know. */
const TOWNS = [[-17.8, "Harare in Simbabwe"], [-15.4, "Lusaka in Sambia"], [-12.0, "Lima in Peru"], [-8.8, "Luanda in Angola"], [-6.2, "Jakarta in Indonesien"], [-4.3, "Kinshasa im Kongo"], [-1.3, "Nairobi in Kenia"], [0.3, "Kampala in Uganda"], [4.1, "Duala in Kamerun"], [6.5, "Lagos in Nigeria"], [9.0, "Addis Abeba in Äthiopien"], [12.1, "N’Djamena im Tschad"], [14.7, "Dakar im Senegal"], [16.8, "Timbuktu in Mali"], [19.4, "Mexiko-Stadt"], [21.4, "Mekka"], [24.1, "Assuan in Ägypten"], [27.7, "Kathmandu in Nepal"], [30.0, "Kairo"], [33.6, "Casablanca in Marokko"], [36.8, "Tunis"], [38.0, "Athen"], [40.4, "Madrid"], [41.9, "Rom"], [43.7, "Nizza"], [45.5, "Mailand"], [47.4, "Zürich"], [48.1, "München"], [50.1, "Frankfurt am Main"]];
/** Where a latitude is, beside a city of today. Oelde itself is north of 51 degrees. */
export function placeAt(lat) {
  if (lat > 51 && lat < 53) return "etwa da, wo es heute liegt";
  const degrees = Math.round(Math.abs(lat)), town = TOWNS.reduce((a, b) => (Math.abs(b[0] - lat) < Math.abs(a[0] - lat) ? b : a))[1];
  return `${degrees ? `${degrees} Grad ${lat < 0 ? "südlich" : "nördlich"} des Äquators` : "am Äquator"}, so wie heute ${town}`;
}

/** From which times the borehole has rock, from the oldest to today, in millions of years ago. The rest was never laid down here, or worn away again. */
export const SPANS = [
  { from: 360, to: 320, color: "#3f4045", rock: "Gestein aus dieser Zeit, ab 1.160 Metern Tiefe" }, { from: 319.9, to: 100.1, color: "#ecdcc0" },
  { from: 100, to: 80, color: "#8f8d82", rock: "Gestein aus dieser Zeit, bis 1.160 Meter Tiefe" }, { from: 79.9, to: 0.1, color: "#ecdcc0" }, { from: 0, to: 0, color: "#8d7450", rock: "Sand und Steine aus der Eiszeit" },
];
export const rockAt = (ago) => SPANS.find(({ from, to }) => ago <= from && ago >= to)?.rock ?? "kein Gestein aus dieser Zeit";
