---
name: tackle
description: >-
  Take any issue, error alert, chat thread, design link, spec, or task description end-to-end from
  skeptical context intake through an isolated worktree, verified implementation, pull request, and
  CI/review shepherding to merge-ready (or a verified findings report when no code change is
  warranted).
license: MIT
disable-model-invocation: true
---

# Tackle

Own a task, bug, feature, investigation, or ticket from full context intake to a merge-ready pull
request — or to a verified no-code-change report when code changes are unwarranted.

## Standing authorization, boundaries, and communication

Invoking `tackle` grants standing authorization for this task to create or reuse an isolated
worktree/branch, mark any linked tracker issue `In Progress`, file focused child or follow-up
issues when needed, run isolated dev/test/eval checks, push the feature branch, open the PR, and
push verified review-fix commits until the PR is merge-ready — proceeding without a tracker ticket
when none was supplied (unless repository instructions explicitly require every PR to have one).

Invoking `tackle` requests autonomous PR monitoring. Honor any explicit standing permission from
the user to dismiss settled bot reviews within its stated scope. Invoking the skill alone grants
no dismissal permission. Keep human reviews in place unless the user explicitly agrees to dismiss
that particular review. Follow any stricter repository rules.

Advance continuously without confirmation checkpoints (proceed directly past task restatements,
worktree setup, pushing, and PR creation). Pause for human input **only** when:

- **Product, scope, or high-regret architectural fork:** ask only when reasonable options differ in
  user experience, product scope, or risk — never ask whether to ship a regression versus doing more
  implementation work to fix it cleanly, and handle reversible housekeeping (like cross-linking
  related tickets) yourself. Keep the message focused on the open decisions (summarizing routine
  fixes you will handle yourself in a line or two at the end): state each separate question on its
  own, describe in plain product terms what a user experiences under each option, recommend one
  option, and state the concrete downside of your recommended option upfront.
- **Design conflict or review-first prototype:** a design frame/spec has an unmatched
  component/token, contradicts itself across frames, conflicts with design-system rules, or
  explicitly asks for an exploratory prototype before production wiring.
- **External blocker or shared-infrastructure write:** missing credentials or permissions, broken
  external infrastructure, or a change to shared staging/production state prevents proceeding
  safely (ask rather than settling for a degraded workaround or mutating shared state unapproved).
- **Review decisions:** ask when the evidence leaves you unsure how to handle a finding or when
  a remaining blocker requires permission you lack.
- **Hard boundary stops:** stop at the merge gate (leave merging to the human), and when a tracker
  issue is linked, wait for chat approval before closing, canceling, or posting a final conclusion
  to the tracker on a no-code-change outcome.

**Plain-language standard on every human stop** (forks, no-code-change exits, and ready-to-merge
reports): write for a teammate who has not read the ticket/thread or inspected the code. Introduce
every ticket, PR, product surface, or background job in a few plain words before naming an ID or
path, pair distinct product modes or engines with a brief plain gloss rather than vague substitutes
like "the default mode," and explain behavior in short cause-and-effect sentences — naming internal
code symbols, tables, or flags only when a human decision turns on them.

## 1. Exhaustive intake

1. **Read the task source(s) and repository instructions:**
   - Gather the full problem and goal from whatever context the user supplied — or from the
     preceding conversation and current branch/worktree name when `/tackle` is invoked without
     arguments:
     - **Tracker issue ID or URL** (Linear, GitHub Issues, Jira, etc.): fetch the full description
       and all comments via MCP or CLI (later comments override stale descriptions), and check
       issue hierarchy — when the ticket already tracks child issues, create a focused child issue
       under that parent for new implementation rather than attaching a PR directly to the umbrella;
       when it has a parent epic/umbrella, read the parent (and any linked coordination doc or
       release checklist) for surrounding constraints and exit criteria.
     - **Other context** (chat/Slack thread, Sentry/error-tracker alert, Figma/design URL, spec or
       plan file, PR/commit link, plain-English description, or earlier messages in the current
       session): read the referenced thread, error event, design frame, document, or conversation
       context in full, incorporating any extra steering from the user's prompt.
   - Read the repository's agent and contributor instructions (`AGENTS.md`, `CLAUDE.md`,
     `CONTRIBUTING.md`, coding/testing standards, and nested `AGENTS.md` / `CLAUDE.md` files along
     target paths) to discover project-specific setup, UI/design rules, test tiers, commit/trailer
     conventions, and CI gaps.
2. **Inspect every linked artifact** referenced in the prompt, conversation, or ticket via available
   MCPs or CLIs: design frames (e.g., Figma), error-tracker issues (e.g., Sentry), GitHub
   PRs/commits (`gh`), chat threads (e.g., Slack), and session/trace logs when cited.
3. **Verify premises in code, history, and runtime.** Treat the stated problem, causal claim, and
   any suggested fix (whether from a ticket, alert, thread, or prompt) as hypotheses to test against
   current code and data:
   - Check whether the problem is already resolved on the default branch, or whether an obsolete
     flag, warning, or UI surface being worked around should be removed instead.
   - Check whether a suggested implementation degrades the user experience or adds an architectural
     kludge where a cleaner root-cause fix (or doing nothing) serves the real goal — proceeding
     directly with the cleaner fix when user-visible behavior and scope stay the same, or pausing to
     recommend it when user experience, scope, or doing nothing differs.
   - When a "dead" or "unused" code premise still has live callers or persisted production user
     state, check git/PR/ticket history and live data to establish *why* before changing behavior;
     pause at the fork if removing or migrating it alters real users' experience ambiguously.

**No-code-change exit:** When investigation proves the problem is already fixed, rests on a false
premise, would cause worse regressions than it solves, or requires an external dashboard/ops action
rather than code, stop before branch/PR work. Present a concise plain-English report (outcome first,
verified cause, and — when a tracker issue is linked — the recommended tracker update, waiting for
approval before mutating or closing the ticket).

## 2. Silent workspace alignment

Once code changes are in scope:

1. Coin a short slug (`<ticket-id>` or `<ticket-id>-<1-3-keywords>` when a tracker issue ID exists,
   or `<1-3-keywords>` when working from non-ticket context) and inspect `pwd`, `git status`, and
   `git worktree list` (resolving the repository's default branch, typically `origin/main`):
   - Reuse an existing secondary worktree matching the ticket ID or task slug if one exists.
   - Inside an existing secondary worktree (`git rev-parse --git-dir` differs from
     `git rev-parse --git-common-dir`) still on the default branch or a detached ref, fetch
     `origin/<default-branch>` and create `<user>/<short-slug>` (or the repo's documented branch
     format, avoiding overly long tracker-generated branch names) from `origin/<default-branch>`
     with `--no-track`.
   - From the main checkout with no matching secondary worktree, create an isolated worktree using
     `<short-slug>`: use the repo's documented worktree script when present (honoring its prefix
     rules in `AGENTS.md`), `EnterWorktree` in Claude Code when appropriate, or `git worktree add`,
     and run all subsequent edits and commands inside that worktree.
2. Run any worktree setup, dependency sync, or provisioning readiness check documented in the
   repository's instructions before starting dev servers, cloud-backed checks, or browser work.
3. When a tracker issue is linked and still unstarted (e.g., `Triage`, `Backlog`, `Todo`, `Ready`),
   move it to `In Progress`.

## 3. Route by task shape and write a scope-anchor plan

Adapt the approach to the task:

- **Bug or regression:** Prove the full causal chain first (using `diagnosing-bugs` when available
  and the cause is non-obvious) and capture a failing reproduction or test before patching.
- **Visible UI or design handoff:** Follow any repo-specific design-system skills, token rules, and
  localization requirements documented in `AGENTS.md` / `CLAUDE.md` — reusing shared UI components
  and preserving existing route/query/state plumbing. Advance autonomously past routine sub-skill
  menus when the task/design specifies the change, stopping only on genuine design conflicts,
  cross-frame contradictions, or unmatched component mappings.
- **Investigation or spike:** Gather decisive runtime or code evidence first. Carry straight into
  implementation only when the evidence confirms a real problem worth fixing with an unambiguous
  design and the user/ticket did not ask to stop at findings (updating any linked issue description
  with a brief scope note). Pause with options when real tradeoffs remain, or take the Step 1 exit
  when the system already behaves reasonably or only optional tuning remains.

Design for the root cause before editing production files:

- **Consult current official docs (and upstream source when relevant)** before designing around an
  external framework, SDK, test runner, or model. Write prompt or model-instruction changes as
  general positive principles aligned with the model vendor's prompting guide rather than literal
  phrase blacklists or rules overfitted to one transcript. Skip backward-compatibility shims and
  migrations when no live users, open clients, or queued jobs depend on the old shape.
- **Weigh hot-row contention and dependency patches on their merits:** account for write frequency
  before adding writes to high-traffic database rows (which can trigger lock or transaction
  conflicts), and weigh fixing a third-party defect via package patch against extracting logic into
  a first-party module (factoring in rebase cost and test/typecheck coverage).
- **Verify clean boundaries (and any repo `CODING_STANDARDS.md`):** ensure the design (1) updates
  every sibling reader/writer of a changed contract and extracts shared logic instead of
  copy-pasting parallel surfaces, (2) derives validators/serializers from one authoritative schema,
  (3) bounds growing queries/lists and fences/idempotently retries async external effects, and
  (4) enforces write-access checks and revalidates persisted state on the server.

Write a concise **git-untracked scope-anchor plan** before editing production files:

- Write to a committed spec path only when the user or ticket explicitly requests one. Otherwise
  keep the plan untracked: use `.context/<short-slug>-plan.md` when `.context/` is gitignored
  (`git check-ignore -q .context/`), or `"$(git rev-parse --git-path info)/<short-slug>-plan.md"`
  when `.context/` is not gitignored (which resolves cleanly in both main checkouts and secondary
  worktrees where `.git` is a file) so `git status` stays clean.
- Record target files, entry symbols, the owning sibling test files and tiers to extend, the shape
  of each edit, and **every applicable repo-specific design/audit skill, codegen command, test
  rule, and non-CI live check from `AGENTS.md` / `CLAUDE.md`**.
- When the plan involves contested architecture, subtle concurrency/state, or costly-to-reverse
  schema/contract choices, run a non-mutating peer check via `cross-review` when installed and
  external-model review is permitted (or an independent peer subagent otherwise) before
  implementing.

## 4. Implement, audit, verify, and commit

1. **Build the root-cause fix cleanly within scope.** If verification shows the symptom still
   occurs or disproves a premise the fix relied on, stop and solve the real cause rather than
   shipping a partial change. Fold tiny, clearly correct adjacent fixes in the same area (such as
   stale copy, docs, or a one-line gap in files already touched) into the PR and note them in the
   summary, reserving follow-up tickets for separate problems that need their own design or risk
   review.
2. **Develop tests alongside code in vertical slices** (one behavior slice paired with its test at
   a time):
   - **Follow repo test placement and conventions:** extend the owning sibling test file rather
     than creating scattered duplicates or inline source-module test blocks (unless the repo uses
     inline tests), and honor documented exemptions such as throwaway prototype routes.
   - **Match test tier to the seam:** fast unit tests for pure logic; lightweight
     component/integration tests for rendering, state branches, and database logic (seeding minimal
     required fixtures); full browser/E2E tests only when real layout, focus/pointer mechanics, or
     routing is part of the contract.
   - **Assert observable behavior through public interfaces** against independent expected values,
     preferring real collaborators over internal mocks (mocking external services or heavy host
     boundaries when needed), ensuring new tests fail when the fix is reverted, and updating or
     deleting superseded tests in the same PR.
3. **Run repo-specific UI/design audits and codegen** recorded in your scope-anchor plan when
   applicable.
4. **Run proportional verification per repository instructions** (checking any host resource-load
   guard before heavy suites, and stopping any dev servers, tunnels, or isolated browser sessions
   when done). When the change alters external-provider behavior, real-time streaming pipelines, LLM
   prompts/evals, or transport/SDK packages underneath live connections that PR CI mocks or skips,
   run a targeted live pass against the real service locally. Check whether unexpected failures
   reproduce on `origin/<default-branch>` before chasing pre-existing noise.
5. **Check the diff and design before pushing:** on high-risk or architecturally subtle diffs
   (especially when no plan-level peer check ran or the implementation shifted significantly), run
   `cross-review` when installed and external-model review is permitted (or an independent peer
   subagent otherwise) before pushing. Whenever
   pre-push or PR review surfaces repeated race/interaction bugs in the new code or pushes you
   toward adding extra control channels, fallback paths, or state flags, pause patching one finding
   at a time and check *why*: decide whether the problem genuinely calls for that fallback or guard,
   or whether tangled responsibilities are causing the edge cases and a cleaner boundary eliminates
   the whole class (pausing at a fork only if redesigning mid-PR changes user-facing behavior or
   risk).
6. **Handle issue trailers and follow-ups cleanly:**
   - **When a tracker issue or error-tracker alert ID applies** (including Sentry short IDs even
     without a tracker ticket): use closing syntax (`Fixes: <ID>` or `Fixes #<num>` per repo
     convention) when this PR resolves the core problem, or non-closing `Refs:` syntax only on an
     intentional `[1/N]` slice. **When working from non-ticket context with no issue or error ID:**
     omit ticket prefixes and closing trailers cleanly without inventing placeholders.
   - When a worthwhile remaining bug or agreed next phase stays unshipped (not hypothetical future
     ideas), file a dedicated follow-up issue if an issue tracker is configured/accessible (recording
     observed problem, user impact, verified facts, explicit priority/backlog placement, and parent
     link when applicable) rather than leaving a mostly-fixed ticket open; if no tracker is
     available, surface the follow-up item in Section 5 of the final report.
7. **Commit cleanly:** follow any available commit skill (such as `git-commit`) or the repo's commit
   and trailer conventions in `AGENTS.md` / `CLAUDE.md` (including any error-tracker trailer
   formatting rules, omitting ticket prefixes when there is no ticket, and never amending or
   force-pushing pushed commits without explicit authorization).

## 5. Ship to merge-ready

Push the branch, open or reuse one pull request, and shepherd CI, preview checks, and review
feedback until the current head is mergeable, required checks pass, and every review thread is
settled:

- **Default standalone GitHub PR workflow:** read
  [`references/github-pr-workflow.md`](references/github-pr-workflow.md) and execute its
  create-or-reuse, four-surface feedback collection, shell-safe reply, GraphQL thread-resolution, CI
  rerun, and bounded-polling workflow until one clean pass completes on the current head SHA.
- **Repository-specific PR skills (when present in the target repository and supported by your
  current agent harness):** delegate each phase an installed repository skill covers — for example
  an end-to-end shipping skill (such as `ship-pr` when supported in your harness), or separate
  PR-creation and review-response skills (such as `create-pr` plus `monitor-pr` or
  `git-respond-to-review`, driving polling with native one-shot `schedule` timers when no
  harness-compatible monitor skill exists) — and fall back to
  [`references/github-pr-workflow.md`](references/github-pr-workflow.md) for any phase not covered
  by an installed skill. When working without a tracker ticket, proceed without creating a
  placeholder issue unless repository instructions require one.

During each review pass, use the scope-anchor plan and any repo review guidance (`REVIEW.md` or
companion skills).

- **Verify the finding.** Check every human and bot comment against current callers, safeguards
  and tests. Reply to out-of-scope or disproved claims with the evidence. Distinguish merge
  blockers from advisory suggestions, including those on an approved review.
- **Weigh the remedy separately.** For a reachable failure, compare how often it happens, who
  it affects and how users recover with and without the change. Consider new failure modes and
  the cumulative cost of persistent state and coordination across rounds. Apply Step 4.5 when
  repeated findings point to a design problem.
- **Fix material defects** even when raised as suggestions. If the proposed remedy makes recovery
  worse, find a better fix for the underlying regression, security risk or broken requirement.
  Add requested tests that catch realistic uncovered regressions. Cite existing coverage when
  declining redundant tests and favor behavior over wording or internal wiring.
- **Decline disproportionate safeguards.** If current behavior meets the requirements and the
  safeguard would cause greater harm or add more complexity than the benefit warrants, keep the
  current behavior. Acknowledge the failure and explain why the remaining risk is acceptable.
- **Settle bot findings, including blockers,** when the evidence supports a confident decision
  within scope. Keep unresolved findings open. Follow the repository's review workflow or the
  [standalone dismissal procedure](references/github-pr-workflow.md#3-verify-feedback-ship-fixes-reply-and-resolve-threads)
  when the repository has none.
- When the base branch advances and creates merge conflicts, verify new upstream commits haven't
  superseded this PR (pausing if so); otherwise merge `origin/<default-branch>` in, resolve
  conflicts, re-run proportional checks (syncing dependencies first if lockfiles/manifests
  changed), and push.

Before presenting the final report:

- **Run mechanical preview/browser/CLI checks yourself** (including any testable gap you would
  otherwise list as a post-merge risk), confirm any automated preview/E2E check actually exercised
  the changed path before counting its pass as coverage, and verify any bot warning or checkable
  production/telemetry doubt so you never pass unverified doubts to the human.

Stop at the merge boundary and present a concise five-part ready-to-merge report in plain everyday
English — scaled to the size of the change, grouping minor review items rather than narrating every
bot comment, test count, or touched file:

1. **What changed and why:** explain clearly what product feature or background job this touches,
   why it needed changing (for a bug, what went wrong; for a feature or cleanup, what was missing
   or awkward), and how it behaves now as a root-cause solution.
2. **Verification:** summarize key automated, live-service, and mechanical preview/UI checks run.
   Recommend a human check **only** when human perception is needed (visual/UX polish, interactive
   feel, or physical device behavior) — and include the **verified clickable URL or exact command**
   (confirming the target environment's required integrations and test data are live) plus plain
   steps verified against current UI labels in code or the browser.
3. **Review findings:** summarize substantive findings accepted vs. declined and why.
4. **Risks to watch after merge:** write `"None."` unless a realistic failure mode **cannot** be
   tested before merge — such as a cross-service deploy-order window, an external integration no
   test environment connects to, or first-time production traffic on a newly unblocked downstream
   path — in which case state concretely what could break for a user and why pre-merge testing
   could not cover it. Never pad this section with checks you could run pre-merge, generic "watch
   error logs" advice, test-environment trivia where nothing changed could fail, intended behavior
   changes (put in `1`), or pre-existing bugs (put in `5`).
5. **Follow-up items:** list any follow-up or deferred issues/items with a plain summary, priority,
   and backlog/triage placement when tracked (or `"None."`).
