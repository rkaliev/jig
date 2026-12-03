# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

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

[Unreleased]: https://github.com/rkaliev/jig/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/rkaliev/jig/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/rkaliev/jig/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/rkaliev/jig/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/rkaliev/jig/releases/tag/v0.1.0
