---
name: writing-documentation
description: Use when writing or updating a README, project docs, an RFC (a standard) or a principle, a changelog, API docs or code comments, publishing docs as a site, or when a change alters behavior, setup or commands that docs describe
---

# Writing documentation

Docs are part of the change. They ship in the same commit or PR as the code they describe, and they describe the system as it is now. A wrong doc is worse than none: readers and agents act on it.

## Follow the project first

Read what the repo has: README, `docs/`, RFCs, principles or other records of standards, CONTRIBUTING, the changelog style. Extend that structure, in the language using-skills sets, even where older docs use another; use the layout below only where nothing exists, and say so.

## Where each thing goes

| Document | Answers | Place |
|---|---|---|
| README | What is this, how do I run it, where is the rest | repo root (and one per package in a monorepo) |
| Topic docs | How does X work today | `docs/NN-topic.md`, one topic per file, indexed in `docs/README.md` |
| RFC | Which rule binds, and why | `rfc/NNNN-slug.md`, one standard each, cited as RFC-NNNN, indexed in `rfc/README.md`. Draft until the team accepts it; an Accepted RFC changes only with a `version` bump and a Changelog line; one replaced wholesale becomes Superseded and names its successor |
| Principles | The team's values that reviews appeal to | `principles/NN-slug.md`, indexed in `principles/README.md`; suggestions only, changed through a ratifying RFC |
| CHANGELOG | What changed for users in each version | `CHANGELOG.md`, Keep a Changelog sections, grouped from Conventional Commits |
| Agent manifest | Commands, rules and boundaries for AI agents | AGENTS.md (Claude Code reads CLAUDE.md, which can import `@AGENTS.md`): short, links to docs instead of copying them |
| API reference | Exact contract of an interface | generated from the source of truth (OpenAPI from schemas or code, typedoc, KDoc, DocC); never hand-maintained in parallel |
| Code comments | Why this code is the way it is | next to the code |

**Working** documents (task files in `docs/tasks/`) live on the work branch and are deleted when the work is done; only the **system** documents above reach the base branch. First move what lasts: behavior into the topic chapter, rules and lasting decisions into an RFC (a Draft, or a new version of the RFC that owns the area). Personal notes go in agent memory, not the repo.

`CODE_REVIEW.md` and `code-review/` are generated from the RFCs and principles (review-rulebook): never edit them by hand; change the source and regenerate.

Templates: `references/templates.md`. A site from `docs/`: `references/docs-site.md`.

## Prose

- **Present tense, current state.** No history ("previously", "was changed to"), no ticket IDs, no "new" or "now". History lives in git and the changelog.
- **Say it once.** Link to the single source instead of restating it. Versions, ports and limits are pointers to the file that sets them (`.nvmrc`, `libs.versions.toml`, config), not copied numbers.
- **Write for the reader who will act.** Lead with the task. Short sentences, one idea per paragraph, one name per concept.
- **Draw what prose can't show plainly** (calls, failure paths, states): Mermaid, named as in the code (`references/diagrams.md`).
- **Real examples only.** Commands, paths and snippets are copied from something that ran. Mark placeholders clearly (`<project-dir>`).
- **Links resolve.** In-repo links are relative Markdown links to files that exist; references to code name the file (and symbol), not a line number that will move.

## Code comments

- An exported function, type or module gets 1–3 lines: what it guarantees and when to use it. Skip parameters the signature already explains; document units, ranges, errors and side effects.
- Inside a body, comment only the *why*: a constraint, a workaround with its reason, a non-obvious invariant. Never narrate what the next line does.
- No commented-out code, no author or date stamps, no TODO without an issue or owner.
- A comment that contradicts the code is a bug: fix one of them.

## When code changes

Before calling the change done, check what it made stale:
- setup, commands or environment variables → README and the agent manifest;
- behavior of a documented flow → its topic doc;
- what users see, in a project with `guide/guide.json` → its product docs article and shots (product-docs);
- a choice between real alternatives with lasting consequences, or a new rule → the RFC that owns the area: a Draft, or a new version of an Accepted one;
- anything a user or integrator notices → a changelog entry;
- an interface → regenerate the API reference.

## Verify before saying "docs updated"

1. Run every command you wrote or changed, from a clean checkout where it matters, and read the output.
2. Check that each link and path resolves (a link checker if the repo has one, otherwise open them).
3. Compile or run the snippets, or copy them from tests that do.
4. Update the index (`docs/README.md`, the README docs section, `llms.txt` if the repo keeps one).
5. Re-read as the target reader: can they do the task with only this page?

Report which of these you did. To enforce these rules mechanically, propose checks from `references/checks.md`.

## Red flags

| Thought | Reality |
|---|---|
| "I'll update the docs later" | Later means never; the next reader acts on the stale version. |
| "I'll copy that section here too" | Two copies drift. Link to one. |
| "Describe how it will work" | Docs describe what exists. Plans go in the task file. |
