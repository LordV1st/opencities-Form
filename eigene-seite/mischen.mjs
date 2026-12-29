// Merges another branch into this one, with fewer conflicts than git alone: mergiraf knows where a function or a list begins and ends,
// so two threads can add something in the same place. Then it runs the quick checks, because what it puts together may still be wrong.
//   node eigene-seite/mischen.mjs origin/claude/project-thread-yqdv6o
// It never commits. After solving by hand what is left, run `node eigene-seite/schnell.mjs` and commit.
// The first time, it builds mergiraf into .cache/mergiraf, which takes a minute and needs Rust. MERGIRAF names a program that is there already.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const VERSION = "0.20.0", KINDS = ["*.js", "*.mjs", "*.ts", "*.tsx", "*.html", "package.json", "place.json"];
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), own = join(root, ".cache/mergiraf"), other = process.argv[2];
const fail = (text) => { console.error(text); process.exit(1); };
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 2 ** 26 }).trim(), lines = (text) => text.split("\n").filter(Boolean);
/** Whether a command ran and went well. One that isn't there has no status at all. */
const passes = (command, args, stdio = "ignore") => spawnSync(command, args, { cwd: root, stdio }).status === 0;
const merging = () => passes("git", ["rev-parse", "--verify", "--quiet", "MERGE_HEAD"]), has = (one, all) => passes("git", ["merge-base", "--is-ancestor", all, one]);

if (!other) fail("Say what to merge: node eigene-seite/mischen.mjs origin/claude/project-thread-yqdv6o");
if (!passes("git", ["rev-parse", "--verify", "--quiet", `${other}^{commit}`])) fail(`There is no ${other}. Fetch it first, with git fetch origin.`);
if (merging()) fail("A merge is under way already. Finish it, or give it up with git merge --abort.");
if (git("status", "--porcelain", "--untracked-files=no")) fail("Commit your own changes first, so that they can't get lost in the merge.");
if (has("HEAD", other)) fail(`This branch has everything of ${other} already.`);
if (has(other, "HEAD")) { git("merge", "--ff-only", other); console.log(`This branch had nothing of its own, so it is now the same as ${other}.`); process.exit(); }

const programs = [process.env.MERGIRAF, "mergiraf", join(own, "bin/mergiraf")].filter(Boolean);
// An older one doesn't know the option that view.ts needs. Git would then keep only our side of a file, without a word.
let mergiraf = programs.find((program) => spawnSync(program, ["merge", "--help"], { encoding: "utf8" }).stdout?.includes("--allow-parse-errors"));
if (!mergiraf) {
  console.log(`Building mergiraf ${VERSION}, which takes a minute …`);
  if (!passes("cargo", ["install", "mergiraf", "--version", VERSION, "--locked", "--quiet", "--root", own], "inherit")) fail("mergiraf can't be built. Install Rust from https://rustup.rs, or mergiraf itself, as https://mergiraf.org/installation.html says.");
  mergiraf = programs.at(-1);
}
mkdirSync(own, { recursive: true });
writeFileSync(join(own, "attributes"), KINDS.map((kind) => `${kind} merge=mergiraf\n`).join(""));

/** What git alone would leave open. */
const alone = lines(spawnSync("git", ["merge-tree", "--write-tree", "--name-only", "--no-messages", "HEAD", other], { cwd: root, encoding: "utf8" }).stdout).slice(1);
// view.ts holds something that mergiraf's reader of TypeScript doesn't know. Without the option it would give up on the whole file.
spawnSync("git", ["-c", `core.attributesFile=${join(own, "attributes")}`, "-c", `merge.mergiraf.driver='${mergiraf}' merge --git --allow-parse-errors=true %O %A %B -s %S -x %X -y %Y -p %P -l %L`,
  "merge", "--no-commit", other], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
if (!merging()) fail("Nothing was merged. Git says why above.");

const open = lines(git("diff", "--name-only", "--diff-filter=U")), solved = alone.filter((name) => !open.includes(name));
if (solved.length) console.log(`mergiraf solved the conflicts in these files. Read them again, because it knows the language and not what was meant:\n${solved.map((name) => `  ${name}`).join("\n")}\nAfter the commit, git show --remerge-diff shows what it did.`);
if (open.length) fail(`Solve these by hand, then run node eigene-seite/schnell.mjs and commit:\n${open.map((name) => `  ${name}`).join("\n")}`);
if (lines(git("diff", "--cached", "--name-only")).includes("package-lock.json") && !passes("npm", ["ci"], "inherit")) fail("The new packages can't be installed. Run npm ci, then node eigene-seite/schnell.mjs, and commit.");
if (!passes(process.execPath, ["eigene-seite/schnell.mjs"], "inherit")) fail("Nothing is committed yet. Correct what failed, run node eigene-seite/schnell.mjs again and commit.");
console.log("Everything passes. Commit it now with git commit.");
