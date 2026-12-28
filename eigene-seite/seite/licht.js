// Which light the map opens in: the one that Oelde has right now. Works without the page, so it can be tested.

/** The lights of the map, each with its word on the button. */
export const LIGHTS = [["afternoon", "Tag"], ["sunset", "Abend"], ["night", "Nacht"]];
const RAD = Math.PI / 180;

/** How high the sun stands over a spot, in degrees, and below 0 once it has set. Right to about half a degree. */
export function sunOver([lat, lon], when) {
  const days = when / 86_400_000 - 10957.5, mean = (280.46 + 0.9856474 * days) * RAD, turn = (357.528 + 0.9856003 * days) * RAD;
  const long = mean + (1.915 * Math.sin(turn) + 0.02 * Math.sin(2 * turn)) * RAD, tilt = 23.439 * RAD;
  const up = Math.asin(Math.sin(tilt) * Math.sin(long)), east = Math.atan2(Math.cos(tilt) * Math.sin(long), Math.cos(long));
  const hour = (280.46062 + 360.98564737 * days + lon) * RAD - east;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(up) + Math.cos(lat * RAD) * Math.cos(up) * Math.cos(hour)) / RAD;
}

/** Day, evening or night, by the words of the map. The evening light also stands for the morning, and ends when streets need their lamps. */
export const lightOver = (at, when) => { const high = sunOver(at, when); return high > 6 ? "afternoon" : high > -5 ? "sunset" : "night"; };
