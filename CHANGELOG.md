# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.14.0] - 2026-12-19

### Added

- ci-quality-gates result-checks §6, Desktop: native Windows and Linux UIs get an accessibility check and a large-text run in their UI tests, as web and mobile do. Windows: Axe.Windows over UI Automation (FlaUI or Appium's WinCore driver), failing on any window's `ErrorCount`, and Windows text size at 200%. GTK 4 and Qt, which have no maintained auditor: role and name assertions, and `gtk-xft-dpi` or the application font at twice the size. The run asserts the size took effect and fails when a key control, scrolled into view, leaves its window or the screen's work area at the smallest supported screen. The rows come from the frameworks' documentation and haven't been run on a Windows, GTK or Qt runner; the text says so. brainstorming's screen line and desktop-development's verification name them, with Electron and Tauri on the web steps. On a WPF and a GTK window change, designs proposing both checks went from 0 of 6 to 6 of 6.

### Fixed

- ci-quality-gates result-checks §6, iOS large text: a key control that is not `isHittable` fails the run. The audit sees only the elements on screen, so a control pushed off screen by large text passed.
- review-rulebook generator: a regenerated rule that ended with an `Except:` covering one clause now gets the exception moved inside that clause, shown as a before and after example. Regenerating over a 0.12.0 rulebook left it last in 2 of 6 cases on 0.13.1, 0 of 6 now.
- executing-plans: Progress takes one `Seen red:` or `Characterization:` line per new test, copied verbatim from the implementer's report, and the PR body copies them from Progress at the task file's last commit. On a two-task plan run through implementer subagents, every implementer reported one line per test, but Progress merged them into one line per task (3 of 3) and the PR body summarized them; now 4 of 5 runs keep one line per test in Progress and 5 of 5 in the PR body.

## [0.13.2] - 2026-12-18

### Fixed

- using-skills, always true: a test seen failing counts only when an assertion fails; a missing module or symbol is an error, so it gets a stub that returns a wrong value first. Agents implementing a task file whose plan has no stub step often never load test-driven-development (on 0.13.1, 4 of 5 loaded only implement or executing-plans and 1 loaded nothing), so its stub rule never reached them: in 10 runs only 2 saw an assertion fail before the implementation, and the 5 kept traces all took the missing module as their red. With the rule in the session-start bootstrap, 5 of 5; a task file with a writing-plans plan (which already has the stub step) stays at 5 of 5.

## [0.13.1] - 2026-12-18

### Fixed

- review-rulebook generator: regenerating rebuilds every rule by the current generator, its sources changed or not. 0.13.0 said regenerating merges over-split rules once, but over an unchanged corpus 2 of 3 runs kept all of a 0.12.0 rulebook's 33 rules unmerged; now 6 of 6 merged them (to 12–23), 5 of 6 under new IDs, with every absorbed ID listed as retired.
- review-rulebook generator: an exception to one clause sits inside that clause (`(except …)`), also where a previous rule put it last; `Except:` only ends a rule whose every clause it covers. Before, two of the tests cluster's one-clause exceptions (RFC-0005's vendor seam, RFC-0019's synthetic events) ended their rules as a rule-wide `Except:` in 5 of 6 cases; now 0 of 6 on fresh generation and 2 of 6 when regenerating over a 0.12.0 rulebook.
- review-rulebook `audit`: a docs question audits one doc per run and names the others as not examined yet (4 of 6 runs folded several docs into one slice; now 5 of 5), and the coverage record is read with one exact command (agents built the path from the relative `.git`, missed the record and overwrote it) and written for a docs question too.
- review-rulebook `audit`: a doc slice never runs a command that loads the project's code or config, a project's tool (`npx vitest list`) included, and counts tests by reading (seen in a live run).

## [0.13.0] - 2026-12-17

### Changed

- review-rulebook generator: a rule answers one coarse review question of its source and gathers every clause of that source that answers it, from any section, citing each section; questions come a handful per source, and the line that made one rule per section usual is gone. Validation names the question each rule answers and merges rules of one source that answer the same one. Regenerating an existing rulebook merges over-split rules once, so some IDs retire: the Rulebook report now lists each retired ID with the rule that holds its obligation. On the fortune-os corpus (45 RFCs, 9 principles): 599 rules → 316–317 (fortune-os's own rulebook has 300), 507 KB → 416–419 KB; on a three-RFC cluster 33–47 rules → 14–17 (fortune-os 12).
- review-rulebook generator, cluster mode: a deferral is a clause a worker didn't write because another cluster should, reported one line each; a link to another cluster's rule is a reference, not a deferral. Assembly confirms every deferral in the target cluster's rules or reports it as left out with its reason, never a sample, and the report lists every one. On the full corpus the assembler went from four examples, saying it hadn't confirmed each deferral, to 148 deferrals checked, which found and closed five lost clauses.
- review-rulebook generator: no labels where a direct clause is shorter, and a table only where it costs fewer tokens than prose. A rule splits only for different severity or activation, no longer for verdicts reported separately. A deferral no cluster wrote is written by the assembler when the clause is admitted.

### Fixed

- review-rulebook `audit`: the cursor skips a slice already examined in this pass (taken ahead of it), instead of examining it again when it gets there (eval 2/3 → 5/5).
- review-rulebook `audit`: the Draft check's drift form has no `Source of truth` line, since the code already does what the Draft says is "not yet" (agents dropped it in every run).

### Security

- review-rulebook `audit`: resolving a linter config (`eslint --print-config`) runs the project's config code, so it runs only on code the user controls; on code they don't (a fork's branch, a third-party clone) the audit reads the config chain and says the result is unverified.

## [0.12.0] - 2026-12-17

### Added

- review-rulebook `audit` compares living docs with the code. A slice is now one workspace × one Accepted RFC or one living doc (README, AGENTS.md, `docs/**`, runbooks, `guide/`; historical records such as a CHANGELOG are never drift), in the same pass and coverage record. Each claim a doc makes (commands, paths, keys, branches, behavior) is traced to the code and confirmed with reads and read-only commands only; a claim that no longer holds is reported in a new drift form (Claim / Actually / Source of truth / Fix / Accept when). Where a doc agrees with an Accepted RFC and the code doesn't, the code is wrong; a security or money property a doc promises, the code lacks and no Accepted RFC covers is an open question, not drift. A changed doc's slice goes first once per pass; "do our docs still match the code?" triggers the audit and takes a doc slice.
- review-rulebook `audit`: the Draft check ("can we accept it?") is its own section: code that isn't ready is reported in the code form with what to fix before promotion, RFC text that lags the code in the drift form with the new Draft text.

### Fixed

- review-rulebook `audit` resolves the coverage record's path with `git rev-parse --path-format=absolute --git-common-dir` (the relative `.git` led agents to write the record into another folder), and treats only a missing file as no record (agents restarted the pass with a record present).

## [0.11.1] - 2026-12-17

### Fixed

- ci-quality-gates' result checks §6, Flutter large-text row: text laid out with `softWrap: false` (Material `Tab` labels, for one) and clipped sideways throws no error and leaves `didExceedMaxLines` false, so the row now also fails when the text's `size.width` is below its `textSize.width`, the comparison `RenderParagraph` itself uses to decide to clip (such text is laid out at unbounded width and clipped to the constraints).
- review-rulebook `audit`: a Draft check ("can we accept it?") writes no coverage record, since a Draft isn't part of the pass. A live run on a real repository showed agents already skip it, each with a different reason.

## [0.11.0] - 2026-12-17

### Added

- review-rulebook `audit`: an on-demand, read-only audit of what diff review never sees. Part 1 re-proves each requirement the rulebook left to a check: the check exists for every path in its scope (a linter's resolved config read through the tool, `eslint --print-config` and the like, never the config source), runs on every PR/MR and blocks the merge, and covers the whole requirement; a lost or narrowed check is a finding (restore it, or regenerate so the rule returns). Part 2 sweeps existing code against the Accepted RFCs one slice (workspace × RFC, the root counting as a workspace for files outside the others) per run: each clause with its exceptions, the live caller, a counterexample before accepting, at most three findings across both parts, a sweep finding with the clause, the exception checked, the caller, the evidence, the smallest fix and an acceptance check. A coverage record in `<git-common-dir>/jig/standards-audit.md` keeps the place: the next run takes the slice the cursor names, a slice whose RFC changed, or that gained files from a workspace change, since it was examined goes first (a dependency or version bump doesn't count), and each full pass revisits every slice against the current code. The audit never changes the working tree; the record is its only write. A Draft is audited only when asked, as what to fix before promotion; setup's step 7 points to it. Findings are shown, never filed without the user's yes. Modeled on fortune-os's Standards research rotation and its lint-coverage method. The eval behind it (3 runs per case, base v0.10.0 → this release): the config resolved with the tool 0/3 → 3/3; a money sweep that also says the check audit needs a regenerated rulebook 0/3 → 3/3, with the coverage record written 0/3 → 1/3 (the eval sandbox blocked it in the other two runs, a permission refusal under `.git/` and a failing `git`; both said so); resuming from the record at the changed slice 1/3 → 3/3; a Draft's gaps as promotion prerequisites 3/3 → 3/3.
- The generator records each requirement it leaves to a check in `CODE_REVIEW_CHECKS.md` at the repository root (requirement with its source link, the check with its config file or CI job, the paths it covers), outside `code-review/` and the scope index, so reviewers never load it and the audit can re-prove it. `rulebook-check` checks the file when present (generated notice, source links and anchors, no rule definitions, the line limit but not the file limit, since reviewers never load it) and counts it as rulebook output for freshness.

### Changed

- review-rulebook's generator, after a full-corpus run on fortune-os lost clauses: a directive keeps its authority under "Resolved questions", "Open questions", notes and tables too; in cluster mode a worker lists each clause it defers to another cluster, and the report lists every deferred clause with the rule that holds it or why it is left out; the report carries each worker's validation cases as reported; the check runs with `--base origin/<base>` whenever that ref exists; the core's scope index sits under `## Scope index`; example paths in rules are plain code, never link syntax. On the rerun (Sonnet, 45 RFCs and 9 principles) the dropped dunning rule returned, the deferred docs clause was accounted for, and both jig's check and fortune-os's own rulebook check passed.

## [0.10.0] - 2026-12-16

### Added

- Mobile UI checks: ci-quality-gates' result checks §6 gets a "Mobile" part: an automated accessibility check in the UI tests the project already has (Compose `enableAccessibilityChecks()`, Espresso `AccessibilityChecks`, XCUITest `performAccessibilityAudit()`, Flutter `meetsGuideline`), with each one's limits, and a large-text run instead of the 320 px reflow check (WCAG 1.4.4), with how to set the size and what fails per stack (Compose `FontScale(2f)` with `assertIsDisplayed` and `hasVisualOverflow`, Android Views' font scale with `isCompletelyDisplayed`, the ellipsis count and text taller than its area, iOS's largest accessibility content size with the `.dynamicType` and `.textClipped` audits, Flutter `TextScaler.linear(2)` with `takeException`, `didExceedMaxLines` and the intrinsic height), and what to propose when the UI tests can't host a check (Robolectric only with native graphics, no device UI tests, React Native); the lint table adds React Native (`eslint-plugin-react-native-a11y`, ESLint 8 and older) and SwiftUI (SwiftLint's opt-in accessibility rules). mobile-development's verification ladder proposes the check when the project has none, and brainstorming's design for a screen change (web or mobile) names the project's layout and accessibility check or proposes it, unless AGENTS.md lists it as `Not wanted:`. The eval behind it: a design for a new button and dialog on a Compose or SwiftUI screen proposed neither check in 0 of 6 runs before, and both in 6 of 6 after; the rule in mobile-development alone changed nothing (the agent reads only brainstorming while designing), and a brainstorming line without the named checks got the SwiftUI case to 1 of 5, against 5 of 5 with them.

## [0.9.5] - 2026-12-16

### Changed

- test-driven-development starts only after the user approved the change's design: a task file whose `Status` is design approved or later, or their yes to a short design in this conversation; a request that spells out every detail is not that yes, so the agent replies with the short design instead. For a bug, systematic-debugging's Phase 4 now starts with a stop: the proven cause and the proposed fix, then the user's yes ("fix it" asked for a fix; it didn't approve yours), with a red-flags row for it. Already approved, with no new stop: a fix for a check that failed, or a review finding, on the branch or PR/MR of work the user approved (its task file's `Status`, their yes in the conversation, or the PR/MR they asked the agent to follow or fix), and a dispatched subagent's one task when it is a plan task or its prompt says the user approved it; a failure on the base branch or in merged code is a bug like any other. dispatching-parallel-agents tells a writer that fixes bugs whether the user approved the fix. implement's step 2 shows a "short design" (it said "short plan"), so its yes is the one test-driven-development asks for. using-skills routes such a request to brainstorming and only an approved design to test-driven-development. The eval behind it: a fully specified rename asked for in chat was implemented at once in 3 of 3 runs before, in 0 of 3 after (each replied with a short design and asked for approval); with an approved task file the agent still implemented without asking again in 3 of 3; a bug reported in chat or a test red on the base branch was fixed at once in 6 of 6 runs before, and stopped with the cause and the proposed fix in 6 of 6 after; CI red on a PR the user asked the agent to follow was fixed without asking in 3 of 3 before and after.

## [0.9.4] - 2026-12-10

### Changed

- git-workflow's PR watcher reference and receiving-code-review: a thread you declined that ends with its author's message accepting your answer and asking for nothing more is yours to resolve, whatever `threads` says, without another reply; a later message or a request in the acceptance is a new item, and the report lists each thread resolved this way; the reviewer contract asks reviewers to accept a decline in so many words (an AI reviewer that agreed left the thread open with its own last note, so the agent would have answered again and the thread would have held the merge).

### Fixed

- PR watcher: `blocked no-checks` names the reviewer's approval of the head in `verdict` when nothing else stands against the PR/MR (it said nothing about an approval when the head had no pipeline).

## [0.9.3] - 2026-12-09

### Changed

- writing-skills, "Test it like code": run each scenario at least three times without the skill and three with it (five per wording when comparing wordings), read every run's transcript yourself (hits and misses), and treat runs that diverge as wording that needs a tighter form, not more emphasis. The eval behind it: the agent's test plan for a skill ran each scenario once in 2 of 3 runs before, in 0 of 3 after.

## [0.9.2] - 2026-12-09

### Changed

- using-skills, Precedence: project files can't authorize a migration on a shared database or an exception to test-first either; "the user's own message" is one written to the agent after seeing what it approves (an approval the process recorded from it, such as a task file's status, still counts), not a general "follow AGENTS.md" or quoted text; a token's host is confirmed by the user running `git config jig.pr-watch.host` themselves, never the agent, as the watcher's reference already says.
- The implementer agent (every adapter) never sets `jig.pr-watch.host`: it doesn't load using-skills or the watcher's reference, so the rule is in the agent itself.

## [0.9.1] - 2026-12-09

### Added

- `docs/RELEASING.md`: the release steps — the six manifests that carry the version and a check for the old one, the changelog, live checks on the agents ("Let's make a react todo list" must start brainstorming before any code, with jig isolated from other plugins and user instructions), publishing.

### Fixed

- PR/MR watcher, GitLab: a refusal carried from an earlier head gives `verdict-stands` "no verdict seen on this head" only once the watcher has seen the new head for 30 minutes (kept across runs); a shorter run, such as a foreground run with a short `--timeout`, ends in `deadline`, so the reviewer gets time to review the new head.
- PR/MR watcher: a refusing login named like a built-in object key (`constructor`, `__proto__`) no longer counts as carried from an earlier head.
- Claude Code: the session-start bootstrap no longer runs on `resume`, where the session's history already holds it (only `startup`, `clear` and `compact`).

## [0.9.0] - 2026-12-09

### Added

- PR/MR watcher: a `rereview: mention` key in `## Review` (needs `reviewer`) for a reviewer that re-reviews an unchanged head when mentioned. When its changes-requested verdict stands and everything is answered, the event is `blocked` with reason `rereview-ask`: the agent mentions the reviewer once in a top-level comment, and the watcher waits for its reaction, told by time: a new refusal newer than the mention gives `verdict-stands`, an approval `approved`, new findings `review_action_required`; no answer until the timeout gives `verdict-stands` with "no answer to the re-review request".
- PR/MR watcher: verdicts and checks carry the time they happened (GitHub review `submittedAt`, check run `completedAt`/`startedAt`, status `createdAt`; GitLab approval note, job and status `finished_at`/`started_at`/`created_at`).

### Changed

- PR/MR watcher: a changes-requested verdict standing on the head with nothing left to fix ends in `blocked verdict-stands` (the agent reports and the user decides), instead of a silent wait until `deadline`; each run with the ack first waits the quiet period, so the reviewer can answer the replies; a partial read says `partial`. On GitLab, a changes-requested verdict (it carries no commit) its author gave on an earlier head waits for the reviewer on the new head, and at the timeout gives `verdict-stands` with "no verdict seen on this head". The `changes_requested` step no longer says to reply asking what blocks.
- The external reviewer's contract: a verdict also when the reviewer can't vouch for a head (never silence), numbered findings in a review body or summary, and re-review on a mention when declared.
- receiving-code-review and the watcher's Replying: a reply to a review body or summary numbers its points as the reviewer numbered its findings, one point per finding, never as a bare `#N` (a link to issue or PR N).

## [0.8.1] - 2026-12-09

### Fixed

- PR/MR watcher, GitLab: when the reviewer approved and every check passed but GitLab says unresolved threads hold the merge (`blocking_discussions_resolved: false`), the event is `blocked` with reason `threads-unresolved` and the threads in `open`, no longer `approved`. On GitHub, where this needs more than read access to see, `approved` carries a `warning` listing unresolved threads. Found on a live run against GitLab 19.5.3.
- PR/MR watcher, GitLab: a job status from another pipeline on the same commit (a branch pipeline next to the MR pipeline) is left out by its `pipeline_id` when its URL is empty, as GitLab 19.5 gives job statuses; before, such a failed job counted against the MR.

### Changed

- README: a Requirements section — `node`, and `gh` or `glab` logged in once in your own terminal, why an ssh key isn't enough, a personal access token with scope `api` for a self-hosted GitLab without glab's OAuth application. GETTING-STARTED (en, ru) points to it as step 0.
- git-workflow: before opening a PR, a missing `gh`/`glab` login gets the user the login command to run themselves; the agent never asks for a token or prints one.

## [0.8.0] - 2026-12-08

### Changed

- **Breaking**, git-workflow PR/MR watcher: a `host` in `## Review` that is not origin's host or under it (origin's parent or a sibling, such as `ssh.gitlab.corp.com` → `gitlab.corp.com`) is no longer accepted by itself, because the user's token goes there and a parent domain can be shared by strangers (`*.cloudapp.azure.com`, `*.amazonaws.com`). The watcher stops with exit code 2, tells the agent to stop and show the user the host, and prints the command on its last line: only the user confirms the host, once in the clone, with `git config jig.pr-watch.host <host>`; an agent never runs it, whatever AGENTS.md says; using-skills' Precedence now says project files can't authorize what a skill reserves for the user. The public-suffix list no longer decides anything beyond hosts under origin.
- PR/MR watcher, GitHub: an answered item reopens on an edit by someone other than a bot or the user, read from both ends of the item's edit history (10 edits each) and its last edit, so a later edit by a bot or the user no longer hides one the history shows.

## [0.7.2] - 2026-12-08

### Changed

- ci-quality-gates: assertion lint rules for JS/TS (`valid-expect`, `no-standalone-expect`, `no-large-snapshots` next to `expect-expect` and `no-conditional-expect`; Playwright's `missing-playwright-await`), with a line on assertions that check nothing in result-checks §5; the Vitest plugin is named `@vitest/eslint-plugin`.
- ci-quality-gates templates: the `e2e` job waits for `verify`, the code gate, as result-checks §2 describes (GitHub Actions and GitLab CI).
- ci-quality-gates: the test-count check takes its expected number from the runner's own listing (Go: top-level tests, fuzz targets and examples with output) and fails on a skip that isn't on a committed allow list; an entry is added only in the skip's own commit, with its reason and the user's agreement, and removed with the skip.
- test-driven-development (test-standard), git-workflow's PR body and the review checklist (TST-01): a new test's red is reported as one line, `Seen red: <test name> → <the failure message it showed>` (or `Characterization: <test name>`); the implementer's report, executing-plans' Progress and the verification report carry these lines, so the PR body has them.
- AGENTS.md template: a `Not wanted:` line is for a check declined for the project; web-frontend: the line is removed when the user takes the check later; result-checks §6: the EN 301 549 §9.1.4.10 note for fixed-screen devices, as in web-frontend.

## [0.7.1] - 2026-12-08

### Added

- ci-quality-gates (`references/result-checks.md`): a check the user declines is recorded in AGENTS.md `## Rules` as `Not wanted: <check> (<date>; <reason>)` and not proposed again until the user asks or the reason stops holding; brainstorming (when the user rules a check out while designing), the AGENTS.md template and web-frontend's layout-check step say the same.

### Changed

- web-frontend (`references/design-system.md`) and brainstorming: new UI in a project with existing UI follows the look the built screens set; a `design.md` is written only when the user asks. 0.7.0 proposed recording the current look, and in the eval the agent never did.
- web-frontend and result-checks §6: a web UI on a device with a fixed screen and zoom locked (POS, kiosk) is checked at that device's viewports and gets a large-text mode instead of zoom (EN 301 549 §5.1.4); 320 px stays for every web UI the user can zoom. Skipping 320 px on such a device is jig's choice: where EN 301 549 conformance is required, its §9.1.4.10 still asks for reflow at 320 px.
- result-checks §6: a disabled control is one with `disabled` or `aria-disabled="true"`, stated once.
- git-workflow PR/MR watcher (`pr-watch.mts`):
  - on GitHub, `reviewer: X[bot]` counts only the app, not a user account named X (a plain `X` matches either, as before; on GitLab the suffix still doesn't matter); app check sources are spelled `X[bot]`;
  - a review body or comment that someone else edits after the agent's answer opens again; an edit by a bot or by the user's own login doesn't, and GitHub shows only the last edit, so a later one of those hides an earlier person's edit (GitHub only for now);
  - GitHub pull requests with more than 100 reviews (every thread reply is one) are read back page by page, up to 1,000, instead of ending `blocked partial`;
  - `host`: an origin right under a two-label public suffix (`company.co.uk`, `corp.com.au`) no longer accepts a sibling host (`evil.co.uk`); a host under origin's own name (`gitlab.company.co.uk`) is accepted, except under a single-label origin, which allows only itself; a trailing dot is ignored;
  - a run from a subfolder reads the root AGENTS.md when the clone has no `origin/HEAD`, `origin/main` or `origin/master`;
  - `head-moved` allows its own two minutes of push lag instead of reusing `--quiet`.

## [0.7.0] - 2026-12-07

### Added

- web-frontend (`references/design-system.md`): before new UI in a project with no `design.md` or design-system docs, settle the design context: with no UI yet, a short brief and 2–3 named directions for the user to pick, then a short `design.md`; with existing UI, no new direction: the current look written down in a `design.md`, with the user's yes. brainstorming points there while designing new UI; mobile-development and desktop-development point there too.
- web-frontend: visual honesty: no invented reviews, figures, addresses or phone numbers presented as real (placeholders are marked), no decoration that hides the product, no emoji as icons, no gradient or accent colour by habit.
- ci-quality-gates (`references/result-checks.md` §6): a UI layout and accessibility check to propose: the stack's accessibility lint rules, two layout assertions (no sideways scroll, no covered control) inside the project's existing end-to-end scenarios per target viewport, and axe only when the product needs it.

### Changed

- web-frontend: accessibility thresholds with their WCAG 2.2 sources (contrast, reflow at 320 px, text resize, labels, hover-only actions, target size) and CLS; the project's layout and accessibility check joins rung 3 of the verification ladder; review points add invented content, placeholder-only labels, hover-only actions and raw colours outside tokens.
- ci-quality-gates: result-checks sections from "Commit messages" on are renumbered §7–§11.

## [0.6.0] - 2026-12-07

### Added

- Claude Code, Cursor, Gemini CLI, Kimi Code and Devin CLI load `using-skills` at session start: Cursor through a session-start hook plus an always-on rule with the process, Gemini CLI by importing the skill in the extension's `GEMINI.md`. One bootstrap script serves Claude Code, Cursor and Devin CLI (Devin: assuming it runs plugin hooks from the plugin's folder, which its docs don't say). Codex and other agents still start from the project's AGENTS.md block.
- Kimi Code and Devin CLI plugins: install with `/plugins install https://github.com/rkaliev/jig` or `devin plugins install rkaliev/jig`.
- using-skills: tool maps for Codex and Gemini CLI; Kimi's is in its manifest.
- onboarding-existing-codebase: in an OpenCode project, offers to load `using-skills` in every session through `instructions` in `opencode.json`.

### Changed

- brainstorming asks only what changes the result and states the rest as calls you can correct; process calls are its own. When the request doesn't say why, that comes first, as an open question with no options or examples; a choice it can name comes with options, trade-offs and a recommendation; on the Bounded path, when nothing is open, it is told to make the short design its first reply. On the Architectural path a builder check (`brainstorming/references/builder-check.md`) has a fresh subagent read the task file as its implementer before you review it.
- using-skills: requirements in a file or ticket route to test-driven-development, so a change described only in chat is meant to go through brainstorming; a detailed chat request still reads as a spec and goes to test-driven-development (known gap).
- choosing-a-stack: a stack choice the user hands over is the agent's call, stated as such.

## [0.5.2] - 2026-12-06

### Fixed

- ci-quality-gates: the Ruff baseline for old code is `--add-noqa` with a reason, so the suppressions it writes no longer break the reviewer's rule against suppressions without a written reason, and `RUF100` fails the gate on a suppression that is no longer needed.

## [0.5.1] - 2026-12-06

### Added

- ci-quality-gates: result checks propose the stack's own complexity lint rules (cyclomatic or cognitive complexity, nesting depth, function length, nested ternaries) as errors in the code gate, with the limits chosen with the user, off for tests and, in an existing project, on new code only through the tool's baseline. `choosing-a-stack` proposes them for a new project.

## [0.5.0] - 2026-12-05

### Added

- git-workflow: a PR/MR watcher for projects with an external reviewer (a review bot or an AI review job in CI), on GitHub and GitLab, self-hosted included. A project declares the reviewer in an AGENTS.md `## Review` section (`reviewer` login and/or `check` name, `threads`, `required-checks`, `host`), read from the base branch so a branch never sets the rules it is judged by. After a push the agent runs `scripts/pr-watch.mts`, which only reads through the user's own `gh` or `glab` login and wakes the agent with one event: `checks_failed`, `conflict`, `changes_requested`, `review_action_required`, `approved`, `merged`, `closed` or `blocked` with a reason. A handled event is acknowledged and never returns for the same evidence. The agent fixes or replies, runs it again, and stops at the reviewer's approval of the current head; the merge stays with a person.
- `references/pr-watch.md`: the `## Review` format, what to do on each event, how to reply and resolve on both platforms, and the contract an external reviewer must meet.

### Changed

- receiving-code-review: a reply to a review body links it; threads are resolved by the reviewer unless `## Review` says `threads: agent`.
- ci-quality-gates: an external reviewer's job stays out of the `gate` job.
- The onboarding AGENTS.md template has an optional `## Review` section.

## [0.4.0] - 2026-12-04

### Added

- `review-rulebook`: a project's RFCs and principles generate a compact review rulebook, `CODE_REVIEW.md` plus scope files in `code-review/` loaded by what a change touches; Accepted RFCs block, Drafts and principles suggest. Setup brings an existing project's rules into Draft RFCs; `rulebook-check`, which projects copy into CI, fails on a broken rulebook, a blocker without an Accepted source, or a rulebook that lags the RFCs a branch changed.
- The reviewer applies the rulebook from the base revision, cites rule IDs, lists the rules it loaded, and checks a branch's new rulebook against its sources; the author checks the diff against it before review.
- CI templates: the rulebook check for GitHub Actions and GitLab CI.

### Changed

- **Breaking:** RFCs (`rfc/NNNN-slug.md`, with status, version and Changelog) and principles replace decision records (`docs/decisions/`). To migrate, ask the agent to "set up the review rulebook" (`review-rulebook`): it moves `docs/decisions/` and ADRs into `rfc/` as Drafts and rewrites their links. Until then the reviewer still reads the project's records of decisions (`docs/decisions/`, `docs/adr/` or wherever it keeps them).
- A review finding that should become a rule becomes a Draft RFC or a new version of the RFC that owns the area, in a project with `rfc/`.

## [0.3.0] - 2026-12-03

### Added

- receiving-code-review: a rule proposed from a review finding names when it applies, why, and when to remove it.
- result-checks: a CI step that keeps AGENTS.md within its size budget and its Markdown `@`-imports resolving.

### Fixed

- product-docs: GitLab's three publish jobs share one release rule, so a project that releases on merge changes it in one place; on GitHub, `mobile-videos` and `publish` say to change their rule together.

## [0.2.0] - 2026-12-03

### Added

- `product-docs`: docs for the people who use and support the product, in `guide/`: public and internal parts, five article types, locales with right-to-left, two sites, and `guide-check`, a consistency check projects copy into CI. Once a project has them, features and changes keep them current.
- Screenshots and videos for product docs from the project's BDD or end-to-end scenarios (`@doc:<article>`): committed shots checked on every PR, videos with WebVTT captions built with the site; recipes for the web (Playwright, playwright-bdd) and mobile (Maestro; Cucumber-JS with WebdriverIO and Appium).

## [0.1.1] - 2026-12-03

### Added

- README: install, update, pin or globally install the skills with skills.sh for agents without a plugin, and update a hand-copied install.

## [0.1.0] - 2026-12-03

### Added

- The engineering workflow as Agent Skills that run in any coding agent: process, platform and domain skills.
- `ci-quality-gates/references/result-checks.md`: the result checks the skills propose for a project's stack.
- An AGENTS.md template with the process block, in onboarding-existing-codebase.
- The reviewer and implementer agents for Claude Code, Codex, Gemini CLI, Cursor and OpenCode.
- Packaging: a Claude Code plugin and marketplace (with a session-start bootstrap that loads using-skills), a Codex plugin and marketplace, a Gemini CLI extension, a Cursor plugin and marketplace.
- Docs: ARCHITECTURE and GETTING-STARTED, in English and Russian.

[Unreleased]: https://github.com/rkaliev/jig/compare/v0.14.0...HEAD
[0.14.0]: https://github.com/rkaliev/jig/compare/v0.13.2...v0.14.0
[0.13.2]: https://github.com/rkaliev/jig/compare/v0.13.1...v0.13.2
[0.13.1]: https://github.com/rkaliev/jig/compare/v0.13.0...v0.13.1
[0.13.0]: https://github.com/rkaliev/jig/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/rkaliev/jig/compare/v0.11.1...v0.12.0
[0.11.1]: https://github.com/rkaliev/jig/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/rkaliev/jig/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/rkaliev/jig/compare/v0.9.5...v0.10.0
[0.9.5]: https://github.com/rkaliev/jig/compare/v0.9.4...v0.9.5
[0.9.4]: https://github.com/rkaliev/jig/compare/v0.9.3...v0.9.4
[0.9.3]: https://github.com/rkaliev/jig/compare/v0.9.2...v0.9.3
[0.9.2]: https://github.com/rkaliev/jig/compare/v0.9.1...v0.9.2
[0.9.1]: https://github.com/rkaliev/jig/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/rkaliev/jig/compare/v0.8.1...v0.9.0
[0.8.1]: https://github.com/rkaliev/jig/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/rkaliev/jig/compare/v0.7.2...v0.8.0
[0.7.2]: https://github.com/rkaliev/jig/compare/v0.7.1...v0.7.2
[0.7.1]: https://github.com/rkaliev/jig/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/rkaliev/jig/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/rkaliev/jig/compare/v0.5.2...v0.6.0
[0.5.2]: https://github.com/rkaliev/jig/compare/v0.5.1...v0.5.2
[0.5.1]: https://github.com/rkaliev/jig/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/rkaliev/jig/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/rkaliev/jig/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/rkaliev/jig/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/rkaliev/jig/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/rkaliev/jig/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/rkaliev/jig/releases/tag/v0.1.0
