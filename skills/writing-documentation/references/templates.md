# Documentation templates

Use these only where the project has no existing format. Delete sections that don't apply.

## README

```markdown
# <Project name>

<One or two sentences: what it is, who it is for, what problem it solves.>

## Quick start

<The shortest path from clone to a running result. Every command was run.>

## Commands

| Command | What it does |
|---|---|
| `<install>` | install dependencies from the lockfile |
| `<test>` | run the tests |
| `<build>` | build for release |

## Structure

<Top-level folders and what lives in each; point at entry points.>

## Configuration

<Environment variables and config files: name, meaning, where the default is set. Never real secret values.>

## Documentation

- How X works: `docs/01-x.md` (as a relative link)
- Standards: `rfc/README.md`; values: `principles/README.md`

## Contributing and license

<How to propose changes; license name and link.>
```

## Topic chapter

File: `docs/NN-topic.md`, numbered in reading order and listed in `docs/README.md`. One feature, module or domain per chapter; it describes what exists today.

```markdown
# <Topic>

<One paragraph: what this part of the system does, for whom, and where its boundaries are.>

## How it works

<The main flows, as a table when there are several: intent | what happens | result. Name the entry points in code. A diagram where a flow has calls, branches or states (`./diagrams.md`).>

## Rules and invariants

<What must always be true: states and transitions, limits, money and rounding, permissions, idempotency.>

## Configuration

<Settings, flags and environment variables that change its behavior, with where each is defined.>

## Operations

<How to see that it works (logs, metrics), known failure modes and what to do about them.>

## See also

- Code: `<path>` (relative links)
- Standards: `rfc/NNNN-…` (as relative links)
```

## RFC

File: `rfc/NNNN-slug.md`, one standard per file, cited as RFC-NNNN. The number is never reused. An RFC states rules that bind future changes; how the system works today goes in a topic chapter. Copy `rfc/0000-template.md` (below) and add a row to the index in `rfc/README.md`.

```markdown
---
version: 1
title: <Short title>
status: Draft
author: "<@handle>"
discussion: <optional: URL of the PR or MR where it was discussed>
---

<!-- Template only, not a real RFC. Copy it to NNNN-short-slug.md and add a row to the index in rfc/README.md. -->

# RFC-NNNN: <Short title>

<One paragraph: what this RFC governs, the single source of truth it establishes, and who relies on it.>

## Abstract

<What the standard covers, what it explicitly does not cover, and its audience.>

## Context & Problem

<The failure today and what the standard buys, in at most two paragraphs. Link the code, docs or other RFCs that show it.>

## Specification

<The normative rules: what must, must never and may happen, with exact limits, units and exceptions. Number the sections so rules can be cited (`#3-signature`). A rule that only some changes meet says when it applies.>

<!-- Optional below: keep what earns its place. -->

## Alternatives Considered

<One or two other options and why not. "Do nothing" is a valid one.>

## Drawbacks & Risks

<The costs this standard imposes and what could go wrong under it.>

## Open Questions

<Unresolved decisions while the RFC is Draft. Remove this section when it becomes Accepted.>

## Changelog

- **v1** (YYYY-MM-DD) — Initial version.
```

## RFC index

File: `rfc/README.md`.

```markdown
# RFCs

Versioned standards that code, docs and agents cite by a stable ID. An Accepted RFC binds every change, and reviews check it through the generated `CODE_REVIEW.md`; a Draft is a proposal and binds nothing.

## Statuses

- **Draft**: under discussion; changes freely; reviews treat its rules as suggestions.
- **Accepted**: ratified and binding. Its content changes only with a `version` bump and a line in its Changelog. Replace it wholesale with a new RFC instead.
- **Rejected**: considered and declined; kept so the question is not reopened without new facts.
- **Superseded**: replaced by a later RFC or another decision, named in its body; kept for history.

## Filenames and IDs

`NNNN-short-slug.md`, numbered in order, cited as RFC-NNNN. `0000-template.md` is the template and is not in the index.

## Proposing and accepting

1. Copy `0000-template.md` to the next number, fill it in with `status: Draft`, and add its row below.
2. Merge it as Draft, then promote it in a PR of its own once its rules survived real use, its Open Questions are resolved and the code complies: that PR carries the code fixes and the regenerated rulebook.
3. When a status changes, change the frontmatter and the index row together.

## Index

| RFC | Title | Status |
|---|---|---|
| RFC-0001 | [<Title>](./0001-<slug>.md) | Draft |
```

## Principles index

File: `principles/README.md`. jig never writes the principles themselves: the team does.

```markdown
# Principles

The values this team's standards and reviews appeal to, one per file (`NN-slug.md`). A principle is not a rule: reviews raise it only as a suggestion. When an Accepted RFC requires the same behavior, the RFC's rule governs as a blocker.

A new principle or a change to one is proposed in a ratifying RFC, which the code owners approve.

| Principle | What it asks |
|---|---|
| [<Name>](./01-<slug>.md) | <One line> |
```

## Changelog entry

Keep the newest version on top. Group by what users notice.

```markdown
## [1.4.0] - YYYY-MM-DD

### Added
- <New capability, from the user's point of view.>

### Changed
- <Changed behavior. Say what to do if it breaks something.>

### Fixed
- <The symptom that no longer happens.>

### Removed
- <What is gone, and the replacement.>
```
