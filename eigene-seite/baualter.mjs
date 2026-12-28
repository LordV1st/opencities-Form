// Reads how old the homes around Oelde are, from the census of 2022, and writes baualter.json. The statistical offices publish it for squares of 100 by 100 meters.
//   node eigene-seite/baualter.mjs <folder with Zensus2022_Baujahr_JZ_100m-Gitter.csv>
// The folder comes from Gebaeude_nach_Baujahr_Jahrzehnte.zip at https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Zensus2022/_inhalt.html
import { census, save } from "./gitter.mjs";

const folder = process.argv[2];
if (!folder) { console.error("Name the folder that holds Zensus2022_Baujahr_JZ_100m-Gitter.csv."); process.exit(1); }
const squares = await census(folder, "Zensus2022_Baujahr_JZ_100m-Gitter.csv", ["Insgesamt_Gebaeude", "Vor1919", "a1919bis1949", "a1950bis1959", "a1960bis1969", "a1970bis1979", "a1980bis1989", "a1990bis1999", "a2000bis2009", "a2010bis2015", "a2016undspaeter"]);
const worst = save("baualter.json", { source: "Statistische Ämter des Bundes und der Länder, Zensus 2022, Gebäude nach Baujahr (Jahrzehnte) in Gitterzellen", license: "dl-de/by-2-0", counted: "2022-05-15" }, squares.map(({ i, j, counts }) => [i, j, ...counts]));
console.log(`${squares.length} squares with ${squares.reduce((sum, s) => sum + s.counts[0], 0)} buildings, at most ${worst.toFixed(2)} m off.`);
