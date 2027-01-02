// Where the moon, the planets, the stars and the space station stand over Oelde at some moment. Works without the page, so it can be
// tested against what NASA's own service says for the same spot. All arrows have length 1 and count to the east, to the north and up,
// like those of `poseOf` in ortung.js. The stars are written down for the year 2000, and `frame` turns them to where they are now.
import { sunAt } from "./licht.js";
import { bearing, riseOf } from "./ortung.js";

const RAD = Math.PI / 180, DAY = 86_400_000, MINUTE = 60_000, { sin, cos, hypot } = Math;
/** Turns an arrow, such as one of the lists of stars with `frame`. */
export const times = (m, v) => m.map((row) => dot(row, v));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], long = (v) => hypot(...v), unit = (v) => { const far = long(v); return v.map((n) => n / far); }, less = (a, b) => a.map((v, i) => v - b[i]);
/** An arrow from two angles in degrees, and back: how high it points, and in which direction of the compass. */
export const arrowOf = (lon, lat) => [cos(lat * RAD) * cos(lon * RAD), cos(lat * RAD) * sin(lon * RAD), sin(lat * RAD)];
export const spotOf = (at) => ({ up: riseOf(at), toward: (bearing(at) + 360) % 360 });
/** Days and centuries since noon on the first day of the year 2000. */
const daysAt = (when) => when / DAY - 10957.5, agesAt = (when) => daysAt(when) / 36525;

/** How far the axis of the earth leans, in degrees. */
const TILT = 23.4393;
/** From the plane of the earth's way around the sun to that of its equator. */
const leaned = ([x, y, z]) => [x, y * cos(TILT * RAD) - z * sin(TILT * RAD), y * sin(TILT * RAD) + z * cos(TILT * RAD)];
/** The axis turns slowly, like that of a top. This takes a direction of the year 2000 to one of today. */
function wobbled(when) {
  const t = agesAt(when), [a, b, c] = [0.6406161, 0.6406161, 0.556753].map((v) => v * t * RAD), [ca, sa, cb, sb, cc, sc] = [cos(a), sin(a), cos(b), sin(b), cos(c), sin(c)];
  return [[ca * cb * cc - sa * sb, -sa * cb * cc - ca * sb, -sc * cb], [ca * sb * cc + sa * cb, -sa * sb * cc + ca * cb, -sc * sb], [ca * sc, -sa * sc, cc]];
}
/** East, north and up at a spot, for directions of today. */
function around([lat, lon], when) {
  const turn = (280.46062 + 360.98564737 * daysAt(when) + lon) * RAD, [s, c, sl, cl] = [sin(turn), cos(turn), sin(lat * RAD), cos(lat * RAD)];
  return [[-s, c, 0], [-sl * c, -sl * s, cl], [cl * c, cl * s, sl]];
}
/** The same for directions of the year 2000, as the lists of stars have them. */
const frameAt = (place, when) => { const now = wobbled(when); return around(place, when).map((row) => [0, 1, 2].map((i) => row[0] * now[0][i] + row[1] * now[1][i] + row[2] * now[2][i])); };

/** The half width of the earth at its equator in kilometers, and how much flatter it is. */
const EARTH = 6378.137, FLAT = 0.00669438;
/** A spot on the ground, in kilometers from the middle of the earth. */
const standing = (place, when) => { const [, , up] = around(place, when), wide = EARTH / Math.sqrt(1 - FLAT * up[2] ** 2); return [up[0] * wide, up[1] * wide, up[2] * wide * (1 - FLAT)]; };

/** The largest terms of the moon's way after Jean Meeus, "Astronomical Algorithms": how often each of four angles counts, and by how much. Lengths and widths in millionths of a degree, distances in meters. */
const LONG = [[0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720], [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548]];
const WIDE = [[0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822]];
const FAR = [[0, 0, 1, 0, -20905355], [2, 0, -1, 0, -3699111], [2, 0, 0, 0, -2955968], [0, 0, 2, 0, -569925], [0, 1, 0, 0, 48888], [2, 0, -2, 0, 246158], [2, -1, -1, 0, -152138], [2, 0, 1, 0, -170733], [2, -1, 0, 0, -204586], [0, 1, -1, 0, -129620], [1, 0, 0, 0, 108743], [0, 1, 1, 0, 104755]];
/** Where the moon is, in kilometers from the middle of the earth, for directions of today. */
function moonFrom(when) {
  const t = agesAt(when), angles = [297.8501921 + 445267.1114034 * t, 357.5291092 + 35999.0502909 * t, 134.9633964 + 477198.8675055 * t, 93.272095 + 483202.0175233 * t].map((d) => d * RAD);
  const sum = (terms, of) => terms.reduce((all, [d, m, n, f, much]) => all + much * of(d * angles[0] + m * angles[1] + n * angles[2] + f * angles[3]), 0);
  const far = 385000.56 + sum(FAR, cos) / 1e3;
  return leaned(arrowOf(218.3164477 + 481267.88123421 * t + sum(LONG, sin) / 1e6, sum(WIDE, sin) / 1e6)).map((v) => v * far);
}

/** How the planets go around the sun, after "Approximate Positions of the Planets" by JPL: the size of the way in distances of the earth, its shape, how it leans, where the planet is, and which way the shape and the lean point, each with its change in a hundred years. */
const WAYS = {
  merkur: [[0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418]],
  erde: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0]],
  mars: [[1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jupiter: [[5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
};
/** How bright each planet is, from how many degrees apart the sun and the earth are for it. After Meeus, and without the rings of Saturn. */
const BRIGHT = { merkur: (i) => -0.42 + 0.038 * i - 0.000273 * i ** 2 + 0.000002 * i ** 3, venus: (i) => -4.4 + 0.0009 * i + 0.000239 * i ** 2 - 0.00000065 * i ** 3, mars: (i) => -1.52 + 0.016 * i, jupiter: (i) => -9.4 + 0.005 * i, saturn: () => -8.88 };
/** The planets that people see without a telescope, with their colors. */
export const PLANETS = [["venus", "Venus", "#fff6dc"], ["jupiter", "Jupiter", "#ffedd0"], ["mars", "Mars", "#ffb07a"], ["saturn", "Saturn", "#ffe9b8"], ["merkur", "Merkur", "#ffeedd"]];
/** Where a planet is, in distances of the earth from the sun, for directions of the year 2000. */
function planetFrom(name, when) {
  const t = agesAt(when), [size, shape, lean, at, points, node] = WAYS[name][0].map((v, i) => v + WAYS[name][1][i] * t), mean = (((at - points) % 360) * RAD);
  let e = mean; for (let i = 0; i < 6; i++) e -= (e - shape * sin(e) - mean) / (1 - shape * cos(e));
  const x = size * (cos(e) - shape), y = size * Math.sqrt(1 - shape ** 2) * sin(e), [w, n, l] = [(points - node) * RAD, node * RAD, lean * RAD];
  const [cw, sw, cn, sn, cl, sl] = [cos(w), sin(w), cos(n), sin(n), cos(l), sin(l)];
  return leaned([(cw * cn - sw * sn * cl) * x - (sw * cn + cw * sn * cl) * y, (cw * sn + sw * cn * cl) * x - (sw * sn - cw * cn * cl) * y, sw * sl * x + cw * sl * y]);
}

/** Eight parts of a month, and how the moon looks in each. */
const PHASES = ["Neumond", "Zunehmende Sichel", "Zunehmender Halbmond", "Zunehmender Mond", "Vollmond", "Abnehmender Mond", "Abnehmender Halbmond", "Abnehmende Sichel"];
/** How far the half and the full moon reach to both sides, in degrees of its way around the earth, which takes it 12 of them a day. */
const HALF = 7;
/** The word for the moon that has gone so many degrees since it was new. */
export const phaseOf = (gone) => { const at = ((gone % 360) + 360) % 360, near = Math.round(at / 90) * 90; return PHASES[Math.abs(at - near) <= HALF ? (near / 45) % 8 : Math.floor(at / 90) * 2 + 1]; };

/** The way to the moon from a spot on the ground, in kilometers. */
const moonWay = (place, when) => times(around(place, when), less(moonFrom(when), standing(place, when)));
/** Only the arrow to the moon, for whoever asks about many moments. */
export const moonTo = (place, when) => unit(moonWay(place, when));
/** The arrow from the earth to the sun, for directions of the year 2000. */
const sunFrom = (when) => unit(planetFrom("erde", when).map((v) => -v));
/** Only the arrow to the sun, for whoever asks about many moments. */
export const sunTo = (place, when) => times(frameAt(place, when), sunFrom(when));

/** How far below the horizon the sun has to be so that stars show, in degrees. */
const STARRY = -8;
const AU = 149_597_870.7;
/**
 * The sun, the moon and the planets over a spot, each with the arrow `at` that points to it. `sun` is one too, and `moon.sun` the
 * one from the moon to the sun, which says which part of it shines. `lit` is how much of the moon that is, from 0 to 1. `far` counts
 * kilometers, and `dark` says whether stars show.
 */
export function heavenAt(place, when) {
  const frame = frameAt(place, when), earth = planetFrom("erde", when), toSun = earth.map((v) => -v), sun = unit(times(frame, toSun));
  const moonAway = moonWay(place, when), moon = unit(moonAway), fromMoon = unit(less(times(frame, toSun).map((v) => v * AU), moonAway)), lit = (1 - dot(moon, fromMoon)) / 2;
  // How far the moon has gone since it was new. It counts along the way of both, seen from the north.
  const pole = times(frame, leaned([0, 0, 1])), east = [pole[1] * sun[2] - pole[2] * sun[1], pole[2] * sun[0] - pole[0] * sun[2], pole[0] * sun[1] - pole[1] * sun[0]];
  return {
    when, dark: riseOf(sun) <= STARRY, frame, sun, moon: { at: moon, sun: fromMoon, pole, lit, far: long(moonAway), phase: phaseOf(Math.atan2(dot(moon, east), dot(moon, sun)) / RAD) },
    planets: PLANETS.map(([id, name, color]) => {
      const from = planetFrom(id, when), way = less(from, earth), [far, out] = [long(way), long(from)], angle = Math.acos(Math.min(1, dot(way, from) / (far * out))) / RAD;
      return { id, name, color, at: unit(times(frame, way)), far: far * AU, mag: BRIGHT[id](angle) + 5 * Math.log10(far * out) };
    }),
  };
}

/** People see the space station from so many degrees over the horizon on, and only while the sun is this far below it. */
const PASSES = 10, DARK = -4;
/** The way of the space station: `from` is the time of the first of its spots, and each spot has the seconds since then, where it is in tenths of a kilometer from the middle of the earth and how fast it moves, in tenths of a meter a second, for directions of the year 2000. Mostly they are four minutes apart, but not always. */
function stationFrom({ from, spots }, when) {
  const now = (when - from) / 1000;
  let i = 0, j = spots.length - 1;
  if (!(now >= 0 && now < spots[j]?.[0])) return null;
  while (j - i > 1) { const k = (i + j) >> 1; if (spots[k][0] <= now) i = k; else j = k; }
  // A curve through both spots that has their speed there. In between it is off by about a hundred meters.
  const [began, ...a] = spots[i], [ends, ...b] = spots[j], h = ends - began, t = (now - began) / h, [p, v, q, w] = [2 * t ** 3 - 3 * t ** 2 + 1, t ** 3 - 2 * t ** 2 + t, 3 * t ** 2 - 2 * t ** 3, t ** 3 - t ** 2];
  return [0, 1, 2].map((k) => (p * a[k] + q * b[k]) / 10 + ((v * a[k + 3] + w * b[k + 3]) / 10_000) * h);
}
/** The space station over a spot, or null when nobody knows: how many kilometers it is `far` from there and `high` over the earth, whether the sun shines on it (`lit`), and whether the sky behind it is too bright (`day`). People only see it with the one and without the other. */
export function stationAt(track, place, when) {
  const from = track && stationFrom(track, when);
  if (!from) return null;
  const now = wobbled(when), way = times(around(place, when), less(times(now, from), standing(place, when))), sun = sunFrom(when), along = dot(from, sun);
  return { at: unit(way), far: long(way), high: long(from) - 6371, lit: along > 0 || long(from.map((v, i) => v - along * sun[i])) > 6400, day: sunAt(place, when).up >= DARK };
}
/** The way that the station takes over the sky around a moment, from horizon to horizon, as one arrow every ten seconds, or null while it is below. */
export function wayOver(track, place, when) {
  const at = (t) => { const is = stationAt(track, place, t); return is && is.at[2] > 0 ? is.at : null; }, walk = (by) => { const all = []; for (let t = when + by, a; (a = at(t)); t += by) all.push(a); return all; }, here = at(when);
  return here && [...walk(-10_000).reverse(), here, ...walk(10_000)];
}
/** Each time that the space station goes over a spot in the 24 hours after a moment: when it comes and goes, from which direction to which, its highest point `top`, whether people can see it for a while (`seen`), and whether it is `day` then. */
export function passesOver(track, place, now) {
  if (!track?.spots.length) return [];
  const all = [], STEP = 15_000, end = Math.min(now + DAY, track.from + track.spots.at(-1)[0] * 1000);
  let pass = null;
  for (let when = now; when < end; when += STEP) {
    const is = stationAt(track, place, when), spot = is && spotOf(is.at);
    if (!is || spot.up < PASSES) {
      pass = null;
      // Far away it stays far away for a while.
      if (!is || spot.up < -25) when += 3 * MINUTE;
      continue;
    }
    if (!pass) all.push((pass = { from: when, start: spot.toward, top: { when, ...spot }, day: is.day, shines: 0 }));
    pass.to = when; pass.end = spot.toward;
    if (spot.up > pass.top.up) { pass.top = { when, ...spot }; pass.day = is.day; }
    if (is.lit && !is.day) pass.shines += STEP;
  }
  return all.filter((p) => p.to - p.from > MINUTE).map(({ shines, ...p }) => ({ ...p, seen: shines > MINUTE }));
}

/** The moon over a spot as the light of the map needs it: how high it stands and in which direction, in degrees, and how much of it shines. */
export const moonOver = (place, when) => { const { moon } = heavenAt(place, when); return { ...spotOf(moon.at), lit: moon.lit }; };

/** How high something has to stand so that houses don't hide it, in degrees. */
const CLEAR = 12;
/** The sky over a spot every ten minutes of the next 24 hours. */
export const aheadOf = (place, now) => Array.from({ length: 144 }, (_, i) => { const STEP = 10 * MINUTE; return heavenAt(place, (Math.floor(now / STEP) + 1 + i) * STEP); });
/** The first of these moments when something stands high enough for people to see it, or half as high if it doesn't get there, or nothing. `at` gives its arrow for one of them, and `shows` says whether it can be seen at all then. */
export const seenIn = (ahead, at, shows) => { const from = (least) => ahead.find((is) => shows(is) && riseOf(at(is)) >= least); return from(CLEAR) ?? from(CLEAR / 2); };
/** When something comes up over the horizon next, and where, or null if it doesn't within a day. `edge` is how high its middle then stands, in degrees. */
export function risesFrom(at, now, edge = 0) {
  const STEP = 5 * MINUTE, low = (when) => riseOf(at(when)) < edge;
  for (let when = now; when < now + DAY; when += STEP) if (low(when) && !low(when + STEP)) {
    let [a, b] = [when, when + STEP]; while (b - a > 5000) { const c = (a + b) / 2; if (low(c)) a = c; else b = c; }
    return { when: b, toward: spotOf(at(b)).toward };
  }
  return null;
}
