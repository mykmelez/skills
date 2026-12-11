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
  assertFails(result, /tab indentation is not valid YAML/);
});

test("a duplicate key fails because Codex ignores the whole file", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) => `${text}  allow_implicit_invocation: false\n`)
  );
  assertFails(result, /duplicate key policy\.allow_implicit_invocation/);
});

test("a duplicate nested key fails because Codex ignores the whole file", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) => text.replace("interface:\n", 'interface:\n  display_name: "Tackle"\n'))
  );
  assertFails(result, /duplicate key interface\.display_name/);
});

test("a # without a space before it is part of the value, not a comment", () => {
  const result = validateCopy(({ edit }) =>
    edit(tackleYaml, (text) => text.replace("allow_implicit_invocation: false", "allow_implicit_invocation: false#x"))
  );
  assertFails(result, /must be unquoted true or false \(got false#x\)/);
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
