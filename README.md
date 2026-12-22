# Skills

Reusable [Agent Skills (`SKILL.md`)](https://skills.sh) for **Claude Code**, **Codex**, **Antigravity CLI**, and other coding agents.

## Included skills

| Skill | What it does |
| :--- | :--- |
| [`tackle`](skills/tackle/) | Explicit-invocation (`/tackle`, `$tackle`, or `/mykmelez:tackle` via native plugin) workflow that takes any issue, error alert, chat thread, design link, spec, or task description end-to-end — from skeptical intake and premise verification through a feature branch in the current checkout or a linked worktree, root-cause design, vertical-slice tests, pull request creation, CI/review shepherding, and a plain-English merge report. |
| [`cross-review`](skills/cross-review/) | Consults locally installed peer coding-agent CLIs (`codex`, `claude`, `agy`) in non-mutating mode — sending the prompt and inspected file/diff scope to that CLI's model provider — for an independent frontier perspective on designs, bug diagnoses, plans, or code changes. |

### [`tackle`](skills/tackle/)

- **Exhaustive, skeptical intake from any context:** Accepts a tracker issue (Linear, GitHub Issues, Jira), an error alert (e.g., Sentry), a chat thread (e.g., Slack), a design frame (e.g., Figma), a spec doc, a plain-English prompt, or the preceding conversation — reading linked artifacts and repository instructions (`AGENTS.md` / `CLAUDE.md` / `CONTRIBUTING.md`) and verifying the problem statement and any suggested fix in code, git history, and runtime data before branching.
- **Explicit invocation & crisp pause boundaries:** Fires only when explicitly invoked (`/tackle` or `$tackle` via `skills` CLI / symlinks, or `/mykmelez:tackle` when installed as a Claude Code or Antigravity plugin) so casual conversation never triggers branch/PR side effects, then proceeds autonomously without confirmation checkpoints — pausing only on real product/UX tradeoffs, design contradictions, workspace conflicts, external access blockers, or the final merge/close boundary.
- **Optional worktrees:** By default, Tackle uses a feature branch in the current clean checkout. It reuses an existing workspace for the task and follows your instructions and project conventions. A separate worktree can protect unrelated edits or another active session. To stay in one checkout, say “Use this checkout only” in your request or standing instructions. If that would put existing work at risk, Tackle pauses.
- **Root-cause design & vertical-slice testing:** Consults official docs, avoids dead-weight shims, keeps an untracked scope-anchor plan, pairs each behavior slice with tests at the lightest seam that proves observable behavior, runs `cross-review` on subtle plans/diffs when installed and external-model review is permitted (and [`diagnosing-bugs`](https://github.com/mattpocock/skills) from `mattpocock/skills` when installed), and keeps review decisions in the plan so a fresh reviewer can assess the whole solution against the original goal as fixes accumulate.
- **Autonomous PR shepherding & plain-English handoff:** Uses its built-in [GitHub PR & review workflow](skills/tackle/references/github-pr-workflow.md) or delegates individual phases to supported repository-specific PR skills. It verifies review findings, weighs fixes against their impact on recovery and added complexity, runs mechanical checks, verifies what users would experience if the change deployed now, and stops at the merge boundary with a five-part plain-English report.

Stays tracker- and stack-agnostic by discovering repository-specific conventions from each target project's `AGENTS.md` / `CLAUDE.md` / `CONTRIBUTING.md`.

### [`cross-review`](skills/cross-review/)

- Invokes one or both peer coding-agent CLIs (**OpenAI Codex CLI**, **Claude Code**, **Google Antigravity CLI**) in non-interactive, non-mutating mode — skipping whichever CLI is running your current session.
- Sends the prompt, referenced files, and diff scope to the peer CLI's configured model provider (disclosing the provider/route before calling and honoring any repository or organization policy on external model providers).
- Uses an OS-level read-only sandbox for `codex` (`-s read-only`), disables file-editing tools plus a read-only system prompt for `claude` (with a zero-shell `--tools "Read,Grep,Glob"` option when shell access isn't needed), and runs `agy` in `--mode plan` — verifying returned hypotheses against the codebase and tests before adopting them.

## Install

Pick either a **native plugin** (installs all skills in this repository under the `mykmelez:` plugin namespace) or the **`skills` CLI** (cherry-pick individual skills as top-level `/tackle` and `/cross-review` copies). Avoid installing both for the same agent, which loads each skill twice.

### Option 1: Native plugin

*(Exposes `/mykmelez:tackle` and `/mykmelez:cross-review` in Claude Code and Antigravity, and `$tackle` / `$cross-review` in Codex.)*

**Claude Code** (2.1.275+):

```bash
claude plugin install mykmelez --marketplace mykmelez/skills
```

Or inside an interactive Claude Code session:

```text
/plugin install mykmelez --marketplace mykmelez/skills
```

*(Claude Code turns auto-update off by default for third-party marketplaces; run `/plugin` → **Marketplaces** → `mykmelez` to turn auto-update on, or update manually.)*

**Codex:**

```bash
codex plugin marketplace add mykmelez/skills
codex plugin add mykmelez@mykmelez
```

**Antigravity CLI:**

```bash
agy plugin install https://github.com/mykmelez/skills
```

### Option 2: `skills` CLI (per-skill selection)

*(Exposes `/tackle` and `/cross-review` directly without a plugin prefix.)*

```bash
# Install a single skill (add -g to install globally across projects):
npx skills add mykmelez/skills --skill tackle
npx skills add mykmelez/skills --skill cross-review

# List all available skills in this repository:
npx skills add mykmelez/skills --list

# Pull updates later:
npx skills update
```

### Local clone / symlink development

```bash
mkdir -p ~/.agents/skills ~/.claude/skills

# Codex / shared ~/.agents/skills:
ln -s /absolute/path/to/skills/skills/tackle ~/.agents/skills/tackle
ln -s /absolute/path/to/skills/skills/cross-review ~/.agents/skills/cross-review

# Claude Code:
ln -s ~/.agents/skills/tackle ~/.claude/skills/tackle
ln -s ~/.agents/skills/cross-review ~/.claude/skills/cross-review
```

For **Antigravity CLI**, register the `skills/` directory with an **absolute path** (Antigravity does not expand `~` inside discovery manifests) in `~/.gemini/config/skills.json`:

```json
{
  "entries": [
    { "path": "/absolute/path/to/skills/skills" }
  ]
}
```

## Contributing

- **Pull requests (agents only):** This repository only accepts changes written by coding agents — not hand-written pull requests from humans. Both human-prompted sessions and fully autonomous open-source contribution agents are welcome, and incoming pull requests are reviewed by agents as well. Have your agent read and follow [`AGENTS.md`](AGENTS.md) (see [`CONTRIBUTING.md`](CONTRIBUTING.md)).
- **Issues (humans and agents):** Bug reports, rough edges, and skill ideas are welcome in GitHub Issues from both humans and agents.
