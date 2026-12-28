// What the lift into the ground tells about the rock that it passes. The page loads this file with the theme.
//
// Each part begins at a depth in meters and lasts until the next one. `stop` is where the lift waits. A new stop only needs a line here, and a
// find on the wall needs one in `site/scripts/art/oelde-bore.mjs`.

/** What is written in quotes is what the record of the borehole says. How old the rock is follows from the names of its layers and the international chart of ages. */
export const PARTS = [
  { from: 0, name: "Mutterboden", age: "heute", text: "Oben liegen anderthalb Meter Sand und Humus, in denen Bäume wurzeln. Der Fahrstuhl ist erfunden, die Schichten darunter sind echt." },
  { from: 1.5, stop: 2.5, name: "Eiszeit", age: "vor über 100.000 Jahren", text: "Sand mit Steinen aus dem Norden. Ein Gletscher aus Skandinavien hat sie hier liegen lassen." },
  { from: 3.5, stop: 110, name: "Kreidemeer", age: "vor rund 85 Mio. Jahren", text: "Grauer Mergelstein, einst Schlamm am Grund eines Meeres. Er reicht hier fast 800 Meter tief." },
  { from: 400, stop: 600, name: "Meeresschlamm", age: "vor rund 85 Mio. Jahren", text: "Noch immer derselbe Meeresboden. Bis hierher passen fast 14 Kirchtürme von St. Johannes übereinander." },
  { from: 792.9, stop: 905, name: "Muscheln", age: "vor rund 90 Mio. Jahren", text: "Hier steckten Inoceramen im Bohrkern, Muscheln mit dicken runden Falten. Sie lebten am Meeresgrund und sind gegen Ende der Kreidezeit ausgestorben." },
  { from: 1022, stop: 1158, name: "Grünsand", age: "vor rund 100 Mio. Jahren", text: "Sandstein mit dem grünen Mineral Glaukonit, das im Meer entsteht. Damals überflutete das Meer hier das Land." },
  { from: 1160.1, stop: 1161.7, name: "Die große Lücke", age: "200 Mio. Jahre fehlen", text: "An der dunklen Kante fehlen mehr als 200 Millionen Jahre. Die älteren Schichten wurden schräg gestellt und abgetragen, bevor das Meer kam." },
  { from: 1180.3, stop: 1240, name: "Pflanzen", age: "vor rund 320 Mio. Jahren", text: "Im Schiefer liegen Reste von Pflanzen aus der Karbonzeit. Sie wuchsen lange vor den ersten Dinosauriern." },
  { from: 1436.2, stop: 1470, name: "Katzengold", age: "vor rund 325 Mio. Jahren", text: "Im harten Sandstein, der Grauwacke, steckt Pyrit. Er glänzt wie Gold, besteht aber aus Eisen und Schwefel." },
  { from: 1518, stop: 1532, name: "Kohle", age: "vor rund 325 Mio. Jahren", text: "„Teilweise Kohle“ steht im Bohrbericht, und zwar nur an dieser Stelle, zwischen 1.518 und 1.547 Metern." },
  { from: 1577.6, stop: 1585, name: "Zinkblende", age: "vor rund 330 Mio. Jahren", text: "Zinkblende ist ein Erz, aus dem Zink gewonnen wird. Hier fand die Bohrung ein wenig davon, zusammen mit Kalkspat." },
  { from: 1593, stop: 1605, name: "Tiefes Meer", age: "vor rund 335 Mio. Jahren", text: "Schwarzer Schiefer vom Grund eines tiefen Meeres. Darin liegen Goniatiten, Tintenfische mit Gehäuse und Verwandte der Ammoniten." },
  { from: 1638.45, stop: 1644, name: "Viele Fossilien", age: "vor rund 340 Mio. Jahren", text: "Der Posidonienschiefer heißt nach einer flachen Muschel, die in ihm häufig ist. Im Bohrbericht steht „viel Fossilien“, ohne Namen." },
  { from: 1691, stop: 1706, name: "Devonzeit", age: "vor rund 360 Mio. Jahren", text: "Dunkler Schiefer mit feinen Bändern. Als er entstand, gab es an Land noch nicht lange Wälder." },
  { from: 1720, stop: 1734.6, name: "Ganz unten", age: "vor rund 370 Mio. Jahren", text: "Hier endete die Bohrung von 1938, in hellem Quarzit. Nach oben sind es fast 40 Kirchtürme von St. Johannes." },
];
export const STOPS = PARTS.flatMap((p) => p.stop ?? []);
/** The part that a depth belongs to. */
export const partAt = (depth) => PARTS.findLast((p) => p.from <= depth) ?? PARTS[0];
/** What a list of [depth, value] says at a depth, with a straight line between its entries. */
export const between = (list, depth) => { const i = Math.max(1, list.findIndex(([d]) => d >= depth)), [[a, x], [b, y]] = [list[i - 1], list[i]]; return x + ((y - x) * (depth - a)) / (b - a); };
