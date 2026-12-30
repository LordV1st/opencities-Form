// Where the phone is, and which way it points. The readings stay on the device: this file hands them to the map, and
// nothing here sends or keeps them. The privacy page says so, so keep it true.

/** How far east of true north a compass needle points in Oelde, in degrees. From the World Magnetic Model 2025, for the start of 2027. It grows by about 0.15 a year. */
const NEEDLE = 3.7;
const turn = (degrees) => ((degrees % 360) + 360) % 360;
/** The shorter way around from one direction to another, in degrees, to the right like a compass. */
export const swing = (from, to) => turn(to - from + 180) - 180;

/** Which way an arrow over the ground points, in degrees, and how much of it lies flat. */
export const bearing = ([east, north]) => (Math.atan2(east, north) * 180) / Math.PI;
export const level = ([east, north]) => Math.hypot(east, north);
/** How many degrees an arrow points up. */
export const riseOf = ([, , up]) => (Math.asin(Math.min(1, Math.max(-1, up))) * 180) / Math.PI;

/**
 * Where a phone points, as arrows of length 1 to the east, to the north and up: `ahead` out of its back, as its camera looks,
 * `up` toward the upper edge of the picture, and `top` out of its upper end. The angles are those of a `deviceorientation`
 * event, and `turned` is how far the picture is turned on the phone.
 */
export const poseOf = (alpha, beta, gamma, turned = 0) => {
  const [a, b, c, t] = [alpha, beta, gamma, turned].map((d) => (d * Math.PI) / 180), { sin, cos } = Math;
  const right = [cos(a) * cos(c) - sin(a) * sin(b) * sin(c), cos(c) * sin(a) + cos(a) * sin(b) * sin(c), -cos(b) * sin(c)], top = [-cos(b) * sin(a), cos(a) * cos(b), sin(b)];
  const ahead = [-cos(c) * sin(a) * sin(b) - cos(a) * sin(c), cos(a) * cos(c) * sin(b) - sin(a) * sin(c), -cos(b) * cos(c)];
  return { ahead, up: top.map((v, i) => cos(t) * v + sin(t) * right[i]), top };
};
/** The same phone, turned over the ground by so many degrees, to the right like a compass. */
export const turnedBy = (pose, degrees) => {
  const way = (degrees * Math.PI) / 180, [sin, cos] = [Math.sin(way), Math.cos(way)];
  return Object.fromEntries(Object.entries(pose).map(([name, [east, north, up]]) => [name, [east * cos + north * sin, north * cos - east * sin, up]]));
};

/**
 * The compass direction someone looks who holds the phone like that, whether it lies flat in the hand, stands upright or leans
 * back to the sky. It gives null when the screen is held in a way that has no front.
 */
export const frontOf = ({ ahead, up }) => {
  // Up the picture and into the screen point the same way over the ground, until the phone leans back past upright. Then its upper edge points behind the person.
  const way = [ahead[0] - ahead[2] * up[0], ahead[1] - ahead[2] * up[1]];
  return level(way) < 0.2 ? null : turn(bearing(way));
};

/** How far the picture is turned on the phone, in degrees. The older of the two always counts from the phone or tablet held upright, as its compass does. */
export const turnOf = () => globalThis.orientation ?? globalThis.screen?.orientation?.angle ?? 0;

/** An iPhone's needle and its other angles take about this long to agree, in milliseconds, and this long once the needle says something quite different for no reason. */
const SETTLE = 4000, CORRECT = 1000;
/** A needle lags behind, so for this long after a turn it may still say where the phone pointed before, in milliseconds. */
const LAG = 2000;
/** Whether an arrow says a direction over the ground at all, instead of pointing up or down. */
const lies = (way) => level(way) > 0.2;
/**
 * Reads the events of one phone. It gives the `pose` from true north, or null while nobody knows north, and in `doubt` why it
 * isn't to be relied on yet, or null. For an event that says nothing about north it gives null. Android says it in one go. An
 * iPhone counts its angles from any direction, quickly and smoothly, and tells the needle apart from them. The needle is slow,
 * and close to upright it may turn around. So this learns the difference between the two, and turns with the angles.
 *
 * An iPhone doesn't say what its needle is measured from: the upper end of the phone, and of the picture in newer versions, or
 * its back once it stands upright. So it is sure once all of them point the same way, as in the hand of someone who reads.
 * Later, what fits best with the difference so far counts. Until then it guesses, and its doubt is "unsure". It is "weak"
 * while the needle doesn't work yet.
 */
export const compass = () => {
  let off = 0, /** How good the readings are that `off` comes from: 0 is a guess, 1 is right but shaky, and 2 is sure. There are none at -1. */ best = -1, /** How many readings that is, where one right after a turn is worth less. */ heard = 0, last = 0, turns = [];
  return (e, turned, now) => {
    if (![e.alpha, e.beta, e.gamma].every(Number.isFinite)) return null;
    const pose = poseOf(e.alpha, e.beta, e.gamma, turned), { top, up, ahead } = pose, needle = e.webkitCompassHeading, past = Math.min(100, now - last);
    if (needle === undefined) return e.absolute ? { pose: turnedBy(pose, NEEDLE), doubt: null } : null;
    last = now;
    // How far the phone has turned while the needle may lag behind. On the way past upright the needle may turn around with the upper end, which counts once it is sure.
    const upper = bearing(top), back = bearing(ahead);
    if (!turns.length || now - turns.at(-1).now > 90) turns = [...turns.filter((was) => now - was.now < LAG), { now, upper, back }];
    const turning = Math.max(...turns.map((was) => Math.abs(best < 2 ? swing(was.back, back) : swing(was.upper, upper)))), counts = 1 / (1 + (turning / 10) ** 2);
    if (Number.isFinite(needle) && e.webkitCompassAccuracy >= 0) {
      const ways = [top, up, ahead].filter(lies).map(bearing), good = ways.some((way) => Math.abs(swing(upper, way)) > 45) ? 0 : lies(top) ? 2 : 1;
      // A guess goes by the arrow that is most likely: the upper end while the phone lies on its side, and otherwise its back.
      const fits = good || best === 2 ? ways : [turned && lies(top) ? upper : back];
      if (good > best) { off = needle - fits[0]; best = good; heard = counts; }
      // While the phone stands upright, its upper end points nowhere, and what the needle is measured from may just change.
      else if (good === best || (best === 2 && lies(top))) {
        const by = fits.map((way) => swing(off, needle - way)).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
        // The first moments count in full, and after that every reading only a little. Right after a turn it hardly counts at all.
        heard += counts;
        off = turn(off + by * counts * Math.max(1 / heard, 1 - Math.exp(-past / (Math.abs(by) > 15 + turning ? CORRECT : SETTLE))));
      }
    }
    return best < 0 ? { pose: null, doubt: "weak" } : { pose: turnedBy(pose, off + NEEDLE), doubt: best < 2 ? "unsure" : null };
  };
};
/** What helps an iPhone that is in doubt, for each word that `compass` says, as a title and two lines. `inOneGo` makes a text of them. */
export const HELP = { unsure: ["Handy kurz flach halten", ["Hochkant, wie beim Lesen. Danach wieder", "hochhalten."]], weak: ["Kompass stellt sich ein …", ["Das Handy in der Luft wie eine", "liegende Acht bewegen."]] };
export const inOneGo = ([title, lines]) => `${title}${title.endsWith("…") ? "" : "."} ${lines.join(" ")}`;

/** What to tell people whose phone gives no spot, for each word that `follow` says to `onError`. */
export const NO_SPOT = { denied: "Der Browser darf den Standort nicht nutzen. Wie sich das ändern lässt, steht unter „Mehr“ in der Hilfe.", missing: "Der Standort lässt sich gerade nicht bestimmen. Bitte noch einmal versuchen." };

export const canLocate = () => "geolocation" in navigator && isSecureContext;

/** iPhones ask people before a page may read the compass, and only right after a tap. Newer browsers want to hear with it that the page needs north too. */
export const askCompass = async () => {
  const ask = globalThis.DeviceOrientationEvent?.requestPermission;
  if (!ask) return true;
  try { return (await ask.call(DeviceOrientationEvent, true)) === "granted"; } catch { return false; }
};

/** Gives `heard` what `compass` makes of each event, and the event itself, until the function that it gives back is called. */
export function sense(heard) {
  let read = compass();
  const point = (e) => { const is = read(e, turnOf(), e.timeStamp); if (is) heard(is, e); };
  // After a while in another app, an iPhone may count its angles from somewhere else.
  const back = () => { read = compass(); };
  const events = { deviceorientation: point, deviceorientationabsolute: point, visibilitychange: back };
  for (const [name, does] of Object.entries(events)) addEventListener(name, does);
  return () => { for (const [name, does] of Object.entries(events)) removeEventListener(name, does); };
}

/**
 * Feels how the phone is held, without asking where it is, until the function that it gives back is called. `onFacing` gets each
 * new direction, and `onPose` where the phone points in every moment, or the word for what is in doubt, see `compass`.
 */
export function feel({ onFacing, onPose }) {
  let last = null;
  return sense(({ pose, doubt }) => {
    onPose?.(doubt ?? pose);
    const facing = pose && frontOf(pose);
    // A hand always trembles a little, and the map shouldn't.
    if (!onFacing || facing === null || (last !== null && Math.abs(swing(last, facing)) < 0.5)) return;
    onFacing((last = facing));
  });
}

/**
 * Follows the phone until the function that it gives back is called. `onSpot` gets each new spot, with the `course` someone
 * moves on if they do, `onFacing` and `onPose` how it is held, see `feel`, and `onError` that the browser "denied" it, or that the first spot is
 * "missing" after a while. iPhones report an error at first while they still look, so one alone means nothing.
 */
export function follow({ onSpot, onFacing, onPose, onError, patience = 15_000 }) {
  let found = false, giveUp = 0;
  const heard = ({ coords: c }) => { found = true; clearTimeout(giveUp); onSpot({ at: [c.latitude, c.longitude], accuracy: c.accuracy, course: c.speed > 0.7 && Number.isFinite(c.heading) ? c.heading : null }); };
  const failed = ({ code }) => { if (code === 1) onError("denied"); else if (!found) giveUp ||= setTimeout(() => onError("missing"), code === 3 ? 0 : patience); };
  const drop = feel({ onFacing, onPose });
  const id = navigator.geolocation.watchPosition(heard, failed, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20_000 });
  return () => { clearTimeout(giveUp); navigator.geolocation.clearWatch(id); drop(); };
}
