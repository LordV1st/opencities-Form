import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

test("preparing a place that doesn't exist deletes nothing", (t) => {
  // It runs on a copy of the script with a small folder of its own, so a mistake can't harm the real one.
  const root = join(dirname(fileURLToPath(import.meta.url)), "../.."), own = mkdtempSync(join(tmpdir(), "prepare-")), kept = join(own, "site/public/places/de/oelde/scene.json");
  t.after(() => rmSync(own, { recursive: true, force: true }));
  cpSync(join(root, "site/scripts"), join(own, "site/scripts"), { recursive: true, filter: (f) => !f.includes("/art") });
  for (const f of ["packages", "node_modules", "examples"]) symlinkSync(join(root, f), join(own, f));
  mkdirSync(join(own, "places/de/oelde"), { recursive: true });
  mkdirSync(dirname(kept), { recursive: true });
  writeFileSync(kept, "{}"); writeFileSync(join(own, "site/public/places/regions.json"), "[]");
  for (const slip of ["de", "..", "de/oelde/", "de/nowhere"]) {
    const { status, stderr } = spawnSync(process.execPath, [join(own, "site/scripts/prepare.mjs"), slip], { encoding: "utf8" });
    assert.notEqual(status, 0); assert.match(stderr, /There is no place called/); assert.ok(existsSync(kept), `"${slip}" deleted the places`);
  }
});
