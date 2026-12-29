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
const frontOf = ({ ahead, up }) => {
  // Up the picture and into the screen point the same way over the ground, until the phone leans back past upright. Then its upper edge points behind the person.
  const way = [ahead[0] - ahead[2] * up[0], ahead[1] - ahead[2] * up[1]];
  return level(way) < 0.2 ? null : turn(bearing(way));
};
export const facingOf = (alpha, beta, gamma, turned = 0) => frontOf(poseOf(alpha, beta, gamma, turned));

/** The direction in one event, from true north, or null when it has none. iPhones give the needle itself, for the top of the phone. */
export const directionIn = (e, turned) => {
  const needle = Number.isFinite(e.webkitCompassHeading) ? (e.webkitCompassAccuracy < 0 ? null : e.webkitCompassHeading + turned) : e.absolute && Number.isFinite(e.alpha) ? facingOf(e.alpha, e.beta, e.gamma, turned) : null;
  return needle === null ? null : turn(needle + NEEDLE);
};

/** An iPhone's needle and its other angles take about this long to agree, in milliseconds. */
const SETTLE = 4000;
/** How far the angles of an iPhone are from its needle, if that is measured from `way`. */
const offOf = (e, way) => turn(e.webkitCompassHeading - bearing(way));
/** Whether arrows point about the same way over the ground. */
const agree = (ways) => ways.every((way) => Math.abs(swing(bearing(ways[0]), bearing(way))) < 45);
/**
 * Reads the events of one phone, and gives where it points from true north, or null for an event that doesn't say it. Android
 * says it in one go. An iPhone counts its angles from any direction, quickly and smoothly, and tells the needle apart from
 * them, so this learns the difference between the two. It doesn't say what the needle is measured from: the upper end of the
 * phone, and of the picture in newer versions, or its back once it stands upright. So it starts where all of them point the
 * same way, as in the hand of someone who reads. Later, what fits best with the difference so far counts. Before it could
 * start, it gives "weak" while the needle doesn't work yet, and "unsure" while the phone is held differently.
 */
export const compass = () => {
  let off = null, last = 0, heard = 0;
  return (e, turned, now) => {
    if (![e.alpha, e.beta, e.gamma].every(Number.isFinite)) return null;
    if (e.webkitCompassHeading === undefined) return e.absolute ? turnedBy(poseOf(e.alpha, e.beta, e.gamma, turned), NEEDLE) : null;
    const pose = poseOf(e.alpha, e.beta, e.gamma, turned);
    const works = Number.isFinite(e.webkitCompassHeading) && e.webkitCompassAccuracy >= 0, past = now - last;
    last = now;
    // While the phone stands upright, its upper end points nowhere, and what the needle is measured from may just change.
    const ways = [pose.top, pose.up, pose.ahead].filter((way) => level(way) > 0.2);
    if (works && level(pose.top) > 0.2 && (off !== null || agree(ways))) {
      off ??= offOf(e, pose.top);
      const by = ways.map((way) => swing(off, offOf(e, way))).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
      // The first moments count in full, and after that every reading only a little.
      off = turn(off + by * Math.max(1 / ++heard, 1 - Math.exp(-past / SETTLE)));
    }
    return off === null ? (works ? "unsure" : "weak") : turnedBy(pose, off + NEEDLE);
  };
};

/** What to tell people whose phone gives no spot, for each word that `follow` says to `onError`. */
export const NO_SPOT = { denied: "Der Browser darf den Standort nicht nutzen. Wie sich das ändern lässt, steht unter „Mehr“ in der Hilfe.", missing: "Der Standort lässt sich gerade nicht bestimmen. Bitte noch einmal versuchen." };

export const canLocate = () => "geolocation" in navigator && isSecureContext;

/** iPhones ask people before a page may read the compass, and only right after a tap. Newer browsers want to hear with it that the page needs north too. */
export const askCompass = async () => {
  const ask = globalThis.DeviceOrientationEvent?.requestPermission;
  if (!ask) return true;
  try { return (await ask.call(DeviceOrientationEvent, true)) === "granted"; } catch { return false; }
};

/**
 * Feels how the phone is held, without asking where it is, until the function that it gives back is called. `onFacing` gets each
 * new direction, and `onPose` where the phone points in every moment, see `compass`.
 */
export function feel({ onFacing, onPose }) {
  let last = null;
  const read = compass();
  const point = (e) => {
    // The older of the two always counts from the phone or tablet held upright, as its compass does.
    const turned = globalThis.orientation ?? globalThis.screen?.orientation?.angle ?? 0;
    const pose = read(e, turned, e.timeStamp);
    if (pose) onPose?.(pose);
    // An iPhone's needle may turn around once the phone leans back past upright. What `compass` has learned doesn't.
    const facing = !onFacing ? null : pose?.ahead?.[2] > 0 ? frontOf(pose) : directionIn(e, turned);
    // A needle always trembles a little, and the map shouldn't.
    if (facing === null || (last !== null && Math.abs(swing(last, facing)) < 1)) return;
    onFacing((last = facing));
  };
  const events = ["deviceorientation", "deviceorientationabsolute"];
  for (const name of events) addEventListener(name, point);
  return () => { for (const name of events) removeEventListener(name, point); };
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
