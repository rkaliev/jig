# Audit existing code and delegated checks against the project's RFCs

Status: design approved (2026-12-17)
<!-- draft → design approved (YYYY-MM-DD) → plan approved (YYYY-MM-DD) → in progress. Lives only on its work branch at docs/tasks/YYYY-MM-DD-<slug>.md: when the work is finished, what lasts moves to docs/ and rfc/ and this file is deleted. -->
Base: baa023b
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

None yet

## Progress

None yet
