# UI quality: a design direction step, visual honesty and a layout check

Status: design approved (2026-12-07)
<!-- draft → design approved (YYYY-MM-DD) → plan approved (YYYY-MM-DD) → in progress. Lives only on its work branch at docs/tasks/YYYY-MM-DD-<slug>.md: when the work is finished, what lasts moves to docs/ and rfc/ and this file is deleted. -->
Base: <set by writing-plans>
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

- Port a)–e) to eng-kit and pi (backlog item 8).
- Mobile analogues of §6: Android ATF via Espresso `AccessibilityChecks`, iOS `performAccessibilityAudit()` (Xcode 15+); check Compose support and versions first.

## Plan

None yet

## Progress

None yet
