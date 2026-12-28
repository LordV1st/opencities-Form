// What the TV mode shows, one stop after the other. Works without the page, so it can be tested.
//
// A stop is a sight of ziele.js, by its `sight`, or has a `name` and a `line` of its own. `view` is latitude, longitude,
// compass direction, meters away, how far it looks down, and how many meters above the ground around it, and `tall` is
// another one for a screen higher than wide. While the map stays there, the view turns by `sweep` degrees and comes `closer`, as
// a share of its distance. `long` is how many seconds it stays. `theme` lies on the map meanwhile, and `pull` names the steps
// of its slider that follow each other. `ride` gets into the next "train", "bus" or "car" instead, and after the share `front` of
// the time people look out of its front. `turn` moves the view behind it to its other side, in degrees. Then `view` only shows if none is there. `clock` is the time of the light, or two
// that it runs between. All other stops share the day out between them.
import { poseOf } from "./blick.js";
import { STEP } from "./licht.js";
import { SIGHTS } from "./ziele.js";

/** The light is that of a long summer day, whenever people watch: from the morning at the first stop to the evening at the last. */
export const DAY = { month: 5, day: 21, from: 9.5, to: 19 };
/** How long a stop lasts if it doesn't say so, in seconds. Long enough to read its words twice. */
const LONG = 13;

const STOPS = [
  { name: "Oelde", line: "Mit Stromberg, Lette und Sünninghausen rund 103 Quadratkilometer groß", theme: "grenze", view: [51.803, 8.115, 6, 26_000, 1.05, 5], tall: [51.827, 8.169, 10, 29_000, 1.2, 5], sweep: -16, closer: 0.8 },
  { sight: "innenstadt", view: [51.8256, 8.1435, 122, 95, 0.3, 16], sweep: 40 },
  { theme: "zeit", name: "Zeitreise", view: [51.8262, 8.1437, 0, 1900, 1.05, 5], sweep: 0, closer: 0.85, long: 32, pull: ["1840", "1900", "1962", "1980", "2000", "2024", null] },
  { sight: "stadtkirche", view: [51.82468, 8.1443, 46, 62, 0.42, 12] },
  { name: "Rathaus", line: "Neubau und Altbau", view: [51.8274, 8.14256, 200, 110, 0.45, 8] },
  { sight: "alte-post", view: [51.82806, 8.14269, 215, 62, 0.4, 8] },
  { theme: "mit", ride: "train", front: 0.45, turn: 48, name: "Bahnhof", line: "Züge nach Hamm, Bielefeld, Minden und Köln", view: [51.8291, 8.1423, 20, 260, 0.4, 5], long: 45 },
  { sight: "axtbach-arena", view: [51.8277, 8.1562, 20, 95, 0.35, 6] },
  { theme: "tours", name: "Rad und Wandern", line: "Radrouten und die Knotenpunkte des Radnetzes", view: [51.826, 8.15, 0, 3600, 1, 5], sweep: 18 },
  { sight: "klipp-klapp", view: [51.81846, 8.143326, 62, 75, 0.6, 2], sweep: 28 },
  { theme: "einwohner", name: "Wo Oelde wohnt", line: "Je höher die Säule, desto mehr Menschen wohnen in diesem Feld von 100 mal 100 Metern", view: [51.8242, 8.139, 30, 4300, 0.62, 5], tall: [51.824, 8.145, 30, 5200, 0.7, 5], sweep: 24, long: 16 },
  { sight: "potts-brauerei", view: [51.8112, 8.1329, 308, 150, 0.36, 8] },
  { theme: "mit", ride: "car", front: 0.5, name: "Autobahn A2", line: "Zwischen Dortmund und Hannover", view: [51.8045, 8.135, 60, 420, 0.4, 5], long: 32 },
  { theme: "natur", name: "Naturkalender", line: "So blühten, grünten und reiften Bäume und Felder rund um Oelde", view: [51.812, 8.17, 60, 1500, 0.42, 10], sweep: 30, long: 24, pull: { from: 95, to: 320, by: 5 } },
  { sight: "burg-stromberg", view: [51.80083, 8.2034, 110, 130, 0.36, 14] },
  { sight: "kreuzkirche", view: [51.79975, 8.20313, 18, 100, 0.4, 14], sweep: 28 },
  { sight: "haus-nottbeck", view: [51.820543, 8.229135, 20, 140, 0.42, 8] },
  { theme: "wind", name: "Windräder", view: [51.791, 8.1735, 60, 420, 0.14, 55] },
  { sight: "suenninghausen", view: [51.7679, 8.149, 330, 170, 0.4, 8] },
  { sight: "haus-vornholz", view: [51.86853, 8.08543, 262, 120, 0.42, 6] },
  { sight: "lette", view: [51.88485, 8.1586, 20, 150, 0.38, 6] },
  { theme: "age", name: "Alter der Häuser", line: "Aus welcher Zeit die meisten Häuser sind, je Feld von 100 mal 100 Metern", view: [51.826, 8.144, 10, 3000, 0.85, 5], sweep: 24, long: 16 },
  { theme: "klima", name: "Klima seit 1881", line: "Eine Stele für jedes Jahr, blau war kühl und rot warm", view: [51.82555, 8.14324, 335, 64, 0.8, 2], tall: [51.82558, 8.14336, 335, 78, 0.85, 2], sweep: 30, long: 26, pull: { from: 0, to: 144, by: 4 } },
  { name: "Ein Abend am Marktplatz", line: "St. Johannes und die Häuser der Innenstadt", view: [51.8256, 8.1435, 150, 90, 0.26, 16], sweep: -50, long: 18, clock: [20, 22.75] },
];

/** All stops with their words, views and times. */
export const PROGRAM = STOPS.map(({ sight, ...stop }, i) => {
  const { name, line } = SIGHTS.find((s) => s.slug === sight) ?? {};
  return { name, line, tall: stop.view, long: LONG, sweep: 34, closer: 0.88, clock: DAY.from + ((DAY.to - DAY.from) * i) / (STOPS.length - 1), ...stop };
});

/** Where the view of a stop begins, and where it ends. `upright` is for a screen higher than wide. */
export const viewsOf = ({ view, tall, sweep, closer }, upright) => {
  const pose = poseOf(upright ? tall : view);
  return [{ ...pose, facing: pose.facing - sweep / 2 }, { ...pose, facing: pose.facing + sweep / 2, distance: pose.distance * closer }];
};
/** The places of the slider's steps that follow each other: some that `pull` names, or one after so many others. */
export const pullsOf = (pull, steps) => (Array.isArray(pull) ? pull.map((id) => steps.findIndex((s) => s.id === id)).filter((i) => i >= 0) : Array.from({ length: Math.floor((pull.to - pull.from) / pull.by) + 1 }, (_, i) => pull.from + i * pull.by));
/** How long the way to the next stop takes, in milliseconds. */
export const flightOf = (far) => Math.min(9000, 3400 + far * 1.1);
/** The time of the light at a stop, in minutes since midnight, after a share of the time that the view stays there. */
export const lightOf = ({ clock }, share) => { const [from, to] = [clock].flat(), now = from + ((to ?? from) - from) * share; return Math.round((now * 60) / STEP) * STEP; };
