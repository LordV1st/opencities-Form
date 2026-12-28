// How long people in Oelde take to what they need every day, on foot, by bike, by bus and by car. The statistical office of the state works it out for squares of 100 by 100 meters in which somebody lives, and never for a single house.

/** Where people go: the word to choose, how a sentence names it, what else to know about it, and how many of the WAYS the state counts there. */
export const GOALS = [
  ["Supermarkt", "einen Supermarkt"], ["Apotheke", "eine Apotheke"], ["Drogerie", "eine Drogerie"],
  ["Hausarzt", "eine Hausarztpraxis", "Ob eine Praxis neue Patienten aufnimmt, sagt die Karte nicht. "],
  ["Haltestelle", "eine Haltestelle", "Es zählen nur Haltestellen, an denen jeden Tag etwas fährt. Berechnet ist der Weg dorthin nur zu Fuß und mit dem Rad. ", 2],
].map(([name, one, hint = "", ways = 4]) => ({ name, one, hint, ways }));
/** How they get there: the word on the button, how a sentence says it, the icon, and what else to know about it. */
export const WAYS = [
  ["Fuß", "zu Fuß", "i-walk"], ["Rad", "mit dem Rad", "i-bike"],
  ["Bus", "mit Bus oder Bahn", "i-bus", "Der Weg zur Haltestelle gehört dazu. Wo es ganz zu Fuß schneller geht, zählt der Fußweg. "],
  ["Auto", "mit dem Auto", "i-car", "Es zählt nur die Fahrt, nicht die Suche nach einem Parkplatz. "],
].map(([name, by, icon, hint = ""]) => ({ name, by, icon, hint }));
/** The place of a goal and a way in the lists of wege.json. The goal with fewer ways stands last, so the lists have no gap and end before the ways that nobody counts. */
export const placeOf = (goal, way) => goal * WAYS.length + way;
/** How long it takes, the shortest first: what fits on a button, how a sentence says it, and the color. The colors only get darker, so the order shows without color vision too. */
export const SPANS = [["bis 3", "höchstens 3 Minuten", "#f1f48c"], ["3–5", "3 bis 5 Minuten", "#bde35c"], ["5–10", "5 bis 10 Minuten", "#69c264"], ["10–15", "10 bis 15 Minuten", "#2a9784"], ["15–20", "15 bis 20 Minuten", "#266a94"], ["über 20", "über 20 Minuten", "#2c2f6b"]].map(([label, name, color]) => ({ label, name, color }));
/** Ten minutes at most are the first three spans. */
const NEAR = 3;

/** How many of 100 people in the city take ten minutes or less. `people` counts them for each of the SPANS. */
export const nearOf = (people) => { const sum = (list) => list.reduce((a, b) => a + b, 0); return (sum(people.slice(0, NEAR)) / sum(people)) * 100; };
export const sentenceOf = ({ one }, { by }, people) => {
  const near = nearOf(people), who = near === 100 ? "Alle" : near >= 99.5 ? "Fast alle" : `Etwa ${Math.round(near)} von 100 Menschen`;
  return `${who} erreichen ${one} in 10 Minuten ${by}.`;
};
