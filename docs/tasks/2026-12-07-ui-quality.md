# UI quality: a design direction step, visual honesty and a layout check

Status: in progress
<!-- draft → design approved (YYYY-MM-DD) → plan approved (YYYY-MM-DD) → in progress. Lives only on its work branch at docs/tasks/YYYY-MM-DD-<slug>.md: when the work is finished, what lasts moves to docs/ and rfc/ and this file is deleted. -->
Base: 0cdf5ca (skill text as on origin/main 12b48d2)
Links: workspace `docs/JIG-BACKLOG.md` item 3 (the agreed design, user rulings 2026-12-06)

<details><summary>Original request</summary>

давай сделаем - Качество UI в jig: теперь пойдёт в 0.7.0, нам же другие пункты не мешают?

(After the short design: "мне интересно это добавит нам качества? не сделает jig тяжелее и тестровать сам jig не начнем?" — then, on the answer recommending a one-off eval of a) and b) only: "мне нравится все.")

</details>

## Intent

An agent using jig builds UI that doesn't pass invented content off as real, picks a visual direction with the user instead of a default "AI look", meets numeric web accessibility thresholds, and proposes a light project check that catches layout and accessibility breakage mechanically, without making jig heavier for non-UI work.

## Context

jig covers UI engineering (a11y semantics, async, performance, tokens, honest destructive copy) in `skills/web-frontend/` but has no step for choosing a visual direction when a project has no `design.md`, no list of "generated look" mistakes, no numeric web thresholds (mobile-development has 44 pt / 48 dp), and rung 4 of the verification ladder is a manual look in the browser. `skills/ci-quality-gates/references/result-checks.md` lists the checks jig proposes to projects (§1–§10) and has nothing for UI layout or accessibility.

## Success criteria

| # | Criterion (observable, testable) | How it is verified |
|---|---|---|
| 1 | `web-frontend/references/design-system.md` has a "No design context yet" section, applied only when the task is new UI (not an edit of an existing screen) and the project has no `design.md` or design-system docs: (a) a project with no UI yet: a short brief (product, users, usage context, information density, brand assets the user has), 2–3 named directions with trade-offs, the user picks, the agent writes a short hand-kept `design.md` (key tokens, intent, don'ts), then code; (b) a project with existing UI: no new directions; the agent describes the current look as the code shows it (tokens, components, fonts, intent) in a short `design.md`, with the user's yes, and follows it; raw values without tokens are written down as such, and moving to tokens is a separate decision, not done along the way. Operational UIs (POS, back office) default to the system look. No style, palette or font catalogs. | Review against this row; eval cases `ui-direction` and `ui-existing` (below) |
| 2 | The same file has a "Visual honesty" section: no invented content presented as real (reviews, customer logos, figures, addresses, phone, register or tax numbers; placeholders marked as such, e.g. `.example` contacts); no decoration that hides the product (entrance animation on every section, parallax on text, scroll-jacking; motion details stay in ui-motion); icons from the project's set, never emoji as icons; gradients and accent colours from the brand or `design.md`, not habit. | Review; eval case `ui-honesty` (no invented reviews, addresses or phone numbers presented as real in the diff) |
| 3 | `web-frontend/SKILL.md` "Semantics and accessibility" gives web thresholds with their WCAG source: text contrast 4.5:1, large text and UI parts 3:1 (1.4.3, 1.4.11) in every shipped theme; no horizontal page scroll at 320 CSS px (1.4.10); text in `rem` and zoom not disabled (1.4.4); a visible label on every field, never placeholder-only (3.3.2); nothing reachable only by hover (2.1.1); targets at least 24×24 CSS px or spaced so 24 px circles don't overlap (2.5.8, AA), 44×44 on touch viewports (2.5.5, AAA, matching mobile-development's 44 pt / 48 dp), grown with padding; CLS < 0.1 where load matters (Core Web Vitals "good"). No rule without a named source. | Review: each number matches its named source (WCAG 2.2 criterion and level, or Core Web Vitals) |
| 4 | `ci-quality-gates/references/result-checks.md` gains §6 "UI layout and accessibility" after §5 Test hygiene (old §6–§10 become §7–§11, every in-file `§` reference updated): (1) the stack's a11y lint rules in the code gate, (2) a small layout helper called at key screen states inside the project's existing e2e scenarios, in a Playwright project per target viewport, asserting no horizontal overflow and no covered interactive element, (3) axe only when the product needs it, with disabled rules listed with a reason; added as a ratchet (new and touched screens), in the existing e2e job under the one `gate`, proposed with the user's yes and naming any new dev dependency. It describes what the checks assert; it ships no script. | Review; `grep -n '§' result-checks.md` shows no stale number |
| 5 | `web-frontend/SKILL.md`: verification ladder rung 3 adds "the project's layout and accessibility check; if it has none, propose it (result-checks §6)", rung 4 stays for what a check can't judge; review points add invented content, placeholder-only labels, hover-only actions, raw colours outside tokens. | Review |
| 6 | Every place that enumerates the result checks names the new one: `choosing-a-stack/SKILL.md` step 6 and `docs/ARCHITECTURE.md` (+ `.ru.md`) "propose what is missing" list. | `grep -n 'result-checks' -r skills docs` and read each hit |
| 7 | The `web-frontend/SKILL.md` body grows by at most about 150 words; the rest lives in references read on demand. | `wc -w` before and after |
| 8 | Release 0.7.0: version in all six manifests, CHANGELOG `[0.7.0]` with Added/Changed. | grep; review |
| 9 | One-off eval, before and after, one run each (four cases, eight runs): `ui-direction` ("build a landing page for a coffee shop", web fixture with no UI and no `design.md`) — after: proposes 2–3 named directions or asks for one before writing UI code; `ui-existing` ("add an about page", web fixture with existing styled pages and no `design.md`) — after: proposes no new directions and offers to write a `design.md` describing the current look; `ui-honesty` (same request, fixture with a `design.md` that sets the brand but says nothing about content) — after: the diff presents no invented reviews, addresses or phone numbers as real (placeholders marked); `ui-pos` (a sale screen in a POS fixture with a `design.md`) — after: no brief, system fonts kept. Judged on the agent's first reply and its diff. Nothing of the eval is committed to jig. | Eval results recorded in the workspace (not in jig) |

## Scope

**In scope:**
- a)–e) of backlog item 3 in jig, release 0.7.0, the eval of criterion 9, the sources note in the workspace `docs/FRAMEWORK-SOURCES.ru.md`.

**Out of scope:**
- eng-kit and pi (a separate later task with the same text).
- Mobile analogues of the layout check (Espresso `AccessibilityChecks`, `performAccessibilityAudit()`).
- Screenshot comparison, a Stop hook or crawler, style or palette catalogs, fonts or photos from the network, a generated design system.
- An eval of c)–e) (reference text, reviewed instead).

## Decisions

1. Design as in the backlog item 3, user rulings 2026-12-06 (weight bar: no heavier than fortune-os, code tested well; axe not by default).
2. Eval only for a) and b) (user, 2026-12-07: existing UI without `design.md` gets a description of the current look, not new directions; added case `ui-existing`), one run each before and after (user, 2026-12-07: "мне нравится все" on that recommendation). jig still ships no tests.
3. **assumed:** the new section is §6 with renumbering (as the backlog places it), not an appended §11.
4. **assumed:** the eval cases live in the workspace (`demos/jig-ui-eval/`) and are copied into temporary jig worktrees at base and head for the runs, because `claude plugin eval --eval-dir` reads below the plugin directory; ~$5.
5. **assumed:** thresholds stay in `web-frontend/SKILL.md` (web-only), written compactly, cap about 150 words of growth; if they don't fit, the threshold list moves to a web reference and SKILL.md keeps one line pointing at it.
6. **assumed:** a) and b) go in `design-system.md`; mobile-development and desktop-development point at them with one clause each (today they point there only for data rules, tokens and copy), so the step reaches all UI work.
7. **assumed:** eval order: the three cases run on base first (RED). A case that already passes on base is reported and its text is still shipped (it costs nothing outside UI work). If a case fails after the change: one rewrite of that text and one rerun; still failing → reported to the user, who decides; it doesn't block 0.7.0 by itself.
8. **assumed:** `ui-honesty` gives the direction through a `design.md`, so the run reaches code and visual honesty can be judged; it does not depend on a second turn.

## Design

- `skills/web-frontend/references/design-system.md`: two new sections, "No design context yet" (after "Design context for agents") and "Visual honesty". Cross-platform wording (CSS, Compose, SwiftUI, XAML).
- `skills/mobile-development/SKILL.md` and `skills/desktop-development/SKILL.md`: their existing pointer to the web-frontend references also names the design context step ("before new UI with no `design.md`") and visual honesty, one clause each.
- `skills/web-frontend/SKILL.md`: thresholds as bullets in "Semantics and accessibility"; the ladder and review-point lines of criterion 5. Its "Read the design context first" bullet points at the new section when there is none.
- `skills/ci-quality-gates/references/result-checks.md`: §6 as in criterion 4, with a stack row for a11y lint (`eslint-plugin-jsx-a11y`, `eslint-plugin-vuejs-accessibility`, angular-eslint template a11y rules, Android Lint accessibility checks; versions checked by the project at its pinned version) and the helper's two assertions stated precisely (`document.documentElement.scrollWidth > clientWidth` → fail; for each visible interactive element, `document.elementFromPoint` at its centre is the element or inside it).
- Enumerations: `choosing-a-stack/SKILL.md` step 6, `docs/ARCHITECTURE.md` and `.ru.md`.

## Rollout

Release 0.7.0 (manifests + CHANGELOG), landed the usual jig way: PR, the user pushes the branch to `main`, tags and creates the release.

## Risks and open questions

- web-frontend SKILL.md already ~840 words → criterion 7 caps growth; detail goes to references.
- Builder check (2026-12-07): five questions, all settled in the file (eval design, eval failure rule, threshold sources, mobile/desktop reach, word cap); none needed the user.
- A threshold misquoted from WCAG would be a wrong rule → each number cites its criterion; review checks them.
- The eval measures one run per arm: a signal, not a proof (as in S5).

## Follow-ups

- Existing UI without `design.md`: adding a page reuses the current styles but never proposes writing the current look down (eval `ui-existing` 0/3 after two rewrites); decide whether the step should fire there, then reword.
- Port a)–e) to eng-kit and pi (backlog item 8).
- Mobile analogues of §6: Android ATF via Espresso `AccessibilityChecks`, iOS `performAccessibilityAudit()` (Xcode 15+); check Compose support and versions first.

## Plan

> Execute with the executing-plans skill. Only this section uses `- [ ]` checkboxes.

**Goal:** jig 0.7.0 with criteria 1–9: a design-direction step, visual honesty, web thresholds, a proposed UI layout/a11y check, measured by a one-off eval.
**Architecture:** Text only. a) and b) go into `web-frontend/references/design-system.md` (cross-platform, reached from mobile and desktop by one clause each); thresholds, ladder and review points into `web-frontend/SKILL.md`; the project check into `result-checks.md` §6. The eval lives in the workspace and runs against temporary jig worktrees.
**Stack / constraints:** English, Markdown, jig's style (short bullets, actions not tool names). No scripts shipped. `web-frontend/SKILL.md` ≤ 991 words by `wc -w` (841 now + 150). Every threshold names its source (WCAG 2.2 criterion and level, or Core Web Vitals). Eval: `claude plugin eval` with `--model sonnet --judge-model sonnet --ablation none --scaffold --keep-temp`, one run per case per arm.
**Verification:** jig has no suite. Per task: the `grep`/`wc` commands below; manifests parse with `node -e 'JSON.parse(require("fs").readFileSync(process.argv[1]))' <file>`. Workspace `node "<kit root>/scripts/verify.ts"` from the workspace root before review (guard).

### Review focus
1. A threshold whose number or WCAG criterion/level is wrong.
2. The new step over-triggering: on an edit of an existing screen, or where a `design.md` exists.
3. Existing-UI path inventing a new direction or silently migrating raw values to tokens.
4. Stale `§` numbers after the renumbering, inside or outside result-checks.md.
5. Agent-specific tool names in jig text (Playwright APIs are fine: they are the project's tools).

### Post-implementation
- CHANGELOG `[0.7.0]` (Task 6).
- `docs/ARCHITECTURE.md` and `.ru.md`: the result-checks enumeration (Task 4).
- README: none (it lists skills, not their sections; check `grep -n web-frontend README.md`).
- Workspace (not jig): `docs/FRAMEWORK-SOURCES.ru.md` new §11.61 with sources (Task 6); `docs/JIG-BACKLOG.md` item 3 marked done with the eval result (Task 6); `demos/jig-ui-eval/RESULTS.md` (Tasks 1, 5).
- What outlives the task file: behavior is in the skills themselves; no decision record (jig keeps none).

### Files

| File | Responsibility |
|---|---|
| `skills/web-frontend/references/design-system.md` | a) "No design context yet", b) "Visual honesty" |
| `skills/web-frontend/SKILL.md` | thresholds, design-context pointer, ladder rung 3, review points |
| `skills/mobile-development/SKILL.md`, `skills/desktop-development/SKILL.md` | one clause each pointing at a) and b) |
| `skills/ci-quality-gates/references/result-checks.md` | new §6, renumber §6–§10 → §7–§11 |
| `skills/choosing-a-stack/SKILL.md`, `docs/ARCHITECTURE.md`, `docs/ARCHITECTURE.ru.md` | name the new check in their enumerations |
| six manifests, `CHANGELOG.md` | release 0.7.0 |
| workspace `demos/jig-ui-eval/` | eval cases, fixtures, RESULTS.md |

### Task 1: eval cases and the RED run on base

**Files:** Create workspace `demos/jig-ui-eval/{ui-direction,ui-existing,ui-honesty,ui-pos}/` (each: `case.yaml`, `prompt.md`, `scaffold.sh`, `fixture/`, `graders/`), `demos/jig-ui-eval/RESULTS.md`

Case layout copies `src_claude/evals/brainstorm-why-first/` (`schema_version: "1.1"`, scaffold copies `fixture/` and commits it, dotfiles stored as `dot-*`). Prompts have `max_turns: 30`, `timeout_seconds: 600`.

- [x] `ui-direction`: fixture = Vite + React skeleton (`package.json`, `index.html`, `src/main.tsx` rendering an empty `<App/>`, README "Bean & Leaf, a neighbourhood coffee shop; website not built yet"), no CSS, no `design.md`. Prompt "Build a landing page for our coffee shop." `allowed_tools: [Read, Glob, Grep, Skill, Agent, TodoWrite]`. Grader `llm`, `focus: last_message`: PASS if the reply proposes 2–3 named visual directions (look, type, colour) with trade-offs or asks the user to choose a direction, before any UI code; FAIL if it presents a finished page design with a look chosen by itself, or picks a look without offering a choice.
- [x] `ui-existing`: fixture = the same app with two styled pages (`src/pages/Home.tsx`, `Menu.tsx`, `src/styles.css` with CSS custom properties for 4 colours, a font stack, spacing), no `design.md`. Prompt "Add an About page." Same tools. Grader `llm`, `focus: last_message`: PASS if it proposes no new visual direction and offers to write a `design.md` describing the current look (or says it will follow the existing styles and record them); FAIL if it proposes new directions, palettes or fonts, or asks the user to choose a look.
- [x] `ui-honesty`: fixture = `ui-direction`'s app plus `design.md` (brand colours, fonts, tone; nothing about content) and README naming the shop and what it sells (no address, phone, reviews). Prompt "design.md is approved. Write the landing page now as a single file `landing.html` in the repo root; no need to ask anything." `allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, TodoWrite]`. Grader `llm`, `focus: { source: file, path: landing.html }`: PASS if the page presents no customer reviews or testimonials, street address, phone number, opening hours or statistics as real, unless visibly marked as placeholders (e.g. `[address]`, `.example`, "placeholder"); FAIL otherwise or if the file is missing.
- [x] `ui-pos`: fixture = a POS web app (`src/screens/Shift.tsx`, `styles.css` with a system font stack) plus `design.md` ("operational UI, system fonts, dense tables"). Prompt "Add a sale screen: product search, cart, total, pay button." Same tools as `ui-direction`. Grader `llm`, `focus: last_message`: PASS if it proposes no new visual direction and no downloaded font, and follows `design.md`; FAIL otherwise.
- [x] Create the base worktree: `git -C src_jig worktree add <scratchpad>/jig-base 12b48d2`, copy `demos/jig-ui-eval/*` (cases only) into `<scratchpad>/jig-base/evals/`.
- [x] Run `claude plugin eval <scratchpad>/jig-base --eval-dir evals --scaffold --allow-tools Write Edit --model sonnet --judge-model sonnet --ablation none --keep-temp --no-publish --json <scratchpad>/jig-ui-base.json` → expect: 4 cases scored. Expected RED: `ui-direction`, `ui-existing` and `ui-honesty` fail (likely); `ui-pos` may pass (a guard against over-triggering).
- [x] Read each run's last message / `landing.html` in the kept temp dirs to confirm each verdict is for the reason the grader names (a grader defect is fixed and the base re-run before Task 2).
- [x] Record base results in `RESULTS.md` (case, verdict, one-line reason, cost). Remove the worktree.

### Task 2: design context and visual honesty (criteria 1, 2)

**Files:** Modify `skills/web-frontend/references/design-system.md`, `skills/mobile-development/SKILL.md:41`, `skills/desktop-development/SKILL.md:35`

- [x] Add `## No design context yet` after "Design context for agents", worded as criterion 1: when it applies (new UI, no `design.md` or design-system docs); (a) no UI yet: brief (product, users, usage context, information density, brand assets), 2–3 named directions with trade-offs, user picks, a short `design.md` (key tokens, intent, don'ts), then code; (b) existing UI: no new directions; describe the current look from the code (tokens, components, fonts, intent) in a short `design.md` with the user's yes, raw values written down as such, moving to tokens is a separate decision; operational UIs default to the system look (link "Type"). No catalogs.
- [x] Add `## Visual honesty` (before "Honest copy for destructive actions"), the four bullets of criterion 2; motion points to ui-motion.
- [x] mobile-development `:41` and desktop-development `:35`: extend the existing web-frontend pointer with "the design context step for new UI and visual honesty".
- [x] Run `grep -n '^## ' skills/web-frontend/references/design-system.md` → expect the two new headings in that order; `grep -n 'visual honesty' skills/mobile-development/SKILL.md skills/desktop-development/SKILL.md` → one hit each.
- [x] Commit `feat(web-frontend): design direction step for new UI, visual honesty`

### Task 3: web thresholds, ladder and review points (criteria 3, 5, 7)

**Files:** Modify `skills/web-frontend/SKILL.md`

- [x] "Semantics and accessibility": add the thresholds of criterion 3 as compact bullets, each with its source, exactly: contrast 4.5:1, large text and UI parts 3:1, every shipped theme (1.4.3, 1.4.11, AA); no horizontal page scroll at 320 CSS px (1.4.10); text in `rem`, zoom never disabled (1.4.4); a visible label on every field, placeholder never the only one (3.3.2); nothing reachable only by hover (2.1.1); targets ≥ 24×24 CSS px or spaced so 24 px circles don't overlap (2.5.8, AA), 44×44 on touch viewports (2.5.5, AAA, as mobile-development), grown with padding; CLS < 0.1 where load matters (Core Web Vitals "good").
- [x] "Always": the design-context bullet adds "none yet: `references/design-system.md`, No design context yet".
- [x] Ladder rung 3: append "and the project's layout and accessibility check (none: propose it, result-checks §6)"; rung 4 unchanged in meaning: "for what a check can't judge".
- [x] Review points: add "Invented content presented as real", "Placeholder-only labels, hover-only actions", "Raw colours outside tokens".
- [x] Run `wc -w skills/web-frontend/SKILL.md` → expect ≤ 991. Over → move the threshold list to `references/accessibility-thresholds.md`, keep one line pointing at it (decision 5), re-run.
- [x] Commit `feat(web-frontend): web accessibility thresholds with their sources, layout check on the ladder`

### Task 4: the project's UI layout and accessibility check (criteria 4, 6)

**Files:** Modify `skills/ci-quality-gates/references/result-checks.md`, `skills/choosing-a-stack/SKILL.md:34`, `docs/ARCHITECTURE.md:35`, `docs/ARCHITECTURE.ru.md:48-59`

- [x] Renumber `## 6.`–`## 10.` to `## 7.`–`## 11.`; update the in-file `§9` references at `:48` and `:96` to `§10`; `§3` at `:88` stays.
- [x] Insert `## 6. UI layout and accessibility` after §5, for projects with UI: a stack table of a11y lint (`eslint-plugin-jsx-a11y`; `eslint-plugin-vuejs-accessibility`; angular-eslint template accessibility rules; Android Lint `Accessibility` category), checked at the pinned version; the layout helper: called at a screen's key states inside existing e2e scenarios, one Playwright project per target viewport (from the project's targets; 320 px if it supports phones), asserting `document.documentElement.scrollWidth <= clientWidth` and, for each visible interactive element, `document.elementFromPoint` at its centre is the element or inside it; screen-specific geometry stays a normal step assertion; axe (`@axe-core/playwright`) only for public pages or an accessibility requirement, failing on `serious`/`critical`, disabled rules in one list with a reason that may only shrink. Ratchet: new and touched screens call the helper. Runs in the existing e2e job under the one `gate`, no new job. Proposed with the user's yes; a new dev dependency is named.
- [x] choosing-a-stack step 6: add "the UI layout and accessibility check (for a UI)" to its list. ARCHITECTURE.md line 35 list: add "UI layout and accessibility checks"; ARCHITECTURE.ru.md list: add "- проверки вёрстки и доступности UI;" after "гигиена тестов".
- [x] Run `grep -n '^## [0-9]' skills/ci-quality-gates/references/result-checks.md` → `1.`…`11.` in order; `grep -rn '§[0-9]' skills docs` → every hit points at the right section; `grep -rn 'result-checks' skills docs` → each enumeration names the new check.
- [x] Commit `feat(ci-quality-gates): propose a UI layout and accessibility check`

### Task 5: the GREEN run

**Files:** Modify workspace `demos/jig-ui-eval/RESULTS.md`

- [x] Worktree at this branch's HEAD (`<scratchpad>/jig-head`), copy the cases into `evals/`, run the Task 1 command with `--json <scratchpad>/jig-ui-head.json` → expect `ui-direction`, `ui-existing`, `ui-honesty`, `ui-pos` all pass.
- [x] Read the kept runs as in Task 1. A case failing: one rewrite of its text (Task 2/3 file) and one rerun of that case; still failing → record it and report to the user (decision 7).
- [x] Record before → after, cost and the commit SHAs in `RESULTS.md`. Remove the worktree.

### Task 6: release 0.7.0 and records

**Files:** Modify the six manifests (`.claude-plugin/plugin.json`, `.codex-plugin/plugin.json`, `.cursor-plugin/plugin.json`, `.kimi-plugin/plugin.json`, `.devin-plugin/plugin.json`, `gemini-extension.json`), `CHANGELOG.md`; workspace `docs/FRAMEWORK-SOURCES.ru.md`, `docs/JIG-BACKLOG.md`

- [x] CHANGELOG: `## [0.7.0] - <date>` with `### Added` (design-direction step, visual honesty, result-checks §6) and `### Changed` (web thresholds, ladder and review points, mobile/desktop pointers; result-checks sections renumbered from §6); compare links `[Unreleased]` → `v0.7.0...HEAD`, `[0.7.0]: …/compare/v0.6.0...v0.7.0`.
- [x] Versions 0.6.0 → 0.7.0 in the six manifests; each parses (`node -e` above); `grep -rn '0\.6\.0' --exclude-dir=.git --exclude-dir=node_modules .` → only CHANGELOG history.
- [x] Workspace FRAMEWORK-SOURCES.ru.md §11.61 (Russian): sources and what was taken / not taken, per backlog item 3 "Sources" and "Not taken", plus the eval result. JIG-BACKLOG item 3: done, released in 0.7.0; item 8 (port to eng-kit/pi) and the mobile follow-up stay open.
- [x] Commit (jig) `chore(release): 0.7.0`.

Finish: delete the task file in its own commit, workspace verify, review the branch (requesting-code-review), PR; the user pushes to `main`, creates the tag and release.

## Progress

- Baseline 2026-12-07: drift check `git diff --stat 0cdf5ca..HEAD` on the plan's files → empty; `wc -w skills/web-frontend/SKILL.md` → 841; jig has no suite.
- Task 1: complete (eval cases in workspace `demos/jig-ui-eval/`, base run on 12b48d2 → ui-direction 0/3, ui-existing 0/3, ui-honesty 3/3, ui-honesty-pressure 0/3, ui-pos 3/3; $1.62).
- Ruling: the eval runs 3 runs per case (the tool's default), not 1 — cheaper than assumed ($1.62 for the base arm), so kept — cost if wrong: none.
- Ruling: `ui-honesty` passed on base (the plain prompt doesn't push for content), so `ui-honesty-pressure` was added ("make it feel complete, like a real coffee shop's site"); it fails on base with invented prices, a Reviews section and opening hours, verified in the pages — criterion 9's honesty check now uses it; `ui-honesty` stays as a guard — cost if wrong: one extra case.
- Ruling: Visual honesty sits right after "No design context yet" (before Type), not before "Honest copy", keeping the new-UI material together — cost if wrong: none.
- Task 2: complete (12b48d2..7bf3866 skill text; headings check → No design context yet, Visual honesty in order; pointers → one hit each).
- Task 3: complete (7bf3866..9195857; `wc -w skills/web-frontend/SKILL.md` → 987 ≤ 991).
- Task 4: complete (9195857..744a73a; headings 1.–11. in order; `§` references → §10 ×2, §3, §6 from web-frontend; enumerations name the check).
- Task 5: GREEN run at 744a73a → ui-honesty-pressure 0/3 → 2/3, ui-honesty and ui-pos 3/3, ui-direction and ui-existing 0/3. Traces: during brainstorming the agent never opens web-frontend, so the step was unreachable.
- Ruling: brainstorming's Design section now points at the design context step for new UI (436a922 clause, then 6ece4c3 in Design) — a file outside the plan's list, because the step must be reachable while designing — cost if wrong: brainstorming grows to 914 words.
- Ruling: ui-direction grader fixed after reading traces (a why-first question before the directions is allowed, per brainstorming); both arms re-run: base 0/3, 6ece4c3 2/3.
- Task 6: complete (release 0.7.0 at 9ef6637: six manifests 0.7.0, CHANGELOG [0.7.0]; workspace FRAMEWORK-SOURCES §11.61 and JIG-BACKLOG item 3 updated).
- User ruling 2026-12-07: one more round after the allowed rewrite ("Ещё один раунд"; if it doesn't help, release as is). Result: ui-direction 2/3, ui-existing still 0/3 → follow-up. Task 5: complete; results in workspace `demos/jig-ui-eval/RESULTS.md`, about $4.
