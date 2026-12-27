// Where the phone is, and which way it points. The readings stay on the device: this file hands them to the map, and
// nothing here sends or keeps them. The privacy page says so, so keep it true.

/** How far east of true north a compass needle points in Oelde, in degrees. From the World Magnetic Model 2025, for the start of 2027. It grows by about 0.15 a year. */
const NEEDLE = 3.7;
const turn = (degrees) => ((degrees % 360) + 360) % 360;

/**
 * The compass direction someone looks who holds the phone, whether it lies flat in the hand or stands upright. The angles are
 * those of a `deviceorientation` event, and `turned` is how far the picture is turned on the phone. It gives null when the
 * screen is held in a way that has no front.
 */
export const facingOf = (alpha, beta, gamma, turned = 0) => {
  const [a, b, c, t] = [alpha, beta, gamma, turned].map((d) => (d * Math.PI) / 180), { sin, cos } = Math;
  // Three arrows of the phone, as east and north: out of its right side, out of its top, and out of its screen.
  const right = [cos(a) * cos(c) - sin(a) * sin(b) * sin(c), cos(c) * sin(a) + cos(a) * sin(b) * sin(c)], top = [-cos(b) * sin(a), cos(a) * cos(b)], out = [cos(c) * sin(a) * sin(b) + cos(a) * sin(c), sin(a) * sin(c) - cos(a) * cos(c) * sin(b)];
  // Up the picture and into the screen point the same way over the ground, however far the phone is tilted.
  const [east, north] = [0, 1].map((i) => cos(t) * top[i] + sin(t) * right[i] - out[i]);
  return Math.hypot(east, north) < 0.2 ? null : turn((Math.atan2(east, north) * 180) / Math.PI);
};

/** The direction in one event, from true north, or null when it has none. iPhones give the needle itself, for the top of the phone. */
export const directionIn = (e, turned) => {
  const needle = Number.isFinite(e.webkitCompassHeading) ? (e.webkitCompassAccuracy < 0 ? null : e.webkitCompassHeading + turned) : e.absolute && Number.isFinite(e.alpha) ? facingOf(e.alpha, e.beta, e.gamma, turned) : null;
  return needle === null ? null : turn(needle + NEEDLE);
};

export const canLocate = () => "geolocation" in navigator && isSecureContext;

/** iPhones ask people before a page may read the compass, and only right after a tap. */
export const askCompass = async () => {
  const ask = globalThis.DeviceOrientationEvent?.requestPermission;
  if (!ask) return true;
  try { return (await ask.call(DeviceOrientationEvent)) === "granted"; } catch { return false; }
};

/**
 * Follows the phone until the function that it gives back is called. `onSpot` gets each new spot, with the `course` someone
 * moves on if they do, `onFacing` each new direction, and `onError` that the browser "denied" it, or that the first spot is
 * "missing" after a while. iPhones report an error at first while they still look, so one alone means nothing.
 */
export function follow({ onSpot, onFacing, onError, patience = 15_000 }) {
  let last = null, found = false, giveUp = 0;
  const heard = ({ coords: c }) => { found = true; clearTimeout(giveUp); onSpot({ at: [c.latitude, c.longitude], accuracy: c.accuracy, course: c.speed > 0.7 && Number.isFinite(c.heading) ? c.heading : null }); };
  const failed = ({ code }) => { if (code === 1) onError("denied"); else if (!found) giveUp ||= setTimeout(() => onError("missing"), code === 3 ? 0 : patience); };
  const point = (e) => {
    // The older of the two always counts from the phone or tablet held upright, as its compass does.
    const facing = directionIn(e, globalThis.orientation ?? globalThis.screen?.orientation?.angle ?? 0);
    // A needle always trembles a little, and the map shouldn't.
    if (facing === null || (last !== null && Math.abs(((facing - last + 540) % 360) - 180) < 1)) return;
    onFacing((last = facing));
  };
  const events = ["deviceorientation", "deviceorientationabsolute"];
  for (const name of events) addEventListener(name, point);
  const id = navigator.geolocation.watchPosition(heard, failed, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20_000 });
  return () => { clearTimeout(giveUp); navigator.geolocation.clearWatch(id); for (const name of events) removeEventListener(name, point); };
}
