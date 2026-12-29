// Fetches what is too large for git, the tiles of the sharp ground and of the old maps and photos, from the page into .cache/,
// where `prepare.mjs` looks for them. So a computer without them, such as the ones of GitHub's checks, can build the page too.
//   node eigene-seite/kacheln.mjs
// kacheln.json says which tiles belong to this version, and which pages may have them. The public page has only its newest ones, so the
// address of one upload, which stays the same, comes after it. Tiles that are there already stay as they are.
import { readFileSync, rmSync } from "node:fs";
import { basename } from "node:path";
import { inTurn, save, savedIn } from "../packages/opencities/src/builder/sharp-ground.mjs";

const { pages, ...wanted } = JSON.parse(readFileSync(new URL("kacheln.json", import.meta.url), "utf8")), PLACE = ["de", "oelde"], AT_ONCE = 32;

/** One file of the page. Right after an upload some are missing for a few minutes, so it asks a few times. */
async function get(url, tries = 4) {
  for (let i = 1; ; i++) {
    const answer = await fetch(url).then(async (r) => ({ status: r.status, bytes: r.ok && Buffer.from(await r.arrayBuffer()) })).catch((error) => ({ status: error.cause?.code ?? error.message }));
    if (answer.bytes) return answer.bytes;
    if (i === tries) throw new Error(`${url} can't be fetched: ${answer.status}`);
    await new Promise((done) => setTimeout(done, 1000 * i ** 2));
  }
}
const read = async (url) => JSON.parse(await get(url));
/** What is in a folder. The ground lists it in one index, and the old maps in one for each year. */
const LISTS = {
  ground: async (from, { files }) => files,
  past: async (from, { years }) => (await Promise.all(years.map(async (year) => ["index.json", "whole.webp", "whole-small.webp", ...(await read(`${from}/${year}/index.json`)).files].map((name) => `${year}/${name}`)))).flat(),
};

for (const [kind, made] of Object.entries(wanted)) {
  const there = savedIn(kind, PLACE);
  if (there && basename(there) !== made) throw new Error(`${there} is there, but kacheln.json names ${made}. If yours are newer, write their name there. If not, delete the folder.`);
  if (there) { console.log(`${there} is there already.`); continue; }
  const files = new Map();
  let from, index;
  for (const page of pages) {
    from = `${page}/places/${PLACE.join("/")}/${kind}/${made}`;
    index = await read(`${from}/index.json`).catch((error) => console.log(error.message));
    if (index) break;
  }
  if (!index) throw new Error(`No page in kacheln.json has the tiles ${made}. Add the address of an upload that has them.`);
  // `save` adds the ending of the files that have none.
  await inTurn(await LISTS[kind](from, index), AT_ONCE, async (name) => { files.set(name, await get(`${from}/${name.includes(".") ? name : `${name}.bin`}`)); });
  const into = save(kind, files, PLACE, index);
  // The folder is named after what is in it, so another name means that something is damaged or missing.
  if (basename(into) !== made) { rmSync(into, { recursive: true }); throw new Error(`What came from ${from} is damaged or incomplete`); }
  console.log(`${files.size} files are in ${into}`);
}
