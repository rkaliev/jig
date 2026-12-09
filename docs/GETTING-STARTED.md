# Getting started

0. **Before you start:** `node` on PATH, and `gh` or `glab` logged in once in your own terminal, so the agent can open and follow pull requests ([README, Requirements](../README.md#requirements)).
1. **Install jig** for your agent (README, Install).
2. **Set the project up.**
   - Existing repository: ask "onboard this repository". The agent maps the code, proves the build and test commands, writes `AGENTS.md` (with the process block and `## Commands`) and lists the result checks the project lacks: lint rules, commit-message check, secret scanning, git hooks, the CI gate.
   - New project: ask "help me choose a stack for <what you build>". The agent compares options, scaffolds with the official tool, writes `AGENTS.md` and proposes the checks for that stack.
   Say yes to the checks you want; the agent adds them one by one.
3. **Work.** Ask for what you need in plain words. The agent picks the path:
   - a small change: a short design for your yes, then test-first code, the Commands, a review;
   - a feature: a design and a task file (`docs/tasks/…`) for your yes, a plan for your yes, then execution task by task, a review and a pull request.

   Docs for users and support: ask once ("set up product docs"); from then on each task keeps them current (`product-docs`).

   Review rules: ask once ("set up the review rulebook"). The agent moves the project's decision records and written rules into Draft RFCs and generates `CODE_REVIEW.md`; from then on every review applies it, and you accept RFCs one by one (`review-rulebook`).

   Claude Code also has `/jig:implement <task>`, `/jig:new-task <request>`, `/jig:finish` and `/jig:docs`; in other agents, ask for them by name.
4. **Land.** The agent opens the pull request and offers to follow CI and review comments. You approve and merge.

   An external reviewer (a review bot or an AI review job): declare it once in AGENTS.md under `## Review`, with your yes. When you ask it to follow the PR, the agent then follows CI and the reviewer after each push until the reviewer approves the current head, fixing and replying on the way (`git-workflow`).

## When something goes wrong

- The agent says "done" without running anything: ask for the Commands' output; `verification-before-completion` requires it.
- A check you need is missing: ask "what result checks does this project lack?" (`ci-quality-gates`).
- The agent ignores the process: check that the skills are installed where your agent reads them (README, Install) and that `AGENTS.md` has the process block.
