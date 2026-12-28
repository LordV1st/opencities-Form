// How long people walk to the nearest supermarket, pharmacy, drugstore and stop. The statistical office of the state works it out for squares of 100 by 100 meters in which somebody lives, and never for a single house.

/** Where people walk to, in the order of gehzeit.json: the word on the button, how a sentence names it, and what else to know about it. */
export const GOALS = [["Supermarkt", "einen Supermarkt"], ["Apotheke", "eine Apotheke"], ["Drogerie", "eine Drogerie"], ["Haltestelle", "eine Haltestelle", "Es zählen nur Haltestellen, an denen jeden Tag etwas fährt. "]].map(([name, one, hint = ""]) => ({ name, one, hint }));
/** How long it takes, the shortest first: what fits on a button, how a card says it, and the color. The colors only get darker, so the order shows without color vision too. */
export const SPANS = [["bis 5", "höchstens 5 Minuten", "#d6f56e"], ["5–10", "5 bis 10 Minuten", "#7fd062"], ["10–15", "10 bis 15 Minuten", "#2fa184"], ["15–20", "15 bis 20 Minuten", "#266a94"], ["über 20", "über 20 Minuten", "#2c2f6b"]].map(([label, name, color]) => ({ label, name, color }));
/** A walk that people still count as near takes one of the first two spans. */
const NEAR = 2;

/** How many of 100 people in the city are near one of the GOALS. `people` counts them for each of the SPANS. */
export const nearOf = (people) => { const sum = (list) => list.reduce((a, b) => a + b, 0); return Math.round((sum(people.slice(0, NEAR)) / sum(people)) * 100); };
export const sentenceOf = ({ one }, people) => `Etwa ${nearOf(people)} von 100 Menschen erreichen ${one} in 10 Minuten zu Fuß.`;
