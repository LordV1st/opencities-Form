// When plants bloom, turn green and are harvested around Stromberg, from naturkalender.json. Works without the page, so it can be tested.
// Days count from 1 for the first of January, in a year without a leap day, so that the same day has the same number in both years.

export const DAYS = 365;
/** The first day of each month. */
export const FIRST = Array.from({ length: 12 }, (_, month) => (Date.UTC(2001, month, 1) - Date.UTC(2001, 0, 0)) / 864e5);
const words = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", timeZone: "UTC" });
/** A day in words, such as "6. April". */
export const wordsOf = (day) => words.format(Date.UTC(2001, 0, day));

/** The colors that stand beside a sign, by what happens. The words say the same. */
const KINDS = { bloom: "#d8a300", leaf: "#4f8a2c", field: "#a8742a", fruit: "#8a2f5c", autumn: "#c0561c" };
/** What people see outside, for each entry of the file. The page only names what someone observed. */
const SIGNS = {
  "hazel.bloom": ["Hasel blüht", "bloom"], "snowdrop.bloom": ["Schneeglöckchen blühen", "bloom"], "forsythia.bloom": ["Forsythie blüht", "bloom"], "sloe.bloom": ["Schlehe blüht", "bloom"], "anemone.bloom": ["Buschwindröschen blühen", "bloom"], "dandelion.bloom": ["Löwenzahn blüht", "bloom"], "maple.bloom": ["Spitzahorn blüht", "bloom"],
  "birch.leaf": ["Birke bekommt Blätter", "leaf"], "alder.leaf": ["Erle bekommt Blätter", "leaf"], "chestnut.leaf": ["Rosskastanie bekommt Blätter", "leaf"], "beech.leaf": ["Buche bekommt Blätter", "leaf"], "oak.leaf": ["Eiche bekommt Blätter", "leaf"], "ash.leaf": ["Esche bekommt Blätter", "leaf"], "larch.leaf": ["Lärche wird grün", "leaf"], "spruce.sprout": ["Fichte treibt aus", "leaf"],
  "rape.bloom": ["Raps blüht", "bloom"], "chestnut.bloom": ["Rosskastanie blüht", "bloom"], "lilac.bloom": ["Flieder blüht", "bloom"], "hawthorn.bloom": ["Weißdorn blüht", "bloom"], "elder.bloom": ["Holunder blüht", "bloom"], "lime.bloom": ["Sommerlinde blüht", "bloom"],
  "oats.sown": ["Hafer wird gesät", "field"], "maize.sown": ["Mais wird gesät", "field"], "grass.hay": ["Erstes Heu wird gemäht", "field"], "wheat.ear": ["Weizen bekommt Ähren", "field"], "barley.ripe": ["Gerste wird gelb", "field"], "wheat.ripe": ["Weizen wird gelb", "field"],
  "barley.cut": ["Gerste wird geerntet", "field"], "rape.cut": ["Raps wird geerntet", "field"], "rye.cut": ["Roggen wird geerntet", "field"], "wheat.cut": ["Weizen wird geerntet", "field"], "oats.cut": ["Hafer wird geerntet", "field"], "maize.cut": ["Mais wird geerntet", "field"],
  "elder.fruit": ["Holunderbeeren sind reif", "fruit"], "oak.fruit": ["Eicheln sind reif", "fruit"], "chestnut.fruit": ["Kastanien sind reif", "fruit"],
  "chestnut.color": ["Rosskastanie wird bunt", "autumn"], "beech.color": ["Buche wird bunt", "autumn"], "oak.color": ["Eiche wird bunt", "autumn"], "larch.color": ["Lärche wird gelb", "autumn"], "birch.fall": ["Birke verliert ihre Blätter", "autumn"], "oak.fall": ["Eiche verliert ihre Blätter", "autumn"], "chestnut.fall": ["Rosskastanie verliert ihre Blätter", "autumn"],
  "barley.sown": ["Wintergerste wird gesät", "field"], "wheat.sown": ["Winterweizen wird gesät", "field"], "rape.sown": ["Winterraps wird gesät", "field"],
};
/** Everything that someone observed in the year `y`, 0 or 1, in the order in which it happened. `other` is its day in the other year, or null. */
export const signsOf = ({ signs }, y) => Object.entries(SIGNS).flatMap(([id, [name, kind]]) => (signs[id][y] === null ? [] : [{ id, name, color: KINDS[kind], day: signs[id][y], other: signs[id][1 - y] }])).sort((a, b) => a.day - b.day || a.name.localeCompare(b.name, "de"));
/** What happened last before the end of a day, the newest first, and what comes next. */
export const around = (list, day, many) => { const from = list.findLastIndex((s) => s.day <= day) + 1; return { before: list.slice(Math.max(0, from - many), from).reverse(), next: list.slice(from, from + many) }; };

/** How many weeks to each side count for `lead`. */
const NEAR = 28, FEW = 4;
/** By how many days nature was earlier in the second year than in the first around a day, or null where too few plants were watched in both. What people sow and harvest depends on them, too, so only what grows by itself counts. */
export function leadOf({ signs }, day) {
  const both = Object.entries(SIGNS).flatMap(([id, [, kind]]) => { const [a, b] = signs[id]; return kind === "field" || a === null || b === null || Math.abs((a + b) / 2 - day) > NEAR ? [] : [a - b]; });
  return both.length < FEW ? null : Math.round(both.reduce((sum, d) => sum + d, 0) / both.length);
}

/** The moments of a crop's year that its card names, with the entries that hold for each kind of field. */
const SERIES = { wheat: ["wheat", "Winterweizen"], barley: ["barley", "Wintergerste"], rye: ["rye", "Winterroggen"], oats: ["oats", "Hafer"], maize: ["maize", "Mais"], rape: ["rape", "Winterraps"], beet: ["beet", "Rüben"], meadow: ["grass", "Grünland"], ley: ["grass", "Grünland"], orchard: ["cherry", "Süßkirschen"] };
const MOMENTS = [["bloom", "Blüte"], ["over", "Ende der Blüte"], ["ear", "Ähren"], ["ripe", "Reife"], ["silage", "Erster Schnitt"], ["hay", "Erstes Heu"], ["cut", "Ernte"], ["sown", "Aussaat"]];
/** What to know about a date that is out of line. How to compare one stands in BUILDING.md, under "Trees and fields through the year". */
const ODD = { rape: "Die Blüte von 1976 ist auffallend spät notiert. An der Hälfte von 31 anderen Orten im Umkreis von 60 Kilometern blühte Raps damals spätestens am 2. Mai." };
/** What the calendar says about a kind of field: the crop that was watched, and for each moment its day in both years, or null where nobody wrote it down. `odd` warns of a date that is out of line. */
export function fieldOf({ signs }, kind) {
  if (!SERIES[kind]) return null;
  const [id, name] = SERIES[kind];
  return { name, odd: ODD[id], moments: MOMENTS.flatMap(([moment, label]) => { const days = signs[`${id}.${moment}`]?.slice(0, 2); return days?.some((d) => d !== null) ? [[id === "maize" && moment === "ear" ? "Fahnen" : id === "oats" && moment === "ear" ? "Rispen" : label, days]] : []; }) };
}

/** What the map can draw, in the words of its calendar. */
const STAGES = ["sown", "up", "shoot", "ear", "bloom", "over", "ripe", "cut", "green"], LEAVES = ["leaf", "color", "fall"];
/**
 * What the map draws in the year `y`, for each kind of tree and crop. Where nobody wrote a day down it takes the mean of the years around it, or the day of a tree that behaves
 * alike. What is still missing the map draws as usual. The page says so and never names such a day.
 */
export function drawnIn({ signs }, y) {
  const get = (id) => signs[id]?.[y] ?? signs[id]?.[2 + y] ?? undefined, pick = (id, moments = STAGES) => Object.fromEntries(moments.flatMap((m) => { const at = get(`${id}.${m}`); return at === undefined ? [] : [[m, at]]; }));
  const beech = pick("beech", LEAVES), birch = pick("birch", LEAVES), larch = pick("larch", LEAVES);
  return {
    trees: {
      // An alder drops its leaves while they are green, at about the time when a beech loses its brown ones.
      beech, birch, oak: pick("oak", LEAVES), larch: larch.color ? larch : { ...beech, ...larch }, alder: { leaf: get("alder.leaf"), color: beech.fall },
      // Nobody has watched limes turn green since 1990. Until then it was 11 days after the horse chestnuts.
      lime: { ...beech, leaf: signs["lime.leaf"][y] ?? get("chestnut.leaf") + signs["lime.leaf"][2] - signs["chestnut.leaf"][2] },
      // The leaves of a Norway maple open when its flowers are out. Poplars follow the birches by about a week, and small trees and bushes are green with them.
      maple: { ...beech, leaf: get("maple.bloom") + 8 }, poplar: { ...birch, leaf: birch.leaf + 7 }, young: { ...beech, leaf: birch.leaf },
    },
    crops: {
      ...Object.fromEntries(["wheat", "barley", "rye", "oats", "maize", "rape", "beet"].map((id) => [id, pick(id)])), orchard: pick("cherry"),
      meadow: { ...pick("grass"), bloom: get("dandelion.bloom"), cut: get("grass.hay") }, ley: { ...pick("grass"), cut: get("grass.silage") ?? get("grass.hay") - 14 },
    },
  };
}
