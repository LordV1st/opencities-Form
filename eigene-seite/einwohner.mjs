// Reads how many people live in each square of 100 by 100 meters around Oelde, from the census of 2022, and writes einwohner.json.
//   node eigene-seite/einwohner.mjs <folder with Zensus2022_Bevoelkerungszahl_100m-Gitter.csv>
// The folder comes from Zensus2022_Bevoelkerungszahl.zip at https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Zensus2022/_inhalt.html
import { census, cityArea, save } from "./gitter.mjs";
import { FEW } from "./seite/einwohner.js";

const folder = process.argv[2];
if (!folder) { console.error("Name the folder that holds Zensus2022_Bevoelkerungszahl_100m-Gitter.csv."); process.exit(1); }
const squares = (await census(folder, "Zensus2022_Bevoelkerungszahl_100m-Gitter.csv", ["Einwohner"])).map(({ counts: [people], ...s }) => ({ ...s, people }));

// The fullest squares of the city that hold half of its people, as a share of its land.
const full = squares.filter((s) => s.inCity).map((s) => s.people).sort((a, b) => b - a), all = full.reduce((a, b) => a + b, 0);
let many = 0;
for (let sum = 0; sum * 2 < all; many++) sum += full[many];
const half = Number((many / cityArea * 100).toFixed(1));

// In a square with few people there may be a single house, so its number never leaves this command.
const worst = save("einwohner.json", { source: "Statistische Ämter des Bundes und der Länder, Zensus 2022, Bevölkerungszahlen in Gitterzellen", license: "dl-de/by-2-0", counted: "2022-05-15", few: FEW, half }, squares.map(({ i, j, people }) => [i, j, people > FEW ? people : 0]));
console.log(`${squares.length} squares, at most ${worst.toFixed(2)} m off. In the city ${all} people live in ${full.length} squares, half of them in ${many}, which is ${half} % of its ${(cityArea / 100).toFixed(1)} km².`);
