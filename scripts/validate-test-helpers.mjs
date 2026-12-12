import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const gitDir = join(repoRoot, ".git");
const nodeModulesDir = join(repoRoot, "node_modules");

// Runs scripts/validate.mjs against a throwaway copy of this repository after
// `mutate` changes the copy, so each case exercises the real validator end to end.
// `mutate` receives the copy's `root` and an `edit(relPath, transform)` shortcut.
export function validateCopy(mutate = () => {}) {
  const copy = mkdtempSync(join(tmpdir(), "skills-validate-"));
  try {
    cpSync(repoRoot, copy, {
      recursive: true,
      filter: (src) =>
        src !== gitDir &&
        !src.startsWith(gitDir + sep) &&
        src !== nodeModulesDir &&
        !src.startsWith(nodeModulesDir + sep),
    });
    if (existsSync(nodeModulesDir)) {
      symlinkSync(nodeModulesDir, join(copy, "node_modules"), "junction");
    }
    mutate({
      root: copy,
      edit(relPath, transform) {
        const fullPath = join(copy, relPath);
        writeFileSync(fullPath, transform(readFileSync(fullPath, "utf8")));
      },
    });
    const result = spawnSync(process.execPath, [join(copy, "scripts", "validate.mjs")], {
      encoding: "utf8",
    });
    return { status: result.status, output: `${result.stdout}${result.stderr}` };
  } finally {
    try {
      rmSync(copy, { recursive: true, force: true });
    } catch (error) {
      // Report the leftover copy without hiding the test's own result or error.
      console.warn(`Could not remove ${copy}: ${error.message}`);
    }
  }
}
