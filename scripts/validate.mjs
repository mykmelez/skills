#!/usr/bin/env node

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const semverPattern = /^(\d+)\.(\d+)\.(\d+)$/;
const skillNamePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Length limits from the Agent Skills specification (https://agentskills.io/specification).
// Codex refuses to load a skill whose name exceeds 64 characters.
const maxSkillNameLength = 64;
const maxDescriptionLength = 1024;
const maxCompatibilityLength = 500;
const localLinkPattern = /\]\((?!https?:|#|mailto:)([^)\s]+)(?:\s+"[^"]*")?\)/g;

function readJson(relPath) {
  const fullPath = join(root, relPath);
  assert.ok(existsSync(fullPath), `Missing required file: ${relPath}`);
  return JSON.parse(readFileSync(fullPath, "utf8"));
}

function parseSemver(version, label) {
  const match = semverPattern.exec(version ?? "");
  assert.ok(match, `${label} version must be X.Y.Z semver (got ${JSON.stringify(version)})`);
  return match.slice(1).map(Number);
}

function compareSemver(a, b) {
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

function parseFrontmatter(text, relFile) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  assert.ok(match, `Missing YAML frontmatter in ${relFile}`);
  const lines = match[1].split(/\r?\n/);
  const fields = new Map();

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim() || line.startsWith(" ") || line.startsWith("\t")) continue;
    const colon = line.indexOf(":");
    if (colon <= 0) continue;
    const key = line.slice(0, colon).trim();
    let value = line.slice(colon + 1).trim();
    if (value === ">" || value === ">-" || value === "|" || value === "|-") {
      // Block scalars may contain blank lines between paragraphs; keep reading until the
      // next unindented line so the whole value is captured, not just its first paragraph.
      const block = [];
      while (i + 1 < lines.length && (/^[ \t]+/.test(lines[i + 1]) || !lines[i + 1].trim())) {
        i += 1;
        block.push(lines[i].trim());
      }
      value = block.join(value.startsWith("|") ? "\n" : " ").trim();
    } else {
      value = value.replace(/^["']|["']$/g, "");
    }
    assert.ok(!fields.has(key), `Duplicate frontmatter key ${JSON.stringify(key)} in ${relFile}`);
    fields.set(key, value);
  }
  return fields;
}

function checkFieldLength(fields, key, maxLength, relFile) {
  const value = fields.get(key);
  if (value === undefined) return;
  // Agents see the value with whitespace collapsed, so measure it that way.
  const length = [...value.split(/\s+/).join(" ").trim()].length;
  assert.ok(
    length <= maxLength,
    `Frontmatter ${key} in ${relFile} is ${length} characters; the Agent Skills spec allows at most ${maxLength}`
  );
}

function stripFencedCodeBlocks(markdown) {
  return markdown.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, "");
}

function checkMarkdownLinks(absFile) {
  const relFile = relative(root, absFile);
  const content = stripFencedCodeBlocks(readFileSync(absFile, "utf8"));
  for (const match of content.matchAll(localLinkPattern)) {
    const rawTarget = match[1].split("#")[0];
    if (!rawTarget) continue;
    const resolved = resolve(dirname(absFile), rawTarget);
    assert.ok(
      existsSync(resolved),
      `Broken relative link in ${relFile}: ${match[1]} -> ${relative(root, resolved)}`
    );
  }
}

function walkSkillDir(dir, inspectMarkdown = true) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = lstatSync(full);
    assert.ok(
      !stat.isSymbolicLink(),
      `Symlinks inside skills/ break plugin caching: ${relative(root, full)}`
    );
    if (stat.isDirectory()) {
      walkSkillDir(full, inspectMarkdown && entry !== "assets");
    } else if (inspectMarkdown && entry.toLowerCase().endsWith(".md")) {
      checkMarkdownLinks(full);
    }
  }
}

const rootLicensePath = join(root, "LICENSE");
assert.ok(existsSync(rootLicensePath), "Missing LICENSE at repository root");
const rootLicense = readFileSync(rootLicensePath, "utf8");
for (const rootDoc of ["README.md", "CONTRIBUTING.md", "AGENTS.md"]) {
  const docPath = join(root, rootDoc);
  assert.ok(existsSync(docPath), `Missing required file: ${rootDoc}`);
  checkMarkdownLinks(docPath);
}

const claudePlugin = readJson(".claude-plugin/plugin.json");
const claudeMarketplace = readJson(".claude-plugin/marketplace.json");
const agyPlugin = readJson(".antigravity-plugin/plugin.json");

const claudeSemver = parseSemver(claudePlugin.version, ".claude-plugin/plugin.json");
const agySemver = parseSemver(agyPlugin.version, ".antigravity-plugin/plugin.json");
assert.equal(
  claudePlugin.version,
  agyPlugin.version,
  ".claude-plugin/plugin.json and .antigravity-plugin/plugin.json versions differ"
);
assert.equal(claudePlugin.name, agyPlugin.name, "Plugin names differ across manifests");
assert.equal(claudePlugin.license, "MIT", ".claude-plugin/plugin.json must declare MIT license");
assert.equal(agyPlugin.license, "MIT", ".antigravity-plugin/plugin.json must declare MIT license");
assert.equal(claudePlugin.repository, agyPlugin.repository, "Plugin repository URLs differ");
assert.equal(claudePlugin.skills, "./skills/", '.claude-plugin/plugin.json must set skills to "./skills/"');

assert.equal(claudeMarketplace.plugins?.length, 1, "marketplace.json must expose one root plugin");
assert.equal(claudeMarketplace.plugins[0].name, claudePlugin.name, "marketplace plugin name mismatch");
assert.equal(claudeMarketplace.plugins[0].source, "./", 'marketplace plugin source must be "./"');

for (const [manifestName, iconField] of [
  [".claude-plugin/plugin.json", claudePlugin.icon],
  [".antigravity-plugin/plugin.json", agyPlugin.logo],
]) {
  if (iconField) {
    assert.ok(
      existsSync(resolve(root, iconField)),
      `${manifestName} references missing icon/logo: ${iconField}`
    );
  }
}

const skillsRoot = join(root, "skills");
assert.ok(existsSync(skillsRoot), "Missing skills/ directory");
const skillEntries = readdirSync(skillsRoot)
  .filter((name) => name !== ".DS_Store")
  .sort();
assert.ok(skillEntries.length > 0, "skills/ must contain at least one skill");

for (const skillDirName of skillEntries) {
  const skillDir = join(skillsRoot, skillDirName);
  const stat = lstatSync(skillDir);
  assert.ok(!stat.isSymbolicLink(), `Symlinked skill folder not allowed: skills/${skillDirName}`);
  assert.ok(stat.isDirectory(), `Unexpected non-directory in skills/: skills/${skillDirName}`);
  assert.match(skillDirName, skillNamePattern, `Invalid skill folder name: skills/${skillDirName}`);

  const skillFile = join(skillDir, "SKILL.md");
  assert.ok(existsSync(skillFile), `Missing SKILL.md in skills/${skillDirName}`);

  const skillLicense = join(skillDir, "LICENSE");
  assert.ok(existsSync(skillLicense), `Missing LICENSE copy in skills/${skillDirName}`);
  assert.equal(
    readFileSync(skillLicense, "utf8"),
    rootLicense,
    `skills/${skillDirName}/LICENSE must match root LICENSE`
  );

  const fields = parseFrontmatter(readFileSync(skillFile, "utf8"), `skills/${skillDirName}/SKILL.md`);
  assert.equal(
    fields.get("name"),
    skillDirName,
    `Frontmatter name ${JSON.stringify(fields.get("name"))} does not match folder skills/${skillDirName}`
  );
  assert.ok(
    (fields.get("description") ?? "").length > 0,
    `Empty frontmatter description in skills/${skillDirName}/SKILL.md`
  );
  const relSkillFile = `skills/${skillDirName}/SKILL.md`;
  checkFieldLength(fields, "name", maxSkillNameLength, relSkillFile);
  checkFieldLength(fields, "description", maxDescriptionLength, relSkillFile);
  checkFieldLength(fields, "compatibility", maxCompatibilityLength, relSkillFile);
  assert.equal(
    fields.get("license"),
    "MIT",
    `skills/${skillDirName}/SKILL.md must declare license: MIT in frontmatter`
  );

  walkSkillDir(skillDir);
}

const baseArgIndex = process.argv.indexOf("--base");
if (baseArgIndex !== -1) {
  const baseRef = process.argv[baseArgIndex + 1];
  assert.ok(baseRef, "Missing git ref after --base");
  const changedFiles = execFileSync("git", ["diff", "--name-only", `${baseRef}...HEAD`], {
    cwd: root,
    encoding: "utf8",
  })
    .split(/\r?\n/)
    .filter(Boolean);

  const touchesPublishedContent = changedFiles.some(
    (file) =>
      file.startsWith("skills/") ||
      file.startsWith(".claude-plugin/") ||
      file.startsWith(".antigravity-plugin/") ||
      file.startsWith("assets/")
  );

  if (touchesPublishedContent) {
    let basePluginRaw = null;
    try {
      basePluginRaw = execFileSync("git", ["show", `${baseRef}:.claude-plugin/plugin.json`], {
        cwd: root,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      });
    } catch {
      basePluginRaw = null;
    }

    if (basePluginRaw) {
      const basePlugin = JSON.parse(basePluginRaw);
      const baseSemver = parseSemver(basePlugin.version, `${baseRef}:.claude-plugin/plugin.json`);
      assert.ok(
        compareSemver(claudeSemver, baseSemver) > 0,
        `Changes touch skills or plugin manifests, so version (${claudePlugin.version}) must exceed ${baseRef} (${basePlugin.version})`
      );
    }
  }
}

console.log(
  `Validated ${skillEntries.length} skill(s) (${skillEntries.join(", ")}) at version ${claudePlugin.version}.`
);
