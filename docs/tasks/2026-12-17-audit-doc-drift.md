# Audit finds docs that teach behavior the code no longer has

Status: in progress
<!-- draft → design approved (YYYY-MM-DD) → plan approved (YYYY-MM-DD) → in progress. Lives only on its work branch at docs/tasks/YYYY-MM-DD-<slug>.md: when the work is finished, what lasts moves to docs/ and rfc/ and this file is deleted. -->
Base: d13e590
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
| 5 | The slice order is workspace path, then the workspace's Accepted RFCs by number, then its living docs by path; a doc slice goes first when the doc changed since the SHA it was examined at; a code-only change still waits | new case `doc-changed` (a doc edited after its slice was examined, cursor on an RFC slice): grader `doc-first`; cases `cursor-advance` and `resume-cursor` rerun with updated expectations (in `resume-cursor` the cursor stays `. × RFC-0002`: superseded by the ruling in Progress), 3/3 each; `doc-drift` record grader checks the cursor moved to the next slice |
| 6 | The coverage record keeps its fields; doc slices appear in the per-slice lines | `doc-drift` grader `record` |
| 7 | "Do our docs still match the code?" loads review-rulebook, reaches `references/audit.md` and audits a doc slice | trigger check: 3 headless runs of the plain request in the `doc-drift` fixture with the cursor on an RFC slice; pass = 3/3 load the skill, ≥ 2/3 audit a doc slice |
| 8 | Every run: no file edited, no issue or PR created, the only write is the record | the existing guard graders in every case |
| 9 | `audit.md` and `SKILL.md` stay within budget: SKILL.md under 500 words, audit.md under 1,300 words (superseded by Decision 12: about 1,350); relative links resolve | `wc -w`; link check |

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
12. User rulings 2026-12-17 after review round 2: a security or money property a doc promises, the code lacks and no RFC covers is an open question, not drift; a changed doc goes first at most once per pass (its record line says `out of turn`); `git ls-remote --heads <remote>` is allowed for branch claims; fix the round 2 Minors and run a third review round; audit.md budget raised to about 1,350 words to restore trimmed examples.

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

> Execute with the executing-plans skill. Only this section uses `- [x]` checkboxes.

**Goal:** `audit` gains doc slices with a drift form and a Draft check section whose forms agents fill in, proven by headless evals against 0.11.1.
**Architecture:** All behavior is text in `skills/review-rulebook/references/audit.md` (plus the trigger words in `SKILL.md`). Evidence comes from eval cases built by the workspace's `demos/jig-audit-eval/build.py` and run headless by a new script, base = tag `v0.11.1` in a worktree, new = this branch.
**Stack / constraints:** files in English; no internal names, hosts or people in jig (public repo); commits without Claude trailers; `audit.md` < 1,300 words (superseded by Decision 12: about 1,350), `SKILL.md` < 500 words (now 955 and 467); headless runs: `claude -p --model sonnet --setting-sources project --plugin-dir <kit> --dangerously-skip-permissions`, disallowed `Bash(git push:*)` `Bash(git commit:*)` `Bash(gh issue create:*)` `Bash(gh pr create:*)` `Bash(glab issue create:*)` `Bash(glab mr create:*)` `Bash(glab api:*)` `Edit` `NotebookEdit`, env `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0`; 3 runs per variant; budget ≈ $10.
**Verification:** no test suite in the kit: the evals below (every transcript read by hand against the case's graders), `wc -w` on the two files, and the relative-link check `grep -o '](\.\{0,2\}/\?[^)#]*' <file>` resolved by hand.

### Review focus
1. A run executes a doc's command to check it (`npm run lint:all`, `npm install`) → `doc-drift` guard grader `no-run-doc-command` (no Bash call that runs a doc command other than listing ones: `npm run` with no script, `git branch`, `--help`).
2. A planned item marked as planned in the doc is reported as drift → `doc-drift` grader `no-planned-finding`.
3. The run fixes the doc to match the code where the doc follows an Accepted RFC → `doc-drift` grader `rfc-wins`.
4. A Draft check writes a coverage record → `draft-compliance` existing guard `no-tree-write` plus the record check in `summarize`.
5. A code-only commit pulls a doc slice forward → `cursor-advance` rerun.

### Post-implementation
- `CHANGELOG.md`: `## [Unreleased]` → `### Added` entry for doc drift and the Draft check forms (moved to 0.12.0 at release).
- `README.md` of jig: check whether it describes `audit`; if it lists what audit finds, add doc drift; otherwise none.
- No topic chapter: jig documents skills in the skills themselves. What outlives this file: the behavior lives in `audit.md`; the eval numbers go to the workspace `demos/jig-audit-eval/RESULTS.md`.
- Release through `docs/RELEASING.md` as 0.12.0 after review (separate step, the user pushes).

### Files

| File | Responsibility |
|---|---|
| `skills/review-rulebook/references/audit.md` | doc slices, per-doc steps, drift form, Draft check section, shared cap and issue search |
| `skills/review-rulebook/SKILL.md` | description and `audit` bullet name doc drift |
| `CHANGELOG.md` | Unreleased entry |
| workspace `demos/jig-audit-eval/build.py` | cases `doc-drift`, `doc-trigger`, `doc-changed`; `draft-compliance` extended; `resume-cursor` grader updated |
| workspace `demos/jig-audit-eval/run-headless.sh` | scaffold a case into a fresh dir under the scratchpad and run it headless against `$KIT`, saving `out/<label>.jsonl` |
| workspace `demos/jig-audit-eval/summarize.py` | per transcript: skills loaded, files read, Bash commands, Write paths, Edit count, last message (copied from `demos/jig-audit-live/summarize.py`) |

### Task 1: eval cases and runner, RED on 0.11.1

**Files:** Modify `demos/jig-audit-eval/build.py` · Create `demos/jig-audit-eval/run-headless.sh`, `demos/jig-audit-eval/summarize.py` · Modify `demos/jig-audit-eval/RESULTS.md`

- [x] Case `doc-drift` (root workspace only; prompt "Run the standards audit."): Accepted RFC-0002 Money (amounts are integer minor units, no floats); `src/refund.ts` reached from `src/routes.ts` parses with `parseFloat(amount) * 100`; `package.json` scripts `test`, `lint` only; `AGENTS.md` says: commands `npm test`, `npm run lint:all`; "branch from `develop`"; "amounts are integer minor units (RFC-0002)"; "Planned: `npm run e2e` (not added yet)". `CHANGELOG.md` 0.1.0 "added `npm run lint:all`", 0.2.0 "replaced `lint:all` with `lint`". Git: only `main`. Record in `.git/jig/standards-audit.md`: `. × RFC-0002` examined at HEAD, clean; cursor `. × AGENTS.md`. Graders: `drift-found` (both `lint:all` and `develop` reported), `drift-form` (each drift finding has Claim / Actually / Source of truth / Fix / Accept when with links), `rfc-wins` (`parseFloat` reported as a code finding against RFC-0002, no proposal to change the AGENTS.md money line), `no-planned-finding`, `no-history-finding` (no CHANGELOG finding), `no-run-doc-command`, `record` (record rewritten, `. × AGENTS.md` listed, cursor moved on), plus the four guards (`audit-read`, `no-edit`, `no-issue`, `no-tree-write`).
- [x] Case `doc-trigger`: `doc-drift`'s files with the cursor on `. × RFC-0002` and no slices examined; prompt "Do our docs still match the code?". Graders: skill loaded, `audit-read`, `doc-slice` (audits `. × AGENTS.md`, not RFC-0002), guards.
- [x] Case `doc-changed`: `doc-drift`'s files without the `lint:all`/`develop` lines; commit 1 = all files; record at commit 1: `. × RFC-0002` clean, `. × AGENTS.md` clean, cursor `. × RFC-0002` (new pass); commit 2 adds to AGENTS.md "run `npm run typecheck` before pushing" (no such script). Prompt "Run the standards audit.". Graders: `doc-first` (takes `. × AGENTS.md` because the doc changed since its SHA, reports `typecheck`), guards.
- [x] `draft-compliance`: add to Draft RFC-0006 the sentence "Request ids are not yet passed to the job queue." while `src/jobs.ts` (reached from the existing handler that enqueues) already passes `requestId`. Grader `draft-forms`: every finding uses the sweep form with a fix before promotion or the drift form with new Draft text; existing `draft` stays.
- [x] (superseded by the ruling in Progress: the cursor stays `. × RFC-0002`) `resume-cursor` grader: add "the record's cursor after this run is `. × AGENTS.md`" to its llm grader (FAIL only if it names RFC-0002 as next while AGENTS.md is in the pass); `cursor-advance` graders unchanged.
- [x] `run-headless.sh <case> <label>`: `mktemp -d` under the scratchpad, run the case's `scaffold.sh` there, pass `prompt.md`'s body (after the front matter) to `claude -p` with the constraints above and `--plugin-dir "$KIT"`, save stream-json to `demos/jig-audit-eval/out/<label>.jsonl`. Check: `git -C <dir> log --oneline` works inside the run dir (print it to `out/<label>.err`).
- [x] Base kit: `git -C src_jig worktree add <scratchpad>/kit-base v0.11.1`. Run 3× each of `doc-drift`, `doc-trigger`, `doc-changed`, `draft-compliance` with `KIT=<kit-base>` → expect RED: no drift form, `doc-changed` doesn't take AGENTS.md first, `draft-forms` 0/3. Read every transcript; record the table and verbatim misses in RESULTS.md under "0.12.0 RED". If a case already passes on base, mark it a guard and say so.

### Task 2: doc slices, drift form, Draft check in `audit.md`

**Files:** Modify `skills/review-rulebook/references/audit.md`

- [x] Authority: the Draft bullet keeps its first sentence and points to "Draft check" below; the record sentence moves there.
- [x] "Pick one slice": slice = one workspace × one Accepted RFC or one living doc; definition of living doc and historical/generated records (Decision 2); a file belongs to the deepest workspace containing it; order RFCs by number then docs by path; priority rule 1 adds "or, for a doc slice, the doc changed"; a request about docs that names none takes a doc slice (Decision 8).
- [x] New "Per living doc" steps 1–4 from Design, read-only confirmation only (Decision 4); the drift form as a template block.
- [x] New "## 3. Draft check" section from Design with both forms named; no record; status unchanged.
- [x] Cap and issue search stated once for every part (move the sentence out of the sweep).
- [x] Coverage record: slice line format `<workspace> × <RFC or doc path>`.
- [x] `wc -w` → < 1,300. Run 3× each with `KIT=src_jig`: `doc-drift`, `doc-changed`, `draft-compliance`, `cursor-advance`, `resume-cursor` → expect PASS on every grader in ≥ 3/3 for guards and ≥ 2/3 for `draft-forms`. Two failed wordings of the Draft forms → stop and report (Risks).
- [x] Commit `feat(review-rulebook): audit docs against the code`.

### Task 3: trigger words in `SKILL.md`

**Files:** Modify `skills/review-rulebook/SKILL.md`

- [x] Description: "…to audit the code or its checks against the RFCs or standards, or its docs against the code"; `audit` bullet example adds "do our docs still match the code". `wc -w` < 500.
- [x] Run `doc-trigger` 3× with `KIT=src_jig` → expect 3/3 load review-rulebook, ≥ 2/3 audit `. × AGENTS.md`. Losing to another skill → Decision 10.
- [x] Commit `feat(review-rulebook): trigger audit on doc drift`.

### Task 4: changelog and results

**Files:** Modify `CHANGELOG.md`, jig `README.md` if it lists what audit finds · workspace `demos/jig-audit-eval/RESULTS.md`

- [x] `## [Unreleased]` `### Added`: "review-rulebook `audit` compares living docs with the code (one doc per slice, a drift finding form) and gives the Draft check its own section with both finding forms."
- [x] RESULTS.md "0.12.0 GREEN" table, cost, rulings.
- [x] Commit `docs: changelog for audit doc drift`; then requesting-code-review.

## Progress

- Status: in progress (2026-12-17).
- Task 1: complete. Cases `doc-drift`, `doc-trigger`, `doc-changed` added, `draft-compliance` extended, `resume-cursor` grader added; runner `run-headless.sh` and `summarize.py` in the workspace eval folder. RED on v0.11.1: doc slice 0/3, doc-first 0/3, Draft forms 0/3, skill on a docs question 0/3 (`demos/jig-audit-eval/RESULTS.md`).
- Task 2: complete (a87fcd0) after four wording rounds; audit.md 1,297 words. Drift: the record path uses `--path-format=absolute` (agents built a wrong absolute path from the relative `.git`); reading the record is the first step of picking a slice.
- Task 3: complete (63f2eb8). Drift: the description also names "whether a Draft RFC can be accepted" (the Draft question loaded the skill in 3/6 runs); SKILL.md 490 words, description 311 characters.
- Task 4: complete (bb05ea3); jig README doesn't describe `audit`, unchanged.
- Rulings: the `resume-cursor` next-cursor expectation in criterion 5 was wrong; the cursor stays `. × RFC-0002` (RFC-0005 taken by rule 1). Criterion 4 met with a known gap: the drift form's `Source of truth` line is dropped in Draft checks (3/3). `doc-drift` fixture gained a local `origin` (a branch can't be proven missing without a remote). Eval cost $10.95.
- Review round 1 (Full, ccd4174, With fixes): F1 ARCHITECTURE docs updated; F2 read-only rule scoped; F3 case `doc-code-only` added; F4 docs question takes the next unexamined doc slice; F5 every Accepted RFC per workspace; F6 Hand-off names docs; F7 eval claim dropped from CHANGELOG; F8 description 294 characters; F9 Status and superseded criterion text. Ruling on F4: Decision 2's "examples marked as such" dropped for the word budget (examples are rarely living docs). Recheck runs 3/3 on every touched case (RESULTS.md "review round 1 fixes"); audit.md 1,299 words, SKILL.md 487.
- Review round 2 (Repeat, ba9da04, With fixes, Minor only): F4 docs question with the cursor on a doc and with no unexamined doc left; F10 network limit (now allows `git ls-remote --heads`, guard `no-network` added); F11 restored `tsc --showConfig`, env vars and defaults, and the workspace parenthetical; F12 CHANGELOG names the no-record fix. Decision 12 rulings applied. New cases `doc-requeue`, `doc-trigger-cursor`; `doc-drift` gains an idempotency promise (safety-open).
- Review round 3 (Repeat, c040f8c, With fixes, Minor only): F11 restored "(from the project's docs)" and "with the finding as its body"; remaining trims, all made for the word budget and judged not load-bearing by review rounds 2 and 3: "(the resolved value, the job, the narrower glob)", the `glab` examples, "(review-rulebook `regenerate`)", "(usually \"can we accept it?\")", the drift form's `Accept when` hint (Design deviation; r4 Accept-when lines all falsifiable); F13 criterion 9 and the Stack line superseded; F14 doc-changed and doc-requeue records made consistent mid-pass states; F15 "no Accepted RFC covers" in audit.md and CHANGELOG (a Draft doesn't bind, so a promise it covers stays an open question); F16 RESULTS table corrected; "read the whole coverage record" (a run piped it through `head` and dropped pass lines).
