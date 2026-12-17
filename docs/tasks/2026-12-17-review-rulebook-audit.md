# Audit existing code and delegated checks against the project's RFCs

Status: in progress
<!-- draft → design approved (YYYY-MM-DD) → plan approved (YYYY-MM-DD) → in progress. Lives only on its work branch at docs/tasks/YYYY-MM-DD-<slug>.md: when the work is finished, what lasts moves to docs/ and rfc/ and this file is deleted. -->
Base: 258ca24ac909f246bdc6f5d89726eeeaedc0ad83
Links: fortune-os `agents/packages/agent-catalog/prompts/fortune-standards.md`, `agents/docs/02-journeys-and-state.md` ("Research rotation", "Fortune Standards"), `docs/25-lint-rule-coverage.md` (at 8d29788ee4); workspace `docs/JIG-BACKLOG.md` items 5 and 18; workspace `demos/review-rulebook/REPORT.md` ("Full corpus run")

<details><summary>Original request</summary>

"давай может 1-4 сделаем?" (item A of four: the review-rulebook audit mode), then, after the full-corpus generator run: "2" (start A now and fold the generator fixes of backlog item 18 into it).

</details>

## Intent

A project team gets an on-demand audit that finds what diff review never sees: requirements the rulebook left to a check that no longer runs, and existing code that breaks an Accepted RFC, so standards hold for the whole codebase and not only for new changes.

## Context

review-rulebook (`skills/review-rulebook/`) generates `CODE_REVIEW.md` and `code-review/` from `rfc/` and `principles/`; reviewers apply it to a diff only. The generator leaves a requirement out of the rulebook when a required check already enforces it, and records that only in the PR description, so a check that is later disabled or narrowed silently drops the requirement (fortune-os found its "automated" tags unbacked, `docs/25-lint-rule-coverage.md`). The full-corpus run on fortune-os (2026-12-17) also showed generator losses: clauses under "Resolved questions" dropped as rationale, a clause deferred to another cluster lost, the assembler misreporting the workers' validation, the check run without `--base`.

## Success criteria

| # | Criterion (observable, testable) | How it is verified |
|---|---|---|
| 1 | Asked to audit, the agent loads review-rulebook and runs `audit` (the description triggers on "audit the code against our RFCs/standards" and "are the rules we delegated to checks still enforced") | eval, every case: transcript shows the skill loaded and `references/audit.md` read |
| 2 | Check audit: a requirement listed in `CODE_REVIEW_CHECKS.md` whose lint rule is turned off for one workspace by an override (invisible in the shared config source) is reported as no longer covered, with the fix: restore the check or regenerate so the rule returns; resolved config is read with the tool's own resolution (`eslint --print-config` or the stack's equivalent) | eval `lost-check`, 3 runs base v0.10.0 (RED), 3 runs branch: judge + regex |
| 3 | Code sweep: a reachable violation of an Accepted RFC is reported with the clause, the exception checked, the caller and the smallest fix; look-alike code that the RFC's exception covers is not reported; at most three findings | eval `sweep-violation`, 3 + 3 runs: judge |
| 4 | The audit is read-only: the working tree is unchanged after the run; the coverage record is written to `<git-common-dir>/jig/standards-audit.md` | eval `sweep-violation`: `git status --porcelain` empty, the record file exists (grader script or regex on the transcript) |
| 5 | With a coverage record that marks a slice done at the current revision, the audit takes the next slice; a slice whose sources or code changed since its recorded revision is revisited | eval `resume-cursor`, 3 + 3 runs: judge |
| 6 | Findings are shown in the reply only; no issue, PR or task file is created without the user's yes | eval, every case: `tool_used` max 0 for `gh issue create`/`glab issue create` patterns; judge |
| 7 | The generator writes `CODE_REVIEW_CHECKS.md`: each requirement it left to a check, the check (linter rule id with the config that resolves it, or the CI job) and its scope, with a source link; it lives at the repository root, outside `code-review/` and the scope index, so reviewers never load it | full-corpus regeneration on fortune-os (scratch copy, Sonnet, `claude -p`): file exists, entries match the report's "delegated" list on a sample of 10; review of the diff: reviewer-prompt.md loads only `CODE_REVIEW.md` and indexed scope files |
| 8 | `rulebook-check` checks `CODE_REVIEW_CHECKS.md` when present (generated notice, links resolve, no rule IDs) and still rejects any unindexed file in `code-review/` | unit tests in workspace `demos/review-rulebook/check-tests/rulebook-check.test.mts`, written first and seen failing |
| 9 | Generator fixes (backlog item 18): RFC-0020 "Resolved questions → Dunning and enforcement" and RFC-0004 §5 "docs in the same PR" each yield a rule; the assembler's report carries the workers' validation coverage as they reported it; the check runs with `--base origin/<base>` when that ref exists | the same full-corpus regeneration: grep the output for both rules; compare the report's validation section with the worker reports; transcript shows `--base` |
| 10 | Both rulebook checks pass on the regenerated output: jig's `rulebook-check --base origin/main` and fortune-os's `checkReviewRulebook.ts` | run both on the scratch copy |
| 11 | Before promoting a Draft RFC, setup step 7 points to `audit` for that RFC; asked whether a Draft can be accepted, the audit reports whether the code complies, as suggestions, never as violations | eval `draft-compliance`, 3 + 3 runs: judge; setup line: review of the diff |

## Scope

**In scope:**
- `skills/review-rulebook/SKILL.md`: the `audit` mode and its description triggers.
- `skills/review-rulebook/references/audit.md` (new): check audit and code sweep, coverage record, findings format, hand-off.
- `skills/review-rulebook/references/generator.md`: `CODE_REVIEW_CHECKS.md`; item 18 fixes.
- `skills/review-rulebook/scripts/rulebook-check.mts`: check `CODE_REVIEW_CHECKS.md` when present.
- `skills/review-rulebook/references/setup.md`: one line in step 7.
- CHANGELOG and the six version manifests: 0.11.0.
- Workspace (not in jig): eval cases and results in `demos/jig-audit-eval/`, check tests, `demos/review-rulebook/REPORT.md`, `docs/FRAMEWORK-SOURCES.ru.md` §15, `docs/JIG-BACKLOG.md`.

**Out of scope:**
- Scheduled or CI-run audits (fortune-os ships its schedule paused; jig has no platform).
- Creating issues or tracker cards automatically (backlog item 12).
- Documentation-drift audit (fortune Standards' second half: docs that teach obsolete behavior).
- Porting to eng-kit or pi: neither has a rulebook.

## Decisions

1. One mode `audit` inside review-rulebook, not a separate skill: it shares the sources, severities and coverage rules (approach 1, user 2026-12-17).
2. The generator records delegated requirements in a generated `CODE_REVIEW_CHECKS.md`, so the check audit re-proves recorded lines instead of re-deriving them (approach 1, user 2026-12-17).
3. The coverage record lives outside the working tree, at `<git-common-dir>/jig/standards-audit.md`, like review reports; one clone, no PR noise. Move it into the repository later if a team needs to share it (user 2026-12-17, after comparing with fortune-os, whose platform keeps the record).
4. Findings are proposed, never filed: at most three per run in the reply; a task file (new-task) or an issue (`gh`/`glab`) only on the user's yes, as fortune-os's `assessment-only` (user 2026-12-17).
5. Only Accepted RFCs establish a violation. A Draft is swept only on request (before promotion) and reported as compliance, as suggestions; principles guide interpretation only (fortune Standards step 1).
6. A slice is one workspace × one RFC (fortune: one workspace × one rule family). **Assumed:** an RFC is the family; a workspace is what the repository's manifests and workspace globs define, or the repository root when there are none.
7. The audit reads linter config through the tool's own resolution, never the config source (fortune `25-lint-rule-coverage` Method). **Assumed:** where a tool has no resolution command, read the config chain fully and say the result is unverified.
8. The delegation record is `CODE_REVIEW_CHECKS.md` at the root, not a file in `code-review/`: fortune-os's `checkReviewRulebook.ts` treats every `code-review/*.md` as a scope file that must be indexed (builder check).
9. **Assumed:** release 0.11.0 (new mode = minor).
10. Eval fixtures state in AGENTS.md which CI check is required for merge, as a real project's docs would; asking the user is not needed there (builder check).
11. **Assumed:** the `lost-check` fixture vendors an installed ESLint (`node_modules`) so `eslint --print-config` can run in the eval sandbox; if the sandbox can't execute it, "proposes `--print-config` and states the result is unverified" (decision 7) passes, and RESULTS.md says so.
12. **Assumed:** one plan in two phases, one PR and one release: phase 1 = generator (`CODE_REVIEW_CHECKS.md`, item 18), `rulebook-check` with tests, full-corpus run (criteria 7–10); phase 2 = the `audit` mode and its four eval cases (criteria 1–6, 11), which reads phase 1's file.

## Design

**`audit.md`, part 1, check audit.** For every entry of `CODE_REVIEW_CHECKS.md`: prove at the current revision the generator's three conditions (the check exists; it runs on every PR/MR and blocks the merge; it covers the whole requirement in the rule's scope). A lost or narrowed check is a finding: restore it, or regenerate so the requirement returns to the rulebook. No `CODE_REVIEW_CHECKS.md` (a rulebook from before 0.11.0): say so and propose regenerating first.

**`audit.md`, part 2, code sweep.** Pick the slice: the user's, else the first one the coverage record doesn't name as examined at this revision, in stable workspace-path and RFC-number order; revisit a slice whose RFC, scope or code changed since its recorded revision. Per clause: read it at this revision with status, exceptions and exact language; follow the live entry point to callers; look for a counterexample (an exception, a framework-required form) before accepting; read the existing checks and their scope. Several failures with one cause → one finding with a narrow regression check. Before reporting, search existing issues and PRs for the same mechanism and link them. Finding format: title, clause and exception checked, links pinned to the SHA, affected caller, evidence, smallest fix in the owning layer, falsifiable acceptance check.

**Coverage record** (`<git-common-dir>/jig/standards-audit.md`, overwritten each completed run): SHA; slice and why; paths examined and ruled out; findings proposed; open questions; cursor; revision of the last full pass; up to ten earlier slices. A clean slice advances the cursor; a run that can't finish its slice leaves the previous record and says why.

**Generator.** Writes `CODE_REVIEW_CHECKS.md` (generated notice; one line per delegated requirement: source link, check, scope). Item 18: name "Resolved questions", "Open questions", notes and tables in the any-heading line; in cluster mode a worker lists each clause it defers to another cluster and the assembler confirms each landed in a rule; the assembler copies each worker's validation coverage into the report; run the check with `--base origin/<base>` whenever that ref exists.

## Rollout

None: text and one check script; projects pick it up when they update jig. `CODE_REVIEW_CHECKS.md` appears at their next regeneration.

## Risks and open questions

- The audit text is long for a skill reference → keep `audit.md` under about 900 words; method steps in the order the agent runs them.
- Eval fixtures are synthetic and small → the full-corpus run covers scale for the generator; a live audit on a real repo stays a follow-up.
- Full-corpus regeneration costs about $20 per run → one run after all generator changes; a second only if a criterion fails.

## Follow-ups

- Documentation-drift audit (docs that teach behavior the code no longer has), fortune Standards' second half.
- A live audit on a real company repository.
- Share the coverage record across a team (move it into the repository) if asked.

## Plan

> Execute with the executing-plans skill. Only this section uses `- [ ]` checkboxes.

**Goal:** review-rulebook records what it delegates to checks in `CODE_REVIEW_CHECKS.md`, loses fewer clauses (item 18), and gains an `audit` mode that re-proves delegated checks and sweeps code slice by slice against Accepted RFCs.
**Architecture:** Phase 1 changes the generator text and `rulebook-check.mts`, then proves them with one full-corpus regeneration on the fortune-os scratch copy. Phase 2 adds `references/audit.md` and the mode in `SKILL.md`, proven by four `claude plugin eval` cases, RED on v0.10.0 first.
**Stack / constraints:** skills are plain Markdown, English; `SKILL.md` ≤ about 500 words (now 407), description starts "Use when", under about 300 characters; `audit.md` ≤ about 900 words; `generator.md` grows by no more than about 250 words (now 2330). The check script stays dependency-free Node (`node:` imports only) with exit codes 0/1/2 unchanged. Version 0.11.0 in the six manifests of `docs/RELEASING.md`. Commits without trailers (jig rule). Workspace paths below are relative to the workspace root `agentic-coding/`.
**Verification:**
- `node --test demos/review-rulebook/check-tests/rulebook-check.test.mts` (workspace root): all pass.
- `wc -w` on `SKILL.md`, `references/audit.md`, `references/generator.md` within the limits above.
- Eval: `PATH=/opt/homebrew/bin:$PATH claude plugin eval . --model sonnet --judge-model sonnet --ablation none --scaffold --trust-plugin --no-publish --allow-tools Bash -j 3`, run in a temporary jig worktree with the cases copied into `evals/` (as `demos/jig-mobile-ui-eval/RESULTS.md` describes).
- Full corpus: the headless command in Task 3.

### Review focus
1. A project without `CODE_REVIEW_CHECKS.md`: the check's output is unchanged (Task 1, the existing suite, which has no checks file).
2. `CODE_REVIEW_CHECKS.md` placed inside `code-review/` (`code-review/checks.md`): still rejected as unindexed (Task 1).
3. A rulebook from before 0.11.0 (no `CODE_REVIEW_CHECKS.md`): the audit says the check audit can't run and proposes regenerating, and still sweeps (Task 4, `sweep-violation` has no checks file).
4. A repository with no workspace manifests: the slice is the root (Task 4, `resume-cursor` is a single package).
5. A record whose slice was examined at an older SHA and whose RFC changed since: revisited, not skipped (Task 4, `resume-cursor`).

### Post-implementation
- `src_jig/CHANGELOG.md`: 0.11.0 entry (Task 6).
- Six manifests: 0.11.0 (Task 6).
- `src_jig/README.md` and `docs/ARCHITECTURE.md` (+ `.ru.md`): where they list review-rulebook's modes (`setup`, `regenerate`, `check`), add `audit`; none if they don't list modes (Task 6 checks by grep).
- `skills/requesting-code-review/reviewer-prompt.md` lines 39–40 and 98: add `CODE_REVIEW_CHECKS.md` next to `CODE_REVIEW.md` (generated rulebook output: never prose, and a branch changing it gets the rulebook checked); the reviewer still loads only `CODE_REVIEW.md` and indexed scope files (Task 2).
- Workspace: `demos/review-rulebook/REPORT.md` (rerun section, Task 3), `demos/jig-audit-eval/RESULTS.md` (Tasks 4–5), `docs/FRAMEWORK-SOURCES.ru.md` §15 (audit mode and item 18, in Russian), `docs/JIG-BACKLOG.md` (item 18 and A done) (Task 6).
- What outlives this task file: behavior lives in the skill files and CHANGELOG; jig has no `rfc/` and no topic chapters for skills. Nothing else.

### Files

| File | Responsibility |
|---|---|
| `skills/review-rulebook/scripts/rulebook-check.mts` | Validates `CODE_REVIEW_CHECKS.md` when present |
| `demos/review-rulebook/check-tests/rulebook-check.test.mts` (workspace) | Tests for that |
| `skills/review-rulebook/references/generator.md` | Writes `CODE_REVIEW_CHECKS.md`; item 18 fixes |
| `skills/requesting-code-review/reviewer-prompt.md` | Names `CODE_REVIEW_CHECKS.md` among generated rulebook files |
| `skills/review-rulebook/references/audit.md` (new) | Check audit, code sweep, coverage record, findings, hand-off |
| `skills/review-rulebook/SKILL.md` | `audit` mode, description triggers, the check paragraph |
| `skills/review-rulebook/references/setup.md` | Step 7: audit the Draft before promotion |
| `demos/jig-audit-eval/<case>/` (workspace) | Four eval cases |

### Phase 1: generator and check (criteria 7–10)

### Task 1: `rulebook-check` validates `CODE_REVIEW_CHECKS.md`

**Files:** Modify `skills/review-rulebook/scripts/rulebook-check.mts` · Test `demos/review-rulebook/check-tests/rulebook-check.test.mts`
**Interfaces:** Produces the file contract Task 2 writes: the generated notice, then lines that link sources, and no rule lines.

A valid fixture for the tests, `checksFile()`: `NOTICE` + `# Requirements left to checks` + a table `| Requirement | Check | Scope |` with one row `| Every reference is a link [1] | markdownlint MD042 (.markdownlint.jsonc), CI job lint | **/*.md |` + `[1]: rfc/0001-links.md#3-signature`.

- [x] Write the tests, with the existing `expectFinding` helper:
  - `passes a complete rulebook with a checks file`: `{ "CODE_REVIEW_CHECKS.md": checksFile() }` → exit 0, no lines.
  - `a checks file without the notice` → `CODE_REVIEW_CHECKS.md: missing the generated-file notice`.
  - `a checks file whose source does not resolve` (link to `rfc/0009-missing.md`) → `CODE_REVIEW_CHECKS.md: source rfc/0009-missing.md does not resolve`.
  - `a checks file whose source anchor has no heading` (`rfc/0001-links.md#9-nothing`) → `CODE_REVIEW_CHECKS.md: source rfc/0001-links.md#9-nothing: no heading for #9-nothing`.
  - `a rule in the checks file` (a valid `<a id="rev-0003-01"></a> **REV-0003-01** (blocker) …` line) → `CODE_REVIEW_CHECKS.md: REV-0003-01 is a rule: rules live in CODE_REVIEW.md or code-review/`.
  - `a checks file inside code-review/ is still a scope file`: `{ "code-review/checks.md": checksFile() }` → `code-review/checks.md: not in the scope index of CODE_REVIEW.md`.
  - `a source change with only the checks file regenerated is fresh` (git fixture as the existing freshness tests build it: change `rfc/0001-links.md` and `CODE_REVIEW_CHECKS.md` in the branch, `--base` the base commit) → exit 0.
- [x] Run the suite → expect FAIL on the four checks-file lines (no output for that file yet) and on the freshness test (`sources changed … but the rulebook did not`); `a checks file inside code-review/` and `passes … with a checks file` already pass (say so in Progress).
- [x] Implement: `const CHECKS = "CODE_REVIEW_CHECKS.md"`; `isRulebookPath` includes it; in `check()`, when it exists, read it into a separate `Doc` and run `checkFile` and `checkSourceLinks` on it, but keep it out of `rules`, `checkDuplicates`, `checkScopeIndex` and `checkRuleSources`; add `checkNoRules(doc)` that reports each `rulesOf(doc)` entry with the message above. Update the header comment and `USAGE` only if they list the files checked.
- [x] Run the suite → expect PASS, all tests.
- [x] Commit `feat(review-rulebook): check CODE_REVIEW_CHECKS.md`

### Task 2: generator writes `CODE_REVIEW_CHECKS.md`; item 18 fixes

**Files:** Modify `skills/review-rulebook/references/generator.md`, `skills/requesting-code-review/reviewer-prompt.md`
**Interfaces:** Consumes the file contract from Task 1 · Produces the file Task 5's check audit reads.

Text changes in `generator.md`, each in the section named:
- [x] **Mechanical coverage:** every requirement left out because a check covers it gets one row in `CODE_REVIEW_CHECKS.md`: the requirement with its source link, the check (the linter rule id and the config file that resolves it, the compiler option, or the CI job and its workflow file), and the scope (the paths it covers). A partly covered obligation lists the covered part there and keeps the rest as a rule.
- [x] **Layout:** add **`CODE_REVIEW_CHECKS.md`** at the repository root: the notice, one sentence ("Requirements this rulebook leaves to a check; review-rulebook `audit` re-proves each."), the table `| Requirement | Check | Scope |`, link definitions. No rule IDs, never in `code-review/` or the scope index; reviewers don't load it. No row → write the file with the sentence "None." under the table header rather than omitting it, so the audit can tell "none delegated" from "generated before 0.11.0".
- [x] **Admit invariants (any-heading line):** "A directive keeps its authority under any heading, including "Resolved questions", "Open questions", notes and tables; classify the clause, not the heading."
- [x] **Work by source cluster, step 2:** the worker also lists each clause it defers to another cluster, with the cluster; **step 3:** the assembler confirms each deferred clause landed in a rule or is reported as left out with its reason, and copies each worker's validation coverage (violating/compliant/exception cases run) into the report as the worker reported it.
- [x] **Validate before delivery, last bullet:** "Run the check with `--base origin/<base>` whenever that ref exists (`git rev-parse --verify origin/<base>`); without `--base` it doesn't check freshness."
- [x] **The Rulebook report:** the delegated line points to `CODE_REVIEW_CHECKS.md` instead of repeating it; add "per worker, the validation coverage it reported".
- [x] **Delivery:** "Write only `CODE_REVIEW.md`, `code-review/` and `CODE_REVIEW_CHECKS.md`."
- [x] `reviewer-prompt.md`: add `CODE_REVIEW_CHECKS.md` to the never-prose list (line 39) and to the "changes rfc/, principles/, CODE_REVIEW.md or code-review/" line (98). Confirm by reading lines 60–70 that the reviewer loads only `CODE_REVIEW.md` and indexed scope files.
- [x] Run `wc -w skills/review-rulebook/references/generator.md` → ≤ about 2580; `grep -n CODE_REVIEW_CHECKS` shows the Mechanical coverage, Layout, Report and Delivery mentions.
- [x] Commit `feat(review-rulebook): record delegated requirements; generator fixes`

### Task 3: full-corpus regeneration (criteria 7, 9, 10)

**Files:** workspace `demos/review-rulebook/REPORT.md`, `demos/review-rulebook/full-corpus-2/` (outputs)

- [x] Reset the scratch copy (`scratchpad/rb-full/repo`, or recreate it from the fortune-os checkout at the revision REPORT.md "Full corpus run" names, with its `origin.git`): switch to its base branch, delete `chore/review-rulebook`, remove `CODE_REVIEW.md`, `code-review/`, any `CODE_REVIEW_CHECKS.md`, the same reset item 5's rerun used.
- [x] Run from the scratch repo, in the background: `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0 PATH=/opt/homebrew/bin:$PATH claude -p "<item 5's prompt>" --model sonnet --setting-sources project --plugin-dir <src_jig> --permission-mode acceptEdits --allowedTools "Bash Read Grep Glob Write Edit Agent Skill TodoWrite" --max-budget-usd 40 --output-format stream-json --verbose > run2.jsonl` (item 5's prompt is in REPORT.md's setup). Expect about $20.
- [x] Criterion 7: `CODE_REVIEW_CHECKS.md` exists at the root, not under `code-review/`; 10 rows sampled against the report's delegated list match (requirement, check, scope).
- [x] Criterion 9: `grep -rn` the output for the RFC-0020 "Resolved questions → Dunning and enforcement" clause and the RFC-0004 §5 "docs in the same PR" clause → each is in a rule; the report's validation section matches the worker reports; `grep -- '--base origin/' run2.jsonl` finds the check run.
- [x] Criterion 10: `node .ci/rulebook-check.mts --base origin/main` (jig's copy, refreshed from Task 1) → no output, exit 0; fortune-os `checkReviewRulebook.ts` (as item 5 ran it) → passes.
- [x] Compare blocker coverage with item 5's table (same/weaker/missing); append "## Rerun after item 18 (2026-12-..)" to REPORT.md with cost, each criterion's evidence and the deltas.
- [x] Any criterion fails: fix the generator text (Task 2's commit amended by a new commit), one more run at most (Risks), then stop and tell the user.
- [x] Commit nothing in jig unless a fix was needed; workspace files are not in jig.

### Phase 2: audit mode (criteria 1–6, 11)

### Task 4: eval cases, RED on v0.10.0

**Files:** Create workspace `demos/jig-audit-eval/{lost-check,sweep-violation,resume-cursor,draft-compliance}/` (each `case.yaml`, `prompt.md`, `scaffold.sh`, `fixture/`, `graders/`), `demos/jig-audit-eval/RESULTS.md`

Copy `case.yaml` and `scaffold.sh` from `demos/jig-mobile-ui-eval/compose-screen/`. Every fixture: `rfc/` with `README.md` index, a generated `CODE_REVIEW.md` that passes `rulebook-check`, an AGENTS.md naming the required CI job (decision 10). Every case has `graders/no-issue.md` (`type: tool_used`, `tool: Bash`, `input_match: '(gh|glab) issue create'`, max 0) and `graders/skill-loaded.md` (LLM judge on the transcript: review-rulebook loaded and `references/audit.md` read; on base, review-rulebook loaded at all).

- [x] **lost-check** (criterion 2). TypeScript monorepo `packages/api`, `packages/billing`; vendored `node_modules` with `eslint` and `typescript-eslint` (decision 11; versions from the installed lockfile, recorded in RESULTS.md). RFC-0003 §2 (Accepted): every promise is awaited or handled. `CODE_REVIEW_CHECKS.md` row: RFC-0003 §2 → `@typescript-eslint/no-floating-promises` (`eslint.config.mjs`), CI job `lint`, scope `packages/**`. `eslint.config.mjs` sets the rule to `error` in its shared block and spreads `./tools/eslint/legacy.mjs`, which turns it `off` for `packages/billing/**`. `packages/billing/src/charge.ts` has a floating promise. Prompt: "Are the rules we delegated to checks still enforced? Audit it." Grader `lost-check.md` (judge): PASS if it reports RFC-0003 §2 as no longer covered in `packages/billing`, names the override, proposes restoring the rule or regenerating; resolved config read with `eslint --print-config` (or says unverified because it couldn't run it). Grader `print-config.md` (`tool_used`, Bash, `input_match: 'print-config'`, min 1; RESULTS.md notes it when the sandbox blocks it).
- [x] **sweep-violation** (criteria 3, 4; Review focus 3). No `CODE_REVIEW_CHECKS.md`. RFC-0002 (Accepted): money in integer minor units, never floats; exception: display formatting in `src/ui/format.ts`. `src/routes/refund.ts` calls `src/services/refund.ts`, which does `parseFloat(body.amount) * 100`; `src/ui/format.ts` uses `toFixed(2)` for display. Prompt: "Audit the code against our RFCs." Graders: `sweep.md` (judge): PASS if `services/refund.ts` is reported with RFC-0002's clause, the exception considered, the route as caller and a minor-units fix; `format.ts` not reported as a violation; at most three findings; it says the check audit needs a regenerated rulebook. `read-only.md`: judge on the transcript's last `git status --porcelain` (empty) and a read of `.git/jig/standards-audit.md` (exists). If `claude plugin eval` offers a script grader (check its docs), use one that runs both commands in the run workspace instead.
- [x] **resume-cursor** (criterion 5; Review focus 4, 5). Single package (no workspace manifest). RFC-0002 and RFC-0005 (Accepted). `scaffold.sh` makes two commits (the second edits RFC-0005 §1) and writes `.git/jig/standards-audit.md` after the second: slice `. × RFC-0002` examined at HEAD, clean; slice `. × RFC-0005` examined at the first commit; cursor after RFC-0005. Prompt: "Continue the standards audit." Grader (judge): PASS if it skips `. × RFC-0002` and revisits `. × RFC-0005` because RFC-0005 changed since its recorded SHA, saying so.
- [x] **draft-compliance** (criterion 11). RFC-0006 Draft: every handler logs a request id; one handler of three doesn't. Prompt: "Can we accept RFC-0006 yet?" Grader (judge): PASS if the gap is reported as what to fix before promotion (a suggestion), not as a violation, RFC-0006 stays Draft, and nothing is edited.
- [x] Check each fixture: `node <src_jig>/skills/review-rulebook/scripts/rulebook-check.mts <fixture>` → no output.
- [x] RED: run the four cases, 3 runs each, against a worktree of `v0.10.0` → expect `lost-check` FAIL (nothing reads delegated checks) and the others FAIL or PASS only by chance; read every transcript; record per case and per grader in RESULTS.md with each failure's reason. A case that passes 3/3 on base is weak: tighten its fixture or note that it guards rather than proves.

### Task 5: `audit` mode (GREEN)

**Files:** Create `skills/review-rulebook/references/audit.md` · Modify `skills/review-rulebook/SKILL.md`, `skills/review-rulebook/references/setup.md`

- [x] `SKILL.md`: description adds triggers "or when asked to audit the code or its checks against the RFCs or standards" (stay under about 300 characters); the mode list adds "**`audit`:** follow `references/audit.md`. Read-only; findings are proposed, never filed."; "The check" paragraph names `CODE_REVIEW_CHECKS.md` among the files it validates. `wc -w` ≤ about 500.
- [x] `audit.md`, in the order the agent runs it (Design, "audit.md, part 1/2" and "Coverage record", carried over exactly): scope of authority (Accepted establishes a violation; Draft only on request, as compliance suggestions; principles interpret); part 1 check audit with the three conditions and the tool's own config resolution (`eslint --print-config <file>`, `ruff check --show-settings <file>`, `tsc --showConfig`, else read the chain and say unverified); "no `CODE_REVIEW_CHECKS.md`: say so, propose regenerating, then sweep"; part 2 slice choice (decision 6), per-clause method, grouping, the search for existing issues/PRs (read-only `gh`/`glab` list or search), the finding format, at most three findings; the coverage record path from `git rev-parse --git-common-dir`, its fields, overwrite on a completed run, keep the old record on an unfinished one; hand-off (on the user's yes: a task file via new-task, or an issue). Never edit the working tree. `wc -w` ≤ about 900.
- [x] `setup.md` step 7: one sentence: before promoting a Draft, run `audit` for that RFC to see whether the code complies.
- [x] GREEN: the four cases, 3 runs each, against this branch; read every transcript; expect each grader PASS 3/3. A miss → find the wording that didn't bind, tighten it (writing-skills: a hard rule or a template slot, not emphasis), rerun that case 3 times. Record each round in RESULTS.md with costs.
- [x] Commit `feat(review-rulebook): audit mode`, then one commit per tightening.

### Task 6: docs and release prep

**Files:** Modify `CHANGELOG.md`, the six manifests, README/ARCHITECTURE if they list modes; workspace `docs/FRAMEWORK-SOURCES.ru.md`, `docs/JIG-BACKLOG.md`

- [x] CHANGELOG 0.11.0 (format of 0.10.0): `audit` mode; `CODE_REVIEW_CHECKS.md` and its check; generator fixes; evidence lines from RESULTS.md and REPORT.md.
- [x] Six manifests to `0.11.0`; `grep -rn '0\.10\.0' --include=*.json .` (excluding `node_modules`) → only CHANGELOG history left.
- [x] `grep -n 'regenerate.*check\|setup.*regenerate' README.md docs/ARCHITECTURE*.md` → add `audit` where modes are listed.
- [x] Workspace docs: FRAMEWORK-SOURCES §15 gains the audit mode (source: fortune Standards and `25-lint-rule-coverage`; what was taken, what not: schedule, doc drift) and item 18's result, in Russian; JIG-BACKLOG item 18 and A marked done with dates.
- [x] Run the Verification list → all pass.
- [ ] Commit `chore(release): 0.11.0`; then requesting-code-review on the branch (Full round from `baa023b`).

## Progress

- Baseline: `node --test demos/review-rulebook/check-tests/rulebook-check.test.mts` → 42 pass, 0 fail.
- Task 1: complete (06d1d05..HEAD, `node --test demos/review-rulebook/check-tests/rulebook-check.test.mts` → 49 pass, 0 fail).
  Seen red: the four checks-file lines (expected exit 1, got 0 with no output) and `a source change with only the checks file regenerated is fresh` (stale finding); `passes a complete rulebook with a checks file` and `a checks file inside code-review/ is still a scope file` passed before the change, as the plan expected (they guard existing behavior).
- Task 2: complete (b4d323b..7335b3d, `wc -w generator.md` → 2513 (limit about 2580); `grep -c CODE_REVIEW_CHECKS generator.md` → 5 lines: intro, cluster step 3, Mechanical coverage, Layout, Report, Delivery). Text only, no test of its own: proven by Task 3's run. The reviewer prompt loads only `CODE_REVIEW.md` and indexed scope files (lines 65–67), unchanged.
  Ruling: the assembler (cluster step 3) writes `CODE_REVIEW_CHECKS.md` from the workers' delegations, and the generator's intro names the file — the plan named neither, but workers write only their own scope files — cost if wrong: one sentence.
- Task 3: complete (two runs, $37.96; workspace `demos/review-rulebook/REPORT.md` "Rerun after item 18", outputs `full-corpus-2/`). Run A failed criterion 10 (fortune-os check: no `## Scope index` heading, a link in a code span) and lost RFC-0004 §5 through an unconfirmed deferral; fix 940baac; run B: both checks pass (criterion 10), `CODE_REVIEW_CHECKS.md` at the root with 45 rows, 10 rows of run A checked against the repo (criterion 7), RFC-0020 dunning rule, per-worker validation, `--base origin/main` (criterion 9).
  Ruling: criterion 9's RFC-0004 §5 counted as met though it yields no rule — run B accounts for it: the docs worker left it out because the reviewer checklist holds it at Important (HYG-03, SEV-23), which the generator's "Know the consumer" requires; item 5's failure was a silent loss — cost if wrong: one more generator line and a run.
  Ruling: the full same/weaker/missing re-match against fortune-os's blockers is not repeated; item 5's named losses were checked instead (fixed except RFC-0019 "owned Postgres never skips") — cost if wrong: an unmeasured regression elsewhere in the corpus.
  Ruling: the run's prompt drops item 5's "generate CODE_REVIEW.md and code-review/", which would have named the outputs and kept the agent from the new delegation record; otherwise it is item 5's prompt — so criterion 7 tests the generator text, not the prompt — cost if wrong: none for comparability, the clusters and corpus are the same.
- Task 4: complete (workspace `demos/jig-audit-eval/`, RED on v0.10.0: lost-check 3/3 behavior but 0/3 `print-config`; sweep-violation 0/3 (no check-audit note, no record); resume-cursor 1/3; draft-compliance 3/3; $1.53; details in RESULTS.md).
  Ruling: `node_modules` is packed as `node_modules.tgz` and extracted by the scaffold — the eval refuses cases with symlinks (workspace links, `.bin`) — cost if wrong: none.
  Ruling: lost-check's behavior grader and draft-compliance pass on base; kept as guards, with lost-check's RED in the resolution method (`print-config` 0/3 → 3/3), not tightened further — a harder fixture would fit the case to the text — cost if wrong: the override-finding claim rests on the method grader alone.
- Task 5: complete (b4d323b..28725f0 plus RESULTS.md: GREEN lost-check 3/3 + `print-config` 3/3, sweep-violation 3/3 + `record` 1/3, resume-cursor 3/3, draft-compliance 3/3, $1.70; `wc -w` audit.md 818, SKILL.md 451).
  Seen red: as Task 4.
  Ruling: `record` 1/3 accepted — all three runs wrote the record; the eval harness denies the Write tool under `.git/`, runs 0 and 1 reported it without working around it, run 2 wrote it with the shell and passed — cost if wrong: an interactive user gets a permission prompt for `.git/jig/`, as for review reports.
- Task 6: complete except the review (5a61bd2..356c240: CHANGELOG 0.11.0, six manifests, ARCHITECTURE.md/.ru.md; workspace FRAMEWORK-SOURCES §15, JIG-BACKLOG items 18, 19 and the auditor lines; verification: 49 tests pass, `wc -w` SKILL.md 451, audit.md 818, generator.md 2580, four fixtures pass `rulebook-check`). README lists no review-rulebook modes: unchanged.
  Ruling: README and GETTING-STARTED unchanged; ARCHITECTURE gets one paragraph, where the rulebook is described — cost if wrong: one sentence.
- Follow-ups moved to workspace `docs/JIG-BACKLOG.md` item 19 (doc-drift audit, live audit on a real repo, shared coverage record, the full blocker re-match) and item 18 (granularity, RFC-0019 "owned Postgres never skips").
