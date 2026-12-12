# Agent Instructions

- All pull requests to this repository are authored and reviewed by agents (human-prompted or fully autonomous; hand-written human PRs are not accepted). State the problem, root-cause rationale, and verification results clearly in the PR body so reviewing agents can evaluate the change directly.
- Place each shareable skill directly at `skills/<skill-name>/SKILL.md` (with optional `references/`, `scripts/`, `assets/`, and `agents/openai.yaml` inside its folder). Keep `skills/` flat without category subfolders or internal symlinks so the `skills` CLI, Claude Code, Codex, and Antigravity all load the same tree directly.
- Keep every `SKILL.md` portable across repositories, languages, issue trackers (Linear, GitHub Issues, Jira), and agent harnesses (Claude Code, Codex, Antigravity CLI). Target-repository setup scripts, design linters, test tiers, codegen commands, commit trailers, and non-CI live checks belong in each target repository's `AGENTS.md`, not here.
- Write positive, principle-based instructions with brief rationales rather than rigid word-count caps, literal phrase blacklists, or rules tailored to one session's transcript.
- Bump `"version"` identically in both `.claude-plugin/plugin.json` and `.antigravity-plugin/plugin.json` whenever committing changes under `skills/` or plugin manifests that plugin subscribers should receive — Claude Code and Codex skip updates when `"version"` is unchanged.
- Verify manifest and skill packaging with `npm ci` (once per checkout), `node scripts/validate.mjs`, `node --test "scripts/*.test.mjs"`, `claude plugin validate .`, `agy plugin validate .`, and `pnpm dlx skills add . --list` (both plugin validators warn that root `AGENTS.md` / `CLAUDE.md` are ignored by plugin loaders, which is expected — keep contributor instructions at the root rather than under `rules/` so they never ship into subscribers' sessions). Test meaningful behavior changes by running a fresh, context-free agent against `skills/<skill-name>/SKILL.md` on a realistic task rather than asserting strings or headings in `SKILL.md`.

## Code Review Rules

- Focus on real defects, regressions, cross-harness breakage (Claude Code, Codex, Antigravity CLI, `skills` CLI), security issues in CI or scripts, and violations of the repository rules above.
- Check that edits under `skills/` stay portable across repositories and harnesses, express principles positively instead of overfitting to one transcript, preserve explicit-only invocation parity between `SKILL.md` and `agents/openai.yaml`, and bump both plugin manifest versions identically.
- Skip style nitpicks, prose rewording preferences, and speculative safeguards whose added complexity or worse error recovery outweighs the failure they guard against.
- State the concrete failure path or broken contract behind each finding so the PR author can verify and resolve it in one pass.
