---
name: verification-before-completion
description: Use when about to claim work is complete, fixed or passing, before committing, pushing, opening a PR or handing a task back
---

# Verification before completion

```
NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE
```

If you haven't run the check in this session after your last change, you can't claim it passes.

## The gate

1. **Identify**: which command proves the claim? Use the project's commands (the `## Commands` section of its AGENTS.md, else its README or CI config).
2. **Run** the full command, fresh. Don't use a filtered subset, and don't pipe it into `tail` in a way that hides the exit code.
3. **Read** the output: exit code, count of failures, warnings.
4. **Verify**: does the output confirm the claim? If not, report the actual state with the evidence.
5. **Only then claim it**, and quote the evidence ("`npm test`: 142 passed, 0 failed").

| Claim | Requires | Not enough |
|---|---|---|
| Tests pass | Full test run, 0 failures | An earlier run, "should pass", one file |
| Builds | Build command exits 0 | Lint or typecheck passing |
| Bug fixed | The original symptom no longer reproduces, plus a regression test | "Code changed" |
| Requirement met | Checked against each numbered criterion | "Tests are green" |
| Subagent finished | You inspected the diff and ran the checks | Its "DONE" report |
| Works on the device or UI | You exercised it (emulator, browser, screenshot) | Unit tests alone |

Long-running processes you need (dev server, watcher, emulator) run in the background. Stop only the ones you started, never someone else's, and say which ports you used. Know yours by the process id or record you saved when you started it, not by its port. Started is not ready: a health check or a real request proves it.

**When some required checks run only in CI**, CI is the authority for them. Work is done when CI is green on the PR's head, not when the local checks pass: report which checks ran locally and which CI ran, by name.

## The project's review rules

In a project with a `CODE_REVIEW.md`, before you request a review or call the work ready, read it whole and the scope files in `code-review/` whose "Load when" your diff meets, as they are on the base branch. Fix every violation inside your diff. Reviewers check the same rules: one skipped here returns as a finding.

## Report honestly

The final message lists:
- **Changed:** files, one line each.
- **Checks run:** command → result, only those actually run in this session.
- **Criteria:** each requirement or criterion → how it was verified: the test name, or the agreed manual step from the task file and that it ran; for each new test, test-standard's `Seen red:` or `Characterization:` line.
- **Docs:** the docs updated in this change, or "none affected" and why.
- **Review rules:** the rulebook files you checked the diff against, when the project has `CODE_REVIEW.md`.
- **Not verified:** anything skipped or impossible here, and why. Examples: no emulator, no credentials, a production-only integration.
- **State:** local only / committed / pushed / CI green / deployed. Never merge these together.

A failing or skipped check goes in the report by name. Silence about it is misreporting.

## Red flags

"Should work", "probably", "looks right". Saying "Done!" or "Perfect!" before running anything. Committing without a run. Trusting a subagent's or tool's success message. "It's a tiny change." All of these mean: run the gate.
