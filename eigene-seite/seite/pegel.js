// What our own sensors measure: where they are, and what their numbers say in words. Works without the page, so it can be tested.
import { number, signed, wayOf } from "./bau.js";
import { clock } from "./laden.js";

/** Where the numbers come from. Whatever shows real ones names it. */
export const SOURCE = "Quelle: Mit freundlicher Genehmigung der Stadt Oelde";
const HOUR = 3_600_000;
/** How far back the numbers go, in milliseconds. */
export const SPAN = 24 * HOUR;
/** The last number of a sensor that fell silent still counts for so long, in milliseconds. Then nobody knows how it is now. */
const HOLDS = 12 * HOUR;
/** A longer silence than this is a gap, in milliseconds, unless a gauge has a time of its own in `stale`. Most sensors speak every ten or twenty minutes. */
export const STALE = 1.5 * HOUR;
/** Water that changed by less than this within an hour stays as it is, in centimeters. Waves alone move it by one. */
const CALM = 2;
/** A single number that lies further than this from the ones before and after it, in centimeters, while those two agree, is an echo from something else and no water. */
const SPIKE = 5;
/** Whatever shows a number says from when it is once that was longer ago than this, or than `stale` if that is shorter. */
const LATE = 2.5 * HOUR;
/** A rain gauge counts up to 4095 and begins again. More than `JUMP` between two messages is no rain, but a new battery or a new device. Where the count went down, more than `TURN` is enough for that, because a counter that stood high looks the same after a new battery as one that came around. */
const ROUND = 4096, JUMP = 500, TURN = 100;

/**
 * Each place where something is measured, by its id. The page of the theme lists all, and shows the last day of the first one, which holds water. `at` is where that is and where the map puts up its sign, which looks in the direction `facing`. `up` is how many meters above the ground it stands, on a roof, or below the edge of the water, on the bed.
 *   short  what the small signs over the map call it, in one word
 *   kind   "tank", "stream" for water that can rise and flood something, "soil" for how much of the ground around the roots of trees is water, or "weather". Then `air`, `rain` and `wind` are the ids of its three sensors, and `tip` is how many millimeters of rain one tip of the bucket stands for
 *   full   only for a tank: how high the water stands in centimeters when it is full, and `liters` how much it holds then. Between that the page counts evenly, as for a tank with upright walls
 *   hangs  only for a sensor over the water that measures down to it: how many centimeters it hangs over the bed. Null while nobody has measured that. Then the page can only say how much the water has risen or fallen
 *   stale  how long a silence of it is no gap. The one in the cistern speaks once an hour, those in the soil every two hours, and many of their messages get lost on the way
 * The sensor at the Mühlenteich hangs on the bridge. On the map it stands in the water, right beside it.
 * Where the cistern lies comes from an arrow that its operator drew on a picture of the map, so it is by some 3 m wrong.
 */
export const GAUGES = {
  arena: { short: "Arena", kind: "tank", stale: 4 * HOUR, name: "Zisterne an der Axtbach-Arena", place: "Unter der Erde vor der Halle", full: 136.3, liters: 258_000, at: [51.82753, 8.15605], facing: 165 },
  wehr: { short: "Mühlenteich", kind: "stream", hangs: null, name: "Mühlenteich am Klipp Klapp", place: "An der Brücke zum Axtbach, Vier-Jahreszeiten-Park", at: [51.81832, 8.143382], up: -1.1, facing: 195 },
  "wetter-1": { short: "Feuerwehr", kind: "weather", air: "luft-1", rain: "regen-1", wind: "wind-1", tip: 0.2, name: "Wetterstation Feuerwehr", place: "Auf dem Dach der Feuer- und Rettungswache", at: [51.82872, 8.16019], up: 11, facing: 180 },
  "wetter-2": { short: "Park", kind: "weather", air: "luft-2", rain: "regen-2", wind: "wind-2", tip: 0.2, name: "Wetterstation im Park", place: "Vier-Jahreszeiten-Park, Standort auf der Karte vorläufig", at: [51.81727, 8.14125], facing: 180 },
  eiswiese: { short: "Eiswiese", kind: "soil", stale: 7 * HOUR, name: "Eiswiese am Rathausbach", place: "Wiese am Weg, westlich der Von-Galen-Straße", at: [51.82383, 8.13788], facing: 180 },
  benningloh: { short: "Benningloh", kind: "soil", stale: 7 * HOUR, name: "Klimabäume Zum Benningloh", place: "Zum Benningloh, Standort auf der Karte vorläufig", at: [51.83961, 8.14185], facing: 180 },
  moorwiese: { short: "Moorwiese", kind: "soil", stale: 7 * HOUR, name: "Eichen an der Moorwiese", place: "Wiedenbrücker Straße, Standort auf der Karte vorläufig", at: [51.82846, 8.16092], facing: 180 },
};
/** Where the sign of a place stands. */
export const signOf = ({ at, facing, up = 0 }) => ({ at, facing, up });
/** The ids of all sensors of a place, as live/pegel.js calls them. */
export const sensorsOf = (id) => { const { air, rain, wind } = GAUGES[id]; return air ? [air, rain, wind] : [id]; };

export const centimeters = (n) => `${number(n)} cm`, millimeters = (n) => `${number(n, 1)} mm`;
const KMH = 3.6, tenth = (n) => Math.round(n * 10) / 10;
/** The entries of the last day, and whether the last one, from `at`, is `late` or even too `old`. `since` is when the first one came, for a day that isn't whole, or else null. */
const lastDay = (list, now, stale = STALE) => { const day = (list ?? []).filter(([t]) => t > now - SPAN), at = day.at(-1)?.[0]; return { day, at, late: now - at > Math.min(LATE, stale), old: !(now - at <= HOLDS), since: day[0]?.[0] > now - SPAN + stale ? day[0][0] : null }; };
/** Leaves out every number that only an echo can explain (`SPIKE`). The first one has nothing before it, so the two after it tell. The last one always stays, because water can also rise fast. */
const withoutSpikes = (list) => list.filter(([t, n], i) => {
  const [a, b] = i ? [list[i - 1], list[i + 1]] : [list[1], list[2]];
  return [n, a?.[1] ?? null, b?.[1] ?? null].includes(null) || Math.min(Math.abs(n - a[1]), Math.abs(n - b[1])) <= SPIKE || Math.abs(a[1] - b[1]) > CALM || Math.max(Math.abs(t - a[0]), Math.abs(t - b[0])) > STALE;
});

/** What a sensor that hangs over the water measured down to it, as heights: over the bed with `hangs`, or from the first number of the day while that is null. */
const risen = (list, hangs) => { const clean = withoutSpikes(list), zero = hangs ?? clean.find(([, n]) => n !== null)?.[1]; return clean.map(([t, n]) => [t, n === null ? null : tenth(hangs === null ? zero - n : Math.max(0, zero - n))]); };
/** What the numbers of a gauge in water or in the soil say: the last one with its time, how it changed within an hour, and the lowest and the highest. `old` means that nobody knows how high the water is now, because the last number is from long ago or the sensor has not been able to measure since. `late` means that it still counts but is from a while ago, and `since` is when the day begins if it isn't whole. `gaps` means that it could not for some of the day, so the water may have been lower than `low` or higher than `high`. Where nobody knows how high the sensor hangs, all of these count from the first number of the day. Null without any number. `list` has `[time, centimeters or percent]`, the oldest first, or centimeters down to the water with `hangs`, with null from when on it could not measure. */
function waterOf(list, now, stale, hangs) {
  const { day: all, old, late, since } = lastDay(list, now, stale), day = hangs === undefined ? all : risen(all, hangs), heights = day.filter(([, n]) => n !== null), last = heights.at(-1);
  if (!last) return null;
  const [at, level] = last, levels = heights.map(([, n]) => n);
  // The number that lies closest to an hour before, if there is one.
  const [before] = heights.filter(([t]) => Math.abs(at - HOUR - t) < HOUR / 2).sort(([a], [b]) => Math.abs(at - HOUR - a) - Math.abs(at - HOUR - b));
  return { at, level, day, since, late, old: old || last !== day.at(-1), gaps: heights.length < day.length, change: before ? level - before[1] : null, low: Math.min(...levels), high: Math.max(...levels) };
}
/** For a change and not a height: `rose` says so, and `word` says in how many hours. */
const sinceOf = ({ at, day }) => { const hours = Math.round((at - day.find(([, n]) => n !== null)[0]) / HOUR); return { rose: true, word: hours ? `in ${hours} ${hours === 1 ? "Stunde" : "Stunden"}` : "Änderung" }; };
/** How full a tank is with so many centimeters of water, in percent. */
export const percentOf = (level, full) => Math.round(Math.min(1, level / full) * 100);
/** How full it is, and with how many liters, to the thousand. One that counts as full holds all of them. */
const tankOf = (level, full, liters) => { const filled = percentOf(level, full); return { filled, liters: filled === 100 ? liters : Math.round((liters * level) / full / 1000) * 1000 }; };
/** The rain gauge speaks every half hour. With one message lost, it is silent for so long. */
const HUSH = HOUR + 600_000;
/** How much rain fell in the last hour and the last day, in millimeters. Once an hour went by without a message, the gauge is `late`, and it is the hour before the last one. `hour` is null when it rained while the sensor was silent for so long that nobody knows when. One lost message is fine (`HUSH`), and without any rain it is 0 after any silence. It is null too when the counter began anew, because what fell before that is `lost`. `since` is when the first number of the day came, for a day that isn't whole yet, or else null. `list` has `[time, tips of the bucket]`. `hours` has the middle of each hour of the clock with rain or without, and what fell in it. Null without two numbers, because only the difference is rain. */
function rainOf(list, now, tip) {
  const { day, at, old } = lastDay(list, now), late = now - at >= HOUR, end = late ? at : now;
  if (day.length < 2) return null;
  const fell = day.slice(1).map(([t, n], i) => { const more = (n - day[i][1] + ROUND) % ROUND, lost = more > (n < day[i][1] ? TURN : JUMP); return { t, before: day[i][0], lost, mm: lost ? 0 : more * tip }; }), sum = (some) => tenth(some.reduce((all, { mm }) => all + mm, 0));
  const lately = fell.filter(({ t }) => t > end - HOUR), last = sum(lately), known = lately.length && !lately.some(({ lost }) => lost) && (!last || lately[0].t - lately[0].before <= HUSH), first = day[0][0], hours = new Map();
  // What fell between two messages counts for the hour that lies in the middle of them.
  for (const { t, before, mm } of fell) { const middle = (Math.floor((before + t) / 2 / HOUR) + 0.5) * HOUR; hours.set(middle, tenth((hours.get(middle) ?? 0) + mm)); }
  return { at, old, late, hour: known ? last : null, day: sum(fell), since: first > now - SPAN + HOUR ? first : null, hours: [...hours] };
}
/** How the wind blows, in kilometers an hour, with its strongest gust of the day. `list` has `[time, [mean, gust, from where]]` in meters a second and degrees. Null without any number. */
function windOf(list, now) {
  const { day, at, old, late, since } = lastDay(list, now);
  if (!day.length) return null;
  const [mean, gust, from] = day.at(-1)[1];
  return { at, old, late, since, speed: Math.round(mean * KMH), gust: Math.round(gust * KMH), from, most: Math.round(Math.max(...day.map(([, w]) => w[1])) * KMH), day: day.map(([t, [n]]) => [t, Math.round(n * KMH)]) };
}
/** What the air is like, from `[time, [degrees, percent of humidity, hectopascals, watts per square meter]]`. Null without any number. */
function airOf(list, now) {
  const { day, at, old, late, since } = lastDay(list, now), [degrees, humidity, pressure, sun] = day.at(-1)?.[1] ?? [];
  return day.length ? { at, old, late, since, degrees, humidity, pressure, sun, day } : null;
}
/** What a place says right now, with one `word` for what a number in percent is a part of, from the lists of all sensors, or null when none has a number of the last day. */
export function readingOf(id, lists, now) {
  const { kind, stale, hangs, air: airs, rain: rains, wind: winds, tip, full, liters } = GAUGES[id];
  if (kind !== "weather") { const water = waterOf(lists[id], now, stale, hangs); return water && { ...water, unit: kind === "soil" ? "%" : "cm", word: { tank: "voll", soil: "Wasser im Boden" }[kind] ?? "", ...(full && tankOf(water.level, full, liters)), ...(hangs === null && sinceOf(water)) }; }
  const rain = rainOf(lists[rains], now, tip), wind = windOf(lists[winds], now), air = airOf(lists[airs], now), at = Math.max(...sensorsOf(id).map((s) => lists[s]?.at(-1)?.[0] ?? 0));
  return rain || wind || air ? { at, old: [air, rain, wind].every((it) => it?.old ?? true), air, rain, wind } : null;
}
/** Where the wind comes from, in words. */
export const windFrom = ({ speed, from }) => (speed < 1 ? "windstill" : `aus ${wayOf(from)}`);
export const degreesIn = ({ degrees }) => `${signed(degrees, 1)} °C`;
/** The one number that matters most right now, with its unit, for the sign on the map and the large number over the line. Nothing when it is too old. */
const mainOf = ({ old, level, unit, filled, wind }) => (level === undefined ? (wind && !wind.old ? [wind.speed, "km/h"] : null) : old ? null : filled === undefined ? [level, unit] : [filled, "%"]);
/** The same as words, such as "82 %", or "+3 cm" for a change. */
export const mainIn = (it) => { const main = mainOf(it), n = main && Math.round(main[0]); return main && `${it.rose && n > 0 ? "+" : ""}${signed(n)} ${main[1]}`; };
/** From when a number is, in words, or nothing while it is new. */
export const fromWhen = ({ late, at }) => (late ? `${clock(at)} Uhr` : "");
/** What a place says right now, what matters most first, with the time in `from` for what is late. Where it measures several things, each has a name in `what` and an `icon`, and that of the wind points to where it blows, in the compass direction `heading`. */
export const valuesOf = (it) => {
  const main = mainIn(it), { level, air, rain, wind } = it;
  if (level !== undefined) return main ? [{ text: [main, it.word].filter(Boolean).join(" "), from: fromWhen(it) }] : [];
  return [air && !air.old && air.degrees !== null && { what: "Temperatur", icon: "i-heat", text: degreesIn(air), from: fromWhen(air) }, rain && !rain.old && rain.hour !== null && { what: "Regen", icon: "i-rain", text: `${number(rain.hour, 1)} mm/h`, from: fromWhen(rain) }, main && { what: "Wind", icon: "i-flow", text: main, from: fromWhen(wind), heading: (wind.from + 180) % 360 }].filter(Boolean);
};
/** One of them with its time, if it has one. */
export const timed = ({ text, from }) => [text, from].filter(Boolean).join(", ");
/** All of them in a few words, for a list. */
export const briefly = (it) => valuesOf(it).map(timed).join(" · ");
/** The one of them that says the most, for the signs over the map. They are short, so that many fit beside each other. */
export const shortly = (it) => { const [first] = valuesOf(it); return first ? timed(it.level === undefined ? first : { ...first, text: mainIn(it) }) : ""; };
/** Whether the water rises, in words, or nothing when nobody knows. */
export const trendOf = ({ change }) => (change === null ? "" : Math.abs(change) < CALM ? "etwa gleich seit einer Stunde" : `${centimeters(Math.abs(change))} ${change > 0 ? "mehr" : "weniger"} als vor einer Stunde`);

/** Made-up numbers of all sensors for a draft of the page: calm water, then rain and wind in the night. Whoever shows them has to say so. */
export function exampleAt(now) {
  const step = 600_000, last = Math.floor(now / step) * step, made = (of) => Array.from({ length: 144 }, (_, i) => [last - (143 - i) * step, of(i / 6, i)]);
  const water = made((h, i) => Math.round(136 + 27 * (h < 9 ? 0 : h < 12 ? ((h - 9) / 3) ** 2 : Math.exp((12 - h) / 5)) + Math.sin(i * 1.7) * 0.7));
  const stream = water.map(([t, n]) => [t, 270 - n]), { full } = GAUGES.arena, tank = water.map(([t, n]) => [t, Math.min(full, full + n - 163)]);
  const rain = made((h) => Math.round(4080 + 40 * Math.min(1, Math.max(0, (h - 9) / 3))) % ROUND), wind = made((h, i) => { const mean = 2 + 3 * Math.exp(-(((h - 11) / 3) ** 2)) + Math.sin(i * 1.3) * 0.4; return [mean, mean * 1.7, 250 + Math.round(Math.sin(i) * 15)]; });
  const air = made((h, i) => [tenth(6 - 2 * Math.cos((h - 9) / 4)), 90 + Math.round(Math.sin(i / 20) * 6), 988, Math.max(0, Math.round(200 * Math.sin((h - 17) / 2.5)))]);
  const soil = made((h) => tenth(42 + (h < 9 ? 0 : 3 * Math.min(1, (h - 9) / 3))));
  return Object.fromEntries(Object.entries(GAUGES).flatMap(([id, { kind, air: a, rain: r, wind: w }]) => (a ? [[a, air], [r, rain], [w, wind]] : [[id, { tank, soil, stream }[kind]]])));
}
