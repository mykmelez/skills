import assert from "node:assert/strict";
import { renameSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { validateCopy } from "./validate-test-helpers.mjs";

const crossReviewSkill = "skills/cross-review/SKILL.md";
const lastDescriptionLine = "on a design, root-cause diagnosis, plan, or code change is worth a 1–3 minute peer CLI call.";

function assertFails(result, pattern) {
  assert.notEqual(result.status, 0, result.output);
  assert.match(result.output, pattern);
}

test("the repository as committed passes", () => {
  const result = validateCopy();
  assert.equal(result.status, 0, result.output);
});

test("a description over 1024 characters fails", () => {
  const result = validateCopy(({ edit }) =>
    edit(crossReviewSkill, (text) => text.replace(lastDescriptionLine, `${lastDescriptionLine} ${"x".repeat(1100)}`))
  );
  assertFails(result, /Frontmatter description in skills\/cross-review\/SKILL\.md is \d+ characters; the Agent Skills spec allows at most 1024/);
});

test("a folded description keeps the paragraphs after a blank line", () => {
  const result = validateCopy(({ edit }) =>
    edit(crossReviewSkill, (text) =>
      text.replace(lastDescriptionLine, `${lastDescriptionLine}\n\n  ${"x".repeat(1100)}`)
    )
  );
  assertFails(result, /Frontmatter description in skills\/cross-review\/SKILL\.md is \d+ characters/);
});

test("a name over 64 characters fails", () => {
  const longName = "a".repeat(70);
  const result = validateCopy(({ root, edit }) => {
    renameSync(join(root, "skills/cross-review"), join(root, `skills/${longName}`));
    edit(`skills/${longName}/SKILL.md`, (text) => text.replace("name: cross-review", `name: ${longName}`));
    edit("README.md", (text) => text.replaceAll("skills/cross-review/", `skills/${longName}/`));
  });
  assertFails(result, /Frontmatter name in .* is 70 characters; the Agent Skills spec allows at most 64/);
});

test("a compatibility note over 500 characters fails", () => {
  const result = validateCopy(({ edit }) =>
    edit(crossReviewSkill, (text) => text.replace("license: MIT", `license: MIT\ncompatibility: ${"c".repeat(600)}`))
  );
  assertFails(result, /Frontmatter compatibility in skills\/cross-review\/SKILL\.md is 600 characters/);
});

test("a multi-line quoted description over 1024 characters fails", () => {
  const result = validateCopy(({ edit }) =>
    edit(crossReviewSkill, (text) =>
      text.replace(
        /description: >-[\s\S]*?(?=\nlicense:)/,
        `description: "First line\n  ${"x".repeat(1050)}"`
      )
    )
  );
  assertFails(result, /Frontmatter description in skills\/cross-review\/SKILL\.md is \d+ characters; the Agent Skills spec allows at most 1024/);
});

test("a folded description with an explicit indentation indicator is read in full", () => {
  const result = validateCopy(({ edit }) =>
    edit(crossReviewSkill, (text) =>
      text
        .replace("description: >-", "description: >2+")
        .replace(lastDescriptionLine, `${lastDescriptionLine}\n\n  ${"x".repeat(1100)}`)
    )
  );
  assertFails(result, /Frontmatter description in skills\/cross-review\/SKILL\.md is \d+ characters/);
});

test("invalid YAML syntax in SKILL.md frontmatter fails", () => {
  const result = validateCopy(({ edit }) =>
    edit(crossReviewSkill, (text) => text.replace("license: MIT", "license: MIT\n\tinvalid: true"))
  );
  assertFails(result, /Invalid YAML in skills\/cross-review\/SKILL\.md[\s\S]*Tabs are not allowed as indentation/);
});

test("a non-string frontmatter compatibility value fails", () => {
  const result = validateCopy(({ edit }) =>
    edit(crossReviewSkill, (text) => text.replace("license: MIT", "license: MIT\ncompatibility: 500"))
  );
  assertFails(result, /Frontmatter compatibility in skills\/cross-review\/SKILL\.md must be a string/);
});
