// What the page says about how a house was rebuilt. It goes by the sources in its file, so the card on the map and the page of sources always agree.

/** Where the map and the state's data come from. They show a house from above and as a survey, and never in a photo from the street. */
const DATA = /^(www\.)?(openstreetmap\.org|(opengeodata|wms|wcs|gis|bezreg-koeln)\.nrw\.de)$/;
export const PHOTOS = "nach Fotos nachgebaut", STATE = "nach amtlichen Daten und Luftbildern nachgebaut";
/** The words for one entry of `buildings` in edits.json, or null when nobody drew its shape. */
export const madeFrom = ({ sections, shapeSources = [] }) => !sections?.length ? null : shapeSources.every((u) => DATA.test(new URL(u).hostname)) ? STATE : PHOTOS;

/** Gives the models of new houses an id in a file of the map, so that a tap opens their card. The map itself doesn't have these houses yet, so they have none. */
export const tappable = (text, added) => added.reduce((t, { model }) => t.replaceAll(`{"name":"${model}",`, `{"name":"${model}","id":"${model}",`), text);
