// What the page says about rebuilt houses. The card on the map only says that a house was rebuilt. Who took the open photos that people looked at for it stands once, on the page of sources.

export const REBUILT = "nachgebaut";
/** The words for one entry of `buildings` in edits.json, or null when nobody drew its shape. */
export const madeFrom = ({ sections }) => (sections?.length ? REBUILT : null);

/** Everyone whose photos at Wikimedia Commons are in `shapeSources`, with the license and the titles of their photos. */
const PHOTOGRAPHERS = [
  ["GeorgDerReisende", "CC-BY-SA-4.0", /, \d, .*Landkreis Warendorf$/],
  ["Stefan Flöper", "CC-BY-SA-4.0", /^Bahnhof Oelde$/],
  ["W.Strickling", "CC-BY-SA-4.0", /^Oelde-Stromberg Monument \d+ /],
  ["Andreas Vogel", "CC-BY-SA-3.0", /^(Poststraße-)?Bahnhofstraße, Oelde$/],
  ["Begede", "CC-BY-SA-3.0", /^Haus Vornholz (Portal|vom Innenhof)$/],
  ["Kanada2000", "CC-BY-SA-3.0", /^St\. Johannes der Täufer \(Kirche in Oelde\)$/],
  ["qwesy qwesy", "CC-BY-3.0", /^(Lange Straße in Oelde|Schloss Vornholz) - panoramio$/],
  ["smial", "LAL-1.3", /^Stromberg Speicher Daudenstraße IMGP\d+ smial wp$/],
  ["Ath", "CC0-1.0", /^(Oelde|Ostenfelde|Stromberg) - /],
];
/** Who took the photos that people looked at for the monuments of rundum.json and for the churches, the chapel, the windmill, the castle wall and Haus Geist, by license. `notes` of each model in places/de/oelde/models says who took which. */
export const MONUMENT_PHOTOGRAPHERS = {
  "CC0-1.0": ["Ath", "Creosoph"], "CC-BY-SA-4.0": ["GeorgDerReisende", "Michael Schmalenstroer", "W.Strickling", "Wik FGK"], "CC-BY-SA-3.0": ["Andreas Vogel", "Kateer"], "LAL-1.3": ["smial"], "Public domain": ["Chris06"],
};
/** Who took the photos among these addresses, together with those `known` already, by license, and the titles that PHOTOGRAPHERS doesn't know yet. */
export const photographersOf = (urls, known = {}) => {
  const credits = Object.fromEntries(Object.entries(known).map(([license, people]) => [license, new Set(people)])), unknown = [];
  for (const { hostname, pathname } of urls.map((u) => new URL(u))) {
    if (!hostname.endsWith("wikimedia.org")) continue;
    const title = decodeURIComponent(pathname).replace(/^\/wiki\/File:|\.\w+$/g, "").replaceAll("_", " ");
    const [name, license] = PHOTOGRAPHERS.find(([, , photos]) => photos.test(title)) ?? [];
    if (name) (credits[license] ??= new Set()).add(name); else unknown.push(title);
  }
  return { credits, unknown };
};

/** Gives the models of new houses an id in a file of the map, so that a tap opens their card. The map itself doesn't have these houses yet, so they have none. */
export const tappable = (text, added) => added.reduce((t, { model }) => t.replaceAll(`{"name":"${model}",`, `{"name":"${model}","id":"${model}",`), text);
