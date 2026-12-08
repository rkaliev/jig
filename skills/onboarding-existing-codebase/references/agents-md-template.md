# <Project name>

<One or two sentences: what this is, who uses it, the domain (e.g. POS for cafés, payments API, casual game).>

## Engineering process
Skills come from the jig plugin or extension, or from `.agents/skills/`. Before you act on a request, check which skill applies and follow it; start with `using-skills`.
- Size the work: a small change to an existing flow gets a short design, the user's yes, test-driven development and verification; a new feature, subsystem or interface gets brainstorming, a task file, a plan, execution and review. CI, permissions, auth, secrets, money, schema and deploy config are never small.
- Evidence before claims: run the Commands below and read their output before you say done, fixed or passing.
- Tests are evidence: never weaken, skip or delete a test to get green.
- Ask at real forks and before destructive or outward-facing actions (publish, deploy, migrations, payments, merging, pushing the base). Never bypass git hooks (`--no-verify`).
- Secrets stay out of context: don't read `.env`, keys or credentials.
- The project's own tools check every result: these Commands, its git hooks and its CI gate. When a check is missing, propose it (ci-quality-gates).
- <Only with `guide/guide.json`:> Product docs live in `guide/` (product-docs): a change to what users see updates its article and shots in the same branch.

## Stack
- <Language / framework / runtime>. Versions come from <.nvmrc | global.json | libs.versions.toml | …>; don't restate them here.
- <Database, queues, key integrations (payment provider, fiscal device SDK, …)>

## Structure
- `<path>/` — <responsibility>
- `<path>/` — <responsibility>
- Generated or vendored, do not edit by hand: `<path>`

## Commands
Run exactly these; they mirror CI.
- `<install command>`: install with the lockfile
- `<test command>`: tests
- `<typecheck/lint command>`: static checks
- `<build command>`: build
- <Only with `CODE_REVIEW.md`:> `node .ci/rulebook-check.mts --base origin/<base-branch>`: the review rulebook matches its RFCs and principles
- `<dev command>`: dev server. <Run it | Don't run it; it's already open in another terminal>

## Docs
<!-- Where knowledge lives. This file loads in every session: keep facts every task needs, link the rest. -->
- Index: `docs/README.md` lists every doc with one line<; `llms.txt` too, if the repo keeps one>.
- Read only what the task needs. UI work starts with <`design.md`: tokens, components, motion>, if the project keeps one. Start here:

| Task | Start with |
|---|---|
| <Change the checkout flow> | <`docs/03-checkout.md`, `src/checkout/`> |

- Which source wins: code, tests and CI say what exists; Accepted RFCs (`rfc/`) say which rules bind and why, and `principles/` hold the values they appeal to; topic docs describe; `CODE_REVIEW.md` is generated from the RFCs and principles, never edited by hand. A contradiction is a bug: report it, don't pick one silently.
- Task files (`docs/tasks/`: one per piece of work, with its description, plan and progress) stay on work branches and are deleted when the work is done; what lasts moves to `docs/` and `rfc/`.

## Rules
<!-- Only what differs from sensible defaults or from the skills. Delete lines that don't apply. -->
- Business logic lives in `<path>`; UI and components only display state.
- New dependencies need approval.
- Money: <integer minor units | Decimal>; see the payments-and-money skill.
- UI text language: <ru | en | …>.
- Commits: <Conventional Commits | house style>. <Any trailer or issue-ID rules.>
- <Not wanted: <a check the user declined for the project> (<date>; <reason>). Not proposed again unless the user asks or the reason stops holding.>

## Boundaries
- Ask first: <migrations, public API changes, payment/fiscal flows, release config, …>
- Never: <touch `<path>`, run against production, read `.env`, …>

## Review
<!-- Only when the project has an external reviewer (a review bot or an AI review job), confirmed by the user; otherwise delete this section. Format and meaning: git-workflow's references/pr-watch.md. -->
- reviewer: <the reviewer's login>
- check: <its CI job or status name, if it sets one>
- threads: <reviewer | agent>

## Definition of done
1. Each criterion of the task is verified as test-standard says ("Criteria and levels"): by a test, or by a manual check only where automation is impossible, with the reason in the task file and the user's agreement. Say which, and how.
2. `<test command>` and `<typecheck command>` ran in this session and passed.
3. The final message lists changed files, commands run with their results, and what was not verified.

Don't say "done" if the commands weren't run.
