# Architecture

## The idea

The skills guide the work: size the request, design it, plan it, build it test-first, verify it, have it reviewed, and land it. The project's own tools judge the result: the commands in its AGENTS.md, its git hooks and one required CI gate. A skill is right when the projects that use it ship working, reviewed changes.

Projects differ, so the skills propose the checks that fit the project's stack (`skills/ci-quality-gates/references/result-checks.md`), and the project keeps them.

## The loop

```mermaid
flowchart TD
  R[request] --> U[using-skills: size the work]
  U -->|small change| D1[short design, user's yes]
  U -->|feature, subsystem, interface| B[brainstorming → task file → writing-plans]
  D1 --> T
  B --> E[executing-plans]
  E --> T[test-driven-development per task]
  T --> V[verification-before-completion: the project's Commands]
  V --> RV[requesting-code-review: reviewer agent, fresh context]
  RV -->|findings| T
  RV -->|Yes| G[git-workflow: commits on the work branch, PR]
  G --> P[the project: git hooks, CI gate, AI review in CI]
  P -->|red, review comments| RC[receiving-code-review, systematic-debugging]
  RC --> T
  P -->|green| H[a person approves and merges]
```

- **Who holds what.** The skills and the AGENTS.md block guide the agent at every step. The project's hooks and CI decide whether the result is good enough; a person approves and merges.
- **Evidence before claims.** "Done" means the project's Commands ran in this session and passed; CI on the pull request confirms it.
- **Review.** A reviewer agent with a fresh context reads the requirements, the diff and the project's review rulebook (`requesting-code-review`); an agent without subagents reviews in a separate pass. Findings are fixed test-first and re-reviewed, at most two rounds; then the user decides. In the project, AI review runs in CI and a person approves.

## Where the checks come from

At stack choice (`choosing-a-stack`), onboarding (`onboarding-existing-codebase`) and CI work (`ci-quality-gates`), the agent compares the project with `result-checks.md` and proposes what is missing, one item at a time: the Commands, one required CI gate, lint and format with complexity limits, rules for agent-written code, test hygiene, UI layout and accessibility checks, commit messages, secret scanning, git hooks through the stack's tool, ratchets for project risks, the task-file rule, and the agent manifest's size budget. In existing code each check starts as a ratchet so old code never blocks work. A check the user declines for the project goes into AGENTS.md `## Rules` as a `Not wanted:` line with its date and reason, and is not proposed again until the user asks or the reason stops holding.

## Standards and the review rulebook

A project's binding rules live in versioned RFCs (`rfc/NNNN-slug.md`: Draft, Accepted, Rejected or Superseded, with a `version` and a Changelog) and its values in `principles/` (writing-documentation). Reviews don't read that corpus: `review-rulebook` generates from it a compact rulebook, `CODE_REVIEW.md` with the rules for any change and an index of scope files in `code-review/`, each loaded only when a change activates it. An Accepted RFC's rules block; a Draft's and a principle's are suggestions. Every reviewer (the reviewer agent, the author's self-check before review, a review bot in CI) applies the rulebook of the base revision, so a branch never approves its own rule change; the new rulebook in such a branch is checked against its sources.

```mermaid
flowchart LR
  S[rfc/ and principles/] -->|review-rulebook regenerate| C[CODE_REVIEW.md + code-review/]
  C -->|from the base revision| RV[reviewer, author's self-check, CI review]
  C --> K[rulebook-check in the code gate]
  RV -->|a finding that should be a rule| D[Draft RFC]
  D --> S
```

The branch that changes an RFC regenerates the rulebook. `rulebook-check`, copied into the project, fails when the rulebook is broken, cites the wrong sources (a blocker without an Accepted RFC) or lags the RFCs the branch changed. Setup in an existing project brings its decision records, ADRs and written rules into Draft RFCs, so nothing blocks until the team accepts each RFC in a PR of its own, with the code fixes that make it true. The generator records what it leaves to a check in `CODE_REVIEW_CHECKS.md`, which reviewers don't load; `review-rulebook audit` re-proves those checks (a linter's resolved config, the required CI job) and sweeps existing code against the Accepted RFCs and living docs (README, AGENTS.md, `docs/`) against the code, one workspace × RFC or workspace × doc slice at a time, never changing the working tree, proposing at most three findings and keeping its place in `<git-common-dir>/jig/standards-audit.md`.

## Following an external reviewer

A project whose review is done by an external reviewer (a company's review bot, an AI review job in CI) declares it in AGENTS.md, in a `## Review` section: the reviewer's login, the name of its check, or both. After a push, the agent then runs `git-workflow`'s watcher instead of only watching CI. The watcher reads the PR or MR through the user's own `gh` or `glab` login, GitHub or GitLab, and wakes the agent with one event: failed checks, a conflict, changes requested, open review items, or the reviewer's approval of the current head. The agent fixes or replies (`receiving-code-review`), acknowledges the event and runs the watcher again; it stops at the approval and a person merges. Without a `## Review` section nothing changes.

```mermaid
flowchart LR
  P[push] --> W[pr-watch.mts: reads CI and review]
  W -->|checks_failed, conflict| F[fix, push]
  W -->|changes_requested, review_action_required| R[fix or reply]
  F --> W
  R --> W
  W -->|approved| H[report, a person merges]
```

## Product docs

Besides the engineering docs in `docs/`, a project can keep docs for the people who use and support the product in `guide/` (`product-docs`): a public part for users and an internal part that support reads on top of it, five article types, several locales, and two sites built from them. The skill sets them up on request. From then on they are part of normal work: a feature names its articles in its design, the branch that changes a screen updates its article and its shots, and the project's CI (`guide-check`, the site builds, the scenarios) fails on a dead link, a missing image, a missing translation, or a screen that no longer matches its shot. Screenshots and videos come from the project's BDD or end-to-end scenarios tagged `@doc:<article>`: shots are committed and checked on every PR, videos with caption tracks are built with the site from the released commit.

## Packaging

| Part | Claude Code | Codex | Gemini CLI | Cursor | Kimi Code | Devin CLI | Others |
|---|---|---|---|---|---|---|---|
| Skills | plugin | plugin | extension | plugin | plugin (`jig:<skill>`) | plugin | `.agents/skills/` |
| Reviewer, implementer | plugin (`adapters/claude/agents`) | `.codex/agents` (copied) | extension (`agents/`) | plugin (`adapters/cursor/agents`) | Kimi's own `coder`, `explore`, `plan` | plugin (`agents/`) | OpenCode: `.opencode/agents` (copied) |
| Process at session start | bootstrap hook (`adapters/claude/hooks.json`) | the project's AGENTS.md | `GEMINI.md` imports `using-skills` and the Gemini tool map | bootstrap hook (`adapters/cursor/hooks.json`) and an always-on rule (`adapters/cursor/rules/jig.mdc`) | manifest `sessionStart.skill` | bootstrap hook (root `hooks.json`) | the project's AGENTS.md; OpenCode can add `using-skills` to `instructions` in `opencode.json` |

The session-start bootstrap (`adapters/bootstrap.mjs`) reads `skills/using-skills/SKILL.md` and prints it in the shape the agent reads: `claude` for Claude Code and Devin CLI, `cursor` for Cursor. It prints one context field only, because Claude Code reads both. It only adds that text. The Cursor rule repeats the AGENTS.md process block, because Cursor's session-start context doesn't always reach the model. The Devin hook assumes Devin runs plugin hooks from the plugin's folder, which its docs don't say; if not, the hook fails without blocking the session, and Devin still lists the `using-skills` description. Skills name actions, not tools; `skills/using-skills/references/` maps them to Codex and Gemini CLI tools, and Kimi's map is in its manifest. The plugin's other scripts run in projects, not as hooks: the document builder in `publishing-documents`; `guide-check` in `product-docs` and `rulebook-check` in `review-rulebook`, which a project copies into its CI as its own checks; and the PR/MR watcher in `git-workflow`, which the agent runs from the skill's folder after a push.

## Changing jig

Edit the skill, read it as the agent would (writing-skills), and try it on a real task in a real project: the result there is how a change to jig is judged.
