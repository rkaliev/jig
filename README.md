# jig

**A disciplined engineering workflow for any AI coding agent.**

A woodworker's jig guides the tool so every cut is made the same way. jig does the same for coding agents: a set of skills that makes Claude Code, Codex, Gemini CLI, Cursor, OpenCode, Kimi Code, Devin CLI or any agent that reads [Agent Skills](https://agentskills.io) work like a careful senior engineer, on new projects and on legacy code.

What your agent gets:

- **A way of working.** It clarifies the request and designs before coding, plans larger work, writes the test first, traces bugs to their root cause, and doesn't call anything done until the project's build and tests pass. A second agent with a fresh context reviews the change before it goes out as a pull request (an agent without subagents reviews it in a separate pass).
- **Know-how for the job.** Web, mobile and desktop apps, backend services, databases and migrations, payments, point of sale, security, observability, dependency updates and documentation.
- **A project set up right.** It helps choose a stack or learn an existing codebase, writes the project's AGENTS.md, and sets up the linters, git hooks and CI that fit your stack.

jig comes as a plugin for Claude Code, Codex, Cursor, Kimi Code and Devin CLI, an extension for Gemini CLI, and plain files for any other agent that reads `.agents/skills/`.

How it works: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). First steps: [docs/GETTING-STARTED.md](docs/GETTING-STARTED.md). На русском: [ARCHITECTURE.ru](docs/ARCHITECTURE.ru.md), [GETTING-STARTED.ru](docs/GETTING-STARTED.ru.md).

## Install

Check [Requirements](#requirements) first. For the rows that copy files, clone the repository first (`git clone https://github.com/rkaliev/jig`).

| Agent | Install | Skills | Agents | Instructions |
|---|---|---|---|---|
| Claude Code | `/plugin marketplace add rkaliev/jig`, then `/plugin install jig@jig` | from the plugin; entry points run as `/jig:implement`, `/jig:finish`, `/jig:new-task`, `/jig:docs` | `jig:reviewer`, `jig:implementer` from the plugin | the plugin loads `using-skills` at session start; the project's `CLAUDE.md` imports `@AGENTS.md` |
| Codex CLI | `codex plugin marketplace add rkaliev/jig`, then `codex plugin add jig@jig` | from the plugin | copy `adapters/codex/agents/*.toml` into `.codex/agents/` (a Codex plugin can't carry agents) | reads `AGENTS.md` |
| Gemini CLI | `gemini extensions install https://github.com/rkaliev/jig` | from the extension | from the extension (`agents/`) | the extension's `GEMINI.md` loads `using-skills`; add `AGENTS.md` to `context.fileName` in settings for the project's file |
| Cursor | add the repository as a team marketplace (Dashboard → Plugins → New marketplace), or copy it to `~/.cursor/plugins/local/jig` and reload the window | from the plugin | from the plugin (`adapters/cursor/agents/`, the reviewer is read-only) | the plugin loads `using-skills` at session start and adds an always-on rule with the process; reads `AGENTS.md` |
| Kimi Code | `/plugins install https://github.com/rkaliev/jig`, then `/reload` or `/new` | from the plugin, named `jig:<skill>` | Kimi's own `coder`, `explore` and `plan` | the plugin loads `using-skills` at session start; reads `AGENTS.md` |
| Devin CLI | `devin plugins install rkaliev/jig`; update with `devin plugins update` | from the plugin | from the plugin (`agents/`) | the plugin's session-start hook loads `using-skills` (this assumes Devin runs plugin hooks from the plugin's folder, which its docs don't say) |
| OpenCode, any other | in the project, `npx skills add rkaliev/jig -s '*'` (see [Skills without a plugin](#skills-without-a-plugin)), or copy `skills/*` into `.agents/skills/` | `.agents/skills/` | OpenCode: copy `adapters/opencode/agents/*.md` into `.opencode/agents/` | reads `AGENTS.md`; in OpenCode, add `"instructions": [".agents/skills/using-skills/SKILL.md"]` to the project's `opencode.json` to load `using-skills` in every session (not applied by OpenCode V2 yet) |

Then ask the agent to onboard the repository (`onboarding-existing-codebase`) or, for a new project, to choose a stack (`choosing-a-stack`). It writes `AGENTS.md` from `skills/onboarding-existing-codebase/references/agents-md-template.md` and proposes the result checks the project is missing.

Only the Claude Code packaging is tried live (at each release, [docs/RELEASING.md](docs/RELEASING.md)); the Cursor, Codex, Gemini CLI, OpenCode, Kimi Code and Devin CLI packaging follows each agent's documentation.

The reviewer's limits: in Cursor it runs with `readonly: true`; in Claude Code it has no edit tools, and its shell runs under the session's permission rules; in Codex, Gemini CLI, OpenCode, Devin CLI and Kimi Code (where it runs as Kimi's `coder`) it stays read-only by its instructions only, so keep the agent's own permission settings strict.

### Requirements

- **`node` on PATH.** The session-start bootstrap (Claude Code, Cursor, Devin CLI) and the PR/MR watcher run on it.
- **For pull and merge requests: `gh` or `glab`, logged in once.** Run the login yourself, in your own terminal: `gh auth login` for GitHub, `glab auth login --hostname <your GitLab host>` for GitLab. An agent's shell (`!` in Claude Code) can't run the interactive login.
  - Why an ssh key isn't enough: it covers only push and pull. Opening a PR, reading review threads and checks, and replying go through the platform's API under your account.
  - The token stays with `gh`/`glab` on your machine (in the system keyring where one is available); the agent works through them and never needs the token itself. Never paste a token into the agent's chat.
  - A self-hosted GitLab often has no OAuth application for `glab`, so `--web` fails there. Create a personal access token with scope `api` in your GitLab profile (Access Tokens) and enter it at the login prompt.

### Skills without a plugin

[skills.sh](https://skills.sh) installs the skills into `.agents/skills/`, links them into the agents you pick (for Claude Code, symlinks in `.claude/skills/`) and records the commit in the project's `skills-lock.json`. With `-g` it installs them under your home directory instead (`~/.agents/skills/`, `~/.claude/skills/`) and keeps its own lock there.

| To | Run |
|---|---|
| install all the skills in the project | `npx skills add rkaliev/jig -s '*'` (`-s '*'` selects all of them; they refer to each other) |
| update them | `npx skills update -p --discover`: refreshes them from jig's `main` and installs the jig skills the lock doesn't list, new ones and any you removed |
| pin a release | `npx skills add rkaliev/jig@<tag> -s '*'` with a tag from [Releases](https://github.com/rkaliev/jig/releases), such as `v0.1.0`; `update` keeps the pin, `add` with another tag moves it, and `add` without a tag returns to `main` |
| install for all your projects | `npx skills add rkaliev/jig -g -s '*'`; update with `npx skills update -g --discover` |

Copied the skills by hand instead? To update, first delete from `.agents/skills/` the folders named in your clone's `skills/`, then pull the repository and copy `skills/*` again, so skills removed from jig don't linger.

## What is inside

| Path | What |
|---|---|
| `skills/` | 35 skills: the process (`using-skills`, `brainstorming`, `writing-plans`, `executing-plans`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`, `requesting-code-review`, `receiving-code-review`, `git-workflow` with a PR/MR watcher for an external reviewer, …), entry points (`implement`, `new-task`, `finish`, `docs`), project setup (`choosing-a-stack`, `onboarding-existing-codebase`, `ci-quality-gates`), product docs for users and support (`product-docs`), RFCs and the generated review rulebook (`review-rulebook`), platforms and domains |
| `adapters/<agent>/agents/` | The reviewer and implementer roles in each agent's format; `agents/` holds the copies Gemini CLI and Devin CLI read |
| `adapters/bootstrap.mjs` | The session-start bootstrap for Claude Code, Cursor and Devin CLI (it only loads `using-skills`); the hooks that run it are `adapters/claude/hooks.json`, `adapters/cursor/hooks.json` and the root `hooks.json` (Devin CLI) |
| `adapters/cursor/rules/` | The always-on rule with the process for Cursor |
| `.claude-plugin/`, `.codex-plugin/`, `.agents/plugins/`, `.cursor-plugin/`, `.kimi-plugin/`, `.devin-plugin/`, `gemini-extension.json`, `GEMINI.md` | Plugin and extension manifests |

## Releasing

The release steps, including the live checks on the agents, are in [docs/RELEASING.md](docs/RELEASING.md).

## License

MIT, see [LICENSE](LICENSE). Third-party notices: [NOTICE.md](NOTICE.md).
