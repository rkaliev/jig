# Result checks to propose for a project

jig carries no checks of its own. A project proves its results with its own tools, wired into its git hooks and its CI. When choosing a stack, onboarding a repository or touching CI, compare what the project has with this list and propose what is missing, one item at a time, with the user's agreement. Skip a check that AGENTS.md lists as `Not wanted:`. When the user declines a check for the project (not just for now), whether you proposed it or they rule it out unasked, add `- Not wanted: <check> (<date>; <their reason>)` to the `## Rules` section of AGENTS.md, so later sessions don't propose it again; it comes back only when the user asks or the reason stops holding. A repeat decline updates that line; when the check comes back and the user takes it, remove the line. In an existing project add a check as a ratchet (new code only, or a count that may only go down), so old code never blocks work.

The shape is simple on purpose: lint rules, a pre-commit hook on the staged change, a few ratchets and one required CI check. It is written for any stack: pick the tool the stack already uses.

## 1. The commands agents and people run

The `## Commands` section of AGENTS.md lists the project's own checks (typecheck, lint, unit tests, build), fastest first. Every check below that runs locally is one of these commands or runs inside them, and CI runs the same commands.

## 2. One required CI gate

- A cheap **code gate** job (format, lint, typecheck, unit tests, build) that the expensive jobs wait for.
- The expensive jobs after it: integration and end-to-end tests, AI review of the pull request.
- One **aggregating `gate` job** (`if: always()`, fails when any job it needs failed, was cancelled or skipped) as the single required status in branch protection, plus resolved review threads and, in a team repository, one required human approval. Templates: `ci-templates.md`.
- **AI review** as a CI job after the code gate: a reviewer agent run headless with `../../requesting-code-review/reviewer-prompt.md`, or the platform's review bot. Start it as advisory; make it required only when the team trusts its findings.

## 3. Lint and format

The stack's linter and formatter, with the project's rules, in pre-commit on staged files and in the code gate.

| Stack | Typical tools |
|---|---|
| TypeScript / JavaScript | ESLint, Prettier or Biome; `lint-staged` for staged files |
| Python | Ruff (lint and format) |
| Go | `gofmt`, `go vet`, golangci-lint |
| Kotlin / Java | ktlint or Spotless, detekt, Error Prone |
| Swift | SwiftLint, swift-format |
| C# / .NET | `dotnet format`, Roslyn analyzers with warnings as errors |
| Rust | `cargo fmt`, `cargo clippy -- -D warnings` |

**Complexity limits.** Keep agent-written code simple with the linter's own complexity rules, as errors in the code gate, not as advice:

| Stack | Rules |
|---|---|
| TypeScript / JavaScript | ESLint `complexity`, `max-depth`, `max-lines-per-function`, `no-nested-ternary`; Biome `noExcessiveCognitiveComplexity`, `noNestedTernary` |
| Python | Ruff `C901`, `PLR0912`, `PLR0915` |
| Go | golangci-lint `gocyclo` or `gocognit`, `nestif`, `funlen` |
| Kotlin | detekt `CyclomaticComplexMethod`, `NestedBlockDepth`, `LongMethod` |
| Java | Checkstyle `CyclomaticComplexity`, `NestedIfDepth`, `MethodLength` (add Checkstyle if the project has none) |
| Swift | SwiftLint `cyclomatic_complexity`, `function_body_length` |
| C# / .NET | Roslyn `CA1502` with a threshold in `CodeMetricsConfig.txt` |
| Rust | Clippy `too_many_lines` |

- Most of these are off by default: turn them on explicitly and check their options in the docs of the pinned version.
- Pick the limits with the user. Limits so strict that code gets split into functions only to pass the count make it harder to read, not easier. In a new project start from the tool's default limits; in an existing one, near what most of the current code already meets. Tighten later.
- Turn them off for tests, where a long scenario is normal.
- In an existing project they apply to new code only, through the tool's baseline (§10). Where the tool has no baseline, suppress each existing offender with a written reason and remove the suppression once that function meets the limit.
- These rules catch shape only. Duplication, abstractions nobody needs and code that ignores an existing helper are review's job (`../../requesting-code-review/references/checklist.md`: ARC-01, ARC-02, SEV-30).

## 4. Rules for agent-written code

Lint rules that catch what agents tend to leave behind, on new code. Write them as the linter's own rules where it allows custom rules (ESLint, detekt, Roslyn analyzers, golangci-lint plugins); elsewhere a small CI script that reads only the added lines of the diff.

- **No change history in comments** ("previously", "was changed to", "the old version"): comments say what the code does and why.
- **No ticket ids in comments**, except where a rule asks for one (a TODO's issue, a skip's linked issue): the reason goes in the comment, the id in the commit or PR. Enable it only with the project's ticket prefixes, so `UTF-8` isn't a ticket.
- **No commented-out code.**
- **TODO format**: `TODO(<owner>)` or `TODO: <issue>`. A pattern rule does this (a custom rule or a regex-based plugin); ESLint's `no-warning-comments` flags every TODO and can't exempt the allowed form.
- **No links to line numbers** (`file.ts:120`, `#L120`).

## 5. Test hygiene

Tests that silently stop testing, caught in lint on added lines where the stack has a rule for it:

- focused tests (`.only`, `fit`, `@focus`): `no-focused-tests` in `eslint-plugin-jest` or `@vitest/eslint-plugin`, `no-focused-test` in `eslint-plugin-playwright`, golangci-lint's `ginkgolinter` with `forbid-focus-container` enabled;
- skipped tests: `no-disabled-tests` / `no-skipped-test` in the same plugins;
- fixed sleeps: `no-wait-for-timeout` in `eslint-plugin-playwright`; retries set to 0 in the runner config;
- assertions that check nothing: a test without an assertion (`expect-expect`), an `expect` without a matcher or an unawaited async one (`valid-expect`), an assertion outside any test (`no-standalone-expect`), and snapshots too large to review (`no-large-snapshots`, Jest and Vitest only), in the same plugins; in Playwright also an unawaited web-first assertion (`missing-playwright-await`).

Where the stack has no such rule (skips in pytest, JUnit or XCTest, sleeps in most stacks, deleted or weakened tests), review holds the line with the rules in `../../test-driven-development/references/test-standard.md`. Add a script for one of them only when the project keeps hitting it.

## 6. UI layout and accessibility

For a project with UI. In order of cost; propose only what the project needs. Steps 2 and 3 are for web UIs (Electron and Tauri included); mobile apps take the "Mobile" steps below instead, native desktop apps the "Desktop" steps.

1. **The stack's accessibility lint rules** in the code gate (names, labels, roles):

   | Stack | Rules |
   |---|---|
   | React (JSX) | `eslint-plugin-jsx-a11y` |
   | Vue | `eslint-plugin-vuejs-accessibility` |
   | Angular | angular-eslint template accessibility rules |
   | Android | Android Lint's Accessibility checks |
   | React Native | `eslint-plugin-react-native-a11y` (ESLint 8 and older, no flat config: check its peer range against the project's ESLint first) |
   | SwiftUI | SwiftLint's opt-in `accessibility_label_for_image` and `accessibility_trait_for_button` |

2. **Layout assertions inside the end-to-end scenarios the project already has**, not a separate suite or a crawler of URLs. One small helper, called at a screen's key states, run once per target viewport in the project's end-to-end runner (a Playwright project per viewport, or the runner's equivalent), always including 320 px wide (reflow, WCAG 1.4.10). A web UI that runs only on a device with a fixed screen and zoom locked (POS, kiosk) runs at that device's viewports instead, and also in its large-text mode, which replaces zoom there (EN 301 549 §5.1.4: a capital H subtends at least 0.7° at the viewing distance the supplier states); where EN 301 549 conformance is required, its §9.1.4.10 still asks for 320 px reflow. It fails when:
   - the page scrolls sideways: `document.documentElement.scrollWidth > document.documentElement.clientWidth`;
   - an interactive element is covered: for each visible, enabled one (neither `disabled` nor `aria-disabled="true"`), scrolled instantly to the middle of the viewport, the element at its centre (`document.elementFromPoint`) is neither the element nor inside it. A visually hidden input is checked through its label; another visually hidden control (a skip link) is skipped while hidden. The helper puts back every scroll position it changed: the page's and each scrolled container's.

   A screen's own geometry rule ("the row doesn't move when edited") is a normal step assertion.
3. **axe only when the product needs it** (public pages, an accessibility requirement or audit): `@axe-core/playwright` or the runner's own axe integration in the same helper, failing on `serious` and `critical`; disabled rules sit in one list, each with a reason, and the list may only shrink.

**Mobile**, in place of steps 2 and 3: an accessibility check and a large-text run, both required, in the UI tests the project already has, called at a screen's key states:

- **Accessibility checks** from the platform's own framework, failing the test on an error:

  | Stack | Check | Limits |
  |---|---|---|
  | Compose | `enableAccessibilityChecks()` on the test rule (artifact `ui-test-junit4-accessibility`), then an action or `tryPerformAccessibilityChecks()` | Compose 1.8+; a device or emulator with API 34+, not Robolectric |
  | Android Views | `AccessibilityChecks.enable().setRunChecksFromRootView(true)` (Espresso, artifact `espresso-accessibility`) | runs on Espresso view actions |
  | XCUITest | `try app.performAccessibilityAudit()` | Xcode 15+, iOS 17+ |
  | Flutter | `await expectLater(tester, meetsGuideline(<guideline>))`, once each for `androidTapTargetGuideline`, `iOSTapTargetGuideline`, `labeledTapTargetGuideline` and `textContrastGuideline` | widget tests |

- **Large text** replaces the 320 px reflow check (WCAG 1.4.4, text at 200%): at the largest text size no text is cut off and every control is reachable. The Android and Flutter checks above don't detect clipping (on iOS the audit does), and no audit checks reachability, so each stack asserts them. A key control in a scrolling container is scrolled to first; one outside a scrolling container is checked where it is:

  | Stack | Set the size | Fails when |
  |---|---|---|
  | Compose | `DeviceConfigurationOverride.FontScale(2f)` | a key control fails `assertIsDisplayed()`, or a text node's `TextLayoutResult` (through the `GetTextLayoutResult` semantics action) has `hasVisualOverflow` |
  | Android Views | the emulator's font scale at 2.0 | a key control fails Espresso `isCompletelyDisplayed()`, or a `TextView`'s `layout.getEllipsisCount(line)` is above 0, or its laid-out text is taller than its text area (`layout.height > height - compoundPaddingTop - compoundPaddingBottom`) |
  | iOS | launch with `-UIPreferredContentSizeCategoryName UICTContentSizeCategoryAccessibilityXXXL` | the audit's `.dynamicType` or `.textClipped` reports an issue, or a key control is not `isHittable` (the audit sees only the elements on screen) |
  | Flutter | `MediaQuery` with `textScaler: TextScaler.linear(2)` | `tester.takeException()` returns an overflow error, or a key text's `RenderParagraph` has `didExceedMaxLines`, or its `size.height` is below `getMaxIntrinsicHeight(size.width)`, or its `size.width` is below `textSize.width` (clipped by its box without an error) |

Where the UI tests can't host a check, say so in the proposal instead of dropping it: Compose's large-text run works under Robolectric only with native graphics (`@GraphicsMode(GraphicsMode.Mode.NATIVE)`: the default legacy mode measures text the same at every size), and its accessibility check needs a device or emulator job (propose that job as its own item, with its cost); a project with no device UI tests gets the UI test target proposed first; React Native uses the native checks (Espresso, XCUITest) on the app it builds.

A vendor scanner (axe DevTools Mobile) only when the product needs it, as axe on the web. Known issues are suppressed in one list (Espresso's suppression matcher, the audit's issue handler, or skipped guideline cases in Flutter), each with a reason, and the list may only shrink.

**Desktop** (native Windows and Linux UIs), in place of steps 2 and 3: the same two checks in the UI tests the project already has, at a window's key states. Linux has no maintained accessibility auditor, so there the tests assert the role and name an auditor would check. These rows and the fail conditions below were written from the frameworks' documentation and source and not yet run on a Windows, GTK or Qt runner: try each on the project's runner before relying on it.

| Stack | Accessibility check | Large text: set the size |
|---|---|---|
| WPF, WinUI, WinForms (UI Automation, driven by FlaUI or Appium's WinCore driver; WinAppDriver is unmaintained) | Axe.Windows (`Axe.Windows.Automation`): `ScannerFactory.CreateScanner(Config.Builder.ForProcessId(pid).Build()).Scan(…)`; issues don't throw (only the tool's own errors do), so assert every window's `ErrorCount` is 0 | Windows text size at 200% for the test user (`TextScaleFactor` 200 under `HKCU\Software\Microsoft\Accessibility`, set before the app starts). Whether a registry write reaches the app without a new sign-in is unverified for WinUI, WPF and WinForms system fonts; WinForms applies it to a non-system font set with `Application.SetDefaultFont`; WPF scales only text without an explicit `FontSize`: say so in the proposal |
| GTK 4 | each key control's accessible role and name, over AT-SPI (dogtail), or in-process (`GTK_A11Y=test`) with `gtk_test_accessible_assert_role` and, for the name, `gtk_test_accessible_has_property` (`GTK_ACCESSIBLE_PROPERTY_LABEL`) or `gtk_test_accessible_has_relation` (`GTK_ACCESSIBLE_RELATION_LABELLED_BY`: a button is named by its label this way) | `Gtk.Settings` `gtk-xft-dpi` at twice the default (the value is 1024 × dpi) |
| Qt (Widgets, QML) | each key control's `QAccessible::queryAccessibleInterface(…)` has a role and a non-empty `text(QAccessible::Name)` | the application font at twice its point size (`QGuiApplication::setFont`, which `QApplication` inherits); `QT_SCALE_FACTOR=2` scales every geometry alike, so it can't show a layout that breaks under large text |

The large-text run first asserts that the size took effect (a default-font text about twice its height at 100%), then runs at the smallest screen the product supports. A window that grows with its content hides overflow from a window check, so the run also checks the screen. It fails when a key control, scrolled into view first, isn't fully inside its window's visible area, or the window isn't inside the screen:

- UI Automation: the control's `BoundingRectangle` against the window's and the monitor's work area; or the control has no clickable point;
- GTK 4, which reports no screen positions over AT-SPI (they come back as 0, 0) and no work area off X11: sizes, not positions: the control's window-relative bounds (`gtk_widget_compute_bounds` against the window, or AT-SPI window coordinates) against the window's size, and the window's size against its monitor's geometry (`gdk_display_get_monitor_at_surface`);
- Qt: the control's geometry against the window's, and the window's frame against `QScreen::availableGeometry()` (global positions need an X11, Xvfb or offscreen platform; Wayland gives none).

No desktop check above detects text clipped inside its control: where the product needs it, a framework-side test compares the text's measured size with its box's, as the Android row does. Hosted CI runners have no documented way to set display scaling to 200%; text size stands in for it. Axe.Windows has no suppression file: known issues are filtered in one list in the test, each with a reason, and the list may only shrink. A desktop project with no UI tests gets the UI test project proposed first.

As a ratchet: new and touched screens call the helper (on mobile and desktop, the two checks), old screens join when touched. It runs in the existing end-to-end or UI test job under the one required `gate`; no new job, except a device job or a desktop UI test job (a Windows session, or Linux with Xvfb and an accessibility bus) proposed as above, as its own item with its cost. Check rule names and options at the pinned versions, and name any new dev dependency in the proposal.

## 7. Commit messages

Conventional Commits checked in the `commit-msg` hook: commitlint (Node projects), `conventional-pre-commit` (pre-commit framework), or a lefthook command. In CI, check the pull request title when the project squash-merges.

## 8. Secrets

- Server side first: GitHub secret scanning with push protection, or GitLab secret push protection.
- gitleaks in the `pre-commit` hook on the staged change (`gitleaks git --pre-commit --staged`) and the gitleaks action in CI. Review `.gitleaks.toml` and `.gitleaksignore` like code: they can switch scanning off.

## 9. Git hooks through the stack's tool

husky with `lint-staged` (Node), the pre-commit framework (Python and polyglot), lefthook (any stack). Hooks are early feedback; CI is the authority. A small script that checks the hooks are installed in each clone (the hooks path exists and points at the project's hooks) catches the silent case where a fresh clone runs none.

## 10. Ratchets for project risks

A count that may only go down, checked in the code gate, for a risk the compiler can't see: raw SQL outside the query layer, a bundle size budget, dead code (`knip`, `vulture`, `deadcode`), files that belong in Git LFS. Coverage is the exception: measure it on a schedule, never as a merge blocker (ci-quality-gates). Pick only the ones this project needs.

To turn a new lint rule on in old code, use the tool's own baseline so only new code must pass: ESLint bulk suppressions, detekt and Android Lint baselines, SwiftLint's baseline, golangci-lint's `new-from-merge-base`, Ruff's `--add-noqa` with a reason (`--add-noqa="baseline: existing code"` writes it after the codes, so no suppression lacks one), with `RUF100` on in the code gate so a noqa that no longer suppresses anything fails and is removed (before turning it on, clear its existing hits once with `ruff check --select RUF100 --fix`, listing other linters' codes in `lint.external`). Check the option at the tool's docs for the pinned version; where the pinned version has no such option (for Ruff, a reason for `--add-noqa`), upgrade the tool with the user's agreement or use §3's no-baseline path.

## 11. The process's own rules

Task files (`docs/tasks/*.md`) live only on their work branch: a CI step on pull requests into the base fails when the head still has one.

With RFCs (`rfc/`) or a `CODE_REVIEW.md`, the review-rulebook check (`.ci/rulebook-check.mts`, the `rulebook` job in `ci-templates.md`) fails when the generated rulebook is broken, cites the wrong sources or lags the RFCs a branch changed.

The agent manifest loads in every session, so it stays small and its imports resolve: a CI step fails when `AGENTS.md` grows past its budget (about 150 lines, onboarding-existing-codebase) or imports a Markdown file that doesn't exist (`@path.md` outside code; personal `@~/` imports are skipped). In an existing project over the budget, start from its current size and lower it as detail moves to `docs/` (§10):

````sh
lines=$(wc -l < AGENTS.md | tr -d ' ')
test "$lines" -le 150 || { echo "AGENTS.md has $lines lines (budget 150): move detail into docs/ and link it"; exit 1; }
# Imports of Markdown files (@path.md) outside code; personal imports (@~/…) are skipped.
for f in $(cat CLAUDE.md AGENTS.md 2>/dev/null | tr -d '\r' | awk '
  /^[[:space:]]*(```|~~~)/ { fence = !fence; next }
  !fence {
    gsub(/`[^`]*`/, "")
    while (match($0, /(^|[[:space:]])@[^[:space:]~][^[:space:]]*\.md/)) {
      s = substr($0, RSTART, RLENGTH); sub(/^[[:space:]]*@/, "", s); print s
      $0 = substr($0, RSTART + RLENGTH)
    }
  }'); do
  test -f "$f" || { echo "imported file $f does not exist"; exit 1; }
done
````
