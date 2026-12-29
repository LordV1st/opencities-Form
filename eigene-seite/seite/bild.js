// What a photo of the map is made of, besides the map: its shape, and the words at its foot. The frame on the screen and the
// finished picture both use this, so people get what they saw.

/** The shapes to choose from, as width over height. Without a number it is all that the map shows. */
export const SHAPES = [{ name: "Voll" }, { name: "Quer", ratio: 16 / 9 }, { name: "Quadrat", ratio: 1 }, { name: "Hoch", ratio: 9 / 16 }];
/** The largest frame of a shape in the middle of the map, in whole pixels. */
export const frameOf = ({ ratio = 0 }, width, height) => {
  const w = Math.round(ratio ? Math.min(width, height * ratio) : width), h = Math.round(ratio ? Math.min(height, width / ratio) : height);
  return { x: (width - w) >> 1, y: (height - h) >> 1, width: w, height: h };
};
/** The part of the map around the spot that it aims at, which stands at 60 % of its height. No wider than four to three, so that nobody has to look for the middle of a wide picture. */
export const cutOf = (width, height) => { const high = Math.floor(height * 0.8), wide = Math.min(width, Math.round((high * 4) / 3)); return { x: (width - wide) >> 1, y: height - high, width: wide, height: high }; };

/** The title and the credit. Whoever passes the picture on needs both, because the data of the map may only be shown with its credit, see ATTRIBUTION.md. `host` is where this page is, `theme` what lies on the map, and `credit` what only that needs. */
export const wordsOf = ({ host, theme = "", credit = "" }) => ({
  title: ["Oelde erkunden", theme].filter(Boolean).join(" · "),
  credits: ["Karte: OpenCities, © OpenStreetMap-Mitwirkende (ODbL)", "Geobasis\u00a0NRW\u00a0u.\u00a0a.", credit, `Alle\u00a0Quellen: ${host}/quellen`].filter(Boolean),
});
/** The same for what lies on the map right now. Without a theme, or with a list of places, it is only the map. */
export const wordsFor = (theme, host) => wordsOf({ host, ...(theme && !theme.list ? theme.onPhoto?.() ?? { theme: theme.now?.() ?? theme.name } : {}) });
/** Takes a picture of a part of the map and makes a file of it, always with its words. `mark` can draw something on it, and is called while the map still stands as on the picture. */
export const printOf = async (city, part, theme, { pixels, quality, mark }) => {
  const print = await city.photo(part, pixels), g = print.getContext("2d");
  sign(g, print.width, print.height, wordsFor(theme, location.host));
  mark?.(g, print.width, print.height);
  return fileIn(print, quality);
};
/** Lays words out in lines that are no wider than this. A dot between two parts stays at the end of its line. */
const linesOf = (parts, wide, long) => {
  const lines = [];
  for (const word of parts.join("\u00a0· ").split(" ")) { const both = lines.length ? `${lines.at(-1)} ${word}` : word; if (lines.length && long(both) > wide) lines.push(word); else lines.splice(-1, 1, both); }
  return lines;
};
const FONT = "\"Avenir Next\",Avenir,\"Segoe UI\",system-ui,sans-serif";
/** Writes the words at the foot of a picture. They grow with it, so that they can be read on a phone as well as in print. */
export const sign = (g, width, height, { title, credits }) => {
  const size = Math.sqrt(width * height) * 0.019, edge = size * 1.3, small = `500 ${size}px ${FONT}`;
  g.font = small;
  const lines = linesOf(credits, width - edge * 2, (text) => g.measureText(text).width), step = size * 1.35, high = lines.length * step + size * 2.1 + edge;
  const dark = g.createLinearGradient(0, height - high * 1.5, 0, height);
  for (const [at, see] of [[0, 0], [0.45, 0.42], [1, 0.74]]) dark.addColorStop(at, `rgba(28,12,9,${see})`);
  g.fillStyle = dark;
  g.fillRect(0, height - high * 1.5, width, high * 1.5);
  g.fillStyle = "#fff"; g.textBaseline = "alphabetic";
  lines.forEach((line, i) => g.fillText(line, edge, height - edge - (lines.length - 1 - i) * step));
  // The title has one line, so a long one gets smaller letters on a tall picture.
  const bold = (tall) => { g.font = `700 ${tall}px ${FONT}`; return g.measureText(title).width; }, long = bold(size * 1.45);
  if (long > width - edge * 2) bold((size * 1.45 * (width - edge * 2)) / long);
  g.fillText(title, edge, height - edge - lines.length * step - size * 0.35);
};
/** What the file is called: the time in Oelde, so that two never have the same name. */
export const fileOf = (time) => `oelde-${new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", dateStyle: "short", timeStyle: "medium" }).format(time).replace(/\D+/g, "-")}.jpg`;
/** Makes a file out of a canvas and gives its room back, because a phone keeps that until the canvas is empty. */
export const fileIn = async (canvas, quality) => {
  const file = await new Promise((done) => canvas.toBlob(done, "image/jpeg", quality));
  canvas.width = canvas.height = 0;
  if (!file) throw new Error("The browser made no file of the picture.");
  return file;
};
