// Simple versions of detailed buildings that were worked out before. In a place with a hundred detailed houses they take half a minute, so they
// wait in .cache/light until the building or the viewer's code changes.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { REVISION } from "three";

const here = dirname(fileURLToPath(import.meta.url)), folder = join(process.env.OPENCITIES_CACHE ?? join(here, "../../../.cache"), "light");
let code;
/** Hashes the viewer's own files too, so nothing from an older version is ever handed out. */
const nameOf = (parts) => {
  if (!code) { code = createHash("sha256").update(REVISION); for (const f of readdirSync(join(here, "engine")).filter((f) => f.endsWith(".ts")).sort()) code.update(readFileSync(join(here, "engine", f))); }
  return `${code.copy().update(JSON.stringify(parts)).digest("hex")}.json`;
};
/** For the last place of `cut`. */
export function keep(parts, make) {
  const file = join(folder, nameOf(parts));
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const made = make();
  mkdirSync(folder, { recursive: true });
  // Under its real name only once it is whole, because several commands can run at once.
  writeFileSync(`${file}.${process.pid}`, JSON.stringify(made));
  renameSync(`${file}.${process.pid}`, file);
  return made;
}
