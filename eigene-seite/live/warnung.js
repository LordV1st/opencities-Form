// The official warnings of the Deutscher Wetterdienst for the town of Oelde, in its own words. Its map service knows them by the
// number of each town, so nobody has to look for them on a map.

/** The number that the Deutscher Wetterdienst gives Oelde. */
const OELDE = 805570028;
const PARTS = ["HEADLINE", "DESCRIPTION", "INSTRUCTION", "SENT", "EFFECTIVE", "ONSET", "EXPIRES", "STATUS", "MSGTYPE", "RESPONSETYPE", "SEVERITY", "EC_GROUP", "EC_AREA_COLOR", "PARAMETERNAME", "PARAMETERVALUE"];
const HOME = `https://maps.dwd.de/geoserver/dwd/ows?service=WFS&version=2.0.0&request=GetFeature&typeName=dwd:Warnungen_Gemeinden&outputFormat=application/json&propertyName=${PARTS}&CQL_FILTER=WARNCELLID%3D${OELDE}`;
/** The four levels, and the color of each on the maps of the Deutscher Wetterdienst. */
const LEVELS = ["Minor", "Moderate", "Severe", "Extreme"], COLORS = ["#ffeb3b", "#fb8c00", "#e53935", "#880e4f"];

const time = (text) => Date.parse(text ?? "") || null;
/** "255 235 59" as "#ffeb3b", or nothing if it says anything else. */
const colorOf = (text) => { const three = /^(\d{1,3}) (\d{1,3}) (\d{1,3})$/.exec(text ?? "")?.slice(1).map(Number); return three?.every((n) => n < 256) ? `#${three.map((n) => n.toString(16).padStart(2, "0")).join("")}` : null; };
/** The strongest gusts that a warning of wind expects in the open, in kilometers an hour. A thunderstorm brings some too, but only here and there for a moment, so they don't count. The names and values stand in two lists, such as "gusts;wind direction" and "60-70 [km/h];south-west". */
const gustsOf = ({ EC_GROUP: group, PARAMETERNAME: names, PARAMETERVALUE: values }) => {
  const value = group === "WIND" && values?.split(";")[names?.split(";").indexOf("gusts")];
  return (value && value.endsWith("[km/h]") && Math.max(0, ...(value.match(/\d+/g) ?? []).map(Number))) || null;
};
/** Tests, and messages that a warning is over, are not for people. */
const counts = ({ STATUS, MSGTYPE, RESPONSETYPE, HEADLINE }) => STATUS === "Actual" && MSGTYPE !== "Cancel" && RESPONSETYPE !== "AllClear" && Boolean(HEADLINE);

/** The warnings, the strongest first. Some may be over by the time that someone reads them. `text` and `advice` are the words of the Deutscher Wetterdienst, `level` runs from 1 to 4, and `until` is null when nobody knows yet. */
export function warned({ features }) {
  if (!Array.isArray(features)) throw new Error("no list of warnings");
  return features.map((f) => f.properties).filter(counts).map((p) => {
    const level = Math.max(1, LEVELS.indexOf(p.SEVERITY) + 1);
    return { head: p.HEADLINE, text: p.DESCRIPTION ?? "", advice: p.INSTRUCTION ?? "", from: time(p.ONSET) ?? time(p.EFFECTIVE), until: time(p.EXPIRES), sent: time(p.SENT), level, color: colorOf(p.EC_AREA_COLOR) ?? COLORS[level - 1], gusts: gustsOf(p) };
  }).sort((a, b) => b.level - a.level || a.from - b.from);
}

export const warnung = {
  // A warning that is known still helps when the service has no answer for a while. The page says how old it is.
  every: 300, keep: 7200, optional: true,
  about: `Amtliche Wetterwarnungen: Warnungen des <a href="https://www.dwd.de/" rel="noopener">Deutschen Wetterdienstes</a>, abgerufen von dessen freiem Kartendienst. Abgefragt wird immer dasselbe Gebiet, die Stadt Oelde, nie Ihr Standort. Die Warnungen sind von Anfang an eingeschaltet`,
  credit: { name: "Deutscher Wetterdienst, amtliche Warnungen", url: "https://www.dwd.de/DE/wetter/warnungen_gemeinden/warnWetter_node.html?ort=Oelde", license: "CC-BY-4.0", used: "Warnungen vor Wetter für die Stadt Oelde im Wortlaut. Die angekündigten Böen bewegen auf der Karte die Bäume" },
  load: async (get) => warned(await get(HOME)),
};
