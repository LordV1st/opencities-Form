// Puts the land around Oelde's map: coarse heights, and a photo that a satellite took of it, so the map doesn't end in one flat green. It loads after the city.
// Run with: node site/scripts/art/oelde-umland.mjs. Run it again after the map's edge or its lowest ground changes.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { beyondFor, satellite } from "../../../packages/opencities/src/builder/ground.mjs";

const HOME = "places/de/oelde", read = (name) => JSON.parse(readFileSync(join(HOME, name), "utf8")), place = read("place.json"), scene = read("scene.json");
// March 9, 2026: no clouds, and the same month as the state's photo, so fields and woods look alike on both sides of the edge.
const DAY = ["S2B_MSIL2A_20260309T103019_R108_T32UMC_20260309T145835"], SIZE = 2048, GRID = 48;
const [lat, lon] = place.center, beyond = { ...(await beyondFor(place.center, scene.hills, { reach: 27_000, step: 450 })), plain: true };
const up = beyond.half / METERS, side = up / Math.cos((lat * Math.PI) / 180), box = [lon - side, lat - up, lon + side, lat + up];
const answer = await fetch(satellite(DAY, { range: "1000,4200", gamma: 1.2 })(box, SIZE)[0], { signal: AbortSignal.timeout(180_000) });
if (!answer.ok) throw new Error(`The satellite's photo didn't come (${answer.status}).`);
const photo = sharp(Buffer.from(await answer.arrayBuffer())).removeAlpha(), taken = await photo.png().toBuffer();
// The state's photo is brighter and warmer. The part that both show says by how much, for each color.
const small = async (image) => (await image.resize(GRID, GRID, { fit: "fill" }).removeAlpha().raw().toBuffer()), inner = Math.round((scene.hills.half / beyond.half) * SIZE), off = Math.round((SIZE - inner) / 2);
const [theirs, ours] = [await small(sharp(taken).extract({ left: off, top: off, width: inner, height: inner })), await small(sharp(join(HOME, "far.webp")))];
const fit = [0, 1, 2].map((c) => {
  const of = (from) => { const v = Array.from({ length: GRID * GRID }, (_, k) => from[k * 3 + c]), mean = v.reduce((a, b) => a + b, 0) / v.length; return [mean, Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length)]; };
  const [[a, s], [b, t]] = [of(theirs), of(ours)], gain = Math.min(2, t / s);
  return [gain, b - a * gain];
});
const wide = await sharp(taken).linear(fit.map(([g]) => g), fit.map(([, b]) => b)).png().toBuffer();
await sharp(wide).webp({ quality: 60 }).toFile(join(HOME, "beyond.webp"));
await sharp(wide).resize(1024).webp({ quality: 60 }).toFile(join(HOME, "beyond-small.webp"));
writeFileSync(join(HOME, "scene.json"), JSON.stringify({ ...scene, beyond }));
const SOURCES = [
  { name: "Terrain Tiles (Mapzen, hosted by AWS)", license: "Various open licenses", url: "https://github.com/tilezen/joerd/blob/master/docs/attribution.md", used: "Ground heights around the map" },
  { name: "Contains modified Copernicus Sentinel data 2026", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice", used: "Photo of the land around the map" },
];
const names = new Set(SOURCES.map((s) => s.name));
writeFileSync(join(HOME, "place.json"), `${JSON.stringify({ ...place, sources: [...place.sources.filter((s) => !names.has(s.name)), ...SOURCES] }, null, 2)}\n`);
console.log(`${beyond.across} by ${beyond.across} heights, ${Math.round(beyond.half / 1000)} km to each side. Colors: ${fit.map(([g, b]) => `${g.toFixed(2)}x${b < 0 ? "" : "+"}${b.toFixed(0)}`).join(", ")}`);
