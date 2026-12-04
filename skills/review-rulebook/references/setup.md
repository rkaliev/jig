# Setting up RFCs and the rulebook

Bring a project's rules into RFCs and principles, generate its first rulebook and wire the check. Show each step's result before the next; everything lands in **one PR or MR**. Existing rules start as **Draft**, so the first rulebook only suggests and blocks nothing.

## 1. Inventory

Find everything that states a rule, wherever it lives:

- `rfc/`, and records of decisions in any folder or format: `docs/decisions/`, `docs/adr/`, `adr/`, `doc/architecture/decisions/` (MADR, Nygard and similar);
- the agent manifest (AGENTS.md, CLAUDE.md) and path rules (`.claude/rules/`, `.cursor/rules/`, `.github/instructions/`, `.github/copilot-instructions.md`);
- CONTRIBUTING, conventions in the README, CODEOWNERS.

Linter, hook and CI configs are not sources: read them later to know what is already enforced. Show the user the list: each file, the rules you found in it and the area each belongs to.

## 2. Scaffolding

From writing-documentation's templates: `rfc/README.md` (lifecycle and an empty index), `rfc/0000-template.md` and `principles/README.md` (its table with the header only). jig writes no principle: offer to write the team's values with them, one per file, only if they ask.

## 3. Move existing records

- Move each decision record or ADR with `git mv` to `rfc/NNNN-slug.md`, keeping its number when it is free, else the next one (and say so in its Changelog). Add the frontmatter (`version: 1`, `title`, `status`, `author`: the record's git author when nobody is named) and keep the body as written, so the move stays a rename.
- Status: **Draft**, except Superseded or Deprecated records, which become **Superseded** and name what replaced them: the successor RFC, or in words when no record of it exists (never invent one). A record the user confirms the code already follows becomes **Accepted**: ask per record, never in bulk.
- Rewrite every link to the old paths (docs, the agent manifest, code comments, CODEOWNERS). Add each RFC to the index in `rfc/README.md`.

## 4. Collect the other rules

Group the rules from the manifest, path rules and CONTRIBUTING **by area** (API, database, tests, UI, payments…) into Draft RFCs, one per area, not one per rule. Keep each rule's scope and exceptions; quote it when its wording matters. A rule an existing record already states goes into that record's RFC, not a new one. Process rules (commits, branches, how the agent works) are not review rules: they stay in AGENTS.md.

AGENTS.md keeps what the agent needs while it works (commands, boundaries, process) and links the RFCs for the rest. Removing rule text from AGENTS.md or a path rule needs the user's yes: those files have owners.

## 5. First rulebook

Run `regenerate` (`generator.md`). Every rule comes out as a suggestion until RFCs are accepted.

## 6. The check

1. Copy `../scripts/rulebook-check.mts` to `.ci/rulebook-check.mts` and run `node .ci/rulebook-check.mts`: no output.
2. Propose the CI job from ci-quality-gates (`references/ci-templates.md`, the rulebook check) and, only if the project already runs an agent in CI, the scheduled regeneration. Each needs the user's yes.
3. In AGENTS.md: add the check to `## Commands` with the project's base ref (`origin/<base-branch>`; the local base branch where there is no remote), and set "Which source wins" in its `## Docs` section (added after `## Commands` when missing) as onboarding's template words it (Accepted RFCs bind; `CODE_REVIEW.md` is generated, never edited).

## 7. Then, one RFC at a time

Promote a Draft to Accepted in a PR of its own, once its rules survived real use, its open questions (in the RFC or raised in an earlier PR's report) are settled in the RFC, and the code complies. Promotion keeps the `version` and adds a Changelog line. That PR carries the code fixes (test-first), the status change in the RFC and its index row, and the regenerated rulebook: from then on its rules block.

## A new project

The scaffolding, an empty index, the check in CI and in AGENTS.md. With no RFC yet there is no rulebook; the first Accepted or Draft RFC brings the first one.
