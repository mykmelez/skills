import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { validateCopy } from "./validate-test-helpers.mjs";

const tackleYaml = "skills/tackle/agents/openai.yaml";
const tackleSkill = "skills/tackle/SKILL.md";
const crossReviewYaml = "skills/cross-review/agents/openai.yaml";

function assertFails(result, pattern) {
  assert.notEqual(result.status, 0, result.output);
  assert.match(result.output, pattern);
}

test("the repository as committed passes", () => {
  const result = validateCopy();
  assert.equal(result.status, 0, result.output);
});

test("a trailing comment on the policy value is accepted", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) =>
      text.replace("allow_implicit_invocation: false", "allow_implicit_invocation: false # explicit only")
    )
  );
  assert.equal(result.status, 0, result.output);
});

test("flow-style policy is read like block style", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) =>
      text.replace(/policy:\n\s+allow_implicit_invocation: false/, "policy: { allow_implicit_invocation: false }")
    )
  );
  assert.equal(result.status, 0, result.output);
});

test("keys may repeat across sequence items", () => {
  const result = validateCopy(({ edit }) =>
    edit(
      tackleYaml,
      (text) =>
        `${text}dependencies:\n  tools:\n    - type: "mcp"\n      value: "a"\n    - type: "mcp"\n      value: "b"\n`
    )
  );
  assert.equal(result.status, 0, result.output);
});

test("trailing whitespace after the value is accepted", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) => text.replace("allow_implicit_invocation: false", "allow_implicit_invocation: false  "))
  );
  assert.equal(result.status, 0, result.output);
});

test("quoted keys are read like plain keys", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) =>
      text.replace("policy:", '"policy":').replace("allow_implicit_invocation:", "'allow_implicit_invocation':")
    )
  );
  assert.equal(result.status, 0, result.output);
});

test("lines inside a block scalar are not read as keys", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) =>
      text.replace(/  default_prompt: .*\n/, "  default_prompt: |\n    Note: first\n    Note: second\n")
    )
  );
  assert.equal(result.status, 0, result.output);
});

test("a quoted boolean fails because Codex ignores the whole file", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) => text.replace("allow_implicit_invocation: false", 'allow_implicit_invocation: "false"'))
  );
  assertFails(result, /must be unquoted true or false/);
});

test("tab indentation fails because Codex ignores the whole file", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) => text.replace(/\n\s+allow_implicit_invocation/, "\n\tallow_implicit_invocation"))
  );
  assertFails(result, /Invalid YAML in skills\/tackle\/agents\/openai\.yaml[\s\S]*Tabs are not allowed as indentation/);
});

test("a duplicate key fails because Codex ignores the whole file", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) => `${text}  allow_implicit_invocation: false\n`)
  );
  assertFails(result, /Invalid YAML in skills\/tackle\/agents\/openai\.yaml[\s\S]*Map keys must be unique[\s\S]*allow_implicit_invocation/);
});

test("a duplicate nested key fails because Codex ignores the whole file", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) => text.replace("interface:\n", 'interface:\n  display_name: "Tackle"\n'))
  );
  assertFails(result, /Invalid YAML in skills\/tackle\/agents\/openai\.yaml[\s\S]*Map keys must be unique[\s\S]*display_name/);
});

test("a # without a space before it is part of the value, not a comment", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) => text.replace("allow_implicit_invocation: false", "allow_implicit_invocation: false#x"))
  );
  assertFails(result, /must be unquoted true or false \(got "false#x"\)/);
});

test("a misspelled top-level key fails because Codex ignores it", () => {
  const result = validateCopy(({ edit }) => edit(tackleYaml, (text) => text.replace("policy:", "polcy:")));
  assertFails(result, /Unknown top-level key "polcy"/);
});

test("an explicit-only skill without a policy block fails", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) => text.replace(/policy:\n\s+allow_implicit_invocation: false\n/, ""))
  );
  assertFails(result, /must set policy\.allow_implicit_invocation: false to keep the skill explicit-only in Codex/);
});

test("an explicit-only skill needs the Codex policy", () => {
  const result = validateCopy(({ root }) => rmSync(join(root, tackleYaml)));
  assertFails(result, /must set policy\.allow_implicit_invocation: false to keep the skill explicit-only in Codex/);
});

test("a Codex explicit-only skill needs the Claude Code flag", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleSkill, (text) => text.replace("disable-model-invocation: true\n", ""))
  );
  assertFails(result, /must set disable-model-invocation: true to keep the skill explicit-only in Claude Code/);
});

test("a flow-style Codex policy without the Claude Code flag fails", () => {
  const result = validateCopy(({ edit }) =>
    edit(crossReviewYaml, (text) => `${text}policy: { allow_implicit_invocation: false }\n`)
  );
  assertFails(result, /explicit-only in Claude Code/);
});

test("a multi-line flow-style policy is parsed like block style", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) =>
      text.replace(
        /policy:\n\s+allow_implicit_invocation: false/,
        "policy: {\n  allow_implicit_invocation: false,\n}"
      )
    )
  );
  assert.equal(result.status, 0, result.output);
});

test("YAML anchors and aliases in agents/openai.yaml are resolved", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) =>
      text
        .replace('display_name: "Tackle"', 'display_name: &name "Tackle"')
        .replace(/short_description: .*/, "short_description: *name")
    )
  );
  assert.equal(result.status, 0, result.output);
});

test("a quoted disable-model-invocation in SKILL.md fails", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleSkill, (text) => text.replace("disable-model-invocation: true", 'disable-model-invocation: "true"'))
  );
  assertFails(result, /disable-model-invocation must be unquoted true or false/);
});

test("a non-mapping policy value in agents/openai.yaml fails", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) => text.replace(/policy:\n\s+allow_implicit_invocation: false/, "policy: false"))
  );
  assertFails(result, /policy must be a YAML mapping/);
});

test("a non-mapping top-level agents/openai.yaml fails", () => {
  const result = validateCopy(({ edit }) => edit(crossReviewYaml, () => "- unexpected-list\n"));
  assertFails(result, /Expected a YAML mapping at top level in skills\/cross-review\/agents\/openai\.yaml/);
});

test("a YAML 1.1 directive does not turn `no` into boolean false", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, () => "%YAML 1.1\n---\npolicy: { allow_implicit_invocation: no }\n")
  );
  assertFails(result, /must be unquoted true or false \(got "no"\)/);
});

test("an empty comments-only agents/openai.yaml is accepted for an implicit skill", () => {
  const result = validateCopy(({ edit }) => edit(crossReviewYaml, () => "# empty\n"));
  assert.equal(result.status, 0, result.output);
});

test("a literal null root in agents/openai.yaml fails", () => {
  const result = validateCopy(({ edit }) => edit(crossReviewYaml, () => "null\n"));
  assertFails(result, /Expected a YAML mapping at top level in skills\/cross-review\/agents\/openai\.yaml/);
});

test("a present null or empty policy value in agents/openai.yaml fails", () => {
  for (const snippet of ["policy: null\n", "policy:\n"]) {
    const result = validateCopy(({ edit }) => edit(crossReviewYaml, (text) => `${text}${snippet}`));
    assertFails(result, /policy must be a YAML mapping/);
  }
});
