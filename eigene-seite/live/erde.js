// Distances and directions on the round earth, for live data that comes from far away. Works at Cloudflare and in the page.

const rad = Math.PI / 180;
/** The middle of Oelde. */
export const MIDDLE = [51.8256, 8.1443];
/** How many kilometers two spots are apart. */
export const apart = ([a, b], [c, d]) => { const h = Math.sin(((c - a) * rad) / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(((d - b) * rad) / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); };
/** The compass direction from one spot to another, in degrees. */
export const toward = ([a, b], [c, d]) => (Math.atan2(Math.sin((d - b) * rad) * Math.cos(c * rad), Math.cos(a * rad) * Math.sin(c * rad) - Math.sin(a * rad) * Math.cos(c * rad) * Math.cos((d - b) * rad)) / rad + 360) % 360;
