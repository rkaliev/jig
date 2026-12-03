# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- README: install the skills with `npx skills add rkaliev/jig -s '*'` (skills.sh) for agents without a plugin, and `npx skills update -p --discover` to refresh them.

## [0.1.0] - 2026-12-03

### Added

- The engineering workflow as Agent Skills that run in any coding agent: process, platform and domain skills.
- `ci-quality-gates/references/result-checks.md`: the result checks the skills propose for a project's stack.
- An AGENTS.md template with the process block, in onboarding-existing-codebase.
- The reviewer and implementer agents for Claude Code, Codex, Gemini CLI, Cursor and OpenCode.
- Packaging: a Claude Code plugin and marketplace (with a session-start bootstrap that loads using-skills), a Codex plugin and marketplace, a Gemini CLI extension, a Cursor plugin and marketplace.
- Docs: ARCHITECTURE and GETTING-STARTED, in English and Russian.

[Unreleased]: https://github.com/rkaliev/jig/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/rkaliev/jig/releases/tag/v0.1.0
