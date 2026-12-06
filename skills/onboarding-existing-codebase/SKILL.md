---
name: onboarding-existing-codebase
description: Use when starting work in an unfamiliar or legacy repository, when AGENTS.md is missing or stale, or when asked to map a codebase or set it up for agent work
---

# Onboarding an existing codebase

Learn the repo from its evidence (manifests, CI, scripts, tests), not from guesses. Then write down what you learned, so every later session starts oriented. **Read-only until the map is done.**

## 1. Map

- **Configuration:** the environment variables, where they are read and validated, and `.env.example`.
- **Stack and runtime:** `package.json`, lockfiles, `pyproject.toml`, `go.mod`, `Cargo.toml`, `*.csproj`/`global.json`, `build.gradle(.kts)`/`libs.versions.toml`, `Podfile`/`Package.swift`, `.nvmrc`, `.tool-versions`, Dockerfiles.
- **Real commands:** the CI config (`.github/workflows`, `.gitlab-ci.yml`, Jenkinsfile), `Makefile`/`justfile`, package scripts, the Gradle wrapper, Xcode schemes. **CI is the truth**; the README may be stale.
- **Structure:** entry points, modules and layers, and where business logic lives. Note generated code, vendored code, migrations and anything else that must not be hand-edited.
- **Conventions:** formatter and linter configs, commit style (`git log --oneline -30`), branch naming, test layout and naming, error-handling and logging patterns, and the design system (a `design.md`, token files, Storybook), if there is UI.
- **Existing agent files:** AGENTS.md, CLAUDE.md, `.cursor/rules`, `.github/copilot-instructions.md`. Reuse them; don't duplicate them.
- **Risky areas:** payments, auth, data migrations, fiscal or device integrations, anything without tests.

On a large repo, dispatch read-only search agents per area in parallel (dispatching-parallel-agents), then merge their findings.

## 2. Prove the commands

Run install, build, test and typecheck/lint exactly as CI does. Record which ones pass, fail (with the reason) or can't run here (missing credentials or devices). **Don't fix anything yet.** Report the baseline.

## 3. Write the manifest

Create or update `AGENTS.md` from `references/agents-md-template.md`. Claude Code reads CLAUDE.md, which can import `@AGENTS.md`: if the repo uses Claude Code, keep the content in `AGENTS.md` and make `CLAUDE.md` import it with a line `@AGENTS.md`:
- stack and versions, as pointers to their source files;
- the proven commands;
- the rules that differ from defaults;
- the boundaries (don't touch, ask first);
- the Definition of Done.

If the project uses OpenCode and jig's skills sit in `.agents/skills/`, offer to add `"instructions": [".agents/skills/using-skills/SKILL.md"]` to its `opencode.json`, so every session starts with the process; OpenCode V2 doesn't apply `instructions` yet, and there the AGENTS.md block is what it reads.

Keep AGENTS.md under about 150 lines: it loads in every session. Link to docs instead of copying them, and fill its Docs section: the index, a task map, which source wins. In a monorepo, a short nested `AGENTS.md` per package holds that package's facts; agents load nested files differently (Codex reads the ones on the path to the working folder; Claude Code reads nested `CLAUDE.md` files, so give a package one that imports its `AGENTS.md`). Rules for one area go into the agent's path-scoped rules (in Claude Code, `.claude/rules/*.md` with `paths:` frontmatter), so they load only for matching files.

Fill the `## Commands` section of AGENTS.md from the template with the fast, reliable checks, and propose the result checks the project lacks (see `../ci-quality-gates/references/result-checks.md`). Recommend that the project configure its agent's own permission settings to deny reading secrets, force pushes and hook bypasses.

Then offer review-rulebook's `setup`: it moves the project's rules (decision records, ADRs, the manifest's and path rules' review rules) into Draft RFCs and generates the review rulebook, in one PR, with the user's yes at each step.

If something is unclear (ownership, "is this dead code?", what not to touch), **ask the user**. Don't encode guesses as rules.

## 4. Hand off

Summarize the stack, how to run it, the baseline results, the risky areas, and open questions. If the repo has no README or docs index, offer the docs entry point to write them. New changes then follow changing-legacy-code.
