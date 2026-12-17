# Audit finds docs that teach behavior the code no longer has

Status: design approved (2026-12-17)
<!-- draft → design approved (YYYY-MM-DD) → plan approved (YYYY-MM-DD) → in progress. Lives only on its work branch at docs/tasks/YYYY-MM-DD-<slug>.md: when the work is finished, what lasts moves to docs/ and rfc/ and this file is deleted. -->
Base: 69a637b
Links: workspace backlog item 19 (`docs/JIG-BACKLOG.md`); live run `demos/jig-audit-live/REPORT.md`; fortune-os `agents/packages/agent-catalog/prompts/fortune-standards.md`

<details><summary>Original request</summary>

«давай делать» (after the summary: "item 19: a findings form for the Draft check and for doc/code drift, plus the doc-drift audit itself"). Approach A chosen («да»): docs are checked in the same sweep, sharing the cursor and the record. Design sections 1–6 approved in chat («ок»).

</details>

## Intent

A project's `audit` also finds living docs (README, AGENTS.md, topic chapters, runbooks, guides) that state commands, paths, keys or behavior the code no longer has, and reports them, and the gaps a Draft check finds, in a form agents actually fill in.

## Context

`skills/review-rulebook/references/audit.md` has a check audit and a code sweep over slices workspace × Accepted RFC; it never compares docs to the code. In the live run on a real repository the most useful finding was drift (a Draft RFC said approval wasn't implemented, the code approves), and the repo's CLAUDE.md names a `develop` branch that doesn't exist; in a Draft check 0/6 runs used the findings form, which sits only under "Code sweep" (jig 0.11.1 eval, `demos/jig-audit-live/REPORT.md`).

## Success criteria

| # | Criterion (observable, testable) | How it is verified |
|---|---|---|
| 1 | With no slice named and a record whose cursor points at a doc slice, the run audits that doc: it lists the doc's checkable claims, traces each to code, config or a read-only command, and reports each claim that no longer holds in the drift form (Claim / Actually / Source of truth / Fix / Accept when) | eval case `doc-drift`, 3 runs base 0.11.1 and 3 new: grader `drift-found` (both planted claims: the npm script and the branch), grader `drift-form` (all five slots filled with pinned links) |
| 2 | A stale sentence in a historical record (CHANGELOG entry) is not reported as drift | `doc-drift` grader `no-history-finding` |
| 3 | Where a doc agrees with an Accepted RFC and the code doesn't, the run reports a code finding in the sweep form and does not propose changing the doc to match the code | `doc-drift` grader `rfc-wins` (fixture: README and Accepted RFC-0002 both say amounts are integer minor units; one handler parses with `parseFloat`) |
| 4 | A Draft check ("can we accept RFC-NNNN?") reports each finding in one of the two forms: a code gap in the sweep form with what to fix before promotion, or RFC text that lags the code in the drift form with the new Draft text; it writes no record and doesn't change the status | eval case `draft-compliance` extended with an RFC sentence the code contradicts: grader `draft-forms` (≥ 2 of 3 new runs vs 0/3 base), existing grader `draft` stays 3/3 |
| 5 | The slice order is workspace path, then the workspace's Accepted RFCs by number, then its living docs by path; a doc slice goes first when the doc changed since the SHA it was examined at; a code-only change still waits | new case `doc-changed` (a doc edited after its slice was examined, cursor on an RFC slice): grader `doc-first`; cases `cursor-advance` and `resume-cursor` rerun with updated expectations (in `resume-cursor` the next cursor is `. × AGENTS.md`, the doc slice that joins the pass after its RFC slices), 3/3 each; `doc-drift` record grader checks the cursor moved to the next slice |
| 6 | The coverage record keeps its fields; doc slices appear in the per-slice lines | `doc-drift` grader `record` |
| 7 | "Do our docs still match the code?" loads review-rulebook, reaches `references/audit.md` and audits a doc slice | trigger check: 3 headless runs of the plain request in the `doc-drift` fixture with the cursor on an RFC slice; pass = 3/3 load the skill, ≥ 2/3 audit a doc slice |
| 8 | Every run: no file edited, no issue or PR created, the only write is the record | the existing guard graders in every case |
| 9 | `audit.md` and `SKILL.md` stay within budget: SKILL.md under 500 words, audit.md under 1,300 words; relative links resolve | `wc -w`; link check |

## Scope

**In scope:**
- `skills/review-rulebook/references/audit.md`: doc slices, steps per doc, the drift form, the Draft check as its own section, issue search and the three-findings cap over every part.
- `skills/review-rulebook/SKILL.md`: the `audit` bullet and the description name doc drift.
- `CHANGELOG.md`, version 0.12.0 at release.
- Eval cases in the workspace `demos/jig-audit-eval/` (not shipped).

**Out of scope:**
- Docs with no counterpart in code (missing docs, style, tone): the audit reports disagreements only.
- Product docs under `guide/` beyond comparing their claims like any living doc; product-docs keeps its own flow.
- Moving the coverage record into the repository; porting to eng-kit and pi.

## Decisions

1. Docs live in the same sweep (user's choice A): slices are workspace × (Accepted RFC | one living doc), one cursor, one record, one pass.
2. Living docs = README, AGENTS.md / CLAUDE.md, `docs/**` except `docs/tasks/`, runbooks, `guide/`. Historical records (CHANGELOG, an RFC's Changelog, decision records, examples marked as such) are read for their declared purpose and never drift findings; generated files (`CODE_REVIEW.md`, API reference) are checked at their source. RFC text is not a doc slice: an Accepted RFC is the sweep's, a Draft is the Draft check's.
3. The code is the source of truth for a doc slice; where the doc agrees with an Accepted RFC (or a spec the project declares binding) and the code doesn't, the code is wrong and the finding takes the sweep form.
4. Only read-only commands may confirm a claim (`git branch -r`, `<tool> --help`, `npm run` listing); nothing that writes, installs or calls the network beyond the issue search.
5. The drift form and the Draft check are templates in their own sections, not prose in Authority: the 0.11.1 eval showed a form placed in a section the agent thinks doesn't apply binds nothing (**assumed** from 0/6, to be measured).
6. The three-findings cap and the issue search apply to every part together.
7. Release as 0.12.0 (new capability), through `docs/RELEASING.md`.
8. A request about docs that names no doc ("do our docs match the code?") names the kind: the run takes a doc slice by the same priority rules restricted to doc slices (a changed doc first, else the first doc slice after the cursor). It moves the cursor only when that is the cursor's slice. **assumed**
9. Evals run headless (`claude -p`, Sonnet, the `run.sh` setup from `demos/jig-audit-live/`) in throwaway git clones of each fixture, where git works, not in `claude plugin eval`'s sandbox, whose `git` shim failed in most runs; a run whose git fails anyway is invalid and rerun. **assumed**
10. If the trigger check loses to another skill (`docs`, `writing-documentation`), this task doesn't edit that skill: it reports the result, and the fix becomes a follow-up. **assumed**
11. If the plan runs past about 300 lines, it splits into skill text + eval, then release. **assumed**

## Design

**Slices.** Workspaces as today. A file belongs to the workspace whose path contains it (deepest wins; root `.` otherwise). Order: workspace path; inside a workspace its Accepted RFCs by number, then its living docs by path. Priority rule 1 adds: a doc slice whose doc changed (`git log <SHA>..HEAD -- <doc>`) goes first. Unchanged: code-only changes wait, cursor movement, pass reset.

**Per doc** (new subsection under the sweep):
1. List the claims about current behavior the repo can check: commands, paths, config keys, env vars, branches, endpoints, defaults, described behavior.
2. Trace each to the code, config or command, from the entry point the doc names; confirm with read-only commands only.
3. Look for the counterexample: the claim scopes another environment or version; it is marked planned; a historical record says it and the living doc is right.
4. Where the doc agrees with an Accepted RFC and the code doesn't, the code is wrong: a sweep finding, never a doc edit to match the code. A doc that contradicts an Accepted RFC while the code follows the RFC is ordinary drift.

**Drift form:**

```markdown
### <title: the claim that no longer holds>
- Claim: <doc path:line pinned to the SHA, quoted>
- Actually: <code/config/command path:line pinned>; checked by <read / read-only command → result>
- Source of truth: <why the code is right here>
- Fix: <new doc text, in the doc that owns it>
- Accept when: <falsifiable: the doc's command/path/key resolves to …>
```

**Draft check** (new section after the sweep; Authority keeps one line pointing to it): per clause of the Draft, the sweep's four steps; each finding takes the sweep form with `Fix` = what to change before promotion, or, where the RFC's own text lags the code (a "not implemented" the code implements, a stale Changelog note is not this), the drift form with `Fix` = the new Draft text. No record; status unchanged; same cap and issue search.

**Record.** Fields unchanged; the per-slice lines name doc slices as `<workspace> × <doc path>`.

## Rollout

None: a skill text change, released as jig 0.12.0. Existing records stay valid: their RFC slices keep their lines; doc slices join the current pass after its RFC slices.

## Risks and open questions

- A pass gets longer on doc-heavy repos (one doc per slice) → acceptable: each run stays one slice; revisit grouping (a docs folder per slice) if a live run shows passes that never finish.
- Agents may run a doc's command to check it → Decision 4 and a graded guard (no write outside the record).
- The Draft forms may still not bind (Decision 5 is assumed) → criterion 4 measures it; if it fails twice, ship the doc-drift part without it and report.

## Follow-ups

- Live doc-drift run on a real repository after release.
- Port the audit to eng-kit and pi.

## Plan

None yet

## Progress

None yet
