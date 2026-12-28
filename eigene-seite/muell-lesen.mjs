// Reads the waste calendar of the town, a PDF, and writes muell-kalender.json: which district each street belongs to, and which bin is
// emptied there on which day. Only these facts are taken, never the calendar's own texts, pictures or colors. It needs pdftotext and
// pdftoppm (poppler-utils). Once a year, with the new calendar from https://www.oelde.de/de/bauen-wohnen-umwelt/umwelt-klimaschutz/abfall/:
//   node eigene-seite/muell-lesen.mjs <Entsorgungskalender>.pdf <Internetadresse der Datei> <heute, etwa 2026-12-28>
// Then run muell.mjs, which lays the streets on the map.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { DISTRICTS } from "./seite/muell.js";

/** The color of each bin's field in the calendar. */
const PRINTED = { rest: [203, 203, 203], bio: [178, 223, 95], papier: [155, 221, 224], gelb: [255, 213, 43] };
const here = dirname(fileURLToPath(import.meta.url)), [pdf, source, read] = process.argv.slice(2), DOTS = 150;
if (!pdf || !/^https:/.test(source ?? "") || !/^\d{4}-\d\d-\d\d$/.test(read ?? "")) throw new Error("Say where the calendar is, its address and today: node eigene-seite/muell-lesen.mjs kalender.pdf https://www.oelde.de/… 2026-12-28");
const tool = (name, ...args) => execFileSync(name, args, { encoding: "utf8", maxBuffer: 1 << 27 });
const plain = (text) => text.replace(/&amp;/g, "&").replace(/&#39;|&apos;|[’‘´`]/g, "'").normalize("NFC");
/** Every word of a page, with its left, top, right and bottom edge in points. */
const wordsOf = (page) => [...tool("pdftotext", "-bbox-layout", "-f", page, "-l", page, pdf, "-").matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)<\/word>/g)].map(([, ...at]) => ({ x: +at[0], y: +at[1], right: +at[2], bottom: +at[3], text: plain(at[4]) }));
/** Words that stand beside each other, from left to right. */
const linesOf = (words) => {
  const lines = [];
  for (const w of [...words].sort((a, b) => a.y - b.y || a.x - b.x)) { const line = lines.find((l) => Math.abs(l[0].y - w.y) < 3); if (line) line.push(w); else lines.push([w]); }
  return lines.map((l) => l.sort((a, b) => a.x - b.x));
};

// The first page: columns of a district and a street. Seven of them begin with a district above each other.
const first = wordsOf("1"), starts = new Map();
for (const w of first) if (DISTRICTS.includes(w.text)) { const x = [...starts.keys()].find((k) => Math.abs(k - w.x) < 3) ?? w.x; starts.set(x, [...(starts.get(x) ?? []), w]); }
const columns = [...starts].filter(([, list]) => list.length > 20).map(([x, list]) => ({ x, top: Math.min(...list.map((w) => w.y)), end: Math.max(...list.map((w) => w.y)) })).sort((a, b) => a.x - b.x);
const streets = columns.flatMap(({ x, top, end }, i) => {
  // The last column has nothing to its right but the cover, which begins further away than any name is long.
  const right = columns[i + 1]?.x ?? x + 130;
  return linesOf(first.filter((w) => w.x > x - 3 && w.x < right - 3 && w.y > top - 2 && w.y < end + 2)).map(([district, ...name]) => {
    // A long line of numbers can touch the district of the next column.
    const text = name.map((w) => w.text).join(" ").trim(), [, street, numbers] = text.match(/^(.*?)(?:\s+((?:ab )?\d.*))?$/);
    if (!DISTRICTS.includes(district.text) || !street) throw new Error(`This line of the list of streets can't be read: ${[district, ...name].map((w) => w.text).join(" ")}`);
    return [district.text, street, ...(numbers ? [numbers.replace(/\s*([-,])\s*/g, "$1")] : [])];
  });
});

// The second page: a line for each day, with up to two fields. The color of a field says which bin it is, so it is looked up in a picture of the page.
const folder = mkdtempSync(join(tmpdir(), "muell-"));
tool("pdftoppm", "-r", String(DOTS), "-f", "2", "-l", "2", "-png", "-singlefile", pdf, join(folder, "seite"));
const { data, info } = await sharp(join(folder, "seite.png")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
rmSync(folder, { recursive: true });
const colorAt = (x, y) => { const i = (Math.round((y * DOTS) / 72) * info.width + Math.round((x * DOTS) / 72)) * 3; return [...data.subarray(i, i + 3)]; };
const binAt = (x, y) => {
  const c = colorAt(x, y), [bin, off] = Object.entries(PRINTED).map(([id, printed]) => [id, Math.hypot(...printed.map((v, k) => v - c[k]))]).sort((a, b) => a[1] - b[1])[0];
  return off < 40 ? bin : null;
};
const second = wordsOf("2"), MONTHS = ["JANUAR", "FEBRUAR", "MÄRZ", "APRIL", "MAI", "JUNI", "JULI", "AUGUST", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DEZEMBER"], WEEK = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const year = Number(second.find((w) => /^20\d\d$/.test(w.text)).text), days = {}, toxic = [];
const heads = MONTHS.map((name, month) => ({ month, ...second.find((w) => w.text === name) }));
for (const day of second.filter((w) => WEEK.includes(w.text))) {
  const number = second.find((w) => /^\d\d?$/.test(w.text) && Math.abs(w.y - day.y) < 2 && w.right < day.x + 1 && day.x - w.right < 12);
  if (!number) continue;
  // A month has two columns below its name. It is the lowest name above, in the pair of columns that this line is in.
  const head = heads.filter((h) => h.y < day.y && day.x - h.x > -5 && day.x - h.x < 200).sort((a, b) => b.y - a.y)[0], date = new Date(Date.UTC(year, head.month, Number(number.text)));
  if (WEEK[date.getUTCDay()] !== day.text) throw new Error(`${number.text}. ${MONTHS[head.month]} isn't a ${day.text}. The page was read in a wrong way.`);
  const key = date.toISOString().slice(0, 10), fields = second.filter((w) => Math.abs((w.y + w.bottom) / 2 - (day.y + day.bottom) / 2) < 4 && w.x > day.right && w.x < day.x + 112);
  for (const f of fields) {
    if (/^Schad/.test(f.text)) { toxic.push(key); continue; }
    const districts = f.text.split(",");
    if (!districts.every((d) => DISTRICTS.includes(d))) continue;
    const bin = binAt(f.right + 0.8, (f.y + f.bottom) / 2);
    if (!bin) throw new Error(`The field ${f.text} on ${key} has a color that no bin has: ${colorAt(f.right + 0.8, (f.y + f.bottom) / 2)}`);
    days[key] = { ...days[key], [bin]: [...(days[key]?.[bin] ?? []), ...districts] };
  }
}
const sorted = Object.fromEntries(Object.entries(days).sort(([a], [b]) => (a < b ? -1 : 1)));
writeFileSync(join(here, "muell-kalender.json"), `{\n"year": ${year}, "source": ${JSON.stringify(source)}, "read": ${JSON.stringify(read)},\n"toxic": ${JSON.stringify([...new Set(toxic)].sort())},\n"streets": [\n${streets.sort((a, b) => a[1].localeCompare(b[1], "de") || (a[2] ?? "").localeCompare(b[2] ?? "")).map((s) => JSON.stringify(s)).join(",\n")}\n],\n"days": {\n${Object.entries(sorted).map(([d, b]) => `${JSON.stringify(d)}: ${JSON.stringify(b)}`).join(",\n")}\n}\n}\n`);
console.log(`${streets.length} streets in ${new Set(streets.map(([d]) => d)).size} districts, and ${Object.keys(sorted).length} days in ${year}.`);
