---
name: review-rulebook
description: Use when a project's RFCs (`rfc/`) or principles (`principles/`) change, when setting up review rules or RFCs, when asked to regenerate or check CODE_REVIEW.md, to audit the code or its checks against the RFCs or standards, to check whether the docs still match the code, or whether a Draft RFC can be accepted
---

# Review rulebook

A project's binding standards live in versioned RFCs (`rfc/`) and its values in `principles/` (writing-documentation). Reviews don't read that whole corpus: they read `CODE_REVIEW.md`, a compact core every review loads, and the scope files in `code-review/` that a change activates. Both are **generated** from the RFCs and principles and never edited by hand. Every reviewer (the reviewer agent, the author's own check, a review bot in CI) applies the same rules, from the base revision.

The user's request names `setup`, `regenerate`, `check`, `audit`, or nothing.

- **`setup`, or nothing when the project has no `CODE_REVIEW.md`:** follow `references/setup.md`. It brings the project's existing rules into Draft RFCs, generates the first rulebook and wires the check, in one PR or MR.
- **`regenerate`, or nothing when it exists:** follow `references/generator.md`, then run the check. Do it in the same branch whenever that branch changes `rfc/` or `principles/`.
- **`check`:** run the check and report its lines.
- **`audit`** ("audit the code against our RFCs", "are the rules we left to checks still enforced", "do our docs still match the code", "can we accept this Draft"): follow `references/audit.md`. It never changes the working tree (its only write is the coverage record under the git folder); findings are proposed, never filed.

## The check

`scripts/rulebook-check.mts` checks integrity (IDs, anchors, links, the scope index, sizes, the generated notice, and `CODE_REVIEW_CHECKS.md` when present), sources (each rule's source exists, a blocker cites an Accepted RFC, RFC frontmatter and the `rfc/README.md` index) and, with `--base`, freshness (sources changed in the branch, the rulebook didn't). Setup copies it to `.ci/rulebook-check.mts`; run it as the project does:

```sh
node .ci/rulebook-check.mts --base origin/<base-branch>
```

Every line it prints is a finding; it exits 1 on an error and 2 on a wrong invocation (an unknown option, a missing value, a root that is not a directory). A source change that leaves the rulebook as it was is accepted with a commit trailer `Rulebook-Unchanged: <reason>`.

## Rules that hold

- Never edit `CODE_REVIEW.md` or `code-review/` by hand: change the RFC or principle, then regenerate.
- A rule comes from an RFC or a principle, never from a review comment, AGENTS.md or a topic doc. A finding that should become a rule becomes a Draft RFC or a new version of the owning RFC first (receiving-code-review).
- An Accepted RFC's rules block; a Draft's and a principle's are suggestions. Promote one RFC per PR, with the code fixes that make it true.
- A PR that regenerates the rulebook carries the Rulebook report in its description (`references/generator.md`).
- Merging stays the user's.
