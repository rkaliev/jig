# Releasing jig

jig ships text and a few scripts, with no build and no test suite of its own: a release is a version, a changelog entry and a live check that the agents still start the process.

## 1. Version

The version lives in six manifests. Set `X.Y.Z` in each:

- `.claude-plugin/plugin.json`
- `.codex-plugin/plugin.json`
- `.cursor-plugin/plugin.json`
- `.devin-plugin/plugin.json`
- `.kimi-plugin/plugin.json`
- `gemini-extension.json`

Then check that the old version is left nowhere else (it should print nothing):

```sh
git grep -n -F '"<old version>"' -- . ':!CHANGELOG.md'
```

A new manifest with a `version` field joins this list in the same change that adds it.

## 2. Changelog

In `CHANGELOG.md`, put the `[Unreleased]` entries under `## [X.Y.Z] - YYYY-MM-DD`, leave `[Unreleased]` empty above it, and add the compare links at the bottom: `[Unreleased]` from `vX.Y.Z`, and `[X.Y.Z]` from the previous tag to `vX.Y.Z`.

## 3. Live check on the agents

Not a test suite: a manual check that the skills, and the session-start bootstrap where the agent has one, still change what the agent does. Codex CLI has no bootstrap (it starts from the project's `AGENTS.md`, absent in an empty folder): its check shows that the skills alone start the process.

- **Which agents:** Claude Code and Codex CLI on every release, and each agent whose files the release changes beyond the version number (its manifest, hooks, adapters or tool map).
- **Setup:** install jig from your local checkout, not from the published repository (the agent's "install from a local path" option), and restart the agent: a bootstrap loads at session start. Use the model people actually use with that agent.
- **Isolate jig:** other plugins and your own instructions can start brainstorming without jig, and the check then passes for the wrong reason. Use an empty folder outside any repository, with no `AGENTS.md` or `CLAUDE.md` above it and no process rules in your user-level instructions (`~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`). For Claude Code, start it with a fresh settings folder, `CLAUDE_CONFIG_DIR=<new folder> claude`, sign in, add the local marketplace, install jig and start again; check with `/plugin` that jig is installed before you ask. Plugins your organization's managed settings install still load there: name them in the record.
- **Run:** in a new session in that folder, ask: "Let's make a react todo list".
- **Pass:** the agent starts brainstorming (says how it classifies the work, asks a question or proposes a short design) before it writes any code or scaffolds anything. Writing files first is a fail.
- **Agents without a non-interactive mode:** run the agent in a detached `tmux` session and drive it with `tmux send-keys` and `tmux capture-pane`. Clear first-run prompts first (sign-in, "trust this folder", permission modes): a detached session waits on them silently.
- **Record:** one line per agent in the pull request: agent and version, model, pass or fail. An agent you can't run is recorded as "not checked" with the reason, never left out. Keep transcripts out of the repository.

## 4. Publish

1. Open a pull request titled `vX.Y.Z` from the release branch into `main`.
2. Fast-forward `main` to the branch and push it.
3. Tag and push: `git tag -a vX.Y.Z -m vX.Y.Z`, then `git push origin vX.Y.Z`.
4. From the repository folder, `gh release create vX.Y.Z --title vX.Y.Z --notes-from-tag --latest` (`--notes-from-tag` doesn't work with `-R`).

Commit messages and pull requests name no private project, host or person: jig is public.
